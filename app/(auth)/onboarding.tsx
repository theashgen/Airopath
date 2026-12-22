import { Tap } from "@/components/common/Motion";
import ActivityPicker from "@/components/common/ActivityPicker";
import Brand from "@/components/common/Brand";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { type UserType } from "@/lib/preferences";
import { useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function OnboardingScreen() {
  const { saveProfile } = useAuth();
  const { theme: t } = useTheme();
  const [selected, setSelected] = useState<UserType | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit() {
    if (!selected || saving) return;
    setSaving(true);
    setError(await saveProfile(selected));
    setSaving(false);
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerClassName="grow px-6 py-6">
        <Brand />
        <Text
          className="mt-10 text-[34px] leading-10 font-black tracking-tight"
          style={{ color: t.text }}
        >
          How do you get around?
        </Text>
        <Text className="mt-3 mb-7 text-base leading-6" style={{ color: t.textSub }}>
          Choose the option that fits you best. You can change it in your profile.
        </Text>
        <ActivityPicker selected={selected} onSelect={setSelected} />
        <View className="flex-1 justify-end pt-8">
          {error && (
            <Text accessibilityRole="alert" className="mb-3" style={{ color: t.danger }}>
              {error}
            </Text>
          )}
          <Tap
            accessibilityRole="button"
            disabled={!selected || saving}
            onPress={submit}
            className="items-center rounded-2xl py-4"
            style={{ backgroundColor: selected ? t.accent : t.surface2 }}
          >
            {saving ? (
              <ActivityIndicator color={t.btnText} />
            ) : (
              <Text
                className="text-base font-bold"
                style={{ color: selected ? t.btnText : t.textMuted }}
              >
                Continue
              </Text>
            )}
          </Tap>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
