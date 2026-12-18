// Pasif Ea Terbangun + energi Ea, dan Arena Latihan (samsak & duel Enkidu).
import { describe, expect, it } from "vitest";
import { createGame, practiceStats, setPracticeMode, startGame, startPractice, step, type Game, type Input } from "../game/engine";
import { ENKIDU_BOSS, GIL_EA, PRACTICE_R, PRACTICE_STAGE, arenaEdgeR, worldArena, PRACTICE_ARENA } from "../game/rules";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
function run(g: Game, input: Input, seconds: number) { for (let i = 0; i < Math.ceil(seconds * 60); i++) step(g, input, 1 / 60); }
function practice(mode: "dummy" | "duel") {
  const g = createGame(); startPractice(g, mode);
  g.party = [4, 1, 3]; g.active = 4; g.heroLocked = g.heroLocked.map(() => false);
  const input = idle(); run(g, input, 1.2);
  return { g, input, enk: () => g.enemies.find((e) => e.boss === ENKIDU_BOSS && !e.dead)! };
}
describe("Ea Terbangun", () => {
  it("serangan dasar Ea mengisi energi; Q baru jalan saat energi penuh", () => {
    const g = createGame(); startGame(g);
    const input = idle(); run(g, input, 2.5);
    g.party = [4, 1, 3]; g.active = 4; g.waveT = 999; g.p.iframe = 999;
    g.enemies.forEach((e) => { e.hp = e.maxHp = 1e9; e.speed = 0; e.x = 0; e.z = 2.5; e.atkCd = 999; });
    g.p.x = 0; g.p.z = 0; g.p.yaw = 0;
    g.gilEaKey = true; g.gilEaEnergy = 0; g.heroes[4]!.qCd = 0;
    input.burst = true; step(g, input, 1 / 60); input.burst = false;
    expect(g.ea).toBeFalsy();
    input.attack = true; run(g, input, 3); input.attack = false; run(g, input, 0.8);
    expect(g.gilEaEnergy ?? 0).toBeGreaterThan(0);
    expect((g.gilEaHits ?? []).length).toBeGreaterThan(0);
    g.gilEaEnergy = GIL_EA.max;
    input.burst = true; step(g, input, 1 / 60); input.burst = false;
    expect(g.ea).toBeTruthy();
    expect(g.gilEaEnergy).toBe(0);
  });
});
describe("Arena Latihan", () => {
  it("arena oasis 5× lebih luas dan terpisah dari story", () => {
    expect(arenaEdgeR(PRACTICE_STAGE)).toBe(PRACTICE_R);
    expect(worldArena(PRACTICE_STAGE)).toBe(PRACTICE_ARENA);
  });
  it("samsak: damage tercatat, HP Enkidu tetap penuh, tidak menyerang", () => {
    const { g, input, enk } = practice("dummy");
    const e = enk();
    g.p.x = e.x; g.p.z = e.z + 2.5; g.p.yaw = Math.PI;
    input.attack = true; run(g, input, 4); input.attack = false; run(g, input, 0.5);
    const s = practiceStats(g)!;
    expect(s.total).toBeGreaterThan(0);
    expect(s.hits).toBeGreaterThan(0);
    expect(s.dps).toBeGreaterThan(0);
    expect(enk().hp).toBe(enk().maxHp);
    expect(g.hp).toBe(g.maxHp);
    expect(g.wave).toBe(PRACTICE_STAGE);
  });
  it("duel: Enkidu memakai skill dan HP-nya berkurang", () => {
    const { g, input, enk } = practice("dummy");
    setPracticeMode(g, "duel");
    run(g, input, 0.2);
    g.p.iframe = 999;
    const kinds = new Set<number>();
    for (let i = 0; i < 60 * 40; i++) { step(g, input, 1 / 60); const k = g.practice!.enk.sk?.k; if (k !== undefined) kinds.add(k); if (g.phase !== "playing") break; }
    expect(kinds.size).toBeGreaterThanOrEqual(3);
    expect(kinds.has(5)).toBe(true);
    const e = enk(); g.p.x = e.x; g.p.z = e.z + 2.5;
    const hp0 = e.hp + (e.lives - 1) * e.maxHp;
    input.attack = true; run(g, input, 3); input.attack = false;
    const e2 = enk();
    expect(e2.hp + (e2.lives - 1) * e2.maxHp).toBeLessThan(hp0);
    expect(e2.maxHp).toBeGreaterThan(200000);
  });
});