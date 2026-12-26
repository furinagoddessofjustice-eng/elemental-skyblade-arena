// REVISI v53–v55 — Ulti Shadow "I Am... Obsidian Blue Atomic": barier → pecah → ledakan ke atas SELEBAR barier
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FIRMAN_SHADOW } from "../game/rules";

const rd = (p: string) => readFileSync(`src/${p}`, "utf8");
const fx = rd("game/scene/shadowFx.ts"),
  cam = rd("game/Game.tsx"),
  au = rd("game/audio.ts");

describe("REVISI v53–v55: ulti Shadow", () => {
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
  it("kamera v55: dari bawah ke Firman → atas-samping barier, pose DITAHAN (tidak naik/menunduk lagi)", () => {
    expect(cam).toContain("KAMERA 2 BABAK");
    expect(cam).toContain("mix(6.5, R * 0.84, toSide)");
    expect(cam).not.toContain("toTop");
    expect(cam).not.toContain("shootK");
    expect(cam).toContain("const lookY = mix(sy + 1.2, gy0 + R * 0.3, toSide)");
  });
  it("ledakan v55: palet HD biru-hitam, asap obsidian, petir naik, overdraw dipangkas", () => {
    expect(fx).toContain("ASAP OBSIDIAN");
    expect(fx).toContain("PETIR BIRU merambat NAIK");
    expect(fx).toContain("PALET HD");
    expect(fx).not.toMatch(/for \(let i = 0; i < 6; i\+\+\) \{\n\s+const yy = gy/);
    expect(fx).not.toContain("put(glow, WHITE, 1.1 * fk)");
  });
  it("bunyi barier mengikuti durasi kubah & bunyi ulti disiapkan di awal", () => {
    expect(au).toContain("shadow_barrier: FIRMAN_SHADOW.ult.dome");
    expect(au).toContain("const D = FIRMAN_SHADOW.ult.dome");
    expect(au).toContain("export function prepareSfx(");
    expect(cam).toContain('prepareSfx(["shadow_barrier", "shadow_nuke"])');
    expect(FIRMAN_SHADOW.ult.dmg).toBe(100_000_000);
  });
});