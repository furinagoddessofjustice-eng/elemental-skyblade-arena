// REVISI v30 — WAJAH, KEPALA, RAMBUT & PERLENGKAPAN NPC KOTA URUK (warga, prajurit, penjaga pos, kusir, Siduri).
//  v28–v29 menyusun mata dari TUMPUKAN BOLA 3D (sklera + iris + pupil + kilau + kelopak torus) → dari sudut tertentu
//  bola sklera menembus iris (z-fighting) & wajah tampak putih/aneh. Sekarang:
//   · KEPALA HALUS satu permukaan (tengkorak + rahang menyatu mulus, hidung berupa tonjolan lembut — bukan bola),
//   · WAJAH = BIDANG TEKSTUR ANIME (gaya rukkhaFace.ts) yang diproyeksikan tepat ke permukaan kepala; semua varian
//     wajah dilukis SEKALI ke satu atlas kanvas kecil (4 × 3 sel) → satu tekstur dipakai bersama, ringan di HP,
//     dan bebas bug putih dari sudut mana pun (tidak ada lagi geometri mata yang bisa menembus).
import * as THREE from "three";
import { cone, cyl, sph, type V3 } from "./builders";
import { put } from "./oasisKit";

const PI = Math.PI,
  TAU = PI * 2;
const Z: V3 = [0, 0, 0];
type L = THREE.BufferGeometry[];
type M3 = [number, number, number];
/** elipsoid kepala: pusat (y, z) & jari-jari; slim = rahang lebih ramping (wanita) */
export interface HeadShape {
  cy: number;
  cz: number;
  rx: number;
  ry: number;
  rz: number;
  slim?: number;
}
/** z permukaan depan elipsoid tengkorak pada (x, y) */
export function faceZ(h: HeadShape, x: number, y: number) {
  const q = 1 - (x / h.rx) ** 2 - ((y - h.cy) / h.ry) ** 2;
  return h.cz + h.rz * Math.sqrt(Math.max(0.02, q));
}

const at = (h: HeadShape, x: number, dy: number, out = 0): V3 => [x, h.cy + dy, faceZ(h, x, h.cy + dy) + out];

// ---------------------------------------------------------------- PERMUKAAN KEPALA HALUS
/** jarak dari pusat ke permukaan elipsoid (pusat c, jari-jari r) sepanjang arah satuan d (dari titik asal) */
function rayE(c: V3, r: V3, d: V3) {
  let a = 0,
    b = 0,
    k = -1;
  for (let i = 0; i < 3; i++) {
    const ri = r[i]! * r[i]!;
    a += (d[i]! * d[i]!) / ri;
    b += (-2 * d[i]! * c[i]!) / ri;
    k += (c[i]! * c[i]!) / ri;
  }
  const D = b * b - 4 * a * k;
  return D < 0 ? 0 : (-b + Math.sqrt(D)) / (2 * a);
}
/** titik permukaan kepala (relatif pusat tengkorak) untuk arah satuan d: tengkorak ⊕ rahang (smooth-max) + hidung lembut */
export function headSurface(h: HeadShape, d: V3, out: M3 = [0, 0, 0]): M3 {
  const s = h.ry / 0.1365,
    sl = h.slim ?? 0;
  const a = rayE(Z, [h.rx, h.ry, h.rz], d);
  const jc: V3 = [0, -h.ry * 0.44, h.rz * 0.17],
    jr: V3 = [h.rx * (0.8 - 0.1 * sl), h.ry * (0.64 - 0.04 * sl), h.rz * 0.8];
  const b = rayE(jc, jr, d),
    k = 0.016 * s,
    m = Math.max(0, Math.min(1, 0.5 + (b - a) / (2 * k)));
  const r = a * (1 - m) + b * m + k * m * (1 - m);
  let x = d[0] * r,
    y = d[1] * r,
    z = d[2] * r;
  // pipi bawah sedikit menyempit (wajah oval, bukan bulat)
  const u = Math.max(0, Math.min(1, (-0.01 * s - y) / (0.11 * s)));
  x *= 1 - (0.1 + 0.12 * sl) * u * u;
  // hidung: tonjolan halus menyatu warna kulit (bukan bola)
  if (z > 0) {
    const nx = x / (0.017 * s),
      ny = (y + 0.014 * s) / (0.03 * s);
    z += 0.013 * s * Math.exp(-nx * nx - ny * ny * (ny < 0 ? 2.2 : 1));
    // tulang alis & dagu kecil
    const bx = x / (0.075 * s),
      by = (y - 0.066 * s) / (0.016 * s);
    z += 0.004 * s * Math.exp(-bx * bx - by * by) * (1 - sl * 0.6);
    const cx2 = x / (0.03 * s),
      cy2 = (y + 0.11 * s) / (0.02 * s);
    z += 0.005 * s * Math.exp(-cx2 * cx2 - cy2 * cy2);
  }
  out[0] = x;
  out[1] = y;
  out[2] = z;
  return out;
}
/** geometri kepala halus (berpusat di (0, cy, cz)) — tanpa sambungan bola di rahang/pipi/hidung */
export function npcHeadGeometry(h: HeadShape, seg = 30, ring = 22) {
  const g = new THREE.SphereGeometry(1, seg, ring),
    p = g.getAttribute("position") as THREE.BufferAttribute,
    o: M3 = [0, 0, 0],
    d: M3 = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    d[0] = p.getX(i);
    d[1] = p.getY(i);
    d[2] = p.getZ(i);
    headSurface(h, d, o);
    p.setXYZ(i, o[0], o[1] + h.cy, o[2] + h.cz);
  }
  g.computeVertexNormals();
  return g;
}
/** kepala lengkap warna kulit: tengkorak halus, leher, telinga pipih */
export function addSmoothHead(Lg: L, h: HeadShape, skin: number, neck = true) {
  const s = h.ry / 0.1365;
  put(Lg, npcHeadGeometry(h), skin);
  if (neck) put(Lg, cyl(0.05 * s, 0.062 * s, 0.17 * s, 14), skin, [0, h.cy - 0.15 * s, h.cz - 0.01 * s]);
  for (const sd of [-1, 1])
    put(Lg, sph(0.026 * s, 10, 8), skin, [sd * h.rx * 0.97, h.cy - 0.006 * s, h.cz - 0.01 * s], [0, sd * 0.3, 0], [0.45, 1, 0.78]);
}

// ---------------------------------------------------------------- ATLAS WAJAH ANIME (kanvas, dilukis sekali)
export const FACE_COLS = 4,
  FACE_ROWS = 3;
