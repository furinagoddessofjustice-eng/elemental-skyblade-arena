// Source path: src/game/scene/urukPalace.ts

// REVISI URUK HD v6 — REKONSTRUKSI TOTAL KOMPLEKS ISTANA RAJA GILGAMESH (mengikuti gambar referensi ke-2):
//  - ISTANA-ZIGGURAT diperbesar & ditinggikan dari FONDASI sampai PAVILIUN: fondasi sandstone berlis bertingkat,
//    dinding bata terakota/burnt sienna bertekstur HD, penopang (buttress) berkepala batu, PANEL GLASIR LAZUARDI vertikal
//    berbingkai emas dengan lambang kerajaan, jendela menyala di ceruk, FRIEZE RELIEF singa & banteng di kaki istana,
//    lis horizontal berlapis (sandstone – lazuardi – emas), pagar balkon bergerigi di tiap teras, tanaman gantung,
//    pilar batu kapur monumental berkepala emas mengapit tangga agung, PINTU KERAJAAN perunggu berbingkai batu kapur &
//    emas di sisi kiri, kanan & belakang (menghadap jembatan parit), 4 paviliun lazuardi di sudut teras bawah.
//  - TANGGA AGUNG & 3 pasang TANGGA SAMPING: pijakan paving sandstone, bibir batu kapur, pagar bata berpita lazuardi &
//    bertutup emas; tiap teras tersambung → koridor & balkon bisa dijelajahi.
//  - AULA SINGGASANA (44 × 44 m): cangkang luar (dinding, menara sudut, serambi, tiang depan, atap & mahkota emas) +
//    INTERIOR (dibangun hanya saat Jelajah Uruk): lantai batu berpola geometris, undakan rendah, karpet kerajaan, 10 tiang
//    lazuardi, frieze relief, permadani, anglo dupa, taman dalam, patung singa & guci kerajaan, pintu samping ke balkon.
//  - KUIL AGUNG ANU (dulu kuil putih polos): ziggurat suci 3 teras bata terakota + sandstone + lazuardi + emas, tangga
//    monumental menghadap istana, kuil puncak bertanduk emas, pelataran & jalan batu penghubung ke istana.
//  - TAMAN GANTUNG di-reskin dengan material HD yang sama.
// Semua permukaan bangunan memakai material PBR (urukPBR.ts): map + normal map + roughness map.
import * as THREE from "three";
import { cone, cyl, sph, type V3 } from "./builders";
import { addFire, merge, palm, put, rng } from "./oasisKit";
import * as W from "../urukWorld";
import { PBRKit, type PK } from "./urukPBR";
import { mosaicTexture, softTexture, tapestryTexture } from "./urukTextures";
import type { SwayPalms } from "./urukDetail";

const PI = Math.PI,
  TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const { CY, CITY_ROT, toWorld } = W;
const P = (f: number, s: number, y: number): V3 => {
  const [x, z] = toWorld(f, s);
  return [x, y, z];
};
const ROT: V3 = [0, CITY_ROT, 0];
const yawL = (th: number) => CITY_ROT - th;
const lam = () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

export type WinFn = (
  f: number,
  s: number,
  y: number,
  w: number,
  h: number,
  nf: number,
  ns: number,
) => void;

/** Geser (shear) geometri sepanjang Y: y += k × (x atau z). Ujung balok tetap tegak; normal dihitung ulang. */
function shearY(g: THREE.BufferGeometry, axis: "x" | "z", k: number) {
  const p = g.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++)
    p.setY(i, p.getY(i) + k * (axis === "x" ? p.getX(i) : p.getZ(i)));
  p.needsUpdate = true;
  g.computeVertexNormals();
}

/** penulis geometri bangunan (koordinat kota f, s, y) */
class Bld {
  K: PBRKit;
  constructor(detail: number) {
    this.K = new PBRKit(detail);
  }
  /** kotak sejajar sumbu kota: lebar ws (arah s), tinggi h, dalam df (arah f), alas di y0 */
  box(k: PK, f: number, s: number, y0: number, ws: number, h: number, df: number, tint = 0xffffff) {
    if (ws <= 0 || h <= 0 || df <= 0) return;
    this.K.add(k, new THREE.BoxGeometry(ws, h, df), tint, P(f, s, y0 + h / 2), ROT);
  }
  /** kotak di muka berarah (nf, ns): u = sepanjang muka, d = jarak keluar dari pusat (cf, cs), w lebar, t tebal */
  face(
    k: PK,
    cf: number,
    cs: number,
    nf: number,
    ns: number,
    u: number,
    d: number,
    y0: number,
    w: number,
    h: number,
    t: number,
    tint = 0xffffff,
  ) {
    const tf = -ns,
      ts = nf;
    const f = cf + nf * d + tf * u,
      s = cs + ns * d + ts * u;
    if (nf !== 0) this.box(k, f, s, y0, w, h, t, tint);
    else this.box(k, f, s, y0, t, h, w, tint);
  }
  geo(
    k: PK,
    g: THREE.BufferGeometry,
    tint: number,
    f: number,
    s: number,
    y: number,
    rot: V3 = ROT,
    sc: V3 | number = 1,
    keepUV = false,
  ) {
    this.K.add(k, g, tint, P(f, s, y), rot, sc, keepUV);
  }
  /** panel relief (singa/banteng) menghadap keluar muka (nf, ns) */
  relief(
    k: "relief" | "reliefB",
    cf: number,
    cs: number,
    nf: number,
    ns: number,
    u: number,
    d: number,
    y0: number,
    w: number,
    h: number,
    flip: boolean,
  ) {
    const g = new THREE.PlaneGeometry(w, h);
    if (flip) {
      const uv = g.getAttribute("uv") as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    }
    const tf = -ns,
      ts = nf;
    this.geo(
      k,
      g,
      0xffffff,
      cf + nf * d + tf * u,
      cs + ns * d + ts * u,
      y0 + h / 2,
      [0, CITY_ROT + Math.atan2(ns, nf), 0],
      1,
      true,
    );
  }
  /** lereng (badan tangga / pagar miring) sepanjang f */
  slopeF(
    k: PK,
    fa: number,
    fb: number,
    sc: number,
    ya: number,
    yb: number,
    w: number,
    t: number,
    tint = 0xffffff,
  ) {
    // Balok miring DIGESER (shear), bukan diputar: ujung atas & bawah tegak lurus tepat di fa / fb
    //  (dulu diputar → sudut ujung menonjol ±0.9 m melewati puncak tangga = lempeng gelap mengambang).
    const len = Math.abs(fb - fa),
      tanA = (yb - ya) / (fa - fb),
      g = new THREE.BoxGeometry(w, t * Math.hypot(1, tanA), len + 0.02);
    shearY(g, "z", -tanA);
    this.K.add(k, g, tint, P((fa + fb) / 2, sc, (ya + yb) / 2), ROT);
  }
  /** lereng sepanjang s (tangga samping): naik dari |s| = sa ke |s| = sb di sisi sd */
  slopeS(
    k: PK,
    fc: number,
    sd: number,
    sa: number,
    sb: number,
    ya: number,
    yb: number,
    w: number,
    t: number,
    tint = 0xffffff,
  ) {
    const len = Math.abs(sa - sb),
      tanA = (sd * (yb - ya)) / (sa - sb),
      g = new THREE.BoxGeometry(len + 0.02, t * Math.hypot(1, tanA), w);
    shearY(g, "x", tanA);
    this.K.add(k, g, tint, P(fc, (sd * (sa + sb)) / 2, (ya + yb) / 2), ROT);
  }
  /** pilar batu kapur bergalur berkepala emas, alas perunggu */
  column(f: number, s: number, y0: number, h: number, rad: number, shaft: PK = "lime") {
    const g = new THREE.CylinderGeometry(rad, rad * 1.06, h - 2.4, 24, 1, true);
    const p = g.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        a = Math.atan2(z, x),
        k = 1 - 0.07 * Math.pow(Math.abs(Math.sin(10 * a)), 0.7);
      p.setXYZ(i, x * k, p.getY(i), z * k);
    }
    g.deleteAttribute("normal");
    this.box("sand", f, s, y0, rad * 3.4, 0.45, rad * 3.4);
    this.geo("bronze", cyl(rad * 1.45, rad * 1.6, 0.4, 24), 0xffffff, f, s, y0 + 0.65);
    this.geo("gold", new THREE.TorusGeometry(rad * 1.2, 0.1, 6, 28), 0xffffff, f, s, y0 + 0.88, [
      PI / 2,
      0,
      0,
    ]);
    this.geo(shaft, g, 0xffffff, f, s, y0 + 0.85 + (h - 2.4) / 2);
    const yc = y0 + 0.85 + h - 2.4;
    for (const y of [y0 + 0.85 + (h - 2.4) * 0.33, y0 + 0.85 + (h - 2.4) * 0.66])
      this.geo("gold", new THREE.TorusGeometry(rad * 1.0, 0.07, 6, 28), 0xffffff, f, s, y, [
        PI / 2,
        0,
        0,
      ]);
    this.geo("gold", cyl(rad * 1.75, rad * 1.02, 0.9, 24), 0xffffff, f, s, yc + 0.45);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU,
        [x, y, z] = P(f, s, yc + 0.5);
      this.K.add(
        "gold",
        new THREE.BoxGeometry(0.16, 0.8, 0.07),
        0xffe0a0,
        [x + Math.cos(a) * rad * 1.45, y, z + Math.sin(a) * rad * 1.45],
        [0.35 * Math.sin(a), -a, -0.35 * Math.cos(a)],
      );
    }
    this.box("glaze", f, s, yc + 0.9, rad * 3.6, 0.45, rad * 3.6);
    this.box("sand", f, s, yc + 1.35, rad * 3.9, 0.3, rad * 3.9);
  }
  /** singa emas di atas alas lazuardi, menghadap arah fd (lokal f) */
  lion(f: number, s: number, y: number, fd: number, sc = 1) {
    this.box("glaze", f, s, y, 2.2 * sc, 1.1 * sc, 4.2 * sc);
    this.box("gold", f, s, y + 1.1 * sc, 2.4 * sc, 0.18 * sc, 4.4 * sc);
    const y2 = y + 1.28 * sc;
    this.geo("gold", sph(1, 12, 10), 0xffffff, f - fd * 0.3 * sc, s, y2 + 0.9 * sc, ROT, [
      0.75 * sc,
      0.7 * sc,
      1.5 * sc,
    ]); // badan
    this.geo("gold", sph(1, 12, 10), 0xf0c070, f + fd * 1.1 * sc, s, y2 + 1.35 * sc, ROT, [
      0.85 * sc,
      0.95 * sc,
      0.7 * sc,
    ]); // surai
    this.geo("gold", sph(0.5 * sc, 12, 10), 0xffffff, f + fd * 1.7 * sc, s, y2 + 1.45 * sc); // kepala
    this.geo(
      "gold",
      new THREE.BoxGeometry(0.4 * sc, 0.3 * sc, 0.45 * sc),
      0xffffff,
      f + fd * 2.1 * sc,
      s,
      y2 + 1.3 * sc,
    );
    for (const lf of [-1, 1])
      for (const ls of [-1, 1])
        this.geo(
          "gold",
          cyl(0.17 * sc, 0.2 * sc, 1.1 * sc, 8),
          0xffffff,
          f + lf * 0.95 * sc,
          s + ls * 0.42 * sc,
          y2 + 0.45 * sc,
        );
    this.geo(
      "gold",
      cyl(0.06 * sc, 0.06 * sc, 1.4 * sc, 6),
      0xffffff,
      f - fd * 1.9 * sc,
      s,
      y2 + 1.1 * sc,
      [0, CITY_ROT, 0.9 * -fd],
    );
  }
  build(group: THREE.Group) {
    return this.K.build(group);
  }
}

