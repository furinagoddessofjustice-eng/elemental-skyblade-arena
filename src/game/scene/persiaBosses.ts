// Lantai 76-100 — BOSS HUMANOID HD PERSIA (tubuh anime HD yang sama dengan hero & boss Tiongkok).
//  80 Artemisia I (laksamana armada) · 85 Mardonius (jenderal, perisai matahari & kapak Sagaris)
//  90 Hydarnes (komandan Pasukan Abadi) · 95 Datis (penakluk Aegea, pedang ganda)
//  100 WORLD BOSS Cyrus the Great — raja berjanggut, mahkota tiga cakram, EMPAT SAYAP, pedang emas.
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, cyl, glowSprite, outline, sph, type V3 } from "./builders";
import { animeBody, animeFace, animeSkull, cloth, lathe, plate, ring as hring, taper } from "./heroKit";
import type { BossRig } from "./bosses";
import { CYRUS } from "../rules";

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
  return { root, lift, hips, torso, head, armL, armR, legL, legR, handR, handL };
}
type Rig = ReturnType<typeof human>;
function walk(r: Rig, m: number, ph: number, dt: number, stance = 0) {
  const sw = Math.sin(ph);
  r.legL.rotation.x = ease(r.legL.rotation.x, -sw * 0.7 * m - stance * 0.35, 14, dt);
  r.legR.rotation.x = ease(r.legR.rotation.x, sw * 0.7 * m + stance * 0.1, 14, dt);
  r.legL.rotation.z = ease(r.legL.rotation.z, stance * 0.22, 10, dt);
  r.legR.rotation.z = ease(r.legR.rotation.z, -stance * 0.22, 10, dt);
  r.hips.position.y = 0.92 - stance * 0.1 + Math.abs(sw) * 0.04 * m;
}
function arms(r: Rig, dt: number, rx: number, rz: number, lx: number, lz: number, k = 10) {
  r.armR.rotation.x = ease(r.armR.rotation.x, rx, k, dt); r.armR.rotation.z = ease(r.armR.rotation.z, rz, k, dt);
  r.armL.rotation.x = ease(r.armL.rotation.x, lx, k, dt); r.armL.rotation.z = ease(r.armL.rotation.z, lz, k, dt);
}
/** Rok/tunik Persia berlipit dengan pita bawah berpola. */
function skirt(hips: THREE.Object3D, col: number, band: number, len = 0.55, flare = 0.22) {
  new PB().add(lathe([[0.135, 0.06], [0.16, -0.12], [0.135 + flare * 0.6, -len * 0.6], [0.135 + flare, -len]], 30), col, Z, Z, [1, 1, 0.9])
    .add(lathe([[0.13 + flare, -len + 0.05], [0.138 + flare, -len - 0.005]], 30), band, Z, Z, [1, 1, 0.9]).build(hips);
}
/** Kepala Persia: rambut ikal hitam, janggut keriting persegi (opsional), wajah serius. */
function persianHead(r: Rig, skin: number, hair: number, eye: number, o: { beard?: boolean; female?: boolean; long?: boolean } = {}) {
  const hd = animeSkull(new PB(), skin, false, o.female ? 0.95 : 1.05);
  hd.add(sph(0.162, 24, 18), hair, [0, 0.04, -0.04], Z, [1.03, 1, 1.03]);
  for (let i = 0; i < 9; i++) { const a = -PI * 0.55 + (i / 8) * PI * 1.1; hd.add(sph(0.045, 10, 8), hair, [Math.sin(a) * 0.15, 0.1, Math.cos(a) * 0.08 - 0.04]); }
  if (o.long) for (const s of [-1, 1]) hd.add(taper([[s * 0.12, 0.02, -0.06], [s * 0.15, -0.2, -0.08], [s * 0.12, -0.42, -0.1]], 0.05, 0.025, 10, 8), hair);
  if (o.beard) {
    // janggut persegi bergelung bertingkat (gaya relief Persepolis)
    for (let row = 0; row < 4; row++) for (let i = 0; i < 5 - (row > 2 ? 1 : 0); i++) {
      const x = (i - (4 - (row > 2 ? 1 : 0)) / 2) * 0.034;
      hd.add(sph(0.022, 8, 6), hair, [x, -0.1 - row * 0.04, 0.115 - row * 0.008]);
    }
    hd.add(box(0.12, 0.012, 0.02), hair, [0, -0.05, 0.14]);
  }
  hd.build(r.head);
  animeFace(new PB(), { eye, eye2: 0x8a6030, lash: 0x0c0806, brow: hair, sharp: o.female ? 0.4 : 0.85, female: !!o.female, lip: 0x8a4a3a }).build(r.head);
}
/** Akinakes: pedang pendek lurus Persia, gagang emas & pommel ganda, sepanjang +Z. */
function akinakes(pb: PB, len: number, blade = 0xd8dde4, gold = 0xe0b040, glow = false) {
  pb.add(plate([[-0.03, 0], [0.03, 0], [0.026, len * 0.85], [0, len], [-0.026, len * 0.85]], 0.012, 0.004), blade, [0, 0, 0.06], [PI / 2, 0, 0], 1, glow ? "glow" : "lit")
    .add(box(0.16, 0.035, 0.045), gold, [0, 0, 0.05]).add(cyl(0.017, 0.017, 0.14, 8), 0x3a2414, [0, 0, -0.03], [PI / 2, 0, 0])
    .add(box(0.08, 0.03, 0.03), gold, [0, 0, -0.11]);
}

