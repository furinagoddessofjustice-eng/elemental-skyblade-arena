// REVISI v20: siklus waktu Arena Enkidu (24 jam = 24 menit) & 10 lagu lobby berdurasi sama
import { describe, expect, it } from "vitest";
import { oasisClock } from "../game/scene/oasisArena";
import { LOBBY_TRACK_COUNT, LOBBY_TRACK_INFO, LOBBY_TRACK_SECONDS } from "../game/lobby";

describe("Arena Enkidu: waktu & cuaca", () => {
  it("mode otomatis: 1 menit nyata = 1 jam game, satu hari penuh = 24 menit", () => {
    const t0 = Date.UTC(2026, 0, 1, 0, 0, 0);
    expect(oasisClock(-1, t0).hour).toBeCloseTo(0, 5);
    expect(oasisClock(-1, t0 + 7 * 60000).hour).toBeCloseTo(7, 5);
    expect(oasisClock(-1, t0 + 24 * 60000).hour).toBeCloseTo(0, 5);
  });
  it("subuh otomatis berkabut; pilihan tetap memberi jam yang benar", () => {
    const t0 = Date.UTC(2026, 0, 1, 0, 0, 0);
    expect(oasisClock(-1, t0 + 5.3 * 60000).fog).toBeGreaterThan(0.9);
    expect(oasisClock(-1, t0 + 12 * 60000).fog).toBe(0);
    expect(oasisClock(0, t0).fog).toBe(1);
    expect(oasisClock(2, t0).hour).toBeCloseTo(12.5);
    expect(oasisClock(4, t0).hour).toBeGreaterThan(20);
    expect(oasisClock(5, t0).rain).toBe(1);
  });
});

describe("Lagu lobby", () => {
  it("ada 10 lagu dengan nama unik dan durasi seragam 3 menit", () => {
    expect(LOBBY_TRACK_COUNT).toBe(10);
    expect(new Set(LOBBY_TRACK_INFO.map((t) => t.name)).size).toBe(10);
    expect(LOBBY_TRACK_SECONDS).toBe(180);
  });
});