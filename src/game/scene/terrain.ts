// Lantai World Boss (Stage 25/50/75/100): bentuk organik mengikuti organicArenaRadius,
// permukaan alami sesuai tema arena (bukan petak/kotak).
import * as THREE from "three";
import { lavaGroundTextures, snowGroundTexture } from "./natureTex";
import { organicArenaRadius } from "../rules";
import { PB, box, cone, crystal, cyl, sph, tor, type V3 } from "./builders";

const PI = Math.PI;
const TAU = PI * 2;
const STAGES = [25, 50, 75, 100] as const;
const S = 1024; // resolusi tekstur
const SPAN = 64; // satuan dunia yang ditutup satu tekstur

const THEMES = [
  // Stage 25: Antartika — padang salju & es biru dengan retakan gletser
  { rock: 0xdbe9f2, trim: 0x9fdcf3, light: 0x7fd8ff },
  // Stage 50: Kawah gunung berapi yang luas — basalt hitam & sungai lahar
  { rock: 0x241a19, trim: 0x4a2a22, light: 0xff5a1a },
  // Stage 75: Luar angkasa — lantai batu meteor dengan bintang & nebula
  { rock: 0x1c1630, trim: 0x6d55a8, light: 0xb98cff },
  // Stage 100: Arena surgawi — marmer hitam berurat emas
  { rock: 0x16130f, trim: 0xf2c654, light: 0xffd768 },
];

