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

// =====================================================================================================
//  75 — NAGA SUPERNOVA (naga galaksi: berjalan 4 kaki di darat, sayap terlipat · Fase 2 terbang penuh)
//  Sisik hitam-biru malam, perut emas, tanduk gading, inti bintang putih-emas di dada,
//  membran sayap nebula berlapis (biru laut · magenta · emas), bukan ungu semua.
// =====================================================================================================
function voidDragon(): BossRig {
  const root = new THREE.Group();
  const body = grp(root, 0, 0, 0);
  const SC = 0x0d1324, SC2 = 0x18233f, SC3 = 0x2a3c66, BELLY = 0xd9a84e, BELLY2 = 0x9a7234, HORN = 0xf3e6c0, GOLD = 0xf0c255,
    CY = 0x5ff0ff, MAG = 0xff62d0, NOVA = 0xffefb0, ORNG = 0xff9a3a, STAR = 0xffffff, MEM = 0x13285a, MEM2 = 0x4a1650, MEM3 = 0x0e4a55, DARK = 0x04060b, GUM = 0x5a1238;
  // ---- badan berotot: dada dalam, punggung melengkung, pinggul kokoh
  const bp = new PB()
    .add(taper([[0, 2.05, 1.25], [0, 2.2, 0.35], [0, 2.1, -0.55], [0, 1.9, -1.4]], 0.98, 0.7, 28, 20), SC)
    .add(sph(1.0, 28, 20), SC, [0, 2.0, 1.05], Z, [1.0, 1.05, 1.15])
    .add(sph(0.82, 24, 18), SC2, [0, 1.95, -1.2], Z, [1.05, 0.95, 1.0])
    .add(taper([[0, 1.25, 1.45], [0, 1.2, 0.3], [0, 1.35, -1.0]], 0.62, 0.42, 20, 14), BELLY2);
  for (let i = 0; i < 11; i++) bp.add(plate([[-0.42, 0], [0.42, 0], [0.36, 0.24], [-0.36, 0.24]], 0.06, 0.02), i % 2 ? BELLY : BELLY2, [0, 0.98 + Math.abs(i - 3) * 0.035, 1.55 - i * 0.26], [PI / 2 - 0.15, 0, 0]);
  // pelat punggung bertumpuk + duri: emas & kristal cyan bergantian
  for (let i = 0; i < 11; i++) {
    bp.add(plate([[-0.5, 0], [0.5, 0], [0.28, 0.34], [-0.28, 0.34]], 0.07, 0.02), i % 2 ? SC3 : SC2, [0, 3.05 - Math.abs(i - 2) * 0.05, 1.45 - i * 0.28], [-PI / 2 + 0.25, 0, 0]);
    bp.aim(crystal(0.16, 0.5 + ((i + 1) % 3) * 0.3, 6, 0.2), i % 3 === 0 ? CY : GOLD, [0, 3.2 - i * 0.05, 1.4 - i * 0.3], [0, 1, -0.5], 1, i % 3 === 0 ? "glow" : "lit");
  }
  // rasi bintang di sisi tubuh: titik + garis penghubung bercahaya
  for (const s of [1, -1]) {
    const pts: V3[] = [[s * 0.92, 2.3, 1.1], [s * 0.98, 2.0, 0.5], [s * 0.9, 2.25, -0.1], [s * 0.95, 1.85, -0.7], [s * 0.78, 2.05, -1.35]];
    pts.forEach((p, k) => { bp.add(sph(0.06, 8, 6), k % 2 ? MAG : STAR, p, Z, 1, "glow"); if (k) bp.add(taper([pts[k - 1]!, p], 0.012, 0.012, 2, 4), CY, Z, Z, 1, "glow"); });
  }
  // inti bintang supernova di dada, dibingkai sisik emas
  bp.add(sph(0.3, 18, 14), NOVA, [0, 1.6, 2.05], Z, [1, 1.2, 0.6], "glow").add(sph(0.16, 12, 10), STAR, [0, 1.6, 2.18], Z, 1, "glow");
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; bp.aim(crystal(0.06, 0.35, 5, 0.2), GOLD, [Math.cos(a) * 0.36, 1.6 + Math.sin(a) * 0.42, 2.05], [Math.cos(a), Math.sin(a), 0.4]); }
  bp.build(body);
  const core = at(glowSprite(NOVA, 2.2, 0.55), 0, 1.6, 2.2); body.add(core);
  // ---- leher S menjulur ke DEPAN (bukan tegak seperti jerapah)
  const neckSegs: THREE.Group[] = [];
  let parent: THREE.Object3D = body, pos: V3 = [0, 2.5, 1.85];
  const NR = [0.62, 0.55, 0.48, 0.42, 0.38];
  for (let i = 0; i < 5; i++) {
    const seg = grp(parent, pos[0], pos[1], pos[2]);
    new PB().add(taper([[0, 0, 0], [0, 0.02, 0.3], [0, 0.03, 0.58]], NR[i]!, NR[i]! - 0.06, 14, 12), i % 2 ? SC : SC2)
      .add(plate([[-0.25, 0], [0.25, 0], [0.2, 0.42], [-0.2, 0.42]], 0.05, 0.015), BELLY, [0, -NR[i]! + 0.06, 0.1], [PI / 2 - 0.05, 0, 0])
      .aim(crystal(0.1, 0.5 - i * 0.04, 5, 0.25), i % 2 ? GOLD : CY, [0, NR[i]! - 0.02, 0.25], [0, 1, -0.6], 1, i % 2 ? "lit" : "glow").build(seg);
    neckSegs.push(seg); parent = seg; pos = [0, 0.03, 0.56];
  }
  // ---- kepala naga besar berbentuk baji: moncong panjang, mahkota tanduk ke belakang, alis menukik, mata menyala
  const head = grp(parent, 0, 0.05, 0.55);
  const hp = new PB()
    .add(sph(0.5, 24, 18), SC, [0, 0.1, 0.05], Z, [1.0, 0.82, 1.1])
    .add(taper([[0, 0.08, 0.2], [0, 0.06, 0.8], [0, -0.02, 1.35], [0, -0.06, 1.62]], 0.42, 0.16, 20, 14), SC2)       // moncong
    .add(sph(0.17, 14, 12), SC2, [0, -0.06, 1.6], Z, [1, 0.8, 0.9])
    .add(plate([[-0.38, 0], [0.38, 0], [0.22, 0.9], [0, 1.25], [-0.22, 0.9]], 0.08, 0.02), SC3, [0, 0.42, -0.1], [-PI / 2 + 0.1, 0, 0])  // pelat dahi
    .add(sph(0.05, 8, 6), DARK, [0.09, 0.04, 1.7]).add(sph(0.05, 8, 6), DARK, [-0.09, 0.04, 1.7]);
  for (let k = 0; k < 5; k++) hp.aim(crystal(0.05, 0.22, 5, 0.25), k === 2 ? CY : HORN, [0, 0.22 - k * 0.02, 1.4 - k * 0.22], [0, 1, 0.3], 1, k === 2 ? "glow" : "lit"); // tanduk hidung
  for (const s of [1, -1]) {
    hp.add(sph(0.09, 12, 10), DARK, [s * 0.25, 0.2, 0.55], Z, [1.4, 0.7, 0.6])
      .add(box(0.24, 0.06, 0.05), CY, [s * 0.25, 0.2, 0.6], [0, s * 0.4, s * -0.35], 1, "glow")
      .add(sph(0.045, 8, 6), STAR, [s * 0.25, 0.2, 0.63], Z, 1, "glow")
      .add(plate([[0, 0], [0.38, -0.14], [0.4, -0.06], [0.04, 0.08]], 0.05, 0.015), SC3, [s * 0.06, 0.32, 0.6], [-0.45, s > 0 ? 0 : PI, -0.12]) // alis menukik
      // tanduk mahkota utama melengkung ke belakang + tanduk kedua emas
      .add(taper([[s * 0.24, 0.38, 0.0], [s * 0.5, 0.65, -0.45], [s * 0.6, 0.78, -1.0], [s * 0.5, 0.7, -1.55]], 0.15, 0.015, 22, 10), HORN)
      .add(taper([[s * 0.36, 0.18, -0.1], [s * 0.7, 0.22, -0.5], [s * 0.82, 0.12, -0.95]], 0.1, 0.012, 16, 8), GOLD)
      .add(taper([[s * 0.15, 0.45, -0.15], [s * 0.25, 0.85, -0.5], [s * 0.2, 1.0, -0.9]], 0.07, 0.01, 14, 8), HORN);
    for (let k = 0; k < 5; k++) hp.aim(cone(0.06, 0.38, 5), k % 2 ? GOLD : HORN, [s * 0.4, -0.1 + k * 0.04, 0.3 - k * 0.22], [s * 0.8, -0.25, -0.6]); // jumbai pipi berduri
    for (let k = 0; k < 3; k++) hp.add(box(0.16, 0.025, 0.025), DARK, [s * 0.2, 0.12 - k * 0.04, 1.0 + k * 0.12], [0.2, s * 0.35, 0]);  // kerut moncong
  }
  fangs(hp, 7, 0.2, -0.12, 1.6, 0.45, 0.2, -1);
  hp.build(head);
  head.add(at(glowSprite(CY, 1.1, 0.6), 0, 0.2, 0.62));
  const jaw = grp(head, 0, -0.14, 0.12);
  const jp = new PB().add(taper([[0, 0, 0], [0, -0.08, 0.7], [0, -0.06, 1.4]], 0.32, 0.12, 14, 10), SC2).add(box(0.28, 0.04, 1.1), GUM, [0, 0.04, 0.7])
    .add(sph(0.13, 12, 10), SC2, [0, -0.06, 1.42], Z, [1, 0.7, 0.8]);
  for (const s of [1, -1]) for (let k = 0; k < 3; k++) jp.aim(cone(0.05, 0.3, 5), HORN, [s * 0.25, -0.1, 0.4 - k * 0.2], [s * 0.4, -1, -0.4]);
  fangs(jp, 7, 0.18, 0.0, 1.45, 0.4, 0.17, 1);
  jp.build(jaw);
  const mouthGlow = at(glowSprite(NOVA, 1.2, 0), 0, -0.1, 1.3); head.add(mouthGlow);
  // ---- sayap besar: lengan sayap + 4 jari, membran nebula tiga lapis
  const wings = [1, -1].map((s) => {
    const wing = grp(body, s * 0.7, 2.75, 0.8);
    const wi = new PB().add(taper([[0, 0, 0], [s * 1.1, 0.15, 0.05], [s * 2.3, 0.08, 0]], 0.24, 0.14, 12, 10), SC2)
      .add(sph(0.2, 12, 10), SC3, [s * 2.3, 0.08, 0])
      .add(sheet([[0, 0, 0], [s * 2.3, 0, 0], [s * 2.1, -0.02, -2.1], [s * 1.1, -0.02, -2.5], [s * 0.1, 0, -2.0]]), MEM)
      .aim(cone(0.1, 0.5, 5), HORN, [s * 2.3, 0.15, 0.05], [s * 0.2, 0.8, 0.4]);
    for (let k = 0; k < 8; k++) wi.add(sph(0.045, 6, 4), k % 3 === 0 ? MAG : k % 2 ? CY : STAR, [s * (0.4 + k * 0.24), 0.01, -0.6 - (k % 3) * 0.45], Z, 1, "glow");
    wi.build(wing);
    const outer = grp(wing, s * 2.3, 0.08, 0);
    const tips: V3[] = [[s * 3.3, 0.1, 0.35], [s * 3.5, 0, -1.2], [s * 2.7, 0, -2.5], [s * 1.2, 0, -3.0]];
    const wo = new PB();
    tips.forEach((tp) => wo.add(taper([[0, 0, 0], [tp[0] * 0.5, 0.04, tp[2] * 0.5], tp], 0.11, 0.025, 12, 8), SC2));
    wo.add(sheet([[0, 0, 0], tips[0]!, [s * 3.0, -0.01, -0.45], tips[1]!]), MEM)
      .add(sheet([[0, 0, 0], tips[1]!, [s * 2.4, -0.01, -1.7], tips[2]!]), MEM2)
      .add(sheet([[0, 0, 0], tips[2]!, [s * 1.4, -0.01, -2.2], tips[3]!, [s * -0.2, 0, -2.1]]), MEM3);
    for (let k = 0; k < 14; k++) wo.add(sph(0.045, 6, 4), k % 3 === 0 ? MAG : k % 2 ? CY : STAR, [s * (0.5 + (k % 7) * 0.42), 0.01, -0.3 - Math.floor(k / 7) * 1.0 - (k % 2) * 0.25], Z, 1, "glow");
    for (const tp of tips) wo.aim(cone(0.07, 0.42, 5), GOLD, tp, [tp[0], 0, tp[2]]);
    wo.build(outer);
    const neb = at(glowSprite(s > 0 ? CY : MAG, 3.0, 0), s * 1.6, 0.05, -1.2); outer.add(neb);
    return { wing, outer, s, neb };
  });
  // ---- empat kaki tebal: paha berotot, kaki belakang digitigrade, cakar emas besar
  const legs = ([[1, true], [-1, true], [1, false], [-1, false]] as const).map(([s, front]) => {
    const hip = grp(body, s * 0.72, 1.75, front ? 1.0 : -1.15);
    const up = new PB();
    if (front) up.add(sph(0.48, 16, 12), SC2, [s * 0.05, 0.1, 0], Z, [0.9, 1.1, 1.0]).add(taper([[0, 0.1, 0], [s * 0.06, -0.4, 0.08], [0, -0.75, 0.05]], 0.4, 0.26, 12, 12), SC);
    else up.add(sph(0.6, 18, 14), SC2, [s * 0.05, 0.05, 0.05], Z, [0.85, 1.15, 1.2]).add(taper([[0, 0.1, 0.1], [s * 0.06, -0.35, 0.35], [0, -0.7, 0.4]], 0.48, 0.28, 12, 12), SC);
    up.add(plate([[-0.24, 0], [0.24, 0], [0.15, 0.42], [-0.15, 0.42]], 0.06, 0.015), SC3, [s * 0.35, -0.05, 0], [0, s * 1.3, 0])
      .aim(crystal(0.07, 0.35, 5, 0.25), GOLD, [s * 0.38, 0.2, -0.1], [s * 0.5, 0.6, -0.6]).build(hip);
    const knee = grp(hip, 0, -0.75, front ? 0.05 : 0.4);
    const kp = new PB().add(taper([[0, 0, 0], [0, -0.38, front ? 0.05 : -0.25], [0, -0.72, front ? 0.12 : -0.2]], front ? 0.26 : 0.27, 0.17, 10, 10), SC2)
      .add(sph(0.3, 14, 12), SC, [0, -0.8, front ? 0.22 : -0.05], Z, [1.15, 0.5, 1.4]);
    const fz = front ? 0.22 : -0.05;
    for (let c = 0; c < 3; c++) kp.aim(cone(0.07, 0.48, 6), GOLD, [(c - 1) * 0.16, -0.84, fz + 0.32], [0, -0.45, 1]);
    kp.aim(cone(0.06, 0.32, 6), GOLD, [0, -0.78, fz - 0.3], [0, -0.5, -1]);
    kp.build(knee);
    return { hip, knee, s, front };
  });
  // ---- ekor tebal panjang berujung bilah bintang
  const tailSegs: THREE.Group[] = [];
  let tparent: THREE.Object3D = body, tpos: V3 = [0, 1.95, -1.75];
  for (let i = 0; i < 7; i++) {
    const seg = grp(tparent, tpos[0], tpos[1], tpos[2]);
    const r0 = Math.max(0.08, 0.6 - i * 0.075);
    const sp = new PB().add(taper([[0, 0, 0], [0, -0.03, -0.42], [0, -0.04, -0.8]], r0, Math.max(0.05, r0 - 0.07), 12, 10), i % 2 ? SC : SC2)
      .aim(crystal(0.1, 0.4, 5, 0.25), i % 2 ? GOLD : CY, [0, r0 + 0.02, -0.38], [0, 1, -0.6], 1, i % 2 ? "lit" : "glow");
    if (i === 6) sp.add(plate([[0, 0], [0.6, 0.45], [0.16, 1.4], [0, 1.6], [-0.16, 1.4], [-0.6, 0.45]], 0.06, 0.02), GOLD, [0, 0, -0.75], [-PI / 2, 0, 0])
      .add(plate([[0, 0.2], [0.3, 0.5], [0.08, 1.2], [0, 1.35], [-0.08, 1.2], [-0.3, 0.5]], 0.08, 0), CY, [0, 0, -0.75], [-PI / 2, 0, 0], 1, "glow");
    sp.build(seg);
    tailSegs.push(seg); tparent = seg; tpos = [0, -0.04, -0.8];
  }
  // debu bintang mengorbit (cyan, magenta, emas, oranye nova)
  const dust = grp(root, 0, 2.7, 0);
  const dp = new PB();
  for (let i = 0; i < 22; i++) dp.add(gem(0.08, 0.24, 0.6), [MAG, CY, GOLD, ORNG][i % 4]!, [Math.cos((i * TAU) / 22) * 3.8, Math.sin(i * 1.3) * 1.0, Math.sin((i * TAU) / 22) * 3.8], [i, i, 0], 1, "glow");
  dp.build(dust);
  outline(root, 500);
  const st = rigState();
  return {
    root, scale: 2.3,
    update(e, t, dt) {
      const m = st.tick(e, dt, 1.2), { w, air } = st.s, busy = w > 0.2, a = e.attack, ph = e.anim * 4.2;
      root.position.y = e.y;
      // TERBANG hanya saat benar-benar di udara (lompat/Fase 2 yang diangkat engine). Di darat = berjalan.
      const fly = air;
      body.position.y = fly > 0.5 ? Math.sin(t * 2.6) * 0.3 : Math.abs(Math.sin(ph)) * 0.08 * m;
      body.rotation.x = ease(body.rotation.x, fly > 0.5 ? -0.12 + (busy && (a === 0 || a === 3) ? 0.3 : 0) : busy && (a === 0 || isNuke(e)) ? -0.18 : 0.03, 6, dt);
      body.rotation.z = fly > 0.5 ? Math.sin(t * 1.3) * 0.1 : Math.sin(ph) * 0.03 * m;
      dust.rotation.y = t * (e.phase === 2 ? 1.3 : 0.4);
      dust.scale.setScalar(isNuke(e) ? 1.6 : 1);
      sop(core, 0.5 + Math.sin(t * 3) * 0.12 + (isNuke(e) ? 0.4 : w * 0.25));
      core.scale.setScalar(isNuke(e) ? 4 : 2.2);
      // sayap: terlipat rapat saat berjalan; terbentang & mengepak kuat saat terbang / cast
      const spread = Math.max(fly, busy && (a === 1 || a === 4 || isNuke(e)) ? 0.9 : 0);
      const flap = Math.sin(t * (fly > 0.5 ? 3.6 : 5.5)) * 0.6 * spread;
      wings.forEach(({ wing, outer, s, neb }) => {
        const open = spread > 0.3;
        wing.rotation.z = ease(wing.rotation.z, s * (open ? 0.2 + flap : 0.5), 10, dt);
        wing.rotation.y = ease(wing.rotation.y, s * (open ? 0.1 : 1.3), 6, dt);
        wing.rotation.x = ease(wing.rotation.x, open ? 0 : -0.3, 6, dt);
        outer.rotation.y = ease(outer.rotation.y, s * (open ? -0.05 + Math.max(0, -flap) * 0.4 : 2.6), 6, dt);
        outer.rotation.z = ease(outer.rotation.z, s * (open ? flap * 0.5 : -0.25), 8, dt);
        sop(neb, open ? 0.35 + Math.sin(t * 2 + s) * 0.1 : 0);
      });
      legs.forEach(({ hip, knee, s, front }) => {
        if (fly > 0.5) { hip.rotation.x = ease(hip.rotation.x, front ? -0.7 : 0.9, 6, dt); knee.rotation.x = ease(knee.rotation.x, front ? 1.1 : -0.6, 6, dt); return; }
        const sw = Math.sin(ph + (front ? 0 : PI) + (s > 0 ? 0 : PI));
        hip.rotation.x = ease(hip.rotation.x, sw * 0.42 * m + (busy && a === 2 && front ? -0.5 : 0), 14, dt);
        knee.rotation.x = ease(knee.rotation.x, (front ? Math.max(0, -sw) * 0.55 : -Math.max(0, sw) * 0.45) * m, 14, dt);
      });
      // leher melengkung S ke depan; semburan napas menunduk ke target; auman menengadah
      const breath = busy && (a === 0 || a === 3);
      const roar = busy && (a === 4 || isNuke(e));
      const REST = [-0.55, -0.25, 0.15, 0.35, 0.3];
      neckSegs.forEach((sg, i) => {
        const tgt = roar ? REST[i]! - 0.25 : breath ? REST[i]! + (fly > 0.5 ? 0.22 : 0.1) : REST[i]! + Math.sin(t * 1.5 + i * 0.6) * 0.04;
        sg.rotation.x = ease(sg.rotation.x, tgt, 8, dt);
        sg.rotation.y = Math.sin(t * 1.0 - i * 0.5) * 0.05;
      });
      head.rotation.x = ease(head.rotation.x, roar ? -0.45 : breath ? 0.25 : 0.0, 10, dt);
      jaw.rotation.x = ease(jaw.rotation.x, breath || roar ? 0.8 : 0.12 + w * 0.3 + Math.sin(t * 2) * 0.04, 14, dt);
      sop(mouthGlow, breath ? 0.95 : w * 0.3);
      mouthGlow.scale.setScalar(breath ? 2.4 : 1);
      tailSegs.forEach((sg, i) => {
        sg.rotation.y = Math.sin(t * 1.8 - i * 0.6) * (0.1 + (fly > 0.5 ? 0.06 : m * 0.05));
        sg.rotation.x = fly > 0.5 ? 0.1 : (i === 0 ? -0.2 : 0.06);
      });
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
  // lipatan kain vertikal agar jubah tidak kaku seperti kerucut
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - PI / 2) < 0.35) continue;
    const c = Math.cos(a), sn = Math.sin(a);
    rb.add(taper([[c * 0.6, 1.85, sn * 0.6], [c * 0.82, 1.0, sn * 0.82], [c * 1.15, 0.05, sn * 1.15]], 0.05, 0.09, 8, 6), i % 2 ? ROBE2 : ROBE);
  }
  // segel vonis emas tergantung di sabuk
  for (const s of [1, -1]) rb.add(cyl(0.008, 0.008, 0.5, 4), GOLD2, [s * 0.5, 1.6, 0.42]).add(plate([[-0.12, 0], [0.12, 0], [0.12, -0.3], [0, -0.38], [-0.12, -0.3]], 0.03, 0.01), GOLD, [s * 0.5, 1.36, 0.45], [0.1, 0, 0])
    .add(gem(0.035, 0.1, 0.6), EYE, [s * 0.5, 1.22, 0.48], Z, 1, "glow");
  rb.build(float);
  // mantel bulu & pundak emas berlapis
  const torso = grp(float, 0, 2.6, 0);
  const tp = new PB()
    .add(lathe([[0.5, -0.75], [0.62, -0.4], [0.7, -0.05], [0.66, 0.15], [0.01, 0.2]], 28), ROBE2, [0, 0, 0], Z, [1, 1, 0.75])           // dada
    .add(plate([[-0.42, 0], [0.42, 0], [0.36, -0.42], [0.12, -0.7], [0, -0.75], [-0.12, -0.7], [-0.36, -0.42]], 0.07, 0.025), GOLD, [0, 0.08, 0.5], [0.12, 0, 0]) // pelat dada emas
    .add(plate([[-0.3, 0], [0.3, 0], [0.24, -0.3], [0, -0.48], [-0.24, -0.3]], 0.03, 0.01), IVORY, [0, 0.02, 0.56], [0.12, 0, 0])
    .add(sph(0.62, 26, 18), FUR, [0, 0.1, -0.05], Z, [1.25, 0.55, 1.0]);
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
    .add(hood, ROBE, [0, 0.04, 0], Z, [1.05, 1.25, 1.12])
    .add(taper([[0, 0.3, -0.05], [0, 0.62, -0.25], [0, 0.9, -0.55], [0, 0.85, -0.85]], 0.36, 0.01, 18, 12), ROBE)   // tudung runcing menjuntai ke belakang
    .add(taper([[0.5, -0.35, 0.05], [0.62, -0.2, -0.3], [0.5, 0.1, -0.5]], 0.12, 0.05, 10, 8), ROBE2).add(taper([[-0.5, -0.35, 0.05], [-0.62, -0.2, -0.3], [-0.5, 0.1, -0.5]], 0.12, 0.05, 10, 8), ROBE2)
    .add(sph(0.42, 20, 14), VOID, [0, -0.02, 0.06], Z, [1, 1.08, 0.9], "glow")                          // kegelapan di dalam tudung
    .add(hring(0.43, 0.035, PI * 1.25, 30), GOLD, [0, 0.0, 0.38], [0, 0, -PI * 0.125 - PI / 2 + PI], [1, 1.25, 1], "glow"); // bingkai emas tudung
  // penutup mata emas (keadilan buta) dengan dua sigil mata menyala di atasnya
  hp.add(hring(0.4, 0.07, PI * 0.9, 24), GOLD2, [0, 0.0, 0.08], [PI / 2, 0, PI * 0.05], [1, 1, 0.6]);
  for (const s of [1, -1]) hp.add(box(0.15, 0.04, 0.02), EYE, [s * 0.13, 0.0, 0.43], [0, 0, s * -0.3], 1, "glow").add(sph(0.032, 8, 6), 0xffffff, [s * 0.13, 0.0, 0.445], Z, 1, "glow")
    .add(plate([[0, 0], [0.12, 0.03], [0.14, -0.2], [0.08, -0.5], [0.02, -0.2]], 0.01, 0), 0xffb347, [s * 0.13, -0.04, 0.42], [0, 0, 0], 1, "glow");   // air mata cahaya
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
  // PEDANG VONIS (tangan kanan) — pedang besar suci, bilah berpunggung (ridge) & alur rune, ditancapkan ke bawah
  const sword = grp(armR.hand, 0, -0.05, 0.02);
  const BL = 3.6;
  const swp = new PB()
    .add(cyl(0.055, 0.06, 0.55, 12), 0x2a1d16, [0, 0.15, 0]);
  for (let i = 0; i < 4; i++) swp.add(hring(0.065, 0.014, TAU, 10), GOLD, [0, -0.05 + i * 0.13, 0], [PI / 2, 0, 0]);
  swp.add(sph(0.1, 12, 10), GOLD, [0, 0.47, 0]).add(gem(0.07, 0.22, 0.6), EYE, [0, 0.58, 0], Z, 1, "glow")
    // pelindung: sayap malaikat emas + cakram matahari
    .add(plate([[0, 0], [0.25, 0.06], [0.55, 0.2], [0.75, 0.42], [0.6, 0.3], [0.62, 0.16], [0.4, 0.08], [0.45, -0.04], [0.2, -0.08]], 0.09, 0.02), GOLD, [0.04, -0.12, 0], Z)
    .add(plate([[0, 0], [-0.25, 0.06], [-0.55, 0.2], [-0.75, 0.42], [-0.6, 0.3], [-0.62, 0.16], [-0.4, 0.08], [-0.45, -0.04], [-0.2, -0.08]], 0.09, 0.02), GOLD, [-0.04, -0.12, 0], Z)
    .add(hring(0.13, 0.03, TAU, 20), GOLD2, [0, -0.15, 0.0], Z).add(sph(0.09, 12, 10), EYE, [0, -0.15, 0], Z, [1, 1, 0.7], "glow")
    // bilah: pelat lebar + punggung tengah (ridge) + tepi bercahaya
    .add(plate([[-0.17, 0], [0.17, 0], [0.19, -BL * 0.25], [0.16, -BL * 0.82], [0, -BL], [-0.16, -BL * 0.82], [-0.19, -BL * 0.25]], 0.06, 0.02), IVORY, [0, -0.25, 0], Z)
    .add(box(0.06, BL * 0.85, 0.06), 0xfffaf0, [0, -0.25 - BL * 0.43, 0], [0, PI / 4, 0])
    .add(plate([[-0.03, 0], [0.03, 0], [0.03, -BL * 0.72], [-0.03, -BL * 0.72]], 0.075, 0), HOLY, [0.09, -0.4, 0], Z, 1, "glow")
    .add(plate([[-0.03, 0], [0.03, 0], [0.03, -BL * 0.72], [-0.03, -BL * 0.72]], 0.075, 0), HOLY, [-0.09, -0.4, 0], Z, 1, "glow");
  for (let i = 0; i < 5; i++) swp.add(box(0.07, 0.07, 0.08), EYE, [0, -0.6 - i * 0.55, 0], [0, 0, PI / 4], 1, "glow");   // rune
  swp.build(sword);
  const swordGlow = at(glowSprite(HOLY, 2.4, 0.35), 0, -1.9, 0); sword.add(swordGlow);
  // TIMBANGAN KEADILAN (tangan kiri) — tiang emas, balok bergoyang, dua piring bergantung pada tiga rantai
  const scales = grp(armL.hand, 0, 0.05, 0.05);
  new PB().add(cyl(0.035, 0.045, 1.1, 10), GOLD, [0, 0.45, 0]).add(sph(0.08, 12, 10), GOLD, [0, 1.02, 0])
    .add(crystal(0.05, 0.3, 6, 0.3), GOLD, [0, 1.08, 0]).add(gem(0.07, 0.16, 0.6), EYE, [0, 1.0, 0.06], Z, 1, "glow").build(scales);
  const beam = grp(scales, 0, 0.95, 0);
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
      let rx = -0.2, rz = 0.12, re = -0.25, lx = -0.55, lz = -0.7, le = -0.9;      // istirahat: pedang turun, timbangan terangkat di depan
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
  // REVISI Lantai 75: Naga Hampa diganti Qin Shi Huang (chinaBosses.ts); voidDragon disimpan sebagai cadangan.
  void voidDragon;
  return [cerberus(), golem(), qinShiHuangHD(), judge()];
}
export type { Game };