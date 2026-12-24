// Source path: src/game/scene/urukHarbor.ts
// REVISI v34 — PELABUHAN IKAN KECIL di tebing dalam Sungai Eufrat (antara Jembatan Utama & jembatan samping kanan):
//  dermaga batu berpaving + dinding penahan tebing, 2 dermaga kayu menjorok ke air (bisa diinjak), 2 lapak ikan beratap
//  kain bergaris lazuardi dengan ikan segar di meja, gudang ikan beratap alang-alang, rak jemur ikan, tumpukan peti &
//  keranjang ikan, tiang tambat, lentera dermaga, dan 2 perahu nelayan tertambat bermuatan ikan.
//  Tata letak & tabrakan: W.harborFrame() / W.harborFloor() (urukWorld.ts) — yang digambar = yang diinjak.
import * as THREE from "three";
import { cone, cyl, glowSprite, sph, type V3 } from "./builders";
import { merge, put, rng } from "./oasisKit";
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
/** perahu nelayan (papan kayu + lambung alang-alang) — dipakai pelabuhan & perahu bergerak (urukLife) */
export function fishingBoatGeo(withCargo = true) {
  const L: THREE.BufferGeometry[] = [];
  const HULL = 0x8a5e34,
    HULL2 = 0x6e4626,
    REED = 0xc8a860,
    TIE = 0x4a3018;
  // lambung mulus: setengah elipsoid (terbuka di atas) + 2 lajur papan gelap + lis tepi + dasar papan
  {
    const hull = new THREE.SphereGeometry(1, 22, 8, 0, TAU, PI / 2, PI / 2);
    put(L, hull, HULL, [0, 0.62, 0], [0, 0, 0], [0.8, 0.6, 3.2]);
    for (const [k, c2] of [[1.012, HULL2], [1.02, HULL2]] as const) {
      const band = new THREE.SphereGeometry(1, 22, 2, 0, TAU, PI / 2 + (k > 1.015 ? 0.55 : 0.25), 0.1);
      put(L, band, c2, [0, 0.62, 0], [0, 0, 0], [0.8 * k, 0.6 * k, 3.2 * k]);
    }
    const rim = new THREE.TorusGeometry(1, 0.06, 5, 32);
    rim.rotateX(PI / 2);
    put(L, rim, 0x5a3a1e, [0, 0.62, 0], [0, 0, 0], [0.8, 1, 3.2]);
  }
  put(L, new THREE.BoxGeometry(0.9, 0.06, 3.6), HULL2, [0, 0.22, 0]);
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
  // ---- dermaga batu: lempeng dasar + ubin paving bervariasi warna
  box(uc, 0, top - 0.32, wt, 0.6, du, STONE2);
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 4; j++) {
      const tc = q.t0 + (i + 0.5) * (wt / 7),
        ucj = q.u0 + (j + 0.5) * (du / 4);
      const v = 0.92 + r() * 0.12;
      const c = new THREE.Color(STONE).multiplyScalar(v).getHex();
      box(ucj, tc, top - 0.01, wt / 7 - 0.12, 0.06, du / 4 - 0.12, c);
    }
  // dinding penahan tebing (menghadap sungai) + tutup batu (coping) + dinding samping
  box(q.u1 - 0.4, 0, top - 1.5, wt + 0.4, 3.0, 0.8, 0xa88a60);
  for (let k = 0; k < 14; k++) box(q.u1 - 0.02, q.t0 + (k + 0.5) * (wt / 14), top - 0.6 - (k % 2) * 0.7, wt / 14 - 0.1, 0.5, 0.06, 0x9a7c54);
  box(q.u1 - 0.3, 0, top + 0.08, wt + 0.8, 0.2, 1.0, 0xe0caa0);
  for (const t of [q.t0 - 0.2, q.t1 + 0.2]) box(q.u1 - 3, t, top - 1.2, 0.8, 2.6, 6.4, 0xa88a60);
  // tiang tambat batu
  for (const t of [-12.5, -7, 5.4, 12.4]) {
    put(L, cyl(0.2, 0.26, 0.7, 10), 0x8a7858, Q(q.u1 - 0.5, t, top + 0.45));
    put(L, sph(0.24, 10, 6), 0x9a886a, Q(q.u1 - 0.5, t, top + 0.85), [0, 0, 0], [1, 0.6, 1]);
  }
  // ---- dermaga kayu (geladak papan + balok tepi + tiang pancang)
  for (const p of H.piers) {
    const tc = (p.t0 + p.t1) / 2,
      w = p.t1 - p.t0;
    for (let u = p.u0 + 0.25; u < p.u1; u += 0.5) box(u, tc, p.top - 0.05, w, 0.1, 0.46, Math.round(u * 2) % 2 ? WOOD : 0x8a6440);
    for (const sd of [-1, 1]) {
      box((p.u0 + p.u1) / 2, tc + sd * (w / 2 - 0.08), p.top - 0.18, 0.14, 0.16, p.u1 - p.u0, WOOD2);
      for (let u = p.u0 + 0.6; u <= p.u1; u += 2) put(L, cyl(0.12, 0.14, p.top + 2.6, 6), WOOD2, Q(u, tc + sd * (w / 2 - 0.05), (p.top - 2.6) / 2));
      // tiang pagar rendah di ujung luar
      put(L, cyl(0.08, 0.1, 1.1, 6), WOOD2, Q(p.u1 - 0.2, tc + sd * (w / 2 - 0.08), p.top + 0.55));
    }
    // lentera dermaga
    put(L, cyl(0.07, 0.09, 2.6, 6), WOOD2, Q(p.u1 - 0.4, tc, p.top + 1.3));
    put(L, new THREE.BoxGeometry(0.32, 0.4, 0.32), 0xd89a3a, Q(p.u1 - 0.4, tc, p.top + 2.75), [0, YAW, 0]);
    const g = glowSprite(0xffb050, 2.2, 0.5);
    const [x, y, z] = Q(p.u1 - 0.4, tc, p.top + 2.75);
    g.position.set(x, y, z);
    group.add(g);
  }
  // ---- 2 lapak ikan: meja kayu + ikan segar berjajar + 4 tiang + atap kain bergaris (putih-lazuardi)
  for (const sl of H.solids.slice(0, 2)) {
    const uc2 = (sl.u0 + sl.u1) / 2,
      tc = (sl.t0 + sl.t1) / 2,
      w = sl.t1 - sl.t0,
      d = sl.u1 - sl.u0;
    box(uc2, tc, top + 0.42, w, 0.84, d, WOOD);
    box(uc2, tc, top + 0.87, w + 0.1, 0.06, d + 0.1, 0x9a7048);
    // alas daun lontar + ikan
    box(uc2, tc, top + 0.91, w - 0.3, 0.02, d - 0.3, 0x6e8a3a);
    for (let k = 0; k < 16; k++)
      fishInto(L, Q(uc2 + (r() - 0.5) * (d - 0.5), tc + (k / 15 - 0.5) * (w - 0.5), top + 0.96), YAW + PI / 2 + (r() - 0.5) * 0.4, 1 + r() * 0.5, r() < 0.2 ? 0xd8a070 : r() < 0.3 ? 0x9aa86a : 0xb9c6cf);
    for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const)
      put(L, cyl(0.06, 0.07, 2.7, 6), WOOD2, Q(uc2 + a * (d / 2 + 0.35), tc + b * (w / 2 + 0.2), top + 1.35));
    for (let k = 0; k < 6; k++)
      box(uc2, tc - (w + 0.6) / 2 + (k + 0.5) * ((w + 0.6) / 6), top + 2.62, (w + 0.6) / 6, 0.05, d + 1.2, k % 2 ? LAPIS : 0xeee2c4, -0.16);
    // keranjang & kendi air di samping meja
    put(L, cyl(0.3, 0.24, 0.45, 10), 0xb08a50, Q(uc2 - 0.2, sl.t1 + 0.55, top + 0.23));
    for (let k = 0; k < 4; k++) fishInto(L, Q(uc2 - 0.2 + (r() - 0.5) * 0.3, sl.t1 + 0.55 + (r() - 0.5) * 0.3, top + 0.5), r() * TAU, 0.9);
    put(L, sph(0.22, 10, 8), 0xb06a3a, Q(uc2 + 0.5, sl.t0 - 0.45, top + 0.22));
  }
  // ---- gudang ikan: dinding bata lumpur + pintu menghadap dermaga + atap alang-alang dua sisi
  {
    const g = H.solids[2]!,
      uc2 = (g.u0 + g.u1) / 2,
      tc = (g.t0 + g.t1) / 2,
      w = g.t1 - g.t0,
      d = g.u1 - g.u0;
    box(uc2, tc, top + 1.3, w, 2.6, d, 0xb08a5e);
    box(g.u1 + 0.02, tc, top + 0.95, 1.3, 1.9, 0.05, 0x3a2414);
    box(g.u1 + 0.04, tc, top + 1.95, 1.6, 0.14, 0.08, WOOD2);
    for (const sd of [-1, 1]) box(uc2 + sd * (d / 4 + 0.1), tc, top + 3.0, w + 0.9, 0.3, d / 2 + 1.0, 0xc8a860, sd * 0.42);
    box(uc2, tc, top + 3.5, w + 1.0, 0.22, 0.4, 0xa88848);
    // keranjang bertumpuk di depan pintu
    for (let k = 0; k < 3; k++) put(L, cyl(0.3, 0.25, 0.45, 10), 0xa88050, Q(g.u1 + 0.6, g.t0 + 0.5 + k * 0.7, top + 0.23));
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
  const mesh = new THREE.Mesh(merge(L), lam());
  mesh.name = "uruk-harbor";
  group.add(mesh);
  // ---- 2 perahu nelayan tertambat di sela dermaga (terayun pelan)
  const bg = fishingBoatGeo(true),
    bm = lam();
  const moored = [
    { u: H.rb + 9, t: 6, yaw: YAW + 0.04 },
    { u: H.rb + 10.5, t: -1.6, yaw: YAW - 0.06 },
  ].map((b, i) => {
    const m = new THREE.Mesh(bg, bm);
    const [x, , z] = Q(b.u, b.t, 0);
    m.position.set(x, -0.62, z);
    m.rotation.y = b.yaw;
    group.add(m);
    return { m, ph: i * 2.1 };
  });
  anim.push((t) => {
    for (const b of moored) {
      b.m.position.y = -0.62 + Math.sin(t * 1.2 + b.ph) * 0.05;
      b.m.rotation.z = Math.sin(t * 0.9 + b.ph) * 0.03;
    }
  });
}