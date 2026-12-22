import Animated from "react-native-reanimated";
import { Tap, confirm, selectionFeedback } from "@/components/common/Motion";
import { useTheme } from "@/context/ThemeContext";
import { type UserType } from "@/lib/preferences";
import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

export const activities = {
  cyclist: { icon: "bicycle", title: "Cyclist", detail: "I usually ride a bike." },
  walker: { icon: "walk", title: "Walker", detail: "I usually walk or jog." },
  aqi_avoider: {
    icon: "leaf-outline",
    title: "Air quality first",
    detail: "I want to avoid polluted areas.",
  },
  casual: { icon: "compass-outline", title: "Exploring", detail: "I’m trying out different routes." },
} as const;

export default function ActivityPicker({
  selected,
  onSelect,
}: {
  selected: UserType | null;
  onSelect: (key: UserType) => void;
}) {
  const { theme: t } = useTheme();
  return (
    <View className="gap-3" accessibilityRole="radiogroup">
      {(Object.keys(activities) as UserType[]).map((key) => {
        const { title, detail, icon } = activities[key];
        const active = key === selected;
        return (
          <Tap
            key={key}
            onPress={() => {
              if (!active) selectionFeedback();
              onSelect(key);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            className="flex-row items-center gap-4 p-4 rounded-2xl border"
            style={{
              backgroundColor: active ? t.text : t.surface2,
              borderColor: active ? t.accent : t.border,
            }}
          >
            <Ionicons name={icon} color={active ? t.bg : t.text} size={28} />
            <View className="flex-1 gap-1">
              <Text className="text-base font-bold" style={{ color: active ? t.bg : t.text }}>
                {title}
              </Text>
              <Text className="text-sm" style={{ color: active ? t.sheetTextSub : t.textSub }}>
                {detail}
              </Text>
            </View>
            {active ? (
              <Animated.View entering={confirm}>
                <Ionicons name="checkmark-circle" color={t.bg} size={23} />
              </Animated.View>
            ) : (
              <Ionicons name="ellipse-outline" color={t.textMuted} size={23} />
            )}
          </Tap>
        );
      })}
    </View>
  );
}
