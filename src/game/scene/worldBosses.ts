// Five World Bosses: Procedural articulated models with unique identities and dynamic locomotion.
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, crystal, cyl, gem, glowSprite, outline, sheet, sph, tor, tube, type V3 } from "./builders";
import type { BossRig } from "./bosses";

const PI = Math.PI;
const TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
const wind = (e: Enemy, dt: number, state: { v: number }) => {
  state.v += ((e.wind > 0 ? 1 : 0) - state.v) * (1 - Math.exp(-8 * dt));
  return state.v;
};

/** Stage 25: Chimera / Gorgon Es Glasial dengan 4 Kaki Melangkah & Sayap Mengepak */
function chimera(): BossRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const ICE = 0x79ccec, PALE = 0xd9f5ff, DARK = 0x263f52, DEEP = 0x416d89, GLOW = 0x62d9ff;

  // Badan utama kristal es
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
  b.build(body);

  // 4 Kaki articulated mandiri (Front-Left, Front-Right, Rear-Left, Rear-Right)
  const legs: { leg: THREE.Group; side: number; front: boolean }[] = [];
  for (const side of [-1, 1]) {
    for (const front of [true, false]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.9, 0.95, front ? 0.75 : -0.75);
      const lp = new PB()
        .aim(cyl(0.2, 0.32, 1.1, 6), DARK, [0, -0.45, 0], [side * 0.1, -1, front ? 0.15 : -0.15])
        .add(gem(0.26, 0.6, 0.8), DEEP, [0, -0.85, 0.15]);
      for (let c = 0; c < 3; c++) {
        lp.aim(crystal(0.07, 0.5, 4, 0.15), PALE, [(c - 1) * 0.14, -0.92, 0.38], [(c - 1) * 0.15, -0.2, 1]);
      }
      lp.build(leg);
      body.add(leg);
      legs.push({ leg, side, front });
    }
  }

  // Sepasang sayap es kristal yang mengepak
  const wings = [-1, 1].map((side) => {
    const wing = new THREE.Group();
    wing.position.set(side * 0.85, 1.6, -0.2);
    const wp = new PB();
    for (let i = 0; i < 6; i++) {
      wp.aim(crystal(0.22, 1.6 - i * 0.18, 4, 0.2, 0.25), i % 2 ? GLOW : ICE, [side * i * 0.22, 0, -i * 0.15], [side * 0.9, 0.4 - i * 0.15, -0.4], 1, i % 2 ? "glow" : "lit");
    }
    wp.build(wing);
    body.add(wing);
    return { wing, side };
  });

  // Ekor es meliuk
  const tail = new THREE.Group();
  tail.position.set(0, 1.15, -1.35);
  const tp = new PB();
  for (let i = 0; i < 6; i++) {
    tp.aim(crystal(0.18 - i * 0.02, 0.85, 5, 0.2), i % 2 ? ICE : DARK, [0, -i * 0.09, -i * 0.38], [0, -0.2, -1]);
  }
  tp.build(tail);
  body.add(tail);

  // 3 Kepala ular/chimera meliuk
  const heads = [-0.72, 0, 0.72].map((x, i) => {
    const head = new THREE.Group();
    head.position.set(x * 1.3, 2.2 + (i === 1 ? 0.6 : 0), 0.8);
    const h = new PB()
      .aim(cyl(0.25, 0.38, 1.2, 7), DARK, [0, -0.9, -0.3], [0, 1, .25])
      .add(new THREE.IcosahedronGeometry(.4, 1), DEEP, Z, Z, [1, .95, 1.3])
      .add(gem(.3, .9, 1.3), PALE, [0, .28, .06], [0, 0, 0])
      .add(gem(.33, .7, 1.4), ICE, [0, .12, .17], [Math.PI / 2, 0, 0])
      .add(box(0.48, 0.18, 0.65), DARK, [0, -0.12, 0.43], [-.1, 0, 0])
      .add(box(0.42, 0.11, 0.62), DEEP, [0, -0.38, 0.4], [.16, 0, 0])
      .add(gem(0.1, 0.4, 0.5), GLOW, [0, 0.05, 0.38], [PI / 2, 0, 0], 1, "glow");
    for (const s of [1, -1]) {
      h.add(sph(0.055, 5, 4), 0xc9f7ff, [s * 0.17, 0.08, 0.28], Z, 1, "glow")
        .aim(crystal(0.1, 0.85, 5, 0.12), PALE, [s * 0.2, 0.2, -0.1], [s * 0.45, 1, -0.45])
        .aim(crystal(0.07, 0.55, 5, 0.15), ICE, [s * 0.32, 0.05, -0.05], [s, 0.35, -0.2]);
      for (let t = 0; t < 4; t++) h.aim(cone(0.035, 0.18, 4), PALE, [s * .19, -.23, .25 + t * .12], [0, -1, 0.1]);
    }
    for (let c = 0; c < 5; c++) h.aim(crystal(0.07, 0.45 + (c % 2) * 0.2, 4, 0.15), c % 2 ? GLOW : PALE, [(c - 2) * 0.1, 0.26, -0.18], [(c - 2) * 0.25, 1, -0.3], 1, c % 2 ? "glow" : "lit");
    h.build(head);
    body.add(head);
    return head;
  });

  body.add(at(glowSprite(0x62d9ff, 3.8, 0.45), 0, 1.4, 1.1));
  outline(root, 900);
  const state = { v: 0 };

  return {
    root,
    scale: 2.65,
    update(e, t, dt) {
      const w = wind(e, dt, state);
      // Animasi langkah 4 kaki luwes diagonal
      const step = Math.sin(e.anim * 6);
      legs.forEach(({ leg, side, front }) => {
        const sign = (side > 0 ? 1 : -1) * (front ? 1 : -1);
        leg.rotation.x = step * sign * 0.42;
        leg.position.y = 0.95 + Math.max(0, -step * sign) * 0.18;
      });

      // Kepakan sayap dinamis
      wings.forEach(({ wing, side }) => {
        wing.rotation.z = side * (0.2 + Math.sin(t * 3.8) * 0.26 + w * 0.45);
        wing.rotation.y = side * (0.12 + Math.cos(t * 3.8) * 0.14);
      });

      // Ekor meliuk luwes
      tail.rotation.y = Math.sin(t * 2.8) * 0.32;

      // Tubuh bernapas & terangkat saat melangkah
      body.position.y = Math.abs(Math.cos(e.anim * 6)) * 0.08 + Math.sin(t * 1.8) * 0.05;
      body.scale.setScalar(e.phase === 2 ? 1.12 : 1);
      body.rotation.z = e.staggerT > 0 ? 0.18 : 0;
      body.rotation.x = -w * (e.attack === 3 ? 0.32 : 0.18);

      heads.forEach((h, i) => {
        h.rotation.set(w * 0.45 + Math.sin(t * 2.4 + i) * 0.12, (i - 1) * 0.2 + Math.sin(t * 1.6 + i) * 0.18, (i - 1) * -0.08);
        h.position.y = 2.2 + (i === 1 ? 0.6 : 0) + Math.sin(t * 2.2 + i) * 0.08;
      });
    },
  };
}

