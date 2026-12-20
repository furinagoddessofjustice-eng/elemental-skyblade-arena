// Source path: src/game/urukWorld.ts

// REVISI JELAJAH URUK — data dunia MURNI (tanpa three.js) untuk Arena Enkidu (oasis) + Kerajaan Uruk yang bisa dijelajahi.
// Dipakai bersama oleh engine (tinggi lantai, tabrakan, batas dunia), scene (membangun kota persis di tempat yang sama)
// dan HUD (nama lokasi & peta mini). Semua acak memakai benih tetap → kota SELALU sama di semua perangkat.
//
// REVISI URUK HD (rombak total): kota DIMUNDURKAN & DIPERBESAR (tembok r 190, dulu 140). SUNGAI EUFRAT kini MELINGKARI
// kota (masuk dari barat-belakang, memutar lewat depan, keluar ke timur) dengan 3 JEMBATAN batu ke gerbang. ISTANA RAJA
// GILGAMESH = ZIGGURAT AGUNG yang menjulang (3 tingkat + aula singgasana di PUNCAK): Raja & Siduri kini di puncak istana.
// Istana dilingkari kanal berjembatan + 2 kolam cermin panjang di kaki tangga utama. Rumah bata lumpur padat, pasar,
// ladang gandum & kebun kurma di dalam & di luar lingkar sungai.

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
/** sudut & jarak pusat kota dari pusat arena (REVISI URUK HD: kota lebih mundur, R+300 → R+430) */
export const CITY_A = Math.atan2(-600, -190) + 0.42;
export const CITY_D = R + 430;
export const CX = Math.cos(CITY_A) * CITY_D;
export const CZ = Math.sin(CITY_A) * CITY_D;
/** jari-jari tembok kota (pusat tebal tembok) — REVISI URUK HD: 140 → 190 */
export const WALL_R = 190;
export const WALL_T = 7;
export const WALL_H = 17;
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

