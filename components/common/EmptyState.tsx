import { Tap } from "@/components/common/Motion";
import { useTheme } from "@/context/ThemeContext";
import { Feather } from "@expo/vector-icons";
import { Text, View } from "react-native";

export default function EmptyState({ start, onPress }: { start: boolean; onPress: () => void }) {
  const { theme: t } = useTheme();
  return (
    <Tap accessibilityRole="button" onPress={onPress} className="py-3 flex-row gap-4 items-center">
      <View
        className="w-12 h-12 rounded-2xl items-center justify-center"
        style={{ backgroundColor: t.sheetSurface }}
      >
        <Feather name="map-pin" size={23} color={t.sheetText} />
      </View>
      <View className="flex-1 gap-1">
        <Text className="text-lg font-bold" style={{ color: t.sheetText }}>
          {start ? "Choose a starting point" : "Where to?"}
        </Text>
        <Text className="text-sm" style={{ color: t.sheetTextSub }}>
          Search for a place or drop a pin.
        </Text>
      </View>
      <Feather name="arrow-right" size={22} color={t.sheetText} />
    </Tap>
  );
}
