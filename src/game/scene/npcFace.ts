// REVISI v28 — WAJAH, RAMBUT & PERLENGKAPAN NPC KOTA URUK (warga pria & wanita, prajurit patroli, penjaga pos, Siduri).
//  Dulu wajah warga = satu mesh gelap (mata + alis + BOLA HIDUNG BESAR + mulut) berwarna coklat tua polos → dari jauh
//  tampak seperti noda bermata satu; prajurit memakai kotak janggut hitam setinggi mata seperti visor.
//  Sekarang: wajah memakai WARNA PER-TITIK (sklera putih, iris, kilau mata, alis, bibir hangat) dan diletakkan tepat di
//  permukaan kepala (dihitung dari jari-jari elipsoid kepala) → dua mata jelas tanpa z-fighting. Hidung tetap menyatu
//  dengan warna kulit di mesh kepala. Semua tetap digabung ke geometri InstancedMesh yang ringan.
import * as THREE from "three";
import { cone, cyl, sph, type V3 } from "./builders";
import { put } from "./oasisKit";

const PI = Math.PI,
  TAU = PI * 2;
const Z: V3 = [0, 0, 0];
type L = THREE.BufferGeometry[];
/** elipsoid kepala: pusat (y, z) & jari-jari */
export interface HeadShape {
  cy: number;
  cz: number;
  rx: number;
  ry: number;
  rz: number;
}
/** z permukaan depan kepala pada (x, y) */
export function faceZ(h: HeadShape, x: number, y: number) {
  const q = 1 - (x / h.rx) ** 2 - ((y - h.cy) / h.ry) ** 2;
  return h.cz + h.rz * Math.sqrt(Math.max(0.02, q));
}
const at = (h: HeadShape, x: number, dy: number, out = 0): V3 => [
  x,
  h.cy + dy,
  faceZ(h, x, h.cy + dy) + out,
];

// REVISI v29: WAJAH NPC GAYA KARAKTER PLAYABLE (anime-HD) — dulu sklera putih lebar + garis kelopak LURUS dari ujung ke
//  ujung mata → dari jarak menengah terbaca seperti KACAMATA. Sekarang: iris besar mengisi hampir seluruh tinggi mata,
//  sklera hanya mengintip tipis di sudut & sedikit tertanam ke kepala, kelopak atas berbentuk BUSUR (bukan batang),
//  ujung luar terangkat, dua kilau, lubang hidung, bibir berbentuk. Tiap warga memakai salah satu VARIAN wajah
//  (bentuk mata, warna iris, alis, mulut berbeda) → kerumunan tidak berwajah sama.
export interface FaceVar {
  /** lebar & tinggi mata (pengali) */
  w: number;
  ht: number;
  /** jarak mata dari tengah */
  dx: number;
  /** kemiringan ujung luar (+ = naik/tajam) */
  tilt: number;
  iris: number;
  /** warna terang bagian bawah iris */
  iris2: number;
  brow: number;
  /** tebal alis (pengali) & sudut alis */
  bw: number;
  ba: number;
  /** lebar mulut (pengali) */
  mw: number;
  /** bulu mata ekor (wanita) */
  flick?: number;
  /** semu merah pipi */
  blush?: number;
}
export const MALE_FACES: readonly FaceVar[] = [
  { w: 1, ht: 0.78, dx: 0.046, tilt: 0.08, iris: 0x3a2414, iris2: 0x7a5030, brow: 0x1e140c, bw: 1.15, ba: 0.08, mw: 1 },
  { w: 1.05, ht: 0.62, dx: 0.048, tilt: 0.22, iris: 0x24160c, iris2: 0x6a4424, brow: 0x140c08, bw: 1.4, ba: 0.24, mw: 1.1 },
  { w: 0.96, ht: 0.92, dx: 0.044, tilt: 0.02, iris: 0x5a3a1a, iris2: 0xa8783a, brow: 0x2a1a10, bw: 0.9, ba: -0.02, mw: 0.9 },
];
export const FEMALE_FACES: readonly FaceVar[] = [
  { w: 1.06, ht: 0.95, dx: 0.045, tilt: 0.1, iris: 0x4a2c14, iris2: 0x9a6a34, brow: 0x24160e, bw: 0.75, ba: -0.06, mw: 0.85, flick: 1 },
  { w: 1.1, ht: 1.08, dx: 0.044, tilt: 0.02, iris: 0x6a4420, iris2: 0xc09048, brow: 0x2a1a10, bw: 0.7, ba: -0.1, mw: 0.8, flick: 0.7, blush: 0xd88a7a },
  { w: 1.08, ht: 0.82, dx: 0.046, tilt: 0.24, iris: 0x2a1a10, iris2: 0x7a5030, brow: 0x1a100a, bw: 0.8, ba: 0.04, mw: 0.85, flick: 1.3 },
  // Siduri: mata besar berbinar madu-emas, bulu mata lentik, pipi bersemu
  { w: 1.14, ht: 1.1, dx: 0.045, tilt: 0.12, iris: 0x7a4a18, iris2: 0xe0a848, brow: 0x2a1810, bw: 0.7, ba: -0.08, mw: 0.82, flick: 1.5, blush: 0xe89a8a },
];

