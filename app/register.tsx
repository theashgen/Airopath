import { useAuth } from "@/components/AuthContext";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator, KeyboardAvoidingView, Platform,
    StyleSheet, Text, TextInput, TouchableOpacity, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AntDesign } from "@expo/vector-icons";

export default function RegisterScreen() {
    const router = useRouter();
    const { signUp, signInWithGoogle, googleLoading } = useAuth();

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
        <SafeAreaView style={s.safe}>
            <KeyboardAvoidingView
                style={s.flex}
                behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
                <View style={s.container}>
                    {/* Header */}
                    <Text style={s.logo}>Create Account</Text>
                    <Text style={s.subtitle}>Fill in your details or continue with social media</Text>

                    <View style={s.form}>

                        <Text style={s.label}>Email Address</Text>
                        <TextInput
                            style={s.input}
                            placeholder="you@example.com"
                            placeholderTextColor="#A0A0A0"
                            value={email}
                            onChangeText={setEmail}
                            autoCapitalize="none"
                            keyboardType="email-address"
                        />

                        <Text style={s.label}>Password</Text>
                        <TextInput
                            style={s.input}
                            placeholder="••••••••"
                            placeholderTextColor="#A0A0A0"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry
                        />

                        <Text style={s.label}>Confirm password</Text>
                        <TextInput
                            style={s.input}
                            placeholder="••••••••"
                            placeholderTextColor="#A0A0A0"
                            value={confirm}
                            onChangeText={setConfirm}
                            secureTextEntry
                        />

                        {error && <Text style={s.error}>{error}</Text>}

                        <TouchableOpacity
                            style={[s.btn, busy && s.btnDisabled]}
                            onPress={handleRegister}
                            disabled={busy}
                            activeOpacity={0.85}
                        >
                            {loading
                                ? <ActivityIndicator color="#fff" />
                                : <Text style={s.btnTxt}>Sign Up</Text>
                            }
                        </TouchableOpacity>

                        {/* divider */}
                        <View style={s.divRow}>
                            <Text style={s.divTxt}>• Or Continue with •</Text>
                        </View>

                        {/* ── Google Sign-In ── */}
                        <View style={s.socialRow}>
                            <TouchableOpacity
                                style={[s.googleBtn, busy && s.btnDisabled]}
                                onPress={handleGoogle}
                                disabled={busy}
                                activeOpacity={0.85}
                            >
                                {googleLoading
                                    ? <ActivityIndicator color="#333" />
                                    : <AntDesign name="google" size={24} color="#000" />
                                }
                            </TouchableOpacity>
                        </View>

                    </View>

                    <View style={s.footer}>
                        <Text style={s.footerTxt}>Already have an account? </Text>
                        <TouchableOpacity onPress={() => router.back()}>
                            <Text style={s.link}>Sign in</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: "#fff" },
    flex: { flex: 1 },
    container: { flex: 1, justifyContent: "center", paddingHorizontal: 28 },
    logo: { fontSize: 42, fontWeight: "900", color: "#000", marginBottom: 10, letterSpacing: -1.5 },
    subtitle: { color: "#888", fontSize: 16, marginBottom: 36, lineHeight: 23 },
    form: { width: "100%" },
    label: { color: "#888", fontSize: 13, marginBottom: 8, marginLeft: 2, fontWeight: "600", letterSpacing: 0.2 },
    input: { backgroundColor: "#F5F5F5", borderRadius: 16, color: "#000", paddingHorizontal: 18, paddingVertical: 17, fontSize: 16, marginBottom: 16, fontWeight: "500" },
    error: { color: "#FF3B30", fontSize: 13, marginTop: -4, marginBottom: 16, marginLeft: 2, fontWeight: "600" },
    btn: { backgroundColor: "#000", borderRadius: 16, paddingVertical: 20, alignItems: "center", marginTop: 12 },
    btnDisabled: { opacity: 0.5 },
    btnTxt: { color: "#fff", fontWeight: "900", fontSize: 18, letterSpacing: -0.3 },
    divRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginVertical: 24 },
    divTxt: { color: "#BBB", fontSize: 13, fontWeight: "600" },
    socialRow: { flexDirection: "row", justifyContent: "center", gap: 16 },
    googleBtn: { width: 64, height: 64, borderRadius: 18, borderWidth: 1.5, borderColor: "#E0E0E0", alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
    footer: { flexDirection: "row", justifyContent: "center", marginTop: 36 },
    footerTxt: { color: "#AAA", fontSize: 14 },
    link: { color: "#000", fontSize: 14, fontWeight: "800", textDecorationLine: "underline" },
});
