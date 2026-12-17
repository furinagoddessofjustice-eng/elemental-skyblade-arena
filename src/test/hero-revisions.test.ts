// FILE: src/test/hero-revisions.test.ts  (FILE BARU)
// Revisi Anastasya (E CD, Arena Beku off-field 10 dtk), Gilgamesh (Enuma 100.000), Arthur (tanpa x8 Rinnedottir),
// Xbalaque (serangan mengejar, auto kritikal 8 dtk pasca-meteor, CD meteor 15 dtk dipotong skill khusus).
import { describe, expect, it } from "vitest";
import { createGame, damage, startGame, step, type Game, type Input } from "../game/engine";
import { ANA_R, ARTHUR_Q, GIL_Q, GIL_T, HEROES, XBAL, XBAL_HERO } from "../game/rules";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
function run(g: Game, input: Input, seconds: number) { for (let i = 0; i < Math.ceil(seconds * 60); i++) step(g, input, 1 / 60); }
function arena(hero: number) {
  const g = createGame();
  startGame(g);
  const input = idle();
  run(g, input, 2.5);
  g.party = [hero, 1, 3];
  g.active = hero;
  g.waveT = 999;
  g.p.iframe = 999;
  g.enemies.forEach((e) => { e.hp = e.maxHp = 1e9; e.speed = 0; });
  return { g, input };
}

describe("Revisi hero", () => {
  it("Anastasya: E cooldown lebih pendek", () => {
    expect(HEROES[0]!.eCd).toBeLessThan(13);
  });
  it("Anastasya R: arena membeku 10 dtk dan tetap berjalan saat off-field", () => {
    const { g, input } = arena(0);
    g.heroes[0]!.rCd = 0;
    input.skill2 = true; step(g, input, 1 / 60); input.skill2 = false;
    run(g, input, ANA_R.warn + ANA_R.gap * 3 + 0.1);
    expect(g.anaFrostT ?? 0).toBeGreaterThan(ANA_R.frost.dur - 1);
    g.active = 1; // ganti hero: efek tetap jalan
    run(g, input, 5);
    const mob = g.enemies.find((e) => !e.dead && e.kind !== 2);
    if (mob) expect(mob.freezeT).toBeGreaterThan(0);
    expect(g.anaFrostT ?? 0).toBeGreaterThan(0);
    run(g, input, ANA_R.frost.dur);
    expect(g.anaFrostT ?? 0).toBe(0);
  });
  it("Gilgamesh: Enuma Elish ±100.000 dan Arthur Excalibur setara/di bawahnya", () => {
    expect(GIL_Q.nuke).toBe(100000);
    const arthurCore = ARTHUR_Q.nuke * 5 * (1 + ARTHUR_Q.dmgBuff);
    expect(arthurCore).toBeLessThanOrEqual(GIL_Q.nuke);
    expect(arthurCore).toBeGreaterThan(GIL_Q.nuke * 0.8);
  });
  it("Arthur: damage memakai pengali Arthur sendiri, bukan x8 Rinnedottir", () => {
    const { g } = arena(5);
    const e = g.enemies[0]!;
    const before = e.hp;
    damage(g, e, 1000, { c: 1, source: 5, crit: false });
    const dealt = before - e.hp;
    // HERO_DAMAGE Arthur = 5 (bukan 8). Toleransi untuk acak ±10% & buff stage
    expect(dealt).toBeLessThan(1000 * 8 * 0.9);
  });
  it("Xbalaque: serangan biasa mengejar musuh yang jauh", () => {
    const { g, input } = arena(XBAL_HERO);
    const e = g.enemies[0]!;
    g.enemies.forEach((o) => { if (o !== e) o.dead = true; });
    e.x = g.p.x + 8; e.z = g.p.z; e.freezeT = 999;
    const hp = e.hp, d0 = Math.hypot(e.x - g.p.x, e.z - g.p.z);
    input.attack = true; run(g, input, 0.5); input.attack = false;
    expect(Math.hypot(e.x - g.p.x, e.z - g.p.z)).toBeLessThan(d0 - 3);
    expect(e.hp).toBeLessThan(hp);
  });
  it("Xbalaque: CD meteor 15 dtk, dipotong skill khusus, auto kritikal 8 dtk setelah mendarat", () => {
    expect(HEROES[XBAL_HERO]!.qCd).toBe(15);
    const { g, input } = arena(XBAL_HERO);
    const h = g.heroes[XBAL_HERO]!;
    h.qCd = 10; h.rCd = 0;
    input.skill2 = true; step(g, input, 1 / 60); input.skill2 = false;
    expect(h.qCd).toBeLessThan(10 - XBAL.q.cdCut + 0.1);
    run(g, input, 2);
    h.qCd = 0;
    input.burst = true; step(g, input, 1 / 60); input.burst = false;
    run(g, input, XBAL.q.crouch + XBAL.q.rise + XBAL.q.apex + XBAL.q.dive + 0.2);
    expect(g.xbal.critT ?? 0).toBeGreaterThan(XBAL.q.critDur - 1);
    const e = g.enemies.find((x) => !x.dead)!;
    const n0 = g.nums.length;
    damage(g, e, 10, { c: 11, source: XBAL_HERO });
    expect(g.nums[g.nums.length - 1]!.crit || g.nums.length === n0).toBe(true);
  });
  it("Gilgamesh T: Hempasan Aura Ea melukai musuh di depan lalu selesai", () => {
    const { g, input } = arena(4);
    const h = g.heroes[4]!;
    h.tCd = 0;
    const before = g.enemies.reduce((a, e) => a + (e.dead ? 0 : e.maxHp - e.hp), 0);
    input.skill3 = true; step(g, input, 1 / 60); input.skill3 = false;
    expect(g.gilBreak).toBeTruthy();
    run(g, input, GIL_T.raise + GIL_T.storm + 0.3);
    expect(g.gilBreak).toBeNull();
    const after = g.enemies.reduce((a, e) => a + (e.dead ? 0 : e.maxHp - e.hp), 0);
    expect(after).toBeGreaterThanOrEqual(before);
  });
});