import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { FIRMAN_SHADOW } from "@/game/rules";

const fx = readFileSync("src/game/scene/shadowFx.ts", "utf8");
const cam = readFileSync("src/game/Game.tsx", "utf8");

describe("REVISI v48: Shadow Firman", () => {
  it("serangan dasar = 8 tebasan pedang, mode aura (sabit) = 10 tebasan", () => {
    expect(FIRMAN_SHADOW.atk.dmg.length).toBe(8);
    expect(FIRMAN_SHADOW.od.dmg.length).toBe(10);
    expect(FIRMAN_SHADOW.od.dur10.length).toBe(10);
  });
  it("Dual Gaze tidak lagi memunculkan damage kuning berkala", () => {
    expect(FIRMAN_SHADOW.gaze.burnDps).toBe(0);
  });
  it("ulti: awan jamur nuklir, barier menempel tanah, bulan ikut kamera, kamera lebih dekat", () => {
    expect(fx).toContain("const capRing");
    expect(fx).toContain("const stem");
    expect(fx).toContain("PI / 2 + DOME_SKIRT");
    expect(fx).toContain("applyQuaternion(camQ)");
    expect(cam).toContain("const D = 150 + 370 * far + 80 * upK"); // REVISI v49: kamera lebih dekat & menengadah
    expect(FIRMAN_SHADOW.ult.blast + FIRMAN_SHADOW.ult.tail).toBeCloseTo(2.4, 5);
  });
});