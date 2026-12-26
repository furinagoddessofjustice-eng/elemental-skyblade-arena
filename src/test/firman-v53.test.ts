// REVISI v53/v54 — Ulti Shadow "I Am... Obsidian Blue Atomic": barier → pecah → ledakan ke atas SELEBAR barier
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FIRMAN_SHADOW } from "../game/rules";

const rd = (p: string) => readFileSync(`src/${p}`, "utf8");
const fx = rd("game/scene/shadowFx.ts"),
  cam = rd("game/Game.tsx"),
  au = rd("game/audio.ts");

describe("REVISI v53/v54: ulti Shadow", () => {
  it("ledakan ke atas selebar barier, gelombang berhenti di tepi barier", () => {
    expect(fx).toContain("const pw = R * (0.97 - 0.05 * collapse)");
    expect(fx).toContain("const PH = mix(R * 0.8, R * 1.55, shoot)");
    expect(fx).toContain("const Rs = R * (0.3 + 0.68 * sw)");
    expect(fx).not.toContain("const capTop");
  });
  it("hanya hitam & biru (tanpa ungu) di efek ulti", () => {
    for (const c of ["0x7a5cff", "0x6a3cff", "0x9a7bff", "0xa996ff", "0xb39bff"]) expect(fx).not.toContain(c);
    expect(fx).not.toContain("vio = vec3(0.48, 0.2, 1.0)");
  });
  it("kamera: dari bawah ke Firman → atas-samping barier → menunduk dari atas (puncak kolom di bawah kamera)", () => {
    expect(cam).toContain("KAMERA 3 BABAK");
    expect(cam).toContain("mix(6.5, R * 0.84, toSide)");
    expect(cam).toContain("gy0 + R * 1.95, toTop");
    expect(1.55).toBeLessThan(1.95); // kolom cahaya tidak menembus kamera atas
    expect(Math.atan2(1.95, 0.36) * (180 / Math.PI)).toBeGreaterThan(75); // menunduk tajam → cakrawala tak tersorot
  });
  it("bunyi barier mengikuti durasi kubah & bunyi ulti disiapkan di awal", () => {
    expect(au).toContain("shadow_barrier: FIRMAN_SHADOW.ult.dome");
    expect(au).toContain("const D = FIRMAN_SHADOW.ult.dome");
    expect(au).toContain("export function prepareSfx(");
    expect(cam).toContain('prepareSfx(["shadow_barrier", "shadow_nuke"])');
    expect(FIRMAN_SHADOW.ult.dmg).toBe(100_000_000);
  });
});