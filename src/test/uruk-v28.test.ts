import { beforeEach, describe, expect, it } from "vitest";
import {
  CIVIC,
  civicAct,
  civicOptions,
  civicPlaces,
  civicStep,
  fishCast,
  newCivic,
  riverYaw,
  setCivicCrowd,
  type CivicState,
} from "../game/urukCivic";
import {
  BLOCK,
  HOMES,
  HOME_Y,
  exploreFloor,
  homeWorld,
  ringR,
  RIVER_HALF_W,
  toLocal,
  toWorld,
} from "../game/urukWorld";

const step = (c: CivicState, x: number, z: number, dt = 1 / 30) =>
  civicStep(c, { x, z, yaw: 0, y: 0, attack: false, skill: false, now: 1000 }, dt);
const W = (p: [number, number]) => toWorld(p[0], p[1]);

describe("REVISI v28 — Jelajah Uruk: rumah 2 tier, quest harian, mancing", () => {
  beforeEach(() => {
    localStorage.clear();
    setCivicCrowd([], 0);
  });

  it("titik interior kedua rumah bisa dipijak di lantai HOME_Y, perabot padat", () => {
    for (const H of HOMES) {
      for (const p of [[H.spawn.u, H.spawn.v], H.bedAt, H.seatAt, H.exitAt] as [number, number][]) {
        const [x, z] = homeWorld(H, p[0], p[1]);
        expect(exploreFloor(x, z)).toBe(HOME_Y);
      }
      const b = H.solid[0]!;
      const [x, z] = homeWorld(H, (b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2);
      expect(exploreFloor(x, z)).toBe(BLOCK);
      // dinding: di luar ruang tertutup
      const [wx, wz] = homeWorld(H, H.hx + 0.2, 0);
      expect(exploreFloor(wx, wz)).toBe(BLOCK);
    }
  });

  it("masuk rumah biasa → keluar lagi ke pintu luar, dengan layar transisi ±0.8 dtk", () => {
    const c = newCivic();
    const P = civicPlaces();
    const [sx, sz] = W(P.seller);
    c.gold = CIVIC.housePrice;
    civicAct(c, "buy", sx, sz);
    const [dx, dz] = W(P.door);
    expect(civicOptions(c, dx, dz).some((o) => o.id === "home:enter")).toBe(true);
    civicAct(c, "home:enter", dx, dz);
    expect(step(c, dx, dz).lock).toBe(true);
    for (let i = 0; i < 30; i++) step(c, dx, dz);
    expect(c.home).toBe(1);
    expect(c.trans).toBeNull();
    const H = HOMES[0]!;
    const [ex, ez] = homeWorld(H, H.exitAt[0], H.exitAt[1]);
    expect(civicOptions(c, ex, ez).some((o) => o.id === "home:exit")).toBe(true);
    civicAct(c, "home:exit", ex, ez);
    let tele: [number, number] | null = null;
    for (let i = 0; i < 30; i++) tele = step(c, ex, ez).tele ?? tele;
    expect(c.home).toBe(0);
    expect(tele).toEqual([dx, dz]);
  });

  it("rumah mewah terkunci tanpa reputasi tinggi, bisa dibeli & dimasuki bila cukup", () => {
    const c = newCivic();
    const P = civicPlaces();
    const [sx, sz] = W(P.seller);
    c.house = true;
    c.gold = CIVIC.luxPrice + 10;
    c.rep = CIVIC.luxRep - 1;
    const lock = civicOptions(c, sx, sz).find((o) => o.label.includes("RUMAH MEWAH"));
    expect(lock?.id).toBe("none");
    expect(lock?.label).toContain("REPUTASI");
    expect(civicAct(c, "buy:lux", sx, sz)).toBeNull();
    expect(c.lux).toBe(false);
    c.rep = CIVIC.luxRep;
    civicAct(c, "buy:lux", sx, sz);
    expect(c.lux).toBe(true);
    expect(c.gold).toBe(10);
    expect(CIVIC.luxPrice).toBeGreaterThanOrEqual(2500);
    expect(CIVIC.luxPrice).toBeLessThanOrEqual(3500);
    const [lx, lz] = W(P.doorLux);
    expect(civicOptions(c, lx, lz).some((o) => o.id === "home:lux")).toBe(true);
    civicAct(c, "home:lux", lx, lz);
    for (let i = 0; i < 30; i++) step(c, lx, lz);
    expect(c.home).toBe(2);
  });

  it("semua quest harian baru memberi shekel + reputasi sekali per hari", () => {
    for (const id of ["bakery", "letter", "water", "torch", "weave"] as const) {
      const c = newCivic();
      // REVISI v37: pemberi quest hanya ada di jam kerjanya (penjaga obor 16–22, lainnya siang) → 18.00 / 10.00
      c.dayT = ((id === "torch" ? 12 : 4) / 24) * CIVIC.dayLen;
      const q = civicPlaces().quests.find((d) => d.id === id)!;
      const [gx, gz] = W(q.at);
      expect(civicOptions(c, gx, gz).some((o) => o.id === `quest:${id}`)).toBe(true);
      civicAct(c, `quest:${id}`, gx, gz);
      for (const s of q.steps) {
        const [x, z] = W(s);
        for (let i = 0; i < 30 * (q.workT + 1); i++) step(c, x, z);
      }
      const g0 = c.gold,
        r0 = c.rep;
      step(c, gx, gz);
      expect(c.gold, id).toBe(g0 + q.reward);
      expect(c.rep).toBeGreaterThan(r0);
      expect(civicOptions(c, gx, gz).some((o) => o.id === `quest:${id}`)).toBe(false);
    }
  });

  it("quest Siduri: talam ke prajurit jaga LUAR (di bawah teras istana), tanpa syarat naik ke atas", () => {
    const q = civicPlaces().quests.find((d) => d.id === "siduri")!;
    expect(q.top).toBeFalsy();
    for (const s of q.steps) {
      const [x, z] = W(s);
      expect(exploreFloor(x, z)).toBeLessThan(BLOCK);
      expect(exploreFloor(x, z)).toBeLessThan(10);
    }
  });

  it("mancing: badan menghadap tengah sungai & pelampung jatuh di air", () => {
    const q = civicPlaces().quests.find((d) => d.id === "fisher")!;
    for (const s of q.steps) {
      const [x, z] = W(s);
      const [px, , pz] = fishCast(x, z);
      const [f, sv] = toLocal(px, pz);
      const r = Math.hypot(f, sv),
        rr = ringR(Math.atan2(sv, f));
      expect(Math.abs(r - rr)).toBeLessThan(RIVER_HALF_W);
      const yaw = riverYaw(x, z);
      const dir = Math.atan2(px - x, pz - z);
      expect(Math.abs(Math.atan2(Math.sin(yaw - dir), Math.cos(yaw - dir)))).toBeLessThan(0.05);
    }
    const c = newCivic();
    c.dayT = (4 / 24) * CIVIC.dayLen; // REVISI v37: 10.00 — Nelayan Adapa bekerja 07.00–17.00
    const [gx, gz] = W(q.at);
    civicAct(c, "quest:fisher", gx, gz);
    const [x, z] = W(q.steps[0]!);
    const out = step(c, x, z);
    expect(out.face).toBeCloseTo(riverYaw(x, z), 5);
  });
});