/** Stage 50: Colossus Obsidian Lava dengan 2 Kaki Menghentak & Hantaman Gada */
function colossus(): BossRig {
  const root = new THREE.Group();
  const ROCK = 0x28262c, ROCK2 = 0x464049, LAVA = 0xff4b16, HOT = 0xffb13b;

  // Torso atas berbatu obsidian & inti magma
  const torso = new THREE.Group();
  torso.position.set(0, 1.8, 0);
  root.add(torso);

  const b = new PB()
    .add(gem(0.95, 1.8, 0.75), ROCK, [0, 0.35, 0])
    .add(new THREE.IcosahedronGeometry(0.68, 1), ROCK2, [0, -0.65, 0], Z, [1.15, 0.75, 0.8])
    .add(gem(0.42, 1.1, 0.5), LAVA, [0, 0.4, 0.63], Z, 1, "glow")
    .add(gem(0.16, 0.7, 0.4), HOT, [0, 0.4, 0.72], Z, 1, "glow");
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    b.add(gem(.46 - i * .04, .65, .65), i % 2 ? ROCK : ROCK2, [s * .4, 0.8 - i * .36, .58], [.15, 0, s * .35])
      .add(gem(.025, .38, .6), HOT, [s * .4, 0.75 - i * .36, .85], [0, 0, s * .2], 1, "glow");
  }
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4;
    b.aim(crystal(0.22, 0.75 + (i % 3) * 0.25, 5, 0.2), i % 4 === 0 ? LAVA : ROCK2, [Math.cos(a) * 0.85, 0.6 + Math.sin(a) * 0.45, Math.sin(a) * 0.45], [Math.cos(a), 0.5, Math.sin(a)], 1, i % 4 === 0 ? "glow" : "lit");
  }
  b.build(torso);

  // 2 Kaki batu besar yang melangkah menghentak tanah
  const legs = [1, -1].map((side) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.58, 1.45, 0);
    const lp = new PB()
      .add(gem(0.5, 1.35, 0.7), ROCK, [0, -0.6, 0])
      .add(box(0.68, 0.4, 0.95), ROCK2, [0, -1.25, 0.2])
      .add(gem(0.06, 0.85, 0.3), LAVA, [0, -0.6, 0.35], [0, 0, side * 0.25], 1, "glow");
    lp.build(leg);
    root.add(leg);
    return { leg, side };
  });

  // Kepala bertanduk obsidian & mata lahar
  const head = new THREE.Group();
  head.position.set(0, 1.45, 0.15);
  const h = new PB().add(gem(0.46, 0.95, 0.65), ROCK, Z).add(box(0.55, 0.14, 0.16), LAVA, [0, 0.02, 0.4], Z, 1, "glow");
  for (const s of [1, -1]) {
    h.add(sph(0.07, 5, 4), HOT, [s * 0.16, 0.05, 0.46], Z, 1, "glow")
      .aim(crystal(0.15, 1.05, 5, 0.12), ROCK2, [s * 0.3, 0.25, -0.05], [s * 0.65, 1, -0.2]);
  }
  h.build(head);
  torso.add(head);

  // Lengan kiri dan kanan
  const arms = [1, -1].map((s) => {
    const arm = new THREE.Group();
    arm.position.set(s * 1.15, 0.75, 0);
    new PB().add(new THREE.IcosahedronGeometry(.43, 1), ROCK, [0, -.52, 0], Z, [1, 1.7, 1])
      .add(gem(0.5, 1.25, 0.75), ROCK2, [0, -1.5, 0.12])
      .add(gem(0.08, 1.1, 0.3), LAVA, [0, -1.35, 0.5], Z, 1, "glow")
      .add(new THREE.IcosahedronGeometry(0.45, 1), ROCK, [0, -2.05, 0.2]).build(arm);
    torso.add(arm);
    return arm;
  });

  // Gada raksasa basalt di lengan kiri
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

  torso.add(at(glowSprite(0xff4b16, 4.2, 0.38), 0, 0.3, 0.7));
  outline(root, 900);
  const state = { v: 0 };

  return {
    root,
    scale: 2.55,
    update(e, t, dt) {
      const w = wind(e, dt, state);
      // Animasi langkah hentakan kaki berat
      const stride = Math.sin(e.anim * 4.2);
      legs.forEach(({ leg, side }) => {
        leg.rotation.x = stride * side * 0.45;
        leg.position.y = 1.45 + Math.max(0, -stride * side) * 0.22;
      });

      // Tubuh bergoyang kiri-kanan mengikuti langkah kaki berat
      torso.position.y = 1.8 + Math.abs(Math.cos(e.anim * 4.2)) * 0.14;
      torso.rotation.z = Math.sin(e.anim * 4.2) * 0.08;
      root.position.y = e.staggerT > 0 ? -0.5 : 0;

      head.scale.setScalar(e.phase === 2 ? 1.15 : 1);
      head.rotation.set(-w * 0.25, Math.sin(t * 0.8) * 0.12, 0);

      // Ayunan lengan dan hantaman gada dahsyat
      const right = arms[0], left = arms[1];
      if (right) right.rotation.x = -stride * 0.35 + Math.sin(t * 1.5) * 0.1 - w * 1.2;
      if (left) left.rotation.set(-w * (e.attack === 4 ? 2.8 : 1.6) + stride * 0.35, w * Math.sin(t * 2) * 0.25, -0.15 - w * 0.35);
    },
  };
}

