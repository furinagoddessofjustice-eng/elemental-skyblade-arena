// REVISI Lantai 51-75 — BOSS HUMANOID HD TIONGKOK
//  55 Ming (kesatria wanita, 7 pedang terbang) · 60 Xiao (tombak) & Ming (pedang), saudara kembar · 65 Lu Bu (jenderal perang)
//  75 WORLD BOSS Qin Shi Huang (Kaisar Pertama) — 3 fase: penutup mata (Chi You) → Star Eyes → Pedang Goujian.
// Semua dirakit di atas tubuh anime HD (heroKit) yang sama dengan hero, dengan sendi bahu/pinggul/kepala yang bergerak hidup.
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, cyl, glowSprite, outline, sph, type V3 } from "./builders";
import { animeBody, animeFace, animeSkull, cloth, lathe, plate, ring as hring, taper } from "./heroKit";
import type { BossRig } from "./bosses";

const PI = Math.PI, TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const grp = (p: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
const ease = (v: number, w: number, k: number, dt: number) => v + (w - v) * (1 - Math.exp(-k * dt));
const busy = (e: Enemy) => e.wind > 0 && e.freezeT <= 0;
const strip = (w: number, len: number) => plate([[-w, 0], [w, 0], [w * 0.85, -len * 0.6], [w * 0.4, -len * 0.88], [0, -len], [-w * 0.4, -len * 0.85], [-w * 0.85, -len * 0.55]], 0.02, 0.006);
function caster() { let last = 0, t = 99; return (e: Enemy, dt: number) => { if (e.wind > last + 0.25) t = 0; else t += dt; last = e.wind; return t; }; }
function mover() {
  let lx = 0, lz = 0, m = 0, init = false;
  return (e: Enemy, dt: number) => {
    if (!init) { lx = e.x; lz = e.z; init = true; }
    const sp = dt > 0 ? Math.hypot(e.x - lx, e.z - lz) / dt : 0;
    lx = e.x; lz = e.z;
    m += ((sp > 0.6 ? Math.min(1.8, sp / 4) : 0) - m) * (1 - Math.exp(-8 * dt));
    return m;
  };
}
/** Kerangka manusia anime HD + sendi tangan kanan/kiri untuk memegang senjata. */
function human(c: Parameters<typeof animeBody>[1], shoulder = 0.17) {
  const root = new THREE.Group();
  const lift = grp(root);
  const hips = grp(lift, 0, 0.92, 0);
  const torso = grp(hips);
  const head = grp(torso, 0, 0.62, 0);
  const armL = grp(torso, shoulder, 0.42, 0), armR = grp(torso, -shoulder, 0.42, 0);
  const legL = grp(hips, 0.085, 0, 0), legR = grp(hips, -0.085, 0, 0);
  animeBody({ torso, armL, armR, legL, legR }, c);
  const handR = grp(armR, 0, -0.6, 0.02), handL = grp(armL, 0, -0.6, 0.02);
  return { root, lift, hips, torso, head, armL, armR, legL, legR, handR, handL };
}
type Rig = ReturnType<typeof human>;
/** Langkah kaki & ayunan lengan dasar (dipakai semua boss humanoid). */
function walk(r: Rig, m: number, ph: number, dt: number, stance = 0) {
  const sw = Math.sin(ph);
  r.legL.rotation.x = ease(r.legL.rotation.x, -sw * 0.7 * m - stance * 0.35, 14, dt);
  r.legR.rotation.x = ease(r.legR.rotation.x, sw * 0.7 * m + stance * 0.1, 14, dt);
  r.legL.rotation.z = ease(r.legL.rotation.z, stance * 0.22, 10, dt);
  r.legR.rotation.z = ease(r.legR.rotation.z, -stance * 0.22, 10, dt);
  r.hips.position.y = 0.92 - stance * 0.1 + Math.abs(sw) * 0.04 * m;
}
/** Jian (pedang lurus Tiongkok) di sepanjang +Z, gagang di titik asal. */
function jian(pb: PB, len: number, blade: number, guard: number, glow = false) {
  pb.add(box(0.034, 0.008, len), blade, [0, 0, 0.06 + len / 2], Z, 1, glow ? "glow" : "lit")
    .add(box(0.012, 0.012, len * 0.96), 0xffffff, [0, 0.004, 0.06 + len / 2], Z, 1, "glow")
    .aim(cone(0.024, 0.07, 4), blade, [0, 0, 0.06 + len + 0.03], [0, 0, 1], [1, 1, 0.3], glow ? "glow" : "lit")
    .add(box(0.13, 0.03, 0.03), guard, [0, 0, 0.05]).add(sph(0.02, 8, 6), 0x5ad8b0, [0, 0, 0.05], Z, 1, "glow")
    .add(cyl(0.014, 0.016, 0.16, 8), 0x2a1a14, [0, 0, -0.04], [PI / 2, 0, 0]).add(sph(0.024, 8, 6), guard, [0, 0, -0.13]);
}

// =====================================================================================
/** MING: kesatria wanita tingkat tinggi — hanfu putih-biru langit berlapis zirah perak ringan, rambut hitam panjang
 *  diikat ekor kuda tinggi dengan mahkota giok, selendang pibo melayang, jian di tangan kanan dan TUJUH PEDANG
 *  TERBANG berpendar biru yang mengikutinya seperti kipas di punggung (melesat saat menyerang). */
export function mingHD(twin = false): BossRig {
  const SKIN = 0xfbe6da, HAIR = 0x12121a, HAIR2 = 0x262838, ROBE = 0xf6f8ff, ROBE2 = twin ? 0xf4c8d8 : 0xbfdcf4, ROBE3 = twin ? 0xb84a6a : 0x3a6aa8,
    SILVER = 0xdfe8f4, SILVER2 = 0x9aa8bc, JADE = 0x6ae0b8, GLOW = twin ? 0xffa8d0 : 0x8fe0ff;
  const r = human({ skin: SKIN, top: ROBE, arm: ROBE, hand: SKIN, leg: ROBE2, boot: SILVER, female: true, w: 0.95 });
  // zirah dada perak ringan + sabuk, kerah silang hanfu, bahu
  new PB()
    .add(lathe([[0.112, 0.18], [0.132, 0.28], [0.134, 0.38], [0.11, 0.44]], 26), SILVER, Z, Z, [1, 1, 0.8])
    .add(plate([[0, 0], [0.03, 0], [0.1, -0.22], [0.07, -0.22]], 0.012, 0.003), ROBE3, [-0.05, 0.48, 0.1], [0.08, 0, 0])
    .add(plate([[0, 0], [-0.03, 0], [-0.1, -0.22], [-0.07, -0.22]], 0.012, 0.003), ROBE2, [0.05, 0.48, 0.105], [0.08, 0, 0])
    .add(lathe([[0.12, 0.06], [0.128, 0.14]], 26), ROBE3, Z, Z, [1, 1, 0.8])
    .add(sph(0.025, 10, 8), JADE, [0, 0.1, 0.105], Z, 1, "glow")
    .add(sph(0.07, 16, 12), SILVER, [0.16, 0.41, 0], [0, 0, -0.4], [1.2, 0.5, 1]).add(sph(0.07, 16, 12), SILVER, [-0.16, 0.41, 0], [0, 0, 0.4], [1.2, 0.5, 1])
    .add(plate([[-0.05, 0], [0.05, 0], [0.06, -0.1], [-0.06, -0.1]], 0.01, 0.003), SILVER2, [0.2, 0.38, 0], [0, PI / 2, -0.5])
    .add(plate([[-0.05, 0], [0.05, 0], [0.06, -0.1], [-0.06, -0.1]], 0.01, 0.003), SILVER2, [-0.2, 0.38, 0], [0, PI / 2, 0.5])
    .build(r.torso);
  // rok hanfu berlapis panjang (terbelah untuk bergerak lincah) + panel zirah pinggul
  new PB()
    .add(lathe([[0.125, 0.06], [0.15, -0.1], [0.2, -0.4], [0.26, -0.75], [0.29, -0.85]], 32, 0.35, TAU - 0.7), ROBE, Z, Z, [1, 1, 0.9])
    .add(lathe([[0.27, -0.78], [0.295, -0.86]], 32, 0.35, TAU - 0.7), ROBE3, Z, Z, [1, 1, 0.9])
    .add(lathe([[0.13, 0.04], [0.16, -0.12], [0.2, -0.32]], 26, 0.6, TAU - 1.2), ROBE2, Z, Z, [1, 1, 0.92])
    .add(plate([[-0.06, 0], [0.06, 0], [0.07, -0.2], [-0.07, -0.2]], 0.012, 0.004), SILVER, [0.13, 0.02, 0.06], [0.1, 0.5, 0])
    .add(plate([[-0.06, 0], [0.06, 0], [0.07, -0.2], [-0.07, -0.2]], 0.012, 0.004), SILVER, [-0.13, 0.02, 0.06], [0.1, -0.5, 0])
    .build(r.hips);
  // lengan baju lebar
  for (const arm of [r.armL, r.armR]) new PB().add(lathe([[0.05, 0.03], [0.07, -0.1], [0.1, -0.3], [0.115, -0.4]], 18), ROBE, Z, Z, [1, 1, 0.9]).add(lathe([[0.112, -0.38], [0.118, -0.41]], 18), ROBE3).build(arm);
  // kepala cantik: rambut hitam, poni samping, mahkota giok, ekor kuda tinggi
  const hd = animeSkull(new PB(), SKIN);
  hd.add(sph(0.165, 28, 20), HAIR, [0, 0.03, -0.03], Z, [1.03, 1.02, 1.03]);
  for (let i = 0; i < 8; i++) { const a = -0.8 + i * 0.23; hd.add(plate([[-0.026, 0], [0.026, 0], [0.018, -0.1], [-0.02, -0.08]], 0.02, 0.005), i % 2 ? HAIR2 : HAIR, [Math.sin(a) * 0.15, 0.12, Math.cos(a) * 0.145], [0.3, a, a * 0.25]); }
  for (const s of [-1, 1]) hd.add(plate([[-0.02, 0], [0.02, 0], [0.015, -0.32], [0, -0.35], [-0.015, -0.32]], 0.018, 0.005), HAIR, [s * 0.125, 0.04, 0.08], [0, s * 0.25, 0]);
  hd.add(lathe([[0.045, 0], [0.05, 0.05], [0.03, 0.09]], 16), SILVER, [0, 0.17, -0.05]).add(sph(0.022, 10, 8), JADE, [0, 0.21, -0.03], Z, 1, "glow");
  hd.add(cyl(0.006, 0.006, 0.2, 6), SILVER, [0, 0.21, -0.05], [0, 0, PI / 2]);
  for (const s of [-1, 1]) hd.add(sph(0.02, 10, 8), 0xffc0cc, [s * 0.075, -0.035, 0.125], Z, [1.4, 0.6, 0.4]);
  hd.build(r.head);
  animeFace(new PB(), { eye: twin ? 0xd05a8a : 0x3a7ad8, eye2: twin ? 0xffc0d8 : 0xa8e0ff, lash: 0x14141c, brow: HAIR, female: true, sharp: 0.45, lip: 0xd8707a }).build(r.head);
  const pony = Array.from({ length: 5 }, (_, i) => {
    const g = grp(r.head, (i - 2) * 0.022, 0.19, -0.1);
    new PB().add(strip(0.04, 0.85 + (i % 2) * 0.12), i % 2 ? HAIR2 : HAIR).build(g);
    return g;
  });
  // selendang pibo melayang di belakang bahu (dua pita panjang)
  const ribbons = [1, -1].map((s) => {
    const g = grp(r.torso, s * 0.2, 0.36, -0.08);
    new PB().add(cloth(0.07, 0.09, 1.0, 0.02, 0.06), ROBE2, Z, [0, s * 0.3, 0]).build(g);
    return { g, s };
  });
  // jian di tangan kanan
  { const pb = new PB(); jian(pb, 0.8, SILVER, SILVER2); pb.build(r.handR); }
  // TUJUH PEDANG TERBANG
  const swordRing = grp(r.root, 0, 1.25, -0.25);
  const flying = Array.from({ length: 7 }, (_, i) => {
    const g = grp(swordRing);
    const pb = new PB();
    pb.add(box(0.05, 0.012, 0.75), GLOW, [0, 0, 0.42], Z, 1, "glow").add(box(0.02, 0.016, 0.72), 0xffffff, [0, 0, 0.42], Z, 1, "glow")
      .aim(cone(0.035, 0.1, 4), GLOW, [0, 0, 0.84], [0, 0, 1], [1, 1, 0.3], "glow")
      .add(box(0.16, 0.035, 0.04), SILVER, [0, 0, 0.04]).add(cyl(0.016, 0.018, 0.14, 8), SILVER2, [0, 0, -0.05], [PI / 2, 0, 0]);
    pb.build(g);
    g.add(at(glowSprite(GLOW, 0.5, 0.45), 0, 0, 0.45));
    return { g, i };
  });
  r.root.add(at(glowSprite(GLOW, 1.8, 0.14), 0, 1.3, 0));
  outline(r.root, 150);
  const cast = caster(), move = mover();
  return {
    root: r.root, scale: 1.85,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack, airborne = !!e.mv;
      const ph = e.anim * 9;
      r.root.position.y = e.y;
      r.lift.position.y = airborne && e.mv!.h > 0 ? Math.sin(Math.min(1, e.mv!.t / e.mv!.dur) * PI) * 0.4 : 0;
      // salto saat menghindar (gerak mv dengan h > 0 tanpa skill)
      r.lift.rotation.x = airborne && !b && e.mv!.h > 0 ? -Math.min(1, e.mv!.t / e.mv!.dur) * TAU : ease(r.lift.rotation.x % TAU, 0, 12, dt);
      walk(r, m, ph, dt, b ? 0.6 : 0.15);
      r.torso.rotation.x = ease(r.torso.rotation.x, 0.08 + 0.15 * m + (b && a === 1 ? 0.3 : 0), 9, dt);
      r.torso.rotation.y = ease(r.torso.rotation.y, b && a === 1 ? Math.sin(ct * 11) * 0.6 : Math.sin(t * 0.8) * 0.1, 10, dt);
      r.head.rotation.set(ease(r.head.rotation.x, -0.05, 8, dt), Math.sin(t * 0.7) * 0.15, 0.06 + Math.sin(t * 0.9) * 0.05);
      // lengan pedang
      let rx = -0.35 - Math.sin(ph) * 0.3 * m, rz = 0.15, lx = -0.3 + Math.sin(ph) * 0.3 * m, lz = -0.2;
      if (b && a === 0) { rx = -1.6; rz = 0.1; lx = -1.2 + Math.sin(ct * 14) * 0.2; lz = -0.6; }           // tangan kiri mengarahkan pedang terbang
      else if (b && a === 1) { const u = (ct % 0.55) / 0.55; rx = u < 0.5 ? -2.4 : -2.4 + (u - 0.5) * 5; rz = 0.6 - u; lx = -0.5; lz = -1.0; }
      else if (b && (a === 2 || a === 3)) { rx = -2.9; rz = 0.2; lx = -2.9; lz = -0.2; }                    // kedua tangan ke langit
      r.armR.rotation.x = ease(r.armR.rotation.x, rx, 12, dt); r.armR.rotation.z = ease(r.armR.rotation.z, rz, 12, dt);
      r.armL.rotation.x = ease(r.armL.rotation.x, lx, 12, dt); r.armL.rotation.z = ease(r.armL.rotation.z, lz, 12, dt);
      pony.forEach((g, i) => { g.rotation.x = 0.25 + m * 0.4 + Math.sin(t * 2 + i) * 0.08; g.rotation.z = Math.sin(t * 1.4 + i * 0.6) * 0.1; });
      ribbons.forEach(({ g, s }) => { g.rotation.x = 0.4 + m * 0.5 + Math.sin(t * 2.2 + s) * 0.15; g.rotation.z = s * (0.25 + Math.sin(t * 1.7) * 0.1); });
      // pedang terbang: kipas di punggung saat diam; mengitari tubuh saat menyerang; meluncur ke depan saat Tujuh Pedang
      flying.forEach(({ g, i }) => {
        const k = i - 3;
        let x = k * 0.32, y = 0.25 + Math.abs(k) * -0.08 + Math.sin(t * 2 + i) * 0.05, z = -0.55 + Math.abs(k) * 0.08, yaw = k * 0.25, pitch = -1.25;
        if (b && a === 0) { const fire = ct - 0.25 - i * 0.17; if (fire > 0 && fire < 0.5) { z = 1 + fire * 30; x = k * 0.05; y = 0.2; yaw = 0; pitch = 0; } else { x = k * 0.4; z = 0.4; y = 0.5; pitch = 0; yaw = 0; } }
        else if (b) { const aa = t * 6 + (i / 7) * TAU; x = Math.cos(aa) * 1.1; z = Math.sin(aa) * 1.1; y = 0.1 + Math.sin(aa * 2) * 0.2; yaw = -aa; pitch = 0; }
        g.position.set(ease(g.position.x, x, 10, dt), ease(g.position.y, y, 10, dt), ease(g.position.z, z, 10, dt));
        g.rotation.set(ease(g.rotation.x, pitch, 10, dt), ease(g.rotation.y, yaw, 10, dt), 0);
      });
    },
  };
}

