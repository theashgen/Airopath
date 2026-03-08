import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { ACCENT } from "../constants";

type Mode = "start" | "end" | null;

interface Props {
  selecting: Mode;
  startPin:  { latitude: number; longitude: number } | null;
  endPin:    { latitude: number; longitude: number } | null;
  onSelectStart: () => void;
  onSelectEnd:   () => void;
}

export default function PinBar({ selecting, startPin, endPin, onSelectStart, onSelectEnd }: Props) {
  const fmtCoord = (pin: { latitude: number; longitude: number }) =>
    `${pin.latitude.toFixed(3)}, ${pin.longitude.toFixed(3)}`;

  return (
    <View style={s.wrap}>
      <TouchableOpacity
        style={[s.btn, startPin && s.btnDone, selecting === "start" && s.btnActive]}
        onPress={onSelectStart}
        activeOpacity={0.75}
      >
        <View style={[s.dot, { backgroundColor: ACCENT }]} />
        <View style={s.txt}>
          <Text style={s.lbl}>FROM</Text>
          <Text style={s.val} numberOfLines={1}>
            {selecting === "start" ? "Tap map..." : startPin ? fmtCoord(startPin) : "Set start point"}
          </Text>
        </View>
        {startPin && <Text style={[s.tick, { color: ACCENT }]}>✓</Text>}
      </TouchableOpacity>

      <View style={s.sep}>
        <View style={s.sepLine} />
        <Text style={s.arr}>→</Text>
        <View style={s.sepLine} />
      </View>

      <TouchableOpacity
        style={[s.btn, endPin && s.btnDone, selecting === "end" && s.btnActive]}
        onPress={onSelectEnd}
        activeOpacity={0.75}
      >
        <View style={[s.dot, { backgroundColor: "#ffffff" }]} />
        <View style={s.txt}>
          <Text style={s.lbl}>TO</Text>
          <Text style={s.val} numberOfLines={1}>
            {selecting === "end" ? "Tap map..." : endPin ? fmtCoord(endPin) : "Set end point"}
          </Text>
        </View>
        {endPin && <Text style={s.tick}>✓</Text>}
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  wrap:    { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 8, gap: 6 },
  btn:     { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#0d0d0d", borderWidth: 1, borderColor: "#1e1e1e", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11 },
  btnActive:{ borderColor: ACCENT, backgroundColor: "#0b1200" },
  btnDone: { borderColor: "#2e2e2e" },
  dot:     { width: 7, height: 7, borderRadius: 4 },
  txt:     { flex: 1 },
  lbl:     { color: "#3a3a3a", fontSize: 9, fontWeight: "800", letterSpacing: 2 },
  val:     { color: "#777777", fontSize: 11, fontWeight: "600", marginTop: 2 },
  tick:    { color: "#ffffff", fontSize: 13, fontWeight: "900" },
  sep:     { alignItems: "center" },
  sepLine: { width: 1, height: 5, backgroundColor: "#1e1e1e" },
  arr:     { color: "#2e2e2e", fontSize: 13, marginVertical: 1 },
});
