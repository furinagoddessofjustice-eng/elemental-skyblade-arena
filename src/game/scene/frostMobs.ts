import * as THREE from "three";
import { PB, box, cone, crystal, cyl, sph, type V3 } from "./builders";
import { taper } from "./heroKit";

/**
 * REVISI Lantai 1-25 — MOB KROCO HD (Zona Es / hutan salju seram).
 * Setiap mob dirakit dari beberapa BAGIAN (badan, kepala, lengan, kaki, sayap, rahang) yang masing-masing
 * di-render sebagai InstancedMesh sendiri dan diputar pada sendinya tiap frame — jadi gerakannya hidup
 * (melangkah, mengayun lengan, kepala berkedut, rahang membuka, sayap mengepak) tanpa menambah draw call per musuh.
 *
 * kind 0 = Lendir Bangkai Beku, 1 = Ghoul Salju (Draugr), 3 = Kelelawar Mayat Es, 4 = Troll Es Liar, 5 = Dukun Roh Rusa.
 */
export type FrostPart = { lit: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null; pivot: V3 };
const Z: V3 = [0, 0, 0];
const PI = Math.PI, TAU = PI * 2;

// palet bersama: dingin, pucat, bernuansa mayat
const BONE = 0xe4e2d6, BONE2 = 0xb5b2a2, DARK = 0x07080c, EYE = 0x8ff6ff, EYE_RED = 0xff3a30, GUM = 0x5a1424, ICE = 0xa9e6ff, FROST = 0xe6f2fb, IRON = 0x353c48;

function part(pivot: V3, fn: (pb: PB) => void): FrostPart {
  const pb = new PB();
  fn(pb);
  return { lit: pb.geometry("lit"), glow: pb.geometry("glow"), pivot };
}
/** helai bulu/kain runcing */
function strand(pb: PB, a: V3, dir: V3, len: number, r: number, c: number) {
  const L = Math.hypot(dir[0], dir[1], dir[2]) || 1;
  const d: V3 = [dir[0] / L, dir[1] / L, dir[2] / L];
  pb.add(taper([a, [a[0] + d[0] * len * 0.5, a[1] + d[1] * len * 0.5 - len * 0.08, a[2] + d[2] * len * 0.5], [a[0] + d[0] * len, a[1] + d[1] * len - len * 0.2, a[2] + d[2] * len]], r, 0.004, 8, 5), c);
}
function teeth(pb: PB, n: number, w: number, y: number, z: number, len: number, down: number) {
  for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - 0.5 : 0; pb.aim(cone(0.018, len * (i === 1 || i === n - 2 ? 1.6 : 1), 5), BONE, [u * w, y, z - Math.abs(u) * w * 0.4], [0, down, 0.12]); }
}

// ───────────────────────── 0 · LENDIR BANGKAI BEKU ─────────────────────────
function oozeParts(): FrostPart[] {
  const B1 = 0x1f3c5c, B2 = 0x2f5f86, B3 = 0x6fb0d8;
  const body = part(Z, (pb) => {
    pb.add(sph(0.56, 22, 16), B1, [0, 0.42, 0], Z, [1.05, 0.78, 1.05])
      .add(sph(0.44, 20, 14), B2, [0, 0.5, -0.05], Z, [1.0, 0.8, 1.0])
      .add(sph(0.6, 22, 12), B1, [0, 0.12, 0], Z, [1.12, 0.25, 1.12])
      .add(sph(0.2, 14, 10), B3, [-0.18, 0.72, 0.12], Z, [1, 0.6, 1]);                   // kilau lendir
    // tengkorak beku yang terperangkap di dalam lendir, setengah menyembul
    pb.add(sph(0.2, 16, 12), BONE, [0.06, 0.66, 0.22], Z, [1, 0.9, 1.05])
      .add(sph(0.055, 10, 8), DARK, [0.0, 0.67, 0.39]).add(sph(0.055, 10, 8), DARK, [0.13, 0.67, 0.39])
      .add(box(0.03, 0.05, 0.03), DARK, [0.065, 0.6, 0.41]);
    // tulang rusuk & tangan mayat mencuat dari lendir
    for (let i = 0; i < 3; i++) pb.add(taper([[-0.35 + i * 0.05, 0.3, -0.25 + i * 0.12], [-0.5 + i * 0.05, 0.5, -0.2 + i * 0.12], [-0.52, 0.66 - i * 0.04, -0.1 + i * 0.1]], 0.025, 0.012, 10, 6), BONE2);
    for (let f = 0; f < 4; f++) pb.add(taper([[0.42, 0.45, -0.15], [0.55, 0.62 + f * 0.03, -0.18 + f * 0.05], [0.6, 0.72 + f * 0.04, -0.2 + f * 0.07]], 0.018, 0.006, 8, 5), BONE);
    // duri es di punggung
    for (let i = 0; i < 6; i++) { const a = i * 1.1 + 2.2; pb.aim(crystal(0.05, 0.28 + (i % 3) * 0.09, 5, 0.2), i % 2 ? ICE : FROST, [Math.cos(a) * 0.3, 0.75, Math.sin(a) * 0.3 - 0.1], [Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5 - 0.3]); }
    // empat mata bercahaya tidak simetris + rahang atas penuh taring es
    ([[-0.22, 0.6, 0.42, 0.05], [-0.08, 0.7, 0.44, 0.035], [0.26, 0.56, 0.42, 0.045], [0.33, 0.68, 0.36, 0.03]] as const).forEach(([x, y, z, r]) =>
      pb.add(sph(r + 0.02, 10, 8), DARK, [x, y, z - 0.01]).add(sph(r, 10, 8), EYE, [x, y, z + 0.01], Z, 1, "glow"));
    teeth(pb, 7, 0.5, 0.36, 0.5, 0.11, -1);
    pb.add(box(0.56, 0.04, 0.16), GUM, [0, 0.39, 0.46]);
  });
  const jaw = part([0, 0.36, 0.3], (pb) => {
    pb.add(sph(0.3, 16, 10), B1, [0, -0.08, 0.1], Z, [1.0, 0.35, 0.8])
      .add(box(0.48, 0.035, 0.14), GUM, [0, -0.02, 0.16]);
    teeth(pb, 6, 0.42, 0.0, 0.2, 0.09, 1);
  });
  return [body, jaw];
}