// =====================================================================================
/** XIAO: kembaran Ming — prajurit tombak muda berzirah hitam-merah, jubah merah tua, ikat kepala merah, rambut hitam
 *  ekor kuda, tombak naga merah berjumbai dengan mata tombak berkepala naga emas. */
export function xiaoHD(): BossRig {
  const SKIN = 0xf2d6c4, HAIR = 0x111116, ARM = 0x1c1a20, ARM2 = 0x2e2a32, RED = 0xa8231e, RED2 = 0x6e1414, GOLD = 0xe0a830, STEEL = 0xd0d8e2;
  const r = human({ skin: SKIN, top: ARM, arm: RED2, hand: ARM, leg: ARM2, boot: ARM, w: 1.08 });
  const tp = new PB()
    .add(lathe([[0.118, 0.04], [0.135, 0.2], [0.155, 0.32], [0.152, 0.42], [0.11, 0.46]], 26), ARM, Z, Z, [1, 1, 0.78]);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 12; i++) { const aa = (i / 12) * TAU + row * 0.26; tp.add(box(0.05, 0.05, 0.012), row % 2 ? ARM2 : 0x3a1616, [Math.sin(aa) * 0.148, 0.18 + row * 0.055, Math.cos(aa) * 0.116], [0.08, aa, 0]); }
  tp.add(sph(0.06, 14, 10), GOLD, [0, 0.33, 0.12], Z, [1, 1, 0.3]).add(sph(0.03, 10, 8), RED, [0, 0.33, 0.135], Z, 1, "glow")
    .add(lathe([[0.13, 0.04], [0.135, 0.1]], 26), GOLD, Z, Z, [1, 1, 0.8]);
  for (const s of [1, -1]) for (let k = 0; k < 3; k++) tp.add(plate([[-0.07, 0], [0.07, 0], [0.08, -0.06], [-0.08, -0.06]], 0.012, 0.004), k % 2 ? ARM2 : ARM, [s * (0.18 + k * 0.015), 0.45 - k * 0.045, 0], [0, s * PI / 2, s * (0.5 + k * 0.12)]);
  tp.build(r.torso);
  new PB().add(lathe([[0.13, 0.04], [0.16, -0.14], [0.21, -0.42]], 26, 0.5, TAU - 1.0), RED2, Z, Z, [1, 1, 0.9])
    .add(lathe([[0.2, -0.4], [0.215, -0.44]], 26, 0.5, TAU - 1.0), GOLD, Z, Z, [1, 1, 0.9]).build(r.hips);
  const cape = grp(r.torso, 0, 0.44, -0.12);
  new PB().add(cloth(0.3, 0.42, 1.0, -0.05, -0.1), RED, Z, [0.1, PI, 0]).build(cape);
  const hd = animeSkull(new PB(), SKIN, false, 1.02);
  hd.add(sph(0.165, 28, 20), HAIR, [0, 0.035, -0.03], Z, [1.03, 1, 1.03]);
  for (let i = 0; i < 7; i++) { const aa = -0.7 + i * 0.23; hd.add(plate([[-0.028, 0], [0.028, 0], [0.012, -0.11]], 0.02, 0.005), HAIR, [Math.sin(aa) * 0.15, 0.13, Math.cos(aa) * 0.145], [0.35, aa, aa * 0.4]); }
  hd.add(hring(0.158, 0.014, TAU, 28), RED, [0, 0.09, -0.01], [PI / 2 - 0.15, 0, 0]);
  hd.build(r.head);
  animeFace(new PB(), { eye: 0xc8322c, eye2: 0xffa080, lash: 0x14141c, brow: HAIR, sharp: 0.85, lip: 0xb27c74 }).build(r.head);
  const tails = [grp(r.head, 0, 0.12, -0.15), grp(r.head, 0.03, 0.09, -0.15), grp(r.head, -0.03, 0.09, -0.15)];
  tails.forEach((g, i) => new PB().add(strip(0.04, 0.6 + i * 0.08), i ? 0x1c1c24 : HAIR).build(g));
  const band = [grp(r.head, 0.03, 0.09, -0.16), grp(r.head, -0.03, 0.09, -0.16)];
  band.forEach((g) => new PB().add(cloth(0.035, 0.03, 0.55, 0.01, 0.02), RED).build(g));
  // tombak naga merah
  const spear = grp(r.handR, 0, 0, 0);
  {
    const pb = new PB();
    pb.add(cyl(0.022, 0.022, 2.6, 10), RED2, [0, 0, 0.55], [PI / 2, 0, 0])
      .add(cyl(0.028, 0.028, 0.06, 10), GOLD, [0, 0, 1.6], [PI / 2, 0, 0])
      .add(sph(0.06, 12, 10), GOLD, [0, 0, 1.7], Z, [1, 0.9, 1.4])
      .aim(cone(0.035, 0.12, 5), GOLD, [0, 0.05, 1.68], [0, 1, 0.4])
      .add(plate([[0, 0], [0.06, 0.12], [0.03, 0.42], [0, 0.52], [-0.03, 0.42], [-0.06, 0.12]], 0.018, 0.005), STEEL, [0, 0, 1.75], [PI / 2, 0, 0])
      .aim(cone(0.04, 0.18, 6), GOLD, [0, 0, -0.78], [0, 0, -1]);
    for (let i = 0; i < 10; i++) { const aa = (i / 10) * TAU; pb.aim(cone(0.024, 0.24, 4), RED, [Math.cos(aa) * 0.02, Math.sin(aa) * 0.02, 1.62], [Math.cos(aa) * 0.5, Math.sin(aa) * 0.5 - 0.7, -0.5]); }
    pb.build(spear);
  }
  outline(r.root, 150);
  const cast = caster(), move = mover();
  return {
    root: r.root, scale: 1.9,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack, ph = e.anim * 8.5;
      r.root.position.y = e.y;
      walk(r, m, ph, dt, b ? 0.8 : 0.3);
      const spin = b && a === 1;
      r.lift.rotation.y = spin ? r.lift.rotation.y + dt * 16 : ease(((r.lift.rotation.y + PI) % TAU) - PI, 0, 10, dt);
      r.torso.rotation.x = ease(r.torso.rotation.x, 0.1 + 0.2 * m + (b && a === 0 ? 0.35 : 0), 9, dt);
      r.head.rotation.set(-0.05, Math.sin(t * 0.6) * 0.12, 0);
      let rx = -0.5, rz = 0.2, sy = 0, lx = -0.9, lz = -0.3;
      if (b && a === 0) { rx = -1.5; sy = 0; lx = -1.4; lz = -0.5; }
      else if (spin) { rx = -1.6; rz = 1.2; lx = -1.6; lz = -1.2; }
      else if (b && a === 2) { rx = ct < 0.9 ? -3.0 : -0.6; lx = ct < 0.9 ? -3.0 : -0.8; rz = 0.1; lz = -0.1; }
      r.armR.rotation.x = ease(r.armR.rotation.x, rx - Math.sin(ph) * 0.15 * m, 12, dt); r.armR.rotation.z = ease(r.armR.rotation.z, rz, 12, dt);
      r.armL.rotation.x = ease(r.armL.rotation.x, lx, 12, dt); r.armL.rotation.z = ease(r.armL.rotation.z, lz, 12, dt);
      spear.rotation.y = ease(spear.rotation.y, sy, 10, dt);
      cape.rotation.x = 0.15 + m * 0.5 + Math.sin(t * 2.5) * 0.06;
      tails.forEach((g, i) => { g.rotation.x = 0.3 + m * 0.45 + Math.sin(t * 2.4 + i) * 0.08; });
      band.forEach((g, i) => { g.rotation.x = 0.5 + m * 0.6 + Math.sin(t * 3 + i) * 0.12; g.rotation.z = (i ? -1 : 1) * 0.2; });
    },
  };
}

