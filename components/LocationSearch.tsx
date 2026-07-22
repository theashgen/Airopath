import { Feather } from "@expo/vector-icons";
import { useCallback, useEffect, useRef, useState } from "react";
import * as Location from "expo-location";
import {
    ActivityIndicator,
    FlatList,
    Keyboard,
    Modal,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "./ThemeContext";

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
            <View style={[s.backdrop, { backgroundColor: t.bg }]}>
                {/* ── Header ── */}
                <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: t.border }]}>
                    <TouchableOpacity onPress={onClose} style={s.backBtn} activeOpacity={0.7}>
                        <Text style={[s.backTxt, { color: t.textSub }]}>✕</Text>
                    </TouchableOpacity>
                    <Text style={[s.title, { color: t.text }]}>
                        Set {isStart ? "start" : "end"} location
                    </Text>
                </View>

                {/* ── Search box ── */}
                <View style={[s.searchRow, { borderBottomColor: t.border }]}>
                    <View style={[s.dot, { backgroundColor: isStart ? t.accent : t.textSub }]} />
                    <TextInput
                        ref={inputRef}
                        style={[s.input, { color: t.text }]}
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
                    <Text style={s.errorTxt}>⚠ {error}</Text>
                )}

                {/* ── Suggestions ── */}
                {suggestions.length > 0 && (
                    <FlatList
                        keyboardShouldPersistTaps="handled"
                        data={suggestions}
                        keyExtractor={(item) => item.id}
                        ItemSeparatorComponent={() => (
                            <View style={[s.sep, { backgroundColor: t.border }]} />
                        )}
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                style={s.row}
                                onPress={() => pickPlace(item)}
                                activeOpacity={0.7}
                            >
                                <View style={[s.pinIcon, { backgroundColor: t.surface2 }]}>
                                    <Feather name="map-pin" size={16} color={t.textMuted} />
                                </View>
                                <View style={s.textCol}>
                                    <Text style={[s.main, { color: t.text }]} numberOfLines={1}>
                                        {item.mainText}
                                    </Text>
                                    <Text style={[s.secondary, { color: t.textSub }]} numberOfLines={1}>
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
                        style={[s.currentLocBtn, { borderBottomColor: t.border }]}
                        onPress={useCurrentLocation}
                        activeOpacity={0.7}
                        disabled={locating}
                    >
                        <View style={[s.pinIcon, { backgroundColor: t.surface2 }]}>
                            {locating
                                ? <ActivityIndicator size="small" color={t.accent} />
                                : <Feather name="navigation" size={16} color={t.accent} />
                            }
                        </View>
                        <View style={s.textCol}>
                            <Text style={[s.main, { color: t.accent }]}>
                                {locating ? "Getting location…" : "Use current location"}
                            </Text>
                            <Text style={[s.secondary, { color: t.textMuted }]}>
                                Auto-detect where you are
                            </Text>
                        </View>
                        {!locating && <Feather name="chevron-right" size={16} color={t.textMuted} />}
                    </TouchableOpacity>
                )}

                {/* ── Empty state ── */}
                {!loading && !error && suggestions.length === 0 && query.length === 0 && (
                    <View style={s.emptyWrap}>
                        <Text style={[s.emptyHint, { color: t.textMuted }]}>
                            Type a place name or address above
                        </Text>
                    </View>
                )}

                {/* ── Tap-map fallback ── */}
                <View style={[s.footer, { paddingBottom: insets.bottom + 12, borderTopColor: t.border }]}>
                    <TouchableOpacity
                        style={[s.mapBtn, { backgroundColor: t.surface, borderColor: t.border }]}
                        onPress={onTapMap}
                        activeOpacity={0.7}
                    >
                        <Feather name="map" size={18} color={t.textSub} />
                        <Text style={[s.mapBtnTxt, { color: t.textSub }]}>Tap on map instead</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const s = StyleSheet.create({
    backdrop: { flex: 1 },
    header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
    backBtn: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
    backTxt: { fontSize: 16 },
    title: { fontSize: 16, fontWeight: "700" },
    searchRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
    dot: { width: 8, height: 8, borderRadius: 4 },
    input: { flex: 1, fontSize: 15 },
    errorTxt: { color: "#FF3B30", fontSize: 12, paddingHorizontal: 16, paddingTop: 10 },
    row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
    pinIcon: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
    textCol: { flex: 1 },
    main: { fontSize: 14, fontWeight: "600", marginBottom: 2 },
    secondary: { fontSize: 12 },
    sep: { height: 1, marginLeft: 60 },
    currentLocBtn: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
    emptyWrap: { flex: 1, alignItems: "center", paddingTop: 32, gap: 8 },
    emptyHint: { fontSize: 13 },
    footer: { borderTopWidth: 1, paddingTop: 12, paddingHorizontal: 16 },
    mapBtn: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, borderWidth: 1 },
    mapBtnTxt: { fontSize: 14 },
});
