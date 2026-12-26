// REVISI v60 — ledakan "I Am Atomic" persis referensi (versi biru): kolom solid tebal, pita bergelombang + arsiran,
// rok asap hitam bergerigi; transisi berkas ramping dari Shadow lalu melebar; efek angin/tanah v59 tetap
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FIRMAN_SHADOW } from "../game/rules";

const fx = readFileSync("src/game/scene/shadowFx.ts", "utf8");

describe("REVISI v60: kolom ledakan Shadow", () => {
  it("transisi: muncul ramping dari Shadow lalu melebar mulus", () => {
    expect(fx).toContain("const widen = 1 - Math.pow(1 - sstep(0.12, 1.15, bt), 3)");
    expect(fx).toContain("const pw = mix(mix(mix(2.2, PW_END, widen), 2.6, shK), 0.9, thin)");
  });
  it("rok asap satu mesh mengikuti lebar kolom; aura tidak menutupi kaki", () => {
    expect(fx).toContain("atomRok.scale.set(sr, SH, sr)"); // REVISI v63: asap menempel kolom
    expect(fx).toContain('auraMat.uniforms["uB"]!.value');
  });
  it("efek tanah & angin v59 tetap", () => {
    expect(fx).toContain("float rr = uR * (0.4 + 2.2 * ph)");
    expect(fx).toContain("gfBuild(cx, cz, gy, 3)");
    expect(FIRMAN_SHADOW.ult.dome).toBe(3.4);
  });
  it("REVISI v61: aura hanya sisi belakang (tanpa V putih), rok = tanah/debu, kolom lebih lebar", () => {
    const aura = fx.slice(fx.indexOf("function columnAuraMaterial("), fx.indexOf("function pillarMaterial("));
    expect(aura).toContain("side: THREE.BackSide");
    expect(fx).toContain("ROK ASAP HITAM PEKAT"); // REVISI v62: tanah cokelat v61 diganti asap hitam
    expect(fx).toContain("const PW_END = R * 0.85;");
  });
});