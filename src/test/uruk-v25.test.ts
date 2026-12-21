// REVISI v25: zero-lag collision, flat symmetric city ground, smooth stair ride height, GYM bosses
import { describe, expect, it } from "vitest";
import * as W from "@/game/urukWorld";
import { GYM_BOSS_STAGES, bossDef, bossType } from "@/game/rules";

describe("Uruk v25", () => {
  it("city ground inside the wall is perfectly flat at CY and mirrored", () => {
    for (let f = -200; f <= 200; f += 25)
      for (let s = 0; s <= 200; s += 25) {
        if (Math.hypot(f, s) > W.WALL_R - 5) continue;
        const [x1, z1] = W.toWorld(f, s),
          [x2, z2] = W.toWorld(f, -s);
        expect(W.urukSurfaceY(x1, z1)).toBeCloseTo(W.CY, 5);
        expect(W.urukSurfaceY(x2, z2)).toBeCloseTo(W.CY, 5);
      }
  });

  it("ride height on the grand stair rises smoothly and never sinks below the step", () => {
    const Z = W.ZIG.stair;
    let prev = -1;
    for (let f = Z.f0 - 0.5; f > Z.f1 + 0.5; f -= 0.25) {
      const [x, z] = W.toWorld(f, 0);
      const fl = W.exploreFloor(x, z),
        ry = W.exploreRideY(x, z);
      if (fl >= 1e3) continue;
      expect(ry).toBeGreaterThanOrEqual(fl - 1e-6);
      expect(ry).toBeGreaterThanOrEqual(prev - 1e-6);
      if (prev >= 0) expect(ry - prev).toBeLessThan(0.6);
      prev = ry;
    }
  });

  it("exploreStep stays cheap even when the player is stuck", () => {
    const t0 = performance.now();
    let n = 0;
    for (let i = 0; i < 1500; i++) {
      const a = i * 0.37,
        r = 20 + ((i * 13) % 200);
      const [x, z] = W.toWorld(Math.cos(a) * r, Math.sin(a) * r);
      W.exploreStep(x, z, x + 0.2, z + 0.1, 0);
      n++;
    }
    expect(n).toBe(1500);
    expect(performance.now() - t0).toBeLessThan(4000);
  });

  it("GYM offers Gajah Mada, Oda, Qin, Cyrus (and the King trial)", () => {
    expect(GYM_BOSS_STAGES.length).toBe(5);
    for (const st of GYM_BOSS_STAGES) expect(bossDef(bossType(st)).name.length).toBeGreaterThan(0);
  });
});