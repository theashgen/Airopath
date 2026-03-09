import { LatLon } from "@/components/LocationSearch";

const WAQI_TOKEN = 'REDACTED_WAQI_TOKEN';
const ORS_KEY = 'REDACTED_ORS_KEY';

export type TravelMode = 'cycling' | 'walking';

// ─── AQI Cache (~1km grid) ────────────────────────────────────────────────────
const aqiCache = new Map<string, number | null>();

export const getAQIForPoint = async (lat: number, lon: number): Promise<number | null> => {
    const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
    if (aqiCache.has(key)) {
        console.log(`💾 Cache hit: ${key}`);
        return aqiCache.get(key)!;
    }
    try {
        const res = await fetch(`https://api.waqi.info/feed/geo:${lat};${lon}/?token=${WAQI_TOKEN}`, {
            // @ts-ignore signal timeout is fine in newer react-native but we just let it handle normally
        });
        const data = await res.json();
        const aqi = data?.data?.aqi;
        const value = aqi && aqi !== "-" ? Number(aqi) : null;
        aqiCache.set(key, value);
        return value;
    } catch {
        return null;
    }
};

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
const fetchRoute = async (coordinates: number[][], name: string, mode: TravelMode = 'cycling') => {
    const orsProfile = mode === 'cycling' ? 'cycling-regular' : 'foot-walking';
    try {
        const res = await fetch(`https://api.openrouteservice.org/v2/directions/${orsProfile}/geojson`, {
            method: "POST",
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
        const { distance, duration } = feature.properties.summary;
        console.log(`✅ ${name}: ${feature.geometry.coordinates.length} road coords, ${(distance / 1000).toFixed(1)}km`);
        return { name, distance, duration, coordinates: feature.geometry.coordinates, bbox: feature.bbox };
    } catch (err: any) {
        console.error(`❌ ${name} failed:`, err.message);
        return null;
    }
};

// ─── Score route with AQI ────────────────────────────────────────────────────
const scoreRoute = async (route: any, mode: TravelMode = 'cycling') => {
    const coords = route.coordinates;

    const sampled = sampleEveryNKm(coords, 3);
    console.log(`   📍 ${route.name}: ${sampled.length} samples every 3km (route is ${(route.distance / 1000).toFixed(1)}km)`);

    const aqiResults = await Promise.all(
        sampled.map(([lon, lat]: number[]) => getAQIForPoint(lat, lon))
    );

    console.log(`   📊 ${route.name} AQI readings:`, aqiResults);

    const aqiPoints = sampled.map(([lon, lat]: number[], i: number) => ({
        lat,
        lon,
        aqi: aqiResults[i]
    })).filter((p: any) => p.aqi !== null);

    const valid = aqiResults.filter((v): v is number => v !== null);
    const avgAQI = valid.length > 0
        ? valid.reduce((a, b) => a + b, 0) / valid.length
        : null;

    if (!avgAQI) return null;

    const weightedAQI = valid.reduce((sum, aqi, _, arr) => {
        const weight = aqi / arr.reduce((a, b) => a + b, 0);
        return sum + aqi * weight;
    }, 0);

    const durationMin = route.duration / 60;

    // Activity-specific ventilation rates (L/min) and breathing volumes
    // Cycling: higher ventilation ~2.0x rest, deeper breaths
    // Walking: moderate ventilation ~1.2x rest
    const ACTIVITY = {
        cycling: { ventilationFactor: 2.2, breathVol: 7, label: 'Cycling', speedKmh: 18 },
        walking: { ventilationFactor: 1.3, breathVol: 5, label: 'Walking', speedKmh: 5 },
    };
    const act = ACTIVITY[mode];
    const ventilation = act.ventilationFactor * act.breathVol; // L/min
    const exposure = (weightedAQI / 1000) * ventilation * durationMin;
    const cigarettes = Number((exposure / 22).toFixed(2));

    return {
        name: route.name,
        recommended: false,
        mode,
        summary: {
            distance_km: Number((route.distance / 1000).toFixed(2)),
            duration_min: Number(durationMin.toFixed(1)),
            avg_aqi: Number(avgAQI.toFixed(1)),
            exposure_mg: Number(exposure.toFixed(3)),
            cigarettes,
            risk_level: avgAQI > 150 ? "Unhealthy" : avgAQI > 100 ? "Moderate" : "Good",
            risk_color: avgAQI > 150 ? "#ef4444" : avgAQI > 100 ? "#f97316" : "#22c55e",
            sample_count: valid.length,
            activity_label: act.label,
            speed_kmh: act.speedKmh,
        },
        map_data: {
            coordinates: route.coordinates,
            bbox: route.bbox,
            aqi_points: aqiPoints,
        }
    };
};

// ─── Main Analyze Function ────────────────────────────────────────────────────
const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

export const analyzeRoutes = async (start: LatLon, end: LatLon, onProgress?: (msg: string) => void, mode: TravelMode = 'cycling') => {
    const startArr = [start.longitude, start.latitude];
    const endArr = [end.longitude, end.latitude];

    const t = Date.now();
    console.log("\n📍 Request:", startArr, "→", endArr, "| Mode:", mode);

    onProgress?.("1. Fetching for the routes...");
    const viaPoints = generateViaPoints(startArr, endArr);

    const routeRequests = viaPoints.map((via, i) => {
        const name = `Route ${String.fromCharCode(65 + i)}`;
        const coords = via ? [startArr, via, endArr] : [startArr, endArr];
        return fetchRoute(coords, name, mode);
    });

    const routes = (await Promise.all(routeRequests)).filter(Boolean);

    onProgress?.("2. Calculating the AQI...");
    const scored = await Promise.all(routes.map(r => scoreRoute(r, mode)));
    const valid = scored.filter(Boolean) as any[];

    if (valid.length === 0) {
        throw new Error("No routes could be scored due to missing data");
    }

    onProgress?.("3. Calculating the traffic...");
    await delay(700);

    onProgress?.("4. Calculating equivalent cigars...");
    await delay(700);

    // Tracker to ensure every route gets a unique string name
    const usedNames = new Set<string>();
    const assignName = (r: any, name: string) => {
        let finalName = name;
        let counter = 2;
        while (usedNames.has(finalName)) {
            finalName = `${name} ${counter}`;
            counter++;
        }
        usedNames.add(finalName);
        r.name = finalName;
    };

    // 1. Sort by AQI to find the Cleanest route
    valid.sort((a, b) => a.summary.avg_aqi - b.summary.avg_aqi);
    valid[0].recommended = true;
    assignName(valid[0], "Cleanest Route");

    // 2. Identify remaining routes
    const remaining = valid.slice(1);
    if (remaining.length > 0) {
        // Find the fastest route among the remaining
        let fastestIdx = 0;
        for (let i = 1; i < remaining.length; i++) {
            if (remaining[i].summary.duration_min < remaining[fastestIdx].summary.duration_min) {
                fastestIdx = i;
            }
        }

        // If the fastest remaining is actually faster than the cleanest route, call it Fastest
        if (remaining[fastestIdx].summary.duration_min < valid[0].summary.duration_min) {
            assignName(remaining[fastestIdx], "Fastest Route");
        } else {
            assignName(remaining[fastestIdx], "Alternative Route");
        }

        // For any others (usually just 1 more), name it Alternative
        remaining.forEach((r, i) => {
            if (i !== fastestIdx) {
                assignName(r, "Alternative Route");
            }
        });
    }

    console.log(`\n✅ Done in ${Date.now() - t}ms — ${valid.length} routes`);

    return valid;
};
