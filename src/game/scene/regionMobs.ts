import * as THREE from "three";
import { PB, box, cone, cyl, sph, tor, type V3 } from "./builders";
import { cloth, lathe, plate, taper } from "./heroKit";

/**
 * REGION BARU — MOB KROCO HD NUSANTARA (Lantai 21-29) & JEPANG (Lantai 31-39).
 * Tiap mob = 10 bagian bersendi (satu InstancedMesh per bagian), sama seperti prajurit Qin & Persia.
 *
 * NUSANTARA: 0 Prajurit Bhayangkara (keris & perisai), 1 Bhayangkara Tombak, 3 Pemanah Nusantara,
 *            4 Penjaga Candi (arca batu dwarapala bergada), 5 Dukun Teluh (asap teluh hijau).
 * JEPANG:    0 Samurai Bushi (katana), 1 Yari Ashigaru (tombak yari), 3 Yumi Ashigaru (busur panjang),
 *            4 Samurai Berzirah Berat (nodachi), 5 Onna-Onmyoji (jimat ofuda).
 */
export type RegionPart = { lit: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null; pivot: V3 };
type Kinds = Record<0 | 1 | 3 | 4 | 5, RegionPart[]>;
const Z: V3 = [0, 0, 0];
const PI = Math.PI, TAU = PI * 2;

function part(pivot: V3, fn: (pb: PB) => void, shift: V3 = Z): RegionPart {
  const pb = new PB();
  fn(pb);
  const lit = pb.geometry("lit"), glow = pb.geometry("glow");
  lit?.translate(-shift[0], -shift[1], -shift[2]); glow?.translate(-shift[0], -shift[1], -shift[2]);
  return { lit, glow, pivot };
}
const ELBOW = (s: number): V3 => [s * 0.025, -0.3, 0.02];
const KNEE: V3 = [0, -0.44, 0];
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
type Limb = (pb: PB) => void;
interface Look { skin: number; top: number; sleeve: number; pants: number; boot: number }
/** 10 bagian: [badan, kepala, lengan atas R, L, paha L, R, lengan bawah R, L, betis L, R]. */
function body10(torso: Limb, head: Limb, L: Look, foreR: Limb, foreL: Limb, o: { thigh?: Limb; shin?: Limb; w?: number } = {}): RegionPart[] {
  const w = o.w ?? 1, sR: V3 = [-0.22 * w, 1.45, 0], sL: V3 = [0.22 * w, 1.45, 0], hL: V3 = [0.1 * w, 0.92, 0], hR: V3 = [-0.1 * w, 0.92, 0];
  const upper = (s: number): Limb => (pb) => pb.add(sph(0.062 * w, 12, 10), L.sleeve).add(taper([[0, 0, 0], [s * 0.02, -0.16, 0], [s * 0.025, -0.3, 0.02]], 0.056 * w, 0.046 * w, 8, 8), L.sleeve).add(sph(0.047 * w, 10, 8), L.skin, ELBOW(s));
  const fore = (s: number, extra: Limb): Limb => (pb) => {
    pb.add(taper([[s * 0.025, -0.3, 0.02], [s * 0.02, -0.45, 0.06], [s * 0.015, -0.56, 0.1]], 0.044 * w, 0.037 * w, 8, 8), L.skin)
      .add(sph(0.042 * w, 10, 8), L.skin, [s * 0.012, -0.6, 0.13], Z, [0.85, 1, 0.8]);
    extra(pb);
  };
  const thigh: Limb = o.thigh ?? ((pb) => pb.add(taper([[0, 0, 0], [0, -0.22, 0.02], [0, -0.44, 0]], 0.075 * w, 0.058 * w, 8, 8), L.pants).add(sph(0.058 * w, 10, 8), L.pants, [0, -0.44, 0]));
  const shin: Limb = o.shin ?? ((pb) => pb.add(taper([[0, -0.44, 0], [0, -0.64, -0.02], [0, -0.82, 0]], 0.055 * w, 0.045 * w, 8, 8), L.skin).add(sph(0.058 * w, 12, 8), L.boot, [0, -0.86, 0.04], Z, [1, 0.6, 1.7]));
  return [
    part([0, 0.95, 0], torso), part([0, 1.53, 0], head, [0, -0.12, 0]),
    part(sR, upper(-1)), part(sL, upper(1)),
    part(hL, thigh), part(hR, thigh),
    part(add3(sR, ELBOW(-1)), fore(-1, foreR), ELBOW(-1)), part(add3(sL, ELBOW(1)), fore(1, foreL), ELBOW(1)),
    part(add3(hL, KNEE), shin, KNEE), part(add3(hR, KNEE), shin, KNEE),
  ];
}
/** Kepala dasar (tengkorak + rambut + mata) di sekitar titik pivot kepala (0, 1.53, 0) → koordinat lokal relatif torso. */
function headBase(pb: PB, skin: number, hair: number, eye = 0x140c08) {
  pb.add(cyl(0.045, 0.05, 0.12, 10), skin, [0, -0.13, 0]);
  pb.add(sph(0.13, 18, 14), skin, [0, 0.0, 0], Z, [0.95, 1.08, 1]).add(sph(0.135, 18, 14), hair, [0, 0.04, -0.03], Z, [1, 0.9, 1]);
  for (const s of [-1, 1]) pb.add(sph(0.018, 8, 6), eye, [s * 0.045, 0.0, 0.118]);
  pb.add(box(0.05, 0.012, 0.012), 0x6a3a2a, [0, -0.06, 0.12]);
}
const torsoAt = (pb: PB, f: (pb: PB) => void) => f(pb);

