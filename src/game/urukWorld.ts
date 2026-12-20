// REVISI JELAJAH URUK — data dunia MURNI (tanpa three.js) untuk Arena Enkidu (oasis) + Kerajaan Uruk yang bisa dijelajahi.
// Dipakai bersama oleh engine (tinggi lantai, tabrakan, batas dunia), scene (membangun kota persis di tempat yang sama)
// dan HUD (nama lokasi & peta mini). Semua acak memakai benih tetap → kota SELALU sama di semua perangkat.
//
// Tata letak kota mengikuti gambar referensi: tembok kota bundar bermenara & bergerigi, Gerbang Ishtar biru lazuardi
// di depan (menghadap arena), jalan raya ke alun-alun, KANAL MELINGKAR dengan 4 jembatan + 2 kanal cabang, ZIGGURAT
// agung 3 tingkat bertangga utama panjang + 2 tangga samping, rumah bata lumpur padat di antara jalan-jalan, ISTANA
// RAJA GILGAMESH (aula singgasana), ladang & kebun kurma di luar tembok, Sungai Eufrat melingkari belakang kota.

/** HARUS sama dengan PRACTICE_R (rules.ts) — dicek di tes. Tidak di-import agar tidak ada import melingkar. */
export const OASIS_R = 100;
const R = OASIS_R;
const PI = Math.PI,
  TAU = PI * 2;
const sm = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------- KOTA: posisi & sumbu lokal
/** sudut & jarak pusat kota dari pusat arena (REVISI: kota lebih dekat → bisa dicapai berjalan kaki) */
export const CITY_A = Math.atan2(-600, -190) + 0.42;
export const CITY_D = R + 300;
export const CX = Math.cos(CITY_A) * CITY_D;
export const CZ = Math.sin(CITY_A) * CITY_D;
/** jari-jari tembok kota (pusat tebal tembok) */
export const WALL_R = 140;
export const WALL_T = 6;
export const WALL_H = 14;
export const GATE_D = CITY_D - WALL_R;
/** tinggi tanah kota (diratakan) */
export const CY = 1.2;
/** arah "depan" kota = menuju arena; s = samping */
const FACE = Math.atan2(-CZ, -CX);
export const FX = Math.cos(FACE),
  FZ = Math.sin(FACE),
  SX = -FZ,
  SZ = FX;
/** rotasi Y three.js agar sumbu lokal Z sebuah kotak = sumbu f (depan) & X = sumbu s */
export const CITY_ROT = -FACE + PI / 2;
export function toLocal(x: number, z: number): [number, number] {
  const dx = x - CX,
    dz = z - CZ;
  return [dx * FX + dz * FZ, dx * SX + dz * SZ];
}
export function toWorld(f: number, s: number): [number, number] {
  return [CX + FX * f + SX * s, CZ + FZ * f + SZ * s];
}
/** arah jalan prosesi dari arena ke kota */
export const CDX = Math.cos(CITY_A),
  CDZ = Math.sin(CITY_A);

