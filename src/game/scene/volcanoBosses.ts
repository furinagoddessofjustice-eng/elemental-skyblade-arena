// REVISI Boss Lantai 26-50 (HD, seram): 30 Iblis Neraka · 35 Banteng Neraka · 40 Banaspati · 45 Kuyang.
// Model prosedural bersendi penuh dengan gerak hidup (napas, kedut, gait, api yang berkobar) dan pose skill yang jelas.
// Indeks pose = urutan skill di MINI_BOSSES (rules.ts).
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, crystal, cyl, glowSprite, outline, sph, type V3 } from "./builders";
import { lathe, plate, ring as hring, taper } from "./heroKit";
import type { BossRig } from "./bosses";

const PI = Math.PI, TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const grp = (p: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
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
const LAVA = 0xff4a10, HOT = 0xffc040, EMBER = 0xff7a1c, BONE = 0xe6dcc4, DARK = 0x070303;
/** Lidah api: dua kerucut glow berlapis. */
function flame(pb: PB, p: V3, dir: V3, len: number, r: number, c1 = EMBER, c2 = HOT) {
  pb.aim(cone(r, len, 7), c1, p, dir, 1, "glow").aim(cone(r * 0.55, len * 0.72, 7), c2, [p[0], p[1] + 0.01, p[2]], dir, 1, "glow");
}
function vein(pb: PB, pts: V3[], r = 0.03, col = LAVA) { pb.add(taper(pts, r, r * 0.35, 12, 5), col, Z, Z, 1, "glow"); }
/** Kobaran api yang bisa "berkedip" (group diskala tiap frame). */
function fireCluster(parent: THREE.Object3D, n: number, rad: number, len: number, r: number, y = 0) {
  const g = grp(parent, 0, y, 0);
  const pb = new PB();
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, rr = rad * (0.6 + (i % 3) * 0.2); flame(pb, [Math.cos(a) * rr, 0, Math.sin(a) * rr], [Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35], len * (0.7 + (i % 4) * 0.15), r); }
  pb.build(g);
  return g;
}

// =====================================================================================
/** IBLIS NERAKA (Lantai 30): iblis kurus menjulang 3 m — kulit merah-hitam terbakar dengan retakan lava, tulang rusuk
 *  menonjol, tanduk kambing raksasa melingkar, sayap kelelawar compang-camping, lengan panjang bercakar sabit,
 *  kaki kambing berkuku belah, ekor berduri, mahkota api & mata kuning menyala. */