// =====================================================================================
/** ARTEMISIA I (Lantai 80): ratu laksamana — gaun biru laut & zirah perunggu ringan, rambut hitam panjang, helm crest
 *  bulu biru, pedang kopis di kanan, ASTROLABE bintang bercahaya di kiri. */
export function artemisiaHD(): BossRig {
  const SKIN = 0xd8a47c, HAIR = 0x16100c, SEA = 0x1f4f8a, SEA2 = 0x2e7ab8, BRONZE = 0xb07a3c, GOLD = 0xe0b040, STAR = 0x7ad8ff;
  const r = human({ skin: SKIN, top: SEA, arm: SKIN, hand: SKIN, leg: SEA, boot: 0x3a2414, female: true, w: 0.95 });
  new PB().add(lathe([[0.12, 0.18], [0.135, 0.3], [0.13, 0.42], [0.09, 0.46]], 24), BRONZE, Z, Z, [1, 1, 0.8])
    .add(plate([[-0.05, 0], [0.05, 0], [0.06, -0.12], [0, -0.16], [-0.06, -0.12]], 0.012, 0.004), GOLD, [0, 0.4, 0.105])
    .add(cloth(0.3, 0.5, 1.15, -0.05, -0.1), SEA2, [0, 0.45, -0.1], [0.08, PI, 0]).build(r.torso);
  for (const s of [-1, 1]) new PB().add(plate([[-0.06, 0], [0.06, 0], [0.07, -0.1], [-0.07, -0.1]], 0.012, 0.004), BRONZE, [s * 0.04, 0.02, 0], [0, s * PI / 2, s * 0.4]).build(s < 0 ? r.armR : r.armL);
  skirt(r.hips, SEA, GOLD, 0.82, 0.2);
  persianHead(r, SKIN, HAIR, 0x1a3a6a, { female: true, long: true });
  new PB().add(lathe([[0.168, 0], [0.165, 0.06], [0.12, 0.15], [0.03, 0.2]], 22), BRONZE, [0, 0.03, -0.01])
    .add(box(0.025, 0.08, 0.36), SEA2, [0, 0.25, -0.05]).build(r.head);
  const kopis = grp(r.handR); { const pb = new PB(); akinakes(pb, 0.85, 0xcfe8ff, GOLD); pb.build(kopis); }
  const astro = grp(r.handL, 0, 0.05, 0.12);
  new PB().add(hring(0.16, 0.012, TAU, 40), GOLD).add(hring(0.12, 0.008, TAU, 36), GOLD, Z, [PI / 2, 0, 0]).add(hring(0.1, 0.006, TAU, 32), BRONZE, Z, [0, PI / 2, 0])
    .add(sph(0.05, 14, 10), STAR, Z, Z, 1, "glow").build(astro);
  const aura = glowSprite(0x6ad0ff, 2.2, 0); aura.position.set(0, 1.2, 0); r.root.add(aura);
  outline(r.root, 150);
  const cast = caster(), move = mover();
  return {
    root: r.root, scale: 1.6,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack;
      r.root.position.y = e.y;
      walk(r, m, e.anim * 8, dt, b && a === 2 ? 1 : 0);
      r.torso.rotation.y = ease(r.torso.rotation.y, b && a === 0 ? Math.sin(ct * 6) * 0.7 : Math.sin(t * 0.5) * 0.08, 9, dt);
      r.head.rotation.set(-0.02 + Math.sin(t * 0.9) * 0.03, 0, 0);
      let rx = -0.35, rz = 0.15, lx = -0.9, lz = -0.2;
      if (b && a === 0) { rx = ct % 0.6 < 0.3 ? -2.6 : -0.9; rz = 0.6; }
      else if (b && a === 1) { lx = -2.9; lz = -0.1; rx = -0.6; }
      else if (b && a === 2) { rx = -1.5; lx = -0.4; lz = -0.6; }
      arms(r, dt, rx, rz, lx, lz, 12);
      astro.rotation.y = t * (b && a === 1 ? 6 : 1.2); astro.rotation.x = t * 0.7;
      (aura.material as THREE.SpriteMaterial).opacity = b ? 0.3 + Math.sin(t * 6) * 0.08 : 0.08;
    },
  };
}

// =====================================================================================
/** MARDONIUS (Lantai 85): jenderal raksasa — zirah sisik emas, jubah merah, helm tinggi berjambul, PERISAI MATAHARI
 *  besar di kiri dan KAPAK SAGARIS bermata ganda di kanan. */
