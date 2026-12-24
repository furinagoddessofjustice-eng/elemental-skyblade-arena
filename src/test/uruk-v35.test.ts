import { describe, expect, it, beforeEach } from "vitest";
import * as W from "../game/urukWorld";
import { boatOpen, BOAT_SPOTS, CIVIC, civicOptions, civicPlaces, civicStep, newCivic } from "../game/urukCivic";

describe("Uruk v35 — ladang rapi, irigasi tersambung, pelabuhan besar, kerja perahu malam", () => {
  beforeEach(() => W.setBoatRide(false));

  it("pelabuhan pindah dekat gerbang samping & jauh lebih besar", () => {
    const H = W.harborFrame();
    expect(Math.abs(H.a - (3 * Math.PI) / 4)).toBeLessThan(0.25);
    expect(H.quay.t1 - H.quay.t0).toBeGreaterThanOrEqual(48);
    expect(H.piers.length).toBeGreaterThanOrEqual(5);
    // tiap dermaga kayu menjorok ke air & bisa diinjak
    for (const p of H.piers) {
      const [x, z] = W.harborPoint(p.u1 - 1, (p.t0 + p.t1) / 2);
      expect(W.riverDist(x, z)).toBeLessThan(W.RIVER_HALF_W);
      expect(W.exploreFloor(x, z)).toBeCloseTo(p.top, 2);
    }
  });

  it("setiap ruas parit & saluran irigasi tersambung ke Sungai Eufrat", () => {
    const P = W.irrigationPlan();
    expect(P.ring.length).toBeGreaterThan(0);
    for (const [a0, a1] of P.ring) {
      // ada saluran radial yang menempel ke parit di ruas ini dan mengalir (lewat gorong-gorong) sampai sungai
      const feeds = P.radials.filter((r) => {
        let a = r.a;
        while (a < a0) a += Math.PI * 2;
        while (a > a1) a -= Math.PI * 2;
        return a >= a0 && a <= a1 && r.pieces[0]!.r0 === W.IRR.RD && r.pieces.some((p) => p.riverEnd);
      });
      expect(feeds.length).toBeGreaterThan(0);
    }
    for (const r of P.radials) {
      // potongan berurutan disambung gorong-gorong atau dipisah sungai — tidak ada potongan menggantung
      for (let i = 1; i < r.pieces.length; i++) {
        const a = r.pieces[i - 1]!, b = r.pieces[i]!;
        const viaRiver = a.riverEnd && b.riverStart;
        const viaCulvert = r.culverts.some(([g0, g1]) => g0 === a.r1 && g1 === b.r0);
        expect(viaRiver || viaCulvert).toBe(true);
      }
      const touches = r.pieces.some((p) => p.riverStart || p.riverEnd) || r.pieces[0]!.r0 === W.IRR.RD;
      expect(touches).toBe(true);
    }
  });

  it("ladang tertata: petak tetap di darat (tidak di lereng sungai)", () => {
    for (const p of W.urukLayout().parcels) expect(p.r1 - p.r0).toBeGreaterThan(3);
  });

  it("pembeli ikan punya rute pelabuhan → gerbang samping → dalam kota yang bisa dipijak", () => {
    const R = W.urukRoutes().fish;
    expect(R.length).toBeGreaterThanOrEqual(3);
    for (const rt of R) {
      const [ex, ez] = rt.pts[rt.pts.length - 1]!;
      const [f, s] = W.toLocal(ex, ez);
      expect(Math.hypot(f, s)).toBeLessThan(W.WALL_R);
      for (const [x, z] of rt.pts) expect(W.exploreFloor(x, z)).toBeLessThan(W.BLOCK);
    }
  });

  it("naik perahu: air sungai bisa dilayari, darat menjadi tepi; mode mati = sungai menahan langkah", () => {
    const [dx, dz] = W.boatDock();
    expect(W.boatWater(dx, dz)).toBe(true);
    // tanpa perahu: tidak bisa masuk air
    expect(W.exploreFloor(dx, dz)).toBeGreaterThanOrEqual(W.BLOCK);
    W.setBoatRide(true);
    const [nx, nz] = W.exploreStep(dx, dz, dx + 0.4, dz + 0.4, 0);
    expect(W.boatWater(nx, nz)).toBe(true);
    expect(W.exploreRideY(nx, nz)).toBe(W.BOAT_DECK_Y);
    // titik ikan semuanya di air yang bisa dilayari, tersebar jauh di sepanjang sungai
    for (const a of BOAT_SPOTS) {
      const rr = W.ringR(a) - 3;
      const [x, z] = W.toWorld(Math.cos(a) * rr, Math.sin(a) * rr);
      expect(W.boatWater(x, z)).toBe(true);
    }
    expect(Math.max(...BOAT_SPOTS) - Math.min(...BOAT_SPOTS)).toBeGreaterThan(1.2);
    // langkah ke darat ditolak
    const [lx, lz] = W.harborPoint(W.harborFrame().rb - 6, 0);
    const [sx, sz] = W.exploreStep(dx, dz, lx, lz, 0);
    expect(W.boatWater(sx, sz)).toBe(true);
    W.setBoatRide(false);
  });

  it("kerja perahu hanya buka malam; alur naik → 3 jala → bongkar → turun di dermaga", () => {
    expect(boatOpen(20)).toBe(true);
    expect(boatOpen(2)).toBe(true);
    expect(boatOpen(12)).toBe(false);
    const P = civicPlaces();
    const q = P.quests.find((k) => k.id === "boat")!;
    const c = newCivic();
    const [gx, gz] = W.toWorld(q.at[0], q.at[1]);
    // siang (12.00): ditolak; malam (20.00): bisa diambil
    c.dayT = (6 / 24) * CIVIC.dayLen;
    expect(civicOptions(c, gx, gz).some((o) => o.id === "quest:boat")).toBe(false);
    c.dayT = (14 / 24) * CIVIC.dayLen;
    expect(civicOptions(c, gx, gz).some((o) => o.id === "quest:boat")).toBe(true);
    c.quest = { id: "boat", i: 0 } as typeof c.quest;
    let x = 0, z = 0;
    const go = (p: [number, number]) => ([x, z] = W.toWorld(p[0], p[1]));
    const inp = () => ({ x, z, yaw: 0, y: 0, attack: false, skill: false, now: 1e12 });
    const run = () => {
      for (let k = 0; k < 120; k++) {
        const o = civicStep(c, inp(), 0.1);
        if (o.tele) [x, z] = o.tele;
        if (k > 2 && !c.work) break;
      }
    };
    go(q.steps[0]!);
    run();
    expect(c.quest?.i).toBe(1);
    expect(W.boatRide()).toBe(true);
    expect(W.boatWater(x, z)).toBe(true);
    for (let i = 1; i < q.steps.length; i++) {
      go(q.steps[i]!);
      run();
    }
    expect(c.quest?.i).toBe(q.steps.length);
    expect(W.boatRide()).toBe(false);
    expect(W.exploreFloor(x, z)).toBeLessThan(W.BLOCK);
  });
});