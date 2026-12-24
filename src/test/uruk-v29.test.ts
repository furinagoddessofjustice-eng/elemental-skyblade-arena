import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { addFemaleHairV, addMaleHairV, cellOffset, FACE_CELL } from "../game/scene/npcFace";
import { applyCivicPose } from "../game/scene/civicPose";

const H = { cy: 1.62, cz: 0.005, rx: 0.12, ry: 0.1365, rz: 0.13 };
const sig = (fn: (L: THREE.BufferGeometry[]) => void) => {
  const L: THREE.BufferGeometry[] = [];
  fn(L);
  let n = 0,
    s = 0;
  for (const g of L) {
    const p = g.getAttribute("position");
    n += p.count;
    for (let i = 0; i < p.count; i += 7) s += p.getX(i) * 3.1 + p.getY(i) * 1.7;
  }
  return `${n}:${s.toFixed(4)}`;
};

describe("REVISI v29: NPC HD & bug dash", () => {
  it("REVISI v30: wajah warga = 4 sel tekstur pria & 4 sel wanita berbeda; rambut 4 siluet tiap gender", () => {
    const cells = (b: number) => new Set([0, 1, 2, 3].map((k) => cellOffset(b + k).join(",")));
    expect(cells(FACE_CELL.male).size).toBe(4);
    expect(cells(FACE_CELL.female).size).toBe(4);
    const m = new Set([0, 1, 2, 3].map((v) => sig((L) => addMaleHairV(L, H, v))));
    const w = new Set([0, 1, 2, 3].map((v) => sig((L) => addFemaleHairV(L, H, v))));
    expect(m.size).toBe(4);
    expect(w.size).toBe(4);
  });
  it("pose kota memakai urutan rotasi YXZ → condong dash tidak miring ke samping", () => {
    const root = new THREE.Group();
    root.rotation.set(0.55, 1.2, 0, "YXZ");
    applyCivicPose(root, 0, 0.016, false);
    expect(root.rotation.order).toBe("YXZ");
  });
});