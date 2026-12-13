import * as THREE from "three";
import { PB, box, cone, cyl, sph, tor, type V3 } from "./builders";
import { cloth, lathe, plate, taper } from "./heroKit";

/**
 * Lantai 76-99 — MOB KROCO HD ZONA PERSIA (Persepolis Desert Ruins).
 * Tiap mob terdiri dari beberapa BAGIAN bersendi (satu InstancedMesh per bagian), sama seperti prajurit Qin.
 *
 * kind 0 = Persian Immortal (tombak & perisai bundar emas), 1 = Persian Immortal (pedang akinakes & perisai),
 * 3 = Simurgh Hatchling (burung api terbang rendah, Lantai 81+), 4 = Homa Stone Sentinel (patung singa-banteng, Lantai 86+),
 * 5 = Sand Wraith (roh gurun melayang, menembak bola pasir).
 */
export type PersiaPart = { lit: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null; pivot: V3 };
const Z: V3 = [0, 0, 0];
const PI = Math.PI, TAU = PI * 2;

// palet Persia: emas, perunggu, biru lapis lazuli, merah tua, krem
const SKIN = 0xc98f68, SKIN2 = 0xa8724f, GOLD = 0xe0b040, GOLD2 = 0xffd970, BRONZE = 0xa8743a, BRONZE2 = 0x7a5228,
  LAPIS = 0x1f3f8f, LAPIS2 = 0x3566c8, RED = 0x9a1f22, CREAM = 0xe8dcc0, LEATHER = 0x5a3a22, BOOT = 0x3a2416, STEEL = 0xd2d6dc;

