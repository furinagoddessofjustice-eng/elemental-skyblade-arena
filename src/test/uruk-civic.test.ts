import { beforeEach, describe, expect, it } from "vitest";
import {
  CIVIC,
  CIVIC_KEY,
  civicAct,
  civicBanPush,
  civicHud,
  civicOffense,
  civicOptions,
  civicPlaces,
  civicStep,
  inCity,
  loadCivic,
  newCivic,
  setCivicCrowd,
  type CivicState,
} from "../game/urukCivic";
import { BLOCK, exploreFloor, toLocal, toWorld } from "../game/urukWorld";

const step = (
  c: CivicState,
  x: number,
  z: number,
  o: Partial<{ attack: boolean; skill: boolean; now: number; dt: number; yaw: number }> = {},
) =>
  civicStep(
    c,
    { x, z, yaw: o.yaw ?? 0, y: 0, attack: !!o.attack, skill: !!o.skill, now: o.now ?? 1000 },
    o.dt ?? 1 / 30,
  );

describe("REVISI v26 — kehidupan kota Uruk (simulasi murni)", () => {
  beforeEach(() => {
    localStorage.clear();
    setCivicCrowd([], 0);
  });

  it("semua pemberi quest, titik tugas, penjual rumah & gerbang bisa dipijak", () => {
    const P = civicPlaces();
    expect(P.quests.map((q) => q.id).sort()).toEqual(["farmer", "fisher", "siduri", "vendor"]);
    const pts: [number, number][] = [
      P.seller,
      P.door,
      P.gateIn,
      P.gateOut,
      ...P.quests.flatMap((q) => [q.at, ...q.steps]),
    ];
    for (const p of pts) {
      const [x, z] = toWorld(p[0], p[1]);
      expect(exploreFloor(x, z)).toBeLessThan(BLOCK);
    }
    const [sx, sz] = toWorld(P.seller[0], P.seller[1]);
    expect(inCity(sx, sz)).toBe(true);
  });

  it("level 1: memukul warga → penjaga mengejar, menangkap, denda & dilepas di gerbang", () => {
    const c = newCivic();
    c.gold = 100;
    const [x, z] = toWorld(120, 0);
    setCivicCrowd([x + 0.4, z + 1.2], 1); // warga tepat di depan (yaw 0 = +z)
    step(c, x, z, { attack: true });
    expect(c.wanted).toBe(1);
    expect(c.chase).not.toBeNull();
    setCivicCrowd([], 0);
    let tele: [number, number] | null = null;
    for (let i = 0; i < 30 * 30 && !tele; i++) tele = step(c, x, z).tele;
    expect(tele).not.toBeNull();
    expect(c.gold).toBeLessThan(100);
    expect(c.wanted).toBe(0);
  });

  it("level 2 → 3: melawan berulang memanggil Enkidu lalu Gilgamesh & larangan 5 menit tersimpan", () => {
    const c = newCivic();
    const [x, z] = toWorld(120, 0);
    for (let k = 0; k < CIVIC.heatEnkidu; k++) civicOffense(c, "assault", x, z);
    expect(c.wanted).toBe(2);
    expect(c.punish?.by).toBe("enkidu");
    for (let i = 0; i < 20; i++) step(c, x, z);
    step(c, x, z, { skill: true }); // masih melawan saat dirantai
    expect(c.wanted).toBe(3);
    expect(c.punish?.by).toBe("gilgamesh");
    const now = 5_000_000;
    let tele: [number, number] | null = null;
    for (let i = 0; i < 30 * 10 && !tele; i++) tele = step(c, x, z, { now }).tele;
    expect(tele).not.toBeNull();
    expect(c.banUntil).toBe(now + CIVIC.banMs);
    // tersimpan offline & bertahan setelah muat ulang
    const again = newCivic(loadCivic());
    expect(again.banUntil).toBe(now + CIVIC.banMs);
    expect(JSON.parse(localStorage.getItem(CIVIC_KEY)!).banUntil).toBe(now + CIVIC.banMs);
    // tidak bisa masuk tembok selama dilarang; setelah 5 menit bebas lagi
    const [ix, iz] = toWorld(100, 30);
    const push = civicBanPush(again, ix, iz, now + 1000)!;
    expect(push).not.toBeNull();
    expect(Math.hypot(...toLocal(push[0], push[1]))).toBeGreaterThan(230);
    expect(civicBanPush(again, ix, iz, now + CIVIC.banMs + 1)).toBeNull();
    expect(civicHud(again, ix, iz, now).ban).toBe(300);
  });

  it("quest kerja harian memberi shekel sekali per hari, rumah bisa dibeli, tidur ganti hari", () => {
    const c = newCivic();
    const q = civicPlaces().quests.find((d) => d.id === "farmer")!;
    const W = (p: [number, number]) => toWorld(p[0], p[1]);
    const [gx, gz] = W(q.at);
    expect(civicOptions(c, gx, gz).some((o) => o.id === "quest:farmer")).toBe(true);
    civicAct(c, "quest:farmer", gx, gz);
    for (const s of q.steps) {
      const [x, z] = W(s);
      step(c, x, z);
    }
    const g0 = c.gold;
    step(c, gx, gz);
    expect(c.gold).toBe(g0 + q.reward);
    expect(civicOptions(c, gx, gz).some((o) => o.id === "quest:farmer")).toBe(false);
    // beli rumah
    const P = civicPlaces();
    const [sx, sz] = W(P.seller);
    c.gold = CIVIC.housePrice + 5;
    civicAct(c, "buy", sx, sz);
    expect(c.house).toBe(true);
    expect(c.gold).toBe(5);
    expect(loadCivic().house).toBe(true);
    const [dx, dz] = W(P.door);
    const day = c.day;
    civicAct(c, "sleep", dx, dz);
    let slept = false;
    for (let i = 0; i < 30 * 4; i++) slept = step(c, dx, dz).slept || slept;
    expect(slept).toBe(true);
    expect(c.day).toBe(day + 1);
    // hari baru → quest petani tersedia lagi
    expect(civicOptions(c, gx, gz).some((o) => o.id === "quest:farmer")).toBe(true);
    civicAct(c, "sit", dx, dz);
    expect(step(c, dx, dz).lock).toBe(true);
    civicAct(c, "stand", dx, dz);
    expect(c.mode).toBe("walk");
  });
});