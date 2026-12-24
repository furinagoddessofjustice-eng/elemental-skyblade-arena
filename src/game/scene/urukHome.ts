// REVISI v28 — INTERIOR RUMAH PRIBADI JELAJAH URUK (2 tier).
//  Ruang dalam berada di "kantong" terpisah (urukWorld.HOMES, x ≈ 1500, y = HOME_Y) → dari luar rumah tampak kecil,
//  di dalam lega & nyaman. Dimasuki lewat tombol MASUK RUMAH + layar transisi singkat.
//  Tier 1 RUMAH: lantai tanah liat padat, dinding plester bata lumpur, balok palem di plafon, kasur kayu, karpet
//   Mesopotamia, meja & kursi, rak kendi & lempeng, lampu minyak & kendi hias.
//  Tier 2 RUMAH MEWAH: lantai batu kapur berpola, dinding beraksen LAZUARDI-EMAS + pilaster, plafon berkaset, ranjang
//   berkanopi, permadani besar, meja jamuan berhidangan, kursi empuk, dipan bantal, lemari cedar, tanaman hias dalam pot.
//  Semua perabot digabung per ruang (1–2 mesh) + api lampu (addFire). Material bercahaya hangat lembut (emissive) →
//  ruangan tetap terang & hangat siang maupun malam tanpa lampu dinamis tambahan (ringan untuk HP).
import * as THREE from "three";
import { cone, cyl, glowSprite, sph, type V3 } from "./builders";
import { addFire, merge, put } from "./oasisKit";
import { HOMES, HOME_Y, type HomeRoom } from "../urukWorld";
import { mosaicTexture, plankTexture, plasterTexture, tapestryTexture } from "./urukTextures";

const PI = Math.PI,
  TAU = PI * 2;
const Z: V3 = [0, 0, 0];
type L = THREE.BufferGeometry[];

/** kotak dengan alas di y0 (koordinat ruang u, v; y relatif lantai) */
function bx(
  Lg: L,
  H: HomeRoom,
  u: number,
  v: number,
  y0: number,
  w: number,
  h: number,
  d: number,
  col: number,
  r: V3 = Z,
) {
  put(Lg, new THREE.BoxGeometry(w, h, d), col, [H.x + u, HOME_Y + y0 + h / 2, H.z + v], r);
}
function at(H: HomeRoom, u: number, y: number, v: number): V3 {
  return [H.x + u, HOME_Y + y, H.z + v];
}

/** dinding 4 sisi + bukaan pintu di sisi +v (pintu kayu tertutup) */
function walls(
  Lg: L,
  H: HomeRoom,
  o: { plaster: number; dado: number; dadoH: number; band?: number; trim?: number; door: number },
) {
  const t = 0.3,
    hx = H.hx,
    hz = H.hz,
    h = H.h;
  // belakang (−v), kiri (−u), kanan (+u)
  bx(Lg, H, 0, -hz - t / 2, 0, hx * 2 + t * 2, h, t, o.plaster);
  for (const sd of [-1, 1]) bx(Lg, H, sd * (hx + t / 2), 0, 0, t, h, hz * 2, o.plaster);
  // depan (+v) dengan bukaan pintu 1.6 × 2.5 m
  const dw = 0.8;
  for (const sd of [-1, 1])
    bx(Lg, H, sd * (dw + (hx - dw) / 2), hz + t / 2, 0, hx - dw, h, t, o.plaster);
  bx(Lg, H, 0, hz + t / 2, 2.5, dw * 2, h - 2.5, t, o.plaster);
  // pintu cedar tertutup + kusen & palang
  bx(Lg, H, 0, hz + 0.08, 0, dw * 2, 2.5, 0.12, o.door);
  for (const k of [-1, 0, 1]) bx(Lg, H, k * 0.5, hz - 0.0, 0.1, 0.06, 2.3, 0.04, 0x4a2e18);
  bx(Lg, H, 0, hz - 0.03, 2.5, dw * 2 + 0.3, 0.18, 0.08, o.trim ?? 0x6a4422);
  for (const sd of [-1, 1])
    bx(Lg, H, sd * (dw + 0.08), hz - 0.03, 0, 0.16, 2.6, 0.08, o.trim ?? 0x6a4422);
  put(Lg, sph(0.05, 16, 12), 0xd8b050, at(H, 0.55, 1.2, hz - 0.03));
  // dado bawah (2 cm di depan muka dinding → tidak berkedip)
  const ins = 0.02;
  bx(Lg, H, 0, -hz + ins, 0, hx * 2, o.dadoH, 0.04, o.dado);
  for (const sd of [-1, 1]) bx(Lg, H, sd * (hx - ins), 0, 0, 0.04, o.dadoH, hz * 2, o.dado);
  for (const sd of [-1, 1])
    bx(
      Lg,
      H,
      sd * (dw + 0.16 + (hx - dw - 0.16) / 2),
      hz - ins - 0.0,
      0,
      hx - dw - 0.16,
      o.dadoH,
      0.04,
      o.dado,
    );
  if (o.band) {
    const y = o.dadoH;
    bx(Lg, H, 0, -hz + ins * 2, y, hx * 2, 0.1, 0.04, o.band);
    for (const sd of [-1, 1]) bx(Lg, H, sd * (hx - ins * 2), 0, y, 0.04, 0.1, hz * 2, o.band);
  }
}

