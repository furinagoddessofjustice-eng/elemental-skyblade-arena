// The three bosses and the extra monsters. Each boss has its own body and its own idle / wind-up motion.
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, crystal, cyl, gem, glowSprite, mats, outline, sph, tor, type V3 } from "./builders";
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

/** Iblis Bara: a horned, winged demon with a molten core and huge claws. */
function buildDemon(): BossRig {
  const root = new THREE.Group();
  const SK = 0x241014, SK2 = 0x4a1a1c, LAVA = 0xff5a14, HOT = 0xffd060, WG = 0x5a1216;
  const b = new PB()
    .add(sph(0.62, 10, 8), SK, [0, 1.45, 0.05], [0.25, 0, 0], [1.3, 1, 0.85])
    .add(sph(0.45, 9, 7), SK2, [0, 0.85, -0.05], Z, [1, 0.9, 0.8])
    .add(gem(0.2, 0.62, 0.5), LAVA, [0, 1.45, 0.53], [0.25, 0, 0], 1, "glow")
    .add(gem(0.08, 0.3, 0.5), HOT, [0, 1.45, 0.56], [0.25, 0, 0], 1, "glow")
    .aim(cyl(0.1, 0.16, 0.7, 6), SK, [0, 0.7, -0.6], [0, -0.3, -1])
    .aim(cyl(0.06, 0.1, 0.7, 6), SK2, [0, 0.45, -1.15], [0, -0.5, -1])
    .aim(crystal(0.12, 0.5, 4, 0.3), BN, [0, 0.3, -1.45], [0, 0.2, -1]);
  for (let i = 0; i < 6; i++) b.add(gem(0.05, 0.3 + (i % 2) * 0.15, 0.5), i % 2 ? HOT : LAVA, [Math.cos(i * 1.9) * 0.55, 1.2 + Math.sin(i * 2.7) * 0.35, 0.36 + Math.sin(i * 1.3) * 0.12], [0, 0, i * 1.1], 1, "glow");
  for (let i = 0; i < 5; i++) b.aim(crystal(0.1, 0.5 + (i % 2) * 0.2, 5, 0.25), BN, [0, 1.95 - i * 0.28, -0.42 - Math.sin(i * 0.8) * 0.12], [0, 0.7, -1]);
  for (const s of [1, -1]) {
    b.aim(cyl(0.2, 0.26, 0.6, 6), SK, [s * 0.34, 0.6, 0.1], [s * 0.15, -1, 0.45])
      .aim(cyl(0.12, 0.17, 0.5, 6), SK2, [s * 0.4, 0.26, 0.02], [0, -1, -0.35])
      .add(box(0.3, 0.12, 0.44), 0x120a0c, [s * 0.4, 0.06, 0.1])
      .add(sph(0.34, 8, 6), SK2, [s * 0.8, 1.78, 0]);
    for (let i = 0; i < 3; i++) {
      b.aim(cone(0.05, 0.2, 4), BN, [s * (0.3 + i * 0.1), 0.08, 0.36], [0, -0.2, 1]);
      b.aim(crystal(0.09, 0.45 + i * 0.12, 5, 0.25), BN, [s * (0.72 + i * 0.12), 1.95, -0.1 + i * 0.1], [s * (0.4 + i * 0.4), 1, 0]);
    }
  }
  b.build(root);
  root.add(at(glowSprite(0xff5a14, 2.6, 0.5), 0, 1.45, 0.6));
  const wings = [1, -1].map((s) => {
    const w = new THREE.Group();
    w.position.set(s * 0.4, 1.85, -0.35);
    const pb = new PB();
    for (let i = 0; i < 5; i++) {
      const a = 1.15 - i * 0.42;
      const len = 2.3 - Math.abs(i - 1) * 0.3;
      const d: V3 = [s * Math.cos(a), Math.sin(a), -0.35];
      pb.aim(crystal(0.34, len, 4, 0.3, 0.1), i % 2 ? WG : 0x3a0c10, Z, d).aim(crystal(0.045, len * 1.06, 4, 0.2), BN, [0, 0, 0.03], d);
    }
    pb.build(w);
    root.add(w);
    return { w, s };
  });
  const head = new THREE.Group();
  head.position.set(0, 2.0, 0.42);
  const h = new PB()
    .add(sph(0.3, 9, 7), SK2, Z, Z, [1, 0.95, 1.15])
    .add(box(0.5, 0.1, 0.2), SK, [0, 0.1, 0.24], [0.35, 0, 0])
    .add(box(0.3, 0.16, 0.3), SK, [0, -0.1, 0.3])
    .add(gem(0.1, 0.3, 0.5), LAVA, [0, -0.22, 0.26], [PI / 2, 0, 0], 1, "glow");
  for (const s of [1, -1]) {
    h.add(gem(0.05, 0.16, 0.5), HOT, [s * 0.13, 0.03, 0.33], [0, 0, s * 1.1], 1, "glow")
      .aim(crystal(0.13, 0.62, 6, 0.1), BN, [s * 0.2, 0.14, -0.02], [s, 0.75, -0.25])
      .aim(crystal(0.1, 0.7, 6, 0.1), BN, [s * 0.6, 0.5, -0.14], [s * 0.15, 1, 0.55])
      .aim(crystal(0.06, 0.3, 5, 0.2), BN, [s * 0.2, 0.2, -0.2], [s * 0.4, 0.6, -1]);
    for (let i = 0; i < 2; i++) h.aim(cone(0.035, 0.16, 4), BN, [s * (0.05 + i * 0.08), -0.2, 0.42], [0, -1, 0.1]);
  }
  h.build(head);
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.2, 0.12);
  const j = new PB().add(box(0.3, 0.09, 0.36), SK, [0, -0.06, 0.16]);
  for (let i = 0; i < 4; i++) j.aim(cone(0.035, 0.17, 4), BN, [-0.11 + i * 0.073, 0.04, 0.3], [0, 1, 0.1]);
  j.build(jaw);
  head.add(jaw);
  root.add(head);
  const arms = [1, -1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.88, 1.72, 0.05);
    const pb = new PB()
      .add(cyl(0.17, 0.2, 0.7, 6), SK, [0, -0.35, 0])
      .add(cyl(0.2, 0.27, 0.62, 6), SK2, [0, -0.95, 0.1], [-0.2, 0, 0])
      .add(tor(0.25, 0.04, TAU, 12), LAVA, [0, -1.1, 0.12], [PI / 2, 0, 0], 1, "glow")
      .add(sph(0.27, 8, 6), SK, [0, -1.36, 0.16]);
    for (let i = 0; i < 4; i++) pb.aim(crystal(0.07, 0.5, 4, 0.2), BN, [(i - 1.5) * 0.12, -1.44, 0.3], [(i - 1.5) * 0.18, -0.7, 1]);
    pb.build(a);
    root.add(a);
    return a;
  });
  outline(root);
  const wu = windUp();
  return {
    root,
    scale: 2.3,
    update(e, t, dt) {
      const up = wu(e, dt);
      const sw = Math.sin(e.anim * 4);
      root.position.y = Math.abs(sw) * 0.12;
      arms[0]!.rotation.x = -up * 2.5 + sw * 0.4;
      arms[1]!.rotation.x = -up * 2.5 - sw * 0.4;
      arms.forEach((a, i) => (a.rotation.z = (i ? -1 : 1) * (0.15 + up * 0.5)));
      head.rotation.set(-up * 0.35, Math.sin(t * 1.5) * 0.2, 0);
      jaw.rotation.x = 0.08 + up * 0.7 + Math.sin(t * 3) * 0.04;
      for (const w of wings) w.w.rotation.y = w.s * (Math.sin(t * 2.2) * 0.18 - 0.2 + up * 0.7);
    },
  };
}

