import { describe, expect, it } from "vitest";
import { clearReinforcements, createGame, damage, startGame, step, type Enemy, type Game, type Input } from "../game/engine";
import { ELITE_MINIS, MINI_BOSSES, eliteMiniIndex, miniBossIndex } from "../game/rules";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });

/** Jalankan satu musuh bertipe boss sendirian dan pastikan semua skill-nya keluar & bisa melukai hero. */
function exerciseSkills(g: Game, boss: Enemy, mini: number) {
  clearReinforcements(g);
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
  const n = MINI_BOSSES[mini]!.skills.length;
  expect([...seen].sort()).toEqual(Array.from({ length: n }, (_, i) => i));
  expect(hurt).toBe(true);
}

describe("mini-boss resmi & musuh elit per zona", () => {
  it("satu mini-boss resmi per zona di lantai berakhiran 5", () => {
    const names = [5, 15, 25, 35, 45, 55].map((w) => MINI_BOSSES[miniBossIndex(w)]?.name);
    expect(names).toEqual(["Yeti Raksasa", "Banteng Neraka", "Lembu Sura", "Yamata-no-Orochi", "Lu Bu", "Hydarnes"]);
    for (const w of [5, 15, 55]) expect(MINI_BOSSES[miniBossIndex(w)]!.skills).toHaveLength(3);
    // Mini-boss Nusantara (lantai 25) & Jepang (lantai 35) kini punya skill ke-4, sama seperti Lu Bu.
    for (const w of [25, 35, 45]) expect(MINI_BOSSES[miniBossIndex(w)]!.skills).toHaveLength(4);
  });
  it("mini-boss lain turun tier jadi musuh elit di lantainya", () => {
    const map = Object.fromEntries(Object.entries(ELITE_MINIS).map(([w, i]) => [w, MINI_BOSSES[i]!.name]));
    expect(map).toEqual({
      4: "Wendigo", 8: "Yuki-Onna", 9: "Qalupalik",
      14: "Kuyang", 16: "Iblis Neraka", 19: "Banaspati",
      23: "Nyi Roro Kidul", 27: "Calon Arang", 29: "Gatotkaca",
      33: "Tamamo-no-Mae", 37: "Ibaraki-Doji", 39: "Susanoo",
      44: "Ming", 47: "Guan Yu", 49: "Sun Tzu",
      54: "Artemisia I", 57: "Mardonius", 59: "Datis",
    });
  });
  it.each([5, 15, 25, 35, 45, 55])("stage %i boss uses all its skills and can hurt the hero", (stage) => {
    const g = createGame(); startGame(g);
    g.wave = stage; g.waveT = 0.01; g.enemies = [];
    step(g, idle(), 0.02);
    const boss = g.enemies.find((e) => e.kind === 2);
    if (!boss) throw new Error("Missing boss");
    expect(boss.mini).toBe(miniBossIndex(stage));
    expect(boss.eliteMini).toBeFalsy();
    exerciseSkills(g, boss, miniBossIndex(stage));
  });
  it.each(Object.keys(ELITE_MINIS).map(Number))("lantai %i: musuh elit datang bersama bala bantuan, memakai semua skill, tanpa Ascension", (stage) => {
    const g = createGame(); startGame(g);
    g.wave = stage; g.waveT = 0.01; g.enemies = [];
    step(g, idle(), 0.02);
    expect(g.enemies.some((e) => e.kind === 2)).toBe(false);
    g.enemies = [];
    step(g, idle(), 1 / 60);
    const elite = g.enemies.find((e) => e.kind === 2);
    if (!elite) throw new Error("Missing elite");
    expect(elite.eliteMini).toBe(true);
    expect(elite.mini).toBe(eliteMiniIndex(stage));
    expect(elite.boss).toBe(0);
    expect(elite.lives).toBe(1);
    exerciseSkills(g, elite, eliteMiniIndex(stage));
    const stacks = g.bossKills;
    elite.spawnT = 0; elite.hp = 1; elite.shield = 0; elite.freezeT = 0;
    g.time += 5;
    damage(g, elite, 1e9, { c: 0, source: 0 });
    expect(elite.dead).toBe(true);
    expect(g.bossKills).toBe(stacks);
  });
});