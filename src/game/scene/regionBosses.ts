// REGION BARU — BOSS HD NUSANTARA (Lantai 21-30) & JEPANG (Lantai 31-40).
//  Nusantara: mini/elite Nyi Roro Kidul · Gatotkaca · Calon Arang · Lembu Sura, WORLD BOSS Mahapatih Gajah Mada (Lantai 30)
//  Jepang   : mini/elite Tamamo-no-Mae · Susanoo · Ibaraki-Doji · Yamata-no-Orochi, WORLD BOSS Oda Nobunaga (Lantai 40)
// REVISI HD (setara Tiongkok/Persia): semua model dirombak lebih detail — rambut helai demi helai, pakaian berlapis,
//  aksesori emas berukir, dan animasi tidak kaku lagi (ancang-ancang → hentakan → follow-through yang halus,
//  napas, pergeseran bobot, kain & rambut bergoyang). Tamamo-no-Mae kini gadis cantik berekor LIMA yang mengembang,
//  Orochi berleher berbuku-buku yang meliuk dengan rahang membuka, Lembu Sura berkepala kerbau sungguhan,
//  Nyi Roro Kidul ratu laut yang anggun. Gajah Mada ber-elemen TANAH (zirah batu retak bercahaya amber).
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, cyl, glowSprite, outline, sph, tor, type V3 } from "./builders";
import { animeBody, animeFace, animeSkull, cloth, lathe, plate, taper } from "./heroKit";
import type { BossRig } from "./bosses";
import { GAJAH, ODA } from "../rules";
import { enkiduView } from "./enkiduView";

const PI = Math.PI, TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const grp = (p: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const ease = (v: number, w: number, k: number, dt: number) => v + (w - v) * (1 - Math.exp(-k * dt));
const sm = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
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
  return { root, lift, hips, torso, head, armL, armR, legL, legR, handR, handL, st: { m: 0, ph: 0, t: 0, tw: 0, lean: 0 } };
}
type Rig = ReturnType<typeof human>;
function walk(r: Rig, m: number, ph: number, dt: number, stance = 0) {
  const sw = Math.sin(ph);
  r.legL.rotation.x = ease(r.legL.rotation.x, -sw * 0.7 * m - stance * 0.35, 14, dt);
  r.legR.rotation.x = ease(r.legR.rotation.x, sw * 0.7 * m + stance * 0.1, 14, dt);
  r.legL.rotation.z = ease(r.legL.rotation.z, stance * 0.22, 10, dt);
  r.legR.rotation.z = ease(r.legR.rotation.z, -stance * 0.22, 10, dt);
  r.st.m = m; r.st.ph = ph; r.st.t += dt;
  // REVISI HD: bobot tubuh hidup — pergeseran berat badan saat diam, pinggul bergoyang, badan condong saat berlari, napas.
  const shift = Math.sin(r.st.t * 0.9) * (1 - Math.min(1, m));
  r.hips.position.y = 0.92 - stance * 0.1 + Math.abs(sw) * 0.04 * m - Math.abs(shift) * 0.012;
  r.hips.position.x = ease(r.hips.position.x, shift * 0.025, 4, dt);
  r.hips.rotation.y = ease(r.hips.rotation.y, sw * 0.14 * m, 10, dt);
  r.hips.rotation.z = ease(r.hips.rotation.z, Math.cos(ph) * 0.05 * m + shift * 0.03, 10, dt);
  r.torso.rotation.x = ease(r.torso.rotation.x, 0.1 * Math.min(1, m) + stance * 0.12 + r.st.lean, 8, dt);
  r.torso.rotation.z = ease(r.torso.rotation.z, -shift * 0.035, 5, dt);
  const br = 1 + Math.sin(r.st.t * 1.7) * 0.014 * (1 - Math.min(1, m));
  r.torso.scale.set(br, 1 + (br - 1) * 0.6, br);
}
function arms(r: Rig, dt: number, rx: number, rz: number, lx: number, lz: number, k = 10) {
  r.armR.rotation.x = ease(r.armR.rotation.x, rx, k, dt); r.armR.rotation.z = ease(r.armR.rotation.z, rz, k, dt);
  r.armL.rotation.x = ease(r.armL.rotation.x, lx, k, dt); r.armL.rotation.z = ease(r.armL.rotation.z, lz, k, dt);
}
function head(r: Rig, skin: number, hair: number, eye: number, o: { female?: boolean; long?: boolean; beard?: boolean; sharp?: number; noCap?: boolean; lip?: number } = {}) {
  const hd = animeSkull(new PB(), skin, false, o.female ? 0.95 : 1.05);
  if (!o.noCap) hd.add(sph(0.162, 24, 18), hair, [0, 0.04, -0.04], Z, [1.03, 1, 1.03]);
  if (o.long) for (const s of [-1, 1, 0]) hd.add(taper([[s * 0.11, 0.02, -0.07], [s * 0.15, -0.3, -0.1], [s * 0.12, -0.62, -0.12]], 0.055, 0.02, 10, 8), hair);
  if (o.beard) { hd.add(box(0.13, 0.014, 0.02), hair, [0, -0.05, 0.14]); for (let i = 0; i < 5; i++) hd.add(sph(0.022, 8, 6), hair, [(i - 2) * 0.03, -0.11 - Math.abs(i - 2) * -0.01, 0.12]); }
  hd.build(r.head);
  animeFace(new PB(), { eye, eye2: o.female ? 0xffe0a0 : 0x6a4020, lash: 0x0c0806, brow: hair, sharp: o.sharp ?? (o.female ? 0.25 : 0.85), female: !!o.female, lip: o.lip ?? (o.female ? 0xd0606a : 0x8a4a3a) }).build(r.head);
}
/** Rambut panjang helai-demi-helai (poni, rambut samping, rambut belakang bergelombang) — gaya hero HD. */
function longHair(hd: PB, c1: number, c2: number, o: { len?: number; bangs?: number; back?: number; wave?: number; part?: boolean } = {}) {
  const len = o.len ?? 0.7, wv = o.wave ?? 0.025;
  hd.add(sph(0.17, 26, 18), c1, [0, 0.028, -0.022], Z, [1.03, 0.97, 1.05]);
  const lock = (pts: V3[], r0: number, c = c1) => hd.add(taper(pts, r0, 0.006, 16, 8), c);
  const nb = o.bangs ?? 7;
  for (let i = 0; i < nb; i++) { const u = (i - (nb - 1) / 2) / ((nb - 1) / 2), pp = o.part ? Math.sign(u) * 0.03 : 0; lock([[u * 0.1, 0.155, 0.1], [u * 0.125 + 0.012 + pp, 0.1, 0.158], [u * 0.145 + 0.025 + pp, 0.052 - Math.abs(u) * 0.05, 0.168]], 0.024, i % 2 ? c2 : c1); }
  for (const sd of [-1, 1]) {
    lock([[sd * 0.13, 0.06, 0.07], [sd * 0.17, -0.12, 0.09], [sd * 0.155, -0.34, 0.1], [sd * 0.165, -len * 0.78, 0.075]], 0.034);
    lock([[sd * 0.15, 0.04, 0.0], [sd * 0.2, -0.2, -0.02], [sd * 0.17, -0.45, -0.03], [sd * 0.2, -len, -0.05]], 0.032, c2);
  }
  const nbk = o.back ?? 9, mid = (nbk - 1) / 2;
  for (let i = 0; i < nbk; i++) {
    const a = PI + (i - mid) * (1.9 / nbk), sx = Math.sin(a), cz = Math.cos(a), L = len + (1 - Math.abs(i - mid) / mid) * 0.14, v = (i % 2 ? 1 : -1) * wv;
    lock([[sx * 0.12, 0, cz * 0.12 - 0.02], [sx * 0.19 + v, -0.2, cz * 0.19 - 0.05], [sx * 0.2 - v, -L * 0.6, cz * 0.2 - 0.07], [sx * 0.21 + v, -L, cz * 0.19 - 0.08]], 0.05, i % 2 ? c2 : c1);
  }
}
/** Rambut liar mencuat (dewa badai / oni / penyihir). */
function wildHair(hd: PB, c1: number, c2: number, n = 14, len = 0.32, droop = 0.1) {
  hd.add(sph(0.166, 22, 16), c1, [0, 0.045, -0.05], Z, [1.04, 1, 1.02]);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, back = Math.cos(a) < 0.2 ? 1 : 0.45, sx = Math.sin(a), cz = Math.cos(a);
    hd.add(taper([[sx * 0.11, 0.1, cz * 0.1 - 0.03], [sx * (0.2 + len * 0.3) * back + sx * 0.05, 0.14 - droop, cz * 0.18 * back - 0.08], [sx * (0.2 + len * 0.35) * back + sx * 0.06, 0.02 - droop * 2 - len * (back > 0.9 ? 0.75 : 0.4), cz * 0.24 * back - 0.14]], 0.045, 0.006, 10, 6), i % 2 ? c2 : c1);
  }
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
  for (let i = 0; i < 5; i++) pb.add(box(0.044, 0.012, 0.012), 0xe8dcc0, [0, 0, -0.17 + i * 0.05], [0, 0, i % 2 ? 0.6 : -0.6]);
  if (glow) pb.add(taper([[0, 0, 0.1], [0, 0.02, 0.08 + len * 0.5], [0, 0.07, 0.08 + len]], 0.04, 0.012, 14, 4), glow, Z, Z, [0.6, 1.3, 1], "glow");
}
function aura(root: THREE.Object3D, col: number, s: number, y = 1.2) { const a = glowSprite(col, s, 0); a.position.set(0, y, 0); root.add(a); return a.material as THREE.SpriteMaterial; }
/** Selendang/pita kain melayang yang bisa dianimasikan (rantai segmen). */
function sash(parent: THREE.Object3D, x: number, y: number, z: number, col: number, edge: number, n = 6, segLen = 0.18, w = 0.09) {
  const segs: THREE.Group[] = []; let p: THREE.Object3D = parent;
  for (let i = 0; i < n; i++) {
    const g = grp(p, i === 0 ? x : 0, i === 0 ? y : -segLen, i === 0 ? z : 0);
    new PB().add(cloth(w * (1 - i * 0.05), w * (1 - (i + 1) * 0.05), segLen + 0.01, 0.01, 0, 3, 2), col).add(box(0.006, segLen, 0.006), edge, [w * 0.5 * (1 - i * 0.05), -segLen / 2, 0]).build(g);
    segs.push(g); p = g;
  }
  return segs;
}
function waveSash(segs: THREE.Group[], t: number, amp: number, ph = 0, back = 0.25) {
  segs.forEach((g, i) => { g.rotation.x = back * (i === 0 ? 1 : 0.35) + Math.sin(t * 2.4 - i * 0.7 + ph) * amp; g.rotation.z = Math.sin(t * 1.7 - i * 0.6 + ph) * amp * 0.6; });
}
/** REVISI: pose serangan halus untuk rig humanoid — kurva ancang-ancang (ease-in) → hentakan cepat → follow-through
 *  → kembali, plus putaran pinggang, condong badan dan tolehan kepala. Tidak lagi melompat antar 2 pose (kaku). */
function genericAttack(r: Rig, e: Enemy, ct: number, dt: number, style: "slash" | "cast" | "thrust" | "smash", period = 0.9) {
  const b = busy(e);
  const sw = Math.sin(r.st.ph) * Math.min(1.2, r.st.m), idle = Math.sin(r.st.t * 1.7) * 0.05, idle2 = Math.sin(r.st.t * 1.1 + 1) * 0.04;
  let rx = -0.18 + sw * 0.6 + idle, rz = 0.16 + idle * 0.5, lx = -0.18 - sw * 0.6 + idle2, lz = -0.16 - idle2 * 0.5, tw = -sw * 0.12, lean = 0, k = 9;
  if (b) {
    const u = (ct % period) / period;
    const wind = u < 0.5 ? sm(u / 0.5) : u < 0.64 ? 1 - sm((u - 0.5) / 0.14) : 0;
    const hit = u < 0.5 ? 0 : u < 0.64 ? sm((u - 0.5) / 0.14) : 1 - sm((u - 0.64) / 0.36);
    k = 16;
    if (style === "slash") { rx = -0.5 - 2.2 * wind + 0.4 * hit; rz = 0.25 + 0.55 * wind - 0.8 * hit; lx = -0.5 - 0.4 * wind; lz = -0.25 - 0.2 * hit; tw = 0.6 * wind - 0.6 * hit; lean = 0.18 * hit - 0.06 * wind; }
    else if (style === "cast") { const pulse = Math.sin(ct * 5) * 0.12; rx = -1.3 - 0.9 * wind + pulse; lx = -1.3 - 0.9 * wind - pulse; rz = 0.35 + 0.45 * hit; lz = -0.35 - 0.45 * hit; tw = Math.sin(ct * 2) * 0.1; lean = -0.12 * wind + 0.1 * hit; }
    else if (style === "thrust") { rx = -0.9 + 0.5 * wind - 0.9 * hit; rz = 0.1 - 0.15 * hit; lx = -1.0 - 0.3 * hit; lz = -0.3; tw = 0.45 * wind - 0.4 * hit; lean = 0.22 * hit; }
    else { rx = -0.3 - 2.7 * wind + 1.1 * hit; lx = -0.3 - 2.7 * wind + 1.1 * hit; rz = 0.2 + 0.1 * wind; lz = -0.2 - 0.1 * wind; tw = 0.1 * wind; lean = -0.22 * wind + 0.4 * hit; }
  }
  arms(r, dt, rx, rz, lx, lz, k);
  r.st.tw = ease(r.st.tw, tw, b ? 14 : 6, dt); r.torso.rotation.y = r.st.tw;
  r.st.lean = ease(r.st.lean, lean, b ? 12 : 5, dt);
  r.head.rotation.y = ease(r.head.rotation.y, -r.st.tw * 0.6 + Math.sin(r.st.t * 0.4) * 0.1, 6, dt);
}

/** REVISI: waktu dampak lokal relatif terhadap daftar waktu pukulan (detik sejak jurus dimulai). */
function nearestHit(ct: number, hits: readonly number[], pre: number, post: number) {
  let best = -1, loc = 0;
  for (let i = 0; i < hits.length; i++) { const l = ct - hits[i]!; if (l >= -pre && l <= post) { best = i; loc = l; if (l < 0) break; } }
  return { i: best, l: loc };
}
/** Kurva hantaman berat: w = ancang-ancang (0→1), s = hentakan & tahan (0→1→0). */
function heavy(l: number, pre = 0.5, hold = 0.45) {
  // ayunan turun dimulai 0.12 dtk SEBELUM dampak, sehingga gada tepat menghantam tanah saat damage terjadi
  const w = l < -0.12 ? sm((l + pre + 0.12) / pre) : l < 0 ? 1 - sm((l + 0.12) / 0.12) : 0;
  const s2 = l < -0.12 ? 0 : l < 0 ? sm((l + 0.12) / 0.12) : l < 0.14 ? 1 : 1 - sm((l - 0.14) / hold);
  return { w, s: s2 };
}

// ══════════════════════════════ WORLD BOSS: MAHAPATIH GAJAH MADA ══════════════════════════════
/** REVISI HD — Mahapatih Majapahit ber-elemen TANAH: tubuh kekar, kumis tebal, gelung rambut bermahkota jamang emas,
 *  praba (lingkaran keagungan) di punggung, zirah bahu dari BATU retak bercahaya amber, kalung susun & sabuk kepala kala,
 *  kain dodot batik bersampur melambai, gada batu-emas, dan bongkah batu yang mengorbit. */
