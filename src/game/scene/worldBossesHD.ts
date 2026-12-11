// World Boss HD v3 — rombak total desain: siluet besar & jelas, detail rapat, warna kontras, pose terbang/jalan terpisah.
//  25  Cerberus Glasial        — anjing neraka raksasa berkepala tiga: tengkorak tulang es, rahang menganga, surai salju, rantai putus.
//  50  Titan Obsidian Neraka    — iblis raksasa bertanduk, retakan magma menyala, PEDANG BESAR iblis digenggam benar (gagang di kepalan).
//  75  Naga Bintang Mati        — naga kosmik: jalan 4 kaki dengan sayap terlipat, terbang dengan sayap terbentang (Fase 2 terbang penuh).
//  100 Hakim Surgawi Bertudung  — dewa hakim bertudung tanpa wajah: jubah berlapis, timbangan keadilan emas & pedang vonis.
import * as THREE from "three";
import type { Enemy, Game } from "../engine";
import { PB, box, cone, crystal, cyl, gem, glowSprite, outline, sheet, sph, type V3 } from "./builders";
import { taper, lathe, plate, cloth, ring as hring } from "./heroKit";
import type { BossRig } from "./bosses";

const PI = Math.PI;
const TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
const grp = (parent: THREE.Object3D, x: number, y: number, z: number) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const ease = (v: number, target: number, k: number, dt: number) => v + (target - v) * (1 - Math.exp(-k * dt));
const ico = (r: number, d = 1) => new THREE.IcosahedronGeometry(r, d);
const sop = (s: THREE.Sprite, v: number) => { (s.material as THREE.SpriteMaterial).opacity = v; };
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
/** Deretan taring (atas: dirY -1, bawah: +1). Taring ke-2 = taring utama yang panjang. */
function fangs(pb: PB, n: number, w: number, y: number, z0: number, z1: number, len: number, dirY: number, col = 0xf3f0e6) {
  for (let i = 0; i < n; i++) {
    const u = i / Math.max(1, n - 1), z = z0 + (z1 - z0) * u, x = w * (1 - u * 0.5);
    const L = len * (i === 1 ? 2.1 : 1 - u * 0.35);
    for (const s of [1, -1]) pb.aim(cone(L * 0.24, L, 8), col, [s * x, y, z], [s * 0.08, dirY, 0.1]);
  }
}
/** Rantai: mata rantai bergantian orientasi di sepanjang kurva. */
function chain(pb: PB, pts: readonly V3[], links: number, r: number, col: number) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  for (let i = 0; i < links; i++) {
    const p = c.getPointAt(i / (links - 1)), tg = c.getTangentAt(i / (links - 1));
    const rot = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg));
    pb.add(hring(r, r * 0.3, TAU, 12), col, [p.x, p.y, p.z], [rot.x, rot.y + (i % 2 ? PI / 2 : 0), rot.z], [1, 1.5, 1]);
  }
}
/** Gumpalan bulu: kerucut melengkung berlapis yang mengarah ke `dir`. */
function tuft(pb: PB, p: V3, dir: V3, len: number, r: number, col: number, kind: "lit" | "glow" | "ice" = "lit") {
  pb.aim(cone(r, len, 7), col, p, dir, 1, kind);
}

