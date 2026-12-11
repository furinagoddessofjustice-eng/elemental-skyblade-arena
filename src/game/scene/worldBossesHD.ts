// World Boss HD: empat model baru yang dirombak total — siluet jelas, anatomi bersendi, pose skill yang terbaca.
//  25  Cerberus Glasial      — anjing neraka es berkepala tiga, tiap kepala punya rahang sendiri.
//  50  Golem Obsidian Neraka — raksasa batu bertanduk, rongga dada berisi inti magma, pedang obsidian.
//  75  Naga Void Bintang Mati — naga sejati: berjalan dengan sayap terlipat, terbang dengan sayap terbentang.
//  100 Raja Seraph Surgawi   — kesatria malaikat bersayap enam dengan pedang besar suci yang jelas bentuknya.
import * as THREE from "three";
import type { Enemy, Game } from "../engine";
import { PB, box, cone, crystal, cyl, gem, glowSprite, outline, sph, type V3 } from "./builders";
import { taper, lathe, plate, ring as hring } from "./heroKit";
import type { BossRig } from "./bosses";

const PI = Math.PI;
const TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
const grp = (parent: THREE.Object3D, x: number, y: number, z: number) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const ease = (v: number, target: number, k: number, dt: number) => v + (target - v) * (1 - Math.exp(-k * dt));
type Gait = { x: number; z: number; m: number; init: boolean };
const walkAmt = (e: Enemy, dt: number, g: Gait) => {
  if (!g.init) { g.x = e.x; g.z = e.z; g.init = true; }
  const sp = dt > 0 ? Math.hypot(e.x - g.x, e.z - g.z) / dt : 0;
  g.x = e.x; g.z = e.z;
  g.m = ease(g.m, e.y < 0.3 && sp > 0.5 ? Math.min(1.3, sp / 3) : 0, 8, dt);
  return g.m;
};
/** Status bersama tiap rig: wind-up halus, waktu sejak cast, transisi udara. */
function rigState() {
  const s = { w: 0, castT: 9, lastW: 0, air: 0, gait: { x: 0, z: 0, m: 0, init: false } as Gait };
  return {
    s,
    tick(e: Enemy, dt: number, airAt = 0.5) {
      s.w = ease(s.w, e.wind > 0 ? 1 : 0, 8, dt);
      if (e.wind > s.lastW + 0.25) s.castT = 0; else s.castT += dt;
      s.lastW = e.wind;
      s.air = ease(s.air, e.y > airAt ? 1 : 0, 8, dt);
      return walkAmt(e, dt, s.gait);
    },
  };
}
const isNuke = (e: Enemy) => e.attack === 7 && e.wind > 0;