export function gajahMadaHD(): BossRig {
  const SKIN = 0xa8724a, HAIR = 0x120c08, GOLD = 0xe2b33c, GOLD2 = 0xffd870, RED = 0x9a1f1f, RED2 = 0x6a1414, BATIK = 0x4a2e18, SUN = 0xffa030;
  const ROCK = 0x6e5a44, ROCK2 = 0x8a7458, AMBER = 0xffb040;
  const r = human({ skin: SKIN, top: SKIN, arm: SKIN, hand: SKIN, leg: SKIN, boot: 0x3a2414, w: 1.34 }, 0.2);
  // dada: zirah emas berukir + sabuk perut merah + kalung susun tiga + upawita (selempang emas)
  const tp = new PB().add(lathe([[0.168, 0.1], [0.193, 0.24], [0.203, 0.36], [0.17, 0.46]], 30, -1.3, 2.6), GOLD, [0, 0, 0.002], Z, [1.05, 1, 0.86])
    .add(lathe([[0.17, -0.03], [0.178, 0.12]], 30), RED, Z, Z, [1.06, 1, 0.86]).add(lathe([[0.18, 0.115], [0.182, 0.135]], 30), GOLD2, Z, Z, [1.06, 1, 0.86]);
  for (let k = 0; k < 3; k++) tp.add(tor(0.13 + k * 0.03, 0.016, PI, 24), k % 2 ? GOLD2 : GOLD, [0, 0.5 - k * 0.035, 0.05], [PI * 0.55, 0, 0]);
  for (let i = 0; i < 9; i++) { const a = PI * 0.15 + (i / 8) * PI * 0.7; tp.add(cone(0.014, 0.05, 4), GOLD2, [Math.cos(a) * 0.19, 0.41 - Math.sin(a) * 0.06, 0.08 + Math.sin(a) * 0.06], [PI, 0, 0]); }
  tp.add(sph(0.06, 14, 10), SUN, [0, 0.3, 0.17], Z, [1, 1, 0.4], "glow");
  for (let i = 0; i < 12; i++) tp.add(plate([[-0.01, 0], [0.01, 0], [0, 0.07]], 0.008, 0.002), GOLD2, [0, 0.3, 0.17], [0, 0, (i / 12) * TAU]);
  tp.add(box(0.05, 0.7, 0.02), GOLD, [0.03, 0.22, 0.175], [0, 0, 0.62]);
  // zirah bahu BATU (elemen tanah) — lempeng batu bertumpuk dengan retakan amber menyala
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) tp.add(new THREE.DodecahedronGeometry(0.1 - k * 0.012, 0), k % 2 ? ROCK2 : ROCK, [s * (0.24 + k * 0.035), 0.47 - k * 0.06, 0], [k, s * k, 0.4 * s], [1.3, 0.55, 1.1]);
    for (let k = 0; k < 3; k++) tp.add(box(0.1, 0.008, 0.008), AMBER, [s * (0.26 + k * 0.02), 0.5 - k * 0.06, 0.06], [0, 0, s * (0.3 + k * 0.5)], 1, "glow");
    tp.add(sph(0.03, 10, 8), GOLD2, [s * 0.25, 0.53, 0.06]);
  }
  // praba: lingkaran keagungan emas di punggung + jubah merah dua lapis
  tp.add(tor(0.36, 0.022, TAU, 40), GOLD, [0, 0.62, -0.26]).add(tor(0.3, 0.012, TAU, 40), GOLD2, [0, 0.62, -0.25]);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; tp.add(cone(0.025, 0.11, 4), i % 2 ? GOLD2 : GOLD, [Math.cos(a) * 0.41, 0.62 + Math.sin(a) * 0.41, -0.26], [0, 0, a - PI / 2]); }
  tp.add(cloth(0.46, 0.74, 1.3, -0.07, -0.14), RED2, [0, 0.47, -0.17], [0.07, PI, 0]).add(cloth(0.42, 0.68, 1.24, -0.06, -0.12), RED, [0, 0.46, -0.18], [0.07, PI, 0]);
  tp.build(r.torso);
  for (const arm of [r.armL, r.armR]) new PB().add(tor(0.078, 0.02, TAU, 18), GOLD, [0, -0.12, 0], [PI / 2, 0, 0]).add(plate([[-0.05, 0], [0.05, 0], [0, 0.09]], 0.012, 0.003), GOLD2, [0, -0.08, 0.075]).add(tor(0.062, 0.018, TAU, 18), GOLD2, [0, -0.5, 0.01], [PI / 2, 0, 0]).add(tor(0.058, 0.01, TAU, 18), GOLD, [0, -0.54, 0.01], [PI / 2, 0, 0]).build(arm);
  // pinggang: sabuk kepala kala + kain dodot batik + sampur (selendang) di depan & samping
  jarik(r.hips, BATIK, 0x8a5a2a, GOLD, 0.68);
  new PB().add(lathe([[0.175, 0.0], [0.18, 0.06]], 30), GOLD, Z, Z, [1.06, 1, 0.9]).add(sph(0.05, 14, 10), GOLD2, [0, 0.03, 0.17], Z, [1.2, 1, 0.5]).add(sph(0.018, 8, 6), 0xe03a2a, [0, 0.035, 0.195], Z, 1, "glow")
    .add(lathe([[0.2, -0.05], [0.25, -0.25], [0.27, -0.32]], 30, PI * 0.6, PI * 0.8), RED, Z, Z, [1, 1, 0.9]).build(r.hips);
  const sampur = [sash(r.hips, 0.13, -0.02, 0.15, 0xc8a038, RED, 5, 0.13, 0.06), sash(r.hips, -0.13, -0.02, 0.15, 0xc8a038, RED, 5, 0.13, 0.06)];
  // kepala: wajah tegas berkumis tebal, gelung rambut + jamang/mahkota emas, sumping & anting
  head(r, SKIN, HAIR, 0x2a1408, { sharp: 1 });
  const hb = new PB();
  hb.add(sph(0.075, 16, 12), HAIR, [0, 0.2, -0.06], Z, [1.1, 0.9, 1]).add(tor(0.07, 0.014, TAU, 20), GOLD, [0, 0.2, -0.06], [PI / 2, 0, 0]);
  for (const s of [-1, 1]) { hb.add(taper([[0, -0.04, 0.155], [s * 0.05, -0.055, 0.155], [s * 0.09, -0.08, 0.13]], 0.016, 0.004, 8, 6), HAIR); hb.add(sph(0.026, 10, 8), GOLD2, [s * 0.165, -0.08, 0.0]); hb.add(cyl(0.012, 0.004, 0.06, 6), GOLD, [s * 0.165, -0.12, 0.0]); }
  hb.add(box(0.03, 0.03, 0.02), HAIR, [0, -0.115, 0.13]);
  hb.add(lathe([[0.172, 0], [0.177, 0.06], [0.163, 0.1]], 30), GOLD, [0, 0.07, -0.01]);
  for (let i = 0; i < 9; i++) { const a = -PI * 0.5 + (i / 8) * PI; hb.add(plate([[-0.03, 0], [0.03, 0], [0, i === 4 ? 0.2 : 0.11]], 0.01, 0.003), i % 2 ? GOLD : GOLD2, [Math.sin(a) * 0.172, 0.16, Math.cos(a) * 0.172], [0, a, 0]); }
  for (const s of [-1, 1]) hb.add(plate([[0, 0], [0.09, 0.05], [0.11, -0.06], [0.02, -0.09]], 0.012, 0.004), GOLD, [s * 0.165, 0.06, -0.02], [0, s * PI / 2, 0]);
  hb.add(sph(0.026, 10, 8), 0xe03a2a, [0, 0.13, 0.175], Z, 1, "glow").build(r.head);
  // GADA batu-emas berhias api surya
  const mace = grp(r.handR); mace.scale.setScalar(1.3);
  { const pb = new PB().add(cyl(0.03, 0.03, 1.1, 10), 0x3a2414, [0, 0, 0.45], [PI / 2, 0, 0]).add(cyl(0.042, 0.042, 0.06, 12), GOLD, [0, 0, 0.0], [PI / 2, 0, 0]).add(cyl(0.04, 0.04, 0.05, 12), GOLD, [0, 0, 0.7], [PI / 2, 0, 0])
      .add(lathe([[0, 0], [0.11, 0.05], [0.15, 0.2], [0.13, 0.34], [0, 0.42]], 20), GOLD, [0, 0, 0.95], [PI / 2, 0, 0]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; pb.add(new THREE.DodecahedronGeometry(0.05, 0), ROCK2, [Math.cos(a) * 0.14, Math.sin(a) * 0.14, 1.12], [a, a, 0]); pb.add(cone(0.028, 0.12, 5), GOLD2, [Math.cos(a + 0.4) * 0.15, Math.sin(a + 0.4) * 0.15, 1.2], [0, PI / 2, a + 0.4]); }
    pb.add(sph(0.09, 14, 10), SUN, [0, 0, 1.15], Z, 1, "glow").build(mace); }
  const flame = glowSprite(SUN, 1.1, 0); flame.position.set(0, 0, 1.15); mace.add(flame);
  new PB().add(plate([[-0.05, 0], [0.12, 0.02], [0.12, -0.03], [-0.05, -0.02]], 0.03, 0.006), 0x6a4020, [0.16, 0.0, 0.08], [0, 0.3, -0.9]).build(r.hips);
  const kerisL = grp(r.handL); { const pb = new PB(); keris(pb, 0.52, 0xcfd4dc, 0xffcf60); pb.build(kerisL); }
  const am = aura(r.root, 0xd89a40, 3.6, 1.4);
  // elemen TANAH — bongkah batu & debu emas mengorbit + lingkaran retakan amber di kaki saat berjurus
  const rocks = grp(r.root, 0, 1.1, 0);
  { const pb = new PB();
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; pb.add(new THREE.DodecahedronGeometry(0.09 + (i % 3) * 0.04, 0), i % 2 ? ROCK : ROCK2, [Math.cos(a) * 1.05, Math.sin(i * 1.7) * 0.35, Math.sin(a) * 1.05], [i, i * 2, 0], [1.2, 0.8, 1]); pb.add(box(0.12, 0.01, 0.01), AMBER, [Math.cos(a) * 1.05, Math.sin(i * 1.7) * 0.35 + 0.02, Math.sin(a) * 1.05], [0, a, 0.5], 1, "glow"); }
    for (let i = 0; i < 9; i++) { const a = (i / 9 + 0.05) * TAU; pb.add(sph(0.035, 6, 4), 0xffc860, [Math.cos(a) * 1.25, Math.sin(i * 2.3) * 0.4, Math.sin(a) * 1.25], Z, 1, "glow"); }
    pb.build(rocks); }
  const crack = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.4, 40), new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  crack.rotation.x = -PI / 2; crack.position.y = 0.03; r.root.add(crack);
  let rk = 0;
  outline(r.root, 150);
  const cast = caster(), move = mover();
  return {
    root: r.root, scale: GAJAH.modelScale,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack;
      r.root.position.y = e.y;
      // REVISI: gada GAHAR — ancang-ancang dua tangan di atas kepala (gada di balik punggung), badan melenting ke belakang,
      //  lalu dihantam ke tanah dengan seluruh berat badan: pinggul turun, badan membungkuk, follow-through berat.
      //  Waktu hantaman mengikuti waktu dampak skill di engine (bukan siklus acak) sehingga tidak kaku/terlambat.
      const SLAM: Record<number, readonly number[]> = { 3: [0.95], 4: [0.4], 5: [0.5], 6: [2.5], 9: [0.7], 10: [0.8], 11: [0.6], 12: [1.3], 14: [3.2], 15: [0.55, 1.3, 2.05], 16: [0.9], 17: [2.9], 8: [0.8, 7.1] };
      const SWING6 = [0.52, 0.97, 1.42, 1.87];
      const hits = b ? SLAM[a] : undefined, hn = hits ? nearestHit(ct, hits, 0.65, 0.6) : { i: -1, l: 0 };
      const hv = hn.i >= 0 ? heavy(hn.l) : { w: 0, s: 0 };
      const channel = b && hits && hn.i < 0 && ct < hits[0]! - 0.6;          // sebelum hantaman (jurus panjang): gada diangkat menyalurkan tenaga bumi
      const sw6 = b && a === 6 && ct < 2.0 ? nearestHit(ct, SWING6, 0.22, 0.2) : { i: -1, l: 0 };
      const spin = b && a === 0 ? sm((ct - 0.6) / 0.3) : 0;
      const stance = b ? (hv.s > 0 ? 1.3 : a === 1 || a === 8 ? 1 : 0.6) : 0;
      walk(r, m, e.anim * 6, dt, stance);
      const idle = Math.sin(r.st.t * 1.6) * 0.05, swg = Math.sin(r.st.ph) * Math.min(1, r.st.m);
      let rx = -0.55 + swg * 0.25 + idle, rz = 0.28, lx = -0.25 - swg * 0.4, lz = -0.22, tw = -swg * 0.1, lean = 0, k = 9;
      if (b) {
        k = hv.s > 0 || hv.w > 0 ? 34 : 18;
        if (a === 7 || a === 13) { rx = -0.4; rz = 0.2; lx = -1.6; lz = -0.05; lean = 0.15; }
        else if (a === 0) { rx = -1.3 - 0.3 * (1 - spin); rz = 1.1; lx = -1.1; lz = -0.6; tw = 0.9 * (1 - spin); lean = 0.15; }
        else if (a === 1) { rx = -0.9; rz = 0.15; lx = -1.3; lz = -0.25; lean = 0.42; }
        else if (a === 2) { const u = sm(ct / 0.4); rx = -0.5 - 1.4 * u; rz = 0.15; lx = -0.4 - 0.6 * u; lz = -0.5; lean = -0.15 * u; }
        else if (sw6.i >= 0) { const dir = sw6.i % 2 ? -1 : 1, l = sw6.l, w = l < 0 ? sm(1 + l / 0.22) : 0, f = l >= 0 ? 1 - sm(l / 0.2) : 0; rx = -1.3 - 0.6 * w + 0.5 * f; rz = 0.2 + dir * (1.0 * w - 1.2 * f); lx = -0.9; lz = -0.3; tw = dir * (0.7 * w - 0.8 * f); lean = 0.2 * f; }
        else if (channel) { const pulse = Math.sin(ct * 6) * 0.08; rx = -2.0 + pulse; rz = 0.2; lx = -1.4 - pulse; lz = -0.55; lean = -0.12; }
        else if (hits) {
          // hantaman berat: gada ke belakang kepala (rx ≈ -3) → menghantam ke depan bawah (rx ≈ +0.25)
          const S = hv.s, Wd = hv.w;
          rx = -0.55 - 2.55 * Wd + (0.8 + 0.25) * S * (1 - Wd); lx = rx + 0.05; rz = 0.12 + 0.1 * Wd; lz = -0.12 - 0.1 * Wd;
          tw = 0.25 * Wd - 0.15 * S; lean = -0.32 * Wd + 0.62 * S;
        } else { rx = -1.0; lx = -0.9; }
      }
      arms(r, dt, rx, rz, lx, lz, k);
      r.st.tw = ease(r.st.tw, tw, b ? 16 : 6, dt); r.torso.rotation.y = r.st.tw;
      r.st.lean = ease(r.st.lean, lean, b ? 16 : 5, dt);
      r.head.rotation.y = ease(r.head.rotation.y, -r.st.tw * 0.5 + Math.sin(r.st.t * 0.4) * 0.12, 6, dt);
      r.head.rotation.x = ease(r.head.rotation.x, -r.st.lean * 0.45, 8, dt);
      r.hips.position.y -= hv.s * 0.12;                                         // pinggul ambles saat menghantam
      r.lift.rotation.y = -spin * TAU;                                          // sapuan gada: berputar penuh (tanpa putar-balik)
      kerisL.visible = b && (a === 7 || a === 13 || e.phase === 3) && !(hits && hv.w > 0.1);
      flame.scale.setScalar(1 + Math.sin(t * 9) * 0.12 + (b ? 0.5 : 0) + hv.s * 1.6 + hv.w * 0.5);
      am.opacity = b ? (a === 8 ? 0.55 : 0.28) + Math.sin(t * 6) * 0.06 + hv.s * 0.3 : 0.1;
      rk = ease(rk, b || e.phase >= 2 ? 1 : 0, 4, dt);
      rocks.visible = rk > 0.02; rocks.scale.setScalar((0.4 + rk * 0.6) * (1 + hv.s * 0.35)); rocks.rotation.y += dt * (0.8 + (b ? 1.6 : 0) + hv.w * 3);
      rocks.position.y = 1.1 + Math.sin(t * 1.3) * 0.12 - hv.s * 0.5 + hv.w * 0.4;
      (crack.material as THREE.MeshBasicMaterial).opacity = b ? 0.3 + Math.sin(t * 10) * 0.1 + hv.s * 0.6 : rk * 0.08;
      crack.scale.setScalar(1 + hv.s * 1.6 + (channel ? Math.sin(ct * 3) * 0.15 : 0));
      sampur.forEach((s, i) => waveSash(s, t + i, 0.18 + m * 0.25 + hv.s * 0.4, i * 1.3, 0.1 + m * 0.4 + hv.w * 0.3));
    },
  };
}

