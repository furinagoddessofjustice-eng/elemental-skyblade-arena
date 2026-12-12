// Delapan boss biasa (tiap 5 stage), dua per zona: model prosedural berartikulasi penuh
// (kaki, lengan, kepala, ekor, sayap) dengan siklus jalan dan pose khusus untuk tiap skill.
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, crystal, cyl, gem, glowSprite, outline, sheet, shard, sph, tor, tube, type V3 } from "./builders";
import { mingHD, sunTzuHD, guanYuHD, luBuHD } from "./chinaBosses";
import type { BossRig } from "./bosses";
import { reaperHD, wendigoHD, snowWraithHD } from "./miniBossesHD";
import { qalupalikHD, wendigoFrostHD, yetiHD, yukiOnnaHD } from "./frostBosses";
import { banaspatiHD, hellBullHD, hellDemonHD, kuyangHD } from "./volcanoBosses";

const PI = Math.PI;
const TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const _a = new THREE.Vector3(), _b = new THREE.Vector3();

function grp(parent: THREE.Object3D, x: number, y: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number) { o.position.set(x, y, z); return o; }
/** Silinder dari titik a ke titik b (r1 di a, r2 di b). */
function seg(pb: PB, a: V3, b: V3, r1: number, r2: number, color: number, sides = 8, kind: "lit" | "glow" = "lit") {
  _a.set(...a); _b.set(...b);
  const len = _a.distanceTo(_b);
  const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  return pb.aim(cyl(r2, r1, len, sides), color, mid, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], 1, kind);
}
/** Tabung melengkung yang meruncing: tanduk, tanduk rusa, ekor, cakar. */
function horn(points: readonly V3[], radius: number, tip = 0.08) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, 16, radius, 7, false);
  const pos = g.getAttribute("position");
  for (let ring = 0; ring <= 16; ring++) {
    const u = ring / 16, c = curve.getPointAt(u), k = 1 - u * (1 - tip);
    for (let j = 0; j <= 7; j++) {
      const i = ring * 8 + j;
      pos.setXYZ(i, c.x + (pos.getX(i) - c.x) * k, c.y + (pos.getY(i) - c.y) * k, c.z + (pos.getZ(i) - c.z) * k);
    }
  }
  g.computeVertexNormals();
  return g;
}
/** Detik sejak skill terakhir dimulai (dideteksi dari lonjakan e.wind). */
function caster() {
  let last = 0, t = 99;
  return (e: Enemy, dt: number) => {
    if (e.wind > last + 0.25) t = 0; else t += dt;
    last = e.wind;
    return t;
  };
}
/** 0..1 seberapa cepat boss sedang berjalan. */
function mover() {
  let lx = 0, lz = 0, m = 0, init = false;
  return (e: Enemy, dt: number) => {
    if (!init) { lx = e.x; lz = e.z; init = true; }
    const sp = dt > 0 ? Math.hypot(e.x - lx, e.z - lz) / dt : 0;
    lx = e.x; lz = e.z;
    m += ((sp > 0.6 ? Math.min(1.6, sp / 4) : 0) - m) * (1 - Math.exp(-8 * dt));
    return m;
  };
}
const smooth = (cur: number, want: number, dt: number, k = 10) => cur + (want - cur) * (1 - Math.exp(-k * dt));
const busy = (e: Enemy) => e.wind > 0 && e.freezeT <= 0;

// =====================================================================================
/** Yeti Raksasa: kera salju raksasa berbulu putih, tanduk melengkung, kristal es di punggung, kepalan raksasa. */
function yeti(): BossRig {
  const root = new THREE.Group();
  const FUR = 0xeef4fa, FUR2 = 0xc2d2e4, FUR3 = 0x9fb4cc, SKIN = 0x4f6688, SKIN2 = 0x3a4d6a, HORN = 0x3b3640, ICE = 0x7fd8ff, PALE = 0xd8f6ff;
  const hips = grp(root, 0, 1.15, 0);
  const torso = grp(hips, 0, 0.1, 0);
  const b = new PB()
    .add(sph(0.95, 14, 10), FUR, [0, 0.85, 0.05], [0.25, 0, 0], [1.3, 1.05, 1.05])
    .add(sph(0.7, 12, 9), FUR2, [0, 0.35, 0.18], Z, [1.15, 0.9, 0.95])
    .add(sph(0.5, 10, 8), SKIN, [0, 0.6, 0.62], [0.3, 0, 0], [1.2, 1.1, 0.5])
    .add(sph(0.6, 12, 9), FUR, [0, 1.55, -0.05], Z, [1.6, 0.75, 1.1]);
  // surai bahu & bulu menjuntai
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU, r = 1.05 + (i % 3) * 0.08;
    b.aim(cone(0.2, 0.75, 5), i % 2 ? FUR : FUR2, [Math.cos(a) * r, 1.35 + Math.sin(i * 1.7) * 0.12, Math.sin(a) * r * 0.75], [Math.cos(a) * 0.6, -1, Math.sin(a) * 0.45]);
  }
  for (let i = 0; i < 12; i++) b.aim(cone(0.16, 0.55, 5), FUR3, [Math.cos(i * 0.52 + 2.6) * 0.95, 0.15, Math.sin(i * 0.52 + 2.6) * 0.75], [0, -1, 0]);
  // kristal es tumbuh dari punggung
  for (let i = 0; i < 9; i++) {
    const x = (i % 3 - 1) * 0.42, y = 1.1 + Math.floor(i / 3) * 0.28, z = -0.75 - Math.floor(i / 3) * 0.05;
    b.aim(crystal(0.17, 0.7 + (i % 2) * 0.45, 6, 0.25), i % 2 ? ICE : PALE, [x, y, z], [x * 0.6, 1, -0.7], 1, i % 3 === 1 ? "glow" : "lit");
  }
  b.build(torso);
  torso.add(at(glowSprite(0x7fd8ff, 2.2, 0.35), 0, 1.5, -0.9));
  const head = grp(torso, 0, 1.65, 0.62);
  const h = new PB()
    .add(sph(0.46, 12, 9), FUR, [0, 0.12, -0.05], Z, [1.05, 1, 1])
    .add(sph(0.34, 12, 9), SKIN, [0, -0.02, 0.24], Z, [1.05, 0.95, 0.75])
    .add(box(0.62, 0.14, 0.2), SKIN2, [0, 0.15, 0.38], [0.25, 0, 0])
    .add(sph(0.2, 10, 8), SKIN2, [0, -0.13, 0.42], Z, [1.25, 0.6, 0.8]);
  for (const s of [1, -1]) {
    h.add(sph(0.065, 6, 5), 0x7ff0ff, [s * 0.14, 0.06, 0.45], Z, 1, "glow")
      .add(horn([[s * 0.32, 0.3, -0.05], [s * 0.7, 0.45, -0.15], [s * 0.85, 0.85, 0.05], [s * 0.62, 1.05, 0.3]], 0.13, 0.12), HORN)
      .aim(cone(0.055, 0.32, 5), 0xf4f0e6, [s * 0.15, -0.2, 0.5], [0, 1, 0.15])
      .aim(cone(0.2, 0.55, 5), FUR2, [s * 0.38, 0.0, -0.05], [s, -0.4, -0.2]);
    for (let i = 0; i < 3; i++) h.aim(cone(0.03, 0.12, 4), 0xffffff, [s * (0.04 + i * 0.05), -0.2, 0.52], [0, -1, 0]);
  }
  for (let i = 0; i < 7; i++) h.aim(cone(0.14, 0.5, 5), i % 2 ? FUR : FUR2, [(i - 3) * 0.12, 0.5, -0.15 - Math.abs(i - 3) * 0.04], [(i - 3) * 0.25, 1, -0.6]);
  h.build(head);
  const jaw = grp(head, 0, -0.18, 0.28);
  new PB().add(sph(0.2, 10, 8), SKIN2, [0, -0.06, 0.12], Z, [1.2, 0.5, 0.9]).aim(cone(0.05, 0.3, 5), 0xf4f0e6, [0.14, 0.02, 0.24], [0, 1, 0]).aim(cone(0.05, 0.3, 5), 0xf4f0e6, [-0.14, 0.02, 0.24], [0, 1, 0]).build(jaw);
  const arms = [1, -1].map((s) => {
    const sh = grp(torso, s * 1.15, 1.35, 0.1);
    const up = new PB().add(sph(0.48, 10, 8), FUR, Z, Z, [1, 1.1, 1]);
    seg(up, [0, 0, 0], [s * 0.15, -0.95, 0.05], 0.4, 0.32, FUR);
    for (let i = 0; i < 6; i++) up.aim(cone(0.14, 0.45, 5), FUR2, [s * 0.32, -0.3 - i * 0.12, 0], [s, -0.8, 0]);
    up.build(sh);
    const el = grp(sh, s * 0.15, -0.95, 0.05);
    const lo = new PB();
    seg(lo, [0, 0, 0], [0, -0.85, 0.12], 0.32, 0.28, FUR2);
    lo.add(sph(0.4, 10, 8), SKIN, [0, -1.05, 0.15], Z, [1.1, 0.95, 1.05]);
    for (let f = 0; f < 4; f++) lo.aim(crystal(0.06, 0.32, 4, 0.2), 0x23283a, [(f - 1.5) * 0.16, -1.3, 0.38], [(f - 1.5) * 0.2, -0.7, 1]);
    for (let i = 0; i < 4; i++) lo.aim(crystal(0.08, 0.3, 5, 0.25), ICE, [s * 0.25, -0.4 - i * 0.15, -0.1], [s, 0.2, -0.3], 1, "glow");
    lo.build(el);
    return { sh, el, s };
  });
  const boulder = grp(torso, 0, 2.8, 0.4);
  new PB().add(new THREE.IcosahedronGeometry(0.85, 0), 0xcfefff).add(new THREE.IcosahedronGeometry(0.5, 0), ICE, [0.35, 0.35, 0.2], Z, 1, "glow").build(boulder);
  boulder.visible = false;
  const legs = [1, -1].map((s) => {
    const hip = grp(hips, s * 0.5, 0.05, 0);
    const lp = new PB().add(sph(0.42, 10, 8), FUR, [0, -0.2, 0], Z, [1, 1.2, 1]);
    seg(lp, [0, -0.3, 0], [0, -0.75, 0.05], 0.38, 0.32, FUR2);
    lp.build(hip);
    const knee = grp(hip, 0, -0.75, 0.05);
    const kp = new PB();
    seg(kp, [0, 0, 0], [0, -0.32, -0.05], 0.3, 0.26, FUR3);
    kp.add(box(0.5, 0.18, 0.72), SKIN, [0, -0.38, 0.12]);
    for (let f = 0; f < 3; f++) kp.aim(crystal(0.05, 0.22, 4, 0.2), 0x23283a, [(f - 1) * 0.15, -0.42, 0.5], [0, -0.2, 1]);
    kp.build(knee);
    return { hip, knee, s };
  });
  outline(root, 200);
  const cast = caster(), move = mover();
  let air = 0;
  return {
    root, scale: 1.5,
    update(e, t, dt) {
      const ct = cast(e, dt), m = move(e, dt), ph = e.anim * 5.5;
      air = smooth(air, e.y > 0.3 ? 1 : 0, dt, 12);
      root.position.y = e.y;
      const throwing = busy(e) && e.attack === 0 && ct < 1.6;
      const slam = busy(e) && e.attack === 1;
      hips.position.y = 1.15 + Math.abs(Math.sin(ph)) * 0.1 * m - (slam && ct < 0.25 ? 0.25 : 0);
      torso.rotation.x = 0.12 * m + Math.sin(t * 1.6) * 0.03 + (slam && ct < 0.25 ? 0.35 : 0) - air * 0.25;
      torso.rotation.y = Math.sin(ph) * 0.12 * m;
      head.rotation.x = -0.1 + Math.sin(t * 2.1) * 0.05 - (busy(e) ? 0.15 : 0);
      jaw.rotation.x = 0.1 + (busy(e) ? 0.45 + Math.sin(t * 20) * 0.08 : Math.sin(t * 2.4) * 0.05);
      boulder.visible = throwing && ct < 1.15;
      for (const { sh, el, s } of arms) {
        let x = -Math.sin(ph) * s * 0.55 * m - 0.1, z = s * 0.12, ex = -0.35;
        if (throwing) {
          const k = (ct % 0.42) / 0.42;
          x = -2.7 + (ct < 1.15 ? Math.sin(k * PI) * 0.9 : 0.8); ex = -0.5; z = s * 0.25;
        } else if (air > 0.1) { x = -2.9 * air; ex = -0.3; z = s * 0.4; }
        else if (slam) { x = ct < 0.6 ? -2.6 : -0.4; ex = -0.2; }
        sh.rotation.set(x, 0, z);
        el.rotation.x = ex;
      }
      for (const { hip, knee, s } of legs) {
        const sw = Math.sin(ph + (s > 0 ? 0 : PI));
        hip.rotation.x = sw * 0.55 * m - air * 0.7;
        knee.rotation.x = Math.max(0, -sw) * 0.7 * m + air * 1.1;
        hip.rotation.z = s * 0.08;
      }
    },
  };
}

