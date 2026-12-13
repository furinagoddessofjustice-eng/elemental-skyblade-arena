import { afterEach, describe, expect, it, vi } from "vitest";
import { createGame, startWorldBossTest, step, type Input } from "../game/engine";
import { BOSS_BLESSING, constrainTerrain, organicArenaRadius, WORLD_ATTACKS, WORLD_NUKES } from "../game/rules";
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
    const g=createGame(); startWorldBossTest(g,10);
    const boss=g.enemies[0]; if (!boss) throw new Error("Missing boss");
    boss.freezeT=100; boss.spawnT=0;
    g.hp=2000;
    g.tele.push({shape:0,x:g.p.x,z:g.p.z,yaw:0,r:3,ang:0,t:0,dur:.01,dmg:400});
    step(g,idle(),.02);
    expect(g.hp).toBeCloseTo(2000+g.maxHp*.012*.02-300);
  });
  it("recharges skills faster and regenerates health only while a boss is alive", () => {
    const g=createGame(); startWorldBossTest(g,20);
    const hero=g.heroes[0]; if(!hero) throw new Error("Missing hero");
    hero.eCd=hero.qCd=10; g.hp=1000;
    step(g,idle(),.05);
    expect(hero.eCd).toBeCloseTo(9.935); expect(hero.qCd).toBeCloseTo(9.935);
    expect(g.hp).toBeCloseTo(1000+g.maxHp*.012*.05);
    g.enemies=[]; step(g,idle(),.05);
    expect(hero.eCd).toBeCloseTo(9.885);
    expect(g.hp).toBeCloseTo(1000+g.maxHp*.012*.05);
  });
  it.each([10,20])("uses 2 skills in phase 1 and 3 other skills plus a cinematic nuke in phase 2 at stage %i", (stage) => {
    vi.spyOn(Math,"random").mockReturnValue(.1);
    const g=createGame();startWorldBossTest(g,stage);
    const boss=g.enemies[0];if(!boss) throw new Error("Missing boss");
    boss.spawnT=0;
    const run = (n:number) => { const out:number[]=[]; for(let i=0;i<n;i++) {
      boss.wind=0;boss.atkCd=0;boss.mv=null;g.bossNuke=null;g.bfx=[];
      g.tele=[];g.timed=[];
      step(g,idle(),.02);
      out.push(boss.attack);
      expect(g.tele.length+g.timed.length+g.bfx.length+(g.bossNuke ? 1 : 0)).toBeGreaterThan(0);
    } return out; };
    const p1=run(4);
    expect(new Set(p1)).toEqual(new Set([0,1]));
    boss.phase=2;boss.attack=7;
    expect(run(4)).toEqual([2,3,4,7]);
    expect(WORLD_ATTACKS[(stage/10)-1]).toHaveLength(8);
  });
  it.each([10,20])("stage %i nuke preserves its safe counterplay and damages an exposed hero", (stage) => {
    const prepare = () => {
      const g=createGame();startWorldBossTest(g,stage);
      const boss=g.enemies[0];if(!boss) throw new Error("Missing boss");
      boss.spawnT=0;boss.phase=2;boss.attack=4;boss.wind=0;boss.atkCd=0;
      step(g,idle(),.02);
      const nuke=g.bossNuke;if(!nuke) throw new Error("Missing nuke");
      nuke.t=nuke.dur-.02;nuke.tick=99;
      return {g,nuke};
    };
    const safe=prepare();
    if(safe.nuke.safe[0]) { safe.g.p.x=safe.nuke.safe[0].x;safe.g.p.z=safe.nuke.safe[0].z; }
    else { safe.g.p.x=19;safe.g.p.z=0; }
    const safeHp=safe.g.hp;
    step(safe.g,idle(),.02);
    expect(safe.nuke.done).toBe(true);
    expect(safe.g.hp).toBe(safeHp);
    const exposed=prepare();
    exposed.g.p.x=0;exposed.g.p.z=0;exposed.g.p.iframe=0;
    const exposedHp=exposed.g.hp;
    step(exposed.g,idle(),.02);
    expect(exposed.g.hp).toBeLessThan(exposedHp);
    expect(WORLD_NUKES[(stage/10)-1]?.dur).toBeGreaterThanOrEqual(4);
  });
  it("ring attacks spare their inner safe zone but hit the marked band", () => {
    const g=createGame();startWorldBossTest(g,20);
    const boss=g.enemies[0];if(!boss) throw new Error("Missing boss");
    boss.freezeT=99;boss.spawnT=0;
    g.p.x=0;g.p.z=0;g.p.iframe=0;
    g.tele.push({shape:2,x:0,z:0,yaw:0,r:10,ang:.6,t:0,dur:.01,dmg:400});
    const hp=g.hp;step(g,idle(),.02);expect(g.hp).toBe(hp);
    g.p.x=8;g.p.z=0;g.p.iframe=0;
    g.tele.push({shape:2,x:0,z:0,yaw:0,r:10,ang:.6,t:0,dur:.01,dmg:400});
    step(g,idle(),.02);expect(g.hp).toBeLessThan(hp);
  });
  it("matches organic ice/cosmic/celestial floors and clips the basalt banks", () => {
    // REVISI PEMADATAN: World Boss kini di Lantai 10/20/30/40
    expect(constrainTerrain(10,40,0).x).toBeCloseTo(organicArenaRadius(10,0));
    const caldera = constrainTerrain(20,40,28);
    expect(Math.hypot(caldera.x,caldera.z)).toBeCloseTo(organicArenaRadius(20,Math.atan2(28,40)));
    expect(constrainTerrain(30,40,0).x).toBeCloseTo(organicArenaRadius(30,0));
    expect(constrainTerrain(40,40,0).x).toBeCloseTo(organicArenaRadius(40,0));
    expect(constrainTerrain(60,0,40).z).toBeCloseTo(organicArenaRadius(60,Math.PI/2));
    // Arena Persia (Cyrus, Lantai 60) aktual: WORLD_ARENA_SCALE 1.35 × CYRUS_ARENA_R 24 = 32.4
    expect(organicArenaRadius(60,0)).toBeCloseTo(32.4);
    // Lantai 1-9 memakai arena hutan salju yang lebih luas (radius 27)
    expect(Math.hypot(...Object.values(constrainTerrain(1,30,30)))).toBeCloseTo(27);
    // Lantai 11-19 memakai arena kawah gunung berapi (radius 30)
    expect(Math.hypot(...Object.values(constrainTerrain(15,30,30)))).toBeCloseTo(30);
    // Lantai 41-49 memakai arena Dinasti Qin (CHINA_ARENA_R = 30); 21-29 Nusantara (30)
    expect(Math.hypot(...Object.values(constrainTerrain(45,30,30)))).toBeCloseTo(30);
    expect(Math.hypot(...Object.values(constrainTerrain(25,30,30)))).toBeCloseTo(30);
  });
});