// =====================================================================================================
//  25 — CERBERUS GLASIAL
// =====================================================================================================
function cerberus(): BossRig {
  const root = new THREE.Group();
  const body = grp(root, 0, 0, 0);
  const FUR = 0x22324a, FUR2 = 0x37506e, FROST = 0xe4f7ff, ICE = 0x86dcff, GLOW = 0x6fe3ff, DARK = 0x111a28;
  const b = new PB()
    .add(taper([[0, 1.62, 0.75], [0, 1.66, 0.1], [0, 1.55, -0.55], [0, 1.5, -1.0]], 0.66, 0.46, 20, 14), FUR)
    .add(sph(0.72, 20, 14), FUR, [0, 1.5, 0.62], Z, [1.05, 1.08, 1.0])
    .add(sph(0.55, 18, 12), FUR2, [0, 1.25, 0.75], Z, [0.95, 0.9, 0.85])          // dada bawah
    .add(sph(0.52, 18, 12), FUR, [0, 1.48, -0.9], Z, [1.05, 1.0, 1.1])            // pinggul
    .add(taper([[0, 1.15, 0.5], [0, 1.08, -0.2], [0, 1.18, -0.75]], 0.36, 0.3, 12, 10), FUR2); // perut
  // surai es di sekitar leher & duri kristal sepanjang punggung
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    b.aim(cone(0.13, 0.65, 6), i % 2 ? FROST : FUR2, [Math.cos(a) * 0.62, 1.75 + Math.sin(a) * 0.45, 0.85], [Math.cos(a) * 0.8, Math.sin(a) * 0.8 + 0.3, -0.5]);
  }
  for (let i = 0; i < 8; i++) b.aim(crystal(0.14, 0.55 + (i % 3) * 0.25, 6, 0.22), i % 2 ? ICE : FROST, [0, 2.2 - i * 0.04, 0.45 - i * 0.22], [0, 1, -0.35], 1, i % 2 ? "glow" : "ice");
  // inti es bercahaya di dada
  b.add(gem(0.26, 0.7, 0.5), GLOW, [0, 1.42, 1.3], [0.25, 0, 0], 1, "glow");
  b.build(body);
  // leher (statis, dari dada ke pangkal kepala)
  const headBase: V3[] = [[-1.05, 2.4, 1.35], [0, 2.9, 1.7], [1.05, 2.4, 1.35]];
  const nk = new PB();
  headBase.forEach((h, i) => {
    nk.add(taper([[h[0] * 0.35, 1.75, 0.95], [h[0] * 0.75, (1.75 + h[1]) / 2 + 0.1, (0.95 + h[2]) / 2 + 0.05], [h[0], h[1] - 0.1, h[2] - 0.1]], 0.36, 0.26, 12, 12), i === 1 ? FUR : FUR2);
    for (let k = 0; k < 4; k++) nk.aim(cone(0.1, 0.45, 5), FROST, [h[0] * (0.5 + k * 0.15), 2.05 + k * 0.17 + (i === 1 ? k * 0.08 : 0), 1.05 + k * 0.12], [h[0] * 0.4, 0.6, -1]);
  });
  nk.build(body);
  // tiga kepala serigala: tengkorak, moncong, telinga runcing, mata es, taring, rahang terpisah
  const heads = headBase.map((h, i) => {
    const head = grp(body, h[0], h[1], h[2]);
    head.rotation.y = (i - 1) * 0.35;
    const hp = new PB()
      .add(sph(0.36, 18, 14), FUR, [0, 0, 0], Z, [1.0, 0.88, 1.12])
      .add(taper([[0, -0.02, 0.2], [0, -0.07, 0.55], [0, -0.1, 0.8]], 0.24, 0.13, 10, 10), FUR2)
      .add(sph(0.075, 10, 8), DARK, [0, -0.06, 0.86])
      .add(box(0.5, 0.08, 0.2), FUR, [0, 0.16, 0.3], [-0.3, 0, 0])
      .add(sph(0.06, 10, 8), GLOW, [0.15, 0.08, 0.36], Z, [1.3, 0.8, 1], "glow").add(sph(0.06, 10, 8), GLOW, [-0.15, 0.08, 0.36], Z, [1.3, 0.8, 1], "glow");
    for (const s of [1, -1]) {
      hp.aim(cone(0.13, 0.5, 6), FUR, [s * 0.2, 0.26, -0.05], [s * 0.35, 1, -0.35])
        .aim(cone(0.07, 0.3, 5), FROST, [s * 0.2, 0.27, -0.02], [s * 0.35, 1, -0.35])
        .aim(cone(0.035, 0.22, 5), 0xffffff, [s * 0.1, -0.15, 0.72], [0, -1, 0.15])
        .aim(cone(0.025, 0.14, 5), 0xffffff, [s * 0.13, -0.14, 0.55], [0, -1, 0.1]);
    }
    for (let c = 0; c < 4; c++) hp.aim(crystal(0.07, 0.45 + (c % 2) * 0.2, 5, 0.2), c % 2 ? ICE : FROST, [(c - 1.5) * 0.12, 0.2, -0.25], [(c - 1.5) * 0.3, 0.7, -1], 1, c % 2 ? "glow" : "ice");
    hp.build(head);
    const jaw = grp(head, 0, -0.16, 0.12);
    const jp = new PB().add(taper([[0, 0, 0], [0, -0.03, 0.4], [0, -0.04, 0.62]], 0.17, 0.1, 10, 10), FUR2).add(box(0.18, 0.04, 0.5), 0xb04a5a, [0, 0.06, 0.3]);
    for (const s of [1, -1]) jp.aim(cone(0.03, 0.17, 5), 0xffffff, [s * 0.09, 0.07, 0.55], [0, 1, 0.1]);
    jp.build(jaw);
    head.add(at(glowSprite(GLOW, 0.9, 0.5), 0, 0.08, 0.4));
    return { head, jaw, i, base: h };
  });
  // kaki serigala digitigrade (pinggul → lutut → telapak bercakar)
  const legs = ([[1, true], [-1, true], [1, false], [-1, false]] as const).map(([s, front]) => {
    const hip = grp(body, s * 0.5, 1.4, front ? 0.68 : -0.85);
    const kneeY = front ? -0.72 : -0.55, kneeZ = front ? 0.05 : -0.22;
    const up = new PB();
    if (front) up.add(taper([[0, 0.15, 0], [0, -0.35, 0.04], [0, kneeY, kneeZ]], 0.27, 0.16, 10, 10), FUR);
    else up.add(taper([[0, 0.2, 0.15], [0, -0.2, 0.0], [0, kneeY, kneeZ]], 0.36, 0.17, 10, 10), FUR);
    up.add(gem(0.2, 0.45, 0.5), ICE, [s * 0.18, -0.15, 0.1], [0, 0, s * -0.4], 1, "ice").build(hip);
    const knee = grp(hip, 0, kneeY, kneeZ);
    const kp = new PB();
    if (front) kp.add(taper([[0, 0, 0], [0, -0.32, 0.03], [0, -0.58, 0.06]], 0.15, 0.1, 10, 8), FUR2);
    else kp.add(taper([[0, 0, 0], [0, -0.38, 0.24], [0, -0.78, 0.2]], 0.16, 0.1, 10, 8), FUR2);
    const py = front ? -0.64 : -0.83, pz = front ? 0.14 : 0.3;
    kp.add(sph(0.17, 12, 10), FUR, [0, py, pz], Z, [1.1, 0.55, 1.45]);
    for (let c = 0; c < 4; c++) kp.aim(cone(0.035, 0.2, 5), 0xf4fbff, [(c - 1.5) * 0.08, py - 0.02, pz + 0.22], [0, -0.4, 1]);
    kp.build(knee);
    return { hip, knee, s, front };
  });
  // ekor lebat bersisik kristal
  const tail = grp(body, 0, 1.62, -1.28);
  const tp = new PB().add(taper([[0, 0, 0], [0, 0.35, -0.55], [0, 0.3, -1.15], [0, 0.55, -1.6]], 0.17, 0.06, 16, 10), FUR);
  for (let i = 0; i < 6; i++) tp.aim(crystal(0.09, 0.45, 5, 0.25), i % 2 ? ICE : FROST, [0, 0.3 + (i % 2) * 0.1, -0.3 - i * 0.24], [0, 1, -0.6], 1, i % 2 ? "glow" : "ice");
  tp.build(tail);
  // badai es mengorbit (lebih cepat & besar di Fase 2)
  const aura = grp(root, 0, 2.2, 0);
  const ap = new PB();
  for (let i = 0; i < 12; i++) ap.aim(crystal(0.1, 0.6, 5, 0.3), i % 2 ? GLOW : FROST, [Math.cos((i * TAU) / 12) * 2.6, Math.sin(i * 1.7) * 0.4, Math.sin((i * TAU) / 12) * 2.6], [0, 1, 0], 1, "glow");
  ap.build(aura);
  root.add(at(glowSprite(GLOW, 4.2, 0.35), 0, 1.6, 1.0));
  outline(root, 500);
  const st = rigState();
  return {
    root, scale: 2.55,
    update(e, t, dt) {
      const m = st.tick(e, dt), { w, castT, air } = st.s, busy = w > 0.2, a = e.attack, ph = e.anim * 6;
      root.position.y = e.y;
      const crouch = busy && a === 2 && air < 0.2 ? Math.min(1, castT / 0.5) : 0;
      body.position.y = Math.sin(t * 2) * 0.05 - crouch * 0.35 + Math.abs(Math.sin(ph)) * 0.06 * m;
      body.rotation.x = e.staggerT > 0 ? 0.2 : air > 0.1 ? -0.25 * air : busy && (a === 4 || isNuke(e)) ? -0.28 * w : busy && a === 3 ? 0.12 : 0;
      body.scale.setScalar(e.phase === 2 ? 1.1 : 1);
      aura.rotation.y = t * (e.phase === 2 ? 1.5 : 0.5);
      aura.scale.setScalar(e.phase === 2 ? 1.25 : 1);
      tail.rotation.y = Math.sin(t * 2.4 + ph * 0.5) * (0.3 + m * 0.2);
      tail.rotation.x = -0.15 + air * 0.4;
      legs.forEach(({ hip, knee, s, front }) => {
        const sw = Math.sin(ph + (front ? 0 : PI) + (s > 0 ? 0 : PI));
        if (air > 0.1) { hip.rotation.x = (front ? -1.0 : 0.95) * air; knee.rotation.x = (front ? 0.5 : -0.4) * air; return; }
        hip.rotation.x = sw * 0.5 * m - crouch * (front ? -0.35 : 0.45);
        knee.rotation.x = (front ? Math.max(0, -sw) * 0.7 : -Math.max(0, sw) * 0.6) * m + crouch * (front ? -0.4 : 0.6);
      });
      heads.forEach(({ head, jaw, i }) => {
        // 0 napas bergantian · 1 menengadah memanggil icicle · 4/nuke melolong · lainnya menggeram
        const breath = busy && a === 0 && castT > 0.6 + i * 0.3 && castT < 1.8 + i * 0.3;
        const howl = busy && (a === 4 || a === 1 || isNuke(e));
        const rx = howl ? -0.75 : breath ? 0.15 : Math.sin(t * 2.1 + i * 1.3) * 0.08 - w * 0.15;
        head.rotation.x = ease(head.rotation.x, rx, 10, dt);
        head.rotation.y = ease(head.rotation.y, (i - 1) * 0.35 + Math.sin(t * 1.3 + i * 2) * 0.18 + (breath ? (i - 1) * 0.3 : 0), 6, dt);
        jaw.rotation.x = ease(jaw.rotation.x, breath || howl ? 0.75 : 0.12 + w * 0.35 + Math.max(0, Math.sin(t * 3 + i)) * 0.08, 14, dt);
      });
    },
  };
}

