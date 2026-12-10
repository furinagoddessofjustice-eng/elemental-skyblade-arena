// Five playable organic terrain footprints matching organicArenaRadius.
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
  // Stage 101: Throne of Babylon & Ancient Uruk Night (marmer obsidian hitam mengilap, lingkaran sihir astronomi Babilonia)
  { base: "#090b12", fissure: "#ffd700", accent: "#f5c542", rock: 0x12141c, trim: 0xe6b843, light: 0xffea85 },
];

const STAGES = [25, 50, 75, 100, 101] as const;

/** Menghasilkan tekstur permukaan organik alami */
function surfaceTexture(theme: (typeof THEMES)[number], index: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");

  // Warna dasar marmer / batuan
  ctx.fillStyle = theme.base;
  ctx.fillRect(0, 0, 512, 512);

  // Butiran tekstur alam
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * 512, y = Math.random() * 512;
    const rad = 0.8 + Math.random() * 2.2;
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.18)";
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, TAU);
    ctx.fill();
  }

  if (index === 1) {
    // Stage 50: Retakan lahar/magma cair kawah berapi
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
  } else if (index === 0) {
    // Stage 25: Kristal es glasial
    ctx.strokeStyle = theme.fissure;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = theme.fissure;
    ctx.shadowBlur = 8;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      const x1 = 256 + Math.cos(a) * 70, y1 = 256 + Math.sin(a) * 70;
      const x2 = 256 + Math.cos(a + 0.2) * 220, y2 = 256 + Math.sin(a + 0.2) * 220;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
  } else if (index === 2) {
    // Stage 75: Nebula kosmik
    const grad = ctx.createRadialGradient(256, 256, 40, 256, 256, 240);
    grad.addColorStop(0, "rgba(162, 89, 255, 0.4)");
    grad.addColorStop(0.5, "rgba(118, 91, 168, 0.15)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  } else if (index === 3) {
    // Stage 100: Pola heksagonal marmer suci
    ctx.strokeStyle = theme.fissure;
    ctx.lineWidth = 1.6;
    for (let r = 50; r <= 220; r += 55) {
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * TAU;
        const x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (index === 4) {
    // Stage 101: Lingkaran astronomi Babilonia kuno emas menyala (Throne of Babylon)
    ctx.strokeStyle = theme.fissure;
    ctx.lineWidth = 2.2;
    ctx.shadowColor = theme.fissure;
    ctx.shadowBlur = 10;
    // Tiga lingkaran astronomi konsentris
    [70, 145, 215].forEach((rad) => {
      ctx.beginPath();
      ctx.arc(256, 256, rad, 0, TAU);
      ctx.stroke();
    });
    // 12 garis zodiak kosmik Babilonia
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * 70, 256 + Math.sin(a) * 70);
      ctx.lineTo(256 + Math.cos(a) * 215, 256 + Math.sin(a) * 215);
      ctx.stroke();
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
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * TAU;
        const r = organicArenaRadius(stage, a) + 0.6;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        pb.add(box(2.2, 1.4, 2.8), theme.rock, [x, -0.6, z], [0, a, 0]);
        pb.aim(crystal(0.65, 3.2 + (i % 4) * 0.8, 5, 0.22), theme.trim, [x * 1.04, -0.2, z * 1.04], [Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4], 1, "ice");
      }
    } else if (index === 1) {
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU;
        const r = organicArenaRadius(stage, a) + 0.9;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        pb.add(cyl(1.3, 1.9, 3.2 + (i % 4) * 0.9, 6), theme.rock, [x, 0.3, z], [0.1, a, 0.1]);
        if (i % 2 === 0) {
          pb.add(box(0.7, 0.12, 3.8), theme.light, [x * 0.94, 0.08, z * 0.94], [0, a + PI / 2, 0], 1, "glow");
          pb.aim(crystal(0.35, 1.4, 4, 0.2), theme.trim, [x, 1.8 + (i % 3) * 0.4, z], [0, 1, 0], 1, "glow");
        }
      }
    } else if (index === 2) {
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * TAU;
        const r = organicArenaRadius(stage, a) + 1.2;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        pb.add(box(2.6, 2.5 + (i % 3) * 1.2, 2.2), theme.rock, [x, 0.4, z], [0.1, a, 0.15]);
        pb.add(tor(1.0, 0.06, TAU, 12), theme.light, [x, 2.2, z], [PI / 2, 0, a], 1, "glow");
      }
    } else if (index === 3) {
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
    } else {
      // Stage 101: Gerbang Takhta Kuno Uruk (Throne of Babylon)
      // 1. Singgasana Emas Babilonia Megah di Sisi Utara
      pb.add(box(4.8, 0.8, 3.2), theme.trim, [0, 0.4, -26]); // Tangga takhta
      pb.add(box(3.2, 1.8, 2.2), theme.light, [0, 1.6, -26.5]); // Kursi singgasana
      pb.add(box(3.6, 4.2, 0.6), theme.trim, [0, 3.8, -27.6]); // Sandaran takhta emas berukir
      pb.add(tor(1.6, 0.12, TAU, 16), theme.light, [0, 5.2, -27.4]); // Mahkota surya takhta
      // Obor api emas di kanan kiri takhta
      [-3.2, 3.2].forEach((tx) => {
        pb.add(cyl(0.5, 0.7, 4.2, 6), theme.rock, [tx, 2.1, -26]);
        pb.aim(crystal(0.4, 1.8, 4, 0.2), theme.light, [tx, 4.4, -26], [0, 1, 0], 1, "glow");
      });

      // 2. Sepuluh Pilar Mesopotamia Berukir dengan Mangkuk Lentera Api Emas di Tepi Arena
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        if (Math.abs(a - 3 * PI / 2) < 0.3) continue; // Ruang terbuka menghadap takhta
        const r = organicArenaRadius(stage, a) - 0.7;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        pb.add(box(1.6, 8.5, 1.6), theme.rock, [x, 4.2, z]); // Badan pilar
        pb.add(box(2.2, 0.8, 2.2), theme.trim, [x, 8.4, z]); // Kepala pilar berukir
        pb.aim(crystal(0.35, 1.6, 4, 0.2), theme.light, [x, 9.4, z], [0, 1, 0], 1, "glow"); // Lentera emas
      }

      // 3. Siluet Ziggurat Bertingkat Kota Uruk & Padang Pasir di Luar Arena
      const ziggurats = [
        { x: -55, z: -65, rot: 0.3 },
        { x: 55, z: -65, rot: -0.3 },
        { x: -75, z: 25, rot: 1.1 },
        { x: 75, z: 25, rot: -1.1 },
      ];
      ziggurats.forEach((zg) => {
        pb.add(box(32, 7, 32), theme.rock, [zg.x, 3.5, zg.z], [0, zg.rot, 0]); // Tingkat 1
        pb.add(box(24, 6, 24), theme.rock, [zg.x, 9.5, zg.z], [0, zg.rot, 0]); // Tingkat 2
        pb.add(box(16, 5, 16), theme.rock, [zg.x, 14.5, zg.z], [0, zg.rot, 0]); // Tingkat 3
        pb.add(box(8, 4, 8), theme.trim, [zg.x, 18.5, zg.z], [0, zg.rot, 0]); // Kuil puncak Ziggurat
        pb.aim(crystal(1.2, 3.5, 4, 0.2), theme.light, [zg.x, 21.5, zg.z], [0, 1, 0], 1, "glow"); // Lentera api puncak
      });
    }

    pb.build(root);
    return root;
  });
}