/** Tapered, genuinely curved anatomy; one joined surface rather than loose needles. */
function tendon(points: readonly V3[], radius: number) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, 18, radius, 7, false);
  const positions = g.getAttribute("position");
  for (let ring = 0; ring <= 18; ring++) {
    const u = ring / 18, centre = curve.getPointAt(u), taper = 1 - u * 0.93;
    for (let j = 0; j <= 7; j++) {
      const k = ring * 8 + j;
      positions.setXYZ(k, centre.x + (positions.getX(k) - centre.x) * taper, centre.y + (positions.getY(k) - centre.y) * taper, centre.z + (positions.getZ(k) - centre.z) * taper);
    }
  }
  g.computeVertexNormals();
  return g;
}

/** Stage 75: Naga Kosmik Void dengan Kepakan Sayap Aerodinamis & 4 Kaki Melangkah */
function voidDragon(): BossRig {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const SKIN = 0x171925, SCALE = 0x41425f, EDGE = 0x767392, VOID = 0x9461d8, BONE = 0xc3b6d8;

  // Tubuh serpentine naga
  const b = new PB()
    .add(sph(.85, 16, 12), SKIN, [0, 1.55, -.25], Z, [1.12, 1, 2.05])
    .add(sph(.65, 14, 10), SCALE, [0, 1.85, .8], Z, [1.15, 1.2, 1])
    .add(sph(.58, 14, 10), SKIN, [0, 1.35, -1.35], Z, [1.2, 1, 1.3]);
  for (let i = 0; i < 9; i++) {
    b.add(gem(.48, .54, .36), EDGE, [0, 1.35, .9 - i * .29], [PI / 2, 0, 0]);
    b.aim(crystal(.17, .65 + (i % 3) * .18, 6, .2), SCALE, [0, 2.28, -1.4 + i * .29], [0, 1, -.5]);
    for (const side of [-1, 1]) for (let row = 0; row < 3; row++) {
      b.add(gem(.17, .36, .45), row % 2 ? SCALE : EDGE, [side * (.85 - row * .08), 1.25 + row * .33, -1.2 + i * .27], [0, .3 * side, side * .55]);
    }
  }
  b.build(body);

  // Leher & Kepala articulated
  const neck = new THREE.Group();
  neck.position.set(0, 1.8, 1.0);
  body.add(neck);
  new PB().add(tendon([[0, 0, 0], [0, .65, .32], [0, 1.15, .7], [0, 1.25, 1.1]], .42), SKIN)
    .add(gem(.32, .64, .5), SCALE, [0, .65, .6], [.4, 0, 0]).build(neck);

  const head = new THREE.Group();
  head.position.set(0, 1.2, 1.04);
  neck.add(head);

  const hp = new PB()
    .add(sph(.43, 14, 10), SKIN, [0, .1, .12], Z, [1.3, .8, 1.35])
    .add(gem(.47, .8, 1.1), SCALE, [0, .28, .15], [PI / 2, 0, 0])
    .add(sph(.31, 12, 8), SKIN, [0, -.04, .62], Z, [1.25, .55, 1.75])
    .add(box(.55, .12, .78), SCALE, [0, -.13, .55], [-.12, 0, 0])
    .add(gem(.16, .5, .5), EDGE, [0, .31, .68], [PI / 2, 0, 0]);
  for (const side of [-1, 1]) {
    hp.add(tendon([[side * .25, .27, -.14], [side * .48, .62, -.5], [side * .5, 1, -.8], [side * .32, 1.26, -.72]], .14), BONE)
      .add(gem(.22, .5, .48), SCALE, [side * .32, .23, .37], [0, 0, side * -.4])
      .add(box(.15, .035, .07), VOID, [side * .31, .12, .45], [0, side * .6, side * .2], 1, "glow")
      .aim(crystal(.13, .6, 6, .24), EDGE, [side * .43, .03, -.08], [side * .6, -.25, -1]);
    for (let i = 0; i < 6; i++) hp.aim(cone(.032, .16, 6), BONE, [side * .22, -.19, .27 + i * .12], [0, -1, .1]);
  }
  hp.build(head);

  // Rahang bawah terbuka lebar saat semburan naga
  const jaw = new THREE.Group();
  jaw.position.set(0, -.2, .15);
  head.add(jaw);
  const jp = new PB().add(sph(.3, 12, 8), SCALE, [0, -.09, .37], Z, [1.1, .28, 1.65]);
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) jp.aim(cone(.029, .14, 5), BONE, [side * .21, -.035, .12 + i * .14], [0, 1, 0]);
  jp.build(jaw);

  // 4 Kaki cakar naga mandiri yang melangkah
  const legs: { leg: THREE.Group; side: number; front: boolean }[] = [];
  for (const side of [-1, 1]) for (const front of [true, false]) {
    const leg = new THREE.Group();
    leg.position.set(side * .75, 1.48, front ? .72 : -1.23);
    body.add(leg);
    const lp = new PB().add(sph(.34, 12, 8), SKIN, [side * .14, -.26, 0], Z, [1, 1.5, 1])
      .aim(cyl(.15, .23, .65, 8), SCALE, [side * .22, -.72, .16], [side * -.2, -1, .25])
      .add(sph(.22, 10, 7), SKIN, [side * .2, -1.02, .35], Z, [1.1, .5, 1.6]);
    for (let toe = 0; toe < 3; toe++) lp.add(tendon([[side * .2 + (toe - 1) * .15, -1.02, .38], [side * .2 + (toe - 1) * .18, -1.0, .65], [side * .2 + (toe - 1) * .18, -1.09, .87]], .065), BONE);
    lp.build(leg);
    legs.push({ leg, side, front });
  }

  // Ekor naga panjang meliuk
  const tail = new THREE.Group();
  tail.position.set(0, 1.3, -1.55);
  body.add(tail);
  const tp = new PB().add(tendon([[0, 0, 0], [.1, -.1, -.7], [.45, -.25, -1.5], [1.05, -.2, -2.3], [1.35, .25, -3.1]], .4), SKIN);
  for (let i = 0; i < 7; i++) tp.aim(crystal(.12 - i * .012, .5, 5, .22), SCALE, [i * i * .025, .16 - i * .035, -i * .4], [0, 1, -.6]);
  tp.add(gem(.25, .8, .4), VOID, [1.28, .14, -2.94], [PI / 2, 0, -.2]);
  tp.build(tail);

  // Sayap membran kosmik raksasa yang mengepak luas
  const wings = [-1, 1].map((side) => {
    const wing = new THREE.Group();
    wing.position.set(side * .66, 2.0, .35);
    body.add(wing);
    const wp = new PB();
    const elbow: V3 = [side * 1.2, .9, -.15], tip: V3 = [side * 3.4, 1.1, -.35];
    wp.add(tendon([[0, 0, 0], elbow, [side * 2.4, 1.4, -.2], tip], .14), SCALE);
    const fingers: V3[] = [tip, [side * 3.05, .3, -1.65], [side * 2.4, -.3, -2.5], [side * 1.3, -.55, -2.1]];
    for (let i = 0; i < 3; i++) {
      const a = fingers[i], next = fingers[i + 1];
      if (!a || !next) continue;
      wp.add(sheet([[0, 0, 0], elbow, a, [side * (Math.abs(a[0]) + Math.abs(next[0])) * .42, (a[1] + next[1]) * .36, (a[2] + next[2]) * .5], next, [side * .3, -.4, -1]]), i % 2 ? 0x49405f : 0x342d48);
      wp.add(tendon([elbow, [a[0] * .8, a[1] * .9, a[2] * .7], a], .065), EDGE);
    }
    wp.aim(cone(.11, .45, 6), BONE, tip, [side, .4, -.2]);
    wp.build(wing);
    return { wing, side };
  });

  outline(root, 1800);
  const state = { v: 0 };

  return {
    root,
    scale: 2.35,
    update(e, t, dt) {
      const w = wind(e, dt, state);
      // Animasi langkah predator 4 cakar luwes
      const step = Math.sin(e.anim * 5);
      legs.forEach(({ leg, side, front }) => {
        const sign = (side > 0 ? 1 : -1) * (front ? 1 : -1);
        leg.rotation.x = step * sign * 0.48 - w * 0.1;
        leg.position.y = 1.48 + Math.max(0, -step * sign) * 0.2;
      });

      // Kepakan sayap aerodinamis naik-turun yang luas
      const flapSpeed = e.phase === 2 ? 3.8 : 2.2;
      const flap = Math.sin(t * flapSpeed);
      wings.forEach(({ wing, side }) => {
        wing.rotation.z = side * (0.2 + flap * 0.45 + w * 0.35);
        wing.rotation.y = side * (0.1 + Math.cos(t * flapSpeed) * 0.22 + w * 0.2);
      });

      // Leher & ekor meliuk kurva-S
      neck.rotation.x = -w * 0.35 + Math.sin(t * 1.5) * 0.1;
      head.rotation.y = Math.sin(t * 1.1) * 0.15;
      jaw.rotation.x = 0.08 + w * 0.55;
      tail.rotation.y = Math.sin(t * 2.2) * 0.35;

      body.position.y = (e.staggerT > 0 ? -0.1 : e.phase === 2 ? 0.9 : 0.25) + Math.sin(t * 1.6) * 0.12;
      body.rotation.x = e.staggerT > 0 ? 0.22 : -w * 0.15;
    },
  };
}

