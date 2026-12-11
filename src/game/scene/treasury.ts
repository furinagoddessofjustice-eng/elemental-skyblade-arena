// Harta Gate of Babylon (dipakai bersama oleh boss Gilgamesh & Gilgamesh yang bisa dimainkan).
// Semua senjata menghadap +Z (ujung di depan), pangkal/gagang di belakang. Satu geometri per jenis agar tetap
// bisa digambar dengan InstancedMesh (hemat draw call), plus material aura emas aditif untuk "cangkang" bercahaya.
import * as THREE from "three";
import { PB, box, cone, crystal, cyl, oct, shard, sph, tor, type V3 } from "./builders";

const PI = Math.PI;
const TAU = PI * 2;
const Z0: V3 = [0, 0, 0];
export const T_GOLD = 0xffd257, T_PALE = 0xfff4c8, T_DEEP = 0xd99a2a, T_RUBY = 0xff3a2a, T_WRAP = 0x7a2a18, T_STEEL = 0xfff9e6;

/** Lempeng pipih dari kontur (x, z) di bidang XZ dengan ketebalan `depth` pada sumbu Y (mata kapak, sirip). */
function slabXZ(points: readonly (readonly [number, number])[], depth: number) {
  const sh = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, z)));
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -depth / 2);
  g.rotateX(PI / 2);
  // ExtrudeGeometry punya grup material; builder hanya butuh posisi/normal/uv
  g.clearGroups();
  return g;
}
const crescent = (sd: number) => [[sd * 0.08, 0.6], [sd * 0.28, 0.52], [sd * 0.48, 0.34], [sd * 0.63, 0.48], [sd * 0.7, 0.82], [sd * 0.63, 1.16], [sd * 0.48, 1.3], [sd * 0.28, 1.12], [sd * 0.08, 1.04]] as const;
const innerBand = (sd: number) => [[sd * 0.08, 0.68], [sd * 0.3, 0.62], [sd * 0.36, 0.82], [sd * 0.3, 1.02], [sd * 0.08, 0.96]] as const;

/** 0 pedang emas, 1 tombak daun, 2 pedang bergelombang (flamberge), 3 kapak bermata ganda,
 *  4-9 harta raksasa Vimana (pedang panjang + lima tombak), 10 Merodach (pedang purba). */
