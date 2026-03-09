import { SUPABASE_ANON, SUPABASE_URL } from "@/constants/theme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});

export type UserType = "cyclist" | "walker" | "aqi_avoider" | "casual";

export interface Profile {
    id: string;
    user_type: UserType;
    created_at: string;
}