// ══════════════════════════════ WORLD BOSS: ODA NOBUNAGA ══════════════════════════════
/** REVISI HD v2 — Raja Iblis Keenam: KATANA di tangan kanan, PISTOL TANEGASHIMA pendek di tangan kiri.
 *  Zirah dada nanban hitam mengilap berlis emas, kerah tinggi menjulang, jinbaori hitam berlapis merah beludru dengan
 *  ujung bermotif lidah api & mon Oda emas besar di punggung, kote (pelindung lengan) berpelat, suneate (pelindung tulang
 *  kering), sabuk obi merah bersimpul, kabuto bersabit emas + tanduk iblis, kumis tipis khas, kuncir rambut.
 *  Animasi baru (tidak kaku): kuda-kuda katana yang hidup, tebasan beruntun kiri-kanan dengan putaran pinggang,
 *  bidikan pistol satu tangan + hentakan mundur (recoil), iaido, tusukan pedang ke tanah, jubah & api iblis bergerak. */
export function odaNobunagaHD(): BossRig {
  const SKIN = 0xe0b896, HAIR = 0x0e0a08, BLACK = 0x18161a, LACQ = 0x2a2026, RED = 0xa01818, RED2 = 0x6a0e0e, GOLD = 0xe0aa40, GOLD2 = 0xffd870, FIRE = 0xff3a2a, VIO = 0xb04aff, IRON = 0x3a3a40;
  const r = human({ skin: SKIN, top: BLACK, arm: BLACK, hand: 0x1a1a1a, leg: BLACK, boot: 0x141414, w: 1.24 }, 0.19);
  const tp = new PB();
  // dada nanban (cuirass Eropa) — kubah hitam mengilap, punggung tengah, lis & paku emas, mon Oda di dada
  tp.add(lathe([[0.168, 0.04], [0.19, 0.16], [0.2, 0.3], [0.19, 0.4], [0.16, 0.47]], 30), LACQ, Z, Z, [1.08, 1, 0.9]);
  tp.add(box(0.016, 0.42, 0.02), GOLD, [0, 0.25, 0.185]);
  for (let k = 0; k < 4; k++) tp.add(lathe([[0.195, 0.08 + k * 0.1], [0.197, 0.09 + k * 0.1]], 30, -1.2, 2.4), GOLD, Z, Z, [1.08, 1, 0.9]);
  for (let i = 0; i < 6; i++) tp.add(sph(0.012, 8, 6), GOLD2, [(i % 2 ? 1 : -1) * 0.1, 0.12 + Math.floor(i / 2) * 0.12, 0.165]);
  tp.add(sph(0.05, 14, 10), FIRE, [0, 0.3, 0.19], Z, [1, 1, 0.3], "glow");
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; tp.add(sph(0.032, 10, 8), GOLD, [Math.sin(a) * 0.045, 0.3 + Math.cos(a) * 0.045, 0.19], Z, [1, 1, 0.3]); }
  // obi merah bersimpul + tali zirah
  tp.add(lathe([[0.172, -0.02], [0.176, 0.06]], 30), RED, Z, Z, [1.08, 1, 0.9]).add(sph(0.04, 10, 8), RED, [0.08, 0.02, 0.17], Z, [1.3, 0.8, 0.6]);
  for (const sd of [-1, 1]) tp.add(cloth(0.035, 0.03, 0.22, 0, 0, 2, 3), RED2, [0.08 + sd * 0.03, -0.02, 0.18], [0.1, 0, sd * 0.2]);
  // sode (pelat bahu) berlapis 5 bertali merah + lis emas
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
    tp.add(plate([[-0.11, 0], [0.11, 0], [0.12, -0.055], [-0.12, -0.055]], 0.018, 0.004), k % 2 ? RED : BLACK, [s * (0.26 + k * 0.012), 0.5 - k * 0.055, 0], [0, s * PI / 2, s * 0.32]);
    if (k === 4) tp.add(box(0.005, 0.008, 0.24), GOLD, [s * (0.27 + k * 0.012), 0.5 - k * 0.055 - 0.05, 0], [0, 0, s * 0.32]);
  }
  // kerah tinggi menjulang (gaya raja iblis)
  for (let i = 0; i < 9; i++) { const a = PI * 0.25 + (i / 8) * PI * 1.5; tp.add(plate([[-0.04, 0], [0.04, 0], [0.05, 0.2], [-0.03, 0.24]], 0.012, 0.003), i % 2 ? BLACK : LACQ, [Math.sin(a) * 0.12, 0.5, Math.cos(a) * 0.12 - 0.02], [-0.35 * Math.cos(a), a, 0]); }
  tp.add(lathe([[0.13, 0.5], [0.135, 0.52]], 24, PI * 0.25, PI * 1.5), GOLD, [0, 0, -0.02]);
  tp.build(r.torso);
  // jinbaori: luar hitam + dalam merah + ujung bermotif lidah api + mon Oda emas besar di punggung
  const cape = grp(r.torso, 0, 0.48, -0.19);
  { const pb = new PB().add(cloth(0.52, 1.0, 1.58, -0.08, -0.2, 12, 10), BLACK, Z, [0.06, PI, 0]).add(cloth(0.5, 0.96, 1.54, -0.075, -0.18, 12, 10), RED, [0, -0.01, 0.012], [0.06, PI, 0]);
    pb.add(cloth(0.53, 1.01, 0.05, -0.08, -0.2, 12, 1), GOLD, [0, -1.55, -0.02], [0.06, PI, 0]);
    for (let i = 0; i < 11; i++) { const u = (i - 5) / 5, x = u * 0.46; pb.add(plate([[-0.045, 0], [0.045, 0], [0.01 * Math.sign(u || 1), 0.12 + (i % 3) * 0.05]], 0.006, 0.002), i % 2 ? 0xff7a2a : FIRE, [x, -1.5, -0.13 - Math.abs(u) * 0.05], [0.06, PI, 0]); }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; pb.add(sph(0.075, 12, 8), GOLD, [Math.sin(a) * 0.1, -0.42 + Math.cos(a) * 0.1, -0.12], Z, [1, 1, 0.3]); }
    pb.add(sph(0.05, 10, 8), GOLD2, [0, -0.42, -0.125], Z, [1, 1, 0.3]).add(tor(0.17, 0.01, TAU, 30), GOLD, [0, -0.42, -0.125]).build(cape); }
  // kusazuri (rok pelat) + hakama + saya (sarung) di pinggang kiri
  { const pb = new PB().add(lathe([[0.15, 0.04], [0.2, -0.2], [0.27, -0.72]], 30), BLACK, Z, Z, [1, 1, 0.9]);
    for (let i = 0; i < 8; i++) { const a = -PI * 0.8 + (i / 7) * PI * 1.6; for (let k = 0; k < 4; k++) pb.add(box(0.12, 0.08, 0.02), k % 2 ? RED : LACQ, [Math.sin(a) * (0.2 + k * 0.02), -0.05 - k * 0.085, Math.cos(a) * (0.17 + k * 0.02)], [0.12, a, 0]); }
    pb.add(cyl(0.03, 0.026, 1.1, 10), 0x141014, [0.2, -0.15, 0.05], [1.2, 0, -0.25]).add(tor(0.032, 0.008, TAU, 12), GOLD, [0.2, -0.04, -0.15], [1.2 + PI / 2, 0, -0.25]);
    for (let i = 0; i < 6; i++) pb.add(box(0.38, 0.008, 0.006), GOLD, [0, -0.08 - i * 0.1, 0.205 + i * 0.012], [0.12, 0, 0]);
    pb.build(r.hips); }
  // kote (pelindung lengan berpelat) & suneate (pelindung tulang kering)
  for (const arm of [r.armL, r.armR]) {
    const pb = new PB().add(lathe([[0.066, -0.2], [0.072, -0.5]], 16), LACQ, Z).add(tor(0.07, 0.012, TAU, 16), GOLD, [0, -0.5, 0], [PI / 2, 0, 0]).add(tor(0.068, 0.01, TAU, 16), GOLD, [0, -0.3, 0], [PI / 2, 0, 0]);
    for (let k = 0; k < 4; k++) pb.add(box(0.06, 0.05, 0.012), IRON, [0, -0.25 - k * 0.065, 0.068]);
    pb.add(sph(0.075, 12, 8), LACQ, [0, -0.02, 0], Z, [1.1, 0.8, 1.1]).build(arm);
  }
  for (const leg of [r.legL, r.legR]) { const pb = new PB(); for (let k = 0; k < 5; k++) pb.add(box(0.03, 0.26, 0.012), k % 2 ? IRON : LACQ, [(k - 2) * 0.032, -0.62, 0.075], [0, (k - 2) * 0.25, 0]); pb.add(box(0.17, 0.012, 0.012), GOLD, [0, -0.5, 0.08]).add(box(0.17, 0.012, 0.012), GOLD, [0, -0.74, 0.08]).build(leg); }
  head(r, SKIN, HAIR, 0x7a0a0a, { sharp: 1 });
  // kumis tipis khas + jenggot dagu + kuncir rambut di belakang kabuto
  { const pb = new PB(); for (const s of [-1, 1]) pb.add(taper([[s * 0.01, -0.052, 0.152], [s * 0.05, -0.058, 0.15], [s * 0.1, -0.04, 0.12]], 0.008, 0.002, 8, 5), HAIR);
    pb.add(taper([[0, -0.115, 0.125], [0, -0.15, 0.13], [0, -0.18, 0.11]], 0.012, 0.003, 6, 5), HAIR);
    pb.add(taper([[0, 0.05, -0.16], [0, -0.06, -0.22], [0, -0.28, -0.24], [0, -0.46, -0.2]], 0.04, 0.008, 12, 8), HAIR).add(tor(0.03, 0.01, TAU, 12), RED, [0, 0.0, -0.19], [0.5, 0, 0]).build(r.head); }
  // kabuto hitam + maedate bulan sabit emas besar + tanduk iblis + fukigaeshi
  const hb = new PB().add(sph(0.18, 22, 14), BLACK, [0, 0.08, -0.01], Z, [1.05, 0.85, 1.05]).add(lathe([[0.27, -0.02], [0.2, 0.06]], 30), BLACK, [0, 0.0, -0.02]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; hb.add(box(0.008, 0.12, 0.008), GOLD, [Math.sin(a) * 0.18, 0.1, Math.cos(a) * 0.18 - 0.01], [0, a, 0]); }
  for (let k = 0; k < 3; k++) hb.add(lathe([[0.22 + k * 0.025, -0.04 - k * 0.05], [0.24 + k * 0.025, -0.09 - k * 0.05]], 30, -PI * 0.75, PI * 1.5), k % 2 ? RED : LACQ, [0, 0, -0.02]);
  hb.add(tor(0.3, 0.028, PI * 1.05, 40), GOLD2, [0, 0.42, 0.16], [0, 0, PI - PI * 0.025], [1, 1, 0.55]);
  hb.add(tor(0.29, 0.012, PI * 1.0, 40), GOLD, [0, 0.42, 0.175], [0, 0, PI], [1, 1, 0.5]);
  for (const s of [-1, 1]) hb.add(taper([[s * 0.1, 0.16, 0.02], [s * 0.18, 0.3, -0.02], [s * 0.16, 0.42, -0.1]], 0.03, 0.005, 10, 6), 0x2a1416);
  for (const s of [-1, 1]) hb.add(plate([[0, 0], [0.12, 0.03], [0.13, -0.08], [0.01, -0.07]], 0.014, 0.004), LACQ, [s * 0.2, 0.05, 0.08], [0, s * 1.1, 0]).add(box(0.12, 0.012, 0.012), GOLD, [s * 0.24, 0.07, 0.11], [0, s * 1.1, 0]);
  hb.add(sph(0.04, 12, 8), GOLD, [0, 0.15, 0.18], Z, [1, 1, 0.5]);
  for (const s of [-1, 1]) hb.add(box(0.035, 0.012, 0.01), FIRE, [s * 0.05, 0.0, 0.16], Z, 1, "glow");
  hb.build(r.head);
  // KATANA di tangan kanan (bilah +Z dari genggaman)
  const blade = grp(r.handR); { const pb = new PB(); katana(pb, 1.15, 0xe4e8ee, 0xff2040); pb.build(blade); }
  const bladeFire = glowSprite(0xff2a48, 0.9, 0); bladeFire.position.set(0, 0.04, 0.75); blade.add(bladeFire);
  // REVISI FASE 3: ODACHI RAJA IBLIS — bilah hitam-merah 2.1 m bergagang panjang, api neraka menjalar di sepanjang bilah
  const odachi = grp(r.handR); odachi.visible = false;
  { const pb = new PB(); katana(pb, 2.1, 0x2a2228, 0xff1838);
    pb.add(cyl(0.022, 0.022, 0.5, 8), 0x1a0e12, [0, 0, -0.3], [PI / 2, 0, 0]).add(cyl(0.075, 0.075, 0.02, 18), GOLD, [0, 0, 0.075], [PI / 2, 0, 0]);
    for (let i = 0; i < 9; i++) pb.add(box(0.05, 0.014, 0.014), RED, [0, 0, -0.5 + i * 0.05], [0, 0, i % 2 ? 0.6 : -0.6]);
    pb.add(taper([[0, 0.012, 0.15], [0, 0.03, 1.1], [0, 0.07, 2.15]], 0.006, 0.002, 12, 4), 0xff4a70, Z, Z, 1, "glow");
    pb.build(odachi); }
  const odaFire: THREE.Sprite[] = [];
  for (let i = 0; i < 4; i++) { const f = glowSprite(i % 2 ? VIO : 0xff1838, 0.9, 0); f.position.set(0, 0.05, 0.5 + i * 0.45); odachi.add(f); odaFire.push(f); }
  let odT = 0;
  // PISTOL TANEGASHIMA PENDEK di tangan kiri: laras mengikuti arah lengan (−Y tangan), gagang kayu ke telapak
  const gun = grp(r.handL); gun.rotation.x = PI / 2;
  { const pb = new PB()
      .add(cyl(0.024, 0.026, 0.46, 10), 0x2a2a2e, [0, 0.03, 0.25], [PI / 2, 0, 0])
      .add(box(0.05, 0.06, 0.34), 0x5a3a22, [0, 0.0, 0.14])
      .add(box(0.045, 0.16, 0.06), 0x4a2e1a, [0, -0.08, -0.03], [-0.35, 0, 0])
      .add(sph(0.03, 8, 6), GOLD, [0, -0.15, -0.06])
      .add(tor(0.028, 0.006, TAU, 12), GOLD, [0, 0.03, 0.12]).add(tor(0.028, 0.006, TAU, 12), GOLD, [0, 0.03, 0.3]).add(tor(0.03, 0.007, TAU, 12), GOLD, [0, 0.03, 0.47])
      .add(box(0.012, 0.05, 0.03), 0x8a6a30, [0.03, 0.06, 0.02], [0.4, 0, 0])
      .add(tor(0.02, 0.004, PI, 8), 0x8a6a30, [0, -0.04, 0.06], [0, PI / 2, 0]);
    pb.build(gun); }
  const muzzle = glowSprite(0xff5a6a, 0.9, 0); muzzle.position.set(0, 0.03, 0.52); gun.add(muzzle);
  const am = aura(r.root, 0xc02a4a, 4.0, 1.4);
  // api iblis ungu-merah melayang di kedua bahu
  const demon: THREE.Sprite[] = [];
  for (let i = 0; i < 4; i++) { const s = glowSprite(i % 2 ? VIO : FIRE, 0.45, 0); s.position.set((i < 2 ? 1 : -1) * 0.32, 0.55 + (i % 2) * 0.12, -0.05); r.torso.add(s); demon.push(s); }
  outline(r.root, 150);
  const cast = caster(), move = mover();
  // waktu dampak (detik sejak jurus dimulai) — selaras dengan odaAI di engine.ts
  // REVISI ROMBAK: tabel waktu disesuaikan dengan jurus baru odaAI (Hiki-uchi, Kurenai Tsuki, Shukuchi, Odachi, Kaeshi-giri…)
  // REVISI ODA v2: waktu dampak selaras kit baru (Heshikiri→Shisouka, Kurogane Battou, Tsuki Kuro, Odachi…)
  const SLASH: Record<number, readonly number[]> = { 0: [0.34, 0.74, 1.09], 4: [0.4], 9: [0.32, 0.7, 1.08], 15: [0.45, 0.7], 13: [0.54, 1.24, 1.94], 6: [0.7], 7: [0.95, 2.0, 2.6], 10: [0.52, 1.27], 19: [0.08, 0.24, 0.4], 2: [1.4] };
  const SHOT: Record<number, readonly number[]> = { 0: [1.6], 2: [0.62, 0.92], 4: [0.92], 13: [2.5], 18: [0.38], 19: [0.62] };
  let recoil = 0, lastShot = -1, flash = 0;
  return {
    root: r.root, scale: ODA.modelScale,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack;
      r.root.position.y = e.y;
      const sl = b && SLASH[a] ? nearestHit(ct, SLASH[a]!, 0.32, 0.35) : { i: -1, l: 0 };
      const shots = b ? SHOT[a] : undefined;
      const aiming = !!shots && ct > shots[0]! - 0.45 && ct < shots[shots.length - 1]! + 0.3 && sl.i < 0;
      if (shots) { const si = nearestHit(ct, shots, 0, 0.05); if (si.i >= 0 && si.i !== lastShot) { lastShot = si.i; recoil = 1; flash = 1; } } else lastShot = -1;
      recoil = Math.max(0, recoil - dt * 6); flash = Math.max(0, flash - dt * 9);
      walk(r, m, e.anim * 8, dt, b ? (a === 7 && ct < 1.5 ? 1.3 : sl.i >= 0 || a === 8 || a === 6 ? 1 : 0.5) : 0.25);
      const idle = Math.sin(r.st.t * 1.8) * 0.05, swg = Math.sin(r.st.ph) * Math.min(1, r.st.m);
      // kuda-kuda: katana terangkat serong di depan (seigan), pistol rendah di pinggul kiri
      let rx = -0.95 + idle + swg * 0.15, rz = 0.12, lx = -0.25 - swg * 0.45, lz = -0.18, tw = -0.15 - swg * 0.1, lean = 0.05, k = 9;
      if (b) {
        k = sl.i >= 0 ? 34 : 20;
        if (sl.i >= 0) {
          const dir = sl.i % 2 ? -1 : 1, l = sl.l, w = l < -0.08 ? sm((l + 0.4) / 0.32) : l < 0 ? 1 - sm((l + 0.08) / 0.08) : 0, f = l < -0.08 ? 0 : l < 0 ? sm((l + 0.08) / 0.08) : l < 0.1 ? 1 : 1 - sm((l - 0.1) / 0.25);
          if (dir > 0) { rx = -0.95 - 1.35 * w + 0.15 * f; rz = 0.12 + 0.85 * w - 1.25 * f; tw = 0.75 * w - 0.85 * f; }
          else { rx = -0.95 - 0.7 * w - 0.05 * f; rz = 0.12 - 1.05 * w + 1.15 * f; tw = -0.6 * w + 0.8 * f; }
          lx = -0.5 - 0.3 * w; lz = -0.25; lean = 0.1 + 0.25 * f;
          if (a === 7 && sl.i === 1 || a === 10) { rx = -1.3; rz = 1.2; tw = 0; }
        } else if (aiming) {
          // bidikan satu tangan: lengan kiri lurus ke depan, bahu kiri maju, katana ditarik ke belakang
          lx = -1.55 - recoil * 0.45; lz = -0.05; rx = -0.6; rz = 0.35; tw = 0.45; lean = -0.05 - recoil * 0.12;
        } else if (a === 1) { rx = -1.45; rz = 0.7; lx = -0.5; lz = -0.25; tw = -0.2; lean = 0.05; }
        else if (a === 7) { const c2 = sm(ct / 0.4); rx = -0.45 * c2 - 0.5; rz = -0.85 * c2; lx = -0.55; lz = 0.2; tw = -0.35 * c2; lean = 0.3 * c2; }
        else if (a === 5) { lx = -2.95; lz = -0.15; rx = -0.8; tw = 0.1; lean = -0.15; }
        else if (a === 12) { const u = (ct % 1.2) / 1.2; lx = -2.6 + 2.0 * sm(u * 2); lz = -0.3; rx = -0.8; tw = 0.3; }
        else if (a === 14 || a === 16) { rx = -2.95 + Math.sin(ct * 5) * 0.06; rz = 0.15; lx = -0.6; lz = -0.4; lean = -0.15; }
        else if (a === 17) { const u = sm((ct - 0.7) / 0.4); rx = -2.8 + 2.6 * u; lx = -2.6 + 2.3 * u; rz = 0.1; lz = -0.1; lean = -0.1 + 0.6 * u; }
        else if (a === 8) { const u = sm((ct - 1.0) / 0.35); rx = -2.7 + 2.8 * u; lx = -2.5 + 2.6 * u; rz = 0.05; lz = -0.05; lean = -0.15 + 0.65 * u; }
        else if (a === 3 || a === 11) { rx = -1.15; rz = -0.75; lx = -1.15; lz = 0.75; tw = 0; lean = -0.08; } // menyilangkan tangan memerintah senapan hantu
        else if (a === 2 || a === 4) { lx = -1.2; rx = -0.7; tw = 0.3; }
      }
      arms(r, dt, rx, rz, lx, lz, k);
      r.st.tw = ease(r.st.tw, tw, b ? 18 : 6, dt); r.torso.rotation.y = r.st.tw;
      r.st.lean = ease(r.st.lean, lean, b ? 16 : 5, dt);
      r.head.rotation.y = ease(r.head.rotation.y, -r.st.tw * 0.7 + Math.sin(r.st.t * 0.5) * 0.08, 7, dt);
      r.head.rotation.x = ease(r.head.rotation.x, -r.st.lean * 0.3, 8, dt);
      // putaran badan penuh saat Badai Tanegashima / Pusaran Api
      r.lift.rotation.y = b && a === 10 ? -sm((ct - 0.5) / 0.3) * TAU : 0;
      (muzzle.material as THREE.SpriteMaterial).opacity = flash; muzzle.scale.setScalar(0.5 + flash * 0.9);
      (bladeFire.material as THREE.SpriteMaterial).opacity = (b ? 0.55 : 0.2) + Math.sin(t * 13) * 0.08 + (sl.i >= 0 ? 0.3 : 0);
      bladeFire.scale.set(0.5, 1.4 + Math.sin(t * 17) * 0.15, 1);
      // Fase 3: katana → odachi (tumbuh dari genggaman dalam 0.6 dtk)
      odT = ease(odT, e.phase >= 3 ? 1 : 0, 4, dt);
      blade.visible = odT < 0.5; odachi.visible = odT >= 0.02;
      odachi.scale.set(1, 1, Math.max(0.05, odT));
      odaFire.forEach((f, i) => { f.material.opacity = (0.35 + (b ? 0.35 : 0) + (sl.i >= 0 ? 0.3 : 0) + Math.sin(t * 12 + i * 1.7) * 0.12) * odT; f.scale.set(0.55, 1.1 + Math.sin(t * 15 + i) * 0.25, 1); });
      am.opacity = b ? (a === 8 ? 0.6 : 0.3) + Math.sin(t * 7) * 0.07 : 0.12;
      cape.rotation.x = ease(cape.rotation.x, 0.06 + m * 0.35 + Math.sin(t * 1.6) * 0.04 + (b ? 0.12 : 0) + Math.abs(r.st.tw) * 0.15, 6, dt);
      cape.rotation.z = Math.sin(t * 1.1) * 0.03 - r.st.tw * 0.12;
      demon.forEach((s, i) => { s.material.opacity = (b ? 0.75 : 0.35) + Math.sin(t * 9 + i) * 0.15; s.position.y = 0.55 + (i % 2) * 0.12 + Math.sin(t * 3 + i) * 0.04; s.scale.setScalar(0.45 + Math.sin(t * 11 + i * 2) * 0.08 + (b ? 0.2 : 0)); });
    },
  };
}

