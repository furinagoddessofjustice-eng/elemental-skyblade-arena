// Source path: src/test/uruk-hd.test.ts

// REVISI URUK HD v3: jembatan lengkung, undakan singgasana, rute warga berperan & Enkidu berlalu-lalang di kota
import { describe, expect, it } from "vitest";
import * as W from "@/game/urukWorld";

describe("Uruk HD v3", () => {
  it("jembatan kanal melengkung: puncak lebih tinggi dari ujung, ujung menyambung ke jalan", () => {
    const a = W.RING_BRIDGES[0]!;
    const mid = (W.CANAL.r0 + W.CANAL.r1) / 2;
    const top = W.cityBridgeY(Math.cos(a) * mid, Math.sin(a) * mid);
    const end = W.cityBridgeY(Math.cos(a) * (W.CANAL.r0 - 0.5), Math.sin(a) * (W.CANAL.r0 - 0.5));
    expect(top).toBeGreaterThan(end + 0.8);
    expect(Math.abs(end - (W.CY + 0.8))).toBeLessThan(0.6);
  });
  it("tinggi lantai jembatan berubah halus (tanpa anak tangga tak terlihat)", () => {
    const a = W.RING_BRIDGES[1]!;
    let prev = NaN;
    for (let r = W.CANAL.r0 - 0.8; r < W.CANAL.r1 + 0.8; r += 0.25) {
      const y = W.cityFloor(Math.cos(a) * r, Math.sin(a) * r);
      expect(y).not.toBe(W.BLOCK);
      if (!Number.isNaN(prev)) expect(Math.abs(y - prev)).toBeLessThan(0.45);
      prev = y;
    }
  });
  it("undakan singgasana naik ke arah dinding belakang; singgasana & Siduri di undakan teratas", () => {
    const P = W.PALACE;
    const front = W.palaceDaisY(-5, 0),
      top = W.palaceDaisY(P.throne.f, P.throne.s);
    expect(top).toBeGreaterThan(front);
    expect(W.palaceDaisY(P.siduri.f, P.siduri.s)).toBeCloseTo(top, 5);
  });
  it("rute bangsawan & pembawa air tidak menembus bangunan", () => {
    const RT = W.urukRoutes();
    expect(RT.noble.length).toBeGreaterThanOrEqual(6);
    expect(RT.water.length).toBeGreaterThanOrEqual(8);
    for (const rt of [...RT.noble, ...RT.water])
      for (let i = 0; i < rt.pts.length - 1; i++) {
        const [ax, az] = rt.pts[i]!,
          [bx, bz] = rt.pts[i + 1]!;
        for (let k = 0; k <= 8; k++) {
          const x = ax + ((bx - ax) * k) / 8,
            z = az + ((bz - az) * k) / 8;
          expect(W.exploreFloor(x, z)).not.toBe(W.BLOCK);
        }
      }
  });
  it("Enkidu di kota bisa diajak bicara bila didekati, dan diam bila tidak ada", () => {
    // REVISI URUK HD v6: istana & parit diperbesar → titik uji dipindah ke pelataran belakang (dulu (60,30) kini parit)
    const [x, z] = W.toWorld(-80, 40);
    const y = W.exploreFloor(x, z);
    W.setUrukEnkidu([-80, 40, y]);
    const line = W.exploreTalk(x + 1, z + 1, 0);
    expect(line.length).toBeGreaterThan(0);
    expect(line).toMatch(/Enkidu|Gilgamesh|kawan|sahabat/i);
    W.setUrukEnkidu(null);
    expect(W.urukEnkidu()).toBeNull();
  });
});
// REVISI URUK HD v4: permukaan tanah yang digambar = lantai jelajah; sungai cincin tidak lagi tertutup tanah kota
describe("Uruk HD v4", () => {
  it("lantai jelajah di ladang & tepi sungai sama dengan tanah yang digambar (karakter tidak tenggelam)", () => {
    for (const [f, s] of [
      [330, 60],
      [360, 0],
      [250, -40],
      [400, 30],
      [262, 120],
    ] as const) {
      const [x, z] = W.toWorld(f, s);
      const fl = W.exploreFloor(x, z);
      if (fl >= W.BLOCK) continue;
      expect(Math.abs(fl - Math.max(0, W.urukSurfaceY(x, z)))).toBeLessThan(0.01);
    }
  });
  it("dasar sungai cincin di bawah permukaan air (air terlihat), tanggul jembatan tetap rata", () => {
    const pts = W.riverPath();
    let below = 0;
    for (let i = 0; i < pts.length; i += 7) {
      const [x, z] = pts[i]!;
      const [f, s] = W.toLocal(x, z);
      if (Math.hypot(f, s) > W.CITY_GROUND_R) continue;
      if (W.urukSurfaceY(x, z) < -0.9) below++;
    }
    expect(below).toBeGreaterThan(5);
  });
  it("tepi lempeng kota menyatu dengan medan gurun", () => {
    const [x, z] = W.toWorld(W.CITY_GROUND_R + 0.01, 0);
    expect(Math.abs(W.urukSurfaceY(x, z) - W.groundY(x, z))).toBeLessThan(0.05);
  });
}); // REVISI URUK HD v5: tangga istana, sawah, jalan arena ↔ Uruk & kolam taman istana
describe("Uruk HD v5", () => {
  it("lantai tangga agung = puncak anak tangga yang digambar (tidak tenggelam)", () => {
    const S = W.ZIG.stair;
    for (let k = 0; k < S.n; k += 7) {
      const f = S.f0 - ((k + 0.5) * (S.f0 - S.f1)) / S.n;
      const [x, z] = W.toWorld(f, 0);
      expect(Math.abs(W.exploreFloor(x, z) - (W.CY + (S.top * (k + 1)) / S.n))).toBeLessThan(1e-6);
    }
  });
  it("petak sawah tidak pernah menyentuh sungai & tidak saling tumpang", () => {
    const L = W.urukLayout();
    const seen = new Set<string>();
    for (const p of L.parcels) {
      const key = `${p.b}:${p.j}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
      const am = (p.a0 + p.a1) / 2,
        rr = W.ringR(am);
      expect(p.r1 <= rr - W.RIVER_HALF_W || p.r0 >= rr + W.RIVER_HALF_W).toBe(true);
    }
    expect(L.parcels.length).toBeGreaterThan(150); // REVISI v32: sektor depan tembok kini pasir gurun (tanpa ladang)
  });
  it("jalan prosesi arena → Gerbang Ishtar menyambung (tanah = jalan, tanpa potongan)", () => {
    for (let d = W.GATE_D - 60; d < W.GATE_D; d += 4) {
      const x = W.CDX * d,
        z = W.CDZ * d;
      if (W.riverDist(x, z) < W.RIVER_HALF_W + 2) continue;
      expect(Math.abs(W.urukSurfaceY(x, z) - W.groundY(x, z))).toBeLessThan(0.05);
    }
  });
  it("4 kolam taman istana berair & tidak menutup jalur jembatan parit", () => {
    for (const p of W.POOLS.slice(2)) {
      expect(W.cityWater((p.f0 + p.f1) / 2, (p.s0 + p.s1) / 2)).toBe(true);
      expect(Math.min(Math.abs(p.f0), Math.abs(p.f1))).toBeGreaterThan(W.MOAT.bridgeW + 2);
    }
  });
});