// ---------------------------------------------------------------- SUNGAI EUFRAT (melingkari belakang & sisi timur kota)
export const RIVER_HALF_W = 16;
let _river: [number, number, number][] | null = null;
/** Titik sampel [x, z, jarak kumulatif]. Kurva Catmull-Rom mulus. */
export function riverPath(_R = R): [number, number, number][] {
  if (_river) return _river;
  const back = (f: number, s: number) => toWorld(f, s);
  // REVISI: sungai lewat DI BELAKANG kota (seperti gambar), lalu turun menyusuri sisi timur arena
  const ctl: [number, number][] = [
    [-575, -300],
    back(-150, 250),
    back(-205, 110),
    back(-215, -40),
    back(-185, -190),
    [360, -420],
    [335, -230],
    [282, -40],
    [252, 150],
    [150, 330],
    [10, 520],
    [-120, 645],
  ];
  const P = (i: number) => ctl[Math.max(0, Math.min(ctl.length - 1, i))]!;
  const pts: [number, number, number][] = [];
  const SUB = 26;
  let acc = 0,
    px = 0,
    pz = 0;
  for (let i = 0; i < ctl.length - 1; i++)
    for (let k = 0; k < SUB; k++) {
      if (i > 0 && k === 0 && pts.length) continue;
      const t = k / SUB,
        t2 = t * t,
        t3 = t2 * t;
      const p0 = P(i - 1),
        p1 = P(i),
        p2 = P(i + 1),
        p3 = P(i + 2);
      const cr = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      const x = cr(p0[0], p1[0], p2[0], p3[0]),
        z = cr(p0[1], p1[1], p2[1], p3[1]);
      if (pts.length) acc += Math.hypot(x - px, z - pz);
      pts.push([x, z, acc]);
      px = x;
      pz = z;
    }
  const L = ctl[ctl.length - 1]!;
  acc += Math.hypot(L[0] - px, L[1] - pz);
  pts.push([L[0], L[1], acc]);
  _river = pts;
  return pts;
}
let _rb: [number, number, number, number] | null = null;
export function riverDist(x: number, z: number) {
  const RIV = riverPath();
  if (!_rb) {
    let a = Infinity,
      b = -Infinity,
      c = Infinity,
      d = -Infinity;
    for (const [px, pz] of RIV) {
      a = Math.min(a, px);
      b = Math.max(b, px);
      c = Math.min(c, pz);
      d = Math.max(d, pz);
    }
    _rb = [a, b, c, d];
  }
  if (x < _rb[0] - 80 || x > _rb[1] + 80 || z < _rb[2] - 80 || z > _rb[3] + 80) return 1e9;
  let best = 1e18;
  for (let i = 0; i < RIV.length - 1; i++) {
    const [ax, az] = RIV[i]!,
      [bx, bz] = RIV[i + 1]!,
      dx = bx - ax,
      dz = bz - az;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const ex = ax + dx * u - x,
      ez = az + dz * u - z,
      q = ex * ex + ez * ez;
    if (q < best) best = q;
  }
  return Math.sqrt(best);
}
export const riverMask = (x: number, z: number) => 1 - sm(RIVER_HALF_W - 2, RIVER_HALF_W + 34, riverDist(x, z));