// ══════════════════════════════ MINI / ELITE BOSS NUSANTARA ══════════════════════════════
/** NYI RORO KIDUL (REVISI HD) — Ratu Laut Selatan yang anggun & cantik: rambut hitam panjang sampai pinggang berponi,
 *  mahkota emas bertingkat berpermata, kemben hijau zamrud berlis emas, kalung susun, kain panjang hijau mengembang
 *  bergelombang seperti ombak, selendang hijau tembus cahaya yang melayang, mutiara & cincin air berputar. */
export function nyiRoroKidulHD(): BossRig {
  const SKIN = 0xf0c8a0, HAIR = 0x0c0a10, HAIR2 = 0x1c1a26, GREEN = 0x0e6a4a, GREEN2 = 0x22a878, GREEN3 = 0x0a4a34, GOLD = 0xe2b33c, GOLD2 = 0xffd870, SEA = 0x40e0c0, PEARL = 0xf4f0ff;
  const r = human({ skin: SKIN, top: SKIN, arm: SKIN, hand: SKIN, leg: GREEN, boot: GREEN, female: true, w: 0.92 });
  const tp = new PB()
    .add(lathe([[0.108, 0.16], [0.13, 0.28], [0.134, 0.34], [0.118, 0.39]], 26), GREEN, Z, Z, [1.02, 1, 0.8])  // kemben
    .add(lathe([[0.135, 0.385], [0.137, 0.4]], 26), GOLD, Z, Z, [1.02, 1, 0.8]).add(lathe([[0.112, 0.15], [0.114, 0.17]], 26), GOLD, Z, Z, [1.02, 1, 0.8])
    .add(lathe([[0.104, -0.02], [0.1, 0.08], [0.11, 0.16]], 26), GREEN3, Z, Z, [1, 1, 0.78]);
  for (let k = 0; k < 3; k++) tp.add(tor(0.07 + k * 0.022, 0.008, PI, 24), k % 2 ? GOLD2 : GOLD, [0, 0.49 - k * 0.025, 0.035], [PI * 0.58, 0, 0]);
  for (const s2 of [-1, 1]) tp.add(sph(0.066, 16, 12), GREEN, [s2 * 0.055, 0.31, 0.062], Z, [1, 1, 1]).add(tor(0.05, 0.006, PI, 14), GOLD, [s2 * 0.055, 0.345, 0.075], [0.2, 0, 0]);
  tp.add(sph(0.022, 10, 8), SEA, [0, 0.42, 0.1], Z, 1, "glow");
  for (let i = 0; i < 7; i++) { const a = -0.9 + (i / 6) * 1.8; tp.add(sph(0.01, 6, 5), PEARL, [Math.sin(a) * 0.12, 0.395, Math.cos(a) * 0.1]); }
  tp.build(r.torso);
  for (const arm of [r.armL, r.armR]) new PB().add(tor(0.05, 0.012, TAU, 16), GOLD, [0, -0.12, 0], [PI / 2, 0, 0]).add(tor(0.036, 0.01, TAU, 16), GOLD2, [0, -0.52, 0], [PI / 2, 0, 0]).add(tor(0.036, 0.008, TAU, 16), GOLD, [0, -0.49, 0], [PI / 2, 0, 0]).build(arm);
  // kain panjang mengembang seperti ekor ombak + pita emas + motif ombak
  { const pb = new PB().add(lathe([[0.12, 0.06], [0.15, -0.2], [0.21, -0.6], [0.3, -0.86], [0.42, -0.94]], 36), GREEN, Z, Z, [1, 1, 0.92])
      .add(lathe([[0.405, -0.915], [0.43, -0.95]], 36), GOLD, Z, Z, [1, 1, 0.92]).add(lathe([[0.125, 0.04], [0.128, 0.09]], 30), GOLD, Z, Z, [1, 1, 0.92]);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; pb.add(tor(0.035, 0.008, PI, 10), GREEN2, [Math.sin(a) * 0.36, -0.86, Math.cos(a) * 0.33], [0, a, 0]); pb.add(sph(0.012, 6, 5), PEARL, [Math.sin(a) * 0.42, -0.93, Math.cos(a) * 0.39]); }
    pb.add(cloth(0.1, 0.16, 0.85, 0.01, 0), GREEN2, [0, 0.0, 0.16], [0.08, 0, 0]).build(r.hips); }
  // kepala cantik + rambut panjang hitam + mahkota bertingkat
  head(r, SKIN, HAIR, 0x1a8a5a, { female: true, noCap: true, lip: 0xc8505a });
  const hd = new PB(); longHair(hd, HAIR, HAIR2, { len: 0.85, back: 11, bangs: 7, part: true });
  hd.add(lathe([[0.168, 0], [0.172, 0.05], [0.16, 0.08]], 30), GOLD, [0, 0.09, -0.01]);
  for (let i = 0; i < 9; i++) { const a = -PI * 0.5 + (i / 8) * PI, hgt = i === 4 ? 0.22 : 0.08 + (1 - Math.abs(i - 4) / 4) * 0.08; hd.add(plate([[-0.025, 0], [0.025, 0], [0, hgt]], 0.008, 0.002), i % 2 ? GOLD : GOLD2, [Math.sin(a) * 0.168, 0.16, Math.cos(a) * 0.168], [0, a, 0]); }
  hd.add(sph(0.024, 10, 8), SEA, [0, 0.14, 0.172], Z, 1, "glow").add(sph(0.016, 8, 6), SEA, [0.07, 0.13, 0.155], Z, 1, "glow").add(sph(0.016, 8, 6), SEA, [-0.07, 0.13, 0.155], Z, 1, "glow");
  for (const s of [-1, 1]) { hd.add(plate([[0, 0], [0.07, 0.06], [0.1, -0.03], [0.03, -0.07]], 0.01, 0.003), GOLD, [s * 0.16, 0.07, -0.03], [0, s * PI / 2, 0]); hd.add(cyl(0.004, 0.004, 0.06, 4), GOLD, [s * 0.162, -0.09, 0.0]).add(sph(0.016, 8, 6), PEARL, [s * 0.162, -0.13, 0.0]); }
  for (let i = 0; i < 5; i++) hd.add(sph(0.014, 8, 6), i % 2 ? 0xff7ab0 : 0xffffff, [0.14 - i * 0.012, 0.1 - i * 0.02, -0.1 - i * 0.012]);   // ronce melati di sanggul samping
  hd.build(r.head);
  // selendang hijau tembus cahaya melayang dari bahu ke tangan
  const shL = sash(r.torso, 0.17, 0.44, -0.04, GREEN2, GOLD, 8, 0.17, 0.09), shR = sash(r.torso, -0.17, 0.44, -0.04, GREEN2, GOLD, 8, 0.17, 0.09);
  // mutiara & cincin air berputar
  const ring = grp(r.root, 0, 1.0, 0);
  { const pb = new PB(); pb.add(tor(0.9, 0.012, TAU, 48), SEA, Z, [PI / 2, 0, 0], 1, "glow"); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; pb.add(sph(0.05, 10, 8), PEARL, [Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9], Z, 1, "glow"); } pb.build(ring); }
  const am = aura(r.root, SEA, 2.6);
  outline(r.root, 140);
  const cast = caster(), move = mover();
  return { root: r.root, scale: 1.6, update(e, t, dt) {
    const m = move(e, dt), ct = cast(e, dt), b = busy(e);
    r.root.position.y = e.y + 0.08 + Math.sin(t * 1.4) * 0.06;   // melayang anggun di atas air
    walk(r, m * 0.35, e.anim * 5, dt); genericAttack(r, e, ct, dt, e.attack === 3 ? "thrust" : "cast", 1.1);
    r.legL.rotation.x *= 0.4; r.legR.rotation.x *= 0.4;
    waveSash(shL, t, 0.22 + m * 0.2, 0, 0.3 + m * 0.5); waveSash(shR, t, 0.22 + m * 0.2, 1.7, 0.3 + m * 0.5);
    ring.rotation.y = t * (b ? 2.4 : 0.6); ring.rotation.z = Math.sin(t * 0.7) * 0.15; ring.position.y = 1.0 + Math.sin(t * 1.1) * 0.1;
    am.opacity = b ? 0.35 + Math.sin(t * 5) * 0.08 : 0.12;
  } };
}
/** GATOTKACA (REVISI HD) — otot kawat tulang besi: rompi antakusuma emas bersilang, mahkota gelung supit urang,
 *  kumis melintang, sayap kain terbang berlapis bulu emas-merah, kelat bahu naga, celana cinde. */