// =====================================================================================
/** LU BU: dewa perang — tubuh kekar menjulang, zirah lamelar merah-hitam berlis emas, sabuk kepala singa emas,
 *  bahu bermotif kepala harimau, mahkota helm emas dengan DUA BULU PEGAR panjang melengkung ke belakang,
 *  jubah merah menyala, halberd Fangtian Huaji (mata tombak + dua bilah bulan sabit). */
export function luBuHD(): BossRig {
  const SKIN = 0xd8a882, HAIR = 0x14100e, ARM = 0x241a1c, ARM2 = 0x3a2224, RED = 0xb8221c, RED2 = 0x7a1210, GOLD = 0xe6b040, GOLD2 = 0xffd870, STEEL = 0xc8d0da;
  const r = human({ skin: SKIN, top: ARM, arm: RED2, hand: ARM, leg: ARM2, boot: ARM, w: 1.32 }, 0.2);
  const tp = new PB().add(lathe([[0.13, 0.02], [0.15, 0.18], [0.19, 0.32], [0.195, 0.42], [0.13, 0.47]], 28), ARM, Z, Z, [1, 1, 0.78]);
  for (let row = 0; row < 5; row++) for (let i = 0; i < 14; i++) { const aa = (i / 14) * TAU + row * 0.22; tp.add(box(0.055, 0.05, 0.014), row % 2 ? RED2 : ARM2, [Math.sin(aa) * 0.18, 0.14 + row * 0.055, Math.cos(aa) * 0.142], [0.08, aa, 0]); }
  for (const s of [1, -1]) tp.add(sph(0.08, 16, 12), GOLD, [s * 0.08, 0.34, 0.14], Z, [1, 1, 0.3]).add(sph(0.05, 12, 10), GOLD2, [s * 0.08, 0.34, 0.155], Z, [1, 1, 0.25]);
  // sabuk singa emas
  tp.add(lathe([[0.16, 0.0], [0.165, 0.08]], 28), GOLD, Z, Z, [1, 1, 0.82]).add(sph(0.08, 14, 12), GOLD, [0, 0.04, 0.14], Z, [1.2, 1, 0.6])
    .add(box(0.08, 0.02, 0.02), 0x1a0a08, [0, 0.015, 0.19]);
  for (const s of [1, -1]) tp.add(sph(0.015, 6, 5), RED, [s * 0.03, 0.06, 0.19], Z, 1, "glow");
  // pauldron kepala harimau
  for (const s of [1, -1]) {
    tp.add(sph(0.11, 16, 12), GOLD, [s * 0.24, 0.42, 0], Z, [1.1, 0.75, 1.1]).add(sph(0.06, 12, 10), ARM, [s * 0.3, 0.4, 0.05], Z, [0.8, 0.8, 0.8]);
    for (let k = 0; k < 4; k++) tp.add(plate([[-0.09, 0], [0.09, 0], [0.1, -0.07], [-0.1, -0.07]], 0.014, 0.004), k % 2 ? RED2 : ARM, [s * (0.25 + k * 0.012), 0.36 - k * 0.05, 0], [0, s * PI / 2, s * (0.45 + k * 0.1)]);
  }
  tp.build(r.torso);
  new PB().add(lathe([[0.15, 0.03], [0.19, -0.16], [0.26, -0.48]], 28, 0.45, TAU - 0.9), RED2, Z, Z, [1, 1, 0.9]);
  { const hp = new PB(); for (let i = 0; i < 10; i++) { const aa = (i / 10) * TAU; hp.add(plate([[-0.06, 0], [0.06, 0], [0.07, -0.34], [-0.07, -0.34]], 0.014, 0.004), i % 2 ? ARM : RED2, [Math.sin(aa) * 0.19, 0.0, Math.cos(aa) * 0.16], [Math.cos(aa) * 0.2, aa, 0]); } hp.build(r.hips); }
  const cape = grp(r.torso, 0, 0.45, -0.15);
  new PB().add(cloth(0.42, 0.62, 1.2, -0.06, -0.14), RED, Z, [0.1, PI, 0]).add(cloth(0.42, 0.62, 0.05, -0.06, -0.14), GOLD, [0, -1.17, 0.02], [0.1, PI, 0]).build(cape);
  // kepala: wajah tegas, helm-mahkota emas, dua bulu pegar
  const hd = animeSkull(new PB(), SKIN, false, 1.08);
  hd.add(sph(0.16, 24, 18), HAIR, [0, 0.03, -0.04], Z, [1.03, 1, 1.03]);
  hd.add(lathe([[0.16, 0.06], [0.165, 0.12], [0.13, 0.2], [0.06, 0.24]], 24), GOLD, [0, 0.0, -0.01])
    .add(plate([[-0.05, 0], [0.05, 0], [0.025, 0.12], [-0.025, 0.12]], 0.014, 0.004), GOLD2, [0, 0.16, 0.13], [-0.3, 0, 0])
    .add(sph(0.025, 10, 8), RED, [0, 0.2, 0.14], Z, 1, "glow");
  for (const s of [-1, 1]) hd.add(plate([[0, 0], [0.07, 0.03], [0.06, -0.15], [0, -0.12]], 0.012, 0.004), GOLD, [s * 0.13, 0.06, 0.04], [0, s * 0.9, 0]);
  hd.build(r.head);
  animeFace(new PB(), { eye: 0x2a1a14, eye2: 0xd04a2a, lash: 0x0c0a0a, brow: HAIR, sharp: 1, lip: 0xa06a5a }).build(r.head);
  const feathers = [1, -1].map((s) => {
    const g = grp(r.head, s * 0.06, 0.22, 0.02);
    const pts: V3[] = [[0, 0, 0], [s * 0.15, 0.55, -0.15], [s * 0.35, 0.9, -0.6], [s * 0.45, 0.85, -1.2], [s * 0.4, 0.5, -1.6]];
    const pb = new PB().add(taper(pts, 0.025, 0.006, 30, 6), 0x5a3a22);
    for (let k = 1; k < 14; k++) { const u = k / 14, i0 = Math.floor(u * 4), f = u * 4 - i0, a0 = pts[i0]!, a1 = pts[Math.min(4, i0 + 1)]!; pb.add(sph(0.035, 6, 5), k % 2 ? 0xe8d8b0 : 0x3a2a1a, [a0[0] + (a1[0] - a0[0]) * f, a0[1] + (a1[1] - a0[1]) * f, a0[2] + (a1[2] - a0[2]) * f], Z, [1, 0.4, 2]); }
    pb.build(g);
    return g;
  });
  // Fangtian Huaji
  const halberd = grp(r.handR);
  {
    const pb = new PB();
    pb.add(cyl(0.028, 0.028, 3.0, 10), 0x3a1a10, [0, 0, 0.6], [PI / 2, 0, 0])
      .add(cyl(0.04, 0.04, 0.1, 10), GOLD, [0, 0, 2.1], [PI / 2, 0, 0])
      .add(plate([[0, 0], [0.05, 0.1], [0.03, 0.5], [0, 0.6], [-0.03, 0.5], [-0.05, 0.1]], 0.02, 0.005), STEEL, [0, 0, 2.15], [PI / 2, 0, 0]);
    for (const s of [1, -1]) pb.add(plate([[0, 0], [s * 0.1, 0.02], [s * 0.3, 0.12], [s * 0.36, 0.3], [s * 0.3, 0.42], [s * 0.18, 0.2], [0, 0.18]], 0.018, 0.005), STEEL, [0, 0, 2.05], [PI / 2, 0, 0]);
    for (let i = 0; i < 8; i++) { const aa = (i / 8) * TAU; pb.aim(cone(0.024, 0.26, 4), RED, [Math.cos(aa) * 0.03, Math.sin(aa) * 0.03, 2.0], [Math.cos(aa) * 0.4, Math.sin(aa) * 0.4 - 0.7, -0.5]); }
    pb.aim(cone(0.045, 0.2, 6), GOLD, [0, 0, -0.9], [0, 0, -1]);
    pb.build(halberd);
  }
  const aura = at(glowSprite(0xff3018, 3.4, 0), 0, 1.0, 0); r.root.add(aura);
  outline(r.root, 150);
  const cast = caster(), move = mover();
  return {
    root: r.root, scale: 2.2,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack, ph = e.anim * 6.5;
      const rage = e.hp < e.maxHp * 0.5;
      r.root.position.y = e.y;
      walk(r, m, ph, dt, b ? 0.9 : 0.35);
      r.torso.rotation.x = ease(r.torso.rotation.x, 0.05 + 0.18 * m + (b && a === 3 ? -0.2 : 0), 9, dt);
      r.torso.rotation.y = ease(r.torso.rotation.y, b && a === 0 ? (ct < 0.75 ? -0.9 : ct < 0.95 ? 0.9 : ct < 1.55 ? -0.9 : 0.3) : 0, 10, dt);
      r.head.rotation.set(-0.05, Math.sin(t * 0.5) * 0.1, 0);
      let rx = -0.45 - Math.sin(ph) * 0.15 * m, rz = 0.15, lx = -0.85, lz = -0.35;
      if (b && a === 0) { rx = -1.3; rz = 0.9; lx = -1.3; lz = -0.6; }
      else if (b && a === 1) { rx = -1.45; rz = 0.1; lx = -1.2; lz = -0.4; }
      else if (b && (a === 2 || a === 3)) { const u = a === 2 ? (ct % 0.45) / 0.45 : Math.min(1, ct / 0.85); rx = -3.0 + u * 2.6; lx = -3.0 + u * 2.4; rz = 0.1; lz = -0.1; }
      r.armR.rotation.x = ease(r.armR.rotation.x, rx, 12, dt); r.armR.rotation.z = ease(r.armR.rotation.z, rz, 12, dt);
      r.armL.rotation.x = ease(r.armL.rotation.x, lx, 12, dt); r.armL.rotation.z = ease(r.armL.rotation.z, lz, 12, dt);
      halberd.rotation.x = ease(halberd.rotation.x, b && a === 1 ? 0.25 : 0, 10, dt);
      cape.rotation.x = 0.12 + m * 0.5 + Math.sin(t * 2) * 0.05;
      feathers.forEach((g, i) => { g.rotation.x = Math.sin(t * 2.2 + i) * 0.06 - m * 0.1; g.rotation.z = Math.sin(t * 1.6 + i * 2) * 0.05; });
      (aura.material as THREE.SpriteMaterial).opacity = rage || (b && a === 2) ? 0.35 + Math.sin(t * 8) * 0.1 : 0;
    },
  };
}

