import assert from "node:assert/strict";
import test from "node:test";
import { dragPosition, shouldCollapse } from "../lib/sheetMotion.ts";

test("drawer tracks the finger between stops and resists overdrag at either end", () => {
  for (const value of [0, 12, 110, 200]) assert.equal(dragPosition(value, 200), value);
  const stretch = -dragPosition(-40, 200);
  assert.ok(stretch > 0 && stretch < 40);
  assert.ok(Math.abs(dragPosition(240, 200) - 200 - stretch) < 1e-10);
  assert.ok(-dragPosition(-80, 200) < stretch * 2);
  assert.ok(dragPosition(5000, 200) < 224);
});

test("a slow release snaps to the nearest end and a flick can change direction", () => {
  assert.equal(shouldCollapse(90, 200, 0), false);
  assert.equal(shouldCollapse(110, 200, 0), true);
  assert.equal(shouldCollapse(30, 200, 850), true);
  assert.equal(shouldCollapse(170, 200, -850), false);
  assert.equal(shouldCollapse(-10, 200, -100), false);
  assert.equal(shouldCollapse(210, 200, 100), true);
});