// =====================================================================================
/** Hantu Salju: arwah es melayang berjubah compang-camping, wajah kosong bermata biru, mahkota es, cakar panjang. */
function snowWraith(): BossRig {
  const root = new THREE.Group();
  const ROBE = 0xe6f2ff, ROBE2 = 0xa9c4e2, ROBE3 = 0x6d8db6, DARK = 0x08101c, ICE = 0x8fe6ff, PALE = 0xe8fbff, BONE = 0xd6e4f0;
  const body = grp(root, 0, 0.9, 0);
  const b = new PB()
    .add(tube(0.42, 0.95, 2.1, 0.5, 18), ROBE, [0, 0.55, 0])
    .add(sph(0.5, 12, 9), ROBE2, [0, 1.5, -0.02], Z, [1.25, 0.8, 1])
    .add(cyl(0.3, 0.42, 1.6, 12), DARK, [0, 0.7, 0.02])
    .add(tor(0.5, 0.05, TAU, 20), ROBE3, [0, 1.3, 0], [PI / 2, 0, 0])
    .add(gem(0.16, 0.55, 0.5), ICE, [0, 1.05, 0.38], Z, 1, "glow");
  // ribs of frost visible through the open robe
  for (let i = 0; i < 4; i++) b.add(tor(0.26 - i * 0.02, 0.025, PI, 10), BONE, [0, 1.25 - i * 0.16, 0.12], [0, 0, PI]);
  // mantle shards on shoulders
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) b.aim(crystal(0.12, 0.55 + i * 0.12, 5, 0.25), i % 2 ? ICE : PALE, [s * (0.45 + i * 0.1), 1.6, -0.05], [s * (0.5 + i * 0.3), 1, -0.3], 1, i === 2 ? "glow" : "lit");
  b.build(body);
  body.add(at(glowSprite(0x8fe6ff, 2.6, 0.4), 0, 1.0, 0.3));
  // tattered robe strips hanging below
  const strips = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * TAU;
    const g = grp(body, Math.sin(a) * 0.8, -0.45, Math.cos(a) * 0.8);
    g.rotation.y = a;
    const len = 1.1 + (i % 3) * 0.35;
    new PB().add(sheet([[-0.22, 0, 0], [0.22, 0, 0], [0.15, -len * 0.6, 0.05], [0.04, -len, 0.1], [-0.08, -len * 0.75, 0.06], [-0.18, -len * 0.4, 0.02]]), i % 2 ? ROBE2 : ROBE3).build(g);
    return { g, i };
  });
  const head = grp(body, 0, 2.0, 0.05);
  const h = new PB()
    .add(tube(0.36, 0.45, 0.9, 1.6, 18), ROBE, [0, 0.05, 0])
    .aim(cone(0.36, 0.7, 14), ROBE, [0, 0.72, -0.12], [0, 1, -0.4])
    .add(sph(0.33, 12, 9), DARK, [0, -0.02, 0.06], Z, [1, 1.15, 0.9]);
  for (const s of [1, -1]) {
    h.add(gem(0.07, 0.2, 0.5), 0xbff6ff, [s * 0.12, 0.05, 0.36], [0, 0, s * 0.5], 1, "glow")
      .add(box(0.02, 0.26, 0.02), ICE, [s * 0.12, -0.12, 0.37], Z, 1, "glow");
  }
  h.add(box(0.2, 0.025, 0.02), ICE, [0, -0.18, 0.37], Z, 1, "glow");
  for (let i = 0; i < 7; i++) h.aim(crystal(0.07, 0.5 + (i % 2) * 0.35, 5, 0.25), i % 2 ? ICE : PALE, [(i - 3) * 0.12, 0.42, 0.18 - Math.abs(i - 3) * 0.05], [(i - 3) * 0.2, 1, 0.1], 1, "glow");
  h.build(head);
  head.add(at(glowSprite(0xbff6ff, 1.1, 0.7), 0, 0.05, 0.4));
  const arms = [1, -1].map((s) => {
    const sh = grp(body, s * 0.62, 1.55, 0.05);
    const up = new PB().add(tube(0.18, 0.34, 1.0, 0, 10), ROBE2, [s * 0.1, -0.45, 0], [0, 0, s * 0.15]);
    seg(up, [0, 0, 0], [s * 0.12, -0.95, 0], 0.07, 0.06, BONE);
    up.build(sh);
    const el = grp(sh, s * 0.12, -0.95, 0);
    const lo = new PB();
    seg(lo, [0, 0, 0], [0, -0.8, 0.1], 0.06, 0.05, BONE);
    for (let f = 0; f < 4; f++) lo.add(horn([[0, -0.8, 0.1], [(f - 1.5) * 0.1, -1.1, 0.2], [(f - 1.5) * 0.14, -1.45, 0.42]], 0.035, 0.1), f % 2 ? ICE : PALE);
    lo.add(sheet([[-0.2, 0, 0], [0.2, 0, 0], [0.12, -0.5, 0.02], [0.02, -0.75, 0.04], [-0.14, -0.45, 0.02]]), ROBE3, [0, -0.05, -0.05]);
    lo.build(el);
    return { sh, el, s };
  });
  const orbit = grp(root, 0, 2.2, 0);
  const op = new PB();
  for (let i = 0; i < 6; i++) op.aim(crystal(0.1, 0.55, 5, 0.3), ICE, [Math.cos(i * TAU / 6) * 1.7, Math.sin(i * 2) * 0.3, Math.sin(i * TAU / 6) * 1.7], [0, 1, 0], 1, "glow");
  op.build(orbit);
  outline(root, 200);
  const cast = caster();
  return {
    root, scale: 1.45,
    update(e, t, dt) {
      const ct = cast(e, dt);
      body.position.y = 0.9 + Math.sin(t * 2) * 0.18 + e.y;
      body.rotation.x = Math.sin(t * 1.3) * 0.04;
      orbit.rotation.y = t * (busy(e) ? 3 : 0.8);
      orbit.position.y = 2.2 + body.position.y - 0.9;
      for (const { g, i } of strips) g.rotation.x = 0.15 + Math.sin(t * 3 + i * 0.9) * 0.22;
      const blizzard = busy(e) && e.attack === 0, scream = busy(e) && e.attack === 1;
      head.rotation.set(scream && ct < 1.6 ? -0.55 : Math.sin(t * 1.1) * 0.08, Math.sin(t * 0.7) * 0.2, scream ? Math.sin(t * 30) * 0.05 : 0);
      for (const { sh, el, s } of arms) {
        if (blizzard) { sh.rotation.set(-2.4 + Math.sin(t * 6 + s) * 0.3, 0, s * 0.5); el.rotation.x = -0.3; }
        else if (scream) { sh.rotation.set(-0.4, 0, s * 1.35); el.rotation.x = -0.5 + Math.sin(t * 25) * 0.05; }
        else { sh.rotation.set(-0.35 + Math.sin(t * 1.8 + s) * 0.15, 0, s * 0.2); el.rotation.x = -0.7 + Math.sin(t * 2 + s) * 0.15; }
      }
    },
  };
}