// ───────────────────────── 1 · GHOUL SALJU (DRAUGR) ─────────────────────────
function ghoulParts(): FrostPart[] {
  const SK = 0x8d9ba8, SK2 = 0x6b7884, CL = 0x3a302c, CL2 = 0x5a4a40, WD = 0x4a3a2c;
  const torso = part([0, 0.74, 0], (pb) => {
    // badan kurus membungkuk, rusuk menonjol, jubah bulu compang-camping
    pb.add(taper([[0, 0, 0], [0, 0.26, 0.06], [0, 0.5, 0.14]], 0.17, 0.22, 14, 10), SK)
      .add(sph(0.22, 14, 10), SK, [0, 0.5, 0.12], Z, [1.25, 0.8, 0.85])
      .add(sph(0.16, 12, 8), SK2, [0, 0.02, 0], Z, [1.2, 0.7, 0.9]);
    for (let i = 0; i < 4; i++) pb.add(box(0.3 - i * 0.03, 0.022, 0.03), SK2, [0, 0.38 - i * 0.07, 0.25 - i * 0.012], [0.25, 0, 0]);
    pb.add(sph(0.3, 14, 10), CL, [0, 0.52, 0.0], Z, [1.25, 0.55, 1.0]);                 // mantel bulu di bahu
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; if (Math.sin(a) > 0.75) continue; strand(pb, [Math.cos(a) * 0.32, 0.52, Math.sin(a) * 0.26], [Math.cos(a) * 0.3, -1, Math.sin(a) * 0.3], 0.55 + (i % 3) * 0.12, 0.05, i % 2 ? CL2 : CL); }
    pb.add(box(0.4, 0.08, 0.28), IRON, [0, 0.02, 0.01]);                                // sabuk berkarat
    for (let i = 0; i < 5; i++) strand(pb, [(i - 2) * 0.08, 0.0, 0.14], [0, -1, 0.1], 0.32, 0.035, CL2);   // cawat kain
    for (let i = 0; i < 4; i++) pb.aim(crystal(0.03, 0.14, 5, 0.2), ICE, [(i - 1.5) * 0.15, 0.6, -0.12], [(i - 1.5) * 0.3, 0.8, -0.6]); // embun beku di bahu
  });
  const head = part([0, 1.3, 0.14], (pb) => {
    pb.add(sph(0.17, 18, 14), SK, [0, 0.1, 0.04], Z, [0.92, 1.05, 1.0])
      .add(sph(0.11, 14, 10), SK2, [0, 0.0, 0.13], Z, [0.9, 0.7, 0.9])                  // tulang pipi cekung
      .add(sph(0.048, 10, 8), DARK, [0.065, 0.12, 0.17], Z, [1.1, 0.8, 0.6]).add(sph(0.048, 10, 8), DARK, [-0.065, 0.12, 0.17], Z, [1.1, 0.8, 0.6])
      .add(sph(0.018, 8, 6), EYE, [0.065, 0.12, 0.2], Z, 1, "glow").add(sph(0.018, 8, 6), EYE, [-0.065, 0.12, 0.2], Z, 1, "glow")
      .add(box(0.16, 0.025, 0.05), DARK, [0.0, 0.21, 0.17], [0.3, 0, 0])               // alis menukik
      .add(box(0.03, 0.05, 0.04), DARK, [0, 0.06, 0.2])                                  // hidung busuk berlubang
      .add(box(0.16, 0.05, 0.04), GUM, [0, -0.02, 0.17]);
    teeth(pb, 6, 0.14, -0.01, 0.19, 0.05, -1);
    teeth(pb, 5, 0.12, -0.06, 0.18, 0.04, 1);
    // rambut putih panjang kusut + mahkota tanduk rusa patah
    for (let i = 0; i < 12; i++) { const a = PI * 0.15 + (i / 11) * PI * 0.7; strand(pb, [Math.cos(a) * 0.15, 0.2, -Math.sin(a) * 0.12], [Math.cos(a) * 0.4, -1, -Math.sin(a) * 0.5], 0.5 + (i % 3) * 0.1, 0.03, i % 2 ? FROST : 0xc8d2da); }
    for (const s of [1, -1]) pb.add(taper([[s * 0.1, 0.22, 0], [s * 0.2, 0.36, -0.03], [s * 0.24, 0.48, 0.02]], 0.022, 0.006, 10, 6), BONE2)
      .add(taper([[s * 0.19, 0.34, -0.03], [s * 0.28, 0.4, 0]], 0.012, 0.004, 6, 4), BONE2);
  });
  const arm = (s: 1 | -1) => part([s * 0.27, 1.2, 0.1], (pb) => {
    pb.add(taper([[0, 0, 0], [s * 0.04, -0.24, 0.02], [s * 0.03, -0.46, 0.08]], 0.055, 0.04, 10, 8), SK)
      .add(sph(0.045, 8, 6), SK2, [s * 0.03, -0.46, 0.08]);
    for (let f = 0; f < 4; f++) pb.add(taper([[s * 0.03 + (f - 1.5) * 0.02, -0.48, 0.1], [s * 0.03 + (f - 1.5) * 0.03, -0.58, 0.16], [s * 0.03 + (f - 1.5) * 0.03, -0.64, 0.24]], 0.012, 0.003, 6, 4), f === 0 ? SK2 : 0x1c2028); // kuku hitam panjang
    if (s === -1) {
      // tombak kayu berujung bongkah es tajam
      pb.add(cyl(0.022, 0.022, 1.7, 6), WD, [s * 0.03, -0.5, 0.25], [PI / 2 - 0.15, 0, 0])
        .aim(crystal(0.06, 0.42, 5, 0.22), ICE, [s * 0.03, -0.38, 1.08], [0, 0.15, 1])
        .add(box(0.05, 0.05, 0.08), IRON, [s * 0.03, -0.39, 0.95], [-0.15, 0, 0]);
      for (let k = 0; k < 3; k++) strand(pb, [s * 0.03, -0.4, 0.92], [0.1 * k, -1, 0], 0.18, 0.012, 0x7a2a2a); // pita merah lusuh
    }
  });
  const leg = (s: 1 | -1) => part([s * 0.12, 0.74, 0], (pb) => {
    pb.add(taper([[0, 0, 0], [0, -0.32, 0.06], [0, -0.66, -0.02]], 0.07, 0.045, 10, 8), SK)
      .add(box(0.1, 0.06, 0.24), SK2, [0, -0.7, 0.06]);
    for (let k = 0; k < 3; k++) pb.add(box(0.12, 0.03, 0.12), CL2, [0, -0.2 - k * 0.14, 0.02], [0.1, k * 0.5, 0]); // balutan kain
  });
  return [torso, head, arm(-1), arm(1), leg(-1), leg(1)];
}