// ═════════════════════════════════════ NUSANTARA ═════════════════════════════════════
const N_SKIN = 0xb07a50, N_HAIR = 0x15100c, N_GOLD = 0xe2b33c, N_GOLD2 = 0xffd870, N_RED = 0x9a2222, N_BATIK = 0x5a3a22, N_BATIK2 = 0x8a5a2a,
  N_GREEN = 0x2e6a3a, N_STONE = 0x7d7a70, N_STONE2 = 0x5e5c55, N_MOSS = 0x4f6a3a, N_WOOD = 0x5a3a20;
/** Kain batik (jarik) berlipit sampai lutut + sabuk emas. */
function jarik(pb: PB, col: number, motif: number, len = 0.42) {
  pb.add(lathe([[0.16, 0.04], [0.19, -0.12], [0.21, -len]], 22), col, Z, Z, [1, 1, 0.82]);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; pb.add(box(0.04, 0.04, 0.006), motif, [Math.sin(a) * 0.2, -0.2 - (i % 2) * 0.1, Math.cos(a) * 0.17], [0, a, PI / 4]); }
  pb.add(lathe([[0.17, 0.02], [0.17, 0.08]], 22), N_GOLD, Z, Z, [1, 1, 0.82]);
}
function bhayangkaraTorso(pb: PB) {
  pb.add(lathe([[0.15, 0], [0.17, 0.2], [0.19, 0.42], [0.15, 0.55], [0.07, 0.6]], 20), N_SKIN, Z, Z, [1, 1, 0.78]);
  // zirah dada kulit merah + kelat bahu emas & kalung ulur-ulur
  pb.add(lathe([[0.165, 0.14], [0.19, 0.3], [0.195, 0.44], [0.16, 0.5]], 20), N_RED, Z, Z, [1.02, 1, 0.82]);
  pb.add(tor(0.12, 0.018, PI, 16), N_GOLD, [0, 0.5, 0.06], [PI * 0.55, 0, 0]);
  pb.add(plate([[-0.05, 0], [0.05, 0], [0, -0.09]], 0.012, 0.004), N_GOLD2, [0, 0.4, 0.17]);
  jarik(pb, N_BATIK, N_BATIK2);
}
function bhayangkaraHead(pb: PB) {
  headBase(pb, N_SKIN, N_HAIR);
  // ikat kepala/udeng merah-emas
  pb.add(tor(0.13, 0.025, TAU, 22), N_RED, [0, 0.05, -0.01], [PI / 2, 0, 0]).add(cone(0.05, 0.12, 6), N_RED, [0, 0.12, -0.1], [-0.8, 0, 0]);
  pb.add(box(0.06, 0.02, 0.02), N_GOLD, [0, 0.06, 0.13]);
}
const N_LOOK: Look = { skin: N_SKIN, top: N_RED, sleeve: N_SKIN, pants: N_BATIK, boot: 0x3a2414 };
function kerisR(pb: PB) {
  // keris berluk (berlekuk) emas-baja
  for (let i = 0; i < 7; i++) pb.add(box(0.03, 0.012, 0.06), 0xc8ccd2, [-0.012 + Math.sin(i * 1.4) * 0.012, -0.62, 0.2 + i * 0.055]);
  pb.add(cone(0.016, 0.06, 6), 0xd8dce2, [-0.012, -0.62, 0.6], [PI / 2, 0, 0]).add(box(0.08, 0.03, 0.04), N_GOLD, [-0.012, -0.62, 0.17]).add(cyl(0.018, 0.016, 0.1, 8), N_WOOD, [-0.012, -0.63, 0.1], [PI / 2, 0.4, 0]);
}
/** Tameng dipegang tegak di kepalan kiri: muka perisai menghadap searah lengan bawah (ke depan saat kuda-kuda jaga),
 *  bukan rata menghadap ke langit. Dibangun di bingkai sendiri (muka +Z) lalu diputar ke sumbu lengan. */
