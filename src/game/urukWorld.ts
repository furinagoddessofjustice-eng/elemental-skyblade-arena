// FILE: src/game/urukWorld.ts  (salin SEMUA isi di bawah baris ini, Ctrl+A → Delete → tempel)
// Source path: src/game/urukWorld.ts

// REVISI JELAJAH URUK — data dunia MURNI (tanpa three.js) untuk Arena Enkidu (oasis) + Kerajaan Uruk yang bisa dijelajahi.
// Dipakai bersama oleh engine (tinggi lantai, tabrakan, batas dunia), scene (membangun kota persis di tempat yang sama)
// dan HUD (nama lokasi & peta mini). Semua acak memakai benih tetap → kota SELALU sama di semua perangkat.
//
// REVISI URUK HD v2 (rombak total, mengikuti 2 gambar referensi):
//  - Kota DIPERLUAS: tembok r 190 → 230, lingkar Sungai Eufrat r 262 → 300 (berkelok alami, tidak bundar sempurna),
//    5 jembatan sungai, ladang & sawah petak-petak sampai r 370.
//  - PERBAIKAN BUG JEMBATAN: tepi sungai di jalur jembatan kini berupa tanggul rata (dulu tanahnya menurun 2,5 m di ujung
//    jembatan → karakter "tenggelam" di tanah & tidak bisa naik lagi ke jembatan).
//  - PERBAIKAN BUG MACET: rumah kini kotak MIRING sungguhan (dulu digambar lurus tapi tabrakannya kotak pembatas yang
//    lebih besar → tembok tak terlihat di gang). Langkah pemain bisa menggeser menyusuri dinding miring/melengkung dan
//    tidak pernah terjebak di dalam benda padat.
//  - ISTANA-ZIGGURAT dikelilingi PARIT/KOLAM (4 jembatan), aula singgasana di puncak kini MENGHADAP tangga agung,
//    2 TAMAN GANTUNG mengapit pelataran depan, Kuil Agung Anu di belakang (REVISI v6).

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
export const angDiff = (a: number, b: number) => Math.abs(((a - b + PI * 3) % TAU) - PI);

// ---------------------------------------------------------------- KOTA: posisi & sumbu lokal
/** sudut & jarak pusat kota dari pusat arena */
export const CITY_A = Math.atan2(-600, -190) + 0.42;
export const CITY_D = R + 430;
export const CX = Math.cos(CITY_A) * CITY_D;
export const CZ = Math.sin(CITY_A) * CITY_D;
/** jari-jari tembok kota (pusat tebal tembok) — REVISI URUK HD v2: 190 → 230 */
export const WALL_R = 230;
export const WALL_T = 8;
export const WALL_H = 19;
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

// ---------------------------------------------------------------- SUNGAI EUFRAT (MELINGKARI kota, berkelok alami)
export const RIVER_HALF_W = 16;
/** jari-jari rata-rata lingkar sungai di sekeliling kota (lokal) */
export const RIVER_RING = 300;
/** jari-jari lingkar sungai pada sudut lokal θ — berkelok lembut (nol di depan agar jembatan utama tepat di r 300) */
// REVISI v24 (JEMBATAN UTAMA SIMETRIS): kelokan sungai DILURUSKAN di sekitar jembatan utama (θ = 0) → sungai memotong
//  jalan prosesi TEGAK LURUS, tebing kiri & kanan jembatan simetris (dulu sungai miring ±5° → tanah sambungan jembatan
//  ke Gerbang Ishtar tampak miring/tak simetris). Di luar ±0.3 rad bentuk sungai sama persis seperti sebelumnya.
const _bend = (th: number) => {
  const a = Math.abs(th);
  if (a >= 0.3) return 1;
  if (a <= 0.04) return 0;
  const u = (a - 0.04) / 0.26;
  return u * u * (3 - 2 * u);
};
export const ringR = (th: number) =>
  RIVER_RING + (7 * Math.sin(2 * th) + 4 * Math.sin(3 * th)) * _bend(th);
