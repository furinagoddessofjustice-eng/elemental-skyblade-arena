// REVISI HD — Wajah close-up Rukkhadevata: tekstur wajah anime resolusi tinggi (1024²) dilukis di canvas,
// diproyeksikan tepat ke permukaan tengkorak (bukan bola-bola kecil) → mata hijau berlapis, bulu mata lentik,
// alis tipis putih, hidung & bibir lembut, rona pipi; tetap tajam saat kamera "perdekat" di lobby.
// Juga: tengkorak halus beresolusi tinggi + telinga elf panjang berbentuk daun, dan kedip mata alami.
import * as THREE from "three";
import type { PB } from "./builders";

const R = 0.155;
// tengkorak = gabungan dua elipsoid (sama dengan animeSkull agar rambut/hiasan lama tetap pas)
const SKULL = { c: [0, 0, 0], r: [R * 0.97, R, R * 0.98] } as const;
// REVISI wajah cantik: rahang lebih ramping & dagu lancip lembut (wajah oval, tidak bulat/tembem)
const JAW = { c: [0, -0.07, 0.03], r: [0.118 * 0.74, 0.118 * 0.92, 0.118 * 0.86] } as const;
const frontZ = (e: { c: readonly number[]; r: readonly number[] }, x: number, y: number) => {
  const dx = (x - e.c[0]!) / e.r[0]!, dy = (y - e.c[1]!) / e.r[1]!, k = 1 - dx * dx - dy * dy;
  return k <= 0 ? -1 : e.c[2]! + e.r[2]! * Math.sqrt(k);
};
/** jarak dari pusat kepala ke permukaan elipsoid sepanjang arah d (0 bila tidak kena). */
function rayE(e: { c: readonly number[]; r: readonly number[] }, d: number[]) {
  let a = 0, b = 0, c = -1;
  for (let i = 0; i < 3; i++) { const ri = e.r[i]! * e.r[i]!; a += d[i]! * d[i]! / ri; b += -2 * d[i]! * e.c[i]! / ri; c += e.c[i]! * e.c[i]! / ri; }
  const D = b * b - 4 * a * c; return D < 0 ? 0 : (-b + Math.sqrt(D)) / (2 * a);
}
/** Permukaan tengkorak+dagu menyatu MULUS (smooth-max) → tidak ada garis sambungan di pipi saat diperdekat. */
function surfR(d: number[]) {
  const a = rayE(SKULL, d), b = rayE(JAW, d), k = 0.014, h = Math.max(0, Math.min(1, 0.5 + (b - a) / (2 * k)));
  return a * (1 - h) + b * h + k * h * (1 - h);
}
/** REVISI v17: wajah wanita lebih ramping — pipi bawah & rahang menyempit, dagu sedikit lebih pendek (bentuk V lembut,
 *  bukan wajah bulat lebar). Dipakai bersama oleh tengkorak & decal wajah agar tekstur tetap menempel pas. */
function slimP(x: number, y: number, z: number): [number, number, number] {
  const u = Math.max(0, Math.min(1, (-0.005 - y) / 0.15)), s = u * u * (3 - 2 * u);
  const k = 1 - 0.26 * s, fz = z > 0 ? 1 - 0.05 * s : 1;
  return [x * k, y * (1 - 0.08 * s), z * fz];
}
/** REVISI v46 — WAJAH PRIA RAMPING (Firman / gaya Vanitas): dulu Firman memakai tengkorak bulat penuh sehingga wajahnya
 *  tampak BULAT & LEBAR. Kini: pipi bawah menyempit membentuk V tegas, rahang bersudut halus, dagu sedikit lebih panjang
 *  & runcing, wajah keseluruhan sedikit lebih sempit (cranium atas tetap → rambut tetap pas). */
