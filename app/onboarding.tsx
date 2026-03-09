import { useAuth } from "@/components/AuthContext";
import { type UserType } from "@/lib/supabase";
import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity, View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const USER_TYPES: {
    key: UserType;
    icon: keyof typeof Feather.glyphMap;
    title: string;
    desc: string;
}[] = [
        {
            key: "cyclist",
            icon: "wind",
            title: "Cyclist",
            desc: "I ride regularly and need clean air for performance & health.",
        },
        {
            key: "walker",
            icon: "activity",
            title: "Walker",
            desc: "I walk or jog and want to avoid polluted streets.",
        },
        {
            key: "aqi_avoider",
            icon: "shield",
            title: "Health-conscious",
            desc: "I have respiratory concerns and minimise AQI exposure.",
        },
        {
            key: "casual",
            icon: "map",
            title: "Just exploring",
            desc: "I'm curious about air quality on my usual routes.",
        },
    ];

export default function OnboardingScreen() {
    const { saveProfile } = useAuth();
    const [selected, setSelected] = useState<UserType | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleContinue = async () => {
        if (!selected) { setError("Please choose a profile type."); return; }
        setLoading(true); setError(null);
        const err = await saveProfile(selected);
        setLoading(false);
        if (err) setError(err);
        // Navigation handled by auth listener in _layout.tsx once profile exists
    };

    return (
        <SafeAreaView style={s.safe}>
            <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
                {/* Header Section (White Area) */}
                <View style={s.header}>
                    <Text style={s.logo}>Find Your Perfect Route Match</Text>
                    <Text style={s.sub}>
                        Tell us how you travel so we can personalize the air quality recommendations specifically for your journey.
                    </Text>
                </View>

                {/* Bottom Card Section (Pure Black Area) */}
                <View style={s.bottomSheet}>
                    {USER_TYPES.map((t) => {
                        const active = selected === t.key;
                        return (
                            <TouchableOpacity
                                key={t.key}
                                style={[s.card, active && s.cardActive]}
                                onPress={() => setSelected(t.key)}
                                activeOpacity={0.8}
                            >
                                <View style={[s.iconWrap, active && s.iconWrapActive]}>
                                    <Feather name={t.icon} size={22} color={active ? "#000" : "#fff"} />
                                </View>
                                <View style={s.cardText}>
                                    <Text style={[s.cardTitle, active && s.cardTitleActive]}>{t.title}</Text>
                                    <Text style={s.cardDesc}>{t.desc}</Text>
                                </View>
                                <View style={[s.radio, active && s.radioActive]}>
                                    {active && <View style={s.radioDot} />}
                                </View>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {error && <Text style={s.error}>{error}</Text>}

                <TouchableOpacity
                    style={[s.btn, (!selected || loading) && s.btnDisabled]}
                    onPress={handleContinue}
                    disabled={!selected || loading}
                    activeOpacity={0.85}
                >
                    {loading
                        ? <ActivityIndicator color="#fff" />
                        : <Text style={s.btnTxt}>Let's Get Started</Text>
                    }
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView >
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: "#fff" },
    scroll: { flexGrow: 1, paddingBottom: 0 },
    header: { paddingHorizontal: 28, paddingTop: 48, paddingBottom: 40, alignItems: "flex-start" },
    logo: { fontSize: 38, fontWeight: "900", color: "#000", textAlign: "left", marginBottom: 14, lineHeight: 44, letterSpacing: -1 },
    sub: { fontSize: 15, color: "#666", textAlign: "left", lineHeight: 22, fontWeight: "500" },
    bottomSheet: { flex: 1, backgroundColor: "#000", borderTopLeftRadius: 40, borderTopRightRadius: 40, paddingHorizontal: 24, paddingTop: 36, paddingBottom: 50 },
    cards: { gap: 14, marginBottom: 40 },
    card: { flexDirection: "row", alignItems: "center", gap: 16, backgroundColor: "#111", borderRadius: 20, padding: 20, borderWidth: 1, borderColor: "#222" },
    cardActive: { borderColor: "#fff", backgroundColor: "#fff" },
    iconWrap: { width: 52, height: 52, borderRadius: 16, backgroundColor: "#222", alignItems: "center", justifyContent: "center" },
    iconWrapActive: { backgroundColor: "#f0f0f0" },
    icon: { fontSize: 24 },
    cardText: { flex: 1 },
    cardTitle: { fontSize: 18, fontWeight: "800", color: "#fff", marginBottom: 4, letterSpacing: -0.2 },
    cardTitleActive: { color: "#000" },
    cardDesc: { fontSize: 13, color: "#888", lineHeight: 18, fontWeight: "500" },
    radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: "#444", alignItems: "center", justifyContent: "center" },
    radioActive: { borderColor: "#000" },
    radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: "#000" },
    error: { color: "#FF3B30", fontSize: 13, marginBottom: 16, textAlign: "center" },
    btn: { backgroundColor: "#fff", borderRadius: 16, paddingVertical: 20, alignItems: "center" },
    btnDisabled: { opacity: 0.5 },
    btnTxt: { color: "#000", fontWeight: "900", fontSize: 18, letterSpacing: -0.3 },
});
