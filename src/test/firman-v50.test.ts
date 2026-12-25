import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const rd = (p: string) => readFileSync(`src/${p}`, "utf8");
const fx = rd("game/scene/shadowFx.ts"),
  cam = rd("game/Game.tsx"),
  oas = rd("game/scene/oasisArena.ts"),
  her = rd("game/scene/heroes.ts"),
  har = rd("game/scene/urukHarbor.ts"),
  sail = rd("game/scene/urukSailors.ts");

describe("REVISI v50: Shadow Firman, kitab Oas, bulan biru, awak perahu layar", () => {
  // REVISI v51: sudut atas v50 diganti kamera sinematik rendah (permintaan pemain) — tetap dikunci di dalam peta
  it("kamera ulti sinematik rendah & tetap di dalam peta", () => {
    expect(cam).toContain("KAMERA SINEMATIK RENDAH");
    expect(cam).not.toContain("480 * far");
    expect(cam).toContain("RMAX = 860");
    expect(cam).toContain("shYaw");
  });
  // REVISI v52 — "I Am Atomic" pilar lurus
  it("pilar lurus ke langit + 4 gelombang radiasi, shader plasma ringan", () => {
    expect(fx).toContain("RADIASI BERGELOMBANG");
    expect(fx).toMatch(/for \(let w = 0; w < 4; w\+\+\)/);
    expect(fx).toContain("const waveEdge");
    expect(fx).toContain('u2["uW"]!.value = 0.85'); // inti putih pillar2
    expect(fx).not.toContain("fbm5");
    expect(fx).toContain("float fbm2(");
    expect(fx).not.toMatch(/IcosahedronGeometry\(1, [56]\)/);
  });
  it("kamera ulti dekat di dalam Uruk, rendah, mendongak mengikuti pilar", () => {
    expect(cam).toContain("mix(9, 75, dolly) + 130 * far + 15 * upK");
    expect(75 + 130 + 15).toBeLessThanOrEqual(240);
    expect(cam).toContain("URUK_WALL_R - 18");
    expect(cam).not.toContain("far > 0.3 ? 115");
    expect(cam).toContain("420 * pillarUp");
  });
  it("ledakan memudar mulus, tanpa bulan gerhana, ada pecahan kristal", () => {
    expect(fx).toContain("const LINGER = 1.8");
    expect(fx).toContain("eclipse.visible = false");
    expect(fx).toContain("PECAHAN kristal");
  });
  it("bulan biru permanen kembali tampil", () => {
    expect(oas).toContain("blueMoon.visible = blueMoon.material.opacity > 0.01");
  });
  it("rantai kitab tersambung, tulisan terang, kitab menekuk ke depan", () => {
    expect(her).toContain("RANTAI KITAB TERSAMBUNG");
    expect(her).toContain("cp.build(sg(bookIn))");
    expect(her).toContain("color: 0xc8e6ff, transparent: true, opacity: 1");
    expect(her).toContain("brx + 0.38 * okY");
  });
  it("awak perahu layar memakai model warga", () => {
    expect(sail).toContain("partGeos");
    expect(sail).toContain("faceDecalGeometry");
    expect(har).toContain("m.add(sailCrew())");
    expect(oas).toContain("b.add(sailCrew())");
  });
});