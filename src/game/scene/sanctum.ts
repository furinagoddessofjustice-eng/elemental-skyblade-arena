// Monumental scenery beyond each playable rim, batched into three draws per theme.
import * as THREE from "three";
import { PB, box, cone, crystal, cyl, gem, sph, tor } from "./builders";

export function createSanctums() {
  const themes = [
    { stone: 0x426889, edge: 0xc1f0ff, light: 0x78e4ff },
    { stone: 0x352f32, edge: 0x665052, light: 0xff7434 },
    { stone: 0x39304e, edge: 0x7e609f, light: 0xc593ff },
    { stone: 0xd8d3c5, edge: 0xe6c86f, light: 0xffe9a6 },
  ];
  return themes.map((th, theme) => {
    const pb = new PB();
    if (theme === 0) {
      // Uneven glacial mountain ranges replace the old ring of identical towers.
      for (let i = 0; i < 30; i++) {
        const a = i * Math.PI * 2 / 30 + Math.sin(i * 7.1) * 0.08;
        const r = 31 + (i % 5) * 4.5;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        const h = 8 + (i * 7 % 13);
        pb.aim(crystal(2.3 + i % 3, h, 5, 0.34, 0.8), i % 2 ? th.stone : th.edge, [x, -3, z], [Math.cos(a) * 0.12, 1, Math.sin(a) * 0.12]);
        if (i % 3 === 0) pb.aim(crystal(0.7, h * 0.65, 5, 0.2), th.light, [x * 0.92, -1, z * 0.92], [0.2, 1, -0.1], 1, "glow");
      }
    } else if (theme === 1) {
      // Broken basalt caldera walls and secondary smoking cones.
      for (let i = 0; i < 24; i++) {
        const a = i * Math.PI * 2 / 24, r = 31 + (i % 4) * 4;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        pb.add(cyl(1.2, 3.6, 6 + i % 6, 6), th.stone, [x, 0, z], [0.1, a, 0.1]);
        if (i % 4 === 0) pb.add(cone(5, 12, 7), th.edge, [x * 1.25, 2, z * 1.25]);
        if (i % 3 === 0) pb.aim(crystal(0.35, 4, 5, 0.2), th.light, [x * 0.9, -1, z * 0.9], [0, 1, 0], 1, "glow");
      }
    } else if (theme === 2) {
      // Irregular drifting asteroids and broken constellations—no temple grid.
      for (let i = 0; i < 38; i++) {
        const a = i * 2.39996, r = 30 + (i % 8) * 7;
        const x = Math.cos(a) * r, z = Math.sin(a) * r, y = -7 + (i * 11 % 24);
        pb.add(new THREE.IcosahedronGeometry(1, 0), i % 3 ? th.stone : th.edge, [x, y, z], [i * 0.31, a, i * 0.17], [2 + i % 5, 1.4 + i % 3, 2 + (i * 3) % 4]);
        if (i % 4 === 0) {
          pb.add(gem(0.5, 3.5, 0.6), th.light, [x, y + 3, z], [0, a, 0], 1, "glow");
          pb.add(tor(3.2, 0.05, Math.PI * 2, 24), th.light, [x, y, z], [i * 0.2, a, 0], 1, "glow");
        }
      }
    } else {
      // A radiant celestial choir of columns, floating arches and soft clouds.
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI * 2 / 16, r = 34 + (i % 2) * 6;
        const x = Math.cos(a) * r, z = Math.sin(a) * r, h = 13 + (i % 4) * 2;
        pb.add(cyl(1.1, 1.6, h, 10), th.stone, [x, h / 2 - 3, z])
          .add(cyl(2.1, 2.1, 0.6, 12), th.edge, [x, -2.8, z])
          .add(cyl(1.8, 1.8, 0.5, 12), th.edge, [x, h - 3, z]);
        if (i % 2 === 0) pb.add(tor(8, 0.55, Math.PI, 24), th.edge, [Math.cos(a + 0.19) * r, h - 3, Math.sin(a + 0.19) * r], [0, -a + Math.PI / 2, 0]);
        for (let j = 0; j < 4; j++) pb.add(sph(3.5, 9, 7), 0xf7f3e8, [x + (j - 1.5) * 3.4, -5 - j % 2, z], [0, 0, 0], [1.4, 0.55, 1]);
        pb.add(box(0.14, h * 0.75, 0.14), th.light, [x, h / 2 - 2, z + 1.1], [0, 0, 0], 1, "glow");
      }
    }
    const root = pb.build();
    root.name = `sanctum-${theme}`;
    root.visible = false;
    return root;
  });
}
