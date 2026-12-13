// REGION BARU — ARENA NUSANTARA (Lantai 21-30) & JEPANG (Lantai 31-40), gaya Low-Poly Anime Cel-Shaded HD.
// - Nusantara "temple" (21-29): pelataran candi bundar batu andesit di tengah hutan tropis — gapura candi bentar,
//   arca dwarapala, obor bambu, pohon kelapa & beringin, gunung berapi biru di kejauhan, kunang-kunang senja.
// - Nusantara "palace" (30, Gajah Mada): Pendopo Agung Majapahit — lantai bata merah bermotif Surya Majapahit,
//   kolam teratai, pendopo bertiang, gapura Bajang Ratu, taman & obor; (6 pilar batu tempat berlindung dirender regionFx).
// - Jepang "coast" (31-39): hutan sakura di pesisir pantai — jalan batu, torii merah, lentera batu, pantai & laut,
//   Gunung Fuji bersalju di kejauhan, kelopak sakura berguguran.
// - Jepang "castle" (40, Oda Nobunaga): Kastil Azuchi di bawah bulan darah — pelataran batu bundar, tenshu bertingkat,
//   torii, lentera merah, pohon sakura, bara api melayang.
import * as THREE from "three";
import { box, cone, cyl, glowSprite, mats, sph, tor, type V3 } from "./builders";

const PI = Math.PI, TAU = PI * 2;
const Z: V3 = [0, 0, 0];
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
function put(list: THREE.BufferGeometry[], geo: THREE.BufferGeometry, color: number, p: V3, r: V3 = Z, s: V3 | number = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  geo.dispose();
  if (typeof s === "number") _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
  g.applyMatrix4(_m.compose(_v.set(p[0], p[1], p[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s));
  _c.set(color);
  const n = g.getAttribute("position").count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "color") g.deleteAttribute(k);
  list.push(g);
}
function merge(list: THREE.BufferGeometry[]) {
  let n = 0; for (const g of list) n += g.getAttribute("position").count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
  let o = 0;
  for (const g of list) {
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    P.set(g.getAttribute("position").array as Float32Array, o * 3); N.set(g.getAttribute("normal").array as Float32Array, o * 3); C.set(g.getAttribute("color").array as Float32Array, o * 3);
    o += g.getAttribute("position").count; g.dispose();
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.BufferAttribute(P, 3)); m.setAttribute("normal", new THREE.BufferAttribute(N, 3)); m.setAttribute("color", new THREE.BufferAttribute(C, 3));
  m.computeBoundingSphere();
  return m;
}
function flameTexture() {
  const c = document.createElement("canvas"); c.width = 64; c.height = 128;
  const x = c.getContext("2d")!, g = x.createRadialGradient(32, 90, 2, 32, 80, 50);
  g.addColorStop(0, "rgba(255,250,220,1)"); g.addColorStop(0.4, "rgba(255,150,40,0.85)"); g.addColorStop(1, "rgba(255,60,0,0)");
  x.fillStyle = g; x.beginPath(); x.moveTo(32, 4); x.bezierCurveTo(60, 60, 58, 120, 32, 124); x.bezierCurveTo(6, 120, 4, 60, 32, 4); x.fill();
  return new THREE.CanvasTexture(c);
}
function dotTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 32;
  const x = c.getContext("2d")!, g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}
function petalTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 32;
  const x = c.getContext("2d")!; x.fillStyle = "#ffc4d8";
  x.beginPath(); x.moveTo(16, 2); x.bezierCurveTo(30, 10, 26, 26, 16, 30); x.bezierCurveTo(6, 26, 2, 10, 16, 2); x.fill();
  return new THREE.CanvasTexture(c);
}

