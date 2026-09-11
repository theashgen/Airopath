import { useEffect, useRef } from "react";
import { Animated, Text, View } from "react-native";

export default function LoadingOverlay({ message }: { message?: string }) {
  // ✅ Each ref declared at the top level - NOT inside a loop/map (Rules of Hooks)
  const anim0 = useRef(new Animated.Value(0.2)).current;
  const anim1 = useRef(new Animated.Value(0.2)).current;
  const anim2 = useRef(new Animated.Value(0.2)).current;
  const anims = [anim0, anim1, anim2];

  useEffect(() => {
    anims.forEach((a, i) => {
      Animated.loop(Animated.sequence([
        Animated.delay(i * 140),
        Animated.timing(a, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(a, { toValue: 0.2, duration: 300, useNativeDriver: true }),
      ])).start();
    });
  }, []);

  return (
    <View className="items-center py-10">
      <View className="flex-row gap-1.5 mb-3.5">
        {anims.map((a, i) => (
          <Animated.View key={i} className="w-2 h-2 rounded-full bg-ink dark:bg-ink-dark" style={{ opacity: a }} />
        ))}
      </View>
      <Text className="text-sm font-bold tracking-[-0.2px] text-sheetTextSub dark:text-sheetTextSub-dark">
        {message || "Fetching AQI data…"}
      </Text>
    </View>
  );
}