// ───────────────────────── 3 · KELELAWAR MAYAT ES ─────────────────────────
function batParts(): FrostPart[] {
  const F = 0x2a2e3c, F2 = 0x434a5e, M = 0x5b5f78, MB = 0x262a38;
  const body = part(Z, (pb) => {
    pb.add(sph(0.22, 16, 12), F, [0, 0, 0], Z, [0.9, 0.85, 1.3])
      .add(sph(0.16, 16, 12), F2, [0, 0.1, 0.24], Z, [1, 0.95, 0.95])
      .add(sph(0.06, 10, 8), 0x8a5a6a, [0, 0.08, 0.38], Z, [1.2, 0.8, 0.8])             // hidung babi berkerut
      .add(sph(0.04, 8, 6), DARK, [0.075, 0.16, 0.36]).add(sph(0.04, 8, 6), DARK, [-0.075, 0.16, 0.36])
      .add(sph(0.026, 8, 6), EYE_RED, [0.075, 0.16, 0.38], Z, 1, "glow").add(sph(0.026, 8, 6), EYE_RED, [-0.075, 0.16, 0.38], Z, 1, "glow")
      .add(box(0.14, 0.03, 0.04), GUM, [0, 0.0, 0.34]);
    teeth(pb, 4, 0.11, -0.01, 0.36, 0.07, -1);
    for (const s of [1, -1]) pb.aim(cone(0.07, 0.3, 5), F2, [s * 0.1, 0.26, 0.18], [s * 0.4, 1, -0.2]).aim(cone(0.035, 0.22, 4), 0x8a5a6a, [s * 0.1, 0.26, 0.2], [s * 0.4, 1, -0.2]);
    for (let i = 0; i < 8; i++) strand(pb, [Math.sin(i) * 0.12, 0.08, 0.05 - i * 0.04], [Math.sin(i) * 0.4, 0.4, -1], 0.22, 0.03, FROST); // bulu berembun
    pb.add(taper([[0, -0.02, -0.25], [0, -0.06, -0.5], [0, 0.0, -0.72]], 0.04, 0.006, 10, 6), F)
      .aim(crystal(0.04, 0.2, 4, 0.2), ICE, [0, 0.0, -0.72], [0, 0.2, -1]);
    for (const s of [1, -1]) for (let k = 0; k < 3; k++) pb.add(taper([[s * 0.06, -0.15, -0.08], [s * 0.07 + (k - 1) * 0.02, -0.26, -0.04], [s * 0.07 + (k - 1) * 0.03, -0.3, 0.04]], 0.012, 0.003, 6, 4), 0x16181e); // cakar kaki
  });
  const wing = (s: 1 | -1) => part([s * 0.16, 0.06, 0], (pb) => {
    const tips: V3[] = [[s * 0.95, 0.25, -0.05], [s * 0.85, -0.1, -0.25], [s * 0.6, -0.3, -0.38], [s * 0.3, -0.25, -0.42]];
    pb.add(taper([[0, 0, 0], [s * 0.3, 0.12, 0.05], [s * 0.5, 0.2, 0.0]], 0.04, 0.025, 10, 6), F);
    tips.forEach((tp) => pb.add(taper([[s * 0.5, 0.2, 0.0], [(tp[0] + s * 0.5) / 2, (tp[1] + 0.2) / 2 + 0.03, tp[2] / 2], tp], 0.018, 0.004, 8, 4), MB));
    // membran: segitiga tebal di antara tulang jari (sedikit sobek dengan kristal es)
    const pts: V3[] = [[0, 0, 0], [s * 0.5, 0.2, 0], ...tips, [s * 0.08, -0.1, -0.2]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[0]!, b = pts[i]!, c = pts[i + 1]!;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(12), 2));
      g.computeVertexNormals();
      pb.add(g, i % 2 ? M : 0x4c5068);
    }
    pb.aim(cone(0.025, 0.14, 4), BONE, [s * 0.5, 0.22, 0.02], [s * 0.3, 1, 0.3])
      .aim(crystal(0.03, 0.18, 4, 0.2), ICE, [s * 0.85, -0.1, -0.25], [s, -0.5, -0.3]);
  });
  // kita perlu tiga bagian yang semuanya bersumbu sama: badan + dua sayap
  return [body, wing(-1), wing(1)];
}

