import { describe, expect, it } from "vitest";
import { createGame, damage, startGame, step, type Game, type Input } from "../game/engine";
import { ALI_HERO, elementalReaction, FIRMAN_HERO, HEROES, HERO_DAMAGE, RUKKHA, RUKKHA_HERO } from "../game/rules";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
function run(g: Game, input: Input, seconds: number) {
  for (let i = 0; i < Math.ceil(seconds * 60); i++) step(g, input, 1 / 60);
}
function arena() {
  const g = createGame();
  startGame(g);
  const input = idle();
  run(g, input, 2.5);
  g.active = RUKKHA_HERO;
  if (!g.party.includes(RUKKHA_HERO)) g.party = [RUKKHA_HERO, 1, 3];
  g.waveT = 999;
  g.p.iframe = 999;
  g.enemies.forEach((e, i) => { e.hp = e.maxHp = 1e8; e.speed = 0; e.freezeT = 999; e.x = (i % 3) * 2 - 2; e.z = 4 + Math.floor(i / 3) * 2; });
  return { g, input };
}

describe("Rukkhadevata (Dendro)", () => {
  it("is an exclusive Dendro hero: E 5s, 2 extra skills (R/T), Q CD 25s lasting 30s", () => {
    const h = HEROES[RUKKHA_HERO]!;
    expect(h.name).toBe("Rukkhadevata");
    expect(h.element).toBe("Dendro");
    expect(h.eCd).toBe(5);
    expect(h.qCd).toBe(25);
    expect(h.rName).toBeTruthy();
    expect(h.tName).toBeTruthy();
    expect(HERO_DAMAGE[RUKKHA_HERO]).toBeGreaterThan(0);
    expect(RUKKHA.q.dur).toBe(30);
    expect(RUKKHA.t.buff).toBeCloseTo(0.2);
  });
  it("has a distinct named Dendro reaction for every element pair", () => {
    expect(elementalReaction(8, 3)).toBe("spread");
    expect(elementalReaction(3, 8)).toBe("spread");
    expect(elementalReaction(8, FIRMAN_HERO)).toBe("lunarBloom");
    expect(elementalReaction(FIRMAN_HERO, 8)).toBe("lunarBloom");
    expect(elementalReaction(8, 5)).toBe("stellarSwirl");
    expect(elementalReaction(8, ALI_HERO)).toBe("lunarCrystal");
    expect(elementalReaction(0, 8)).toBe("bloom");
  });
  it("Lunar Bloom (Firman x Rukkhadevata) is always a critical hit", () => {
    const { g } = arena();
    const e = g.enemies[0]!;
    e.aura = RUKKHA_HERO; e.auraT = 5; e.reactionCd = 0;
    damage(g, e, 100, { c: 10, source: FIRMAN_HERO });
    expect(g.reactions.some((r) => r.text === "LUNAR BLOOM")).toBe(true);
    expect(g.nums.some((n) => n.crit)).toBe(true);
  });
  it("R turns the arena into healing grass that applies Dendro aura", () => {
    const { g, input } = arena();
    g.hp = g.maxHp * 0.5;
    input.skill2 = true; step(g, input, 1 / 60); input.skill2 = false;
    expect(g.rukkha.grass).toBeTruthy();
    run(g, input, 2.5);
    expect(g.hp).toBeGreaterThan(g.maxHp * 0.5);
    expect(g.enemies.some((e) => e.aura === RUKKHA_HERO && e.auraT > 0)).toBe(true);
    run(g, input, RUKKHA.r.dur);
    expect(g.rukkha.grass).toBeNull();
  });
  it("T binds and slows every enemy and boosts reaction penetration by 20%", () => {
    const { g, input } = arena();
    g.enemies.forEach((e) => { e.freezeT = 0; });
    input.skill3 = true; step(g, input, 1 / 60); input.skill3 = false;
    expect(g.rukkha.vines).toBeTruthy();
    expect(g.rukkha.bindBuff).toBeGreaterThan(0);
    expect(g.enemies.every((e) => e.slowT > 0)).toBe(true);
    expect(g.enemies.filter((e) => e.kind !== 2).every((e) => (e.rootT ?? 0) > 0)).toBe(true);
  });
  it("basic attack fires homing leaves and the 4th hit roots mobs", () => {
    const { g, input } = arena();
    input.attack = true;
    step(g, input, 1 / 60);
    expect(g.rukkha.leaves.length).toBeGreaterThan(0);
    run(g, input, 3);
    expect(g.enemies.some((e) => e.hp < e.maxHp)).toBe(true);
    expect(g.rukkha.roots.length + g.enemies.filter((e) => (e.rootT ?? 0) > 0).length).toBeGreaterThan(0);
  });
  it("E links up to 6 enemies for 12s off-field, cuts team damage 20% and chains other heroes' hits", () => {
    const { g, input } = arena();
    input.skill = true;
    step(g, input, 1 / 60);
    input.skill = false;
    const link = g.rukkha.link!;
    expect(link).toBeTruthy();
    expect(link.ids.length).toBeGreaterThan(0);
    expect(link.ids.length).toBeLessThanOrEqual(RUKKHA.e.max);
    // switch to another hero: chain stays
    g.active = 1;
    run(g, input, 1);
    expect(g.rukkha.link).toBeTruthy();
    // Chain Reaction: hero lain memukul satu musuh bertanda → musuh terhubung lain ikut kena damage Dendro
    const ids = g.rukkha.link!.ids;
    if (ids.length >= 2) {
      const [a0, b0] = ids.map((id) => g.enemies.find((e) => e.id === id)!);
      const hpB = b0!.hp;
      g.rukkha.link!.cd = 0;
      damage(g, a0!, 100, { c: 1, source: 1 });
      expect(b0!.hp).toBeLessThan(hpB);
    }
    run(g, input, 12);
    expect(g.rukkha.link).toBeNull();
  });
  it("Q lasts 30s, buffs attack speed and drops dew needles", () => {
    const { g, input } = arena();
    input.burst = true;
    step(g, input, 1 / 60);
    input.burst = false;
    expect(g.rukkha.akasha).toBeTruthy();
    expect(g.heroes[RUKKHA_HERO]!.qCd).toBeCloseTo(25 - 1 / 60, 1);
    run(g, input, 3);
    expect(g.rukkha.needles.length).toBeGreaterThan(0);
    run(g, input, 27.2);
    expect(g.rukkha.akasha).toBeNull();
  });
});