/** Malaikat Maut: a floating hooded skeleton in a torn cloak, carrying a giant scythe. */
function buildReaper(): BossRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const CL = 0x14121f, CL2 = 0x2b2644, GH = 0x6affd8, ST = 0xb8c6d8;
  const b = new PB()
    .add(cyl(0.34, 0.78, 1.5, 10), CL, [0, 1.0, 0])
    .add(sph(0.5, 9, 6), CL2, [0, 1.75, 0], Z, [1.35, 0.55, 0.9])
    .add(cyl(0.04, 0.04, 0.6, 5), BN, [0, 1.45, 0.2])
    .add(gem(0.1, 0.34, 0.6), GH, [0, 1.42, 0.14], Z, 1, "glow");
  for (let i = 0; i < 4; i++) b.add(tor(0.2 - i * 0.02, 0.022, PI, 8), BN, [0, 1.62 - i * 0.11, 0.2], [PI / 2, 0, 0]);
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    b.aim(crystal(0.2, 0.55 + (i % 3) * 0.28, 4, 0.3, 0.35), i % 2 ? CL2 : CL, [Math.cos(a) * 0.62, 0.32, Math.sin(a) * 0.62], [Math.cos(a) * 0.35, -1, Math.sin(a) * 0.35]);
    if (i % 3 === 0) b.add(gem(0.05, 0.22), GH, [Math.cos(a) * 0.9, 0.1 + (i % 2) * 0.3, Math.sin(a) * 0.9], Z, 1, "glow");
  }
  for (let i = 0; i < 5; i++) b.aim(crystal(0.22, 1.1 + (i % 2) * 0.4, 4, 0.2, 0.2), CL2, [(i - 2) * 0.22, 1.75, -0.3], [(i - 2) * 0.3, -0.5, -1]);
  b.build(body);
  body.add(at(glowSprite(0x6affd8, 2.4, 0.35), 0, 0.3, 0));
  const head = new THREE.Group();
  head.position.set(0, 2.05, 0.12);
  const h = new PB()
    .add(sph(0.36, 9, 7), CL, [0, 0.03, -0.04], Z, [1, 1.1, 1.1])
    .aim(crystal(0.3, 0.75, 6, 0.2), CL, [0, 0.12, -0.1], [0, 0.55, -1])
    .add(sph(0.23, 9, 7), BN, [0, -0.03, 0.14], Z, [0.9, 1, 0.9])
    .add(box(0.2, 0.1, 0.16), BN, [0, -0.2, 0.22])
    .add(gem(0.025, 0.08), 0x0a0a12, [0, -0.08, 0.36]);
  for (const s of [1, -1]) {
    h.add(sph(0.065, 6, 5), 0x07070c, [s * 0.085, 0, 0.32])
      .add(sph(0.032, 5, 4), GH, [s * 0.085, 0, 0.365], Z, 1, "glow")
      .aim(crystal(0.055, 0.65, 4, 0.2), BN, [s * 0.24, 0.24, -0.02], [s * 0.7, 1, -0.2])
      .aim(crystal(0.04, 0.4, 4, 0.2), BN, [s * 0.36, 0.42, -0.06], [s, 0.3, 0.3]);
  }
  for (let i = 0; i < 5; i++) h.add(box(0.025, 0.07, 0.02), 0x0a0a12, [-0.07 + i * 0.035, -0.19, 0.305]);
  h.build(head);
  body.add(head);
  // right arm holds the scythe, left arm reaches out with bone claws
  const scy = new THREE.Group();
  scy.position.set(-0.62, 1.72, 0.1);
  new PB()
    .aim(cone(0.2, 0.75, 6), CL2, [0, -0.2, 0.12], [0, 1, -0.4])
    .aim(cyl(0.04, 0.04, 0.5, 5), BN, [0, -0.55, 0.32], [0, -1, 0.6])
    .add(sph(0.08, 6, 5), BN, [0, -0.75, 0.46])
    .aim(cyl(0.035, 0.035, 3.3, 6), 0x3a3552, [0, -0.35, 0.5], [0, 1, 0.12])
    .aim(crystal(0.32, 1.25, 4, 0.12, 0.1), ST, [0, 1.25, 0.7], [1, 0.25, 0])
    .aim(crystal(0.24, 1.05, 4, 0.12, 0.1), ST, [1.05, 1.5, 0.7], [1, -0.75, 0])
    .aim(crystal(0.05, 1.25, 4, 0.12), GH, [0, 1.16, 0.7], [1, 0.25, 0], 1, "glow")
    .aim(crystal(0.045, 1.05, 4, 0.12), GH, [1.05, 1.42, 0.7], [1, -0.75, 0], 1, "glow")
    .aim(crystal(0.1, 0.5, 4, 0.2), ST, [0, 1.3, 0.7], [-1, 0.5, 0])
    .build(scy);
  body.add(scy);
  const claw = new THREE.Group();
  claw.position.set(0.62, 1.72, 0.1);
  const c = new PB().aim(cone(0.2, 0.75, 6), CL2, [0, -0.2, 0.12], [0, 1, -0.4]).aim(cyl(0.04, 0.04, 0.6, 5), BN, [0, -0.5, 0.4], [0, -0.6, 1]).add(sph(0.08, 6, 5), BN, [0, -0.68, 0.7]);
  for (let i = 0; i < 4; i++) c.aim(crystal(0.03, 0.42, 4, 0.2), BN, [(i - 1.5) * 0.05, -0.7, 0.74], [(i - 1.5) * 0.35, -0.5, 1]);
  c.build(claw);
  body.add(claw);
  outline(root);
  const wu = windUp();
  return {
    root,
    scale: 2.4,
    update(e, t, dt) {
      const up = wu(e, dt);
      body.position.y = 0.3 + Math.sin(t * 1.6) * 0.12;
      body.rotation.x = 0.12 + up * -0.25;
      head.rotation.set(0.15 - up * 0.3, Math.sin(t * 1.1) * 0.25, Math.sin(t * 0.7) * 0.08);
      scy.rotation.set(-up * 2.2 + Math.sin(t * 1.3) * 0.08, 0, -0.2 - up * 0.5);
      claw.rotation.set(-0.3 - up * 0.9 + Math.sin(t * 1.7) * 0.1, 0, 0.2);
    },
  };
}

