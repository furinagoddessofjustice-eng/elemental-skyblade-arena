import { afterEach, describe, expect, it, vi } from "vitest";
import { createGame, startWorldBossTest, step, type Input } from "../game/engine";
import { BOSS_BLESSING, constrainTerrain, WORLD_ATTACKS } from "../game/rules";
import { resolutionRatio } from "../game/performance";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
afterEach(() => vi.restoreAllMocks());

describe("boss battle upgrades", () => {
  it.each([[392,732],[732,392],[1280,800],[360,740]])("never renders below the requested 740p floor at %ix%i", (w,h) => {
    for (const tier of [0,1,2]) expect(Math.min(w,h)*resolutionRatio(w,h,tier)).toBeGreaterThanOrEqual(740);
  });
  it("provides additional boss damage and defensive buffs", () => {
    expect(BOSS_BLESSING.damage).toBe(1.35);
    expect(BOSS_BLESSING.reduction).toBe(.25);
    const g=createGame(); startWorldBossTest(g,25);
    const boss=g.enemies[0]; if (!boss) throw new Error("Missing boss");
    boss.freezeT=100; boss.spawnT=0;
    g.hp=2000;
    g.tele.push({shape:0,x:g.p.x,z:g.p.z,yaw:0,r:3,ang:0,t:0,dur:.01,dmg:400});
    step(g,idle(),.02);
    expect(g.hp).toBeCloseTo(2000+g.maxHp*.012*.02-300);
  });
  it("recharges skills faster and regenerates health only while a boss is alive", () => {
    const g=createGame(); startWorldBossTest(g,50);
    const hero=g.heroes[0]; if(!hero) throw new Error("Missing hero");
    hero.eCd=hero.qCd=10; g.hp=1000;
    step(g,idle(),.05);
    expect(hero.eCd).toBeCloseTo(9.935); expect(hero.qCd).toBeCloseTo(9.935);
    expect(g.hp).toBeCloseTo(1000+g.maxHp*.012*.05);
    g.enemies=[]; step(g,idle(),.05);
    expect(hero.eCd).toBeCloseTo(9.885);
    expect(g.hp).toBeCloseTo(1000+g.maxHp*.012*.05);
  });
  it.each([25,50,75,100])("cycles five distinct patterns with visible warnings at stage %i", (stage) => {
    vi.spyOn(Math,"random").mockReturnValue(.1);
    const g=createGame();startWorldBossTest(g,stage);
    const boss=g.enemies[0];if(!boss) throw new Error("Missing boss");
    boss.spawnT=0;
    const patterns=[];
    for(let i=0;i<5;i++) {
      boss.wind=0;boss.atkCd=0;
      g.tele=[];g.timed=[];
      step(g,idle(),.02);
      patterns.push(boss.attack);
      expect(g.tele.length+g.timed.length).toBeGreaterThan(0);
    }
    expect(patterns).toEqual([0,1,2,3,4]);
    expect(WORLD_ATTACKS[(stage/25)-1]).toHaveLength(5);
  });
  it("allows square corners, clips basalt banks and confines cosmic bridges to their actual footprints", () => {
    expect(constrainTerrain(25,20,20)).toEqual({x:20,z:20});
    expect(constrainTerrain(50,30,21)).toEqual({x:17.8,z:21});
    expect(constrainTerrain(75,20,0)).toEqual({x:20,z:0});
    expect(constrainTerrain(75,20,15)).toEqual({x:12,z:15});
    expect(constrainTerrain(100,30,30)).toEqual({x:20,z:21});
    expect(Math.hypot(...Object.values(constrainTerrain(1,20,20)))).toBeCloseTo(20);
  });
});