/** celah lingkar di belakang kota (tempat sungai masuk & keluar) */
export const RIVER_GAP = 0.42;
/** JEMBATAN sungai: sudut lokal θ (0 = depan = jalan prosesi) & setengah lebar geladak */
export const RIVER_BRIDGES = [
  { a: 0, w: 9, main: true },
  { a: (3 * PI) / 4, w: 6.5, main: false },
  { a: (-3 * PI) / 4, w: 6.5, main: false },
  { a: PI / 2 - 0.12, w: 5, main: false },
  { a: -PI / 2 + 0.12, w: 5, main: false },
];
/** panjang setengah geladak jembatan sungai (radial) */
export const BRIDGE_HALF_L = RIVER_HALF_W + 5;
export const BRIDGE_Y = CY + 0.65;
let _river: [number, number, number][] | null = null;
/** Titik sampel [x, z, jarak kumulatif]. Kurva Catmull-Rom mulus (pecahan rapat & seragam). */
export function riverPath(_R = R): [number, number, number][] {
  if (_river) return _river;
  const ring: [number, number][] = [];
  const a0 = PI - RIVER_GAP,
    nR = 40;
  for (let i = 0; i <= nR; i++) {
    const a = a0 - (i / nR) * (2 * a0);
    ring.push(toWorld(Math.cos(a) * ringR(a), Math.sin(a) * ringR(a)));
  }
  // hulu: dari barat jauh, masuk ke lingkar di belakang-barat kota; hilir: keluar di belakang-timur, lalu menyusuri timur arena
  const ctl: [number, number][] = [
    toWorld(-660, 600),
    toWorld(-520, 470),
    toWorld(-400, 350),
    ...ring,
    toWorld(-400, -350),
    toWorld(-450, -520),
    [600, -520],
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
    const SUB = Math.max(
      2,
      Math.ceil(Math.hypot(P(i + 1)[0] - P(i)[0], P(i + 1)[1] - P(i)[1]) / 6),
    );
    for (let k = 0; k < SUB; k++) {
      const t = k / SUB,
        t2 = t * t,
        t3 = t2 * t;
      const p0 = P(i - 1),
        p1 = P(i),
        p2 = P(i + 1),
        p3 = P(i + 2);
      const cr = (a: number, b: number, c: number, d: number) =>
        0.5 *
        (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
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
let _rg: {
  cell: number;
  x0: number;
  z0: number;
  nx: number;
  nz: number;
  cells: number[][];
} | null = null;
/** jarak ke sungai — grid ruang (cepat) */
export function riverDist(x: number, z: number) {
  const RIV = riverPath();
  if (!_rg) {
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
        for (let gj = Math.max(0, j0); gj <= Math.min(nz - 1, j1); gj++)
          cells[gi * nz + gj]!.push(i);
    }
    _rg = { cell, x0, z0, nx, nz, cells };
  }
  const G = _rg;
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
/** koridor jembatan sungai: 1 di jalur jembatan (lebar w + 3), memudar 6 m ke samping; [nilai, indeks jembatan] */
export function bridgeCorridor(x: number, z: number): number {
  const [f, s] = toLocal(x, z),
    r = Math.hypot(f, s);
  if (Math.abs(r - RIVER_RING) > 70) return 0;
  const th = Math.atan2(s, f);
  let best = 0;
  for (const b of RIVER_BRIDGES) {
    if (Math.cos(th - b.a) <= 0) continue;
    const lat = Math.abs(r * Math.sin(th - b.a));
    best = Math.max(best, 1 - sm(b.w + 3, b.w + 9, lat));
  }
  return best;
}
/** REVISI: tepi sungai di jalur jembatan = tanggul rata (tanah tidak menurun) → ujung jembatan menyatu dengan jalan */
export const riverMask = (x: number, z: number) => {
  const d = riverDist(x, z);
  const m = 1 - sm(RIVER_HALF_W - 2, RIVER_HALF_W + 20, d);
  if (m <= 0) return 0;
  const bc = bridgeCorridor(x, z);
  return bc > 0 ? m * (1 - bc * sm(RIVER_HALF_W - 1, RIVER_HALF_W + 2.5, d)) : m;
};
/** REVISI v22: panjang setengah geladak yang DIGAMBAR (dulu tabrakan 21 m, gambar 23 m → ujung geladak tak bisa dipijak) */
export const BRIDGE_DECK_HALF = BRIDGE_HALF_L + 2;
/** REVISI v22: ramp landai di kedua ujung jembatan sungai (m) — dulu kotak tumpuan menonjol di atas geladak dan
 *  tabrakan langsung turun ke tanah → kaki karakter & NPC terbenam di ujung jembatan. */
export const BRIDGE_RAMP = 8;
const _rampEnd = new Map<string, number>();
/** tinggi tanah di ujung luar ramp jembatan sungai (di-cache) */
export function bridgeRampGround(bi: number, sign: number) {
  const key = bi + ":" + sign;
  let v = _rampEnd.get(key);
  if (v === undefined) {
    const b = RIVER_BRIDGES[bi]!,
      d = ringR(b.a) + sign * (BRIDGE_DECK_HALF + BRIDGE_RAMP);
    const [x, z] = toWorld(Math.cos(b.a) * d, Math.sin(b.a) * d);
    v = Math.max(0, urukSurfaceY(x, z));
    _rampEnd.set(key, v);
  }
  return v;
}
/** tinggi geladak/ramp jembatan sungai pada titik dunia — NaN bila bukan di jembatan */
export function riverBridgeY(x: number, z: number): number {
  const [f, s] = toLocal(x, z),
    r = Math.hypot(f, s);
  if (Math.abs(r - RIVER_RING) > BRIDGE_DECK_HALF + BRIDGE_RAMP + 16) return NaN;
  const th = Math.atan2(s, f);
  for (let bi = 0; bi < RIVER_BRIDGES.length; bi++) {
    const b = RIVER_BRIDGES[bi]!;
    if (Math.cos(th - b.a) <= 0) continue;
    if (Math.abs(r * Math.sin(th - b.a)) >= b.w - 0.2) continue;
    const rc = ringR(b.a),
      along = r * Math.cos(th - b.a) - rc,
      a = Math.abs(along);
    if (a <= BRIDGE_DECK_HALF) return BRIDGE_Y;
    if (a < BRIDGE_DECK_HALF + BRIDGE_RAMP) {
      const k = (a - BRIDGE_DECK_HALF) / BRIDGE_RAMP,
        g = bridgeRampGround(bi, along > 0 ? 1 : -1);
      return BRIDGE_Y + (g - BRIDGE_Y) * k;
    }
  }
  return NaN;
}
/** titik dunia di geladak salah satu jembatan sungai? */
export function onRiverBridge(x: number, z: number) {
  const [f, s] = toLocal(x, z),
    r = Math.hypot(f, s);
  if (Math.abs(r - RIVER_RING) > BRIDGE_DECK_HALF + 16) return false;
  const th = Math.atan2(s, f);
  for (const b of RIVER_BRIDGES) {
    if (Math.cos(th - b.a) <= 0) continue;
    if (Math.abs(r * Math.sin(th - b.a)) >= b.w) continue;
    const rc = ringR(b.a),
      along = r * Math.cos(th - b.a);
    if (Math.abs(along - rc) < BRIDGE_DECK_HALF) return true;
  }
  return false;
}

// ---------------------------------------------------------------- MEDAN: bukit pasir, kolam oasis, jalan prosesi
export const PONDS = [
  { a: 0.55, d: R + 42, r: 30 },
  { a: 2.5, d: R + 60, r: 22 },
  { a: 4.3, d: R + 38, r: 18 },
  { a: 5.5, d: R + 85, r: 26 },
];
/** REVISI v33 (AIR OASIS "TINGGAL SEPARUH"): mesh air kolam berbentuk ELIPS (lebar ×1.25 di sumbu x, jari-jari r + 6) tetapi
 *  cekungan tanah dulu LINGKARAN r → di sisi lebar elips tanah naik menimbun air (21–35 % permukaan air hilang), dan dua
 *  kolam dekat Uruk tertimbun lempeng tanah kota hampir seluruhnya. Kini cekungan = elips yang sama dengan air. */
export const POND_SX = 1.25;
export const pondAt = (x: number, z: number) => {
  let m = 0;
  for (const p of PONDS) {
    const px = Math.cos(p.a) * p.d,
      pz = Math.sin(p.a) * p.d,
      dd = Math.hypot((x - px) / POND_SX, z - pz);
    m = Math.max(m, 1 - Math.min(1, Math.max(0, dd - (p.r + 6.5)) / 14));
  }
  return m;
};
/** radius kota + ladang yang diratakan (lokal) — REVISI URUK HD v2: 340 → 370 */
export const FLAT_R = 370;
/** jangkauan mesh tanah HD kota (di luar ini medan bukit pasir arena) */
export const CITY_GROUND_R = FLAT_R + 75;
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
  const roll =
    Math.sin(x * 0.021 + Math.sin(z * 0.013) * 1.5) * 2 + Math.sin(z * 0.027 + x * 0.011) * 1.6;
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
/** ISTANA-ZIGGURAT AGUNG: 3 teras raksasa + AULA SINGGASANA di puncak (tempat Raja Gilgamesh & Siduri)
 *  REVISI URUK HD v6 (REKONSTRUKSI TOTAL): seluruh istana diperbesar & ditinggikan dari fondasi sampai paviliun —
 *  teras 46/35/25 → 50/40/30 m (setengah sisi), tinggi 15/29/42 → 20/37/52 m; aula di puncak 34 → 44 m; tangga agung
 *  lebih lebar (13 → 16 m) & 140 → 174 anak tangga; tiap teras kini tersambung tangga samping (fondasi → teras 1 → 2 → 3)
 *  sehingga balkon & koridor tiap tingkat bisa dijelajahi. */
export const ZIG = {
  tiers: [
    { half: 50, top: 20 },
    { half: 40, top: 37 },
    { half: 30, top: 52 },
  ],
  /** tangga utama: lebar |s| < w, dari f0 (tanah) naik ke f1 (puncak tingkat 3) */
  stair: { w: 8, f0: 106, f1: 30, top: 52, n: 174 },
  /** tangga samping di muka depan tingkat 1 (naik menyamping) */
  side: { f0: 50, f1: 57, s0: 48, s1: 14, top: 20, n: 67 },
  /** mahkota kuil emas di atas atap aula */
  crown: { half: 9, top: 88 },
  shrine: { half: 9, top: 88 },
};
/** REVISI URUK HD v6: SEMUA tangga samping (dasar y0 → puncak top, naik dari |s| = s0 ke |s| = s1, di jalur f0..f1).
 *  [0] tanah → teras 1, [1] teras 1 → teras 2, [2] teras 2 → teras 3 (puncak). */
export const SIDE_STAIRS = [
  { f0: 50, f1: 57, s0: 48, s1: 14, y0: 0, top: 20, n: 67 },
  // REVISI v23: tangga samping teras 1→2 & 2→3 dirampingkan (6.5 → 5.5 m) → jalur teras di depannya lebih lega
  { f0: 40, f1: 45.5, s0: 36, s1: 14, y0: 20, top: 37, n: 57 },
  { f0: 30, f1: 35.5, s0: 28, s1: 12, y0: 37, top: 52, n: 50 },
];
/** REVISI URUK HD v6: pilar monumental batu kapur mengapit tangga agung (pusat f, |s|, alas & puncak teras) */
export const ZIG_COLS = [
  // REVISI v22: pilar kini BERDIRI DI ATAS bordes tangga samping (dulu dari dasar lubang di sela tangga)
  // REVISI v23: pilar dipindah ke SUDUT LUAR bordes (dulu di tengah bordes → jalan sempit & tersandung)
  { f: 56, s: 9.3, y0: 20, top: 37 },
  { f: 44.5, s: 9.3, y0: 37, top: 52 },
];
/** pintu samping aula singgasana (dinding kiri & kanan) → koridor & balkon teras puncak */
export const SIDE_DOOR = { f0: -3, f1: 3, h: 8 };
/** panjang bordes (landing) rata di ujung atas tiap tangga samping */
export const SIDE_LANDING = 2;
/** paviliun kerajaan di sudut teras 1 (pusat f, s) */
// REVISI v23: paviliun bujur sangkar 8 × 8 m & digeser ke sudut → kaki tangga samping teras 1→2 tidak terhimpit
export const PAVILIONS: [number, number][] = [
  [45, 45],
  [45, -45],
  [-45, 45],
  [-45, -45],
];
/** REVISI v23: setengah sisi paviliun sudut */
export const PAVILION_HALF = 4;
/** REVISI v23: pagar tangga (tabrakan = yang digambar) — tebal pagar tangga agung & pagar luar tangga samping */
export const STAIR_RAIL = { grand: 1.1, side: 0.9 };
/** pagar balkon di tepi tiap teras: celah depan |s| < gap (tempat tangga tiba) */
export const TERRACE_RAIL = { h: 1.5, t: 0.7, gaps: [14.5, 14.5, 12.5] };
/** AULA SINGGASANA di puncak istana — pintu menghadap tangga utama (+f), singgasana di belakang (-f) */
export const PALACE = {
  half: 22,
  f0: -22,
  f1: 22,
  s0: -22,
  s1: 22,
  wall: 2,
  h: 17,
  door: 6,
  /** tinggi lantai aula (puncak tingkat 3) */
  floorY: CY + 52,
  /** 2 deret tiang dalam (aula utama bertiang) */
  cols: [-12.5, 12.5].flatMap((s) => [-9, -2, 5, 12, 18].map((f) => [f, s] as [number, number])),
  /** REVISI URUK HD v6: undakan singgasana DIRENDAHKAN — 2 anak tangga × 0.3 m (dulu 3 × 0.45 m) */
  dais: { s: 8, f: [-12.5, -14.5], step: 0.3 },
  throne: { f: -17, s: 0 },
  /** Siduri berdiri hormat DI SAMPING singgasana, di atas undakan teratas */
  // REVISI v25 (GLITCH SAMPING SINGGASANA): dulu s = 3.6 → tubuh Siduri menembus tiang baldakin (s ±3.6, f −14.8)
  siduri: { f: -15.6, s: 5.4 },
  /** muka depan aula TERBUKA — deretan tiang lazuardi (s) menggantikan dinding depan */
  front: [-18, -13, -8, 8, 13, 18],
  /** anglo dupa emas berkaki tiga di dalam aula */
  braziers: [
    [-5, -8.6],
    [-5, 8.6],
    [13, -17.5],
    [13, 17.5],
  ] as [number, number][],
  /** REVISI URUK HD v6: TAMAN DALAM — bak tanaman hias di antara tiang & dinding samping */
  // bak taman dalam (celah f -3..3 dibiarkan kosong = jalur pintu samping)
  planters: [-8, 9].flatMap((f) => [-1, 1].map((sd) => [f, sd * 17.6] as [number, number])),
  /** patung singa emas di sudut belakang & guci kerajaan */
  statues: [
    [-17.4, -15.5],
    [-17.4, 15.5],
  ] as [number, number][],
  guards: [
    [28.4, -10.6],
    [28.4, 10.6],
    [17, -17],
    [17, 17],
    [5.5, -17],
    [5.5, 17],
    [-11, -10.5],
    [-11, 10.5],
  ] as [number, number][],
  /** serambi depan (porch) bertiang */
  porch: { f: 26.5, s: [-15, -9.5, 9.5, 15] },
};
/** REVISI v23 (PARIT & KANAL HD): muka air kanal/parit DITURUNKAN di bawah tanah kota, dasar saluran dalam,
 *  dinding penahan batu di kedua tepi + dermaga (quay) berpaving selebar QUAY di sisi darat + pagar pembatas. */
export const CITY_WATER_Y = CY - 1.15;
export const CHANNEL_FLOOR = CY - 3.6;
export const QUAY = 6;
/** PARIT/KOLAM yang MENGELILINGI istana-ziggurat (bujur sangkar, jarak Chebyshev di antara i & o) */
export const MOAT = { i: 60, o: 70, bridgeW: 5.5 };
/** sisi parit yang dijembatani (θ lokal); depan dilintasi tangga agung */
export const MOAT_BRIDGES = [PI / 2, -PI / 2, PI];
/** 2 kolam cermin panjang mengapit tangga agung */
export const POOLS = [
  { f0: 74, f1: 102, s0: 16, s1: 32 },
  { f0: 74, f1: 102, s0: -32, s1: -16 },
  // 4 KOLAM TAMAN ISTANA berpancuran di kiri-kanan istana (simetris, di luar jalur jembatan parit)
  { f0: 16, f1: 38, s0: 78, s1: 100 },
  { f0: -38, f1: -16, s0: 78, s1: 100 },
  { f0: 16, f1: 38, s0: -100, s1: -78 },
  { f0: -38, f1: -16, s0: -100, s1: -78 },
];
/** REVISI v24 (KOLAM JADI): 6 kolam istana kini KOLAM BERBINGKAI sungguhan — bibir batu kapur setinggi 0.75 m
 *  (bisa dipijak) mengelilingi air setinggi POOL_WATER_Y (dulu selembar air rata di atas tanah tanpa tepi). */
export const POOL_WATER_Y = CY + 0.5;
export const POOL_RIM = 1.1;
export const POOL_RIM_TOP = CY + 0.75;
/** titik lokal di dalam air salah satu kolam istana? */
export function inPool(f: number, s: number) {
  for (const p of POOLS) if (f > p.f0 && f < p.f1 && s > p.s0 && s < p.s1) return true;
  return false;
}
/** titik lokal di bibir (tepi batu) salah satu kolam istana? */
export function onPoolRim(f: number, s: number) {
  const e = POOL_RIM;
  for (const p of POOLS)
    if (
      f > p.f0 - e &&
      f < p.f1 + e &&
      s > p.s0 - e &&
      s < p.s1 + e &&
      !(f > p.f0 && f < p.f1 && s > p.s0 && s < p.s1)
    )
      return true;
  return false;
}
/** 2 TAMAN GANTUNG bertingkat mengapit pelataran depan istana */
export const GARDENS = [-1, 1].map((sd) => ({
  f: 87,
  s: sd * 54,
  tiers: [
    { half: 12, top: 4.5 },
    { half: 8.5, top: 9 },
    { half: 5, top: 13 },
  ],
}));
/** REVISI URUK HD v6: KUIL AGUNG ANU (dulu "Kuil Putih" polos) — ziggurat suci 3 teras bata terakota, sandstone & lazuardi,
 *  tangga monumental menghadap istana, pelataran & jalan batu penghubung lewat jembatan parit belakang.
 *  Berjarak ±36 m dari istana (tidak bertumpuk), puncak kuil ±25 m (jauh di bawah istana 70 m+). */
export const TEMPLE = {
  f: -100,
  s: 0,
  // REVISI v32 (KUIL DIPERKECIL ±30%): dulu alas 29 × 29 m sampai f −114.5 — nyaris menempel kanal cincin & menutup mulut
  //  jembatan kanal belakang; kaki tangga di f −79.5 memakan pelataran jembatan parit. Kini alas 21 m (sisa ±7.5 m jalan
  //  di depan kanal) & kaki tangga di f −85 (pelataran 15 m bebas di depan jembatan parit).
  tiers: [
    { half: 10.5, top: 4.5 },
    { half: 8, top: 8.5 },
    { half: 5.6, top: 12 },
  ],
  /** tangga depan: |s| < w, dari f0 (tanah, dekat jembatan parit) naik ke f1 (tepi teras puncak) */
  stair: { w: 2.4, f0: -85, f1: -94.4, top: 12, n: 44 },
  /** bangunan kuil di puncak (padat) */
  shrine: 3.4,
  shrineH: 5.4,
  /** setengah sisi & tinggi puncak teras (kompatibel lama) */
  half: 10.5,
  top: 12,
  /** REVISI v25: BALUSTRADE batu kapur nyata (0.8 m) di tepi teras puncak kuil & pagar sisi tangga kuil
   *  (pengganti pagar tak kasatmata) — tabrakan = yang digambar. gap = celah depan tempat tangga tiba. */
  rail: { h: 0.8, t: 0.5, gap: 3.3, stairT: 0.9 },
};
export const CANAL = {
  r0: 118,
  r1: 130,
  spokes: [PI / 4, -PI / 4],
  spokeTo: 212,
  spokeW: 4,
  bridgeW: 7,
};
/** jembatan kanal melingkar: sudut θ (0 = depan) */
export const RING_BRIDGES = [0, PI / 2, -PI / 2, PI];
export const RING_STREET = { r0: 176, r1: 184 };
/** jembatan kanal cabang (di jalan melingkar) */
export const SPOKE_BRIDGE_R = 180;
export const GATES = [
  { a: 0, w: 9, main: true },
  { a: (3 * PI) / 4, w: 6, main: false },
  { a: (-3 * PI) / 4, w: 6, main: false },
];
/** menara tembok kota (sudut θ) — sama dengan scene */
export const WALL_TOWERS = (() => {
  const out: number[] = [];
  const NT = 52;
  for (let i = 0; i < NT; i++) {
    const th = (i / NT) * TAU + PI / NT;
    if (GATES.some((g) => angDiff(th, g.a) * WALL_R < g.w + (g.main ? 22 : 15))) continue;
    out.push(th);
  }
  return out;
})();
export interface House {
  f: number;
  s: number;
  /** lebar tangensial */
  w: number;
  /** dalam radial */
  d: number;
  h: number;
  c: number;
  up: number;
  pool: boolean;
  /** sudut lokal sumbu "d" (radial) */
  yaw: number;
  /** variasi atap 0..1 */
  v: number;
}
/** kotak tabrakan MIRING: pusat (cf,cs), setengah ukuran (hu sepanjang sudut yaw, hv tegak lurus), puncak */
export interface Box {
  cf: number;
  cs: number;
  hu: number;
  hv: number;
  c: number;
  sn: number;
  top: number;
}
/** jalan radial (gang besar) dari jalan melingkar ke tembok */
export const RADIAL = [
  PI / 8,
  (3 * PI) / 8,
  (5 * PI) / 8,
  (7 * PI) / 8,
  PI,
  -PI / 8,
  (-3 * PI) / 8,
  (-5 * PI) / 8,
  (-7 * PI) / 8,
  PI / 2,
  -PI / 2,
];
/** pasar jalan raya (di antara kanal & jalan melingkar) dan pasar di balik Gerbang Ishtar */
/** REVISI v23 (TATA RUMAH): GANG MELINGKAR di antara deret rumah — tiap rumah kini MENGHADAP jalan/gang
 *  (dulu deret tengah tidak punya akses jalan & separuh rumah membelakangi jalan). [r tengah, setengah lebar] */
export const LANES: [number, number][] = [
  [156, 3],
  [203, 3],
];
/** deret rumah: r = garis muka (tepi jalan), dir = arah muka rumah (+1 keluar / −1 ke pusat) */
export const HOUSE_ROWS: { r: number; dir: number }[] = [
  { r: 130 + 6.4, dir: -1 }, // menghadap dermaga kanal
  { r: 153, dir: 1 }, // menghadap gang 156
  { r: 159, dir: -1 },
  { r: 176, dir: 1 }, // menghadap jalan melingkar
  { r: 184, dir: -1 },
  { r: 200, dir: 1 }, // menghadap gang 203
  { r: 206, dir: -1 },
  { r: 222, dir: 1 }, // menghadap jalan kaki tembok
];
export const MARKET_AVE = { f0: 140, f1: 172, w: 24 };
export const MARKET_GATE = { f0: 192, f1: 222, w: 30 };
/** jalan/gang: dipakai tata rumah & shader tanah (lebar tambahan pad) */
export function inStreet(f: number, s: number, pad: number) {
  const r = Math.hypot(f, s),
    th = Math.atan2(s, f);
  if (f > 0 && Math.abs(s) < 10 + pad) return true; // jalan raya gerbang → alun-alun
  if (r > RING_STREET.r0 - pad && r < RING_STREET.r1 + pad) return true;
  for (const [lr, lw] of LANES) if (Math.abs(r - lr) < lw + pad) return true;
  if (r > CANAL.r1 - pad && r < CANAL.r1 + QUAY + pad) return true; // dermaga kanal
  if (r > CANAL.r1 && r < CANAL.spokeTo + QUAY)
    for (const a of CANAL.spokes)
      if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < CANAL.spokeW + QUAY + pad)
        return true;
  for (const a of RADIAL)
    if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < 3.6 + pad) return true;
  for (const a of CANAL.spokes)
    if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < CANAL.spokeW + 2.5 + pad)
      return true;
  for (const g of GATES)
    if (!g.main && Math.cos(th - g.a) > 0 && Math.abs(r * Math.sin(th - g.a)) < g.w + 2 + pad)
      return true;
  if (f > MARKET_GATE.f0 - pad && Math.abs(s) < MARKET_GATE.w + pad) return true;
  if (f > MARKET_AVE.f0 - pad && f < MARKET_AVE.f1 + pad && Math.abs(s) < MARKET_AVE.w + pad)
    return true;
  if (r > WALL_R - WALL_T / 2 - 4 - pad) return true; // jalan di kaki dalam tembok
  return false;
}

// ---------------------------------------------------------------- LADANG & SAWAH (petak polar di luar tembok)
/** petak ladang: pita radial selebar BW mulai FIELD_R0; tiap pita dibagi NJ[b] petak tangensial */
// REVISI URUK HD v5 (SAWAH TIDAK NYAMBUNG): dulu 7 cincin ladang selebar 15 m MELINTANG sungai → petak terpotong sungai,
// sisa-sisa petak acak & celah pasir. Kini 2 zona yang MENGIKUTI kelokan sungai: zona dalam (tembok → tebing dalam) &
// zona luar (tebing luar → tepi dataran), masing-masing 2 jalur. Semua jalur memakai pembagian sudut yang SAMA (96)
// → pematang lurus sambung-menyambung seperti petak sawah Mesopotamia, saluran irigasi di garis pematang.
export const FIELD = { r0: WALL_R + 16, bw: 15, nb: 4, nj: 96, bank: RIVER_HALF_W + 9 };
export const FIELD_NJ = Array.from({ length: FIELD.nb }, () => FIELD.nj);
/** batas radial jalur ladang b (0..3) pada sudut lokal a: [r awal, r akhir] */
export function fieldBand(b: number, a: number): [number, number] {
  const rr = ringR(a);
  const [rs, re] = b < 2 ? [FIELD.r0, rr - FIELD.bank] : [rr + FIELD.bank, FLAT_R - 10];
  const h = b % 2;
  return [rs + ((re - rs) * h) / 2, rs + ((re - rs) * (h + 1)) / 2];
}
/** jalur & kolom petak pada titik lokal (f,s) — null bila bukan zona ladang */
export function fieldCell(f: number, s: number): { b: number; j: number } | null {
  const rr = Math.hypot(f, s),
    a = Math.atan2(s, f);
  for (let b = 0; b < FIELD.nb; b++) {
    const [r0, r1] = fieldBand(b, a);
    if (rr >= r0 && rr < r1) {
      const j = Math.floor(((a + PI) / TAU) * FIELD.nj) % FIELD.nj;
      return { b, j };
    }
  }
  return null;
}
/** pola tanam teratur per jalur (berulang tiap 6 petak = jarak antar saluran irigasi) */
// REVISI v24 (SAWAH → LADANG GANDUM DI PADANG PASIR): semua petak kini GANDUM (0 gandum emas, 1 gandum matang pucat)
//  di atas pasir gurun — dulu sawah berair, kebun kurma & tanah bera bertanah cokelat-hitam bersegitiga.
const FIELD_PATTERN = [
  [0, 1, 0, 0, 1, 0],
  [1, 0, 0, 1, 0, 0],
  [0, 0, 1, 0, 0, 1],
  [0, 1, 0, 0, 1, 0],
];
/** jenis petak: 0 gandum emas, 1 jelai hijau, 2 SAWAH berair, 3 sayur, 4 kebun buah, 5 kebun kurma, 6 bera dibajak; -1 bukan ladang */
export const FIELD_KINDS = 7;
export interface Parcel {
  b: number;
  j: number;
  kind: number;
  r0: number;
  r1: number;
  a0: number;
  a1: number;
}
/** REVISI v32 (DEPAN TEMBOK = PADANG PASIR): sektor depan kota (menghadap Arena Enkidu, ±66° dari gerbang utama) tanpa
 *  ladang, parit irigasi & tanggul — hanya pasir gurun yang menyatu dengan arena. */
// REVISI v34 (LADANG DEPAN KEMBALI): sektor pasir depan dipersempit 1.15 → 0.22 rad (±13°) — hanya koridor jalan
//  prosesi + Jembatan Utama yang tetap pasir; kiri-kanannya kembali ladang gandum (petani memanen di depan & belakang).
export const FRONT_SAND = 0.22;
export const inFrontSand = (f: number, s: number) => Math.abs(Math.atan2(s, f)) < FRONT_SAND;
function fieldBlocked(f: number, s: number) {
  const r = Math.hypot(f, s),
    th = Math.atan2(s, f);
  if (Math.abs(th) < FRONT_SAND) return true;
  if (f > 0 && Math.abs(s) < 15) return true; // jalan prosesi
  for (const g of GATES)
    if (!g.main && Math.cos(th - g.a) > 0 && Math.abs(r * Math.sin(th - g.a)) < g.w + 6)
      return true;
  for (const b of RIVER_BRIDGES)
    if (Math.cos(th - b.a) > 0 && Math.abs(r * Math.sin(th - b.a)) < b.w + 7) return true;
  const [x, z] = toWorld(f, s);
  // REVISI v34 (PETAK KELEWAT KE SUNGAI): tebing sungai mulai melandai di rd < RIVER_HALF_W + 7 → petak berhenti
  //  di tanah rata (dulu + 5 → gandum menggantung di lereng tebing / seolah masuk air)
  if (riverDist(x, z) < RIVER_HALF_W + 10) return true;
  if (r > FLAT_R - 6) return true;
  // REVISI v34: ladang depan tidak menimpa oase arena & kolam-kolamnya
  if (Math.hypot(f - CITY_D, s) < R + 78) return true;
  if (pondAt(x, z) > 0) return true;
  if (harborAt(f, s, 6)) return true;
  return false;
}

// ---------------------------------------------------------------- REVISI v35: PELABUHAN BESAR dekat GERBANG SAMPING KANAN
/** REVISI v35 — pelabuhan dipindah dari antara Jembatan Utama & jembatan kanan (1.12 rad) ke dekat GERBANG SAMPING
 *  (3π/4 − 0.2 rad, ±60 m dari gerbang & jembatan samping) dan diperbesar ±3×: dermaga batu 48 × 21.5 m, 5 dermaga kayu
 *  menjorok ke air, 4 lapak ikan, 2 gudang, rak jemur, rumah juragan perahu. Bingkai lokal: u = radial (menuju sungai),
 *  t = tangensial. Dermaga (pier) menjorok ke air & BISA DIINJAK. */
export const HARBOR_A = (3 * PI) / 4 - 0.2;
export interface HarborRect { u0: number; u1: number; t0: number; t1: number; top: number }
let _harbor: {
  a: number; c: number; sn: number; rb: number;
  quay: HarborRect; piers: HarborRect[]; solids: HarborRect[]; deckY: number;
} | null = null;
export function harborFrame() {
  if (_harbor) return _harbor;
  const a = HARBOR_A, c = Math.cos(a), sn = Math.sin(a);
  // tepi atas tebing (tanah masih rata) di sepanjang radial
  let rb = ringR(a) - RIVER_HALF_W - 14;
  for (let k = 0; k < 80; k++) {
    const [x, z] = toWorld(c * rb, sn * rb);
    if (riverDist(x, z) < RIVER_HALF_W + 7) break;
    rb += 0.25;
  }
  const deckY = CY + 0.12;
  _harbor = {
    a, c, sn, rb, deckY,
    quay: { u0: rb - 18, u1: rb + 3.5, t0: -24, t1: 24, top: CY + 0.06 },
    // [0] dermaga utama (perahu juragan / kerja malam), [1..4] dermaga tambat
    piers: [
      { u0: rb + 2, u1: rb + 16, t0: 0.3, t1: 3.9, top: deckY },
      { u0: rb + 2, u1: rb + 12, t0: 8.2, t1: 10.8, top: deckY },
      { u0: rb + 2, u1: rb + 13, t0: -10.8, t1: -8.2, top: deckY },
      { u0: rb + 2, u1: rb + 11, t0: 17.2, t1: 19.8, top: deckY },
      { u0: rb + 2, u1: rb + 12, t0: -19.8, t1: -17.2, top: deckY },
    ],
    solids: [
      // [0,1] dua lapak ikan beratap kain (meja + tiang)
      { u0: rb - 7.4, u1: rb - 5.6, t0: -11.6, t1: -8.4, top: BLOCK },
      { u0: rb - 7.4, u1: rb - 5.6, t0: -6.6, t1: -3.4, top: BLOCK },
      // [2] gudang ikan beratap alang-alang
      { u0: rb - 12.6, u1: rb - 8.6, t0: 3, t1: 8.6, top: BLOCK },
      // [3] tumpukan peti & keranjang di pangkal dermaga
      { u0: rb - 1.6, u1: rb + 0.2, t0: 4.4, t1: 6.6, top: BLOCK },
      // [4] rak jemur ikan
      { u0: rb - 12.2, u1: rb - 11.4, t0: -12, t1: -4, top: BLOCK },
      // [5,6] dua lapak ikan tambahan (sisi kanan)
      { u0: rb - 7.4, u1: rb - 5.6, t0: 12.4, t1: 15.6, top: BLOCK },
      { u0: rb - 7.4, u1: rb - 5.6, t0: 17.4, t1: 20.6, top: BLOCK },
      // [7] gudang garam & jaring (besar, sisi kiri belakang)
      { u0: rb - 17, u1: rb - 12.8, t0: -21.5, t1: -14.5, top: BLOCK },
      // [8] rumah juragan perahu (pondok kecil)
      { u0: rb - 16.5, u1: rb - 13.5, t0: 13, t1: 18, top: BLOCK },
    ],
  };
  return _harbor;
}
const _inR = (R0: HarborRect, u: number, t: number, pad = 0) =>
  u >= R0.u0 - pad && u <= R0.u1 + pad && t >= R0.t0 - pad && t <= R0.t1 + pad;
/** titik lokal kota (f,s) di area pelabuhan (dengan bantalan pad)? */
export function harborAt(f: number, s: number, pad = 0) {
  const H = harborFrame(), u = f * H.c + s * H.sn, t = -f * H.sn + s * H.c;
  return _inR(H.quay, u, t, pad) || H.piers.some((p) => _inR(p, u, t, pad));
}
/** tinggi lantai pelabuhan pada titik dunia; NaN bila di luar pelabuhan */
export function harborFloor(x: number, z: number): number {
  const [f, s] = toLocal(x, z);
  const H = harborFrame(), u = f * H.c + s * H.sn, t = -f * H.sn + s * H.c;
  if (Math.abs(t) > 30 || u < H.quay.u0 - 1 || u > H.rb + 18) return NaN;
  for (const q of H.solids) if (_inR(q, u, t, 0.15)) return BLOCK;
  for (const p of H.piers) if (_inR(p, u, t)) return p.top;
  if (_inR(H.quay, u, t)) return H.quay.top;
  return NaN;
}
/** koordinat pelabuhan (u, t) dari titik dunia */
export function harborUT(x: number, z: number): [number, number] {
  const [f, s] = toLocal(x, z);
  const H = harborFrame();
  return [f * H.c + s * H.sn, -f * H.sn + s * H.c];
}

// ---------------------------------------------------------------- REVISI v36: PERKEMAHAN KAFILAH (dekat arena & jembatan utama)
/** Perkemahan kecil 3 tenda mengelilingi api unggun + 3 pengelana duduk begadang bercerita. Dulu 4 tenda besar (r 9 m)
 *  + unta (r 15 m) berpusat hanya ±29 m dari Sungai Eufrat → tenda/unta "kelewat" ke tebing sungai & bisa ditembus.
 *  Kini pusat digeser ke sisi arena (±60 m dari sungai), tenda kecil (2.1 × 2.7 m) & semuanya PADAT (exploreFloor). */
export interface CampTent {
  x: number;
  z: number;
  yaw: number;
  hw: number;
  hl: number;
}
let _camp: {
  x: number;
  z: number;
  tents: CampTent[];
  seats: { x: number; z: number; yaw: number }[];
  camels: { x: number; z: number; yaw: number }[];
  fireR: number;
} | null = null;
export function caravanCamp() {
  if (_camp) return _camp;
  const mid = ringR(0),
    [mbx, mbz] = toWorld(mid, 0),
    dB = mbx * CDX + mbz * CDZ;
  const d = dB - 64,
    off = 24,
    sx = -CDZ,
    sz = CDX;
  const x = CDX * d + sx * off,
    z = CDZ * d + sz * off;
  // arah "ke jalan" (dari pusat kemah ke jalan prosesi) — sisi itu dibiarkan terbuka (jalan masuk kemah)
  const roadA = Math.atan2(-sz, -sx);
  const tents: CampTent[] = [],
    seats: { x: number; z: number; yaw: number }[] = [];
  for (let i = 0; i < 3; i++) {
    const a = roadA + PI / 3 + (i * 2 * PI) / 4.2 + 0.25,
      tx = x + Math.cos(a) * 5.4,
      tz = z + Math.sin(a) * 5.4;
    // pintu tenda menghadap api unggun
    tents.push({ x: tx, z: tz, yaw: Math.atan2(x - tx, z - tz), hw: 1.15, hl: 1.45 });
    const sa = a + PI / 4.2,
      px = x + Math.cos(sa) * 2.25,
      pz = z + Math.sin(sa) * 2.25;
    seats.push({ x: px, z: pz, yaw: Math.atan2(x - px, z - pz) });
  }
  const camels = [0, 1].map((k) => {
    const a = roadA + PI + (k ? 0.75 : -0.75),
      cx = x + Math.cos(a) * 10,
      cz = z + Math.sin(a) * 10;
    return { x: cx, z: cz, yaw: a + PI / 2 };
  });
  _camp = { x, z, tents, seats, camels, fireR: 1.05 };
  return _camp;
}
/** titik dunia di dalam benda padat perkemahan (tenda, api unggun, unta)? */
export function campSolid(x: number, z: number): boolean {
  const C = caravanCamp();
  const dx = x - C.x,
    dz = z - C.z;
  if (dx * dx + dz * dz > 15 * 15) return false;
  if (dx * dx + dz * dz < C.fireR * C.fireR) return true;
  for (const t of C.tents) {
    const ex = x - t.x,
      ez = z - t.z,
      c = Math.cos(t.yaw),
      sn = Math.sin(t.yaw);
    // yaw = arah hadap (sumbu lokal z) → lx sumbu kanan, lz sumbu depan
    const lx = ex * c - ez * sn,
      lz = ex * sn + ez * c;
    if (Math.abs(lx) < t.hw && Math.abs(lz) < t.hl) return true;
  }
  for (const k of C.camels) if ((x - k.x) ** 2 + (z - k.z) ** 2 < 1.5 * 1.5) return true;
  return false;
}

// ---------------------------------------------------------------- REVISI v35: NAIK PERAHU (kerja malam nelayan)
/** Saat pemain naik perahu juragan, langkah pemain (exploreStep/exploreRideY) memakai air Sungai Eufrat sebagai
 *  lantai — seluruh sungai bisa dijelajahi; darat, dermaga & tiang jembatan menjadi tepi. Status ini HANYA dipakai
 *  langkah pemain (NPC/penjaga tetap memakai exploreFloor biasa). */
let _boat = false;
/** tinggi pijakan pemain di atas perahu (geladak berdiri) */
export const BOAT_DECK_Y = 0;
export const setBoatRide = (on: boolean) => {
  _boat = on;
};
export const boatRide = () => _boat;
/** air yang bisa dilayari perahu (cukup jauh dari tebing, bukan di bawah dermaga / di pilar jembatan) */
export function boatWater(x: number, z: number): boolean {
  if (Math.hypot(x, z) > EXPLORE_R) return false;
  if (riverDist(x, z) > RIVER_HALF_W - 2.6) return false;
  if (!Number.isNaN(harborFloor(x, z))) return false;
  return true;
}
function boatStep(ox: number, oz: number, nx: number, nz: number): [number, number] {
  const out = _stepOut;
  if (boatWater(nx, nz)) return ((out[0] = nx), (out[1] = nz), out);
  if (boatWater(nx, oz)) return ((out[0] = nx), (out[1] = oz), out);
  if (boatWater(ox, nz)) return ((out[0] = ox), (out[1] = nz), out);
  return ((out[0] = ox), (out[1] = oz), out);
}
/** titik air di samping ujung dermaga utama (naik/turun perahu) */
export function boatDock(): [number, number] {
  const H = harborFrame(), p = H.piers[0]!;
  return harborPoint(p.u1 - 3, p.t1 + 3.2);
}

/** titik dunia dari koordinat pelabuhan (u radial, t tangensial) */
export function harborPoint(u: number, t: number): [number, number] {
  const H = harborFrame();
  return toWorld(H.c * u - H.sn * t, H.sn * u + H.c * t);
}

// ---------------------------------------------------------------- TATA LETAK (rumah, kios, ladang, kotak tabrakan)
let _layout: ReturnType<typeof buildLayout> | null = null;
function buildLayout() {
  const r = rng(77017);
  const houses: House[] = [];
  // REVISI v23 (TATA RUMAH MENGHADAP JALAN): rumah berderet PUNGGUNG-KE-PUNGGUNG di antara jalan/gang melingkar.
  //  Muka (pintu) tiap rumah rata di tepi jalan/gang yang dihadapinya → tak ada lagi rumah tanpa akses jalan atau
  //  rumah yang membelakangi jalan. Sumbu "d" rumah (yaw) = arah muka; dalam rumah ke belakang bervariasi.
  for (const row of HOUSE_ROWS) {
    const n = Math.floor((TAU * row.r) / 8.6);
    const off = r() * TAU;
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * TAU;
      const w = 5.4 + r() * 1.6,
        d = 5.4 + r() * 1.6;
      const rc = row.r - row.dir * (d / 2 + 0.25); // muka rumah 0.25 m dari tepi jalan
      const jf = Math.cos(a) * rc,
        js = Math.sin(a) * rc;
      const inner = row.r < RING_STREET.r0;
      const h = 3.8 + r() * 3.2 + (inner ? 1.4 : 0),
        c = Math.floor(r() * 6),
        up = r(),
        pool = r() < 0.07,
        v = r();
      if (inStreet(jf, js, Math.max(w, d) * 0.5 - 0.6)) continue;
      // sudut-sudut rumah juga tidak boleh masuk jalan radial/kanal cabang
      const ta = -Math.sin(a),
        tb = Math.cos(a);
      if (
        [-1, 1].some((e) =>
          inStreet(jf + ta * e * (w / 2 + 0.3), js + tb * e * (w / 2 + 0.3), -0.2),
        )
      )
        continue;
      if (r() < 0.05) continue; // halaman kecil (diisi kurma oleh scene)
      houses.push({
        f: jf,
        s: js,
        w,
        d,
        h,
        c,
        up: up < 0.34 ? 2.6 + up * 4 : 0,
        pool,
        yaw: row.dir > 0 ? a : a + PI,
        v,
      });
    }
  }
  // kios pasar (atap kain)
  const stalls: { f: number; s: number; yaw: number; c: number }[] = [];
  for (const sd of [-1, 1])
    for (let i = 0; i < 6; i++)
      stalls.push({
        f: MARKET_AVE.f0 + 3 + i * 5,
        s: sd * 15,
        yaw: sd > 0 ? -PI / 2 : PI / 2,
        c: Math.floor(r() * 4),
      });
  for (const sd of [-1, 1])
    for (let i = 0; i < 5; i++)
      stalls.push({
        f: MARKET_GATE.f0 + 3 + i * 5,
        s: sd * 19,
        yaw: sd > 0 ? -PI / 2 : PI / 2,
        c: Math.floor(r() * 4),
      });
  // pasar kecil di pelataran belakang istana (sudut belakang)
  for (const base of [(3 * PI) / 4, (-3 * PI) / 4])
    for (let i = 0; i < 4; i++) {
      // REVISI v23 (BAZAR RAPI): kios dulu zig-zag (r 100/106 bergantian) & tiap kios menghadap sudut berbeda →
      //  kini SATU BARIS LURUS sejajar, jarak 5.5 m, semua menghadap arah yang sama (ke istana)
      const rr = 103,
        tu = (i - 1.5) * 5.5;
      stalls.push({
        f: Math.cos(base) * rr - Math.sin(base) * tu,
        s: Math.sin(base) * rr + Math.cos(base) * tu,
        yaw: base + PI,
        c: Math.floor(r() * 4),
      });
    }
  // petak ladang & sawah
  const parcels: Parcel[] = [];
  const kindMap = new Uint8Array(160 * FIELD.nb).fill(255);
  for (let b = 0; b < FIELD.nb; b++) {
    const NJ = FIELD_NJ[b]!;
    for (let j = 0; j < NJ; j++) {
      const a0 = (j / NJ) * TAU - PI,
        a1 = ((j + 1) / NJ) * TAU - PI,
        am = (a0 + a1) / 2;
      const [r0, r1] = fieldBand(b, am),
        rm = (r0 + r1) / 2;
      // REVISI v34: 3×3 titik (sudut + tengah sisi) → kelokan sungai di antara sudut petak ikut terdeteksi
      const pts: [number, number][] = [];
      for (const q of [r0 + 1, rm, r1 - 1])
        for (const a of [a0 + 0.004, am, a1 - 0.004]) pts.push([q, a]);
      if (pts.some(([q, a]) => fieldBlocked(Math.cos(a) * q, Math.sin(a) * q))) continue;
      const kind = FIELD_PATTERN[b]![j % 6]!;
      parcels.push({ b, j, kind, r0, r1, a0, a1 });
      kindMap[b * 160 + j] = kind;
    }
  }
  // ---- kotak tabrakan & tinggi lantai
  const boxes: Box[] = [];
  /** kotak miring: pusat (cf,cs), hu sepanjang sudut lokal yaw, hv tegak lurus */
  const ob = (cf: number, cs: number, hu: number, hv: number, yaw: number, top: number) =>
    boxes.push({ cf, cs, hu, hv, c: Math.cos(yaw), sn: Math.sin(yaw), top });
  /** kotak lurus sumbu kota */
  const bx = (f0: number, f1: number, s0: number, s1: number, top: number) =>
    ob((f0 + f1) / 2, (s0 + s1) / 2, (f1 - f0) / 2, (s1 - s0) / 2, 0, top);
  for (const h of houses) ob(h.f, h.s, h.d / 2, h.w / 2, h.yaw, CY + h.h);
  for (const st of stalls) ob(st.f, st.s, 1.5, 1.5, st.yaw, CY + 2.6);
  // AULA SINGGASANA di puncak: dinding, pintu depan (+f), tiang, singgasana, Siduri & penjaga
  const P = PALACE,
    FY = P.floorY;
  bx(P.f0, P.f0 + P.wall, P.s0, P.s1, FY + P.h); // belakang
  // REVISI URUK HD v6: dinding kiri & kanan berPINTU SAMPING (SIDE_DOOR) → keluar ke balkon teras puncak
  for (const [a, b] of [
    [P.f0, SIDE_DOOR.f0],
    [SIDE_DOOR.f1, P.f1],
  ] as const) {
    bx(a, b, P.s0, P.s0 + P.wall, FY + P.h); // kiri
    bx(a, b, P.s1 - P.wall, P.s1, FY + P.h); // kanan
  }
  for (const c of ZIG_COLS)
    for (const sd of [-1, 1])
      bx(c.f - 0.95, c.f + 0.95, sd * c.s - 0.95, sd * c.s + 0.95, CY + c.top);
  // muka depan terbuka → hanya tiang-tiang depan yang menghalangi (celah di antaranya bisa dilewati)
  for (const s of P.front) bx(P.f1 - 1.8, P.f1, s - 0.9, s + 0.9, FY + P.h);
  for (const [f, s] of P.braziers) bx(f - 0.6, f + 0.6, s - 0.6, s + 0.6, FY + 2.2);
  for (const [f, s] of P.cols) bx(f - 0.95, f + 0.95, s - 0.95, s + 0.95, FY + P.h);
  // REVISI URUK HD v6: singgasana baru (lebih rendah & lebar) di atas undakan rendah
  bx(P.throne.f - 1.1, P.throne.f + 0.9, P.throne.s - 1.5, P.throne.s + 1.5, FY + 4);
  bx(P.siduri.f - 0.45, P.siduri.f + 0.45, P.siduri.s - 0.45, P.siduri.s + 0.45, FY + 4);
  for (const [f, s] of P.guards) bx(f - 0.5, f + 0.5, s - 0.5, s + 0.5, FY + 3);
  for (const [f, s] of P.planters) bx(f - 1.3, f + 1.3, s - 1.1, s + 1.1, FY + 3);
  for (const [f, s] of P.statues) bx(f - 1.1, f + 1.1, s - 1.1, s + 1.1, FY + 4);
  for (const ef of [P.f0, P.f1])
    for (const es of [P.s0, P.s1]) bx(ef - 3, ef + 3, es - 3, es + 3, FY + P.h + 6);
  // serambi depan aula: tiang & lamassu
  for (const s of P.porch.s) bx(P.porch.f - 0.85, P.porch.f + 0.85, s - 0.85, s + 0.85, FY + P.h);
  for (const sd of [-1, 1])
    bx(P.f1 + 0.2, P.f1 + 3.6, sd * (P.door + 1.6) - 0.8, sd * (P.door + 1.6) + 0.8, FY + 4);
  // singa emas di kaki tangga agung (padat)
  for (const sd of [-1, 1])
    bx(
      ZIG.stair.f0 + 3.9,
      ZIG.stair.f0 + 8.1,
      sd * (ZIG.stair.w + 2.5) - 1.1,
      sd * (ZIG.stair.w + 2.5) + 1.1,
      CY + 3.4,
    );
  // REVISI URUK HD v6: PAGAR BALKON di tepi tiap teras (tidak jatuh dari istana); celah depan = tempat tangga tiba
  ZIG.tiers.forEach((t, i) => {
    const R2 = TERRACE_RAIL,
      H = t.half,
      y = CY + t.top + R2.h,
      g = R2.gaps[i]!;
    bx(-H, -H + R2.t, -H, H, y); // belakang
    bx(-H, H, -H, -H + R2.t, y); // kiri
    bx(-H, H, H - R2.t, H, y); // kanan
    for (const sd of [-1, 1]) bx(H - R2.t, H, sd > 0 ? g : -H, sd > 0 ? H : -g, y); // depan, kecuali celah tangga
  });
  // paviliun biru di 4 sudut teras tingkat 1 (di luar jalur tangga samping)
  for (const pf of PAVILIONS)
    bx(
      pf[0] - PAVILION_HALF,
      pf[0] + PAVILION_HALF,
      pf[1] - PAVILION_HALF,
      pf[1] + PAVILION_HALF,
      CY + ZIG.tiers[0]!.top + 10,
    );
  // Gerbang Ishtar & gerbang belakang (menara)
  for (const g of GATES) {
    const hw = g.main ? 6.5 : 4.8,
      off = g.w + hw;
    for (const sd of [-1, 1]) {
      const fc = Math.cos(g.a) * WALL_R - Math.sin(g.a) * off * sd,
        sc = Math.sin(g.a) * WALL_R + Math.cos(g.a) * off * sd;
      ob(fc, sc, g.main ? 7.5 : 5.5, hw, g.a, CY + 34);
    }
  }
  // menara tembok (menonjol keluar dari tembok)
  for (const th of WALL_TOWERS)
    ob(Math.cos(th) * (WALL_R + 1.5), Math.sin(th) * (WALL_R + 1.5), 5.6, 4.7, th, CY + WALL_H + 8);
  // taman gantung (padat)
  for (const gd of GARDENS)
    for (const t of gd.tiers)
      bx(gd.f - t.half, gd.f + t.half, gd.s - t.half, gd.s + t.half, CY + t.top);
  // REVISI URUK HD v6: Kuil Agung Anu — teras bisa dinaiki (lihat cityFloor); bangunan kuil di puncak padat,
  // obor sudut teras & singa penjaga tangga kuil
  bx(
    TEMPLE.f - TEMPLE.shrine,
    TEMPLE.f + TEMPLE.shrine,
    TEMPLE.s - TEMPLE.shrine,
    TEMPLE.s + TEMPLE.shrine,
    CY + TEMPLE.top + TEMPLE.shrineH,
  );
  // REVISI v25: balustrade tepi teras puncak kuil (padat, tak bisa dipanjat) — celah depan untuk tangga
  {
    const T = TEMPLE,
      H = T.tiers[T.tiers.length - 1]!.half,
      t = T.rail.t * 0.8, // tabrakan sedikit lebih tipis dari batu yang digambar → tak ada "dinding gaib" di depan rail
      g = T.rail.gap;
    bx(T.f - H, T.f - H + t, T.s - H, T.s + H, BLOCK);
    bx(T.f - H, T.f + H, T.s - H, T.s - H + t, BLOCK);
    bx(T.f - H, T.f + H, T.s + H - t, T.s + H, BLOCK);
    bx(T.f + H - t, T.f + H, T.s - H, T.s - g, BLOCK);
    bx(T.f + H - t, T.f + H, T.s + g, T.s + H, BLOCK);
  }
  for (const sd of [-1, 1])
    bx(
      TEMPLE.stair.f0 - 0.8,
      TEMPLE.stair.f0 + 2.2,
      sd * (TEMPLE.stair.w + 1.9) - 0.9,
      sd * (TEMPLE.stair.w + 1.9) + 0.9,
      CY + 3,
    );
  // grid ruang (sel 8 m) agar pencarian kotak cepat
  const CELL = 8,
    N = Math.ceil((WALL_R + 70) / CELL) * 2,
    O = N / 2;
  const grid: number[][] = Array.from({ length: N * N }, () => []);
  boxes.forEach((b, i) => {
    const ef = Math.abs(b.c) * b.hu + Math.abs(b.sn) * b.hv,
      es = Math.abs(b.sn) * b.hu + Math.abs(b.c) * b.hv;
    for (
      let gi = Math.floor((b.cf - ef) / CELL) + O;
      gi <= Math.floor((b.cf + ef) / CELL) + O;
      gi++
    )
      for (
        let gj = Math.floor((b.cs - es) / CELL) + O;
        gj <= Math.floor((b.cs + es) / CELL) + O;
        gj++
      )
        if (gi >= 0 && gj >= 0 && gi < N && gj < N) grid[gi * N + gj]!.push(i);
  });
  return { houses, stalls, parcels, kindMap, boxes, grid, CELL, N, O };
}
export function urukLayout() {
  return (_layout ??= buildLayout());
}
/** titik lokal di dalam kotak miring? */
export function inBox(b: Box, f: number, s: number, pad = 0) {
  const df = f - b.cf,
    ds = s - b.cs;
  return (
    Math.abs(df * b.c + ds * b.sn) < b.hu + pad && Math.abs(-df * b.sn + ds * b.c) < b.hv + pad
  );
}

