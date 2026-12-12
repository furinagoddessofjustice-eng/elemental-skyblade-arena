// Boss Lantai 1-25 (REVISI HD): Yeti Raksasa (5), Yuki-Onna (10), Qalupalik (15), Wendigo (20).
// Model prosedural lebih detail & seram, gerak tubuh hidup (napas, kedut, gait), pose skill yang terbaca jelas.
// Indeks pose mengikuti urutan skill di MINI_BOSSES (rules.ts).
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, crystal, gem, glowSprite, outline, sph, type V3 } from "./builders";
import { animeBody, animeFace, animeSkull, capsule, cloth, lathe, plate, ring as hring, taper } from "./heroKit";
import type { BossRig } from "./bosses";

const PI = Math.PI;
const TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const grp = (p: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
const ease = (v: number, w: number, k: number, dt: number) => v + (w - v) * (1 - Math.exp(-k * dt));
const busy = (e: Enemy) => e.wind > 0 && e.freezeT <= 0;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** Detik sejak skill terakhir dimulai (wind naik tajam = skill baru). */
function caster() { let last = 0, t = 99; return (e: Enemy, dt: number) => { if (e.wind > last + 0.25) t = 0; else t += dt; last = e.wind; return t; }; }
/** 0..1.6 seberapa cepat boss bergerak (untuk gait). */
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
/** Gumpalan bulu/helai: kerucut yang mengarah ke `dir`. */
const tuft = (pb: PB, p: V3, dir: V3, len: number, r: number, col: number) => pb.aim(cone(r, len, 7), col, p, dir);
/** Pita kain/rambut meruncing. */
const strip = (w: number, len: number) => plate([[-w, 0], [w, 0], [w * 0.85, -len * 0.6], [w * 0.4, -len * 0.88], [0, -len], [-w * 0.4, -len * 0.85], [-w * 0.85, -len * 0.55]], 0.02, 0.006);

// =====================================================================================
/** YETI RAKSASA (Lantai 5): kera salju purba yang buas — bulu putih kebiruan berlapis tebal, wajah biru gelap
 *  penuh bekas luka beku, alis tebal, mata kecil menyala biru es, rahang besar bertaring, tanduk es melengkung
 *  ke depan, gunung kristal es di punggung, lengan raksasa lebih panjang dari kaki dengan kepalan bercakar. */
export function yetiHD(): BossRig {
  const root = new THREE.Group();
  const FUR = 0xe9f2fb, FUR2 = 0xc8d9ea, FUR3 = 0x9fb4cc, SKIN = 0x34425a, SKIN2 = 0x232d3f, ICE = 0x8fe6ff, GLOW = 0x7ff4ff,
    HORN = 0xd6f2ff, CLAW = 0x1a1f2a, GUM = 0x6a1a2c, TOOTH = 0xf2efe4, SCAR = 0x7a2a3a, MOUTH_DARK = 0x12060a;
  const hips = grp(root, 0, 1.15, -0.25);
  const torso = grp(hips);
  const tb = new PB()
    .add(sph(0.95, 28, 22), FUR, [0, 0.95, 0.3], Z, [1.3, 1.05, 1.0])        // dada raksasa
    .add(sph(0.75, 24, 18), FUR2, [0, 0.35, 0.05], Z, [1.15, 0.9, 0.95])      // perut
    .add(sph(0.8, 24, 18), FUR, [0, 1.35, -0.1], Z, [1.25, 0.8, 1.0])          // punuk
    .add(sph(0.5, 22, 16), FUR3, [0, 0.95, 1.0], Z, [1.15, 1.1, 0.35])          // dada bulu kelabu
    .add(sph(0.3, 18, 14), FUR2, [0.28, 1.05, 1.08], Z, [1, 0.8, 0.4]).add(sph(0.3, 18, 14), FUR2, [-0.28, 1.05, 1.08], Z, [1, 0.8, 0.4]);
  // bekas luka cakar beku di dada
  for (let i = 0; i < 3; i++) tb.add(box(0.05, 0.55, 0.03), SCAR, [-0.25 + i * 0.12, 0.95, 1.2], [0.1, 0, 0.5]);
  // bulu berlapis menutup seluruh badan (mengarah ke bawah, kusut)
  for (let r = 0; r < 6; r++) for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU, y = 1.65 - r * 0.3, rr = 1.05 + Math.sin(r * 0.9) * 0.18;
    if (Math.cos(a) > 0.55 && r > 0 && r < 4) continue; // dada depan terbuka
    tuft(tb, [Math.sin(a) * rr * 1.1, y, Math.cos(a) * rr * 0.9 + 0.15], [Math.sin(a) * 0.5, -1, Math.cos(a) * 0.35], 0.55 + (i % 3) * 0.12, 0.17, r % 2 ? FUR2 : i % 4 ? FUR : FUR3);
  }
  // gunung kristal es di punggung
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.32, h = 0.6 + (4 - Math.abs(i - 4)) * 0.22;
    tb.aim(crystal(0.16, h, 6, 0.2), i % 2 ? ICE : HORN, [Math.sin(a) * 0.7, 1.75 - Math.abs(i - 4) * 0.08, -0.55 + Math.cos(a) * 0.1], [Math.sin(a) * 0.6, 1, -0.7], 1, i % 2 ? "glow" : "ice");
  }
  // REVISI: pembeda dari mob kroco — kalung tengkorak & tulang mangsa, pelindung bahu es bergerigi, noda darah beku
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.28, px = Math.sin(a) * 0.95, pz = 1.02 + Math.cos(a) * 0.18 - 0.18, py = 1.42 - Math.cos(a) * 0.22 + 0.22 - Math.abs(i - 3) * 0.02;
    if (i % 2 === 0) {
      tb.add(sph(0.12, 12, 10), 0xe8e0c8, [px, py - 0.05, pz + 0.05], Z, [1, 1.1, 0.9])               // tengkorak
        .add(sph(0.032, 8, 6), 0x080404, [px - 0.04, py - 0.03, pz + 0.15]).add(sph(0.032, 8, 6), 0x080404, [px + 0.04, py - 0.03, pz + 0.15])
        .add(sph(0.022, 8, 6), 0xff2a1a, [px - 0.04, py - 0.03, pz + 0.16], Z, 1, "glow").add(sph(0.022, 8, 6), 0xff2a1a, [px + 0.04, py - 0.03, pz + 0.16], Z, 1, "glow");
    } else tb.aim(cone(0.035, 0.26, 6), 0xd8d0b8, [px, py, pz + 0.05], [0, -1, 0.2]);                // taring/tulang
  }
  tb.add(taper([[-0.95, 1.5, 0.75], [-0.5, 1.28, 1.05], [0, 1.2, 1.15], [0.5, 1.28, 1.05], [0.95, 1.5, 0.75]], 0.025, 0.025, 20, 6), 0x5a3a2a); // tali kalung
  for (const s of [1, -1]) {
    for (let k = 0; k < 5; k++) tb.aim(crystal(0.12, 0.5 + k * 0.08, 5, 0.2), k % 2 ? ICE : HORN, [s * (1.0 + k * 0.05), 1.55 - k * 0.04, 0.35 - k * 0.12], [s * 0.9, 0.7, -0.2], 1, k % 2 ? "glow" : "ice");
  }
  for (let i = 0; i < 5; i++) tb.add(sph(0.09 + (i % 2) * 0.05, 10, 8), 0x7a1020, [-0.3 + i * 0.15, 0.7 - (i % 3) * 0.12, 1.12], Z, [1.3, 0.8, 0.3]); // darah beku di dada
  tb.build(torso);
  // kepala menunduk di depan bahu
  const head = grp(torso, 0, 1.5, 0.95);
  const hp = new PB()
    .add(sph(0.48, 24, 18), FUR, [0, 0.12, -0.12], Z, [1.1, 1.0, 1.0])
    .add(sph(0.38, 22, 16), SKIN, [0, 0.02, 0.16], Z, [1.0, 0.95, 0.8])        // wajah
    .add(sph(0.24, 18, 14), SKIN2, [0, -0.1, 0.4], Z, [1.25, 0.55, 0.7])       // moncong lebar rata (kera)
    .add(box(0.16, 0.05, 0.05), 0x0e121a, [0, -0.04, 0.57], [0.3, 0, 0])        // lubang hidung pipih
    .add(box(0.36, 0.13, 0.08), MOUTH_DARK, [0, -0.22, 0.47])                   // mulut menganga gelap
    .add(box(0.36, 0.035, 0.06), GUM, [0, -0.16, 0.49])                         // gusi atas
    .add(box(0.62, 0.1, 0.16), SKIN2, [0, 0.21, 0.38], [-0.15, 0, 0]);         // alis tebal menonjol
  for (let k = 0; k < 4; k++) hp.add(box(0.2 - k * 0.03, 0.015, 0.02), 0x1a2232, [0, 0.0 + k * 0.035, 0.5 - k * 0.02], [0.4, 0, 0]); // kerut moncong menggeram
  for (let k = 0; k < 6; k++) hp.aim(cone(0.018, 0.07, 5), TOOTH, [(k - 2.5) * 0.045, -0.18, 0.5], [0, -1, 0.05]);  // gigi atas
  for (const s of [1, -1]) {
    hp.add(sph(0.075, 12, 10), 0x06080c, [s * 0.15, 0.1, 0.42], Z, [1.2, 0.7, 0.6])    // rongga mata dalam
      .add(sph(0.042, 10, 8), 0xff3020, [s * 0.15, 0.1, 0.47], Z, [1.3, 0.7, 0.6], "glow")  // REVISI: mata merah darah menyala (beda dari mob)
      .add(box(0.2, 0.04, 0.05), FUR2, [s * 0.16, 0.25, 0.45], [0, 0, s * -0.35])      // alis bulu menukik (marah)
      // tanduk es melengkung ke depan (seperti domba buas)
      .add(taper([[s * 0.32, 0.32, -0.05], [s * 0.6, 0.55, -0.15], [s * 0.78, 0.45, 0.15], [s * 0.7, 0.15, 0.4], [s * 0.55, 0.05, 0.55]], 0.12, 0.02, 18, 10), HORN, Z, Z, 1, "ice")
      .add(taper([[s * 0.34, 0.33, -0.05], [s * 0.6, 0.56, -0.14], [s * 0.77, 0.46, 0.15]], 0.06, 0.03, 10, 8), ICE, Z, Z, 1, "glow");
    // jambang bulu kusut di pipi
    for (let k = 0; k < 4; k++) tuft(hp, [s * (0.32 + k * 0.03), -0.05 - k * 0.08, 0.15], [s, -0.6, 0.1], 0.38, 0.09, k % 2 ? FUR2 : FUR);
  }
  for (let k = 0; k < 7; k++) tuft(hp, [(k - 3) * 0.1, 0.48, -0.1], [(k - 3) * 0.2, 0.6, -1], 0.45, 0.1, k % 2 ? FUR : FUR2);
  // taring atas besar
  for (const s of [1, -1]) hp.aim(cone(0.045, 0.26, 8), TOOTH, [s * 0.15, -0.18, 0.48], [s * 0.05, -1, 0.1]);
  // darah menetes dari moncong & taring
  for (let k = 0; k < 5; k++) hp.add(sph(0.03, 8, 6), 0x8a0c1c, [(k - 2) * 0.07, -0.27 - (k % 2) * 0.05, 0.5], Z, [1, 1.8, 1]);
  hp.build(head);
  const eyeGlow = at(glowSprite(0xff3a20, 0.75, 0.75), 0, 0.1, 0.5); head.add(eyeGlow);
  const jaw = grp(head, 0, -0.22, 0.25);
  const jp = new PB().add(sph(0.24, 16, 12), SKIN2, [0, -0.06, 0.15], Z, [1.1, 0.55, 1.1]).add(box(0.32, 0.04, 0.3), GUM, [0, 0.02, 0.18]);
  for (const s of [1, -1]) jp.aim(cone(0.04, 0.2, 8), TOOTH, [s * 0.13, 0.0, 0.26], [0, 1, 0.1]);
  for (let k = 0; k < 4; k++) tuft(jp, [(k - 1.5) * 0.1, -0.15, 0.1], [0, -1, 0.2], 0.3, 0.07, FUR2);
  jp.build(jaw);
  const breath = at(glowSprite(0xdaf6ff, 1.3, 0), 0, -0.1, 0.9); head.add(breath);
  // lengan raksasa
  const arms = [1, -1].map((s) => {
    const sh = grp(torso, s * 1.05, 1.2, 0.45);
    const up = new PB().add(sph(0.45, 20, 16), FUR, Z, Z, [1, 1.05, 1]).add(taper([[0, 0, 0], [s * 0.08, -0.5, 0.03], [s * 0.12, -0.95, 0.06]], 0.38, 0.3, 12, 12), FUR2);
    for (let k = 0; k < 8; k++) tuft(up, [s * 0.32, -0.1 - k * 0.11, -0.05 + (k % 2) * 0.1], [s * 0.6, -1, -0.2], 0.42, 0.1, k % 2 ? FUR : FUR3);
    up.build(sh);
    const el = grp(sh, s * 0.12, -0.95, 0.06);
    const lo = new PB().add(taper([[0, 0, 0], [0, -0.45, 0.04], [0, -0.85, 0.08]], 0.3, 0.26, 12, 12), FUR)
      .add(sph(0.36, 18, 14), SKIN, [0, -1.02, 0.12], Z, [1.05, 0.85, 1.0])     // kepalan raksasa
      .add(hring(0.28, 0.05, TAU, 20), ICE, [0, -0.7, 0.07], [PI / 2, 0, 0], 1, "ice"); // gelang es
    for (let f = 0; f < 4; f++) lo.aim(cone(0.06, 0.42, 6), 0xd8e6f0, [(f - 1.5) * 0.14, -1.12, 0.4], [0, -0.45, 1], 1, "ice"); // REVISI: cakar es panjang
    for (let f = 0; f < 3; f++) lo.add(sph(0.05, 8, 6), 0x7a1020, [(f - 1) * 0.15, -0.98, 0.4], Z, [1, 0.6, 0.5]);
    for (let k = 0; k < 6; k++) tuft(lo, [s * 0.24, -0.15 - k * 0.1, -0.08], [s * 0.5, -1, -0.3], 0.36, 0.09, k % 2 ? FUR2 : FUR);
    for (let k = 0; k < 3; k++) lo.aim(crystal(0.07, 0.35, 5, 0.2), ICE, [s * 0.22, -0.3 - k * 0.2, -0.12], [s * 0.6, 0.2, -1], 1, "glow");
    lo.build(el);
    return { sh, el, s };
  });
  const legs = [1, -1].map((s) => {
    const hip = grp(hips, s * 0.55, -0.05, 0);
    const lp = new PB().add(taper([[0, 0.1, 0], [0, -0.35, 0.12], [0, -0.6, 0.05]], 0.42, 0.33, 12, 12), FUR);
    for (let k = 0; k < 6; k++) tuft(lp, [s * 0.32, -0.1 - k * 0.09, 0.0], [s * 0.4, -1, 0], 0.35, 0.09, k % 2 ? FUR2 : FUR);
    lp.build(hip);
    const knee = grp(hip, 0, -0.6, 0.05);
    new PB().add(taper([[0, 0, 0], [0, -0.3, -0.02], [0, -0.48, 0.0]], 0.3, 0.26, 10, 10), FUR2)
      .add(sph(0.3, 16, 12), SKIN, [0, -0.52, 0.18], Z, [1.05, 0.45, 1.6])
      .aim(cone(0.05, 0.18, 6), CLAW, [0.12, -0.55, 0.62], [0, -0.2, 1]).aim(cone(0.05, 0.18, 6), CLAW, [-0.12, -0.55, 0.62], [0, -0.2, 1]).aim(cone(0.05, 0.18, 6), CLAW, [0, -0.55, 0.66], [0, -0.2, 1])
      .build(knee);
    return { hip, knee, s };
  });
  const mist = grp(root, 0, 0.35, 0);
  for (let i = 0; i < 5; i++) mist.add(at(glowSprite(0xd8eeff, 2.6, 0.2), Math.cos(i * 1.3) * 1.1, 0, Math.sin(i * 1.3) * 1.1));
  outline(root, 150);
  const cast = caster(), move = mover();
  let air = 0;
  return {
    root, scale: 2.15,
    update(e, t, dt) {
      const m = move(e, dt), ph = e.anim * 4.6, ct = cast(e, dt), b = busy(e), a = e.attack;
      air = ease(air, e.y > 0.3 ? 1 : 0, 12, dt);
      const enraged = e.hp < e.maxHp * 0.5;
      root.position.y = e.y;
      const throwing = b && a === 0, slam = b && a === 1, rampage = b && a === 2;
      const pound = rampage && ct > 1.6 && ct < 2.6;
      hips.position.y = 1.15 + Math.abs(Math.sin(ph)) * 0.12 * m + Math.sin(t * 2.2) * 0.03 - (slam && air < 0.3 ? 0.25 : 0);
      torso.rotation.x = ease(torso.rotation.x, 0.35 + 0.15 * m + (pound ? -0.45 : 0) + (throwing ? -0.15 : 0) + (rampage && !pound ? 0.2 : 0) - air * 0.3, 9, dt);
      torso.rotation.z = Math.sin(ph) * 0.06 * m + (rampage && !pound ? Math.sin(ct * PI * 2) * 0.18 : 0);
      torso.scale.setScalar(1 + Math.sin(t * 2.2) * 0.015); // napas berat
      const snarl = Math.sin(t * 9) > 0.85 ? 0.12 : 0;
      head.rotation.set(ease(head.rotation.x, pound ? -0.6 : -0.25 + snarl * 0.5, 10, dt), Math.sin(t * 0.9) * 0.25 * (1 - m * 0.5), Math.sin(t * 1.7) * 0.05);
      jaw.rotation.x = ease(jaw.rotation.x, pound || slam ? 0.75 + Math.sin(t * 30) * 0.06 : rampage ? 0.5 : 0.12 + snarl + (enraged ? 0.15 : 0), 14, dt);
      eyeGlow.scale.setScalar((b ? 1.25 + Math.sin(t * 16) * 0.2 : 0.75) * (enraged ? 1.3 : 1));
      (breath.material as THREE.SpriteMaterial).opacity = ease((breath.material as THREE.SpriteMaterial).opacity, pound ? 0.8 : Math.max(0, Math.sin(t * 1.1)) * 0.3, 8, dt);
      mist.rotation.y = t * 0.3;
      arms.forEach(({ sh, el, s }, idx) => {
        let rx: number, rz: number, ex: number;
        if (air > 0.15 || (slam && ct < 0.25)) { rx = -2.9; rz = s * 0.3; ex = -0.2; }
        else if (slam) { rx = -0.9; rz = s * 0.25; ex = -0.1; }
        else if (throwing) {
          const k = Math.floor(ct / 0.34), mine = k % 2 === idx, u = (ct % 0.34) / 0.34;
          rx = mine ? (u < 0.55 ? -3.0 : -3.0 + (u - 0.55) * 5.5) : 0.2; rz = s * 0.25; ex = mine ? -0.6 : -0.3;
        } else if (pound) { rx = -1.3 + Math.sin(t * 22 + idx * PI) * 0.3; rz = -s * 0.6; ex = -1.6; }
        else if (rampage) {
          const k = Math.floor(ct / 0.5), mine = k % 2 === idx, u = (ct % 0.5) / 0.5;
          rx = mine ? -2.2 + u * 2.6 : 0.1; rz = mine ? s * (1.0 - u * 1.6) : s * 0.2; ex = mine ? -0.3 : -0.5;
        } else { rx = 0.15 - Math.sin(ph + (s > 0 ? 0 : PI)) * 0.6 * m + Math.sin(t * 1.4 + s) * 0.05; rz = s * 0.1; ex = -0.3 - m * 0.25; }
        sh.rotation.x = ease(sh.rotation.x, rx, 14, dt); sh.rotation.z = ease(sh.rotation.z, rz, 12, dt);
        el.rotation.x = ease(el.rotation.x, ex, 14, dt);
      });
      for (const { hip, knee, s } of legs) {
        const sw = Math.sin(ph + (s > 0 ? PI : 0));
        hip.rotation.x = ease(hip.rotation.x, -0.3 + sw * 0.5 * m - air * 0.6 + (slam && air < 0.3 ? -0.5 : 0), 14, dt);
        knee.rotation.x = ease(knee.rotation.x, 0.3 + Math.max(0, -sw) * 0.5 * m + air * 0.7 + (slam && air < 0.3 ? 0.6 : 0), 14, dt);
      }
    },
  };
}