function part(pivot: V3, fn: (pb: PB) => void, shift: V3 = Z): PersiaPart {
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
/** Urutan 10 bagian: [badan, kepala, lengan atas R, lengan atas L, paha L, paha R, lengan bawah R, lengan bawah L, betis L, betis R]. */
function body10(o: { torso: PersiaPart; head: PersiaPart; sR: V3; sL: V3; upR: Limb; upL: Limb; foreR: Limb; foreL: Limb; hL: V3; hR: V3; thigh: Limb; shin: Limb }): PersiaPart[] {
  return [
    o.torso, o.head,
    part(o.sR, o.upR), part(o.sL, o.upL),
    part(o.hL, o.thigh), part(o.hR, o.thigh),
    part(add3(o.sR, ELBOW(-1)), o.foreR, ELBOW(-1)), part(add3(o.sL, ELBOW(1)), o.foreL, ELBOW(1)),
    part(add3(o.hL, KNEE), o.shin, KNEE), part(add3(o.hR, KNEE), o.shin, KNEE),
  ];
}

// ───────────────────────── PERSIAN IMMORTAL ─────────────────────────
/** Zirah sisik perunggu-emas: deret sisik kecil melingkari dada. */
function scales(pb: PB, y0: number, rows: number, rad: number, a = GOLD, b = BRONZE) {
  for (let r = 0; r < rows; r++) {
    const y = y0 + r * 0.062, rr = rad * (1 - Math.abs(r - rows * 0.55) * 0.03);
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * TAU + (r % 2) * (PI / 16);
      pb.add(sph(0.034, 6, 4), (i + r) % 3 ? a : b, [Math.sin(ang) * rr, y, Math.cos(ang) * rr * 0.8], [0.3, ang, 0], [1, 1.2, 0.35]);
    }
  }
}
function immortalTorso(pb: PB) {
  // tunik merah sampai lutut + panel biru lapis di depan berlis emas
  pb.add(lathe([[0.15, 0], [0.16, 0.14], [0.18, 0.3], [0.2, 0.44], [0.17, 0.52], [0.07, 0.58]], 22), RED, Z, Z, [1, 1, 0.78])
    .add(lathe([[0.16, 0.02], [0.21, -0.2], [0.25, -0.4]], 22), RED, Z, Z, [1, 1, 0.85])
    .add(lathe([[0.252, -0.4], [0.256, -0.36]], 22), GOLD, Z, Z, [1, 1, 0.85]);
  pb.add(plate([[-0.08, 0], [0.08, 0], [0.09, -0.36], [-0.09, -0.36]], 0.012, 0.004), LAPIS, [0, -0.02, 0.2], [0.12, 0, 0])
    .add(plate([[-0.085, 0], [0.085, 0], [0.085, -0.03], [-0.085, -0.03]], 0.014, 0.004), GOLD, [0, -0.35, 0.235], [0.12, 0, 0]);
  for (let i = 0; i < 4; i++) pb.add(box(0.12, 0.012, 0.016), GOLD2, [0, -0.08 - i * 0.07, 0.212 + i * 0.008], [0.12, 0, 0]);
  scales(pb, 0.12, 6, 0.19);
  // sabuk biru lapis dengan medali emas
  pb.add(lathe([[0.178, 0], [0.18, 0.06]], 22), LAPIS2, [0, 0.03, 0], Z, [1, 1, 0.8])
    .add(sph(0.035, 12, 8), GOLD, [0, 0.06, 0.15], Z, [1, 1, 0.4]);
  // bahu sisik bertingkat + tali silang kulit
  for (const s of [1, -1]) {
    for (let k = 0; k < 3; k++) pb.add(plate([[-0.075, 0], [0.075, 0], [0.085, -0.065], [-0.085, -0.065]], 0.014, 0.004), k === 1 ? LAPIS : GOLD, [s * (0.21 + k * 0.02), 0.52 - k * 0.048, 0], [0, s * PI / 2, s * (0.5 + k * 0.12)]);
  }
  pb.add(taper([[0.16, 0.52, 0.1], [0, 0.3, 0.17], [-0.16, 0.06, 0.13]], 0.018, 0.016, 10, 5), LEATHER);
}
function immortalHead(pb: PB) {
  // kepala + topeng emas tanpa ekspresi + helm emas bergaris, kain pelindung leher krem
  pb.add(cyl(0.045, 0.05, 0.1, 10), SKIN2, [0, -0.02, 0]).add(sph(0.12, 16, 12), SKIN, [0, 0.12, 0], Z, [0.92, 1.05, 0.98]);
  pb.add(sph(0.122, 16, 12, ), GOLD, [0, 0.11, 0.025], Z, [0.9, 1.0, 0.92]);
  for (const s of [1, -1]) pb.add(box(0.04, 0.012, 0.012), 0x1a1008, [s * 0.042, 0.13, 0.13], [0, s * 0.25, 0]);
  pb.add(box(0.012, 0.06, 0.02), GOLD2, [0, 0.1, 0.135]).add(box(0.04, 0.006, 0.008), 0x3a2410, [0, 0.055, 0.128]);
  pb.add(lathe([[0.138, 0], [0.136, 0.06], [0.11, 0.14], [0.05, 0.21], [0.012, 0.27]], 20), GOLD, [0, 0.15, 0])
    .add(lathe([[0.142, 0], [0.144, 0.03]], 20), BRONZE2, [0, 0.15, 0]).add(sph(0.022, 8, 6), GOLD2, [0, 0.43, 0]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; pb.add(box(0.008, 0.18, 0.006), BRONZE2, [Math.sin(a) * 0.1, 0.25, Math.cos(a) * 0.1], [Math.cos(a) * -0.5, a, 0]); }
  pb.add(cloth(0.22, 0.3, 0.2, 0.04, 0.05), CREAM, [0, 0.13, -0.02], [0, 0, 0]);
}
function iUpper(s: number): Limb {
  return (pb) => pb.add(sph(0.06, 12, 10), RED).add(taper([[0, 0, 0], [s * 0.02, -0.16, 0], [s * 0.025, -0.3, 0.02]], 0.055, 0.046, 8, 8), RED)
    .add(sph(0.047, 10, 8), SKIN, [s * 0.025, -0.3, 0.02]);
}
function iFore(s: number): Limb {
  return (pb) => pb.add(taper([[s * 0.025, -0.3, 0.02], [s * 0.02, -0.45, 0.06], [s * 0.015, -0.56, 0.1]], 0.044, 0.037, 8, 8), SKIN)
    .add(lathe([[0.05, 0], [0.047, 0.13]], 12), BRONZE, [s * 0.02, -0.55, 0.09], [0.45, 0, 0])
    .add(lathe([[0.051, 0], [0.051, 0.015]], 12), GOLD, [s * 0.02, -0.42, 0.04], [0.45, 0, 0])
    .add(sph(0.04, 10, 8), LEATHER, [s * 0.012, -0.6, 0.13], Z, [0.85, 1, 0.8]);
}
const iThigh: Limb = (pb) => pb.add(taper([[0, 0, 0], [0, -0.22, 0.02], [0, -0.44, 0]], 0.075, 0.058, 8, 8), 0x4a2a20).add(sph(0.058, 10, 8), 0x4a2a20, [0, -0.44, 0]);
const iShin: Limb = (pb) => {
  pb.add(taper([[0, -0.44, 0], [0, -0.64, -0.02], [0, -0.82, 0]], 0.055, 0.045, 8, 8), 0x4a2a20)
    .add(sph(0.06, 12, 8), BRONZE, [0, -0.6, 0.03], Z, [0.9, 2.2, 0.6]).add(sph(0.04, 8, 6), GOLD, [0, -0.47, 0.05], Z, [1, 1, 0.6]);
  pb.add(sph(0.058, 12, 8), BOOT, [0, -0.86, 0.04], Z, [1, 0.6, 1.7]);
  for (let i = 0; i < 3; i++) pb.add(lathe([[0.05, 0], [0.05, 0.012]], 10), LEATHER, [0, -0.72 - i * 0.04, 0]);
};
function sunShield(pb: PB, at: V3, r = 0.3) {
  // perisai bundar emas, bintang matahari 8 sudut, paku di tepi.
  // REVISI: dibangun di bingkai sendiri lalu diputar searah lengan bawah → tegak menghadap musuh, bukan rebah ke atas.
  pb.group((q) => {
    q.add(cyl(r, r, 0.04, 30), BRONZE, [0, 0, 0], [PI / 2, 0, 0]).add(cyl(r * 0.92, r * 0.92, 0.045, 30), GOLD, [0, 0, 0.006], [PI / 2, 0, 0])
      .add(tor(r * 0.97, 0.014, TAU, 40), GOLD2, [0, 0, 0.022])
      .add(tor(r * 0.5, 0.009, TAU, 32), BRONZE2, [0, 0, 0.03])
      .add(sph(r * 0.22, 14, 10), GOLD2, [0, 0, 0.03], Z, [1, 1, 0.5]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      q.add(plate([[-0.03, 0], [0.03, 0], [0, r * 0.75]], 0.012, 0.003), i % 2 ? BRONZE2 : GOLD2, [0, 0, 0.03], [0, 0, a]);
    }
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; q.add(sph(0.014, 6, 5), GOLD2, [Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, 0.03]); }
    q.add(box(0.03, 0.12, 0.02), LEATHER, [0, 0, -0.03]);
  }, at, [1.22, 0, 0]);
}
function immortalParts(variant: 0 | 1): PersiaPart[] {
  return body10({
    torso: part([0, 0.95, 0], immortalTorso),
    head: part([0, 1.53, 0], immortalHead),
    sR: [-0.22, 1.45, 0], sL: [0.22, 1.45, 0], hL: [0.1, 0.92, 0], hR: [-0.1, 0.92, 0],
    upR: iUpper(-1), upL: iUpper(1), thigh: iThigh, shin: iShin,
    foreR: (pb) => {
      iFore(-1)(pb);
      if (variant === 0) {
        // tombak panjang emas dengan buntut bola (pomegranate) khas Pasukan Abadi
        pb.add(cyl(0.02, 0.02, 2.4, 8), GOLD, [-0.012, -0.6, 0.5], [PI / 2 - 0.1, 0, 0])
          .add(plate([[0, 0], [0.045, 0.07], [0.028, 0.26], [0, 0.34], [-0.028, 0.26], [-0.045, 0.07]], 0.016, 0.004), STEEL, [-0.012, -0.48, 1.69], [PI / 2 - 0.1, 0, 0])
          .add(sph(0.05, 10, 8), GOLD2, [-0.012, -0.72, -0.68]);
      } else {
        // akinakes: pedang pendek lurus bergagang emas
        pb.add(taper([[-0.012, -0.62, 0.18], [-0.012, -0.6, 0.5], [-0.012, -0.58, 0.78]], 0.034, 0.006, 10, 4), STEEL)
          .add(box(0.13, 0.03, 0.04), GOLD, [-0.012, -0.62, 0.17]).add(cyl(0.016, 0.016, 0.12, 6), GOLD2, [-0.012, -0.63, 0.08], [PI / 2, 0, 0]);
      }
    },
    foreL: (pb) => { iFore(1)(pb); sunShield(pb, [0.014, -0.67, 0.15], variant === 0 ? 0.3 : 0.26); },
  });
}