// ---------------------------------------------------------------- TINGGI LANTAI & TABRAKAN
/** lantai yang tidak bisa dilewati (air, dinding, di luar batas dunia) */
export const BLOCK = 1e4;
/** tinggi anak tangga maksimum yang bisa dinaiki dalam satu langkah */
export const STEP_UP = 1.35;
/** REVISI v24: tinggi terjun maksimum per langkah jelajah (lebih dari ini = dianggap tepi berpagar) */
export const MAX_DROP = 2.4;
/** batas dunia jelajah (dari pusat arena): di luar ini bukit pasir tinggi */
export const EXPLORE_R = 950;
function inGateGap(th: number) {
  for (const g of GATES) if (angDiff(th, g.a) * WALL_R < g.w) return true;
  return false;
}
export function inPalaceHall(f: number, s: number) {
  const P = PALACE;
  return f > P.f0 && f < P.f1 && s > P.s0 && s < P.s1;
}
/** di air kota (kanal, kanal cabang, parit istana, kolam cermin)? — dipakai juga oleh shader tanah */
export function cityWater(f: number, s: number) {
  if (onCityBridge(f, s)) return false;
  // parit di bawah tangga agung mengalir lewat GORONG-GORONG berlengkung (lantai = tangga)
  if (f > 0 && Math.abs(s) < ZIG.stair.w + STAIR_RAIL.grand && f > MOAT.i - 1 && f < MOAT.o + 1)
    return false;
  if (cityChannel(f, s)) return true;
  for (const p of POOLS) if (f > p.f0 && f < p.f1 && s > p.s0 && s < p.s1) return true;
  return false;
}
/** REVISI v23: SALURAN AIR DALAM kota (kanal melingkar, kanal cabang, parit istana) — termasuk di bawah jembatan &
 *  gorong-gorong tangga agung → air mengalir menerus (tidak terputus di tiap jembatan). */
