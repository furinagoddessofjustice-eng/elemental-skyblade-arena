// REVISI v32 — JALAN-JALAN PENGHUNI URUK: tiap hero penghuni punya RUMAH, TEMPAT KERJA & tempat santai (pasar, taman
//  dermaga, atau keluar gerbang ke padang pasir / tepi Efrat). Rute dicari SEKALI dengan A* di peta pijakan 3 m
//  (jalan & gang lebih murah → mereka berjalan di jalan, bukan menembus halaman), lalu dirapikan (string-pull).
//  Posisi = fungsi murni dari jam kota → logika (ngobrol/pacaran) & tampilan selalu sepakat, tanpa state tambahan.
import { BLOCK, CY, WALL_R, exploreFloor, inStreet, toWorld } from "./urukWorld";
import { HOUR_SEC } from "./urukSchedule";

export type Pt = [number, number];
export interface ResidentPlan {
  id: string;
  /** pintu rumah (lokal kota) — malam hari masuk rumah */
  home: Pt | null;
  /** tempat kerja */
  work: Pt;
  /** tempat santai siang (bisa di luar tembok) */
  out: Pt | null;
  /** jam berangkat dasar (dibuat bervariasi per penghuni) */
  shift: number;
}
export interface ResidentPose {
  f: number;
  s: number;
  /** arah jalan (yaw dunia lokal: atan2 ds, df) bila berjalan */
  dirF: number;
  dirS: number;
  moving: boolean;
  /** di dalam rumah (malam) → tidak tampil */
  inside: boolean;
  /** 0 rumah · 1 berangkat kerja · 2 bekerja · 3 jalan-jalan · 4 santai · 5 pulang */
  phase: number;
}

/** kecepatan jalan dalam meter per JAM KOTA — REVISI v37: hari kota lebih panjang (1 jam kota = 120 dtk nyata),
 *  kecepatan tetap ±1.5 m/dtk nyata */
export const RES_WALK = 1.5 * HOUR_SEC;
const CELL = 3,
  EXT = WALL_R + 48,
  NG = Math.ceil((EXT * 2) / CELL) + 1;

let grid: Uint8Array | null = null; // 0 tak bisa · 1 bisa · 2 jalan
let gy: Float32Array | null = null;
function buildGrid() {
  grid = new Uint8Array(NG * NG);
  gy = new Float32Array(NG * NG);
  for (let i = 0; i < NG; i++)
    for (let j = 0; j < NG; j++) {
      const f = -EXT + i * CELL,
        s = -EXT + j * CELL;
      if (f * f + s * s > EXT * EXT) continue;
      const [x, z] = toWorld(f, s);
      const y = exploreFloor(x, z);
      // hanya permukaan "tanah" kota (jalan, gang, jembatan, alun-alun) — bukan atap rumah / teras istana
      if (!(y < BLOCK) || y > CY + 2.2 || y < CY - 1.8) continue;
      const k = i * NG + j;
      gy[k] = y;
      grid[k] = inStreet(f, s, 0) ? 2 : 1;
    }
}
const cellOf = (p: Pt) => {
  const i = Math.round((p[0] + EXT) / CELL),
    j = Math.round((p[1] + EXT) / CELL);
  return [Math.max(0, Math.min(NG - 1, i)), Math.max(0, Math.min(NG - 1, j))] as const;
};
/** sel pijak terdekat (spiral) */
function nearestOpen(p: Pt): number {
  const [ci, cj] = cellOf(p);
  for (let r = 0; r < 6; r++)
    for (let di = -r; di <= r; di++)
      for (let dj = -r; dj <= r; dj++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        const i = ci + di,
          j = cj + dj;
        if (i < 0 || j < 0 || i >= NG || j >= NG) continue;
        if (grid![i * NG + j]) return i * NG + j;
      }
  return -1;
}
const passable = (a: number, b: number) => !!grid![b] && Math.abs(gy![a]! - gy![b]!) < 0.9;

