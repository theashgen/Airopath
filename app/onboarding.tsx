import { useAuth } from "@/components/AuthContext";
import { type UserType } from "@/lib/supabase";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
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
            desc: "I ride regularly and need clean air for health.",
        },
        {
            key: "walker",
            icon: "activity",
            title: "Walker",
            desc: "I walk or jog and want to avoid pollution.",
        },
        {
            key: "aqi_avoider",
            icon: "shield",
            title: "Health Conscious",
            desc: "I have respiratory concerns and minimise AQI.",
        },
        {
            key: "casual",
            icon: "map",
            title: "Exploring",
            desc: "Curious about air quality on my usual routes.",
        },
    ];

export default function OnboardingScreen() {
    const { saveProfile } = useAuth();
    const router = useRouter();
    const [selected, setSelected] = useState<UserType | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleContinue = async () => {
        if (!selected) { setError("Please choose a profile type."); return; }
        setLoading(true); setError(null);
        
        const err = await saveProfile(selected);
        setLoading(false);
        
        if (err) {
            setError(err);
        } else {
            // Fix: Explicitly redirect on success to ensure the user gets into the app
            router.replace("/(tabs)");
        }
    };

    return (
        <SafeAreaView style={s.safe}>
            <View style={s.container}>
                <View style={s.header}>
                    <Text style={s.logo}>Find Your Perfect Route</Text>
                    <Text style={s.sub}>
                        Tell us how you travel so we can personalize your air quality recommendations.
                    </Text>
                </View>

                {/* 2x2 Grid Layout replaces the old ScrollView */}
                <View style={s.grid}>
                    {USER_TYPES.map((t) => {
                        const active = selected === t.key;
                        return (
                            <TouchableOpacity
                                key={t.key}
                                style={[s.card, active && s.cardActive]}
                                onPress={() => setSelected(t.key)}
                                activeOpacity={0.7}
                            >
                                <View style={[s.iconWrap, active && s.iconWrapActive]}>
                                    <Feather name={t.icon} size={26} color={active ? "#000" : "#fff"} />
                                </View>
                                <Text style={[s.cardTitle, active && s.cardTitleActive]}>{t.title}</Text>
                                <Text style={[s.cardDesc, active && s.cardDescActive]}>{t.desc}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Sticky Footer */}
                <View style={s.footer}>
                    {error && <Text style={s.error}>{error}</Text>}
                    <TouchableOpacity
                        style={[s.btn, (!selected || loading) && s.btnDisabled]}
                        onPress={handleContinue}
                        disabled={!selected || loading}
                        activeOpacity={0.85}
                    >
                        {loading
                            ? <ActivityIndicator color="#000" />
                            : <Text style={s.btnTxt}>Let's Get Started</Text>
                        }
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: "#000" }, // Ultra-modern dark background
    container: { flex: 1, paddingHorizontal: 24, paddingBottom: 20, paddingTop: 20 },
    header: { marginBottom: 36, marginTop: 10 },
    logo: { fontSize: 36, fontWeight: "900", color: "#fff", textAlign: "left", marginBottom: 12, lineHeight: 42, letterSpacing: -1 },
    sub: { fontSize: 16, color: "#888", textAlign: "left", lineHeight: 24, fontWeight: "500" },
    
    grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 16 },
    card: { 
        width: "47%", 
        backgroundColor: "#111", 
        borderRadius: 24, 
        padding: 20, 
        borderWidth: 2, 
        borderColor: "#222",
        minHeight: 185,
    },
    cardActive: { borderColor: "#fff", backgroundColor: "#fff" }, // Stark white active state
    iconWrap: { width: 52, height: 52, borderRadius: 16, backgroundColor: "#222", alignItems: "center", justifyContent: "center", marginBottom: 16 },
    iconWrapActive: { backgroundColor: "#eee" },
    cardTitle: { fontSize: 16, fontWeight: "800", color: "#fff", marginBottom: 6, letterSpacing: -0.2 },
    cardTitleActive: { color: "#000" },
    cardDesc: { fontSize: 13, color: "#777", lineHeight: 18, fontWeight: "500" },
    cardDescActive: { color: "#444" },
    
    footer: { flex: 1, justifyContent: "flex-end" },
    error: { color: "#FF3B30", fontSize: 14, marginBottom: 16, textAlign: "center", fontWeight: "600" },
    btn: { backgroundColor: "#fff", borderRadius: 18, paddingVertical: 20, alignItems: "center" },
    btnDisabled: { opacity: 0.4, backgroundColor: "#333" },
    btnTxt: { color: "#000", fontWeight: "900", fontSize: 18, letterSpacing: -0.3 },
});