// =====================================================================================================
//  50 — GOLEM OBSIDIAN NERAKA
// =====================================================================================================
function golem(): BossRig {
  const root = new THREE.Group();
  const ROCK = 0x1d1a20, ROCK2 = 0x3a3440, ROCK3 = 0x55494f, LAVA = 0xff4a12, HOT = 0xffc04a;
  const ico = (r: number, d = 1) => new THREE.IcosahedronGeometry(r, d);
  const hipsG = grp(root, 0, 1.75, 0);
  const torso = grp(hipsG, 0, 0.1, 0);
  const tb = new PB()
    .add(ico(0.95), ROCK, [0, 1.15, -0.1], Z, [1.55, 1.15, 1.05])        // punggung/dada
    .add(ico(0.6), ROCK2, [0, 0.35, 0], Z, [1.25, 0.8, 0.9])              // perut
    .add(sph(0.42, 18, 14), LAVA, [0, 1.05, 0.42], Z, 1, "glow")           // inti magma di rongga dada
    .add(sph(0.22, 14, 10), HOT, [0, 1.05, 0.6], Z, 1, "glow");
  // tulang rusuk batu mengurung inti
  for (let r = 0; r < 4; r++) for (const s of [1, -1]) tb.add(hring(0.62 - r * 0.04, 0.08, 1.5, 24), r % 2 ? ROCK2 : ROCK3, [s * 0.05, 0.65 + r * 0.24, 0.32], [PI / 2, 0, s > 0 ? -0.15 : PI + 0.15]);
  // urat lava retak di sekujur tubuh
  for (let i = 0; i < 10; i++) { const a = -1.2 + i * 0.27; tb.add(box(0.05, 0.5 + (i % 3) * 0.2, 0.05), LAVA, [Math.sin(a) * 1.25, 1.0 + Math.cos(i) * 0.3, Math.cos(a) * 0.75 - 0.2], [0, a, 0.3 * Math.sin(i * 2)], 1, "glow"); }
  // pundak raksasa dengan duri obsidian
  for (const s of [1, -1]) {
    tb.add(ico(0.62), ROCK2, [s * 1.3, 1.6, 0], Z, [1.1, 0.9, 1.0]);
    for (let i = 0; i < 4; i++) tb.aim(crystal(0.17, 0.9 + i * 0.25, 6, 0.15), i === 2 ? LAVA : ROCK, [s * (1.15 + i * 0.12), 1.95, -0.2 + (i % 2) * 0.2], [s * (0.35 + i * 0.25), 1, -0.25], 1, i === 2 ? "glow" : "lit");
  }
  // duri punggung
  for (let i = 0; i < 6; i++) tb.aim(crystal(0.2, 1.1 + (i % 2) * 0.5, 6, 0.15), i % 3 === 1 ? LAVA : ROCK, [(i % 2 ? 0.35 : -0.35), 1.3 + i * 0.12, -0.95], [(i % 2 ? 0.3 : -0.3), 0.8, -1], 1, i % 3 === 1 ? "glow" : "lit");
  tb.build(torso);
  torso.add(at(glowSprite(LAVA, 3.2, 0.55), 0, 1.05, 0.6));
  // kepala tengkorak bertanduk iblis, rahang bergerak, mata celah membara
  const head = grp(torso, 0, 1.95, 0.45);
  const hp = new PB()
    .add(ico(0.42, 1), ROCK, [0, 0.05, 0], Z, [1.0, 0.9, 1.05])
    .add(box(0.62, 0.12, 0.22), ROCK2, [0, 0.18, 0.3], [-0.25, 0, 0])
    .add(box(0.16, 0.05, 0.05), LAVA, [0.15, 0.08, 0.4], [0, 0, -0.25], 1, "glow").add(box(0.16, 0.05, 0.05), LAVA, [-0.15, 0.08, 0.4], [0, 0, 0.25], 1, "glow")
    .add(sph(0.05, 8, 6), HOT, [0.15, 0.08, 0.42], Z, 1, "glow").add(sph(0.05, 8, 6), HOT, [-0.15, 0.08, 0.42], Z, 1, "glow");
  for (const s of [1, -1]) {
    hp.add(taper([[s * 0.28, 0.22, 0], [s * 0.6, 0.5, -0.1], [s * 0.75, 0.95, -0.35], [s * 0.6, 1.3, -0.6]], 0.13, 0.025, 16, 8), ROCK3);
    for (let tt = 0; tt < 3; tt++) hp.aim(cone(0.04, 0.2, 5), 0xd8cfc0, [s * (0.07 + tt * 0.08), -0.12, 0.36], [0, -1, 0.15]);
  }
  hp.build(head);
  const jaw = grp(head, 0, -0.18, 0.05);
  const jp = new PB().add(box(0.5, 0.14, 0.42), ROCK2, [0, -0.05, 0.18]).add(box(0.36, 0.04, 0.3), LAVA, [0, 0.03, 0.2], Z, 1, "glow");
  for (let tt = 0; tt < 4; tt++) jp.aim(cone(0.035, 0.16, 5), 0xd8cfc0, [(tt - 1.5) * 0.1, 0.04, 0.36], [0, 1, 0.1]);
  jp.build(jaw);
  // lengan: bahu → siku → kepalan bercakar; tangan kiri menggenggam pedang obsidian membara
  const arms = [1, -1].map((s) => {
    const sh = grp(torso, s * 1.42, 1.5, 0);
    new PB().add(taper([[0, 0, 0], [s * 0.08, -0.55, 0], [s * 0.1, -1.05, 0.05]], 0.4, 0.3, 10, 10), ROCK)
      .add(box(0.05, 0.6, 0.05), LAVA, [s * 0.25, -0.5, 0.2], [0, 0, s * 0.1], 1, "glow").build(sh);
    const el = grp(sh, s * 0.1, -1.08, 0.05);
    const ep = new PB().add(taper([[0, 0, 0], [0, -0.5, 0.05], [0, -0.95, 0.1]], 0.33, 0.48, 10, 10), ROCK2)
      .add(ico(0.42), ROCK, [0, -1.18, 0.12], Z, [1.1, 0.95, 1.0])
      .add(box(0.05, 0.7, 0.05), LAVA, [s * 0.3, -0.5, 0.18], Z, 1, "glow");
    for (let f = 0; f < 4; f++) ep.aim(cone(0.07, 0.38, 6), ROCK3, [(f - 1.5) * 0.17, -1.4, 0.35], [0, -0.6, 1]);
    for (let i = 0; i < 3; i++) ep.aim(crystal(0.1, 0.5, 5, 0.15), ROCK, [s * 0.3, -0.3 - i * 0.25, -0.15], [s, 0.2, -0.5]);
    ep.build(el);
    return { sh, el, s };
  });
  const blade = grp(arms[1]!.el, 0, -1.25, 0.2);
  new PB()
    .add(cyl(0.09, 0.11, 1.2, 8), ROCK3, [0, 0, 0.2], [PI / 2, 0, 0])
    .add(plate([[-0.38, 0], [0.38, 0], [0.55, 2.4], [0.2, 4.2], [-0.35, 3.0]], 0.2, 0.04), ROCK, [0, 0, 0.8], [PI / 2, 0, 0])
    .add(plate([[0.3, 0.1], [0.42, 0.1], [0.6, 2.4], [0.24, 4.25], [0.12, 4.0], [0.46, 2.4]], 0.24, 0.0), LAVA, [0, 0, 0.8], [PI / 2, 0, 0], 1, "glow")
    .add(plate([[-0.06, 0.4], [0.06, 0.4], [0.1, 2.6], [0, 3.2], [-0.08, 2.6]], 0.24, 0.0), HOT, [0, 0, 0.8], [PI / 2, 0, 0], 1, "glow")
    .add(box(1.1, 0.25, 0.25), ROCK2, [0, 0, 0.75])
    .build(blade);
  // kaki tebal: pinggul → lutut → telapak basalt
  const legs = [1, -1].map((s) => {
    const hip = grp(hipsG, s * 0.62, -0.05, 0);
    new PB().add(taper([[0, 0, 0], [s * 0.05, -0.45, 0.05], [0, -0.82, 0.05]], 0.45, 0.33, 10, 10), ROCK)
      .add(box(0.05, 0.55, 0.05), LAVA, [s * 0.3, -0.4, 0.2], Z, 1, "glow").add(ico(0.4), ROCK2, [s * 0.15, -0.1, 0.15]).build(hip);
    const knee = grp(hip, 0, -0.85, 0.05);
    new PB().add(ico(0.32), ROCK2, [0, 0, 0.12]).add(taper([[0, 0, 0], [0, -0.45, -0.02], [0, -0.72, 0]], 0.32, 0.38, 10, 10), ROCK)
      .add(box(0.75, 0.28, 1.0), ROCK2, [0, -0.78, 0.18])
      .add(cone(0.08, 0.3, 5), ROCK3, [0.22, -0.8, 0.72], [PI / 2, 0, 0]).add(cone(0.08, 0.3, 5), ROCK3, [-0.22, -0.8, 0.72], [PI / 2, 0, 0])
      .build(knee);
    return { hip, knee, s };
  });
  const embers = grp(root, 0, 2.6, 0);
  const em = new PB();
  for (let i = 0; i < 16; i++) em.add(gem(0.1, 0.3, 0.6), i % 2 ? HOT : LAVA, [Math.cos((i * TAU) / 16) * (2.6 + (i % 3) * 0.3), Math.sin(i * 1.9) * 1.1, Math.sin((i * TAU) / 16) * (2.6 + (i % 3) * 0.3)], [i, i * 2, 0], 1, "glow");
  em.build(embers);
  outline(root, 400);
  const st = rigState();
  return {
    root, scale: 2.45,
    update(e, t, dt) {
      const m = st.tick(e, dt), { w, castT, air } = st.s, busy = w > 0.2, a = e.attack, ph = e.anim * 4.2;
      root.position.y = e.y + (e.staggerT > 0 ? -0.4 : 0);
      hipsG.position.y = 1.75 + Math.abs(Math.sin(ph)) * 0.12 * m - (busy && a === 4 ? 0.25 : 0);
      torso.rotation.x = ease(torso.rotation.x, 0.28 + (busy && a === 0 ? (castT < 1.0 ? -0.25 : 0.45) : 0) + (busy && (a === 1 || isNuke(e)) ? -0.4 : 0) + Math.sin(t * 1.4) * 0.03, 8, dt);
      torso.rotation.z = Math.sin(ph) * 0.06 * m;
      torso.rotation.y = busy && a === 2 ? Math.sin(castT * 3) * 0.6 : 0;
      embers.rotation.y = t * (e.phase === 2 ? 1.4 : 0.45);
      embers.scale.setScalar(e.phase === 2 ? 1.2 : 1);
      head.rotation.x = ease(head.rotation.x, busy && (a === 1 || isNuke(e)) ? -0.5 : -0.2 + Math.sin(t * 0.9) * 0.05, 8, dt);
      head.rotation.y = Math.sin(t * 0.7) * 0.15;
      jaw.rotation.x = ease(jaw.rotation.x, busy ? 0.55 : 0.1 + Math.sin(t * 2) * 0.05, 10, dt);
      legs.forEach(({ hip, knee, s }) => {
        const sw = Math.sin(ph + (s > 0 ? 0 : PI));
        hip.rotation.x = air > 0.1 ? -0.8 * air : sw * 0.5 * m - 0.28 + (busy && a === 4 && s > 0 ? -0.55 : 0);
        knee.rotation.x = air > 0.1 ? 1.1 * air : Math.max(0, -sw) * 0.7 * m + 0.28;
      });
      const [R, L] = arms as [typeof arms[0], typeof arms[0]];
      const sw = Math.sin(ph) * 0.35 * m;
      let lx = -sw - 0.2, lz = -0.15, rx = sw - 0.2, rz = 0.15, le = -0.4, re = -0.4, ly = 0;
      if (busy && a === 0) { const k = castT < 1.0 ? Math.min(1, castT / 0.9) : Math.max(0, 1 - (castT - 1.0) / 0.25); lx = -2.9 * k + 0.2; le = -0.6 * k; rx = -0.6 * k; }
      else if (busy && (a === 1 || isNuke(e))) { lx = -2.8; rx = -2.8; lz = -0.45; rz = 0.45; le = -0.2; re = -0.2; }
      else if (busy && a === 2) { lx = -1.5; ly = Math.sin(castT * 3) * 0.9; lz = -0.9; rx = -1.2; rz = 0.6; }
      else if (air > 0.1 || (busy && a === 3)) { const k = Math.max(air, 0.6); lx = -2.6 * k; rx = -2.6 * k; lz = -0.5; rz = 0.5; }
      else if (busy && a === 4) { lx = -0.5 + Math.sin(t * 9) * 0.5; rx = -0.5 - Math.sin(t * 9) * 0.5; re = -1.0; le = -1.0; }
      L.sh.rotation.set(ease(L.sh.rotation.x, lx, 10, dt), ly, lz); R.sh.rotation.set(ease(R.sh.rotation.x, rx, 10, dt), 0, rz);
      L.el.rotation.x = ease(L.el.rotation.x, le, 10, dt); R.el.rotation.x = ease(R.el.rotation.x, re, 10, dt);
    },
  };
}

