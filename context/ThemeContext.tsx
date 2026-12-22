import AsyncStorage from "@react-native-async-storage/async-storage";
import { colorScheme, useColorScheme } from "nativewind";
import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { dark, light, type Theme } from "@/constants/theme";

interface Ctx { theme: Theme; isDark: boolean; toggle: () => void; }

const ThemeContext = createContext<Ctx>({ theme: dark, isDark: true, toggle: () => { } });

// App defaults to dark mode regardless of system preference.
colorScheme.set("dark");

export function ThemeProvider({ children }: { children: ReactNode }) {
  // NativeWind owns the actual color-scheme state so `dark:` className
  // variants stay in sync with the in-app toggle everywhere in the tree.
  const { colorScheme: scheme } = useColorScheme();
  const isDark = scheme !== "light";

  const changed = useRef(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem("@airopath/theme").then((value) => {
      if (active && !changed.current && (value === "dark" || value === "light")) {
        colorScheme.set(value);
      }
    }).catch(() => console.warn("Could not restore theme"));
    return () => { active = false; };
  }, []);

  function toggle() {
    changed.current = true;
    const next = isDark ? "light" : "dark";
    colorScheme.set(next);
    AsyncStorage.setItem("@airopath/theme", next).catch(() => console.warn("Could not save theme"));
  }

  return (
    <ThemeContext.Provider
      value={{ theme: isDark ? dark : light, isDark, toggle }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
