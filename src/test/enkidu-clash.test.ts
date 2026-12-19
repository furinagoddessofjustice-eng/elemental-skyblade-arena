import { describe, expect, it, vi, afterEach } from "vitest";
import {
  createGame,
  practiceCast,
  practiceClash,
  practiceClashPress,
  setPracticeMode,
  startPractice,
  step,
  type Input,
} from "../game/engine";
import { ENKIDU } from "../game/rules";

const idle = (): Input => ({
  mx: 0,
  my: 0,
  camYaw: 0,
  attack: false,
  skill: false,
  burst: false,
  dash: false,
  switchTo: -1,
});
afterEach(() => vi.restoreAllMocks());
function gym(gil = true) {
  const g = createGame();
  g.party = gil ? [4, 0, 1] : [0, 1, 2];
  startPractice(g, "duel");
  g.active = gil ? 4 : 0;
  setPracticeMode(g, "duel");
  const e = g.enemies.find((x) => x.boss === 10);
  if (!e) throw new Error("no enkidu");
  e.spawnT = 0;
  g.practice!.ai = "passive";
  return { g, e };
}
const run = (g: ReturnType<typeof createGame>, s: number) => {
  for (let i = 0; i < Math.round(s * 60); i++) step(g, idle(), 1 / 60);
};

describe("Enkidu Age of Babylon & live chains", () => {
  it("Age of Babylon releases one projectile per portal per wave, rising before chasing", () => {
    const { g } = gym();
    practiceCast(g, 1);
    run(g, ENKIDU.s1.warn * 1.6 + 0.05);
    const k = g.practice!.enk;
    const pts = k.sk?.pts ?? [];
    expect(pts.length).toBe(ENKIDU.s1.portalsGil + ENKIDU.s1.backGil);
    expect(k.bolts.length).toBe(pts.length);
    const ground = k.bolts.find((b) => b.ny === 1 && b.t > 0.05 && b.t < b.rise);
    if (ground) {
      expect(ground.y).toBeGreaterThan(ground.oy);
      expect(Math.hypot(ground.x - ground.ox, ground.z - ground.oz)).toBeLessThan(0.01);
    }
  });
  it("chains fade before their portal closes and are then removed", () => {
    const { g } = gym();
    practiceCast(g, 4);
    run(g, 0.5);
    const k = g.practice!.enk;
    expect(k.bolts.length).toBeGreaterThan(0);
    expect(k.bolts.every((b) => b.kind === 0)).toBe(true);
    k.bolts.forEach((b) => (b.end = 0));
    run(g, ENKIDU.boltFade.chainFade + ENKIDU.boltFade.portalFade + 0.2);
    expect(k.bolts.length).toBe(0);
  });
  it("homing bolts also hit an airborne player", () => {
    const { g } = gym();
    g.p.y = 12;
    const k = g.practice!.enk;
    k.bolts.push({
      kind: 0,
      v: 0,
      ox: g.p.x,
      oy: 0,
      oz: g.p.z + 3,
      nx: 0,
      ny: 1,
      nz: 0,
      x: g.p.x,
      y: 0,
      z: g.p.z + 3,
      vx: 0,
      vy: 0,
      vz: 0,
      t: 0,
      rise: 0.1,
      rh: 2,
      sp: 30,
      turn: 6,
      life: 3,
      dmg: 0.5,
      r: 1.5,
      stabs: 1,
      pull: 0,
      bind: false,
      end: -1,
      own: true,
      pr: 1,
      stuck: false,
      tr: [],
      trT: 0,
    });
    g.p.iframe = 0;
    const hp = g.hp;
    for (let i = 0; i < 90 && g.hp === hp; i++) {
      g.p.y = 12;
      step(g, idle(), 1 / 60);
    }
    expect(g.hp).toBeLessThan(hp);
  });
});

