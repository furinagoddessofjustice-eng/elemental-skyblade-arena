// REVISI v63 — ulti Shadow: rok asap biru menempel kolom & bergerak, aura biru + pusaran angin, ledakan diperlama
// sedikit lalu MENGECIL jadi berkas tipis, audio barier & DUAR mulus mengikuti panjang ledakan, kemah tanpa z-fighting
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FIRMAN_SHADOW } from "../game/rules";

const rd = (p: string) => readFileSync(`src/${p}`, "utf8");
const fx = rd("game/scene/shadowFx.ts"),
  au = rd("game/audio.ts"),
  oa = rd("game/scene/oasisArena.ts");
const sec = (src: string, a: string, b: string) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a) + 1));
const skirt = sec(fx, "function atomicSkirtMaterial(", "function groundFxMaterial(");
const barrier = sec(au, "shadow_barrier: () => {", "shadow_nuke: () => {");
const nuke = sec(au, "shadow_nuke: () => {", "shadow_spike_pool: () => {");

describe("REVISI v63: ulti Shadow", () => {
  it("ledakan diperlama sedikit: total pasca-DUAR 5,2 dtk", () => {
    expect(FIRMAN_SHADOW.ult.blast + FIRMAN_SHADOW.ult.tail).toBeCloseTo(5.2, 5);
    expect(FIRMAN_SHADOW.ult.dome).toBe(3.4);
  });
  it("rok asap menempel kolom (tanpa celah), tertanam di tanah, biru gelap & bergerak", () => {
    expect(fx).toContain("const sr = pw * 1.004");
    expect(fx).toContain("new THREE.CylinderGeometry(1.0, 1.16, 1, 200, 4, true)");
    expect(fx).toContain("atomRok.position.set(cx, gy - SH * 0.25, cz)");
    expect(skirt).toContain("puff(u3, 92.0");
    expect(skirt).toContain("vec3(0.13, 0.24, 0.62)");
    expect(skirt).toContain("depthWrite: true");
  });
  it("aura biru terang & pusaran angin di kaki ledakan", () => {
    expect(fx).toContain("uniform vec2 uSwirl");
    expect(fx).toContain('(gu["uSwirl"]!.value as THREE.Vector2).set(');
    expect(fx).toContain("const AW = mix(2.4, 3.2, shK)");
  });
  it("corak kolom lebih kecil & bergerak; kolom tertanam", () => {
    expect(fx).toContain("float bandH = max(uPW * 0.3, 7.0)");
    expect(fx).toContain("column.position.y = gy - 6");
  });
  it("akhir ledakan: melebar → mengecil → berkas tipis → kembali ke Shadow", () => {
    expect(fx).toContain("shrink = sstep(HOLD, T2, bt)");
    expect(fx).toContain("const thin = sstep(T2, T2 + LINGER, bt)");
    expect(fx).toContain('colMat.uniforms["uThin"]!.value');
    expect(fx).toContain("const LINGER = 1.8");
  });
  it("audio barier mulus (tanpa detak & desis putus-putus) dan melebur ke DUAR", () => {
    expect(barrier).toContain("const D = FIRMAN_SHADOW.ult.dome");
    expect(barrier).not.toContain("zap(");
    expect(barrier).not.toContain("trem: 9");
    expect(au).toContain("shadow_barrier: FIRMAN_SHADOW.ult.dome + 0.35");
    expect(au).toContain("ultQuiet()");
    expect(nuke).toContain("const B = FIRMAN_SHADOW.ult.blast + FIRMAN_SHADOW.ult.tail");
  });
  it("kemah: permadani & atap tidak lagi saling menumpuk sebidang", () => {
    expect(oa).not.toContain("ringAt(1.2, 3.35, 0x8a2a22, 0.03)");
    expect(oa).toContain("const RUG = 0.06");
    expect(oa).toContain("const NU = 14, NV = 10");
  });
});