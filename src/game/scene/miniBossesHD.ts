// Boss biasa HD (rombakan): Malaikat Maut, Wendigo, Hantu Salju — siluet lebih seram, anatomi meruncing halus,
// pose skill yang jelas. Indeks & urutan skill sama dengan miniBosses.ts sehingga engine tidak berubah.
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, crystal, gem, glowSprite, outline, sph, type V3 } from "./builders";
import { taper, lathe, plate, ring as hring } from "./heroKit";
import type { BossRig } from "./bosses";

const PI = Math.PI;
const TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const grp = (p: THREE.Object3D, x: number, y: number, z: number) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
const ease = (v: number, w: number, k: number, dt: number) => v + (w - v) * (1 - Math.exp(-k * dt));
const busy = (e: Enemy) => e.wind > 0 && e.freezeT <= 0;
function caster() { let last = 0, t = 99; return (e: Enemy, dt: number) => { if (e.wind > last + 0.25) t = 0; else t += dt; last = e.wind; return t; }; }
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
/** Robekan kain compang-camping: pita meruncing yang melambai. */
function rag(w: number, len: number) {
  return plate([[-w, 0], [w, 0], [w * 0.8, -len * 0.55], [w * 0.35, -len * 0.8], [0.05, -len], [-w * 0.3, -len * 0.7], [-w * 0.75, -len * 0.5]], 0.025, 0.006);
}

// =====================================================================================
/** Malaikat Maut: wraith bertudung raksasa melayang, tengkorak di kegelapan tudung, rusuk terbuka dengan api jiwa,
 *  lengan tulang panjang & sabit maut besar yang bentuknya jelas. */
