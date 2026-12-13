// REGION BARU — BOSS HD NUSANTARA (Lantai 21-30) & JEPANG (Lantai 31-40).
//  Nusantara: mini/elite Nyi Roro Kidul · Gatotkaca · Calon Arang · Lembu Sura, WORLD BOSS Mahapatih Gajah Mada (Lantai 30)
//  Jepang   : mini/elite Tamamo-no-Mae · Susanoo · Ibaraki-Doji · Yamata-no-Orochi, WORLD BOSS Oda Nobunaga (Lantai 40)
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, cyl, glowSprite, outline, sph, tor, type V3 } from "./builders";
import { animeBody, animeFace, animeSkull, cloth, lathe, plate, taper } from "./heroKit";
import type { BossRig } from "./bosses";
import { GAJAH, ODA } from "../rules";

const PI = Math.PI, TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const grp = (p: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const ease = (v: number, w: number, k: number, dt: number) => v + (w - v) * (1 - Math.exp(-k * dt));
const busy = (e: Enemy) => e.wind > 0 && e.freezeT <= 0;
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
  return { root, lift, hips, torso, head, armL, armR, legL, legR, handR, handL, st: { m: 0, ph: 0, t: 0 } };
}
type Rig = ReturnType<typeof human>;
function walk(r: Rig, m: number, ph: number, dt: number, stance = 0) {
  const sw = Math.sin(ph);
  r.legL.rotation.x = ease(r.legL.rotation.x, -sw * 0.7 * m - stance * 0.35, 14, dt);
  r.legR.rotation.x = ease(r.legR.rotation.x, sw * 0.7 * m + stance * 0.1, 14, dt);
  r.legL.rotation.z = ease(r.legL.rotation.z, stance * 0.22, 10, dt);
  r.legR.rotation.z = ease(r.legR.rotation.z, -stance * 0.22, 10, dt);
  r.hips.position.y = 0.92 - stance * 0.1 + Math.abs(sw) * 0.04 * m;
  // REVISI HD: bobot tubuh hidup — pinggul bergoyang, badan condong saat berlari, napas saat diam.
  r.st.m = m; r.st.ph = ph; r.st.t += dt;
  r.hips.rotation.y = ease(r.hips.rotation.y, sw * 0.14 * m, 10, dt);
  r.hips.rotation.z = ease(r.hips.rotation.z, Math.cos(ph) * 0.05 * m, 10, dt);
  r.torso.rotation.x = ease(r.torso.rotation.x, 0.1 * Math.min(1, m) + stance * 0.12, 8, dt);
  const br = 1 + Math.sin(r.st.t * 1.7) * 0.012 * (1 - Math.min(1, m));
  r.torso.scale.set(br, 1 + (br - 1) * 0.6, br);
}
function arms(r: Rig, dt: number, rx: number, rz: number, lx: number, lz: number, k = 10) {
  r.armR.rotation.x = ease(r.armR.rotation.x, rx, k, dt); r.armR.rotation.z = ease(r.armR.rotation.z, rz, k, dt);
  r.armL.rotation.x = ease(r.armL.rotation.x, lx, k, dt); r.armL.rotation.z = ease(r.armL.rotation.z, lz, k, dt);
}
function head(r: Rig, skin: number, hair: number, eye: number, o: { female?: boolean; long?: boolean; beard?: boolean; sharp?: number } = {}) {
  const hd = animeSkull(new PB(), skin, false, o.female ? 0.95 : 1.05);
  hd.add(sph(0.162, 24, 18), hair, [0, 0.04, -0.04], Z, [1.03, 1, 1.03]);
  if (o.long) for (const s of [-1, 1, 0]) hd.add(taper([[s * 0.11, 0.02, -0.07], [s * 0.15, -0.3, -0.1], [s * 0.12, -0.62, -0.12]], 0.055, 0.02, 10, 8), hair);
  if (o.beard) { hd.add(box(0.13, 0.014, 0.02), hair, [0, -0.05, 0.14]); for (let i = 0; i < 5; i++) hd.add(sph(0.022, 8, 6), hair, [(i - 2) * 0.03, -0.11 - Math.abs(i - 2) * -0.01, 0.12]); }
  hd.build(r.head);
  animeFace(new PB(), { eye, eye2: 0x6a4020, lash: 0x0c0806, brow: hair, sharp: o.sharp ?? (o.female ? 0.4 : 0.85), female: !!o.female, lip: o.female ? 0xb04a4a : 0x8a4a3a }).build(r.head);
}
/** Jarik/kain batik bermotif parang + sabuk emas (Nusantara). */
function jarik(hips: THREE.Object3D, col: number, motif: number, gold: number, len = 0.6) {
  const pb = new PB().add(lathe([[0.14, 0.06], [0.17, -0.12], [0.2, -len * 0.6], [0.22, -len]], 30), col, Z, Z, [1, 1, 0.9])
    .add(lathe([[0.15, 0.03], [0.152, 0.1]], 30), gold, Z, Z, [1, 1, 0.9]);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; pb.add(box(0.035, 0.07, 0.006), motif, [Math.sin(a) * (0.18 + r * 0.012), -0.1 - r * 0.12, Math.cos(a) * (0.16 + r * 0.011)], [0, a, PI / 4]); }
  pb.add(cloth(0.12, 0.14, len * 0.95, 0, 0), gold, [0, 0.0, 0.16], [0.05, 0, 0]).build(hips);
}
/** Keris pusaka berluk 7 sepanjang +Z, warangka gagang kayu. */
function keris(pb: PB, len: number, blade = 0xbfc4cc, glow = 0) {
  for (let i = 0; i < 9; i++) pb.add(box(0.04, 0.014, len / 8.5), blade, [Math.sin(i * 1.3) * 0.018, 0, 0.08 + i * (len / 9)], Z, 1);
  pb.add(cone(0.02, 0.08, 6), blade, [0, 0, 0.08 + len], [PI / 2, 0, 0]).add(box(0.12, 0.035, 0.05), 0xe0b040, [0, 0, 0.05], [0, 0, 0.2]).add(cyl(0.022, 0.018, 0.13, 8), 0x5a3a20, [0, 0, -0.04], [PI / 2, 0.5, 0]);
  if (glow) pb.add(box(0.05, 0.02, len), glow, [0, 0, 0.08 + len / 2], Z, [0.5, 0.5, 1], "glow");
}
/** Katana sepanjang +Z dengan tsuba bundar. */
function katana(pb: PB, len: number, blade = 0xe4e8ee, glow = 0) {
  pb.add(taper([[0, 0, 0.08], [0, 0.02, 0.08 + len * 0.5], [0, 0.07, 0.08 + len]], 0.03, 0.008, 14, 4), blade, Z, Z, [0.45, 1, 1])
    .add(cyl(0.055, 0.055, 0.014, 16), 0x1a1612, [0, 0, 0.07], [PI / 2, 0, 0]).add(cyl(0.02, 0.02, 0.28, 8), 0x1a1a1e, [0, 0, -0.07], [PI / 2, 0, 0]);
  if (glow) pb.add(taper([[0, 0, 0.1], [0, 0.02, 0.08 + len * 0.5], [0, 0.07, 0.08 + len]], 0.04, 0.012, 14, 4), glow, Z, Z, [0.6, 1.3, 1], "glow");
}
function aura(root: THREE.Object3D, col: number, s: number, y = 1.2) { const a = glowSprite(col, s, 0); a.position.set(0, y, 0); root.add(a); return a.material as THREE.SpriteMaterial; }
/** Pose umum serangan untuk rig humanoid. */
function genericAttack(r: Rig, e: Enemy, ct: number, dt: number, style: "slash" | "cast" | "thrust" | "smash") {
  const b = busy(e);
  // REVISI HD: lengan berayun berlawanan kaki saat berjalan + gerak napas halus (dulu kaku diam).
  const sw = Math.sin(r.st.ph) * Math.min(1.2, r.st.m), idle = Math.sin(r.st.t * 1.7) * 0.05;
  let rx = -0.22 + sw * 0.6 + idle, rz = 0.14 + idle * 0.5, lx = -0.22 - sw * 0.6 + idle, lz = -0.14 - idle * 0.5;
  if (b) {
    // ancang-ancang lambat (0-60%) → hentakan cepat (60-80%) → follow-through, bukan kedip kotak.
    const u = (ct % 0.7) / 0.7, swing = u < 0.6;
    if (style === "slash") { rx = swing ? -2.6 : -0.6; rz = swing ? 0.5 : -0.4; lx = -0.6; }
    else if (style === "cast") { rx = -2.2; lx = -2.2; rz = 0.4; lz = -0.4; }
    else if (style === "thrust") { rx = -1.55; rz = 0.05; lx = -1.2; lz = -0.3; }
    else { rx = swing ? -2.9 : -0.4; lx = swing ? -2.9 : -0.4; rz = 0.2; lz = -0.2; }
  }
  arms(r, dt, rx, rz, lx, lz, b ? (ct % 0.7 < 0.42 ? 7 : 20) : 9);
  r.torso.rotation.y = ease(r.torso.rotation.y, b && (style === "slash" || style === "smash") ? ((ct % 0.7) < 0.42 ? 0.55 : -0.45) : -sw * 0.12, b ? 11 : 7, dt);
}

