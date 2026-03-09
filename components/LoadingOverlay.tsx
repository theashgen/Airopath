import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useTheme } from "./ThemeContext";

export default function LoadingOverlay({ message }: { message?: string }) {
  const { theme: t } = useTheme();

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
    <View style={s.wrap}>
      <View style={s.dots}>
        {anims.map((a, i) => (
          <Animated.View key={i} style={[s.dot, { backgroundColor: t.accent, opacity: a }]} />
        ))}
      </View>
      <Text style={[s.label, { color: t.sheetTextSub }]}>{message || "Fetching AQI data…"}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { alignItems: "center", paddingVertical: 40 },
  dots: { flexDirection: "row", gap: 6, marginBottom: 14 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  label: { fontSize: 14, fontWeight: "700", letterSpacing: -0.2 },
});
