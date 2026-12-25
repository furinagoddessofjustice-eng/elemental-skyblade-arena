// FILE: src/game/scene/urukHarbor.ts  (salin SEMUA isi di bawah baris ini, Ctrl+A → Delete → tempel)
// Source path: src/game/scene/urukHarbor.ts
// REVISI v34 — PELABUHAN IKAN KECIL di tebing dalam Sungai Eufrat (antara Jembatan Utama & jembatan samping kanan):
//  dermaga batu berpaving + dinding penahan tebing, 2 dermaga kayu menjorok ke air (bisa diinjak), 2 lapak ikan beratap
//  kain bergaris lazuardi dengan ikan segar di meja, gudang ikan beratap alang-alang, rak jemur ikan, tumpukan peti &
//  keranjang ikan, tiang tambat, lentera dermaga, dan 2 perahu nelayan tertambat bermuatan ikan.
//  Tata letak & tabrakan: W.harborFrame() / W.harborFloor() (urukWorld.ts) — yang digambar = yang diinjak.
//  REVISI v35 — PELABUHAN BESAR HD dekat GERBANG SAMPING KANAN: dermaga batu 48 × 21.5 m berpaving, 5 dermaga kayu,
//  4 lapak ikan, gudang ikan + gudang garam/jaring, rumah juragan perahu, deretan lentera & anglo (terang saat malam),
//  6 perahu tertambat (5 perahu nelayan + 1 perahu layar berawak). BUG PERAHU TEMBUS PANDANG diperbaiki: lambung dulu
//  hanya SATU lapis bola (sisi dalam = sisi belakang → dibuang GPU pada material FrontSide → dari atas tampak air di
//  bawah perahu). Kini lambung 2 lapis (luar + dalam terbalik) + lantai papan + lis tebal → padat dari segala arah.
import * as THREE from "three";
import { cone, cyl, glowSprite, sph, type V3 } from "./builders";
import { addFire, merge, put, rng, triGeo } from "./oasisKit";
import * as W from "../urukWorld";
import { civicView } from "../urukCivic";
import { jobOpen, lightsOn } from "../urukSchedule";
import { sailCrew } from "./urukSailors";

const PI = Math.PI,
  TAU = PI * 2;
const { CY, CITY_ROT } = W;
const lam = () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

/** ikan kecil (badan elips + sirip ekor) — dipakai lapak, keranjang, perahu & rak jemur */
export function fishInto(L: THREE.BufferGeometry[], p: V3, yaw: number, s = 1, col = 0xb9c6cf, hang = false) {
  const rot: V3 = hang ? [PI / 2, yaw, 0] : [0, yaw, 0];
  put(L, sph(0.5, 8, 6), col, p, rot, [0.1 * s, 0.075 * s, 0.34 * s]);
  // ekor
  const c = Math.cos(yaw),
    sn = Math.sin(yaw);
  const tp: V3 = hang ? [p[0], p[1] + 0.19 * s, p[2]] : [p[0] - sn * 0.19 * s, p[1], p[2] - c * 0.19 * s];
  put(L, cone(0.06 * s, 0.12 * s, 4), 0x8a98a2, tp, hang ? [0, yaw, 0] : [PI / 2, yaw, 0], [1, 1, 0.35]);
}
/** REVISI v35: awak perahu / pekerja dermaga sederhana (badan, cawat, kepala, ikat kepala, lengan) — digabung ke geometri
 *  perahu layar & dermaga. pose: 0 berdiri, 1 duduk, 2 memegang kemudi/tali (lengan terangkat) */
export function crewInto(L: THREE.BufferGeometry[], p: V3, yaw: number, pose: 0 | 1 | 2 = 0, skin = 0x9a6a44, cloth = 0xe8dcc0, band = 0x2a5aa0) {
  const c = Math.cos(yaw),
    sn = Math.sin(yaw);
  const at = (lx: number, ly: number, lz: number): V3 => [p[0] + c * lx + sn * lz, p[1] + ly, p[2] - sn * lx + c * lz];
  const sit = pose === 1;
  const hip = sit ? 0.5 : 0.92;
  // kaki
  for (const sd of [-1, 1]) {
    if (sit) {
      put(L, cyl(0.07, 0.06, 0.48, 6), skin, at(sd * 0.11, hip - 0.02, 0.24), [PI / 2, yaw, 0]);
      put(L, cyl(0.06, 0.05, 0.46, 6), skin, at(sd * 0.11, 0.24, 0.48), [0, yaw, 0]);
    } else put(L, cyl(0.075, 0.06, 0.9, 6), skin, at(sd * 0.11, 0.45, 0), [0, yaw, 0]);
  }
  // cawat / rok kain
  put(L, cyl(0.2, 0.27, 0.42, 9), cloth, at(0, hip - 0.08, 0), [0, yaw, 0]);
  // badan & bahu
  put(L, cyl(0.2, 0.17, 0.6, 9), skin, at(0, hip + 0.42, 0), [0, yaw, 0], [1, 1, 0.75]);
  put(L, sph(0.16, 8, 6), skin, at(0, hip + 0.72, 0), [0, yaw, 0], [1.55, 0.6, 0.9]);
  // kepala, rambut & ikat kepala
  put(L, sph(0.13, 10, 8), skin, at(0, hip + 0.98, 0.01));
  put(L, new THREE.SphereGeometry(0.135, 10, 6, 0, TAU, 0, PI / 2), 0x1e1610, at(0, hip + 1.0, -0.01));
  put(L, cyl(0.137, 0.137, 0.045, 12), band, at(0, hip + 1.02, 0));
  // lengan
  for (const sd of [-1, 1]) {
    const up = pose === 2 && sd > 0;
    put(L, cyl(0.055, 0.05, 0.58, 6), skin, at(sd * 0.27, hip + (up ? 0.85 : 0.44), up ? 0.12 : 0.04), [up ? -0.9 : sit ? -0.6 : 0.05, yaw, sd * 0.12]);
  }
}
/** REVISI v36: LAMBUNG PERAHU HD (loft papan) — bukan lagi setengah bola. Haluan & buritan runcing yang meninggi,
 *  dasar sedikit melengkung (rocker), 6 lajur papan (strake) berselang warna + garis nat gelap, lis tepi (gunwale) tebal,
 *  lapis dalam (muka dibalik) dengan gading-gading gelap → padat dari segala arah, tanpa celah / z-fighting.
 *  Sumbu panjang = z (haluan +z), keel di y = keelY, sheer (bibir) = keelY + depth (+ rise di ujung). */
