import { useRef, useState, useEffect } from "react";
import {
  Dimensions, FlatList,
  StatusBar, StyleSheet,
  Text, TouchableOpacity, View
} from "react-native";
import MapView, { Circle, MapPressEvent, Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";

import BottomSheet, { SNAP } from "@/components/BottomSheet";
import EmptyState from "@/components/EmptyState";
import LoadingOverlay from "@/components/LoadingOverlay";
import LocationSearch, { LatLon } from "@/components/LocationSearch";
import PinBar from "@/components/PinBar";
import RouteCard from "@/components/RouteCard";
import { useTheme } from "@/components/ThemeContext";
import { analyzeRoutes, TravelMode } from "@/lib/routeService";
import { Feather, Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { router } from "expo-router";

const LOCATION_CACHE_KEY = "@airopath_last_location";

type Mode = "start" | "end" | null;

function Screen() {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const sheetRef = useRef<{ snapTo: (y: number) => void } | null>(null);
  const flatListRef = useRef<any>(null);
  const { theme: t, isDark } = useTheme();

  const [searchTarget, setSearchTarget] = useState<"start" | "end" | null>(null);
  const [mode, setMode] = useState<Mode>(null);
  const [startPin, setStartPin] = useState<LatLon | null>(null);
  const [endPin, setEndPin] = useState<LatLon | null>(null);
  const [startLabel, setStartLabel] = useState<string | null>(null);
  const [endLabel, setEndLabel] = useState<string | null>(null);
  const [routes, setRoutes] = useState<any[]>([]);
  const [cardIndex, setCardIndex] = useState(0);   // current page in card carousel
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [travelMode, setTravelMode] = useState<TravelMode>('cycling');
  const [mapRegion, setMapRegion] = useState({
    latitude: 31.3260, longitude: 75.5762, latitudeDelta: 0.12, longitudeDelta: 0.12,
  });

  // ── Location on mount ─────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();

        if (status === 'granted') {
          // ── Stage 1: instant — use last known OS position ──────
          const applyCoords = (coords: LatLon, label = 'My Location') => {
            setStartPin(coords);
            setStartLabel(label);
            setMapRegion({ ...coords, latitudeDelta: 0.04, longitudeDelta: 0.04 });
            mapRef.current?.animateToRegion(
              { ...coords, latitudeDelta: 0.04, longitudeDelta: 0.04 }, 400
            );
          };

          const last = await Location.getLastKnownPositionAsync();
          if (last) {
            const coords: LatLon = { latitude: last.coords.latitude, longitude: last.coords.longitude };
            applyCoords(coords);
            // also persist immediately so denial-fallback has fresh data
            AsyncStorage.setItem(LOCATION_CACHE_KEY, JSON.stringify(coords));
          }

          // ── Stage 2: background — get a fresh fix quietly ──────
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }).then(pos => {
            const fresh: LatLon = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
            // only move if meaningfully different from what's showing (>~50 m)
            const delta = Math.abs(fresh.latitude - (last?.coords.latitude ?? 0))
                        + Math.abs(fresh.longitude - (last?.coords.longitude ?? 0));
            if (!last || delta > 0.0005) applyCoords(fresh);
            AsyncStorage.setItem(LOCATION_CACHE_KEY, JSON.stringify(fresh));
          }).catch(() => { /* ignore — stage 1 already showed something */ });

        } else {
          // Permission denied — fall back to AsyncStorage cache for map centre
          const cached = await AsyncStorage.getItem(LOCATION_CACHE_KEY);
          if (cached) {
            const coords: LatLon = JSON.parse(cached);
            setMapRegion({ ...coords, latitudeDelta: 0.04, longitudeDelta: 0.04 });
            mapRef.current?.animateToRegion(
              { ...coords, latitudeDelta: 0.04, longitudeDelta: 0.04 }, 600
            );
          }
        }
      } catch {
        // Silently fall back to default region
      }
    })();
  }, []);


  // sorted ascending by AQI so best route is first
  const sortedRoutes = [...routes].sort((a, b) => a.summary.avg_aqi - b.summary.avg_aqi);
  const activeRoute = sortedRoutes[cardIndex] ?? null;

  // Must be declared at top level — not inside JSX (Rules of Hooks)
  const onViewableChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems[0]) {
      const idx = viewableItems[0].index ?? 0;
      setCardIndex((prev) => {
        if (prev !== idx) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          return idx;
        }
        return prev;
      });
    }
  }).current;
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 50 }).current;

  /* ── Location search ──────────────────────────────────────── */
  const animatePinDrop = (coords: LatLon, otherPin: LatLon | null) => {
    // Step 1: Zoom IN close to the new pin (street level)
    mapRef.current?.animateToRegion(
      { ...coords, latitudeDelta: 0.005, longitudeDelta: 0.005 },
      500,
    );
    // Step 2: After a beat, zoom OUT to show full context
    setTimeout(() => {
      if (otherPin) {
        // Both pins set — fit both on screen
        mapRef.current?.fitToCoordinates([coords, otherPin], {
          edgePadding: { top: 80, right: 60, bottom: 280, left: 60 },
          animated: true,
        });
      } else {
        // Single pin — comfortable neighbourhood view
        mapRef.current?.animateToRegion(
          { ...coords, latitudeDelta: 0.04, longitudeDelta: 0.04 },
          600,
        );
      }
    }, 700);
  };

  const onLocationSelect = (label: string, coords: LatLon) => {
    let other: LatLon | null = null;
    if (searchTarget === "start") { setStartPin(coords); setStartLabel(label); other = endPin; }
    else { setEndPin(coords); setEndLabel(label); other = startPin; }
    setSearchTarget(null);
    animatePinDrop(coords, other);
  };

  const onFallbackMapTap = () => {
    setMode(searchTarget);
    setSearchTarget(null);
  };

  const onMapPress = (e: MapPressEvent) => {
    if (!mode) return;
    const c = e.nativeEvent.coordinate;
    if (mode === "start") {
      setStartPin(c); setStartLabel(null); setMode("end");
      animatePinDrop(c, endPin);
    } else {
      setEndPin(c); setEndLabel(null); setMode(null);
      animatePinDrop(c, startPin);
    }
  };

  /* ── Analyze ──────────────────────────────────────────────── */
  const analyze = async () => {
    if (!startPin || !endPin) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true); setError(null); setRoutes([]); setCardIndex(0);
    setLoadingMsg("Starting analysis...");
    sheetRef.current?.snapTo(SNAP.HALF);
    try {
      const validRoutes = await analyzeRoutes(startPin, endPin, setLoadingMsg, travelMode);
      setRoutes(validRoutes);
      setCardIndex(0);
      sheetRef.current?.snapTo(SNAP.HALF);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      mapRef.current?.fitToCoordinates([startPin, endPin], {
        edgePadding: { top: 60, right: 40, bottom: 40, left: 40 }, animated: true,
      });
    } catch (e: any) {
      setError(e.message);
      sheetRef.current?.snapTo(SNAP.HALF);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setStartPin(null); setEndPin(null); setStartLabel(null); setEndLabel(null);
    setRoutes([]); setCardIndex(0); setError(null); setMode(null);
    sheetRef.current?.snapTo(SNAP.COLLAPSED);
  };

  // Compute per-route polyline colors: monochrome, worst AQI = red
  const getRouteColor = (routeIndex: number, isActive: boolean) => {
    const isWorst = routeIndex === sortedRoutes.length - 1 && sortedRoutes.length > 1;
    if (isWorst) return isActive ? "#FF3B30" : "#FF3B3044";
    const base = isDark ? "#ffffff" : "#000000";
    return isActive ? base : base + "33";
  };

  const canGo = !!(startPin && endPin && !loading);
  const canAnalyze = canGo && routes.length === 0;

  return (
    <View style={[s.root, { backgroundColor: t.bg, paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={t.bg} />

      {/* ── Location search modal ── */}
      <LocationSearch
        visible={searchTarget !== null}
        target={searchTarget ?? "start"}
        onSelect={onLocationSelect}
        onTapMap={onFallbackMapTap}
        onClose={() => setSearchTarget(null)}
      />

      {/* ── Header ── */}
      <View style={[s.header, { borderBottomColor: t.border }]}>
        <Text style={[s.logo, { color: t.text }]}>
          AIRO<Text style={{ color: t.accent }}>PATH</Text>
        </Text>
        <View style={s.headerRight}>
          <TouchableOpacity
            onPress={() => router.push("/heartbeat")}
            style={[s.profileBtn, { backgroundColor: t.surface, borderColor: t.border }]}
            activeOpacity={0.7}
          >
            <Feather name="activity" size={16} color={t.text} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push("/profile")}
            style={[s.profileBtn, { backgroundColor: t.surface, borderColor: t.border }]}
            activeOpacity={0.7}
          >
            <Feather name="user" size={16} color={t.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Pin bar ── */}
      <PinBar
        selecting={mode}
        startPin={startPin} endPin={endPin}
        startLabel={startLabel} endLabel={endLabel}
        onSelectStart={() => setSearchTarget("start")}
        onSelectEnd={() => setSearchTarget("end")}
      />

      {/* ── Hint ── */}
      {mode && (
        <View style={[s.hint, { backgroundColor: t.hintBg, borderColor: t.hintBorder }]}>
          <Text style={[s.hintText, { color: t.hintText }]}>
            Tap map to place {mode === "start" ? "start" : "end"} pin
          </Text>
        </View>
      )}

      {/* ── Actions ── */}
      <View style={s.actions}>
        {/* Travel mode toggle - only when both pins set */}
        {startPin && endPin && (
          <View style={[s.modeToggle, { backgroundColor: t.surface, borderColor: t.border }]}>
            <TouchableOpacity
              onPress={() => { setTravelMode('cycling'); setRoutes([]); }}
              style={[s.modeBtn, travelMode === 'cycling' && { backgroundColor: t.text }]}
              activeOpacity={0.8}
            >
              <Ionicons name="bicycle" size={16} color={travelMode === 'cycling' ? t.bg : t.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => { setTravelMode('walking'); setRoutes([]); }}
              style={[s.modeBtn, travelMode === 'walking' && { backgroundColor: t.text }]}
              activeOpacity={0.8}
            >
              <Feather name="user" size={16} color={travelMode === 'walking' ? t.bg : t.textMuted} />
            </TouchableOpacity>
          </View>
        )}
        {startPin && endPin && (
          <TouchableOpacity
            style={[s.analyzeBtn,
            {
              backgroundColor: canAnalyze ? t.accent : t.surface,
              borderWidth: canAnalyze ? 0 : 1, borderColor: t.border,
              opacity: canAnalyze ? 1 : 0.5
            }]}
            onPress={analyze}
            disabled={!canAnalyze}
            activeOpacity={0.8}
          >
            <Text style={[s.analyzeTxt, { color: canAnalyze ? t.bg : t.textMuted }]}>
              {loading ? "Analyzing…" : "Analyze Routes"}
            </Text>
          </TouchableOpacity>
        )}
        {(startPin || routes.length > 0) && (
          <TouchableOpacity
            style={[s.resetBtn, { backgroundColor: t.surface, borderColor: t.border }]}
            onPress={reset} activeOpacity={0.7}
          >
            <Text style={[s.resetTxt, { color: t.textSub }]}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {error && <Text style={s.err}>Error: {error}</Text>}

      {/* ── Map ── */}
      <View style={s.map}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFillObject}
          provider={PROVIDER_GOOGLE}
          customMapStyle={t.mapStyle}
          onPress={onMapPress}
          initialRegion={mapRegion}
        >
          {sortedRoutes.map((r, i) => (
            <Polyline key={r.name + "-" + i}
              coordinates={r.map_data.coordinates.map(([lon, lat]: number[]) => ({ latitude: lat, longitude: lon }))}
              strokeColor={getRouteColor(i, i === cardIndex)}
              strokeWidth={i === cardIndex ? 7 : 4}
              lineDashPattern={i === cardIndex ? undefined : [4, 4]}
            />
          ))}
          {activeRoute?.map_data.aqi_points.map((pt: any, i: number) => (
            <Circle key={i}
              center={{ latitude: pt.lat, longitude: pt.lon }} radius={350}
              fillColor={pt.aqi > 150 ? "rgba(255,59,48,0.10)" : "rgba(80,180,0,0.08)"}
              strokeColor={pt.aqi > 150 ? "rgba(255,59,48,0.25)" : "rgba(80,180,0,0.15)"}
              strokeWidth={1}
            />
          ))}
          {startPin && (
            <Marker coordinate={startPin} anchor={{ x: 0.5, y: 0.5 }}>
              <View style={[s.pin, { backgroundColor: t.bg, borderColor: t.text, borderWidth: 2 }]}>
                <Text style={[s.pinTxt, { color: t.text }]}>A</Text>
              </View>
            </Marker>
          )}
          {endPin && (
            <Marker coordinate={endPin} anchor={{ x: 0.5, y: 0.5 }}>
              <View style={[s.pin, { backgroundColor: t.text, borderWidth: 2, borderColor: t.bg }]}>
                <Text style={[s.pinTxt, { color: t.bg }]}>B</Text>
              </View>
            </Marker>
          )}
        </MapView>
      </View>

      {/* ── Bottom Sheet ── */}
      <BottomSheet sheetRef={sheetRef} initialSnap={SNAP.PEEK}>
        {loading && <LoadingOverlay message={loadingMsg} />}
        {!loading && routes.length === 0 && (
          <View style={s.sheet}>
            <EmptyState startPin={startPin} endPin={endPin} />
          </View>
        )}
        {!loading && sortedRoutes.length > 0 && (
          <>
            {/* ── Arrow nav + counter ── */}
            <View style={s.navRow}>
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  const next = Math.max(0, cardIndex - 1);
                  flatListRef.current?.scrollToIndex({ index: next, animated: true });
                  setCardIndex(next);
                }}
                disabled={cardIndex === 0}
                style={[s.navArrow, { opacity: cardIndex === 0 ? 0.25 : 1 }]}
              >
                <Text style={[s.navArrowTxt, { color: t.sheetText }]}>‹</Text>
              </TouchableOpacity>
              <Text style={[s.navLabel, { color: t.sheetTextSub }]}>
                {cardIndex + 1} / {sortedRoutes.length}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  const next = Math.min(sortedRoutes.length - 1, cardIndex + 1);
                  flatListRef.current?.scrollToIndex({ index: next, animated: true });
                  setCardIndex(next);
                }}
                disabled={cardIndex === sortedRoutes.length - 1}
                style={[s.navArrow, { opacity: cardIndex === sortedRoutes.length - 1 ? 0.25 : 1 }]}
              >
                <Text style={[s.navArrowTxt, { color: t.sheetText }]}>›</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              ref={flatListRef}
              data={sortedRoutes}
              horizontal
              snapToInterval={Dimensions.get("window").width}
              snapToAlignment="start"
              decelerationRate="fast"
              showsHorizontalScrollIndicator={false}
              keyExtractor={(r, i) => r.name + "-" + i}
              onViewableItemsChanged={onViewableChanged}
              viewabilityConfig={viewabilityConfig}
              style={{ flexGrow: 0 }}
              renderItem={({ item, index }) => (
                <View style={s.cardPage}>
                  <RouteCard route={item} index={index} />
                </View>
              )}
            />

            {/* ── Static Footer (Start Button) ── */}
            <View style={[s.footer, { paddingBottom: 12 }]}>
            </View>
          </>
        )}
      </BottomSheet>
    </View>
  );
}

