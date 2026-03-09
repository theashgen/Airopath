import { useEffect, useRef } from "react";
import { Animated, Dimensions, PanResponder, StyleSheet, View } from "react-native";
import { useTheme } from "./ThemeContext";

const { height } = Dimensions.get("window");

export const SNAP = {
  COLLAPSED: 52,
  PEEK: 140,
  HALF: height * 0.33,
  FULL: height * 0.88,
};

interface Props {
  children: React.ReactNode;
  sheetRef: React.MutableRefObject<{ snapTo: (y: number) => void } | null>;
  initialSnap?: number;
}

export default function BottomSheet({ children, sheetRef, initialSnap = SNAP.COLLAPSED }: Props) {
  const { theme: t } = useTheme();
  const translateY = useRef(new Animated.Value(height)).current;
  const lastY = useRef(initialSnap);

  const snap = (target: number) => {
    lastY.current = target;
    Animated.spring(translateY, {
      toValue: height - target,
      tension: 70, friction: 13,
      useNativeDriver: true,
    }).start();
  };

  useEffect(() => {
    if (sheetRef) sheetRef.current = { snapTo: snap };
    snap(initialSnap);
  }, []);

  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6,
    onPanResponderMove: (_, g) => {
      const next = Math.min(SNAP.FULL, Math.max(SNAP.COLLAPSED - 10, lastY.current - g.dy));
      translateY.setValue(height - next);
    },
    onPanResponderRelease: (_, g) => {
      const cur = lastY.current - g.dy;
      const vy = -g.vy;
      let target: number;
      if (vy > 0.5) target = cur > SNAP.HALF ? SNAP.FULL : SNAP.HALF;
      else if (vy < -0.5) target = cur < SNAP.HALF ? SNAP.COLLAPSED : SNAP.HALF;
      else {
        const snaps = [SNAP.COLLAPSED, SNAP.HALF, SNAP.FULL];
        target = snaps.reduce((a, b) => Math.abs(cur - a) < Math.abs(cur - b) ? a : b);
      }
      snap(target);
    },
  })).current;

  return (
    <Animated.View style={[s.sheet, {
      backgroundColor: t.sheetBg,
      borderColor: t.border,
      shadowColor: "#000",
      shadowOpacity: 0.12,
      shadowRadius: 24,
      shadowOffset: { width: 0, height: -4 },
      elevation: 16,
      transform: [{ translateY }],
    }]}>
      <View style={s.handleWrap} {...pan.panHandlers}>
        <View style={[s.handle, { backgroundColor: t.border2 }]} />
      </View>
      <View style={s.body}>{children}</View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, height, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1 },
  handleWrap: { paddingVertical: 14, alignItems: "center" },
  handle: { width: 40, height: 4, borderRadius: 2 },
  body: { flex: 1 },
});