/** sel atlas: 0–3 pria, 4–7 wanita, 8 prajurit, 9 Siduri, 10 kusir/tetua, 11 bangsawati */
export const FACE_CELL = { male: 0, female: 4, warrior: 8, siduri: 9, elder: 10, noble: 11 } as const;
const CELL = 256;
// rentang bidang wajah (satuan kepala patokan ry = 0.1365, relatif pusat kepala)
const FX0 = -0.105,
  FX1 = 0.105,
  FY0 = -0.112,
  FY1 = 0.09;
export interface FaceSpec {
  male: boolean;
  /** iris gelap (atas) & terang (bawah) */
  iris: [string, string];
  /** lebar / tinggi mata (px sel) & kemiringan ujung luar */
  ew: number;
  eh: number;
  tilt: number;
  brow: string;
  bw: number;
  /** lengkung alis (+ melengkung, − tegas lurus) */
  arch: number;
  lips: string;
  mw: number;
  blush: number;
  /** bulu mata ekor (0..1.5) */
  flick: number;
  /** senyum (0 netral .. 1 tersenyum) */
  smile: number;
  /** kerut tegas (prajurit / tetua) */
  stern?: number;
}
export const FACE_SPECS: readonly FaceSpec[] = [
  { male: true, iris: ["#2a180c", "#8a5a30"], ew: 19, eh: 13, tilt: 0.1, brow: "#1e140c", bw: 6, arch: -0.2, lips: "#9a5a46", mw: 17, blush: 0.04, flick: 0.2, smile: 0.4 },
  { male: true, iris: ["#1c120a", "#6a4424"], ew: 20, eh: 11, tilt: 0.26, brow: "#140c08", bw: 7.5, arch: -0.45, lips: "#8a4c3c", mw: 19, blush: 0.02, flick: 0.3, smile: 0.1, stern: 0.4 },
  { male: true, iris: ["#3a2410", "#b07a3a"], ew: 18, eh: 15, tilt: 0.02, brow: "#2a1a10", bw: 5, arch: 0.1, lips: "#a8644e", mw: 16, blush: 0.06, flick: 0.1, smile: 0.7 },
  { male: true, iris: ["#24160c", "#7a6a3a"], ew: 19, eh: 12.5, tilt: 0.16, brow: "#1a120a", bw: 6.5, arch: -0.1, lips: "#94523e", mw: 18, blush: 0.03, flick: 0.2, smile: 0.25 },
  { male: false, iris: ["#3a200e", "#b07838"], ew: 20, eh: 17, tilt: 0.12, brow: "#24160e", bw: 3.6, arch: 0.55, lips: "#c05a52", mw: 13, blush: 0.2, flick: 1, smile: 0.5 },
  { male: false, iris: ["#4a2c12", "#d09a50"], ew: 21, eh: 19, tilt: 0.02, brow: "#2a1a10", bw: 3.2, arch: 0.7, lips: "#c86a62", mw: 12, blush: 0.26, flick: 0.8, smile: 0.7 },
  { male: false, iris: ["#1e120a", "#7a5030"], ew: 20, eh: 15, tilt: 0.3, brow: "#1a100a", bw: 3.8, arch: 0.35, lips: "#b04a46", mw: 13, blush: 0.16, flick: 1.4, smile: 0.3 },
  { male: false, iris: ["#2a3a18", "#7a9a48"], ew: 20.5, eh: 17.5, tilt: 0.16, brow: "#2a180e", bw: 3.4, arch: 0.6, lips: "#c46058", mw: 12.5, blush: 0.22, flick: 1.1, smile: 0.55 },
  { male: true, iris: ["#1a1008", "#5a3a1c"], ew: 19, eh: 10.5, tilt: 0.3, brow: "#120a06", bw: 8, arch: -0.6, lips: "#8a4a3a", mw: 18, blush: 0, flick: 0.3, smile: 0, stern: 1 },
  { male: false, iris: ["#5a3410", "#f0b850"], ew: 22, eh: 19.5, tilt: 0.14, brow: "#2a1810", bw: 3.2, arch: 0.6, lips: "#c85a52", mw: 12, blush: 0.28, flick: 1.5, smile: 0.6 },
  { male: true, iris: ["#2a1a0c", "#7a5a34"], ew: 18, eh: 12, tilt: 0.04, brow: "#3a2a1c", bw: 6.5, arch: 0.1, lips: "#94523e", mw: 18, blush: 0.04, flick: 0.1, smile: 0.5, stern: 0.6 },
  { male: false, iris: ["#1a1a3a", "#5a6ab0"], ew: 21, eh: 17, tilt: 0.2, brow: "#1a120c", bw: 3.2, arch: 0.65, lips: "#b8404a", mw: 12, blush: 0.2, flick: 1.3, smile: 0.4 },
];
type Ctx = CanvasRenderingContext2D;
function paintCell(x: Ctx, ox: number, oy: number, f: FaceSpec) {
  const P = (u: number, v: number): [number, number] => [
    ox + ((u - FX0) / (FX1 - FX0)) * CELL,
    oy + (1 - (v - FY0) / (FY1 - FY0)) * CELL,
  ];
  x.save();
  x.beginPath();
  x.rect(ox + 1, oy + 1, CELL - 2, CELL - 2);
  x.clip();
  // rona pipi
  if (f.blush > 0)
    for (const sd of [-1, 1]) {
      const [bx, by] = P(sd * 0.058, -0.024);
      const g = x.createRadialGradient(bx, by, 1, bx, by, 26);
      g.addColorStop(0, `rgba(235,120,110,${f.blush})`);
      g.addColorStop(1, "rgba(235,120,110,0)");
      x.fillStyle = g;
      x.beginPath();
      x.ellipse(bx, by, 28, 17, 0, 0, TAU);
      x.fill();
    }
  // MATA (karakter menghadap +Z → x positif di kanan sel)
  for (const sd of [-1, 1]) {
    const [cx, cy] = P(sd * 0.046, 0.021);
    const w = f.ew * 1.12,
      h = f.eh * 1.12,
      t = f.tilt * sd,
      top = cy - h * 0.62,
      bot = cy + h * 0.5;
    const almond = () => {
      x.beginPath();
      x.moveTo(cx - sd * w, cy + 2);
      x.bezierCurveTo(cx - sd * w * 0.7, top - 2, cx + sd * w * 0.5, top - 4 - t * 10, cx + sd * w * 1.02, cy - h * 0.25 - t * 8);
      x.bezierCurveTo(cx + sd * w * 0.88, cy + h * 0.3, cx + sd * w * 0.35, bot, cx - sd * w * 0.1, bot - 1);
      x.bezierCurveTo(cx - sd * w * 0.6, bot - 2, cx - sd * w * 0.94, cy + h * 0.3, cx - sd * w, cy + 2);
      x.closePath();
    };
    almond();
    x.fillStyle = "#f3ece4";
    x.fill();
    x.save();
    almond();
    x.clip();
    const ix = cx + sd * 1,
      iy = cy + 1.5,
      irx = w * 0.56,
      iry = h * 0.78;
    const ig = x.createLinearGradient(0, iy - iry, 0, iy + iry);
    ig.addColorStop(0, f.iris[0]);
    ig.addColorStop(0.55, f.iris[0]);
    ig.addColorStop(1, f.iris[1]);
    x.fillStyle = ig;
    x.beginPath();
    x.ellipse(ix, iy, irx, iry, 0, 0, TAU);
    x.fill();
    x.fillStyle = "#0a0605";
    x.beginPath();
    x.ellipse(ix, iy - 0.5, irx * 0.42, iry * 0.5, 0, 0, TAU);
    x.fill();
    // bayangan kelopak atas
    const sh = x.createLinearGradient(0, top, 0, top + h * 0.6);
    sh.addColorStop(0, "rgba(40,20,10,0.6)");
    sh.addColorStop(1, "rgba(40,20,10,0)");
    x.fillStyle = sh;
    x.fillRect(cx - w * 1.3, top - 4, w * 2.6, h);
    // kilau
    x.fillStyle = "rgba(255,255,255,0.95)";
    x.beginPath();
    x.ellipse(ix + sd * irx * 0.35, iy - iry * 0.42, irx * 0.3, iry * 0.26, 0, 0, TAU);
    x.fill();
    x.fillStyle = "rgba(255,255,255,0.6)";
    x.beginPath();
    x.arc(ix - sd * irx * 0.35, iy + iry * 0.45, irx * 0.14, 0, TAU);
    x.fill();
    x.restore();
    // garis bulu mata atas (tebal di luar), sayap lentik wanita
    x.fillStyle = "#140c08";
    x.beginPath();
    x.moveTo(cx - sd * w * 1.05, cy + 3);
    x.bezierCurveTo(cx - sd * w * 0.75, top - 5, cx + sd * w * 0.5, top - 8 - t * 10, cx + sd * w * 1.08, cy - h * 0.3 - t * 8);
    x.lineTo(cx + sd * w * (1.1 + f.flick * 0.22), cy - h * (0.42 + f.flick * 0.22) - t * 9);
    x.lineTo(cx + sd * w * 1.12, cy - h * 0.12 - t * 6);
    x.bezierCurveTo(cx + sd * w * 0.5, top - 1 - t * 8, cx - sd * w * 0.7, top + 2.5, cx - sd * w * 1.0, cy + 4.5);
    x.closePath();
    x.fill();
    // lipatan kelopak & bulu mata bawah tipis
    x.strokeStyle = "rgba(120,70,50,0.55)";
    x.lineWidth = 1.6;
    x.beginPath();
    x.moveTo(cx - sd * w * 0.6, top - 5);
    x.quadraticCurveTo(cx + sd * w * 0.2, top - 10 - t * 6, cx + sd * w * 0.95, top - 2 - t * 8);
    x.stroke();
    x.strokeStyle = "rgba(40,24,16,0.55)";
    x.beginPath();
    x.moveTo(cx + sd * w * 0.85, cy + h * 0.15);
    x.quadraticCurveTo(cx + sd * w * 0.3, bot + 1, cx - sd * w * 0.2, bot - 1);
    x.stroke();
    // ALIS
    const [b0x, b0y] = P(sd * 0.022, 0.053),
      [b1x, b1y] = P(sd * 0.05, 0.061 + f.arch * 0.006),
      [b2x, b2y] = P(sd * 0.084, 0.051 - (f.stern ?? 0) * 0.004);
    x.strokeStyle = f.brow;
    x.lineCap = "round";
    x.lineWidth = f.bw;
    x.beginPath();
    x.moveTo(b0x, b0y + (f.stern ?? 0) * 3);
    x.quadraticCurveTo(b1x, b1y, b2x, b2y);
    x.stroke();
    x.lineWidth = f.bw * 0.5;
    x.strokeStyle = "rgba(20,12,8,0.4)";
    x.stroke();
  }
  // hidung: bayangan lembut + lubang hidung samar
  x.strokeStyle = "rgba(110,60,40,0.45)";
  x.lineWidth = 2;
  x.lineCap = "round";
  {
    const [a0, a1] = P(0.006, -0.008),
      [b0, b1] = P(-0.004, -0.034);
    x.beginPath();
    x.moveTo(a0, a1);
    x.quadraticCurveTo(a0 + 1, (a1 + b1) / 2, b0, b1);
    x.stroke();
    x.fillStyle = "rgba(80,40,28,0.45)";
    for (const sd of [-1, 1]) {
      const [nx, ny] = P(sd * 0.009, -0.038);
      x.beginPath();
      x.ellipse(nx, ny, 2.2, 1.3, 0, 0, TAU);
      x.fill();
    }
  }
  // MULUT
  {
    const [mx, my] = P(0, -0.062),
      mw = f.mw,
      sm = f.smile;
    if (f.male) {
      x.strokeStyle = "#5a2a1e";
      x.lineWidth = 2.4;
      x.beginPath();
      x.moveTo(mx - mw / 2, my - sm * 1.5);
      x.quadraticCurveTo(mx, my + 1.5 + sm * 2, mx + mw / 2, my - sm * 1.5);
      x.stroke();
      x.fillStyle = f.lips;
      x.globalAlpha = 0.55;
      x.beginPath();
      x.ellipse(mx, my + 4, mw * 0.32, 2.4, 0, 0, TAU);
      x.fill();
      x.globalAlpha = 1;
    } else {
      x.fillStyle = f.lips;
      x.beginPath();
      x.moveTo(mx - mw / 2, my);
      x.quadraticCurveTo(mx - mw * 0.25, my - 4, mx, my - 2.2);
      x.quadraticCurveTo(mx + mw * 0.25, my - 4, mx + mw / 2, my);
      x.quadraticCurveTo(mx, my + 6.5, mx - mw / 2, my);
      x.fill();
      x.strokeStyle = "#6a2a24";
      x.lineWidth = 1.5;
      x.beginPath();
      x.moveTo(mx - mw / 2, my - sm);
      x.quadraticCurveTo(mx, my + 1 + sm, mx + mw / 2, my - sm);
      x.stroke();
      x.fillStyle = "rgba(255,230,220,0.6)";
      x.beginPath();
      x.ellipse(mx + 1.5, my + 2.6, 2.4, 1, 0, 0, TAU);
      x.fill();
    }
  }
  // garis rahang/kerut tegas (prajurit & tetua)
  if (f.stern) {
    x.strokeStyle = `rgba(90,50,34,${0.3 * f.stern})`;
    x.lineWidth = 1.4;
    for (const sd of [-1, 1]) {
      const [a0, a1] = P(sd * 0.02, -0.03),
        [b0, b1] = P(sd * 0.03, -0.055);
      x.beginPath();
      x.moveTo(a0, a1);
      x.lineTo(b0, b1);
      x.stroke();
    }
  }
  x.restore();
}
let _atlas: THREE.Texture | null = null;
/** atlas wajah anime (12 sel). Di lingkungan tanpa kanvas (tes) dikembalikan tekstur kosong. */
export function faceAtlas(): THREE.Texture {
  if (_atlas) return _atlas;
  let tex: THREE.Texture | null = null;
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = CELL * FACE_COLS;
    c.height = CELL * FACE_ROWS;
    const x = (() => {
      try {
        return (c.getContext("2d") as Ctx | null) ?? null;
      } catch {
        return null;
      }
    })();
    if (x) {
      x.clearRect(0, 0, c.width, c.height);
      FACE_SPECS.forEach((f, i) => paintCell(x, (i % FACE_COLS) * CELL, Math.floor(i / FACE_COLS) * CELL, f));
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      tex = t;
    }
  }
  _atlas = tex ?? new THREE.Texture();
  return _atlas;
}
/** bidang wajah melengkung mengikuti permukaan kepala; UV menunjuk sel atlas `cell` */
export function faceDecalGeometry(h: HeadShape, cell = 0, N = 22) {
  const s = h.ry / 0.1365,
    pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  const col = cell % FACE_COLS,
    row = Math.floor(cell / FACE_COLS);
  const o: M3 = [0, 0, 0],
    d: M3 = [0, 0, 0];
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        v = j / N,
        x = (FX0 + (FX1 - FX0) * u) * s,
        y = (FY0 + (FY1 - FY0) * v) * s;
      const z0 = h.rz * Math.sqrt(Math.max(0.03, 1 - (x / h.rx) ** 2 - (y / h.ry) ** 2));
      const l = Math.hypot(x, y, z0);
      d[0] = x / l;
      d[1] = y / l;
      d[2] = z0 / l;
      headSurface(h, d, o);
      const off = 0.0016 * s;
      pos.push(o[0] + d[0] * off, o[1] + d[1] * off + h.cy, o[2] + d[2] * off + h.cz);
      uv.push((col + u) / FACE_COLS, 1 - (row + 1 - v) / FACE_ROWS);
    }
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i,
        b = a + N + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}
