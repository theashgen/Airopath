import { Text, TouchableOpacity, View } from "react-native";

type Mode = "start" | "end" | null;

interface Props {
  selecting: Mode;
  startPin: { latitude: number; longitude: number } | null;
  endPin: { latitude: number; longitude: number } | null;
  startLabel: string | null;
  endLabel: string | null;
  onSelectStart: () => void;
  onSelectEnd: () => void;
}

const fmt = (p: { latitude: number; longitude: number }) =>
  `${p.latitude.toFixed(3)}, ${p.longitude.toFixed(3)}`;

export default function PinBar({
  selecting, startPin, endPin, startLabel, endLabel, onSelectStart, onSelectEnd,
}: Props) {
  const startText =
    selecting === "start" ? "tap map…"
      : startLabel ? startLabel
        : startPin ? fmt(startPin)
          : "From";

  const endText =
    selecting === "end" ? "tap map…"
      : endLabel ? endLabel
        : endPin ? fmt(endPin)
          : "To";

  return (
    <View className="flex-row items-center px-4 py-2 gap-2">
      <TouchableOpacity
        className={`flex-1 flex-row items-center gap-2 px-4 py-3 rounded-3xl border bg-surface dark:bg-surface-dark ${selecting === "start"
            ? "border-ink dark:border-ink-dark"
            : startPin
              ? "border-border2 dark:border-border2-dark"
              : "border-border dark:border-border-dark"
          }`}
        onPress={onSelectStart} activeOpacity={0.7}
      >
        <View className="w-2 h-2 rounded-full bg-ink dark:bg-ink-dark" />
        <Text
          className={`flex-1 text-[13px] font-medium ${(startPin || selecting === "start")
              ? "text-ink dark:text-ink-dark"
              : "text-inkMuted dark:text-inkMuted-dark"
            }`}
          numberOfLines={1}
        >
          {startText}
        </Text>
      </TouchableOpacity>

      <Text className="text-base text-inkMuted dark:text-inkMuted-dark">→</Text>

      <TouchableOpacity
        className={`flex-1 flex-row items-center gap-2 px-4 py-3 rounded-3xl border bg-surface dark:bg-surface-dark ${selecting === "end"
            ? "border-ink dark:border-ink-dark"
            : endPin
              ? "border-border2 dark:border-border2-dark"
              : "border-border dark:border-border-dark"
          }`}
        onPress={onSelectEnd} activeOpacity={0.7}
      >
        <View className="w-2 h-2 rounded-full bg-inkSub dark:bg-inkSub-dark" />
        <Text
          className={`flex-1 text-[13px] font-medium ${(endPin || selecting === "end")
              ? "text-ink dark:text-ink-dark"
              : "text-inkMuted dark:text-inkMuted-dark"
            }`}
          numberOfLines={1}
        >
          {endText}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
