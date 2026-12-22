import type { LatLon } from "@/components/map/LocationSearch";
import { WAQI_TOKEN, ORS_KEY, SIMULATE_AQI } from "@/constants/env";

import { cigaretteEquivalent, pm25Concentration, rankRoutes } from "./routeComparison";

export type TravelMode = 'cycling' | 'walking';

// ─── AQI Cache (~1km grid) ────────────────────────────────────────────────────
type Reading = { aqi: number; pm25: number | null };
const aqiCache = new Map<string, { reading: Reading; expires: number }>();

function readIndex(value: unknown) {
    if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return null;
    const index = Number(value);
    return Number.isFinite(index) && index >= 0 ? index : null;
}

async function getReading(lat: number, lon: number, signal?: AbortSignal): Promise<Reading | null> {
    const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
    const cached = aqiCache.get(key);
    if (cached && cached.expires > Date.now()) return cached.reading;

    try {
        const res = await fetch(`https://api.waqi.info/feed/geo:${lat};${lon}/?token=${WAQI_TOKEN}`, { signal });
        const { data } = await res.json();
        const aqi = readIndex(data?.aqi);
        if (aqi === null) return null;
        const reading = { aqi, pm25: pm25Concentration(readIndex(data?.iaqi?.pm25?.v)) };
        aqiCache.set(key, { reading, expires: Date.now() + 10 * 60_000 });
        return reading;
    } catch {
        return null;
    }
}

// ─── Haversine distance between two coords (km) ───────────────────────────────
const haversine = (lon1: number, lat1: number, lon2: number, lat2: number): number => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1 * Math.PI / 180) *
        Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// ─── Sample every ~3km along route ───────────────────────────────────────────
const sampleEveryNKm = (coords: number[][], intervalKm: number = 3): number[][] => {
    if (coords.length === 0) return [];

    const sampled: number[][] = [coords[0]]; // always include start
    let distSinceLastSample = 0;

    for (let i = 1; i < coords.length; i++) {
        const [lon1, lat1] = coords[i - 1];
        const [lon2, lat2] = coords[i];
        distSinceLastSample += haversine(lon1, lat1, lon2, lat2);

        if (distSinceLastSample >= intervalKm) {
            sampled.push(coords[i]);
            distSinceLastSample = 0;
        }
    }

    const last = coords[coords.length - 1];
    if (sampled[sampled.length - 1] !== last) {
        sampled.push(last);
    }

    return sampled;
};

// ─── Generate via points ──────────────────────────────────────────────────────
const generateViaPoints = (start: number[], end: number[]) => {
    const dLon = end[0] - start[0];
    const dLat = end[1] - start[1];
    return [
        null,
        [start[0] + dLon * 0.5, start[1] + dLat * 0.3],
        [start[0] + dLon * 0.5, start[1] + dLat * 0.7],
    ];
};

// ─── Fetch route from ORS ────────────────────────────────────────────────────
const fetchRoute = async (coordinates: number[][], name: string, mode: TravelMode = 'cycling', signal?: AbortSignal) => {
    const orsProfile = mode === 'cycling' ? 'cycling-regular' : 'foot-walking';
    try {
        const res = await fetch(`https://api.heigit.org/openrouteservice/v2/directions/${orsProfile}/geojson`, {
            method: "POST",
            signal,
            headers: {
                "Authorization": ORS_KEY,
                "Content-Type": "application/json",
                "Accept": "application/json, application/geo+json"
            },
            body: JSON.stringify({ coordinates })
        });
        const parsed = await res.json();
        if (!res.ok) throw new Error(parsed.error?.message || "ORS Error");

        const feature = parsed.features[0];
        const { distance, duration }: {distance: number; duration: number} = feature.properties.summary;
        console.log(`✅ ${name}: ${feature.geometry.coordinates.length} road coords, ${(distance / 1000).toFixed(1)}km`);
        return { name, distance, duration, coordinates: feature.geometry.coordinates as number[][], bbox: feature.bbox };
    } catch (err: any) {
        if (signal?.aborted) return null;
        console.error(`❌ ${name} failed:`, err.message);
        return null;
    }
};

// ─── Score route with AQI ────────────────────────────────────────────────────
type Route = NonNullable<Awaited<ReturnType<typeof fetchRoute>>>;

const scoreRoute = async (route: Route, mode: TravelMode = 'cycling', signal?: AbortSignal) => {
    const coords = route.coordinates;

    const sampled = sampleEveryNKm(coords, 3);
    console.log(`   📍 ${route.name}: ${sampled.length} samples every 3km (route is ${(route.distance / 1000).toFixed(1)}km)`);

    const readings = await Promise.all(
        sampled.map(([lon, lat]) => getReading(lat, lon, signal))
    );
    const aqiPoints = readings.flatMap((reading, i) => {
        const [lon, lat] = sampled[i];
        return reading ? [{ lat, lon, aqi: reading.aqi }] : [];
    });
    if (!aqiPoints.length) return null;

    const avgAQI = aqiPoints.reduce((sum, point) => sum + point.aqi, 0) / aqiPoints.length;
    const durationMin = route.duration / 60;
    const cigarettes = cigaretteEquivalent(readings.map(r => r?.pm25 ?? null), durationMin);

    return {
        name: route.name,
        mode,
        summary: {
            distance_km: Number((route.distance / 1000).toFixed(2)),
            duration_min: Number(durationMin.toFixed(1)),
            avg_aqi: Number(avgAQI.toFixed(1)),
            cigarettes,
            sample_count: aqiPoints.length,
        },
        map_data: {
            coordinates: coords,
            bbox: route.bbox,
            aqi_points: aqiPoints,
        }
    };
};

// ─── Main Analyze Function ────────────────────────────────────────────────────

export const analyzeRoutes = async (start: LatLon, end: LatLon, onProgress?: (msg: string) => void, mode: TravelMode = 'cycling', signal?: AbortSignal) => {
    const startArr = [start.longitude, start.latitude];
    const endArr = [end.longitude, end.latitude];

    const t = Date.now();
    console.log("\n📍 Request:", startArr, "→", endArr, "| Mode:", mode);

    onProgress?.("Finding routes…");
    const viaPoints = generateViaPoints(startArr, endArr);

    const routeRequests = viaPoints.map((via, i) => {
        const name = `Route ${String.fromCharCode(65 + i)}`;
        const coords = via ? [startArr, via, endArr] : [startArr, endArr];
        return fetchRoute(coords, name, mode, signal);
    });

    const routes = (await Promise.all(routeRequests)).filter(r => r !== null);

    if (signal?.aborted) return [];
    onProgress?.("Checking air quality…");
    const scored = await Promise.all(routes.map(r => scoreRoute(r, mode, signal)));
    if (signal?.aborted) return [];
    const valid = scored.filter(r => r !== null);

    if (valid.length === 0) {
        throw new Error("Route or air quality data is unavailable. Try again or move a pin.");
    }

    console.log(`Done in ${Date.now() - t}ms — ${valid.length} routes`);
    return rankRoutes(valid, SIMULATE_AQI);
};

export type TripRoute = Awaited<ReturnType<typeof analyzeRoutes>>[number];