// ---------------------------------------------------------------- MEDAN: bukit pasir, kolam oasis, jalan prosesi
export const PONDS = [
  { a: 0.55, d: R + 42, r: 30 },
  { a: 2.5, d: R + 60, r: 22 },
  { a: 4.3, d: R + 38, r: 18 },
  { a: 5.5, d: R + 85, r: 26 },
];
export const pondAt = (x: number, z: number) => {
  let m = 0;
  for (const p of PONDS) {
    const px = Math.cos(p.a) * p.d,
      pz = Math.sin(p.a) * p.d,
      dd = Math.hypot(x - px, z - pz);
    m = Math.max(m, 1 - Math.min(1, Math.max(0, dd - p.r) / 22));
  }
  return m;
};
/** kota + ladang diratakan sampai radius 200 dari pusat kota, lalu menyatu ke bukit pasir */
export const cityMask = (x: number, z: number) => {
  const dd = Math.hypot(x - CX, z - CZ);
  const u = 1 - Math.min(1, Math.max(0, dd - 200) / 60);
  return u * u * (3 - 2 * u);
};
const ghRaw = (x: number, z: number, d: number) => {
  const u0 = Math.min(1, Math.max(0, d - (R + 6)) / 110),
    u = u0 * u0 * (3 - 2 * u0);
  const s1 = (v: number) => {
    const q = 0.5 + 0.5 * v;
    return q * q * (3 - 2 * q);
  };
  const w1 = x * 0.011 + z * 0.005 + Math.sin(z * 0.006 + x * 0.002) * 1.4;
  const dune1 = s1(Math.sin(w1)) * 11;
  const w2 = x * 0.005 - z * 0.009 + Math.sin(x * 0.004) * 1.6;
  const dune2 = s1(Math.sin(w2)) * 8;
  const roll = Math.sin(x * 0.021 + Math.sin(z * 0.013) * 1.5) * 2 + Math.sin(z * 0.027 + x * 0.011) * 1.6;
  const far = Math.min(1, Math.max(0, d - (R + 200)) / 300);
  return -0.6 + u * (roll + 3 + dune1 + dune2 * (0.7 + far * 0.5)) * (1 + far * 0.35);
};
const gh = (x: number, z: number, d: number) => {
  const cm = cityMask(x, z);
  return cm >= 1 ? CY : ghRaw(x, z, d) * (1 - cm) + CY * cm;
};
export const roadY = (d: number) => -0.45 + (CY + 0.45) * sm(R + 3, GATE_D - 20, d);
export const roadMask = (x: number, z: number) => {
  const al = x * CDX + z * CDZ,
    lat = Math.abs(-x * CDZ + z * CDX);
  if (al < R || al > GATE_D + 30) return 0;
  return 1 - sm(10, 24, lat);
};
/** tinggi tanah alami (pasir, kolam, jalan, sungai) — persis yang dipakai mesh medan */
export function groundY(x: number, z: number) {
  const d = Math.hypot(x, z),
    pm = pondAt(x, z),
    base = gh(x, z, d) * (1 - pm) - pm * 0.9,
    rm = roadMask(x, z);
  const b2 = rm > 0 ? base * (1 - rm) + roadY(x * CDX + z * CDZ) * rm : base;
  const vm = riverMask(x, z);
  return vm > 0 ? b2 * (1 - vm) + -2.6 * vm : b2;
}

