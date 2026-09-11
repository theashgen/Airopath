import Constants from "expo-constants";

export const API_URL = Constants.expoConfig?.extra?.apiUrl ?? "http://localhost:3000";
export const GOOGLE_MAPS_API_KEY = Constants.expoConfig?.extra?.googleMapsKey ?? "";
export const SUPABASE_URL = Constants.expoConfig?.extra?.supabaseUrl ?? "";
export const SUPABASE_ANON = Constants.expoConfig?.extra?.supabaseAnon ?? "";

// Route & AQI service keys
export const WAQI_TOKEN = Constants.expoConfig?.extra?.waqiToken ?? "";
export const ORS_KEY = Constants.expoConfig?.extra?.orsKey ?? "";

// Google OAuth — get these from console.cloud.google.com → APIs → Credentials
export const GOOGLE_WEB_CLIENT_ID = Constants.expoConfig?.extra?.googleWebClientId ?? "";
export const GOOGLE_ANDROID_CLIENT_ID = Constants.expoConfig?.extra?.googleAndroidClientId ?? "";
