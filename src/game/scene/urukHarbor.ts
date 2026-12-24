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
import { addFire, merge, put, rng } from "./oasisKit";
import * as W from "../urukWorld";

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
/** balik arah muka geometri (sisi dalam lambung jadi sisi depan) */
function flipFaces(g: THREE.BufferGeometry) {
  const ix = g.getIndex();
  if (ix) {
    const a = ix.array as Uint16Array | Uint32Array;
    for (let i = 0; i < a.length; i += 3) {
      const t = a[i + 1]!;
      a[i + 1] = a[i + 2]!;
      a[i + 2] = t;
    }
    ix.needsUpdate = true;
  }
  const n = g.getAttribute("normal") as THREE.BufferAttribute | undefined;
  if (n) for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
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
/** perahu nelayan (papan kayu + lambung alang-alang) — dipakai pelabuhan & perahu bergerak (urukLife)
 *  REVISI v35: deck = lantai berdiri (perahu tumpangan pemain, setinggi bangku) */
export function fishingBoatGeo(withCargo = true, deck = false) {
  const L: THREE.BufferGeometry[] = [];
  const HULL = 0x8a5e34,
    HULL2 = 0x6e4626,
    REED = 0xc8a860,
    TIE = 0x4a3018;
  // lambung mulus: setengah elipsoid (terbuka di atas) + 2 lajur papan gelap + lis tepi + dasar papan
  {
    const hull = new THREE.SphereGeometry(1, 26, 9, 0, TAU, PI / 2, PI / 2);
    put(L, hull, HULL, [0, 0.62, 0], [0, 0, 0], [0.8, 0.6, 3.2]);
    // REVISI v35: lapis DALAM lambung (muka dibalik) — perahu tidak lagi tembus pandang dari atas
    const inner = flipFaces(new THREE.SphereGeometry(1, 26, 8, 0, TAU, PI / 2, PI / 2 - 0.04));
    put(L, inner, 0x6a4424, [0, 0.625, 0], [0, 0, 0], [0.74, 0.55, 3.05]);
    // gading-gading (rusuk) kayu di sisi dalam
    for (let k = -4; k <= 4; k++) {
      const z = k * 0.62,
        w = 0.74 * Math.sqrt(Math.max(0.05, 1 - (z / 3.05) ** 2));
      const rib = new THREE.TorusGeometry(1, 0.025, 4, 14, PI);
      rib.rotateZ(PI);
      put(L, rib, 0x553418, [0, 0.62, z], [0, 0, 0], [w * 0.98, 0.52, 1]);
    }
    for (const [k, c2] of [[1.012, HULL2], [1.02, HULL2]] as const) {
      const band = new THREE.SphereGeometry(1, 22, 2, 0, TAU, PI / 2 + (k > 1.015 ? 0.55 : 0.25), 0.1);
      put(L, band, c2, [0, 0.62, 0], [0, 0, 0], [0.8 * k, 0.6 * k, 3.2 * k]);
    }
    const rim = new THREE.TorusGeometry(1, 0.06, 5, 32);
    rim.rotateX(PI / 2);
    put(L, rim, 0x5a3a1e, [0, 0.62, 0], [0, 0, 0], [0.8, 1, 3.2]);
  }
  // lantai papan (3 bilah + celah)
  for (const x of [-0.31, 0, 0.31]) put(L, new THREE.BoxGeometry(0.28, 0.06, 3.6), x ? HULL2 : 0x7a5030, [x, 0.22, 0]);
  if (deck) {
    // geladak berdiri (setinggi bangku) untuk perahu tumpangan pemain
    for (let k = 0; k < 6; k++) put(L, new THREE.BoxGeometry(1.25, 0.05, 0.44), k % 2 ? 0xa07448 : 0x8a6440, [0, 0.48, -1.3 + k * 0.5]);
  }
  // haluan & buritan meninggi (ikatan alang-alang melengkung keluar)
  for (const sd of [-1, 1]) {
    put(L, cyl(0.1, 0.26, 1.1, 8), REED, [0, 0.95, sd * 3.0], [sd * 0.6, 0, 0]);
    for (let k = 0; k < 3; k++) put(L, new THREE.TorusGeometry(0.2 - k * 0.03, 0.03, 4, 10), TIE, [0, 0.7 + k * 0.22, sd * (2.92 + k * 0.13)], [PI / 2 + sd * 0.6, 0, 0]);
  }
  // bangku
  for (const z of [-1.6, 0.2, 1.7]) put(L, new THREE.BoxGeometry(1.45, 0.06, 0.3), 0xa07448, [0, 0.5, z]);
  if (withCargo) {
    // tumpukan jaring basah di haluan
    put(L, sph(0.42, 10, 6), 0x7a7258, [0.05, 0.3, 2.2], [0, 0, 0], [1.1, 0.35, 0.9]);
    // keranjang ikan + ikan di dasar perahu
    put(L, cyl(0.34, 0.27, 0.42, 10), 0xb08a50, [0.32, 0.34, -0.6]);
    put(L, cyl(0.3, 0.24, 0.38, 10), 0xa07a44, [-0.34, 0.33, -1.0]);
    const rr = rng(3311);
    for (let k = 0; k < 9; k++)
      fishInto(L, [(rr() - 0.5) * 0.9, 0.2 + rr() * 0.12, -0.2 + (rr() - 0.5) * 1.6], rr() * TAU, 0.9 + rr() * 0.4, rr() < 0.25 ? 0xd8a070 : 0xb9c6cf);
  }
  return merge(L);
}

/** REVISI v35: PERAHU LAYAR (felucca) Eufrat — lambung papan 2 lapis + tiang + layar segitiga + 2 awak (juru mudi di
 *  buritan memegang kemudi, awak di tiang memegang tali layar) + lentera buritan. Sumbu panjang = z (haluan +z). */
export function sailBoatGeo(crew = true) {
  const L: THREE.BufferGeometry[] = [];
  const HULL = 0x6a4428;
  // lambung luar + dalam (2 lapis, tidak tembus pandang)
  put(L, new THREE.SphereGeometry(1, 26, 9, 0, TAU, PI / 2, PI / 2), HULL, [0, 0.8, 0], [0, 0, 0], [1.2, 0.85, 4.2]);
  put(L, flipFaces(new THREE.SphereGeometry(1, 26, 8, 0, TAU, PI / 2, PI / 2 - 0.04)), 0x553418, [0, 0.805, 0], [0, 0, 0], [1.12, 0.78, 4.02]);
  for (const k of [0.3, 0.55]) put(L, new THREE.SphereGeometry(1.012, 26, 2, 0, TAU, PI / 2 + k, 0.08), 0x4a2e18, [0, 0.8, 0], [0, 0, 0], [1.2, 0.85, 4.2]);
  const rim = new THREE.TorusGeometry(1, 0.08, 5, 36);
  rim.rotateX(PI / 2);
  put(L, rim, 0x3e2814, [0, 0.8, 0], [0, 0, 0], [1.2, 1, 4.2]);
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
  if (crew) {
    crewInto(L, [0, 0.45, -3.2], 0, 2, 0x8a5a38, 0xe8dcc0, 0xa83a2a); // juru mudi memegang kemudi
    crewInto(L, [0.45, 0.45, 1.3], -0.5, 2, 0x9a6a44, 0xd8c8a0, 0x2a5aa0); // awak menarik tali layar
    crewInto(L, [-0.45, 0.45, -0.8], PI / 2, 1, 0xa87850, 0xc8b890, 0x2a5aa0); // penumpang duduk
  }
  return merge(L);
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
    return { m, ph: i * 2.1 };
  });
  void glows;
  anim.push((t) => {
    for (const b of moored) {
      b.m.position.y = -0.62 + Math.sin(t * 1.2 + b.ph) * 0.05;
      b.m.rotation.z = Math.sin(t * 0.9 + b.ph) * 0.03;
    }
  });
}