// =====================================================================================
/** Iblis Bara: iblis neraka bertanduk, inti magma, sayap kelelawar berapi, cakar membara, kaki berkuku. */
function demon(): BossRig {
  const root = new THREE.Group();
  const SK = 0x2a0f12, SK2 = 0x4a171a, LAVA = 0xff5414, HOT = 0xffc454, WG = 0x5a1216, AR = 0x181014, BN = 0xe6d8b8;
  const hips = grp(root, 0, 1.25, 0);
  const torso = grp(hips, 0, 0, 0);
  const b = new PB()
    .add(sph(0.7, 12, 9), SK, [0, 0.75, 0.05], [0.25, 0, 0], [1.35, 1, 0.9])
    .add(sph(0.5, 10, 8), SK2, [0, 0.1, 0], Z, [1.05, 0.9, 0.82])
    .add(gem(0.24, 0.72, 0.5), LAVA, [0, 0.72, 0.56], [0.25, 0, 0], 1, "glow")
    .add(gem(0.1, 0.38, 0.5), HOT, [0, 0.72, 0.62], [0.25, 0, 0], 1, "glow");
  for (let i = 0; i < 6; i++) b.add(box(0.5 - Math.abs(i - 2.5) * 0.06, 0.06, 0.1), AR, [0, 0.45 - i * 0.1 + 0.4, 0.5 - i * 0.02]);
  for (let i = 0; i < 8; i++) b.add(gem(0.05, 0.32 + (i % 2) * 0.16, 0.5), i % 2 ? HOT : LAVA, [Math.cos(i * 1.8) * 0.6, 0.5 + Math.sin(i * 2.5) * 0.36, 0.4 + Math.sin(i * 1.3) * 0.14], [0, 0, i * 1.1], 1, "glow");
  for (let i = 0; i < 6; i++) b.aim(crystal(0.11, 0.6 + (i % 2) * 0.25, 5, 0.25), AR, [0, 1.25 - i * 0.26, -0.48 - Math.sin(i * 0.8) * 0.1], [0, 0.7, -1]);
  for (const s of [1, -1]) {
    b.add(sph(0.42, 10, 8), AR, [s * 0.9, 1.1, 0]);
    for (let i = 0; i < 3; i++) b.aim(crystal(0.1, 0.55 + i * 0.16, 5, 0.25), AR, [s * (0.82 + i * 0.12), 1.3, -0.1 + i * 0.1], [s * (0.4 + i * 0.4), 1, 0]);
  }
  b.build(torso);
  torso.add(at(glowSprite(0xff5414, 3.2, 0.55), 0, 0.75, 0.62));
  const tail = grp(hips, 0, -0.05, -0.55);
  new PB().add(horn([[0, 0, 0], [0, -0.35, -0.6], [0.2, -0.65, -1.25], [0.55, -0.6, -1.8], [0.8, -0.35, -2.1]], 0.16, 0.25), SK)
    .aim(shard(0.22, 0.55, 0.3), LAVA, [0.8, -0.35, -2.1], [0.6, 0.5, -0.6], 1, "glow").build(tail);
  const wings = [1, -1].map((s) => {
    const w = grp(torso, s * 0.45, 1.2, -0.42);
    const pb = new PB();
    const elbow: V3 = [s * 1.3, 0.85, -0.3], tip: V3 = [s * 3.0, 1.35, -0.45];
    pb.add(horn([[0, 0, 0], elbow, [s * 2.2, 1.3, -0.4], tip], 0.12, 0.3), AR);
    const fingers: V3[] = [tip, [s * 2.9, 0.1, -0.7], [s * 2.2, -0.55, -0.6], [s * 1.2, -0.75, -0.4]];
    for (let i = 0; i < 3; i++) {
      const a = fingers[i]!, nx = fingers[i + 1]!;
      pb.add(sheet([[0, 0, 0], elbow, a, [(a[0] + nx[0]) * 0.45, (a[1] + nx[1]) * 0.35 - 0.2, (a[2] + nx[2]) * 0.5], nx]), i % 2 ? WG : 0x3a0a0e);
      pb.add(horn([elbow, a], 0.05, 0.4), AR);
    }
    pb.add(horn([elbow, [s * 1.1, -0.3, -0.35], [s * 1.2, -0.75, -0.4]], 0.04, 0.4), AR);
    for (let i = 0; i < 4; i++) pb.add(box(0.06, 0.06, 0.06), LAVA, [s * (1.4 + i * 0.4), 0.2 - i * 0.1, -0.5], Z, 1, "glow");
    pb.aim(cone(0.08, 0.4, 5), BN, tip, [s, 0.4, 0]);
    pb.build(w);
    return { w, s };
  });
  const head = grp(torso, 0, 1.4, 0.42);
  const h = new PB()
    .add(sph(0.34, 10, 8), SK2, Z, Z, [1, 0.95, 1.15])
    .add(box(0.54, 0.12, 0.24), SK, [0, 0.1, 0.25], [0.35, 0, 0])
    .add(box(0.34, 0.18, 0.32), SK, [0, -0.1, 0.32]);
  for (const s of [1, -1]) {
    h.add(gem(0.07, 0.2, 0.5), HOT, [s * 0.14, 0.04, 0.36], [0, 0, s * 1.1], 1, "glow")
      .add(horn([[s * 0.2, 0.18, -0.02], [s * 0.6, 0.45, -0.15], [s * 0.75, 0.95, -0.05], [s * 0.55, 1.35, 0.25]], 0.13, 0.08), BN)
      .add(horn([[s * 0.28, 0.0, -0.1], [s * 0.55, -0.05, -0.35], [s * 0.7, 0.15, -0.6]], 0.06, 0.1), AR);
  }
  for (let i = 0; i < 5; i++) h.aim(crystal(0.06, 0.45 + (i % 2) * 0.3, 5, 0.25), i % 2 ? HOT : LAVA, [(i - 2) * 0.09, 0.3, -0.08], [(i - 2) * 0.3, 1, -0.4], 1, "glow");
  h.build(head);
  const jaw = grp(head, 0, -0.22, 0.14);
  const j = new PB().add(box(0.32, 0.1, 0.38), SK, [0, -0.06, 0.18]).add(box(0.2, 0.03, 0.3), LAVA, [0, 0.0, 0.18], Z, 1, "glow");
  for (let i = 0; i < 4; i++) j.aim(cone(0.04, 0.18, 4), BN, [-0.11 + i * 0.073, 0.05, 0.32], [0, 1, 0.1]);
  j.build(jaw);
  const breath = glowSprite(0xff7a2a, 1.6, 0.9);
  breath.position.set(0, -0.15, 0.6); head.add(breath);
  const orb = glowSprite(0xffa040, 3.5, 0.95);
  orb.position.set(0, 3.2, 0.3); torso.add(orb);
  const arms = [1, -1].map((s) => {
    const sh = grp(torso, s * 0.95, 1.1, 0.06);
    const pb = new PB();
    seg(pb, [0, 0, 0], [s * 0.05, -0.75, 0], 0.2, 0.17, SK);
    pb.build(sh);
    const el = grp(sh, s * 0.05, -0.75, 0);
    const lo = new PB();
    seg(lo, [0, 0, 0], [0, -0.7, 0.12], 0.22, 0.27, SK2);
    lo.add(tor(0.26, 0.04, TAU, 12), LAVA, [0, -0.35, 0.06], [PI / 2, 0, 0], 1, "glow").add(sph(0.29, 8, 6), SK, [0, -0.9, 0.16]);
    for (let i = 0; i < 4; i++) lo.aim(crystal(0.08, 0.55, 4, 0.2), BN, [(i - 1.5) * 0.13, -0.98, 0.3], [(i - 1.5) * 0.18, -0.7, 1]);
    lo.build(el);
    el.add(at(glowSprite(0xff6a20, 1.2, 0.6), 0, -0.9, 0.2));
    return { sh, el, s };
  });
  const legs = [1, -1].map((s) => {
    const hip = grp(hips, s * 0.38, -0.1, 0.05);
    const lp = new PB();
    seg(lp, [0, 0, 0], [0, -0.5, 0.3], 0.26, 0.2, SK);
    lp.build(hip);
    const knee = grp(hip, 0, -0.5, 0.3);
    const kp = new PB();
    seg(kp, [0, 0, 0], [0, -0.55, -0.3], 0.17, 0.13, SK2);
    kp.add(box(0.3, 0.14, 0.42), 0x10080a, [0, -0.62, -0.18]);
    for (let i = 0; i < 3; i++) kp.aim(cone(0.06, 0.22, 4), BN, [(i - 1) * 0.1, -0.63, 0.06], [0, -0.2, 1]);
    kp.build(knee);
    return { hip, knee, s };
  });
  outline(root, 200);
  const cast = caster(), move = mover();
  return {
    root, scale: 1.45,
    update(e, t, dt) {
      const ct = cast(e, dt), m = move(e, dt), ph = e.anim * 6;
      const meteor = busy(e) && e.attack === 0, fire = busy(e) && e.attack === 1;
      root.position.y = e.y + Math.sin(t * 2.5) * 0.05;
      hips.position.y = 1.25 + Math.abs(Math.sin(ph)) * 0.08 * m;
      torso.rotation.x = 0.1 * m + (fire ? 0.25 : meteor ? -0.25 : 0);
      for (const { w, s } of wings) { w.rotation.y = s * (0.3 + Math.sin(t * (meteor ? 9 : 3.2)) * (meteor ? 0.4 : 0.2)); w.rotation.z = s * (meteor ? -0.25 : 0); }
      tail.rotation.y = Math.sin(t * 2.2) * 0.35; tail.rotation.x = Math.sin(t * 1.7) * 0.1;
      head.rotation.x = fire ? 0.15 : meteor ? -0.5 : Math.sin(t * 2.2) * 0.05;
      jaw.rotation.x = fire ? 0.75 : 0.08 + Math.sin(t * 3.5) * 0.06;
      breath.visible = fire; breath.scale.setScalar(1.4 + Math.sin(t * 30) * 0.3);
      orb.visible = meteor; orb.scale.setScalar(Math.min(4.5, ct * 4));
      for (const { sh, el, s } of arms) {
        if (meteor) { sh.rotation.set(-2.9, 0, s * 0.35); el.rotation.x = -0.25; }
        else if (fire) { sh.rotation.set(-0.3, 0, s * 0.6); el.rotation.x = -1.1; }
        else { sh.rotation.set(-0.15 - Math.sin(ph) * s * 0.4 * m, 0, s * 0.1); el.rotation.x = -0.45 + Math.sin(t * 2 + s) * 0.08; }
      }
      for (const { hip, knee, s } of legs) {
        const sw = Math.sin(ph + (s > 0 ? 0 : PI));
        hip.rotation.x = sw * 0.6 * m;
        knee.rotation.x = Math.max(0, sw) * 0.6 * m;
      }
    },
  };
}