// ---------------------------------------------------------------- TATA KOTA (koordinat lokal f = depan, s = samping)
export const ZIG = {
  tiers: [
    { half: 32, top: 12 },
    { half: 22, top: 22 },
    { half: 14, top: 31 },
  ],
  shrine: { half: 7, top: 40 },
  /** tangga utama: lebar |s| < w, dari f0 (tanah) naik ke f1 (puncak tingkat 3) */
  stair: { w: 5, f0: 62, f1: 14, top: 31 },
  /** tangga samping di muka depan tingkat 1 */
  side: { f0: 32.5, f1: 38, s0: 33, s1: 10, top: 12 },
};
export const CANAL = { r0: 74, r1: 83, spokes: [PI / 4, -PI / 4], spokeTo: 128, spokeW: 3.5, bridgeW: 5 };
/** jembatan kanal melingkar: sudut θ (0 = depan) */
export const RING_BRIDGES = [0, PI / 2, -PI / 2, PI];
export const RING_STREET = { r0: 100, r1: 106 };
/** jembatan kanal cabang (di jalan melingkar) */
export const SPOKE_BRIDGE_R = 103;
export const GATES = [
  { a: 0, w: 6.5, main: true },
  { a: (3 * PI) / 4, w: 5, main: false },
  { a: (-3 * PI) / 4, w: 5, main: false },
];
export const PALACE = {
  f0: -17,
  f1: 17,
  s0: -124,
  s1: -96,
  wall: 1.6,
  h: 11,
  door: 4,
  floor: 0.4,
  /** halaman depan istana */
  court: { s0: -96, s1: -86 },
  cols: [-8, 8].flatMap((f) => [-101, -106, -111, -116].map((s) => [f, s] as [number, number])),
  dais: { f: 7, s: [-116.5, -118, -119.5] },
  throne: { f: 0, s: -121.4 },
  siduri: { f: 3.6, s: -119.6 },
  guards: [
    [-11.5, -102],
    [11.5, -102],
    [-11.5, -110],
    [11.5, -110],
    [-6, -117.5],
    [6.4, -116.6],
    [-6.2, -93.5],
    [6.2, -93.5],
  ] as [number, number][],
};
export interface House {
  f: number;
  s: number;
  w: number;
  d: number;
  h: number;
  c: number;
  up: number;
  pool: boolean;
}
export interface Box {
  f0: number;
  f1: number;
  s0: number;
  s1: number;
  top: number;
}
/** jalan radial (gang besar) dari jalan melingkar ke tembok */
export const RADIAL = [PI / 8, (3 * PI) / 8, (5 * PI) / 8, (7 * PI) / 8, PI, -PI / 8, (-3 * PI) / 8, (-5 * PI) / 8, (-7 * PI) / 8, PI / 2];
const angDiff = (a: number, b: number) => Math.abs(((a - b + PI * 3) % TAU) - PI);
function inStreet(f: number, s: number, pad: number) {
  const r = Math.hypot(f, s),
    th = Math.atan2(s, f);
  if (f > 0 && Math.abs(s) < 8 + pad) return true; // jalan raya gerbang → alun-alun
  if (r > RING_STREET.r0 - pad * 1.15 && r < RING_STREET.r1 + pad * 1.15) return true;
  for (const a of RADIAL) if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < 3 + pad) return true;
  for (const a of CANAL.spokes) if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < CANAL.spokeW + 2.5 + pad) return true;
  for (const g of GATES) if (!g.main && Math.cos(th - g.a) > 0 && Math.abs(r * Math.sin(th - g.a)) < g.w + 2 + pad) return true;
  if (f > 112 && Math.abs(s) < 24) return true; // pasar di balik Gerbang Ishtar
  if (Math.abs(f) < 27 && s < -84) return true; // kompleks istana
  return false;
}
let _layout: ReturnType<typeof buildLayout> | null = null;
function buildLayout() {
  const r = rng(77017);
  const houses: House[] = [];
  const SP = 8.2;
  for (let f = -136; f <= 136; f += SP)
    for (let s = -136; s <= 136; s += SP) {
      const jf = f + (r() - 0.5) * 1.6,
        js = s + (r() - 0.5) * 1.6,
        rr = Math.hypot(jf, js);
      const w = 5 + r() * 2.4,
        d = 5 + r() * 2.4,
        h = 3.6 + r() * 3.4 + (rr < 100 ? 1.5 : 0),
        c = Math.floor(r() * 5),
        up = r(),
        pool = r() < 0.08;
      if (rr < CANAL.r1 + 6 + 3 || rr > WALL_R - WALL_T / 2 - 4.5) continue;
      if (inStreet(jf, js, Math.max(w, d) * 0.42)) continue;
      houses.push({ f: jf, s: js, w, d, h, c, up: up < 0.32 ? 2.2 + up * 4 : 0, pool });
    }
  // kios pasar (atap kain) di alun-alun depan ziggurat & di balik gerbang
  const stalls: { f: number; s: number; yaw: number; c: number }[] = [];
  for (const sd of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const a = sd * (0.42 + i * 0.19);
      stalls.push({ f: Math.cos(a) * 55, s: Math.sin(a) * 55, yaw: a, c: Math.floor(r() * 4) });
    }
  for (const sd of [-1, 1])
    for (let i = 0; i < 4; i++) stalls.push({ f: 117 + i * 4.6, s: sd * 15, yaw: sd > 0 ? PI / 2 : -PI / 2, c: Math.floor(r() * 4) });
  // ladang di luar tembok (petak-petak + kebun kurma)
  const fields: { f: number; s: number; w: number; d: number; yaw: number; kind: number }[] = [];
  for (let ring = 0; ring < 3; ring++) {
    const rr = 160 + ring * 13,
      n = Math.round((TAU * rr) / 15);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + ring * 0.07;
      if (angDiff(a, 0) < 0.13 || GATES.some((g) => !g.main && angDiff(a, g.a) < 0.09)) continue;
      const f = Math.cos(a) * rr,
        s = Math.sin(a) * rr;
      const [wx, wz] = toWorld(f, s);
      if (riverDist(wx, wz) < RIVER_HALF_W + 10) continue;
      fields.push({ f, s, w: 12, d: 10.5, yaw: a, kind: Math.floor(r() * 4) });
    }
  }
  // kotak tabrakan & tinggi lantai (rumah, kios, istana, menara gerbang)
  const boxes: Box[] = [];
  const bx = (fc: number, sc: number, hw: number, hd: number, top: number) =>
    boxes.push({ f0: fc - hd, f1: fc + hd, s0: sc - hw, s1: sc + hw, top });
  for (const h of houses) bx(h.f, h.s, h.w / 2, h.d / 2, CY + h.h);
  for (const st of stalls) bx(st.f, st.s, 1.5, 1.5, CY + 2.6);
  // istana: dinding, tiang, singgasana, penjaga
  const P = PALACE;
  const wallBox = (f0: number, f1: number, s0: number, s1: number) => boxes.push({ f0, f1, s0, s1, top: CY + P.h });
  wallBox(P.f0, P.f1, P.s0, P.s0 + P.wall); // belakang
  wallBox(P.f0, P.f0 + P.wall, P.s0, P.s1); // kiri
  wallBox(P.f1 - P.wall, P.f1, P.s0, P.s1); // kanan
  wallBox(P.f0, -P.door, P.s1 - P.wall, P.s1); // depan (kiri pintu)
  wallBox(P.door, P.f1, P.s1 - P.wall, P.s1); // depan (kanan pintu)
  for (const [f, s] of P.cols) bx(f, s, 0.9, 0.9, CY + P.h);
  bx(P.throne.f, P.throne.s, 1.9, 1.3, CY + 6);
  bx(P.siduri.f, P.siduri.s, 0.45, 0.45, CY + 3);
  for (const [f, s] of P.guards) bx(f, s, 0.5, 0.5, CY + 3);
  // menara sudut istana
  for (const ef of [P.f0, P.f1]) for (const es of [P.s0, P.s1]) bx(ef, es, 3, 3, CY + P.h + 6);
  // menara Gerbang Ishtar & gerbang belakang
  for (const g of GATES) {
    const ca = Math.cos(g.a),
      sa = Math.sin(g.a);
    for (const sd of [-1, 1]) {
      const off = g.w + (g.main ? 5 : 3.5);
      const fc = ca * WALL_R - sa * off * sd,
        sc = sa * WALL_R + ca * off * sd;
      const hw = g.main ? 5 : 3.5;
      boxes.push({ f0: fc - hw - 1, f1: fc + hw + 1, s0: sc - hw - 1, s1: sc + hw + 1, top: CY + 26 });
    }
  }
  // grid ruang (sel 8 m) agar pencarian kotak cepat
  const CELL = 8,
    N = Math.ceil((WALL_R + 70) / CELL) * 2,
    O = N / 2;
  const grid: number[][] = Array.from({ length: N * N }, () => []);
  boxes.forEach((b, i) => {
    for (let gi = Math.floor(b.f0 / CELL) + O; gi <= Math.floor(b.f1 / CELL) + O; gi++)
      for (let gj = Math.floor(b.s0 / CELL) + O; gj <= Math.floor(b.s1 / CELL) + O; gj++)
        if (gi >= 0 && gj >= 0 && gi < N && gj < N) grid[gi * N + gj]!.push(i);
  });
  return { houses, stalls, fields, boxes, grid, CELL, N, O };
}
export function urukLayout() {
  return (_layout ??= buildLayout());
}

