// FILE: src/game/scene/worldBosses.ts  (salin SELURUH isi di bawah ini, ganti total isi file src/game/scene/worldBosses.ts)
// Four World Bosses: Procedural articulated models with unique identities.
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, crystal, cyl, gem, glowSprite, mats, outline, sheet, sph, tor, tube, type V3 } from "./builders";
import { goldAuraMaterial, treasureGeometries } from "./treasury";
import type { BossRig } from "./bosses";
import type { Game } from "../engine";
import { gilgamesh, type Anim } from "./heroes";
import { GIL_Q, KING } from "../rules";
import { buildWorldBossesHD } from "./worldBossesHD";

const PI = Math.PI;
const TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
/** 0..1 seberapa cepat boss berjalan (dari perpindahan posisi), untuk siklus langkah yang halus. */
type Gait = { x: number; z: number; m: number; init: boolean };
const walkAmt = (e: Enemy, dt: number, g: Gait) => {
  if (!g.init) { g.x = e.x; g.z = e.z; g.init = true; }
  const sp = dt > 0 ? Math.hypot(e.x - g.x, e.z - g.z) / dt : 0;
  g.x = e.x; g.z = e.z;
  g.m += ((e.y < .3 && sp > .5 ? Math.min(1.3, sp / 3) : 0) - g.m) * (1 - Math.exp(-8 * dt));
  return g.m;
};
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
    for (let i = 0; i < 5; i++) b.aim(crystal(0.22, 1.5 - i * 0.16, 4, 0.2, 0.25), i % 2 ? GLOW : ICE, [s * 0.75, 1.5, -0.25], [s, 0.5 - i * 0.25, -0.45], 1, i % 2 ? "glow" : "lit");
  }
  for (let i = 0; i < 5; i++) b.aim(crystal(0.16 - i * 0.015, 0.8, 5, 0.2), i % 2 ? ICE : DARK, [0, 1.15 - i * 0.08, -1.25 - i * 0.38], [0, -0.2, -1]);

  for (const side of [-1,1]) for(let row=0;row<3;row++) for(let i=0;i<8;i++) {
    b.add(gem(.11,.27,.5),row%2?PALE:ICE,[side*(1.02-row*.08),.95+row*.24,-1.2+i*.3],[0,0,side*.5]);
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
  // Kaki berartikulasi (pinggul → lutut → cakar) agar langkahnya tidak kaku.
  const legs = ([[1, 0.75], [-1, 0.75], [1, -0.7], [-1, -0.7]] as const).map(([s, z]) => {
    const front = z > 0;
    const hip = new THREE.Group(); hip.position.set(s * 0.95, 1.15, z); body.add(hip);
    new PB().add(new THREE.IcosahedronGeometry(front ? .5 : .45, 1), DEEP, [0, -.1, 0], Z, [.85, 1.25, .95])
      .aim(cyl(0.2, 0.3, 0.6, 7), DARK, [0, -.45, front ? .05 : -.05], [0, -1, front ? .1 : -.15])
      .add(gem(.32, .7, .8), ICE, [s * .08, -.2, .2], [0, 0, s * -.25]).build(hip);
    const knee = new THREE.Group(); knee.position.set(0, -.72, front ? .08 : -.08); hip.add(knee);
    const kp = new PB().aim(cyl(0.16, 0.22, 0.55, 7), DEEP, [0, -.25, 0], [0, -1, front ? -.1 : .15])
      .add(box(.62, .22, .82), DARK, [0, -.52, .2]);
    for (let c = 0; c < 3; c++) kp.aim(crystal(.09, .55, 5, .2), PALE, [(c - 1) * .18, -.55, .55], [(c - 1) * .12, -.15, 1]);
    kp.build(knee);
    return { hip, knee, s, front };
  });
  const tail = new THREE.Group(); tail.position.set(0, 1.15, -1.25); body.add(tail);
  // Ekor kristal terpisah dari badan agar bisa mengibas
  const tailPB = new PB();
  for (let i = 0; i < 5; i++) tailPB.aim(crystal(.13, .6, 5, .25), i % 2 ? GLOW : PALE, [0, .1 - i * .06, -i * .4], [0, 1, -.5], 1, i % 2 ? "glow" : "lit");
  tailPB.build(tail);
  // Mahkota kristal mengorbit (megah, makin cepat di Fase 2)
  const halo = new THREE.Group(); halo.position.set(0, 3.6, 0); root.add(halo);
  const hp2 = new PB();
  for (let i = 0; i < 10; i++) hp2.aim(crystal(.12, .75, 5, .3), i % 2 ? GLOW : PALE, [Math.cos(i * TAU / 10) * 2.4, Math.sin(i * 1.7) * .25, Math.sin(i * TAU / 10) * 2.4], [0, 1, 0], 1, "glow");
  hp2.build(halo);
  outline(root, 900);
  const state = { v: 0 };
  let castT = 9, lastW = 0, air = 0;
  const gaitC = { x: 0, z: 0, m: 0, init: false };
  return { root, scale: 2.65, update(e, t, dt) {
    const w = wind(e, dt, state);
    if (e.wind > lastW + 0.25) castT = 0; else castT += dt; lastW = e.wind;
    air += ((e.y > .4 ? 1 : 0) - air) * (1 - Math.exp(-10 * dt));
    root.position.y = e.y;
    const m = walkAmt(e, dt, gaitC), ph = e.anim * 5.5;
    body.position.y = Math.sin(t * 1.8) * 0.08 - (e.attack === 2 && w > .2 && air < .2 ? .35 : 0);
    halo.rotation.y = t * (e.phase === 2 ? 1.6 : .5);
    halo.visible = true;
    tail.rotation.y = Math.sin(t * 1.6) * .35; tail.rotation.x = Math.sin(t * 1.1) * .1;
    legs.forEach(({ hip, knee, s, front }) => {
      const sw = Math.sin(ph + (front ? 0 : PI) + (s > 0 ? 0 : PI));
      hip.rotation.x = air > .1 ? (front ? -1.0 : .9) * air : sw * .45 * m;
      knee.rotation.x = air > .1 ? (front ? .6 : -.5) * air : (front ? Math.max(0, sw) : -Math.max(0, -sw)) * .55 * m;
    });
    body.scale.setScalar(e.phase === 2 ? 1.12 : 1);
    body.rotation.z = e.staggerT > 0 ? .18 : 0;
    body.rotation.x = -w * (e.attack === 3 ? .32 : .18);
    const breath = e.attack === 0 && w > .2;
    heads.forEach((h, i) => {
      const lunge = breath && castT > .8 + i * .3 && castT < 1.7 + i * .3 ? .55 : 0;
      h.rotation.set(w * 0.4 - lunge + Math.sin(t * 2 + i) * 0.05 + (e.attack === 4 && w > .2 ? -.6 : 0), (i - 1) * 0.18 + Math.sin(t * 1.3 + i) * 0.15 + (breath ? (i - 1) * .35 : 0), (i - 1) * -0.08);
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
    b.add(new THREE.IcosahedronGeometry(0.65, 1), ROCK2, [s * 1.0, 2.65, 0]);
    for (let i = 0; i < 4; i++) b.aim(crystal(0.16, 0.75, 5, 0.15), i === 1 ? LAVA : ROCK, [s * (0.8 + i * 0.15), 2.85, -0.15], [s * (0.3 + i * 0.25), 1, -0.2], 1, i === 1 ? "glow" : "lit");
  }
  for (const side of [-1, 1]) {
    b.add(new THREE.IcosahedronGeometry(.63,1), ROCK2, [side*.43,2.42,.2], [0,0,side*.2], [1.15,.8,1]);
    for (let i=0;i<3;i++) b.add(box(.035,.48,.03), LAVA, [side*(.22+i*.17),2.5-i*.07,.68], [0,0,side*.32], 1, "glow");
  }
  for(const side of [-1,1])for(let row=0;row<5;row++){
    b.add(gem(.33,.35,.65),row%2?ROCK:ROCK2,[side*.41,1.52+row*.28,.7],[0,0,side*.18]);
    b.add(box(.025,.22,.02),LAVA,[side*.42,1.52+row*.28,.89],[0,0,side*.26],1,"glow");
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
    const fingers=new PB();
    for(let f=0;f<4;f++)fingers.add(gem(.1,.5,.8),ROCK2,[(f-1.5)*.18,-2.32,.35]).add(gem(.055,.22,.5),HOT,[(f-1.5)*.18,-2.19,.43]);
    fingers.build(arm);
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
  // Kaki batu berartikulasi: pinggul → lutut, telapak basalt; langkah berat menghentak.
  const legs = [1, -1].map((s) => {
    const hip = new THREE.Group(); hip.position.set(s * 0.55, 1.3, 0); root.add(hip);
    new PB().add(gem(0.5, 0.95, 0.7), ROCK, [0, -0.35, 0]).add(gem(0.06, 0.6, 0.3), LAVA, [0, -0.35, 0.38], [0, 0, s * 0.25], 1, "glow")
      .add(gem(.4, .7, 1.6), ROCK, [0, -.45, .25], [0, 0, s * .12]).build(hip);
    const knee = new THREE.Group(); knee.position.set(0, -0.75, 0.05); hip.add(knee);
    new PB().add(gem(0.42, 0.75, 0.7), ROCK2, [0, -0.25, 0]).add(box(0.68, 0.3, 0.9), ROCK2, [0, -0.5, 0.2]).add(gem(.36, .5, 1.8), ROCK2, [0, -.35, .35])
      .add(box(.04, .3, .03), LAVA, [0, -.2, .36], Z, 1, "glow").build(knee);
    return { hip, knee, s };
  });
  // Bara api mengorbit dan cincin magma di Fase 2
  const embers = new THREE.Group(); embers.position.set(0, 2.2, 0); root.add(embers);
  const ep = new PB();
  for (let i = 0; i < 14; i++) ep.add(gem(.1, .3, .6), i % 2 ? HOT : LAVA, [Math.cos(i * TAU / 14) * (2.2 + (i % 3) * .3), Math.sin(i * 1.9) * .9, Math.sin(i * TAU / 14) * (2.2 + (i % 3) * .3)], [i, i * 2, 0], 1, "glow");
  ep.build(embers);
  outline(root, 900);
  const state = { v: 0 };
  const gaitC = { x: 0, z: 0, m: 0, init: false };
  let castT = 9, lastW = 0, air = 0;
  return { root, scale: 2.55, update(e, t, dt) {
    const w = wind(e, dt, state);
    if (e.wind > lastW + 0.25) castT = 0; else castT += dt; lastW = e.wind;
    air += ((e.y > .4 ? 1 : 0) - air) * (1 - Math.exp(-10 * dt));
    const m = walkAmt(e, dt, gaitC), ph = e.anim * 4.2;
    const busy = w > .2;
    root.position.y = e.y + (e.staggerT > 0 ? -.5 : Math.abs(Math.sin(ph)) * 0.12 * m);
    root.rotation.z = Math.sin(ph) * .05 * m;
    embers.rotation.y = t * (e.phase === 2 ? 1.4 : .45);
    embers.scale.setScalar(e.phase === 2 ? 1.15 : 1);
    head.scale.setScalar(e.phase === 2 ? 1.15 : 1);
    head.rotation.set(-w * 0.25 + (busy && e.attack === 1 ? -.45 : 0), Math.sin(t * 0.8) * 0.12, 0);
    legs.forEach(({ hip, knee, s }) => {
      const sw = Math.sin(ph + (s > 0 ? 0 : PI));
      hip.rotation.x = air > .1 ? -.9 * air : sw * .5 * m + (busy && e.attack === 4 && s > 0 ? -.5 : 0);
      knee.rotation.x = air > .1 ? 1.2 * air : Math.max(0, -sw) * .7 * m;
    });
    const right = arms[0], left = arms[1];
    const swing = Math.sin(ph) * .35 * m;
    if (right && left) {
      if (busy && e.attack === 0) {            // gada diangkat lalu dihantam
        const k = castT < 1.0 ? Math.min(1, castT / .9) : Math.max(0, 1 - (castT - 1.0) / .25);
        left.rotation.set(-2.9 * k - (castT >= 1.0 ? -.6 : 0), 0, -.2); right.rotation.set(-.6 * k, 0, .2);
      } else if (busy && e.attack === 1) {     // memanggil meteor: kedua lengan ke langit
        left.rotation.set(-2.8, 0, -.45); right.rotation.set(-2.8, 0, .45);
      } else if (busy && e.attack === 2) {     // menyapu lava ke samping
        left.rotation.set(-1.4, Math.sin(castT * 2) * .8, -.9); right.rotation.set(-1.4, -Math.sin(castT * 2) * .8, .9);
      } else if (air > .1 || (busy && e.attack === 3)) {
        left.rotation.set(-2.6 * Math.max(air, .5), 0, -.5); right.rotation.set(-2.6 * Math.max(air, .5), 0, .5);
      } else if (busy && e.attack === 4) {     // tinju ke tanah memicu erupsi berantai
        left.rotation.set(-.4 + Math.sin(t * 9) * .5, 0, -.2); right.rotation.set(-.4 - Math.sin(t * 9) * .5, 0, .2);
      } else {
        right.rotation.set(-w * 1.8 + swing + Math.sin(t * 1.5) * 0.08, 0, .1);
        left.rotation.set(-swing - w * 1.4, w * Math.sin(t * 2) * .25, -.15 - w * .35);
      }
    }
  } };
}

/** Tapered, genuinely curved anatomy; one joined surface rather than loose needles. */
function tendon(points: readonly V3[], radius: number) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, 18, radius, 7, false);
  const positions = g.getAttribute("position");
  // Tube rings taper continuously toward the last control point.
  for (let ring = 0; ring <= 18; ring++) {
    const u = ring / 18, centre = curve.getPointAt(u), taper = 1 - u * .93;
    for (let j = 0; j <= 7; j++) {
      const k = ring * 8 + j;
      positions.setXYZ(k, centre.x + (positions.getX(k) - centre.x) * taper, centre.y + (positions.getY(k) - centre.y) * taper, centre.z + (positions.getZ(k) - centre.z) * taper);
    }
  }
  g.computeVertexNormals(); return g;
}

/** Stage 75: the original dragon identity — heavy reptile, four claws, two membrane wings. */
function voidDragon(): BossRig {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const SKIN = 0x171925, SCALE = 0x41425f, EDGE = 0x767392, VOID = 0x9461d8, BONE = 0xc3b6d8;
  const b = new PB()
    .add(sph(.85, 16, 12), SKIN, [0,1.55,-.25], Z, [1.12,1,2.05])
    .add(sph(.65, 14, 10), SCALE, [0,1.85,.8], Z, [1.15,1.2,1])
    .add(sph(.58, 14, 10), SKIN, [0,1.35,-1.35], Z, [1.2,1,1.3]);
  // Overlapping ventral plates, ridged back and individually etched flank scales.
  for(let i=0;i<9;i++) {
    b.add(gem(.48,.54,.36), EDGE, [0,1.35,.9-i*.29], [PI/2,0,0]);
    b.aim(crystal(.17,.65+(i%3)*.18,6,.2), SCALE, [0,2.28,-1.4+i*.29], [0,1,-.5]);
    for(const side of [-1,1]) for(let row=0;row<3;row++) {
      b.add(gem(.17,.36,.45), row%2 ? SCALE:EDGE, [side*(.85-row*.08),1.25+row*.33,-1.2+i*.27], [0,.3*side,side*.55]);
    }
  }
  b.build(body);
  const neck=new THREE.Group(); neck.position.set(0,1.8,1.0);body.add(neck);
  new PB().add(tendon([[0,0,0],[0,.65,.32],[0,1.15,.7],[0,1.25,1.1]],.42),SKIN)
    .add(gem(.32,.64,.5),SCALE,[0,.65,.6],[.4,0,0]).build(neck);
  const head=new THREE.Group();head.position.set(0,1.2,1.04);neck.add(head);
  const hp=new PB()
    .add(sph(.43,14,10),SKIN,[0,.1,.12],Z,[1.3,.8,1.35])
    .add(gem(.47,.8,1.1),SCALE,[0,.28,.15],[PI/2,0,0])
    .add(sph(.31,12,8),SKIN,[0,-.04,.62],Z,[1.25,.55,1.75])
    .add(box(.55,.12,.78),SCALE,[0,-.13,.55],[-.12,0,0])
    .add(gem(.16,.5,.5),EDGE,[0,.31,.68],[PI/2,0,0]);
  for(const side of [-1,1]) {
    hp.add(tendon([[side*.25,.27,-.14],[side*.48,.62,-.5],[side*.5,1,-.8],[side*.32,1.26,-.72]],.14),BONE)
      .add(gem(.22,.5,.48),SCALE,[side*.32,.23,.37],[0,0,side*-.4])
      .add(box(.15,.035,.07),VOID,[side*.31,.12,.45],[0,side*.6,side*.2],1,"glow")
      .add(sph(.045,6,4),SKIN,[side*.19,.02,.94])
      .aim(crystal(.13,.6,6,.24),EDGE,[side*.43,.03,-.08],[side*.6,-.25,-1]);
    for(let i=0;i<6;i++)hp.aim(cone(.032,.16,6),BONE,[side*.22,-.19,.27+i*.12],[0,-1,.1]);
  }
  hp.build(head);
  const jaw=new THREE.Group();jaw.position.set(0,-.2,.15);head.add(jaw);
  const jp=new PB().add(sph(.3,12,8),SCALE,[0,-.09,.37],Z,[1.1,.28,1.65]);
  for(const side of [-1,1])for(let i=0;i<5;i++)jp.aim(cone(.029,.14,5),BONE,[side*.21,-.035,.12+i*.14],[0,1,0]);
  jp.build(jaw);
  const legs: {leg: THREE.Group; side: number; front: boolean}[]=[];
  for(const side of [-1,1])for(const front of [true,false]){
    const leg=new THREE.Group();leg.position.set(side*.73,1.48,front?.72:-1.23);body.add(leg);
    const lp=new PB().add(sph(.34,12,8),SKIN,[side*.14,-.26,0],Z,[1,1.5,1])
      .aim(cyl(.15,.23,.65,8),SCALE,[side*.22,-.72,.16],[side*-.2,-1,.25])
      .add(sph(.22,10,7),SKIN,[side*.2,-1.02,.35],Z,[1.1,.5,1.6]);
    for(let toe=0;toe<3;toe++)lp.add(tendon([[side*.2+(toe-1)*.15,-1.02,.38],[side*.2+(toe-1)*.18,-1.0,.65],[side*.2+(toe-1)*.18,-1.09,.87]],.065),BONE);
    lp.add(gem(.23,.55,.5),EDGE,[side*.2,-.33,.22],[0,0,side*.2]);lp.build(leg);legs.push({leg,side,front});
  }
  const tail=new THREE.Group();tail.position.set(0,1.3,-1.55);body.add(tail);
  const tp=new PB().add(tendon([[0,0,0],[.1,-.1,-.7],[.45,-.25,-1.5],[1.05,-.2,-2.3],[1.35,.25,-3.1]],.4),SKIN);
  for(let i=0;i<7;i++)tp.aim(crystal(.12-i*.012,.5,5,.22),SCALE,[i*i*.025,.16-i*.035,-i*.4],[0,1,-.6]);
  tp.add(gem(.25,.8,.4),VOID,[1.28,.14,-2.94],[PI/2,0,-.2]);tp.build(tail);
  const wings=[-1,1].map(side=>{
    const wing=new THREE.Group();wing.position.set(side*.66,2,.35);body.add(wing);
    const wp=new PB();
    const elbow:V3=[side*1.2,.9,-.15],tip:V3=[side*3.4,1.1,-.35];
    wp.add(tendon([[0,0,0],elbow,[side*2.4,1.4,-.2],tip],.14),SCALE);
    const fingers:V3[]=[tip,[side*3.05,.3,-1.65],[side*2.4,-.3,-2.5],[side*1.3,-.55,-2.1]];
    for(let i=0;i<3;i++){
      const a=fingers[i],next=fingers[i+1];if(!a||!next)continue;
      wp.add(sheet([[0,0,0],elbow,a,[side*(Math.abs(a[0])+Math.abs(next[0]))*.42,(a[1]+next[1])*.36,(a[2]+next[2])*.5],next,[side*.3,-.4,-1]]),i%2?0x49405f:0x342d48);
      wp.add(tendon([elbow,[a[0]*.8,a[1]*.9,a[2]*.7],a],.065),EDGE);
      wp.add(tendon([[side*.4,-.15,-.6],[next[0]*.7,next[1]*.8,next[2]*.7],next],.045),SCALE);
    }
    wp.aim(cone(.11,.45,6),BONE,tip,[side,.4,-.2]);wp.build(wing);return{wing,side};
  });
  // Partikel kehampaan mengorbit
  const motes=new THREE.Group();motes.position.set(0,2.4,0);root.add(motes);
  const mp2=new PB();for(let i=0;i<12;i++)mp2.add(gem(.1,.35,.6),i%2?VOID:0xe0c8ff,[Math.cos(i*TAU/12)*3,Math.sin(i*2.1)*.8,Math.sin(i*TAU/12)*3],[i,i,0],1,"glow");mp2.build(motes);
  outline(root,1800);const state={v:0};const gaitC={x:0,z:0,m:0,init:false};let castT=9,lastW=0,air=0;
  return{root,scale:2.35,update(e,t,dt){const w=wind(e,dt,state);
    if(e.wind>lastW+.25)castT=0;else castT+=dt;lastW=e.wind;
    air+=((e.y>.5?1:0)-air)*(1-Math.exp(-8*dt));
    const m=walkAmt(e,dt,gaitC),ph=e.anim*4.5,busy=w>.2;
    root.position.y=e.y;
    motes.rotation.y=t*(e.phase===2?1.2:.4);
    body.position.y=(e.staggerT>0?-.1:e.phase===2?.9:.18)+Math.sin(t*1.3)*.07+Math.abs(Math.sin(ph))*.08*m;
    const breath=busy&&e.attack===0;
    body.rotation.x=e.staggerT>0?.22:air>.1?(e.mv&&e.mv.t>e.mv.dur*.5?.45:-.35)*air:-w*.12;
    body.rotation.z=Math.sin(ph)*.04*m;
    neck.rotation.x=breath?.25:busy&&e.attack===1?-.55:-w*.28+Math.sin(ph*2)*.05*m;
    neck.rotation.y=breath?Math.sin(castT*2.2-2)*.6:Math.sin(t*.7)*.1;
    head.rotation.y=Math.sin(t*.8)*.09;
    jaw.rotation.x=breath?.75:.06+w*.42;tail.rotation.y=Math.sin(t*1.4+ph*.5)*(.16+.12*m);tail.rotation.x=air*.3;
    legs.forEach(({leg,side,front})=>leg.rotation.x=air>.1?(front?-.9:.8)*air:Math.sin(ph+(side>0?0:PI)+(front?0:PI))*.5*m-w*.08);
    const flap=air>.1||busy&&e.attack===3;
    wings.forEach(({wing,side})=>{wing.rotation.z=side*(flap?-.2+Math.sin(t*7)*.65:(e.phase===2?-.24:.04)+Math.sin(t*(e.phase===2?2.4:1.2))*.09+w*.2);wing.rotation.y=side*(.08+w*.24+(busy&&e.attack===2?.4:0));});
  }};
}

/** Stage 100: faceless hooded deity, embroidered vestments and six layered angel wings. */
function archon(): BossRig {
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  const BLACK=0x111217,CLOTH=0x29272e,GOLD=0xc49a3c,EDGE=0xf0cc70,FEATHER=0x938e86;
  const b=new PB().add(cyl(.5,.66,1.5,16),BLACK,[0,2.75,0])
    .add(gem(.65,1.25,.72),GOLD,[0,2.85,.21])
    .add(gem(.46,.95,.68),BLACK,[0,2.86,.38])
    .add(gem(.12,.37,.4),EDGE,[0,2.95,.65]);
  // Sculpted folded robes, open front stole and repeating gold embroidered glyphs.
  for(let i=0;i<18;i++){
    const a=i*TAU/18, sn=Math.sin(a),cn=Math.cos(a);
    const panel=sheet([[sn*.47,2.5,cn*.47],[Math.sin(a+.22)*.49,2.5,Math.cos(a+.22)*.49],[Math.sin(a+.22)*1.08,-.15+Math.sin(i*2)*.1,Math.cos(a+.22)*1.08],[sn*1.15,-.2+Math.sin(i*2)*.1,cn*1.15],[sn*.77,1.1,cn*.77]]);
    b.add(panel,i%2?CLOTH:BLACK);
    b.add(tendon([[sn*.49,2.4,cn*.49],[sn*.73,1.2,cn*.73],[sn*1.12,-.12,cn*1.12]],.017),GOLD);
  }
  for(const side of [-1,1]){
    b.add(sheet([[side*.17,2.64,.56],[side*.37,2.6,.54],[side*.56,.02,1.05],[side*.2,-.02,1.08]]),GOLD);
    for(let i=0;i<9;i++){
      b.add(gem(.065,.19,.25),BLACK,[side*(.27+i*.019),2.39-i*.26,.62+i*.047],[0,0,side*.4]);
      b.add(box(.09,.018,.025),EDGE,[side*(.27+i*.019),2.3-i*.26,.63+i*.047]);
    }
    b.add(gem(.63,.65,.82),GOLD,[side*.77,3.15,-.02],[0,0,side*.38])
      .add(gem(.48,.5,.9),BLACK,[side*.8,3.23,.08],[0,0,side*.38]);
    for(let i=0;i<4;i++)b.add(tor(.19+i*.065,.014,PI,14),EDGE,[side*.78,3.19-i*.08,.34],[0,0,side*.3]);
  }
  b.add(tor(.58,.07,TAU,24),GOLD,[0,2.25,0],[PI/2,0,0]);b.build(body);
  // Pointed open hood: no sphere, no round mask, no doll-like mouth.
  const head=new THREE.Group();head.position.set(0,3.68,.04);body.add(head);
  const hp=new PB().add(tube(.18,.48,.94,1.65,24),CLOTH,[0,.06,0])
    .add(sheet([[-.44,-.36,.29],[-.39,.32,.22],[0,.82,-.16],[.39,.32,.22],[.44,-.36,.29],[0,-.58,.06]]),BLACK,[0,0,-.12])
    .add(gem(.25,.68,.22),0x030407,[0,-.02,.29])
    .add(gem(.065,.52,.22),GOLD,[0,-.11,.36]);
  for(const side of [-1,1]){
    hp.add(tendon([[0,.69,-.08],[side*.3,.3,.23],[side*.42,-.3,.36],[side*.28,-.58,.4]],.021),GOLD)
      .add(box(.15,.022,.03),EDGE,[side*.14,.02,.35],[0,0,side*.22],1,"glow")
      .aim(crystal(.1,.52,6,.25),GOLD,[side*.3,.34,-.12],[side*.3,1,-.3]);
  }
  hp.build(head);
  const arms=[-1,1].map(side=>{
    const arm=new THREE.Group();arm.position.set(side*.82,3.03,.03);body.add(arm);
    const ap=new PB().add(cyl(.23,.4,1.2,12),CLOTH,[side*.15,-.63,.02],[0,0,side*.18])
      .add(tor(.27,.035,TAU,18),GOLD,[side*.25,-1.1,.02],[PI/2,0,0])
      .add(gem(.18,.5,.5),GOLD,[side*.26,-1.05,.22])
      .add(box(.19,.28,.09),0x898578,[side*.26,-1.4,.14],[.1,0,0]);
    for(let f=0;f<4;f++)ap.add(tendon([[side*.26+(f-1.5)*.052,-1.48,.16],[side*.26+(f-1.5)*.057,-1.7,.24],[side*.26+(f-1.5)*.05,-1.75,.35]],.027),GOLD);
    ap.add(tendon([[side*.35,-1.4,.15],[side*.46,-1.51,.22],[side*.44,-1.65,.3]],.037),GOLD);ap.build(arm);return{arm,side};
  });
  const staff=new THREE.Group();staff.position.set(-.28,-1.42,.28);arms[0]?.arm.add(staff);
  const sp=new PB().add(cyl(.035,.045,3.3,10),GOLD,[0,.4,0])
    .add(tor(.31,.055,TAU,24),GOLD,[0,2.07,0])
    .add(gem(.12,.52,.5),BLACK,[0,2.07,0]);
  for(const side of [-1,1])sp.aim(crystal(.12,.55,6,.3),EDGE,[side*.22,2.18,0],[side*.5,1,0]);sp.build(staff);
  const wheel=new THREE.Group();wheel.position.set(0,3.32,-.56);body.add(wheel);
  const wp=new PB().add(tor(1.48,.065,TAU,64),GOLD).add(tor(1.28,.028,TAU,64),EDGE).add(tor(.86,.035,TAU,48),GOLD);
  for(let i=0;i<16;i++){
    const a=i*TAU/16,sn=Math.sin(a),cn=Math.cos(a);
    wp.aim(crystal(.085,.62,6,.3),GOLD,[sn*1.42,cn*1.42,0],[sn,cn,0]);
    wp.add(box(.028,.46,.035),GOLD,[sn*1.06,cn*1.06,0],[0,0,-a]);
    wp.add(gem(.055,.15,.4),BLACK,[sn*1.48,cn*1.48,.06],[0,0,-a]);
  }wp.build(wheel);
  const wings: {wing: THREE.Group; side: number; tier: number}[]=[];
  for(const side of [-1,1])for(let tier=0;tier<3;tier++){
    const wing=new THREE.Group();wing.position.set(side*.45,3.04-tier*.5,-.58-tier*.08);body.add(wing);
    const wb=new PB();
    for(let layer=0;layer<3;layer++)for(let i=0;i<10;i++){
      const u=i/9,angle=.95-u*1.5-tier*.32,len=(2.2-tier*.18)*(1-layer*.26)*(1-.22*u);
      const x=side*(.22+u*1.3),y=.35*Math.sin(u*PI)-tier*.12;
      const feather=sheet([[-.1,0,0],[-.12,len*.4,0],[-.075,len*.8,.025],[0,len,.04],[.09,len*.7,.025],[.13,len*.35,0],[.1,0,0]]);
      wb.aim(feather,layer===0?FEATHER:layer===1?0x48464a:GOLD,[x,y,-layer*.045],[side*Math.cos(angle),Math.sin(angle),-.12]);
      wb.aim(crystal(.018,len*.88,4,.2,.35),layer===0?GOLD:EDGE,[x,y,.018-layer*.045],[side*Math.cos(angle),Math.sin(angle),-.12]);
    }wb.build(wing);wings.push({wing,side,tier});
  }
  // Bulu cahaya mengorbit
  const plumes=new THREE.Group();plumes.position.set(0,3,0);root.add(plumes);
  const pp=new PB();for(let i=0;i<12;i++)pp.aim(crystal(.07,.8,5,.3),i%2?EDGE:0xfff4c8,[Math.cos(i*TAU/12)*3.2,Math.sin(i*1.3)*.6,Math.sin(i*TAU/12)*3.2],[0,1,0],1,"glow");pp.build(plumes);
  outline(root,2400);const state={v:0};let castT=9,lastW=0;
  return{root,scale:2.85,update(e,t,dt){const w=wind(e,dt,state);
    if(e.wind>lastW+.25)castT=0;else castT+=dt;lastW=e.wind;
    const busy=w>.2,a=e.attack;
    root.position.y=e.y;
    plumes.rotation.y=t*(e.phase===2?1:.3);
    body.position.y=(e.staggerT>0?0:.55)+Math.sin(t*1.1)*.08+w*.18+(busy&&a===4?.6:0);
    body.rotation.y=busy&&a===2?Math.sin(castT*3)*.35:0;
    head.rotation.set(-.14-w*.16+(busy&&(a===0||a===3)?-.3:0),Math.sin(t*.65)*.06,0);
    wheel.rotation.z+=((e.phase===2?1.7:.35)+w*1.8+(busy&&a===2?4:0))*dt;
    arms.forEach(({arm,side})=>{
      if(busy&&(a===0||a===3)){arm.rotation.x=-2.7;arm.rotation.z=side*.35;}           // menengadah memanggil pedang / gerhana
      else if(busy&&a===1){arm.rotation.x=side<0?-2.9+Math.min(1,castT/1.3)*1.6:-.6;arm.rotation.z=side*.2;} // melempar tombak takhta
      else if(busy&&a===4){arm.rotation.x=-1.4;arm.rotation.z=side*1.25;}              // merentangkan tangan: bulu & salib cahaya
      else{arm.rotation.x=-w*.65+Math.sin(t*1.2+side)*.06;arm.rotation.z=side*(.12+w*.2);}
    });
    wings.forEach(({wing,side,tier})=>{const spread=busy&&(a===4||a===3)?-.45:0;wing.rotation.z=side*((e.phase===2?-.28:.08)+spread+Math.sin(t*1.4+tier*.7)*.045+w*.18);wing.rotation.y=side*(-.1+w*.15+(busy&&a===4?-.2:0));});
  }};
}

/** Lantai 101: Gilgamesh sendiri, memakai model hero yang sudah ada (zirah emas, Ea, aura GOB). */
let kingGame: Game | null = null;
/** Layar memberi akses state game agar pose boss mengikuti GOB / Enkidu / Enuma Elish. */
export function setKingGame(g: Game) { kingGame = g; }
/** Posisi dunia bagian tubuh Gilgamesh (diisi tiap frame oleh rig) agar efek Enuma Elish & kamera tepat di model. */
export const kingAnchor = { ok: false, tip: new THREE.Vector3(), feet: new THREE.Vector3(), chest: new THREE.Vector3() };
function kingOfHeroes(): BossRig {
  const root = new THREE.Group();
  const view = gilgamesh();
  root.add(view.root);
  outline(view.root);
  const r = view.rig;
  const eaTip = view.root.getObjectByName("ea-charge-tip") ?? null;
  // Pijakan portal emas bawaan model hero (grup kedua di root, setelah body)
  const platform = view.root.children.find((c, i) => i > 0 && c !== r.body) ?? null;
  // Merodach di tangan kanan (skill Merodach): pedang dicabut dari portal di samping lalu dipakai menerjang
  const meroGrp = new THREE.Group(); meroGrp.position.set(0, -0.62, 0); r.armR.add(meroGrp);
  const meroGeo = treasureGeometries()[10]!;
  /** Ukuran Merodach di tangan (lebih ramping & proporsional, sebelumnya 0.62). */
  const MERO_S = 0.44;
  const meroMesh = new THREE.Mesh(meroGeo, mats().lit); meroMesh.rotation.x = PI / 2; meroMesh.scale.setScalar(MERO_S); meroMesh.position.y = -0.45 * MERO_S;
  const meroAuraMat = goldAuraMaterial(0.3);
  const meroAura = new THREE.Mesh(meroGeo, meroAuraMat); meroAura.rotation.x = PI / 2; meroAura.scale.set(MERO_S * 1.35, MERO_S * 1.35, MERO_S * 1.04); meroAura.position.y = -0.45 * MERO_S;
  meroGrp.add(meroMesh); outline(meroGrp); meroGrp.add(meroAura); meroGrp.visible = false;
  const anim: Anim = { walk: 0, mv: 0, k: -1, step: 0, t: 0, dt: 0, cast: 0 };
  const fake = { gate: null as object | null, ea: null as { t: number } | null, p: { x: 0, y: 0, z: 0 } };
  let lx = 0, lz = 0;
  const T2 = GIL_Q.rise + GIL_Q.spin;
  return {
    root,
    scale: KING.modelScale,
    update(e, t, dt) {
      const k = kingGame?.king ?? null;
      const moved = Math.hypot(e.x - lx, e.z - lz);
      lx = e.x; lz = e.z;
      const speed = dt > 0 ? moved / dt : 0;
      const intro = k?.intro ?? null;
      anim.mv += ((speed > 0.5 && (e.y < 1 || !!intro) ? 1 : 0) - anim.mv) * (1 - Math.exp(-8 * dt));
      // langkah angkuh saat pembukaan: lebih lambat & berwibawa
      anim.walk += dt * (intro ? 5.5 : 9) * anim.mv;
      anim.t = t; anim.dt = dt;
      fake.p.x = e.x; fake.p.z = e.z; fake.p.y = e.y;
      const cine = k?.cine ?? null;
      const CC = KING.eaCine, cKey = CC.portal + CC.key, cForm = cKey + CC.red + CC.form;
      const casting = !!k && !cine && (k.mode !== 0 || (!!k.enkidu && !k.enkidu.resolved));
      const seated = !!k && !!k.vimana && (k.riding || k.sk?.kind === 5) && k.vimana.on > 0.2;
      fake.gate = casting && !k?.enuma && !seated ? {} : null;
      if (cine) {
        // Sinematik: Ea belum ada saat kunci dikeluarkan; menyatu (berputar) selama merah-merah; utuh lalu diayunkan
        const ct = cine.t, red0 = cKey;
        fake.ea = ct < red0 ? null : ct < cForm ? { t: GIL_Q.rise + GIL_Q.spin * 0.5 } : { t: T2 + 0.05 };
      }
      else if (k?.enuma) {
        // Enuma Elish: Ea diangkat tinggi ke langit selama charge, lalu diayunkan saat dilepaskan
        const T1 = GIL_Q.rise, ch = Math.min(1, k.enuma.t / KING.enuma.charge);
        fake.ea = { t: k.enuma.t >= KING.enuma.charge ? T2 + 0.05 : ch < 0.12 ? (ch / 0.12) * T1 * 0.999 : T1 + (T2 - T1) * 0.98 * ((ch - 0.12) / 0.88) };
      }
      // Ea belum full power: Gelombang Aura & badai petir = Ea diangkat ke langit & berputar
      else if (k?.sk && k.sk.kind === 10) fake.ea = { t: GIL_Q.rise + GIL_Q.spin * 0.5 };
      else if (k?.sk && k.sk.kind === 11) fake.ea = { t: GIL_Q.rise + GIL_Q.spin * 0.5 };
      // Enuma Elish: Pemisah Langit & Bumi — Ea diangkat & berputar saat mengisi, lalu diarahkan menyapu arena
      else if (k?.sk && (k.sk.kind === 13 || k.sk.kind === 14)) fake.ea = { t: k.sk.kind === 14 ? GIL_Q.rise + GIL_Q.spin * 0.5 : T2 + 0.3 };
      else if (k?.sk && k.sk.kind === 12) fake.ea = { t: k.sk.t < KING.sunder.charge ? GIL_Q.rise + GIL_Q.spin * 0.5 : GIL_Q.rise * 0.95 };
      else if (k?.phase3 && !(k.exhaust > 0)) fake.ea = { t: T2 + 0.3 };
      else fake.ea = null;
      view.root.position.y = e.y;
      view.update(fake as unknown as Game, anim, () => {});
      // Pijakan portal emas: tampil saat terbang biasa; disembunyikan saat duduk di Vimana & saat charge Enuma Elish (diganti pusaran galaksi)
      const meroSk = k?.sk?.kind === 4 ? k.sk : null;
      // Fase 3: pijakan emas disembunyikan saat skill Ea & sinematik (cukup aura merah, tanpa emas di bawah kaki)
      const eaFx = !!k && (!!cine || (!!k.sk && k.sk.kind >= 10));
      if (platform) platform.visible = !seated && !intro && !meroSk && !eaFx && !(k?.enuma && k.enuma.t < KING.enuma.charge + 0.9);
      const MC = KING.merodach, m1 = MC.descend, m2 = m1 + MC.draw, m3 = m2 + MC.aim, m4 = m3 + MC.dash;
      meroGrp.visible = !!meroSk && meroSk.t > m1 + MC.draw * 0.55;
      if (meroGrp.visible) meroAuraMat.opacity = 0.24 + Math.sin(t * 9) * 0.08;
      if (k && k.exhaust > 0) {
        // Exhausted: berdiri tegak dengan dua kaki menapak (kuda-kuda lebar), membungkuk terengah-engah,
        // tangan kanan bertumpu ke depan seolah menancapkan Ea, tangan kiri di pinggang. Tidak ada kaki yang terangkat.
        const breath = Math.sin(t * 5);
        r.body.position.y = -0.03 + breath * 0.012;
        r.body.rotation.set(0, 0, 0);
        r.legL.rotation.set(0.06, 0, 0.13); r.legR.rotation.set(-0.06, 0, -0.13);
        r.torso.rotation.set(0.32 + breath * 0.025, 0.12, 0);
        r.head.rotation.set(0.22 - breath * 0.04, -0.1, 0);
        r.armR.rotation.set(-0.7, 0, -0.12);
        r.armL.rotation.set(0.15, 0, 0.75);
      } else if (seated && k?.vimana) {
        // Duduk angkuh di singgasana Vimana: duduk tegak bersandar, satu tangan memerintah harta Babylon saat menyerang
        const s = root.scale.x || 1;
        view.root.position.y = (k.vimana.y + KING.vimana.seatY * KING.vimana.size) / s;
        r.body.position.y = -0.92 * 1.18 + 0.02;
        r.body.rotation.set(0, 0, 0);
        // Kedua kaki sejajar & sama tinggi (tidak ada satu kaki yang terangkat), sedikit terbuka
        r.legL.rotation.set(-1.36, 0, 0.09); r.legR.rotation.set(-1.36, 0, -0.09);
        r.torso.rotation.set(-0.14, 0, 0);
        r.head.rotation.set(-0.1, Math.sin(t * 0.7) * 0.06, 0);
        r.armL.rotation.set(-0.45, 0, 0.32);
        if (k.mode !== 0 || k.sk) r.armR.rotation.set(-PI * 0.72, 0, -0.42);
        else r.armR.rotation.set(-0.45, 0, -0.32);
      } else if (intro) {
        const c = KING.intro;
        if (intro.t < c.sit + c.stand * 0.45) {
          // Duduk angkuh di singgasana emas: bersandar, kaki sejajar, dagu terangkat memandang rendah penantang
          r.body.position.y = -0.92 * 1.18 + 0.02;
          r.body.rotation.set(0, 0, 0);
          r.legL.rotation.set(-1.36, 0, 0.09); r.legR.rotation.set(-1.36, 0, -0.09);
          r.torso.rotation.set(-0.16, 0, 0);
          r.head.rotation.set(-0.14, Math.sin(t * 0.6) * 0.08, 0);
          r.armL.rotation.set(-0.5, 0, 0.3); r.armR.rotation.set(-0.5, 0, -0.3);
        } else {
          // Berjalan angkuh: tangan kiri di pinggang, tangan kanan berayun santai, dada membusung, dagu terangkat
          const sw = Math.sin(anim.walk) * 0.18 * anim.mv;
          r.torso.rotation.set(-0.08, Math.sin(anim.walk) * 0.04, 0);
          r.head.rotation.set(-0.16, 0, 0);
          r.armL.rotation.set(0.25, 0, 0.85);
          r.armR.rotation.set(sw + 0.05, 0, -0.16);
        }
      } else if (meroSk) {
        // Merodach: raih ke portal di samping → kuda-kuda → terjang menusuk → tebasan lanjutan
        const mt = meroSk.t;
        r.body.rotation.set(0, 0, 0);
        if (mt < m1) { r.armR.rotation.set(0.1, 0, -0.35); r.armL.rotation.set(0.15, 0, 0.5); }
        else if (mt < m2) {
          const u = Math.min(1, (mt - m1) / (MC.draw * 0.6));
          r.armR.rotation.set(-0.25 - u * 0.2, 0, -0.5 - u * 0.95);
          r.armL.rotation.set(0.15, 0, 0.7); r.head.rotation.set(0, -0.35, 0);
        } else if (mt < m3) {
          r.legL.rotation.set(-0.45, 0, 0.1); r.legR.rotation.set(0.4, 0, -0.1);
          r.body.position.y = -0.06;
          r.torso.rotation.set(0.12, -0.45, 0);
          r.armR.rotation.set(-0.35, 0.3, -1.0); r.armL.rotation.set(-0.6, 0, 0.5);
          r.head.rotation.set(0.05, 0.4, 0);
        } else if (mt < m4 + 0.15) {
          r.legL.rotation.set(-0.75, 0, 0.08); r.legR.rotation.set(0.6, 0, -0.08);
          r.body.position.y = -0.1;
          r.torso.rotation.set(0.38, 0.15, 0);
          r.armR.rotation.set(-1.55, 0, -0.08); r.armL.rotation.set(0.5, 0, 0.6);
          r.head.rotation.set(-0.1, 0, 0);
        } else {
          r.legL.rotation.set(-0.3, 0, 0.1); r.legR.rotation.set(0.25, 0, -0.1);
          r.torso.rotation.set(0.15, 0.45, 0);
          r.armR.rotation.set(-1.0, 0, 0.55); r.armL.rotation.set(0.2, 0, 0.7);
          r.head.rotation.set(-0.05, -0.2, 0);
        }
      } else if (k && k.mode >= 3 && k.mode <= 7) {
        // Skill tambahan: satu tangan terangkat memerintah harta Babylon, tangan lain di pinggang
        r.legL.rotation.set(0, 0, 0.08); r.legR.rotation.set(0, 0, -0.08);
        r.armR.rotation.set(-PI * 0.78, 0, -0.35);
        r.armL.rotation.set(0.15, 0, 0.7);
        r.head.rotation.set(-0.18, 0, 0);
      }
      // Pemisah Langit & Bumi: lengan kanan + Ea diarahkan LURUS ke ujung bilah angin di lantai,
      // sehingga arah tangan, Ea dan laser selalu sejajar sepanjang sapuan (tubuh menghadap arah sapuan).
      const sunSk = k?.sk?.kind === 12 && !k.enuma ? k.sk : null;
      if (sunSk && sunSk.t >= KING.sunder.charge) {
        const shoulderY = e.y * KING.modelScale + 2.3;
        const pitch = Math.atan2(shoulderY, KING.sunder.len);
        r.body.rotation.set(0, 0, 0);
        r.torso.rotation.set(0.08, 0, 0);
        r.armR.rotation.set(-PI / 2 + pitch - 0.08, 0, 0);
        r.armL.rotation.set(0.25, 0, 0.6);
        r.head.rotation.set(0.12, 0, 0);
        r.legL.rotation.set(-0.25, 0, 0.08); r.legR.rotation.set(0.2, 0, -0.08);
      }
      // Sinematik Fase 3: tangan kiri menyentuh portal → kunci Ea diputar → Ea diangkat → diayunkan menghempaskan aura
      if (cine) {
        const ct = cine.t;
        r.body.rotation.set(0, 0, 0);
        r.legL.rotation.set(-0.15, 0, 0.1); r.legR.rotation.set(0.12, 0, -0.1);
        if (ct < cKey) {
          // tangan kanan terulur ke portal di depan, memutar kunci
          const turn = ct > CC.portal ? Math.min(1, (ct - CC.portal) / CC.key) : 0;
          r.armR.rotation.set(-1.45, 0, -0.1 + turn * 0.25); r.armL.rotation.set(0.25, 0, 0.75);
          r.torso.rotation.set(0.05, -0.1, 0); r.head.rotation.set(-0.05, 0, 0);
        } else if (ct < cForm) {
          r.torso.rotation.set(-0.12, 0, 0); r.head.rotation.set(-0.3, 0, 0);
          r.armL.rotation.set(0.2, 0, 0.5);
        } else {
          r.torso.rotation.set(0.25, 0, 0); r.head.rotation.set(0.15, 0, 0);
          r.armR.rotation.set(-0.35, 0, -0.15); r.armL.rotation.set(0.35, 0, 0.45);
          r.legL.rotation.set(-0.5, 0, 0.1); r.legR.rotation.set(0.4, 0, -0.1);
        }
      }
      // Ea: Terjangan Raja — kuda-kuda rendah, Ea ditodongkan ke depan saat menerjang
      const rushSk = k?.sk?.kind === 13 && !cine ? k.sk : null;
      if (rushSk) {
        const RC = KING.eaRush, cyc = RC.aim + RC.dash + RC.gap, u = rushSk.t % cyc;
        r.body.rotation.set(0, 0, 0);
        if (u < RC.aim) {
          r.legL.rotation.set(-0.5, 0, 0.12); r.legR.rotation.set(0.45, 0, -0.12); r.body.position.y = -0.08;
          r.torso.rotation.set(0.2, -0.4, 0); r.armR.rotation.set(-0.9, 0.2, -0.9); r.armL.rotation.set(-0.4, 0, 0.6); r.head.rotation.set(0.05, 0.35, 0);
        } else if (u < RC.aim + RC.dash) {
          r.legL.rotation.set(-0.85, 0, 0.08); r.legR.rotation.set(0.7, 0, -0.08); r.body.position.y = -0.12;
          r.torso.rotation.set(0.42, 0, 0); r.armR.rotation.set(-1.6, 0, -0.05); r.armL.rotation.set(0.5, 0, 0.6); r.head.rotation.set(-0.15, 0, 0);
        } else {
          r.torso.rotation.set(0.15, 0.4, 0); r.armR.rotation.set(-0.8, 0, 0.5); r.armL.rotation.set(0.2, 0, 0.7);
        }
      }
      if (e.spawnT > 0 && !seated && !intro && !cine) { r.armL.rotation.set(0.1, 0, 0.5); r.armR.rotation.set(0.1, 0, -0.5); r.head.rotation.x = -0.2; }
      // Simpan posisi dunia: ujung Ea, kaki & dada (efek & kamera membaca nilai ini)
      root.updateWorldMatrix(true, true);
      view.root.getWorldPosition(kingAnchor.feet);
      r.torso.getWorldPosition(kingAnchor.chest);
      if (eaTip) eaTip.getWorldPosition(kingAnchor.tip); else kingAnchor.tip.copy(kingAnchor.chest).setY(kingAnchor.chest.y + 2);
      kingAnchor.ok = true;
    },
  };
}

export function buildWorldBosses(): BossRig[] {
  // Model HD baru untuk 4 World Boss; model lama tetap disimpan di file ini sebagai cadangan.
  void chimera; void colossus; void voidDragon; void archon;
  return [...buildWorldBossesHD(), kingOfHeroes()];
}