export function cityChannel(f: number, s: number) {
  const r = Math.hypot(f, s),
    th = Math.atan2(s, f);
  if (r > CANAL.r0 && r < CANAL.r1) return true;
  if (r > CANAL.r1 - 0.5 && r < CANAL.spokeTo)
    for (const a of CANAL.spokes)
      if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < CANAL.spokeW) return true;
  const ch = Math.max(Math.abs(f), Math.abs(s));
  return ch > MOAT.i && ch < MOAT.o;
}
/** REVISI v23: 4 dermaga kayu di tepi luar kanal melingkar (sudut θ) — pagar tepi kanal terbuka di sini */
export const CANAL_DOCKS = [
  PI / 4 + 0.22,
  -PI / 4 - 0.22,
  (3 * PI) / 4 - 0.18,
  (-3 * PI) / 4 + 0.18,
];
/** REVISI v23: tebal pagar pembatas tepi saluran (di atas lis batu, sisi darat) */
export const WATER_RAIL = 0.6;
/** REVISI v23: pagar tepi saluran TIDAK ada di sini (pangkal jembatan, dermaga, gorong-gorong tangga agung) */
const _GAP_OFF = [
  [0, 0],
  [1.2, 0],
  [-1.2, 0],
  [0, 1.2],
  [0, -1.2],
] as const;
/** REVISI v25: lis batu bibir saluran DIPOTONG di sini (pangkal jembatan & gorong-gorong tangga agung) → lis berhenti
 *  tegak lurus sebelum undakan/ramp jembatan, tidak menembus geometrinya. */
