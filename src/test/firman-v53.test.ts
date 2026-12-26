// REVISI v53–v56 — Ulti Shadow "I Am... Obsidian Blue Atomic": barier → pecah → ledakan ke atas SELEBAR barier
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FIRMAN_SHADOW } from "../game/rules";

const rd = (p: string) => readFileSync(`src/${p}`, "utf8");
const fx = rd("game/scene/shadowFx.ts"),
  cam = rd("game/Game.tsx"),
  au = rd("game/audio.ts");

describe("REVISI v53–v56: ulti Shadow", () => {
  // REVISI v57: kolom ramping (≈ 0,45 R) & tinggi penuh (3,8 R) setelah barier pecah
  it("kolom ramping & tinggi penuh, gelombang menyapu jauh (REVISI v58)", () => {
    // REVISI v60: berkas ramping dari Shadow → melebar ke kolom tebal 0,85 R (REVISI v61); tinggi penuh 3,8 R
    expect(fx).toContain("const pw = mix(mix(mix(2.2, PW_END, widen), 2.6, shK), 0.9, thin)");
    expect(fx).toContain("const PW_END = R * 0.85;");
    expect(fx).toContain("const PH = mix(HB * 0.6, R * 3.8, shoot)");
    expect(fx).toContain("R * (0.3 + 2.3 * sw)");
    expect(fx).not.toContain("const capTop");
  });
  // REVISI v57: ungu-pink neon hanya di aura kolom & cincin radiasi (permintaan referensi); palet ungu lama tetap tidak dipakai
  it("palet ungu lama tidak dipakai di efek ulti", () => {
    for (const c of ["0x7a5cff", "0x6a3cff", "0x9a7bff", "0xa996ff", "0xb39bff"])
      expect(fx).not.toContain(c);
    expect(fx).not.toContain("vio = vec3(0.48, 0.2, 1.0)");
  });
  it("kamera v55: dari bawah ke Firman → atas-samping barier, pose DITAHAN (tidak naik/menunduk lagi)", () => {
    expect(cam).toContain("KAMERA 2 BABAK");
    expect(cam).toContain("mix(6.5, R * 0.84, toSide)");
    expect(cam).not.toContain("toTop");
    expect(cam).not.toContain("shootK");
    expect(cam).toContain(
      "const lookY = mix(mix(sy + 1.2, gy0 + R * 0.3, toSide), gy0 + R * 0.4, boomK)",
    ); // REVISI v57
  });
  it("ledakan v56: satu kolom (1 lapis) ala referensi Cid, bibir asap hitam, tanpa petir tanah", () => {
    expect(fx).toContain("function atomicColumnMaterial(");
    expect(fx).toContain("column.scale.set(pw, PH, pw)");
    expect(fx).toContain("ROK ASAP HITAM PEKAT"); // REVISI v62: tanah cokelat v61 diganti asap hitam
    expect(fx).not.toContain("petir biru menjalar di tanah");
    expect(fx).not.toContain("ANGIN RADIASI");
    expect(fx).not.toContain("PETIR BIRU merambat NAIK");
    // REVISI v62: pilar tipis kini memudar ±0,3 dtk sesudah DUAR (transisi mulus), sisanya tetap tersembunyi
    expect(fx).toContain("fire2.visible = crown.visible = scorch.visible = false");
    expect(fx).toContain("pillar.visible = pillar2.visible = preK > 0.01");
  });
  it("kamera v56: stabil saat meledak (tanpa guncang/putar) & mundur sedikit", () => {
    expect(cam).toContain("if (at.t < SQ.dome) shYaw.current +=");
    expect(cam).toContain("Math.min(at.t, SQ.dome) * 0.05 - 0.1");
    expect(cam).toContain("R * 1.95, boomK)");
    expect(cam).toContain("shPos.set(px, H, pz)");
  });
  it("bunyi barier mengikuti durasi kubah & bunyi ulti disiapkan di awal", () => {
    expect(au).toContain("shadow_barrier: FIRMAN_SHADOW.ult.dome");
    expect(au).toContain("const D = FIRMAN_SHADOW.ult.dome");
    expect(au).toContain("export function prepareSfx(");
    expect(cam).toContain('prepareSfx(["shadow_barrier", "shadow_nuke"])');
    expect(FIRMAN_SHADOW.ult.dmg).toBe(100_000_000);
  });
});