/** mata gaya anime-HD: sklera tipis tertanam, iris besar 2 warna, pupil, 2 kilau, kelopak atas berbusur */
function eye(Lg: L, h: HeadShape, sd: number, v: FaceVar, fem: boolean) {
  const s = h.ry / 0.1365;
  const x = sd * v.dx * s,
    p = at(h, x, 0.034 * s);
  const ew = 0.018 * s * v.w,
    eh = 0.018 * s * v.ht * (fem ? 1 : 0.92);
  const ry = sd * 0.32;
  // sklera: putih gading, tertanam (hanya mengintip di sisi iris)
  put(Lg, sph(1, 14, 10), 0xeee6da, [p[0], p[1], p[2] - 0.009 * s], [0, ry, sd * v.tilt * 0.5], [ew, eh, 0.32 * ew]);
  // iris besar (tinggi ±92 % mata) + bagian bawah lebih terang
  put(Lg, sph(1, 14, 10), v.iris, [p[0] - sd * 0.0015 * s, p[1] - 0.0008 * s, p[2] - 0.0045 * s], [0, ry, 0], [ew * 0.62, eh * 0.93, 0.3 * ew]);
  put(Lg, sph(1, 12, 8), v.iris2, [p[0] - sd * 0.0015 * s, p[1] - eh * 0.42, p[2] - 0.0025 * s], [0, ry, 0], [ew * 0.42, eh * 0.38, 0.22 * ew]);
  put(Lg, sph(1, 10, 8), 0x0a0605, [p[0] - sd * 0.0015 * s, p[1], p[2] - 0.0022 * s], [0, ry, 0], [ew * 0.3, eh * 0.5, 0.2 * ew]);
  // kilau mata (besar atas, kecil bawah)
  put(Lg, sph(0.0036 * s, 6, 5), 0xffffff, [p[0] + sd * 0.004 * s, p[1] + eh * 0.42, p[2] + 0.0012 * s]);
  put(Lg, sph(0.0019 * s, 5, 4), 0xffffff, [p[0] - sd * 0.0045 * s, p[1] - eh * 0.45, p[2] + 0.001 * s]);
  // kelopak atas BERBUSUR (setengah torus pipih) — ujung luar sedikit terangkat
  const lid = new THREE.TorusGeometry(1, 0.11, 4, 14, PI);
  put(
    Lg,
    lid,
    0x140c08,
    [p[0], p[1] - eh * 0.08, p[2] - 0.0015 * s],
    [0, ry, sd * v.tilt],
    [ew * 1.04, eh * 1.02, ew * 0.35],
  );
  // ekor bulu mata luar (lentik, wanita lebih panjang)
  const fl = (v.flick ?? 0.4) * (fem ? 1 : 0.6);
  if (fl > 0)
    put(
      Lg,
      cone(0.0032 * s, 0.014 * s * fl, 4),
      0x140c08,
      [p[0] + sd * ew * 1.02, p[1] + eh * 0.28, p[2] - 0.003 * s],
      [0, ry, sd * (-1.05 - v.tilt)],
    );
  // garis lipatan kelopak tipis (memberi kedalaman, warna kulit gelap hangat)
  put(
    Lg,
    new THREE.TorusGeometry(1, 0.06, 3, 12, PI * 0.8),
    0x6a4030,
    [p[0], p[1] + eh * 0.32, p[2] - 0.004 * s],
    [0, ry, PI * 0.1 + sd * v.tilt * 0.6],
    [ew * 0.98, eh * 0.75, ew * 0.3],
  );
}
function brows(Lg: L, h: HeadShape, sd: number, v: FaceVar, fem: boolean) {
  const s = h.ry / 0.1365;
  // alis 3 ruas melengkung (tebal di pangkal → tipis di ujung)
  const seg: [number, number, number, number][] = [
    [v.dx - 0.016, 0.073, 0.32 + v.ba, 1],
    [v.dx + 0.002, 0.079, v.ba * 0.5, 0.85],
    [v.dx + 0.02, 0.075, -0.4 + v.ba * 0.3, 0.65],
  ];
  for (const [dx, dy, rz, th] of seg)
    put(
      Lg,
      new THREE.BoxGeometry(0.021 * s, (fem ? 0.0062 : 0.0095) * s * v.bw * th, 0.007 * s),
      v.brow,
      at(h, sd * dx * s, dy * s, 0.0015),
      [0, sd * 0.32, sd * rz],
    );
}
function nose(Lg: L, h: HeadShape) {
  const s = h.ry / 0.1365;
  for (const sd of [-1, 1])
    put(Lg, sph(0.0045 * s, 6, 4), 0x4a2a1c, at(h, sd * 0.0085 * s, -0.012 * s, 0.009 * s), Z, [1.2, 0.6, 0.6]);
}

