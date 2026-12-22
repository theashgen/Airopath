import "@/global.css";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Stack } from "expo-router";
import { useEffect } from "react";
import { LogBox } from "react-native";
import "react-native-reanimated";

import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";

import * as SplashScreen from "expo-splash-screen";

LogBox.ignoreLogs([
  "Unable to activate keep awake", // Benign warning in expo-router dev client
]);

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

function Navigation() {
  const { user, activity, loading } = useAuth();
  const ready = !!user && !!activity;
  const { isDark } = useTheme();

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;
  return (
    <Stack screenOptions={{ headerShown: false, statusBarStyle: isDark ? "light" : "dark" }}>
      <Stack.Protected guard={ready}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="profile" />
      </Stack.Protected>
      <Stack.Protected guard={!ready}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <AuthProvider>
          <Navigation />
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