const SHIELD_AT: V3 = [0.014, -0.66, 0.15], SHIELD_ROT: V3 = [1.22, 0, 0];
function nShield(pb: PB) {
  // tameng kayu oval berukir surya Majapahit emas + bingkai rotan, tali genggam di belakang
  pb.group((q) => {
    q.add(cyl(0.24, 0.24, 0.035, 26), N_WOOD, [0, 0, 0.02], [PI / 2, 0, 0], [0.78, 1, 1.28])
      .add(tor(0.24, 0.016, TAU, 32), N_BATIK2, [0, 0, 0.04], Z, [0.78, 1.28, 1])
      .add(tor(0.15, 0.008, TAU, 28), N_GOLD, [0, 0, 0.042], Z, [0.78, 1.28, 1])
      .add(sph(0.06, 14, 10), N_GOLD, [0, 0, 0.045], Z, [1, 1, 0.5])
      .add(sph(0.022, 8, 6), N_RED, [0, 0, 0.075]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; q.add(plate([[-0.016, 0], [0.016, 0], [0, 0.07]], 0.006, 0.002), N_GOLD2, [Math.sin(a) * 0.06, Math.cos(a) * 0.06, 0.045], [0, 0, -a]); }
    for (const sy of [-1, 1]) q.add(plate([[-0.05, 0], [0.05, 0], [0, 0.07]], 0.006, 0.002), N_RED, [0, sy * 0.22, 0.04], [0, 0, sy > 0 ? 0 : PI]);
    q.add(box(0.03, 0.12, 0.02), 0x3a2414, [0, 0, -0.01]);
  }, SHIELD_AT, SHIELD_ROT);
}
function nSpear(pb: PB) {
  pb.add(cyl(0.018, 0.018, 2.3, 8), N_WOOD, [-0.012, -0.6, 0.45], [PI / 2 - 0.1, 0, 0]).add(plate([[0, 0], [0.04, 0.08], [0.025, 0.26], [0, 0.32], [-0.025, 0.26], [-0.04, 0.08]], 0.014, 0.004), 0xd0d4da, [-0.012, -0.48, 1.6], [PI / 2 - 0.1, 0, 0])
    .add(cyl(0.03, 0.03, 0.05, 8), N_GOLD, [-0.012, -0.5, 1.56], [PI / 2 - 0.1, 0, 0]).add(sph(0.04, 8, 6), N_RED, [-0.012, -0.52, 1.5]);
}
/**
 * Busur dipegang tegak di kepalan kiri. Pose pemanah: lengan kiri lurus ke depan sehingga sumbu lokal −Y lengan = arah bidik
 * dan +Z lokal = ke atas. Bilah busur melengkung ke arah sasaran (−Y), tali di sisi pemanah (+Y), anak panah terpasang di tali.
 */