export function hellDemonHD(): BossRig {
  const root = new THREE.Group();
  const SK = 0x6a1410, SK2 = 0x3a0a08, SK3 = 0x962418, HORN = 0x1a1210, CLAW = 0x120c0a, WING = 0x2a0c0a, WING2 = 0x4a1410;
  const hips = grp(root, 0, 1.55, 0);
  const torso = grp(hips);
  const tb = new PB()
    .add(lathe([[0.2, -0.05], [0.22, 0.2], [0.3, 0.55], [0.42, 0.85], [0.46, 1.0], [0.36, 1.12], [0.12, 1.2]], 26), SK, Z, Z, [1, 1, 0.7])
    .add(sph(0.22, 14, 10), SK2, [0, 0, 0], Z, [1.2, 0.7, 0.9]);
  // rusuk menonjol & perut cekung
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) tb.add(taper([[s * 0.04, 0.85 - i * 0.1, 0.27], [s * 0.2, 0.8 - i * 0.1, 0.24], [s * 0.34, 0.7 - i * 0.1, 0.1]], 0.025, 0.012, 8, 5), SK3);
  vein(tb, [[0, 1.05, 0.3], [0.08, 0.75, 0.29], [0.02, 0.45, 0.24], [0.1, 0.15, 0.2]], 0.035);
  vein(tb, [[0.08, 0.75, 0.29], [0.3, 0.6, 0.18]], 0.025, HOT);
  vein(tb, [[-0.05, 0.9, 0.3], [-0.22, 0.55, 0.22], [-0.15, 0.2, 0.2]], 0.03);
  tb.add(sph(0.1, 12, 10), LAVA, [0, 0.92, 0.26], Z, [1, 1, 0.5], "glow");          // jantung lava terlihat di dada
  // duri punggung
  for (let i = 0; i < 6; i++) tb.aim(cone(0.05, 0.25 + (i % 2) * 0.1, 5), HORN, [0, 0.2 + i * 0.17, -0.27], [0, 0.4, -1]);
  // cawat kain hangus & sabuk rantai tengkorak
  tb.add(hring(0.25, 0.04, TAU, 20), 0x2a2222, [0, -0.02, 0], [PI / 2, 0, 0], [1, 0.75, 1]);
  for (let i = 0; i < 3; i++) tb.add(sph(0.06, 8, 6), BONE, [(i - 1) * 0.13, -0.04, 0.2]);
  for (let i = 0; i < 6; i++) tb.add(plate([[-0.05, 0], [0.05, 0], [0.02, -0.45], [-0.02, -0.42]], 0.02, 0.004), 0x1a0806, [(i - 2.5) * 0.08, -0.04, i < 3 ? 0.18 : -0.18], [i < 3 ? 0.1 : -0.1, 0, (i - 2.5) * 0.06]);
  tb.build(torso);
  const heart = at(glowSprite(LAVA, 0.9, 0.6), 0, 0.92, 0.3); torso.add(heart);
  // ekor berduri melambai (3 ruas)
  const tail: THREE.Group[] = [];
  let tp: THREE.Object3D = hips;
  for (let i = 0; i < 4; i++) {
    const seg = grp(tp, 0, i === 0 ? -0.05 : 0, i === 0 ? -0.18 : -0.38);
    const sp = new PB().add(taper([[0, 0, 0], [0, -0.02, -0.2], [0, 0, -0.4]], 0.06 - i * 0.012, 0.05 - i * 0.012, 8, 6), SK2);
    if (i === 3) sp.aim(cone(0.1, 0.3, 4), HORN, [0, 0, -0.5], [0, 0.3, -1]).aim(cone(0.05, 0.18, 4), HORN, [0.06, 0, -0.4], [1, 0.2, -0.5]).aim(cone(0.05, 0.18, 4), HORN, [-0.06, 0, -0.4], [-1, 0.2, -0.5]);
    sp.build(seg); tail.push(seg); tp = seg;
  }
  // sayap besar compang-camping
  const wings = [1, -1].map((s) => {
    const w = grp(torso, s * 0.2, 0.95, -0.25);
    const wp = new PB();
    const tips: V3[] = [[s * 2.3, 1.1, -0.4], [s * 2.2, 0.2, -0.6], [s * 1.7, -0.5, -0.6], [s * 1.0, -0.8, -0.5], [s * 0.4, -0.6, -0.35]];
    wp.add(taper([[0, 0, 0], [s * 0.7, 0.55, -0.15], [s * 1.3, 0.95, -0.3]], 0.06, 0.035, 12, 6), HORN);
    tips.forEach((tp2) => wp.add(taper([[s * 1.3, 0.95, -0.3], [(tp2[0] + s * 1.3) / 2, (tp2[1] + 0.95) / 2 + 0.1, (tp2[2] - 0.3) / 2], tp2], 0.03, 0.006, 10, 4), HORN));
    wp.aim(cone(0.05, 0.3, 5), BONE, [s * 1.3, 0.97, -0.3], [s * 0.3, 1, 0]);
    const pts: V3[] = [[0, 0, 0], [s * 1.3, 0.95, -0.3], ...tips, [s * 0.1, -0.3, -0.15]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[0]!, b = pts[i]!, c = pts[i + 1]!;
      // membran sedikit sobek: titik tengah tepi bawah ditarik ke dalam
      const mid: V3 = [(b[0] + c[0]) / 2 * 0.86, (b[1] + c[1]) / 2 * 0.86, (b[2] + c[2]) / 2];
      for (const tri of [[a, b, mid], [a, mid, c]] as V3[][]) {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute([...tri[0]!, ...tri[1]!, ...tri[2]!, ...tri[0]!, ...tri[2]!, ...tri[1]!], 3));
        g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(12), 2));
        g.computeVertexNormals();
        wp.add(g, i % 2 ? WING : WING2);
      }
    }
    // urat lava di membran
    vein(wp, [[s * 0.3, 0.1, -0.1], [s * 0.9, 0.3, -0.3], [s * 1.6, 0.1, -0.5]], 0.018, EMBER);
    wp.build(w);
    return { w, s };
  });
  // kepala: tengkorak iblis memanjang, tanduk kambing melingkar besar, rahang bertaring, mahkota api
  const head = grp(torso, 0, 1.28, 0.08);
  const hp = new PB()
    .add(cyl(0.07, 0.09, 0.2, 10), SK2, [0, -0.1, -0.02])
    .add(sph(0.2, 20, 16), SK, [0, 0.08, 0], Z, [0.9, 1.1, 1.0])
    .add(sph(0.14, 16, 12), SK3, [0, -0.02, 0.12], Z, [0.85, 0.95, 0.9])
    .add(box(0.3, 0.05, 0.1), SK2, [0, 0.13, 0.15], [-0.4, 0, 0]);
  for (const s of [1, -1]) {
    hp.add(sph(0.045, 10, 8), DARK, [s * 0.07, 0.07, 0.18], Z, [1.4, 0.7, 0.6])
      .add(box(0.08, 0.025, 0.02), HOT, [s * 0.07, 0.075, 0.2], [0, 0, s * -0.4], 1, "glow")
      .add(taper([[s * 0.12, 0.18, -0.02], [s * 0.32, 0.32, -0.1], [s * 0.45, 0.2, -0.3], [s * 0.4, -0.02, -0.28], [s * 0.3, 0.02, -0.12], [s * 0.36, 0.16, 0.0]], 0.075, 0.012, 26, 10), HORN)
      .add(taper([[s * 0.06, 0.24, 0.02], [s * 0.1, 0.45, 0.04], [s * 0.06, 0.62, 0.12]], 0.04, 0.006, 12, 8), HORN)
      .aim(cone(0.04, 0.2, 5), SK, [s * 0.17, 0.05, -0.02], [s, 0.3, -0.4]);
  }
  for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; flame(hp, [Math.sin(a) * 0.14, 0.26, Math.cos(a) * 0.06 - 0.06], [Math.sin(a) * 0.5, 1, -0.3], 0.3 + (i === 3 ? 0.18 : 0), 0.05); }
  for (let k = 0; k < 6; k++) hp.aim(cone(0.012, k === 1 || k === 4 ? 0.08 : 0.045, 5), BONE, [(k - 2.5) * 0.03, -0.06, 0.22], [0, -1, 0.1]);
  hp.build(head);
  const eyeGlow = at(glowSprite(HOT, 0.6, 0.8), 0, 0.075, 0.22); head.add(eyeGlow);
  const jaw = grp(head, 0, -0.07, 0.08);
  const jp = new PB().add(box(0.16, 0.05, 0.16), SK2, [0, -0.03, 0.06]).add(box(0.12, 0.02, 0.12), LAVA, [0, 0.0, 0.07], Z, 1, "glow");
  for (let k = 0; k < 5; k++) jp.aim(cone(0.012, 0.05, 5), BONE, [(k - 2) * 0.03, 0.0, 0.13], [0, 1, 0.1]);
  jp.build(jaw);
  const mouthFire = at(glowSprite(EMBER, 1.0, 0), 0, -0.06, 0.4); head.add(mouthFire);
  // lengan panjang kurus dengan cakar sabit
  const arms = [1, -1].map((s) => {
    const sh = grp(torso, s * 0.44, 0.98, 0);
    new PB().add(sph(0.11, 12, 10), SK3).add(taper([[0, 0, 0], [s * 0.04, -0.35, 0.02], [s * 0.05, -0.7, 0.04]], 0.09, 0.065, 10, 8), SK)
      .aim(cone(0.04, 0.18, 5), HORN, [s * 0.1, 0.02, -0.02], [s, 0.6, -0.3]).build(sh);
    const el = grp(sh, s * 0.05, -0.72, 0.04);
    const lp = new PB().add(sph(0.065, 10, 8), SK2).add(taper([[0, 0, 0], [0, -0.35, 0.03], [0, -0.68, 0.05]], 0.065, 0.05, 10, 8), SK)
      .add(sph(0.07, 10, 8), SK2, [0, -0.72, 0.06]);
    vein(lp, [[s * 0.06, -0.1, 0.04], [s * 0.07, -0.4, 0.05], [s * 0.05, -0.62, 0.06]], 0.015);
    for (let f = 0; f < 4; f++) lp.add(taper([[(f - 1.5) * 0.04, -0.76, 0.08], [(f - 1.5) * 0.06, -0.95, 0.18], [(f - 1.5) * 0.065, -1.12, 0.38], [(f - 1.5) * 0.06, -1.18, 0.55]], 0.02, 0.003, 12, 5), CLAW);
    lp.build(el);
    return { sh, el, s };
  });
  // kaki kambing (paha → tulang kering mundur → kuku)
  const legs = [1, -1].map((s) => {
    const hip = grp(hips, s * 0.18, -0.05, 0);
    new PB().add(taper([[0, 0, 0], [0, -0.35, 0.18], [0, -0.62, 0.12]], 0.13, 0.09, 10, 8), SK).build(hip);
    const knee = grp(hip, 0, -0.62, 0.12);
    new PB().add(taper([[0, 0, 0], [0, -0.3, -0.18], [0, -0.55, -0.1]], 0.08, 0.06, 10, 8), SK2)
      .add(taper([[0, -0.55, -0.1], [0, -0.78, 0.0], [0, -0.88, 0.04]], 0.05, 0.045, 8, 6), SK2)
      .add(box(0.11, 0.06, 0.16), HORN, [0, -0.9, 0.08])
      .aim(cone(0.03, 0.12, 4), HORN, [0, -0.1, -0.1], [0, 0.2, -1]).build(knee);
    return { hip, knee, s };
  });
  const aura = grp(root, 0, 0.1, 0);
  const ap = new PB();
  for (let i = 0; i < 10; i++) { const a = i * TAU / 10; flame(ap, [Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8], [Math.cos(a) * 0.2, 1, Math.sin(a) * 0.2], 0.5 + (i % 3) * 0.2, 0.1); }
  ap.build(aura);
  root.add(at(glowSprite(0xff3a10, 3.2, 0.3), 0, 0.2, 0));
  outline(root, 150);
  const cast = caster(), move = mover();
  return {
    root, scale: 1.7,
    update(e, t, dt) {
      const m = move(e, dt), ph = e.anim * 5.2, ct = cast(e, dt), b = busy(e), a = e.attack;
      const meteor = b && a === 0, breath = b && a === 1, claws = b && a === 2;
      root.position.y = e.y + Math.sin(t * 1.8) * 0.04;
      hips.position.y = 1.55 + Math.abs(Math.sin(ph)) * 0.08 * m;
      torso.rotation.x = ease(torso.rotation.x, 0.22 + 0.15 * m + (meteor ? -0.35 : breath ? 0.35 : claws ? 0.3 : 0), 9, dt);
      torso.rotation.z = Math.sin(ph) * 0.05 * m + (claws ? Math.sin(ct * TAU * 1.6) * 0.25 : 0);
      torso.rotation.y = claws ? Math.sin(ct * TAU * 1.6) * 0.5 : ease(torso.rotation.y, 0, 6, dt);
      torso.scale.setScalar(1 + Math.sin(t * 2.4) * 0.015);
      const tw = Math.sin(t * 11) > 0.92 ? Math.sin(t * 61) * 0.25 : 0;   // kedutan kepala iblis
      head.rotation.set(ease(head.rotation.x, meteor ? -0.6 : breath ? 0.25 : -0.1, 10, dt) + tw * 0.4, Math.sin(t * 0.8) * 0.35 + tw, Math.sin(t * 1.3) * 0.12 + tw * 0.5);
      jaw.rotation.x = ease(jaw.rotation.x, breath ? 0.8 + Math.sin(t * 34) * 0.06 : meteor ? 0.5 : 0.1 + Math.max(0, Math.sin(t * 2.1)) * 0.12, 14, dt);
      (mouthFire.material as THREE.SpriteMaterial).opacity = breath ? 0.9 : 0;
      eyeGlow.scale.setScalar(b ? 0.9 + Math.sin(t * 18) * 0.15 : 0.6);
      heart.scale.setScalar(0.9 + Math.abs(Math.sin(t * 3.2)) * 0.35);
      tail.forEach((sg, i) => { sg.rotation.y = Math.sin(t * 2.2 - i * 0.7) * 0.32; sg.rotation.x = 0.15 + Math.sin(t * 1.6 - i * 0.5) * 0.1; });
      wings.forEach(({ w, s }) => {
        const flap = meteor ? Math.sin(t * 9) * 0.45 : Math.sin(t * 1.6) * 0.12;
        w.rotation.y = ease(w.rotation.y, s * (meteor ? 0.1 : 0.55) + s * flap, 8, dt);
        w.rotation.z = ease(w.rotation.z, s * (meteor ? 0.35 : -0.05), 8, dt);
      });
      arms.forEach(({ sh, el, s }, idx) => {
        let rx: number, rz: number, ex: number;
        if (meteor) { rx = -2.8 + Math.sin(t * 5 + idx) * 0.1; rz = s * 0.55; ex = -0.3; }
        else if (breath) { rx = -0.7; rz = s * 0.7; ex = -1.0; }
        else if (claws) {
          const k = Math.floor(ct / 0.62), mine = k % 2 === idx, u = (ct % 0.62) / 0.62;
          rx = mine ? (u < 0.45 ? -2.6 : -2.6 + (u - 0.45) * 5.0) : -0.4; rz = mine ? s * (1.1 - u * 1.8) : s * 0.3; ex = mine ? -0.2 : -1.1;
        } else { rx = -0.25 - Math.sin(ph + (s > 0 ? 0 : PI)) * 0.4 * m + Math.sin(t * 1.5 + idx) * 0.08; rz = s * 0.25; ex = -0.5 - Math.sin(t * 1.9 + idx) * 0.15; }
        sh.rotation.x = ease(sh.rotation.x, rx, 13, dt); sh.rotation.z = ease(sh.rotation.z, rz, 12, dt);
        el.rotation.x = ease(el.rotation.x, ex, 13, dt);
      });
      for (const { hip, knee, s } of legs) {
        const sw = Math.sin(ph + (s > 0 ? PI : 0));
        hip.rotation.x = ease(hip.rotation.x, -0.15 + sw * 0.55 * m + (breath ? -0.2 : 0), 14, dt);
        knee.rotation.x = ease(knee.rotation.x, 0.15 + Math.max(0, -sw) * 0.6 * m, 14, dt);
      }
      aura.rotation.y = t * 0.6;
      aura.scale.set(1, 0.8 + Math.sin(t * 7) * 0.15 + (meteor ? 0.6 : 0), 1);
    },
  };
}

