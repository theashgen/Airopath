import Animated from "react-native-reanimated";
import { Tap, confirm, selectionFeedback } from "@/components/common/Motion";
import { useTheme } from "@/context/ThemeContext";
import type { TravelMode } from "@/lib/routeService";
import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

export default function TravelModes({
  travelMode,
  onChange,
}: {
  travelMode: TravelMode;
  onChange: (mode: TravelMode) => void;
}) {
  const { theme: t } = useTheme();
  return (
    <View className="flex-row gap-2 mb-3 mt-1">
      {(["cycling", "walking"] as const).map((item) => {
        const active = item === travelMode;
        return (
          <Tap
            key={item}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) {
                selectionFeedback();
                onChange(item);
              }
            }}
            className="flex-1 flex-row justify-center items-center gap-2 min-h-[48px] rounded-xl"
            style={{
              backgroundColor: active ? t.sheetText : t.sheetSurface,
            }}
          >
            <Animated.View key={active ? "selected" : "idle"} entering={active ? confirm : undefined}>
              <Ionicons
                name={item === "cycling" ? "bicycle" : "walk"}
                size={21}
                color={active ? t.sheetBg : t.sheetTextSub}
              />
            </Animated.View>
            <Text className="text-base font-bold" style={{ color: active ? t.sheetBg : t.sheetTextSub }}>
              {item === "cycling" ? "Cycle" : "Walk"}
            </Text>
          </Tap>
        );
      })}
    </View>
  );
}
