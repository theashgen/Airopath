import Constants from "expo-constants";

export const API_URL = "http://REDACTED_LOCAL_IP:3000";
export const GOOGLE_MAPS_API_KEY = Constants.expoConfig?.extra?.googleMapsKey ?? "REDACTED_GOOGLE_MAPS_KEY";
export const SUPABASE_URL = Constants.expoConfig?.extra?.supabaseUrl ?? "REDACTED_SUPABASE_URL";
export const SUPABASE_ANON = Constants.expoConfig?.extra?.supabaseAnon ?? "REDACTED_SUPABASE_ANON";

// Route & AQI service keys
export const WAQI_TOKEN = Constants.expoConfig?.extra?.waqiToken ?? 'REDACTED_WAQI_TOKEN';
export const ORS_KEY = Constants.expoConfig?.extra?.orsKey ?? 'REDACTED_ORS_KEY';

// Google OAuth — get these from console.cloud.google.com → APIs → Credentials
export const GOOGLE_WEB_CLIENT_ID = "YOUR_WEB_CLIENT_ID.apps.googleusercontent.com";
export const GOOGLE_ANDROID_CLIENT_ID = "YOUR_ANDROID_CLIENT_ID.apps.googleusercontent.com";

export const ACCENT = "#AAFF00";

export const ROUTE_COLORS = ["#AAFF00", "#4A90E2", "#FF9500"];

export const RISK = {
  Good: { color: "#34C759", label: "Good" },
  Moderate: { color: "#FF9500", label: "Moderate" },
  Unhealthy: { color: "#FF3B30", label: "Unhealthy" },
} as const;

export type RiskLevel = keyof typeof RISK;

// ── Stark Monochromatic Theme (Light) ─────────────────────────────────────────
export const starkLight = {
  bg: "#ffffff",
  surface: "#ffffff",
  surface2: "#f9f9f9",
  border: "#e5e5e5",
  border2: "#cccccc",
  text: "#000000",
  textSub: "#888888",
  textMuted: "#aaaaaa",
  accent: "#000000",
  btnText: "#ffffff",
  chipBorder: "#e5e5e5",
  badgeBg: "rgba(0,0,0,0.9)",
  hintBg: "#f9f9f9",
  hintBorder: "#e5e5e5",
  hintText: "#000000",
  sheetBg: "#000000", // Inverse
  sheetText: "#ffffff",
  sheetTextSub: "#aaaaaa",
  sheetBorder: "#333333",
  mapStyle: [
    { elementType: "geometry", stylers: [{ color: "#f5f5f5" }] },
    { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
    { elementType: "labels.text.fill", stylers: [{ color: "#9e9e9e" }] },
    { elementType: "labels.text.stroke", stylers: [{ color: "#f5f5f5" }] },
    { featureType: "administrative", elementType: "geometry", stylers: [{ visibility: "off" }] },
    { featureType: "administrative.country", elementType: "labels.text.fill", stylers: [{ color: "#9e9e9e" }] },
    { featureType: "administrative.land_parcel", stylers: [{ visibility: "off" }] },
    { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#bdbdbd" }] },
    { featureType: "poi", stylers: [{ visibility: "off" }] },
    { featureType: "road", elementType: "geometry.fill", stylers: [{ color: "#ffffff" }] },
    { featureType: "road", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
    { featureType: "road", elementType: "labels.text", stylers: [{ visibility: "off" }] },
    { featureType: "road.arterial", elementType: "geometry", stylers: [{ color: "#fbfbfb" }] },
    { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#dadada" }] },
    { featureType: "road.highway.controlled_access", elementType: "geometry", stylers: [{ color: "#e3e3e3" }] },
    { featureType: "road.local", elementType: "labels.text.fill", stylers: [{ color: "#bdbdbd" }] },
    { featureType: "transit", stylers: [{ visibility: "off" }] },
    { featureType: "water", elementType: "geometry", stylers: [{ color: "#e0e0e0" }] },
    { featureType: "water", elementType: "labels.text", stylers: [{ visibility: "off" }] },
  ],
};

// ── Stark Monochromatic Theme (Dark) ──────────────────────────────────────────
export const starkDark = {
  bg: "#000000",
  surface: "#0a0a0a",
  surface2: "#111111",
  border: "#2a2a2a",
  border2: "#444444",
  text: "#ffffff",
  textSub: "#999999",
  textMuted: "#666666",
  accent: "#ffffff",
  btnText: "#000000",
  chipBorder: "#2a2a2a",
  badgeBg: "rgba(255,255,255,0.9)",
  hintBg: "#111111",
  hintBorder: "#2a2a2a",
  hintText: "#ffffff",
  sheetBg: "#ffffff", // Inverse
  sheetText: "#000000",
  sheetTextSub: "#666666",
  sheetBorder: "#dedede",
  mapStyle: [
    { elementType: "geometry", stylers: [{ color: "#121212" }] },
    { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
    { elementType: "labels.text.fill", stylers: [{ color: "#757575" }] },
    { elementType: "labels.text.stroke", stylers: [{ color: "#212121" }] },
    { featureType: "administrative", elementType: "geometry", stylers: [{ color: "#757575" }, { visibility: "off" }] },
    { featureType: "administrative.country", elementType: "labels.text.fill", stylers: [{ color: "#9e9e9e" }] },
    { featureType: "administrative.land_parcel", stylers: [{ visibility: "off" }] },
    { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#bdbdbd" }] },
    { featureType: "poi", stylers: [{ visibility: "off" }] },
    { featureType: "road", elementType: "geometry.fill", stylers: [{ color: "#2c2c2c" }] },
    { featureType: "road", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
    { featureType: "road", elementType: "labels.text", stylers: [{ visibility: "off" }] },
    { featureType: "road.arterial", elementType: "geometry", stylers: [{ color: "#373737" }] },
    { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#3c3c3c" }] },
    { featureType: "road.highway.controlled_access", elementType: "geometry", stylers: [{ color: "#4e4e4e" }] },
    { featureType: "road.local", elementType: "labels.text.fill", stylers: [{ color: "#616161" }] },
    { featureType: "transit", stylers: [{ visibility: "off" }] },
    { featureType: "water", elementType: "geometry", stylers: [{ color: "#000000" }] },
    { featureType: "water", elementType: "labels.text", stylers: [{ visibility: "off" }] },
  ],
};

export const dark = starkDark;
export const light = starkLight;

export type Theme = typeof dark;

// Expo template compatibility – used by boilerplate ui components
export const Colors = {
  light: {
    text: light.text,
    background: light.bg,
    tint: light.accent,
    icon: light.textSub,
    tabIconDefault: light.textMuted,
    tabIconSelected: light.accent,
  },
  dark: {
    text: dark.text,
    background: dark.bg,
    tint: dark.accent,
    icon: dark.textSub,
    tabIconDefault: dark.textMuted,
    tabIconSelected: dark.accent,
  },
};
