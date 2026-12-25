import { describe, expect, it } from "vitest";
import { FIRMAN_SHADOW } from "@/game/rules";

describe("REVISI v47 — Firman Shadow", () => {
  it("basic atk Shadow normal kini combo 8 gerakan (pedang → tombak → sabit → toya)", () => {
    expect(FIRMAN_SHADOW.atk.dmg.length).toBe(8);
    expect(FIRMAN_SHADOW.atk.dur.length).toBe(8);
    // hit ke-4 & ke-8 = gelombang + Dual Gaze → paling kuat di tiap putaran
    expect(FIRMAN_SHADOW.atk.dmg[3]).toBeGreaterThan(FIRMAN_SHADOW.atk.dmg[2]!);
    expect(FIRMAN_SHADOW.atk.dmg[7]).toBe(Math.max(...FIRMAN_SHADOW.atk.dmg));
  });
});