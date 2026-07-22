import { supabase, type Profile, type UserType } from "@/lib/supabase";
import { type Session } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

// Required so the in-app browser closes itself after OAuth redirect
WebBrowser.maybeCompleteAuthSession();

interface AuthCtx {
    session: Session | null;
    profile: Profile | null;
    loading: boolean;
    googleLoading: boolean;
    signIn: (email: string, password: string) => Promise<string | null>;
    signUp: (email: string, password: string) => Promise<string | null>;
    signInWithGoogle: () => Promise<void>;
    saveProfile: (userType: UserType) => Promise<string | null>;
    signOut: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>({
    session: null, profile: null, loading: true, googleLoading: false,
    signIn: async () => null,
    signUp: async () => null,
    signInWithGoogle: async () => { },
    saveProfile: async () => null,
    signOut: async () => { },
});

export function AuthProvider({ children }: { children: ReactNode }) {
    const [session, setSession] = useState<Session | null>(null);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);
    const [googleLoading, setGoogleLoading] = useState(false);

    const fetchProfile = async (userId: string) => {
        const { data } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", userId)
            .maybeSingle();
        setProfile(data ?? null);
    };

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            if (session) fetchProfile(session.user.id).finally(() => setLoading(false));
            else setLoading(false);
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
            if (session) {
                // Keep loading=true while profile is fetching to prevent
                // AuthGate from briefly flashing /login or /onboarding
                setLoading(true);
                fetchProfile(session.user.id).finally(() => setLoading(false));
            } else {
                setProfile(null);
                setLoading(false);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    const signIn = async (email: string, password: string): Promise<string | null> => {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        return error?.message ?? null;
    };

    const signUp = async (email: string, password: string): Promise<string | null> => {
        const { error } = await supabase.auth.signUp({ email, password });
        return error?.message ?? null;
    };

    /**
     * Google OAuth — opens an in-app browser.
     * redirectTo must be the APP scheme (samfront://) so Supabase redirects
     * back into the app after Google auth, letting openAuthSessionAsync intercept it.
     */
    const signInWithGoogle = async () => {
        const redirectUrl = Linking.createURL("/");

        const { data, error } = await supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
                redirectTo: redirectUrl,
                skipBrowserRedirect: true,
            },
        });

        if (error) throw error;

        const result = await WebBrowser.openAuthSessionAsync(
            data.url,
            redirectUrl
        );

        if (result.type === "success") {
            const hash = result.url.split("#")[1] ?? "";
            const params = new URLSearchParams(hash);

            const access_token = params.get("access_token");
            const refresh_token = params.get("refresh_token");

            if (access_token && refresh_token) {
                await supabase.auth.setSession({
                    access_token,
                    refresh_token,
                });
            }
        }
    };


    const saveProfile = async (userType: UserType): Promise<string | null> => {
        if (!session) return "Not authenticated";
        const { error } = await supabase.from("profiles").upsert({
            id: session.user.id,
            user_type: userType,
        });
        if (!error) await fetchProfile(session.user.id);
        return error?.message ?? null;
    };

    const signOut = async () => {
        await supabase.auth.signOut();
        setProfile(null);
    };

    return (
        <Ctx.Provider value={{ session, profile, loading, googleLoading, signIn, signUp, signInWithGoogle, saveProfile, signOut }}>
            {children}
        </Ctx.Provider>
    );
}

export const useAuth = () => useContext(Ctx);