function oilLamp(Lg: L, H: HomeRoom, u: number, y: number, v: number) {
  put(Lg, sph(0.09, 20, 12), 0xb0703a, at(H, u, y + 0.04, v), Z, [1.4, 0.55, 1]);
  put(Lg, cone(0.03, 0.08, 6), 0xb0703a, at(H, u + 0.12, y + 0.06, v), [0, 0, -PI / 2]);
}
function jar(Lg: L, H: HomeRoom, u: number, v: number, s: number, col: number, band = 0x2a56a8) {
  put(
    Lg,
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.16, 0.02),
        new THREE.Vector2(0.3, 0.32),
        new THREE.Vector2(0.28, 0.6),
        new THREE.Vector2(0.13, 0.8),
        new THREE.Vector2(0.11, 0.9),
        new THREE.Vector2(0.15, 0.95),
      ].map((p) => p.multiplyScalar(s)),
      28,
    ),
    col,
    at(H, u, 0, v),
  );
  put(Lg, new THREE.TorusGeometry(0.295 * s, 0.025 * s, 5, 18), band, at(H, u, 0.42 * s, v), [
    PI / 2,
    0,
    0,
  ]);
}
function plant(Lg: L, H: HomeRoom, u: number, v: number) {
  jar(Lg, H, u, v, 1.05, 0xb06a3a, 0xe0b048);
  put(Lg, cyl(0.26, 0.26, 0.04, 24), 0x3a2a1a, at(H, u, 0.98, v));
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * TAU,
      tilt = 0.7 + (k % 3) * 0.2;
    put(
      Lg,
      sph(0.16, 16, 10),
      k % 2 ? 0x3a7a2a : 0x4a8a34,
      at(H, u + Math.cos(a) * 0.32, 1.45 + (k % 3) * 0.12, v + Math.sin(a) * 0.32),
      [Math.sin(a) * tilt, a, Math.cos(a) * tilt],
      [0.35, 0.08, 1.6],
    );
  }
  put(Lg, cyl(0.04, 0.05, 0.7, 12), 0x6a4a28, at(H, u, 1.25, v));
}
function rug(
  Lg: L,
  H: HomeRoom,
  u: number,
  v: number,
  w: number,
  d: number,
  base: number,
  border: number,
  mid: number,
) {
  bx(Lg, H, u, v, 0.004, w, 0.012, d, border);
  bx(Lg, H, u, v, 0.02, w - 0.3, 0.012, d - 0.3, base);
  bx(Lg, H, u, v, 0.036, w - 0.55, 0.008, 0.06, border);
  // pola belah ketupat + medali tengah
  const n = Math.max(2, Math.round(w / 0.9));
  for (let k = 0; k < n; k++)
    for (const sd of [-1, 1])
      put(
        Lg,
        new THREE.BoxGeometry(0.22, 0.01, 0.22),
        mid,
        at(H, u - w / 2 + 0.4 + (k * (w - 0.8)) / (n - 1), 0.04, v + sd * (d / 2 - 0.42)),
        [0, PI / 4, 0],
      );
  put(
    Lg,
    new THREE.CylinderGeometry(Math.min(w, d) * 0.22, Math.min(w, d) * 0.22, 0.01, 8),
    mid,
    at(H, u, 0.04, v),
    [0, PI / 8, 0],
  );
  put(
    Lg,
    new THREE.CylinderGeometry(Math.min(w, d) * 0.13, Math.min(w, d) * 0.13, 0.01, 8),
    border,
    at(H, u, 0.052, v),
  );
}

