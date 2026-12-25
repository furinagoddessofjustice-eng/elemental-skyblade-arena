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
  // REVISI v52: awan jamur diganti PILAR LURUS ke langit ala "I Am Atomic"
  it("ulti: tanpa pilar & tanpa awan jamur, barier menempel tanah, kamera dekat", () => {
    expect(fx).not.toContain("const capRing");
    expect(fx).not.toContain("const stem");
    expect(fx).not.toContain("const capTop");
    expect(fx).not.toContain("const skirt");
    expect(fx).toContain("pillar.visible = pillar2.visible = false"); // REVISI v53: tanpa pilar, kubah cahaya seluas barier
    expect(fx).toContain("PI / 2 + DOME_SKIRT");
    expect(fx).toContain("applyQuaternion(camQ)");
    expect(cam).toContain("RMAX = 860"); // REVISI v50: kamera dari atas, tetap di dalam batas peta
    expect(FIRMAN_SHADOW.ult.blast + FIRMAN_SHADOW.ult.tail).toBeCloseTo(2.4, 5);
  });
});