// ───────────────────────── SAND WRAITH (melayang, tanpa kaki) ─────────────────────────
const ROBE = 0x5c3a86, ROBE2 = 0x3c2560, SAND = 0xcdb184, SAND2 = 0xa8895e, EYE = 0x5ff6ff, TEAL = 0x2fd8c8;
function wraithParts(): PersiaPart[] {
  const torso = part([0, 0.9, 0], (pb) => {
    // jubah ungu compang-camping melebar ke bawah, ikat pinggang kain pasir & sabuk perunggu
    pb.add(lathe([[0.1, 0.55], [0.17, 0.42], [0.2, 0.2], [0.24, 0], [0.32, -0.35], [0.4, -0.65]], 20), ROBE, Z, Z, [1, 1, 0.82]);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, len = 0.25 + ((i * 37) % 7) * 0.05;
      pb.add(plate([[-0.06, 0], [0.06, 0], [0.01, -len]], 0.01, 0.003), i % 3 ? ROBE2 : SAND2, [Math.sin(a) * 0.36, -0.6, Math.cos(a) * 0.3], [0.2 * Math.cos(a), a, 0]);
    }
    pb.add(lathe([[0.205, 0], [0.21, 0.08]], 20), SAND, [0, 0.12, 0], Z, [1, 1, 0.82]).add(lathe([[0.212, 0], [0.214, 0.025]], 20), BRONZE, [0, 0.13, 0], Z, [1, 1, 0.82])
      .add(cloth(0.26, 0.32, 0.5, 0.05, 0.08), SAND, [0, 0.12, 0.16], [0.08, 0, 0])
      .add(sph(0.035, 10, 8), TEAL, [0, 0.45, 0.15], Z, 1, "glow").add(lathe([[0.04, 0], [0.042, 0.015]], 12), GOLD, [0, 0.445, 0.145], [PI / 2, 0, 0]);
    // syal pasir melilit leher & berkibar ke belakang
    pb.add(lathe([[0.14, 0], [0.15, 0.08], [0.11, 0.14]], 18), SAND, [0, 0.5, 0])
      .add(taper([[0.08, 0.56, -0.08], [0.2, 0.4, -0.35], [0.32, 0.3, -0.6]], 0.05, 0.015, 10, 5), SAND)
      .add(taper([[-0.08, 0.56, -0.08], [-0.24, 0.5, -0.32], [-0.4, 0.42, -0.5]], 0.04, 0.012, 10, 5), SAND2);
  });
  const head = part([0, 1.5, 0], (pb) => {
    // tudung dalam yang gelap, dua mata biru menyala
    pb.add(sph(0.11, 14, 10), 0x0a0610, [0, 0.08, 0.02])
      .add(lathe([[0.16, -0.06], [0.17, 0.05], [0.15, 0.17], [0.09, 0.26], [0.02, 0.32]], 18, PI * 0.15, PI * 1.7), ROBE, [0, 0, -0.02], [0, PI, 0])
      .add(lathe([[0.168, -0.06], [0.17, -0.03]], 18), SAND, [0, 0, -0.02]);
    for (const s of [1, -1]) pb.add(sph(0.022, 8, 6), EYE, [s * 0.045, 0.09, 0.115], Z, [1.3, 0.8, 0.6], "glow");
  });
  const upper = (s: number): Limb => (pb) => pb.add(sph(0.06, 10, 8), ROBE).add(taper([[0, 0, 0], [s * 0.03, -0.16, 0], [s * 0.04, -0.3, 0.02]], 0.07, 0.06, 8, 8), ROBE);
  const fore = (s: number, orb: boolean): Limb => (pb) => {
    pb.add(lathe([[0.05, 0], [0.09, 0.2], [0.1, 0.26]], 12), ROBE2, [s * 0.04, -0.3, 0.02], [PI, 0, 0])
      .add(taper([[s * 0.04, -0.46, 0.06], [s * 0.04, -0.56, 0.1]], 0.03, 0.022, 6, 6), 0x8a7a68)
      .add(lathe([[0.036, 0], [0.036, 0.03]], 10), GOLD, [s * 0.04, -0.47, 0.06], [0.4, 0, 0]);
    for (let f = 0; f < 4; f++) pb.add(taper([[s * (0.03 + f * 0.012), -0.58, 0.11], [s * (0.03 + f * 0.018), -0.66, 0.15]], 0.008, 0.004, 4, 4), 0x8a7a68);
    if (orb) pb.add(sph(0.1, 14, 10), TEAL, [s * 0.05, -0.74, 0.2], Z, 1, "glow").add(sph(0.06, 10, 8), 0xffffff, [s * 0.05, -0.74, 0.2], Z, 1, "glow");
  };
  return [torso, head, part([-0.22, 1.42, 0], upper(-1)), part([0.22, 1.42, 0], upper(1)),
    part(add3([-0.22, 1.42, 0], ELBOW(-1)), fore(-1, true), ELBOW(-1)), part(add3([0.22, 1.42, 0], ELBOW(1)), fore(1, false), ELBOW(1))];
}

