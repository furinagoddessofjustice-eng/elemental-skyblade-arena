import { afterEach, describe, expect, it, vi } from "vitest";
import { createGame, startGame, startWorldBossTest, step, type Input } from "../game/engine";
import { BASE_HP, CAP_Q, bossTestBuffs } from "../game/rules";
const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
afterEach(() => vi.restoreAllMocks());
describe("world boss practice", () => {
  it.each([[10, 3, 3], [20, 4, 7], [30, 8, 11], [40, 9, 15], [50, 5, 19], [60, 6, 23]])("jumps to stage %i with its matching boss and earned ascension", (stage, boss, stacks) => {
    const g = createGame(); expect(startWorldBossTest(g, stage)).toBe(true);
    expect(g.wave).toBe(stage); expect(g.enemies).toHaveLength(1); expect(g.enemies[0]?.boss).toBe(boss);
    expect(g.bossKills).toBe(stacks); expect(g.hp).toBe(BASE_HP * (1 + stacks * 0.25));
    expect(g.hp).toBe(g.maxHp); expect(g.p.iframe).toBe(0);
    expect(bossTestBuffs(stage).dmgMul).toBeCloseTo(1 + stacks * 0.2);
    expect(g.heroes.every((h) => h.eCd === 0 && h.qCd === 0)).toBe(true);
  });
  it("invalid stages leave the run untouched", () => {
    const g = createGame(); startGame(g); g.hp = 500;
    for (const stage of [0, 5, 11, 25, 45, 101, NaN]) expect(startWorldBossTest(g, stage)).toBe(false);
    expect(g.hp).toBe(500); expect(g.wave).toBe(1);
  });
  it("practice ends after its boss rather than skipping into campaign progression", () => {
    const g = createGame(); startWorldBossTest(g, 10); g.enemies = [];
    step(g, idle(), 1 / 60); expect(g.phase).toBe("victory"); expect(g.wave).toBe(10);
    startGame(g); expect(g.bossTest).toBe(false); expect(g.bossKills).toBe(0); expect(g.hp).toBe(1200); expect(g.wave).toBe(1);
  });
  it("Capitano mountains deal an extra 180 damage on landing before the unchanged shatter", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const g = createGame(); startWorldBossTest(g, 10); g.bossKills = 0; g.active = 2;
    const e = g.enemies[0]; if (!e) throw new Error("Missing boss");
    e.spawnT = 0; e.hp = e.maxHp = 100000; e.freezeT = 99;
    const input = idle(); input.burst = true;
    for (let i = 0; i < 90; i++) step(g, input, 1 / 60);
    expect(CAP_Q.fallDmg).toBe(180); expect(100000 - e.hp).toBeCloseTo(5103);
    expect(g.zones).toHaveLength(0); expect(CAP_Q.dmg).toBe(1120);
  });
});