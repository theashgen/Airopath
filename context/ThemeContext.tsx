import { colorScheme, useColorScheme } from "nativewind";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { dark, light, type Theme } from "@/constants/theme";

interface Ctx { theme: Theme; isDark: boolean; toggle: () => void; }

const ThemeContext = createContext<Ctx>({ theme: dark, isDark: true, toggle: () => { } });

// App defaults to dark mode regardless of system preference.
colorScheme.set("dark");

export function ThemeProvider({ children }: { children: ReactNode }) {
  // NativeWind owns the actual color-scheme state so `dark:` className
  // variants stay in sync with the in-app toggle everywhere in the tree.
  const { colorScheme: scheme, toggleColorScheme } = useColorScheme();
  const isDark = scheme !== "light";

  // Guarantee dark mode on first mount (NativeWind may otherwise pick up
  // the OS scheme before our `colorScheme.set("dark")` call above lands).
  useEffect(() => {
    if (scheme === undefined) colorScheme.set("dark");
  }, [scheme]);

  return (
    <ThemeContext.Provider
      value={{ theme: isDark ? dark : light, isDark, toggle: toggleColorScheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