// =====================================================================================
/** YUKI-ONNA (Lantai 10): wanita salju yang cantik namun mematikan — kimono putih berlapis motif kristal biru,
 *  obi biru es dengan simpul besar di punggung, lengan furisode panjang menjuntai, rambut hitam panjang lurus
 *  sampai lutut, kanzashi kristal es, kulit pucat, bibir biru beku, melayang di atas kabut salju. */
export function yukiOnnaHD(): BossRig {
  const root = new THREE.Group();
  const SKIN = 0xf5f8ff, HAIR = 0x0f1118, HAIR2 = 0x1e2433, KIMONO = 0xf8fbff, KIMONO2 = 0xd8ecff, KIMONO3 = 0x9fc8ee,
    OBI = 0x6aa6e0, OBI2 = 0x2c5a96, ICE = 0x9fe8ff, GLOW = 0xbff6ff, SILVER = 0xe6eef8;
  const lift = grp(root, 0, 0.18, 0);
  const spin = grp(lift);
  const body = grp(spin);
  const hips = grp(body, 0, 0.92, 0);
  const torso = grp(hips);
  const head = grp(torso, 0, 0.62, 0);
  // REVISI: sendi bahu diturunkan sedikit agar bahu tidak ketinggian (siluet feminin & anggun)
  const armL = grp(torso, 0.17, 0.41, 0), armR = grp(torso, -0.17, 0.41, 0);
  const legL = grp(hips, 0.08, 0, 0), legR = grp(hips, -0.08, 0, 0);
  animeBody({ torso, armL, armR, legL, legR }, { skin: SKIN, top: KIMONO, arm: KIMONO, hand: SKIN, leg: KIMONO2, boot: SILVER, female: true });
  // kimono: kerah silang (kiri di atas kanan), obi lebar, rok panjang menyapu tanah dengan ekor di belakang
  const kp = new PB()
    .add(lathe([[0.11, 0.05], [0.118, 0.18], [0.132, 0.3], [0.13, 0.4], [0.1, 0.46]], 28), KIMONO, Z, Z, [1, 1, 0.78])
    .add(plate([[0, 0], [0.03, 0], [0.11, -0.26], [0.08, -0.26]], 0.012, 0.003), KIMONO3, [-0.05, 0.47, 0.098], [0.08, 0, 0])
    .add(plate([[0, 0], [-0.03, 0], [-0.11, -0.26], [-0.08, -0.26]], 0.012, 0.003), KIMONO2, [0.05, 0.47, 0.104], [0.08, 0, 0])
    .add(lathe([[0.122, 0.04], [0.135, 0.08], [0.135, 0.17], [0.124, 0.21]], 28), OBI, Z, Z, [1, 1, 0.8])
    .add(lathe([[0.137, 0.115], [0.139, 0.135]], 28), SILVER, Z, Z, [1, 1, 0.8])
    .add(box(0.05, 0.05, 0.02), ICE, [0, 0.125, 0.112], Z, 1, "glow")
    // simpul obi besar (musubi) di punggung
    .add(sph(0.06, 14, 10), OBI2, [0, 0.13, -0.11], Z, [1, 0.8, 0.6])
    .add(plate([[0, 0], [0.16, 0.08], [0.18, -0.06], [0.02, -0.03]], 0.03, 0.01), OBI, [0.02, 0.14, -0.12], [0, 0.2, 0.15])
    .add(plate([[0, 0], [-0.16, 0.08], [-0.18, -0.06], [-0.02, -0.03]], 0.03, 0.01), OBI, [-0.02, 0.14, -0.12], [0, -0.2, -0.15])
    .add(plate([[-0.04, 0], [0.04, 0], [0.05, -0.32], [-0.05, -0.32]], 0.02, 0.006), OBI2, [0, 0.1, -0.13], [0.1, 0, 0])
    // REVISI: bahu kimono bulat & SIMETRIS kiri-kanan (garis bahu rata, anggun)
    .add(sph(0.07, 18, 14), KIMONO, [0.155, 0.405, 0], [0, 0, -0.35], [1.15, 0.5, 0.95]).add(sph(0.07, 18, 14), KIMONO, [-0.155, 0.405, 0], [0, 0, 0.35], [1.15, 0.5, 0.95])
    .add(lathe([[0.06, 0.47], [0.075, 0.5], [0.06, 0.53]], 24), KIMONO2, Z, Z, [1, 1, 0.85])   // kerah leher tinggi
    .build(torso);
  new PB()
    .add(lathe([[0.125, 0.06], [0.15, -0.1], [0.19, -0.4], [0.25, -0.7], [0.34, -0.9], [0.37, -0.93]], 36), KIMONO, Z, Z, [1, 1, 0.88])
    .add(lathe([[0.34, -0.86], [0.37, -0.92], [0.372, -0.94]], 36), KIMONO3, Z, Z, [1, 1, 0.88])
    .add(lathe([[0.25, -0.66], [0.264, -0.7]], 36), KIMONO2, Z, Z, [1, 1, 0.88])
    // uchikake: jubah luar terbuka di depan, sedikit lebih lebar, bertepi biru
    .add(lathe([[0.15, 0.1], [0.17, -0.1], [0.22, -0.4], [0.29, -0.7], [0.39, -0.9], [0.42, -0.94]], 36, 0.55, TAU - 1.1), KIMONO2, Z, Z, [1, 1, 0.9])
    .add(lathe([[0.4, -0.9], [0.425, -0.945]], 36, 0.55, TAU - 1.1), OBI2, Z, Z, [1, 1, 0.9])
    .build(hips);
  // motif kristal salju biru di kimono
  const motif = new PB();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, y = -0.3 - (i % 3) * 0.2, rr = 0.17 + (i % 3) * 0.04; motif.add(oct6(), KIMONO3, [Math.sin(a) * rr, y, Math.cos(a) * rr * 0.85], [0, a, 0], 0.035); }
  motif.build(hips);
  // lengan furisode panjang menjuntai (di lengan atas)
  const sleeves = [armL, armR].map((arm, i) => {
    const sv = grp(arm, 0, -0.3, 0);
    new PB()
      .add(lathe([[0.05, 0.03], [0.065, -0.03], [0.095, -0.17], [0.112, -0.26]], 18, 0, TAU), KIMONO, Z, Z, [1, 1, 0.9])
      .build(arm);
    // kain lengan furisode menjuntai ke bawah (selalu menggantung mengikuti gravitasi)
    new PB()
      .add(cloth(0.2, 0.24, 0.5, 0.05, 0.04), KIMONO2, [0, 0, 0], [0, PI / 2, 0])
      .add(cloth(0.24, 0.245, 0.06, 0.05, 0.04), KIMONO3, [0, -0.47, 0], [0, PI / 2, 0])
      .build(sv);
    return { sv, i };
  });
  // kepala: wajah cantik pucat, bibir biru, rambut hime hitam
  const hd = animeSkull(new PB(), SKIN);
  hd.add(sph(0.165, 28, 20), HAIR, [0, 0.03, -0.03], Z, [1.04, 1.02, 1.02]);
  // poni lurus rata (hime cut) & sidelock panjang
  for (let i = 0; i < 9; i++) { const a = -0.75 + i * 0.19; hd.add(plate([[-0.025, 0], [0.025, 0], [0.022, -0.09], [-0.022, -0.09]], 0.02, 0.005), i % 2 ? HAIR2 : HAIR, [Math.sin(a) * 0.15, 0.12, Math.cos(a) * 0.145], [0.25, a, 0]); }
  for (const s of [-1, 1]) hd.add(plate([[-0.03, 0], [0.03, 0], [0.025, -0.4], [0, -0.44], [-0.025, -0.4]], 0.02, 0.006), HAIR, [s * 0.135, 0.02, 0.05], [0, s * 0.3, 0]);
  // kanzashi kristal es + rantai hiasan menjuntai
  hd.add(crystal(0.02, 0.18, 6, 0.25), ICE, [0.12, 0.13, -0.06], [0, 0, -1.1], 1, "glow").add(oct6(), GLOW, [0.1, 0.14, -0.05], Z, 0.05, "glow");
  for (let k = 0; k < 3; k++) hd.add(sph(0.012, 8, 6), ICE, [0.17 + k * 0.012, 0.08 - k * 0.04, -0.05], Z, 1, "glow");
  hd.add(lathe([[0.03, 0.17], [0.09, 0.16], [0.1, 0.12]], 20), SILVER, [0, 0.03, -0.1], [-0.6, 0, 0]);
  // REVISI: wajah lebih cantik — rona pipi biru-merah muda, bunga salju di rambut, helai pembingkai wajah simetris
  for (const s of [-1, 1]) {
    hd.add(sph(0.022, 10, 8), 0xffc6dc, [s * 0.075, -0.035, 0.125], Z, [1.4, 0.6, 0.4]);
    hd.add(plate([[-0.018, 0], [0.018, 0], [0.012, -0.24], [0, -0.27], [-0.012, -0.24]], 0.015, 0.005), HAIR2, [s * 0.11, 0.06, 0.1], [0.05, s * 0.2, s * -0.05]);
  }
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; hd.add(sph(0.022, 8, 6), 0xffffff, [-0.12 + Math.cos(a) * 0.025, 0.13 + Math.sin(a) * 0.025, -0.04], Z, [1, 1, 0.5]); }
  hd.add(sph(0.014, 8, 6), ICE, [-0.12, 0.13, -0.035], Z, 1, "glow");
  hd.build(head);
  animeFace(new PB(), { eye: 0x7fd4ff, eye2: 0xd8f6ff, lash: 0x12141c, brow: HAIR, female: true, lip: 0x7a9fd6, shade: 0xd8e2f0 }).build(head);
  const eyeGlow = at(glowSprite(GLOW, 0.22, 0.0), 0, 0, 0.17); head.add(eyeGlow);
  // rambut panjang lurus sampai lutut (beberapa lembar yang melambai)
  // REVISI: rambut hitam panjang lebih lebat (tirai rambut sampai lutut) yang melambai lembut
  const hair = Array.from({ length: 9 }, (_, i) => {
    const g = grp(head, (i - 4) * 0.033, 0.04, -0.12 - Math.abs(i - 4) * -0.004);
    new PB().add(strip(0.045, 1.15 + (i % 3) * 0.1), i % 2 ? HAIR2 : HAIR).build(g);
    return { g, i };
  });
  // REVISI: KERUDUNG putih tipis transparan dari atas kepala menjuntai panjang & berkibar (seperti referensi)
  const veilGeo = new THREE.PlaneGeometry(0.62, 1.5, 8, 16);
  veilGeo.translate(0, -0.75, 0);
  const veilBase = Float32Array.from(veilGeo.getAttribute("position").array as Float32Array);
  const veil = new THREE.Mesh(veilGeo, new THREE.MeshLambertMaterial({ color: 0xf4f8ff, emissive: 0x2a3440, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  veil.position.set(0, 0.17, -0.06);
  veil.rotation.x = 0.12;
  new PB().add(hring(0.155, 0.008, TAU, 28), SILVER, [0, 0.15, -0.01], [PI / 2 - 0.35, 0, 0]).build(head);   // tiara perak penahan kerudung
  // kabut salju di kaki & kepingan kristal mengorbit
  const mist = grp(root, 0, 0.25, 0);
  for (let i = 0; i < 6; i++) mist.add(at(glowSprite(0xe6f6ff, 1.4, 0.3), Math.cos(i * 1.05) * 0.45, 0, Math.sin(i * 1.05) * 0.45));
  const orbit = grp(root, 0, 1.1, 0);
  const op = new PB();
  for (let i = 0; i < 10; i++) op.add(oct6(), i % 2 ? GLOW : ICE, [Math.cos((i * TAU) / 10) * 1.0, Math.sin(i * 2.1) * 0.25, Math.sin((i * TAU) / 10) * 1.0], [0, i, 0], 0.06, "glow");
  op.build(orbit);
  root.add(at(glowSprite(GLOW, 2.2, 0.18), 0, 1.4, 0));
  outline(root, 150);
  head.add(veil);   // ditambahkan setelah outline agar kerudung transparan tidak bergaris hitam
  const cast = caster(), move = mover();
  return {
    root, scale: 1.85,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack;
      const breath = b && a === 0, dance = b && a === 1, embrace = b && a === 2;
      root.position.y = e.y;
      lift.position.y = 0.18 + Math.sin(t * 1.6) * 0.06;
      spin.rotation.y = dance ? spin.rotation.y + dt * 9 : ease(((spin.rotation.y + PI) % TAU) - PI, 0, 8, dt);
      body.rotation.x = ease(body.rotation.x, breath ? 0.25 : embrace ? 0.15 : 0.05 * m, 8, dt);
      // REVISI: gerak lebih luwes — pinggul berayun lembut, tubuh melengkung S, kepala sedikit memiring menggoda
      hips.rotation.z = Math.sin(t * 0.9) * 0.05;
      hips.rotation.y = Math.sin(t * 0.6) * 0.08;
      torso.rotation.z = -Math.sin(t * 0.9) * 0.035;
      head.rotation.set(ease(head.rotation.x, breath ? 0.15 : embrace ? -0.1 : 0.08, 8, dt), Math.sin(t * 0.7) * 0.18, 0.1 + Math.sin(t * 0.9) * 0.06);
      {
        const vp = veilGeo.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i < vp.count; i++) {
          const bx = veilBase[i * 3]!, by = veilBase[i * 3 + 1]!, k = -by / 1.5;
          vp.setX(i, bx * (1 + k * 0.6));
          vp.setZ(i, -k * k * (0.25 + (dance ? 0.4 : m * 0.3)) + Math.sin(t * 2.2 + by * 4 + bx * 6) * 0.05 * k);
        }
        vp.needsUpdate = true;
        veilGeo.computeVertexNormals();
      }
      (eyeGlow.material as THREE.SpriteMaterial).opacity = b ? 0.55 + Math.sin(t * 14) * 0.2 : 0.12;
      const arm = (g: THREE.Object3D, s: number) => {
        let rx: number, rz: number;
        if (breath) { rx = s > 0 ? -1.9 : -0.3; rz = s > 0 ? -0.6 : s * 0.3; }
        else if (dance) { rx = -0.3 + Math.sin(t * 6 + s) * 0.2; rz = s * 1.45; }
        else if (embrace) { rx = -1.45 + Math.sin(ct * 3) * 0.08; rz = s * 0.55; }
        else { rx = -0.42 + Math.sin(t * 1.1 + s) * 0.1; rz = -s * 0.12 + Math.sin(t * 0.8 + s * 0.6) * 0.07; } // tangan anggun, bergerak lembut
        g.rotation.x = ease(g.rotation.x, rx, 10, dt); g.rotation.z = ease(g.rotation.z, rz, 10, dt);
      };
      arm(armL, 1); arm(armR, -1);
      sleeves.forEach(({ sv, i }) => {
        const arm = i === 0 ? armL : armR;
        sv.rotation.x = -arm.rotation.x - body.rotation.x + Math.sin(t * 2.4 + i * 1.3) * 0.12 + (dance ? 0.6 : 0) + m * 0.25;
        sv.rotation.z = -arm.rotation.z;
      });
      for (const { g, i } of hair) { g.rotation.x = 0.12 + Math.sin(t * 1.8 + i * 0.8) * 0.06 + (dance ? 0.4 : m * 0.25); g.rotation.z = (i - 2) * 0.04 + Math.sin(t * 1.3 + i) * 0.04; }
      orbit.rotation.y = t * (dance ? 4 : 0.8);
      mist.rotation.y = -t * 0.5;
    },
  };
}
/** Kristal kecil berbentuk segi enam (motif salju). */
function oct6() { return new THREE.OctahedronGeometry(1, 0); }