function maleP(x: number, y: number, z: number): [number, number, number] {
  const sm = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const s = sm(0.02, -0.13, y), top = sm(0.07, -0.02, y);
  // lebar: wajah 7% lebih sempit di bawah garis mata + rahang meruncing lembut ke dagu (V halus, bukan lancip)
  const k = (1 - 0.07 * top) * (1 - 0.17 * s);
  const yy = y * (1 - 0.03 * s);
  const fz = z > 0 ? 1 - 0.05 * s : 1;
  return [x * k, yy, z * fz];
}
/** bentuk wajah: false/0 = dasar, true/1 = wanita ramping, "male" = pria ramping (V) */
export type SkullShape = boolean | "male";
const shapeP = (sh: SkullShape, x: number, y: number, z: number): [number, number, number] =>
  sh === "male" ? maleP(x, y, z) : sh ? slimP(x, y, z) : [x, y, z];
function skullGeometry(slim: SkullShape = false) {
  const g = new THREE.SphereGeometry(1, 112, 84), p = g.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const d = [p.getX(i), p.getY(i), p.getZ(i)], r = surfR(d);
    const q = shapeP(slim, d[0]! * r, d[1]! * r, d[2]! * r); p.setXYZ(i, q[0], q[1], q[2]);
  }
  g.computeVertexNormals();
  return g;
}
// area tekstur di bidang XY kepala
const X0 = -0.13, X1 = 0.13, Y0 = -0.16, Y1 = 0.1, S = 1024, PX = S / (X1 - X0);
const px = (x: number) => (x - X0) * PX, py = (y: number) => (Y1 - y) * PX;