/** Naga Jurang: a many-eyed abyssal serpent rearing out of its coils. */
function buildWyrm(): BossRig {
  const root = new THREE.Group();
  const SC = 0x16233e, SC2 = 0x2b4668, BL = 0x86c9bf, VI = 0xb46cff, FR = 0x3a2a70;
  const coil = new PB()
    .add(tor(1.0, 0.34, TAU, 18), SC, [0, 0.32, 0], [PI / 2, 0, 0])
    .add(tor(0.66, 0.3, TAU, 16), SC2, [0, 0.82, 0], [PI / 2, 0, 0])
    .aim(crystal(0.2, 1.3, 5, 0.2), SC, [0.9, 0.3, -0.7], [1, 0.25, -0.6])
    .aim(crystal(0.1, 0.5, 4, 0.2), VI, [1.75, 0.55, -1.25], [1, 0.5, -0.6], 1, "glow");
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10;
    coil.aim(crystal(0.09, 0.4, 4, 0.25, 0.4), i % 2 ? VI : BN, [Math.cos(a) * 1.25, 0.5, Math.sin(a) * 1.25], [Math.cos(a), 0.9, Math.sin(a)], 1, i % 2 ? "glow" : "lit");
  }
  coil.build(root);
  root.add(at(glowSprite(0x8a3dff, 3, 0.35), 0, 0.5, 0));
  const segs: THREE.Group[] = [];
  let parent: THREE.Object3D = root;
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Group();
    s.position.set(0, i === 0 ? 1.0 : 0.5, 0);
    const k = 1 - i * 0.07;
    const pb = new PB()
      .add(sph(0.36 * k, 9, 7), i % 2 ? SC2 : SC, [0, 0.25, 0], Z, [1, 1.25, 1])
      .add(box(0.36 * k, 0.4, 0.08), BL, [0, 0.25, 0.32 * k])
      .aim(crystal(0.1, 0.55 - i * 0.03, 4, 0.25, 0.4), i % 2 ? VI : BN, [0, 0.3, -0.3 * k], [0, 0.6, -1], 1, i % 2 ? "glow" : "lit");
    if (i === 3) for (const sd of [1, -1]) for (let j = 0; j < 4; j++) pb.aim(crystal(0.16, 1.0 - j * 0.14, 4, 0.25, 0.12), j % 2 ? FR : 0x4d3a9a, [sd * 0.25, 0.3, -0.05], [sd * 1, 0.7 - j * 0.45, -0.2]);
    pb.build(s);
    parent.add(s);
    parent = s;
    segs.push(s);
  }
  const head = new THREE.Group();
  head.position.set(0, 0.55, 0.05);
  const h = new PB()
    .add(sph(0.38, 9, 7), SC2, [0, 0.1, 0.2], Z, [1, 0.8, 1.45])
    .aim(cyl(0.16, 0.27, 0.6, 7), SC, [0, 0.06, 0.78], [0, -0.1, 1])
    .aim(crystal(0.07, 0.42, 4, 0.2), BN, [0.1, -0.08, 1.0], [0, -1, 0.15])
    .aim(crystal(0.07, 0.42, 4, 0.2), BN, [-0.1, -0.08, 1.0], [0, -1, 0.15]);
  for (const s of [1, -1]) {
    for (let i = 0; i < 3; i++) h.add(sph(0.05 - i * 0.008, 5, 4), 0xe2c4ff, [s * (0.27 - i * 0.05), 0.2 - i * 0.01, 0.42 + i * 0.17], Z, 1, "glow");
    h.aim(crystal(0.1, 0.9, 5, 0.15), BN, [s * 0.22, 0.3, -0.05], [s * 0.5, 0.7, -1]).aim(crystal(0.07, 0.5, 5, 0.15), BN, [s * 0.34, 0.12, 0.0], [s, 0.2, -0.8]);
    for (let i = 0; i < 3; i++) h.aim(crystal(0.2, 0.85 - i * 0.15, 4, 0.25, 0.1), i % 2 ? 0x4d3a9a : FR, [s * 0.34, 0.05, 0.1], [s, 0.6 - i * 0.55, -0.45]);
  }
  for (let i = 0; i < 4; i++) h.aim(crystal(0.07, 0.5 - i * 0.07, 4, 0.2, 0.4), VI, [0, 0.4, 0.3 - i * 0.18], [0, 1, -0.5], 1, "glow");
  h.build(head);
  head.add(at(glowSprite(0xb46cff, 1.6, 0.5), 0, -0.1, 0.9));
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.12, 0.3);
  const j = new PB().add(box(0.34, 0.1, 0.7), SC, [0, -0.05, 0.36]).add(gem(0.1, 0.5, 0.4), VI, [0, 0.02, 0.3], [PI / 2, 0, 0], 1, "glow");
  for (let i = 0; i < 6; i++) j.aim(cone(0.035, 0.2, 4), BN, [(i % 2 ? 1 : -1) * 0.13, 0.05, 0.2 + Math.floor(i / 2) * 0.2], [0, 1, 0]);
  j.build(jaw);
  head.add(jaw);
  parent.add(head);
  outline(root);
  const wu = windUp();
  return {
    root,
    scale: 2.2,
    update(e, t, dt) {
      const up = wu(e, dt);
      segs.forEach((s, i) => s.rotation.set(0.17 + Math.sin(t * 1.4 + i * 0.7) * 0.1 - up * 0.3 + (i > 2 ? up * 0.25 : 0), 0, Math.sin(t * 1.1 + i * 0.9) * 0.12));
      head.rotation.set(0.25 + up * 0.5, Math.sin(t * 0.9) * 0.2, 0);
      jaw.rotation.x = 0.12 + up * 0.75 + Math.sin(t * 2.5) * 0.04;
    },
  };
}

