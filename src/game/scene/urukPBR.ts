// Source path: src/game/scene/urukPBR.ts

// REVISI URUK HD v6 — MATERIAL PBR HD KOMPLEKS ISTANA (istana-ziggurat, aula singgasana, Kuil Agung Anu, taman gantung).
// Semua tekstur dibuat PROSEDURAL (DataTexture, tanpa file gambar) & berulang mulus:
//  - bata terakota/burnt sienna (bata satu-satu, nat cekung, variasi warna, aus & gompal alami)
//  - balok sandstone (fondasi, lis) — ukuran balok bervariasi, lapisan sedimen, butir halus
//  - batu kapur krem (tiang & ornamen) — urat halus, pori, sambungan drum tiang
//  - bata glasir lazuardi + PANEL GLASIR bermotif roset, zigzag & gerigi Mesopotamia
//  - emas tua bertempa berukir (metalik) & perunggu gelap berpatina (metalik)
//  - paving sandstone tak beraturan (lantai, pelataran, anak tangga) & kayu cedar (pintu)
//  - relief singa & banteng timbul di atas glasir lazuardi
// Tiap material = map warna + NORMAL MAP + ROUGHNESS(/METALNESS) MAP. UV diproyeksikan per muka di sumbu kota
// (f, y, s) dalam METER → bata menyambung antar balok & kepadatan detail sama di semua ukuran bangunan.
// Geometri dikumpulkan per material lalu digabung → 1 draw call per material (hemat untuk HP).
// Resolusi tekstur mengikuti kualitas grafis (1024 / 512 / 256).
import * as THREE from "three";
import * as W from "../urukWorld";
import type { V3 } from "./builders";

const PI = Math.PI;
export type PK =
  | "brick"
  | "sand"
  | "lime"
  | "lapis"
  | "glaze"
  | "gold"
  | "bronze"
  | "pave"
  | "cedar"
  | "relief"
  | "reliefB"
  | "plant";
interface Spec {
  /** meter per satu ulangan tekstur */
  tile: number;
  big: boolean;
  normal: number;
  metal: number;
  env: number;
}
const SPEC: Record<PK, Spec> = {
  brick: { tile: 3.2, big: true, normal: 1.1, metal: 0, env: 0.15 },
  sand: { tile: 4, big: true, normal: 1.0, metal: 0, env: 0.15 },
  lime: { tile: 2.5, big: false, normal: 0.7, metal: 0, env: 0.25 },
  lapis: { tile: 2, big: true, normal: 0.9, metal: 0, env: 0.9 },
  glaze: { tile: 2, big: true, normal: 0.9, metal: 0, env: 0.9 },
  gold: { tile: 1.2, big: false, normal: 0.8, metal: 1, env: 1.25 },
  bronze: { tile: 1.2, big: false, normal: 0.8, metal: 0.8, env: 0.8 },
  pave: { tile: 6, big: true, normal: 1.0, metal: 0, env: 0.05 },
  cedar: { tile: 2, big: false, normal: 0.8, metal: 0, env: 0.2 },
  relief: { tile: 1, big: false, normal: 1.6, metal: 0, env: 0.9 },
  reliefB: { tile: 1, big: false, normal: 1.6, metal: 0, env: 0.9 },
  plant: { tile: 2, big: false, normal: 0.9, metal: 0, env: 0.1 },
};

// ------------------------------------------------------------------ derau berulang (tileable)
function hash(a: number, b: number, s: number) {
  const x = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453;
  return x - Math.floor(x);
}
function vn(x: number, y: number, p: number, s: number) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    xf = x - xi,
    yf = y - yi;
  const w = (v: number) => ((v % p) + p) % p;
  const u = xf * xf * (3 - 2 * xf),
    v = yf * yf * (3 - 2 * yf);
  const a = hash(w(xi), w(yi), s),
    b = hash(w(xi + 1), w(yi), s),
    c = hash(w(xi), w(yi + 1), s),
    d = hash(w(xi + 1), w(yi + 1), s);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}
