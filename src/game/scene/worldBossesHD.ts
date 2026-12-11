// World Boss HD v2 — dirombak total: siluet lebih seram, detail lebih rapat (poligon halus), senjata yang benar-benar dipegang.
//  25  Cerberus Glasial        — anjing neraka es berkepala tiga: rahang menganga, taring berderet, kerah & rantai neraka.
//  50  Titan Obsidian Neraka    — raksasa iblis obsidian bertanduk, inti magma, PEDANG BESAR digenggam dengan benar.
//  75  Naga Bintang Mati        — naga sejati: jalan 4 kaki dengan sayap terlipat, terbang dengan sayap terbentang (Fase 2 terbang penuh).
//  100 Hakim Surgawi Bertudung  — dewa hakim bertudung tanpa wajah: timbangan keadilan emas & pedang vonis.
import * as THREE from "three";
import type { Enemy, Game } from "../engine";
import { PB, box, cone, crystal, cyl, gem, glowSprite, outline, sheet, sph, type V3 } from "./builders";
import { taper, lathe, plate, ring as hring } from "./heroKit";
import type { BossRig } from "./bosses";

const PI = Math.PI;
const TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
const grp = (parent: THREE.Object3D, x: number, y: number, z: number) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const ease = (v: number, target: number, k: number, dt: number) => v + (target - v) * (1 - Math.exp(-k * dt));
const ico = (r: number, d = 1) => new THREE.IcosahedronGeometry(r, d);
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
      s.air = ease(s.air, e.y > airAt ? 1 : 0, 6, dt);
      return walkAmt(e, dt, s.gait);
    },
  };
}
const isNuke = (e: Enemy) => e.attack === 7 && e.wind > 0;
/** Deretan taring di sepanjang rahang (atas: arah -Y, bawah: arah +Y). */
function fangs(pb: PB, n: number, w: number, y: number, z0: number, z1: number, len: number, dirY: number, col = 0xf3f0e6) {
  for (let i = 0; i < n; i++) {
    const u = i / Math.max(1, n - 1), z = z0 + (z1 - z0) * u, x = w * (1 - u * 0.55);
    const L = len * (i === 1 ? 1.9 : 1 - u * 0.35);
    for (const s of [1, -1]) pb.aim(cone(L * 0.22, L, 6), col, [s * x, y, z], [0, dirY, 0.12]);
  }
}
/** Rantai neraka: mata rantai bergantian orientasi di sepanjang kurva. */
function chain(pb: PB, pts: readonly V3[], links: number, r: number, col: number) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  for (let i = 0; i < links; i++) {
    const p = c.getPointAt(i / (links - 1)), tg = c.getTangentAt(i / (links - 1));
    const rot = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg));
    pb.add(hring(r, r * 0.28, TAU, 12), col, [p.x, p.y, p.z], [rot.x + (i % 2 ? 0 : 0), rot.y + (i % 2 ? PI / 2 : 0), rot.z], [1, 1.5, 1]);
  }
}

