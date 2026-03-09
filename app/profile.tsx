import { useAuth } from "@/components/AuthContext";
import { useTheme } from "@/components/ThemeContext";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import {
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const USER_TYPE_LABELS: Record<string, string> = {
    cyclist: "Cyclist",
    walker: "Walker",
    aqi_avoider: "Health-Conscious",
    casual: "Just Exploring",
};

const USER_TYPE_ICONS: Record<string, keyof typeof Feather.glyphMap> = {
    cyclist: "wind",
    walker: "activity",
    aqi_avoider: "shield",
    casual: "map",
};

export default function ProfileScreen() {
    const { signOut, session, profile } = useAuth();
    const { theme: t, isDark, toggle } = useTheme();

    const email = session?.user?.email ?? "";
    // Derive display name from email (part before @) or Google metadata
    const displayName =
        (session?.user?.user_metadata?.full_name as string) ||
        (session?.user?.user_metadata?.name as string) ||
        email.split("@")[0] ||
        "User";
    const userTypeKey = profile?.user_type ?? "";
    const userTypeLabel = USER_TYPE_LABELS[userTypeKey] ?? "Not set";
    const userTypeIcon: keyof typeof Feather.glyphMap =
        USER_TYPE_ICONS[userTypeKey] ?? "user";

    return (
        <SafeAreaView style={[s.safe, { backgroundColor: t.bg }]}>
            {/* ── Header ── */}
            <View style={[s.header, { borderBottomColor: t.border }]}>
                <TouchableOpacity
                    onPress={() => router.back()}
                    style={[s.backBtn, { borderColor: t.border, backgroundColor: t.surface }]}
                >
                    <Feather name="arrow-left" size={18} color={t.text} />
                </TouchableOpacity>
                <Text style={[s.title, { color: t.text }]}>Profile</Text>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
                {/* ── Avatar + Name ── */}
                <View style={s.avatarSection}>
                    <View style={[s.avatar, { backgroundColor: t.text }]}>
                        <Text style={[s.avatarLetter, { color: t.bg }]}>
                            {displayName.charAt(0).toUpperCase()}
                        </Text>
                    </View>
                    <Text style={[s.name, { color: t.text }]}>{displayName}</Text>
                    <Text style={[s.email, { color: t.textSub }]}>{email}</Text>
                </View>

                {/* ── Activity Type Card ── */}
                <View style={[s.section, { backgroundColor: t.surface, borderColor: t.border }]}>
                    <Text style={[s.sectionLabel, { color: t.textMuted }]}>ACTIVITY TYPE</Text>
                    <View style={s.row}>
                        <View style={[s.iconBox, { backgroundColor: t.bg, borderColor: t.border }]}>
                            <Feather name={userTypeIcon} size={18} color={t.text} />
                        </View>
                        <Text style={[s.sectionValue, { color: t.text }]}>{userTypeLabel}</Text>
                    </View>
                </View>

                {/* ── Appearance Card ── */}
                <View style={[s.section, { backgroundColor: t.surface, borderColor: t.border }]}>
                    <Text style={[s.sectionLabel, { color: t.textMuted }]}>APPEARANCE</Text>
                    <View style={s.row}>
                        <View style={[s.iconBox, { backgroundColor: t.bg, borderColor: t.border }]}>
                            <Feather name={isDark ? "moon" : "sun"} size={18} color={t.text} />
                        </View>
                        <Text style={[s.sectionValue, { color: t.text }]}>
                            {isDark ? "Dark Mode" : "Light Mode"}
                        </Text>
                        <Switch
                            value={isDark}
                            onValueChange={toggle}
                            trackColor={{ false: "#e5e5e5", true: "#333333" }}
                            thumbColor={isDark ? "#ffffff" : "#000000"}
                        />
                    </View>
                </View>

                {/* ── Account Card ── */}
                <View style={[s.section, { backgroundColor: t.surface, borderColor: t.border }]}>
                    <Text style={[s.sectionLabel, { color: t.textMuted }]}>ACCOUNT</Text>
                    <View style={[s.row, { borderBottomWidth: 1, borderBottomColor: t.border, paddingBottom: 16 }]}>
                        <View style={[s.iconBox, { backgroundColor: t.bg, borderColor: t.border }]}>
                            <Feather name="mail" size={18} color={t.text} />
                        </View>
                        <Text style={[s.sectionValue, { color: t.text, flex: 1 }]} numberOfLines={1}>{email}</Text>
                    </View>
                    <View style={[s.row, { paddingTop: 4 }]}>
                        <View style={[s.iconBox, { backgroundColor: t.bg, borderColor: t.border }]}>
                            <Feather name="key" size={18} color={t.text} />
                        </View>
                        <Text style={[s.sectionValue, { color: t.text }]}>Password</Text>
                        <Feather name="chevron-right" size={16} color={t.textMuted} />
                    </View>
                </View>

                {/* ── Sign Out ── */}
                <TouchableOpacity
                    style={[s.signOutBtn, { borderColor: "#FF3B30" }]}
                    onPress={signOut}
                    activeOpacity={0.8}
                >
                    <Feather name="log-out" size={16} color="#FF3B30" />
                    <Text style={s.signOutTxt}>Sign Out</Text>
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1 },
    header: {
        flexDirection: "row", alignItems: "center", justifyContent: "space-between",
        paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1,
    },
    backBtn: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
    title: { fontSize: 18, fontWeight: "800", letterSpacing: -0.3 },
    scroll: { paddingHorizontal: 20, paddingTop: 28, paddingBottom: 40 },

    // Avatar
    avatarSection: { alignItems: "center", marginBottom: 32 },
    avatar: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 14 },
    avatarLetter: { fontSize: 36, fontWeight: "900" },
    name: { fontSize: 24, fontWeight: "900", letterSpacing: -0.5, marginBottom: 4 },
    email: { fontSize: 14, fontWeight: "500" },

    // Sections
    section: {
        borderRadius: 20, borderWidth: 1, paddingHorizontal: 16,
        paddingVertical: 16, marginBottom: 14,
    },
    sectionLabel: { fontSize: 11, fontWeight: "800", letterSpacing: 1.2, marginBottom: 14 },
    row: { flexDirection: "row", alignItems: "center", gap: 12 },
    iconBox: { width: 38, height: 38, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center" },
    sectionValue: { fontSize: 16, fontWeight: "700", flex: 1 },

    // Sign out
    signOutBtn: {
        flexDirection: "row", alignItems: "center", justifyContent: "center",
        gap: 10, borderRadius: 16, borderWidth: 1.5,
        paddingVertical: 18, marginTop: 8,
    },
    signOutTxt: { color: "#FF3B30", fontWeight: "800", fontSize: 16 },
});