function bowAt(pb: PB, len: number, low: number, wood: number, tipCol: number, str: number, arrow: number, asym = 0) {
  const hx = 0.012, hy = -0.62, hz = 0.13;
  const up = len * (1 + asym), dn = len * (1 - asym);
  const limb = (dir: number, L: number) => pb.add(taper([[hx, hy, hz], [hx, hy - 0.05, hz + dir * L * 0.45], [hx, hy - 0.02, hz + dir * L * 0.82], [hx, hy + 0.06, hz + dir * L]], 0.02, 0.009, 12, 6), wood)
    .add(cone(0.014, 0.05, 6), tipCol, [hx, hy + 0.07, hz + dir * (L + 0.02)], [dir > 0 ? 0 : PI, 0, 0]);
  limb(1, up); limb(-1, dn);
  pb.add(cyl(0.026, 0.026, 0.1, 10), low, [hx, hy - 0.005, hz]);
  // tali busur lurus dari ujung ke ujung
  pb.aim(cyl(0.004, 0.004, up + dn, 4), str, [hx, hy + 0.06, hz + (up - dn) / 2], [0, 0, 1]);
  // anak panah terpasang: dari tali menembus pegangan ke depan
  pb.aim(cyl(0.006, 0.006, 0.62, 5), arrow, [hx + 0.02, hy - 0.2, hz], [0, -1, 0]).aim(cone(0.016, 0.06, 4), 0xd8dce2, [hx + 0.02, hy - 0.53, hz], [0, -1, 0]);
  for (const a of [0, 2.1, 4.2]) pb.add(box(0.002, 0.07, 0.03), 0xf2ece0, [hx + 0.02 + Math.sin(a) * 0.012, hy + 0.04, hz + Math.cos(a) * 0.012]);
}
function nBow(pb: PB) { bowAt(pb, 0.55, N_RED, N_WOOD, N_GOLD, 0xeeeeee, 0x8a6a40); }
function archerTorso(pb: PB) {
  pb.add(lathe([[0.15, 0], [0.17, 0.2], [0.18, 0.42], [0.14, 0.55], [0.07, 0.6]], 20), N_SKIN, Z, Z, [1, 1, 0.78]);
  pb.add(cloth(0.2, 0.26, 0.4, 0.03, 0), N_GREEN, [0, 0.52, 0.0], Z);
  pb.add(cyl(0.06, 0.05, 0.5, 10), N_WOOD, [0.1, 0.35, -0.18], [0.3, 0, -0.35]);
  for (let i = 0; i < 4; i++) pb.add(cyl(0.006, 0.006, 0.3, 4), 0xe8e0c8, [0.1 + (i - 1.5) * 0.02, 0.66, -0.25], [0.3, 0, -0.35]);
  jarik(pb, N_GREEN, N_GOLD, 0.4);
}
function archerHead(pb: PB) {
  headBase(pb, N_SKIN, N_HAIR);
  pb.add(cyl(0.16, 0.16, 0.02, 20), 0xc8a060, [0, 0.12, 0]).add(cone(0.12, 0.1, 18), 0xc8a060, [0, 0.18, 0]);
}
function guardianParts(): RegionPart[] {
  // Penjaga Candi: arca dwarapala batu berlumut, mata menyala hijau, gada batu besar
  const S: Look = { skin: N_STONE, top: N_STONE, sleeve: N_STONE, pants: N_STONE2, boot: N_STONE2 };
  return body10((pb) => {
    pb.add(lathe([[0.2, 0], [0.25, 0.2], [0.28, 0.42], [0.22, 0.56], [0.1, 0.62]], 16), N_STONE, Z, Z, [1, 1, 0.85]);
    pb.add(sph(0.18, 12, 10), N_STONE2, [0, 0.12, 0.08], Z, [1.2, 0.9, 0.9]);
    for (let i = 0; i < 6; i++) pb.add(sph(0.06, 8, 6), N_MOSS, [Math.sin(i * 1.7) * 0.22, 0.1 + i * 0.07, Math.cos(i * 1.7) * 0.15]);
    pb.add(tor(0.2, 0.025, PI, 16), N_GOLD, [0, 0.5, 0.05], [PI * 0.55, 0, 0]);
    jarik(pb, N_STONE2, N_MOSS, 0.4);
  }, (pb) => {
    pb.add(cyl(0.07, 0.08, 0.14, 10), N_STONE2, [0, -0.13, 0]).add(sph(0.16, 14, 10), N_STONE, Z, Z, [1, 1.05, 1]);
    for (const s of [-1, 1]) pb.add(sph(0.032, 8, 6), 0x6aff8a, [s * 0.06, 0.02, 0.135], Z, 1, "glow").add(cone(0.02, 0.06, 5), 0xf0ead8, [s * 0.05, -0.08, 0.13], [PI, 0, 0]);
    pb.add(cyl(0.12, 0.15, 0.12, 14), N_STONE2, [0, 0.14, 0]).add(cone(0.08, 0.18, 8), N_STONE2, [0, 0.28, 0]);
  }, S, (pb) => {
    pb.add(cyl(0.035, 0.035, 0.7, 8), N_STONE2, [-0.012, -0.64, 0.2], [PI / 2, 0, 0]).add(sph(0.16, 10, 8), N_STONE, [-0.012, -0.64, 0.58], Z, [1, 1, 1.3]);
    for (let i = 0; i < 6; i++) pb.add(cone(0.035, 0.08, 5), N_STONE2, [-0.012 + Math.cos(i) * 0.13, -0.64 + Math.sin(i) * 0.13, 0.6], [0, 0, i]);
  }, () => {}, { w: 1.25 });
}
function dukunParts(): RegionPart[] {
  const D: Look = { skin: 0x8a6448, top: 0x1a1a14, sleeve: 0x1a1a14, pants: 0x1a1a14, boot: 0x1a1a14 };
  return body10((pb) => {
    pb.add(lathe([[0.15, 0], [0.17, 0.2], [0.18, 0.42], [0.14, 0.55], [0.07, 0.6]], 20), 0x1a1a14, Z, Z, [1, 1, 0.78]);
    pb.add(lathe([[0.17, 0.04], [0.24, -0.3], [0.3, -0.82]], 22), 0x14140e, Z, Z, [1, 1, 0.9]);
    for (let i = 0; i < 9; i++) pb.add(sph(0.022, 6, 5), i % 3 ? 0xd8c8a0 : 0x7aff9a, [Math.sin(i * 0.7 - 2.8) * 0.15, 0.45 - Math.abs(i - 4) * 0.025, 0.14], Z, 1, i % 3 ? "lit" : "glow");
  }, (pb) => {
    headBase(pb, 0x8a6448, 0xd8d8d0, 0x7aff9a);
    pb.add(cloth(0.26, 0.32, 0.42, 0.06, 0.1), 0x0e0e0a, [0, 0.16, -0.04], [0.1, PI, 0]);
  }, D, (pb) => {
    pb.add(cyl(0.016, 0.02, 1.3, 6), N_WOOD, [-0.012, -0.62, 0.15], [0.2, 0, 0]).add(sph(0.06, 10, 8), 0x7aff9a, [-0.012, -0.05, 0.28], Z, 1, "glow");
  }, (pb) => { pb.add(sph(0.045, 8, 6), 0x7aff9a, [0.02, -0.66, 0.15], Z, 1, "glow"); }, { shin: (pb) => pb.add(taper([[0, -0.44, 0], [0, -0.64, -0.02], [0, -0.82, 0]], 0.05, 0.04, 8, 8), 0x8a6448) });
}
export function buildNusantaraMobParts(): Kinds {
  return {
    0: body10(bhayangkaraTorso, bhayangkaraHead, N_LOOK, kerisR, nShield),
    1: body10(bhayangkaraTorso, bhayangkaraHead, N_LOOK, nSpear, () => {}),
    3: body10(archerTorso, archerHead, { ...N_LOOK, pants: N_GREEN }, () => {}, nBow),
    4: guardianParts(),
    5: dukunParts(),
  };
}