/** fbm berulang: x,y dalam [0,1) → periode p0 sel pada oktaf pertama */
function fbm(x: number, y: number, p0: number, oct: number, s: number) {
  let a = 0.5,
    t = 0,
    n = 0,
    p = p0;
  for (let i = 0; i < oct; i++) {
    t += a * vn(x * p, y * p, p, s + i * 13);
    n += a;
    a *= 0.5;
    p *= 2;
  }
  return t / n;
}
const sat = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a: number, b: number, x: number) => {
  const u = sat((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};
type RGB = [number, number, number];
const hex = (h: number): RGB => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix3 = (a: RGB, b: RGB, k: number): RGB => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

interface Buf {
  N: number;
  col: Float32Array; // rgb 0..255
  h: Float32Array; // tinggi 0..1
  rough: Float32Array; // 0..1
  metal: Float32Array; // 0..1
}
function buf(N: number): Buf {
  return {
    N,
    col: new Float32Array(N * N * 3),
    h: new Float32Array(N * N),
    rough: new Float32Array(N * N).fill(0.85),
    metal: new Float32Array(N * N),
  };
}
function setPx(B: Buf, i: number, c: RGB, h: number, r: number, m = 0) {
  B.col[i * 3] = c[0];
  B.col[i * 3 + 1] = c[1];
  B.col[i * 3 + 2] = c[2];
  B.h[i] = h;
  B.rough[i] = r;
  B.metal[i] = m;
}

// ------------------------------------------------------------------ POLA DASAR: bata / balok (dipakai beberapa material)
/** sel bata: kolom cols, baris rows, ikatan setengah bata. Hasil: indeks bata unik, jarak ke tepi (px), u/v lokal */
function brickCell(x: number, y: number, N: number, cols: number, rows: number) {
  const bh = N / rows,
    bw = N / cols;
  const row = Math.floor(y / bh);
  const off = row % 2 ? 0.5 : 0;
  const cx = x / bw + off;
  const col = ((Math.floor(cx) % cols) + cols) % cols;
  const u = cx - Math.floor(cx),
    v = y / bh - row;
  const e = Math.min(Math.min(u, 1 - u) * bw, Math.min(v, 1 - v) * bh);
  return { id: row * 97 + col, row, col, u, v, e, bw, bh };
}
/** baris balok dengan lebar acak (sandstone/paving): batas balok per baris, berulang mulus */
function blockRows(rows: number, minW: number, maxW: number, seed: number) {
  const out: number[][] = [];
  for (let r = 0; r < rows; r++) {
    const cuts: number[] = [0];
    let x = 0,
      k = 0;
    while (x < 1) {
      const w = minW + (maxW - minW) * hash(r, k++, seed);
      x += w;
      if (1 - x < minW * 0.6) break;
      cuts.push(x);
    }
    cuts.push(1);
    const sh = hash(r, 99, seed);
    out.push(cuts.map((c) => c + sh)); // geser per baris
  }
  return out;
}
function blockCell(x: number, y: number, N: number, rows: number, R: number[][]) {
  const bh = N / rows,
    row = Math.floor(y / bh),
    cuts = R[row]!;
  let u = x / N;
  const sh = cuts[0]!;
  u = (((u - sh) % 1) + 1) % 1;
  let k = 0;
  while (k < cuts.length - 2 && cuts[k + 1]! - sh <= u) k++;
  const a = cuts[k]! - sh,
    b = cuts[k + 1]! - sh;
  const du = Math.min(u - a, b - u) * N,
    v = y / bh - row;
  const e = Math.min(du, Math.min(v, 1 - v) * bh);
  return { id: row * 131 + k, row, e, u: (u - a) / (b - a), v, w: (b - a) * N, bh };
}

// ------------------------------------------------------------------ GENERATOR TIAP MATERIAL
function genBrick(N: number): Buf {
  const B = buf(N);
  const PAL = [0xb0603a, 0x9c4f2e, 0xc07448, 0x8a4428, 0xa95a34, 0xc68052].map(hex);
  const MORT: RGB = hex(0x9c8566);
  const m = Math.max(1.2, N / 420),
    bev = Math.max(1.5, N / 300);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x,
        c = brickCell(x, y, N, 8, 24);
      const hb = hash(c.id, 3, 1),
        hb2 = hash(c.id, 7, 2);
      const g = fbm(x / N, y / N, 16, 4, 5),
        fine = vn((x / N) * 128, (y / N) * 128, 128, 9);
      // gompal di sudut bata (aus alami)
      const chip = hb2 > 0.82 ? smooth(0.62, 0.92, fbm(x / N, y / N, 48, 2, c.id % 7)) * 0.6 : 0;
      if (c.e < m + chip * 4) {
        const n = vn((x / N) * 200, (y / N) * 200, 200, 4);
        setPx(B, i, mix3(MORT, [70, 58, 45], 0.25 + n * 0.3), 0.12 + n * 0.08, 0.97);
        continue;
      }
      let col = mix3(PAL[Math.floor(hb * PAL.length)]!, PAL[Math.floor(hb2 * PAL.length)]!, 0.35);
      col = mix3(col, [60, 34, 22], (g - 0.45) * 0.55 + (1 - c.v) * 0.04);
      col = mix3(col, [214, 182, 140], hb2 > 0.9 ? 0.25 : smooth(0.66, 0.9, g) * 0.18); // debu/garam
      const dk = 0.88 + fine * 0.2;
      col = [col[0] * dk, col[1] * dk, col[2] * dk];
      const hgt = 0.55 + 0.4 * smooth(m, m + bev, c.e) + (fine - 0.5) * 0.1 + (g - 0.5) * 0.12;
      setPx(B, i, col, hgt, 0.82 + fine * 0.14);
    }
  return B;
}
function genSand(N: number): Buf {
  const B = buf(N);
  const R = blockRows(8, 0.18, 0.36, 21);
  const BASE: RGB = hex(0xd8ad72),
    DARK: RGB = hex(0xa87a48),
    LIGHT: RGB = hex(0xebc890);
  const m = Math.max(1, N / 512);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x,
        c = blockCell(x, y, N, 8, R);
      const hb = hash(c.id, 1, 3);
      const layer = 0.5 + 0.5 * Math.sin((y / N) * PI * 2 * 40 + fbm(x / N, y / N, 8, 3, 2) * 6);
      const g = fbm(x / N, y / N, 24, 4, 7),
        fine = vn((x / N) * 256, (y / N) * 256, 256, 3);
      if (c.e < m) {
        setPx(B, i, mix3(DARK, [90, 74, 52], 0.4), 0.15, 0.95);
        continue;
      }
      let col = mix3(BASE, hb < 0.5 ? DARK : LIGHT, Math.abs(hb - 0.5) * 0.7);
      col = mix3(col, DARK, layer * 0.12 + (g - 0.5) * 0.4);
      const dk = 0.9 + fine * 0.18;
      col = [col[0] * dk, col[1] * dk, col[2] * dk];
      // bekas pahat (goresan diagonal halus)
      const chisel = Math.abs(Math.sin(((x + y * 0.6) / N) * PI * 2 * 90 + hb * 20)) * 0.04;
      const hgt =
        0.6 + 0.3 * smooth(m, m + N / 200, c.e) + (g - 0.5) * 0.14 + chisel + (fine - 0.5) * 0.05;
      setPx(B, i, col, hgt, 0.88 + fine * 0.1);
    }
  return B;
}
function genLime(N: number): Buf {
  const B = buf(N);
  const BASE: RGB = hex(0xefdab2),
    VEIN: RGB = hex(0xb8a682);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x,
        u = x / N,
        v = y / N;
      const g = fbm(u, v, 8, 5, 11);
      const vein = Math.pow(1 - Math.abs(Math.sin((u * 3 + v * 2 + g * 3.2) * PI * 2)), 14);
      const pore = vn(u * 320, v * 320, 320, 5) > 0.9 ? 1 : 0;
      const joint =
        Math.min(v, 1 - v) * N < Math.max(1, N / 512) ||
        Math.abs(v - 0.5) * N < Math.max(1, N / 512)
          ? 1
          : 0;
      let col = mix3(BASE, VEIN, vein * 0.45 + (g - 0.5) * 0.25 + joint * 0.5);
      col = mix3(col, [120, 100, 78], pore * 0.35);
      setPx(B, i, col, 0.6 + (g - 0.5) * 0.08 - pore * 0.12 - joint * 0.35, 0.55 + g * 0.2);
    }
  return B;
}
/** bata glasir lazuardi (dipakai juga sebagai dasar panel & relief) */
function lapisPx(x: number, y: number, N: number) {
  const c = brickCell(x, y, N, 6, 18);
  const hb = hash(c.id, 5, 8),
    sheen = vn((x / N) * 64, (y / N) * 64, 64, 2);
  const PAL: RGB[] = [hex(0x1f3d9e), hex(0x2a52b8), hex(0x18338a), hex(0x2447a6)];
  let col = mix3(PAL[Math.floor(hb * 4)]!, PAL[(Math.floor(hb * 4) + 1) % 4]!, sheen * 0.4);
  col = mix3(col, [120, 150, 220], smooth(0.75, 1, sheen) * 0.15); // kilap glasir
  const m = Math.max(1, N / 512);
  if (c.e < m) return { col: hex(0x262a30), h: 0.15, r: 0.92 };
  const pillow = smooth(m, m + N / 160, c.e);
  return { col, h: 0.5 + pillow * 0.4 + sheen * 0.03, r: 0.2 + sheen * 0.12 };
}
function genLapis(N: number): Buf {
  const B = buf(N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const p = lapisPx(x, y, N);
      setPx(B, y * N + x, p.col, p.h, p.r);
    }
  return B;
}
/** PANEL GLASIR: roset putih-kuning, pita zigzag emas & gerigi bertingkat di atas bata lazuardi */
function genGlaze(N: number): Buf {
  const B = buf(N);
  const WH: RGB = hex(0xf1e8d2),
    YL: RGB = hex(0xe2b048),
    OR: RGB = hex(0xc8782e);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = x / N,
        v = y / N;
      const p = lapisPx(x, y, N);
      let col = p.col,
        h = p.h,
        r = p.r;
      // pita roset atas & bawah (8 roset per ulangan)
      for (const vc of [0.12, 0.88]) {
        if (Math.abs(v - vc) < 0.1) {
          const cu = (Math.floor(u * 8) + 0.5) / 8,
            dx = (u - cu) * 8,
            dy = ((v - vc) * 8) / 1,
            rr = Math.hypot(dx, dy),
            a = Math.atan2(dy, dx);
          const petal = rr < 0.42 * (0.72 + 0.28 * Math.cos(a * 8)) ? 1 : 0;
          if (rr < 0.13) {
            col = YL;
            h = 0.95;
            r = 0.25;
          } else if (petal) {
            col = WH;
            h = 0.85 - rr * 0.4;
            r = 0.22;
          } else if (rr < 0.48 && rr > 0.44) {
            col = YL;
            h = 0.8;
          }
        }
        if (Math.abs(Math.abs(v - vc) - 0.105) < 0.008) {
          col = YL;
          h = 0.82;
          r = 0.3;
        } // garis emas tepi pita
      }
      // zigzag emas di tengah
      const zz = Math.abs(((u * 12) % 1) - 0.5) * 2,
        zy = 0.5 + (zz - 0.5) * 0.12;
      if (Math.abs(v - zy) < 0.018) {
        col = YL;
        h = 0.85;
        r = 0.28;
      }
      if (Math.abs(v - zy - 0.05) < 0.01 || Math.abs(v - zy + 0.05) < 0.01) {
        col = WH;
        h = 0.8;
      }
      // gerigi bertingkat (merlon) kecil di atas & bawah zigzag
      const mu = (u * 16) % 1;
      if ((v > 0.32 && v < 0.36 && mu < 0.5) || (v > 0.36 && v < 0.38 && mu > 0.15 && mu < 0.35)) {
        col = OR;
        h = 0.8;
      }
      if ((v < 0.68 && v > 0.64 && mu < 0.5) || (v < 0.64 && v > 0.62 && mu > 0.15 && mu < 0.35)) {
        col = OR;
        h = 0.8;
      }
      setPx(B, y * N + x, col, h, r);
    }
  return B;
}
function genGold(N: number): Buf {
  const B = buf(N);
  const G1: RGB = hex(0xe0b04e),
    G2: RGB = hex(0xa87424),
    G3: RGB = hex(0xf4d27a);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = x / N,
        v = y / N;
      const hm = fbm(u, v, 20, 3, 31),
        fine = vn(u * 180, v * 180, 180, 4);
      // ukiran: pita chevron & garis sejajar
      const ch = Math.abs(((u * 6 + Math.abs(((v * 6) % 1) - 0.5)) % 1) - 0.5);
      const groove =
        smooth(0.03, 0.0, Math.abs(ch - 0.25)) * (Math.abs(((v * 3) % 1) - 0.5) < 0.38 ? 1 : 0);
      const line = Math.abs(((v * 3) % 1) - 0.5) > 0.44 ? 1 : 0;
      let col = mix3(G1, hm > 0.5 ? G3 : G2, Math.abs(hm - 0.5) * 1.1);
      col = mix3(col, [70, 44, 14], groove * 0.55 + line * 0.35);
      setPx(
        B,
        y * N + x,
        col,
        0.6 + (hm - 0.5) * 0.35 - groove * 0.35 - line * 0.25 + fine * 0.03,
        0.22 + hm * 0.2 + groove * 0.3,
        1,
      );
    }
  return B;
}
function genBronze(N: number): Buf {
  const B = buf(N);
  const B1: RGB = hex(0x5e3c22),
    B2: RGB = hex(0x3a2414),
    PAT: RGB = hex(0x3f6b58);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = x / N,
        v = y / N;
      const hm = fbm(u, v, 16, 3, 41),
        pat = smooth(0.62, 0.78, fbm(u, v, 6, 4, 43));
      const stud = Math.hypot(((u * 6) % 1) - 0.5, ((v * 6) % 1) - 0.5) < 0.12 ? 1 : 0; // paku keling
      let col = mix3(B1, B2, hm);
      col = mix3(col, PAT, pat * 0.75);
      col = mix3(col, hex(0xb08040), stud * 0.6);
      setPx(
        B,
        y * N + x,
        col,
        0.5 + hm * 0.2 + stud * 0.35,
        0.4 + pat * 0.45 + hm * 0.1,
        1 - pat * 0.8,
      );
    }
  return B;
}
function genPave(N: number): Buf {
  const B = buf(N);
  const R = blockRows(6, 0.14, 0.32, 57);
  const BASE: RGB = hex(0xd2a46c),
    DK: RGB = hex(0xa07448),
    LT: RGB = hex(0xe2bc84);
  const m = Math.max(1.5, N / 340);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x,
        c = blockCell(x, y, N, 6, R);
      const hb = hash(c.id, 4, 9);
      const g = fbm(x / N, y / N, 18, 4, 3),
        fine = vn((x / N) * 300, (y / N) * 300, 300, 6);
      if (c.e < m) {
        setPx(B, i, mix3(DK, [70, 58, 40], 0.5), 0.1, 0.97);
        continue;
      }
      let col = mix3(BASE, hb < 0.5 ? DK : LT, Math.abs(hb - 0.5) * 0.8);
      col = mix3(col, DK, (g - 0.5) * 0.5);
      const dk = 0.9 + fine * 0.16;
      col = [col[0] * dk, col[1] * dk, col[2] * dk];
      const worn = smooth(m, m + N / 90, c.e);
      setPx(
        B,
        i,
        col,
        0.45 + worn * 0.45 + (g - 0.5) * 0.12 + (fine - 0.5) * 0.04,
        0.8 + fine * 0.15,
      );
    }
  return B;
}
function genCedar(N: number): Buf {
  const B = buf(N);
  const C1: RGB = hex(0x6a4428),
    C2: RGB = hex(0x3e2616);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = x / N,
        v = y / N;
      const plank = Math.floor(u * 6),
        pu = u * 6 - plank;
      const grain = 0.5 + 0.5 * Math.sin((pu * 9 + fbm(u, v, 4, 4, plank) * 8 + v * 2) * PI * 2);
      const gap = Math.min(pu, 1 - pu) < 0.025 ? 1 : 0;
      const col = mix3(mix3(C1, C2, grain * 0.5 + hash(plank, 1, 2) * 0.3), [20, 12, 6], gap * 0.8);
      setPx(B, y * N + x, col, 0.6 + grain * 0.08 - gap * 0.5, 0.7 + grain * 0.15);
    }
  return B;
}
function genPlant(N: number): Buf {
  const B = buf(N);
  const L1: RGB = hex(0x2f6a32),
    L2: RGB = hex(0x1d4a22),
    L3: RGB = hex(0x5a8e3e);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = x / N,
        v = y / N;
      const g = fbm(u, v, 24, 4, 61),
        leaf = vn(u * 96, v * 96, 96, 62);
      const col = mix3(mix3(L2, L1, g), L3, smooth(0.7, 0.95, leaf) * 0.6);
      setPx(B, y * N + x, col, 0.3 + leaf * 0.5 + g * 0.2, 0.85);
    }
  return B;
}
/** RELIEF singa (atas) & banteng (bawah) timbul berglasir kuning di atas bata lazuardi — 1 panel = 2:1 */
function genRelief(N: number, bull = false): Buf {
  const B = buf(N);
  const YL: RGB = hex(0xdaa548),
    YL2: RGB = hex(0xf0cf7a),
    WH: RGB = hex(0xf1e8d2);
  // bentuk hewan sebagai kumpulan elips (dalam koordinat panel 0..1, satu hewan per panel)
  type E = [number, number, number, number, number]; // cx, cy, rx, ry, rot
  const lion: E[] = [
    [0.47, 0.52, 0.27, 0.13, 0], // badan
    [0.72, 0.6, 0.11, 0.14, 0.2], // surai
    [0.82, 0.6, 0.07, 0.07, 0], // kepala
    [0.88, 0.57, 0.035, 0.025, 0], // moncong
    [0.3, 0.33, 0.035, 0.15, 0.15], // kaki belakang
    [0.4, 0.33, 0.035, 0.15, -0.15],
    [0.62, 0.33, 0.035, 0.15, 0.12],
    [0.71, 0.34, 0.035, 0.15, -0.1],
    [0.17, 0.62, 0.09, 0.02, 0.7], // ekor
    [0.1, 0.7, 0.03, 0.03, 0],
  ];
  const bullE: E[] = [
    [0.46, 0.52, 0.29, 0.15, 0], // badan
    [0.62, 0.62, 0.12, 0.12, 0], // punuk/bahu
    [0.8, 0.56, 0.075, 0.09, -0.3], // kepala
    [0.86, 0.72, 0.07, 0.016, 0.9], // tanduk
    [0.78, 0.74, 0.06, 0.014, -0.6],
    [0.3, 0.3, 0.045, 0.15, 0.1], // kaki
    [0.4, 0.3, 0.045, 0.15, -0.1],
    [0.6, 0.3, 0.045, 0.15, 0.08],
    [0.69, 0.31, 0.045, 0.15, -0.08],
    [0.15, 0.5, 0.02, 0.14, 0.25], // ekor
  ];
  const ins = (es: E[], x: number, y: number) => {
    let d = 0;
    for (const [cx, cy, rx, ry, ro] of es) {
      const dx = x - cx,
        dy = y - cy,
        c = Math.cos(ro),
        s = Math.sin(ro);
      const qx = (dx * c + dy * s) / rx,
        qy = (-dx * s + dy * c) / ry;
      d = Math.max(d, 1 - Math.hypot(qx, qy));
    }
    return d; // >0 di dalam
  };
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = x / N,
        v = y / N;
      const p = lapisPx(x * 2, y * 2, N * 2);
      let col = p.col,
        h = p.h * 0.6,
        r = p.r;
      // bingkai roset atas/bawah
      if (v > 0.9 || v < 0.1) {
        const vc = v > 0.5 ? 0.95 : 0.05,
          cu = (Math.floor(u * 10) + 0.5) / 10,
          rr = Math.hypot((u - cu) * 10, (v - vc) * 10 * 1),
          a = Math.atan2(v - vc, u - cu);
        if (rr < 0.4 * (0.75 + 0.25 * Math.cos(a * 8))) {
          col = rr < 0.12 ? YL : WH;
          h = 0.75;
        }
      }
      const d = ins(bull ? bullE : lion, u, (v - 0.1) / 0.8);
      if (d > 0) {
        const dome = Math.sqrt(sat(d * 3));
        col = mix3(YL, YL2, dome * 0.5 + fbm(u, v, 30, 2, 5) * 0.2);
        h = 0.55 + dome * 0.45;
        r = 0.3;
        // surai bergaris
        if (!bull && Math.hypot(u - 0.72, (v - 0.1) / 0.8 - 0.6) < 0.13)
          col = mix3(
            col,
            hex(0xb07a2a),
            (Math.sin(Math.atan2(v - 0.58, u - 0.72) * 14) * 0.5 + 0.5) * 0.4,
          );
      }
      setPx(B, y * N + x, col, h, r);
    }
  return B;
}

