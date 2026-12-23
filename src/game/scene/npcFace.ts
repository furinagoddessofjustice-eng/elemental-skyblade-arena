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

/** mata realistis: sklera putih, iris, pupil & kilau kecil */
function eye(
  Lg: L,
  h: HeadShape,
  sd: number,
  o: { w: number; ht: number; iris: number; dy: number; dx: number; lash?: number },
) {
  const s = h.ry / 0.1365;
  const x = sd * o.dx * s,
    p = at(h, x, o.dy * s);
  put(
    Lg,
    sph(0.02 * s, 10, 7),
    0xf4efe6,
    [p[0], p[1], p[2] - 0.006 * s],
    [0, sd * 0.25, 0],
    [o.w, o.ht, 0.45],
  );
  put(Lg, sph(0.0115 * s, 9, 6), o.iris, [p[0], p[1] - 0.001 * s, p[2] + 0.0005], Z, [1, 1, 0.42]);
  put(
    Lg,
    sph(0.0062 * s, 7, 5),
    0x0c0806,
    [p[0], p[1] - 0.001 * s, p[2] + 0.0035 * s],
    Z,
    [1, 1, 0.4],
  );
  put(Lg, sph(0.0034 * s, 5, 4), 0xffffff, [
    p[0] - sd * 0.0035 * s,
    p[1] + 0.004 * s,
    p[2] + 0.0055 * s,
  ]);
  // kelopak atas / garis celak (kohl khas Mesopotamia)
  if (o.lash)
    put(
      Lg,
      new THREE.BoxGeometry(0.046 * s * o.w, 0.0055 * s, 0.006 * s),
      o.lash,
      [p[0] + sd * 0.004 * s, p[1] + 0.0125 * s * o.ht, p[2] + 0.001],
      [0, sd * 0.25, sd * -0.14],
    );
}

/** wajah pria: dua mata jelas, alis rapi, mulut — TANPA bola hidung (hidung di mesh kepala) */
export function addMaleFace(
  Lg: L,
  h: HeadShape,
  o: { brow?: number; iris?: number; lips?: number } = {},
) {
  const s = h.ry / 0.1365,
    brow = o.brow ?? 0x241610;
  for (const sd of [-1, 1]) {
    eye(Lg, h, sd, {
      w: 1.2,
      ht: 0.72,
      iris: o.iris ?? 0x3a2414,
      dy: 0.036,
      dx: 0.045,
      lash: 0x1a100a,
    });
    const b = at(h, sd * 0.046 * s, 0.067 * s, 0.003);
    put(Lg, new THREE.BoxGeometry(0.046 * s, 0.012 * s, 0.012 * s), brow, b, [
      0,
      sd * 0.3,
      sd * 0.1,
    ]);
  }
  const m = at(h, 0, -0.052 * s, 0.001);
  put(Lg, new THREE.BoxGeometry(0.044 * s, 0.008 * s, 0.008 * s), o.lips ?? 0x8a4a38, m);
  put(Lg, new THREE.BoxGeometry(0.036 * s, 0.006 * s, 0.006 * s), 0x5a2a1e, [
    m[0],
    m[1] + 0.0065 * s,
    m[2] + 0.0005,
  ]);
}