// ───────────────────────── SIMURGH HATCHLING (terbang) ─────────────────────────
const FIRE = 0xff5a1a, FIRE2 = 0xffa030, FEATH = 0xd8302a, FEATH2 = 0xf0802a, BEAK = 0xe8b040;
function wing(s: number): Limb {
  return (pb) => {
    // sayap bertingkat: bulu primer panjang merah-emas, ujung menyala
    for (let i = 0; i < 9; i++) {
      const u = i / 8, len = 0.55 + u * 0.55, x = s * (0.12 + u * 0.85), y = 0.08 + Math.sin(u * PI) * 0.18;
      pb.add(plate([[-0.05, 0], [0.05, 0], [0.025, -len], [0, -len - 0.08], [-0.025, -len]], 0.012, 0.004), i % 2 ? FEATH : FEATH2, [x, y, -0.05 - u * 0.12], [PI / 2 + 0.2, 0, s * (0.35 + u * 0.75)]);
      if (i > 4) pb.add(plate([[-0.02, 0], [0.02, 0], [0, -0.18]], 0.008, 0.002), FIRE2, [x + s * 0.05, y, -0.05 - u * 0.12 - len * 0.9], [PI / 2, 0, s * (0.35 + u * 0.75)], 1, "glow");
    }
    pb.add(taper([[0, 0, 0], [s * 0.5, 0.18, -0.04], [s * 0.95, 0.24, -0.12]], 0.06, 0.025, 10, 6), FEATH);
    for (let i = 0; i < 6; i++) pb.add(sph(0.08, 8, 6), FEATH2, [s * (0.15 + i * 0.13), 0.1 + Math.sin(i * 0.5) * 0.08, -0.02], Z, [1.3, 0.4, 0.9]);
  };
}
function simurghParts(): PersiaPart[] {
  const body = part([0, 1.0, 0], (pb) => {
    pb.add(sph(0.26, 18, 14), FEATH, [0, 0, 0], Z, [0.9, 0.85, 1.3]).add(sph(0.2, 14, 10), FEATH2, [0, -0.06, 0.14], Z, [0.85, 0.8, 1])
      .add(sph(0.12, 10, 8), FIRE2, [0, -0.02, 0.2], Z, [1.1, 1.2, 0.6], "glow");
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; pb.add(plate([[-0.05, 0], [0.05, 0], [0, -0.16]], 0.01, 0.003), i % 2 ? FEATH2 : FEATH, [Math.sin(a) * 0.2, 0.05, Math.cos(a) * 0.26], [0.4, a, 0]); }
    // kaki bercakar emas terlipat
    for (const s of [1, -1]) {
      pb.add(taper([[s * 0.08, -0.18, 0.02], [s * 0.1, -0.34, 0.08], [s * 0.1, -0.44, 0.04]], 0.03, 0.018, 8, 6), BEAK);
      for (let k = -1; k <= 1; k++) pb.aim(cone(0.012, 0.08, 4), 0x2a1a10, [s * 0.1 + k * 0.025, -0.46, 0.08], [k * 0.3, -0.4, 1]);
    }
  });
  const head = part([0, 1.22, 0.28], (pb) => {
    pb.add(taper([[0, -0.1, -0.08], [0, 0.0, 0.0], [0, 0.12, 0.04]], 0.1, 0.08, 10, 8), FEATH)
      .add(sph(0.12, 14, 10), FEATH, [0, 0.18, 0.06], Z, [0.9, 0.95, 1.1])
      .aim(cone(0.045, 0.16, 8), BEAK, [0, 0.15, 0.22], [0, -0.4, 1]).aim(cone(0.03, 0.08, 6), 0x8a5a20, [0, 0.11, 0.2], [0, -0.8, 1]);
    for (const s of [1, -1]) pb.add(sph(0.022, 8, 6), 0xffe040, [s * 0.065, 0.21, 0.13], Z, 1, "glow").add(sph(0.01, 6, 5), 0x100808, [s * 0.072, 0.21, 0.145]);
    // jambul api bergelombang
    for (let i = 0; i < 6; i++) pb.add(plate([[-0.025, 0], [0.025, 0], [0, 0.22 + (i % 3) * 0.06]], 0.01, 0.003), i % 2 ? FIRE2 : FIRE, [0, 0.27, 0.02 - i * 0.05], [-0.5 - i * 0.18, 0, 0], 1, "glow");
  });
  const tail = part([0, 0.98, -0.3], (pb) => {
    // ekor panjang menjuntai seperti phoenix, ujung bulu mata api
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.16, len = 0.8 + (3 - Math.abs(i - 3)) * 0.18;
      const ex = Math.sin(a) * len, ez = -Math.cos(a) * len;
      pb.add(taper([[0, 0, 0], [ex * 0.5, -0.12, ez * 0.5], [ex, -0.32, ez]], 0.035, 0.01, 10, 5), i % 2 ? FEATH2 : FEATH)
        .add(sph(0.06, 10, 8), FIRE2, [ex, -0.32, ez], Z, [0.6, 0.3, 1.2], "glow").add(sph(0.03, 8, 6), 0xfff0a0, [ex, -0.31, ez], Z, 1, "glow");
    }
  });
  return [body, head, part([-0.14, 1.12, 0.02], wing(-1)), part([0.14, 1.12, 0.02], wing(1)), tail];
}

