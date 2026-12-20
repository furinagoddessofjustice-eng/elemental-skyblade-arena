// FILE: src/game/enkiduUltPath.ts  (FILE BARU — buat file ini, lalu tempel seluruh isi ini)
// ULTIMATE ENKIDU "ENUMA ELISH" — JALUR RANTAI RAKSASA (dibaca engine.ts DAN enkiduFx.ts, rumusnya SATU sumber).
//
// Kenapa versi lama belok-belok / ujungnya bengkok:
//  1) Jalur lama = kolom naik → busur KAIT kecil (jari-jari 6 m, ±130°) → kurva tukik. Mata rantai raksasa ±2 m per mata,
//     jadi kait 6 m itu terlihat seperti PATAHAN tajam di dekat kepala → "ujung bengkok / mleyot".
//  2) Badan rantai digambar dari titik jejak yang di-SAMPLING ULANG tiap frame dengan langkah yang berubah (1 → 2 → 3)
//     lalu dihaluskan Chaikin → bentuk lengkung bergeser sedikit tiap frame & mata rantai "merayap" → kelihatan goyang kanan-kiri.
//  3) Orientasi mata rantai & ujung tombak memakai setFromUnitVectors (sumbu putar bebas) → saat arah lewat titik tertentu
//     putaran (roll) melompat; ditambah kamera diguncang acak selama tukikan.
//
// Versi baru: SATU jalur analitik yang mulus & DATAR di satu bidang vertikal (portal → pemain):
//   kolom lurus vertikal dari portal setinggi H  →  kurva Bezier kubik yang tangennya MASIH KE ATAS di puncak,
//   lalu melengkung halus ke bawah dan menghantam pemain dari atas. Semua titik diukur dengan PANJANG BUSUR (s),
//   jadi mata rantai ditaruh di posisi s yang tetap (tidak merayap) dan kepala = ujung jalur yang persis.

/** jumlah sampel tabel panjang busur Bezier */
export const ENK_LUT_N = 64;

function bez(c: readonly number[], u: number, o: number[]) {
  const v = 1 - u,
    a = v * v * v,
    b = 3 * v * v * u,
    d = 3 * v * u * u,
    f = u * u * u;
  o[0] = a * c[0]! + b * c[3]! + d * c[6]! + f * c[9]!;
  o[1] = a * c[1]! + b * c[4]! + d * c[7]! + f * c[10]!;
  o[2] = a * c[2]! + b * c[5]! + d * c[8]! + f * c[11]!;
}
function bezD(c: readonly number[], u: number, o: number[]) {
  const v = 1 - u,
    a = 3 * v * v,
    b = 6 * v * u,
    d = 3 * u * u;
  o[0] = a * (c[3]! - c[0]!) + b * (c[6]! - c[3]!) + d * (c[9]! - c[6]!);
  o[1] = a * (c[4]! - c[1]!) + b * (c[7]! - c[4]!) + d * (c[10]! - c[7]!);
  o[2] = a * (c[5]! - c[2]!) + b * (c[8]! - c[5]!) + d * (c[11]! - c[8]!);
}

/**
 * Bangun kurva tukikan (12 angka: P0,P1,P2,P3). P0 = puncak kolom (ox,H,oz), P1 TEPAT di atas P0 (tangen tetap ke atas →
 * sambungan kolom ↔ lengkung mulus tanpa patahan), P2 di atas-depan sasaran (rantai turun menghantam dari atas), P3 = sasaran.
 * Keempat titik berada di SATU bidang vertikal → kepala rantai TIDAK PERNAH bergeser ke kanan/kiri.
 * Mengembalikan juga arah horizontal bidang (ax,az).
 */
