import { SUPABASE_ANON, SUPABASE_URL } from "@/constants/env";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState } from "react-native";

export const supabase = SUPABASE_URL && SUPABASE_ANON ? createClient(SUPABASE_URL, SUPABASE_ANON, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        // We manage the OAuth redirect ourselves via expo-web-browser, so the
        // client should never try to read a session out of `window.location`.
        detectSessionInUrl: false,
    },
}) : null;

// Supabase best practice for React Native: token auto-refresh must be
// stopped while the app is backgrounded, otherwise it keeps firing network
// requests and can throw "Refresh Token Not Found" errors after a while.
// https://supabase.com/docs/guides/auth/quickstarts/react-native
if (supabase) AppState.addEventListener("change", (state) => {
    if (state === "active") {
        supabase.auth.startAutoRefresh();
    } else {
        supabase.auth.stopAutoRefresh();
    }
});

export type UserType = "cyclist" | "walker" | "aqi_avoider" | "casual";

export interface Profile {
    id: string;
    user_type: UserType;
    created_at: string;
}