// ---------------------------------------------------------------- TINGGI LANTAI & TABRAKAN
/** lantai yang tidak bisa dilewati (air, dinding, di luar batas dunia) */
export const BLOCK = 1e4;
/** tinggi anak tangga maksimum yang bisa dinaiki dalam satu langkah */
export const STEP_UP = 1.35;
/** batas dunia jelajah (dari pusat arena): di luar ini bukit pasir tinggi */
export const EXPLORE_R = 585;
function inGateGap(th: number) {
  for (const g of GATES) if (angDiff(th, g.a) * WALL_R < g.w) return true;
  return false;
}
function inPalaceHall(f: number, s: number) {
  const P = PALACE;
  return f > P.f0 && f < P.f1 && s > P.s0 && s < P.s1;
}
/** tinggi lantai kota pada titik lokal (f,s) — BLOCK bila tidak bisa dilewati; -Infinity bila di luar kota */
export function cityFloor(f: number, s: number): number {
  const r = Math.hypot(f, s);
  if (r > WALL_R + 60) return -Infinity;
  const th = Math.atan2(s, f);
  // tembok kota
  if (Math.abs(r - WALL_R) < WALL_T / 2 && !inGateGap(th)) return BLOCK;
  let y = CY;
  // kanal melingkar & jembatan
  if (r > CANAL.r0 && r < CANAL.r1) {
    let onBridge = false;
    for (const a of RING_BRIDGES) if (Math.abs(r * Math.sin(th - a)) < CANAL.bridgeW && Math.cos(th - a) > 0) onBridge = true;
    if (!onBridge) return BLOCK;
    y = CY + 0.7;
  }
  // kanal cabang
  if (r > CANAL.r1 - 0.5 && r < CANAL.spokeTo)
    for (const a of CANAL.spokes)
      if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < CANAL.spokeW) {
        if (Math.abs(r - SPOKE_BRIDGE_R) < 4.5) y = Math.max(y, CY + 0.7);
        else return BLOCK;
      }
  // ziggurat (teras bertingkat) + tangga
  const af = Math.abs(f),
    as = Math.abs(s);
  const Z = ZIG;
  if (af < Z.shrine.half && as < Z.shrine.half) return BLOCK;
  for (const t of Z.tiers) if (af < t.half && as < t.half) y = Math.max(y, CY + t.top);
  if (as < Z.stair.w && f > Z.stair.f1 && f < Z.stair.f0) y = Math.max(y, CY + (Z.stair.top * (Z.stair.f0 - f)) / (Z.stair.f0 - Z.stair.f1));
  if (f > Z.side.f0 && f < Z.side.f1 && as > Z.side.s1 && as < Z.side.s0)
    y = Math.max(y, CY + (Z.side.top * (Z.side.s0 - as)) / (Z.side.s0 - Z.side.s1));
  // aula istana: lantai ubin & undakan singgasana
  if (inPalaceHall(f, s)) {
    let fl = CY + PALACE.floor;
    if (Math.abs(f) < PALACE.dais.f) PALACE.dais.s.forEach((ds, i) => { if (s < ds) fl = CY + PALACE.floor + 0.4 * (i + 1); });
    y = Math.max(y, fl);
  }
  // kotak (rumah, kios, dinding istana, menara gerbang)
  const L = urukLayout(),
    gi = Math.floor(f / L.CELL) + L.O,
    gj = Math.floor(s / L.CELL) + L.O;
  if (gi >= 0 && gj >= 0 && gi < L.N && gj < L.N)
    for (const i of L.grid[gi * L.N + gj]!) {
      const b = L.boxes[i]!;
      if (f > b.f0 && f < b.f1 && s > b.s0 && s < b.s1) y = Math.max(y, b.top);
    }
  return y;
}
/** tinggi lantai dunia jelajah pada titik dunia (x,z) */
export function exploreFloor(x: number, z: number): number {
  const d = Math.hypot(x, z);
  if (d > EXPLORE_R) return BLOCK;
  if (d < R + 1.4) return 0; // lantai arena
  if (riverDist(x, z) < RIVER_HALF_W + 1) return BLOCK;
  for (const p of PONDS) {
    const px = Math.cos(p.a) * p.d,
      pz = Math.sin(p.a) * p.d;
    if (((x - px) / 1.25) ** 2 + (z - pz) ** 2 < (p.r + 2) ** 2) return BLOCK;
  }
  const [f, s] = toLocal(x, z);
  const c = cityFloor(f, s);
  const g = Math.max(0, groundY(x, z));
  return c === -Infinity ? g : Math.max(c, c >= BLOCK ? c : g);
}
/** langkah pemain dari (ox,oz) ke (nx,nz) — tidak menembus dinding, bisa naik tangga, menggeser di sepanjang dinding */
export function exploreStep(ox: number, oz: number, nx: number, nz: number, y: number): [number, number] {
  const ok = (x: number, z: number) => exploreFloor(x, z) - y <= STEP_UP;
  if (ok(nx, nz)) return [nx, nz];
  if (ok(nx, oz)) return [nx, oz];
  if (ok(ox, nz)) return [ox, nz];
  return [ox, oz];
}
/** pembatas kasar (dipakai skill/dash yang memanggil constrainTerrain) */
export function exploreClamp(x: number, z: number) {
  const l = Math.hypot(x, z),
    k = l > EXPLORE_R ? EXPLORE_R / l : 1;
  return { x: x * k, z: z * k };
}
let _explore = false;
export function setExploreActive(on: boolean) {
  _explore = on;
}
export function exploreActive() {
  return _explore;
}
/** nama lokasi untuk HUD (kunci teks Indonesia, diterjemahkan HUD) */
export function exploreZone(x: number, z: number): string {
  const d = Math.hypot(x, z);
  if (d < R + 3) return "Arena Oasis Enkidu";
  const [f, s] = toLocal(x, z),
    r = Math.hypot(f, s);
  if (inPalaceHall(f, s)) return "Aula Singgasana Raja Gilgamesh";
  if (Math.abs(f) < 27 && s < -84 && s > -130) return "Istana Raja Gilgamesh";
  if (r < 45) return "Ziggurat Agung Uruk";
  if (r < CANAL.r1 + 2) return "Alun-alun Ziggurat";
  if (Math.abs(r - WALL_R) < 24 && Math.abs(s) < 16) return "Gerbang Ishtar";
  if (r < WALL_R) return f > 110 && Math.abs(s) < 24 ? "Pasar Gerbang Uruk" : "Kota Uruk";
  if (riverDist(x, z) < RIVER_HALF_W + 40) return "Tepi Sungai Eufrat";
  if (r < 205) return "Ladang & Kebun Kurma Uruk";
  if (roadMask(x, z) > 0.3) return "Jalan Prosesi Uruk";
  if (pondAt(x, z) > 0.2) return "Oasis";
  return d > EXPLORE_R - 40 ? "Batas Padang Pasir" : "Padang Pasir";
}

