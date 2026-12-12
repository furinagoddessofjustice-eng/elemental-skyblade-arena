import { describe, expect, it } from "vitest";
import { createGame, startGame, step, type Input } from "../game/engine";
import { MINI_BOSSES, miniBossIndex } from "../game/rules";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });

describe("boss biasa per zona", () => {
  it("maps four frost bosses on floors 1-25 and two bosses per later zone", () => {
    const names = [5, 10, 15, 20, 30, 35, 40, 45, 55, 60, 80, 85].map((w) => MINI_BOSSES[miniBossIndex(w)]?.name);
    expect(names).toEqual(["Yeti Raksasa", "Yuki-Onna", "Qalupalik", "Wendigo", "Iblis Neraka", "Banteng Neraka", "Banaspati", "Kuyang", "Malaikat Maut", "Wendigo", "Kesatria Surgawi", "Kesatria Berkuda"]);
    for (const w of [5, 10, 15, 20]) expect(MINI_BOSSES[miniBossIndex(w)]!.skills).toHaveLength(3);
    for (const w of [30, 35]) expect(MINI_BOSSES[miniBossIndex(w)]!.skills).toHaveLength(3);
    for (const w of [40, 45]) expect(MINI_BOSSES[miniBossIndex(w)]!.skills).toHaveLength(4);
    for (const w of [55, 60, 80, 85]) expect(MINI_BOSSES[miniBossIndex(w)]!.skills).toHaveLength(2);
  });
  it.each([5, 10, 15, 20, 30, 35, 40, 45, 55, 60, 80, 85])("stage %i boss uses all its skills and can hurt the hero", (stage) => {
    const g = createGame(); startGame(g);
    g.wave = stage; g.waveT = 0.01; g.enemies = [];
    step(g, idle(), 0.02);
    const boss = g.enemies.find((e) => e.kind === 2);
    if (!boss) throw new Error("Missing boss");
    expect(boss.mini).toBe(miniBossIndex(stage));
    g.enemies = [boss];
    g.hp = g.maxHp = 1e9;
    const seen = new Set<number>();
    let hurt = false;
    for (let i = 0; i < 2400; i++) {
      boss.hp = boss.maxHp;
      const before = g.hp;
      g.p.iframe = 0;
      step(g, idle(), 1 / 60);
      if (g.hp < before - 1) hurt = true;
      if (boss.attack >= 0) seen.add(boss.attack);
      expect(Number.isFinite(boss.x) && Number.isFinite(boss.z) && Number.isFinite(boss.y)).toBe(true);
    }
    const n = MINI_BOSSES[miniBossIndex(stage)]!.skills.length;
    expect([...seen].sort()).toEqual(Array.from({ length: n }, (_, i) => i));
    expect(hurt).toBe(true);
  });
});