import "react-native-gesture-handler";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, LogBox, View } from "react-native";
import "react-native-reanimated";

LogBox.ignoreLogs([
  "Unable to activate keep awake", // Benign warning in expo-router dev client
]);

import { AuthProvider, useAuth } from "@/components/AuthContext";
import { ThemeProvider } from "@/components/ThemeContext";

import * as SplashScreen from "expo-splash-screen";

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

// ── Auth gate: redirects based on session + profile ──────────────────────────
function AuthGate({ children }: { children: React.ReactNode }) {
  const { session, profile, loading } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === "login" || segments[0] === "register";
    const inOnboarding = segments[0] === "onboarding";

    if (!session) {
      // Not logged in → go to login
      if (!inAuthGroup) router.replace("/login");
    } else if (!profile) {
      // Logged in but no profile → go to onboarding
      if (!inOnboarding) router.replace("/onboarding");
    } else {
      // Fully set up → go to app
      if (inAuthGroup || inOnboarding) router.replace("/(tabs)");
    }

    // Hide the splash screen once the routing logic is executed
    setTimeout(() => {
      SplashScreen.hideAsync();
    }, 100);
  }, [session, profile, loading]);

  if (loading) {
    // Return null while loading so the native splash screen stays visible smoothly
    return null;
  }

  return <>{children}</>;
}

// ── Root layout ───────────────────────────────────────────────────────────────
export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AuthGate>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="login" options={{ headerShown: false, animation: "fade" }} />
            <Stack.Screen name="register" options={{ headerShown: false, animation: "slide_from_right" }} />
            <Stack.Screen name="onboarding" options={{ headerShown: false, animation: "slide_from_right" }} />
            <Stack.Screen name="modal" options={{ presentation: "modal", title: "Modal" }} />
          </Stack>
          <StatusBar style="light" />
        </AuthGate>
      </AuthProvider>
    </ThemeProvider>
  );
}
