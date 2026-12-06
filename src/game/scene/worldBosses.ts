// Four World Bosses, articulated procedural models matching the supplied stage reference.
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, crystal, cyl, gem, glowSprite, outline, sheet, sph, tor, type V3 } from "./builders";
import type { BossRig } from "./bosses";

const PI = Math.PI;
const TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
const wind = (e: Enemy, dt: number, state: { v: number }) => {
  state.v += ((e.wind > 0 ? 1 : 0) - state.v) * (1 - Math.exp(-8 * dt));
  return state.v;
};

/** Stage 25: a three-headed glacial chimera with sharp armour, fins and crystal claws. */
function chimera(): BossRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const ICE = 0x79ccec, PALE = 0xd9f5ff, DARK = 0x263f52, DEEP = 0x416d89, GLOW = 0x62d9ff;
  const b = new PB()
    .add(new THREE.IcosahedronGeometry(0.9, 1), DARK, [0, 1.25, 0], Z, [1.35, 0.9, 1.7])
    .add(new THREE.IcosahedronGeometry(0.75, 1), DEEP, [0, 1.35, 0.65], Z, [1.35, 1.1, 1])
    .add(gem(0.42, 1.25, 0.65), GLOW, [0, 1.4, 1.22], [0.2, 0, 0], 1, "glow")
    .add(gem(0.18, 0.8, 0.5), 0xe8fbff, [0, 1.4, 1.38], [0.2, 0, 0], 1, "glow");
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    b.aim(crystal(0.18, 0.8 + (i % 3) * 0.22, 5, 0.2), i % 2 ? ICE : PALE, [Math.cos(a) * 0.85, 1.75, Math.sin(a) * 0.85], [Math.cos(a) * 0.45, 1, Math.sin(a) * 0.45]);
  }
  // Interlocking shoulder armour and a serrated dorsal ridge instead of a round torso.
  for (let i = 0; i < 5; i++) {
    for (const s of [-1, 1]) b.add(gem(0.42, 0.95, 0.55), i % 2 ? ICE : DEEP, [s * .9, 1.25 + (i % 2) * .12, -.95 + i * .43], [.25, 0, s * -.6]);
    b.aim(crystal(.24, 1.1 + i % 2 * .4, 5, .24), PALE, [0, 1.8, -.9 + i * .35], [0, 1, -.4]);
  }
  for (const s of [1, -1]) {
    for (const z of [-0.7, 0.65]) {
      b.aim(cyl(0.18, 0.3, 1.05, 6), DARK, [s * 0.85, 0.65, z], [s * 0.12, -1, z * 0.12])
        .add(gem(0.25, 0.55, 0.75), DEEP, [s * 0.9, 0.18, z + 0.15]);
      for (let c = 0; c < 3; c++) b.aim(crystal(0.065, 0.5, 4, 0.15), PALE, [s * 0.9 + (c - 1) * 0.13, 0.12, z + 0.38], [(c - 1) * 0.15, -0.2, 1]);
    }
    for (let i = 0; i < 5; i++) b.aim(crystal(0.22, 1.5 - i * 0.16, 4, 0.2, 0.25), i % 2 ? GLOW : ICE, [s * 0.75, 1.5, -0.25], [s, 0.5 - i * 0.25, -0.45], 1, i % 2 ? "glow" : "lit");
  }
  for (let i = 0; i < 5; i++) b.aim(crystal(0.16 - i * 0.015, 0.8, 5, 0.2), i % 2 ? ICE : DARK, [0, 1.15 - i * 0.08, -1.25 - i * 0.38], [0, -0.2, -1]);
  for (const side of [-1, 1]) {
    b.add(new THREE.IcosahedronGeometry(.55, 1), DEEP, [side * 1.05, .68, .8], Z, [.85, 1.2, .9])
      .add(gem(.45, .95, .9), ICE, [side * 1.04, .9, 1.05], [0, 0, side * -.25])
      .add(box(.75, .25, .95), DARK, [side * 1.02, .18, 1.1]);
    for (let i = 0; i < 3; i++) b.aim(crystal(.11,.6,5,.22), PALE, [side * 1.02 + (i-1)*.2,.15,1.4], [0,-.12,1]);
  }
  b.build(body);
  const heads = [-0.72, 0, 0.72].map((x, i) => {
    const head = new THREE.Group();
    head.position.set(x * 1.3, 2.2 + (i === 1 ? 0.6 : 0), 0.8);
    const h = new PB()
      .aim(cyl(0.25, 0.38, 1.2, 7), DARK, [0, -0.9, -0.3], [0, 1, .25])
      .add(new THREE.IcosahedronGeometry(.4,1), DEEP, Z, Z, [1, .95, 1.3])
      .add(gem(.3, .9, 1.3), PALE, [0,.28,.06], [0,0,0])
      .add(gem(.33, .7, 1.4), ICE, [0, .12, .17], [Math.PI / 2, 0, 0])
      .add(box(0.48, 0.18, 0.65), DARK, [0, -0.12, 0.43], [-.1, 0, 0])
      .add(box(0.42, 0.11, 0.62), DEEP, [0, -0.38, 0.4], [.16, 0, 0])
      .add(gem(0.1, 0.4, 0.5), GLOW, [0, 0.05, 0.38], [PI / 2, 0, 0], 1, "glow");
    for (const s of [1, -1]) {
      h.add(sph(0.055, 5, 4), 0xc9f7ff, [s * 0.17, 0.08, 0.28], Z, 1, "glow")
        .aim(crystal(0.1, 0.85, 5, 0.12), PALE, [s * 0.2, 0.2, -0.1], [s * 0.45, 1, -0.45])
        .aim(crystal(0.07, 0.55, 5, 0.15), ICE, [s * 0.32, 0.05, -0.05], [s, 0.35, -0.2]);
      for (let t = 0; t < 4; t++) h.aim(cone(0.035, 0.18, 4), PALE, [s * .19, -.23, .25 + t * .12], [0, -1, 0.1]);
      h.add(gem(.2, .6, .5), PALE, [s * .28, .05, -.1], [0, 0, s * -.5]);
    }
    for (let c = 0; c < 5; c++) h.aim(crystal(0.07, 0.45 + (c % 2) * 0.2, 4, 0.15), c % 2 ? GLOW : PALE, [(c - 2) * 0.1, 0.26, -0.18], [(c - 2) * 0.25, 1, -0.3], 1, c % 2 ? "glow" : "lit");
    h.build(head);
    body.add(head);
    return head;
  });
  body.add(at(glowSprite(0x62d9ff, 3.8, 0.45), 0, 1.4, 1.1));
  outline(root, 900);
  const state = { v: 0 };
  return { root, scale: 2.65, update(e, t, dt) {
    const w = wind(e, dt, state);
    body.position.y = Math.sin(t * 1.8) * 0.08;
    body.rotation.x = -w * (e.attack === 3 ? .32 : .18);
    heads.forEach((h, i) => {
      h.rotation.set(w * 0.4 + Math.sin(t * 2 + i) * 0.05, (i - 1) * 0.18 + Math.sin(t * 1.3 + i) * 0.15, (i - 1) * -0.08);
      h.position.y = 2.2 + (i === 1 ? 0.6 : 0) + Math.sin(t * 2.2 + i) * 0.06;
    });
  } };
}

