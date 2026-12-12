// REVISI v4 Lantai 51-75 — BOSS HUMANOID HD TIONGKOK (ukuran humanoid tinggi, tubuh anime HD yang sama dengan hero)
//  55 Ming (kesatria wanita, 7 pedang terbang) · 60 Sun Tzu (ahli strategi) · 65 Lu Bu (jenderal perang) · 70 Guan Yu (berkuda)
//  75 WORLD BOSS Qin Shi Huang (Kaisar Pertama) — 3 fase: penutup mata (Chi You) → Star Eyes → Pedang Goujian.
// Semua dirakit di atas tubuh anime HD (heroKit) yang sama dengan hero, dengan sendi bahu/pinggul/kepala yang bergerak hidup.
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, cyl, glowSprite, outline, sheet, sph, type V3 } from "./builders";
import { animeBody, animeFace, animeSkull, cloth, lathe, plate, ring as hring, taper } from "./heroKit";
import type { BossRig } from "./bosses";
import { QIN } from "../rules";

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
/** Jian (pedang lurus Tiongkok) HD di sepanjang +Z, gagang di titik asal: bilah bermata dua dengan punggung bercahaya,
 *  pelindung tangan bersayap (gaya awan) bermata giok, gagang terlilit, pommel cincin dan rumbai merah. */
