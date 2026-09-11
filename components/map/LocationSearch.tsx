import { Feather } from "@expo/vector-icons";
import { useCallback, useEffect, useRef, useState } from "react";
import * as Location from "expo-location";
import {
    ActivityIndicator,
    FlatList,
    Keyboard,
    Modal,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/context/ThemeContext";

export type LatLon = { latitude: number; longitude: number };

interface Suggestion {
    id: string;
    mainText: string;
    secondaryText: string;
    lat: number;
    lon: number;
}

interface Props {
    visible: boolean;
    target: "start" | "end";
    onSelect: (label: string, coords: LatLon) => void;
    onTapMap: () => void;
    onClose: () => void;
}

const DEBOUNCE_MS = 400;

// Nominatim usage policy requires a valid User-Agent
const NOMINATIM_HEADERS = {
    "User-Agent": "AiroPath/1.0 (ashwin.sathiyamoorthy.d@gmail.com)",
    "Accept-Language": "en",
};

export default function LocationSearch({ visible, target, onSelect, onTapMap, onClose }: Props) {
    const { theme: t } = useTheme();
    const insets = useSafeAreaInsets();
    const inputRef = useRef<TextInput>(null);

    const [query, setQuery] = useState("");
    const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
    const [loading, setLoading] = useState(false);
    const [locating, setLocating] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const useCurrentLocation = async () => {
        setLocating(true);
        setError(null);
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== "granted") throw new Error("Location permission denied");

            const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            const { latitude, longitude } = pos.coords;

            // Reverse-geocode with Nominatim to get a readable label
            const res = await fetch(
                `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`,
                { headers: NOMINATIM_HEADERS }
            );
            const json = await res.json();
            const label = json.display_name
                ? (json.display_name as string).split(", ").slice(0, 2).join(", ")
                : "My Location";

            onSelect(label, { latitude, longitude });
        } catch (e: any) {
            setError(e.message ?? "Could not get location");
        } finally {
            setLocating(false);
        }
    };

    // Focus input when opened
    useEffect(() => {
        if (visible) {
            setQuery("");
            setSuggestions([]);
            setError(null);
            setTimeout(() => inputRef.current?.focus(), 150);
        }
    }, [visible]);

    const fetchSuggestions = useCallback(async (text: string) => {
        if (text.trim().length < 2) { setSuggestions([]); return; }
        setLoading(true);
        setError(null);
        try {
            const url =
                `https://nominatim.openstreetmap.org/search` +
                `?q=${encodeURIComponent(text)}` +
                `&format=json&limit=8&addressdetails=1`;

            const res = await fetch(url, { headers: NOMINATIM_HEADERS });
            if (!res.ok) throw new Error(`Nominatim error: ${res.status}`);
            const json: any[] = await res.json();

            const mapped: Suggestion[] = json.map((item) => {
                // Split display_name into a main part and secondary part
                const parts = (item.display_name as string).split(", ");
                const mainText = parts.slice(0, 2).join(", ");
                const secondaryText = parts.slice(2).join(", ");
                return {
                    id: item.place_id.toString(),
                    mainText,
                    secondaryText,
                    lat: parseFloat(item.lat),
                    lon: parseFloat(item.lon),
                };
            });
            setSuggestions(mapped);
        } catch (e: any) {
            setError(e.message ?? "Search failed");
        } finally {
            setLoading(false);
        }
    }, []);

    const onChangeText = (text: string) => {
        setQuery(text);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => fetchSuggestions(text), DEBOUNCE_MS);
    };

    // Nominatim returns coords directly — no second API call needed
    const pickPlace = (s: Suggestion) => {
        Keyboard.dismiss();
        onSelect(s.mainText, { latitude: s.lat, longitude: s.lon });
    };

    const isStart = target === "start";

    return (
        <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
            <View className="flex-1 bg-bg dark:bg-bg-dark">
                {/* ── Header ── */}
                <View
                    className="flex-row items-center gap-3 px-4 pb-3 border-b border-border dark:border-border-dark"
                    style={{ paddingTop: insets.top + 8 }}
                >
                    <TouchableOpacity onPress={onClose} className="w-8 h-8 items-center justify-center" activeOpacity={0.7}>
                        <Text className="text-base text-inkSub dark:text-inkSub-dark">✕</Text>
                    </TouchableOpacity>
                    <Text className="text-base font-bold text-ink dark:text-ink-dark">
                        Set {isStart ? "start" : "end"} location
                    </Text>
                </View>

                {/* ── Search box ── */}
                <View className="flex-row items-center gap-2.5 px-4 py-3.5 border-b border-border dark:border-border-dark">
                    <View className={`w-2 h-2 rounded-full ${isStart ? "bg-ink dark:bg-ink-dark" : "bg-inkSub dark:bg-inkSub-dark"}`} />
                    <TextInput
                        ref={inputRef}
                        className="flex-1 text-[15px] text-ink dark:text-ink-dark"
                        placeholderTextColor={t.textMuted}
                        placeholder={`Search ${isStart ? "start" : "destination"}…`}
                        value={query}
                        onChangeText={onChangeText}
                        returnKeyType="search"
                        autoCorrect={false}
                    />
                    {loading && <ActivityIndicator size="small" color={t.accent} />}
                </View>

                {/* ── Error ── */}
                {error && (
                    <Text className="text-danger text-xs px-4 pt-2.5">⚠ {error}</Text>
                )}

                {/* ── Suggestions ── */}
                {suggestions.length > 0 && (
                    <FlatList
                        keyboardShouldPersistTaps="handled"
                        data={suggestions}
                        keyExtractor={(item) => item.id}
                        ItemSeparatorComponent={() => (
                            <View className="h-px ml-[60px] bg-border dark:bg-border-dark" />
                        )}
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                className="flex-row items-center gap-3 px-4 py-3.5"
                                onPress={() => pickPlace(item)}
                                activeOpacity={0.7}
                            >
                                <View className="w-8 h-8 rounded-lg items-center justify-center bg-surface2 dark:bg-surface2-dark">
                                    <Feather name="map-pin" size={16} color={t.textMuted} />
                                </View>
                                <View className="flex-1">
                                    <Text className="text-sm font-semibold mb-0.5 text-ink dark:text-ink-dark" numberOfLines={1}>
                                        {item.mainText}
                                    </Text>
                                    <Text className="text-xs text-inkSub dark:text-inkSub-dark" numberOfLines={1}>
                                        {item.secondaryText}
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        )}
                    />
                )}

                {/* ── Current location shortcut (start pin only) ── */}
                {isStart && query.length === 0 && (
                    <TouchableOpacity
                        className="flex-row items-center gap-3 px-4 py-3.5 border-b border-border dark:border-border-dark"
                        onPress={useCurrentLocation}
                        activeOpacity={0.7}
                        disabled={locating}
                    >
                        <View className="w-8 h-8 rounded-lg items-center justify-center bg-surface2 dark:bg-surface2-dark">
                            {locating
                                ? <ActivityIndicator size="small" color={t.accent} />
                                : <Feather name="navigation" size={16} color={t.accent} />
                            }
                        </View>
                        <View className="flex-1">
                            <Text className="text-sm font-semibold text-ink dark:text-ink-dark">
                                {locating ? "Getting location…" : "Use current location"}
                            </Text>
                            <Text className="text-xs text-inkMuted dark:text-inkMuted-dark">
                                Auto-detect where you are
                            </Text>
                        </View>
                        {!locating && <Feather name="chevron-right" size={16} color={t.textMuted} />}
                    </TouchableOpacity>
                )}

                {/* ── Empty state ── */}
                {!loading && !error && suggestions.length === 0 && query.length === 0 && (
                    <View className="flex-1 items-center pt-8 gap-2">
                        <Text className="text-[13px] text-inkMuted dark:text-inkMuted-dark">
                            Type a place name or address above
                        </Text>
                    </View>
                )}

                {/* ── Tap-map fallback ── */}
                <View
                    className="border-t pt-3 px-4 border-border dark:border-border-dark"
                    style={{ paddingBottom: insets.bottom + 12 }}
                >
                    <TouchableOpacity
                        className="flex-row items-center gap-2.5 py-3 px-4 rounded-[10px] border bg-surface dark:bg-surface-dark border-border dark:border-border-dark"
                        onPress={onTapMap}
                        activeOpacity={0.7}
                    >
                        <Feather name="map" size={18} color={t.textSub} />
                        <Text className="text-sm text-inkSub dark:text-inkSub-dark">Tap on map instead</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}