/** Stage 50: a huge obsidian titan, magma fissures, demonic horns and a spiked mace. */
function colossus(): BossRig {
  const root = new THREE.Group();
  const ROCK = 0x28262c, ROCK2 = 0x464049, LAVA = 0xff4b16, HOT = 0xffb13b;
  const b = new PB()
    .add(gem(0.95, 1.8, 0.75), ROCK, [0, 2.15, 0])
    .add(new THREE.IcosahedronGeometry(0.68, 1), ROCK2, [0, 1.15, 0], Z, [1.15, 0.75, 0.8])
    .add(gem(0.42, 1.1, 0.5), LAVA, [0, 2.2, 0.63], Z, 1, "glow")
    .add(gem(0.16, 0.7, 0.4), HOT, [0, 2.2, 0.72], Z, 1, "glow");
  // Heavy overlapping basalt plates frame narrow magma fissures.
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    b.add(gem(.46 - i * .04, .65, .65), i % 2 ? ROCK : ROCK2, [s * .4, 2.6 - i * .36, .58], [.15, 0, s * .35])
      .add(gem(.025, .38, .6), HOT, [s * .4, 2.55 - i * .36, .85], [0, 0, s * .2], 1, "glow");
  }
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4;
    b.aim(crystal(0.22, 0.75 + (i % 3) * 0.25, 5, 0.2), i % 4 === 0 ? LAVA : ROCK2, [Math.cos(a) * 0.85, 2.4 + Math.sin(a) * 0.45, Math.sin(a) * 0.45], [Math.cos(a), 0.5, Math.sin(a)], 1, i % 4 === 0 ? "glow" : "lit");
  }
  for (const s of [1, -1]) {
    b.add(gem(0.5, 1.35, 0.7), ROCK, [s * 0.55, 0.65, 0])
      .add(box(0.65, 0.3, 0.85), ROCK2, [s * 0.58, 0.08, 0.2])
      .add(new THREE.IcosahedronGeometry(0.65, 1), ROCK2, [s * 1.0, 2.65, 0]);
    for (let i = 0; i < 4; i++) b.aim(crystal(0.16, 0.75, 5, 0.15), i === 1 ? LAVA : ROCK, [s * (0.8 + i * 0.15), 2.85, -0.15], [s * (0.3 + i * 0.25), 1, -0.2], 1, i === 1 ? "glow" : "lit");
    b.add(gem(0.06, 0.85, 0.3), LAVA, [s * 0.54, 0.62, 0.4], [0, 0, s * 0.25], 1, "glow");
  }
  // Broad angular pectorals, interlocked waist and heavy knee shells.
  for (const side of [-1, 1]) {
    b.add(new THREE.IcosahedronGeometry(.63,1), ROCK2, [side*.43,2.42,.2], [0,0,side*.2], [1.15,.8,1])
      .add(gem(.4,.9,1.6), ROCK, [side*.5,.67,.3], [0,0,side*.12])
      .add(gem(.36,.5,1.8), ROCK2, [side*.55,.43,.38]);
    for (let i=0;i<3;i++) b.add(box(.035,.48,.03), LAVA, [side*(.22+i*.17),2.5-i*.07,.68], [0,0,side*.32], 1, "glow");
  }
  b.build(root);
  const head = new THREE.Group();
  head.position.set(0, 3.25, 0.15);
  const h = new PB().add(gem(0.46, 0.95, 0.65), ROCK, Z).add(box(0.55, 0.14, 0.16), LAVA, [0, 0.02, 0.4], Z, 1, "glow");
  for (const s of [1, -1]) {
    h.add(sph(0.07, 5, 4), HOT, [s * 0.16, 0.05, 0.46], Z, 1, "glow")
      .aim(crystal(0.15, 1.05, 5, 0.12), ROCK2, [s * 0.3, 0.25, -0.05], [s * 0.65, 1, -0.2]);
  }
  for (let i = 0; i < 5; i++) h.aim(crystal(0.09, 0.6 + (i % 2) * 0.25, 5, 0.12), i === 2 ? LAVA : ROCK2, [(i - 2) * 0.16, 0.3, -0.1], [(i - 2) * 0.3, 1, 0], 1, i === 2 ? "glow" : "lit");
  h.build(head);
  root.add(head);
  const arms = [1, -1].map((s) => {
    const arm = new THREE.Group();
    arm.position.set(s * 1.12, 2.55, 0);
    new PB().add(new THREE.IcosahedronGeometry(.43,1), ROCK, [0,-.52,0], Z, [1,1.7,1])
      .add(gem(0.5, 1.25, 0.75), ROCK2, [0, -1.5, 0.12])
      .add(gem(0.08, 1.1, 0.3), LAVA, [0, -1.35, 0.5], Z, 1, "glow")
      .add(new THREE.IcosahedronGeometry(0.45, 1), ROCK, [0, -2.05, 0.2]).build(arm);
    root.add(arm);
    return arm;
  });
  const mace = new THREE.Group();
  mace.position.set(0, -2.0, 0.25);
  const mp = new PB().aim(cyl(0.11, 0.14, 2.8, 7), ROCK2, [0, -0.3, 0.8], [0, -0.2, 1])
    .add(gem(0.75, 1.4, 0.75), ROCK, [0, -0.55, 2.15])
    .add(gem(0.3, 0.85, 0.3), LAVA, [0, -0.55, 2.45], Z, 1, "glow");
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10;
    mp.aim(crystal(0.17, 0.9, 5, 0.12), i % 3 === 0 ? HOT : ROCK2, [Math.cos(a) * 0.55, -0.55 + Math.sin(a) * 0.45, 2.15], [Math.cos(a), Math.sin(a), 0.25], 1, i % 3 === 0 ? "glow" : "lit");
  }
  mp.build(mace);
  arms[1]?.add(mace);
  root.add(at(glowSprite(0xff4b16, 4.2, 0.38), 0, 2.1, 0.7));
  outline(root, 900);
  const state = { v: 0 };
  return { root, scale: 2.55, update(e, t, dt) {
    const w = wind(e, dt, state);
    root.position.y = Math.abs(Math.sin(t * 1.4)) * 0.06;
    head.rotation.set(-w * 0.25, Math.sin(t * 0.8) * 0.12, 0);
    const right = arms[0], left = arms[1];
    if (right) right.rotation.x = -w * 1.8 + Math.sin(t * 1.5) * 0.08;
    if (left) left.rotation.set(-w * (e.attack === 4 ? 2.8 : 1.4), w * Math.sin(t*2)*.25, -.15-w*.35);
  } };
}

