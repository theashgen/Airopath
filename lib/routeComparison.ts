// WAQI publishes pollutant sub-indices on the US EPA 2016 scale.
// https://aqicn.org/calculator/ • EPA-454/B-16-002, table 6
const pm25Bands = [
  [0, 50, 0, 12],
  [51, 100, 12.1, 35.4],
  [101, 150, 35.5, 55.4],
  [151, 200, 55.5, 150.4],
  [201, 300, 150.5, 250.4],
  [301, 400, 250.5, 350.4],
  [401, 500, 350.5, 500.4],
] as const;

export function pm25Concentration(index: number | null) {
  if (index === null || index < 0 || index > 500) return null;
  const value = Math.round(index);
  const band = pm25Bands.find(([low, high]) => value >= low && value <= high);
  if (!band) return null;
  const [low, high, min, max] = band;
  return min + ((value - low) / (high - low)) * (max - min);
}

// Rough time-scaled comparison only. Never use the overall or simulated AQI here.
// https://berkeleyearth.org/air-pollution-and-cigarette-equivalence/
export function cigaretteEquivalent(samples: (number | null)[], minutes: number) {
  if (!samples.length) return null;
  let total = 0;
  for (const sample of samples) {
    if (sample === null) return null;
    total += sample;
  }
  const mean = total / samples.length;
  return (mean / 22) * (minutes / 1440);
}

type Scored = { summary: { avg_aqi: number; duration_min: number } };

export function rankRoutes<T extends Scored>(routes: T[], simulate = false) {
  const used = new Set<number>();
  const ranked = routes.map((route) => {
    const measured = route.summary.avg_aqi;
    let displayAqi = measured;
    if (simulate) {
      // At most three routes. Sample without replacement even for identical readings.
      const scores = Array.from({ length: 8 }, (_, i) => Number((measured + 3 + i).toFixed(1))).filter(
        (score) => !used.has(score),
      );
      displayAqi = scores[Math.floor(Math.random() * scores.length)];
      used.add(displayAqi);
    }
    return { ...route, displayAqi };
  });
  ranked.sort((a, b) => a.displayAqi - b.displayAqi || a.summary.duration_min - b.summary.duration_min);

  const fastest = Math.min(...ranked.map((r) => r.summary.duration_min));
  const uniqueFastest = ranked.filter((r) => r.summary.duration_min === fastest).length === 1;
  return ranked.map((route, index) => {
    let name = "Route " + (index + 1);
    if (ranked.length === 1) name = "Only route";
    else if (index === 0 && route.displayAqi < ranked[1].displayAqi) name = "Cleanest Route";
    else if (uniqueFastest && route.summary.duration_min === fastest) name = "Fastest Route";
    return { ...route, name, recommended: index === 0 };
  });
}
