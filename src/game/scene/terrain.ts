// Four playable organic terrain footprints matching organicArenaRadius.
import * as THREE from "three";
import { organicArenaRadius } from "../rules";
import { PB, box, crystal, cyl, tor, type V3 } from "./builders";

const PI = Math.PI;
const TAU = PI * 2;

const THEMES = [
  // Stage 25: Glacial Citadel (es kristal biru gelap & pilar kristal fajar)
  { base: "#1e3344", tile: "#3b627a", grout: "#172836", rock: 0x1f3647, trim: 0x8fdcf0, light: 0x5cd0f0 },
  // Stage 50: Volcanic Caldera (obsidian hitam arang, retakan lava membara)
  { base: "#1a1415", tile: "#2b1f21", grout: "#ff4d1c", rock: 0x1f1718, trim: 0x583e3c, light: 0xff6622 },
  // Stage 75: Cosmic Void (abyss ungu pekat, rune galaksi kosmik)
  { base: "#161124", tile: "#2a203f", grout: "#9d68fc", rock: 0x1d1630, trim: 0x765ba8, light: 0xb582ff },
  // Stage 100: Divine Golden Sanctum (marmer hitam-emas elegan, hangat, tidak menyilaukan)
  { base: "#181512", tile: "#2c251d", grout: "#dfb242", rock: 0x221c15, trim: 0xf5ca58, light: 0xffd768 },
];

const STAGES = [25, 50, 75, 100] as const;

function tiles(theme: (typeof THEMES)[number], index: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");
  ctx.fillStyle = theme.base;
  ctx.fillRect(0, 0, 512, 512);
  const rows = 16;
  const size = 512 / rows;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < rows; x++) {
      ctx.fillStyle = (x + y) % 3 === 0 ? theme.base : theme.tile;
      ctx.fillRect(x * size + 1.5, y * size + 1.5, size - 3, size - 3);
      ctx.strokeStyle = theme.grout;
      ctx.lineWidth = index === 1 || index === 3 ? 2 : 1.5;
      ctx.strokeRect(x * size + 1.5, y * size + 1.5, size - 3, size - 3);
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
    const stage = STAGES[index]!;

    // Bentuk melengkung organik 35% lebih luas, mengikuti formula organicArenaRadius
    const numPoints = 64;
    const points: V3[] = [];
    for (let i = 0; i < numPoints; i++) {
      const angle = (i / numPoints) * TAU;
      const r = organicArenaRadius(stage, angle);
      points.push([Math.cos(angle) * r, 0, Math.sin(angle) * r]);
    }

    const shape = new THREE.Shape(points.map((p) => new THREE.Vector2(p[0], -p[2])));
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: 2.2, bevelEnabled: false, steps: 1 });
    const uv = geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (uv.getX(i) + 32) / 64, (uv.getY(i) + 32) / 64);
    }

    const floor = new THREE.Mesh(geometry, new THREE.MeshToonMaterial({ map: tiles(theme, index) }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.2;
    root.add(floor);

    const pb = new PB();

    if (index === 0) {
      // Stage 25: Kristal glasial dan taring es purba di sekeliling pinggiran
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * TAU;
        const r = organicArenaRadius(stage, a) + 0.6;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        pb.add(box(2.2, 1.4, 2.8), theme.rock, [x, -0.6, z], [0, a, 0]);
        pb.aim(crystal(0.65, 3.2 + (i % 4) * 0.8, 5, 0.22), theme.trim, [x * 1.04, -0.2, z * 1.04], [Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4], 1, "ice");
      }
    } else if (index === 1) {
      // Stage 50: Batu basalt hitam terbelah dan pilar bara api menyala
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU;
        const r = organicArenaRadius(stage, a) + 0.8;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        pb.add(cyl(1.2, 1.8, 3.5 + (i % 3), 6), theme.rock, [x, 0.2, z], [0, a, 0]);
        if (i % 2 === 0) {
          pb.add(box(0.6, 0.1, 3.5), theme.light, [x * 0.95, 0.05, z * 0.95], [0, a + PI / 2, 0], 1, "glow");
        }
      }
    } else if (index === 2) {
      // Stage 75: Monolit kubus melayang dan retakan gravitasi kosmik
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * TAU;
        const r = organicArenaRadius(stage, a) + 1.2;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        pb.add(box(2.6, 2.5 + (i % 3) * 1.2, 2.2), theme.rock, [x, 0.4, z], [0.1, a, 0.15]);
        pb.add(tor(1.0, 0.06, TAU, 12), theme.light, [x, 2.2, z], [PI / 2, 0, a], 1, "glow");
      }
    } else {
      // Stage 100: 8 Pilar marmer agung, lingkaran cincin emas sakral, tidak menyilaukan
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const r = organicArenaRadius(stage, a) - 0.8;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        // Pilar marmer silinder berundak
        pb.add(cyl(0.8, 1.1, 10, 8), theme.rock, [x, 4.6, z]);
        pb.add(box(2.2, 0.6, 2.2), theme.trim, [x, 0.3, z]);
        pb.add(box(2.0, 0.6, 2.0), theme.trim, [x, 9.6, z]);
        // Cincin emas bercahaya lembut di puncak pilar
        pb.add(tor(1.2, 0.09, TAU, 16), theme.trim, [x, 10.4, z], [PI / 2, 0, 0]);
        pb.aim(crystal(0.35, 1.3, 4, 0.2), theme.light, [x, 10.5, z], [0, 1, 0], 1, "glow");
      }
      // Pagar berukir emas melingkar di sekeliling pinggiran
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * TAU;
        const r = organicArenaRadius(stage, a);
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        pb.add(box(1.8, 0.35, 0.45), theme.trim, [x, 0.15, z], [0, a + PI / 2, 0]);
      }
    }

    pb.build(root);
    return root;
  });
}
