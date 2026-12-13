import { afterEach, describe, expect, it, vi } from "vitest";
import { createGame, FX, startGame, step, type Game, type Input } from "../game/engine";
import { ANA_Q, CAP_E, CAP_Q, criticalHit, criticalStats, MINI_BOSSES, PEGASUS, RIN_E } from "../game/rules";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
function run(g: Game, input: Input, seconds: number, observe?: () => void) {
  for (let i = 0; i < Math.ceil(seconds * 60); i++) { step(g, input, 1 / 60); observe?.(); }
}
function arena(hero: number) {
  const g = createGame();
  startGame(g);
  const input = idle();
  run(g, input, 2.5);
  g.active = hero;
  g.waveT = 999;
  g.p.iframe = 999;
  g.enemies.forEach((e, i) => {
    e.hp = e.maxHp = 1e8; e.speed = 0; e.freezeT = 999;
    e.x = 0; e.z = 4 + i * 2;
  });
  return { g, input };
}
afterEach(() => vi.restoreAllMocks());

describe("requested combat upgrades", () => {
  it("E heals the shared party 3% each second for 14s even after swapping", () => {
    const { g, input } = arena(1);
    g.hp = 100;
    input.skill = true;
    step(g, input, 1 / 60);
    expect(RIN_E.dur).toBe(14);
    expect(g.orbsT).toBeCloseTo(14 - 1 / 60);
    const before = g.hp;
    input.switchTo = 3;
    run(g, input, 1);
    expect(g.active).toBe(3);
    expect(g.hp - before).toBeCloseTo(g.maxHp * 0.03);
    run(g, input, 14);
    expect(g.orbsT).toBe(0);
    const expiredHp = g.hp;
    run(g, input, 1);
    expect(g.hp).toBe(expiredHp);
  });
  it("E adds 30% crit rate and 60% crit damage and expires without changing the base", () => {
    const base = criticalStats(false), buff = criticalStats(true);
    expect(buff.rate - base.rate).toBeCloseTo(0.30);
    expect(buff.damage - base.damage).toBeCloseTo(0.60);
    expect(criticalHit(100, true, 0.34)).toEqual({ damage: 210, crit: true });
    expect(criticalHit(100, true, 0.35)).toEqual({ damage: 100, crit: false });
    expect(criticalHit(100, false, 0.34)).toEqual({ damage: 100, crit: false });
  });
  it("E replaces holy orbs with a laser that pierces several enemies", () => {
    const { g, input } = arena(1);
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    input.skill = true;
    run(g, input, 0.5);
    const before = g.enemies.map((e) => e.hp);
    input.attack = true;
    step(g, input, 1 / 60);
    expect(g.fx.some((f) => f.kind === FX.LASER)).toBe(true);
    expect(g.proj).toHaveLength(0);
    g.enemies.forEach((e, i) => expect((before[i] ?? e.hp) - e.hp).toBeCloseTo(1120));
  });
  it("critical damage numbers preserve their holy element", () => {
    const { g, input } = arena(1);
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    input.skill = true;
    run(g, input, 0.5);
    input.attack = true;
    step(g, input, 1 / 60);
    expect(g.nums.length).toBeGreaterThan(0);
    expect(g.nums.every((n) => n.crit && n.big && n.c === 1)).toBe(true);
  });
  it("Capitano can press E a second time during its cooldown for exactly one aimed plunge", () => {
    const { g, input } = arena(2);
    const target = g.enemies[0];
    if (!target) throw new Error("Missing enemy");
    input.skill = true;
    run(g, input, 0.5);
    const cooldown = g.heroes[2]?.eCd ?? 0;
    const hp = target.hp;
    input.skill = true;
    step(g, input, 1 / 60);
    expect(g.plunge).not.toBeNull();
    expect(g.plunge?.z).toBe(4);
    run(g, input, 0.8);
    expect(g.plunge).toBeNull();
    expect(g.heroes[2]?.eT).toBe(0);
    expect(g.heroes[2]?.eCd).toBeLessThan(cooldown);
    expect(hp - target.hp).toBeGreaterThanOrEqual(CAP_E.plunge * 0.9);
    const after = target.hp;
    input.skill = true;
    run(g, input, 0.5);
    expect(target.hp).toBe(after);
  });
  it("three targeted 2x monoliths stand three seconds, then shatter into spikes", () => {
    const { g, input } = arena(2);
    input.burst = true;
    const marks: { x: number; z: number }[] = [];
    const seen = new Set<object>();
    let explosions = 0;
    const watch = () => {
      for (const f of g.fx) {
        if (seen.has(f)) continue;
        seen.add(f);
        if (f.kind === FX.MOUNTAIN) { marks.push({ x: f.x, z: f.z }); expect(f.dur).toBe(CAP_Q.fall + CAP_Q.stand); }
        if (f.kind === FX.ERUPTION) explosions++;
      }
    };
    run(g, input, 2, watch);
    expect(marks).toHaveLength(3);
    expect(CAP_Q.dmg * CAP_Q.count).toBe(560 * 6);
    expect(CAP_Q.scale).toBe(2);
    expect(marks.every((m) => g.enemies.some((e) => e.x === m.x && e.z === m.z))).toBe(true);
    // still standing: no shatter, no spike field yet
    expect(explosions).toBe(0);
    expect(g.zones).toHaveLength(0);
    expect(g.fx.some((f) => f.kind === FX.MOUNTAIN)).toBe(true);
    run(g, input, 2.6, watch); // past the last shatter at 0.1 + 2*0.24 + 0.7 + 3
    expect(explosions).toBe(3);
    expect(g.zones).toHaveLength(3);
    expect(g.fx.some((f) => f.kind === FX.MOUNTAIN)).toBe(false);
  });
  it("Anastasya lance ultimate includes a 1450 base-damage nuke", () => {
    const { g, input } = arena(0);
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    input.skill = true;
    run(g, input, 0.5);
    input.burst = true;
    let nuke = false;
    run(g, input, 4, () => { nuke ||= g.nums.some((n) => n.c === 0 && n.v === 15950); });
    expect(ANA_Q.nuke).toBe(1450);
    expect(nuke).toBe(true);
  });
  it("Pegasus lasts 14 seconds, uses dive/tempest/beams, and always ends in a 900 nova", () => {
    const { g, input } = arena(1);
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    input.burst = true;
    const phases = new Set<number>();
    let nova = false;
    run(g, input, 14.3, () => {
      if (g.peg) phases.add(g.peg.ph);
      nova ||= g.nums.some((n) => n.c === 1 && n.v === 7200);
    });
    expect(PEGASUS.dur).toBe(14);
    expect([...phases].sort()).toEqual([0, 1, 2, 3]);
    expect(g.peg).toBeNull();
    expect(nova).toBe(true);
  });
  it("boss impacts carry distinct fire, soul and abyss effects", () => {
    // Boss lantai biasa kini memakai roster mini-boss (e.mini). Iblis Neraka = api, Kuyang = roh/darah, Ming = es.
    // Warna telegraf hanya diperiksa pada telegraf MILIK boss terkait (owner === e.id), bukan telegraf umum/jurus hero.
    for (const mini of [2, 11, 12] as const) {
      const { g, input } = arena(0);
      const e = g.enemies[0];
      if (!e) throw new Error("Missing enemy");
      const colour = MINI_BOSSES[mini]!.c;
      e.kind = 2; e.boss = 0; e.mini = mini; e.freezeT = 0; e.atkCd = 0;
      vi.spyOn(Math, "random").mockReturnValue(0.5);
      let own = 0, match = true;
      run(g, input, 2, () => { for (const t of g.tele) if (t.owner === e.id) { own++; if (t.c !== colour) match = false; } });
      expect(own).toBeGreaterThan(0);
      expect(match).toBe(true);
      expect(g.fx.some((f) => f.c === colour && (f.kind === FX.ERUPTION || f.kind === FX.SLASH))).toBe(true);
      vi.restoreAllMocks();
    }
  });
});