// ═════════════════════════════════════ JEPANG ═════════════════════════════════════
const J_SKIN = 0xe0b896, J_HAIR = 0x0e0a08, J_RED = 0xa01c1c, J_RED2 = 0x6e1010, J_BLACK = 0x1c1a1e, J_LACQ = 0x2a2026, J_GOLD = 0xd8a840,
  J_STEEL = 0xd8dde4, J_WOOD = 0x4a3020, J_TAN = 0x9a8058, J_WHITE = 0xece8e0, J_PURP = 0x5a2a7a;
const J_LOOK: Look = { skin: J_SKIN, top: J_RED, sleeve: J_BLACK, pants: J_BLACK, boot: 0x2a2a2a };
/** Zirah lamelar (dō) bersisik merah berlis hitam + kusazuri (rok pelat). */
function doArmor(pb: PB, col: number, lace: number, heavy = false) {
  pb.add(lathe([[0.16, 0], [0.18, 0.2], [0.2, 0.42], [0.16, 0.55], [0.07, 0.6]], 20), J_BLACK, Z, Z, [1, 1, 0.8]);
  for (let r = 0; r < 5; r++) pb.add(lathe([[0.185 + r * 0.004, 0.14 + r * 0.075], [0.19 + r * 0.004, 0.2 + r * 0.075]], 20), r % 2 ? col : lace, Z, Z, [1.05, 1, 0.85]);
  for (let i = 0; i < 7; i++) { const a = -PI * 0.75 + (i / 6) * PI * 1.5; pb.add(box(0.11, heavy ? 0.32 : 0.24, 0.02), col, [Math.sin(a) * 0.21, -0.1, Math.cos(a) * 0.17], [0.15, a, 0]); }
  if (heavy) for (const s of [-1, 1]) pb.add(box(0.2, 0.18, 0.03), col, [s * 0.27, 0.5, 0], [0, 0, s * 0.5]);
}
function jinGasa(pb: PB, col: number) {
  pb.add(cone(0.24, 0.1, 22), col, [0, 0.13, 0]).add(cyl(0.24, 0.24, 0.012, 22), col, [0, 0.08, 0]);
}
function kabuto(pb: PB, col: number, crest: number) {
  pb.add(sph(0.15, 18, 12, ), col, [0, 0.05, -0.01], Z, [1.05, 0.9, 1.05]).add(lathe([[0.2, -0.02], [0.17, 0.04]], 22), col, [0, -0.03, -0.02]);
  for (const s of [-1, 1]) pb.add(taper([[s * 0.05, 0.12, 0.12], [s * 0.14, 0.26, 0.14], [s * 0.18, 0.4, 0.1]], 0.016, 0.006, 8, 6), crest);
}
function katanaR(pb: PB, len = 0.95) {
  pb.add(taper([[-0.012, -0.62, 0.18], [-0.012, -0.6, 0.18 + len * 0.5], [-0.012, -0.55, 0.18 + len]], 0.022, 0.006, 12, 4), J_STEEL)
    .add(cyl(0.04, 0.04, 0.012, 12), J_GOLD, [-0.012, -0.62, 0.17], [PI / 2, 0, 0]).add(cyl(0.016, 0.016, 0.2, 6), J_BLACK, [-0.012, -0.63, 0.06], [PI / 2, 0, 0]);
}
function yariR(pb: PB) {
  pb.add(cyl(0.017, 0.017, 2.6, 8), J_LACQ, [-0.012, -0.6, 0.5], [PI / 2 - 0.08, 0, 0]).add(cone(0.022, 0.32, 4), J_STEEL, [-0.012, -0.48, 1.86], [PI / 2 - 0.08, 0, 0]);
}
function yumiL(pb: PB) {
  // yumi asimetris panjang: pegangan di sepertiga bawah, bilah atas jauh lebih panjang
  bowAt(pb, 0.62, 0xb02020, J_LACQ, J_GOLD, J_WHITE, 0x9a8058, 0.42);
}
function ashigaruTorso(pb: PB) {
  doArmor(pb, J_LACQ, J_RED2);
  pb.add(cloth(0.06, 0.06, 0.6, 0, 0), J_RED, [0.12, 0.85, -0.16], [0, 0, 0]).add(box(0.2, 0.3, 0.005), J_WHITE, [0.12, 1.1, -0.16]);
  pb.add(sph(0.05, 8, 6), J_RED, [0.12, 1.12, -0.155], Z, [1, 1, 0.2]);
}
function ashigaruHead(pb: PB) { headBase(pb, J_SKIN, J_HAIR); jinGasa(pb, J_LACQ); }
function samuraiTorso(pb: PB) { doArmor(pb, J_RED, J_BLACK); pb.add(box(0.06, 0.06, 0.5), J_LACQ, [-0.18, 0.0, 0.02], [0.2, 0.3, 0]); }
function samuraiHead(pb: PB) { headBase(pb, J_SKIN, J_HAIR); kabuto(pb, J_RED2, J_GOLD); pb.add(box(0.15, 0.06, 0.02), J_BLACK, [0, -0.06, 0.13]); }
function heavyParts(): RegionPart[] {
  const H: Look = { skin: J_SKIN, top: J_RED, sleeve: J_RED2, pants: J_BLACK, boot: 0x2a2a2a };
  return body10((pb) => { doArmor(pb, J_RED, J_GOLD, true); pb.add(cloth(0.4, 0.5, 1.0, -0.05, -0.1), J_BLACK, [0, 0.48, -0.16], [0.08, PI, 0]); },
    (pb) => { headBase(pb, J_SKIN, J_HAIR); kabuto(pb, J_BLACK, J_GOLD); pb.add(box(0.16, 0.08, 0.03), J_RED2, [0, -0.06, 0.13]); for (const s of [-1, 1]) pb.add(cone(0.015, 0.05, 5), J_WHITE, [s * 0.04, -0.03, 0.15], [PI / 2, 0, 0]); },
    H, (pb) => katanaR(pb, 1.5), () => {}, { w: 1.18 });
}
function onmyojiParts(): RegionPart[] {
  const O: Look = { skin: J_SKIN, top: J_WHITE, sleeve: J_WHITE, pants: 0xb02a3a, boot: 0x2a2020 };
  const sleeve = (s: number): Limb => (pb) => pb.add(cloth(0.14, 0.24, 0.34, 0.04, 0.12), J_WHITE, [s * 0.015, -0.28, 0.0], Z);
  return body10((pb) => {
    pb.add(lathe([[0.15, 0], [0.17, 0.2], [0.18, 0.42], [0.14, 0.55], [0.07, 0.6]], 20), J_WHITE, Z, Z, [1, 1, 0.78]);
    pb.add(lathe([[0.17, 0.02], [0.23, -0.35], [0.3, -0.84]], 24), 0xb02a3a, Z, Z, [1, 1, 0.9]);
    pb.add(lathe([[0.172, 0.04], [0.172, 0.1]], 20), J_PURP, Z, Z, [1, 1, 0.8]);
  }, (pb) => {
    headBase(pb, J_SKIN, J_HAIR, 0x3a1a4a);
    for (const s of [-1, 1]) pb.add(taper([[s * 0.11, 0.02, -0.05], [s * 0.13, -0.25, -0.07], [s * 0.1, -0.5, -0.1]], 0.05, 0.025, 10, 8), J_HAIR);
    pb.add(box(0.12, 0.08, 0.04), J_BLACK, [0, 0.16, 0.0]);
  }, O, (pb) => { sleeve(-1)(pb); for (let i = 0; i < 3; i++) pb.add(box(0.06, 0.16, 0.004), 0xf6f0d8, [-0.03 + i * 0.03, -0.62, 0.18 + i * 0.01], [0, 0, (i - 1) * 0.3], 1, "glow"); },
    (pb) => { sleeve(1)(pb); pb.add(sph(0.04, 8, 6), 0xc890ff, [0.02, -0.64, 0.15], Z, 1, "glow"); });
}
export function buildJapanMobParts(): Kinds {
  return {
    0: body10(samuraiTorso, samuraiHead, J_LOOK, (pb) => katanaR(pb), () => {}),
    1: body10(ashigaruTorso, ashigaruHead, { ...J_LOOK, sleeve: J_TAN, pants: J_TAN }, yariR, () => {}),
    3: body10(ashigaruTorso, ashigaruHead, { ...J_LOOK, sleeve: J_TAN, pants: J_TAN }, () => {}, yumiL),
    4: heavyParts(),
    5: onmyojiParts(),
  };
}
void torsoAt;

