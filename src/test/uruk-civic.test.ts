import { beforeEach, describe, expect, it } from "vitest";
import {
  CIVIC,
  CIVIC_KEY,
  civicAct,
  civicBanPush,
  civicHud,
  civicOffense,
  civicOptions,
  civicPalacePush,
  civicPlaces,
  civicStep,
  palaceRestricted,
  inCity,
  loadCivic,
  newCivic,
  setCivicCrowd,
  type CivicState,
} from "../game/urukCivic";
import { BLOCK, HOMES, exploreFloor, homeWorld, toLocal, toWorld } from "../game/urukWorld";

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
    // REVISI v28: + 5 quest harian baru (roti kedai, lempeng surat, air kanal, obor malam, tenun & rempah)
    // REVISI v35: + kerja malam Nelayan Perahu (titik tugas 2..5 ada DI AIR → dicek terpisah di uruk-v35.test.ts)
    expect(P.quests.map((q) => q.id).sort()).toEqual([
      "bakery",
      "boat",
      "farmer",
      "fisher",
      "letter",
      "siduri",
      "torch",
      "vendor",
      "water",
      "weave",
    ]);
    const pts: [number, number][] = [
      P.seller,
      P.door,
      P.doorLux,
      ...P.torches,
      P.gateIn,
      P.gateOut,
      ...P.quests.flatMap((q) => (q.id === "boat" ? [q.at, q.steps[0]!] : [q.at, ...q.steps])),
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
    expect(c.chasers.length).toBe(1);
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
    civicOffense(c, "assault", x, z);
    expect(c.wanted).toBe(1);
    expect(c.chasers.length).toBe(1);
    // pukulan beruntun sesaat tidak langsung melompat tingkat
    civicOffense(c, "assault", x, z);
    expect(c.wanted).toBe(1);
    c.escT = 5;
    civicOffense(c, "assault", x, z);
    expect(c.wanted).toBe(2);
    expect(c.chasers.length).toBeGreaterThan(1);
    expect(c.punish).toBeNull();
    c.escT = 5;
    civicOffense(c, "assault", x, z);
    expect(c.wanted).toBe(2);
    expect(c.punish?.by).toBe("enkidu");
    for (let i = 0; i < 20; i++) step(c, x, z);
    step(c, x, z, { skill: true }); // masih melawan saat dirantai
    expect(c.wanted).toBe(3);
    expect(c.punish?.by).toBe("gilgamesh");
    const now = 5_000_000;
    let tele: [number, number] | null = null;
    for (let i = 0; i < 30 * (CIVIC.gilT + 4) && !tele; i++) tele = step(c, x, z, { now }).tele;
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
    c.dayT = (4 / 24) * CIVIC.dayLen; // REVISI v37: 10.00 — petani sedang bekerja (07.00–16.00)
    const q = civicPlaces().quests.find((d) => d.id === "farmer")!;
    const W = (p: [number, number]) => toWorld(p[0], p[1]);
    const [gx, gz] = W(q.at);
    expect(civicOptions(c, gx, gz).some((o) => o.id === "quest:farmer")).toBe(true);
    civicAct(c, "quest:farmer", gx, gz);
    for (const s of q.steps) {
      const [x, z] = W(s);
      // REVISI v27: tiap titik kerja butuh beberapa detik animasi kerja (memotong gandum, dst.)
      for (let i = 0; i < 30 * (q.workT + 1); i++) step(c, x, z);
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
    // REVISI v28: di pintu → MASUK RUMAH → layar transisi → interior; tidur & duduk HANYA di dalam rumah
    const [dx, dz] = W(P.door);
    expect(civicOptions(c, dx, dz).some((o) => o.id === "sleep")).toBe(false);
    civicAct(c, "home:enter", dx, dz);
    let tele: [number, number] | null = null;
    for (let i = 0; i < 30 * (CIVIC.fadeT + 0.3); i++) tele = step(c, dx, dz).tele ?? tele;
    expect(c.home).toBe(1);
    const H = HOMES[0]!;
    expect(tele).toEqual(homeWorld(H, H.spawn.u, H.spawn.v));
    const [bx, bz] = homeWorld(H, H.bedAt[0], H.bedAt[1]);
    const day = c.day;
    civicAct(c, "sleep", bx, bz);
    let slept = false;
    for (let i = 0; i < 30 * (CIVIC.sleepT + 1.5); i++) slept = step(c, bx, bz).slept || slept;
    expect(slept).toBe(true);
    expect(c.day).toBe(day + 1);
    // hari baru → quest petani tersedia lagi (dicek dari luar: di dalam rumah hanya ada aksi rumah)
    expect(c.done.farmer).not.toBe(c.day);
    expect(civicOptions(c, gx, gz).some((o) => o.id === "quest:farmer")).toBe(false);
    const [cx, cz] = homeWorld(H, H.seatAt[0], H.seatAt[1]);
    civicAct(c, "sit", cx, cz);
    expect(step(c, cx, cz).lock).toBe(true);
    civicAct(c, "stand", cx, cz);
    expect(c.mode).toBe("walk");
  });

  it("REVISI v27: dana awal 1000, istana dijaga (perlu Siduri/panggilan Raja), prestasi reputasi memanggil ke istana", () => {
    const c = newCivic();
    expect(c.gold).toBe(1000);
    // cari titik tangga/teras istana yang dijaga
    let pt: [number, number] | null = null;
    for (let f = 0; f < 80 && !pt; f += 0.5) {
      const [x, z] = toWorld(f, 0);
      if (palaceRestricted(x, z)) pt = [x, z];
    }
    expect(pt).not.toBeNull();
    const [ox, oz] = toWorld(160, 0);
    expect(civicPalacePush(c, ox, oz)).toBeNull();
    const push = civicPalacePush(c, pt![0], pt![1]);
    expect(push).not.toBeNull();
    expect(push!.to).toEqual([ox, oz]);
    // REVISI v28: mengambil quest Siduri TIDAK membuka tangga istana bagi warga berreputasi rendah
    c.quest = { id: "siduri", i: 0 };
    expect(civicPalacePush(c, pt![0], pt![1])).not.toBeNull();
    c.quest = null;
    // "Warga Teladan" (prestasi pertama) → cukup diberi Siduri di kaki tangga, BELUM dipanggil ke singgasana
    const fresh = newCivic({ ...loadCivic(), rep: CIVIC.honors[0].rep, honors: 0 });
    expect(fresh.summon).toBe(false);
    expect(civicPalacePush(fresh, pt![0], pt![1])).not.toBeNull();
    // reputasi tinggi (Sahabat Uruk dst.) → panggilan resmi Raja → boleh naik
    const fam = newCivic({ ...loadCivic(), rep: CIVIC.honors[1].rep, honors: 1 });
    expect(fam.summon).toBe(true);
    expect(civicPalacePush(fam, pt![0], pt![1])).toBeNull();
  });
});