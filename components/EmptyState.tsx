import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "./ThemeContext";

interface Props { startPin: any; endPin: any; }

const steps = ["Tap FROM to set start", "Tap TO to set end", "Tap Analyze to compare"];

export default function EmptyState({ startPin, endPin }: Props) {
  const { theme: t } = useTheme();
  const active = !startPin ? 0 : !endPin ? 1 : 2;

  return (
    <View>
      {steps.map((text, i) => (
        <View key={i} style={[s.row, { borderBottomColor: t.sheetBorder }]}>
          <View style={[s.num, { backgroundColor: t.sheetBg, borderColor: t.sheetBorder },
          i === active && { backgroundColor: t.sheetText, borderColor: t.sheetText },
          ]}>
            <Text style={[s.numText, { color: t.sheetTextSub },
            i === active && { color: t.sheetBg },
            ]}>{i + 1}</Text>
          </View>
          <Text style={[s.text, { color: t.sheetTextSub },
          i === active && { color: t.sheetText },
          ]}>{text}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 18, borderBottomWidth: 1 },
  num: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  numText: { fontSize: 13, fontWeight: "800" },
  text: { fontSize: 16, fontWeight: "700", letterSpacing: -0.2 },
});
