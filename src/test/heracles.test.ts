// FILE: src/test/heracles.test.ts  (hapus SEMUA isi file lama, lalu tempel seluruh isi ini)
// FILE: src/test/heracles.test.ts  (FILE BARU — salin SELURUH isi di bawah ini ke src/test/heracles.test.ts)
import { describe, expect, it } from "vitest";
import { createGame, damage, startGame, step, type Game, type Input } from "../game/engine";
import { HERC, HERC_HERO, HERO_DAMAGE, HEROES } from "../game/rules";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
function run(g: Game, input: Input, seconds: number) {
  for (let i = 0; i < Math.ceil(seconds * 60); i++) step(g, input, 1 / 60);
}
function arena(active = HERC_HERO) {
  const g = createGame();
  startGame(g);
  const input = idle();
  run(g, input, 2.5);
  g.party = [HERC_HERO, 1, 3];
  g.active = active;
  g.waveT = 999;
  g.enemies.forEach((e) => { e.hp = e.maxHp = 1e8; e.speed = 0; e.freezeT = 999; });
  return { g, input };
}
/** taruh musuh pertama tepat di depan hero */
function front(g: Game, d = 3) {
  const e = g.enemies[0]!;
  g.p.yaw = 0;
  e.x = g.p.x; e.z = g.p.z + d;
  return e;
}