// =====================================================================================
/** BANTENG NERAKA (Lantai 35): banteng raksasa berzirah obsidian bergaris lava, punuk berduri kristal, tanduk besar
 *  yang ujungnya terbakar, cincin hidung besi berantai, uap panas dari lubang hidung, mata merah menyala,
 *  rantai neraka putus melilit badan, ekor berapi. Berdiri empat kaki dengan gait berat. */
export function hellBullHD(): BossRig {
  const root = new THREE.Group();
  const HIDE = 0x1a1414, HIDE2 = 0x2e2220, ARM = 0x3a3036, ARM2 = 0x50444a, HORN = 0xe0d2b4, HOOF = 0x100c0a, IRON = 0x3a3434, GOLD = 0xb88a3a;
  const body = grp(root, 0, 1.7, 0);
  const bp = new PB()
    .add(sph(0.9, 24, 18), HIDE, [0, 0, -0.25], Z, [1.0, 0.92, 1.7])
    .add(sph(0.95, 24, 18), HIDE2, [0, 0.35, 0.75], Z, [1.1, 1.08, 0.95])            // dada & punuk besar
    .add(sph(0.62, 18, 14), HIDE, [0, -0.2, 1.05], Z, [1.0, 1.0, 0.8]);
  // pelat zirah obsidian di punggung & bahu (dengan celah lava)
  for (let i = 0; i < 5; i++) {
    bp.add(plate([[-0.8, 0], [0.8, 0], [0.7, 0.45], [-0.7, 0.45]], 0.1, 0.03), i % 2 ? ARM : ARM2, [0, 0.82 - i * 0.06, 0.85 - i * 0.48], [-PI / 2 + 0.25, 0, 0], [1 - i * 0.05, 1, 1]);
    bp.add(box(1.25 - i * 0.08, 0.03, 0.05), LAVA, [0, 0.86 - i * 0.06, 0.62 - i * 0.48], Z, 1, "glow");
  }
  for (let i = 0; i < 8; i++) bp.aim(crystal(0.15, 0.5 + (i % 3) * 0.3, 6, 0.2), i % 3 === 1 ? LAVA : ARM2, [0, 1.15 - i * 0.07, 1.0 - i * 0.32], [0, 1, -0.35], 1, i % 3 === 1 ? "glow" : "lit");
  for (const s of [1, -1]) {
    bp.add(sph(0.55, 16, 12), ARM, [s * 0.75, 0.35, 0.95], Z, [0.6, 0.9, 1.0]);
    for (let i = 0; i < 5; i++) {
      vein(bp, [[s * 0.88, 0.25 + Math.sin(i * 2) * 0.15, 0.55 - i * 0.42], [s * 0.92, -0.05, 0.45 - i * 0.42], [s * 0.85, -0.35, 0.5 - i * 0.42]], 0.035);
    }
  }
  // rantai neraka melilit badan
  for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; bp.add(hring(0.09, 0.025, TAU, 10), IRON, [Math.cos(a) * 0.95, Math.sin(a) * 0.85, 0.1 + Math.sin(a * 2) * 0.05], [0, PI / 2, a + (i % 2 ? PI / 2 : 0)]); }
  bp.add(sph(0.3, 14, 10), LAVA, [0, -0.25, 1.5], Z, [1, 0.8, 0.5], "glow");           // inti magma di dada
  bp.build(body);
  const core = at(glowSprite(LAVA, 2.2, 0.45), 0, -0.2, 1.6); body.add(core);
  // ekor berapi
  const tail = grp(body, 0, 0.35, -1.7);
  const tlp = new PB().add(taper([[0, 0, 0], [0, -0.4, -0.15], [0, -0.9, -0.1]], 0.06, 0.035, 10, 6), HIDE);
  flame(tlp, [0, -0.95, -0.1], [0, -1, -0.3], 0.5, 0.12);
  tlp.build(tail);
  // kepala besar menunduk dengan tanduk lebar
  const neck = grp(body, 0, 0.2, 1.45);
  const head = grp(neck, 0, 0, 0.2);
  const hp = new PB()
    .add(sph(0.52, 20, 16), HIDE2, [0, 0, 0.15], Z, [1.05, 0.95, 1.15])
    .add(sph(0.38, 18, 14), HIDE, [0, -0.28, 0.6], Z, [1.1, 0.8, 1.0])
    .add(plate([[-0.42, 0], [0.42, 0], [0.32, 0.5], [0, 0.62], [-0.32, 0.5]], 0.08, 0.02), ARM2, [0, 0.0, 0.62], [-1.1, 0, 0])   // topeng zirah dahi
    .add(box(0.04, 0.4, 0.04), LAVA, [0, 0.1, 0.66], [-1.1, 0, 0], 1, "glow")
    .add(hring(0.15, 0.035, TAU, 16), GOLD, [0, -0.48, 0.92], [0.3, 0, 0])            // cincin hidung
    .add(sph(0.06, 8, 6), DARK, [0.11, -0.32, 0.95]).add(sph(0.06, 8, 6), DARK, [-0.11, -0.32, 0.95]);
  for (let i = 0; i < 5; i++) hp.add(hring(0.06, 0.02, TAU, 8), IRON, [0, -0.62 - i * 0.1, 0.95 - i * 0.04], [0, i % 2 ? PI / 2 : 0, 0]);  // rantai dari cincin
  for (const s of [1, -1]) {
    hp.add(sph(0.075, 10, 8), DARK, [s * 0.28, 0.07, 0.48], Z, [1.2, 0.7, 0.6])
      .add(sph(0.05, 8, 6), 0xff2a10, [s * 0.28, 0.07, 0.52], Z, 1, "glow")
      // tanduk besar melengkung ke depan-atas, ujung terbakar
      .add(taper([[s * 0.36, 0.22, 0.05], [s * 0.85, 0.32, 0.0], [s * 1.25, 0.6, 0.3], [s * 1.3, 1.0, 0.8]], 0.19, 0.03, 22, 12), HORN)
      .add(taper([[s * 1.26, 0.72, 0.42], [s * 1.3, 1.0, 0.8]], 0.08, 0.02, 8, 8), LAVA, Z, Z, 1, "glow")
      .aim(cone(0.1, 0.3, 6), HIDE2, [s * 0.45, 0.05, -0.05], [s, 0.3, -0.5]);
    for (let k = 0; k < 4; k++) hp.add(hring(0.17 - k * 0.025, 0.02, TAU, 12), ARM2, [s * (0.55 + k * 0.18), 0.28 + k * 0.06, 0.02 + k * 0.05], [0, s * 1.2, 0]);
  }
  hp.build(head);
  const hornFire = [1, -1].map((s) => fireCluster(head, 5, 0.06, 0.45, 0.07, 0)).map((g, i) => { g.position.set((i === 0 ? 1 : -1) * 1.3, 1.0, 0.8); return g; });
  const steam = [1, -1].map((s) => { const sp = at(glowSprite(0xffd0a0, 0.8, 0), s * 0.11, -0.34, 1.05); head.add(sp); return sp; });
  const eyeGlow = at(glowSprite(0xff2a10, 1.2, 0.7), 0, 0.07, 0.55); head.add(eyeGlow);
  const jaw = grp(head, 0, -0.42, 0.35);
  new PB().add(sph(0.3, 14, 10), HIDE, [0, -0.06, 0.25], Z, [1.0, 0.45, 1.1]).add(box(0.3, 0.03, 0.3), LAVA, [0, 0.02, 0.3], Z, 1, "glow").build(jaw);
  // empat kaki: paha → lutut → kuku belah
  const legs = ([[1, 1], [-1, 1], [1, -1], [-1, -1]] as const).map(([s, f]) => {
    const hip = grp(body, s * 0.55, -0.25, f > 0 ? 0.85 : -1.05);
    new PB().add(taper([[0, 0.2, 0], [0, -0.3, f * 0.05], [0, -0.7, 0.0]], 0.3, 0.2, 12, 10), f > 0 ? HIDE2 : HIDE)
      .add(plate([[-0.22, 0], [0.22, 0], [0.18, -0.4], [-0.18, -0.4]], 0.06, 0.015), ARM, [s * 0.24, -0.05, 0], [0, s * PI / 2, 0])
      .build(hip);
    const knee = grp(hip, 0, -0.7, 0);
    new PB().add(taper([[0, 0, 0], [0, -0.35, -0.02], [0, -0.62, 0.02]], 0.15, 0.12, 10, 8), HIDE)
      .add(cyl(0.18, 0.2, 0.18, 10), HOOF, [0, -0.7, 0.03])
      .add(box(0.02, 0.18, 0.4), DARK, [0, -0.7, 0.05])
      .add(hring(0.17, 0.03, TAU, 14), IRON, [0, -0.5, 0.01], [PI / 2, 0, 0]).build(knee);
    return { hip, knee, s, f };
  });
  const dust = grp(root, 0, 0.3, 0);
  for (let i = 0; i < 5; i++) dust.add(at(glowSprite(0xff6a2a, 2.4, 0.18), Math.cos(i * 1.3) * 1.6, 0, Math.sin(i * 1.3) * 1.6));
  outline(root, 150);
  const cast = caster(), move = mover();
  return {
    root, scale: 1.85,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack;
      const charge = (b && (a === 0 || a === 2)) || m > 1.0, stomp = b && a === 1, toss = b && a === 2 && ct > 3.2;
      const gait = e.anim * (charge ? 9 : 5.5);
      root.position.y = e.y;
      const rear = stomp ? (ct < 1.0 ? Math.min(1, ct / 0.6) : Math.max(0, 1 - (ct - 1.0) / 0.12)) : 0;
      body.rotation.x = ease(body.rotation.x, -rear * 0.75 + (charge ? 0.1 : 0) + Math.sin(gait * 2) * 0.03 * m, 12, dt);
      body.position.y = 1.7 + rear * 0.5 + Math.abs(Math.sin(gait)) * 0.1 * m;
      body.rotation.z = Math.sin(gait) * 0.04 * m;
      body.scale.setScalar(1 + Math.sin(t * 2.0) * 0.012);
      neck.rotation.x = ease(neck.rotation.x, toss ? -0.9 : charge ? 0.5 : stomp ? -0.3 : 0.15 + Math.sin(t * 1.1) * 0.05, toss ? 16 : 9, dt);
      neck.rotation.y = charge ? 0 : Math.sin(t * 0.7) * 0.25;
      head.rotation.z = Math.sin(t * 1.3) * 0.05 + (b && a === 2 && !toss ? Math.sin(t * 14) * 0.15 : 0);
      jaw.rotation.x = ease(jaw.rotation.x, stomp || toss ? 0.5 : 0.05 + Math.max(0, Math.sin(t * 1.7)) * 0.06, 12, dt);
      const snort = Math.max(0, Math.sin(t * 1.9)) ** 6;
      steam.forEach((s) => { (s.material as THREE.SpriteMaterial).opacity = charge ? 0.8 : snort * 0.7; s.scale.setScalar(0.8 + snort * 0.8 + (charge ? 0.6 : 0)); });
      eyeGlow.scale.setScalar(b ? 1.5 + Math.sin(t * 18) * 0.2 : 1.1);
      hornFire.forEach((g, i) => g.scale.set(1, 0.8 + Math.sin(t * 13 + i) * 0.2 + (b ? 0.7 : 0), 1));
      tail.rotation.y = Math.sin(t * 3) * 0.4; tail.rotation.x = -0.3 + Math.sin(t * 2.1) * 0.15 + (charge ? -0.6 : 0);
      legs.forEach(({ hip, knee, s, f }) => {
        const p = gait + (f > 0 ? 0 : PI) + (s > 0 ? 0 : PI / 2);
        const sw = Math.sin(p);
        let hx = sw * 0.55 * Math.max(m, charge ? 1.2 : 0), kx = Math.max(0, -Math.cos(p)) * 0.7 * Math.max(m, charge ? 1.2 : 0);
        if (stomp && f > 0) { hx = -1.2 * rear + (rear < 0.2 && ct > 1 ? 0.2 : 0); kx = 1.1 * rear; }
        if (stomp && f < 0) { hx = 0.6 * rear; kx = 0.2; }
        if (b && a === 2 && !toss && m < 0.3 && f > 0 && s > 0) { hx = Math.sin(t * 10) > 0 ? 0.6 : -0.2; kx = 0.4; }    // mengais tanah
        hip.rotation.x = ease(hip.rotation.x, hx, 16, dt); knee.rotation.x = ease(knee.rotation.x, kx, 16, dt);
      });
      sop(core, 0.4 + Math.sin(t * 3) * 0.1 + (b ? 0.3 : 0));
      dust.visible = charge; dust.rotation.y = t * 2;
    },
  };
}
const sop = (s: THREE.Sprite, v: number) => { (s.material as THREE.SpriteMaterial).opacity = v; };