function buildBasic(
  H: HomeRoom,
  root: THREE.Group,
  anim: ((t: number) => void)[],
  mat: THREE.Material,
) {
  const Lg: L = [];
  // lantai tanah liat padat + ambang
  bx(Lg, H, 0, 0, -0.25, H.hx * 2 + 0.6, 0.25, H.hz * 2 + 0.6, 0xc8a878);
  walls(Lg, H, { plaster: 0xe2caa2, dado: 0xb88a5a, dadoH: 0.95, band: 0x3a5a9a, door: 0x8a5a30 });
  // plafon + balok batang palem
  bx(Lg, H, 0, 0, H.h, H.hx * 2 + 0.6, 0.2, H.hz * 2 + 0.6, 0x9a7048);
  for (let k = -5; k <= 5; k++)
    put(Lg, cyl(0.1, 0.1, H.hx * 2, 16), 0x7a5030, at(H, 0, H.h - 0.12, k * 1.0), [0, 0, PI / 2]);
  // jendela tinggi berkisi kayu (cahaya langit lembut)
  bx(Lg, H, -1.5, -H.hz + 0.03, 2.6, 1.4, 0.9, 0.04, 0x9ac0e0);
  for (let k = 0; k < 5; k++)
    bx(Lg, H, -2.1 + k * 0.3, -H.hz + 0.06, 2.6, 0.05, 0.9, 0.04, 0x5a3a20);
  bx(Lg, H, -1.5, -H.hz + 0.08, 2.55, 1.6, 0.08, 0.1, 0x6a4422);
  // KASUR kayu: rangka, kaki, kasur, selimut lazuardi, bantal, sandaran
  const bu = -4.9,
    bv = -3.6;
  bx(Lg, H, bu, bv, 0.08, 2.3, 0.28, 3.4, 0x8a5a30);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) bx(Lg, H, bu + a * 1.05, bv + b * 1.6, 0, 0.12, 0.12, 0.12, 0x5a3a1c);
  bx(Lg, H, bu, bv, 0.36, 2.15, 0.26, 3.25, 0xece4d2);
  bx(Lg, H, bu, bv + 0.55, 0.6, 2.2, 0.06, 2.2, 0x34509a);
  bx(Lg, H, bu, bv + 0.55, 0.62, 2.22, 0.03, 0.2, 0xe0b048);
  put(Lg, sph(0.34, 20, 12), 0xf4ece0, at(H, bu, 0.68, bv - 0.75), Z, [2.2, 0.45, 0.9]);
  bx(Lg, H, bu, bv - 1.72, 0, 2.3, 1.25, 0.1, 0x7a4a28);
  bx(Lg, H, bu, bv - 1.66, 1.0, 1.6, 0.14, 0.03, 0xe0b048);
  // MEJA & KURSI
  const tu = 3.2,
    tv = -2.92;
  bx(Lg, H, tu, tv, 0.72, 2.0, 0.08, 1.5, 0x9a6a3a);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) bx(Lg, H, tu + a * 0.88, tv + b * 0.62, 0, 0.09, 0.72, 0.09, 0x6a4422);
  put(Lg, cyl(0.2, 0.14, 0.1, 24), 0x2a56a8, at(H, tu - 0.4, 0.85, tv));
  for (let k = 0; k < 6; k++)
    put(
      Lg,
      sph(0.035, 12, 8),
      0x5a2a14,
      at(H, tu - 0.45 + (k % 3) * 0.05, 0.92, tv - 0.04 + (k >> 1) * 0.03),
      Z,
      [1, 1.4, 1],
    );
  put(Lg, sph(0.1, 20, 14), 0xb0703a, at(H, tu + 0.45, 0.88, tv - 0.2), Z, [1, 1.3, 1]);
  oilLamp(Lg, H, tu + 0.1, 0.76, tv + 0.35);
  const cu = H.seat.u,
    cv = H.seat.v;
  bx(Lg, H, cu, cv, 0.38, 0.8, 0.08, 0.8, 0x8a5a30);
  bx(Lg, H, cu, cv, 0.46, 0.7, 0.07, 0.7, 0xa8302a);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) bx(Lg, H, cu + a * 0.34, cv + b * 0.34, 0, 0.07, 0.38, 0.07, 0x5a3a1c);
  bx(Lg, H, cu, cv + 0.38, 0.38, 0.8, 0.75, 0.07, 0x8a5a30);
  // karpet Mesopotamia di tengah
  rug(Lg, H, -0.4, 0.6, 3.8, 2.8, 0x8a1c1c, 0xd8a83a, 0x2a4a9a);
  // kendi hias & lampu minyak berdiri di sudut depan
  jar(Lg, H, -5.9, 4.6, 1.15, 0xb06a3a);
  jar(Lg, H, -5.4, 5.0, 0.75, 0x2a56a8, 0xe0b048);
  put(Lg, cyl(0.05, 0.08, 1.4, 16), 0x8a6a3a, at(H, 5.9, 0.7, 4.5));
  put(Lg, cyl(0.22, 0.25, 0.06, 20), 0x8a6a3a, at(H, 5.9, 0.02, 4.5));
  put(Lg, cyl(0.2, 0.1, 0.14, 24), 0xc0903a, at(H, 5.9, 1.45, 4.5));
  // rak dinding: kendi kecil & lempeng tanah liat
  for (const y of [0.6, 1.3, 2.0]) bx(Lg, H, 6.1, 0.2, y, 0.7, 0.06, 2.6, 0x7a4a28);
  bx(Lg, H, 6.42, 0.2, 0, 0.06, 2.1, 2.6, 0x6a4422);
  for (let k = 0; k < 4; k++)
    put(
      Lg,
      sph(0.12, 16, 12),
      [0xb06a3a, 0x2a56a8, 0xa8803a, 0xc8b088][k]!,
      at(H, 6.05, 0.78, -0.7 + k * 0.6),
      Z,
      [1, 1.3, 1],
    );
  for (let k = 0; k < 5; k++)
    bx(Lg, H, 6.05, -0.8 + k * 0.45, 1.36, 0.06, 0.28, 0.2, 0xb88a58, [0, 0, 0.15]);
  const m = new THREE.Mesh(merge(Lg), mat);
  m.name = "home-basic";
  root.add(m);
  addFire(root, anim, ...at(H, tu + 0.22, 0.84, tv + 0.35), 0.28, true);
  addFire(root, anim, ...at(H, 5.9, 1.6, 4.5), 0.42, true);
  const g = glowSprite(0xffb060, 7, 0.22);
  g.position.set(...at(H, 0, 3.2, 0));
  root.add(g);
}