function jian(pb: PB, len: number, blade: number, guard: number, glow = false) {
  const L = len, b0 = 0.06;
  pb.add(plate([[-0.026, 0], [0.026, 0], [0.024, L * 0.9], [0, L + 0.06], [-0.024, L * 0.9]], 0.01, 0.004), blade, [0, 0, b0], [PI / 2, 0, 0], 1, glow ? "glow" : "lit")
    .add(box(0.008, 0.016, L * 0.92), 0xffffff, [0, 0, b0 + L * 0.46], Z, 1, "glow")
    .add(plate([[-0.085, 0], [-0.03, -0.022], [0, -0.03], [0.03, -0.022], [0.085, 0], [0.07, 0.03], [0.025, 0.02], [0, 0.04], [-0.025, 0.02], [-0.07, 0.03]], 0.03, 0.006), guard, [0, 0, 0.05], [PI / 2, 0, 0])
    .add(sph(0.016, 10, 8), 0x5ad8b0, [0, 0.016, 0.05], Z, 1, "glow").add(sph(0.016, 10, 8), 0x5ad8b0, [0, -0.016, 0.05], Z, 1, "glow")
    .add(cyl(0.014, 0.016, 0.16, 10), 0x2a1a14, [0, 0, -0.04], [PI / 2, 0, 0]);
  for (let k = 0; k < 4; k++) pb.add(hring(0.017, 0.003, TAU, 12), guard, [0, 0, -0.1 + k * 0.04]);
  pb.add(hring(0.024, 0.006, TAU, 14), guard, [0, 0, -0.14], [0, PI / 2, 0])
    .aim(cone(0.02, 0.14, 6), 0xc81e1e, [0, -0.06, -0.16], [0, -1, -0.3]);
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
  { const pb = new PB(); jian(pb, 0.82, SILVER, SILVER2); pb.build(r.handR); }
  // TUJUH PEDANG TERBANG
  const swordRing = grp(r.root, 0, 1.25, -0.25);
  const flying = Array.from({ length: 7 }, (_, i) => {
    const g = grp(swordRing);
    const pb = new PB();
    jian(pb, 0.78, GLOW, SILVER, true);       // REVISI v4: pedang terbang = jian HD bercahaya (bukan batang polos)
    pb.build(g);
    g.add(at(glowSprite(GLOW, 0.5, 0.45), 0, 0, 0.45));
    return { g, i };
  });
  r.root.add(at(glowSprite(GLOW, 1.8, 0.14), 0, 1.3, 0));
  outline(r.root, 150);
  const cast = caster(), move = mover();
  return {
    root: r.root, scale: 1.5,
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
/** LU BU (Lantai 65) — REVISI v4 gaya Record of Ragnarok: dewa perang jangkung berotot, rambut hitam panjang liar
 *  sampai pinggang, DUA BULU PEGAR sangat panjang di mahkota emas, mata merah menyala, zirah dada hitam-merah
 *  berwajah harimau emas, pauldron bertanduk, lengan berotot terbuka dengan gelang emas & pelindung lengan,
 *  jubah merah robek tiga helai, dan halberd SKY EATER (Fangtian Huaji) bermata bulan sabit besar. */
export function luBuHD(): BossRig {
  const SKIN = 0xd9a47e, HAIR = 0x0e0b0c, HAIR2 = 0x221a1c, ARM = 0x1a1416, ARM2 = 0x34252a, RED = 0xc0221c, RED2 = 0x7a1010,
    GOLD = 0xe6b040, GOLD2 = 0xffd870, STEEL = 0xd2dae4, STEEL2 = 0x8a96a6;
  const r = human({ skin: SKIN, top: ARM, arm: SKIN, hand: ARM, leg: ARM2, boot: ARM, w: 1.42 }, 0.215);
  // zirah dada: lathe hitam + deret lamelar merah pernis + wajah harimau emas
  const tp = new PB().add(lathe([[0.14, 0.02], [0.16, 0.18], [0.2, 0.32], [0.205, 0.42], [0.14, 0.48]], 28), ARM, Z, Z, [1, 1, 0.78]);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 14; i++) { const aa = (i / 14) * TAU + row * 0.22; if (Math.abs(Math.sin(aa)) < 0.35 && Math.cos(aa) > 0 && row > 1) continue; tp.add(box(0.058, 0.052, 0.014), row % 2 ? RED2 : ARM2, [Math.sin(aa) * 0.188, 0.08 + row * 0.055, Math.cos(aa) * 0.148], [0.08, aa, 0]); }
  tp.add(sph(0.085, 16, 12), GOLD, [0, 0.33, 0.15], Z, [1.3, 1.05, 0.4]).add(sph(0.05, 12, 10), GOLD2, [0, 0.31, 0.172], Z, [1.1, 0.8, 0.3]);
  for (const s of [1, -1]) {
    tp.add(sph(0.014, 8, 6), RED, [s * 0.035, 0.35, 0.18], Z, 1, "glow").aim(cone(0.012, 0.05, 5), 0xfff4e0, [s * 0.02, 0.285, 0.18], [0, -1, 0.2])
      .aim(cone(0.03, 0.06, 5), GOLD, [s * 0.07, 0.4, 0.16], [s * 0.4, 1, 0.2]);
  }
  tp.add(lathe([[0.17, 0.0], [0.175, 0.07]], 28), GOLD, Z, Z, [1, 1, 0.82]).add(sph(0.05, 12, 10), GOLD2, [0, 0.035, 0.145], Z, [1.2, 1, 0.5]);
  // pauldron berlapis bertanduk + kerah bulu gelap
  for (const s of [1, -1]) {
    tp.add(sph(0.12, 16, 12), ARM2, [s * 0.26, 0.43, 0], Z, [1.15, 0.75, 1.1]).add(sph(0.06, 12, 10), GOLD, [s * 0.3, 0.45, 0.06], Z, [1, 0.6, 0.6]);
    tp.aim(cone(0.03, 0.18, 6), GOLD, [s * 0.32, 0.5, -0.02], [s * 0.6, 1, -0.3]);
    for (let k = 0; k < 4; k++) tp.add(plate([[-0.1, 0], [0.1, 0], [0.11, -0.07], [-0.11, -0.07]], 0.014, 0.004), k % 2 ? RED2 : ARM, [s * (0.27 + k * 0.012), 0.37 - k * 0.05, 0], [0, s * PI / 2, s * (0.45 + k * 0.1)]);
  }
  for (let i = 0; i < 12; i++) { const aa = (i / 12) * TAU; tp.add(sph(0.05, 8, 6), HAIR2, [Math.sin(aa) * 0.1, 0.49, Math.cos(aa) * 0.08], Z, [1, 0.7, 1]); }
  tp.build(r.torso);
  // lengan berotot terbuka: bisep, gelang emas, pelindung lengan hitam-emas
  for (const arm of [r.armL, r.armR]) new PB()
    .add(sph(0.062, 14, 10), SKIN, [0, -0.13, 0.02], Z, [1, 1.4, 1])
    .add(lathe([[0.066, -0.2], [0.068, -0.17]], 16), GOLD).add(lathe([[0.066, -0.235], [0.068, -0.215]], 16), GOLD)
    .add(new THREE.CylinderGeometry(0.064, 0.052, 0.26, 14), ARM, [0, -0.46, 0]).add(lathe([[0.066, -0.34], [0.068, -0.32]], 14), GOLD)
    .aim(cone(0.02, 0.07, 5), GOLD, [0, -0.42, -0.06], [0, 0.4, -1]).build(arm);
  // pinggang: sabuk merah, tasset zirah, kain cawat merah depan-belakang
  {
    const hp = new PB().add(lathe([[0.16, 0.0], [0.165, 0.06]], 28), RED, Z, Z, [1, 1, 0.84]);
    for (let i = 0; i < 10; i++) { const aa = (i / 10) * TAU; if (Math.cos(aa) > 0.85) continue; hp.add(plate([[-0.065, 0], [0.065, 0], [0.075, -0.32], [-0.075, -0.32]], 0.014, 0.004), i % 2 ? ARM : RED2, [Math.sin(aa) * 0.2, 0.0, Math.cos(aa) * 0.17], [Math.cos(aa) * 0.2, aa, 0]); }
    hp.add(cloth(0.14, 0.18, 0.62, 0.03, 0.04), RED, [0, -0.02, 0.17]).add(cloth(0.14, 0.18, 0.04, 0.03, 0.04), GOLD, [0, -0.6, 0.18]);
    hp.add(cloth(0.14, 0.18, 0.62, 0.03, 0.04), RED2, [0, -0.02, -0.16], [0, PI, 0]);
    hp.build(r.hips);
  }
  // jubah merah robek tiga helai
  const capes = [-1, 0, 1].map((k) => {
    const g = grp(r.torso, k * 0.15, 0.46, -0.15);
    new PB().add(cloth(0.15, 0.2, 1.25 - Math.abs(k) * 0.12, -0.03, -0.1), RED, Z, [0.1, PI, k * 0.06]).add(cloth(0.15, 0.2, 0.04, -0.03, -0.1), GOLD, [0, -1.22 + Math.abs(k) * 0.12, 0.02], [0.1, PI, k * 0.06]).build(g);
    return { g, k };
  });
  // kepala: rahang tegas, mahkota emas, mata merah menyala, rambut liar
  const hd = animeSkull(new PB(), SKIN, false, 1.12);
  hd.add(sph(0.165, 26, 18), HAIR, [0, 0.035, -0.04], Z, [1.05, 1, 1.06]);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; if (Math.cos(a) > 0.6) continue; hd.aim(cone(0.04, 0.17, 5), i % 2 ? HAIR2 : HAIR, [Math.sin(a) * 0.13, 0.13, Math.cos(a) * 0.12 - 0.03], [Math.sin(a) * 0.7, 0.8, Math.cos(a) * 0.7 - 0.3]); }
  for (let i = 0; i < 5; i++) { const x = -0.08 + i * 0.04; hd.add(plate([[-0.025, 0], [0.025, 0], [0.01, -0.11], [0, -0.14]], 0.02, 0.005), HAIR, [x, 0.12, 0.115], [0.5, x * 1.5, x * 2.5]); }
  hd.add(lathe([[0.168, 0.05], [0.172, 0.09], [0.16, 0.11]], 26), GOLD, [0, 0, -0.02])
    .add(plate([[-0.05, 0], [0.05, 0], [0.03, 0.12], [0, 0.16], [-0.03, 0.12]], 0.014, 0.004), GOLD2, [0, 0.11, 0.135], [-0.25, 0, 0])
    .add(sph(0.024, 10, 8), RED, [0, 0.15, 0.145], Z, 1, "glow");
  hd.build(r.head);
  animeFace(new PB(), { eye: 0xff2a1a, eye2: 0xffa070, lash: 0x0c0a0a, brow: HAIR, sharp: 1, lip: 0x9a6050, pupil: 0x2a0606 }).build(r.head);
  const eyeGlow = [-1, 1].map((s) => { const g = at(glowSprite(0xff2a10, 0.12, 0.8), s * 0.056, -0.006, 0.17); r.head.add(g); return g; });
  const hair = Array.from({ length: 12 }, (_, i) => {
    const g = grp(r.head, (i - 5.5) * 0.026, 0.06 - Math.abs(i - 5.5) * 0.008, -0.14);
    const len = 0.85 + ((i * 7) % 5) * 0.08;
    new PB().add(taper([[0, 0, 0], [(i - 5.5) * 0.02, -len * 0.4, -0.06], [(i - 5.5) * 0.035, -len * 0.75, -0.04], [(i - 5.5) * 0.05, -len, 0.0]], 0.035, 0.006, 12, 6), i % 2 ? HAIR2 : HAIR).build(g);
    return g;
  });
  const feathers = [1, -1].map((s) => {
    const g = grp(r.head, s * 0.06, 0.16, 0.05);
    const pts: V3[] = [[0, 0, 0], [s * 0.2, 0.75, -0.15], [s * 0.5, 1.3, -0.7], [s * 0.65, 1.35, -1.5], [s * 0.6, 0.9, -2.2]];
    const pb = new PB().add(taper(pts, 0.03, 0.006, 40, 6), 0x5a3a22);
    for (let k = 1; k < 22; k++) { const u = k / 22, i0 = Math.floor(u * 4), f = u * 4 - i0, a0 = pts[i0]!, a1 = pts[Math.min(4, i0 + 1)]!; pb.add(sph(0.04, 6, 5), k % 2 ? 0xeedcae : 0x3a2a1a, [a0[0] + (a1[0] - a0[0]) * f, a0[1] + (a1[1] - a0[1]) * f, a0[2] + (a1[2] - a0[2]) * f], Z, [1, 0.4, 2]); }
    pb.build(g);
    return g;
  });
  // halberd SKY EATER
  const halberd = grp(r.handR);
  {
    const pb = new PB();
    pb.add(cyl(0.03, 0.03, 3.2, 10), 0x1a1214, [0, 0, 0.6], [PI / 2, 0, 0]);
    for (const z of [-0.5, 0.2, 1.6, 2.15]) pb.add(cyl(0.042, 0.042, 0.07, 10), GOLD, [0, 0, z], [PI / 2, 0, 0]);
    pb.add(plate([[0, 0], [0.06, 0.12], [0.035, 0.62], [0, 0.78], [-0.035, 0.62], [-0.06, 0.12]], 0.022, 0.006), STEEL, [0, 0, 2.2], [PI / 2, 0, 0])
      .add(box(0.01, 0.02, 0.6), 0xffffff, [0, 0, 2.5], Z, 1, "glow")
      // bilah bulan sabit besar (satu sisi) + kait kecil sisi lain
      .add(plate([[0, 0], [0.14, 0.0], [0.38, 0.1], [0.5, 0.32], [0.46, 0.55], [0.32, 0.4], [0.18, 0.22], [0, 0.2]], 0.02, 0.006), STEEL, [0, 0, 2.05], [PI / 2, 0, 0])
      .add(plate([[0.38, 0.1], [0.5, 0.32], [0.46, 0.55], [0.44, 0.34]], 0.024, 0.004), GOLD, [0, 0, 2.05], [PI / 2, 0, 0])
      .add(plate([[0, 0], [-0.1, 0.02], [-0.2, 0.14], [-0.12, 0.12], [0, 0.14]], 0.018, 0.005), STEEL2, [0, 0, 2.08], [PI / 2, 0, 0]);
    for (let i = 0; i < 10; i++) { const aa = (i / 10) * TAU; pb.aim(cone(0.026, 0.3, 4), RED, [Math.cos(aa) * 0.03, Math.sin(aa) * 0.03, 1.98], [Math.cos(aa) * 0.4, Math.sin(aa) * 0.4 - 0.7, -0.5]); }
    pb.aim(cone(0.05, 0.22, 6), GOLD, [0, 0, -1.02], [0, 0, -1]);
    pb.build(halberd);
  }
  const aura = at(glowSprite(0xff3018, 3.4, 0), 0, 1.0, 0); r.root.add(aura);
  outline(r.root, 150);
  const cast = caster(), move = mover();
  return {
    root: r.root, scale: 1.75,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack, ph = e.anim * 6.5;
      const rage = e.hp < e.maxHp * 0.5;
      r.root.position.y = e.y;
      walk(r, m, ph, dt, b ? 0.9 : 0.4);
      let tx = 0.06 + 0.18 * m, ty = 0;
      let rx = -0.5 - Math.sin(ph) * 0.15 * m, rz = 0.15, lx = -0.9, lz = -0.35, hx = 0;
      if (b && a === 0) { const u = ct % 1.2; if (u < 1.0) { ty = -1.25; rx = -1.4; rz = 1.25; lx = -1.3; lz = 0.3; } else { ty = 1.15; rx = -1.4; rz = -0.7; lx = -1.2; lz = -0.8; } }
      else if (b && a === 1) { tx = 0.4; rx = -1.45; rz = 0.1; lx = -1.25; lz = -0.4; hx = 0.25; }
      else if (b && a === 2) { const u = ct % 0.55; if (u < 0.45) { ty = -0.45; rx = -0.9; lx = -1.0; } else { ty = 0.3; tx = 0.35; rx = -1.65; lx = -1.5; } hx = 0.15; }
      else if (b && a === 3) { if (ct < 0.9) { rx = -3.0; lx = -3.0; rz = 0.1; lz = -0.1; tx = -0.2; } else { rx = -0.6; lx = -0.6; tx = 0.55; } }
      else if (b && a === 9) { rx = -2.6; rz = 0.9; lx = -2.6; lz = -0.9; tx = -0.3; }        // raungan dewa perang
      r.torso.rotation.x = ease(r.torso.rotation.x, tx, 9, dt);
      r.torso.rotation.y = ease(r.torso.rotation.y, ty, 11, dt);
      r.head.rotation.set(b && a === 9 ? -0.4 : -0.05, Math.sin(t * 0.5) * 0.1, 0);
      r.armR.rotation.x = ease(r.armR.rotation.x, rx, 12, dt); r.armR.rotation.z = ease(r.armR.rotation.z, rz, 12, dt);
      r.armL.rotation.x = ease(r.armL.rotation.x, lx, 12, dt); r.armL.rotation.z = ease(r.armL.rotation.z, lz, 12, dt);
      halberd.rotation.x = ease(halberd.rotation.x, hx, 10, dt);
      capes.forEach(({ g, k }) => { g.rotation.x = 0.12 + m * 0.5 + Math.sin(t * 2 + k) * 0.06; g.rotation.z = k * 0.06 + Math.sin(t * 1.5 + k) * 0.04; });
      hair.forEach((g, i) => { g.rotation.x = 0.15 + m * 0.4 + Math.sin(t * 1.8 + i * 0.7) * 0.07; g.rotation.z = Math.sin(t * 1.2 + i) * 0.06; });
      feathers.forEach((g, i) => { g.rotation.x = Math.sin(t * 2.2 + i) * 0.06 - m * 0.1; g.rotation.z = Math.sin(t * 1.6 + i * 2) * 0.05; });
      eyeGlow.forEach((g) => g.scale.setScalar((rage ? 0.16 : 0.1) + Math.sin(t * 8) * 0.02));
      (aura.material as THREE.SpriteMaterial).opacity = rage || (b && a === 9) ? 0.35 + Math.sin(t * 8) * 0.1 : 0;
    },
  };
}

// =====================================================================================
/** QIN SHI HUANG (World Boss Lantai 75) — REVISI v4, akurat dengan desain Record of Ragnarok (vs Hades):
 *  rambut hitam pendek berantakan + helai merah gelap di poni kanan, PENUTUP MATA putih bermotif merah (ekor kain di kiri),
 *  bekas luka jahitan vertikal di pipi kanan, anting rumbai merah di telinga kiri. Baju halter hitam tanpa lengan berkerah
 *  tinggi berkancing emas, bahu & lengan berotot terbuka, PUNGGUNG TERBUKA dengan rantai tulang punggung hitam-emas.
 *  Sabuk naga emas + selempang krem-kuning + rok pendek sisik merah bertepi emas. Haori krem-emas bermotif awan yang
 *  MELOROT dari bahu, kerah lipat merah marun & tepi peach, ekor belakang terbelah dua dengan bros INFINITY (∞) emas.
 *  Sarung tangan hitam siku–telapak dengan 4 CAKAR NAGA EMAS melengkung. Celana putih bersegmen, pelindung lutut emas
 *  berumbai putih, sepatu bot navy berujung emas melengkung ke atas.
 *  Fase 1: mata tertutup. Fase 2: penutup mata dilepas — STAR EYES. Fase 3: cakar menyatu jadi PEDANG GOUJIAN (emas).
 *  Ukuran humanoid seperti hero playable (QIN.modelScale). */
