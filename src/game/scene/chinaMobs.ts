import * as THREE from "three";
import { PB, box, cone, cyl, sph, type V3 } from "./builders";
import { cloth, lathe, plate, taper } from "./heroKit";

/**
 * REVISI Lantai 51-75 — MOB KROCO HD: PRAJURIT KERAJAAN TIONGKOK.
 * Sama seperti frostMobs/volcanoMobs: tiap prajurit dirakit dari 6 BAGIAN bersendi (badan, kepala, lengan kanan,
 * lengan kiri, kaki kiri, kaki kanan), masing-masing satu InstancedMesh yang diputar pada sendinya tiap frame.
 *
 * kind 0 = Prajurit Pedang & Perisai, 1 = Prajurit Tombak (Qiang), 3 = Pendekar Pedang Ganda (pengawal cepat),
 * 4 = Pengawal Berat Guandao, 5 = Pemanah Chu-ko-nu (busur silang beruntun).
 */
export type ChinaPart = { lit: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null; pivot: V3 };
const Z: V3 = [0, 0, 0];
const PI = Math.PI, TAU = PI * 2;

// palet: zirah lamelar pernis hitam/merah marun, paku emas, jubah merah, celana putih gading, kulit hangat
const SKIN = 0xe9c0a0, SKIN2 = 0xd4a283, HAIR = 0x15100e, LAC = 0x1d1a1e, LAC2 = 0x2c2629, MAROON = 0x6e1418, RED = 0xa81e22, RED2 = 0xc8322c,
  GOLD = 0xd8a63a, GOLD2 = 0xf2cf6a, IVORY = 0xe8e0cc, CLOTH = 0x3a2c22, BOOT = 0x181412, STEEL = 0xc9d0d8, STEEL2 = 0x8c96a2, WOOD = 0x5a3a22, JADE = 0x4fd0a0;

function part(pivot: V3, fn: (pb: PB) => void): ChinaPart {
  const pb = new PB();
  fn(pb);
  return { lit: pb.geometry("lit"), glow: pb.geometry("glow"), pivot };
}

