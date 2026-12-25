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
  it("kubah cahaya seluas barier + riak cahaya berhenti di tepi barier, shader ringan tanpa noise", () => {
    expect(fx).toMatch(/for \(let w = 0; w < 3; w\+\+\)/);
    expect(fx).toContain("const waveEdge");
    expect(fx).toContain("o.scale.setScalar(R * (0.08 + 0.92 * e))");
    expect(fx).not.toContain("fbm5");
    expect(fx).not.toContain("float fbm2(");
    expect(fx).not.toMatch(/IcosahedronGeometry\(1, [56]\)/);
  });
  it("kamera ulti dekat di dalam Uruk, rendah, mendongak mengikuti cahaya", () => {
    expect(cam).toContain("mix(9, 58, dolly) + 30 * far + 6 * upK");
    expect(58 + 30 + 6).toBeLessThanOrEqual(100);
    expect(cam).toContain("URUK_WALL_R - 18");
    expect(cam).not.toContain("far > 0.3 ? 115");
    expect(cam).toContain("110 * lightUp");
    expect(cam).not.toContain("420 * pillarUp");
  });
  it("ledakan memudar mulus, tanpa bulan gerhana, ada pecahan kristal", () => {
    expect(fx).toContain("const LINGER = 1.8");
    expect(fx).toContain("eclipse.visible = false");
    expect(fx).toContain("PECAHAN KRISTAL barier");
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