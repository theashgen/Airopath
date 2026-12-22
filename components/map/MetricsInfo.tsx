import { Feather } from "@expo/vector-icons";
import { useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";
import { appear, Tap } from "@/components/common/Motion";
import { SIMULATE_AQI } from "@/constants/env";
import { useTheme } from "@/context/ThemeContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function MetricsInfo({ title }: { title: string }) {
  const { theme: t } = useTheme();
  const { width, height } = useWindowDimensions();
  const { top, left, right } = useSafeAreaInsets();
  const icon = useRef<View>(null);
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);

  function open() {
    icon.current?.measureInWindow((x, y, w) => {
      if (w > 0) setAnchor({ x: x + w / 2, y });
    });
  }
  const close = () => setAnchor(null);
  const cardWidth = Math.min(272, width - left - right - 32);
  const cardLeft = Math.max(
    left + 16,
    Math.min((anchor?.x ?? 0) - cardWidth / 2, width - right - 16 - cardWidth),
  );
  const cardBottom = (anchor?.y ?? 0) - 17;

  return (
    <>
      <Tap
        accessibilityRole="button"
        accessibilityLabel={title + ". About AQI and cigarette equivalents"}
        accessibilityState={{ expanded: !!anchor }}
        className="flex-1 flex-row items-center gap-1 min-h-[48px]"
        onPress={open}
      >
        <Text className="text-sm font-bold shrink" style={{ color: t.sheetText }}>
          {title}
        </Text>
        <View ref={icon} collapsable={false}>
          <Feather name="info" size={16} color={anchor ? t.sheetText : t.sheetTextSub} />
        </View>
      </Tap>
      {anchor && (
        <Modal transparent statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
          <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={close} />
          <Animated.View
            accessibilityViewIsModal
            onAccessibilityEscape={close}
            entering={appear}
            style={[
              styles.card,
              {
                width: cardWidth,
                left: cardLeft,
                bottom: height - cardBottom,
                maxHeight: cardBottom - top - 12,
                backgroundColor: t.surface2,
                borderColor: t.border2,
              },
            ]}
          >
            <View
              pointerEvents="none"
              style={[
                styles.tip,
                {
                  left: anchor.x - cardLeft - 8,
                  backgroundColor: t.surface2,
                  borderColor: t.border2,
                },
              ]}
            />
            <ScrollView style={{ flexShrink: 1 }} showsVerticalScrollIndicator={false}>
              <Text accessibilityRole="header" style={[styles.title, { color: t.text }]}>
                Route estimates
              </Text>
              <Text style={[styles.copy, { color: t.textSub }]}>
                Lower <Text style={[styles.label, { color: t.text }]}>AQI</Text> means cleaner air.{" "}
                {SIMULATE_AQI
                  ? "This preview adds 3–10 random points."
                  : "Ties are sorted by trip time."}
              </Text>
              <Text style={[styles.copy, { color: t.textSub }]}>
                <Text style={[styles.label, { color: t.text }]}>Cig. eq. </Text>
                is a rough comparison based on PM2.5 and trip time. A dash means no data.
              </Text>
            </ScrollView>
            <Tap
              accessibilityRole="button"
              onPress={close}
              hitSlop={6}
              style={[styles.done, { backgroundColor: t.text }]}
            >
              <Text style={[styles.label, { color: t.bg }]}>Got it</Text>
            </Tap>
          </Animated.View>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    position: "absolute",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderRadius: 15,
    boxShadow: "0 6px 22px rgba(0,0,0,0.24)",
  },
  tip: {
    position: "absolute",
    width: 14,
    height: 14,
    bottom: -8,
    transform: [{ rotate: "45deg" }],
    borderRightWidth: 1,
    borderBottomWidth: 1,
  },
  title: { fontSize: 16, fontWeight: "800", letterSpacing: -0.4 },
  label: { fontWeight: "700", fontSize: 13 },
  copy: { fontSize: 13, lineHeight: 18, marginTop: 6 },
  done: {
    alignSelf: "flex-end",
    borderRadius: 22,
    paddingHorizontal: 16,
    minHeight: 34,
    justifyContent: "center",
    marginTop: 10,
  },
});