/** wajah wanita: mata lebih besar & proporsional dengan celak, alis tipis melengkung, bibir lembut berwarna hangat */
export function addFemaleFace(
  Lg: L,
  h: HeadShape,
  o: { brow?: number; iris?: number; lips?: number } = {},
) {
  const s = h.ry / 0.1365,
    brow = o.brow ?? 0x2a1810,
    lips = o.lips ?? 0xb85048;
  for (const sd of [-1, 1]) {
    eye(Lg, h, sd, {
      w: 1.32,
      ht: 0.86,
      iris: o.iris ?? 0x5a3418,
      dy: 0.034,
      dx: 0.044,
      lash: 0x120a08,
    });
    // alis tipis melengkung: dua ruas miring membentuk busur
    for (const [dx, dy, rz] of [
      [0.033, 0.064, 0.32],
      [0.052, 0.068, -0.05],
      [0.068, 0.063, -0.42],
    ] as const)
      put(
        Lg,
        new THREE.BoxGeometry(0.02 * s, 0.006 * s, 0.008 * s),
        brow,
        at(h, sd * dx * s, dy * s, 0.002),
        [0, sd * 0.32, sd * rz],
      );
  }
  // bibir: atas tipis berbentuk busur, bawah lebih penuh
  const m = at(h, 0, -0.05 * s, 0.0005);
  for (const sd of [-1, 1])
    put(
      Lg,
      sph(0.012 * s, 8, 6),
      lips,
      [sd * 0.009 * s, m[1] + 0.004 * s, m[2] - 0.004 * s],
      [0, 0, sd * -0.35],
      [1.3, 0.45, 0.55],
    );
  put(
    Lg,
    sph(0.015 * s, 10, 6),
    lips,
    [0, m[1] - 0.004 * s, m[2] - 0.005 * s],
    Z,
    [1.35, 0.55, 0.6],
  );
  put(Lg, new THREE.BoxGeometry(0.03 * s, 0.003 * s, 0.004 * s), 0x6a2a24, [
    0,
    m[1],
    m[2] + 0.002 * s,
  ]);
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
  o: { cy: number; skin: number; bronze: number; gold: number; crest: number; beard: number },
) {
  const h: HeadShape = { cy: o.cy, cz: 0.005, rx: 0.13, ry: 0.13, rz: 0.13 };
  put(Lg, cyl(0.062, 0.072, 0.15, 9), o.skin, [0, o.cy - 0.14, 0]);
  put(Lg, sph(0.13, 14, 10), o.skin, [0, o.cy, 0.005]);
  for (const sd of [-1, 1])
    put(Lg, sph(0.03, 6, 5), o.skin, [sd * 0.128, o.cy - 0.005, 0], Z, [0.5, 1, 0.8]);
  put(
    Lg,
    sph(0.026, 7, 6),
    o.skin,
    [0, o.cy - 0.012, faceZ(h, 0, o.cy - 0.012) - 0.004],
    Z,
    [0.75, 1.1, 1],
  );
  addMaleFace(Lg, h, { brow: o.beard });
  addBeard(Lg, h, o.beard, 1.05);
  // helm
  put(Lg, cone(0.148, 0.3, 16), o.bronze, [0, o.cy + 0.22, -0.005]);
  put(Lg, cyl(0.15, 0.152, 0.06, 16), o.bronze, [0, o.cy + 0.08, -0.005]);
  put(
    Lg,
    new THREE.TorusGeometry(0.152, 0.011, 5, 22),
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
  put(Lg, sph(0.024, 7, 5), o.gold, [0, o.cy + 0.38, 0]);
}

/** badan prajurit gagah (tanpa kaki): rok berumbai, zirah sisik, bahu lebar ber-pauldron, sabuk emas, jubah,
 *  lengan perisai kiri + perisai bundar dengan roset */
export function addWarriorBody(
  Lg: L,
  o: { tunic: number; cape: number; skin: number; bronze: number; gold: number },
) {
  put(Lg, cyl(0.21, 0.31, 0.5, 14), o.tunic, [0, 0.78, 0]);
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
  put(Lg, cyl(0.25, 0.2, 0.5, 14), o.tunic, [0, 1.25, 0]);
  put(Lg, sph(0.25, 14, 7), o.tunic, [0, 1.46, 0], Z, [1.12, 0.42, 0.82]);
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
  put(Lg, cyl(0.235, 0.235, 0.085, 16), o.gold, [0, 1.02, 0]);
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
    put(Lg, sph(0.115, 10, 7), o.bronze, [sd * 0.27, 1.45, 0], Z, [1.15, 0.72, 1.1]);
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
  put(Lg, cyl(0.064, 0.052, 0.55, 9), o.skin, [0.29, 1.14, 0.02], [0.1, 0, 0.12]);
  put(Lg, cyl(0.06, 0.06, 0.08, 9), o.gold, [0.31, 0.98, 0.04], [0.1, 0, 0.12]);
  // perisai bundar perunggu + roset 8 kelopak
  put(Lg, cyl(0.45, 0.45, 0.05, 24), o.bronze, [0.4, 1.1, 0.12], [0, 0, PI / 2]);
  put(Lg, new THREE.TorusGeometry(0.43, 0.027, 5, 26), o.gold, [0.426, 1.1, 0.12], [0, PI / 2, 0]);
  put(Lg, new THREE.TorusGeometry(0.27, 0.016, 4, 22), o.gold, [0.428, 1.1, 0.12], [0, PI / 2, 0]);
  put(Lg, sph(0.085, 9, 7), o.gold, [0.44, 1.1, 0.12]);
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
  put(Lg, cyl(0.064, 0.052, 0.55, 9), o.skin, [-0.27, 1.18, 0.12], [-0.7, 0, -0.08]);
  put(Lg, cyl(0.058, 0.058, 0.08, 9), o.gold, [-0.29, 1.03, 0.25], [-0.7, 0, -0.08]);
  put(Lg, sph(0.062, 7, 5), o.skin, [-0.3, 0.98, 0.3]);
  put(Lg, cyl(0.026, 0.026, 2.75, 6), 0x4a3422, [-0.3, 1.35, 0.32]);
  put(Lg, cone(0.065, 0.32, 6), 0xdcdcd4, [-0.3, 2.87, 0.32]);
  put(Lg, cyl(0.04, 0.04, 0.09, 6), o.gold, [-0.3, 2.68, 0.32]);
  put(Lg, cone(0.075, 0.2, 7), o.crest, [-0.3, 2.57, 0.32], [PI, 0, 0]);
  put(Lg, sph(0.035, 6, 5), o.gold, [-0.3, 0.0 + 0.02, 0.32]);
}