// =====================================================================================
/** QIN SHI HUANG (World Boss Lantai 75) — sesuai referensi: rambut hitam panjang tersisir ke belakang dengan helai
 *  menjuntai, PENUTUP MATA kain putih dengan ekor panjang berkibar, pakaian kekaisaran merah-emas-hitam (kerah tinggi
 *  emas, sabuk emas berlapis, jubah merah panjang berpinggiran emas, lengan hitam), pelindung jari emas.
 *  Fase 1: mata tertutup, tenang & membaca gerakan. Fase 2: penutup mata dilepas — STAR EYES emas menyala, aura emas.
 *  Fase 3: pelindung jari menjadi PEDANG GOUJIAN beraura merah menyala. */
export function qinShiHuangHD(): BossRig {
  const SKIN = 0xf4dcc8, HAIR = 0x0e0c12, HAIR2 = 0x22202c, RED = 0xb01e1e, RED2 = 0x7a1010, GOLD = 0xe8b440, GOLD2 = 0xffe08a, BLACK = 0x15131a, WHITE = 0xf8f8f4;
  const r = human({ skin: SKIN, top: BLACK, arm: BLACK, hand: GOLD, leg: BLACK, boot: BLACK, w: 1.1 }, 0.18);
  // torso: jubah hitam dengan dada merah, kerah tinggi emas, panel emas bersilang, sabuk emas lebar
  new PB()
    .add(lathe([[0.12, 0.02], [0.135, 0.2], [0.152, 0.32], [0.152, 0.42], [0.11, 0.47]], 28), RED, Z, Z, [1, 1, 0.78])
    .add(plate([[0, 0], [0.04, 0], [0.12, -0.3], [0.08, -0.3]], 0.014, 0.004), GOLD, [-0.06, 0.48, 0.108], [0.06, 0, 0])
    .add(plate([[0, 0], [-0.04, 0], [-0.12, -0.3], [-0.08, -0.3]], 0.014, 0.004), GOLD, [0.06, 0.48, 0.112], [0.06, 0, 0])
    .add(lathe([[0.065, 0.46], [0.09, 0.5], [0.085, 0.58], [0.07, 0.6]], 24, 0.5, TAU - 1.0), GOLD, Z, Z, [1, 1, 0.9])
    .add(lathe([[0.13, 0.04], [0.14, 0.16]], 28), GOLD, Z, Z, [1, 1, 0.8])
    .add(lathe([[0.142, 0.08], [0.144, 0.12]], 28), BLACK, Z, Z, [1, 1, 0.8])
    .add(sph(0.05, 14, 10), GOLD2, [0, 0.1, 0.12], Z, [1.2, 1, 0.4]).add(sph(0.022, 10, 8), RED, [0, 0.1, 0.14], Z, 1, "glow")
    // bahu emas lebar berlapis (gaya jubah kekaisaran di referensi)
    .add(sph(0.09, 18, 14), GOLD, [0.17, 0.42, 0], [0, 0, -0.45], [1.3, 0.5, 1.05]).add(sph(0.09, 18, 14), GOLD, [-0.17, 0.42, 0], [0, 0, 0.45], [1.3, 0.5, 1.05])
    .add(plate([[-0.08, 0], [0.08, 0], [0.1, -0.12], [-0.1, -0.12]], 0.012, 0.004), RED, [0.22, 0.38, 0], [0, PI / 2, -0.55])
    .add(plate([[-0.08, 0], [0.08, 0], [0.1, -0.12], [-0.1, -0.12]], 0.012, 0.004), RED, [-0.22, 0.38, 0], [0, PI / 2, 0.55])
    .build(r.torso);
  // rok jubah panjang merah berlis emas + panel depan hitam bermotif emas
  new PB()
    .add(lathe([[0.135, 0.04], [0.16, -0.14], [0.22, -0.45], [0.28, -0.78], [0.31, -0.88]], 34, 0.42, TAU - 0.84), RED, Z, Z, [1, 1, 0.9])
    .add(lathe([[0.29, -0.82], [0.315, -0.89]], 34, 0.42, TAU - 0.84), GOLD, Z, Z, [1, 1, 0.9])
    .add(plate([[-0.07, 0], [0.07, 0], [0.09, -0.8], [-0.09, -0.8]], 0.012, 0.004), BLACK, [0, 0.02, 0.14], [0.12, 0, 0])
    .add(plate([[-0.02, 0], [0.02, 0], [0.025, -0.76], [-0.025, -0.76]], 0.013, 0.004), GOLD, [0, 0.0, 0.15], [0.12, 0, 0])
    .build(r.hips);
  // lengan: lengan baju hitam lebar berlis emas, pelindung jari emas runcing
  for (const arm of [r.armL, r.armR]) new PB().add(lathe([[0.055, 0.03], [0.075, -0.1], [0.1, -0.32], [0.11, -0.42]], 18), BLACK, Z, Z, [1, 1, 0.9]).add(lathe([[0.108, -0.4], [0.114, -0.43]], 18), GOLD).build(arm);
  for (const h of [r.handL, r.handR]) { const pb = new PB(); for (let f = 0; f < 4; f++) pb.aim(cone(0.012, 0.09, 6), GOLD2, [(f - 1.5) * 0.018, -0.03, 0.02], [0, -1, 0.15]); pb.build(h); }
  // jubah luar merah panjang dari bahu (cape)
  const cape = grp(r.torso, 0, 0.46, -0.11);
  new PB().add(cloth(0.36, 0.6, 1.3, -0.05, -0.12), RED, Z, [0.08, PI, 0]).add(cloth(0.36, 0.6, 0.06, -0.05, -0.12), GOLD, [0, -1.27, 0.01], [0.08, PI, 0])
    .add(cloth(0.3, 0.54, 1.25, -0.04, -0.1), RED2, [0, -0.02, 0.012], [0.08, PI, 0]).build(cape);
  // kepala: wajah tampan tegas, rambut hitam panjang tersisir ke belakang + helai depan, hiasan rambut emas
  const hd = animeSkull(new PB(), SKIN, false, 1.02);
  hd.add(sph(0.165, 28, 20), HAIR, [0, 0.04, -0.035], Z, [1.03, 1.0, 1.05]);
  for (let i = 0; i < 6; i++) { const aa = -0.55 + i * 0.22; hd.add(plate([[-0.03, 0], [0.03, 0], [0.01, -0.14]], 0.02, 0.005), i % 2 ? HAIR2 : HAIR, [Math.sin(aa) * 0.14, 0.14, Math.cos(aa) * 0.14], [0.55, aa, aa * 0.6]); }
  for (const s of [-1, 1]) hd.add(plate([[-0.018, 0], [0.018, 0], [0.012, -0.3], [0, -0.33], [-0.012, -0.3]], 0.016, 0.005), HAIR, [s * 0.1, 0.1, 0.12], [0.05, s * 0.15, s * 0.12]);
  hd.add(lathe([[0.03, 0], [0.045, 0.04], [0.025, 0.08]], 16), GOLD, [0, 0.16, -0.1], [-0.5, 0, 0]).add(cyl(0.006, 0.006, 0.18, 6), GOLD2, [0, 0.2, -0.1], [0, 0, PI / 2]);
  hd.build(r.head);
  // dua set mata: mata tertutup (fase 1, di balik kain) & STAR EYES emas (fase 2-3)
  const eyesOpen = grp(r.head);
  animeFace(new PB(), { eye: 0xf0c040, eye2: 0xfff2b0, lash: 0x0c0a10, brow: HAIR, sharp: 0.9, lip: 0xb27c74, pupil: 0x6a3a08 }).build(eyesOpen);
  { const sp = new PB(); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) sp.add(box(0.03, 0.005, 0.004), 0xfff8d0, [s * 0.056, -0.006, 0.152], [0, s * 0.36, (k / 4) * PI], 1, "glow"); sp.build(eyesOpen); }
  const starGlow = [-1, 1].map((s) => { const g = at(glowSprite(0xffd860, 0.16, 0.8), s * 0.056, -0.006, 0.16); r.head.add(g); return g; });
  // penutup mata kain putih + dua ekor kain panjang berkibar
  const blind = grp(r.head);
  new PB().add(hring(0.162, 0.03, TAU, 32), WHITE, [0, -0.005, 0], [PI / 2, 0, 0], [1, 1, 0.9]).add(sph(0.03, 10, 8), WHITE, [0, 0, -0.16]).build(blind);
  const tails = [1, -1].map((s) => { const g = grp(blind, s * 0.03, 0, -0.17); new PB().add(cloth(0.05, 0.04, 0.9, 0.01, 0.03), WHITE).build(g); return { g, s }; });
  // rambut panjang belakang (melambai)
  const hair = Array.from({ length: 7 }, (_, i) => { const g = grp(r.head, (i - 3) * 0.035, 0.05, -0.13); new PB().add(strip(0.045, 0.85 + (i % 3) * 0.12), i % 2 ? HAIR2 : HAIR).build(g); return g; });
  // pedang Goujian (fase 3) — bilah perunggu-emas berukir belah ketupat, aura merah menyala
  const sword = grp(r.handR, 0, 0, 0);
  {
    const pb = new PB();
    pb.add(box(0.05, 0.012, 1.2), 0xc89a48, [0, 0, 0.7]).add(box(0.02, 0.016, 1.16), 0xff4a2a, [0, 0, 0.7], Z, 1, "glow")
      .aim(cone(0.035, 0.12, 4), 0xc89a48, [0, 0, 1.34], [0, 0, 1], [1, 1, 0.3]);
    for (let k = 0; k < 9; k++) pb.add(box(0.03, 0.014, 0.03), 0x3a2a10, [0, 0.002, 0.2 + k * 0.12], [0, PI / 4, 0]);
    pb.add(box(0.16, 0.04, 0.05), GOLD, [0, 0, 0.08]).add(sph(0.025, 10, 8), 0x40c0ff, [0, 0, 0.08], Z, 1, "glow")
      .add(cyl(0.016, 0.018, 0.17, 8), 0x2a1a10, [0, 0, -0.03], [PI / 2, 0, 0]);
    for (let k = 0; k < 4; k++) pb.add(hring(0.019, 0.004, TAU, 12), GOLD, [0, 0, -0.08 + k * 0.035]);
    pb.build(sword);
    sword.add(at(glowSprite(0xff2a10, 1.6, 0.6), 0, 0, 0.7));
  }
  // perisai emas Heavenly Hand / Goujian Parry (terlihat saat kuda-kuda bertahan)
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1.15, 28, 18), new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  shield.position.y = 1.0; r.root.add(shield);
  const auraGold = at(glowSprite(0xffd060, 3.0, 0), 0, 1.0, 0); r.root.add(auraGold);
  const auraRed = at(glowSprite(0xff2a10, 3.4, 0), 0, 1.0, 0); r.root.add(auraRed);
  outline(r.root, 150);
  const cast = caster(), move = mover();
  return {
    root: r.root, scale: 1.55 * 1.2,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack, ph = e.anim * 8, phase = e.phase;
      const parry = b && (a === 0 || a === 7);
      r.root.position.y = e.y;
      // fase visual
      blind.visible = phase === 1;
      eyesOpen.visible = phase >= 2;
      sword.visible = phase === 3;
      starGlow.forEach((g) => { g.visible = phase >= 2; g.scale.setScalar(0.14 + Math.sin(t * 9) * 0.03); });
      (auraGold.material as THREE.SpriteMaterial).opacity = phase === 2 ? 0.28 + Math.sin(t * 5) * 0.08 : 0;
      (auraRed.material as THREE.SpriteMaterial).opacity = phase === 3 ? 0.35 + Math.sin(t * 7) * 0.1 : 0;
      const sm = shield.material as THREE.MeshBasicMaterial;
      sm.color.setHex(a === 7 ? 0xff3a20 : 0xffd060);
      sm.opacity = ease(sm.opacity, parry ? 0.22 + Math.sin(t * 10) * 0.05 : 0, 12, dt);
      shield.scale.setScalar(1 + Math.sin(t * 4) * 0.03);
      // tubuh
      const spin = b && a === 3 && ct < 0.7;
      r.lift.rotation.y = spin ? r.lift.rotation.y + dt * 18 : ease(((r.lift.rotation.y + PI) % TAU) - PI, 0, 12, dt);
      walk(r, m, ph, dt, parry ? 1 : b ? 0.6 : 0.2);
      if (b && a === 3) { r.legR.rotation.x = ease(r.legR.rotation.x, ct < 0.75 ? -1.6 : -0.2, 16, dt); r.legR.rotation.z = ease(r.legR.rotation.z, -0.6, 12, dt); }
      r.torso.rotation.x = ease(r.torso.rotation.x, (b && a === 4 ? 0.45 : b && a === 5 ? (ct < 0.55 ? -0.3 : 0.4) : b && a === 6 ? 0.2 : 0.04) + 0.12 * m, 9, dt);
      r.torso.rotation.y = ease(r.torso.rotation.y, b && a === 6 ? (ct < 3 ? -0.8 : 0.9) : b && a === 2 ? Math.sin(ct * 15) * 0.4 : 0, 10, dt);
      r.head.rotation.set(ease(r.head.rotation.x, phase === 1 ? 0.06 : -0.04, 8, dt), phase === 1 ? Math.sin(t * 0.5) * 0.25 : Math.sin(t * 0.8) * 0.1, 0);
      let rx = -0.25 - Math.sin(ph) * 0.25 * m, rz = 0.12, lx = -0.25 + Math.sin(ph) * 0.25 * m, lz = -0.12;
      if (parry) { rx = -1.5; rz = 0.25; lx = -0.6; lz = -0.9; }                                   // telapak kanan ke depan, kiri di belakang
      else if (b && a === 1) { rx = -1.55; rz = 0.05; lx = -0.4; lz = -0.3; }
      else if (b && a === 2) { const k = Math.floor(ct / 0.42) % 2, u = (ct % 0.42) / 0.42; rx = k ? -0.6 : -2.2 + u * 2; lx = k ? -2.2 + u * 2 : -0.6; rz = 0.5; lz = -0.5; }
      else if (b && a === 4) { rx = -1.6; rz = 0; lx = -0.2; lz = -0.6; }
      else if (b && a === 5) { rx = ct < 0.55 ? -3.0 : -0.4; lx = ct < 0.55 ? -3.0 : -0.4; rz = 0.15; lz = -0.15; }
      else if (b && a === 6) { const rel = ct > 3; rx = rel ? -1.2 : -0.5; rz = rel ? -0.6 : 1.0; lx = rel ? -1.1 : -0.5; lz = rel ? 0.4 : 0.9; }
      else if (b && a === 8) { rx = -2.9; lx = -2.9; rz = 0.05; lz = -0.05; }
      r.armR.rotation.x = ease(r.armR.rotation.x, rx, 13, dt); r.armR.rotation.z = ease(r.armR.rotation.z, rz, 13, dt);
      r.armL.rotation.x = ease(r.armL.rotation.x, lx, 13, dt); r.armL.rotation.z = ease(r.armL.rotation.z, lz, 13, dt);
      cape.rotation.x = 0.1 + m * 0.55 + Math.sin(t * 1.8) * 0.05 + (spin ? 0.6 : 0);
      tails.forEach(({ g, s }) => { g.rotation.x = 0.5 + m * 0.6 + Math.sin(t * 2.6 + s) * 0.2; g.rotation.z = s * (0.25 + Math.sin(t * 1.9 + s) * 0.12); });
      hair.forEach((g, i) => { g.rotation.x = 0.2 + m * 0.4 + Math.sin(t * 1.8 + i * 0.7) * 0.06; g.rotation.z = Math.sin(t * 1.2 + i) * 0.05; });
    },
  };
}