/** Stage 75: a hovering cosmic dragon with nebula wings and a black-hole crown. */
function voidDragon(): BossRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const VOID = 0x27233c, PURPLE = 0x68598f, NEBULA = 0xb45cff, STAR = 0xe8d5ff;
  const b = new PB()
    .add(new THREE.IcosahedronGeometry(.68,1), VOID, [0,1.25,0], Z, [1,1.1,1.8])
    .add(gem(0.25, 0.9, 0.4), NEBULA, [0, 1.25, 0.75], [PI / 2, 0, 0], 1, "glow");
  for (let i = 0; i < 7; i++) b.aim(crystal(0.1, 0.65, 5, 0.15), i % 2 ? NEBULA : PURPLE, [0, 1.6, -0.65 + i * 0.25], [0, 1, -0.2], 1, i % 2 ? "glow" : "lit");
  for (const s of [1, -1]) {
    for (let i = 0; i < 3; i++) b.aim(crystal(0.07, 0.75, 4, 0.15), STAR, [s * 0.35, 0.85, 0.3 - i * 0.55], [s * 0.3, -1, 0.4], 1, "glow");
  }
  b.build(body);
  const head = new THREE.Group();
  head.position.set(0, 1.45, 1.3);
  const hp = new PB().add(sph(0.35, 9, 7), PURPLE, Z, Z, [0.9, 0.75, 1.35])
    .add(gem(0.22, 0.8, 0.8), VOID, [0, -0.08, 0.52], [PI / 2, 0, 0])
    .add(box(.3, .1, .7), PURPLE, [0, -.28, .4], [.1, 0, 0]);
  for (const s of [1, -1]) {
    hp.add(sph(0.05, 5, 4), STAR, [s * 0.17, 0.08, 0.32], Z, 1, "glow")
      .aim(crystal(0.1, 1.1, 5, 0.12), VOID, [s * 0.2, 0.18, -0.12], [s * 0.55, 0.8, -1])
      .aim(crystal(0.055, 0.8, 5, 0.12), NEBULA, [s * 0.25, 0.22, -0.12], [s * 0.55, 0.8, -1], 1, "glow");
    for (let i = 0; i < 4; i++) hp.aim(cone(.025, .16, 4), STAR, [s * .12, -.18, .35 + i * .13], [0,-1,0]);
  }
  hp.aim(cyl(.22,.33,1.25,7), VOID, [0,-.1,-1.1], [0,.25,1])
    .add(gem(.24,.8,1.6), PURPLE, [0,.17,.1], [0,0,0]);
  hp.build(head);
  body.add(head);
  const wings = [1, -1].map((s) => {
    const w = new THREE.Group();
    w.position.set(s * 0.35, 1.45, 0.25);
    const p = new PB();
    const tips: V3[] = [[s*.8,.5,.1],[s*2.1,1.65,-.25],[s*3.7,2,-.9],[s*2.7,.45,-1.85],[s*1.7,-.65,-2.5]];
    const boundary: V3[] = [Z, tips[0] ?? Z, tips[1] ?? Z, tips[2] ?? Z, [s*2.6,.65,-1.1], tips[3] ?? Z, [s*1.65,-.05,-1.55], tips[4] ?? Z, [s*.7,-.4,-1.35], [s*.25,0,-.55]];
    p.add(sheet(boundary), PURPLE);
    for (let panel = 1; panel < tips.length - 1; panel++) {
      const a = tips[panel], b = tips[panel+1];
      if (!a || !b) continue;
      p.add(sheet([[s*.35,.025,-.2], [a[0]*.87,a[1]+.025,a[2]*.87], [b[0]*.87,b[1]+.025,b[2]*.87]]), panel%2 ? 0x423e64 : 0x817398);
    }
    for (const [i, tip] of tips.entries()) {
      const len = Math.hypot(...tip);
      p.aim(crystal(.055, len, 5, .08), VOID, Z, tip)
        .aim(crystal(.018, len * 1.02, 4, .08), NEBULA, [0,.02,0], tip, 1, "glow");
      p.add(gem(.09,.25,.5), STAR, [tip[0]*.7,tip[1]+.03,tip[2]*.7], [0,0,i], 1, "glow");
    }
    p.build(w);
    body.add(w);
    return { w, s };
  });
  const tail: THREE.Group[] = [];
  let parent: THREE.Object3D = body;
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Group();
    seg.position.set(0, i === 0 ? 1.15 : 0, i === 0 ? -1.0 : -0.48);
    new PB().add(sph(0.3 - i * 0.035, 8, 6), i % 2 ? PURPLE : VOID, Z)
      .aim(crystal(0.07, 0.45, 4, 0.15), NEBULA, [0, 0.2, 0], [0, 1, -0.3], 1, "glow").build(seg);
    parent.add(seg); parent = seg; tail.push(seg);
  }
  const hole = new THREE.Group();
  hole.position.set(0, 3.2, -0.2);
  hole.add(new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8), new THREE.MeshBasicMaterial({ color: 0x030106, fog: false })));
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(tor(0.5 + i * 0.18, 0.025, TAU, 24), new THREE.MeshBasicMaterial({ color: i === 1 ? STAR : NEBULA, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
    ring.rotation.set(PI / 2 + i * 0.4, i * 0.5, 0);
    hole.add(ring);
  }
  hole.add(glowSprite(0x9c45ff, 2.5, 0.45));
  body.add(hole);
  outline(root, 900);
  const state = { v: 0 };
  return { root, scale: 2.6, update(e, t, dt) {
    const w = wind(e, dt, state);
    body.position.y = 0.7 + Math.sin(t * 1.8) * 0.18;
    body.rotation.x = -0.12 + w * 0.25;
    head.rotation.set(w * 0.45, Math.sin(t) * 0.15, 0);
    wings.forEach(({ w: wing, s }) => { wing.rotation.z = s * (0.15 + Math.sin(t * (e.phase === 2 ? 6 : 3.5)) * 0.35 + w * 0.5); wing.rotation.y = s * -0.2; });
    tail.forEach((seg, i) => { seg.rotation.y = Math.sin(t * 2 - i * 0.5) * 0.22; seg.rotation.x = Math.cos(t * 1.5 + i) * 0.08; });
    hole.rotation.y = t * 1.5;
    hole.scale.setScalar(1 + Math.sin(t * 4) * 0.08 + (e.phase === 2 ? 0.35 : 0));
  } };
}

/** Stage 100: a gigantic six-winged celestial with an ivory mask, radiant halos and a flowing robe. */
function archon(): BossRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const IVORY = 0xf2eee2, PEARL = 0xffffff, GOLD = 0xdcbf63, LIGHT = 0xffe9a0, BLUE = 0x91cde8;
  const b = new PB()
    .add(cyl(0.48, 1.05, 2.25, 12), IVORY, [0, 0.85, 0])
    .add(gem(0.62, 1.45, 0.5), IVORY, [0, 2.05, 0])
    .add(gem(0.27, 0.95, 0.25), LIGHT, [0, 2.05, 0.48], Z, 1, "glow")
    .add(tor(0.58, 0.07, TAU, 32), GOLD, [0, 1.35, 0], [PI / 2, 0, 0]);
  // Layered robe panels and golden seams make a soaring silhouette rather than armoured legs.
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10;
    b.aim(crystal(0.24, 1.8 + i % 2 * 0.35, 4, 0.32, 0.2), i % 2 ? IVORY : PEARL, [Math.cos(a) * 0.58, 0.15, Math.sin(a) * 0.58], [Math.cos(a) * 0.18, -1, Math.sin(a) * 0.18]);
    b.aim(crystal(0.035, 1.5, 4, 0.2), GOLD, [Math.cos(a) * 0.73, 0.1, Math.sin(a) * 0.73], [Math.cos(a) * 0.18, -1, Math.sin(a) * 0.18], 1, "glow");
  }
  for (const side of [-1, 1]) {
    b.add(new THREE.IcosahedronGeometry(0.38, 1), GOLD, [side * 0.7, 2.25, 0])
      .aim(cyl(0.16, 0.24, 1.25, 8), IVORY, [side * 0.78, 1.65, 0.05], [side * 0.25, -1, 0.1])
      .add(sph(0.2, 8, 6), LIGHT, [side * 0.95, 1.02, 0.12], Z, 1, "glow");
    for (let i = 0; i < 3; i++) b.add(tor(0.26 + i * 0.05, 0.025, TAU, 16), LIGHT, [side * 0.92, 1.08 + i * 0.12, 0.12], [PI / 2, 0, 0], 1, "glow");
  }
  b.build(body);

  const head = new THREE.Group();
  head.position.set(0, 3.05, 0.06);
  const hp = new PB()
    .add(sph(0.38, 12, 9), IVORY, Z, Z, [0.82, 1.12, 0.72])
    .add(gem(0.28, 0.72, 0.22), PEARL, [0, -0.08, 0.28])
    .add(box(0.42, 0.045, 0.06), LIGHT, [0, 0.05, 0.36], Z, 1, "glow");
  for (const side of [-1, 1]) {
    hp.add(sph(0.045, 6, 5), 0xffffff, [side * 0.13, 0.06, 0.39], Z, 1, "glow")
      .aim(crystal(0.06, 0.7, 5, 0.12), GOLD, [side * 0.24, 0.22, -0.05], [side * 0.4, 1, -0.15]);
  }
  hp.aim(crystal(0.09, 0.85, 5, 0.12), LIGHT, [0, 0.32, -0.05], [0, 1, 0], 1, "glow");
  hp.build(head);
  body.add(head);

  const halo = new THREE.Group();
  halo.position.set(0, 3.08, -0.42);
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(tor(0.72 + i * 0.24, 0.035 - i * 0.006, TAU, 40), new THREE.MeshBasicMaterial({ color: i === 1 ? 0xffffff : 0xffd76a, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    ring.rotation.set(i * 0.3, i * 0.4, 0);
    halo.add(ring);
  }
  halo.add(glowSprite(0xffdf78, 3.8, 0.45));
  body.add(halo);

  // Three articulated pairs of wings: six unmistakable planes of feathered light.
  const wings: { group: THREE.Group; side: number; tier: number }[] = [];
  for (const side of [-1, 1]) for (let tier = 0; tier < 3; tier++) {
    const group = new THREE.Group();
    group.position.set(side * 0.42, 2.35 - tier * 0.42, -0.34 - tier * 0.08);
    const feathers = new PB();
    const count = 7 - tier;
    for (let i = 0; i < count; i++) {
      const u = i / Math.max(1, count - 1);
      const length = (2.4 + tier * 0.35) * (0.72 + Math.sin(u * PI) * 0.38);
      const dir: V3 = [side * (0.75 + u * 0.35), 0.6 - u * 1.05 - tier * 0.12, -0.2 - u * 0.28];
      feathers.aim(crystal(0.14, length, 4, 0.24, 0.16), i % 2 ? IVORY : LIGHT, [side * u * 0.25, -u * 0.12, 0], dir, 1, i % 2 ? "lit" : "glow");
      feathers.aim(crystal(0.035, length * 0.9, 4, 0.18), PEARL, [side * u * 0.25, 0.02 - u * 0.12, 0.02], dir, 1, "glow");
    }
    feathers.add(tor(0.28, 0.035, TAU, 18), GOLD, Z, [PI / 2, 0, 0]);
    feathers.build(group);
    body.add(group);
    wings.push({ group, side, tier });
  }
  const mantle = new THREE.Group();
  const mp = new PB();
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    mp.add(sheet([[side * 0.35, 2.25, -0.4], [side * (1.2 + i * 0.24), 2.7 - i * 0.38, -0.85], [side * (1.05 + i * 0.2), 1.5 - i * 0.35, -1.1], [side * 0.4, 1.35, -0.55]]), i % 2 ? IVORY : BLUE);
  }
  mp.build(mantle);
  body.add(mantle);
  body.add(at(glowSprite(0xffdf78, 4.8, 0.42), 0, 2.05, 0.45));
  outline(root, 900);
  const state = { v: 0 };
  return { root, scale: 3.15, update(e, t, dt) {
    const w = wind(e, dt, state);
    mantle.visible = e.phase === 2;
    mantle.rotation.y = Math.sin(t * 1.5) * 0.08;
    const target = e.phase === 2 ? 1.13 : 1;
    const scale = body.scale.x + (target - body.scale.x) * (1 - Math.exp(-4 * dt));
    body.scale.setScalar(scale);
    body.position.y = 0.55 + Math.sin(t * 1.7) * 0.16 + w * (e.attack === 7 ? 1.2 : 0.25);
    head.rotation.set(-w * 0.18, Math.sin(t * 1.2) * 0.1, 0);
    halo.rotation.z = t * 0.22;
    halo.rotation.y = Math.sin(t * 0.7) * 0.25;
    halo.scale.setScalar(1 + Math.sin(t * 3) * 0.04 + w * 0.22 + (e.phase === 2 ? 0.15 : 0));
    wings.forEach(({ group, side, tier }) => {
      const flap = Math.sin(t * (e.attack === 7 ? 5 : 2.2) + tier * 0.65);
      group.rotation.z = side * (0.1 + tier * 0.22 + flap * 0.12 + w * 0.38);
      group.rotation.y = side * (-0.15 + w * 0.18);
    });
  } };
}

export function buildWorldBosses(): BossRig[] {
  return [chimera(), colossus(), voidDragon(), archon()];
}