export function gatotkacaHD(): BossRig {
  const SKIN = 0x8a5a38, HAIR = 0x0c0806, GOLD = 0xe2b33c, GOLD2 = 0xffd870, RED = 0x9a1f1f, BLACK = 0x1a1612, BOLT = 0xffe060;
  const r = human({ skin: SKIN, top: SKIN, arm: SKIN, hand: SKIN, leg: RED, boot: 0x2a1a10, w: 1.32 }, 0.2);
  const tp = new PB().add(lathe([[0.17, 0.2], [0.2, 0.36], [0.17, 0.47]], 30, -1.2, 2.4), GOLD, Z, Z, [1.05, 1, 0.86]).add(tor(0.15, 0.03, PI, 22), GOLD2, [0, 0.48, 0.06], [PI * 0.55, 0, 0]);
  for (const s of [-1, 1]) { tp.add(box(0.06, 0.62, 0.02), RED, [0, 0.27, 0.17], [0, 0, s * 0.62]); tp.add(sph(0.045, 12, 8), GOLD2, [s * 0.1, 0.4, 0.16], Z, [1, 1, 0.4]); }
  tp.add(sph(0.06, 14, 10), BOLT, [0, 0.27, 0.18], Z, [1, 1, 0.35], "glow");
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) tp.add(plate([[-0.08, 0], [0.08, 0], [0.09, -0.06], [-0.09, -0.06]], 0.016, 0.004), k % 2 ? RED : GOLD, [s * (0.23 + k * 0.02), 0.48 - k * 0.05, 0], [0, s * PI / 2, s * 0.4]);
  tp.build(r.torso);
  for (const arm of [r.armL, r.armR]) new PB().add(tor(0.078, 0.02, TAU, 18), GOLD, [0, -0.12, 0], [PI / 2, 0, 0]).add(taper([[0.07, -0.1, 0.04], [0.09, -0.16, 0.06], [0.07, -0.22, 0.05]], 0.02, 0.006, 8, 6), GOLD2).add(tor(0.06, 0.016, TAU, 18), GOLD2, [0, -0.52, 0.01], [PI / 2, 0, 0]).build(arm);
  jarik(r.hips, BLACK, 0xd0d0d0, GOLD, 0.42);
  head(r, SKIN, HAIR, 0x1a0e06, { sharp: 1 });
  const hb = new PB().add(cyl(0.12, 0.17, 0.2, 20), GOLD, [0, 0.2, -0.04]).add(sph(0.11, 14, 10), BLACK, [0, 0.33, -0.08]);
  // gelung supit urang (sanggul capit udang) + jamang + sumping
  for (const s of [-1, 1]) hb.add(taper([[0, 0.38, -0.08], [s * 0.08, 0.5, -0.1], [s * 0.04, 0.6, -0.04]], 0.04, 0.012, 10, 8), BLACK).add(cone(0.02, 0.06, 5), GOLD2, [s * 0.04, 0.62, -0.04]);
  hb.add(cone(0.04, 0.12, 6), GOLD2, [0, 0.45, -0.08]).add(lathe([[0.175, 0.0], [0.17, 0.06]], 30), GOLD, [0, 0.08, -0.02]);
  for (const s of [-1, 1]) { hb.add(plate([[0, 0], [0.09, 0.05], [0.11, -0.06], [0.02, -0.08]], 0.012, 0.004), GOLD, [s * 0.165, 0.06, -0.02], [0, s * PI / 2, 0]); hb.add(taper([[s * 0.01, -0.05, 0.155], [s * 0.06, -0.055, 0.15], [s * 0.11, -0.03, 0.11]], 0.016, 0.004, 8, 6), HAIR); }
  hb.build(r.head);
  const wings = grp(r.torso, 0, 0.4, -0.15), wingL = grp(wings, 0.08, 0, 0), wingR = grp(wings, -0.08, 0, 0);
  for (const [w, s] of [[wingL, 1], [wingR, -1]] as const) { const pb = new PB(); for (let i = 0; i < 9; i++) pb.add(plate([[0, 0], [0.07, 0.02], [0.06, -0.42 - i * 0.05], [0, -0.45 - i * 0.05]], 0.012, 0.003), i % 3 === 0 ? RED : i % 3 === 1 ? GOLD : GOLD2, [s * (0.04 + i * 0.075), 0.12 + i * 0.035, -0.02 - i * 0.01], [0, 0, s * (1.05 + i * 0.07)]); pb.build(w); }
  const am = aura(r.root, BOLT, 3);
  outline(r.root, 140);
  const cast = caster(), move = mover();
  return { root: r.root, scale: 1.7, update(e, t, dt) {
    const m = move(e, dt), ct = cast(e, dt), b = busy(e);
    r.root.position.y = e.y + (b && (e.attack === 0 || e.attack === 3) ? Math.sin(Math.min(1, ct) * PI) * 0.8 : 0) + Math.sin(t * 2) * 0.03;
    walk(r, m, e.anim * 7, dt, b ? 1 : 0); genericAttack(r, e, ct, dt, e.attack === 1 ? "cast" : e.attack === 3 ? "thrust" : "smash", 0.7);
    const flap = Math.sin(t * (b ? 12 : 2.4)) * (b ? 0.35 : 0.12);
    wingL.rotation.y = -flap; wingR.rotation.y = flap; wings.rotation.x = Math.sin(t * 1.3) * 0.05;
    am.opacity = b ? 0.35 + Math.sin(t * 12) * 0.12 : 0.1;
  } };
}
/** CALON ARANG (REVISI HD) — penyihir janda Girah: rambut putih kusut sangat panjang, wajah pucat bermata ungu,
 *  kain hitam lusuh compang-camping berlapis, kuku panjang, kalung tengkorak, tengkorak & api teluh melayang. */
export function calonArangHD(): BossRig {
  const SKIN = 0x9a7a62, HAIR = 0xe8e4dc, HAIR2 = 0xbab4aa, BLACK = 0x1a1414, RAG = 0x2e2420, VIOLET = 0xb050ff, BONE = 0xe8e0c8;
  const r = human({ skin: SKIN, top: BLACK, arm: SKIN, hand: SKIN, leg: BLACK, boot: BLACK, female: true, w: 0.92 });
  const tp = new PB().add(cloth(0.34, 0.72, 1.4, -0.05, -0.15), RAG, [0, 0.46, -0.1], [0.08, PI, 0]);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; tp.add(sph(0.022, 8, 6), BONE, [Math.sin(a) * 0.1, 0.46 - Math.abs(Math.cos(a)) * 0.04, Math.cos(a) * 0.08], Z, [1, 1.1, 1]); }
  tp.add(sph(0.035, 10, 8), BONE, [0, 0.4, 0.11]).add(sph(0.008, 6, 4), VIOLET, [0.012, 0.405, 0.14], Z, 1, "glow").add(sph(0.008, 6, 4), VIOLET, [-0.012, 0.405, 0.14], Z, 1, "glow");
  tp.build(r.torso);
  { const pb = new PB().add(lathe([[0.13, 0.06], [0.2, -0.4], [0.3, -0.92]], 24), BLACK, Z, Z, [1, 1, 0.9]);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; pb.add(plate([[-0.04, 0], [0.04, 0], [0.01, -0.18 - (i % 3) * 0.06]], 0.006, 0.002), i % 2 ? RAG : BLACK, [Math.sin(a) * 0.3, -0.86, Math.cos(a) * 0.27], [0, a, 0]); }
    pb.build(r.hips); }
  for (const arm of [r.armL, r.armR]) { const pb = new PB(); for (let i = 0; i < 4; i++) pb.add(plate([[-0.03, 0], [0.03, 0], [0, -0.2 - i * 0.04]], 0.005, 0.002), RAG, [Math.sin(i * 1.6) * 0.05, -0.2, Math.cos(i * 1.6) * 0.05], [0, i * 1.6, 0]); pb.build(arm); }
  head(r, SKIN, HAIR, VIOLET, { female: true, noCap: true, sharp: 1, lip: 0x4a2a3a });
  { const hd = new PB(); wildHair(hd, HAIR, HAIR2, 16, 0.4, 0.14); longHair(hd, HAIR, HAIR2, { len: 0.95, back: 9, bangs: 5, wave: 0.06 }); hd.build(r.head); }
  for (const h of [r.handL, r.handR]) { const pb = new PB(); for (let i = 0; i < 4; i++) pb.add(cone(0.008, 0.14, 4), 0x2a1a1a, [(i - 1.5) * 0.018, -0.07, 0.04], [0.4, 0, 0]); pb.add(sph(0.05, 10, 8), VIOLET, [0, -0.04, 0.08], Z, 1, "glow").build(h); }
  const skulls = grp(r.root, 0, 1.6, 0);
  for (let i = 0; i < 3; i++) { const g = grp(skulls, Math.cos(i * 2.1) * 0.8, 0, Math.sin(i * 2.1) * 0.8); new PB().add(sph(0.09, 12, 10), BONE, Z, Z, [1, 1, 1.1]).add(box(0.08, 0.04, 0.06), BONE, [0, -0.08, 0.03]).add(sph(0.022, 6, 4), VIOLET, [0.03, 0.0, 0.08], Z, 1, "glow").add(sph(0.022, 6, 4), VIOLET, [-0.03, 0.0, 0.08], Z, 1, "glow").build(g); const f = glowSprite(VIOLET, 0.4, 0.6); g.add(f); }
  const am = aura(r.root, VIOLET, 2.8);
  outline(r.root, 140);
  const cast = caster(), move = mover();
  return { root: r.root, scale: 1.6, update(e, t, dt) {
    const m = move(e, dt), ct = cast(e, dt), b = busy(e);
    r.root.position.y = e.y; r.st.lean = Math.max(r.st.lean, 0.22);
    walk(r, m * 0.7, e.anim * 6, dt); genericAttack(r, e, ct, dt, e.attack === 1 ? "slash" : "cast", 1.0);
    r.head.rotation.z = Math.sin(t * 1.3) * 0.12;
    skulls.rotation.y = t * (b ? 2.2 : 0.7); skulls.position.y = 1.6 + Math.sin(t * 1.5) * 0.1;
    am.opacity = b ? 0.4 + Math.sin(t * 8) * 0.1 : 0.15;
  } };
}
/** LEMBU SURA (REVISI HD) — raksasa berkepala kerbau sungguhan: moncong panjang bercincin hidung emas, lubang hidung
 *  berasap, tanduk besar melengkung beralur, telinga menyamping, surai hitam lebat, tubuh kekar, kapak perang bermata dua. */
export function lembuSuraHD(): BossRig {
  const SKIN = 0x5a3a24, SKIN2 = 0x3e2616, FUR = 0x1e140c, HORN = 0xe8dcc0, HORN2 = 0xb8a888, GOLD = 0xe2b33c, BATIK = 0x3a2614, FIRE = 0xff5a20;
  const r = human({ skin: SKIN, top: SKIN, arm: SKIN, hand: SKIN2, leg: SKIN, boot: 0x1a120c, w: 1.55 }, 0.25);
  const tp = new PB().add(lathe([[0.15, 0.22], [0.2, 0.36], [0.2, 0.44]], 26, -1.3, 2.6), SKIN2, [0, 0, 0.01], Z, [1.08, 1, 0.9]);
  for (let i = 0; i < 6; i++) tp.add(sph(0.05, 10, 8), SKIN, [(i % 2 ? 1 : -1) * 0.055, 0.06 + Math.floor(i / 2) * 0.075, 0.12], Z, [1.2, 0.8, 0.5]);   // otot perut
  tp.add(tor(0.18, 0.025, PI, 22), GOLD, [0, 0.44, 0.06], [PI * 0.62, 0, 0]).add(tor(0.21, 0.018, PI, 22), GOLD, [0, 0.4, 0.07], [PI * 0.62, 0, 0]);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; tp.add(taper([[Math.sin(a) * 0.12, 0.5, Math.cos(a) * 0.1], [Math.sin(a) * 0.2, 0.42, Math.cos(a) * 0.17], [Math.sin(a) * 0.22, 0.3, Math.cos(a) * 0.18]], 0.05, 0.01, 8, 6), FUR); }  // surai
  for (const s of [-1, 1]) tp.add(new THREE.DodecahedronGeometry(0.1, 0), 0x6e6a62, [s * 0.25, 0.47, 0], [0, 0, s * 0.4], [1.3, 0.6, 1.1]).add(tor(0.06, 0.01, TAU, 12), GOLD, [s * 0.25, 0.44, 0.06], [0, 0, 0]);
  tp.build(r.torso);
  for (const arm of [r.armL, r.armR]) new PB().add(tor(0.085, 0.022, TAU, 18), GOLD, [0, -0.14, 0], [PI / 2, 0, 0]).add(cyl(0.07, 0.06, 0.12, 14), 0x4a3020, [0, -0.5, 0]).add(tor(0.068, 0.012, TAU, 16), GOLD, [0, -0.45, 0], [PI / 2, 0, 0]).build(arm);
  jarik(r.hips, BATIK, GOLD, GOLD, 0.45);
  // KEPALA KERBAU (tanpa wajah anime): tengkorak lebar + moncong memanjang + telinga + tanduk melengkung besar
  const hb = new PB()
    .add(sph(0.19, 20, 16), SKIN, [0, 0.08, 0.0], Z, [1.1, 0.95, 1.05])
    .add(sph(0.13, 18, 14), SKIN2, [0, -0.02, 0.17], Z, [1.05, 0.85, 1.25])
    .add(sph(0.1, 16, 12), 0x2a1a10, [0, -0.06, 0.28], Z, [1.15, 0.75, 0.7])
    .add(sph(0.085, 14, 10), FUR, [0, 0.2, 0.02], Z, [1.3, 0.6, 1.1]);
  for (const s of [-1, 1]) {
    // tanduk: pangkal tebal melengkung keluar-atas lalu ke depan, beralur
    hb.add(taper([[s * 0.13, 0.18, -0.02], [s * 0.32, 0.22, -0.05], [s * 0.48, 0.32, 0.0], [s * 0.54, 0.5, 0.1], [s * 0.48, 0.62, 0.18]], 0.065, 0.01, 20, 10), HORN);
    for (let k = 0; k < 5; k++) hb.add(tor(0.06 - k * 0.008, 0.008, TAU, 12), HORN2, [s * (0.18 + k * 0.07), 0.2 + k * 0.02, -0.03], [0, PI / 2, 0]);
    hb.add(sph(0.06, 10, 8), SKIN, [s * 0.2, 0.06, -0.04], [0, 0, s * 0.6], [1.6, 0.6, 0.9]).add(sph(0.035, 8, 6), 0x8a5a4a, [s * 0.22, 0.06, -0.025], [0, 0, s * 0.6], [1.4, 0.5, 0.5]);  // telinga
    hb.add(sph(0.032, 10, 8), FIRE, [s * 0.1, 0.11, 0.16], Z, [1, 0.7, 0.5], "glow").add(box(0.07, 0.014, 0.02), FUR, [s * 0.1, 0.15, 0.16], [0, 0, -s * 0.4]);
    hb.add(sph(0.02, 8, 6), 0x0a0604, [s * 0.04, -0.06, 0.345]);
  }
  hb.add(tor(0.045, 0.01, TAU, 14), GOLD, [0, -0.11, 0.33], [0.3, 0, 0]);
  hb.build(r.head);
  r.head.position.set(0, 0.68, 0.06);
  const snort = [glowSprite(0xd8d0c8, 0.25, 0), glowSprite(0xd8d0c8, 0.25, 0)]; snort.forEach((s, i) => { s.position.set((i ? 1 : -1) * 0.04, -0.08, 0.4); r.head.add(s); });
  // kapak perang bermata dua
  const axe = grp(r.handR); new PB().add(cyl(0.035, 0.035, 1.3, 10), 0x4a3020, [0, 0, 0.5], [PI / 2, 0, 0]).add(tor(0.04, 0.01, TAU, 10), GOLD, [0, 0, 0.2]).add(tor(0.04, 0.01, TAU, 10), GOLD, [0, 0, 0.95])
    .add(plate([[0, 0.06], [0.36, 0.26], [0.4, 0], [0.36, -0.26], [0, -0.06]], 0.035, 0.01), 0x7a766e, [0, 0, 1.05], [0, PI / 2, 0]).add(plate([[0, 0.06], [-0.3, 0.2], [-0.33, 0], [-0.3, -0.2], [0, -0.06]], 0.035, 0.01), 0x6e6a62, [0, 0, 1.05], [0, PI / 2, 0])
    .add(cone(0.03, 0.14, 6), 0x9a968e, [0, 0, 1.22], [PI / 2, 0, 0]).build(axe);
  const am = aura(r.root, FIRE, 2.8);
  outline(r.root, 140);
  const cast = caster(), move = mover();
  return { root: r.root, scale: 1.8, update(e, t, dt) {
    const m = move(e, dt), ct = cast(e, dt), b = busy(e);
    r.root.position.y = e.y; r.st.lean = Math.max(r.st.lean, 0.14);
    walk(r, m, e.anim * 6, dt, b ? 1 : 0); genericAttack(r, e, ct, dt, e.attack === 0 ? "thrust" : "smash", 0.95);
    r.head.rotation.x = Math.sin(t * 2) * 0.05 + (b ? -0.15 : 0);
    const sn = (t * 0.8) % 1; snort.forEach((s) => { s.material.opacity = (b ? 0.6 : 0.3) * Math.sin(sn * PI); s.position.z = 0.4 + sn * 0.2; s.scale.setScalar(0.2 + sn * 0.3); });
    am.opacity = b ? 0.3 + Math.sin(t * 7) * 0.08 : 0.06;
  } };
}