// =====================================================================================================
//  25 — CERBERUS GLASIAL (anjing neraka es berkepala tiga)
// =====================================================================================================
function cerberus(): BossRig {
  const root = new THREE.Group();
  const body = grp(root, 0, 0, 0);
  const FUR = 0x1b2436, FUR2 = 0x2b3a55, FUR3 = 0x43587a, FROST = 0xe8f8ff, ICE = 0x8fe2ff, GLOW = 0x7ff0ff, DARK = 0x0a0f18, GUM = 0x5a1626, IRON = 0x39424f, BONE = 0xdfe8f0;
  // badan berotot: dada lebar membungkuk ke depan, pinggang ramping, pinggul kuat
  const b = new PB()
    .add(taper([[0, 1.85, 0.95], [0, 1.9, 0.25], [0, 1.72, -0.5], [0, 1.6, -1.05]], 0.74, 0.48, 24, 18), FUR)
    .add(sph(0.85, 26, 18), FUR, [0, 1.8, 0.75], Z, [1.12, 1.05, 1.0])            // dada besar
    .add(sph(0.62, 22, 16), FUR2, [0, 1.38, 0.95], Z, [1.0, 0.9, 0.8])            // dada bawah
    .add(sph(0.56, 22, 16), FUR, [0, 1.6, -0.95], Z, [1.05, 1.0, 1.12])           // pinggul
    .add(taper([[0, 1.28, 0.55], [0, 1.18, -0.2], [0, 1.3, -0.8]], 0.4, 0.32, 14, 12), FUR2); // perut
  // otot bahu menonjol
  for (const s of [1, -1]) b.add(sph(0.45, 18, 14), FUR2, [s * 0.62, 1.95, 0.7], Z, [0.8, 1.0, 1.1]);
  // zirah tulang es di dada & punggung (pelat bertumpuk)
  for (let i = 0; i < 5; i++) b.add(plate([[-0.42 + i * 0.03, 0], [0.42 - i * 0.03, 0], [0.3 - i * 0.03, 0.22], [0, 0.3], [-0.3 + i * 0.03, 0.22]], 0.06, 0.02), i % 2 ? BONE : FROST, [0, 1.15 + i * 0.2, 1.62 - i * 0.07], [-0.55, 0, 0]);
  for (let i = 0; i < 7; i++) b.add(plate([[-0.38, 0], [0.38, 0], [0.2, 0.25], [-0.2, 0.25]], 0.05, 0.02), i % 2 ? FUR3 : BONE, [0, 2.48 - Math.abs(i - 2) * 0.05, 0.7 - i * 0.28], [-PI / 2 + 0.2, 0, 0]);
  // surai es bergerigi di sekeliling leher
  for (let r = 0; r < 2; r++) for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    b.aim(cone(0.12 - r * 0.03, 0.75 - r * 0.2, 5), (i + r) % 2 ? FROST : FUR3, [Math.cos(a) * (0.7 - r * 0.12), 1.95 + Math.sin(a) * 0.5, 1.0 - r * 0.25], [Math.cos(a) * 0.8, Math.sin(a) * 0.8 + 0.35, -0.6], 1, r ? "lit" : "lit");
  }
  // duri kristal es sepanjang tulang punggung (meninggi di bahu)
  for (let i = 0; i < 11; i++) {
    const h = 0.5 + Math.max(0, 4 - Math.abs(i - 2)) * 0.18;
    b.aim(crystal(0.15, h, 6, 0.2), i % 2 ? ICE : FROST, [0, 2.4 - i * 0.05, 0.9 - i * 0.22], [0, 1, -0.45], 1, i % 2 ? "glow" : "ice");
  }
  // sisi tubuh: kristal es kecil menembus bulu
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) b.aim(crystal(0.08, 0.35 + (i % 2) * 0.2, 5, 0.2), ICE, [s * 0.68, 1.75 - i * 0.05, 0.3 - i * 0.35], [s, 0.6, -0.3], 1, "glow");
  // inti es bercahaya di dada (jantung beku)
  b.add(gem(0.24, 0.62, 0.5), GLOW, [0, 1.55, 1.68], [0.3, 0, 0], 1, "glow");
  b.build(body);
  body.add(at(glowSprite(GLOW, 1.6, 0.55), 0, 1.55, 1.75));
  // leher & kerah besi berduri dengan rantai neraka terputus
  const headBase: V3[] = [[-1.1, 2.35, 1.55], [0, 2.75, 1.95], [1.1, 2.35, 1.55]];
  const nk = new PB();
  headBase.forEach((h, i) => {
    const mid: V3 = [h[0] * 0.72, (1.9 + h[1]) / 2 + 0.12, (1.05 + h[2]) / 2 + 0.05];
    nk.add(taper([[h[0] * 0.3, 1.85, 1.0], mid, [h[0], h[1] - 0.08, h[2] - 0.12]], 0.42, 0.3, 14, 14), i === 1 ? FUR : FUR2);
    for (let k = 0; k < 5; k++) nk.aim(cone(0.09, 0.42, 5), k % 2 ? FROST : FUR3, [h[0] * (0.42 + k * 0.13), 2.05 + k * 0.13 + (i === 1 ? k * 0.06 : 0), 1.1 + k * 0.12], [h[0] * 0.4, 0.7, -1]);
    // kerah besi
    const cx = mid[0], cy = mid[1], cz = mid[2];
    nk.add(hring(0.4, 0.07, TAU, 24), IRON, [cx, cy, cz], [0.9, h[0] * 0.5, 0]);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; nk.aim(cone(0.05, 0.22, 4), 0xbfc9d6, [cx + Math.cos(a) * 0.42, cy + Math.sin(a) * 0.3, cz + Math.sin(a) * 0.1], [Math.cos(a), Math.sin(a), 0.2]); }
    chain(nk, [[cx, cy - 0.35, cz], [cx + h[0] * 0.2 + 0.05, cy - 0.85, cz - 0.15], [cx + h[0] * 0.25 + 0.1, cy - 1.15, cz - 0.05]], 7, 0.07, IRON);
  });
  nk.build(body);
  // tiga kepala serigala neraka: tengkorak tulang es, moncong panjang, rahang menganga penuh taring
  const heads = headBase.map((h, i) => {
    const head = grp(body, h[0], h[1], h[2]);
    head.rotation.y = (i - 1) * 0.35;
    const hp = new PB()
      .add(sph(0.38, 22, 16), FUR, [0, 0, 0], Z, [1.0, 0.85, 1.12])
      .add(taper([[0, -0.02, 0.2], [0, -0.06, 0.58], [0, -0.08, 0.9]], 0.26, 0.15, 14, 12), FUR2)  // moncong
      .add(sph(0.08, 12, 10), DARK, [0, -0.04, 0.96])                                            // hidung
      .add(plate([[-0.3, 0], [0.3, 0], [0.22, 0.4], [0, 0.62], [-0.22, 0.4]], 0.06, 0.02), BONE, [0, 0.12, 0.36], [-1.25, 0, 0]) // topeng tulang dahi
      .add(box(0.52, 0.09, 0.18), FUR3, [0, 0.17, 0.3], [-0.35, 0, 0]);                          // alis menukik (marah)
    // mata celah bercahaya + kerutan moncong
    for (const s of [1, -1]) {
      hp.add(box(0.13, 0.04, 0.05), GLOW, [s * 0.15, 0.09, 0.37], [0, s * 0.25, s * -0.35], 1, "glow")
        .add(sph(0.035, 8, 6), 0xffffff, [s * 0.15, 0.09, 0.4], Z, 1, "glow");
      for (let k = 0; k < 3; k++) hp.add(box(0.12, 0.02, 0.02), DARK, [s * 0.12, 0.06 - k * 0.03, 0.62 + k * 0.06], [0.3, s * 0.4, 0]);
      // telinga runcing ke belakang + tanduk es
      hp.aim(cone(0.13, 0.5, 6), FUR, [s * 0.2, 0.25, -0.08], [s * 0.3, 0.8, -0.7])
        .aim(crystal(0.08, 0.6, 5, 0.25), ICE, [s * 0.16, 0.24, 0.1], [s * 0.5, 0.6, -0.8], 1, "ice");
    }
    fangs(hp, 5, 0.13, -0.15, 0.82, 0.38, 0.17, -1);
    for (let c = 0; c < 4; c++) hp.aim(crystal(0.07, 0.42 + (c % 2) * 0.22, 5, 0.2), c % 2 ? ICE : FROST, [(c - 1.5) * 0.13, 0.22, -0.25], [(c - 1.5) * 0.3, 0.7, -1], 1, c % 2 ? "glow" : "ice");
    hp.build(head);
    const jaw = grp(head, 0, -0.17, 0.14);
    const jp = new PB().add(taper([[0, 0, 0], [0, -0.03, 0.42], [0, -0.05, 0.7]], 0.19, 0.11, 12, 10), FUR2)
      .add(box(0.2, 0.05, 0.56), GUM, [0, 0.06, 0.32])              // lidah/gusi merah gelap
      .add(sph(0.08, 10, 8), GUM, [0, 0.0, 0.05]);
    fangs(jp, 5, 0.11, 0.06, 0.66, 0.2, 0.15, 1);
    jp.build(jaw);
    head.add(at(glowSprite(GLOW, 0.8, 0.6), 0, 0.09, 0.42));
    const breath = at(glowSprite(0xd6faff, 1.4, 0), 0, -0.15, 1.1);
    head.add(breath);
    return { head, jaw, i, breath };
  });
  // kaki digitigrade berotot dengan cakar es besar
  const legs = ([[1, true], [-1, true], [1, false], [-1, false]] as const).map(([s, front]) => {
    const hip = grp(body, s * 0.55, 1.55, front ? 0.78 : -0.95);
    const kneeY = front ? -0.8 : -0.62, kneeZ = front ? 0.05 : -0.26;
    const up = new PB();
    if (front) up.add(taper([[0, 0.2, 0], [s * 0.04, -0.38, 0.05], [0, kneeY, kneeZ]], 0.32, 0.17, 12, 12), FUR);
    else up.add(taper([[0, 0.25, 0.18], [0, -0.22, 0.0], [0, kneeY, kneeZ]], 0.42, 0.18, 12, 12), FUR);
    up.add(plate([[-0.18, 0], [0.18, 0], [0.12, 0.35], [-0.12, 0.35]], 0.05, 0.015), BONE, [s * 0.24, -0.05, 0.08], [0, s * 1.3, 0])
      .aim(crystal(0.08, 0.4, 5, 0.2), ICE, [s * 0.28, 0.0, -0.05], [s, 0.6, -0.4], 1, "ice").build(hip);
    const knee = grp(hip, 0, kneeY, kneeZ);
    const kp = new PB();
    if (front) kp.add(taper([[0, 0, 0], [0, -0.34, 0.03], [0, -0.62, 0.06]], 0.17, 0.11, 10, 10), FUR2);
    else kp.add(taper([[0, 0, 0], [0, -0.4, 0.26], [0, -0.82, 0.22]], 0.18, 0.11, 10, 10), FUR2);
    const py = front ? -0.68 : -0.87, pz = front ? 0.16 : 0.32;
    kp.add(sph(0.2, 14, 12), FUR, [0, py, pz], Z, [1.15, 0.55, 1.45]);
    for (let c = 0; c < 4; c++) kp.aim(cone(0.045, 0.32, 6), 0xf4fbff, [(c - 1.5) * 0.09, py - 0.02, pz + 0.25], [0, -0.5, 1]);
    kp.build(knee);
    return { hip, knee, s, front };
  });
  // ekor berduri kristal (cambuk es)
  const tail = grp(body, 0, 1.75, -1.4);
  const tp = new PB().add(taper([[0, 0, 0], [0, 0.4, -0.6], [0, 0.3, -1.25], [0, 0.6, -1.8]], 0.2, 0.06, 18, 12), FUR);
  for (let i = 0; i < 7; i++) tp.aim(crystal(0.09, 0.45 + (i % 2) * 0.15, 5, 0.25), i % 2 ? ICE : FROST, [0, 0.33 + (i % 2) * 0.1, -0.3 - i * 0.22], [0, 1, -0.6], 1, i % 2 ? "glow" : "ice");
  tp.aim(crystal(0.16, 0.8, 6, 0.3), GLOW, [0, 0.6, -1.8], [0, 0.4, -1], 1, "glow");
  tp.build(tail);
  // badai es mengorbit + kabut dingin di kaki
  const aura = grp(root, 0, 2.2, 0);
  const ap = new PB();
  for (let i = 0; i < 14; i++) ap.aim(crystal(0.1, 0.65, 5, 0.3), i % 2 ? GLOW : FROST, [Math.cos((i * TAU) / 14) * 2.8, Math.sin(i * 1.7) * 0.5, Math.sin((i * TAU) / 14) * 2.8], [0, 1, 0], 1, "glow");
  ap.build(aura);
  root.add(at(glowSprite(0xbfefff, 5, 0.25), 0, 0.4, 0));
  outline(root, 500);
  const st = rigState();
  return {
    root, scale: 2.6,
    update(e, t, dt) {
      const m = st.tick(e, dt), { w, castT, air } = st.s, busy = w > 0.2, a = e.attack, ph = e.anim * 6;
      root.position.y = e.y;
      const crouch = busy && a === 2 && air < 0.2 ? Math.min(1, castT / 0.5) : 0;
      body.position.y = Math.sin(t * 2) * 0.05 - crouch * 0.35 + Math.abs(Math.sin(ph)) * 0.07 * m;
      body.rotation.x = e.staggerT > 0 ? 0.2 : air > 0.1 ? -0.25 * air : busy && (a === 4 || isNuke(e)) ? -0.3 * w : busy && a === 3 ? 0.14 : 0.05;
      body.scale.setScalar(e.phase === 2 ? 1.08 : 1);
      aura.rotation.y = t * (e.phase === 2 ? 1.6 : 0.5);
      aura.scale.setScalar(e.phase === 2 ? 1.3 : 1);
      tail.rotation.y = Math.sin(t * 2.4 + ph * 0.5) * (0.35 + m * 0.2);
      tail.rotation.x = -0.15 + air * 0.4 + (busy ? -0.2 : 0);
      legs.forEach(({ hip, knee, s, front }) => {
        const sw = Math.sin(ph + (front ? 0 : PI) + (s > 0 ? 0 : PI));
        if (air > 0.1) { hip.rotation.x = (front ? -1.0 : 0.95) * air; knee.rotation.x = (front ? 0.5 : -0.4) * air; return; }
        hip.rotation.x = sw * 0.5 * m - crouch * (front ? -0.35 : 0.45);
        knee.rotation.x = (front ? Math.max(0, -sw) * 0.7 : -Math.max(0, sw) * 0.6) * m + crouch * (front ? -0.4 : 0.6);
      });
      heads.forEach(({ head, jaw, i, breath }) => {
        // 0 napas bergantian · 1/4/nuke melolong · lainnya menggeram & mengendus
        const br = busy && a === 0 && castT > 0.6 + i * 0.3 && castT < 1.8 + i * 0.3;
        const howl = busy && (a === 4 || a === 1 || isNuke(e));
        const rx = howl ? -0.8 : br ? 0.15 : Math.sin(t * 2.1 + i * 1.3) * 0.08 - w * 0.15 + 0.12;
        head.rotation.x = ease(head.rotation.x, rx, 10, dt);
        head.rotation.y = ease(head.rotation.y, (i - 1) * 0.35 + Math.sin(t * 1.3 + i * 2) * 0.18 + (br ? (i - 1) * 0.3 : 0), 6, dt);
        jaw.rotation.x = ease(jaw.rotation.x, br || howl ? 0.85 : 0.22 + w * 0.4 + Math.max(0, Math.sin(t * 3 + i)) * 0.1, 14, dt);
        (breath.material as THREE.SpriteMaterial).opacity = ease((breath.material as THREE.SpriteMaterial).opacity, br ? 0.9 : 0.12 + Math.max(0, Math.sin(t * 1.7 + i * 2)) * 0.15, 10, dt);
        breath.scale.setScalar(br ? 2.4 : 1.0);
      });
    },
  };
}

