import { useRef } from "react";
import { View, Text, StyleSheet, Dimensions } from "react-native";
import MapView, { Polyline, Marker, Circle, MapPressEvent } from "react-native-maps";
import { ACCENT, ROUTE_STROKES, MAP_STYLE } from "../constants";

const { height } = Dimensions.get("window");

interface MapSectionProps {
  startPin: { latitude: number; longitude: number } | null;
  endPin:   { latitude: number; longitude: number } | null;
  routes:   any[];
  selectedRoute: string | null;
  onMapPress: (e: MapPressEvent) => void;
  mapRef: React.RefObject<MapView>;
}

export default function MapSection({
  startPin, endPin, routes, selectedRoute, onMapPress, mapRef
}: MapSectionProps) {
  const activeRoute = routes.find(r => r.name === selectedRoute);

  return (
    <View style={styles.wrap}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        customMapStyle={MAP_STYLE}
        onPress={onMapPress}
        initialRegion={{
          latitude:       28.6139,
          longitude:      77.2090,
          latitudeDelta:  0.15,
          longitudeDelta: 0.15,
        }}
      >
        {/* All route polylines */}
        {routes.map((route, i) => (
          <Polyline
            key={route.name}
            coordinates={route.map_data.coordinates.map(([lon, lat]: number[]) => ({
              latitude: lat, longitude: lon,
            }))}
            strokeColor={
              selectedRoute === route.name
                ? ROUTE_STROKES[i]
                : ROUTE_STROKES[i] + "25"
            }
            strokeWidth={selectedRoute === route.name ? 5 : 2}
            lineDashPattern={selectedRoute === route.name ? undefined : [8, 6]}
          />
        ))}

        {/* AQI heatmap circles for active route */}
        {activeRoute?.map_data.aqi_points.map((pt: any, i: number) => (
          <Circle
            key={i}
            center={{ latitude: pt.lat, longitude: pt.lon }}
            radius={400}
            fillColor={pt.aqi > 150 ? "rgba(255,59,48,0.12)" : "rgba(170,255,0,0.07)"}
            strokeColor={pt.aqi > 150 ? "rgba(255,59,48,0.35)" : "rgba(170,255,0,0.18)"}
            strokeWidth={1}
          />
        ))}

        {/* Start pin */}
        {startPin && (
          <Marker coordinate={startPin} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={[styles.pin, { backgroundColor: ACCENT }]}>
              <Text style={[styles.pinText, { color: "#000" }]}>A</Text>
            </View>
          </Marker>
        )}

        {/* End pin */}
        {endPin && (
          <Marker coordinate={endPin} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={[styles.pin, { backgroundColor: "#000", borderWidth: 2, borderColor: "#fff" }]}>
              <Text style={[styles.pinText, { color: "#fff" }]}>B</Text>
            </View>
          </Marker>
        )}
      </MapView>

      {/* Active route badge */}
      {activeRoute && (
        <View style={styles.badge}>
          <Text style={[styles.badgeName, { color: ACCENT }]}>{activeRoute.name}</Text>
          <View style={styles.badgeRow}>
            <Text style={styles.badgeStat}>AQI {activeRoute.summary.avg_aqi}</Text>
            <View style={styles.badgeDivider} />
            <Text style={styles.badgeStat}>🚬 {activeRoute.summary.cigarettes}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap:         { height: height * 0.32, position: "relative" },
  pin:          { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  pinText:      { fontWeight: "900", fontSize: 13 },
  badge:        { position: "absolute", top: 12, right: 12, backgroundColor: "rgba(0,0,0,0.92)", borderWidth: 1, borderColor: "#1c1c1c", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  badgeName:    { fontWeight: "900", fontSize: 12, letterSpacing: 1 },
  badgeRow:     { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 3 },
  badgeStat:    { color: "#555555", fontSize: 10 },
  badgeDivider: { width: 1, height: 10, backgroundColor: "#2a2a2a" },
});