// =====================================================================================
/** Banteng Raksasa: banteng magma berkulit obsidian retak, tanduk raksasa, duri lava di punggung, kuku besi. */
function bull(): BossRig {
  const root = new THREE.Group();
  const HIDE = 0x1e1817, HIDE2 = 0x3a2a27, LAVA = 0xff5a1a, HOT = 0xffc04a, HORN = 0xe9dcc0, HOOF = 0x15110f, GOLD = 0xd9a63a;
  const body = grp(root, 0, 1.6, 0);
  const b = new PB()
    .add(sph(0.85, 16, 12), HIDE, [0, 0, -0.15], Z, [1.05, 0.95, 1.75])
    .add(sph(0.82, 14, 10), HIDE2, [0, 0.38, 0.7], Z, [1.1, 1.05, 0.95])
    .add(sph(0.6, 12, 9), HIDE, [0, -0.15, 0.95], Z, [1.05, 1, 0.8]);
  for (let i = 0; i < 7; i++) {
    b.aim(crystal(0.16, 0.55 + (i % 3) * 0.25, 5, 0.25), i % 2 ? LAVA : HIDE2, [0, 0.95 - i * 0.04, 0.9 - i * 0.38], [0, 1, -0.3], 1, i % 2 ? "glow" : "lit");
  }
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) {
    b.add(box(0.04, 0.5 - (i % 2) * 0.15, 0.05), LAVA, [s * (0.86 - Math.abs(i - 2) * 0.03), 0.05 + Math.sin(i * 2) * 0.15, 0.6 - i * 0.42], [0.4 * (i % 2 ? 1 : -1), 0, s * 0.15], 1, "glow");
    b.add(box(0.04, 0.3, 0.05), HOT, [s * (0.82 - Math.abs(i - 2) * 0.03), -0.2 + Math.cos(i * 2) * 0.12, 0.4 - i * 0.42], [-0.6, 0, s * 0.1], 1, "glow");
  }
  b.add(gem(0.35, 0.7, 0.4), LAVA, [0, -0.3, 1.3], [0.4, 0, 0], 1, "glow");
  b.build(body);
  body.add(at(glowSprite(0xff5a1a, 3, 0.35), 0, 0, 0));
  const head = grp(body, 0, 0.15, 1.45);
  const h = new PB()
    .add(sph(0.48, 12, 9), HIDE2, [0, 0, 0.15], Z, [1.05, 0.95, 1.15])
    .add(sph(0.36, 12, 9), HIDE, [0, -0.25, 0.55], Z, [1.1, 0.8, 1])
    .add(tor(0.13, 0.035, TAU, 14), GOLD, [0, -0.42, 0.85], [0.3, 0, 0]);
  for (const s of [1, -1]) {
    h.add(sph(0.07, 6, 5), HOT, [s * 0.26, 0.08, 0.5], Z, 1, "glow")
      .add(sph(0.06, 6, 5), LAVA, [s * 0.12, -0.32, 0.88], Z, 1, "glow")
      .add(horn([[s * 0.35, 0.22, 0.05], [s * 0.85, 0.3, 0.05], [s * 1.25, 0.6, 0.3], [s * 1.25, 1.0, 0.75]], 0.17, 0.1), HORN)
      .aim(cone(0.1, 0.3, 5), HIDE2, [s * 0.42, 0.05, -0.05], [s, 0.3, -0.5]);
  }
  for (let i = 0; i < 4; i++) h.aim(crystal(0.07, 0.4, 5, 0.25), LAVA, [(i - 1.5) * 0.12, 0.42, 0.0], [(i - 1.5) * 0.3, 1, -0.4], 1, "glow");
  h.build(head);
  const snort = glowSprite(0xff8a3a, 0.9, 0.8); snort.position.set(0, -0.35, 1.0); head.add(snort);
  const legs = ([[1, true], [-1, true], [1, false], [-1, false]] as const).map(([s, front]) => {
    const hip = grp(body, s * 0.58, front ? -0.1 : -0.15, front ? 0.85 : -1.05);
    const lp = new PB().add(sph(0.36, 10, 8), HIDE, [0, -0.1, 0], Z, [0.9, 1.3, 1.1]);
    seg(lp, [0, -0.2, 0], [0, -0.75, front ? 0.05 : -0.12], 0.3, 0.2, HIDE2);
    lp.build(hip);
    const knee = grp(hip, 0, -0.75, front ? 0.05 : -0.12);
    const kp = new PB();
    seg(kp, [0, 0, 0], [0, -0.55, 0.02], 0.17, 0.14, HIDE);
    kp.add(cyl(0.2, 0.22, 0.22, 8), HOOF, [0, -0.62, 0.05]).add(tor(0.18, 0.035, TAU, 12), GOLD, [0, -0.5, 0.03], [PI / 2, 0, 0]);
    kp.build(knee);
    return { hip, knee, s, front };
  });
  const tail = grp(body, 0, 0.3, -1.6);
  new PB().add(horn([[0, 0, 0], [0, -0.3, -0.3], [0.1, -0.9, -0.35]], 0.06, 0.5), HIDE).aim(crystal(0.14, 0.5, 5, 0.3), LAVA, [0.1, -0.9, -0.35], [0, -1, 0], 1, "glow").build(tail);
  outline(root, 200);
  const cast = caster(), move = mover();
  let rear = 0;
  return {
    root, scale: 1.45,
    update(e, t, dt) {
      const ct = cast(e, dt), m = move(e, dt);
      const charging = !!e.mv && e.mv.h === 0;
      const stomp = busy(e) && e.attack === 1;
      const ph = e.anim * (charging ? 3.4 : 6);
      rear = smooth(rear, stomp && ct < 1.0 ? 1 : 0, dt, stomp && ct < 1.0 ? 6 : 18);
      root.position.y = e.y;
      body.position.y = 1.6 + Math.abs(Math.sin(ph)) * (charging ? 0.25 : 0.07) * Math.max(m, charging ? 1 : 0) + rear * 0.8;
      body.position.z = -rear * 0.6;
      body.rotation.x = -rear * 0.65 + (charging ? 0.08 : 0);
      const lower = charging || (busy(e) && e.attack === 0) ? 0.55 : 0;
      head.rotation.x = smooth(head.rotation.x, lower - rear * 0.2 + Math.sin(t * 1.8) * 0.05, dt, 8);
      head.rotation.y = Math.sin(t * 0.9) * 0.08;
      snort.visible = charging || busy(e) || Math.sin(t * 2) > 0.85;
      tail.rotation.z = Math.sin(t * 3) * 0.4;
      const gait = Math.max(m, charging ? 1.4 : 0);
      for (const { hip, knee, s, front } of legs) {
        const off = (front ? 0 : PI) + (s > 0 ? 0 : PI) + (charging ? (front ? 0 : 0.6) : 0);
        const sw = Math.sin(ph + off);
        if (front && rear > 0.05) { hip.rotation.x = -1.2 * rear + Math.sin(t * 10) * 0.2 * rear; knee.rotation.x = 1.4 * rear; continue; }
        hip.rotation.x = sw * 0.5 * gait + (front ? 0 : rear * 0.65);
        knee.rotation.x = (front ? Math.max(0, sw) : -Math.max(0, -sw)) * 0.7 * gait;
      }
    },
  };
}