// =====================================================================================================
//  50 — TITAN OBSIDIAN NERAKA (raksasa iblis obsidian & pedang besar magma)
// =====================================================================================================
function golem(): BossRig {
  const root = new THREE.Group();
  const OB = 0x16121a, OB2 = 0x2c2530, OB3 = 0x4a3e48, EDGE = 0x7a6a78, LAVA = 0xff4a12, HOT = 0xffc04a, BONE = 0xe6dccb;
  const hipsG = grp(root, 0, 2.0, 0);
  const torso = grp(hipsG, 0, 0.15, 0);
  // badan berbentuk V: dada sangat lebar, pinggang sempit — dari pelat obsidian bersudut tajam
  const tb = new PB()
    .add(ico(1, 1), OB, [0, 1.25, -0.1], Z, [1.55, 1.2, 1.0])
    .add(ico(0.62, 1), OB2, [0, 0.3, 0], Z, [1.0, 0.85, 0.82])
    .add(sph(0.38, 20, 16), LAVA, [0, 1.15, 0.62], Z, 1, "glow")        // inti magma terbuka di dada
    .add(sph(0.2, 16, 12), HOT, [0, 1.15, 0.85], Z, 1, "glow");
  // pelat dada bersudut mengapit rongga inti
  for (const s of [1, -1]) {
    tb.add(plate([[0, 0], [0.85, 0.15], [0.95, 0.75], [0.35, 0.95], [0.12, 0.55]], 0.16, 0.03), OB2, [s * 0.2, 0.85, 0.72], [0, s > 0 ? -0.35 : PI + 0.35, 0]);
    tb.add(plate([[0, 0], [0.7, 0.05], [0.55, 0.45], [0.1, 0.35]], 0.12, 0.02), OB3, [s * 0.15, 0.25, 0.62], [0.2, s > 0 ? -0.3 : PI + 0.3, 0]);
    // urat magma bercabang di dada & perut
    for (let i = 0; i < 4; i++) tb.add(box(0.045, 0.45 - i * 0.06, 0.04), LAVA, [s * (0.5 + i * 0.15), 1.25 - i * 0.18, 0.78 - i * 0.05], [0.2, 0, s * (0.5 + i * 0.25)], 1, "glow");
  }
  // rusuk obsidian yang mengurung inti magma
  for (let r = 0; r < 4; r++) for (const s of [1, -1]) tb.add(hring(0.58 - r * 0.04, 0.07, 1.4, 24), r % 2 ? OB2 : OB3, [s * 0.05, 0.75 + r * 0.22, 0.42], [PI / 2, 0, s > 0 ? -0.15 : PI + 0.15]);
  // pundak raksasa berlapis + duri obsidian/kristal magma
  for (const s of [1, -1]) {
    tb.add(ico(0.7, 1), OB2, [s * 1.4, 1.75, 0], Z, [1.15, 0.85, 1.05])
      .add(plate([[-0.7, 0], [0.7, 0], [0.55, 0.45], [-0.55, 0.45]], 0.12, 0.03), OB3, [s * 1.45, 1.9, 0.15], [-0.4, 0, s * -0.45]);
    for (let i = 0; i < 5; i++) tb.aim(crystal(0.17, 0.8 + i * 0.22, 6, 0.15), i === 2 ? LAVA : i % 2 ? OB3 : OB, [s * (1.2 + i * 0.13), 2.1, -0.25 + (i % 2) * 0.22], [s * (0.3 + i * 0.25), 1, -0.25], 1, i === 2 ? "glow" : "lit");
  }
  // punggung: sirip kristal obsidian bercahaya
  for (let i = 0; i < 7; i++) tb.aim(crystal(0.22, 1.2 + (i % 2) * 0.6, 6, 0.15), i % 3 === 1 ? LAVA : OB, [(i % 2 ? 0.38 : -0.38), 1.3 + i * 0.12, -0.9], [(i % 2 ? 0.3 : -0.3), 0.8, -1], 1, i % 3 === 1 ? "glow" : "lit");
  // sabuk tengkorak & cawat rantai
  tb.add(hring(0.72, 0.1, TAU, 30), OB3, [0, -0.1, 0], [PI / 2, 0, 0], [1.05, 0.85, 1]);
  for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; tb.add(sph(0.12, 10, 8), BONE, [Math.sin(a) * 0.74, -0.1, Math.cos(a) * 0.62], Z, [1, 1.1, 0.8]).add(box(0.03, 0.03, 0.03), LAVA, [Math.sin(a) * 0.8, -0.08, Math.cos(a) * 0.68], Z, 1, "glow"); }
  for (const s of [1, -1]) tb.add(plate([[-0.32, 0], [0.32, 0], [0.22, -0.9], [0, -1.05], [-0.22, -0.9]], 0.08, 0.02), OB2, [s * 0.38, -0.15, 0.5], [0.12, 0, 0]);
  tb.build(torso);
  torso.add(at(glowSprite(LAVA, 3.4, 0.6), 0, 1.15, 0.7));
  // kepala iblis: tengkorak obsidian, tanduk melengkung besar, mahkota api, mata menyala, rahang bertaring
  const head = grp(torso, 0, 2.1, 0.4);
  const hp = new PB()
    .add(ico(0.42, 1), OB, [0, 0.05, 0], Z, [1.0, 0.95, 1.05])
    .add(plate([[-0.38, 0], [0.38, 0], [0.3, 0.18], [0, 0.1], [-0.3, 0.18]], 0.16, 0.03), OB3, [0, 0.12, 0.36], [-0.1, 0, 0]) // alis menukik
    .add(box(0.17, 0.05, 0.05), LAVA, [0.15, 0.07, 0.4], [0, 0, -0.3], 1, "glow").add(box(0.17, 0.05, 0.05), LAVA, [-0.15, 0.07, 0.4], [0, 0, 0.3], 1, "glow")
    .add(sph(0.05, 8, 6), HOT, [0.15, 0.07, 0.43], Z, 1, "glow").add(sph(0.05, 8, 6), HOT, [-0.15, 0.07, 0.43], Z, 1, "glow");
  for (const s of [1, -1]) {
    hp.add(taper([[s * 0.28, 0.2, 0], [s * 0.72, 0.42, -0.1], [s * 0.95, 0.9, -0.3], [s * 0.82, 1.4, -0.55], [s * 0.55, 1.6, -0.5]], 0.14, 0.02, 20, 10), EDGE);
    for (let k = 0; k < 3; k++) hp.add(hring(0.12 - k * 0.025, 0.02, TAU, 12), 0xb8a070, [s * (0.5 + k * 0.17), 0.36 + k * 0.2, -0.1 - k * 0.08], [0.6, s * 0.6, 0]);
  }
  // mahkota api di atas kepala
  for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; hp.aim(cone(0.07, 0.45 + (i === 3 ? 0.35 : 0), 6), i % 2 ? HOT : LAVA, [Math.sin(a) * 0.3, 0.38, Math.cos(a) * 0.12 - 0.05], [Math.sin(a) * 0.4, 1, -0.2], 1, "glow"); }
  hp.build(head);
  head.add(at(glowSprite(HOT, 1.4, 0.55), 0, 0.6, 0));
  const jaw = grp(head, 0, -0.17, 0.05);
  const jp = new PB().add(box(0.5, 0.14, 0.42), OB2, [0, -0.05, 0.18]).add(box(0.34, 0.04, 0.3), LAVA, [0, 0.03, 0.2], Z, 1, "glow");
  fangs(jp, 4, 0.16, 0.04, 0.36, 0.12, 0.14, 1, BONE);
  jp.build(jaw);
  // lengan: bahu → siku → kepalan. Tangan kanan MENGGENGGAM gagang pedang (gagang menembus kepalan).
  const arms = [1, -1].map((s) => {
    const sh = grp(torso, s * 1.5, 1.6, 0);
    new PB().add(taper([[0, 0, 0], [s * 0.08, -0.55, 0], [s * 0.1, -1.05, 0.05]], 0.42, 0.32, 12, 12), OB)
      .add(plate([[-0.3, 0], [0.3, 0], [0.25, -0.6], [-0.25, -0.6]], 0.08, 0.02), OB3, [s * 0.32, -0.3, 0.05], [0, s * PI / 2, 0])
      .add(box(0.05, 0.6, 0.05), LAVA, [s * 0.26, -0.5, 0.22], [0, 0, s * 0.1], 1, "glow").build(sh);
    const el = grp(sh, s * 0.1, -1.1, 0.05);
    const ep = new PB().add(taper([[0, 0, 0], [0, -0.5, 0.05], [0, -0.92, 0.08]], 0.34, 0.42, 12, 12), OB2)
      .add(box(0.05, 0.65, 0.05), LAVA, [s * 0.3, -0.48, 0.18], Z, 1, "glow");
    for (let i = 0; i < 3; i++) ep.aim(crystal(0.1, 0.5, 5, 0.15), OB3, [s * 0.32, -0.25 - i * 0.24, -0.15], [s, 0.2, -0.5]);
    ep.build(el);
    const hand = grp(el, 0, -1.15, 0.12);
    const hpb = new PB().add(ico(0.36, 1), OB, [0, 0, 0], Z, [1.0, 0.95, 1.05]);
    for (let f = 0; f < 4; f++) hpb.add(ico(0.1, 0), OB3, [(f - 1.5) * 0.15, -0.12, 0.3], Z, [1, 1, 1.3]);  // ruas jari melingkar
    hpb.aim(cone(0.08, 0.25, 5), OB3, [-s * 0.3, 0.05, 0.2], [0, -0.2, 1]); // ibu jari
    hpb.build(hand);
    return { sh, el, hand, s };
  });
  // PEDANG BESAR OBSIDIAN (sumbu bilah = +Z tangan; gagang tepat di kepalan, bilah ke depan)
  const sword = grp(arms[0]!.hand, 0, -0.02, 0);
  const SL = 3.9;
  const sp = new PB()
    .add(cyl(0.085, 0.095, 1.25, 12), 0x3a2a22, [0, 0, 0.05], [PI / 2, 0, 0])                // gagang dibungkus kulit
    .add(ico(0.16, 1), EDGE, [0, 0, -0.62])                                                   // pommel
    .add(sph(0.08, 10, 8), LAVA, [0, 0, -0.7], Z, 1, "glow")
    .add(plate([[-0.75, 0], [-0.3, 0.12], [0, 0.04], [0.3, 0.12], [0.75, 0], [0.55, 0.22], [0, 0.18], [-0.55, 0.22]], 0.2, 0.03), OB3, [0, 0, 0.62], [-PI / 2, 0, 0]) // pelindung tangan bertanduk
    .add(ico(0.14, 1), LAVA, [0, 0, 0.68], Z, 1, "glow");
  // bilah lebar bergerigi (obsidian) dengan tepi magma & alur rune
  const bladePts: [number, number][] = [[-0.36, 0], [0.36, 0], [0.42, SL * 0.35], [0.5, SL * 0.4], [0.38, SL * 0.55], [0.44, SL * 0.7], [0.18, SL], [0, SL * 1.08], [-0.18, SL], [-0.44, SL * 0.7], [-0.38, SL * 0.55], [-0.5, SL * 0.4], [-0.42, SL * 0.35]];
  sp.add(plate(bladePts, 0.14, 0.03), OB, [0, 0, 0.75], [PI / 2, 0, 0])
    .add(plate(bladePts.map(([x, y]) => [x * 1.08, y * 1.01 - 0.02] as [number, number]), 0.06, 0), LAVA, [0, 0, 0.75], [PI / 2, 0, 0], 1, "glow")
    .add(plate([[-0.06, 0.25], [0.06, 0.25], [0.07, SL * 0.85], [0, SL * 0.95], [-0.07, SL * 0.85]], 0.18, 0), HOT, [0, 0, 0.75], [PI / 2, 0, 0], 1, "glow");
  for (let i = 0; i < 5; i++) sp.add(box(0.22, 0.2, 0.04), OB3, [0, 0, 1.2 + i * 0.6], [0, 0, PI / 4]);
  sp.build(sword);
  const swordGlow = at(glowSprite(LAVA, 2.4, 0.5), 0, 0, 2.8); sword.add(swordGlow);
  // kaki tebal: pinggul → lutut → telapak basalt bercakar
  const legs = [1, -1].map((s) => {
    const hip = grp(hipsG, s * 0.62, -0.05, 0);
    new PB().add(taper([[0, 0, 0], [s * 0.05, -0.45, 0.05], [0, -0.85, 0.05]], 0.46, 0.34, 12, 12), OB)
      .add(box(0.05, 0.55, 0.05), LAVA, [s * 0.32, -0.4, 0.2], Z, 1, "glow").add(ico(0.4, 1), OB2, [s * 0.16, -0.1, 0.16]).build(hip);
    const knee = grp(hip, 0, -0.88, 0.05);
    new PB().add(ico(0.33, 1), OB3, [0, 0, 0.14]).aim(crystal(0.1, 0.45, 5, 0.2), OB3, [0, 0.05, 0.38], [0, 0.3, 1])
      .add(taper([[0, 0, 0], [0, -0.48, -0.02], [0, -0.78, 0]], 0.33, 0.4, 12, 12), OB)
      .add(ico(0.45, 1), OB2, [0, -0.85, 0.18], Z, [1.0, 0.45, 1.3])
      .aim(cone(0.08, 0.32, 5), EDGE, [0.22, -0.88, 0.7], [0, -0.2, 1]).aim(cone(0.08, 0.32, 5), EDGE, [-0.22, -0.88, 0.7], [0, -0.2, 1]).aim(cone(0.08, 0.32, 5), EDGE, [0, -0.88, 0.75], [0, -0.2, 1])
      .build(knee);
    return { hip, knee, s };
  });
  const embers = grp(root, 0, 2.8, 0);
  const em = new PB();
  for (let i = 0; i < 18; i++) em.add(gem(0.1, 0.3, 0.6), i % 2 ? HOT : LAVA, [Math.cos((i * TAU) / 18) * (2.7 + (i % 3) * 0.3), Math.sin(i * 1.9) * 1.2, Math.sin((i * TAU) / 18) * (2.7 + (i % 3) * 0.3)], [i, i * 2, 0], 1, "glow");
  em.build(embers);
  outline(root, 400);
  const st = rigState();
  return {
    root, scale: 2.4,
    update(e, t, dt) {
      const m = st.tick(e, dt), { w, castT, air } = st.s, busy = w > 0.2, a = e.attack, ph = e.anim * 4.2;
      root.position.y = e.y + (e.staggerT > 0 ? -0.4 : 0);
      hipsG.position.y = 2.0 + Math.abs(Math.sin(ph)) * 0.12 * m - (busy && a === 4 ? 0.3 : 0);
      const slam = busy && a === 0 ? (castT < 1.0 ? -0.2 : 0.5) : 0;
      torso.rotation.x = ease(torso.rotation.x, 0.22 + slam + (busy && (a === 1 || isNuke(e)) ? -0.35 : 0) + Math.sin(t * 1.4) * 0.03, 8, dt);
      torso.rotation.z = Math.sin(ph) * 0.06 * m;
      torso.rotation.y = ease(torso.rotation.y, busy && a === 2 ? (castT < 0.9 ? -0.9 : 0.9) : 0, busy && a === 2 && castT >= 0.9 ? 14 : 6, dt);
      embers.rotation.y = t * (e.phase === 2 ? 1.4 : 0.45);
      embers.scale.setScalar(e.phase === 2 ? 1.25 : 1);
      head.rotation.x = ease(head.rotation.x, busy && (a === 1 || isNuke(e)) ? -0.55 : -0.15 + Math.sin(t * 0.9) * 0.05, 8, dt);
      head.rotation.y = Math.sin(t * 0.7) * 0.15;
      jaw.rotation.x = ease(jaw.rotation.x, busy ? 0.6 : 0.1 + Math.sin(t * 2) * 0.05, 10, dt);
      legs.forEach(({ hip, knee, s }) => {
        const sw = Math.sin(ph + (s > 0 ? 0 : PI));
        hip.rotation.x = air > 0.1 ? -0.8 * air : sw * 0.5 * m - 0.25 + (busy && a === 4 && s > 0 ? -0.6 : 0);
        knee.rotation.x = air > 0.1 ? 1.1 * air : Math.max(0, -sw) * 0.7 * m + 0.25;
      });
      const [R, L] = arms as [typeof arms[0], typeof arms[0]];
      const sw = Math.sin(ph) * 0.35 * m;
      // pose dasar: pedang dipegang di depan-bawah (siap menyerang), tangan kiri mengepal
      let rx = -0.55 + sw * 0.4, rz = 0.12, re = -0.75, ry = 0, lx = -sw - 0.2, lz = -0.15, le = -0.4;
      if (busy && a === 0) {
        // tebasan vertikal dua tangan: angkat tinggi ke belakang lalu banting ke depan
        const k = castT < 1.0 ? Math.min(1, castT / 0.9) : Math.max(0, 1 - (castT - 1.0) / 0.2);
        rx = -3.0 * k - 0.2 * (1 - k); re = -0.3; lx = rx + 0.1; lz = -0.55; le = -0.9;
      } else if (busy && (a === 1 || isNuke(e))) { rx = -2.9; rz = 0.4; re = -0.1; lx = -2.8; lz = -0.45; le = -0.2; }
      else if (busy && a === 2) { rx = -1.45; rz = 0.25; re = -0.35; ry = castT < 0.9 ? 0.7 : -0.6; lx = -0.9; lz = -0.6; }
      else if (air > 0.1 || (busy && a === 3)) { const k = Math.max(air, 0.6); rx = -2.7 * k; rz = 0.4; re = -0.2; lx = -2.6 * k; lz = -0.5; le = -0.3; }
      else if (busy && a === 4) { rx = -0.3 + Math.sin(t * 9) * 0.25; re = -1.2; lx = -1.6 + Math.sin(t * 9 + PI) * 1.0; le = -1.2; }
      R.sh.rotation.set(ease(R.sh.rotation.x, rx, 10, dt), ease(R.sh.rotation.y, ry, 10, dt), rz);
      L.sh.rotation.set(ease(L.sh.rotation.x, lx, 10, dt), 0, lz);
      R.el.rotation.x = ease(R.el.rotation.x, re, 10, dt); L.el.rotation.x = ease(L.el.rotation.x, le, 10, dt);
      // pergelangan menjaga bilah tetap mengarah ke depan saat siku menekuk
      R.hand.rotation.x = ease(R.hand.rotation.x, busy && a === 0 && castT >= 1.0 ? 0.35 : 0.55, 10, dt);
      (swordGlow.material as THREE.SpriteMaterial).opacity = busy ? 0.85 : 0.45 + Math.sin(t * 4) * 0.1;
    },
  };
}