// ───────────────────────── 4 · TROLL ES LIAR ─────────────────────────
function trollParts(): FrostPart[] {
  const F = 0xd8e2ea, F2 = 0xa8b6c4, F3 = 0x7d8c9c, SK = 0x3a4656, SK2 = 0x2a3442, TUSK = 0xefe8d4;
  const torso = part([0, 1.1, 0], (pb) => {
    pb.add(sph(0.72, 22, 16), F, [0, 0.55, 0.18], Z, [1.15, 0.95, 0.95])                // punggung bungkuk besar
      .add(sph(0.55, 18, 14), F2, [0, 0.05, 0], Z, [1.1, 0.85, 0.95])
      .add(sph(0.44, 18, 12), SK, [0, 0.35, 0.62], Z, [1.0, 1.0, 0.45])                // dada kulit gelap berbekas luka
      .add(box(0.04, 0.42, 0.02), 0x7a2a3a, [0.15, 0.4, 0.82], [0, 0, 0.5]).add(box(0.04, 0.32, 0.02), 0x7a2a3a, [0.24, 0.38, 0.8], [0, 0, 0.5]);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; strand(pb, [Math.cos(a) * 0.78, 0.55 - r * 0.45, Math.sin(a) * 0.7 + 0.15], [Math.cos(a) * 0.5, -1, Math.sin(a) * 0.5], 0.45, 0.09, (i + r) % 3 ? F : F3); }
    for (let i = 0; i < 6; i++) pb.aim(crystal(0.1, 0.45 + (i % 3) * 0.2, 6, 0.2), i % 2 ? ICE : FROST, [(i - 2.5) * 0.18, 1.1, -0.15 - Math.abs(i - 2.5) * 0.04], [(i - 2.5) * 0.25, 1, -0.5], 1, i % 3 ? "lit" : "glow");
    pb.add(cyl(0.05, 0.05, 1.1, 6), IRON, [0, 0.3, 0.3], [0.3, 0, 1.0]);              // rantai/tali tulang menyilang
    for (let k = 0; k < 4; k++) pb.add(sph(0.07, 8, 6), BONE, [-0.35 + k * 0.23, 0.12 + k * 0.08, 0.75 - Math.abs(k - 1.5) * 0.08]); // kalung tengkorak kecil
  });
  const head = part([0, 1.95, 0.48], (pb) => {
    pb.add(sph(0.36, 18, 14), F, [0, 0.1, -0.05], Z, [1.1, 0.95, 1.0])
      .add(sph(0.3, 16, 12), SK, [0, 0.0, 0.16], Z, [1.0, 0.9, 0.75])
      .add(box(0.5, 0.1, 0.16), SK2, [0, 0.16, 0.3], [-0.2, 0, 0])                        // alis menonjol
      .add(sph(0.05, 10, 8), DARK, [0.11, 0.08, 0.36], Z, [1.2, 0.7, 0.6]).add(sph(0.05, 10, 8), DARK, [-0.11, 0.08, 0.36], Z, [1.2, 0.7, 0.6])
      .add(sph(0.026, 8, 6), EYE, [0.11, 0.08, 0.39], Z, 1, "glow").add(sph(0.026, 8, 6), EYE, [-0.11, 0.08, 0.39], Z, 1, "glow")
      .add(sph(0.16, 14, 10), SK2, [0, -0.1, 0.36], Z, [1.3, 0.6, 0.6])                  // moncong lebar
      .add(box(0.28, 0.07, 0.06), GUM, [0, -0.18, 0.42]);
    teeth(pb, 6, 0.24, -0.15, 0.44, 0.06, -1);
    for (const s of [1, -1]) pb.aim(cone(0.05, 0.26, 6), TUSK, [s * 0.15, -0.2, 0.4], [s * 0.3, 1, 0.3])           // taring babi hutan mencuat ke atas
      .add(taper([[s * 0.22, 0.25, -0.05], [s * 0.42, 0.4, -0.15], [s * 0.5, 0.62, -0.05], [s * 0.42, 0.78, 0.08]], 0.06, 0.012, 12, 8), 0x9ab4c8); // tanduk melengkung
    for (let i = 0; i < 10; i++) strand(pb, [(i - 4.5) * 0.06, 0.4, -0.1], [(i - 4.5) * 0.1, 0.3, -1], 0.4, 0.05, i % 2 ? F : F2);
  });
  const arm = (s: 1 | -1) => part([s * 0.82, 1.78, 0.12], (pb) => {
    pb.add(sph(0.3, 14, 10), F, [0, 0, 0], Z, [1, 1, 1])
      .add(taper([[0, 0, 0], [s * 0.12, -0.5, 0.05], [s * 0.1, -1.05, 0.15]], 0.24, 0.17, 12, 10), F2)
      .add(sph(0.24, 14, 10), SK, [s * 0.1, -1.2, 0.18], Z, [1.1, 0.9, 1.15]);          // kepalan raksasa
    for (let i = 0; i < 6; i++) strand(pb, [s * 0.2, -0.2 - i * 0.14, -0.05], [s * 0.6, -0.5, -0.6], 0.32, 0.06, i % 2 ? F : F3);
    for (let c = 0; c < 3; c++) pb.aim(cone(0.035, 0.18, 5), 0x14181e, [s * 0.1 + (c - 1) * 0.08, -1.3, 0.36], [0, -0.4, 1]);
    pb.aim(crystal(0.08, 0.32, 5, 0.2), ICE, [s * 0.18, -1.12, 0.2], [s, 0.2, 0.3]).aim(crystal(0.06, 0.24, 5, 0.2), FROST, [s * 0.05, -1.05, 0.0], [s * 0.3, 0.4, -1]);
  });
  const leg = (s: 1 | -1) => part([s * 0.36, 1.05, 0], (pb) => {
    pb.add(taper([[0, 0, 0], [s * 0.04, -0.5, 0.05], [0, -0.9, 0.0]], 0.3, 0.2, 12, 10), F2)
      .add(sph(0.24, 12, 10), SK, [0, -0.98, 0.1], Z, [1.1, 0.5, 1.4]);
    for (let c = 0; c < 3; c++) pb.aim(cone(0.04, 0.16, 5), 0x14181e, [(c - 1) * 0.1, -1.02, 0.38], [0, -0.3, 1]);
    for (let i = 0; i < 6; i++) strand(pb, [Math.cos(i) * 0.25, -0.2 - (i % 3) * 0.15, Math.sin(i) * 0.2], [Math.cos(i) * 0.4, -1, Math.sin(i) * 0.4], 0.35, 0.07, i % 2 ? F : F3);
  });
  return [torso, head, arm(-1), arm(1), leg(-1), leg(1)];
}