const decalBase = (): THREE.MeshLambertMaterialParameters => ({
  map: faceAtlas(),
  transparent: true,
  alphaTest: 0.03,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
});
let _fm: THREE.MeshLambertMaterial | null = null,
  _fmi: THREE.MeshLambertMaterial | null = null;
/** material wajah untuk mesh biasa (UV sel sudah dipanggang di geometri) */
export function faceMaterial() {
  return (_fm ??= new THREE.MeshLambertMaterial(decalBase()));
}
/** material wajah untuk InstancedMesh: sel atlas dipilih per instans lewat atribut `aCell` (geseran UV) */
export function faceMaterialInstanced() {
  if (_fmi) return _fmi;
  const m = new THREE.MeshLambertMaterial(decalBase());
  m.onBeforeCompile = (sh) => {
    sh.vertexShader =
      "attribute vec2 aCell;\n" +
      sh.vertexShader.replace(
        "#include <uv_vertex>",
        "#include <uv_vertex>\n#ifdef USE_MAP\n\tvMapUv += aCell;\n#endif",
      );
  };
  m.customProgramCacheKey = () => "npc-face-cell";
  return (_fmi = m);
}
/** geseran UV atlas untuk sel `cell` relatif sel 0 */
export function cellOffset(cell: number): [number, number] {
  return [(cell % FACE_COLS) / FACE_COLS, -Math.floor(cell / FACE_COLS) / FACE_ROWS];
}
/** mesh wajah siap pasang (Siduri, penjaga, kusir) */
export function faceDecalMesh(h: HeadShape, cell: number) {
  const m = new THREE.Mesh(faceDecalGeometry(h, cell), faceMaterial());
  m.name = "npc-face";
  m.renderOrder = 2;
  return m;
}
/** REVISI v30: material kerumunan — warna instans hanya mewarnai titik ABU-ABU/PUTIH (kain, kulit, rambut);
 *  aksen berwarna (sabuk emas, kulit sandal, manik lazuardi) tetap warna aslinya. Abu-abu gelap = nuansa lebih tua
 *  dari warna kain → satu geometri bisa dua nada (jubah luar, lapisan rok) tanpa mesh tambahan. */
