import * as THREE from "three";
import { PB, box, cone, crystal, cyl, sph, type V3 } from "./builders";
import { taper } from "./heroKit";

/**
 * REVISI Lantai 26-50 — MOB KROCO HD (Zona Kawah Gunung Berapi).
 * Sama seperti frostMobs.ts: tiap mob dirakit dari beberapa BAGIAN bersendi (maks 6) yang masing-masing satu InstancedMesh,
 * diputar pada sendinya tiap frame — gerak hidup tanpa menambah draw call per musuh.
 *
 * kind 0 = Lendir Magma Tengkorak, 1 = Imp Neraka bertrisula, 3 = Kelelawar Bara, 4 = Ogre Obsidian, 5 = Dukun Api Bertopeng.
 */
export type VolcanoPart = { lit: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null; pivot: V3 };
const Z: V3 = [0, 0, 0];
const PI = Math.PI, TAU = PI * 2;

// palet: basalt hangus, kulit iblis merah tua, lava menyala, tulang kekuningan
const BONE = 0xe8dcc0, BONE2 = 0xb8a888, DARK = 0x080404, LAVA = 0xff4a10, HOT = 0xffc040, EMBER = 0xff7a1c, ASH = 0x2a2422, ASH2 = 0x3e3430, IRON = 0x2c2626, GUM = 0x5a0c10, HORN = 0x1a1414;

function part(pivot: V3, fn: (pb: PB) => void): VolcanoPart {
  const pb = new PB();
  fn(pb);
  return { lit: pb.geometry("lit"), glow: pb.geometry("glow"), pivot };
}
function teeth(pb: PB, n: number, w: number, y: number, z: number, len: number, down: number, col = BONE) {
  for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - 0.5 : 0; pb.aim(cone(0.02, len * (i === 1 || i === n - 2 ? 1.7 : 1), 5), col, [u * w, y, z - Math.abs(u) * w * 0.4], [0, down, 0.12]); }
}
/** Retakan lava bercabang di permukaan (garis menyala). */
function vein(pb: PB, pts: V3[], r = 0.022, col = LAVA) { pb.add(taper(pts, r, r * 0.35, 10, 5), col, Z, Z, 1, "glow"); }
function flameTuft(pb: PB, p: V3, dir: V3, len: number, r: number) {
  pb.aim(cone(r, len, 6), EMBER, p, dir, 1, "glow").aim(cone(r * 0.55, len * 0.7, 6), HOT, [p[0], p[1] + 0.01, p[2]], dir, 1, "glow");
}

// ───────────────────────── 0 · LENDIR MAGMA TENGKORAK ─────────────────────────
function magmaOozeParts(): VolcanoPart[] {
  const C1 = 0x1c1412, C2 = 0x2e201c, M1 = 0xc82a08;
  const body = part(Z, (pb) => {
    // inti lava cair yang berdenyut, dibungkus kerak basalt retak
    pb.add(sph(0.54, 22, 16), M1, [0, 0.42, 0], Z, [1.05, 0.8, 1.05], "glow")
      .add(sph(0.6, 22, 12), LAVA, [0, 0.12, 0], Z, [1.15, 0.24, 1.15], "glow");
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + 0.3, y = 0.35 + (i % 3) * 0.16, r = 0.5 - (i % 3) * 0.08;
      pb.add(box(0.28 + (i % 2) * 0.08, 0.22, 0.08), i % 2 ? C1 : C2, [Math.cos(a) * r, y, Math.sin(a) * r], [0.3 * (i % 3), -a + PI / 2, 0.2]);
    }
    // tengkorak hangus setengah tenggelam di lava, rongga mata menyala
    pb.add(sph(0.21, 16, 12), BONE2, [0.04, 0.68, 0.22], Z, [1, 0.92, 1.05])
      .add(sph(0.058, 10, 8), DARK, [-0.04, 0.69, 0.4]).add(sph(0.058, 10, 8), DARK, [0.12, 0.69, 0.4])
      .add(sph(0.03, 8, 6), HOT, [-0.04, 0.69, 0.43], Z, 1, "glow").add(sph(0.03, 8, 6), HOT, [0.12, 0.69, 0.43], Z, 1, "glow")
      .add(box(0.03, 0.05, 0.03), DARK, [0.04, 0.62, 0.43]);
    teeth(pb, 7, 0.52, 0.36, 0.5, 0.12, -1, BONE2);
    pb.add(box(0.56, 0.05, 0.16), GUM, [0, 0.39, 0.46]);
    // tangan kerangka mencakar keluar dari lava
    for (let f = 0; f < 4; f++) pb.add(taper([[-0.42, 0.42, -0.1], [-0.58, 0.62 + f * 0.03, -0.14 + f * 0.05], [-0.62, 0.76 + f * 0.04, -0.18 + f * 0.07]], 0.02, 0.006, 8, 5), BONE2);
    // semburan api kecil di punggung
    for (let i = 0; i < 5; i++) { const a = i * 1.25 + 2.4; flameTuft(pb, [Math.cos(a) * 0.3, 0.72, Math.sin(a) * 0.3 - 0.1], [Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3 - 0.2], 0.3 + (i % 2) * 0.15, 0.06); }
  });
  const jaw = part([0, 0.36, 0.3], (pb) => {
    pb.add(sph(0.3, 16, 10), C2, [0, -0.08, 0.1], Z, [1.0, 0.35, 0.8])
      .add(box(0.48, 0.04, 0.14), LAVA, [0, -0.02, 0.16], Z, 1, "glow");
    teeth(pb, 6, 0.42, 0.0, 0.2, 0.1, 1, BONE2);
  });
  return [body, jaw];
}