// ══════════════════════════════ MINI / ELITE BOSS JEPANG ══════════════════════════════
/** Ekor rubah mengembang: dua segmen (pangkal & ujung) agar bisa melengkung hidup; bulu tebal dari bola-bola bertumpuk. */
function foxTail(parent: THREE.Object3D, col: number, col2: number, tip: number, len: number) {
  const P = (u: number): V3 => [Math.sin(u * PI * 1.2) * 0.12 * len, Math.sin(u * PI * 0.5) * len * 1.05, -u * len * 0.25 - Math.sin(u * PI) * 0.18 + u * u * u * 0.3];
  const rad = (u: number) => 0.045 + Math.sin(Math.pow(u, 0.65) * PI) * 0.12 * len;
  const base = grp(parent), mid = P(0.5), tipG = grp(base, mid[0], mid[1], mid[2]);
  for (const [g, u0, u1, off] of [[base, 0, 0.5, [0, 0, 0] as V3], [tipG, 0.5, 1, mid]] as const) {
    const pb = new PB();
    for (let i = 0; i <= 9; i++) {
      const u = u0 + ((u1 - u0) * i) / 9, p = P(u), rr = rad(u), white = u > 0.78;
      pb.add(sph(rr, 14, 10), white ? tip : col, [p[0] - off[0], p[1] - off[1], p[2] - off[2]], [u * 2, i, 0], [1, 1.15, 1]);
      if (i % 2 === 0) for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + i; pb.aim(cone(rr * 0.35, rr * 0.9, 5), white ? tip : col2, [p[0] - off[0] + Math.cos(a) * rr * 0.8, p[1] - off[1], p[2] - off[2] + Math.sin(a) * rr * 0.8], [Math.cos(a), 0.6, Math.sin(a)]); }
    }
    if (u1 === 1) { const p = P(1); pb.aim(cone(rad(0.95) * 0.8, 0.09 * len, 10), tip, [p[0] - off[0], p[1] - off[1] + 0.02, p[2] - off[2]], [0, 1, -0.2]); }
    pb.build(g);
  }
  return { base, tip: tipG };
}
/** TAMAMO-NO-MAE (REVISI HD) — gadis kyūbi yang CANTIK: wajah lembut bermata emas, rambut pirang keemasan panjang
 *  berponi hime dengan kanzashi & pita merah, telinga rubah berbulu, jūnihitoe berlapis (merah·putih·ungu·emas)
 *  berlengan lebar, obi besar berpita, kipas tessen — dan tepat LIMA ekor rubah mengembang yang meliuk sendiri-sendiri. */
export function tamamoHD(): BossRig {
  const SKIN = 0xfde4d4, HAIR = 0xf6d68a, HAIR2 = 0xe8bc64, RED = 0xc81e2e, RED2 = 0x8e1020, WHITE = 0xfaf6ee, PURP = 0x5a2a8a, PURP2 = 0x8a4ac8, GOLD = 0xe8b440, GOLD2 = 0xffdc80, FIRE = 0x60a8ff, PINK = 0xffb8c8;
  const r = human({ skin: SKIN, top: WHITE, arm: RED, hand: SKIN, leg: RED, boot: 0x2a1a2a, female: true, w: 0.92 });
  // jūnihitoe: kerah berlapis menyilang (putih-merah-ungu-emas) + obi besar dengan simpul pita di belakang
  const tp = new PB();
  for (let k = 0; k < 4; k++) { const c = [WHITE, RED, PURP2, GOLD][k] ?? WHITE; for (const s of [-1, 1]) tp.add(box(0.035, 0.32, 0.012), c, [s * (0.035 + k * 0.016), 0.33, 0.112 + k * 0.006], [0.12, 0, s * 0.42]); }
  tp.add(lathe([[0.12, 0.1], [0.128, 0.22]], 28), PURP, Z, Z, [1.03, 1, 0.82]).add(lathe([[0.129, 0.135], [0.13, 0.15]], 28), GOLD2, Z, Z, [1.03, 1, 0.82]);
  for (let i = 0; i < 6; i++) tp.add(box(0.022, 0.022, 0.01), GOLD, [(i - 2.5) * 0.035, 0.18, 0.112], [0, 0, PI / 4]);
  for (const s of [-1, 1]) tp.add(sph(0.08, 14, 10), PURP2, [s * 0.09, 0.17, -0.13], [0, 0, s * 0.5], [1.3, 0.7, 0.45]).add(cloth(0.06, 0.09, 0.45, 0.01, 0), PURP2, [s * 0.05, 0.14, -0.13], [0.15, PI, s * 0.15]);
  tp.add(sph(0.035, 10, 8), GOLD2, [0, 0.17, -0.13]);
  tp.add(cloth(0.36, 0.78, 1.36, -0.06, -0.14), RED2, [0, 0.45, -0.12], [0.08, PI, 0]).add(cloth(0.34, 0.74, 1.3, -0.05, -0.12), RED, [0, 0.44, -0.125], [0.08, PI, 0]);
  tp.build(r.torso);
  // lengan furisode lebar menjuntai berlapis + tepi emas
  for (const [arm, s] of [[r.armL, 1], [r.armR, -1]] as const) new PB().add(cloth(0.14, 0.32, 0.55, 0.05, 0.14), RED, [0, -0.25, 0.0], [0, s * 0.2, 0]).add(cloth(0.15, 0.34, 0.56, 0.05, 0.14), WHITE, [0, -0.25, -0.012], [0, s * 0.2, 0]).add(cloth(0.33, 0.34, 0.03, 0.05, 0.14), GOLD, [0, -0.79, 0.0], [0, s * 0.2, 0]).add(tor(0.06, 0.008, TAU, 14), GOLD, [0, -0.15, 0], [PI / 2, 0, 0]).build(arm);
  // hakama/kimono panjang berlapis menyapu lantai + motif bunga emas
  { const pb = new PB().add(lathe([[0.125, 0.06], [0.17, -0.3], [0.26, -0.8], [0.32, -0.94]], 34), RED, Z, Z, [1, 1, 0.9]).add(lathe([[0.13, 0.04], [0.19, -0.32], [0.29, -0.85], [0.35, -0.95]], 34, 2.6, TAU - 5.2), WHITE, Z, Z, [1, 1, 0.92])
      .add(lathe([[0.315, -0.91], [0.325, -0.95]], 34), GOLD, Z, Z, [1, 1, 0.9]);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, y = -0.35 - (i % 3) * 0.18, rr = 0.18 + (-y - 0.3) * 0.22; for (let k = 0; k < 5; k++) pb.add(sph(0.014, 6, 5), i % 2 ? GOLD2 : PINK, [Math.sin(a) * rr + Math.cos(k * 1.26) * 0.018, y + Math.sin(k * 1.26) * 0.018, Math.cos(a) * rr * 0.9]); }
    pb.build(r.hips); }
  // kepala cantik: mata emas lembut + rambut pirang panjang berponi hime + telinga rubah + kanzashi
  head(r, SKIN, HAIR, 0xe0a020, { female: true, noCap: true, lip: 0xe06a7a, sharp: 0.15 });
  const hd = new PB(); longHair(hd, HAIR, HAIR2, { len: 0.95, back: 11, bangs: 9 });
  for (const s of [-1, 1]) hd.add(taper([[s * 0.15, 0.0, 0.08], [s * 0.165, -0.1, 0.1], [s * 0.16, -0.2, 0.1]], 0.026, 0.008, 10, 6), HAIR).add(tor(0.016, 0.006, TAU, 10), RED, [s * 0.162, -0.12, 0.1], [PI / 2, 0, 0]);  // hime sidelocks
  for (const s of [-1, 1]) {
    hd.add(taper([[s * 0.09, 0.15, -0.0], [s * 0.13, 0.27, -0.01], [s * 0.15, 0.36, -0.02]], 0.065, 0.006, 12, 8), HAIR, Z, Z, [1, 1, 0.55]);
    hd.add(taper([[s * 0.09, 0.16, 0.015], [s * 0.125, 0.26, 0.01], [s * 0.14, 0.33, 0.0]], 0.04, 0.004, 10, 6), PINK, Z, Z, [1, 1, 0.4]);
    hd.add(cone(0.02, 0.07, 5), WHITE, [s * 0.12, 0.23, 0.02], [0, 0, -s * 0.4]);
  }
  hd.add(cyl(0.004, 0.004, 0.2, 5), GOLD, [0.1, 0.12, -0.12], [0.3, 0, 0.9]).add(sph(0.02, 8, 6), RED, [0.18, 0.18, -0.11], Z, 1, "glow");
  for (let i = 0; i < 4; i++) hd.add(cyl(0.003, 0.003, 0.08 + i * 0.02, 4), GOLD2, [0.19, 0.12 - i * 0.02, -0.1], Z).add(sph(0.008, 6, 4), GOLD2, [0.19, 0.08 - i * 0.03, -0.1]);
  hd.add(sph(0.03, 10, 8), RED, [-0.12, 0.14, -0.12], Z, [1.4, 0.7, 0.7]).add(sph(0.03, 10, 8), RED, [-0.16, 0.12, -0.08], Z, [1.4, 0.7, 0.7]);
  hd.add(box(0.02, 0.026, 0.006), RED, [0, 0.09, 0.165], [0, 0, PI / 4], 1, "glow");   // tanda di dahi
  hd.build(r.head);
  // kipas tessen emas-merah terbuka
  const fan = grp(r.handR); { const pb = new PB(); for (let i = 0; i < 9; i++) { const a = -0.9 + (i / 8) * 1.8; pb.add(plate([[-0.025, 0], [0.025, 0], [0.035, 0.28], [-0.035, 0.28]], 0.004, 0.001), i % 2 ? RED : GOLD, [0, 0, 0.04], [PI / 2, 0, a]); } pb.add(sph(0.016, 8, 6), GOLD2, [0, 0, 0.04]).build(fan); fan.rotation.set(-0.4, 0, 0); }
  // LIMA ekor rubah
  const tailRoot = grp(r.hips, 0, -0.05, -0.18);
  const tails = [0, 1, 2, 3, 4].map((i) => { const tl = foxTail(tailRoot, HAIR, HAIR2, WHITE, 1.05 - Math.abs(i - 2) * 0.05); tl.base.rotation.set(-0.45, 0, (i - 2) * 0.42); return tl; });
  const orbs = grp(r.root, 0, 1.3, 0);
  for (let i = 0; i < 5; i++) { const o = glowSprite(FIRE, 0.42, 0.8); o.position.set(Math.cos(i * 1.26) * 0.95, 0, Math.sin(i * 1.26) * 0.95); orbs.add(o); }
  const am = aura(r.root, 0xffc060, 2.6);
  outline(r.root, 140);
  const cast = caster(), move = mover();
  return { root: r.root, scale: 1.6, update(e, t, dt) {
    const m = move(e, dt), ct = cast(e, dt), b = busy(e);
    r.root.position.y = e.y + (b ? 0.06 : 0);
    walk(r, m * 0.7, e.anim * 6, dt); genericAttack(r, e, ct, dt, e.attack === 3 ? "slash" : "cast", 1.0);
    tails.forEach((tl, i) => {
      const k = (i - 2) * 0.42, fan2 = b ? 1.35 : 1;
      tl.base.rotation.z = ease(tl.base.rotation.z, k * fan2 + Math.sin(t * 1.3 + i * 1.1) * 0.12, 6, dt);
      tl.base.rotation.x = -0.45 + Math.sin(t * 1.7 + i * 0.8) * 0.1 - (b ? 0.15 : 0);
      tl.tip.rotation.x = Math.sin(t * 2.1 + i * 1.3) * 0.28; tl.tip.rotation.z = Math.sin(t * 1.6 + i) * 0.22;
    });
    orbs.rotation.y = t * (b ? 3 : 1); orbs.position.y = 1.3 + Math.sin(t * 2) * 0.08;
    am.opacity = b ? 0.3 + Math.sin(t * 6) * 0.08 : 0.08;
  } };
}
/** SUSANOO (REVISI HD) — dewa badai: rambut hitam liar diikat hachimaki, kalung magatama, zirah ō-yoroi biru tua berlapis
 *  bertali perak, selendang badai melayang, awan petir di bahu, pedang Totsuka-no-Tsurugi berkilat petir. */
