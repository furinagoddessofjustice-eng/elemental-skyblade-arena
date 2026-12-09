// The three mini-bosses and elite monsters with thematic biological details and articulated poses.
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, crystal, cyl, gem, glowSprite, mats, outline, shard, sph, tor, type V3 } from "./builders";
import { buildWorldBosses } from "./worldBosses";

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

/** Iblis Bara: horned infernal demon with molten core, spiked basalt shoulders, and massive burning claws. */
function buildDemon(): BossRig {
  const root = new THREE.Group();
  const SK = 0x220e12, SK2 = 0x441618, LAVA = 0xff5414, HOT = 0xffc454, WG = 0x5a1216, AR = 0x181014;
  const b = new PB()
    .add(sph(0.66, 10, 8), SK, [0, 1.48, 0.05], [0.25, 0, 0], [1.32, 1, 0.88])
    .add(sph(0.48, 9, 7), SK2, [0, 0.85, -0.05], Z, [1.05, 0.9, 0.82])
    .add(box(0.65, 0.28, 0.4), AR, [0, 1.5, -0.15], [0.2, 0, 0])
    .add(gem(0.22, 0.68, 0.5), LAVA, [0, 1.46, 0.54], [0.25, 0, 0], 1, "glow")
    .add(gem(0.1, 0.36, 0.5), HOT, [0, 1.46, 0.58], [0.25, 0, 0], 1, "glow")
    .aim(cyl(0.12, 0.18, 0.75, 6), SK, [0, 0.72, -0.6], [0, -0.3, -1])
    .aim(cyl(0.08, 0.12, 0.75, 6), SK2, [0, 0.46, -1.18], [0, -0.5, -1])
    .aim(crystal(0.14, 0.55, 4, 0.3), BN, [0, 0.3, -1.5], [0, 0.2, -1]);
  for (let i = 0; i < 7; i++) {
    b.add(gem(0.06, 0.32 + (i % 2) * 0.16, 0.5), i % 2 ? HOT : LAVA, [Math.cos(i * 1.8) * 0.58, 1.2 + Math.sin(i * 2.5) * 0.36, 0.38 + Math.sin(i * 1.3) * 0.14], [0, 0, i * 1.1], 1, "glow");
  }
  for (let i = 0; i < 5; i++) {
    b.aim(crystal(0.11, 0.55 + (i % 2) * 0.2, 5, 0.25), AR, [0, 1.98 - i * 0.28, -0.42 - Math.sin(i * 0.8) * 0.12], [0, 0.7, -1]);
  }
  for (const s of [1, -1]) {
    b.aim(cyl(0.22, 0.28, 0.65, 6), SK, [s * 0.36, 0.6, 0.1], [s * 0.15, -1, 0.45])
      .aim(cyl(0.14, 0.18, 0.55, 6), SK2, [s * 0.42, 0.26, 0.02], [0, -1, -0.35])
      .add(box(0.32, 0.14, 0.46), 0x10080a, [s * 0.42, 0.06, 0.1])
      .add(sph(0.38, 8, 6), AR, [s * 0.84, 1.82, 0]);
    for (let i = 0; i < 3; i++) {
      b.aim(cone(0.06, 0.24, 4), BN, [s * (0.32 + i * 0.1), 0.08, 0.38], [0, -0.2, 1]);
      b.aim(crystal(0.1, 0.52 + i * 0.14, 5, 0.25), AR, [s * (0.76 + i * 0.12), 1.98, -0.1 + i * 0.1], [s * (0.4 + i * 0.4), 1, 0]);
    }
  }
  b.build(root);
  root.add(at(glowSprite(0xff5414, 2.8, 0.55), 0, 1.48, 0.62));

  const wings = [1, -1].map((s) => {
    const w = new THREE.Group();
    w.position.set(s * 0.42, 1.88, -0.38);
    const pb = new PB();
    for (let i = 0; i < 5; i++) {
      const a = 1.15 - i * 0.42;
      const len = 2.4 - Math.abs(i - 1) * 0.3;
      const d: V3 = [s * Math.cos(a), Math.sin(a), -0.35];
      pb.aim(crystal(0.35, len, 4, 0.3, 0.1), i % 2 ? WG : 0x2e080c, Z, d)
        .aim(crystal(0.05, len * 1.08, 4, 0.2), AR, [0, 0, 0.03], d);
    }
    pb.build(w);
    root.add(w);
    return { w, s };
  });

  const head = new THREE.Group();
  head.position.set(0, 2.05, 0.44);
  const h = new PB()
    .add(sph(0.32, 9, 7), SK2, Z, Z, [1, 0.95, 1.15])
    .add(box(0.52, 0.12, 0.22), SK, [0, 0.1, 0.25], [0.35, 0, 0])
    .add(box(0.32, 0.18, 0.32), SK, [0, -0.1, 0.32])
    .add(gem(0.12, 0.32, 0.5), LAVA, [0, -0.22, 0.28], [PI / 2, 0, 0], 1, "glow");
  for (const s of [1, -1]) {
    h.add(gem(0.06, 0.18, 0.5), HOT, [s * 0.14, 0.04, 0.35], [0, 0, s * 1.1], 1, "glow")
      .aim(crystal(0.14, 0.68, 6, 0.1), AR, [s * 0.22, 0.16, -0.02], [s, 0.75, -0.25])
      .aim(crystal(0.11, 0.75, 6, 0.1), BN, [s * 0.64, 0.54, -0.15], [s * 0.15, 1, 0.55]);
    for (let i = 0; i < 3; i++) h.aim(cone(0.04, 0.18, 4), BN, [s * (0.05 + i * 0.08), -0.2, 0.44], [0, -1, 0.1]);
  }
  h.build(head);

  const jaw = new THREE.Group();
  jaw.position.set(0, -0.22, 0.14);
  const j = new PB().add(box(0.32, 0.1, 0.38), SK, [0, -0.06, 0.18]);
  for (let i = 0; i < 4; i++) j.aim(cone(0.04, 0.18, 4), BN, [-0.11 + i * 0.073, 0.05, 0.32], [0, 1, 0.1]);
  j.build(jaw);
  head.add(jaw);
  root.add(head);

  const arms = [1, -1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.92, 1.76, 0.06);
    const pb = new PB()
      .add(cyl(0.18, 0.22, 0.72, 6), SK, [0, -0.36, 0])
      .add(cyl(0.22, 0.28, 0.66, 6), SK2, [0, -0.98, 0.1], [-0.2, 0, 0])
      .add(tor(0.26, 0.04, TAU, 12), LAVA, [0, -1.14, 0.12], [PI / 2, 0, 0], 1, "glow")
      .add(sph(0.29, 8, 6), SK, [0, -1.4, 0.18]);
    for (let i = 0; i < 4; i++) pb.aim(crystal(0.08, 0.55, 4, 0.2), BN, [(i - 1.5) * 0.13, -1.48, 0.32], [(i - 1.5) * 0.18, -0.7, 1]);
    pb.build(a);
    root.add(a);
    return a;
  });

  const wu = windUp();
  return {
    root,
    scale: 1.45,
    update: (e, t, dt) => {
      const up = wu(e, dt);
      root.position.y = Math.sin(t * 2.5) * 0.08;
      for (const { w, s } of wings) w.rotation.y = s * (0.28 + Math.sin(t * 3.2) * 0.22 + up * 0.45);
      arms[0]!.rotation.x = -0.2 - up * 1.1 + Math.sin(t * 2) * 0.08;
      arms[1]!.rotation.x = -0.2 - up * 0.6 + Math.sin(t * 2 + 1) * 0.08;
      head.rotation.x = up * 0.45 + Math.sin(t * 2.2) * 0.05;
      jaw.rotation.x = up * 0.5 + Math.sin(t * 3.5) * 0.06;
    },
  };
}

