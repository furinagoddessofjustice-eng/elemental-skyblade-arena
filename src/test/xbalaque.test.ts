import { describe, expect, it } from "vitest";
import { createGame, damage, startGame, step, type Game, type Input } from "../game/engine";
import { HEROES, XBAL, XBAL_HERO, elementalReaction } from "../game/rules";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
function run(g: Game, input: Input, seconds: number) {
  for (let i = 0; i < Math.ceil(seconds * 60); i++) step(g, input, 1 / 60);
}
function arena() {
  const g = createGame();
  startGame(g);
  const input = idle();
  run(g, input, 2.5);
  g.party = [XBAL_HERO, 1, 3];
  g.active = XBAL_HERO;
  g.waveT = 999;
  g.p.iframe = 999;
  g.enemies.forEach((e) => { e.hp = e.maxHp = 1e8; e.speed = 0; e.freezeT = 999; });
  return { g, input };
}

describe("Xbalaque (Pyro)", () => {
  it("is in the roster with four skills", () => {
    const h = HEROES[XBAL_HERO]!;
    expect(h.name).toBe("Xbalaque");
    expect(h.element).toBe("Pyro");
    expect(h.eCd).toBeGreaterThan(0); expect(h.qCd).toBeGreaterThan(0); expect(h.rCd).toBeGreaterThan(0); expect(h.tCd).toBeGreaterThan(0);
  });
  it("Pyro reactions: Dendro=Burning, Hydro=Vaporize, Cryo=Melt, Electro=Superconduct", () => {
    expect(elementalReaction(8, 10)).toBe("burning");
    expect(elementalReaction(9, 10)).toBe("vaporize");
    expect(elementalReaction(0, 10)).toBe("melt");
    expect(elementalReaction(3, 10)).toBe("superconduct");
  });
  it("reactions only open while the Fire Aura is active", () => {
    const { g } = arena();
    const e = g.enemies[0]!;
    e.aura = 0; e.auraT = 5; e.reactionCd = 0;
    damage(g, e, 100, { c: 11, source: XBAL_HERO });
    expect(g.reactions.some((r) => r.text === "MELT")).toBe(false);
    g.xbal.auraT = 5;
    e.aura = 0; e.auraT = 5; e.reactionCd = 0;
    damage(g, e, 100, { c: 11, source: XBAL_HERO });
    expect(g.reactions.some((r) => r.text === "MELT")).toBe(true);
  });
  it("E opens the aura and unlocks the 7-move combo", () => {
    const { g, input } = arena();
    input.skill = true; step(g, input, 1 / 60); input.skill = false;
    expect(g.xbal.auraT).toBeGreaterThan(0);
    for (let i = 0; i < 7; i++) { input.attack = true; run(g, input, 0.6); }
    input.attack = false;
    expect(g.xbal.hits.length + g.xbal.booms.length).toBeGreaterThan(0);
  });
  it("R fire laser hits and burns enemies in front", () => {
    const { g, input } = arena();
    const e = g.enemies[0]!;
    e.x = g.p.x; e.z = g.p.z + 6; g.p.yaw = 0;
    const hp = e.hp;
    input.skill2 = true; step(g, input, 1 / 60); input.skill2 = false;
    expect(g.xbal.beam).toBeTruthy();
    run(g, input, XBAL.r.charge + XBAL.r.dur + 0.3);
    expect(g.xbal.beam).toBeNull();
    expect(e.hp).toBeLessThan(hp);
    expect(e.burnT ?? 0).toBeGreaterThan(0);
  });
  it("Q meteor costs 70% HP, leaves the map high and lands a nuke", () => {
    const { g, input } = arena();
    const e = g.enemies[0]!;
    e.x = g.p.x; e.z = g.p.z + 5;
    const hp0 = g.hp, eh = e.hp;
    (g as unknown as { energy: number }).energy = 999; g.heroes[XBAL_HERO]!.qCd = 0;
    input.burst = true; step(g, input, 1 / 60); input.burst = false;
    expect(g.xbal.meteor).toBeTruthy();
    expect(g.hp).toBeCloseTo(hp0 * 0.3, 0);
    run(g, input, XBAL.q.crouch + XBAL.q.rise + 0.3);
    expect(g.p.y).toBeGreaterThan(50);
    run(g, input, XBAL.q.apex + XBAL.q.dive + XBAL.q.after + 0.5);
    expect(g.xbal.meteor).toBeNull();
    expect(g.p.y).toBe(0);
    expect(e.hp).toBeLessThan(eh - 1000);
  });
});