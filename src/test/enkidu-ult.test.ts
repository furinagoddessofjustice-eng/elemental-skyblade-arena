// REVISI v3: Enuma Elish (Enkidu) — rantai raksasa harus AKURAT mengejar pemain yang bergerak selama tukikan
import { describe, expect, it } from "vitest";
import { createGame, practiceCast, setPracticeMode, startPractice, step, type Input } from "../game/engine";
import { ENKIDU } from "../game/rules";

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
describe("Enkidu Enuma Elish escort chains (v4)", () => {
  it("escort chains strike from their own ground portals near the player until the ult ends", () => {
    const { g } = gym();
    practiceCast(g, 12);
    const k = g.practice!.enk;
    let seen = 0,
      maxPortalD = 0,
      lastStrikeAfterHit = -1;
    for (let i = 0; i < 60 * 14; i++) {
      g.p.iframe = 999;
      step(g, idle(), 1 / 60);
      const sk = k.sk;
      if (!sk || sk.k !== 12 || !sk.esc) continue;
      for (let j = 0; j < ENKIDU.s12.escorts; j++) {
        const b = j * 6;
        if ((sk.esc[b + 5] ?? -1) < 0) continue;
        seen++;
        const d = Math.hypot(sk.esc[b + 1]! - sk.esc[b + 3]!, sk.esc[b + 2]! - sk.esc[b + 4]!);
        maxPortalD = Math.max(maxPortalD, d);
        if ((sk.hitT ?? -1) >= 0) lastStrikeAfterHit = Math.max(lastStrikeAfterHit, sk.esc[b + 5]! - sk.hitT!);
      }
    }
    expect(seen).toBeGreaterThan(0);
    expect(maxPortalD).toBeLessThanOrEqual(ENKIDU.s12.esc.pMax + 1e-6);
    // serangan pengiring masih muncul setelah rantai raksasa menghantam (terus menyerang sampai habis)
    expect(lastStrikeAfterHit).toBeGreaterThan(0);
  });
});