import { useAuth } from "@/context/AuthContext";
import { type UserType } from "@/lib/supabase";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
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
        <SafeAreaView className="flex-1 bg-black">
            <View className="flex-1 px-6 pb-5 pt-5">
                <View className="mb-9 mt-2.5">
                    <Text className="text-[36px] font-black text-white mb-3 leading-[42px] tracking-[-1px]">
                        Find Your Perfect Route
                    </Text>
                    <Text className="text-base text-[#888] leading-6 font-medium">
                        Tell us how you travel so we can personalize your air quality recommendations.
                    </Text>
                </View>

                {/* 2x2 Grid Layout */}
                <View className="flex-row flex-wrap justify-between gap-4">
                    {USER_TYPES.map((t) => {
                        const active = selected === t.key;
                        return (
                            <TouchableOpacity
                                key={t.key}
                                className={`w-[47%] rounded-3xl p-5 border-2 min-h-[185px] ${active ? "border-white bg-white" : "border-[#222] bg-[#111]"}`}
                                onPress={() => setSelected(t.key)}
                                activeOpacity={0.7}
                            >
                                <View className={`w-[52px] h-[52px] rounded-2xl items-center justify-center mb-4 ${active ? "bg-[#eee]" : "bg-[#222]"}`}>
                                    <Feather name={t.icon} size={26} color={active ? "#000" : "#fff"} />
                                </View>
                                <Text className={`text-base font-extrabold mb-1.5 tracking-[-0.2px] ${active ? "text-black" : "text-white"}`}>
                                    {t.title}
                                </Text>
                                <Text className={`text-[13px] leading-[18px] font-medium ${active ? "text-[#444]" : "text-[#777]"}`}>
                                    {t.desc}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Sticky Footer */}
                <View className="flex-1 justify-end">
                    {error && (
                        <Text className="text-danger text-sm mb-4 text-center font-semibold">{error}</Text>
                    )}
                    <TouchableOpacity
                        className={`rounded-[18px] py-5 items-center ${(!selected || loading) ? "opacity-40 bg-[#333]" : "bg-white"}`}
                        onPress={handleContinue}
                        disabled={!selected || loading}
                        activeOpacity={0.85}
                    >
                        {loading
                            ? <ActivityIndicator color="#000" />
                            : <Text className="text-black font-black text-lg tracking-[-0.3px]">Let's Get Started</Text>
                        }
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
}