function decalGeometry(slim: SkullShape = false) {
  const N = 72, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const u = i / N, v = j / N, x = X0 + (X1 - X0) * u, y = Y0 + (Y1 - Y0) * v;
    const z = Math.max(frontZ(SKULL, x, y), frontZ(JAW, x, y));
    if (z < 0) pos.push(x, y, 0);
    else { const l = Math.hypot(x, y, z), d = [x / l, y / l, z / l], r = surfR(d) + 0.0012; pos.push(...shapeP(slim, d[0]! * r, d[1]! * r, d[2]! * r)); }
    uv.push(u, v);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

type Ctx = CanvasRenderingContext2D;
/** Gaya wajah HD: Rukkhadevata (zamrud, lembut) atau Firman (gaya Vanitas: biru langit tajam, alis hitam, senyum miring). */
export interface FaceStyle { iris: [string, string, string, string]; ring: string; glow: string; pupil: string; leaf: boolean; lash: string; lash2: string;
  brow: string; brow2: string; blush: number; male: boolean; mouth: string; w: number; h: number;
  /** REVISI v16 (opsional): posisi mata (x, y kepala) & ukuran iris — default = nilai lama (dipakai Firman). */
  ex?: number; ey?: number; irx?: number; iry?: number;
  /** REVISI v42 (opsional): warna iris & pendar untuk mata sisi +X (mata KIRI karakter) — beda warna tiap mata. */
  iris2?: [string, string, string, string]; ring2?: string; glow2?: string; pupil2?: string;
  /** REVISI v42 (opsional): pendar mata menyala di luar kelopak (sisi −X / +X). */
  aura?: string; aura2?: string }
export const RUKKHA_STYLE: FaceStyle = { iris: ["#0b4f31", "#178a4c", "#3fcf6e", "#b8ffc9"], ring: "rgba(6,52,30,0.9)", glow: "rgba(170,255,190,0.55)", pupil: "#03291a", leaf: true,
  lash: "#26332d", lash2: "#4d5d54", brow: "#b9c7bf", brow2: "rgba(140,160,150,0.6)", blush: 0.17, male: false, mouth: "#c97a78", w: 130, h: 134, ex: 0.05, ey: -0.015, irx: 68, iry: 88 }; // REVISI: mata lebih anggun (tidak terlalu besar), rona tipis
export const FIRMAN_STYLE: FaceStyle = { iris: ["#0a2a6e", "#1f64d6", "#4fb4ff", "#c9f2ff"], ring: "rgba(8,22,70,0.95)", glow: "rgba(150,225,255,0.6)", pupil: "#04112e", leaf: false,
  lash: "#0d0f18", lash2: "#2a2f44", brow: "#14161f", brow2: "rgba(40,46,70,0.8)", blush: 0.06, male: true, mouth: "#a8625a", w: 124, h: 98 };
/** REVISI v42 — wajah Firman WUJUD BAYANGAN: mata kanan (−X) BIRU MENYALA, mata kiri (+X) MERAH darah, alis tajam. */
export const FIRMAN_SHADOW_STYLE: FaceStyle = { ...FIRMAN_STYLE,
  iris: ["#041a66", "#0f47d8", "#2f8dff", "#9fd4ff"], ring: "rgba(4,18,90,0.98)", glow: "rgba(110,190,255,0.75)", pupil: "#020b3a",
  iris2: ["#4a0008", "#a3101e", "#ff3346", "#ffc2c8"], ring2: "rgba(70,0,10,0.95)", glow2: "rgba(255,150,160,0.6)", pupil2: "#2a0004",
  aura: "rgba(90,170,255,0.55)", aura2: "rgba(255,40,60,0.28)", blush: 0.03 };
let ST: FaceStyle = RUKKHA_STYLE;
function eye(x: Ctx, cx: number, cy: number, s: number, closed: boolean) {
  // REVISI v42: mata sisi +X memakai warna kedua bila ada (heterokromia wujud bayangan)
  if (s > 0 && ST.iris2 && !closed) {
    const keep = ST;
    const { iris2, aura2, ...rest } = keep;
    ST = { ...rest, iris: iris2!, ring: keep.ring2 ?? keep.ring, glow: keep.glow2 ?? keep.glow, pupil: keep.pupil2 ?? keep.pupil };
    if (aura2) ST.aura = aura2; else delete ST.aura;
    eye(x, cx, cy, s, closed);
    ST = keep;
    return;
  }
  // pendar menyala di sekitar mata (di bawah garis kelopak)
  if (ST.aura && !closed) {
    const ag = x.createRadialGradient(cx, cy, 10, cx, cy, ST.w * 1.5);
    ag.addColorStop(0, ST.aura); ag.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = ag; x.beginPath(); x.ellipse(cx, cy, ST.w * 1.55, ST.h * 1.1, 0, 0, Math.PI * 2); x.fill();
  }
  // s = +1 mata kanan layar (sisi kiri karakter), −1 kiri; sudut luar = cx + s*w
  const w = ST.w, h = ST.h, LASH = ST.lash, LASH2 = ST.lash2;
  x.save();
  if (closed) {
    // mata terpejam lembut: lengkung bulan sabit ke bawah + bulu mata
    x.strokeStyle = LASH; x.lineCap = "round"; x.lineWidth = 15;
    x.beginPath(); x.moveTo(cx - s * w * 0.95, cy + 6); x.quadraticCurveTo(cx, cy + 58, cx + s * w * 1.02, cy - 4); x.stroke();
    x.lineWidth = 8;
    for (let k = 0; k < 3; k++) { const t = 0.55 + k * 0.18, ex = cx + s * w * (t * 2 - 1), ey = cy + 30 * (1 - (t * 2 - 1) ** 2) + 4; x.beginPath(); x.moveTo(ex, ey); x.lineTo(ex + s * (12 + k * 6), ey + 14 + k * 3); x.stroke(); }
    x.restore(); return;
  }
  const top = cy - h * 0.62, bot = cy + h * 0.55;
  // bentuk almond (bagian putih)
  const almond = () => {
    x.beginPath();
    x.moveTo(cx - s * w, cy + 4);
    x.bezierCurveTo(cx - s * w * 0.75, top - 6, cx + s * w * 0.55, top - 14, cx + s * w * 1.02, cy - h * 0.28);
    x.bezierCurveTo(cx + s * w * 0.9, cy + h * 0.25, cx + s * w * 0.4, bot, cx - s * w * 0.05, bot - 4);
    x.bezierCurveTo(cx - s * w * 0.55, bot - 8, cx - s * w * 0.92, cy + h * 0.3, cx - s * w, cy + 4);
    x.closePath();
  };
  almond(); const wg = x.createLinearGradient(0, top, 0, bot); wg.addColorStop(0, "#c9ddd4"); wg.addColorStop(0.35, "#f3faf6"); wg.addColorStop(1, "#ffffff"); x.fillStyle = wg; x.fill();
  x.save(); almond(); x.clip();
  // iris besar tinggi: gradasi zamrud → hijau daun → hijau muda bercahaya
  const ix = cx + s * 6, iy = cy + 8, irx = ST.irx ?? 64, iry = ST.iry ?? 84;
  const ig = x.createLinearGradient(0, iy - iry, 0, iy + iry);
  ig.addColorStop(0, ST.iris[0]); ig.addColorStop(0.35, ST.iris[1]); ig.addColorStop(0.7, ST.iris[2]); ig.addColorStop(1, ST.iris[3]);
  x.fillStyle = ig; x.beginPath(); x.ellipse(ix, iy, irx, iry, 0, 0, Math.PI * 2); x.fill();
  // cincin tepi iris + serat halus
  x.strokeStyle = ST.ring; x.lineWidth = 6; x.stroke();
  x.strokeStyle = "rgba(190,255,205,0.28)"; x.lineWidth = 2;
  for (let k = 0; k < 28; k++) { const a = (k / 28) * Math.PI * 2; x.beginPath(); x.moveTo(ix + Math.cos(a) * irx * 0.42, iy + Math.sin(a) * iry * 0.42); x.lineTo(ix + Math.cos(a) * irx * 0.9, iy + Math.sin(a) * iry * 0.9); x.stroke(); }
  // cincin dalam terang (pantulan Dendro) + pupil lembut
  x.strokeStyle = ST.glow; x.lineWidth = 5; x.beginPath(); x.ellipse(ix, iy + 10, irx * 0.6, iry * 0.58, 0, 0, Math.PI * 2); x.stroke();
  const pg = x.createRadialGradient(ix, iy - 4, 2, ix, iy - 4, 36); pg.addColorStop(0, ST.pupil); pg.addColorStop(1, "rgba(5,60,34,0.0)");
  x.fillStyle = pg; x.beginPath(); x.ellipse(ix, iy - 4, 30, 40, 0, 0, Math.PI * 2); x.fill();
  // motif daun kecil di pupil (khas Dendro — bukan bintang)
  // REVISI (render referensi): kilau BINTANG 4 sudut hijau-muda di pupil
  if (ST.leaf) {
    x.fillStyle = "rgba(205,255,215,0.85)";
    const sy = iy - 2, R1 = 24, R0 = 6;
    x.beginPath();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 - Math.PI / 2, rr = k % 2 ? R0 : R1 * (k % 4 === 0 ? 1.15 : 0.8); x.lineTo(ix + Math.cos(a) * rr, sy + Math.sin(a) * rr); }
    x.closePath(); x.fill();
  }
  // bayangan kelopak atas di bola mata
  const sh = x.createLinearGradient(0, top, 0, top + 70); sh.addColorStop(0, "rgba(20,50,40,0.55)"); sh.addColorStop(1, "rgba(20,50,40,0)");
  x.fillStyle = sh; x.fillRect(cx - w * 1.2, top - 10, w * 2.4, 80);
  // kilau: oval besar + kecil + titik
  x.fillStyle = "rgba(255,255,255,0.95)";
  x.beginPath(); x.ellipse(ix + s * 26, iy - 38, 19, 25, s * 0.35, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.ellipse(ix - s * 24, iy + 38, 9, 11, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = "rgba(255,255,255,0.7)"; x.beginPath(); x.arc(ix - s * 30, iy - 30, 5, 0, Math.PI * 2); x.fill();
  x.restore();
  // garis bulu mata atas: tebal di luar, menipis di dalam, sayap lentik
  x.fillStyle = LASH;
  x.beginPath();
  x.moveTo(cx - s * w * 1.04, cy + 8);
  x.bezierCurveTo(cx - s * w * 0.78, top - 16, cx + s * w * 0.5, top - 30, cx + s * w * 1.12, cy - h * 0.34);
  x.lineTo(cx + s * w * 1.36, cy - h * 0.52);   // sayap luar
  x.lineTo(cx + s * w * 1.18, cy - h * 0.2);
  x.bezierCurveTo(cx + s * w * 0.5, top - 6, cx - s * w * 0.72, top + 2, cx - s * w * 1.0, cy + 10);
  x.closePath(); x.fill();
  x.strokeStyle = LASH; x.lineCap = "round"; x.lineWidth = 7;
  for (let k = 0; k < (ST.male || ST.leaf ? 0 : 3); k++) { const bx = cx + s * w * (0.55 + k * 0.2), by = top - 14 + k * 14; x.beginPath(); x.moveTo(bx, by + 6); x.quadraticCurveTo(bx + s * 18, by - 10, bx + s * (30 + k * 6), by - 16 + k * 4); x.stroke(); }
  // lipatan kelopak
  x.strokeStyle = "rgba(170,120,110,0.55)"; x.lineWidth = 4;
  x.beginPath(); x.moveTo(cx - s * w * 0.6, top - 34); x.quadraticCurveTo(cx + s * w * 0.2, top - 56, cx + s * w * 0.95, top - 24); x.stroke();
  // bulu mata bawah tipis
  x.strokeStyle = LASH2; x.lineWidth = 4;
  x.beginPath(); x.moveTo(cx + s * w * 0.85, cy + h * 0.2); x.quadraticCurveTo(cx + s * w * 0.4, bot + 4, cx - s * w * 0.1, bot - 2); x.stroke();
  x.restore();
}
function paint(closed: boolean, st: FaceStyle = RUKKHA_STYLE) {
  ST = st;
  const c = document.createElement("canvas"); c.width = c.height = S;
  const x = c.getContext("2d")!;
  x.clearRect(0, 0, S, S);
  // rona pipi lembut + garis malu tipis
  for (const s of [-1, 1]) {
    const bx = px(s * 0.078), by = py(-0.042);
    const bg = x.createRadialGradient(bx, by, 4, bx, by, 95); bg.addColorStop(0, `rgba(255,160,165,${ST.blush})`); bg.addColorStop(1, "rgba(255,160,160,0)");
    x.fillStyle = bg; x.beginPath(); x.ellipse(bx, by, 100, 62, 0, 0, Math.PI * 2); x.fill();

  }
  // mata (karakter menghadap +Z → x positif tampil di kanan layar)
  for (const s of [-1, 1]) eye(x, px(s * (ST.ex ?? 0.056)), py(ST.ey ?? -0.004), s, closed);
  // alis tipis putih-keperakan melengkung lembut
  for (const s of [-1, 1]) {
    x.strokeStyle = ST.brow; x.lineCap = "round"; x.lineWidth = ST.male ? 13 : 10;
    // pria: alis lurus tegas sedikit menukik ke dalam; wanita: melengkung lembut
    if (ST.male) { x.beginPath(); x.moveTo(px(s * 0.024), py(0.05)); x.quadraticCurveTo(px(s * 0.06), py(0.066), px(s * 0.098), py(0.06)); x.stroke(); }
    else { x.beginPath(); x.moveTo(px(s * 0.026), py(0.044)); x.quadraticCurveTo(px(s * 0.058), py(0.06), px(s * 0.09), py(0.047)); x.stroke(); }
    x.strokeStyle = ST.brow2; x.lineWidth = 4; x.stroke();
  }
  // hidung: bayangan kecil lembut
  x.strokeStyle = ST.male ? "rgba(205,140,125,0.7)" : "rgba(214,156,142,0.55)"; x.lineWidth = ST.male ? 5 : 4; x.lineCap = "round";
  if (ST.male) { x.beginPath(); x.moveTo(px(0.004), py(-0.036)); x.quadraticCurveTo(px(-0.002), py(-0.046), px(-0.006), py(-0.05)); x.stroke(); }
  else { x.beginPath(); x.moveTo(px(0.003), py(-0.042)); x.quadraticCurveTo(px(-0.001), py(-0.049), px(-0.004), py(-0.052)); x.stroke(); }
  x.fillStyle = "rgba(255,255,255,0.5)"; x.beginPath(); x.ellipse(px(0.002), py(-0.03), 5, 9, 0, 0, Math.PI * 2); x.fill();
  // senyum lembut tertutup
  x.strokeStyle = ST.mouth; x.lineWidth = 5;
  if (ST.male) { // senyum miring percaya diri khas Vanitas
    x.beginPath(); x.moveTo(px(-0.016), py(-0.084)); x.quadraticCurveTo(px(0.002), py(-0.088), px(0.018), py(-0.078)); x.stroke();
    x.strokeStyle = "rgba(220,140,140,0.5)"; x.lineWidth = 4;
    x.beginPath(); x.moveTo(px(-0.008), py(-0.094)); x.quadraticCurveTo(px(0), py(-0.097), px(0.008), py(-0.094)); x.stroke();
  } else {
    // REVISI v16: bibir kecil lembut tersenyum tipis — bibir bawah merah muda pucat + kilau kecil, sudut bibir naik
    const lg = x.createRadialGradient(px(0), py(-0.088), 2, px(0), py(-0.088), 30); lg.addColorStop(0, "rgba(236,150,150,0.55)"); lg.addColorStop(1, "rgba(236,150,150,0)");
    x.fillStyle = lg; x.beginPath(); x.ellipse(px(0), py(-0.088), 30, 13, 0, 0, Math.PI * 2); x.fill();
    x.strokeStyle = "#c06f70"; x.lineWidth = 4.5;
    x.beginPath(); x.moveTo(px(-0.012), py(-0.08)); x.quadraticCurveTo(px(0), py(-0.0865), px(0.012), py(-0.08)); x.stroke();
    x.lineWidth = 3; x.beginPath(); x.moveTo(px(-0.012), py(-0.08)); x.lineTo(px(-0.0138), py(-0.0786)); x.moveTo(px(0.012), py(-0.08)); x.lineTo(px(0.0138), py(-0.0786)); x.stroke();
    x.fillStyle = "rgba(255,255,255,0.55)"; x.beginPath(); x.ellipse(px(0.002), py(-0.0905), 7, 3, 0, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/** Telinga elf panjang berbentuk daun (tebal, halus), menunjuk ke belakang-atas. */
function elfEar() {
  const sh = new THREE.Shape();
  sh.moveTo(0, -0.032);
  sh.bezierCurveTo(0.05, -0.04, 0.11, -0.012, 0.17, 0.045);
  sh.bezierCurveTo(0.12, 0.035, 0.06, 0.04, 0.012, 0.034);
  sh.bezierCurveTo(-0.006, 0.01, -0.006, -0.015, 0, -0.032);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 4, curveSegments: 24 });
  g.translate(0, 0, -0.004); g.computeVertexNormals();
  return g;
}

export interface RukkhaFace { setBlink(open: boolean): void; setVisible(v: boolean): void }
/** Tengkorak HD halus (segmen tinggi) + telinga elf berbentuk daun, ditambahkan ke PB kepala (material toon + garis tinta). */
export function addRukkhaSkull(hd: PB, skin: number, ears = true, earScale = 0.72, slim: SkullShape = false) {
  hd.add(skullGeometry(slim), skin);
  if (!ears) return hd;
  const eg = elfEar();
  // shape +X = arah ujung telinga → diputar ke luar-belakang-atas
  // REVISI v15: skala telinga bisa diatur (Rukkhadevata baru: telinga elf ramping, lebih kecil & lebih menempel)
  const ez = earScale < 0.6 ? 0.42 : 0.22, ey = earScale < 0.6 ? 1.05 : 0.85;
  hd.add(eg, skin, [0.14, 0.0, -0.012], [0, ey, ez], earScale).add(eg.clone(), skin, [-0.14, 0.0, -0.012], [0, Math.PI - ey, ez], earScale);
  return hd;
}
/** Decal wajah HD (terbuka & terpejam untuk kedip) diproyeksikan ke permukaan tengkorak. */
export function addRukkhaFace(head: THREE.Object3D, st: FaceStyle = RUKKHA_STYLE): RukkhaFace {
  const geo = decalGeometry(st.male ? "male" : true);
  const mk = (closed: boolean) => {
    const m = new THREE.MeshBasicMaterial({ map: paint(closed, st), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const me = new THREE.Mesh(geo, m); me.renderOrder = 2; me.userData["noOutline"] = true; head.add(me); return me;
  };
  const open = mk(false), shut = mk(true); shut.visible = false;
  let vis = true, op = true;
  return {
    setBlink(o: boolean) { op = o; open.visible = vis && o; shut.visible = vis && !o; },
    setVisible(v: boolean) { vis = v; open.visible = v && op; shut.visible = v && !op; },
  };
}