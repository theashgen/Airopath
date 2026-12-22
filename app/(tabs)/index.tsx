import FeatureTour from "@/components/FeatureTour";
import TravelModes from "@/components/map/TravelModes";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { Tap, appear, selectionFeedback } from "@/components/common/Motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import MapView, { Circle, MapPressEvent, Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Brand from "@/components/common/Brand";
import BottomSheet from "@/components/map/BottomSheet";
import EmptyState from "@/components/common/EmptyState";
import LoadingOverlay from "@/components/common/LoadingOverlay";
import LocationSearch, { LatLon } from "@/components/map/LocationSearch";
import PinBar, { Pin } from "@/components/map/PinBar";
import RouteCard from "@/components/map/RouteCard";
import { GOOGLE_MAPS_API_KEY, SIMULATE_AQI } from "@/constants/env";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { analyzeRoutes, type TravelMode, type TripRoute } from "@/lib/routeService";
import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { router } from "expo-router";

const LOCATION_CACHE_KEY = "@airopath_last_location";

type Mode = "start" | "end" | null;
type TripResults = Partial<Record<TravelMode, { routes: TripRoute[]; cardIndex: number }>>;

function Screen() {
  const { activity } = useAuth();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const mapRef = useRef<MapView>(null);
  const { theme: t } = useTheme();

  const [searchTarget, setSearchTarget] = useState<"start" | "end" | null>(null);
  const [mode, setMode] = useState<Mode>(null);
  const [startPin, setStartPin] = useState<LatLon | null>(null);
  const [endPin, setEndPin] = useState<LatLon | null>(null);
  const [startLabel, setStartLabel] = useState<string | null>(null);
  const [endLabel, setEndLabel] = useState<string | null>(null);
  const [results, setResults] = useState<TripResults>({});
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [modeOverride, setTravelMode] = useState<TravelMode | null>(null);
  const travelMode = modeOverride ?? (activity === "walker" ? "walking" : "cycling");
  const routes = results[travelMode]?.routes;
  const cardIndex = results[travelMode]?.cardIndex ?? 0;
  const comparison = useRef<AbortController | null>(null);
  useEffect(() => () => comparison.current?.abort(), []);
  const [mapRegion, setMapRegion] = useState({
    latitude: 31.326,
    longitude: 75.5762,
    latitudeDelta: 0.12,
    longitudeDelta: 0.12,
  });

  const edited = useRef(false);
  // ── Location on mount ─────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();

        if (status === "granted") {
          // ── Stage 1: instant — use last known OS position ──────
          const applyCoords = (coords: LatLon, label = "My Location") => {
            if (edited.current) return;
            setStartPin(coords);
            setStartLabel(label);
            setMapRegion({
              ...coords,
              latitudeDelta: 0.04,
              longitudeDelta: 0.04,
            });
            mapRef.current?.animateToRegion(
              { ...coords, latitudeDelta: 0.04, longitudeDelta: 0.04 },
              reduced ? 0 : 400,
            );
          };

          const last = await Location.getLastKnownPositionAsync();
          if (last) {
            const coords: LatLon = {
              latitude: last.coords.latitude,
              longitude: last.coords.longitude,
            };
            applyCoords(coords);
            // also persist immediately so denial-fallback has fresh data
            AsyncStorage.setItem(LOCATION_CACHE_KEY, JSON.stringify(coords));
          }

          // ── Stage 2: background — get a fresh fix quietly ──────
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low })
            .then((pos) => {
              const fresh: LatLon = {
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
              };
              // only move if meaningfully different from what's showing (>~50 m)
              const delta =
                Math.abs(fresh.latitude - (last?.coords.latitude ?? 0)) +
                Math.abs(fresh.longitude - (last?.coords.longitude ?? 0));
              if (!last || delta > 0.0005) applyCoords(fresh);
              AsyncStorage.setItem(LOCATION_CACHE_KEY, JSON.stringify(fresh));
            })
            .catch(() => {
              /* ignore — stage 1 already showed something */
            });
        } else {
          // Permission denied — fall back to AsyncStorage cache for map centre
          const cached = await AsyncStorage.getItem(LOCATION_CACHE_KEY);
          if (cached && !edited.current) {
            const coords: LatLon = JSON.parse(cached);
            setMapRegion({
              ...coords,
              latitudeDelta: 0.04,
              longitudeDelta: 0.04,
            });
            mapRef.current?.animateToRegion(
              { ...coords, latitudeDelta: 0.04, longitudeDelta: 0.04 },
              reduced ? 0 : 600,
            );
          }
        }
      } catch {
        // Silently fall back to default region
      }
    })();
  }, [reduced]);

  const selected = routes?.[cardIndex];
  const line = useMemo(
    () =>
      selected?.map_data.coordinates.map(([longitude, latitude]) => ({
        latitude,
        longitude,
      })),
    [selected],
  );
  const [collapsed, setCollapsed] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [mapHeight, setMapHeight] = useState(0);
  const [sheetHeight, setSheetHeight] = useState(0);
  const mapPadding = useMemo(
    () => ({
      top: 0,
      left: 0,
      right: 0,
      bottom: Math.max(0, Math.min(sheetHeight, mapHeight - 110)),
    }),
    [sheetHeight, mapHeight],
  );
  useEffect(() => {
    if (!mapReady || !startPin || !endPin || mapHeight < 110) return;
    mapRef.current?.fitToCoordinates([startPin, endPin, ...(line ?? [])], {
      edgePadding: { top: 36, right: 40, bottom: 36, left: 40 },
      animated: !reduced,
    });
  }, [mapHeight, mapPadding, mapReady, startPin, endPin, line, reduced]);

  /* ── Location search ──────────────────────────────────────── */
  const animatePinDrop = (coords: LatLon, otherPin: LatLon | null) => {
    // The fit effect handles two pins and any later changes to the map height.
    if (!otherPin)
      mapRef.current?.animateToRegion(
        { ...coords, latitudeDelta: 0.04, longitudeDelta: 0.04 },
        reduced ? 0 : 400,
      );
  };

  const clearAnalysis = () => {
    edited.current = true;
    setCollapsed(false);
    setResults({});
    setError(null);
    setMode(null);
  };

  const onLocationSelect = (label: string, coords: LatLon) => {
    clearAnalysis();
    let other: LatLon | null = null;
    if (searchTarget === "start") {
      setStartPin(coords);
      setStartLabel(label);
      other = endPin;
    } else {
      setEndPin(coords);
      setEndLabel(label);
      other = startPin;
    }
    setSearchTarget(null);
    animatePinDrop(coords, other);
  };

  const onFallbackMapTap = () => {
    setCollapsed(false);
    setMode(searchTarget);
    setSearchTarget(null);
  };

  const onMapPress = (e: MapPressEvent) => {
    if (!mode) return;
    selectionFeedback();
    clearAnalysis();
    const c = e.nativeEvent.coordinate;
    if (mode === "start") {
      setStartPin(c);
      setStartLabel(null);
      setMode(endPin ? null : "end");
      animatePinDrop(c, endPin);
    } else {
      setEndPin(c);
      setEndLabel(null);
      setMode(null);
      animatePinDrop(c, startPin);
    }
  };

  /* ── Analyze ──────────────────────────────────────────────── */
  const analyze = async () => {
    if (!startPin || !endPin || comparison.current) return;
    const controller = new AbortController();
    comparison.current = controller;
    setTravelMode(travelMode);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    setError(null);
    setLoadingMsg("Finding routes…");
    try {
      const validRoutes = await analyzeRoutes(
        startPin,
        endPin,
        setLoadingMsg,
        travelMode,
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setResults((saved) => ({ ...saved, [travelMode]: { routes: validRoutes, cardIndex: 0 } }));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      if (!controller.signal.aborted)
        setError(e instanceof Error ? e.message : "Couldn’t compare routes. Try again.");
    } finally {
      if (comparison.current === controller) {
        comparison.current = null;
        setLoading(false);
      }
    }
  };

  const cancelComparison = () => {
    comparison.current?.abort();
    comparison.current = null;
    setLoading(false);
  };

  const reset = () => {
    setTravelMode(null);
    setStartPin(null);
    setEndPin(null);
    setStartLabel(null);
    setEndLabel(null);
    clearAnalysis();
  };

  const swap = () => {
    clearAnalysis();
    setStartPin(endPin);
    setEndPin(startPin);
    setStartLabel(endLabel);
    setEndLabel(startLabel);
  };
  const chooseRoute = (index: number) => {
    if (!routes || index === cardIndex) return;
    selectionFeedback();
    setResults((saved) => ({ ...saved, [travelMode]: { routes, cardIndex: index } }));
  };
  const aqiLabel = SIMULATE_AQI ? "Simulated AQI" : "Avg. AQI";
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      {searchTarget && (
        <LocationSearch
          target={searchTarget}
          onSelect={onLocationSelect}
          onTapMap={onFallbackMapTap}
          onClose={() => setSearchTarget(null)}
        />
      )}
      <View className="px-4 pb-3">
        <View className="flex-row justify-between items-center py-1">
          <Brand />
          <View className="flex-row items-center">
            {(startPin || endPin) && !loading && (
              <Tap
                accessibilityRole="button"
                onPress={reset}
                className="min-h-[48px] justify-center px-3"
              >
                <Text className="font-semibold" style={{ color: t.textSub }}>
                  Clear
                </Text>
              </Tap>
            )}
            <Tap
              accessibilityRole="button"
              accessibilityLabel="Profile"
              className="w-12 h-12 justify-center items-center"
              onPress={() => router.push("/profile")}
            >
              <Feather name="user" size={22} color={t.text} />
            </Tap>
          </View>
        </View>
        <PinBar
          selecting={mode}
          startPin={startPin}
          endPin={endPin}
          startLabel={startLabel}
          endLabel={endLabel}
          disabled={loading}
          onSelectStart={() => setSearchTarget("start")}
          onSelectEnd={() => setSearchTarget("end")}
          onSwap={swap}
        />
      </View>
      <View className="flex-1" onLayout={(e) => setMapHeight(e.nativeEvent.layout.height)}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          provider={PROVIDER_GOOGLE}
          customMapStyle={t.mapStyle}
          mapPadding={mapReady ? mapPadding : undefined}
          onMapReady={() => setMapReady(true)}
          onPress={onMapPress}
          initialRegion={mapRegion}
          toolbarEnabled={false}
        >
          {startPin && (
            <Marker coordinate={startPin} anchor={{ x: 0.5, y: 0.5 }}>
              <Pin start />
            </Marker>
          )}
          {endPin && (
            <Marker coordinate={endPin} anchor={{ x: 0.5, y: 0.5 }}>
              <Pin start={false} />
            </Marker>
          )}
          {/* Keep one native path between the pins and the variable-length sample list.
              Switching to an uncomputed mode clears its points without removing the overlay. */}
          {(results.cycling || results.walking) && (
            <Polyline
              coordinates={line ?? []}
              strokeColor={line ? t.text : "transparent"}
              strokeWidth={6}
              zIndex={2}
            />
          )}
          {selected?.map_data.aqi_points.map((pt, i) => (
            <Circle
              key={i}
              center={{ latitude: pt.lat, longitude: pt.lon }}
              radius={350}
              fillColor={pt.aqi > 150 ? "#ff74551f" : "#80b67524"}
              strokeColor={pt.aqi > 150 ? "#ff745544" : "#80b67542"}
              strokeWidth={1}
            />
          ))}
        </MapView>
      </View>
      <BottomSheet
        draggable={!mode && !loading}
        onHeightChange={setSheetHeight}
        collapsed={collapsed}
        onCollapse={setCollapsed}
        title={
          selected && !mode
            ? collapsed
              ? selected.name + " · " + aqiLabel + " " + selected.displayAqi
              : aqiLabel + " · lower is better"
            : undefined
        }
      >
        {mode ? (
          <View className="flex-row items-center gap-4 py-3">
            <Text className="text-base font-bold flex-1" style={{ color: t.sheetText }}>
              Tap the map to set your {mode === "start" ? "starting point" : "destination"}.
            </Text>
            <Tap
              accessibilityRole="button"
              onPress={() => setMode(null)}
              className="min-h-[48px] justify-center"
            >
              <Text className="font-bold text-base" style={{ color: t.sheetText }}>
                Cancel
              </Text>
            </Tap>
          </View>
        ) : loading ? (
          <LoadingOverlay message={loadingMsg} onCancel={cancelComparison} />
        ) : !startPin || !endPin ? (
          <EmptyState start={!startPin} onPress={() => setSearchTarget(startPin ? "end" : "start")} />
        ) : (
          <>
            <TravelModes
              travelMode={travelMode}
              onChange={(mode) => {
                setError(null);
                setTravelMode(mode);
              }}
            />
            {error && (
              <Animated.View entering={appear}>
                <View className="flex-row gap-3 items-center pb-4">
                  <Feather name="alert-circle" size={20} color={t.sheetText} />
                  <Text
                    accessibilityRole="alert"
                    className="flex-1 text-sm"
                    style={{ color: t.sheetText }}
                  >
                    {error}
                  </Text>
                </View>
              </Animated.View>
            )}
            {routes ? (
              <View accessibilityRole="radiogroup">
                {routes.map((route, index) => (
                  <RouteCard
                    key={route.name}
                    route={route}
                    selected={index === cardIndex}
                    onPress={() => chooseRoute(index)}
                  />
                ))}
              </View>
            ) : (
              <Tap
                accessibilityRole="button"
                onPress={analyze}
                className="flex-row gap-3 items-center justify-center rounded-xl py-4"
                style={{ backgroundColor: t.sheetText }}
              >
                <Feather name={error ? "refresh-cw" : "wind"} color={t.sheetBg} size={20} />
                <Text className="text-base font-bold" style={{ color: t.sheetBg }}>
                  {error ? "Try again" : "Compare routes"}
                </Text>
              </Tap>
            )}
          </>
        )}
      </BottomSheet>
    </View>
  );
}

export default function Index() {
  const { theme: t } = useTheme();
  const { user } = useAuth();
  const tourKey = "@airopath/tour/v1/" + user?.id;
  const [showTour, setShowTour] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(tourKey)
      .then((seen) => {
        if (active) setShowTour(!seen);
      })
      .catch(() => {
        if (active) setShowTour(false);
      });
    return () => {
      active = false;
    };
  }, [tourKey]);

  if (showTour === null) return <View style={{ flex: 1, backgroundColor: t.bg }} />;
  if (showTour)
    return (
      <FeatureTour
        onFinish={() => {
          setShowTour(false);
          AsyncStorage.setItem(tourKey, "seen").catch(() =>
            console.warn("Could not save tour preference"),
          );
        }}
      />
    );
  if (!GOOGLE_MAPS_API_KEY.trim())
    return (
      <View className="flex-1 items-center justify-center px-8 gap-3" style={{ backgroundColor: t.bg }}>
        <Feather name="map" size={38} color={t.accent} />
        <Text className="text-xl font-bold" style={{ color: t.text }}>
          Map unavailable
        </Text>
        <Text className="text-center" style={{ color: t.textSub }}>
          This build is missing its Google Maps API key.
        </Text>
      </View>
    );
  return <Screen />;
}
