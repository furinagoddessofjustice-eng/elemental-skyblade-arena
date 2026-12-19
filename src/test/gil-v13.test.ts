// Revisi v14 Gilgamesh playable: pilar F (Pilar Pemisah Langit) mengejar target sejauh apapun.
import { describe, expect, it } from "vitest";
import { createGame, startGame, step, type Game, type Input } from "../game/engine";
import { GIL_EA_SK } from "../game/rules";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
function run(g: Game, input: Input, seconds: number) { for (let i = 0; i < Math.ceil(seconds * 60); i++) step(g, input, 1 / 60); }

describe("Gilgamesh v14 — Pilar Pemisah Langit", () => {
  it("F: pilar mengejar musuh jauh yang bergerak sampai jatuh", () => {
    const g = createGame(); startGame(g);
    const input = idle(); run(g, input, 2.5);
    g.party = [4, 1, 3]; g.active = 4; g.waveT = 999; g.p.iframe = 999;
    g.enemies.forEach((e) => { e.hp = e.maxHp = 1e9; e.speed = 0; });
    const live = g.enemies.filter((e) => !e.dead && e.spawnT <= 0);
    const far = live[0]!;
    live.slice(1).forEach((e) => { e.dead = true; });
    g.p.x = 0; g.p.z = 0;
    far.x = 70; far.z = 0;
    g.gilEaKey = true;
    g.heroes[4]!.fCd = 0;
    input.skill4 = true; step(g, input, 1 / 60); input.skill4 = false;
    const s = g.gilEaSk!;
    expect(s).toBeTruthy();
    expect(s.k).toBe(1);
    // target berpindah selama pilar masih mengisi di langit
    far.x = 60; far.z = 25;
    const first = s.pts[0]!;
    run(g, input, first.at - 0.02);
    expect(Math.hypot(first.x - far.x, first.z - far.z)).toBeLessThan(GIL_EA_SK.f.r + far.r);
  });
});