export function hullInto(
  L: THREE.BufferGeometry[],
  o: { halfL: number; beam: number; depth: number; rise: number; keelY: number; c1: number; c2: number; inner: number; rim: number; band?: number },
) {
  const NS = 30,
    NR = 18;
  const ws = (u: number) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.2)), 0.55);
  const sheer = (u: number) => o.keelY + o.depth + o.rise * u * u;
  const bottom = (u: number) => o.keelY + o.depth * 0.22 * Math.pow(Math.abs(u), 4);
  const C1 = new THREE.Color(o.c1),
    C2 = new THREE.Color(o.c2),
    CI = new THREE.Color(o.inner),
    CR = new THREE.Color(o.rim),
    CS = new THREE.Color(o.c2).multiplyScalar(0.55),
    CB = o.band !== undefined ? new THREE.Color(o.band) : null;
  /** titik penampang: a ∈ [−1, 1] (−1 bibir kiri, 0 lunas, 1 bibir kanan) */
  const pt = (u: number, a: number, inset: number): [number, number, number] => {
    const ph = (Math.abs(a) * PI) / 2,
      w = Math.max(0, o.beam * ws(u) - inset),
      yb = bottom(u) + inset * 0.9,
      yt = sheer(u) - inset * 0.2;
    return [Math.sign(a) * w * Math.sin(ph), yb + (yt - yb) * Math.pow(1 - Math.cos(ph), 0.85), u * o.halfL * (1 - inset * 0.15)];
  };
  const surf = (inset: number, flip: boolean, colAt: (i: number, j: number, v: number) => THREE.Color) => {
    const pos: number[] = [],
      col: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= NS; i++) {
      const u = -1 + (2 * i) / NS;
      for (let j = 0; j <= NR; j++) {
        const a = -1 + (2 * j) / NR;
        pos.push(...pt(u, a, inset));
        const c = colAt(i, j, Math.abs(a));
        col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < NS; i++)
      for (let j = 0; j < NR; j++) {
        const a0 = i * (NR + 1) + j,
          b0 = a0 + NR + 1;
        if (flip) idx.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0);
        else idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    put(L, g, 0);
  };
  const tmp = new THREE.Color();
  // luar: lajur papan berselang + nat gelap + pita warna di bawah bibir
  surf(0, false, (i, _j, v) => {
    const plank = Math.min(5, Math.floor(v * 6)),
      edge = Math.abs(v * 6 - Math.round(v * 6)) < 0.09 && v > 0.05 && v < 0.98;
    if (v > 0.93) return CR;
    if (CB && v > 0.83) return CB;
    if (edge) return CS;
    tmp.copy(plank % 2 ? C2 : C1).multiplyScalar(0.94 + ((i * 7 + plank * 3) % 5) * 0.025);
    return tmp;
  });
  // dalam: kayu gelap + gading-gading (rusuk) tiap 3 stasiun
  surf(0.07, true, (i) => (i % 3 === 0 && i > 1 && i < NS - 1 ? CS : CI));
  // lis tepi (gunwale): menutup bibir luar ↔ dalam + lis tebal di atasnya
  {
    const pos: number[] = [],
      col: number[] = [];
    for (const a of [-1, 1])
      for (let i = 0; i < NS; i++) {
        const u0 = -1 + (2 * i) / NS,
          u1 = -1 + (2 * (i + 1)) / NS;
        const p0 = pt(u0, a, 0),
          p1 = pt(u1, a, 0),
          q0 = pt(u0, a, 0.07),
          q1 = pt(u1, a, 0.07);
        const up = 0.05;
        const P0: [number, number, number] = [p0[0], p0[1] + up, p0[2]],
          P1: [number, number, number] = [p1[0], p1[1] + up, p1[2]],
          Q0: [number, number, number] = [q0[0], q0[1] + up, q0[2]],
          Q1: [number, number, number] = [q1[0], q1[1] + up, q1[2]];
        // atas
        pos.push(...P0, ...Q0, ...P1, ...Q0, ...Q1, ...P1);
        // sisi luar & dalam lis
        pos.push(...p0, ...P0, ...p1, ...P0, ...P1, ...p1);
        pos.push(...q0, ...q1, ...Q0, ...Q0, ...q1, ...Q1);
        for (let k = 0; k < 18; k++) col.push(CR.r, CR.g, CR.b);
      }
    put(L, triGeo(pos, col), 0);
  }
}
/** perahu nelayan Eufrat — REVISI v36: lambung papan HD (hullInto) + linggi haluan/buritan berukir melengkung, 3 bangku
 *  melintang (tempat awak DUDUK), lantai papan, dayung bersandar, tali tambat; deck = geladak rata (perahu pemain). */