// =====================================================================================
/** Malaikat Maut: tengkorak bertudung, rusuk bercahaya roh, jubah robek berkibar, sayap tulang, sabit raksasa. */
function reaper(): BossRig {
  const root = new THREE.Group();
  const ROBE = 0x0b090f, ROBE2 = 0x1d1626, ROBE3 = 0x2e2238, BONE = 0xe9e1cf, BONE2 = 0xb5a993, SOUL = 0xb46cff, SOULHOT = 0xf0d8ff, METAL = 0x26232e, EDGE = 0xd8d2e8;
  const body = grp(root, 0, 0.7, 0);
  const b = new PB()
    .add(tube(0.45, 1.0, 2.3, 0.75, 20), ROBE, [0, 0.55, 0])
    .add(tube(0.4, 0.92, 2.25, 0.75, 20), ROBE2, [0, 0.55, 0], Z, [0.97, 1, 0.97])
    .add(sph(0.55, 12, 9), ROBE, [0, 1.75, -0.05], Z, [1.45, 0.7, 1])
    .add(cyl(0.07, 0.07, 1.35, 6), BONE2, [0, 1.15, -0.1])
    .add(gem(0.2, 0.55, 0.6), SOUL, [0, 1.25, 0.08], Z, 1, "glow")
    .add(gem(0.09, 0.35, 0.6), SOULHOT, [0, 1.25, 0.14], Z, 1, "glow");
  for (let i = 0; i < 6; i++) b.add(tor(0.34 - Math.abs(i - 1.5) * 0.03, 0.03, PI * 1.25, 12), BONE, [0, 1.62 - i * 0.14, 0.02], [0, 0, -PI * 0.125 - PI / 2 + PI]);
  for (const s of [1, -1]) {
    b.add(sph(0.3, 10, 8), BONE, [s * 0.72, 1.82, 0], Z, [1.1, 0.85, 1.1])
      .add(sph(0.08, 6, 5), 0x050307, [s * 0.68, 1.85, 0.25])
      .add(sph(0.08, 6, 5), 0x050307, [s * 0.82, 1.85, 0.2]);
    for (let i = 0; i < 3; i++) b.aim(crystal(0.06, 0.4 + i * 0.12, 5, 0.25), BONE2, [s * (0.66 + i * 0.12), 2.0, -0.05], [s * (0.3 + i * 0.4), 1, -0.2]);
    for (let i = 0; i < 6; i++) b.add(tor(0.07, 0.022, TAU, 8), METAL, [s * 0.75, 1.5 - i * 0.13, 0.15 + i * 0.02], [i % 2 ? PI / 2 : 0, 0, 0]);
  }
  b.build(body);
  body.add(at(glowSprite(0xb46cff, 2.6, 0.75), 0, 1.25, 0.25));
  const strips = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * TAU;
    const g = grp(body, Math.sin(a) * 0.95, -0.55, Math.cos(a) * 0.95);
    g.rotation.y = a;
    const len = 0.9 + (i % 4) * 0.3;
    new PB().add(sheet([[-0.27, 0, 0], [0.27, 0, 0], [0.2, -len * 0.5, 0.05], [0.12, -len, 0.08], [0.02, -len * 0.7, 0.06], [-0.1, -len * 0.95, 0.07], [-0.22, -len * 0.45, 0.03]]), i % 2 ? ROBE2 : ROBE).build(g);
    return { g, i };
  });
  const head = grp(body, 0, 2.2, 0.08);
  const h = new PB()
    .add(tube(0.42, 0.52, 1.0, 1.5, 18), ROBE, [0, 0.12, -0.05])
    .aim(cone(0.42, 0.95, 16), ROBE, [0, 0.95, -0.35], [0, 0.8, -0.6])
    .add(sph(0.3, 14, 10), BONE, [0, 0.05, 0.12], Z, [0.9, 1.05, 1])
    .add(sph(0.2, 10, 8), BONE2, [0, -0.17, 0.2], Z, [0.95, 0.6, 0.9])
    .add(box(0.05, 0.08, 0.04), 0x050307, [0, -0.04, 0.4]);
  for (const s of [1, -1]) {
    h.add(sph(0.09, 8, 6), 0x050307, [s * 0.11, 0.08, 0.34], Z, [1, 1.2, 0.6])
      .add(sph(0.04, 6, 5), 0xff4a9a, [s * 0.11, 0.07, 0.39], Z, 1, "glow")
      .add(box(0.012, 0.18, 0.01), 0x403840, [s * 0.18, 0.2, 0.33], [0, 0, s * 0.4]);
  }
  for (let i = 0; i < 6; i++) h.add(box(0.035, 0.06, 0.03), BONE, [(i - 2.5) * 0.045, -0.2, 0.38]);
  for (let i = 0; i < 5; i++) h.aim(cone(0.08, 0.35, 4), ROBE2, [(i - 2) * 0.2, -0.38, 0.35 - Math.abs(i - 2) * 0.08], [0, -1, 0.1]);
  h.build(head);
  const eyes = glowSprite(0xff3a8a, 0.75, 0.95); eyes.position.set(0, 0.08, 0.42); head.add(eyes);
  const jaw = grp(head, 0, -0.18, 0.2);
  const jp = new PB().add(sph(0.16, 10, 8), BONE, [0, -0.06, 0.06], Z, [1, 0.45, 1]);
  for (let i = 0; i < 6; i++) jp.add(box(0.03, 0.05, 0.03), BONE, [(i - 2.5) * 0.04, 0.0, 0.17]);
  jp.build(jaw);
  const wings = [1, -1].map((s) => {
    const w = grp(body, s * 0.4, 1.85, -0.4);
    const pb = new PB();
    const elbow: V3 = [s * 1.2, 0.95, -0.35], tip: V3 = [s * 2.7, 1.5, -0.6];
    pb.add(horn([[0, 0, 0], elbow, [s * 2.0, 1.4, -0.5], tip], 0.08, 0.3), BONE);
    const ends: V3[] = [[s * 2.6, 0.2, -0.9], [s * 2.0, -0.6, -0.8], [s * 1.2, -0.95, -0.6]];
    for (let i = 0; i < 3; i++) {
      const a = ends[i]!;
      pb.add(horn([elbow, a], 0.045, 0.3), BONE2);
      const nx = i === 0 ? tip : ends[i - 1]!;
      pb.add(sheet([[elbow[0], elbow[1], elbow[2]], [nx[0] * 0.95, nx[1] * 0.9, nx[2]], [(a[0] + nx[0]) * 0.47, (a[1] + nx[1]) * 0.42 - 0.15, (a[2] + nx[2]) * 0.5], [a[0], a[1], a[2]]]), i % 2 ? ROBE3 : ROBE2);
    }
    pb.build(w);
    return { w, s };
  });
  const arms = [1, -1].map((s) => {
    const sh = grp(body, s * 0.75, 1.75, 0.05);
    const up = new PB().add(tube(0.18, 0.36, 0.95, 0, 10), ROBE2, [s * 0.05, -0.42, 0]);
    seg(up, [0, 0, 0], [s * 0.08, -0.9, 0], 0.06, 0.05, BONE2);
    for (let i = 0; i < 3; i++) up.aim(cone(0.1, 0.4, 4), ROBE, [s * 0.05 + (i - 1) * 0.12, -0.92, 0.05], [0, -1, 0]);
    up.build(sh);
    const el = grp(sh, s * 0.08, -0.9, 0);
    const lo = new PB();
    seg(lo, [0, 0, 0], [0, -0.75, 0.12], 0.055, 0.045, BONE);
    seg(lo, [s * 0.05, 0, 0], [s * 0.05, -0.72, 0.1], 0.035, 0.03, BONE2);
    lo.add(box(0.16, 0.12, 0.07), BONE, [0, -0.82, 0.14]);
    for (let f = 0; f < 4; f++) lo.add(horn([[(f - 1.5) * 0.045, -0.86, 0.15], [(f - 1.5) * 0.06, -1.05, 0.25], [(f - 1.5) * 0.06, -1.2, 0.42]], 0.022, 0.2), BONE);
    lo.build(el);
    return { sh, el, s };
  });
  // Sabit maut: gagang panjang berbalut, bilah melengkung bermata roh, tengkorak di pangkal bilah.
  const scythe = grp(arms[0]!.el, 0, -0.85, 0.15);
  const crescent = new THREE.Shape();
  crescent.moveTo(0, 0); crescent.quadraticCurveTo(0.9, 0.55, 2.3, -0.35); crescent.quadraticCurveTo(1.0, 0.05, 0.05, -0.35); crescent.lineTo(0, 0);
  const bladeGeo = new THREE.ExtrudeGeometry(crescent, { depth: 0.05, bevelEnabled: false, curveSegments: 12 });
  const edge = new THREE.Shape();
  edge.moveTo(0.1, -0.33); edge.quadraticCurveTo(1.0, 0.0, 2.3, -0.35); edge.quadraticCurveTo(1.05, -0.08, 0.1, -0.42); edge.lineTo(0.1, -0.33);
  const sp = new PB().add(cyl(0.045, 0.05, 3.6, 8), METAL, [0, 0.6, 0]);
  for (let i = 0; i < 8; i++) sp.add(tor(0.06, 0.018, TAU, 8), BONE2, [0, -0.6 + i * 0.36, 0], [PI / 2, 0, 0]);
  sp.add(bladeGeo, EDGE, [0, 2.35, -0.03], [0, -PI / 2, 0], 1.65)
    .add(new THREE.ShapeGeometry(edge, 10), SOUL, [0.07, 2.35, -0.03], [0, -PI / 2, 0], 1.65, "glow")
    .add(new THREE.ShapeGeometry(edge, 10), SOUL, [-0.07, 2.35, -0.03], [0, -PI / 2, 0], 1.65, "glow")
    .add(sph(0.14, 10, 8), BONE, [0, 2.38, 0], Z, [1, 1.1, 1.1]).add(sph(0.035, 5, 4), SOULHOT, [0.05, 2.4, 0.12], Z, 1, "glow").add(sph(0.035, 5, 4), SOULHOT, [-0.05, 2.4, 0.12], Z, 1, "glow")
    .aim(crystal(0.05, 0.45, 5, 0.25), BONE2, [0, -1.2, 0], [0, -1, 0]);
  sp.build(scythe);
  scythe.rotation.set(PI / 2 - 0.25, 0, 0);
  const souls = grp(root, 0, 1.6, 0);
  const soulSprites = Array.from({ length: 5 }, (_, i) => { const sp2 = glowSprite(0xb46cff, 0.8, 0.85); sp2.position.set(Math.cos(i * TAU / 5) * 2.1, Math.sin(i * 2.3) * 0.5, Math.sin(i * TAU / 5) * 2.1); souls.add(sp2); return sp2; });
  outline(root, 200);
  const cast = caster();
  return {
    root, scale: 1.6,
    update(e, t, dt) {
      const ct = cast(e, dt);
      const sweep = busy(e) && e.attack === 0, hands = busy(e) && e.attack === 1;
      body.position.y = 0.7 + Math.sin(t * 1.7) * 0.15 + e.y;
      souls.rotation.y = t * (busy(e) ? 2.4 : 0.6);
      souls.position.y = 1.6 + body.position.y - 0.7;
      soulSprites.forEach((s, i) => s.position.y = Math.sin(t * 2 + i * 1.7) * 0.5);
      for (const { g, i } of strips) g.rotation.x = 0.2 + Math.sin(t * 2.6 + i * 1.3) * 0.25;
      for (const { w, s } of wings) { w.rotation.y = s * (0.35 + Math.sin(t * 1.6) * 0.15 + (busy(e) ? 0.25 : 0)); w.rotation.z = s * (hands ? -0.3 : 0); }
      // Sabit berputar penuh tepat saat tebasan roh menyapu arena.
      let spin = 0;
      if (sweep) spin = ct < 1.0 ? -0.5 * Math.min(1, ct * 2) : ct < 1.75 ? -0.5 + ((ct - 1.0) / 0.75) * (TAU + 0.5) : ct < 1.9 ? TAU : ct < 2.7 ? TAU + ((ct - 1.9) / 0.8) * TAU : TAU * 2;
      body.rotation.y = spin;
      head.rotation.set(hands ? -0.35 : Math.sin(t * 0.9) * 0.08, Math.sin(t * 0.6) * 0.15, Math.sin(t * 0.8) * 0.06);
      jaw.rotation.x = hands || sweep ? 0.5 + Math.sin(t * 22) * 0.1 : 0.05 + Math.sin(t * 1.5) * 0.04;
      eyes.scale.setScalar(busy(e) ? 1.1 + Math.sin(t * 14) * 0.2 : 0.75);
      const [right, left] = arms;
      if (right) {
        if (sweep) { right.sh.rotation.set(-1.4, 0, 1.0); right.el.rotation.x = -0.3; }
        else if (hands) { right.sh.rotation.set(-2.4 + (ct % 0.38) * 1.5, 0, 0.4); right.el.rotation.x = -0.2; }
        else { right.sh.rotation.set(-0.5 + Math.sin(t * 1.4) * 0.08, 0, 0.25); right.el.rotation.x = -0.9; }
      }
      if (left) {
        if (sweep) { left.sh.rotation.set(-1.2, 0, -1.1); left.el.rotation.x = -0.4; }
        else if (hands) { left.sh.rotation.set(-2.6 + ((ct + 0.19) % 0.38) * 1.5, 0, -0.4); left.el.rotation.x = -0.2; }
        else { left.sh.rotation.set(-0.7 + Math.sin(t * 1.6) * 0.15, 0, -0.35); left.el.rotation.x = -1.1 + Math.sin(t * 2.2) * 0.2; }
      }
      scythe.rotation.set(sweep ? PI / 2 + 0.2 : PI / 2 - 0.25, 0, sweep ? -0.6 : 0);
    },
  };
}