// =====================================================================================================
//  75 — NAGA VOID BINTANG MATI
// =====================================================================================================
function voidDragon(): BossRig {
  const root = new THREE.Group();
  const body = grp(root, 0, 0, 0);
  const SC = 0x1a1230, SC2 = 0x2d1f4f, BELLY = 0x5a4a7a, HORN = 0xd9cbe8, VG = 0xb46cff, STAR = 0xf2e0ff, MEM = 0x3a1f5e;
  const bp = new PB()
    .add(taper([[0, 2.0, 1.35], [0, 2.15, 0.4], [0, 2.0, -0.6], [0, 1.85, -1.3]], 0.78, 0.5, 20, 14), SC)
    .add(sph(0.78, 20, 14), SC, [0, 1.95, 1.05], Z, [1.0, 1.0, 1.1])
    .add(taper([[0, 1.45, 1.2], [0, 1.4, 0.2], [0, 1.5, -0.9]], 0.5, 0.36, 14, 10), BELLY);
  for (let i = 0; i < 9; i++) bp.add(box(0.75 - Math.abs(i - 4) * 0.04, 0.06, 0.24), BELLY, [0, 1.12 + Math.abs(i - 3) * 0.02, 1.15 - i * 0.26], [0.1, 0, 0]);
  for (let i = 0; i < 9; i++) bp.aim(crystal(0.16, 0.5 + (i % 2) * 0.35, 6, 0.2), i % 2 ? VG : SC2, [0, 2.75 - i * 0.04, 1.2 - i * 0.3], [0, 1, -0.5], 1, i % 2 ? "glow" : "lit");
  for (let i = 0; i < 18; i++) { const a = i * 2.4; bp.add(sph(0.05, 6, 4), STAR, [Math.cos(a) * 0.72, 1.9 + Math.sin(a * 1.3) * 0.5, 0.9 - (i / 18) * 2], Z, 1, "glow"); }
  bp.build(body);
  // leher bersegmen (4 ruas) agar melengkung alami
  const neckSegs: THREE.Group[] = [];
  let parent: THREE.Object3D = body;
  let pos: V3 = [0, 2.25, 1.6];
  for (let i = 0; i < 3; i++) {
    const seg = grp(parent, pos[0], pos[1], pos[2]);
    new PB().add(taper([[0, 0, 0], [0, 0.15, 0.3], [0, 0.28, 0.55]], 0.46 - i * 0.06, 0.4 - i * 0.06, 8, 10), i % 2 ? SC : SC2)
      .aim(crystal(0.09, 0.4, 5, 0.25), VG, [0, 0.38 - i * 0.02, 0.2], [0, 1, -0.6], 1, "glow").build(seg);
    neckSegs.push(seg);
    parent = seg; pos = [0, 0.28, 0.55];
  }
  const head = grp(parent, 0, 0.3, 0.6);
  head.scale.setScalar(1.35);
  const hp = new PB()
    .add(taper([[0, 0.05, -0.2], [0, 0.05, 0.35], [0, -0.02, 0.85], [0, -0.06, 1.15]], 0.34, 0.14, 14, 12), SC)
    .add(box(0.5, 0.1, 0.5), SC2, [0, 0.24, 0.2], [-0.15, 0, 0])
    .add(sph(0.07, 10, 8), VG, [0.2, 0.17, 0.42], Z, [1.6, 0.7, 1], "glow").add(sph(0.07, 10, 8), VG, [-0.2, 0.17, 0.42], Z, [1.6, 0.7, 1], "glow");
  for (const s of [1, -1]) {
    hp.add(taper([[s * 0.2, 0.25, 0.05], [s * 0.35, 0.45, -0.45], [s * 0.38, 0.55, -1.05], [s * 0.3, 0.75, -1.4]], 0.09, 0.02, 14, 8), HORN)
      .add(taper([[s * 0.28, 0.08, 0.0], [s * 0.55, 0.12, -0.35], [s * 0.7, 0.2, -0.65]], 0.06, 0.015, 10, 6), HORN)
      .aim(cone(0.035, 0.22, 5), 0xffffff, [s * 0.12, -0.12, 1.0], [0, -1, 0.1]).aim(cone(0.03, 0.18, 5), 0xffffff, [s * 0.16, -0.12, 0.75], [0, -1, 0.1]);
    for (let k = 0; k < 3; k++) hp.aim(cone(0.05, 0.25, 5), SC2, [s * 0.3, -0.05, 0.4 - k * 0.22], [s, -0.2, -0.3]);
  }
  hp.build(head);
  head.add(at(glowSprite(VG, 1.4, 0.55), 0, 0.15, 0.45));
  const jaw = grp(head, 0, -0.1, 0.0);
  const jp = new PB().add(taper([[0, 0, -0.1], [0, -0.08, 0.5], [0, -0.1, 1.0]], 0.22, 0.1, 12, 10), SC2).add(box(0.24, 0.05, 0.8), 0x7a2a6a, [0, 0, 0.45]);
  for (const s of [1, -1]) for (let k = 0; k < 3; k++) jp.aim(cone(0.025, 0.14, 5), 0xffffff, [s * 0.1, 0.02, 0.4 + k * 0.2], [0, 1, 0.1]);
  jp.build(jaw);
  // sayap kelelawar: tulang lengan + jari + membran, dibuat terpisah per sisi (tidak di-mirror scale)
  const wings = [1, -1].map((s) => {
    const sh = grp(body, s * 0.55, 2.55, 0.7);
    const wing = grp(sh, 0, 0, 0);
    const P = (x: number, z: number): [number, number] => [s * x, z];
    const mem: [number, number][] = [P(0, 0.35), P(1.3, 0.6), P(2.8, 0.35), P(4.4, -0.05), P(3.5, -0.95), P(2.9, -0.7), P(2.4, -1.75), P(1.8, -1.15), P(1.1, -2.1), P(0.6, -1.4), P(0, -1.5)];
    if (s < 0) mem.reverse();
    const wp = new PB().add(plate(mem, 0.04, 0.01).rotateX(PI / 2), MEM)
      .add(taper([[0, 0.05, 0], [s * 1.3, 0.1, 0.55], [s * 2.8, 0.08, 0.35], [s * 4.4, 0.05, -0.05]], 0.13, 0.04, 14, 8), SC)
      .add(taper([[s * 2.8, 0.08, 0.35], [s * 3.5, 0.06, -0.95]], 0.05, 0.02, 6, 6), SC)
      .add(taper([[s * 2.8, 0.08, 0.35], [s * 2.4, 0.06, -1.75]], 0.05, 0.02, 6, 6), SC)
      .add(taper([[s * 1.3, 0.1, 0.55], [s * 1.1, 0.06, -2.1]], 0.05, 0.02, 6, 6), SC)
      .aim(cone(0.07, 0.35, 5), HORN, [s * 2.8, 0.1, 0.4], [s * 0.3, 0, 1]);
    for (let i = 0; i < 6; i++) wp.add(sph(0.045, 6, 4), STAR, [s * (0.6 + i * 0.55), 0.06, -0.4 - (i % 3) * 0.35], Z, 1, "glow");
    wp.build(wing);
    return { sh, wing, s };
  });
  // kaki naga bercakar
  const legs = ([[1, true], [-1, true], [1, false], [-1, false]] as const).map(([s, front]) => {
    const hip = grp(body, s * 0.62, 1.75, front ? 0.95 : -0.95);
    new PB().add(taper(front ? [[0, 0.15, 0], [s * 0.05, -0.35, 0.1], [0, -0.75, 0.05]] : [[0, 0.25, 0.1], [s * 0.05, -0.25, -0.05], [0, -0.7, -0.25]], front ? 0.3 : 0.42, 0.18, 10, 10), SC).build(hip);
    const knee = grp(hip, 0, front ? -0.75 : -0.7, front ? 0.05 : -0.25);
    const kp = new PB().add(taper(front ? [[0, 0, 0], [0, -0.45, 0.08], [0, -0.85, 0.1]] : [[0, 0, 0], [0, -0.45, 0.3], [0, -0.9, 0.25]], 0.18, 0.12, 10, 8), SC2);
    const py = front ? -0.92 : -0.98, pz = front ? 0.2 : 0.35;
    kp.add(sph(0.2, 12, 10), SC, [0, py, pz], Z, [1.1, 0.5, 1.4]);
    for (let c = 0; c < 3; c++) kp.aim(cone(0.05, 0.3, 5), HORN, [(c - 1) * 0.12, py - 0.02, pz + 0.25], [(c - 1) * 0.2, -0.5, 1]);
    kp.build(knee);
    return { hip, knee, s, front };
  });
  // ekor bersegmen dengan bilah bintang di ujung
  const tailSegs: THREE.Group[] = [];
  parent = body; pos = [0, 1.9, -1.45];
  for (let i = 0; i < 4; i++) {
    const seg = grp(parent, pos[0], pos[1], pos[2]);
    const tp = new PB().add(taper([[0, 0, 0], [0, -0.05, -0.55], [0, -0.1, -1.0]], 0.42 - i * 0.09, 0.34 - i * 0.09, 8, 10), i % 2 ? SC : SC2)
      .aim(crystal(0.08, 0.38, 5, 0.25), VG, [0, 0.32 - i * 0.07, -0.4], [0, 1, -0.6], 1, "glow");
    if (i === 3) tp.add(plate([[0, 0], [0.45, -0.3], [0, -1.1], [-0.45, -0.3]], 0.06, 0.01).rotateX(PI / 2), VG, [0, -0.1, -1.0], Z, 1, "glow");
    tp.build(seg);
    tailSegs.push(seg);
    parent = seg; pos = [0, -0.1, -1.0];
  }
  const nebula = grp(root, 0, 2.4, 0);
  const nb = new PB();
  for (let i = 0; i < 14; i++) nb.add(sph(0.09, 6, 4), i % 2 ? STAR : VG, [Math.cos((i * TAU) / 14) * 3.2, Math.sin(i * 2.3) * 0.6, Math.sin((i * TAU) / 14) * 3.2], Z, 1, "glow");
  nb.build(nebula);
  outline(root, 400);
  const st = rigState();
  let flapPh = 0;
  return {
    root, scale: 2.3,
    update(e, t, dt) {
      const m = st.tick(e, dt, 0.5), { w, castT, air } = st.s, busy = w > 0.2, a = e.attack, ph = e.anim * 5;
      root.position.y = e.y;
      // TERBANG: sayap terbentang & mengepak, kaki ditekuk, badan mendatar. BERJALAN: sayap terlipat rapat, kaki melangkah.
      const fly = air;
      flapPh += dt * (6.5 + fly * 2);
      body.position.y = (1 - fly) * (Math.abs(Math.sin(ph)) * 0.06 * m + Math.sin(t * 1.6) * 0.04) + fly * Math.sin(flapPh) * 0.25;
      const dive = e.mv && e.mv.t > e.mv.dur * 0.5 ? 1 : 0;
      body.rotation.x = e.staggerT > 0 ? 0.2 : fly > 0.1 ? (dive ? 0.45 : -0.15) * fly : busy && a === 0 ? -0.1 : 0;
      body.scale.setScalar(e.phase === 2 ? 1.1 : 1);
      nebula.rotation.y = t * (e.phase === 2 ? 1.2 : 0.4);
      nebula.visible = e.phase === 2 || busy;
      const breath = busy && a === 0;
      const neckLift = breath ? 0.1 : busy && (a === 1 || a === 2 || isNuke(e)) ? -0.32 : -0.08;
      neckSegs.forEach((s, i) => {
        s.rotation.x = ease(s.rotation.x, neckLift + (i === 0 ? -0.05 : 0.12) + Math.sin(t * 1.5 - i * 0.6) * 0.04 + fly * (i === 0 ? 0.35 : -0.05), 8, dt);
        s.rotation.y = ease(s.rotation.y, breath ? Math.sin(castT * 1.6 - 1.2) * 0.25 : Math.sin(t * 0.9 - i * 0.5) * 0.06, 8, dt);
      });
      head.rotation.x = ease(head.rotation.x, breath ? 0.35 : busy && (a === 1 || isNuke(e)) ? -0.25 : 0.15, 8, dt);
      jaw.rotation.x = ease(jaw.rotation.x, breath || (busy && (a === 1 || a === 4 || isNuke(e))) ? 0.7 : 0.08 + w * 0.25, 12, dt);
      tailSegs.forEach((s, i) => {
        s.rotation.y = Math.sin(t * 1.4 + ph * 0.4 - i * 0.7) * (0.12 + 0.08 * m);
        s.rotation.x = ease(s.rotation.x, fly > 0.1 ? 0.05 : i === 0 ? 0.18 : -0.03, 6, dt);
      });
      legs.forEach(({ hip, knee, s, front }) => {
        const sw = Math.sin(ph + (front ? 0 : PI) + (s > 0 ? 0 : PI));
        const gx = sw * 0.5 * m, gk = (front ? Math.max(0, -sw) * 0.6 : -Math.max(0, sw) * 0.55) * m;
        hip.rotation.x = ease(hip.rotation.x, fly > 0.5 ? (front ? -0.9 : 1.1) : gx, 10, dt);
        knee.rotation.x = ease(knee.rotation.x, fly > 0.5 ? (front ? 1.3 : -1.0) : gk, 10, dt);
      });
      wings.forEach(({ sh, wing, s }) => {
        // terlipat: diputar ke belakang & dirapatkan di punggung; terbang: terbentang horizontal, mengepak
        const menace = busy && !fly && (a === 1 || a === 4 || isNuke(e)) ? 1 : 0;
        const fold = 1 - Math.max(fly, menace * 0.7);
        const flap = fly * Math.sin(flapPh) * 0.75;
        sh.rotation.y = ease(sh.rotation.y, s * (1.25 * fold + 0.1), 8, dt);
        sh.rotation.z = ease(sh.rotation.z, s * (0.95 * fold + 0.25 * (1 - fold)) + s * flap + s * menace * 0.45, 10, dt);
        sh.rotation.x = ease(sh.rotation.x, -0.25 * fold, 8, dt);
        wing.scale.set(1 - fold * 0.42, 1, 1 - fold * 0.25);
      });
    },
  };
}