export const FISH_BOAT = { keelY: -0.2, floorY: 0.14, benchY: 0.44, benches: [-1.9, -0.2, 1.5] as const };
export function fishingBoatGeo(withCargo = true, deck = false) {
  const L: THREE.BufferGeometry[] = [];
  const HULL = 0x8a5e34,
    HULL2 = 0x744c2a,
    TIE = 0x4a3018;
  const B = FISH_BOAT;
  hullInto(L, { halfL: 3.2, beam: 0.82, depth: 0.95, rise: 0.55, keelY: B.keelY, c1: HULL, c2: HULL2, inner: 0x5e3c20, rim: 0x4a2e16, band: 0x2a5aa0 });
  // lantai papan (5 bilah) mengikuti lebar lambung
  for (let k = -2; k <= 2; k++) put(L, new THREE.BoxGeometry(0.17, 0.04, 4.1 - Math.abs(k) * 0.7), k % 2 ? HULL2 : 0x7a5030, [k * 0.19, B.floorY, 0]);
  if (deck) {
    // geladak rata (setinggi bibir bangku) untuk perahu tumpangan pemain — papan melintang + lis
    for (let k = 0; k < 9; k++) {
      const z = -2.0 + k * 0.5,
        u = z / 3.2,
        hw = 0.82 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.2)), 0.55) * 0.9;
      put(L, new THREE.BoxGeometry(hw * 2, 0.05, 0.46), k % 2 ? 0xa07448 : 0x8a6440, [0, 0.475, z]);
    }
  }
  // linggi haluan & buritan: tiang lengkung berukir + cincin ikatan + ujung berbentuk kuncup
  for (const sd of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const e = k / 4;
      put(L, cyl(0.075 - e * 0.025, 0.085 - e * 0.025, 0.26, 7), 0x5a3a1e, [0, 1.05 + e * 0.5, sd * (3.05 + e * 0.32 - e * e * 0.12)], [sd * (0.5 - e * 0.45), 0, 0]);
    }
    put(L, sph(0.09, 8, 6), 0xc89a48, [0, 1.62, sd * 3.27]);
    for (let k = 0; k < 3; k++) put(L, new THREE.TorusGeometry(0.1, 0.022, 4, 10), TIE, [0, 1.05 + k * 0.16, sd * (3.02 + k * 0.07)], [PI / 2 + sd * 0.5, 0, 0]);
  }
  // bangku melintang (tempat duduk awak) + penyangga
  for (const z of B.benches) {
    const u = z / 3.2,
      hw = 0.82 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.2)), 0.55) * 0.93;
    put(L, new THREE.BoxGeometry(hw * 2, 0.06, 0.32), 0xa07448, [0, B.benchY, z]);
    put(L, new THREE.BoxGeometry(0.08, B.benchY - B.floorY, 0.08), 0x5a3a1e, [0, (B.benchY + B.floorY) / 2, z]);
  }
  // pengait dayung (tholepin) di bibir kedua sisi
  for (const sd of [-1, 1]) put(L, cyl(0.025, 0.025, 0.22, 5), 0x3a2414, [sd * 0.74, 0.86, -1.6]);
  if (withCargo) {
    // tumpukan jaring basah di haluan (bundel lipatan + pemberat batu)
    put(L, sph(0.42, 12, 8), 0x7a7258, [0.05, B.floorY + 0.14, 2.15], [0, 0, 0], [1.05, 0.38, 0.85]);
    for (let k = 0; k < 7; k++) put(L, sph(0.04, 5, 4), 0x5a5048, [Math.cos(k) * 0.35, B.floorY + 0.08, 2.15 + Math.sin(k) * 0.3]);
    // keranjang ikan + ikan di dasar perahu
    put(L, cyl(0.3, 0.24, 0.38, 12), 0xb08a50, [0.28, B.floorY + 0.19, -0.75]);
    put(L, cyl(0.27, 0.21, 0.34, 12), 0xa07a44, [-0.3, B.floorY + 0.17, -1.15]);
    const rr = rng(3311);
    for (let k = 0; k < 9; k++)
      fishInto(L, [(rr() - 0.5) * 0.7, B.floorY + 0.05 + rr() * 0.1, 0.4 + (rr() - 0.5) * 1.1], rr() * TAU, 0.9 + rr() * 0.4, rr() < 0.25 ? 0xd8a070 : 0xb9c6cf);
    // dayung bersandar di bangku
    put(L, cyl(0.03, 0.03, 2.6, 5), 0x6a4a28, [0.42, 0.55, 0.2], [PI / 2 - 0.12, 0, 0.05]);
    put(L, new THREE.BoxGeometry(0.04, 0.2, 0.55), 0x7a5432, [0.42, 0.42, -1.1], [-0.12, 0, 0]);
  }
  return merge(L);
}

/** REVISI v35: PERAHU LAYAR (felucca) Eufrat — lambung papan 2 lapis + tiang + layar segitiga + 2 awak (juru mudi di
 *  buritan memegang kemudi, awak di tiang memegang tali layar) + lentera buritan. Sumbu panjang = z (haluan +z). */
