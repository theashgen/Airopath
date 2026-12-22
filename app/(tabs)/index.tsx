import { useEffect, useRef, useState } from "react";
import {
  Dimensions, FlatList, Platform,
  StatusBar, StyleSheet,
  Text, TouchableOpacity, View
} from "react-native";
import MapView, { Circle, MapPressEvent, Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";

import BottomSheet, { SNAP } from "@/components/map/BottomSheet";
import EmptyState from "@/components/common/EmptyState";
import LoadingOverlay from "@/components/common/LoadingOverlay";
import LocationSearch, { LatLon } from "@/components/map/LocationSearch";
import PinBar from "@/components/map/PinBar";
import RouteCard from "@/components/map/RouteCard";
import { GOOGLE_MAPS_API_KEY } from "@/constants/env";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { analyzeRoutes, TravelMode } from "@/lib/routeService";
import { Feather, Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { router } from "expo-router";

const LOCATION_CACHE_KEY = "@airopath_last_location";
const SCREEN_WIDTH = Dimensions.get("window").width;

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
    <View className="flex-1 bg-bg dark:bg-bg-dark" style={{ paddingTop: insets.top }}>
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
      <View className="flex-row justify-between items-center px-4 py-3.5 border-b border-border dark:border-border-dark">
        <Text className="text-2xl font-black tracking-[1.5px] text-ink dark:text-ink-dark">
          AIRO<Text className="text-ink dark:text-ink-dark">PATH</Text>
        </Text>
        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            onPress={() => router.push("/profile")}
            className="w-9 h-9 rounded-[10px] border items-center justify-center bg-surface dark:bg-surface-dark border-border dark:border-border-dark"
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
        <View className="mx-4 mb-1.5 py-2.5 px-3.5 rounded-[10px] border bg-surface2 dark:bg-surface2-dark border-border dark:border-border-dark">
          <Text className="text-[13px] font-semibold text-ink dark:text-ink-dark">
            Tap map to place {mode === "start" ? "start" : "end"} pin
          </Text>
        </View>
      )}

      {/* ── Actions ── */}
      <View className="flex-row px-4 gap-2 mb-2">
        {/* Travel mode toggle - only when both pins set */}
        {startPin && endPin && (
          <View className="flex-row rounded-xl border overflow-hidden bg-surface dark:bg-surface-dark border-border dark:border-border-dark">
            <TouchableOpacity
              onPress={() => { setTravelMode('cycling'); setRoutes([]); }}
              className={`px-3.5 py-2.5 items-center justify-center ${travelMode === 'cycling' ? "bg-ink dark:bg-ink-dark" : ""}`}
              activeOpacity={0.8}
            >
              <Ionicons name="bicycle" size={16} color={travelMode === 'cycling' ? t.bg : t.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => { setTravelMode('walking'); setRoutes([]); }}
              className={`px-3.5 py-2.5 items-center justify-center ${travelMode === 'walking' ? "bg-ink dark:bg-ink-dark" : ""}`}
              activeOpacity={0.8}
            >
              <Feather name="user" size={16} color={travelMode === 'walking' ? t.bg : t.textMuted} />
            </TouchableOpacity>
          </View>
        )}
        {startPin && endPin && (
          <TouchableOpacity
            className={`flex-1 rounded-xl py-[15px] items-center ${canAnalyze
                ? "bg-ink dark:bg-ink-dark"
                : "bg-surface dark:bg-surface-dark border border-border dark:border-border-dark opacity-50"
              }`}
            onPress={analyze}
            disabled={!canAnalyze}
            activeOpacity={0.8}
          >
            <Text className={`font-black text-sm tracking-[0.5px] ${canAnalyze ? "text-bg dark:text-bg-dark" : "text-inkMuted dark:text-inkMuted-dark"}`}>
              {loading ? "Analyzing…" : "Analyze Routes"}
            </Text>
          </TouchableOpacity>
        )}
        {(startPin || routes.length > 0) && (
          <TouchableOpacity
            className="w-[50px] rounded-xl border items-center justify-center bg-surface dark:bg-surface-dark border-border dark:border-border-dark"
            onPress={reset} activeOpacity={0.7}
          >
            <Text className="text-base font-bold text-inkSub dark:text-inkSub-dark">✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {error && <Text className="text-danger text-xs px-4 mb-1.5 font-semibold">Error: {error}</Text>}

      {/* ── Map ── */}
      <View className="flex-1">
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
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
              <View className="w-7 h-7 rounded-full items-center justify-center border-2 bg-bg dark:bg-bg-dark border-ink dark:border-ink-dark">
                <Text className="font-black text-[13px] text-ink dark:text-ink-dark">A</Text>
              </View>
            </Marker>
          )}
          {endPin && (
            <Marker coordinate={endPin} anchor={{ x: 0.5, y: 0.5 }}>
              <View className="w-7 h-7 rounded-full items-center justify-center border-2 bg-ink dark:bg-ink-dark border-bg dark:border-bg-dark">
                <Text className="font-black text-[13px] text-bg dark:text-bg-dark">B</Text>
              </View>
            </Marker>
          )}
        </MapView>
      </View>

      {/* ── Bottom Sheet ── */}
      <BottomSheet sheetRef={sheetRef} initialSnap={SNAP.PEEK}>
        {loading && <LoadingOverlay message={loadingMsg} />}
        {!loading && routes.length === 0 && (
          <View className="px-5 pt-1">
            <EmptyState startPin={startPin} endPin={endPin} />
          </View>
        )}
        {!loading && sortedRoutes.length > 0 && (
          <>
            {/* ── Arrow nav + counter ── */}
            <View className="flex-row items-center justify-between mb-1">
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  const next = Math.max(0, cardIndex - 1);
                  flatListRef.current?.scrollToIndex({ index: next, animated: true });
                  setCardIndex(next);
                }}
                disabled={cardIndex === 0}
                className={`w-10 h-10 items-center justify-center ${cardIndex === 0 ? "opacity-25" : "opacity-100"}`}
              >
                <Text className="text-[32px] leading-9 text-sheetText dark:text-sheetText-dark">‹</Text>
              </TouchableOpacity>
              <Text className="text-sm font-extrabold text-sheetTextSub dark:text-sheetTextSub-dark">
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
                className={`w-10 h-10 items-center justify-center ${cardIndex === sortedRoutes.length - 1 ? "opacity-25" : "opacity-100"}`}
              >
                <Text className="text-[32px] leading-9 text-sheetText dark:text-sheetText-dark">›</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              ref={flatListRef}
              data={sortedRoutes}
              horizontal
              snapToInterval={SCREEN_WIDTH}
              snapToAlignment="start"
              decelerationRate="fast"
              showsHorizontalScrollIndicator={false}
              keyExtractor={(r, i) => r.name + "-" + i}
              onViewableItemsChanged={onViewableChanged}
              viewabilityConfig={viewabilityConfig}
              style={{ flexGrow: 0 }}
              renderItem={({ item, index }) => (
                <View className="px-5 pb-4" style={{ width: SCREEN_WIDTH }}>
                  <RouteCard route={item} index={index} />
                </View>
              )}
            />

            {/* ── Static Footer (Start Button) ── */}
            <View className="px-5 pt-1 pb-3" />
          </>
        )}
      </BottomSheet>
    </View>
  );
}

export default function Index() {
  const { session, profile } = useAuth();
  // AuthGate redirects after render. Avoid starting location and Maps before then.
  if (!session || !profile) return null;

  // The Android Maps SDK throws on a native thread if the key is absent.
  if (Platform.OS === "android" && !GOOGLE_MAPS_API_KEY.trim()) {
    return (
      <View className="flex-1 items-center justify-center px-8 bg-bg dark:bg-bg-dark">
        <Text className="text-xl font-bold text-ink dark:text-ink-dark">Map unavailable</Text>
        <Text className="mt-2 text-center text-inkSub dark:text-inkSub-dark">
          This build is missing its Google Maps API key.
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <Screen />
    </SafeAreaProvider>
  );
}