export const buildBosses = (): BossRig[] => {
  const rigs = [buildDemon(), buildReaper(), buildWyrm(), ...buildWorldBosses()];
  const solid = mats().lit.clone();
  solid.transparent = false;
  solid.opacity = 1;
  solid.depthWrite = true;
  solid.side = THREE.FrontSide;
  solid.onBeforeCompile = mats().lit.onBeforeCompile;
  rigs.forEach((rig, index) => {
    rig.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material === mats().lit) obj.material = solid;
    });
    const aura = new THREE.Group();
    const colour = [0xff6a25, 0x6affd8, 0xb46cff, 0x62d9ff, 0xff4b16, 0xb45cff, 0xe52838][index] ?? 0xffffff;
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(tor(0.9 + i * 0.15, 0.018, TAU, 24), new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending }));
      ring.rotation.x = PI / 2 + i * 0.35;
      ring.position.y = 1.2 + i * 0.2;
      aura.add(ring);
    }
    rig.root.add(aura);
    const pose = rig.update;
    rig.update = (e, t, dt) => {
      pose(e, t, dt);
      aura.visible = e.wind > 0;
      aura.rotation.y = t * (index + 1);
      aura.scale.setScalar(1 + Math.sin(t * 8) * 0.08);
    };
  });
  return rigs;
};