/** pagar balkon bergerigi di tepi teras (sama dengan kotak tabrakan TERRACE_RAIL) */
function railWall(B: Bld, cf: number, cs: number, H: number, yTop: number, gap: number) {
  const R = W.TERRACE_RAIL;
  const seg = (nf: number, ns: number, u0: number, u1: number) => {
    const w = u1 - u0,
      um = (u0 + u1) / 2;
    if (w <= 0.2) return;
    B.face("brick", cf, cs, nf, ns, um, H - R.t / 2, yTop, w, R.h - 0.18, R.t, 0xf2e4da);
    B.face("sand", cf, cs, nf, ns, um, H - R.t / 2, yTop + R.h - 0.18, w + 0.1, 0.18, R.t + 0.16);
    B.face("glaze", cf, cs, nf, ns, um, H + 0.01, yTop + 0.45, w, 0.32, 0.06);
    // gerigi bertingkat Babilonia
    const n = Math.max(1, Math.floor(w / 1.7));
    for (let k = 0; k < n; k++) {
      const u = u0 + ((k + 0.5) * w) / n;
      B.face("sand", cf, cs, nf, ns, u, H - R.t / 2, yTop + R.h, 0.8, 0.42, R.t * 0.9);
      B.face("sand", cf, cs, nf, ns, u, H - R.t / 2, yTop + R.h + 0.42, 0.42, 0.26, R.t * 0.7);
    }
  };
  seg(-1, 0, -H, H);
  seg(0, 1, -H, H);
  seg(0, -1, -H, H);
  // depan (+f): u sepanjang s… arah tangen muka depan = (-0, 1) → u = s
  seg(1, 0, -H, -gap);
  seg(1, 0, gap, H);
}