// ---------------------------------------------------------------- RUTE NPC (warga, kereta kuda)
export type Route = { pts: [number, number][]; loop: boolean };
const arc = (r: number, a0: number, a1: number, n: number): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return toWorld(Math.cos(a) * r, Math.sin(a) * r);
  });
let _routes: { walk: Route[]; cart: Route[] } | null = null;
export function urukRoutes() {
  if (_routes) return _routes;
  const pal = 0.36; // sektor istana dilewati
  const walk: Route[] = [
    { pts: arc(102, -PI / 2 + pal, PI * 1.5 - pal, 90), loop: false },
    { pts: arc(104.5, -PI / 2 + pal, PI * 1.5 - pal, 90), loop: false },
    { pts: arc(67, 0.12, TAU - 0.12, 60), loop: false },
    { pts: arc(64.5, 0.12, TAU - 0.12, 60), loop: false },
    { pts: [toWorld(132, 3), toWorld(64, 2.5)], loop: false },
    { pts: [toWorld(132, -3), toWorld(64, -2.5)], loop: false },
    { pts: [toWorld(0, -64), toWorld(0, -90)], loop: false },
    { pts: [toWorld(129, -18), toWorld(129, 18)], loop: false },
  ];
  for (const a of RADIAL) {
    const c = Math.cos(a),
      sn = Math.sin(a);
    walk.push({ pts: [toWorld(c * 107, sn * 107), toWorld(c * 131, sn * 131)], loop: false });
  }
  // jalan prosesi di luar kota (arena ↔ gerbang)
  const road = (lat: number, d0: number, d1: number): [number, number][] => [
    [CDX * d0 - CDZ * lat, CDZ * d0 + CDX * lat],
    [CDX * d1 - CDZ * lat, CDZ * d1 + CDX * lat],
  ];
  walk.push({ pts: road(4.6, R + 8, GATE_D - 6), loop: false }, { pts: road(-4.6, R + 8, GATE_D - 6), loop: false });
  // jalan keliling luar tembok
  walk.push({ pts: arc(150, 0.2, TAU - 0.2, 110), loop: false });
  const cart: Route[] = [
    { pts: [...road(3.2, R + 10, GATE_D - 2), toWorld(WALL_R - 6, 3.2), toWorld(90, 3.2)], loop: false },
    { pts: [...road(-3.2, R + 30, GATE_D - 2), toWorld(WALL_R - 6, -3.2), toWorld(90, -3.2)], loop: false },
    { pts: arc(103, -PI / 2 + pal, PI * 1.5 - pal, 100), loop: false },
    { pts: arc(150.5, 0.25, TAU - 0.25, 120), loop: false },
    { pts: arc(149, TAU - 0.25, 0.25, 120), loop: false },
  ];
  _routes = { walk, cart };
  return _routes;
}

