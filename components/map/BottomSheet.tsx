import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import { dragPosition, shouldCollapse } from "@/lib/sheetMotion";
import { Tap, Chevron, appear } from "@/components/common/Motion";
import MetricsInfo from "./MetricsInfo";
import { useTheme } from "@/context/ThemeContext";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const spring = { mass: 1, damping: 34, stiffness: 340, overshootClamping: true };

export default function BottomSheet({
  children,
  title,
  collapsed,
  onCollapse,
  draggable,
  onHeightChange,
}: {
  children: ReactNode;
  title?: string;
  draggable: boolean;
  onHeightChange: (height: number) => void;
  collapsed: boolean;
  onCollapse: (value: boolean) => void;
}) {
  const { theme: t } = useTheme();
  const { bottom } = useSafeAreaInsets();

  const [height, setHeight] = useState(0);
  const [travel, setTravel] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const scrollable = contentHeight > travel + 1;
  const progress = useSharedValue(0);
  const origin = useSharedValue(0);

  // Move the sheet on the UI thread. Only adjust the map at a resting position.
  useEffect(() => {
    if (height && travel) onHeightChange(height - (collapsed ? travel : 0));
  }, [collapsed, height, travel, onHeightChange]);

  useEffect(() => {
    progress.set(draggable ? withSpring(collapsed ? 1 : 0, spring) : 0);
  }, [collapsed, draggable, progress]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(draggable && travel > 0)
        .activeOffsetY([-6, 6])
        .failOffsetX([-24, 24])
        .onStart(() => {
          cancelAnimation(progress);
          origin.set(progress.get() * travel);
        })
        .onUpdate((event) => {
          progress.set(dragPosition(origin.get() + event.translationY, travel) / travel);
        })
        .onEnd((event, success) => {
          const next = success
            ? shouldCollapse(progress.get() * travel, travel, event.velocityY)
            : collapsed;
          if (next === collapsed) progress.set(withSpring(collapsed ? 1 : 0, spring));
          else scheduleOnRN(onCollapse, next);
        }),
    [draggable, travel, progress, origin, collapsed, onCollapse],
  );

  const scroll = useMemo(
    () => Gesture.Native().enabled(scrollable).disallowInterruption(true),
    [scrollable],
  );
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateY: progress.get() * travel }],
  }));
  const fade = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, (1 - progress.get()) * 4)) }));
  const grip = useAnimatedStyle(() => ({ width: 38 + Math.sin(Math.PI * progress.get()) * 10 }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
        style={[
          {
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: t.sheetBg,
            paddingBottom: bottom + 8,
            maxHeight: "49%",
            paddingHorizontal: 18,
            paddingTop: draggable ? 0 : 6,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
          },
          slide,
        ]}
      >
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            bottom: -32,
            left: 0,
            right: 0,
            height: 33,
            backgroundColor: t.sheetBg,
          }}
        />
        {draggable && (
          <Tap
            accessibilityRole="button"
            accessibilityLabel={collapsed ? "Expand trip details" : "Collapse trip details"}
            accessibilityState={{ expanded: !collapsed }}
            onPress={() => onCollapse(!collapsed)}
            className="items-center justify-center"
            style={{ height: title ? 18 : 32 }}
          >
            <Animated.View
              style={[
                { height: 4, borderRadius: 2, backgroundColor: t.sheetTextSub, opacity: 0.55 },
                grip,
              ]}
            />
          </Tap>
        )}
        {title && (
          <View className="flex-row items-center gap-3">
            {!collapsed && <MetricsInfo title={title} />}
            <Tap
              accessibilityRole="button"
              accessibilityLabel={collapsed ? title + ". Compare routes" : "View selected route on map"}
              accessibilityState={{ expanded: !collapsed }}
              onPress={() => onCollapse(!collapsed)}
              className="flex-row items-center justify-between min-h-[48px]"
              style={collapsed ? { flex: 1 } : undefined}
            >
              {collapsed && (
                <Text className="flex-1 text-sm font-bold" style={{ color: t.sheetText }}>
                  {title}
                </Text>
              )}
              <Text className="font-semibold ml-2 mr-1" style={{ color: t.sheetText }}>
                {collapsed ? "Compare" : "View map"}
              </Text>
              <Chevron up={collapsed} color={t.sheetTextSub} />
            </Tap>
          </View>
        )}
        <GestureDetector gesture={scroll}>
          <ScrollView
            style={{ flexGrow: 0 }}
            onLayout={(event) => setTravel(event.nativeEvent.layout.height)}
            onContentSizeChange={(_, h) => setContentHeight(h)}
            scrollEnabled={scrollable && !collapsed}
            pointerEvents={collapsed ? "none" : "auto"}
            accessibilityElementsHidden={collapsed}
            importantForAccessibility={collapsed ? "no-hide-descendants" : "auto"}
          >
            <Animated.View
              key={title ? "results" : "plan"}
              entering={title ? appear : undefined}
              style={fade}
            >
              {children}
            </Animated.View>
          </ScrollView>
        </GestureDetector>
      </Animated.View>
    </GestureDetector>
  );
}