// ───────────────────────── 1 · IMP NERAKA BERTRISULA ─────────────────────────
function impParts(): VolcanoPart[] {
  const SK = 0x8a1a12, SK2 = 0x5a0e0a, SK3 = 0xb8321c, CL = 0x1a1210;
  const torso = part([0, 0.72, 0], (pb) => {
    pb.add(taper([[0, 0, 0], [0, 0.25, 0.05], [0, 0.48, 0.12]], 0.15, 0.21, 14, 10), SK)
      .add(sph(0.22, 14, 10), SK, [0, 0.48, 0.1], Z, [1.3, 0.8, 0.85])
      .add(sph(0.15, 12, 8), SK2, [0, 0.02, 0], Z, [1.2, 0.7, 0.9]);
    for (let i = 0; i < 4; i++) pb.add(box(0.28 - i * 0.03, 0.022, 0.03), SK2, [0, 0.38 - i * 0.07, 0.24 - i * 0.012], [0.25, 0, 0]);
    vein(pb, [[0.05, 0.45, 0.25], [0.12, 0.3, 0.24], [0.08, 0.12, 0.2]]);
    vein(pb, [[-0.05, 0.45, 0.25], [-0.14, 0.28, 0.23], [-0.1, 0.1, 0.19]]);
    // sayap kelelawar kecil robek di punggung
    for (const s of [1, -1]) {
      pb.add(taper([[s * 0.1, 0.45, -0.12], [s * 0.35, 0.68, -0.25], [s * 0.6, 0.6, -0.3]], 0.03, 0.01, 8, 5), HORN);
      for (let k = 0; k < 3; k++) pb.add(taper([[s * 0.6, 0.6, -0.3], [s * (0.5 - k * 0.12), 0.25 - k * 0.04, -0.28]], 0.012, 0.004, 6, 4), HORN)
        .add(box(0.2, 0.3, 0.01), CL, [s * (0.4 - k * 0.08), 0.45 - k * 0.05, -0.27], [0, s * 0.3, s * (0.3 + k * 0.25)]);
    }
    // cawat compang-camping + sabuk tengkorak kecil
    pb.add(box(0.36, 0.07, 0.26), IRON, [0, 0.02, 0.01]).add(sph(0.05, 8, 6), BONE, [0, 0.02, 0.15]);
    for (let i = 0; i < 5; i++) pb.add(box(0.06, 0.24, 0.02), CL, [(i - 2) * 0.07, -0.12, 0.13], [0.1, 0, (i - 2) * 0.1]);
    // ekor berujung panah
    pb.add(taper([[0, 0.0, -0.14], [0, -0.15, -0.4], [0, -0.05, -0.65], [0, 0.12, -0.78]], 0.035, 0.012, 12, 6), SK2)
      .aim(cone(0.06, 0.14, 4), SK3, [0, 0.16, -0.8], [0, 0.6, -0.6]);
  });
  const head = part([0, 1.24, 0.14], (pb) => {
    pb.add(sph(0.17, 16, 12), SK, [0, 0.08, 0], Z, [1.05, 1.0, 1.05])
      .add(sph(0.12, 14, 10), SK3, [0, 0.0, 0.1], Z, [1.0, 0.85, 0.9])
      .add(box(0.26, 0.05, 0.08), SK2, [0, 0.13, 0.13], [-0.35, 0, 0])
      .add(sph(0.038, 10, 8), DARK, [0.06, 0.08, 0.17], Z, [1.3, 0.7, 0.6]).add(sph(0.038, 10, 8), DARK, [-0.06, 0.08, 0.17], Z, [1.3, 0.7, 0.6])
      .add(sph(0.022, 8, 6), HOT, [0.06, 0.08, 0.19], Z, 1, "glow").add(sph(0.022, 8, 6), HOT, [-0.06, 0.08, 0.19], Z, 1, "glow")
      .add(box(0.16, 0.035, 0.05), GUM, [0, -0.05, 0.19]);
    teeth(pb, 6, 0.14, -0.035, 0.2, 0.05, -1);
    for (const s of [1, -1]) {
      pb.add(taper([[s * 0.08, 0.18, -0.02], [s * 0.18, 0.32, -0.08], [s * 0.2, 0.48, -0.02], [s * 0.15, 0.58, 0.06]], 0.04, 0.008, 12, 8), HORN)       // tanduk melengkung
        .aim(cone(0.05, 0.22, 5), SK, [s * 0.16, 0.08, -0.02], [s, 0.4, -0.3]);                                                                          // telinga runcing
    }
    flameTuft(pb, [0, 0.22, -0.06], [0, 1, -0.4], 0.22, 0.05);
  });
  const armR = part([-0.24, 1.1, 0.08], (pb) => {   // tangan kanan memegang TRISULA neraka
    pb.add(sph(0.07, 10, 8), SK).add(taper([[0, 0, 0], [-0.04, -0.2, 0.04], [-0.05, -0.4, 0.12]], 0.06, 0.045, 10, 8), SK)
      .add(sph(0.05, 8, 6), SK2, [-0.05, -0.43, 0.14])
      .add(cyl(0.022, 0.022, 1.6, 6), IRON, [-0.05, -0.2, 0.18])
      .add(box(0.22, 0.03, 0.03), IRON, [-0.05, 0.58, 0.18]);
    for (const x of [-0.11, 0, 0.11]) pb.aim(cone(0.03, x === 0 ? 0.3 : 0.22, 4), x === 0 ? HOT : EMBER, [-0.05 + x, 0.7 + (x === 0 ? 0.04 : 0), 0.18], [x * 2, 1, 0], 1, "glow");
  });
  const armL = part([0.24, 1.1, 0.08], (pb) => {
    pb.add(sph(0.07, 10, 8), SK).add(taper([[0, 0, 0], [0.04, -0.2, 0.04], [0.05, -0.4, 0.12]], 0.06, 0.045, 10, 8), SK)
      .add(sph(0.05, 8, 6), SK2, [0.05, -0.43, 0.14]);
    for (let f = 0; f < 4; f++) pb.add(taper([[0.05 + (f - 1.5) * 0.02, -0.45, 0.16], [0.05 + (f - 1.5) * 0.035, -0.55, 0.24], [0.05 + (f - 1.5) * 0.04, -0.58, 0.34]], 0.012, 0.003, 6, 4), HORN);
  });
  const leg = (s: 1 | -1) => part([s * 0.1, 0.7, 0], (pb) => {
    // kaki kambing (digitigrade): paha maju, betis mundur, kuku belah
    pb.add(taper([[0, 0, 0], [0, -0.2, 0.1], [0, -0.38, 0.02]], 0.08, 0.055, 10, 8), SK)
      .add(taper([[0, -0.38, 0.02], [0, -0.52, -0.08], [0, -0.68, 0.0]], 0.05, 0.035, 10, 8), SK2)
      .add(box(0.08, 0.05, 0.12), HORN, [0, -0.7, 0.04]);
  });
  return [torso, head, armR, armL, leg(-1), leg(1)];
}