export default function Index() {
  return (
    <SafeAreaProvider>
      <Screen />
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
  logo: { fontSize: 24, fontWeight: "900", letterSpacing: 1.5 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  toggleBtn: { width: 36, height: 36, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  profileBtn: { width: 36, height: 36, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  hint: { marginHorizontal: 16, marginBottom: 6, paddingVertical: 9, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1 },
  hintText: { fontSize: 13, fontWeight: "600" },
  actions: { flexDirection: "row", paddingHorizontal: 16, gap: 8, marginBottom: 8 },
  modeToggle: { flexDirection: "row", borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  modeBtn: { paddingHorizontal: 14, paddingVertical: 10, alignItems: "center", justifyContent: "center" },
  analyzeBtn: { flex: 1, borderRadius: 12, paddingVertical: 15, alignItems: "center" },
  analyzeTxt: { fontWeight: "900", fontSize: 14, letterSpacing: 0.5 },
  resetBtn: { width: 50, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  resetTxt: { fontSize: 16, fontWeight: "700" },
  err: { color: "#FF3B30", fontSize: 12, paddingHorizontal: 16, marginBottom: 6, fontWeight: "600" },
  map: { flex: 1 },
  pin: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  pinTxt: { fontWeight: "900", fontSize: 13 },
  sheet: { paddingHorizontal: 20, paddingTop: 4 },
  cardPage: { width: Dimensions.get("window").width, paddingHorizontal: 20, paddingTop: 0, paddingBottom: 16 },
  navRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  navArrow: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  navArrowTxt: { fontSize: 32, lineHeight: 36 },
  navLabel: { fontSize: 14, fontWeight: "800" },
  footer: { paddingHorizontal: 20, paddingTop: 4 },
});