// =====================================================================================
/** QALUPALIK (Lantai 15): makhluk laut mitos Inuit — kulit hijau pucat bersisik, rambut hitam panjang basah
 *  menjuntai menutup wajah, mata besar kuning-hijau menyala, mulut lebar bergigi jarum, insang di leher,
 *  kuku sangat panjang, memakai amautik kulit anjing laut compang-camping dengan kantong punggung untuk menculik. */
export function qalupalikHD(): BossRig {
  const root = new THREE.Group();
  const SKIN = 0x56786a, SKIN2 = 0x35554a, BELLY = 0x9bb5a6, SCALE = 0x2b4a40, HAIR = 0x0a0e10, HAIR2 = 0x1a2426,
    PARKA = 0x5c4635, PARKA2 = 0x3c2c22, FURT = 0xd8d4c8, NAIL = 0xd6caa0, EYE = 0xd8ff5a, TOOTH = 0xe8e4d0, MOUTH = 0x1a0a0e, ICE = 0xa8ecff;
  const sink = grp(root);
  const hips = grp(sink, 0, 1.0, -0.1);
  const torso = grp(hips);
  const tb = new PB()
    .add(taper([[0, 0, 0], [0, 0.45, 0.15], [0, 0.85, 0.4]], 0.34, 0.4, 14, 12), SKIN)
    .add(sph(0.3, 16, 12), BELLY, [0, 0.35, 0.28], Z, [1, 1.2, 0.6])
    // amautik: parka kulit bertudung, terbuka di depan, tepi bulu
    .add(lathe([[0.42, -0.25], [0.44, 0.1], [0.46, 0.45], [0.48, 0.75], [0.36, 0.95]], 26, 0.7, TAU - 1.4), PARKA, [0, 0, 0.12], [0.35, 0, 0], [1.05, 1, 0.95])
    .add(sph(0.42, 18, 14), PARKA2, [0, 0.75, -0.35], Z, [1.0, 1.1, 0.8])   // kantong punggung (amaut) untuk menculik
    .add(sph(0.4, 18, 14), PARKA, [0, 1.0, -0.12], Z, [1.0, 0.7, 0.85]);     // tudung tersampir di punggung
  for (let i = 0; i < 14; i++) { const a = (i / 13) * PI; tuft(tb, [Math.cos(a) * 0.38, 0.98 + Math.sin(a) * 0.22, 0.12], [Math.cos(a), Math.sin(a), 0.3], 0.18, 0.06, FURT); } // tepi bulu tudung
  for (let i = 0; i < 14; i++) { const a = 0.7 + (i / 13) * (TAU - 1.4); tb.add(strip(0.07, 0.35 + (i % 3) * 0.12), i % 2 ? PARKA2 : PARKA, [Math.sin(a) * 0.46, -0.22, Math.cos(a) * 0.44 + 0.05], [0.1, a, 0]); }
  for (let i = 0; i < 16; i++) { const a = 0.7 + (i / 15) * (TAU - 1.4); tuft(tb, [Math.sin(a) * 0.47, -0.2, Math.cos(a) * 0.45 + 0.05], [Math.sin(a) * 0.3, -1, Math.cos(a) * 0.3], 0.16, 0.05, FURT); }
  for (let i = 0; i < 12; i++) tb.add(sph(0.05, 6, 5), SCALE, [Math.sin(i * 2.3) * 0.18, 0.15 + i * 0.05, 0.4 + Math.cos(i) * 0.05], Z, [1, 0.5, 0.4]);
  tb.build(torso);
  const neck = grp(torso, 0, 0.9, 0.42);
  const np = new PB().add(taper([[0, 0, 0], [0, 0.12, 0.12], [0, 0.18, 0.25]], 0.17, 0.14, 8, 10), SKIN2);
  for (const s of [1, -1]) for (let k = 0; k < 3; k++) np.add(box(0.015, 0.1, 0.02), 0x1a2a24, [s * 0.15, 0.05 + k * 0.04, 0.08 + k * 0.03], [0, 0, s * 0.3]); // insang
  np.build(neck);
  const head = grp(neck, 0, 0.22, 0.32);
  const hp = new PB()
    .add(sph(0.3, 22, 16), SKIN, [0, 0.05, -0.02], Z, [1.0, 0.95, 1.1])
    .add(sph(0.25, 20, 14), SKIN2, [0, -0.08, 0.15], Z, [1.15, 0.7, 0.95])   // rahang atas lebar seperti ikan
    .add(box(0.46, 0.06, 0.06), MOUTH, [0, -0.13, 0.35], [0, 0, 0])
    .add(box(0.08, 0.05, 0.05), MOUTH, [0.24, -0.1, 0.3], [0, 0.5, 0.4]).add(box(0.08, 0.05, 0.05), MOUTH, [-0.24, -0.1, 0.3], [0, -0.5, -0.4]); // seringai lebar sampai pipi
  for (const s of [1, -1]) {
    hp.add(sph(0.095, 16, 12), 0x0a1008, [s * 0.15, 0.08, 0.22], Z, [1, 1.05, 0.7])
      .add(sph(0.075, 14, 10), EYE, [s * 0.15, 0.08, 0.26], Z, [1, 1, 0.6], "glow")
      .add(box(0.02, 0.09, 0.02), 0x050805, [s * 0.15, 0.08, 0.31])   // pupil vertikal
      .aim(cone(0.06, 0.25, 4), SKIN2, [s * 0.27, 0.05, -0.05], [s, 0.3, -0.6]);  // sirip telinga
    for (let k = 0; k < 7; k++) hp.aim(cone(0.012, 0.07, 4), TOOTH, [s * (0.03 + k * 0.025), -0.15, 0.36 - k * 0.02], [0, -1, 0.15]);
  }
  hp.build(head);
  const eyes = at(glowSprite(EYE, 0.6, 0.55), 0, 0.08, 0.3); head.add(eyes);
  const jaw = grp(head, 0, -0.15, 0.1);
  const jp = new PB().add(sph(0.22, 16, 12), SKIN2, [0, -0.04, 0.12], Z, [1.15, 0.45, 1.0]).add(box(0.34, 0.03, 0.22), MOUTH, [0, 0.01, 0.16]);
  for (const s of [1, -1]) for (let k = 0; k < 6; k++) jp.aim(cone(0.011, 0.06, 4), TOOTH, [s * (0.03 + k * 0.026), 0.01, 0.3 - k * 0.022], [0, 1, 0.1]);
  jp.build(jaw);
  const hum = at(glowSprite(0x9ff0c8, 0.9, 0), 0, -0.1, 0.45); head.add(hum);
  // rambut hitam panjang basah menjuntai (helai-helai, sebagian menutup wajah)
  const hair = Array.from({ length: 11 }, (_, i) => {
    const a = -1.3 + (i / 10) * 2.6 + PI;
    const g = grp(head, Math.sin(a) * 0.27, 0.22, Math.cos(a) * 0.25 - 0.02);
    const len = 0.9 + (i % 3) * 0.25;
    const pts: V3[] = [[0, 0, 0], [0, -len * 0.35, -0.04], [0, -len * 0.7, 0.02], [0, -len, 0.0]];
    new PB().add(taper(pts, 0.05, 0.012, 12, 6), i % 2 ? HAIR2 : HAIR).aim(crystal(0.02, 0.12, 4, 0.2), ICE, [0, -len, 0], [0, -1, 0], 1, "glow").build(g);
    return { g, i };
  });
  // helai depan yang menutup sebagian wajah
  const bangs = [0.12, -0.08].map((x, i) => { const g = grp(head, x, 0.28, 0.22); new PB().add(taper([[0, 0, 0], [0, -0.25, 0.1], [0, -0.55, 0.12]], 0.035, 0.01, 10, 6), HAIR).build(g); return { g, i }; });
  const arms = [1, -1].map((s) => {
    const sh = grp(torso, s * 0.42, 0.78, 0.25);
    new PB().add(sph(0.14, 12, 10), PARKA).add(taper([[0, 0, 0], [s * 0.05, -0.4, 0.04], [s * 0.06, -0.75, 0.06]], 0.11, 0.08, 10, 8), PARKA)
      .add(hring(0.09, 0.03, TAU, 16), FURT, [s * 0.06, -0.72, 0.06], [PI / 2, 0, 0]).build(sh);
    const el = grp(sh, s * 0.06, -0.75, 0.06);
    const lo = new PB().add(taper([[0, 0, 0], [0, -0.38, 0.06], [0, -0.72, 0.1]], 0.07, 0.05, 10, 8), SKIN)
      .add(plate([[0, 0], [0.1, -0.05], [0.04, -0.5], [0, -0.55]], 0.012, 0.004), SKIN2, [s * 0.05, -0.1, -0.02], [0, s > 0 ? 0.3 : PI - 0.3, 0]) // sirip lengan
      .add(sph(0.07, 10, 8), SKIN2, [0, -0.78, 0.12], Z, [1.1, 0.9, 0.6]);
    for (let f = 0; f < 4; f++) {
      const x = (f - 1.5) * 0.035;
      lo.add(taper([[x, -0.82, 0.13], [x * 1.4, -0.98, 0.2], [x * 1.6, -1.15, 0.32], [x * 1.6, -1.3, 0.5]], 0.014, 0.003, 10, 5), NAIL); // kuku sangat panjang
    }
    lo.add(plate([[-0.06, 0], [0.06, 0], [0.05, -0.12], [-0.05, -0.12]], 0.006, 0.002), 0x7aa894, [0, -0.84, 0.15]);   // selaput jari
    lo.build(el);
    return { sh, el, s };
  });
  const legs = [1, -1].map((s) => {
    const hip = grp(hips, s * 0.22, -0.05, 0.05);
    new PB().add(taper([[0, 0, 0], [0, -0.3, 0.25], [0, -0.5, 0.35]], 0.14, 0.09, 8, 8), SKIN2).build(hip);
    const knee = grp(hip, 0, -0.5, 0.35);
    new PB().add(taper([[0, 0, 0], [0, -0.3, -0.15], [0, -0.42, -0.12]], 0.08, 0.06, 8, 8), SKIN)
      .add(plate([[-0.12, 0], [0.12, 0], [0.16, 0.28], [0, 0.32], [-0.16, 0.28]], 0.02, 0.005), SKIN2, [0, -0.45, -0.05], [-PI / 2, 0, 0]) // kaki berselaput
      .build(knee);
    return { hip, knee, s };
  });
  const puddle = grp(root, 0, 0.05, 0);
  puddle.add(at(glowSprite(0x6ad0c0, 3.2, 0.22), 0, 0, 0));
  outline(root, 150);
  const cast = caster(), move = mover();
  let under = 0;
  return {
    root, scale: 1.85,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack, ph = e.anim * 4;
      const humming = b && a === 0, grab = b && a === 1, crack = b && a === 2;
      root.position.y = e.y;
      // menyelam ke bawah es saat Cengkeraman Amautik lalu muncul lagi
      under = ease(under, grab && ct > 0.1 && ct < 1.9 ? 1 : 0, grab && ct < 1.9 ? 7 : 5, dt);
      sink.position.y = -3.2 * under;
      sink.visible = under < 0.97;
      hips.position.y = 1.0 + Math.abs(Math.sin(ph)) * 0.06 * m + Math.sin(t * 1.6) * 0.03;
      torso.rotation.x = ease(torso.rotation.x, 0.5 + m * 0.15 + (crack && ct > 0.45 ? 0.45 : crack ? -0.25 : 0), 9, dt);
      torso.rotation.z = humming ? Math.sin(t * 2.4) * 0.12 : Math.sin(t * 1.1) * 0.03;
      const twitch = Math.sin(t * 7.3) > 0.93 ? Math.sin(t * 50) * 0.18 : 0;
      neck.rotation.x = -0.35;
      head.rotation.set(ease(head.rotation.x, humming ? -0.15 : 0.1, 8, dt), Math.sin(t * 0.8) * 0.3, (humming ? Math.sin(t * 2.4 + 1) * 0.3 : 0) + twitch);
      jaw.rotation.x = ease(jaw.rotation.x, humming ? 0.25 + Math.sin(t * 9) * 0.05 : grab || crack ? 0.8 : 0.08, 12, dt);
      (hum.material as THREE.SpriteMaterial).opacity = humming ? 0.5 + Math.sin(t * 9) * 0.25 : 0;
      eyes.scale.setScalar(b ? 1.2 + Math.sin(t * 15) * 0.15 : 0.8);
      for (const { g, i } of hair) { g.rotation.x = 0.1 + Math.sin(t * 1.4 + i) * 0.05 - head.rotation.x * 0.8; g.rotation.z = Math.sin(t * 1.1 + i * 0.6) * 0.05; }
      for (const { g, i } of bangs) g.rotation.x = Math.sin(t * 1.6 + i) * 0.06;
      for (const { sh, el, s } of arms) {
        let rx: number, rz: number, ex: number;
        if (crack) { const up = ct < 0.45; rx = up ? -2.8 : -0.9; rz = s * 0.3; ex = up ? -0.3 : -0.2; }
        else if (grab) { rx = -2.4 + Math.sin(t * 8 + s) * 0.2; rz = s * 0.4; ex = -0.5; }
        else if (humming) { rx = -0.9; rz = s * 0.6 + Math.sin(t * 2.4) * 0.15; ex = -1.0 + Math.sin(t * 3 + s) * 0.15; }
        else { rx = -0.3 - Math.sin(ph + (s > 0 ? 0 : PI)) * 0.4 * m + Math.sin(t * 1.3 + s) * 0.06; rz = s * 0.25; ex = -0.7; }
        sh.rotation.x = ease(sh.rotation.x, rx, 12, dt); sh.rotation.z = ease(sh.rotation.z, rz, 12, dt); el.rotation.x = ease(el.rotation.x, ex, 12, dt);
      }
      for (const { hip, knee, s } of legs) {
        const sw = Math.sin(ph + (s > 0 ? 0 : PI));
        hip.rotation.x = -0.25 + sw * 0.45 * m;
        knee.rotation.x = Math.max(0, -sw) * 0.4 * m;
      }
    },
  };
}