// ───────────────────────── 3 · KELELAWAR BARA ─────────────────────────
function emberBatParts(): VolcanoPart[] {
  const F = 0x1e1210, F2 = 0x3a1a12, M = 0x5a160c, M2 = 0x8a2410;
  const body = part(Z, (pb) => {
    pb.add(sph(0.22, 16, 12), F, [0, 0, 0], Z, [0.9, 0.85, 1.3])
      .add(sph(0.16, 16, 12), F2, [0, 0.1, 0.24], Z, [1, 0.95, 0.95])
      .add(sph(0.06, 10, 8), 0x6a2a20, [0, 0.08, 0.38], Z, [1.2, 0.8, 0.8])
      .add(sph(0.042, 8, 6), DARK, [0.075, 0.16, 0.36]).add(sph(0.042, 8, 6), DARK, [-0.075, 0.16, 0.36])
      .add(sph(0.028, 8, 6), HOT, [0.075, 0.16, 0.38], Z, 1, "glow").add(sph(0.028, 8, 6), HOT, [-0.075, 0.16, 0.38], Z, 1, "glow")
      .add(box(0.14, 0.035, 0.04), LAVA, [0, 0.0, 0.34], Z, 1, "glow");
    teeth(pb, 4, 0.11, -0.01, 0.36, 0.08, -1);
    for (const s of [1, -1]) pb.aim(cone(0.07, 0.32, 5), F2, [s * 0.1, 0.26, 0.18], [s * 0.4, 1, -0.2]).aim(cone(0.035, 0.24, 4), LAVA, [s * 0.1, 0.27, 0.2], [s * 0.4, 1, -0.2], 1, "glow");
    // perut retak berisi bara
    vein(pb, [[0, -0.1, 0.2], [0.06, -0.16, 0.0], [0.02, -0.12, -0.2]], 0.03);
    // ekor api
    for (let i = 0; i < 3; i++) flameTuft(pb, [0, 0, -0.26], [(i - 1) * 0.3, 0.2, -1], 0.4 + (i === 1 ? 0.2 : 0), 0.06);
    for (const s of [1, -1]) for (let k = 0; k < 3; k++) pb.add(taper([[s * 0.06, -0.15, -0.08], [s * 0.07 + (k - 1) * 0.02, -0.26, -0.04], [s * 0.07 + (k - 1) * 0.03, -0.3, 0.04]], 0.012, 0.003, 6, 4), HORN);
  });
  const wing = (s: 1 | -1) => part([s * 0.16, 0.06, 0], (pb) => {
    const tips: V3[] = [[s * 1.0, 0.28, -0.05], [s * 0.9, -0.1, -0.25], [s * 0.62, -0.32, -0.38], [s * 0.3, -0.26, -0.42]];
    pb.add(taper([[0, 0, 0], [s * 0.3, 0.12, 0.05], [s * 0.52, 0.2, 0.0]], 0.045, 0.028, 10, 6), F);
    tips.forEach((tp) => pb.add(taper([[s * 0.52, 0.2, 0.0], [(tp[0] + s * 0.52) / 2, (tp[1] + 0.2) / 2 + 0.03, tp[2] / 2], tp], 0.02, 0.004, 8, 4), HORN));
    const pts: V3[] = [[0, 0, 0], [s * 0.52, 0.2, 0], ...tips, [s * 0.08, -0.1, -0.2]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[0]!, b = pts[i]!, c = pts[i + 1]!;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(12), 2));
      g.computeVertexNormals();
      pb.add(g, i % 2 ? M : M2);
    }
    // tepi membran terbakar menyala
    tips.forEach((tp, i) => { if (i < tips.length - 1) { const n = tips[i + 1]!; pb.add(taper([tp, [(tp[0] + n[0]) / 2, (tp[1] + n[1]) / 2 - 0.04, (tp[2] + n[2]) / 2], n], 0.016, 0.01, 8, 4), EMBER, Z, Z, 1, "glow"); } });
    pb.aim(cone(0.028, 0.16, 4), BONE, [s * 0.52, 0.22, 0.02], [s * 0.3, 1, 0.3]);
  });
  return [body, wing(-1), wing(1)];
}