// ───────────────────────── HOMA STONE SENTINEL (patung singa-banteng) ─────────────────────────
const STONE = 0x8a7f6c, STONE2 = 0x6e6454, STONE3 = 0xa89a80, RUNE = 0xffc23a;
function sentinelParts(): PersiaPart[] {
  const rock = (pb: PB, r: number, at: V3, sc: V3, col = STONE) => pb.add(new THREE.IcosahedronGeometry(r, 1), col, at, Z, sc);
  return body10({
    torso: part([0, 1.05, 0], (pb) => {
      rock(pb, 0.42, [0, 0.42, 0], [1.25, 1.0, 0.85]); rock(pb, 0.3, [0, 0.0, 0], [1.2, 0.8, 0.85], STONE2);
      // dada berukir: sabuk emas, ukiran rune menyala
      pb.add(lathe([[0.36, 0], [0.37, 0.09]], 18), GOLD, [0, -0.02, 0], Z, [1, 1, 0.78]).add(plate([[-0.1, 0], [0.1, 0], [0.12, -0.3], [0, -0.38], [-0.12, -0.3]], 0.04, 0.01), STONE3, [0, 0.0, 0.25]);
      pb.add(plate([[-0.05, 0], [0.05, 0], [0.06, -0.2], [0, -0.26], [-0.06, -0.2]], 0.02, 0.005), RUNE, [0, -0.04, 0.29], Z, 1, "glow");
      for (const s of [1, -1]) {
        pb.add(plate([[0, 0], [0.14, 0.02], [0.12, -0.04], [0.02, -0.03]], 0.015, 0.004), RUNE, [s * 0.12, 0.5, 0.35], [0, s * 0.2, 0], 1, "glow");
        rock(pb, 0.26, [s * 0.5, 0.68, 0], [1.1, 0.9, 1], STONE3);
        pb.add(lathe([[0.12, 0], [0.13, 0.02]], 14), RUNE, [s * 0.58, 0.72, 0.12], [PI / 2, 0, 0], 1, "glow");
      }
    }),
    head: part([0, 1.88, 0.08], (pb) => {
      // kepala singa bersurai batu bergelung, tanduk banteng, mata emas menyala
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; rock(pb, 0.12, [Math.cos(a) * 0.24, 0.12 + Math.sin(a) * 0.22, -0.06], [1, 1, 0.8], i % 2 ? STONE2 : STONE); }
      rock(pb, 0.22, [0, 0.12, 0.06], [1, 1.05, 1], STONE3);
      pb.add(box(0.2, 0.12, 0.14), STONE3, [0, 0.04, 0.2]).add(box(0.1, 0.06, 0.06), STONE2, [0, 0.07, 0.28]);
      for (const s of [1, -1]) {
        pb.add(box(0.06, 0.025, 0.02), RUNE, [s * 0.07, 0.16, 0.25], [0, 0, s * -0.2], 1, "glow");
        pb.add(taper([[s * 0.18, 0.22, 0], [s * 0.36, 0.3, 0.02], [s * 0.42, 0.5, 0.08]], 0.06, 0.015, 12, 6), STONE3);
      }
    }),
    sR: [-0.62, 1.7, 0], sL: [0.62, 1.7, 0], hL: [0.2, 0.98, 0], hR: [-0.2, 0.98, 0],
    upR: (pb) => { rock(pb, 0.2, [-0.02, -0.15, 0], [0.9, 1.3, 0.9]); }, upL: (pb) => { rock(pb, 0.2, [0.02, -0.15, 0], [0.9, 1.3, 0.9]); },
    foreR: (pb) => { rock(pb, 0.19, [-0.02, -0.48, 0.06], [1, 1.4, 1], STONE2); rock(pb, 0.17, [-0.02, -0.74, 0.12], [1.2, 1, 1.1], STONE3); pb.add(lathe([[0.17, 0], [0.175, 0.04]], 12), GOLD, [-0.02, -0.4, 0.04], [0.3, 0, 0]); },
    foreL: (pb) => { rock(pb, 0.19, [0.02, -0.48, 0.06], [1, 1.4, 1], STONE2); rock(pb, 0.17, [0.02, -0.74, 0.12], [1.2, 1, 1.1], STONE3); pb.add(lathe([[0.17, 0], [0.175, 0.04]], 12), GOLD, [0.02, -0.4, 0.04], [0.3, 0, 0]); },
    thigh: (pb) => { rock(pb, 0.17, [0, -0.2, 0], [1, 1.5, 1], STONE2); },
    shin: (pb) => { rock(pb, 0.15, [0, -0.62, 0], [1, 1.6, 1]); rock(pb, 0.14, [0, -0.86, 0.08], [1.3, 0.6, 1.6], STONE2); for (let k = -1; k <= 1; k++) pb.aim(cone(0.03, 0.1, 4), STONE3, [k * 0.07, -0.88, 0.28], [0, -0.3, 1]); },
  });
}

