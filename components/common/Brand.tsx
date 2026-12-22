import { useTheme } from "@/context/ThemeContext";
import { Text } from "react-native";

export default function Brand() {
  const { theme: t } = useTheme();
  return (
    <Text
      accessibilityLabel="AiroPath"
      style={{ color: t.text, fontSize: 24, fontWeight: "900", letterSpacing: 1.5 }}
    >
      AIROPATH
    </Text>
  );
}