// ───────────────────────── 4 · OGRE OBSIDIAN ─────────────────────────
function ogreParts(): VolcanoPart[] {
  const OB = 0x221a1c, OB2 = 0x352a2c, OB3 = 0x4a3c3c, SK = 0x5a2a1e, TUSK = 0xe8dcc4;
  const torso = part([0, 1.1, 0], (pb) => {
    pb.add(sph(0.72, 22, 16), OB, [0, 0.55, 0.12], Z, [1.2, 0.95, 0.95])
      .add(sph(0.55, 18, 14), OB2, [0, 0.05, 0], Z, [1.1, 0.85, 0.95])
      .add(sph(0.46, 18, 12), SK, [0, 0.35, 0.58], Z, [1.0, 1.0, 0.45]);
    // retakan magma besar di dada & perut
    vein(pb, [[0, 0.75, 0.8], [0.15, 0.5, 0.82], [0.1, 0.2, 0.78], [0.25, -0.05, 0.6]], 0.04);
    vein(pb, [[0.15, 0.5, 0.82], [0.4, 0.45, 0.7], [0.55, 0.3, 0.5]], 0.03, HOT);
    vein(pb, [[-0.05, 0.6, 0.82], [-0.3, 0.35, 0.78], [-0.45, 0.05, 0.6]], 0.035);
    // kristal obsidian mencuat dari punggung & bahu (sebagian menyala)
    for (let i = 0; i < 7; i++) pb.aim(crystal(0.12, 0.5 + (i % 3) * 0.25, 6, 0.2), i % 3 === 1 ? LAVA : OB3, [(i - 3) * 0.17, 1.05, -0.2 - Math.abs(i - 3) * 0.04], [(i - 3) * 0.25, 1, -0.55], 1, i % 3 === 1 ? "glow" : "lit");
    // rantai budak putus + tengkorak trofi
    pb.add(cyl(0.05, 0.05, 1.15, 6), IRON, [0, 0.3, 0.32], [0.3, 0, 1.0]);
    for (let k = 0; k < 4; k++) pb.add(sph(0.08, 8, 6), BONE, [-0.35 + k * 0.23, 0.1 + k * 0.08, 0.75 - Math.abs(k - 1.5) * 0.08]).add(sph(0.02, 6, 4), LAVA, [-0.35 + k * 0.23, 0.11 + k * 0.08, 0.82 - Math.abs(k - 1.5) * 0.08], Z, 1, "glow");
    pb.add(box(0.95, 0.15, 0.7), IRON, [0, -0.25, 0.02]).add(box(0.6, 0.45, 0.04), 0x2a0e0a, [0, -0.55, 0.36], [0.1, 0, 0]);
  });
  const head = part([0, 1.95, 0.45], (pb) => {
    pb.add(sph(0.36, 18, 14), OB, [0, 0.1, -0.05], Z, [1.1, 0.95, 1.0])
      .add(sph(0.3, 16, 12), SK, [0, 0.0, 0.16], Z, [1.0, 0.9, 0.75])
      .add(box(0.52, 0.11, 0.16), OB2, [0, 0.16, 0.3], [-0.2, 0, 0])
      .add(sph(0.05, 10, 8), DARK, [0.11, 0.08, 0.36], Z, [1.2, 0.7, 0.6]).add(sph(0.05, 10, 8), DARK, [-0.11, 0.08, 0.36], Z, [1.2, 0.7, 0.6])
      .add(sph(0.03, 8, 6), HOT, [0.11, 0.08, 0.39], Z, 1, "glow").add(sph(0.03, 8, 6), HOT, [-0.11, 0.08, 0.39], Z, 1, "glow")
      .add(sph(0.17, 14, 10), OB2, [0, -0.12, 0.36], Z, [1.3, 0.6, 0.6])
      .add(box(0.3, 0.08, 0.06), LAVA, [0, -0.19, 0.42], Z, 1, "glow");
    teeth(pb, 6, 0.26, -0.16, 0.45, 0.07, -1);
    for (const s of [1, -1]) pb.aim(cone(0.055, 0.3, 6), TUSK, [s * 0.16, -0.22, 0.4], [s * 0.3, 1, 0.3])
      .add(taper([[s * 0.22, 0.25, -0.05], [s * 0.48, 0.38, -0.12], [s * 0.6, 0.62, -0.02], [s * 0.52, 0.85, 0.12]], 0.075, 0.014, 12, 8), HORN);
    for (let i = 0; i < 5; i++) flameTuft(pb, [(i - 2) * 0.09, 0.42, -0.12], [(i - 2) * 0.2, 1, -0.6], 0.32 + (i === 2 ? 0.15 : 0), 0.06);
  });
  const armR = part([-0.84, 1.78, 0.1], (pb) => {    // menyeret GADA BASALT berpaku lava
    pb.add(sph(0.32, 14, 10), OB2).add(taper([[0, 0, 0], [-0.12, -0.5, 0.05], [-0.1, -1.05, 0.15]], 0.25, 0.18, 12, 10), OB)
      .add(sph(0.25, 14, 10), SK, [-0.1, -1.2, 0.18], Z, [1.1, 0.9, 1.15])
      .add(cyl(0.07, 0.09, 1.3, 8), 0x3a2418, [-0.1, -1.2, 0.6], [PI / 2, 0, 0])
      .add(sph(0.36, 14, 10), OB3, [-0.1, -1.2, 1.35], Z, [1, 1, 1.3]);
    vein(pb, [[-0.1, -1.0, 1.2], [-0.3, -1.2, 1.4], [-0.1, -1.4, 1.55]], 0.03);
    for (let i = 0; i < 7; i++) { const a = i * 0.9; pb.aim(crystal(0.06, 0.28, 5, 0.2), i % 2 ? OB3 : LAVA, [-0.1 + Math.cos(a) * 0.32, -1.2 + Math.sin(a) * 0.32, 1.35 + (i % 3 - 1) * 0.15], [Math.cos(a), Math.sin(a), 0.2], 1, i % 2 ? "lit" : "glow"); }
  });
  const armL = part([0.84, 1.78, 0.1], (pb) => {
    pb.add(sph(0.32, 14, 10), OB2).add(taper([[0, 0, 0], [0.12, -0.5, 0.05], [0.1, -1.05, 0.15]], 0.25, 0.18, 12, 10), OB)
      .add(sph(0.26, 14, 10), SK, [0.1, -1.2, 0.18], Z, [1.1, 0.9, 1.15]);
    vein(pb, [[0.2, -0.2, 0.15], [0.25, -0.6, 0.2], [0.18, -0.95, 0.25]], 0.025);
    for (let c = 0; c < 3; c++) pb.aim(cone(0.04, 0.2, 5), HORN, [0.1 + (c - 1) * 0.08, -1.3, 0.38], [0, -0.4, 1]);
  });
  const leg = (s: 1 | -1) => part([s * 0.38, 1.05, 0], (pb) => {
    pb.add(taper([[0, 0, 0], [s * 0.04, -0.5, 0.05], [0, -0.9, 0.0]], 0.32, 0.22, 12, 10), OB)
      .add(sph(0.26, 12, 10), OB2, [0, -0.98, 0.1], Z, [1.1, 0.5, 1.4]);
    vein(pb, [[s * 0.25, -0.1, 0.15], [s * 0.28, -0.5, 0.18], [s * 0.2, -0.85, 0.15]], 0.025);
    for (let c = 0; c < 3; c++) pb.aim(cone(0.045, 0.18, 5), HORN, [(c - 1) * 0.1, -1.02, 0.4], [0, -0.3, 1]);
  });
  return [torso, head, armR, armL, leg(-1), leg(1)];
}

