// REVISI v38 — Wujud bayangan Firman (Shadow of Vanitas)
import { describe, expect, it } from "vitest";
import { createGame, setPracticeExplore, startGame, startPractice, step, type Game, type Input } from "../game/engine";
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
  it("basic attack is a 4-hit Shadow-Curse Blade that marks on the 4th hit", () => {
    const { g, input } = arena();
    const e = g.enemies[0]!;
    e.x = g.p.x; e.z = g.p.z + 3;
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    input.attack = true; run(g, input, 2.5); input.attack = false;
    expect(e.hp).toBeLessThan(e.maxHp);
    expect(g.firman.shadow!.marks.length).toBeGreaterThan(0);
  });
  it("all skills change while transformed", () => {
    const { g, input } = arena();
    const e = g.enemies[0]!;
    e.x = g.p.x; e.z = g.p.z + 6;
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    press(g, input, "skill2");
    expect(g.firman.shadow!.binds).not.toBeNull();
    expect(g.firman.chains.length).toBe(0); // bukan Rantai Abyss biasa
    run(g, input, 0.7);
    press(g, input, "skill4");
    expect(g.firman.shadow!.mistT).toBeGreaterThan(0);
    run(g, input, 0.1);
    press(g, input, "skill3");
    expect(g.firman.shadow!.mirage).not.toBeNull();
    expect(g.firman.swordT).toBe(0);
    run(g, input, 1);
    press(g, input, "skill");
    expect(g.firman.shadow!.trails.length).toBeGreaterThan(0);
  });
  it("Azure Atomic: 5 s dome, then 1,000,000 true damage to every enemy on the map", () => {
    const { g, input } = arena();
    const far = g.enemies[0]!;
    far.x = g.p.x + 90; far.z = g.p.z;
    far.shield = 1e9; // perisai pun ditembus
    for (const e of g.enemies) { e.hp = e.maxHp = 5e6; }
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    press(g, input, "burst");
    expect(g.firman.shadow!.atomic).not.toBeNull();
    run(g, input, FIRMAN_SHADOW.q.dome - 0.2);
    expect(far.hp).toBe(5e6);
    run(g, input, 0.4);
    expect(5e6 - far.hp).toBe(FIRMAN_SHADOW.q.dmg);
    run(g, input, FIRMAN_SHADOW.q.blast + FIRMAN_SHADOW.q.tail + 0.2);
    expect(g.firman.shadow!.atomic).toBeNull();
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