// ══════════════════════════════ WORLD BOSS: MAHAPATIH GAJAH MADA ══════════════════════════════
/** Panglima Majapahit — zirah emas-merah, kelat bahu & mahkota jamang emas, kain dodot batik, gada berhias api surya.
 *  Keris pusaka tersarung di pinggang (dicabut saat Tikaman Keris Pusaka). */
export function gajahMadaHD(): BossRig {
  const SKIN = 0xa8724a, HAIR = 0x120c08, GOLD = 0xe2b33c, GOLD2 = 0xffd870, RED = 0x9a1f1f, RED2 = 0x6a1414, BATIK = 0x4a2e18, SUN = 0xffa030;
  const r = human({ skin: SKIN, top: SKIN, arm: SKIN, hand: SKIN, leg: SKIN, boot: 0x3a2414, w: 1.3 }, 0.2);
  // zirah dada emas berukir + pelat perut merah + kalung susun tiga + selempang
  const tp = new PB().add(lathe([[0.165, 0.1], [0.19, 0.24], [0.2, 0.38], [0.165, 0.47]], 30), GOLD, Z, Z, [1.05, 1, 0.85])
    .add(lathe([[0.16, -0.02], [0.17, 0.12]], 30), RED, Z, Z, [1.05, 1, 0.85]);
  for (let k = 0; k < 3; k++) tp.add(tor(0.13 + k * 0.03, 0.014, PI, 24), k % 2 ? GOLD2 : GOLD, [0, 0.5 - k * 0.035, 0.05], [PI * 0.55, 0, 0]);
  tp.add(sph(0.06, 14, 10), SUN, [0, 0.3, 0.17], Z, [1, 1, 0.4], "glow");
  for (let i = 0; i < 12; i++) tp.add(plate([[-0.01, 0], [0.01, 0], [0, 0.07]], 0.008, 0.002), GOLD2, [0, 0.3, 0.17], [0, 0, (i / 12) * TAU]);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) tp.add(plate([[-0.1, 0], [0.1, 0], [0.11, -0.085], [-0.11, -0.085]], 0.018, 0.005), k === 1 ? RED : GOLD, [s * (0.22 + k * 0.03), 0.47 - k * 0.055, 0], [0, s * PI / 2, s * (0.5 + k * 0.12)]);
  tp.add(cloth(0.46, 0.72, 1.3, -0.07, -0.14), RED2, [0, 0.47, -0.17], [0.07, PI, 0]).add(cloth(0.42, 0.66, 1.24, -0.06, -0.12), RED, [0, 0.46, -0.18], [0.07, PI, 0]);
  tp.add(box(0.07, 0.66, 0.02), GOLD, [0.03, 0.22, 0.17], [0, 0, 0.62]).build(r.torso);
  for (const arm of [r.armL, r.armR]) new PB().add(tor(0.075, 0.018, TAU, 18), GOLD, [0, -0.12, 0], [PI / 2, 0, 0]).add(tor(0.06, 0.016, TAU, 18), GOLD2, [0, -0.52, 0.01], [PI / 2, 0, 0]).build(arm);
  jarik(r.hips, BATIK, 0x8a5a2a, GOLD, 0.66);
  head(r, SKIN, HAIR, 0x2a1408, { beard: true, sharp: 1 });
  // mahkota jamang emas dengan sumping & garuda kecil di depan
  const cr = new PB().add(lathe([[0.17, 0], [0.175, 0.06], [0.16, 0.1]], 30), GOLD, [0, 0.07, -0.01]);
  for (let i = 0; i < 9; i++) { const a = -PI * 0.5 + (i / 8) * PI; cr.add(cone(i === 4 ? 0.04 : 0.025, i === 4 ? 0.2 : 0.11, 4), GOLD2, [Math.sin(a) * 0.17, 0.2 + (i === 4 ? 0.05 : 0), Math.cos(a) * 0.17]); }
  for (const s of [-1, 1]) cr.add(plate([[0, 0], [0.08, 0.04], [0.1, -0.06], [0.02, -0.08]], 0.012, 0.004), GOLD, [s * 0.16, 0.06, -0.02], [0, s * PI / 2, 0]);
  cr.add(sph(0.025, 10, 8), 0xe03a2a, [0, 0.13, 0.17], Z, 1, "glow").build(r.head);
  // GADA berhias api surya di tangan kanan
  const mace = grp(r.handR);
  { const pb = new PB().add(cyl(0.028, 0.028, 1.1, 10), 0x3a2414, [0, 0, 0.45], [PI / 2, 0, 0]).add(cyl(0.04, 0.04, 0.06, 12), GOLD, [0, 0, 0.0], [PI / 2, 0, 0])
      .add(lathe([[0, 0], [0.1, 0.05], [0.14, 0.2], [0.12, 0.34], [0, 0.42]], 20), GOLD, [0, 0, 0.95], [PI / 2, 0, 0]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; pb.add(cone(0.03, 0.12, 5), GOLD2, [Math.cos(a) * 0.13, Math.sin(a) * 0.13, 1.15], [0, PI / 2, a], 1); }
    pb.add(sph(0.09, 14, 10), SUN, [0, 0, 1.15], Z, 1, "glow").build(mace); }
  const flame = glowSprite(SUN, 1.1, 0); flame.position.set(0, 0, 1.15); mace.add(flame);
  // keris di pinggang (warangka) + keris di tangan kiri (tampil saat skill 7)
  new PB().add(plate([[-0.05, 0], [0.12, 0.02], [0.12, -0.03], [-0.05, -0.02]], 0.03, 0.006), 0x6a4020, [0.16, 0.0, 0.08], [0, 0.3, -0.9]).build(r.hips);
  const kerisL = grp(r.handL); { const pb = new PB(); keris(pb, 0.52, 0xcfd4dc, 0xffcf60); pb.build(kerisL); }
  const am = aura(r.root, 0xd89a40, 3.6, 1.4);
  // REVISI: elemen TANAH — bongkah batu & debu emas mengorbit saat Gajah Mada mengeluarkan jurus.
  const rocks = grp(r.root, 0, 1.1, 0);
  { const pb = new PB();
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; pb.add(sph(0.09 + (i % 3) * 0.035, 6, 4), i % 2 ? 0x6e5236 : 0x8a6a44, [Math.cos(a) * 1.05, Math.sin(i * 1.7) * 0.35, Math.sin(a) * 1.05], [i, i * 2, 0], [1.2, 0.8, 1]); }
    for (let i = 0; i < 7; i++) { const a = (i / 7 + 0.07) * TAU; pb.add(sph(0.035, 6, 4), 0xffc860, [Math.cos(a) * 1.2, Math.sin(i * 2.3) * 0.4, Math.sin(a) * 1.2], Z, 1, "glow"); }
    pb.build(rocks); }
  let rk = 0;
  outline(r.root, 150);
  const cast = caster(), move = mover();
  return {
    root: r.root, scale: GAJAH.modelScale,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack;
      r.root.position.y = e.y;
      walk(r, m, e.anim * 7, dt, b && (a === 1 || a === 3 || a === 8) ? 1 : 0);
      genericAttack(r, e, ct, dt, a === 7 || a === 13 ? "thrust" : a === 2 || a === 5 || a === 8 || a === 11 ? "cast" : a === 3 || a === 4 || a === 9 || a === 10 || a === 12 || a === 14 ? "smash" : "slash");
      if (b && (a === 7 || a === 13)) arms(r, dt, -0.4, 0.2, -1.6, -0.05, 16);
      kerisL.visible = b && (a === 7 || a === 13 || e.phase === 3);
      r.head.rotation.set(-0.03 + Math.sin(t * 0.8) * 0.03, Math.sin(t * 0.4) * 0.1, 0);
      flame.scale.setScalar(1 + Math.sin(t * 9) * 0.12 + (b ? 0.5 : 0));
      am.opacity = b ? (a === 8 ? 0.55 : 0.28) + Math.sin(t * 6) * 0.06 : 0.1;
      rk = ease(rk, b || e.phase >= 2 ? 1 : 0, 4, dt);
      rocks.visible = rk > 0.02; rocks.scale.setScalar(0.4 + rk * 0.6); rocks.rotation.y += dt * (0.8 + (b ? 1.6 : 0));
      rocks.position.y = 1.1 + Math.sin(t * 1.3) * 0.12;
    },
  };
}

