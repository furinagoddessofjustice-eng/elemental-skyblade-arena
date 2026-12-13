// World Boss HD v3 — rombak total desain: siluet besar & jelas, detail rapat, warna kontras, pose terbang/jalan terpisah.
//  25  Cerberus Glasial        — anjing neraka raksasa berkepala tiga: tengkorak tulang es, rahang menganga, surai salju, rantai putus.
//  50  Agni Penjaga Kaldera     — REVISI: raksasa gunung berapi; punggungnya KAWAH yang terus erupsi, topeng tengkorak basalt
//                                 bertanduk, janggut lava, jantung magma terbuka, PEDANG BESAR obsidian digenggam dua tangan.
//  75  Naga Supernova          — naga galaksi: jalan 4 kaki dengan sayap terlipat, terbang dengan sayap nebula terbentang (Fase 2 terbang penuh).
//  100 Hakim Surgawi Bertudung  — dewa hakim bertudung tanpa wajah: jubah berlapis, timbangan keadilan emas & pedang vonis.
import * as THREE from "three";
import type { Enemy, Game } from "../engine";
import { PB, box, cone, crystal, cyl, gem, glowSprite, outline, sheet, sph, type V3 } from "./builders";
import { taper, lathe, plate, cloth, ring as hring } from "./heroKit";
import { qinShiHuangHD } from "./chinaBosses";
import { cyrusHD } from "./persiaBosses";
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
function vein(pb: PB, pts: V3[], r: number, col: number) { pb.add(taper(pts, r, r * 0.35, 12, 5), col, Z, Z, 1, "glow"); }
/** Gumpalan bulu: kerucut melengkung berlapis yang mengarah ke `dir`. */
function tuft(pb: PB, p: V3, dir: V3, len: number, r: number, col: number, kind: "lit" | "glow" | "ice" = "lit") {
  pb.aim(cone(r, len, 7), col, p, dir, 1, kind);
}