// =====================================================================================
/** BANASPATI (Lantai 40): hantu api mitos Jawa. Kerangka hangus yang BERJALAN DENGAN KEDUA TANGAN, kakinya mencuat
 *  ke atas terbakar, kepala tergantung TERBALIK di antara lengan dengan wajah merah menyala menyeringai, tubuh dibungkus
 *  kobaran api. Saat menyerang, apinya meledak membesar seperti bola api raksasa. */
export function banaspatiHD(): BossRig {
  const root = new THREE.Group();
  const B = 0x3a2a22, B2 = 0x5a4230, B3 = 0x1a1210, FACE = 0xc81a0a, FACE2 = 0xff3a10;
  const body = grp(root, 0, 1.25, 0);          // titik tengah: bahu di bawah, pinggul di atas
  // badan terbalik: dada di bawah (dekat bahu), pinggul di atas
  const bp = new PB()
    .add(taper([[0, 0.0, 0], [0, 0.45, -0.05], [0, 0.85, -0.08]], 0.24, 0.17, 14, 10), B)
    .add(sph(0.22, 14, 10), B2, [0, 0.95, -0.08], Z, [1.25, 0.7, 0.95]);
  // tulang rusuk hangus terbuka dengan api di dalam
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) bp.add(taper([[s * 0.03, 0.12 + i * 0.12, 0.2], [s * 0.2, 0.15 + i * 0.12, 0.16], [s * 0.26, 0.2 + i * 0.12, -0.05]], 0.022, 0.012, 8, 5), BONE);
  bp.add(sph(0.18, 12, 10), LAVA, [0, 0.35, 0.05], Z, [0.9, 1.4, 0.6], "glow");
  for (let i = 0; i < 6; i++) bp.aim(cone(0.035, 0.14, 4), BONE, [0, 0.1 + i * 0.14, -0.22], [0, 0, -1]);  // tulang belakang
  bp.build(body);
  const chestFire = at(glowSprite(LAVA, 1.6, 0.7), 0, 0.35, 0.1); body.add(chestFire);
  // kaki mencuat ke atas, menendang-nendang di udara, terbakar
  const legs = [1, -1].map((s) => {
    const hip = grp(body, s * 0.16, 0.95, -0.08);
    new PB().add(taper([[0, 0, 0], [s * 0.05, 0.35, -0.05], [s * 0.08, 0.6, 0]], 0.08, 0.06, 10, 8), B).add(sph(0.06, 8, 6), BONE, [s * 0.08, 0.62, 0.02]).build(hip);
    const knee = grp(hip, s * 0.08, 0.62, 0);
    const kp = new PB().add(taper([[0, 0, 0], [0, 0.3, -0.08], [0, 0.55, -0.05]], 0.055, 0.04, 8, 6), BONE2c());
    for (let f = 0; f < 4; f++) kp.add(taper([[(f - 1.5) * 0.025, 0.57, 0.0], [(f - 1.5) * 0.035, 0.7, 0.06]], 0.012, 0.004, 6, 4), BONE);
    kp.build(knee);
    const fire = fireCluster(knee, 5, 0.06, 0.6, 0.09, 0.55);
    return { hip, knee, s, fire };
  });
  // lengan menopang badan: bahu → siku → telapak di tanah (jari panjang bercakar)
  const arms = [1, -1].map((s) => {
    const sh = grp(body, s * 0.28, 0.05, 0);
    new PB().add(sph(0.09, 10, 8), B2).add(taper([[0, 0, 0], [s * 0.1, -0.32, 0.05], [s * 0.14, -0.6, 0.05]], 0.08, 0.06, 10, 8), B).build(sh);
    const el = grp(sh, s * 0.14, -0.6, 0.05);
    const ep = new PB().add(sph(0.06, 8, 6), BONE).add(taper([[0, 0, 0], [0, -0.3, 0.05], [0, -0.58, 0.05]], 0.06, 0.045, 10, 8), B)
      .add(sph(0.08, 10, 8), B3, [0, -0.62, 0.08], Z, [1.2, 0.5, 1.4]);
    for (let f = 0; f < 5; f++) ep.add(taper([[(f - 2) * 0.035, -0.63, 0.12], [(f - 2) * 0.06, -0.65, 0.28], [(f - 2) * 0.07, -0.66, 0.4]], 0.016, 0.004, 6, 4), BONE);
    ep.build(el);
    return { sh, el, s };
  });
  // KEPALA terbalik tergantung di antara lengan, wajah merah menyeringai menghadap depan (dagu di atas)
  const neck = grp(body, 0, 0.0, 0.05);
  const head = grp(neck, 0, -0.32, 0.12);
  const hp = new PB()
    .add(cyl(0.06, 0.07, 0.25, 8), B, [0, 0.18, -0.03])
    .add(sph(0.24, 20, 16), FACE, [0, 0, 0], Z, [0.95, 1.05, 0.95])
    // wajah TERBALIK: mulut lebar di atas, mata di bawah
    .add(box(0.3, 0.07, 0.08), DARK, [0, 0.1, 0.2], [0.2, 0, 0])
    .add(box(0.26, 0.04, 0.06), HOT, [0, 0.1, 0.22], [0.2, 0, 0], 1, "glow");
  for (let k = 0; k < 8; k++) hp.aim(cone(0.014, k === 1 || k === 6 ? 0.09 : 0.05, 5), BONE, [(k - 3.5) * 0.034, 0.075, 0.23], [0, 1, 0.1]);          // gigi bawah (menghadap atas karena terbalik)
  for (let k = 0; k < 8; k++) hp.aim(cone(0.014, k === 1 || k === 6 ? 0.09 : 0.05, 5), BONE, [(k - 3.5) * 0.034, 0.135, 0.22], [0, -1, 0.1]);
  for (const s of [1, -1]) {
    hp.add(sph(0.06, 12, 10), DARK, [s * 0.09, -0.08, 0.19], Z, [1.3, 0.8, 0.6])
      .add(sph(0.035, 10, 8), 0xffee80, [s * 0.09, -0.08, 0.23], Z, 1, "glow")
      .add(box(0.12, 0.03, 0.03), B3, [s * 0.09, -0.15, 0.2], [0, 0, s * 0.4])         // alis (di bawah mata karena terbalik)
      .add(taper([[s * 0.15, -0.12, 0], [s * 0.28, -0.25, -0.05], [s * 0.32, -0.42, 0.05]], 0.05, 0.008, 10, 6), B3);  // tanduk kecil menunjuk ke bawah
  }
  // rambut api yang menjilat ke BAWAH (karena kepala terbalik) lalu melengkung ke atas
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; flame(hp, [Math.cos(a) * 0.18, -0.18, Math.sin(a) * 0.15 - 0.05], [Math.cos(a) * 0.6, -0.3, Math.sin(a) * 0.6 - 0.2], 0.35, 0.06); }
  hp.build(head);
  const faceGlow = at(glowSprite(FACE2, 1.4, 0.6), 0, 0, 0.15); head.add(faceGlow);
  // kobaran api raksasa yang membungkus seluruh tubuh (dua lapis, berkedip)
  const fireA = fireCluster(body, 12, 0.35, 1.0, 0.16, -0.1);
  const fireB = fireCluster(body, 8, 0.25, 1.4, 0.14, 0.55);
  const halo = at(glowSprite(0xff5a10, 5.5, 0.4), 0, 0.5, 0); body.add(halo);
  const groundFire = fireCluster(root, 10, 0.9, 0.5, 0.12, 0.02);
  outline(root, 150);
  const cast = caster(), move = mover();
  return {
    root, scale: 1.8,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack;
      const wisp = b && a === 0, handRun = (b && a === 1) || m > 1.0, leap = b && a === 2, inferno = b && a === 3;
      const ph = e.anim * (handRun ? 10 : 6);
      root.position.y = e.y;
      body.position.y = 1.25 + Math.abs(Math.sin(ph)) * 0.1 * Math.max(m, handRun ? 1 : 0) + (inferno ? Math.min(0.6, ct * 0.5) : 0);
      body.rotation.x = ease(body.rotation.x, handRun ? 0.35 : leap ? 0.5 : 0.08, 10, dt);
      body.rotation.z = Math.sin(ph) * 0.08 * m + Math.sin(t * 1.3) * 0.04;
      body.rotation.y = inferno ? body.rotation.y + dt * 6 : ease(body.rotation.y, 0, 6, dt);
      // tangan "berjalan" bergantian, menopang badan
      arms.forEach(({ sh, el, s }, idx) => {
        const sw = Math.sin(ph + idx * PI);
        let rx = sw * 0.55 * Math.max(m, handRun ? 1.1 : 0), rz = s * 0.12, ex = -Math.max(0, Math.cos(ph + idx * PI)) * 0.5 * Math.max(m, handRun ? 1.1 : 0);
        if (wisp) { rx = -0.6; rz = s * 1.2; ex = -0.4; }
        if (leap) { rx = -1.6; rz = s * 0.4; ex = -0.2; }
        if (inferno) { rx = -0.2; rz = s * 1.4; ex = 0; }
        sh.rotation.x = ease(sh.rotation.x, rx, 14, dt); sh.rotation.z = ease(sh.rotation.z, rz, 12, dt); el.rotation.x = ease(el.rotation.x, ex, 14, dt);
      });
      // kaki menendang liar di udara
      legs.forEach(({ hip, knee, s, fire }, i) => {
        hip.rotation.x = Math.sin(t * 3.2 + i * 2) * 0.4 + (handRun ? Math.sin(ph * 0.5 + i) * 0.3 : 0);
        hip.rotation.z = s * (0.35 + Math.sin(t * 2.1 + i) * 0.15 + (inferno ? 0.5 : 0));
        knee.rotation.x = -0.4 + Math.sin(t * 4.1 + i * 1.5) * 0.45;
        fire.scale.set(1, 0.8 + Math.sin(t * 14 + i * 2) * 0.25, 1);
      });
      // kepala menggantung berayun, menyeringai, sesekali berputar menoleh tajam
      const tw = Math.sin(t * 7) > 0.93 ? Math.sin(t * 50) * 0.35 : 0;
      neck.rotation.x = ease(neck.rotation.x, leap ? -0.6 : 0.1 + Math.sin(t * 1.5) * 0.1, 8, dt);
      head.rotation.y = Math.sin(t * 0.9) * 0.4 + tw;
      head.rotation.z = Math.sin(t * 1.7) * 0.15;
      faceGlow.scale.setScalar(1.4 + Math.sin(t * 9) * 0.2 + (b ? 0.6 : 0));
      chestFire.scale.setScalar(1.6 + Math.sin(t * 6) * 0.3);
      const big = inferno ? 1.6 + Math.sin(t * 20) * 0.15 : wisp ? 1.3 : 1;
      fireA.scale.set(big, (0.85 + Math.sin(t * 11) * 0.15) * big, big);
      fireB.scale.set(big, (0.85 + Math.sin(t * 13 + 1) * 0.18) * big, big);
      fireA.rotation.y = t * 1.5; fireB.rotation.y = -t * 2.1;
      halo.scale.setScalar(5.5 * big + Math.sin(t * 7) * 0.4);
      groundFire.scale.set(1 + (inferno ? 1.2 : 0), 0.7 + Math.sin(t * 9) * 0.2, 1 + (inferno ? 1.2 : 0));
      groundFire.rotation.y = t;
    },
  };
}
function BONE2c() { return 0xb8a888; }

