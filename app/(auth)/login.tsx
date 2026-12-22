import Brand from "@/components/common/Brand";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { Feather } from "@expo/vector-icons";
import { GoogleSigninButton } from "@react-native-google-signin/google-signin";
import { useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const features = [
  ["map-pin", "Plan your trip", "Search for a place or drop pins on the map."],
  ["map", "Compare routes", "Check travel time and distance on foot or by bike."],
  ["wind", "Check the air", "Compare the average air quality index (AQI) for each route."],
] as const;

export default function LoginScreen() {
  const { googleLoading, signInWithGoogle } = useAuth();
  const { theme: t, isDark } = useTheme();
  const [error, setError] = useState<string | null>(null);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerClassName="grow px-6 py-6">
        <Brand />
        <View className="flex-1 justify-center py-10">
          <Text
            className="text-[38px] leading-[43px] font-black tracking-tight"
            style={{ color: t.text }}
          >
            Find a route with cleaner air.
          </Text>
          <View className="mt-9 gap-6">
            {features.map(([icon, title, description]) => (
              <View key={title} className="flex-row items-center gap-4">
                <View
                  className="w-12 h-12 rounded-xl items-center justify-center"
                  style={{ backgroundColor: t.surface2 }}
                >
                  <Feather name={icon} size={22} color={t.text} />
                </View>
                <View className="flex-1 gap-1">
                  <Text className="text-base font-bold" style={{ color: t.text }}>
                    {title}
                  </Text>
                  <Text className="text-sm leading-5" style={{ color: t.textSub }}>
                    {description}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
        {error && (
          <Text accessibilityRole="alert" className="mb-4 text-center" style={{ color: t.danger }}>
            {error}
          </Text>
        )}
        {googleLoading ? (
          <ActivityIndicator color={t.accent} style={{ height: 58 }} />
        ) : (
          <GoogleSigninButton
            size={GoogleSigninButton.Size.Wide}
            color={isDark ? GoogleSigninButton.Color.Light : GoogleSigninButton.Color.Dark}
            style={{ width: "100%", height: 58 }}
            onPress={async () => {
              setError(null);
              setError(await signInWithGoogle());
            }}
          />
        )}
        <Text className="mt-3 text-center text-sm" style={{ color: t.textMuted }}>
          Preferences stay on this device.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
