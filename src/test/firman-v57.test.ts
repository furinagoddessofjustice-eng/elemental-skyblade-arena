// REVISI v57 — "I Am Atomic" persis referensi: kolom SOLID, aura neon, cincin pink, sorot kamera tinggi + Dutch tilt
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FIRMAN_SHADOW } from "../game/rules";

const rd = (p: string) => readFileSync(`src/${p}`, "utf8");
const fx = rd("game/scene/shadowFx.ts"),
  cam = rd("game/Game.tsx"),
  au = rd("game/audio.ts"),
  her = rd("game/scene/heroes.ts");
const colSrc = fx.slice(fx.indexOf("function atomicColumnMaterial("), fx.indexOf("function columnAuraMaterial("));

describe("REVISI v57: ledakan & kamera ulti Shadow", () => {
  it("kolom solid (normal blending, depthWrite), tanpa fade dini di 0,45", () => {
    expect(colSrc).toContain("blending: THREE.NormalBlending");
    expect(colSrc).not.toContain("AdditiveBlending");
    expect(colSrc).toContain("depthWrite: true");
    expect(colSrc).not.toContain("smoothstep(0.45, 1.0, vUv.y)");
    expect(colSrc).toContain("vUv.y * 30.0"); // pita horizontal rapat
    expect(colSrc).toContain("vUv.x * 420.0"); // garis hujan cahaya rapat
  });
  it("aura neon magenta–violet di sisi kolom + bibir asap di atas kolom", () => {
    expect(fx).toContain("function columnAuraMaterial(");
    expect(fx).toContain("columnAura.renderOrder = 11");
    expect(fx).toContain("BIBIR ASAP HITAM BERGERIGI");
    expect(fx).toMatch(/rimSmoke = inst\([\s\S]*?64,\s*10,/);
  });
  it("cincin radiasi pink-magenta + inti putih-ungu + pinggir biru", () => {
    expect(fx).toContain("const waveBlue");
    expect(fx).toContain("put(waveSoft, w % 2 ? 0xc23cf0 : 0xe04ad8");
    expect(fx).toContain("put(waveEdge, 0xf2dcff");
    expect(fx).toContain("tint(shock, 0xff5ccf");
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
  it("ledakan bertahan 2 dtk + bunyi sreeeng panjang", () => {
    expect(FIRMAN_SHADOW.ult.blast + FIRMAN_SHADOW.ult.tail).toBeGreaterThanOrEqual(2);
    expect(au).toContain("SREEEENGGGG");
  });
  it("barier biru lebih jernih & lapisan dalam jubah Shadow biru", () => {
    expect(fx).toContain("new THREE.Color(0x1e6bff)");
    expect(fx).not.toContain("0x3a1fb0");
    expect(her).toContain("PURP = 0x142c78");
    expect(her).not.toContain("0x2c1850");
  });
});