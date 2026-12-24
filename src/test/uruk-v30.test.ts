import { describe, expect, it } from "vitest";
import {
  canSwitchHero,
  entryOf,
  loadRomance,
  relationRows,
  ROM,
  romanceAct,
  romanceFresh,
  romanceOffense,
  romanceOptions,
  ROM_KEY,
  saveRomance,
  stageOf,
  STAGES,
  urukHero,
} from "../game/urukRomance";
import { FIRMAN_HERO } from "../game/rules";
import { createGame, setPracticeExplore, startPractice, step, type Input } from "../game/engine";

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};
const idle = (sw = -1): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: sw });

describe("v30 kunci MC Firman di Uruk", () => {
  it("logika murni: Firman wajib saat Jelajah, bebas di luar", () => {
    expect(urukHero(2, true)).toBe(FIRMAN_HERO);
    expect(urukHero(2, false)).toBe(2);
    expect(canSwitchHero(true)).toBe(false);
    expect(canSwitchHero(false)).toBe(true);
  });
  it("engine: masuk Jelajah → Firman, ganti hero ditolak, keluar → hero semula kembali", () => {
    const g = createGame();
    startPractice(g, "dummy");
    g.active = 5;
    setPracticeExplore(g, true);
    expect(g.active).toBe(FIRMAN_HERO);
    step(g, idle(0), 1 / 60);
    for (let i = 0; i < 100; i++) step(g, idle(), 1 / 60);
    expect(g.active).toBe(FIRMAN_HERO);
    setPracticeExplore(g, false);
    expect(g.active).toBe(5);
  }, 20000);
});

describe("v30 kepercayaan & pacaran", () => {
  it("tingkat Asing → Kenal → Akrab → Dipercaya → Tertarik", () => {
    const s = romanceFresh(),
      e = entryOf(s, "anastasya");
    expect(STAGES).toEqual(["Asing", "Kenal", "Akrab", "Dipercaya", "Tertarik", "Pacaran"]);
    const want = [0, 1, 2, 3, 4];
    ROM.at.forEach((p, i) => {
      e.p = p;
      expect(stageOf(e)).toBe(want[i]);
    });
  });
  it("menggoda orang asing ditolak sopan & mengurangi poin; jeda mencegah spam", () => {
    const s = romanceFresh();
    entryOf(s, "siduri").p = 4;
    const r = romanceAct(s, "siduri", "flirt", 1000, 0);
    expect(r.mood).toBe("refuse");
    expect(entryOf(s, "siduri").p).toBe(2);
    const again = romanceAct(s, "siduri", "flirt", 2000, 0);
    expect(again.ok).toBe(false);
    expect(entryOf(s, "siduri").p).toBe(2);
    expect(romanceAct(s, "siduri", "flirt", 1000 + ROM.cd.flirt * 1000 + 1, 0).ok).toBe(true);
  });
  it("hadiah memakai shekel; tanpa uang gagal", () => {
    const s = romanceFresh();
    expect(romanceAct(s, "ninsun", "gift", 0, 10).ok).toBe(false);
    const r = romanceAct(s, "ninsun", "gift", 0, 100);
    expect(r.ok).toBe(true);
    expect(r.cost).toBe(ROM.giftCost);
    expect(entryOf(s, "ninsun").gifts).toBe(1);
  });
  it("sampai Pacaran hanya bila kepercayaan cukup, lalu opsi kencan muncul", () => {
    const s = romanceFresh(),
      e = entryOf(s, "rukkha");
    e.p = 105;
    expect(romanceOptions(s, "rukkha", 0, 100).some((o) => o.id === "rom:rukkha:confess")).toBe(true);
    expect(romanceAct(s, "rukkha", "confess", 0, 0).ok).toBe(true);
    expect(e.dating).toBe(false); // belum siap
    e.p = ROM.confessAt;
    expect(romanceAct(s, "rukkha", "confess", 60_000, 0).mood).toBe("love");
    expect(stageOf(e)).toBe(5);
    const ids = romanceOptions(s, "rukkha", 60_000, 100).map((o) => o.id);
    expect(ids).toContain("rom:rukkha:date");
    expect(ids).toContain("rom:rukkha:greet");
  });
  it("kriminalitas menurunkan kepercayaan (bukan menaikkan) & bisa memutus pacaran", () => {
    const s = romanceFresh(),
      e = entryOf(s, "rinnedottir");
    e.p = 64;
    e.dating = true;
    const before = entryOf(s, "ninlil").p;
    romanceOffense(s, "rinnedottir");
    expect(e.p).toBe(64 - ROM.offenseNear);
    expect(e.dating).toBe(false);
    expect(entryOf(s, "ninlil").p).toBeLessThanOrEqual(before);
  });
  it("simpan & muat offline (localStorage) utuh, data rusak aman", () => {
    const st = mem(),
      s = romanceFresh();
    entryOf(s, "anastasya").p = 77;
    entryOf(s, "siduri").dating = true;
    saveRomance(s, st);
    expect(st.m.has(ROM_KEY)).toBe(true);
    const back = loadRomance(st);
    expect(entryOf(back, "anastasya").p).toBe(77);
    expect(entryOf(back, "siduri").dating).toBe(true);
    st.setItem(ROM_KEY, "{rusak");
    expect(entryOf(loadRomance(st), "anastasya").p).toBe(0);
    expect(relationRows(back).find((r) => r.id === "siduri")?.stage).toBe("Pacaran");
  });
});

