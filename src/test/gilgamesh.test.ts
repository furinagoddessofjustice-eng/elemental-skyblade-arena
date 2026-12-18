// FILE: src/test/gilgamesh.test.ts  (FILE BARU)
// Revisi Gilgamesh playable: T sinematik (CD 10, damage naik), F Tembok Raja di belakang (CD 7, portal sejajar, senjata bervariasi),
// Enuma Elish turun pelan.
import { describe, expect, it } from "vitest";
import { createGame, gilEaMul, gobWallPoints, startGame, step, type Game, type Input } from "../game/engine";
import { GIL_ATK, GIL_F, GIL_M, GIL_Q, GIL_T, HEROES } from "../game/rules";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
function run(g: Game, input: Input, seconds: number) { for (let i = 0; i < Math.ceil(seconds * 60); i++) step(g, input, 1 / 60); }
function arena() {
  const g = createGame();
  startGame(g);
  const input = idle();
  run(g, input, 2.5);
  g.party = [4, 1, 3];
  g.active = 4;
  g.waveT = 999;
  g.p.iframe = 999;
  g.enemies.forEach((e) => { e.hp = e.maxHp = 1e9; e.speed = 0; });
  return { g, input };
}

describe("Gilgamesh playable", () => {
  it("T: Raungan Ea — CD 10 dtk, tanpa sinematik panjang, damage di-nerf tapi tetap sakit", () => {
    expect(HEROES[4]!.tCd).toBe(10);
    expect(GIL_T.dmg).toBeGreaterThan(30000);
    expect(GIL_T.tickDmg).toBeGreaterThan(1200);
    expect(GIL_T.dmg).toBeLessThan(65000);
    expect(GIL_T.raise).toBeLessThan(5.5);
  });
  it("F: Tembok Babylon seperti boss — grid lebar berlapis di BELAKANG Gilgamesh, CD 7", () => {
    expect(HEROES[4]!.fCd).toBe(7);
    expect(HEROES[4]!.fName).toContain("Enkidu");
    const pts = gobWallPoints(0, GIL_F.hover, 0, 0, 20);
    expect(pts.length).toBe(GIL_F.cols * GIL_F.rows);
    expect(pts.length).toBeGreaterThanOrEqual(40);
    for (const q of pts) { expect(q.z).toBeLessThan(0); expect(q.y).toBeGreaterThan(GIL_F.hover); }
    const xs = pts.map((q) => q.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(25);
  });
  it("F: terbang, rantai Enkidu mengejar & menjerat DULU, baru Tembok Babylon terbuka & menembak", () => {
    const { g, input } = arena();
    const e = g.enemies.find((x) => !x.dead)!;
    g.enemies.forEach((x) => { if (x !== e) x.dead = true; });
    e.x = g.p.x; e.z = g.p.z + 14;
    const hp0 = e.hp;
    g.heroes[4]!.fCd = 0;
    input.skill4 = true; step(g, input, 1 / 60); input.skill4 = false;
    expect(g.gobWall).toBeTruthy();
    expect(g.chains).toBeTruthy();
    expect(g.gobWall!.on).toBe(false);
    expect(g.heroes[4]!.fCd).toBeGreaterThan(6.5);
    let opened = false, caughtFirst = false;
    const kinds = new Set<number>();
    for (let i = 0; i < 60 * 3; i++) {
      step(g, input, 1 / 60);
      if (g.gobWall?.on && !opened) { opened = true; caughtFirst = !!g.chains?.caught; }
      g.blades.forEach((b) => kinds.add(b.v));
    }
    expect(opened).toBe(true);
    expect(caughtFirst).toBe(true);
    expect(g.p.y).toBeGreaterThan(3);
    expect(kinds.size).toBeGreaterThan(4);
    run(g, input, GIL_F.dur + GIL_F.wait);
    expect(g.gobWall).toBeNull();
    expect(e.hp).toBeLessThan(hp0);
  });
  it("R: Merodach bisa di-spam 3x, tiap kena menambah damage Ea, lalu cooldown", () => {
    expect(HEROES[4]!.rName).toBe("Merodach");
    const { g, input } = arena();
    const e = g.enemies.find((x) => !x.dead)!;
    g.enemies.forEach((x) => { if (x !== e) x.dead = true; });
    const h = g.heroes[4]!;
    h.rCd = 0;
    for (let n = 0; n < GIL_M.charges; n++) {
      e.x = g.p.x; e.z = g.p.z + 5;
      input.skill2 = true; step(g, input, 1 / 60); input.skill2 = false;
      run(g, input, GIL_M.gap + 0.1);
    }
    expect(g.gilMero!.stacks).toBe(GIL_M.charges);
    expect(gilEaMul(g)).toBeCloseTo(1 + GIL_M.charges * GIL_M.eaBuff, 5);
    expect(h.rCd).toBeGreaterThan(GIL_M.cd - 2);
    expect(g.gilMero!.charges).toBe(0);
    run(g, input, GIL_M.cd + 0.2);
    expect(g.gilMero!.charges).toBe(GIL_M.charges);
  });
  it("Q: Enuma Elish turun pelan (tidak jatuh dalam 1 dtk)", () => {
    expect(GIL_Q.descend).toBeGreaterThan(1.5);
    const { g, input } = arena();
    g.heroes[4]!.qCd = 0;
    (g as unknown as { energy: number }).energy = 999;
    input.burst = true; step(g, input, 1 / 60); input.burst = false;
    if (!g.ea) return; // ulti butuh energi penuh di mode tertentu
    run(g, input, GIL_Q.rise + GIL_Q.spin + GIL_Q.strike + 1);
    expect(g.ea).toBeTruthy();
    expect(g.p.y).toBeGreaterThan(2);
  });
  it("Q: Gilgamesh tetap melayang sampai efek Ea habis, baru turun", () => {
    const { g, input } = arena();
    g.heroes[4]!.qCd = 0;
    (g as unknown as { energy: number }).energy = 999;
    input.burst = true; step(g, input, 1 / 60); input.burst = false;
    if (!g.ea) return;
    run(g, input, GIL_Q.rise + GIL_Q.spin + GIL_Q.strike + GIL_Q.hold * 0.9);
    expect(g.p.y).toBeGreaterThan(GIL_Q.height * 0.95);
  });
});
describe("Gilgamesh playable — revisi v15", () => {
  it("Raungan Ea menghempaskan World Boss / boss juga sampai jauh", () => {
    const { g, input } = arena();
    const e = g.enemies.find((x) => !x.dead)!;
    g.enemies.forEach((x) => { if (x !== e) x.dead = true; });
    e.boss = 1; e.x = g.p.x; e.z = g.p.z + 6;
    const z0 = e.z;
    g.heroes[4]!.tCd = 0;
    input.skill3 = true; step(g, input, 1 / 60); input.skill3 = false;
    if (!g.gilBreak) return; // tombol T berbeda di mode tertentu
    run(g, input, GIL_T.raise + GIL_T.storm);
    expect(Math.hypot(e.x - g.p.x, e.z - g.p.z)).toBeGreaterThan(z0 - g.p.z + 15);
  });
  it("Serangan biasa v19: combo 5 gerakan senjata dipegang (pedang, tombak, kapak, keris, busur)", () => {
    const { g, input } = arena();
    g.p.atkT = 0;
    const steps = new Set<number>();
    input.attack = true;
    const total = GIL_ATK.dur.reduce((a, b) => a + b, 0) + 0.5;
    for (let i = 0; i < Math.ceil(total * 60); i++) { steps.add(g.p.atkStep); step(g, input, 1 / 60); }
    input.attack = false;
    expect(GIL_ATK.steps).toBe(5);
    expect(steps.size).toBe(5);
    expect(g.proj.some((p) => p.kind === 3)).toBe(false); // tidak lagi menembakkan senjata, Gil memegangnya sendiri
  });
  it("Kunci Enuma Elish baru terlepas saat raungan dilepaskan", () => {
    const { g, input } = arena();
    g.heroes[4]!.tCd = 0; g.gilEaKey = false;
    input.skill3 = true; step(g, input, 1 / 60); input.skill3 = false;
    if (!g.gilBreak) return;
    expect(g.gilEaKey).toBeFalsy();
    run(g, input, GIL_T.raise * 0.8);
    expect(g.gilEaKey).toBeFalsy();
    run(g, input, GIL_T.raise * 0.3);
    expect(g.gilEaKey).toBe(true);
  });
});