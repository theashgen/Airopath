import { useAuth } from "@/context/AuthContext";
import { Stack } from "expo-router";

export default function AuthLayout() {
  const { user } = useAuth();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" />
      </Stack.Protected>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
    </Stack>
  );
}