// ------------------------------------------------------------------ lantai bertekstur (canvas 2048)
function floorTexture(kind: "temple" | "palace" | "coast" | "castle") {
  const S = 2048, C = S / 2, r = rng(kind.length * 977 + 13);
  const cv = document.createElement("canvas"); cv.width = cv.height = S;
  const c = cv.getContext("2d")!;
  const base = kind === "palace" ? "#8a3a24" : kind === "temple" ? "#5e5a52" : kind === "coast" ? "#8a8478" : "#4a4648";
  c.fillStyle = base; c.fillRect(0, 0, S, S);
  if (kind === "palace") {
    // bata merah Majapahit tersusun konsentris + nat krem
    for (let k = 2; k < 22; k++) {
      const r0 = (k / 22) * C, n = Math.round(10 + k * 7);
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * TAU + (k % 2) * (PI / n), a1 = a0 + TAU / n - 0.006;
        const t = 0.82 + r() * 0.3;
        c.fillStyle = `rgb(${Math.round(176 * t)},${Math.round(82 * t)},${Math.round(52 * t)})`;
        c.beginPath(); c.arc(C, C, r0 + C / 22 - 3, a0, a1); c.arc(C, C, r0 + 2, a1, a0, true); c.closePath(); c.fill();
      }
    }
    // motif Surya Majapahit emas di tengah
    c.strokeStyle = "#e8c060"; c.fillStyle = "#e8c060"; c.lineWidth = 14;
    c.beginPath(); c.arc(C, C, C * 0.36, 0, TAU); c.stroke(); c.lineWidth = 6; c.beginPath(); c.arc(C, C, C * 0.3, 0, TAU); c.stroke();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; c.beginPath(); c.moveTo(C + Math.cos(a - 0.06) * C * 0.12, C + Math.sin(a - 0.06) * C * 0.12); c.lineTo(C + Math.cos(a) * C * 0.29, C + Math.sin(a) * C * 0.29); c.lineTo(C + Math.cos(a + 0.06) * C * 0.12, C + Math.sin(a + 0.06) * C * 0.12); c.fill(); }
    c.beginPath(); c.arc(C, C, C * 0.1, 0, TAU); c.fill();
    c.lineWidth = 10; c.beginPath(); c.arc(C, C, C * 0.97, 0, TAU); c.stroke();
  } else if (kind === "temple" || kind === "castle") {
    // lempeng batu andesit/granit konsentris, lumut (candi) atau garis kerikil (kastil)
    for (let k = 1; k < 16; k++) {
      const r0 = (k / 16) * C, n = Math.round(8 + k * 6);
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * TAU + (k % 2) * (PI / n), a1 = a0 + TAU / n - 0.012, t = 0.78 + r() * 0.34;
        c.fillStyle = kind === "temple" ? `rgb(${Math.round(120 * t)},${Math.round(118 * t)},${Math.round(106 * t)})` : `rgb(${Math.round(104 * t)},${Math.round(100 * t)},${Math.round(104 * t)})`;
        c.beginPath(); c.arc(C, C, r0 + C / 16 - 5, a0, a1); c.arc(C, C, r0 + 4, a1, a0, true); c.closePath(); c.fill();
      }
    }
    if (kind === "temple") {
      for (let i = 0; i < 260; i++) { const a = r() * TAU, d = r() * C; c.fillStyle = `rgba(${70 + r() * 30},${110 + r() * 40},${50 + r() * 20},${0.25 + r() * 0.3})`; c.beginPath(); c.arc(C + Math.cos(a) * d, C + Math.sin(a) * d, 6 + r() * 26, 0, TAU); c.fill(); }
      // lingkar relief candi + teratai di tengah
      c.strokeStyle = "#a89c80"; c.lineWidth = 12; c.beginPath(); c.arc(C, C, C * 0.28, 0, TAU); c.stroke();
      c.fillStyle = "#9a8e72"; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; c.beginPath(); c.ellipse(C + Math.cos(a) * C * 0.15, C + Math.sin(a) * C * 0.15, C * 0.11, C * 0.045, a, 0, TAU); c.fill(); }
    } else {
      c.strokeStyle = "#8a1a1a"; c.lineWidth = 10; c.beginPath(); c.arc(C, C, C * 0.95, 0, TAU); c.stroke();
      // lambang mon Oda (kiri-kanan lima kelopak) di tengah
      c.fillStyle = "#c8a040"; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - PI / 2; c.beginPath(); c.arc(C + Math.cos(a) * C * 0.11, C + Math.sin(a) * C * 0.11, C * 0.08, 0, TAU); c.fill(); }
      c.fillStyle = "#4a4648"; c.beginPath(); c.arc(C, C, C * 0.06, 0, TAU); c.fill();
    }
  } else {
    // coast: pasir pantai dengan jalan batu bulat & kelopak sakura
    c.fillStyle = "#cdbb94"; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${180 + r() * 50},${160 + r() * 40},${120 + r() * 40},0.35)`; c.fillRect(r() * S, r() * S, 3, 3); }
    for (let k = 0; k < 520; k++) { const a = r() * TAU, d = Math.sqrt(r()) * C * 0.92, t = 0.8 + r() * 0.3; c.fillStyle = `rgb(${Math.round(150 * t)},${Math.round(146 * t)},${Math.round(136 * t)})`; c.beginPath(); c.ellipse(C + Math.cos(a) * d, C + Math.sin(a) * d, 18 + r() * 22, 14 + r() * 16, r() * PI, 0, TAU); c.fill(); }
    for (let i = 0; i < 700; i++) { c.fillStyle = r() < 0.7 ? "#ffb8cc" : "#ffffff"; c.beginPath(); c.ellipse(r() * S, r() * S, 5, 3, r() * PI, 0, TAU); c.fill(); }
    c.strokeStyle = "#a01c1c"; c.lineWidth = 8; c.beginPath(); c.arc(C, C, C * 0.96, 0, TAU); c.stroke();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ------------------------------------------------------------------ properti
function palm(L: THREE.BufferGeometry[], x: number, y: number, z: number, h: number, r: () => number) {
  const lean = (r() - 0.5) * 0.4, la = r() * TAU;
  for (let i = 0; i < 6; i++) put(L, cyl(0.28 - i * 0.025, 0.3 - i * 0.025, h / 6, 7), 0x7a5a3a, [x + Math.sin(la) * lean * i * h / 6, y + (i + 0.5) * h / 6, z + Math.cos(la) * lean * i * h / 6]);
  const tx = x + Math.sin(la) * lean * h, tz = z + Math.cos(la) * lean * h;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; put(L, box(0.6, 0.06, 3.8), i % 2 ? 0x2e7a34 : 0x3a8a3a, [tx + Math.sin(a) * 1.6, y + h - 0.5, tz + Math.cos(a) * 1.6], [0.5, a, 0]); }
  put(L, sph(0.4, 8, 6), 0x5a4020, [tx, y + h - 0.2, tz]);
}
function banyan(L: THREE.BufferGeometry[], x: number, y: number, z: number, s: number, r: () => number) {
  put(L, cyl(0.9 * s, 1.4 * s, 6 * s, 9), 0x5a4430, [x, y + 3 * s, z]);
  for (let i = 0; i < 6; i++) { const a = r() * TAU; put(L, cyl(0.08 * s, 0.1 * s, 6 * s, 4), 0x6a5038, [x + Math.cos(a) * 3 * s, y + 3 * s, z + Math.sin(a) * 3 * s]); }
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; put(L, sph(3 * s, 8, 6), i % 2 ? 0x2a5a2a : 0x346a30, [x + Math.cos(a) * 3 * s, y + 7 * s + r() * 1.5 * s, z + Math.sin(a) * 3 * s], Z, [1, 0.7, 1]); }
  put(L, sph(3.5 * s, 8, 6), 0x2e6230, [x, y + 8.5 * s, z], Z, [1, 0.7, 1]);
}
function candiBentar(L: THREE.BufferGeometry[], x: number, z: number, ry: number, s: number, brick: boolean) {
  const colA = brick ? 0xa04a2c : 0x6e6a60, colB = brick ? 0x8a3a22 : 0x5a564e;
  for (const side of [-1, 1]) {
    const ox = Math.cos(ry) * side * 2.4 * s, oz = -Math.sin(ry) * side * 2.4 * s;
    for (let k = 0; k < 7; k++) {
      const w = (3 - k * 0.32) * s, h = (k < 2 ? 2 : 1.1) * s, y = k < 2 ? k * 2 * s : (4 + (k - 2) * 1.1) * s;
      put(L, box(w, h, w * 0.8), k % 2 ? colA : colB, [x + ox * (1 + k * 0.02), y + h / 2, z + oz * (1 + k * 0.02)], [0, ry, 0]);
    }
    put(L, cone(0.3 * s, 1.2 * s, 6), colA, [x + ox, 10 * s, z + oz]);
  }
}
function torch(L: THREE.BufferGeometry[], spots: [number, number, number, number][], x: number, y: number, z: number, s = 1) {
  put(L, cyl(0.08 * s, 0.1 * s, 2.6 * s, 6), 0x8a6a3a, [x, y + 1.3 * s, z]);
  put(L, cyl(0.22 * s, 0.14 * s, 0.35 * s, 8), 0x5a3a20, [x, y + 2.7 * s, z]);
  spots.push([x, y + 2.9 * s, z, s]);
}
function arca(L: THREE.BufferGeometry[], x: number, z: number, ry: number, s: number) {
  put(L, box(1.6 * s, 0.6 * s, 1.6 * s), 0x5a564e, [x, 0.3 * s, z], [0, ry, 0]);
  put(L, sph(0.9 * s, 10, 8), 0x6e6a60, [x, 1.6 * s, z], Z, [1, 1.3, 0.9]);
  put(L, sph(0.5 * s, 10, 8), 0x6e6a60, [x, 2.9 * s, z]);
  put(L, cyl(0.12 * s, 0.12 * s, 1.6 * s, 6), 0x5a564e, [x + Math.cos(ry) * 0.8 * s, 1.6 * s, z - Math.sin(ry) * 0.8 * s]);
  put(L, sph(0.35 * s, 8, 6), 0x5a564e, [x + Math.cos(ry) * 0.8 * s, 2.5 * s, z - Math.sin(ry) * 0.8 * s]);
}
function pendopo(L: THREE.BufferGeometry[], x: number, z: number, ry: number, s: number) {
  put(L, box(8 * s, 0.8 * s, 6 * s), 0x8a3a22, [x, 0.4 * s, z], [0, ry, 0]);
  for (const ix of [-1, 1]) for (const iz of [-1, 1]) {
    const lx = ix * 3.4 * s, lz = iz * 2.4 * s;
    put(L, cyl(0.2 * s, 0.22 * s, 4 * s, 8), 0x6a3a1e, [x + Math.cos(ry) * lx + Math.sin(ry) * lz, 2.8 * s, z - Math.sin(ry) * lx + Math.cos(ry) * lz]);
  }
  put(L, cone(6.4 * s, 2.6 * s, 4), 0x4a2a1a, [x, 6.1 * s, z], [0, ry + PI / 4, 0], [1, 1, 0.78]);
  put(L, cone(3.6 * s, 2.2 * s, 4), 0x5a3420, [x, 7.8 * s, z], [0, ry + PI / 4, 0], [1, 1, 0.78]);
  put(L, sph(0.3 * s, 8, 6), 0xe0b040, [x, 9 * s, z]);
}
function sakura(L: THREE.BufferGeometry[], x: number, y: number, z: number, s: number, r: () => number) {
  put(L, cyl(0.35 * s, 0.55 * s, 3.4 * s, 7), 0x4a3028, [x, y + 1.7 * s, z], [r() * 0.2 - 0.1, 0, r() * 0.2 - 0.1]);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + r(); put(L, cyl(0.12 * s, 0.2 * s, 2.4 * s, 5), 0x4a3028, [x + Math.cos(a) * 0.9 * s, y + 3.8 * s, z + Math.sin(a) * 0.9 * s], [Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7]); }
  for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r() * 2.6 * s; put(L, sph((1.6 + r() * 0.9) * s, 8, 6), r() < 0.5 ? 0xffb8d0 : r() < 0.5 ? 0xffa0c0 : 0xffd6e4, [x + Math.cos(a) * d, y + (4.8 + r() * 1.6) * s, z + Math.sin(a) * d], Z, [1, 0.75, 1]); }
}
function torii(L: THREE.BufferGeometry[], x: number, z: number, ry: number, s: number) {
  for (const side of [-1, 1]) put(L, cyl(0.3 * s, 0.35 * s, 6 * s, 10), 0xc0281e, [x + Math.cos(ry) * side * 2.6 * s, 3 * s, z - Math.sin(ry) * side * 2.6 * s]);
  put(L, box(7.6 * s, 0.45 * s, 0.6 * s), 0x1a1a1a, [x, 6.2 * s, z], [0, ry, 0]);
  put(L, box(7 * s, 0.4 * s, 0.5 * s), 0xc0281e, [x, 5.8 * s, z], [0, ry, 0]);
  put(L, box(6.2 * s, 0.32 * s, 0.4 * s), 0xc0281e, [x, 4.8 * s, z], [0, ry, 0]);
}
function toro(L: THREE.BufferGeometry[], G: THREE.BufferGeometry[], x: number, z: number, s: number, glowCol: number) {
  put(L, cyl(0.5 * s, 0.6 * s, 0.25 * s, 6), 0x8a867c, [x, 0.12 * s, z]);
  put(L, cyl(0.18 * s, 0.22 * s, 1.2 * s, 6), 0x8a867c, [x, 0.85 * s, z]);
  put(L, box(0.7 * s, 0.6 * s, 0.7 * s), 0x8a867c, [x, 1.75 * s, z]);
  put(G, box(0.5 * s, 0.42 * s, 0.72 * s), glowCol, [x, 1.75 * s, z]);
  put(L, cone(0.75 * s, 0.6 * s, 6), 0x6e6a62, [x, 2.35 * s, z]);
}
function pagoda(L: THREE.BufferGeometry[], x: number, y: number, z: number, s: number, ry: number) {
  // tenshu kastil bertingkat (dinding putih, atap hitam berujung emas, dasar batu)
  put(L, cyl(6 * s, 8 * s, 6 * s, 4), 0x6a6460, [x, y + 3 * s, z], [0, ry + PI / 4, 0]);
  for (let k = 0; k < 5; k++) {
    const w = (8 - k * 1.3) * s, yy = y + (6 + k * 4.2) * s;
    put(L, box(w, 3 * s, w * 0.85), 0xf0ece0, [x, yy + 1.5 * s, z], [0, ry, 0]);
    put(L, cone(w * 0.95, 1.6 * s, 4), 0x1e1c22, [x, yy + 3.6 * s, z], [0, ry + PI / 4, 0], [1, 1, 0.85]);
    for (const s2 of [-1, 1]) put(L, cone(0.25 * s, 0.6 * s, 4), 0xd8a840, [x + Math.cos(ry) * s2 * w * 0.66, yy + 3.2 * s, z - Math.sin(ry) * s2 * w * 0.66]);
  }
  put(L, sph(0.6 * s, 8, 6), 0xd8a840, [x, y + 28.5 * s, z]);
}
function fuji(L: THREE.BufferGeometry[], x: number, z: number, s: number) {
  put(L, cone(90 * s, 60 * s, 24), 0x5a6a8a, [x, 24 * s, z]);
  put(L, cone(36 * s, 24 * s, 24), 0xf4f6ff, [x, 42.5 * s, z]);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; put(L, cone(6 * s, 16 * s, 3), 0xf0f2fc, [x + Math.cos(a) * 30 * s, 33 * s, z + Math.sin(a) * 30 * s], [Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55]); }
}

export interface RegionScene { group: THREE.Group; update: (t: number, dt: number) => void }

/** Arena region baru. `radius` = jari-jari lantai bermain (sudah termasuk skala World Boss bila perlu). */
export function createRegionArena(radius: number, kind: "temple" | "palace" | "coast" | "castle"): RegionScene {
  const R = radius, jp = kind === "coast" || kind === "castle", wb = kind === "palace" || kind === "castle";
  const group = new THREE.Group(); group.name = `region-${kind}`;
  const r = rng(kind.length * 31 + (wb ? 7 : 3));
  const m = mats();
  const toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: m.grad, side: THREE.DoubleSide });
  const L: THREE.BufferGeometry[] = [], G: THREE.BufferGeometry[] = [];
  const anim: ((t: number, dt: number) => void)[] = [];
  const spots: [number, number, number, number][] = [];

  // ---------- lantai arena + bibir batu/bata
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 1.2, 128), new THREE.MeshLambertMaterial({ map: floorTexture(kind) }));
  floor.rotation.x = -PI / 2; floor.position.y = 0.003; group.add(floor);
  const rim = kind === "palace" ? 0x9a4628 : kind === "castle" ? 0x5a5658 : kind === "coast" ? 0x8a867c : 0x6a665c;
  put(L, new THREE.LatheGeometry([new THREE.Vector2(R + 1.15, 0), new THREE.Vector2(R + 1.2, 0.35), new THREE.Vector2(R + 1.9, 0.4), new THREE.Vector2(R + 2.8, 0.3), new THREE.Vector2(R + 2.9, -0.8)], 128), rim, Z);
  // tangga 4 penjuru
  for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + PI / 4, ca = Math.cos(a), sa = Math.sin(a); for (let s = 0; s < 3; s++) put(L, box(6, 0.3, 1), rim, [ca * (R + 3.4 + s), 0.15 - s * 0.3, sa * (R + 3.4 + s)], [0, -a + PI / 2, 0]); }

  // ---------- tanah luar (hutan tropis / taman Majapahit / pantai / pelataran kastil)
  const groundCol = kind === "coast" ? [0.82, 0.74, 0.56] : kind === "castle" ? [0.24, 0.26, 0.22] : kind === "palace" ? [0.3, 0.46, 0.22] : [0.22, 0.42, 0.2];
  const groundH = (x: number, z: number, d: number) => {
    const u = Math.max(0, d - R - 8) / 50;
    if (kind === "coast" && x > R + 20) return -0.6 - Math.min(3, (x - R - 20) * 0.05);   // pantai menurun ke laut (timur)
    return -0.6 + Math.min(1, u) * (Math.sin(x * 0.06 + Math.sin(z * 0.04) * 2) * 2.5 + Math.sin(z * 0.05 + x * 0.03) * 2 + 2.5) + Math.max(0, d - R - 120) * 0.15;
  };
  {
    const outer = R + 280, seg = 160, rings = 34, pos: number[] = [], col: number[] = [];
    const P = (a: number, j: number) => { const d = R + 2.8 + (outer - R - 2.8) * Math.pow(j / rings, 1.6); const x = Math.cos(a) * d, z = Math.sin(a) * d; return [x, groundH(x, z, d), z] as const; };
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
      for (const v of [P(a0, j), P(a1, j), P(a1, j + 1), P(a0, j), P(a1, j + 1), P(a0, j + 1)]) {
        pos.push(v[0], v[1], v[2]);
        const t = 0.85 + Math.sin(v[0] * 0.3 + v[2] * 0.2) * 0.06 + Math.sin(v[0] * 1.1 + v[2] * 0.7) * 0.04;
        const sand = kind === "coast" && v[0] > R + 12 ? 1 : 0;
        col.push((sand ? 0.86 : groundCol[0]!) * t, (sand ? 0.78 : groundCol[1]!) * t, (sand ? 0.6 : groundCol[2]!) * t);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    group.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
  }
  const onG = (a: number, d: number) => { const x = Math.cos(a) * d, z = Math.sin(a) * d; return [x, groundH(x, z, d), z] as const; };

  if (!jp) {
    // ═════════ NUSANTARA ═════════
    const brick = kind === "palace";
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + PI / 4; candiBentar(L, Math.cos(a) * (R + 8), Math.sin(a) * (R + 8), -a + PI / 2, brick ? 1.3 : 1.1, brick); }
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + PI / 8; torch(L, spots, Math.cos(a) * (R + 2.2), 0.4, Math.sin(a) * (R + 2.2), 1); }
    if (!brick) {
      for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + PI / 4; for (const s of [-1, 1]) arca(L, Math.cos(a) * (R + 5) - Math.sin(a) * s * 4.5, Math.sin(a) * (R + 5) + Math.cos(a) * s * 4.5, -a - PI / 2, 1); }
      // candi utama (prambanan-style) di utara
      { const cx = 0, cz = -(R + 34); for (let k = 0; k < 9; k++) { const w = 18 - k * 1.8; put(L, box(w, 3, w), k % 2 ? 0x6e6a60 : 0x5e5a52, [cx, k * 3 + 1.5, cz]); } put(L, cone(2.5, 8, 8), 0x6e6a60, [cx, 31, cz]);
        for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const w = 9 - k * 1.2; put(L, box(w, 2, w), k % 2 ? 0x6e6a60 : 0x5e5a52, [cx + s * 22, k * 2 + 1, cz + 6]); } }
    } else {
      // Pendopo Agung + kolam teratai + gapura Bajang Ratu
      for (let k = 0; k < 3; k++) { const a = -PI / 2 + (k - 1) * 0.7; pendopo(L, Math.cos(a) * (R + 24), Math.sin(a) * (R + 24), -a + PI / 2, 1.4); }
      for (const s of [-1, 1]) {
        const px = s * (R + 20), pz = 10;
        const pool = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.MeshLambertMaterial({ color: 0x2a6a8a, emissive: 0x0a2a3a, transparent: true, opacity: 0.92 }));
        pool.rotation.x = -PI / 2; pool.position.set(px, 0.05, pz); group.add(pool);
        put(L, new THREE.TorusGeometry(9.2, 0.45, 6, 48), 0x9a4628, [px, 0.1, pz], [PI / 2, 0, 0]);
        for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r() * 7; put(L, cyl(0.7, 0.7, 0.05, 10), 0x3a8a3a, [px + Math.cos(a) * d, 0.1, pz + Math.sin(a) * d]); if (i % 3 === 0) put(G, sph(0.25, 8, 6), 0xffa8c8, [px + Math.cos(a) * d, 0.3, pz + Math.sin(a) * d]); }
      }
      { const cz = R + 34; for (let k = 0; k < 8; k++) { const w = 12 - k * 1.2; put(L, box(w, 2.5, 5), k % 2 ? 0xa04a2c : 0x8a3a22, [0, k * 2.5 + 1.25, cz]); } put(L, box(4, 6, 5.2), 0x2a1a10, [0, 3, cz]); put(L, cone(1.2, 4, 6), 0xa04a2c, [0, 22, cz]); }
      put(G, tor(R + 1.55, 0.08, TAU, 128), 0xe8c060, [0, 0.42, 0], [PI / 2, 0, 0]);
    }
    // hutan tropis: kelapa + beringin + semak, gunung berapi biru di kejauhan
    for (let i = 0; i < (brick ? 36 : 60); i++) { const a = r() * TAU, d = R + (brick ? 42 : 16) + r() * 60, [x, y, z] = onG(a, d); if (r() < 0.6) palm(L, x, y, z, 7 + r() * 5, r); else banyan(L, x, y, z, 0.7 + r() * 0.5, r); }
    for (let i = 0; i < 50; i++) { const a = r() * TAU, d = R + 6 + r() * 30, [x, y, z] = onG(a, d); put(L, sph(1 + r() * 1.2, 7, 5), r() < 0.5 ? 0x2e6a2e : 0x3e7a36, [x, y + 0.5, z], Z, [1, 0.6, 1]); }
    for (let i = 0; i < 9; i++) { const a = -PI / 2 + (i - 4) * 0.55 + r() * 0.2, d = R + 220 + r() * 40, [x, y, z] = onG(a, d); const h = 50 + r() * 50; put(L, cone(45 + r() * 25, h, 8), i % 2 ? 0x4a5a7a : 0x56688a, [x, y + h / 2 - 4, z]); }
  } else {
    // ═════════ JEPANG ═════════
    const castle = kind === "castle";
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + PI / 4; torii(L, Math.cos(a) * (R + 8), Math.sin(a) * (R + 8), -a + PI / 2, castle ? 1.25 : 1); }
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; toro(L, G, Math.cos(a) * (R + 2.4), Math.sin(a) * (R + 2.4), 1, castle ? 0xff4a2a : 0xffd890); }
    for (let i = 0; i < (castle ? 22 : 50); i++) { const a = r() * TAU, d = R + 12 + r() * (castle ? 30 : 55), [x, y, z] = onG(a, d); if (!castle && Math.cos(a) * d > R + 16) continue; sakura(L, x, y, z, 0.9 + r() * 0.6, r); }
    if (castle) {
      pagoda(L, 0, 0, -(R + 40), 1.4, 0);
      // tembok batu kastil (ishigaki) melingkar + gerbang
      for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; if (Math.abs(Math.sin(a)) < 0.12 && Math.cos(a) > 0) continue; put(L, box(5.2, 4.5, 2.2), i % 2 ? 0x5a5658 : 0x4e4a4c, [Math.cos(a) * (R + 22), 2.2, Math.sin(a) * (R + 22)], [0, -a + PI / 2, 0]); put(L, box(5.4, 0.6, 2.6), 0x1e1c22, [Math.cos(a) * (R + 22), 4.8, Math.sin(a) * (R + 22)], [0, -a + PI / 2, 0]); }
      // bulan darah
      const moon = new THREE.Mesh(new THREE.CircleGeometry(38, 48), new THREE.MeshBasicMaterial({ color: 0xff3a2a, fog: false }));
      moon.position.set(-60, 170, -380); moon.lookAt(0, 0, 0); group.add(moon);
      const halo = glowSprite(0xff2a1a, 170, 0.45); halo.position.copy(moon.position); (halo.material as THREE.SpriteMaterial).fog = false; group.add(halo);
      for (let i = 0; i < 10; i++) { const a = -PI / 2 + (i - 5) * 0.5, d = R + 200 + r() * 50, [x, y, z] = onG(a, d); const h = 40 + r() * 40; put(L, cone(40 + r() * 20, h, 7), 0x1e1a24, [x, y + h / 2 - 4, z]); }
    } else {
      // pantai & laut di timur, Gunung Fuji di utara
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900, 1, 1), new THREE.MeshLambertMaterial({ color: 0x3a7ab8, emissive: 0x0a2440, transparent: true, opacity: 0.95 }));
      sea.rotation.x = -PI / 2; sea.position.set(R + 470, -1.6, 0); group.add(sea);
      const foam = new THREE.Mesh(new THREE.PlaneGeometry(4, 600), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }));
      foam.rotation.x = -PI / 2; foam.position.set(R + 26, -1.2, 0); group.add(foam);
      anim.push((t) => { foam.position.x = R + 26 + Math.sin(t * 0.6) * 2.5; (foam.material as THREE.MeshBasicMaterial).opacity = 0.35 + Math.sin(t * 0.6 + 1) * 0.2; });
      fuji(L, -60, -(R + 300), 1.4);
      for (let i = 0; i < 8; i++) { const a = PI + (i - 4) * 0.35, d = R + 180 + r() * 40, [x, y, z] = onG(a, d); const h = 22 + r() * 20; put(L, cone(30 + r() * 15, h, 7), 0x4a6a5a, [x, y + h / 2 - 3, z]); }
      // batu karang di pantai
      for (let i = 0; i < 10; i++) { const z = (r() - 0.5) * 120, x = R + 28 + r() * 16; put(L, new THREE.DodecahedronGeometry(1.5 + r() * 2, 0), 0x6a6460, [x, -1, z], [r(), r(), r()]); }
    }
  }

  // ---------- api obor / lentera (sprite)
  const flame = flameTexture();
  spots.forEach(([x, y, z, s], i) => {
    const mat = new THREE.SpriteMaterial({ map: flame, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const sp = new THREE.Sprite(mat); sp.position.set(x, y + 0.5 * s, z); sp.scale.set(0.9 * s, 1.6 * s, 1); group.add(sp);
    const gl = glowSprite(0xff9a40, 4 * s, 0.5); gl.position.set(x, y + 0.4 * s, z); group.add(gl);
    anim.push((t) => { const f = 1 + Math.sin(t * 11 + i * 1.7) * 0.09 + Math.sin(t * 23 + i) * 0.05; sp.scale.set(0.9 * s * (2 - f), 1.6 * s * f, 1); gl.material.opacity = 0.42 + Math.sin(t * 9 + i) * 0.1; });
  });

  // ---------- partikel: kunang-kunang (Nusantara) / kelopak sakura (pesisir) / bara api (kastil)
  {
    const N = jp ? (kind === "coast" ? 360 : 240) : 220, pos = new Float32Array(N * 3), sp = new Float32Array(N);
    for (let i = 0; i < N; i++) { const a = r() * TAU, d = r() * (R + 26); pos[i * 3] = Math.cos(a) * d; pos[i * 3 + 1] = r() * 10; pos[i * 3 + 2] = Math.sin(a) * d; sp[i] = 0.5 + r(); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const petals = kind === "coast";
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: petals ? petalTexture() : dotTexture(), size: petals ? 0.45 : 0.3, color: petals ? 0xffffff : kind === "castle" ? 0xff7a30 : 0xd8ff7a, transparent: true, opacity: 0.85, depthWrite: false, blending: petals ? THREE.NormalBlending : THREE.AdditiveBlending }));
    pts.frustumCulled = false; group.add(pts);
    anim.push((t, dt) => {
      const p = g.getAttribute("position") as THREE.BufferAttribute, arr = p.array as Float32Array;
      for (let i = 0; i < N; i++) {
        if (petals) { arr[i * 3] = arr[i * 3]! + 1.2 * sp[i]! * dt; arr[i * 3 + 1] = arr[i * 3 + 1]! - 0.8 * sp[i]! * dt; arr[i * 3 + 2] = arr[i * 3 + 2]! + Math.sin(t * 2 + i) * 0.6 * dt; }
        else if (kind === "castle") { arr[i * 3 + 1] = arr[i * 3 + 1]! + 0.9 * sp[i]! * dt; arr[i * 3] = arr[i * 3]! + Math.sin(t + i) * 0.4 * dt; }
        else { arr[i * 3] = arr[i * 3]! + Math.sin(t * 0.8 + i) * 0.5 * dt; arr[i * 3 + 1] = arr[i * 3 + 1]! + Math.cos(t * 0.6 + i * 1.3) * 0.3 * dt; }
        const y = arr[i * 3 + 1]!;
        if (y < 0 || y > 12 || Math.abs(arr[i * 3]!) > R + 30) { const a = Math.random() * TAU, d = Math.random() * (R + 26); arr[i * 3] = Math.cos(a) * d - (petals ? 12 : 0); arr[i * 3 + 1] = petals ? 9 + Math.random() * 3 : Math.random() * 3; arr[i * 3 + 2] = Math.sin(a) * d; }
      }
      p.needsUpdate = true;
    });
  }

  if (L.length) group.add(new THREE.Mesh(merge(L), toon));
  if (G.length) group.add(new THREE.Mesh(merge(G), new THREE.MeshBasicMaterial({ vertexColors: true })));
  return { group, update(t, dt) { for (const f of anim) f(t, dt); } };
}

/** Senja tropis keemasan (Lantai 21-29). */
export const NUSA_THEME = {
  skyBot: 0xffc88a, skyMid: 0xe8946a, skyTop: 0x3a4a8a, cloud: 0xffd8b0, sun: 0xffd890, fog: 0x8a8a6a,
  hemiSky: 0xffe0b8, hemiGnd: 0x4a5a30, hemiInt: 1.3, dlCol: 0xffd0a0, dlInt: 1.9,
  floor: 0xffffff, stone: 0x6e6a60, ruin: 0x8a8070, rune1: 0xe8c060, rune2: 0xfff0c0, cry: 0xe8c060, cryEm: 0x6a4a10,
  mote1: 0xd8ff7a, mote2: 0xfff0b0, fall: 0, stars: 0.15, eclipse: 0, voidHole: 0, grass: false,
} as const;
/** Pendopo Majapahit — sore keemasan megah (Lantai 30). */
export const MAJAPAHIT_THEME = {
  skyBot: 0xffb070, skyMid: 0xd86a4a, skyTop: 0x2a2a6a, cloud: 0xffc8a0, sun: 0xffe0a0, fog: 0x9a6a5a,
  hemiSky: 0xffd8b0, hemiGnd: 0x5a3a2a, hemiInt: 1.35, dlCol: 0xffd0a0, dlInt: 2.0,
  floor: 0xffffff, stone: 0x8a3a22, ruin: 0xa04a2c, rune1: 0xe8c060, rune2: 0xfff0c0, cry: 0xe8c060, cryEm: 0x6a4a10,
  mote1: 0xffd890, mote2: 0xfff0b0, fall: 0, stars: 0.2, eclipse: 0, voidHole: 0, grass: false,
} as const;
/** Pagi cerah pesisir sakura dengan Fuji (Lantai 31-39). */
export const SAKURA_THEME = {
  skyBot: 0xffe8e8, skyMid: 0xa8d0f0, skyTop: 0x4a7ad8, cloud: 0xffffff, sun: 0xfff6e0, fog: 0xd8e0f0,
  hemiSky: 0xf0f4ff, hemiGnd: 0x8a7a6a, hemiInt: 1.55, dlCol: 0xfff4e8, dlInt: 2.2,
  floor: 0xffffff, stone: 0x8a867c, ruin: 0xa8a090, rune1: 0xff8ab0, rune2: 0xffffff, cry: 0xffb8d0, cryEm: 0x7a3a50,
  mote1: 0xffc4d8, mote2: 0xffffff, fall: 0, stars: 0, eclipse: 0, voidHole: 0, grass: false,
} as const;
/** Kastil Azuchi di bawah bulan darah (Lantai 40). */
export const BLOODMOON_THEME = {
  skyBot: 0x6a1a1a, skyMid: 0x2a0a14, skyTop: 0x080208, cloud: 0x4a1a1e, sun: 0xff6a4a, fog: 0x2a0e12,
  hemiSky: 0xd8a0a0, hemiGnd: 0x2a1a1a, hemiInt: 1.15, dlCol: 0xffb0a0, dlInt: 1.5,
  floor: 0xffffff, stone: 0x5a5658, ruin: 0x6a6266, rune1: 0xff4a2a, rune2: 0xffd0a0, cry: 0xff5a3a, cryEm: 0x5a0a0a,
  mote1: 0xff7a30, mote2: 0xffd0a0, fall: 0, stars: 0.7, eclipse: 0, voidHole: 0, grass: false,
} as const;