describe("Gilgamesh vs Enkidu power clash", () => {
  it("only Gilgamesh can start it", () => {
    const { g } = gym(false);
    expect(practiceClash(g)).toBe(false);
  });
  it("runs challenge → Gate vs Age → Enuma challenge → Enuma clash → explosion", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { g, e } = gym();
    expect(practiceClash(g)).toBe(true);
    const c = () => g.practice!.clash;
    expect(c()?.ph).toBe(0);
    practiceClashPress(g);
    expect(c()?.ph).toBe(1);
    run(g, ENKIDU.clash.rise);
    expect(g.p.y).toBeGreaterThan(ENKIDU.clash.height * 0.9);
    // adu Gate vs Age SEIMBANG → baru lanjut ke Enuma Elish
    run(g, ENKIDU.clash.gate + 0.55);
    c()!.score = 0;
    c()!.bal = 0;
    run(g, 0.15);
    expect(c()?.ph).toBe(2);
    practiceClashPress(g);
    expect(c()?.ph).toBe(3);
    // tanpa menekan: Enkidu unggul tarik-ulur → Gilgamesh yang tertusuk & kehilangan 60% HP, Enkidu utuh
    const hp = e.hp,
      ghp = g.hp;
    run(g, ENKIDU.clash.charge + ENKIDU.clash.push + 0.1);
    expect(c()?.ph).toBe(5);
    expect(c()?.win).toBe(-1);
    run(g, ENKIDU.clash.pierce + 0.1);
    expect(e.hp).toBe(hp);
    expect(g.hp).toBeLessThan(ghp * 0.5);
    run(g, ENKIDU.clash.boom + 0.1);
    expect(c()).toBeNull();
    expect(g.p.y).toBeLessThan(1);
  });
  it("mashing wins the clash: Enkidu loses 60% of a bar, Gilgamesh untouched", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { g, e } = gym();
    expect(practiceClash(g)).toBe(true);
    const c = () => g.practice!.clash;
    practiceClashPress(g);
    const mash = (sec: number) => {
      for (let i = 0; i < sec * 60; i++) {
        if (i % 6 === 0) practiceClashPress(g);
        step(g, idle(), 1 / 60);
      }
    };
    mash(ENKIDU.clash.rise + ENKIDU.clash.gate + 0.55);
    c()!.score = 0;
    c()!.bal = 0;
    run(g, 0.15);
    expect(c()?.ph).toBe(2);
    practiceClashPress(g);
    expect(c()?.ph).toBe(3);
    const hp = e.hp,
      ghp = g.hp;
    mash(ENKIDU.clash.charge + ENKIDU.clash.push + 0.1);
    expect(c()?.win).toBe(1);
    run(g, ENKIDU.clash.pierce + 0.1);
    expect(e.hp).toBeLessThan(hp - e.maxHp * 0.5);
    expect(g.hp).toBe(ghp);
  });
  it("Gate vs Age: Gilgamesh kalah (tidak menekan) → jatuh terpental & −50% HP, tanpa fase Enuma", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { g, e } = gym();
    expect(practiceClash(g)).toBe(true);
    const c = () => g.practice!.clash;
    practiceClashPress(g);
    const ghp = g.hp,
      ehp = e.hp;
    run(g, ENKIDU.clash.rise + ENKIDU.clash.gate + 0.7);
    expect(c()?.ph).toBe(6);
    expect(c()?.win).toBe(-1);
    run(g, ENKIDU.clash.gobHit + 0.1);
    expect(g.hp).toBeLessThanOrEqual(ghp - g.maxHp * 0.49);
    expect(e.hp).toBeGreaterThanOrEqual(ehp);
    run(g, ENKIDU.clash.gobRes);
    expect(c()).toBeNull();
    expect(g.p.y).toBeLessThan(1);
  });
  it("Gate vs Age: menekan cepat → Gate of Babylon mendominasi, Enkidu −50% HP", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { g, e } = gym();
    expect(practiceClash(g)).toBe(true);
    const c = () => g.practice!.clash;
    practiceClashPress(g);
    for (let i = 0; i < (ENKIDU.clash.rise + ENKIDU.clash.gate + 0.7) * 60; i++) {
      if (i % 3 === 0) practiceClashPress(g);
      step(g, idle(), 1 / 60);
    }
    expect(c()?.ph).toBe(6);
    expect(c()?.win).toBe(1);
    run(g, ENKIDU.clash.gobHit + 0.1);
    expect(e.hp).toBeLessThanOrEqual(e.maxHp * 0.51);
  });
});