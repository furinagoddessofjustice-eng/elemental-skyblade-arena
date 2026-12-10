// Boss rigs registry and elite monsters with thematic biological details and articulated poses.
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, crystal, cyl, gem, glowSprite, mats, outline, shard, sph, tor, type V3 } from "./builders";
import { buildWorldBosses } from "./worldBosses";
import { buildMiniBosses } from "./miniBosses";

const PI = Math.PI;
const TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const BN = 0xded3b8;

export interface BossRig {
  root: THREE.Group;
  scale: number;
  update: (e: Enemy, t: number, dt: number) => void;
}

/** Smoothed 0..1 "winding up an attack" value shared by every rig. */
function windUp() {
  let u = 0;
  return (e: Enemy, dt: number) => {
    u += ((e.wind > 0 && e.freezeT <= 0 ? 1 : 0) - u) * (1 - Math.exp(-9 * dt));
    return u;
  };
}

export const buildBosses = (): BossRig[] => {
  // 0..2 = slot boss biasa lama (fallback), 3..7 = World Boss & Gilgamesh, 8..15 = 8 boss biasa baru (MINI_BOSSES).
  const minis = buildMiniBosses();
  const rigs = [minis[2]!, minis[4]!, minis[0]!, ...buildWorldBosses(), ...minis];
  const solid = mats().lit.clone();
  solid.transparent = false;
  solid.opacity = 1;
  solid.depthWrite = true;
  for (const r of new Set(rigs)) {
    r.root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const m = o as THREE.Mesh;
        if (m.material === mats().lit) m.material = solid;
      }
    });
  }
  return rigs;
};

/** Bat / Gargoyle: horned winged shadow predator. */
export function batGeo() {
  const B = 0x1f1924, W = 0x3d2850, RD = 0xff3838;
  const pb = new PB()
    .add(sph(0.34, 8, 6), B, [0, 0, 0], Z, [1, 0.9, 1.25])
    .add(sph(0.24, 7, 5), W, [0, 0.08, 0.28])
    .aim(cone(0.06, 0.22, 4), B, [0.12, 0.24, 0.26], [0.3, 1, -0.1])
    .aim(cone(0.06, 0.22, 4), B, [-0.12, 0.24, 0.26], [-0.3, 1, -0.1]);
  for (const s of [1, -1]) {
    pb.add(sph(0.05, 5, 4), RD, [s * 0.11, 0.08, 0.38])
      .aim(cone(0.03, 0.14, 4), 0xffffff, [s * 0.06, -0.08, 0.38], [0, -1, 0.2]);
    for (let i = 0; i < 4; i++) {
      pb.aim(crystal(0.18, 0.95 - i * 0.14, 4, 0.25, 0.12), i % 2 ? W : B, [s * 0.2, 0.06, -0.02], [s, 0.5 - i * 0.45, -0.1 * i]);
    }
  }
  return pb.geometry("lit")!;
}