export function copingGap(f: number, s: number) {
  for (const [df, ds] of _GAP_OFF) if (!Number.isNaN(cityBridgeY(f + df, s + ds))) return true;
  return f > MOAT.i - 3 && f < MOAT.o + 3 && Math.abs(s) < ZIG.stair.w + STAIR_RAIL.grand + 0.4;
}
export function waterRailGap(f: number, s: number) {
  if (copingGap(f, s)) return true;
  const r = Math.hypot(f, s),
    th = Math.atan2(s, f);
  if (r > CANAL.r1 - 1 && r < CANAL.r1 + 2.5)
    for (const a of CANAL_DOCKS)
      if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < 2.3) return true;
  if (f > MOAT.i - 3 && f < MOAT.o + 3 && Math.abs(s) < ZIG.stair.w + STAIR_RAIL.grand + 0.4)
    return true;
  return false;
}
/** REVISI v23: titik darat di jalur pagar tepi saluran (≤ WATER_RAIL dari tepi air) */
export function onWaterRail(f: number, s: number) {
  if (cityChannel(f, s)) return false;
  const d = WATER_RAIL;
  if (
    !cityChannel(f + d, s) &&
    !cityChannel(f - d, s) &&
    !cityChannel(f, s + d) &&
    !cityChannel(f, s - d)
  )
    return false;
  return !waterRailGap(f, s);
}
/** REVISI v23: dermaga berpaving di tepi darat saluran (jarak ≤ QUAY dari tepi air) */
export function cityQuay(f: number, s: number) {
  if (cityChannel(f, s)) return false;
  const r = Math.hypot(f, s),
    th = Math.atan2(s, f);
  if (r > CANAL.r0 - QUAY && r < CANAL.r1 + QUAY) return true;
  if (r > CANAL.r1 && r < CANAL.spokeTo + QUAY)
    for (const a of CANAL.spokes)
      if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < CANAL.spokeW + QUAY) return true;
  const ch = Math.max(Math.abs(f), Math.abs(s));
  return ch > MOAT.i - QUAY && ch < MOAT.o + QUAY;
}
/** REVISI URUK HD v3: JEMBATAN LENGKUNG — tinggi puncak lengkung (m) di atas geladak ujung (CY + 0.8) */
export const ARCH = { ring: 1.15, spoke: 0.8, moat: 1.0 };
/** tinggi geladak lengkung: u = posisi sepanjang bentang (-1 … 1) */
export const archY = (u: number, hump: number) => CY + 0.8 + hump * Math.max(0, 1 - u * u);
/** REVISI v22: ramp ujung jembatan kota (m di luar tepi air) — geladak turun mulus ke tanah CY. Dulu gambar geladak
 *  berakhir 0.5 m di atas tanah sementara tabrakan sudah tanah → kaki terbenam di ujung jembatan kanal/parit. */
export const CITY_BRIDGE_END = 3.2;
/** tinggi geladak jembatan kota: u = posisi sepanjang bentang (|u| ≤ 1 = di atas air), half = setengah bentang (m) */
export function cityDeckY(u: number, hump: number, half: number) {
  const a = Math.abs(u);
  if (a <= 1) return archY(u, hump);
  const k = Math.min(1, ((a - 1) * half) / CITY_BRIDGE_END);
  return CY + 0.8 - k * 0.74;
}
/** tinggi geladak jembatan kota (kanal, kanal cabang, parit) — NaN bila bukan di jembatan */
export function cityBridgeY(f: number, s: number): number {
  const r = Math.hypot(f, s),
    th = Math.atan2(s, f),
    E = CITY_BRIDGE_END;
  const ringHalf = (CANAL.r1 - CANAL.r0) / 2 + 1;
  if (r > CANAL.r0 - 1 - E && r < CANAL.r1 + 1 + E)
    for (const a of RING_BRIDGES)
      if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < CANAL.bridgeW)
        return cityDeckY((r - (CANAL.r0 + CANAL.r1) / 2) / ringHalf, ARCH.ring, ringHalf);
  const spokeHalf = CANAL.spokeW + 1;
  if (Math.abs(r - SPOKE_BRIDGE_R) < 5.5)
    for (const a of CANAL.spokes)
      if (Math.cos(th - a) > 0) {
        const lat = r * Math.sin(th - a);
        if (Math.abs(lat) < spokeHalf + E) return cityDeckY(lat / spokeHalf, ARCH.spoke, spokeHalf);
      }
  const ch = Math.max(Math.abs(f), Math.abs(s)),
    moatHalf = (MOAT.o - MOAT.i) / 2 + 1;
  if (ch > MOAT.i - 1 - E && ch < MOAT.o + 1 + E)
    for (const a of MOAT_BRIDGES)
      if (Math.cos(th - a) > 0.7 && Math.abs(r * Math.sin(th - a)) < MOAT.bridgeW)
        return cityDeckY((ch - (MOAT.i + MOAT.o) / 2) / moatHalf, ARCH.moat, moatHalf);
  return NaN;
}
function onCityBridge(f: number, s: number) {
  return !Number.isNaN(cityBridgeY(f, s));
}
/** tinggi lantai aula + undakan singgasana (tanpa kotak benda) */
export function palaceDaisY(f: number, s: number) {
  let fl = PALACE.floorY;
  if (Math.abs(s) < PALACE.dais.s)
    PALACE.dais.f.forEach((df, i) => {
      if (f < df) fl = PALACE.floorY + PALACE.dais.step * (i + 1);
    });
  return fl;
}
/** tinggi lantai kota pada titik lokal (f,s) — BLOCK bila tidak bisa dilewati; -Infinity bila di luar kota */
export function cityFloor(f: number, s: number): number {
  const r = Math.hypot(f, s);
  if (r > WALL_R + 60) return -Infinity;
  const th = Math.atan2(s, f);
  // tembok kota
  if (Math.abs(r - WALL_R) < WALL_T / 2 && !inGateGap(th)) return BLOCK;
  let y = CY;
  // air kota & jembatan
  const by = cityBridgeY(f, s);
  if (!Number.isNaN(by)) y = by;
  else if (cityWater(f, s)) return BLOCK;
  else if (onPoolRim(f, s)) y = POOL_RIM_TOP;
  else if (r < CANAL.spokeTo + 2 && onWaterRail(f, s)) return BLOCK;
  // istana-ziggurat (teras bertingkat) + tangga
  const af = Math.abs(f),
    as = Math.abs(s);
  const Z = ZIG;
  // REVISI v24 (ZONK GARIS SAMBUNGAN): batas teras/tangga kini INKLUSIF + tumpang 3 cm → tak ada lagi garis selebar 0
  //  di tepi teras (f = 30/40/50) tempat lantai terbaca tanah sehingga pemain yang tergeser tepat ke garis itu JATUH.
  const SEAM = 0.03;
  for (const t of Z.tiers)
    if (af <= t.half + SEAM && as <= t.half + SEAM) y = Math.max(y, CY + t.top);
  // REVISI URUK HD v5 (BUG TENGGELAM DI TANGGA): dulu tabrakan tangga berupa LERENG mulus sementara yang digambar
  // anak tangga setinggi 0.8 m → kaki karakter terbenam di separuh depan tiap anak tangga. Kini tinggi lantai =
  // PUNCAK anak tangga yang sedang diinjak (persis bentuk yang digambar, anak tangga 0.3 m).
  if (as < Z.stair.w && f >= Z.stair.f1 - SEAM && f < Z.stair.f0) {
    const k = Math.max(
      0,
      Math.min(
        Z.stair.n - 1,
        Math.floor(((Z.stair.f0 - f) / (Z.stair.f0 - Z.stair.f1)) * Z.stair.n),
      ),
    );
    y = Math.max(y, CY + (Z.stair.top * (k + 1)) / Z.stair.n);
  }
  // REVISI URUK HD v6: 3 pasang tangga samping (tanah → teras 1 → teras 2 → teras 3)
  // REVISI v22 (BUG LUBANG PERANGKAP): dulu bordes hanya 2 m → sela 4–6 m antara bordes & tangga agung = lubang
  // sedalam 20 m tempat pemain jatuh & terjebak. Kini bordes RATA menyambung penuh sampai tepi tangga agung (|s| = w).
  for (const st of SIDE_STAIRS)
    if (f >= st.f0 - SEAM && f < st.f1 && as >= Z.stair.w - SEAM && as < st.s0) {
      const k =
        as <= st.s1
          ? st.n - 1
          : Math.min(st.n - 1, Math.floor(((st.s0 - as) / (st.s0 - st.s1)) * st.n));
      y = Math.max(y, CY + st.y0 + ((st.top - st.y0) * (k + 1)) / st.n);
    }
  // REVISI v23 (BUG JATUH DARI TANGGA): pagar tangga kini PUNYA TABRAKAN, sama dengan yang digambar —
  //  balustrade kedua sisi tangga agung & pagar luar tangga samping + bordes (dulu bisa jalan menembus & jatuh).
  if (
    f > Z.stair.f1 &&
    f < Z.stair.f0 + 0.6 &&
    as >= Z.stair.w &&
    as < Z.stair.w + STAIR_RAIL.grand
  )
    return BLOCK;
  for (const st of SIDE_STAIRS)
    if (f >= st.f1 && f < st.f1 + STAIR_RAIL.side && as >= Z.stair.w && as < st.s0 + 0.5)
      return BLOCK;
  // REVISI URUK HD v6: KUIL AGUNG ANU — teras bertingkat yang bisa dinaiki + tangga monumental (puncak anak tangga)
  {
    const T = TEMPLE,
      tf = Math.abs(f - T.f),
      ts = Math.abs(s - T.s);
    for (const t of T.tiers)
      if (tf <= t.half + SEAM && ts <= t.half + SEAM) y = Math.max(y, CY + t.top);
    const S2 = T.stair;
    if (ts < S2.w && f < S2.f0 && f >= S2.f1 - SEAM) {
      const k = Math.max(0, Math.min(S2.n - 1, Math.floor(((S2.f0 - f) / (S2.f0 - S2.f1)) * S2.n)));
      y = Math.max(y, CY + (S2.top * (k + 1)) / S2.n);
    }
    // REVISI v25: pagar sisi tangga kuil kini punya tabrakan (sama dengan yang digambar)
    if (ts >= S2.w && ts < S2.w + T.rail.stairT && f < S2.f0 + 0.4 && f > S2.f1) return BLOCK;
  }
  // aula singgasana di puncak: lantai & undakan singgasana
  if (inPalaceHall(f, s)) {
    y = Math.max(y, palaceDaisY(f, s));
  }
  // kotak (rumah, kios, dinding aula, menara, taman)
  const L = urukLayout(),
    gi = Math.floor(f / L.CELL) + L.O,
    gj = Math.floor(s / L.CELL) + L.O;
  if (gi >= 0 && gj >= 0 && gi < L.N && gj < L.N)
    for (const i of L.grid[gi * L.N + gj]!) {
      const b = L.boxes[i]!;
      if (inBox(b, f, s)) {
        if (b.top >= BLOCK || b.top > y + STEP_UP) return BLOCK;
        if (b.top > y) y = b.top;
      }
    }
  return y;
}
/** REVISI URUK HD v4: SATU sumber tinggi permukaan tanah kota untuk GAMBAR & TABRAKAN (dulu lempeng tanah digambar rata di
 *  CY sementara lantai jelajah memakai medan gurun → karakter tenggelam di ladang/tepi sungai, dan sungai tertutup tanah).
 *  Rata CY sampai FLAT_R, lalu melandai mulus ke medan gurun di CITY_GROUND_R; lembah tebing sungai (tanggul rata di jalur jembatan). */