/** wajah pria (varian 0..2): iris besar, kelopak berbusur, alis tegas, hidung, bibir */
export function addMaleFace(
  Lg: L,
  h: HeadShape,
  o: { brow?: number; iris?: number; lips?: number; v?: number } = {},
) {
  const s = h.ry / 0.1365;
  const base = MALE_FACES[(o.v ?? 0) % MALE_FACES.length]!;
  const v: FaceVar = { ...base, brow: o.brow ?? base.brow, iris: o.iris ?? base.iris };
  for (const sd of [-1, 1]) {
    eye(Lg, h, sd, v, false);
    brows(Lg, h, sd, v, false);
  }
  nose(Lg, h);
  const m = at(h, 0, -0.054 * s, 0.001);
  // bibir: garis tengah gelap + bibir bawah sedikit penuh
  put(Lg, new THREE.BoxGeometry(0.04 * s * v.mw, 0.0045 * s, 0.006 * s), 0x5a2a1e, [m[0], m[1] + 0.003 * s, m[2]]);
  put(Lg, sph(1, 10, 6), o.lips ?? 0x9a5a44, [0, m[1] - 0.004 * s, m[2] - 0.004 * s], Z, [0.017 * s * v.mw, 0.0055 * s, 0.006 * s]);
}

/** wajah wanita (varian 0..3; 3 = Siduri): mata lebih besar & lentik, alis tipis melengkung, bibir lembut, pipi bersemu */
export function addFemaleFace(
  Lg: L,
  h: HeadShape,
  o: { brow?: number; iris?: number; lips?: number; v?: number } = {},
) {
  const s = h.ry / 0.1365,
    base = FEMALE_FACES[(o.v ?? 0) % FEMALE_FACES.length]!;
  const v: FaceVar = { ...base, brow: o.brow ?? base.brow, iris: o.iris ?? base.iris };
  const lips = o.lips ?? 0xb85048;
  for (const sd of [-1, 1]) {
    eye(Lg, h, sd, v, true);
    brows(Lg, h, sd, v, true);
    if (v.blush)
      put(Lg, sph(1, 10, 6), v.blush, at(h, sd * 0.06 * s, -0.018 * s, -0.004 * s), [0, sd * 0.5, 0], [0.022 * s, 0.011 * s, 0.006 * s]);
  }
  nose(Lg, h);
  // bibir: atas berbentuk busur cupid, bawah lebih penuh
  const m = at(h, 0, -0.05 * s, 0.0005);
  for (const sd of [-1, 1])
    put(
      Lg,
      sph(0.012 * s, 8, 6),
      lips,
      [sd * 0.0085 * s * v.mw, m[1] + 0.004 * s, m[2] - 0.004 * s],
      [0, 0, sd * -0.35],
      [1.25 * v.mw, 0.42, 0.55],
    );
  put(Lg, sph(0.015 * s, 10, 6), lips, [0, m[1] - 0.004 * s, m[2] - 0.005 * s], Z, [1.3 * v.mw, 0.55, 0.6]);
  put(Lg, new THREE.BoxGeometry(0.03 * s * v.mw, 0.0028 * s, 0.004 * s), 0x6a2a24, [0, m[1], m[2] + 0.002 * s]);
  // kilau bibir kecil
  put(Lg, sph(0.0028 * s, 5, 4), 0xf0c0b0, [0.004 * s, m[1] - 0.006 * s, m[2] + 0.0035 * s]);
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

/** kepala prajurit gagah: helm kerucut perunggu (pelindung pipi & hidung, jambul merah), wajah jelas, janggut ikal */
export function addWarriorHead(
  Lg: L,
  o: { cy: number; skin: number; bronze: number; gold: number; crest: number; beard: number; v?: number },
) {
  const h: HeadShape = { cy: o.cy, cz: 0.005, rx: 0.13, ry: 0.13, rz: 0.13 };
  put(Lg, cyl(0.062, 0.072, 0.15, 14), o.skin, [0, o.cy - 0.14, 0]);
  // REVISI v29: kepala prajurit HD — tengkorak halus, rahang tegas, tulang pipi
  put(Lg, sph(0.13, 24, 18), o.skin, [0, o.cy, 0.005]);
  put(Lg, sph(0.1, 18, 12), o.skin, [0, o.cy - 0.06, 0.03], Z, [1, 0.85, 0.92]);
  for (const sd of [-1, 1]) put(Lg, sph(0.038, 10, 8), o.skin, [sd * 0.07, o.cy - 0.02, 0.085], Z, [1, 0.8, 0.7]);
  for (const sd of [-1, 1])
    put(Lg, sph(0.03, 6, 5), o.skin, [sd * 0.128, o.cy - 0.005, 0], Z, [0.5, 1, 0.8]);
  put(
    Lg,
    sph(0.026, 12, 9),
    o.skin,
    [0, o.cy - 0.012, faceZ(h, 0, o.cy - 0.012) - 0.004],
    Z,
    [0.75, 1.1, 1],
  );
  addMaleFace(Lg, h, { brow: o.beard, v: o.v ?? 0 });
  addBeard(Lg, h, o.beard, 1.05);
  // helm
  put(Lg, cone(0.148, 0.3, 28), o.bronze, [0, o.cy + 0.22, -0.005]);
  put(Lg, cyl(0.15, 0.152, 0.06, 28), o.bronze, [0, o.cy + 0.08, -0.005]);
  put(
    Lg,
    new THREE.TorusGeometry(0.152, 0.011, 6, 36),
    o.gold,
    [0, o.cy + 0.055, -0.005],
    [PI / 2, 0, 0],
  );
  put(Lg, new THREE.BoxGeometry(0.022, 0.085, 0.016), o.bronze, [
    0,
    o.cy + 0.03,
    faceZ(h, 0, o.cy + 0.03) + 0.008,
  ]);
  for (const sd of [-1, 1])
    put(
      Lg,
      new THREE.BoxGeometry(0.022, 0.1, 0.085),
      o.bronze,
      [sd * 0.135, o.cy - 0.02, 0.03],
      [0, 0, sd * 0.1],
    );
  // jambul / plume merah melengkung dari depan ke belakang
  for (let k = 0; k < 6; k++) {
    const a = -0.6 + (k / 5) * 1.5;
    put(
      Lg,
      sph(0.035, 6, 5),
      o.crest,
      [0, o.cy + 0.36 + Math.cos(a) * 0.04, Math.sin(a) * 0.12 - 0.02],
      Z,
      [0.55, 1, 1.1],
    );
  }
  put(Lg, sph(0.024, 10, 8), o.gold, [0, o.cy + 0.38, 0]);
  // REVISI v29: rusuk helm bertingkat + paku keling emas di pelindung pipi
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