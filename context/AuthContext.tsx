import { GOOGLE_IOS_CLIENT_ID, GOOGLE_WEB_CLIENT_ID } from "@/constants/env";
import { readActivity, saveActivity, type UserType } from "@/lib/preferences";
import { GoogleSignin, type User } from "@react-native-google-signin/google-signin";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Alert, Platform } from "react-native";

type Account = Pick<User["user"], "id" | "email" | "name">;

interface AuthCtx {
  user: Account | null;
  activity: UserType | null;
  loading: boolean;
  googleLoading: boolean;
  signInWithGoogle: () => Promise<string | null>;
  saveProfile: (activity: UserType) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);
const configured = Platform.OS === "android" || (Platform.OS === "ios" && !!GOOGLE_IOS_CLIENT_ID);

if (configured) {
  GoogleSignin.configure({
    // Android only needs the Google profile. Supplying a Web ID requests a server ID token.
    webClientId: Platform.OS === "ios" ? GOOGLE_WEB_CLIENT_ID || undefined : undefined,
    iosClientId: GOOGLE_IOS_CLIENT_ID || undefined,
  });
}

async function loadAccount({ id, email, name }: Account) {
  return { user: { id, email, name }, activity: await readActivity(id) };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Awaited<ReturnType<typeof loadAccount>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [googleLoading, setGoogleLoading] = useState(false);
  const signingIn = useRef(false);

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        if (!configured || !GoogleSignin.hasPreviousSignIn()) return;
        const result = await GoogleSignin.signInSilently();
        if (result.type === "success") {
          const saved = await loadAccount(result.data.user);
          if (active) setAccount(saved);
        }
      } catch {
        // Leave the login screen available for an interactive retry.
      } finally {
        if (active) setLoading(false);
      }
    }
    restore();
    return () => { active = false; };
  }, []);

  async function signInWithGoogle() {
    if (signingIn.current) return null;
    if (!configured) return "Google Sign-In is unavailable in this build.";
    signingIn.current = true;
    setGoogleLoading(true);
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const result = await GoogleSignin.signIn();
      if (result.type === "success") setAccount(await loadAccount(result.data.user));
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : "Google sign-in failed. Please try again.";
    } finally {
      signingIn.current = false;
      setGoogleLoading(false);
    }
  }

  async function saveProfile(activity: UserType) {
    if (!account) return "Please sign in again.";
    try {
      await saveActivity(account.user.id, activity);
      setAccount({ ...account, activity });
      return null;
    } catch {
      return "Could not save your preference on this device. Please try again.";
    }
  }

  async function signOut() {
    try {
      await GoogleSignin.signOut();
      setAccount(null);
    } catch {
      Alert.alert("Could not sign out", "Please try again.");
    }
  }

  return (
    <Ctx.Provider value={{
      user: account?.user ?? null, activity: account?.activity ?? null,
      loading, googleLoading, signInWithGoogle, saveProfile, signOut,
    }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const auth = useContext(Ctx);
  if (!auth) throw new Error("AuthProvider is missing");
  return auth;
}
