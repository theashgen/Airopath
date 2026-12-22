import Animated, { useReducedMotion } from "react-native-reanimated";
import { Tap, confirm } from "@/components/common/Motion";
import { Feather } from "@expo/vector-icons";
import { useCallback, useEffect, useRef, useState } from "react";
import * as Location from "expo-location";
import { ActivityIndicator, FlatList, Keyboard, Modal, Text, TextInput, View } from "react-native";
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

export default function LocationSearch({ target, onSelect, onTapMap, onClose }: Props) {
  const { theme: t } = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const request = useRef(0);

  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const useCurrentLocation = async () => {
    const id = ++request.current;
    setLocating(true);
    setError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") throw new Error("Location permission denied");

      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = pos.coords;

      if (request.current === id) onSelect("My location", { latitude, longitude });
    } catch {
      if (request.current === id)
        setError("Couldn’t find your location. Check location access or drop a pin.");
    } finally {
      if (request.current === id) setLocating(false);
    }
  };

  useEffect(
    () => () => {
      request.current++;
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    [],
  );
  const fetchSuggestions = useCallback(async (text: string, id: number) => {
    if (text.trim().length < 2) {
      setSuggestions([]);
      return;
    }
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
      if (request.current === id) setSuggestions(mapped);
    } catch {
      if (request.current === id) setError("Search is unavailable. Try again or drop a pin.");
    } finally {
      if (request.current === id) setLoading(false);
    }
  }, []);

  const onChangeText = (text: string) => {
    const id = ++request.current;
    setLocating(false);
    setQuery(text);
    setLoading(text.trim().length >= 2);
    setSuggestions([]);
    setError(null);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (text.trim().length >= 2)
      debounceRef.current = setTimeout(() => fetchSuggestions(text, id), DEBOUNCE_MS);
  };

  // Nominatim returns coords directly — no second API call needed
  const pickPlace = (s: Suggestion) => {
    Keyboard.dismiss();
    onSelect(s.mainText, { latitude: s.lat, longitude: s.lon });
  };

  const isStart = target === "start";

  return (
    <Modal
      visible
      animationType={reduced ? "none" : "slide"}
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: t.bg,
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom,
          paddingHorizontal: 18,
        }}
      >
        <View className="flex-row gap-2 items-center mb-3">
          <Tap
            accessibilityRole="button"
            accessibilityLabel="Close search"
            onPress={onClose}
            className="w-12 h-12 items-center justify-center"
          >
            <Feather name="arrow-left" size={24} color={t.text} />
          </Tap>
          <Text className="font-bold text-xl" style={{ color: t.text }}>
            {isStart ? "Starting point" : "Destination"}
          </Text>
        </View>
        <View
          className="flex-row items-center gap-3 pl-4 pr-1 rounded-2xl border"
          style={{ backgroundColor: t.surface, borderColor: t.accent }}
        >
          <Feather name="search" size={20} color={t.accent} />
          <TextInput
            autoFocus
            className="flex-1 text-base min-h-[56px]"
            style={{ color: t.text }}
            placeholderTextColor={t.textMuted}
            placeholder="Search for a place or address"
            value={query}
            onChangeText={onChangeText}
            returnKeyType="search"
            autoCorrect={false}
          />
          {loading && <ActivityIndicator color={t.accent} />}
          {!!query && (
            <Tap
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              className="w-12 h-12 items-center justify-center"
              onPress={() => onChangeText("")}
            >
              <Animated.View entering={confirm}>
                <Feather name="x" size={20} color={t.textSub} />
              </Animated.View>
            </Tap>
          )}
        </View>
        {error && (
          <Text accessibilityRole="alert" className="mt-4" style={{ color: t.danger }}>
            {error}
          </Text>
        )}
        <FlatList
          keyboardShouldPersistTaps="handled"
          data={suggestions}
          keyExtractor={(s) => s.id}
          ListHeaderComponent={
            <View className="mt-3">
              {isStart && !query && (
                <Tap
                  accessibilityRole="button"
                  disabled={locating}
                  onPress={useCurrentLocation}
                  className="flex-row items-center gap-4 px-3 py-5"
                >
                  {locating ? (
                    <ActivityIndicator color={t.accent} />
                  ) : (
                    <Feather name="navigation" size={20} color={t.accent} />
                  )}
                  <Text className="text-base font-bold" style={{ color: t.text }}>
                    {locating ? "Getting location…" : "Use current location"}
                  </Text>
                </Tap>
              )}
              <Tap
                accessibilityRole="button"
                className="flex-row items-center gap-4 px-3 py-5"
                onPress={onTapMap}
              >
                <Feather name="map" size={20} color={t.accent} />
                <Text className="text-base font-bold" style={{ color: t.text }}>
                  Drop a pin on the map
                </Text>
              </Tap>
            </View>
          }
          ListEmptyComponent={
            !loading && !error && query.trim().length >= 2 ? (
              <Text className="py-4 text-center" style={{ color: t.textSub }}>
                No places found. Try a nearby street or landmark.
              </Text>
            ) : null
          }
          renderItem={({ item }) => (
            <Tap
              accessibilityRole="button"
              className="flex-row items-center gap-4 py-4 px-3 border-t"
              style={{ borderColor: t.border }}
              onPress={() => pickPlace(item)}
            >
              <Feather name="map-pin" size={20} color={t.textSub} />
              <View className="flex-1 gap-1">
                <Text className="font-semibold text-base" numberOfLines={2} style={{ color: t.text }}>
                  {item.mainText}
                </Text>
                {!!item.secondaryText && (
                  <Text numberOfLines={2} style={{ color: t.textSub }}>
                    {item.secondaryText}
                  </Text>
                )}
              </View>
            </Tap>
          )}
        />
      </View>
    </Modal>
  );
}