export function urukSurfaceY(x: number, z: number): number {
  const lx = x - CX,
    lz = z - CZ,
    f = lx * FX + lz * FZ,
    s = lx * SX + lz * SZ,
    r = Math.hypot(f, s);
  const g = groundY(x, z);
  if (r >= CITY_GROUND_R) return g;
  // REVISI URUK HD v5: di luar dataran kota = medan gurun arena PERSIS (dulu dicampur → punggung bukit pasir bergerigi
  // di tepi kota); di jalur jalan prosesi tanah mengikuti jalan (dulu tanah kota menimbun ujung jalan → jalan "terpotong").
  // REVISI v26: transisi smoothstep FLAT_R → CITY_GROUND_R (dulu patahan keras di FLAT_R → lingkar tanah luar Uruk
  //  tampak miring/terpatah di sudut tertentu)
  let y = CY + (g - CY) * sm(FLAT_R, CITY_GROUND_R, r);
  // REVISI v33: cekungan kolam oasis tidak ditimbun lempeng tanah kota
  const pm = r > FLAT_R - 20 ? pondAt(x, z) : 0;
  if (pm > 0) y = y * (1 - pm) + g * pm;
  // REVISI v25 (SIMETRI MUTLAK): di dalam lingkar tembok tanah RATA SEMPURNA di CY — campuran jalan prosesi hanya di luar tembok
  if (r < WALL_R + WALL_T) return CY;
  const rm = roadMask(x, z);
  if (rm > 0) y = y * (1 - rm) + g * rm;
  const rd = riverDist(x, z);
  if (rd < RIVER_HALF_W + 8) {
    let m = 1 - sm(RIVER_HALF_W - 3, RIVER_HALF_W + 7, rd);
    const bc = bridgeCorridor(x, z);
    if (bc > 0) m *= 1 - bc * sm(RIVER_HALF_W - 1, RIVER_HALF_W + 2.5, rd);
    y = y * (1 - m) - 2.6 * m;
  }
  return y;
}
/** tinggi lantai dunia jelajah pada titik dunia (x,z) */
// ---------------------------------------------------------------- REVISI v28: INTERIOR RUMAH PRIBADI (2 tier)
/** Ruang dalam rumah = "kantong" terpisah jauh di luar batas jelajah (x > 1400) & melayang di HOME_Y → tidak pernah
 *  bertabrakan dengan medan/kota; dari luar tampak rumah kecil, di dalam lega. Lantai/tabrakan dihitung murni dari
 *  koordinat (tanpa status global) → NPC & simulasi kota tetap memakai lantai kota yang benar. */
export const HOME_Y = 30;
export interface HomeBox {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}
export interface HomeSpot {
  u: number;
  v: number;
  /** tinggi duduk/berbaring di atas lantai */
  y: number;
  yaw: number;
}
export interface HomeRoom {
  tier: 1 | 2;
  name: string;
  /** pusat ruang (dunia) */
  x: number;
  z: number;
  /** setengah lebar (u = x) & setengah dalam (v = z), tinggi plafon */
  hx: number;
  hz: number;
  h: number;
  /** titik muncul (di dalam pintu) */
  spawn: HomeSpot;
  /** titik interaksi: kasur, kursi, pintu keluar (u, v) */
  bedAt: [number, number];
  seatAt: [number, number];
  exitAt: [number, number];
  /** posisi berbaring & duduk */
  bed: HomeSpot;
  seat: HomeSpot;
  /** perabot padat */
  solid: HomeBox[];
}
const hb = (u0: number, u1: number, v0: number, v1: number): HomeBox => ({ u0, u1, v0, v1 });
export const HOMES: readonly HomeRoom[] = [
  {
    tier: 1,
    name: "Rumah Pribadimu",
    x: 1500,
    z: 0,
    hx: 6.5,
    hz: 5.5,
    h: 4.4,
    spawn: { u: 0, v: 3.9, y: 0, yaw: Math.PI },
    bedAt: [-2.6, -3.2],
    seatAt: [3.2, 0.3],
    exitAt: [0, 4.4],
    bed: { u: -4.8, v: -2.4, y: 0.62, yaw: 0 },
    seat: { u: 3.2, v: -1.25, y: 0.46, yaw: Math.PI },
    solid: [
      hb(-6.5, -3.6, -5.5, -1.7), // kasur
      hb(2.2, 4.2, -3.7, -2.15), // meja
      hb(2.75, 3.65, -1.7, -0.8), // kursi
      hb(-6.5, -5.3, 3.4, 5.5), // kendi hias & lampu (sudut)
      hb(5.3, 6.5, 3.4, 5.5),
      hb(5.6, 6.5, -1.2, 1.6), // rak dinding
    ],
  },
  {
    tier: 2,
    name: "Rumah Mewahmu",
    x: 1500,
    z: 80,
    hx: 10,
    hz: 8.5,
    h: 6.4,
    spawn: { u: 0, v: 6.9, y: 0, yaw: Math.PI },
    bedAt: [-5.2, -6.0],
    seatAt: [4.5, -1.6],
    exitAt: [0, 7.4],
    bed: { u: -8.0, v: -4.3, y: 0.72, yaw: 0 },
    seat: { u: 4.5, v: -3.05, y: 0.52, yaw: Math.PI },
    solid: [
      hb(-10, -6.2, -8.5, -3.9), // ranjang berkanopi
      hb(2.0, 7.0, -6.1, -3.9), // meja jamuan
      hb(2.55, 3.45, -3.5, -2.6), // kursi empuk ×3
      hb(4.05, 4.95, -3.5, -2.6),
      hb(5.55, 6.45, -3.5, -2.6),
      hb(-10, -8.6, 6.6, 8.5), // tanaman hias dalam pot
      hb(8.6, 10, 6.6, 8.5),
      hb(8.6, 10, -8.5, -7.1),
      hb(-10, -8.9, -1.4, 1.4), // lemari kayu aras
      hb(8.9, 10, -0.9, 2.9), // dipan bantal
      hb(-5.6, -5.0, -8.5, -7.6), // tiang lampu perunggu
      hb(7.6, 8.2, -8.5, -7.6),
      hb(-4.3, -3.7, 7.5, 8.1),
      hb(3.7, 4.3, 7.5, 8.1),
    ],
  },
];
/** ruang rumah yang memuat titik dunia (x, z) — termasuk tebal dinding — atau null */
export function homeAt(x: number, z: number): HomeRoom | null {
  if (x < 1400) return null;
  for (const H of HOMES)
    if (Math.abs(x - H.x) < H.hx + 1.5 && Math.abs(z - H.z) < H.hz + 1.5) return H;
  return null;
}
/** titik dunia dari koordinat ruang (u, v) */
export const homeWorld = (H: HomeRoom, u: number, v: number): [number, number] => [
  H.x + u,
  H.z + v,
];
function homeFloor(H: HomeRoom, x: number, z: number) {
  const u = x - H.x,
    v = z - H.z,
    m = 0.35;
  if (Math.abs(u) > H.hx - m || Math.abs(v) > H.hz - m) return BLOCK;
  for (const b of H.solid)
    if (u > b.u0 - m && u < b.u1 + m && v > b.v0 - m && v < b.v1 + m) return BLOCK;
  return HOME_Y;
}

export function exploreFloor(x: number, z: number): number {
  const d = Math.hypot(x, z);
  if (x > 1400) {
    const H = homeAt(x, z);
    if (H) return homeFloor(H, x, z);
  }
  if (d > EXPLORE_R) return BLOCK;
  if (d < R + 1.4) return 0; // lantai arena
  // REVISI v22: geladak + ramp landai di kedua ujung (tinggi mengikuti yang digambar)
  const rb = riverBridgeY(x, z);
  if (!Number.isNaN(rb)) return rb;
  // REVISI v34: pelabuhan ikan (dermaga di atas air bisa diinjak, lapak & gudang padat)
  const hb = harborFloor(x, z);
  if (!Number.isNaN(hb)) return hb;
  if (riverDist(x, z) < RIVER_HALF_W + 1) return BLOCK;
  if (campSolid(x, z)) return BLOCK; // REVISI v36: tenda, api unggun & unta perkemahan kafilah padat
  for (const p of PONDS) {
    const px = Math.cos(p.a) * p.d,
      pz = Math.sin(p.a) * p.d;
    if (((x - px) / 1.25) ** 2 + (z - pz) ** 2 < (p.r + 2) ** 2) return BLOCK;
  }
  const lx = x - CX,
    lz = z - CZ,
    f = lx * FX + lz * FZ,
    s = lx * SX + lz * SZ;
  const c = cityFloor(f, s);
  if (c >= BLOCK) return c;
  if (Math.hypot(f, s) >= CITY_GROUND_R) return Math.max(0, groundY(x, z));
  // REVISI URUK HD v4: lantai = permukaan tanah yang DIGAMBAR (urukSurfaceY); benda/jembatan/teras di atasnya tetap menang
  const sy = urukSurfaceY(x, z);
  return Math.max(0, c === -Infinity ? sy : c <= CY + 1e-3 ? Math.min(c, sy) : c);
}
/** Hasil exploreStep dipakai ulang (zero-allocation); pemanggil langsung membongkar nilainya. */
const _stepOut: [number, number] = [0, 0];
// REVISI v25 (ZERO-LAG): kandidat geser = buffer statis (tanpa alokasi per frame)
const _cand = new Float64Array(16);
const _SLIDE = [0.52, -0.52, 1.05, -1.05, 1.48, -1.48].map(
  (a) => [Math.cos(a), Math.sin(a)] as const,
);
/** REVISI v25: titik aman terakhir (lantai valid) — dipakai bila pemain terdorong ke dalam benda padat */
const _safe = { x: NaN, z: NaN, y: 0 };
/** REVISI v25: 8 arah × 3 jarak (24 panggilan maks.) pengganti pemindaian darurat 0.6..30 m (±850 panggilan/frame) */
const _RESCUE_R = [0.8, 2.2, 4.5];
const _RESCUE_D = Array.from(
  { length: 8 },
  (_, k) => [Math.cos((k / 8) * TAU), Math.sin((k / 8) * TAU)] as const,
);
/** langkah pemain dari (ox,oz) ke (nx,nz) — tidak menembus dinding, bisa naik tangga, MENGGESER menyusuri dinding
 *  (juga dinding miring & melengkung) dan tidak pernah terjebak di dalam benda padat.
 *  REVISI v25: maks. ±10 panggilan exploreFloor per langkah normal, ±34 saat terjebak (dulu bisa > 800 → freeze). */
export function exploreStep(
  ox: number,
  oz: number,
  nx: number,
  nz: number,
  y: number,
): [number, number] {
  if (_boat) return boatStep(ox, oz, nx, nz);
  const out = _stepOut;
  const cur = exploreFloor(ox, oz);
  const stuck = cur >= BLOCK || cur - y > STEP_UP;
  if (!stuck) {
    _safe.x = ox;
    _safe.z = oz;
    _safe.y = cur;
  }
  // pagar tepi (tepi teras/kuil/bordes kini PUNYA balustrade batu yang terlihat; aturan terjun ini hanya cadangan)
  const ok = (x: number, z: number) => {
    const fl = exploreFloor(x, z);
    if (fl >= BLOCK) return false;
    if (!stuck && fl < cur - MAX_DROP) return false;
    return stuck ? fl - y <= STEP_UP || fl <= cur : fl - y <= STEP_UP;
  };
  if (ok(nx, nz)) return ((out[0] = nx), (out[1] = nz), out);
  const dx = nx - ox,
    dz = nz - oz,
    len = Math.hypot(dx, dz);
  if (len > 1e-6) {
    // geser: sumbu dunia, lalu arah diputar ±30°/±60°/±85° (menyusuri dinding miring/melengkung)
    _cand[0] = nx;
    _cand[1] = oz;
    _cand[2] = ox;
    _cand[3] = nz;
    for (let i = 0; i < _SLIDE.length; i++) {
      const [c, sn] = _SLIDE[i]!,
        k = Math.max(0.25, c);
      _cand[4 + i * 2] = ox + (dx * c - dz * sn) * k;
      _cand[5 + i * 2] = oz + (dx * sn + dz * c) * k;
    }
    for (let i = 0; i < 16; i += 2)
      if (ok(_cand[i]!, _cand[i + 1]!))
        return ((out[0] = _cand[i]!), (out[1] = _cand[i + 1]!), out);
  }
  if (!stuck) return ((out[0] = ox), (out[1] = oz), out);
  // terjebak (mis. terdorong skill ke dalam dinding/air): cari titik bebas terdekat (murah), lalu titik aman terakhir
  for (const rad of _RESCUE_R)
    for (const [c, sn] of _RESCUE_D) {
      const cx = ox + c * rad,
        cz = oz + sn * rad,
        fl = exploreFloor(cx, cz);
      if (fl < BLOCK && fl - y <= STEP_UP) return ((out[0] = cx), (out[1] = cz), out);
    }
  if (
    !Number.isNaN(_safe.x) &&
    Math.hypot(_safe.x - ox, _safe.z - oz) < 40 &&
    exploreFloor(_safe.x, _safe.z) < BLOCK
  )
    return ((out[0] = _safe.x), (out[1] = _safe.z), out);
  return ((out[0] = ox), (out[1] = oz), out);
}
/** REVISI v25 (LERENG TANGGA MULUS): tinggi pijakan VISUAL — di anak tangga mengikuti garis kemiringan tangga secara
 *  menerus (tidak pernah di bawah puncak anak tangga yang diinjak → kaki tak terbenam), di bordes/teras/aula = bidang datar
 *  bordes itu sendiri (dikunci, tanpa interpolasi jatuh). Tabrakan tetap memakai exploreFloor (puncak anak tangga). */
