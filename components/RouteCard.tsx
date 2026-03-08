import { useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from "react-native";
import { ACCENT, ROUTE_STROKES, getRiskStyle, getCigLabel } from "../constants";

interface RouteCardProps {
  route: any;
  index: number;
  selected: boolean;
  onPress: () => void;
  animDelay?: number;
}

export default function RouteCard({ route, index, selected, onPress, animDelay = 0 }: RouteCardProps) {
  const risk        = getRiskStyle(route.summary.risk_level);
  const strokeColor = ROUTE_STROKES[index] ?? ACCENT;
  const aqiPct      = Math.min((route.summary.avg_aqi / 300) * 100, 100);
  const cigs        = route.summary.cigarettes ?? 0;
  const cigInfo     = getCigLabel(cigs);

  // Slide-up + fade animation on mount
  const slideAnim = useRef(new Animated.Value(40)).current;
  const fadeAnim  = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        delay: animDelay,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay: animDelay,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ transform: [{ translateY: slideAnim }], opacity: fadeAnim }}>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.88}
        style={[styles.card, selected && { borderColor: strokeColor, backgroundColor: "#0c0c0c" }]}
      >
        {/* Recommended tag */}
        {route.recommended && (
          <View style={[styles.recBadge, { backgroundColor: ACCENT }]}>
            <Text style={styles.recText}>★ SAFEST ROUTE</Text>
          </View>
        )}

        {/* Header row */}
        <View style={[styles.headerRow, route.recommended && { marginTop: 10 }]}>
          <View style={styles.leftCol}>
            <View style={[styles.dot, { backgroundColor: strokeColor }]} />
            <View>
              <Text style={styles.routeName}>{route.name}</Text>
              <View style={[styles.riskPill, { backgroundColor: risk.bg }]}>
                <Text style={[styles.riskText, { color: risk.text }]}>{risk.label}</Text>
              </View>
            </View>
          </View>
          <View style={styles.aqiCol}>
            <Text style={[styles.aqiNum, { color: strokeColor }]}>{route.summary.avg_aqi}</Text>
            <Text style={styles.aqiUnit}>AQI</Text>
          </View>
        </View>

        {/* AQI progress bar */}
        <View style={styles.barBg}>
          <Animated.View
            style={[styles.barFill, { width: `${aqiPct}%` as any, backgroundColor: strokeColor }]}
          />
        </View>

        {/* Cigarette row */}
        <View style={[styles.cigRow, selected && { borderColor: strokeColor + "30" }]}>
          <View style={styles.cigLeft}>
            <Text style={styles.cigEmoji}>🚬</Text>
            <View>
              <Text style={styles.cigTitle}>Cigarette Equivalent</Text>
              <Text style={styles.cigSub}>{cigInfo.emoji} {cigInfo.label}</Text>
            </View>
          </View>
          <View style={styles.cigRight}>
            <Text style={[styles.cigVal, { color: selected ? strokeColor : "#ffffff" }]}>
              {cigs}
            </Text>
            <Text style={styles.cigUnit2}>cigs</Text>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          {[
            { label: "DIST",    value: `${route.summary.distance_km}km` },
            { label: "TIME",    value: `${route.summary.duration_min}m`  },
            { label: "INHALED", value: `${route.summary.exposure_mg}mg`  },
          ].map(({ label, value }) => (
            <View key={label} style={[styles.statBox, selected && { borderColor: "#2a2a2a" }]}>
              <Text style={styles.statVal}>{value}</Text>
              <Text style={styles.statLbl}>{label}</Text>
            </View>
          ))}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card:       { backgroundColor: "#0a0a0a", borderRadius: 16, padding: 14, borderWidth: 1, borderColor: "#1c1c1c", marginBottom: 10 },
  recBadge:   { alignSelf: "flex-start", borderRadius: 5, paddingHorizontal: 8, paddingVertical: 3, marginBottom: 6 },
  recText:    { color: "#000000", fontSize: 9, fontWeight: "900", letterSpacing: 1.5 },
  headerRow:  { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  leftCol:    { flexDirection: "row", alignItems: "center", gap: 10 },
  dot:        { width: 10, height: 10, borderRadius: 5 },
  routeName:  { color: "#ffffff", fontWeight: "900", fontSize: 17, letterSpacing: 0.5 },
  riskPill:   { marginTop: 4, borderRadius: 4, paddingHorizontal: 7, paddingVertical: 2, alignSelf: "flex-start" },
  riskText:   { fontSize: 9, fontWeight: "800", letterSpacing: 1.5 },
  aqiCol:     { alignItems: "flex-end" },
  aqiNum:     { fontSize: 34, fontWeight: "900", lineHeight: 38 },
  aqiUnit:    { color: "#333333", fontSize: 10, fontWeight: "700", letterSpacing: 2 },
  barBg:      { height: 2, backgroundColor: "#181818", borderRadius: 1, marginBottom: 12, overflow: "hidden" },
  barFill:    { height: 2, borderRadius: 1 },
  cigRow:     { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "#0e0e0e", borderRadius: 10, borderWidth: 1, borderColor: "#1c1c1c", padding: 12, marginBottom: 10 },
  cigLeft:    { flexDirection: "row", alignItems: "center", gap: 10 },
  cigEmoji:   { fontSize: 24 },
  cigTitle:   { color: "#ffffff", fontWeight: "700", fontSize: 12 },
  cigSub:     { color: "#444444", fontSize: 10, marginTop: 2 },
  cigRight:   { alignItems: "flex-end" },
  cigVal:     { fontWeight: "900", fontSize: 22 },
  cigUnit2:   { color: "#444444", fontSize: 10, letterSpacing: 1 },
  statsRow:   { flexDirection: "row", gap: 8 },
  statBox:    { flex: 1, backgroundColor: "#000000", borderRadius: 8, borderWidth: 1, borderColor: "#181818", padding: 10, alignItems: "center" },
  statVal:    { color: "#ffffff", fontWeight: "800", fontSize: 13 },
  statLbl:    { color: "#333333", fontSize: 9, letterSpacing: 1.5, marginTop: 2 },
});