export function mardoniusHD(): BossRig {
  const SKIN = 0xb98058, HAIR = 0x120c08, RED = 0x8a1a1c, GOLD = 0xe0b040, GOLD2 = 0xffd870, BRONZE = 0x9a6a30, STEEL = 0xc8ccd2;
  const r = human({ skin: SKIN, top: GOLD, arm: RED, hand: 0x3a2414, leg: 0x3a1a14, boot: 0x2a1a10, w: 1.25 }, 0.2);
  const tp = new PB().add(lathe([[0.15, 0.0], [0.17, 0.2], [0.19, 0.36], [0.15, 0.46]], 28), GOLD, Z, Z, [1, 1, 0.8]);
  for (let row = 0; row < 6; row++) for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + (row % 2) * 0.22; tp.add(sph(0.03, 6, 4), (i + row) % 3 ? GOLD : BRONZE, [Math.sin(a) * 0.17, 0.08 + row * 0.06, Math.cos(a) * 0.14], [0.3, a, 0], [1, 1.2, 0.35]); }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) tp.add(plate([[-0.08, 0], [0.08, 0], [0.09, -0.07], [-0.09, -0.07]], 0.016, 0.004), k === 1 ? RED : GOLD, [s * (0.2 + k * 0.025), 0.46 - k * 0.05, 0], [0, s * PI / 2, s * (0.5 + k * 0.12)]);
  tp.add(cloth(0.42, 0.62, 1.2, -0.06, -0.12), RED, [0, 0.46, -0.14], [0.08, PI, 0]).build(r.torso);
  skirt(r.hips, RED, GOLD, 0.5, 0.18);
  persianHead(r, SKIN, HAIR, 0x2a1810, { beard: true });
  new PB().add(lathe([[0.17, 0], [0.168, 0.08], [0.13, 0.2], [0.05, 0.3], [0.015, 0.36]], 22), GOLD, [0, 0.04, -0.01])
    .add(lathe([[0.174, 0], [0.176, 0.03]], 22), RED, [0, 0.04, -0.01]).build(r.head);
  { const pb = new PB(); for (let i = 0; i < 12; i++) { const a = -0.7 + (i / 11) * 1.4; pb.aim(cone(0.03, 0.34, 5), RED, [0, 0.38, -0.02], [Math.sin(a) * 0.3, 0.6, -0.85]); } pb.build(r.head); }
  const axe = grp(r.handR);
  new PB().add(cyl(0.022, 0.022, 1.1, 8), 0x3a2414, [0, 0, 0.35], [PI / 2, 0, 0])
    .add(plate([[0, 0], [0.24, 0.12], [0.26, -0.12]], 0.03, 0.008), STEEL, [0, 0, 0.8], [PI / 2, 0, PI / 2])
    .add(plate([[0, 0], [0.16, 0.05], [0.16, -0.05]], 0.03, 0.008), STEEL, [0, 0, 0.8], [PI / 2, 0, -PI / 2])
    .add(cyl(0.04, 0.04, 0.12, 10), GOLD, [0, 0, 0.8], [PI / 2, 0, 0]).build(axe);
  const shield = grp(r.handL, 0.05, 0, 0.1);
  { const pb = new PB().add(cyl(0.48, 0.48, 0.05, 32), BRONZE, Z, [0, 0, PI / 2]).add(cyl(0.44, 0.44, 0.06, 32), GOLD, [0.006, 0, 0], [0, 0, PI / 2]).add(sph(0.12, 14, 10), GOLD2, [0.04, 0, 0], Z, [0.5, 1, 1], "glow");
    for (let i = 0; i < 12; i++) pb.add(plate([[-0.03, 0], [0.03, 0], [0, 0.36]], 0.015, 0.004), i % 2 ? BRONZE : GOLD2, [0.04, 0, 0], [(i / 12) * TAU, PI / 2, 0]); pb.build(shield); }
  shield.rotation.y = PI / 2;
  const sun = glowSprite(0xffd060, 2.4, 0); sun.position.set(0.05, 0, 0.05); shield.add(sun);
  outline(r.root, 150);
  const cast = caster(), move = mover();
  return {
    root: r.root, scale: 1.75,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack;
      r.root.position.y = e.y;
      walk(r, m, e.anim * 6.5, dt, b ? 0.8 : 0.3);
      r.torso.rotation.x = ease(r.torso.rotation.x, b && a === 1 ? (ct < 0.6 ? -0.25 : 0.4) : 0.05, 10, dt);
      r.head.rotation.set(-0.04, 0, 0);
      let rx = -0.4, rz = 0.2, lx = -1.1, lz = -0.25;
      if (b && a === 0) { lx = -1.55; lz = 0.2; rx = -0.2; }
      else if (b && a === 1) { rx = ct < 0.6 ? -3.0 : -0.6; lx = rx; lz = -0.1; }
      else if (b && a === 2) { lx = -1.6; lz = 0; rx = -2.6; rz = 0.1; }
      arms(r, dt, rx, rz, lx, lz, 10);
      (sun.material as THREE.SpriteMaterial).opacity = b && (a === 0 || a === 2) ? 0.7 + Math.sin(t * 10) * 0.2 : 0.15;
    },
  };
}

// =====================================================================================
/** HYDARNES (Lantai 90): komandan Pasukan Abadi — topeng emas, jubah ungu kerajaan, zirah sisik, tombak emas
 *  panjang berbola delima, busur komposit di punggung, aura emas pucat (klon bayangan). */
