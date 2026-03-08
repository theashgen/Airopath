import { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Animated } from "react-native";
import { ACCENT } from "../constants";

interface EmptyStateProps {
  startPin: any;
  endPin:   any;
}

const STEPS = [
  { icon: "◉", text: "Tap SET FROM to drop your start pin" },
  { icon: "◎", text: "Tap SET TO to drop your end pin" },
  { icon: "⟳", text: "Hit ANALYZE to compare routes" },
];

export default function EmptyState({ startPin, endPin }: EmptyStateProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1, duration: 500, useNativeDriver: true,
    }).start();
  }, []);

  const activeStep = !startPin ? 0 : !endPin ? 1 : 2;

  return (
    <Animated.View style={[styles.wrap, { opacity: fadeAnim }]}>
      <Text style={styles.heading}>HOW IT WORKS</Text>
      {STEPS.map((step, i) => (
        <View key={i} style={[styles.step, i === activeStep && styles.stepActive]}>
          <Text style={[styles.stepIcon, i === activeStep && { color: ACCENT }]}>
            {step.icon}
          </Text>
          <Text style={[styles.stepText, i === activeStep && { color: "#ffffff" }]}>
            {step.text}
          </Text>
          {i === activeStep && <View style={[styles.activeDot, { backgroundColor: ACCENT }]} />}
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap:       { paddingHorizontal: 16, paddingTop: 20 },
  heading:    { color: "#222222", fontSize: 10, fontWeight: "900", letterSpacing: 3, marginBottom: 16 },
  step:       { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 12, marginBottom: 8, backgroundColor: "#0a0a0a", borderWidth: 1, borderColor: "#141414" },
  stepActive: { borderColor: "#2a2a2a", backgroundColor: "#0d0d0d" },
  stepIcon:   { fontSize: 18, color: "#2a2a2a", width: 24, textAlign: "center" },
  stepText:   { color: "#333333", fontSize: 12, fontWeight: "600", flex: 1 },
  activeDot:  { width: 6, height: 6, borderRadius: 3 },
});