// =====================================================================================
/** Wendigo: makhluk kurus kering membungkuk, tengkorak rusa bertanduk bercabang, rusuk menonjol, cakar sangat panjang. */
function wendigo(): BossRig {
  const root = new THREE.Group();
  const SKIN = 0x8a8276, SKIN2 = 0x5c554b, SKIN3 = 0x3c362f, FUR = 0x221b16, BONE = 0xece4d0, ANT = 0xd6c8a8, CLAW = 0x1c1612, EYE = 0xff3b3b;
  const hips = grp(root, 0, 1.65, -0.1);
  const torso = grp(hips, 0, 0, 0);
  const b = new PB()
    .add(sph(0.38, 10, 8), SKIN2, [0, 0, 0], Z, [1.1, 0.8, 0.9])
    .add(sph(0.5, 12, 9), SKIN, [0, 0.62, 0.32], [0.7, 0, 0], [1.05, 1.3, 0.8])
    .add(sph(0.3, 10, 8), SKIN2, [0, 0.25, 0.18], Z, [0.9, 0.9, 0.6]);
  for (let i = 0; i < 6; i++) b.add(tor(0.36 - Math.abs(i - 2) * 0.03, 0.035, PI * 1.1, 12), BONE, [0, 0.92 - i * 0.12, 0.42 - i * 0.03], [0.6, 0, PI + PI * 0.05 - PI / 2 + PI / 2]);
  for (let i = 0; i < 8; i++) b.add(sph(0.08, 6, 5), BONE, [0, 0.1 + i * 0.13, -0.18 + i * 0.07 + Math.sin(i * 0.4) * 0.05]);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    b.aim(cone(0.15, 0.6, 5), i % 2 ? FUR : SKIN3, [Math.cos(a) * 0.62, 1.05, 0.4 + Math.sin(a) * 0.42], [Math.cos(a) * 0.7, -0.6, Math.sin(a) * 0.5]);
  }
  b.build(torso);
  const neck = grp(torso, 0, 1.08, 0.62);
  const np = new PB();
  seg(np, [0, 0, 0], [0, 0.25, 0.32], 0.14, 0.11, SKIN2);
  np.build(neck);
  const head = grp(neck, 0, 0.3, 0.38);
  const h = new PB()
    .add(sph(0.26, 12, 9), BONE, [0, 0.05, 0], Z, [0.95, 0.9, 1.15])
    .add(sph(0.17, 10, 8), BONE, [0, -0.08, 0.32], Z, [0.75, 0.7, 1.6])
    .add(box(0.12, 0.05, 0.3), 0x2a241e, [0, -0.04, 0.52]);
  for (const s of [1, -1]) {
    h.add(sph(0.08, 8, 6), 0x050404, [s * 0.13, 0.08, 0.15], Z, [1, 1, 0.7])
      .add(sph(0.035, 6, 5), EYE, [s * 0.13, 0.08, 0.19], Z, 1, "glow")
      .add(horn([[s * 0.15, 0.2, -0.05], [s * 0.35, 0.55, -0.2], [s * 0.55, 1.0, -0.15], [s * 0.7, 1.45, -0.35], [s * 0.6, 1.85, -0.5]], 0.07, 0.15), ANT)
      .add(horn([[s * 0.36, 0.58, -0.2], [s * 0.7, 0.75, -0.05], [s * 0.95, 0.95, 0.1]], 0.04, 0.15), ANT)
      .add(horn([[s * 0.55, 1.0, -0.15], [s * 0.85, 1.25, 0.05], [s * 1.05, 1.5, 0.05]], 0.035, 0.15), ANT)
      .add(horn([[s * 0.68, 1.42, -0.33], [s * 0.95, 1.72, -0.2], [s * 1.0, 2.0, -0.35]], 0.03, 0.15), ANT)
      .add(horn([[s * 0.45, 0.8, -0.18], [s * 0.4, 1.15, -0.45], [s * 0.3, 1.4, -0.7]], 0.03, 0.15), ANT);
    for (let i = 0; i < 4; i++) h.aim(cone(0.022, 0.12, 4), BONE, [s * 0.07, -0.16, 0.25 + i * 0.08], [0, -1, 0.1]);
  }
  h.build(head);
  const eyeGlow = glowSprite(0xff4040, 0.8, 0.8); eyeGlow.position.set(0, 0.08, 0.25); head.add(eyeGlow);
  const jaw = grp(head, 0, -0.14, 0.12);
  const jp = new PB().add(sph(0.12, 8, 6), BONE, [0, -0.03, 0.25], Z, [0.7, 0.4, 1.7]);
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) jp.aim(cone(0.02, 0.1, 4), BONE, [s * 0.05, 0.01, 0.15 + i * 0.08], [0, 1, 0]);
  jp.build(jaw);
  const arms = [1, -1].map((s) => {
    const sh = grp(torso, s * 0.55, 0.95, 0.42);
    const up = new PB().add(sph(0.15, 8, 6), SKIN2);
    seg(up, [0, 0, 0], [s * 0.08, -1.0, 0.05], 0.1, 0.08, SKIN);
    up.build(sh);
    const el = grp(sh, s * 0.08, -1.0, 0.05);
    const lo = new PB().add(sph(0.09, 7, 5), SKIN2);
    seg(lo, [0, 0, 0], [0, -0.95, 0.15], 0.075, 0.06, SKIN);
    lo.add(box(0.14, 0.18, 0.08), SKIN2, [0, -1.05, 0.17]);
    for (let f = 0; f < 4; f++) lo.add(horn([[(f - 1.5) * 0.04, -1.12, 0.18], [(f - 1.5) * 0.07, -1.45, 0.3], [(f - 1.5) * 0.08, -1.8, 0.55]], 0.03, 0.1), f % 2 ? CLAW : 0x2c241e);
    lo.build(el);
    return { sh, el, s };
  });
  const legs = [1, -1].map((s) => {
    const hip = grp(hips, s * 0.3, -0.05, 0);
    const lp = new PB();
    seg(lp, [0, 0, 0], [0, -0.6, 0.35], 0.15, 0.1, SKIN);
    lp.build(hip);
    const knee = grp(hip, 0, -0.6, 0.35);
    const kp = new PB();
    seg(kp, [0, 0, 0], [0, -0.6, -0.35], 0.09, 0.06, SKIN2);
    seg(kp, [0, -0.6, -0.35], [0, -1.0, -0.15], 0.06, 0.05, SKIN3);
    kp.add(box(0.16, 0.08, 0.3), SKIN3, [0, -1.02, -0.02]);
    for (let f = 0; f < 3; f++) kp.aim(crystal(0.03, 0.25, 4, 0.2), CLAW, [(f - 1) * 0.06, -1.04, 0.13], [0, -0.2, 1]);
    kp.build(knee);
    return { hip, knee, s };
  });
  outline(root, 200);
  const cast = caster(), move = mover();
  let air = 0;
  return {
    root, scale: 1.55,
    update(e, t, dt) {
      const ct = cast(e, dt), m = move(e, dt), ph = e.anim * 5;
      air = smooth(air, e.y > 0.25 ? 1 : 0, dt, 14);
      const howl = busy(e) && e.attack === 1;
      root.position.y = e.y;
      hips.position.y = 1.65 + Math.abs(Math.sin(ph)) * 0.08 * m - (busy(e) && e.attack === 0 && air < 0.5 ? 0.25 : 0);
      torso.rotation.x = 0.35 + 0.15 * m + (howl ? -0.55 : 0) + air * 0.3 + Math.sin(t * 1.3) * 0.03;
      // kedutan kepala yang tidak wajar
      const twitch = Math.sin(t * 13) > 0.92 ? Math.sin(t * 60) * 0.12 : 0;
      neck.rotation.x = howl ? -0.9 : -0.25 + Math.sin(t * 1.5) * 0.05;
      head.rotation.set(howl ? -0.5 : 0.1, Math.sin(t * 0.8) * 0.2, twitch);
      jaw.rotation.x = howl ? 0.85 + Math.sin(t * 30) * 0.08 : air > 0.2 ? 0.6 : 0.12 + Math.sin(t * 3) * 0.06;
      eyeGlow.scale.setScalar(busy(e) ? 1.2 + Math.sin(t * 18) * 0.25 : 0.8);
      for (const { sh, el, s } of arms) {
        if (air > 0.1) { sh.rotation.set(-1.9 * air, 0, s * 0.35); el.rotation.x = -0.4; }
        else if (howl) { sh.rotation.set(-0.6, 0, s * 1.4); el.rotation.x = -0.7 + Math.sin(t * 20) * 0.05; }
        else { sh.rotation.set(0.2 - Math.sin(ph) * s * 0.55 * m + Math.sin(t * 1.4 + s) * 0.05, 0, s * 0.12); el.rotation.x = -0.25 - Math.max(0, Math.sin(ph * s)) * 0.3 * m; }
      }
      for (const { hip, knee, s } of legs) {
        const sw = Math.sin(ph + (s > 0 ? 0 : PI));
        hip.rotation.x = -0.35 + sw * 0.55 * m - air * 0.6;
        knee.rotation.x = -Math.max(0, -sw) * 0.4 * m + air * 0.6;
      }
    },
  };
}