export function crowdMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace(
      "#include <color_vertex>",
      [
        "vColor = vec4(1.0);",
        "#ifdef USE_COLOR",
        "  vColor.rgb *= color;",
        "#endif",
        "#ifdef USE_INSTANCING_COLOR",
        "  vColor.rgb *= mix(vec3(1.0), instanceColor.rgb, step(abs(color.r - color.g) + abs(color.g - color.b), 0.002));",
        "#endif",
      ].join("\n"),
    );
  };
  m.customProgramCacheKey = () => "npc-crowd-tint";
  return m;
}

// ---------------------------------------------------------------- CADAR SIDURI (kain lembut melengkung)
/** cadar tipis: mengikuti permukaan wajah dari pangkal hidung, lalu menjuntai lembut ke dada dengan lipatan kain */
export function veilGeometry(h: HeadShape, NU = 18, NV = 14) {
  const s = h.ry / 0.1365,
    pos: number[] = [],
    idx: number[] = [];
  const o: M3 = [0, 0, 0],
    d: M3 = [0, 0, 0];
  const yTop = -0.022 * s,
    yChin = -0.118 * s,
    yEnd = -0.3 * s;
  for (let j = 0; j <= NV; j++)
    for (let i = 0; i <= NU; i++) {
      const u = i / NU,
        v = j / NV,
        a = (u - 0.5) * 2.1;
      // tepi atas melengkung (lebih tinggi di tengah, menutup hidung) & turun ke telinga
      const top = yTop - (1 - Math.cos(a)) * 0.045 * s;
      const y = top + (yEnd - top) * v;
      const fold = Math.sin(u * PI * 7) * 0.004 * s * v * v;
      let x: number, z: number;
      if (y > yChin) {
        // menempel di wajah (jarak 9 mm) mengikuti lengkung kepala
        const xx = Math.sin(a) * h.rx * 0.95,
          z0 = h.rz * Math.sqrt(Math.max(0.03, 1 - (xx / h.rx) ** 2 - (y / h.ry) ** 2)),
          l = Math.hypot(xx, y, z0);
        d[0] = xx / l;
        d[1] = y / l;
        d[2] = z0 / l;
        headSurface(h, d, o);
        x = o[0] + d[0] * 0.009 * s;
        z = o[2] + d[2] * 0.009 * s + fold;
      } else {
        // di bawah dagu: kain menggantung lurus lembut, sedikit mengembang
        const k = (yChin - y) / (yChin - yEnd);
        x = Math.sin(a) * h.rx * (0.8 + 0.25 * k);
        z = h.rz * (0.62 - 0.12 * k) + Math.cos(a) * 0.02 * s + fold;
      }
      pos.push(x, y + h.cy, z + h.cz);
    }
  for (let j = 0; j < NV; j++)
    for (let i = 0; i < NU; i++) {
      const p = j * (NU + 1) + i,
        q = p + NU + 1;
      idx.push(p, q, p + 1, p + 1, q, q + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** rambut wanita bergelombang lembut: tudung, ikal pembingkai wajah, kepang panjang di punggung + sanggul */
export function addWavyHair(Lg: L, h: HeadShape, color: number, long = 1) {
  const s = h.ry / 0.1365;
  put(
    Lg,
    new THREE.SphereGeometry(h.rx * 1.12, 14, 9, 0, TAU, 0, PI * 0.56),
    color,
    [0, h.cy + 0.012 * s, h.cz - 0.016 * s],
    Z,
    [1, (h.ry / h.rx) * 0.98, (h.rz / h.rx) * 1.04],
  );
  // ikal bergelombang di kiri-kanan wajah (turun sampai bahu)
  for (const sd of [-1, 1])
    for (let k = 0; k < 5; k++) {
      const y = h.cy + (0.02 - k * 0.055) * s,
        x = sd * (h.rx * 0.98 + Math.sin(k * 1.7) * 0.012 * s),
        z = h.cz - 0.035 * s - k * 0.006 * s;
      put(Lg, sph((0.046 - k * 0.003) * s, 8, 6), color, [x, y, z], Z, [0.85, 1.25, 0.9]);
    }
  // rambut belakang bergelombang (lapisan bulat bergantian, bukan papan datar)
  for (let k = 0; k < 4; k++)
    for (const sd of [-1, 0, 1])
      put(
        Lg,
        sph((0.06 - k * 0.006) * s, 8, 6),
        color,
        [
          sd * 0.055 * s + Math.sin(k * 2.1 + sd) * 0.01 * s,
          h.cy - (0.04 + k * 0.06) * s,
          h.cz - 0.1 * s - k * 0.008 * s,
        ],
        Z,
        [1, 1.15, 0.7],
      );
  // kepang lembut menjuntai di punggung
  for (let k = 0; k < Math.round(6 * long); k++)
    put(
      Lg,
      sph((0.04 - k * 0.003) * s, 8, 6),
      color,
      [
        Math.sin(k * 1.6) * 0.016 * s,
        h.cy - (0.27 + k * 0.058) * s,
        h.cz - 0.14 * s - k * 0.004 * s,
      ],
      [0, 0, Math.sin(k * 1.6) * 0.5],
      [1, 1.25, 0.9],
    );
  // sanggul kecil
  put(Lg, sph(0.062 * s, 9, 7), color, [0, h.cy + 0.09 * s, h.cz - 0.12 * s]);
}

/** hiasan emas wanita: ikat kepala emas tipis, roset dahi, anting */
export function addTiara(Lg: L, h: HeadShape, gold = 0xe8bc58, gem = 0x2a56c8) {
  const s = h.ry / 0.1365;
  put(
    Lg,
    new THREE.TorusGeometry(h.rx * 1.07, 0.008 * s, 5, 26),
    gold,
    [0, h.cy + 0.06 * s, h.cz - 0.012 * s],
    [PI / 2 - 0.25, 0, 0],
    [1, h.rz / h.rx, 1],
  );
  const f = at(h, 0, 0.09 * s, 0.006);
  put(Lg, sph(0.014 * s, 8, 6), gold, f);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    put(Lg, sph(0.006 * s, 5, 4), gold, [
      f[0] + Math.cos(a) * 0.017 * s,
      f[1] + Math.sin(a) * 0.017 * s,
      f[2] - 0.002,
    ]);
  }
  put(Lg, sph(0.007 * s, 6, 5), gem, [f[0], f[1], f[2] + 0.01 * s]);
  for (const sd of [-1, 1]) {
    put(Lg, sph(0.009 * s, 6, 5), gold, [sd * h.rx * 0.98, h.cy - 0.03 * s, h.cz]);
    put(
      Lg,
      cone(0.012 * s, 0.03 * s, 6),
      gold,
      [sd * h.rx * 0.98, h.cy - 0.055 * s, h.cz],
      [PI, 0, 0],
    );
  }
}

/** rambut pria pendek ikal + gulungan ikal di tengkuk */
export function addMaleHair(Lg: L, h: HeadShape, color: number) {
  const s = h.ry / 0.1365;
  put(
    Lg,
    new THREE.SphereGeometry(h.rx * 1.1, 13, 8, 0, TAU, 0, PI * 0.54),
    color,
    [0, h.cy + 0.006 * s, h.cz - 0.014 * s],
    Z,
    [1, (h.ry / h.rx) * 0.98, (h.rz / h.rx) * 1.03],
  );
  for (let k = 0; k < 7; k++) {
    const a = PI * 0.62 + (k / 6) * PI * 0.76;
    put(Lg, sph(0.03 * s, 7, 5), color, [
      Math.cos(a) * h.rx * 0.95,
      h.cy - 0.06 * s,
      h.cz + Math.sin(a) * h.rz * 0.92,
    ]);
  }
}

/** janggut Mesopotamia: bertingkat dengan baris ikal, kumis, ujung persegi. Puncak janggut DI BAWAH mulut. */
export function addBeard(Lg: L, h: HeadShape, color: number, len = 1) {
  const s = h.ry / 0.1365;
  const top = h.cy - 0.062 * s,
    zc = faceZ(h, 0, h.cy - 0.07 * s);
  put(Lg, new THREE.BoxGeometry(0.17 * s, 0.1 * s * len, 0.07 * s), color, [
    0,
    top - 0.05 * s * len,
    zc - 0.03 * s,
  ]);
  // pipi berjanggut (menyambung ke rambut)
  for (const sd of [-1, 1])
    put(
      Lg,
      new THREE.BoxGeometry(0.03 * s, 0.09 * s, 0.07 * s),
      color,
      [sd * h.rx * 0.82, h.cy - 0.04 * s, h.cz + 0.05 * s],
      [0, sd * 0.5, 0],
    );
  const rows = Math.max(1, Math.round(3 * len));
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < 5; k++)
      put(Lg, sph(0.019 * s, 6, 5), color, [
        (k - 2) * 0.034 * s,
        top - (0.022 + r * 0.04) * s,
        zc + 0.006 * s - r * 0.004 * s,
      ]);
  // ujung persegi
  put(Lg, new THREE.BoxGeometry(0.13 * s, 0.035 * s, 0.06 * s), color, [
    0,
    top - (0.03 + rows * 0.04) * s,
    zc - 0.02 * s,
  ]);
  // kumis
  const m = at(h, 0, -0.04 * s, 0.004);
  for (const sd of [-1, 1])
    put(
      Lg,
      new THREE.BoxGeometry(0.036 * s, 0.011 * s, 0.012 * s),
      color,
      [sd * 0.017 * s, m[1], m[2]],
      [0, 0, sd * -0.2],
    );
}



/** buang segitiga rambut yang menutupi wajah (dahi ke bawah, depan) pada geometri Lg[start..] */
function trimFace(Lg: L, start: number, h: HeadShape, hairline = 0.086) {
  const s = h.ry / 0.1365;
  for (let gi = start; gi < Lg.length; gi++) {
    const g = Lg[gi]!,
      P = g.getAttribute("position").array as Float32Array,
      N = g.getAttribute("normal").array as Float32Array,
      C = g.getAttribute("color").array as Float32Array;
    const keep: number[] = [];
    for (let t = 0; t < P.length / 9; t++) {
      let face = false;
      for (let k = 0; k < 3 && !face; k++) {
        const o = t * 9 + k * 3,
          x = P[o]!,
          y = P[o + 1]!,
          z = P[o + 2]!;
        face = z > h.cz + h.rz * 0.2 && y < h.cy + hairline * s && y > h.cy - 0.2 * s && Math.abs(x) < h.rx * 0.66;
      }
      if (!face) keep.push(t);
    }
    if (keep.length * 9 === P.length) continue;
    const P2 = new Float32Array(keep.length * 9),
      N2 = new Float32Array(keep.length * 9),
      C2 = new Float32Array(keep.length * 9);
    keep.forEach((t, k) => {
      P2.set(P.subarray(t * 9, t * 9 + 9), k * 9);
      N2.set(N.subarray(t * 9, t * 9 + 9), k * 9);
      C2.set(C.subarray(t * 9, t * 9 + 9), k * 9);
    });
    const ng = new THREE.BufferGeometry();
    ng.setAttribute("position", new THREE.BufferAttribute(P2, 3));
    ng.setAttribute("normal", new THREE.BufferAttribute(N2, 3));
    ng.setAttribute("color", new THREE.BufferAttribute(C2, 3));
    g.dispose();
    Lg[gi] = ng;
  }
}
/** REVISI v30: VARIAN RAMBUT PRIA — 0 pendek ikal · 1 ikal panjang sebahu + gelung tengkuk · 2 sorban/kain kepala
 *  · 3 kepala dicukur + kopiah (pendeta). Bagian putih = diwarnai instans (rambut / kain), aksen tetap warna asli. */
export function addMaleHairV(Lg: L, h: HeadShape, v: number) {
  const s = h.ry / 0.1365,
    WH = 0xffffff,
    st = Lg.length;
  if (v === 0) {
    addMaleHair(Lg, h, WH);
    return trimFace(Lg, st, h);
  }
  if (v === 1) {
    addMaleHair(Lg, h, WH);
    trimFace(Lg, st, h);
    for (const sd of [-1, 1])
      for (let k = 0; k < 4; k++)
        put(Lg, sph((0.034 - k * 0.003) * s, 8, 6), WH, [sd * h.rx * (1.0 - k * 0.03), h.cy - (0.03 + k * 0.05) * s, h.cz - (0.05 + k * 0.012) * s], Z, [0.85, 1.3, 0.9]);
    put(Lg, sph(0.055 * s, 10, 8), WH, [0, h.cy - 0.07 * s, h.cz - 0.13 * s], Z, [1.2, 0.9, 0.9]);
    put(Lg, new THREE.TorusGeometry(0.03 * s, 0.008 * s, 5, 12), 0xe0b048, [0, h.cy - 0.07 * s, h.cz - 0.16 * s]);
    return;
  }
  if (v === 2) {
    // sorban kain bergulung (3 lilitan) + juntai di tengkuk; rambut gelap mengintip di pelipis
    for (let k = 0; k < 3; k++)
      put(Lg, new THREE.TorusGeometry(h.rx * (1.05 - k * 0.1), 0.028 * s, 7, 26), WH, [0, h.cy + (0.088 + k * 0.032) * s, h.cz - 0.012 * s], [PI / 2, 0, k * 0.4], [1, h.rz / h.rx, 1]);
    put(Lg, new THREE.SphereGeometry(h.rx * 0.98, 14, 8, 0, TAU, 0, PI * 0.42), WH, [0, h.cy + 0.03 * s, h.cz - 0.012 * s], Z, [1, 1.05, h.rz / h.rx]);
  trimFace(Lg, st, h, 0.07);
    put(Lg, new THREE.BoxGeometry(0.09 * s, 0.2 * s, 0.025 * s), 0xfafafa, [0.02 * s, h.cy - 0.09 * s, h.cz - h.rz * 1.02], [0.18, 0, 0.12]);
    for (const sd of [-1, 1]) put(Lg, sph(0.024 * s, 7, 5), 0x1e140c, [sd * h.rx * 0.96, h.cy + 0.01 * s, h.cz + 0.02 * s], Z, [0.6, 1.2, 0.9]);
    return;
  }
  // kepala dicukur pendek + kopiah kain dengan pinggir emas
  const capAt = Lg.length;
  put(Lg, new THREE.SphereGeometry(h.rx * 1.03, 14, 8, 0, TAU, 0, PI * 0.36), WH, [0, h.cy + 0.02 * s, h.cz - 0.012 * s], Z, [1, (h.ry / h.rx) * 0.98, h.rz / h.rx]);
  put(Lg, new THREE.TorusGeometry(h.rx * 0.86, 0.008 * s, 5, 24), 0xe0b048, [0, h.cy + 0.075 * s, h.cz - 0.012 * s], [PI / 2, 0, 0], [1, h.rz / h.rx, 1]);
  trimFace(Lg, capAt, h);
}
/** REVISI v30: VARIAN RAMBUT WANITA — 0 bergelombang + kepang · 1 sanggul tinggi berpita · 2 kepang panjang tunggal
 *  berponi · 3 kerudung/selendang kepala (diwarnai instans), poni gelap mengintip */
export function addFemaleHairV(Lg: L, h: HeadShape, v: number) {
  const s = h.ry / 0.1365,
    WH = 0xffffff,
    st = Lg.length;
  if (v === 0) {
    addWavyHair(Lg, h, WH);
    return trimFace(Lg, st, h);
  }
  const cap = (k = 1.12) => {
    put(Lg, new THREE.SphereGeometry(h.rx * k, 18, 12, 0, TAU, 0, PI * 0.56), WH, [0, h.cy + 0.012 * s, h.cz - 0.016 * s], Z, [1, (h.ry / h.rx) * 0.98, (h.rz / h.rx) * 1.04]);
    trimFace(Lg, st, h);
  };
  if (v === 1) {
    cap();
    put(Lg, sph(0.07 * s, 12, 9), WH, [0, h.cy + 0.15 * s, h.cz - 0.06 * s], Z, [1.1, 0.85, 1]);
    put(Lg, sph(0.045 * s, 10, 8), WH, [0, h.cy + 0.21 * s, h.cz - 0.06 * s]);
    put(Lg, new THREE.TorusGeometry(0.066 * s, 0.01 * s, 5, 18), 0xe0b048, [0, h.cy + 0.135 * s, h.cz - 0.06 * s], [PI / 2, 0, 0]);
    put(Lg, sph(0.012 * s, 6, 5), 0x2a56c8, [0, h.cy + 0.14 * s, h.cz + 0.008 * s]);
    for (const sd of [-1, 1])
      for (let k = 0; k < 3; k++)
        put(Lg, sph((0.026 - k * 0.003) * s, 7, 5), WH, [sd * h.rx * 0.97, h.cy - (0.0 + k * 0.045) * s, h.cz - 0.01 * s], Z, [0.7, 1.3, 0.8]);
    return;
  }
  if (v === 2) {
    cap(1.1);
    // poni menyamping
    for (let k = 0; k < 5; k++)
      put(Lg, sph(0.03 * s, 7, 5), WH, [(-0.05 + k * 0.022) * s, h.cy + 0.075 * s, h.cz + h.rz * 0.8], [0, 0, 0.5], [1.4, 0.55, 0.6]);
    for (let k = 0; k < 9; k++)
      put(Lg, sph((0.04 - k * 0.0025) * s, 8, 6), WH, [Math.sin(k * 1.7) * 0.012 * s, h.cy - (0.1 + k * 0.06) * s, h.cz - h.rz * 1.0 - k * 0.004 * s], [0, 0, Math.sin(k * 1.7) * 0.5], [1, 1.3, 0.9]);
    put(Lg, new THREE.TorusGeometry(0.02 * s, 0.006 * s, 4, 10), 0xe0b048, [0, h.cy - 0.64 * s, h.cz - h.rz * 1.03], [PI / 2, 0, 0]);
    return;
  }
  // kerudung: menutup kepala & menjuntai ke bahu/punggung, poni gelap di dahi
  put(Lg, new THREE.SphereGeometry(h.rx * 1.2, 20, 14, 0, TAU, 0, PI * 0.62), WH, [0, h.cy + 0.01 * s, h.cz - 0.02 * s], Z, [1, (h.ry / h.rx) * 1.0, (h.rz / h.rx) * 1.06]);
  trimFace(Lg, st, h, 0.1);
  put(Lg, new THREE.CylinderGeometry(h.rx * 1.12, h.rx * 1.7, 0.36 * s, 16, 1, true, PI * 0.72, PI * 1.56), WH, [0, h.cy - 0.18 * s, h.cz - 0.03 * s]);
  for (let k = 0; k < 4; k++)
    put(Lg, sph(0.024 * s, 6, 5), 0x2a1a10, [(-0.036 + k * 0.024) * s, h.cy + 0.07 * s, h.cz + h.rz * 0.86], Z, [1.3, 0.6, 0.6]);
  put(Lg, new THREE.TorusGeometry(h.rx * 1.14, 0.006 * s, 4, 26), 0xd8a83a, [0, h.cy + 0.05 * s, h.cz - 0.02 * s], [PI / 2 - 0.3, 0, 0], [1, h.rz / h.rx, 1]);
}

/** bentuk kepala prajurit (untuk bidang wajah) */
export const warriorHeadShape = (cy: number): HeadShape => ({ cy, cz: 0.005, rx: 0.122, ry: 0.13, rz: 0.128 });
/** kepala prajurit gagah: tengkorak halus berahang tegas, helm kerucut perunggu (pelindung pipi & hidung, jambul merah),
 *  janggut ikal. REVISI v30: TANPA geometri mata — wajah = bidang tekstur (faceDecalMesh / faceDecalGeometry sel prajurit) */
export function addWarriorHead(
  Lg: L,
  o: { cy: number; skin: number; bronze: number; gold: number; crest: number; beard: number; v?: number },
) {
  const h = warriorHeadShape(o.cy);
  addSmoothHead(Lg, h, o.skin);
  addBeard(Lg, h, o.beard, 1.05);
  // helm
  put(Lg, cone(0.148, 0.3, 28), o.bronze, [0, o.cy + 0.22, -0.005]);
  put(Lg, cyl(0.15, 0.152, 0.06, 28), o.bronze, [0, o.cy + 0.08, -0.005]);
  put(Lg, new THREE.TorusGeometry(0.152, 0.011, 6, 36), o.gold, [0, o.cy + 0.055, -0.005], [PI / 2, 0, 0]);
  put(Lg, new THREE.BoxGeometry(0.02, 0.07, 0.014), o.bronze, [0, o.cy + 0.04, faceZ(h, 0, o.cy + 0.04) + 0.012]);
  for (const sd of [-1, 1])
    put(Lg, new THREE.BoxGeometry(0.022, 0.1, 0.085), o.bronze, [sd * 0.135, o.cy - 0.02, 0.03], [0, 0, sd * 0.1]);
  for (let k = 0; k < 6; k++) {
    const a = -0.6 + (k / 5) * 1.5;
    put(Lg, sph(0.035, 6, 5), o.crest, [0, o.cy + 0.36 + Math.cos(a) * 0.04, Math.sin(a) * 0.12 - 0.02], Z, [0.55, 1, 1.1]);
  }
  put(Lg, sph(0.024, 10, 8), o.gold, [0, o.cy + 0.38, 0]);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    put(Lg, new THREE.BoxGeometry(0.012, 0.24, 0.012), o.gold, [Math.sin(a) * 0.105, o.cy + 0.2, Math.cos(a) * 0.105 - 0.005], [Math.cos(a) * -0.42, 0, Math.sin(a) * 0.42]);
  }
  for (const sd of [-1, 1]) for (const dy of [0.01, -0.05]) put(Lg, sph(0.009, 6, 5), o.gold, [sd * 0.146, o.cy + dy, 0.05]);
}