export function reaperHD(): BossRig {
  const root = new THREE.Group();
  const ROBE = 0x07060b, ROBE2 = 0x15111d, ROBE3 = 0x251c31, BONE = 0xe6dcc6, BONE2 = 0xa89a82, SOUL = 0xa45cff, HOT = 0xf2d8ff, METAL = 0x2b2833, EDGE = 0xdcd6ea;
  const body = grp(root, 0, 0.9, 0);
  const rb = new PB()
    .add(lathe([[0.02, -0.2], [0.75, -0.15], [0.68, 0.5], [0.55, 1.2], [0.6, 1.75], [0.32, 2.0], [0.02, 2.02]], 26), ROBE)
    .add(lathe([[0.5, 1.95], [0.95, 1.85], [0.8, 1.55], [0.4, 1.6]], 22), ROBE2)            // mantel bahu
    // rongga dada terbuka: rusuk tulang & api jiwa di dalamnya
    .add(sph(0.3, 16, 12), SOUL, [0, 1.3, 0.32], Z, [1, 1.2, 0.6], "glow")
    .add(sph(0.14, 12, 8), HOT, [0, 1.3, 0.42], Z, 1, "glow")
    .add(taper([[0, 0.85, 0.42], [0, 1.25, 0.47], [0, 1.7, 0.42]], 0.05, 0.04, 8, 6), BONE2);
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) rb.add(hring(0.3 - Math.abs(i - 2) * 0.03, 0.028, 1.6, 20), BONE, [s * 0.02, 1.62 - i * 0.15, 0.32], [PI / 2, 0, s > 0 ? -0.2 : PI + 0.2]);
  // rantai jiwa melilit badan
  for (let i = 0; i < 14; i++) { const a = i * 0.55; rb.add(hring(0.06, 0.018, TAU, 10), METAL, [Math.sin(a) * 0.68, 0.45 + i * 0.07, Math.cos(a) * 0.62], [i % 2 ? PI / 2 : 0, a, 0]); }
  rb.build(body);
  body.add(at(glowSprite(SOUL, 2.4, 0.7), 0, 1.3, 0.45));
  // ekor jubah compang-camping (tanpa kaki — melayang)
  const rags = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * TAU, g = grp(body, Math.sin(a) * 0.68, -0.12, Math.cos(a) * 0.68);
    g.rotation.y = a;
    new PB().add(rag(0.2, 1.0 + (i % 4) * 0.35), i % 3 ? ROBE : ROBE2).build(g);
    return { g, i };
  });
  // tudung lancip besar; tengkorak tenggelam di dalam kegelapannya
  const head = grp(body, 0, 2.15, 0.05);
  new PB()
    .add(lathe([[0.02, 0.95], [0.18, 0.75], [0.42, 0.35], [0.5, -0.05], [0.46, -0.3], [0.38, -0.32]], 22, -PI * 0.78, PI * 1.56), ROBE, [0, 0, -0.05], [0, PI, 0])
    .add(taper([[0, 0.6, -0.15], [0, 0.95, -0.5], [0, 1.0, -0.9]], 0.18, 0.02, 10, 8), ROBE)
    .add(sph(0.3, 16, 12), 0x020104, [0, 0.02, -0.02], Z, [1.05, 1.15, 0.9])           // bayangan dalam tudung
    .add(sph(0.22, 16, 12), BONE, [0, 0.0, 0.12], Z, [0.9, 1.05, 0.95])                // tengkorak
    .add(sph(0.06, 8, 6), 0x050307, [0.08, 0.04, 0.3]).add(sph(0.06, 8, 6), 0x050307, [-0.08, 0.04, 0.3])
    .add(sph(0.03, 8, 6), SOUL, [0.08, 0.04, 0.33], Z, 1, "glow").add(sph(0.03, 8, 6), SOUL, [-0.08, 0.04, 0.33], Z, 1, "glow")
    .add(cone(0.03, 0.06, 3), 0x050307, [0, -0.06, 0.32], [PI, 0, 0])
    .build(head);
  const eyes = glowSprite(SOUL, 0.7, 0.95); eyes.position.set(0, 0.04, 0.36); head.add(eyes);
  const jaw = grp(head, 0, -0.12, 0.12);
  const jp = new PB().add(sph(0.13, 10, 8), BONE, [0, -0.04, 0.05], Z, [1, 0.45, 1]);
  for (let i = 0; i < 6; i++) jp.add(box(0.025, 0.04, 0.025), BONE, [(i - 2.5) * 0.032, 0.02, 0.15]);
  jp.build(jaw);
  // lengan: lengan jubah lebar + tulang lengan bawah & jari panjang bercakar
  const arms = [1, -1].map((s) => {
    const sh = grp(body, s * 0.62, 1.78, 0.05);
    new PB().add(lathe([[0.1, 0], [0.18, -0.3], [0.32, -0.85], [0.3, -0.95]], 14), ROBE2, [s * 0.04, 0, 0])
      .add(rag(0.18, 0.6), ROBE, [s * 0.05, -0.85, -0.12]).build(sh);
    const el = grp(sh, s * 0.05, -0.9, 0.02);
    const lo = new PB().add(taper([[0, 0, 0], [0, -0.35, 0.05], [0, -0.7, 0.1]], 0.05, 0.04, 6, 6), BONE)
      .add(taper([[s * 0.05, 0, 0], [s * 0.05, -0.68, 0.08]], 0.03, 0.025, 4, 6), BONE2)
      .add(box(0.13, 0.1, 0.06), BONE, [0, -0.78, 0.12]);
    for (let f = 0; f < 4; f++) lo.add(taper([[(f - 1.5) * 0.035, -0.82, 0.14], [(f - 1.5) * 0.05, -1.0, 0.24], [(f - 1.5) * 0.05, -1.15, 0.4]], 0.018, 0.006, 6, 5), BONE);
    lo.build(el);
    return { sh, el, s };
  });
  // SABIT MAUT: gagang panjang melengkung, bilah lengkung besar menghadap ke depan dengan mata roh menyala
  const scythe = grp(arms[0]!.el, 0, -0.85, 0.15);
  const sp = new PB().add(taper([[0, -1.6, 0], [0.04, 0, 0], [0, 1.4, 0], [-0.1, 2.5, 0]], 0.05, 0.045, 14, 8), METAL);
  for (let i = 0; i < 6; i++) sp.add(hring(0.06, 0.016, TAU, 10), BONE2, [0, -1.2 + i * 0.5, 0], [PI / 2, 0, 0]);
  const blade: [number, number][] = [[0, 0.12], [0.6, 0.3], [1.4, 0.25], [2.2, -0.05], [2.9, -0.6], [3.15, -1.0], [2.6, -0.62], [1.9, -0.32], [1.1, -0.14], [0.3, -0.12], [0, -0.12]];
  sp.add(plate(blade, 0.05, 0.01), EDGE, [-0.1, 2.45, 0], [0, -PI / 2, 0])
    .add(plate([[0.3, -0.12], [1.1, -0.14], [1.9, -0.32], [2.6, -0.62], [3.15, -1.0], [2.5, -0.5], [1.8, -0.2], [1.0, -0.04], [0.3, -0.02]], 0.07, 0), SOUL, [-0.1, 2.45, 0], [0, -PI / 2, 0], 1, "glow")
    .add(sph(0.13, 12, 10), BONE, [-0.1, 2.5, 0.02], Z, [1, 1.1, 1.05])
    .add(sph(0.03, 6, 5), HOT, [-0.06, 2.53, 0.13], Z, 1, "glow").add(sph(0.03, 6, 5), HOT, [-0.14, 2.53, 0.13], Z, 1, "glow")
    .aim(crystal(0.05, 0.4, 5, 0.25), BONE2, [0, -1.65, 0], [0, -1, 0]);
  sp.build(scythe);
  // lentera jiwa yang mengorbit
  const souls = grp(root, 0, 2.0, 0);
  const soulSprites = Array.from({ length: 6 }, (_, i) => { const g = glowSprite(SOUL, 0.85, 0.85); g.position.set(Math.cos((i * TAU) / 6) * 2.2, 0, Math.sin((i * TAU) / 6) * 2.2); souls.add(g); return g; });
  outline(root, 150);
  const cast = caster();
  return {
    root, scale: 1.75,
    update(e, t, dt) {
      const ct = cast(e, dt), sweep = busy(e) && e.attack === 0, hands = busy(e) && e.attack === 1;
      body.position.y = 0.9 + Math.sin(t * 1.7) * 0.15 + e.y + (hands ? 0.35 : 0);
      souls.rotation.y = t * (busy(e) ? 2.6 : 0.6);
      souls.position.y = body.position.y + 1.1;
      soulSprites.forEach((s, i) => (s.position.y = Math.sin(t * 2 + i * 1.7) * 0.45));
      for (const { g, i } of rags) g.rotation.x = 0.25 + Math.sin(t * 2.8 + i * 1.3) * 0.3;
      let spin = 0;
      if (sweep) spin = ct < 1.0 ? -0.5 * Math.min(1, ct * 2) : ct < 1.75 ? -0.5 + ((ct - 1.0) / 0.75) * (TAU + 0.5) : ct < 1.9 ? TAU : ct < 2.7 ? TAU + ((ct - 1.9) / 0.8) * TAU : TAU * 2;
      body.rotation.y = spin;
      body.rotation.x = hands ? -0.15 : 0.06;
      head.rotation.set(hands ? -0.4 : 0.1 + Math.sin(t * 0.9) * 0.06, Math.sin(t * 0.6) * 0.15, 0);
      jaw.rotation.x = hands || sweep ? 0.55 + Math.sin(t * 24) * 0.1 : 0.06;
      eyes.scale.setScalar(busy(e) ? 1.2 + Math.sin(t * 14) * 0.25 : 0.75);
      const [R, L] = arms as [typeof arms[0], typeof arms[0]];
      if (sweep) { R.sh.rotation.set(-1.5, 0, 1.1); R.el.rotation.x = -0.2; L.sh.rotation.set(-1.3, 0, -1.0); L.el.rotation.x = -0.4; }
      else if (hands) { R.sh.rotation.set(-2.7, 0, 0.5); R.el.rotation.x = -0.1; L.sh.rotation.set(-2.7 + Math.sin(t * 10) * 0.1, 0, -0.5); L.el.rotation.x = -0.1; }
      else { R.sh.rotation.set(-0.45 + Math.sin(t * 1.4) * 0.06, 0, 0.25); R.el.rotation.x = -1.0; L.sh.rotation.set(-0.35, 0, -0.3); L.el.rotation.x = -0.6 + Math.sin(t * 2) * 0.1; }
      scythe.rotation.x = ease(scythe.rotation.x, sweep ? PI / 2 + 0.15 : hands ? 0.2 : PI / 2 - 0.35, 12, dt);
      scythe.rotation.z = ease(scythe.rotation.z, sweep ? -0.6 : 0.25, 12, dt);
    },
  };
}