// =====================================================================================================
//  100 — RAJA SERAPH SURGAWI
// =====================================================================================================
function seraph(): BossRig {
  const root = new THREE.Group();
  const GOLD = 0xe7b84a, GOLD2 = 0xb4852c, WHITE = 0xf4efe6, SILV = 0xc9cfdb, NAVY = 0x1d2547, HOLY = 0xfff0b0, BLUE = 0x6fd8ff;
  const body = grp(root, 0, 0, 0);
  // jubah panjang mengembang (melayang, kaki tersembunyi) + tabard berlambang matahari
  new PB()
    .add(lathe([[0.02, 0.05], [1.15, 0.12], [1.0, 0.6], [0.78, 1.3], [0.55, 1.95], [0.42, 2.1], [0.02, 2.12]], 30), WHITE)
    .add(hring(1.13, 0.05, TAU, 60), GOLD, [0, 0.14, 0], [PI / 2, 0, 0])
    .add(hring(0.82, 0.035, TAU, 48), GOLD, [0, 1.22, 0], [PI / 2, 0, 0])
    .add(plate([[-0.32, 0], [0.32, 0], [0.42, -1.75], [0, -1.95], [-0.42, -1.75]], 0.04, 0.01), NAVY, [0, 2.05, 0.6], [0.32, 0, 0])
    .add(hring(0.17, 0.03, TAU, 32), GOLD, [0, 1.35, 0.85], [0.32, 0, 0])
    .add(sph(0.1, 12, 8), HOLY, [0, 1.35, 0.86], Z, 1, "glow")
    .build(body);
  const torso = grp(body, 0, 2.1, 0);
  const tb = new PB()
    .add(lathe([[0.42, 0], [0.52, 0.3], [0.62, 0.75], [0.6, 1.05], [0.35, 1.22], [0.02, 1.25]], 26), SILV)
    .add(plate([[-0.48, 0.2], [0.48, 0.2], [0.55, 1.0], [0.25, 1.15], [0, 0.95], [-0.25, 1.15], [-0.55, 1.0]], 0.12, 0.02), GOLD, [0, 0, 0.48], [-0.08, 0, 0])
    .add(gem(0.14, 0.4, 0.5), BLUE, [0, 0.72, 0.62], Z, 1, "glow")
    .add(hring(0.5, 0.05, TAU, 40), GOLD2, [0, 0.12, 0], [PI / 2, 0, 0]);
  for (const s of [1, -1]) {
    // pauldron berlapis bersayap
    for (let l = 0; l < 3; l++) tb.add(new THREE.SphereGeometry(0.36 - l * 0.04, 16, 10, 0, TAU, 0, PI / 2), l % 2 ? WHITE : GOLD, [s * (0.66 + l * 0.05), 1.05 - l * 0.13, 0], [0, 0, s * (-0.5 - l * 0.15)], [1.15, 0.85, 1.05]);
    tb.add(plate([[0, 0], [0.5, 0.25], [0.85, 0.7], [0.4, 0.45], [0.1, 0.35]], 0.05, 0.01), GOLD, [s * 0.75, 1.1, -0.05], [0, s > 0 ? 0 : PI, 0.2]);
  }
  tb.build(torso);
  // jubah belakang (cape)
  new PB().add(plate([[-0.6, 0], [0.6, 0], [0.95, -2.6], [0, -2.8], [-0.95, -2.6]], 0.05, 0.01), NAVY, [0, 1.15, -0.5], [-0.12, 0, 0]).build(torso);
  // kepala: helm putih-emas, visor bercahaya, mahkota duri, halo berputar
  const head = grp(torso, 0, 1.35, 0.02);
  new PB()
    .add(lathe([[0.02, -0.25], [0.24, -0.2], [0.3, 0.05], [0.28, 0.28], [0.15, 0.42], [0.02, 0.45]], 22), WHITE)
    .add(box(0.36, 0.05, 0.08), HOLY, [0, 0.06, 0.27], Z, 1, "glow")
    .add(box(0.06, 0.25, 0.06), GOLD, [0, -0.08, 0.28])
    .add(plate([[0, 0], [0.12, 0.08], [0.45, 0.5], [0.12, 0.2]], 0.03, 0.01), GOLD, [0.25, 0.18, -0.05], [0, -0.3, 0])
    .add(plate([[0, 0], [-0.12, 0.08], [-0.45, 0.5], [-0.12, 0.2]], 0.03, 0.01), GOLD, [-0.25, 0.18, -0.05], [0, 0.3, 0])
    .build(head);
  const crown = new PB();
  for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; crown.aim(cone(0.04, 0.28 + (i === 3 ? 0.18 : 0), 5), GOLD, [Math.sin(a) * 0.27, 0.32, Math.cos(a) * 0.27], [Math.sin(a) * 0.3, 1, Math.cos(a) * 0.3]); }
  crown.build(head);
  const halo = grp(torso, 0, 1.55, -0.45);
  new PB().add(hring(0.62, 0.035, TAU, 64), HOLY, Z, Z, 1, "glow").add(hring(0.48, 0.02, TAU, 48), GOLD, Z, Z, 1, "glow").build(halo);
  for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; new PB().aim(cone(0.03, 0.22, 4), HOLY, [Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0], [Math.cos(a), Math.sin(a), 0], 1, "glow").build(halo); }
  halo.add(glowSprite(HOLY, 2.2, 0.45));
  // lengan zirah: bahu → siku → sarung tangan
  const arm = (s: number) => {
    const sh = grp(torso, s * 0.72, 0.9, 0);
    new PB().add(taper([[0, 0, 0], [0, -0.32, 0], [0, -0.62, 0.02]], 0.15, 0.13, 8, 10), SILV).add(hring(0.15, 0.03, TAU, 24), GOLD, [0, -0.5, 0.01], [PI / 2, 0, 0]).build(sh);
    const el = grp(sh, 0, -0.64, 0.02);
    new PB().add(taper([[0, 0, 0], [0, -0.3, 0], [0, -0.55, 0]], 0.13, 0.15, 8, 10), WHITE).add(lathe([[0.15, 0], [0.2, 0.12], [0.16, 0.3]], 16), GOLD, [0, -0.5, 0])
      .add(sph(0.12, 12, 10), SILV, [0, -0.66, 0.02]).build(el);
    return { sh, el };
  };
  const R = arm(1), L = arm(-1);
  // PEDANG BESAR SUCI di tangan kanan — bilah lebar putih ber-alur emas, pelindung bersayap, permata, gagang panjang
  const sword = grp(R.el, 0, -0.7, 0.05);
  new PB()
    .add(cyl(0.05, 0.06, 0.75, 10), GOLD2, [0, 0.1, 0])
    .add(sph(0.08, 10, 8), GOLD, [0, 0.5, 0])
    .add(plate([[-1.0, 0.0], [-0.25, -0.1], [0.25, -0.1], [1.0, 0.0], [1.15, 0.3], [0.55, 0.15], [0, 0.25], [-0.55, 0.15], [-1.15, 0.3]], 0.14, 0.02), GOLD, [0, -0.2, 0])
    .add(new THREE.OctahedronGeometry(0.12), BLUE, [0, -0.2, 0.09], Z, 1, "glow")
    .add(plate([[-0.22, 0], [0.22, 0], [0.2, -3.6], [0, -4.3], [-0.2, -3.6]], 0.07, 0.015), WHITE, [0, -0.32, 0])
    .add(plate([[-0.04, -0.1], [0.04, -0.1], [0.035, -3.3], [0, -3.7], [-0.035, -3.3]], 0.1, 0.0), HOLY, [0, -0.32, 0], Z, 1, "glow")
    .build(sword);
  const swordGlow = glowSprite(HOLY, 2.6, 0.0); swordGlow.position.y = -2.4; sword.add(swordGlow);
  // bola cahaya di tangan kiri
  const orb = at(glowSprite(HOLY, 0.9, 0.8), 0, -0.85, 0.15); L.el.add(orb);
  // enam sayap seraph: tiga pasang kipas bulu putih berujung emas
  const featherGeo = plate([[0, 0], [0.16, 0.2], [0.13, 1.1], [0, 1.4], [-0.13, 1.1], [-0.16, 0.2]], 0.04, 0.008);
  const wings = [0, 1, 2].flatMap((pair) => [1, -1].map((s) => {
    const w = grp(torso, s * 0.22, 0.95 - pair * 0.3, -0.42);
    const wp = new PB();
    const n = 8 - pair;
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1), a = s * (0.25 + k * 1.15), len = (1.6 - pair * 0.3) * (1 - k * 0.35);
      const dir: V3 = [Math.sin(a), Math.cos(a) * (pair === 0 ? 1 : pair === 1 ? 0.3 : -0.55), -0.15];
      const L2 = Math.hypot(dir[0], dir[1], dir[2]);
      const px = (dir[0] / L2) * 0.3 * k, py = (dir[1] / L2) * 0.3 * k;
      wp.aim(featherGeo.clone(), i % 2 ? WHITE : 0xffffff, [px, py, 0], dir, [1.4, len, 1]);
      wp.aim(featherGeo.clone(), GOLD, [px + (dir[0] / L2) * len * 1.25, py + (dir[1] / L2) * len * 1.25, -0.01], dir, [0.9, 0.18, 1.2]);
    }
    wp.build(w);
    return { w, s, pair };
  }));
  root.add(at(glowSprite(HOLY, 5, 0.3), 0, 3.2, -0.3));
  outline(root, 300);
  const st = rigState();
  return {
    root, scale: 2.75,
    update(e, t, dt) {
      st.tick(e, dt, 99);
      const { w, castT } = st.s, busy = w > 0.2, a = e.attack, nuke = isNuke(e);
      const lift = busy && (a === 3 || nuke) ? 1.2 : busy && a === 0 ? 0.5 : 0;
      root.position.y = ease(root.position.y, e.y + 0.55 + lift + Math.sin(t * 1.6) * 0.15, 4, dt);
      body.rotation.y = busy && a === 2 ? ease(body.rotation.y, castT * 9, 20, dt) % TAU : ease(body.rotation.y, 0, 6, dt);
      body.rotation.x = e.staggerT > 0 ? 0.15 : 0;
      body.scale.setScalar(e.phase === 2 ? 1.08 : 1);
      halo.rotation.z = t * (e.phase === 2 ? 1.2 : 0.4);
      head.rotation.x = ease(head.rotation.x, busy && (a === 0 || a === 3 || nuke) ? -0.35 : 0.05, 8, dt);
      // pose lengan per skill
      let rx = -0.35, rz = 0.2, re = -0.9, lx = -0.15, lz = -0.2, le = -0.6, swordRx = 1.1;
      if (busy && a === 0) { rx = -3.0; rz = 0.1; re = 0; swordRx = 0; lx = -0.4; lz = -0.6; }             // pedang ke langit
      else if (busy && a === 1) { const k = castT < 0.8 ? castT / 0.8 : 1; lx = k < 1 ? 0.9 : -1.6; le = k < 1 ? -1.3 : 0; rx = -0.4; }  // melempar tombak
      else if (busy && a === 2) { rx = -1.55; rz = 1.2; re = 0; swordRx = 1.5; lx = -0.4; lz = -1.0; }    // sapuan berputar
      else if (busy && (a === 3 || nuke)) { rx = -2.7; rz = 0.4; re = -0.1; lx = -2.7; lz = -0.4; le = -0.1; swordRx = 0.2; }
      else if (busy && a === 4) { rx = -1.2; rz = 0.6; re = -0.2; lx = -1.2; lz = -0.6; le = -0.2; }
      R.sh.rotation.x = ease(R.sh.rotation.x, rx, 10, dt); R.sh.rotation.z = ease(R.sh.rotation.z, rz, 10, dt); R.el.rotation.x = ease(R.el.rotation.x, re, 10, dt);
      L.sh.rotation.x = ease(L.sh.rotation.x, lx, 10, dt); L.sh.rotation.z = ease(L.sh.rotation.z, lz, 10, dt); L.el.rotation.x = ease(L.el.rotation.x, le, 10, dt);
      sword.rotation.x = ease(sword.rotation.x, swordRx, 10, dt);
      (swordGlow.material as THREE.SpriteMaterial).opacity = busy ? 0.6 : 0.15;
      orb.scale.setScalar(0.9 + (busy ? 0.6 : 0) + Math.sin(t * 6) * 0.1);
      wings.forEach(({ w: wg, s, pair }) => {
        const spread = busy && (a === 3 || a === 4 || nuke) ? 1 : 0;
        const flap = Math.sin(t * 2.2 + pair * 0.5) * 0.12;
        wg.rotation.y = ease(wg.rotation.y, s * (-0.25 + spread * 0.3) + (busy && a === 4 ? s * Math.sin(castT * 5) * 0.5 : 0), 8, dt);
        wg.rotation.z = ease(wg.rotation.z, s * (flap - spread * 0.15), 8, dt);
      });
    },
  };
}

export function buildWorldBossesHD(): BossRig[] {
  return [cerberus(), golem(), voidDragon(), seraph()];
}
export type { Game };