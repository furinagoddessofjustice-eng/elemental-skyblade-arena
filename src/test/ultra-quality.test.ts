import { describe, expect, it } from "vitest";
import { resolutionRatio } from "../game/performance";
import { DETAIL, RES_MUL } from "../game/settings";

describe("Grafik Ultra (PC)", () => {
  it("punya pengali detail & resolusi untuk tingkat ke-4", () => {
    expect(DETAIL[3]).toBe(1);
    expect(RES_MUL[3]).toBeGreaterThan(RES_MUL[2]);
  });
  it("tidak pernah merender di bawah 1080p sisi terpendek", () => {
    for (const tier of [0, 1, 2]) {
      const r = resolutionRatio(1920, 1080, tier, 3);
      expect(1080 * r).toBeGreaterThanOrEqual(1080);
      expect(r).toBeLessThanOrEqual(3);
    }
    expect(resolutionRatio(1280, 720, 1, 3) * 720).toBeGreaterThanOrEqual(1080);
  });
  it("lebih tajam dari Tinggi", () => {
    expect(resolutionRatio(1920, 1080, 1, 3)).toBeGreaterThanOrEqual(
      resolutionRatio(1920, 1080, 1, 2),
    );
  });
});