export function enkUltCurve(
  ox: number,
  oz: number,
  H: number,
  tx: number,
  ty: number,
  tz: number,
  air: boolean,
  fx: number,
  fz: number,
) {
  let hx = tx - ox,
    hz = tz - oz,
    D = Math.hypot(hx, hz);
  if (D < 0.5) {
    const fl = Math.hypot(fx, fz) || 1;
    hx = fx / fl;
    hz = fz / fl;
    D = 0.5;
  } else {
    hx /= D;
    hz /= D;
  }
  // Kurva dipilih OTOMATIS: dari banyak kandidat titik kendali, ambil yang JARI-JARI LENGKUNG TERKECILNYA paling besar
  // (paling bulat, tanpa tikungan tajam), satu arah lengkung (tanpa bentuk-S), tidak menembus tanah, dan — untuk sasaran
  // di tanah — benar-benar MENUKIK dari atas di akhir. Semua dihitung 2D di bidang vertikal (h = jarak datar, y = tinggi).
  const ty0 = ty;
  let best = -1e9,
    bK1 = 10,
    bLift = 14,
    bBack = 0;
  const K1 = [6, 9, 12, 15, 18, 21, 24],
    LIFT = air ? [-12, -8, -4, 0, 4, 8, 12] : [6, 10, 14, 18, 22, 26, 30],
    BACK = [-16, -12, -8, -5, -2, 0, 3, 6, 9, 12];
  for (const k1 of K1)
    for (const lift of LIFT)
      for (const back of BACK) {
        const p1h = 0,
          p1y = H + k1,
          p2h = D - back,
          p2y = ty0 + lift;
        let minR = 1e9,
          top = H,
          low = 1e9,
          sgn = 0,
          bad = false;
        for (let i = 1; i < 48; i++) {
          const u = i / 48,
            v = 1 - u;
          // turunan pertama & kedua (h,y)
          const dh = 3 * v * v * p1h + 6 * v * u * (p2h - p1h) + 3 * u * u * (D - p2h),
            dy = 3 * v * v * (p1y - H) + 6 * v * u * (p2y - p1y) + 3 * u * u * (ty0 - p2y),
            ddh = 6 * v * (p2h - 2 * p1h) + 6 * u * (D - 2 * p2h + p1h),
            ddy = 6 * v * (p2y - 2 * p1y + H) + 6 * u * (ty0 - 2 * p2y + p1y);
          const cr = dh * ddy - dy * ddh,
            sp = Math.hypot(dh, dy);
          if (sp < 1e-4) {
            bad = true;
            break;
          }
          const R = (sp * sp * sp) / Math.max(1e-6, Math.abs(cr));
          if (R < minR) minR = R;
          if (Math.abs(cr) > 1e-3 * sp * sp) {
            const sg = Math.sign(cr);
            if (sgn === 0) sgn = sg;
            else if (sg !== sgn) {
              bad = true; // bentuk-S → ditolak
              break;
            }
          }
          const y = v * v * v * H + 3 * v * v * u * p1y + 3 * v * u * u * p2y + u * u * u * ty0;
          if (y > top) top = y;
          if (y < low) low = y;
        }
        if (bad) continue;
        if (!air && low < ty0 - 0.05) continue;
        // arah akhir: sasaran di tanah harus dihantam DARI ATAS
        const eh = D - p2h,
          ey = ty0 - p2y,
          el = Math.hypot(eh, ey) || 1;
        if (!air && ey / el > -0.55) continue;
        const score = Math.min(minR, 40) - 0.12 * Math.max(0, top - H - 12) - 0.02 * top;
        if (score > best) {
          best = score;
          bK1 = k1;
          bLift = lift;
          bBack = back;
        }
      }
  const c: number[] = [
    ox,
    H,
    oz,
    ox,
    H + bK1,
    oz,
    tx - hx * bBack,
    ty0 + bLift,
    tz - hz * bBack,
    tx,
    ty,
    tz,
  ];
  return { c, ax: hx, az: hz };
}

/** tabel panjang busur kumulatif kurva (ENK_LUT_N + 1 angka; elemen terakhir = panjang total) */
export function enkUltLut(c: readonly number[]) {
  const lut: number[] = [0],
    a = [0, 0, 0],
    b = [0, 0, 0];
  bez(c, 0, a);
  let acc = 0;
  for (let i = 1; i <= ENK_LUT_N; i++) {
    bez(c, i / ENK_LUT_N, b);
    acc += Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!);
    lut.push(acc);
    a[0] = b[0]!;
    a[1] = b[1]!;
    a[2] = b[2]!;
  }
  return lut;
}

/** panjang busur s (0..panjang) → parameter Bezier u (0..1) */
function uAt(lut: readonly number[], s: number) {
  const L = lut[ENK_LUT_N]!;
  if (s <= 0) return 0;
  if (s >= L) return 1;
  let lo = 0,
    hi = ENK_LUT_N;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (lut[m]! < s) lo = m;
    else hi = m;
  }
  const s0 = lut[lo]!,
    s1 = lut[hi]!;
  return (lo + (s1 > s0 ? (s - s0) / (s1 - s0) : 0)) / ENK_LUT_N;
}

const _d = [0, 0, 0];
/**
 * Titik P & arah satuan D pada panjang busur s di sepanjang SELURUH jalur:
 *  s ∈ [0, H]      → kolom vertikal dari portal (ox,0,oz)
 *  s ∈ [H, H + L]  → kurva tukikan (bila sudah dikunci)
 */
