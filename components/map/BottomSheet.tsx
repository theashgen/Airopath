import { useEffect, useRef } from "react";
import { Animated, Dimensions, PanResponder, View } from "react-native";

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
    <Animated.View
      className="absolute left-0 right-0 bottom-0 rounded-t-3xl border-t bg-sheetBg dark:bg-sheetBg-dark border-border dark:border-border-dark"
      style={{
        height,
        shadowColor: "#000",
        shadowOpacity: 0.12,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: -4 },
        elevation: 16,
        transform: [{ translateY }],
      }}
    >
      <View className="py-3.5 items-center" {...pan.panHandlers}>
        <View className="w-10 h-1 rounded-full bg-border2 dark:bg-border2-dark" />
      </View>
      <View className="flex-1">{children}</View>
    </Animated.View>
  );
}