// =====================================================================================
/** Wendigo: raksasa kurus kering membungkuk, tengkorak rusa dengan tanduk bercabang lebar, tulang belakang & rusuk menonjol,
 *  lengan sangat panjang bercakar, kaki rusa ber-kuku, mantel bulu compang-camping. */
export function wendigoHD(): BossRig {
  const root = new THREE.Group();
  const SKIN = 0x7c766c, SKIN2 = 0x544e45, SKIN3 = 0x35302a, FUR = 0x1d1713, BONE = 0xe8dfca, ANT = 0x2c241d, ANT2 = 0x4a3d30, CLAW = 0x15110e, EYE = 0xff2f2f;
  const hips = grp(root, 0, 2.05, -0.15);
  const torso = grp(hips, 0, 0, 0);
  const tb = new PB()
    .add(taper([[0, 0, 0], [0, 0.45, 0.12], [0, 0.95, 0.35], [0, 1.25, 0.55]], 0.3, 0.42, 16, 12), SKIN)
    .add(sph(0.45, 16, 12), SKIN, [0, 1.15, 0.5], Z, [1.25, 0.85, 0.85])        // dada & bahu
    .add(taper([[0, 0.1, 0.12], [0, 0.55, 0.28]], 0.18, 0.24, 8, 10), SKIN2);    // perut cekung
  for (let i = 0; i < 6; i++) for (const s of [1, -1]) tb.add(hring(0.3 - Math.abs(i - 2) * 0.025, 0.03, 1.5, 18), BONE, [s * 0.02, 1.05 - i * 0.13, 0.48 - i * 0.04], [PI / 2 + 0.5, 0, s > 0 ? -0.1 : PI + 0.1]);
  for (let i = 0; i < 10; i++) tb.aim(cone(0.07, 0.22, 5), BONE, [0, 0.1 + i * 0.13, -0.18 + i * 0.07], [0, 0.5, -1]);   // duri tulang belakang
  // mantel bulu compang-camping di bahu
  for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; tb.aim(cone(0.14, 0.75, 5), i % 2 ? FUR : SKIN3, [Math.cos(a) * 0.62, 1.3, 0.45 + Math.sin(a) * 0.4], [Math.cos(a) * 0.6, -0.8, Math.sin(a) * 0.4]); }
  tb.build(torso);
  const neck = grp(torso, 0, 1.35, 0.72);
  new PB().add(taper([[0, 0, 0], [0, 0.15, 0.25], [0, 0.22, 0.48]], 0.15, 0.12, 8, 8), SKIN2).build(neck);
  const head = grp(neck, 0, 0.24, 0.52);
  const hp = new PB()
    .add(sph(0.24, 14, 12), BONE, [0, 0.05, -0.02], Z, [0.95, 0.9, 1.1])
    .add(taper([[0, 0.0, 0.12], [0, -0.06, 0.42], [0, -0.1, 0.62]], 0.16, 0.08, 10, 8), BONE)
    .add(box(0.1, 0.04, 0.22), 0x2a241e, [0, -0.04, 0.55])
    .add(sph(0.075, 8, 6), 0x050404, [0.12, 0.08, 0.15], Z, [1, 1.1, 0.7]).add(sph(0.075, 8, 6), 0x050404, [-0.12, 0.08, 0.15], Z, [1, 1.1, 0.7])
    .add(sph(0.035, 6, 5), EYE, [0.12, 0.08, 0.19], Z, 1, "glow").add(sph(0.035, 6, 5), EYE, [-0.12, 0.08, 0.19], Z, 1, "glow");
  for (const s of [1, -1]) {
    // tanduk rusa bercabang lebar & gelap (kontras dengan tengkorak pucat)
    hp.add(taper([[s * 0.13, 0.2, -0.05], [s * 0.35, 0.55, -0.2], [s * 0.6, 1.0, -0.15], [s * 0.85, 1.5, -0.35], [s * 0.8, 2.0, -0.55]], 0.07, 0.015, 18, 7), ANT)
      .add(taper([[s * 0.36, 0.58, -0.2], [s * 0.75, 0.72, 0.0], [s * 1.05, 0.95, 0.15]], 0.045, 0.012, 10, 6), ANT2)
      .add(taper([[s * 0.6, 1.0, -0.15], [s * 0.95, 1.2, 0.1], [s * 1.2, 1.5, 0.1]], 0.04, 0.012, 10, 6), ANT2)
      .add(taper([[s * 0.83, 1.45, -0.33], [s * 1.15, 1.75, -0.2], [s * 1.25, 2.1, -0.35]], 0.035, 0.01, 10, 6), ANT)
      .add(taper([[s * 0.5, 0.85, -0.18], [s * 0.45, 1.2, -0.5], [s * 0.35, 1.5, -0.8]], 0.035, 0.01, 10, 6), ANT2);
    for (let i = 0; i < 4; i++) hp.aim(cone(0.02, 0.12, 4), BONE, [s * 0.06, -0.14, 0.28 + i * 0.08], [0, -1, 0.1]);
  }
  hp.build(head);
  const eyeGlow = glowSprite(EYE, 0.8, 0.8); eyeGlow.position.set(0, 0.08, 0.25); head.add(eyeGlow);
  const jaw = grp(head, 0, -0.13, 0.12);
  const jp = new PB().add(taper([[0, 0, 0], [0, -0.03, 0.3], [0, -0.05, 0.48]], 0.1, 0.05, 8, 6), BONE);
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) jp.aim(cone(0.018, 0.1, 4), BONE, [s * 0.045, 0.0, 0.14 + i * 0.08], [0, 1, 0]);
  jp.build(jaw);
  const arms = [1, -1].map((s) => {
    const sh = grp(torso, s * 0.6, 1.2, 0.5);
    new PB().add(sph(0.16, 10, 8), SKIN2).add(taper([[0, 0, 0], [s * 0.05, -0.6, 0.02], [s * 0.08, -1.15, 0.05]], 0.12, 0.08, 8, 8), SKIN).build(sh);
    const el = grp(sh, s * 0.08, -1.15, 0.05);
    const lo = new PB().add(sph(0.09, 8, 6), SKIN2).add(taper([[0, 0, 0], [0, -0.55, 0.08], [0, -1.05, 0.15]], 0.08, 0.06, 8, 8), SKIN)
      .add(box(0.16, 0.2, 0.08), SKIN2, [0, -1.15, 0.17]);
    for (let f = 0; f < 4; f++) lo.add(taper([[(f - 1.5) * 0.045, -1.22, 0.18], [(f - 1.5) * 0.075, -1.6, 0.3], [(f - 1.5) * 0.085, -1.95, 0.58]], 0.03, 0.005, 10, 6), f % 2 ? CLAW : 0x2c241e);
    lo.build(el);
    return { sh, el, s };
  });
  const legs = [1, -1].map((s) => {
    const hip = grp(hips, s * 0.32, -0.05, 0);
    new PB().add(taper([[0, 0.1, 0], [0, -0.35, 0.2], [0, -0.7, 0.38]], 0.2, 0.11, 10, 8), SKIN).build(hip);
    const knee = grp(hip, 0, -0.7, 0.38);
    const kp = new PB().add(taper([[0, 0, 0], [0, -0.4, -0.25], [0, -0.75, -0.4]], 0.1, 0.06, 8, 8), SKIN2)
      .add(taper([[0, -0.75, -0.4], [0, -1.05, -0.25], [0, -1.32, -0.12]], 0.06, 0.05, 6, 6), SKIN3)
      .add(cone(0.1, 0.16, 6), CLAW, [0.04, -1.36, -0.06], [PI, 0, 0]).add(cone(0.1, 0.16, 6), CLAW, [-0.04, -1.36, -0.06], [PI, 0, 0]);
    kp.build(knee);
    return { hip, knee, s };
  });
  const mist = grp(root, 0, 0.4, 0);
  for (let i = 0; i < 5; i++) mist.add(at(glowSprite(0x6b5a6a, 2.4, 0.18), Math.cos(i * 1.3) * 0.9, 0, Math.sin(i * 1.3) * 0.9));
  outline(root, 150);
  const cast = caster(), move = mover();
  let air = 0;
  return {
    root, scale: 1.75,
    update(e, t, dt) {
      const m = move(e, dt), ph = e.anim * 5;
      cast(e, dt);
      air = ease(air, e.y > 0.25 ? 1 : 0, 14, dt);
      const howl = busy(e) && e.attack === 1, pounce = busy(e) && e.attack === 0;
      root.position.y = e.y;
      hips.position.y = 2.05 + Math.abs(Math.sin(ph)) * 0.08 * m - (pounce && air < 0.5 ? 0.35 : 0);
      torso.rotation.x = ease(torso.rotation.x, 0.4 + 0.15 * m + (howl ? -0.65 : 0) + air * 0.35 + Math.sin(t * 1.3) * 0.03, 10, dt);
      const twitch = Math.sin(t * 13) > 0.92 ? Math.sin(t * 60) * 0.14 : 0;
      neck.rotation.x = howl ? -0.9 : -0.3 + Math.sin(t * 1.5) * 0.05;
      head.rotation.set(howl ? -0.55 : 0.15, Math.sin(t * 0.8) * 0.2, twitch);
      jaw.rotation.x = howl ? 0.85 + Math.sin(t * 30) * 0.08 : air > 0.2 || pounce ? 0.6 : 0.12 + Math.sin(t * 3) * 0.06;
      eyeGlow.scale.setScalar(busy(e) ? 1.3 + Math.sin(t * 18) * 0.25 : 0.8);
      mist.rotation.y = t * 0.4;
      for (const { sh, el, s } of arms) {
        if (air > 0.1 || pounce) { sh.rotation.set(-2.0 * Math.max(air, 0.6), 0, s * 0.4); el.rotation.x = -0.35; }
        else if (howl) { sh.rotation.set(-0.7, 0, s * 1.5); el.rotation.x = -0.8 + Math.sin(t * 20) * 0.05; }
        else { sh.rotation.set(0.25 - Math.sin(ph) * s * 0.55 * m + Math.sin(t * 1.4 + s) * 0.05, 0, s * 0.12); el.rotation.x = -0.25 - Math.max(0, Math.sin(ph * s)) * 0.3 * m; }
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
/** Hantu Salju: banshee es melayang — gaun es berlapis tembus cahaya, rambut perak panjang berkibar,
 *  wajah topeng pucat bermata biru menyala, mahkota kristal, lengan kurus panjang. */
export function snowWraithHD(): BossRig {
  const root = new THREE.Group();
  const DRESS = 0xcfeeff, DRESS2 = 0x8fcdf0, DEEP = 0x3d6f99, SKIN = 0xe8f4ff, HAIR = 0xf2f8ff, ICE = 0x7fdcff, GLOW = 0x9ff0ff;
  const body = grp(root, 0, 0.8, 0);
  const b = new PB()
    .add(lathe([[0.02, -0.1], [0.85, -0.05], [0.7, 0.45], [0.42, 1.05], [0.26, 1.45], [0.3, 1.7], [0.18, 1.85], [0.02, 1.86]], 26), DRESS)
    .add(lathe([[0.9, 0.05], [0.78, 0.4], [0.5, 0.95], [0.44, 0.96]], 24), DRESS2, Z, Z, 1, "ice")
    .add(hring(0.27, 0.03, TAU, 32), ICE, [0, 1.45, 0], [PI / 2, 0, 0], 1, "glow")
    .add(gem(0.12, 0.35, 0.5), GLOW, [0, 1.6, 0.25], Z, 1, "glow");
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; b.aim(crystal(0.08, 0.5 + (i % 3) * 0.2, 5, 0.25), i % 2 ? ICE : DRESS, [Math.sin(a) * 0.78, 0.0, Math.cos(a) * 0.78], [Math.sin(a) * 0.4, -1, Math.cos(a) * 0.4], 1, i % 2 ? "glow" : "ice"); }
  b.build(body);
  const tails = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * TAU, g = grp(body, Math.sin(a) * 0.75, -0.05, Math.cos(a) * 0.75);
    g.rotation.y = a;
    new PB().add(rag(0.2, 0.8 + (i % 3) * 0.35), i % 2 ? DRESS2 : DRESS, Z, Z, 1, "ice").build(g);
    return { g, i };
  });
  const head = grp(body, 0, 2.05, 0.02);
  const hp = new PB()
    .add(sph(0.22, 16, 12), SKIN, [0, 0, 0.02], Z, [0.9, 1.08, 0.95])
    .add(box(0.12, 0.03, 0.03), 0x1a3550, [0.08, 0.03, 0.2], [0, 0, -0.15]).add(box(0.12, 0.03, 0.03), 0x1a3550, [-0.08, 0.03, 0.2], [0, 0, 0.15])
    .add(sph(0.035, 8, 6), GLOW, [0.08, 0.02, 0.21], Z, 1, "glow").add(sph(0.035, 8, 6), GLOW, [-0.08, 0.02, 0.21], Z, 1, "glow")
    .add(lathe([[0.02, 0.3], [0.24, 0.18], [0.26, -0.05], [0.24, -0.2]], 18, PI * 0.25, PI * 1.5), HAIR, [0, 0, -0.02], [0, PI, 0]);
  for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; hp.aim(crystal(0.035, 0.22 + (i === 3 ? 0.18 : (i % 2) * 0.08), 5, 0.25), ICE, [Math.sin(a) * 0.2, 0.2, Math.cos(a) * 0.12], [Math.sin(a) * 0.3, 1, 0], 1, "glow"); }
  hp.build(head);
  const eyes = glowSprite(GLOW, 0.6, 0.9); eyes.position.set(0, 0.02, 0.25); head.add(eyes);
  const mouth = grp(head, 0, -0.1, 0.18);
  new PB().add(sph(0.04, 8, 6), 0x0a1a2a, Z, Z, [1, 0.6, 0.5]).build(mouth);
  // rambut panjang berkibar (pita-pita di belakang)
  const hair = Array.from({ length: 7 }, (_, i) => {
    const g = grp(head, (i - 3) * 0.06, 0.05, -0.15);
    new PB().add(rag(0.06, 1.4 + (i % 3) * 0.3), HAIR).build(g);
    return { g, i };
  });
  const arms = [1, -1].map((s) => {
    const sh = grp(body, s * 0.3, 1.72, 0);
    new PB().add(taper([[0, 0, 0], [s * 0.04, -0.4, 0], [s * 0.06, -0.75, 0.02]], 0.055, 0.045, 8, 8), SKIN)
      .add(lathe([[0.06, 0], [0.1, -0.3], [0.2, -0.7], [0.18, -0.75]], 12), DRESS2, [s * 0.03, -0.05, 0], Z, 1, "ice").build(sh);
    const el = grp(sh, s * 0.06, -0.75, 0.02);
    const lo = new PB().add(taper([[0, 0, 0], [0, -0.35, 0.04], [0, -0.65, 0.06]], 0.045, 0.035, 8, 6), SKIN);
    for (let f = 0; f < 4; f++) lo.add(taper([[(f - 1.5) * 0.025, -0.68, 0.07], [(f - 1.5) * 0.035, -0.85, 0.12], [(f - 1.5) * 0.035, -0.95, 0.2]], 0.012, 0.004, 6, 5), ICE, Z, Z, 1, "glow");
    lo.build(el);
    return { sh, el, s };
  });
  const orbit = grp(root, 0, 1.6, 0);
  for (let i = 0; i < 8; i++) new PB().aim(crystal(0.08, 0.45, 5, 0.3), i % 2 ? GLOW : DRESS, [Math.cos((i * TAU) / 8) * 1.8, Math.sin(i * 2.1) * 0.4, Math.sin((i * TAU) / 8) * 1.8], [0, 1, 0], 1, "glow").build(orbit);
  root.add(at(glowSprite(GLOW, 3.0, 0.3), 0, 2.2, 0));
  outline(root, 150);
  const cast = caster();
  return {
    root, scale: 1.7,
    update(e, t, dt) {
      cast(e, dt);
      const storm = busy(e) && e.attack === 0, scream = busy(e) && e.attack === 1;
      body.position.y = 0.8 + e.y + Math.sin(t * 1.5) * 0.18;
      body.rotation.x = scream ? -0.2 : 0.05;
      orbit.rotation.y = t * (storm ? 3 : 0.7);
      orbit.position.y = body.position.y + 0.8;
      for (const { g, i } of tails) g.rotation.x = 0.25 + Math.sin(t * 2.6 + i * 1.1) * 0.28;
      for (const { g, i } of hair) { g.rotation.x = 0.35 + Math.sin(t * 2.2 + i) * 0.15 + (scream ? 0.6 : 0); g.rotation.z = (i - 3) * 0.08 + Math.sin(t * 1.7 + i * 0.7) * 0.1; }
      head.rotation.x = ease(head.rotation.x, scream ? -0.35 : storm ? -0.2 : 0.05, 10, dt);
      mouth.scale.setScalar(ease(mouth.scale.x, scream ? 3.2 : 1, 12, dt));
      eyes.scale.setScalar(busy(e) ? 1.3 + Math.sin(t * 16) * 0.2 : 0.7);
      for (const { sh, el, s } of arms) {
        if (storm) { sh.rotation.set(-2.8 + Math.sin(t * 4 + s) * 0.15, 0, s * 0.4); el.rotation.x = -0.15; }
        else if (scream) { sh.rotation.set(-1.2, 0, s * 1.3); el.rotation.x = -0.3; }
        else { sh.rotation.set(-0.25 + Math.sin(t * 1.2 + s) * 0.08, 0, s * 0.35); el.rotation.x = -0.5; }
      }
    },
  };
}