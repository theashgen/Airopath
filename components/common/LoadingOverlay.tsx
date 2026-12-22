import Animated from "react-native-reanimated";
import { Tap, appear } from "@/components/common/Motion";
import { useTheme } from "@/context/ThemeContext";
import { ActivityIndicator, Text, View } from "react-native";

export default function LoadingOverlay({
  message,
  onCancel,
}: {
  message: string;
  onCancel: () => void;
}) {
  const { theme: t } = useTheme();
  return (
    <View className="flex-row items-center gap-3 py-3">
      <ActivityIndicator size="large" color={t.sheetText} />
      <Animated.Text
        key={message}
        entering={appear}
        accessibilityLiveRegion="polite"
        style={{ flex: 1, fontWeight: "700", fontSize: 16, color: t.sheetText }}
      >
        {message}
      </Animated.Text>
      <Tap accessibilityRole="button" onPress={onCancel} className="min-h-[48px] px-2 justify-center">
        <Text className="font-bold" style={{ color: t.sheetText }}>
          Cancel
        </Text>
      </Tap>
    </View>
  );
}