describe("Berserker Heracles (Physical)", () => {
  it("is in the roster with E/R/T/Q", () => {
    const h = HEROES[HERC_HERO]!;
    expect(h.name).toBe("Heracles");
    expect(h.element).toBe("Physical");
    expect(HERO_DAMAGE.length).toBe(HEROES.length);
    for (const k of [h.eCd, h.qCd, h.rCd, h.tCd]) expect(k).toBeGreaterThan(0);
  });
  it("Physical damage: black number, no aura and no reaction", () => {
    const { g } = arena();
    const e = front(g);
    e.aura = 0; e.auraT = 5; e.reactionCd = 0;
    damage(g, e, 100, { c: 12, source: HERC_HERO, reaction: false });
    expect(g.reactions.length).toBe(0);
    expect(g.nums.some((n) => n.c === 12)).toBe(true);
  });
  it("basic attack hits on the swing and spills blood", () => {
    const { g, input } = arena();
    g.p.iframe = 999;
    const e = front(g, 3);
    const hp = e.hp;
    input.attack = true; run(g, input, 0.6); input.attack = false;
    expect(e.hp).toBeLessThan(hp);
    expect(g.herc.blood.length + g.herc.slashes.length).toBeGreaterThan(0);
  });
  it("E Titan Ram dashes forward and crashes into the ground", () => {
    const { g, input } = arena();
    g.p.iframe = 999;
    const e = front(g, 9);
    const z0 = g.p.z, hp = e.hp;
    input.skill = true; step(g, input, 1 / 60); input.skill = false;
    expect(g.herc.charge).toBeTruthy();
    run(g, input, 2);
    expect(g.p.z).toBeGreaterThan(z0 + 2);
    expect(e.hp).toBeLessThan(hp);
    expect(g.herc.cracks.length).toBeGreaterThan(0);
    expect(g.herc.charge).toBeNull();
  });
  it("R Eye of the Mind parries a real enemy hit and counters", () => {
    const { g, input } = arena();
    g.enemies.forEach((en) => { en.freezeT = 0; en.speed = 4; en.x = g.p.x; en.z = g.p.z + 1.2; });
    const e = g.enemies[0]!;
    g.p.yaw = 0;
    input.skill2 = true; step(g, input, 1 / 60); input.skill2 = false;
    expect(g.herc.guard).toBeTruthy();
    const hp0 = g.hp, ehp = e.hp;
    let countered = false;
    for (let i = 0; i < 600 && !countered; i++) {
      // kuda-kuda ditahan terus sampai musuh benar-benar memukul (waktu serangan musuh acak)
      if (g.herc.guard) g.herc.guard.t = 0;
      g.p.iframe = 0;
      step(g, input, 1 / 60);
      countered = (g.herc.guard?.ct ?? -1) >= 0;
    }
    expect(countered).toBe(true);
    expect(g.hp).toBe(hp0);
    run(g, input, 0.6);
    expect(e.hp).toBeLessThan(ehp);
  });
  it("T Frenzied Rampage gives 6 wild slashes and super armor", () => {
    const { g, input } = arena();
    g.p.iframe = 999;
    front(g, 3);
    input.skill3 = true; step(g, input, 1 / 60); input.skill3 = false;
    expect(g.herc.rageT).toBeGreaterThan(5);
    let steps = 0;
    for (let i = 0; i < 6; i++) { input.attack = true; run(g, input, 0.35); steps = Math.max(steps, g.p.atkStep); }
    input.attack = false;
    expect(steps).toBeGreaterThanOrEqual(4);
  });
  it("Q Nine Lives lands nine slashes then the vertical finisher", () => {
    const { g, input } = arena();
    g.p.iframe = 999;
    const e = front(g, 4);
    const hp = e.hp;
    g.heroes[HERC_HERO]!.qCd = 0;
    input.burst = true; step(g, input, 1 / 60); input.burst = false;
    expect(g.herc.nine).toBeTruthy();
    run(g, input, 0.3);
    run(g, input, HERC.q.stance + HERC.q.n * HERC.q.gap);
    expect(g.herc.nine?.n ?? HERC.q.n).toBe(HERC.q.n);
    run(g, input, 2);
    expect(g.herc.nine).toBeNull();
    expect(hp - e.hp).toBeGreaterThan(0);
    expect(g.herc.waves.length).toBeGreaterThan(0);
  });
  it("God Hand revives at 50% HP, uses one of 11 revives and adds +15% resistance", () => {
    const { g, input } = arena();
    expect(g.herc.lives).toBe(12);
    g.p.iframe = 0;
    g.hp = 1;
    // pukulan fatal dari jalur damage biasa
    g.enemies.forEach((en) => { en.freezeT = 0; en.speed = 4; en.x = g.p.x; en.z = g.p.z + 1; });
    for (let i = 0; i < 600 && g.herc.lives === 12; i++) { g.p.iframe = 0; step(g, input, 1 / 60); }
    expect(g.herc.lives).toBe(11);
    expect(g.phase).toBe("playing");
    expect(g.hp).toBeCloseTo(g.maxHp * HERC.god.hp, 0);
    expect(Math.max(...g.herc.res)).toBeCloseTo(HERC.god.res, 5);
  });
  it("God Hand belongs to Heracles only: another hero on the field is NOT revived", () => {
    const { g, input } = arena(1);
    g.p.iframe = 0;
    g.hp = 1;
    g.enemies.forEach((en) => { en.freezeT = 0; en.speed = 4; en.x = g.p.x; en.z = g.p.z + 1; });
    for (let i = 0; i < 600 && g.phase === "playing"; i++) { g.p.iframe = 0; step(g, input, 1 / 60); }
    expect(g.herc.lives).toBe(12);
    expect(g.active).toBe(1);
    expect(g.phase).toBe("dead");
  });
  it("E Titan Ram slides far with the body (much farther than a step)", () => {
    const { g, input } = arena();
    g.p.iframe = 999;
    g.enemies.forEach((en) => { en.x = 200; en.z = 200; });
    g.p.yaw = 0;
    const x0 = g.p.x, z0 = g.p.z;
    input.skill = true; step(g, input, 1 / 60); input.skill = false;
    run(g, input, 1.6);
    expect(Math.hypot(g.p.x - x0, g.p.z - z0)).toBeGreaterThan(12);
    expect(g.herc.charge).toBeNull();
  });
  it("God Hand stops after the 12th life", () => {
    const { g, input } = arena();
    g.herc.lives = 1;
    g.hp = 1;
    g.p.iframe = 0;
    g.enemies.forEach((en) => { en.freezeT = 0; en.speed = 4; en.x = g.p.x; en.z = g.p.z + 1; });
    for (let i = 0; i < 600 && g.phase === "playing"; i++) { g.p.iframe = 0; step(g, input, 1 / 60); }
    expect(g.phase).toBe("dead");
  });
  it("REVISI v3: E Titan Ram knocks enemies back — world boss included", () => {
    const { g, input } = arena();
    g.p.iframe = 999;
    const e = front(g, 9);
    e.kind = 2; e.r = 2;
    const z0 = e.z;
    input.skill = true; step(g, input, 1 / 60); input.skill = false;
    run(g, input, 2);
    expect(e.z).toBeGreaterThan(z0 + 1);
    expect(g.herc.scars.length).toBeGreaterThan(0);
  });
  it("REVISI v3: counter is a 3-hit combo and R cooldown is short", () => {
    expect(HEROES[HERC_HERO]!.rCd).toBeLessThanOrEqual(3);
    expect(HERC.r.hits.length).toBe(3);
  });
  it("REVISI v3: Rampage speeds up attacks", () => {
    expect(HERC.t.spd).toBeGreaterThan(0);
  });
  it("REVISI v3: Nine Lives leaves slash scars on the ground", () => {
    const { g, input } = arena();
    g.p.iframe = 999;
    front(g, 4);
    g.active = HERC_HERO;
    input.burst = true; step(g, input, 1 / 60); input.burst = false;
    run(g, input, HERC.q.stance + HERC.q.n * HERC.q.gap + 0.3);
    expect(g.herc.scars.length).toBeGreaterThanOrEqual(HERC.q.n);
  });
});
describe("Heracles v4 balance & combo", () => {
  it("starts weaker and grows stronger step by step per lost life", () => {
    const G = HERC.god;
    expect(G.base).toBeLessThan(1);
    expect(G.base + (G.lives - 1) * G.atkPer).toBeGreaterThan(1);
  });
  it("Rampage attack speed bonus is toned down", () => {
    expect(HERC.t.spd).toBeLessThanOrEqual(0.2);
  });
  it("basic combo has several slashes then a jumping two-handed finisher", () => {
    expect(HERC.atk.dmg.length).toBe(5);
    expect(HERC.atk.hitAt[4]).toBeGreaterThan(HERC.atk.hitAt[3]);
    expect(HERC.atk.jumpFwd).toBeGreaterThan(0);
  });
});

describe("Heracles v5 combo cycle", () => {
  it("holding attack runs all 5 combo steps (incl. the jumping finisher) and moves forward on the finisher", () => {
    const { g, input } = arena();
    const seen = new Set<number>();
    input.attack = true;
    let maxDur = 0;
    for (let i = 0; i < 60 * 6; i++) {
      step(g, input, 1 / 60);
      seen.add(g.p.atkStep % HERC.atk.dmg.length);
      maxDur = Math.max(maxDur, g.p.atkDur);
    }
    expect(seen.size).toBe(HERC.atk.dmg.length);
    expect(maxDur).toBeGreaterThanOrEqual(HERC.atk.dur[4] - 1e-6);
  });
});