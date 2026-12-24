// REVISI v39 — Wujud bayangan Firman (Shadow of Vanitas) — rework total + lompat waktu Jelajah
import { describe, expect, it } from "vitest";
import { createGame, practiceTimeSkip, setPracticeExplore, startGame, startPractice, step, type Game, type Input } from "../game/engine";
import { civicHour } from "../game/urukCivic";
import { FIRMAN_HERO, FIRMAN_SHADOW, shadowHourOk } from "../game/rules";
import { perchY, exploreFloor, toWorld, WALL_R, CY, WALL_H, BLOCK } from "../game/urukWorld";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
function run(g: Game, input: Input, seconds: number) {
  for (let i = 0; i < Math.ceil(seconds * 60); i++) step(g, input, 1 / 60);
}
function arena(hour = 21) {
  const g = createGame();
  startGame(g);
  const input = idle();
  run(g, input, 2.5);
  g.party = [FIRMAN_HERO, 1, 3];
  g.active = FIRMAN_HERO;
  g.waveT = 999;
  g.hour = hour;
  g.p.iframe = 999;
  g.enemies.forEach((e) => { e.hp = e.maxHp = 1e8; e.speed = 0; e.freezeT = 999; });
  return { g, input };
}
const press = (g: Game, input: Input, k: keyof Input) => { (input as unknown as Record<string, boolean>)[k] = true; step(g, input, 1 / 60); (input as unknown as Record<string, boolean>)[k] = false; };