/** Rompi zirah lamelar: deret pelat kecil melingkari dada & perut, paku emas, sabuk kulit dengan gesper giok. */
function lamellar(pb: PB, y0: number, rows: number, rad: number, col = LAC, trim = MAROON) {
  for (let r = 0; r < rows; r++) {
    const y = y0 + r * 0.075, rr = rad * (1 - Math.abs(r - rows * 0.6) * 0.035);
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + (r % 2) * (PI / n);
      pb.add(box(0.07, 0.07, 0.018), r % 2 ? col : LAC2, [Math.sin(a) * rr, y, Math.cos(a) * rr * 0.78], [0.08, a, 0]);
      if (i % 2 === 0) pb.add(sph(0.008, 5, 4), GOLD, [Math.sin(a) * (rr + 0.012), y + 0.02, Math.cos(a) * (rr + 0.012) * 0.78]);
    }
  }
  pb.add(lathe([[rad + 0.01, 0], [rad + 0.012, 0.05]], 20), trim, [0, y0 + rows * 0.075 - 0.01, 0], Z, [1, 1, 0.78]);
}
/** Badan prajurit: jubah merah, rok zirah, sabuk, rompi lamelar, bahu (dipanggil dari bagian badan, pivot di pinggul). */
function soldierTorso(pb: PB, o: { heavy?: boolean; robe?: number; plate?: number; cape?: boolean; light?: boolean } = {}) {
  const robe = o.robe ?? RED, w = o.heavy ? 1.25 : o.light ? 0.9 : 1;
  // jubah dalam (lathe pinggang → dada)
  pb.add(lathe([[0.15 * w, 0], [0.155 * w, 0.12], [0.17 * w, 0.3], [0.19 * w, 0.44], [0.17 * w, 0.52], [0.07, 0.58]], 20), robe, Z, Z, [1, 1, 0.75]);
  // rok jubah berlapis sampai lutut + panel zirah depan-belakang
  pb.add(lathe([[0.16 * w, 0.02], [0.2 * w, -0.18], [0.25 * w, -0.4]], 20, 0, TAU), robe, Z, Z, [1, 1, 0.85]);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    pb.add(plate([[-0.05, 0], [0.05, 0], [0.06, -0.3], [-0.06, -0.3]], 0.012, 0.004), i % 2 ? LAC : (o.plate ?? LAC2), [Math.sin(a) * 0.2 * w, -0.03, Math.cos(a) * 0.17 * w], [Math.cos(a) * 0.18, a, 0]);
  }
  lamellar(pb, 0.12, o.light ? 3 : 5, 0.18 * w, o.plate ?? LAC);
  // sabuk kulit, gesper giok
  pb.add(lathe([[0.168 * w, 0], [0.17 * w, 0.06]], 20), CLOTH, [0, 0.02, 0], Z, [1, 1, 0.78])
    .add(box(0.07, 0.05, 0.02), GOLD, [0, 0.05, 0.14 * w]).add(sph(0.016, 8, 6), JADE, [0, 0.05, 0.152 * w], Z, 1, "glow");
  // bahu: pauldron lamelar melengkung
  for (const s of [1, -1]) {
    for (let k = 0; k < 3; k++) pb.add(plate([[-0.07, 0], [0.07, 0], [0.08, -0.06], [-0.08, -0.06]], 0.012, 0.004), k % 2 ? LAC2 : LAC, [s * (0.21 + k * 0.02) * w, 0.52 - k * 0.045, 0], [0, s * PI / 2, s * (0.5 + k * 0.12)]);
    pb.add(sph(0.012, 6, 5), GOLD, [s * 0.22 * w, 0.54, 0.0]);
  }
  // kerah silang jubah (gaya hanfu)
  pb.add(taper([[-0.08, 0.56, 0.08], [0, 0.44, 0.13], [0.06, 0.36, 0.13]], 0.014, 0.012, 8, 5), IVORY)
    .add(taper([[0.08, 0.56, 0.08], [0.02, 0.48, 0.13]], 0.014, 0.012, 6, 5), IVORY);
  if (o.cape) pb.add(cloth(0.34 * w, 0.5 * w, 0.95, -0.06, -0.12), MAROON, [0, 0.56, -0.15 * w], [0.12, PI, 0]);
}
function soldierHead(pb: PB, helm: "cone" | "cap" | "heavy" | "band", plume = RED) {
  // kepala & wajah (mata sipit tegas, alis tebal)
  pb.add(sph(0.12, 16, 12), SKIN, [0, 0.12, 0.0], Z, [0.92, 1.05, 0.98])
    .add(sph(0.085, 14, 10), SKIN, [0, 0.06, 0.03], Z, [0.92, 0.85, 0.95])
    .add(cyl(0.045, 0.05, 0.1, 10), SKIN2, [0, -0.02, 0]);
  for (const s of [1, -1]) {
    pb.add(box(0.04, 0.012, 0.01), 0x120c0a, [s * 0.042, 0.12, 0.108], [0, s * 0.3, s * -0.12])
      .add(box(0.045, 0.013, 0.01), HAIR, [s * 0.044, 0.148, 0.104], [0, s * 0.3, s * 0.15]);
  }
  pb.add(box(0.03, 0.006, 0.006), 0x9a5a4a, [0, 0.045, 0.108]).aim(cone(0.012, 0.03, 6), SKIN2, [0, 0.09, 0.118], [0, -1, 0.5]);
  pb.add(sph(0.123, 14, 10), HAIR, [0, 0.16, -0.02], Z, [0.95, 0.8, 0.98]);
  if (helm === "cone") {
    // helm kerucut baja berpinggiran pernis, pelindung leher lamelar, jumbai merah di puncak
    pb.add(lathe([[0.135, 0], [0.13, 0.05], [0.1, 0.13], [0.04, 0.2], [0.012, 0.25]], 18), STEEL2, [0, 0.16, 0])
      .add(lathe([[0.14, 0], [0.142, 0.03]], 18), LAC, [0, 0.15, 0]).add(cyl(0.012, 0.012, 0.08, 6), GOLD, [0, 0.43, 0]);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; pb.aim(cone(0.025, 0.2, 5), plume, [Math.cos(a) * 0.02, 0.47, Math.sin(a) * 0.02], [Math.cos(a) * 0.9, -0.6, Math.sin(a) * 0.9]); }
    for (let i = 0; i < 7; i++) { const a = PI * 0.25 + (i / 6) * PI * 1.5; pb.add(box(0.06, 0.09, 0.012), i % 2 ? LAC : LAC2, [Math.sin(a + PI) * 0.135, 0.1, Math.cos(a + PI) * 0.13], [-0.25, a + PI, 0]); }
  } else if (helm === "cap") {
    // topi kain bersanggul miring khas pemanah (gaya terakota Qin) + ikat kepala merah
    pb.add(sph(0.06, 12, 10), HAIR, [0.05, 0.27, -0.03]).add(lathe([[0.065, 0], [0.07, 0.04], [0.03, 0.08]], 14), CLOTH, [0.05, 0.27, -0.03], [0, 0, -0.35])
      .add(lathe([[0.126, 0], [0.128, 0.03]], 18), plume, [0, 0.16, 0], Z, [1, 1, 1]);
    pb.add(taper([[0, 0.17, -0.12], [0.02, 0.05, -0.2], [0.05, -0.1, -0.22]], 0.012, 0.004, 8, 4), plume);
  } else if (helm === "heavy") {
    // helm berat bersayap dengan pelindung pipi, topeng besi, jambul bulu merah tebal
    pb.add(lathe([[0.145, 0], [0.145, 0.07], [0.12, 0.15], [0.05, 0.22], [0.015, 0.25]], 20), LAC, [0, 0.14, 0])
      .add(lathe([[0.15, 0], [0.152, 0.025]], 20), GOLD, [0, 0.14, 0])
      .add(plate([[-0.03, 0], [0.03, 0], [0.012, 0.09], [-0.012, 0.09]], 0.01, 0.003), GOLD, [0, 0.22, 0.13], [-0.3, 0, 0]);
    for (const s of [1, -1]) {
      pb.add(plate([[0, 0], [0.06, 0.02], [0.05, -0.12], [0, -0.1]], 0.012, 0.004), LAC2, [s * 0.11, 0.12, 0.06], [0, s * 0.9, 0])
        .add(plate([[0, 0], [0.14, 0.12], [0.18, 0.06], [0.04, -0.02]], 0.01, 0.003), GOLD, [s * 0.13, 0.25, -0.02], [0, s * PI / 2, 0]);
    }
    pb.add(box(0.15, 0.04, 0.02), STEEL2, [0, 0.07, 0.115]);
    for (let i = 0; i < 12; i++) { const a = -0.6 + (i / 11) * 1.2; pb.aim(cone(0.03, 0.32, 5), plume, [0, 0.38, -0.02], [Math.sin(a) * 0.4, 0.7, -0.8]); }
  } else {
    // ikat kepala & sanggul (pendekar cepat), pita panjang berkibar
    pb.add(sph(0.055, 12, 10), HAIR, [0, 0.29, -0.04]).add(cyl(0.02, 0.02, 0.05, 8), GOLD, [0, 0.33, -0.04])
      .add(lathe([[0.127, 0], [0.129, 0.035]], 18), plume, [0, 0.17, 0]);
    for (const s of [1, -1]) pb.add(taper([[s * 0.03, 0.19, -0.12], [s * 0.08, 0.05, -0.26], [s * 0.1, -0.15, -0.3]], 0.016, 0.006, 8, 4), plume);
  }
}
function arm(pb: PB, s: number, w = 1, armorCol = LAC) {
  // lengan atas (lengan jubah merah) + pelindung lengan lamelar + tangan bersarung
  pb.add(sph(0.06 * w, 12, 10), RED).add(taper([[0, 0, 0], [s * 0.02, -0.16, 0.0], [s * 0.025, -0.3, 0.02]], 0.055 * w, 0.045 * w, 8, 8), RED)
    .add(taper([[s * 0.025, -0.3, 0.02], [s * 0.02, -0.45, 0.06], [s * 0.015, -0.56, 0.1]], 0.045 * w, 0.038 * w, 8, 8), RED2)
    .add(lathe([[0.05 * w, 0], [0.047 * w, 0.13]], 12), armorCol, [s * 0.02, -0.55, 0.09], [0.45, 0, 0])
    .add(sph(0.04 * w, 10, 8), CLOTH, [s * 0.012, -0.6, 0.13], Z, [0.85, 1, 0.8]);
}
function leg(pb: PB, w = 1) {
  pb.add(taper([[0, 0, 0], [0, -0.22, 0.02], [0, -0.44, 0.0]], 0.075 * w, 0.058 * w, 8, 8), IVORY)
    .add(taper([[0, -0.44, 0.0], [0, -0.64, -0.02], [0, -0.82, 0.0]], 0.055 * w, 0.045 * w, 8, 8), IVORY);
  // pembalut betis (puttee) silang & sepatu bot kain hitam ujung naik
  for (let i = 0; i < 4; i++) pb.add(lathe([[0.056 * w, 0], [0.054 * w, 0.03]], 12), CLOTH, [0, -0.52 - i * 0.07, -0.01], [0.15 * (i % 2 ? 1 : -1), 0, 0]);
  pb.add(sph(0.06, 12, 8), BOOT, [0, -0.86, 0.04], Z, [1, 0.62, 1.75]).add(cyl(0.05, 0.055, 0.09, 10), BOOT, [0, -0.82, 0])
    .aim(cone(0.025, 0.06, 6), BOOT, [0, -0.85, 0.14], [0, 0.6, 1]);
}
function sword(pb: PB, len: number, at: V3, dir: V3) {
  // jian lurus: bilah baja berpunggung, pelindung tangan emas, gagang terbungkus, rumbai merah
  const [x, y, z] = at;
  pb.aim(cyl(0.022, 0.026, len, 4), STEEL, [x + dir[0] * len / 2, y + dir[1] * len / 2, z + dir[2] * len / 2], dir)
    .aim(cone(0.024, 0.08, 4), STEEL, [x + dir[0] * (len + 0.04), y + dir[1] * (len + 0.04), z + dir[2] * (len + 0.04)], dir)
    .aim(box(0.12, 0.025, 0.035), GOLD, [x, y, z], dir)
    .aim(cyl(0.016, 0.016, 0.16, 6), CLOTH, [x - dir[0] * 0.08, y - dir[1] * 0.08, z - dir[2] * 0.08], dir)
    .aim(cone(0.025, 0.12, 6), RED, [x - dir[0] * 0.2, y - dir[1] * 0.2 - 0.05, z - dir[2] * 0.2], [0, -1, 0]);
}

