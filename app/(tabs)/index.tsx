import { useState, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar,
  Animated,
} from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import MapView, { MapPressEvent } from "react-native-maps";

import { ACCENT, API_URL, ROUTE_STROKES } from "../constants";
import MapSection    from "./MapSection";
import PinBar        from "./PinBar";
import RouteCard     from "./RouteCard";
import LoadingOverlay from "./LoadingOverlay";
import EmptyState    from "./EmptyState";

type LatLon        = { latitude: number; longitude: number };
type SelectingMode = "start" | "end" | null;

function InnerScreen() {
  const insets  = useSafeAreaInsets();
  const mapRef  = useRef<MapView>(null);

  const [selecting, setSelecting]         = useState<SelectingMode>(null);
  const [startPin, setStartPin]           = useState<LatLon | null>(null);
  const [endPin, setEndPin]               = useState<LatLon | null>(null);
  const [routes, setRoutes]               = useState<any[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<string | null>(null);
  const [loading, setLoading]             = useState(false);
  const [error, setError]                 = useState<string | null>(null);

  // Bottom sheet slide animation
  const sheetAnim = useRef(new Animated.Value(0)).current;

  const showSheet = () => {
    Animated.spring(sheetAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();
  };

  // ── Map tap handler ──────────────────────────────────────────────────────────
  const handleMapPress = (e: MapPressEvent) => {
    if (!selecting) return;
    const coord = e.nativeEvent.coordinate;
    if (selecting === "start") {
      setStartPin(coord);
      setSelecting("end");
    } else {
      setEndPin(coord);
      setSelecting(null);
    }
  };

  // ── Fetch routes ─────────────────────────────────────────────────────────────
  const handleAnalyze = async () => {
    if (!startPin || !endPin) return;
    setLoading(true);
    setError(null);
    setRoutes([]);

    try {
      const res = await fetch(`${API_URL}/routes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          start: [startPin.longitude, startPin.latitude],
          end:   [endPin.longitude,   endPin.latitude],
        }),
      });
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const data = await res.json();
      setRoutes(data.routes);
      setSelectedRoute(data.recommended);
      showSheet();

      mapRef.current?.fitToCoordinates([startPin, endPin], {
        edgePadding: { top: 60, right: 40, bottom: 40, left: 40 },
        animated: true,
      });
    } catch (err: any) {
      setError(err.message ?? "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setStartPin(null);
    setEndPin(null);
    setRoutes([]);
    setSelectedRoute(null);
    setError(null);
    setSelecting(null);
    sheetAnim.setValue(0);
  };

  const canAnalyze = !!(startPin && endPin && !loading);

  // Bottom sheet translate
  const sheetTranslate = sheetAnim.interpolate({
    inputRange:  [0, 1],
    outputRange: [300, 0],
  });

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />

      {/* ── Header ── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.appName}>
            CLEAN<Text style={{ color: ACCENT }}>ROUTE</Text>
          </Text>
          <Text style={styles.appSub}>POLLUTION-AWARE NAVIGATION</Text>
        </View>
        <View style={styles.liveChip}>
          <View style={[styles.liveDot, { backgroundColor: ACCENT }]} />
          <Text style={[styles.liveText, { color: ACCENT }]}>LIVE AQI</Text>
        </View>
      </View>

      {/* ── Pin selector ── */}
      <PinBar
        selecting={selecting}
        startPin={startPin}
        endPin={endPin}
        onSelectStart={() => setSelecting(selecting === "start" ? null : "start")}
        onSelectEnd={()   => setSelecting(selecting === "end"   ? null : "end")}
      />

      {/* ── Hint bar (only when selecting) ── */}
      {selecting && (
        <View style={styles.hintBar}>
          <Text style={styles.hintText}>
            📍 TAP MAP TO SET {selecting === "start" ? "FROM" : "TO"} POINT
          </Text>
        </View>
      )}

      {/* ── Action row ── */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={[styles.analyzeBtn, !canAnalyze && styles.analyzeBtnOff]}
          onPress={handleAnalyze}
          disabled={!canAnalyze}
          activeOpacity={0.85}
        >
          <Text style={[styles.analyzeBtnText, !canAnalyze && { color: "#2a2a2a" }]}>
            ANALYZE ROUTES →
          </Text>
        </TouchableOpacity>

        {(startPin || endPin || routes.length > 0) && (
          <TouchableOpacity style={styles.resetBtn} onPress={handleReset} activeOpacity={0.8}>
            <Text style={styles.resetText}>↺</Text>
          </TouchableOpacity>
        )}
      </View>

      {error && <Text style={styles.errorText}>⚠ {error}</Text>}

      {/* ── Map ── */}
      <MapSection
        mapRef={mapRef}
        startPin={startPin}
        endPin={endPin}
        routes={routes}
        selectedRoute={selectedRoute}
        onMapPress={handleMapPress}
      />

      {/* ── Bottom section — only shows after analyze ── */}
      <Animated.View
        style={[
          styles.bottomSheet,
          { transform: [{ translateY: sheetTranslate }] },
          { paddingBottom: insets.bottom + 8 },
        ]}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Loading state */}
          {loading && <LoadingOverlay />}

          {/* Empty / guide state */}
          {!loading && routes.length === 0 && (
            <EmptyState startPin={startPin} endPin={endPin} />
          )}

          {/* Routes */}
          {!loading && routes.length > 0 && (
            <>
              <View style={styles.resultsHeader}>
                <Text style={styles.resultsTitle}>{routes.length} ROUTES COMPARED</Text>
                <Text style={[styles.resultsSub, { color: ACCENT }]}>
                  SORTED BY SAFETY
                </Text>
              </View>

              {[...routes]
                .sort((a, b) => a.summary.avg_aqi - b.summary.avg_aqi)
                .map((route, i) => (
                  <RouteCard
                    key={route.name}
                    route={route}
                    index={routes.indexOf(route)}
                    selected={selectedRoute === route.name}
                    onPress={() => setSelectedRoute(route.name)}
                    animDelay={i * 100}
                  />
                ))}
            </>
          )}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

export default function MapScreen() {
  return (
    <SafeAreaProvider>
      <InnerScreen />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root:             { flex: 1, backgroundColor: "#000000" },

  // Header
  header:           { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#111111" },
  appName:          { color: "#ffffff", fontSize: 20, fontWeight: "900", letterSpacing: 3 },
  appSub:           { color: "#2a2a2a", fontSize: 9, letterSpacing: 2, marginTop: 2 },
  liveChip:         { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: "#1a1a1a", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  liveDot:          { width: 6, height: 6, borderRadius: 3 },
  liveText:         { fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },

  // Hint
  hintBar:          { backgroundColor: ACCENT, marginHorizontal: 16, borderRadius: 8, paddingVertical: 7, alignItems: "center", marginBottom: 6 },
  hintText:         { color: "#000000", fontSize: 10, fontWeight: "900", letterSpacing: 1.5 },

  // Actions
  actionRow:        { flexDirection: "row", paddingHorizontal: 16, gap: 8, marginBottom: 6 },
  analyzeBtn:       { flex: 1, backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  analyzeBtnOff:    { backgroundColor: "#0f0f0f", borderWidth: 1, borderColor: "#1a1a1a" },
  analyzeBtnText:   { color: "#000000", fontWeight: "900", fontSize: 12, letterSpacing: 2 },
  resetBtn:         { width: 48, backgroundColor: "#0f0f0f", borderRadius: 12, borderWidth: 1, borderColor: "#1a1a1a", alignItems: "center", justifyContent: "center" },
  resetText:        { color: "#ffffff", fontSize: 18 },
  errorText:        { color: "#ff3b30", fontSize: 11, textAlign: "center", marginBottom: 6, paddingHorizontal: 16 },

  // Bottom sheet
  bottomSheet:      { flex: 1, backgroundColor: "#000000", borderTopWidth: 1, borderTopColor: "#111111" },
  scrollContent:    { paddingHorizontal: 16, paddingTop: 12 },
  resultsHeader:    { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  resultsTitle:     { color: "#ffffff", fontWeight: "900", fontSize: 11, letterSpacing: 2 },
  resultsSub:       { fontSize: 10, letterSpacing: 1.5 },
});
