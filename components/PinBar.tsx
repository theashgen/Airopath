import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "./ThemeContext";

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
  const { theme: t } = useTheme();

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
    <View style={s.wrap}>
      <TouchableOpacity
        style={[
          s.pill, { backgroundColor: t.surface, borderColor: t.border },
          startPin && { borderColor: t.border2 },
          selecting === "start" && { borderColor: t.accent },
        ]}
        onPress={onSelectStart} activeOpacity={0.7}
      >
        <View style={[s.dot, { backgroundColor: t.accent }]} />
        <Text
          style={[
            s.text, { color: t.textMuted },
            (startPin || selecting === "start") && { color: t.text },
          ]}
          numberOfLines={1}
        >
          {startText}
        </Text>
      </TouchableOpacity>

      <Text style={[s.arrow, { color: t.textMuted }]}>→</Text>

      <TouchableOpacity
        style={[
          s.pill, { backgroundColor: t.surface, borderColor: t.border },
          endPin && { borderColor: t.border2 },
          selecting === "end" && { borderColor: t.accent },
        ]}
        onPress={onSelectEnd} activeOpacity={0.7}
      >
        <View style={[s.dot, { backgroundColor: t.textSub }]} />
        <Text
          style={[
            s.text, { color: t.textMuted },
            (endPin || selecting === "end") && { color: t.text },
          ]}
          numberOfLines={1}
        >
          {endText}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  pill: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 24, borderWidth: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { flex: 1, fontSize: 13, fontWeight: "500" },
  arrow: { fontSize: 16 },
});
