// Source path: src/test/uruk-world.test.ts

import { describe, expect, it } from "vitest";
import {
  BLOCK,
  BRIDGE_Y,
  CITY_D,
  CY,
  EXPLORE_R,
  MOAT,
  MOAT_BRIDGES,
  OASIS_R,
  PALACE,
  POOLS,
  RIVER_BRIDGES,
  RIVER_RING,
  WALL_R,
  ZIG,
  cityFloor,
  cityWater,
  exploreFloor,
  exploreStep,
  onRiverBridge,
  BRIDGE_DECK_HALF,
  BRIDGE_RAMP,
  bridgeRampGround,
  SIDE_STAIRS,
  riverDist,
  ringR,
  toLocal,
  toWorld,
  urukLayout,
  urukRoutes,
} from "../game/urukWorld";

describe("Uruk exploration world HD v2", () => {
  it("keeps the larger circular city within the expanded exploration bounds", () => {
    expect(CITY_D).toBeGreaterThan(OASIS_R + 300);
    expect(WALL_R).toBe(230);
    expect(CITY_D + RIVER_RING).toBeLessThan(EXPLORE_R);
  });

  it("places the throne hall above the three-tier ziggurat facing the front door", () => {
    expect(PALACE.floorY).toBeGreaterThanOrEqual(CY + 40);
    expect(cityFloor(0, 0)).toBeGreaterThanOrEqual(PALACE.floorY);
    // Pintu istana berada di sisi depan (+f), bukan di sisi samping
    const doorF = PALACE.f1;
    const doorMidY = cityFloor(doorF, 0);
    expect(doorMidY).toBeLessThan(BLOCK);
    expect(doorMidY).toBeCloseTo(PALACE.floorY, 1);
    // Dinding di samping pintu menghalangi
    expect(cityFloor(doorF, PALACE.door + 2)).toBeGreaterThanOrEqual(BLOCK);
    // Singgasana Gilgamesh menghadap ke depan (+f)
    expect(PALACE.throne.f).toBeLessThan(0);
    expect(PALACE.throne.s).toBe(0);
  });

  it("has traversable bridges across the river while river water blocks walking", () => {
    expect(RIVER_BRIDGES.length).toBe(5);
    const r0 = ringR(RIVER_BRIDGES[0]!.a);
    const [bx, bz] = toWorld(r0, 0);
    expect(onRiverBridge(bx, bz)).toBe(true);
    expect(riverDist(bx, bz)).toBeLessThan(2);
    expect(exploreFloor(bx, bz)).toBeCloseTo(BRIDGE_Y, 1);
    // Air di luar jembatan memblokir
    const [wx, wz] = toWorld(r0, RIVER_BRIDGES[0]!.w + 10);
    expect(onRiverBridge(wx, wz)).toBe(false);
    expect(exploreFloor(wx, wz)).toBeGreaterThanOrEqual(BLOCK);
  });

  it("REVISI v22: bridge ends & ramps are walkable at the drawn height (no sinking)", () => {
    const b = RIVER_BRIDGES[0]!, rc = ringR(b.a);
    for (const sign of [-1, 1]) {
      const [ex, ez] = toWorld(rc + sign * (BRIDGE_DECK_HALF - 0.3), 0);
      expect(exploreFloor(ex, ez)).toBeCloseTo(BRIDGE_Y, 2);
      const [mx, mz] = toWorld(rc + sign * (BRIDGE_DECK_HALF + BRIDGE_RAMP / 2), 0);
      const mid = exploreFloor(mx, mz);
      expect(mid).toBeLessThan(BRIDGE_Y);
      expect(mid).toBeGreaterThan(bridgeRampGround(0, sign) - 1e-6);
    }
  });

  it("REVISI v22: side-stair landings reach the grand stair (no 20 m pit between)", () => {
    for (const st of SIDE_STAIRS) {
      const f = (st.f0 + st.f1) / 2, s = (ZIG.stair.w + st.s1) / 2;
      expect(cityFloor(f, s)).toBeCloseTo(CY + st.top, 3);
    }
  });

  it("has moat water surrounding the palace with traversable moat bridges", () => {
    const midM = (MOAT.i + MOAT.o) / 2;
    // Parit di sudut (tanpa jembatan) adalah air yang memblokir
    expect(cityWater(midM, midM)).toBe(true);
    expect(cityFloor(midM, midM)).toBeGreaterThanOrEqual(BLOCK);
    // Tiga jembatan parit di kiri, kanan, belakang
    for (const a of MOAT_BRIDGES) {
      const f = Math.cos(a) * midM, s = Math.sin(a) * midM;
      expect(cityWater(f, s)).toBe(false);
      expect(cityFloor(f, s)).toBeLessThan(BLOCK);
    }
  });

  it("has front mirror pools that block walking", () => {
    const p = POOLS[0]!;
    const mf = (p.f0 + p.f1) / 2, ms = (p.s0 + p.s1) / 2;
    expect(cityWater(mf, ms)).toBe(true);
    expect(cityFloor(mf, ms)).toBeGreaterThanOrEqual(BLOCK);
  });

  it("smoothly steps and slides with exploreStep avoiding stuck situations", () => {
    // Berjalan di pelataran depan yang datar
    const [ox, oz] = toWorld(120, 0);
    const [nx, nz] = toWorld(121, 0);
    const y = exploreFloor(ox, oz);
    const [rx, rz] = exploreStep(ox, oz, nx, nz, y);
    expect(rx).toBeCloseTo(nx, 2);
    expect(rz).toBeCloseTo(nz, 2);

    // Berjalan menabrak tembok luar: pemain tergelincir atau berhenti, tidak melayang/tenggelam
    const [wx, wz] = toWorld(WALL_R, 25); // di dinding
    const [slidex, slidez] = exploreStep(ox, oz, wx, wz, y);
    expect(exploreFloor(slidex, slidez)).toBeLessThan(BLOCK);
  });

  it("generates rich city layout with houses, parcels, and patrol routes", () => {
    const ly = urukLayout();
    expect(ly.houses.length).toBeGreaterThan(100);
    expect(ly.parcels.length).toBeGreaterThan(50);
    expect(ly.boxes.length).toBeGreaterThan(100);
    const rt = urukRoutes();
    expect(rt.walk.length).toBeGreaterThan(4);
    expect(rt.cart.length).toBeGreaterThan(1);
    expect(rt.patrol.length).toBeGreaterThan(2);
  });
});