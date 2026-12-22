import { supabase, type Profile, type UserType } from "@/lib/supabase";
import { type Session } from "@supabase/supabase-js";
import { makeRedirectUri } from "expo-auth-session";
import * as QueryParams from "expo-auth-session/build/QueryParams";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

// Required so the in-app browser closes itself after the OAuth redirect
// fires (Android in particular needs this to dismiss the custom tab).
WebBrowser.maybeCompleteAuthSession();

interface AuthCtx {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  googleLoading: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string) => Promise<string | null>;
  signInWithGoogle: () => Promise<string | null>;
  saveProfile: (userType: UserType) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>({
  session: null,
  profile: null,
  loading: true,
  googleLoading: false,
  signIn: async () => null,
  signUp: async () => null,
  signInWithGoogle: async () => null,
  saveProfile: async () => null,
  signOut: async () => {},
});

// The redirect target Google/Supabase send the browser back to once auth
// completes. In Expo Go this resolves to an `exp://` proxy URL; in dev/prod
// builds it resolves to `<scheme>://`. This exact value must be added to
// Supabase Dashboard → Authentication → URL Configuration → Redirect URLs.
const redirectTo = makeRedirectUri();
const authUnavailable = "Sign-in is unavailable. This build is missing its Supabase configuration.";

/**
 * Extracts the session tokens Supabase appends to the redirect URL
 * (`#access_token=...&refresh_token=...`) and persists them as the active
 * session. Works whether the URL arrives via the in-app browser result or a
 * cold-start deep link.
 */
async function createSessionFromUrl(url: string) {
  if (!supabase) return null;
  const { params, errorCode } = QueryParams.getQueryParams(url);

  if (errorCode) throw new Error(errorCode);

  const { access_token, refresh_token } = params;
  if (!access_token || !refresh_token) return null;

  const { data, error } = await supabase.auth.setSession({
    access_token,
    refresh_token,
  });
  if (error) throw error;
  return data.session;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [googleLoading, setGoogleLoading] = useState(false);
  // Prevents the same deep-link URL from being processed twice (once from
  // the WebBrowser result, once from the Linking "url" event).
  const handledUrls = useRef(new Set<string>());

  const handleAuthDeepLink = async (url: string | null) => {
    if (!url || handledUrls.current.has(url)) return;
    if (!url.includes("access_token") && !url.includes("error")) return;
    handledUrls.current.add(url);
    try {
      await createSessionFromUrl(url);
    } catch (e) {
      console.warn("OAuth deep link error:", e);
    }
  };

  const fetchProfile = async (userId: string) => {
    if (!supabase) return;
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();
    setProfile(data ?? null);
  };

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session)
        fetchProfile(session.user.id).finally(() => setLoading(false));
      else setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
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

    // Handles the case where the OS opens the app directly via the OAuth
    // redirect link (e.g. the app was killed and relaunched by the browser).
    Linking.getInitialURL().then(handleAuthDeepLink);
    const linkSub = Linking.addEventListener("url", ({ url }) =>
      handleAuthDeepLink(url),
    );

    return () => {
      subscription.unsubscribe();
      linkSub.remove();
    };
  }, []);

  const signIn = async (
    email: string,
    password: string,
  ): Promise<string | null> => {
    if (!supabase) return authUnavailable;
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return error?.message ?? null;
  };

  const signUp = async (
    email: string,
    password: string,
  ): Promise<string | null> => {
    if (!supabase) return authUnavailable;
    const { error } = await supabase.auth.signUp({ email, password });
    return error?.message ?? null;
  };

  /**
   * Google OAuth via Supabase.
   *
   * Flow:
   *  1. Ask Supabase for the provider auth URL (`skipBrowserRedirect: true`
   *     so *we* control how it opens, instead of it navigating away).
   *  2. Open that URL in an in-app browser tab and wait for it to redirect
   *     back to our app's `redirectTo` deep link.
   *  3. Pull the access/refresh tokens Supabase appended to the redirect
   *     URL and store them as the active session.
   *
   * Requires, in the Supabase Dashboard:
   *  - Authentication → Providers → Google: enabled with client id/secret.
   *  - Authentication → URL Configuration → Redirect URLs: must include the
   *    value of `redirectTo` above (log it once to confirm in each env).
   */
  const signInWithGoogle = async (): Promise<string | null> => {
    if (!supabase) return authUnavailable;
    setGoogleLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      });
      if (error) throw error;
      if (!data?.url) throw new Error("Could not start Google sign-in.");

      const result = await WebBrowser.openAuthSessionAsync(
        data.url,
        redirectTo,
      );

      if (result.type === "success") {
        const newSession = await createSessionFromUrl(result.url);
        if (!newSession) return "Google sign-in did not return a session.";
        return null;
      }

      if (result.type === "cancel" || result.type === "dismiss") {
        // User closed the browser themselves — not an error to surface.
        return null;
      }

      return "Google sign-in could not be completed.";
    } catch (e) {
      return e instanceof Error ? e.message : "Google sign-in failed.";
    } finally {
      setGoogleLoading(false);
    }
  };

  const saveProfile = async (userType: UserType): Promise<string | null> => {
    if (!session) return "Not authenticated";
    if (!supabase) return authUnavailable;
    const { error } = await supabase.from("profiles").upsert({
      id: session.user.id,
      user_type: userType,
    });
    if (!error) await fetchProfile(session.user.id);
    return error?.message ?? null;
  };

  const signOut = async () => {
    await supabase?.auth.signOut();
    setProfile(null);
  };

  return (
    <Ctx.Provider
      value={{
        session,
        profile,
        loading,
        googleLoading,
        signIn,
        signUp,
        signInWithGoogle,
        saveProfile,
        signOut,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