// =====================================================================================
/** WENDIGO (Lantai 20): roh kelaparan hutan beku — sangat tinggi & kurus kering, kulit kelabu membeku menempel
 *  di tulang, rusuk menonjol, kepala TENGKORAK RUSA panjang bermata MERAH menyala, tanduk rusa raksasa bercabang
 *  berujung es, mulut bernoda darah, lengan sangat panjang bercakar, kaki rusa berkuku belah, mantel bulu busuk. */
export function wendigoFrostHD(): BossRig {
  const root = new THREE.Group();
  // REVISI: kamuflase salju — kulit biru beku gelap, tulang & tanduk putih pucat, mata BIRU ES menyala, cakar merah darah
  const SKIN = 0x2e4466, SKIN2 = 0x1f3150, SKIN3 = 0x121d33, BONE = 0xeef4fa, BONE2 = 0xc4d2e2, ANT = 0xdde6ee, ANT2 = 0xb8c6d6,
    FUR = 0x0a0f1a, FUR2 = 0x18243a, CLAW = 0x8a0c0c, BLOOD = 0x6a0a0a, EYE = 0x5ff4ff, FROST = 0xe6f4ff;
  const hips = grp(root, 0, 2.3, -0.1);
  const torso = grp(hips);
  const tb = new PB()
    .add(taper([[0, 0, 0], [0, 0.5, 0.1], [0, 1.0, 0.3], [0, 1.35, 0.5]], 0.22, 0.36, 18, 12), SKIN)
    .add(sph(0.38, 18, 14), SKIN, [0, 1.25, 0.45], Z, [1.4, 0.75, 0.8])
    .add(taper([[0, 0.1, 0.1], [0, 0.55, 0.22]], 0.13, 0.19, 8, 10), SKIN3);    // perut sangat cekung
  // rusuk menonjol (busur tulang di dada) + tulang belakang bergerigi
  for (let i = 0; i < 7; i++) for (const s of [1, -1]) tb.add(hring(0.27 - Math.abs(i - 2) * 0.02, 0.03, 1.7, 18), i % 2 ? BONE2 : BONE, [s * 0.01, 1.12 - i * 0.12, 0.42 - i * 0.035], [PI / 2 + 0.45, 0, s > 0 ? -0.1 : PI + 0.1]);
  for (let i = 0; i < 12; i++) tb.aim(cone(0.055, 0.2, 5), BONE, [0, 0.08 + i * 0.12, -0.14 + i * 0.06], [0, 0.4, -1]);
  // mantel bulu busuk compang-camping di bahu & punggung + embun beku
  for (let r = 0; r < 2; r++) for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; if (Math.cos(a) > 0.6) continue; tuft(tb, [Math.sin(a) * (0.55 + r * 0.08), 1.4 - r * 0.25, 0.4 + Math.cos(a) * 0.38], [Math.sin(a) * 0.5, -1, Math.cos(a) * 0.3 - 0.2], 0.8 + (i % 3) * 0.2, 0.12, r ? FUR2 : FUR); }
  for (let i = 0; i < 8; i++) tb.add(sph(0.06, 6, 5), FROST, [Math.sin(i * 1.7) * 0.35, 1.45, 0.35 + Math.cos(i * 1.7) * 0.25], Z, [1.6, 0.4, 1], "ice");
  // noda darah menetes di dada
  for (let i = 0; i < 4; i++) tb.add(box(0.035, 0.3 + i * 0.06, 0.02), BLOOD, [-0.1 + i * 0.07, 1.05, 0.62], [0.35, 0, 0]);
  // REVISI: sobekan kain/kulit hitam compang-camping yang menjuntai panjang dari bahu, pinggang & punggung (siluet seram)
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; if (Math.cos(a) > 0.75) continue; tb.add(strip(0.05 + (i % 3) * 0.015, 1.1 + (i % 4) * 0.35), i % 2 ? FUR : FUR2, [Math.sin(a) * 0.4, 1.35, 0.38 + Math.cos(a) * 0.32], [0.08, a, (i % 2 ? 1 : -1) * 0.06]); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; tb.add(strip(0.05, 0.9 + (i % 3) * 0.3), i % 2 ? FUR2 : FUR, [Math.sin(a) * 0.26, 0.05, 0.08 + Math.cos(a) * 0.22], [0.05, a, 0]); }
  // kerak salju & es di bahu (kamuflase)
  for (let i = 0; i < 10; i++) tb.add(sph(0.09, 7, 5), 0xf2f7fc, [Math.sin(i * 2.2) * 0.45, 1.42 + Math.sin(i) * 0.05, 0.4 + Math.cos(i * 2.2) * 0.3], Z, [1.5, 0.45, 1.1]);
  tb.build(torso);
  const neck = grp(torso, 0, 1.35, 0.62);
  new PB().add(taper([[0, 0, 0], [0, 0.18, 0.2], [0, 0.26, 0.42]], 0.13, 0.1, 10, 8), SKIN2)
    .add(hring(0.12, 0.02, TAU, 14), BONE2, [0, 0.12, 0.12], [1.0, 0, 0]).build(neck);
  // KEPALA TENGKORAK RUSA: tempurung bulat, moncong panjang meruncing, rongga mata dalam, rongga hidung
  const head = grp(neck, 0, 0.28, 0.46);
  const hp = new PB()
    .add(sph(0.22, 18, 14), BONE, [0, 0.06, -0.02], Z, [0.95, 0.9, 1.1])
    .add(taper([[0, 0.02, 0.1], [0, -0.04, 0.4], [0, -0.1, 0.72]], 0.17, 0.07, 14, 10), BONE)        // moncong panjang
    .add(taper([[0, 0.06, 0.15], [0, 0.0, 0.5]], 0.07, 0.04, 8, 6), BONE2)                              // batang hidung
    .add(sph(0.05, 8, 6), 0x080606, [0.03, -0.04, 0.66], Z, [0.6, 1, 1.6]).add(sph(0.05, 8, 6), 0x080606, [-0.03, -0.04, 0.66], Z, [0.6, 1, 1.6]) // rongga hidung
    .add(box(0.2, 0.03, 0.4), BLOOD, [0, -0.12, 0.45]);                                                 // noda darah rahang atas
  for (const s of [1, -1]) {
    hp.add(sph(0.08, 12, 10), 0x030202, [s * 0.11, 0.09, 0.14], Z, [1.0, 1.15, 0.7])     // rongga mata dalam
      .add(sph(0.032, 10, 8), EYE, [s * 0.11, 0.08, 0.19], Z, [1.2, 0.8, 0.6], "glow")   // mata MERAH menyala
      .add(box(0.12, 0.03, 0.04), BONE2, [s * 0.1, 0.17, 0.16], [0, 0, s * -0.4])        // alis tulang menukik
      .add(plate([[0, 0], [0.14, 0.04], [0.12, 0.1], [0, 0.06]], 0.025, 0.008), BONE2, [s * 0.15, -0.02, 0.1], [0, s * 1.3, 0]); // tulang pipi
    for (let k = 0; k < 5; k++) hp.aim(cone(0.016, 0.09, 4), BONE, [s * 0.05, -0.12, 0.25 + k * 0.08], [0, -1, 0.1]);
    // tanduk rusa raksasa bercabang banyak, ujung berembun es
    hp.add(taper([[s * 0.12, 0.2, -0.05], [s * 0.3, 0.55, -0.2], [s * 0.55, 1.0, -0.15], [s * 0.8, 1.55, -0.35], [s * 0.78, 2.15, -0.55]], 0.065, 0.014, 20, 7), ANT)
      .add(taper([[s * 0.31, 0.58, -0.2], [s * 0.72, 0.72, 0.02], [s * 1.05, 0.98, 0.2]], 0.04, 0.01, 10, 6), ANT2)
      .add(taper([[s * 0.55, 1.0, -0.15], [s * 0.95, 1.22, 0.12], [s * 1.25, 1.55, 0.12]], 0.038, 0.01, 10, 6), ANT2)
      .add(taper([[s * 0.8, 1.5, -0.33], [s * 1.15, 1.8, -0.2], [s * 1.3, 2.15, -0.35]], 0.032, 0.008, 10, 6), ANT)
      .add(taper([[s * 0.45, 0.85, -0.18], [s * 0.4, 1.25, -0.5], [s * 0.28, 1.55, -0.85]], 0.032, 0.008, 10, 6), ANT2)
      .add(taper([[s * 0.7, 1.3, -0.25], [s * 0.6, 1.7, -0.7], [s * 0.52, 2.0, -1.0]], 0.028, 0.007, 10, 6), ANT);
    for (const tip of [[s * 1.05, 0.98, 0.2], [s * 1.25, 1.55, 0.12], [s * 1.3, 2.15, -0.35], [s * 0.78, 2.15, -0.55], [s * 0.28, 1.55, -0.85]] as V3[]) hp.add(sph(0.03, 6, 5), FROST, tip, Z, 1, "ice");
    // REVISI: tanduk lebih besar & lebih banyak cabang (seperti referensi), tulang pipi tajam, es menetes dari rahang
    hp.add(taper([[s * 0.78, 2.15, -0.55], [s * 0.9, 2.6, -0.5], [s * 1.1, 2.95, -0.6]], 0.03, 0.006, 10, 6), ANT)
      .add(taper([[s * 0.8, 1.9, -0.45], [s * 1.25, 2.3, -0.6], [s * 1.55, 2.5, -0.5]], 0.028, 0.006, 10, 6), ANT2)
      .add(taper([[s * 1.25, 1.55, 0.12], [s * 1.6, 1.85, 0.3], [s * 1.75, 2.2, 0.25]], 0.026, 0.006, 10, 6), ANT)
      .add(taper([[s * 0.6, 1.2, -0.2], [s * 0.95, 1.5, 0.35], [s * 1.0, 1.85, 0.55]], 0.026, 0.006, 10, 6), ANT2)
      .add(taper([[s * 1.15, 1.8, -0.2], [s * 1.5, 2.1, -0.05], [s * 1.6, 2.55, -0.1]], 0.024, 0.005, 10, 6), ANT);
    for (let k = 0; k < 3; k++) hp.aim(crystal(0.015, 0.12 + k * 0.04, 4, 0.3), FROST, [s * 0.06, -0.14, 0.3 + k * 0.12], [0, -1, 0], 1, "ice");
  }
  hp.build(head);
  const eyeGlow = at(glowSprite(EYE, 0.55, 0.8), 0, 0.08, 0.24); head.add(eyeGlow);
  const jaw = grp(head, 0, -0.12, 0.12);
  const jp = new PB().add(taper([[0, 0, 0], [0, -0.03, 0.3], [0, -0.05, 0.52]], 0.09, 0.045, 8, 6), BONE2).add(box(0.12, 0.02, 0.4), BLOOD, [0, 0.03, 0.26]);
  for (const s of [1, -1]) for (let k = 0; k < 5; k++) jp.aim(cone(0.016, 0.08, 4), BONE, [s * 0.04, 0.02, 0.12 + k * 0.08], [0, 1, 0]);
  jp.build(jaw);
  const arms = [1, -1].map((s) => {
    const sh = grp(torso, s * 0.52, 1.25, 0.45);
    new PB().add(sph(0.13, 10, 8), SKIN2).add(taper([[0, 0, 0], [s * 0.04, -0.65, 0.02], [s * 0.06, -1.25, 0.05]], 0.1, 0.065, 10, 8), SKIN).build(sh);
    const el = grp(sh, s * 0.06, -1.25, 0.05);
    const lo = new PB().add(sph(0.075, 8, 6), SKIN2).add(taper([[0, 0, 0], [0, -0.6, 0.06], [0, -1.15, 0.12]], 0.065, 0.045, 10, 8), SKIN)
      .add(box(0.14, 0.18, 0.06), SKIN3, [0, -1.24, 0.14]);
    for (let f = 0; f < 4; f++) lo.add(taper([[(f - 1.5) * 0.04, -1.3, 0.15], [(f - 1.5) * 0.065, -1.7, 0.26], [(f - 1.5) * 0.075, -2.1, 0.55]], 0.026, 0.004, 12, 6), f % 2 ? CLAW : 0x241e18);
    lo.add(box(0.14, 0.06, 0.05), BLOOD, [0, -1.3, 0.16]);
    // sobekan kain hitam menjuntai dari lengan bawah
    for (let k = 0; k < 4; k++) lo.add(strip(0.04, 0.5 + k * 0.15), k % 2 ? FUR : FUR2, [s * 0.05 * (k - 1.5), -0.3 - k * 0.15, -0.05], [0, PI / 2 * s, 0]);
    lo.build(el);
    return { sh, el, s };
  });
  // kaki rusa digitigrade (paha, betis terbalik, kuku belah)
  const legs = [1, -1].map((s) => {
    const hip = grp(hips, s * 0.26, -0.05, 0);
    new PB().add(taper([[0, 0.1, 0], [0, -0.4, 0.22], [0, -0.8, 0.4]], 0.18, 0.1, 10, 8), SKIN).build(hip);
    const knee = grp(hip, 0, -0.8, 0.4);
    new PB().add(taper([[0, 0, 0], [0, -0.45, -0.3], [0, -0.85, -0.45]], 0.09, 0.055, 8, 8), SKIN2)
      .add(taper([[0, -0.85, -0.45], [0, -1.2, -0.3], [0, -1.48, -0.18]], 0.055, 0.045, 8, 6), SKIN3)
      .add(cone(0.08, 0.15, 6), CLAW, [0.035, -1.52, -0.12], [PI, 0, 0]).add(cone(0.08, 0.15, 6), CLAW, [-0.035, -1.52, -0.12], [PI, 0, 0])
      .build(knee);
    return { hip, knee, s };
  });
  const mist = grp(root, 0, 0.45, 0);
  for (let i = 0; i < 6; i++) mist.add(at(glowSprite(0x9fd4ff, 2.6, 0.22), Math.cos(i * 1.1) * 1.0, 0, Math.sin(i * 1.1) * 1.0));
  outline(root, 150);
  const cast = caster(), move = mover();
  let air = 0;
  return {
    root, scale: 1.7,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack, ph = e.anim * 5.2;
      air = ease(air, e.y > 0.25 ? 1 : 0, 14, dt);
      const chase = b && a === 0, claw = b && a === 1, scream = b && a === 2 && ct < 1.6;
      root.position.y = e.y;
      const run = Math.min(1.6, m);
      hips.position.y = 2.3 + Math.abs(Math.sin(ph)) * 0.1 * run;
      torso.rotation.x = ease(torso.rotation.x, 0.3 + 0.35 * Math.min(1, run) + (scream ? -0.7 : 0) + air * 0.4 + (claw ? 0.2 : 0) + Math.sin(t * 1.3) * 0.03, 10, dt);
      const twitch = Math.sin(t * 11) > 0.9 ? Math.sin(t * 70) * 0.2 : 0;
      neck.rotation.x = scream ? -0.9 : -0.25 - run * 0.15;
      head.rotation.set(scream ? -0.6 + Math.sin(t * 40) * 0.05 : 0.15, Math.sin(t * 0.7) * 0.25 * (1 - run * 0.5), twitch);
      jaw.rotation.x = ease(jaw.rotation.x, scream ? 0.95 + Math.sin(t * 34) * 0.06 : air > 0.2 || chase || claw ? 0.65 : 0.1 + Math.sin(t * 2.6) * 0.06, 14, dt);
      eyeGlow.scale.setScalar(b ? 1.4 + Math.sin(t * 20) * 0.3 : 0.9);
      mist.rotation.y = t * 0.4;
      arms.forEach(({ sh, el, s }, idx) => {
        let rx: number, rz: number, ex: number;
        if (air > 0.1 || chase) { rx = -2.0 * Math.max(air, 0.7); rz = s * 0.45; ex = -0.4; }
        else if (claw) { const first = ct < 0.75, mine = first ? idx === 0 : idx === 1, u = clamp01(((first ? ct : ct - 0.75) - 0.35) / 0.25); rx = mine ? -2.6 + u * 3.0 : -0.3; rz = mine ? s * (1.2 - u * 1.8) : s * 0.3; ex = mine ? -0.2 : -0.6; }
        else if (scream) { rx = -0.6; rz = s * 1.6; ex = -0.9 + Math.sin(t * 25) * 0.06; }
        else { rx = 0.3 - Math.sin(ph + (s > 0 ? 0 : PI)) * 0.8 * run + Math.sin(t * 1.4 + s) * 0.05; rz = s * 0.12; ex = -0.25 - run * 0.4; }
        sh.rotation.x = ease(sh.rotation.x, rx, 14, dt); sh.rotation.z = ease(sh.rotation.z, rz, 14, dt); el.rotation.x = ease(el.rotation.x, ex, 14, dt);
      });
      for (const { hip, knee, s } of legs) {
        const sw = Math.sin(ph + (s > 0 ? 0 : PI));
        hip.rotation.x = -0.3 + sw * 0.75 * run - air * 0.6;
        knee.rotation.x = -Math.max(0, -sw) * 0.5 * run + air * 0.6;
      }
    },
  };
}