// ---------------------------------------------------------------- SUNGAI EUFRAT (MELINGKARI kota, lalu ke hilir di sisi timur arena)
export const RIVER_HALF_W = 16;
/** jari-jari lingkar sungai di sekeliling kota (lokal) */
export const RIVER_RING = 262;
/** celah lingkar di belakang kota (tempat sungai masuk & keluar) */
export const RIVER_GAP = 0.45;
/** JEMBATAN sungai: sudut lokal θ (0 = depan = jalan prosesi) & setengah lebar geladak */
export const RIVER_BRIDGES = [
  { a: 0, w: 8.5, main: true },
  { a: (3 * PI) / 4, w: 6, main: false },
  { a: (-3 * PI) / 4, w: 6, main: false },
];
export const BRIDGE_Y = CY + 0.65;
let _river: [number, number, number][] | null = null;
/** Titik sampel [x, z, jarak kumulatif]. Kurva Catmull-Rom mulus (pecahan rapat & seragam). */
export function riverPath(_R = R): [number, number, number][] {
  if (_river) return _river;
  const ring: [number, number][] = [];
  const a0 = PI - RIVER_GAP,
    nR = 30;
  for (let i = 0; i <= nR; i++) {
    const a = a0 - (i / nR) * (2 * a0);
    ring.push(toWorld(Math.cos(a) * RIVER_RING, Math.sin(a) * RIVER_RING));
  }
  // hulu: dari barat jauh, masuk ke lingkar di belakang-barat kota; hilir: keluar di belakang-timur, lalu menyusuri timur arena
  const ctl: [number, number][] = [
    toWorld(-560, 520),
    toWorld(-420, 400),
    toWorld(-330, 300),
    ...ring,
    toWorld(-330, -300),
    toWorld(-380, -470),
    [560, -260],
    [470, -40],
    [380, 170],
    [250, 360],
    [90, 540],
    [-80, 700],
  ];
  const P = (i: number) => ctl[Math.max(0, Math.min(ctl.length - 1, i))]!;
  const pts: [number, number, number][] = [];
  let acc = 0,
    px = 0,
    pz = 0;
  for (let i = 0; i < ctl.length - 1; i++) {
    const SUB = Math.max(2, Math.ceil(Math.hypot(P(i + 1)[0] - P(i)[0], P(i + 1)[1] - P(i)[1]) / 7));
    for (let k = 0; k < SUB; k++) {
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
  }
  const L = ctl[ctl.length - 1]!;
  acc += Math.hypot(L[0] - px, L[1] - pz);
  pts.push([L[0], L[1], acc]);
  _river = pts;
  return pts;
}
let _rb: [number, number, number, number] | null = null;
let _rg: { cell: number; x0: number; z0: number; nx: number; nz: number; cells: number[][] } | null = null;
/** jarak ke sungai — REVISI URUK HD: grid ruang (dulu memeriksa SEMUA ruas tiap panggilan → berat saat jelajah) */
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
    const cell = 40,
      x0 = a - 120,
      z0 = c - 120,
      nx = Math.ceil((b - a + 240) / cell),
      nz = Math.ceil((d - c + 240) / cell);
    const cells: number[][] = Array.from({ length: nx * nz }, () => []);
    for (let i = 0; i < RIV.length - 1; i++) {
      const [ax, az] = RIV[i]!,
        [bx, bz] = RIV[i + 1]!;
      const i0 = Math.floor((Math.min(ax, bx) - 80 - x0) / cell),
        i1 = Math.floor((Math.max(ax, bx) + 80 - x0) / cell),
        j0 = Math.floor((Math.min(az, bz) - 80 - z0) / cell),
        j1 = Math.floor((Math.max(az, bz) + 80 - z0) / cell);
      for (let gi = Math.max(0, i0); gi <= Math.min(nx - 1, i1); gi++)
        for (let gj = Math.max(0, j0); gj <= Math.min(nz - 1, j1); gj++) cells[gi * nz + gj]!.push(i);
    }
    _rg = { cell, x0, z0, nx, nz, cells };
  }
  const G = _rg!;
  const gi = Math.floor((x - G.x0) / G.cell),
    gj = Math.floor((z - G.z0) / G.cell);
  if (gi < 0 || gj < 0 || gi >= G.nx || gj >= G.nz) return 1e9;
  const list = G.cells[gi * G.nz + gj]!;
  if (!list.length) return 1e9;
  let best = 1e18;
  for (const i of list) {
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
export const riverMask = (x: number, z: number) => 1 - sm(RIVER_HALF_W - 2, RIVER_HALF_W + 20, riverDist(x, z));
/** titik dunia di geladak salah satu jembatan sungai? */
export function onRiverBridge(x: number, z: number) {
  const [f, s] = toLocal(x, z),
    r = Math.hypot(f, s);
  if (Math.abs(r - RIVER_RING) > RIVER_HALF_W + 12) return false;
  const th = Math.atan2(s, f);
  for (const b of RIVER_BRIDGES) if (Math.cos(th - b.a) > 0 && Math.abs(r * Math.sin(th - b.a)) < b.w) return true;
  return false;
}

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
/** radius kota + ladang yang diratakan (lokal) */
export const FLAT_R = 340;
/** kota + ladang diratakan sampai FLAT_R dari pusat kota, lalu menyatu ke bukit pasir */
export const cityMask = (x: number, z: number) => {
  const dd = Math.hypot(x - CX, z - CZ);
  const u = 1 - Math.min(1, Math.max(0, dd - FLAT_R) / 60);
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
export const roadY = (d: number) => -0.45 + (CY + 0.45) * sm(R + 3, R + 90, d);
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
/** ISTANA-ZIGGURAT AGUNG: 3 teras raksasa + AULA SINGGASANA di puncak (tempat Raja Gilgamesh & Siduri) */
export const ZIG = {
  tiers: [
    { half: 50, top: 14 },
    { half: 38, top: 28 },
    { half: 27, top: 42 },
  ],
  /** tangga utama: lebar |s| < w, dari f0 (tanah) naik ke f1 (puncak tingkat 3) */
  stair: { w: 6, f0: 104, f1: 27, top: 42 },
  /** tangga samping di muka depan tingkat 1 (naik menyamping) */
  side: { f0: 50.5, f1: 57, s0: 47, s1: 13, top: 14 },
  /** mahkota kuil emas di atas atap aula */
  crown: { half: 8, top: 64 },
  shrine: { half: 8, top: 64 },
};
/** AULA SINGGASANA di puncak istana — pintu menghadap tangga utama (+f), singgasana di belakang (-f) */
export const PALACE = {
  half: 17,
  f0: -17,
  f1: 17,
  s0: -17,
  s1: 17,
  wall: 1.8,
  h: 14,
  door: 5,
  /** tinggi lantai aula (puncak tingkat 3) */
  floorY: CY + 42,
  cols: [-9.5, 9.5].flatMap((s) => [-4, 2, 8, 13].map((f) => [f, s] as [number, number])),
  /** undakan singgasana (marmer): |s| < s, makin ke belakang makin tinggi */
  dais: { s: 7.5, f: [-6.5, -8.5, -10.5] },
  throne: { f: -12.4, s: 0 },
  siduri: { f: -8.2, s: 4.6 },
  guards: [
    [20.5, -6.8],
    [20.5, 6.8],
    [11, -13.5],
    [11, 13.5],
    [1, -13.5],
    [1, 13.5],
    [-7.4, -8.8],
    [-7.4, 8.8],
  ] as [number, number][],
};
/** 2 kolam cermin panjang mengapit kaki tangga utama (air di sekitar istana) */
export const POOLS = [
  { f0: 58, f1: 100, s0: 15, s1: 33 },
  { f0: 58, f1: 100, s0: -33, s1: -15 },
];
export const CANAL = { r0: 114, r1: 126, spokes: [PI / 4, -PI / 4], spokeTo: 182, spokeW: 4, bridgeW: 7 };
/** jembatan kanal melingkar: sudut θ (0 = depan) */
export const RING_BRIDGES = [0, PI / 2, -PI / 2, PI];
export const RING_STREET = { r0: 150, r1: 157 };
/** jembatan kanal cabang (di jalan melingkar) */
export const SPOKE_BRIDGE_R = 153.5;
export const GATES = [
  { a: 0, w: 8, main: true },
  { a: (3 * PI) / 4, w: 6, main: false },
  { a: (-3 * PI) / 4, w: 6, main: false },
];
export interface House {
  f: number;
  s: number;
  w: number;
  d: number;
  h: number;
  c: number;
  up: number;
  pool: boolean;
  yaw: number;
}
export interface Box {
  f0: number;
  f1: number;
  s0: number;
  s1: number;
  top: number;
}
/** jalan radial (gang besar) dari jalan melingkar ke tembok */
export const RADIAL = [PI / 8, (3 * PI) / 8, (5 * PI) / 8, (7 * PI) / 8, PI, -PI / 8, (-3 * PI) / 8, (-5 * PI) / 8, (-7 * PI) / 8, PI / 2, -PI / 2];
const angDiff = (a: number, b: number) => Math.abs(((a - b + PI * 3) % TAU) - PI);
function inStreet(f: number, s: number, pad: number) {
  const r = Math.hypot(f, s),
    th = Math.atan2(s, f);
  if (f > 0 && Math.abs(s) < 10 + pad) return true; // jalan raya gerbang → alun-alun
  if (r > RING_STREET.r0 - pad * 1.15 && r < RING_STREET.r1 + pad * 1.15) return true;
  for (const a of RADIAL) if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < 3.6 + pad) return true;
  for (const a of CANAL.spokes) if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < CANAL.spokeW + 2.5 + pad) return true;
  for (const g of GATES) if (!g.main && Math.cos(th - g.a) > 0 && Math.abs(r * Math.sin(th - g.a)) < g.w + 2 + pad) return true;
  if (f > 160 && Math.abs(s) < 32) return true; // pasar di balik Gerbang Ishtar
  if (f > 128 && f < 150 && Math.abs(s) < 22) return true; // pasar jalan raya
  return false;
}
let _layout: ReturnType<typeof buildLayout> | null = null;
function buildLayout() {
  const r = rng(77017);
  const houses: House[] = [];
  // rumah mengikuti lingkar kota (bukan kotak-kotak grid) → gang melengkung rapi seperti gambar
  for (let rr = CANAL.r1 + 11; rr < WALL_R - WALL_T / 2 - 6; rr += 8.6) {
    if (rr > RING_STREET.r0 - 4.5 && rr < RING_STREET.r1 + 4.5) continue;
    const n = Math.floor((TAU * rr) / 8.4);
    const off = r() * TAU;
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * TAU + (r() - 0.5) * 0.012,
        jr = rr + (r() - 0.5) * 1.2;
      const jf = Math.cos(a) * jr,
        js = Math.sin(a) * jr;
      const w = 5.4 + r() * 2,
        d = 5.4 + r() * 2,
        h = 3.8 + r() * 3.6 + (jr < RING_STREET.r0 ? 1.6 : 0),
        c = Math.floor(r() * 6),
        up = r(),
        pool = r() < 0.08;
      if (inStreet(jf, js, Math.max(w, d) * 0.42)) continue;
      houses.push({ f: jf, s: js, w, d, h, c, up: up < 0.34 ? 2.4 + up * 4 : 0, pool, yaw: a });
    }
  }
  // kios pasar (atap kain): sudut alun-alun istana, jalan raya & di balik gerbang
  const stalls: { f: number; s: number; yaw: number; c: number }[] = [];
  for (const base of [PI / 4, -PI / 4, (3 * PI) / 4, (-3 * PI) / 4])
    for (let i = 0; i < 4; i++) {
      const a = base + (i - 1.5) * 0.09,
        rr = 92 + (i % 2) * 6;
      stalls.push({ f: Math.cos(a) * rr, s: Math.sin(a) * rr, yaw: a + PI, c: Math.floor(r() * 4) });
    }
  for (const sd of [-1, 1])
    for (let i = 0; i < 4; i++) stalls.push({ f: 131 + i * 5, s: sd * 15.5, yaw: sd > 0 ? -PI / 2 : PI / 2, c: Math.floor(r() * 4) });
  for (const sd of [-1, 1])
    for (let i = 0; i < 4; i++) stalls.push({ f: 163 + i * 5, s: sd * 18, yaw: sd > 0 ? -PI / 2 : PI / 2, c: Math.floor(r() * 4) });
  // ladang di luar tembok (sebelum sungai) & di seberang sungai (petak-petak + kebun kurma)
  const fields: { f: number; s: number; w: number; d: number; yaw: number; kind: number }[] = [];
  for (const rr of [211, 224, 300, 313, 326]) {
    const n = Math.round((TAU * rr) / 15);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rr * 0.013;
      if (angDiff(a, 0) * rr < 26 || GATES.some((g) => !g.main && angDiff(a, g.a) * rr < 16)) continue;
      const f = Math.cos(a) * rr,
        s = Math.sin(a) * rr;
      const [wx, wz] = toWorld(f, s);
      if (riverDist(wx, wz) < RIVER_HALF_W + 10) continue;
      if (rr > 280 && angDiff(a, PI) < RIVER_GAP + 0.25) continue;
      fields.push({ f, s, w: 12.4, d: 10.6, yaw: a, kind: Math.floor(r() * 4) });
    }
  }
  // kotak tabrakan & tinggi lantai (rumah, kios, aula istana, menara gerbang)
  const boxes: Box[] = [];
  const bx = (fc: number, sc: number, hw: number, hd: number, top: number) =>
    boxes.push({ f0: fc - hd, f1: fc + hd, s0: sc - hw, s1: sc + hw, top });
  for (const h of houses) {
    // kotak rumah diputar mengikuti lingkar → pakai kotak pembatas yang sedikit dikecilkan
    const c = Math.abs(Math.cos(h.yaw)),
      s = Math.abs(Math.sin(h.yaw));
    const hf = (h.d / 2) * c + (h.w / 2) * s,
      hs = (h.d / 2) * s + (h.w / 2) * c;
    bx(h.f, h.s, hs * 0.92, hf * 0.92, CY + h.h);
  }
  for (const st of stalls) bx(st.f, st.s, 1.6, 1.6, CY + 2.6);
  // AULA SINGGASANA di puncak: dinding, pintu depan (+f), tiang, singgasana, Siduri & penjaga
  const P = PALACE,
    FY = P.floorY;
  const wallBox = (f0: number, f1: number, s0: number, s1: number) => boxes.push({ f0, f1, s0, s1, top: FY + P.h });
  wallBox(P.f0, P.f0 + P.wall, P.s0, P.s1); // belakang
  wallBox(P.f0, P.f1, P.s0, P.s0 + P.wall); // kiri
  wallBox(P.f0, P.f1, P.s1 - P.wall, P.s1); // kanan
  wallBox(P.f1 - P.wall, P.f1, P.s0, -P.door); // depan (kiri pintu)
  wallBox(P.f1 - P.wall, P.f1, P.door, P.s1); // depan (kanan pintu)
  for (const [f, s] of P.cols) bx(f, s, 0.9, 0.9, FY + P.h);
  bx(P.throne.f, P.throne.s, 1.4, 1.0, FY + 6);
  bx(P.siduri.f, P.siduri.s, 0.45, 0.45, FY + 4);
  for (const [f, s] of P.guards) bx(f, s, 0.5, 0.5, FY + 3);
  // menara sudut aula & tiang serambi depan
  for (const ef of [P.f0, P.f1]) for (const es of [P.s0, P.s1]) bx(ef, es, 2.6, 2.6, FY + P.h + 6);
  for (const s of [-11, -6.5, 6.5, 11]) bx(P.f1 + 4.5, s, 0.8, 0.8, FY + P.h);
  // menara Gerbang Ishtar & gerbang belakang
  for (const g of GATES) {
    const ca = Math.cos(g.a),
      sa = Math.sin(g.a);
    for (const sd of [-1, 1]) {
      const off = g.w + (g.main ? 6.5 : 4.5);
      const fc = ca * WALL_R - sa * off * sd,
        sc = sa * WALL_R + ca * off * sd;
      const hw = g.main ? 6.5 : 4.5;
      boxes.push({ f0: fc - hw - 1, f1: fc + hw + 1, s0: sc - hw - 1, s1: sc + hw + 1, top: CY + 34 });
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
/** batas dunia jelajah (dari pusat arena): di luar ini bukit pasir tinggi — REVISI URUK HD: 585 → 900 */
export const EXPLORE_R = 900;
function inGateGap(th: number) {
  for (const g of GATES) if (angDiff(th, g.a) * WALL_R < g.w) return true;
  return false;
}
export function inPalaceHall(f: number, s: number) {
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
    y = CY + 0.8;
  }
  // kanal cabang
  if (r > CANAL.r1 - 0.5 && r < CANAL.spokeTo)
    for (const a of CANAL.spokes)
      if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < CANAL.spokeW) {
        if (Math.abs(r - SPOKE_BRIDGE_R) < 5.5) y = Math.max(y, CY + 0.8);
        else return BLOCK;
      }
  // kolam cermin di kaki istana
  for (const p of POOLS) if (f > p.f0 && f < p.f1 && s > p.s0 && s < p.s1) return BLOCK;
  // istana-ziggurat (teras bertingkat) + tangga
  const af = Math.abs(f),
    as = Math.abs(s);
  const Z = ZIG;
  for (const t of Z.tiers) if (af < t.half && as < t.half) y = Math.max(y, CY + t.top);
  if (as < Z.stair.w && f > Z.stair.f1 && f < Z.stair.f0) y = Math.max(y, CY + (Z.stair.top * (Z.stair.f0 - f)) / (Z.stair.f0 - Z.stair.f1));
  if (f > Z.side.f0 && f < Z.side.f1 && as > Z.side.s1 && as < Z.side.s0)
    y = Math.max(y, CY + (Z.side.top * (Z.side.s0 - as)) / (Z.side.s0 - Z.side.s1));
  // aula singgasana di puncak: lantai & undakan singgasana
  if (inPalaceHall(f, s)) {
    let fl = PALACE.floorY;
    if (as < PALACE.dais.s) PALACE.dais.f.forEach((df, i) => { if (f < df) fl = PALACE.floorY + 0.45 * (i + 1); });
    y = Math.max(y, fl);
  }
  // kotak (rumah, kios, dinding aula, menara gerbang)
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
  if (riverDist(x, z) < RIVER_HALF_W + 1) return onRiverBridge(x, z) ? BRIDGE_Y : BLOCK;
  for (const p of PONDS) {
    const px = Math.cos(p.a) * p.d,
      pz = Math.sin(p.a) * p.d;
    if (((x - px) / 1.25) ** 2 + (z - pz) ** 2 < (p.r + 2) ** 2) return BLOCK;
  }
  const [f, s] = toLocal(x, z);
  const c = cityFloor(f, s);
  const g = onRiverBridge(x, z) ? BRIDGE_Y : Math.max(0, groundY(x, z));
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
  if (Math.abs(f) < ZIG.tiers[0]!.half + 8 && Math.abs(s) < ZIG.tiers[0]!.half + 8) return "Istana Raja Gilgamesh";
  if (f > ZIG.tiers[0]!.half && f < ZIG.stair.f0 && Math.abs(s) < 36) return "Tangga Agung Istana";
  if (r < CANAL.r1 + 2) return "Alun-alun Istana";
  if (Math.abs(r - WALL_R) < 26 && Math.abs(s) < 20) return "Gerbang Ishtar";
  if (r < WALL_R) return f > 128 && Math.abs(s) < 32 ? "Pasar Gerbang Uruk" : "Kota Uruk";
  if (onRiverBridge(x, z)) return "Jembatan Sungai Eufrat";
  if (riverDist(x, z) < RIVER_HALF_W + 26) return "Tepi Sungai Eufrat";
  if (r < FLAT_R) return "Ladang & Kebun Kurma Uruk";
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
  const walk: Route[] = [
    { pts: arc(152.2, 0, TAU, 150), loop: true },
    { pts: arc(154.8, TAU, 0, 150), loop: true },
    { pts: arc(108, 0.14, TAU - 0.14, 90), loop: false },
    { pts: arc(110.5, 0.14, TAU - 0.14, 90), loop: false },
    { pts: [toWorld(184, 4), toWorld(106, 4)], loop: false },
    { pts: [toWorld(184, -4), toWorld(106, -4)], loop: false },
    // rakyat & pelayan naik-turun TANGGA AGUNG ke aula singgasana di puncak istana
    { pts: [toWorld(106, 2.2), toWorld(ZIG.stair.f1 - 1, 2.2), toWorld(PALACE.f1 + 2, 2.2)], loop: false },
    { pts: [toWorld(106, -2.2), toWorld(ZIG.stair.f1 - 1, -2.2), toWorld(PALACE.f1 + 2, -2.2)], loop: false },
    { pts: [toWorld(176, -24), toWorld(176, 24)], loop: false },
    { pts: [toWorld(139, -12), toWorld(139, 12)], loop: false },
  ];
  for (const a of RADIAL) {
    const c = Math.cos(a),
      sn = Math.sin(a);
    walk.push({ pts: [toWorld(c * 159, sn * 159), toWorld(c * 183, sn * 183)], loop: false });
  }
  // jalan prosesi di luar kota (arena ↔ jembatan sungai ↔ gerbang)
  const road = (lat: number, d0: number, d1: number): [number, number][] => [
    [CDX * d0 - CDZ * lat, CDZ * d0 + CDX * lat],
    [CDX * d1 - CDZ * lat, CDZ * d1 + CDX * lat],
  ];
  walk.push({ pts: road(4.6, R + 8, GATE_D - 6), loop: false }, { pts: road(-4.6, R + 8, GATE_D - 6), loop: false });
  // jalan keliling luar tembok
  walk.push({ pts: arc(199, 0.12, TAU - 0.12, 150), loop: false });
  const cart: Route[] = [
    { pts: [...road(3.2, R + 10, GATE_D - 2), toWorld(WALL_R - 6, 3.2), toWorld(130, 3.2)], loop: false },
    { pts: [...road(-3.2, R + 30, GATE_D - 2), toWorld(WALL_R - 6, -3.2), toWorld(130, -3.2)], loop: false },
    { pts: arc(153.5, 0, TAU, 160), loop: true },
    { pts: arc(200.5, 0.16, TAU - 0.16, 160), loop: false },
    { pts: arc(198, TAU - 0.16, 0.16, 160), loop: false },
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
  top: ["Teras Puncak Istana — seluruh Kerajaan Uruk & lingkar Sungai Eufrat terbentang di bawah kakimu."],
  bridge: ["Tukang perahu: Sungai Eufrat memeluk Uruk dari segala arah — hanya lewat jembatan inilah musuh bisa mendekat."],
};
/** baris percakapan untuk HUD ("" bila tidak ada yang diajak bicara) */
export function exploreTalk(x: number, z: number, time: number): string {
  const [f, s] = toLocal(x, z);
  const pick = (a: string[]) => a[Math.floor(time / 6) % a.length]!;
  const P2 = PALACE;
  // REVISI URUK HD: Raja, Siduri & penjaga istana ada di aula PUNCAK — hanya bicara bila pemain juga di atas
  const top = exploreFloor(x, z) > P2.floorY - 3;
  if (top) {
    if (Math.hypot(f - P2.siduri.f, s - P2.siduri.s) < 3.5) return pick(TALK.siduri);
    if (Math.hypot(f - P2.throne.f, s - P2.throne.s) < 11 && inPalaceHall(f, s)) return pick(TALK.king);
    for (const [gf, gs] of P2.guards) if (Math.hypot(f - gf, s - gs) < 3) return pick(TALK.guard);
  }
  if (onRiverBridge(x, z)) return pick(TALK.bridge);
  for (const sd of [-1, 1]) if (Math.hypot(f - (WALL_R + 8.5), s - sd * 7.6) < 3.5) return pick(TALK.guard);
  for (const st of urukLayout().stalls) if (Math.hypot(f - st.f, s - st.s) < 3.8) return pick(TALK.vendor);
  if (top && Math.abs(f) < ZIG.tiers[2]!.half && Math.abs(s) < ZIG.tiers[2]!.half) return pick(TALK.top);
  return "";
}