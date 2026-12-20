// REVISI v20: siklus waktu Arena Enkidu (24 jam = 24 menit) & 10 lagu lobby berdurasi sama
import { describe, expect, it } from "vitest";
import { oasisClock, riverPath } from "../game/scene/oasisArena";
import { LOBBY_TRACK_COUNT, LOBBY_TRACK_INFO, LOBBY_TRACK_SECONDS } from "../game/lobby";

describe("Arena Enkidu: waktu & cuaca", () => {
  it("mode otomatis: 1 menit nyata = 1 jam game, satu hari penuh = 24 menit", () => {
    const t0 = Date.UTC(2026, 0, 1, 0, 0, 0);
    expect(oasisClock(-1, t0).hour).toBeCloseTo(0, 5);
    expect(oasisClock(-1, t0 + 7 * 60000).hour).toBeCloseTo(7, 5);
    expect(oasisClock(-1, t0 + 24 * 60000).hour).toBeCloseTo(0, 5);
  });
  it("waktu utama: subuh gelap, siang, sore, malam & tengah malam paling gelap", () => {
    const t0 = Date.UTC(2026, 0, 1, 0, 0, 0);
    expect(oasisClock(0, t0).hour).toBeLessThan(6);
    expect(oasisClock(1, t0).hour).toBeCloseTo(12.5);
    expect(oasisClock(2, t0).hour).toBeGreaterThan(16);
    expect(oasisClock(3, t0).hour).toBeGreaterThan(20);
    expect(oasisClock(4, t0).deep).toBeGreaterThan(0.95);
    expect(oasisClock(3, t0).deep).toBeLessThan(0.1);
  });
  it("hujan & kabut terpisah dari waktu", () => {
    const t0 = Date.UTC(2026, 0, 1, 0, 0, 0);
    expect(oasisClock(1, t0).rain).toBe(0);
    expect(oasisClock(1, t0).fog).toBe(0);
    expect(oasisClock(1, t0, true, false).rain).toBe(1);
    expect(oasisClock(4, t0, false, true).fog).toBe(1);
    expect(oasisClock(-1, t0 + 5.3 * 60000).fog).toBe(0);
  });
});

describe("Lagu lobby", () => {
  it("ada 10 lagu dengan nama unik dan durasi seragam 3 menit", () => {
    expect(LOBBY_TRACK_COUNT).toBe(10);
    expect(new Set(LOBBY_TRACK_INFO.map((t) => t.name)).size).toBe(10);
    expect(LOBBY_TRACK_SECONDS).toBe(180);
  });
});
describe("Sungai Eufrat", () => {
  it("mengalir panjang dan tidak menyentuh arena", () => {
    const R = 100, pts = riverPath(R);
    expect(pts[pts.length - 1]![2]).toBeGreaterThan(800);
    for (const [x, z] of pts) expect(Math.hypot(x, z)).toBeGreaterThan(R + 40);
  });
});