/** Malaikat Maut: hooded void reaper with skeletal wings, soul lantern, and massive curved scythe. */
function buildReaper(): BossRig {
  const root = new THREE.Group();
  const CL = 0x120d18, CL2 = 0x241830, HO = 0x3d2850, VO = 0xb46cff, VHOT = 0xe4b8ff;
  const b = new PB()
    .add(cyl(0.34, 0.78, 1.85, 10), CL, [0, 0.95, 0], Z, [1.05, 1, 0.9])
    .add(tor(0.55, 0.06, TAU, 14), HO, [0, 1.25, 0], [PI / 2, 0, 0])
    .add(sph(0.42, 9, 7), CL2, [0, 1.9, -0.05])
    .add(box(0.68, 0.28, 0.42), CL, [0, 1.88, -0.15], [0.25, 0, 0]);
  for (let i = 0; i < 6; i++) {
    b.add(gem(0.06, 0.4, 0.5), i % 2 ? VHOT : VO, [Math.cos(i * 1.6) * 0.48, 1.1 + Math.sin(i * 2.3) * 0.32, 0.38 + Math.sin(i * 1.2) * 0.12], [0, 0, i * 1.1], 1, "glow");
  }
  b.build(root);

  const head = new THREE.Group();
  head.position.set(0, 2.1, 0.1);
  const h = new PB()
    .add(sph(0.38, 10, 8), CL, Z, Z, [0.95, 1.2, 1.1])
    .add(sph(0.24, 8, 6), 0x060408, [0, -0.06, 0.14])
    .add(sph(0.06, 5, 4), VO, [0.1, -0.04, 0.24], Z, 1, "glow")
    .add(sph(0.06, 5, 4), VO, [-0.1, -0.04, 0.24], Z, 1, "glow");
  for (let i = 0; i < 5; i++) {
    h.aim(crystal(0.06, 0.35, 4, 0.2), VO, [Math.cos((i * TAU) / 5) * 0.26, 0.24, Math.sin((i * TAU) / 5) * 0.26], [0, 1, 0], 1, "glow");
  }
  h.build(head);
  root.add(head);

  // Skeletal feather wings
  const wings = [1, -1].map((s) => {
    const w = new THREE.Group();
    w.position.set(s * 0.38, 1.95, -0.28);
    const pb = new PB();
    for (let i = 0; i < 6; i++) {
      const len = 2.6 - i * 0.25;
      pb.aim(crystal(0.12, len, 4, 0.2), CL2, Z, [s * (0.8 - i * 0.1), 0.9 - i * 0.25, -0.2])
        .aim(shard(0.08, len * 0.9), VO, [0, 0, 0.05], [s * (0.8 - i * 0.1), 0.9 - i * 0.25, -0.2]);
    }
    pb.build(w);
    root.add(w);
    return { w, s };
  });

  // Massive curved death scythe
  const scythe = new THREE.Group();
  scythe.position.set(0.95, 1.25, 0.2);
  const sc = new PB()
    .add(cyl(0.04, 0.04, 2.9, 6), 0x1f1924, [0, 0, 0])
    .aim(shard(0.28, 1.35, 0.1), VO, [0, 1.35, 0.35], [0, 0.5, 1], 1, "glow")
    .aim(shard(0.14, 0.95, 0.08), VHOT, [0, 1.45, 0.45], [0, 0.6, 1], 1, "glow")
    .add(tor(0.18, 0.03, TAU, 10), VO, [0, 1.25, 0], [PI / 2, 0, 0], 1, "glow");
  sc.build(scythe);
  root.add(scythe);

  const wu = windUp();
  return {
    root,
    scale: 1.35,
    update: (e, t, dt) => {
      const up = wu(e, dt);
      root.position.y = Math.sin(t * 2.2) * 0.12;
      for (const { w, s } of wings) w.rotation.y = s * (0.35 + Math.sin(t * 2.8) * 0.18 + up * 0.4);
      scythe.rotation.x = -0.3 - up * 1.2 + Math.sin(t * 2.5) * 0.1;
      scythe.rotation.z = Math.sin(t * 2.5) * 0.08;
      head.rotation.y = Math.sin(t * 1.8) * 0.1;
    },
  };
}