// =====================================================================================
/** Kesatria Surgawi: zirah putih-emas, helm bermahkota & lingkaran cahaya, sayap cahaya, jubah biru, pedang besar suci. */
function holyKnight(): BossRig {
  const root = new THREE.Group();
  const AR = 0xeef1f7, AR2 = 0xb7c0d2, AR3 = 0x7e889e, GOLD = 0xd9a83a, GOLDL = 0xffe08a, CLOTH = 0x2a3f96, CLOTH2 = 0x1b2a6a, LIGHT = 0xfff4c8, VIS = 0x9fe8ff;
  const hips = grp(root, 0, 1.25, 0);
  const torso = grp(hips, 0, 0.05, 0);
  const b = new PB()
    .add(gem(0.62, 1.15, 0.7), AR, [0, 0.7, 0.05])
    .add(gem(0.45, 0.85, 0.62), AR2, [0, 0.72, 0.2])
    .add(sph(0.42, 12, 9), AR, [0, 0.18, 0], Z, [1.15, 0.7, 0.9])
    .add(tor(0.45, 0.05, TAU, 20), GOLD, [0, 0.05, 0], [PI / 2, 0, 0])
    .add(gem(0.12, 0.42, 0.4), GOLDL, [0, 0.82, 0.48], Z, 1, "glow")
    .add(sheet([[-0.32, 0, 0.42], [0.32, 0, 0.42], [0.26, -0.95, 0.45], [0, -1.1, 0.5], [-0.26, -0.95, 0.45]]), CLOTH, [0, 0.05, 0])
    .add(sheet([[-0.2, -0.1, 0.44], [0.2, -0.1, 0.44], [0.1, -0.7, 0.47], [-0.1, -0.7, 0.47]]), GOLD, [0, 0.05, 0.01]);
  for (let i = 0; i < 5; i++) b.add(box(0.5 - i * 0.05, 0.05, 0.05), GOLD, [0, 1.05 - i * 0.16, 0.42 - i * 0.02]);
  for (const s of [1, -1]) {
    b.add(sph(0.36, 12, 9), AR, [s * 0.75, 1.2, 0], Z, [1.15, 0.8, 1.05])
      .add(tor(0.33, 0.04, PI, 14), GOLD, [s * 0.75, 1.18, 0], [PI / 2, 0, s > 0 ? 0 : PI])
      .aim(crystal(0.1, 0.55, 5, 0.25), GOLD, [s * 0.9, 1.45, 0], [s * 0.6, 1, 0]);
  }
  b.build(torso);
  const cape = grp(torso, 0, 1.3, -0.4);
  new PB().add(sheet([[-0.6, 0, 0], [0.6, 0, 0], [0.75, -1.8, -0.15], [0.3, -2.15, -0.2], [-0.2, -2.0, -0.2], [-0.75, -1.85, -0.15]]), CLOTH2)
    .add(sheet([[-0.62, 0.01, 0.01], [0.62, 0.01, 0.01], [0.6, -0.15, 0.0], [-0.6, -0.15, 0.0]]), GOLD).build(cape);
  const wings = [1, -1].map((s) => {
    const w = grp(torso, s * 0.3, 1.2, -0.42);
    const pb = new PB();
    for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 7; i++) {
      const u = i / 6, ang = 1.05 - u * 1.5, len = (2.1 - layer * 0.55) * (1 - 0.25 * u);
      pb.aim(shard(0.17, len, 0.25), layer ? GOLDL : LIGHT, [s * (0.15 + u * 0.95), 0.35 * Math.sin(u * PI), -layer * 0.05], [s * Math.cos(ang), Math.sin(ang), -0.15], 1, "glow");
    }
    pb.build(w);
    return { w, s };
  });
  const head = grp(torso, 0, 1.55, 0.05);
  const h = new PB()
    .add(sph(0.3, 14, 10), AR, [0, 0.05, 0], Z, [0.95, 1.1, 1.05])
    .add(box(0.36, 0.05, 0.05), VIS, [0, 0.05, 0.3], Z, 1, "glow")
    .add(box(0.05, 0.25, 0.05), VIS, [0, -0.05, 0.3], Z, 1, "glow")
    .add(box(0.06, 0.4, 0.55), GOLD, [0, 0.35, -0.05])
    .add(tor(0.3, 0.025, TAU, 20), GOLD, [0, -0.02, 0], [PI / 2, 0, 0]);
  for (const s of [1, -1]) h.aim(shard(0.08, 0.45, 0.3), GOLDL, [s * 0.25, 0.15, -0.05], [s * 0.6, 0.7, -0.4], 1, "glow");
  h.build(head);
  const halo = grp(head, 0, 0.55, -0.25);
  new PB().add(tor(0.42, 0.035, TAU, 32), GOLDL, Z, Z, 1, "glow").add(tor(0.32, 0.015, TAU, 32), LIGHT, Z, Z, 1, "glow").build(halo);
  halo.add(glowSprite(0xffe08a, 1.6, 0.4));
  const arms = [1, -1].map((s) => {
    const sh = grp(torso, s * 0.8, 1.1, 0.02);
    const up = new PB();
    seg(up, [0, 0, 0], [s * 0.05, -0.65, 0], 0.17, 0.15, AR2);
    up.add(tor(0.16, 0.03, TAU, 12), GOLD, [s * 0.04, -0.6, 0], [PI / 2, 0, 0]);
    up.build(sh);
    const el = grp(sh, s * 0.05, -0.65, 0);
    const lo = new PB();
    seg(lo, [0, 0, 0], [0, -0.6, 0.08], 0.16, 0.19, AR);
    lo.add(box(0.2, 0.2, 0.22), AR3, [0, -0.72, 0.1]).add(tor(0.19, 0.03, TAU, 12), GOLD, [0, -0.5, 0.06], [PI / 2, 0, 0]);
    lo.build(el);
    return { sh, el, s };
  });
  const sword = grp(arms[0]!.el, 0, -0.75, 0.12);
  new PB().add(cyl(0.05, 0.05, 0.5, 6), 0x5a3a22, [0, 0, 0]).add(box(0.85, 0.09, 0.12), GOLD, [0, 0.28, 0]).add(gem(0.1, 0.25, 0.6), 0x6fd8ff, [0, 0.28, 0.06], Z, 1, "glow")
    .add(sph(0.07, 6, 5), GOLD, [0, -0.28, 0])
    .add(box(0.22, 2.6, 0.06), LIGHT, [0, 1.62, 0], Z, 1, "glow")
    .aim(shard(0.16, 0.45, 0.35), LIGHT, [0, 2.92, 0], [0, 1, 0], 1, "glow")
    .add(box(0.08, 2.4, 0.08), GOLDL, [0, 1.55, 0], Z, 1, "glow").build(sword);
  sword.rotation.x = PI / 2;
  const legs = [1, -1].map((s) => {
    const hip = grp(hips, s * 0.3, -0.05, 0);
    const lp = new PB();
    seg(lp, [0, 0, 0], [0, -0.6, 0.05], 0.18, 0.15, AR2);
    lp.add(sph(0.13, 8, 6), GOLD, [0, -0.6, 0.12]);
    lp.build(hip);
    const knee = grp(hip, 0, -0.6, 0.05);
    const kp = new PB();
    seg(kp, [0, 0, 0], [0, -0.55, -0.02], 0.15, 0.13, AR);
    kp.add(box(0.24, 0.12, 0.42), AR3, [0, -0.6, 0.08]).add(box(0.2, 0.04, 0.2), GOLD, [0, -0.3, 0.12]);
    kp.build(knee);
    return { hip, knee, s };
  });
  outline(root, 200);
  const cast = caster(), move = mover();
  return {
    root, scale: 1.45,
    update(e, t, dt) {
      const ct = cast(e, dt), m = move(e, dt), ph = e.anim * 5.5;
      const judge = busy(e) && e.attack === 0, cross = busy(e) && e.attack === 1;
      root.position.y = e.y;
      hips.position.y = 1.25 + Math.abs(Math.sin(ph)) * 0.06 * m - (cross && ct > 0.3 ? 0.3 : 0);
      torso.rotation.x = 0.06 * m + (cross && ct > 0.3 ? 0.3 : 0) + (judge && ct > 0.7 ? 0.25 : 0);
      halo.rotation.z = t * (busy(e) ? 3 : 0.6);
      halo.scale.setScalar(busy(e) ? 1.25 : 1);
      cape.rotation.x = 0.1 + Math.sin(t * 2.2) * 0.06 + m * 0.25;
      for (const { w, s } of wings) { w.rotation.y = s * ((cross ? -0.35 : 0.25) + Math.sin(t * 1.8) * 0.08); w.rotation.z = s * (cross ? -0.35 : 0); }
      head.rotation.x = judge && ct < 0.7 ? -0.35 : Math.sin(t * 1.4) * 0.04;
      const [right, left] = arms;
      if (right) {
        if (judge) { const k = Math.min(1, ct / 0.7); right.sh.rotation.set(ct < 0.7 ? -3.0 * k : -3.0 + Math.min(1, (ct - 0.7) / 0.2) * 2.0, 0, 0.1); right.el.rotation.x = -0.1; }
        else if (cross) { right.sh.rotation.set(-0.6, 0, -0.35); right.el.rotation.x = -0.9; }
        else { right.sh.rotation.set(-0.3 - Math.sin(ph) * 0.3 * m, 0, 0.12); right.el.rotation.x = -0.8; }
      }
      if (left) {
        if (cross) { left.sh.rotation.set(-0.6, 0, 0.35); left.el.rotation.x = -0.9; }
        else if (judge) { left.sh.rotation.set(-0.4, 0, -0.5); left.el.rotation.x = -0.5; }
        else { left.sh.rotation.set(Math.sin(ph) * 0.35 * m, 0, -0.12); left.el.rotation.x = -0.3; }
      }
      sword.rotation.set(cross ? PI : PI / 2, 0, 0);
      for (const { hip, knee, s } of legs) {
        const sw = Math.sin(ph + (s > 0 ? 0 : PI));
        hip.rotation.x = sw * 0.5 * m - (cross && ct > 0.3 && s > 0 ? 0.9 : 0);
        knee.rotation.x = Math.max(0, -sw) * 0.65 * m + (cross && ct > 0.3 ? (s > 0 ? 0.9 : 1.4) : 0);
      }
    },
  };
}