export function enkUltAt(
  ox: number,
  oz: number,
  H: number,
  c: readonly number[] | null | undefined,
  lut: readonly number[] | null | undefined,
  s: number,
  P: number[],
  D: number[],
) {
  if (!c || !lut || c.length < 12 || s <= H) {
    P[0] = ox;
    P[1] = Math.max(0, Math.min(H, s));
    P[2] = oz;
    D[0] = 0;
    D[1] = 1;
    D[2] = 0;
    return;
  }
  const u = uAt(lut, s - H);
  bez(c, u, P);
  bezD(c, Math.max(0.0005, Math.min(0.9995, u)), _d);
  const l = Math.hypot(_d[0]!, _d[1]!, _d[2]!) || 1;
  D[0] = _d[0]! / l;
  D[1] = _d[1]! / l;
  D[2] = _d[2]! / l;
}

/** panjang total jalur (kolom + kurva) */
export function enkUltLen(H: number, lut: readonly number[] | null | undefined) {
  return H + (lut ? (lut[ENK_LUT_N] ?? 0) : 0);
}
// ======================= REVISI v5 RANTAI PENGIRING (satu sumber untuk engine.ts & enkiduFx.ts) =======================
// Tiap rantai pengiring keluar dari PORTAL TANAH-nya sendiri di dekat Enkidu, berpilin mengikuti JALUR RANTAI RAKSASA
// (naik bersama Enkidu → melengkung → menukik ke pemain) sedikit di belakang kepala rantai — SELALU satu rantai utuh,
// tidak pernah putus / muncul tiba-tiba. Setelah rantai raksasa menghantam, ujung tiap rantai pengiring berulang kali
// DITARIK NAIK (`pull` m) lalu MENGHUJAM lagi ke titik acak di sekitar titik hantam sampai rantai raksasa habis.

export type EnkEscCfg = {
  period: number;
  /** fraksi siklus: tarik naik (0..up) → hujam (up..up+dn) → menancap */
  up: number;
  dn: number;
  pull: number;
  spread: number;
};

/** acak deterministik (sama di engine & visual) */
function h01(a: number, b: number) {
  const x = Math.sin(a * 12.9898 + b * 78.233 + 0.517) * 43758.5453;
  return x - Math.floor(x);
}
/** titik hantam ke-n rantai pengiring i (offset horizontal dari titik hantam rantai raksasa) */
export function enkEscOff(i: number, n: number, spread: number, O: number[]) {
  const a = h01(i + 1, n + 3) * Math.PI * 2,
    r = (0.35 + 0.65 * Math.sqrt(h01(n + 7, i + 11))) * spread;
  O[0] = Math.cos(a) * r;
  O[1] = Math.sin(a) * r;
}
const _o1 = [0, 0],
  _o2 = [0, 0];
/** waktu siklus rantai i (af = detik sejak rantai raksasa menghantam, dibatasi `win`) */
function escCt(i: number, NE: number, af: number, E: EnkEscCfg, win: number) {
  return Math.min(af, win) - 0.15 - (i * E.period) / NE;
}
/** keadaan rantai pengiring i: O[0],O[1] = offset titik hantam saat ini, O[2] = tarikan naik ujung (m, ke belakang jalur) */
export function enkEscState(i: number, NE: number, af: number, E: EnkEscCfg, win: number, O: number[]) {
  O[2] = 0;
  if (af < 0) {
    enkEscOff(i, -1, E.spread, O);
    return;
  }
  const ct = escCt(i, NE, af, E, win);
  if (ct < 0) {
    enkEscOff(i, -1, E.spread, O);
    return;
  }
  const n = Math.floor(ct / E.period),
    f = ct / E.period - n,
    s2 = (x: number) => {
      const c = Math.max(0, Math.min(1, x));
      return c * c * (3 - 2 * c);
    };
  enkEscOff(i, n - 1, E.spread, _o1);
  enkEscOff(i, n, E.spread, _o2);
  if (f < E.up) {
    const k = s2(f / E.up);
    O[0] = _o1[0]! + (_o2[0]! - _o1[0]!) * k;
    O[1] = _o1[1]! + (_o2[1]! - _o1[1]!) * k;
    O[2] = E.pull * k;
  } else if (f < E.up + E.dn) {
    O[0] = _o2[0]!;
    O[1] = _o2[1]!;
    O[2] = E.pull * (1 - s2((f - E.up) / E.dn));
  } else {
    const o = f < E.up ? _o1 : _o2;
    O[0] = o[0]!;
    O[1] = o[1]!;
  }
}
/** nomor hantaman rantai i yang terjadi di antara af0 → af1 (−1 bila tidak ada) */
export function enkEscImpact(i: number, NE: number, af0: number, af1: number, E: EnkEscCfg, win: number) {
  if (af1 < 0 || af0 >= win) return -1;
  const c0 = escCt(i, NE, af0, E, win),
    c1 = escCt(i, NE, af1, E, win),
    n = Math.floor(c1 / E.period),
    at = (n + E.up + E.dn) * E.period;
  return n >= 0 && c0 < at && c1 >= at ? n : -1;
}