// ══════════════════════════════ WORLD BOSS: ODA NOBUNAGA ══════════════════════════════
/** Raja Iblis Keenam — helm kabuto bertanduk emas, zirah hitam-merah berlis emas, jubah merah bersulam mon Oda,
 *  katana di kanan & tanegashima (senapan) di punggung; aura api ungu-merah. */
export function odaNobunagaHD(): BossRig {
  const SKIN = 0xe0b896, HAIR = 0x0e0a08, BLACK = 0x18161a, LACQ = 0x2a2026, RED = 0xa01818, RED2 = 0x6a0e0e, GOLD = 0xe0aa40, GOLD2 = 0xffd870, FIRE = 0xff3a2a;
  const r = human({ skin: SKIN, top: BLACK, arm: BLACK, hand: 0x1a1a1a, leg: BLACK, boot: 0x141414, w: 1.22 }, 0.19);
  const tp = new PB();
  for (let k = 0; k < 6; k++) tp.add(lathe([[0.17 + k * 0.004, 0.06 + k * 0.07], [0.175 + k * 0.004, 0.12 + k * 0.07]], 30), k % 2 ? RED : LACQ, Z, Z, [1.06, 1, 0.86]);
  tp.add(lathe([[0.165, 0.42], [0.14, 0.5]], 30), GOLD, Z, Z, [1.05, 1, 0.85]);
  // sode (pelat bahu) besar berlapis
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) tp.add(box(0.2, 0.06, 0.2), k % 2 ? RED : BLACK, [s * (0.26 + k * 0.01), 0.48 - k * 0.065, 0], [0, 0, s * 0.35]);
  // jubah merah panjang bersulam mon Oda (bunga 5 kelopak)
  tp.add(cloth(0.5, 0.95, 1.55, -0.08, -0.18), RED, [0, 0.48, -0.19], [0.06, PI, 0]).add(cloth(0.46, 0.9, 1.5, -0.07, -0.16), RED2, [0, 0.47, -0.18], [0.06, PI, 0]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; tp.add(sph(0.045, 10, 8), GOLD, [Math.sin(a) * 0.06, 0.05 + Math.cos(a) * 0.06, -0.33], Z, [1, 1, 0.3]); }
  tp.add(sph(0.03, 8, 6), GOLD2, [0, 0.05, -0.335], Z, [1, 1, 0.3]);
  // tanegashima di punggung
  tp.add(cyl(0.022, 0.022, 1.0, 8), 0x2a2a2e, [0.08, 0.2, -0.24], [0, 0, 0.6]).add(box(0.05, 0.08, 0.36), 0x4a3020, [-0.12, -0.08, -0.24], [0, 0, 0.6]);
  tp.build(r.torso);
  // kusazuri (rok pelat) + hakama
  { const pb = new PB().add(lathe([[0.15, 0.04], [0.2, -0.2], [0.26, -0.7]], 30), BLACK, Z, Z, [1, 1, 0.9]);
    for (let i = 0; i < 8; i++) { const a = -PI * 0.8 + (i / 7) * PI * 1.6; for (let k = 0; k < 3; k++) pb.add(box(0.12, 0.09, 0.02), k % 2 ? RED : LACQ, [Math.sin(a) * (0.2 + k * 0.02), -0.06 - k * 0.1, Math.cos(a) * (0.17 + k * 0.02)], [0.12, a, 0]); }
    pb.add(cyl(0.03, 0.026, 1.1, 10), 0x141014, [0.2, -0.15, 0.05], [1.2, 0, -0.25]).add(tor(0.032, 0.008, TAU, 12), GOLD, [0.2, -0.04, -0.15], [1.2 + PI / 2, 0, -0.25]);
    for (let i = 0; i < 6; i++) pb.add(box(0.38, 0.008, 0.006), GOLD, [0, -0.08 - i * 0.1, 0.205 + i * 0.012], [0.12, 0, 0]);
    pb.build(r.hips); }
  for (const arm of [r.armL, r.armR]) new PB().add(lathe([[0.065, -0.2], [0.07, -0.5]], 16), LACQ, Z).add(tor(0.068, 0.012, TAU, 16), GOLD, [0, -0.5, 0], [PI / 2, 0, 0]).build(arm);
  head(r, SKIN, HAIR, 0x5a0a0a, { beard: true, sharp: 1 });
  // kabuto hitam + kuwagata (tanduk) emas besar + menpō
  const hb = new PB().add(sph(0.18, 22, 14), BLACK, [0, 0.08, -0.01], Z, [1.05, 0.85, 1.05]).add(lathe([[0.27, -0.02], [0.2, 0.06]], 30), BLACK, [0, 0.0, -0.02]);
  for (let k = 0; k < 3; k++) hb.add(lathe([[0.22 + k * 0.025, -0.04 - k * 0.05], [0.24 + k * 0.025, -0.09 - k * 0.05]], 30, -PI * 0.75, PI * 1.5), k % 2 ? RED : LACQ, [0, 0, -0.02]);
  // REVISI (referensi): maedate bulan sabit emas besar di depan kabuto + fukigaeshi berlis emas
  hb.add(tor(0.3, 0.028, PI * 1.05, 40), GOLD2, [0, 0.42, 0.16], [0, 0, PI - PI * 0.025], [1, 1, 0.55]);
  hb.add(tor(0.29, 0.012, PI * 1.0, 40), GOLD, [0, 0.42, 0.175], [0, 0, PI], [1, 1, 0.5]);
  for (const s of [-1, 1]) hb.add(plate([[0, 0], [0.12, 0.03], [0.13, -0.08], [0.01, -0.07]], 0.014, 0.004), LACQ, [s * 0.2, 0.05, 0.08], [0, s * 1.1, 0]).add(box(0.12, 0.012, 0.012), GOLD, [s * 0.24, 0.07, 0.11], [0, s * 1.1, 0]);
  hb.add(sph(0.04, 12, 8), GOLD, [0, 0.15, 0.18], Z, [1, 1, 0.5]).add(box(0.17, 0.08, 0.04), BLACK, [0, -0.08, 0.14]);
  for (const s of [-1, 1]) hb.add(box(0.035, 0.012, 0.01), FIRE, [s * 0.05, 0.0, 0.16], Z, 1, "glow");
  hb.build(r.head);
  const blade = grp(r.handR); { const pb = new PB(); katana(pb, 1.15, 0xe4e8ee, 0xff5040); pb.build(blade); }
  const gun = grp(r.handL); new PB().add(cyl(0.022, 0.022, 1.1, 8), 0x2a2a2e, [0, 0.03, 0.45], [PI / 2, 0, 0]).add(box(0.06, 0.09, 0.4), 0x4a3020, [0, 0, -0.05]).add(sph(0.03, 8, 6), FIRE, [0, 0.03, 1.0], Z, 1, "glow").build(gun);
  const am = aura(r.root, 0xc02a4a, 4.0, 1.4);
  outline(r.root, 150);
  const cast = caster(), move = mover();
  return {
    root: r.root, scale: ODA.modelScale,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack;
      r.root.position.y = e.y;
      const firing = b && (a === 3 || a === 4 || a === 11);
      walk(r, m, e.anim * 8, dt, b && (a === 6 || a === 7 || a === 8) ? 1 : 0);
      genericAttack(r, e, ct, dt, a === 1 ? "thrust" : a === 2 || a === 5 || a === 10 || a === 12 || a === 14 ? "cast" : "slash");
      if (firing) arms(r, dt, -0.5, 0.1, -1.55, 0.1, 16);
      if (b && a === 1) arms(r, dt, -1.4, 0.6, -0.4, -0.2, 18); // tangkisan
      if (b && a === 7) arms(r, dt, ct < 0.5 ? -0.3 : -1.7, ct < 0.5 ? -0.6 : 0.9, -0.4, -0.2, 22); // iaijutsu
      gun.visible = firing;
      r.head.rotation.set(-0.04 + Math.sin(t * 0.7) * 0.03, Math.sin(t * 0.35) * 0.08, 0);
      am.opacity = b ? (a === 8 ? 0.6 : 0.3) + Math.sin(t * 7) * 0.07 : 0.12;
    },
  };
}