// ───────────────────────── 5 · DUKUN API BERTOPENG ─────────────────────────
function fireShamanParts(): VolcanoPart[] {
  const R = 0x2a0c0a, R2 = 0x4a1410, R3 = 0x140606, GOLD = 0xc89a3a, WD = 0x2a1a12;
  const robe = part(Z, (pb) => {
    pb.add(taper([[0, 0.35, 0], [0, 0.85, 0.02], [0, 1.35, 0.06]], 0.42, 0.2, 18, 10), R)
      .add(sph(0.3, 16, 12), R3, [0, 1.32, 0.0], Z, [1.35, 0.55, 1.05]);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; pb.add(taper([[Math.cos(a) * 0.38, 0.45, Math.sin(a) * 0.38], [Math.cos(a) * 0.48, 0.1, Math.sin(a) * 0.48], [Math.cos(a) * 0.52, -0.05 - (i % 3) * 0.1, Math.sin(a) * 0.52]], 0.08, 0.005, 8, 5), i % 2 ? R2 : R3); }
    // ujung jubah terbakar menyala
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; pb.add(sph(0.05, 8, 6), EMBER, [Math.cos(a) * 0.5, 0.0 - (i % 3) * 0.08, Math.sin(a) * 0.5], Z, 1, "glow"); }
    // kalung taring & rune api di dada
    for (let k = 0; k < 7; k++) pb.add(cone(0.025, 0.11, 5), BONE, [(k - 3) * 0.06, 1.08 - Math.abs(k - 3) * 0.025, 0.28], [PI, 0, 0]);
    pb.add(box(0.03, 0.18, 0.02), LAVA, [0, 0.85, 0.33], [0.1, 0, 0], 1, "glow").add(box(0.14, 0.03, 0.02), LAVA, [0, 0.9, 0.33], [0.1, 0, 0], 1, "glow")
      .add(box(0.4, 0.06, 0.32), GOLD, [0, 0.7, 0.02]);
  });
  const head = part([0, 1.42, 0.04], (pb) => {
    pb.add(sph(0.21, 14, 10), R3, [0, 0.12, -0.05], Z, [1.15, 1.2, 1.15])
      // TOPENG kayu iblis: mata miring bercahaya, taring, lidah menjulur (gaya topeng ritual)
      .add(sph(0.16, 16, 12), 0x7a1a10, [0, 0.12, 0.1], Z, [0.95, 1.05, 0.7])
      .add(box(0.3, 0.04, 0.04), GOLD, [0, 0.22, 0.2], [-0.2, 0, 0])
      .add(box(0.08, 0.035, 0.02), HOT, [0.06, 0.15, 0.21], [0, 0, -0.35], 1, "glow").add(box(0.08, 0.035, 0.02), HOT, [-0.06, 0.15, 0.21], [0, 0, 0.35], 1, "glow")
      .add(box(0.14, 0.04, 0.03), DARK, [0, 0.03, 0.2])
      .add(box(0.05, 0.12, 0.02), 0xc02020, [0, -0.04, 0.21]);
    teeth(pb, 4, 0.11, 0.05, 0.2, 0.05, -1);
    for (const s of [1, -1]) pb.add(taper([[s * 0.1, 0.25, 0.02], [s * 0.22, 0.42, -0.05], [s * 0.26, 0.62, 0.02]], 0.035, 0.006, 10, 6), HORN);
    // mahkota bulu api
    for (let i = 0; i < 7; i++) { const a = -1.0 + i * 0.33; flameTuft(pb, [Math.sin(a) * 0.17, 0.26, Math.cos(a) * 0.05 - 0.08], [Math.sin(a) * 0.5, 1, -0.4], 0.24 + (i === 3 ? 0.12 : 0), 0.04); }
  });
  const staffArm = part([0.3, 1.3, 0.05], (pb) => {
    pb.add(taper([[0, 0, 0], [0.05, -0.22, 0.08], [0.06, -0.42, 0.2]], 0.07, 0.05, 10, 8), R2)
      .add(sph(0.05, 8, 6), 0x5a2418, [0.06, -0.44, 0.22])
      .add(cyl(0.028, 0.034, 2.0, 6), WD, [0.08, -0.25, 0.26])
      // ujung tongkat: tengkorak bertanduk dalam sangkar tulang, api menyala di dalamnya
      .add(sph(0.09, 10, 8), BONE, [0.08, 0.78, 0.26])
      .add(sph(0.024, 6, 5), HOT, [0.11, 0.79, 0.34], Z, 1, "glow").add(sph(0.024, 6, 5), HOT, [0.05, 0.79, 0.34], Z, 1, "glow");
    for (let k = 0; k < 4; k++) { const a = k * 1.57; pb.add(taper([[0.08, 0.7, 0.26], [0.08 + Math.cos(a) * 0.15, 0.86, 0.26 + Math.sin(a) * 0.15], [0.08 + Math.cos(a) * 0.08, 1.04, 0.26 + Math.sin(a) * 0.08]], 0.014, 0.004, 6, 4), BONE2); }
    flameTuft(pb, [0.08, 0.88, 0.26], [0, 1, 0], 0.42, 0.09);
  });
  const castArm = part([-0.3, 1.3, 0.05], (pb) => {
    pb.add(taper([[0, 0, 0], [-0.05, -0.22, 0.08], [-0.06, -0.42, 0.2]], 0.07, 0.05, 10, 8), R2)
      .add(sph(0.045, 8, 6), 0x5a2418, [-0.06, -0.44, 0.22]);
    for (let f = 0; f < 4; f++) pb.add(taper([[-0.06 + (f - 1.5) * 0.02, -0.46, 0.24], [-0.06 + (f - 1.5) * 0.035, -0.56, 0.32], [-0.06 + (f - 1.5) * 0.04, -0.6, 0.42]], 0.012, 0.003, 6, 4), HORN);
    pb.add(sph(0.08, 8, 6), LAVA, [-0.06, -0.58, 0.36], Z, 1, "glow").add(sph(0.045, 8, 6), HOT, [-0.06, -0.58, 0.36], Z, 1, "glow");
  });
  return [robe, head, staffArm, castArm];
}

