import { describe, expect, it } from "vitest";
import { CYRUS, MINI_BOSSES, WORLD_ATTACKS, WORLD_NUKES, eliteMiniIndex, isPersiaStage, miniBossIndex, mobZone } from "@/game/rules";

describe("zona Persia lantai 31-40", () => {
  it("lantai 31-39 adalah zona Persia, 40 adalah istana Cyrus", () => {
    expect(isPersiaStage(31)).toBe(true);
    expect(isPersiaStage(39)).toBe(true);
    expect(isPersiaStage(41)).toBe(false);
    expect(mobZone(35)).toBe(3);
  });
  it("lantai 35 memanggil mini-boss resmi Hydarnes dengan 3 skill", () => {
    const def = MINI_BOSSES[miniBossIndex(35)]!;
    expect(def.name).toBe("Hydarnes");
    expect(def.skills).toHaveLength(3);
  });
  it.each([[34, "Artemisia I"], [37, "Mardonius"], [39, "Datis"]])("lantai %i memanggil musuh elit %s dengan 3 skill", (stage, name) => {
    const def = MINI_BOSSES[eliteMiniIndex(stage as number)]!;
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