// ══════════════════════════════ MINI / ELITE BOSS NUSANTARA ══════════════════════════════
/** NYI RORO KIDUL — Ratu Laut Selatan: kebaya hijau zamrud, mahkota emas, selendang hijau melayang, ombak hijau-toska. */
export function nyiRoroKidulHD(): BossRig {
  const SKIN = 0xd8a47c, HAIR = 0x0c0a08, GREEN = 0x0e6a4a, GREEN2 = 0x22a878, GOLD = 0xe2b33c, SEA = 0x40e0c0;
  const r = human({ skin: SKIN, top: GREEN, arm: GREEN, hand: SKIN, leg: GREEN, boot: GREEN, female: true, w: 0.95 });
  new PB().add(lathe([[0.12, 0.3], [0.13, 0.42], [0.09, 0.46]], 24), GOLD, Z, Z, [1, 1, 0.8]).add(cloth(0.3, 0.6, 1.3, -0.05, -0.1), GREEN2, [0, 0.45, -0.1], [0.08, PI, 0]).build(r.torso);
  new PB().add(lathe([[0.13, 0.06], [0.17, -0.3], [0.26, -0.82], [0.34, -0.92]], 30), GREEN, Z, Z, [1, 1, 0.9]).add(lathe([[0.33, -0.88], [0.345, -0.93]], 30), GOLD, Z, Z, [1, 1, 0.9]).build(r.hips);
  head(r, SKIN, HAIR, 0x0e5a3a, { female: true, long: true });
  const cr = new PB().add(lathe([[0.16, 0], [0.165, 0.05]], 28), GOLD, [0, 0.08, -0.01]);
  for (let i = 0; i < 7; i++) { const a = -PI * 0.45 + (i / 6) * PI * 0.9; cr.add(cone(0.022, i === 3 ? 0.18 : 0.1, 4), GOLD, [Math.sin(a) * 0.16, 0.18, Math.cos(a) * 0.16]); }
  cr.add(sph(0.022, 10, 8), SEA, [0, 0.12, 0.165], Z, 1, "glow").build(r.head);
  const shawl = grp(r.torso, 0, 0.4, 0);
  { const pb = new PB(); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) pb.add(box(0.08, 0.012, 0.16), GREEN2, [s * (0.25 + i * 0.07), -0.1 - Math.sin(i * 0.6) * 0.15, -0.05 - i * 0.04], [0, 0, s * 0.3], 1); pb.build(shawl); }
  const am = aura(r.root, SEA, 2.6);
  outline(r.root, 140);
  const cast = caster(), move = mover();
  return { root: r.root, scale: 1.6, update(e, t, dt) {
    const m = move(e, dt), ct = cast(e, dt), b = busy(e);
    r.root.position.y = e.y + Math.sin(t * 1.4) * 0.05;
    walk(r, m * 0.6, e.anim * 6, dt); genericAttack(r, e, ct, dt, "cast");
    shawl.rotation.y = Math.sin(t * 1.3) * 0.25; shawl.rotation.z = Math.sin(t * 1.7) * 0.08;
    am.opacity = b ? 0.35 + Math.sin(t * 5) * 0.08 : 0.12;
  } };
}
/** GATOTKACA — otot kawat tulang besi: zirah antakusuma emas, kalung naga, mahkota gelung, sayap kain terbang. */
export function gatotkacaHD(): BossRig {
  const SKIN = 0x8a5a38, HAIR = 0x0c0806, GOLD = 0xe2b33c, GOLD2 = 0xffd870, RED = 0x9a1f1f, BLACK = 0x1a1612, BOLT = 0xffe060;
  const r = human({ skin: SKIN, top: SKIN, arm: SKIN, hand: SKIN, leg: SKIN, boot: 0x2a1a10, w: 1.3 }, 0.2);
  new PB().add(lathe([[0.17, 0.2], [0.2, 0.36], [0.17, 0.47]], 30), GOLD, Z, Z, [1.05, 1, 0.85]).add(tor(0.15, 0.03, PI, 22), GOLD2, [0, 0.48, 0.06], [PI * 0.55, 0, 0])
    .add(box(0.5, 0.04, 0.03), RED, [0, 0.3, 0.17], [0, 0, 0.6]).add(box(0.5, 0.04, 0.03), RED, [0, 0.3, 0.17], [0, 0, -0.6]).build(r.torso);
  jarik(r.hips, BLACK, 0xd0d0d0, GOLD, 0.5);
  head(r, SKIN, HAIR, 0x1a0e06, { beard: true, sharp: 1 });
  new PB().add(cyl(0.12, 0.17, 0.2, 20), GOLD, [0, 0.2, -0.04]).add(sph(0.11, 14, 10), BLACK, [0, 0.33, -0.08]).add(cone(0.04, 0.12, 6), GOLD2, [0, 0.45, -0.08]).build(r.head);
  const wings = grp(r.torso, 0, 0.4, -0.15);
  { const pb = new PB(); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) pb.add(plate([[0, 0], [0.06, 0.02], [0.05, -0.4 - i * 0.04], [0, -0.42 - i * 0.04]], 0.01, 0.002), i % 2 ? RED : GOLD, [s * (0.1 + i * 0.08), 0.1 + i * 0.03, -0.02], [0, 0, s * (1.1 + i * 0.07)]); pb.build(wings); }
  const am = aura(r.root, BOLT, 3);
  outline(r.root, 140);
  const cast = caster(), move = mover();
  return { root: r.root, scale: 1.7, update(e, t, dt) {
    const m = move(e, dt), ct = cast(e, dt), b = busy(e);
    r.root.position.y = e.y + (b && e.attack === 0 ? Math.sin(Math.min(1, ct) * PI) * 0.8 : 0);
    walk(r, m, e.anim * 7, dt, b ? 1 : 0); genericAttack(r, e, ct, dt, e.attack === 1 ? "cast" : "smash");
    wings.rotation.x = Math.sin(t * (b ? 10 : 2)) * 0.12;
    am.opacity = b ? 0.35 + Math.sin(t * 12) * 0.12 : 0.1;
  } };
}
/** CALON ARANG — penyihir janda Girah: rambut putih kusut panjang, kain hitam lusuh, kuku panjang, aura teluh ungu. */
export function calonArangHD(): BossRig {
  const SKIN = 0x8a6a52, HAIR = 0xe8e4dc, BLACK = 0x1a1414, RAG = 0x2e2420, VIOLET = 0xb050ff;
  const r = human({ skin: SKIN, top: BLACK, arm: SKIN, hand: SKIN, leg: BLACK, boot: BLACK, female: true, w: 0.92 });
  new PB().add(cloth(0.34, 0.7, 1.4, -0.05, -0.15), RAG, [0, 0.46, -0.1], [0.08, PI, 0]).build(r.torso);
  new PB().add(lathe([[0.13, 0.06], [0.2, -0.4], [0.3, -0.92]], 24), BLACK, Z, Z, [1, 1, 0.9]).build(r.hips);
  head(r, SKIN, HAIR, VIOLET, { female: true, long: true, sharp: 1 });
  for (const h of [r.handL, r.handR]) { const pb = new PB(); for (let i = 0; i < 4; i++) pb.add(cone(0.008, 0.12, 4), 0x2a1a1a, [(i - 1.5) * 0.018, -0.06, 0.04], [0.4, 0, 0]); pb.add(sph(0.05, 10, 8), VIOLET, [0, -0.04, 0.08], Z, 1, "glow").build(h); }
  const am = aura(r.root, VIOLET, 2.8);
  outline(r.root, 140);
  const cast = caster(), move = mover();
  return { root: r.root, scale: 1.6, update(e, t, dt) {
    const m = move(e, dt), ct = cast(e, dt), b = busy(e);
    r.root.position.y = e.y; r.torso.rotation.x = 0.25;
    walk(r, m * 0.7, e.anim * 6, dt); genericAttack(r, e, ct, dt, "cast");
    r.head.rotation.z = Math.sin(t * 1.3) * 0.12;
    am.opacity = b ? 0.4 + Math.sin(t * 8) * 0.1 : 0.15;
  } };
}
/** LEMBU SURA — raksasa berkepala kerbau: tubuh kekar cokelat tua, tanduk besar, kalung emas, kapak batu. */
export function lembuSuraHD(): BossRig {
  const SKIN = 0x5a3a24, HORN = 0xe8dcc0, GOLD = 0xe2b33c, BATIK = 0x3a2614, FIRE = 0xff7a30;
  const r = human({ skin: SKIN, top: SKIN, arm: SKIN, hand: SKIN, leg: SKIN, boot: 0x2a1a10, w: 1.5 }, 0.24);
  new PB().add(tor(0.17, 0.03, PI, 22), GOLD, [0, 0.48, 0.06], [PI * 0.55, 0, 0]).build(r.torso);
  jarik(r.hips, BATIK, GOLD, GOLD, 0.45);
  const hb = new PB().add(sph(0.2, 18, 14), SKIN, [0, 0.08, 0.02], Z, [1, 0.95, 1.15]).add(sph(0.12, 14, 10), 0x3a2414, [0, 0.0, 0.18], Z, [1.1, 0.8, 0.9]);
  for (const s of [-1, 1]) {
    hb.add(taper([[s * 0.15, 0.16, 0], [s * 0.38, 0.22, 0.02], [s * 0.48, 0.42, 0.1]], 0.05, 0.012, 14, 8), HORN);
    hb.add(sph(0.025, 8, 6), FIRE, [s * 0.075, 0.12, 0.19], Z, 1, "glow").add(sph(0.016, 8, 6), 0x1a1008, [s * 0.04, 0.0, 0.29]);
  }
  hb.add(tor(0.04, 0.008, TAU, 12), GOLD, [0, -0.04, 0.3]).build(r.head);
  const axe = grp(r.handR); new PB().add(cyl(0.035, 0.035, 1.2, 10), 0x4a3020, [0, 0, 0.5], [PI / 2, 0, 0]).add(plate([[0, 0], [0.32, 0.18], [0.34, -0.2], [0, -0.06]], 0.04, 0.01), 0x6e6a62, [0, 0, 1.0], [0, PI / 2, 0]).build(axe);
  outline(r.root, 140);
  const cast = caster(), move = mover();
  return { root: r.root, scale: 1.8, update(e, t, dt) {
    const m = move(e, dt), ct = cast(e, dt);
    r.root.position.y = e.y; r.torso.rotation.x = 0.15;
    walk(r, m, e.anim * 6, dt, busy(e) ? 1 : 0); genericAttack(r, e, ct, dt, e.attack === 1 ? "thrust" : "smash");
    r.head.rotation.set(Math.sin(t * 2) * 0.05, 0, 0);
  } };
}