function buildLux(
  H: HomeRoom,
  root: THREE.Group,
  anim: ((t: number) => void)[],
  mat: THREE.Material,
) {
  const Lg: L = [];
  const GD = 0xe0b048,
    LP = 0x2a4a9a;
  // lantai batu kapur + pola papan catur halus (lapis 2 cm di atas lantai)
  bx(Lg, H, 0, 0, -0.25, H.hx * 2 + 0.6, 0.25, H.hz * 2 + 0.6, 0xe8dcc0);
  walls(Lg, H, {
    plaster: 0xf2e6cc,
    dado: LP,
    dadoH: 1.15,
    band: GD,
    door: 0x7a4a28,
    trim: 0xc0903a,
  });
  // pilaster lazuardi berkepala emas & frieze roset di dinding
  for (const sd of [-1, 1])
    for (const v of [-6, -2, 2, 6]) {
      bx(Lg, H, sd * (H.hx - 0.16), v, 0, 0.3, H.h, 0.5, LP);
      bx(Lg, H, sd * (H.hx - 0.18), v, H.h - 0.5, 0.36, 0.25, 0.62, GD);
      bx(Lg, H, sd * (H.hx - 0.18), v, 0, 0.36, 0.2, 0.62, GD);
    }
  for (const u of [-7, -3.5, 3.5, 7]) {
    bx(Lg, H, u, -H.hz + 0.16, 0, 0.5, H.h, 0.3, LP);
    bx(Lg, H, u, -H.hz + 0.18, H.h - 0.5, 0.62, 0.25, 0.36, GD);
  }
  for (let k = 0; k < 14; k++) {
    const u = -H.hx + 0.7 + k * ((H.hx * 2 - 1.4) / 13);
    put(Lg, cyl(0.16, 0.16, 0.04, 16), GD, at(H, u, H.h - 1.1, -H.hz + 0.05), [PI / 2, 0, 0]);
  }
  bx(Lg, H, 0, -H.hz + 0.06, H.h - 1.45, H.hx * 2, 0.7, 0.04, LP);
  // plafon berkaset cedar + roset emas
  bx(Lg, H, 0, 0, H.h, H.hx * 2 + 0.6, 0.2, H.hz * 2 + 0.6, 0x3a5aa8);
  for (let k = -4; k <= 4; k++) bx(Lg, H, k * 2.5, 0, H.h - 0.32, 0.28, 0.3, H.hz * 2, 0x9a6a44);
  for (let k = -3; k <= 3; k++) bx(Lg, H, 0, k * 2.5, H.h - 0.3, H.hx * 2, 0.26, 0.26, 0x8a5a3a);
  for (let i = -4; i < 4; i++)
    for (let j = -3; j < 3; j++)
      put(Lg, cyl(0.28, 0.28, 0.03, 16), GD, at(H, (i + 0.5) * 2.5, H.h - 0.05, (j + 0.5) * 2.5));
  // RANJANG BERKANOPI
  const bu = -8.1,
    bv = -6.3;
  bx(Lg, H, bu, bv, 0.1, 3.2, 0.32, 4.2, 0x7a4a28);
  bx(Lg, H, bu, bv, 0.12, 3.26, 0.05, 4.26, GD);
  bx(Lg, H, bu, bv, 0.42, 3.0, 0.3, 4.0, 0xf2ece0);
  bx(Lg, H, bu, bv + 0.6, 0.7, 3.06, 0.06, 2.7, 0x7a1c4a);
  bx(Lg, H, bu, bv + 0.6, 0.72, 3.08, 0.03, 0.25, GD);
  for (const a of [-0.7, 0.7])
    put(Lg, sph(0.36, 20, 12), 0xf8f0e4, at(H, bu + a, 0.8, bv - 0.1), Z, [1.5, 0.5, 0.85]);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      put(Lg, cyl(0.07, 0.08, 2.9, 20), 0x7a4a28, at(H, bu + a * 1.55, 1.45, bv + b * 2.05));
      put(Lg, sph(0.1, 20, 14), GD, at(H, bu + a * 1.55, 2.95, bv + b * 2.05));
    }
  bx(Lg, H, bu, bv, 2.85, 3.3, 0.1, 4.3, GD);
  bx(Lg, H, bu, bv, 2.95, 3.2, 0.05, 4.2, 0x8a1c3a);
  for (const a of [-1, 1]) bx(Lg, H, bu + a * 1.62, bv, 1.6, 0.03, 1.2, 4.0, 0xc8486a);
  bx(Lg, H, bu, bv - 2.12, 0, 3.3, 1.9, 0.12, 0x6a3a1c);
  bx(Lg, H, bu, bv - 2.05, 1.5, 2.4, 0.2, 0.03, GD);
  // PERMADANI BESAR
  rug(Lg, H, -0.8, 2.2, 7.4, 5.6, 0x8a1c1c, 0xd8a83a, LP);
  // MEJA JAMUAN + hidangan
  const tu = 4.5,
    tv = -5.0;
  bx(Lg, H, tu, tv, 0.76, 5.0, 0.1, 2.2, 0x8a5a30);
  bx(Lg, H, tu, tv, 0.78, 5.06, 0.04, 2.26, GD);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) bx(Lg, H, tu + a * 2.3, tv + b * 0.95, 0, 0.14, 0.76, 0.14, 0x5a3a1c);
  bx(Lg, H, tu, tv, 0.865, 4.4, 0.01, 0.6, 0x34509a);
  for (let k = 0; k < 3; k++) {
    const x = tu - 1.5 + k * 1.5;
    put(Lg, cyl(0.32, 0.28, 0.04, 24), GD, at(H, x, 0.89, tv));
    for (let q = 0; q < 5; q++)
      put(
        Lg,
        sph(0.07, 16, 12),
        [0xd8402a, 0x8ac040, 0xe8b020, 0x9a2a6a, 0xc8843a][(q + k) % 5]!,
        at(H, x - 0.12 + (q % 3) * 0.12, 0.96, tv - 0.06 + (q >> 1) * 0.1),
      );
    put(Lg, cyl(0.04, 0.05, 0.1, 20), GD, at(H, x + 0.5, 0.93, tv + 0.5));
    put(Lg, cyl(0.07, 0.04, 0.09, 20), GD, at(H, x + 0.5, 1.03, tv + 0.5));
  }
  put(Lg, sph(0.13, 20, 14), 0xb0703a, at(H, tu + 2.0, 1.0, tv - 0.6), Z, [1, 1.4, 1]);
  // KURSI EMPUK ×3 (menghadap meja)
  for (const cu of [3.0, 4.5, 6.0]) {
    const cv = H.seat.v;
    bx(Lg, H, cu, cv, 0.38, 0.86, 0.1, 0.86, 0x7a4a28);
    bx(Lg, H, cu, cv, 0.48, 0.8, 0.12, 0.8, 0xa8302a);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        bx(Lg, H, cu + a * 0.37, cv + b * 0.37, 0, 0.08, 0.38, 0.08, 0x5a3a1c);
    bx(Lg, H, cu, cv + 0.41, 0.38, 0.86, 0.95, 0.08, 0x7a4a28);
    bx(Lg, H, cu, cv + 0.37, 0.6, 0.7, 0.6, 0.06, 0xa8302a);
    put(Lg, sph(0.05, 16, 12), GD, at(H, cu, 1.36, cv + 0.41));
  }
  // DIPAN BANTAL di dinding kanan
  bx(Lg, H, 9.45, 1.0, 0, 1.1, 0.45, 3.8, 0x7a4a28);
  bx(Lg, H, 9.45, 1.0, 0.45, 1.04, 0.16, 3.7, 0x34509a);
  for (let k = 0; k < 4; k++)
    put(
      Lg,
      sph(0.24, 20, 12),
      [0xa8302a, 0xe0b048, 0x7a1c4a, 0xa8302a][k]!,
      at(H, 9.75, 0.82, -0.3 + k * 0.85),
      Z,
      [0.7, 1, 1.2],
    );
  // LEMARI cedar berukir
  bx(Lg, H, -9.45, 0, 0, 1.05, 2.4, 2.8, 0x8a5a30);
  bx(Lg, H, -8.91, 0, 0.2, 0.03, 2.0, 2.5, 0x7a4a28);
  for (const v of [-0.62, 0.62]) {
    bx(Lg, H, -8.89, v, 0.4, 0.02, 1.6, 1.0, GD);
    bx(Lg, H, -8.87, v, 0.5, 0.02, 1.4, 0.86, 0x7a4a28);
  }
  bx(Lg, H, -9.45, 0, 2.4, 1.15, 0.12, 2.9, GD);
  // tanaman hias dalam pot
  plant(Lg, H, -9.3, 7.55);
  plant(Lg, H, 9.3, 7.55);
  plant(Lg, H, 9.3, -7.8);
  // tiang lampu perunggu berapi di sudut-sudut
  const lamps: [number, number][] = [
    [-5.3, -7.9],
    [7.9, -7.9],
    [-4.0, 7.8],
    [4.0, 7.8],
  ];
  for (const [u, v] of lamps) {
    put(Lg, cyl(0.26, 0.32, 0.08, 24), 0xc0903a, at(H, u, 0.04, v));
    put(Lg, cyl(0.05, 0.06, 1.7, 16), 0xc0903a, at(H, u, 0.9, v));
    put(Lg, cyl(0.26, 0.12, 0.18, 24), GD, at(H, u, 1.8, v));
  }
  // lampu gantung tengah
  put(Lg, cyl(0.03, 0.03, 2.2, 12), 0xc0903a, at(H, -0.8, H.h - 1.1, 2.2));
  put(Lg, cyl(0.5, 0.22, 0.3, 24), 0xc0903a, at(H, -0.8, H.h - 2.35, 2.2));
  put(Lg, new THREE.TorusGeometry(0.5, 0.04, 6, 18), GD, at(H, -0.8, H.h - 2.2, 2.2), [
    PI / 2,
    0,
    0,
  ]);
  const m = new THREE.Mesh(merge(Lg), mat);
  m.name = "home-lux";
  root.add(m);
  for (const [u, v] of lamps) addFire(root, anim, ...at(H, u, 1.98, v), 0.45, true);
  addFire(root, anim, ...at(H, -0.8, H.h - 2.1, 2.2), 0.6, true);
  const g = glowSprite(0xffc070, 11, 0.2);
  g.position.set(...at(H, 0, 3.6, 0));
  root.add(g);
}

