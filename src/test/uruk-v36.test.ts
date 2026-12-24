// FILE: src/test/uruk-v36.test.ts  (salin SEMUA isi di bawah baris ini, Ctrl+A → Delete → tempel)
import { describe, expect, it } from "vitest";
import * as W from "../game/urukWorld";
import { boatOpen } from "../game/urukCivic";
import { inShift, jobOpen, WORK_HOURS } from "../game/urukSchedule";

describe("Uruk v36 — jadwal kerja NPC, perkemahan kafilah, jembatan angkat", () => {
  it("jadwal kerja sesuai permintaan", () => {
    expect(WORK_HOURS.fish).toEqual([19, 7]);
    expect(WORK_HOURS.harbor).toEqual([7, 19]);
    expect(WORK_HOURS.farm).toEqual([7, 16]);
    expect(WORK_HOURS.market).toEqual([3, 15]);
    // nelayan malam, pelabuhan siang (saling bergantian)
    for (let h = 0; h < 24; h += 0.5) expect(jobOpen("fish", h)).toBe(!jobOpen("harbor", h));
    expect(jobOpen("fish", 23)).toBe(true);
    expect(jobOpen("fish", 6.9)).toBe(true);
    expect(jobOpen("fish", 12)).toBe(false);
    expect(jobOpen("farm", 7)).toBe(true);
    expect(jobOpen("farm", 16)).toBe(false);
    expect(jobOpen("market", 3)).toBe(true);
    expect(jobOpen("market", 15.5)).toBe(false);
    // tidak menjelajah (jam −1) → semua aktif
    expect(inShift(-1, 7, 16)).toBe(true);
  });
  it("kerja perahu pemain ikut jam nelayan 19.00–07.00", () => {
    expect(boatOpen(19.5)).toBe(true);
    expect(boatOpen(6.5)).toBe(true);
    expect(boatOpen(18.5)).toBe(false);
    expect(boatOpen(7.5)).toBe(false);
  });
  it("perkemahan kecil jauh dari sungai, tenda & api unggun padat, kursi bisa diduduki", () => {
    const C = W.caravanCamp();
    expect(C.tents.length).toBe(3);
    expect(C.seats.length).toBe(3);
    expect(W.riverDist(C.x, C.z)).toBeGreaterThan(W.RIVER_HALF_W + 30);
    for (const t of C.tents) {
      expect(W.riverDist(t.x, t.z)).toBeGreaterThan(W.RIVER_HALF_W + 25);
      expect(t.hw * 2).toBeLessThan(2.6);
      expect(W.exploreFloor(t.x, t.z)).toBeGreaterThanOrEqual(W.BLOCK);
    }
    for (const k of C.camels) expect(W.riverDist(k.x, k.z)).toBeGreaterThan(W.RIVER_HALF_W + 20);
    expect(W.exploreFloor(C.x, C.z)).toBeGreaterThanOrEqual(W.BLOCK);
    for (const s of C.seats) expect(W.exploreFloor(s.x, s.z)).toBeLessThan(W.BLOCK);
  });
  it("semua jembatan sungai tetap bisa dilewati (geladak padat)", () => {
    for (const b of W.RIVER_BRIDGES) {
      const m = W.ringR(b.a);
      const [x, z] = W.toWorld(Math.cos(b.a) * m, Math.sin(b.a) * m);
      expect(W.onRiverBridge(x, z)).toBe(true);
      expect(W.exploreFloor(x, z)).toBeCloseTo(W.BRIDGE_Y, 3);
    }
  });
});