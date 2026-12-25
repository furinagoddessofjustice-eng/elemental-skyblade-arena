// REVISI v40 — Wujud bayangan Firman (Shadow of Vanitas) — rombak skill hitam-biru + lompat waktu Jelajah
import { describe, expect, it } from "vitest";
import { createGame, damage, practiceTimeSkip, setPracticeExplore, startGame, startPractice, step, type Game, type Input } from "../game/engine";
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
  it("E Blink Backstab: appears BEHIND the enemy, cuts its back with blood, knocks it far and stuns 1 s", () => {
    const { g, input } = arena();
    const e = g.enemies[0]!;
    e.freezeT = 0;
    e.x = g.p.x; e.z = g.p.z + 6;
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    const hp0 = e.hp, z0 = e.z;
    press(g, input, "skill");
    expect(g.firman.shadow!.blink).not.toBeNull();
    run(g, input, FIRMAN_SHADOW.blink.delay + 0.05);
    expect(g.p.z).toBeGreaterThan(z0); // muncul di BELAKANG musuh
    expect(e.hp).toBeLessThan(hp0);
    expect(e.bindT).toBeGreaterThan(0.8);
    expect(e.z - z0).toBeLessThan(-FIRMAN_SHADOW.blink.knock * 0.5); // terpental menjauh dari Firman
    expect(g.firman.shadow!.blood.length).toBeGreaterThan(0);
  });
  it("Q Hundred Azure Threads binds enemies and lowers DEF by 70%", () => {
    const { g, input } = arena();
    const e = g.enemies[0]!;
    e.x = g.p.x + 4; e.z = g.p.z + 6; e.freezeT = 0;
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    press(g, input, "burst");
    expect(g.firman.shadow!.threads).not.toBeNull();
    run(g, input, FIRMAN_SHADOW.thread.rise + 0.05);
    expect(g.firman.shadow!.threads!.ids).toContain(e.id);
    expect(e.bindT).toBeGreaterThan(0);
    expect(e.shDefT ?? 0).toBeGreaterThan(0);
    // DEF −70% → damage yang diterima ≈ 3,33×
    const avg = (n: number) => { let s2 = 0; for (let i = 0; i < n; i++) { const h0 = e.hp; damage(g, e, 100, { c: 10, source: FIRMAN_HERO, reaction: false }); s2 += h0 - e.hp; } return s2 / n; };
    const withDown = avg(200);
    e.shDefT = 0;
    const normal = avg(200);
    expect(withDown / normal).toBeGreaterThan(2.8);
    expect(g.firman.shadow!.blood.length).toBeGreaterThan(0);
  });
  it("Q threads (v42) fall from the sky & rise from the ground across the whole area: enemies on every side get bound", () => {
    const { g, input } = arena();
    const es = g.enemies.slice(0, 4);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    es.forEach((e, i) => { e.x = g.p.x + dirs[i]![0]! * 20; e.z = g.p.z + dirs[i]![1]! * 20; e.freezeT = 0; e.r = Math.max(e.r, 1.2); });
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    press(g, input, "burst");
    run(g, input, FIRMAN_SHADOW.thread.rise + 0.1);
    const ids = g.firman.shadow!.threads!.ids;
    expect(es.filter((e) => ids.includes(e.id)).length).toBe(4);
    const pts = g.firman.shadow!.threads!.pts!;
    expect(pts.length).toBe(FIRMAN_SHADOW.thread.n);
    expect(pts.some((q) => q.up) && pts.some((q) => !q.up)).toBe(true);
    // benang diarahkan tepat ke musuh
    for (const e of es) expect(pts.some((q) => Math.hypot(q.x - e.x, q.z - e.z) < 1.5)).toBe(true);
  });
  it("C Abyssal Bloodthorn: dark slime spikes erupt in an AoE, damage + root enemies, then cooldown", () => {
    const { g, input } = arena();
    const e = g.enemies[0]!;
    e.x = g.p.x; e.z = g.p.z + 8; e.freezeT = 0;
    expect(FIRMAN_SHADOW.spike.r2).toBeGreaterThanOrEqual(18);
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    press(g, input, "skill5");
    expect(g.firman.shadow!.spikes).not.toBeNull();
    const h0 = e.hp;
    run(g, input, FIRMAN_SHADOW.spike.rise2 + 0.1);
    expect(e.hp).toBeLessThan(h0);
    expect(e.bindT).toBeGreaterThan(0);
    expect(g.firman.shadow!.cCd ?? 0).toBeGreaterThan(0);
    run(g, input, FIRMAN_SHADOW.spike.life);
    expect(g.firman.shadow!.spikes).toBeNull();
  });
  it("R Shadow Blink Thrust is MANUAL: one press = one teleport stab, up to 10, then cooldown", () => {
    const { g, input } = arena();
    const e = g.enemies[0]!;
    e.x = g.p.x; e.z = g.p.z + 5;
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    press(g, input, "skill2");
    expect(g.firman.shadow!.stab!.n).toBe(1);
    run(g, input, 0.5);
    expect(g.firman.shadow!.stab!.n).toBe(1); // tidak menyerang sendiri
    for (let i = 2; i <= 10; i++) {
      press(g, input, "skill2");
      run(g, input, 0.15); // tekan saat hit-stop disimpan lalu keluar → hitungan naik tepat 1 per tekan
      expect(g.firman.shadow!.stab!.n).toBe(i);
    }
    run(g, input, 0.4);
    expect(g.firman.shadow!.stab).toBeNull();
    expect(g.heroes[FIRMAN_HERO]!.rCd).toBeGreaterThan(0);
    expect(e.hp).toBeLessThan(e.maxHp);
  });
  it("T Sovereign: 15 s, dash becomes a teleport, 8-move combo with guaranteed crits", () => {
    const { g, input } = arena();
    const e = g.enemies[0]!;
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    press(g, input, "skill3");
    expect(g.firman.shadow!.odT).toBeCloseTo(FIRMAN_SHADOW.od.dur, 1);
    run(g, input, 0.5);
    const x0 = g.p.x, z0 = g.p.z;
    press(g, input, "dash");
    expect(Math.hypot(g.p.x - x0, g.p.z - z0)).toBeGreaterThan(FIRMAN_SHADOW.od.blink * 0.6); // teleport instan
    expect(g.firman.shadow!.tele.length).toBeGreaterThan(0);
    e.x = g.p.x + Math.sin(g.p.yaw) * 3; e.z = g.p.z + Math.cos(g.p.yaw) * 3;
    const steps = new Set<number>();
    input.attack = true;
    for (let i = 0; i < 400 && steps.size < 8; i++) { step(g, input, 1 / 60); const sl = g.firman.shadow!.slashes.at(-1); if (sl && sl.k >= 10) steps.add(sl.k); }
    input.attack = false;
    expect(steps.size).toBe(8);
    expect(e.hp).toBeLessThan(e.maxHp);
    expect(g.firman.shadow!.blood.length).toBeGreaterThan(0);
  });
  it("F Obsidian Blue Atomic: 3 s barrier, then 100,000,000 true damage to every enemy on the map", () => {
    const { g, input } = arena();
    const far = g.enemies[0]!;
    far.x = g.p.x + 90; far.z = g.p.z;
    far.shield = 1e9; // perisai pun ditembus
    for (const e of g.enemies) { e.hp = e.maxHp = 5e8; }
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    press(g, input, "skill4");
    expect(g.firman.shadow!.atomic).not.toBeNull();
    expect(g.sfx).toContain("shadow_barrier");
    run(g, input, FIRMAN_SHADOW.ult.dome - 0.2);
    expect(far.hp).toBe(5e8);
    run(g, input, 0.4);
    expect(5e8 - far.hp).toBe(FIRMAN_SHADOW.ult.dmg);
    expect(FIRMAN_SHADOW.ult.dmg).toBe(100_000_000);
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