const SAIL_CREW_LEGACY = false;
export function sailBoatGeo(crew = true) {
  const L: THREE.BufferGeometry[] = [];
  const HULL = 0x6a4428;
  // REVISI v36: lambung papan HD (loft) 2 lapis + lis tebal + pita lazuardi di bawah bibir
  hullInto(L, { halfL: 4.2, beam: 1.22, depth: 1.05, rise: 0.7, keelY: -0.15, c1: HULL, c2: 0x5a3820, inner: 0x4a2e18, rim: 0x3e2814, band: 0x2456b8 });
  // geladak papan
  for (let k = 0; k < 9; k++) put(L, new THREE.BoxGeometry(1.7 * Math.sqrt(1 - ((k - 4) / 5.2) ** 2), 0.05, 0.62), k % 2 ? 0x8a6440 : 0x7a5432, [0, 0.42, -2.5 + k * 0.62]);
  // haluan runcing meninggi & kemudi buritan
  put(L, cone(0.22, 1.4, 8), 0x5a3a22, [0, 1.15, 4.25], [-0.9, 0, 0]);
  put(L, new THREE.BoxGeometry(0.08, 1.6, 0.5), 0x4a3018, [0, 0.55, -4.25], [0.35, 0, 0]);
  put(L, cyl(0.04, 0.04, 1.2, 5), 0x4a3018, [0, 1.25, -3.75], [1.1, 0, 0]);
  // tiang + boom miring + layar segitiga (kain gading)
  put(L, cyl(0.09, 0.12, 7.2, 7), 0x3a2a1a, [0, 4.0, 0.9]);
  put(L, cyl(0.05, 0.05, 7.4, 5), 0x3a2a1a, [0, 4.3, 0.2], [0.82, 0, 0]);
  const sp = [0, 7.4, 3.2, 0, 1.3, -2.4, 0, 1.45, 3.2],
    sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  sg.computeVertexNormals();
  put(L, sg, 0xeadcc0);
  // tali layar
  put(L, cyl(0.015, 0.015, 3.4, 3), 0xc8b088, [0, 2.5, -1.2], [0.75, 0, 0]);
  // muatan: peti & karung
  put(L, new THREE.BoxGeometry(0.7, 0.5, 0.7), 0x8a6038, [0.3, 0.7, 2.2]);
  put(L, sph(0.35, 8, 6), 0xd8ccb0, [-0.35, 0.65, 2.6], [0, 0, 0], [1, 0.7, 1.2]);
  // lentera buritan
  put(L, cyl(0.05, 0.05, 1.6, 5), 0x3a2a1a, [0.5, 1.2, -3.3]);
  put(L, cyl(0.15, 0.12, 0.32, 8), 0xd89a3a, [0.5, 2.1, -3.3]);
  // REVISI v50: awak berbentuk orang kini dipasang terpisah lewat sailCrew() (urukSailors.ts) — model lama dimatikan
  if (crew && SAIL_CREW_LEGACY) {
    crewInto(L, [0, 0.45, -3.2], 0, 2, 0x8a5a38, 0xe8dcc0, 0xa83a2a); // juru mudi memegang kemudi
    crewInto(L, [0.45, 0.45, 1.3], -0.5, 2, 0x9a6a44, 0xd8c8a0, 0x2a5aa0); // awak menarik tali layar
    crewInto(L, [-0.45, 0.45, -0.8], PI / 2, 1, 0xa87850, 0xc8b890, 0x2a5aa0); // penumpang duduk
  }
  return merge(L);
}

/** REVISI v37: 6 tempat tambat perahu jala di sela dermaga pelabuhan (dunia x, z, yaw) — di luar jam nelayan semua perahu
 *  jala (urukLife) BERSANDAR di sini, berjajar rapi berjarak ±4 m (tidak menumpuk). Sama dengan slot tambat statis. */
