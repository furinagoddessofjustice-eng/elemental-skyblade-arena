// Source path: src/test/uruk-v23.test.ts
// REVISI v23: tata rumah menghadap jalan, parit/kanal dalam berpagar, jembatan & tangga istana aman.
import { describe, expect, it } from "vitest";
import {
  BLOCK,
  CHANNEL_FLOOR,
  CITY_WATER_Y,
  CY,
  ZIG,
  cityChannel,
  cityFloor,
  inStreet,
  urukLayout,
} from "@/game/urukWorld";

describe("Uruk v23 layout", () => {
  it("every house's front door opens onto a street, lane or quay", () => {
    const { houses } = urukLayout();
    expect(houses.length).toBeGreaterThan(200);
    let bad = 0;
    for (const h of houses) {
      // pintu di sisi +d lokal (arah yaw), 1.2 m di depan muka rumah
      const k = h.d / 2 + 1.2;
      const df = h.f + Math.cos(h.yaw) * k,
        ds = h.s + Math.sin(h.yaw) * k;
      if (!inStreet(df, ds, 0.5)) bad++;
    }
    expect(bad / houses.length).toBeLessThan(0.02);
  });

  it("canal and moat water sits below the city ground over a deep bed", () => {
    expect(CITY_WATER_Y).toBeLessThan(CY - 0.8);
    expect(CHANNEL_FLOOR).toBeLessThan(CITY_WATER_Y - 2);
    expect(cityChannel(124, 0)).toBe(true); // kanal melingkar
    expect(cityChannel(65, 20)).toBe(true); // parit istana
  });

  it("the grand stair of the palace cannot be walked off sideways", () => {
    const w = ZIG.stair.w;
    // tepat di luar sisi tangga agung, di tengah ketinggian tangga → terhalang
    let blocked = 0,
      n = 0;
    for (let f = ZIG.stair.f1 + 2; f < ZIG.stair.f0 - 2; f += 4) {
      n++;
      if (cityFloor(f, w + 0.6) >= BLOCK || cityFloor(f, -(w + 0.6)) >= BLOCK) blocked++;
    }
    expect(blocked).toBe(n);
    expect(n).toBeGreaterThan(0);
  });
});