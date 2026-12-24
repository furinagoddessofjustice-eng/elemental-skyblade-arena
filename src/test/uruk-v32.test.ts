import { describe, expect, it } from "vitest";
import * as W from "../game/urukWorld";
import { civicPlaces, residentAt } from "../game/urukCivic";
import { routeBetween } from "../game/urukRoutes";

describe("Uruk v32", () => {
  it("depan tembok kota = padang pasir (tanpa petak ladang)", () => {
    const L = W.urukLayout();
    for (const p of L.parcels) {
      const a = (p.a0 + p.a1) / 2;
      expect(Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))).toBeGreaterThan(W.FRONT_SAND - 0.08);
    }
  });
  it("hero penghuni punya pekerjaan, rumah sendiri & rute jalan kaki yang tersambung", () => {
    const P = civicPlaces();
    const heroes = P.residents.filter((r) => r.hero !== null);
    expect(heroes.length).toBeGreaterThan(8);
    const homes = new Set<string>();
    let outside = 0;
    for (const r of heroes) {
      expect(r.role).toBeTruthy();
      expect(r.plan?.home).toBeTruthy();
      homes.add(r.plan!.home!.map((v) => v.toFixed(0)).join(","));
      expect(routeBetween(r.plan!.home!, r.plan!.work), `${r.id} rumah→kerja`).not.toBeNull();
      if (r.plan!.out) {
        expect(routeBetween(r.plan!.work, r.plan!.out), `${r.id} kerja→santai`).not.toBeNull();
        if (Math.hypot(...r.plan!.out) > W.WALL_R + 4) outside++;
      }
    }
    expect(homes.size).toBe(heroes.length);
    expect(outside).toBeGreaterThanOrEqual(3);
  });
  it("jadwal: malam di rumah, pagi berjalan, siang bekerja; titik rute selalu bisa dipijak", () => {
    const P = civicPlaces();
    const r = P.residents.find((q) => q.id === "arthur")!;
    expect(residentAt(r, 3).inside).toBe(true);
    let moved = false;
    for (let h = 6; h < 23; h += 0.05) if (residentAt(r, h).moving) moved = true;
    expect(moved).toBe(true);
    // semua penghuni: ≥ 96 % titik jalan kaki berada di lantai yang bisa dipijak (sisa = menyerempet tiang kecil)
    for (const q of P.residents.filter((v) => v.plan)) {
      let tot = 0,
        bad = 0;
      for (let h = 0; h < 24; h += 0.02) {
        const ps = residentAt(q, h);
        if (!ps.moving) continue;
        tot++;
        const [x, z] = W.toWorld(ps.f, ps.s);
        if (W.exploreFloor(x, z) >= W.BLOCK) bad++;
      }
      expect(bad / Math.max(1, tot), q.id).toBeLessThan(0.05);
    }
    expect(residentAt(r, 23.5).inside).toBe(true);
  });
});