// =====================================================================================================
//  25 — CERBERUS GLASIAL (anjing neraka es berkepala tiga)
// =====================================================================================================
function cerberus(): BossRig {
  const root = new THREE.Group();
  const body = grp(root, 0, 0, 0);
  const FUR = 0x2a3650, FUR2 = 0x3a4a68, FURD = 0x161d2e, FROST = 0xf0f8ff, FROST2 = 0xc6dcef, ICE = 0x8fe2ff, GLOW = 0x6ff4ff,
    BONE = 0xe8eef4, BONE2 = 0xb8c6d4, IRON = 0x3b4554, GUM = 0x5c1424, TONGUE = 0xa8304a, DARK = 0x080b12;
  // ---- badan: bahu tinggi membungkuk (siluet hyena raksasa), pinggang ramping, pinggul berotot
  const b = new PB()
    .add(taper([[0, 2.05, 1.0], [0, 2.15, 0.25], [0, 1.9, -0.55], [0, 1.72, -1.15]], 0.86, 0.52, 28, 20), FUR)
    .add(sph(0.95, 30, 22), FUR, [0, 2.0, 0.78], Z, [1.12, 1.08, 1.0])             // dada raksasa
    .add(sph(0.7, 26, 18), FUR2, [0, 1.48, 1.02], Z, [1.0, 0.95, 0.82])           // dada bawah
    .add(sph(0.6, 24, 18), FUR, [0, 1.72, -1.05], Z, [1.08, 1.0, 1.12])           // pinggul
    .add(sph(0.62, 22, 16), FUR2, [0, 2.55, 0.55], Z, [1.25, 0.6, 1.1])           // punuk bahu
    .add(taper([[0, 1.35, 0.6], [0, 1.25, -0.2], [0, 1.38, -0.85]], 0.42, 0.34, 16, 14), FURD); // perut
  // otot bahu & paha
  for (const s of [1, -1]) b.add(sph(0.5, 20, 16), FUR2, [s * 0.68, 2.1, 0.72], Z, [0.8, 1.05, 1.1]).add(sph(0.46, 20, 16), FUR2, [s * 0.5, 1.75, -1.0], Z, [0.75, 1.05, 1.15]);
  // ---- sangkar rusuk tulang es di sisi tubuh (zirah kerangka)
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) {
    b.add(hring(0.72 - i * 0.03, 0.045, 1.5, 20), i % 2 ? BONE2 : BONE, [s * 0.18, 1.85 - i * 0.03, 0.55 - i * 0.28], [0, s > 0 ? PI / 2 : -PI / 2, -0.5], [1, 1.12, 1]);
  }
  // ---- pelat tulang punggung bertumpuk & duri es besar (hanya di bahu → pinggang agar siluet rapi)
  for (let i = 0; i < 8; i++) {
    const z = 0.95 - i * 0.27, y = 2.6 - Math.abs(i - 1.5) * 0.06 - i * 0.03;
    b.add(plate([[-0.36, 0], [0.36, 0], [0.22, 0.28], [0, 0.36], [-0.22, 0.28]], 0.05, 0.02), i % 2 ? BONE2 : BONE, [0, y, z], [-PI / 2 + 0.25, 0, 0]);
    const h = 0.55 + Math.max(0, 3 - Math.abs(i - 2)) * 0.32;
    b.aim(crystal(0.17, h, 6, 0.2), i % 2 ? ICE : FROST, [0, y + 0.08, z - 0.05], [0, 1, -0.5], 1, i % 2 ? "glow" : "ice");
  }
  // ---- surai salju tebal mengelilingi pangkal leher (lapisan bulu putih panjang menyapu ke belakang)
  for (let r = 0; r < 3; r++) for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU, rr = 1.05 + r * 0.12;
    if (Math.sin(a) < -0.6) continue;
    const x = Math.cos(a) * rr, y = 2.35 + Math.sin(a) * rr * 0.75;
    tuft(b, [x, y, 1.45 - r * 0.38], [Math.cos(a) * 0.7, Math.sin(a) * 0.5 + 0.15, -0.9], 1.15 - r * 0.2, 0.17, r === 0 ? FROST : r === 1 ? FROST2 : 0x8ea4c0);
  }
  // jumbai bulu di dada bawah
  for (let i = 0; i < 9; i++) tuft(b, [(i - 4) * 0.14, 1.25 - Math.abs(i - 4) * 0.03, 1.4], [0, -1, 0.35], 0.5, 0.1, i % 2 ? FROST : FROST2);
  // jantung beku bercahaya di dada, dikunci pelat tulang
  b.add(gem(0.26, 0.66, 0.5), GLOW, [0, 1.62, 1.72], [0.3, 0, 0], 1, "glow")
    .add(hring(0.32, 0.05, TAU, 24), BONE, [0, 1.62, 1.66], [0.3, 0, 0]);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; b.aim(crystal(0.06, 0.4, 5, 0.2), ICE, [Math.cos(a) * 0.3, 1.62 + Math.sin(a) * 0.3, 1.7], [Math.cos(a), Math.sin(a), 0.3], 1, "glow"); }
  b.build(body);
  const heart = at(glowSprite(GLOW, 1.8, 0.6), 0, 1.62, 1.85); body.add(heart);
  // ---- leher tebal + kerah besi berduri + rantai putus
  const headBase: V3[] = [[-1.05, 2.55, 1.75], [0, 2.95, 2.05], [1.05, 2.55, 1.75]];
  const nk = new PB();
  headBase.forEach((h, i) => {
    const mid: V3 = [h[0] * 0.7, (2.1 + h[1]) / 2 + 0.15, (1.15 + h[2]) / 2 + 0.05];
    nk.add(taper([[h[0] * 0.3, 2.05, 1.05], mid, [h[0], h[1] - 0.1, h[2] - 0.15]], 0.5, 0.36, 16, 16), i === 1 ? FUR : FUR2);
    for (let k = 0; k < 6; k++) tuft(nk, [h[0] * (0.35 + k * 0.12), 2.3 + k * 0.12 + (i === 1 ? k * 0.05 : 0), 1.15 + k * 0.12], [h[0] * 0.3, 0.75, -1], 0.5, 0.11, k % 2 ? FROST : FROST2);
    const cx = mid[0], cy = mid[1], cz = mid[2];
    nk.add(hring(0.47, 0.08, TAU, 28), IRON, [cx, cy, cz], [0.9, h[0] * 0.45, 0]);
    for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; nk.aim(cone(0.06, 0.28, 6), 0xc6d0dc, [cx + Math.cos(a) * 0.49, cy + Math.sin(a) * 0.36, cz + Math.sin(a) * 0.12], [Math.cos(a), Math.sin(a), 0.2]); }
    chain(nk, [[cx, cy - 0.42, cz + 0.05], [cx + h[0] * 0.2 + 0.05, cy - 0.95, cz - 0.1], [cx + h[0] * 0.3 + 0.1, cy - 1.3, cz]], 8, 0.08, IRON);
  });
  nk.build(body);
  // ---- tiga kepala serigala neraka: helm tengkorak tulang es, alis menukik, moncong panjang, rahang menganga
  const heads = headBase.map((h, i) => {
    const head = grp(body, h[0], h[1], h[2]);
    head.rotation.y = (i - 1) * 0.38;
    const S = i === 1 ? 1.3 : 1.15;
    head.scale.setScalar(S);
    const hp = new PB()
      .add(sph(0.44, 26, 20), FUR, [0, 0.02, 0], Z, [0.92, 0.8, 1.15])
      .add(taper([[0, -0.02, 0.22], [0, -0.07, 0.68], [0, -0.12, 1.08]], 0.27, 0.14, 16, 14), FUR2)       // moncong panjang
      .add(sph(0.14, 14, 12), FUR2, [0, -0.12, 1.08], Z, [1, 0.9, 0.8])                                     // ujung moncong (tutup)
      .add(sph(0.055, 14, 10), 0x1a1f2a, [0, -0.05, 1.19], Z, [1.4, 0.8, 0.9])                                  // hidung
      .add(sph(0.17, 16, 12), FUR2, [0.15, -0.16, 0.66], Z, [0.6, 0.55, 1.6]).add(sph(0.17, 16, 12), FUR2, [-0.15, -0.16, 0.66], Z, [0.6, 0.55, 1.6]) // bibir atas tertarik
      // helm tengkorak tulang: pelat dahi runcing + pelat batang hidung
      .add(plate([[-0.34, 0], [0.34, 0], [0.24, 0.4], [0, 0.78], [-0.24, 0.4]], 0.06, 0.02), BONE, [0, 0.2, 0.3], [-1.3, 0, 0])
      .add(plate([[-0.1, 0], [0.1, 0], [0.06, 0.5], [-0.06, 0.5]], 0.05, 0.015), BONE2, [0, 0.07, 0.66], [-1.45, 0, 0]);
    for (const s of [1, -1]) {
      hp.add(plate([[0, 0], [0.34, 0.06], [0.3, 0.2], [0.02, 0.14]], 0.04, 0.01), BONE, [s * 0.26, -0.02, 0.32], [0, s * 1.2, s * -0.15])  // tulang pipi
        .add(plate([[0, 0], [0.3, -0.1], [0.32, -0.04], [0.04, 0.06]], 0.035, 0.01), BONE2, [s * 0.04, 0.3, 0.44], [-0.5, s > 0 ? 0 : PI, -0.1]) // alis tulang menukik (V marah)
        .add(sph(0.08, 12, 10), DARK, [s * 0.17, 0.2, 0.4], Z, [1.3, 0.75, 0.5])                                     // rongga mata gelap
        .add(box(0.2, 0.06, 0.05), GLOW, [s * 0.17, 0.2, 0.44], [0, s * 0.3, s * -0.42], 1, "glow")                  // mata celah menyala
        .add(sph(0.045, 10, 8), 0xffffff, [s * 0.17, 0.2, 0.47], Z, 1, "glow");
      for (let k = 0; k < 3; k++) hp.add(box(0.14, 0.02, 0.02), DARK, [s * 0.12, 0.03 - k * 0.035, 0.76 + k * 0.07], [0.3, s * 0.4, 0]); // kerut moncong menggeram
      hp.aim(cone(0.14, 0.6, 8), FUR, [s * 0.22, 0.3, -0.12], [s * 0.3, 0.8, -0.75])
        .add(taper([[s * 0.2, 0.28, 0.12], [s * 0.42, 0.55, -0.15], [s * 0.5, 0.72, -0.55], [s * 0.4, 0.8, -0.9]], 0.085, 0.012, 16, 8), ICE, Z, Z, 1, "ice")
        .add(taper([[s * 0.2, 0.28, 0.12], [s * 0.42, 0.55, -0.15], [s * 0.5, 0.72, -0.55], [s * 0.4, 0.8, -0.9]], 0.05, 0.008, 16, 8), FROST, Z, Z, 1, "glow");
      for (let k = 0; k < 4; k++) tuft(hp, [s * 0.34, -0.12 + k * 0.08, 0.05 - k * 0.08], [s * 0.8, -0.2, -0.6], 0.42, 0.08, k % 2 ? FROST : FROST2);
    }
    fangs(hp, 5, 0.13, -0.2, 1.0, 0.42, 0.18, -1);
    for (let c = 0; c < 5; c++) hp.aim(crystal(0.07, 0.45 + (c % 2) * 0.25, 5, 0.2), c % 2 ? ICE : FROST, [(c - 2) * 0.12, 0.3, -0.25], [(c - 2) * 0.25, 0.75, -1], 1, c % 2 ? "glow" : "ice");
    hp.build(head);
    const jaw = grp(head, 0, -0.2, 0.16);
    const jp = new PB().add(taper([[0, 0, 0], [0, -0.04, 0.45], [0, -0.06, 0.78]], 0.22, 0.12, 14, 12), FUR2)
      .add(sph(0.12, 12, 10), FUR2, [0, -0.06, 0.78], Z, [1, 0.8, 0.8])
      .add(box(0.24, 0.05, 0.62), GUM, [0, 0.07, 0.35])
      .add(taper([[0, 0.09, 0.1], [0, 0.11, 0.45], [0, 0.06, 0.8]], 0.08, 0.05, 10, 8), TONGUE, Z, [0, 0, 0], [1.4, 0.5, 1])
      .add(plate([[-0.1, 0], [0.1, 0], [0.06, 0.4], [-0.06, 0.4]], 0.04, 0.01), BONE, [0, -0.1, 0.4], [1.5, 0, 0]);
    fangs(jp, 5, 0.12, 0.07, 0.72, 0.22, 0.16, 1);
    jp.build(jaw);
    const eye = at(glowSprite(GLOW, 1.1, 0.8), 0, 0.2, 0.5); head.add(eye);
    const breath = at(glowSprite(0xd6faff, 1.2, 0), 0, -0.18, 1.25); head.add(breath);
    return { head, jaw, i, breath };
  });
  // ---- kaki digitigrade tebal dengan cakar es besar
  const legs = ([[1, true], [-1, true], [1, false], [-1, false]] as const).map(([s, front]) => {
    const hip = grp(body, s * 0.62, 1.65, front ? 0.85 : -1.0);
    const kneeY = front ? -0.85 : -0.66, kneeZ = front ? 0.05 : -0.28;
    const up = new PB();
    if (front) up.add(taper([[0, 0.25, 0], [s * 0.05, -0.4, 0.06], [0, kneeY, kneeZ]], 0.4, 0.2, 14, 14), FUR);
    else up.add(taper([[0, 0.3, 0.2], [0, -0.24, 0.0], [0, kneeY, kneeZ]], 0.48, 0.21, 14, 14), FUR);
    up.add(plate([[-0.2, 0], [0.2, 0], [0.14, 0.4], [-0.14, 0.4]], 0.05, 0.015), BONE, [s * 0.3, -0.08, 0.06], [0, s * 1.3, 0])
      .aim(crystal(0.09, 0.5, 5, 0.2), ICE, [s * 0.33, 0.05, -0.05], [s, 0.6, -0.4], 1, "ice");
    for (let k = 0; k < 3; k++) tuft(up, [s * 0.2, -0.2 - k * 0.15, -0.15], [s * 0.3, -0.6, -1], 0.35, 0.08, FROST2);
    up.build(hip);
    const knee = grp(hip, 0, kneeY, kneeZ);
    const kp = new PB();
    if (front) kp.add(taper([[0, 0, 0], [0, -0.36, 0.03], [0, -0.66, 0.06]], 0.2, 0.13, 12, 12), FUR2);
    else kp.add(taper([[0, 0, 0], [0, -0.42, 0.28], [0, -0.86, 0.24]], 0.21, 0.13, 12, 12), FUR2);
    const py = front ? -0.72 : -0.9, pz = front ? 0.17 : 0.34;
    kp.add(sph(0.25, 16, 12), FUR, [0, py, pz], Z, [1.15, 0.55, 1.4]);
    for (let c = 0; c < 4; c++) kp.aim(crystal(0.055, 0.42, 6, 0.2), 0xf4fbff, [(c - 1.5) * 0.11, py - 0.02, pz + 0.28], [0, -0.45, 1], 1, "lit");
    for (let k = 0; k < 2; k++) tuft(kp, [0, py + 0.2 + k * 0.1, pz - 0.15], [0, -0.3, -1], 0.3, 0.07, FROST);
    kp.build(knee);
    return { hip, knee, s, front };
  });
  // ---- ekor: cambuk tulang belakang es berujung gugus kristal
  const tail = grp(body, 0, 1.85, -1.5);
  const tp = new PB().add(taper([[0, 0, 0], [0, 0.45, -0.6], [0, 0.35, -1.3], [0, 0.7, -1.9]], 0.24, 0.07, 20, 12), FUR);
  for (let i = 0; i < 6; i++) tp.aim(crystal(0.09, 0.4 + (i % 2) * 0.18, 5, 0.25), i % 2 ? ICE : FROST, [0, 0.36 + (i % 2) * 0.1, -0.3 - i * 0.26], [0, 1, -0.6], 1, i % 2 ? "glow" : "ice");
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5; tp.aim(crystal(0.1, 0.7, 6, 0.25), i % 2 ? GLOW : FROST, [0, 0.7, -1.9], [Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5, -1], 1, i % 2 ? "glow" : "ice"); }
  tp.build(tail);
  // ---- kepingan salju mengorbit + kabut dingin
  const aura = grp(root, 0, 2.4, 0);
  const ap = new PB();
  for (let i = 0; i < 12; i++) ap.aim(crystal(0.09, 0.55, 5, 0.3), i % 2 ? GLOW : FROST, [Math.cos((i * TAU) / 12) * 3.1, Math.sin(i * 1.7) * 0.6, Math.sin((i * TAU) / 12) * 3.1], [0, 1, 0], 1, "glow");
  ap.build(aura);
  root.add(at(glowSprite(0xbfefff, 6, 0.28), 0, 0.4, 0));
  outline(root, 400);
  const st = rigState();
  return {
    root, scale: 2.6,
    update(e, t, dt) {
      const m = st.tick(e, dt), { w, castT, air } = st.s, busy = w > 0.2, a = e.attack, ph = e.anim * 6;
      root.position.y = e.y;
      const crouch = busy && a === 2 && air < 0.2 ? Math.min(1, castT / 0.5) : 0;
      body.position.y = Math.sin(t * 2) * 0.05 - crouch * 0.35 + Math.abs(Math.sin(ph)) * 0.07 * m;
      body.rotation.x = ease(body.rotation.x, e.staggerT > 0 ? 0.22 : air > 0.1 ? -0.25 * air : busy && (a === 4 || isNuke(e)) ? -0.3 * w : busy && a === 3 ? 0.14 : 0.04, 8, dt);
      body.scale.setScalar(e.phase === 2 ? 1.08 : 1);
      aura.rotation.y = t * (e.phase === 2 ? 1.6 : 0.5);
      aura.scale.setScalar(e.phase === 2 ? 1.3 : 1);
      sop(heart, 0.45 + Math.sin(t * 3) * 0.15 + w * 0.3);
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
        const rx = howl ? -0.8 : br ? 0.15 : Math.sin(t * 2.1 + i * 1.3) * 0.08 - w * 0.15 - 0.06;
        head.rotation.x = ease(head.rotation.x, rx, 10, dt);
        head.rotation.y = ease(head.rotation.y, (i - 1) * 0.38 + Math.sin(t * 1.3 + i * 2) * 0.18 + (br ? (i - 1) * 0.3 : 0), 6, dt);
        jaw.rotation.x = ease(jaw.rotation.x, br || howl ? 0.9 : 0.38 + w * 0.4 + Math.max(0, Math.sin(t * 3 + i)) * 0.12, 14, dt);
        sop(breath, ease((breath.material as THREE.SpriteMaterial).opacity, br ? 0.8 : 0.08 + Math.max(0, Math.sin(t * 1.7 + i * 2)) * 0.15, 10, dt));
        breath.scale.setScalar(br ? 1.9 : 0.8);
      });
    },
  };
}

