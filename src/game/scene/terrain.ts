// Four playable organic terrain footprints matching organicArenaRadius.
import * as THREE from "three";
import { organicArenaRadius } from "../rules";
import { PB, box, crystal, cyl, tor, type V3 } from "./builders";

const PI = Math.PI;
const TAU = PI * 2;

const THEMES = [
  // Stage 25: Glacial Crevasse (es kristal biru laut & gletser purba)
  { base: "#12202e", fissure: "#76d7f5", accent: "#3b6d8c", rock: 0x1f3647, trim: 0x8fdcf0, light: 0x5cd0f0 },
  // Stage 50: Volcanic Caldera (obsidian hitam arang alami, retakan magma mendidih)
  { base: "#140e10", fissure: "#ff3d12", accent: "#ff9124", rock: 0x221718, trim: 0x6e2c22, light: 0xff6622 },
  // Stage 75: Cosmic Void (abyss kosmik ungu gelap, nebula galaksi berenergi)
  { base: "#0e0a1a", fissure: "#a259ff", accent: "#d599ff", rock: 0x1c142e, trim: 0x765ba8, light: 0xba85ff },
  // Stage 100: Divine Golden Sanctum (marmer hitam-emas elegan, hangat berwibawa)
  { base: "#191510", fissure: "#e6b843", accent: "#ffe28a", rock: 0x241d14, trim: 0xf5ca58, light: 0xffd768 },
];

const STAGES = [25, 50, 75, 100] as const;

/** Menghasilkan tekstur permukaan organik alami tanpa pola ubin/kotak */
function surfaceTexture(theme: (typeof THEMES)[number], index: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");

  // Warna dasar batuan alam
  ctx.fillStyle = theme.base;
  ctx.fillRect(0, 0, 512, 512);

  // Butiran tekstur batu alam alami (noise bintik organik)
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * 512, y = Math.random() * 512;
    const rad = 0.8 + Math.random() * 2.2;
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.18)";
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, TAU);
    ctx.fill();
  }

  if (index === 1) {
    // Stage 50: Retakan lahar/magma cair bercabang liar di kawah berapi
    ctx.strokeStyle = theme.fissure;
    ctx.lineWidth = 4.2;
    ctx.shadowColor = theme.fissure;
    ctx.shadowBlur = 12;
    const branches = [
      [[80, 256], [160, 220], [240, 260], [320, 210], [420, 280]],
      [[256, 90], [280, 180], [240, 260], [260, 350], [220, 430]],
      [[160, 220], [180, 140], [140, 80]],
      [[320, 210], [360, 150], [430, 120]],
      [[260, 350], [340, 390], [400, 440]],
      [[240, 260], [170, 340], [110, 410]],
    ];
    for (const b of branches) {
      ctx.beginPath();
      ctx.moveTo(b[0]![0], b[0]![1]);
      for (let j = 1; j < b.length; j++) ctx.lineTo(b[j]![0], b[j]![1]);
      ctx.stroke();
    }
    // Inti magma pijar kuning emas di dalam retakan lahar
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 1.8;
    ctx.shadowBlur = 5;
    for (const b of branches) {
      ctx.beginPath();
      ctx.moveTo(b[0]![0], b[0]![1]);
      for (let j = 1; j < b.length; j++) ctx.lineTo(b[j]![0], b[j]![1]);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  } else if (index === 0) {
    // Stage 25: Retakan es glasial kristal bersudut tajam
    ctx.strokeStyle = theme.fissure;
    ctx.lineWidth = 2.8;
    ctx.shadowColor = theme.fissure;
    ctx.shadowBlur = 8;
    const iceCracks = [
      [[120, 100], [220, 200], [300, 240], [410, 380]],
      [[220, 200], [180, 320], [240, 420]],
      [[300, 240], [380, 180], [440, 110]],
      [[100, 340], [180, 320], [290, 350]],
    ];
    for (const c of iceCracks) {
      ctx.beginPath();
      ctx.moveTo(c[0]![0], c[0]![1]);
      for (let j = 1; j < c.length; j++) ctx.lineTo(c[j]![0], c[j]![1]);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  } else if (index === 2) {
    // Stage 75: Pusaran nebula kosmik dan retakan gravitasi void
    const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 240);
    grad.addColorStop(0, "rgba(162, 89, 255, 0.28)");
    grad.addColorStop(0.5, "rgba(90, 40, 180, 0.14)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = theme.fissure;
    ctx.lineWidth = 2.2;
    for (let r = 60; r < 240; r += 50) {
      ctx.beginPath();
      ctx.arc(256, 256, r, Math.random() * 2, Math.random() * 2 + 3.8);
      ctx.stroke();
    }
  } else {
    // Stage 100: Pola marmer sakral dengan lingkaran emas konsentris matahari
    ctx.strokeStyle = theme.fissure;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = theme.accent;
    ctx.shadowBlur = 6;
    for (const r of [70, 140, 210, 245]) {
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, TAU);
      ctx.stroke();
    }
    // Sinar bintang fajar 8 penjuru
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * 50, 256 + Math.sin(a) * 50);
      ctx.lineTo(256 + Math.cos(a) * 230, 256 + Math.sin(a) * 230);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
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

    const floor = new THREE.Mesh(geometry, new THREE.MeshToonMaterial({ map: surfaceTexture(theme, index) }));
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
      // Stage 50: Tebing basalt kawah berapi dan ventilasi lahar membara di sekeliling
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU;
        const r = organicArenaRadius(stage, a) + 0.9;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        // Pilar batu basalt kawah tak beraturan
        pb.add(cyl(1.3, 1.9, 3.2 + (i % 4) * 0.9, 6), theme.rock, [x, 0.3, z], [0.1, a, 0.1]);
        if (i % 2 === 0) {
          // Ventilasi retakan lava pijar menyala
          pb.add(box(0.7, 0.12, 3.8), theme.light, [x * 0.94, 0.08, z * 0.94], [0, a + PI / 2, 0], 1, "glow");
          pb.aim(crystal(0.35, 1.4, 4, 0.2), theme.trim, [x, 1.8 + (i % 3) * 0.4, z], [0, 1, 0], 1, "glow");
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
        pb.add(cyl(0.8, 1.1, 10, 8), theme.rock, [x, 4.6, z]);
        pb.add(box(2.2, 0.6, 2.2), theme.trim, [x, 0.3, z]);
        pb.add(box(2.0, 0.6, 2.0), theme.trim, [x, 9.6, z]);
        pb.add(tor(1.2, 0.09, TAU, 16), theme.trim, [x, 10.4, z], [PI / 2, 0, 0]);
        pb.aim(crystal(0.35, 1.3, 4, 0.2), theme.light, [x, 10.5, z], [0, 1, 0], 1, "glow");
      }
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
