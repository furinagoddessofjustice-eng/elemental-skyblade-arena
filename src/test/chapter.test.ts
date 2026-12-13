import { describe, expect, it } from "vitest";
import { createGame, startGame, step } from "@/game/engine";
import { input } from "@/game/input";
import { CHAPTERS, chapterOf } from "@/game/rules";

const run = (g: ReturnType<typeof createGame>, sec: number) => { for (let t = 0; t < sec; t += 1 / 60) step(g, input, 1 / 60); };

describe("chapter & World Boss", () => {
  it("World Boss muncul tanpa kroco di lantai 25/50/75/100", () => {
    for (const w of [25, 50, 75, 100]) {
      const g = createGame(); startGame(g); g.wave = w; g.waveT = 0.01; g.enemies = [];
      run(g, 0.1);
      expect(g.enemies.length).toBeGreaterThan(0);
      expect(g.enemies.every((e) => e.kind === 2)).toBe(true);
    }
  });
  it("chapter TAMAT setelah lantai terakhirnya bersih", () => {
    const g = createGame(); startGame(g); g.wave = 25; g.chapterEnd = 25; g.waveT = 0; g.enemies = [];
    run(g, 0.1);
    expect(g.phase).toBe("chapter");
    expect(chapterOf(75).id).toBe(3);
    expect(CHAPTERS.map((c) => c.to)).toEqual([25, 50, 75, 100, 101]);
  });
});