/** REVISI v38 (PASIF WUJUD BAYANGAN FIRMAN): tinggi puncak yang bisa DIPIJAK DARI UDARA di titik dunia (x,z) —
 *  lantai biasa bila bisa dijalani; atap rumah/kios/menara/aula (puncak kotak tabrakan), puncak tembok kota, atau
 *  permukaan air (berdiri di atas air dengan sigil bayangan). Tidak pernah BLOCK. */
export function perchY(x: number, z: number): number {
  const fl = exploreFloor(x, z);
  if (fl < BLOCK) return exploreRideY(x, z);
  const [f, s] = toLocal(x, z);
  const r = Math.hypot(f, s);
  let y = 0;
  if (r < WALL_R + 60) {
    y = CY;
    if (Math.abs(r - WALL_R) < WALL_T / 2 + 0.6) y = Math.max(y, CY + WALL_H);
    const L = urukLayout(),
      gi = Math.floor(f / L.CELL) + L.O,
      gj = Math.floor(s / L.CELL) + L.O;
    if (gi >= 0 && gj >= 0 && gi < L.N && gj < L.N)
      for (const i of L.grid[gi * L.N + gj]!) {
        const b = L.boxes[i]!;
        if (b.top < BLOCK && inBox(b, f, s)) y = Math.max(y, b.top);
      }
    for (const t of ZIG.tiers) if (Math.abs(f) <= t.half && Math.abs(s) <= t.half) y = Math.max(y, CY + t.top);
  }
  return y;
}
export function exploreRideY(x: number, z: number): number {
  if (_boat) return BOAT_DECK_Y;
  const fl = exploreFloor(x, z);
  if (fl >= BLOCK) return fl;
  const lx = x - CX,
    lz = z - CZ,
    f = lx * FX + lz * FZ,
    s = lx * SX + lz * SZ;
  const as = Math.abs(s),
    Z = ZIG;
  let ramp = NaN;
  if (as < Z.stair.w && f >= Z.stair.f1 && f < Z.stair.f0) {
    const k = ((Z.stair.f0 - f) / (Z.stair.f0 - Z.stair.f1)) * Z.stair.n;
    ramp = CY + (Z.stair.top * Math.min(Z.stair.n, k + 1)) / Z.stair.n;
  } else {
    for (const st of SIDE_STAIRS)
      if (f >= st.f0 && f < st.f1 && as > st.s1 && as < st.s0) {
        const k = ((st.s0 - as) / (st.s0 - st.s1)) * st.n;
        ramp = CY + st.y0 + ((st.top - st.y0) * Math.min(st.n, k + 1)) / st.n;
        break;
      }
    const T = TEMPLE,
      S2 = T.stair;
    if (Number.isNaN(ramp) && Math.abs(s - T.s) < S2.w && f < S2.f0 && f >= S2.f1) {
      const k = ((S2.f0 - f) / (S2.f0 - S2.f1)) * S2.n;
      ramp = CY + (S2.top * Math.min(S2.n, k + 1)) / S2.n;
    }
  }
  // hanya bila lantai memang anak tangga itu (bukan benda/jembatan di atasnya)
  if (!Number.isNaN(ramp) && Math.abs(ramp - fl) <= 0.45) return Math.max(fl, ramp);
  return fl;
}
/** pembatas kasar (dipakai skill/dash yang memanggil constrainTerrain) */
export function exploreClamp(x: number, z: number) {
  // REVISI v28: di dalam rumah pribadi tidak dijepit ke batas padang pasir (dinding ruang menahan langkah)
  if (homeAt(x, z)) return { x, z };
  const l = Math.hypot(x, z),
    k = l > EXPLORE_R ? EXPLORE_R / l : 1;
  return { x: x * k, z: z * k };
}
/** REVISI v25 (FRUSTUM NPC): arah pandang kamera (dunia, dinormalkan di bidang XZ) — diisi world.ts tiap frame,
 *  dipakai urukLife untuk MEMBEKUKAN hitungan matriks warga/prajurit/kereta di belakang punggung kamera. */
export const urukView = { dx: 0, dz: -1, set: false };
export function setUrukView(dx: number, dz: number) {
  const l = Math.hypot(dx, dz);
  if (l < 1e-4) return;
  urukView.dx = dx / l;
  urukView.dz = dz / l;
  urukView.set = true;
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
  const hm = homeAt(x, z);
  if (hm) return hm.name;
  if (d < R + 3) return "Arena Oasis Enkidu";
  const [f, s] = toLocal(x, z),
    r = Math.hypot(f, s);
  if (inPalaceHall(f, s)) return "Aula Singgasana Raja Gilgamesh";
  if (Math.abs(f) < ZIG.tiers[0]!.half + 2 && Math.abs(s) < ZIG.tiers[0]!.half + 2)
    return "Istana Raja Gilgamesh";
  if (f > ZIG.tiers[0]!.half && f < ZIG.stair.f0 && Math.abs(s) < 12) return "Tangga Agung Istana";
  if (Math.max(Math.abs(f), Math.abs(s)) < MOAT.o + 2) return "Parit Istana";
  for (const g of GARDENS)
    if (Math.abs(f - g.f) < 16 && Math.abs(s - g.s) < 16) return "Taman Gantung Uruk";
  if (Math.abs(f - TEMPLE.f) < TEMPLE.half + 4 && Math.abs(s - TEMPLE.s) < TEMPLE.half + 4)
    return "Kuil Agung Anu";
  if (r < CANAL.r1 + 2) return "Alun-alun Istana";
  if (Math.abs(r - WALL_R) < 26 && Math.abs(s) < 22 && f > 0) return "Gerbang Ishtar";
  if (r < WALL_R) return f > MARKET_AVE.f0 && Math.abs(s) < 32 ? "Pasar Gerbang Uruk" : "Kota Uruk";
  if (onRiverBridge(x, z)) return "Jembatan Sungai Eufrat";
  if (riverDist(x, z) < RIVER_HALF_W + 26) return "Tepi Sungai Eufrat";
  if (r < FLAT_R) return "Ladang, Sawah & Kebun Kurma Uruk";
  if (roadMask(x, z) > 0.3) return "Jalan Prosesi Uruk";
  if (pondAt(x, z) > 0.2) return "Oasis";
  return d > EXPLORE_R - 40 ? "Batas Padang Pasir" : "Padang Pasir";
}

// ---------------------------------------------------------------- RUTE NPC (warga, kereta kuda, patroli prajurit)
/** y: tinggi tetap (mis. di atas tembok); bila kosong tinggi dihitung dari lantai */
export type Route = { pts: [number, number][]; loop: boolean; y?: number };
const arc = (r: number, a0: number, a1: number, n: number): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return toWorld(Math.cos(a) * r, Math.sin(a) * r);
  });
