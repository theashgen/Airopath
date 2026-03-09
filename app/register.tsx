import { useAuth } from "@/components/AuthContext";
import { useTheme } from "@/components/ThemeContext";
import { AntDesign } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator, KeyboardAvoidingView, Platform,
    StyleSheet, Text, TextInput, TouchableOpacity, View,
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
        await signInWithGoogle();
    };

    const busy = loading || googleLoading;

    return (
        <SafeAreaView style={[s.safe, { backgroundColor: t.bg }]}>
            <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
                <View style={s.container}>
                    <Text style={[s.logo, { color: t.text }]}>Create Account</Text>
                    <Text style={[s.subtitle, { color: t.textSub }]}>Fill in your details or continue with social media</Text>

                    <View style={s.form}>
                        <Text style={[s.label, { color: t.textSub }]}>Email Address</Text>
                        <TextInput
                            style={[s.input, { backgroundColor: t.surface2, color: t.text, borderColor: t.border }]}
                            placeholder="you@example.com"
                            placeholderTextColor={t.textMuted}
                            value={email}
                            onChangeText={setEmail}
                            autoCapitalize="none"
                            keyboardType="email-address"
                        />

                        <Text style={[s.label, { color: t.textSub }]}>Password</Text>
                        <TextInput
                            style={[s.input, { backgroundColor: t.surface2, color: t.text, borderColor: t.border }]}
                            placeholder="••••••••"
                            placeholderTextColor={t.textMuted}
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry
                        />

                        <Text style={[s.label, { color: t.textSub }]}>Confirm password</Text>
                        <TextInput
                            style={[s.input, { backgroundColor: t.surface2, color: t.text, borderColor: t.border }]}
                            placeholder="••••••••"
                            placeholderTextColor={t.textMuted}
                            value={confirm}
                            onChangeText={setConfirm}
                            secureTextEntry
                        />

                        {error && <Text style={s.error}>{error}</Text>}

                        <TouchableOpacity
                            style={[s.btn, { backgroundColor: t.text }, busy && s.btnDisabled]}
                            onPress={handleRegister}
                            disabled={busy}
                            activeOpacity={0.85}
                        >
                            {loading
                                ? <ActivityIndicator color={t.bg} />
                                : <Text style={[s.btnTxt, { color: t.bg }]}>Sign Up</Text>
                            }
                        </TouchableOpacity>

                        <View style={s.divRow}>
                            <Text style={[s.divTxt, { color: t.textMuted }]}>• Or Continue with •</Text>
                        </View>

                        <View style={s.socialRow}>
                            <TouchableOpacity
                                style={[s.googleBtn, { borderColor: t.border, backgroundColor: t.surface }, busy && s.btnDisabled]}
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

                    <View style={s.footer}>
                        <Text style={[s.footerTxt, { color: t.textMuted }]}>Already have an account? </Text>
                        <TouchableOpacity onPress={() => router.back()}>
                            <Text style={[s.link, { color: t.text }]}>Sign in</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1 },
    flex: { flex: 1 },
    container: { flex: 1, justifyContent: "center", paddingHorizontal: 28 },
    logo: { fontSize: 42, fontWeight: "900", marginBottom: 10, letterSpacing: -1.5 },
    subtitle: { fontSize: 16, marginBottom: 36, lineHeight: 23 },
    form: { width: "100%" },
    label: { fontSize: 13, marginBottom: 8, marginLeft: 2, fontWeight: "600", letterSpacing: 0.2 },
    input: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 18, paddingVertical: 17, fontSize: 16, marginBottom: 16, fontWeight: "500" },
    error: { color: "#FF3B30", fontSize: 13, marginTop: -4, marginBottom: 16, marginLeft: 2, fontWeight: "600" },
    btn: { borderRadius: 16, paddingVertical: 20, alignItems: "center", marginTop: 12 },
    btnDisabled: { opacity: 0.5 },
    btnTxt: { fontWeight: "900", fontSize: 18, letterSpacing: -0.3 },
    divRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginVertical: 24 },
    divTxt: { fontSize: 13, fontWeight: "600" },
    socialRow: { flexDirection: "row", justifyContent: "center", gap: 16 },
    googleBtn: { width: 64, height: 64, borderRadius: 18, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
    footer: { flexDirection: "row", justifyContent: "center", marginTop: 36 },
    footerTxt: { fontSize: 14 },
    link: { fontSize: 14, fontWeight: "800", textDecorationLine: "underline" },
});