// =====================================================================================================
//  25 — CERBERUS GLASIAL (anjing neraka es berkepala tiga)
// =====================================================================================================
function cerberus(): BossRig {
  // REVISI HD: CERBERUS PENJAGA ANTARTIKA — anjing neraka beku berkepala tiga yang menyeramkan:
  // bulu hitam-biru kusut berlapis embun beku, otot kurus berurat, tulang punggung & rusuk beku menembus kulit,
  // zirah gletser (bongkah es raksasa) tumbuh di bahu, rantai belenggu putus, tiga kepala serigala bertengkorak
  // dengan bibir tertarik memperlihatkan gusi & barisan taring, liur membeku jadi es, mata cekung kecil menyala tajam.
  const root = new THREE.Group();
  const body = grp(root, 0, 0, 0);
  const FUR = 0x1a2132, FUR2 = 0x283247, FURD = 0x0d111c, FROST = 0xeef7ff, FROST2 = 0xb9cfe4, ICE = 0x8fe2ff, GLOW = 0x86f6ff,
    BONE = 0xe6ecf2, BONE2 = 0xaab8c8, IRON = 0x2e3644, GUM = 0x6e1626, GUM2 = 0x3c0a14, TONGUE = 0x8e2638, DARK = 0x020306, FLESH = 0x47273a;
  // ---- badan: bahu tinggi membungkuk, pinggang kurus berurat, pinggul berotot
  const b = new PB()
    .add(taper([[0, 2.05, 1.0], [0, 2.18, 0.25], [0, 1.92, -0.55], [0, 1.74, -1.15]], 0.84, 0.48, 28, 20), FUR)
    .add(sph(0.95, 30, 22), FUR, [0, 2.02, 0.8], Z, [1.1, 1.08, 1.0])
    .add(sph(0.68, 26, 18), FUR2, [0, 1.48, 1.02], Z, [1.0, 0.95, 0.8])
    .add(sph(0.58, 24, 18), FUR, [0, 1.74, -1.05], Z, [1.06, 1.0, 1.1])
    .add(taper([[0, 1.3, 0.55], [0, 1.24, -0.2], [0, 1.4, -0.85]], 0.36, 0.3, 16, 14), FURD);   // perut cekung kurus
  for (const s of [1, -1]) b.add(sph(0.5, 20, 16), FUR2, [s * 0.68, 2.1, 0.72], Z, [0.8, 1.05, 1.1]).add(sph(0.46, 20, 16), FUR2, [s * 0.5, 1.76, -1.0], Z, [0.75, 1.05, 1.15]);
  // ---- luka robek: kulit terkoyak memperlihatkan rusuk beku yang menembus keluar (bukan cincin hiasan)
  for (const s of [1, -1]) {
    b.add(sph(0.42, 16, 12), FLESH, [s * 0.62, 1.78, 0.05], Z, [0.25, 0.75, 1.3]);
    for (let i = 0; i < 5; i++) {
      const z = 0.45 - i * 0.2;
      b.add(taper([[s * 0.55, 2.15, z], [s * 0.78, 1.85, z - 0.04], [s * 0.72, 1.45, z - 0.08], [s * 0.5, 1.28, z - 0.06]], 0.045, 0.03, 14, 8), i % 2 ? BONE2 : BONE);
    }
  }
  // ---- tulang punggung menembus kulit + duri es
  for (let i = 0; i < 10; i++) {
    const z = 1.05 - i * 0.24, y = 2.62 - Math.abs(i - 2) * 0.05 - i * 0.03;
    b.add(sph(0.11, 10, 8), BONE, [0, y, z], Z, [1.3, 0.8, 1.0]).aim(cone(0.07, 0.3, 6), BONE2, [0, y + 0.05, z], [0, 1, -0.4]);
  }
  // ---- zirah GLETSER: bongkah es raksasa bersudut tumbuh dari bahu & punggung (siluet penjaga Antartika)
  for (const s of [1, -1]) for (let i = 0; i < 7; i++) {
    const h = 0.9 + (i % 3) * 0.45, a = i * 0.9;
    b.aim(crystal(0.24 - (i % 2) * 0.06, h, 6, 0.22), i % 2 ? ICE : FROST, [s * (0.75 + Math.cos(a) * 0.12), 2.45 + Math.sin(a) * 0.1, 0.95 - i * 0.16], [s * (0.6 + (i % 2) * 0.3), 1, -0.25 - i * 0.05], 1, i % 3 === 0 ? "glow" : "ice");
  }
  for (let i = 0; i < 5; i++) b.aim(crystal(0.2, 1.0 + (2 - Math.abs(i - 2)) * 0.5, 6, 0.2), i % 2 ? FROST : ICE, [(i - 2) * 0.18, 2.55, 0.0 - i * 0.12], [(i - 2) * 0.3, 1, -0.6], 1, "ice");
  // ---- surai kusut tebal berembun beku, menyapu ke belakang
  for (let r = 0; r < 3; r++) for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU, rr = 1.05 + r * 0.12;
    if (Math.sin(a) < -0.6) continue;
    tuft(b, [Math.cos(a) * rr, 2.35 + Math.sin(a) * rr * 0.75, 1.45 - r * 0.38], [Math.cos(a) * 0.7, Math.sin(a) * 0.5 + 0.1, -0.9], 1.2 - r * 0.2, 0.16, r === 0 ? FUR2 : r === 1 ? FROST2 : FUR);
  }
  for (let i = 0; i < 12; i++) tuft(b, [Math.sin(i * 2.1) * 0.6, 1.55 + Math.cos(i * 1.3) * 0.25, -0.2 - i * 0.08], [Math.sin(i * 2.1), -1, -0.3], 0.55, 0.1, i % 3 ? FUR2 : FROST2); // bulu kusut menjuntai
  for (let i = 0; i < 9; i++) tuft(b, [(i - 4) * 0.14, 1.22 - Math.abs(i - 4) * 0.03, 1.38], [0, -1, 0.35], 0.55, 0.09, i % 2 ? FROST2 : FUR2);
  // ---- jantung gletser bercahaya di dada, terkunci gembok rantai
  b.add(gem(0.24, 0.62, 0.5), GLOW, [0, 1.62, 1.7], [0.3, 0, 0], 1, "glow")
    .add(hring(0.3, 0.05, TAU, 24), IRON, [0, 1.62, 1.64], [0.3, 0, 0]);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; b.aim(crystal(0.06, 0.42, 5, 0.2), ICE, [Math.cos(a) * 0.3, 1.62 + Math.sin(a) * 0.3, 1.68], [Math.cos(a), Math.sin(a), 0.3], 1, "glow"); }
  b.build(body);
  const heart = at(glowSprite(GLOW, 1.6, 0.55), 0, 1.62, 1.85); body.add(heart);
  // ---- leher berotot + belenggu besi berduri & rantai putus menjuntai
  const headBase: V3[] = [[-1.05, 2.55, 1.75], [0, 2.95, 2.05], [1.05, 2.55, 1.75]];
  const nk = new PB();
  headBase.forEach((h, i) => {
    const mid: V3 = [h[0] * 0.7, (2.1 + h[1]) / 2 + 0.15, (1.15 + h[2]) / 2 + 0.05];
    nk.add(taper([[h[0] * 0.3, 2.05, 1.05], mid, [h[0], h[1] - 0.1, h[2] - 0.15]], 0.48, 0.34, 16, 16), i === 1 ? FUR : FUR2);
    for (let k = 0; k < 7; k++) tuft(nk, [h[0] * (0.35 + k * 0.1), 2.3 + k * 0.11 + (i === 1 ? k * 0.05 : 0), 1.15 + k * 0.11], [h[0] * 0.3, 0.7, -1], 0.55, 0.11, k % 2 ? FUR2 : FROST2);
    const cx = mid[0], cy = mid[1], cz = mid[2];
    nk.add(hring(0.46, 0.09, TAU, 28), IRON, [cx, cy, cz], [0.9, h[0] * 0.45, 0]);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; nk.aim(cone(0.06, 0.32, 6), 0xb8c4d2, [cx + Math.cos(a) * 0.48, cy + Math.sin(a) * 0.35, cz + Math.sin(a) * 0.12], [Math.cos(a), Math.sin(a), 0.2]); }
    chain(nk, [[cx, cy - 0.42, cz + 0.05], [cx + h[0] * 0.2 + 0.05, cy - 0.95, cz - 0.1], [cx + h[0] * 0.3 + 0.1, cy - 1.35, cz]], 9, 0.08, IRON);
  });
  nk.build(body);
  // ---- tiga kepala serigala neraka bertengkorak
  const heads = headBase.map((h, i) => {
    const head = grp(body, h[0], h[1], h[2]);
    head.rotation.y = (i - 1) * 0.38;
    const S = i === 1 ? 1.32 : 1.15;
    head.scale.setScalar(S);
    const hp = new PB()
      .add(sph(0.42, 26, 20), FUR, [0, 0.03, -0.02], Z, [0.9, 0.78, 1.12])
      .add(taper([[0, -0.02, 0.2], [0, -0.06, 0.62], [0, -0.1, 1.05]], 0.25, 0.12, 16, 14), FUR2)       // moncong panjang meruncing
      .add(sph(0.12, 14, 12), FUR2, [0, -0.1, 1.05], Z, [1, 0.85, 0.8])
      .add(sph(0.06, 14, 10), 0x0a0c12, [0, -0.03, 1.16], Z, [1.5, 0.75, 0.9])                                // hidung
      // bibir atas TERTARIK ke belakang memperlihatkan gusi merah tua
      .add(box(0.3, 0.07, 0.62), GUM, [0, -0.17, 0.72])
      .add(box(0.26, 0.05, 0.5), GUM2, [0, -0.13, 0.74])
      // tonjolan alis tulang berat yang menukik (wajah marah)
      .add(plate([[-0.3, 0], [0.3, 0], [0.2, 0.13], [0, 0.18], [-0.2, 0.13]], 0.07, 0.02), BONE2, [0, 0.25, 0.34], [-0.35, 0, 0]);
    for (const s of [1, -1]) {
      hp.add(plate([[0, 0], [0.34, 0.06], [0.3, 0.2], [0.02, 0.14]], 0.04, 0.01), FUR2, [s * 0.25, -0.02, 0.32], [0, s * 1.2, s * -0.15])
        .add(box(0.3, 0.06, 0.07), FURD, [s * 0.15, 0.25, 0.42], [0, s * 0.25, s * -0.5])                       // alis gelap menukik tajam
        // MATA: rongga cekung dalam, iris kecil menyala, pupil celah vertikal (tidak lagi "bola" aneh)
        .add(sph(0.085, 14, 10), DARK, [s * 0.16, 0.16, 0.4], [0, s * 0.35, s * -0.35], [1.35, 0.62, 0.55])
        .add(sph(0.04, 12, 10), GLOW, [s * 0.16, 0.16, 0.44], [0, s * 0.35, s * -0.35], [1.25, 0.8, 0.4], "glow")
        .add(box(0.012, 0.055, 0.02), DARK, [s * 0.16, 0.16, 0.465], [0, s * 0.35, 0]);
      for (let k = 0; k < 4; k++) hp.add(box(0.16, 0.02, 0.025), DARK, [s * 0.11, 0.05 - k * 0.03, 0.72 + k * 0.08], [0.4, s * 0.45, 0]); // kerut moncong menggeram dalam
      // telinga runcing rebah ke belakang + sobek
      hp.aim(cone(0.13, 0.62, 6), FUR, [s * 0.22, 0.28, -0.14], [s * 0.35, 0.55, -0.9]).aim(cone(0.06, 0.36, 5), FLESH, [s * 0.22, 0.29, -0.11], [s * 0.35, 0.55, -0.9]);
      for (let k = 0; k < 5; k++) tuft(hp, [s * 0.32, -0.15 + k * 0.08, 0.05 - k * 0.08], [s * 0.8, -0.3, -0.6], 0.48, 0.08, k % 2 ? FROST2 : FUR2);
      // liur membeku: es runcing menggantung dari rahang atas
      for (let k = 0; k < 2; k++) hp.aim(crystal(0.02, 0.14 + k * 0.06, 5, 0.25), ICE, [s * (0.13 - k * 0.04), -0.24, 0.5 + k * 0.22], [0, -1, 0], 1, "ice");
    }
    // tengkorak terbuka (setengah wajah busuk membeku) pada kepala tengah; kepala samping penuh bekas cakar
    if (i === 1) {
      hp.add(plate([[-0.1, 0], [0.1, 0], [0.06, 0.5], [-0.06, 0.5]], 0.05, 0.015), BONE, [0, 0.08, 0.62], [-1.45, 0, 0]); // batang hidung tengkorak
      // mahkota es penjaga: tujuh tombak es menjulang dari tengkorak
      for (let c = 0; c < 7; c++) hp.aim(crystal(0.07, 0.5 + (3 - Math.abs(c - 3)) * 0.22, 6, 0.2), c % 2 ? ICE : FROST, [(c - 3) * 0.1, 0.32, -0.05 - Math.abs(c - 3) * 0.04], [(c - 3) * 0.22, 1, -0.35], 1, c % 2 ? "glow" : "ice");
    } else {
      for (let k = 0; k < 3; k++) hp.add(box(0.035, 0.42, 0.02), FLESH, [h[0] > 0 ? 0.2 - k * 0.07 : -0.2 + k * 0.07, 0.12, 0.4], [-0.9, 0, h[0] > 0 ? 0.5 : -0.5]);
      for (let c = 0; c < 4; c++) hp.aim(crystal(0.06, 0.4 + (c % 2) * 0.2, 5, 0.2), c % 2 ? ICE : FROST, [(c - 1.5) * 0.12, 0.3, -0.22], [(c - 1.5) * 0.25, 0.75, -1], 1, "ice");
    }
    // barisan taring atas (taring ke-2 sangat panjang)
    fangs(hp, 6, 0.13, -0.2, 1.0, 0.36, 0.17, -1);
    hp.build(head);
    const jaw = grp(head, 0, -0.2, 0.16);
    const jp = new PB().add(taper([[0, 0, 0], [0, -0.04, 0.45], [0, -0.06, 0.78]], 0.2, 0.11, 14, 12), FUR2)
      .add(sph(0.11, 12, 10), FUR2, [0, -0.06, 0.78], Z, [1, 0.8, 0.8])
      .add(box(0.24, 0.06, 0.66), GUM, [0, 0.06, 0.36])
      .add(taper([[0, 0.08, 0.1], [0, 0.1, 0.45], [0, 0.04, 0.82]], 0.08, 0.045, 10, 8), TONGUE, Z, [0, 0, 0], [1.4, 0.5, 1]);
    for (const s of [1, -1]) jp.aim(crystal(0.02, 0.22, 5, 0.25), ICE, [s * 0.1, -0.12, 0.6], [0, -1, 0], 1, "ice"); // liur beku menetes
    fangs(jp, 6, 0.12, 0.08, 0.74, 0.18, 0.15, 1);
    jp.build(jaw);
    const eye = at(glowSprite(GLOW, 0.55, 0.85), 0, 0.16, 0.48); head.add(eye);
    const breath = at(glowSprite(0xd6faff, 1.2, 0), 0, -0.18, 1.25); head.add(breath);
    return { head, jaw, i, breath };
  });
  // ---- kaki tebal berotot dengan cakar es panjang & belenggu
  const legs = ([[1, true], [-1, true], [1, false], [-1, false]] as const).map(([s, front]) => {
    const hip = grp(body, s * 0.62, 1.65, front ? 0.85 : -1.0);
    const kneeY = front ? -0.85 : -0.66, kneeZ = front ? 0.05 : -0.28;
    const up = new PB();
    if (front) up.add(taper([[0, 0.25, 0], [s * 0.05, -0.4, 0.06], [0, kneeY, kneeZ]], 0.4, 0.2, 14, 14), FUR);
    else up.add(taper([[0, 0.3, 0.2], [0, -0.24, 0.0], [0, kneeY, kneeZ]], 0.48, 0.21, 14, 14), FUR);
    up.aim(crystal(0.12, 0.65, 6, 0.2), ICE, [s * 0.33, 0.05, -0.05], [s, 0.7, -0.4], 1, "ice")
      .aim(crystal(0.08, 0.45, 5, 0.2), FROST, [s * 0.3, -0.15, 0.1], [s, 0.4, 0.2], 1, "ice");
    for (let k = 0; k < 4; k++) tuft(up, [s * 0.2, -0.15 - k * 0.14, -0.15], [s * 0.3, -0.6, -1], 0.4, 0.08, k % 2 ? FROST2 : FUR2);
    up.build(hip);
    const knee = grp(hip, 0, kneeY, kneeZ);
    const kp = new PB();
    if (front) kp.add(taper([[0, 0, 0], [0, -0.36, 0.03], [0, -0.66, 0.06]], 0.2, 0.13, 12, 12), FUR2);
    else kp.add(taper([[0, 0, 0], [0, -0.42, 0.28], [0, -0.86, 0.24]], 0.21, 0.13, 12, 12), FUR2);
    const py = front ? -0.72 : -0.9, pz = front ? 0.17 : 0.34;
    kp.add(hring(0.17, 0.05, TAU, 18), IRON, [0, py + 0.3, pz - 0.12], [PI / 2, 0, 0])               // belenggu kaki
      .add(sph(0.25, 16, 12), FURD, [0, py, pz], Z, [1.15, 0.55, 1.4]);
    for (let c = 0; c < 4; c++) kp.aim(crystal(0.06, 0.5, 6, 0.2), 0xf4fbff, [(c - 1.5) * 0.11, py - 0.02, pz + 0.28], [0, -0.5, 1], 1, "lit");
    for (let k = 0; k < 2; k++) tuft(kp, [0, py + 0.2 + k * 0.1, pz - 0.15], [0, -0.3, -1], 0.3, 0.07, FROST2);
    kp.build(knee);
    return { hip, knee, s, front };
  });
  // ---- ekor: tulang belakang terbuka berujung gugus kristal gletser
  const tail = grp(body, 0, 1.85, -1.5);
  const tp = new PB().add(taper([[0, 0, 0], [0, 0.45, -0.6], [0, 0.35, -1.3], [0, 0.7, -1.9]], 0.22, 0.07, 20, 12), FUR);
  for (let i = 0; i < 7; i++) tp.add(sph(0.07, 8, 6), BONE, [0, 0.3 + Math.sin(i * 0.5) * 0.12 + 0.12, -0.2 - i * 0.24]);
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5; tp.aim(crystal(0.1, 0.75, 6, 0.25), i % 2 ? GLOW : FROST, [0, 0.7, -1.9], [Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5, -1], 1, i % 2 ? "glow" : "ice"); }
  tp.build(tail);
  // ---- kepingan salju mengorbit + kabut beku pekat di kaki
  const aura = grp(root, 0, 2.4, 0);
  const ap = new PB();
  for (let i = 0; i < 12; i++) ap.aim(crystal(0.09, 0.55, 5, 0.3), i % 2 ? GLOW : FROST, [Math.cos((i * TAU) / 12) * 3.1, Math.sin(i * 1.7) * 0.6, Math.sin((i * TAU) / 12) * 3.1], [0, 1, 0], 1, "glow");
  ap.build(aura);
  root.add(at(glowSprite(0xbfefff, 6, 0.28), 0, 0.4, 0));
  for (let i = 0; i < 6; i++) root.add(at(glowSprite(0x9fb8d0, 3.2, 0.22), Math.cos(i * 1.05) * 2.2, 0.3, Math.sin(i * 1.05) * 2.2));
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
  // ---- REVISI: KAWAH GUNUNG BERAPI di punggung & bahu — kerucut basalt bergerigi yang terus memuntahkan lava & asap
  const volc = grp(torso, 0, 1.75, -0.75);
  const vp = new PB()
    .add(lathe([[1.05, 0], [0.95, 0.35], [0.72, 0.85], [0.5, 1.25], [0.42, 1.38], [0.48, 1.42], [0.36, 1.36]], 28), OB, Z, [-0.35, 0, 0])
    .add(new THREE.CircleGeometry(0.4, 20), LAVA, [0, 1.3, -0.42], [-PI / 2 - 0.35, 0, 0], 1, "glow");
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; vp.aim(crystal(0.12, 0.45 + (i % 3) * 0.2, 5, 0.2), i % 3 ? OB3 : EDGE, [Math.cos(a) * 0.45, 1.42 - 0.04, Math.sin(a) * 0.45 - 0.45], [Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6 - 0.3]); }
  // lava meleleh dari bibir kawah menuruni punggung & bahu
  for (let i = 0; i < 6; i++) { const a = PI * 0.15 + (i / 5) * PI * 0.7 + PI; const sx = Math.cos(a), sz = Math.sin(a);
    vp.add(taper([[sx * 0.42, 1.38, sz * 0.42 - 0.45], [sx * 0.65, 0.9, sz * 0.6 - 0.25], [sx * 0.9, 0.35, sz * 0.8 - 0.05], [sx * 1.0, 0.0, sz * 0.9]], 0.09, 0.04, 16, 6), i % 2 ? LAVA : HOT, Z, [-0.35, 0, 0], 1, "glow"); }
  vp.build(volc);
  const craterGlow = at(glowSprite(LAVA, 3.4, 0.75), 0, 1.55, -0.95); volc.add(craterGlow);
  const smoke = Array.from({ length: 6 }, (_, i) => { const sp = glowSprite(0x1a1210, 2.4, 0.7); (sp.material as THREE.SpriteMaterial).blending = THREE.NormalBlending; volc.add(sp); return { sp, ph: i / 6 }; });
  const spits = Array.from({ length: 5 }, (_, i) => { const sp = glowSprite(i % 2 ? HOT : LAVA, 0.6, 0.95); volc.add(sp); return { sp, ph: i / 5, a: i * 1.3 }; });
  // ---- REVISI: kepala = TOPENG TENGKORAK BASALT bertanduk, mata berkobar, mahkota duri lava, JANGGUT LAVA mengalir
  const head = grp(torso, 0, 2.15, 0.38);
  const hp = new PB()
    .add(sph(0.44, 26, 20), OB, [0, 0.08, -0.04], Z, [0.98, 1.05, 1.0])
    .add(plate([[-0.46, 0], [0.46, 0], [0.4, 0.3], [0.16, 0.4], [0, 0.32], [-0.16, 0.4], [-0.4, 0.3]], 0.16, 0.03), OB3, [0, 0.1, 0.36], [-0.1, 0, 0])   // dahi topeng
    .add(box(0.12, 0.3, 0.12), OB2, [0, -0.05, 0.42], [0.15, 0, 0])                        // tulang hidung
    .add(sph(0.06, 8, 6), 0x050202, [0.05, -0.15, 0.48]).add(sph(0.06, 8, 6), 0x050202, [-0.05, -0.15, 0.48]);
  for (const s2 of [1, -1]) {
    hp.add(sph(0.12, 14, 10), 0x050202, [s2 * 0.17, 0.04, 0.38], Z, [1.25, 0.85, 0.5])        // rongga mata dalam
      .add(sph(0.065, 10, 8), HOT, [s2 * 0.17, 0.04, 0.42], Z, [1.3, 0.8, 0.6], "glow")
      .add(box(0.24, 0.06, 0.08), OB3, [s2 * 0.18, 0.17, 0.42], [0, 0, s2 * -0.38])            // alis batu menukik
      .add(box(0.12, 0.3, 0.08), OB2, [s2 * 0.32, -0.12, 0.3], [0, s2 * 0.4, 0])               // tulang pipi
      // tanduk domba melingkar besar + tanduk depan
      .add(taper([[s2 * 0.32, 0.28, -0.05], [s2 * 0.75, 0.6, -0.2], [s2 * 1.0, 0.32, -0.58], [s2 * 0.9, -0.12, -0.52], [s2 * 0.72, -0.05, -0.15], [s2 * 0.88, 0.16, 0.12]], 0.17, 0.025, 30, 12), EDGE)
      .add(taper([[s2 * 0.2, 0.42, 0.1], [s2 * 0.34, 0.82, 0.2], [s2 * 0.3, 1.2, 0.45]], 0.1, 0.012, 16, 8), BONE);
    for (let k = 0; k < 5; k++) hp.add(hring(0.16 - k * 0.018, 0.024, TAU, 12), OB3, [s2 * (0.47 + k * 0.12), 0.48 - k * 0.04, -0.12 - k * 0.1], [0.6, s2 * 0.8, 0]);
    vein(hp, [[s2 * 0.17, 0.0, 0.43], [s2 * 0.2, -0.15, 0.42], [s2 * 0.24, -0.32, 0.36]], 0.018, LAVA);    // air mata lava
  }
  for (let k = 0; k < 7; k++) hp.aim(cone(0.024, k === 1 || k === 5 ? 0.14 : 0.08, 5), BONE, [(k - 3) * 0.06, -0.24, 0.42], [0, -1, 0.1]);
  for (let i = 0; i < 9; i++) { const a = -1.05 + i * 0.26; hp.aim(crystal(0.06, 0.55 + (i === 4 ? 0.5 : (i % 2) * 0.2), 5, 0.2), i % 2 ? OB3 : LAVA, [Math.sin(a) * 0.34, 0.45, Math.cos(a) * 0.12 - 0.12], [Math.sin(a) * 0.45, 1, -0.25], 1, i % 2 ? "lit" : "glow"); }
  hp.build(head);
  const headGlow = at(glowSprite(HOT, 1.6, 0.55), 0, 0.75, -0.05); head.add(headGlow);
  const eyeFire = at(glowSprite(HOT, 1.1, 0.85), 0, 0.04, 0.5); head.add(eyeFire);
  const jaw = grp(head, 0, -0.24, 0.12);
  const jp = new PB().add(box(0.55, 0.16, 0.42), OB2, [0, -0.06, 0.18]).add(box(0.4, 0.05, 0.32), LAVA, [0, 0.03, 0.2], Z, 1, "glow");
  fangs(jp, 4, 0.19, 0.04, 0.38, 0.12, 0.16, 1, BONE);
  // janggut lava menetes dari rahang
  for (let i = 0; i < 6; i++) jp.add(taper([[(i - 2.5) * 0.08, -0.12, 0.3], [(i - 2.5) * 0.09, -0.4, 0.32], [(i - 2.5) * 0.07, -0.65 - (i % 2) * 0.15, 0.25]], 0.05, 0.015, 12, 6), i % 2 ? HOT : LAVA, Z, Z, 1, "glow");
  jp.build(jaw);
  const mouthGlow = at(glowSprite(LAVA, 1.4, 0), 0, -0.05, 0.4); jaw.add(mouthGlow);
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
    root, scale: 2.7,
    update(e, t, dt) {
      const m = st.tick(e, dt), { w, castT, air } = st.s, busy = w > 0.2, a = e.attack, ph = e.anim * 4.2;
      // REVISI: kawah punggung terus erupsi — asap tebal naik, gumpalan lava menyembur, makin ganas saat skill & Fase 2
      const rage = (e.phase === 2 ? 1.5 : 1) + (busy ? 0.6 : 0);
      sop(craterGlow, 0.6 + Math.sin(t * 3.1) * 0.15 + (rage - 1) * 0.3);
      smoke.forEach(({ sp, ph: p0 }, i) => { const u = (t * 0.22 * rage + p0) % 1; sp.position.set(Math.sin(i * 2.1 + t * 0.3) * 0.4 * u, 1.6 + u * 4.5, -0.9 - u * 1.2); sp.scale.setScalar(1.6 + u * 4.5); sop(sp, 0.75 * (1 - u)); });
      spits.forEach(({ sp, ph: p0, a: a0 }) => { const u = (t * 0.7 * rage + p0) % 1; sp.position.set(Math.cos(a0) * u * 1.4, 1.5 + u * 3.2 - u * u * 3.6, -0.95 + Math.sin(a0) * u * 1.4); sp.scale.setScalar(0.6 * (1 - u * 0.5)); sop(sp, u < 0.95 ? 0.95 : 0); });
      eyeFire.scale.setScalar(1.1 + Math.sin(t * 13) * 0.12 + (busy ? 0.5 : 0));
      sop(mouthGlow, busy ? 0.9 : 0.25 + Math.max(0, Math.sin(t * 2)) * 0.2);
      volc.rotation.x = Math.sin(t * 1.4) * 0.02;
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

/** 25 Cerberus · 50 Golem Obsidian · 75 Qin Shi Huang (chinaBosses.ts) · 100 Cyrus the Great (persiaBosses.ts) — dibangun saat dibutuhkan. */
export const WORLD_HD_FACTORIES: (() => BossRig)[] = [cerberus, golem, qinShiHuangHD, cyrusHD];
export type { Game };