// =====================================================================================
/** KUYANG (Lantai 45): hantu Kalimantan — KEPALA WANITA yang terlepas dari tubuh dan terbang membawa organ dalamnya:
 *  tenggorokan, jantung berdenyut, sepasang paru, lambung, dan usus panjang yang terjuntai meneteskan darah.
 *  Rambut hitam panjang kusut berkibar, wajah pucat keabu-abuan, MATA MERAH menyala, mulut sobek bertaring berlumur darah.
 *  Ukuran humanoid (kepala setinggi manusia dewasa melayang ±2 m). */
export function kuyangHD(): BossRig {
  const root = new THREE.Group();
  const SKIN = 0xd8d0c8, SKIN2 = 0xa89a92, HAIR = 0x0a0808, HAIR2 = 0x1a1414, BLOOD = 0x8a0a0a, BLOOD2 = 0x5a0606, HEART = 0xa8141a, LUNG = 0xc8606a, GUT = 0xb8505a, GUT2 = 0x8a3038;
  const float = grp(root, 0, 2.1, 0);
  const head = grp(float);
  const hp = new PB()
    .add(sph(0.3, 28, 22), SKIN, [0, 0, 0], Z, [0.86, 1.05, 0.92])
    .add(sph(0.22, 22, 16), SKIN, [0, -0.12, 0.06], Z, [0.82, 0.85, 0.85])               // dagu
    .add(sph(0.075, 12, 10), SKIN2, [0, -0.02, 0.26], Z, [0.5, 0.7, 0.6]);               // hidung
  for (const s of [1, -1]) {
    hp.add(sph(0.07, 14, 10), DARK, [s * 0.1, 0.05, 0.22], Z, [1.25, 0.8, 0.5])           // rongga mata cekung gelap
      .add(sph(0.045, 12, 10), 0xff1a10, [s * 0.1, 0.05, 0.25], Z, [1.1, 0.9, 0.6], "glow")  // mata merah menyala
      .add(sph(0.016, 8, 6), 0x200000, [s * 0.1, 0.05, 0.28], Z, [0.6, 1.4, 0.5])
      .add(box(0.12, 0.018, 0.02), HAIR, [s * 0.1, 0.12, 0.24], [0, 0, s * -0.3])          // alis tipis menukik
      .add(box(0.1, 0.02, 0.012), 0x6a5a5a, [s * 0.1, -0.005, 0.25], [0, 0, s * 0.15])     // kantung mata gelap
      .add(taper([[s * 0.1, 0.0, 0.25], [s * 0.11, -0.08, 0.25], [s * 0.1, -0.2, 0.22]], 0.008, 0.004, 6, 4), BLOOD);  // air mata darah
  }
  // mulut sobek lebar sampai pipi, bertaring, berlumur darah
  hp.add(box(0.2, 0.05, 0.05), DARK, [0, -0.15, 0.22]).add(box(0.24, 0.012, 0.03), BLOOD, [0, -0.125, 0.235]).add(box(0.24, 0.012, 0.03), BLOOD, [0, -0.175, 0.23]);
  for (const s of [1, -1]) hp.add(box(0.06, 0.008, 0.02), BLOOD2, [s * 0.14, -0.13, 0.2], [0, s * 0.4, s * 0.3]);
  for (let k = 0; k < 6; k++) hp.aim(cone(0.008, k === 0 || k === 5 ? 0.06 : 0.025, 5), 0xf0e8d8, [(k - 2.5) * 0.03, -0.13, 0.24], [0, -1, 0.1]);
  for (let k = 0; k < 3; k++) hp.add(taper([[(k - 1) * 0.06, -0.2, 0.22], [(k - 1) * 0.06, -0.3, 0.2], [(k - 1) * 0.065, -0.4 - k * 0.05, 0.17]], 0.012, 0.004, 6, 4), BLOOD);   // darah menetes dari dagu
  // rambut hitam panjang: tudung rambut + poni belah tengah menutupi sebagian wajah
  hp.add(sph(0.315, 26, 20), HAIR, [0, 0.04, -0.04], Z, [0.9, 1.05, 0.95]);
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) hp.add(plate([[-0.03, 0], [0.03, 0], [0.025, -0.32 - i * 0.04], [-0.02, -0.3 - i * 0.04]], 0.02, 0.005), i % 2 ? HAIR2 : HAIR, [s * (0.05 + i * 0.055), 0.27 - i * 0.03, 0.2 - i * 0.04], [0.15, s * (0.25 + i * 0.15), s * 0.08]);
  hp.build(head);
  const eyeGlow = at(glowSprite(0xff1a10, 0.8, 0.8), 0, 0.05, 0.28); head.add(eyeGlow);
  const jaw = grp(head, 0, -0.17, 0.1);
  const jp = new PB().add(sph(0.16, 16, 12), SKIN, [0, -0.05, 0.02], Z, [0.85, 0.45, 0.8]).add(box(0.16, 0.02, 0.1), BLOOD, [0, 0.0, 0.1]);
  for (let k = 0; k < 5; k++) jp.aim(cone(0.008, k === 0 || k === 4 ? 0.05 : 0.022, 5), 0xf0e8d8, [(k - 2) * 0.03, 0.0, 0.13], [0, 1, 0.1]);
  jp.build(jaw);
  // helai rambut panjang yang berkibar (diikat ke kepala, digerakkan tiap frame)
  const hair = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8 - 0.5) * 2.6;
    const g = grp(head, Math.sin(a) * 0.24, 0.1, -Math.cos(a) * 0.22);
    new PB().add(plate([[-0.06, 0], [0.06, 0], [0.05, -0.6], [0.02, -1.0], [0, -1.25 - (i % 3) * 0.2], [-0.03, -0.95], [-0.05, -0.55]], 0.025, 0.006), i % 2 ? HAIR2 : HAIR).build(g);
    g.rotation.y = a;
    return { g, i };
  });
  // ORGAN DALAM yang terjuntai di bawah kepala
  const organs = grp(head, 0, -0.32, -0.02);
  const op = new PB()
    .add(taper([[0, 0.12, 0], [0, -0.05, 0.02], [0, -0.22, 0]], 0.05, 0.04, 10, 8), 0xd88a8a)                  // tenggorokan / trakea
    .add(hring(0.05, 0.01, TAU, 10), 0xe8b0b0, [0, 0.0, 0.01], [PI / 2, 0, 0]).add(hring(0.048, 0.01, TAU, 10), 0xe8b0b0, [0, -0.1, 0.01], [PI / 2, 0, 0])
    .add(taper([[0, 0.1, 0.03], [0.05, -0.15, 0.06], [0.02, -0.35, 0.05]], 0.022, 0.015, 10, 6), 0x5a2a6a)     // urat / pembuluh
    .add(taper([[0, 0.1, -0.03], [-0.05, -0.15, -0.04], [-0.03, -0.35, -0.02]], 0.022, 0.015, 10, 6), 0x8a1a1a);
  for (const s of [1, -1]) op.add(sph(0.13, 16, 12), LUNG, [s * 0.12, -0.38, -0.02], Z, [0.75, 1.15, 0.7]).add(sph(0.11, 12, 10), 0xa84a54, [s * 0.13, -0.42, 0.02], Z, [0.6, 1.0, 0.5]);
  op.add(sph(0.12, 16, 12), 0x9a6a3a, [0.02, -0.65, 0.04], Z, [1.2, 0.8, 0.8])         // lambung / hati
    .add(sph(0.09, 12, 10), 0x6a1414, [-0.08, -0.6, 0.06], Z, [1.3, 0.7, 0.8]);
  op.build(organs);
  const heart = grp(organs, 0.02, -0.36, 0.1);
  new PB().add(sph(0.085, 16, 12), HEART, [0, 0, 0], Z, [1, 1.15, 0.9]).add(sph(0.06, 12, 10), HEART, [0.04, 0.06, -0.01]).add(sph(0.06, 12, 10), HEART, [-0.04, 0.06, -0.01])
    .add(taper([[0.02, 0.08, 0], [0.04, 0.18, -0.02], [0.02, 0.24, 0]], 0.025, 0.02, 8, 6), 0x7a1a2a).add(sph(0.05, 10, 8), 0xff2a2a, [0, 0, 0.04], Z, 1, "glow").build(heart);
  // usus panjang terjuntai berayun (ruas bersendi) + satu usus PENJERAT yang bisa terjulur ke depan
  const guts: THREE.Group[][] = [];
  for (let k = 0; k < 3; k++) {
    const chain: THREE.Group[] = [];
    let par: THREE.Object3D = organs;
    for (let i = 0; i < 6; i++) {
      const sg = grp(par, i === 0 ? (k - 1) * 0.08 : 0, i === 0 ? -0.75 : -0.22, i === 0 ? 0.02 : 0);
      const gp = new PB().add(taper([[0, 0, 0], [0.03 * (i % 2 ? 1 : -1), -0.11, 0.02], [0, -0.22, 0]], 0.035 - i * 0.003, 0.033 - i * 0.003, 8, 6), i % 2 ? GUT : GUT2);
      if (i === 5) gp.add(sph(0.025, 6, 5), BLOOD, [0, -0.26, 0]);
      gp.build(sg); chain.push(sg); par = sg;
    }
    guts.push(chain);
  }
  const lash = grp(organs, 0, -0.55, 0.1);
  const lp = new PB();
  for (let i = 0; i < 14; i++) lp.add(sph(0.045, 8, 6), i % 2 ? GUT : GUT2, [Math.sin(i * 1.3) * 0.04, Math.cos(i * 1.7) * 0.03, i * 0.11], Z, [1, 1, 1.4]);
  lp.add(sph(0.06, 8, 6), BLOOD, [0, 0, 1.55]);
  lp.build(lash);
  // tetesan darah yang jatuh (sprite bergerak) + aura merah tipis
  const drops = Array.from({ length: 6 }, (_, i) => { const s = glowSprite(0xaa0a0a, 0.18, 0.9); (s.material as THREE.SpriteMaterial).blending = THREE.NormalBlending; root.add(s); return { s, ph: i / 6, x: (i % 3 - 1) * 0.1 }; });
  float.add(at(glowSprite(0xff1a1a, 2.6, 0.22), 0, -0.4, 0));
  outline(root, 150);
  const cast = caster(), move = mover();
  return {
    root, scale: 1.6,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack;
      const scream = b && a === 0, whip = b && a === 1, dive = b && a === 2, rain = b && a === 3;
      root.position.y = e.y;
      float.position.y = ease(float.position.y, 2.1 + (rain ? 2.5 : 0) + Math.sin(t * 2.2) * 0.15, 4, dt);
      float.position.x = Math.sin(t * 1.3) * 0.12;
      head.rotation.x = ease(head.rotation.x, scream ? -0.55 : dive ? 0.7 : whip ? 0.25 : 0.05 * m + Math.sin(t * 1.1) * 0.06, 10, dt);
      const tw = Math.sin(t * 5) > 0.9 ? Math.sin(t * 55) * 0.4 : 0;   // kepala berkedut miring tiba-tiba
      head.rotation.z = ease(head.rotation.z, Math.sin(t * 0.8) * 0.25, 4, dt) + tw * 0.5;
      head.rotation.y = scream ? Math.sin(t * 22) * 0.12 : Math.sin(t * 0.6) * 0.3 + tw;
      jaw.rotation.x = ease(jaw.rotation.x, scream ? 0.95 + Math.sin(t * 40) * 0.05 : dive ? 0.7 : 0.08 + Math.max(0, Math.sin(t * 3.3)) * 0.18, 14, dt);
      eyeGlow.scale.setScalar(b ? 1.2 + Math.sin(t * 20) * 0.2 : 0.75 + Math.sin(t * 3) * 0.1);
      heart.scale.setScalar(1 + Math.max(0, Math.sin(t * 7)) ** 4 * 0.35);
      organs.rotation.x = -head.rotation.x * 0.7 + (m * 0.35);   // organ selalu menggantung ke bawah, terseret saat bergerak
      organs.rotation.z = -head.rotation.z * 0.8;
      guts.forEach((ch, k) => ch.forEach((sg, i) => { sg.rotation.x = Math.sin(t * 2.6 - i * 0.6 + k) * 0.22 + m * 0.12; sg.rotation.z = Math.sin(t * 1.9 - i * 0.5 + k * 2) * 0.2; }));
      // usus penjerat: menjulur jauh ke depan saat Usus Penjerat
      const ext = whip ? Math.min(1, ct / 0.5) * (ct < 1.3 ? 1 : Math.max(0, 1 - (ct - 1.3) / 0.4)) : 0;
      lash.scale.set(1, 1, 0.35 + ext * 6.5);
      lash.rotation.x = ease(lash.rotation.x, whip ? -0.05 + organs.rotation.x * -1 : 1.25 + Math.sin(t * 2.3) * 0.2, 12, dt);
      lash.rotation.y = Math.sin(t * 2.7) * (whip ? 0.03 : 0.25);
      hair.forEach(({ g, i }) => { g.rotation.x = -0.15 - m * 0.5 + Math.sin(t * 2.4 + i * 0.7) * 0.15 + (scream ? -0.5 : 0) + (dive ? -0.6 : 0); g.rotation.z = Math.sin(t * 1.7 + i) * 0.12; });
      drops.forEach((d) => { const u = (t * 0.9 + d.ph) % 1; d.s.position.set(float.position.x + d.x, float.position.y - 1.6 - u * 1.8, float.position.z + 0.05); d.s.scale.setScalar(0.18 * (1 - u * 0.4)); (d.s.material as THREE.SpriteMaterial).opacity = 0.9 * (1 - u); });
    },
  };
}
void crystal;