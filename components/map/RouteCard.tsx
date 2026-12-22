import Animated from "react-native-reanimated";
import { Tap, confirm } from "@/components/common/Motion";
import { useTheme } from "@/context/ThemeContext";
import { Feather } from "@expo/vector-icons";
import { Text, View } from "react-native";

import type { TripRoute } from "@/lib/routeService";

function formatCigarettes(value: number | null) {
  if (value === null) return "Cig. eq. —";
  if (value > 0 && value < 0.01) return "<0.01 cig. eq.";
  return "≈" + value.toFixed(2) + " cig. eq.";
}

export default function RouteCard({
  route,
  selected,
  onPress,
}: {
  route: Pick<TripRoute, "name" | "displayAqi"> & {
    summary: Pick<TripRoute["summary"], "distance_km" | "duration_min" | "cigarettes">;
  };
  selected: boolean;
  onPress: () => void;
}) {
  const { theme: t } = useTheme();
  const { duration_min, distance_km, cigarettes } = route.summary;
  return (
    <Tap
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className="flex-row items-center gap-3 px-3 py-2 rounded-xl border mb-2"
      style={{
        backgroundColor: selected ? t.sheetText : t.sheetBg,
        borderColor: selected ? t.sheetText : t.sheetBorder,
      }}
    >
      {selected ? (
        <Animated.View entering={confirm}>
          <Feather name="check-circle" size={23} color={t.sheetBg} />
        </Animated.View>
      ) : (
        <Feather name="circle" size={23} color={t.sheetTextSub} />
      )}
      <View className="flex-1 gap-1">
        <Text className="font-bold text-base" style={{ color: selected ? t.sheetBg : t.sheetText }}>
          {route.name}
        </Text>
        <Text className="text-sm" style={{ color: selected ? t.textSub : t.sheetTextSub }}>
          {duration_min < 1 ? "<1" : Math.round(duration_min)} min ·{" "}
          {distance_km < 1 ? Math.round(distance_km * 1000) + " m" : distance_km.toFixed(1) + " km"}
        </Text>
      </View>
      <View className="items-end gap-1">
        <Text className="text-base font-bold" style={{ color: selected ? t.sheetBg : t.sheetText }}>
          AQI {route.displayAqi}
        </Text>
        <Text className="text-sm" style={{ color: selected ? t.textSub : t.sheetTextSub }}>
          {formatCigarettes(cigarettes)}
        </Text>
      </View>
    </Tap>
  );
}
