// REVISI v57 — "I Am Atomic" persis referensi: kolom SOLID, aura neon, cincin pink, sorot kamera tinggi + Dutch tilt
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FIRMAN_SHADOW } from "../game/rules";

const rd = (p: string) => readFileSync(`src/${p}`, "utf8");
const fx = rd("game/scene/shadowFx.ts"),
  cam = rd("game/Game.tsx"),
  au = rd("game/audio.ts"),
  her = rd("game/scene/heroes.ts");
const colSrc = fx.slice(
  fx.indexOf("function atomicColumnMaterial("),
  fx.indexOf("function columnAuraMaterial("),
);

describe("REVISI v57: ledakan & kamera ulti Shadow", () => {
  it("kolom (REVISI v60: SOLID lagi persis referensi — pita bergelombang + arsiran), tanpa fade dini di 0,45", () => {
    const col = colSrc.slice(0, colSrc.indexOf("function atomicSkirtMaterial("));
    expect(col).toContain("blending: THREE.NormalBlending");
    expect(col).toContain("depthWrite: true");
    expect(col).not.toContain("smoothstep(0.45, 1.0, vUv.y)");
    expect(col).toContain("float band ="); // pita bergelombang
    expect(col).toContain("vUv.x * 520.0"); // arsiran garis tegak rapat
  });
  it("aura di sisi kolom + bibir asap di atas kolom", () => {
    expect(fx).toContain("function columnAuraMaterial(");
    expect(fx).toContain("columnAura.renderOrder = 11");
    expect(fx).toContain("ROK ASAP HITAM PEKAT"); // REVISI v62: tanah cokelat v61 diganti asap hitam
    expect(fx).toContain("atomRok.renderOrder = 10");
  });
  it("cincin radiasi berlapis (REVISI v58: kini biru)", () => {
    expect(fx).toContain("uRing[6]");
    expect(fx).toContain("vec3(0.184, 0.42, 1.0) : vec3(0.247, 0.55, 1.0)");
    expect(fx).toContain("vec3(0.9, 0.96, 1.0) * bnd(r, rad * 0.955, rad * 0.99, aa)");
    expect(fx).toContain("vec3(0.37, 0.7, 1.0) * g");
    expect(fx).not.toContain("const capTop");
  });
  it("kamera saat meledak: mundur ±2 R, tinggi ±1,05 R, titik pandang 0,4 R, Dutch tilt 13° kembali ke 0", () => {
    expect(cam).toContain("R * 1.95, boomK)");
    expect(cam).toContain("gy0 + R * 1.05, boomK)");
    expect(cam).toContain("gy0 + R * 0.4, boomK)");
    expect(cam).toContain("(13 * Math.PI) / 180");
    expect(cam).toContain("} else shRoll.current = 0;");
    expect(cam).toContain("RMAX = 860");
  });
  it("ledakan bertahan ≥ 2 dtk + bunyi sreeeng panjang", () => {
    expect(FIRMAN_SHADOW.ult.blast + FIRMAN_SHADOW.ult.tail).toBeGreaterThanOrEqual(2);
    expect(au).toContain("SREEEENGGGG");
  });
  it("barier biru lebih jernih & lapisan dalam jubah Shadow biru", () => {
    expect(fx).toContain("new THREE.Color(0x1a58ff)");
    expect(fx).not.toContain("0x3a1fb0");
    expect(her).toContain("PURP = 0x142c78");
    expect(her).not.toContain("0x2c1850");
  });
});