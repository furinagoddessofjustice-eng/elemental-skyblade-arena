import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FIRMAN_SHADOW } from "../game/rules";

const fx = readFileSync("src/game/scene/shadowFx.ts", "utf8");

describe("REVISI v59: ulti Shadow — tanpa tabung putih, efek tanah menempel medan, barier mulus", () => {
  it("kolom ledakan aditif tembus pandang (tidak menutupi ledakan)", () => {
    const col = fx.slice(
      fx.indexOf("function atomicColumnMaterial()"),
      fx.indexOf("function groundFxMaterial()"),
    );
    expect(col).toContain("blending: THREE.AdditiveBlending");
    expect(col).toContain("depthWrite: false");
    expect(col).not.toContain("NormalBlending");
  });
  it("cincin & angin tanah mengikuti tinggi medan, dihitung bertahap", () => {
    expect(fx).toContain('import { urukSurfaceY } from "../urukWorld"');
    expect(fx).toContain("h = urukSurfaceY(cx + x, cz + z)");
    expect(fx).toContain("gfBuild(cx, cz, gy, 3)");
    expect(fx).not.toContain("put(windStreak");
  });
  it("barier lebih ramping, tinggi tetap; tanpa bola cahaya; pecah lebih halus", () => {
    expect(fx).toContain("const RB = R * 0.8");
    expect(fx).toContain("HB = R * 0.82");
    expect(fx).toContain("core.visible = false;");
    expect(fx).toContain("1 - sstep(0, 0.5, bt)");
    expect(fx).toContain("const pK = sstep(0, 0.3, bt) * bk");
    expect(FIRMAN_SHADOW.ult.r).toBe(360);
  });
});