/** bangun kedua interior rumah (dipanggil sekali saat Jelajah Uruk dimulai) */
export function buildHomeInteriors(anim: ((t: number) => void)[]) {
  const root = new THREE.Group();
  root.name = "uruk-homes";
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a1a0c });
  buildBasic(HOMES[0]!, root, anim, mat);
  buildLux(HOMES[1]!, root, anim, mat);
  // REVISI v29: INTERIOR HD — plester dinding bertekstur (sapuan kapi, noda usia) di atas dado, lantai papan cedar
  //  berserat di rumah biasa, mozaik batu kapur di rumah mewah. Lapis 1–3 cm di depan permukaan + polygonOffset → tak berkedip.
  for (const [hi, base, dadoH] of [
    [0, "#e2caa2", 0.95],
    [1, "#f2e6cc", 1.15],
  ] as const) {
    const R = HOMES[hi]!;
    const tx = plasterTexture(base);
    if (!tx) continue;
    const top = dadoH + (hi === 1 ? 0.1 : 0.1);
    const hgt = R.h - top;
    const wm = new THREE.MeshLambertMaterial({
      map: tx,
      emissive: 0x2a1a0c,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const wall = (w: number, x: number, z: number, ry: number, rep: number) => {
      const t = tx.clone();
      t.needsUpdate = true;
      t.repeat.set(rep, hgt / 4);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), wm.clone());
      (m.material as THREE.MeshLambertMaterial).map = t;
      m.position.set(x, HOME_Y + top + hgt / 2, z);
      m.rotation.y = ry;
      root.add(m);
    };
    wall(R.hx * 2, R.x, R.z - R.hz + 0.01, 0, (R.hx * 2) / 4);
    wall(R.hz * 2, R.x - R.hx + 0.01, R.z, PI / 2, (R.hz * 2) / 4);
    wall(R.hz * 2, R.x + R.hx - 0.01, R.z, -PI / 2, (R.hz * 2) / 4);
  }
  {
    const R = HOMES[0]!;
    const pt = plankTexture();
    if (pt) {
      pt.repeat.set((R.hx * 2) / 3, (R.hz * 2) / 3);
      const fl = new THREE.Mesh(
        new THREE.PlaneGeometry(R.hx * 2, R.hz * 2),
        new THREE.MeshLambertMaterial({
          map: pt,
          emissive: 0x1a1006,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
      );
      fl.rotation.x = -PI / 2;
      fl.position.set(R.x, HOME_Y + 0.003, R.z);
      root.add(fl);
    }
  }
  // lantai berpola batu kapur (tekstur mozaik) untuk rumah mewah — 3 cm di atas lantai dasar
  const H = HOMES[1]!;
  const tex = mosaicTexture();
  const fl = new THREE.Mesh(
    new THREE.PlaneGeometry(H.hx * 2 - 0.4, H.hz * 2 - 0.4),
    new THREE.MeshLambertMaterial({
      map: tex,
      color: tex ? 0xe6d6b4 : 0xd8c8a0,
      emissive: 0x1a1006,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  fl.rotation.x = -PI / 2;
  fl.position.set(H.x, HOME_Y + 0.003, H.z);
  root.add(fl);
  // permadani sutra di dinding belakang rumah mewah
  const tt = tapestryTexture();
  if (tt) {
    const tp = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 3.4),
      new THREE.MeshLambertMaterial({ map: tt, emissive: 0x140a04, side: THREE.DoubleSide }),
    );
    tp.position.set(H.x + 5.25, HOME_Y + 2.9, H.z - H.hz + 0.08);
    root.add(tp);
  }
  return root;
}