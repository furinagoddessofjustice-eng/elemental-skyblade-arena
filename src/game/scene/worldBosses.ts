// Four World Bosses: Procedural articulated models with unique identities.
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

/** Stage 25: Chimera Es Glasial */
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

/** Stage 50: Colossus Obsidian Lava */
function colossus(): BossRig {
  const root = new THREE.Group();
  const ROCK = 0x28262c, ROCK2 = 0x464049, LAVA = 0xff4b16, HOT = 0xffb13b;
  const b = new PB()
    .add(gem(0.95, 1.8, 0.75), ROCK, [0, 2.15, 0])
    .add(new THREE.IcosahedronGeometry(0.68, 1), ROCK2, [0, 1.15, 0], Z, [1.15, 0.75, 0.8])
    .add(gem(0.42, 1.1, 0.5), LAVA, [0, 2.2, 0.63], Z, 1, "glow")
    .add(gem(0.16, 0.7, 0.4), HOT, [0, 2.2, 0.72], Z, 1, "glow");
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

/** Stage 75: Penguasa Kehampaan Kosmik (Humanoid Void Overlord — Bukan Capung) */
function voidDragon(): BossRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const VOID = 0x161324, PURPLE = 0x3d2b63, NEBULA = 0xa855f7, STAR = 0xec4899, CORE = 0xf5d0fe;

  // Tubuh zirah ksatria astral (torso tegap dan jubah kosmik yang menjuntai)
  const b = new PB()
    .add(gem(0.85, 1.6, 0.65), VOID, [0, 1.8, 0])
    .add(new THREE.IcosahedronGeometry(0.55, 1), PURPLE, [0, 2.2, 0.2], Z, [1.2, 0.9, 0.8])
    .add(gem(0.3, 0.6, 0.4), NEBULA, [0, 2.1, 0.45], Z, 1, "glow")
    .add(sph(0.18, 8, 6), CORE, [0, 2.1, 0.52], Z, 1, "glow");

  // Jubah kosmik bawah yang melayang anggun (menggantikan ekor bersegmen)
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.35;
    b.aim(crystal(0.18, 2.4 - Math.abs(i - 3) * 0.25, 4, 0.25), i % 2 ? VOID : PURPLE, [Math.sin(a) * 0.6, 1.2, -0.3 + Math.cos(a) * 0.4], [Math.sin(a) * 0.3, -1, -0.3]);
    b.aim(crystal(0.04, 1.8, 4, 0.2), NEBULA, [Math.sin(a) * 0.65, 1.0, -0.3], [Math.sin(a) * 0.3, -1, -0.3], 1, "glow");
  }

  // Pelindung pundak runcing khas ksatria kosmik
  for (const s of [1, -1]) {
    b.add(gem(0.45, 0.85, 0.55), PURPLE, [s * 0.85, 2.35, 0], [0, 0, s * -0.35]);
    for (let c = 0; c < 3; c++) {
      b.aim(crystal(0.08, 0.8 + c * 0.25, 5, 0.15), NEBULA, [s * (0.8 + c * 0.15), 2.5 + c * 0.1, -0.1], [s * 0.5, 1, -0.2], 1, "glow");
    }
  }
  b.build(body);

  // Kepala ksatria dengan helm mahkota tanduk kosmik
  const head = new THREE.Group();
  head.position.set(0, 2.85, 0.1);
  const hp = new PB()
    .add(gem(0.42, 0.65, 0.55), VOID, Z)
    .add(box(0.38, 0.08, 0.12), CORE, [0, 0.05, 0.28], Z, 1, "glow"); // Visor mata kosmik tajam
  for (const s of [1, -1]) {
    // Tanduk agung melengkung ke atas
    hp.aim(crystal(0.1, 1.4, 5, 0.15), PURPLE, [s * 0.22, 0.2, -0.05], [s * 0.45, 1.2, -0.3])
      .aim(crystal(0.04, 1.2, 4, 0.12), NEBULA, [s * 0.25, 0.25, -0.05], [s * 0.45, 1.2, -0.3], 1, "glow");
  }
  hp.build(head);
  body.add(head);

  // Lengan Kanan: Menggenggam Sabit Kosmik Raksasa (Cosmic Scythe)
  const rightArm = new THREE.Group();
  rightArm.position.set(0.95, 2.2, 0.1);
  const scythe = new THREE.Group();
  new PB()
    .aim(cyl(0.08, 0.1, 3.4, 6), VOID, [0, 0.2, 0.6], [0.2, 1, 0.3])
    .aim(crystal(0.2, 1.8, 4, 0.3, 0.2), NEBULA, [0.35, 1.6, 0.9], [-1, 0.4, 0], 1, "glow")
    .add(gem(0.25, 0.5, 0.3), STAR, [0.15, 1.4, 0.8], Z, 1, "glow")
    .build(scythe);
  rightArm.add(scythe);
  body.add(rightArm);

  // Lengan Kiri: Mengendalikan Orb Lubang Hitam (Singularity Orb)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.85, 2.1, 0.2);
  const orb = new THREE.Group();
  orb.position.set(-0.35, -0.2, 0.7);
  orb.add(new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), new THREE.MeshBasicMaterial({ color: 0x020106, fog: false })));
  for (let i = 0; i < 2; i++) {
    const ring = new THREE.Mesh(tor(0.42 + i * 0.14, 0.02, TAU, 24), new THREE.MeshBasicMaterial({ color: i === 0 ? NEBULA : STAR, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending }));
    ring.rotation.set(PI / 2 + i * 0.5, i * 0.8, 0);
    orb.add(ring);
  }
  orb.add(glowSprite(0xa855f7, 2.2, 0.4));
  leftArm.add(orb);
  body.add(leftArm);

  // Cincin Astral di Belakang Punggung
  const cosmicHalo = new THREE.Group();
  cosmicHalo.position.set(0, 2.2, -0.4);
  for (let i = 0; i < 2; i++) {
    const ring = new THREE.Mesh(tor(1.1 + i * 0.3, 0.03, TAU, 32), new THREE.MeshBasicMaterial({ color: i === 0 ? NEBULA : STAR, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.rotation.set(0, i * 0.4, i * 0.2);
    cosmicHalo.add(ring);
  }
  body.add(cosmicHalo);
  outline(root, 900);
  const state = { v: 0 };

  return { root, scale: 2.7, update(e, t, dt) {
    const w = wind(e, dt, state);
    body.position.y = 0.85 + Math.sin(t * 1.8) * 0.16;
    body.rotation.y = Math.sin(t * 0.7) * 0.12;
    head.rotation.set(w * 0.35, Math.sin(t * 1.2) * 0.12, 0);
    rightArm.rotation.set(-w * 1.6 + Math.sin(t * 2) * 0.15, w * 0.4, 0.2);
    leftArm.rotation.set(Math.sin(t * 1.5) * 0.18, 0, -w * 0.5);
    orb.rotation.y = t * 3.0;
    cosmicHalo.rotation.z = t * 0.8;
  } };
}

/** Stage 100: Dewa Bertudung Jubah — Penguasa Takhta Surgawi (Hooded Celestial Sovereign) */
function archon(): BossRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Palet Warna: Zirah Emas Berbalut Jubah Hitam Pekat & Aksen Cahaya
  const ROBE = 0x141318;       // Hitam pekat bayangan
  const GOLD = 0xdfb743;       // Emas murni berwibawa
  const BRIGHT_GOLD = 0xffe277;// Emas berkilau
  const OBSIDIAN = 0x24222b;   // Corak zirah gelap

  // Tubuh Utama: Jubah gelap agung dengan bordir emas vertikal
  const b = new PB()
    .add(cyl(0.52, 1.25, 2.5, 14), ROBE, [0, 1.0, 0])
    .add(gem(0.68, 1.4, 0.55), GOLD, [0, 2.1, 0.05]) // Zirah dada emas
    .add(gem(0.4, 0.95, 0.42), OBSIDIAN, [0, 2.1, 0.18]) // Corak hitam di tengah dada
    .add(sph(0.18, 8, 6), BRIGHT_GOLD, [0, 2.15, 0.38], Z, 1, "glow"); // Inti surya bercahaya

  // Seam bordir emas sakral pada keliman jubah
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10;
    b.aim(crystal(0.14, 2.0 + (i % 2) * 0.35, 4, 0.2), i % 2 ? GOLD : OBSIDIAN, [Math.cos(a) * 0.65, 0.15, Math.sin(a) * 0.65], [Math.cos(a) * 0.15, -1, Math.sin(a) * 0.15]);
  }

  // Pelindung pundak runcing emas bertingkat
  for (const s of [-1, 1]) {
    b.add(gem(0.55, 0.95, 0.65), GOLD, [s * 0.88, 2.45, 0], [0, 0, s * -0.4])
      .add(gem(0.35, 0.65, 0.45), OBSIDIAN, [s * 0.95, 2.52, 0], [0, 0, s * -0.4]);
    for (let i = 0; i < 3; i++) {
      b.aim(crystal(0.09, 0.95 + i * 0.25, 5, 0.16), BRIGHT_GOLD, [s * (0.8 + i * 0.2), 2.65 + i * 0.12, -0.05], [s * 0.6, 1, -0.2], 1, "glow");
    }
  }
  b.build(body);

  // KEPALA BERTUDUNG (Menacing Hood): Wajah gelap dengan mata emas menyala
  const head = new THREE.Group();
  head.position.set(0, 3.15, 0.08);
  const hp = new PB()
    .add(sph(0.48, 12, 10), ROBE, Z, Z, [0.95, 1.25, 1.15]) // Tudung kain hitam luar
    .add(sph(0.32, 10, 8), 0x050407, [0, -0.04, 0.22])      // Kegelapan pekat rongga wajah
    .add(gem(0.32, 0.45, 0.22), GOLD, [0, -0.28, 0.32]);    // Topeng rahang emas bawah

  // Sepasang mata emas bercahaya tajam di balik tudung
  for (const s of [-1, 1]) {
    hp.add(sph(0.055, 6, 5), BRIGHT_GOLD, [s * 0.14, 0.04, 0.42], Z, 1, "glow");
    hp.aim(crystal(0.04, 0.5, 4, 0.1), BRIGHT_GOLD, [s * 0.25, 0.4, 0.0], [s * 0.3, 1, -0.1], 1, "glow");
  }
  hp.build(head);
  body.add(head);

  // RODA EMAS BERPUTAR DI BELAKANG (Sacred Rotating Spiked Wheel)
  const wheel = new THREE.Group();
  wheel.position.set(0, 2.75, -0.45);
  // Lingkaran cincin emas bertingkat
  const outerRing = new THREE.Mesh(tor(1.35, 0.055, TAU, 36), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.95 }));
  const innerRing = new THREE.Mesh(tor(0.85, 0.04, TAU, 28), new THREE.MeshBasicMaterial({ color: BRIGHT_GOLD, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending }));
  wheel.add(outerRing);
  wheel.add(innerRing);

  // 12 Duri/Tombak Emas Sakral pada Roda
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12;
    const spike = new THREE.Mesh(cone(0.08, 0.65, 4), new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? BRIGHT_GOLD : GOLD }));
    spike.position.set(Math.cos(a) * 1.35, Math.sin(a) * 1.35, 0);
    spike.rotation.z = a - PI / 2;
    wheel.add(spike);
  }
  wheel.add(glowSprite(0xffd76a, 4.2, 0.45));
  body.add(wheel);

  // ENAM SAYAP MALAIKAT AGUNG (6 Seraph Wings: Corak Hitam Berujung Emas)
  const wings: { group: THREE.Group; side: number; tier: number }[] = [];
  for (const side of [-1, 1]) for (let tier = 0; tier < 3; tier++) {
    const group = new THREE.Group();
    group.position.set(side * 0.48, 2.45 - tier * 0.48, -0.32 - tier * 0.1);
    const feathers = new PB();
    const count = 7 - tier;
    for (let i = 0; i < count; i++) {
      const u = i / Math.max(1, count - 1);
      const length = (2.6 + tier * 0.4) * (0.75 + Math.sin(u * PI) * 0.35);
      const dir: V3 = [side * (0.8 + u * 0.35), 0.65 - u * 1.15 - tier * 0.12, -0.15 - u * 0.25];
      // Pangkal bulu hitam obsidian, ujung bulu emas bercahaya
      feathers.aim(crystal(0.15, length, 4, 0.22), i % 2 ? ROBE : OBSIDIAN, [side * u * 0.25, -u * 0.12, 0], dir);
      feathers.aim(crystal(0.05, length * 0.95, 4, 0.18), i % 2 ? GOLD : BRIGHT_GOLD, [side * u * 0.25, 0.02 - u * 0.12, 0.02], dir, 1, "glow");
    }
    feathers.build(group);
    body.add(group);
    wings.push({ group, side, tier });
  }

  body.add(at(glowSprite(0xffdf78, 5.0, 0.38), 0, 2.1, 0.4));
  outline(root, 900);
  const state = { v: 0 };

  return { root, scale: 3.25, update(e, t, dt) {
    const w = wind(e, dt, state);
    body.position.y = 0.65 + Math.sin(t * 1.6) * 0.18 + w * 0.4;
    head.rotation.set(-w * 0.2, Math.sin(t * 1.1) * 0.08, 0);

    // Roda Emas terus berputar anggun di belakang (berputar kencang saat ancang-ancang jurus!)
    wheel.rotation.z += (1.2 + w * 2.8) * dt;

    // Animasi kepakan enam sayap malaikat
    wings.forEach(({ group, side, tier }) => {
      const flap = Math.sin(t * 2.4 + tier * 0.7);
      group.rotation.z = side * (0.12 + tier * 0.2 + flap * 0.15 + w * 0.4);
      group.rotation.y = side * (-0.18 + w * 0.22);
    });
  } };
}

export function buildWorldBosses(): BossRig[] {
  return [chimera(), colossus(), voidDragon(), archon()];
}
