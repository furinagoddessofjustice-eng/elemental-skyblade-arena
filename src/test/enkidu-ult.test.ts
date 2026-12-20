// REVISI v3: Enuma Elish (Enkidu) — rantai raksasa harus AKURAT mengejar pemain yang bergerak selama tukikan
import { describe, expect, it } from "vitest";
import { createGame, practiceCast, setPracticeMode, startPractice, step, type Input } from "../game/engine";
import { ENKIDU } from "../game/rules";
import { enkEscImpact, enkEscState } from "../game/enkiduUltPath";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
function gym() {
  const g = createGame();
  g.party = [0, 1, 2];
  startPractice(g, "duel");
  g.active = 0;
  setPracticeMode(g, "duel");
  const e = g.enemies.find((x) => x.boss === 10);
  if (!e) throw new Error("no enkidu");
  e.spawnT = 0;
  g.practice!.ai = "passive";
  return { g, e };
}

describe("Enkidu Enuma Elish accuracy", () => {
  it("merge point is at least half way up", () => {
    expect(ENKIDU.s12.mergeH).toBeGreaterThanOrEqual(ENKIDU.s12.height / 2);
  });
  it("the giant chain lands on a player that keeps walking during the dive", () => {
    const { g, e } = gym();
    practiceCast(g, 12);
    const k = g.practice!.enk;
    let landed: { x: number; z: number; px: number; pz: number } | null = null;
    const input = idle();
    for (let i = 0; i < 60 * 12 && !landed; i++) {
      const sk = k.sk;
      // pemain berjalan menyamping terus selama tukikan
      input.mx = sk && sk.k === 12 && sk.c0 ? 1 : 0;
      g.p.iframe = 999;
      step(g, input, 1 / 60);
      if (sk && sk.k === 12 && (sk.hitT ?? -1) >= 0) landed = { x: e.x, z: e.z, px: g.p.x, pz: g.p.z };
    }
    expect(landed).toBeTruthy();
    const d = Math.hypot(landed!.x - landed!.px, landed!.z - landed!.pz);
    expect(d).toBeLessThan(ENKIDU.s12.r);
  });
});
describe("Enkidu Enuma Elish escort chains (v5)", () => {
  it("escort chain tips move continuously (never jump) and strike repeatedly after the giant chain hits", () => {
    const E = ENKIDU.s12.esc,
      NE = ENKIDU.s12.escorts,
      win = ENKIDU.s12.hold + ENKIDU.s12.fade * 0.55,
      O = [0, 0, 0],
      dt = 1 / 120;
    let hits = 0;
    for (let i = 0; i < NE; i++) {
      enkEscState(i, NE, -0.5, E, win, O);
      let px = O[0]!, pz = O[1]!, pp = O[2]!;
      for (let af = 0; af < win + 1; af += dt) {
        enkEscState(i, NE, af, E, win, O);
        expect(Math.hypot(O[0]! - px, O[1]! - pz)).toBeLessThan(0.6);
        expect(Math.abs(O[2]! - pp)).toBeLessThan(1.2);
        px = O[0]!; pz = O[1]!; pp = O[2]!;
        if (enkEscImpact(i, NE, af - dt, af, E, win) >= 0) hits++;
      }
    }
    expect(hits).toBeGreaterThanOrEqual(NE);
  });
});