export function treasureBuilders(): PB[] {
  const G = T_GOLD, P = T_PALE, D = T_DEEP, R = T_RUBY, W = T_WRAP;
  // 0: pedang panjang emas — bilah ber-fuller, ricasso, crossguard melengkung, permata, gagang berbalut & pommel
  const sword = new PB()
    .add(box(0.22, 0.035, 1.25), T_STEEL, [0, 0, 0.5])
    .add(box(0.07, 0.05, 1.2), G, [0, 0, 0.48])
    .aim(shard(0.22, 0.42, 0.16), T_STEEL, [0, 0, 1.12], [0, 0, 1])
    .add(box(0.3, 0.06, 0.16), D, [0, 0, -0.12])
    .add(box(0.72, 0.07, 0.09), G, [0, 0, -0.22])
    .aim(cone(0.055, 0.24, 5), G, [0.4, 0, -0.16], [1, 0, 0.8])
    .aim(cone(0.055, 0.24, 5), G, [-0.4, 0, -0.16], [-1, 0, 0.8])
    .add(oct(0.075), R, [0, 0.02, -0.22])
    .add(cyl(0.04, 0.045, 0.42, 6), W, [0, 0, -0.48], [PI / 2, 0, 0])
    .add(tor(0.046, 0.012, TAU, 8), G, [0, 0, -0.36]).add(tor(0.046, 0.012, TAU, 8), G, [0, 0, -0.6])
    .add(oct(0.085), G, [0, 0, -0.74]).add(oct(0.05), R, [0, 0, -0.8]);
  // 1: tombak daun — batang bercincin emas, soket, mata daun pipih dengan rusuk emas, sirip samping, ujung pantat
  const spear = new PB()
    .add(cyl(0.035, 0.04, 2.3, 6), D, [0, 0, -0.1], [PI / 2, 0, 0])
    .add(tor(0.05, 0.014, TAU, 8), G, [0, 0, -0.6]).add(tor(0.05, 0.014, TAU, 8), G, [0, 0, 0.3])
    .add(cyl(0.06, 0.045, 0.22, 6), G, [0, 0, 0.98], [PI / 2, 0, 0])
    .aim(crystal(0.16, 0.9, 4, 0.3, 0.35), T_STEEL, [0, 0, 1.06], [0, 0, 1])
    .aim(crystal(0.05, 0.75, 4, 0.3), G, [0, 0, 1.08], [0, 0, 1])
    .aim(shard(0.1, 0.32, 0.2), G, [0.08, 0, 1.02], [0.9, 0, -0.6])
    .aim(shard(0.1, 0.32, 0.2), G, [-0.08, 0, 1.02], [-0.9, 0, -0.6])
    .add(oct(0.06), R, [0, 0, 0.98])
    .aim(cone(0.05, 0.22, 5), G, [0, 0, -1.3], [0, 0, -1]);
  // 2: flamberge — bilah bergelombang meruncing, guard bersayap, permata
  const wavy = new PB()
    .add(cyl(0.035, 0.04, 0.42, 6), W, [0, 0, -0.55], [PI / 2, 0, 0]).add(oct(0.075), G, [0, 0, -0.8])
    .add(box(0.62, 0.07, 0.08), G, [0, 0, -0.3])
    .aim(shard(0.09, 0.3, 0.3), G, [0.31, 0, -0.3], [0.6, 0, 1]).aim(shard(0.09, 0.3, 0.3), G, [-0.31, 0, -0.3], [-0.6, 0, 1])
    .add(oct(0.06), R, [0, 0.02, -0.3]);
  for (let i = 0; i < 8; i++) {
    const z = -0.16 + i * 0.19, w = 0.23 - i * 0.017, off = Math.sin(i * 1.6) * 0.05;
    wavy.add(box(w, 0.035, 0.23), i % 2 ? P : 0xffe6a0, [off, 0, z], [0, Math.cos(i * 1.6) * 0.25, 0]);
  }
  wavy.add(box(0.05, 0.05, 1.5), G, [0, 0, 0.48]).aim(shard(0.12, 0.36, 0.2), P, [Math.sin(8 * 1.6) * 0.05, 0, 1.36], [0, 0, 1]);
  // 3: kapak perang bermata ganda — mata bulan sabit tebal, pita emas, soket permata, paku atas
  const axe = new PB()
    .add(cyl(0.04, 0.045, 1.9, 6), D, [0, 0, 0.05], [PI / 2, 0, 0])
    .add(tor(0.05, 0.014, TAU, 8), G, [0, 0, -0.4]).add(tor(0.05, 0.014, TAU, 8), G, [0, 0, -0.62])
    .add(slabXZ(crescent(1), 0.045), T_STEEL).add(slabXZ(crescent(-1), 0.045), T_STEEL)
    .add(slabXZ(innerBand(1), 0.065), G).add(slabXZ(innerBand(-1), 0.065), G)
    .add(box(0.16, 0.12, 0.52), G, [0, 0, 0.82])
    .add(oct(0.09), R, [0, 0.05, 0.82])
    .aim(cone(0.07, 0.44, 5), G, [0, 0, 1.12], [0, 0, 1])
    .add(oct(0.08), G, [0, 0, -0.9]);
  // ---- Harta Vimana (4-9): pedang panjang + lima macam tombak ----
  const v4 = new PB().add(box(0.24, 0.05, 2.6), P, [0, 0, 1.0]).aim(shard(0.24, 0.5, 0.22), P, [0, 0, 2.3], [0, 0, 1]).add(box(0.05, 0.07, 2.4), G, [0, 0, 0.95])
    .add(box(0.85, 0.1, 0.12), G, [0, 0, -0.3]).aim(cone(0.07, 0.28, 4), G, [0.47, 0, -0.22], [1, 0, 0.7]).aim(cone(0.07, 0.28, 4), G, [-0.47, 0, -0.22], [-1, 0, 0.7])
    .add(cyl(0.045, 0.045, 0.55, 6), D, [0, 0, -0.62], [PI / 2, 0, 0]).add(oct(0.1), R, [0, 0, -0.95]).add(oct(0.07), R, [0, 0, -0.3]);
  const v5 = new PB().add(cyl(0.04, 0.045, 2.9, 6), G, [0, 0, -0.25], [PI / 2, 0, 0]).aim(crystal(0.17, 1.0, 4, 0.32, 0.35), P, [0, 0, 1.15], [0, 0, 1])
    .add(tor(0.075, 0.028, TAU, 10), D, [0, 0, 1.12]).add(tor(0.06, 0.022, TAU, 10), D, [0, 0, 0.9]).aim(cone(0.06, 0.25, 4), D, [0, 0, -1.75], [0, 0, -1]);
  const v6 = new PB().add(cyl(0.04, 0.04, 2.9, 6), D, [0, 0, -0.25], [PI / 2, 0, 0]).aim(crystal(0.13, 0.85, 4, 0.2), P, [0, 0, 1.25], [0, 0, 1])
    .aim(shard(0.13, 0.5, 0.3), G, [0.05, 0, 1.2], [1, 0, -0.55]).aim(shard(0.13, 0.5, 0.3), G, [-0.05, 0, 1.2], [-1, 0, -0.55]).add(oct(0.09), R, [0, 0, 1.15]).add(tor(0.07, 0.025, TAU, 10), G, [0, 0, 1.0]);
  const v7 = new PB().add(cyl(0.045, 0.045, 2.8, 6), G, [0, 0, -0.3], [PI / 2, 0, 0]).aim(shard(0.34, 1.15, 0.16), P, [0, 0, 1.1], [0, 0, 1])
    .aim(cone(0.05, 0.3, 4), G, [0.22, 0, 1.12], [0.6, 0, -1]).aim(cone(0.05, 0.3, 4), G, [-0.22, 0, 1.12], [-0.6, 0, -1]).add(sph(0.11, 6, 5), 0xd0201c, [0, -0.12, 0.98], Z0, [1, 1.6, 1]).add(box(0.12, 0.12, 0.14), D, [0, 0, 1.05]);
  const v8 = new PB().add(cyl(0.04, 0.045, 2.6, 6), D, [0, 0, -0.4], [PI / 2, 0, 0]).aim(cone(0.16, 1.4, 6), 0xff6a3a, [0, 0, 1.6], [0, 0, 1])
    .add(tor(0.14, 0.03, TAU, 12), G, [0, 0, 1.05], [0, 0.35, 0]).add(tor(0.11, 0.028, TAU, 12), G, [0, 0, 1.4], [0, -0.35, 0]).add(tor(0.075, 0.024, TAU, 12), G, [0, 0, 1.75], [0, 0.35, 0]).add(tor(0.05, 0.02, TAU, 10), G, [0, 0, 2.0]);
  const v9 = new PB().add(cyl(0.04, 0.04, 2.6, 6), G, Z0, [PI / 2, 0, 0]).aim(crystal(0.15, 0.85, 4, 0.25), P, [0, 0, 1.25], [0, 0, 1]).aim(crystal(0.12, 0.6, 4, 0.25), P, [0, 0, -1.25], [0, 0, -1])
    .add(tor(0.07, 0.025, TAU, 10), D, [0, 0, 1.2]).add(tor(0.07, 0.025, TAU, 10), D, [0, 0, -1.2]).add(oct(0.1), R, [0, 0, 0]).add(box(0.08, 0.08, 0.5), D, [0, 0, 0]);
  // 10: Merodach (sesuai referensi) — pedang panjang lurus: bilah perak ramping dengan rusuk tengah & ukiran dekat pangkal,
  //     crossguard emas pucat melengkung seperti bulan sabit (ujung naik ke arah bilah), cincin biru, gagang emas, pommel bulat.
  const SILV = 0xe9edf3, SILV2 = 0xbfc6d2, PG = 0xe2cf7a, PG2 = 0xb9a24e, BLUE = 0x23308f;
  const mero = new PB()
    .add(box(0.2, 0.04, 2.25), SILV, [0, 0, 1.12])                 // bilah
    .add(box(0.035, 0.055, 2.15), 0xffffff, [0, 0, 1.08])           // rusuk tengah mengilap
    .add(box(0.21, 0.025, 2.2), SILV2, [0, 0, 1.11])                // tepi tajam
    .aim(shard(0.2, 0.32, 0.2), SILV, [0, 0, 2.24], [0, 0, 1])     // ujung runcing
    .add(box(0.16, 0.05, 0.24), SILV2, [0, 0, 0.17])                // ukiran dekat pangkal
    .add(box(0.05, 0.065, 0.16), PG, [0, 0, 0.14]);
  for (let i = 0; i < 3; i++) mero.add(box(0.03, 0.06, 0.04), 0x8a93a3, [-0.05 + i * 0.05, 0, 0.22]);
  // crossguard melengkung: ruas-ruas mengikuti busur (tengah di bawah, ujung naik ke arah bilah)
  const GN = 11;
  for (let i = 0; i < GN; i++) {
    const u = (i / (GN - 1)) * 2 - 1, x = u * 0.5, z = 0.02 + u * u * 0.17;
    const slope = Math.atan2(2 * u * 0.17, 0.5);
    mero.add(box(0.11, 0.075, 0.085 - Math.abs(u) * 0.02), i % 2 ? PG : PG2, [x, 0, z], [0, -slope, 0]);
  }
  mero.add(box(0.26, 0.09, 0.12), PG, [0, 0, 0.02])                 // pusat guard
    .add(sph(0.045, 8, 6), PG, [0.51, 0, 0.2]).add(sph(0.045, 8, 6), PG, [-0.51, 0, 0.2])
    .add(cyl(0.05, 0.05, 0.07, 10), BLUE, [0, 0, -0.08], [PI / 2, 0, 0])   // cincin biru
    .add(cyl(0.042, 0.052, 0.5, 10), PG, [0, 0, -0.37], [PI / 2, 0, 0])   // gagang emas meruncing
    .add(tor(0.05, 0.01, TAU, 10), PG2, [0, 0, -0.24]).add(tor(0.048, 0.01, TAU, 10), PG2, [0, 0, -0.5])
    .add(sph(0.075, 10, 8), PG, [0, 0, -0.66], Z0, [1, 1, 0.8])           // pommel bulat
    .add(tor(0.06, 0.016, TAU, 12), SILV, [0, 0, -0.7], [0, PI / 2, 0]);  // cincin perak pommel
  return [sword, spear, wavy, axe, v4, v5, v6, v7, v8, v9, mero];
}

/** Geometri lit (sudah digabung) untuk setiap jenis harta, urutan sama dengan `treasureBuilders`. */
export function treasureGeometries(): THREE.BufferGeometry[] {
  return treasureBuilders().map((b) => {
    const geo = b.geometry("lit");
    if (!geo) throw new Error("Missing treasure geometry");
    return geo;
  });
}

/** Material aura emas aditif (cangkang bercahaya seperti senjata Gate of Babylon raksasa). */
export function goldAuraMaterial(opacity = 0.4) {
  return new THREE.MeshBasicMaterial({ color: 0xffcf4a, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
}