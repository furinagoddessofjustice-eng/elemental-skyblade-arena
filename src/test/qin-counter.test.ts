import { afterEach, describe, expect, it, vi } from "vitest";
import { createGame, damage, startWorldBossTest, step, type Input } from "../game/engine";
import { QIN } from "../game/rules";
const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
afterEach(() => vi.restoreAllMocks());
describe("Qin Shi Huang counter (REVISI v7)", () => {
  const setup = () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const g = createGame(); startWorldBossTest(g, 50);
    const e = g.enemies[0]!; e.spawnT = 0;
    step(g, idle(), 1 / 60);
    const q = g.qin!; q.parryT = 3; q.parryKind = 1; q.prepT = 0;
    g.p.x = 0; g.p.z = e.z + 20;                 // jauh dari gelombang balasan: yang kena hanya pantulan
    return { g, e, q };
  };
  it("menyerap semua hit (termasuk rentetan ultimate) dengan damage 0", () => {
    const { g, e, q } = setup();
    const hp0 = e.hp;
    for (let i = 0; i < 6; i++) damage(g, e, 900);
    expect(e.hp).toBe(hp0);
    expect(q.absorbed).toBeGreaterThan(0);
    expect(q.absorbT).toBeGreaterThan(0);
  });
  it("memantulkan 2x damage yang diserap ke hero (maks 75% Max HP)", () => {
    const { g, e, q } = setup();
    damage(g, e, 200);
    const absorbed = q.absorbed, hp0 = g.hp;
    for (let i = 0; i < 70; i++) step(g, idle(), 1 / 60);
    const lost = hp0 - g.hp;
    expect(lost).toBeGreaterThanOrEqual(Math.min(absorbed * 2, g.maxHp * QIN.parry.reflectCap) * 0.97);
    expect(lost).toBeLessThanOrEqual(g.maxHp * QIN.parry.reflectCap + g.maxHp * 0.2);
  });
  it("damage besar dibatasi 75% Max HP agar masih bisa selamat", () => {
    const { g, e } = setup();
    damage(g, e, 999999);
    const hp0 = g.hp;
    for (let i = 0; i < 70; i++) step(g, idle(), 1 / 60);
    expect(g.hp).toBeGreaterThan(0);
    expect(hp0 - g.hp).toBeLessThanOrEqual(g.maxHp * QIN.parry.reflectCap + g.maxHp * 0.2);
  });
  it("REVISI v8: counter mementalkan hero jauh ke ujung arena & stun 2 detik", () => {
    const { g, e, q } = setup();
    g.p.x = e.x; g.p.z = e.z + 3;
    damage(g, e, 200);
    const x0 = g.p.x, z0 = g.p.z;
    let maxStun = 0;
    for (let i = 0; i < 90; i++) { step(g, idle(), 1 / 60); maxStun = Math.max(maxStun, q.stunT); }
    expect(Math.hypot(g.p.x - x0, g.p.z - z0)).toBeGreaterThan(12);
    expect(maxStun).toBeGreaterThan(1.9);
    expect(QIN.parry.stun).toBe(2);
  });
});