/** badan prajurit gagah (tanpa kaki): rok berumbai, zirah sisik, bahu lebar ber-pauldron, sabuk emas, jubah,
 *  lengan perisai kiri + perisai bundar dengan roset */
export function addWarriorBody(
  Lg: L,
  o: { tunic: number; cape: number; skin: number; bronze: number; gold: number },
) {
  put(Lg, cyl(0.21, 0.31, 0.5, 22), o.tunic, [0, 0.78, 0]);
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * TAU;
    put(
      Lg,
      new THREE.BoxGeometry(0.055, 0.09, 0.02),
      o.gold,
      [Math.sin(a) * 0.305, 0.55, Math.cos(a) * 0.305],
      [0, a, 0],
    );
  }
  // badan bentuk V (bahu lebar)
  put(Lg, cyl(0.25, 0.2, 0.5, 22), o.tunic, [0, 1.25, 0]);
  put(Lg, sph(0.25, 22, 12), o.tunic, [0, 1.46, 0], Z, [1.12, 0.42, 0.82]);
  // zirah sisik perunggu (baris bertumpuk di dada & perut)
  for (let r = 0; r < 5; r++)
    for (let k = 0; k < 7; k++) {
      const x = (k - 3) * 0.058 + (r % 2 ? 0.029 : 0);
      if (Math.abs(x) > 0.2) continue;
      put(
        Lg,
        new THREE.BoxGeometry(0.052, 0.07, 0.014),
        r % 2 ? o.bronze : o.gold,
        [x, 1.43 - r * 0.075, 0.205 + r * 0.004],
        [-0.12, 0, 0],
      );
    }
  put(Lg, cyl(0.235, 0.235, 0.085, 24), o.gold, [0, 1.02, 0]);
  put(Lg, sph(0.035, 8, 6), o.bronze, [0, 1.02, 0.235]);
  put(
    Lg,
    new THREE.TorusGeometry(0.09, 0.016, 5, 16),
    o.gold,
    [0, 1.52, 0.03],
    [PI / 2 - 0.25, 0, 0],
    [1.2, 1, 1],
  );
  // pauldron bahu
  for (const sd of [-1, 1]) {
    put(Lg, sph(0.115, 16, 11), o.bronze, [sd * 0.27, 1.45, 0], Z, [1.15, 0.72, 1.1]);
    put(
      Lg,
      new THREE.TorusGeometry(0.1, 0.012, 4, 14),
      o.gold,
      [sd * 0.27, 1.41, 0],
      [PI / 2, 0, 0],
      [1.25, 1.15, 1],
    );
    put(Lg, sph(0.03, 7, 5), o.gold, [sd * 0.2, 1.5, 0.12]);
  }
  // jubah di punggung
  put(Lg, new THREE.BoxGeometry(0.5, 1.0, 0.03), o.cape, [0, 1.0, -0.25], [0.1, 0, 0]);
  put(Lg, new THREE.BoxGeometry(0.52, 0.04, 0.035), o.gold, [0, 0.5, -0.3], [0.1, 0, 0]);
  // lengan perisai (kiri, +x) + gelang perunggu
  put(Lg, cyl(0.064, 0.052, 0.55, 14), o.skin, [0.29, 1.14, 0.02], [0.1, 0, 0.12]);
  put(Lg, cyl(0.06, 0.06, 0.08, 9), o.gold, [0.31, 0.98, 0.04], [0.1, 0, 0.12]);
  // perisai bundar perunggu + roset 8 kelopak
  put(Lg, cyl(0.45, 0.45, 0.05, 36), o.bronze, [0.4, 1.1, 0.12], [0, 0, PI / 2]);
  put(Lg, new THREE.TorusGeometry(0.43, 0.027, 6, 40), o.gold, [0.426, 1.1, 0.12], [0, PI / 2, 0]);
  put(Lg, new THREE.TorusGeometry(0.27, 0.016, 4, 22), o.gold, [0.428, 1.1, 0.12], [0, PI / 2, 0]);
  put(Lg, sph(0.085, 14, 10), o.gold, [0.44, 1.1, 0.12]);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    put(
      Lg,
      sph(0.05, 6, 5),
      o.gold,
      [0.43, 1.1 + Math.sin(a) * 0.16, 0.12 + Math.cos(a) * 0.16],
      [a, 0, 0],
      [0.4, 1.4, 0.7],
    );
  }
}