/** Stage 100: Celestial Arbiter (Dewa Jubah Bertudung, 6 Sayap Seraph, & Roda Sakral) */
function archon(): BossRig {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const BLACK = 0x111217, CLOTH = 0x29272e, GOLD = 0xc49a3c, EDGE = 0xf0cc70, FEATHER = 0x938e86;

  // Tubuh berjubah sutra obsidian bersulam emas
  const b = new PB().add(cyl(.5, .66, 1.5, 16), BLACK, [0, 2.75, 0])
    .add(gem(.65, 1.25, .72), GOLD, [0, 2.85, .21])
    .add(gem(.46, .95, .68), BLACK, [0, 2.86, .38])
    .add(gem(.12, .37, .4), EDGE, [0, 2.95, .65]);
  for (let i = 0; i < 18; i++) {
    const a = i * TAU / 18, sn = Math.sin(a), cn = Math.cos(a);
    const panel = sheet([[sn * .47, 2.5, cn * .47], [Math.sin(a + .22) * .49, 2.5, Math.cos(a + .22) * .49], [Math.sin(a + .22) * 1.08, -.15 + Math.sin(i * 2) * .1, Math.cos(a + .22) * 1.08], [sn * 1.15, -.2 + Math.sin(i * 2) * .1, cn * 1.15], [sn * .77, 1.1, cn * .77]]);
    b.add(panel, i % 2 ? CLOTH : BLACK);
    b.add(tendon([[sn * .49, 2.4, cn * .49], [sn * .73, 1.2, cn * .73], [sn * 1.12, -.12, cn * 1.12]], .017), GOLD);
  }
  for (const side of [-1, 1]) {
    b.add(sheet([[side * .17, 2.64, .56], [side * .37, 2.6, .54], [side * .56, .02, 1.05], [side * .2, -.02, 1.08]]), GOLD);
    b.add(gem(.63, .65, .82), GOLD, [side * .77, 3.15, -.02], [0, 0, side * .38]);
  }
  b.add(tor(.58, .07, TAU, 24), GOLD, [0, 2.25, 0], [PI / 2, 0, 0]);
  b.build(body);

  // Kepala bertudung pointed tanpa wajah (aura gelap misterius)
  const head = new THREE.Group();
  head.position.set(0, 3.68, .04);
  body.add(head);
  const hp = new PB().add(tube(.18, .48, .94, 1.65, 24), CLOTH, [0, .06, 0])
    .add(sheet([[-.44, -.36, .29], [-.39, .32, .22], [0, .82, -.16], [.39, .32, .22], [.44, -.36, .29], [0, -.58, .06]]), BLACK, [0, 0, -.12])
    .add(gem(.25, .68, .22), 0x030407, [0, -.02, .29])
    .add(gem(.065, .52, .22), GOLD, [0, -.11, .36]);
  for (const side of [-1, 1]) {
    hp.add(tendon([[0, .69, -.08], [side * .3, .3, .23], [side * .42, -.3, .36], [side * .28, -.58, .4]], .021), GOLD)
      .add(box(.15, .022, .03), EDGE, [side * .14, .02, .35], [0, 0, side * .22], 1, "glow");
  }
  hp.build(head);

  // Lengan & Tongkat Penghakiman Ilahi
  const arms = [-1, 1].map((side) => {
    const arm = new THREE.Group();
    arm.position.set(side * .82, 3.03, .03);
    body.add(arm);
    const ap = new PB().add(cyl(.23, .4, 1.2, 12), CLOTH, [side * .15, -.63, .02], [0, 0, side * .18])
      .add(tor(.27, .035, TAU, 18), GOLD, [side * .25, -1.1, .02], [PI / 2, 0, 0])
      .add(box(.19, .28, .09), 0x898578, [side * .26, -1.4, .14], [.1, 0, 0]);
    ap.build(arm);
    return { arm, side };
  });

  const staff = new THREE.Group();
  staff.position.set(-.28, -1.42, .28);
  arms[0]?.arm.add(staff);
  const sp = new PB().add(cyl(.035, .045, 3.3, 10), GOLD, [0, .4, 0])
    .add(tor(.31, .055, TAU, 24), GOLD, [0, 2.07, 0])
    .add(gem(.12, .52, .5), BLACK, [0, 2.07, 0]);
  for (const side of [-1, 1]) sp.aim(crystal(.12, .55, 6, .3), EDGE, [side * .22, 2.18, 0], [side * .5, 1, 0]);
  sp.build(staff);

  // Roda emas berputar sakral (Sacred Execution Wheel)
  const wheel = new THREE.Group();
  wheel.position.set(0, 3.32, -.56);
  body.add(wheel);
  const wp = new PB().add(tor(1.48, .065, TAU, 64), GOLD).add(tor(1.28, .028, TAU, 64), EDGE).add(tor(.86, .035, TAU, 48), GOLD);
  for (let i = 0; i < 16; i++) {
    const a = i * TAU / 16, sn = Math.sin(a), cn = Math.cos(a);
    wp.aim(crystal(.085, .62, 6, .3), GOLD, [sn * 1.42, cn * 1.42, 0], [sn, cn, 0]);
    wp.add(box(.028, .46, .035), GOLD, [sn * 1.06, cn * 1.06, 0], [0, 0, -a]);
  }
  wp.build(wheel);

  // Enam sayap malaikat (3 pasang bertingkat) yang mengepak harmonis
  const wings: { wing: THREE.Group; side: number; tier: number }[] = [];
  for (const side of [-1, 1]) for (let tier = 0; tier < 3; tier++) {
    const wing = new THREE.Group();
    wing.position.set(side * .45, 3.04 - tier * .5, -.58 - tier * .08);
    body.add(wing);
    const wb = new PB();
    for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 10; i++) {
      const u = i / 9, angle = .95 - u * 1.5 - tier * .32, len = (2.2 - tier * .18) * (1 - layer * .26) * (1 - .22 * u);
      const x = side * (.22 + u * 1.3), y = .35 * Math.sin(u * PI) - tier * .12;
      const feather = sheet([[-.1, 0, 0], [-.12, len * .4, 0], [-.075, len * .8, .025], [0, len, .04], [.09, len * .7, .025], [.13, len * .35, 0], [.1, 0, 0]]);
      wb.aim(feather, layer === 0 ? FEATHER : layer === 1 ? 0x48464a : GOLD, [x, y, -layer * .045], [side * Math.cos(angle), Math.sin(angle), -.12]);
    }
    wb.build(wing);
    wings.push({ wing, side, tier });
  }

  outline(root, 2400);
  const state = { v: 0 };

  return {
    root,
    scale: 2.85,
    update(e, t, dt) {
      const w = wind(e, dt, state);
      // Melayang anggun di udara dengan jubah berombak
      body.position.y = (e.staggerT > 0 ? 0 : 0.55) + Math.sin(t * 1.4) * 0.12 + w * 0.18;
      body.rotation.y = Math.sin(t * 0.8) * 0.08;
      head.rotation.set(-0.14 - w * 0.16, Math.sin(t * 0.65) * 0.06, 0);

      // Putaran roda sakral (menjadi sangat kencang saat nuke/cast)
      wheel.rotation.z += ((e.phase === 2 ? 2.8 : 0.6) + w * 2.5) * dt;

      // Gestur tongkat penghakiman dan tangan
      arms.forEach(({ arm, side }) => {
        arm.rotation.x = -w * (e.attack === 3 ? 1.6 : 0.8) + Math.sin(t * 1.2) * 0.05;
        arm.rotation.z = side * (0.12 + w * 0.25);
      });

      // 6 Sayap seraph mengepak harmonis bertingkat
      wings.forEach(({ wing, side, tier }) => {
        const flapRate = 1.4 + tier * 0.5;
        wing.rotation.z = side * ((e.phase === 2 ? -0.25 : 0.1) + Math.sin(t * flapRate + tier * 0.8) * 0.2 + w * 0.25);
        wing.rotation.y = side * (-0.1 + Math.cos(t * flapRate) * 0.12 + w * 0.18);
      });
    },
  };
}

