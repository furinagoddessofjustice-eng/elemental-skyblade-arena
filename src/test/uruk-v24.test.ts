// REVISI v24: regresi Uruk — zonk tangga kembar, garis sambungan teras, kolam berbingkai, sungai lurus di jembatan
// utama & ladang gandum di padang pasir.
import { describe, expect, it } from "vitest";
import * as W from "@/game/urukWorld";

describe("Uruk v24", () => {
  it("tepi teras tidak punya garis sambungan yang terbaca tanah", () => {
    for (const f of [30, 40, 50])
      for (let s = -40; s <= 40; s += 0.5) {
        const [x, z] = W.toWorld(f, s);
        const y = W.exploreFloor(x, z);
        if (y >= W.BLOCK) continue;
        expect(y).toBeGreaterThan(W.CY + 5);
      }
  });
  it("pemain tidak pernah terjun lebih dari MAX_DROP di kompleks istana (pagar anti-zonk)", () => {
    let worst = 0;
    for (let f = -120; f <= 120; f += 1.3)
      for (let s = -120; s <= 120; s += 1.3) {
        const [ox, oz] = W.toWorld(f, s);
        const y0 = W.exploreFloor(ox, oz);
        if (y0 >= W.BLOCK || y0 < W.CY + 2) continue;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const [nx, nz] = W.exploreStep(ox, oz, ox + Math.cos(a) * 0.6, oz + Math.sin(a) * 0.6, y0);
          const y1 = W.exploreFloor(nx, nz);
          worst = Math.max(worst, y0 - y1);
        }
      }
    expect(worst).toBeLessThanOrEqual(W.MAX_DROP + 1e-6);
  });
  it("sungai memotong jalan prosesi tegak lurus di jembatan utama (simetris)", () => {
    expect(W.ringR(0)).toBeCloseTo(W.RIVER_RING, 6);
    expect(Math.abs(W.ringR(0.03) - W.ringR(-0.03))).toBeLessThan(1e-6);
    expect(Math.abs(W.ringR(0.04) - W.RIVER_RING)).toBeLessThan(1e-6);
  });
  it("kolam istana berbingkai: air memblok, bibir bisa dipijak", () => {
    const p = W.POOLS[0]!;
    const [x, z] = W.toWorld((p.f0 + p.f1) / 2, (p.s0 + p.s1) / 2);
    expect(W.exploreFloor(x, z)).toBeGreaterThanOrEqual(W.BLOCK);
    const [rx, rz] = W.toWorld((p.f0 + p.f1) / 2, p.s1 + W.POOL_RIM / 2);
    expect(W.exploreFloor(rx, rz)).toBeCloseTo(W.POOL_RIM_TOP, 3);
  });
  it("semua petak ladang ditanami gandum", () => {
    const L = W.urukLayout();
    expect(L.parcels.length).toBeGreaterThan(150); // REVISI v32: sektor depan tembok kini pasir gurun (tanpa ladang)
    for (const p of L.parcels) expect(p.kind === 0 || p.kind === 1).toBe(true);
  });
});