// Source path: src/test/uruk-world.test.ts

import { describe, expect, it } from "vitest";
import {
  BRIDGE_Y,
  CITY_D,
  EXPLORE_R,
  OASIS_R,
  PALACE,
  RIVER_BRIDGES,
  RIVER_RING,
  WALL_R,
  cityFloor,
  exploreFloor,
  onRiverBridge,
  riverDist,
  toWorld,
} from "../game/urukWorld";

describe("Uruk exploration world", () => {
  it("keeps the larger city farther from the arena and within the expanded world", () => {
    expect(CITY_D).toBeGreaterThan(OASIS_R + 300);
    expect(WALL_R).toBeGreaterThan(170);
    expect(CITY_D + RIVER_RING).toBeLessThan(EXPLORE_R);
  });

  it("places the throne hall above the three-tier ziggurat", () => {
    expect(PALACE.floorY).toBeGreaterThan(40);
    expect(cityFloor(0, 0)).toBeGreaterThanOrEqual(PALACE.floorY);
  });

  it("has traversable bridges at the river ring while water remains blocked elsewhere", () => {
    expect(RIVER_BRIDGES.length).toBeGreaterThanOrEqual(3);
    const [bx, bz] = toWorld(RIVER_RING, 0);
    expect(onRiverBridge(bx, bz)).toBe(true);
    expect(riverDist(bx, bz)).toBeLessThan(2);
    expect(exploreFloor(bx, bz)).toBeCloseTo(BRIDGE_Y, 1);
    const [wx, wz] = toWorld(RIVER_RING, RIVER_BRIDGES[0]!.w + 10);
    expect(onRiverBridge(wx, wz)).toBe(false);
    expect(exploreFloor(wx, wz)).toBeGreaterThan(1e3);
  });
});