interface TierOpt {
  cf: number;
  cs: number;
  H: number;
  y0: number;
  top: number;
  /** lebar tangga di muka depan (tanpa ornamen di |u| < stairW) */
  stairW: number;
  plinth: boolean;
  frieze: boolean;
  /** pintu kerajaan di muka mana saja (nf, ns) */
  doors: [number, number][];
  rail: number | null;
  bay: number;
  win: WinFn;
  r: () => number;
  greenery: number;
}
/** satu teras ziggurat lengkap: inti bata, fondasi, penopang, panel lazuardi, jendela, lis berlapis, frieze, pintu, pagar */
function tier(B: Bld, o: TierOpt, fires: [number, number, number, number][]) {
  const { cf, cs, H, y0, top, r } = o;
  const yb = o.plinth ? CY - 0.5 : CY + y0 - 0.2;
  B.box("brick", cf, cs, yb, H * 2, CY + top - yb, H * 2);
  const FACES: [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const yWall0 = o.plinth ? CY + 3 : CY + y0,
    yWall1 = CY + top - 2.3;
  if (o.plinth) {
    // fondasi sandstone: alas lebar + lis profil bertingkat
    B.box("sand", cf, cs, CY - 0.5, H * 2 + 1.0, 2.6, H * 2 + 1.0);
    B.box("sand", cf, cs, CY + 2.1, H * 2 + 0.7, 0.5, H * 2 + 0.7, 0xfff4e0);
    B.box("gold", cf, cs, CY + 2.6, H * 2 + 0.55, 0.14, H * 2 + 0.55);
  }
  let yFr = yWall0;
  for (const [nf, ns] of FACES) {
    const isFront = nf === 1;
    const door = o.doors.some(([a, b]) => a === nf && b === ns);
    // FRIEZE relief singa & banteng di kaki (bukan muka depan bertangga)
    if (o.frieze && !isFront) {
      const h = 3.2,
        y = CY + 3.25,
        n = Math.floor((H * 2 - 2) / (h * 2));
      const wpan = (H * 2 - 2) / n;
      B.face("sand", cf, cs, nf, ns, 0, H + 0.35, y - 0.25, H * 2 + 0.4, 0.25, 0.8);
      B.face("sand", cf, cs, nf, ns, 0, H + 0.35, y + h, H * 2 + 0.4, 0.3, 0.8, 0xfff0d8);
      B.face("gold", cf, cs, nf, ns, 0, H + 0.72, y + h + 0.3, H * 2 + 0.3, 0.12, 0.12);
      for (let k = 0; k < n; k++) {
        const u = -H + 1 + (k + 0.5) * wpan;
        if (door && Math.abs(u) < 6.5) continue;
        B.face("glaze", cf, cs, nf, ns, u, H + 0.3, y, wpan, h, 0.5, 0x9aa8d8);
        B.relief(
          k % 2 ? "reliefB" : "relief",
          cf,
          cs,
          nf,
          ns,
          u,
          H + 0.56,
          y + 0.05,
          wpan - 0.3,
          h - 0.1,
          k % 2 === 1,
        );
      }
      yFr = y + h + 0.45;
    } else yFr = yWall0;
    // penopang (buttress) + panel glasir lazuardi / jendela berselang-seling
    const span = H * 2 - 3,
      nb = Math.max(2, Math.round(span / o.bay)),
      step = span / nb;
    const yP0 = isFront || !o.frieze ? yWall0 : yFr;
    for (let k = 0; k <= nb; k++) {
      const u = -span / 2 + k * step;
      if (isFront && Math.abs(u) < o.stairW + 1.2) continue;
      if (door && Math.abs(u) < 6) continue;
      B.face("brick", cf, cs, nf, ns, u, H + 0.25, yP0, 1.5, yWall1 - yP0, 0.5, 0xe6d2c6);
      B.face("sand", cf, cs, nf, ns, u, H + 0.35, yWall1 - 0.55, 1.9, 0.55, 0.75);
      B.face("sand", cf, cs, nf, ns, u, H + 0.3, yP0, 1.75, 0.4, 0.65);
    }
    for (let k = 0; k < nb; k++) {
      const u = -span / 2 + (k + 0.5) * step;
      if (isFront && Math.abs(u) < o.stairW + step * 0.5 + 0.8) continue;
      if (door && Math.abs(u) < 7) continue;
      const hh = yWall1 - yP0;
      if (hh < 3) continue;
      if (k % 2 === 0) {
        // panel glasir lazuardi vertikal berbingkai emas + lambang kerajaan
        const pw = step - 2.1,
          ph = hh * 0.72,
          py = yP0 + (hh - ph) * 0.55;
        B.face("glaze", cf, cs, nf, ns, u, H + 0.06, py, pw, ph, 0.14);
        B.face("gold", cf, cs, nf, ns, u, H + 0.1, py - 0.14, pw + 0.3, 0.14, 0.14);
        B.face("gold", cf, cs, nf, ns, u, H + 0.1, py + ph, pw + 0.3, 0.14, 0.14);
        for (const e of [-1, 1])
          B.face("gold", cf, cs, nf, ns, u + e * (pw / 2 + 0.08), H + 0.1, py, 0.14, ph, 0.14);
        const tf = -ns,
          ts = nf;
        const ef = cf + nf * (H + 0.22) + tf * u,
          es = cs + ns * (H + 0.22) + ts * u;
        const rotE: V3 = [0, CITY_ROT + Math.atan2(ns, nf), 0];
        B.geo(
          "gold",
          new THREE.TorusGeometry(Math.min(0.75, pw * 0.3), 0.1, 6, 24),
          0xffffff,
          ef,
          es,
          py + ph * 0.72,
          rotE,
        );
        B.geo("gold", sph(0.28, 10, 8), 0xffffff, ef, es, py + ph * 0.72, ROT, [1, 1, 1]);
        for (const e of [-1, 1])
          B.geo(
            "gold",
            new THREE.BoxGeometry(Math.min(0.9, pw * 0.32), 0.14, 0.06),
            0xffffff,
            ef,
            es,
            py + ph * 0.72,
            [0, CITY_ROT + Math.atan2(ns, nf), e * 0.35],
          );
      } else {
        // ceruk bertingkat + 2 jendela menyala
        const pw = step - 2.4;
        B.face("brick", cf, cs, nf, ns, u, H - 0.05, yP0, pw, hh - 0.4, 0.2, 0xb89a8e);
        for (const wy of [0.32, 0.66]) {
          const y = yP0 + hh * wy;
          if (y + 1.7 > yWall1) continue;
          B.face("sand", cf, cs, nf, ns, u, H + 0.08, y - 0.2, 1.3, 0.2, 0.3);
          B.face("sand", cf, cs, nf, ns, u, H + 0.08, y + 1.6, 1.4, 0.25, 0.3);
          const tf = -ns,
            ts = nf;
          o.win(cf + nf * (H + 0.05) + tf * u, cs + ns * (H + 0.05) + ts * u, y, 0.8, 1.55, nf, ns);
        }
      }
    }
    // PINTU KERAJAAN perunggu: bingkai batu kapur, ambang roset emas, lengkung emas
    if (door) {
      const dy = yFr,
        dh = Math.min(11, yWall1 - dy - 2.5),
        dw = 5.4;
      B.face("brick", cf, cs, nf, ns, 0, H - 0.2, dy, dw + 0.4, dh + 1.2, 0.6, 0x5a4038); // relung gelap
      B.face("bronze", cf, cs, nf, ns, -dw / 4, H + 0.05, dy, dw / 2 - 0.06, dh, 0.25);
      B.face("bronze", cf, cs, nf, ns, dw / 4, H + 0.05, dy, dw / 2 - 0.06, dh, 0.25);
      for (let q = 1; q < 5; q++)
        B.face("gold", cf, cs, nf, ns, 0, H + 0.2, dy + (dh * q) / 5, dw, 0.12, 0.08);
      for (const e of [-1, 1]) {
        B.face("lime", cf, cs, nf, ns, e * (dw / 2 + 0.75), H + 0.3, dy, 1.3, dh + 1.4, 0.9);
        B.face("gold", cf, cs, nf, ns, e * (dw / 2 + 0.75), H + 0.3, dy + dh + 1.4, 1.5, 0.3, 1.0);
      }
      B.face("lime", cf, cs, nf, ns, 0, H + 0.35, dy + dh, dw + 3.4, 1.5, 1.0);
      B.face("glaze", cf, cs, nf, ns, 0, H + 0.86, dy + dh + 0.35, dw + 2.6, 0.8, 0.06);
      const tf = -ns,
        ts = nf;
      for (let q = -3; q <= 3; q++)
        B.geo(
          "gold",
          sph(0.24, 10, 6),
          0xffffff,
          cf + nf * (H + 0.9) + tf * q * 0.95,
          cs + ns * (H + 0.9) + ts * q * 0.95,
          dy + dh + 0.75,
          ROT,
          [1, 1, 0.5],
        );
      B.geo(
        "gold",
        new THREE.TorusGeometry(dw / 2, 0.22, 6, 24, PI),
        0xffffff,
        cf + nf * (H + 0.3),
        cs + ns * (H + 0.3),
        dy + dh - dw / 2 + 0.2,
        [0, CITY_ROT + Math.atan2(ns, nf), 0],
      );
    }
  }
  // LIS HORIZONTAL BERLAPIS di puncak teras: emas – sandstone – lazuardi – tutup sandstone
  B.box("gold", cf, cs, CY + top - 2.35, H * 2 + 1.05, 0.16, H * 2 + 1.05);
  B.box("sand", cf, cs, CY + top - 2.2, H * 2 + 1.0, 0.75, H * 2 + 1.0, 0xfff2de);
  B.box("lapis", cf, cs, CY + top - 1.45, H * 2 + 0.6, 1.05, H * 2 + 0.6);
  B.box("gold", cf, cs, CY + top - 0.95, H * 2 + 0.66, 0.1, H * 2 + 0.66);
  {
    // bingkai tutup (hanya keliling, permukaan jalan tetap tepat di CY + top)
    const wB = 1.2,
      Hh = H + 0.45,
      yL = CY + top - 0.4;
    // REVISI v24 (GLITCH TEPI TERAS): tutup 3 cm DI ATAS bata (dulu sebidang → garis berkedip keliling tiap teras)
    B.box("sand", cf + Hh - wB / 2, cs, yL, Hh * 2, 0.43, wB);
    B.box("sand", cf - Hh + wB / 2, cs, yL, Hh * 2, 0.43, wB);
    B.box("sand", cf, cs + Hh - wB / 2, yL, wB, 0.43, Hh * 2 - wB * 2);
    B.box("sand", cf, cs - Hh + wB / 2, yL, wB, 0.43, Hh * 2 - wB * 2);
  }
  if (o.rail !== null) railWall(B, cf, cs, H, CY + top, o.rail);
  // TANAMAN GANTUNG: bak tanaman di tepi teras + sulur menjuntai di fasad
  const nG = Math.round(o.greenery);
  for (let k = 0; k < nG; k++) {
    const [nf, ns] = FACES[k % 4]!;
    const u = (r() - 0.5) * (H * 2 - 6);
    if (nf === 1 && Math.abs(u) < o.stairW + 6) continue;
    const tf = -ns,
      ts = nf,
      d = H - 1.6;
    const f = cf + nf * d + tf * u,
      s = cs + ns * d + ts * u;
    B.box("sand", f, s, CY + top, 1.6, 0.7, 1.6, 0xf0e0c8);
    B.geo(
      "plant",
      sph(1, 8, 6),
      r() < 0.5 ? 0xffffff : 0xd8f0c8,
      f,
      s,
      CY + top + 1.0,
      Z,
      [1.3, 0.75, 1.3],
    );
    const vl = 1.5 + r() * Math.min(4.5, top - y0 - 3);
    const vf = cf + nf * (H + 0.62) + tf * u,
      vs = cs + ns * (H + 0.62) + ts * u;
    B.geo(
      "plant",
      new THREE.BoxGeometry(0.9, vl, 0.35),
      0xffffff,
      vf,
      vs,
      CY + top - 0.2 - vl / 2,
      [0, CITY_ROT + Math.atan2(ns, nf), 0],
    );
    B.geo(
      "plant",
      new THREE.BoxGeometry(0.5, vl * 0.6, 0.3),
      0xc8e0b8,
      vf + tf * 0.7,
      vs + ts * 0.7,
      CY + top - 0.2 - vl * 0.3,
      [0, CITY_ROT + Math.atan2(ns, nf), 0],
    );
  }
  // obor di 4 sudut pagar
  for (const sf of [-1, 1])
    for (const ss of [-1, 1])
      fires.push([
        cf + sf * (H - 0.4),
        cs + ss * (H - 0.4),
        CY + top + (o.rail !== null ? W.TERRACE_RAIL.h + 0.7 : 0),
        2.2,
      ]);
}

/** REVISI v25: BALUSTRADE batu kapur rendah (tinggi W.TEMPLE.rail.h) — alas, tiang balustre berirama, pegangan & pita
 *  lazuardi. Segmen sejajar sumbu kota dari (f0,s0) ke (f1,s1) dengan tebal t, alas di y. Tabrakan = kotak yang sama. */
function balustrade(B: Bld, f0: number, f1: number, s0: number, s1: number, y: number) {
  const h = W.TEMPLE.rail.h,
    alongF = f1 - f0 > s1 - s0,
    len = alongF ? f1 - f0 : s1 - s0,
    cf = (f0 + f1) / 2,
    cs = (s0 + s1) / 2,
    t = alongF ? s1 - s0 : f1 - f0;
  if (len <= 0.2) return;
  const bx = (
    f: number,
    s: number,
    y0: number,
    l: number,
    hh: number,
    tt: number,
    k: PK,
    tint = 0xffffff,
  ) => (alongF ? B.box(k, f, s, y0, tt, hh, l, tint) : B.box(k, f, s, y0, l, hh, tt, tint));
  bx(cf, cs, y, len, 0.16, t + 0.06, "lime", 0xfff4e4);
  bx(cf, cs, y + h - 0.13, len + 0.06, 0.13, t + 0.1, "sand", 0xfff0dc);
  bx(cf, cs, y + h - 0.2, len, 0.06, t * 0.6, "glaze");
  const n = Math.max(2, Math.round(len / 0.62));
  for (let k = 0; k <= n; k++) {
    const u = -len / 2 + (k * len) / n;
    const f = alongF ? cf + u : cf,
      s = alongF ? cs : cs + u;
    const post = k === 0 || k === n || k % 6 === 0;
    bx(
      f,
      s,
      y + 0.16,
      post ? 0.34 : 0.16,
      h - 0.36,
      post ? t + 0.04 : t * 0.55,
      post ? "lime" : "sand",
      0xfff6ea,
    );
  }
}

// ================================================================================================ KOMPLEKS LUAR
export function buildPalaceComplex(
  group: THREE.Group,
  anim: ((t: number) => void)[],
  detail: number,
  win: WinFn,
  swayP: SwayPalms,
) {
  const B = new Bld(detail),
    r = rng(60611);
  const Zg = W.ZIG,
    S = Zg.stair;
  const fires: [number, number, number, number][] = [];
  const g = Math.max(0.5, detail);
  // ---- 3 TERAS ISTANA
  Zg.tiers.forEach((t, i) =>
    tier(
      B,
      {
        cf: 0,
        cs: 0,
        H: t.half,
        y0: i ? Zg.tiers[i - 1]!.top : 0,
        top: t.top,
        stairW: S.w + 0.6,
        plinth: i === 0,
        frieze: i === 0,
        doors:
          i === 0
            ? [
                [0, 1],
                [0, -1],
                [-1, 0],
              ]
            : [],
        rail: W.TERRACE_RAIL.gaps[i]!,
        bay: 5.2,
        win,
        r,
        greenery: (18 + t.half * 0.4) * g,
      },
      fires,
    ),
  );
  // ---- LANTAI TERAS: paving sandstone yang sama dengan aula & tangga (dulu puncak teras bata merah polos).
  //  Teras 1 & 2 cukup satu lempeng (bagian tengah tertutup teras di atasnya); teras 3 berupa bingkai di luar aula
  //  agar tidak sebidang dengan lantai aula.
  Zg.tiers.forEach((t, i) => {
    const y = CY + t.top - 0.02,
      th = 0.07;
    if (i < 2) {
      B.box("pave", 0, 0, y, t.half * 2 - 0.3, th, t.half * 2 - 0.3, 0xf6ead6);
      return;
    }
    const PH = W.PALACE.half,
      o = t.half - 0.15,
      bw = o - PH;
    B.box("pave", 0, PH + bw / 2, y, bw, th, o * 2, 0xf6ead6);
    B.box("pave", 0, -PH - bw / 2, y, bw, th, o * 2, 0xf6ead6);
    B.box("pave", PH + bw / 2, 0, y, PH * 2, th, bw, 0xf6ead6);
    B.box("pave", -PH - bw / 2, 0, y, PH * 2, th, bw, 0xf6ead6);
  });
  // ---- TANGGA AGUNG: pijakan paving, bibir batu kapur, muka tegak, pagar bata-lazuardi-emas
  {
    const N = S.n;
    for (let k = 0; k < N; k++) {
      const f1 = S.f0 - (k * (S.f0 - S.f1)) / N,
        f2 = S.f0 - ((k + 1) * (S.f0 - S.f1)) / N,
        top = (S.top * (k + 1)) / N,
        run = f1 - f2;
      const y0 = k < 4 ? CY - 0.4 : CY + (S.top * (k - 3)) / N;
      B.box(
        "pave",
        (f1 + f2) / 2,
        0,
        y0,
        S.w * 2,
        CY + top - y0,
        run + 0.02,
        k % 2 ? 0xeebc84 : 0xe8b47c, // REVISI v26: selang-seling warna anak tangga dihaluskan (tidak belang zebra)
      );
      // REVISI v24 (GLITCH TANGGA AGUNG): bibir batu kapur menonjol 3 cm di depan muka anak tangga & 1.5 cm di atas
      //  pijakan (dulu muka depannya SEBIDANG dengan muka paving → strip berkedip di tiap anak tangga sampai aula).
      // REVISI v26: bibir lebih tipis (7 cm) & berwarna batu pasir hangat — menyatu dengan paving, tidak jadi garis putih
      B.box("lime", f1 - 0.03, 0, CY + top - 0.055, S.w * 2 + 0.04, 0.07, 0.1, 0xd8b48a);
      B.box(
        "sand",
        f1 - 0.02,
        0,
        CY + top - S.top / N,
        S.w * 2 + 0.01,
        S.top / N - 0.09,
        0.04,
        0xc9905e,
      );
    }
    {
      // badan tangga DI BAWAH garis hidung anak tangga (tebal miring: t/2 / cos α) — tidak menutupi pijakan
      const dropM = 3 / Math.cos(Math.atan2(S.top, S.f0 - S.f1)) + 0.25;
      B.slopeF("sand", S.f0, S.f1, 0, CY - dropM, CY + S.top - dropM, S.w * 2 - 0.2, 6);
    }
    for (const sd of [-1, 1]) {
      // REVISI v23 (GLITCH TEPI ATAS TANGGA AGUNG): muka dalam pagar dulu tepat di |s| = S.w — SEBIDANG dengan sisi
      //  anak tangga & ujung bordes tangga samping → strip berkedip sepanjang tepi. Kini pagar menutupi 5 cm tepi tangga.
      // REVISI v26 (GLITCH TANGGA → SINGGASANA): pagar miring dulu berakhir TEPAT di muka dinding teras atas (f = f1) →
      //  ujungnya menembus dinding & bertumpuk dgn tiang terakhir. Kini pagar berhenti 0.9 m sebelum dinding dan ditutup
      //  tiang ujung; tiga lapis (bata/glasir/emas) diberi lebar & tinggi berbeda agar tidak ada muka yang sebidang.
      const sc = sd * (S.w + 0.5),
        fA = S.f0 + 0.5,
        fB = S.f1 + 0.9,
        yAt = (f: number) => CY + (S.top * (S.f0 - f)) / (S.f0 - S.f1);
      B.slopeF("brick", fA, fB, sc, yAt(fA) + 0.3 - 1.2, yAt(fB) + 0.3 - 1.2, 1.1, 3.0);
      B.slopeF("glaze", fA, fB, sc, yAt(fA) + 0.97, yAt(fB) + 0.97, 1.18, 0.46);
      B.slopeF("gold", fA, fB, sc, yAt(fA) + 1.32, yAt(fB) + 1.32, 1.3, 0.18);
      for (let q = 0; q <= 8; q++) {
        const f = fA - (q * (fA - fB)) / 8,
          y = yAt(f);
        B.box("lapis", f, sc, y - 0.6, 1.5, 2.6, 1.5);
        B.box("gold", f, sc, y + 2.0, 1.7, 0.25, 1.7);
        B.geo("gold", sph(0.34, 12, 10), 0xffffff, f, sc, y + 2.55);
        if (q % 2 === 0 && q < 8) fires.push([f, sc, y + 2.95, 1.6]);
      }
      B.lion(S.f0 + 6, sd * (S.w + 2.5), CY, 1, 1);
    }
  }
  // ---- TANGGA SAMPING (3 pasang) + bordes + pagar miring
  for (const st of W.SIDE_STAIRS)
    for (const sd of [-1, 1]) {
      const fm = (st.f0 + st.f1) / 2,
        dw = st.f1 - st.f0,
        rise = st.top - st.y0;
      const base = st.y0 === 0 ? CY - 0.4 : CY + st.y0 - 0.2;
      for (let k = 0; k < st.n; k++) {
        const s1 = st.s0 - (k * (st.s0 - st.s1)) / st.n,
          s2 = st.s0 - ((k + 1) * (st.s0 - st.s1)) / st.n,
          top = CY + st.y0 + (rise * (k + 1)) / st.n;
        const yb = Math.max(base, top - 3.2);
        B.box(
          "pave",
          fm,
          (sd * (s1 + s2)) / 2,
          yb,
          s1 - s2 + 0.02,
          top - yb,
          dw,
          k % 2 ? 0xeebc84 : 0xe8b47c,
        );
        B.box("lime", fm, sd * (s1 - 0.03), top - 0.055, 0.1, 0.07, dw + 0.04, 0xd8b48a); // REVISI v26: tipis & senada
      }
      // badan tangga di bawah pijakan
      const dropS = 2.3 / Math.cos(Math.atan2(rise, st.s0 - st.s1)) + 0.25;
      B.slopeS(
        "sand",
        fm,
        sd,
        st.s0,
        st.s1,
        CY + st.y0 - dropS,
        CY + st.top - dropS,
        dw - 0.3,
        4.6,
      );
      // bordes rata di puncak
      // REVISI v22: bordes lebar menyambung sampai tepi tangga agung (tidak ada lubang di tengah)
      B.box(
        "pave",
        fm,
        (sd * (st.s1 + W.ZIG.stair.w)) / 2,
        base,
        st.s1 - W.ZIG.stair.w,
        CY + st.top - base,
        dw,
        0xf6eee4,
      );
      // pagar luar miring (bata + lazuardi + emas)
      const fr = st.f1 + 0.45;
      B.slopeS(
        "brick",
        fr,
        sd,
        st.s0,
        st.s1,
        CY + st.y0 + 0.3 - 1.0,
        CY + st.top + 0.3 - 1.0,
        0.9,
        2.6,
      );
      B.slopeS("glaze", fr, sd, st.s0, st.s1, CY + st.y0 + 0.95, CY + st.top + 0.95, 1.0, 0.45);
      B.slopeS("gold", fr, sd, st.s0, st.s1, CY + st.y0 + 1.25, CY + st.top + 1.25, 1.15, 0.18);
      // REVISI v23: pagar DATAR di muka bordes (dari puncak tangga sampai tangga agung) — dulu terbuka → jatuh
      {
        const yT = CY + st.top,
          w0 = W.ZIG.stair.w,
          len = st.s1 - w0;
        B.box("brick", fr, (sd * (st.s1 + w0)) / 2, yT - 0.2, len, 1.5, 0.9, 0xf2e4da);
        B.box("glaze", fr + 0.46, (sd * (st.s1 + w0)) / 2, yT + 0.45, len, 0.32, 0.06);
        B.box("sand", fr, (sd * (st.s1 + w0)) / 2, yT + 1.3, len + 0.1, 0.18, 1.06);
      }
      B.box("lapis", fr, sd * st.s0, CY + st.y0 - 0.2, 1.4, 2.2, 1.4);
      B.box("gold", fr, sd * st.s0, CY + st.y0 + 2.0, 1.6, 0.2, 1.6);
      fires.push([fr, sd * st.s0, CY + st.y0 + 2.4, 1.6]);
    }
  // ---- PILAR MONUMENTAL mengapit tangga agung di muka teras 1 & 2
  for (const pc of W.ZIG_COLS)
    for (const sd of [-1, 1]) B.column(pc.f, sd * pc.s, CY + pc.y0, pc.top - pc.y0 - 1.6, 0.85);
  // ---- 4 PAVILIUN LAZUARDI di sudut teras 1
  {
    const T1 = CY + Zg.tiers[0]!.top;
    for (const [pf, ps] of W.PAVILIONS) {
      // REVISI v23: paviliun bujur sangkar 8 × 8 m (= kotak tabrakan PAVILION_HALF)
      B.box("glaze", pf, ps, T1, 7.4, 8, 7.4);
      B.box("sand", pf, ps, T1, 8, 0.6, 8);
      for (const ef of [-1, 1])
        for (const es of [-1, 1]) B.column(pf + ef * 3.7, ps + es * 3.7, T1, 9.2, 0.42);
      B.box("gold", pf, ps, T1 + 8, 8.6, 0.3, 8.6);
      B.box("sand", pf, ps, T1 + 8.3, 8.2, 0.9, 8.2, 0xfff0dc);
      B.box("brick", pf, ps, T1 + 9.2, 7.6, 0.35, 7.6, 0xf0dcd0);
      B.box("lapis", pf, ps, T1 + 9.55, 3, 0.25, 3);
      for (let k = -2; k <= 2; k++)
        for (const e of [-1, 1]) {
          B.box("sand", pf + e * 3.9, ps + k * 1.6, T1 + 9.7, 1, 0.8, 0.5);
          B.box("sand", pf + k * 1.6, ps + e * 3.9, T1 + 9.7, 0.5, 0.8, 1);
        }
      const fd = pf > 0 ? 1 : -1;
      B.box("bronze", pf + fd * 3.75, ps, T1 + 0.4, 2.6, 4.6, 0.12);
      B.box("gold", pf + fd * 3.8, ps, T1 + 5, 3.2, 0.3, 0.14);
      fires.push([pf, ps, T1 + 10.2, 2]);
    }
  }
  // ---- JALAN BATU & PELATARAN penghubung istana ↔ jembatan parit belakang ↔ Kuil Agung Anu
  {
    const TP = W.TEMPLE;
    B.box(
      "pave",
      (-Zg.tiers[0]!.half - W.MOAT.i) / 2,
      0,
      CY - 0.1,
      9,
      0.24,
      W.MOAT.i - Zg.tiers[0]!.half + 0.6,
    );
    const c0 = -W.MOAT.o,
      c1 = TP.f - TP.half - 1.5;
    // REVISI v24: paving 8 cm di atas tanah (dulu sebidang dengan tanah → kedip)
    B.box("pave", (c0 + c1) / 2, 0, CY - 0.1, 40, 0.25, c0 - c1, 0xf4ece2);
    for (const sd of [-1, 1]) {
      B.box("sand", (c0 + c1) / 2, sd * 20.2, CY - 0.1, 0.6, 0.4, c0 - c1, 0xe8dcc8);
      B.box("glaze", (c0 + c1) / 2, sd * 20.2, CY + 0.3, 0.62, 0.12, c0 - c1);
    }
    // REVISI v23 (PAVING RAPI): dua lempeng paving 8 × 10 m di sudut belakang istana dihapus — tidak sejajar dengan
    //  pola pelataran & menumpuk di atas paving tanah → tampak berantakan dari atas.
  }
  // ---- KUIL AGUNG ANU
  {
    const TP = W.TEMPLE;
    TP.tiers.forEach((t, i) =>
      tier(
        B,
        {
          cf: TP.f,
          cs: TP.s,
          H: t.half,
          y0: i ? TP.tiers[i - 1]!.top : 0,
          top: t.top,
          stairW: TP.stair.w + 0.6,
          plinth: i === 0,
          frieze: false,
          doors: [],
          rail: null,
          bay: 4,
          win,
          r,
          greenery: 4 * g,
        },
        fires,
      ),
    );
    // REVISI v25: BALUSTRADE NYATA di tepi teras puncak kuil (sama dengan kotak tabrakan W.TEMPLE.rail)
    {
      const H = TP.tiers[TP.tiers.length - 1]!.half,
        y = CY + TP.top + 0.02,
        t = TP.rail.t,
        gp = TP.rail.gap;
      balustrade(B, TP.f - H, TP.f - H + t, TP.s - H, TP.s + H, y);
      balustrade(B, TP.f - H, TP.f + H, TP.s - H, TP.s - H + t, y);
      balustrade(B, TP.f - H, TP.f + H, TP.s + H - t, TP.s + H, y);
      balustrade(B, TP.f + H - t, TP.f + H, TP.s - H, TP.s - gp, y);
      balustrade(B, TP.f + H - t, TP.f + H, TP.s + gp, TP.s + H, y);
    }
    // kuil puncak: dinding bata, pilaster batu kapur, frieze lazuardi, mahkota & tanduk suci emas
    const SH = TP.shrine,
      yT = CY + TP.top,
      HH = TP.shrineH;
    B.box("brick", TP.f, TP.s, yT - 0.1, SH * 2, HH + 0.1, SH * 2, 0xffe8dc);
    // REVISI v32: jarak pilaster mengikuti ukuran kuil (dulu 1.35 m tetap → menonjol keluar sudut saat kuil diperkecil)
    for (let k = -3; k <= 3; k++)
      for (const sd of [-1, 1]) {
        B.box("lime", TP.f + sd * (SH + 0.12), TP.s + k * SH * 0.29, yT, 0.3, HH - 1.4, 0.55);
        B.box("lime", TP.f + k * SH * 0.29, TP.s + sd * (SH + 0.12), yT, 0.55, HH - 1.4, 0.3);
      }
    B.box("gold", TP.f, TP.s, yT + HH - 1.55, SH * 2 + 0.5, 0.15, SH * 2 + 0.5);
    B.box("glaze", TP.f, TP.s, yT + HH - 1.4, SH * 2 + 0.4, 1.05, SH * 2 + 0.4);
    B.box("sand", TP.f, TP.s, yT + HH - 0.35, SH * 2 + 0.8, 0.4, SH * 2 + 0.8, 0xfff0dc);
    B.box("gold", TP.f, TP.s, yT + HH + 0.05, SH * 2 + 0.6, 0.14, SH * 2 + 0.6);
    for (let k = -2; k <= 2; k++)
      for (const sd of [-1, 1]) {
        B.box("sand", TP.f + sd * (SH + 0.1), TP.s + k * SH * 0.41, yT + HH + 0.2, 0.8, 0.7, 0.5);
        B.box("sand", TP.f + k * SH * 0.41, TP.s + sd * (SH + 0.1), yT + HH + 0.2, 0.5, 0.7, 0.8);
      }
    // pintu kuil menghadap istana
    B.box("brick", TP.f + SH + 0.1, TP.s, yT, 2.4, 3.8, 0.35, 0x5a4038);
    B.box("bronze", TP.f + SH + 0.25, TP.s, yT, 2.0, 3.4, 0.12);
    for (const e of [-1, 1]) B.box("lime", TP.f + SH + 0.3, TP.s + e * 1.45, yT, 0.6, 4.2, 0.6);
    B.box("lime", TP.f + SH + 0.35, TP.s, yT + 4.0, 3.6, 0.7, 0.7);
    B.geo(
      "gold",
      new THREE.TorusGeometry(1.0, 0.14, 6, 20, PI),
      0xffffff,
      TP.f + SH + 0.5,
      TP.s,
      yT + 3.0,
      ROT,
    );
    // mahkota bertanduk & cakram bintang Anu
    B.box("gold", TP.f, TP.s, yT + HH + 0.2, 3.2, 0.8, 3.2);
    for (const sd of [-1, 1])
      B.geo("gold", cone(0.42, 3.0, 10), 0xffffff, TP.f, TP.s + sd * 1.3, yT + HH + 2.3, [
        0,
        CITY_ROT,
        sd * 0.38,
      ]);
    B.geo(
      "gold",
      new THREE.TorusGeometry(0.9, 0.12, 8, 28),
      0xffffff,
      TP.f,
      TP.s,
      yT + HH + 2.6,
      ROT,
    );
    B.geo("gold", sph(0.5, 12, 10), 0xfff0b0, TP.f, TP.s, yT + HH + 2.6);
    // tangga monumental kuil
    const S2 = TP.stair,
      N = S2.n;
    for (let k = 0; k < N; k++) {
      const f1 = S2.f0 - (k * (S2.f0 - S2.f1)) / N,
        f2 = S2.f0 - ((k + 1) * (S2.f0 - S2.f1)) / N,
        top = (S2.top * (k + 1)) / N;
      const y0 = Math.max(CY - 0.4, CY + top - 3);
      B.box(
        "pave",
        (f1 + f2) / 2,
        TP.s,
        y0,
        S2.w * 2,
        CY + top - y0,
        f1 - f2 + 0.02,
        k % 2 ? 0xf2c088 : 0xe6b078,
      );
      B.box("lime", f1 - 0.035, TP.s, CY + top - 0.08, S2.w * 2 + 0.04, 0.11, 0.13);
    }
    const dropT = 2.2 / Math.cos(Math.atan2(S2.top, Math.abs(S2.f0 - S2.f1))) + 0.25;
    B.slopeF("sand", S2.f0, S2.f1, TP.s, CY - dropT, CY + S2.top - dropT, S2.w * 2 - 0.2, 4.4);
    for (const sd of [-1, 1]) {
      const sc = TP.s + sd * (S2.w + 0.42); // REVISI v23: pagar menutupi tepi anak tangga (tak sebidang)
      B.slopeF("brick", S2.f0 + 0.4, S2.f1, sc, CY - 0.9, CY + S2.top - 0.9, 0.9, 2.6);
      B.slopeF("glaze", S2.f0 + 0.4, S2.f1, sc, CY + 0.85, CY + S2.top + 0.85, 1.0, 0.4);
      B.slopeF("gold", S2.f0 + 0.4, S2.f1, sc, CY + 1.15, CY + S2.top + 1.15, 1.1, 0.16);
      B.lion(S2.f0 + 0.7, TP.s + sd * (S2.w + 1.9), CY, 1, 0.62);
    }
  }
  // ---- 2 TAMAN GANTUNG (reskin HD)
  const GW: THREE.BufferGeometry[] = [];
  for (const gd of W.GARDENS) {
    let prevT = 0;
    gd.tiers.forEach((t, i) => {
      const yb = i ? CY + prevT - 0.2 : CY - 0.4;
      B.box("brick", gd.f, gd.s, yb, t.half * 2, CY + t.top - yb, t.half * 2);
      B.box(
        "sand",
        gd.f,
        gd.s,
        CY + t.top - 1.05,
        t.half * 2 + 0.6,
        0.45,
        t.half * 2 + 0.6,
        0xfff0dc,
      );
      B.box("lapis", gd.f, gd.s, CY + t.top - 0.6, t.half * 2 + 0.4, 0.45, t.half * 2 + 0.4);
      B.box("gold", gd.f, gd.s, CY + t.top - 0.2, t.half * 2 + 0.5, 0.14, t.half * 2 + 0.5); // REVISI v24: 6 cm di bawah puncak bata
      for (let k = 0; k < 8; k++) {
        const u = (r() - 0.5) * t.half * 1.6,
          v = (r() - 0.5) * t.half * 1.6;
        B.geo(
          "plant",
          sph(1.2 + r() * 0.7, 8, 6),
          r() < 0.5 ? 0xffffff : 0xd0ecc0,
          gd.f + u,
          gd.s + v,
          CY + t.top + 0.8,
          Z,
          [1.3, 0.7, 1.3],
        );
      }
      for (let k = 0; k < 8; k++) {
        const side = k % 4,
          u = (r() - 0.5) * t.half * 1.7;
        const [nf, ns] = side === 0 ? [1, 0] : side === 1 ? [-1, 0] : side === 2 ? [0, 1] : [0, -1];
        const vl = 1.5 + r() * (t.top - prevT - 1);
        const ff = gd.f + nf * (t.half + 0.3) - ns * u,
          ss = gd.s + ns * (t.half + 0.3) + nf * u;
        B.geo("plant", new THREE.BoxGeometry(0.8, vl, 0.3), 0xffffff, ff, ss, CY + t.top - vl / 2, [
          0,
          CITY_ROT + Math.atan2(ns, nf),
          0,
        ]);
      }
      prevT = t.top;
    });
    const topT = gd.tiers[gd.tiers.length - 1]!.top;
    const [px, , pz] = P(gd.f, gd.s, 0);
    swayP.add(px, CY + topT, pz, 8, r, 0.9);
    // REVISI v22: AIR TAMAN GANTUNG — tiap teras punya saluran air keliling berbatas batu kapur & tutup emas, air terjun
    //  kecil mengalir dari teras atas ke teras bawah di muka depan, dan kolam penampung berbingkai di kaki taman.
    gd.tiers.forEach((t, i) => {
      const yT = CY + t.top,
        c = t.half - 1.5,
        cw = 1.1;
      for (const [nf, ns] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const len = c * 2 + cw;
        const ff = gd.f + nf * c,
          ss = gd.s + ns * c;
        const wsz = nf ? len : cw,
          dfz = nf ? cw : len;
        put(GW, new THREE.BoxGeometry(wsz, 0.06, dfz), 0x3a9cc8, P(ff, ss, yT + 0.2), ROT);
        // pembatas: batu kapur di kedua tepi + tutup emas
        for (const e of [-1, 1]) {
          const ef = ff + nf * e * (cw / 2 + 0.17),
            es = ss + ns * e * (cw / 2 + 0.17);
          B.box("lime", ef, es, yT - 0.02, nf ? len + 0.68 : 0.34, 0.5, nf ? 0.34 : len + 0.68);
          B.box("gold", ef, es, yT + 0.48, nf ? len + 0.72 : 0.38, 0.07, nf ? 0.38 : len + 0.72);
        }
      }
      // air terjun di muka depan (+f) dari teras ini ke teras di bawahnya / tanah
      const yLow = i ? CY + gd.tiers[i - 1]!.top + 0.2 : CY + 0.2;
      put(
        GW,
        new THREE.BoxGeometry(2.6, yT + 0.2 - yLow, 0.14),
        0x7cc8e8,
        P(gd.f + t.half + 0.12, gd.s, (yT + 0.2 + yLow) / 2),
        ROT,
      );
      B.box("gold", gd.f + t.half + 0.25, gd.s, yT - 0.1, 3.2, 0.3, 0.5);
    });
    // kolam penampung di kaki taman (depan)
    {
      const h0 = gd.tiers[0]!.half,
        pf = gd.f + h0 + 2.6;
      put(GW, new THREE.BoxGeometry(7, 0.06, 4), 0x3a9cc8, P(pf, gd.s, CY + 0.42), ROT);
      for (const e of [-1, 1]) {
        B.box("lime", pf + e * 2.2, gd.s, CY - 0.3, 7.8, 0.85, 0.4);
        B.box("lime", pf, gd.s + e * 3.7, CY - 0.3, 0.4, 0.85, 4.8);
      }
      B.box("lapis", pf, gd.s, CY - 0.3, 7, 0.5, 4);
    }
  }
  if (GW.length) {
    const gwm = new THREE.Mesh(
      merge(GW),
      new THREE.MeshPhongMaterial({
        vertexColors: true,
        emissive: 0x0c2a3c,
        shininess: 90,
        specular: 0x9fd8ff,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    );
    gwm.renderOrder = 2;
    group.add(gwm);
  }
  B.build(group);
  // ---- api obor (dibatasi agar draw call tetap hemat)
  const cap = Math.round(46 * Math.max(0.55, detail));
  fires.slice(0, cap).forEach(([f, s, y, sz]) => {
    const [x, , z] = P(f, s, 0);
    const L: THREE.BufferGeometry[] = [];
    void L;
    addFire(group, anim, x, y, z, sz, sz > 1.8);
  });
  // mangkuk anglo emas di bawah tiap api (satu mesh)
  {
    const BL = new Bld(detail);
    for (const [f, s, y] of fires.slice(0, cap)) {
      BL.geo("gold", cyl(0.55, 0.3, 0.45, 12), 0xffffff, f, s, y - 0.2);
      BL.geo("bronze", cyl(0.14, 0.2, 0.7, 8), 0xffffff, f, s, y - 0.75);
    }
    BL.build(group);
  }
}

// ================================================================================================ AULA SINGGASANA
/** CANGKANG LUAR aula (selalu dibangun — terlihat dari arena): dinding, menara sudut, tiang depan, serambi, lamassu.
 *  Mengembalikan objek ATAP + MAHKOTA (disembunyikan saat kamera masuk aula). */
export function buildThroneHallShell(
  group: THREE.Group,
  anim: ((t: number) => void)[],
  detail: number,
  win: WinFn,
): THREE.Object3D {
  const B = new Bld(detail);
  const PL = W.PALACE,
    FL = PL.floorY,
    H = PL.half,
    WT = PL.wall,
    SD = W.SIDE_DOOR;
  // --- dinding (belakang utuh; kiri & kanan berpintu samping ke balkon)
  B.box("brick", PL.f0 + WT / 2, 0, FL - 0.3, H * 2, PL.h + 0.3, WT);
  for (const sd of [-1, 1]) {
    const sc = sd * (H - WT / 2);
    B.box("brick", (PL.f0 + SD.f0) / 2, sc, FL - 0.3, WT, PL.h + 0.3, SD.f0 - PL.f0);
    B.box("brick", (SD.f1 + PL.f1) / 2, sc, FL - 0.3, WT, PL.h + 0.3, PL.f1 - SD.f1);
    B.box("brick", (SD.f0 + SD.f1) / 2, sc, FL + SD.h, WT, PL.h - SD.h, SD.f1 - SD.f0);
    // bingkai pintu samping: batu kapur + ambang emas
    // Bingkai berdiri DI LUAR bukaan (lebar jalan tetap SD.f1 − SD.f0); sumbu s = tebal dinding, sumbu f = sepanjang dinding.
    // REVISI v23 (GLITCH PINTU KANAN-KIRI SINGGASANA): muka dalam kusen dulu SEBIDANG dengan ujung dinding bata
    //  (f = SD.f0 / SD.f1) & alas ambang sebidang dengan dasar dinding di atas pintu → bata & batu kapur berkedip
    //  bergantian. Kini kusen menonjol 3 cm ke dalam bukaan & ambang 3 cm di bawah dinding → tidak ada muka sebidang.
    for (const e of [SD.f0 - 0.47, SD.f1 + 0.47])
      B.box("lime", e, sd * (H - WT / 2), FL, WT + 0.5, SD.h - 0.03, 1.0);
    B.box(
      "lime",
      (SD.f0 + SD.f1) / 2,
      sd * (H - WT / 2),
      FL + SD.h - 0.03,
      WT + 0.6,
      1.0,
      SD.f1 - SD.f0 + 2.0,
    );
    B.box(
      "gold",
      (SD.f0 + SD.f1) / 2,
      sd * (H - WT / 2),
      FL + SD.h + 0.96,
      WT + 0.7,
      0.2,
      SD.f1 - SD.f0 + 2.2,
    );
  }
  // --- fasad luar: penopang, panel glasir, jendela, lis lazuardi-emas & gerigi
  const faces: [number, number][] = [
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (const [nf, ns] of faces) {
    const n = 7,
      span = H * 2 - 6,
      step = span / n;
    for (let k = 0; k <= n; k++) {
      const u = -span / 2 + k * step;
      if (nf === 0 && u > SD.f0 - 1 && u < SD.f1 + 1) continue;
      B.face("brick", 0, 0, nf, ns, u, H + 0.25, FL, 1.3, PL.h - 2, 0.5, 0xe6d2c6);
    }
    for (let k = 0; k < n; k++) {
      const u = -span / 2 + (k + 0.5) * step;
      if (nf === 0 && u > SD.f0 - 2.5 && u < SD.f1 + 2.5) continue;
      if (k % 2 === 0) {
        B.face("glaze", 0, 0, nf, ns, u, H + 0.06, FL + 3, step - 1.8, PL.h - 6.5, 0.14);
        B.face("gold", 0, 0, nf, ns, u, H + 0.1, FL + PL.h - 3.5, step - 1.5, 0.14, 0.14);
        B.face("gold", 0, 0, nf, ns, u, H + 0.1, FL + 2.86, step - 1.5, 0.14, 0.14);
      } else {
        const tf = -ns,
          ts = nf;
        win(nf * (H + 0.05) + tf * u, ns * (H + 0.05) + ts * u, FL + 6, 0.9, 2.2, nf, ns);
        B.face("sand", 0, 0, nf, ns, u, H + 0.08, FL + 5.8, 1.5, 0.22, 0.3);
      }
    }
  }
  B.box("gold", PL.f0 + (PL.f1 - PL.f0) / 2, 0, FL + PL.h - 2.75, H * 2 + 0.7, 0.16, H * 2 + 0.7);
  B.box("lapis", 0, 0, FL + PL.h - 2.6, H * 2 + 0.5, 1.4, H * 2 + 0.5);
  B.box("gold", 0, 0, FL + PL.h - 1.2, H * 2 + 0.7, 0.25, H * 2 + 0.7);
  // alas sandstone di kaki dinding luar (hanya keliling — lantai aula tetap tepat di FL)
  B.box("sand", PL.f0 - 0.2, 0, FL - 0.2, H * 2 + 0.4, 1.0, 0.4, 0xf8ecd8);
  // Alas samping dipotong di depan pintu samping agar tidak menjadi ambang setinggi lutut.
  for (const sd of [-1, 1]) {
    B.box(
      "sand",
      (PL.f0 - 0.2 + SD.f0 - 1) / 2,
      sd * (H + 0.2),
      FL - 0.2,
      0.4,
      1.0,
      SD.f0 - 1 - (PL.f0 - 0.2),
      0xf8ecd8,
    );
    B.box(
      "sand",
      (SD.f1 + 1 + PL.f1 + 0.2) / 2,
      sd * (H + 0.2),
      FL - 0.2,
      0.4,
      1.0,
      PL.f1 + 0.2 - (SD.f1 + 1),
      0xf8ecd8,
    );
  }
  // --- MENARA SUDUT (6 × 6 m)
  const fireAt: [number, number, number][] = [];
  for (const ef of [PL.f0, PL.f1])
    for (const es of [PL.s0, PL.s1]) {
      const HT = PL.h + 6;
      B.box("brick", ef, es, FL - 0.3, 6, HT + 0.3, 6);
      B.box("sand", ef, es, FL - 0.3, 6.4, 1.2, 6.4);
      for (const e of [-1, 1]) {
        B.box("glaze", ef + e * 3.02, es, FL + 4, 0.08, HT - 9, 2.6);
        B.box("glaze", ef, es + e * 3.02, FL + 4, 2.6, HT - 9, 0.08);
      }
      B.box("gold", ef, es, FL + HT - 4.4, 6.5, 0.16, 6.5);
      B.box("lapis", ef, es, FL + HT - 4.2, 6.3, 1.4, 6.3);
      B.box("sand", ef, es, FL + HT - 2.8, 6.5, 0.5, 6.5, 0xfff0dc);
      B.box("gold", ef, es, FL + HT - 2.3, 6.4, 0.18, 6.4);
      for (let k = -1; k <= 1; k++)
        for (const sd of [-1, 1]) {
          B.box("sand", ef + k * 2.1, es + sd * 2.75, FL + HT, 0.6, 1.3, 0.55);
          B.box("sand", ef + sd * 2.75, es + k * 2.1, FL + HT, 0.55, 1.3, 0.6);
        }
      fireAt.push([ef, es, FL + HT + 0.7]);
    }
  // --- MUKA DEPAN TERBUKA: tiang batu kapur bergalur + balok ambang berpita lazuardi & roset emas
  for (const s of PL.front) B.column(PL.f1 - 0.9, s, FL, PL.h - 3.4, 0.82);
  B.box("brick", PL.f1 - 0.9, 0, FL + PL.h - 3.4, H * 2, 3.4, 1.8);
  B.box("glaze", PL.f1 + 0.02, 0, FL + PL.h - 3.0, H * 2 - 1, 1.3, 0.1);
  B.box("gold", PL.f1 + 0.05, 0, FL + PL.h - 1.55, H * 2 - 1, 0.3, 0.16);
  for (let k = 0; k < 19; k++) {
    const s = -H + 1.8 + k * ((H * 2 - 3.6) / 18);
    B.geo("lime", sph(0.34, 12, 6), 0xffffff, PL.f1 + 0.1, s, FL + PL.h - 2.35, ROT, [1, 1, 0.3]);
    B.geo("gold", sph(0.14, 8, 6), 0xffffff, PL.f1 + 0.18, s, FL + PL.h - 2.35, ROT, [1, 1, 0.5]);
  }
  // --- SERAMBI bertiang + atap ambang
  {
    const PF = PL.porch.f,
      half = Math.max(...PL.porch.s) + 2;
    for (const s of PL.porch.s) B.column(PF, s, FL, PL.h - 3.4, 0.72);
    const yL = FL + PL.h - 3.4;
    B.box("brick", PF, 0, yL, half * 2, 1.8, 2.0);
    B.box("glaze", PF + 1.02, 0, yL + 0.4, half * 2 - 1, 1.0, 0.08);
    B.box("gold", PF + 1.05, 0, yL + 1.5, half * 2 - 0.6, 0.25, 0.14);
    B.box("brick", (PL.f1 + PF) / 2 + 0.4, 0, FL + PL.h - 1.6, half * 2, 0.7, PF - PL.f1 + 1.6);
    B.box(
      "gold",
      (PL.f1 + PF) / 2 + 0.4,
      0,
      FL + PL.h - 0.9,
      half * 2 + 0.4,
      0.3,
      PF - PL.f1 + 2.0,
    );
  }
  // --- LAMASSU: banteng bersayap berkepala manusia (batu kapur, mahkota emas) di kiri-kanan pintu
  for (const sd of [-1, 1]) {
    const fc = PL.f1 + 1.9,
      sc = sd * (PL.door + 1.6);
    B.box("glaze", fc, sc, FL, 1.6, 0.7, 3.4);
    B.box("gold", fc, sc, FL + 0.7, 1.7, 0.12, 3.5);
    B.box("lime", fc - 0.2, sc, FL + 1.5, 1.15, 1.35, 2.6);
    for (const lf of [-1, 1])
      for (const ls of [-1, 1])
        B.box("lime", fc - 0.2 + lf * 0.95, sc + ls * 0.38, FL + 0.82, 0.35, 0.75, 0.35, 0xf0e8dc);
    for (const ws of [-1, 1])
      for (let q = 0; q < 4; q++) {
        const g = new THREE.BoxGeometry(0.1, 0.32, 2.6 - q * 0.35);
        g.rotateX(-0.42);
        B.geo(
          q % 2 ? "gold" : "lime",
          g,
          0xffffff,
          fc - 0.55 - q * 0.05,
          sc + ws * 0.62,
          FL + 2.3 + q * 0.33,
        );
      }
    B.geo("lime", sph(0.42, 12, 10), 0xffffff, fc + 1.25, sc, FL + 3.0);
    B.geo("bronze", new THREE.BoxGeometry(0.62, 0.7, 0.32), 0xffffff, fc + 1.45, sc, FL + 2.55);
    B.geo("gold", cyl(0.38, 0.42, 0.62, 14), 0xffffff, fc + 1.22, sc, FL + 3.55);
  }
  B.build(group);
  for (const [ef, es, y] of fireAt) {
    const [x, , z] = P(ef, es, 0);
    addFire(group, anim, x, y, z, 1.8, true);
  }

  // --- ATAP aula + MAHKOTA EMAS (disembunyikan saat kamera di dalam aula)
  const roof = new THREE.Group();
  roof.name = "uruk-hall-roof";
  const R = new Bld(detail);
  const yR = FL + PL.h;
  R.box("brick", 0, 0, yR, H * 2 + 1.0, 1.0, H * 2 + 1.0);
  R.box("gold", 0, 0, yR + 1.0, H * 2 + 1.4, 0.3, H * 2 + 1.4);
  R.box("sand", 0, 0, yR + 1.3, H * 2 + 0.6, 0.5, H * 2 + 0.6, 0xfff0dc);
  // REVISI v28: balok cedar polos di bawah pelat atap DIHAPUS — dulu menjorok sampai 0.58 m di bawah atap dan menembus /
  //  berkedip dengan PLAFON COFFERED interior (lazuardi + emas, lihat buildThroneHallInterior). Dari dalam aula kini hanya
  //  plafon berpanel yang terlihat; pelat atap bata tetap menutup dari luar.
  // mahkota: paviliun batu kapur bertiang + atap piramida emas bertingkat + suar
  const C = W.ZIG.crown,
    y0 = yR + 1.8;
  R.box("sand", 0, 0, y0, C.half * 2 + 1, 0.8, C.half * 2 + 1);
  R.box("glaze", 0, 0, y0 + 0.8, C.half * 2 - 1.2, 6.4, C.half * 2 - 1.2);
  for (const e of [-1, 1])
    for (let k = -2; k <= 2; k++) {
      R.column(e * (C.half - 0.6), k * ((C.half - 0.6) / 2), y0 + 0.8, 6.6, 0.4);
      if (Math.abs(k) < 2)
        R.column(k * ((C.half - 0.6) / 2), e * (C.half - 0.6), y0 + 0.8, 6.6, 0.4);
    }
  R.box("gold", 0, 0, y0 + 7.4, C.half * 2 + 0.8, 0.5, C.half * 2 + 0.8);
  R.box("lapis", 0, 0, y0 + 7.9, C.half * 2, 0.6, C.half * 2);
  R.geo(
    "gold",
    new THREE.ConeGeometry(C.half * 0.95, C.top - (y0 + 8.5), 4, 1),
    0xffffff,
    0,
    0,
    (C.top + y0 + 8.5) / 2,
    [0, CITY_ROT + PI / 4, 0],
  );
  R.geo("gold", sph(0.8, 14, 12), 0xfff2b0, 0, 0, C.top + 0.4);
  R.build(roof);
  {
    const [x, , z] = P(0, 0, 0);
    addFire(roof, anim, x, C.top + 0.9, z, 3.2, true);
  }
  group.add(roof);
  return roof;
}

/** INTERIOR aula singgasana (hanya dibangun saat Jelajah Uruk) */
export function buildThroneHallInterior(
  group: THREE.Group,
  anim: ((t: number) => void)[],
  detail: number,
) {
  const B = new Bld(detail),
    L: THREE.BufferGeometry[] = [],
    r = rng(70707);
  const PL = W.PALACE,
    FL = PL.floorY,
    H = PL.half,
    inF0 = PL.f0 + PL.wall,
    inS = H - PL.wall;
  const box = (f: number, s: number, y0: number, ws: number, h: number, df: number, col: number) =>
    put(L, new THREE.BoxGeometry(ws, h, df), col, P(f, s, y0 + h / 2), ROT);
  // --- lantai: paving sandstone berpola + MOZAIK geometris di tengah
  // REVISI v24 (GLITCH LANTAI AULA): dulu permukaan lantai aula SEBIDANG PERSIS dengan puncak bata teras 3 (y = FL)
  //  → seluruh lantai ruang singgasana berkedip bata-merah/paving (z-fighting). Kini lantai paving 4 cm DI ATAS bata.
  B.box("pave", 0, 0, FL - 0.36, H * 2 - 0.2, 0.4, H * 2 - 0.2);
  {
    const tex = mosaicTexture();
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(inS * 2 - 4, PL.f1 - inF0 - 4),
      new THREE.MeshLambertMaterial({
        map: tex,
        // warna sandstone hangat (bukan putih polos)
        color: tex ? 0xd9c29c : 0xc8a878,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    m.rotation.order = "YXZ";
    m.rotation.set(-PI / 2, CITY_ROT, 0);
    m.position.set(...P((PL.f1 + inF0) / 2, 0, FL + 0.055));
    group.add(m);
  }
  // --- karpet kerajaan merah berbingkai emas dari pintu ke undakan
  const d0 = PL.dais.f[0]!;
  // REVISI v22 (GLITCH WARNA): dulu lapisan karpet hanya berselisih 5 mm → berkedip (z-fighting) saat kamera bergerak.
  //  Kini tiap lapis berjarak ≥ 3 cm (bingkai emas → karpet merah → medali emas).
  box((PL.f1 + d0) / 2, 0, FL + 0.02, 5.2, 0.06, PL.f1 - d0, 0xd8a83a);
  box((PL.f1 + d0) / 2, 0, FL + 0.02, 4.4, 0.1, PL.f1 - d0 - 0.4, 0x8a1c1c);
  for (let k = 0; k < 9; k++) box(d0 + 2 + k * 3.6, 0, FL + 0.02, 1.6, 0.14, 1.6, 0xd9a83a);
  // --- UNDAKAN RENDAH (2 × 0.3 m) batu kapur bertepi emas & muka lazuardi
  PL.dais.f.forEach((df, i) => {
    const h = PL.dais.step * (i + 1),
      len = df - inF0,
      w = PL.dais.s * 2 - i * 0.8;
    B.box("sand", (inF0 + df) / 2, 0, FL, w, h, len, i % 2 ? 0xffffff : 0xf0e0c8);
    B.box("gold", df - 0.06, 0, FL + h - 0.06, w + 0.04, 0.08, 0.14);
    B.box("glaze", df + 0.03, 0, FL + 0.03, w - 0.1, h - 0.12, 0.06); // REVISI v22: tidak sebidang dengan muka undakan
  });
  box(
    (inF0 + PL.dais.f[1]!) / 2 + 0.6,
    0,
    FL + 0.62,
    6.2,
    0.04,
    PL.dais.f[1]! - inF0 - 1.2,
    0x8a1c1c,
  );
  // --- 10 TIANG LAZUARDI (aula utama) & pilaster
  for (const [f, s] of PL.cols) B.column(f, s, FL, PL.h - 0.6, 0.78, "lapis");
  // --- dinding dalam: dado batu kapur, pita glasir, FRIEZE RELIEF singa & banteng, lis lazuardi-emas
  const inner: [number, number, number, number, number][] = [
    // nf, ns, d (jarak muka dalam dari pusat), u0, u1
    // REVISI v23 (GLITCH PINTU AULA): dulu d = −inF0 (= +20) → dado & pita dinding BELAKANG tergambar di muka DEPAN aula,
    //  menjadi tembok setinggi 2.4 m yang menutup pintu masuk singgasana. Kini d = inF0 (muka dalam dinding belakang).
    [1, 0, inF0, -inS, inS], // dinding belakang (menghadap +f)
    [0, 1, -inS, PL.f0 + PL.wall, PL.f1],
    [0, -1, -inS, PL.f0 + PL.wall, PL.f1],
  ];
  for (const [nf, ns, d, u0, u1] of inner) {
    // muka dalam dinding samping: u sepanjang f (tangen dari normal (0, ±1) = (∓1, 0) → u = ∓f)
    const segs: [number, number][] =
      nf === 0
        ? [
            // REVISI v23: dado/pita berhenti SEBELUM kusen pintu samping (dulu menembus kusen → tepi berkedip)
            [u0, W.SIDE_DOOR.f0 - 1.05],
            [W.SIDE_DOOR.f1 + 1.05, u1 - 1],
          ]
        : [[u0, u1]];
    for (const [a, b] of segs) {
      const w = b - a,
        mid = (a + b) / 2;
      const uu = nf === 0 ? -ns * mid : mid; // konversi koordinat f/s ke u muka
      B.face("lime", 0, 0, nf, ns, uu, d + 0.08, FL, w, 1.3, 0.16);
      B.face("gold", 0, 0, nf, ns, uu, d + 0.17, FL + 1.3, w, 0.12, 0.06);
      B.face("glaze", 0, 0, nf, ns, uu, d + 0.08, FL + 1.42, w, 1.0, 0.12);
      if (!(nf === 1)) {
        const n = Math.max(1, Math.floor(w / 6.4)),
          pw = w / n;
        for (let k = 0; k < n; k++) {
          const um = a + (k + 0.5) * pw,
            ux = nf === 0 ? -ns * um : um;
          B.relief(
            k % 2 ? "reliefB" : "relief",
            0,
            0,
            nf,
            ns,
            ux,
            d + 0.12,
            FL + 3.4,
            pw - 0.3,
            3.1,
            (k + (ns > 0 ? 1 : 0)) % 2 === 0,
          );
        }
        B.face("sand", 0, 0, nf, ns, uu, d + 0.1, FL + 3.1, w, 0.3, 0.2);
        B.face("sand", 0, 0, nf, ns, uu, d + 0.1, FL + 6.55, w, 0.3, 0.2);
      }
      B.face("lapis", 0, 0, nf, ns, uu, d + 0.08, FL + PL.h - 2.4, w, 1.2, 0.16);
      B.face("gold", 0, 0, nf, ns, uu, d + 0.17, FL + PL.h - 1.2, w, 0.2, 0.1);
    }
  }
  // --- dinding belakang: relief kerajaan besar & cakram matahari emas di atas singgasana
  for (const sd of [-1, 1])
    B.relief(
      sd > 0 ? "relief" : "reliefB",
      0,
      0,
      1,
      0,
      sd * 13.5,
      inF0 + 0.12,
      FL + 3.4,
      6.2,
      3.1,
      sd < 0,
    );
  {
    const f = inF0 + 0.2,
      y = FL + 11.6;
    B.geo("gold", new THREE.TorusGeometry(3.4, 0.22, 8, 48), 0xffffff, f, 0, y, ROT);
    B.geo("gold", new THREE.TorusGeometry(2.2, 0.14, 8, 40), 0xffffff, f, 0, y, ROT);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TAU;
      B.geo(
        "gold",
        new THREE.BoxGeometry(0.16, 1.1, 0.08),
        0xffffff,
        f + 0.02,
        Math.cos(a) * 2.8,
        y + Math.sin(a) * 2.8,
        [0, CITY_ROT, a + PI / 2],
      );
    }
    B.geo("gold", sph(1.1, 16, 12), 0xfff0b0, f + 0.05, 0, y, ROT, [1, 1, 0.25]);
    // sayap cakram (simbol kerajaan)
    for (const sd of [-1, 1])
      for (let q = 0; q < 4; q++)
        B.geo(
          "gold",
          new THREE.BoxGeometry(2.6 - q * 0.4, 0.22, 0.08),
          0xffffff,
          f + 0.03,
          sd * (4.6 + q * 0.2),
          y - 0.3 - q * 0.32,
          [0, CITY_ROT, sd * 0.12],
        );
  }
  // --- BALDAKIN emas-lazuardi di atas singgasana (rendah, proporsional)
  {
    const tf = PL.throne.f,
      top = FL + PL.dais.step * PL.dais.f.length + 4.6;
    for (const df of [-2.0, 2.2])
      for (const ds of [-3.6, 3.6]) {
        const y0 = W.palaceDaisY(tf + df, ds);
        B.geo("bronze", cyl(0.17, 0.21, top - y0, 12), 0xffffff, tf + df, ds, (top + y0) / 2);
        B.geo("gold", cyl(0.32, 0.32, 0.25, 12), 0xffffff, tf + df, ds, y0 + 0.12);
        B.geo("gold", cyl(0.3, 0.22, 0.3, 12), 0xffffff, tf + df, ds, top - 0.15);
      }
    B.box("gold", tf + 0.1, 0, top, 8.0, 0.35, 5.0);
    B.box("lapis", tf + 0.1, 0, top + 0.35, 8.3, 0.4, 5.3);
    B.box("gold", tf + 0.1, 0, top + 0.75, 7.6, 0.2, 4.6);
    for (let k = -3; k <= 3; k++) B.box("glaze", tf + 2.62, k * 1.1, top - 0.45, 0.9, 0.45, 0.06);
  }
  // --- TAMAN DALAM: bak tanaman sandstone + semak berbunga + kurma kecil
  for (const [f, s] of PL.planters) {
    B.box("sand", f, s, FL, 2.2, 0.9, 2.6, 0xfff0dc);
    B.box("glaze", f, s, FL + 0.55, 2.26, 0.22, 2.66);
    B.box("gold", f, s, FL + 0.9, 2.3, 0.08, 2.7);
    B.geo("plant", sph(1.0, 9, 7), 0xffffff, f, s, FL + 1.5, Z, [1.1, 0.7, 1.3]);
    for (let k = 0; k < 6; k++)
      put(
        L,
        sph(0.12, 6, 5),
        r() < 0.5 ? 0xe84a7a : 0xf6e070,
        P(f + (r() - 0.5) * 1.8, s + (r() - 0.5) * 1.4, FL + 1.7 + r() * 0.4),
      );
    // REVISI GLITCH AULA: dulu pohon palem 3–4 m di pot ini — pelepahnya menembus dinding samping & kusen pintu samping
    //  (terlihat "bolong" di samping singgasana). Kini cemara hias ramping (Ø < pot) + rumpun papirus, tetap dalam pot.
    for (const [df, h, rr] of [
      [0, 2.7, 0.62],
      [0.55, 1.9, 0.42],
      [-0.55, 1.7, 0.38],
    ] as const) {
      put(L, cone(rr, h, 12), 0x2f6a2c, P(f + df, s, FL + 1.2 + h / 2));
      put(L, cone(rr * 0.72, h * 0.7, 10), 0x3f8a3a, P(f + df, s, FL + 1.45 + h * 0.45));
    }
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU,
        pf = f + Math.cos(a) * 0.75,
        ps = s + Math.sin(a) * 0.55;
      put(L, cyl(0.02, 0.025, 1.1, 4), 0x5a8a3a, P(pf, ps, FL + 1.5));
      put(L, cone(0.16, 0.28, 6), 0x7aa64a, P(pf, ps, FL + 2.15), [PI, 0, 0]);
    }
  }
  // --- PATUNG SINGA EMAS di sudut belakang
  for (const [f, s] of PL.statues) B.lion(f, s, FL, 1, 0.6);
  // --- GUCI KERAJAAN (terakota & perunggu) di sepanjang dinding
  const amph = new THREE.LatheGeometry(
    [
      [0.05, 0],
      [0.28, 0.05],
      [0.46, 0.4],
      [0.5, 0.8],
      [0.34, 1.2],
      [0.18, 1.4],
      [0.24, 1.55],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    16,
  );
  // REVISI v25 (GLITCH SAMPING SINGGASANA): guci dulu berdiri TEPAT di tepi undakan (|s| = 8) → setengah terkubur di
  //  undakan, setengah melayang. Kini di lantai aula 1.4 m di luar undakan.
  for (const [f, s] of [
    [-19, -9.4],
    [-19, 9.4],
    [-19, -19],
    [-19, 19],
    [6, -19.6],
    [6, 19.6],
    [12, -19.6],
    [12, 19.6],
  ] as [number, number][]) {
    B.geo(r() < 0.5 ? "bronze" : "brick", amph.clone(), 0xffffff, f, s, FL);
    B.geo("gold", new THREE.TorusGeometry(0.47, 0.04, 6, 18), 0xffffff, f, s, FL + 0.8, [
      PI / 2,
      0,
      0,
    ]);
  }
  amph.dispose();
  // --- PLAFON AULA SINGGASANA: langit-langit kayu cedar berkasetan (coffered) — panel lazuardi, roset emas,
  //  lis batu kapur keliling & 4 lampu gantung perunggu. Atap luar disembunyikan saat kamera di dalam aula,
  //  jadi plafon inilah yang terlihat dari dalam (dulu kosong → langit tembus pandang di atas singgasana).
  {
    const yR = FL + PL.h,
      c0 = inF0,
      c1 = PL.f1 - 1.85,
      cs = inS;
    // REVISI v28: PLAFON COFFERED HD Mesopotamia — pelat dasar LAZUARDI, rusuk kayu cedar bersalut EMAS, tiap kaset
    //  berbingkai emas dengan panel GLASIR biru & ROSET BINTANG 8 SUDUT emas di tengah, lis batu kapur + pita emas keliling,
    //  dan lampu gantung perunggu BERAPI hangat. Semua lapis berjarak ≥ 3 cm (tanpa z-fighting) dan seluruhnya ≥ 5 cm
    //  di bawah pelat atap luar (atap luar disembunyikan saat kamera di dalam aula).
    B.box("lapis", (c0 + c1) / 2, 0, yR - 0.2, cs * 2, 0.15, c1 - c0, 0xb8c8ff);
    const nF = 10,
      nS = 10,
      dF = (c1 - c0) / nF,
      dS = (cs * 2) / nS;
    for (let k = 0; k <= nF; k++) {
      const f = c0 + k * dF;
      B.box("cedar", f, 0, yR - 0.95, cs * 2, 0.73, 0.42, 0xa8724a);
      B.box("gold", f, 0, yR - 1.0, cs * 2 - 0.1, 0.06, 0.5);
    }
    for (let k = 0; k <= nS; k++) {
      const sc = -cs + k * dS;
      B.box("cedar", (c0 + c1) / 2, sc, yR - 0.91, 0.4, 0.68, c1 - c0, 0x9a6a44);
      B.box("gold", (c0 + c1) / 2, sc, yR - 0.97, 0.48, 0.05, c1 - c0 - 0.1);
    }
    const star = (f: number, sc: number, y: number, size: number, k: PK, rot: number) =>
      B.geo(k, new THREE.BoxGeometry(size, 0.03, size), 0xffffff, f, sc, y, [0, CITY_ROT + rot, 0]);
    for (let i = 0; i < nF; i++)
      for (let j = 0; j < nS; j++) {
        const f = c0 + (i + 0.5) * dF,
          sc = -cs + (j + 0.5) * dS;
        // bingkai emas (pelat lebar) → panel glasir lazuardi lebih kecil 3 cm di bawahnya
        B.box("gold", f, sc, yR - 0.27, dS - 0.55, 0.04, dF - 0.55);
        B.box("glaze", f, sc, yR - 0.33, dS - 0.95, 0.03, dF - 0.95);
        // roset bintang 8 sudut: dua bujur sangkar emas berselisih 45° (beda tinggi 3 cm) + kelopak & pusat bulat
        const sz = Math.min(dS, dF) * 0.42;
        star(f, sc, yR - 0.385, sz, "gold", 0);
        star(f, sc, yR - 0.415, sz, "gold", PI / 4);
        star(f, sc, yR - 0.445, sz * 0.55, "lapis", PI / 8);
        B.geo("gold", sph(0.15, 10, 8), 0xfff2b0, f, sc, yR - 0.5);
      }
    // lis batu kapur + pita emas di pertemuan dinding & plafon
    for (const sd of [-1, 1]) {
      B.box("sand", (c0 + c1) / 2, sd * (cs - 0.25), yR - 1.55, 0.5, 0.55, c1 - c0, 0xfff0dc);
      B.box("gold", (c0 + c1) / 2, sd * (cs - 0.5), yR - 1.66, 0.1, 0.1, c1 - c0 - 0.2);
    }
    B.box("sand", c0 + 0.25, 0, yR - 1.55, cs * 2 - 1, 0.55, 0.5, 0xfff0dc);
    B.box("gold", c0 + 0.5, 0, yR - 1.66, cs * 2 - 1.2, 0.1, 0.1);
    // lampu gantung perunggu (rantai + mangkuk emas) BERAPI — aksen cahaya obor hangat di bawah plafon
    for (const f of [-6, 4, 14])
      for (const sc of [-5, 5]) {
        B.geo("bronze", cyl(0.04, 0.04, 3.2, 6), 0xffffff, f, sc, yR - 2.6);
        B.geo("bronze", cyl(0.55, 0.25, 0.4, 14), 0xffffff, f, sc, yR - 4.4);
        B.geo("gold", new THREE.TorusGeometry(0.56, 0.05, 6, 18), 0xffffff, f, sc, yR - 4.2, [
          PI / 2,
          0,
          0,
        ]);
        const [lx, , lz] = P(f, sc, 0);
        addFire(group, anim, lx, yR - 4.05, lz, 0.9, true);
      }
  }
  B.build(group);
  group.add(new THREE.Mesh(merge(L), lam()));

  // --- PERMADANI SUTRA merah-emas berayun (shader gelombang, ujung atas terpaku)
  const ttex = tapestryTexture();
  const tapU = { uT: { value: 0 } };
  const tapMat = new THREE.MeshLambertMaterial({
    map: ttex,
    color: ttex ? 0xffffff : 0x8e1620,
    side: THREE.DoubleSide,
  });
  tapMat.onBeforeCompile = (sh) => {
    sh.uniforms["uT"] = tapU.uT;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uT;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      { float w = 1.0 - uv.y; w = w * w; float ph = modelMatrix[3][0] * 0.3 + modelMatrix[3][2] * 0.2;
        transformed.z += (sin(uT * 1.4 + position.x * 0.9 + position.y * 0.7 + ph) * 0.09 + sin(uT * 2.7 + position.y * 1.3 + ph) * 0.04) * w; }`,
      );
  };
  const rodMat = new THREE.MeshStandardMaterial({
    color: 0xe8bc58,
    metalness: 0.9,
    roughness: 0.3,
  });
  const tap = (f: number, s: number, th: number, w: number, h: number, top: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 10, 16), tapMat);
    m.position.set(...P(f, s, top - h / 2));
    m.rotation.y = yawL(th);
    group.add(m);
    const rod = new THREE.Mesh(cyl(0.07, 0.07, w + 0.6, 8), rodMat);
    rod.position.set(...P(f, s, top + 0.05));
    rod.rotation.set(0, yawL(th), PI / 2, "YXZ");
    group.add(rod);
  };
  tap(inF0 + 0.3, 0, 0, 7.5, 6.4, FL + 8.8);
  for (const sd of [-1, 1])
    for (const f of [-8, 8, 15])
      tap(f, sd * (inS - 0.3), sd > 0 ? -PI / 2 : PI / 2, 2.6, 5.4, FL + 13.2);
  for (const sd of [-1, 1]) tap(PL.f1 - 0.2, sd * 15.5, 0, 2.2, 7.5, FL + PL.h - 3.5);
  // --- ANGLO DUPA emas berkaki tiga: api + asap dupa naik berliuk
  const smokeTex = softTexture();
  const smoke: { s: THREE.Sprite; x: number; z: number; y: number; ph: number }[] = [];
  {
    const BB = new Bld(detail);
    for (const [f, s] of PL.braziers) {
      const [x, , z] = P(f, s, 0);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * TAU;
        BB.K.add(
          "bronze",
          cyl(0.05, 0.07, 1.6, 6),
          0xffffff,
          [x + Math.cos(a) * 0.32, FL + 0.75, z + Math.sin(a) * 0.32],
          [Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22],
        );
        BB.K.add("gold", sph(0.09, 6, 5), 0xffffff, [
          x + Math.cos(a) * 0.5,
          FL + 0.06,
          z + Math.sin(a) * 0.5,
        ]);
      }
      BB.K.add(
        "gold",
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.05, 0),
            new THREE.Vector2(0.45, 0.1),
            new THREE.Vector2(0.62, 0.38),
            new THREE.Vector2(0.66, 0.46),
            new THREE.Vector2(0.58, 0.46),
          ],
          20,
        ),
        0xffffff,
        [x, FL + 1.45, z],
      );
      BB.K.add(
        "gold",
        new THREE.TorusGeometry(0.62, 0.05, 6, 24),
        0xffffff,
        [x, FL + 1.9, z],
        [PI / 2, 0, 0],
      );
      addFire(group, anim, x, FL + 1.8, z, 1.1, true);
      for (let k = 0; k < 3; k++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: smokeTex,
            color: 0xb8aea0,
            transparent: true,
            opacity: 0,
            depthWrite: false,
          }),
        );
        sp.userData["fire"] = true;
        group.add(sp);
        smoke.push({ s: sp, x, z, y: FL + 2.4, ph: k / 3 + f * 0.1 });
      }
    }
    BB.build(group);
  }
  anim.push((t) => {
    tapU.uT.value = t;
    for (const m of smoke) {
      const u = (t * 0.16 + m.ph) % 1;
      m.s.position.set(
        m.x + Math.sin(t * 0.7 + m.ph * 9) * 0.5 * u,
        m.y + u * 6.5,
        m.z + Math.cos(t * 0.6 + m.ph * 7) * 0.5 * u,
      );
      const sc = 0.7 + u * 2.6;
      m.s.scale.set(sc, sc, 1);
      m.s.material.opacity = Math.sin(u * PI) * 0.22;
    }
  });
}