export function susanooHD(): BossRig {
  const SKIN = 0xe0b896, HAIR = 0x0c0c14, HAIR2 = 0x1c1e2e, BLUE = 0x1a3a7a, BLUE2 = 0x3a6ac8, STEEL = 0xc8d4e4, BOLT = 0x9ad8ff, GOLD = 0xd8a840, WHITE = 0xeef2fa, CLOUD = 0x5a6478;
  const r = human({ skin: SKIN, top: BLUE, arm: BLUE, hand: 0x1a1a24, leg: BLUE, boot: 0x141420, w: 1.25 }, 0.2);
  const tp = new PB();
  for (let k = 0; k < 6; k++) { tp.add(lathe([[0.168 + k * 0.004, 0.06 + k * 0.066], [0.176 + k * 0.004, 0.12 + k * 0.066]], 30), k % 2 ? BLUE2 : BLUE, Z, Z, [1.07, 1, 0.87]); for (let i = 0; i < 8; i++) tp.add(box(0.006, 0.05, 0.006), WHITE, [-0.14 + i * 0.04, 0.09 + k * 0.066, 0.162], Z); }
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) tp.add(plate([[-0.11, 0], [0.11, 0], [0.13, -0.06], [-0.13, -0.06]], 0.018, 0.004), k % 2 ? BLUE2 : STEEL, [s * (0.27 + k * 0.012), 0.5 - k * 0.06, 0], [0, s * PI / 2, s * 0.35]);
  for (let i = 0; i < 7; i++) { const a = -0.75 + (i / 6) * 1.5; tp.add(sph(0.012, 6, 5), GOLD, [Math.sin(a) * 0.1, 0.5 - Math.cos(a) * 0.03, Math.cos(a) * 0.09]); }
  tp.add(taper([[0, 0.46, 0.1], [0.015, 0.42, 0.12], [0, 0.395, 0.125]], 0.022, 0.006, 6, 6), 0x40e0a0, Z, Z, 1, "glow");
  tp.add(cloth(0.4, 0.72, 1.25, -0.06, -0.14), 0x101830, [0, 0.47, -0.17], [0.07, PI, 0]);
  tp.build(r.torso);
  { const pb = new PB().add(lathe([[0.15, 0.04], [0.21, -0.25], [0.28, -0.72]], 30), BLUE, Z, Z, [1, 1, 0.9]); for (let i = 0; i < 8; i++) { const a = -PI * 0.8 + (i / 7) * PI * 1.6; for (let k = 0; k < 4; k++) pb.add(box(0.12, 0.08, 0.02), k % 2 ? BLUE2 : STEEL, [Math.sin(a) * (0.2 + k * 0.02), -0.05 - k * 0.085, Math.cos(a) * (0.17 + k * 0.02)], [0.12, a, 0]); } pb.build(r.hips); }
  for (const arm of [r.armL, r.armR]) new PB().add(lathe([[0.066, -0.25], [0.07, -0.52]], 16), STEEL).add(tor(0.07, 0.01, TAU, 14), GOLD, [0, -0.52, 0], [PI / 2, 0, 0]).build(arm);
  head(r, SKIN, HAIR, 0x3a8ae8, { noCap: true, sharp: 1 });
  { const hd = new PB(); wildHair(hd, HAIR, HAIR2, 16, 0.35, 0.05);
    for (let i = 0; i < 6; i++) hd.add(taper([[(i - 2.5) * 0.04, 0.0, -0.15], [(i - 2.5) * 0.06, -0.3, -0.22], [(i - 2.5) * 0.07, -0.62, -0.2]], 0.04, 0.008, 10, 6), i % 2 ? HAIR2 : HAIR);
    hd.add(tor(0.168, 0.016, TAU, 30), WHITE, [0, 0.07, -0.01], [PI / 2, 0, 0]).add(box(0.05, 0.03, 0.008), BLUE2, [0, 0.07, 0.17]).add(sph(0.012, 6, 5), BOLT, [0, 0.07, 0.176], Z, 1, "glow");
    for (const s of [-1, 1]) hd.add(cloth(0.03, 0.025, 0.32, 0, 0, 2, 4), WHITE, [s * 0.03, 0.07, -0.17], [0.3, PI, s * 0.3]);
    hd.build(r.head); }
  const sw = grp(r.handR); { const pb = new PB(); katana(pb, 1.4, STEEL, BOLT); pb.build(sw); }
  const scarf = [sash(r.torso, 0.12, 0.47, -0.12, WHITE, BLUE2, 7, 0.16, 0.07), sash(r.torso, -0.12, 0.47, -0.12, WHITE, BLUE2, 7, 0.16, 0.07)];
  const clouds: THREE.Sprite[] = [];
  for (let i = 0; i < 4; i++) { const c = glowSprite(i % 2 ? CLOUD : 0x8090b0, 0.55, 0.4); c.position.set((i < 2 ? 1 : -1) * 0.35, 0.56, -0.08); r.torso.add(c); clouds.push(c); }
  const am = aura(r.root, BOLT, 3.2);
  outline(r.root, 140);
  const cast = caster(), move = mover();
  return { root: r.root, scale: 1.7, update(e, t, dt) {
    const m = move(e, dt), ct = cast(e, dt), b = busy(e);
    r.root.position.y = e.y;
    walk(r, m, e.anim * 8, dt, b ? 1 : 0); genericAttack(r, e, ct, dt, e.attack === 2 ? "cast" : e.attack === 3 ? "thrust" : "slash", 0.75);
    scarf.forEach((s, i) => waveSash(s, t * 1.5, 0.3, i * 1.4, 0.5 + m * 0.5));
    clouds.forEach((c, i) => { c.material.opacity = 0.35 + (b && Math.sin(t * 23 + i * 3) > 0.7 ? 0.5 : 0); c.position.x = (i < 2 ? 1 : -1) * (0.35 + Math.sin(t * 1.4 + i) * 0.04); });
    am.opacity = b ? 0.35 + Math.abs(Math.sin(t * 17)) * 0.2 : 0.1;
  } };
}
/** IBARAKI-DOJI (REVISI HD) — oni merah kekar: surai putih liar, dua tanduk beralur, taring, alis tebal, tasbih raksasa,
 *  celana kulit harimau bergaris, gelang besi berantai, lengan kiri oni (lengan terkenal yang ditebas Watanabe) berzirah. */
export function ibarakiHD(): BossRig {
  const SKIN = 0xb02a1e, SKIN2 = 0x8a1e16, HAIR = 0xf0ece0, HAIR2 = 0xc8c2b4, TIGER = 0xe0a020, HORN = 0xf0e6c8, HORN2 = 0xb8a888, IRON = 0x3a3a40, FIRE = 0xff6a20, BEAD = 0x2a1a10;
  const r = human({ skin: SKIN, top: SKIN, arm: SKIN, hand: SKIN, leg: TIGER, boot: SKIN2, w: 1.48 }, 0.24);
  const tp = new PB().add(lathe([[0.15, 0.22], [0.2, 0.36], [0.2, 0.44]], 26, -1.3, 2.6), SKIN2, [0, 0, 0.01], Z, [1.08, 1, 0.9]);
  for (let i = 0; i < 6; i++) tp.add(sph(0.05, 10, 8), SKIN, [(i % 2 ? 1 : -1) * 0.055, 0.06 + Math.floor(i / 2) * 0.075, 0.12], Z, [1.2, 0.8, 0.5]);
  for (let i = 0; i < 18; i++) { const a = PI * 0.12 + (i / 17) * PI * 0.76; tp.add(sph(0.032, 10, 8), i % 6 === 0 ? 0xe8e0c8 : BEAD, [Math.cos(a) * 0.2, 0.48 - Math.sin(a) * 0.3, 0.12 + Math.sin(a) * 0.06]); }
  tp.build(r.torso);
  { const pb = new PB().add(lathe([[0.14, 0.06], [0.19, -0.2], [0.21, -0.42]], 26), TIGER, Z, Z, [1, 1, 0.9]); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; pb.add(plate([[0, 0], [0.025, -0.1], [0.0, -0.22], [-0.015, -0.1]], 0.006, 0.002), 0x1a1208, [Math.sin(a) * 0.2, -0.08, Math.cos(a) * 0.18], [0, a, 0.25]); }
    pb.add(cloth(0.12, 0.08, 0.36, 0.01, 0), 0xf0ece0, [0, 0.0, 0.2], [0.08, 0, 0]).add(lathe([[0.15, 0.03], [0.152, 0.08]], 26), 0x5a1a10, Z, Z, [1, 1, 0.9]).build(r.hips); }
  for (const leg of [r.legL, r.legR]) { const pb = new PB(); for (let i = 0; i < 6; i++) pb.add(plate([[0, 0], [0.02, -0.06], [0, -0.13], [-0.012, -0.06]], 0.005, 0.002), 0x1a1208, [Math.sin(i * 1.05) * 0.075, -0.15 - (i % 2) * 0.12, Math.cos(i * 1.05) * 0.075], [0, i * 1.05, 0.3]); pb.build(leg); }
  new PB().add(lathe([[0.075, -0.05], [0.082, -0.3], [0.07, -0.6]], 16), IRON).add(plate([[-0.06, 0], [0.06, 0], [0.07, 0.12], [-0.07, 0.12]], 0.02, 0.004), IRON, [0, -0.02, 0.06]).add(tor(0.075, 0.014, TAU, 14), 0x7a7a80, [0, -0.45, 0], [PI / 2, 0, 0]).build(r.armL);
  for (const h of [r.handL, r.handR]) { const pb = new PB(); for (let i = 0; i < 4; i++) pb.add(cone(0.01, 0.06, 4), 0x1a1010, [(i - 1.5) * 0.018, -0.05, 0.04], [0.5, 0, 0]); pb.build(h); }
  new PB().add(tor(0.07, 0.016, TAU, 14), 0x7a7a80, [0, -0.5, 0], [PI / 2, 0, 0]).add(tor(0.025, 0.008, TAU, 8), 0x7a7a80, [0.07, -0.56, 0], Z).build(r.armR);
  head(r, SKIN, HAIR, 0xffd040, { noCap: true, sharp: 1 });
  { const hd = new PB(); wildHair(hd, HAIR, HAIR2, 18, 0.45, 0.12);
    for (const s of [-1, 1]) {
      hd.add(taper([[s * 0.07, 0.15, 0.04], [s * 0.13, 0.28, 0.05], [s * 0.15, 0.42, 0.0], [s * 0.12, 0.52, -0.06]], 0.045, 0.006, 16, 8), HORN);
      for (let k = 0; k < 4; k++) hd.add(tor(0.04 - k * 0.006, 0.006, TAU, 10), HORN2, [s * (0.085 + k * 0.018), 0.19 + k * 0.06, 0.045], [PI / 2 - 0.4, 0, -s * 0.4]);
      hd.add(cone(0.014, 0.055, 4), 0xffffff, [s * 0.035, -0.1, 0.14], [PI, 0, 0]).add(box(0.07, 0.02, 0.02), HAIR, [s * 0.06, 0.07, 0.15], [0, 0, s * 0.35]);
    }
    hd.build(r.head); }
  const club = grp(r.handR); { const pb = new PB().add(cyl(0.035, 0.035, 0.5, 10), 0x2a1a10, [0, 0, 0.2], [PI / 2, 0, 0]).add(cyl(0.11, 0.07, 1.05, 12), IRON, [0, 0, 0.92], [PI / 2, 0, 0]).add(tor(0.09, 0.016, TAU, 14), 0x8a6a2a, [0, 0, 0.45]); for (let i = 0; i < 30; i++) { const a = (i / 6) * TAU + Math.floor(i / 6) * 0.5, z = 0.52 + Math.floor(i / 6) * 0.2; pb.add(cone(0.026, 0.08, 4), 0xa0a0a8, [Math.cos(a) * (0.08 + (z - 0.5) * 0.03), Math.sin(a) * (0.08 + (z - 0.5) * 0.03), z], [0, PI / 2, a]); } pb.add(cyl(0.1, 0.1, 0.06, 12), FIRE, [0, 0, 1.4], [PI / 2, 0, 0], 1, "glow").build(club); }
  const am = aura(r.root, FIRE, 2.6);
  outline(r.root, 140);
  const cast = caster(), move = mover();
  return { root: r.root, scale: 1.8, update(e, t, dt) {
    const m = move(e, dt), ct = cast(e, dt), b = busy(e);
    r.root.position.y = e.y; r.st.lean = Math.max(r.st.lean, 0.12);
    walk(r, m, e.anim * 7, dt, b ? 1 : 0); genericAttack(r, e, ct, dt, e.attack === 1 ? "thrust" : e.attack === 3 ? "cast" : "smash", 0.85);
    am.opacity = b ? 0.35 + Math.sin(t * 9) * 0.08 : 0.08;
  } };
}
/** YAMATA-NO-OROCHI (REVISI HD) — naga ular delapan kepala: badan bergulung (lilitan tebal di tanah) dengan sisik
 *  berpunggung duri, delapan leher BERBUKU (4 ruas) yang meliuk seperti ular sungguhan, kepala naga berahang atas-bawah
 *  yang membuka saat menyerang, mata merah menyala, tanduk ke belakang, sirip pipi, dan delapan ekor bersisik. */
export function orochiHD(): BossRig {
  const SCALE = 0x26442a, SCALE2 = 0x3a6a34, BELLY = 0xc8b078, EYE = 0xff2020, HORN = 0xd8d0b0, SPINE = 0x8a2a1a, MOUTH = 0x8a1a1a;
  const root = new THREE.Group();
  const body = grp(root, 0, 0.0, 0);
  { const pb = new PB();
    // REVISI: badan melilit spiral sungguhan (satu tubuh ular bergulung 2,5 putaran), bukan tumpukan ban
    const N = 90, coil: V3[] = [];
    for (let i = 0; i <= N; i++) { const u = i / N, a = u * TAU * 2.5, R0 = 1.35 - u * 0.75; coil.push([Math.cos(a) * R0, 0.36 + u * 1.3, Math.sin(a) * R0 * 1.1]); }
    pb.add(taper(coil, 0.42, 0.3, 160, 14), SCALE);
    for (let i = 3; i < N; i += 3) { const c = coil[i]!, rr = 0.42 - (i / N) * 0.12; pb.aim(cone(0.07, 0.22, 4), SPINE, [c[0], c[1] + rr * 0.92, c[2]], [0, 1, 0]); if (i % 6 === 0) pb.add(sph(rr * 0.75, 10, 8), i % 12 ? SCALE2 : BELLY, [c[0] * 1.06, c[1] - rr * 0.35, c[2] * 1.06], Z, [1, 0.5, 1]); }
    pb.add(sph(0.62, 20, 14), SCALE, [0, 1.75, 0], Z, [1, 0.8, 1]);
    pb.build(body); }
  type Neck = { segs: THREE.Group[]; jaw: THREE.Group; a: number; ph: number };
  const necks: Neck[] = [];
  const NSEG = 4, SL = 0.48;
  for (let i = 0; i < 8; i++) {
    const a = -PI * 0.75 + (i / 7) * PI * 1.5;
    const base = grp(body, Math.sin(a) * 0.45, 1.8, Math.cos(a) * 0.45); base.rotation.y = a;
    const segs: THREE.Group[] = []; let p: THREE.Object3D = base;
    for (let s = 0; s < NSEG; s++) {
      const g = grp(p, 0, s === 0 ? 0 : SL, 0);
      const r0 = 0.25 - s * 0.03, r1 = r0 - 0.03;
      const pb = new PB().add(new THREE.CylinderGeometry(r1, r0, SL + 0.06, 14, 3), i % 2 ? SCALE : SCALE2, [0, SL / 2, 0]).add(new THREE.CylinderGeometry(r1 * 0.75, r0 * 0.75, SL + 0.04, 10, 1, false, -0.9, 1.8), BELLY, [0, SL / 2, 0.06]).add(sph(r0, 12, 10), i % 2 ? SCALE : SCALE2);
      pb.aim(cone(0.05, 0.16, 4), SPINE, [0, SL * 0.5, -r0 * 0.9], [0, 0.4, -1]);
      pb.build(g); segs.push(g); p = g;
    }
    // kepala naga: tengkorak + moncong + rahang bawah (membuka) + tanduk + sirip pipi + mata
    const hg = grp(p, 0, SL, 0); hg.rotation.x = 1.25;
    const hp = new PB().add(sph(0.22, 16, 12), SCALE2, [0, 0.05, 0], Z, [1, 0.8, 1.15]).add(sph(0.15, 14, 10), SCALE, [0, 0.07, 0.24], Z, [1, 0.6, 1.5]).add(box(0.2, 0.06, 0.36), SCALE, [0, 0.0, 0.32], [0.05, 0, 0]);
    for (const s of [-1, 1]) {
      hp.add(sph(0.045, 10, 8), EYE, [s * 0.13, 0.13, 0.12], Z, [1, 0.6, 1], "glow").add(box(0.1, 0.02, 0.05), SCALE, [s * 0.12, 0.17, 0.12], [0, 0, s * 0.3]);
      hp.add(taper([[s * 0.1, 0.15, -0.05], [s * 0.15, 0.25, -0.25], [s * 0.14, 0.3, -0.45]], 0.04, 0.006, 10, 6), HORN);
      hp.add(plate([[0, 0], [0.16, 0.08], [0.14, -0.06]], 0.01, 0.003), SPINE, [s * 0.18, 0.02, -0.02], [0, s * PI / 2, 0]);
      for (let k = 0; k < 3; k++) hp.add(cone(0.014, 0.06, 4), 0xffffff, [s * 0.07, -0.03, 0.2 + k * 0.1], [PI, 0, 0]);
      hp.add(sph(0.016, 6, 5), 0x0a0a0a, [s * 0.05, 0.06, 0.5]);
    }
    hp.add(box(0.16, 0.02, 0.32), MOUTH, [0, -0.04, 0.3]).build(hg);
    const jaw = grp(hg, 0, -0.04, 0.05);
    { const jp = new PB().add(box(0.18, 0.05, 0.4), SCALE, [0, -0.03, 0.2]).add(box(0.14, 0.012, 0.36), MOUTH, [0, 0.0, 0.2]); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) jp.add(cone(0.012, 0.05, 4), 0xffffff, [s * 0.06, 0.03, 0.12 + k * 0.1]); jp.add(taper([[0, 0.0, 0.3], [0, -0.04, 0.48], [0.03, -0.02, 0.58]], 0.012, 0.003, 6, 4), 0xff4060).build(jaw); }
    necks.push({ segs, jaw, a, ph: i * 0.9 });
  }
  const tails = grp(body, 0, 0.35, -1.0);
  { const pb = new PB(); for (let i = 0; i < 8; i++) { const a = PI + (i / 7 - 0.5) * 1.8; pb.add(taper([[0, 0, 0], [Math.sin(a) * 0.9, -0.2, Math.cos(a) * 0.5 - 0.6], [Math.sin(a) * 1.6 + 0.2, -0.3, Math.cos(a) * 1.1 - 1.2], [Math.sin(a) * 2.2, -0.3, Math.cos(a) * 1.4 - 1.6]], 0.22, 0.03, 16, 8), i % 2 ? SCALE : SCALE2); pb.aim(cone(0.06, 0.25, 4), SPINE, [Math.sin(a) * 2.2, -0.25, Math.cos(a) * 1.4 - 1.6], [Math.sin(a), 0.2, Math.cos(a)]); } pb.build(tails); }
  const am = aura(root, 0xa02a2a, 4.5, 2.2);
  outline(root, 140);
  const cast = caster(), move = mover();
  return { root, scale: 1.5, update(e, t, dt) {
    move(e, dt); const ct = cast(e, dt), b = busy(e);
    root.position.y = e.y;
    body.position.y = Math.sin(t * 1.6) * 0.04; body.rotation.y = Math.sin(t * 0.5) * 0.06;
    necks.forEach((n, i) => {
      // liukan ular: gelombang merambat dari pangkal ke kepala; saat menyerang leher melecut ke depan bergantian
      const strike = b ? Math.max(0, Math.sin(ct * 4.5 - i * 0.7)) : 0;
      n.segs.forEach((g, s) => {
        const w = Math.sin(t * 1.8 - s * 0.9 + n.ph);
        g.rotation.x = ease(g.rotation.x, (s === 0 ? 0.25 : 0.12) + w * 0.18 + strike * (s < 2 ? 0.35 : 0.2), 9, dt);
        g.rotation.z = ease(g.rotation.z, Math.cos(t * 1.4 - s * 0.8 + n.ph) * 0.16, 8, dt);
      });
      n.jaw.rotation.x = ease(n.jaw.rotation.x, 0.08 + strike * 0.75 + Math.max(0, Math.sin(t * 0.9 + i)) * 0.12, 14, dt);
    });
    tails.rotation.y = Math.sin(t * 1.2) * 0.2; tails.rotation.x = Math.sin(t * 0.9) * 0.05;
    am.opacity = b ? 0.25 + Math.sin(t * 6) * 0.06 : 0.06;
  } };
}
// ══════════════════════════════ ARENA LATIHAN: ENKIDU ══════════════════════════════
/** Enkidu — senjata hidup dari tanah liat para dewa, sahabat Gilgamesh. Sesuai gambar referensi: rambut hijau sangat panjang
 *  (sampai lutut), mata ungu, jubah putih panjang berlengan lebar terbelah di samping, tali hitam menyilang berujung emas,
 *  celana abu-abu, bertelanjang kaki. Elemen: TANAH/ALAM (Dendro) — rantai suci, tanaman tumbuh, tangan berubah bilah tulang,
 *  dan saat Enuma Elish tubuhnya larut menjadi rantai. */
