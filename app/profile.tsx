import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import {
    ScrollView,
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
        <SafeAreaView className="flex-1 bg-bg dark:bg-bg-dark">
            {/* ── Header ── */}
            <View className="flex-row items-center justify-between px-5 py-3.5 border-b border-border dark:border-border-dark">
                <TouchableOpacity
                    onPress={() => router.back()}
                    className="w-11 h-11 rounded-xl border items-center justify-center border-border dark:border-border-dark bg-surface dark:bg-surface-dark"
                >
                    <Feather name="arrow-left" size={18} color={t.text} />
                </TouchableOpacity>
                <Text className="text-lg font-extrabold tracking-[-0.3px] text-ink dark:text-ink-dark">Profile</Text>
                <View className="w-11" />
            </View>

            <ScrollView contentContainerClassName="px-5 pt-7 pb-10" showsVerticalScrollIndicator={false}>
                {/* ── Avatar + Name ── */}
                <View className="items-center mb-8">
                    <View className="w-20 h-20 rounded-full items-center justify-center mb-3.5 bg-ink dark:bg-ink-dark">
                        <Text className="text-4xl font-black text-bg dark:text-bg-dark">
                            {displayName.charAt(0).toUpperCase()}
                        </Text>
                    </View>
                    <Text className="text-2xl font-black tracking-[-0.5px] mb-1 text-ink dark:text-ink-dark">{displayName}</Text>
                    <Text className="text-sm font-medium text-inkSub dark:text-inkSub-dark">{email}</Text>
                </View>

                {/* ── Activity Type Card ── */}
                <View className="rounded-[20px] border px-4 py-4 mb-3.5 bg-surface dark:bg-surface-dark border-border dark:border-border-dark">
                    <Text className="text-[11px] font-extrabold tracking-[1.2px] mb-3.5 text-inkMuted dark:text-inkMuted-dark">
                        ACTIVITY TYPE
                    </Text>
                    <View className="flex-row items-center gap-3">
                        <View className="w-[38px] h-[38px] rounded-[10px] border items-center justify-center bg-bg dark:bg-bg-dark border-border dark:border-border-dark">
                            <Feather name={userTypeIcon} size={18} color={t.text} />
                        </View>
                        <Text className="text-base font-bold flex-1 text-ink dark:text-ink-dark">{userTypeLabel}</Text>
                    </View>
                </View>

                {/* ── Appearance Card ── */}
                <View className="rounded-[20px] border px-4 py-4 mb-3.5 bg-surface dark:bg-surface-dark border-border dark:border-border-dark">
                    <Text className="text-[11px] font-extrabold tracking-[1.2px] mb-3.5 text-inkMuted dark:text-inkMuted-dark">
                        APPEARANCE
                    </Text>
                    <View className="flex-row items-center gap-3">
                        <View className="w-[38px] h-[38px] rounded-[10px] border items-center justify-center bg-bg dark:bg-bg-dark border-border dark:border-border-dark">
                            <Feather name={isDark ? "moon" : "sun"} size={18} color={t.text} />
                        </View>
                        <Text className="text-base font-bold flex-1 text-ink dark:text-ink-dark">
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
                <View className="rounded-[20px] border px-4 py-4 mb-3.5 bg-surface dark:bg-surface-dark border-border dark:border-border-dark">
                    <Text className="text-[11px] font-extrabold tracking-[1.2px] mb-3.5 text-inkMuted dark:text-inkMuted-dark">
                        ACCOUNT
                    </Text>
                    <View className="flex-row items-center gap-3 border-b pb-4 border-border dark:border-border-dark">
                        <View className="w-[38px] h-[38px] rounded-[10px] border items-center justify-center bg-bg dark:bg-bg-dark border-border dark:border-border-dark">
                            <Feather name="mail" size={18} color={t.text} />
                        </View>
                        <Text className="text-base font-bold flex-1 text-ink dark:text-ink-dark" numberOfLines={1}>{email}</Text>
                    </View>
                    <View className="flex-row items-center gap-3 pt-1">
                        <View className="w-[38px] h-[38px] rounded-[10px] border items-center justify-center bg-bg dark:bg-bg-dark border-border dark:border-border-dark">
                            <Feather name="key" size={18} color={t.text} />
                        </View>
                        <Text className="text-base font-bold flex-1 text-ink dark:text-ink-dark">Password</Text>
                        <Feather name="chevron-right" size={16} color={t.textMuted} />
                    </View>
                </View>

                {/* ── Sign Out ── */}
                <TouchableOpacity
                    className="flex-row items-center justify-center gap-2.5 rounded-2xl border-[1.5px] py-[18px] mt-2 border-danger"
                    onPress={signOut}
                    activeOpacity={0.8}
                >
                    <Feather name="log-out" size={16} color="#FF3B30" />
                    <Text className="text-danger font-extrabold text-base">Sign Out</Text>
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
}
