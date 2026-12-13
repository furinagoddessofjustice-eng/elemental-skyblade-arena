import { describe, expect, it } from "vitest";
import { ascension, bossDef, bossType, capitanoLifeSteal, isBossWave, miniBossIndex, waveSpec, weatherIndex, worldArena, ANA_E, ANA_LANCE_LIFESTEAL, BOSSES, CAP_E, CAP_Q, HEROES, PEGASUS } from "../game/rules";
import { createGame, startGame, step, type Input } from "../game/engine";

describe("game rules", () => {
  it("boss appears every 5th wave", () => {
    expect([5, 10, 15].every(isBossWave)).toBe(true);
    expect([1, 4, 6, 11].some(isBossWave)).toBe(false);
    expect(waveSpec(5).boss).toBe(true);
  });
  it("ascension gives +25% max HP, +20% damage, +3% life steal per boss", () => {
    const a = ascension(2);
    expect(a.maxHpMul).toBeCloseTo(1.5);
    expect(a.dmgMul).toBeCloseTo(1.4);
    expect(a.lifeSteal).toBeCloseTo(0.06);
  });
  it("Capitano steals 6%, 12% against chilled enemies; Anastasya lance 8%", () => {
    expect(capitanoLifeSteal(false)).toBe(0.06);
    expect(capitanoLifeSteal(true)).toBe(0.12);
    expect(ANA_LANCE_LIFESTEAL).toBe(0.08);
  });
  it("waves get tougher", () => {
    expect(waveSpec(4).hpMul).toBeGreaterThan(waveSpec(1).hpMul);
    expect(waveSpec(4).atkMul).toBeGreaterThan(waveSpec(1).atkMul);
  });
  const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
  const run = (g: ReturnType<typeof createGame>, inp: Input, seconds: number, each?: () => void) => {
    for (let i = 0; i < seconds * 60; i++) {
      step(g, inp, 1 / 60);
      each?.();
    }
  };
  it("Anastasya's E lasts 15s, hits harder, freezes every enemy on cast and any enemy that comes close", () => {
    expect(ANA_E.dur).toBe(15);
    expect(ANA_E.lance).toEqual([145, 160, 180, 325]);
    const g = createGame();
    startGame(g);
    const inp = idle();
    run(g, inp, 2.5);
    expect(g.enemies.length).toBeGreaterThan(0);
    inp.skill = true;
    step(g, inp, 1 / 60);
    expect(g.heroes[0]!.eT).toBeGreaterThan(14.9);
    expect(g.enemies.every((e) => e.freezeT > 3)).toBe(true);
    // thawed enemy walks into the aura: frozen again; one outside the aura is not
    const [near, far] = g.enemies;
    near!.freezeT = 0;
    near!.x = g.p.x + ANA_E.auraR - 1;
    near!.z = g.p.z;
    far!.freezeT = 0;
    far!.x = g.p.x + ANA_E.auraR + 6;
    far!.z = g.p.z;
    step(g, inp, 1 / 60);
    expect(near!.freezeT).toBeGreaterThan(0);
    expect(far!.freezeT).toBe(0);
  });
  it("Capitano's aerial combo has four moves and hits at least twice as hard as before", () => {
    expect(CAP_E.air).toHaveLength(4);
    expect(Math.min(...CAP_E.air)).toBeGreaterThanOrEqual(74 * 2);
  });
  it("Pegasus keeps diving from the sky onto enemies for the whole ultimate", () => {
    const g = createGame();
    startGame(g);
    const inp = idle();
    run(g, inp, 2.5);
    for (const e of g.enemies) e.hp = e.maxHp = 1e6;
    inp.switchTo = 1;
    step(g, inp, 1 / 60);
    inp.burst = true;
    let dives = 0;
    let wasDiving = false;
    let lowest = 99;
    let highest = 0;
    run(g, inp, PEGASUS.dur - 0.5, () => {
      const pg = g.peg;
      if (!pg) return;
      if (pg.ph === 1 && !wasDiving) dives++;
      wasDiving = pg.ph === 1;
      lowest = Math.min(lowest, pg.y);
      highest = Math.max(highest, pg.y);
    });
    expect(dives).toBeGreaterThanOrEqual(3);
    expect(highest).toBeGreaterThan(7);
    expect(lowest).toBeLessThan(3);
  });
  it("every hit spawns a damage number tagged with the hero's element", () => {
    const g = createGame();
    startGame(g);
    const inp = idle();
    run(g, inp, 2.5);
    for (const e of g.enemies) e.hp = e.maxHp = 1e6;
    const seen = new Set<number>();
    const note = () => g.nums.forEach((n) => seen.add(n.c));
    inp.attack = true;
    run(g, inp, 3, note); // Anastasya: cryo
    for (const hero of [1, 2, 3]) {
      inp.switchTo = hero;
      // Capitano fights in melee: stand next to an enemy
      if (hero === 2) {
        g.p.x = g.enemies[0]!.x;
        g.p.z = g.enemies[0]!.z + 2;
      }
      run(g, inp, 3, note);
    }
    expect([...seen].sort()).toEqual([0, 1, 2, 3]);
    expect(g.nums.every((n) => n.v > 0)).toBe(true);
  });
  it("Capitano's 2x monoliths stand three seconds, then shatter into spikes that keep damaging", () => {
    const g = createGame();
    startGame(g);
    const inp = idle();
    run(g, inp, 2.5);
    inp.switchTo = 2;
    step(g, inp, 1 / 60);
    const e = g.enemies[0]!;
    e.hp = e.maxHp = 1e7;
    e.speed = 0;
    e.x = g.p.x;
    e.z = g.p.z + 7;
    inp.burst = true;
    run(g, inp, 1.2);
    // the monolith is still standing: nothing has shattered into spikes yet
    expect(g.zones).toHaveLength(0);
    run(g, inp, 3.3); // all three have fallen and stood their full three seconds
    expect(g.zones.length).toBeGreaterThan(0);
    expect(CAP_Q.stand).toBe(3);
    expect(CAP_Q.scale).toBe(2);
    const zone = g.zones[0]!;
    e.x = zone.x;
    e.z = zone.z;
    const afterImpact = e.hp;
    run(g, inp, 2);
    expect(afterImpact - e.hp).toBeGreaterThanOrEqual(CAP_Q.spikeDmg * 3 * 0.9);
    expect(CAP_Q.spikeDur).toBeGreaterThanOrEqual(3);
    run(g, inp, 5);
    expect(g.zones).toHaveLength(0);
  });
  it("Capitano's ultimate hits harder than before, and both flight skills come back sooner", () => {
    expect(CAP_Q.dmg).toBeGreaterThan(330);
    expect(HEROES[0]!.eCd).toBeLessThan(20);
    expect(HEROES[2]!.eCd).toBeLessThan(11);
    expect(HEROES[2]!.qCd).toBeLessThan(20);
  });
  it("World Bosses appear at stages 10/20/30/40/50/60 with matching arenas and weather shifts", () => {
    expect([10, 20, 30, 40, 50, 60, 61].map(worldArena)).toEqual([0, 1, 5, 6, 2, 3, 4]);
    expect(worldArena(5)).toBe(-1);
    expect([10, 20, 30, 40, 50, 60].map((w) => bossDef(bossType(w)).name)).toEqual([
      "Cerberus Glasial",
      "Agni Penjaga Kaldera",
      "Mahapatih Gajah Mada",
      "Oda Nobunaga",
      "Qin Shi Huang",
      "Cyrus the Great",
    ]);
    expect([0, 1, 2, 3, 4, 9].map(weatherIndex)).toEqual([0, 1, 2, 3, 4, 4]);
  });
  it("three different bosses take turns, and later waves mix several monster kinds", () => {
    // 1 mini-boss resmi per region (5/15/25/35/45/55), semuanya berbeda
    expect(new Set([5, 15, 25, 35, 45, 55].map(miniBossIndex)).size).toBe(6);
    expect(BOSSES).toHaveLength(3);
    const w = waveSpec(4);
    expect([w.slimes, w.goblins, w.bats, w.brutes, w.shamans].filter((n) => n > 0).length).toBeGreaterThanOrEqual(4);
    const g = createGame();
    startGame(g);
    g.wave = 15;
    g.waveT = 0.1;
    run(g, idle(), 0.5);
    expect(g.enemies.find((e) => e.kind === 2)?.mini).toBe(miniBossIndex(15));
  });
  it("simulation runs: enemies spawn, E puts Anastasya in lance flight", () => {
    const g = createGame();
    startGame(g);
    const inp: Input = { mx: 0, my: 0, camYaw: 0, attack: true, skill: false, burst: false, dash: false, switchTo: -1 };
    for (let i = 0; i < 120; i++) step(g, inp, 1 / 60);
    expect(g.enemies.length).toBeGreaterThan(0);
    inp.skill = true;
    for (let i = 0; i < 60; i++) step(g, inp, 1 / 60);
    expect(g.heroes[0]!.eT).toBeGreaterThan(8.5);
    expect(g.p.y).toBeGreaterThan(1);
    inp.burst = true;
    for (let i = 0; i < 300; i++) step(g, inp, 1 / 60);
    expect(g.hailT).toBeGreaterThan(0);
  });
});