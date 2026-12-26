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
    expect(auraSrc).toContain("vec3 ice = vec3(0.5, 0.82, 1.0)"); // REVISI v64: biru lebih pekat & terang
  });
  it("angin radiasi di tanah lebih luas (melewati tepi barier)", () => {
    expect(fx).toContain("float rr = uR * (0.4 + 2.2 * ph)");
    expect(fx).toContain("for (int j = -1; j <= 1; j++)");
    expect(fx).toContain("R * (0.15 + 2.25 * e)");
    expect(fx).toContain("for (let w = 0; w < 6; w++)");
    expect(fx).toContain("R * (0.3 + 2.3 * sw)");
  });
  it("ledakan bertahan penuh ±3,4 dtk & ulti pasca-DUAR 4 dtk", () => {
    expect(fx).toContain("bk = 1 - sstep(T2 + 0.15, T2 + LINGER, bt)");
    // REVISI v63: diperlama sedikit (3,0 + 1,0 → 3,8 + 1,4)
    expect(FIRMAN_SHADOW.ult.blast).toBeCloseTo(3.8, 5);
    expect(FIRMAN_SHADOW.ult.tail).toBeCloseTo(1.4, 5);
    expect(cam).toContain("(at.t - SQ.dome) / 1.8");
  });
  it("audio: sreeeng mengikuti panjang ledakan (REVISI v63: dengung baling-baling bertremolo diganti gemuruh halus)", () => {
    expect(au).toContain("shadow_nuke: FIRMAN_SHADOW.ult.blast + FIRMAN_SHADOW.ult.tail + 2.0,");
    expect(nukeSrc).toContain("SREEEENGGGG");
    expect(nukeSrc).not.toContain("trem: 15, trem2: 7");
  });
});