export function hydarnesHD(): BossRig {
  const SKIN = 0xc28a62, PURP = 0x4a2a7a, PURP2 = 0x6a3aa8, GOLD = 0xe0b040, GOLD2 = 0xffd870, CREAM = 0xe8dcc0;
  const r = human({ skin: SKIN, top: PURP, arm: PURP, hand: 0x3a2414, leg: 0x2a1a30, boot: 0x2a1a10, w: 1.1 }, 0.18);
  const tp = new PB().add(lathe([[0.14, 0.12], [0.16, 0.3], [0.15, 0.42], [0.1, 0.47]], 26), GOLD, Z, Z, [1, 1, 0.78]);
  for (let i = 0; i < 5; i++) tp.add(box(0.2, 0.014, 0.02), PURP2, [0, 0.16 + i * 0.06, 0.12]);
  tp.add(cloth(0.36, 0.56, 1.25, -0.06, -0.14), PURP2, [0, 0.46, -0.13], [0.08, PI, 0]);
  // busur komposit & tabung panah di punggung
  tp.add(hring(0.42, 0.014, PI * 0.9, 30), 0x5a3a20, [0, 0.25, -0.2], [0, 0, PI * 0.55]).add(cyl(0.06, 0.05, 0.5, 10), 0x5a3a20, [0.12, 0.3, -0.22], [0.2, 0, -0.3]);
  tp.build(r.torso);
  skirt(r.hips, PURP, GOLD, 0.62, 0.2);
  persianHead(r, SKIN, 0x120c08, 0x2a1810, { beard: true });
  // topeng emas setengah wajah & helm berpelindung leher krem
  new PB().add(sph(0.158, 20, 14, ), GOLD, [0, -0.01, 0.03], Z, [0.95, 0.65, 0.9]).add(box(0.05, 0.012, 0.02), 0x1a0e06, [0.055, 0.0, 0.15]).add(box(0.05, 0.012, 0.02), 0x1a0e06, [-0.055, 0.0, 0.15])
    .add(lathe([[0.172, 0], [0.17, 0.07], [0.13, 0.17], [0.05, 0.25], [0.012, 0.32]], 22), GOLD, [0, 0.04, -0.01])
    .add(cloth(0.28, 0.36, 0.26, 0.04, 0.06), CREAM, [0, 0.03, -0.04], Z).add(sph(0.026, 8, 6), GOLD2, [0, 0.37, 0], Z, 1, "glow").build(r.head);
  const spear = grp(r.handR);
  new PB().add(cyl(0.022, 0.022, 2.6, 8), GOLD, [0, 0, 0.55], [PI / 2, 0, 0])
    .add(plate([[0, 0], [0.05, 0.08], [0.03, 0.3], [0, 0.4], [-0.03, 0.3], [-0.05, 0.08]], 0.018, 0.005), GOLD2, [0, 0, 1.85], [PI / 2, 0, 0], 1, "glow")
    .add(sph(0.06, 12, 10), GOLD2, [0, 0, -0.75]).build(spear);
  const aura = glowSprite(0xffd060, 2.6, 0); aura.position.set(0, 1.2, 0); r.root.add(aura);
  outline(r.root, 150);
  const cast = caster(), move = mover();
  return {
    root: r.root, scale: 1.65,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack;
      r.root.position.y = e.y;
      walk(r, m, e.anim * 7.5, dt, b ? 0.6 : 0);
      const jab = b && a === 0 ? Math.max(0, Math.sin(ct * 18)) : 0;
      r.torso.rotation.y = ease(r.torso.rotation.y, b && a === 0 ? -0.4 : 0, 12, dt);
      let rx = -0.35 - jab * 1.0, rz = 0.1, lx = -0.6, lz = -0.15;
      if (b && a === 1) { rx = -2.8; lx = -2.8; lz = -0.3; rz = 0.3; }
      else if (b && a === 2) { lx = -2.4; lz = -0.2; rx = -2.2; rz = -0.3; }
      arms(r, dt, rx, rz, lx, lz, 16);
      spear.rotation.x = ease(spear.rotation.x, b && a === 0 ? 1.2 : 0, 14, dt);
      (aura.material as THREE.SpriteMaterial).opacity = b && a === 1 ? 0.55 : 0.1;
    },
  };
}

// =====================================================================================
/** DATIS (Lantai 95): penakluk Aegea — turban & syal pasir, tunik biru-emas, zirah kulit, DUA AKINAKES bercahaya
 *  oranye, kain pinggang panjang berkibar (bergerak paling lincah). */
