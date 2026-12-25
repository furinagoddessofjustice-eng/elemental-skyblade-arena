// Kit hero "HD": tubuh anime proporsional (leher, siku, lutut), wajah anime detail, dan helper geometri halus.
// Dipakai oleh heroes.ts untuk Ghost, Ali, Anastasya, Rinnedottir, Capitano dan Pierro.
import * as THREE from "three";
import { PB, sph, box, cone, type V3 } from "./builders";

const TAU = Math.PI * 2;
const Z: V3 = [0, 0, 0];

/** Bentuk putar halus dari profil [radius, y] (pinggang, dada, rok, kerah...). phi0/phiLen untuk sisi terbuka (0 = depan). */
export function lathe(prof: readonly (readonly [number, number])[], seg = 22, phi0 = 0, phiLen = TAU) {
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), seg, phi0, phiLen);
  g.computeVertexNormals();
  return g;
}
/** Tabung halus meruncing (r0 → r1) mengikuti titik-titik kurva: rambut, tali, ekor, tanduk. */
export function taper(points: readonly V3[], r0: number, r1: number, seg = 14, sides = 10) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, seg, 1, sides, false);
  const pos = g.getAttribute("position");
  for (let ring = 0; ring <= seg; ring++) {
    const u = ring / seg, c = curve.getPointAt(u), k = r0 + (r1 - r0) * u;
    for (let j = 0; j <= sides; j++) {
      const i = ring * (sides + 1) + j;
      pos.setXYZ(i, c.x + (pos.getX(i) - c.x) * k, c.y + (pos.getY(i) - c.y) * k, c.z + (pos.getZ(i) - c.z) * k);
    }
  }
  g.computeVertexNormals();
  return g;
}
/** Kapsul halus (lengan/kaki). */
export const capsule = (r: number, len: number, seg = 14) => new THREE.CapsuleGeometry(r, len, 4, seg);
/** Torus halus (cincin, kerah). */
export const ring = (r: number, t: number, arc = TAU, ts = 32) => new THREE.TorusGeometry(r, t, 10, Math.max(ts, 40), arc);
/** Pelat ber-bevel dari siluet 2D (bilah, pelindung, hiasan) — tepinya membulat, tidak kotak. */
export function plate(pts: readonly (readonly [number, number])[], d: number, bevel = 0.006) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 10 });
  g.translate(0, 0, -d / 2);
  g.computeVertexNormals();
  return g;
}
/** Panel kain melengkung (rok, ekor jas, jubah): lebar w0 di atas → w1 di bawah, cembung ke +Z sebesar `bulge`, tebal tipis. */
export function cloth(w0: number, w1: number, h: number, bulge = 0.05, flare = 0, segW = 10, segH = 8) {
  const g = new THREE.BoxGeometry(1, 1, 0.012, segW, segH, 1);
  const pos = g.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const v = 0.5 - y; // 0 atas → 1 bawah
    const w = w0 + (w1 - w0) * v;
    const X = x * w;
    const bz = bulge * (1 - (2 * x) ** 2) + flare * v * v;
    pos.setXYZ(i, X, -v * h, z + bz);
  }
  g.computeVertexNormals();
  return g;
}

