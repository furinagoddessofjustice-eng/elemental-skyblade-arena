import { describe, expect, it } from "vitest";
import { createGame, damage, startGame, step, type Game, type Input } from "../game/engine";
import { FIRMAN, FIRMAN_HERO, HEROES, RUKKHA_HERO } from "../game/rules";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
function run(g: Game, input: Input, seconds: number) {
  for (let i = 0; i < Math.ceil(seconds * 60); i++) step(g, input, 1 / 60);
}
function arena(party = [FIRMAN_HERO, 1, 3]) {
  const g = createGame();
  startGame(g);
  const input = idle();
  run(g, input, 2.5);
  g.party = party;
  g.active = FIRMAN_HERO;
  g.waveT = 999;
  g.p.iframe = 999;
  g.enemies.forEach((e) => { e.hp = e.maxHp = 1e8; e.speed = 0; e.freezeT = 999; });
  return { g, input };
}

describe("Firman (Air)", () => {
  it("has lighter cooldowns", () => {
    const h = HEROES[FIRMAN_HERO]!;
    expect(h.eCd).toBeLessThanOrEqual(4);
    expect(h.qCd).toBeLessThanOrEqual(12);
    expect(h.rCd).toBeLessThanOrEqual(10);
    expect(h.tCd).toBeLessThanOrEqual(12);
  });
  it("black sword slashes are bigger and spawn HD water slashes", () => {
    expect(FIRMAN.sword.range).toBeGreaterThan(6);
    const { g, input } = arena();
    input.skill3 = true; step(g, input, 1 / 60); input.skill3 = false;
    expect(g.firman.swordT).toBeGreaterThan(0);
    run(g, input, 0.6);
    input.attack = true; run(g, input, 0.2);
    expect((g.firman.slashes ?? []).length).toBeGreaterThan(0);
  });
  it("water jet ultimate sweeps a full circle and hits enemies behind him", () => {
    const { g, input } = arena();
    const [a, b] = g.enemies;
    a!.x = g.p.x; a!.z = g.p.z + 8;
    b!.x = g.p.x; b!.z = g.p.z - 8;   // tepat di belakang
    const hpB = b!.hp;
    input.burst = true; step(g, input, 1 / 60); input.burst = false;
    expect(g.firman.jet).toBeTruthy();
    run(g, input, 3.2);
    expect(g.firman.jet).toBeNull();
    expect(b!.hp).toBeLessThan(hpB);
  });
  it("husband & wife together: Dendro Bloom becomes an auto critical", () => {
    const { g } = arena([FIRMAN_HERO, RUKKHA_HERO, 1]);
    const e = g.enemies[0]!;
    e.aura = 0; e.auraT = 5; e.reactionCd = 0;   // aura Cryo + Dendro = DENDRO BLOOM
    g.nums.length = 0;
    damage(g, e, 100, { c: 9, source: RUKKHA_HERO });
    expect(g.reactions.some((r) => r.text === "DENDRO BLOOM")).toBe(true);
    expect(g.nums.some((n) => n.crit)).toBe(true);
  });
});