// ───────────────────────── 5 · DUKUN ROH RUSA ─────────────────────────
function shamanParts(): FrostPart[] {
  const R = 0x232a38, R2 = 0x3a4458, R3 = 0x141820, SK = 0x9aa6b4, FUR = 0x5a4e46, WD = 0x3e3228;
  const robe = part(Z, (pb) => {
    pb.add(taper([[0, 0.35, 0], [0, 0.85, 0.02], [0, 1.35, 0.06]], 0.4, 0.2, 18, 10), R)
      .add(sph(0.3, 16, 12), FUR, [0, 1.32, 0.0], Z, [1.3, 0.55, 1.05]);                   // mantel bulu bahu
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; strand(pb, [Math.cos(a) * 0.36, 0.45, Math.sin(a) * 0.36], [Math.cos(a) * 0.25, -1, Math.sin(a) * 0.25], 0.5 + (i % 3) * 0.18, 0.07, i % 2 ? R2 : R3); } // jubah robek menjuntai melayang
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; strand(pb, [Math.cos(a) * 0.36, 1.32, Math.sin(a) * 0.3], [Math.cos(a) * 0.4, -1, Math.sin(a) * 0.4], 0.32, 0.05, FUR); }
    // jimat tulang & rune bercahaya di dada
    for (let k = 0; k < 5; k++) pb.add(cone(0.025, 0.1, 5), BONE, [(k - 2) * 0.07, 1.05 - Math.abs(k - 2) * 0.03, 0.27], [PI, 0, 0]);
    // rune spiral roh (bukan simbol agama): tiga garis bersudut membentuk mata rusa
    pb.add(box(0.03, 0.16, 0.02), EYE, [-0.05, 0.82, 0.33], [0.1, 0, 0.45], 1, "glow").add(box(0.03, 0.16, 0.02), EYE, [0.05, 0.82, 0.33], [0.1, 0, -0.45], 1, "glow")
      .add(box(0.025, 0.1, 0.02), EYE, [0, 0.72, 0.335], [0.1, 0, 0], 1, "glow");
    for (let k = 0; k < 4; k++) pb.add(sph(0.04, 8, 6), EYE, [Math.cos(k * 1.57) * 0.5, 0.25, Math.sin(k * 1.57) * 0.5], Z, 1, "glow"); // api roh di bawah jubah
  });
  const head = part([0, 1.42, 0.04], (pb) => {
    pb.add(sph(0.2, 14, 10), R3, [0, 0.12, -0.04], Z, [1.1, 1.15, 1.1])                   // tudung gelap
      // topeng TENGKORAK RUSA: moncong panjang, rongga mata kosong bercahaya
      .add(sph(0.15, 16, 12), BONE, [0, 0.12, 0.1], Z, [0.85, 0.95, 1.0])
      .add(taper([[0, 0.08, 0.15], [0, 0.0, 0.3], [0, -0.06, 0.42]], 0.09, 0.045, 12, 8), BONE)
      .add(sph(0.045, 10, 8), DARK, [0.06, 0.15, 0.22], Z, [1.1, 1.2, 0.6]).add(sph(0.045, 10, 8), DARK, [-0.06, 0.15, 0.22], Z, [1.1, 1.2, 0.6])
      .add(sph(0.02, 8, 6), EYE, [0.06, 0.15, 0.25], Z, 1, "glow").add(sph(0.02, 8, 6), EYE, [-0.06, 0.15, 0.25], Z, 1, "glow")
      .add(box(0.02, 0.03, 0.02), DARK, [0.02, -0.04, 0.43]).add(box(0.02, 0.03, 0.02), DARK, [-0.02, -0.04, 0.43]);
    teeth(pb, 4, 0.06, -0.08, 0.4, 0.035, -1);
    // tanduk rusa bercabang lebar
    for (const s of [1, -1]) {
      pb.add(taper([[s * 0.08, 0.24, 0.05], [s * 0.2, 0.45, -0.02], [s * 0.36, 0.62, -0.08], [s * 0.5, 0.82, -0.04]], 0.026, 0.008, 12, 6), BONE2);
      ([[0.18, 0.42, -0.02, 0.24, 0.6, 0.08], [0.3, 0.56, -0.07, 0.3, 0.8, 0.02], [0.42, 0.7, -0.07, 0.6, 0.78, -0.1]] as const).forEach(([x0, y0, z0, x1, y1, z1]) =>
        pb.add(taper([[s * x0, y0, z0], [s * x1, y1, z1]], 0.014, 0.004, 8, 4), BONE2));
      for (let k = 0; k < 2; k++) pb.add(sph(0.025, 6, 5), ICE, [s * (0.28 + k * 0.14), 0.52 + k * 0.17, -0.06], Z, 1, "glow"); // kristal tergantung
    }
  });
  const staffArm = part([0.3, 1.3, 0.05], (pb) => {
    pb.add(taper([[0, 0, 0], [0.05, -0.22, 0.08], [0.06, -0.42, 0.2]], 0.07, 0.05, 10, 8), R2)
      .add(sph(0.05, 8, 6), SK, [0.06, -0.44, 0.22])
      .add(cyl(0.025, 0.03, 2.0, 6), WD, [0.08, -0.25, 0.26])
      // ujung tongkat: tengkorak kecil dikelilingi tulang & kristal es bercahaya
      .add(sph(0.08, 10, 8), BONE, [0.08, 0.78, 0.26])
      .add(sph(0.02, 6, 5), DARK, [0.11, 0.79, 0.33]).add(sph(0.02, 6, 5), DARK, [0.05, 0.79, 0.33])
      .aim(crystal(0.07, 0.36, 6, 0.25), EYE, [0.08, 0.86, 0.26], [0, 1, 0], 1, "glow");
    for (let k = 0; k < 4; k++) { const a = k * 1.57; pb.add(taper([[0.08, 0.7, 0.26], [0.08 + Math.cos(a) * 0.14, 0.86, 0.26 + Math.sin(a) * 0.14], [0.08 + Math.cos(a) * 0.1, 1.02, 0.26 + Math.sin(a) * 0.1]], 0.014, 0.004, 6, 4), BONE2); }
    for (let k = 0; k < 3; k++) strand(pb, [0.08, 0.66, 0.26], [Math.cos(k * 2) * 0.3, -1, Math.sin(k * 2) * 0.3], 0.3, 0.015, 0x7a2a2a);
  });
  const castArm = part([-0.3, 1.3, 0.05], (pb) => {
    pb.add(taper([[0, 0, 0], [-0.05, -0.22, 0.08], [-0.06, -0.42, 0.2]], 0.07, 0.05, 10, 8), R2)
      .add(sph(0.045, 8, 6), SK, [-0.06, -0.44, 0.22]);
    for (let f = 0; f < 4; f++) pb.add(taper([[-0.06 + (f - 1.5) * 0.02, -0.46, 0.24], [-0.06 + (f - 1.5) * 0.035, -0.56, 0.32], [-0.06 + (f - 1.5) * 0.04, -0.6, 0.42]], 0.012, 0.003, 6, 4), 0x1c2028);
    pb.add(sph(0.06, 8, 6), EYE, [-0.06, -0.58, 0.36], Z, 1, "glow");                       // bola api roh di telapak
  });
  return [robe, head, staffArm, castArm];
}

