import "@/global.css";
import "react-native-gesture-handler";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { LogBox } from "react-native";
import "react-native-reanimated";

import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";

import * as SplashScreen from "expo-splash-screen";

LogBox.ignoreLogs([
  "Unable to activate keep awake", // Benign warning in expo-router dev client
]);

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

function Navigation() {
  const { user, activity, loading } = useAuth();
  const ready = !!user && !!activity;

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;
  return (
    <Stack screenOptions={{ headerShown: false }}>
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
    <ThemeProvider>
      <AuthProvider>
        <Navigation />
        <StatusBar style="light" />
      </AuthProvider>
    </ThemeProvider>
  );
}