// ---------------------------------------------------------------- PERCAKAPAN SINGKAT (muncul di HUD saat mendekat)
const TALK = {
  king: [
    "Gilgamesh: Hmph. Rakyat jelata berani menghadap Raja Uruk? Bicaralah — aku sedang senggang.",
    "Gilgamesh: Segala harta di dunia ini milikku. Termasuk kota yang sedang kau jelajahi.",
    "Gilgamesh: Enkidu? Hah… satu-satunya yang pantas berdiri sejajar denganku.",
  ],
  siduri: [
    "Siduri: Selamat datang di istana. Mohon jaga sikap di hadapan Raja.",
    "Siduri: Lempeng ini berisi catatan panen. Uruk makmur tahun ini berkat kanal-kanal baru.",
  ],
  guard: ["Penjaga: Hormat bagi Raja Gilgamesh! Jangan membuat keributan di kota."],
  vendor: [
    "Pedagang: Kurma manis dari kebun Eufrat! Bir jelai segar, hanya dua syikal!",
    "Pedagang: Kain wol celup lazuardi — warna kesukaan para bangsawan!",
  ],
  top: ["Puncak Ziggurat — seluruh Kerajaan Uruk terbentang di bawah kakimu."],
};
/** baris percakapan untuk HUD ("" bila tidak ada yang diajak bicara) */
export function exploreTalk(x: number, z: number, time: number): string {
  const [f, s] = toLocal(x, z);
  const pick = (a: string[]) => a[Math.floor(time / 6) % a.length]!;
  const P2 = PALACE;
  if (Math.hypot(f - P2.siduri.f, s - P2.siduri.s) < 3.5) return pick(TALK.siduri);
  if (Math.hypot(f - P2.throne.f, s - P2.throne.s) < 10 && f > P2.f0 && f < P2.f1 && s < P2.s1) return pick(TALK.king);
  for (const [gf, gs] of P2.guards) if (Math.hypot(f - gf, s - gs) < 3) return pick(TALK.guard);
  for (const sd of [-1, 1]) if (Math.hypot(f - (WALL_R + 8.5), s - sd * 7.6) < 3.5) return pick(TALK.guard);
  for (const st of urukLayout().stalls) if (Math.hypot(f - st.f, s - st.s) < 3.8) return pick(TALK.vendor);
  if (Math.abs(f) < ZIG.tiers[2]!.half && Math.abs(s) < ZIG.tiers[2]!.half) return pick(TALK.top);
  return "";
}