// ───────────────────────── 0 · PRAJURIT PEDANG & PERISAI ─────────────────────────
function swordShieldParts(): ChinaPart[] {
  const torso = part([0, 0.95, 0], (pb) => soldierTorso(pb));
  const head = part([0, 1.53, 0.0], (pb) => soldierHead(pb, "cone"));
  const armR = part([-0.22, 1.45, 0], (pb) => { arm(pb, -1); sword(pb, 0.78, [-0.012, -0.62, 0.17], [0, -0.15, 1]); });
  const armL = part([0.22, 1.45, 0], (pb) => {
    arm(pb, 1);
    // perisai kayu oval berlapis kulit merah, motif taotie emas di tengah
    pb.add(sph(0.3, 18, 12), WOOD, [0.09, -0.48, 0.16], [0, 0, 0], [0.75, 1.0, 0.18])
      .add(sph(0.28, 18, 12), MAROON, [0.095, -0.48, 0.175], Z, [0.72, 0.96, 0.16])
      .add(sph(0.075, 12, 10), GOLD, [0.1, -0.48, 0.225], Z, [1, 1, 0.4])
      .add(sph(0.02, 6, 5), JADE, [0.1, -0.48, 0.25], Z, 1, "glow");
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; pb.add(sph(0.012, 6, 5), GOLD2, [0.1 + Math.cos(a) * 0.19, -0.48 + Math.sin(a) * 0.25, 0.21]); }
  });
  return [torso, head, armR, armL, part([0.1, 0.92, 0], (pb) => leg(pb)), part([-0.1, 0.92, 0], (pb) => leg(pb))];
}
// ───────────────────────── 1 · PRAJURIT TOMBAK ─────────────────────────
function spearParts(): ChinaPart[] {
  const torso = part([0, 0.95, 0], (pb) => soldierTorso(pb, { plate: 0x2a1a1c }));
  const head = part([0, 1.53, 0.0], (pb) => soldierHead(pb, "cone", RED2));
  const armR = part([-0.22, 1.45, 0], (pb) => {
    arm(pb, -1);
    // tombak qiang panjang: gagang kayu merah, mata tombak daun, jumbai bulu merah di leher mata tombak
    pb.add(cyl(0.022, 0.022, 2.5, 8), 0x7a2a1a, [-0.012, -0.6, 0.55], [PI / 2 - 0.1, 0, 0])
      .aim(cone(0.05, 0.3, 4), STEEL, [-0.012, -0.47, 1.93], [0, 0.1, 1])
      .add(cyl(0.03, 0.03, 0.05, 8), GOLD, [-0.012, -0.48, 1.78], [PI / 2 - 0.1, 0, 0]);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; pb.aim(cone(0.022, 0.18, 4), RED2, [-0.012 + Math.cos(a) * 0.02, -0.49 + Math.sin(a) * 0.02, 1.74], [Math.cos(a) * 0.5, Math.sin(a) * 0.5 - 0.6, -0.6]); }
  });
  const armL = part([0.22, 1.45, 0], (pb) => arm(pb, 1));
  return [torso, head, armR, armL, part([0.1, 0.92, 0], (pb) => leg(pb)), part([-0.1, 0.92, 0], (pb) => leg(pb))];
}
// ───────────────────────── 3 · PENDEKAR PEDANG GANDA (pengawal istana cepat) ─────────────────────────
function dualBladeParts(): ChinaPart[] {
  const torso = part([0, 0.95, 0], (pb) => {
    soldierTorso(pb, { light: true, robe: 0x1c2a3a, plate: 0x1a1a22 });
    // selendang biru-perak menyilang
    pb.add(taper([[0.16, 0.5, 0.1], [0.0, 0.3, 0.16], [-0.16, 0.05, 0.12]], 0.025, 0.022, 10, 5), 0x9ab8d8);
  });
  const head = part([0, 1.53, 0.0], (pb) => soldierHead(pb, "band", 0x3a7ab8));
  const blade = (s: number) => (pb: PB) => {
    pb.add(sph(0.055, 12, 10), 0x1c2a3a).add(taper([[0, 0, 0], [s * 0.02, -0.3, 0.02], [s * 0.015, -0.56, 0.1]], 0.05, 0.036, 8, 8), 0x1c2a3a)
      .add(sph(0.038, 10, 8), CLOTH, [s * 0.012, -0.6, 0.13]);
    // dao melengkung ramping
    pb.add(taper([[s * 0.012, -0.62, 0.2], [s * 0.012, -0.55, 0.55], [s * 0.012, -0.4, 0.86]], 0.03, 0.006, 10, 4), STEEL)
      .add(box(0.1, 0.022, 0.03), GOLD, [s * 0.012, -0.62, 0.18]).add(cyl(0.015, 0.015, 0.13, 6), CLOTH, [s * 0.012, -0.64, 0.09], [PI / 2, 0, 0]);
  };
  return [torso, head, part([-0.2, 1.45, 0], blade(-1)), part([0.2, 1.45, 0], blade(1)), part([0.09, 0.92, 0], (pb) => leg(pb, 0.92)), part([-0.09, 0.92, 0], (pb) => leg(pb, 0.92))];
}
// ───────────────────────── 4 · PENGAWAL BERAT GUANDAO ─────────────────────────
function heavyParts(): ChinaPart[] {
  const torso = part([0, 1.0, 0], (pb) => {
    soldierTorso(pb, { heavy: true, cape: true, plate: 0x231c1e });
    // pelat dada cermin perunggu (huxinjing) & kepala singa emas di sabuk
    for (const s of [1, -1]) pb.add(sph(0.08, 14, 10), GOLD, [s * 0.1, 0.36, 0.2], Z, [1, 1, 0.25]).add(sph(0.05, 12, 8), GOLD2, [s * 0.1, 0.36, 0.215], Z, [1, 1, 0.2]);
    pb.add(sph(0.08, 12, 10), GOLD, [0, 0.06, 0.2], Z, [1.1, 0.9, 0.5]).add(box(0.1, 0.02, 0.02), 0x1a0a08, [0, 0.03, 0.24]);
    for (const s of [1, -1]) pb.add(sph(0.016, 6, 5), RED2, [s * 0.03, 0.08, 0.245], Z, 1, "glow");
  });
  const head = part([0, 1.62, 0.0], (pb) => soldierHead(pb, "heavy"));
  const armR = part([-0.28, 1.54, 0], (pb) => {
    arm(pb, -1, 1.25);
    // guandao: gagang panjang, bilah bulan sabit lebar berukir naga, duri belakang
    pb.add(cyl(0.028, 0.028, 2.6, 8), 0x3a1a12, [-0.015, -0.3, 0.2], [0.08, 0, 0])
      .add(plate([[0, 0], [0.09, 0.04], [0.14, 0.32], [0.06, 0.62], [-0.02, 0.5], [0.0, 0.15]], 0.02, 0.005), STEEL, [-0.015, 0.98, 0.3], [0, PI / 2, 0])
      .add(taper([[-0.015, 1.15, 0.27], [-0.015, 1.35, 0.33], [-0.015, 1.5, 0.3]], 0.012, 0.006, 8, 4), GOLD2, Z, Z, 1, "glow")
      .add(cyl(0.04, 0.04, 0.08, 8), GOLD, [-0.015, 0.98, 0.26], [0.08, 0, 0])
      .aim(cone(0.03, 0.14, 4), STEEL2, [-0.015, 1.05, 0.15], [0, 0.4, -1])
      .aim(cone(0.035, 0.18, 6), GOLD, [-0.015, -1.62, 0.1], [0, -1, 0]);
  });
  const armL = part([0.28, 1.54, 0], (pb) => arm(pb, 1, 1.25));
  return [torso, head, armR, armL, part([0.13, 0.97, 0], (pb) => leg(pb, 1.25)), part([-0.13, 0.97, 0], (pb) => leg(pb, 1.25))];
}
// ───────────────────────── 5 · PEMANAH CHU-KO-NU ─────────────────────────
function crossbowParts(): ChinaPart[] {
  const torso = part([0, 0.95, 0], (pb) => {
    soldierTorso(pb, { light: true, robe: 0x7a2a1e });
    // tabung anak panah di punggung
    pb.add(cyl(0.06, 0.055, 0.5, 10), MAROON, [0.08, 0.35, -0.2], [0.25, 0, -0.3]);
    for (let i = 0; i < 5; i++) pb.add(cyl(0.006, 0.006, 0.2, 4), IVORY, [0.02 + (i % 3) * 0.025, 0.64 + (i % 2) * 0.02, -0.26 + (i % 2) * 0.02], [0.25, 0, -0.3]);
  });
  const head = part([0, 1.53, 0.0], (pb) => soldierHead(pb, "cap", RED2));
  const armR = part([-0.22, 1.45, 0], (pb) => {
    arm(pb, -1);
    // chu-ko-nu: badan kayu, lengan busur melengkung, MAGAZIN baut di atas & tuas kokang
    const cx = -0.012, cy = -0.58, cz = 0.32;
    pb.add(box(0.07, 0.07, 0.62), WOOD, [cx, cy, cz])
      .add(box(0.06, 0.18, 0.34), 0x6a4428, [cx, cy + 0.12, cz + 0.06])
      .add(taper([[cx - 0.36, cy + 0.02, cz + 0.2], [cx, cy + 0.05, cz + 0.32], [cx + 0.36, cy + 0.02, cz + 0.2]], 0.02, 0.02, 10, 6), 0x3a2414)
      .add(taper([[cx - 0.36, cy + 0.02, cz + 0.2], [cx, cy + 0.04, cz + 0.02], [cx + 0.36, cy + 0.02, cz + 0.2]], 0.004, 0.004, 8, 4), IVORY)
      .add(taper([[cx, cy + 0.2, cz - 0.08], [cx, cy + 0.32, cz - 0.3], [cx, cy + 0.1, cz - 0.42]], 0.014, 0.012, 8, 5), GOLD);
    for (let i = 0; i < 3; i++) pb.add(cyl(0.005, 0.005, 0.32, 4), IVORY, [cx + (i - 1) * 0.015, cy + 0.2, cz + 0.08], [PI / 2, 0, 0]).aim(cone(0.01, 0.04, 4), STEEL, [cx + (i - 1) * 0.015, cy + 0.2, cz + 0.26], [0, 0, 1]);
  });
  const armL = part([0.22, 1.45, 0], (pb) => arm(pb, 1));
  return [torso, head, armR, armL, part([0.1, 0.92, 0], (pb) => leg(pb)), part([-0.1, 0.92, 0], (pb) => leg(pb))];
}