const P10 = [-1, 0, 0, 0, -1, -1, 2, 3, 4, 5];
export const REGION_PARENTS: Record<0 | 1 | 3 | 4 | 5, number[]> = { 0: P10, 1: P10, 3: P10, 4: P10, 5: P10 };
export const NUSA_SCALE: Record<number, number> = { 0: 1.12, 1: 1.12, 3: 1.1, 4: 1.3, 5: 1.08 };
export const JAPAN_SCALE: Record<number, number> = { 0: 1.12, 1: 1.1, 3: 1.1, 4: 1.25, 5: 1.06 };

type MobLike = { anim: number; wind: number; id: number; freezeT: number; hitT: number };
/** Pose sendi per bagian (radian) — prajurit manusia: jalan, kuda-kuda, tebasan, tusukan tombak, tarik busur, rapal mantra. */
export function poseRegionPart(kind: number, part: number, e: MobLike, t: number, out: THREE.Euler) {
  out.set(0, 0, 0);
  if (e.freezeT > 0) return;
  const w = e.wind > 0 ? 1 : 0, wk = Math.min(1, Math.max(0, e.wind) * 2.2), strike = 1 - wk, snap = strike * strike * (3 - 2 * strike);
  const flinch = e.hitT > 0 ? Math.min(1, e.hitT * 6) : 0;
  const ph = e.anim * (kind === 4 ? 5.5 : 8.5) + e.id * 1.37, s = Math.sin(ph), run = Math.min(1, Math.abs(s) + 0.4);
  const breathe = Math.sin(t * 2.1 + e.id) * 0.03;
  switch (part) {
    case 0: out.x = 0.06 + Math.abs(s) * 0.04 + breathe - flinch * 0.3 + w * (kind === 4 ? -0.3 + snap * 0.7 : -0.08 + snap * 0.3); out.y = kind === 3 ? -0.6 + s * 0.04 : w ? (wk - 0.5) * 0.9 : s * 0.12; return;
    case 1: out.x = -0.04 + flinch * 0.3; out.y = kind === 3 ? 0.6 : Math.sin(t * 0.7 + e.id * 2.1) * 0.2; return;
    case 2:
      // pemanah: siku kanan diangkat sejajar bahu, tangan menarik tali sampai ke dagu (makin jauh saat membidik)
      if (kind === 3) { out.x = -1.57; out.z = -0.9; }
      else if (kind === 5) { out.x = w ? -2.6 * wk + snap * 1.2 - 0.4 : -0.8 + Math.sin(t * 2 + e.id) * 0.15; out.z = 0.2; }
      else if (kind === 1) { out.x = w ? -1.1 - wk * 0.3 + snap * 0.5 : -0.4 + s * 0.12; out.z = 0.08; }
      else { out.x = w ? -2.7 * wk + snap * 1.5 - 0.2 : -0.45 + s * 0.4 * run; out.z = w ? 0.25 + snap * 0.35 : 0.12; out.y = w ? -snap * 0.6 : 0; }
      return;
    case 3:
      // lengan busur lurus ke sasaran (badan menyamping −0.6 rad, lengan dikoreksi +0.6 rad agar busur tetap ke depan)
      if (kind === 3) { out.x = -1.57 - flinch * 0.2; out.z = 0.6; }
      // perisai: lengan atas maju, lengan bawah datar ke depan → muka tameng tegak menghadap musuh
      else if (kind === 0) { out.x = w ? -0.7 - flinch * 0.2 : -0.5 - s * 0.06 - flinch * 0.3; out.z = -0.12; }
      else if (kind === 4) { out.x = w ? -2.7 * wk + snap * 2 - 0.3 : -0.2 - s * 0.3; out.z = -0.25; }
      else { out.x = -0.5 - s * 0.3 * run - flinch * 0.3; out.z = -0.15; }
      return;
    case 4: out.x = -s * (kind === 4 ? 0.45 : 0.7) - (w ? 0.35 : 0); out.z = 0.04; return;
    case 5: out.x = s * (kind === 4 ? 0.45 : 0.7) + (w ? 0.25 : 0); out.z = -0.04; return;
    case 6:
      if (kind === 3) { out.z = 2.75 + (w ? wk * 0.25 : 0.05 * Math.sin(t * 2 + e.id)); return; }
      if (kind === 1) { out.x = w ? -0.8 * wk - 0.1 : -0.5 - s * 0.1; return; }
      out.x = w ? -1.3 * wk - 0.08 : -0.35 - Math.max(0, -s) * 0.6 * run - breathe; return;
    case 7:
      if (kind === 3) { out.x = 0; return; }
      if (kind === 0) { out.x = w ? -0.55 : -0.75 + s * 0.06; return; }
      out.x = -0.6 - Math.max(0, s) * 0.4 * run - flinch * 0.3; return;
    case 8: out.x = (w ? 0.35 : 0.08) + Math.max(0, Math.sin(ph + 1.1)) * 1.0 * run * (w ? 0.3 : 1); return;
    case 9: out.x = (w ? 0.25 : 0.08) + Math.max(0, Math.sin(ph + 1.1 + PI)) * 1.0 * run * (w ? 0.3 : 1); return;
  }
}