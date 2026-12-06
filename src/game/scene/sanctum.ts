// Monumental scenery outside the playable rim: four silhouettes, batched per material.
import * as THREE from "three";
import { PB, box, crystal, cyl, gem, tor, type V3 } from "./builders";

export function createSanctums() {
  const groups: THREE.Group[] = [];
  const themes = [
    { stone: 0x426889, edge: 0xa3ddf5, light: 0x78e4ff },
    { stone: 0x352f32, edge: 0x665052, light: 0xff7434 },
    { stone: 0x39304e, edge: 0x7e609f, light: 0xc593ff },
    { stone: 0x432a33, edge: 0x85606a, light: 0xff6572 },
  ];
  themes.forEach((th, theme) => {
    const pb = new PB();
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI * 2 / 16, r = 37 + (i % 3) * 3;
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      const h = 10 + (i % 4) * 2.5;
      const pos: V3 = [x, h / 2 - 2, z];
      const rot: V3 = [0, a, theme === 3 ? Math.sin(i * 2.7) * 0.2 : 0];
      pb.add(box(3.8, 1.2, 3.8), th.edge, [x, -1.3, z], [0, a, 0]);
      if (theme === 0) {
        pb.add(cyl(0.9, 1.5, h, 6), th.stone, pos)
          .aim(crystal(1.5, 7 + i % 3, 5, 0.3), th.edge, [x, h - 3, z], [Math.sin(a) * 0.15, 1, Math.cos(a) * 0.15]);
      } else {
        pb.add(box(1.8, h, 1.8), th.stone, pos, rot)
          .add(box(3.5, 0.8, 3.5), th.edge, [x, h - 1.8, z], rot);
        for (const side of [-1, 1]) pb.add(box(0.22, h * 0.8, 0.25), th.light, [x + Math.cos(a) * side * 0.65, h / 2 - 1.5, z - Math.sin(a) * side * 0.65], rot, 1, "glow");
      }
      if (i % 2 === 0) {
        const mid = a + Math.PI / 16;
        const ar = 38;
        pb.add(tor(7.2, 0.48, Math.PI, 16), th.edge, [Math.sin(mid) * ar, h - 2, Math.cos(mid) * ar], [0, mid, 0]);
      }
      pb.add(gem(0.65, 2.2, 0.8), th.light, [x, h + (theme === 0 ? 3 : 0), z], [0, a, 0], 1, "glow");
    }
    // A broken outer dais gives the arena a monumental foundation without blocking combat.
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI * 2 / 32;
      pb.add(box(5.7, 1 + (i % 3) * 0.4, 3.2), th.stone, [Math.sin(a) * 25.8, -1.6, Math.cos(a) * 25.8], [0, a, 0]);
      if (theme === 1 || theme === 3) pb.aim(crystal(0.6, 3 + i % 4, 5, 0.2), th.stone, [Math.sin(a) * 28, -1, Math.cos(a) * 28], [Math.sin(a) * 0.25, 1, Math.cos(a) * 0.25]);
    }
    const root = pb.build(); root.name = `sanctum-${theme}`; root.visible = false; groups.push(root);
  });
  return groups;
}