// =====================================================================================
/** Kesatria Berkuda: kesatria berzirah di atas kuda putih berbaju zirah emas-merah, surai api emas, tombak & perisai. */
function cavalier(): BossRig {
  const root = new THREE.Group();
  const HORSE = 0xf2f2f5, HORSE2 = 0xcfd2da, BARD = 0xd9a83a, CLOTH = 0x8c1d2a, CLOTH2 = 0x5a121c, AR = 0x9aa2b4, AR2 = 0x5c6476, GOLDL = 0xffe08a, LIGHT = 0xfff4c8;
  const pivot = grp(root, 0, 1.15, -0.95); // poros kaki belakang (untuk berdiri dua kaki)
  const horse = grp(pivot, 0, 0.45, 0.95);
  const b = new PB()
    .add(sph(0.6, 16, 12), HORSE, [0, 0, -0.05], Z, [1, 0.95, 1.85])
    .add(sph(0.55, 12, 9), HORSE, [0, 0.12, 0.85], Z, [0.95, 1.05, 0.9])
    .add(sph(0.55, 12, 9), HORSE2, [0, 0.05, -0.85], Z, [1, 0.95, 0.9])
    .add(sheet([[-0.68, 0.25, 1.0], [-0.68, 0.25, -1.1], [-0.72, -0.6, -1.15], [-0.72, -0.7, 0.0], [-0.7, -0.6, 1.05]]), CLOTH)
    .add(sheet([[0.68, 0.25, 1.0], [0.68, 0.25, -1.1], [0.72, -0.6, -1.15], [0.72, -0.7, 0.0], [0.7, -0.6, 1.05]]), CLOTH)
    .add(box(1.42, 0.08, 2.1), BARD, [0, 0.28, -0.05])
    .add(box(0.7, 0.18, 0.8), CLOTH2, [0, 0.55, -0.15]);
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) b.add(box(0.03, 0.06, 0.4), BARD, [s * 0.73, -0.62 - (i % 2) * 0.06, 0.85 - i * 0.48]);
  for (const s of [1, -1]) b.add(gem(0.12, 0.3, 0.3), GOLDL, [s * 0.73, -0.1, -0.05], [0, 0, PI / 2], 1, "glow");
  b.build(horse);
  const neck = grp(horse, 0, 0.35, 1.15);
  const np = new PB();
  seg(np, [0, 0, 0], [0, 0.75, 0.4], 0.3, 0.22, HORSE);
  np.add(box(0.52, 0.5, 0.1), BARD, [0, 0.35, 0.32], [-0.5, 0, 0]);
  for (let i = 0; i < 8; i++) np.aim(crystal(0.08, 0.45 + (i % 2) * 0.2, 5, 0.25), i % 2 ? GOLDL : LIGHT, [0, 0.1 + i * 0.1, -0.12 + i * 0.05], [0, 0.6, -1], 1, "glow");
  np.build(neck);
  const head = grp(neck, 0, 0.8, 0.45);
  const h = new PB()
    .add(sph(0.25, 12, 9), HORSE, [0, 0, 0], Z, [0.9, 1, 1.05])
    .add(sph(0.18, 10, 8), HORSE2, [0, -0.12, 0.42], Z, [0.85, 0.75, 1.6])
    .add(box(0.3, 0.08, 0.6), BARD, [0, 0.13, 0.25], [0.25, 0, 0])
    .aim(crystal(0.05, 0.5, 5, 0.2), GOLDL, [0, 0.22, 0.38], [0, 0.7, 0.7], 1, "glow");
  for (const s of [1, -1]) {
    h.aim(cone(0.06, 0.2, 5), HORSE, [s * 0.12, 0.26, -0.05], [s * 0.2, 1, -0.2])
      .add(sph(0.04, 5, 4), 0x2a6aff, [s * 0.17, 0.05, 0.15], Z, 1, "glow");
  }
  h.build(head);
  const legs = ([[1, true], [-1, true], [1, false], [-1, false]] as const).map(([s, front]) => {
    const hip = grp(horse, s * 0.4, -0.25, front ? 0.85 : -0.95);
    const lp = new PB().add(sph(0.26, 10, 8), HORSE, [0, -0.05, 0], Z, [0.85, 1.25, 1.1]);
    seg(lp, [0, -0.15, 0], [0, -0.65, front ? 0.05 : -0.12], 0.2, 0.13, HORSE);
    lp.build(hip);
    const knee = grp(hip, 0, -0.65, front ? 0.05 : -0.12);
    const kp = new PB();
    seg(kp, [0, 0, 0], [0, -0.55, 0.03], 0.1, 0.09, HORSE2);
    kp.add(cyl(0.14, 0.17, 0.18, 8), BARD, [0, -0.6, 0.05]).aim(cone(0.15, 0.35, 6), LIGHT, [0, -0.42, -0.08], [0, -0.3, -1], 1, "glow");
    kp.build(knee);
    return { hip, knee, s, front };
  });
  const tail = grp(horse, 0, 0.25, -1.35);
  const tp = new PB();
  for (let i = 0; i < 6; i++) tp.aim(crystal(0.1, 0.9 + (i % 2) * 0.3, 5, 0.25), i % 2 ? GOLDL : LIGHT, [(i - 2.5) * 0.04, 0, 0], [(i - 2.5) * 0.1, -0.6, -1], 1, "glow");
  tp.build(tail);
  // Penunggang
  const rider = grp(horse, 0, 0.75, -0.1);
  const rp = new PB()
    .add(gem(0.42, 0.95, 0.75), AR, [0, 0.55, 0])
    .add(sph(0.3, 10, 8), AR2, [0, 0.05, 0], Z, [1.1, 0.7, 1])
    .add(sheet([[-0.25, 0.15, 0.3], [0.25, 0.15, 0.3], [0.2, -0.55, 0.35], [-0.2, -0.55, 0.35]]), CLOTH)
    .add(gem(0.1, 0.3, 0.4), GOLDL, [0, 0.7, 0.33], Z, 1, "glow");
  for (const s of [1, -1]) {
    rp.add(sph(0.26, 10, 8), AR, [s * 0.48, 0.9, 0], Z, [1.1, 0.8, 1]).add(tor(0.24, 0.03, PI, 12), BARD, [s * 0.48, 0.88, 0], [PI / 2, 0, s > 0 ? 0 : PI]);
    seg(rp, [s * 0.22, 0.0, 0], [s * 0.55, -0.35, 0.3], 0.13, 0.11, AR2);
    seg(rp, [s * 0.55, -0.35, 0.3], [s * 0.6, -0.85, 0.2], 0.1, 0.09, AR);
  }
  rp.build(rider);
  const rcape = grp(rider, 0, 0.95, -0.25);
  new PB().add(sheet([[-0.45, 0, 0], [0.45, 0, 0], [0.55, -1.2, -0.25], [0, -1.4, -0.3], [-0.55, -1.2, -0.25]]), CLOTH2).build(rcape);
  const rhead = grp(rider, 0, 1.2, 0.02);
  new PB().add(sph(0.22, 12, 9), AR, Z, Z, [0.95, 1.15, 1.05]).add(box(0.26, 0.035, 0.04), 0xffe9a8, [0, 0.02, 0.21], Z, 1, "glow")
    .add(box(0.05, 0.3, 0.42), BARD, [0, 0.26, -0.05])
    .aim(crystal(0.1, 0.7, 5, 0.3), CLOTH, [0, 0.35, -0.1], [0, 0.4, -1]).build(rhead);
  const rArms = [1, -1].map((s) => {
    const sh = grp(rider, s * 0.5, 0.82, 0.02);
    const pb = new PB();
    seg(pb, [0, 0, 0], [s * 0.05, -0.55, 0.1], 0.12, 0.11, AR2);
    seg(pb, [s * 0.05, -0.55, 0.1], [0, -0.75, 0.5], 0.11, 0.12, AR);
    pb.build(sh);
    return { sh, s };
  });
  const lance = grp(rArms[0]!.sh, 0, -0.75, 0.5);
  new PB().add(cyl(0.05, 0.05, 1.2, 6), 0x5a3a22, [0, 0, -0.2], [PI / 2, 0, 0])
    .add(cone(0.22, 0.4, 10), BARD, [0, 0, 0.45], [PI / 2, 0, 0])
    .add(cone(0.11, 3.0, 8), AR, [0, 0, 2.1], [PI / 2, 0, 0])
    .add(cone(0.05, 2.6, 6), GOLDL, [0, 0, 2.05], [PI / 2, 0, 0], 1, "glow").build(lance);
  const shield = grp(rArms[1]!.sh, -0.15, -0.6, 0.35);
  new PB().add(sheet([[-0.42, 0.5, 0], [0.42, 0.5, 0], [0.4, -0.2, 0], [0, -0.75, 0], [-0.4, -0.2, 0]]), CLOTH, Z, [0, PI / 2, 0])
    .add(sheet([[-0.46, 0.54, -0.01], [0.46, 0.54, -0.01], [0.44, -0.22, -0.01], [0, -0.82, -0.01], [-0.44, -0.22, -0.01]]), BARD, Z, [0, PI / 2, 0])
    .add(box(0.04, 0.7, 0.1), GOLDL, [-0.03, 0, 0], Z, 1, "glow").add(box(0.04, 0.1, 0.5), GOLDL, [-0.03, 0.15, 0], Z, 1, "glow").build(shield);
  outline(root, 200);
  const cast = caster(), move = mover();
  let rear = 0;
  return {
    root, scale: 1.4,
    update(e, t, dt) {
      const ct = cast(e, dt), m = move(e, dt);
      const charging = !!e.mv && e.mv.h === 0;
      const rain = busy(e) && e.attack === 1;
      const gallop = Math.max(m, charging ? 1.5 : 0);
      const ph = e.anim * (charging ? 3 : 5.5);
      rear = smooth(rear, rain && ct < 1.6 ? 1 : 0, dt, 5);
      root.position.y = e.y;
      pivot.rotation.x = -rear * 0.75;
      horse.position.y = 0.45 + Math.abs(Math.sin(ph)) * 0.18 * gallop;
      horse.rotation.x = Math.sin(ph * 2) * 0.04 * gallop;
      neck.rotation.x = (charging ? 0.35 : 0) + Math.sin(ph) * 0.1 * gallop - rear * 0.3;
      head.rotation.x = 0.35 + Math.sin(t * 1.5) * 0.05;
      tail.rotation.x = -0.2 + Math.sin(t * 3) * 0.15 - gallop * 0.3;
      rider.rotation.x = rear * 0.55 + (charging ? 0.25 : 0);
      rcape.rotation.x = 0.15 + gallop * 0.4 + Math.sin(t * 3) * 0.05;
      const [rA, lA] = rArms;
      if (rA) rA.sh.rotation.set(charging || (busy(e) && e.attack === 0) ? 0.25 : rain ? -2.2 : -0.1, 0, 0);
      lance.rotation.x = rain ? -0.8 : charging ? -0.12 : -0.45;
      if (lA) lA.sh.rotation.set(-0.3, 0, -0.2);
      for (const { hip, knee, s, front } of legs) {
        const off = (front ? 0 : 0.9) + (s > 0 ? 0 : 0.35);
        const sw = Math.sin(ph + off);
        if (front && rear > 0.05) { hip.rotation.x = -1.3 * rear + Math.sin(t * 9 + s) * 0.35 * rear; knee.rotation.x = 1.5 * rear; continue; }
        hip.rotation.x = sw * 0.6 * gallop + (front ? 0 : rear * 0.75);
        knee.rotation.x = (front ? Math.max(0, sw) : -Math.max(0, -sw)) * 0.9 * gallop;
      }
    },
  };
}

/** Urutan sama dengan MINI_BOSSES di rules.ts. */
export function buildMiniBosses(): BossRig[] {
  // Hantu Salju, Malaikat Maut & Wendigo memakai model HD baru (miniBossesHD.ts); model lama disimpan sebagai cadangan.
  // REVISI Lantai 1-25: Yeti, Yuki-Onna, Qalupalik & Wendigo memakai model HD baru (frostBosses.ts).
  // REVISI Lantai 26-50: Iblis Neraka (30), Banteng Neraka (35), Banaspati (40) & Kuyang (45) memakai model HD baru (volcanoBosses.ts).
  void snowWraith; void reaper; void wendigo; void yeti; void snowWraithHD; void demon; void bull;
  return [yetiHD(), yukiOnnaHD(), hellDemonHD(), hellBullHD(), reaperHD(), wendigoHD(), holyKnight(), cavalier(), qalupalikHD(), wendigoFrostHD(), banaspatiHD(), kuyangHD(),
    // REVISI v3 Lantai 51-75: 12 Ming (55) · 13 Sun Tzu (60) · 14 Guan Yu (70) · 15 Lu Bu (65)
    mingHD(), sunTzuHD(), guanYuHD(), luBuHD()];
}