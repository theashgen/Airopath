import { createContext, useContext, useState, type ReactNode } from "react";
import { dark, light, type Theme } from "../constants/theme";

interface Ctx { theme: Theme; isDark: boolean; toggle: () => void; }

const ThemeContext = createContext<Ctx>({ theme: dark, isDark: true, toggle: () => { } });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [isDark, setIsDark] = useState(true);
  const toggle = () => setIsDark(v => !v);
  return (
    <ThemeContext.Provider value={{ theme: isDark ? dark : light, isDark, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