export function buildPersiaMobParts(): Record<0 | 1 | 3 | 4 | 5, PersiaPart[]> {
  return { 0: immortalParts(0), 1: immortalParts(1), 3: simurghParts(), 4: sentinelParts(), 5: wraithParts() };
}
const P10 = [-1, 0, 0, 0, -1, -1, 2, 3, 4, 5];
export const PERSIA_PARENTS: Record<0 | 1 | 3 | 4 | 5, number[]> = { 0: P10, 1: P10, 3: [-1, 0, 0, 0, 0], 4: P10, 5: [-1, 0, 0, 0, 2, 3] };
export const PERSIA_SCALE: Record<number, number> = { 0: 1.14, 1: 1.12, 3: 1.25, 4: 1.0, 5: 1.12 };

type MobLike = { anim: number; wind: number; id: number; freezeT: number; hitT: number };
/** Pose sendi per bagian (radian). */
export function posePersiaPart(kind: number, part: number, e: MobLike, t: number, out: THREE.Euler) {
  out.set(0, 0, 0);
  if (e.freezeT > 0) return;
  const w = e.wind > 0 ? 1 : 0, wk = Math.min(1, Math.max(0, e.wind) * 2.2), strike = 1 - wk, snap = strike * strike * (3 - 2 * strike);
  const flinch = e.hitT > 0 ? Math.min(1, e.hitT * 6) : 0;
  if (kind === 3) {
    // Simurgh: kepakan sayap besar, ekor mengayun, menukik saat menyerang
    const flap = Math.sin(t * (w ? 16 : 9) + e.id);
    if (part === 0) { out.x = w ? 0.45 * snap : 0.1 + Math.sin(t * 2 + e.id) * 0.06; out.z = Math.sin(t * 1.3 + e.id) * 0.08; }
    else if (part === 1) { out.x = -0.15 - (w ? 0.3 * snap : 0) + Math.sin(t * 3 + e.id) * 0.06; out.y = Math.sin(t * 0.9 + e.id) * 0.3; }
    else if (part === 2) { out.z = -flap * 0.75 + 0.1; out.y = w ? -0.3 * snap : 0; }
    else if (part === 3) { out.z = flap * 0.75 - 0.1; out.y = w ? 0.3 * snap : 0; }
    else { out.x = 0.15 + Math.sin(t * 2.6 + e.id) * 0.14; out.y = Math.sin(t * 1.8 + e.id) * 0.2; }
    return;
  }
  if (kind === 5) {
    // Sand Wraith: tubuh bergoyang, tangan kanan mengangkat bola pasir lalu melempar
    const sway = Math.sin(t * 1.7 + e.id);
    if (part === 0) { out.x = 0.05 + sway * 0.04 - flinch * 0.3; out.z = sway * 0.06; }
    else if (part === 1) { out.x = -0.1 + Math.sin(t * 1.1 + e.id) * 0.08; out.y = Math.sin(t * 0.6 + e.id) * 0.3; }
    else if (part === 2) { out.x = w ? -2.2 * wk + snap * 1.4 - 0.4 : -0.9 + sway * 0.1; out.z = 0.2; }
    else if (part === 3) { out.x = -0.4 + Math.sin(t * 1.4 + e.id) * 0.12; out.z = -0.35; }
    else if (part === 4) { out.x = w ? -0.6 * wk - 0.2 : -0.9; }
    else { out.x = -0.5 + Math.sin(t * 2 + e.id) * 0.1; }
    return;
  }
  const ph = e.anim * (kind === 4 ? 5.5 : 8.5) + e.id * 1.37, s = Math.sin(ph), run = Math.min(1, Math.abs(s) + 0.4);
  const breathe = Math.sin(t * 2.1 + e.id) * 0.03;
  switch (part) {
    case 0:
      out.x = 0.08 + Math.abs(s) * 0.05 + breathe - flinch * 0.3 + w * (kind === 4 ? -0.35 + snap * 0.8 : -0.1 + snap * 0.35);
      out.y = w ? (kind === 0 ? -0.25 * wk : (wk - 0.5) * 1.1) : s * 0.15; out.z = s * (kind === 4 ? 0.08 : 0.04); return;
    case 1: out.x = -0.05 - w * 0.1 + flinch * 0.3; out.y = w ? 0 : Math.sin(t * 0.7 + e.id * 2.1) * 0.25; return;
    case 2:
      if (kind === 0) { out.x = w ? -0.9 - wk * 0.4 + snap * 0.6 : -0.35 + s * 0.15; out.y = 0.1; out.z = 0.1; }
      else if (kind === 4) { out.x = w ? -3.0 * wk + snap * 2.2 - 0.3 : -0.2 + s * 0.3; out.z = 0.25; }
      else { out.x = w ? -2.6 * wk + snap * 1.4 - 0.2 : -0.45 + s * 0.45 * run; out.z = w ? 0.25 + snap * 0.35 : 0.12; out.y = w ? -snap * 0.6 : 0; }
      return;
    case 3:
      if (kind === 4) { out.x = w ? -3.0 * wk + snap * 2.2 - 0.3 : -0.2 - s * 0.3; out.z = -0.25; }
      else { out.x = (w ? -0.65 : -0.5) - flinch * 0.3; out.z = -0.15; }
      return;
    case 4: out.x = -s * (kind === 4 ? 0.45 : 0.7) - (w ? 0.4 * (1 - snap * 0.4) : 0); out.z = kind === 4 ? 0.08 : 0.02; return;
    case 5: out.x = s * (kind === 4 ? 0.45 : 0.7) + (w ? 0.3 : 0); out.z = kind === 4 ? -0.08 : -0.02; return;
    case 6:
      if (kind === 0) { out.x = w ? -0.9 * wk - 0.05 : -0.55 - s * 0.1; return; }
      out.x = w ? -1.4 * wk - 0.08 : -0.35 - Math.max(0, -s) * 0.6 * run - breathe; return;
    case 7:
      if (kind === 4) { out.x = w ? -1.4 * wk - 0.08 : -0.35 - Math.max(0, s) * 0.6 * run; return; }
      out.x = w ? -0.6 : -0.75; return;
    case 8: out.x = (w ? 0.4 : 0.08) + Math.max(0, Math.sin(ph + 1.1)) * 1.0 * run * (w ? 0.3 : 1); return;
    case 9: out.x = (w ? 0.3 : 0.08) + Math.max(0, Math.sin(ph + 1.1 + PI)) * 1.0 * run * (w ? 0.3 : 1); return;
  }
}