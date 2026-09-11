import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { AntDesign } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator, KeyboardAvoidingView, Platform,
    Text, TextInput, TouchableOpacity, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function RegisterScreen() {
    const router = useRouter();
    const { signUp, signInWithGoogle, googleLoading } = useAuth();
    const { theme: t } = useTheme();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleRegister = async () => {
        if (!email || !password || !confirm) { setError("Please fill in all fields."); return; }
        if (password !== confirm) { setError("Passwords do not match."); return; }
        if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
        setLoading(true); setError(null);
        const err = await signUp(email.trim(), password);
        setLoading(false);
        if (err) setError(err);
    };

    const handleGoogle = async () => {
        setError(null);
        const err = await signInWithGoogle();
        if (err) setError(err);
    };

    const busy = loading || googleLoading;

    return (
        <SafeAreaView className="flex-1 bg-bg dark:bg-bg-dark">
            <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
                <View className="flex-1 justify-center px-7">
                    <Text className="text-[42px] font-black mb-2.5 tracking-[-1.5px] text-ink dark:text-ink-dark">
                        Create Account
                    </Text>
                    <Text className="text-base mb-9 leading-[23px] text-inkSub dark:text-inkSub-dark">
                        Fill in your details or continue with social media
                    </Text>

                    <View className="w-full">
                        <Text className="text-[13px] mb-2 ml-0.5 font-semibold tracking-[0.2px] text-inkSub dark:text-inkSub-dark">
                            Email Address
                        </Text>
                        <TextInput
                            className="rounded-2xl border px-[18px] py-[17px] text-base mb-4 font-medium border-border dark:border-border-dark bg-surface2 dark:bg-surface2-dark text-ink dark:text-ink-dark"
                            placeholder="you@example.com"
                            placeholderTextColor={t.textMuted}
                            value={email}
                            onChangeText={setEmail}
                            autoCapitalize="none"
                            keyboardType="email-address"
                        />

                        <Text className="text-[13px] mb-2 ml-0.5 font-semibold tracking-[0.2px] text-inkSub dark:text-inkSub-dark">
                            Password
                        </Text>
                        <TextInput
                            className="rounded-2xl border px-[18px] py-[17px] text-base mb-4 font-medium border-border dark:border-border-dark bg-surface2 dark:bg-surface2-dark text-ink dark:text-ink-dark"
                            placeholder="••••••••"
                            placeholderTextColor={t.textMuted}
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry
                        />

                        <Text className="text-[13px] mb-2 ml-0.5 font-semibold tracking-[0.2px] text-inkSub dark:text-inkSub-dark">
                            Confirm password
                        </Text>
                        <TextInput
                            className="rounded-2xl border px-[18px] py-[17px] text-base mb-4 font-medium border-border dark:border-border-dark bg-surface2 dark:bg-surface2-dark text-ink dark:text-ink-dark"
                            placeholder="••••••••"
                            placeholderTextColor={t.textMuted}
                            value={confirm}
                            onChangeText={setConfirm}
                            secureTextEntry
                        />

                        {error && (
                            <Text className="text-danger text-[13px] -mt-1 mb-4 ml-0.5 font-semibold">
                                {error}
                            </Text>
                        )}

                        <TouchableOpacity
                            className={`rounded-2xl py-5 items-center mt-3 bg-ink dark:bg-ink-dark ${busy ? "opacity-50" : ""}`}
                            onPress={handleRegister}
                            disabled={busy}
                            activeOpacity={0.85}
                        >
                            {loading
                                ? <ActivityIndicator color={t.bg} />
                                : <Text className="font-black text-lg tracking-[-0.3px] text-bg dark:text-bg-dark">Sign Up</Text>
                            }
                        </TouchableOpacity>

                        <View className="flex-row items-center justify-center my-6">
                            <Text className="text-[13px] font-semibold text-inkMuted dark:text-inkMuted-dark">
                                • Or Continue with •
                            </Text>
                        </View>

                        <View className="flex-row justify-center gap-4">
                            <TouchableOpacity
                                className={`w-16 h-16 rounded-[18px] border-[1.5px] items-center justify-center border-border dark:border-border-dark bg-surface dark:bg-surface-dark ${busy ? "opacity-50" : ""}`}
                                onPress={handleGoogle}
                                disabled={busy}
                                activeOpacity={0.85}
                            >
                                {googleLoading
                                    ? <ActivityIndicator color={t.text} />
                                    : <AntDesign name="google" size={24} color={t.text} />
                                }
                            </TouchableOpacity>
                        </View>
                    </View>

                    <View className="flex-row justify-center mt-9">
                        <Text className="text-sm text-inkMuted dark:text-inkMuted-dark">Already have an account? </Text>
                        <TouchableOpacity onPress={() => router.back()}>
                            <Text className="text-sm font-extrabold underline text-ink dark:text-ink-dark">Sign in</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