export function datisHD(): BossRig {
  const SKIN = 0xb07a52, TEAL = 0x1e5a6a, SAND = 0xd8c08a, GOLD = 0xe0b040, LEATHER = 0x5a3a22, EMBER = 0xff8a30;
  const r = human({ skin: SKIN, top: TEAL, arm: SKIN, hand: LEATHER, leg: 0x2a2a30, boot: LEATHER, w: 1.05 });
  new PB().add(lathe([[0.13, 0.12], [0.15, 0.3], [0.14, 0.42], [0.09, 0.46]], 24), LEATHER, Z, Z, [1, 1, 0.78])
    .add(taper([[0.15, 0.46, 0.08], [0, 0.26, 0.15], [-0.15, 0.02, 0.12]], 0.05, 0.04, 10, 6), SAND)
    .add(lathe([[0.15, 0.4], [0.17, 0.48], [0.1, 0.55]], 18), SAND)
    .add(taper([[-0.06, 0.5, -0.1], [-0.2, 0.3, -0.4], [-0.32, 0.1, -0.7]], 0.06, 0.02, 10, 6), SAND).build(r.torso);
  skirt(r.hips, TEAL, GOLD, 0.5, 0.16);
  const sash = grp(r.hips, 0.1, 0, -0.1);
  new PB().add(cloth(0.12, 0.16, 0.8, 0.02, 0.04), SAND, [0, 0, 0], [0.1, PI, 0]).build(sash);
  persianHead(r, SKIN, 0x140c08, 0x3a2410, { beard: true });
  // turban berlilit + permata
  { const pb = new PB(); for (let i = 0; i < 4; i++) pb.add(hring(0.155 - i * 0.012, 0.035, TAU, 32), i % 2 ? SAND : 0xe8d8a8, [0, 0.07 + i * 0.045, -0.01], [PI / 2 + 0.1 * (i % 2 ? 1 : -1), 0, 0]);
    pb.add(sph(0.03, 10, 8), EMBER, [0, 0.12, 0.155], Z, 1, "glow").build(r.head); }
  const bR = grp(r.handR), bL = grp(r.handL);
  for (const h of [bR, bL]) { const pb = new PB(); akinakes(pb, 0.75, 0xffc890, GOLD); pb.add(box(0.008, 0.012, 0.6), EMBER, [0, 0, 0.42], Z, 1, "glow"); pb.build(h); }
  outline(r.root, 150);
  const cast = caster(), move = mover();
  return {
    root: r.root, scale: 1.6,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack;
      r.root.position.y = e.y;
      walk(r, m, e.anim * 9, dt, b ? 0.9 : 0.25);
      r.torso.rotation.y = ease(r.torso.rotation.y, b && a === 1 ? ct * 14 : b && a === 2 ? Math.sin(ct * 10) * 1.2 : 0, b && a === 1 ? 30 : 10, dt);
      let rx = -0.6, rz = 0.35, lx = -0.6, lz = -0.35;
      if (b && a === 0) { rx = ct < 0.55 ? -2.7 : -1.2; lx = rx; rz = ct < 0.55 ? -0.5 : 0.9; lz = -rz; }
      else if (b && a === 1) { rx = -1.5; lx = -1.5; rz = 1.3; lz = -1.3; }
      else if (b && a === 2) { rx = -2.2; lx = -2.2; rz = 0.6; lz = -0.6; }
      arms(r, dt, rx, rz, lx, lz, 14);
      sash.rotation.x = 0.2 + m * 0.5 + Math.sin(t * 5) * 0.1;
    },
  };
}

// =====================================================================================
/** CYRUS THE GREAT (Lantai 100, WORLD BOSS): Raja Diraja — janggut ikal persegi, mahkota hemhem TIGA CAKRAM emas,
 *  REVISI DESAIN (sesuai gambar referensi): mahkota emas TINGGI berornamen, janggut hitam panjang, jubah merah-biru,
 *  zirah emas, EMPAT SAYAP BESAR berbulu putih berlapis, pedang emas ramping panjang.
 *  Fase 3: sayap terbentang penuh & aura matahari; saat "kelelahan" (vulnT) ia berlutut dan sayap terkulai. */