export function buildChinaMobParts(): Record<0 | 1 | 3 | 4 | 5, ChinaPart[]> {
  return { 0: swordShieldParts(), 1: spearParts(), 3: dualBladeParts(), 4: heavyParts(), 5: crossbowParts() };
}
export const CHINA_PARENTS: Record<0 | 1 | 3 | 4 | 5, number[]> = { 0: [-1, 0, 0, 0, -1, -1], 1: [-1, 0, 0, 0, -1, -1], 3: [-1, 0, 0, 0, -1, -1], 4: [-1, 0, 0, 0, -1, -1], 5: [-1, 0, 0, 0, -1, -1] };
export const CHINA_SCALE: Record<number, number> = { 0: 1.12, 1: 1.12, 3: 1.08, 4: 1.3, 5: 1.1 };

type MobLike = { anim: number; wind: number; id: number; freezeT: number; hitT: number };
/** Pose sendi per bagian (radian) — gerak prajurit terlatih: kuda-kuda rendah, ayunan senjata yang jelas, langkah berirama. */
export function poseChinaPart(kind: number, part: number, e: MobLike, t: number, out: THREE.Euler) {
  out.set(0, 0, 0);
  if (e.freezeT > 0) return;
  const ph = e.anim * (kind === 3 ? 11 : kind === 4 ? 6 : 8.5) + e.id * 1.37, s = Math.sin(ph), w = e.wind > 0 ? 1 : 0;
  const wk = Math.min(1, Math.max(0, e.wind) * 2.2);            // 1 = baru mulai ancang-ancang, 0 = saat memukul
  const breathe = Math.sin(t * 2.1 + e.id) * 0.03;
  const look = Math.sin(t * 0.7 + e.id * 2.1) * 0.25;
  // REVISI v3: pose lebih hidup — ayunan lengan berlawanan dengan kaki, pinggang berputar mengikuti langkah,
  // ancang-ancang ditarik jauh ke belakang lalu dilepas cepat (kurva ease), dan tubuh tersentak mundur saat terkena pukulan.
  const strike = 1 - wk, snap = strike * strike * (3 - 2 * strike);       // 0 → 1 dengan percepatan di akhir (tebasan tajam)
  const flinch = e.hitT > 0 ? Math.min(1, e.hitT * 6) : 0;
  const run = Math.min(1, Math.abs(s) + 0.4);
  switch (part) {
    case 0: // badan: condong ke depan saat berlari, pinggang memutar, memuntir penuh saat menebas
      out.x = 0.1 + Math.abs(s) * 0.06 + breathe - flinch * 0.35 + w * (kind === 4 ? -0.3 + snap * 0.65 : kind === 5 ? 0.02 : -0.1 + snap * 0.35);
      out.y = w ? (kind === 1 || kind === 5 ? -0.25 * wk : (wk - 0.5) * 1.3) : s * 0.18;
      out.z = s * 0.05;
      return;
    case 1: // kepala: menatap waspada, sedikit menoleh, mengunci sasaran saat menyerang
      out.x = -0.05 - w * 0.12 + flinch * 0.3 - Math.abs(s) * 0.03; out.y = w ? 0 : look - s * 0.12; return;
    case 2: // lengan kanan (senjata utama)
      if (kind === 0) { out.x = w ? -2.6 * wk + snap * 1.4 - 0.2 : -0.45 + s * 0.45 * run; out.z = w ? 0.25 + snap * 0.35 : 0.12; out.y = w ? -snap * 0.6 : 0; }
      else if (kind === 1) { out.x = w ? -0.9 - wk * 0.3 + snap * 0.5 : -0.35 + s * 0.15; out.y = 0.1; out.z = w ? 0.05 : 0.1; }
      else if (kind === 3) { out.x = w ? -2.3 * wk + snap * 1.3 - 0.3 : -0.7 + s * 0.6; out.z = w ? 0.9 * snap : 0.3; out.y = w ? -0.7 * snap : 0; }
      else if (kind === 4) { out.x = w ? -2.9 * wk + snap * 1.6 - 0.2 : -0.3 + s * 0.2; out.z = w ? 0.35 : 0.14; }
      else { out.x = -1.35 + (w ? -0.1 + Math.sin(t * 22) * 0.03 * wk : Math.sin(t * 1.4 + e.id) * 0.06 + s * 0.08); out.y = 0.2; }
      return;
    case 3: // lengan kiri (perisai / tangan penopang)
      if (kind === 0) { out.x = -0.95 - w * 0.4 - flinch * 0.3; out.z = -0.35; out.y = -0.45; }
      else if (kind === 1) { out.x = w ? -1.0 - snap * 0.4 : -0.85 - s * 0.1; out.z = -0.25; out.y = -0.55; }
      else if (kind === 3) { out.x = w ? -1.6 * wk + snap * 0.6 - 0.4 : -0.6 - s * 0.6; out.z = w ? -0.9 * snap : -0.3; out.y = w ? 0.6 * snap : 0; }
      else if (kind === 4) { out.x = w ? -2.4 * wk + snap * 1.4 - 0.2 : -0.6 - s * 0.12; out.z = -0.25; out.y = -0.4; }
      else { out.x = -1.25; out.y = -0.5; out.z = -0.2; }
      return;
    case 4: out.x = -s * (kind === 4 ? 0.5 : 0.7) - (w ? 0.35 * (1 - snap * 0.5) : 0); out.z = w ? 0.12 : 0.02; return;   // kaki kiri: melangkah maju saat menebas
    case 5: out.x = s * (kind === 4 ? 0.5 : 0.7) + (w ? 0.3 : 0); out.z = w ? -0.12 : -0.02; return;                     // kaki kanan: kuda-kuda
  }
}