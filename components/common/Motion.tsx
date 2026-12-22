import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { cssInterop } from "nativewind";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  ZoomIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, "style" | "onPressIn" | "onPressOut"> & {
  style?: StyleProp<ViewStyle>;
};

function FeedbackButton({ style, disabled, ...props }: Props) {
  const pressed = useSharedValue(0);
  const reduced = useReducedMotion();
  const feedback = useAnimatedStyle(() => {
    const amount = disabled ? 0 : pressed.get();
    return {
      opacity: 1 - amount * 0.18,
      transform: [{ scale: reduced ? 1 : 1 - amount * 0.025 }],
    };
  });

  return (
    <AnimatedPressable
      {...props}
      disabled={disabled}
      style={[style, feedback]}
      onPressIn={() => pressed.set(withTiming(1, { duration: 75 }))}
      onPressOut={() =>
        pressed.set(withSpring(0, { damping: 24, stiffness: 360, overshootClamping: true }))
      }
    />
  );
}

// Resolve NativeWind classes before appending the animated style.
export const Tap = cssInterop(FeedbackButton, { className: "style" });

// Reanimated follows the OS reduced-motion setting by default.
export const appear = FadeInDown.duration(160)
  .withInitialValues({ translateY: 6 })
  .easing(Easing.out(Easing.cubic));
export const confirm = ZoomIn.duration(160)
  .withInitialValues({ scale: 0.72 })
  .easing(Easing.out(Easing.cubic));

export function Chevron({ up, color }: { up: boolean; color: string }) {
  const rotation = useAnimatedStyle(() => ({
    transform: [{ rotate: withTiming(up ? "180deg" : "0deg", { duration: 180 }) }],
  }));
  return (
    <Animated.View style={rotation}>
      <Feather name="chevron-down" color={color} size={22} />
    </Animated.View>
  );
}

export function selectionFeedback() {
  // Haptics are optional on devices without a suitable actuator.
  void Haptics.selectionAsync().catch(() => {});
}
