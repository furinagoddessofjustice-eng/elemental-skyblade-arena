// Four playable terrain footprints. All decorative pieces are merged by material.
import * as THREE from "three";
import { PB, box, crystal, cyl, type V3 } from "./builders";

const THEMES = [
  { base: "#47798d", tile: "#8ebdcb", grout: "#325c72", rock: 0x35596c, trim: 0xb6e7ef, light: 0x68d8f4 },
  { base: "#302f36", tile: "#49444a", grout: "#e05726", rock: 0x373039, trim: 0x665b63, light: 0xf47b36 },
  { base: "#323043", tile: "#59536d", grout: "#9684c0", rock: 0x38354e, trim: 0x88849f, light: 0xb9a1ed },
  { base: "#40343c", tile: "#70616a", grout: "#3c2633", rock: 0x43343d, trim: 0x9f858a, light: 0xe57079 },
];

function tiles(theme: (typeof THEMES)[number], index: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");
  ctx.fillStyle = theme.base;
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      ctx.fillStyle = (x + y) % 3 === 0 ? theme.base : theme.tile;
      ctx.fillRect(x * 32 + 1, y * 32 + 1, 30, 30);
      ctx.strokeStyle = theme.grout;
      ctx.lineWidth = index === 1 ? 2 : 1;
      ctx.strokeRect(x * 32 + 1, y * 32 + 1, 30, 30);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createBossTerrain() {
  return THEMES.map((theme, index) => {
    const root = new THREE.Group();
    root.name = `boss-terrain-${index}`;
    root.visible = false;
    const points: V3[] = index === 1
      ? [[-17.8,0,-21],[17.8,0,-21],[22,0,0],[17.8,0,21],[-17.8,0,21],[-22,0,0]]
      : index === 2
        ? [[-12,0,-21],[12,0,-21],[12,0,-7],[21,0,-7],[21,0,7],[12,0,7],[12,0,21],[-12,0,21],[-12,0,7],[-21,0,7],[-21,0,-7],[-12,0,-7]]
        : [[index === 0 ? -21 : -20,0,-21],[index === 0 ? 21 : 20,0,-21],[index === 0 ? 21 : 20,0,21],[index === 0 ? -21 : -20,0,21]];
    const shape = new THREE.Shape(points.map((p) => new THREE.Vector2(p[0], -p[2])));
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: 1.6, bevelEnabled: false, steps: 1 });
    const uv = geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 22) / 44, (uv.getY(i) + 22) / 44);
    const floor = new THREE.Mesh(geometry, new THREE.MeshToonMaterial({ map: tiles(theme, index) }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.6;
    root.add(floor);

    const pb = new PB();
    for (let side = -1; side <= 1; side += 2) {
      pb.add(box(index === 2 ? 23 : 42, 0.16, 0.38), theme.trim, [0, 0.08, side * 20.7]);
      if (index !== 2) pb.add(box(0.38, 0.16, 40), theme.trim, [side * (index === 0 ? 20.7 : index === 1 ? 17.4 : 19.7), 0.08, 0]);
      for (let i = 0; i < 7; i++) {
        const z = -18 + i * 6;
        const width = index === 2 ? 12 : index === 1 ? 22 - Math.abs(z) * 0.2 : index === 0 ? 21 : 20;
        pb.add(box(2, 1.4, 3), theme.rock, [side * (width + 1), -1, z], [0, side * 0.07, 0]);
        if (index === 0) pb.aim(crystal(0.7, 3 + (i % 3), 5, 0.22), theme.trim, [side * (width + 2), -0.4, z], [side * 0.25, 1, 0.1]);
        else if (index === 1) pb.add(cyl(0.8, 1.2, 3 + (i % 2), 6), theme.rock, [side * (width + 2), 0.1, z]);
        else pb.add(box(1.5, 2 + (i % 3), 1.5), theme.rock, [side * (width + 2), 0.3, z], [0.1, side * 0.2, 0.1]);
      }
    }
    if (index === 0 || index === 3) {
      for (let i = 0; i < 5; i++) pb.add(box(16, 0.3 + i * 0.22, 2), theme.trim, [0, -0.2 - i * 0.11, -22 - i * 2]);
      for (const side of [-1, 1]) {
        pb.add(box(3, 10, 3), theme.rock, [side * 9, 4, -29]);
        pb.add(box(0.2, 8, 0.2), theme.light, [side * 9, 4, -27.4], [0, 0, 0], 1, "glow");
      }
      pb.add(box(21, 2.2, 3.4), theme.trim, [0, 9, -29]);
    } else if (index === 1) {
      for (const side of [-1, 1]) pb.add(box(12, 0.08, 60), theme.light, [side * 29, -1.8, 0], [0, 0, 0], 1, "glow");
      for (let i = 0; i < 9; i++) pb.add(cyl(2, 3, 7 + (i % 4), 6), theme.rock, [(i - 4) * 7, -1, -32], [0, i * 0.7, 0]);
    } else {
      for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
        pb.add(box(5, 0.9, 4), theme.rock, [side * (17 + i * 5), -2 - i * 0.7, -14 + (i % 2) * 28], [0.15, i * 0.3, 0.2]);
      }
      for (const side of [-1, 1]) pb.add(box(0.12, 0.05, 42), theme.light, [side * 10, 0.03, 0], [0, 0, 0], 1, "glow");
    }
    pb.build(root);
    return root;
  });
}