// =====================================================================================================
//  75 — NAGA BINTANG MATI (naga sejati: 4 kaki di darat, sayap terlipat · terbang penuh di Fase 2)
// =====================================================================================================
function voidDragon(): BossRig {
  const root = new THREE.Group();
  const body = grp(root, 0, 0, 0);
  const SC = 0x111a30, SC2 = 0x1f2d4f, SC3 = 0x34477a, BELLY = 0xc29a5a, BELLY2 = 0x8a6a3e, HORN = 0xf0e2b8, GOLD = 0xe8b84a,
    CY = 0x5ff0ff, MAG = 0xff5fd0, STAR = 0xffffff, MEM = 0x14244a, MEM2 = 0x2a1a55, DARK = 0x05070d;
  // badan: dada tinggi, punggung melengkung, perut berpelat emas perunggu
  const bp = new PB()
    .add(taper([[0, 1.9, 1.3], [0, 2.05, 0.4], [0, 1.95, -0.6], [0, 1.75, -1.35]], 0.8, 0.5, 26, 18), SC)
    .add(sph(0.82, 26, 18), SC, [0, 1.9, 1.05], Z, [1.0, 1.0, 1.1])
    .add(taper([[0, 1.35, 1.25], [0, 1.3, 0.2], [0, 1.4, -0.95]], 0.52, 0.38, 18, 12), BELLY2);
  for (let i = 0; i < 10; i++) bp.add(box(0.8 - Math.abs(i - 4) * 0.045, 0.07, 0.25), i % 2 ? BELLY : BELLY2, [0, 1.05 + Math.abs(i - 3) * 0.025, 1.3 - i * 0.26], [0.1, 0, 0]);
  // pelat sisik punggung bertumpuk + duri emas/kristal biru
  for (let i = 0; i < 10; i++) {
    bp.add(plate([[-0.45, 0], [0.45, 0], [0.25, 0.32], [-0.25, 0.32]], 0.06, 0.02), i % 2 ? SC3 : SC2, [0, 2.62 - Math.abs(i - 2) * 0.03, 1.3 - i * 0.28], [-PI / 2 + 0.25, 0, 0]);
    bp.aim(crystal(0.15, 0.45 + ((i + 1) % 3) * 0.22, 6, 0.2), i % 3 === 0 ? CY : GOLD, [0, 2.78 - i * 0.04, 1.25 - i * 0.3], [0, 1, -0.55], 1, i % 3 === 0 ? "glow" : "lit");
  }
  // sisik bercahaya seperti rasi bintang di sisi tubuh (cyan & magenta, tidak satu warna)
  for (let i = 0; i < 26; i++) { const a = i * 2.4; bp.add(sph(0.045, 6, 4), i % 4 === 0 ? MAG : i % 3 === 0 ? GOLD : CY, [Math.cos(a) * 0.76, 1.85 + Math.sin(a * 1.3) * 0.48, 1.0 - (i / 26) * 2.2], Z, 1, "glow"); }
  // inti nebula di dada
  bp.add(gem(0.22, 0.55, 0.5), CY, [0, 1.45, 1.85], [0.5, 0, 0], 1, "glow");
  bp.build(body);
  body.add(at(glowSprite(CY, 1.8, 0.5), 0, 1.45, 1.9));
  // leher bersegmen melengkung S
  const neckSegs: THREE.Group[] = [];
  let parent: THREE.Object3D = body, pos: V3 = [0, 2.2, 1.65];
  for (let i = 0; i < 4; i++) {
    const seg = grp(parent, pos[0], pos[1], pos[2]);
    new PB().add(taper([[0, 0, 0], [0, 0.14, 0.28], [0, 0.26, 0.52]], 0.46 - i * 0.055, 0.4 - i * 0.055, 14, 12), i % 2 ? SC : SC2)
      .add(box(0.36 - i * 0.04, 0.05, 0.3), BELLY, [0, -0.28 + i * 0.03, 0.28], [-0.4, 0, 0])
      .aim(crystal(0.09, 0.42, 5, 0.25), i % 2 ? GOLD : CY, [0, 0.4 - i * 0.03, 0.2], [0, 1, -0.6], 1, i % 2 ? "lit" : "glow").build(seg);
    neckSegs.push(seg); parent = seg; pos = [0, 0.26, 0.52];
  }
  // kepala naga: tengkorak panjang, tanduk mahkota melengkung ke belakang, mata cyan, rahang bertaring
  const head = grp(parent, 0, 0.3, 0.6);
  const hp = new PB()
    .add(taper([[0, 0.05, -0.15], [0, 0.08, 0.35], [0, 0.02, 0.85], [0, -0.04, 1.15]], 0.36, 0.14, 18, 14), SC2)
    .add(sph(0.38, 22, 16), SC, [0, 0.1, -0.05], Z, [1.0, 0.85, 1.05])
    .add(plate([[-0.32, 0], [0.32, 0], [0.18, 0.8], [0, 1.0], [-0.18, 0.8]], 0.07, 0.02), SC3, [0, 0.3, -0.1], [-PI / 2 + 0.12, 0, 0]) // pelat dahi
    .add(sph(0.05, 8, 6), DARK, [0.08, 0.06, 1.13]).add(sph(0.05, 8, 6), DARK, [-0.08, 0.06, 1.13]);
  for (const s of [1, -1]) {
    hp.add(box(0.2, 0.06, 0.05), CY, [s * 0.2, 0.18, 0.35], [0, s * 0.35, s * -0.3], 1, "glow")
      .add(sph(0.04, 8, 6), STAR, [s * 0.21, 0.18, 0.38], Z, 1, "glow")
      .add(box(0.26, 0.07, 0.12), SC3, [s * 0.2, 0.26, 0.33], [-0.2, s * 0.3, s * -0.4]);             // alis bersisik
    hp.add(taper([[s * 0.2, 0.3, -0.05], [s * 0.42, 0.55, -0.45], [s * 0.5, 0.65, -0.95], [s * 0.42, 0.55, -1.35]], 0.12, 0.015, 20, 10), HORN)
      .add(taper([[s * 0.28, 0.12, -0.15], [s * 0.55, 0.15, -0.5], [s * 0.66, 0.05, -0.85]], 0.08, 0.012, 14, 8), GOLD);
    for (let k = 0; k < 4; k++) hp.aim(cone(0.05, 0.3, 5), HORN, [s * 0.3, -0.05 + k * 0.03, 0.2 - k * 0.22], [s * 0.8, -0.2, -0.6]); // jumbai pipi
  }
  fangs(hp, 6, 0.15, -0.08, 1.05, 0.3, 0.16, -1);
  hp.build(head);
  head.add(at(glowSprite(CY, 0.9, 0.6), 0, 0.18, 0.4));
  const jaw = grp(head, 0, -0.1, 0.05);
  const jp = new PB().add(taper([[0, 0, 0], [0, -0.06, 0.5], [0, -0.06, 1.0]], 0.24, 0.1, 14, 10), SC2).add(box(0.2, 0.04, 0.8), 0x5a1640, [0, 0.03, 0.5]);
  fangs(jp, 6, 0.13, 0.0, 0.95, 0.3, 0.14, 1);
  jp.build(jaw);
  const mouthGlow = at(glowSprite(CY, 1.0, 0), 0, -0.05, 0.9); head.add(mouthGlow);
  // sayap: lengan dalam + lengan luar dengan 4 jari, membran berurat bercahaya & berbintang
  const wings = [1, -1].map((s) => {
    const wing = grp(body, s * 0.6, 2.3, 0.75);
    const wi = new PB().add(taper([[0, 0, 0], [s * 0.8, 0.1, 0.05], [s * 1.7, 0.05, 0]], 0.17, 0.11, 12, 10), SC2)
      .add(sheet([[0, 0, 0], [s * 1.7, 0, 0], [s * 1.55, -0.02, -1.6], [s * 0.8, -0.02, -1.9], [s * 0.1, 0, -1.5]]), MEM)
      .aim(cone(0.07, 0.35, 5), HORN, [s * 1.7, 0.08, 0.05], [s * 0.2, 0.8, 0.4]);
    for (let k = 0; k < 6; k++) wi.add(sph(0.035, 6, 4), k % 2 ? CY : MAG, [s * (0.3 + k * 0.22), 0.01, -0.5 - (k % 3) * 0.35], Z, 1, "glow");
    wi.build(wing);
    const outer = grp(wing, s * 1.7, 0.05, 0);
    const tips: V3[] = [[s * 2.5, 0.05, 0.25], [s * 2.6, 0, -0.9], [s * 2.0, 0, -1.9], [s * 0.9, 0, -2.3]];
    const wo = new PB();
    tips.forEach((tp) => wo.add(taper([[0, 0, 0], [tp[0] * 0.5, 0.03, tp[2] * 0.5], tp], 0.08, 0.02, 12, 8), SC2));
    wo.add(sheet([[0, 0, 0], tips[0]!, [s * 2.2, -0.01, -0.35], tips[1]!, [s * 1.75, -0.01, -1.25], tips[2]!, [s * 1.0, -0.01, -1.65], tips[3]!, [s * -0.15, 0, -1.6]]), MEM2);
    for (let k = 0; k < 10; k++) wo.add(sph(0.035, 6, 4), k % 3 === 0 ? MAG : k % 2 ? CY : STAR, [s * (0.4 + (k % 5) * 0.4), 0.01, -0.3 - Math.floor(k / 5) * 0.7 - (k % 2) * 0.2], Z, 1, "glow");
    for (const tp of tips) wo.aim(cone(0.05, 0.3, 5), GOLD, tp, [tp[0], 0, tp[2]]);
    wo.build(outer);
    return { wing, outer, s };
  });
  // empat kaki bercakar emas
  const legs = ([[1, true], [-1, true], [1, false], [-1, false]] as const).map(([s, front]) => {
    const hip = grp(body, s * 0.6, 1.6, front ? 0.9 : -0.95);
    const up = new PB().add(taper([[0, 0.2, 0], [s * 0.06, -0.3, front ? 0.05 : -0.15], [0, -0.7, front ? 0.05 : -0.25]], front ? 0.3 : 0.4, 0.17, 12, 12), SC);
    up.add(plate([[-0.2, 0], [0.2, 0], [0.12, 0.35], [-0.12, 0.35]], 0.05, 0.015), SC3, [s * 0.25, -0.1, 0], [0, s * 1.3, 0]).build(hip);
    const knee = grp(hip, 0, -0.7, front ? 0.05 : -0.25);
    const kp = new PB().add(taper([[0, 0, 0], [0, -0.35, front ? 0.05 : 0.2], [0, -0.75, front ? 0.1 : 0.25]], 0.17, 0.11, 10, 10), SC2)
      .add(sph(0.2, 14, 12), SC, [0, -0.82, front ? 0.18 : 0.33], Z, [1.1, 0.5, 1.3]);
    for (let c = 0; c < 3; c++) kp.aim(cone(0.05, 0.35, 6), GOLD, [(c - 1) * 0.11, -0.84, (front ? 0.18 : 0.33) + 0.22], [0, -0.5, 1]);
    kp.aim(cone(0.04, 0.25, 6), GOLD, [0, -0.8, (front ? 0.18 : 0.33) - 0.2], [0, -0.5, -1]);
    kp.build(knee);
    return { hip, knee, s, front };
  });
  // ekor panjang bersegmen berujung bilah bintang
  const tailSegs: THREE.Group[] = [];
  let tparent: THREE.Object3D = body, tpos: V3 = [0, 1.75, -1.4];
  for (let i = 0; i < 6; i++) {
    const seg = grp(tparent, tpos[0], tpos[1], tpos[2]);
    const r0 = 0.36 - i * 0.055;
    const sp = new PB().add(taper([[0, 0, 0], [0, -0.02, -0.4], [0, -0.03, -0.75]], Math.max(0.05, r0), Math.max(0.03, r0 - 0.05), 12, 10), i % 2 ? SC : SC2)
      .aim(crystal(0.08, 0.32, 5, 0.25), i % 2 ? GOLD : CY, [0, Math.max(0.05, r0) + 0.02, -0.35], [0, 1, -0.6], 1, i % 2 ? "lit" : "glow");
    if (i === 5) sp.add(plate([[0, 0], [0.45, 0.35], [0.12, 1.1], [0, 1.25], [-0.12, 1.1], [-0.45, 0.35]], 0.05, 0.02), GOLD, [0, 0, -0.7], [-PI / 2, 0, 0]).add(gem(0.1, 0.3, 0.6), CY, [0, 0.05, -1.2], Z, 1, "glow");
    sp.build(seg);
    tailSegs.push(seg); tparent = seg; tpos = [0, -0.03, -0.75];
  }
  // debu bintang mengorbit
  const dust = grp(root, 0, 2.5, 0);
  const dp = new PB();
  for (let i = 0; i < 18; i++) dp.add(gem(0.07, 0.22, 0.6), i % 3 === 0 ? MAG : i % 2 ? CY : GOLD, [Math.cos((i * TAU) / 18) * 3.2, Math.sin(i * 1.3) * 0.9, Math.sin((i * TAU) / 18) * 3.2], [i, i, 0], 1, "glow");
  dp.build(dust);
  outline(root, 500);
  const st = rigState();
  return {
    root, scale: 2.3,
    update(e, t, dt) {
      const m = st.tick(e, dt, 1.2), { w, castT, air } = st.s, busy = w > 0.2, a = e.attack, ph = e.anim * 5;
      root.position.y = e.y;
      const fly = Math.max(air, e.phase === 2 ? 1 : 0);
      // terbang: badan sedikit menanjak & bergoyang; darat: menapak dengan bobot
      body.position.y = fly > 0.5 ? Math.sin(t * 3) * 0.25 : Math.abs(Math.sin(ph)) * 0.06 * m;
      body.rotation.x = ease(body.rotation.x, fly > 0.5 ? -0.18 + (busy && a !== 0 ? 0.25 : 0) : busy && (a === 0 || isNuke(e)) ? -0.22 : 0.02, 6, dt);
      body.rotation.z = fly > 0.5 ? Math.sin(t * 1.5) * 0.08 : Math.sin(ph) * 0.03 * m;
      dust.rotation.y = t * (e.phase === 2 ? 1.3 : 0.4);
      // sayap: terlipat rapi di punggung saat berjalan; terbentang & mengepak saat terbang/cast
      const spread = Math.max(fly, busy && (a === 1 || a === 4 || isNuke(e)) ? 0.85 : 0, e.staggerT > 0 ? 0 : 0);
      const flapF = fly > 0.5 ? 4.2 : 6;
      const flap = Math.sin(t * flapF) * (0.55 * spread);
      wings.forEach(({ wing, outer, s }) => {
        wing.rotation.z = ease(wing.rotation.z, s * (spread > 0.3 ? 0.25 + flap : 0.75), 10, dt);
        wing.rotation.y = ease(wing.rotation.y, s * (spread > 0.3 ? 0.15 : 1.25), 6, dt);
        wing.rotation.x = ease(wing.rotation.x, spread > 0.3 ? 0 : -0.25, 6, dt);
        outer.rotation.y = ease(outer.rotation.y, s * (spread > 0.3 ? -0.05 + Math.max(0, -flap) * 0.4 : 2.55), 6, dt);
        outer.rotation.z = ease(outer.rotation.z, s * (spread > 0.3 ? flap * 0.5 : -0.2), 8, dt);
      });
      legs.forEach(({ hip, knee, s, front }) => {
        if (fly > 0.5) { hip.rotation.x = ease(hip.rotation.x, front ? -0.9 : 1.0, 6, dt); knee.rotation.x = ease(knee.rotation.x, front ? 1.2 : -0.8, 6, dt); return; }
        const sw = Math.sin(ph + (front ? 0 : PI) + (s > 0 ? 0 : PI));
        hip.rotation.x = sw * 0.45 * m + (busy && a === 2 && front ? -0.4 : 0);
        knee.rotation.x = (front ? Math.max(0, -sw) * 0.6 : -Math.max(0, sw) * 0.5) * m;
      });
      // leher & kepala: semburan napas mengarah ke target, auman saat nuke
      const breath = busy && (a === 0 || a === 3);
      const roar = busy && (a === 4 || isNuke(e));
      neckSegs.forEach((sg, i) => {
        sg.rotation.x = ease(sg.rotation.x, (roar ? -0.32 : breath ? (fly > 0.5 ? 0.28 : 0.05) : -0.1 + Math.sin(t * 1.6 + i * 0.6) * 0.05) * (i === 0 ? 1.3 : 1), 8, dt);
        sg.rotation.y = Math.sin(t * 1.1 - i * 0.5) * 0.06;
      });
      head.rotation.x = ease(head.rotation.x, roar ? -0.35 : breath ? 0.3 : 0.15, 10, dt);
      jaw.rotation.x = ease(jaw.rotation.x, breath || roar ? 0.75 : 0.06 + w * 0.3, 14, dt);
      (mouthGlow.material as THREE.SpriteMaterial).opacity = breath ? 0.95 : w * 0.4;
      mouthGlow.scale.setScalar(breath ? 2.2 : 1);
      tailSegs.forEach((sg, i) => {
        sg.rotation.y = Math.sin(t * 2 - i * 0.6) * (0.12 + (fly > 0.5 ? 0.06 : m * 0.05));
        sg.rotation.x = fly > 0.5 ? 0.08 : -0.05 + (i === 0 ? -0.15 : 0.04);
      });
      void castT;
    },
  };
}