/** Brute: hulking horned juggernaut with spiked boulder club and skull pauldron. */
export function bruteGeo() {
  const SK = 0x58677c, SK2 = 0x3a4556, AR = 0x221c20, RD = 0xff4828, WD = 0x443022;
  const pb = new PB()
    .add(sph(0.78, 10, 8), SK, [0, 1.25, 0], Z, [1.18, 1, 0.92])
    .add(sph(0.54, 8, 6), SK2, [0, 0.62, 0], Z, [1.12, 0.8, 0.92])
    .add(tor(0.62, 0.09, TAU, 12), AR, [0, 0.85, 0], [PI / 2, 0, 0])
    .add(sph(0.32, 8, 6), SK, [0, 1.98, 0.26])
    .add(box(0.44, 0.1, 0.1), 0x14141c, [0, 2.05, 0.52])
    .add(box(0.28, 0.14, 0.16), SK2, [0, 1.82, 0.5])
    .aim(cyl(0.22, 0.12, 1.5, 6), WD, [1.18, 0.95, 0.82], [0.1, 0.6, 1]);
  for (let i = 0; i < 6; i++) {
    pb.aim(cone(0.07, 0.26, 4), BN, [1.22, 1.25 + Math.sin(i * 2.2) * 0.14, 1.32 + Math.cos(i * 2.2) * 0.14], [Math.cos(i * 1.3), Math.sin(i * 1.3), 0.3]);
  }
  for (const s of [1, -1]) {
    pb.add(sph(0.06, 5, 4), RD, [s * 0.11, 1.98, 0.55])
      .aim(cone(0.06, 0.28, 4), BN, [s * 0.13, 1.86, 0.58], [s * 0.2, 1, 0.3])
      .aim(crystal(0.1, 0.48, 5, 0.2), BN, [s * 0.24, 2.14, 0.2], [s * 0.7, 1, 0])
      .add(cyl(0.24, 0.28, 0.58, 6), SK2, [s * 0.36, 0.28, 0])
      .aim(cyl(0.22, 0.28, 0.92, 6), SK, [s * 0.98, 1.15, 0.1], [s * 0.25, -1, 0.2])
      .add(sph(0.32, 7, 6), SK2, [s * 1.1, 0.64, 0.2])
      .add(sph(0.38, 7, 6), AR, [s * 0.88, 1.7, 0]);
    for (let i = 0; i < 2; i++) {
      pb.aim(crystal(0.09, 0.4, 4, 0.25), BN, [s * (0.82 + i * 0.16), 1.92, 0], [s * (0.3 + i * 0.6), 1, 0]);
    }
  }
  return pb.geometry("lit")!;
}

/** Shaman: hooded void acolyte in bone mask, floating halo, and crystalline runic staff. */
export function shamanGeo() {
  const RB = 0x48205a, RB2 = 0x281235, SK = 0x6ca04c, OR = 0xff9028, WD = 0x3d281a;
  const pb = new PB()
    .add(cyl(0.22, 0.48, 0.96, 8), RB, [0, 0.48, 0])
    .add(tor(0.32, 0.05, TAU, 10), RB2, [0, 0.52, 0], [PI / 2, 0, 0])
    .add(sph(0.29, 8, 6), BN, [0, 1.18, 0.05], Z, [0.95, 1.05, 1])
    .add(sph(0.32, 8, 6), RB2, [0, 1.22, -0.08])
    .add(box(0.14, 0.12, 0.12), BN, [0, 0.98, 0.24])
    .add(cyl(0.035, 0.035, 1.9, 5), WD, [0.42, 0.92, 0.22])
    .add(sph(0.16, 7, 6), OR, [0.42, 1.95, 0.22])
    .add(tor(0.24, 0.035, 4.2, 10), 0xffd560, [0.42, 1.95, 0.22], [0, 0, 1])
    .aim(cyl(0.06, 0.05, 0.46, 5), SK, [0.32, 0.86, 0.16], [0.5, -0.2, 0.6])
    .aim(cyl(0.06, 0.05, 0.46, 5), SK, [-0.3, 0.76, 0.14], [-0.4, -1, 0.4]);
  for (const s of [1, -1]) {
    pb.add(sph(0.06, 5, 4), 0x0f0814, [s * 0.1, 1.18, 0.29])
      .add(sph(0.035, 4, 3), OR, [s * 0.1, 1.18, 0.33])
      .aim(cone(0.06, 0.52, 4), BN, [s * 0.22, 1.45, 0], [s * 0.6, 1, -0.2])
      .aim(cone(0.04, 0.26, 4), BN, [s * 0.38, 1.54, 0.02], [s, 0.4, 0.5]);
  }
  for (let i = 0; i < 3; i++) {
    pb.aim(crystal(0.08, 0.52, 4, 0.2, 0.3), 0xcc3b2d, [(i - 1) * 0.11, 1.4, -0.19], [(i - 1) * 0.35, 1, -0.6]);
  }
  for (let i = 0; i < 5; i++) {
    pb.add(sph(0.045, 4, 3), BN, [(i - 2) * 0.08, 0.88 - Math.abs(i - 2) * 0.03, 0.24]);
  }
  return pb.geometry("lit")!;
}

function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number) {
  o.position.set(x, y, z);
  return o;
}