// =====================================================================================================
//  50 — TITAN OBSIDIAN NERAKA (raksasa iblis obsidian & pedang besar iblis)
// =====================================================================================================
function golem(): BossRig {
  const root = new THREE.Group();
  const OB = 0x2a2230, OB2 = 0x3b3142, OB3 = 0x55485a, EDGE = 0x8a7a88, LAVA = 0xff4a12, HOT = 0xffc24a, BONE = 0xe6dccb, CLOTH = 0x4a1612, CLOTH2 = 0x2c0c0a, GOLD = 0xb8862e;
  const hipsG = grp(root, 0, 2.05, 0);
  const torso = grp(hipsG, 0, 0.1, 0);
  // ---- torso berbentuk V halus: dada sangat lebar, pinggang ramping
  const tb = new PB()
    .add(lathe([[0.5, -0.05], [0.58, 0.3], [0.86, 0.8], [1.2, 1.32], [1.26, 1.62], [0.98, 1.95], [0.5, 2.1], [0.02, 2.14]], 32), OB, Z, Z, [1, 1, 0.72]);
  // otot dada & perut dari pelat obsidian
  for (const s of [1, -1]) {
    tb.add(sph(0.55, 24, 18), OB2, [s * 0.48, 1.42, 0.42], Z, [1.0, 0.7, 0.55])
      .add(plate([[0, 0], [0.7, 0.1], [0.78, 0.55], [0.3, 0.7], [0.05, 0.45]], 0.1, 0.03), OB3, [s * 0.12, 1.12, 0.74], [0.15, s > 0 ? -0.3 : PI + 0.3, 0]);
    for (let r = 0; r < 3; r++) tb.add(plate([[-0.18, 0], [0.18, 0], [0.16, 0.2], [-0.16, 0.2]], 0.08, 0.025), OB3, [s * 0.21, 0.35 + r * 0.24, 0.55 - r * 0.02], [-0.1, 0, 0]);
    // retakan magma bercabang (garis menyala halus)
    tb.add(taper([[s * 0.15, 1.75, 0.8], [s * 0.45, 1.45, 0.82], [s * 0.6, 1.05, 0.72], [s * 0.85, 0.85, 0.5]], 0.035, 0.012, 16, 5), LAVA, Z, Z, 1, "glow")
      .add(taper([[s * 0.45, 1.45, 0.82], [s * 0.85, 1.6, 0.7], [s * 1.1, 1.4, 0.45]], 0.03, 0.01, 12, 5), HOT, Z, Z, 1, "glow")
      .add(taper([[s * 0.1, 0.9, 0.62], [s * 0.3, 0.55, 0.6], [s * 0.25, 0.15, 0.55]], 0.03, 0.01, 12, 5), LAVA, Z, Z, 1, "glow");
  }
  // inti magma terbuka di dada, dicakar rusuk obsidian
  tb.add(sph(0.36, 22, 16), LAVA, [0, 1.3, 0.72], Z, [1, 1, 0.6], "glow").add(sph(0.2, 16, 12), HOT, [0, 1.3, 0.88], Z, 1, "glow");
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + PI / 6; tb.aim(crystal(0.08, 0.55, 5, 0.2), EDGE, [Math.cos(a) * 0.42, 1.3 + Math.sin(a) * 0.42, 0.78], [-Math.cos(a), -Math.sin(a), 0.6]); }
  // ---- pundak raksasa berduri
  for (const s of [1, -1]) {
    tb.add(sph(0.78, 26, 16, ), OB2, [s * 1.38, 1.82, 0], Z, [1.05, 0.72, 1.0])
      .add(hring(0.72, 0.06, TAU, 40), GOLD, [s * 1.38, 1.62, 0], [PI / 2, 0, 0], [1.05, 1, 1])
      .add(plate([[-0.75, 0], [0.75, 0], [0.6, 0.42], [-0.6, 0.42]], 0.1, 0.03), OB3, [s * 1.45, 1.95, 0.22], [-0.5, 0, s * -0.4]);
    for (let i = 0; i < 4; i++) tb.aim(crystal(0.2, 1.0 + (i === 1 ? 0.7 : i * 0.2), 6, 0.15), i === 1 ? LAVA : i % 2 ? OB3 : OB, [s * (1.2 + i * 0.18), 2.25, -0.2 + (i % 2) * 0.25], [s * (0.35 + i * 0.25), 1, -0.25], 1, i === 1 ? "glow" : "lit");
  }
  // punggung: sirip kristal obsidian besar & retakan lava
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) tb.aim(crystal(0.22, 1.1 + (i % 2) * 0.55, 6, 0.15), i === 2 ? LAVA : OB, [s * 0.35, 1.2 + i * 0.15, -0.72], [s * 0.35, 0.75, -1], 1, i === 2 ? "glow" : "lit");
  tb.add(taper([[0, 1.9, -0.75], [0, 1.3, -0.82], [0, 0.6, -0.65]], 0.04, 0.02, 12, 5), LAVA, Z, Z, 1, "glow");
  // sabuk tengkorak & cawat kain compang-camping
  tb.add(hring(0.68, 0.11, TAU, 36), OB3, [0, -0.02, 0], [PI / 2, 0, 0], [1.05, 0.78, 1]);
  for (let i = 0; i < 6; i++) { const a = -1.0 + i * 0.4; tb.add(sph(0.13, 12, 10), BONE, [Math.sin(a) * 0.72, -0.04, Math.cos(a) * 0.55], Z, [1, 1.15, 0.8]).add(sph(0.03, 6, 4), LAVA, [Math.sin(a) * 0.79, -0.02, Math.cos(a) * 0.6], Z, 1, "glow"); }
  tb.add(cloth(0.62, 0.85, 1.35, 0.08, 0.15), CLOTH, [0, -0.08, 0.5], [0.1, 0, 0]).add(cloth(0.7, 0.95, 1.5, 0.08, 0.2), CLOTH2, [0, -0.08, -0.5], [-0.1, PI, 0]);
  for (let i = 0; i < 5; i++) tb.add(plate([[-0.08, 0], [0.08, 0], [0, -0.3]], 0.02, 0.005), CLOTH, [-0.33 + i * 0.165, -1.4, 0.68], [0.12, 0, 0]);
  tb.build(torso);
  const core = at(glowSprite(LAVA, 3.0, 0.6), 0, 1.3, 0.9); torso.add(core);
  // ---- kepala iblis: tengkorak obsidian, tanduk domba melingkar + tanduk depan, mahkota api
  const head = grp(torso, 0, 2.15, 0.35);
  const hp = new PB()
    .add(sph(0.42, 24, 18), OB, [0, 0.08, 0], Z, [0.95, 1.0, 1.0])
    .add(box(0.5, 0.26, 0.3), OB2, [0, -0.1, 0.25], [0.1, 0, 0])
    .add(plate([[-0.42, 0], [0.42, 0], [0.32, 0.2], [0, 0.1], [-0.32, 0.2]], 0.18, 0.03), OB3, [0, 0.14, 0.34], [-0.12, 0, 0]);
  for (const s of [1, -1]) {
    hp.add(sph(0.075, 12, 10), 0x0a0608, [s * 0.15, 0.06, 0.4], Z, [1.3, 0.8, 0.5])
      .add(box(0.18, 0.055, 0.05), LAVA, [s * 0.15, 0.07, 0.42], [0, 0, s * -0.35], 1, "glow")
      .add(sph(0.045, 8, 6), HOT, [s * 0.15, 0.07, 0.45], Z, 1, "glow");
    // tanduk domba melingkar besar
    hp.add(taper([[s * 0.3, 0.25, -0.05], [s * 0.7, 0.55, -0.2], [s * 0.95, 0.3, -0.55], [s * 0.85, -0.12, -0.5], [s * 0.7, -0.05, -0.15], [s * 0.85, 0.15, 0.1]], 0.16, 0.025, 30, 12), EDGE);
    for (let k = 0; k < 5; k++) hp.add(hring(0.15 - k * 0.018, 0.022, TAU, 12), OB3, [s * (0.45 + k * 0.12), 0.45 - k * 0.04, -0.12 - k * 0.1], [0.6, s * 0.8, 0]);
    // tanduk depan mencuat ke atas-depan
    hp.add(taper([[s * 0.2, 0.38, 0.1], [s * 0.32, 0.75, 0.2], [s * 0.3, 1.1, 0.42]], 0.09, 0.012, 16, 8), BONE);
  }
  for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; hp.aim(cone(0.07, 0.5 + (i === 3 ? 0.4 : 0), 6), i % 2 ? HOT : LAVA, [Math.sin(a) * 0.3, 0.45, Math.cos(a) * 0.1 - 0.12], [Math.sin(a) * 0.45, 1, -0.25], 1, "glow"); }
  hp.build(head);
  const headGlow = at(glowSprite(HOT, 1.5, 0.55), 0, 0.7, -0.05); head.add(headGlow);
  const jaw = grp(head, 0, -0.2, 0.1);
  const jp = new PB().add(box(0.5, 0.15, 0.4), OB2, [0, -0.05, 0.18]).add(box(0.36, 0.04, 0.3), LAVA, [0, 0.03, 0.2], Z, 1, "glow");
  fangs(jp, 4, 0.17, 0.04, 0.36, 0.12, 0.15, 1, BONE);
  jp.build(jaw);
  // ---- lengan: bahu → siku → kepalan. Tangan kanan MENGGENGGAM gagang pedang.
  const arms = [1, -1].map((s) => {
    const sh = grp(torso, s * 1.45, 1.62, 0);
    new PB().add(taper([[0, 0, 0], [s * 0.06, -0.55, 0], [s * 0.08, -1.05, 0.04]], 0.44, 0.33, 14, 14), OB)
      .add(plate([[-0.32, 0], [0.32, 0], [0.26, -0.62], [-0.26, -0.62]], 0.08, 0.02), OB3, [s * 0.34, -0.32, 0.05], [0, s * PI / 2, 0])
      .add(taper([[s * 0.2, -0.1, 0.3], [s * 0.3, -0.5, 0.32], [s * 0.22, -0.95, 0.3]], 0.03, 0.012, 10, 5), LAVA, Z, Z, 1, "glow").build(sh);
    const el = grp(sh, s * 0.08, -1.1, 0.04);
    const ep = new PB().add(sph(0.36, 18, 14), OB3).add(taper([[0, 0, 0], [0, -0.5, 0.04], [0, -0.92, 0.06]], 0.36, 0.45, 14, 14), OB2)
      .add(hring(0.43, 0.06, TAU, 30), GOLD, [0, -0.8, 0.06], [PI / 2, 0, 0])
      .add(taper([[s * 0.32, -0.15, 0.2], [s * 0.4, -0.5, 0.24], [s * 0.35, -0.8, 0.2]], 0.03, 0.012, 10, 5), HOT, Z, Z, 1, "glow");
    for (let i = 0; i < 3; i++) ep.aim(crystal(0.11, 0.55, 5, 0.15), OB3, [s * 0.36, -0.2 - i * 0.24, -0.15], [s, 0.25, -0.45]);
    ep.build(el);
    const hand = grp(el, 0, -1.12, 0.1);
    const hpb = new PB().add(sph(0.35, 18, 14), OB, [0, 0, 0], Z, [1.0, 0.95, 1.05]);
    for (let f = 0; f < 4; f++) hpb.add(sph(0.1, 10, 8), OB3, [(f - 1.5) * 0.15, -0.14, 0.27], Z, [1, 1, 1.25]).aim(cone(0.035, 0.12, 5), EDGE, [(f - 1.5) * 0.15, -0.08, 0.36], [0, 0.3, 1]);
    hpb.aim(cone(0.09, 0.26, 6), OB3, [-s * 0.3, 0.05, 0.2], [0, -0.2, 1]);
    hpb.build(hand);
    return { sh, el, hand, s };
  });
  // ---- PEDANG BESAR IBLIS — gagang menembus kepalan kanan, bilah menghadap ke depan (+Z tangan), sisi tajam vertikal
  const sword = grp(arms[0]!.hand, 0, -0.02, 0);
  const sv = grp(sword, 0, 0, 0); sv.rotation.z = PI / 2;
  const SL = 4.4;
  const sp = new PB()
    .add(cyl(0.085, 0.095, 1.3, 14), 0x3a1e18, [0, 0, 0.0], [PI / 2, 0, 0]);                                // gagang dibalut kulit
  for (let i = 0; i < 6; i++) sp.add(hring(0.1, 0.02, TAU, 12), GOLD, [0, 0, -0.5 + i * 0.2], Z);            // lilitan emas
  sp.add(sph(0.17, 14, 12), EDGE, [0, 0, -0.7]).aim(crystal(0.07, 0.35, 5, 0.2), EDGE, [0, 0, -0.82], [0, 0, -1])   // pommel berduri
    .add(sph(0.08, 10, 8), LAVA, [0, 0, -0.72], Z, 1, "glow")
    // pelindung tangan: sayap tanduk iblis + tengkorak di tengah
    .add(plate([[-0.95, 0.05], [-0.4, 0.15], [0, 0.05], [0.4, 0.15], [0.95, 0.05], [1.05, 0.35], [0.5, 0.3], [0, 0.42], [-0.5, 0.3], [-1.05, 0.35]], 0.22, 0.04), OB3, [0, 0, 0.6], [-PI / 2, 0, 0])
    .aim(crystal(0.08, 0.5, 5, 0.2), EDGE, [0.95, 0, 0.75], [0.6, 0, 1]).aim(crystal(0.08, 0.5, 5, 0.2), EDGE, [-0.95, 0, 0.75], [-0.6, 0, 1])
    .add(sph(0.2, 14, 12), BONE, [0, 0, 0.72], Z, [1, 0.8, 1.1])
    .add(box(0.06, 0.05, 0.04), LAVA, [0.07, 0.11, 0.8], Z, 1, "glow").add(box(0.06, 0.05, 0.04), LAVA, [-0.07, 0.11, 0.8], Z, 1, "glow");
  // bilah lebar bergerigi dengan tepi magma & alur rune menyala
  const bladePts: [number, number][] = [[-0.38, 0], [0.38, 0], [0.44, SL * 0.3], [0.54, SL * 0.36], [0.42, SL * 0.5], [0.5, SL * 0.66], [0.32, SL * 0.86], [0, SL * 1.06], [-0.32, SL * 0.86], [-0.5, SL * 0.66], [-0.42, SL * 0.5], [-0.54, SL * 0.36], [-0.44, SL * 0.3]];
  sp.add(plate(bladePts, 0.1, 0.03), OB, [0, 0, 0.8], [PI / 2, 0, 0])
    .add(plate(bladePts.map(([x, y]) => [x * 1.07, y * 1.01 - 0.03] as [number, number]), 0.07, 0), LAVA, [0, 0, 0.8], [PI / 2, 0, 0], 1, "glow")
    .add(plate([[-0.07, 0.3], [0.07, 0.3], [0.08, SL * 0.82], [0, SL * 0.94], [-0.08, SL * 0.82]], 0.2, 0), HOT, [0, 0, 0.8], [PI / 2, 0, 0], 1, "glow");
  for (let i = 0; i < 6; i++) sp.add(box(0.2, 0.22, 0.05), OB3, [0, 0, 1.3 + i * 0.55], [0, 0, PI / 4]);
  sp.build(sv);
  const swordGlow = at(glowSprite(LAVA, 2.6, 0.5), 0, 0, 3.0); sword.add(swordGlow);
  // ---- kaki tebal: pinggul → lutut → telapak basalt bercakar
  const legs = [1, -1].map((s) => {
    const hip = grp(hipsG, s * 0.6, -0.05, 0);
    new PB().add(taper([[0, 0, 0], [s * 0.05, -0.45, 0.05], [0, -0.88, 0.05]], 0.48, 0.36, 14, 14), OB)
      .add(taper([[s * 0.3, -0.1, 0.25], [s * 0.38, -0.45, 0.28], [s * 0.3, -0.8, 0.25]], 0.03, 0.012, 10, 5), LAVA, Z, Z, 1, "glow").build(hip);
    const knee = grp(hip, 0, -0.9, 0.05);
    new PB().add(sph(0.36, 18, 14), OB3, [0, 0, 0.12]).aim(crystal(0.11, 0.5, 5, 0.2), EDGE, [0, 0.05, 0.4], [0, 0.35, 1])
      .add(taper([[0, 0, 0], [0, -0.48, -0.02], [0, -0.78, 0]], 0.34, 0.42, 14, 14), OB)
      .add(sph(0.48, 18, 12), OB2, [0, -0.86, 0.2], Z, [1.0, 0.42, 1.3])
      .aim(cone(0.09, 0.36, 6), EDGE, [0.24, -0.9, 0.75], [0, -0.2, 1]).aim(cone(0.09, 0.36, 6), EDGE, [-0.24, -0.9, 0.75], [0, -0.2, 1]).aim(cone(0.09, 0.36, 6), EDGE, [0, -0.9, 0.8], [0, -0.2, 1])
      .build(knee);
    return { hip, knee, s };
  });
  const embers = grp(root, 0, 3.0, 0);
  const em = new PB();
  for (let i = 0; i < 16; i++) em.add(gem(0.1, 0.3, 0.6), i % 2 ? HOT : LAVA, [Math.cos((i * TAU) / 16) * (3.0 + (i % 3) * 0.3), Math.sin(i * 1.9) * 1.3, Math.sin((i * TAU) / 16) * (3.0 + (i % 3) * 0.3)], [i, i * 2, 0], 1, "glow");
  em.build(embers);
  root.add(at(glowSprite(0xff5a1a, 5, 0.25), 0, 0.3, 0));
  outline(root, 400);
  const st = rigState();
  return {
    root, scale: 2.4,
    update(e, t, dt) {
      const m = st.tick(e, dt), { w, castT, air } = st.s, busy = w > 0.2, a = e.attack, ph = e.anim * 4.2;
      root.position.y = e.y + (e.staggerT > 0 ? -0.4 : 0);
      hipsG.position.y = 2.05 + Math.abs(Math.sin(ph)) * 0.12 * m - (busy && a === 4 ? 0.3 : 0);
      const slam = busy && a === 0 ? (castT < 1.0 ? -0.2 : 0.5) : 0;
      torso.rotation.x = ease(torso.rotation.x, 0.18 + slam + (busy && (a === 1 || isNuke(e)) ? -0.35 : 0) + Math.sin(t * 1.4) * 0.03, 8, dt);
      torso.rotation.z = Math.sin(ph) * 0.06 * m;
      torso.rotation.y = ease(torso.rotation.y, busy && a === 2 ? (castT < 0.9 ? -0.9 : 0.9) : 0, busy && a === 2 && castT >= 0.9 ? 14 : 6, dt);
      embers.rotation.y = t * (e.phase === 2 ? 1.4 : 0.45);
      embers.scale.setScalar(e.phase === 2 ? 1.25 : 1);
      sop(core, 0.5 + Math.sin(t * 4) * 0.12 + w * 0.3);
      head.rotation.x = ease(head.rotation.x, busy && (a === 1 || isNuke(e)) ? -0.55 : -0.12 + Math.sin(t * 0.9) * 0.05, 8, dt);
      head.rotation.y = Math.sin(t * 0.7) * 0.15;
      jaw.rotation.x = ease(jaw.rotation.x, busy ? 0.6 : 0.12 + Math.sin(t * 2) * 0.05, 10, dt);
      legs.forEach(({ hip, knee, s }) => {
        const sw = Math.sin(ph + (s > 0 ? 0 : PI));
        hip.rotation.x = air > 0.1 ? -0.8 * air : sw * 0.5 * m - 0.22 + (busy && a === 4 && s > 0 ? -0.6 : 0);
        knee.rotation.x = air > 0.1 ? 1.1 * air : Math.max(0, -sw) * 0.7 * m + 0.25;
      });
      const [R, L] = arms as [typeof arms[0], typeof arms[0]];
      const sw = Math.sin(ph) * 0.3 * m;
      // istirahat: pedang digenggam di depan-samping, ujung bilah condong ke depan-bawah; tangan kiri mengepal
      let rx = -0.35 + sw * 0.4, rz = 0.18, re = -0.65, ry = 0, rw = 1.25, lx = -sw - 0.15, lz = -0.15, le = -0.45;
      if (busy && a === 0) {
        // tebasan vertikal dua tangan: angkat tinggi lalu banting ke depan
        const k = castT < 1.0 ? Math.min(1, castT / 0.9) : Math.max(0, 1 - (castT - 1.0) / 0.2);
        rx = -3.0 * k - 0.4 * (1 - k); re = -0.3; rw = 0.2 + 0.6 * (1 - k); lx = rx + 0.1; lz = -0.6; le = -0.9;
      } else if (busy && (a === 1 || isNuke(e))) { rx = -2.9; rz = 0.35; re = -0.1; rw = 0.1; lx = -2.8; lz = -0.45; le = -0.2; }
      else if (busy && a === 2) { rx = -1.5; rz = 0.25; re = -0.35; rw = 0.3; ry = castT < 0.9 ? 0.7 : -0.6; lx = -0.9; lz = -0.6; }
      else if (air > 0.1 || (busy && a === 3)) { const k = Math.max(air, 0.6); rx = -2.7 * k; rz = 0.4; re = -0.2; rw = 0.1; lx = -2.6 * k; lz = -0.5; le = -0.3; }
      else if (busy && a === 4) { rx = -0.3 + Math.sin(t * 9) * 0.25; re = -1.2; lx = -1.6 + Math.sin(t * 9 + PI) * 1.0; le = -1.2; }
      R.sh.rotation.set(ease(R.sh.rotation.x, rx, 10, dt), ease(R.sh.rotation.y, ry, 10, dt), ease(R.sh.rotation.z, rz, 10, dt));
      L.sh.rotation.set(ease(L.sh.rotation.x, lx, 10, dt), 0, ease(L.sh.rotation.z, lz, 10, dt));
      R.el.rotation.x = ease(R.el.rotation.x, re, 10, dt); L.el.rotation.x = ease(L.el.rotation.x, le, 10, dt);
      R.hand.rotation.x = ease(R.hand.rotation.x, rw, 10, dt);
      sop(swordGlow, busy ? 0.85 : 0.45 + Math.sin(t * 4) * 0.1);
    },
  };
}

}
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