export function qinShiHuangHD(): BossRig {
  const SKIN = 0xf3d2b8, HAIR = 0x121018, HAIR2 = 0x24202e, STREAK = 0x8a1a26, BLACK = 0x17151c, BLACK2 = 0x2c2834,
    GOLD = 0xe8b440, GOLD2 = 0xffe08a, CREAM = 0xf2dc9c, CREAM2 = 0xdcbc6a, MAROON = 0x921a34, MAROON2 = 0x6a1026, PEACH = 0xf6ac94,
    RED = 0xc0262c, SCALE = 0x9a1c2a, WHITE = 0xf6f6f2, WHITE2 = 0xd4d8e2, NAVY = 0x1f2b5e, NAVY2 = 0x3a4c94, SCAR = 0x7a2a2c;
  const W = 1.2;
  const r = human({ skin: SKIN, top: BLACK, arm: SKIN, hand: BLACK, leg: WHITE, boot: NAVY, w: W }, 0.185);
  // ── TORSO: halter hitam, kerah tinggi, kancing emas, punggung terbuka + rantai tulang punggung ──
  const prof: [number, number][] = [[0.112, 0.08], [0.125 * W, 0.2], [0.145 * W, 0.32], [0.148 * W, 0.4], [0.125 * W, 0.45]];
  const tp = new PB()
    // kulit punggung terbuka (lathe di sisi belakang saja)
    .add(lathe(prof.map(([rr, y]) => [rr * 1.02, y] as [number, number]), 24, PI - 0.62, 1.24), SKIN, Z, Z, [1, 1, 0.72])
    // trapezius & bahu terbuka (potongan halter)
    .add(sph(0.075, 16, 12), SKIN, [0.105, 0.452, -0.012], [0, 0, -0.35], [1.35, 0.55, 1])
    .add(sph(0.075, 16, 12), SKIN, [-0.105, 0.452, -0.012], [0, 0, 0.35], [1.35, 0.55, 1])
    // kerah tinggi (mandarin) hitam berlis emas
    .add(lathe([[0.058, 0.465], [0.063, 0.53], [0.058, 0.585]], 22), BLACK2)
    .add(lathe([[0.059, 0.578], [0.062, 0.6]], 22), GOLD)
    // kancing katak emas & lis emas diagonal halter
    .add(sph(0.012, 8, 6), GOLD2, [0, 0.555, 0.062]).add(sph(0.012, 8, 6), GOLD2, [0, 0.51, 0.064])
    .add(hring(0.012, 0.004, TAU, 12), GOLD, [0.018, 0.53, 0.064]).add(hring(0.012, 0.004, TAU, 12), GOLD, [-0.018, 0.53, 0.064])
    .add(taper([[0.03, 0.5, 0.075], [-0.06, 0.44, 0.105], [-0.15, 0.36, 0.09]], 0.006, 0.005, 10, 5), GOLD)
    .add(taper([[0.02, 0.49, 0.075], [0.07, 0.43, 0.105], [0.15, 0.36, 0.09]], 0.006, 0.005, 10, 5), GOLD)
    // otot dada & perut di balik kain ketat
    .add(sph(0.06, 14, 10), BLACK2, [0.055, 0.33, 0.085], Z, [1.2, 0.8, 0.45]).add(sph(0.06, 14, 10), BLACK2, [-0.055, 0.33, 0.085], Z, [1.2, 0.8, 0.45])
    // ornamen naga emas di perut bawah
    .add(sph(0.05, 14, 10), GOLD, [0, 0.13, 0.1], Z, [1.5, 0.9, 0.45]).add(sph(0.026, 10, 8), GOLD2, [0, 0.14, 0.118], Z, [1, 1, 0.5])
    .add(taper([[-0.07, 0.12, 0.1], [-0.03, 0.17, 0.115], [0.03, 0.11, 0.115], [0.07, 0.16, 0.1]], 0.01, 0.006, 12, 5), GOLD);
  for (let i = 0; i < 11; i++) {
    // rantai tulang punggung hitam-emas dari leher sampai pinggang
    const y = 0.47 - i * 0.04, rr = y > 0.36 ? 0.13 : y > 0.2 ? 0.16 : 0.13;
    tp.add(sph(i % 2 ? 0.018 : 0.022, 10, 8), i % 2 ? GOLD : BLACK, [0, y, -rr * 0.74], Z, [1, 1.2, 0.8]);
  }
  tp.build(r.torso);
  // ── PINGGANG: sabuk marun, selempang krem-kuning berlipat, rok pendek sisik merah bertepi emas ──
  const hp = new PB()
    .add(lathe([[0.142, 0.05], [0.146, 0.1]], 28), MAROON2, Z, Z, [1, 1, 0.8])
    .add(lathe([[0.15, -0.06], [0.162, 0.0], [0.156, 0.055]], 28), CREAM, Z, Z, [1, 1, 0.82])
    .add(lathe([[0.158, -0.02], [0.18, -0.12], [0.2, -0.2]], 28, 0.55, TAU - 1.1), CREAM2, Z, Z, [1, 1, 0.84])
    .add(taper([[-0.14, 0.04, 0.1], [0, -0.02, 0.14], [0.14, 0.03, 0.1]], 0.016, 0.016, 10, 5), CREAM2)
    .add(taper([[-0.13, -0.03, 0.11], [0, 0.03, 0.14], [0.13, -0.04, 0.11]], 0.014, 0.014, 10, 5), CREAM)
    .add(plate([[-0.115, 0], [0.115, 0], [0.09, -0.2], [0, -0.25], [-0.09, -0.2]], 0.014, 0.004), GOLD, [0, -0.05, 0.128], [0.14, 0, 0])
    .add(plate([[-0.105, 0], [0.105, 0], [0.08, -0.185], [0, -0.23], [-0.08, -0.185]], 0.016, 0.004), SCALE, [0, -0.052, 0.134], [0.14, 0, 0]);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 6 - row; i++) hp.add(sph(0.014, 8, 6), row % 2 ? RED : 0x7a1420, [(i - (5 - row) / 2) * 0.03, -0.08 - row * 0.042, 0.146 - row * 0.006], Z, [1, 0.8, 0.35]);
  hp.build(r.hips);
  // ── LENGAN: otot terbuka, sarung tangan hitam siku–telapak, 4 cakar naga emas ──
  const claws: THREE.Group[] = [];
  for (const [arm, hand] of [[r.armL, r.handL], [r.armR, r.handR]] as const) {
    new PB()
      .add(sph(0.05, 14, 10), SKIN, [0, -0.13, 0.018], Z, [1, 1.35, 0.95])                     // bisep
      .add(new THREE.CylinderGeometry(0.054, 0.044, 0.31, 16), BLACK, [0, -0.45, 0])         // sarung tangan panjang
      .add(lathe([[0.05, -0.3], [0.06, -0.27], [0.055, -0.25]], 16), BLACK2)
      .add(lathe([[0.056, -0.31], [0.058, -0.29]], 16), GOLD)
      .build(arm);
    const cg = grp(hand);
    const pb = new PB().add(sph(0.034, 10, 8), GOLD, [0, -0.02, 0.03], Z, [1.1, 0.7, 0.45]);
    for (let f = 0; f < 4; f++) {
      const x = (f - 1.5) * 0.018;
      pb.add(taper([[x, -0.03, 0.025], [x * 1.1, -0.08, 0.055], [x * 1.2, -0.11, 0.1], [x * 1.25, -0.105, 0.14]], 0.011, 0.0015, 12, 6), GOLD2);
      pb.add(sph(0.009, 6, 5), GOLD, [x, -0.03, 0.03]);
    }
    pb.add(taper([[0.03, -0.01, 0.02], [0.05, -0.05, 0.06], [0.05, -0.06, 0.1]], 0.009, 0.0015, 8, 5), GOLD2);
    pb.build(cg);
    claws.push(cg);
  }
  // ── LENGAN HAORI krem-emas bermotif awan (melorot di lengan bawah, terbuka ke depan) ──
  for (const arm of [r.armL, r.armR]) {
    const sp = new PB()
      .add(lathe([[0.08, -0.26], [0.12, -0.36], [0.17, -0.52], [0.19, -0.62]], 22, 0.75, TAU - 1.5), CREAM, [0, 0, -0.03], Z, [1, 1, 0.9])
      .add(lathe([[0.075, -0.27], [0.115, -0.37], [0.163, -0.52], [0.183, -0.61]], 22, 0.75, TAU - 1.5), PEACH, [0, 0, -0.03], Z, [1, 1, 0.9])
      .add(lathe([[0.186, -0.6], [0.195, -0.66]], 22, 0.75, TAU - 1.5), MAROON, [0, 0, -0.03], Z, [1, 1, 0.9]);
    for (let k = 0; k < 7; k++) { const a = 1.1 + k * 0.62, y = -0.38 - (k % 3) * 0.07, rr = 0.13 + (k % 3) * 0.025; sp.add(sph(0.022, 8, 6), CREAM2, [Math.sin(a) * rr * 1.04, y, Math.cos(a) * rr * 0.94 - 0.03], Z, [1.6, 0.8, 0.5]); }
    sp.build(arm);
  }
  // ── HAORI badan: kerah lipat marun yang melorot di lengan atas & punggung, panel depan, ekor belakang terbelah dua ──
  new PB()
    .add(lathe([[0.235, 0.21], [0.255, 0.27], [0.245, 0.32]], 34, 0.95, TAU - 1.9), MAROON, Z, Z, [1, 1, 0.82])
    .add(lathe([[0.232, 0.17], [0.248, 0.215]], 34, 0.95, TAU - 1.9), PEACH, Z, Z, [1, 1, 0.82])
    .add(lathe([[0.226, 0.1], [0.242, 0.175]], 34, 0.95, TAU - 1.9), CREAM, Z, Z, [1, 1, 0.82])
    // panel depan jubah (tepi marun & peach) jatuh sampai lutut
    .add(cloth(0.07, 0.1, 1.1, 0.01, 0.03), MAROON, [0.215, 0.27, 0.07], [0.05, 0.35, 0.05])
    .add(cloth(0.07, 0.1, 1.1, 0.01, 0.03), MAROON, [-0.215, 0.27, 0.07], [0.05, -0.35, -0.05])
    .add(cloth(0.05, 0.07, 1.05, 0.01, 0.03), PEACH, [0.19, 0.25, 0.082], [0.05, 0.35, 0.05])
    .add(cloth(0.05, 0.07, 1.05, 0.01, 0.03), PEACH, [-0.19, 0.25, 0.082], [0.05, -0.35, -0.05])
    .add(cloth(0.12, 0.2, 1.2, 0.03, 0.05), CREAM, [0.24, 0.2, -0.02], [0.03, PI / 2 + 0.2, 0.04])
    .add(cloth(0.12, 0.2, 1.2, 0.03, 0.05), CREAM, [-0.24, 0.2, -0.02], [0.03, -PI / 2 - 0.2, -0.04])
    .build(r.torso);
  const tails = [1, -1].map((s) => {
    const g = grp(r.torso, s * 0.085, 0.2, -0.13);
    new PB()
      .add(cloth(0.11, 0.17, 1.42, -0.02, -0.08), MAROON, Z, [0, PI, s * -0.04])
      .add(cloth(0.05, 0.08, 1.4, -0.02, -0.08), PEACH, [s * 0.1, -0.01, 0.01], [0, PI, s * -0.04])
      .add(cloth(0.06, 0.1, 1.36, -0.02, -0.08), CREAM, [s * 0.16, -0.03, 0.02], [0, PI, s * -0.06])
      .build(g);
    return { g, s };
  });
  // bros INFINITY (∞) emas di punggung bawah
  new PB().add(hring(0.032, 0.008, TAU, 18), GOLD, [0.03, 0.17, -0.155], [0, 0, 0], [1.3, 0.8, 1]).add(hring(0.032, 0.008, TAU, 18), GOLD, [-0.03, 0.17, -0.155], Z, [1.3, 0.8, 1])
    .add(sph(0.014, 8, 6), GOLD2, [0.075, 0.17, -0.155]).add(sph(0.014, 8, 6), GOLD2, [-0.075, 0.17, -0.155]).build(r.torso);
  // ── KAKI: segmen celana putih, pelindung lutut emas berumbai putih, lilitan merah betis, bot navy ujung emas ──
  for (const leg of [r.legL, r.legR]) {
    const lp = new PB();
    for (const y of [-0.12, -0.27, -0.56, -0.7]) lp.add(lathe([[0.072 * W * (y < -0.4 ? 0.78 : 1), y], [0.074 * W * (y < -0.4 ? 0.78 : 1), y + 0.012]], 16), WHITE2);
    lp.add(sph(0.068, 14, 10), GOLD, [0, -0.43, 0.05], Z, [1, 1.15, 0.6]).add(sph(0.034, 10, 8), GOLD2, [0, -0.43, 0.088], Z, [1, 1.2, 0.5])
      .add(plate([[0, 0.05], [0.04, 0], [0, -0.05], [-0.04, 0]], 0.01, 0.003), GOLD2, [0, -0.43, 0.1])
      .add(cloth(0.1, 0.13, 0.26, 0.03, 0.03), WHITE, [0, -0.48, 0.07]).add(cloth(0.07, 0.09, 0.22, 0.02, 0.03), WHITE2, [0.06, -0.49, 0.03], [0, 0.9, 0])
      .add(cloth(0.07, 0.09, 0.22, 0.02, 0.03), WHITE2, [-0.06, -0.49, 0.03], [0, -0.9, 0])
      .add(taper([[-0.045, -0.6, 0.045], [0.045, -0.7, 0.045]], 0.006, 0.006, 6, 4), MAROON).add(taper([[0.045, -0.6, 0.045], [-0.045, -0.7, 0.045]], 0.006, 0.006, 6, 4), MAROON)
      // bot navy: lipatan pergelangan, cincin emas, ujung emas melengkung ke atas
      .add(lathe([[0.056, -0.79], [0.068, -0.75], [0.062, -0.72]], 16), NAVY2).add(lathe([[0.058, -0.775], [0.06, -0.765]], 16), GOLD)
      .add(sph(0.052, 12, 8), NAVY, [0, -0.875, 0.075], Z, [1, 0.62, 1.7])
      .add(taper([[0, -0.885, 0.13], [0, -0.875, 0.17], [0, -0.835, 0.185], [0, -0.81, 0.17]], 0.024, 0.006, 10, 6), GOLD);
    lp.build(leg);
  }
  // ── KEPALA: rambut pendek berantakan, helai merah gelap, luka jahitan, anting rumbai merah ──
  const hd = animeSkull(new PB(), SKIN, false, 1.02);
  hd.add(sph(0.165, 28, 20), HAIR, [0, 0.04, -0.028], Z, [1.04, 0.98, 1.05]);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU, el = 0.35 + (i % 3) * 0.28, rr = 0.15;
    const px = Math.sin(a) * Math.cos(el) * rr, py = 0.05 + Math.sin(el) * rr, pz = Math.cos(a) * Math.cos(el) * rr - 0.03;
    if (pz > 0.08 && py < 0.16) continue;                                         // wajah tetap terlihat
    hd.aim(cone(0.036, 0.13 + (i % 4) * 0.025, 5), i % 2 ? HAIR2 : HAIR, [px, py, pz], [Math.sin(a) * 0.8, 0.9 + (i % 2) * 0.3, Math.cos(a) * 0.6 - 0.5]);
  }
  for (let i = 0; i < 6; i++) {
    const x = -0.1 + i * 0.04, streak = i === 1;
    hd.add(plate([[-0.026, 0], [0.026, 0], [0.012, -0.1], [0, -0.13]], 0.02, 0.005), streak ? STREAK : i % 2 ? HAIR2 : HAIR, [x, 0.135, 0.11 - Math.abs(x) * 0.3], [0.45, x * 1.4, x * 2.2 + (i % 2 ? 0.15 : -0.15)]);
  }
  hd.add(plate([[-0.02, 0], [0.02, 0], [0.008, -0.17], [0, -0.2]], 0.018, 0.005), STREAK, [-0.085, 0.11, 0.11], [0.15, -0.3, 0.25]);
  for (const s of [-1, 1]) hd.add(plate([[-0.016, 0], [0.016, 0], [0.008, -0.1]], 0.014, 0.004), HAIR, [s * 0.135, 0.04, 0.05], [0, s * 0.4, s * 0.1]);
  // luka jahitan vertikal di pipi kanan (−X) dari bawah mata sampai rahang
  hd.add(box(0.005, 0.1, 0.004), SCAR, [-0.074, -0.068, 0.118], [0.15, -0.55, 0.06]);
  for (let k = 0; k < 5; k++) hd.add(box(0.022, 0.0045, 0.004), 0x3a1416, [-0.074 + Math.sin(0.06) * (k - 2) * 0.02, -0.03 - k * 0.019, 0.12 - k * 0.002], [0.1, -0.55, 0]);
  hd.build(r.head);
  // anting rumbai merah di telinga kiri (+X)
  const ear = grp(r.head, 0.152, -0.035, 0.0);
  new PB().add(hring(0.011, 0.003, TAU, 10), GOLD, Z, [0, PI / 2, 0]).add(sph(0.016, 10, 8), RED, [0, -0.025, 0], Z, 1, "glow")
    .add(cyl(0.009, 0.02, 0.07, 8), RED, [0, -0.07, 0]).add(sph(0.01, 6, 5), GOLD, [0, -0.04, 0]).build(ear);
  // STAR EYES (fase 2-3) — mata abu-biru tajam, eyeliner merah, pupil bintang emas
  const eyesOpen = grp(r.head);
  animeFace(new PB(), { eye: 0x5a6e9e, eye2: 0xc8d8f4, lash: 0x0c0a10, brow: HAIR, sharp: 0.95, lip: 0xb27c74, pupil: 0x1a1430 }).build(eyesOpen);
  {
    const sp = new PB();
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) sp.add(box(0.026, 0.0045, 0.004), 0xffe9a0, [s * 0.056, -0.006, 0.153], [0, s * 0.36, (k / 4) * PI], 1, "glow");
      sp.add(box(0.032, 0.006, 0.004), RED, [s * 0.075, 0.018, 0.142], [0, s * 0.5, s * -0.3]);
    }
    sp.build(eyesOpen);
  }
  const starGlow = [-1, 1].map((s) => { const g = at(glowSprite(0xffd860, 0.14, 0.8), s * 0.056, -0.006, 0.17); r.head.add(g); return g; });
  const eyeRed = [-1, 1].map((s) => { const g = at(glowSprite(0xff2a1a, 0.22, 0.9), s * 0.056, -0.006, 0.17); r.head.add(g); return g; });
  // PENUTUP MATA (fase 1): kain putih bermotif sisik/meander merah, simpul di kiri, ekor kain menjuntai di kiri
  const blind = grp(r.head);
  {
    const bp = new PB().add(lathe([[0.166, -0.042], [0.169, 0.0], [0.166, 0.034]], 34), WHITE, Z, Z, [1, 1, 0.99]);
    for (let i = 0; i < 9; i++) {
      const a = -0.75 + i * 0.19;
      bp.add(box(0.016, 0.03, 0.004), RED, [Math.sin(a) * 0.171, -0.004, Math.cos(a) * 0.169], [0, a, 0])
        .add(box(0.03, 0.006, 0.004), RED, [Math.sin(a + 0.08) * 0.171, 0.016 * (i % 2 ? 1 : -1), Math.cos(a + 0.08) * 0.169], [0, a, 0]);
    }
    bp.add(sph(0.032, 12, 10), WHITE, [0.13, -0.004, -0.09]).build(blind);
  }
  const blTails = [0, 1].map((i) => {
    const g = grp(blind, 0.14, -0.01, -0.1);
    new PB().add(cloth(0.05, 0.04, i ? 0.62 : 0.85, 0.01, 0.03), WHITE, Z, [0, PI / 2 + 0.3, 0])
      .add(cloth(0.03, 0.025, 0.08, 0.012, 0.02), RED, [0.004, -0.3 - i * 0.1, 0], [0, PI / 2 + 0.3, 0])
      .build(g);
    return g;
  });
  // ── PEDANG GOUJIAN (fase 3): bilah perunggu-emas bermotif belah ketupat, inti bercahaya EMAS ──
  const sword = grp(r.handR, 0, -0.02, 0.02);
  {
    const pb = new PB();
    pb.add(plate([[-0.034, 0], [0.034, 0], [0.03, 1.1], [0, 1.24], [-0.03, 1.1]], 0.012, 0.004), 0xc8963c, [0, 0, 0.07], [PI / 2, 0, 0])
      .add(box(0.012, 0.018, 1.12), 0xfff0b0, [0, 0, 0.64], Z, 1, "glow");
    for (let k = 0; k < 10; k++) pb.add(box(0.026, 0.02, 0.026), 0x4a3412, [0, 0, 0.14 + k * 0.1], [0, PI / 4, 0]);
    pb.add(plate([[-0.1, 0], [-0.04, -0.03], [0, -0.04], [0.04, -0.03], [0.1, 0], [0.08, 0.04], [0.03, 0.025], [0, 0.05], [-0.03, 0.025], [-0.08, 0.04]], 0.036, 0.008), GOLD, [0, 0, 0.06], [PI / 2, 0, 0])
      .add(sph(0.02, 10, 8), 0x40c0ff, [0, 0.02, 0.06], Z, 1, "glow").add(sph(0.02, 10, 8), 0x40c0ff, [0, -0.02, 0.06], Z, 1, "glow")
      .add(cyl(0.016, 0.018, 0.18, 10), 0x2a1a10, [0, 0, -0.04], [PI / 2, 0, 0]);
    for (let k = 0; k < 5; k++) pb.add(hring(0.019, 0.004, TAU, 12), GOLD, [0, 0, -0.11 + k * 0.035]);
    pb.add(hring(0.026, 0.007, TAU, 14), GOLD, [0, 0, -0.15], [0, PI / 2, 0]).aim(cone(0.022, 0.16, 6), RED, [0, -0.07, -0.17], [0, -1, -0.3]);
    pb.build(sword);
    sword.add(at(glowSprite(0xffc040, 1.5, 0.55), 0, 0, 0.7));
  }
  // kubah aura kuda-kuda & aura fase
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1.15, 28, 18), new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  shield.position.y = 1.0; r.root.add(shield);
  const auraGold = at(glowSprite(0xffd060, 2.8, 0), 0, 1.0, 0); r.root.add(auraGold);
  const auraRed = at(glowSprite(0xff3018, 3.2, 0), 0, 1.0, 0); r.root.add(auraRed);
  outline(r.root, 150);
  const cast = caster(), move = mover();
  return {
    root: r.root, scale: QIN.modelScale,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack, ph = e.anim * 8, phase = e.phase;
      const trans = b && a === 9, pre = trans && ct < QIN.trans.blast;
      const parry = b && (a === 0 || (a === 7 && ct < QIN.riposte.dur));
      const air = e.y > 0.3, tired = b && a === 10;
      r.root.position.y = e.y;
      // ── tampilan per fase (dengan animasi transisi) ──
      blind.visible = phase === 1 || (phase === 2 && pre);
      eyesOpen.visible = !blind.visible;
      sword.visible = phase === 3 && !pre;
      claws[1]!.visible = !sword.visible;
      claws[0]!.visible = true;
      starGlow.forEach((g) => { g.visible = eyesOpen.visible && !tired; g.scale.setScalar(0.12 + Math.sin(t * 9) * 0.03); });
      eyeRed.forEach((g) => { g.visible = tired; g.scale.setScalar(0.2 + Math.sin(t * 14) * 0.05); });
      (auraGold.material as THREE.SpriteMaterial).opacity = phase === 1 ? 0.1 + Math.sin(t * 3) * 0.03 : phase === 2 ? 0.3 + Math.sin(t * 5) * 0.08 : 0.22;
      (auraRed.material as THREE.SpriteMaterial).opacity = phase === 2 ? 0.14 : phase === 3 ? 0.36 + Math.sin(t * 7) * 0.1 : 0;
      const sm = shield.material as THREE.MeshBasicMaterial;
      sm.color.setHex(a === 7 ? 0xff7a30 : 0xffd060);
      sm.opacity = ease(sm.opacity, parry ? 0.24 + Math.sin(t * 10) * 0.05 : 0, 12, dt);
      shield.scale.setScalar(1 + Math.sin(t * 4) * 0.03);
      // ── tubuh ──
      const spin = b && a === 3 && ct > 0.35 && ct < 0.85;
      r.lift.rotation.y = spin ? r.lift.rotation.y + dt * 19 : ease(((r.lift.rotation.y + PI) % TAU) - PI, 0, 12, dt);
      const stance = parry || tired ? 1 : b ? 0.7 : phase >= 2 ? 0.45 : 0.2;
      walk(r, air ? 0 : m, ph, dt, stance);
      if (air) { r.legL.rotation.x = ease(r.legL.rotation.x, -1.1, 10, dt); r.legR.rotation.x = ease(r.legR.rotation.x, 0.4, 10, dt); }
      if (b && a === 3) { r.legR.rotation.x = ease(r.legR.rotation.x, ct > 0.3 && ct < 0.95 ? -1.9 : -0.2, 18, dt); r.legR.rotation.z = ease(r.legR.rotation.z, -0.5, 12, dt); }
      let tx = 0.04 + 0.12 * m + (phase >= 2 ? 0.08 : 0), ty = 0;
      if (b && a === 4) tx = ct < QIN.crossbow.tele ? 0.2 : 0.5;
      else if (b && a === 5) tx = air ? -0.2 : 0.55;
      else if (b && a === 6) { tx = ct < QIN.yan.charge ? 0.25 : 0.4; ty = ct < QIN.yan.charge ? -1.0 : 0.95; }
      else if (b && a === 8) tx = air ? -0.1 + Math.sin(ct * 22) * 0.2 : 0.5;
      else if (b && a === 2) ty = Math.sin(ct * 12) * 0.5;
      else if (tired) tx = 0.42;
      else if (trans) tx = pre ? 0.15 : -0.25;
      else if (parry) ty = -0.35;
      r.torso.rotation.x = ease(r.torso.rotation.x, tx, 9, dt);
      r.torso.rotation.y = ease(r.torso.rotation.y, ty, 10, dt);
      r.head.rotation.set(ease(r.head.rotation.x, tired ? 0.35 : trans && !pre ? -0.3 : phase === 1 ? 0.05 : -0.06, 8, dt), phase === 1 && !b ? Math.sin(t * 0.5) * 0.25 : Math.sin(t * 0.8) * 0.08, trans && pre && phase === 2 ? 0.25 : 0);
      // lengan: fase 1 tenang (tangan kiri terangkat memamerkan cakar), fase 2-3 kuda-kuda agresif
      let rx = phase === 1 ? -0.2 - Math.sin(ph) * 0.25 * m : -0.75, rz = phase === 1 ? 0.12 : 0.3;
      let lx = phase === 1 ? -0.9 : -0.65, lz = phase === 1 ? -0.55 : -0.3;
      if (parry && a === 0) { rx = -1.5; rz = 0.2; lx = -0.5; lz = -0.9; }                                 // telapak kanan terbuka ke depan
      else if (parry) { rx = -1.25; rz = -0.35; lx = -1.15; lz = 0.35; }                                     // jian tegak di depan wajah
      else if (b && a === 11) { const u = Math.min(1, ct / 0.15); rx = -0.6 - u * 1.0; lx = -0.6 - u * 1.0; rz = 0.05; lz = -0.05; }
      else if (b && a === 7) { const k = Math.floor((ct - QIN.riposte.dur) / 0.14) % 2; rx = k ? -2.4 : -0.5; rz = k ? 0.8 : -0.6; }
      else if (b && a === 1) { const k = Math.floor(Math.max(0, ct - 0.55) / 0.18) % 2; rx = ct > 0.5 ? (k ? -1.6 : -0.6) : -0.4; lx = ct > 0.5 ? (k ? -0.6 : -1.6) : -0.4; rz = 0.1; lz = -0.1; }
      else if (b && a === 2) { const u = ((ct - 0.25) % 0.5) / 0.5, k = Math.floor((ct - 0.25) / 0.5) % 2; rx = k ? -0.5 : -2.6 + u * 2.4; lx = k ? -2.6 + u * 2.4 : -0.5; rz = k ? 0.3 : 0.9 - u; lz = k ? -0.9 + u : -0.3; }
      else if (b && a === 3) { rx = -1.4; rz = 1.3; lx = -1.4; lz = -1.3; }
      else if (b && a === 4) { if (ct < QIN.crossbow.tele) { rx = 0.5; rz = 0.2; lx = -1.55; lz = -0.1; } else { rx = -1.62; rz = 0; lx = 0.3; lz = -0.3; } }
      else if (b && a === 5) { if (air) { rx = -3.0; lx = -3.0; rz = -0.15; lz = 0.15; } else { rx = -0.8; lx = -0.8; rz = 0.2; lz = -0.2; } }
      else if (b && a === 6) { if (ct < QIN.yan.charge) { rx = -0.7; rz = 1.15; lx = -1.2; lz = 0.6; } else { rx = -1.4; rz = -1.0; lx = -0.4; lz = -0.6; } }
      else if (b && a === 8) { if (air) { const k = Math.floor(ct / 0.27) % 2; rx = k ? -2.6 : -0.6; rz = k ? 0.9 : -0.7; lx = -1.0; lz = -0.6; } else { rx = -0.4; lx = -0.4; rz = 0; lz = 0; } }
      else if (tired) { rx = -0.25; rz = 0.2; lx = -2.35; lz = -0.55; }                                     // tangan kiri menutup mata (recoil Star Eyes)
      else if (trans && phase === 2) { if (pre) { lx = -2.75; lz = -0.75; rx = -0.4; } else { lx = -1.5; lz = -1.5; rx = -1.5; rz = 1.5; } }
      else if (trans) { if (pre) { rx = -1.35; rz = -0.45; lx = -1.35; lz = 0.45; } else { rx = -3.0; rz = 0.1; lx = -0.8; lz = -0.9; } }
      r.armR.rotation.x = ease(r.armR.rotation.x, rx, 13, dt); r.armR.rotation.z = ease(r.armR.rotation.z, rz, 13, dt);
      r.armL.rotation.x = ease(r.armL.rotation.x, lx, 13, dt); r.armL.rotation.z = ease(r.armL.rotation.z, lz, 13, dt);
      // kain: ekor haori, ekor penutup mata (terlempar saat dilepas), anting
      const wind = m * 0.5 + (air ? 0.7 : 0) + (spin ? 0.6 : 0) + (trans && !pre ? 0.5 : 0);
      tails.forEach(({ g, s }) => { g.rotation.x = 0.06 + wind + Math.sin(t * 1.8 + s) * 0.05; g.rotation.z = s * (0.04 + Math.sin(t * 1.3 + s) * 0.03); });
      blTails.forEach((g, i) => { g.rotation.x = 0.35 + m * 0.6 + Math.sin(t * 2.6 + i) * 0.2; g.rotation.z = -0.25 - i * 0.15 + Math.sin(t * 1.9 + i) * 0.12; });
      ear.rotation.x = Math.sin(t * 3) * 0.15 + m * 0.3; ear.rotation.z = Math.sin(t * 2.2) * 0.1;
    },
  };
}
// =====================================================================================
/** SUN TZU (Lantai 60) — ahli strategi: jubah cendekia biru tinta berlapis hitam dengan sulaman emas, topi guan pernis
 *  hitam, janggut panjang tersisir, gulungan bambu "Seni Perang" di tangan kiri dan PANJI KOMANDO merah di tangan kanan.
 *  Animasi: mengangkat panji (perintah panah), menunjuk ke depan (serbu), mengibas panji (serangan api), memukul genderang. */
