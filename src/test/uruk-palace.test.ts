// Source path: src/test/uruk-palace.test.ts

// REVISI URUK HD v6: istana Gilgamesh diperbesar, Kuil Agung Anu dibangun ulang, singgasana & aula baru —
// pastikan semua tangga, bordes, koridor & pintu samping benar-benar BISA DILALUI dan pagar tetap menghalangi.
import { describe, expect, it } from "vitest";
import * as W from "../game/urukWorld";

/** jalan kaki dari titik lokal ke titik lokal lewat exploreStep (langkah kecil seperti engine) */
function walk(pts: [number, number][]) {
  let [x, z] = W.toWorld(pts[0]![0], pts[0]![1]);
  let y = W.exploreFloor(x, z);
  for (let i = 1; i < pts.length; i++) {
    const [tx, tz] = W.toWorld(pts[i]![0], pts[i]![1]);
    for (let k = 0; k < 4000; k++) {
      const dx = tx - x,
        dz = tz - z,
        d = Math.hypot(dx, dz);
      if (d < 0.2) break;
      const st = Math.min(0.15, d);
      const [nx, nz] = W.exploreStep(x, z, x + (dx / d) * st, z + (dz / d) * st, y);
      x = nx;
      z = nz;
      const fl = W.exploreFloor(x, z);
      y = fl > y ? fl : y + (fl - y) * 0.5; // naik seketika, turun halus (≈ engine)
    }
  }
  const [f, s] = W.toLocal(x, z);
  return { f, s, y: W.exploreFloor(x, z) };
}

describe("Istana Gilgamesh v6", () => {
  it("istana lebih tinggi & lebar: 3 teras besar, aula di puncak 52 m, mahkota menjulang", () => {
    expect(W.ZIG.tiers[0]!.half).toBeGreaterThanOrEqual(50);
    expect(W.PALACE.floorY).toBeCloseTo(W.CY + 52, 5);
    expect(W.ZIG.crown.top).toBeGreaterThan(W.PALACE.floorY - W.CY + W.PALACE.h);
    expect(W.PALACE.half).toBeGreaterThanOrEqual(22);
  });

  it("tangga samping 3 tingkat + bordes: dari tanah sampai teras puncak tanpa tangga agung", () => {
    const end = walk([
      [54, 47],
      [54, 13],
      [48, 13],
      [48, 38],
      [43.5, 38],
      [43.5, 13],
      [37.5, 13],
      [37.5, 29],
      [33, 29],
      [33, 11],
      [27, 11],
    ]);
    expect(end.f).toBeLessThan(29);
    expect(end.y).toBeCloseTo(W.CY + 52, 1);
  });

  it("tangga agung naik dari pelataran sampai serambi aula", () => {
    const end = walk([
      [110, 0],
      [31, 0],
      [28, 0],
    ]);
    expect(end.f).toBeLessThan(29);
    expect(end.y).toBeCloseTo(W.CY + 52, 1);
  });

  it("pagar balkon menghalangi tepi teras (tidak jatuh), tetapi celah tangga terbuka", () => {
    const R = W.TERRACE_RAIL;
    const H = W.ZIG.tiers[0]!.half;
    expect(W.cityFloor(H - R.t / 2, 30)).toBeGreaterThanOrEqual(W.BLOCK);
    expect(W.cityFloor(-H + R.t / 2, 0)).toBeGreaterThanOrEqual(W.BLOCK);
    expect(W.cityFloor(H - R.t / 2, 13)).toBeLessThan(W.BLOCK);
  });

  it("pintu samping aula: koridor keluar ke balkon teras puncak bisa dilalui", () => {
    const end = walk([
      [0, 0],
      [0, 27],
    ]);
    expect(end.s).toBeGreaterThan(25);
    expect(end.y).toBeCloseTo(W.CY + 52, 1);
    // dinding di luar bukaan pintu tetap padat
    expect(W.cityFloor(-10, W.PALACE.s1 - 1)).toBeGreaterThanOrEqual(W.BLOCK);
  });

  it("Kuil Agung Anu: pelataran belakang → tangga monumental → teras puncak kuil", () => {
    const T = W.TEMPLE;
    const end = walk([
      [-72, 0],
      [T.stair.f1 + 0.4, 0],
      [T.f + T.shrine + 1.2, 0],
    ]);
    expect(end.y).toBeCloseTo(W.CY + T.top, 1);
    // kuil puncak padat
    expect(W.cityFloor(T.f, T.s)).toBeGreaterThanOrEqual(W.BLOCK);
  });

  it("kuil tidak bertumpuk dengan istana: ada pelataran di antara parit & kaki kuil", () => {
    const T = W.TEMPLE;
    expect(-(T.f + T.half)).toBeGreaterThan(W.MOAT.o + 2);
    expect(T.stair.f0).toBeLessThan(-W.MOAT.o);
  });

  it("singgasana di undakan rendah (≤ 0,6 m) – raja tidak melayang / tenggelam", () => {
    const top = W.palaceDaisY(W.PALACE.throne.f, W.PALACE.throne.s);
    expect(top - W.PALACE.floorY).toBeGreaterThan(0.3);
    expect(top - W.PALACE.floorY).toBeLessThanOrEqual(0.61);
  });
});