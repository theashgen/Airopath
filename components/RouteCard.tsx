import { Feather } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { RISK, type RiskLevel } from "../constants/theme";
import { useTheme } from "./ThemeContext";

interface Props {
  route: any;
  index: number;
}

// AQI gradient bar segments: green → yellow → orange → red
const GRADIENT = ["#00C853", "#64DD17", "#FFD600", "#FF6D00", "#D50000"];

function AqiBar({ aqi }: { aqi: number }) {
  const pct = Math.min(aqi / 300, 1);
  return (
    <View style={bar.wrap}>
      {/* Track */}
      <View style={bar.track}>
        {GRADIENT.map((c, i) => (
          <View key={i} style={[bar.seg, { backgroundColor: c }]} />
        ))}
      </View>
      {/* Thumb */}
      <View style={[bar.thumb, { left: `${pct * 100}%` as any }]} />
    </View>
  );
}

const bar = StyleSheet.create({
  wrap: { height: 14, justifyContent: "center", marginTop: 4 },
  track: { flexDirection: "row", height: 5, borderRadius: 3, overflow: "hidden" },
  seg: { flex: 1 },
  thumb: { position: "absolute", width: 11, height: 11, borderRadius: 6, backgroundColor: "#fff", borderWidth: 2, borderColor: "#333", marginLeft: -5 },
});

export default function RouteCard({ route, index }: Props) {
  const { theme: t, isDark } = useTheme();
  const risk = RISK[route.summary.risk_level as RiskLevel] ?? RISK.Unhealthy;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1, duration: 260, useNativeDriver: true,
    }).start();
  }, [index]);

  const isRecommended = !!route.recommended;

  return (
    <Animated.View style={{ opacity: fadeAnim }}>
      {/* ── Icon + title ── */}
      <View style={s.titleRow}>
        <View style={[s.iconBubble, { backgroundColor: t.bg }]}>
          <Feather
            name={route.mode === 'walking' ? 'user' : 'wind'}
            size={24}
            color={t.text}
          />
        </View>
        <View style={s.titleCol}>
          {isRecommended && (
            <Text style={[s.badge, { color: t.sheetText }]}>RECOMMENDED</Text>
          )}
          <Text style={[s.title, { color: t.sheetText }]}>
            {route.name}
          </Text>
          {/* Activity mode tag */}
          <Text style={[s.modeBadge, { color: t.sheetTextSub }]}>
            {route.mode === 'walking' ? 'Walking' : 'Cycling'} · ~{route.summary.speed_kmh} km/h
          </Text>
        </View>
      </View>

      {/* ── Stats row ── */}
      <View style={s.statsRow}>
        <View style={s.statCell}>
          <Text style={[s.statLabel, { color: t.sheetTextSub }]}>Air quality</Text>
          <Text style={[s.statValue, { color: risk.color }]}>{risk.label}</Text>
        </View>
        <View style={[s.divider, { backgroundColor: t.sheetBorder }]} />
        <View style={s.statCell}>
          <Text style={[s.statLabel, { color: t.sheetTextSub }]}>Est. time</Text>
          <Text style={[s.statValue, { color: t.sheetText }]}>
            {route.summary.duration_min} min
          </Text>
        </View>
        <View style={[s.divider, { backgroundColor: t.sheetBorder }]} />
        <View style={s.statCell}>
          <Text style={[s.statLabel, { color: t.sheetTextSub }]}>Distance</Text>
          <Text style={[s.statValue, { color: t.sheetText }]}>
            {route.summary.distance_km} km
          </Text>
        </View>
      </View>

      {/* ── AQI gradient bar ── */}
      <View style={s.barSection}>
        <AqiBar aqi={route.summary.avg_aqi} />
        {/* Rich footer: AQI + cigar consumption by activity */}
        <View style={s.aqiFooter}>
          <Text style={[s.aqiNote, { color: t.sheetTextSub }]}>
            AQI {route.summary.avg_aqi}
          </Text>
          <View style={s.cigaretteRow}>
            <Feather name="alert-circle" size={12} color={t.sheetTextSub} style={{ marginTop: 2 }} />
            <Text style={[s.aqiNote, { color: t.sheetTextSub }]}>
              {route.summary.cigarettes} cig equiv.{"\n"}while {route.mode === 'walking' ? 'walking' : 'cycling'}
            </Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  titleRow: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 14 },
  iconBubble: { width: 56, height: 56, borderRadius: 18, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  titleCol: { flex: 1, gap: 2 },
  badge: { fontSize: 11, fontWeight: "800", letterSpacing: 1.5 },
  title: { fontSize: 26, fontWeight: "900", letterSpacing: -0.5 },
  modeBadge: { fontSize: 12, fontWeight: "600" },
  statsRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  statCell: { flex: 1, gap: 4 },
  statLabel: { fontSize: 12, fontWeight: "600", letterSpacing: 0.2 },
  statValue: { fontSize: 20, fontWeight: "800", letterSpacing: -0.3 },
  divider: { width: 1, height: 40, marginHorizontal: 12 },
  barSection: { marginBottom: 4 },
  aqiFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8 },
  cigaretteRow: { flexDirection: "row", alignItems: "flex-start", gap: 6, flex: 1, justifyContent: "flex-end" },
  aqiNote: { fontSize: 12, fontWeight: "600" },
});
