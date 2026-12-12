import { describe, expect, it } from "vitest";
import { CYRUS, MINI_BOSSES, WORLD_ATTACKS, WORLD_NUKES, isPersiaStage, miniBossIndex, mobZone } from "@/game/rules";

describe("zona Persia lantai 76-100", () => {
  it("lantai 76-99 adalah zona Persia, 100 adalah istana Cyrus", () => {
    expect(isPersiaStage(76)).toBe(true);
    expect(isPersiaStage(99)).toBe(true);
    expect(isPersiaStage(100)).toBe(false);
    expect(mobZone(88)).toBe(3);
  });
  it.each([[80, "Artemisia I"], [85, "Mardonius"], [90, "Hydarnes"], [95, "Datis"]])("lantai %i memanggil %s dengan 3 skill", (stage, name) => {
    const def = MINI_BOSSES[miniBossIndex(stage as number)]!;
    expect(def.name).toBe(name);
    expect(def.skills).toHaveLength(3);
  });
  it("Cyrus punya 3 fase, 3 jurus per fase dan gerhana dengan 3 pilar aman", () => {
    expect(CYRUS.phaseAt).toEqual([0.66, 0.3]);
    expect(WORLD_ATTACKS[3]).toHaveLength(8);
    expect(WORLD_NUKES[3]!.safeR).toBeGreaterThan(3);
    expect(CYRUS.tired.dur).toBe(4);
  });
});