export function sunTzuHD(): BossRig {
  const SKIN = 0xe6bc98, HAIR = 0x1a1612, GREY = 0x8a8680, INK = 0x1c2a44, INK2 = 0x2e4468, BLACK = 0x15131a, GOLD = 0xd8aa48, GOLD2 = 0xf6d47a,
    RED = 0xb4201c, BAMBOO = 0xc8a868, BAMBOO2 = 0x8a6a3a, JADE = 0x6ad8b0;
  const r = human({ skin: SKIN, top: INK, arm: INK, hand: SKIN, leg: BLACK, boot: BLACK, w: 1.0 });
  // jubah luar cendekia: kerah silang lebar, sabuk kain + liontin giok, bordir awan emas
  const tp = new PB()
    .add(lathe([[0.13, 0.02], [0.142, 0.2], [0.15, 0.36], [0.12, 0.46]], 28), INK2, Z, Z, [1, 1, 0.82])
    .add(plate([[0, 0], [0.04, 0], [0.12, -0.3], [0.08, -0.3]], 0.014, 0.004), BLACK, [-0.06, 0.47, 0.1], [0.06, 0, 0])
    .add(plate([[0, 0], [-0.04, 0], [-0.12, -0.3], [-0.08, -0.3]], 0.014, 0.004), BLACK, [0.06, 0.47, 0.105], [0.06, 0, 0])
    .add(lathe([[0.138, 0.04], [0.142, 0.12]], 28), BLACK, Z, Z, [1, 1, 0.84])
    .add(box(0.05, 0.05, 0.02), GOLD, [0, 0.08, 0.125]);
  for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.36; tp.add(sph(0.022, 8, 6), GOLD, [Math.sin(a) * 0.15, 0.3 + (i % 2) * 0.05, Math.cos(a) * 0.125], Z, [1.6, 0.6, 0.4]); }
  tp.add(taper([[0.06, 0.05, 0.12], [0.07, -0.08, 0.13], [0.07, -0.2, 0.13]], 0.006, 0.005, 8, 4), RED).add(sph(0.028, 10, 8), JADE, [0.07, -0.22, 0.13], Z, [1, 1.3, 0.5], "glow");
  tp.build(r.torso);
  // rok jubah panjang hingga mata kaki (tidak berbelah: tenang & berwibawa) + panel depan
  new PB()
    .add(lathe([[0.135, 0.06], [0.16, -0.12], [0.22, -0.45], [0.28, -0.82], [0.3, -0.9]], 32), INK, Z, Z, [1, 1, 0.92])
    .add(lathe([[0.285, -0.84], [0.305, -0.91]], 32), GOLD, Z, Z, [1, 1, 0.92])
    .add(plate([[-0.08, 0], [0.08, 0], [0.11, -0.8], [-0.11, -0.8]], 0.012, 0.004), BLACK, [0, 0.0, 0.16], [0.12, 0, 0])
    .add(plate([[-0.012, 0], [0.012, 0], [0.012, -0.78], [-0.012, -0.78]], 0.004, 0.002), GOLD, [0, 0.0, 0.172], [0.12, 0, 0])
    .build(r.hips);
  // lengan baju cendekia sangat lebar
  for (const arm of [r.armL, r.armR]) new PB().add(lathe([[0.05, 0.03], [0.08, -0.1], [0.13, -0.32], [0.16, -0.48]], 18), INK2, Z, Z, [1, 1, 0.9]).add(lathe([[0.155, -0.46], [0.165, -0.5]], 18), GOLD).build(arm);
  // kepala: tenang & bijak, sanggul + topi guan pernis hitam, kumis & janggut panjang
  const hd = animeSkull(new PB(), SKIN, false, 1.05);
  hd.add(sph(0.162, 24, 18), HAIR, [0, 0.04, -0.04], Z, [1.02, 1, 1.02])
    .add(sph(0.06, 14, 10), HAIR, [0, 0.19, -0.04])
    .add(box(0.16, 0.12, 0.18), BLACK, [0, 0.22, -0.04]).add(box(0.18, 0.02, 0.2), BLACK, [0, 0.165, -0.04])
    .add(cyl(0.006, 0.006, 0.34, 6), GOLD, [0, 0.22, -0.04], [0, 0, PI / 2]).add(sph(0.02, 8, 6), JADE, [0, 0.24, 0.06], Z, 1, "glow");
  for (const s of [-1, 1]) {
    hd.add(taper([[s * 0.02, -0.06, 0.15], [s * 0.06, -0.08, 0.145], [s * 0.08, -0.14, 0.13]], 0.008, 0.003, 8, 4), GREY);
    hd.add(plate([[-0.015, 0], [0.015, 0], [0.01, -0.22], [-0.01, -0.2]], 0.012, 0.004), HAIR, [s * 0.12, 0.02, 0.07], [0, s * 0.3, 0]);
  }
  hd.add(plate([[-0.035, 0], [0.035, 0], [0.025, -0.16], [0, -0.26], [-0.025, -0.16]], 0.02, 0.006), GREY, [0, -0.12, 0.125], [0.2, 0, 0]);
  hd.build(r.head);
  animeFace(new PB(), { eye: 0x2a2018, eye2: 0x8a6a40, lash: 0x0c0a0a, brow: GREY, sharp: 0.7, lip: 0x9a6a5a }).build(r.head);
  // panji komando merah (tangan kanan) & gulungan bambu (tangan kiri)
  const flag = grp(r.handR);
  const cloth1 = grp(flag, 0, 0, 1.25);
  {
    new PB().add(cyl(0.016, 0.016, 1.5, 8), 0x3a2014, [0, 0, 0.55], [PI / 2, 0, 0]).aim(cone(0.03, 0.12, 6), GOLD, [0, 0, 1.33], [0, 0, 1])
      .add(sph(0.03, 8, 6), GOLD, [0, 0, -0.2]).build(flag);
    new PB().add(sheet([[0, 0, 0], [0, 0.05, -0.5], [0, -0.5, -0.5], [0, -0.55, 0]]), RED).add(sheet([[0.003, -0.08, -0.12], [0.003, -0.08, -0.38], [0.003, -0.4, -0.38], [0.003, -0.4, -0.12]]), GOLD2, Z, Z, 1, "glow").build(cloth1);
  }
  const scroll = grp(r.handL, 0, -0.02, 0.05);
  {
    const pb = new PB();
    for (let i = 0; i < 9; i++) pb.add(box(0.026, 0.3, 0.008), i % 2 ? BAMBOO : BAMBOO2, [(i - 4) * 0.028, 0, 0.06 + Math.abs(i - 4) * 0.004]);
    pb.add(cyl(0.004, 0.004, 0.28, 4), RED, [0, 0.1, 0.07], [0, 0, PI / 2]).add(cyl(0.004, 0.004, 0.28, 4), RED, [0, -0.1, 0.07], [0, 0, PI / 2]);
    pb.build(scroll);
  }
  const aura = at(glowSprite(0x6ab0ff, 2.6, 0), 0, 1.2, 0); r.root.add(aura);
  outline(r.root, 150);
  const cast = caster(), move = mover();
  return {
    root: r.root, scale: 1.55,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack, ph = e.anim * 7;
      r.root.position.y = e.y;
      walk(r, m, ph, dt, 0);
      r.torso.rotation.x = ease(r.torso.rotation.x, 0.02 + 0.08 * m - (b && a === 3 ? 0.1 : 0), 8, dt);
      r.torso.rotation.y = ease(r.torso.rotation.y, b && a === 2 ? Math.sin(ct * 5) * 0.5 : Math.sin(t * 0.4) * 0.08, 7, dt);
      r.head.rotation.set(b ? -0.12 : -0.02 + Math.sin(t * 0.9) * 0.03, b ? 0 : Math.sin(t * 0.5) * 0.25, 0);
      // istirahat: panji tegak di samping, gulungan dibaca di depan dada
      let rx = -0.25 - Math.sin(ph) * 0.12 * m, rz = 0.12, lx = -1.1, lz = -0.15, fx = -1.3;
      if (b && a === 0) { rx = ct < 0.6 ? -2.9 : -1.6; rz = 0.05; fx = ct < 0.6 ? -0.2 : -1.0; }          // angkat panji → tebas ke depan: LEPAS!
      else if (b && a === 1) { rx = -1.55; rz = -0.1; fx = -0.1; lx = -0.5; }                            // panji menunjuk ke musuh: SERBU!
      else if (b && a === 2) { rx = -1.8 + Math.sin(ct * 9) * 0.7; rz = 0.4 + Math.sin(ct * 9) * 0.4; fx = -0.6; } // mengibas panji
      else if (b && a === 3) { const u = Math.abs(Math.sin(ct * 7)); rx = -2.4 + u * 1.2; lx = -2.4 + u * 1.2; lz = -0.2; fx = -0.9; } // genderang perang
      r.armR.rotation.x = ease(r.armR.rotation.x, rx, 10, dt); r.armR.rotation.z = ease(r.armR.rotation.z, rz, 10, dt);
      r.armL.rotation.x = ease(r.armL.rotation.x, lx, 10, dt); r.armL.rotation.z = ease(r.armL.rotation.z, lz, 10, dt);
      flag.rotation.x = ease(flag.rotation.x, fx + 1.3, 10, dt);
      cloth1.rotation.y = Math.sin(t * 3.2) * 0.25 + m * 0.3;
      scroll.visible = !(b && a === 3);
      (aura.material as THREE.SpriteMaterial).opacity = b ? 0.25 + Math.sin(t * 6) * 0.08 : 0.08;
    },
  };
}

