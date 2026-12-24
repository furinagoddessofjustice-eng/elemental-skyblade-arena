import { describe, expect, it } from "vitest";
import * as W from "../game/urukWorld";

describe("Uruk v34 — ladang depan, kolam oase, pelabuhan ikan", () => {
  it("ladang gandum kembali di DEPAN kota (bukan hanya belakang), koridor jalan prosesi tetap pasir", () => {
    const LY = W.urukLayout();
    const front = LY.parcels.filter((p) => Math.abs((p.a0 + p.a1) / 2) < 1.15);
    expect(front.length).toBeGreaterThan(20);
    for (const p of LY.parcels) expect(Math.abs((p.a0 + p.a1) / 2)).toBeGreaterThan(W.FRONT_SAND - 0.05);
  });
  it("tidak ada petak ladang yang kelewat ke lereng / air sungai", () => {
    const LY = W.urukLayout();
    for (const p of LY.parcels)
      for (const q of [p.r0 + 1, (p.r0 + p.r1) / 2, p.r1 - 1])
        for (const a of [p.a0 + 0.004, (p.a0 + p.a1) / 2, p.a1 - 0.004]) {
          const [x, z] = W.toWorld(Math.cos(a) * q, Math.sin(a) * q);
          expect(W.riverDist(x, z)).toBeGreaterThan(W.RIVER_HALF_W + 9);
        }
  });
  it("air kolam oase tidak tertimbun tanah (permukaan air utuh)", () => {
    for (const p of W.PONDS) {
      const px = Math.cos(p.a) * p.d,
        pz = Math.sin(p.a) * p.d;
      let above = 0,
        n = 0;
      for (let i = 0; i < 24; i++)
        for (let j = 1; j <= 6; j++) {
          const a = (i / 24) * Math.PI * 2,
            rr = ((p.r + 6) * j) / 6.2;
          const x = px + Math.cos(a) * rr * W.POND_SX,
            z = pz + Math.sin(a) * rr;
          n++;
          if (W.urukSurfaceY(x, z) > -0.4) above++;
        }
      expect(above / n).toBeLessThan(0.02);
    }
  });
  it("pelabuhan ikan: dermaga kayu bisa diinjak di atas air, lapak & gudang padat", () => {
    const H = W.harborFrame();
    const [qx, qz] = W.harborPoint((H.quay.u0 + H.quay.u1) / 2 - 2, 0);
    expect(W.exploreFloor(qx, qz)).toBeCloseTo(H.quay.top, 2);
    const p = H.piers[0]!;
    const [px, pz] = W.harborPoint(p.u1 - 1, (p.t0 + p.t1) / 2);
    expect(W.riverDist(px, pz)).toBeLessThan(W.RIVER_HALF_W);
    expect(W.exploreFloor(px, pz)).toBeCloseTo(p.top, 2);
    const s = H.solids[2]!;
    const [sx, sz] = W.harborPoint((s.u0 + s.u1) / 2, (s.t0 + s.t1) / 2);
    expect(W.exploreFloor(sx, sz)).toBeGreaterThanOrEqual(W.BLOCK);
  });
});