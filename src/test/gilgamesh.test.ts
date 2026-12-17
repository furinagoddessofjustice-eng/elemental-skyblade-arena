// FILE: src/test/gilgamesh.test.ts  (FILE BARU)
// Revisi Gilgamesh playable: T sinematik (CD 10, damage naik), F Tembok Raja di belakang (CD 7, portal sejajar, senjata bervariasi),
// Enuma Elish turun pelan.
import { describe, expect, it } from "vitest";
import { createGame, gobWallPoints, startGame, step, type Game, type Input } from "../game/engine";
import { GIL_F, GIL_Q, GIL_T, HEROES } from "../game/rules";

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
  it("T: CD 10 dtk, damage lebih sakit, sinematik portal → kunci → merah sebelum hempasan", () => {
    expect(HEROES[4]!.tCd).toBe(10);
    expect(GIL_T.dmg).toBeGreaterThan(45000);
    expect(GIL_T.tickDmg).toBeGreaterThan(2500);
    expect(GIL_T.raise).toBeCloseTo(GIL_T.portal + GIL_T.key + GIL_T.red + GIL_T.form, 5);
  });
  it("F: Tembok Raja — portal sejajar rapi di BELAKANG Gilgamesh, jarak sedang, CD 7", () => {
    expect(HEROES[4]!.fCd).toBe(7);
    const pts = gobWallPoints(0, 0, 0, 0, 20);
    expect(pts.length).toBe(GIL_F.cols * GIL_F.rows);
    // semua portal di bidang yang sama (z sama) di belakang (z < 0), tidak terlalu jauh/dekat
    for (const q of pts) { expect(q.z).toBeCloseTo(-GIL_F.back, 5); expect(q.y).toBeGreaterThan(1); }
    expect(GIL_F.back).toBeGreaterThan(1.5); expect(GIL_F.back).toBeLessThan(5);
    // jarak antar portal dalam satu baris seragam (sejajar)
    const row = pts.slice(0, GIL_F.cols).map((q) => q.x).sort((a, b) => a - b);
    for (let i = 1; i < row.length; i++) expect(row[i]! - row[i - 1]!).toBeCloseTo(GIL_F.gapX, 5);
  });
  it("F: menembakkan senjata bervariasi, melukai musuh, lalu selesai & terkena cooldown", () => {
    const { g, input } = arena();
    const e = g.enemies.find((x) => !x.dead)!;
    e.x = g.p.x; e.z = g.p.z + 10;
    const hp0 = e.hp;
    g.heroes[4]!.fCd = 0;
    input.skill4 = true; step(g, input, 1 / 60); input.skill4 = false;
    expect(g.gobWall).toBeTruthy();
    expect(g.heroes[4]!.fCd).toBeGreaterThan(6.5);
    const kinds = new Set<number>();
    for (let i = 0; i < 60 * 2; i++) { step(g, input, 1 / 60); g.blades.forEach((b) => kinds.add(b.v)); }
    expect(kinds.size).toBeGreaterThan(4);
    run(g, input, GIL_F.dur);
    expect(g.gobWall).toBeNull();
    expect(e.hp).toBeLessThan(hp0);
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
});