import { civicAct, civicOffense, civicOptions, civicPlaces, newCivic, civicFresh } from "../game/urukCivic";
import { toWorld } from "../game/urukWorld";
describe("v30 penghuni & interaksi sosial di kota", () => {
  it("penghuni playable & wanita kota punya titik di Uruk; mendekat → tombol sosial", () => {
    const R = civicPlaces().residents;
    for (const id of ["anastasya", "rinnedottir", "rukkha", "arthur", "ali", "ghost", "heracles", "capitano", "pierro", "xbalaque"])
      expect(R.some((r) => r.id === id)).toBe(true);
    const c = newCivic(civicFresh());
    const an = R.find((r) => r.id === "anastasya")!;
    // REVISI v32: penghuni kini berjalan sesuai jadwal → datangi posisinya pada jam kota sekarang
    c.dayT = (CIVIC.dayLen * 4) / 24; // 10.00 — sedang bekerja di pasar
    const ps = residentAt(an, civicHour(c));
    const [x, z] = toWorld(ps.f, ps.s);
    const ids = civicOptions(c, x, z).map((o) => o.id);
    expect(ids).toContain("rom:anastasya:talk");
    expect(civicAct(c, "rom:anastasya:talk", x, z)).toMatch(/ANASTASYA/);
    expect(entryOf(c.rom, "anastasya").p).toBeGreaterThan(0);
    const p0 = entryOf(c.rom, "anastasya").p;
    civicOffense(c, "assault", x, z);
    expect(entryOf(c.rom, "anastasya").p).toBeLessThan(p0);
    expect(civicOptions(c, x, z).some((o) => o.id.startsWith("rom:"))).toBe(false); // buronan dijauhi
  });
});

import * as THREE from "three";
import { civicView, residentAt, civicHour, CIVIC } from "../game/urukCivic";
import { createUrukResidents } from "../game/scene/urukResidents";
describe("v30 penghuni scene: dibangun malas & di-cull jarak", () => {
  it("hanya penghuni dekat yang dibangun & tampil", () => {
    const ctx = new Proxy(
      {},
      {
        get: (_t, k) =>
          k === "createRadialGradient" || k === "createLinearGradient"
            ? () => ({ addColorStop() {} })
            : k === "getImageData"
              ? () => ({ data: new Uint8ClampedArray(4) })
              : () => {},
        set: () => true,
      },
    );
    HTMLCanvasElement.prototype.getContext = (() => ctx) as never;
    const res = createUrukResidents();
    civicView.givers = [{ x: 0, z: 0, on: true }];
    civicView.home = 0;
    const an = civicPlaces().residents.find((r) => r.id === "anastasya")!;
    const [x, z] = toWorld(an.at[0], an.at[1]);
    const cam = new THREE.Vector3(x + 4, 3, z + 4);
    civicView.me = [x + 2, z + 2];
    for (let i = 0; i < 4; i++) res.update(i / 60, 1 / 60, cam);
    expect(res.shown()).toBeGreaterThanOrEqual(1);
    expect(res.shown()).toBeLessThan(civicPlaces().residents.length);
    const far = new THREE.Vector3(x + 5000, 3, z);
    res.update(1, 1 / 60, far);
    expect(res.shown()).toBe(0);
    civicView.givers = [];
  }, 20000);
});