/** Naga Jurang: abyssal leviathan with layered jaw plates, dorsal spikes, and serpentine tail. */
function buildWyrm(): BossRig {
  const root = new THREE.Group();
  const BL = 0x141e2c, BL2 = 0x22364c, CY = 0x38bdf8, HOT = 0xe0f2fe;
  const b = new PB()
    .add(sph(0.72, 10, 8), BL, [0, 1.3, 0.2], Z, [1.1, 0.95, 1.35])
    .add(sph(0.56, 9, 7), BL2, [0, 1.15, -0.65], Z, [0.95, 0.9, 1.4])
    .add(sph(0.38, 8, 6), BL, [0, 0.95, -1.45], Z, [0.85, 0.85, 1.3])
    .aim(cone(0.24, 1.1, 6), BL2, [0, 0.8, -2.1], [0, -0.2, -1]);
  for (let i = 0; i < 7; i++) {
    b.aim(crystal(0.12, 0.65 - i * 0.05, 5, 0.2), CY, [0, 1.68 - i * 0.12, 0.5 - i * 0.42], [0, 1, -0.3], 1, "glow");
  }
  b.build(root);

  const head = new THREE.Group();
  head.position.set(0, 1.48, 0.95);
  const h = new PB()
    .add(sph(0.42, 9, 7), BL2, Z, Z, [1.05, 0.85, 1.4])
    .add(box(0.5, 0.14, 0.45), BL, [0, 0.15, 0.32], [0.2, 0, 0]);
  for (const s of [1, -1]) {
    h.add(gem(0.07, 0.24, 0.5), HOT, [s * 0.22, 0.12, 0.35], [0, 0, s * 0.8], 1, "glow")
      .aim(crystal(0.12, 0.72, 5, 0.15), CY, [s * 0.28, 0.24, -0.1], [s * 0.6, 0.8, -0.4], 1, "glow");
    for (let i = 0; i < 4; i++) h.aim(cone(0.04, 0.16, 4), BN, [s * (0.08 + i * 0.06), -0.15, 0.4 + i * 0.06], [0, -1, 0.1]);
  }
  h.build(head);

  const jaw = new THREE.Group();
  jaw.position.set(0, -0.18, 0.2);
  const j = new PB().add(box(0.38, 0.12, 0.52), BL, [0, -0.06, 0.22]);
  for (let i = 0; i < 5; i++) j.aim(cone(0.04, 0.17, 4), BN, [-0.14 + i * 0.07, 0.06, 0.32], [0, 1, 0.1]);
  j.build(jaw);
  head.add(jaw);
  root.add(head);

  const wu = windUp();
  return {
    root,
    scale: 1.5,
    update: (e, t, dt) => {
      const up = wu(e, dt);
      root.position.y = Math.sin(t * 2.4) * 0.1;
      head.rotation.x = up * 0.55 + Math.sin(t * 2.8) * 0.06;
      jaw.rotation.x = 0.15 + up * 0.8 + Math.sin(t * 3.2) * 0.05;
    },
  };
}

export const buildBosses = (): BossRig[] => {
  const rigs = [buildDemon(), buildReaper(), buildWyrm(), ...buildWorldBosses()];
  const solid = mats().lit.clone();
  solid.transparent = false;
  solid.opacity = 1;
  solid.depthWrite = true;
  for (const r of rigs) {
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