/** Bilangan acak berbenih supaya tampilan arena sama setiap dimuat. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const W2P = S / SPAN; // satuan dunia -> piksel
const C = S / 2;

function canvas() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const ctx = cv.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");
  return { cv, ctx };
}
function crack(ctx: CanvasRenderingContext2D, r: () => number, x: number, y: number, a: number, len: number, w: number, depth: number) {
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x, y);
  let px = x, py = y;
  const steps = 6 + Math.floor(r() * 5);
  for (let i = 0; i < steps; i++) {
    a += (r() - 0.5) * 0.9;
    px += Math.cos(a) * (len / steps);
    py += Math.sin(a) * (len / steps);
    ctx.lineTo(px, py);
    if (depth > 0 && r() < 0.3) {
      ctx.stroke();
      crack(ctx, r, px, py, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), len * 0.45, w * 0.6, depth - 1);
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(px, py);
    }
  }
  ctx.stroke();
}
function speckle(ctx: CanvasRenderingContext2D, r: () => number, n: number, light: string, dark: string, size = 3) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = r() > 0.5 ? light : dark;
    ctx.beginPath();
    ctx.arc(r() * S, r() * S, 0.6 + r() * size, 0, TAU);
    ctx.fill();
  }
}
function blob(ctx: CanvasRenderingContext2D, x: number, y: number, rad: number, inner: string, outer: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
}

/** Mengembalikan peta warna & peta cahaya (emissive) untuk lantai arena. */
function surface(index: number) {
  const { cv, ctx } = canvas();
  const { cv: gv, ctx: gl } = canvas();
  gl.fillStyle = "#000";
  gl.fillRect(0, 0, S, S);
  const r = rng(101 + index * 977);

  if (index === 0) {
    // Antartika: salju putih kebiruan, petak es biru jernih, retakan gletser
    const g = ctx.createRadialGradient(C, C, 40, C, C, C);
    g.addColorStop(0, "#f2f8fc"); g.addColorStop(0.7, "#dce9f3"); g.addColorStop(1, "#c4d8e8");
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 26; i++) blob(ctx, r() * S, r() * S, 40 + r() * 110, "rgba(120,190,230,0.35)", "rgba(120,190,230,0)");
    for (let i = 0; i < 60; i++) blob(ctx, r() * S, r() * S, 20 + r() * 60, "rgba(255,255,255,0.55)", "rgba(255,255,255,0)");
    ctx.strokeStyle = "rgba(70,140,190,0.75)"; ctx.lineCap = "round";
    for (let i = 0; i < 14; i++) crack(ctx, r, r() * S, r() * S, r() * TAU, 120 + r() * 220, 3, 2);
    gl.strokeStyle = "rgba(90,200,255,0.55)"; gl.lineCap = "round";
    const r2 = rng(5);
    for (let i = 0; i < 8; i++) crack(gl, r2, r2() * S, r2() * S, r2() * TAU, 140 + r2() * 200, 2, 2);
    speckle(ctx, r, 5000, "rgba(255,255,255,0.6)", "rgba(150,190,220,0.25)", 2);
  } else if (index === 1) {
    // Kawah gunung berapi: basalt hitam, abu, sungai lahar bercabang menyala
    ctx.fillStyle = "#1d1515"; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 40; i++) blob(ctx, r() * S, r() * S, 40 + r() * 120, "rgba(60,40,36,0.5)", "rgba(60,40,36,0)");
    for (let i = 0; i < 18; i++) blob(ctx, r() * S, r() * S, 30 + r() * 80, "rgba(8,5,5,0.6)", "rgba(8,5,5,0)");
    speckle(ctx, r, 6000, "rgba(255,255,255,0.04)", "rgba(0,0,0,0.3)", 2.5);
    const draw = (c: CanvasRenderingContext2D, col: string, w: number, seed: number) => {
      const rr = rng(seed);
      c.strokeStyle = col; c.lineCap = "round"; c.lineJoin = "round";
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + rr() * 0.4;
        crack(c, rr, C + Math.cos(a) * 60, C + Math.sin(a) * 60, a, 300 + rr() * 140, w, 3);
      }
      for (let i = 0; i < 10; i++) crack(c, rr, rr() * S, rr() * S, rr() * TAU, 90 + rr() * 140, w * 0.6, 1);
    };
    draw(ctx, "#ff5a14", 10, 77);
    draw(ctx, "#ffd26a", 3.5, 77);
    gl.filter = "blur(6px)"; draw(gl, "#ff4a10", 16, 77); gl.filter = "none";
    draw(gl, "#ffb040", 6, 77);
    // kolam lahar kecil
    for (let i = 0; i < 6; i++) {
      const a = r() * TAU, d = 120 + r() * 280, x = C + Math.cos(a) * d, y = C + Math.sin(a) * d, rad = 18 + r() * 26;
      blob(ctx, x, y, rad, "#ffcf5a", "rgba(255,70,10,0)");
      blob(gl, x, y, rad * 1.4, "rgba(255,140,40,1)", "rgba(255,60,0,0)");
    }
  } else if (index === 2) {
    // Luar angkasa: batu meteor gelap, nebula ungu-biru, bintang, cincin rune
    ctx.fillStyle = "#2c3a78"; ctx.fillRect(0, 0, S, S);
    const neb = ["rgba(80,200,255,0.6)", "rgba(130,110,255,0.55)", "rgba(255,110,210,0.45)"];
    for (let i = 0; i < 22; i++) blob(ctx, r() * S, r() * S, 80 + r() * 200, neb[i % 3]!, "rgba(0,0,0,0)");
    // nebula samar ikut berpendar (emissive) agar lantai luar angkasa tetap terbaca
    for (let i = 0; i < 14; i++) blob(gl, r() * S, r() * S, 90 + r() * 180, ["rgba(40,120,200,0.35)", "rgba(90,60,200,0.3)", "rgba(200,60,160,0.25)"][i % 3]!, "rgba(0,0,0,0)");
    for (let i = 0; i < 26; i++) blob(ctx, r() * S, r() * S, 30 + r() * 70, "rgba(0,0,0,0.25)", "rgba(0,0,0,0)");
    for (let i = 0; i < 900; i++) {
      const x = r() * S, y = r() * S, s = r() < 0.08 ? 2.4 : 1 + r();
      ctx.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.6})`; ctx.fillRect(x, y, s, s);
      if (s > 2) { gl.fillStyle = "rgba(220,210,255,0.9)"; gl.fillRect(x - 1, y - 1, s + 2, s + 2); }
    }
    gl.strokeStyle = "rgba(120,240,255,0.9)"; gl.lineWidth = 3;
    [150, 260].forEach((rad) => { gl.beginPath(); gl.arc(C, C, rad, 0, TAU); gl.stroke(); });
    gl.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      gl.beginPath(); gl.moveTo(C + Math.cos(a) * 150, C + Math.sin(a) * 150); gl.lineTo(C + Math.cos(a) * 260, C + Math.sin(a) * 260); gl.stroke();
      gl.beginPath(); gl.arc(C + Math.cos(a + 0.2) * 205, C + Math.sin(a + 0.2) * 205, 7, 0, TAU); gl.stroke();
    }
    // dulu kanvas glow (latar hitam pekat) ditimpa begitu saja → lantai 75 jadi hitam total; kini ditambahkan (additive).
    ctx.globalCompositeOperation = "lighter"; ctx.drawImage(gv, 0, 0); ctx.globalCompositeOperation = "source-over";
  } else {
    // Arena surgawi: marmer hitam mengilap dengan urat & ukiran emas
    const g = ctx.createRadialGradient(C, C, 30, C, C, C);
    g.addColorStop(0, "#211c16"); g.addColorStop(1, "#0f0d0a");
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 30; i++) blob(ctx, r() * S, r() * S, 40 + r() * 120, "rgba(70,60,50,0.25)", "rgba(0,0,0,0)");
    ctx.strokeStyle = "rgba(220,180,90,0.35)"; ctx.lineCap = "round";
    for (let i = 0; i < 18; i++) crack(ctx, r, r() * S, r() * S, r() * TAU, 160 + r() * 260, 1.6, 2);
    const gold = (c: CanvasRenderingContext2D, alpha: number) => {
      c.strokeStyle = `rgba(245,200,90,${alpha})`;
      c.lineWidth = 4;
      [110, 230, 330].forEach((rad) => { c.beginPath(); c.arc(C, C, rad, 0, TAU); c.stroke(); });
      c.lineWidth = 2.5;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        c.beginPath(); c.moveTo(C + Math.cos(a) * 110, C + Math.sin(a) * 110); c.lineTo(C + Math.cos(a) * 330, C + Math.sin(a) * 330); c.stroke();
      }
      // bintang delapan sudut di tengah
      c.beginPath();
      for (let i = 0; i <= 16; i++) { const a = (i / 16) * TAU, rad = i % 2 ? 40 : 100; i ? c.lineTo(C + Math.cos(a) * rad, C + Math.sin(a) * rad) : c.moveTo(C + Math.cos(a) * rad, C + Math.sin(a) * rad); }
      c.stroke();
    };
    gold(ctx, 0.95);
    gold(gl, 0.7);
  }

  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const glow = new THREE.CanvasTexture(gv);
  glow.colorSpace = THREE.SRGBColorSpace;
  return { map, glow };
}

export function createBossTerrain() {
  return THEMES.map((theme, index) => {
    const root = new THREE.Group();
    root.name = `boss-terrain-${index}`;
    root.visible = false;
    const stage = STAGES[index]!;
    const R = (a: number) => organicArenaRadius(stage, a);

    const points: THREE.Vector2[] = [];
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * TAU;
      points.push(new THREE.Vector2(Math.cos(a) * R(a), -Math.sin(a) * R(a)));
    }
    const geometry = new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth: 2.2, bevelEnabled: false, steps: 1 });
    const uv = geometry.getAttribute("uv");
    // REVISI 25 & 50: arena lebih luas → tekstur alami yang berulang mulus (salju sungguhan / basalt retak lava)
    const natural = index === 0 || index === 1;
    const NSPAN = 26;
    for (let i = 0; i < uv.count; i++) {
      if (natural) uv.setXY(i, uv.getX(i) / NSPAN, uv.getY(i) / NSPAN);
      else uv.setXY(i, (uv.getX(i) + SPAN / 2) / SPAN, (uv.getY(i) + SPAN / 2) / SPAN);
    }
    let floorMat: THREE.Material;
    if (index === 0) floorMat = new THREE.MeshLambertMaterial({ map: snowGroundTexture(1) });
    else if (index === 1) { const lv = lavaGroundTextures(1); floorMat = new THREE.MeshLambertMaterial({ map: lv.map, emissive: 0xffffff, emissiveMap: lv.glow, emissiveIntensity: 1.2 }); }
    else { const { map, glow } = surface(index); floorMat = new THREE.MeshToonMaterial({ map, emissive: 0xffffff, emissiveMap: glow, emissiveIntensity: 1 }); }
    const floor = new THREE.Mesh(geometry, floorMat);
    floor.rotation.x = -PI / 2;
    floor.position.y = -2.2;
    root.add(floor);

    const pb = new PB();
    const rr = rng(31 + index * 13);
    const ring = (n: number, off: number, fn: (x: number, z: number, a: number, i: number) => void) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + rr() * 0.08;
        const d = R(a) + off;
        fn(Math.cos(a) * d, Math.sin(a) * d, a, i);
      }
    };

    if (index === 0 || index === 1) {
      // REVISI: 25 & 50 tanpa pembatas di tepi arena — pemandangan luas ada di bossVistas.ts
    } else if (index === -100) {
      // Antartika: tumpukan salju, tebing es & kristal gletser
      ring(30, 1.2, (x, z, a, i) => {
        pb.add(sph(2.2 + rr() * 1.4, 7, 5), 0xf4f9fc, [x, -0.9, z], [0, a, 0], [1.4, 0.55, 1]);
        pb.aim(crystal(0.9, 3.5 + (i % 4) * 1.3, 5, 0.22), theme.trim, [x * 1.05, -0.3, z * 1.05], [Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35], 1, "ice");
      });
      ring(16, 7, (x, z, a, i) => {
        pb.add(box(6 + rr() * 5, 5 + (i % 3) * 3, 5), 0xcfe3ef, [x, 1.5, z], [0, a + rr() * 0.4, 0]);
        pb.add(box(6.2, 0.8, 5.2), 0xffffff, [x, 4.2 + (i % 3) * 1.5, z], [0, a, 0]);
      });
    } else if (index === -101) {
      // Kawah luas: dinding basalt bergerigi, ventilasi lahar menyala
      ring(34, 1.4, (x, z, a, i) => {
        pb.add(cone(1.8 + rr(), 3 + (i % 4) * 1.3, 6), theme.rock, [x, 0.6, z], [0.1, a, 0.1]);
        if (i % 3 === 0) pb.add(sph(0.8, 6, 4), theme.light, [x * 0.97, 0.05, z * 0.97], [0, 0, 0], [1.6, 0.2, 1.6], "glow");
      });
      ring(22, 7, (x, z, a, i) => {
        pb.add(cone(4 + rr() * 2, 9 + (i % 3) * 4, 7), 0x2b1e1c, [x, 2.5, z], [0, a, 0]);
        if (i % 2 === 0) pb.add(cone(0.9, 2.2, 6), theme.light, [x, 7.5 + (i % 3) * 2, z], [PI, 0, 0], [1, 1, 1], "glow");
      });
    } else if (index === 2) {
      // Luar angkasa: pecahan meteor & cincin energi melayang di tepi
      ring(22, 1.4, (x, z, a, i) => {
        pb.add(sph(1.3 + rr() * 0.9, 5, 4), theme.rock, [x, 0.2 + (i % 3) * 0.6, z], [rr(), a, rr()], [1.3, 0.8, 1]);
        if (i % 2 === 0) pb.add(tor(1.1, 0.07, TAU, 14), theme.light, [x, 2.8, z], [PI / 2, 0, a], [1, 1, 1], "glow");
      });
      ring(12, 6, (x, z, a, i) => {
        pb.aim(crystal(0.6, 3 + (i % 3), 5, 0.3), theme.light, [x, 4 + (i % 4), z], [rr() - 0.5, 1, rr() - 0.5], 1, "glow");
      });
    } else {
      // Arena surgawi: pilar putih-emas & tepi emas
      ring(10, -0.6, (x, z) => {
        pb.add(cyl(0.85, 1.1, 10, 10), 0xf0ead8, [x, 4.6, z]);
        pb.add(box(2.4, 0.6, 2.4), theme.trim, [x, 0.3, z]);
        pb.add(box(2.2, 0.6, 2.2), theme.trim, [x, 9.6, z]);
        pb.add(tor(1.25, 0.09, TAU, 18), theme.trim, [x, 10.4, z], [PI / 2, 0, 0]);
        pb.aim(crystal(0.35, 1.3, 4, 0.2), theme.light, [x, 10.5, z], [0, 1, 0], 1, "glow");
      });
      ring(48, 0, (x, z, a) => { pb.add(box(1.9, 0.3, 0.45), theme.trim, [x, 0.12, z], [0, -a + PI / 2, 0]); });
    }

    pb.build(root);
    return root;
  });
}