export interface FaceLook {
  eye: number;
  /** warna terang di bagian bawah iris */
  eye2?: number;
  lash?: number;
  brow?: number;
  lip?: number;
  shade?: number;
  female?: boolean;
  /** 0..1 tingkat sipit (1 = tajam/serius) */
  sharp?: number;
  /** pupil vertikal/berbentuk bintang dsb. tidak dipakai — cukup gelap */
  pupil?: number;
  /** REVISI (opsional, hero lain tidak berubah): pita gelap di atas iris agar mata lebih dalam & HD */
  iris3?: number;
  /** REVISI (opsional): bagian bawah iris & kilau bercahaya (mata permata) */
  irisGlow?: boolean;
}
const R = 0.155;
const zOn = (x: number, y: number, k = 0.985) => Math.sqrt(Math.max(0, R * R - x * x - y * y)) * k;
/** Kepala anime: tengkorak + dagu runcing + telinga. `elf` = telinga runcing. */
export function animeSkull(hd: PB, skin: number, elf = false, jaw = 1) {
  hd.add(sph(R, 28, 20), skin, Z, Z, [0.97, 1.0, 0.98])
    .add(sph(0.118, 24, 16), skin, [0, -0.06, 0.03], Z, [0.95 * jaw, 0.86, 0.9]);
  for (const s of [-1, 1]) {
    if (elf) hd.aim(cone(0.028, 0.15, 10), skin, [s * 0.15, 0.0, -0.01], [s, 0.4, -0.35]);
    else hd.add(sph(0.03, 12, 10), skin, [s * 0.148, -0.01, -0.005], Z, [0.45, 1, 0.8]);
  }
  return hd;
}
/** Wajah anime: mata besar berlapis (putih, iris dua warna, pupil, dua kilau), bulu mata, alis, hidung, mulut. */
export function animeFace(fc: PB, o: FaceLook) {
  const lash = o.lash ?? 0x241a22, brow = o.brow ?? lash, sharp = o.sharp ?? 0, f = o.female ?? false;
  const eh = (f ? 0.036 : 0.031) * (1 - sharp * 0.3), ew = f ? 0.03 : 0.029;
  for (const s of [-1, 1]) {
    const x = s * 0.056, y = -0.006, z = zOn(x, y), ry = s * 0.36;
    fc.add(sph(ew, 16, 12), 0xffffff, [x, y, z - 0.008], [0, ry, 0], [1, eh / ew, 0.3])
      .add(sph(0.021, 16, 12), o.eye, [x - s * 0.002, y - 0.002, z - 0.002], [0, ry, 0], [0.95, (eh / ew) * 1.05, 0.3])
      .add(sph(0.014, 14, 10), o.eye2 ?? o.eye, [x - s * 0.002, y - 0.012, z + 0.0005], [0, ry, 0], [1, 0.62, 0.25], o.irisGlow ? "glow" : "lit")
      .add(sph(0.0105, 12, 8), o.pupil ?? 0x101020, [x - s * 0.002, y + 0.001, z + 0.001], [0, ry, 0], [0.9, 1.3, 0.25])
      .add(sph(0.0072, 10, 8), 0xffffff, [x + s * 0.009, y + 0.013, z + 0.003], Z, [1, 1, 0.4], "glow")
      .add(sph(0.0036, 8, 6), 0xffffff, [x - s * 0.01, y - 0.014, z + 0.003], Z, [1, 1, 0.4], "glow")
      // bulu mata atas tebal, ujung luar naik (perempuan) / tajam (laki-laki)
      .add(box(0.066, f ? 0.011 : 0.009, 0.01), lash, [x - s * 0.001, y + eh * 0.95, z - 0.002], [0, ry, s * (-0.14 + sharp * 0.18)])
      .add(box(0.026, 0.008, 0.009), lash, [x + s * 0.034, y + eh * 0.8, z - 0.01], [0, ry, s * (f ? -0.75 : -0.35)])
      .add(box(0.04, 0.004, 0.006), lash, [x + s * 0.004, y - eh * 0.95, z - 0.004], [0, ry, s * 0.08])
      .add(box(0.05, f ? 0.007 : 0.01, 0.008), brow, [x + s * 0.002, y + 0.062 - sharp * 0.008, zOn(x, 0.06) - 0.002], [0, ry, s * (f ? -0.08 : 0.06 + sharp * 0.22)]);
    if (o.iris3 !== undefined) {
      fc.add(sph(0.0205, 16, 12), o.iris3, [x - s * 0.002, y + 0.009, z - 0.0005], [0, ry, 0], [0.97, 0.55, 0.28])
        .add(sph(0.0048, 8, 6), 0xffffff, [x - s * 0.006, y - 0.006, z + 0.0035], Z, [1, 1, 0.4], "glow");
    }
  }
  fc.aim(cone(0.008, 0.024, 8), o.shade ?? 0xd9a48c, [0, -0.04, zOn(0, -0.04) + 0.004], [0, -1, 0.5])
    .add(box(f ? 0.02 : 0.026, 0.0045, 0.006), o.lip ?? 0xb86a62, [0, -0.083, zOn(0, -0.083, 0.95) + 0.01]);
  return fc;
}
export interface BodyLook {
  skin: number;
  top: number;
  arm?: number;
  hand?: number;
  leg: number;
  boot: number;
  female?: boolean;
  /** lebar bahu/otot */
  w?: number;
  /** REVISI (opsional, hero lain tidak berubah): siku & lutut bersendi → lengan bawah/betis bisa ditekuk (gerak tidak kaku). */
  jointed?: boolean;
  /** REVISI (opsional): lebar lengan & bahu sendiri (default = w) → bahu ramping untuk hero perempuan langsing. */
  armW?: number;
  /** REVISI (opsional): pengali lebar pinggang badan perempuan (default 1) → pinggang ramping. */
  waist?: number;
  /** REVISI v46 (opsional, dipakai Firman): ANATOMI NATURAL — tanpa bola sendi menonjol. Bahu, lengan atas, siku,
   *  lengan bawah, paha, lutut & betis dibuat dari profil putar yang menyambung mulus (deltoid → lengan → siku → pergelangan,
   *  paha → lutut → betis → mata kaki), tangan bertelapak + jari, kaki tanpa sepatu bawaan (sepatu dibuat pemakai). */
  natural?: boolean;
  /** REVISI v46 (opsional): warna tangan KIRI (mis. sarung tangan hitam) — default = hand */
  handL?: number;
}
/** Sendi tambahan bila `jointed`: lengan bawah (pangkal di siku, y −0.3) & betis (pangkal di lutut, y −0.43). Urutan [kiri, kanan]. */
export interface Joints { fore: THREE.Group[]; shin: THREE.Group[] }
/** REVISI v27: sendi siku & lutut tiap tubuh bersendi (kunci = torso rig) → dipakai pose kerja/duduk di kota Uruk */
export const JOINTS_OF = new WeakMap<THREE.Object3D, Joints>();
/** Tubuh dasar halus: leher terlihat, dada/pinggang, lengan atas-siku-lengan bawah-tangan, paha-lutut-betis-sepatu. */
export function animeBody(r: { torso: THREE.Object3D; armL: THREE.Object3D; armR: THREE.Object3D; legL: THREE.Object3D; legR: THREE.Object3D }, c: BodyLook): Joints {
  const w0 = c.w ?? 1, f = c.female ?? false;
  let w = c.armW ?? w0;
  const arm = c.arm ?? c.top, hand = c.hand ?? c.skin;
  const torsoProf: [number, number][] = f
    ? [[0.105 * (c.waist ?? 1), -0.02], [0.098 * (c.waist ?? 1), 0.08], [0.11 * (0.5 + (c.waist ?? 1) * 0.5), 0.2], [0.13, 0.3], [0.128, 0.38], [0.12, 0.43], [0.07, 0.47], [0.04, 0.48]]
    : [[0.112, -0.02], [0.112, 0.08], [0.125 * w, 0.2], [0.145 * w, 0.32], [0.148 * w, 0.4], [0.125 * w, 0.45], [0.06, 0.48], [0.04, 0.485]];
  const tp = new PB()
    .add(lathe(torsoProf, 26), c.top, Z, Z, [1, 1, f ? 0.74 : 0.7])
    .add(new THREE.CylinderGeometry(0.039, 0.046, 0.18, 16), c.skin, [0, 0.52, 0.003]);
  if (f) tp.add(sph(0.062, 16, 12), c.top, [0.055, 0.31, 0.06]).add(sph(0.062, 16, 12), c.top, [-0.055, 0.31, 0.06]);
  // REVISI ANATOMI: bahu menyatu ke badan (bukan bola engsel melayang) — otot trapezius melandai dari leher ke bahu
  // + topi bahu (deltoid) tetap di badan yang menutup celah antara badan & pangkal lengan, untuk semua hero.
  const ap = r.armL.position, sx = Math.abs(ap.x) || 0.2, sy = ap.y || 0.44;
  const sh = new PB();
  for (const s of [-1, 1]) {
    if (c.natural) {
      // REVISI v46: trapezius melandai halus dari leher → bahu (tanpa bola bahu); deltoid ikut lengan (lihat di bawah)
      sh.add(taper([[s * 0.03, sy + 0.07, -0.006], [s * (sx * 0.5), sy + 0.045, -0.006], [s * (sx * 0.86), sy + 0.02, -0.002]], 0.04 * w, 0.044 * w, 14, 14), arm);
      continue;
    }
    sh.add(taper([[s * 0.035, sy + 0.06, -0.004], [s * (sx * 0.55), sy + 0.035, -0.004], [s * (sx * 0.92), sy + 0.005, 0]], 0.042 * w, 0.05 * w, 12, 14), arm)
      .add(sph(0.06 * w, 18, 14), arm, [s * (sx * 0.84), sy - 0.004, 0], Z, [1.15, 0.92, f ? 0.82 : 0.88]);
  }
  sh.build(r.torso as THREE.Group);
  tp.build(r.torso as THREE.Group);
  const joints: Joints = { fore: [], shin: [] };
  /** REVISI v46: tangan alami — telapak pipih, 4 jari sedikit menekuk, ibu jari di depan (bukan bola) */
  const handPB = (pb: PB, col: number, sd: number, y: number) => {
    pb.add(sph(0.03, 16, 12), col, [0, y, 0.002], Z, [0.62, 1.3, 1.05])
      .add(sph(0.026, 12, 10), col, [0, y + 0.03, 0.0], Z, [0.7, 0.8, 1.0]);
    for (let i = 0; i < 4; i++) {
      const zz = 0.019 - i * 0.0125, ln = i === 1 ? 0.03 : i === 3 ? 0.022 : 0.027;
      pb.add(capsule(0.0072, ln, 6), col, [-sd * 0.004, y - 0.045 - ln * 0.35, zz], [0.06 - i * 0.04, 0, -sd * 0.22]);
    }
    pb.add(capsule(0.0085, 0.024, 6), col, [-sd * 0.012, y - 0.008, 0.026], [0.7, 0, -sd * 0.5]);
    return pb;
  };
  for (const a of [r.armL, r.armR]) {
    if (c.jointed && c.natural) {
      const sd = a === r.armL ? 1 : -1;
      // lengan atas: deltoid membulat lembut menyatu ke lengan, menyempit ke siku
      new PB()
        .add(lathe([[0.0, 0.06], [0.03, 0.054], [0.046, 0.036], [0.053, 0.008], [0.052, -0.04], [0.047, -0.12], [0.041, -0.21], [0.037, -0.28], [0.036, -0.31]].map((p) => [p[0]! * w, p[1]!] as [number, number]), 22), arm)
        .build(a as THREE.Group);
      const fore = new THREE.Group();
      fore.position.set(0, -0.3, 0);
      a.add(fore);
      // lengan bawah: siku seukuran lengan (tidak menonjol), otot lengan bawah, pergelangan ramping, tangan bertelapak
      handPB(new PB()
        .add(sph(0.0365 * w, 18, 14), arm, [0, 0, 0])
        .add(lathe([[0.0365, 0.0], [0.038, -0.035], [0.037, -0.08], [0.032, -0.16], [0.026, -0.24], [0.024, -0.265]].map((p) => [p[0]! * w, p[1]!] as [number, number]), 22), arm),
        a === r.armL && c.handL !== undefined ? c.handL : hand, sd, -0.3)
        .build(fore);
      joints.fore.push(fore);
      continue;
    }
    if (c.jointed) {
      new PB()
        .add(sph(0.06 * w, 18, 14), arm, [0, -0.01, 0])
        // deltoid: pangkal lengan atas meruncing halus dari bahu (tidak patah dari bola ke tabung)
        .add(new THREE.CylinderGeometry(0.045 * w, 0.059 * w, 0.16, 18), arm, [0, -0.08, 0])
        .add(capsule(0.044 * w, 0.2), arm, [0, -0.15, 0])
        .add(sph(0.042 * w, 16, 12), arm, [0, -0.3, 0])
        .build(a as THREE.Group);
      const fore = new THREE.Group();
      fore.position.set(0, -0.3, 0);
      a.add(fore);
      new PB()
        .add(sph(0.041 * w, 16, 12), arm, [0, 0, 0])
        // siku: pangkal lengan bawah sedikit masuk ke lengan atas agar tekukan tetap menyambung
        .add(new THREE.CylinderGeometry(0.041 * w, 0.032 * w, 0.27, 16), arm, [0, -0.115, 0])
        .add(sph(0.04 * w, 14, 10), hand, [0, -0.3, 0.004], Z, [0.82, 1.15, 0.62])
        .add(capsule(0.012, 0.03, 8), hand, [0.026, -0.28, 0.016], [0.3, 0, -0.6])
        .build(fore);
      joints.fore.push(fore);
      continue;
    }
    new PB()
      .add(sph(0.06 * w, 18, 14), arm, [0, -0.01, 0])
      .add(new THREE.CylinderGeometry(0.045 * w, 0.059 * w, 0.16, 18), arm, [0, -0.08, 0])
      .add(capsule(0.044 * w, 0.2), arm, [0, -0.15, 0])
      .add(sph(0.04 * w, 14, 10), arm, [0, -0.3, 0])
      .add(new THREE.CylinderGeometry(0.04 * w, 0.032 * w, 0.24, 14), arm, [0, -0.43, 0])
      .add(sph(0.04 * w, 14, 10), hand, [0, -0.6, 0.004], Z, [0.82, 1.15, 0.62])
      .add(capsule(0.012, 0.03, 8), hand, [0.026, -0.58, 0.016], [0.3, 0, -0.6])
      .build(a as THREE.Group);
  }
  w = w0;
  for (const l of [r.legL, r.legR]) {
    if (c.jointed && c.natural) {
      // paha: pangkal menyatu ke pinggul, menyempit halus ke lutut; lutut seukuran paha/betis (tidak menonjol)
      new PB()
        .add(lathe([[0.0, 0.05], [0.05, 0.042], [0.075, 0.02], [0.081, -0.02], [0.078, -0.12], [0.068, -0.26], [0.058, -0.38], [0.054, -0.43]].map((p) => [p[0]! * w, p[1]!] as [number, number]), 22), c.leg)
        .add(sph(0.054 * w, 16, 12), c.leg, [0, -0.43, 0.006])
        .build(l as THREE.Group);
      const shin = new THREE.Group();
      shin.position.set(0, -0.43, 0.006);
      l.add(shin);
      // betis: otot betis di belakang, menyempit ke mata kaki (sepatu dibuat oleh hero pemakai)
      new PB()
        .add(lathe([[0.054, 0.0], [0.055, -0.05], [0.056, -0.11], [0.05, -0.2], [0.041, -0.31], [0.035, -0.39], [0.034, -0.42]].map((p) => [p[0]! * w, p[1]!] as [number, number]), 22), c.leg, [0, 0, -0.004])
        .add(sph(0.035, 12, 10), c.boot, [0, -0.42, 0])
        .build(shin);
      joints.shin.push(shin);
      continue;
    }
    if (c.jointed) {
      new PB()
        .add(new THREE.CylinderGeometry(0.078 * w, 0.058 * w, 0.42, 16), c.leg, [0, -0.21, 0])
        .add(sph(0.058 * w, 14, 10), c.leg, [0, -0.43, 0.006])
        .build(l as THREE.Group);
      const shin = new THREE.Group();
      shin.position.set(0, -0.43, 0.006);
      l.add(shin);
      new PB()
        .add(sph(0.056 * w, 14, 10), c.leg, [0, 0, 0])
        .add(new THREE.CylinderGeometry(0.056 * w, 0.04 * w, 0.4, 16), c.leg, [0, -0.21, -0.006])
        .add(sph(0.05, 14, 10), c.boot, [0, -0.445, 0.029], Z, [1, 0.7, 2])
        .add(new THREE.CylinderGeometry(0.048, 0.054, 0.12, 14), c.boot, [0, -0.39, -0.006])
        .build(shin);
      joints.shin.push(shin);
      continue;
    }
    new PB()
      .add(new THREE.CylinderGeometry(0.078 * w, 0.058 * w, 0.42, 16), c.leg, [0, -0.21, 0])
      .add(sph(0.058 * w, 14, 10), c.leg, [0, -0.43, 0.006])
      .add(new THREE.CylinderGeometry(0.056 * w, 0.04 * w, 0.4, 16), c.leg, [0, -0.64, 0])
      .add(sph(0.05, 14, 10), c.boot, [0, -0.875, 0.035], Z, [1, 0.7, 2])
      .add(new THREE.CylinderGeometry(0.048, 0.054, 0.12, 14), c.boot, [0, -0.82, 0])
      .build(l as THREE.Group);
  }
  JOINTS_OF.set(r.torso, joints);
  return joints;
}