// =====================================================================================================
//  100 — HAKIM SURGAWI BERTUDUNG (dewa hakim tanpa wajah: timbangan keadilan & pedang vonis)
// =====================================================================================================
function judge(): BossRig {
  const root = new THREE.Group();
  const float = grp(root, 0, 0.6, 0);
  const ROBE = 0x1a2033, ROBE2 = 0x283252, IVORY = 0xe9e2cf, IVORY2 = 0xbfb59a, GOLD = 0xe8be55, GOLD2 = 0xa8822e, VOID = 0x020205, EYE = 0xffd36a, HOLY = 0xfff2b8, FUR = 0x3b4766;
  // jubah panjang melayang (tanpa kaki) — lapisan luar navy, lapisan dalam gading, tepi emas
  const rb = new PB()
    .add(lathe([[0.001, 3.0], [0.5, 2.95], [0.58, 2.5], [0.62, 1.9], [0.78, 1.2], [1.0, 0.5], [1.18, 0.0]], 32), ROBE)
    .add(lathe([[0.001, 2.2], [0.42, 2.1], [0.52, 1.4], [0.7, 0.6], [0.9, 0.05]], 28), IVORY)          // lapisan dalam (terlihat di belahan depan)
    .add(hring(1.17, 0.045, TAU, 48), GOLD, [0, 0.02, 0], [PI / 2, 0, 0]);
  // ujung jubah compang-camping berupa lidah kain runcing berujung permata emas
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU, r = 1.12, L = 0.55 + (i % 3) * 0.25;
    rb.add(plate([[-0.2, 0], [0.2, 0], [0.05, -L], [0, -L - 0.12], [-0.05, -L]], 0.03, 0.01), i % 2 ? ROBE2 : ROBE, [Math.cos(a) * r, 0.05, Math.sin(a) * r], [0.25, -a + PI / 2, 0]);
    rb.add(gem(0.05, 0.14, 0.7), GOLD, [Math.cos(a) * (r + 0.12), -L + 0.02, Math.sin(a) * (r + 0.12)], Z, 1, "glow");
  }
  // selempang hakim: panel depan gading bersulam emas, simbol timbangan
  rb.add(plate([[-0.22, 0], [0.22, 0], [0.32, -1.9], [0, -2.15], [-0.32, -1.9]], 0.03, 0.01), IVORY, [0, 2.3, 0.62], [0.17, 0, 0])
    .add(plate([[-0.03, 0], [0.03, 0], [0.04, -1.85], [-0.04, -1.85]], 0.04, 0), GOLD, [0.25, 2.3, 0.64], [0.17, 0, 0.05])
    .add(plate([[-0.03, 0], [0.03, 0], [0.04, -1.85], [-0.04, -1.85]], 0.04, 0), GOLD, [-0.25, 2.3, 0.64], [0.17, 0, -0.05])
    .add(hring(0.14, 0.025, TAU, 24), GOLD, [0, 1.35, 0.82], [0.17, 0, 0], 1, "glow")
    .add(box(0.36, 0.03, 0.03), GOLD, [0, 1.48, 0.8], [0.17, 0, 0], 1, "glow");
  // sabuk emas dengan rantai bergantung
  rb.add(hring(0.64, 0.06, TAU, 40), GOLD2, [0, 1.85, 0], [PI / 2, 0, 0]);
  chain(rb, [[0.45, 1.82, 0.45], [0.55, 1.2, 0.62], [0.35, 0.7, 0.75]], 9, 0.045, GOLD2);
  chain(rb, [[-0.45, 1.82, 0.45], [-0.6, 1.3, 0.55], [-0.75, 0.9, 0.5]], 8, 0.045, GOLD2);
  rb.build(float);
  // mantel bulu & pundak emas berlapis
  const torso = grp(float, 0, 2.6, 0);
  const tp = new PB().add(sph(0.62, 26, 18), FUR, [0, 0.1, -0.05], Z, [1.25, 0.55, 1.0]);
  for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; tp.aim(cone(0.1, 0.45, 5), i % 2 ? FUR : 0x56648a, [Math.cos(a) * 0.68, 0.0, Math.sin(a) * 0.55], [Math.cos(a) * 0.6, -1, Math.sin(a) * 0.6]); }
  for (const s of [1, -1]) for (let k = 0; k < 3; k++) {
    tp.add(sph(0.36 - k * 0.05, 20, 12, ), k % 2 ? GOLD2 : GOLD, [s * (0.68 + k * 0.08), 0.2 - k * 0.14, 0], Z, [1.1, 0.42, 1.0]);
  }
  for (const s of [1, -1]) tp.aim(crystal(0.08, 0.6, 5, 0.2), GOLD, [s * 0.78, 0.35, -0.1], [s * 0.5, 1, -0.3]);
  tp.add(gem(0.12, 0.3, 0.6), EYE, [0, 0.08, 0.66], [PI / 2, 0, 0], 1, "glow");
  tp.build(torso);
  // tudung dalam tanpa wajah: lubang gelap pekat, dua mata emas menyala + mata ketiga vertikal
  const head = grp(torso, 0, 0.62, 0.05);
  const hood = new THREE.SphereGeometry(0.52, 28, 18, PI / 2 + 0.7, TAU - 1.4, 0, PI * 0.78);
  const hp = new PB()
    .add(hood, ROBE, [0, 0, 0], Z, [1, 1.12, 1.1])
    .add(new THREE.SphereGeometry(0.535, 28, 18, PI / 2 + 0.7, TAU - 1.4, 0, PI * 0.78), IVORY2, [0, 0, -0.01], Z, [1.02, 1.13, 1.11]) // lapisan tepi
    .add(taper([[0, 0.45, -0.25], [0, 0.6, -0.55], [0, 0.4, -0.95]], 0.22, 0.01, 14, 8), ROBE)        // ujung tudung menjuntai
    .add(sph(0.42, 20, 14), VOID, [0, -0.02, 0.06], Z, [1, 1.08, 0.9], "glow")                          // kegelapan di dalam tudung
    .add(hring(0.43, 0.035, PI * 1.25, 30), GOLD, [0, 0.0, 0.38], [0, 0, -PI * 0.125 - PI / 2 + PI], [1, 1.25, 1], "glow"); // bingkai emas tudung
  for (const s of [1, -1]) hp.add(box(0.13, 0.04, 0.02), EYE, [s * 0.13, 0.0, 0.42], [0, 0, s * -0.32], 1, "glow").add(sph(0.03, 8, 6), 0xffffff, [s * 0.13, 0.0, 0.43], Z, 1, "glow");
  hp.add(gem(0.04, 0.16, 0.6), 0xff6a3a, [0, 0.18, 0.43], Z, 1, "glow");
  // mahkota duri emas di atas tudung
  for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; hp.aim(crystal(0.04, 0.32 + (i === 3 ? 0.25 : 0) - Math.abs(i - 3) * 0.03, 5, 0.25), GOLD, [Math.sin(a) * 0.45, 0.42, Math.cos(a) * 0.3], [Math.sin(a) * 0.5, 1, 0.1], 1, "lit"); }
  hp.build(head);
  const eyeGlow = at(glowSprite(EYE, 0.9, 0.7), 0, 0.02, 0.45); head.add(eyeGlow);
  const thirdEye = at(glowSprite(0xff7a40, 0.4, 0.4), 0, 0.18, 0.46); head.add(thirdEye);
  // lengan berlengan jubah lebar, tangan sarung emas tulang
  const mkArm = (s: number) => {
    const sh = grp(torso, s * 0.78, 0.05, 0);
    new PB().add(taper([[0, 0, 0], [s * 0.05, -0.45, 0.02], [s * 0.05, -0.85, 0.05]], 0.24, 0.2, 12, 10), ROBE).build(sh);
    const el = grp(sh, s * 0.05, -0.88, 0.05);
    new PB().add(taper([[0, 0, 0], [0, -0.45, 0.05], [0, -0.75, 0.1]], 0.2, 0.36, 14, 10), ROBE2)    // lengan baju melebar
      .add(hring(0.35, 0.035, TAU, 24), GOLD, [0, -0.76, 0.1], [PI / 2, 0, 0])
      .add(cyl(0.11, 0.12, 0.3, 10), GOLD2, [0, -0.85, 0.1]).build(el);
    const hand = grp(el, 0, -1.05, 0.12);
    const hb = new PB().add(box(0.2, 0.22, 0.1), GOLD, [0, 0, 0]);
    for (let f = 0; f < 4; f++) hb.add(cyl(0.022, 0.018, 0.2, 6), IVORY2, [(f - 1.5) * 0.05, -0.16, 0.04], [0.5, 0, 0]);
    hb.build(hand);
    return { sh, el, hand, s };
  };
  const armR = mkArm(1), armL = mkArm(-1);
  // PEDANG VONIS (tangan kanan) — bilah lurus panjang menunjuk ke bawah saat istirahat
  const sword = grp(armR.hand, 0, -0.05, 0.02);
  const BL = 3.0;
  new PB()
    .add(cyl(0.05, 0.055, 0.42, 10), 0x3b2a1f, [0, 0.1, 0])                                         // gagang
    .add(gem(0.08, 0.2, 0.6), EYE, [0, 0.38, 0], Z, 1, "glow")                                      // pommel permata
    .add(plate([[-0.5, 0], [-0.15, -0.06], [0, -0.02], [0.15, -0.06], [0.5, 0], [0.38, -0.15], [0, -0.12], [-0.38, -0.15]], 0.12, 0.02), GOLD, [0, -0.1, 0], Z)   // pelindung bersayap
    .add(sph(0.08, 12, 10), EYE, [0, -0.15, 0.05], Z, 1, "glow")
    .add(plate([[-0.13, 0], [0.13, 0], [0.12, -BL * 0.85], [0, -BL], [-0.12, -BL * 0.85]], 0.05, 0.015), IVORY, [0, -0.2, 0], Z)   // bilah perak gading
    .add(plate([[-0.025, 0], [0.025, 0], [0.025, -BL * 0.78], [-0.025, -BL * 0.78]], 0.065, 0), GOLD, [0, -0.3, 0], Z, 1, "glow") // alur emas bercahaya
    .build(sword);
  const swordGlow = at(glowSprite(HOLY, 1.8, 0.35), 0, -1.6, 0); sword.add(swordGlow);
  // TIMBANGAN KEADILAN (tangan kiri) — tiang emas, balok bergoyang, dua piring bergantung pada tiga rantai
  const scales = grp(armL.hand, 0, 0.05, 0.05);
  new PB().add(cyl(0.035, 0.045, 1.5, 10), GOLD, [0, 0.62, 0]).add(sph(0.08, 12, 10), GOLD, [0, 1.42, 0])
    .add(crystal(0.05, 0.3, 6, 0.3), GOLD, [0, 1.48, 0]).add(gem(0.07, 0.16, 0.6), EYE, [0, 1.4, 0.06], Z, 1, "glow").build(scales);
  const beam = grp(scales, 0, 1.35, 0);
  new PB().add(cyl(0.03, 0.03, 1.6, 8), GOLD, [0, 0, 0], [0, 0, PI / 2]).add(sph(0.05, 8, 6), GOLD, [0.8, 0, 0]).add(sph(0.05, 8, 6), GOLD, [-0.8, 0, 0]).build(beam);
  const pans = [1, -1].map((s) => {
    const pg = grp(beam, s * 0.8, 0, 0);
    const pp = new PB();
    for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; pp.add(cyl(0.008, 0.008, 0.62, 4), GOLD2, [Math.cos(a) * 0.14, -0.31, Math.sin(a) * 0.14], [Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22]); }
    pp.add(lathe([[0.001, -0.7], [0.22, -0.66], [0.3, -0.58], [0.31, -0.56]], 20), GOLD, Z)
      .add(gem(0.06, 0.14, 0.7), s > 0 ? 0xff5a3a : 0x7fdcff, [0, -0.58, 0], Z, 1, "glow");             // bara dosa vs bulu jiwa
    pp.build(pg);
    pg.add(at(glowSprite(s > 0 ? 0xff7040 : 0x9fe8ff, 0.5, 0.6), 0, -0.55, 0));
    return pg;
  });
  // lingkaran halo hakim di punggung: roda emas berduri + cincin rune + pedang-pedang melayang seperti sayap
  const halo = grp(float, 0, 3.15, -0.75);
  const hl = new PB().add(hring(1.25, 0.06, TAU, 64), GOLD).add(hring(0.95, 0.03, TAU, 56), GOLD2).add(hring(1.45, 0.025, TAU, 64), GOLD, Z, Z, 1, "glow");
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, L = i % 2 ? 0.3 : 0.55; hl.aim(crystal(0.045, L, 4, 0.2), GOLD, [Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0], [Math.cos(a), Math.sin(a), 0]); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; hl.add(box(0.1, 0.03, 0.02), HOLY, [Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0.02], [0, 0, a], 1, "glow"); }
  hl.build(halo);
  halo.add(at(glowSprite(HOLY, 3.2, 0.3), 0, 0, -0.1));
  const blades = grp(float, 0, 2.6, -0.6);
  const bladeList: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const b = grp(blades, 0, 0, 0);
    new PB().add(plate([[-0.09, 0], [0.09, 0], [0.08, 1.4], [0, 1.65], [-0.08, 1.4]], 0.04, 0.01), IVORY).add(box(0.38, 0.06, 0.06), GOLD, [0, -0.02, 0]).add(cyl(0.03, 0.03, 0.3, 6), GOLD2, [0, -0.2, 0])
      .add(plate([[-0.015, 0.1], [0.015, 0.1], [0.015, 1.3], [-0.015, 1.3]], 0.05, 0), GOLD, Z, Z, 1, "glow").build(b);
    bladeList.push(b);
  }
  root.add(at(glowSprite(0xffe6a0, 4.5, 0.25), 0, 0.3, 0));
  outline(root, 500);
  const st = rigState();
  return {
    root, scale: 2.0,
    update(e, t, dt) {
      st.tick(e, dt, 1.0);
      const { w, castT } = st.s, busy = w > 0.2, a = e.attack, nuke = isNuke(e);
      root.position.y = e.y;
      float.position.y = 0.6 + Math.sin(t * 1.4) * 0.18 + (busy && a === 3 && castT < 0.9 ? 0.8 : 0);
      float.rotation.z = Math.sin(t * 0.9) * 0.03;
      float.rotation.x = ease(float.rotation.x, e.staggerT > 0 ? 0.25 : busy && a === 0 ? 0.12 : 0, 8, dt);
      // halo & pedang sayap
      halo.rotation.z = t * (e.phase === 2 ? 0.8 : 0.3) * (nuke ? 3 : 1);
      halo.scale.setScalar(ease(halo.scale.x, nuke ? 1.6 : e.phase === 2 ? 1.2 : 1, 4, dt));
      bladeList.forEach((b, i) => {
        const u = (i - 2.5) / 2.5, spread = nuke || (busy && a === 4) ? 1.4 : 1;
        b.position.set(u * 1.6 * spread, Math.abs(u) * -0.3 + Math.sin(t * 2 + i) * 0.08, -Math.abs(u) * 0.3);
        b.rotation.set(0, 0, -u * 0.9 * spread + (nuke ? Math.sin(t * 6 + i) * 0.2 : 0));
      });
      // kepala & mata
      head.rotation.x = ease(head.rotation.x, nuke || (busy && a === 4) ? -0.3 : busy ? 0.1 : Math.sin(t * 0.8) * 0.06 + 0.08, 8, dt);
      head.rotation.y = Math.sin(t * 0.5) * 0.15;
      (eyeGlow.material as THREE.SpriteMaterial).opacity = busy ? 1 : 0.55 + Math.sin(t * 3) * 0.15;
      eyeGlow.scale.setScalar(busy ? 1.5 : 0.9);
      (thirdEye.material as THREE.SpriteMaterial).opacity = (busy && a === 4) || nuke ? 1 : 0.35;
      thirdEye.scale.setScalar((busy && a === 4) || nuke ? 1.4 : 0.4);
      // pose lengan
      let rx = -0.25, rz = 0.18, re = -0.35, lx = -0.9, lz = -0.25, le = -1.0;      // istirahat: pedang turun, timbangan terangkat di depan
      if (busy && a === 0) { const k = castT < 0.8 ? castT / 0.8 : 1; rx = castT < 0.8 ? -2.9 * k : -0.6; re = castT < 0.8 ? -0.2 : -0.1; }      // tebas vonis vertikal
      else if (busy && a === 1) { lx = -2.2; lz = -0.35; le = -0.6; }                                                                          // timbangan diangkat tinggi
      else if (busy && a === 2) { rx = -1.5; rz = 1.2; re = -0.1; lx = -1.5; lz = -1.2; le = -0.1; }                                            // rentang tangan: rantai
      else if (busy && a === 3) { rx = castT < 0.9 ? -3.0 : -0.4; re = -0.15; lx = castT < 0.9 ? -2.6 : -0.9; }                                // palu vonis (lompat & hantam)
      else if (busy && a === 4) { rx = -1.3; re = -0.8; lx = -1.6; lz = -0.4; le = -0.4; }
      else if (nuke) { rx = -2.8; rz = 0.4; re = -0.1; lx = -2.8; lz = -0.4; le = -0.2; }
      armR.sh.rotation.set(ease(armR.sh.rotation.x, rx, 10, dt), 0, ease(armR.sh.rotation.z, rz, 10, dt));
      armL.sh.rotation.set(ease(armL.sh.rotation.x, lx, 10, dt), 0, ease(armL.sh.rotation.z, lz, 10, dt));
      armR.el.rotation.x = ease(armR.el.rotation.x, re, 10, dt); armL.el.rotation.x = ease(armL.el.rotation.x, le, 10, dt);
      // tangan menjaga timbangan tetap tegak; balok miring saat menimbang dosa
      armL.hand.rotation.x = -(armL.sh.rotation.x + armL.el.rotation.x);
      armL.hand.rotation.z = -armL.sh.rotation.z;
      const tilt = busy && a === 1 ? Math.sin(castT * 5) * 0.45 : Math.sin(t * 0.9) * 0.08;
      beam.rotation.z = ease(beam.rotation.z, tilt, 6, dt);
      pans.forEach((p) => { p.rotation.z = -beam.rotation.z; });
      (swordGlow.material as THREE.SpriteMaterial).opacity = busy && (a === 0 || a === 3) ? 0.9 : 0.35;
    },
  };
}

export function buildWorldBossesHD(): BossRig[] {
  return [cerberus(), golem(), voidDragon(), judge()];
}
export type { Game };