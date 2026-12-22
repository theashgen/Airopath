import Constants from "expo-constants";

export const GOOGLE_MAPS_API_KEY = Constants.expoConfig?.extra?.googleMapsKey ?? "";

export const SIMULATE_AQI = Constants.expoConfig?.extra?.simulateAqi === true;

// Route & AQI service keys
export const WAQI_TOKEN = Constants.expoConfig?.extra?.waqiToken ?? "";
export const ORS_KEY = Constants.expoConfig?.extra?.orsKey ?? "";

// Google OAuth — get these from console.cloud.google.com → APIs → Credentials
export const GOOGLE_WEB_CLIENT_ID = Constants.expoConfig?.extra?.googleWebClientId ?? "";
export const GOOGLE_IOS_CLIENT_ID = Constants.expoConfig?.extra?.googleIosClientId ?? "";