function gilgameshBoss(): BossRig {
  const root = new THREE.Group();
  root.name = "world-boss-gilgamesh";
  const GOLD = 0xe8b844, GOLD_HI = 0xffe9a0, NV = 0x1a1f3d, RED = 0xa8141c, RED_EM = 0xff2233;

  const body = new THREE.Group();
  root.add(body);

  const wb = new PB();
  // Badan zirah emas megah sang Raja Pahlawan
  wb.add(box(0.9, 1.2, 0.6), GOLD, [0, 1.2, 0]); // Zirah dada
  wb.add(box(0.75, 0.85, 0.52), NV, [0, 1.2, 0.02]); // Lapisan dalam navy
  wb.add(box(0.65, 0.7, 0.65), 0xf4dcc4, [0, 2.1, 0]); // Wajah
  wb.add(cone(0.45, 0.7, 6), 0xf6d354, [0, 2.7, -0.05], [-0.2, 0, 0]); // Rambut emas jabrik
  // Pauldron bahu emas besar
  wb.add(box(0.55, 0.35, 0.65), GOLD, [-0.68, 1.6, 0], [0, 0, 0.25]);
  wb.add(box(0.55, 0.35, 0.65), GOLD, [0.68, 1.6, 0], [0, 0, -0.25]);
  // Jubah merah berombak
  wb.add(box(1.2, 2.2, 0.15), RED, [0, 0.5, -0.38], [0.15, 0, 0]);
  wb.build(body);

  // 6 Portal Riak Emas Gate of Babylon Melayang di Belakang
  const portals: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const px = Math.cos(a) * 2.2, py = 1.4 + Math.sin(a) * 1.5;
    const pGroup = new THREE.Group();
    pGroup.position.set(px, py, -1.2);
    const pbG = new PB();
    pbG.add(tor(0.55, 0.06, TAU, 16), GOLD_HI, [0, 0, 0]);
    pbG.add(cyl(0.08, 0.08, 1.4, 6), GOLD, [0, 0, 0.4], [PI / 2, 0, 0]); // Ujung senjata mencuat
    pbG.build(pGroup);
    body.add(pGroup);
    portals.push(pGroup);
  }

  // Pedang Pemisah Dunia Ea di Tangan Kanan
  const ea = new THREE.Group();
  ea.position.set(0.65, 1.0, 0.5);
  const pbEa = new PB();
  pbEa.add(cyl(0.22, 0.22, 2.4, 8), 0x111115, [0, 0.8, 0]); // Bilah silinder Ea
  pbEa.add(tor(0.26, 0.05, TAU, 12), RED_EM, [0, 0.4, 0], [PI / 2, 0, 0], 1, "glow");
  pbEa.add(tor(0.26, 0.05, TAU, 12), RED_EM, [0, 0.9, 0], [PI / 2, 0, 0], 1, "glow");
  pbEa.add(tor(0.26, 0.05, TAU, 12), RED_EM, [0, 1.4, 0], [PI / 2, 0, 0], 1, "glow");
  pbEa.add(box(0.7, 0.15, 0.2), GOLD, [0, -0.2, 0]); // Gagang emas
  pbEa.build(ea);
  body.add(ea);

  outline(root, 2400);

  return {
    root,
    scale: 2.6,
    update(e, t, dt) {
      // Melayang angkuh di udara
      body.position.y = (e.staggerT > 0 ? 0 : 0.8) + Math.sin(t * 1.5) * 0.14;
      body.rotation.y = Math.sin(t * 0.8) * 0.06;

      // Putaran portal Gate of Babylon
      portals.forEach((p, idx) => {
        p.rotation.z += (1.2 + idx * 0.2) * dt;
      });

      // Putaran bilah silinder Ea (semakin kencang saat nuke)
      ea.rotation.y += (e.phase === 2 ? 6.5 : 1.8) * dt;
      if (e.attack === 7) {
        ea.position.y = 1.6 + Math.sin(t * 8) * 0.1;
      } else {
        ea.position.y = 1.0;
      }
    },
  };
}

export function buildWorldBosses(): BossRig[] {
  return [chimera(), colossus(), voidDragon(), archon(), gilgameshBoss()];
}