export function buildFrostMobParts(): Record<0 | 1 | 3 | 4 | 5, FrostPart[]> {
  return { 0: oozeParts(), 1: ghoulParts(), 3: batParts(), 4: trollParts(), 5: shamanParts() };
}

/** Induk tiap bagian (−1 = melekat langsung ke akar mob). Kepala/lengan ikut condong bersama badan. */
export const FROST_PARENTS: Record<0 | 1 | 3 | 4 | 5, number[]> = { 0: [-1, 0], 1: [-1, 0, 0, 0, -1, -1], 3: [-1, 0, 0], 4: [-1, 0, 0, 0, -1, -1], 5: [-1, 0, 0, 0] };

/** Skala visual per jenis (kelelawar dibuat lebih besar agar siluet sayapnya terbaca). */
export const FROST_SCALE: Record<number, number> = { 0: 1, 1: 1.1, 3: 1.5, 4: 1, 5: 1.05 };

type MobLike = { anim: number; wind: number; id: number; freezeT: number; hitT: number };
/**
 * Pose sendi per bagian (radian). Ditulis ke `out` tanpa alokasi.
 * Gerakan dibuat tidak kaku: langkah berayun, kepala berkedut acak, rahang membuka saat ancang-ancang serangan.
 */
export function poseFrostPart(kind: number, part: number, e: MobLike, t: number, out: THREE.Euler) {
  out.set(0, 0, 0);
  if (e.freezeT > 0) return;
  const ph = e.anim * 9 + e.id * 1.37, w = e.wind > 0 ? 1 : 0, jitter = Math.sin(t * 17 + e.id * 3.1) > 0.93 ? Math.sin(t * 61 + e.id) * 0.35 : 0;
  if (kind === 0) {
    if (part === 1) out.x = 0.25 + Math.max(0, Math.sin(t * 3 + e.id)) * 0.35 + w * 0.6;  // rahang menganga lapar
    return;
  }
  if (kind === 1) {
    const s = Math.sin(ph);
    switch (part) {
      case 0: out.x = 0.35 + w * 0.25; out.z = Math.sin(ph) * 0.06; out.y = Math.sin(ph * 0.5) * 0.08; break;   // membungkuk, bahu terayun
      case 1: out.x = -0.25 + jitter * 0.6 - w * 0.2; out.z = jitter + Math.sin(t * 2.3 + e.id) * 0.12; out.y = Math.sin(t * 1.1 + e.id) * 0.35; break; // kepala berkedut miring
      case 2: out.x = w ? -1.2 + Math.min(1, e.wind * 3) * 0.3 : -0.3 + s * 0.45; break;  // tombak: tarik ke belakang lalu tusuk
      case 3: out.x = w ? -1.4 : -0.2 - s * 0.55; out.z = 0.15; break;                   // cakar terayun mencakar
      case 4: out.x = -s * 0.6 - 0.35; break;
      case 5: out.x = s * 0.6 - 0.35; break;
    }
    return;
  }
  if (kind === 3) {
    const f = Math.sin(t * 16 + e.id) * 0.75;
    if (part === 0) { out.x = Math.sin(t * 4 + e.id) * 0.15 + w * 0.5; return; }
    out.z = (part === 1 ? 1 : -1) * f; out.y = (part === 1 ? 1 : -1) * Math.cos(t * 16 + e.id) * 0.15;
    return;
  }
  if (kind === 4) {
    const s = Math.sin(e.anim * 5.5 + e.id);
    switch (part) {
      case 0: out.x = 0.25 - w * 0.25; out.z = s * 0.1; out.y = s * 0.12; break;
      case 1: out.x = -0.2 - w * 0.35 + jitter * 0.3; out.y = Math.sin(t * 0.9 + e.id) * 0.4; out.z = s * 0.08; break;
      case 2: out.x = w ? -2.6 : -0.15 + s * 0.6; out.z = w ? 0.3 : 0.1; break;           // mengangkat kedua tinju untuk menghantam
      case 3: out.x = w ? -2.6 : -0.15 - s * 0.6; out.z = w ? -0.3 : -0.1; break;
      case 4: out.x = -s * 0.45; break;
      case 5: out.x = s * 0.45; break;
    }
    return;
  }
  if (kind === 5) {
    switch (part) {
      case 0: out.z = Math.sin(t * 1.6 + e.id) * 0.06; out.x = Math.sin(t * 1.2 + e.id) * 0.05; break;
      case 1: out.y = Math.sin(t * 0.8 + e.id) * 0.5; out.z = Math.sin(t * 1.7 + e.id) * 0.18 + jitter * 0.5; out.x = w * -0.3; break; // kepala menoleh pelan, sesekali patah miring
      case 2: out.x = w ? -1.0 : -0.25 + Math.sin(t * 1.5 + e.id) * 0.1; out.z = 0.1; break;   // mengangkat tongkat saat merapal
      case 3: out.x = w ? -1.5 : -0.5 + Math.sin(t * 2.2 + e.id) * 0.25; out.z = -0.2 + Math.sin(t * 3 + e.id) * 0.15; break;
    }
  }
}