// REVISI v53 — Ulti Shadow "I Am... Obsidian Blue Atomic" ala Cid Kagenou: barier → pecah → cahaya menyebar seluas barier
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FIRMAN_SHADOW } from "../game/rules";

const rd = (p: string) => readFileSync(`src/${p}`, "utf8");
const fx = rd("game/scene/shadowFx.ts"),
  cam = rd("game/Game.tsx"),
  au = rd("game/audio.ts");

describe("REVISI v53: ulti Shadow", () => {
  it("tanpa awan jamur & tanpa pilar: kubah cahaya melebar tepat sampai seluas barier", () => {
    expect(fx).toContain("const LR = mix(6, R, grow)");
    expect(fx).toContain("pillar.visible = pillar2.visible = false");
    expect(fx).toContain("SphereGeometry(1, 72, 28, 0, TAU, 0, PI / 2)");
  });
  it("hanya hitam & biru (tanpa ungu) di efek ulti", () => {
    for (const c of ["0x7a5cff", "0x6a3cff", "0x9a7bff", "0xa996ff", "0xb39bff"]) expect(fx).not.toContain(c);
  });
  it("kamera dekat & rendah, mendongak secukupnya (tidak menyorot padang pasir di luar Uruk)", () => {
    expect(cam).toContain("110 * lightUp");
    expect(cam).toContain("(at ? 1.25 : 1.5)");
  });
  it("bunyi barier mengikuti durasi kubah & bunyi ulti disiapkan di awal", () => {
    expect(au).toContain("shadow_barrier: FIRMAN_SHADOW.ult.dome");
    expect(au).toContain("const D = FIRMAN_SHADOW.ult.dome");
    expect(au).toContain("export function prepareSfx(");
    expect(cam).toContain('prepareSfx(["shadow_barrier", "shadow_nuke"])');
    expect(FIRMAN_SHADOW.ult.dmg).toBe(100_000_000);
  });
});