// ---------------------------------------------------------------- extra monsters (one merged geometry each, instanced)
/** Bat: origin at the body centre, it hovers. */
export function batGeo() {
  const B = 0x3a2350, W = 0x6a3580;
  const pb = new PB().add(sph(0.3, 8, 6), B, Z, Z, [1, 1.1, 1]);
  for (const s of [1, -1]) {
    pb.aim(cone(0.07, 0.28, 4), B, [s * 0.14, 0.36, 0], [s * 0.3, 1, 0])
      .add(sph(0.06, 5, 4), 0xff3b3b, [s * 0.11, 0.06, 0.26])
      .aim(cone(0.03, 0.13, 4), 0xffffff, [s * 0.06, -0.1, 0.26], [0, -1, 0.2]);
    for (let i = 0; i < 3; i++) pb.aim(crystal(0.2, 0.85 - i * 0.14, 4, 0.25, 0.12), i % 2 ? W : B, [s * 0.2, 0.05, -0.02], [s, 0.45 - i * 0.45, -0.1 * i]);
  }
  return pb.geometry("lit")!;
}
/** Brute: a hulking horned ogre with a spiked club. */
export function bruteGeo() {
  const SK = 0x6b7a8f, SK2 = 0x4a566c, AR = 0x33282c, RD = 0xff5a3a, WD = 0x4c3626;
  const pb = new PB()
    .add(sph(0.75, 10, 8), SK, [0, 1.25, 0], Z, [1.15, 1, 0.9])
    .add(sph(0.5, 8, 6), SK2, [0, 0.62, 0], Z, [1.1, 0.8, 0.9])
    .add(tor(0.6, 0.08, TAU, 12), AR, [0, 0.85, 0], [PI / 2, 0, 0])
    .add(sph(0.3, 8, 6), SK, [0, 1.95, 0.25])
    .add(box(0.4, 0.09, 0.08), 0x1a1a22, [0, 2.03, 0.5])
    .add(box(0.26, 0.12, 0.14), SK2, [0, 1.8, 0.48])
    .aim(cyl(0.2, 0.1, 1.4, 6), WD, [1.15, 0.95, 0.8], [0.1, 0.6, 1]);
  for (let i = 0; i < 5; i++) pb.aim(cone(0.06, 0.24, 4), BN, [1.2, 1.25 + Math.sin(i * 2.2) * 0.12, 1.3 + Math.cos(i * 2.2) * 0.12], [Math.cos(i * 1.3), Math.sin(i * 1.3), 0.3]);
  for (const s of [1, -1]) {
    pb.add(sph(0.05, 5, 4), RD, [s * 0.1, 1.96, 0.53])
      .aim(cone(0.05, 0.26, 4), BN, [s * 0.12, 1.84, 0.56], [s * 0.2, 1, 0.3])
      .aim(crystal(0.09, 0.45, 5, 0.2), BN, [s * 0.22, 2.12, 0.2], [s * 0.7, 1, 0])
      .add(cyl(0.22, 0.26, 0.56, 6), SK2, [s * 0.35, 0.28, 0])
      .aim(cyl(0.2, 0.26, 0.9, 6), SK, [s * 0.95, 1.15, 0.1], [s * 0.25, -1, 0.2])
      .add(sph(0.3, 7, 6), SK2, [s * 1.08, 0.64, 0.2])
      .add(sph(0.36, 7, 6), AR, [s * 0.85, 1.68, 0]);
    for (let i = 0; i < 2; i++) pb.aim(crystal(0.08, 0.36, 4, 0.25), BN, [s * (0.8 + i * 0.16), 1.9, 0], [s * (0.3 + i * 0.6), 1, 0]);
  }
  return pb.geometry("lit")!;
}
/** Shaman: a robed goblin witch-doctor in a skull mask, holding a staff with a burning orb. */
export function shamanGeo() {
  const RB = 0x5a2a6e, RB2 = 0x351a45, SK = 0x7fb05c, OR = 0xffa23a, WD = 0x4c3626;
  const pb = new PB()
    .add(cyl(0.2, 0.44, 0.92, 8), RB, [0, 0.46, 0])
    .add(tor(0.3, 0.05, TAU, 10), RB2, [0, 0.5, 0], [PI / 2, 0, 0])
    .add(sph(0.27, 8, 6), BN, [0, 1.15, 0.05], Z, [0.95, 1.05, 1])
    .add(sph(0.3, 8, 6), RB2, [0, 1.2, -0.08])
    .add(box(0.12, 0.1, 0.1), BN, [0, 0.97, 0.22])
    .add(cyl(0.03, 0.03, 1.8, 5), WD, [0.4, 0.9, 0.2])
    .add(sph(0.15, 7, 6), OR, [0.4, 1.9, 0.2])
    .add(tor(0.22, 0.03, 4.2, 10), 0xffe08a, [0.4, 1.9, 0.2], [0, 0, 1])
    .aim(cyl(0.06, 0.05, 0.45, 5), SK, [0.3, 0.85, 0.15], [0.5, -0.2, 0.6])
    .aim(cyl(0.06, 0.05, 0.45, 5), SK, [-0.28, 0.75, 0.12], [-0.4, -1, 0.4]);
  for (const s of [1, -1]) {
    pb.add(sph(0.06, 5, 4), 0x120a16, [s * 0.1, 1.17, 0.28])
      .add(sph(0.03, 4, 3), OR, [s * 0.1, 1.17, 0.32])
      .aim(cone(0.06, 0.5, 4), BN, [s * 0.22, 1.42, 0], [s * 0.6, 1, -0.2])
      .aim(cone(0.035, 0.24, 4), BN, [s * 0.36, 1.52, 0.02], [s, 0.4, 0.5]);
  }
  for (let i = 0; i < 3; i++) pb.aim(crystal(0.07, 0.5, 4, 0.2, 0.3), 0xd8483a, [(i - 1) * 0.1, 1.38, -0.18], [(i - 1) * 0.35, 1, -0.6]);
  for (let i = 0; i < 5; i++) pb.add(sph(0.04, 4, 3), BN, [(i - 2) * 0.08, 0.86 - Math.abs(i - 2) * 0.03, 0.22]);
  return pb.geometry("lit")!;
}

function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number) {
  o.position.set(x, y, z);
  return o;
}
