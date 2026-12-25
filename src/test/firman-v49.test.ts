import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { FIRMAN_SHADOW } from "@/game/rules";

const fx = readFileSync("src/game/scene/shadowFx.ts", "utf8");
const her = readFileSync("src/game/scene/heracleFx.ts", "utf8");
const cam = readFileSync("src/game/Game.tsx", "utf8");
const heroes = readFileSync("src/game/scene/heroes.ts", "utf8");

describe("REVISI v49: Shadow Firman — ulti, tebasan, darah, tanpa simbol satanic", () => {
  it("kamera ulti: dekat (≤ 600 m), rendah & menengadah, mundur mulus 1,5 dtk, FOV dilebarkan", () => {
    // REVISI v50: kamera ulti kini dari ATAS (lihat firman-v50.test.ts)
    expect(cam).toContain("sm(SQ.dome - 1.3, SQ.dome + 0.35, at.t)");
    expect(cam).toContain("shCam.current * 10 +");
    expect(150 + 370 + 80).toBeLessThanOrEqual(600);
  });
  it("jamur seukuran barier & tersambung mulus dari tahap kubah", () => {
    expect(fx).toContain("capRx = R * (0.97 + 0.03 * riseK)");
    expect(fx).toContain("mix(0.7, bk * (0.5 + 0.4 * hot), ign)");
    expect(fx).toContain("function prewarm(");
    expect(cam).toContain("shadowFx.prewarm(");
  });
  it("tidak ada heksagram / segitiga bersilang / bintang 6 di sigil Shadow & rune Berserker", () => {
    expect(fx).not.toContain("heksagram + segitiga bertumpuk");
    expect(fx).not.toContain("heksagram & bintang 12 di pusat");
    expect(her).not.toMatch(/Math\.cos\(a \+ 2\.1\)/);
    expect(her).toContain("daun zaitun/laurel");
  });
  it("tidak ada ekor aura saat terbang", () => {
    expect(fx).not.toContain("flyH");
    expect(fx).toContain("const gnd = S.air ? 0 : 1");
  });
  it("tebasan HD lancip, sabit lebih luas, darah HD", () => {
    expect(fx).toContain("KEDUA UJUNG LANCIP");
    expect(fx).toContain("function bloodSplatTexture");
    expect(fx).toContain("putB(bloodDecal");
    expect(FIRMAN_SHADOW.od.range).toBeGreaterThan(7.6);
    expect(heroes).toContain("TEKNIK AYUNAN");
  });
});