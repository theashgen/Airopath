import { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Animated } from "react-native";
import { ACCENT } from "../constants";

export default function LoadingOverlay() {
  const pulse1 = useRef(new Animated.Value(0.3)).current;
  const pulse2 = useRef(new Animated.Value(0.3)).current;
  const pulse3 = useRef(new Animated.Value(0.3)).current;

  const animateDot = (anim: Animated.Value, delay: number) => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.3, duration: 400, useNativeDriver: true }),
      ])
    ).start();
  };

  useEffect(() => {
    animateDot(pulse1, 0);
    animateDot(pulse2, 150);
    animateDot(pulse3, 300);
  }, []);

  return (
    <View style={styles.wrap}>
      <View style={styles.dots}>
        {[pulse1, pulse2, pulse3].map((anim, i) => (
          <Animated.View key={i} style={[styles.dot, { opacity: anim }]} />
        ))}
      </View>
      <Text style={styles.title}>ANALYZING ROUTES</Text>
      <Text style={styles.sub}>Fetching AQI data along each path...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap:  { alignItems: "center", paddingVertical: 40 },
  dots:  { flexDirection: "row", gap: 8, marginBottom: 16 },
  dot:   { width: 8, height: 8, borderRadius: 4, backgroundColor: ACCENT },
  title: { color: "#ffffff", fontWeight: "900", fontSize: 13, letterSpacing: 3, marginBottom: 6 },
  sub:   { color: "#444444", fontSize: 11, letterSpacing: 1 },
});