/** A* 8-arah di peta pijakan; jalan/gang ×0.55 lebih murah */
function astar(a: number, b: number): number[] | null {
  if (a < 0 || b < 0) return null;
  const N = NG * NG;
  const gS = new Float32Array(N).fill(Infinity),
    from = new Int32Array(N).fill(-1),
    closed = new Uint8Array(N);
  const heap: number[] = [],
    fS: number[] = [];
  const bi = Math.floor(b / NG),
    bj = b % NG;
  const h = (k: number) => Math.hypot(Math.floor(k / NG) - bi, (k % NG) - bj) * 0.55;
  const push = (k: number, v: number) => {
    heap.push(k);
    fS.push(v);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (fS[p]! <= fS[i]!) break;
      [heap[p], heap[i]] = [heap[i]!, heap[p]!];
      [fS[p], fS[i]] = [fS[i]!, fS[p]!];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0]!;
    const lk = heap.pop()!,
      lv = fS.pop()!;
    if (heap.length) {
      heap[0] = lk;
      fS[0] = lv;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1,
          r = l + 1;
        let m = i;
        if (l < heap.length && fS[l]! < fS[m]!) m = l;
        if (r < heap.length && fS[r]! < fS[m]!) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i]!, heap[m]!];
        [fS[m], fS[i]] = [fS[i]!, fS[m]!];
        i = m;
      }
    }
    return top;
  };
  gS[a] = 0;
  push(a, h(a));
  let iter = 0;
  while (heap.length && iter++ < 60000) {
    const k = pop();
    if (closed[k]) continue;
    if (k === b) break;
    closed[k] = 1;
    const ki = Math.floor(k / NG),
      kj = k % NG;
    for (let di = -1; di <= 1; di++)
      for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const i = ki + di,
          j = kj + dj;
        if (i < 0 || j < 0 || i >= NG || j >= NG) continue;
        const n = i * NG + j;
        if (closed[n] || !passable(k, n)) continue;
        // diagonal tak boleh memotong sudut yang tertutup
        if (di && dj && (!grid![ki * NG + j] || !grid![i * NG + kj])) continue;
        const c = (di && dj ? 1.414 : 1) * (grid![n] === 2 ? 0.55 : 1);
        const v = gS[k]! + c;
        if (v < gS[n]!) {
          gS[n] = v;
          from[n] = k;
          push(n, v + h(n));
        }
      }
  }
  if (from[b]! < 0 && a !== b) return null;
  const out: number[] = [];
  for (let k = b; k !== -1; k = from[k]!) {
    out.push(k);
    if (k === a) break;
  }
  return out.reverse();
}
const ptOf = (k: number): Pt => [-EXT + Math.floor(k / NG) * CELL, -EXT + (k % NG) * CELL];
/** garis lurus antara dua sel tetap di sel pijak (dan di jalan bila titik awal di jalan) */
function clear(a: number, b: number) {
  const [af, as] = ptOf(a),
    [bf, bs] = ptOf(b);
  const n = Math.ceil(Math.hypot(bf - af, bs - as) / (CELL * 0.5));
  let prev = a;
  for (let q = 1; q <= n; q++) {
    const [i, j] = cellOf([af + ((bf - af) * q) / n, as + ((bs - as) * q) / n]);
    const k = i * NG + j;
    if (!grid![k] || !passable(prev, k)) return false;
    if (grid![k] === 1 && grid![a] === 2 && grid![b] === 2) return false; // jangan potong halaman di antara jalan
    prev = k;
  }
  // lantai SEBENARNYA (bukan hanya titik tengah sel) tiap 0.8 m, dengan jarak bebas ±0.45 m ke samping →
  //  garis lurus tak menembus kios, obelisk, pos jaga atau tiang kecil
  const L = Math.hypot(bf - af, bs - as),
    m = Math.max(1, Math.ceil(L / 0.8)),
    nf = -(bs - as) / (L || 1),
    ns = (bf - af) / (L || 1);
  for (let q = 0; q <= m; q++) {
    const f = af + ((bf - af) * q) / m,
      s = as + ((bs - as) * q) / m;
    for (const e of [0, -0.45, 0.45]) {
      const [x, z] = toWorld(f + nf * e, s + ns * e);
      const y = exploreFloor(x, z);
      if (!(y < BLOCK) || y > CY + 2.4) return false;
    }
  }
  return true;
}
function simplify(cells: number[]): Pt[] {
  if (cells.length < 3) return cells.map(ptOf);
  const out: Pt[] = [ptOf(cells[0]!)];
  let i = 0;
  while (i < cells.length - 1) {
    let j = Math.min(cells.length - 1, i + 24);
    while (j > i + 1 && !clear(cells[i]!, cells[j]!)) j--;
    out.push(ptOf(cells[j]!));
    i = j;
  }
  return out;
}