// ══════════════════════════════ MINI / ELITE BOSS JEPANG ══════════════════════════════
/** TAMAMO-NO-MAE — kitsune: kimono ungu-emas berlapis, telinga & sembilan ekor rubah, bola kitsunebi biru. */
export function tamamoHD(): BossRig {
  const SKIN = 0xf0d0b4, HAIR = 0xf4e0b0, PURP = 0x5a2a8a, PURP2 = 0x8a4ac8, GOLD = 0xe0aa40, FIRE = 0x60a8ff;
  const r = human({ skin: SKIN, top: PURP, arm: PURP, hand: SKIN, leg: PURP, boot: 0x2a1a2a, female: true, w: 0.95 });
  new PB().add(lathe([[0.13, 0.02], [0.135, 0.12]], 24), GOLD, Z, Z, [1, 1, 0.8]).add(cloth(0.36, 0.7, 1.3, -0.06, -0.12), PURP2, [0, 0.45, -0.12], [0.08, PI, 0]).build(r.torso);
  new PB().add(lathe([[0.13, 0.06], [0.18, -0.3], [0.24, -0.92]], 28), PURP, Z, Z, [1, 1, 0.9]).add(lathe([[0.235, -0.88], [0.245, -0.93]], 28), GOLD, Z, Z, [1, 1, 0.9]).build(r.hips);
  for (const arm of [r.armL, r.armR]) new PB().add(cloth(0.16, 0.3, 0.45, 0.04, 0.12), PURP2, [0, -0.28, 0], Z).build(arm);
  head(r, SKIN, HAIR, 0xd0a020, { female: true, long: true });
  { const pb = new PB(); for (const s of [-1, 1]) pb.add(cone(0.06, 0.16, 4), HAIR, [s * 0.1, 0.24, -0.02], [0, 0, -s * 0.3]).add(cone(0.035, 0.1, 4), 0xffc0c0, [s * 0.1, 0.23, 0.0], [0, 0, -s * 0.3]); pb.build(r.head); }
  const tails = grp(r.hips, 0, -0.05, -0.15);
  { const pb = new PB(); for (let i = 0; i < 9; i++) { const a = -PI * 0.55 + (i / 8) * PI * 1.1; pb.add(taper([[0, 0, 0], [Math.sin(a) * 0.35, 0.25, -0.35], [Math.sin(a) * 0.7, 0.75, -0.45]], 0.07, 0.03, 12, 8), HAIR).add(sph(0.05, 8, 6), 0xffffff, [Math.sin(a) * 0.7, 0.78, -0.45]); } pb.build(tails); }
  const orbs = grp(r.root, 0, 1.3, 0);
  for (let i = 0; i < 3; i++) { const o = glowSprite(FIRE, 0.5, 0.8); o.position.set(Math.cos(i * 2.1) * 0.9, 0, Math.sin(i * 2.1) * 0.9); orbs.add(o); }
  outline(r.root, 140);
  const cast = caster(), move = mover();
  return { root: r.root, scale: 1.6, update(e, t, dt) {
    const m = move(e, dt), ct = cast(e, dt), b = busy(e);
    r.root.position.y = e.y;
    walk(r, m * 0.7, e.anim * 6, dt); genericAttack(r, e, ct, dt, "cast");
    tails.rotation.y = Math.sin(t * 1.5) * 0.15; tails.rotation.x = Math.sin(t * 1.1) * 0.08;
    orbs.rotation.y = t * (b ? 3 : 1);
  } };
}
/** SUSANOO — dewa badai: zirah samurai biru tua, rambut hitam liar, pedang Totsuka bercahaya petir. */
export function susanooHD(): BossRig {
  const SKIN = 0xe0b896, HAIR = 0x0c0c14, BLUE = 0x1a3a7a, BLUE2 = 0x3a6ac8, STEEL = 0xc8d4e4, BOLT = 0x9ad8ff, GOLD = 0xd8a840;
  const r = human({ skin: SKIN, top: BLUE, arm: BLUE, hand: 0x1a1a24, leg: BLUE, boot: 0x141420, w: 1.25 }, 0.2);
  const tp = new PB(); for (let k = 0; k < 5; k++) tp.add(lathe([[0.17 + k * 0.004, 0.1 + k * 0.075], [0.175 + k * 0.004, 0.16 + k * 0.075]], 30), k % 2 ? BLUE2 : STEEL, Z, Z, [1.06, 1, 0.86]);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) tp.add(box(0.2, 0.06, 0.2), k % 2 ? BLUE2 : BLUE, [s * 0.27, 0.48 - k * 0.065, 0], [0, 0, s * 0.35]);
  tp.add(cloth(0.4, 0.7, 1.2, -0.06, -0.14), 0x101830, [0, 0.47, -0.17], [0.07, PI, 0]).build(r.torso);
  new PB().add(lathe([[0.15, 0.04], [0.21, -0.25], [0.27, -0.7]], 30), BLUE, Z, Z, [1, 1, 0.9]).build(r.hips);
  head(r, SKIN, HAIR, 0x1a4a8a, { long: true, sharp: 1 });
  { const pb = new PB(); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; pb.add(cone(0.05, 0.22, 5), HAIR, [Math.sin(a) * 0.12, 0.16, Math.cos(a) * 0.1 - 0.05], [Math.cos(a) * -0.8, 0, Math.sin(a) * 0.8]); } pb.add(tor(0.15, 0.015, TAU, 20), GOLD, [0, 0.07, -0.01], [PI / 2, 0, 0]).build(r.head); }
  const sw = grp(r.handR); { const pb = new PB(); katana(pb, 1.4, STEEL, BOLT); pb.build(sw); }
  const am = aura(r.root, BOLT, 3.2);
  outline(r.root, 140);
  const cast = caster(), move = mover();
  return { root: r.root, scale: 1.7, update(e, t, dt) {
    const m = move(e, dt), ct = cast(e, dt), b = busy(e);
    r.root.position.y = e.y;
    walk(r, m, e.anim * 8, dt, b ? 1 : 0); genericAttack(r, e, ct, dt, e.attack === 2 ? "cast" : "slash");
    am.opacity = b ? 0.35 + Math.abs(Math.sin(t * 17)) * 0.2 : 0.1;
  } };
}
/** IBARAKI-DOJI — oni merah bertanduk dua, rambut putih, celana kulit harimau, kanabō berpaku. */
export function ibarakiHD(): BossRig {
  const SKIN = 0xb02a1e, HAIR = 0xf0ece0, TIGER = 0xe0a020, HORN = 0xf0e6c8, IRON = 0x3a3a40, FIRE = 0xff6a20;
  const r = human({ skin: SKIN, top: SKIN, arm: SKIN, hand: SKIN, leg: TIGER, boot: SKIN, w: 1.45 }, 0.23);
  { const pb = new PB().add(lathe([[0.14, 0.06], [0.18, -0.2], [0.2, -0.4]], 26), TIGER, Z, Z, [1, 1, 0.9]); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; pb.add(box(0.02, 0.2, 0.01), 0x1a1208, [Math.sin(a) * 0.19, -0.18, Math.cos(a) * 0.17], [0, a, 0.3]); } pb.build(r.hips); }
  head(r, SKIN, HAIR, 0xffd040, { long: true, sharp: 1 });
  { const pb = new PB(); for (const s of [-1, 1]) pb.add(taper([[s * 0.07, 0.15, 0.02], [s * 0.12, 0.3, 0.04], [s * 0.14, 0.44, 0.0]], 0.04, 0.008, 12, 6), HORN).add(cone(0.012, 0.05, 4), 0xffffff, [s * 0.04, -0.1, 0.14], [PI, 0, 0]); pb.build(r.head); }
  const club = grp(r.handR); { const pb = new PB().add(cyl(0.035, 0.035, 0.5, 10), 0x2a1a10, [0, 0, 0.2], [PI / 2, 0, 0]).add(cyl(0.1, 0.07, 1.0, 12), IRON, [0, 0, 0.9], [PI / 2, 0, 0]); for (let i = 0; i < 24; i++) { const a = (i / 6) * TAU, z = 0.5 + Math.floor(i / 6) * 0.25; pb.add(cone(0.025, 0.07, 4), 0xa0a0a8, [Math.cos(a) * 0.1, Math.sin(a) * 0.1, z], [0, PI / 2, a]); } pb.build(club); }
  const am = aura(r.root, FIRE, 2.6);
  outline(r.root, 140);
  const cast = caster(), move = mover();
  return { root: r.root, scale: 1.8, update(e, t, dt) {
    const m = move(e, dt), ct = cast(e, dt), b = busy(e);
    r.root.position.y = e.y; r.torso.rotation.x = 0.12;
    walk(r, m, e.anim * 7, dt, b ? 1 : 0); genericAttack(r, e, ct, dt, "smash");
    am.opacity = b ? 0.35 : 0.08;
  } };
}
/** YAMATA-NO-OROCHI — naga delapan kepala delapan ekor: sisik hijau tua, mata merah, punggung berlumut. */
export function orochiHD(): BossRig {
  const SCALE = 0x2a4a2a, SCALE2 = 0x3a6a34, BELLY = 0xb8a070, EYE = 0xff2020, MOSS = 0x4a5a2a;
  const root = new THREE.Group();
  const body = grp(root, 0, 0.9, 0);
  new PB().add(sph(1.0, 24, 16), SCALE, Z, Z, [1.2, 0.7, 1.4]).add(sph(0.85, 20, 14), BELLY, [0, -0.25, 0.1], Z, [1.1, 0.5, 1.2])
    .add(sph(0.4, 10, 8), MOSS, [0.3, 0.55, -0.2]).add(sph(0.35, 10, 8), MOSS, [-0.4, 0.5, 0.2]).build(body);
  const heads: { g: THREE.Group; a: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const a = -PI * 0.6 + (i / 7) * PI * 1.2;
    const neck = grp(body, Math.sin(a) * 0.7, 0.3, Math.cos(a) * 0.7);
    neck.rotation.y = a;
    const pb = new PB().add(taper([[0, 0, 0], [0, 0.8, 0.3], [0, 1.5, 0.7]], 0.22, 0.13, 16, 10), i % 2 ? SCALE : SCALE2);
    pb.add(sph(0.2, 14, 10), SCALE2, [0, 1.55, 0.85], Z, [1, 0.8, 1.5]).add(cone(0.12, 0.3, 8), SCALE, [0, 1.52, 1.15], [PI / 2, 0, 0]);
    for (const s of [-1, 1]) pb.add(sph(0.04, 8, 6), EYE, [s * 0.11, 1.62, 1.0], Z, 1, "glow").add(cone(0.03, 0.18, 5), 0xd8d0b0, [s * 0.1, 1.72, 0.7], [-0.9, 0, 0]);
    pb.build(neck);
    heads.push({ g: neck, a });
  }
  const tails = grp(body, 0, 0, -1.1);
  { const pb = new PB(); for (let i = 0; i < 8; i++) { const a = PI + (i / 7 - 0.5) * 1.6; pb.add(taper([[0, 0, 0], [Math.sin(a) * 0.9, -0.4, Math.cos(a) * 0.6 - 0.5], [Math.sin(a) * 1.8, -0.8, Math.cos(a) * 1.2 - 1.2]], 0.2, 0.04, 12, 8), SCALE); } pb.build(tails); }
  outline(root, 140);
  const cast = caster(), move = mover();
  return { root, scale: 1.5, update(e, t, dt) {
    move(e, dt); const ct = cast(e, dt), b = busy(e);
    root.position.y = e.y;
    body.position.y = 0.9 + Math.sin(t * 1.6) * 0.05;
    heads.forEach((h, i) => {
      const lunge = b ? Math.max(0, Math.sin(ct * 6 + i * 0.8)) * 0.6 : 0;
      h.g.rotation.x = ease(h.g.rotation.x, Math.sin(t * 1.4 + i) * 0.15 + lunge, 10, dt);
      h.g.rotation.z = Math.sin(t * 1.1 + i * 1.7) * 0.12;
    });
    tails.rotation.y = Math.sin(t * 1.2) * 0.2;
  } };
}