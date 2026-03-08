export const ACCENT  = "#AAFF00";
export const API_URL = "http://10.185.17.238:3000";
export const ROUTE_STROKES = [ACCENT, "#888888", "#555555"];

export const MAP_STYLE = [
  { elementType: "geometry",            stylers: [{ color: "#080808" }] },
  { elementType: "labels.text.fill",    stylers: [{ color: "#4a4a4a" }] },
  { elementType: "labels.text.stroke",  stylers: [{ color: "#080808" }] },
  { featureType: "road", elementType: "geometry",          stylers: [{ color: "#181818" }] },
  { featureType: "road.arterial", elementType: "geometry", stylers: [{ color: "#202020" }] },
  { featureType: "road.highway", elementType: "geometry",  stylers: [{ color: "#282828" }] },
  { featureType: "road", elementType: "labels.text.fill",  stylers: [{ color: "#3a3a3a" }] },
  { featureType: "water", elementType: "geometry",         stylers: [{ color: "#030303" }] },
  { featureType: "poi",   elementType: "geometry",         stylers: [{ color: "#0e0e0e" }] },
  { featureType: "transit", elementType: "geometry",       stylers: [{ color: "#121212" }] },
  { featureType: "administrative", elementType: "geometry.stroke", stylers: [{ color: "#1e1e1e" }] },
  { featureType: "landscape", elementType: "geometry",     stylers: [{ color: "#0b0b0b" }] },
];

export const getRiskStyle = (level: string) => {
  switch (level) {
    case "Good":      return { bg: ACCENT,    text: "#000000", label: "GOOD" };
    case "Moderate":  return { bg: "#2a2a2a", text: "#aaaaaa", label: "MODERATE" };
    case "Unhealthy": return { bg: "#2d0000", text: "#ff3b30", label: "UNHEALTHY" };
    default:          return { bg: "#2a2a2a", text: "#aaaaaa", label: level.toUpperCase() };
  }
};

export const getCigInfo = (cigs: number) => {
  if (cigs < 0.3) return { emoji: "🟢", label: "Low exposure",      color: ACCENT };
  if (cigs < 0.6) return { emoji: "🟡", label: "Moderate exposure", color: "#FFD60A" };
  return               { emoji: "🔴", label: "High exposure",      color: "#ff3b30" };
};
