import { useAuth } from "@/components/AuthContext";
import { useTheme } from "@/components/ThemeContext";
import { router } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ProfileScreen() {
    const { signOut, profile } = useAuth();
    const { theme: t } = useTheme();

    const handleLogout = async () => {
        await signOut();
        // Navigation is handled automatically by the AuthGate in _layout.tsx
    };

    return (
        <SafeAreaView style={[s.safe, { backgroundColor: t.bg }]}>
            <View style={s.header}>
                <TouchableOpacity onPress={() => router.back()} style={[s.backBtn, { borderColor: t.border, backgroundColor: t.surface }]}>
                    <Text style={[s.backTxt, { color: t.text }]}>←</Text>
                </TouchableOpacity>
                <Text style={[s.title, { color: t.text }]}>Profile</Text>
                <View style={{ width: 44 }} />
            </View>

            <View style={s.content}>
                <View style={[s.card, { backgroundColor: t.surface, borderColor: t.border }]}>
                    <Text style={[s.label, { color: t.textSub }]}>User Type</Text>
                    <Text style={[s.value, { color: t.text }]}>{profile?.user_type || "Not set"}</Text>
                </View>

                <TouchableOpacity
                    style={[s.btn, { backgroundColor: t.accent }]}
                    onPress={handleLogout}
                    activeOpacity={0.8}
                >
                    <Text style={[s.btnTxt, { color: t.btnText }]}>Log Out</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1 },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 10, paddingBottom: 20 },
    backBtn: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
    backTxt: { fontSize: 20, fontWeight: "600" },
    title: { fontSize: 18, fontWeight: "700" },
    content: { flex: 1, paddingHorizontal: 20 },
    card: { padding: 20, borderRadius: 16, borderWidth: 1, marginBottom: 30 },
    label: { fontSize: 13, marginBottom: 6 },
    value: { fontSize: 18, fontWeight: "700", textTransform: "capitalize" },
    btn: { borderRadius: 14, paddingVertical: 18, alignItems: "center" },
    btnTxt: { fontWeight: "700", fontSize: 16 },
});