const GEN: Record<PK, (N: number) => Buf> = {
  brick: genBrick,
  sand: genSand,
  lime: genLime,
  lapis: genLapis,
  glaze: genGlaze,
  gold: genGold,
  bronze: genBronze,
  pave: genPave,
  cedar: genCedar,
  relief: (N) => genRelief(N),
  reliefB: (N) => genRelief(N, true),
  plant: genPlant,
};

// ------------------------------------------------------------------ Buf → DataTexture (warna sRGB, normal, roughness/metalness)
function tex(data: Uint8Array, N: number, srgb: boolean) {
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
function toTextures(B: Buf, strength: number) {
  const N = B.N,
    col = new Uint8Array(N * N * 4),
    nor = new Uint8Array(N * N * 4);
  const H = (x: number, y: number) => B.h[((y + N) % N) * N + ((x + N) % N)]!;
  const k = strength * (N / 256);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      col[i * 4] = Math.min(255, B.col[i * 3]!);
      col[i * 4 + 1] = Math.min(255, B.col[i * 3 + 1]!);
      col[i * 4 + 2] = Math.min(255, B.col[i * 3 + 2]!);
      col[i * 4 + 3] = 255;
      const dx = (H(x + 1, y) - H(x - 1, y)) * k,
        dy = (H(x, y + 1) - H(x, y - 1)) * k;
      const l = Math.hypot(dx, dy, 1);
      nor[i * 4] = ((-dx / l) * 0.5 + 0.5) * 255;
      nor[i * 4 + 1] = ((-dy / l) * 0.5 + 0.5) * 255;
      nor[i * 4 + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      nor[i * 4 + 3] = 255;
    }
  // roughness (G) & metalness (B) setengah resolusi
  const M = Math.max(4, N >> 1),
    orm = new Uint8Array(M * M * 4);
  for (let y = 0; y < M; y++)
    for (let x = 0; x < M; x++) {
      const j = y * M + x,
        i = Math.min(N - 1, y * 2) * N + Math.min(N - 1, x * 2);
      orm[j * 4] = 255;
      orm[j * 4 + 1] = sat(B.rough[i]!) * 255;
      orm[j * 4 + 2] = sat(B.metal[i]!) * 255;
      orm[j * 4 + 3] = 255;
    }
  return { map: tex(col, N, true), normal: tex(nor, N, false), orm: tex(orm, M, false) };
}

// ------------------------------------------------------------------ peta lingkungan malam (pantulan emas, perunggu & glasir)
let _env: THREE.DataTexture | null = null;
function nightEnv() {
  if (_env) return _env;
  const Wd = 256,
    Ht = 128,
    d = new Uint8Array(Wd * Ht * 4);
  for (let y = 0; y < Ht; y++)
    for (let x = 0; x < Wd; x++) {
      const v = y / (Ht - 1),
        el = (v - 0.5) * PI; // -π/2 (bawah) .. π/2 (atas)
      let c: RGB;
      if (el > 0) c = mix3(hex(0x2a3a7a), hex(0x070b22), smooth(0, 0.9, el));
      else c = mix3(hex(0x6a4a2a), hex(0x2a1c12), smooth(0, -0.8, el));
      // pita cahaya obor kota di cakrawala (hangat)
      const band = Math.exp(-((el / 0.12) ** 2));
      c = mix3(c, hex(0xffb050), band * (0.55 + 0.45 * Math.max(0, Math.sin((x / Wd) * PI * 14))));
      // langit bulan keperakan
      const mx = Math.exp(-(((x / Wd - 0.3) * 18) ** 2) - ((el - 0.6) * 9) ** 2);
      c = mix3(c, [235, 240, 255], mx);
      const i = (y * Wd + x) * 4;
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = 255;
    }
  const t = new THREE.DataTexture(d, Wd, Ht, THREE.RGBAFormat);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  _env = t;
  return t;
}

// ------------------------------------------------------------------ material (sekali per kualitas)
const _mats = new Map<string, THREE.MeshStandardMaterial>();
/** ukuran tekstur menurut kualitas grafis */
export function pbrSize(detail: number, big: boolean) {
  if (detail >= 0.85) return big ? 1024 : 512;
  if (detail >= 0.6) return 512;
  return big ? 256 : 256;
}
export function pbrMaterial(k: PK, detail: number) {
  const N = pbrSize(detail, SPEC[k].big),
    key = `${k}:${N}`;
  const hit = _mats.get(key);
  if (hit) return hit;
  const sp = SPEC[k],
    T = toTextures(GEN[k](N), sp.normal);
  const m = new THREE.MeshStandardMaterial({
    map: T.map,
    normalMap: T.normal,
    normalScale: new THREE.Vector2(sp.normal, sp.normal),
    roughnessMap: T.orm,
    roughness: 1,
    metalnessMap: sp.metal > 0 ? T.orm : null,
    metalness: sp.metal,
    vertexColors: true,
    envMap: nightEnv(),
    envMapIntensity: sp.env,
    side: k === "relief" ? THREE.DoubleSide : THREE.FrontSide,
  });
  if (k === "gold") m.emissive.setHex(0x2a1804); // kilau hangat emas tetap terbaca di malam hari
  m.name = `uruk-pbr-${k}`;
  _mats.set(key, m);
  return m;
}

// ------------------------------------------------------------------ KIT: kumpulkan geometri per material + UV proyeksi meter
const _m4 = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _v = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _c = new THREE.Color();
const ZV: V3 = [0, 0, 0];
export class PBRKit {
  lists = new Map<PK, THREE.BufferGeometry[]>();
  constructor(public detail: number) {}
  /** tambahkan geometri: warna = tint (dikalikan tekstur), p/r/s seperti put(); keepUV = pakai UV asli geometri */
  add(
    k: PK,
    geo: THREE.BufferGeometry,
    tint: number,
    p: V3 = ZV,
    r: V3 = ZV,
    s: V3 | number = 1,
    keepUV = false,
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    geo.dispose();
    if (typeof s === "number") _s.set(s, s, s);
    else _s.set(s[0], s[1], s[2]);
    g.applyMatrix4(
      _m4.compose(_v.set(p[0], p[1], p[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s),
    );
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    const pos = g.getAttribute("position") as THREE.BufferAttribute,
      n = pos.count;
    _c.set(tint);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      col[i * 3] = _c.r;
      col[i * 3 + 1] = _c.g;
      col[i * 3 + 2] = _c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    if (!keepUV || !g.getAttribute("uv"))
      g.setAttribute("uv", new THREE.BufferAttribute(projUV(pos, SPEC[k].tile), 2));
    for (const key of Object.keys(g.attributes))
      if (key !== "position" && key !== "normal" && key !== "color" && key !== "uv")
        g.deleteAttribute(key);
    let L = this.lists.get(k);
    if (!L) this.lists.set(k, (L = []));
    L.push(g);
  }
  /** gabungkan & pasang ke group → 1 mesh per material */
  build(group: THREE.Group) {
    const out: THREE.Mesh[] = [];
    for (const [k, L] of this.lists) {
      if (!L.length) continue;
      const m = new THREE.Mesh(mergeUV(L), pbrMaterial(k, this.detail));
      m.name = `uruk-pbr-${k}`;
      group.add(m);
      out.push(m);
    }
    this.lists.clear();
    return out;
  }
}
/** UV proyeksi kotak per segitiga di sumbu kota (f, y, s), dalam satuan ulangan tekstur */
function projUV(pos: THREE.BufferAttribute, tile: number) {
  const n = pos.count,
    uv = new Float32Array(n * 2);
  const FX = W.FX,
    FZ = W.FZ,
    SX = W.SX,
    SZ = W.SZ;
  const lf = (i: number) => pos.getX(i) * FX + pos.getZ(i) * FZ,
    ls = (i: number) => pos.getX(i) * SX + pos.getZ(i) * SZ;
  for (let t = 0; t + 2 < n; t += 3) {
    const a = [lf(t), pos.getY(t), ls(t)],
      b = [lf(t + 1), pos.getY(t + 1), ls(t + 1)],
      c = [lf(t + 2), pos.getY(t + 2), ls(t + 2)];
    const e1 = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!],
      e2 = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
    const nf = Math.abs(e1[1]! * e2[2]! - e1[2]! * e2[1]!),
      ny = Math.abs(e1[2]! * e2[0]! - e1[0]! * e2[2]!),
      ns = Math.abs(e1[0]! * e2[1]! - e1[1]! * e2[0]!);
    for (let k = 0; k < 3; k++) {
      const q = k === 0 ? a : k === 1 ? b : c,
        i = t + k;
      if (ny >= nf && ny >= ns) {
        uv[i * 2] = q[2]! / tile;
        uv[i * 2 + 1] = q[0]! / tile;
      } else if (nf >= ns) {
        uv[i * 2] = q[2]! / tile;
        uv[i * 2 + 1] = q[1]! / tile;
      } else {
        uv[i * 2] = q[0]! / tile;
        uv[i * 2 + 1] = q[1]! / tile;
      }
    }
  }
  return uv;
}
function mergeUV(list: THREE.BufferGeometry[]) {
  let n = 0;
  for (const g of list) n += g.getAttribute("position").count;
  const P = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    C = new Float32Array(n * 3),
    U = new Float32Array(n * 2);
  let o = 0;
  for (const g of list) {
    const c = g.getAttribute("position").count;
    P.set(g.getAttribute("position").array as Float32Array, o * 3);
    N.set(g.getAttribute("normal").array as Float32Array, o * 3);
    C.set(g.getAttribute("color").array as Float32Array, o * 3);
    U.set(g.getAttribute("uv").array as Float32Array, o * 2);
    o += c;
    g.dispose();
  }
  list.length = 0;
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.BufferAttribute(P, 3));
  m.setAttribute("normal", new THREE.BufferAttribute(N, 3));
  m.setAttribute("color", new THREE.BufferAttribute(C, 3));
  m.setAttribute("uv", new THREE.BufferAttribute(U, 2));
  m.computeBoundingSphere();
  return m;
}
/** untuk tes: generator murni (tanpa GPU) — rata-rata warna tekstur */
export function pbrAverage(k: PK, N = 64): RGB {
  const B = GEN[k](N);
  let r = 0,
    g = 0,
    b = 0;
  for (let i = 0; i < N * N; i++) {
    r += B.col[i * 3]!;
    g += B.col[i * 3 + 1]!;
    b += B.col[i * 3 + 2]!;
  }
  return [r / (N * N), g / (N * N), b / (N * N)];
}