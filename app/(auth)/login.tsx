import { useAuth } from "@/context/AuthContext";
import { Feather } from "@expo/vector-icons";
import { GoogleSigninButton } from "@react-native-google-signin/google-signin";
import { useState } from "react";
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const features = [
  ["map-pin", "Plan your trip", "Search for places or drop pins on the map."],
  ["map", "Compare routes", "See time and distance for walking or cycling."],
  ["wind", "Check the air", "Compare estimated air quality along each route."],
] as const;

export default function LoginScreen() {
  const { googleLoading, signInWithGoogle } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [started, setStarted] = useState(false);

  async function openGoogle() {
    setStarted(true);
    setError(null);
    setError(await signInWithGoogle());
  }

  return (
    <SafeAreaView className="flex-1 bg-black">
      <ScrollView contentContainerClassName="grow px-7 pt-8 pb-6">
        <View className="flex-row items-center gap-2">
          <Feather name="wind" size={24} color="white" />
          <Text className="text-xl font-black text-white">AiroPath</Text>
        </View>
        <View className="flex-1 justify-center py-9">
          <Text className="text-4xl leading-[44px] font-black tracking-tight text-white">
            Find a route with cleaner air.
          </Text>
          <View className="mt-9 gap-6">
            {features.map(([icon, title, description]) => (
              <View key={icon} className="flex-row gap-4 items-center">
                <View className="w-12 h-12 rounded-2xl bg-zinc-900 items-center justify-center">
                  <Feather name={icon} size={22} color="white" />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-bold text-white">{title}</Text>
                  <Text className="mt-1 text-sm leading-5 text-zinc-400">{description}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
        {error && (
          <Text accessibilityRole="alert" className="mb-4 text-center text-red-400">{error}</Text>
        )}
        {!started && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityHint="Opens Google sign-in"
            className="flex-row justify-center items-center gap-2 rounded-2xl bg-white py-4 mb-3"
            onPress={openGoogle}
          >
            <Text className="text-base font-extrabold text-black">Next</Text>
            <Feather name="arrow-right" size={18} color="black" />
          </TouchableOpacity>
        )}
        <View className="items-center">
          {googleLoading ? (
            <ActivityIndicator color="white" style={{ height: 52 }} />
          ) : (
            <GoogleSigninButton
              size={GoogleSigninButton.Size.Wide}
              color={GoogleSigninButton.Color.Light}
              style={{ width: 260, height: 52 }}
              onPress={openGoogle}
            />
          )}
          <Text className="mt-3 text-sm text-zinc-400">Preferences stay on this device.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
