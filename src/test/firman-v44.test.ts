// REVISI v44 — Shadow Firman: kalimat ulti tunggal, ledakan lebih lama, zoom cubit dibatasi
import { describe, expect, it } from "vitest";
import { createGame, startGame, step, type Game, type Input } from "../game/engine";
import { FIRMAN_HERO, FIRMAN_SHADOW } from "../game/rules";
import { cam, PINCH_MAX, PINCH_MIN } from "../game/input";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
const run = (g: Game, input: Input, s: number) => {
  for (let i = 0; i < Math.ceil(s * 60); i++) step(g, input, 1 / 60);
};
const press = (g: Game, input: Input, k: keyof Input) => {
  (input as unknown as Record<string, boolean>)[k] = true;
  step(g, input, 1 / 60);
  (input as unknown as Record<string, boolean>)[k] = false;
};

describe("REVISI v44: Shadow Firman", () => {
  it("ulti hanya menampilkan kalimat 'I AM... OBSIDIAN BLUE ATOMIC' (hanya di awal)", () => {
    const g = createGame();
    startGame(g);
    const input = idle();
    run(g, input, 2.5);
    g.party = [FIRMAN_HERO, 1, 3];
    g.active = FIRMAN_HERO;
    g.waveT = 999;
    g.hour = 21;
    g.p.iframe = 999;
    g.enemies.forEach((e) => {
      e.hp = e.maxHp = 1e9;
      e.speed = 0;
      e.freezeT = 999;
    });
    press(g, input, "shadow");
    run(g, input, FIRMAN_SHADOW.morph + 0.1);
    press(g, input, "skill4");
    expect(g.banner?.text).toBe("I AM... OBSIDIAN BLUE ATOMIC");
    // REVISI v64: kalimat hanya sesaat di awal — saat ledakan sudah hilang
    run(g, input, FIRMAN_SHADOW.ult.dome + 0.1);
    expect(g.banner?.text === "I AM... OBSIDIAN BLUE ATOMIC" ? g.banner.t : 0).toBe(0);
  });
  it("ledakan ke atas padat & tidak berlarut (REVISI v45)", () => {
    const total = FIRMAN_SHADOW.ult.blast + FIRMAN_SHADOW.ult.tail;
    // REVISI v46: dipersingkat 1 dtk lagi (3,4 → 2,4 dtk)
    expect(total).toBeGreaterThanOrEqual(2);
    expect(total).toBeLessThanOrEqual(5.5); // REVISI v63: diperlama sedikit jadi 5,2 dtk
  });
  it("zoom cubit punya batas dekat & jauh yang wajar", () => {
    expect(cam.pinch).toBe(1);
    expect(PINCH_MIN).toBeLessThan(0.3);
    expect(PINCH_MAX).toBeGreaterThan(1.5);
  });
});