export function fishBerths(): { x: number; z: number; yaw: number }[] {
  const H = W.harborFrame();
  const YAW = W.CITY_ROT - H.a;
  return [
    { u: H.rb + 9, t: 6, d: 0.04 },
    { u: H.rb + 10.5, t: -1.6, d: -0.06 },
    { u: H.rb + 10.2, t: -13.6, d: 0.05 },
    { u: H.rb + 10, t: 13.8, d: -0.03 },
    { u: H.rb + 7.5, t: -22.6, d: 0.02 },
    { u: H.rb + 10, t: -5.4, d: -0.04 },
  ].map((b) => {
    const [x, z] = W.harborPoint(b.u, b.t);
    return { x, z, yaw: YAW + b.d };
  });
}
export function buildHarbor(group: THREE.Group, anim: ((t: number) => void)[]) {
  const H = W.harborFrame();
  const r = rng(80331);
  const L: THREE.BufferGeometry[] = [];
  const Q = (u: number, t: number, y: number): V3 => {
    const [x, z] = W.harborPoint(u, t);
    return [x, y, z];
  };
  const YAW = CITY_ROT - H.a;
  /** kotak sejajar bingkai pelabuhan; rx = miring di sumbu tangensial LOKAL (diputar sebelum yaw) */
  const box = (u: number, t: number, y: number, wt: number, h: number, du: number, col: number, rx = 0) => {
    const g = new THREE.BoxGeometry(wt, h, du);
    if (rx) g.rotateX(rx);
    g.rotateY(YAW);
    put(L, g, col, Q(u, t, y));
  };
  const STONE = 0xcdb48a,
    STONE2 = 0xb89e74,
    WOOD = 0x7a5432,
    WOOD2 = 0x5e3e22,
    LAPIS = 0x2a5aa0;
  const q = H.quay,
    top = q.top,
    uc = (q.u0 + q.u1) / 2,
    du = q.u1 - q.u0,
    wt = q.t1 - q.t0;
  // ---- dermaga batu: lempeng dasar tebal (menutup lereng tebing) + ubin paving bervariasi warna (pola bata susun)
  box(uc, 0, top - 0.62, wt, 1.2, du, STONE2);
  {
    const nt = Math.round(wt / 2.4),
      nu = Math.round(du / 2.4);
    for (let j = 0; j < nu; j++)
      for (let i = 0; i < nt; i++) {
        const off = j % 2 ? 0.5 : 0;
        const tc = q.t0 + ((i + off) % nt + 0.5) * (wt / nt),
          ucj = q.u0 + (j + 0.5) * (du / nu);
        const v = 0.9 + r() * 0.14;
        const c = new THREE.Color(STONE).multiplyScalar(v).getHex();
        box(ucj, tc, top - 0.005, wt / nt - 0.1, 0.05, du / nu - 0.1, c);
      }
    // jalur lazuardi bertepi emas: dari gudang ke dermaga utama
    box(uc, 2.1, top + 0.03, 1.2, 0.03, du - 1, 0x3a5a8a);
  }
  // dinding penahan tebing (menghadap sungai) + tutup batu (coping) + dinding samping
  box(q.u1 - 0.4, 0, top - 1.7, wt + 0.4, 3.4, 0.8, 0xa88a60);
  for (let k = 0; k < 24; k++) box(q.u1 - 0.02, q.t0 + (k + 0.5) * (wt / 24), top - 0.6 - (k % 2) * 0.7, wt / 24 - 0.1, 0.5, 0.06, 0x9a7c54);
  box(q.u1 - 0.3, 0, top + 0.08, wt + 0.8, 0.2, 1.0, 0xe0caa0);
  for (const t of [q.t0 - 0.2, q.t1 + 0.2]) {
    box((q.u0 + q.u1) / 2, t, top - 1.0, 0.8, 2.2, du, 0xa88a60);
    box((q.u0 + q.u1) / 2, t, top + 0.1, 1.0, 0.2, du + 0.2, 0xe0caa0);
  }
  // tangga batu turun ke air di antara dermaga
  for (const tc of [-14, 13.6])
    for (let k = 0; k < 6; k++) box(q.u1 + 0.4 + k * 0.5, tc, top - 0.25 - k * 0.42, 2.4, 0.42, 0.55, k % 2 ? STONE : STONE2);
  // tiang tambat batu
  for (let t = q.t0 + 2; t <= q.t1 - 2; t += 4.6) {
    if (H.piers.some((p) => t > p.t0 - 0.8 && t < p.t1 + 0.8)) continue;
    put(L, cyl(0.2, 0.26, 0.7, 10), 0x8a7858, Q(q.u1 - 0.5, t, top + 0.45));
    put(L, sph(0.24, 10, 6), 0x9a886a, Q(q.u1 - 0.5, t, top + 0.85), [0, 0, 0], [1, 0.6, 1]);
    put(L, new THREE.TorusGeometry(0.24, 0.035, 4, 12), 0xc8b088, Q(q.u1 - 0.5, t, top + 0.55), [PI / 2, 0, 0]);
  }
  // ---- dermaga kayu (geladak papan + balok tepi + tiang pancang + pagar tali + lentera ujung)
  const glows: THREE.Sprite[] = [];
  const lantern = (u: number, t: number, y0: number, h = 2.6) => {
    put(L, cyl(0.07, 0.09, h, 6), WOOD2, Q(u, t, y0 + h / 2));
    put(L, new THREE.BoxGeometry(0.5, 0.05, 0.08), WOOD2, Q(u, t, y0 + h - 0.05), [0, YAW, 0]);
    put(L, cyl(0.16, 0.13, 0.36, 8), 0xd89a3a, Q(u, t, y0 + h + 0.15));
    put(L, cone(0.2, 0.18, 8), 0x5a3a1e, Q(u, t, y0 + h + 0.42));
    const g = glowSprite(0xffb050, 2.6, 0.55);
    const [x, y, z] = Q(u, t, y0 + h + 0.15);
    g.position.set(x, y, z);
    group.add(g);
    glows.push(g);
  };
  for (const p of H.piers) {
    const tc = (p.t0 + p.t1) / 2,
      w = p.t1 - p.t0;
    for (let u = p.u0 + 0.25; u < p.u1; u += 0.5) {
      const v = 0.85 + r() * 0.25;
      box(u, tc, p.top - 0.05, w - (r() < 0.1 ? 0.25 : 0), 0.1, 0.44, new THREE.Color(Math.round(u * 2) % 2 ? WOOD : 0x8a6440).multiplyScalar(v).getHex());
    }
    for (const sd of [-1, 1]) {
      box((p.u0 + p.u1) / 2, tc + sd * (w / 2 - 0.08), p.top - 0.18, 0.14, 0.16, p.u1 - p.u0, WOOD2);
      for (let u = p.u0 + 0.6; u <= p.u1; u += 2) put(L, cyl(0.12, 0.14, p.top + 2.6, 6), WOOD2, Q(u, tc + sd * (w / 2 - 0.05), (p.top - 2.6) / 2));
      // tiang pagar & tali di sisi dermaga
      for (let u = p.u0 + 1.5; u <= p.u1 - 0.2; u += 3) put(L, cyl(0.06, 0.07, 1.0, 6), WOOD2, Q(u, tc + sd * (w / 2 - 0.08), p.top + 0.5));
      box((p.u0 + p.u1 + 1.3) / 2, tc + sd * (w / 2 - 0.08), p.top + 0.92, 0.04, 0.04, p.u1 - p.u0 - 1.4, 0xc8b088);
    }
    lantern(p.u1 - 0.4, tc, p.top);
  }
  // ---- deretan lentera di tepi dermaga batu & di jalan belakang (penerangan malam)
  for (let t = q.t0 + 3; t <= q.t1 - 3; t += 8) lantern(q.u1 - 1.2, t + 1.1, top, 2.8);
  for (let t = q.t0 + 5; t <= q.t1 - 5; t += 9.5) lantern(q.u0 + 0.8, t, top, 3.0);
  // dua anglo besar (api betulan) di pangkal dermaga utama
  for (const t of [-2.2, 6.2]) {
    put(L, cyl(0.5, 0.3, 0.5, 12), 0x8a6a3a, Q(H.rb - 2.4, t, top + 1.0));
    for (let k = 0; k < 3; k++) {
      const aa = (k / 3) * TAU;
      put(L, cyl(0.05, 0.05, 1.0, 5), 0x4a3422, Q(H.rb - 2.4 + Math.cos(aa) * 0.3, t + Math.sin(aa) * 0.3, top + 0.45));
    }
    for (let k = 0; k < 4; k++) put(L, cyl(0.06, 0.07, 0.7, 5), 0x3a2414, Q(H.rb - 2.4, t, top + 1.26), [PI / 2, YAW + (k * PI) / 4, 0]);
    const [x, , z] = Q(H.rb - 2.4, t, 0);
    addFire(group, anim, x, top + 1.3, z, 1.3);
  }
  // ---- 4 lapak ikan: meja kayu + ikan segar berjajar + 4 tiang + atap kain bergaris (putih-lazuardi / putih-merah)
  [0, 1, 5, 6].forEach((si, n) => {
    const sl = H.solids[si]!;
    const uc2 = (sl.u0 + sl.u1) / 2,
      tc = (sl.t0 + sl.t1) / 2,
      w = sl.t1 - sl.t0,
      d = sl.u1 - sl.u0;
    box(uc2, tc, top + 0.42, w, 0.84, d, WOOD);
    box(uc2, tc, top + 0.87, w + 0.1, 0.06, d + 0.1, 0x9a7048);
    // alas daun lontar + ikan
    box(uc2, tc, top + 0.91, w - 0.3, 0.02, d - 0.3, 0x6e8a3a);
    for (let k = 0; k < 18; k++)
      fishInto(L, Q(uc2 + (r() - 0.5) * (d - 0.5), tc + (k / 17 - 0.5) * (w - 0.5), top + 0.96), YAW + PI / 2 + (r() - 0.5) * 0.4, 1 + r() * 0.5, r() < 0.2 ? 0xd8a070 : r() < 0.3 ? 0x9aa86a : 0xb9c6cf);
    for (const [a2, b2] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const)
      put(L, cyl(0.06, 0.07, 2.7, 6), WOOD2, Q(uc2 + a2 * (d / 2 + 0.35), tc + b2 * (w / 2 + 0.2), top + 1.35));
    const C2 = n % 2 ? 0xa83a2a : LAPIS;
    for (let k = 0; k < 6; k++)
      box(uc2, tc - (w + 0.6) / 2 + (k + 0.5) * ((w + 0.6) / 6), top + 2.62, (w + 0.6) / 6, 0.05, d + 1.2, k % 2 ? C2 : 0xeee2c4, -0.16);
    // keranjang & kendi air di samping meja + timbangan tembaga
    put(L, cyl(0.3, 0.24, 0.45, 10), 0xb08a50, Q(uc2 - 0.2, sl.t1 + 0.55, top + 0.23));
    for (let k = 0; k < 4; k++) fishInto(L, Q(uc2 - 0.2 + (r() - 0.5) * 0.3, sl.t1 + 0.55 + (r() - 0.5) * 0.3, top + 0.5), r() * TAU, 0.9);
    put(L, sph(0.22, 10, 8), 0xb06a3a, Q(uc2 + 0.5, sl.t0 - 0.45, top + 0.22));
    put(L, cyl(0.02, 0.02, 0.5, 4), 0xb08840, Q(uc2, tc - w / 2 + 0.4, top + 1.15));
    put(L, cyl(0.14, 0.1, 0.04, 10), 0xc89a48, Q(uc2, tc - w / 2 + 0.4, top + 1.0));
    lantern(uc2 + d / 2 + 0.35, tc + w / 2 + 0.2, top + 0.0, 2.9);
  });
  // ---- gudang: dinding bata lumpur + pintu menghadap dermaga + atap alang-alang dua sisi
  for (const gi of [2, 7]) {
    const g = H.solids[gi]!,
      uc2 = (g.u0 + g.u1) / 2,
      tc = (g.t0 + g.t1) / 2,
      w = g.t1 - g.t0,
      d = g.u1 - g.u0,
      hh = gi === 7 ? 3.2 : 2.6;
    box(uc2, tc, top + hh / 2, w, hh, d, 0xb08a5e);
    box(uc2, tc, top + 0.25, w + 0.12, 0.5, d + 0.12, 0x9a7a50);
    box(g.u1 + 0.02, tc, top + 0.95, 1.3, 1.9, 0.05, 0x3a2414);
    box(g.u1 + 0.04, tc, top + 1.95, 1.6, 0.14, 0.08, WOOD2);
    for (const sd of [-1, 1]) box(uc2 + sd * (d / 4 + 0.1), tc, top + hh + 0.4, w + 0.9, 0.3, d / 2 + 1.0, 0xc8a860, sd * 0.42);
    box(uc2, tc, top + hh + 0.9, w + 1.0, 0.22, 0.4, 0xa88848);
    // jendela kecil menyala
    for (const tt of [g.t0 + 1, g.t1 - 1]) box(g.u1 + 0.03, tt, top + 1.6, 0.5, 0.5, 0.04, 0xffc070);
    // keranjang bertumpuk di depan pintu
    for (let k = 0; k < 3; k++) put(L, cyl(0.3, 0.25, 0.45, 10), 0xa88050, Q(g.u1 + 0.6, g.t0 + 0.5 + k * 0.7, top + 0.23));
  }
  // garam & karung di gudang garam, jaring tergantung pada galah
  {
    const g = H.solids[7]!;
    for (let k = 0; k < 4; k++) put(L, sph(0.4, 9, 6), 0xd8ccb0, Q(g.u1 + 1.1, g.t1 - 0.6 - k * 0.9, top + 0.3), [0, 0, 0], [1, 0.75, 0.8]);
    for (const t of [g.t0 + 0.4, g.t0 + 6.4]) put(L, cyl(0.07, 0.09, 2.6, 6), WOOD2, Q(g.u1 + 2.6, t, top + 1.3));
    box(g.u1 + 2.6, g.t0 + 3.4, top + 2.55, 0.06, 0.06, 6.2, 0x6a4a28, 0);
    for (let k = 0; k < 5; k++) box(g.u1 + 2.6, g.t0 + 1 + k * 1.2, top + 1.7, 0.03, 1.6, 1.0, 0xc8bc98);
  }
  // ---- rumah juragan perahu: pondok bata + atap kain + papan tanda dayung bersilang
  {
    const g = H.solids[8]!,
      uc2 = (g.u0 + g.u1) / 2,
      tc = (g.t0 + g.t1) / 2;
    box(uc2, tc, top + 1.3, g.t1 - g.t0, 2.6, g.u1 - g.u0, 0xc09868);
    box(uc2, tc, top + 2.75, g.t1 - g.t0 + 0.8, 0.12, g.u1 - g.u0 + 1.4, 0x2a5aa0, -0.05);
    box(g.u1 + 0.02, tc, top + 0.95, 1.2, 1.9, 0.05, 0x3a2414);
    for (const sd of [-1, 1]) box(g.u1 + 0.1, tc + 1.4, top + 2.1, 0.12, 1.6, 0.05, 0x7a5432, sd * 0.6);
  }
  // ---- tumpukan peti kayu & keranjang ikan di pangkal dermaga
  {
    const c = H.solids[3]!;
    for (let i = 0; i < 3; i++)
      for (let lv = 0; lv < (i === 1 ? 2 : 1); lv++)
        box(c.u0 + 0.5 + (i % 2) * 0.8, c.t0 + 0.4 + i * 0.7, top + 0.28 + lv * 0.56, 0.62, 0.54, 0.7, lv ? 0x9a7048 : 0x8a6038);
    for (let k = 0; k < 5; k++) fishInto(L, Q(c.u0 + 0.6, c.t0 + 0.6 + k * 0.3, top + 0.86), YAW + (r() - 0.5), 1);
  }
  // ---- rak jemur ikan (2 tiang + galah + ikan tergantung)
  {
    const k0 = H.solids[4]!,
      uc2 = (k0.u0 + k0.u1) / 2;
    for (const t of [k0.t0 + 0.2, k0.t1 - 0.2]) put(L, cyl(0.07, 0.09, 2.2, 6), WOOD2, Q(uc2, t, top + 1.1));
    for (const h of [1.95, 1.35]) {
      const [x0, , z0] = Q(uc2, k0.t0 + 0.2, 0),
        [x1, , z1] = Q(uc2, k0.t1 - 0.2, 0);
      const len = Math.hypot(x1 - x0, z1 - z0);
      put(L, cyl(0.035, 0.035, len, 5), 0x6a4a28, [(x0 + x1) / 2, top + h, (z0 + z1) / 2], [0, Math.atan2(x1 - x0, z1 - z0) - PI / 2, PI / 2]);
      for (let k = 0; k < 12; k++)
        fishInto(L, Q(uc2, k0.t0 + 0.6 + k * ((k0.t1 - k0.t0 - 1.2) / 11), top + h - 0.24), YAW, 0.95, 0xc8b088, true);
    }
  }
  // ---- guci & gulungan tali tersebar
  for (let k = 0; k < 14; k++) {
    const u = q.u0 + 2 + r() * (du - 6),
      t = q.t0 + 1 + r() * (wt - 2);
    if (H.solids.some((sl) => u > sl.u0 - 1 && u < sl.u1 + 1 && t > sl.t0 - 1 && t < sl.t1 + 1) || Math.abs(t - 2.1) < 2.5) continue;
    if (k % 2) put(L, new THREE.TorusGeometry(0.28, 0.08, 5, 12), 0xc8b088, Q(u, t, top + 0.08), [PI / 2, 0, 0]);
    else put(L, sph(0.3, 9, 7), 0xb06a3a, Q(u, t, top + 0.3), [0, 0, 0], [1, 1.25, 1]);
  }
  // ---- REVISI v36: DETAIL HD PELABUHAN — bantalan alang-alang (fender) di dinding dermaga, tangga kayu di ujung dermaga
  //  kayu, derek kayu pengangkat keranjang (shaduf) di pangkal dermaga utama, gulungan tali di tiang tambat, guci air
  //  & papan nama juragan ikan berhias ikan tembaga.
  for (let t = q.t0 + 1.6; t <= q.t1 - 1.6; t += 3.2) {
    if (H.piers.some((p) => t > p.t0 - 0.6 && t < p.t1 + 0.6)) continue;
    put(L, cyl(0.16, 0.16, 0.9, 8), 0xb8984e, Q(q.u1 + 0.05, t, top - 0.75), [0, 0, 0], [1, 1, 0.7]);
    for (const dy of [-0.3, 0.3]) put(L, cyl(0.17, 0.17, 0.05, 8), 0x5a4020, Q(q.u1 + 0.05, t, top - 0.75 + dy), [0, 0, 0], [1, 1, 0.7]);
  }
  for (const p of H.piers) {
    const tc = (p.t0 + p.t1) / 2;
    // tangga kayu turun ke air di ujung dermaga
    for (const sd of [-0.35, 0.35]) put(L, cyl(0.04, 0.04, 1.8, 5), WOOD2, Q(p.u1 + 0.1, tc + sd, p.top - 0.85));
    for (let k = 0; k < 4; k++) box(p.u1 + 0.1, tc, p.top - 0.2 - k * 0.42, 0.72, 0.05, 0.08, WOOD);
    // gulungan tali di ujung dermaga
    put(L, new THREE.TorusGeometry(0.22, 0.06, 5, 14), 0xc8b088, Q(p.u1 - 1.2, tc + 0.5, p.top + 0.08), [PI / 2, 0, 0]);
    put(L, new THREE.TorusGeometry(0.15, 0.05, 5, 12), 0xb8a078, Q(p.u1 - 1.2, tc + 0.5, p.top + 0.17), [PI / 2, 0, 0]);
  }
  {
    // derek kayu (shaduf): tiang A + lengan tuas + pemberat batu + keranjang tergantung di atas air
    const u0 = q.u1 - 1.6,
      t0 = 8.6;
    for (const sd of [-0.5, 0.5]) put(L, cyl(0.1, 0.13, 3.2, 7), WOOD2, Q(u0, t0 + sd, top + 1.6), [0, YAW, sd * 0.18]);
    box(u0, t0, top + 3.15, 0.14, 0.14, 1.3, WOOD2, 0);
    {
      const g = new THREE.BoxGeometry(0.12, 0.12, 6.2);
      g.rotateX(-0.32);
      g.rotateY(YAW + PI / 2);
      put(L, g, 0x6a4a28, Q(u0 + 0.6, t0, top + 3.25));
    }
    put(L, sph(0.42, 9, 7), 0x8a7a62, Q(u0 - 2.2, t0, top + 2.35));
    put(L, cyl(0.012, 0.012, 1.6, 3), 0xc8b088, Q(u0 + 3.35, t0, top + 3.3));
    put(L, cyl(0.32, 0.25, 0.42, 10), 0xb08a50, Q(u0 + 3.35, t0, top + 2.4));
  }
  {
    // papan nama juragan ikan di depan gudang
    const g = H.solids[2]!;
    for (const tt of [g.t0 - 0.6, g.t0 + 1.6]) put(L, cyl(0.06, 0.07, 2.4, 6), WOOD2, Q(g.u1 + 1.2, tt, top + 1.2));
    box(g.u1 + 1.2, g.t0 + 0.5, top + 2.15, 0.08, 0.7, 2.5, 0x2a5aa0);
    box(g.u1 + 1.22, g.t0 + 0.5, top + 2.15, 0.06, 0.55, 2.3, 0xe0caa0);
    for (let k = 0; k < 3; k++) fishInto(L, Q(g.u1 + 1.27, g.t0 - 0.3 + k * 0.8, top + 2.15), YAW + PI / 2, 1.2, 0xc8803a);
    // guci air & kendi di samping pintu
    for (let k = 0; k < 3; k++) put(L, sph(0.28, 10, 8), k % 2 ? 0xb06a3a : 0xa05a30, Q(g.u1 + 0.5, g.t1 + 0.6 + k * 0.6, top + 0.3), [0, 0, 0], [1, 1.3, 1]);
  }
  const mesh = new THREE.Mesh(merge(L), lam());
  mesh.name = "uruk-harbor";
  group.add(mesh);
  // ---- 5 perahu nelayan tertambat di sela dermaga + 1 perahu layar berawak (terayun pelan)
  const bg = fishingBoatGeo(true),
    bm = lam();
  const sg = sailBoatGeo(true);
  const moored = [
    { u: H.rb + 9, t: 6, yaw: YAW + 0.04, sail: false },
    { u: H.rb + 10.5, t: -1.6, yaw: YAW - 0.06, sail: false },
    { u: H.rb + 10.2, t: -13.6, yaw: YAW + 0.05, sail: false },
    { u: H.rb + 10, t: 13.8, yaw: YAW - 0.03, sail: false },
    { u: H.rb + 7.5, t: -22.6, yaw: YAW + 0.02, sail: false },
    { u: H.rb + 9.5, t: 22.8, yaw: YAW + PI, sail: true },
  ].map((b, i) => {
    const m = new THREE.Mesh(b.sail ? sg : bg, bm);
    if (b.sail) m.add(sailCrew()); // REVISI v50: awak perahu layar berbentuk orang
    const [x, , z] = Q(b.u, b.t, 0);
    m.position.set(x, -0.62, z);
    m.rotation.y = b.yaw;
    group.add(m);
    // lentera di buritan (menyala malam)
    const g = glowSprite(0xffb050, 1.8, 0.5);
    const c2 = Math.cos(b.yaw),
      s2 = Math.sin(b.yaw);
    g.position.set(x - s2 * 2.6, 1.2, z - c2 * 2.6);
    group.add(g);
    return { m, glow: g, ph: i * 2.1 };
  });
  void glows;
  // ---- REVISI v36: JADWAL — pelabuhan buka 07.00–19.00 (jual ikan). Saat tutup, meja lapak ditutup kain terpal berikat
  //  tali; 3 perahu nelayan tertambat BERANGKAT melaut (19.00–07.00) → yang di sungai = perahu kerja (urukLife).
  [0, 1, 5, 6].forEach((si) => {
    const sl = H.solids[si]!;
    const uc2 = (sl.u0 + sl.u1) / 2,
      tc = (sl.t0 + sl.t1) / 2,
      w = sl.t1 - sl.t0,
      d = sl.u1 - sl.u0;
    box(uc2, tc, top + 1.06, w + 0.2, 0.3, d + 0.2, 0x8a7a5a);
    for (const sd of [-1, 1]) box(uc2 + sd * (d / 2 + 0.11), tc, top + 0.78, w + 0.2, 0.36, 0.03, 0x7a6a4c);
    for (let k = 0; k < 3; k++) box(uc2, tc - w / 2 + (k + 0.5) * (w / 3), top + 1.22, 0.04, 0.03, d + 0.24, 0xc8b088);
  });
  const tarpMesh = new THREE.Mesh(merge(L), lam());
  tarpMesh.name = "uruk-harbor-closed";
  tarpMesh.visible = false;
  group.add(tarpMesh);
  let lastOpen: boolean | null = null;
  anim.push((t) => {
    const hr = civicView.hour,
      harborOpen = jobOpen("harbor", hr),
      fishing = hr >= 0 && jobOpen("fish", hr);
    if (lastOpen !== harborOpen) {
      lastOpen = harborOpen;
      tarpMesh.visible = !harborOpen;
    }
    // REVISI v37: selama Jelajah (jam kota ≥ 0) 5 perahu jala tertambat digantikan perahu jala HIDUP (urukLife) yang
    //  bersandar di slot yang sama di luar jam nelayan → tidak ada perahu ganda / menumpuk. Lentera hanya 17.00–05.00.
    const exploring = hr >= 0,
      lamps = !exploring || lightsOn(hr);
    for (let i = 0; i < moored.length; i++) {
      const b = moored[i]!;
      const away = exploring ? i < 5 : fishing && i < 3;
      b.m.visible = !away;
      b.glow.visible = !away && lamps;
      if (away) continue;
      b.m.position.y = -0.62 + Math.sin(t * 1.2 + b.ph) * 0.05;
      b.m.rotation.z = Math.sin(t * 0.9 + b.ph) * 0.03;
    }
  });
}