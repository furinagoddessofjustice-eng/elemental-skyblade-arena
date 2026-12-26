// REVISI v58 — ledakan "I Am Atomic" BIRU megah, angin radiasi luas, ledakan & ulti lebih lama, dengung mesin baling-baling
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FIRMAN_SHADOW } from "../game/rules";

const rd = (p: string) => readFileSync(`src/${p}`, "utf8");
const fx = rd("game/scene/shadowFx.ts"),
  au = rd("game/audio.ts"),
  cam = rd("game/Game.tsx");
const auraSrc = fx.slice(
  fx.indexOf("function columnAuraMaterial("),
  fx.indexOf("function pillarMaterial("),
);
const nukeSrc = au.slice(
  au.indexOf("shadow_nuke: () => {"),
  au.indexOf("shadow_spike_pool: () => {"),
);

describe("REVISI v58: ulti Shadow biru megah & lebih lama", () => {
  it("tidak ada lagi warna pink/magenta di ledakan", () => {
    for (const c of ["0xc23cf0", "0xe04ad8", "0xf2dcff", "0xff5ccf", "0xb84cff", "0xd94cff"])
      expect(fx).not.toContain(c);
    expect(auraSrc).not.toContain("mag =");
    expect(auraSrc).toContain("vec3 ice = vec3(0.55, 0.85, 1.0)");
  });
  it("angin radiasi di tanah lebih luas (melewati tepi barier)", () => {
    expect(fx).toContain("float rr = uR * (0.4 + 2.2 * ph)");
    expect(fx).toContain("for (int j = -1; j <= 1; j++)");
    expect(fx).toContain("R * (0.15 + 2.25 * e)");
    expect(fx).toContain("for (let w = 0; w < 6; w++)");
    expect(fx).toContain("R * (0.3 + 2.3 * sw)");
  });
  it("ledakan bertahan penuh ±3,4 dtk & ulti pasca-DUAR 4 dtk", () => {
    expect(fx).toContain("bk = 1 - sstep(3.4, T2 + LINGER, bt)");
    expect(FIRMAN_SHADOW.ult.blast).toBeCloseTo(3.0, 5);
    expect(FIRMAN_SHADOW.ult.tail).toBeCloseTo(1.0, 5);
    expect(cam).toContain("(at.t - SQ.dome) / 1.8");
  });
  it("audio: sreeeng diperpanjang + dengung mesin baling-baling halus yang memudar panjang", () => {
    expect(au).toContain("shadow_nuke: 5.8,");
    expect(nukeSrc).toContain("DENGUNG MESIN BALING-BALING");
    expect(nukeSrc).toContain("const H0 = 0.5, HD = 5.2;");
    expect(nukeSrc).toContain("trem: 15, trem2: 7");
    expect(0.5 + 5.2).toBeLessThanOrEqual(5.8);
  });
});