export function cyrusHD(): BossRig {
  const SKIN = 0xc08a62, HAIR = 0x120a06, RED = 0x8e1a1e, LAPIS = 0x1f3f8f, LAPIS2 = 0x3566c8, GOLD = 0xe2b444, GOLD2 = 0xffdc78, WHITE = 0xf4ecd8, SUN = 0xffc040;
  const r = human({ skin: SKIN, top: GOLD, arm: RED, hand: GOLD, leg: LAPIS, boot: 0x3a2414, w: 1.2 }, 0.19);
  // zirah dada emas berukir + medali matahari + sabuk lapis
  const tp = new PB().add(lathe([[0.15, 0.0], [0.17, 0.2], [0.185, 0.36], [0.15, 0.46]], 30), GOLD, Z, Z, [1, 1, 0.8])
    .add(sph(0.07, 16, 12), GOLD2, [0, 0.33, 0.14], Z, [1, 1, 0.35]).add(sph(0.035, 10, 8), SUN, [0, 0.33, 0.165], Z, 1, "glow")
    .add(lathe([[0.17, 0], [0.172, 0.07]], 30), LAPIS, [0, 0.02, 0], Z, [1, 1, 0.8]);
  for (let i = 0; i < 8; i++) tp.add(plate([[-0.01, 0], [0.01, 0], [0, 0.08]], 0.008, 0.002), GOLD2, [0, 0.33, 0.15], [0, 0, (i / 8) * TAU]);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) tp.add(plate([[-0.085, 0], [0.085, 0], [0.095, -0.075], [-0.095, -0.075]], 0.016, 0.004), k === 1 ? LAPIS2 : GOLD, [s * (0.2 + k * 0.025), 0.46 - k * 0.05, 0], [0, s * PI / 2, s * (0.5 + k * 0.12)]);
  tp.add(cloth(0.44, 0.7, 1.35, -0.07, -0.14), RED, [0, 0.46, -0.15], [0.07, PI, 0]).add(cloth(0.4, 0.62, 1.28, -0.06, -0.12), LAPIS, [0, 0.45, -0.16], [0.07, PI, 0]);
  tp.build(r.torso);
  // jubah panjang kerajaan berlipit dengan pita emas bermotif
  new PB().add(lathe([[0.14, 0.06], [0.17, -0.12], [0.24, -0.5], [0.3, -0.88]], 34), RED, Z, Z, [1, 1, 0.92])
    .add(lathe([[0.295, -0.83], [0.305, -0.9]], 34), GOLD, Z, Z, [1, 1, 0.92])
    .add(plate([[-0.08, 0], [0.08, 0], [0.11, -0.84], [-0.11, -0.84]], 0.012, 0.004), LAPIS, [0, 0.0, 0.17], [0.12, 0, 0])
    .add(plate([[-0.015, 0], [0.015, 0], [0.015, -0.82], [-0.015, -0.82]], 0.005, 0.002), GOLD2, [0, 0, 0.183], [0.12, 0, 0]).build(r.hips);
  persianHead(r, SKIN, HAIR, 0x2a1408, { beard: true, long: true });
  // REVISI DESAIN (sesuai referensi): janggut hitam panjang bergelung, rambut sebahu
  { const bd = new PB();
    for (let row = 0; row < 6; row++) for (let i = 0; i < 4; i++) bd.add(sph(0.026 - row * 0.002, 8, 6), HAIR, [(i - 1.5) * 0.03 * (1 - row * 0.08), -0.12 - row * 0.038, 0.11 - row * 0.012]);
    bd.add(cone(0.05, 0.1, 8), HAIR, [0, -0.36, 0.06], [PI, 0, 0]);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) bd.add(sph(0.05, 8, 6), HAIR, [s * 0.13, -0.08 - k * 0.07, -0.05 - k * 0.02], Z, [0.8, 1.1, 0.8]);
    bd.build(r.head); }
  // MAHKOTA EMAS TINGGI berornamen: tiara silindris melebar ke atas, gerigi runcing, batu permata, lambang matahari di depan
  const crown = new PB()
    .add(lathe([[0.168, 0], [0.172, 0.05], [0.19, 0.2], [0.205, 0.3], [0.2, 0.31]], 32, 0, TAU), GOLD, [0, 0.06, -0.01])
    .add(new THREE.SphereGeometry(0.17, 20, 12, 0, TAU, 0, PI / 2), RED, [0, 0.3, -0.01], Z, [1, 0.55, 1])
    .add(lathe([[0.172, 0], [0.178, 0.025]], 32), GOLD2, [0, 0.06, -0.01], Z, 1, "glow")
    .add(lathe([[0.2, 0], [0.208, 0.025]], 32), GOLD2, [0, 0.33, -0.01]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, big = i % 3 === 0;
    crown.add(cone(big ? 0.03 : 0.02, big ? 0.16 : 0.09, 4), GOLD, [Math.sin(a) * 0.2, 0.37 + (big ? 0.07 : 0.035), Math.cos(a) * 0.2 - 0.01]);
    crown.add(sph(0.016, 8, 6), i % 2 ? 0xe03a2a : LAPIS2, [Math.sin(a) * 0.187, 0.16, Math.cos(a) * 0.187 - 0.01], Z, 1, "glow");
    if (big) crown.add(sph(0.014, 8, 6), 0xffffff, [Math.sin(a) * 0.2, 0.53, Math.cos(a) * 0.2 - 0.01], Z, 1, "glow");
  }
  crown.add(cyl(0.07, 0.07, 0.02, 20), GOLD2, [0, 0.22, 0.19], [PI / 2, 0, 0]).add(sph(0.04, 12, 10), SUN, [0, 0.22, 0.2], Z, [1, 1, 0.5], "glow");
  for (let i = 0; i < 8; i++) crown.add(plate([[-0.012, 0], [0.012, 0], [0, 0.07]], 0.006, 0.002), GOLD2, [0, 0.22, 0.2], [0, 0, (i / 8) * TAU]);
  crown.add(cone(0.03, 0.2, 6), GOLD2, [0, 0.5, 0.15]).add(sph(0.022, 10, 8), 0xe03a2a, [0, 0.42, 0.17], Z, 1, "glow");
  crown.build(r.head);
  // jubah luar merah (lengan lebar) + selempang lapis & sabuk emas + jubah panjang belakang (merah luar, biru dalam)
  new PB().add(cloth(0.46, 0.9, 1.5, -0.07, -0.16), LAPIS, [0, 0.46, -0.16], [0.06, PI, 0])
    .add(cloth(0.5, 0.95, 1.55, -0.08, -0.18), RED, [0, 0.47, -0.18], [0.06, PI, 0])
    .add(lathe([[0.155, 0], [0.16, 0.06]], 30), GOLD2, [0, -0.01, 0], Z, [1, 1, 0.82])
    .add(box(0.06, 0.62, 0.02), LAPIS2, [0.04, 0.22, 0.155], [0, 0, 0.6])
    .build(r.torso);
  for (const arm of [r.armL, r.armR]) new PB().add(lathe([[0.06, -0.05], [0.08, -0.25], [0.11, -0.5], [0.115, -0.53]], 18), RED, Z).add(lathe([[0.112, -0.5], [0.118, -0.54]], 18), GOLD, Z).build(arm);
  // EMPAT SAYAP BESAR berbulu putih berlapis (primer panjang, sekunder, bulu penutup emas) — dua ke atas, dua ke bawah
  const wings: THREE.Group[] = [];
  for (const up of [1, -1]) for (const s of [-1, 1]) {
    const w = grp(r.torso, s * 0.1, 0.38, -0.16);
    const pb = new PB();
    const th = up > 0 ? 0.62 : -0.42, L = up > 0 ? 0.8 : 0.62, ca = Math.cos(th), sa = Math.sin(th);
    // tulang sayap (lengkung emas)
    pb.add(taper([[0, 0, 0], [s * ca * L * 0.5, sa * L * 0.5 + 0.04 * up, -0.03], [s * ca * L, sa * L, -0.06]], 0.02, 0.008, 12, 8), 0xf0e2b8);
    const rows: [number, number, number, number][] = up > 0 ? [[15, 0.62, 0.04, 0], [11, 0.4, 0.035, 0.01], [9, 0.2, 0.03, 0.02]] : [[12, 0.5, 0.04, 0], [9, 0.32, 0.035, 0.01], [7, 0.17, 0.03, 0.02]];
    rows.forEach(([n, len0, wd, dz], row) => {
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), root: V3 = [s * ca * L * (0.08 + u * 0.92), sa * L * (0.08 + u * 0.92), -0.05 - dz - u * 0.03];
        const len = len0 * (row === 0 ? 0.55 + u * 0.75 : 0.8 + u * 0.3);
        const phi = th - PI / 2 - (1 - u) * PI * (up > 0 ? 0.42 : 0.3);
        const col = row === 2 ? (i % 2 ? GOLD : 0xfff6e0) : row === 1 ? 0xfaf4e6 : WHITE;
        pb.add(plate([[-wd, 0], [wd, 0], [wd * 0.7, len * 0.85], [0, len], [-wd * 0.7, len * 0.85]], 0.012, 0.004), col, root, [0, 0, s * phi]);
        if (row === 0 && i % 2 === 0) pb.add(box(0.006, len * 0.8, 0.014), GOLD2, [root[0], root[1], root[2] + 0.01], [0, 0, s * phi]);
      }
    });
    pb.build(w);
    w.userData = { s, up };
    wings.push(w);
  }
  // PEDANG EMAS RAMPING PANJANG (pedang lurus kerajaan): bilah emas bercahaya, pelindung lebar bergelung, permata merah
  const sword = grp(r.handR);
  {
    const pb = new PB(), len = 1.45;
    pb.add(plate([[-0.032, 0], [0.032, 0], [0.026, len * 0.9], [0, len], [-0.026, len * 0.9]], 0.014, 0.005), GOLD2, [0, 0, 0.1], [PI / 2, 0, 0], 1, "glow")
      .add(box(0.01, 0.018, len * 0.82), 0xffffff, [0, 0, 0.1 + len * 0.43], Z, 1, "glow")
      .add(box(0.34, 0.04, 0.05), GOLD, [0, 0, 0.08])
      .add(sph(0.032, 10, 8), 0xe03a2a, [0, 0, 0.08], Z, 1, "glow");
    for (const sx of [-1, 1]) pb.add(sph(0.03, 8, 6), GOLD2, [sx * 0.18, 0, 0.1]).add(cone(0.02, 0.08, 6), GOLD, [sx * 0.2, 0, 0.13], [PI / 2, 0, 0]);
    pb.add(cyl(0.018, 0.02, 0.2, 10), 0x3a1a10, [0, 0, -0.04], [PI / 2, 0, 0]).add(sph(0.034, 10, 8), GOLD2, [0, 0, -0.16]);
    pb.build(sword);
  }
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 8, 48), new THREE.MeshBasicMaterial({ color: SUN, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.position.set(0, 0.7, -0.25); r.torso.add(halo);
  const aura = glowSprite(0xffb040, 4.2, 0); aura.position.set(0, 1.3, 0); r.root.add(aura);
  outline(r.root, 150);
  const cast = caster(), move = mover();
  // REVISI v2: perisai surya (dipakai saat kuda-kuda tangkis)
  const sunShield = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.62, 48), new THREE.MeshBasicMaterial({ color: 0xffc040, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  { const rays = new THREE.Mesh(new THREE.CircleGeometry(0.5, 12), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); sunShield.add(rays); }
  sunShield.position.set(0, 1.25, 0.55); sunShield.visible = false; r.root.add(sunShield);
  let sunK = 0;
  return {
    root: r.root, scale: CYRUS.modelScale,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack, tired = e.vulnT > 0 && e.phase >= 3;
      r.root.position.y = e.y;
      walk(r, tired ? 0 : m, e.anim * 6, dt, b ? 0.55 : 0.15);
      // berlutut saat kelelahan
      r.hips.position.y = tired ? ease(r.hips.position.y, 0.6, 6, dt) : r.hips.position.y;
      if (tired) { r.legL.rotation.x = ease(r.legL.rotation.x, -1.4, 6, dt); r.legR.rotation.x = ease(r.legR.rotation.x, 0.4, 6, dt); }
      r.torso.rotation.x = ease(r.torso.rotation.x, tired ? 0.45 : b && a === 2 ? 0.3 : 0.02, 8, dt);
      r.torso.rotation.y = ease(r.torso.rotation.y, b && a === 0 ? Math.sin(ct * 7) * 0.8 : b && a === 14 ? Math.sin(ct * 11) * 0.7 : b && a === 13 ? -0.35 : Math.sin(t * 0.4) * 0.06, 9, dt);
      r.head.rotation.set(tired ? 0.4 : -0.05 + Math.sin(t * 0.8) * 0.02, 0, 0);
      let rx = -0.3, rz = 0.18, lx = -0.25, lz = -0.2;
      if (tired) { rx = -0.9; lx = -0.6; rz = 0.1; }
      else if (b && a === 0) { rx = ct % 0.42 < 0.21 ? -2.8 : -0.8; rz = 0.6; }
      else if (b && (a === 1 || a === 5)) { rx = -2.9; rz = 0.05; lx = -1.2; lz = -0.6; }
      else if (b && a === 3) { rx = -1.6; lx = -2.9; lz = -0.2; }
      else if (b && a === 4) { rx = -1.4; lx = -1.4; rz = 0.4; lz = -0.4; }
      else if (b && (a === 6 || a === 7)) { rx = -3.0; lx = -3.0; rz = 0.15; lz = -0.15; }
      // REVISI v6: pose jurus baru Cyrus
      else if (b && a === 8) { rx = -2.6; lx = -2.6; rz = 0.7; lz = -0.7; }                    // memanggil Lamassu
      else if (b && a === 9) { rx = -1.55; lx = -1.55; rz = 0.1; lz = -0.1; }                   // mendorong silinder
      else if (b && a === 10) { rx = -3.0; rz = 0.3; lx = -0.4; lz = -0.9; }                    // mengangkat tangan: pilar roboh
      else if (b && a === 11) { rx = -1.6; lx = -1.6; rz = 1.3; lz = -1.3; }                    // merentangkan: empat penjuru
      // REVISI v2 COUNTER: kuda-kuda perisai surya (lengan kiri ke depan menahan perisai, pedang ditarik ke belakang)
      else if (b && a === 13) { lx = -1.5; lz = 0.55; rx = -0.4; rz = 0.9; }
      // balasan: tebasan pedang surya kiri-kanan lalu kedua tangan terangkat untuk ledakan
      else if (b && a === 14) { if (ct < 1.0) { const k = Math.floor((ct - 0.02) / 0.28) % 2; rx = k ? -0.7 : -2.6; rz = k ? -0.5 : 0.9; lx = -0.8; lz = -0.4; } else { rx = -3.0; lx = -3.0; rz = 0.4; lz = -0.4; } }
      else if (b && a === 12) { rx = ct % 0.5 < 0.25 ? -2.2 : -0.6; rz = 0.9; lx = -1.2; lz = -0.5; }   // melempar cakram
      arms(r, dt, rx, rz, lx, lz, b && (a === 13 || a === 14) ? 18 : 10);
      // perisai surya emas di depan tubuh selama kuda-kuda tangkis (berputar, berdenyut)
      const sOn = b && a === 13 ? 1 : 0; sunShield.visible = sOn > 0 || sunK > 0.02;
      sunK = ease(sunK, sOn, 10, dt); sunShield.scale.setScalar(0.4 + sunK * 0.75); sunShield.rotation.z = t * 1.5;
      (sunShield.material as THREE.MeshBasicMaterial).opacity = sunK * (0.55 + Math.sin(t * 9) * 0.12);
      // sayap: terbuka saat fase 3 / jurus besar, mengepak pelan, terkulai saat lelah
      const open = tired ? -0.5 : e.phase >= 3 || (b && a >= 3) ? 1 : 0.35;
      for (const w of wings) {
        const { s, up } = w.userData as { s: number; up: number };
        const flap = Math.sin(t * (b ? 3.2 : 1.6) + (up > 0 ? 0 : 0.6)) * 0.12;
        w.rotation.y = ease(w.rotation.y, s * (0.9 - open * 0.75) + s * flap, 6, dt);
        w.rotation.z = ease(w.rotation.z, up > 0 ? -s * open * 0.15 : s * open * 0.1, 6, dt);
      }
      const glow = e.phase >= 3 ? 0.55 + Math.sin(t * 4) * 0.15 : b ? 0.35 : 0.12;
      (halo.material as THREE.MeshBasicMaterial).opacity = tired ? 0.05 : glow;
      halo.rotation.z = t * 0.6;
      (aura.material as THREE.SpriteMaterial).opacity = tired ? 0.04 : glow * 0.6;
    },
  };
}