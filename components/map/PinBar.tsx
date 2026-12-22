import { useState } from "react";
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated";
import { Tap, appear, selectionFeedback } from "@/components/common/Motion";
import { useTheme } from "@/context/ThemeContext";
import { Feather } from "@expo/vector-icons";
import { Text, View } from "react-native";
import type { LatLon } from "./LocationSearch";

interface Props {
  selecting: "start" | "end" | null;
  startPin: LatLon | null;
  endPin: LatLon | null;
  startLabel: string | null;
  endLabel: string | null;
  onSelectStart?: () => void;
  onSelectEnd?: () => void;
  onSwap: () => void;
  disabled: boolean;
}

export function Pin({ start }: { start: boolean }) {
  const { theme: t } = useTheme();
  return (
    <View
      className="w-7 h-7 rounded-full items-center justify-center border-2"
      style={{ backgroundColor: start ? t.surface : t.accent, borderColor: start ? t.text : t.bg }}
    >
      <Text className="text-sm font-black" style={{ color: start ? t.accent : t.btnText }}>
        {start ? "A" : "B"}
      </Text>
    </View>
  );
}

export default function PinBar(p: Props) {
  const [flipped, setFlipped] = useState(false);
  const rotation = useAnimatedStyle(() => ({
    transform: [{ rotate: withTiming(flipped ? "180deg" : "0deg", { duration: 220 }) }],
  }));
  const { theme: t } = useTheme();
  return (
    <View
      className="flex-row items-center rounded-2xl px-3 border"
      style={{ backgroundColor: t.surface, borderColor: t.border }}
    >
      <View className="flex-1">
        {(["start", "end"] as const).map((key) => {
          const start = key === "start";
          const pin = start ? p.startPin : p.endPin;
          const label = start ? p.startLabel : p.endLabel;
          const select = start ? p.onSelectStart : p.onSelectEnd;
          const placeholder = start ? "Starting point" : "Destination";
          const value =
            p.selecting === key
              ? "Tap the map"
              : (label ??
                (pin ? pin.latitude.toFixed(4) + ", " + pin.longitude.toFixed(4) : placeholder));
          return (
            <Tap
              key={key}
              accessibilityRole="button"
              accessibilityLabel={pin ? placeholder + ", " + value : placeholder}
              disabled={p.disabled || !select}
              onPress={select}
              className="flex-row gap-3 items-center min-h-[50px]"
            >
              <Pin start={start} />
              <View
                className="flex-1 justify-center min-h-[50px]"
                style={{ borderTopWidth: start ? 0 : 1, borderColor: t.border }}
              >
                <Animated.View key={value} entering={pin ? appear : undefined}>
                  <Text
                    numberOfLines={1}
                    className="text-base font-semibold"
                    style={{ color: pin ? t.text : t.textSub }}
                  >
                    {value}
                  </Text>
                </Animated.View>
              </View>
            </Tap>
          );
        })}
      </View>
      <Tap
        disabled={p.disabled || (!p.startPin && !p.endPin)}
        accessibilityRole="button"
        accessibilityLabel="Swap locations"
        className="w-12 h-12 items-center justify-center"
        onPress={() => {
          selectionFeedback();
          setFlipped((current) => !current);
          p.onSwap();
        }}
      >
        <Animated.View style={rotation}>
          <Feather name="repeat" size={21} color={p.startPin || p.endPin ? t.text : t.border2} />
        </Animated.View>
      </Tap>
    </View>
  );
}
