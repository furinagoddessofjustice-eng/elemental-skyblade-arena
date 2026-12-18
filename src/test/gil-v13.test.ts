// Revisi v13 Gilgamesh playable: T sampai ujung arena + knockback ke tepi; Q (Enuma Elish) efek habis sebelum turun.
import { describe, expect, it } from "vitest";
import { createGame, gilBreakLen, startGame, step, type Game, type Input } from "../game/engine";
import { GIL_Q, GIL_T, arenaEdgeR } from "../game/rules";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
function run(g: Game, input: Input, seconds: number) { for (let i = 0; i < Math.ceil(seconds * 60); i++) step(g, input, 1 / 60); }
function arena() {
  const g = createGame(); startGame(g);
  const input = idle(); run(g, input, 2.5);
  g.party = [4, 1, 3]; g.active = 4; g.waveT = 999; g.p.iframe = 999;
  g.enemies.forEach((e) => { e.hp = e.maxHp = 1e9; e.speed = 0; });
  return { g, input };
}
describe("Gilgamesh v13", () => {
  it("T: jangkauan sampai ujung arena & mob terpental ke tepi", () => {
    const { g, input } = arena();
    expect(gilBreakLen(g)).toBeGreaterThanOrEqual(arenaEdgeR(g.wave) * 2);
    g.p.x = 0; g.p.z = 0; g.p.yaw = 0;
    const mob = g.enemies.find((e) => !e.dead && e.kind !== 2 && e.boss <= 0)!;
    mob.x = 0; mob.z = 6;
    g.heroes[4]!.tCd = 0;
    input.skill3 = true; step(g, input, 1 / 60); input.skill3 = false;
    run(g, input, GIL_T.raise + GIL_T.storm + 0.3);
    expect(g.gilBreak).toBeNull();
    expect(Math.hypot(mob.x, mob.z)).toBeGreaterThan(arenaEdgeR(g.wave) * 0.8);
  });
  it("Q: Gilgamesh masih di puncak saat efek berakhir, baru turun", () => {
    const { g, input } = arena();
    g.heroes[4]!.qCd = 0;
    // REVISI: tanpa Raungan Ea (T) dulu, Enuma Elish terkunci
    input.burst = true; step(g, input, 1 / 60); input.burst = false;
    expect(g.ea).toBeFalsy();
    g.gilEaKey = true; g.gilEaEnergy = 100;
    input.burst = true; step(g, input, 1 / 60); input.burst = false;
    expect(g.ea).toBeTruthy();
    expect(g.gilEaKey).toBe(false); // kunci terpakai
    const end = GIL_Q.rise + GIL_Q.spin + GIL_Q.strike + GIL_Q.hold;
    run(g, input, end - 0.05);
    expect(g.p.y).toBeGreaterThan(GIL_Q.height * 0.95);
    expect(g.zones.filter((z) => z.source === 4).every((z) => z.t < 0.2)).toBe(true);
  });
  it("F: selama Enkidu → Tembok Babylon Gilgamesh diam di tempat (tidak bisa jalan/dash)", () => {
    const { g, input } = arena();
    g.p.x = 0; g.p.z = 0;
    g.heroes[4]!.fCd = 0;
    input.skill4 = true; step(g, input, 1 / 60); input.skill4 = false;
    expect(g.gobWall).toBeTruthy();
    const x0 = g.p.x, z0 = g.p.z;
    input.mx = 1; input.my = 1; input.dash = true;
    run(g, input, 1.5);
    expect(Math.hypot(g.p.x - x0, g.p.z - z0)).toBeLessThan(0.05);
  });
});