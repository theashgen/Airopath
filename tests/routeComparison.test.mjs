import assert from "node:assert/strict";
import test from "node:test";
import {
  cigaretteEquivalent,
  pm25Concentration,
  rankRoutes,
} from "../lib/routeComparison.ts";

const trip = (avg_aqi, duration_min) => ({
  summary: { avg_aqi, duration_min },
});

test("equal AQI sorts by time without claiming a cleanest route", () => {
  const routes = rankRoutes([trip(161, 63), trip(161, 53), trip(161, 57)]);
  assert.deepEqual(
    routes.map((r) => r.summary.duration_min),
    [53, 57, 63],
  );
  assert.deepEqual(
    routes.map((r) => r.displayAqi),
    [161, 161, 161],
  );
  assert.deepEqual(
    routes.map((r) => r.name),
    ["Fastest Route", "Route 2", "Route 3"],
  );
});

test("demo scores are distinct, sorted and stable for a given result set", (t) => {
  const measured = rankRoutes([trip(161, 63), trip(161, 53), trip(161, 57)]);
  const random = t.mock.method(Math, "random", () => 0);
  random.mock.mockImplementationOnce(() => 0.999);
  const demo = rankRoutes(measured, true);
  assert.deepEqual(
    demo.map((r) => r.displayAqi),
    [164, 165, 171],
  );
  assert.deepEqual(
    demo.map((r) => r.summary.duration_min),
    [57, 63, 53],
  );
  assert.deepEqual(
    demo.map((r) => r.name),
    ["Cleanest Route", "Route 2", "Fastest Route"],
  );
  assert.deepEqual(
    demo.map((r) => r.recommended),
    [true, false, false],
  );
  assert.deepEqual(
    measured.map((r) => r.displayAqi),
    [161, 161, 161],
  );
  assert.deepEqual(
    demo.map((r) => r.summary.avg_aqi),
    [161, 161, 161],
  );
});

test("demo offsets apply to each route's own AQI and resolve collisions", (t) => {
  const random = t.mock.method(Math, "random", () => 0);
  random.mock.mockImplementationOnce(() => 0.125);
  const demo = rankRoutes(
    [trip(82.3, 22), trip(83.3, 23), trip(41.5, 24)],
    true,
  );
  assert.deepEqual(
    demo.map((r) => r.displayAqi),
    [44.5, 86.3, 87.3],
  );
});

test("PM2.5 conversion respects sub-index boundaries and missing readings", () => {
  assert.equal(pm25Concentration(0), 0);
  assert.equal(pm25Concentration(50), 12);
  assert.equal(pm25Concentration(51), 12.1);
  assert.equal(pm25Concentration(151), 55.5);
  assert.equal(pm25Concentration(500), 500.4);
  for (const value of [null, -1, NaN, 501])
    assert.equal(pm25Concentration(value), null);
});

test("cigarette estimate uses trip time and requires PM2.5 at every sample", () => {
  assert.equal(cigaretteEquivalent([22], 1440), 1);
  assert.equal(cigaretteEquivalent([11, 33], 60), 1 / 24);
  assert.equal(cigaretteEquivalent([0], 60), 0);
  assert.equal(cigaretteEquivalent([22, null], 60), null);
  assert.equal(cigaretteEquivalent([], 60), null);
});
