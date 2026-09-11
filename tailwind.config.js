/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        accent: "#AAFF00",
        // Stark monochromatic theme — mirrors constants/theme.ts.
        // Light mode is the default; `dark:` variants apply in dark mode.
        bg: { DEFAULT: "#ffffff", dark: "#000000" },
        surface: { DEFAULT: "#ffffff", dark: "#0a0a0a" },
        surface2: { DEFAULT: "#f9f9f9", dark: "#111111" },
        border: { DEFAULT: "#e5e5e5", dark: "#2a2a2a" },
        border2: { DEFAULT: "#cccccc", dark: "#444444" },
        ink: { DEFAULT: "#000000", dark: "#ffffff" },
        inkSub: { DEFAULT: "#888888", dark: "#999999" },
        inkMuted: { DEFAULT: "#aaaaaa", dark: "#666666" },
        sheetBg: { DEFAULT: "#000000", dark: "#ffffff" },
        sheetText: { DEFAULT: "#ffffff", dark: "#000000" },
        sheetTextSub: { DEFAULT: "#aaaaaa", dark: "#666666" },
        sheetBorder: { DEFAULT: "#333333", dark: "#dedede" },
        danger: "#FF3B30",
        good: "#34C759",
        moderate: "#FF9500",
      },
    },
  },
  plugins: [],
};
