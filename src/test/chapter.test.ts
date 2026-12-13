import { describe, expect, it } from "vitest";
import { createGame, pendingReinforcements, startGame, step } from "@/game/engine";
import { input } from "@/game/input";
import { CHAPTERS, chapterOf } from "@/game/rules";

const run = (g: ReturnType<typeof createGame>, sec: number) => { for (let t = 0; t < sec; t += 1 / 60) step(g, input, 1 / 60); };

describe("chapter & World Boss", () => {
  it("World Boss muncul tanpa kroco di lantai 10/20/30/40", () => {
    for (const w of [10, 20, 30, 40]) {
      const g = createGame(); startGame(g); g.wave = w; g.waveT = 0.01; g.enemies = [];
      run(g, 0.1);
      expect(g.enemies.length).toBeGreaterThan(0);
      expect(g.enemies.every((e) => e.kind === 2)).toBe(true);
    }
  });
  it("chapter TAMAT setelah lantai terakhirnya bersih", () => {
    const g = createGame(); startGame(g); g.wave = 10; g.chapterEnd = 10; g.waveT = 0; g.enemies = [];
    run(g, 0.1);
    expect(g.phase).toBe("chapter");
    expect(chapterOf(25).id).toBe(3);
    expect(CHAPTERS.map((c) => c.to)).toEqual([10, 20, 30, 40, 50, 60, 61]);
  });
  it("lantai biasa dibuka 4 musuh melee, bala bantuan + 1 elit datang saat sisa ≤ 2", () => {
    const g = createGame(); startGame(g); g.wave = 7; g.waveT = 0.01; g.enemies = [];
    run(g, 0.05);
    expect(g.enemies).toHaveLength(4);
    expect(g.enemies.every((e) => e.kind === 0 || e.kind === 1)).toBe(true);
    expect(pendingReinforcements(g)).toBeGreaterThan(0);
    for (const e of g.enemies.slice(0, 2)) e.dead = true;
    g.enemies = g.enemies.filter((e) => !e.dead);
    run(g, 0.05);
    // 2 sisa + 4 bala bantuan + 1 elit
    expect(g.enemies.filter((e) => !e.dead).length).toBe(7);
    expect(g.enemies.some((e) => e.elite > 0)).toBe(true);
  });
});