// =====================================================================================
/** GUAN YU (Lantai 70) — Dewa Perang: wajah merah, JANGGUT PANJANG indah hingga dada, ikat kepala & jubah hijau di atas
 *  zirah emas-hijau, menunggang KELINCI MERAH (kuda merah darah) dan memegang GOLOK NAGA HIJAU BULAN SABIT.
 *  Kuda bersendi penuh (paha-betis-kuku), berderap, berdiri dua kaki sebelum melompat ke langit. */
export function guanYuHD(): BossRig {
  const SKIN = 0xc8664a, HAIR = 0x120e0c, GREEN = 0x1f6a3a, GREEN2 = 0x2f8a4e, DGREEN = 0x123e24, GOLD = 0xdcae44, GOLD2 = 0xffd870, STEEL = 0xd2dae2,
    HORSE = 0x9a2a16, HORSE2 = 0x6e1a0c, MANE = 0x2a0a06, HOOF = 0x1a1210, RED = 0xb8221c, LEATHER = 0x3a2416;
  const root = new THREE.Group();
  const rearPivot = grp(root, 0, 0.95, -0.75);                 // poros kaki belakang untuk berdiri dua kaki
  const horse = grp(rearPivot, 0, -0.95, 0.75);
  // ── badan kuda (lathe & elipsoid halus) ──
  const hb = new PB()
    .add(sph(0.42, 28, 20), HORSE, [0, 1.18, 0], Z, [0.86, 0.95, 2.1])
    .add(sph(0.4, 24, 18), HORSE, [0, 1.24, 0.68], Z, [0.9, 1.05, 1.0])
    .add(sph(0.42, 24, 18), HORSE, [0, 1.24, -0.7], Z, [1.0, 1.0, 1.05])
    .add(sph(0.3, 18, 14), HORSE2, [0, 0.96, 0.1], Z, [0.9, 0.6, 1.9])
    // pelana kulit, alas pelana hijau berpinggiran emas, sanggurdi
    .add(lathe([[0.38, 0], [0.4, 0.06], [0.36, 0.12]], 26, 0, TAU), LEATHER, [0, 1.52, -0.05], Z, [0.95, 1, 1.25])
    .add(box(0.3, 0.12, 0.08), LEATHER, [0, 1.66, 0.36]).add(box(0.34, 0.1, 0.06), LEATHER, [0, 1.62, -0.48])
    .add(cloth(0.95, 1.05, 0.55, 0.03, 0.05), GREEN, [0, 1.56, -0.05], [0, PI / 2, 0])
    .add(cloth(0.95, 1.05, 0.55, 0.03, 0.05), GREEN, [0, 1.56, -0.05], [0, -PI / 2, 0]);
  for (const s of [1, -1]) {
    hb.add(box(0.012, 0.06, 1.0), GOLD, [s * 0.39, 1.03, -0.05]).add(taper([[s * 0.36, 1.5, 0], [s * 0.4, 1.1, 0.02], [s * 0.4, 0.82, 0.02]], 0.008, 0.008, 6, 4), LEATHER)
      .add(lathe([[0.05, 0], [0.055, 0.02], [0.05, 0.05]], 10), GOLD, [s * 0.4, 0.78, 0.02], [0, 0, PI / 2]);
    for (let k = 0; k < 4; k++) hb.add(sph(0.03, 8, 6), GOLD2, [s * 0.38, 1.38 - k * 0.1, 0.62 + k * 0.03], Z, [0.4, 1, 1]);
  }
  // tali dada dengan lonceng & rumbai merah
  hb.add(lathe([[0.36, 0], [0.37, 0.05]], 24, -1.2, 2.4), RED, [0, 1.22, 0.78], [0.5, 0, 0], [1, 1, 0.7]).add(sph(0.06, 12, 10), GOLD, [0, 1.06, 1.06]);
  hb.build(horse);
  // leher & kepala
  const neck = grp(horse, 0, 1.4, 0.85);
  const np = new PB().add(taper([[0, -0.05, -0.05], [0, 0.25, 0.15], [0, 0.55, 0.38]], 0.27, 0.15, 14, 12), HORSE);
  for (let i = 0; i < 11; i++) { const u = i / 10; np.add(plate([[-0.03, 0], [0.03, 0], [0.02, -0.26], [-0.01, -0.3]], 0.03, 0.006), i % 2 ? MANE : 0x3a120a, [(i % 2 ? 0.04 : -0.04), 0.1 + u * 0.48, -0.1 + u * 0.3], [0.9, i % 2 ? 0.4 : -0.4, 0]); }
  np.build(neck);
  const head = grp(neck, 0, 0.6, 0.42);
  {
    const h = new PB().add(sph(0.16, 20, 16), HORSE, [0, 0, 0], Z, [0.82, 1.0, 1.1])
      .add(taper([[0, -0.02, 0.05], [0, -0.14, 0.26], [0, -0.24, 0.44]], 0.13, 0.085, 10, 12), HORSE)
      .add(sph(0.09, 14, 10), HORSE2, [0, -0.25, 0.46], Z, [1, 0.8, 0.9])
      // tali kekang emas-hijau, pelindung dahi
      .add(lathe([[0.13, 0], [0.135, 0.03]], 18), GOLD, [0, -0.1, 0.2], [1.25, 0, 0], [0.85, 1, 1])
      .add(plate([[-0.06, 0], [0.06, 0], [0.03, -0.2], [-0.03, -0.2]], 0.014, 0.004), GOLD, [0, 0.08, 0.16], [-0.9, 0, 0])
      .add(sph(0.025, 8, 6), 0x40e090, [0, 0.03, 0.2], Z, 1, "glow");
    for (const s of [1, -1]) h.aim(cone(0.045, 0.16, 8), HORSE, [s * 0.07, 0.15, -0.04], [s * 0.25, 1, -0.2])
      .add(sph(0.026, 10, 8), 0x140806, [s * 0.11, 0.02, 0.1]).add(sph(0.009, 6, 5), 0xffffff, [s * 0.125, 0.03, 0.115], Z, 1, "glow")
      .add(sph(0.018, 8, 6), 0x1a0606, [s * 0.04, -0.28, 0.54]);
    for (let i = 0; i < 5; i++) h.add(plate([[-0.02, 0], [0.02, 0], [0.015, -0.16], [0, -0.2]], 0.02, 0.005), MANE, [(i - 2) * 0.02, 0.15, 0.02], [-0.6 - i * 0.1, 0, (i - 2) * 0.2]);
    h.build(head);
  }
  // kaki bersendi: paha → betis → kuku
  const legs = ([[1, true], [-1, true], [1, false], [-1, false]] as const).map(([s, front]) => {
    const hip = grp(horse, s * 0.22, 1.08, front ? 0.72 : -0.74);
    const up = new PB().add(sph(front ? 0.17 : 0.22, 14, 10), HORSE, [0, -0.05, front ? 0 : -0.04], Z, [0.85, 1.4, 1.1])
      .add(taper([[0, -0.1, 0], [0, -0.3, front ? 0.02 : -0.06], [0, -0.5, front ? 0.0 : -0.1]], front ? 0.13 : 0.15, 0.075, 10, 10), HORSE);
    up.build(hip);
    const knee = grp(hip, 0, -0.5, front ? 0 : -0.1);
    const kp = new PB().add(sph(0.075, 10, 8), HORSE2).add(taper([[0, 0, 0], [0, -0.2, 0.01], [0, -0.4, 0.03]], 0.06, 0.05, 8, 8), HORSE2)
      .add(sph(0.06, 8, 6), MANE, [0, -0.4, 0.03], Z, [1.2, 0.9, 1.3])
      .add(cyl(0.065, 0.075, 0.09, 12), HOOF, [0, -0.47, 0.04]);
    kp.build(knee);
    return { hip, knee, s, front };
  });
  const tail = grp(horse, 0, 1.36, -1.08);
  {
    const tp = new PB().add(sph(0.06, 10, 8), HORSE2);
    for (let i = 0; i < 7; i++) { const sx = (i - 3) * 0.022; tp.add(taper([[sx, 0, 0], [sx * 2, -0.25, -0.22], [sx * 3, -0.65, -0.3], [sx * 3.5, -0.95, -0.22]], 0.035, 0.008, 12, 6), i % 2 ? MANE : 0x3a120a); }
    tp.build(tail);
  }
  // ── penunggang: tubuh anime HD yang sama dengan hero ──
  const r = human({ skin: SKIN, top: GREEN, arm: DGREEN, hand: SKIN, leg: DGREEN, boot: 0x1a1a14, w: 1.22 }, 0.19);
  r.root.position.set(0, 0.72, -0.05);
  horse.add(r.root);
  const tpb = new PB().add(lathe([[0.13, 0.02], [0.15, 0.18], [0.18, 0.32], [0.185, 0.42], [0.13, 0.47]], 28), GOLD, Z, Z, [1, 1, 0.8]);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 14; i++) { const aa = (i / 14) * TAU + row * 0.22; tpb.add(box(0.052, 0.048, 0.014), row % 2 ? GREEN2 : GOLD, [Math.sin(aa) * 0.17, 0.12 + row * 0.058, Math.cos(aa) * 0.136], [0.08, aa, 0]); }
  tpb.add(lathe([[0.155, 0.0], [0.16, 0.08]], 28), DGREEN, Z, Z, [1, 1, 0.82]).add(sph(0.07, 14, 12), GOLD2, [0, 0.04, 0.135], Z, [1.2, 1, 0.5]);
  for (const s of [1, -1]) {
    tpb.add(sph(0.1, 16, 12), GOLD, [s * 0.23, 0.42, 0], Z, [1.1, 0.7, 1.1]);
    for (let k = 0; k < 3; k++) tpb.add(plate([[-0.085, 0], [0.085, 0], [0.095, -0.07], [-0.095, -0.07]], 0.014, 0.004), k % 2 ? GREEN2 : GOLD, [s * (0.24 + k * 0.012), 0.36 - k * 0.05, 0], [0, s * PI / 2, s * (0.45 + k * 0.1)]);
  }
  tpb.build(r.torso);
  new PB().add(lathe([[0.15, 0.03], [0.2, -0.16], [0.27, -0.5]], 28, 0.5, TAU - 1.0), GREEN, Z, Z, [1, 1, 0.9]).add(lathe([[0.265, -0.47], [0.275, -0.52]], 28, 0.5, TAU - 1.0), GOLD).build(r.hips);
  const cape = grp(r.torso, 0, 0.45, -0.15);
  new PB().add(cloth(0.42, 0.66, 1.3, -0.06, -0.14), GREEN2, Z, [0.1, PI, 0]).add(cloth(0.42, 0.66, 0.05, -0.06, -0.14), GOLD, [0, -1.27, 0.02], [0.1, PI, 0]).build(cape);
  const hd = animeSkull(new PB(), SKIN, false, 1.1);
  hd.add(sph(0.162, 24, 18), HAIR, [0, 0.04, -0.045], Z, [1.03, 1, 1.03])
    // ikat kepala/tutup kepala hijau (futou) dengan simpul & ekor kain
    .add(sph(0.168, 24, 16), GREEN, [0, 0.07, -0.04], Z, [1.04, 0.85, 1.04])
    .add(lathe([[0.17, 0.0], [0.172, 0.04]], 24), GOLD, [0, 0.02, -0.04])
    .add(sph(0.03, 10, 8), 0x40e090, [0, 0.07, 0.125], Z, 1, "glow");
  // janggut panjang terkenal (meimei gong): beberapa helai panjang sampai dada + kumis
  for (let i = 0; i < 7; i++) { const sx = (i - 3) * 0.02; hd.add(taper([[sx, -0.1, 0.11], [sx * 1.2, -0.25, 0.14], [sx * 0.9, -0.45, 0.14], [sx * 0.4, -0.62, 0.11]], 0.022, 0.006, 12, 6), HAIR); }
  for (const s of [-1, 1]) hd.add(taper([[s * 0.01, -0.06, 0.15], [s * 0.06, -0.075, 0.145], [s * 0.1, -0.13, 0.12]], 0.01, 0.003, 8, 4), HAIR);
  hd.build(r.head);
  animeFace(new PB(), { eye: 0x1a120e, eye2: 0x6a3a1a, lash: 0x0c0a0a, brow: HAIR, sharp: 1, lip: 0x8a3a2a }).build(r.head);
  const scarf = grp(r.head, 0, 0.1, -0.16);
  new PB().add(cloth(0.06, 0.08, 0.5, 0.01, 0), GREEN, [0.04, 0, 0], [0.2, PI, 0.1]).add(cloth(0.06, 0.08, 0.45, 0.01, 0), GREEN2, [-0.04, 0, 0], [0.2, PI, -0.1]).build(scarf);
  // Golok Naga Hijau Bulan Sabit (Qinglong Yanyue Dao)
  const glaive = grp(r.handR);
  {
    const pb = new PB();
    pb.add(cyl(0.028, 0.028, 2.7, 10), 0x3a1a10, [0, 0, 0.45], [PI / 2, 0, 0])
      .add(cyl(0.042, 0.042, 0.12, 12), GOLD, [0, 0, 1.78], [PI / 2, 0, 0])
      .add(plate([[0, 0], [0.12, 0.05], [0.24, 0.3], [0.28, 0.62], [0.2, 0.95], [0.05, 1.12], [0.02, 0.8], [0.0, 0.3]], 0.022, 0.006), STEEL, [0, 0, 1.82], [PI / 2, 0, PI / 2])
      .add(taper([[0, -0.06, 1.9], [0, -0.15, 2.2], [0, -0.16, 2.5], [0, -0.08, 2.75]], 0.016, 0.006, 12, 5), 0x40e090, Z, Z, 1, "glow")
      .add(plate([[0, 0], [0.06, 0.04], [0.04, 0.16], [-0.02, 0.1]], 0.02, 0.005), GOLD, [0, 0.03, 1.84], [PI / 2, 0, -PI / 2]);
    for (let i = 0; i < 6; i++) { const aa = (i / 6) * TAU; pb.aim(cone(0.022, 0.24, 4), RED, [Math.cos(aa) * 0.03, Math.sin(aa) * 0.03, 1.72], [Math.cos(aa) * 0.4, Math.sin(aa) * 0.4 - 0.8, -0.4]); }
    pb.aim(cone(0.04, 0.18, 6), GOLD, [0, 0, -0.92], [0, 0, -1]);
    pb.build(glaive);
  }
  const aura = at(glowSprite(0x40e090, 4.2, 0), 0, 1.8, 0); root.add(aura);
  outline(root, 150);
  const cast = caster(), move = mover();
  let rear = 0, gaitPh = 0;
  return {
    root, scale: 1.6,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack;
      const charging = !!e.mv && e.mv.h === 0, airborne = e.y > 0.4;
      const gallop = airborne ? 0 : Math.max(Math.min(1.4, m), charging ? 1.6 : 0);
      gaitPh += dt * (3 + gallop * 6.5);
      const ph = gaitPh;
      rear = ease(rear, b && a === 1 && !airborne && ct < 0.35 ? 1 : 0, 7, dt);
      root.position.y = e.y;
      rearPivot.rotation.x = -rear * 0.6 + (airborne ? -0.25 : 0);
      horse.position.y = -0.95 + Math.max(0, Math.sin(ph * 2)) * 0.12 * gallop + Math.sin(t * 1.6) * 0.01;
      horse.rotation.x = Math.sin(ph * 2 + 0.6) * 0.05 * gallop;
      neck.rotation.x = 0.1 + (charging ? 0.35 : 0) + Math.sin(ph * 2) * 0.12 * gallop - rear * 0.35 + Math.sin(t * 1.3) * 0.03;
      head.rotation.x = 0.55 + Math.sin(t * 1.7) * 0.05 + (charging ? 0.2 : 0);
      tail.rotation.x = -0.15 - gallop * 0.45 + Math.sin(t * 3 + 1) * 0.12;
      tail.rotation.y = Math.sin(t * 2.2) * 0.2;
      for (const { hip, knee, s, front } of legs) {
        if (airborne) { hip.rotation.x = front ? -0.9 : 0.8; knee.rotation.x = front ? 1.5 : -0.6; continue; }   // kaki terlipat saat melayang
        if (front && rear > 0.05) { hip.rotation.x = -1.2 * rear + Math.sin(t * 10 + s) * 0.3 * rear; knee.rotation.x = 1.4 * rear; continue; }
        const off = (front ? 0 : PI * 0.9) + (s > 0 ? 0 : 0.5), sw = Math.sin(ph + off);
        const idle = gallop < 0.05 ? Math.sin(t * 0.8 + off) * 0.03 : 0;
        hip.rotation.x = sw * 0.55 * gallop + idle + (front ? 0 : rear * 0.5);
        knee.rotation.x = front ? Math.max(0, -Math.cos(ph + off)) * 1.1 * gallop : -Math.max(0, Math.cos(ph + off)) * 0.8 * gallop;
      }
      // penunggang duduk: paha mengapit pelana, tubuh mengikuti irama derap
      r.legL.rotation.set(-0.55, 0, 0.5); r.legR.rotation.set(-0.55, 0, -0.5);
      r.hips.position.y = 0.92 + Math.max(0, Math.sin(ph * 2 + 1)) * 0.05 * gallop;
      r.torso.rotation.x = ease(r.torso.rotation.x, 0.05 + gallop * 0.12 + (charging ? 0.25 : 0) - rear * 0.25, 9, dt);
      r.torso.rotation.y = ease(r.torso.rotation.y, b && a === 2 ? (ct < 0.8 ? -1.0 : ct < 1.0 ? 1.0 : ct < 1.6 ? -1.0 : 0.3) : b && a === 3 ? Math.sin(ct * 12) * 0.9 : 0, 10, dt);
      r.head.rotation.set(-0.05, Math.sin(t * 0.5) * 0.12, 0);
      let rx = -0.6 - Math.sin(ph) * 0.08 * gallop, rz = 0.2, lx = -0.9, lz = -0.25, gx = 0;
      if (charging) { rx = -1.3; rz = 0.05; lx = -1.2; gx = 0.35; }                                          // golok diturunkan, menerjang
      else if (b && a === 1) { rx = airborne ? -3.0 : -2.6; lx = -2.4; rz = 0.1; lz = -0.1; }                 // golok diangkat ke langit
      else if (b && a === 2) { rx = -1.4; rz = 1.0; lx = -1.3; lz = -0.6; }                                   // sapuan bulan sabit
      else if (b && a === 3) { const u = (ct % 0.5) / 0.5; rx = -2.6 + u * 2.2; lx = -2.4 + u * 2.0; rz = 0.2; }
      r.armR.rotation.x = ease(r.armR.rotation.x, rx, 12, dt); r.armR.rotation.z = ease(r.armR.rotation.z, rz, 12, dt);
      r.armL.rotation.x = ease(r.armL.rotation.x, lx, 12, dt); r.armL.rotation.z = ease(r.armL.rotation.z, lz, 12, dt);
      glaive.rotation.x = ease(glaive.rotation.x, gx, 10, dt);
      cape.rotation.x = 0.15 + gallop * 0.55 + (airborne ? 0.6 : 0) + Math.sin(t * 2.5) * 0.06;
      scarf.rotation.x = 0.3 + gallop * 0.5 + Math.sin(t * 4) * 0.1;
      (aura.material as THREE.SpriteMaterial).opacity = (b && a === 1) || airborne ? 0.4 + Math.sin(t * 9) * 0.1 : e.hp < e.maxHp * 0.5 ? 0.18 : 0;
    },
  };
}