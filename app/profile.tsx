import FeatureTour from "@/components/FeatureTour";
import Animated, { LinearTransition } from "react-native-reanimated";
import { Tap, Chevron, appear } from "@/components/common/Motion";
import ActivityPicker, { activities } from "@/components/common/ActivityPicker";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { type UserType } from "@/lib/preferences";
import { Feather, Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const resize = LinearTransition.duration(180);

export default function ProfileScreen() {
  const { signOut, user, activity, saveProfile } = useAuth();
  const { theme: t, isDark, toggle } = useTheme();
  const [replaying, setReplaying] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = user?.name || user?.email.split("@")[0] || "User";
  const current = activity ? activities[activity] : null;
  async function update(key: UserType) {
    if (saving) return;
    setSaving(true);
    const message = await saveProfile(key);
    setError(message);
    if (!message) setEditing(false);
    setSaving(false);
  }
  if (replaying) return <FeatureTour replay onFinish={() => setReplaying(false)} />;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <View className="flex-row items-center gap-3 px-4 py-2">
        <Tap
          accessibilityRole="button"
          accessibilityLabel="Back to map"
          onPress={() => router.back()}
          className="w-12 h-12 items-center justify-center"
        >
          <Feather name="arrow-left" size={24} color={t.text} />
        </Tap>
        <Text className="text-xl font-bold" style={{ color: t.text }}>
          Profile
        </Text>
      </View>
      <ScrollView contentContainerClassName="grow px-6 pb-6">
        <View className="items-center py-10 gap-2">
          <View
            className="w-24 h-24 rounded-full items-center justify-center mb-2"
            style={{ backgroundColor: t.text }}
          >
            <Text className="text-4xl font-black" style={{ color: t.bg }}>
              {name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text className="text-2xl font-black text-center" style={{ color: t.text }}>
            {name}
          </Text>
          <Text className="text-sm" style={{ color: t.textSub }}>
            {user?.email}
          </Text>
        </View>
        <Text className="mb-3 text-base font-bold" style={{ color: t.text }}>
          Preferences
        </Text>
        <Animated.View
          layout={resize}
          style={{
            backgroundColor: t.surface,
            borderColor: t.border,
            borderWidth: 1,
            borderRadius: 16,
            paddingHorizontal: 20,
            overflow: "hidden",
          }}
        >
          <Tap
            accessibilityRole="button"
            accessibilityState={{ expanded: editing }}
            onPress={() => setEditing(!editing)}
            className="flex-row items-center gap-4 py-5"
          >
            <Ionicons name={current?.icon ?? "person"} size={25} color={t.accent} />
            <View className="flex-1">
              <Text className="font-bold text-base" style={{ color: t.text }}>
                Activity
              </Text>
              <Text style={{ color: t.textSub }}>{current?.title}</Text>
            </View>
            <Chevron up={editing} color={t.textSub} />
          </Tap>
          {editing && (
            <Animated.View entering={appear} style={{ paddingBottom: 16 }}>
              <ActivityPicker selected={activity} onSelect={update} />
            </Animated.View>
          )}
          {error && (
            <Text accessibilityRole="alert" style={{ color: t.danger }}>
              {error}
            </Text>
          )}
          <Animated.View layout={resize}>
            <View
              className="flex-row items-center gap-4 py-4 border-t"
              style={{ borderColor: t.border }}
            >
              <Feather name="moon" color={t.accent} size={22} />
              <Text className="flex-1 text-base font-bold" style={{ color: t.text }}>
                Dark mode
              </Text>
              <Text style={{ color: t.textSub }}>{isDark ? "On" : "Off"}</Text>
              <Switch
                accessibilityLabel="Dark mode"
                value={isDark}
                onValueChange={toggle}
                trackColor={{ false: "#999999", true: "#777777" }}
                thumbColor={t.text}
              />
            </View>
            <Tap
              accessibilityRole="button"
              onPress={() => setReplaying(true)}
              className="flex-row items-center gap-4 py-5 border-t"
              style={{ borderColor: t.border }}
            >
              <Feather name="compass" color={t.accent} size={22} />
              <Text className="flex-1 text-base font-bold" style={{ color: t.text }}>
                Replay app tour
              </Text>
              <Feather name="chevron-right" color={t.textSub} size={22} />
            </Tap>
          </Animated.View>
        </Animated.View>
        <View className="flex-1 justify-end pt-8">
          <Tap
            accessibilityRole="button"
            className="flex-row items-center justify-center py-4 gap-3"
            onPress={signOut}
          >
            <Feather name="log-out" size={18} color={t.danger} />
            <Text className="text-base font-bold" style={{ color: t.danger }}>
              Sign out
            </Text>
          </Tap>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