export interface Route {
  pts: Pt[];
  cum: number[];
  len: number;
}
const cache = new Map<string, Route | null>();
/** rute berjalan a → b (lokal kota), null bila tak tersambung */
export function routeBetween(a: Pt, b: Pt): Route | null {
  const key = `${a[0].toFixed(1)},${a[1].toFixed(1)}>${b[0].toFixed(1)},${b[1].toFixed(1)}`;
  if (cache.has(key)) return cache.get(key)!;
  if (!grid) buildGrid();
  const cells = astar(nearestOpen(a), nearestOpen(b));
  let r: Route | null = null;
  if (cells) {
    const mid = simplify(cells);
    const pts: Pt[] = [a, ...mid, b].filter(
      (q, i, arr) => i === 0 || Math.hypot(q[0] - arr[i - 1]![0], q[1] - arr[i - 1]![1]) > 0.3,
    );
    const cum = [0];
    for (let k = 1; k < pts.length; k++)
      cum.push(cum[k - 1]! + Math.hypot(pts[k]![0] - pts[k - 1]![0], pts[k]![1] - pts[k - 1]![1]));
    r = { pts, cum, len: cum[cum.length - 1]! };
  }
  cache.set(key, r);
  return r;
}
function along(R: Route, d: number, o: ResidentPose) {
  d = Math.max(0, Math.min(R.len, d));
  let k = 1;
  while (k < R.pts.length - 1 && R.cum[k]! < d) k++;
  const a = R.pts[k - 1]!,
    b = R.pts[k]!,
    seg = Math.max(1e-6, R.cum[k]! - R.cum[k - 1]!),
    u = (d - R.cum[k - 1]!) / seg;
  o.f = a[0] + (b[0] - a[0]) * u;
  o.s = a[1] + (b[1] - a[1]) * u;
  o.dirF = (b[0] - a[0]) / seg;
  o.dirS = (b[1] - a[1]) / seg;
}

interface Leg {
  from: Pt;
  to: Pt;
  dep: number;
  phase: number;
  stay: number;
}
function legsOf(p: ResidentPlan): Leg[] {
  const L: Leg[] = [];
  const sh = p.shift;
  if (p.home) L.push({ from: p.home, to: p.work, dep: 6 + sh, phase: 1, stay: 2 });
  if (p.out) {
    L.push({ from: p.work, to: p.out, dep: 11.5 + sh, phase: 3, stay: 4 });
    L.push({ from: p.out, to: p.work, dep: 14.5 + sh, phase: 1, stay: 2 });
  }
  if (p.home) L.push({ from: p.work, to: p.home, dep: 18.5 + sh, phase: 5, stay: 0 });
  return L;
}
/** rute tiap kaki perjalanan disimpan per rencana → tanpa alokasi per frame */
const legCache = new WeakMap<ResidentPlan, (Leg & { R: Route | null })[]>();
/** posisi penghuni pada jam kota `hour` (0..24). Tanpa rute yang tersambung → tetap di tempat kerja. */
export function residentPose(p: ResidentPlan, hour: number, o: ResidentPose = blankPose()): ResidentPose {
  o.moving = false;
  o.inside = false;
  o.dirF = o.dirS = 0;
  let legs = legCache.get(p);
  if (!legs) {
    legs = legsOf(p).map((lg) => ({ ...lg, R: routeBetween(lg.from, lg.to) }));
    legCache.set(p, legs);
  }
  // titik awal hari: rumah (atau tempat kerja bila tak punya rumah)
  let at: Pt = p.home ?? p.work,
    phase = p.home ? 0 : 2,
    t = 0;
  if (hour < 0) {
    o.f = p.work[0];
    o.s = p.work[1];
    o.phase = 2;
    return o;
  }
  for (const lg of legs) {
    const R = lg.R;
    if (!R) continue;
    const dep = Math.max(lg.dep, t),
      arr = dep + R.len / RES_WALK;
    if (hour < dep) break;
    if (hour < arr) {
      along(R, (hour - dep) * RES_WALK, o);
      o.moving = true;
      o.phase = lg.phase;
      return o;
    }
    at = lg.to;
    phase = lg.stay;
    t = arr;
  }
  o.f = at[0];
  o.s = at[1];
  o.phase = phase;
  o.inside = phase === 0 && !!p.home && at === p.home;
  // REVISI v37: penghuni tanpa rumah terdaftar tetap PULANG di luar jam kerja (tidak berdiri di tempat kerja semalaman)
  if (!p.home && (hour < 6 + p.shift || hour >= 18.5 + p.shift)) {
    o.inside = true;
    o.phase = 0;
  }
  return o;
}
export const blankPose = (): ResidentPose => ({ f: 0, s: 0, dirF: 0, dirS: 0, moving: false, inside: false, phase: 2 });
/** uji/diagnostik: kosongkan cache rute */
export function resetRoutes() {
  cache.clear();
  grid = null;
  gy = null;
}