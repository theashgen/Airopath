import { Feather } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Animated, Text, View } from "react-native";
import { RISK, type RiskLevel } from "../../constants/theme";
import { useTheme } from "@/context/ThemeContext";

interface Props {
  route: any;
  index: number;
}

// AQI gradient bar segments: green → yellow → orange → red
const GRADIENT = ["#00C853", "#64DD17", "#FFD600", "#FF6D00", "#D50000"];

// Maps RISK levels (constants/theme.ts) to the matching Tailwind color tokens.
const RISK_TEXT_CLASS: Record<RiskLevel, string> = {
  Good: "text-good",
  Moderate: "text-moderate",
  Unhealthy: "text-danger",
};

function AqiBar({ aqi }: { aqi: number }) {
  const pct = Math.min(aqi / 300, 1);
  return (
    <View className="h-3.5 justify-center mt-1">
      {/* Track */}
      <View className="flex-row h-[5px] rounded-[3px] overflow-hidden">
        {GRADIENT.map((c, i) => (
          <View key={i} className="flex-1" style={{ backgroundColor: c }} />
        ))}
      </View>
      {/* Thumb */}
      <View
        className="absolute w-[11px] h-[11px] rounded-md bg-white border-2 border-[#333] -ml-[5px]"
        style={{ left: `${pct * 100}%` as any }}
      />
    </View>
  );
}

export default function RouteCard({ route, index }: Props) {
  const { theme: t } = useTheme();
  const risk = RISK[route.summary.risk_level as RiskLevel] ?? RISK.Unhealthy;
  const riskClass = RISK_TEXT_CLASS[route.summary.risk_level as RiskLevel] ?? RISK_TEXT_CLASS.Unhealthy;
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
      <View className="flex-row items-center gap-3.5 mb-3.5">
        <View className="w-14 h-14 rounded-[18px] items-center justify-center bg-bg dark:bg-bg-dark">
          <Feather
            name={route.mode === 'walking' ? 'user' : 'wind'}
            size={24}
            color={t.text}
          />
        </View>
        <View className="flex-1 gap-0.5">
          {isRecommended && (
            <Text className="text-[11px] font-extrabold tracking-[1.5px] text-sheetText dark:text-sheetText-dark">
              RECOMMENDED
            </Text>
          )}
          <Text className="text-[26px] font-black tracking-[-0.5px] text-sheetText dark:text-sheetText-dark">
            {route.name}
          </Text>
          {/* Activity mode tag */}
          <Text className="text-xs font-semibold text-sheetTextSub dark:text-sheetTextSub-dark">
            {route.mode === 'walking' ? 'Walking' : 'Cycling'} · ~{route.summary.speed_kmh} km/h
          </Text>
        </View>
      </View>

      {/* ── Stats row ── */}
      <View className="flex-row items-center mb-3">
        <View className="flex-1 gap-1">
          <Text className="text-xs font-semibold tracking-[0.2px] text-sheetTextSub dark:text-sheetTextSub-dark">
            Air quality
          </Text>
          <Text className={`text-xl font-extrabold tracking-[-0.3px] ${riskClass}`}>{risk.label}</Text>
        </View>
        <View className="w-px h-10 mx-3 bg-sheetBorder dark:bg-sheetBorder-dark" />
        <View className="flex-1 gap-1">
          <Text className="text-xs font-semibold tracking-[0.2px] text-sheetTextSub dark:text-sheetTextSub-dark">
            Est. time
          </Text>
          <Text className="text-xl font-extrabold tracking-[-0.3px] text-sheetText dark:text-sheetText-dark">
            {route.summary.duration_min} min
          </Text>
        </View>
        <View className="w-px h-10 mx-3 bg-sheetBorder dark:bg-sheetBorder-dark" />
        <View className="flex-1 gap-1">
          <Text className="text-xs font-semibold tracking-[0.2px] text-sheetTextSub dark:text-sheetTextSub-dark">
            Distance
          </Text>
          <Text className="text-xl font-extrabold tracking-[-0.3px] text-sheetText dark:text-sheetText-dark">
            {route.summary.distance_km} km
          </Text>
        </View>
      </View>

      {/* ── AQI gradient bar ── */}
      <View className="mb-1">
        <AqiBar aqi={route.summary.avg_aqi} />
        {/* Rich footer: AQI + cigarette consumption by activity */}
        <View className="flex-row justify-between items-center mt-2">
          <Text className="text-xs font-semibold text-sheetTextSub dark:text-sheetTextSub-dark">
            AQI {route.summary.avg_aqi}
          </Text>
          <View className="flex-row items-start gap-1.5 flex-1 justify-end">
            <Feather name="alert-circle" size={12} color={t.sheetTextSub} style={{ marginTop: 2 }} />
            <Text className="text-xs font-semibold text-sheetTextSub dark:text-sheetTextSub-dark">
              {route.summary.cigarettes} cig equiv.{"\n"}while {route.mode === 'walking' ? 'walking' : 'cycling'}
            </Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}