export function buildVolcanoMobParts(): Record<0 | 1 | 3 | 4 | 5, VolcanoPart[]> {
  return { 0: magmaOozeParts(), 1: impParts(), 3: emberBatParts(), 4: ogreParts(), 5: fireShamanParts() };
}
export const VOLCANO_PARENTS: Record<0 | 1 | 3 | 4 | 5, number[]> = { 0: [-1, 0], 1: [-1, 0, 0, 0, -1, -1], 3: [-1, 0, 0], 4: [-1, 0, 0, 0, -1, -1], 5: [-1, 0, 0, 0] };
export const VOLCANO_SCALE: Record<number, number> = { 0: 1.05, 1: 1.15, 3: 1.5, 4: 1.05, 5: 1.08 };

type MobLike = { anim: number; wind: number; id: number; freezeT: number; hitT: number };
/** Pose sendi per bagian (radian), ditulis ke `out` tanpa alokasi. Gerak lincah & ekspresif khas iblis kawah. */
export function poseVolcanoPart(kind: number, part: number, e: MobLike, t: number, out: THREE.Euler) {
  out.set(0, 0, 0);
  if (e.freezeT > 0) return;
  const ph = e.anim * 9 + e.id * 1.37, w = e.wind > 0 ? 1 : 0, wk = Math.min(1, Math.max(0, e.wind) * 3);
  const twitch = Math.sin(t * 13 + e.id * 2.3) > 0.9 ? Math.sin(t * 47 + e.id) * 0.3 : 0;
  if (kind === 0) {
    if (part === 1) out.x = 0.3 + Math.max(0, Math.sin(t * 3.4 + e.id)) * 0.4 + w * 0.7;   // rahang lava menganga
    return;
  }
  if (kind === 1) {
    const s = Math.sin(ph);
    switch (part) {
      case 0: out.x = 0.25 + w * 0.35; out.z = s * 0.08; out.y = Math.sin(ph * 0.5) * 0.12 + (w ? -0.4 : 0); break;          // condong agresif, badan memelintir saat menusuk
      case 1: out.x = -0.15 - w * 0.25 + twitch; out.y = Math.sin(t * 1.9 + e.id) * 0.4 + twitch; out.z = Math.sin(t * 2.7 + e.id) * 0.15; break; // kepala menoleh liar
      case 2: out.x = w ? -1.4 + wk * 1.9 : -0.35 + s * 0.4; out.z = w ? 0.1 : 0.05; out.y = w ? 0.4 : 0; break;            // tarik trisula lalu tusuk
      case 3: out.x = w ? -1.0 : -0.2 - s * 0.6; out.z = -0.2; break;
      case 4: out.x = -s * 0.75 - 0.2; break;
      case 5: out.x = s * 0.75 - 0.2; break;
    }
    return;
  }
  if (kind === 3) {
    const f = Math.sin(t * 15 + e.id) * 0.85;
    if (part === 0) { out.x = Math.sin(t * 3.5 + e.id) * 0.18 + w * 0.6; return; }
    out.z = (part === 1 ? 1 : -1) * f; out.y = (part === 1 ? 1 : -1) * Math.cos(t * 15 + e.id) * 0.18;
    return;
  }
  if (kind === 4) {
    const s = Math.sin(e.anim * 5.2 + e.id);
    switch (part) {
      case 0: out.x = 0.2 - w * 0.35 + wk * 0.5; out.z = s * 0.12; out.y = s * 0.15 + (w ? 0.5 - wk : 0); break;           // menarik badan ke belakang lalu memukul
      case 1: out.x = -0.15 - w * 0.4 + twitch * 0.4; out.y = Math.sin(t * 0.9 + e.id) * 0.45; out.z = s * 0.08; break;
      case 2: out.x = w ? -2.8 + wk * 2.6 : -0.1 + s * 0.35; out.z = w ? 0.4 : 0.15; break;                                // angkat gada tinggi lalu banting
      case 3: out.x = w ? -1.2 : -0.15 - s * 0.55; out.z = -0.15; break;
      case 4: out.x = -s * 0.5; break;
      case 5: out.x = s * 0.5; break;
    }
    return;
  }
  if (kind === 5) {
    switch (part) {
      case 0: out.z = Math.sin(t * 1.7 + e.id) * 0.07; out.x = Math.sin(t * 1.3 + e.id) * 0.06 - w * 0.15; break;
      case 1: out.y = Math.sin(t * 0.9 + e.id) * 0.5; out.z = Math.sin(t * 1.9 + e.id) * 0.2 + twitch; out.x = w * -0.35; break;
      case 2: out.x = w ? -1.3 : -0.25 + Math.sin(t * 1.6 + e.id) * 0.12; out.z = w ? 0.3 : 0.1; break;           // mengangkat tongkat api
      case 3: out.x = w ? -1.6 : -0.5 + Math.sin(t * 2.4 + e.id) * 0.3; out.z = -0.2 + Math.sin(t * 3.2 + e.id) * 0.2; break;
    }
  }
}