/** lengan tombak (kanan, poros bahu (-0.26, 1.4, 0)): lengan berotot, gelang, tombak bergagang dengan rumbai merah */
export function addSpearArm(Lg: L, o: { skin: number; gold: number; crest: number }) {
  put(Lg, cyl(0.064, 0.052, 0.55, 14), o.skin, [-0.27, 1.18, 0.12], [-0.7, 0, -0.08]);
  put(Lg, cyl(0.058, 0.058, 0.08, 9), o.gold, [-0.29, 1.03, 0.25], [-0.7, 0, -0.08]);
  put(Lg, sph(0.062, 7, 5), o.skin, [-0.3, 0.98, 0.3]);
  put(Lg, cyl(0.026, 0.026, 2.75, 6), 0x4a3422, [-0.3, 1.35, 0.32]);
  put(Lg, cone(0.065, 0.32, 6), 0xdcdcd4, [-0.3, 2.87, 0.32]);
  put(Lg, cyl(0.04, 0.04, 0.09, 6), o.gold, [-0.3, 2.68, 0.32]);
  put(Lg, cone(0.075, 0.2, 7), o.crest, [-0.3, 2.57, 0.32], [PI, 0, 0]);
  put(Lg, sph(0.035, 6, 5), o.gold, [-0.3, 0.0 + 0.02, 0.32]);
}