export function enkiduHD(): BossRig {
  // REVISI Gym Mode: tunik putih TANPA LENGAN berlis emas, sabuk tali emas berkepang, rambut hijau pastel sepinggang, mata emas.
  const SKIN = 0xf6e2d4, HAIR = 0xa8e6bc, HAIR2 = 0x72c69a, ROBE = 0xf4f2f6, ROBE2 = 0xdedae6, PANTS = 0xf0eef4, CORD = 0xe0a83a, GOLD = 0xf2b640, EYE = 0xffc23a;
  const CHAIN = 0xf5c04a, GLOW = 0x10b981, BONE = 0xc9b48a;
  const r = human({ skin: SKIN, top: ROBE, arm: SKIN, hand: SKIN, leg: PANTS, boot: SKIN, w: 0.95 }, 0.165);
  // jubah: badan panjang sampai betis, terbelah di samping, kerah tinggi berlapis
  const tp = new PB()
    .add(lathe([[0.15, 0.56], [0.19, 0.42], [0.2, 0.2], [0.2, 0.0]], 30), ROBE, Z, Z, [1.05, 1, 0.86])
    .add(lathe([[0.072, 0.66], [0.095, 0.6], [0.11, 0.55]], 22), ROBE2, Z, Z, [1, 1, 0.92])
    .add(sph(0.012, 8, 6), 0xffffff, [0, 0.55, 0.11])
    // lis emas rumit di kerah & lubang lengan + sabuk tali emas berkepang tebal di pinggang
    .add(tor(0.1, 0.012, TAU, 22), GOLD, [0, 0.6, 0], [PI / 2, 0, 0], [1, 0.9, 1])
    .add(tor(0.075, 0.01, TAU, 14), GOLD, [0.17, 0.44, 0], [0, 0, PI / 2]).add(tor(0.075, 0.01, TAU, 14), GOLD, [-0.17, 0.44, 0], [0, 0, PI / 2]);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; tp.add(sph(0.026, 6, 5), i % 2 ? CORD : GOLD, [Math.cos(a) * 0.205, 0.03 + (i % 2) * 0.012, Math.sin(a) * 0.18]); }
  tp.add(taper([[0.05, 0.03, 0.18], [0.07, -0.18, 0.21], [0.06, -0.38, 0.22]], 0.014, 0.01, 8, 5), CORD).add(taper([[0.02, 0.03, 0.19], [0.0, -0.22, 0.22], [-0.01, -0.42, 0.23]], 0.014, 0.01, 8, 5), CORD)
    .add(sph(0.03, 8, 6), GOLD, [0.06, -0.4, 0.22]).add(sph(0.03, 8, 6), GOLD, [-0.01, -0.44, 0.23]);
  // tali hitam menyilang dari leher ke pinggang & berujung bandul emas (seperti gambar)
  tp.add(taper([[0.06, 0.6, 0.08], [0.04, 0.35, 0.17], [-0.02, 0.0, 0.2], [-0.03, -0.18, 0.2]], 0.008, 0.008, 12, 5), CORD)
    .add(taper([[-0.07, 0.6, 0.08], [-0.05, 0.3, 0.17], [-0.04, 0.0, 0.2]], 0.008, 0.008, 10, 5), CORD)
    .add(cone(0.014, 0.05, 6), GOLD, [-0.03, -0.21, 0.2], [PI, 0, 0]);
  tp.build(r.torso);
  const skirt = new PB()
    .add(lathe([[0.2, 0.06], [0.24, -0.25], [0.28, -0.55], [0.3, -0.72]], 30, 0.25, PI - 0.5), ROBE, Z, Z, [1, 1, 0.9])
    .add(lathe([[0.2, 0.06], [0.24, -0.25], [0.28, -0.55], [0.3, -0.72]], 30, PI + 0.25, PI - 0.5), ROBE, Z, Z, [1, 1, 0.9])
    .add(lathe([[0.19, 0.06], [0.23, -0.25], [0.27, -0.55], [0.29, -0.7]], 30, PI - 0.25, 0.5), ROBE2, Z, Z, [1, 1, 0.9])
    .add(taper([[-0.03, 0.0, 0.2], [-0.035, -0.4, 0.24], [-0.04, -0.62, 0.27]], 0.008, 0.008, 10, 5), CORD)
    .add(cone(0.018, 0.07, 6), GOLD, [-0.04, -0.67, 0.27], [PI, 0, 0]);
  skirt.build(r.hips);
  // lengan jubah lebar menjuntai (lonceng) + ujung lengan
  // tanpa lengan: gelang emas di lengan atas
  for (const arm of [r.armL, r.armR]) new PB().add(tor(0.055, 0.01, TAU, 14), GOLD, [0, -0.12, 0], [PI / 2, 0, 0]).build(arm);
  // lis emas di keliman tunik
  new PB().add(tor(0.3, 0.012, TAU, 30), GOLD, [0, -0.71, 0], [PI / 2, 0, 0], [1, 0.9, 1]).build(r.hips);
  // rune Sumeria & mata rantai emas mengorbit di kedua pergelangan
  const wristRunes = [r.handL, r.handR].map((h) => { const g = grp(h, 0, 0.04, 0); const pb = new PB(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; pb.add(i % 2 ? tor(0.022, 0.006, TAU, 8) : box(0.022, 0.03, 0.006), i % 2 ? GOLD : GLOW, [Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12], [0, -a, 0], 1, i % 2 ? undefined : "glow"); } pb.build(g); return g; });
  // kepala: wajah lembut bermata ungu + rambut hijau sangat panjang
  head(r, SKIN, HAIR, EYE, { female: true, sharp: 0.35, noCap: true, lip: 0xd8a8a0 });
  const hb = new PB();
  longHair(hb, HAIR, HAIR2, { len: 1.3, bangs: 8, back: 13, wave: 0.035, part: true });
  hb.build(r.head);
  // BILAH TULANG: tangan berubah wujud jadi bilah tulang melengkung (sembunyi, muncul saat menebas / menangkis)
  const bladeOf = (hand: THREE.Object3D) => {
    const g = grp(hand, 0, -0.04, 0);
    const pb = new PB().add(taper([[0, 0, 0], [0.03, -0.35, 0.04], [0.02, -0.75, 0.12], [-0.04, -1.05, 0.24]], 0.06, 0.006, 18, 6), BONE, Z, Z, [1, 1, 0.45]);
    for (let i = 0; i < 5; i++) pb.add(cone(0.025, 0.12, 4), BONE, [0.045, -0.2 - i * 0.17, 0.02 + i * 0.035], [0, 0, -0.9 - i * 0.05]);
    pb.add(taper([[0, 0, 0], [0.03, -0.35, 0.04], [0.02, -0.75, 0.12], [-0.04, -1.05, 0.24]], 0.07, 0.012, 18, 6), GLOW, Z, Z, [1.25, 1, 0.55], "glow");
    pb.build(g); g.visible = false; return g;
  };
  const bladeR = bladeOf(r.handR), bladeL = bladeOf(r.handL);
  // rantai suci mengorbit (keluar dari lengan & punggung) — tanda elemen rantai
  const orbit = grp(r.root, 0, 1.15, 0);
  {
    const pb = new PB();
    for (let c = 0; c < 2; c++) for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU, rr = 1.0 + c * 0.25, y = Math.sin(a * 2 + c) * 0.25 + (c - 0.5) * 0.4;
      pb.add(tor(0.034, 0.009, TAU, 10), CHAIN, [Math.cos(a) * rr, y, Math.sin(a) * rr], [i % 2 ? PI / 2 : 0, -a, 0]);
    }
    pb.build(orbit);
  }
  // wujud rantai (Enuma Elish): spiral rantai raksasa membungkus tubuh
  const chainForm = grp(r.root, 0, 0, 0);
  {
    const pb = new PB();
    for (let i = 0; i < 70; i++) { const u = i / 70, a = u * TAU * 5, rr = 0.55 - u * 0.25; pb.add(tor(0.09, 0.024, TAU, 10), CHAIN, [Math.cos(a) * rr, 0.1 + u * 2.4, Math.sin(a) * rr], [i % 2 ? PI / 2 : 0, -a, 0.3]); }
    pb.add(cyl(0.3, 0.12, 2.6, 16), GLOW, [0, 1.3, 0], Z, 1, "glow");
    pb.build(chainForm);
  }
  chainForm.visible = false;
  const am = aura(r.root, 0x9dffb0, 3.4, 1.2);
  const ground = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.5, 40), new THREE.MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  ground.rotation.x = -PI / 2; ground.position.y = 0.03; r.root.add(ground);
  outline(r.root, 150);
  const move = mover();
  // ENKIDU tanpa sepatu → tutup sepatu animeBody dengan warna kulit (sudah di-set boot: SKIN)
  void plate; void box;
  let ct = 0, lastK = -2;
  return {
    root: r.root, scale: ENKIDU_SCALE,
    update(e, t, dt) {
      const V = enkiduView, m = move(e, dt);
      r.root.position.y = e.y;
      if (V.k !== lastK) { ct = 0; lastK = V.k; } else ct += dt;
      // REVISI: peta 12 skill → pose (1/3/4 portal tanah, 2 pedang kembar, 5 Aegis, 6 berlutut, 7–11 rantai, 12 Enuma Elish)
      const k0 = V.on ? V.k : -1;
      const k = k0 === 1 || k0 === 3 || k0 === 4 ? 1 : k0 === 2 ? 3 : k0 === 5 ? 4 : k0 === 12 ? 5 : k0 >= 7 && k0 <= 11 ? 2 : k0 === 6 ? 6 : -1;
      walk(r, k === 5 || k === 6 ? 0 : m, e.anim * 6, dt, k === 3 || k === 4 ? 0.8 : 0);
      const idle = Math.sin(t * 1.4) * 0.05, swg = Math.sin(r.st.ph) * Math.min(1, r.st.m);
      // idle: lengan kanan terulur santai ke samping (pose gambar), kiri menggantung
      let rx = -0.15 + swg * 0.3 + idle, rz = -0.75, lx = -0.1 - swg * 0.3, lz = 0.12, tw = 0, lean = 0, kk = 8;
      if (V.dummy) { rz = -1.15; rx = -0.35; }
      if ((k as number) === 0) { const u = sm(ct / 0.4), f = ct > 0.45 ? sm((ct - 0.45) / 0.15) : 0; rx = -1.3; rz = 0.4 + 1.4 * u - 2.0 * f; lx = -0.3; tw = 0.6 * u - 0.9 * f; kk = 18; }
      else if (k === 1) { const p = Math.sin(t * 5) * 0.1; rx = -2.4 + p; lx = -2.4 - p; rz = 0.6; lz = -0.6; lean = -0.15; kk = 12; }
      else if (k === 2) { rx = -1.6; rz = 0.25; lx = -1.6; lz = -0.25; tw = Math.sin(t * 8) * 0.12; lean = 0.15; kk = 16; }
      else if (k === 3) { const ph = (ct % 0.42) / 0.42, side = Math.floor(ct / 0.42) % 2 ? 1 : -1, w = ph < 0.6 ? sm(ph / 0.6) : 1 - sm((ph - 0.6) / 0.4);
        if (side > 0) { rx = -1.9 + 0.8 * w; rz = 1.3 - 2.0 * w; lx = -0.6; lz = -0.4; } else { lx = -1.9 + 0.8 * w; lz = -1.3 + 2.0 * w; rx = -0.6; rz = 0.4; }
        tw = side * (0.7 - 1.3 * w); lean = 0.25; kk = 26; }
      else if (k === 4) { rx = -1.45; rz = 0.4; lx = -1.45; lz = -0.4; lean = 0.1; kk = 18; }
      else if (k === 5) { rx = -2.9; rz = 0.5; lx = -2.9; lz = -0.5; lean = -0.2; kk = 8; }
      else if (k === 6) { rx = -0.9; rz = 0.1; lx = -0.9; lz = -0.1; lean = 0.55; kk = 8; }
      r.lift.position.y = ease(r.lift.position.y, k === 6 ? -0.42 : 0, 8, dt);
      wristRunes.forEach((w, i) => { w.rotation.y += dt * (i ? 2.2 : -2.2) * (k >= 0 ? 2.5 : 1); });
      arms(r, dt, rx, rz, lx, lz, kk);
      r.st.tw = ease(r.st.tw, tw, 12, dt); r.torso.rotation.y = r.st.tw;
      r.st.lean = ease(r.st.lean, lean, 10, dt);
      r.head.rotation.y = ease(r.head.rotation.y, -r.st.tw * 0.5 + Math.sin(t * 0.4) * 0.1, 6, dt);
      const blade = k === 3 || k === 4 || V.guard > 0;
      bladeR.visible = bladeL.visible = blade;
      // Enuma Elish: tubuh larut menjadi rantai
      const f = V.form;
      chainForm.visible = f > 0.05; chainForm.scale.set(1 + f * 0.6, 0.4 + f * 1.4, 1 + f * 0.6); chainForm.rotation.y += dt * (2 + f * 9);
      r.lift.visible = f < 0.85; r.lift.scale.setScalar(1 - f * 0.4);
      orbit.visible = !V.dummy || k >= 0; orbit.rotation.y += dt * (k === 2 ? 5 : 1.2); orbit.scale.setScalar(k === 2 ? 1.35 : 1);
      am.opacity = V.vuln > 0 ? 0.05 : k >= 0 ? 0.32 + Math.sin(t * 7) * 0.07 : 0.14;
      (ground.material as THREE.MeshBasicMaterial).opacity = k === 1 ? 0.45 + Math.sin(t * 9) * 0.1 : V.guard > 0 ? 0.35 : 0.08;
      ground.scale.setScalar(1 + (k === 1 ? Math.sin(ct * 4) * 0.2 + 0.6 : 0));
    },
  };
}
const ENKIDU_SCALE = 1.25;