describe("Firman Shadow of Vanitas", () => {
  it("only opens between 17.00 and 05.00", () => {
    expect(shadowHourOk(17)).toBe(true);
    expect(shadowHourOk(23.5)).toBe(true);
    expect(shadowHourOk(4.9)).toBe(true);
    expect(shadowHourOk(5)).toBe(false);
    expect(shadowHourOk(12.5)).toBe(false);
    expect(shadowHourOk(16.99)).toBe(false);
    const day = arena(12.5);
    press(day.g, day.input, "shadow");
    expect(day.g.firman.shadow?.on ?? false).toBe(false);
    const night = arena(21);
    press(night.g, night.input, "shadow");
    expect(night.g.firman.shadow?.on).toBe(true);
  });
  it("reverts on its own at dawn", () => {
    const { g, input } = arena(4.95);
    press(g, input, "shadow");
    expect(g.firman.shadow?.on).toBe(true);
    g.hour = 5.01;
    run(g, input, 0.1);
    expect(g.firman.shadow?.on).toBe(false);
  });
  it("basic attack: 3 slashes + Vanitas wave; the 4th hit triggers Dual Gaze (slow + crimson burn)", () => {
    const { g, input } = arena();
    const e = g.enemies[0]!;
    e.x = g.p.x; e.z = g.p.z + 3;
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    input.attack = true; run(g, input, 2.5); input.attack = false;
    expect(e.hp).toBeLessThan(e.maxHp);
    expect(g.firman.shadow!.gaze.some((m) => m.id === e.id)).toBe(true);
    expect(e.slowT).toBeGreaterThan(0);
    expect(g.firman.shadow!.waves.length + g.firman.shadow!.slashes.length).toBeGreaterThan(0);
  });
  it("slashes are drawn in FRONT of Firman (facing direction)", () => {
    const { g, input } = arena();
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    input.attack = true; step(g, input, 1 / 60); input.attack = false;
    const sl = g.firman.shadow!.slashes.at(-1)!;
    expect(sl).toBeDefined();
    expect(Math.abs(sl.yaw - g.p.yaw)).toBeLessThan(1e-6);
  });
  it("E Golden-Trimmed Eclipse dashes with multi-hit slashes and a chain blast at the end", () => {
    const { g, input } = arena();
    const e = g.enemies[0]!;
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    e.x = g.p.x + Math.sin(g.p.yaw) * 8; e.z = g.p.z + Math.cos(g.p.yaw) * 8;
    const hp0 = e.hp;
    press(g, input, "skill");
    expect(g.firman.shadow!.dash).not.toBeNull();
    run(g, input, FIRMAN_SHADOW.e.dashT + 0.05);
    expect(g.firman.shadow!.dash).toBeNull();
    expect(e.hp).toBeLessThan(hp0);
    expect(g.firman.shadow!.trails.length).toBeGreaterThan(0);
  });
  it("Q Blue-Flame Prison stuns, burns shields and pulls enemies to the centre", () => {
    const { g, input } = arena();
    const e = g.enemies[0]!;
    e.x = g.p.x + 5; e.z = g.p.z + 6; e.freezeT = 0; e.shield = e.maxShield = 1000;
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    press(g, input, "burst");
    const b = g.firman.shadow!.prison!;
    expect(b).not.toBeNull();
    expect(g.firman.chains.length).toBe(0);
    const d0 = Math.hypot(e.x - b.x, e.z - b.z);
    run(g, input, FIRMAN_SHADOW.prison.rise + 0.05);
    expect(b.ids).toContain(e.id);
    expect(e.bindT).toBeGreaterThan(0);
    expect(e.shield).toBeLessThan(1000);
    expect(Math.hypot(e.x - b.x, e.z - b.z)).toBeLessThanOrEqual(d0);
  });
  it("R Phantom Step: i-frames, reappears behind the target with a guaranteed crit", () => {
    const { g, input } = arena();
    const e = g.enemies[0]!;
    e.x = g.p.x; e.z = g.p.z + 6;
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    g.p.iframe = 0;
    const hp0 = e.hp;
    press(g, input, "skill2");
    expect(g.firman.shadow!.phantom).not.toBeNull();
    expect(g.p.iframe).toBeGreaterThan(0);
    run(g, input, FIRMAN_SHADOW.phantom.mist + 0.05);
    expect(e.hp).toBeLessThan(hp0);
    expect(g.p.z).toBeGreaterThan(e.z); // di BELAKANG musuh
    expect(g.firman.swordT).toBe(0);
  });
  it("T Sovereign of the Blue Moon: Overdrive with long-range wave slashes and chain rain", () => {
    const { g, input } = arena();
    const e = g.enemies[0]!;
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    press(g, input, "skill3");
    expect(g.firman.shadow!.odT).toBeGreaterThan(0);
    run(g, input, 0.4);
    e.x = g.p.x + Math.sin(g.p.yaw) * 14; e.z = g.p.z + Math.cos(g.p.yaw) * 14;
    const hp0 = e.hp;
    input.attack = true; step(g, input, 1 / 60); input.attack = false;
    expect(g.firman.shadow!.rain.length).toBeGreaterThan(0);
    run(g, input, 0.6);
    expect(e.hp).toBeLessThan(hp0);
  });
  it("F Eclipse Blue Atomic: 5 s dome, then 1,000,000 true damage to every enemy on the map", () => {
    const { g, input } = arena();
    const far = g.enemies[0]!;
    far.x = g.p.x + 90; far.z = g.p.z;
    far.shield = 1e9; // perisai pun ditembus
    for (const e of g.enemies) { e.hp = e.maxHp = 5e6; }
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    press(g, input, "skill4");
    expect(g.firman.shadow!.atomic).not.toBeNull();
    run(g, input, FIRMAN_SHADOW.ult.dome - 0.2);
    expect(far.hp).toBe(5e6);
    run(g, input, 0.4);
    expect(5e6 - far.hp).toBe(FIRMAN_SHADOW.ult.dmg);
    run(g, input, FIRMAN_SHADOW.ult.blast + FIRMAN_SHADOW.ult.tail + 0.2);
    expect(g.firman.shadow!.atomic).toBeNull();
  });
  it("Explore: time skip jumps forward to the chosen hour", () => {
    const g = createGame();
    startPractice(g, "dummy");
    const input = idle();
    step(g, input, 1 / 60);
    setPracticeExplore(g, true);
    run(g, input, 0.5);
    const day0 = g.civic!.day;
    expect(practiceTimeSkip(g, 20)).toBe(true);
    run(g, input, 1 / 60);
    expect(Math.abs(civicHour(g.civic!) - 20)).toBeLessThan(0.1);
    expect(practiceTimeSkip(g, 7)).toBe(true);
    expect(g.civic!.day).toBe(day0 + 1);
    expect(Math.abs(civicHour(g.civic!) - 7)).toBeLessThan(0.05);
  });
  it("can stand on the Uruk city wall from the air", () => {
    let x = 0, z = 0;
    for (let a = 0.3; a < 6; a += 0.05) {
      [x, z] = toWorld(Math.cos(a) * WALL_R, Math.sin(a) * WALL_R);
      if (exploreFloor(x, z) >= BLOCK) break;
    }
    expect(exploreFloor(x, z)).toBeGreaterThanOrEqual(BLOCK);
    expect(perchY(x, z)).toBeGreaterThanOrEqual(CY + WALL_H - 1e-6); // puncak tembok / menara pengawas
  });
  it("passive flight in Uruk: rises when holding fly-up and lands back on walkable ground", () => {
    const g = createGame();
    startPractice(g, "dummy");
    const input = idle();
    step(g, input, 1 / 60);
    setPracticeExplore(g, true);
    g.active = FIRMAN_HERO;
    g.hour = 22;
    run(g, input, 0.5);
    press(g, input, "shadow");
    expect(g.firman.shadow?.on).toBe(true);
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    const y0 = g.exploreY ?? 0;
    input.flyUp = true; run(g, input, 2); input.flyUp = false;
    expect(g.firman.shadow!.air).toBe(true);
    expect((g.exploreY ?? 0) - y0).toBeGreaterThan(20);
    expect(g.p.y).toBeGreaterThan(y0 + 15);
    input.flyDown = true; run(g, input, 4); input.flyDown = false;
    run(g, input, 0.3);
    expect(g.firman.shadow!.air).toBe(false);
    expect(Math.abs((g.exploreY ?? 0) - y0)).toBeLessThan(1);
  });
});