let _routes: {
  walk: Route[];
  cart: Route[];
  patrol: Route[];
  noble: Route[];
  water: Route[];
  /** REVISI v35: pembeli ikan — lapak pelabuhan → gerbang samping → rumah di dalam kota */
  fish: Route[];
} | null = null;
export function urukRoutes() {
  if (_routes) return _routes;
  const MR = (MOAT.o + CANAL.r0) / 2 + 3; // pelataran istana (antara parit & kanal)
  const walk: Route[] = [
    { pts: arc(RING_STREET.r0 + 2.2, 0, TAU, 180), loop: true },
    { pts: arc(RING_STREET.r1 - 2.2, TAU, 0, 180), loop: true },
    { pts: arc(MR + 12, 0.2, PI - 0.25, 70), loop: false },
    { pts: arc(MR + 12, -0.2, -PI + 0.25, 70), loop: false },
    { pts: arc(MR + 18, 0.75, 2.2, 40), loop: false },
    { pts: arc(MR + 18, -0.75, -2.2, 40), loop: false },
    // jalan raya: gerbang → jembatan kanal → pelataran
    {
      pts: [
        toWorld(WALL_R - 8, 4.5),
        toWorld(CANAL.r1 + 2, 4.5),
        toWorld(CANAL.r0 - 3, 4.5),
        toWorld(ZIG.stair.f0 + 2, 4.5),
      ],
      loop: false,
    },
    {
      pts: [
        toWorld(WALL_R - 8, -4.5),
        toWorld(CANAL.r1 + 2, -4.5),
        toWorld(CANAL.r0 - 3, -4.5),
        toWorld(ZIG.stair.f0 + 2, -4.5),
      ],
      loop: false,
    },
    // rakyat & pelayan naik-turun TANGGA AGUNG ke aula singgasana di puncak istana
    {
      pts: [
        toWorld(ZIG.stair.f0 + 4, 2.4),
        toWorld(ZIG.stair.f1 - 1, 2.4),
        toWorld(PALACE.f1 + 2.5, 2.4),
      ],
      loop: false,
    },
    {
      pts: [
        toWorld(ZIG.stair.f0 + 4, -2.4),
        toWorld(ZIG.stair.f1 - 1, -2.4),
        toWorld(PALACE.f1 + 2.5, -2.4),
      ],
      loop: false,
    },
    { pts: [toWorld(MARKET_GATE.f0 + 2, -26), toWorld(MARKET_GATE.f0 + 2, 26)], loop: false },
    { pts: [toWorld(MARKET_AVE.f0 + 14, -11), toWorld(MARKET_AVE.f0 + 14, 11)], loop: false },
    { pts: [toWorld(MARKET_AVE.f0 + 2, 8), toWorld(MARKET_AVE.f1, 8)], loop: false },
    { pts: [toWorld(MARKET_AVE.f0 + 2, -8), toWorld(MARKET_AVE.f1, -8)], loop: false },
  ];
  for (const a of RADIAL) {
    const c = Math.cos(a),
      sn = Math.sin(a);
    walk.push({
      pts: [
        toWorld(c * (RING_STREET.r1 + 2), sn * (RING_STREET.r1 + 2)),
        toWorld(c * (WALL_R - 9), sn * (WALL_R - 9)),
      ],
      loop: false,
    });
    if (Math.abs(a) !== PI && Math.abs(Math.abs(a) - PI / 2) > 0.01)
      walk.push({
        pts: [
          toWorld(c * (CANAL.r1 + 4), sn * (CANAL.r1 + 4)),
          toWorld(c * (RING_STREET.r0 - 2), sn * (RING_STREET.r0 - 2)),
        ],
        loop: false,
      });
  }
  // jalan prosesi di luar kota (arena ↔ jembatan sungai ↔ gerbang)
  const road = (lat: number, d0: number, d1: number): [number, number][] => [
    [CDX * d0 - CDZ * lat, CDZ * d0 + CDX * lat],
    [CDX * d1 - CDZ * lat, CDZ * d1 + CDX * lat],
  ];
  walk.push(
    { pts: road(4.6, R + 8, GATE_D - 7), loop: false },
    { pts: road(-4.6, R + 8, GATE_D - 7), loop: false },
  );
  // jalan keliling luar tembok & pematang sawah
  walk.push({ pts: arc(WALL_R + 10, 0.15, TAU - 0.15, 180), loop: false });
  walk.push(
    { pts: arc(FIELD.r0 + 13, 0.2, 2.1, 80), loop: false },
    { pts: arc(FIELD.r0 + 13, -0.2, -2.1, 80), loop: false },
  );
  const cart: Route[] = [
    {
      pts: [...road(3.2, R + 10, GATE_D - 2), toWorld(WALL_R - 8, 3.2), toWorld(CANAL.r1 + 4, 3.2)],
      loop: false,
    },
    {
      pts: [
        ...road(-3.2, R + 30, GATE_D - 2),
        toWorld(WALL_R - 8, -3.2),
        toWorld(CANAL.r1 + 4, -3.2),
      ],
      loop: false,
    },
    { pts: arc((RING_STREET.r0 + RING_STREET.r1) / 2, 0, TAU, 200), loop: true },
    { pts: arc(WALL_R + 11.5, 0.17, TAU - 0.17, 200), loop: false },
    { pts: arc(WALL_R + 8.5, TAU - 0.17, 0.17, 200), loop: false },
  ];
  // PATROLI PRAJURIT: di atas tembok, jalan melingkar, pelataran istana & jalan raya
  const wy = CY + WALL_H;
  const patrol: Route[] = [
    { pts: arc(WALL_R - 0.6, 0.12, 2.2, 90), loop: false, y: wy },
    { pts: arc(WALL_R - 0.6, -0.12, -2.2, 90), loop: false, y: wy },
    { pts: arc(WALL_R - 0.6, 2.5, PI + 0.6, 60), loop: false, y: wy },
    {
      pts: arc((RING_STREET.r0 + RING_STREET.r1) / 2 - 1.2, PI / 2, -PI / 2 + TAU, 140),
      loop: false,
    },
    // REVISI URUK HD v6: patroli pelataran memutar di depan Kuil Agung Anu (dulu menembus bangunan kuil)
    // REVISI v23: patroli pelataran di r 110 (dulu r 97 → menembus sudut parit & kolam taman)
    { pts: arc(110, 0.25, PI - 0.36, 80), loop: false },
    { pts: arc(110, -0.25, -PI + 0.36, 80), loop: false },
    // REVISI GERBANG: patroli lurus di TENGAH jalan prosesi di balik Gerbang Ishtar dihapus (menghalangi jalan masuk)
  ];
  // REVISI URUK HD v3: BANGSAWAN menyeberangi 6 jembatan lengkung kanal (berhenti & membungkuk ke puncak istana)
  const noble: Route[] = RING_BRIDGES.filter((a) => a !== 0).map((a) => ({
    pts: [
      toWorld(Math.cos(a) * (MR + 10), Math.sin(a) * (MR + 10)),
      toWorld(Math.cos(a) * (RING_STREET.r0 - 3), Math.sin(a) * (RING_STREET.r0 - 3)),
    ],
    loop: false,
  }));
  noble.push({ pts: [toWorld(MR + 8, 2), toWorld(WALL_R - 12, 2)], loop: false });
  for (const a of CANAL.spokes) {
    const c = Math.cos(a),
      sn = Math.sin(a);
    const q = (lat: number) =>
      toWorld(c * SPOKE_BRIDGE_R - sn * lat, sn * SPOKE_BRIDGE_R + c * lat);
    noble.push({ pts: [q(-24), q(24)], loop: false });
  }
  // PEMBAWA AIR: dari tepi kanal (mengisi guci) menyusuri jalan radial ke rumah-rumah
  const water: Route[] = RADIAL.filter(
    (a) => Math.abs(a) !== PI && Math.abs(Math.abs(a) - PI / 2) > 0.01,
  ).map((a) => ({
    pts: [
      toWorld(Math.cos(a) * (CANAL.r1 + 2.2), Math.sin(a) * (CANAL.r1 + 2.2)),
      toWorld(Math.cos(a) * (WALL_R - 12), Math.sin(a) * (WALL_R - 12)),
    ],
    loop: false,
  }));
  // REVISI v35: PEMBELI IKAN pulang dari pelabuhan (dekat gerbang samping kanan) lewat gerbang ke rumah-rumah
  const fish: Route[] = [];
  {
    const H = harborFrame(), GA = (3 * PI) / 4;
    const L2W = (r: number, a: number) => toWorld(Math.cos(a) * r, Math.sin(a) * r);
    const ends = [
      [WALL_R - 13, GA + 0.0],
      [WALL_R - 13, GA - 0.05],
      [WALL_R - 13, GA + 0.05],
      [WALL_R - 26, GA],
    ] as const;
    const starts = [-10, -5, 14, 19];
    ends.forEach(([er, ea], i) => {
      const H0 = harborPoint(H.rb - 4.4, starts[i]!);
      // lorong depan lapak → lorong tengah (t≈0.9, bebas gudang & rak) → keluar dari belakang dermaga batu
      const pts: [number, number][] = [H0, harborPoint(H.rb - 4.4, 0.9), harborPoint(H.quay.u0 + 1.2, 0.9), harborPoint(H.quay.u0 - 3, 0.9)];
      const a0 = HARBOR_A, a1 = GA, rr = WALL_R + 9;
      pts.push(L2W(rr, a0));
      for (let k = 1; k <= 6; k++) pts.push(L2W(rr, a0 + ((a1 - a0) * k) / 6));
      pts.push(L2W(WALL_R + 2, GA), L2W(WALL_R - 6, GA), L2W(WALL_R - 13, GA));
      if (er < WALL_R - 13) pts.push(L2W(er, ea));
      else if (ea !== GA) pts.push(L2W(er, ea));
      // potong rute di titik pertama yang tidak bisa dipijak (aman: warga tak pernah menembus benda/air)
      const ok: [number, number][] = [pts[0]!];
      outer: for (let j = 1; j < pts.length; j++) {
        const [ax, az] = ok[ok.length - 1]!, [bx, bz] = pts[j]!;
        const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.2));
        for (let k = 1; k <= n; k++)
          if (exploreFloor(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n) >= BLOCK) break outer;
        ok.push(pts[j]!);
      }
      if (ok.length >= 8) fish.push({ pts: ok, loop: false });
    });
  }
  _routes = { walk, cart, patrol, noble, water, fish };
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
    "Siduri: Anggur di piala emas ini untuk Raja. Beliau sedang menunggu kabar dari Enkidu.",
  ],
  guard: ["Penjaga: Hormat bagi Raja Gilgamesh! Jangan membuat keributan di kota."],
  vendor: [
    "Pedagang: Kurma manis dari kebun Eufrat! Bir jelai segar, hanya dua syikal!",
    "Pedagang: Kain wol celup lazuardi — warna kesukaan para bangsawan!",
  ],
  top: [
    "Teras Puncak Istana — seluruh Kerajaan Uruk & lingkar Sungai Eufrat terbentang di bawah kakimu.",
  ],
  bridge: [
    "Tukang perahu: Sungai Eufrat memeluk Uruk dari segala arah — hanya lewat jembatan inilah musuh bisa mendekat.",
  ],
  garden: [
    "Tukang kebun: Air kanal dinaikkan ke tiap teras — karena itulah taman ini seolah tergantung di udara.",
  ],
  farmer: ["Petani: Sawah ini dialiri parit dari Eufrat. Panen jelai & gandum tahun ini melimpah!"],
  enkidu: [
    "Enkidu: Kota ini ramai sekali… Aku suka mendengar tawa anak-anak di tepi kanal.",
    "Enkidu: Gilgamesh pasti sedang bosan di singgasananya. Kalau kau bertemu dia, bilang aku sedang jalan-jalan.",
    "Enkidu: Aku lahir dari tanah liat. Debu jalanan Uruk terasa seperti rumah bagiku.",
    "Enkidu: Rantai-rantaiku tertidur hari ini. Di kota, aku hanyalah pengembara biasa.",
  ],
  noble: ["Bangsawan: Setiap pagi kami membungkuk ke arah puncak istana — tanda hormat bagi Raja."],
  sweeper: ["Warga: Jalan depan rumah harus bersih sebelum prosesi lewat!"],
};
// REVISI URUK HD v3: ENKIDU berlalu-lalang di kota — posisinya dilaporkan tiap frame oleh urukLife
let _enk: [number, number, number] | null = null;
/** dipanggil urukLife: posisi lokal (f, s) & tinggi Enkidu kota; null = sedang tak terlihat (berpindah lewat cahaya hijau) */
export function setUrukEnkidu(p: [number, number, number] | null) {
  _enk = p;
}
export function urukEnkidu() {
  return _enk;
}
/** baris percakapan untuk HUD ("" bila tidak ada yang diajak bicara) */
export function exploreTalk(x: number, z: number, time: number): string {
  const [f, s] = toLocal(x, z);
  const pick = (a: string[]) => a[Math.floor(time / 6) % a.length]!;
  const P2 = PALACE;
  // Raja, Siduri & penjaga istana ada di aula PUNCAK — hanya bicara bila pemain juga di atas
  const top = exploreFloor(x, z) > P2.floorY - 3;
  if (
    _enk &&
    Math.hypot(f - _enk[0], s - _enk[1]) < 4.5 &&
    Math.abs(exploreFloor(x, z) - _enk[2]) < 3
  )
    return pick(TALK.enkidu);
  if (top) {
    if (Math.hypot(f - P2.siduri.f, s - P2.siduri.s) < 3.5) return pick(TALK.siduri);
    if (Math.hypot(f - P2.throne.f, s - P2.throne.s) < 11 && inPalaceHall(f, s))
      return pick(TALK.king);
    for (const [gf, gs] of P2.guards) if (Math.hypot(f - gf, s - gs) < 3) return pick(TALK.guard);
  }
  if (onRiverBridge(x, z)) return pick(TALK.bridge);
  for (const sd of [-1, 1])
    if (Math.hypot(f - (WALL_R + 9), s - sd * 7.5) < 3.5) return pick(TALK.guard);
  for (const st of urukLayout().stalls)
    if (Math.hypot(f - st.f, s - st.s) < 3.8) return pick(TALK.vendor);
  for (const g of GARDENS)
    if (Math.abs(f - g.f) < 15 && Math.abs(s - g.s) < 15) return pick(TALK.garden);
  if (top && Math.abs(f) < ZIG.tiers[2]!.half && Math.abs(s) < ZIG.tiers[2]!.half)
    return pick(TALK.top);
  const r = Math.hypot(f, s);
  if (r > FIELD.r0 && r < FLAT_R && Math.floor(time / 9) % 3 === 0) return pick(TALK.farmer);
  return "";
}
// ---------------------------------------------------------------- REVISI v35: RENCANA IRIGASI TERSAMBUNG
/** Saluran irigasi ladang: parit keliling (RD) + saluran radial ke Sungai Eufrat. REVISI v35: dulu sebagian parit
 *  keliling terputus jalan/gerbang/pelabuhan menjadi ruas yang TIDAK punya saluran ke sungai, dan potongan saluran radial
 *  di balik jalan menggantung tanpa sumber air. Kini direncanakan & DIBUKTIKAN tersambung: tiap ruas parit keliling punya
 *  ≥1 saluran radial yang mengalir ke sungai (ditambah saluran pengumpan bila perlu), saluran yang dilintasi jalan
 *  disambung gorong-gorong batu, dan potongan yang tetap tak tersambung tidak digambar. */
export const IRR = { RD: FIELD.r0 - 2.6, RE: FLAT_R - 11, HW: 0.9, NR: 360, culvert: 14 };
export function irrigationBlocked(f: number, s2: number): boolean {
  const rr = Math.hypot(f, s2),
    th = Math.atan2(s2, f);
  if (Math.abs(th) < FRONT_SAND + 0.04) return true;
  if (f > 0 && Math.abs(s2) < 16) return true;
  for (const gt of GATES)
    if (!gt.main && Math.cos(th - gt.a) > 0 && Math.abs(rr * Math.sin(th - gt.a)) < gt.w + 5) return true;
  if (harborAt(f, s2, 3)) return true;
  const [x, z] = toWorld(f, s2);
  return bridgeCorridor(x, z) > 0.05;
}
export interface IrrPiece { r0: number; r1: number; riverStart: boolean; riverEnd: boolean }
export interface IrrRadial { a: number; pieces: IrrPiece[]; culverts: [number, number][]; sluices: number[] }
function scanRadial(a: number) {
  const c = Math.cos(a), sn = Math.sin(a);
  const pieces: IrrPiece[] = [];
  let r0: number | null = null, prevRiver = false, startRiver = false;
  for (let rr = IRR.RD; rr <= IRR.RE; rr += 1) {
    const f = c * rr, s2 = sn * rr;
    const [x, z] = toWorld(f, s2);
    const inRiver = riverDist(x, z) < RIVER_HALF_W + 7.5;
    const ok = !inRiver && !irrigationBlocked(f, s2);
    if (ok && r0 === null) { r0 = rr; startRiver = prevRiver; }
    if (!ok && r0 !== null) {
      if (rr - r0 > 1) pieces.push({ r0, r1: rr, riverStart: startRiver, riverEnd: inRiver });
      r0 = null;
    }
    prevRiver = inRiver;
  }
  if (r0 !== null && IRR.RE - r0 > 1) pieces.push({ r0, r1: IRR.RE, riverStart: startRiver, riverEnd: false });
  return pieces;
}
/** komponen potongan yang tersambung (lewat gorong-gorong ≤ IRR.culvert m) */
function radialComponents(pieces: IrrPiece[]) {
  const comp: number[][] = [];
  pieces.forEach((p, i) => {
    const prev = pieces[i - 1];
    if (prev && !prev.riverEnd && !p.riverStart && p.r0 - prev.r1 <= IRR.culvert) comp[comp.length - 1]!.push(i);
    else comp.push([i]);
  });
  return comp;
}
let _irr: { ring: [number, number][]; radials: IrrRadial[] } | null = null;
export function irrigationPlan() {
  if (_irr) return _irr;
  const { RD, NR } = IRR;
  // ruas parit keliling (indeks sel 0..NR-1, bisa melingkar)
  const open = Array.from({ length: NR }, (_, i) => {
    const am = ((i + 0.5) / NR) * TAU;
    return !irrigationBlocked(Math.cos(am) * RD, Math.sin(am) * RD);
  });
  const segs: [number, number][] = [];
  const first = open.indexOf(false);
  if (first < 0) segs.push([0, NR]);
  else
    for (let k = 1, i0 = -1; k <= NR; k++) {
      const i = (first + k) % NR;
      if (open[i] && i0 < 0) i0 = first + k;
      if ((!open[i] || k === NR) && i0 >= 0) {
        segs.push([i0, first + k + (open[i] ? 1 : 0)]);
        i0 = -1;
      }
    }
  const segOf = (a: number) => {
    const ci = Math.floor((((a / TAU) % 1) + 1) % 1 * NR);
    return segs.findIndex(([s0, s1]) => (ci >= s0 && ci < s1) || (ci + NR >= s0 && ci + NR < s1));
  };
  // saluran radial dasar (16, di garis pematang) + pengumpan bagi ruas tanpa saluran ke sungai
  const cand = Array.from({ length: 16 }, (_, k) => (k / 16) * TAU - PI + 0.6 / FIELD.r0);
  const info = (a: number) => {
    const pieces = scanRadial(a);
    const comps = radialComponents(pieces);
    const ringComp = comps.find((cp) => pieces[cp[0]!]!.r0 === RD) ?? null;
    const wet = (cp: number[]) => cp.some((i) => pieces[i]!.riverStart || pieces[i]!.riverEnd);
    return { a, pieces, comps, ringComp, wet, seg: segOf(a) };
  };
  const rad = cand.map(info);
  const segWet = segs.map((_, si) => rad.some((r) => r.seg === si && r.ringComp && r.wet(r.ringComp)));
  segs.forEach(([s0, s1], si) => {
    if (segWet[si]) return;
    // cari sudut pengumpan di dalam ruas (dari tengah ke tepi) yang mengalir langsung ke sungai
    const n = s1 - s0, mid = (s0 + s1) / 2;
    for (let d = 0; d < n / 2 - 1; d += 1)
      for (const sd of [1, -1]) {
        const a = ((mid + sd * d) / NR) * TAU;
        const r = info(a);
        if (r.seg === si && r.ringComp && r.wet(r.ringComp)) {
          rad.push(r);
          segWet[si] = true;
          return;
        }
      }
  });
  const radials: IrrRadial[] = [];
  for (const r of rad) {
    const keep: number[] = [];
    for (const cp of r.comps) {
      const ringAttached = cp === r.ringComp && r.seg >= 0 && segWet[r.seg]!;
      if (r.wet(cp) || ringAttached) keep.push(...cp);
    }
    const pieces = keep.map((i) => r.pieces[i]!);
    const culverts: [number, number][] = [];
    for (let i = 1; i < pieces.length; i++) {
      const p = pieces[i - 1]!, q = pieces[i]!;
      if (!p.riverEnd && !q.riverStart && q.r0 - p.r1 <= IRR.culvert) culverts.push([p.r1, q.r0]);
    }
    const sluices = pieces.filter((p) => p.riverEnd).map((p) => p.r1);
    if (pieces.length) radials.push({ a: r.a, pieces, culverts, sluices });
  }
  const ring = segs.filter((_, si) => segWet[si]).map(([s0, s1]) => [(s0 / NR) * TAU, (s1 / NR) * TAU] as [number, number]);
  _irr = { ring, radials };
  return _irr;
}