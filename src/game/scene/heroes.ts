// FILE: src/game/scene/heroes.ts  (hapus SEMUA isi file lama, lalu tempel seluruh isi ini)
// FILE: src/game/scene/heroes.ts  (salin SELURUH isi di bawah ini, ganti total isi file src/game/scene/heroes.ts)
// Procedural low-poly hero rigs. Each hero is built from merged primitives and posed in code.
import * as THREE from "three";
import { animeBody, animeFace, animeSkull, cloth, capsule, lathe, plate, ring as hring, taper } from "./heroKit";
import { ARTHUR_E, ENKIDU, FIRMAN, FIRMAN_SHADOW, GHOST, GIL_EA_SK, GIL_F, GIL_M, GIL_Q, GIL_T, HERC, XBAL, gilQPhase, gilTPhase } from "../rules";
import { goldAuraMaterial, merodachHD, treasureBuilders, treasureGeometries } from "./treasury";
/** Durasi pengisian ulti Firman (pose tangan menunjuk). */
const FIRMAN_Q_AIM = FIRMAN.q.aim;
const FIRMAN_SHADOW_BLINK = FIRMAN_SHADOW.blink.delay;
import type { Game } from "../engine";
import { clashPlayableEa } from "./clashPlayable";
import { addRukkhaSkull, FIRMAN_SHADOW_STYLE, FIRMAN_STYLE } from "./rukkhaFace";
import { buildSkinned, boneChain, chainWeights, grad, gradTube, Spring, type SkinPart } from "./skinRig";
import { PB, mats, box, cone, crystal, cyl, gem, glowSprite, oct, outline, shard, sph, tor, tube, type Kind, type V3 } from "./builders";
import { buildShadowCoat, buildShadowHood } from "./shadowCoat";

const PI = Math.PI;
const TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const R = (i: number) => {
  const v = Math.sin(i * 127.1 + 3.7) * 43758.5453;
  return v - Math.floor(v);
};
const ease = (k: number) => 1 - (1 - k) * (1 - k);

export interface Anim {
  walk: number;
  mv: number;
  /** attack progress 0..1, or -1 when idle */
  k: number;
  step: number;
  t: number;
  dt: number;
  cast: number;
  /** REVISI Kekasih: 0..1 pose berpelukan (Firman × Rukkhadevata). */
  hug?: number;
  /** REVISI Kekasih: serangan bersama (Firman memakai pedang hitam). */
  duo?: boolean;
}
export type Emit = (c: number, x: number, y: number, z: number, n: number, sp: number, grav?: number, life?: number, size?: number) => void;
export interface HeroView {
  root: THREE.Group;
  update(g: Game, a: Anim, emit: Emit): void;
}
/** REVISI v27: rig tiap hero (kunci = root rig) → pose kerja/duduk/tidur di kota Uruk */
export const RIG_OF = new WeakMap<THREE.Object3D, Rig>();
export interface Rig {
  root: THREE.Group;
  body: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
}
function grp(parent: THREE.Object3D, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function makeRig(scale: number): Rig {
  const root = new THREE.Group();
  const body = grp(root);
  body.scale.setScalar(scale);
  const hips = grp(body, 0, 0.92, 0);
  const torso = grp(hips);
  const head = grp(torso, 0, 0.62, 0); head.name = "hero-head";
  const rig: Rig = { root, body, hips, torso, head, armL: grp(torso, 0.2, 0.44, 0), armR: grp(torso, -0.2, 0.44, 0), legL: grp(hips, 0.08, 0, 0), legR: grp(hips, -0.08, 0, 0) };
  rig.legL.name = "hero-legL"; rig.legR.name = "hero-legR";
  RIG_OF.set(root, rig);
  return rig;
}
interface Look {
  skin: number;
  leg: number;
  boot: number;
  arm: number;
  hand: number;
  torso: number;
  eye: number;
  w?: number;
}
/** Build face details (eyes, brows, mouth) without the ink outline so the face stays clean. */
let faceMat: THREE.Material | null = null;
function buildFace(pb: PB, parent: THREE.Object3D) {
  const grp = pb.build(parent);
  faceMat ??= mats().lit.clone();
  grp.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.material === mats().lit) m.material = faceMat!;
  });
}
/** REVISI v48 — WAJAH TAJAM ala model Gilgamesh (mata almond tajam berlapis, bulu mata tebal miring, hidung kerucut,
 *  bibir tipis + senyum sinis) yang BISA BERKEDIP: kelompok mata terbuka & kelopak terpejam dibangun terpisah lalu
 *  ditukar. `L` = warna mata sisi +X (mata KIRI karakter) bila beda (heterokromia wujud bayangan). */
interface EyeLook { eye: number; eye2: number; iris3: number; pupil: number; glow: boolean }
/** REVISI v66: `female` = versi wanita dari wajah tajam yang sama (dipakai Anastasya & Rukkhadevata): bentuk mata almond
 *  berlapis Gilgamesh/Firman tetap, tetapi bulu mata lebih tebal & lentik ke atas, alis tipis melengkung lembut, bibir
 *  kecil tanpa senyum sinis, rona pipi tipis. `lowZ` = geser kedalaman bibir (tengkorak berdagu ramping). */
function sharpFace(head: THREE.Object3D, o: { skin: number; lash: number; brow: number; lip: number; R: EyeLook; L?: EyeLook; female?: boolean; blush?: number; lowZ?: number }) {
  const RR = 0.155, zOn = (x: number, y: number, k = 0.985) => Math.sqrt(Math.max(0, RR * RR - x * x - y * y)) * k;
  const F = !!o.female, sharp = F ? 0.62 : 0.9, eh = (F ? 0.033 : 0.031) * (1 - sharp * 0.3), ew = 0.029;
  const base = new PB(), open = new PB(), shut = new PB();
  for (const s of [-1, 1]) {
    const E = s > 0 && o.L ? o.L : o.R;
    const x = s * 0.056, y = -0.006, z = zOn(x, y), ry = s * 0.36;
    open.add(sph(ew, 20, 14), 0xffffff, [x, y, z - 0.008], [0, ry, 0], [1, eh / ew, 0.3])
      .add(sph(0.021, 20, 14), E.eye, [x - s * 0.002, y - 0.002, z - 0.002], [0, ry, 0], [0.95, (eh / ew) * 1.05, 0.3])
      .add(sph(0.014, 16, 12), E.eye2, [x - s * 0.002, y - 0.012, z + 0.0005], [0, ry, 0], [1, 0.62, 0.25], E.glow ? "glow" : "lit")
      .add(sph(0.0205, 16, 12), E.iris3, [x - s * 0.002, y + 0.009, z - 0.0005], [0, ry, 0], [0.97, 0.55, 0.28])
      .add(sph(0.0105, 14, 10), E.pupil, [x - s * 0.002, y + 0.001, z + 0.001], [0, ry, 0], [0.9, 1.3, 0.25])
      .add(sph(0.0072, 10, 8), 0xffffff, [x + s * 0.009, y + 0.013, z + 0.003], Z, [1, 1, 0.4], "glow")
      .add(sph(0.0036, 8, 6), 0xffffff, [x - s * 0.01, y - 0.014, z + 0.003], Z, [1, 1, 0.4], "glow")
      .add(sph(0.0048, 8, 6), 0xffffff, [x - s * 0.006, y - 0.006, z + 0.0035], Z, [1, 1, 0.4], "glow")
      // bulu mata atas tebal & tajam, ujung luar meruncing; garis bawah tipis
      .add(box(0.066, F ? 0.011 : 0.009, 0.01), o.lash, [x - s * 0.001, y + eh * 0.95, z - 0.002], [0, ry, s * (-0.14 + sharp * 0.18)])
      .add(box(0.026, 0.008, 0.009), o.lash, [x + s * 0.034, y + eh * (F ? 0.95 : 0.8), z - 0.01], [0, ry, s * (F ? -0.62 : -0.35)])
      .add(box(0.04, 0.004, 0.006), o.lash, [x + s * 0.004, y - eh * 0.95, z - 0.004], [0, ry, s * 0.08]);
    // wanita: sayap bulu mata lentik di sudut luar + kilau lembut tambahan
    if (F) open.add(box(0.018, 0.006, 0.008), o.lash, [x + s * 0.044, y + eh * 1.25, z - 0.014], [0, ry, s * -0.95]);
    // kelopak terpejam: kulit menutup bola mata + garis bulu mata melengkung turun
    shut.add(sph(ew * 1.1, 20, 14), o.skin, [x, y, z - 0.006], [0, ry, 0], [1, (eh / ew) * 1.12, 0.36])
      .add(box(0.062, 0.007, 0.009), o.lash, [x, y - eh * 0.12, z + 0.003], [0, ry, s * 0.05])
      .add(box(0.022, 0.006, 0.008), o.lash, [x + s * 0.033, y - eh * 0.02, z - 0.006], [0, ry, s * -0.45]);
    // alis tegas menukik ke dalam (sama seperti Gilgamesh) — wanita: tipis & melengkung lembut
    if (F) base.add(box(0.046, 0.0055, 0.007), o.brow, [x + s * 0.004, y + 0.064, zOn(x, 0.06) - 0.002], [0, ry, s * -0.06])
      .add(box(0.016, 0.005, 0.007), o.brow, [x + s * 0.029, y + 0.058, zOn(x + s * 0.029, 0.058) - 0.004], [0, ry, s * -0.42]);
    else base.add(box(0.05, 0.01, 0.008), o.brow, [x + s * 0.002, y + 0.062 - sharp * 0.008, zOn(x, 0.06) - 0.002], [0, ry, s * (0.06 + sharp * 0.22)]);
    if (F && (o.blush ?? 0) > 0) base.add(sph(0.016, 12, 8), 0xf7c3c3, [s * 0.072, -0.042, zOn(s * 0.072, -0.042) - 0.004], [0, s * 0.45, 0], [1.3, 0.5, 0.25]);
  }
  const lz = o.lowZ ?? 0;
  if (F) {
    base.aim(cone(0.0065, 0.019, 8), 0xe8b4a0, [0, -0.038, zOn(0, -0.038) + 0.003 + lz * 0.4], [0, -1, 0.5])
      .add(box(0.019, 0.004, 0.006), o.lip, [0, -0.082, zOn(0, -0.082, 0.95) + 0.01 + lz])
      .add(box(0.012, 0.0032, 0.005), 0xf0a8ac, [0, -0.0875, zOn(0, -0.0875, 0.95) + 0.009 + lz]);
  } else base.aim(cone(0.008, 0.024, 8), 0xd9a48c, [0, -0.04, zOn(0, -0.04) + 0.004], [0, -1, 0.5])
    .add(box(0.026, 0.0045, 0.006), o.lip, [0, -0.083, zOn(0, -0.083, 0.95) + 0.01])
    .add(box(0.012, 0.004, 0.006), o.lip, [0.017, -0.079, 0.137], [0, 0.3, 0.45]); // sudut senyum sinis
  const gb = base.build(head), go = open.build(head), gs = shut.build(head);
  for (const gg of [gb, go, gs]) gg.traverse((m) => { const me = m as THREE.Mesh; if (me.isMesh && me.material === mats().lit) me.material = (faceMat ??= mats().lit.clone()); });
  gs.traverse((m) => (m.userData["noOutline"] = true)); // kelopak tanpa garis tinta (tidak tampak seperti lingkaran)
  if (F) gb.traverse((m) => (m.userData["noOutline"] = true)); // wanita: alis tipis, hidung, bibir & rona tanpa garis tinta tebal
  gs.visible = false;
  let vis = true, op = true;
  const sync = () => { gb.visible = vis; go.visible = vis && op; gs.visible = vis && !op; };
  return { setBlink(v: boolean) { op = v; sync(); }, setVisible(v: boolean) { vis = v; sync(); } };
}
/** Ring of crystal blades hanging from a hem. */
function hem(pb: PB, n: number, r: number, y: number, color: number, len: number, w: number, kind: Kind, a0 = 0, a1 = TAU, tilt = 0.2) {
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / Math.max(n - 1, 1);
    pb.aim(shard(w, len * (0.7 + R(i) * 0.6)), color, [Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(a) * Math.sin(tilt), -Math.cos(tilt), Math.cos(a) * Math.sin(tilt)], 1, kind);
  }
}
function walkPose(r: Rig, a: Anim, legs = 0.7, arms = 0.5) {
  const sw = Math.sin(a.walk) * a.mv;
  r.legL.rotation.x = sw * legs;
  r.legR.rotation.x = -sw * legs;
  r.armL.rotation.set(-sw * arms, 0, 0.1);
  r.armR.rotation.set(sw * arms, 0, -0.1);
  r.torso.rotation.set(a.mv * 0.08, 0, 0);
  r.body.position.y = Math.sin(a.t * 2) * 0.012 + Math.abs(Math.cos(a.walk)) * a.mv * 0.04;
  r.body.rotation.set(0, 0, 0);
  r.head.rotation.set(0, 0, 0);
}

// ================================================================ Anastasya (Cryo)
const LANCE_TIP = 3.45;
const LANCE_S = 0.72;
/** Volumetric ice lance along +Y: grip at the origin, tip at y = 3.45. Shared with the ultimate's falling lances. */
export function addLance(lp: PB) {
  // REVISI tombak (sesuai referensi): GLAIVE es panjang — bilah lebar bermata satu bergerigi di ujung (+Y),
  // pangkal bilah berkait-kait kristal bercabang ke belakang, gagang kristal ramping, garpu tiga cabang berkait di pantat.
  const GLW = 0xf4fbff, ICE = 0xcfeeff, MID = 0xdff3ff;
  // gagang
  lp.add(cyl(0.032, 0.032, 2.7, 8), MID, [0, -0.05, 0], Z, 1, "glow")
    .add(cyl(0.05, 0.045, 2.5, 8), ICE, [0, -0.05, 0], Z, 1, "ice");
  for (const y of [-0.9, -0.3, 0.35]) lp.add(tor(0.055, 0.014, TAU, 10), GLW, [0, y, 0], [PI / 2, 0, 0], 1, "glow").aim(crystal(0.02, 0.1, 4, 0.3), GLW, [0, y, 0.04], [0.2, 0.4, 1], 1, "glow");
  // bilah lebar bermata satu (bidang XY), punggung lurus di x<0, mata melengkung di x>0, ujung runcing di y=3.45
  // REVISI: mata tombak PADAT & BERVOLUME (bukan pelat pipih) — kristal es 6 sisi tebal berlapis:
  // cangkang es luar → lapisan cahaya → inti putih, ujung runcing penuh di y≈3.45. Dipakai juga oleh tombak ulti.
  const BL0 = 1.05, BLEN = 2.42, BW = 0.25, BB = 0.26;
  lp.aim(crystal(BW, BLEN, 6, BB, 0.62), ICE, [0, BL0, 0], [0, 1, 0], 1, "ice")
    .aim(crystal(BW * 0.7, BLEN * 0.97, 6, BB, 0.7), GLW, [0, BL0 + 0.02, 0], [0, 1, 0], 1, "glow")
    .aim(crystal(BW * 0.3, BLEN * 0.94, 4, BB, 1), 0xffffff, [0, BL0 + 0.04, 0], [0, 1, 0], 1, "glow")
    // rusuk tengah menonjol di kedua muka bilah (kesan kristal pejal)
    .aim(crystal(0.05, BLEN * 0.8, 4, 0.3, 1), MID, [0, BL0 + 0.05, 0.045], [0, 1, 0], 1, "glow")
    .aim(crystal(0.05, BLEN * 0.8, 4, 0.3, 1), MID, [0, BL0 + 0.05, -0.045], [0, 1, 0], 1, "glow");
  // gerigi kristal pejal di KEDUA mata bilah, mengikuti siluet
  for (let i = 0; i < 6; i++) {
    const u = 0.34 + (i / 6) * 0.48, w = BW * (1 - (u - BB) / (1 - BB)) * 0.98, y = BL0 + u * BLEN;
    for (const sd of [-1, 1]) lp.aim(crystal(0.032, 0.17 - i * 0.018, 5, 0.25, 0.7), GLW, [sd * w, y, 0], [sd, 0.85, 0], 1, "glow");
  }
  // pangkal bilah: kait-kait bercabang ke belakang & ke samping (seperti tanduk es)
  for (const sd of [-1, 1]) {
    lp.aim(crystal(0.07, 0.62, 4, 0.22, 0.4), ICE, [sd * 0.06, 1.05, 0], [sd, -0.55, 0], 1, "ice")
      .aim(crystal(0.03, 0.6, 4, 0.22, 0.4), GLW, [sd * 0.06, 1.05, 0.01], [sd, -0.55, 0], 1, "glow")
      .aim(crystal(0.04, 0.32, 4, 0.25, 0.4), GLW, [sd * 0.36, 0.86, 0], [sd * 0.3, 1, 0], 1, "glow")
      .aim(crystal(0.05, 0.45, 4, 0.22, 0.4), ICE, [sd * 0.05, 1.12, 0], [sd, 0.35, 0], 1, "ice")
      .aim(crystal(0.025, 0.2, 4, 0.25, 0.4), GLW, [sd * 0.3, 1.2, 0], [sd * 0.4, -1, 0], 1, "glow")
      .aim(crystal(0.03, 0.26, 4, 0.25, 0.4), MID, [sd * 0.02, 0.92, sd * 0.04], [0, -0.6, sd], 1, "glow");
  }
  lp.add(gem(0.08, 0.26), 0x7fb8ff, [0, 1.12, 0.04], Z, 1, "glow")
    .add(tor(0.17, 0.016, TAU, 24), GLW, [0, 1.0, 0], [PI / 2, 0, 0], 1, "glow")
    .add(tor(0.32, 0.012, TAU, 32), GLW, [0, 1.05, 0], [PI / 2 - 0.5, 0.35, 0], 1, "glow");
  // pantat: garpu tiga cabang berkait
  lp.aim(crystal(0.06, 0.7, 4, 0.22, 0.45), ICE, [0, -1.25, 0], [0, -1, 0], 1, "ice")
    .aim(crystal(0.028, 0.68, 4, 0.22, 0.45), GLW, [0, -1.25, 0.008], [0, -1, 0], 1, "glow");
  for (const sd of [-1, 1]) {
    lp.aim(crystal(0.045, 0.5, 4, 0.22, 0.45), ICE, [sd * 0.04, -1.3, 0], [sd * 0.55, -1, 0], 1, "ice")
      .aim(crystal(0.02, 0.48, 4, 0.22, 0.45), GLW, [sd * 0.04, -1.3, 0.008], [sd * 0.55, -1, 0], 1, "glow")
      .aim(crystal(0.025, 0.18, 4, 0.25, 0.45), GLW, [sd * 0.2, -1.58, 0], [sd, 0.3, 0], 1, "glow")
      .aim(crystal(0.03, 0.3, 4, 0.25, 0.45), MID, [sd * 0.05, -1.15, 0], [sd, -0.2, 0], 1, "glow");
  }
  lp.add(gem(0.05, 0.15), 0x7fb8ff, [0, -1.25, 0.02], Z, 1, "glow");
  return lp;
}
const STAR_DIRS: V3[] = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
/** Kristal salju 6 lengan (lambang elemen Cryo — bukan bintang/heksagram). */
function star(pb: PB, p: V3, up: number, side: number, color: number, w = 0.03, down = side) {
  pb.aim(crystal(w, up, 6, 0.2), color, p, [0, 1, 0], 1, "glow").aim(crystal(w, down, 6, 0.2), color, p, [0, -1, 0], 1, "glow");
  for (const d of STAR_DIRS) pb.aim(crystal(w * 0.8, side, 6, 0.2), color, p, d, 1, "glow");
}
/** Bintang pipih 4 sudut (ornamen pita, jubah, emblem). */
function star4(r: number, d = 0.008) {
  const k = r * 0.32;
  return plate([[0, r], [k, k], [r, 0], [k, -k], [0, -r], [-k, -k], [-r, 0], [-k, k]], d, 0.002);
}
const DOWN = new THREE.Vector3(0, -1, 0);
const _v = new THREE.Vector3();
const _w = new THREE.Vector3();
/** Point an arm (rest pose hanging down) at a torso-space target. */
function reach(arm: THREE.Group, x: number, y: number, z: number) {
  _v.set(x - arm.position.x, y - arm.position.y, z - arm.position.z);
  if (_v.lengthSq() < 1e-8) return;
  _v.normalize();
  arm.quaternion.setFromUnitVectors(DOWN, _v);
}
const sm = (a: number, b: number, k: number) => {
  const t = Math.min(1, Math.max(0, (k - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

function anastasya(): HeroView {
  const r = makeRig(1.03); // tinggi wanita: sedikit di bawah patokan pria (Gilgamesh/Arthur)
  const SK = 0xffe9df, HAIR = 0xd6d9ee, HAIR2 = 0xbcc0de, WH = 0xf7f9ff, BL = 0x3f63d6, LB = 0xa9d0ff, ICE = 0xcfeeff, GOLD = 0xf0d48a, GLW = 0xf4fbff;

  // ===== Anastasya HD: tubuh & wajah anime halus (leher terlihat), telinga runcing, mata biru es
  // REVISI v66: tubuh ANATOMI NATURAL tanpa bola sendi (seperti Rukkhadevata/Firman) — bahu landai menyatu, lengan &
  //  kaki dari profil putar yang menyambung mulus (tidak ada bulatan di bahu, siku, lutut)
  animeBody(r, { skin: SK, top: WH, arm: SK, hand: WH, leg: WH, boot: WH, female: true, w: 0.95, jointed: true, natural: true });
  new PB()
    .add(hring(0.047, 0.008), BL, [0, 0.5, 0], [PI / 2, 0, 0])
    .add(gem(0.018, 0.05), GOLD, [0, 0.47, 0.05], Z, 1, "glow")
    .add(lathe([[0.112, 0.36], [0.135, 0.41], [0.128, 0.44]], 26, -1.2, 2.4), SK, [0, 0, 0.004], Z, [1, 1, 0.74])
    .build(r.torso);
  for (const leg of [r.legL, r.legR]) new PB().add(gem(0.022, 0.07), 0x7fb8ff, [0, -0.8, 0.05], Z, 1, "glow").add(hring(0.05, 0.007), LB, [0, -0.76, 0], [PI / 2, 0, 0]).build(leg);
  for (const arm of [r.armL, r.armR]) new PB().add(new THREE.CylinderGeometry(0.04, 0.034, 0.28, 16), WH, [0, -0.45, 0]).add(hring(0.04, 0.007), LB, [0, -0.32, 0], [PI / 2, 0, 0]).build(arm);
  // REVISI v66: tengkorak & WAJAH seperti model Gilgamesh/Firman (dagu 0.93, mata almond tajam berlapis) versi wanita + kedip
  const hd = animeSkull(new PB(), SK, true, 0.93);
  for (const s of [-1, 1]) hd.add(gem(0.012, 0.07), 0x9fd0ff, [s * 0.165, -0.1, 0.0], Z, 1, "glow");
  const anaFace = sharpFace(r.head, { skin: SK, lash: 0x2a2f5a, brow: HAIR2, lip: 0xd88f95, female: true, blush: 1, R: { eye: 0x3f73e8, eye2: 0xa9d6ff, iris3: 0x1c3a9a, pupil: 0x0c1640, glow: true } });
  let aBlinkT = 2.6, aBlinkOn = 0;
  // rambut perak panjang bergelombang (helai halus, bukan kristal)
  // REVISI v66: tempurung rambut digeser ke belakang — dulu menonjol DI DEPAN dahi sehingga menutupi bulu mata & alis
  hd.add(sph(0.172, 26, 18), HAIR, [0, 0.026, -0.04], Z, [1.02, 0.96, 1.0]);
  const lock = (pts: V3[], r0: number, c = HAIR) => hd.add(taper(pts, r0, 0.006, 18, 10), c);
  // poni menyamping tipis — berhenti di atas mata agar wajah cantiknya terlihat
  for (let i = 0; i < 7; i++) { const u = (i - 3) / 3; lock([[u * 0.1, 0.15, 0.11], [u * 0.125 + 0.02, 0.1, 0.158], [u * 0.15 + 0.035, 0.045 - Math.abs(u) * 0.05, 0.166]], 0.024, i % 2 ? HAIR2 : HAIR); }
  for (const sd of [-1, 1]) {
    lock([[sd * 0.13, 0.06, 0.07], [sd * 0.17, -0.12, 0.09], [sd * 0.15, -0.34, 0.1], [sd * 0.17, -0.55, 0.07]], 0.034);
    lock([[sd * 0.15, 0.04, 0.0], [sd * 0.2, -0.2, -0.02], [sd * 0.17, -0.45, -0.03], [sd * 0.21, -0.7, -0.05]], 0.032, HAIR2);
  }
  // rambut belakang bergelombang sampai pinggang (di bawah sanggul), tidak menutupi pita
  for (let i = 0; i < 7; i++) {
    const a = PI + (i - 3) * 0.3, sx = Math.sin(a), cz = Math.cos(a), L = 0.62 + (1 - Math.abs(i - 3) / 3) * 0.12, wv = (i % 2 ? 1 : -1) * 0.025;
    lock([[sx * 0.12, -0.02, cz * 0.12 - 0.02], [sx * 0.19 + wv, -0.2, cz * 0.19 - 0.05], [sx * 0.2 - wv, -0.42, cz * 0.2 - 0.07], [sx * 0.21 + wv, -L, cz * 0.19 - 0.08]], 0.05, i % 2 ? HAIR2 : HAIR);
  }
  // sanggul kepang mahkota (crown braid) melingkari belakang kepala + sanggul bulat
  for (let i = 0; i < 14; i++) {
    const a = PI * 0.35 + (i / 13) * PI * 1.3, y = 0.07 + Math.sin(i * 1.7) * 0.004;
    hd.add(sph(0.034, 12, 9), i % 2 ? HAIR2 : HAIR, [Math.sin(a) * 0.168, y, Math.cos(a) * 0.168 - 0.02], [0, a, (i % 2 ? 0.5 : -0.5)], [1, 0.75, 1.25]);
  }
  hd.add(sph(0.085, 18, 14), HAIR, [0, 0.0, -0.19], Z, [1.15, 1, 0.85]);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; hd.add(sph(0.03, 10, 8), i % 2 ? HAIR2 : HAIR, [Math.cos(a) * 0.06, Math.sin(a) * 0.06, -0.24], [0, 0, a], [1.3, 0.7, 0.8]); }
  // anting kristal panjang
  for (const s2 of [-1, 1]) hd.add(cyl(0.003, 0.003, 0.08, 4), GOLD, [s2 * 0.165, -0.06, 0.0], Z, 1, "glow").aim(crystal(0.018, 0.09, 5, 0.3), 0x9fd0ff, [s2 * 0.165, -0.1, 0.0], [0, -1, 0], 1, "glow");
  hd.build(r.head);
  // ===== PITA PANJANG biru tua di belakang kepala (sesuai desain): dua simpul besar + dua ekor pita panjang sampai bawah
  const NAVY_R = 0x1c2a6b, NAVY_R2 = 0x2f43a0;
  const ribbon = grp(r.head, 0, -0.04, -0.25);
  const rbp = new PB();
  for (const sd of [-1, 1]) {
    rbp.add(sph(0.075, 16, 12), NAVY_R, [sd * 0.09, 0.025, 0], [0, 0, sd * 0.45], [1.25, 0.62, 0.32])
      .add(hring(0.06, 0.012, TAU, 24), NAVY_R2, [sd * 0.09, 0.025, -0.012], [0, 0, sd * 0.45], [1.25, 0.65, 1])
      .add(box(0.05, 0.004, 0.01), 0x9fd0ff, [sd * 0.1, 0.03, -0.026], [0, 0, sd * 0.45], 1, "glow");
  }
  rbp.add(sph(0.034, 12, 10), NAVY_R2, Z, Z, [1, 1.2, 0.7]).add(oct(0.022), 0x9fd0ff, [0, 0, -0.025], Z, 1, "glow").add(star4(0.03), 0xdff3ff, [0, 0, -0.03], Z, 1, "glow");
  rbp.build(ribbon);
  const tails: THREE.Group[] = [];
  for (const sd of [-1, 1]) {
    const tg = grp(ribbon, sd * 0.03, -0.02, 0);
    new PB()
      .add(cloth(0.06, 0.1, 1.28, -0.012, 0, 4, 14), NAVY_R, [0, 0, 0])
      .add(cloth(0.012, 0.016, 1.26, -0.012, 0, 2, 14), 0x6d95ff, [0, -0.01, -0.006], Z, 1, "glow")
      .aim(shard(0.05, 0.1, 0.2), NAVY_R, [0.025, -1.27, -0.03], [0.2, -1, 0])
      .aim(shard(0.05, 0.1, 0.2), NAVY_R, [-0.025, -1.27, -0.03], [-0.2, -1, 0])
      .add(star4(0.035), 0xdff3ff, [0, -0.85, -0.03], Z, 1, "glow")
      .build(tg);
    tg.rotation.set(0.12, 0, sd * 0.06);
    tails.push(tg);
  }

  // REVISI tiara (sesuai referensi): diadem kristal BIRU di depan kepala — pita filigri berlengkung, 7 bintang salju kristal,
  // bintang tengah paling tinggi dengan duri tegak, permata biru tua di tiap bintang.
  const tiara = new PB().add(tor(0.152, 0.009, TAU, 28), 0x8fb4ff, [0, 0.14, -0.02], [PI / 2, 0, 0], 1, "glow");
  for (let i = 0; i < 7; i++) {
    const a = -1.5 + (i / 6) * 3.0, f = Math.cos(a), cx = Math.sin(a) * 0.155, cz = Math.cos(a) * 0.155 - 0.02, h = 0.035 + f * f * 0.07;
    const main = i === 3, sz = main ? 0.06 : 0.032 + f * 0.012;
    tiara.add(star4(sz, 0.01), main ? 0xbfe2ff : 0x8fb4ff, [cx, 0.15 + h, cz], [0, a, 0], 1, "glow")
      .add(star4(sz * 0.62, 0.012), 0x5a86e8, [cx * 1.01, 0.15 + h, cz + Math.cos(a) * 0.003], [0, a, PI / 4], 1, "glow")
      .add(gem(sz * 0.28, sz * 0.6), 0x2f58c8, [cx * 1.03, 0.15 + h, cz + Math.cos(a) * 0.006], [0, a, 0], 1, "glow");
    // tiang filigri dari pita ke bintang
    tiara.aim(crystal(0.008, h, 4, 0.3), 0x9cc4ff, [cx, 0.14, cz], [Math.sin(a) * 0.15, 1, Math.cos(a) * 0.15], 1, "glow");
    if (main) tiara.aim(crystal(0.022, 0.16, 6, 0.25), 0xd8eeff, [cx, 0.21, cz], [0, 1, 0.12], 1, "glow").aim(crystal(0.012, 0.07, 5, 0.3), 0xd8eeff, [cx, 0.13, cz + 0.01], [0, -1, 0.2], 1, "glow");
    if (i < 6) {
      // lengkung filigri di antara bintang
      const a2 = a + 0.25, mx = Math.sin(a2) * 0.158, mz = Math.cos(a2) * 0.158 - 0.02;
      tiara.add(taper([[cx, 0.15 + h * 0.6, cz], [mx, 0.16 + h * 0.35, mz], [Math.sin(a + 0.5) * 0.155, 0.15 + h * 0.5, Math.cos(a + 0.5) * 0.155 - 0.02]], 0.006, 0.004, 10, 5), 0x9cc4ff, Z, Z, 1, "glow")
        .aim(crystal(0.012, 0.035 + f * 0.02, 4, 0.3), 0xa8d2ff, [mx, 0.16 + h * 0.35, mz], [Math.sin(a2) * 0.3, 1, Math.cos(a2) * 0.3], 1, "glow");
    }
  }
  const baseParts: THREE.Object3D[] = [tiara.build(r.head)];
  baseParts.push(
    new PB()
      .add(gem(0.05, 0.12), 0x6d95ff, [0, 0.4, 0.115], Z, 1, "glow")
      .add(box(0.03, 0.22, 0.01), BL, [0, 0.24, 0.112])
      .build(r.torso),
  );
  for (const arm of [r.armL, r.armR]) baseParts.push(new PB().add(sph(0.088, 8, 6), BL, [0, -0.13, 0], Z, [1, 1.25, 1]).add(tor(0.058, 0.014, TAU, 8), WH, [0, -0.25, 0], [PI / 2, 0, 0]).build(arm));
  // ===== HD gaun: bulu putih di bahu terbuka, lengan gembung biru tua berbulu, sarung tangan panjang berhias es
  const FUR = 0xffffff, FUR2 = 0xe6eefc, NAVY = 0x22348f;
  const dress = new PB();
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU, back = Math.cos(a) < 0;
    dress.add(sph(0.034, 10, 8), i % 2 ? FUR : FUR2, [Math.sin(a) * 0.15, 0.41 + (back ? 0.01 : -0.01), Math.cos(a) * 0.11], Z, [1.1, 0.8, 0.9]);
  }
  dress.add(gem(0.03, 0.08), 0x9fd0ff, [0, 0.47, 0.06], Z, 1, "glow").add(hring(0.03, 0.006), GOLD, [0, 0.47, 0.055]);
  for (let i = 0; i < 4; i++) dress.add(oct(0.012), 0xdff3ff, [0, 0.33 - i * 0.07, 0.112], Z, 1, "glow");
  baseParts.push(dress.build(r.torso));
  for (const arm of [r.armL, r.armR]) {
    const ap = new PB()
      .add(sph(0.098, 14, 10), NAVY, [0, -0.1, 0], Z, [1.05, 1.3, 1.05])
      .add(hring(0.075, 0.022, TAU, 22), FUR, [0, -0.2, 0], [PI / 2, 0, 0])
      .add(hring(0.07, 0.016, TAU, 22), FUR2, [0, 0.0, 0], [PI / 2, 0, 0])
      .add(new THREE.CylinderGeometry(0.043, 0.036, 0.36, 16), WH, [0, -0.44, 0])
      .add(hring(0.04, 0.006), 0x9fd0ff, [0, -0.52, 0], [PI / 2, 0, 0], 1, "glow")
      .aim(crystal(0.014, 0.08, 4, 0.3), 0xbfe0ff, [0, -0.38, 0.042], [0, -1, 0.15], 1, "glow");
    for (let i = 0; i < 3; i++) ap.aim(crystal(0.02, 0.09, 4, 0.3), 0x6d95ff, [Math.sin(i * 2.1) * 0.09, -0.24, Math.cos(i * 2.1) * 0.09], [Math.sin(i * 2.1), -1, Math.cos(i * 2.1)], 1, "glow");
    baseParts.push(ap.build(arm));
  }
  const sb = new PB()
    .add(tube(0.125, 0.36, 0.98, 0.95, 16), WH, [0, -0.5, 0])
    .add(tube(0.118, 0.33, 0.9, 1.15, 16), LB, [0, -0.47, 0])
    .add(cyl(0.12, 0.21, 0.32, 10), 0x8eb0f2, [0, -0.17, 0])
    .add(tor(0.07, 0.012, 2.6, 10), GOLD, [0.19, -0.45, 0.21], [0, 0.5, 0.3])
    .add(tor(0.07, 0.012, 2.6, 10), GOLD, [-0.19, -0.45, 0.21], [0, -0.5, 2.6]);
  for (let i = 0; i < 10; i++) {
    const a = 0.6 + ((TAU - 1.2) * i) / 9;
    sb.petal(crystal(0.07, 0.2 + R(i) * 0.14, 4, 0.3, 0.35), i % 2 ? LB : 0x7fa6ff, [Math.sin(a) * 0.35, -0.97, Math.cos(a) * 0.35], a, 0.14);
  }
  // rok berlapis: panel luar biru tua terbuka di depan + pola wajik di panel tengah + tepi kristal es
  sb.add(tube(0.13, 0.4, 1.0, 1.9, 22), NAVY, [0, -0.51, 0])
    .add(lathe([[0.402, -0.99], [0.41, -1.02]], 30, 0.95, TAU - 1.9), GOLD);
  for (let i = 0; i < 6; i++) {
    const y = -0.25 - i * 0.13, rr = 0.125 + (0.36 - 0.125) * ((-y) / 0.98) + 0.012;
    sb.add(gem(0.03, 0.07, 0.3), i % 2 ? NAVY : 0x9fd0ff, [0, y, rr], Z, 1, i % 2 ? "lit" : "glow");
  }
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    sb.add(gem(0.022, 0.06, 0.3), 0xdff3ff, [Math.sin(a) * 0.37, -0.93, Math.cos(a) * 0.37], [0, a, 0], 1, "glow");
  }
  const skirtBase = sb.build(r.hips);
  baseParts.push(skirtBase);
  // sepatu hak putih berpita
  for (const leg of [r.legL, r.legR]) baseParts.push(new PB().add(sph(0.026, 10, 8), WH, [0, -0.8, 0.055], Z, [1.4, 0.8, 0.6]).add(oct(0.012), 0x9fd0ff, [0, -0.8, 0.07], Z, 1, "glow").add(cyl(0.012, 0.008, 0.08, 6), WH, [0, -0.91, -0.04]).build(leg));

  const eParts: THREE.Object3D[] = [];
  const SLIT = 0.32;
  const ge = new PB()
    .add(tube(0.118, 0.43, 1.02, 0.75, 18), WH, [0, -0.53, 0], [0, SLIT, 0])
    .add(tube(0.126, 0.56, 1.1, 0.55, 18), ICE, [0, -0.57, 0], [0, SLIT, 0], 1, "ice")
    .add(cyl(0.122, 0.13, 0.07, 10), 0xbcdcff, [0, -0.02, 0], Z, [1, 1, 0.78], "glow");
  for (let i = 0; i < 9; i++) {
    const a = SLIT + 0.7 + ((TAU - 1.4) * i) / 8;
    ge.petal(crystal(0.1, 0.5 + R(i + 3) * 0.2, 4, 0.25, 0.3), 0xdcefff, [Math.sin(a) * 0.3, -0.5, Math.cos(a) * 0.3], a, 0.42, "ice");
  }
  for (let i = 0; i < 13; i++) {
    const a = SLIT + 0.6 + ((TAU - 1.2) * i) / 12;
    const back = Math.max(0, 1 - Math.abs(a - SLIT - PI) / PI);
    const len = 0.38 + R(i) * 0.25 + back * back * 1.25;
    const tilt = 0.4 + back * 0.72;
    const pos: V3 = [Math.sin(a) * 0.44, -1.0, Math.cos(a) * 0.44];
    ge.petal(crystal(0.075, len, 4, 0.22, 0.38), 0xeef8ff, pos, a, tilt, "glow").petal(crystal(0.14, len * 1.16, 4, 0.22, 0.3), ICE, [pos[0], -0.97, pos[2]], a, tilt, "ice");
  }
  for (let i = 0; i < 6; i++) {
    const a = SLIT + 1 + i * 0.85, y = -0.3 - R(i + 11) * 0.55, rr = 0.118 + ((0.43 - 0.118) * (-y - 0.02)) / 1.02 + 0.012;
    star(ge, [Math.sin(a) * rr, y, Math.cos(a) * rr], 0.07, 0.04, GLW, 0.014);
  }
  const gown = ge.build(r.hips);
  eParts.push(gown);
  const te = new PB();
  star(te, [0, 0.36, 0.125], 0.11, 0.08, 0xbfe0ff, 0.022);
  for (const s of [-1, 1]) {
    te.petal(crystal(0.07, 0.85, 4, 0.3, 0.2), ICE, [s * 0.19, 0.42, -0.07], PI - s * 0.5, 0.75, "ice")
      .petal(crystal(0.035, 0.6, 4, 0.3, 0.3), GLW, [s * 0.19, 0.42, -0.07], PI - s * 0.5, 0.75, "glow")
      .petal(crystal(0.05, 0.5, 4, 0.3, 0.2), ICE, [s * 0.2, 0.4, -0.04], PI - s * 1.1, 0.55, "ice");
  }
  eParts.push(te.build(r.torso));
  const chestGlow = glowSprite(0x9fd4ff, 0.9, 0.5);
  chestGlow.position.set(0, 0.3, 0);
  r.torso.add(chestGlow);
  eParts.push(chestGlow);
  for (const arm of [r.armL, r.armR])
    eParts.push(
      new PB()
        .add(cyl(0.05, 0.035, 0.42, 7), ICE, [0, -0.37, 0], Z, 1, "ice")
        .add(tor(0.05, 0.01, TAU, 10), GLW, [0, -0.17, 0], [PI / 2, 0, 0], 1, "glow")
        .add(tor(0.042, 0.009, TAU, 10), GLW, [0, -0.53, 0], [PI / 2, 0, 0], 1, "glow")
        .aim(crystal(0.018, 0.08, 5, 0.3), GLW, [0, -0.53, 0.04], [0, 0.3, 1], 1, "glow")
        .build(arm),
    );

  // REVISI MAHKOTA SUNGGUHAN (sesuai foto): CINCIN mahkota es BUNDAR melingkari kepala (bukan tempelan pipih),
  //  · pita lingkar kristal berlapis 3 + permata biru melingkar
  //  · 18 menara kristal berdiri di sepanjang lingkar — tertinggi di depan & dua "tanduk" bercabang di samping, rendah di belakang
  //  · ornamen depan: tombak kristal tegak + bintang 4 sudut + permata besar
  //  · lingkaran halo es tipis melayang di atas mahkota
  const cr = new PB();
  const gemB = 0x6fb8ff, CR = 0.188;
  cr.add(tor(CR, 0.017, TAU, 48), ICE, Z, [PI / 2, 0, 0], 1, "ice")
    .add(tor(CR + 0.006, 0.006, TAU, 48), GLW, [0, 0.022, 0], [PI / 2, 0, 0], 1, "glow")
    .add(tor(CR + 0.002, 0.006, TAU, 48), GLW, [0, -0.02, 0], [PI / 2, 0, 0], 1, "glow");
  const NS = 18;
  for (let i = 0; i < NS; i++) {
    const a = (i / NS) * TAU, fr = Math.max(0, Math.cos(a)), sdk = Math.pow(Math.abs(Math.sin(a)), 6);
    const h = 0.07 + fr * fr * 0.2 + sdk * 0.16 + (i % 2 ? 0 : 0.035);
    const px = Math.sin(a) * CR, pz = Math.cos(a) * CR, out = 0.22 + sdk * 0.2;
    cr.aim(crystal(0.03, h, 4, 0.22, 0.55), ICE, [px, 0.012, pz], [Math.sin(a) * out, 1, Math.cos(a) * out], 1, "ice")
      .aim(crystal(0.013, h * 0.96, 4, 0.22, 0.6), GLW, [px * 1.01, 0.014, pz * 1.01], [Math.sin(a) * out, 1, Math.cos(a) * out], 1, "glow");
    if (i % 3 === 1) cr.add(gem(0.014, 0.034), gemB, [Math.sin(a) * (CR + 0.014), 0, Math.cos(a) * (CR + 0.014)], [0, a, 0], 1, "glow");
  }
  // tanduk samping bercabang (seperti ranting es)
  for (const sd of [-1, 1]) {
    const bx = sd * CR;
    cr.aim(crystal(0.028, 0.2, 4, 0.22, 0.6), ICE, [bx, 0.1, 0], [sd * 0.9, 1, -0.1], 1, "ice")
      .aim(crystal(0.012, 0.19, 4, 0.22, 0.6), GLW, [bx, 0.1, 0.004], [sd * 0.9, 1, -0.1], 1, "glow")
      .aim(crystal(0.022, 0.14, 4, 0.22, 0.6), ICE, [bx * 1.12, 0.06, -0.03], [sd, 0.45, -0.2], 1, "ice");
  }
  // ornamen depan
  const FZ = CR + 0.012;
  cr.aim(crystal(0.05, 0.36, 4, 0.22, 0.5), ICE, [0, 0.01, FZ], [0, 1, 0.12], 1, "ice")
    .aim(crystal(0.022, 0.35, 4, 0.22, 0.5), GLW, [0, 0.012, FZ + 0.006], [0, 1, 0.12], 1, "glow")
    .aim(crystal(0.03, 0.09, 4, 0.22, 0.5), ICE, [0, 0.0, FZ], [0, -1, 0.1], 1, "ice")
    .add(star4(0.06, 0.012), 0xdff3ff, [0, 0.07, FZ + 0.012], [0, 0, PI / 4], 1, "glow")
    .add(gem(0.03, 0.08), gemB, [0, 0.07, FZ + 0.02], Z, 1, "glow");
  for (const sd of [-1, 1]) cr.aim(crystal(0.022, 0.16, 4, 0.22, 0.5), GLW, [sd * 0.03, 0.05, FZ], [sd * 0.7, 0.8, 0.1], 1, "glow");
  // halo es melayang
  const halo = new PB().add(tor(CR * 1.18, 0.006, TAU, 48), GLW, Z, [PI / 2, 0, 0], 1, "glow").add(tor(CR * 1.05, 0.003, TAU, 48), 0xbfe6ff, [0, 0.01, 0], [PI / 2, 0, 0], 1, "glow");
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; halo.aim(crystal(0.012, 0.05, 4, 0.3), GLW, [Math.sin(a) * CR * 1.18, 0, Math.cos(a) * CR * 1.18], [0, 1, 0], 1, "glow"); }
  const crown = grp(r.head, 0, 0.115, -0.018);
  crown.rotation.x = -0.12; // sedikit miring ke belakang, duduk di puncak kepala
  cr.build(crown);
  const haloG = grp(crown, 0, 0.3, 0);
  halo.build(haloG);
  const crownGlow = glowSprite(0xbfe6ff, 1.2, 0.45);
  crownGlow.position.set(0, 0.16, 0.05);
  crown.add(crownGlow);
  eParts.push(crown);
  // REVISI mode E dipercantik (sesuai gambar): bahu kristal, kerah es berkilau, jubah-cadar es transparan di punggung,
  // sabuk biru-emas & rumbai kristal biru di lapisan gaun.
  const ex = new PB();
  for (const sd of [-1, 1]) {
    ex.petal(crystal(0.09, 0.22, 5, 0.3, 0.45), ICE, [sd * 0.2, 0.47, 0], sd > 0 ? PI / 2 : -PI / 2, 1.2, "ice")
      .petal(crystal(0.05, 0.3, 5, 0.3, 0.45), GLW, [sd * 0.22, 0.46, 0.0], sd > 0 ? PI / 2 : -PI / 2, 1.35, "glow")
      .add(gem(0.022, 0.06), gemB, [sd * 0.2, 0.5, 0.06], Z, 1, "glow");
  }
  for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.32; ex.aim(crystal(0.018, 0.1, 4, 0.3), GLW, [Math.sin(a) * 0.12, 0.56, Math.cos(a) * 0.1], [Math.sin(a) * 0.5, 1, Math.cos(a) * 0.4], 1, "glow"); }
  ex.add(tor(0.132, 0.012, TAU, 28), BL, [0, 0.02, 0], [PI / 2, 0, 0]).add(tor(0.134, 0.004, TAU, 28), GOLD, [0, 0.04, 0], [PI / 2, 0, 0], 1, "glow").add(gem(0.03, 0.07), gemB, [0, 0.03, 0.135], Z, 1, "glow");
  eParts.push(ex.build(r.torso));
  const veil = new PB();
  for (let i = 0; i < 9; i++) { const a = PI + (i - 4) * 0.2, len = 1.0 + (1 - Math.abs(i - 4) / 4) * 0.45; veil.petal(crystal(0.11, len, 4, 0.18, 0.18), i % 2 ? 0xe6f4ff : 0xcfe6ff, [Math.sin(a) * 0.14, 0.45, Math.cos(a) * 0.12 - 0.02], a, 0.18 + Math.abs(i - 4) * 0.04, "ice"); }
  const veilG = veil.build(r.torso);
  eParts.push(veilG);
  const hemB = new PB();
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; hemB.petal(crystal(0.06, 0.32 + R(i + 40) * 0.18, 4, 0.25, 0.3), i % 2 ? LB : 0x7fb0ff, [Math.sin(a) * 0.36, -0.82, Math.cos(a) * 0.36], a, 0.5, "glow"); }
  eParts.push(hemB.build(r.hips));

  const hold = grp(r.torso);
  hold.rotation.order = "YXZ";
  const lance = addLance(new PB()).build(hold);
  lance.scale.setScalar(LANCE_S);
  const lanceGlow = glowSprite(0xbfe6ff, 2.4, 0.6);
  lanceGlow.position.set(0, 1.7, 0);
  lance.add(lanceGlow);
  eParts.push(hold);
  const cur = { x: -0.34, y: -0.06, z: 0.1, yaw: 0.3, pitch: PI / 2 + 0.28, roll: 0, grip: 0.45 };

  const bow = grp(r.body);
  const bp = new PB().add(tor(0.55, 0.022, 2.2, 14), 0xbfe4ff, Z, [0, 0, -1.1], 1, "glow").add(gem(0.05, 0.2), 0x6d95ff, [0.55, 0, 0], Z, 1, "glow").add(cyl(0.004, 0.004, 0.98, 3), 0xffffff, [0.25, 0, 0], Z, 1, "glow");
  for (const s of [-1, 1]) bp.aim(crystal(0.035, 0.28, 5, 0.25), GLW, [Math.cos(1.1) * 0.55, s * Math.sin(1.1) * 0.55, 0], [-0.3, s, 0], 1, "glow").aim(crystal(0.03, 0.2, 5, 0.25), ICE, [0.5, s * 0.2, 0], [1, s * 0.8, 0], 1, "glow");
  const bowMesh = bp.build(bow);
  bowMesh.rotation.y = -PI / 2;
  baseParts.push(bow);
  const ring = grp(bow, 0, 0, 0.75);
  const rp = new PB().add(tor(0.5, 0.02, TAU, 24), GLW, Z, Z, 1, "glow").add(tor(0.34, 0.012, TAU, 20), ICE, Z, Z, 1, "glow");
  for (let i = 0; i < 6; i++) rp.aim(crystal(0.04, 0.3, 5, 0.25), GLW, [Math.cos(i * 1.047) * 0.5, Math.sin(i * 1.047) * 0.5, 0], [Math.cos(i * 1.047), Math.sin(i * 1.047), 0], 1, "glow");
  rp.build(ring);

  return {
    root: r.root,
    update(g, a, emit) {
      const h = g.heroes[0];
      const fly = (h?.eT ?? 0) > 0;
      for (const o of baseParts) o.visible = !fly;
      for (const o of eParts) o.visible = fly;
      walkPose(r, a, fly ? 0 : 0.6, fly ? 0 : 0.4);
      // REVISI v66: kedip mata alami
      aBlinkT -= Math.max(a.dt, 0); if (aBlinkT <= 0) { aBlinkOn = 0.12; aBlinkT = 2.6 + Math.random() * 3; if (Math.random() < 0.2) aBlinkT = 0.28; }
      if (aBlinkOn > 0) aBlinkOn -= a.dt;
      anaFace.setBlink(!(aBlinkOn > 0 || (a.hug ?? 0) > 0.6));
      const p = g.p;
      // pita panjang berkibar (lebih ke belakang saat mode es karena gaunnya lebih lebar)
      tails.forEach((tg, i) => {
        const sd = i ? 1 : -1;
        tg.rotation.set((fly ? 0.32 : 0.14) + a.mv * 0.38 + Math.sin(a.t * 2.1 + i) * 0.04, 0, sd * 0.07 + Math.sin(a.t * 1.6 + i * 2) * 0.035);
      });
      if (fly) {
        r.legL.rotation.x = 0.06;
        r.legR.rotation.x = 0.3;
        r.body.position.y = Math.sin(a.t * 2.2) * 0.08;
        gown.rotation.x = 0.1 + a.mv * 0.3 + Math.sin(a.t * 1.7) * 0.04;
        gown.rotation.z = Math.sin(a.t * 1.3) * 0.03;
        crown.rotation.y = Math.sin(a.t * 0.7) * 0.03;
        haloG.rotation.y = a.t * 0.6;
        haloG.position.y = 0.3 + Math.sin(a.t * 1.5) * 0.02;
        veilG.rotation.x = 0.08 + a.mv * 0.25 + Math.sin(a.t * 1.9) * 0.04;
        const pulse = 1 + Math.sin(a.t * 3) * 0.12;
        crownGlow.scale.setScalar(1.25 * pulse);
        lanceGlow.scale.setScalar(2.4 * pulse);

        let x = -0.34, y = -0.06, z = 0.1, yaw = 0.3, pitch = PI / 2 + 0.28 + Math.sin(a.t * 1.6) * 0.04, roll = 0, grip = 0.45;
        let twist = 0, lean = 0, lift = 0, two = 0, spin = false, fast = false, reachL = false;
        const k = a.k;
        lance.visible = true;
        if (k >= 0) {
          if (a.step === 0) {
            const w = sm(0, 0.18, k), e = sm(0.18, 0.38, k), f = e * (1 - sm(0.72, 1, k)), back = w * (1 - e);
            x = -0.27 + 0.15 * f;
            y = 0.26;
            z = 0.05 - 0.2 * back + 0.47 * f;
            yaw = 0.04;
            pitch = PI / 2 + 0.03;
            grip = 0.5 + 0.5 * back - 1.3 * f;
            twist = -0.55 * back + 0.5 * f;
            lean = 0.22 * f;
            fast = k > 0.15 && k < 0.5;
          } else if (a.step === 1) {
            const e = sm(0.06, 0.55, k), rc = sm(0.78, 1, k);
            yaw = mix(-1.9 + 3.7 * e, 0.3, rc);
            pitch = PI / 2 + 0.12;
            grip = -0.5;
            x = -0.12 + Math.sin(yaw) * 0.2;
            y = 0.2;
            z = 0.12 + Math.cos(yaw) * 0.25;
            twist = mix(-0.7 + 1.4 * e, 0, rc);
            lean = 0.1;
            fast = k < 0.6;
          } else if (a.step === 2) {
            const e = ease(Math.min(k / 0.8, 1));
            x = -0.08;
            y = 0.3;
            z = 0.45;
            yaw = 0;
            pitch = 0.3;
            roll = -TAU * 2 * e;
            grip = 0.7;
            two = -0.16;
            lean = 0.08;
            spin = true;
            fast = k < 0.8;
          } else if (a.step === 3) {
            // gerakan 4: tebasan naik indah — tombak menyapu dari bawah ke atas, tubuh ikut terangkat
            const e = sm(0.04, 0.48, k), rc = sm(0.78, 1, k);
            x = -0.2;
            y = mix(mix(-0.08, 0.5, e), 0.2, rc);
            z = 0.3;
            yaw = 0.1;
            pitch = mix(mix(PI / 2 + 0.95, PI / 2 - 1.25, e), PI / 2 + 0.28, rc);
            grip = 0.15;
            two = -0.18;
            twist = mix(0.5 - 0.9 * e, 0, rc);
            lean = mix(0.22 - 0.42 * e, 0, rc);
            lift = Math.sin(Math.min(k / 0.7, 1) * PI) * 0.45;
            fast = k < 0.62;
          } else if (a.step === 5) {
            // gerakan 6: TERBANG ke langit, BUSUR ES RAKSASA — membidik KE BAWAH, tombak jadi anak panah lalu dilepas
            const up = sm(0, 0.2, k), draw = 0.57, rel = k >= draw, back = sm(0.2, draw, k);
            x = -0.05; y = 0.3; z = mix(0.25, -0.45, back); yaw = 0; pitch = PI / 2 + 0.85 * up; grip = 1.2;
            lance.visible = k < 0.22 || k > 0.9;
            reachL = up > 0.5;
            twist = rel ? mix(-0.3, 0, sm(draw, 1, k)) : -0.3 * back;
            // tubuh condong ke depan-bawah mengikuti arah bidikan busur
            lean = rel ? mix(0.75, 0, sm(draw + 0.1, 1, k)) : -0.25 * (1 - up) + 0.75 * up;
            lift = 0;
            fast = (!rel && k > 0.1) || k < 0.2;
          } else {
            const up = sm(0, 0.28, k), slam = sm(0.3, 0.46, k), rc = sm(0.84, 1, k);
            x = -0.2;
            y = mix(mix(0.2, 0.9, up), 0.12, slam);
            z = mix(-0.05, 0.5, slam);
            yaw = 0.02;
            pitch = mix(mix(PI / 2, -0.55, up), PI / 2 + 0.8, slam);
            grip = mix(0.3, -0.4, slam);
            two = -0.3;
            lift = Math.sin(Math.min(k / 0.5, 1) * PI) * 0.9;
            lean = (-0.25 * up * (1 - slam) + 0.5 * slam) * (1 - rc);
            fast = k > 0.28 && k < 0.6;
          }
        }
        const dt = Number.isFinite(a.dt) && a.dt > 0 ? a.dt : 0.016;
        const s = 1 - Math.exp(-26 * dt);
        cur.x += (x - cur.x) * s;
        cur.y += (y - cur.y) * s;
        cur.z += (z - cur.z) * s;
        cur.yaw += (yaw - cur.yaw) * s;
        cur.pitch += (pitch - cur.pitch) * s;
        cur.grip += (grip - cur.grip) * s;
        if (spin) cur.roll = roll;
        else {
          cur.roll -= Math.round(cur.roll / TAU) * TAU;
          cur.roll += (0 - cur.roll) * s;
        }
        hold.position.set(cur.x, cur.y, cur.z);
        hold.rotation.set(cur.pitch, cur.yaw, cur.roll);
        lance.position.y = -cur.grip * LANCE_S;
        r.torso.rotation.set(lean + a.mv * 0.1, twist, 0);
        r.body.position.y += lift;
        reach(r.armR, cur.x, cur.y, cur.z);
        if (reachL) {
          // memegang gagang busur es raksasa di depan dada
          reach(r.armL, 0.02, a.step === 5 ? 0.05 : 0.34, 0.85);
          reach(r.armR, cur.x, cur.y, cur.z - 0.1);
        } else if (two) {
          _w.set(0, two, 0).applyEuler(hold.rotation);
          reach(r.armL, cur.x + _w.x, cur.y + _w.y, cur.z + _w.z);
        } else r.armL.rotation.set(k >= 0 ? 0.5 : 0.12, 0, k >= 0 ? 0.75 : 0.5);
        if (fast) {
          hold.updateWorldMatrix(true, true);
          for (const ty of [LANCE_TIP, LANCE_TIP * 0.6]) {
            lance.localToWorld(_w.set(0, ty, 0));
            emit(Math.random() < 0.5 ? 6 : 0, _w.x, _w.y, _w.z, 2, 0.8, -1, 0.4, 0.26);
          }
        }
        if (Math.random() < 0.6) emit(6, p.x + (Math.random() - 0.5) * 3, p.y + 2.6 + Math.random(), p.z + (Math.random() - 0.5) * 3, 1, 0.3, -1.5, 1.6, 0.16);
        if (Math.random() < 0.3) emit(0, p.x + (Math.random() - 0.5), p.y + 0.3, p.z + (Math.random() - 0.5), 1, 0.6, 0.5, 0.9, 0.22);
      } else {
        const buff = (h?.qT ?? 0) > 0;
        ring.visible = buff;
        ring.rotation.z = a.t * 3;
        skirtBase.rotation.x = a.mv * 0.12;
        if (a.k >= 0) {
          const pull = a.k < 0.35 ? a.k / 0.35 : 0;
          r.armL.rotation.set(-PI / 2, 0, 0.25);
          r.armR.rotation.set(-PI / 2 + pull * 0.2, 0, -0.5 - pull * 0.6);
          r.torso.rotation.y = 0.45;
          bow.position.set(0.12, 1.34, 0.62);
          bow.rotation.set(0, 0, 0);
        } else {
          bow.position.set(0.34, 1.0, 0.18);
          bow.rotation.set(0.3, -0.5, 0.2);
        }
      }
    },
  };
}

// ================================================================ Rinnedottir (Holy Light)
function rinnedottir(): HeroView {
  const r = makeRig(1.03); // tinggi wanita: sedikit di bawah patokan pria (Gilgamesh/Arthur)
  const SK = 0xffe4d6, HAIR = 0xf6cf52, WH = 0xf4f1ee, NV = 0x1d1b3c, GOLD = 0xd8b45a, GG = 0xffcf45;
  // ===== Rinnedottir HD: rambut pirang panjang mengalir, gaun putih-emas, korset biru tua, jubah biru, ornamen cincin emas
  animeBody(r, { skin: SK, top: NV, arm: WH, hand: SK, leg: WH, boot: GOLD, female: true, w: 0.94 });
  const hd = animeSkull(new PB(), SK);
  hd.add(sph(0.168, 26, 18), HAIR, [0, 0.03, -0.018], Z, [1.02, 0.95, 1.04]);
  const lock = (pts: V3[], r0: number, c = HAIR) => hd.add(taper(pts, r0, 0.006, 16, 10), c);
  // poni tipis menyamping & helai pipi panjang
  for (let i = 0; i < 6; i++) { const u = (i - 2.5) / 2.5; lock([[u * 0.1, 0.14, 0.11], [u * 0.12, 0.08, 0.158], [u * 0.13 + 0.015, 0.01, 0.168]], 0.026, i % 2 ? 0xe9bd40 : HAIR); }
  for (const sd of [-1, 1]) { lock([[sd * 0.13, 0.06, 0.07], [sd * 0.16, -0.15, 0.09], [sd * 0.15, -0.42, 0.07], [sd * 0.13, -0.62, 0.05]], 0.032); lock([[sd * 0.14, 0.04, 0.02], [sd * 0.18, -0.2, 0.0], [sd * 0.18, -0.5, -0.02]], 0.03, 0xe9bd40); }
  // rambut belakang panjang sampai betis
  for (let i = 0; i < 9; i++) {
    const a = PI + (i - 4) * 0.24, sx = Math.sin(a), cz = Math.cos(a), L = 1.25 + (1 - Math.abs(i - 4) / 4) * 0.3;
    lock([[sx * 0.12, 0.08, cz * 0.12 - 0.02], [sx * 0.19, -0.2, cz * 0.19 - 0.06], [sx * 0.22, -0.7, cz * 0.22 - 0.12], [sx * 0.2, -L, cz * 0.2 - 0.18]], 0.06, i % 2 ? 0xe9bd40 : HAIR);
  }
  // ===== KERUDUNG KEPALA putih (sesuai gambar): tudung membungkus kepala, wajah terbuka, tepi emas + diadem emas di dahi
  const HOOD = 0xfbfaf6, HOOD2 = 0xe9e6df;
  const hoodProf: [number, number][] = [[0.0001, 0.245], [0.07, 0.24], [0.14, 0.205], [0.188, 0.14], [0.205, 0.05], [0.205, -0.05], [0.198, -0.14], [0.21, -0.2]];
  const HP0 = 1.05, HPL = TAU - 2.1;
  // HD: tudung 64 segmen, 3 lapis (luar putih, lapisan dalam krem bayangan, tepi depan dilipat tebal)
  hd.add(lathe(hoodProf, 64, HP0, HPL), HOOD, [0, 0, -0.012])
    .add(lathe(hoodProf.map(([x, y]) => [x * 0.96, y] as [number, number]), 64, HP0 + 0.02, HPL - 0.04), HOOD2, [0, -0.004, -0.014])
    .add(lathe(hoodProf.map(([x, y]) => [x * 0.93, y - 0.004] as [number, number]), 64, HP0 + 0.05, HPL - 0.1), 0xd8d2c6, [0, -0.006, -0.016]);
  // lipatan kain lembut di puncak & sisi tudung (garis lipatan memberi kesan kain asli)
  for (let i = 0; i < 7; i++) {
    const ph = HP0 + 0.35 + (i / 6) * (HPL - 0.7);
    const pts = hoodProf.slice(2, 7).map(([x, y]) => [x * Math.sin(ph) * 1.012, y, x * Math.cos(ph) * 1.012 - 0.012] as V3);
    hd.add(taper(pts, 0.007, 0.003, 14, 6), HOOD2);
  }
  // sulaman emas di tepi depan tudung: deretan wajik kecil + permata biru di kedua sisi pipi
  for (const ph of [HP0 + 0.03, HP0 + HPL - 0.03]) for (let i = 1; i < hoodProf.length - 1; i++) {
    const [x, y] = hoodProf[i]!;
    hd.add(oct(0.011), GOLD, [x * Math.sin(ph) * 1.03, y, x * Math.cos(ph) * 1.03 - 0.012], Z, [1, 1.4, 0.6]);
    if (i === 4) hd.add(gem(0.013, 0.03), 0x4a5cff, [x * Math.sin(ph) * 1.05, y, x * Math.cos(ph) * 1.05 - 0.012], Z, 1, "glow");
  }
  for (const ph of [HP0, HP0 + HPL]) hd.add(taper(hoodProf.slice(1).map(([x, y]) => [x * Math.sin(ph) * 1.01, y, x * Math.cos(ph) * 1.01 - 0.012] as V3), 0.009, 0.009, 14, 6), GOLD);
  hd.add(lathe([[0.206, -0.19], [0.214, -0.215]], 32, HP0, HPL), GOLD, [0, 0, -0.012]);
  // diadem: pita emas melintang di dahi + permata biru + mahkota matahari kecil
  hd.add(hring(0.176, 0.01, 2.0, 30), GOLD, [0, 0.105, 0.0], [-PI / 2 + 0.2, 0, PI / 2 - 1.0 + PI])
    .add(gem(0.03, 0.08), 0x4a5cff, [0, 0.135, 0.17], Z, 1, "glow").add(hring(0.028, 0.006), GOLD, [0, 0.135, 0.165]);
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.35; hd.aim(shard(0.016, i === 2 ? 0.1 : 0.06, 0.2), GG, [Math.sin(a) * 0.03, 0.16, 0.168], [Math.sin(a), Math.cos(a), 0.15], 1, "glow"); }
  for (const sd of [-1, 1]) hd.add(plate([[0, 0], [sd * 0.09, 0.05], [sd * 0.08, 0.0], [sd * 0.1, -0.03], [0, -0.015]], 0.008, 0.003), GOLD, [sd * 0.17, 0.12, -0.02], [0, sd * 0.5, 0]);
  hd.build(r.head);
  // cadar/veil kerudung yang jatuh ke punggung (rambut pirang tetap mengalir di bawahnya)
  const veil = grp(r.head, 0, -0.1, -0.2);
  new PB()
    .add(cloth(0.34, 0.5, 0.82, -0.07, -0.04, 10, 10), HOOD)
    .add(cloth(0.035, 0.035, 0.8, -0.07, -0.04, 2, 10), GOLD, [0.17, 0, -0.004], [0, 0, -0.1])
    .add(cloth(0.035, 0.035, 0.8, -0.07, -0.04, 2, 10), GOLD, [-0.17, 0, -0.004], [0, 0, 0.1])
    .add(hring(0.05, 0.007), GOLD, [0, -0.5, -0.06]).add(gem(0.024, 0.06), 0x4a5cff, [0, -0.5, -0.07], Z, 1, "glow")
    .build(veil);
  veil.rotation.x = 0.24;
  // HD: lapisan dalam cadar (krem) + jumbai emas di ujung cadar
  new PB()
    .add(cloth(0.32, 0.46, 0.78, -0.07, -0.04, 14, 14), HOOD2, [0, -0.01, 0.012])
    .add(cloth(0.5, 0.5, 0.03, -0.07, 0, 6, 1), GOLD, [0, -0.79, -0.05])
    .build(veil);
  for (let i = 0; i < 7; i++) new PB().add(gem(0.012, 0.05), GOLD, [(i - 3) * 0.07, -0.84, -0.055], Z, 1, "glow").build(veil);
  // kapelet tudung yang menutup bahu (bagian kerudung jatuh ke pundak), tepi emas berukir
  new PB()
    .add(lathe([[0.075, 0.5], [0.13, 0.47], [0.2, 0.41], [0.235, 0.33], [0.24, 0.29]], 48, 0.55, TAU - 1.1), HOOD, Z, Z, [1, 1, 0.82])
    .add(lathe([[0.072, 0.495], [0.125, 0.465], [0.195, 0.405], [0.228, 0.33], [0.232, 0.295]], 48, 0.58, TAU - 1.16), HOOD2, [0, -0.004, 0], Z, [1, 1, 0.8])
    .add(lathe([[0.238, 0.3], [0.245, 0.28]], 48, 0.55, TAU - 1.1), GOLD, Z, Z, [1, 1, 0.82])
    .build(r.torso);
  {
    const cap = new PB();
    for (let i = 0; i < 18; i++) { const a = 0.55 + 0.12 + (i / 17) * (TAU - 1.1 - 0.24); cap.add(oct(0.012), i % 3 ? GOLD : 0x4a5cff, [Math.sin(a) * 0.243, 0.305, Math.cos(a) * 0.243 * 0.82], Z, 1, i % 3 ? "lit" : "glow"); }
    cap.build(r.torso);
  }
  buildFace(animeFace(new PB(), { eye: 0x6a6fe0, eye2: 0xb8bcff, lash: 0x6a4a20, brow: 0xc69a3a, female: true, lip: 0xd98b8b }), r.head);
  // korset & kerah: panel depan putih, tali emas, bros permata
  new PB()
    .add(lathe([[0.108, 0.02], [0.102, 0.12], [0.115, 0.22], [0.134, 0.3], [0.132, 0.38]], 26, -0.5, 1.0), WH, [0, 0, 0.004], Z, [1, 1, 0.76])
    .add(box(0.008, 0.34, 0.01), GOLD, [0.04, 0.2, 0.098], [0, 0.4, 0]).add(box(0.008, 0.34, 0.01), GOLD, [-0.04, 0.2, 0.098], [0, -0.4, 0])
    .add(lathe([[0.1, 0.38], [0.17, 0.43], [0.16, 0.46], [0.07, 0.49]], 26), WH, Z, Z, [1, 1, 0.8])
    .add(lathe([[0.172, 0.425], [0.176, 0.44]], 26), GOLD, Z, Z, [1, 1, 0.8])
    .add(gem(0.03, 0.12), 0x4a5cff, [0, 0.36, 0.11], Z, 1, "glow").add(hring(0.03, 0.006), GOLD, [0, 0.36, 0.105])
    .add(lathe([[0.112, 0.0], [0.115, 0.03], [0.112, 0.06]], 26), GOLD, Z, Z, [1, 1, 0.76])
    .build(r.torso);
  // lengan: lengan putih mengembang + manset emas + cincin emas melayang
  for (const arm of [r.armL, r.armR]) new PB()
    .add(sph(0.072, 18, 12), WH, [0, -0.06, 0], Z, [1, 1.3, 1])
    .add(new THREE.CylinderGeometry(0.04, 0.06, 0.18, 16, 1, true), WH, [0, -0.47, 0]).add(hring(0.06, 0.008), GOLD, [0, -0.56, 0], [PI / 2, 0, 0])
    .add(hring(0.045, 0.006), GOLD, [0, -0.3, 0], [PI / 2, 0, 0])
    .build(arm);
  const halo = grp(r.torso, 0, 0.72, -0.34);
  const hp = new PB().add(hring(0.4, 0.02, TAU, 28), GG, Z, Z, 1, "glow").add(hring(0.2, 0.014, TAU, 16), GG, Z, Z, 1, "glow").add(gem(0.05, 0.1), 0x4a5cff, [0, 0, 0.02], Z, 1, "glow");
  hp.add(cyl(0.09, 0.09, 0.006, 24), NV, [0, 0, -0.01], [PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    hp.add(hring(0.17, 0.014, TAU, 24), GG, [Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0], Z, 1, "glow")
      .add(cyl(0.075, 0.075, 0.006, 20), NV, [Math.cos(a) * 0.4, Math.sin(a) * 0.4, -0.012], [PI / 2, 0, 0]).add(hring(0.075, 0.008, TAU, 20), GG, [Math.cos(a) * 0.4, Math.sin(a) * 0.4, -0.006], Z, 1, "glow")
      .add(star4(0.05, 0.006), GG, [Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.006], [0, 0, a], 1, "glow")
      .add(oct(0.02), 0x8fa0ff, [Math.cos(a) * 0.57, Math.sin(a) * 0.57, 0.01], Z, 1, "glow");
    hp.aim(shard(0.03, i % 2 ? 0.2 : 0.3), 0xfff0b0, Z, [Math.cos(a), Math.sin(a), 0], 1, "glow");
  }
  hp.build(halo);
  new PB()
    .add(tube(0.14, 0.33, 0.24, 0.9, 10), WH, [0, 0.38, 0])
    .add(cyl(0.07, 0.09, 0.07, 6), 0x15142a, [0, 0.47, 0])
    .add(gem(0.03, 0.14), GOLD, [0, 0.3, 0.11])
    .add(box(0.02, 0.3, 0.01), GOLD, [0, 0.15, 0.108])
    .build(r.torso);
  for (const arm of [r.armL, r.armR]) new PB().add(box(0.012, 0.34, 0.01), GG, [0, -0.36, 0.045]).add(cyl(0.06, 0.1, 0.2, 6), NV, [0, -0.15, 0]).build(arm);
  // sarung tangan panjang hitam bergaris emas (sesuai gambar)
  for (const arm of [r.armL, r.armR]) new PB()
    .add(new THREE.CylinderGeometry(0.046, 0.04, 0.3, 16), 0x15142a, [0, -0.42, 0])
    .add(hring(0.047, 0.007), GOLD, [0, -0.28, 0], [PI / 2, 0, 0]).add(hring(0.042, 0.006), GOLD, [0, -0.55, 0], [PI / 2, 0, 0])
    .add(box(0.006, 0.26, 0.006), GOLD, [0, -0.42, 0.046]).add(gem(0.016, 0.04), 0x4a5cff, [0, -0.3, 0.05], Z, 1, "glow")
    .build(arm);
  const sk = new PB()
    // rok dalam putih panjang + rok luar biru tua terbuka di depan bertepi emas
    .add(lathe([[0.112, 0.0], [0.17, -0.25], [0.29, -0.65], [0.38, -1.02]], 30), WH)
    .add(lathe([[0.118, 0.0], [0.18, -0.25], [0.31, -0.65], [0.41, -1.0]], 30, 0.7, TAU - 1.4), NV)
    .add(lathe([[0.412, -0.97], [0.418, -1.01]], 30, 0.7, TAU - 1.4), GOLD)
    .add(lathe([[0.383, -0.99], [0.388, -1.03]], 30), GOLD)
    .add(lathe([[0.12, -0.02], [0.13, 0.02]], 26), GOLD);
  // panel emas di depan rok putih: deretan wajik & cincin
  for (let i = 0; i < 4; i++) { const y = -0.28 - i * 0.2, z = 0.17 + i * 0.055; sk.add(plate([[0, 0.05], [0.035, 0], [0, -0.05], [-0.035, 0]], 0.01, 0.003), GOLD, [0, y, z], [-0.25, 0, 0]).add(oct(0.014), 0x4a5cff, [0, y, z + 0.012], Z, 1, "glow"); }
  for (const sd of [-1, 1]) sk.add(hring(0.07, 0.008), GOLD, [sd * 0.2, -0.38, 0.17], [0, sd * 0.6, 0]).add(hring(0.045, 0.006), GOLD, [sd * 0.25, -0.62, 0.2], [0, sd * 0.6, 0]);
  // panel depan berpola kisi wajik emas (sesuai gambar) + pola kisi di sepanjang tepi rok
  sk.add(cloth(0.12, 0.2, 0.92, 0.0, 0, 4, 8), HOOD, [0, -0.08, 0.245], [-0.27, 0, 0]);
  for (let i = 0; i < 7; i++) {
    const y = -0.18 - i * 0.12, z = 0.24 + (0.18 + i * 0.12) * 0.28 + 0.008;
    sk.add(tor(0.04, 0.006, TAU, 4), GOLD, [0, y, z], [-0.27, 0, PI / 4]);
    if (i % 2 === 0) sk.add(oct(0.01), 0x4a5cff, [0, y, z + 0.006], Z, 1, "glow");
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    sk.add(tor(0.03, 0.006, TAU, 4), GOLD, [Math.sin(a) * 0.392, -0.93, Math.cos(a) * 0.392], [0, a, PI / 4]);
  }
  const skirt = sk.build(r.hips);
  const book = grp(r.body, -0.42, 1.2, 0.4);
  new PB()
    .add(box(0.24, 0.02, 0.3), 0xfff8e0, [0.12, 0, 0], [0, 0, 0.3])
    .add(box(0.24, 0.02, 0.3), 0xfff8e0, [-0.12, 0, 0], [0, 0, -0.3])
    .add(box(0.26, 0.02, 0.33), GOLD, [0.125, -0.02, 0], [0, 0, 0.3])
    .add(box(0.26, 0.02, 0.33), GOLD, [-0.125, -0.02, 0], [0, 0, -0.3])
    .add(gem(0.05, 0.14), 0xfff2a8, [0, 0.2, 0], Z, 1, "glow")
    .build(book);
  return {
    root: r.root,
    update(g, a, emit) {
      walkPose(r, a, 0.55, 0.35);
      const orbs = (g.orbsT ?? 0) > 0;
      halo.rotation.z = a.t * (orbs ? 1.4 : 0.5);
      halo.scale.setScalar(orbs ? 1.2 + Math.sin(a.t * 4) * 0.04 : 1);
      skirt.rotation.x = a.mv * 0.14;
      // cadar kerudung berkibar lembut mengikuti gerak
      veil.rotation.x = 0.24 + a.mv * 0.3 + Math.sin(a.t * 1.7) * 0.035;
      veil.rotation.z = Math.sin(a.t * 1.1) * 0.03;
      book.position.y = 1.2 + Math.sin(a.t * 2.4) * 0.06;
      book.rotation.y = Math.sin(a.t) * 0.3;
      if (a.k >= 0 || a.cast > 0) {
        r.armR.rotation.set(-1.7 + Math.sin(Math.max(a.k, 0) * PI) * 0.3, 0, -0.2);
        book.position.y += 0.15;
        if (orbs) { r.armL.rotation.set(-1.2, 0, 0.3); book.rotation.x = -0.35; }
      } else book.rotation.x = 0;
      if (Math.random() < 0.15) emit(1, g.p.x + (Math.random() - 0.5), g.p.y + 2 + Math.random() * 0.4, g.p.z + (Math.random() - 0.5), 1, 0.3, 0.6, 0.8, 0.14);
    },
  };
}

// ================================================================ Il Capitano (Obsidian Cryo)
function capitano(): HeroView {
  const r = makeRig(1.13); // disamakan dengan patokan pria (Gilgamesh 1.18 / Arthur 1.08)
  const BK = 0x14151c, CH = 0x262835, CH2 = 0x343747, BLU = 0x2a3f9c, FUR = 0x5b6f8c, FUR2 = 0x2e3b52, FUR3 = 0x8da2bd, GOLD = 0xd0ab5c, SIL = 0xc6cfdd;
  animeBody(r, { skin: BK, top: CH, arm: CH, hand: BK, leg: BK, boot: 0x0c0d12, w: 1.25 });
  const hd = new PB()
    .add(sph(0.172), BK, [0, 0.01, 0])
    .add(box(0.21, 0.2, 0.07), 0x08080c, [0, -0.03, 0.135])
    .aim(cone(0.105, 0.2, 4), 0x08080c, [0, -0.1, 0.1], [0, -1, 0.25], [1, 1, 0.6])
    .add(box(0.014, 0.3, 0.02), GOLD, [0, -0.06, 0.176])
    .add(box(0.012, 0.16, 0.016), GOLD, [0.075, -0.07, 0.165], [0, 0, 0.45])
    .add(box(0.012, 0.16, 0.016), GOLD, [-0.075, -0.07, 0.165], [0, 0, -0.45])
    .add(cyl(0.2, 0.205, 0.05, 10), 0x0c0d12, [0, 0.09, 0])
    .add(cyl(0.21, 0.185, 0.1, 10), CH, [0, 0.16, -0.01], [-0.12, 0, 0])
    .add(box(0.3, 0.02, 0.14), 0x0c0d12, [0, 0.075, 0.2], [0.3, 0, 0])
    .add(cyl(0.203, 0.207, 0.016, 10), GOLD, [0, 0.118, 0])
    .add(gem(0.045, 0.3, 0.35), GOLD, [0, 0.19, 0.2])
    .add(gem(0.04, 0.22, 0.35), GOLD, [0, 0.19, 0.2], [0, 0, PI / 2])
    .add(gem(0.022, 0.1, 0.5), 0xfff0c0, [0, 0.19, 0.215], Z, 1, "glow")
    .aim(crystal(0.03, 0.34, 4, 0.2), GOLD, [0, 0.24, 0.17], [0, 1, 0.12])
    .aim(crystal(0.026, 0.24, 4, 0.2), 0x1a1b24, [0.07, 0.2, 0.15], [0.55, 1, 0])
    .aim(crystal(0.026, 0.24, 4, 0.2), 0x1a1b24, [-0.07, 0.2, 0.15], [-0.55, 1, 0])
    .aim(crystal(0.03, 0.3, 4, 0.2), SIL, [0.19, 0.1, -0.02], [0.45, 0.7, -1])
    .aim(crystal(0.03, 0.3, 4, 0.2), SIL, [-0.19, 0.1, -0.02], [-0.45, 0.7, -1])
    .add(tor(0.06, 0.007, PI, 10), GOLD, [0.15, 0.02, 0.1], [0, PI / 2, PI])
    .add(oct(0.018), GOLD, [0.15, -0.05, 0.1])
    .add(cyl(0.13, 0.07, 0.5, 7), 0x0b0b10, [0, -0.2, -0.13], [0.12, 0, 0], [1, 1, 0.5])
    .add(cyl(0.075, 0.02, 0.6, 6), 0x0b0b10, [0, -0.7, -0.17], [-0.04, 0, 0], [1, 1, 0.6])
    .add(cyl(0.05, 0.015, 0.5, 5), 0x101118, [0.07, -0.5, -0.15], [0.05, 0, 0.08], [1, 1, 0.6])
    .add(cyl(0.05, 0.015, 0.5, 5), 0x101118, [-0.07, -0.5, -0.15], [0.05, 0, -0.08], [1, 1, 0.6]);
  hd.build(r.head);
  r.head.scale.setScalar(0.93); // proporsi kepala disamakan dengan patokan pria

  const un = new PB()
    .add(cyl(0.07, 0.085, 0.09, 8), 0x0c0d12, [0, 0.5, 0])
    .add(box(0.014, 0.42, 0.012), GOLD, [0, 0.26, 0.137])
    .add(cyl(0.175, 0.18, 0.07, 8), 0x0c0d12, [0, 0.03, 0], Z, [1, 1, 0.75])
    .add(gem(0.05, 0.13, 0.4), GOLD, [0, 0.03, 0.14])
    .add(gem(0.022, 0.06, 0.5), 0xfff0c0, [0, 0.03, 0.15], Z, 1, "glow")
    .add(box(0.12, 0.03, 0.2), CH2, [0.2, 0.47, 0])
    .add(box(0.12, 0.03, 0.2), CH2, [-0.2, 0.47, 0]);
  for (let i = 0; i < 3; i++) {
    const y = 0.4 - i * 0.11, w = 0.2 - i * 0.03;
    un.add(box(w, 0.012, 0.012), GOLD, [0, y, 0.136 - i * 0.004], [0, 0, 0.5]).add(box(w, 0.012, 0.012), GOLD, [0, y, 0.136 - i * 0.004], [0, 0, -0.5]);
    un.add(sph(0.014, 5, 4), GOLD, [0.085 - i * 0.012, y, 0.125]).add(sph(0.014, 5, 4), GOLD, [-0.085 + i * 0.012, y, 0.125]);
  }
  // ===== HD Capitano: rantai emas ganda menjuntai di dada, filigri emas berbentuk hati, epolet berumbai, sayap emas helm
  const link = tor(0.016, 0.004, TAU, 8);
  for (const sd of [-1, 1]) {
    const pts: V3[] = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push([sd * (0.07 + Math.sin(t * PI) * 0.06), 0.38 - t * 0.5 - Math.sin(t * PI) * 0.04, 0.142 + Math.sin(t * PI) * 0.02]); }
    pts.forEach((pp, i) => un.add(link, GOLD, pp, [0, i % 2 ? PI / 2 : 0, 0.3 * sd]));
    un.add(gem(0.022, 0.07, 0.5), GOLD, [sd * 0.07, -0.15, 0.145]).add(oct(0.012), 0x3a5cff, [sd * 0.07, -0.15, 0.158], Z, 1, "glow");
  }
  for (const sd of [-1, 1]) {
    un.add(taper([[0, 0.22, 0.14], [sd * 0.05, 0.27, 0.14], [sd * 0.065, 0.2, 0.14], [sd * 0.035, 0.13, 0.142], [0, 0.08, 0.143]], 0.006, 0.006, 16, 6), GOLD)
      .add(taper([[sd * 0.02, 0.19, 0.141], [sd * 0.04, 0.21, 0.141], [sd * 0.035, 0.16, 0.142]], 0.004, 0.004, 8, 5), GOLD);
    // epolet perak-emas berumbai
    un.add(cyl(0.085, 0.09, 0.03, 10), SIL, [sd * 0.22, 0.5, 0]).add(tor(0.085, 0.008, TAU, 12), GOLD, [sd * 0.22, 0.5, 0], [PI / 2, 0, 0]);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; un.add(cyl(0.005, 0.005, 0.08, 4), GOLD, [sd * 0.22 + Math.cos(a) * 0.08, 0.45, Math.sin(a) * 0.08]); }
  }
  un.add(oct(0.02), 0x3a5cff, [0, 0.175, 0.15], Z, 1, "glow");
  un.build(r.torso);
  // sayap emas di sisi helm
  const crest = new PB();
  for (const sd of [-1, 1]) crest.add(plate([[0, 0], [sd * 0.05, 0.02], [sd * 0.12, 0.09], [sd * 0.1, 0.04], [sd * 0.14, 0.03], [sd * 0.08, -0.01]], 0.01, 0.003), GOLD, [sd * 0.17, 0.14, 0.05], [0, sd * 0.4, 0]);
  crest.build(r.head);

  const tail = new PB()
    .add(tube(0.17, 0.33, 0.78, 1.5), CH, [0, -0.39, 0], Z, [1, 1, 0.8])
    .add(tube(0.165, 0.32, 0.76, 1.5), 0x10111a, [0, -0.39, 0], Z, [1, 1, 0.8])
    .add(gem(0.03, 0.09), 0x3a5cff, [0.17, -0.06, 0.03], Z, 1, "glow")
    .add(gem(0.03, 0.09), 0x3a5cff, [-0.17, -0.06, 0.03], Z, 1, "glow")
    .add(gem(0.05, 0.2, 0.3), SIL, [0, -0.5, -0.24], [0.2, 0, 0]);
  for (const s of [1, -1]) {
    tail
      .add(cyl(0.008, 0.008, 0.6, 4), GOLD, [s * 0.055, -0.3, 0.15])
      .add(gem(0.035, 0.16, 0.4), GOLD, [s * 0.055, -0.66, 0.15])
      .add(gem(0.028, 0.1, 0.4), SIL, [s * 0.055, -0.8, 0.15])
      .add(tor(0.07, 0.006, PI, 8), GOLD, [s * 0.11, -0.05, 0.13], [0, 0, PI]);
  }
  hem(tail, 9, 0.31, -0.76, CH, 0.2, 0.08, "lit", 0.85, TAU - 0.85, 0.12);
  tail.build(r.hips);

  for (const [arm, s] of [[r.armL, 1], [r.armR, -1]] as const)
    new PB()
      .add(cyl(0.07, 0.058, 0.26, 6), BK, [0, -0.43, 0])
      .add(cyl(0.074, 0.074, 0.025, 6), GOLD, [0, -0.3, 0])
      .aim(crystal(0.035, 0.26, 4, 0.25), CH2, [0, -0.32, -0.04], [s * 0.3, 0.9, -1])
      .aim(crystal(0.03, 0.2, 4, 0.25), CH2, [s * 0.06, -0.4, 0], [s, 0.5, -0.3])
      .aim(crystal(0.026, 0.16, 4, 0.25), CH2, [s * 0.055, -0.48, 0], [s, 0.4, -0.3])
      .add(gem(0.03, 0.1, 0.4), GOLD, [s * 0.062, -0.14, 0], [0, PI / 2, 0])
      .build(arm);

  for (const leg of [r.legL, r.legR])
    new PB()
      .add(cyl(0.085, 0.075, 0.4, 6), 0x0c0d12, [0, -0.62, 0])
      .add(gem(0.03, 0.1, 0.4), GOLD, [0, -0.43, 0.08])
      .add(box(0.13, 0.025, 0.14), SIL, [0, -0.78, 0.02])
      .build(leg);

  const coat = grp(r.torso);
  const ZS = 0.82;
  const ck = new PB()
    .add(tube(0.3, 0.52, 1.22, 1.7), CH, [0, -0.2, 0], Z, [1, 1, ZS])
    .add(tube(0.29, 0.5, 1.2, 1.7), BLU, [0, -0.2, 0], Z, [1, 1, ZS])
    .add(gem(0.09, 0.34, 0.2), GOLD, [0, -0.45, -0.39])
    .add(gem(0.05, 0.6, 0.2), SIL, [0, -0.1, -0.33])
    .add(gem(0.035, 0.14, 0.3), 0x3a5cff, [0, -0.45, -0.4], Z, 1, "glow");
  for (const s of [1, -1]) {
    const a = s * 0.87;
    const top: V3 = [Math.sin(a) * 0.3, 0.4, Math.cos(a) * 0.3 * ZS];
    const dir: V3 = [Math.sin(a) * 0.19, -1, Math.cos(a) * 0.19 * ZS];
    ck.aim(crystal(0.045, 1.3, 4, 0.5, 0.35), SIL, top, dir);
    ck.aim(crystal(0.03, 1.15, 4, 0.5, 0.35), 0x1a1b24, [top[0] + s * 0.06, 0.36, top[2] - 0.03], dir);
    for (let i = 0; i < 3; i++) {
      const y = 0.12 - i * 0.36, rr = 0.335 + (0.4 - y) * 0.18;
      ck.add(gem(0.04, 0.15, 0.25), GOLD, [Math.sin(a + s * 0.3) * rr, y, Math.cos(a + s * 0.3) * rr * ZS], [0, a + s * 0.3, 0]);
    }
    for (let i = 0; i < 3; i++) ck.aim(gem(0.022, 0.13, 0.4), 0xf2f5fb, [s * 0.21, 0.31, 0.2], [s * (i - 1) * 0.8, 1 - Math.abs(i - 1) * 0.5, 0.2]);
    for (let i = 0; i < 3; i++) {
      const b = s * (1.6 + i * 0.5), rr = 0.47;
      ck.add(gem(0.045, 0.2, 0.2), i === 1 ? GOLD : SIL, [Math.sin(b) * rr, -0.62, Math.cos(b) * rr * ZS], [0, b, 0]);
    }
  }
  // panel perak bermotif wajik & garis biru di sisi depan bawah jubah
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) {
    const a = s * (1.05 + i * 0.32), y = -0.5 - (i % 2) * 0.12, rr = 0.335 + (0.4 - y) * 0.18 + 0.01;
    ck.add(tor(0.05, 0.008, TAU, 4), SIL, [Math.sin(a) * rr, y, Math.cos(a) * rr * ZS], [0, a, PI / 4]).add(oct(0.016), 0x3a5cff, [Math.sin(a) * (rr + 0.01), y, Math.cos(a) * (rr + 0.01) * ZS], Z, 1, "glow");
  }
  for (let i = 0; i < 13; i++) {
    const a = 0.95 + (i * (TAU - 1.9)) / 12;
    ck.aim(crystal(0.085, 0.3 + (i % 2) * 0.12, 4, 0.3, 0.3), i % 3 === 1 ? BLU : i % 3 === 2 ? 0x1a1b24 : SIL, [Math.sin(a) * 0.51, -0.78, Math.cos(a) * 0.51 * ZS], [Math.sin(a) * 0.15, -1, Math.cos(a) * 0.15]);
  }
  for (let row = 0; row < 3; row++) {
    const n = 16 + row * 2;
    for (let i = 0; i < n; i++) {
      const a = 0.42 + ((i + (row % 2) * 0.5) * (TAU - 0.84)) / n;
      const sx = Math.sin(a), cz = Math.cos(a);
      const rx = 0.2 + row * 0.07, rz = 0.13 + row * 0.045;
      const len = (0.24 + row * 0.05 + R(i + row * 31) * 0.1) * (cz < 0 ? 1.2 : 1);
      ck.aim(cone(0.085 + row * 0.01, len, 5), [FUR3, FUR, FUR2][(i + row) % 3]!, [sx * rx, 0.53 - row * 0.07, cz * rz], [sx, 0.55 - row * 0.5 + R(i + row * 7) * 0.3, cz * 0.8]);
    }
  }
  ck.build(coat);

  const sword = grp(r.armR, 0, -0.6, 0);
  const sp = new PB()
    .add(box(0.2, 1.75, 0.035), 0x9aa3b2, [0, 1.1, 0])
    .add(box(0.08, 1.6, 0.045), 0x4d5361, [0, 1.05, 0])
    .aim(shard(0.1, 0.3, 0.18), 0x9aa3b2, [0, 1.97, 0], [0, 1, 0])
    .add(box(0.012, 1.75, 0.04), 0xe8f2ff, [0.1, 1.1, 0], Z, 1, "glow")
    .add(box(0.012, 1.75, 0.04), 0xe8f2ff, [-0.1, 1.1, 0], Z, 1, "glow")
    .add(cyl(0.022, 0.022, 0.5, 5), 0x8aa0d8, [0, -0.1, 0])
    .add(gem(0.07, 0.34), 0xcfe2ff, [0, -0.5, 0], Z, 1, "glow")
    .add(gem(0.12, 0.44), 0xb9d4ff, [0, -0.5, 0], Z, 1, "ice")
    .add(gem(0.075, 0.12, 0.5), 0x1a1c26, [0, 0.2, 0.03])
    .add(oct(0.018), 0xffffff, [0.03, 0.2, 0.06], Z, 1, "glow")
    .add(oct(0.018), 0xffffff, [-0.03, 0.2, 0.06], Z, 1, "glow");
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8 + 0.2;
    const l = i % 2 ? 0.22 : 0.34;
    sp.aim(shard(0.05, l), 0xdcebff, [0, 0.2, 0], [Math.cos(a), Math.sin(a) * 0.8, 0], 1, "glow").aim(shard(0.09, l * 1.2), 0xb9d4ff, [0, 0.2, 0], [Math.cos(a), Math.sin(a) * 0.8, 0], 1, "ice");
  }
  sp.build(sword);

  const aura = grp(r.body, 0, 0.95, 0);
  new PB().add(sph(1, 14, 10), 0x0e1330, Z, Z, [0.6, 1.1, 0.6], "ice").build(aura);
  const halo = glowSprite(0x4a6cff, 3.8, 0.42);
  aura.add(halo);
  const swirls = [0, 1, 2].map((i) => {
    const s = grp(aura, 0, -0.55 + i * 0.55, 0);
    const rr = 0.95 + (i % 2) * 0.18;
    new PB()
      .add(tor(rr, 0.03, 2.4, 18), 0x7f9cff, Z, [PI / 2, 0, 0], 1, "glow")
      .add(tor(rr, 0.1, 2.9, 18), 0x1a2250, Z, [PI / 2, 0, 0.4], 1, "ice")
      .add(tor(rr * 0.92, 0.025, 1.5, 14), 0xdfe8ff, Z, [PI / 2, 0, PI], 1, "glow")
      .add(tor(rr * 1.08, 0.07, 2.0, 14), 0x10153a, Z, [PI / 2, 0, PI + 0.5], 1, "ice")
      .build(s);
    return s;
  });
  const frags = grp(aura);
  const fb = new PB();
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    const p: V3 = [Math.cos(a) * 1.3, -0.7 + R(i + 40) * 1.6, Math.sin(a) * 1.3];
    const rot: V3 = [R(i + 50) * 1.2, a, 0.5];
    fb.add(gem(0.06, 0.34), 0x0c1028, p, rot).add(gem(0.022, 0.44), 0x8fb0ff, p, rot, 1, "glow");
  }
  fb.build(frags);
  let wasFly = false;
  return {
    root: r.root,
    update(g, a, emit) {
      const fly = (g.heroes[2]?.eT ?? 0) > 0 || !!g.plunge;
      walkPose(r, a, fly ? 0.05 : 0.6, 0.35);
      aura.visible = fly;
      if (fly !== wasFly) {
        wasFly = fly;
        emit(2, g.p.x, g.p.y + 1.2, g.p.z, 40, 6, 3, 0.7, 0.4);
        emit(6, g.p.x, g.p.y + 1.6, g.p.z, 16, 4, 2, 0.6, 0.25);
      }
      coat.visible = !fly;
      coat.rotation.x = a.mv * 0.1 + Math.sin(a.t * 1.7) * 0.015;
      sword.rotation.set(PI / 2 + 0.35, 0, 0);
      r.armR.rotation.set(-0.25, 0, -0.25);
      const p = g.p;
      if (fly) {
        aura.scale.setScalar(1 + Math.sin(a.t * 5) * 0.05);
        swirls.forEach((s, i) => s.rotation.set((i - 1) * 0.4 + Math.sin(a.t * 1.3 + i) * 0.12, a.t * [3.4, -4.3, 5.2][i]!, 0));
        frags.rotation.y = -a.t * 1.7;
        frags.position.y = Math.sin(a.t * 2.3) * 0.12;
        halo.scale.setScalar(3.8 + Math.sin(a.t * 6) * 0.35);
        if (Math.random() < 0.35) emit(6, p.x + (Math.random() - 0.5) * 1.2, p.y + 0.4 + Math.random() * 1.6, p.z + (Math.random() - 0.5) * 1.2, 1, 1.4, 3, 0.45, 0.14);
        r.legL.rotation.x = 0.15;
        r.legR.rotation.x = 0.4;
        r.body.position.y = Math.sin(a.t * 2) * 0.1;
        if (Math.random() < 0.7) emit(2, p.x + (Math.random() - 0.5) * 1.6, p.y + Math.random() * 2, p.z + (Math.random() - 0.5) * 1.6, 1, 0.8, 2, 0.8, 0.3);
      }
      if (g.plunge) {
        const u = 1 - g.plunge.t / 0.6;
        r.armR.rotation.set(-2.5 + u * 1.6, 0, -0.1);
        r.armL.rotation.set(-2.2, 0, 0.2);
        sword.rotation.set(PI, 0, 0);
        r.torso.rotation.x = 0.45;
        r.body.rotation.y = u * TAU;
        emit(0, p.x, p.y + 1, p.z, 3, 2, 0, 0.35, 0.2);
      } else if (a.k >= 0) {
        const e = ease(Math.min(a.k / 0.55, 1));
        const v = fly ? ([0, 1, 2, 4][a.step] ?? 0) : a.step;
        if (v === 0) {
          r.armR.rotation.set(-2.9 + e * 3.1, 0, -0.2);
          r.torso.rotation.set(e * 0.35, 0.5 - e, 0);
        } else if (v === 1) {
          r.armR.rotation.set(0.3 - e * 2.9, 0, -0.5);
          r.torso.rotation.set(0.1, -0.6 + e * 1.2, 0);
        } else if (v === 2) {
          r.armR.rotation.set(-1.45, 0, -0.1);
          r.torso.rotation.set(0.1, 1.3 - e * 2.6, 0);
          sword.rotation.set(PI / 2 + 0.2, 0, 1.2);
        } else if (v === 3) {
          r.armR.rotation.set(-3.1 + e * 3.4, 0, 0);
          r.armL.rotation.set(-3.0 + e * 3.2, 0, 0.3);
          r.torso.rotation.set(-0.3 + e * 0.8, 0, 0);
          r.body.position.y += Math.sin(a.k * PI) * 0.3;
        } else {
          r.body.rotation.y = a.k * TAU * 2;
          r.body.position.y = -Math.sin(Math.min(a.k * 1.4, 1) * PI) * 1.6;
          r.armR.rotation.set(-1.5, 0, -0.8);
          sword.rotation.set(PI / 2, 0, 1.4);
        }
        if (fly) r.torso.rotation.x += 0.3;
      }
    },
  };
}

// ================================================================ Pierro (Dark Electro)
/** Pierro HD (REVISI 3) sesuai render resmi: rambut putih disisir ke belakang + helai samping panjang, janggut putih,
 *  topeng setengah wajah hitam bergaris biru bertepi emas dengan tanduk tinggi, kerah bulu/bulu-bulu biru tua lebar,
 *  kerah tegak putih, rompi emas bergaris dengan panel hitam, mantel panjang putih berpanel biru & ornamen emas,
 *  jubah belakang biru tua, sarung tangan putih, sepatu bot putih-emas. Menyangga bola energi ungu di tangan kiri.
 *  Badan lebih jangkung dari hero pria lain. */
function pierro(): HeroView {
  const r = makeRig(1.22); // Pierro jangkung: tertinggi di antara hero pria (Gilgamesh 1.18 / Ghost 1.13)
  r.head.position.y = 0.64;
  const SK = 0xf0d9cb, HAIR = 0xe6e9f1, HAIR2 = 0xbcc2d3, WH = 0xf5f6fa, WH2 = 0xd8dbe6, BLU = 0x2a3fb0, BLU2 = 0x1d2a7c;
  const NV = 0x1b1f3d, NV2 = 0x2c3366, NV3 = 0x12142a, GOLD = 0xd6b268, GOLD2 = 0x9c7a36, BK = 0x121219, ORB = 0xb36bff;
  animeBody(r, { skin: SK, top: BK, arm: WH, hand: WH, leg: WH, boot: WH, w: 1.12 });
  // ---- kepala: wajah tegas, janggut & kumis putih, rambut putih disisir ke belakang
  const hd = animeSkull(new PB(), SK, false, 1.08);
  hd.add(sph(0.172, 28, 20), HAIR, [0, 0.042, -0.03], Z, [1.02, 0.93, 1.06])
    .add(sph(0.16, 24, 18), HAIR, [0, -0.03, -0.075], Z, [1.04, 1.0, 0.92]);
  const lock = (pts: V3[], r0: number, c = HAIR) => hd.add(taper(pts, r0, 0.004, 16, 10), c);
  // helai disisir dari garis dahi melewati ubun-ubun ke tengkuk
  for (let i = 0; i < 9; i++) {
    const u = (i - 4) / 4, sx = u * 0.15;
    lock([[sx * 0.9, 0.118, 0.125], [sx * 1.05, 0.19, 0.04], [sx * 1.08, 0.16, -0.1], [sx, 0.05, -0.185]], 0.024, i % 2 ? HAIR2 : HAIR);
  }
  // sisi pelipis disisir ke belakang
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) lock([[sd * 0.145, 0.09 - i * 0.04, 0.07], [sd * 0.172, 0.06 - i * 0.04, -0.05], [sd * 0.15, -0.02 - i * 0.05, -0.14]], 0.032, i % 2 ? HAIR2 : HAIR);
  // rambut belakang panjang sampai tengkuk/kerah
  for (let i = 0; i < 7; i++) {
    const u = (i - 3) / 3, sx = u * 0.12;
    lock([[sx, 0.06, -0.17], [sx * 1.15, -0.1, -0.2], [sx * 1.2, -0.25, -0.16]], 0.034, i % 2 ? HAIR : HAIR2);
  }
  // helai panjang jatuh di depan bahu kiri & dua helai tipis jatuh di dahi
  lock([[0.12, 0.08, 0.1], [0.155, -0.06, 0.11], [0.15, -0.22, 0.1], [0.13, -0.34, 0.08]], 0.026);
  lock([[0.14, 0.04, 0.06], [0.17, -0.1, 0.06], [0.16, -0.26, 0.04]], 0.022, HAIR2);
  lock([[0.03, 0.15, 0.13], [0.06, 0.09, 0.165], [0.08, 0.02, 0.165]], 0.014);
  lock([[0.0, 0.15, 0.13], [-0.02, 0.1, 0.17], [-0.01, 0.04, 0.172]], 0.011, HAIR2);
  // janggut rapi & kumis
  for (const sd of [-1, 1]) {
    lock([[sd * 0.145, -0.02, 0.0], [sd * 0.125, -0.1, 0.05], [sd * 0.05, -0.145, 0.095], [0, -0.15, 0.1]], 0.016, HAIR2);
    lock([[0, -0.068, 0.118], [sd * 0.028, -0.074, 0.114], [sd * 0.048, -0.094, 0.104]], 0.008, HAIR);
  }
  hd.add(sph(0.032, 14, 10), HAIR, [0, -0.135, 0.09], Z, [1.0, 1.25, 0.7]);
  // topeng: pelat hitam di sisi kanan wajah + garis biru miring + tepi emas + tanduk tinggi
  // REVISI 3: topeng setengah wajah lebih pas (dahi s/d tulang pipi, tidak menutup mulut/dagu)
  hd.add(lathe([[0.166, -0.045], [0.169, 0.02], [0.166, 0.09], [0.156, 0.14], [0.135, 0.18]], 28, -1.2, 1.17), BK)
    .add(lathe([[0.171, -0.03], [0.173, 0.03], [0.169, 0.1]], 10, -0.86, 0.14), BLU, [0, 0.01, 0])
    .add(lathe([[0.171, -0.05], [0.172, 0.13]], 6, -0.06, 0.035), GOLD)
    .add(lathe([[0.168, -0.052], [0.171, -0.038]], 28, -1.2, 1.17), GOLD)
    .add(lathe([[0.15, 0.15], [0.14, 0.165]], 28, -1.2, 1.17), GOLD)
    .add(sph(0.012, 10, 8), 0x6ea0e8, [-0.058, -0.004, 0.158], Z, [1.3, 0.8, 0.4], "glow")
    .add(taper([[-0.07, 0.15, 0.12], [-0.11, 0.27, 0.08], [-0.125, 0.4, 0.0], [-0.1, 0.48, -0.07]], 0.034, 0.004, 18, 8), BK)
    .add(taper([[-0.06, 0.16, 0.13], [-0.095, 0.27, 0.095], [-0.105, 0.38, 0.02]], 0.014, 0.003, 14, 6), BLU)
    .add(taper([[-0.085, 0.15, 0.11], [-0.13, 0.26, 0.06], [-0.145, 0.38, -0.02], [-0.12, 0.47, -0.08]], 0.008, 0.002, 18, 6), GOLD)
    .add(taper([[-0.13, 0.08, 0.08], [-0.17, 0.16, 0.03], [-0.19, 0.22, -0.03]], 0.018, 0.003, 12, 6), BK);
  hd.build(r.head);
  buildFace(animeFace(new PB(), { eye: 0x6ea0e8, eye2: 0xb7d4ff, lash: 0x3a3d4c, brow: 0xc9cdd9, sharp: 0.8, lip: 0xb27c74 }), r.head);
  // ---- leher & dada: turtleneck hitam bergaris emas, kerah tegak putih, rompi emas bergaris
  const vestP: [number, number][] = [[0.12, 0.04], [0.122, 0.08], [0.146, 0.2], [0.168, 0.32], [0.171, 0.4]];
  const coatP: [number, number][] = [[0.132, -0.02], [0.132, 0.08], [0.158, 0.2], [0.18, 0.32], [0.183, 0.4], [0.158, 0.455], [0.095, 0.49]];
  const ch = new PB()
    .add(new THREE.CylinderGeometry(0.05, 0.056, 0.13, 18), BK, [0, 0.53, 0])
    .add(lathe([[0.078, 0.465], [0.088, 0.53], [0.104, 0.6], [0.116, 0.64]], 32, 0.6, TAU - 1.2), WH, Z, Z, [1, 1, 0.9])
    .add(lathe([[0.116, 0.64], [0.104, 0.6], [0.088, 0.53], [0.078, 0.465]].map(([x, y]) => [x! - 0.006, y!] as [number, number]), 32, 0.6, TAU - 1.2), NV, Z, Z, [1, 1, 0.9])
    .add(lathe([[0.116, 0.636], [0.121, 0.65]], 32, 0.6, TAU - 1.2), GOLD, Z, Z, [1, 1, 0.9])
    .add(lathe(vestP, 32, -0.5, 1.0), GOLD, Z, Z, [1, 1, 0.71])
    .add(lathe(vestP.map(([x, y]) => [x + 0.003, y] as [number, number]), 12, -0.13, 0.26), BK, Z, Z, [1, 1, 0.71]);
  for (let i = 0; i < 3; i++) ch.add(lathe(vestP.map(([x, y]) => [x + 0.005, y] as [number, number]), 3, -0.08 + i * 0.07, 0.012), GOLD, Z, Z, [1, 1, 0.71]);
  for (let i = 0; i < 4; i++) ch.add(lathe(vestP.map(([x, y]) => [x + 0.004, y] as [number, number]), 3, (i < 2 ? -0.42 : 0.24) + (i % 2) * 0.1, 0.014), GOLD2, Z, Z, [1, 1, 0.71]);
  for (let i = 0; i < 3; i++) ch.add(box(0.006, 0.11, 0.004), GOLD, [-0.016 + i * 0.016, 0.53, 0.052]);
  ch.add(plate([[-0.06, 0.03], [0.06, 0.03], [0, -0.06]], 0.01, 0.003), GOLD, [0, 0.05, 0.095]).add(oct(0.016), 0x42d8d0, [0, 0.03, 0.105], Z, 1, "glow")
    // mantel atas putih terbuka + panel kerah biru & garis emas
    .add(lathe(coatP, 40, 0.62, TAU - 1.24), WH, Z, Z, [1, 1, 0.72]);
  for (const sd of [-1, 1]) {
    const a0 = sd > 0 ? 0.6 : TAU - 1.08;
    ch.add(lathe(coatP.map(([x, y]) => [x + 0.004, y] as [number, number]), 8, a0, 0.48), BLU, Z, Z, [1, 1, 0.72])
      .add(lathe(coatP.map(([x, y]) => [x + 0.007, y] as [number, number]), 3, sd > 0 ? 0.6 : TAU - 0.64, 0.04), GOLD, Z, Z, [1, 1, 0.72])
      .add(lathe(coatP.map(([x, y]) => [x + 0.007, y] as [number, number]), 3, sd > 0 ? 1.04 : TAU - 1.08, 0.035), GOLD, Z, Z, [1, 1, 0.72])
      .add(hring(0.028, 0.004, PI * 1.4, 20), GOLD, [sd * 0.13, 0.26, 0.105], [0, sd * 0.7, sd * 0.6])
      .add(hring(0.02, 0.004, PI * 1.4, 20), GOLD, [sd * 0.14, 0.17, 0.1], [0, sd * 0.7, -sd * 0.9]);
  }
  ch.add(lathe([[0.135, 0.0], [0.137, 0.03], [0.135, 0.06]], 32), BK, Z, Z, [1, 1, 0.74])
    .add(plate([[-0.025, -0.025], [0.025, -0.025], [0.025, 0.025], [-0.025, 0.025]], 0.01, 0.003), GOLD, [0, 0.03, 0.1], [0, 0, PI / 4]);
  ch.build(r.torso);
  // ---- kerah bulu/bulu-bulu biru tua yang LEBAR menutupi bahu & punggung (berlapis 3)
  const fur = new PB();
  for (let i = 0; i < 26; i++) {
    const a = (i * TAU) / 26, back = Math.cos(a) < 0.3 ? 1 : 0;
    if (Math.cos(a) > 0.2) continue; // dada depan tetap terbuka
    fur.add(sph(0.075 + back * 0.02, 12, 10), [NV, NV3, NV2][i % 3]!, [Math.sin(a) * 0.19, 0.47, Math.cos(a) * 0.135], [0, a, 0], [1.25, 0.8, 1]);
  }
  for (let i = 0; i < 30; i++) {
    const a = (i * TAU) / 30, c = Math.cos(a);
    if (c > 0.8) continue;
    const len = c < 0 ? 0.3 : 0.22;
    fur.aim(shard(0.1, len * (0.85 + R(i) * 0.3), 0.35), [NV, NV2, NV3][i % 3]!, [Math.sin(a) * 0.2, 0.5, c * 0.14], [Math.sin(a) * 1.1, -0.15 - R(i + 3) * 0.3, c * 0.8]);
  }
  for (let i = 0; i < 22; i++) {
    const a = (i * TAU) / 22, c = Math.cos(a);
    if (c > 0.6) continue;
    fur.aim(shard(0.08, 0.17 + R(i + 7) * 0.06, 0.35), i % 2 ? NV2 : NV, [Math.sin(a) * 0.15, 0.55, c * 0.1], [Math.sin(a) * 0.7, 0.75, c * 0.6]);
  }
  for (let i = 0; i < 16; i++) {
    const a = PI * 0.55 + (i / 15) * PI * 0.9;
    fur.aim(shard(0.12, 0.3 + R(i + 11) * 0.1, 0.35), i % 2 ? NV3 : NV, [Math.sin(a) * 0.2, 0.42, Math.cos(a) * 0.15], [Math.sin(a) * 0.5, -1, Math.cos(a) * 0.4]);
  }
  fur.build(r.torso);
  // ---- lengan: epolet emas, lengan mantel putih bermanset biru-emas, sarung tangan putih bergaris emas
  for (const [arm, sd] of [[r.armL, 1], [r.armR, -1]] as const) new PB()
    .add(plate([[0, 0.07], [0.06, 0], [0, -0.07], [-0.06, 0]], 0.012, 0.004), GOLD, [sd * 0.02, 0.055, 0], [PI / 2, 0, 0])
    .add(oct(0.016), 0x42d8d0, [sd * 0.02, 0.07, 0], Z, 1, "glow")
    .add(hring(0.052, 0.006), GOLD, [0, -0.12, 0], [PI / 2, 0, 0])
    .add(new THREE.CylinderGeometry(0.05, 0.072, 0.17, 18), BLU, [0, -0.45, 0])
    .add(hring(0.052, 0.008), GOLD, [0, -0.365, 0], [PI / 2, 0, 0]).add(hring(0.073, 0.009), GOLD, [0, -0.535, 0], [PI / 2, 0, 0])
    .add(plate([[0, 0.035], [0.022, 0], [0, -0.035], [-0.022, 0]], 0.008, 0.002), GOLD, [0, -0.45, 0.066])
    .add(box(0.006, 0.05, 0.004), GOLD, [0, -0.6, 0.03])
    .build(arm);
  // ---- sepatu bot putih tinggi, pelindung lutut emas, sepatu emas berhak
  for (const leg of [r.legL, r.legR]) new PB()
    .add(new THREE.CylinderGeometry(0.064, 0.056, 0.36, 18), WH2, [0, -0.68, 0])
    .add(hring(0.064, 0.008), GOLD, [0, -0.5, 0], [PI / 2, 0, 0])
    .add(plate([[0, 0.07], [0.048, 0.015], [0.032, -0.06], [-0.032, -0.06], [-0.048, 0.015]], 0.02, 0.006), GOLD, [0, -0.43, 0.062])
    .add(oct(0.016), BLU, [0, -0.43, 0.082], Z, 1, "glow")
    .add(sph(0.055, 14, 10), GOLD, [0, -0.885, 0.04], Z, [1, 0.6, 2.0]).add(box(0.05, 0.05, 0.05), GOLD2, [0, -0.9, -0.04])
    .build(leg);
  // ---- mantel panjang sampai mata kaki (terbuka di depan), panel biru di tepi, ornamen emas, lapisan dalam biru tua
  const skirtP: [number, number][] = [[0.15, 0.0], [0.19, -0.2], [0.25, -0.5], [0.31, -0.8], [0.345, -0.96]];
  const ck = new PB()
    .add(lathe(skirtP, 48, 0.5, TAU - 1.0), WH, Z, Z, [1, 1, 0.85])
    .add(lathe(skirtP.map(([x, y]) => [x - 0.006, y] as [number, number]).reverse(), 48, 0.5, TAU - 1.0), NV, Z, Z, [1, 1, 0.85])
    .add(lathe([[0.346, -0.93], [0.351, -0.975]], 48, 0.5, TAU - 1.0), GOLD, Z, Z, [1, 1, 0.85]);
  for (const sd of [-1, 1]) {
    const a0 = sd > 0 ? 0.5 : TAU - 0.98;
    ck.add(lathe(skirtP.map(([x, y]) => [x + 0.005, y] as [number, number]), 10, a0, 0.48), BLU, Z, Z, [1, 1, 0.85])
      .add(lathe(skirtP.map(([x, y]) => [x + 0.008, y] as [number, number]), 3, sd > 0 ? 0.5 : TAU - 0.54, 0.04), GOLD, Z, Z, [1, 1, 0.85])
      .add(lathe(skirtP.map(([x, y]) => [x + 0.008, y] as [number, number]), 3, sd > 0 ? 0.94 : TAU - 0.98, 0.04), GOLD, Z, Z, [1, 1, 0.85]);
    // ornamen pusaran emas di panel biru
    for (let j = 0; j < 3; j++) {
      const y = -0.3 - j * 0.22, rr = 0.19 + j * 0.05 + 0.012, a = sd * 0.72;
      ck.add(hring(0.03 + j * 0.006, 0.005, PI * 1.5, 20), GOLD, [Math.sin(a) * rr, y, Math.cos(a) * rr * 0.85], [0, a, sd * (0.5 + j)]);
    }
    // panel biru samping bergaris emas
    const sa = sd * 2.1;
    ck.add(lathe(skirtP.map(([x, y]) => [x + 0.004, y] as [number, number]), 6, sa - 0.16, 0.32), BLU2, Z, Z, [1, 1, 0.85])
      .add(lathe(skirtP.map(([x, y]) => [x + 0.007, y] as [number, number]), 3, sa - 0.02, 0.04), GOLD, Z, Z, [1, 1, 0.85]);
  }
  for (let i = 0; i < 9; i++) {
    const a = 1.2 + (i * (TAU - 2.4)) / 8;
    ck.add(plate([[0, 0.05], [0.03, 0], [0, -0.05], [-0.03, 0]], 0.01, 0.003), GOLD, [Math.sin(a) * 0.35, -0.9, Math.cos(a) * 0.35 * 0.85], [0, a, 0]);
  }
  const coat = ck.build(r.hips);
  // ---- jubah belakang biru tua panjang (dua ekor) di bawah kerah bulu
  const cape = grp(r.torso, 0, 0.44, -0.13);
  const cp = new PB()
    .add(cloth(0.34, 0.5, 1.3, -0.05, -0.06), NV, [0, 0, 0], [0, PI, 0])
    .add(cloth(0.3, 0.44, 1.26, -0.05, -0.06), BLU2, [0, 0, 0.008], [0, PI, 0]);
  for (const sd of [-1, 1]) {
    cp.add(cloth(0.14, 0.18, 1.42, -0.03, -0.05, 4, 8), BLU, [sd * 0.11, -0.02, -0.02], [0.04, PI + sd * 0.1, 0])
      .add(cloth(0.018, 0.018, 1.42, -0.03, -0.05, 2, 8), GOLD, [sd * 0.185, -0.02, -0.024], [0.04, PI + sd * 0.1, 0])
      .aim(shard(0.08, 0.16, 0.2), GOLD, [sd * 0.12, -1.47, -0.12], [0, -1, -0.1]);
  }
  cp.add(plate([[0, 0.09], [0.07, 0], [0, -0.09], [-0.07, 0]], 0.01, 0.003), GOLD, [0, -0.45, -0.07], [0, PI, 0])
    .add(star4(0.05), 0x7fe9ff, [0, -0.45, -0.08], [0, PI, 0], 1, "glow");
  cp.build(cape);
  // ---- bola energi ungu (Dark Electro) yang disangga tangan kiri, berlapis cincin rune
  const orb = grp(r.armL, 0, -0.72, 0.07);
  new PB()
    .add(sph(0.06, 18, 14), ORB, Z, Z, 1, "glow").add(sph(0.034, 14, 10), 0xffffff, Z, Z, 1, "glow")
    .add(star4(0.07), 0xe6d2ff, Z, Z, 1, "glow")
    .build(orb);
  const orbRings = [0, 1].map((i) => { const rg = grp(orb); new PB().add(tor(0.1 + i * 0.03, 0.005, TAU, 32), i ? 0xe2c4ff : ORB, Z, Z, 1, "glow").build(rg); return rg; });
  const orbGlow = glowSprite(ORB, 0.55, 0.65); orb.add(orbGlow);
  const _op = new THREE.Vector3();
  return {
    root: r.root,
    update(g, a, emit) {
      walkPose(r, a, 0.48, 0.25);
      const sw = Math.sin(a.walk) * a.mv;
      coat.rotation.x = a.mv * 0.14;
      cape.rotation.set(0.05 + a.mv * 0.32 + Math.sin(a.t * 1.8) * 0.03, 0, Math.sin(a.t * 1.3) * 0.02);
      // sikap tenang berwibawa: tangan kiri menyangga bola energi, tangan kanan di sisi
      r.armL.rotation.set(-0.95 - sw * 0.1 + Math.sin(a.t * 1.5) * 0.03, 0, 0.12);
      r.armR.rotation.set(sw * 0.25, 0, -0.12);
      orb.rotation.set(0.95, a.t * 1.2, 0);
      orb.scale.setScalar(1 + Math.sin(a.t * 4) * 0.08);
      orbRings[0]!.rotation.set(a.t * 2.2, a.t * 1.3, 0); orbRings[1]!.rotation.set(-a.t * 1.6, 0, a.t * 2.4);
      if (a.k >= 0 || a.cast > 0) {
        r.armL.rotation.set(a.cast > 0 ? -2.6 : -1.55, 0, 0.25);
        r.armR.rotation.set(a.cast > 0 ? -1.2 : -0.3, 0, -0.35);
        orb.scale.setScalar(1.35 + Math.sin(a.t * 18) * 0.12);
        orb.getWorldPosition(_op);
        emit(3, _op.x, _op.y, _op.z, 1, 2, 0, 0.3, 0.2);
      } else if (Math.random() < 0.08) { orb.getWorldPosition(_op); emit(3, _op.x, _op.y, _op.z, 1, 0.6, 0.4, 0.4, 0.12); }
    },
  };
}

// ================================================================ Gilgamesh (King of Heroes)

function buildEa(parent: THREE.Object3D, y = -0.62) {
  // REVISI v20 — dibentuk ulang PERSIS mengikuti render referensi Ea:
  //  · bilah silinder hitam MERUNCING: ujung kecil (±seukuran batang Ea lama, r≈0.034) dan makin LEBAR ke arah gagang (r≈0.054),
  //    tiga ruas berputar dengan pola sirkuit/cuneiform merah TEBAL bertangga (garis patah-patah & chevron) seperti di foto;
  //  · GUARD emas besar berlapis: pelat-pelat runcing menyapu balik ke arah gagang, ukiran biru (bulan sabit, bulatan,
  //    sapuan) + barisan aksara kecil biru di tepinya;
  //  · gagang emas tipis agak panjang & sedikit melengkung, cincin biru, pommel bilah kapak pipih miring.
  const ea = grp(parent, 0, y, 0);
  ea.rotation.x = PI; ea.name = "ea-grip";
  const GUARD1 = 0.42, SEG_H = 0.29, R_TIP = 0.033, R_BASE = 0.054, BLADE1 = GUARD1 + SEG_H * 3;
  const rAt = (yy: number) => R_BASE + (R_TIP - R_BASE) * Math.max(0, Math.min(1, (yy - GUARD1) / (BLADE1 - GUARD1)));
  const tip = grp(ea, 0, BLADE1 + 0.06, 0);
  tip.name = "ea-charge-tip";
  const GOLD = 0xe2b33a, GOLD_DARK = 0xa87a1c, GOLD_HI = 0xfff0a8, BLU = 0x16239a, BK = 0x050506, RED_GLOW = 0xff1a10;

  // 1. Pommel: bilah kapak pipih miring (trapesium) + kenop emas & cincin biru
  const hilt = new PB()
    .add(slab([[0.0, 0.0], [0.16, -0.035], [0.2, -0.13], [0.17, -0.15], [0.02, -0.075]], 0.012), GOLD, [-0.005, -0.33, 0], [0, 0, -0.18])
    .add(sph(0.026, 10, 8), GOLD, [0, -0.32, 0])
    .add(cyl(0.024, 0.03, 0.035, 10), GOLD_DARK, [0, -0.295, 0])
    .add(tor(0.024, 0.009, TAU, 12), BLU, [0, -0.272, 0], [PI / 2, 0, 0])
  // 2. Gagang emas tipis, sedikit melengkung (dua ruas miring halus)
    .add(cyl(0.017, 0.02, 0.2, 10), GOLD, [0.006, -0.16, 0], [0, 0, 0.05])
    .add(cyl(0.02, 0.017, 0.14, 10), GOLD, [0.002, 0.005, 0], [0, 0, -0.03])
    .add(tor(0.021, 0.006, TAU, 10), GOLD_DARK, [0.005, -0.065, 0], [PI / 2, 0, 0]);
  // 3. Guard: selongsong emas yang melebar menyambung pangkal bilah (r 0.082) + pelat-pelat runcing berlapis
  hilt.add(lathe([[0.022, 0.06], [0.04, 0.12], [0.062, 0.2], [0.08, 0.28], [0.086, 0.34], [0.074, 0.39], [R_BASE + 0.008, GUARD1]], 22), GOLD);
  hilt.add(tor(0.083, 0.01, TAU, 22), GOLD_HI, [0, 0.335, 0], [PI / 2, 0, 0]);
  hilt.add(tor(R_BASE + 0.006, 0.008, TAU, 20), GOLD_DARK, [0, GUARD1 - 0.004, 0], [PI / 2, 0, 0]);
  // pelat besar: titik runcing jauh di sisi & menyapu balik ke gagang (seperti mata panah terbalik)
  const plate: [number, number][] = [[0.06, GUARD1 - 0.005], [0.16, 0.4], [0.25, 0.32], [0.31, 0.2], [0.33, 0.05], [0.24, 0.13], [0.22, 0.02], [0.13, 0.08], [0.05, 0.14]];
  const plateIn: [number, number][] = [[0.09, 0.38], [0.16, 0.37], [0.23, 0.3], [0.27, 0.2], [0.2, 0.24], [0.13, 0.3]];
  const crescent: [number, number][] = [[0.1, 0.25], [0.13, 0.29], [0.17, 0.27], [0.16, 0.21], [0.12, 0.2]];
  const sweep: [number, number][] = [[0.19, 0.18], [0.29, 0.1], [0.28, 0.14], [0.21, 0.21]];
  const lip: [number, number][] = [[0.07, 0.41], [0.16, 0.4], [0.25, 0.32], [0.24, 0.31], [0.15, 0.385], [0.07, 0.395]];
  const plates = [
    { ang: 0.2, sc: 1, layer: 0 }, { ang: 0.2 + PI, sc: 0.95, layer: 0 },
    { ang: 0.2 + PI / 2, sc: 0.6, layer: 1 }, { ang: 0.2 - PI / 2, sc: 0.58, layer: 1 },
    { ang: 0.75, sc: 0.8, layer: 1 }, { ang: 0.75 + PI, sc: 0.78, layer: 1 },
  ];
  for (const P of plates) {
    const s3: [number, number, number] = [P.sc, P.layer ? 0.92 : 1, P.layer ? 0.8 : 1], dy = P.layer ? 0.02 : 0;
    hilt.add(slab(plate, 0.026), GOLD, [0, dy, 0], [0, P.ang, 0], s3);
    hilt.add(slab(lip, 0.03), GOLD_HI, [0, dy, 0], [0, P.ang, 0], s3);
    hilt.add(slab(plateIn, 0.032), BLU, [0, dy, 0], [0, P.ang, 0], s3);
    hilt.add(slab(crescent, 0.036), GOLD, [0, dy, 0], [0, P.ang, 0], s3);
    hilt.add(slab(sweep, 0.032), BLU, [0, dy, 0], [0, P.ang, 0], s3);
    // barisan aksara kecil biru di sepanjang tepi bawah pelat
    for (let i = 0; i < 7; i++) {
      const f = i / 6, ex = 0.12 + f * 0.17, ey = 0.11 - f * 0.05 + (i % 2) * 0.004;
      hilt.add(box(0.011, 0.007 + (i % 3) * 0.002, 0.034), BLU, [Math.cos(P.ang) * ex * P.sc, ey + dy, -Math.sin(P.ang) * ex * P.sc], [0, P.ang, 0.4 * (i % 2 ? 1 : -1)]);
    }
  }
  // bulatan biru (ukiran) di selongsong
  for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 + 0.6, yy = 0.2 + (i % 2) * 0.09, rr = 0.064 + (i % 2) * 0.016; hilt.add(cyl(0.02, 0.02, 0.012, 12), BLU, [Math.cos(a) * rr, yy, Math.sin(a) * rr], [0, -a, PI / 2]); }
  hilt.build(ea);

  // 4. Bilah: tiga ruas silinder hitam MERUNCING (lebar di pangkal → kecil di ujung) dengan sirkuit merah tebal
  const segs: THREE.Group[] = [];
  const W = 0.012;
  for (let i = 0; i < 3; i++) {
    const y0 = GUARD1 + SEG_H * i, yc = y0 + SEG_H / 2;
    const sg = grp(ea, 0, yc, 0);
    const h = SEG_H - 0.006, rb = rAt(y0), rt = rAt(y0 + SEG_H);
    const pb = new PB().add(cyl(rt, rb, h, 22), BK, [0, 0, 0]);
    const rLoc = (ly: number) => rAt(yc + ly) + 0.0015;
    // garis sirkuit di permukaan: dari (a1, y1) ke (a2, y2) — local y relatif tengah ruas
    const run = (pts: [number, number][]) => {
      for (let j = 0; j < pts.length - 1; j++) {
        const [a1, y1] = pts[j]!, [a2, y2] = pts[j + 1]!;
        const am = (a1 + a2) / 2, ym = (y1 + y2) / 2, r = rLoc(ym);
        const dx = r * (a2 - a1), dyy = y2 - y1, L = Math.hypot(dx, dyy);
        pb.add(box(L + W * 0.9, W, 0.008), RED_GLOW, [Math.cos(am) * r, ym, Math.sin(am) * r], [0, -am - PI / 2, Math.atan2(dyy, dx)], 1, "glow");
      }
    };
    const hh = h / 2;
    for (let c = 0; c < 3; c++) {
      const a = (c * TAU) / 3 + i * 0.9;
      // garis bertangga panjang (seperti jalur sirkuit) yang naik melintasi ruas
      run([[a, -hh * 0.92], [a + 0.32, -hh * 0.92], [a + 0.52, -hh * 0.45], [a + 0.95, -hh * 0.45], [a + 1.12, hh * 0.05], [a + 1.5, hh * 0.05]]);
      // chevron "Λ" khas di foto
      run([[a + 0.25, hh * 0.85], [a + 0.55, hh * 0.35], [a + 0.85, hh * 0.85]]);
      // kait pendek bersudut
      run([[a + 1.55, hh * 0.55], [a + 1.8, hh * 0.85]]);
    }
    pb.add(tor(rb + 0.002, 0.005, TAU, 22), 0x1a0606, [0, -hh, 0], [PI / 2, 0, 0]);
    pb.build(sg);
    segs.push(sg);
  }
  // 5. Ujung bilah: tutup emas KECIL (selebar ujung bilah) + kuncup runcing
  new PB()
    .add(cyl(0.03, R_TIP + 0.004, 0.026, 16), GOLD, [0, BLADE1 + 0.012, 0])
    .add(tor(R_TIP, 0.006, TAU, 14), GOLD_DARK, [0, BLADE1 + 0.002, 0], [PI / 2, 0, 0])
    .add(sph(0.02, 10, 8), GOLD, [0, BLADE1 + 0.034, 0])
    .add(cone(0.01, 0.055, 6), GOLD_HI, [0, BLADE1 + 0.066, 0])
    .build(ea);
  // 6. Aura merah halus + aura emas lembut
  const glow = glowSprite(0xff2211, 1.15, 0.12);
  glow.position.y = (GUARD1 + BLADE1) / 2;
  ea.add(glow);
  const goldAura = glowSprite(0xffd257, 1.6, 0.22);
  goldAura.position.y = (GUARD1 + BLADE1) / 2;
  ea.add(goldAura);
  return { ea, root: ea, segs, glow };
}

/** Lempeng pipih dari kontur (x, z) di bidang XZ, tebal `d` pada sumbu Y (senjata menghadap +Z). */
function slabXZ(pts: readonly (readonly [number, number])[], d: number) {
  const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -d / 2); g.rotateX(PI / 2); g.clearGroups();
  return g;
}
/** REVISI v19 — senjata combo Raja Pahlawan (dicabut dari portal, DIPEGANG Gilgamesh). Semua menghadap +Z, gagang di z≈0. */
function gilArsenal(foreR: THREE.Object3D, foreL: THREE.Object3D) {
  const tb = treasureBuilders();
  const G = 0xf0c24a, G2 = 0xb8862a, P = 0xfff4c8, RB = 0xd0182a, BL = 0x2a48c8;
  type W = { g: THREE.Group; aura: THREE.MeshBasicMaterial; glow: THREE.Sprite };
  const mk = (pb: PB, parent: THREE.Object3D, S: number, hold: number, armExt = true): W => {
    const g = new THREE.Group(); g.position.set(0, -0.3, 0); parent.add(g);
    const inner = new THREE.Group(); if (armExt) inner.rotation.x = PI / 2; inner.scale.setScalar(S);
    if (armExt) inner.position.y = -hold * S; g.add(inner);
    const geo = pb.geometry("lit"); pb.build(inner); outline(inner);
    const aura = goldAuraMaterial(0);
    if (geo) { const sh = new THREE.Mesh(geo, aura); sh.scale.setScalar(1.12); sh.userData["noOutline"] = true; inner.add(sh); }
    const glow = glowSprite(0xffd257, 1.4, 0); g.add(glow); glow.position.y = armExt ? -0.35 : 0;
    g.visible = false;
    return { g, aura, glow };
  };
  // 0 pedang emas (harta GOB), 1 tombak daun, 2 kapak bermata ganda
  const sword = mk(tb[0]!, foreR, 0.55, -0.46);
  const spear = mk(tb[1]!, foreR, 0.62, -0.35);
  const axe = mk(tb[3]!, foreR, 0.62, -0.62);
  // 3 keris raja: bilah emas-pamor berluk 7 meliuk, ganja lebar, hulu melengkung berpermata
  const kpb = new PB();
  const N = 28, L0 = 0.08, L1 = 0.95, edgeL: [number, number][] = [], edgeR: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, z = L0 + (L1 - L0) * u, w = 0.07 * (1 - u * 0.75) + 0.012, wave = Math.sin(u * PI * 7) * 0.028 * (1 - u * 0.6);
    edgeL.push([wave - w, z]); edgeR.push([wave + w, z]);
  }
  const kBlade: [number, number][] = [...edgeR, [Math.sin(PI * 7) * 0.01, L1 + 0.06], ...edgeL.reverse()];
  kpb.add(slabXZ(kBlade, 0.022), 0xe8d290);
  kpb.add(slabXZ(kBlade.map(([x, z]) => [x * 0.45, z] as [number, number]), 0.03), 0xb89a52);          // alur pamor
  kpb.add(slabXZ([[-0.15, 0.0], [0.13, 0.0], [0.17, 0.05], [0.1, 0.1], [-0.08, 0.1], [-0.13, 0.06]], 0.05), G);  // ganja
  kpb.add(cyl(0.032, 0.04, 0.08, 10), G2, [0, 0, -0.04], [PI / 2, 0, 0]);                                   // mendak
  kpb.add(oct(0.03), RB, [0, 0.03, -0.04]);
  kpb.add(taper([[0, 0, -0.08], [0.01, 0, -0.18], [0.04, 0, -0.28], [0.09, 0, -0.33]], 0.04, 0.03, 10, 8), G);  // hulu melengkung
  kpb.add(sph(0.035, 10, 8), G, [0.1, 0, -0.34]).add(oct(0.025), BL, [0.1, 0.03, -0.34]);
  const keris = mk(kpb, foreR, 1.0, -0.18);
  // 4 busur emas (tangan kiri): dua lengan busur melengkung (recurve) ber-ukiran, sayap emas di pegangan, tali cahaya
  const bpb = new PB();
  const limb = (sd: number) => new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, sd * 0.06), new THREE.Vector3(0, -0.07, sd * 0.28), new THREE.Vector3(0, -0.03, sd * 0.5), new THREE.Vector3(0, 0.08, sd * 0.64), new THREE.Vector3(0, 0.05, sd * 0.72)]);
  for (const sd of [1, -1]) {
    bpb.add(new THREE.TubeGeometry(limb(sd), 24, 0.022, 8, false), G);
    bpb.add(new THREE.TubeGeometry(limb(sd), 24, 0.012, 6, false), P, [0.012, 0, 0]);
    bpb.aim(cone(0.03, 0.12, 5), G2, [0, 0.07, sd * 0.74], [0, -0.3, sd]);
    bpb.add(slab([[0, 0], [0.05, 0.06], [0.13, 0.05], [0.18, -0.02], [0.08, -0.01]], 0.02), G, [0, -0.04, sd * 0.16], [PI / 2, PI / 2 + (sd > 0 ? 0 : PI), 0]);
  }
  bpb.add(cyl(0.03, 0.03, 0.14, 10), 0x7a2a18, [0, 0, 0], [PI / 2, 0, 0]).add(oct(0.045), RB, [0, -0.04, 0]);
  const bow = mk(bpb, foreL, 1.0, 0, false);
  const TIP = 0.05, TIPZ = 0.72;
  const strPos = new Float32Array(9);
  const strGeo = new THREE.BufferGeometry(); strGeo.setAttribute("position", new THREE.BufferAttribute(strPos, 3));
  const string = new THREE.Line(strGeo, new THREE.LineBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.95, fog: false }));
  string.frustumCulled = false; bow.g.add(string);
  const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 1, 6), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const arrowGlow = glowSprite(0xffd257, 0.5, 0); bow.g.add(arrow, arrowGlow);
  const setString = (draw: number) => {
    const ny = TIP + draw * 0.55;
    strPos.set([0, TIP, TIPZ, 0, ny, 0, 0, TIP, -TIPZ]); strGeo.attributes["position"]!.needsUpdate = true;
    const a0 = ny, a1 = -0.38, len = a0 - a1; arrow.position.set(0, (a0 + a1) / 2, 0); arrow.scale.set(1, len, 1);
    (arrow.material as THREE.MeshBasicMaterial).opacity = draw > 0.05 ? 0.9 : 0; arrowGlow.position.set(0, a1, 0); arrowGlow.material.opacity = draw * 0.8; arrowGlow.scale.setScalar(0.3 + draw * 0.5);
  };
  setString(0);
  return { list: [sword, spear, axe, keris, bow], setString };
}

export function gilgamesh(): HeroView & { rig: Rig; shins: THREE.Object3D[]; fores: THREE.Object3D[] } {
  // REVISI HD (referensi Fate/Extella & artwork zirah emas): wajah tajam mata merah, rambut emas disisir ke atas-belakang
  // berjumbai runcing + beberapa helai jatuh di dahi, anting emas, zirah emas berlapis (dada bergaris navy, pauldron bulat
  // besar 3 lapis, gauntlet & greave emas), dalaman navy, KAIN MERAH panjang di pinggang yang berkibar lentur (SkinnedMesh + pegas).
  // Tubuh memakai animeBody bersendi (siku & lutut) + bahu menyatu; gerakan dihaluskan (tidak kaku).
  const r=makeRig(1.18);
  const G=0xeab845,G2=0xc8922a,G3=0x9a6a18,GL=0xfff0b0,NV=0x161b38,NV2=0x252c5c,LINE=0x1c2766,SK=0xf6dfca;
  const HAIR=0xf7d55a,HAIR_SH=0xd59b26,HAIR_HI=0xfff2a6,RED=0xb8141f,RED2=0x6e0a12;
  const J=animeBody(r,{skin:SK,top:NV,arm:NV,hand:G,leg:NV,boot:G2,w:1.1,jointed:true});
  const fores=J.fore,shins=J.shin;
  // ---------- Kepala ----------
  const hd=animeSkull(new PB(),SK,false,0.93);
  for(const s of [-1,1]){
    hd.add(cyl(0.005,0.005,0.03,6),G,[s*0.152,-0.035,0.005])
      .add(plate([[0,0.022],[0.02,0],[0,-0.03],[-0.02,0]],0.01,0.003),G,[s*0.154,-0.072,0.005],[0,PI/2,0])
      .add(sph(0.008,8,6),0xc8141c,[s*0.16,-0.072,0.005],Z,1,"glow");
  }
  const fc=animeFace(new PB(),{eye:0xc0141e,eye2:0xff6a44,iris3:0x560308,lash:0x3a2410,brow:0xc08a26,sharp:0.9,lip:0xc07a6c,pupil:0x220103,irisGlow:true});
  fc.add(box(0.012,0.004,0.006),0xb06258,[0.017,-0.079,0.137],[0,0.3,0.45]);   // sudut senyum sinis
  // Rambut: tempurung + jumbai runcing disisir ke atas & belakang
  hd.add(sph(0.163,24,18),HAIR,[0,0.06,-0.035],Z,[1.03,0.95,1.0]);
  const lock=(pts:V3[],r0:number,c:number)=>hd.add(taper(pts,r0,0.002,12,8),c);
  const N=13;
  for(let i=0;i<N;i++){
    const a=-1.25+(2.5*i)/(N-1),sa=Math.sin(a),ca=Math.cos(a),k=1-Math.abs(a)/1.6;
    const rx=sa*0.132,ry=0.095+k*0.02,rz=ca*0.118-0.012;
    lock([[rx,ry,rz],[rx*1.02,ry+0.07,rz-0.01],[rx*0.95,ry+0.13+k*0.03,rz-0.075],[sa*0.15,0.19+k*0.06,-0.15-k*0.03]],0.032,i%3===0?HAIR_HI:i%3===1?HAIR:HAIR_SH);
  }
  for(let i=0;i<8;i++){
    const a=PI*0.62+(PI*0.76*i)/7,sa=Math.sin(a),ca=Math.cos(a);
    lock([[sa*0.12,0.1,ca*0.12],[sa*0.15,0.09,ca*0.16],[sa*0.17,0.04+(i%2)*0.03,ca*0.22]],0.035,i%2?HAIR_SH:HAIR);
  }
  for(const s of [-1,1]){
    lock([[s*0.14,0.06,0.05],[s*0.165,0.05,0.0],[s*0.18,0.06,-0.08]],0.03,HAIR);
    lock([[s*0.135,0.12,0.06],[s*0.17,0.15,-0.02],[s*0.2,0.17,-0.1]],0.026,HAIR_HI);
  }
  // beberapa helai jatuh di dahi (ciri khas)
  lock([[0.01,0.15,0.12],[0.03,0.12,0.15],[0.045,0.06,0.162],[0.04,0.02,0.163]],0.012,HAIR);
  lock([[-0.01,0.15,0.12],[-0.025,0.11,0.152],[-0.03,0.06,0.16]],0.01,HAIR_HI);
  lock([[0.05,0.14,0.11],[0.07,0.1,0.14],[0.085,0.06,0.148]],0.009,HAIR_SH);
  hd.build(r.head);
  buildFace(fc,r.head);
  // ---------- Zirah dada ----------
  const ch=new PB()
    .add(lathe([[0.12,0.03],[0.13,0.1],[0.152,0.2],[0.17,0.31],[0.172,0.38],[0.15,0.44],[0.095,0.47],[0.06,0.48]],32),G,Z,Z,[1,1,0.75])
    .add(lathe([[0.062,0.46],[0.056,0.52],[0.052,0.57]],20),NV2,Z,Z,[1,1,0.95])
    .add(hring(0.172,0.012,TAU,48),G2,[0,0.2,0],[PI/2,0,0],[1,0.75,1])
    .add(hring(0.13,0.014,TAU,40),G2,[0,0.035,0],[PI/2,0,0],[1,0.76,1]);
  const zf=(x:number,y:number)=>Math.sqrt(Math.max(0,0.172*0.172-x*x))*0.75+0.004-(y<0.2?0.02*(0.2-y)/0.2:0);
  // pola "bintang" navy memancar di dada + garis vertikal dari kerah
  ch.add(sph(0.022,12,10),LINE,[0,0.32,zf(0,0.32)],Z,[1,1,0.45]);
  for(const ang of [-2.5,-1.85,-1.2,1.2,1.85,2.5,PI]){
    const L=ang===PI?0.17:0.13,pts:V3[]=[];
    for(let j=0;j<=4;j++){const u=j/4,x=Math.sin(ang)*L*u,y=0.32-Math.cos(ang)*L*u;pts.push([x,y,zf(x,y)]);}
    ch.add(taper(pts,0.007,0.004,8,5),LINE);
  }
  { const pts:V3[]=[];for(let j=0;j<=4;j++){const y=0.34+j*0.03;pts.push([0,y,zf(0,y)-0.002*j]);}ch.add(taper(pts,0.007,0.006,8,5),LINE); }
  ch.add(plate([[-0.14,0.0],[0.14,0.0],[0.12,0.34],[-0.12,0.34]],0.03,0.006),G2,[0,0.08,-0.115]);  // pelat punggung
  ch.build(r.torso);
  // ---------- Pauldron bulat besar 3 lapis (ikut lengan) & gauntlet emas ----------
  const dome=(rad:number)=>lathe([[0.001,0.07],[rad*0.5,0.062],[rad*0.82,0.035],[rad,-0.01],[rad*1.02,-0.05]],28);
  for(const [i,arm] of [r.armL,r.armR].entries()){
    const s=i===0?1:-1;
    const pp=new PB();
    for(let k=0;k<3;k++){
      pp.add(dome(0.135-k*0.012),k===1?G2:G,[s*(0.025+k*0.022),0.03-k*0.06,0],[0,0,-s*(0.32+k*0.16)],[1.1,1,1.05]);
      pp.add(hring(0.135-k*0.012,0.007,TAU,40),LINE,[s*(0.025+k*0.022),0.03-k*0.06-0.045,0],[PI/2,0,s*(0.32+k*0.16)],[1.1,1.05,1]);
    }
    pp.add(sph(0.022,10,8),LINE,[s*0.075,0.075,0.08],Z,[1,0.6,0.5]);
    pp.add(hring(0.05,0.008,TAU,32),G,[0,-0.2,0],[PI/2,0,0]).add(hring(0.05,0.006,TAU,32),G2,[0,-0.23,0],[PI/2,0,0]);
    pp.build(arm);
    const gp=new PB()
      .add(lathe([[0.046,0.01],[0.052,-0.06],[0.05,-0.16],[0.042,-0.25]],22),G)
      .add(hring(0.05,0.006,TAU,32),LINE,[0,-0.07,0],[PI/2,0,0])
      .add(hring(0.048,0.006,TAU,32),LINE,[0,-0.17,0],[PI/2,0,0])
      .add(plate([[0,0.04],[0.03,0],[0,-0.1],[-0.03,0]],0.012,0.004),G2,[s*0.045,-0.1,0],[0,s*PI/2,0])
      .add(sph(0.043,14,10),G2,[0,0.0,0]);
    gp.build(fores[i]!);
  }
  // rantai Enkidu melilit lengan kiri
  const chn=new PB();for(let i=0;i<14;i++){const t=i/13,th=t*TAU*2.8,rad=0.07+Math.sin(t*PI)*0.01;chn.add(tor(0.014,0.0045,TAU,8),i%2?0xd9d4c0:G,[Math.cos(th)*rad,-0.04-t*0.2,Math.sin(th)*rad],[0.3,th,0.4]);}chn.build(fores[0]!);
  // ---------- Pinggul: sabuk emas, tasset bergigi navy, panel depan panjang ----------
  const sk=new PB()
    .add(lathe([[0.125,0.03],[0.15,-0.05],[0.16,-0.15],[0.155,-0.2]],28),NV,Z,Z,[1,1,0.8])
    .add(hring(0.16,0.022,TAU,48),G,[0,0.0,0],[PI/2,0,0],[1,0.8,1])
    .add(hring(0.162,0.008,TAU,48),LINE,[0,-0.02,0],[PI/2,0,0],[1,0.8,1])
    .add(plate([[-0.06,0.02],[0.06,0.02],[0.05,-0.56],[0,-0.62],[-0.05,-0.56]],0.016,0.004),G,[0,-0.03,0.14],[0.06,0,0])
    .add(plate([[-0.012,0],[0.012,0],[0.008,-0.42],[-0.008,-0.42]],0.018,0.002),LINE,[0.0,-0.08,0.148],[0.06,0,0])
    .add(gem(0.02,0.05),0xc8141c,[0,-0.02,0.142],[PI/2,0,0],1,"glow");
  for(const s of [-1,1])for(let k=0;k<2;k++){
    const a=s*(0.7+k*0.6),x=Math.sin(a)*0.165,z=Math.cos(a)*0.135;
    sk.add(cloth(0.11,0.13,0.24-k*0.03,0.02,0.02,6,4),k?G2:G,[x,-0.02,z],[0.1,a,0]);
    for(let j=0;j<3;j++){const off=(j-1)*0.035;sk.aim(cone(0.014,0.05,3),LINE,[x+Math.cos(a)*off,-0.2+k*0.03,z-Math.sin(a)*off+Math.cos(a)*0.03],[0,1,0]);}
  }
  sk.build(r.hips);
  // ---------- Kain merah panjang di pinggang (lentur) ----------
  const cBones:THREE.Bone[]=[new THREE.Bone()];
  const capes:{bones:THREE.Bone[];a:number;s:Spring[]}[]=[];
  const capeParts:SkinPart[]=[];
  const CA=[-1.1,1.1,PI*0.72,-PI*0.72,PI];
  for(const a of CA){
    const back=Math.abs(a)>1.5,len=back?1.02:0.9,sa=Math.sin(a),ca=Math.cos(a);
    const line:V3[]=[0,0.25,0.5,0.75,1].map(u=>[sa*(0.17+u*0.1),-0.01-u*len,ca*(0.14+u*0.09)-(back?u*0.08:0)]);
    const bones=boneChain(cBones[0]!,line.slice(0,4),cBones);
    const base=cBones.length-4;
    capes.push({bones,a,s:bones.flatMap(()=>[new Spring(),new Spring()])});
    const NU=5,NVv=14,posA:number[]=[],colA:number[]=[],idx:number[]=[],c=new THREE.Color(),cf=grad(RED,RED2,0.25,1);
    const w0=back?0.17:0.13,w1=back?0.26:0.17;
    for(let j=0;j<=NVv;j++)for(let i=0;i<=NU;i++){
      const v=j/NVv,u=i/NU-0.5,w=w0+(w1-w0)*v,lx=sa*(0.17+v*0.1),lz=ca*(0.14+v*0.09)-(back?v*0.08:0);
      posA.push(lx+ca*u*w,-0.01-v*len-u*u*0.05*v,lz-sa*u*w+Math.sin((u+0.5)*PI)*0.01);
      cf(v,c);colA.push(c.r,c.g,c.b);
    }
    for(let j=0;j<NVv;j++)for(let i=0;i<NU;i++){const a0=j*(NU+1)+i,b0=a0+NU+1;idx.push(a0,b0,a0+1,a0+1,b0,b0+1);}
    const gg=new THREE.BufferGeometry();
    gg.setAttribute("position",new THREE.Float32BufferAttribute(posA,3));
    gg.setAttribute("color",new THREE.Float32BufferAttribute(colA,3));
    gg.setIndex(idx);gg.computeVertexNormals();
    const trim=new PB();
    for(const e of [-0.5,0.5]){const edge:V3[]=[];for(let j=0;j<=6;j++){const v=j/6,w=w0+(w1-w0)*v;edge.push([sa*(0.17+v*0.1)+ca*e*w,-0.01-v*len-0.0125*v,ca*(0.14+v*0.09)-(back?v*0.08:0)-sa*e*w]);}trim.add(taper(edge,0.006,0.005,24,5),G);}
    const wf=chainWeights(line,bones.map((_,k)=>base+k),0,0.05);
    capeParts.push({geos:{lit:gg},weigh:wf},{pb:trim,weigh:wf});
  }
  buildSkinned(r.hips,cBones,capeParts);
  // ---------- Kaki: pelat paha emas, lutut runcing, greave & sabaton emas ----------
  for(const [i,leg] of [r.legL,r.legR].entries()){
    new PB()
      .add(cloth(0.1,0.09,0.24,0.03,0,6,4),G,[0,-0.08,0.06],[-0.05,0,0])
      .add(hring(0.07,0.006,TAU,32),LINE,[0,-0.3,0],[PI/2,0,0])
      .add(sph(0.068,14,10),G,[0,-0.43,0.03],Z,[1,1.05,0.95])
      .aim(cone(0.04,0.13,6),G2,[0,-0.4,0.08],[0,0.55,1])
      .build(leg);
    new PB()
      .add(lathe([[0.062,0.0],[0.066,-0.1],[0.056,-0.28],[0.06,-0.37]],22),G,[0,0,0.002])
      .add(hring(0.064,0.006,TAU,32),LINE,[0,-0.12,0],[PI/2,0,0])
      .add(hring(0.058,0.006,TAU,32),LINE,[0,-0.24,0],[PI/2,0,0])
      .add(box(0.11,0.07,0.22),G2,[0,-0.44,0.04])
      .aim(cone(0.045,0.14,4),G,[0,-0.44,0.18],[0,0,1])
      .aim(cone(0.03,0.1,4),G,[0,-0.4,-0.07],[0,0.5,-1])
      .build(shins[i]!);
  }
  const vim=grp(r.root),vb=new PB();for(let i=0;i<3;i++)vb.add(tor(0.4+i*0.22,0.012,TAU,32),i===1?GL:G,Z,[PI/2,0,0],1,"glow");vb.build(vim);
  const vglow=glowSprite(0xffd866,2.4,0.35);vglow.position.y=0.05;vim.add(vglow);
  const aura=glowSprite(GL,1.4,0.25);aura.position.set(0,0.35,0);r.torso.add(aura);
  const gateAura=glowSprite(0xffc740,3.8,0.3);gateAura.position.set(0,0.1,0);r.torso.add(gateAura);
  const gateVeil=new THREE.Mesh(sph(1,16,12),new THREE.MeshBasicMaterial({color:0xffcf55,transparent:true,opacity:0.055,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));gateVeil.scale.set(0.85,1.4,0.65);r.torso.add(gateVeil);
  // Ea digenggam tangan kanan (ikut tekukan siku)
  const {ea,segs,glow}=buildEa(fores[1]!,-0.31);
  // REVISI v19: senjata combo Raja Pahlawan (pedang, tombak, kapak, keris, busur emas)
  const ars=gilArsenal(fores[1]!,fores[0]!);
  // REVISI R Merodach (hero playable): pedang purba dicabut dari portal samping & dipakai menerjang (tak dipakai boss — boss punya sendiri)
  const meroGrp=new THREE.Group();meroGrp.position.set(0,-0.3,0);fores[1]!.add(meroGrp);
  // REVISI v15: model Merodach BARU (merodachHD) — pedang suci lebar berbentuk daun, sayap guard emas, alur cahaya biru
  const MS=0.5,meroPB=merodachHD(),meroGeo=meroPB.geometry("lit")!;
  const meroMesh=new THREE.Group();meroMesh.rotation.x=PI/2;meroMesh.scale.setScalar(MS);meroMesh.position.y=-0.42*MS;meroPB.build(meroMesh);
  const meroAuraMat=goldAuraMaterial(0.22);const meroAura=new THREE.Mesh(meroGeo,meroAuraMat);meroAura.rotation.x=PI/2;meroAura.scale.set(MS*1.22,MS*1.22,MS*1.03);meroAura.position.y=-0.42*MS;
  meroGrp.add(meroMesh);outline(meroGrp);meroGrp.add(meroAura);meroGrp.visible=false;
  const smJ:THREE.Object3D[]=[r.armL,r.armR,fores[0]!,fores[1]!,r.legL,r.legR,shins[0]!,shins[1]!,r.torso,r.head];
  const smP=new Float32Array(smJ.length*3);let smInit=false;
  const legS=[new Spring(),new Spring()];
  let prevYaw=0,turn=0;
  const TP=gilTPhase(),QP=gilQPhase();
  const cl=(v:number)=>Math.max(0,Math.min(1,v)),sm=(v:number)=>{const u=cl(v);return u*u*(3-2*u);},lerp=(a0:number,b0:number,u:number)=>a0+(b0-a0)*u;
  const _gwp=new THREE.Vector3();
  /** REVISI v19 pose combo Raja Pahlawan. k = progres gerakan 0..1. */
  function gilCombo(step:number,k:number){
    const st=step%5;
    if(st===0){
      // PEDANG: meraih ke portal di belakang bahu kanan → tebasan mendatar lebar kanan→kiri
      if(k<0.22){const u=sm(k/0.22);r.armR.rotation.set(lerp(-0.4,-2.5,u),0,lerp(-0.3,-0.9,u));fores[1]!.rotation.x=-0.6;r.torso.rotation.set(0.02,-0.55*u,0);}
      else{const u=sm((k-0.22)/0.3);r.armR.rotation.set(lerp(-2.0,-1.45,Math.min(1,u*2)),0,lerp(-1.0,0.35,u));fores[1]!.rotation.x=-0.1;r.torso.rotation.set(0.12,lerp(-0.75,0.85,u),0);r.hips.rotation.y=lerp(-0.25,0.3,u);
        r.legL.rotation.x=-0.35;r.legR.rotation.x=0.25;shins[0]!.rotation.x=0.3;}
      r.armL.rotation.set(0.25,0,0.6);fores[0]!.rotation.x=-1.25;r.head.rotation.set(0,0.1,0);
    }else if(st===1){
      // TOMBAK: cabut dari portal samping kanan → tarik ke belakang → TUSUK lurus jauh
      if(k<0.25){const u=sm(k/0.25);r.armR.rotation.set(-0.35,0,lerp(-0.3,-1.3,u));fores[1]!.rotation.x=-0.2;r.torso.rotation.set(0,-0.3*u,0);r.head.rotation.set(0,-0.4*u,0);}
      else if(k<0.45){const u=sm((k-0.25)/0.2);r.armR.rotation.set(lerp(-0.35,-1.3,u),0,lerp(-1.3,-0.35,u));fores[1]!.rotation.x=lerp(-0.2,-1.5,u);r.torso.rotation.set(0,-0.45,0);r.head.rotation.set(0,0.2,0);}
      else{const u=sm((k-0.45)/0.12);r.armR.rotation.set(-1.55,0,lerp(-0.35,-0.05,u));fores[1]!.rotation.x=lerp(-1.5,0,u);r.torso.rotation.set(0.25*u,lerp(-0.45,0.15,u),0);r.head.rotation.set(0,0,0);
        r.legL.rotation.x=-0.75*u;r.legR.rotation.x=0.55*u;shins[0]!.rotation.x=0.5*u;shins[1]!.rotation.x=0.3*u;}
      r.armL.rotation.set(0.3,0,0.65);fores[0]!.rotation.x=-1.1;
    }else if(st===2){
      // KAPAK: tangan ke portal di atas kepala → MELOMPAT sambil mengangkat kapak → menghujam ke bawah
      const hop=k<0.18?0:k<0.62?Math.sin(((k-0.18)/0.44)*PI)*0.85:0;r.body.position.y+=hop;
      if(k<0.18){const u=sm(k/0.18);r.armR.rotation.set(lerp(-0.4,-2.95,u),0,-0.15);fores[1]!.rotation.x=-0.2;r.head.rotation.set(-0.35*u,0,0);shins[0]!.rotation.x=shins[1]!.rotation.x=0.35*u;}
      else if(k<0.55){const u=sm((k-0.18)/0.37);r.armR.rotation.set(lerp(-2.95,-3.5,u),0,-0.12);r.armL.rotation.set(lerp(0.25,-2.6,u),0,0.25);fores[1]!.rotation.x=-0.5*u;fores[0]!.rotation.x=-0.6;r.torso.rotation.set(-0.25*u,0,0);r.head.rotation.set(-0.2,0,0);
        r.legL.rotation.x=-0.7*u;r.legR.rotation.x=-0.2*u;shins[0]!.rotation.x=0.9*u;shins[1]!.rotation.x=0.8*u;}
      else{const u=sm((k-0.55)/0.09);r.armR.rotation.set(lerp(-3.5,-0.75,u),0,-0.1);r.armL.rotation.set(lerp(-2.6,-0.9,u),0,0.25);fores[1]!.rotation.x=-0.05;fores[0]!.rotation.x=-0.4;r.torso.rotation.set(lerp(-0.25,0.5,u),0,0);r.head.rotation.set(0.15,0,0);
        r.legL.rotation.x=-0.6;r.legR.rotation.x=0.45;shins[0]!.rotation.x=0.7;shins[1]!.rotation.x=0.6;}
      if(k<0.18)r.armL.rotation.set(0.25,0,0.6);
    }else if(st===3){
      // KERIS: cabut dari portal rendah di depan → tebasan NAIK dari bawah ke atas
      if(k<0.25){const u=sm(k/0.25);r.armR.rotation.set(lerp(-0.4,0.45,u),0,lerp(-0.3,-0.45,u));fores[1]!.rotation.x=-0.25;r.torso.rotation.set(0.35*u,-0.2*u,0);r.head.rotation.set(0.2*u,0,0);
        r.legL.rotation.x=-0.4*u;shins[0]!.rotation.x=0.6*u;shins[1]!.rotation.x=0.4*u;}
      else{const u=sm((k-0.25)/0.22);r.armR.rotation.set(lerp(0.45,-2.75,u),0,lerp(-0.45,-0.25,u));fores[1]!.rotation.x=-0.1;r.torso.rotation.set(lerp(0.35,-0.22,u),lerp(-0.2,0.25,u),0);r.head.rotation.set(lerp(0.2,-0.3,u),0,0);
        r.legL.rotation.x=lerp(-0.4,-0.1,u);r.legR.rotation.x=0.15;}
      r.armL.rotation.set(0.25,0,0.6);fores[0]!.rotation.x=-1.25;
    }else{
      // BUSUR EMAS: tangan kiri ke portal kiri → busur direntangkan, tangan kanan menarik tali → lepas laser emas → hentakan
      if(k<0.2){const u=sm(k/0.2);r.armL.rotation.set(-0.4,0,lerp(0.4,1.3,u));fores[0]!.rotation.x=-0.2;r.head.rotation.set(0,0.4*u,0);r.armR.rotation.set(0.1,0,-0.2);fores[1]!.rotation.x=-0.3;}
      else if(k<0.55){const u=sm((k-0.2)/0.3);r.armL.rotation.set(lerp(-0.4,-1.55,u),0,lerp(1.3,0.15,u));fores[0]!.rotation.x=0;r.armR.rotation.set(lerp(0.1,-1.5,u),0,lerp(-0.2,0.3,u));fores[1]!.rotation.x=lerp(-0.3,-2.1,u);
        r.torso.rotation.set(-0.04,-0.45*u,0);r.head.rotation.set(0,0.45*u,0);r.legL.rotation.x=-0.3*u;r.legR.rotation.x=0.25*u;}
      else{const u=sm((k-0.55)/0.12);r.armL.rotation.set(-1.55+u*0.25,0,0.15);fores[0]!.rotation.x=-0.1*u;r.armR.rotation.set(-1.5+u*0.4,0,0.3+u*0.5);fores[1]!.rotation.x=-2.1+u*1.6;r.torso.rotation.set(-0.12*u,-0.45,0);r.head.rotation.set(0,0.45,0);r.legL.rotation.x=-0.3;r.legR.rotation.x=0.25;}
    }
  }
  /** PASIF Ea Terbangun: 4 gerakan serangan dasar memakai Ea — tebas kanan→kiri, TUSUK bor, tebas naik balik, putar-hempas. */
  function eaCombo(step:number,k:number){
    const st=step%4;
    if(st===0){
      if(k<0.25){const u=sm(k/0.25);r.armR.rotation.set(lerp(-0.6,-1.9,u),0,lerp(-0.3,-1.25,u));fores[1]!.rotation.x=-0.35;r.torso.rotation.set(0.04,-0.6*u,0);}
      else{const u=sm((k-0.25)/0.3);r.armR.rotation.set(-1.5,0,lerp(-1.25,0.7,u));fores[1]!.rotation.x=-0.08;r.torso.rotation.set(0.14,lerp(-0.6,0.8,u),0);r.hips.rotation.y=lerp(-0.25,0.3,u);r.legL.rotation.x=-0.4;r.legR.rotation.x=0.3;shins[0]!.rotation.x=0.35;}
      r.armL.rotation.set(0.25,0,0.6);fores[0]!.rotation.x=-1.25;
    }else if(st===1){
      if(k<0.35){const u=sm(k/0.35);r.armR.rotation.set(lerp(-0.6,-1.35,u),0,-0.25);fores[1]!.rotation.x=lerp(-0.3,-1.6,u);r.torso.rotation.set(0,-0.5*u,0);r.armL.rotation.set(-1.2*u,0,0.4);fores[0]!.rotation.x=-0.3;}
      else{const u=sm((k-0.35)/0.14);r.armR.rotation.set(-1.58,0,-0.05);fores[1]!.rotation.x=lerp(-1.6,0,u);r.torso.rotation.set(0.28*u,lerp(-0.5,0.15,u),0);r.armL.rotation.set(0.5,0,0.5);fores[0]!.rotation.x=-0.6;
        r.legL.rotation.x=-0.85*u;r.legR.rotation.x=0.6*u;shins[0]!.rotation.x=0.55*u;shins[1]!.rotation.x=0.3*u;}
      r.head.rotation.set(0,0,0);
    }else if(st===2){
      if(k<0.25){const u=sm(k/0.25);r.armR.rotation.set(lerp(-0.6,0.35,u),0,lerp(-0.3,0.5,u));fores[1]!.rotation.x=-0.2;r.torso.rotation.set(0.3*u,0.4*u,0);r.legL.rotation.x=-0.4*u;shins[0]!.rotation.x=0.55*u;}
      else{const u=sm((k-0.25)/0.25);r.armR.rotation.set(lerp(0.35,-2.7,u),0,lerp(0.5,-0.6,u));fores[1]!.rotation.x=-0.1;r.torso.rotation.set(lerp(0.3,-0.2,u),lerp(0.4,-0.35,u),0);r.head.rotation.set(-0.25*u,0,0);}
      r.armL.rotation.set(0.25,0,0.6);fores[0]!.rotation.x=-1.2;
    }else{
      // putaran penuh lalu Ea dihempaskan ke tanah (pusaran angin merah)
      const spin=k<0.45?sm(k/0.45)*TAU:TAU;r.torso.rotation.set(0.1,spin,0);
      if(k<0.45){r.armR.rotation.set(-1.55,0,-1.0);fores[1]!.rotation.x=-0.05;}
      else{const u=sm((k-0.45)/0.15);r.armR.rotation.set(lerp(-2.9,-0.7,u),0,-0.1);fores[1]!.rotation.x=-0.05;r.torso.rotation.set(lerp(-0.2,0.5,u),0,0);
        r.legL.rotation.x=-0.6;r.legR.rotation.x=0.45;shins[0]!.rotation.x=0.7;shins[1]!.rotation.x=0.6;}
      r.armL.rotation.set(0.35,0,0.7);fores[0]!.rotation.x=-0.8;
    }
  }
  let eaSc=0;
  return {root:r.root,rig:r,shins,fores,update(g,a,emit){r.body.rotation.y=0;
    const hero=Array.isArray((g as Partial<Game>).heroes);
    const dt=Math.min(1/30,Math.max(1/240,a.dt||1/60)),t=a.t,mv=a.mv,still=1-Math.min(1,mv*2.5);
    const clc=hero?(g as Game).practice?.clash??null:null,clFake=hero?clashPlayableEa(g as Game):null,clOn=!!clc&&clc.ph>0&&!clFake;
    const inAir=clOn||!!clFake||!!g.gate||!!g.ea||!!g.gilBreak||!!g.gobWall||(hero&&!!(g as Game).gilEaSk)||g.p.y>1.8;
    walkPose(r,a,inAir?0.08:0.5,inAir?0.04:0.32);
    // REVISI FIX: pose khusus (Enuma Elish / Raungan / Merodach) memutar kaki ke samping (sumbu y/z) — walkPose hanya
    // mengatur sumbu x, jadi sisa putaran itu tertinggal (kaki masih MENGANGKANG setelah ulti). Reset tiap frame ke netral.
    r.legL.rotation.y=r.legL.rotation.z=0;r.legR.rotation.y=r.legR.rotation.z=0;
    // ---- lokomosi angkuh & luwes: lutut menekuk saat kaki terayun, badan memutar berlawanan pinggul, siku santai
    const ph=a.walk,sw=Math.sin(ph)*mv;
    const kneeL=inAir?0.25:mv*(0.08+0.6*Math.max(0,Math.sin(ph+1.4)))+still*0.04,kneeR=inAir?0.3:mv*(0.08+0.6*Math.max(0,Math.sin(ph+1.4+PI)))+still*0.04;
    shins[0]!.rotation.set(kneeL,0,0);shins[1]!.rotation.set(kneeR,0,0);
    fores[0]!.rotation.set(-0.25-mv*0.35,0,0);fores[1]!.rotation.set(-0.2-mv*0.35,0,0);
    r.torso.rotation.y=-sw*0.12;r.hips.rotation.y=sw*0.08;
    r.torso.rotation.x=mv*0.12+(inAir?0.04:0);
    vim.rotation.y=a.t*0.6;vim.scale.setScalar(1+Math.sin(a.t*3)*0.04);
    aura.material.opacity=g.gate||g.ea||g.gobWall?0.35:0.2+Math.sin(a.t*3.5)*0.06;
    gateAura.visible=gateVeil.visible=!!g.gate;gateAura.material.opacity=0.28+Math.sin(a.t*3)*0.035;gateAura.scale.set(3.4,4.6,1);
    const e=g.ea??clFake,bk=g.gilBreak,wall=g.gobWall,md=hero?(g as Game).gilMero?.dash??null:null;
    // REVISI v10: saat T, Ea BELUM ada selama kolom sirkuit — baru keluar dari portal emas (tumbuh dari genggaman)
    // REVISI v19 T: Ea baru ada setelah bola emas berubah jadi portal (P6) — keluar dari portal di genggaman
    // REVISI v19 Q: Ea naik keluar dari portal emas DI ANTARA KAKI (QP.A→QP.B) sebelum digenggam
    // REVISI v20: Ea saat ADU Enuma Elish — keluar dari portal di genggaman (fase 3), lalu memudar setelah adu selesai
    const clEa=!clOn?0:clc!.ph===3?sm(clc!.t/0.9):clc!.ph===4?1:clc!.ph===5?((clc!.win??0)>0?1-sm((clc!.t-2.2)/0.5):1-sm((clc!.t-0.3)/0.5)):0;
    const eaGrow=clOn?clEa:bk&&!e?cl((bk.t-TP.P6-GIL_T.gate*0.1)/(GIL_T.gate*0.65)):e?(e.t<QP.A?0:sm((e.t-QP.A)/GIL_Q.portal)):1;
    // REVISI: jurus Ea (E Sumbu Badai / F Pilar Pemisah Langit) & R Ea "Bor Dimensi" (Merodach versi Ea)
    const es=hero?(g as Game).gilEaSk??null:null,mdEa=!!md?.ea;
    const eaMode=!clOn&&hero&&!!(g as Game).gilEaKey&&!e&&!bk&&!md&&!wall&&!g.gate&&!es;
    // REVISI v20 MULUS: skala Ea tidak lagi meloncat (muncul/hilang instan) — selalu tumbuh & menyusut halus
    const eaOn=clOn?clEa>0.01:((!!e?e.t>=QP.A:!!bk&&bk.t>=TP.P6&&eaGrow>0.01)||eaMode||!!es||mdEa)&&(!md||mdEa);
    const eaWant=eaOn?0.02+0.98*eaGrow*eaGrow*(3-2*eaGrow):0;
    eaSc+=(eaWant-eaSc)*(1-Math.exp(-(eaWant>eaSc?12:16)*dt));if(Math.abs(eaWant-eaSc)<0.003)eaSc=eaWant;
    ea.visible=eaSc>0.025;ea.scale.setScalar(Math.max(0.02,eaSc));
    ea.position.y=e&&e.t<QP.B?-0.31-(1-sm((e.t-QP.A)/GIL_Q.portal))*1.25:-0.31;
    meroGrp.visible=!!md&&!mdEa;if(md)meroAuraMat.opacity=0.18+Math.sin(a.t*6)*0.06;
    if(clOn){
      // REVISI v20 ADU KEKUATAN vs Enkidu: pose sendiri yang mulus per fase (dulu hanya pose melayang umum tanpa Ea)
      const C=ENKIDU.clash,ph=clc!.ph,ct=clc!.t,wn=clc!.win??0;
      const D=Math.hypot(clc!.ex-clc!.gx,clc!.ez-clc!.gz)||C.dist;
      const aimA=Math.atan2(D,g.p.y+2.5);
      r.legL.rotation.set(-0.18,0,0.08);r.legR.rotation.set(0.1,0,-0.08);shins[0]!.rotation.x=0.3;shins[1]!.rotation.x=0.22;
      const rest=()=>{r.armR.rotation.set(-0.3,0,-0.35);fores[1]!.rotation.x=-0.25;r.armL.rotation.set(0.25,0,0.6);fores[0]!.rotation.x=-1.2;r.head.rotation.set(0.1,0,0);r.torso.rotation.set(0.06,0,0);};
      const recoil=()=>{r.armR.rotation.set(0.35,0,-0.9);fores[1]!.rotation.x=-0.4;r.armL.rotation.set(0.35,0,0.9);fores[0]!.rotation.x=-0.4;r.head.rotation.set(-0.3,0,0);r.torso.rotation.set(-0.28,0,0);r.legL.rotation.x=0.35;r.legR.rotation.x=0.5;};
      if(ph===1){const u=sm(ct/C.rise);
        r.armR.rotation.set(lerp(-0.25,-1.0,u),0,lerp(-0.3,-0.75,u));r.armL.rotation.set(lerp(-0.25,-1.0,u),0,lerp(0.3,0.75,u));fores[0]!.rotation.x=fores[1]!.rotation.x=-0.25;r.head.rotation.set(-0.12,0,0);r.torso.rotation.set(-0.05,0,0);}
      else if(ph===6){if(wn>0){r.armR.rotation.set(-1.35,0,-0.4);fores[1]!.rotation.x=-0.1;r.armL.rotation.set(-0.9,0,0.8);fores[0]!.rotation.x=-0.2;r.head.rotation.set(-0.05,0,0);r.torso.rotation.set(0.1,0,0);}else if(ct>C.gobHit-0.2)recoil();else{r.armR.rotation.set(-1.0,0,-0.75);r.armL.rotation.set(-1.0,0,0.75);fores[0]!.rotation.x=fores[1]!.rotation.x=-0.25;}}
      else if(ph===2){r.armR.rotation.set(-0.35,0,-1.15);fores[1]!.rotation.x=-0.2;r.armL.rotation.set(0.25,0,0.6);fores[0]!.rotation.x=-1.2;r.head.rotation.set(0.1,-0.35,0);r.torso.rotation.set(0.04,-0.15,0);}
      else if(ph===3){
        // Ea keluar dari portal di samping kanan → digenggam & diangkat tinggi selama mengisi → diturunkan membidik titik tabrakan
        const up=sm((ct-0.8)/0.8),aim=sm((ct-(C.charge-0.7))/0.7);
        const rx=lerp(lerp(-0.35,-PI+0.15,up),-Math.max(0.05,aimA-0.2),aim),rz=lerp(lerp(-1.15,-0.1,up),-0.14,aim);
        r.armR.rotation.set(rx,0,rz);fores[1]!.rotation.x=lerp(-0.2,-0.06,up);r.armL.rotation.set(lerp(0.25,0.3,aim),0,lerp(0.6,0.35,aim));fores[0]!.rotation.x=lerp(-1.2,-0.8,aim);
        r.head.rotation.set(lerp(lerp(0.1,-0.35,up),0.2,aim),lerp(-0.35,0,up),0);r.torso.rotation.set(lerp(lerp(0.04,-0.08,up),0.18,aim),lerp(-0.15,0,up),0);}
      else if(ph===4||ph===5&&wn>0&&ct<2.2){const tr=Math.sin(t*41)*0.025;
        r.armR.rotation.set(-Math.max(0.05,aimA-0.2)+tr,0,-0.14);fores[1]!.rotation.x=-0.06;r.armL.rotation.set(-0.6,0,0.45);fores[0]!.rotation.x=-0.9;r.head.rotation.set(0.22,0,0);r.torso.rotation.set(0.2,0,0);
        r.legL.rotation.x=-0.35;r.legR.rotation.x=0.3;}
      else if(ph===5&&wn<0&&ct>C.pierce*0.8)recoil();
      else rest();
      const fast=ph===3?(ct<0.9?4:8+30*sm((ct-0.9)/1.2)):ph===4?45:ph===5?20:0;segs.forEach((sg,i)=>{sg.rotation.y+=a.dt*fast*(i%2?-1:1)*(1+i*0.3);});
      glow.material.opacity=ph>=3&&ph<=5?0.7+Math.sin(a.t*40)*0.2:0.2;glow.scale.setScalar(ph===4?3.5:2.2);
    }else if(bk&&!e){
      // REVISI v19 T: tangan kanan terulur ke portal SAMPING → kunci Ea keluar & digenggam → kunci DIANGKAT ke langit →
      // garis merah → menyusut jadi bola emas → portal → Ea keluar → raungan
      r.legL.rotation.set(-0.15,0,0.1);r.legR.rotation.set(0.12,0,-0.1);shins[0]!.rotation.x=0.25;shins[1]!.rotation.x=0.2;
      if(bk.t<TP.P2){const u=sm(bk.t/TP.P1);r.armR.rotation.set(-0.2-u*0.25,0,-0.3-u*1.1);fores[1]!.rotation.set(-0.15-(bk.t>TP.P1?0.25:0),0,0);r.armL.rotation.set(0.25,0,0.6);fores[0]!.rotation.x=-1.2;r.torso.rotation.set(0.04,-0.22*u,0);r.head.rotation.set(0.05,-0.55*u,0);}
      else if(bk.t<TP.P3){const u=sm((bk.t-TP.P2)/GIL_T.lift);r.armR.rotation.set(lerp(-0.45,-PI+0.12,u),0,lerp(-1.4,-0.12,u));fores[1]!.rotation.set(lerp(-0.4,-0.08,u),0,0);r.armL.rotation.set(0.25,0,0.6);fores[0]!.rotation.x=-0.9;r.torso.rotation.set(lerp(0.04,-0.1,u),lerp(-0.22,0,u),0);r.head.rotation.set(lerp(0.05,-0.32,u),lerp(-0.55,0,u),0);}
      else if(bk.t<GIL_T.raise){r.armR.rotation.set(-PI+0.12,0,-0.12);fores[1]!.rotation.set(-0.08,0,0);r.armL.rotation.set(0.25,0,0.55);fores[0]!.rotation.x=-0.5;r.head.rotation.set(-0.32,0,0);r.torso.rotation.set(-0.1,0,0);}
      else{r.armR.rotation.set(-1.55,0,-0.05);fores[1]!.rotation.set(-0.05,0,0);r.armL.rotation.set(0.45,0,0.55);fores[0]!.rotation.x=-0.6;r.head.rotation.set(0.1,0,0);r.torso.rotation.set(0.22,0,0);r.legL.rotation.x=-0.5;r.legR.rotation.x=0.4;}
      const fast=bk.t<TP.P7?(bk.t<TP.P6?0:30):45;segs.forEach((sg,i)=>{sg.rotation.y+=a.dt*fast*(i%2?-1:1)*(1+i*0.3);});
      glow.material.opacity=0.8+Math.sin(a.t*40)*0.2;glow.scale.setScalar(bk.t<GIL_T.raise?2.2:4);
    }else if(e){
      const T1=GIL_Q.rise,T2=T1+GIL_Q.spin,T3=T2+GIL_Q.strike;
      // REVISI v19 Q: terbang → portal emas di antara kaki, tangan kanan meraih ke bawah → Ea naik keluar dari portal →
      // digenggam & DIANGKAT tinggi → menahan Ea di atas kepala selama petir & badai masuk ke pucuk → berputar → dihempaskan
      if(e.t<T1){r.armR.rotation.set(-0.35,0,-0.25);r.armL.rotation.set(0.2,0,0.5);fores[1]!.rotation.x=-0.3;fores[0]!.rotation.x=-1.1;r.head.rotation.x=0.2;}
      else if(e.t<QP.B){r.armR.rotation.set(0.1,0,-0.22);fores[1]!.rotation.x=-0.08;r.armL.rotation.set(0.25,0,0.6);fores[0]!.rotation.x=-1.2;r.head.rotation.set(0.45,0,0);r.torso.rotation.x=0.15;
        r.legL.rotation.set(-0.12,0,0.28);r.legR.rotation.set(0.08,0,-0.28);shins[0]!.rotation.x=0.3;shins[1]!.rotation.x=0.25;}
      else if(e.t<QP.C){const u=sm((e.t-QP.B)/GIL_Q.grab);r.armR.rotation.set(lerp(0.1,-PI+0.15,u),0,lerp(-0.22,-0.1,u));fores[1]!.rotation.x=lerp(-0.08,-0.05,u);r.armL.rotation.set(0.25,0,lerp(0.6,0.45,u));fores[0]!.rotation.x=-1.0;r.head.rotation.set(lerp(0.45,-0.35,u),0,0);r.torso.rotation.x=lerp(0.15,-0.06,u);}
      else if(e.t<T2){r.armR.rotation.set(-PI+0.15,0,-0.1);fores[1]!.rotation.x=-0.05;r.armL.rotation.set(0.2,0,0.45);r.head.rotation.x=-0.35;r.torso.rotation.x=-0.06;}
      else if(e.t<T3+0.3){
        // REVISI: Ea dibidik LURUS ke titik hantaman (gx,gz) — sudut lengan dihitung dari tinggi & jarak target
        const ge=e as {gx?:number;gz?:number},D=ge.gx!==undefined?Math.hypot(ge.gx-g.p.x,(ge.gz??0)-g.p.z):0,aimA=Math.atan2(D,g.p.y+2.6);
        r.armR.rotation.set(-Math.max(0.05,aimA-0.2),0,-0.15);fores[1]!.rotation.x=-0.1;r.armL.rotation.set(0.3,0,0.3);r.head.rotation.x=0.25;r.torso.rotation.x=0.2;}
      else{
        // turun pelan & berwibawa: Ea diturunkan ke samping, tangan kiri di pinggang, jubah berkibar ke atas
        r.armR.rotation.set(-0.35,0,-0.35);fores[1]!.rotation.x=-0.25;r.armL.rotation.set(0.25,0,0.6);fores[0]!.rotation.x=-1.2;r.head.rotation.set(0.15,0,0);
        r.legL.rotation.x=-0.25;r.legR.rotation.x=0.1;shins[0]!.rotation.x=0.45;shins[1]!.rotation.x=0.2;
      }
      const fast=e.t<QP.C?0:e.t<QP.E?2.5:e.t<T2?2.5+42*sm((e.t-QP.E)/GIL_Q.spinUp):40;segs.forEach((sg,i)=>{sg.rotation.y+=a.dt*fast*(i%2?-1:1)*(1+i*0.3);});
      const gF=e.t>T3+GIL_Q.hold?0.15:1;glow.material.opacity=(e.t<QP.C?0.25:0.75+Math.sin(a.t*40)*0.2)*gF;glow.scale.setScalar(e.t<QP.C?1.4:3.5*gF+0.5);
    }else if(es){
      if(es.k===0){
        // Sumbu Badai: Ea diarahkan LURUS ke depan sejajar bahu, tangan kiri menahan, kaki terayun di udara
        const u=sm(es.t/GIL_EA_SK.e.charge);
        r.armR.rotation.set(lerp(-0.6,-1.57,u),0,-0.06);fores[1]!.rotation.set(-0.04,0,0);r.armL.rotation.set(-1.2*u,0,0.42);fores[0]!.rotation.x=-0.5;
        r.torso.rotation.set(0.12,0,0);r.head.rotation.set(0.05,0,0);r.legL.rotation.x=0.18;r.legR.rotation.x=0.42;shins[0]!.rotation.x=0.35;shins[1]!.rotation.x=0.5;
        segs.forEach((sg,i)=>{sg.rotation.y+=a.dt*(es.t<GIL_EA_SK.e.charge?14:48)*(i%2?-1:1)*(1+i*0.3);});glow.material.opacity=0.85+Math.sin(a.t*40)*0.15;glow.scale.setScalar(3.6);
      }else{
        // Pilar Pemisah Langit: Ea diangkat TINGGI menunjuk langit yang terbelah, lalu ditunjukkan ke target
        const big=es.pts[es.pts.length-1],down=big&&es.t>big.at-0.5?sm((es.t-(big.at-0.5))/0.4):0;
        r.armR.rotation.set(lerp(-PI+0.15,-1.4,down),0,-0.1);fores[1]!.rotation.set(-0.05,0,0);r.armL.rotation.set(0.25,0,0.55);fores[0]!.rotation.x=-1.0;
        r.head.rotation.set(lerp(-0.35,0.15,down),0,0);r.torso.rotation.set(lerp(-0.08,0.15,down),0,0);
        segs.forEach((sg,i)=>{sg.rotation.y+=a.dt*32*(i%2?-1:1)*(1+i*0.3);});glow.material.opacity=0.8+Math.sin(a.t*30)*0.2;glow.scale.setScalar(3);
      }
    }else if(md){
      if(mdEa)segs.forEach((sg,i)=>{sg.rotation.y+=a.dt*50*(i%2?-1:1)*(1+i*0.3);});
      // Merodach: raih ke portal samping → kuda-kuda rendah → terjang menusuk lurus → tebasan penutup
      const M=GIL_M;
      if(mdEa){
        // REVISI v21: Terjangan Pusaran Ea — kuda-kuda TUSUK yang benar (tanpa berputar): tarik Ea ke belakang (kuda-kuda
        // rendah, bahu kanan mundur) → MENUSUK lurus ke depan, lengan kanan lurus sejajar bahu, kaki kiri menekuk di depan,
        // kaki kanan lurus di belakang, badan condong ke depan, tangan kiri ke belakang menjaga keseimbangan
        const dr=md.dr??0.2,du=md.du??0.3,u=md.t<dr?sm(md.t/dr):1,run=md.t>=dr?sm(Math.min(1,(md.t-dr)/Math.max(0.05,du*0.35))):0;
        const cA=(c0:number,t0:number)=>lerp(lerp(0,c0,u),t0,run);
        r.legL.rotation.set(cA(-0.55,-1.05),0,0.12);r.legR.rotation.set(cA(0.45,0.85),0,-0.1);shins[0]!.rotation.x=cA(0.75,1.05);shins[1]!.rotation.x=cA(0.45,0.12);
        r.armR.rotation.set(cA(-0.85,-1.57),0,cA(-0.55,-0.04));fores[1]!.rotation.set(cA(-0.75,-0.02),0,0);
        r.armL.rotation.set(cA(-0.6,0.85),0,cA(0.5,0.45));fores[0]!.rotation.x=cA(-0.9,-0.25);
        r.torso.rotation.set(cA(0.18,0.42),cA(0.38,-0.22),0);r.head.rotation.set(cA(-0.05,-0.3),cA(-0.3,0.18),0);
        r.body.rotation.y=0;
      }
      else if(md.t<M.draw){const u=md.t/M.draw;r.armR.rotation.set(-0.3-u*0.3,0,-0.6-u*0.9);fores[1]!.rotation.set(-0.2,0,0);r.armL.rotation.set(0.15,0,0.7);fores[0]!.rotation.x=-1.1;r.head.rotation.set(0,-0.35,0);r.torso.rotation.set(0.1,-0.4,0);
        r.legL.rotation.set(-0.4,0,0.1);r.legR.rotation.set(0.35,0,-0.1);}
      else{const u=Math.min(1,(md.t-M.draw)/M.dash);
        r.legL.rotation.set(-0.8,0,0.08);r.legR.rotation.set(0.65,0,-0.08);shins[0]!.rotation.x=0.5;shins[1]!.rotation.x=0.3;
        r.torso.rotation.set(0.35,0.12-u*0.3,0);r.armR.rotation.set(-1.55+u*0.2,0,-0.08-(md.n%2?-0.5:0.5)*u);fores[1]!.rotation.set(-0.05,0,0);
        r.armL.rotation.set(0.6,0,0.6);fores[0]!.rotation.x=-0.4;r.head.rotation.set(-0.08,0,0);}
    }else if(wall){
      // F Enkidu → Tembok Babylon: melayang, tangan kanan menunjuk musuh (rantai mengejar), lalu terangkat memerintah tembok harta
      if(!wall.on){r.armR.rotation.set(-1.5,0,-0.15);fores[1]!.rotation.set(-0.1,0,0);r.armL.rotation.set(0.25,0,0.6);fores[0]!.rotation.x=-1.25;r.head.rotation.set(-0.1,0,0);r.torso.rotation.set(-0.04,0,0);}
      else{const up=Math.min(1,wall.t/0.3);
      r.armR.rotation.set(-1.2-up*0.9,0,-0.55);fores[1]!.rotation.set(-0.15,0,0);
      r.armL.rotation.set(0.25,0,0.6);fores[0]!.rotation.x=-1.25;r.head.rotation.set(-0.18,0,0);r.torso.rotation.set(-0.06,0,0);}
      void GIL_F;
    }else if(g.gate){r.armR.rotation.set(-0.95,0,-0.7);r.armL.rotation.set(-0.95,0,0.7);fores[0]!.rotation.x=fores[1]!.rotation.x=-0.3;r.head.rotation.x=-0.15;}
    else if(eaMode&&a.k>=0){eaCombo(a.step,a.k);segs.forEach((sg,i)=>{sg.rotation.y+=a.dt*14*(i%2?-1:1)*(1+i*0.3);});glow.material.opacity=0.55+Math.sin(a.t*30)*0.2;glow.scale.setScalar(1.8);}
    else if(eaMode){
      // Ea digenggam santai di samping, ujung condong ke depan-bawah; bilah tetap berputar pelan
      r.armR.rotation.set(-0.55,0,-0.32);fores[1]!.rotation.x=-0.55;r.armL.rotation.set(0.25,0,0.6);fores[0]!.rotation.x=-1.25;r.head.rotation.set(-0.08,Math.sin(a.t*0.9)*0.1,0);
      segs.forEach((sg,i)=>{sg.rotation.y+=a.dt*2.2*(i%2?-1:1)*(1+i*0.3);});glow.material.opacity=0.35+Math.sin(a.t*4)*0.1;glow.scale.setScalar(1.2);
    }
    else if(hero&&a.k>=0&&!(g as Game).ea){gilCombo(a.step,a.k);}
    else if(a.k>=0||a.cast>0){r.armR.rotation.set(-1.15,0,-0.25);fores[1]!.rotation.x=-0.15;r.armL.rotation.set(0.35,0,0.45);fores[0]!.rotation.x=-1.1;r.head.rotation.y=0.05;}
    else{
      // idle angkuh: tangan kiri di pinggang, tangan kanan santai, napas & kepala sedikit menoleh
      const br=Math.sin(a.t*1.8);
      if(a.mv<0.08){r.armR.rotation.set(0.1+br*0.03,0,-0.2);fores[1]!.rotation.x=-0.3;r.armL.rotation.set(0.25,0,0.6);fores[0]!.rotation.x=-1.25;}
      r.head.rotation.set(-0.08,Math.sin(a.t*0.9)*0.1,0);r.body.position.y+=br*0.008*still;
    }
    // REVISI v19: senjata combo muncul dari portal ke genggaman (skala & kilau emas), lalu kembali lebur jadi cahaya emas
    {
      const comboOn=hero&&a.k>=0&&!e&&!bk&&!md&&!wall&&!g.gate&&!eaMode,st=a.step%5;
      ars.list.forEach((w,i)=>{
        const on=comboOn&&i===st;w.g.visible=on;if(!on)return;
        const kin=sm(a.k/0.2),kout=a.k>0.86?1-sm((a.k-0.86)/0.14):1,sc=Math.max(0.02,kin*kout);
        w.g.scale.setScalar(0.3+0.7*sc);w.aura.opacity=0.12+(1-kin)*0.5+(1-kout)*0.4;
        w.glow.material.opacity=(1-kin)*0.9+(1-kout)*0.7;w.glow.scale.setScalar(1+(1-kin)*1.6);
        if(Math.random()<0.25){w.g.getWorldPosition(_gwp);emit(1,_gwp.x,_gwp.y,_gwp.z,1,0.6,0.2,0.35,0.1);}
      });
      if(comboOn&&st===4){const d=a.k<0.2?0:a.k<0.55?sm((a.k-0.2)/0.3):0;ars.setString(d);}else ars.setString(0);
    }
    // ---- haluskan semua sendi (tidak patah-patah) — hanya untuk hero playable (boss mengatur pose sendiri)
    if(hero){
      const k=1-Math.exp(-(clOn?7:md?26:bk||e||wall?16:11)*dt);
      smJ.forEach((o,i)=>{const j=i*3;if(!smInit){smP[j]=o.rotation.x;smP[j+1]=o.rotation.y;smP[j+2]=o.rotation.z;}
        smP[j]=smP[j]!+(o.rotation.x-smP[j]!)*k;smP[j+1]=smP[j+1]!+(o.rotation.y-smP[j+1]!)*k;smP[j+2]=smP[j+2]!+(o.rotation.z-smP[j+2]!)*k;
        o.rotation.set(smP[j]!,smP[j+1]!,smP[j+2]!);});
      smInit=true;
    }else{ for(const f of fores)f.rotation.set(0,0,0); for(const s of shins)s.rotation.set(0,0,0); r.hips.rotation.y=0; }
    // ---- kain merah berkibar: lari → ke belakang, berputar → menyapu samping, melayang/turun → terangkat, angin lembut
    const yaw=r.root.rotation.y;let dy=yaw-prevYaw;if(dy>PI)dy-=TAU;if(dy<-PI)dy+=TAU;prevYaw=yaw;
    turn+=((Math.abs(dy)<1?dy/dt:0)-turn)*Math.min(1,dt*6);
    const lift=e&&e.t>GIL_Q.rise+GIL_Q.spin+GIL_Q.strike?0.9:inAir?0.35:0;
    const lL=r.legL.rotation.x,lR=r.legR.rotation.x;
    for(const c of capes){
      const sa=Math.sin(c.a),ca=Math.cos(c.a),front=ca>0.3;
      const kick=front?Math.max(0,-(sa>0?lL:lR))*0.9:0;
      c.bones.forEach((b,j)=>{
        const amp=(j+1)/c.bones.length,wind=Math.sin(t*1.3-j*0.8+c.a*2)*0.06*amp+Math.sin(t*0.7+c.a)*0.03;
        // lari → kain tertinggal ke belakang (−Z); melayang/turun → mengembang keluar searah normal kain (sa,ca); kaki depan mendorong panel depan
        const flare=lift*amp*0.8+wind+0.04*amp;
        const tx=mv*0.55*amp*(front?0.45:1)-ca*flare-(front?kick*amp:0),tz=sa*flare-turn*0.03*amp;
        b.rotation.x=c.s[j*2]!.step(tx,dt,70-j*10,8);
        b.rotation.z=c.s[j*2+1]!.step(tz,dt,60-j*9,7);
      });
    }
    void legS;
    if(Math.random()<0.2)emit(1,g.p.x+(Math.random()-0.5)*1.2,g.p.y+0.1,g.p.z+(Math.random()-0.5)*1.2,1,0.5,-0.4,0.8,0.14);
  }};
}

// ================================================================ Arthur Pendragon (Prototype) - Wind / Holy Knight

/** Pelat tipis dari kontur 2D (x,y), tebal `d`, berpusat di z=0. `holes` = lubang di dalam kontur. */
function slab(pts: [number, number][], d: number, holes: [number, number][][] = []) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return g;
}

/** Excalibur Proto sesuai referensi: wujud tersegel (pola wajik emas + salib) & wujud terbuka (bilah emas berbelah, alur ungu). */
function buildExcaliburProto(parent: THREE.Object3D) {
  const root = grp(parent, 0, -0.6, 0);
  root.name = "excalibur-root";
  // Geser supaya tangan menggenggam tengah grip (bukan di crossguard)
  const base = grp(root, 0, 0.17, 0);

  const GOLD = 0xd9b45a, GOLD_BRIGHT = 0xf3d98a, GOLD_DARK = 0x9c7a35, PURPLE = 0x3d2a6b, PURPLE_LIGHT = 0x6a55a8;
  const STEEL = 0xd7dbe3, STEEL_DARK = 0x9aa1ae, RUNE = 0x4a3a22, GREEN_WIND = 0x38d976;

  // ---------- Gagang (sama untuk dua wujud) ----------
  const hilt = new PB()
    // Pommel bulat seperti koin emas dengan cekungan gelap
    .add(cyl(0.05, 0.05, 0.03, 18), GOLD, [0, -0.4, 0], [PI / 2, 0, 0])
    .add(cyl(0.032, 0.032, 0.034, 16), GOLD_DARK, [0, -0.4, 0], [PI / 2, 0, 0])
    .add(sph(0.016, 8, 6), GOLD_BRIGHT, [0, -0.4, 0.016])
    .add(cyl(0.018, 0.024, 0.05, 10), GOLD, [0, -0.35, 0])
    // Grip ungu ramping dengan cincin emas
    .add(cyl(0.022, 0.026, 0.28, 10), PURPLE, [0, -0.18, 0])
    .add(tor(0.025, 0.006, TAU, 10), GOLD, [0, -0.29, 0], [PI / 2, 0, 0])
    .add(tor(0.027, 0.006, TAU, 10), GOLD, [0, -0.2, 0], [PI / 2, 0, 0])
    .add(cyl(0.028, 0.034, 0.05, 10), GOLD, [0, -0.02, 0]);

  // Crossguard melengkung (busur) emas dengan pita rune
  const R = 0.62, ARC = 0.62, rot: V3 = [0, 0, PI / 2 - ARC / 2], cy = 0.05 - R;
  hilt
    .add(tor(R, 0.03, ARC, 18), GOLD, [0, cy, 0], rot, [1, 1, 0.9])
    .add(tor(R - 0.015, 0.018, ARC * 0.96, 18), RUNE, [0, cy, 0.018], [0, 0, PI / 2 - ARC * 0.48])
    .add(tor(R - 0.015, 0.018, ARC * 0.96, 18), RUNE, [0, cy, -0.018], [0, 0, PI / 2 - ARC * 0.48]);
  for (let i = 0; i < 12; i++) {
    if (i === 5 || i === 6) continue;
    const t = PI / 2 - ARC * 0.44 + (ARC * 0.88 * i) / 11;
    const x = Math.cos(t) * (R - 0.015), y = cy + Math.sin(t) * (R - 0.015);
    hilt.add(box(0.008, 0.02, 0.05), GOLD_BRIGHT, [x, y, 0], [0, 0, t - PI / 2]);
  }
  // Blok tengah crossguard
  hilt.add(box(0.07, 0.07, 0.05), GOLD, [0, 0.04, 0]).add(box(0.05, 0.05, 0.056), GOLD_DARK, [0, 0.04, 0]);
  hilt.build(base);

  // ---------- WUJUD TERSEGEL (kiri pada referensi) ----------
  const sealed = grp(base);
  sealed.name = "excalibur-sealed";
  const L = 1.32, W = 0.12;
  const sb = new PB()
    // Bilah baja lebar meruncing
    .add(slab([[-W, 0.02], [W, 0.02], [W * 0.95, 0.35], [W * 0.8, L * 0.8], [0, L + 0.04], [-W * 0.8, L * 0.8], [-W * 0.95, 0.35]], 0.026), STEEL)
    // Garis tepi gelap
    .add(slab([[-W - 0.004, 0.02], [-W + 0.01, 0.02], [-W * 0.82 + 0.01, L * 0.8], [-0.004, L + 0.04], [-W * 0.82, L * 0.8], [-W * 0.97 - 0.004, 0.35]], 0.03), STEEL_DARK)
    .add(slab([[W - 0.01, 0.02], [W + 0.004, 0.02], [W * 0.97 + 0.004, 0.35], [W * 0.82, L * 0.8], [0.004, L + 0.04], [W * 0.82 - 0.01, L * 0.8]], 0.03), STEEL_DARK);
  // Bahu emas berundak di pangkal bilah
  for (const s of [1, -1]) {
    sb.add(slab([[0, 0.03], [s * 0.13, 0.03], [s * 0.11, 0.08], [s * 0.05, 0.16], [0, 0.16]], 0.034), GOLD);
    sb.add(box(0.03, 0.05, 0.036), GOLD_DARK, [s * 0.075, 0.1, 0], [0, 0, s * 0.5]);
  }
  // Salib Celtic emas dengan cincin & inti ungu
  sb.add(box(0.034, 0.24, 0.036), GOLD, [0, 0.17, 0])
    .add(box(0.15, 0.034, 0.036), GOLD, [0, 0.17, 0])
    .add(tor(0.05, 0.011, TAU, 18), GOLD_BRIGHT, [0, 0.17, 0])
    .add(cyl(0.04, 0.04, 0.034, 14), PURPLE, [0, 0.17, 0], [PI / 2, 0, 0])
    .add(box(0.022, 0.07, 0.04), GOLD_BRIGHT, [0, 0.17, 0])
    .add(box(0.07, 0.022, 0.04), GOLD_BRIGHT, [0, 0.17, 0]);
  // Rangkaian wajik emas besar di tengah bilah (pola rantai seperti referensi)
  sb.add(slab([[-0.05, 0.3], [0.05, 0.3], [0.035, 1.12], [0, 1.2], [-0.035, 1.12]], 0.029), STEEL_DARK);
  for (let i = 0; i < 9; i++) {
    const y = 0.35 + i * 0.1;
    const k = 1 - i * 0.045;
    sb.add(box(0.08 * k, 0.08 * k, 0.034), i % 2 ? GOLD : GOLD_BRIGHT, [0, y, 0], [0, 0, PI / 4]);
  }
  // Ukiran simpul (knotwork) di bawah salib
  for (const s2 of [1, -1]) sb.add(box(0.012, 0.09, 0.032), GOLD_DARK, [s2 * 0.035, 0.29, 0], [0, 0, s2 * 0.35]);
  sb.build(sealed);

  // Kabut angin Invisible Air
  const windAura = glowSprite(GREEN_WIND, 1.6, 0.18);
  windAura.position.set(0, 0.65, 0);
  sealed.add(windAura);

  // ---------- WUJUD TERBUKA (kanan pada referensi) ----------
  const unsealed = grp(base);
  unsealed.name = "excalibur-unsealed";
  unsealed.visible = false;
  const UW = 0.1, UL = 1.4;
  const ub = new PB()
    // Bilah emas dengan belahan V di pangkal (lubang)
    .add(slab(
      [[-UW - 0.02, 0.02], [UW + 0.02, 0.02], [UW, 0.3], [UW * 0.85, UL * 0.82], [0, UL + 0.03], [-UW * 0.85, UL * 0.82], [-UW, 0.3]],
      0.024,
      [[[-0.035, 0.03], [0.035, 0.03], [0.004, 0.46], [-0.004, 0.46]]],
    ), GOLD_BRIGHT)
    // Alur ungu di tengah, dari ujung belahan sampai dekat ujung
    .add(slab([[-0.022, 0.44], [0.022, 0.44], [0.016, UL * 0.86], [0, UL * 0.93], [-0.016, UL * 0.86]], 0.03), PURPLE)
    .add(slab([[-0.006, 0.47], [0.006, 0.47], [0.003, UL * 0.88], [-0.003, UL * 0.88]], 0.034), PURPLE_LIGHT)
    // Sisi dalam belahan ungu gelap & garis perak di tepi
    .add(slab([[-0.05, 0.03], [-0.035, 0.03], [-0.004, 0.46], [-0.012, 0.46]], 0.03), PURPLE)
    .add(slab([[0.035, 0.03], [0.05, 0.03], [0.012, 0.46], [0.004, 0.46]], 0.03), PURPLE)
    .add(slab([[-UW - 0.024, 0.02], [-UW - 0.012, 0.02], [-UW * 0.86 - 0.008, UL * 0.82], [0, UL + 0.04], [-UW * 0.86, UL * 0.82], [-UW - 0.002, 0.3]], 0.028), GOLD)
    .add(slab([[UW + 0.012, 0.02], [UW + 0.024, 0.02], [UW + 0.002, 0.3], [UW * 0.86, UL * 0.82], [0, UL + 0.04], [UW * 0.86 + 0.008, UL * 0.82]], 0.028), GOLD);
  // Rune gelap dekat ujung bilah
  for (let i = 0; i < 7; i++) {
    ub.add(box(0.012, 0.022, 0.036), RUNE, [(i % 2 ? 0.012 : -0.012), UL * 0.9 - 0.02 - i * 0.03, 0], [0, 0, i % 3 ? 0.4 : -0.4]);
  }
  ub.build(unsealed);

  const holyGlow = glowSprite(0xffe042, 2.8, 0.45);
  holyGlow.position.set(0, 0.72, 0);
  unsealed.add(holyGlow);

  return { root, sealed, unsealed, windAura, holyGlow };
}

function arthur(): HeroView {
  const r = makeRig(1.08);
  const HAIR = 0xf6d462, HAIR_SHADOW = 0xd9ae3a, SKIN = 0xffe2cf, EYE = 0x2a74e0, EYE_LIGHT = 0x6fb6ff, EYE_DARK = 0x12306f, LASH = 0x4a3418;
  const SIL = 0xf0f3f8, SIL_DARK = 0xcad0dc, BLU = 0x172b68, BLU_BRIGHT = 0x2249a8;
  const LEATHER = 0x5e3722, BUCKLE = 0xd8dde8, GOLD = 0xf5c842;

  // Kepala & Rambut (mengikuti artwork: rambut pirang pendek acak, poni jatuh, ahoge, mata besar gaya anime)
  const h = new PB()
    .add(sph(0.17, 14, 12), SKIN, [0, 0.04, 0], Z, [1, 1.06, 0.98])
    // Telinga
    .add(sph(0.03, 6, 5), SKIN, [0.168, 0.02, 0], Z, [0.5, 1, 0.8])
    .add(sph(0.03, 6, 5), SKIN, [-0.168, 0.02, 0], Z, [0.5, 1, 0.8])
    ;
  const fc = new PB().add(box(0.028, 0.006, 0.008), 0xc98274, [0, -0.075, 0.158]); // mulut kecil
  for (const s of [1, -1]) {
    const ry = s * 0.36, x = s * 0.06;
    fc.add(box(0.056, 0.05, 0.01), 0xffffff, [x, 0.022, 0.158], [0, ry, 0]) // putih mata
      .add(box(0.04, 0.054, 0.012), EYE, [x - s * 0.002, 0.02, 0.162], [0, ry, 0]) // iris biru
      .add(box(0.03, 0.022, 0.013), EYE_LIGHT, [x - s * 0.002, 0.005, 0.163], [0, ry, 0]) // gradasi bawah iris
      .add(box(0.018, 0.026, 0.014), EYE_DARK, [x - s * 0.002, 0.026, 0.164], [0, ry, 0]) // pupil
      .add(box(0.011, 0.011, 0.015), 0xffffff, [x + s * 0.008, 0.036, 0.166], [0, ry, 0]) // kilau
      .add(box(0.064, 0.011, 0.012), LASH, [x, 0.05, 0.161], [0, ry, -s * 0.12]) // garis bulu mata atas
      .add(box(0.046, 0.009, 0.01), HAIR_SHADOW, [x, 0.085, 0.158], [0, ry, -s * 0.08]); // alis
  }
  // Rambut (mengikuti artwork): pirang pendek berantakan bervolume, poni tebal menyamping, helai samping sampai pipi, ahoge
  h.add(sph(0.188, 16, 12), HAIR, [0, 0.12, -0.03], Z, [1.08, 0.95, 1.08])
    .add(sph(0.18, 14, 10), HAIR_SHADOW, [0, 0.04, -0.07], Z, [1.08, 1.05, 0.98]);
  // gumpalan runcing mencuat di samping & belakang (dua lapis)
  for (let ring = 0; ring < 2; ring++) {
    const n = ring ? 9 : 11;
    for (let i = 0; i < n; i++) {
      const ang = PI * 0.42 + (i / (n - 1)) * PI * 1.16;
      const dx = Math.sin(ang), dz = Math.cos(ang);
      const y = ring ? 0.0 : 0.13;
      h.aim(cone(0.065 - ring * 0.01, 0.17 + R(i * 3 + ring * 17) * 0.07, 4), (i + ring) % 2 ? HAIR : HAIR_SHADOW,
        [dx * 0.17, y, dz * 0.16 - 0.04], [dx, ring ? -1.1 : -0.35 + R(i + 9) * 0.3, dz - 0.25]);
    }
  }
  // helai atas acak
  for (let i = 0; i < 6; i++) {
    const ang = -0.9 + i * 0.36;
    h.aim(cone(0.05, 0.1, 4), i % 2 ? HAIR_SHADOW : HAIR, [Math.sin(ang) * 0.1, 0.27, -0.02 + Math.cos(ang) * 0.02], [Math.sin(ang) * 0.9, 0.7, -0.5]);
  }
  // Poni: helai tebal jatuh menyamping ke dahi, satu helai tengah jatuh di antara mata
  const bangs: [number, number, number, number][] = [
    [-0.12, 0.12, -0.55, 0.05], [-0.07, 0.15, -0.35, 0.055], [-0.02, 0.17, -0.12, 0.05],
    [0.03, 0.18, 0.15, 0.055], [0.08, 0.14, 0.4, 0.05], [0.125, 0.11, 0.6, 0.045],
  ];
  bangs.forEach(([x, len, tilt, w], i) => {
    h.aim(shard(w, len, 0.55), i % 2 ? HAIR_SHADOW : HAIR, [x, 0.235, 0.115], [tilt, -1, 0.42]);
  });
  // Helai samping membingkai wajah sampai pipi
  for (const s of [1, -1]) {
    h.aim(shard(0.05, 0.17, 0.55), HAIR, [s * 0.155, 0.13, 0.08], [s * 0.12, -1, 0.15])
      .aim(shard(0.04, 0.14, 0.55), HAIR_SHADOW, [s * 0.17, 0.1, 0.0], [s * 0.2, -1, -0.05])
      .aim(shard(0.04, 0.12, 0.55), HAIR, [s * 0.15, 0.08, -0.1], [s * 0.25, -1, -0.3]);
  }
  // Ahoge melengkung
  h.aim(shard(0.03, 0.12, 0.5), HAIR, [0.01, 0.29, 0.02], [0.1, 1, 0.35])
    .aim(shard(0.022, 0.1, 0.5), HAIR, [0.03, 0.395, 0.07], [0.25, 0.1, 1]);
  h.build(r.head);
  buildFace(fc, r.head);

  // ===== Pakaian mengikuti artwork Stage 3 =====
  const NAVY = 0x24347a, NAVY_DARK = 0x1a2558, FUR = 0xf1ece2, STRAP = 0x7a4a26;
  // Torso: zirah dada putih-perak berlapis, garis tengah biru, sabuk kulit cokelat
  const ch = new PB()
    .add(cyl(0.17, 0.15, 0.4, 10), NAVY_DARK, [0, 0.27, 0], Z, [1.08, 1, 0.88]) // baju dalam navy
    .add(sph(0.17, 12, 10), SIL, [0, 0.33, 0.035], Z, [1.08, 0.95, 0.82]) // pelat dada membulat
    .add(box(0.24, 0.12, 0.13), SIL, [0, 0.18, 0.04]) // pelat perut
    .add(box(0.2, 0.035, 0.135), SIL_DARK, [0, 0.13, 0.045])
    .add(box(0.03, 0.2, 0.012), BLU_BRIGHT, [0, 0.29, 0.183]) // garis biru tengah
    .add(box(0.08, 0.02, 0.012), BLU_BRIGHT, [0, 0.37, 0.178])
    .add(box(0.26, 0.032, 0.02), STRAP, [0, 0.235, 0.165]) // sabuk dada
    .add(box(0.035, 0.04, 0.025), BUCKLE, [0.06, 0.235, 0.172])
    .add(box(0.035, 0.04, 0.025), BUCKLE, [-0.06, 0.235, 0.172]);
  // Pauldron berlapis tiga (perak) dengan tepi biru
  for (const s of [1, -1]) {
    for (let i = 0; i < 3; i++) {
      ch.add(sph(0.12 - i * 0.012, 10, 6), i ? SIL_DARK : SIL, [s * (0.235 + i * 0.02), 0.43 - i * 0.055, 0], [0, 0, -s * (0.25 + i * 0.15)], [1.1, 0.5, 1.05]);
    }
    ch.add(tor(0.105, 0.012, PI, 10), BLU, [s * 0.255, 0.395, 0], [PI / 2, 0, s > 0 ? -0.3 : PI + 0.3]);
    ch.add(box(0.03, 0.06, 0.02), STRAP, [s * 0.18, 0.4, 0.13]); // tali bahu
  }
  // Kerah tinggi berdiri (navy bertepi emas) yang mekar di belakang kepala — ciri khas Stage 3
  for (let i = 0; i < 7; i++) {
    const a = -1.25 + i * (2.5 / 6);
    const x = Math.sin(a) * 0.17, z = -Math.cos(a) * 0.13 + 0.01;
    ch.aim(shard(0.16, 0.37, 0.16), NAVY, [x * 1.25, 0.44, z * 1.25], [Math.sin(a) * 0.75, 1, -Math.cos(a) * 0.55]);
    ch.aim(shard(0.13, 0.33, 0.06), GOLD, [x * 1.08, 0.44, z * 1.08 + 0.01], [Math.sin(a) * 0.72, 1, -Math.cos(a) * 0.5]);
  }
  ch.add(tor(0.13, 0.02, TAU, 16), NAVY, [0, 0.48, 0], [PI / 2, 0, 0]);
  ch.build(r.torso);

  // Jubah panjang navy bertepi emas di punggung
  const cape = grp(r.torso, 0, 0.44, -0.12);
  const capeMesh = new PB();
  for (let i = 0; i < 7; i++) {
    const a = -0.6 + i * 0.2;
    capeMesh.aim(crystal(0.13, 1.25, 4, 0.35, 0.08), NAVY, [Math.sin(a) * 0.17, -0.02, -0.02], [Math.sin(a) * 0.45, -1, -0.32]);
  }
  capeMesh.build(cape);

  // Pinggang: rok zirah putih (faulds) dengan tali & gesper kulit, lalu rok panjang navy terbelah depan
  const sk = new PB()
    .add(tube(0.165, 0.2, 0.12, 0, 14), SIL, [0, -0.02, 0], Z, [1, 1, 0.86])
    .add(box(0.3, 0.04, 0.03), STRAP, [0, 0.02, 0.15]) // sabuk pinggang
    .add(box(0.05, 0.05, 0.03), BUCKLE, [0, 0.02, 0.165]);
  for (let i = 0; i < 5; i++) {
    const a = -0.9 + i * 0.45;
    const x = Math.sin(a) * 0.19, z = Math.cos(a) * 0.16;
    sk.add(box(0.095, 0.17, 0.025), SIL, [x, -0.14, z], [0.18, a, 0]) // pelat fauld
      .add(box(0.095, 0.02, 0.028), SIL_DARK, [x, -0.2, z + 0.003], [0.18, a, 0]);
    if (i % 2 === 0) {
      sk.add(box(0.03, 0.12, 0.03), STRAP, [x, -0.14, z + 0.016], [0.18, a, 0]) // tali kulit
        .add(box(0.04, 0.03, 0.034), BUCKLE, [x, -0.13, z + 0.02], [0.18, a, 0]);
    }
  }
  // Rok panjang navy sampai pergelangan kaki, terbelah di depan, bertepi putih
  for (let i = 0; i < 11; i++) {
    const a = 0.45 + i * ((TAU - 0.9) / 10); // celah depan (sudut ~0)
    const x = Math.sin(a) * 0.19, z = Math.cos(a) * 0.17;
    sk.aim(crystal(0.14, 0.95, 4, 0.6, 0.12), i % 2 ? NAVY : NAVY_DARK, [x, -0.1, z], [Math.sin(a) * 0.3, -1, Math.cos(a) * 0.3]);
  }
  sk.build(r.hips);

  // Kaki: celana navy + greave perak + sepatu besi
  for (const leg of [r.legL, r.legR]) {
    new PB()
      .add(cyl(0.075, 0.068, 0.48, 8), NAVY_DARK, [0, -0.22, 0])
      .add(sph(0.068, 8, 6), SIL_DARK, [0, -0.44, 0.02])
      .add(cyl(0.078, 0.066, 0.42, 8), SIL, [0, -0.64, 0])
      .add(box(0.014, 0.36, 0.01), BLU, [0, -0.64, 0.077])
      .aim(shard(0.06, 0.16), SIL, [0, -0.42, 0.07], [0, 0.4, 1])
      .add(box(0.11, 0.06, 0.22), SIL_DARK, [0, -0.88, 0.04])
      .aim(cone(0.045, 0.12, 4), SIL, [0, -0.88, 0.15], [0, 0, 1])
      .build(leg);
  }

  // Lengan kanan: zirah perak + sarung tangan besi
  new PB()
    .add(sph(0.075, 8, 6), SIL, [0, 0, 0])
    .add(cyl(0.064, 0.056, 0.56, 8), NAVY_DARK, [0, -0.28, 0])
    .add(cyl(0.07, 0.062, 0.2, 8), SIL, [0, -0.18, 0])
    .add(box(0.085, 0.22, 0.075), SIL, [0, -0.42, 0.01])
    .add(tor(0.052, 0.016, TAU, 12), STRAP, [0, -0.5, 0], [PI / 2, 0, 0])
    .add(sph(0.06, 8, 6), SIL_DARK, [0, -0.6, 0])
    .build(r.armR);
  // Lengan kiri: lengan navy bertali kulit silang & manset bulu putih (seperti artwork)
  const la = new PB()
    .add(sph(0.075, 8, 6), SIL, [0, 0, 0])
    .add(cyl(0.07, 0.064, 0.52, 8), NAVY, [0, -0.27, 0]);
  for (let i = 0; i < 5; i++) {
    la.add(box(0.15, 0.014, 0.012), STRAP, [0, -0.1 - i * 0.075, 0.062], [0, 0, i % 2 ? 0.45 : -0.45]);
  }
  la.add(tor(0.07, 0.03, TAU, 12), FUR, [0, -0.52, 0], [PI / 2, 0, 0])
    .add(sph(0.058, 8, 6), STRAP, [0, -0.6, 0])
    .build(r.armL);

  // Senjata: Excalibur Proto Dinamis (Bisa Tersegel / Terbuka)
  const sword = buildExcaliburProto(r.armR);

  // Aura Angin Pasif
  const passiveAura = glowSprite(0x38d976, 1.4, 0.2);
  passiveAura.position.set(0, 0.3, 0);
  r.torso.add(passiveAura);

  // Aura emas tipis setelah Excalibur (gaya Gilgamesh)
  const goldAura = glowSprite(0xffd866, 1.6, 0.25);
  goldAura.position.set(0, 0.35, 0);
  r.torso.add(goldAura);
  const goldVeil = new THREE.Mesh(sph(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffcf55, transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  goldVeil.scale.set(0.8, 1.35, 0.6);
  r.torso.add(goldVeil);

  return {
    root: r.root,
    update(g, a, emit) {
      walkPose(r, a, 0.6, 0.5);
      // Reset posisi badan tiap frame (sebelumnya menumpuk -> Arthur melayang/hilang saat Seal & tusukan)
      r.body.position.x = 0;
      r.body.position.z = 0;

      const unsealed = (g.arthurBuffT ?? 0) > 0;
      // Saat rapal mantera ulti, segel pedang dibuka: wujud tersegel bergetar & membesar, lalu berganti wujud terbuka
      const qNow = g.heroes[5]?.qT ?? 0;
      const chant = qNow > 1.3 ? Math.min((2.4 - qNow) / 1.1, 1) : -1;
      const opened = unsealed || (qNow > 0 && (chant < 0 || chant >= 0.45));
      sword.sealed.visible = !opened;
      sword.unsealed.visible = opened;
      if (!opened && chant >= 0) {
        const k = chant / 0.45;
        sword.sealed.scale.set(1 + k * 0.25, 1 + k * 0.05, 1 + k * 0.25);
        sword.sealed.position.x = Math.sin(a.t * 60) * 0.012 * k;
        sword.windAura.scale.setScalar(1.6 + k * 2.5);
      } else {
        sword.sealed.scale.setScalar(1);
        sword.sealed.position.x = 0;
        sword.windAura.scale.setScalar(1.6);
      }
      sword.unsealed.scale.setScalar(chant >= 0.45 ? 0.85 + 0.15 * ease(Math.min((chant - 0.45) / 0.25, 1)) : 1);
      if (chant >= 0.45 && chant < 0.6) {
        // ledakan kecil serpihan segel emas saat terbuka
        const w = new THREE.Vector3();
        sword.root.getWorldPosition(w);
        emit(1, w.x, w.y + 0.4, w.z, 6, 3, 0.5, 0.5, 0.12);
      }

      passiveAura.visible = !unsealed;
      passiveAura.material.opacity = 0.15 + Math.sin(a.t * 3) * 0.05;
      passiveAura.scale.setScalar(1.2);

      cape.rotation.x = 0.15 + Math.sin(a.t * 2.5) * 0.08 + (a.mv > 0.1 ? 0.35 : 0);

      // Pegangan DUA TANGAN: kedua lengan menyatu ke tengah di gagang pedang
      const grip = (x: number, z = 0.34) => {
        r.armR.rotation.set(x, 0, z);
        r.armL.rotation.set(x, 0, -z);
      };
      const lunge = (k: number, leadLeft: boolean) => {
        const l = Math.sin(Math.min(Math.max(k, 0), 1) * PI);
        (leadLeft ? r.legL : r.legR).rotation.x = -0.75 * l;
        (leadLeft ? r.legR : r.legL).rotation.x = 0.55 * l;
        r.body.position.y -= 0.06 * l;
      };

      // Pose tusukan dua tangan: k 0 = pedang ditarik ke pinggang, 1 = tusukan penuh ke depan
      const thrust = (k: number) => {
        const ext = ease(Math.max(0, Math.min(k, 1)));
        grip(-0.95 - 0.65 * ext, 0.36);
        sword.root.rotation.set(PI, 0, 0);
        r.torso.rotation.set(0.12 + 0.25 * ext, 0.55 * (1 - ext), 0);
        r.body.position.z = 0.14 * ext;
        r.legL.rotation.x = -0.8 * ext;
        r.legR.rotation.x = 0.6 * ext;
        r.body.position.y -= 0.07 * ext;
      };

      // Pose dasar (jalan/diam) seperti hero lain: pedang di tangan kanan, ujung condong ke depan-bawah
      // seperti artwork; tangan kiri berayun natural mengikuti langkah.
      const sw = Math.sin(a.walk) * a.mv;
      const idle = 1 - a.mv;
      const br = Math.sin(a.t * 1.8) * idle;
      r.armR.rotation.set(-0.3 + sw * 0.22 + br * 0.02, 0, -0.16);
      r.armL.rotation.set(0.05 - sw * 0.6 + br * 0.03, 0, 0.14 + br * 0.03);
      sword.root.rotation.set(PI / 2 + 0.42, 0, 0.1);
      r.torso.rotation.set(0.04 + a.mv * 0.08, -sw * 0.12, 0);
      r.head.rotation.set(0, sw * 0.08, 0);
      sword.holyGlow.scale.setScalar(2.8);

      const h = g.heroes[5];
      const q = h?.qT ?? 0;
      const eT = h?.eT ?? 0;

      if (q > 1.3) {
        // ULTI 1: rapal mantera, Excalibur diangkat ke langit dua tangan
        const u = ease(Math.min((2.4 - q) / 0.35, 1));
        grip(-0.8 - 2.1 * u, 0.34 - 0.1 * u);
        sword.root.rotation.set(PI / 2 - 0.55 + (PI / 2 + 0.55) * u, 0, 0);
        r.head.rotation.x = -0.3 * u;
        r.torso.rotation.x = -0.12 * u;
        r.legL.rotation.x = -0.25 * u;
        r.legR.rotation.x = 0.2 * u;
        sword.holyGlow.scale.setScalar(2.5 + u * 1.5 + Math.sin(a.t * 20) * 0.4);
      } else if (q > 0.5) {
        // ULTI 2: tebasan vertikal dari atas ke bawah, kaki melangkah
        const e = ease(Math.min((1.3 - q) / 0.2, 1));
        grip(-2.9 + e * 2.9, 0.24 + e * 0.1);
        sword.root.rotation.set(PI, 0, 0);
        r.torso.rotation.x = -0.12 + e * 0.5;
        r.head.rotation.x = e * 0.2;
        r.legL.rotation.x = -0.7 * e;
        r.legR.rotation.x = 0.5 * e;
        r.body.position.y -= 0.08 * e;
      } else if (eT > 0) {
        // Skill E: Strike Air Charge — ancang-ancang rendah, menerjang dengan pedang di depan, tebasan naik di ujung
        const u = 1 - eT / ARTHUR_E.dur, w0 = ARTHUR_E.windup / ARTHUR_E.dur, w1 = (ARTHUR_E.windup + ARTHUR_E.dash) / ARTHUR_E.dur;
        if (u < w0) {
          const e = ease(u / w0);
          grip(-0.6, 0.32);
          sword.root.rotation.set(PI / 2 + 0.9, 0, 0.6);
          r.torso.rotation.set(0.35 * e, 0.7 * e, 0);
          r.head.rotation.y = -0.5 * e;
          r.legL.rotation.x = -0.7 * e; r.legR.rotation.x = 0.6 * e;
          r.body.position.y -= 0.2 * e;
          sword.windAura.scale.setScalar(1.6 + e * 2.4);
        } else if (u < w1) {
          // menerjang: badan condong jauh ke depan, pedang menusuk lurus, jubah berkibar
          grip(-1.45, 0.22);
          sword.root.rotation.set(PI / 2, 0, 0);
          r.body.rotation.x = 0.45;
          r.torso.rotation.set(0.1, -0.15, 0);
          r.head.rotation.x = -0.35;
          r.legL.rotation.x = -1.0; r.legR.rotation.x = 0.85;
          r.body.position.y -= 0.12;
          sword.windAura.scale.setScalar(3.6 + Math.sin(a.t * 30) * 0.3);
          if (Math.random() < 0.8) emit((g.arthurBuffT ?? 0) > 0 ? 1 : 5, g.p.x + (Math.random() - 0.5) * 2.4, g.p.y + 0.3 + Math.random() * 1.6, g.p.z + (Math.random() - 0.5) * 2.4, 2, 4, 0, 0.35, 0.16);
        } else {
          const e = ease(Math.min(1, (u - w1) / (1 - w1)));
          grip(-0.5 - 2.4 * e, 0.28);
          sword.root.rotation.set(PI, 0, 0);
          r.torso.rotation.set(0.35 - 0.6 * e, 0, 0);
          r.head.rotation.x = -0.25 * e;
          r.legL.rotation.x = -0.8 * (1 - e); r.legR.rotation.x = 0.55 * (1 - e);
          sword.windAura.scale.setScalar(3.4 - e * 1.6);
        }
      } else if (a.k >= 0) {
        // Serangan biasa 4 combo, dua tangan + langkah kaki
        const e = ease(Math.min(a.k / 0.55, 1));
        const s = a.step % 4;
        lunge(a.k, s % 2 === 0);
        if (s === 0) {
          grip(-2.6 + e * 2.6);
          r.torso.rotation.set(e * 0.35, 0.5 - e, 0);
        } else if (s === 1) {
          grip(-1.3, 0.3);
          sword.root.rotation.set(PI / 2 + 0.15, 0, -1.25);
          r.torso.rotation.set(0.1, -1.0 + e * 2.0, 0);
        } else if (s === 2) {
          grip(-1.3, 0.3);
          sword.root.rotation.set(PI / 2 + 0.15, 0, 1.25);
          r.torso.rotation.set(0.1, 1.0 - e * 2.0, 0);
        } else {
          // Combo ke-4 (Strike Air): pose MENUSUK, tarik lalu tusuk lurus ke depan
          thrust(Math.min(a.k / 0.35, 1));
        }
      } else if (a.cast > 0) {
        // Seal Thirteen: menerjang dengan pose MENUSUK
        thrust(1);
        r.torso.rotation.x += 0.1;
      }

      // Setelah Excalibur: aura emas tipis + percikan emas (seperti Gilgamesh)
      goldAura.visible = goldVeil.visible = unsealed;
      if (unsealed) {
        goldAura.material.opacity = 0.22 + Math.sin(a.t * 3.5) * 0.06;
        goldVeil.material.opacity = 0.045 + Math.sin(a.t * 2.5) * 0.015;
        if (Math.random() < 0.35) emit(1, g.p.x + (Math.random() - 0.5) * 1.2, g.p.y + 0.1, g.p.z + (Math.random() - 0.5) * 1.2, 1, 0.5, -0.4, 0.8, 0.14);
        if (Math.random() < 0.12) emit(1, g.p.x + (Math.random() - 0.5) * 0.8, g.p.y + 0.6 + Math.random() * 1.2, g.p.z + (Math.random() - 0.5) * 0.8, 2, 1.6, 1.5, 0.35, 0.08);
      } else if (Math.random() < 0.2) {
        emit(5, g.p.x + (Math.random() - 0.5) * 1.0, g.p.y + 0.2 + Math.random() * 1.2, g.p.z + (Math.random() - 0.5) * 1.0, 1, 0.4, 0, 0.4, 0.12);
      }
    },
  };
}

// ================================================================ Ghost (dulu Ghost; hero pemula, tanpa elemen)
/** Ghost "The Adventurer" sesuai concept sheet: rambut hitam jabrik, mata biru, mantel putih kerah tinggi,
 *  jubah biru tua berlapis putih dengan tepi & lambang bintang emas, baju dalam hitam, pelindung bahu/lutut emas
 *  ber-permata biru, sabuk kulit, sarung tangan hitam berpelindung emas.
 *  Senjata berganti kapan saja (g.ghostW): 0 pedang, 1 busur emas, 2 tombak emas, 3 kapak emas. */
function ghost(): HeroView {
  const r = makeRig(1.13); // disamakan dengan patokan pria (Gilgamesh 1.18 / Arthur 1.08)
  r.head.position.y = 0.662; // REVISI 4: leher tetap terlihat, kepala tidak melayang
  r.head.scale.setScalar(0.85); // REVISI 4: kepala dikecilkan — proporsi petualang dewasa, tidak kebesaran
  const SKIN = 0xf6d3b5, HAIR = 0x111219, HAIR2 = 0x262a3a, EYE = 0x2f6fe0, COAT = 0xf4f5fa, COAT2 = 0xd6d9e6;
  const NAVY = 0x2c3192, NAVY2 = 0x1c1f62, BLACK = 0x17181f, BLACK2 = 0x2a2c36, GOLD = 0xe6b54c, GOLD2 = 0xa9782a;
  const BELT = 0x5b3a22, GEM = 0x5aa8ff, STEEL = 0xeaf0fa, STEEL2 = 0xb7c2d6;
  // ===== Ghost HD (REVISI 3): "The Adventurer" sesuai foto — jaket putih pas badan bertepi biru-emas (TANPA jubah/tudung),
  // baju dalam hitam, leher terlihat, rambut hitam jabrik rapi
  animeBody(r, { skin: SKIN, top: BLACK, arm: COAT, hand: BLACK, leg: BLACK2, boot: BLACK, w: 1.02 });
  const OPEN = 0.62; // celah depan mantel (radian)
  new PB()
    // mantel atas (terbuka di depan) + tepi biru & emas di bukaan
    .add(lathe([[0.122, -0.01], [0.13, 0.1], [0.142, 0.22], [0.158, 0.33], [0.16, 0.4], [0.135, 0.455], [0.085, 0.49]], 48, OPEN / 2, TAU - OPEN), COAT, Z, Z, [1, 1, 0.74])
    .add(plate([[0, 0], [0.024, 0], [0.034, 0.5], [0.01, 0.5]], 0.012, 0.003), NAVY, [0.042, -0.01, 0.1], [0, 0.35, 0])
    .add(plate([[0, 0], [-0.024, 0], [-0.034, 0.5], [-0.01, 0.5]], 0.012, 0.003), NAVY, [-0.042, -0.01, 0.1], [0, -0.35, 0])
    .add(box(0.008, 0.5, 0.012), GOLD, [0.068, 0.24, 0.104], [0, 0.35, 0]).add(box(0.008, 0.5, 0.012), GOLD, [-0.068, 0.24, 0.104], [0, -0.35, 0])
    // kerah berdiri terbuka (tidak menutupi leher)
    .add(lathe([[0.1, 0.44], [0.104, 0.475], [0.128, 0.505]], 26, 1.0, TAU - 2.0), COAT, Z, Z, [1, 1, 0.82])
    .add(lathe([[0.128, 0.505], [0.104, 0.475], [0.1, 0.44]].map(([x, y]) => [x! - 0.005, y!] as [number, number]), 26, 1.0, TAU - 2.0), NAVY2, Z, Z, [1, 1, 0.82])
    .add(lathe([[0.128, 0.502], [0.132, 0.51]], 26, 1.0, TAU - 2.0), GOLD, Z, Z, [1, 1, 0.82])
    .add(new THREE.CylinderGeometry(0.04, 0.042, 0.1, 16), SKIN, [0, 0.6, 0.003])
    // tali kulit menyilang + gesper, sabuk & kantong
    .add(taper([[0.12, 0.43, 0.06], [0.03, 0.3, 0.115], [-0.11, 0.08, 0.09]], 0.016, 0.016, 12, 6), BELT)
    .add(hring(0.022, 0.006, TAU, 16), GOLD, [-0.005, 0.27, 0.118])
    .add(lathe([[0.128, 0.0], [0.13, 0.03], [0.128, 0.065]], 24), BELT, [0, 0.01, 0], Z, [1, 1, 0.78])
    .add(plate([[-0.03, -0.024], [0.03, -0.024], [0.03, 0.024], [-0.03, 0.024]], 0.012, 0.004), GOLD, [0, 0.04, 0.104]).add(sph(0.012, 10, 8), GEM, [0, 0.04, 0.114], Z, [1, 1, 0.5], "glow")
    .add(capsule(0.035, 0.04, 10), BELT, [0.12, -0.02, 0.06], [0, 0, 0.1]).add(capsule(0.03, 0.03, 10), BELT, [-0.13, -0.01, 0.05])
    // ekor mantel panjang (depan terbelah, belakang utuh) bertepi emas
    .add(lathe([[0.13, 0.0], [0.16, -0.1], [0.195, -0.22], [0.215, -0.3]], 40, 1.0, TAU - 2.0), COAT, Z, Z, [1, 1, 0.8])
    .add(lathe([[0.215, -0.3], [0.195, -0.22], [0.16, -0.1], [0.13, 0.0]].map(([x, y]) => [x! - 0.005, y!] as [number, number]), 40, 1.0, TAU - 2.0), NAVY2, Z, Z, [1, 1, 0.8])
    .add(lathe([[0.214, -0.28], [0.218, -0.315]], 28, 1.0, TAU - 2.0), GOLD, Z, Z, [1, 1, 0.8])
    .add(lathe([[0.208, -0.25], [0.213, -0.28]], 28, 1.0, TAU - 2.0), NAVY, Z, Z, [1, 1, 0.8])
    // lambang kompas emas di punggung jaket (cincin + bintang 8 sudut + permata)
    .add(tor(0.07, 0.008, TAU, 32), GOLD, [0, 0.27, -0.112]).add(star4(0.095, 0.01), GOLD, [0, 0.27, -0.116])
    .add(star4(0.06, 0.01), GOLD2, [0, 0.27, -0.12], [0, 0, PI / 4]).add(oct(0.02), GEM, [0, 0.27, -0.128], Z, 1, "glow")
    .build(r.torso);
  // pauldron emas berlapis + permata biru (bahu ikut lengan)
  for (const [arm, sd] of [[r.armL, 1], [r.armR, -1]] as const) new PB()
    .add(sph(0.088, 18, 12, ), GOLD, [sd * 0.012, 0.02, 0], Z, [1.1, 0.62, 1.05])
    .add(sph(0.078, 18, 12), NAVY, [sd * 0.02, -0.015, 0], Z, [1.12, 0.45, 1.06])
    .add(sph(0.07, 18, 12), GOLD2, [sd * 0.025, -0.045, 0], Z, [1.1, 0.4, 1.0])
    .aim(cone(0.022, 0.1, 10), GOLD2, [sd * 0.05, 0.06, 0], [sd * 0.6, 1, 0])
    .aim(cone(0.018, 0.085, 10), GOLD, [sd * 0.06, 0.04, 0.05], [sd * 0.7, 0.8, 0.4])
    .aim(cone(0.018, 0.085, 10), GOLD, [sd * 0.06, 0.04, -0.05], [sd * 0.7, 0.8, -0.4])
    .add(tor(0.06, 0.006, PI, 16), GOLD, [sd * 0.03, -0.04, 0], [0, PI / 2, sd > 0 ? PI : 0])
    .add(oct(0.02), GEM, [sd * 0.02, 0.03, 0.08], Z, 1, "glow")
    // lengan mantel: manset biru-emas, bracer emas, sarung tangan hitam
    .add(new THREE.CylinderGeometry(0.05, 0.056, 0.07, 16), NAVY, [0, -0.33, 0]).add(hring(0.054, 0.007), GOLD, [0, -0.3, 0], [PI / 2, 0, 0])
    .add(new THREE.CylinderGeometry(0.044, 0.04, 0.16, 16), GOLD, [0, -0.46, 0]).add(oct(0.017), GEM, [0, -0.46, 0.045], Z, 1, "glow")
    .build(arm);
  // sepatu bot tinggi hitam bertepi emas + pelindung lutut emas ber-permata
  for (const leg of [r.legL, r.legR]) new PB()
    .add(new THREE.CylinderGeometry(0.062, 0.056, 0.32, 16), BLACK, [0, -0.7, 0]).add(hring(0.062, 0.009), GOLD, [0, -0.54, 0], [PI / 2, 0, 0])
    .add(plate([[0, 0.06], [0.045, 0.01], [0.03, -0.06], [-0.03, -0.06], [-0.045, 0.01]], 0.02, 0.006), GOLD, [0, -0.43, 0.06])
    .add(oct(0.018), GEM, [0, -0.43, 0.08], Z, 1, "glow")
    .add(sph(0.054, 14, 10), BLACK, [0, -0.885, 0.04], Z, [1, 0.62, 2.1]).add(box(0.1, 0.02, 0.2), GOLD2, [0, -0.915, 0.04])
    .build(leg);
  // ---- kepala: rambut hitam jabrik bervolume (helai melengkung), poni menutupi dahi, satu antena
  const hd = animeSkull(new PB(), SKIN);
  // REVISI 4: rambut hitam jabrik MENCUAT KE ATAS (tidak ada helai yang jatuh ke bawah) — tutup kepala rapat,
  // duri-duri tebal melengkung naik ke atas & ke belakang, poni pendek runcing yang juga terangkat, kilau biru tipis.
  hd.add(sph(0.158, 28, 20), HAIR, [0, 0.055, -0.03], Z, [1.0, 0.86, 1.0])
    .add(sph(0.15, 26, 18), HAIR, [0, 0.02, -0.05], Z, [1.0, 0.9, 0.96]);
  /** Duri rambut: berakar di permukaan kepala (sudut a mengelilingi kepala, th dari puncak), lalu melengkung KE ATAS. */
  const spike = (a: number, th: number, len: number, rr: number, up: number, back: number, c: number) => {
    const sx = Math.sin(th) * Math.sin(a), sy = Math.cos(th), sz = Math.sin(th) * Math.cos(a);
    const base: V3 = [sx * 0.15, 0.05 + sy * 0.14, sz * 0.15 - 0.03];
    const pts: V3[] = [];
    for (let j = 0; j < 5; j++) {
      const u = j / 4, rise = up * 0.45 * u * u;
      pts.push([base[0] + sx * len * u * 0.6, base[1] + len * 0.7 * u * (0.25 + sy * 0.25) + rise, base[2] + sz * len * u * 0.5 - back * 1.6 * u * u]);
    }
    hd.add(taper(pts, rr, 0.002, 16, 8), c);
  };
  // mahkota: duri besar ke atas-belakang
  for (let i = 0; i < 9; i++) {
    const a = PI + (i - 4) * 0.36;
    spike(a, 0.55 + (i % 2) * 0.18, 0.16 + (i % 3) * 0.03, 0.05, 0.1 + (i % 2) * 0.04, 0.07, i % 3 ? HAIR : HAIR2);
  }
  // sisi atas: duri mencuat ke atas-samping
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) spike(sd * (1.0 + i * 0.4), 0.7 + i * 0.12, 0.13, 0.045, 0.09, 0.03, i % 2 ? HAIR2 : HAIR);
  // ubun-ubun: duri tegak paling tinggi
  for (let i = 0; i < 5; i++) spike((i - 2) * 0.55 + PI * 0.1, 0.18 + (i % 2) * 0.12, 0.14 + (i % 2) * 0.03, 0.05, 0.12, 0.05, i % 2 ? HAIR2 : HAIR);
  // poni depan pendek, ujungnya terangkat (berhenti jauh di atas mata)
  [[-0.55, 0.95], [-0.25, 0.9], [0.05, 0.98], [0.32, 0.9], [0.6, 0.95]].forEach(([a, th], i) => spike(a!, th!, 0.09, 0.038, 0.07, -0.01, i % 2 ? HAIR2 : HAIR));
  // cambang pendek rapi (tidak turun melewati telinga)
  for (const sd of [-1, 1]) hd.add(sph(0.05, 14, 10), HAIR, [sd * 0.14, 0.03, -0.01], Z, [0.45, 1.0, 0.85]);
  // antena kecil ke atas
  hd.add(taper([[0.0, 0.19, 0.03], [0.03, 0.27, 0.04], [0.07, 0.31, 0.0]], 0.016, 0.002, 14, 8), HAIR);
  // kilau rambut biru-hitam
  for (let i = 0; i < 4; i++) { const u = (i - 1.5) / 1.5; hd.add(taper([[u * 0.06, 0.17, 0.08], [u * 0.075, 0.2, 0.11]], 0.006, 0.002, 8, 4), 0x4a5a8a); }
  hd.build(r.head);
  buildFace(animeFace(new PB(), { eye: EYE, eye2: 0x8cc4ff, lash: 0x14141c, brow: HAIR, sharp: 0.35, lip: 0xb06a55 }), r.head);

  // ---- senjata (dibangun sepanjang +Y; gagang di titik genggam = 0) + kepalan sarung tangan membungkus gagang
  const hold = (parent: THREE.Object3D) => { const gg = grp(parent, 0, -0.6, 0); gg.rotation.x = PI / 2; return gg; };
  /** Kepalan sarung tangan hitam yang benar-benar menggenggam gagang: 4 jari melingkar, ibu jari, punggung tangan & pelindung emas. */
  /** REVISI GHOST MURNI: senjata melayang sendiri tanpa tangan — tidak ada kepalan/sarung tangan di gagang. */
  const fist = (pb: PB, _y = 0, _rad = 0.026) => pb;
  const sword = hold(r.armR);
  // REVISI 3: pedang petualang — bilah baja ramping dengan alur biru menyala, pelindung emas bersayap, gagang biru berlilit emas.
  // Bilah diputar 90° di sumbunya: sisi tajam menghadap depan saat digenggam (bukan sisi lebar).
  const swordIn = grp(sword); swordIn.rotation.y = PI / 2;
  const swPb = fist(new PB()
    .add(plate([[-0.034, 0.11], [0.034, 0.11], [0.03, 0.95], [0, 1.12], [-0.03, 0.95]], 0.016, 0.004), STEEL)
    .add(plate([[-0.009, 0.15], [0.009, 0.15], [0.007, 0.9], [0, 0.98], [-0.007, 0.9]], 0.02, 0.002), GEM, Z, Z, 1, "glow")
    .add(plate([[-0.16, 0.055], [-0.12, 0.1], [-0.045, 0.092], [0, 0.135], [0.045, 0.092], [0.12, 0.1], [0.16, 0.055], [0.05, 0.06], [0, 0.04], [-0.05, 0.06]], 0.036, 0.006), GOLD)
    .add(oct(0.026), GEM, [0, 0.085, 0.024], Z, 1, "glow").add(oct(0.026), GEM, [0, 0.085, -0.024], Z, 1, "glow")
    .add(plate([[-0.03, 0.1], [0.03, 0.1], [0.022, 0.2], [0, 0.23], [-0.022, 0.2]], 0.028, 0.004), GOLD2)
    .add(cyl(0.02, 0.022, 0.2, 10), NAVY2, [0, -0.02, 0]), 0, 0.022);
  for (let i = 0; i < 3; i++) swPb.add(hring(0.023, 0.004), GOLD, [0, -0.09 + i * 0.065, 0], [PI / 2, 0, 0]);
  swPb.add(oct(0.032), GOLD, [0, -0.15, 0], Z, [1, 1.3, 1]).add(oct(0.016), GEM, [0, -0.15, 0.02], Z, 1, "glow");
  swPb.build(swordIn);
  const spear = hold(r.armR);
  const spearMark = grp(spear, 0, 0.55, 0);
  fist(new PB()
    .add(cyl(0.02, 0.022, 2.0, 8), GOLD, [0, 0.3, 0]).add(tor(0.024, 0.008, TAU, 8), GOLD2, [0, 0.55, 0], [PI / 2, 0, 0])
    .aim(crystal(0.07, 0.5, 4, 0.25, 0.4), STEEL, [0, 1.3, 0], [0, 1, 0]).aim(crystal(0.04, 0.42, 4, 0.25, 0.4), GEM, [0, 1.33, 0], [0, 1, 0], 1, "glow")
    .aim(cone(0.03, 0.14, 4), GOLD, [0.06, 1.28, 0], [0.8, -0.5, 0]).aim(cone(0.03, 0.14, 4), GOLD, [-0.06, 1.28, 0], [-0.8, -0.5, 0])
    .add(oct(0.035), GEM, [0, 1.27, 0], Z, 1, "glow").add(cone(0.025, 0.1, 5), GOLD2, [0, -0.73, 0], [PI, 0, 0]))
    .build(spear);
  const axe = hold(r.armR);
  const axeMark = grp(axe, 0, 0.42, 0);
  const bit = (sd: number) => slab([[0, -0.08], [sd * 0.2, -0.17], [sd * 0.27, 0], [sd * 0.2, 0.17], [0, 0.08]], 0.03);
  fist(new PB()
    .add(cyl(0.024, 0.026, 1.05, 8), GOLD2, [0, 0.28, 0]).add(tor(0.027, 0.008, TAU, 8), GOLD, [0, 0.42, 0], [PI / 2, 0, 0])
    .add(bit(1), STEEL, [0.03, 0.72, 0]).add(bit(-1), STEEL, [-0.03, 0.72, 0])
    .add(box(0.08, 0.2, 0.06), GOLD, [0, 0.72, 0]).add(oct(0.035), GEM, [0, 0.72, 0.04], Z, 1, "glow")
    .aim(cone(0.025, 0.12, 4), GOLD, [0, 0.86, 0], [0, 1, 0]).add(sph(0.03, 6, 5), GOLD, [0, -0.25, 0])
    .add(slab([[0.25, -0.17], [0.31, 0], [0.25, 0.17], [0.27, 0]], 0.034), GOLD, [0.03, 0.72, 0]).add(slab([[-0.25, -0.17], [-0.31, 0], [-0.25, 0.17], [-0.27, 0]], 0.034), GOLD, [-0.03, 0.72, 0])
    .add(box(0.006, 0.26, 0.036), GEM, [0.15, 0.72, 0], Z, 1, "glow").add(box(0.006, 0.26, 0.036), GEM, [-0.15, 0.72, 0], Z, 1, "glow"))
    .build(axe);
  // busur emas melengkung (tangan kiri) + anak panah (tangan kanan)
  const bow = hold(r.armL);
  const bowPb = fist(new PB(), 0, 0.03);
  for (let i = 0; i < 11; i++) {
    const u = (i / 10) * 2 - 1, a = u * 1.05;
    bowPb.add(box(0.035, 0.13, 0.03), i === 5 ? NAVY2 : GOLD, [0, Math.sin(a) * 0.62, (Math.cos(a) - 1) * 0.5 + Math.abs(u) ** 3 * 0.12], [-a, 0, 0]);
  }
  bowPb.add(oct(0.035), GEM, [0, 0, 0.03], Z, 1, "glow").add(box(0.006, 1.06, 0.006), 0xeeeeff, [0, 0, -0.3]);
  bowPb.build(bow);
  const arrow = hold(r.armR);
  new PB().add(cyl(0.008, 0.008, 0.72, 4), GOLD2, [0, 0.2, 0]).aim(crystal(0.025, 0.1, 4, 0.3), GEM, [0, 0.56, 0], [0, 1, 0], 1, "glow").add(box(0.04, 0.08, 0.004), COAT, [0, -0.12, 0]).build(arrow);
  const weapons = [sword, bow, spear, axe];
  // ---- senjata roh (ulti): pedang, kapak, busur, tombak cahaya mengorbit
  const spirits = [0, 3, 1, 2].map((w) => {
    const gg = new THREE.Group(); r.root.add(gg);
    const pb = new PB();
    if (w === 0) pb.add(slab([[-0.08, 0], [0.08, 0], [0.07, 1.6], [0, 1.85], [-0.07, 1.6]], 0.03), 0xbfe0ff, Z, Z, 1, "glow").add(box(0.5, 0.07, 0.08), GOLD, Z, Z, 1, "glow");
    else if (w === 3) pb.add(cyl(0.04, 0.04, 1.6, 6), GOLD, [0, 0.8, 0], Z, 1, "glow").add(bit(1), 0xbfe0ff, [0.05, 1.4, 0], Z, [1.8, 1.8, 1], "glow").add(bit(-1), 0xbfe0ff, [-0.05, 1.4, 0], Z, [1.8, 1.8, 1], "glow");
    else if (w === 1) { for (let i = 0; i < 9; i++) { const a = ((i / 8) * 2 - 1) * 1.05; pb.add(box(0.06, 0.24, 0.05), 0xbfe0ff, [0, 0.9 + Math.sin(a) * 0.9, (Math.cos(a) - 1) * 0.7], [-a, 0, 0], 1, "glow"); } }
    else pb.add(cyl(0.035, 0.035, 2.2, 6), GOLD, [0, 1.1, 0], Z, 1, "glow").aim(crystal(0.12, 0.7, 4, 0.25, 0.4), 0xbfe0ff, [0, 2.2, 0], [0, 1, 0], 1, "glow");
    pb.build(gg);
    const gl = glowSprite(GEM, 1.6, 0.5); gl.position.y = 0.9; gg.add(gl);
    gg.visible = false;
    return gg;
  });
  const SPIRIT_AT = [0.35, 0.6, 0.85, 1.1];
  const _mk = new THREE.Vector3();
  /** Tangan kiri ikut menggenggam gagang (dua tangan) di titik `mark`. */
  const leftGrip = (mark: THREE.Object3D) => {
    r.root.updateMatrixWorld(true);
    mark.getWorldPosition(_mk); r.torso.worldToLocal(_mk);
    reach(r.armL, _mk.x, _mk.y, _mk.z);
  };
  // ===== REVISI v8: GHOST. Wujud manusia disembunyikan, diganti hantu berselimut kain (sesuai doodle referensi):
  // kepala bulat, kain menjuntai bergelombang di bawah, mata oval hitam, tangan kecil dari kain yang "memegang"
  // senjata sambil melayang. Aura hantu ungu-pucat; saat ulti Kutukan Darah mata menyala MERAH.
  const keep = new Set<THREE.Object3D>([...weapons, arrow, ...spirits]);
  r.root.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh && !(o as THREE.Sprite).isSprite) return;
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (keep.has(p)) return;
    o.visible = false;
  });
  const SHEET = 0xf3ecdc, SHEET2 = 0xd9cfbd;
  const sheetGeo = (() => {
    const pts = [[0.001, 0.8], [0.1, 0.785], [0.18, 0.74], [0.235, 0.66], [0.262, 0.55], [0.27, 0.42], [0.272, 0.26], [0.29, 0.06], [0.325, -0.18], [0.37, -0.42], [0.41, -0.6], [0.43, -0.7]]
      .map(([x, y]) => new THREE.Vector2(x, y));
    const gg = new THREE.LatheGeometry(pts, 56);
    const pos = gg.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (y < -0.3) {                       // ujung kain bergelombang (scallop) seperti hantu kartun
        const a = Math.atan2(z, x), k = (-0.3 - y) / 0.4;
        pos.setY(i, y + Math.abs(Math.sin(a * 3.5)) * 0.11 * k);
      }
    }
    gg.computeVertexNormals();
    return gg;
  })();
  const ghost = new THREE.Group(); r.torso.add(ghost);
  ghost.position.y = -0.12;
  new PB().add(sheetGeo, SHEET).add(sph(0.06, 12, 8), SHEET2, [0, -0.66, 0], Z, [3.6, 0.3, 3.6]).build(ghost);
  // mata oval + mulut kecil (material sendiri supaya bisa berubah merah saat ulti)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x15121a });
  const eyeGeo = new THREE.SphereGeometry(1, 14, 10);
  const eyes = [-1, 1].map((sd) => {
    const m = new THREE.Mesh(eyeGeo, eyeMat);
    m.position.set(sd * 0.085, 0.53, 0.248); m.scale.set(0.034, 0.056, 0.02); m.rotation.y = sd * 0.3;
    ghost.add(m); return m;
  });
  const mouth = new THREE.Mesh(eyeGeo, eyeMat); mouth.position.set(0, 0.43, 0.262); mouth.scale.set(0.022, 0.016, 0.01); ghost.add(mouth);
  const eyeGlow = [-1, 1].map((sd) => { const gl = glowSprite(0xff1a1a, 0.32, 0); gl.position.set(sd * 0.085, 0.53, 0.29); ghost.add(gl); return gl; });
  // tangan kain kecil di ujung lengan (senjata tampak dipegang tangan hantu yang melayang)
  // REVISI GHOST MURNI: tidak ada tangan sama sekali — tiap senjata melayang sendiri, dilumuri aura hantu
  // (cangkang tembus pandang additive + api arwah di sepanjang bilah) yang berdenyut & berubah merah saat Kutukan Darah.
  const wAuraMat = new THREE.MeshBasicMaterial({ color: 0xb59cff, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, fog: false });
  const wAuraCore = new THREE.MeshBasicMaterial({ color: 0xe6dcff, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const wGlows: THREE.Sprite[] = [];
  for (const wpn of [...weapons, arrow]) {
    const shells: THREE.Mesh[] = [];
    wpn.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry) shells.push(m); });
    // ringan untuk HP: cangkang aura hanya di 4 bagian terbesar tiap senjata (bilah/gagang), inti hanya di bagian terbesar
    shells.sort((p, q) => (q.geometry.getAttribute("position")?.count ?? 0) - (p.geometry.getAttribute("position")?.count ?? 0));
    shells.slice(0, 4).forEach((m, k) => {
      const sh = new THREE.Mesh(m.geometry, wAuraMat); sh.scale.setScalar(1.22); m.add(sh);
      if (k === 0) { const sc = new THREE.Mesh(m.geometry, wAuraCore); sc.scale.setScalar(1.08); m.add(sc); }
    });
    for (const y of [0.15, 0.5, 0.85]) { const gl = glowSprite(0x9d7bff, 0.55, 0.3); gl.position.set(0, y, 0); wpn.add(gl); wGlows.push(gl); }
  }
  const mitts = 0;
  const _wp = new THREE.Vector3();
  // aura hantu: cangkang tembus pandang + cahaya ungu pucat
  const auraMat = new THREE.MeshBasicMaterial({ color: 0xbfa8ff, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, fog: false });
  const aura = new THREE.Mesh(sheetGeo, auraMat); aura.scale.setScalar(1.14); ghost.add(aura);
  const auraGlow = glowSprite(0xa58bff, 2.6, 0.35); auraGlow.position.y = 0.2; ghost.add(auraGlow);
  void mitts;
  return {
    root: r.root,
    update(g, a, emit) {
      walkPose(r, a, 0.6, 0.45);
      const w = g.ghostW ?? 0;
      // Ghost melayang: tubuh naik-turun pelan, kain berayun, mata merah saat Kutukan Darah
      const curse = (g.ghostCurse ?? 0) > 0;
      eyeMat.color.setHex(curse ? 0xff1010 : 0x15121a);
      for (const gl of eyeGlow) (gl.material as THREE.SpriteMaterial).opacity = curse ? 0.85 + Math.sin(a.t * 14) * 0.15 : 0;
      for (const e of eyes) e.scale.y = curse ? 0.046 : 0.056;
      auraMat.color.setHex(curse ? 0xff2a3a : 0xbfa8ff);
      auraMat.opacity = (curse ? 0.26 : 0.14) + Math.sin(a.t * 3) * 0.04;
      (auraGlow.material as THREE.SpriteMaterial).color.setHex(curse ? 0xff2030 : 0xa58bff);
      ghost.rotation.set(-a.mv * 0.18 + Math.sin(a.t * 2.2) * 0.03, 0, Math.sin(a.t * 1.7) * 0.05);
      ghost.scale.set(1 + Math.sin(a.t * 3.1) * 0.02, 1 - Math.sin(a.t * 3.1) * 0.02, 1 + Math.sin(a.t * 3.1) * 0.02);
      if (Math.random() < 0.25) emit(curse ? 4 : 3, g.p.x + (Math.random() - 0.5) * 0.8, g.p.y + 0.4 + Math.random() * 0.6, g.p.z + (Math.random() - 0.5) * 0.8, 1, 0.5, 0.4, 0.7, 0.1);
      if (curse && Math.random() < 0.2) emit(4, g.p.x + (Math.random() - 0.5) * 0.6, g.p.y + 1.2, g.p.z + (Math.random() - 0.5) * 0.6, 1, 0.3, -1.5, 0.5, 0.08);
      weapons.forEach((m, i) => (m.visible = i === w));
      wAuraMat.color.setHex(curse ? 0xff2a40 : 0xb59cff); wAuraMat.opacity = 0.26 + Math.sin(a.t * 5) * 0.08;
      wAuraCore.color.setHex(curse ? 0xff9aa0 : 0xe6dcff);
      for (let gi = 0; gi < wGlows.length; gi++) { const sm2 = wGlows[gi]!.material as THREE.SpriteMaterial; sm2.color.setHex(curse ? 0xff2030 : 0x9d7bff); sm2.opacity = 0.22 + Math.sin(a.t * 6 + gi * 1.7) * 0.1; }
      // senjata melayang: sedikit menjauh dari tubuh & bergoyang pelan (tidak dipegang tangan)
      for (const m of [...weapons, arrow]) { m.position.x = Math.sin(a.t * 2.3 + m.id) * 0.03; m.position.z = 0.06 + Math.cos(a.t * 1.9 + m.id) * 0.03; }
      if (Math.random() < 0.35) { const wv = weapons[w]; if (wv) { wv.getWorldPosition(_wp); emit(curse ? 4 : 3, _wp.x + (Math.random() - 0.5) * 0.3, _wp.y + Math.random() * 0.5, _wp.z + (Math.random() - 0.5) * 0.3, 1, 0.3, 0.6, 0.5, 0.08); } }
      arrow.visible = w === 1;
      sword.rotation.set(PI / 2 + 0.55, 0, 0); spear.rotation.set(PI / 2 - 0.35, 0, 0); axe.rotation.set(PI / 2 - 0.15, 0, 0); bow.rotation.set(PI / 2, 0, 0);
      spear.position.y = axe.position.y = -0.6;
      const sw = Math.sin(a.walk) * a.mv, br = Math.sin(a.t * 1.8) * (1 - a.mv);
      let two = w === 2 || w === 3;
      // kuda-kuda dasar per senjata
      if (w === 0) { r.armR.rotation.set(-0.3 + sw * 0.2 + br * 0.03, 0, -0.14); sword.rotation.set(PI / 2 + 0.75, 0, 0); }
      else if (w === 1) { r.armL.rotation.set(-0.35 - sw * 0.2, 0, 0.18); r.armR.rotation.set(0.1 + sw * 0.3, 0, -0.12); bow.rotation.set(PI / 2 - 0.9, 0, 0); }
      else { r.armR.rotation.set(-0.55 + sw * 0.12 + br * 0.03, 0, -0.08); r.torso.rotation.y = 0.18; }
      const h = g.heroes[6];
      const q = h?.qT ?? 0, qd = GHOST.q.dur;
      const eT = h?.eT ?? 0;
      let lift = 0;
      if (q > 0) {
        // ULTI "Bintang Petualang"
        const u = 1 - q / qd, tq = u * qd;
        const jump = sm(0.08, 0.2, u) * (1 - sm(0.7, 0.76, u));
        lift = jump * 1.7 - 0.2 * sm(0, 0.08, u) * (1 - sm(0.08, 0.14, u)) - 0.28 * sm(0.74, 0.8, u) * (1 - sm(0.9, 1, u));
        if (u < 0.7) {
          r.armR.rotation.set(-2.5 + Math.sin(a.t * 6) * 0.05, 0, -0.35); r.armL.rotation.set(-0.4, 0, 1.0);
          r.legL.rotation.x = -0.5 * jump; r.legR.rotation.x = 0.35 * jump; r.torso.rotation.set(-0.15 * jump, 0, 0);
          sword.rotation.set(PI * 0.95, 0, 0); two = false;
        } else if (u < 0.76) {
          r.armR.rotation.set(-2.9, 0, 0.3); r.armL.rotation.set(-2.9, 0, -0.3); r.torso.rotation.set(-0.3, 0, 0); sword.rotation.set(PI, 0, 0);
        } else {
          const e = sm(0.74, 0.8, u);
          r.armR.rotation.set(mix(-2.9, -0.5, e), 0, 0.3); r.armL.rotation.set(mix(-2.9, -0.5, e), 0, -0.3);
          r.torso.rotation.set(0.45 * e, 0, 0); r.legL.rotation.x = -1.05 * e; r.legR.rotation.x = 0.8 * e; sword.rotation.set(PI, 0, 0);
        }
        spirits.forEach((sp, i) => {
          const on = false && tq > 0.1 && tq < (SPIRIT_AT[i] ?? 1); // REVISI v8: ulti Ghost tanpa senjata roh
          sp.visible = on;
          if (!on) return;
          const ang = a.t * 2.6 + (i / 4) * TAU, rad = 1.6;
          sp.position.set(Math.sin(ang) * rad, 1.1 + lift + Math.sin(a.t * 4 + i) * 0.1, Math.cos(ang) * rad);
          sp.rotation.set(0, ang + PI / 2, 0.35);
          sp.scale.setScalar(Math.min(1, (tq - 0.1) / 0.2) * 0.9);
        });
        if (Math.random() < 0.5) emit(6, g.p.x + (Math.random() - 0.5) * 2, g.p.y + lift + 0.5 + Math.random(), g.p.z + (Math.random() - 0.5) * 2, 1, 1.2, -0.3, 0.6, 0.15);
      } else {
        spirits.forEach((sp) => (sp.visible = false));
        if (a.k >= 0) {
          // serangan biasa: ancang-ancang -> ayunan cepat -> follow-through
          const k = a.k, wu = sm(0, 0.28, k), st = sm(0.22, 0.6, k), s = a.step % 4;
          r.legL.rotation.x = -0.5 * st; r.legR.rotation.x = 0.38 * st; r.body.position.y -= 0.05 * st;
          if (w === 1) {
            r.armL.rotation.set(-PI / 2, 0, 0.05); bow.rotation.set(PI / 2, 0, 0);
            r.armR.rotation.set(-PI / 2 + 0.08, 0, -0.08 - 0.42 * wu * (1 - st));
            r.torso.rotation.set(0, 0.45, 0); r.head.rotation.y = -0.4;
            arrow.visible = k < 0.5;
          } else if (w === 2) {
            r.armR.rotation.set(mix(mix(-0.55, -1.2, wu), -1.55, st), 0, 0.05);
            spear.rotation.set(PI, 0, 0); spear.position.y = -0.6 + 0.22 * wu - 0.45 * st;
            r.torso.rotation.set(0.12 * st, mix(0.4 * wu, -0.15, st), 0);
          } else if (w === 3) {
            const dir = s % 2 ? -1 : 1;
            if (s === 3) { r.armR.rotation.set(mix(mix(-0.55, -3.0, wu), -0.5, st), 0, 0); r.torso.rotation.set(mix(-0.25 * wu, 0.5, st), 0, 0); r.body.position.y += Math.sin(Math.min(1, k * 1.6) * PI) * 0.25; }
            else { r.armR.rotation.set(mix(mix(-0.55, -2.4, wu), -0.7, st), 0, dir * mix(0.6, -0.4, st)); r.torso.rotation.set(0.2 * st, dir * mix(0.7 * wu, -0.6, st), 0); }
            axe.rotation.set(PI / 2 + 0.6, 0, 0);
          } else {
            // pedang: kanan->kiri, kiri->kanan, tebasan naik, tebasan lompat dari atas
            sword.rotation.set(PI * 0.8, 0, 0);
            if (s === 0) { r.armR.rotation.set(-1.45, 0, mix(mix(-0.2, -1.3, wu), 1.15, st)); r.torso.rotation.set(0.1, mix(-0.6 * wu, 0.75, st), 0); }
            else if (s === 1) { r.armR.rotation.set(-1.45, 0, mix(mix(0.2, 1.2, wu), -1.2, st)); r.torso.rotation.set(0.1, mix(0.7 * wu, -0.75, st), 0); }
            else if (s === 2) { r.armR.rotation.set(mix(mix(-0.38, 0.45, wu), -2.6, st), 0, -0.2); r.torso.rotation.set(mix(0.25 * wu, -0.25, st), 0.2, 0); sword.rotation.set(PI / 2 + 0.3, 0, 0); }
            else {
              r.armR.rotation.set(mix(mix(-0.38, -2.95, wu), -0.45, st), 0, -0.1); r.armL.rotation.set(mix(mix(0, -2.95, wu), -0.45, st), 0, 0.1);
              r.torso.rotation.set(mix(-0.3 * wu, 0.5, st), 0, 0); r.body.position.y += Math.sin(Math.min(1, k * 1.5) * PI) * 0.3; sword.rotation.set(PI, 0, 0);
            }
            if (s < 3) r.armL.rotation.set(-0.35, 0, 0.55);
          }
          if (st > 0.2 && st < 0.9 && w !== 1 && Math.random() < 0.6) {
            const wp = new THREE.Vector3(); (w === 0 ? sword : w === 2 ? spear : axe).getWorldPosition(wp);
            emit(6, wp.x, wp.y, wp.z, 1, 0.6, 0, 0.25, 0.12);
          }
        } else if (a.cast > 0 || eT > 0) {
          const k = 1 - eT / 0.6;
          if (w === 0) { r.body.rotation.y = -ease(Math.min(1, k * 1.4)) * TAU; r.armR.rotation.set(-1.5, 0, 1.25); r.armL.rotation.set(-0.3, 0, 0.9); sword.rotation.set(PI * 0.85, 0, 0); r.body.position.y -= 0.12; r.legL.rotation.x = -0.5; r.legR.rotation.x = 0.4; }
          else if (w === 1) { r.armL.rotation.set(-2.5, 0, 0); r.armR.rotation.set(-2.35, 0, -0.35); bow.rotation.set(PI / 2, 0, 0); r.head.rotation.x = -0.35; r.torso.rotation.set(-0.2, 0.3, 0); arrow.visible = k < 0.4; }
          else if (w === 2) { r.armR.rotation.set(-1.55, 0, 0.05); spear.rotation.set(PI, 0, 0); spear.position.y = -1.0; r.torso.rotation.set(0.35, -0.15, 0); r.legL.rotation.x = -0.9; r.legR.rotation.x = 0.7; r.body.position.y -= 0.1; }
          else { const e = sm(0.25, 0.55, k); r.armR.rotation.set(mix(-3.0, -0.4, e), 0, 0); axe.rotation.set(PI / 2 + 0.6, 0, 0); r.torso.rotation.set(mix(-0.3, 0.55, e), 0, 0); r.body.position.y += Math.sin(Math.min(1, k * 1.8) * PI) * 0.4 - 0.15 * e; r.legL.rotation.x = -0.8 * e; r.legR.rotation.x = 0.6 * e; }
        }
      }
      r.body.position.y += lift + 0.32 + Math.sin(a.t * 2.4) * 0.07; // Ghost selalu melayang
      // kaki disembunyikan (kain), jadi ayunan kaki dinolkan supaya kain tidak ikut "melangkah"
      r.legL.rotation.set(0, 0, 0); r.legR.rotation.set(0, 0, 0);
      if (two && (w === 2 ? spear : axe).visible) leftGrip(w === 2 ? spearMark : axeMark);
      if (Math.random() < a.mv * 0.08) emit(6, g.p.x + (Math.random() - 0.5) * 0.5, g.p.y + 0.05, g.p.z + (Math.random() - 0.5) * 0.5, 1, 0.4, 0, 0.4, 0.1);
    },
  };
}

// ================================================================ Ali (tanker, Tanah)
/** Ali — desain ala Khaleed (MLBB): sorban putih bermahkota emas & permata zamrud, janggut hitam, syal putih-toska,
 *  rompi putih terbuka, pelindung bahu emas besar bertanduk sabit di bahu kiri, pelindung lengan kulit,
 *  celana putih menggembung, pelindung kaki & sepatu runcing emas, jubah panjang putih berlapis toska.
 *  Zulfikar: pedang melengkung panjang dengan ujung bercabang dua, pelindung emas berbentuk C, gagang kayu melengkung. */
function ali(): HeroView {
  const r = makeRig(1.13); // disamakan dengan patokan pria (Gilgamesh 1.18 / Arthur 1.08)
  const SKIN = 0xc68a5c, SKIN2 = 0xa86f45, BEARD = 0x1a120c, EYE = 0x4a2a12, WHITE = 0xf4f0e6, WHITE2 = 0xdcd4c2;
  const TEAL = 0x1fa596, TEAL2 = 0x137267, GOLD = 0xebb366, GOLD2 = 0xb57a35, LEATHER = 0x4d2c17, WOOD = 0x5a3418, STEEL = 0xe9edf2, STEEL2 = 0xb4bcc8;
  // ===== Ali HD: ksatria gurun berotot — rompi putih terbuka, selempang toska, sorban & permata, janggut rapi, leher kokoh
  animeBody(r, { skin: SKIN, top: SKIN, arm: SKIN, hand: SKIN, leg: WHITE, boot: GOLD, w: 1.14 });
  const VOPEN = 0.9;
  new PB()
    // otot dada & perut (terlihat di bukaan rompi)
    .add(sph(0.07, 16, 12), SKIN2, [0.05, 0.33, 0.07], Z, [1, 0.7, 0.55]).add(sph(0.07, 16, 12), SKIN2, [-0.05, 0.33, 0.07], Z, [1, 0.7, 0.55])
    .add(box(0.004, 0.18, 0.004), SKIN2, [0, 0.17, 0.105])
    // rompi putih terbuka + tepi toska & emas
    .add(lathe([[0.135, 0.0], [0.142, 0.12], [0.16, 0.25], [0.172, 0.35], [0.17, 0.42], [0.14, 0.46], [0.09, 0.49]], 26, VOPEN / 2, TAU - VOPEN), WHITE, Z, Z, [1, 1, 0.72])
    .add(lathe([[0.137, 0.0], [0.144, 0.12], [0.162, 0.25], [0.174, 0.35], [0.172, 0.42], [0.142, 0.46], [0.092, 0.49]], 26, VOPEN / 2 - 0.08, 0.1), TEAL, Z, Z, [1, 1, 0.72])
    .add(lathe([[0.137, 0.0], [0.144, 0.12], [0.162, 0.25], [0.174, 0.35], [0.172, 0.42], [0.142, 0.46], [0.092, 0.49]], 26, TAU - VOPEN / 2 - 0.02, 0.1), TEAL, Z, Z, [1, 1, 0.72])
    // syal toska melilit leher + menjuntai
    .add(hring(0.085, 0.03, TAU, 28), TEAL, [0, 0.47, 0], [PI / 2 + 0.15, 0, 0], [1.1, 1, 1])
    .add(taper([[0.06, 0.44, 0.08], [0.09, 0.3, 0.12], [0.1, 0.12, 0.13]], 0.035, 0.022, 12, 8), TEAL2)
    // selempang toska + sabuk kulit bertatah emas
    .add(lathe([[0.152, -0.02], [0.158, 0.05], [0.152, 0.11]], 26), TEAL, Z, Z, [1, 1, 0.78])
    .add(lathe([[0.16, 0.1], [0.162, 0.125], [0.16, 0.145]], 26), LEATHER, Z, Z, [1, 1, 0.78])
    .add(plate([[0, 0.04], [0.04, 0], [0, -0.04], [-0.04, 0]], 0.014, 0.004), GOLD, [0, 0.06, 0.122]).add(sph(0.014, 10, 8), TEAL, [0, 0.06, 0.132], Z, [1, 1, 0.5], "glow")
    .add(capsule(0.03, 0.06, 10), LEATHER, [0.12, -0.03, 0.08], [0, 0, 0.2])
    // kain toska menjuntai di depan & rok rompi belakang
    .add(cloth(0.12, 0.15, 0.5, 0.02), TEAL, [0.0, -0.03, 0.12], [-0.06, 0, 0]).add(cloth(0.03, 0.03, 0.5, 0.02), GOLD, [0.0, -0.03, 0.128], [-0.06, 0, 0], [1, 1, 1])
    // pauldron emas besar di bahu kiri dengan tanduk sabit; bahu kanan kain
    .add(sph(0.14, 22, 16), GOLD, [0.25, 0.45, 0], Z, [1.2, 0.68, 1.15]).add(sph(0.11, 20, 14), GOLD2, [0.29, 0.38, 0], Z, [1.15, 0.55, 1.1])
    .add(sph(0.095, 20, 14), GOLD, [0.31, 0.33, 0], Z, [1.1, 0.45, 1.05]).add(tor(0.12, 0.008, PI, 18), 0xfff0c0, [0.27, 0.42, 0], [0, PI / 2, PI])
    .add(oct(0.03), 0xff7a2a, [0.28, 0.48, 0.13], Z, 1, "glow").add(hring(0.032, 0.007), GOLD2, [0.28, 0.48, 0.125])
    .add(taper([[0.3, 0.5, 0.02], [0.36, 0.64, 0.0], [0.47, 0.74, -0.08]], 0.045, 0.004, 12, 8), GOLD)
    .add(taper([[0.33, 0.48, -0.07], [0.42, 0.56, -0.15], [0.52, 0.58, -0.27]], 0.035, 0.004, 12, 8), GOLD2)
    .add(taper([[0.33, 0.47, 0.09], [0.43, 0.53, 0.16], [0.5, 0.52, 0.27]], 0.03, 0.004, 12, 8), GOLD)
    .add(oct(0.035), TEAL, [0.3, 0.46, 0.15], Z, 1, "glow")
    .add(sph(0.1, 18, 12), WHITE, [-0.22, 0.44, 0], Z, [1.1, 0.75, 1.05])
    .build(r.torso);
  // lengan: lengan baju putih pendek, pelindung lengan kulit + cincin emas
  for (const [arm, sd] of [[r.armL, 1], [r.armR, -1]] as const) {
    const pb = new PB()
      .add(new THREE.CylinderGeometry(0.064, 0.06, 0.16, 16), WHITE, [0, -0.07, 0])
      .add(new THREE.CylinderGeometry(0.05, 0.044, 0.2, 16), LEATHER, [0, -0.45, 0]).add(hring(0.05, 0.009), GOLD, [0, -0.36, 0], [PI / 2, 0, 0]).add(hring(0.045, 0.008), GOLD, [0, -0.54, 0], [PI / 2, 0, 0]);
    if (sd > 0) pb.add(new THREE.CylinderGeometry(0.056, 0.05, 0.22, 16), GOLD, [0, -0.45, 0]).add(plate([[-0.03, -0.08], [0.03, -0.08], [0.035, 0.08], [-0.035, 0.08]], 0.01, 0.004), GOLD2, [0, -0.45, 0.054]).add(oct(0.02), 0xff7a2a, [0, -0.45, 0.068], Z, 1, "glow")
      .aim(cone(0.016, 0.08, 6), GOLD, [0.05, -0.38, 0], [1, 0.6, 0]).aim(cone(0.016, 0.08, 6), GOLD, [0.05, -0.5, 0], [1, 0.3, 0]);
    pb.build(arm);
  }
  // celana putih menggembung (sirwal), pelindung tulang kering emas, sepatu runcing melengkung
  for (const leg of [r.legL, r.legR]) new PB()
    .add(sph(0.1, 18, 14), WHITE, [0, -0.38, 0], Z, [1, 2.0, 1])
    .add(hring(0.06, 0.012), TEAL, [0, -0.58, 0], [PI / 2, 0, 0])
    .add(new THREE.CylinderGeometry(0.066, 0.056, 0.28, 16), GOLD, [0, -0.73, 0])
    .add(plate([[0, 0.12], [0.045, 0.04], [0.035, -0.12], [-0.035, -0.12], [-0.045, 0.04]], 0.02, 0.006), GOLD2, [0, -0.72, 0.055])
    .add(taper([[0, -0.89, -0.02], [0, -0.9, 0.1], [0, -0.86, 0.2]], 0.05, 0.008, 12, 10), GOLD)
    .build(leg);
  // ===== mantel panjang putih terbuka sampai mata kaki (sesuai gambar) — bagian bawah ikut pinggul & berayun
  const coatTail = grp(r.hips, 0, 0.02, 0);
  const cprof: [number, number][] = [[0.16, 0.0], [0.19, -0.2], [0.25, -0.5], [0.31, -0.8], [0.34, -0.95]];
  const CO = 1.1;
  const ct = new PB()
    .add(lathe(cprof, 30, CO / 2, TAU - CO), WHITE, Z, Z, [1, 1, 0.85])
    .add(lathe(cprof.map(([x, y]) => [x * 0.97, y] as [number, number]), 30, CO / 2, TAU - CO), TEAL2, Z, Z, [1, 1, 0.85])
    .add(lathe([[0.342, -0.93], [0.346, -0.97]], 30, CO / 2, TAU - CO), GOLD, Z, Z, [1, 1, 0.85])
    .add(lathe([[0.335, -0.86], [0.34, -0.91]], 30, CO / 2, TAU - CO), TEAL, Z, Z, [1, 1, 0.85]);
  for (const ph of [CO / 2, TAU - CO / 2 - 0.09]) ct.add(lathe(cprof.map(([x, y]) => [x * 1.01, y] as [number, number]), 2, ph, 0.09), TEAL, Z, Z, [1, 1, 0.85]);
  for (const ph of [CO / 2 + 0.09, TAU - CO / 2 - 0.12]) ct.add(lathe(cprof.map(([x, y]) => [x * 1.012, y] as [number, number]), 2, ph, 0.03), GOLD, Z, Z, [1, 1, 0.85]);
  for (let i = 0; i < 4; i++) { const ph = CO / 2 + 0.2 + i * 0.05, y = -0.25 - i * 0.18, rr = 0.19 + i * 0.045; for (const sg of [1, -1]) ct.add(plate([[0, 0.025], [0.02, 0], [0, -0.025], [-0.02, 0]], 0.008, 0.002), GOLD, [Math.sin(sg * ph) * rr, y, Math.cos(sg * ph) * rr * 0.85], [0, sg * ph, 0]); }
  ct.build(coatTail);
  // jubah/selendang toska panjang di punggung bertepi emas + pola wajik emas (lapisan dalam putih)
  const cape = grp(r.torso, 0, 0.46, -0.15);
  const cp = new PB()
    .add(cloth(0.4, 0.62, 1.32, -0.06, -0.05), WHITE, [0, 0, 0.004])
    .add(cloth(0.44, 0.7, 1.38, -0.06, -0.05), GOLD, [0, 0.01, -0.004])
    .add(cloth(0.42, 0.66, 1.35, -0.06, -0.05), TEAL, [0, 0.0, -0.012])
    .add(cloth(0.62, 0.66, 0.12, -0.06, 0), TEAL2, [0, -1.2, -0.03]);
  for (let i = 0; i < 4; i++) cp.add(plate([[0, 0.06], [0.04, 0], [0, -0.06], [-0.04, 0]], 0.008, 0.002), GOLD, [0, -0.3 - i * 0.24, -0.075 - i * 0.012], [0, PI, 0]).add(oct(0.014), 0xff7a2a, [0, -0.3 - i * 0.24, -0.085 - i * 0.012], Z, 1, "glow");
  cp.build(cape);
  // kepala: janggut rapi menyusuri rahang + kumis, sorban putih bertingkat, pita toska, permata & jambul emas
  const hd = animeSkull(new PB(), SKIN, false, 1.06)
    .add(taper([[0.12, -0.02, 0.04], [0.09, -0.11, 0.09], [0.0, -0.15, 0.115], [-0.09, -0.11, 0.09], [-0.12, -0.02, 0.04]], 0.018, 0.018, 20, 8), BEARD)
    .add(sph(0.035, 14, 10), BEARD, [0, -0.15, 0.11], Z, [1.2, 0.9, 0.8])
    .add(taper([[0.035, -0.062, 0.143], [0.0, -0.058, 0.152], [-0.035, -0.062, 0.143]], 0.008, 0.008, 8, 6), BEARD)
    .add(sph(0.176, 26, 16), WHITE, [0, 0.07, -0.012], Z, [1.05, 0.72, 1.06])
    .add(hring(0.168, 0.032, TAU, 36), WHITE2, [0, 0.06, -0.005], [PI / 2 + 0.12, 0, 0])
    .add(hring(0.155, 0.03, TAU, 36), WHITE, [0, 0.12, -0.012], [PI / 2 - 0.14, 0, 0])
    .add(hring(0.165, 0.016, TAU, 36), TEAL, [0, 0.085, -0.004], [PI / 2, 0, 0])
    .add(sph(0.115, 22, 14), WHITE, [0, 0.19, -0.02], Z, [1, 0.62, 1])
    .add(plate([[0, 0.05], [0.035, 0], [0, -0.04], [-0.035, 0]], 0.014, 0.004), GOLD, [0, 0.1, 0.178]).add(oct(0.026), TEAL, [0, 0.1, 0.19], Z, 1, "glow")
    .add(cloth(0.09, 0.07, 0.3, 0.0), WHITE2, [0.05, -0.02, -0.17], [0.25, 0, 0.1]);
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.3; hd.add(taper([[Math.sin(a) * 0.02, 0.13, 0.17], [Math.sin(a) * 0.06, 0.24, 0.18], [Math.sin(a) * 0.1, i === 2 ? 0.36 : 0.3, 0.16]], 0.022, 0.003, 10, 8), i % 2 ? GOLD2 : GOLD); }
  // bulu jambul jingga-merah melengkung ke belakang (seperti artwork padang pasir)
  for (let i = 0; i < 4; i++) { const sx = (i - 1.5) * 0.025; hd.add(taper([[sx, 0.2, 0.12], [sx * 1.5, 0.34, 0.06], [sx * 2, 0.42 - i * 0.02, -0.06], [sx * 2.5, 0.4 - i * 0.03, -0.16]], 0.024, 0.003, 14, 8), i % 2 ? 0xff7a2a : 0xe0452a, Z, Z, 1, i === 1 ? "glow" : "lit"); }
  hd.build(r.head);
  buildFace(animeFace(new PB(), { eye: EYE, eye2: 0x9a6a3a, lash: BEARD, brow: BEARD, sharp: 0.6, shade: SKIN2, lip: 0x6e3c28 }), r.head);
  // Zulfikar: bilah melengkung panjang, ujung bercabang dua
  const zul = grp(r.armR, 0, -0.6, 0); zul.rotation.x = PI / 2;
  const L = 1.35, cx = (u: number) => 0.26 * u * u, wd = (u: number) => 0.05 + 0.028 * Math.sin(PI * Math.min(u, 0.85));
  const blade: [number, number][] = [];
  for (let i = 0; i <= 8; i++) { const u = 0.07 + (i / 8) * 0.78; blade.push([cx(u) - wd(u), u * L]); }
  blade.push([cx(1) - 0.035, L], [cx(0.88) + 0.005, 0.86 * L], [cx(0.97) + 0.075, 0.99 * L]);
  for (let i = 8; i >= 0; i--) { const u = 0.07 + (i / 8) * 0.78; blade.push([cx(u) + wd(u), u * L]); }
  const fuller: [number, number][] = [];
  for (let i = 0; i <= 6; i++) { const u = 0.1 + (i / 6) * 0.65; fuller.push([cx(u) - 0.012, u * L]); }
  for (let i = 6; i >= 0; i--) { const u = 0.1 + (i / 6) * 0.65; fuller.push([cx(u) + 0.012, u * L]); }
  const zulMark = grp(zul, 0, -0.15, 0);
  new PB()
    .add(slab(blade, 0.022), STEEL).add(slab(fuller, 0.028), STEEL2)
    .add(box(0.1, 0.05, 0.06), GOLD, [0, 0.07, 0])
    .add(tor(0.06, 0.015, PI * 1.1, 10), GOLD, [0.07, 0.03, 0], [0, 0, -PI * 0.55]).add(tor(0.06, 0.015, PI * 1.1, 10), GOLD, [-0.07, 0.03, 0], [0, 0, PI * 0.45])
    .add(cyl(0.025, 0.028, 0.24, 8), WOOD, [0, -0.06, 0]).add(sph(0.012, 4, 4), GOLD, [0, -0.02, 0.026]).add(sph(0.012, 4, 4), GOLD, [0, -0.11, 0.026])
    .add(tor(0.04, 0.016, PI * 1.2, 10), WOOD, [0.03, -0.19, 0], [0, 0, PI * 0.9])
    .add(tor(0.035, 0.02, TAU, 10), SKIN, [0, 0, 0], [PI / 2, 0, 0])
    .build(zul);
  const sand = glowSprite(0xf0c070, 1.8, 0); sand.position.y = 1; r.root.add(sand);
  const _mk = new THREE.Vector3();
  return {
    root: r.root,
    update(g, a, emit) {
      walkPose(r, a, 0.55, 0.4);
      const tz = g.taunt;
      const sw = Math.sin(a.walk) * a.mv, br = Math.sin(a.t * 1.6) * (1 - a.mv);
      // pose dasar seperti artwork: Zulfikar di tangan kanan, ujung melengkung ke depan-bawah
      r.armR.rotation.set(-0.3 + sw * 0.2 + br * 0.03, 0, -0.22);
      zul.rotation.set(PI / 2 + 0.75, 0, 0);
      r.torso.rotation.y = 0.12;
      let twoHand = false;
      if (tz) {
        // ULTI: berlutut & menancapkan Zulfikar ke tanah (dua tangan di gagang)
        const age = tz.age ?? 1;
        const up = sm(0, 0.3, age), down = sm(0.32, 0.55, age);
        const armX = mix(mix(-0.3, -2.8, up), -0.95, down);
        r.armR.rotation.set(armX, 0, 0);
        zul.rotation.set(down > 0.5 ? PI - armX : PI, 0, 0);
        r.legL.rotation.x = -1.15 * down; r.legR.rotation.x = 0.95 * down;
        r.body.position.y -= 0.36 * down;
        r.torso.rotation.set(mix(-0.2 * up, 0.35, down), 0, 0);
        r.head.rotation.x = -0.25 * down;
        twoHand = down > 0.3;
        if (down > 0.9 && Math.random() < 0.5) emit(7, tz.x + Math.sin(tz.yaw) * 0.9 + (Math.random() - 0.5) * 0.6, 0.1, tz.z + Math.cos(tz.yaw) * 0.9 + (Math.random() - 0.5) * 0.6, 1, 2.2, -1.5, 0.6, 0.16);
      } else if (a.k >= 0) {
        // serangan berat: ancang-ancang -> tebasan
        const k = a.k, wu = sm(0, 0.3, k), st = sm(0.24, 0.62, k), s = a.step % 4;
        r.legL.rotation.x = -0.45 * st; r.legR.rotation.x = 0.35 * st; r.body.position.y -= 0.06 * st;
        zul.rotation.set(PI * 0.78, 0, 0);
        if (s === 0) { r.armR.rotation.set(-1.4, 0, mix(mix(-0.2, -1.3, wu), 1.15, st)); r.torso.rotation.set(0.1, mix(-0.6 * wu, 0.75, st), 0); }
        else if (s === 1) { r.armR.rotation.set(-1.4, 0, mix(mix(0.2, 1.2, wu), -1.2, st)); r.torso.rotation.set(0.1, mix(0.7 * wu, -0.75, st), 0); }
        else if (s === 2) { r.armR.rotation.set(mix(mix(-0.3, 0.4, wu), -2.6, st), 0, -0.2); r.torso.rotation.set(mix(0.25 * wu, -0.25, st), 0.2, 0); zul.rotation.set(PI / 2 + 0.4, 0, 0); }
        else { r.armR.rotation.set(mix(mix(-0.3, -3.0, wu), -0.5, st), 0, -0.05); r.torso.rotation.set(mix(-0.3 * wu, 0.55, st), 0, 0); zul.rotation.set(PI, 0, 0); twoHand = true; }
        if (s < 3) r.armL.rotation.set(-0.5, 0, 0.6);
      } else if (a.cast > 0 || (g.heroes[7]?.eT ?? 0) > 0) {
        // E: kuda-kuda badak — lengan menyilang di dada, badan merendah, perisai batu bangkit
        r.armL.rotation.set(-1.5, 0, -0.75); r.armR.rotation.set(-1.25, 0, 0.55); zul.rotation.set(PI / 2 + 1.1, 0, 0);
        r.legL.rotation.x = -0.4; r.legR.rotation.x = 0.4; r.torso.rotation.set(0.18, 0, 0); r.body.position.y -= 0.12;
      }
      if (twoHand) {
        r.root.updateMatrixWorld(true);
        zulMark.getWorldPosition(_mk); r.torso.worldToLocal(_mk);
        reach(r.armL, _mk.x, _mk.y, _mk.z);
      }
      cape.rotation.set(0.1 + a.mv * 0.45 + Math.sin(a.t * 2.2) * 0.05, 0, Math.sin(a.t * 1.5) * 0.03);
      coatTail.rotation.set(a.mv * 0.18 + Math.sin(a.t * 2.4) * 0.025, 0, Math.sin(a.t * 1.3) * 0.02);
      // idle tidak kaku: napas, geser berat badan, tangan kiri rileks menekuk, kepala melirik
      if (!tz && a.k < 0 && !(a.cast > 0 || (g.heroes[7]?.eT ?? 0) > 0)) {
        const still = 1 - Math.min(1, a.mv * 2.5), sway = Math.sin(a.t * 0.9);
        r.armL.rotation.z += 0.3 * still; r.armL.rotation.x += (-0.12 + br * 0.05) * still;
        r.hips.rotation.z = sway * 0.035 * still;
        r.torso.rotation.z = -sway * 0.03 * still;
        r.head.rotation.set(Math.sin(a.t * 0.7) * 0.04 * still, Math.sin(a.t * 0.45) * 0.22 * still, 0);
        const b = 1 + Math.sin(a.t * 1.6) * 0.012 * still;
        r.torso.scale.set(b, 1 + (b - 1) * 0.6, b);
      } else { r.torso.scale.set(1, 1, 1); r.hips.rotation.z = 0; }
      const sOn = g.shield > 0 || !!tz;
      sand.material.opacity = sOn ? 0.18 + Math.sin(a.t * 4) * 0.05 : 0;
      if (sOn && Math.random() < 0.25) {
        const x0 = r.root.position.x, z0 = r.root.position.z;
        emit(7, x0 + (Math.random() - 0.5) * 1.2, 0.15 + Math.random() * 1.4, z0 + (Math.random() - 0.5) * 1.2, 1, 0.8, 0.3, 0.6, 0.14);
      }
      if (Math.random() < a.mv * 0.2) emit(7, g.p.x + (Math.random() - 0.5) * 0.6, 0.05, g.p.z + (Math.random() - 0.5) * 0.6, 1, 0.6, 0.2, 0.5, 0.14);
    },
  };
}


// ================================================================ Rukkhadevata (Dendro) — ROMBAK TOTAL v15 (dibuat ulang dari nol)
// Mengikuti lembar referensi depan–samping–belakang: badan dewi dewasa yang JENJANG (kaki & leher lebih panjang, kepala
// lebih kecil), badan dibuat dari SATU permukaan halus (pinggang ramping → dada berisi → bahu LANDAI menyatu ke lengan,
// TANPA bola bahu), gaun strapless sweetheart putih bertepi emas + garis emas V + sabuk V, tato daun toska di dada,
// gelang lengan emas berumbai, lengan sutra transparan menggembung + manset kerang emas, tangan berjari, sandal emas.
// Kepala baru: tudung rambut halus + poni belah samping yang jatuh mengikuti dahi, helai pembingkai wajah, kepang kanan,
// rambut belakang SANGAT panjang bergelombang sampai lutut dengan gradasi hijau daun, telinga elf runcing ramping,
// hiasan daun + bunga permata biru di sisi kiri, ahoge kecil.
/** Tanpa garis tinta (ornamen tipis emas/kain tipis jadi bersih, tidak bergaris biru tebal). */
function noInk(o: THREE.Object3D) { o.traverse((m) => (m.userData["noOutline"] = true)); return o; }
/** Interpolasi Hermite (Catmull-Rom tak seragam) untuk profil badan → permukaan mulus tanpa lipatan. */
function profileCurve(keys: readonly (readonly number[])[], c: number) {
  return (y: number) => {
    const n = keys.length;
    if (y <= keys[0]![0]!) return keys[0]![c]!;
    if (y >= keys[n - 1]![0]!) return keys[n - 1]![c]!;
    let i = 0; while (y > keys[i + 1]![0]!) i++;
    const P = (k: number) => keys[Math.max(0, Math.min(n - 1, k))]!;
    const y0 = P(i)[0]!, y1 = P(i + 1)[0]!, v0 = P(i)[c]!, v1 = P(i + 1)[c]!, h = y1 - y0;
    const m0 = (P(i + 1)[c]! - P(i - 1)[c]!) / ((P(i + 1)[0]! - P(i - 1)[0]!) || h);
    const m1 = (P(i + 2)[c]! - P(i)[c]!) / ((P(i + 2)[0]! - P(i)[0]!) || h);
    const t = (y - y0) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * v0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * v1 + (t3 - t2) * h * m1;
  };
}
function rukkhadevata(): HeroView {
  const r = makeRig(1.06);
  const SK = 0xffe9dc, SK2 = 0xf2d6c8, HAIR = 0xf7f9f5, HAIR2 = 0xe3ebe6, MINT = 0x93e6cf, TIPG = 0xa9dca0, TIPG2 = 0x7cc487;
  const DR = 0xfdfdf9, HEMG = 0xc6e6a6, GOLD = 0xdcb46a, GOLD2 = 0xb58a4a, BRONZE = 0xc99a58;
  const EM = 0x1fbf6a, TEAL = 0x7fe8ff, LEAF = 0xa8d987, LEAF2 = 0x86c873, GEMB = 0x6cc4ff;
  // ---- proporsi baru: pinggul lebih tinggi (kaki jenjang), leher lebih panjang, kepala lebih kecil
  r.hips.position.y = 1.0;
  r.head.position.y = 0.66; r.head.scale.set(0.775, 0.8, 0.8); // REVISI v16: wajah sedikit lebih ramping (oval)
  r.armL.position.set(0.142, 0.418, -0.004); r.armR.position.set(-0.142, 0.418, -0.004);
  r.legL.position.set(0.058, 0, 0); r.legR.position.set(-0.058, 0, 0);
  const sm3 = (v: number) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };
  const one = (): [number, number][] => [[0, 1]];

  // ===== BADAN: satu permukaan parametrik (superelips per ketinggian) + dada dibentuk langsung di permukaan
  // y, setengah-lebar X, kedalaman depan Zf, kedalaman belakang Zb — bahu melandai halus ke leher (otot trapezius)
  // REVISI v16 lekuk: pinggang lebih ramping (0.095 → 0.083) & lebih tipis dari samping, pinggul tetap → siluet jam pasir
  const TK = [[-0.07, 0.114, 0.08, 0.088], [0.04, 0.088, 0.062, 0.07], [0.135, 0.083, 0.06, 0.06], [0.24, 0.108, 0.074, 0.07],
    [0.33, 0.124, 0.08, 0.072], [0.4, 0.137, 0.072, 0.068], [0.438, 0.146, 0.06, 0.062], [0.468, 0.126, 0.05, 0.054],
    [0.495, 0.078, 0.043, 0.044], [0.515, 0.043, 0.035, 0.035], [0.535, 0.033, 0.03, 0.03]] as const;
  const tX = profileCurve(TK, 1), tZf = profileCurve(TK, 2), tZb = profileCurve(TK, 3), EXP = 2 / 2.35;
  // REVISI v16 dada BULAT penuh (bukan tonjolan gaussian yang lancip): kubah elips — bagian bawah penuh & membulat
  // (lipatan bawah jelas), bagian atas melandai halus ke tulang selangka, sedikit mengarah ke luar.
  const bust = (x: number, y: number) => {
    // REVISI v19: dada lebih TERANGKAT (pusat 0.312 → 0.33), lebih penuh & SIMETRIS sempurna (|x|),
    // dua kubah hampir bertemu di tengah → lekuk belahan dada yang jelas di antara keduanya
    const ax = Math.abs(x), cy0 = 0.33, dx = (ax - 0.058) / 0.056, dy = (y - cy0) / (y < cy0 ? 0.05 : 0.072);
    const d2 = dx * dx + dy * dy;
    if (d2 >= 1) return 0;
    const k = 1 - d2, shape = y < cy0 ? k ** 0.5 : k ** 1.15;
    return 0.07 * shape * (1 - 0.12 * Math.max(0, -dx));
  };
  const tSurf = (th: number, y: number, off = 0): V3 => {
    const s = Math.sin(th), c = Math.cos(th), sx = Math.sign(s) * Math.abs(s) ** EXP, cz = Math.sign(c) * Math.abs(c) ** EXP;
    const x = (tX(y) + off) * sx;
    const z = ((c >= 0 ? tZf(y) : tZb(y)) + off) * cz + bust(x, y) * Math.max(0, c) ** 0.6;
    return [x, y, z];
  };
  // garis leher sweetheart: naik menutup dada, menukik lembut di tengah, lebih rendah di punggung
  const neckY = (th: number) => {
    const s = Math.sin(th), c = Math.cos(th), x = tX(0.37) * Math.sign(s) * Math.abs(s) ** EXP, ax = Math.abs(x);
    // REVISI v19: bustier SWEETHEART — tepi gaun melengkung di atas tiap dada lalu menukik DALAM di tengah (belahan dada terlihat)
    const fr = 0.36 + 0.017 * Math.exp(-(((ax - 0.058) / 0.034) ** 2)) - 0.042 * Math.exp(-((x / 0.019) ** 2));
    return 0.335 + (fr - 0.335) * sm3((c + 0.25) / 0.75);
  };
  {
    const NT = 112, NY = 84, Y0 = -0.07, Y1 = 0.535, pos: number[] = [], col: number[] = [], idx: number[] = [];
    const cs = new THREE.Color(SK), cd = new THREE.Color(DR), cc = new THREE.Color();
    for (let j = 0; j <= NY; j++) for (let i = 0; i < NT; i++) {
      const y = Y0 + ((Y1 - Y0) * j) / NY, th = (i / NT) * TAU, p = tSurf(th, y);
      pos.push(p[0], p[1], p[2]);
      cc.copy(y > neckY(th) ? cs : cd); col.push(cc.r, cc.g, cc.b);
    }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NT; i++) {
      const a = j * NT + i, b = j * NT + ((i + 1) % NT), c = a + NT, d = b + NT;
      idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    buildSkinned(r.torso, [new THREE.Bone()], [{ geos: { lit: g }, weigh: one }]);
  }
  // leher jenjang
  new PB().add(lathe([[0.037, 0.49], [0.031, 0.56], [0.027, 0.62], [0.026, 0.68]], 32), SK).build(r.torso);
  // titik di permukaan depan badan untuk koordinat (x, y)
  const fth = (x: number, y: number) => { let lo = -PI / 2, hi = PI / 2; for (let k = 0; k < 28; k++) { const m = (lo + hi) / 2; if (tSurf(m, y)[0] < x) lo = m; else hi = m; } return (lo + hi) / 2; };
  const onT = (x: number, y: number, off = 0.004) => tSurf(fth(x, y), y, off);
  const dec = new PB();
  // tepi emas garis leher (melingkar penuh) + permata di lekuk tengah
  const nl: V3[] = [];
  for (let k = 0; k <= 96; k++) { const th = PI + (k / 96) * TAU; nl.push(tSurf(th, neckY(th), 0.0035)); }
  dec.add(taper(nl, 0.0045, 0.0045, 140, 6), GOLD)
    .add(plate([[0, 0.012], [0.012, -0.004], [0, -0.03], [-0.012, -0.004]], 0.004, 0.0015), GOLD, onT(0, neckY(0) - 0.01, 0.012), [0.1, 0, 0])
    .add(gem(0.006, 0.016), EM, onT(0, neckY(0) - 0.012, 0.016), Z, 1, "glow");
  // garis emas V di korset menuju titik pinggang
  for (const sd of [-1, 1]) {
    dec.add(taper([onT(sd * 0.104, 0.3), onT(sd * 0.078, 0.21), onT(sd * 0.038, 0.13), onT(0, 0.092)], 0.0045, 0.004, 24, 6), GOLD)
      .add(taper([onT(sd * 0.072, 0.275), onT(sd * 0.048, 0.2), onT(sd * 0.018, 0.14)], 0.003, 0.0025, 16, 5), GOLD2);
  }
  // sabuk emas berbentuk V (dua lapis) + liontin berlian di depan
  const belt = (dy: number, off: number) => { const out: V3[] = []; for (let k = 0; k <= 72; k++) { const th = PI + (k / 72) * TAU, f = Math.max(0, Math.cos(th)); out.push(tSurf(th, 0.08 + dy - 0.022 * f ** 3, off)); } return out; };
  dec.add(taper(belt(0, 0.006), 0.0085, 0.0085, 120, 6), GOLD).add(taper(belt(-0.017, 0.005), 0.0045, 0.0045, 120, 5), BRONZE)
    .add(plate([[0, 0.02], [0.018, -0.004], [0, -0.042], [-0.018, -0.004]], 0.005, 0.002), GOLD, onT(0, 0.045, 0.012))
    .add(gem(0.009, 0.026), EM, onT(0, 0.043, 0.018), Z, 1, "glow");
  // REVISI v19 KALUNG (render referensi): choker emas ganda di leher + kerah emas berbentuk V dengan permata toska,
  // dan rantai tipis yang menjuntai simetris ke tulang selangka
  dec.add(hring(0.0335, 0.0052, TAU, 48), GOLD, [0, 0.548, 0], [PI / 2, 0, 0])
    .add(hring(0.0325, 0.0032, TAU, 48), BRONZE, [0, 0.534, 0], [PI / 2, 0, 0])
    .add(plate([[-0.02, 0.004], [0.02, 0.004], [0.011, -0.016], [0, -0.034], [-0.011, -0.016]], 0.004, 0.0015), GOLD, [0, 0.54, 0.031], [-0.18, 0, 0])
    .add(gem(0.0065, 0.016), TEAL, [0, 0.526, 0.037], Z, 1, "glow");
  for (const sd of [-1, 1]) {
    dec.add(taper([[sd * 0.03, 0.536, 0.014], onT(sd * 0.045, 0.495, 0.004), onT(sd * 0.03, 0.47, 0.004), onT(0, 0.455, 0.005)], 0.0022, 0.0022, 20, 5), GOLD)
      .add(plate([[0, 0.006], [0.007, -0.004], [0, -0.016], [-0.007, -0.004]], 0.003, 0.001), GOLD, onT(sd * 0.05, 0.5, 0.007));
  }
  dec.add(gem(0.0055, 0.014), EM, onT(0, 0.45, 0.009), Z, 1, "glow");
  noInk(dec.build(r.torso));
  // tato daun toska bercahaya di dada atas & tulang selangka
  const tat = new PB();
  tat.add(taper([onT(0, 0.49, 0.0025), onT(0, 0.44, 0.0025), onT(0, 0.395, 0.0025)], 0.0024, 0.0016, 12, 4), TEAL, Z, Z, 1, "glow");
  for (const sd of [-1, 1]) {
    tat.add(taper([onT(0, 0.455, 0.0025), onT(sd * 0.035, 0.468, 0.0025), onT(sd * 0.07, 0.46, 0.0025), onT(sd * 0.095, 0.445, 0.0025)], 0.0022, 0.0012, 14, 4), TEAL, Z, Z, 1, "glow")
      .add(taper([onT(0, 0.425, 0.0025), onT(sd * 0.024, 0.413, 0.0025), onT(sd * 0.038, 0.396, 0.0025)], 0.002, 0.0011, 10, 4), TEAL, Z, Z, 1, "glow")
      .add(taper([onT(sd * 0.035, 0.468, 0.0025), onT(sd * 0.045, 0.485, 0.0025)], 0.0016, 0.001, 6, 4), TEAL, Z, Z, 1, "glow");
  }
  noInk(tat.build(r.torso));

  // ===== LENGAN ramping menyatu ke bahu (pangkal lengan meruncing masuk badan, bukan bola)
  const fores: THREE.Group[] = [], shins: THREE.Group[] = [];
  for (const [i, arm] of [r.armL, r.armR].entries()) {
    const sd = i === 0 ? 1 : -1;
    new PB().add(lathe([[0.0005, 0.04], [0.024, 0.033], [0.037, 0.01], [0.038, -0.03], [0.035, -0.12], [0.031, -0.22], [0.028, -0.29], [0.027, -0.31]], 30), SK).build(arm);
    const fore = grp(arm, 0, -0.295, 0); fores.push(fore);
    const hand = new PB().add(sph(0.027, 18, 14), SK)
      .add(lathe([[0.027, 0.0], [0.028, -0.05], [0.025, -0.14], [0.02, -0.235], [0.018, -0.262]], 26), SK)
      .add(sph(0.025, 18, 14), SK, [0, -0.29, 0.002], Z, [0.5, 1.05, 0.8]);
    // jari lentik (4 jari + ibu jari) — telapak menghadap badan
    for (let k = 0; k < 4; k++) hand.add(capsule(0.0056, 0.04 - Math.abs(k - 1.4) * 0.006, 6), SK, [-sd * 0.002, -0.33, 0.017 - k * 0.0105], [0.0, 0, sd * 0.12]);
    hand.add(capsule(0.0062, 0.03, 6), SK, [-sd * 0.008, -0.3, 0.024], [0.6, 0, -sd * 0.35]);
    hand.build(fore);
    // gelang lengan emas berumbai + lengan sutra transparan menggembung (bahu tetap terbuka)
    const ab = new PB();
    for (let k = 0; k < 3; k++) ab.add(hring(0.04 - k * 0.0008, 0.0048, TAU, 40), k % 2 ? BRONZE : GOLD, [0, -0.05 - k * 0.013, 0], [PI / 2, 0, 0]);
    for (let k = 0; k < 9; k++) { const an = (k / 9) * TAU; ab.add(taper([[Math.sin(an) * 0.041, -0.088, Math.cos(an) * 0.041], [Math.sin(an) * 0.046, -0.11, Math.cos(an) * 0.046], [Math.sin(an) * 0.049, -0.128, Math.cos(an) * 0.049]], 0.0028, 0.0012, 6, 4), k % 2 ? GOLD2 : GOLD); }
    ab.add(lathe([[0.042, -0.07], [0.054, -0.12], [0.062, -0.19], [0.06, -0.26], [0.05, -0.31]], 32), 0xfbfefd, Z, Z, 1, "ice");
    noInk(ab.build(arm));
    const fp = new PB()
      .add(lathe([[0.048, 0.02], [0.062, -0.05], [0.068, -0.12], [0.06, -0.19], [0.034, -0.232]], 32), 0xf8fdfb, Z, Z, 1, "ice");
    for (let k = 0; k < 3; k++) fp.add(hring(0.031 + k * 0.002, 0.0055, TAU, 36), k % 2 ? BRONZE : GOLD, [0, -0.225 - k * 0.012, 0], [PI / 2, 0, 0]);
    // manset kerang emas: kipas pelat di sisi luar pergelangan
    for (let k = 0; k < 5; k++) { const an = (k - 2) * 0.36; fp.add(plate([[0, 0], [0.011, 0.026], [0, 0.044], [-0.011, 0.026]], 0.004, 0.0015), k % 2 ? GOLD2 : GOLD, [sd * 0.035, -0.235, 0], [0, sd * PI / 2, an]); }
    // tato daun toska di punggung tangan
    fp.add(taper([[sd * 0.012, -0.27, 0.0], [sd * 0.014, -0.295, 0.0], [sd * 0.012, -0.31, 0.0]], 0.0018, 0.001, 6, 4), TEAL, Z, Z, 1, "glow");
    noInk(fp.build(fore));
  }
  // ===== KAKI jenjang + sandal emas bertali silang berhak rendah
  for (const leg of [r.legL, r.legR]) {
    new PB().add(lathe([[0.072, 0.04], [0.074, -0.04], [0.066, -0.2], [0.051, -0.38], [0.041, -0.47]], 26), SK).add(sph(0.041, 18, 14), SK, [0, -0.47, 0.003]).build(leg);
    const shin = grp(leg, 0, -0.47, 0.003); shins.push(shin);
    const sp = new PB()
      .add(lathe([[0.04, 0.0], [0.042, -0.07], [0.037, -0.18], [0.026, -0.38], [0.022, -0.45]], 24), SK)
      .add(sph(0.024, 14, 10), SK, [0, -0.458, 0])
      .add(sph(0.028, 16, 12), SK, [0, -0.497, 0.05], [0.15, 0, 0], [0.85, 0.5, 2.0])
      .add(box(0.058, 0.01, 0.165), GOLD2, [0, -0.522, 0.04])
      .add(box(0.032, 0.036, 0.032), GOLD, [0, -0.505, -0.022])
      .add(hring(0.025, 0.0035, TAU, 28), GOLD, [0, -0.445, 0], [PI / 2, 0, 0])
      .add(hring(0.027, 0.003, TAU, 28), GOLD, [0, -0.39, 0], [PI / 2, 0, 0])
      .add(box(0.05, 0.006, 0.008), GOLD, [0, -0.5, 0.085], [0.25, 0, 0]);
    for (const sd of [-1, 1]) sp.add(taper([[sd * 0.024, -0.445, 0.006], [0, -0.42, 0.03], [-sd * 0.026, -0.39, 0.006]], 0.0028, 0.0028, 8, 4), GOLD)
      .add(taper([[sd * 0.027, -0.39, 0.006], [0, -0.36, 0.034], [-sd * 0.03, -0.33, 0.008]], 0.0026, 0.0026, 8, 4), GOLD)
      .add(taper([[sd * 0.022, -0.5, 0.03], [sd * 0.026, -0.47, 0.0], [sd * 0.024, -0.445, -0.01]], 0.0025, 0.0025, 8, 4), GOLD);
    noInk(sp.build(shin));
  }

  // ===== ROK A-LINE LENTUR (SkinnedMesh): gradasi putih → hijau pucat, ujung runcing berhias daun hati
  const NP = 8, KS = 12, YT = 0.045;
  const hemY = (th: number) => { const f0 = (th / TAU) * NP + 0.5, f = f0 - Math.floor(f0), tri = 1 - Math.abs(2 * f - 1); return -0.7 - 0.26 * tri ** 1.8 - 0.05 * (1 - Math.cos(th)) / 2; };
  const surf = (th: number, v: number, grow = 0): V3 => {
    const y = YT + (hemY(th) - YT - grow * 0.6) * v;
    // REVISI lekuk: pinggul membulat lembut di atas rok sebelum melebar (siluet feminin, tidak kerucut)
    const hip = 0.05 * Math.sin(Math.min(1, v / 0.22) * PI / 2) * (1 - v * 0.55);
    const rad = (0.097 + hip + 0.16 * v ** 1.15) * (1 + 0.028 * Math.sin(th * 14) * v ** 0.8) * (1 + grow) + grow * 0.01;
    return [Math.sin(th) * rad, y, Math.cos(th) * rad * (0.8 + 0.15 * v)];
  };
  const skirtGeo = (grow: number, colA: number, colB: number, from: number) => {
    const NT = 96, NV = 18, posA: number[] = [], colAr: number[] = [], idx: number[] = [], c = new THREE.Color(), cf = grad(colA, colB, from, 1);
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NT; i++) {
      const p = surf((i / NT) * TAU, j / NV, grow);
      posA.push(p[0], p[1], p[2]);
      cf(j / NV, c); colAr.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NT; i++) {
      const a0 = j * (NT + 1) + i, b0 = a0 + NT + 1;
      idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(posA, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(colAr, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const skBones: THREE.Bone[] = [new THREE.Bone()];
  const skSec: { b0: THREE.Bone; b1: THREE.Bone; th: number; s: Spring[] }[] = [];
  for (let k = 0; k < KS; k++) {
    const th = (k / KS) * TAU;
    const [b0, b1] = boneChain(skBones[0]!, [[Math.sin(th) * 0.097, YT, Math.cos(th) * 0.078], surf(th, 0.5)], skBones);
    skSec.push({ b0: b0!, b1: b1!, th, s: [new Spring(), new Spring(), new Spring(), new Spring()] });
  }
  const skWeigh = (x: number, y: number, z: number): [number, number][] => {
    let th = Math.atan2(x, z); if (th < 0) th += TAU;
    const v = Math.min(1.3, Math.max(0, (YT - y) / 0.94));
    const fk = (th / TAU) * KS, k0 = Math.floor(fk) % KS, k1 = (k0 + 1) % KS, af = fk - Math.floor(fk);
    const wr = Math.max(0, 1 - v / 0.1), rest = 1 - wr, h2 = sm3((v - 0.35) / 0.4);
    return [[0, wr], [1 + k0 * 2, (1 - af) * rest * (1 - h2)], [1 + k1 * 2, af * rest * (1 - h2)], [2 + k0 * 2, (1 - af) * rest * h2], [2 + k1 * 2, af * rest * h2]];
  };
  const skDeco = new PB();
  // daun hati di setiap ujung runcing + daun kecil di antaranya
  const heart: [number, number][] = [[0, -0.1], [0.055, -0.045], [0.07, 0.0], [0.05, 0.032], [0.02, 0.03], [0, 0.012], [-0.02, 0.03], [-0.05, 0.032], [-0.07, 0.0], [-0.055, -0.045]];
  for (let i = 0; i < NP * 2; i++) {
    // daun hati BESAR menggantung tepat di ujung runcing (seperti lembar referensi), daun kecil di lekuk antaranya
    const th = (i / (NP * 2)) * TAU, big = i % 2 === 0, p = surf(th, 1.0), s = big ? 1.15 : 0.7;
    skDeco.add(plate(heart, 0.006, 0.002), big ? LEAF : LEAF2, [p[0] * 1.02, p[1] + (big ? -0.035 : 0.035), p[2] * 1.02], [0.08, th, 0], s * 0.8);
  }
  // motif emas berlian & garis pita hijau di depan, pita toska bercahaya mengalir
  const onSk = (pts: [number, number][], out = 0.006): V3[] => pts.map(([th, v]) => { const p = surf(th, v); const l = Math.hypot(p[0], p[2]) || 1; return [p[0] + (p[0] / l) * out, p[1], p[2] + (p[2] / l) * out]; });
  skDeco.add(taper(onSk([[0, 0.02], [0.2, 0.25], [0, 0.56], [-0.2, 0.25], [0, 0.02]]), 0.0042, 0.0042, 48, 5), GOLD)
    .add(taper(onSk([[0, 0.1], [0.1, 0.25], [0, 0.42], [-0.1, 0.25], [0, 0.1]]), 0.003, 0.003, 36, 4), GOLD2);
  for (const sd of [-1, 1]) {
    skDeco.add(taper(onSk([[sd * 0.45, 0.05], [sd * 0.43, 0.4], [sd * 0.4, 0.8]]), 0.006, 0.004, 24, 5), 0xd5ecbf)
      .add(taper(onSk([[sd * 0.5, 0.05], [sd * 0.49, 0.4], [sd * 0.47, 0.78]]), 0.0025, 0.0025, 24, 4), GOLD)
      // panel emas berpermata biru di belakang (referensi tampak belakang)
      .add(taper(onSk([[PI + sd * 0.95, 0.45], [PI + sd * 1.1, 0.68], [PI + sd * 0.95, 0.95], [PI + sd * 0.8, 0.68], [PI + sd * 0.95, 0.45]], 0.008), 0.006, 0.006, 40, 5), GOLD)
      .add(taper(onSk([[PI + sd * 0.95, 0.52], [PI + sd * 1.04, 0.68], [PI + sd * 0.95, 0.87], [PI + sd * 0.86, 0.68], [PI + sd * 0.95, 0.52]], 0.01), 0.0035, 0.0035, 32, 4), GOLD2)
      .add(gem(0.026, 0.08), GEMB, onSk([[PI + sd * 0.95, 0.68]], 0.016)[0]!, [0, PI + sd * 0.95, 0], 1, "glow")
      .add(taper(onSk([[sd * 0.95, 0.04], [sd * 0.35, 0.35], [-sd * 0.15, 0.62], [-sd * 0.35, 0.95]], 0.01), 0.0045, 0.003, 48, 5), 0x9ff4ff, Z, Z, 1, "glow");
  }
  skDeco.add(taper(onSk([[PI - 0.16, 0.02], [PI, 0.2], [PI + 0.16, 0.02]]), 0.004, 0.004, 24, 5), GOLD)
    .add(gem(0.016, 0.05), GEMB, onSk([[PI, 0.24]], 0.012)[0]!, [0, PI, 0], 1, "glow");
  buildSkinned(r.hips, skBones, [
    { geos: { lit: skirtGeo(0, DR, HEMG, 0.36), ice: skirtGeo(0.035, 0xf4fff8, 0xb9ecc6, 0.3) }, weigh: skWeigh },
    { pb: skDeco, weigh: skWeigh, ink: false },
  ]);

  // ===== SELENDANG SUTRA tipis di belakang lengan (lentur)
  const vlBones: THREE.Bone[] = [new THREE.Bone()];
  const veils: { bones: THREE.Bone[]; sd: number; s: Spring[] }[] = [];
  const veilParts: SkinPart[] = [];
  for (const sd of [-1, 1]) {
    const line: V3[] = [[sd * 0.16, 0.42, -0.08], [sd * 0.22, 0.1, -0.13], [sd * 0.27, -0.25, -0.17], [sd * 0.31, -0.58, -0.2], [sd * 0.35, -0.92, -0.22]];
    const bones = boneChain(vlBones[0]!, line.slice(0, 4), vlBones);
    const base = vlBones.length - 4;
    veils.push({ bones, sd, s: bones.flatMap(() => [new Spring(), new Spring()]) });
    const NU = 6, NV = 16, posA: number[] = [], colA: number[] = [], idx: number[] = [], c = new THREE.Color(), cf = grad(0xf7f9f9, 0xe2e8ea, 0.25, 1);
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const v = j / NV, u = i / NU, w = 0.07 + 0.11 * v;
      const cy = 0.42 + (-0.92 - 0.42) * v - (u - 0.5) ** 2 * 0.12 * v, cx = sd * (0.16 + 0.19 * v ** 0.9), cz = -0.08 - 0.13 * v;
      posA.push(cx + sd * (u - 0.5) * w, cy, cz - Math.sin(u * PI) * 0.025);
      cf(v, c); colA.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a0 = j * (NU + 1) + i, b0 = a0 + NU + 1; idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(posA, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(colA, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const trim = new PB();
    const edge: V3[] = [];
    for (let j = 0; j <= 8; j++) { const v = j / 8, w = 0.07 + 0.11 * v; edge.push([sd * (0.16 + 0.19 * v ** 0.9) + sd * 0.5 * w, 0.42 - 1.34 * v - 0.03 * v, -0.08 - 0.13 * v]); }
    trim.add(taper(edge, 0.005, 0.004, 40, 5), GOLD)
      .add(gem(0.022, 0.07), GOLD, [sd * 0.35, -0.96, -0.22]).add(gem(0.012, 0.035), GEMB, [sd * 0.35, -0.96, -0.21], Z, 1, "glow");
    const idxs = bones.map((_, k) => base + k);
    const wf = chainWeights(line, idxs, 0, 0.05);
    veilParts.push({ geos: { ice: g }, weigh: wf }, { pb: trim, weigh: wf });
  }
  buildSkinned(r.torso, vlBones, veilParts).meshes.forEach((m) => (m.userData["noOutline"] = true));

  // ===== KEPALA baru: tengkorak halus + telinga elf ramping, tudung rambut, poni belah samping, ahoge, hiasan daun kiri
  const hd = addRukkhaSkull(new PB(), SK, true, 0.5, true);
  // tudung rambut: kulit bola miring (tepi depan di garis rambut dahi, tepi belakang di tengkuk)
  hd.add(new THREE.SphereGeometry(0.168, 72, 44, 0, TAU, 0, 1.84), HAIR, [0, 0.01, -0.01], [-0.7, 0, 0], [1.05, 1.02, 1.05])
    .add(new THREE.SphereGeometry(0.162, 48, 30, 0, TAU, 0, 2.0), HAIR2, [0, 0.0, -0.03], [-0.9, 0, 0], [1.04, 1.0, 1.02]);
  const RB = 0.174;
  const zOn = (x: number, y: number, o = 0) => Math.sqrt(Math.max(0.0012, (RB + o) ** 2 - x * x - (y - 0.012) ** 2)) - 0.008;
  const mixN = (a: number, b: number, k: number) => a + (b - a) * k;
  // poni: helai pipih melengkung mengikuti dahi, dibelah sedikit ke kiri, ujung meruncing tidak rata (bukan sisir)
  const PART = 0.03;
  const bangs: [number, number, number, number][] = [
    [-0.132, -0.075, 0.026, HAIR2], [-0.11, -0.01, 0.028, HAIR], [-0.084, 0.026, 0.03, HAIR], [-0.056, 0.042, 0.028, HAIR2], [-0.028, 0.03, 0.027, HAIR],
    [0.004, 0.048, 0.025, HAIR], [0.05, 0.034, 0.028, HAIR], [0.076, 0.046, 0.028, MINT], [0.1, 0.018, 0.028, HAIR2], [0.126, -0.06, 0.026, HAIR]];
  for (const [tx, ty, w, c] of bangs) {
    const rx = PART + (tx - PART) * 0.2, dir = Math.sign(tx - PART) || 1;
    const p1x = mixN(rx, tx, 0.42), p2x = mixN(rx, tx, 0.82) + dir * 0.006;
    const pts: V3[] = [[rx, 0.17, zOn(rx, 0.17) * 0.55], [p1x, 0.14, zOn(p1x, 0.14, 0.004)], [p2x, 0.085, zOn(p2x, 0.085, 0.006)], [tx, ty, zOn(tx, ty, 0.008) + 0.01]];
    hd.add(gradTube(pts, w, w * 0.4, (_u, o) => o.set(c), 18, 8, 0.28, [tx * 5, 0.5, 1], true), c);
  }
  // helai tipis di sela poni (kesan rambut halus berlapis)
  for (const tx of [-0.095, -0.04, 0.025, 0.088]) {
    const rx = PART + (tx - PART) * 0.25, ty = 0.06 - Math.abs(tx) * 0.25;
    hd.add(gradTube([[rx, 0.165, zOn(rx, 0.165) * 0.6], [mixN(rx, tx, 0.5), 0.12, zOn(mixN(rx, tx, 0.5), 0.12, 0.007)], [tx, ty, zOn(tx, ty, 0.01) + 0.008]], 0.013, 0.005, (_u, o) => o.set(HAIR), 14, 6, 0.35, [tx * 5, 0.5, 1], true), HAIR);
  }
  // rambut samping menutup pelipis (di depan telinga), menyambung ke helai pembingkai wajah
  for (const sd of [-1, 1]) {
    hd.add(gradTube([[sd * 0.12, 0.13, 0.07], [sd * 0.148, 0.07, 0.08], [sd * 0.158, 0.0, 0.07], [sd * 0.16, -0.06, 0.06]], 0.034, 0.024, (_u, o) => o.set(HAIR2), 16, 8, 0.4, [sd, 0, 0.4], true), HAIR2);
  }
  // ahoge kecil melengkung
  hd.add(taper([[0.0, 0.19, 0.0], [0.012, 0.235, 0.015], [0.006, 0.262, 0.045], [-0.014, 0.258, 0.064]], 0.009, 0.0015, 16, 6), HAIR);
  // kepang tipis di atas sisi kanan (melingkar dari pelipis ke belakang)
  {
    const cv = new THREE.CatmullRomCurve3([[-0.05, 0.172, 0.1], [-0.11, 0.15, 0.07], [-0.158, 0.09, 0.02], [-0.17, 0.03, -0.05]].map((p) => new THREE.Vector3(p[0]!, p[1]!, p[2]!)));
    for (let k = 0; k <= 16; k++) { const p = cv.getPointAt(k / 16), sg = k % 2 ? 1 : -1; hd.add(sph(0.0115, 12, 10), k % 2 ? HAIR2 : HAIR, [p.x, p.y, p.z], [0.5 * sg, 0, sg * 0.5], [1.5, 0.8, 0.9]); }
  }
  // hiasan kepala (sisi kiri): dua daun panjang, daun emas, bunga permata biru, helai toska bercahaya
  const longLeaf: [number, number][] = [[0, 0], [0.035, 0.06], [0.046, 0.16], [0.028, 0.27], [0, 0.34], [-0.028, 0.27], [-0.046, 0.16], [-0.035, 0.06]];
  hd.add(plate(longLeaf, 0.007, 0.003), LEAF, [0.128, 0.14, 0.02], [-0.45, 0.35, -0.4], 0.62)
    .add(plate(longLeaf, 0.007, 0.003), LEAF2, [0.15, 0.12, -0.01], [-0.75, 0.5, -0.85], 0.52)
    .add(plate(longLeaf, 0.006, 0.002), GOLD, [0.152, 0.11, 0.03], [-0.15, 0.4, -1.35], 0.42)
    .add(sph(0.02, 14, 12), 0xd8f2ff, [0.156, 0.1, 0.06], Z, 1, "glow")
    .add(gem(0.015, 0.028), GEMB, [0.163, 0.1, 0.074], [0.3, 0.4, 0], 1, "glow");
  for (let k = 0; k < 5; k++) { const an = (k / 5) * TAU; hd.add(sph(0.011, 8, 6), 0xf2fbff, [0.156 + Math.cos(an) * 0.02, 0.1 + Math.sin(an) * 0.02, 0.066], Z, [1, 1, 0.5]); }
  hd.add(taper([[0.15, 0.09, -0.02], [0.2, -0.01, -0.08], [0.21, -0.16, -0.12]], 0.008, 0.002, 12, 4), MINT, Z, Z, 1, "glow")
    .add(taper([[0.14, 0.09, -0.04], [0.18, -0.03, -0.12], [0.18, -0.21, -0.17]], 0.006, 0.002, 12, 4), 0xbff7e6, Z, Z, 1, "glow");
  hd.build(r.head);
  // wajah HD (tekstur 1024²: mata zamrud berlapis, bulu mata lentik, senyum lembut)
  // REVISI v66: wajah dengan bentuk seperti model Gilgamesh/Firman (mata almond tajam berlapis) versi wanita, mata zamrud
  const face = sharpFace(r.head, { skin: SK, lash: 0x26332d, brow: 0xb9c7bf, lip: 0xc97a78, female: true, blush: 1, lowZ: -0.006, R: { eye: 0x178a4c, eye2: 0x7dffa8, iris3: 0x0b4f31, pupil: 0x03291a, glow: true } });
  void SK2;
  let blinkT = 2.5, blinkOn = 0;

  // ===== RAMBUT LENTUR (SkinnedMesh): helai belakang SANGAT panjang bergelombang sampai lutut, helai pembingkai wajah, kepang kanan
  const hairBones: THREE.Bone[] = [new THREE.Bone()];
  const hairParts: SkinPart[] = [];
  const strands: { bones: THREE.Bone[]; ph: number; amp: number; front: number; s: Spring[] }[] = [];
  const tipCol = (base: number) => {
    const A = new THREE.Color(base), B = new THREE.Color(TIPG), C = new THREE.Color(TIPG2);
    return (u: number, out: THREE.Color) => u < 0.45 ? out.copy(A) : u < 0.85 ? out.copy(A).lerp(B, sm3((u - 0.45) / 0.4)) : out.copy(B).lerp(C, sm3((u - 0.85) / 0.15));
  };
  const strand = (pts: V3[], r0: number, r1: number, col: (u: number, o: THREE.Color) => THREE.Color, flat: number, radial: V3, front: number, amp: number) => {
    const bones = boneChain(hairBones[0]!, pts.slice(0, pts.length - 1), hairBones);
    const base = hairBones.length - bones.length;
    strands.push({ bones, ph: strands.length * 1.37, amp, front, s: bones.flatMap(() => [new Spring(), new Spring()]) });
    hairParts.push({ geos: { lit: gradTube(pts, r0, r1, col, 40, 8, flat, radial) }, weigh: chainWeights(pts, bones.map((_, k) => base + k), 0, 0.07) });
  };
  // rambut belakang: 2 lapis helai pipih lebar yang MENGEMBANG ke bawah, gelombang S makin besar ke ujung, ujung mengikal
  const YS = [0.05, -0.14, -0.38, -0.64, -0.9, -1.12], GROW = [0, 0.03, 0.06, 0.1, 0.14, 0.18];
  for (const layer of [0, 1]) {
    const N = layer ? 9 : 19;
    for (let i = 0; i < N; i++) {
      const c = N > 1 ? (i - (N - 1) / 2) / ((N - 1) / 2) : 0, an = PI + c * (layer ? 1.05 : 1.32), sa = Math.sin(an), ca = Math.cos(an), side = Math.abs(sa), w = 1 - Math.abs(c);
      const L = 1.24 + 0.2 * w + ((i * 7) % 3) * 0.04 - layer * 0.1, ph = i * 2.1 + layer * 1.3, tx = Math.cos(an), tz = -Math.sin(an);
      const R0 = 0.15 - layer * 0.012;
      const pts: V3[] = YS.map((y, k) => {
        const R = R0 + GROW[k]! * (1 - 0.35 * side), wv = 0.022 * k * Math.sin(ph + k * 1.55), back = 0.11 * side * Math.min(1, k / 2);
        return [sa * R + tx * wv, y, ca * R - back + tz * wv] as V3;
      });
      const lp = pts[pts.length - 1]!, cu = Math.sin(ph) > 0 ? 1 : -1;
      pts.push([lp[0] + tx * 0.05 * cu + sa * 0.02, -L, lp[2] + tz * 0.05 * cu + ca * 0.02 - 0.02]);
      strand(pts, layer ? 0.036 : 0.042, layer ? 0.058 : 0.07, tipCol(layer ? HAIR2 : (i % 2 ? HAIR2 : HAIR)), 0.32, [sa, 0, ca], 0, 1.1);
    }
  }
  // helai pembingkai wajah (depan bahu): kiri dua helai (satu bergaris toska), kanan satu helai
  strand([[0.132, 0.03, 0.085], [0.15, -0.1, 0.1], [0.16, -0.28, 0.13], [0.162, -0.46, 0.16], [0.15, -0.64, 0.15], [0.14, -0.78, 0.13]], 0.026, 0.03, tipCol(HAIR), 0.42, [0.3, 0, 1], 1, 0.6);
  strand([[0.14, 0.04, 0.05], [0.172, -0.1, 0.07], [0.185, -0.3, 0.08], [0.18, -0.5, 0.08]], 0.018, 0.016, (u, o) => o.set(u > 0.08 && u < 0.8 ? MINT : HAIR), 0.5, [0.3, 0, 1], 1, 0.6);
  strand([[-0.132, 0.03, 0.085], [-0.152, -0.1, 0.1], [-0.17, -0.26, 0.12], [-0.175, -0.44, 0.13]], 0.024, 0.026, tipCol(HAIR2), 0.42, [-0.3, 0, 1], 1, 0.6);
  {
    // kepang besar di sisi kanan, jatuh di depan bahu & melewati dada sampai pinggang
    const bp: V3[] = [[-0.118, -0.01, 0.075], [-0.152, -0.16, 0.115], [-0.152, -0.33, 0.175], [-0.14, -0.47, 0.2], [-0.13, -0.63, 0.175], [-0.122, -0.8, 0.14]];
    const bones = boneChain(hairBones[0]!, bp.slice(0, 5), hairBones);
    const base = hairBones.length - 5;
    strands.push({ bones, ph: 9.1, amp: 0.4, front: 1, s: bones.flatMap(() => [new Spring(), new Spring()]) });
    const curve = new THREE.CatmullRomCurve3(bp.map((p) => new THREE.Vector3(...p)));
    const bpb = new PB();
    for (let k = 0; k <= 44; k++) {
      const p = curve.getPointAt(k / 44), sgn = k % 2 ? 1 : -1, sz = 0.021 - k * 0.00018;
      bpb.add(sph(sz, 16, 12), k > 37 ? TIPG : k % 2 ? HAIR2 : HAIR, [p.x + sgn * 0.0075, p.y, p.z], [0, 0, sgn * 0.62], [1.0, 1.75, 0.8]);
    }
    const e = curve.getPointAt(1);
    bpb.add(hring(0.02, 0.005), GOLD, [e.x, e.y + 0.008, e.z], [PI / 2, 0, 0])
      .add(taper([[e.x, e.y, e.z], [e.x - 0.006, e.y - 0.06, e.z - 0.004], [e.x - 0.012, e.y - 0.13, e.z - 0.01]], 0.02, 0.004, 10, 8), TIPG);
    hairParts.push({ pb: bpb, weigh: chainWeights(bp, bones.map((_, k) => base + k), 0, 0.05) });
  }
  buildSkinned(r.head, hairBones, hairParts).meshes.forEach((m) => (m.userData["noOutline"] = true));

  // ===== BOLA BENIH IRMINSUL: katalis kecil yang hanya muncul saat menyerang / merapal
  const seed = grp(r.body, -0.44, 1.18, 0.3);
  new PB().add(sph(0.06, 20, 14), 0xd8ffe8, Z, Z, 1, "glow").add(sph(0.09, 20, 14), 0x8affc8, Z, Z, 1, "ice").build(seed);
  const seedRing = grp(seed);
  const sr = new PB().add(hring(0.13, 0.006, TAU, 48), GOLD).add(hring(0.11, 0.004, TAU, 48), GOLD2, Z, [PI / 2, 0, 0]);
  for (let i = 0; i < 6; i++) { const an = (i / 6) * TAU; sr.add(plate([[0, 0], [0.02, 0.02], [0.022, 0.05], [0, 0.075], [-0.022, 0.05], [-0.02, 0.02]], 0.004, 0.002), i % 2 ? EM : 0x5dffa8, [Math.cos(an) * 0.13, Math.sin(an) * 0.13, 0], [0, 0, an - PI / 2], 1, i % 2 ? "lit" : "glow"); }
  sr.build(seedRing);
  const seedGlow = glowSprite(0x7dffb0, 0.7, 0); seed.add(seedGlow);
  const aura = glowSprite(0x8ee04a, 2.4, 0); aura.position.y = 1.1; r.root.add(aura);
  let seedShow = 0, prevYaw = 0, turn = 0, firstF = true;
  const legS = [new Spring(), new Spring()];
  const smJ: THREE.Object3D[] = [r.armL, r.armR, fores[0]!, fores[1]!, r.legL, r.legR, r.torso, r.hips, r.head];
  const smP = new Float32Array(smJ.length * 3);
  let smInit = false;
  return {
    root: r.root,
    update(g, a, emit) {
      const t = a.t, mv = a.mv, still = 1 - Math.min(1, mv * 2.5), dt = Math.min(1 / 30, Math.max(1 / 240, a.dt || 1 / 60));
      const ph = a.walk, sw = Math.sin(ph) * mv, akasha = g.rukkha.akasha, linkOn = !!g.rukkha.link;
      // ---- lokomosi anggun: langkah kecil, lutut menekuk saat kaki terayun, pinggul bergoyang lembut
      r.legL.rotation.set(sw * 0.4, 0, 0.015); r.legR.rotation.set(-sw * 0.4, 0, -0.015);
      shins[0]!.rotation.x = legS[0]!.step(mv * (0.06 + 0.5 * Math.max(0, Math.sin(ph + 1.3))) + still * 0.03, dt, 120, 16);
      shins[1]!.rotation.x = legS[1]!.step(mv * (0.06 + 0.5 * Math.max(0, Math.sin(ph + 1.3 + PI))) + still * 0.06, dt, 120, 16);
      const shift = Math.sin(t * 0.7) * 0.03 * still;
      r.hips.rotation.set(0, sw * 0.1, Math.cos(ph) * mv * 0.04 + shift);
      r.torso.rotation.set(mv * 0.06 + Math.sin(t * 1.6) * 0.01, -sw * 0.12, -shift * 0.8);
      r.body.position.set(Math.sin(t * 0.7) * 0.012 * still, Math.abs(Math.cos(ph)) * mv * 0.03 + Math.sin(t * 1.6) * 0.004, 0);
      r.body.rotation.set(0, 0, 0);
      r.head.rotation.set(Math.sin(t * 0.7) * 0.03 * still - mv * 0.04, Math.sin(t * 0.45) * 0.14 * still + sw * 0.08, Math.sin(t * 0.55) * 0.05 * still - shift * 0.5);
      // lengan diam: terbuka lembut dengan siku sedikit menekuk & telapak menghadap depan; berjalan: ayunan halus
      // REVISI anggun: tangan kiri terangkat lembut di depan dada (gestur memberkati) saat diam, mengayun pelan
      r.armL.rotation.set(-0.08 - sw * 0.22 + Math.sin(t * 0.9) * 0.025 - still * (0.45 + Math.sin(t * 0.6) * 0.05), 0, 0.3 + Math.sin(t * 1.1) * 0.03 * still - still * 0.12);
      r.armR.rotation.set(-0.08 + sw * 0.22 + Math.sin(t * 0.9 + 1) * 0.025, 0, -0.3 - Math.sin(t * 1.1 + 0.6) * 0.03 * still);
      fores[0]!.rotation.set(-0.3 - Math.max(0, sw) * 0.3 + Math.sin(t * 1.2) * 0.04 - still * (0.75 + Math.sin(t * 0.6 + 0.5) * 0.08), 0, 0.08 - still * 0.3);
      fores[1]!.rotation.set(-0.3 - Math.max(0, -sw) * 0.3 + Math.sin(t * 1.2 + 1) * 0.04, 0, -0.08);
      let sx = -0.44, sy = 1.18 + Math.sin(t * 2.2) * 0.05, sz = 0.3, show = 0;
      if (a.k >= 0) {
        show = 1;
        const k = a.k, s = a.step % 4, wu = sm(0, 0.35, k), rel = sm(0.3, 0.62, k);
        if (s < 3) {
          const side = s === 1 ? 1 : -1;
          r.armR.rotation.set(mix(-0.5, -1.5, rel) - wu * 0.3, 0, mix(-0.4, -0.15 + side * 0.25, rel));
          fores[1]!.rotation.set(mix(-0.9, -0.05, rel), 0, 0);
          r.torso.rotation.y = mix(0.25 * side, -0.3 * side, rel);
          r.hips.rotation.y = mix(0.12 * side, -0.12 * side, rel);
          if (s === 2) { r.armL.rotation.set(mix(-0.4, -1.4, rel), 0, mix(0.5, 0.15, rel)); fores[0]!.rotation.set(mix(-0.9, -0.05, rel), 0, 0); r.torso.rotation.y *= 0.3; }
          sz = mix(0.3, 0.62, rel); sy = 1.25;
        } else {
          const up = sm(0, 0.4, k), dn = sm(0.4, 0.7, k);
          const ax = mix(mix(-0.3, -2.7, up), -0.7, dn);
          r.armR.rotation.set(ax, 0, -0.35); r.armL.rotation.set(ax, 0, 0.35);
          fores[0]!.rotation.set(-0.15, 0, 0); fores[1]!.rotation.set(-0.15, 0, 0);
          r.torso.rotation.x = mix(-0.15 * up, 0.22, dn);
          r.body.position.y += 0.1 * up - 0.1 * dn;
          sy = 1.18 + 0.5 * up - 0.4 * dn; sz = 0.5;
        }
      } else if (a.cast > 0 || (akasha && akasha.t < 1.3 && g.active === 8)) {
        show = 1;
        if (akasha && akasha.t < 1.3) {
          r.armR.rotation.set(-2.95, 0, -0.15); r.armL.rotation.set(-0.6, 0, 0.9);
          fores[1]!.rotation.set(-0.1, 0, 0); fores[0]!.rotation.set(-0.5, 0, 0.2);
          r.head.rotation.x = -0.3; r.body.position.y += 0.2 * sm(0, 0.6, akasha.t);
          sx = -0.25; sy = 2.35; sz = 0.15;
        } else {
          r.armR.rotation.set(-0.45, 0, -1.2); r.armL.rotation.set(-0.45, 0, 1.2);
          fores[0]!.rotation.set(-0.4, 0, 0); fores[1]!.rotation.set(-0.4, 0, 0);
          r.torso.rotation.x = -0.08; r.head.rotation.x = -0.12;
          sz = 0.55; sy = 1.35;
        }
      }
      // ---- PELUKAN KEKASIH: lengan melingkar ke punggung Firman, kepala mendongak, satu kaki terangkat manja
      const hug = a.hug ?? 0;
      if (hug > 0) {
        const h = sm3(hug);
        r.armL.rotation.set(mix(r.armL.rotation.x, -1.35, h), 0, mix(r.armL.rotation.z, -0.25, h));
        r.armR.rotation.set(mix(r.armR.rotation.x, -1.35, h), 0, mix(r.armR.rotation.z, 0.25, h));
        fores[0]!.rotation.set(mix(fores[0]!.rotation.x, -0.25, h), 0, mix(fores[0]!.rotation.z, -1.1, h));
        fores[1]!.rotation.set(mix(fores[1]!.rotation.x, -0.25, h), 0, mix(fores[1]!.rotation.z, 1.1, h));
        r.head.rotation.set(mix(r.head.rotation.x, -0.22, h), r.head.rotation.y * (1 - h), mix(r.head.rotation.z, 0.16, h));
        r.torso.rotation.x = mix(r.torso.rotation.x, 0.1, h);
        r.legR.rotation.x = mix(r.legR.rotation.x, 0.25, h); shins[1]!.rotation.x = mix(shins[1]!.rotation.x, 1.1, h);
        show = 0;
      }
      // ---- REVISI gerak HALUS & LEMBUT: setiap sendi mengejar pose target dengan peredam eksponensial
      // (pergantian pose serangan/rapal/diam tidak lagi patah-patah; anggun seperti menari)
      {
        const rate = a.k >= 0 ? 24 : a.cast > 0 ? 15 : 9, al = 1 - Math.exp(-rate * dt), alL = 1 - Math.exp(-28 * dt);
        for (let j = 0; j < smJ.length; j++) {
          const o = smJ[j]!, k = j * 3, aj = j >= 4 && j <= 5 ? alL : al;
          if (!smInit) { smP[k] = o.rotation.x; smP[k + 1] = o.rotation.y; smP[k + 2] = o.rotation.z; continue; }
          smP[k]! += (o.rotation.x - smP[k]!) * aj; smP[k + 1]! += (o.rotation.y - smP[k + 1]!) * aj; smP[k + 2]! += (o.rotation.z - smP[k + 2]!) * aj;
          o.rotation.set(smP[k]!, smP[k + 1]!, smP[k + 2]!);
        }
        smInit = true;
      }
      // ---- kedip mata alami (kadang kedip ganda), mata terpejam lembut saat berpelukan
      blinkT -= dt;
      if (blinkT <= 0) { blinkOn = 0.12; blinkT = 2.6 + Math.random() * 3.2; if (Math.random() < 0.2) blinkT = 0.28; }
      if (blinkOn > 0) blinkOn -= dt;
      face.setBlink(!(blinkOn > 0 || hug > 0.6));
      seedShow += (show - seedShow) * (1 - Math.exp(-10 * dt));
      seed.visible = seedShow > 0.02;
      seed.scale.setScalar(Math.max(0.001, seedShow));
      seed.position.set(sx, sy, sz);
      seedRing.rotation.set(t * 1.3, t * 2.1, 0);
      seedGlow.material.opacity = (0.55 + Math.sin(t * 3) * 0.15) * seedShow;
      // ---- rambut, rok & selendang: pegas mengikuti gerak, belokan, napas angin
      const yaw = r.root.rotation.y;
      if (firstF) { prevYaw = yaw; firstF = false; }
      let dy = yaw - prevYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); prevYaw = yaw;
      turn += (Math.max(-8, Math.min(8, dy / dt)) - turn) * (1 - Math.exp(-8 * dt));
      const lean = r.torso.rotation.x + r.head.rotation.x + r.hips.rotation.x;
      const air = (akasha ? 0.6 : 0) + (a.k >= 0 && a.step % 4 === 3 ? 0.4 : 0);
      for (const st of strands) {
        const nb = st.bones.length;
        st.bones.forEach((b, j) => {
          const amp = ((j + 1) / nb) * st.amp, front = st.front;
          // REVISI: gelombang angin lembut merambat dari pangkal ke ujung (rambut mengalun anggun, bukan kaku)
          const gust = 0.6 + 0.4 * Math.sin(t * 0.35 + st.ph * 0.5);
          let tx = (j === 0 ? -lean * 0.85 : 0) + Math.sin(t * 1.1 - j * 1.05 + st.ph) * 0.055 * (0.3 + amp) * gust + air * 0.08 * amp;
          let tz = Math.sin(t * 0.85 - j * 0.9 + st.ph * 1.3) * 0.06 * amp * gust + Math.sin(t * 2.1 - j * 1.4 + st.ph) * 0.012 * amp - turn * 0.045 * amp - (j === 0 ? r.head.rotation.z * 0.8 : 0);
          if (front) { tx = Math.max(-0.06, tx + mv * 0.03 * amp); tz += Math.sin(t * 1.4 + j) * 0.015; }
          else tx += 0.015 + mv * (0.07 + 0.045 * j) + still * 0.01 * gust;
          b.rotation.x = st.s[j * 2]!.step(tx, dt, 55 - j * 7, 6.5);
          b.rotation.z = st.s[j * 2 + 1]!.step(tz, dt, 50 - j * 7, 6.5);
        });
      }
      const lL = r.legL.rotation.x, lR = r.legR.rotation.x;
      for (const sec of skSec) {
        const dx = Math.sin(sec.th), dz = Math.cos(sec.th), frontK = dz > 0 ? 0.35 : 1;
        // kaki yang melangkah ke depan mendorong rok di sisinya; lari → rok melambai ke belakang
        const kick = Math.max(0, -(dx > 0 ? lL : lR)) * Math.max(0, dz) * Math.abs(dx) * 1.4 + Math.max(0, -(dx > 0 ? lL : lR)) * Math.max(0, dz) * 0.5;
        const breeze = Math.sin(t * 1.1 + sec.th * 2) * 0.04 + Math.sin(t * 0.6 + sec.th) * 0.025;
        const Dx = dx * (breeze + kick * 0.5) - turn * 0.02 + Math.sin(t * 0.9) * 0.012;
        const Dz = dz * (breeze + kick * 0.5) - mv * 0.22 * frontK + (air * 0.05 * dz);
        sec.b0.rotation.x = sec.s[0]!.step(-Dz, dt, 90, 10);
        sec.b0.rotation.z = sec.s[1]!.step(Dx, dt, 90, 10);
        sec.b1.rotation.x = sec.s[2]!.step(-Dz * 0.7 - mv * 0.04 * frontK, dt, 45, 6);
        sec.b1.rotation.z = sec.s[3]!.step(Dx * 0.7, dt, 45, 6);
      }
      for (const vl of veils) vl.bones.forEach((b, j) => {
        const amp = (j + 1) / vl.bones.length;
        b.rotation.x = vl.s[j * 2]!.step(0.02 + mv * 0.16 * amp + Math.sin(t * 1.0 - j * 0.9 + vl.sd) * 0.06 * amp - (j === 0 ? r.torso.rotation.x : 0), dt, 60 - j * 8, 7);
        b.rotation.z = vl.s[j * 2 + 1]!.step(vl.sd * (0.02 + mv * 0.05) * amp - turn * 0.03 * amp + Math.sin(t * 0.8 - j) * 0.04 * amp, dt, 50 - j * 7, 6);
      });
      const b = 1 + Math.sin(t * 1.6) * 0.01 * still; r.torso.scale.set(b, 1 + (b - 1) * 0.6, b);
      aura.material.opacity = akasha ? 0.22 + Math.sin(t * 3) * 0.06 : linkOn ? 0.1 : 0;
      if (Math.random() < 0.18) emit(9, r.root.position.x + (Math.random() - 0.5) * 0.8, r.root.position.y + 0.4 + Math.random() * 1.2, r.root.position.z + (Math.random() - 0.5) * 0.8, 1, 0.3, 0.4, 0.9, 0.1);
    },
  };
}

// ================================================================ Firman (Air) — HERO BARU
// REVISI HD (referensi Vanitas): rambut hitam berantakan + kuncir kecil di tengkuk, MATA BIRU terang, anting perak,
// kemeja putih berlengan gembung, rompi biru tua bergaris, pita besar BIRU PUCAT berekor panjang, MANTEL-JUBAH hitam
// besar membungkus bahu (kerah tinggi berdiri, lapisan dalam biru), selempang pita putih-biru menjuntai dari pinggang,
// sarung tangan hitam di tangan kiri, celana hitam selutut, SEPATU BOT PUTIH tinggi berkancing, sepatu hitam berhak.
// Katalis: GRIMOIRE MEKANIK (sampul biru-putih bersudut perak, halaman hitam). Mode Pedang Hitam: pedang BESAR
// berlapis arus air biru. Gerakan dibuat luwes: tiap sendi dihaluskan (tidak patah-patah), badan condong & memutar
// saat berlari, mantel/pita berkibar mengikuti gerak, tebasan punya ancang-ancang & langkah maju.
/** REVISI v46: titik sol sepatu Firman (lokal betis) untuk koreksi pijak tanah */
const FM_INV = new THREE.Matrix4(), FM_V = new THREE.Vector3(), FM_SOLE_Y = -0.488, FM_SOLE_Y_SH = -0.506, FM_SOLE_Z = [0.15, 0.04, -0.06] as const;
function firman(): HeroView {
  const r = makeRig(1.1);
  r.head.position.y = 0.655;
  r.head.scale.setScalar(0.9);
  const SKIN = 0xf7dcc6, HAIR = 0x111320, HAIR2 = 0x262b45, EYE = 0x3aa6ff, SHIRT = 0xf6f7fa, VEST = 0x252c5e, STRIPE = 0x3c4a8e;
  const BOW = 0xa8d8ea, BOW2 = 0x86bcd6, COAT = 0x14151b, LINING = 0x2e5a86, PANTS = 0x15161c, BOOT = 0xf4f5f7, BOOT2 = 0xd6dae2;
  const SHOE = 0x111216, GLOVE = 0x0e0f13, SILVER = 0xdfe6f2, BOOKC = 0xe9eef8, BOOKB = 0x2b5fc4, GEM = 0x58b8ff, SASH = 0xe4f0f8, SASH2 = 0xb9d0ea;
  // REVISI v46: ANATOMI NATURAL (tanpa bola sendi di bahu/siku/lutut), tangan bertelapak, tangan kiri bersarung hitam
  const J = animeBody(r, { skin: SKIN, top: SHIRT, arm: SHIRT, hand: SKIN, handL: GLOVE, leg: PANTS, boot: SHOE, w: 0.96, jointed: true, natural: true });
  // REVISI: siku & lutut bersendi → gerak Firman lentur, tidak kaku
  const fores = J.fore, shins = J.shin;
  // ===== rompi biru tua bergaris + kancing perak, kerah kemeja tinggi, pita biru pucat besar berekor panjang
  const tp = new PB()
    .add(lathe([[0.117, 0.0], [0.118, 0.1], [0.131, 0.2], [0.147, 0.3], [0.148, 0.37], [0.128, 0.42]], 48), VEST, Z, Z, [1.012, 1, 0.725]);
  for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.026; tp.add(box(0.003, 0.38, 0.003), STRIPE, [x, 0.21, Math.sqrt(Math.max(0, 0.138 * 0.138 - x * x)) * 0.735 + 0.002]); }
  for (let i = 0; i < 4; i++) tp.add(oct(0.008), SILVER, [0, 0.07 + i * 0.08, 0.1 + i * 0.004]);
  // REVISI v45: kerah kemeja DIRENDAHKAN (dulu menutupi leher sampai dagu) → leher terlihat sedikit seperti ilustrasi
  tp.add(lathe([[0.047, 0.468], [0.05, 0.49], [0.056, 0.512], [0.064, 0.526]], 28, 0.85, TAU - 1.7), SHIRT, Z, Z, [1, 1, 0.92])
    .add(sph(0.026, 14, 12), BOW2, [0, 0.448, 0.088], Z, [1, 0.8, 0.75])
    .add(plate([[0, 0], [0.06, 0.05], [0.12, 0.04], [0.13, -0.03], [0.07, -0.04], [0.02, -0.01]], 0.03, 0.008), BOW, [0.012, 0.448, 0.082], [0, 0.25, -0.05])
    .add(plate([[0, 0], [-0.06, 0.05], [-0.12, 0.04], [-0.13, -0.03], [-0.07, -0.04], [-0.02, -0.01]], 0.03, 0.008), BOW, [-0.012, 0.448, 0.082], [0, -0.25, 0.05])
    .add(plate([[0, 0], [0.04, -0.22], [0.012, -0.21], [-0.006, -0.03]], 0.012, 0.004), BOW, [0.006, 0.434, 0.095], [0.12, 0, 0.08])
    .add(plate([[0, 0], [-0.05, -0.17], [-0.026, -0.17], [0.004, -0.02]], 0.012, 0.004), BOW2, [-0.006, 0.434, 0.093], [0.12, 0, -0.06])
    .add(gem(0.011, 0.028), GEM, [0, 0.448, 0.107], Z, 1, "glow")
    // REVISI v46: cangkang bahu mantel bulat lama DIHAPUS — bahu kini ditutup MANTEL-LONCENG (lihat di bawah)
    // kerah tinggi berdiri: luar hitam, dalam biru — dibuka lebih lebar di depan agar leher & pita tidak tertutup
    // REVISI v46: kerah mantel lebih TINGGI & MEKAR (seperti ilustrasi) — terlihat di samping rahang, terbuka di depan
    .add(lathe([[0.09, 0.48], [0.112, 0.535], [0.152, 0.585], [0.205, 0.632]], 40, 1.25, TAU - 2.5), COAT, Z, Z, [1, 1, 0.9])
    .add(lathe([[0.199, 0.628], [0.147, 0.582], [0.108, 0.535], [0.087, 0.485]], 40, 1.25, TAU - 2.5), LINING, Z, Z, [0.97, 1, 0.87])
    .add(oct(0.012), 0x4a8fb8, [0.13, 0.4, 0.09], Z, 1, "glow").add(oct(0.012), 0x4a8fb8, [-0.13, 0.4, 0.09], Z, 1, "glow");
  // REVISI v42: pakaian dasar disimpan → disembunyikan saat wujud bayangan (kerah putih & pita tidak lagi menembus jubah)
  const BASE: THREE.Object3D[] = [];
  BASE.push(tp.build(r.torso));
  // ===== REVISI v47 — JAS PANJANG NATURAL (dulu mantel-lonceng: satu cangkang bulat raksasa yang mekar sampai
  //  radius 0,5 di lutut → dari belakang tampak seperti TABUNG / tempurung kura-kura). Kini jas panjang berpotongan
  //  pas badan seperti busana bangsawan: (1) badan jas mengikuti lekuk rompi (bahu → dada → pinggang ramping),
  //  terbuka di depan dengan kerah balik (lapel) berlapis biru; (2) LENGAN JAS hitam berbahu natural, manset biru
  //  terlipat + ruffle kemeja putih di pergelangan; (3) ROK JAS 4 panel (depan & belakang tiap sisi) yang hanya
  //  sedikit melebar ke bawah, berlipit kain vertikal, ujung bawah bergelombang, belakang lebih panjang dengan belahan
  //  tengah. Tiap panel menempel di pinggul & ikut AYUNAN KAKI di sisinya → tidak tertembus kaki saat berjalan/menyerang.
  const coatSmo = (e0: number, e1: number, v: number) => { const k = Math.max(0, Math.min(1, (v - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
  /** permukaan kain: baris j = ketinggian (prof), kolom i = sudut θ dari depan (+Z); fold = amplitudo lipit */
  const coatSurf = (NJ: number, NI: number, prof: (v: number) => { y: number; r: number; zs: number }, lo: (y: number) => number, hi: (y: number) => number, fold: (v: number) => number, hemY: (th: number, v: number) => number, piv: V3, inset = 0) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= NJ; j++) {
      const v = j / NJ, P = prof(v);
      for (let i = 0; i <= NI; i++) {
        const u = i / NI, th = lo(P.y) + (hi(P.y) - lo(P.y)) * u;
        const f = fold(v), rr = (P.r - inset) * (1 + f * Math.sin(th * 11 + 0.6) + f * 0.5 * Math.sin(th * 5 - 1.1));
        const y = P.y + hemY(th, v);
        pos.push(Math.sin(th) * rr - piv[0], y - piv[1], Math.cos(th) * rr * P.zs - piv[2]); uv.push(u, v);
      }
    }
    for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) { const a0 = j * (NI + 1) + i, b0 = a0 + NI + 1; idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  // ---- badan jas (torso): profil rompi + 1,6 cm, bahu sedikit lebih lebar & rata (bukan bulat)
  const VPROF = [[0.0, 0.133], [0.1, 0.135], [0.2, 0.148], [0.3, 0.165], [0.37, 0.172], [0.42, 0.162], [0.46, 0.13], [0.49, 0.095]] as const;
  const vR = (y: number) => { for (let i = 1; i < VPROF.length; i++) if (y <= VPROF[i]![0]) { const k = (y - VPROF[i - 1]![0]) / (VPROF[i]![0] - VPROF[i - 1]![0]); return VPROF[i - 1]![1] + (VPROF[i]![1] - VPROF[i - 1]![1]) * Math.max(0, Math.min(1, k)); } return VPROF[VPROF.length - 1]![1]; };
  /** setengah-lebar celah depan badan jas: rapat di pinggang (satu kancing), terbuka lebar di dada (lapel) */
  const gapT = (y: number) => 0.3 + 0.42 * coatSmo(0.08, 0.36, y) - 0.12 * coatSmo(0.4, 0.49, y);
  {
    const O: V3 = [0, 0, 0];
    const body = (inset: number) => coatSurf(20, 30, (v) => { const y = -0.02 + v * 0.51; return { y, r: vR(y), zs: 0.8 }; }, (y) => gapT(y), (y) => TAU - gapT(y), () => 0, () => 0, O, inset);
    const pb = new PB().add(body(0), COAT).add(body(0.006), LINING);
    // LAPEL: kerah balik berlapis biru, terlipat keluar di kedua sisi celah dada (segitiga meruncing ke kancing)
    for (const sd of [-1, 1]) {
      const pts: V3[] = [];
      for (let j = 0; j <= 8; j++) { const y = 0.12 + j * 0.04, th = sd * (gapT(y) + 0.06), rr = vR(y) + 0.005; pts.push([Math.sin(th) * rr, y, Math.cos(th) * rr * 0.8 + 0.004]); }
      pb.add(taper(pts, 0.006, 0.03, 30, 5), LINING);
      pb.add(taper(pts.map(([x, y, z]) => [x + sd * 0.014, y, z + 0.004] as V3), 0.002, 0.0035, 30, 4), SILVER);
    }
    // satu kancing perak berpermata di pinggang (titik jas merapat) + 2 kancing hias di dada
    { const y = 0.1, th = gapT(y), rr = vR(y); pb.add(cyl(0.016, 0.016, 0.008, 14), SILVER, [Math.sin(th) * rr, y, Math.cos(th) * rr * 0.8 + 0.006], [PI / 2, 0, 0]).add(oct(0.007), 0x4a8fb8, [Math.sin(th) * rr, y, Math.cos(th) * rr * 0.8 + 0.013], Z, 1, "glow"); }
    // jahitan prinsesa di punggung (garis tipis) → kesan jas berpotongan, bukan tabung polos
    for (const sd of [-1, 1]) { const pts: V3[] = []; for (let j = 0; j <= 6; j++) { const y = 0.0 + j * 0.075, th = PI + sd * (0.42 - 0.1 * Math.sin((j / 6) * PI)), rr = vR(y) + 0.002; pts.push([Math.sin(th) * rr, y, Math.cos(th) * rr * 0.8]); } pb.add(taper(pts, 0.0028, 0.0028, 20, 4), 0x262833); }
    // sabuk pinggang jas di punggung (half-belt) berkancing 2
    pb.add(box(0.15, 0.03, 0.01), 0x1b1d26, [0, 0.075, -vR(0.075) * 0.8 - 0.004]).add(sph(0.008, 8, 6), SILVER, [0.06, 0.075, -vR(0.075) * 0.8 - 0.01]).add(sph(0.008, 8, 6), SILVER, [-0.06, 0.075, -vR(0.075) * 0.8 - 0.01]);
    BASE.push(pb.build(r.torso));
  }
  // ---- rok jas 4 panel di pinggul (y 0 = pinggang)
  const coatFL = grp(r.hips, 0.1, 0, 0.07), coatFR = grp(r.hips, -0.1, 0, 0.07), coatBL = grp(r.hips, 0.09, 0, -0.08), coatBR = grp(r.hips, -0.09, 0, -0.08);
  const COAT_P = [coatFL, coatFR, coatBL, coatBR];
  {
    // jari-jari rok: dari pinggang (pas badan) melebar halus melewati paha sampai sedikit di atas lutut... di bawah lutut
    const skR = (v: number) => 0.136 + 0.06 * coatSmo(0, 0.3, v) + 0.075 * v;
    const zsAt = (v: number) => 0.8 + 0.08 * v;
    const fold = (v: number) => 0.045 * coatSmo(0.1, 1, v);
    const gapS = (y: number) => 0.3 + 0.5 * coatSmo(-0.02, -0.5, y);
    const L = 0.56;
    const prof = (v: number) => ({ y: 0.02 - v * L, r: skR(v), zs: zsAt(v) });
    /** ujung bawah: bergelombang lembut, belakang 7 cm lebih panjang */
    const hemY = (th: number, v: number) => v * v * (-0.07 * (1 - Math.cos(th)) / 2 + 0.012 * Math.sin(th * 7.3));
    const pieces: [THREE.Group, (y: number) => number, (y: number) => number, number][] = [
      [coatFL, (y) => gapS(y), () => 1.78, 0],
      [coatFR, () => -1.78, (y) => -gapS(y), 0],
      [coatBL, () => 1.62, () => PI + 0.035, 0.004],
      [coatBR, () => -PI - 0.035, () => -1.62, 0.006],
    ];
    for (const [cg, lo, hi, out] of pieces) {
      const pv: V3 = [cg.position.x, cg.position.y, cg.position.z];
      const pb = new PB()
        .add(coatSurf(18, 14, (v) => { const P = prof(v); return { ...P, r: P.r + out }; }, lo, hi, fold, hemY, pv), COAT)
        .add(coatSurf(18, 14, (v) => { const P = prof(v); return { ...P, r: P.r + out }; }, lo, hi, fold, hemY, pv, 0.006), LINING);
      // lis biru di tepi depan panel depan (lapisan dalam terlipat keluar)
      if (cg === coatFL || cg === coatFR) {
        const sd = cg === coatFL ? 1 : -1, edge: V3[] = [];
        for (let j = 0; j <= 12; j++) { const v = j / 12, P = prof(v), th = sd * gapS(P.y), rr = P.r * (1 + fold(v) * (Math.sin(th * 11 + 0.6) + 0.5 * Math.sin(th * 5 - 1.1))); edge.push([Math.sin(th) * rr - pv[0], P.y + hemY(th, v) - pv[1], Math.cos(th) * rr * P.zs - pv[2] + 0.003]); }
        pb.add(taper(edge, 0.007, 0.007, 40, 5), LINING);
      }
      pb.build(cg);
    }
  }
  // ---- LENGAN JAS: bahu natural (kubah lembut menyatu ke badan), lengan hitam sedikit longgar, manset biru terlipat,
  //  ruffle kemeja putih menyembul di pergelangan kanan; kiri sarung tangan hitam (tangan) di bawah manset.
  const CSLV = [[0.0, 0.074], [0.04, 0.068], [0.062, 0.05], [0.071, 0.015], [0.07, -0.05], [0.066, -0.13], [0.061, -0.22], [0.056, -0.29], [0.053, -0.322]] as const;
  BASE.push(new PB().add(lathe(CSLV, 24), COAT).add(taper([[0, 0.07, -0.02], [0, 0.03, -0.068], [0, -0.3, -0.055]], 0.0025, 0.0025, 12, 4), 0x262833).build(r.armR));
  BASE.push(new PB().add(lathe(CSLV, 24), COAT).add(taper([[0, 0.07, -0.02], [0, 0.03, -0.068], [0, -0.3, -0.055]], 0.0025, 0.0025, 12, 4), 0x262833).build(r.armL));
  for (const [fo, right] of [[fores[1]!, true], [fores[0]!, false]] as const) {
    const pb = new PB()
      .add(sph(0.053, 18, 14), COAT, [0, 0, 0])
      .add(lathe([[0.054, 0.0], [0.057, -0.05], [0.056, -0.11], [0.052, -0.17], [0.049, -0.19]], 24), COAT)
      // manset biru terlipat keluar + 2 kancing perak
      .add(lathe([[0.05, -0.17], [0.06, -0.18], [0.061, -0.215], [0.056, -0.226], [0.046, -0.222]], 24), LINING)
      .add(hring(0.061, 0.004), SILVER, [0, -0.18, 0], [PI / 2, 0, 0])
      .add(sph(0.0065, 8, 6), SILVER, [0.062, -0.196, 0.01]).add(sph(0.0065, 8, 6), SILVER, [0.062, -0.21, 0.01]);
    if (right) pb.add(new THREE.CylinderGeometry(0.03, 0.047, 0.04, 20, 1, true), SHIRT, [0, -0.24, 0]).add(hring(0.032, 0.004), BOW2, [0, -0.258, 0], [PI / 2, 0, 0]);
    else pb.add(lathe([[0.044, -0.215], [0.036, -0.24], [0.03, -0.265], [0.028, -0.275]], 20), GLOVE);
    BASE.push(pb.build(fo));
  }
  // ===== REVISI v46 — celana hitam selutut (sedikit longgar, terkumpul TEPAT di bawah lutut — bukan bola hitam di lutut),
  //  SEPATU BOT PUTIH tinggi berlipat atas & berkancing di sisi luar, sepatu hitam ujung runcing berhak kecil.
  //  Telapak di y −0.488 (lokal betis) → tepat menapak tanah saat berdiri (lihat footGround di update).
  for (const [leg, sd, si] of [[r.legL, 1, 0], [r.legR, -1, 1]] as const) {
    BASE.push(new PB()
      .add(lathe([[0.0, 0.06], [0.06, 0.05], [0.088, 0.02], [0.094, -0.03], [0.092, -0.13], [0.084, -0.27], [0.074, -0.38], [0.068, -0.43]], 24), PANTS)
      .add(sph(0.066, 18, 14), PANTS, [0, -0.43, 0.006])
      .add(taper([[sd * 0.09, -0.04, 0.0], [sd * 0.086, -0.2, 0.0], [sd * 0.074, -0.38, 0.0]], 0.0025, 0.0025, 8, 4), 0x262a36)
      .build(leg));
    const lp = new PB()
      // ujung celana terkumpul di bawah lutut + kancing perak
      .add(lathe([[0.068, 0.012], [0.071, -0.03], [0.069, -0.068], [0.062, -0.094]], 22), PANTS)
      .add(hring(0.062, 0.006), 0x262a36, [0, -0.088, 0], [PI / 2, 0, 0])
      .add(sph(0.0065, 8, 6), SILVER, [sd * 0.062, -0.085, 0.012])
      // bot putih tinggi: lipatan atas, batang meruncing ke mata kaki
      .add(lathe([[0.059, -0.072], [0.065, -0.086], [0.064, -0.11], [0.061, -0.15], [0.058, -0.2], [0.05, -0.29], [0.044, -0.36], [0.042, -0.405], [0.046, -0.43]], 24), BOOT)
      .add(lathe([[0.065, -0.082], [0.068, -0.1], [0.066, -0.118]], 24), BOOT2)
      // sepatu hitam: badan sepatu, ujung runcing, hak, sol
      .add(new THREE.CylinderGeometry(0.046, 0.05, 0.05, 18), SHOE, [0, -0.437, -0.004])
      .add(sph(0.05, 18, 12), SHOE, [0, -0.452, 0.04], Z, [0.92, 0.6, 1.85])
      .add(sph(0.022, 10, 8), SHOE, [0, -0.462, 0.122], Z, [1.1, 0.75, 1.3])
      .add(box(0.04, 0.034, 0.042), SHOE, [0, -0.47, -0.034])
      .add(box(0.078, 0.01, 0.18), 0x07080b, [0, -0.483, 0.04]);
    for (let i = 0; i < 6; i++) { const y = -0.15 - i * 0.045, rr = 0.06 - i * 0.003; lp.add(sph(0.0058, 8, 6), 0x3a3e4c, [sd * rr * 0.96, y, rr * 0.25]); }
    BASE.push(lp.build(shins[si]!));
  }
  // ===== REVISI v45: PINGGUL alami — panggul celana menyatu dari pinggang ke pangkal paha (dulu dua tabung kaki
  //  menancap langsung di bawah rompi sehingga pinggul tampak patah) + ikat pinggang tipis
  BASE.push(new PB()
    .add(lathe([[0.03, -0.17], [0.075, -0.158], [0.112, -0.13], [0.128, -0.085], [0.13, -0.04], [0.124, 0.0], [0.118, 0.035]], 40), PANTS, Z, Z, [1, 1, 0.76])
    .add(lathe([[0.121, -0.002], [0.124, 0.012], [0.123, 0.03]], 40), 0x1c1f2a, Z, Z, [1.01, 1, 0.77])
    .add(box(0.022, 0.026, 0.008), SILVER, [0.0, 0.014, 0.095])
    .build(r.hips));
  // ===== REVISI v46 — SELEMPANG PITA (referensi): dulu satu papan kain putih tebal yang jatuh DI DEPAN paha → menembus
  //  kaki saat berjalan ("kain putih di kaki"). Kini simpul kain di pinggang kiri + 3 pita tipis biru-putih berujung
  //  belah-V yang menjuntai di SISI LUAR paha (tidak memotong kaki), melambai bertingkat.
  // REVISI v47: selempang menempel di LUAR panel depan-kiri rok jas (ikut ayunan kaki, tidak tertembus paha)
  const sash = grp(coatFL, 0.05, -0.03, -0.028);
  {
    const ribbon = (pts: V3[], w0: number, w1: number, twist: number) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
      const N = 26, pos: number[] = [], idx: number[] = [], P = new THREE.Vector3(), T = new THREE.Vector3(), B = new THREE.Vector3(), F = new THREE.Vector3();
      for (let i = 0; i <= N; i++) {
        const u = i / N; curve.getPointAt(u, P); curve.getTangentAt(u, T);
        const a = twist * u; F.set(Math.sin(a), 0, Math.cos(a));
        B.crossVectors(T, F).normalize();
        const w = (w0 + (w1 - w0) * u) / 2;
        // ujung belah-V: titik tengah baris terakhir naik
        const notch = i === N ? 1 : 0;
        pos.push(P.x - B.x * w, P.y - B.y * w, P.z - B.z * w, P.x - T.x * 0.035 * notch, P.y - T.y * 0.035 * notch, P.z - T.z * 0.035 * notch, P.x + B.x * w, P.y + B.y * w, P.z + B.z * w);
      }
      for (let i = 0; i < N; i++) { const a0 = i * 3; idx.push(a0, a0 + 3, a0 + 1, a0 + 1, a0 + 3, a0 + 4, a0 + 1, a0 + 4, a0 + 2, a0 + 2, a0 + 4, a0 + 5); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    new PB()
      // simpul & lilitan kain di pinggang
      .add(sph(0.028, 14, 10), SASH, [0, 0.0, 0.0], Z, [1.25, 0.9, 0.7])
      .add(sph(0.024, 12, 10), SASH2, [0.02, -0.012, -0.006], Z, [1.2, 0.8, 0.7])
      .add(ribbon([[0.0, 0.0, 0.0], [0.04, -0.07, 0.01], [0.075, -0.2, 0.0], [0.095, -0.34, -0.02], [0.12, -0.5, -0.03]], 0.07, 0.03, 1.6), SASH)
      .add(ribbon([[0.01, -0.01, -0.01], [0.06, -0.09, -0.03], [0.1, -0.23, -0.06], [0.125, -0.38, -0.09], [0.15, -0.58, -0.1]], 0.055, 0.028, -2.0), SASH2)
      .add(ribbon([[-0.005, -0.01, 0.005], [0.03, -0.08, 0.03], [0.06, -0.18, 0.04], [0.085, -0.3, 0.03]], 0.045, 0.025, 2.4), BOW2)
      .build(sash);
  }
  // ===== kepala: rambut hitam berantakan (poni panjang menutupi dahi), kuncir kecil tengkuk, anting perak
  // REVISI HD (Vanitas): tengkorak halus beresolusi tinggi (wajah oval, dagu ramping) + wajah dilukis tekstur 1024²
  // REVISI v42: TENGKORAK dibangun TERPISAH dari rambut — dulu ikut tersembunyi bersama rambut saat wujud bayangan
  //  sehingga wajah Firman "hilang" (yang tampak hanya decal wajah di atas lapisan dalam tudung).
  animeSkull(new PB(), SKIN, false, 0.93).build(r.head); // REVISI v48: tengkorak & wajah seperti model Gilgamesh
  // REVISI v45 RAMBUT DIROMBAK (dulu: poni lurus seperti tirai berujung rata & kepala seperti helm). Kini helai PIPIH
  //  berbentuk jumput runcing yang menempel di kepala (penampang elips, bukan tabung bulat): mahkota berjumbai mencuat
  //  ke belakang, poni asimetris jatuh di antara mata, helai samping membingkai pipi, kuncir panjang lewat bahu kiri.
  const hd = new PB();
  hd.add(sph(0.161, 48, 32), HAIR, [0, 0.05, -0.028], Z, [1.03, 0.94, 1.05]);
  const HC = new THREE.Vector3(0, 0.04, -0.03);
  /** jumput rambut pipih: lebar w0 → w1 (runcing), tebal = lebar × flat; sisi pipih menghadap keluar dari pusat kepala */
  const clump = (pts: V3[], w0: number, w1: number, flat = 0.38, c = HAIR, ctr = HC, seg = 16) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const sides = 8, pos: number[] = [], idx: number[] = [];
    const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) {
      const u = i / seg;
      curve.getPointAt(u, P); curve.getTangentAt(u, T);
      N.copy(P).sub(ctr); N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-8) N.set(0, 0, 1); N.normalize();
      B.crossVectors(T, N).normalize();
      // ujung meruncing tajam (kurva ease) — pangkal agak lebar & tebal
      const w = w0 + (w1 - w0) * Math.pow(u, 0.8);
      for (let j = 0; j < sides; j++) {
        const a = (j / sides) * TAU, cx = Math.cos(a) * w, cy = Math.sin(a) * w * flat;
        pos.push(P.x + B.x * cx + N.x * cy, P.y + B.y * cx + N.y * cy, P.z + B.z * cx + N.z * cy);
      }
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) {
      const a0 = i * sides + j, a1 = i * sides + ((j + 1) % sides), b0 = a0 + sides, b1 = a1 + sides;
      idx.push(a0, b0, a1, a1, b0, b1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.setIndex(idx); g.computeVertexNormals();
    hd.add(g, c);
  };
  const scalp = (ax: number, el: number, rr = 0.164): V3 => [Math.sin(ax) * Math.cos(el) * rr * 1.03, 0.05 + Math.sin(el) * rr * 0.94, -0.028 + Math.cos(ax) * Math.cos(el) * rr * 1.05];
  const out = (ax: number, el: number, rr: number, dy = 0): V3 => { const q = scalp(ax, el, rr); return [q[0], q[1] + dy, q[2]]; };
  // mahkota & belakang: 3 lapis jumput berujung mencuat ke luar-bawah (berantakan tapi rapi di puncak)
  const LAY = [[1.32, 7, 0.95, 0.07], [0.92, 11, 1.32, 0.085], [0.5, 13, 1.55, 0.09]] as const;
  LAY.forEach(([el, n, spread, len], li) => {
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1) - 0.5, ax = PI + u * spread * 2, j = (R(i * 13 + li * 7) - 0.5);
      const flick = 0.02 + R(i + li * 5) * 0.025;
      clump([scalp(ax, el, 0.158), out(ax + j * 0.08, el - 0.25, 0.185), out(ax + j * 0.2, el - 0.48 - len, 0.2 + flick, -0.01)], 0.078 - li * 0.006, 0.004, 0.34, (i + li) % 3 ? HAIR : HAIR2);
    }
  });
  // poni: 9 jumput berukuran beda, ujung menyapu ke kanan karakter (−X); jumput tengah panjang jatuh DI ANTARA mata
  const BANG = [[-0.85, 0.055, 0.03], [-0.62, 0.075, 0.02], [-0.4, 0.06, 0.03], [-0.2, 0.09, 0.02], [0.0, 0.118, -0.006], [0.18, 0.075, -0.02], [0.38, 0.09, -0.024], [0.6, 0.065, -0.02], [0.84, 0.08, -0.012]] as const;
  BANG.forEach(([ax, len, sweep], i) => {
    const x = Math.sin(ax) * 0.17, fz = 0.158 + (1 - Math.abs(ax)) * 0.016;
    clump([scalp(ax * 0.9, 1.02, 0.16), [x * 1.02, 0.135, fz], [x * 1.06 + sweep * 0.5, 0.11 - len * 0.45, fz + 0.012], [x * 1.08 + sweep, 0.1 - len, fz + 0.004]], 0.05 + (i % 2) * 0.008, 0.003, 0.3, i % 3 === 1 ? HAIR2 : HAIR);
  });
  for (const sd of [-1, 1]) {
    // helai samping membingkai wajah sampai rahang + lapisan di depan & belakang telinga
    clump([scalp(sd * 1.02, 0.78, 0.16), [sd * 0.163, 0.02, 0.09], [sd * 0.155, -0.09, 0.085], [sd * 0.137, -0.18, 0.072]], 0.042, 0.003, 0.36);
    clump([scalp(sd * 1.3, 0.62, 0.16), [sd * 0.18, -0.02, 0.03], [sd * 0.172, -0.13, 0.018]], 0.046, 0.003, 0.36, HAIR2);
    clump([scalp(sd * 1.62, 0.55, 0.16), [sd * 0.19, -0.03, -0.045], [sd * 0.186, -0.14, -0.07]], 0.05, 0.003, 0.36);
  }
  // jumbai tengkuk pendek, ujung mencuat
  for (let i = 0; i < 7; i++) {
    const ax = PI + (i - 3) * 0.3;
    clump([scalp(ax, 0.12, 0.158), [Math.sin(ax) * 0.175, -0.09, Math.cos(ax) * 0.175 - 0.04], [Math.sin(ax) * 0.2 + (R(i + 5) - 0.5) * 0.03, -0.14 - R(i) * 0.03, Math.cos(ax) * 0.19 - 0.1]], 0.058, 0.003, 0.34, i % 2 ? HAIR2 : HAIR);
  }
  // pita biru pengikat kuncir di belakang telinga kiri (kuncirnya dibangun di badan → tidak menembus bahu)
  hd.add(hring(0.017, 0.006), BOW2, [0.11, -0.07, -0.11], [0.3, 0.6, 0]);
  // anting perak (telinga KIRI seperti ilustrasi)
  hd.add(taper([[0.16, -0.04, 0.0], [0.162, -0.08, 0.0]], 0.003, 0.003, 4, 4), SILVER).add(gem(0.008, 0.03), 0xbfe8ff, [0.162, -0.1, 0.0], Z, 1, "glow");
  const hairG = hd.build(r.head);
  // REVISI v45: KUNCIR PANJANG dari belakang telinga kiri melewati bahu kiri lalu menjuntai di dada (ilustrasi Vanitas)
  {
    const lp = new PB();
    const vz = (x: number, y: number) => { const rr = y > 0.3 ? 0.147 : 0.128 + (y - 0.18) * 0.16; return Math.sqrt(Math.max(0, rr * rr - x * x)) * 0.725 + 0.022; };
    lp.add(taper([[0.1, 0.6, -0.1], [0.16, 0.53, -0.04], [0.17, 0.48, 0.03], [0.135, 0.43, vz(0.135, 0.43)], [0.115, 0.33, vz(0.115, 0.33)], [0.108, 0.22, vz(0.108, 0.22)], [0.112, 0.15, vz(0.112, 0.15) + 0.004]], 0.026, 0.004, 40, 10), HAIR);
    lp.add(taper([[0.112, 0.52, 0.0], [0.15, 0.46, 0.06], [0.125, 0.36, vz(0.125, 0.36) + 0.006], [0.12, 0.27, vz(0.12, 0.27) + 0.008]], 0.012, 0.003, 24, 8), HAIR2);
    BASE.push(lp.build(r.torso));
  }
  // MATA BIRU terang berlapis (iris biru, bawah cyan bercahaya, pita atas biru tua)
  // REVISI HD: wajah Vanitas — mata biru langit berlapis tajam, alis hitam tegas, senyum miring percaya diri
  // REVISI v48: wajah tajam seperti model Gilgamesh (mata biru) + BISA BERKEDIP; wujud bayangan: mata kanan biru, kiri merah
  const FBLUE: EyeLook = { eye: 0x1f64d6, eye2: 0x6fd0ff, iris3: 0x0a2a6e, pupil: 0x04112e, glow: true };
  const baseFace = sharpFace(r.head, { skin: SKIN, lash: 0x0d0f18, brow: 0x14161f, lip: 0xa8625a, R: FBLUE });
  const shFace = sharpFace(r.head, { skin: SKIN, lash: 0x07080d, brow: 0x0b0c12, lip: 0x9a5a54, R: { eye: 0x0f47d8, eye2: 0x5fb4ff, iris3: 0x041a66, pupil: 0x020b3a, glow: true }, L: { eye: 0xa3101e, eye2: 0xff4a5a, iris3: 0x4a0008, pupil: 0x2a0004, glow: true } });
  shFace.setVisible(false);
  let fBlinkT = 2.2, fBlinkOn = 0;
  void EYE;
  // ===== GRIMOIRE MEKANIK
  const book = grp(r.body, 0.42, 1.12, 0.28);
  const bookIn = grp(book);
  const coverL = grp(bookIn), coverR = grp(bookIn);
  const cover = (sd: number) => {
    const pb = new PB()
      .add(box(0.2, 0.27, 0.022), BOOKC, [sd * 0.1, 0, 0])
      .add(box(0.17, 0.24, 0.025), BOOKB, [sd * 0.1, 0, 0.002])
      .add(tor(0.05, 0.006, TAU, 24), SILVER, [sd * 0.1, 0, 0.016]).add(gem(0.02, 0.05), GEM, [sd * 0.1, 0, 0.022], Z, 1, "glow");
    for (const [cx, cy] of [[0.18, 0.12], [0.18, -0.12], [0.02, 0.12], [0.02, -0.12]] as const) pb.add(box(0.035, 0.035, 0.03), SILVER, [sd * cx, cy, 0.004]);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; pb.add(box(0.012, 0.012, 0.01), SILVER, [sd * 0.1 + Math.cos(a) * 0.065, Math.sin(a) * 0.065, 0.018]); }
    pb.add(box(0.18, 0.25, 0.03), 0x07080c, [sd * 0.095, 0, -0.024]);
    return pb;
  };
  cover(1).build(coverR); cover(-1).build(coverL);
  // REVISI v45: tulisan MANTRA samar di kertas hitam (dulu cuma garis lurus biru). Tekstur kanvas dibuat sekali & dipakai
  //  bersama semua halaman; ditaruh pada bidang tipis di sisi dalam sampul + kedua muka setiap halaman.
  const spellTex = firmanSpellTexture();
  // REVISI v50: tulisan lebih terang di kertas hitam (0x8fc8ff · 0,85 → 0xc8e6ff · 1)
  const spellMat = new THREE.MeshBasicMaterial({ map: spellTex, color: 0xc8e6ff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
  const SPELL_G = new THREE.PlaneGeometry(0.16, 0.225);
  const spell = (parent: THREE.Object3D, x: number, z: number, back: boolean) => {
    const m = new THREE.Mesh(SPELL_G, spellMat); m.position.set(x, 0, z); m.rotation.y = back ? PI : 0;
    m.renderOrder = 4; parent.add(m); return m;
  };
  spell(coverR, 0.095, -0.0405, true); spell(coverL, -0.095, -0.0405, true);
  const spine = new PB().add(cyl(0.022, 0.022, 0.28, 12), SILVER).add(tor(0.035, 0.008, TAU, 16), SILVER, [0, 0.09, 0], [PI / 2, 0, 0]).add(tor(0.035, 0.008, TAU, 16), SILVER, [0, -0.09, 0], [PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; spine.add(box(0.012, 0.012, 0.012), SILVER, [Math.cos(a) * 0.045, 0.09, Math.sin(a) * 0.045]); }
  // REVISI v32: buku biasa — tanpa rantai/permata menjuntai; balok halaman krem terlihat di tepi saat TERTUTUP
  spine.build(bookIn);
  const pagesBlock = grp(bookIn);
  new PB().add(box(0.186, 0.25, 0.036), 0x15161f, [0.1, 0, 0]).add(box(0.187, 0.002, 0.037), 0x2a3650, [0.1, 0.06, 0]).add(box(0.187, 0.002, 0.037), 0x2a3650, [0.1, -0.05, 0]).build(pagesBlock);
  pagesBlock.rotation.y = PI / 2;
  const bookGlow = glowSprite(0x4aa0ff, 0.9, 0.25); book.add(bookGlow);
  // ===== PEDANG HITAM GRIMOIRE — DIPERBESAR + arus air biru melilit bilah
  const swordG = grp(fores[1]!, 0, -0.3, 0); swordG.rotation.x = PI / 2;
  const swIn = grp(swordG); swIn.rotation.y = PI / 2;
  new PB()
    .add(plate([[-0.042, 0.1], [0.042, 0.1], [0.038, 1.36], [0, 1.6], [-0.038, 1.36]], 0.018, 0.004), 0x0b0c12)
    .add(plate([[-0.008, 0.14], [0.008, 0.14], [0.007, 1.34], [0, 1.48], [-0.007, 1.34]], 0.022, 0.001), 0x3a9cff, Z, Z, 1, "glow")
    .add(plate([[-0.17, 0.06], [-0.12, 0.11], [0, 0.135], [0.12, 0.11], [0.17, 0.06], [0, 0.05]], 0.034, 0.006), 0x1a1c26)
    .add(oct(0.026), GEM, [0, 0.09, 0.022], Z, 1, "glow")
    .add(cyl(0.02, 0.022, 0.24, 12), 0x111218, [0, -0.04, 0]).add(oct(0.03), SILVER, [0, -0.17, 0])
    .build(swIn);
  const swAura = grp(swIn);
  {
    const ap = new PB();
    for (const ph of [0, PI]) {
      const pts: V3[] = [];
      for (let i = 0; i <= 24; i++) { const u = i / 24, a = u * TAU * 3 + ph, rr = 0.07 + u * 0.03; pts.push([Math.cos(a) * rr, 0.15 + u * 1.4, Math.sin(a) * rr]); }
      ap.add(taper(pts, 0.012, 0.004, 72, 5), ph ? 0x6fd0ff : 0xd8f4ff, Z, Z, 1, "glow");
    }
    ap.build(swAura);
  }
  const swordGlow = glowSprite(0x3a9cff, 2.0, 0); swordGlow.position.y = 0.8; swordG.add(swordGlow);
  const aura = glowSprite(0x3aa8ff, 2.4, 0); aura.position.y = 1.1; r.root.add(aura);
  // ===== REVISI: AURA HITAM-BIRU (mode Pedang Hitam & ulti) — asap gelap (blending normal) + nyala biru aditif
  const darkMat = (op: number) => new THREE.SpriteMaterial({ map: aura.material.map, color: 0x04060e, transparent: true, opacity: op, depthWrite: false, fog: false });
  const smoke: THREE.Sprite[] = [], flames: THREE.Sprite[] = [];
  for (let i = 0; i < 9; i++) { const sp = new THREE.Sprite(darkMat(0)); sp.renderOrder = 3; r.root.add(sp); smoke.push(sp); }
  for (let i = 0; i < 7; i++) { const sp = glowSprite(i % 2 ? 0x1f5fff : 0x3aa8ff, 0.8, 0); r.root.add(sp); flames.push(sp); }
  // aura grimoire: asap hitam + cahaya biru di belakang halaman yang terbuka
  const bookDark = new THREE.Sprite(darkMat(0)); bookDark.renderOrder = 3;
  const bookBlue = glowSprite(0x2a6bff, 1.4, 0);
  book.add(bookDark); book.add(bookBlue);
  // halaman hitam yang berkibar saat buku terbuka
  const pageG: THREE.Group[] = [];
  // REVISI v45: 6 halaman — 2 bertumpuk di KIRI, 2 di KANAN, 2 halaman membalik bergantian (kedua muka bertulisan)
  for (let i = 0; i < 6; i++) {
    const pg = grp(bookIn); new PB().add(box(0.17, 0.23, 0.003), i % 2 ? 0x0a0b12 : 0x11131d, [0.09, 0, 0]).build(pg);
    spell(pg, 0.09, 0.0018, false); spell(pg, 0.09, -0.0018, true);
    pageG.push(pg);
  }
  // ===== REVISI v39 — WUJUD BAYANGAN "SHADOW OF VANITAS" (Cid Kagenou × Vanitas) — DESAIN ULANG sesuai referensi:
  //  (v40: HITAM & BIRU saja) jubah bertudung kain HITAM, rune BIRU menyala, lapisan dalam BIRU tua, permata biru di dada, rantai perak
  //  di bahu & dada, mantel koyak dengan api biru di ujungnya (efek di shadowFx), mata kanan API BIRU & mata kiri MERAH,
  //  pedang LURUS hitam bertepi biru & Kitab Vanitas berantai. Lapisan ini hanya tampil saat g.firman.shadow.on.
  const SHD: THREE.Group[] = [];
  const sg = (parent: THREE.Object3D, x = 0, y = 0, z = 0) => { const gg = grp(parent, x, y, z); gg.visible = false; SHD.push(gg); return gg; };
  // REVISI v42 — DIROMBAK TOTAL mengikuti ilustrasi referensi (depan & belakang): jubah hitam pas badan yang melebar
  //  dari pinggang + JUBAH BAHU lebar berujung koyak, lis EMAS, lapisan UNGU, sirkuit BIRU; rompi hitam bermotif
  //  chevron + sabuk emas menyilang; dua bros emas berantai di dada; celana hitam polos + bot tinggi berlis emas;
  //  pedang HITAM ramping polos (tanpa nyala biru tebal); wajah Firman tetap terlihat — mata kanan biru menyala
  //  berapi tipis, mata kiri merah.
  const CLK = 0x0b0b10, CLK2 = 0x14151c, RUNE = 0x3f8cff, RUNE2 = 0x8fd0ff, CHAIN = 0xc9a54e, GTRIM = 0xd4a843, GDARK = 0x9c7a2c, PURP = 0x142c78, PURP2 = 0x1d3d9c, VGEM = 0x3f8cff; // REVISI v57: lapisan dalam jubah biru royal (dulu ungu)
  // ---- ROMPI & KEMEJA HITAM (depan: chevron, sabuk emas menyilang, dua bros + rantai; belakang: rantai bahu + sabuk emas)
  {
    const zF = (x: number, y: number, d = 0.004) => {
      const P = [[0.122, -0.02], [0.124, 0.1], [0.137, 0.2], [0.153, 0.3], [0.154, 0.37], [0.134, 0.425], [0.09, 0.47]] as const;
      let rr = 0.12;
      for (let i = 1; i < P.length; i++) if (y <= P[i]![1]) { const k = (y - P[i - 1]![1]) / (P[i]![1] - P[i - 1]![1]); rr = P[i - 1]![0] + (P[i]![0] - P[i - 1]![0]) * Math.max(0, Math.min(1, k)); break; }
      return Math.sqrt(Math.max(0, (rr * 1.012) ** 2 - x * x)) * 0.8 + d;
    };
    const pb = new PB()
      .add(lathe([[0.122, -0.04], [0.124, 0.1], [0.137, 0.2], [0.153, 0.3], [0.154, 0.37], [0.134, 0.425], [0.09, 0.47]], 48), CLK2, Z, Z, [1.012, 1, 0.8]);
    // motif CHEVRON (V bertingkat) di rompi
    for (let i = 0; i < 7; i++) {
      const y = 0.4 - i * 0.045, w = 0.07 - i * 0.002;
      pb.add(taper([[-w, y + 0.022, zF(-w, y + 0.022)], [0, y - 0.012, zF(0, y - 0.012) + 0.002], [w, y + 0.022, zF(w, y + 0.022)]], 0.0042, 0.0042, 10, 5), 0x262833);
    }
    pb.add(box(0.004, 0.36, 0.004), 0x262833, [0, 0.22, zF(0, 0.22)]);
    // SABUK EMAS menyilang (X) di pinggang + sabuk pinggang & gesper belah ketupat
    for (const sd of [-1, 1]) {
      const pts: V3[] = [];
      for (let i = 0; i <= 8; i++) { const u = i / 8, x = sd * mix(-0.12, 0.11, u), y = mix(0.19, 0.0, u); pts.push([x, y, zF(x, y, 0.008)]); }
      pb.add(taper(pts, 0.009, 0.009, 16, 6), GTRIM);
      pb.add(taper(pts.map(([x, y, z]) => [x, y, z + 0.004] as V3), 0.0045, 0.0045, 16, 5), 0x16130c);
    }
    pb.add(tor(0.128, 0.011, TAU, 48), GTRIM, [0, 0.03, 0], [PI / 2, 0, 0], [1.0, 0.8, 1])
      .add(tor(0.13, 0.004, TAU, 48), GDARK, [0, 0.045, 0], [PI / 2, 0, 0], [1.0, 0.8, 1])
      .add(plate([[0, 0.032], [0.026, 0], [0, -0.032], [-0.026, 0]], 0.012, 0.003), GTRIM, [0, 0.095, zF(0, 0.095, 0.012)])
      .add(gem(0.009, 0.026), VGEM, [0, 0.095, zF(0, 0.095, 0.02)], Z, 1, "glow");
    // DUA BROS EMAS belah ketupat di dada + RANTAI emas menjuntai di antaranya & ke bahu
    for (const sd of [-1, 1]) {
      const x = sd * 0.105, y = 0.4;
      pb.add(plate([[0, 0.026], [0.018, 0], [0, -0.026], [-0.018, 0]], 0.01, 0.003), GTRIM, [x, y, zF(x, y, 0.02)])
        .add(oct(0.007), RUNE2, [x, y, zF(x, y, 0.03)], Z, 1, "glow");
      for (let i = 0; i < 7; i++) { const u = (i + 0.5) / 7, cx = mix(x, sd * 0.2, u), cy = y + 0.03 * u - Math.sin(u * PI) * 0.02; pb.add(tor(0.009, 0.0028, TAU, 14), CHAIN, [cx, cy, zF(cx, cy, 0.03) - u * 0.04], [i % 2 ? PI / 2 : 0, sd * 0.4, 0]); }
    }
    for (const [sag, n] of [[0.05, 16], [0.09, 20]] as const)
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, cx = mix(-0.105, 0.105, u), cy = 0.4 - Math.sin(u * PI) * sag; pb.add(tor(0.0095, 0.003, TAU, 14), CHAIN, [cx, cy, zF(cx, cy, 0.026)], [i % 2 ? PI / 2 : 0, 0, 0]); }
    // PUNGGUNG: rantai emas melintang antar bahu dengan dua bros, sabuk emas bergesper belah ketupat
    for (const sd of [-1, 1]) pb.add(plate([[0, 0.024], [0.017, 0], [0, -0.024], [-0.017, 0]], 0.01, 0.003), GTRIM, [sd * 0.12, 0.41, -0.135], [0, PI, 0]);
    for (let i = 0; i < 20; i++) { const u = (i + 0.5) / 20, cx = mix(-0.12, 0.12, u), cy = 0.41 - Math.sin(u * PI) * 0.05; pb.add(tor(0.0095, 0.003, TAU, 14), CHAIN, [cx, cy, -0.14 + Math.sin(u * PI) * 0.004], [i % 2 ? PI / 2 : 0, 0, 0]); }
    pb.add(plate([[0, 0.03], [0.024, 0], [0, -0.03], [-0.024, 0]], 0.012, 0.003), GTRIM, [0, 0.03, -0.11], [0, PI, 0]);
    pb.build(sg(r.torso));
  }
  // ---- TUDUNG KAIN + rambut HD + kerah tinggi (shadowCoat.ts)
  buildShadowHood(sg(r.head), sg(r.torso), { cloth: CLK, cloth2: CLK2, lining: PURP, gold: GTRIM, rune: RUNE, rune2: RUNE2, hair: 0x08080d, hair2: 0x151a2c, inner: 0x07060d, chain: CHAIN, gem: VGEM });
  // ---- MATA: pendar kecil saja (wajah tetap terlihat) + lidah API BIRU tipis meliuk naik ke samping dari mata kanan
  const eyeGlowL = glowSprite(0xff2a3a, 0.045, 0), eyeGlowR = glowSprite(0x1f63ff, 0.05, 0), eyeAura = glowSprite(0x2f7dff, 0.12, 0);
  eyeGlowL.position.set(0.056, -0.004, 0.165); eyeGlowR.position.set(-0.056, -0.004, 0.165); eyeAura.position.set(-0.085, 0.01, 0.14);
  r.head.add(eyeGlowL); r.head.add(eyeGlowR); r.head.add(eyeAura);
  for (const sp of [eyeGlowL, eyeGlowR, eyeAura]) sp.visible = false;
  const eyeFlame: THREE.Sprite[] = [];
  for (let i = 0; i < 12; i++) { const sp = glowSprite(i % 4 === 0 ? 0x6fb6ff : i % 2 ? 0x1f5fff : 0x3f8cff, 0.04, 0); sp.visible = false; r.head.add(sp); eyeFlame.push(sp); }
  // ---- JUBAH PANJANG + JUBAH BAHU (shadowCoat.ts), berkibar per-vertex
  const sCape = sg(r.torso, 0, 0.46, -0.07);
  const coat = buildShadowCoat(sCape, { cloth: CLK, cloth2: CLK2, lining: PURP, gold: GTRIM, rune: RUNE, rune2: RUNE2 });
  const sCapeL = sg(r.torso, 0.19, 0.44, 0.0), sCapeR = sg(r.torso, -0.19, 0.44, 0.0);
  // ---- LENGAN: lengan mantel hitam berlipat, manset UNGU bergaris emas, sarung tangan hitam
  for (const [arm, sd] of [[r.armR, -1], [r.armL, 1]] as const) new PB()
    .add(sph(0.074, 20, 16), CLK, [0, -0.04, 0], Z, [1.15, 0.9, 1.1])
    .add(new THREE.CylinderGeometry(0.066, 0.06, 0.3, 18), CLK, [0, -0.17, 0])
    .add(taper([[sd * 0.05, -0.05, 0.045], [sd * 0.058, -0.3, 0.035]], 0.0032, 0.0032, 8, 5), RUNE, Z, Z, 1, "glow")
    .build(sg(arm));
  for (const fo of [fores[0]!, fores[1]!]) new PB()
    .add(new THREE.CylinderGeometry(0.058, 0.05, 0.2, 18), CLK, [0, -0.09, 0])
    .add(new THREE.CylinderGeometry(0.062, 0.058, 0.06, 18), PURP2, [0, -0.19, 0])
    .add(hring(0.063, 0.0055), GTRIM, [0, -0.165, 0], [PI / 2, 0, 0])
    .add(hring(0.061, 0.0045), GTRIM, [0, -0.185, 0], [PI / 2, 0, 0])
    .add(hring(0.06, 0.0055), GTRIM, [0, -0.215, 0], [PI / 2, 0, 0])
    .add(sph(0.047, 16, 12), GLOVE, [0, -0.3, 0.004], Z, [0.9, 1.2, 0.7])
    .build(sg(fo));
  // ---- CELANA HITAM polos (ornamen belah ketupat hitam di paha) + BOT TINGGI hitam berlis emas
  for (const si of [0, 1] as const) {
    const Y = 0.43, sd = si ? -1 : 1;
    new PB()
      .add(new THREE.CylinderGeometry(0.07, 0.062, 0.4, 20), 0x0a0a0e, [0, -0.67 + Y, -0.004])
      // bibir bot berbentuk V emas di bawah lutut
      .add(lathe([[0.074, 0.0], [0.078, 0.03], [0.074, 0.055]], 22), 0x0d0d12, [0, -0.5 + Y, -0.004])
      .add(plate([[-0.05, 0.03], [0, -0.02], [0.05, 0.03], [0.05, 0.012], [0, -0.04], [-0.05, 0.012]], 0.008, 0.002), GTRIM, [0, -0.47 + Y, 0.074])
      .add(hring(0.077, 0.0045), GTRIM, [0, -0.448 + Y, -0.004], [PI / 2, 0, 0])
      .add(hring(0.064, 0.005), GTRIM, [0, -0.83 + Y, -0.004], [PI / 2, 0, 0])
      .add(sph(0.06, 18, 12), 0x0b0b0f, [0, -0.88 + Y, 0.036], Z, [1.05, 0.66, 2.1])
      .add(plate([[-0.04, 0], [0, 0.03], [0.04, 0], [0.03, -0.01], [-0.03, -0.01]], 0.01, 0.003), GTRIM, [0, -0.89 + Y, 0.15], [-1.2, 0, 0], 0.85)
      .add(box(0.045, 0.05, 0.045), 0x0b0b0f, [0, -0.905 + Y, -0.05])
      .add(box(0.05, 0.012, 0.05), GTRIM, [0, -0.93 + Y, -0.05])
      .build(sg(shins[si]!));
    new PB()
      .add(sph(0.08, 18, 14), 0x0a0a0e, [0, -0.42, 0.004], Z, [1.05, 0.92, 1.05])
      .add(new THREE.CylinderGeometry(0.084, 0.074, 0.36, 20), 0x0a0a0e, [0, -0.22, 0.0])
      .add(plate([[0, 0.05], [0.018, 0], [0, -0.05], [-0.018, 0]], 0.006, 0.002), 0x020203, [sd * 0.02, -0.22, 0.083])
      .add(plate([[0, 0.022], [0.009, 0], [0, -0.022], [-0.009, 0]], 0.006, 0.002), 0x020203, [sd * 0.02, -0.3, 0.08])
      .build(sg(si ? r.legR : r.legL));
  }
  // ---- PEDANG BAYANGAN (v42): pedang panjang LURUS HITAM ramping & polos seperti ilustrasi — bilah hitam legam,
  //  tepi baja gelap tipis, alur tengah, pelindung salib hitam lurus, gagang berbalut, pommel. Tanpa nyala biru tebal.
  const shBlade = sg(fores[1]!, 0, -0.3, 0); shBlade.rotation.x = PI / 2;
  const shIn = grp(shBlade); shIn.rotation.y = PI / 2;
  const wSword = grp(shIn);
  new PB()
    .add(plate([[-0.03, 0.1], [0.03, 0.1], [0.028, 1.5], [0, 1.64], [-0.028, 1.5]], 0.014, 0.003), 0x07080b)
    .add(plate([[0.026, 0.12], [0.031, 0.12], [0.03, 1.5], [0.001, 1.645], [0, 1.62], [0.025, 1.5]], 0.016, 0.001), 0x30343f)
    .add(plate([[-0.031, 0.12], [-0.026, 0.12], [-0.025, 1.5], [0, 1.62], [-0.001, 1.645], [-0.03, 1.5]], 0.016, 0.001), 0x30343f)
    .add(box(0.008, 1.2, 0.018), 0x15171e, [0, 0.74, 0])
    .add(plate([[-0.15, 0.085], [-0.14, 0.105], [0, 0.1], [0.14, 0.105], [0.15, 0.085], [0.14, 0.07], [0, 0.075], [-0.14, 0.07]], 0.036, 0.005), 0x0b0c10)
    .add(oct(0.016), 0x0b0c10, [0.155, 0.088, 0]).add(oct(0.016), 0x0b0c10, [-0.155, 0.088, 0])
    .add(plate([[0, 0.03], [0.02, 0], [0, -0.03], [-0.02, 0]], 0.04, 0.003), 0x0b0c10, [0, 0.088, 0])
    .add(cyl(0.017, 0.019, 0.24, 12), 0x101117, [0, -0.04, 0])
    .add(hring(0.019, 0.0035), 0x2a2d36, [0, 0.0, 0], [PI / 2, 0, 0]).add(hring(0.019, 0.0035), 0x2a2d36, [0, -0.06, 0], [PI / 2, 0, 0]).add(hring(0.02, 0.0035), 0x2a2d36, [0, -0.12, 0], [PI / 2, 0, 0])
    .add(oct(0.03), 0x0b0c10, [0, -0.18, 0])
    .build(wSword);
  const shBladeGlow = glowSprite(0x2f6bff, 1.2, 0); shBladeGlow.position.y = 0.9; shIn.add(shBladeGlow);
  // ===== REVISI v48 — SABIT BESAR HITAM (hanya saat T Sovereign / aura auto-kritikal). Serangan dasar wujud bayangan
  //  kembali PEDANG saja. Sabit seperti gambar referensi: gagang panjang hitam melengkung lembut, bilah sabit lebar
  //  hitam pekat melengkung (punggung melengkung naik, ujung menukik), TEPI TAJAM menyala biru-cyan.
  //  Sumbu senjata = +Y lokal shIn, genggaman tangan kanan di y = 0; `WGRIP` = titik genggam tangan kiri.
  const wScythe = grp(shIn);
  {
    const BLK = 0x050609, EDGE = 0x262a36, SHAFT = 0x0b0c11, CYAN = 0x3fd8ff;
    const sc = new PB()
      .add(taper([[0.02, -1.0, 0], [0, -0.45, 0], [-0.03, 0.25, 0], [0, 0.85, 0], [0.05, 1.28, 0], [0.025, 1.55, 0]], 0.026, 0.021, 26, 10), SHAFT)
      .add(cone(0.026, 0.12, 8), BLK, [0.02, -1.06, 0], [PI, 0, 0])
      .add(hring(0.028, 0.005), EDGE, [0.01, -0.9, 0], [PI / 2, 0, 0])
      // balutan genggaman (tangan kanan di 0, kiri di bawah) + cincin rune halus
      .add(cyl(0.03, 0.03, 0.16, 12), 0x14161d, [-0.005, 0.0, 0]).add(cyl(0.029, 0.029, 0.16, 12), 0x14161d, [0.005, -0.62, 0])
      .add(hring(0.03, 0.004), CYAN, [-0.03, 0.35, 0], [PI / 2, 0, 0], 1, "glow").add(hring(0.03, 0.004), CYAN, [0.0, 0.8, 0], [PI / 2, 0, 0], 1, "glow")
      // kerah kepala sabit
      .add(cyl(0.04, 0.032, 0.16, 12), BLK, [0.025, 1.5, 0]).add(hring(0.04, 0.006), EDGE, [0.025, 1.44, 0], [PI / 2, 0, 0])
      .add(oct(0.03), CYAN, [0.025, 1.5, 0.035], Z, 1, "glow")
      // taji belakang kecil
      .add(plate([[0.04, 1.56], [0.2, 1.66], [0.26, 1.62], [0.05, 1.5]], 0.018, 0.003), BLK);
    const spine: [number, number][] = [], edge: [number, number][] = [];
    const N = 20;
    for (let i = 0; i <= N; i++) {
      const u = i / N, x = 0.02 - 1.3 * u, y = 1.55 + 0.24 * Math.sin(u * PI * 0.8) - 0.42 * u * u * u;
      const w = 0.22 * Math.pow(1 - u, 0.75) + 0.006;
      spine.push([x, y]);
      edge.push([x + 0.06 * w * (1 - u), y - w]);
    }
    sc.add(plate([...spine, ...[...edge].reverse()], 0.022, 0.004), BLK);
    // garis punggung bilah baja gelap + tepi tajam biru-cyan menyala
    sc.add(taper(spine.map(([x, y]) => [x, y + 0.004, 0] as V3), 0.007, 0.003, 30, 5), EDGE);
    sc.add(taper(edge.map(([x, y]) => [x, y, 0] as V3), 0.009, 0.003, 30, 5), CYAN, Z, Z, 1, "glow");
    sc.add(taper(edge.map(([x, y], i) => [x * 0.985 + 0.01, y + 0.03 * (1 - i / N), 0] as V3), 0.004, 0.002, 30, 4), 0x9fefff, Z, Z, 1, "glow");
    sc.build(wScythe);
  }
  const shBlob = sg(fores[1]!, 0, -0.3, 0);
  new PB().add(sph(0.06, 14, 10), 0x05060b).add(sph(0.068, 14, 10), RUNE, Z, Z, 1, "glow").build(shBlob);
  shBlob.scale.setScalar(0.001);
  const WEAPONS = [wSword, wScythe];
  /** genggaman tangan kiri (sumbu senjata) per senjata */
  const WGRIP = [-0.13, -0.62];
  let wAim = 0, wTw = 0;
  const wK = [1, 0];
  let wWant = 0;
  wScythe.scale.set(0.001, 0.001, 0.001);
  const shScGlow = glowSprite(0x3fd8ff, 1.0, 0); shScGlow.position.set(-0.6, 1.5, 0); wScythe.add(shScGlow);
  // halaman grimoire bayangan: sigil biru menyala di sampul + RANTAI BIRU melingkari kitab (seperti ilustrasi)
  const shBook = sg(book);
  // REVISI v45: sigil bayangan menempel di SAMPUL DEPAN (ikut terbuka bersama sampul) — dulu melayang di depan kitab
  //  sehingga menutupi halaman yang kini menghadap depan
  new PB().add(tor(0.07, 0.006, TAU, 24), RUNE, [-0.1, 0, 0.03], Z, 1, "glow").add(tor(0.04, 0.005, TAU, 18), RUNE2, [-0.1, 0, 0.032], Z, 1, "glow")
    .add(tor(0.09, 0.005, TAU, 4), GTRIM, [-0.1, 0, 0.028], [0, 0, PI / 4], [1.2, 1.4, 1]).add(gem(0.014, 0.03), RUNE2, [-0.1, 0, 0.036], Z, 1, "glow")
    .build(sg(coverL));
  const bookChain = sg(bookIn);
  const bookChainSpin: THREE.Object3D[] = [];
  // REVISI v50 — RANTAI KITAB TERSAMBUNG: dulu 36 cincin acak di grup `book` (tidak ikut miring/berputar bersama
  //  kitab & tiap mata rantai menghadap sembarang → tampak putus-putus). Kini RANTAI SEJATI: mata rantai lonjong
  //  berjarak tetap di sepanjang lintasan, bergantian datar/tegak 90° (saling mengait), menempel di `bookIn`
  //  (ikut buka-tutup & miring kitab) — satu lingkar membingkai kitab + 2 juntaian dari sudut bawah.
  {
    const cp = new PB();
    const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), eu = new THREE.Euler(), ZA = new THREE.Vector3(0, 0, 1), YA = new THREE.Vector3(0, 1, 0), tg = new THREE.Vector3();
    const LINK = () => { const g = tor(0.0105, 0.0032, TAU, 10); g.scale(1, 1.55, 1); return g; };
    const chainAlong = (pts: V3[], pitch: number, ph = 0, pb: PB = cp) => {
      // panjang lintasan & sampel berjarak tetap
      const L: number[] = [0];
      for (let i = 1; i < pts.length; i++) L.push(L[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1], pts[i]![2] - pts[i - 1]![2]));
      const tot = L[L.length - 1]!, n = Math.max(2, Math.round(tot / pitch));
      let k = 0;
      for (let i = 0; i < n; i++) {
        const d = (i / n) * tot;
        while (k < L.length - 2 && L[k + 1]! < d) k++;
        const a = pts[k]!, b = pts[k + 1]!, u = (d - L[k]!) / Math.max(1e-6, L[k + 1]! - L[k]!);
        const pos: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
        tg.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
        qA.setFromUnitVectors(YA, tg);                       // sumbu panjang mata rantai searah lintasan
        qB.setFromAxisAngle(YA, (i + ph) % 2 ? PI / 2 : 0);  // bergantian 90° di sekitar sumbunya → saling mengait
        qA.multiply(qB);
        eu.setFromQuaternion(qA, "XYZ");
        pb.add(LINK(), (i + ph) % 2 ? RUNE2 : RUNE, pos, [eu.x, eu.y, eu.z], 1, "glow");
      }
    };
    void ZA;
    // REVISI v51 — RANTAI MENGELILINGI KITAB (dulu satu lingkar datar di BELAKANG kitab, seperti lingkaran cahaya):
    //  kini 2 lingkar rantai miring bersilang yang MELILIT kitab — lewat depan & belakang halaman, berputar pelan
    //  (mata rantai mengalir di lintasannya) dan baru mengembang saat kitab TERBUKA (lihat bookChainK di update).
    const ring: V3[] = [];
    for (let i = 0; i <= 120; i++) { const a = (i / 120) * TAU; ring.push([Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3]); }
    for (const [k, tilt] of [[0, 0.5], [1, -0.5]] as const) {
      const orbit = grp(bookChain);
      orbit.rotation.set(0.12, 0, tilt);
      orbit.scale.set(1, 1, 0.62);
      const spin = grp(orbit);
      const lp = new PB();
      chainAlong(ring, 0.026, k, lp);
      lp.build(spin);
      bookChainSpin.push(spin);
    }
    for (const sd of [-1, 1]) {
      const tail: V3[] = [];
      for (let i = 0; i <= 20; i++) { const u = i / 20; tail.push([sd * (0.2 + 0.07 * u + 0.025 * Math.sin(u * PI)), -0.12 - 0.3 * u, -0.05 + 0.03 * Math.sin(u * PI)]); }
      chainAlong(tail, 0.026, 1);
      cp.add(gem(0.016, 0.034), RUNE2, [sd * 0.27, -0.44, -0.04], Z, 1, "glow");
    }
    cp.build(sg(bookIn));
  }
  const shBookGlow = glowSprite(0x3f8cff, 1.0, 0); book.add(shBookGlow);
  let shK = 0, shDown = 0, shCarry = 0;
  // ===== IK dua tangan: tangan kiri ikut memegang gagang pedang
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _h = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _pole = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
  const GRIP = new THREE.Vector3(0, -0.3, -0.13);
  let gripY: number | null = null;
  const twoHand = (w: number) => {
    if (w <= 0.001) return;
    r.armR.updateMatrix(); fores[1]!.updateMatrix();
    if (gripY !== null) {
      // REVISI v47: titik genggam tangan kiri mengikuti senjata slime aktif (gagang tombak/sabit/toya lebih panjang)
      shBlade.updateMatrix(); shIn.updateMatrix();
      _p.set(0, gripY, 0).applyMatrix4(shIn.matrix).applyMatrix4(shBlade.matrix).applyMatrix4(_m.multiplyMatrices(r.armR.matrix, fores[1]!.matrix));
    } else _p.copy(GRIP).applyMatrix4(_m.multiplyMatrices(r.armR.matrix, fores[1]!.matrix));
    _d.copy(_p).sub(r.armL.position);
    const dist = _d.length(); w *= 1 - sm(0.56, 0.7, dist);
    if (w <= 0.001) return;
    const L = Math.min(0.585, Math.max(0.12, dist)), cosB = (0.09 + 0.09 - L * L) / (2 * 0.09), bend = PI - Math.acos(Math.max(-1, Math.min(1, cosB)));
    _h.set(0, -0.3 - 0.3 * Math.cos(bend), 0.3 * Math.sin(bend)).normalize();
    _d.normalize();
    _q.setFromUnitVectors(_h, _d);
    // putar siku keluar-bawah supaya lengan terlihat alami
    _e.set(0, -0.3, 0).applyQuaternion(_q); _pole.set(0.8, -0.6, -0.2);
    _e.addScaledVector(_d, -_e.dot(_d)); _pole.addScaledVector(_d, -_pole.dot(_d));
    if (_e.lengthSq() > 1e-6 && _pole.lengthSq() > 1e-6) {
      _e.normalize(); _pole.normalize();
      const ang = Math.atan2(_h.crossVectors(_e, _pole).dot(_d), _e.dot(_pole));
      _q.premultiply(_q2.setFromAxisAngle(_d, ang));
    }
    if (w < 1) _q.copy(r.armL.quaternion).slerp(_q, w);
    r.armL.quaternion.copy(_q);
    fores[0]!.rotation.set(mix(fores[0]!.rotation.x, -bend, w), 0, fores[0]!.rotation.z * (1 - w));
  };
  let twoW = 0, bookK = 0;
  // ===== penghalus sendi: pose dihitung sebagai target lalu didekati lembut (gerakan tidak kaku)
  const joints: THREE.Object3D[] = [r.armL, r.armR, r.torso, r.head, r.legL, r.legR, r.hips, fores[0]!, fores[1]!, shins[0]!, shins[1]!, r.body];
  const prev = joints.map((j) => j.rotation.clone());
  const sm3 = (v: number) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };
  let first = true, swingT = 0;
  // ===== REVISI v48 — JURUS WUJUD BAYANGAN DIROMBAK (bingkai-kunci): tiap jurus punya pose ANCANG-ANCANG (A), opsional
  //  pose PUNCAK (M), dan pose AKHIR TEBASAN (B) untuk seluruh tubuh (lengan, badan, pinggul, kaki, tinggi badan) + arah
  //  senjata. PEDANG (8 jurus, dua tangan) dan SABIT (10 jurus, teknik sabit: genggaman lebar dua tangan di gagang,
  //  sapuan memutar dari pinggul, tarikan kait, putaran menuai) — keduanya berbeda cara pegang & ayunannya.
  //  K = [armR.x, armR.z, fore.x, fore.z, torso.x, torso.y, torso.z, hips.y, legL, shinL, legR, shinR, dy, aim, twist]
  type K = readonly number[];
  interface SP { A: K; M?: K; B: K; spin?: number; jump?: number; lunge?: number; twice?: boolean }
  const SW: SP[] = [
    // 0 tebasan iai naik diagonal (pinggul kiri → bahu kanan) sambil melangkah
    { A: [-0.25, 0.95, -0.9, 0.4, 0.3, 0.75, 0.05, 0.35, -0.55, 0.65, 0.45, 0.55, -0.14, 0.2, 0], B: [-2.55, -0.15, -0.35, 0, -0.22, -0.55, -0.1, -0.3, -0.6, 0.45, 0.45, 0.35, -0.02, 0, 0], lunge: 0.3 },
    // 1 tebasan menukik diagonal dari atas kanan
    { A: [-2.85, -0.25, -0.6, 0, -0.28, -0.45, -0.08, -0.25, -0.2, 0.25, 0.25, 0.2, 0.02, -0.1, 0], B: [-0.45, 0.95, -0.4, 0.4, 0.42, 0.6, 0.12, 0.35, -0.75, 0.8, 0.55, 0.45, -0.16, 0.3, 0] },
    // 2 tusukan menerjang (kuda-kuda sangat rendah)
    { A: [-0.75, 0.3, -1.6, 0.2, 0.0, 0.65, 0, 0.3, -0.3, 0.35, 0.2, 0.25, -0.05, 0.6, 0], B: [-1.5, 0.12, -0.08, 0, 0.36, -0.25, 0, -0.2, -1.0, 0.95, 0.85, 0.25, -0.22, 1.35, 0], lunge: 0.55 },
    // 3 sapuan horizontal lebar kanan → kiri (Dual Gaze + gelombang)
    { A: [-1.3, -0.75, -0.6, 0, 0.12, -1.05, 0, -0.45, -0.4, 0.45, 0.35, 0.4, -0.1, 0.95, 0], B: [-1.3, 1.05, -0.3, 0.3, 0.18, 1.0, 0, 0.45, -0.55, 0.55, 0.45, 0.5, -0.14, 0.95, 0] },
    // 4 tebasan putar 360°
    { A: [-1.35, 0.6, -0.5, 0.3, 0.25, 0.4, 0, 0.2, -0.45, 0.5, 0.45, 0.5, -0.08, 1.0, 0], B: [-1.35, 0.6, -0.5, 0.3, 0.25, 0.3, 0, 0, -0.45, 0.5, 0.45, 0.5, -0.06, 1.0, 0], spin: 1, jump: 0.12 },
    // 5 tebasan balik naik + lompatan kecil
    { A: [-0.3, 1.15, -1.0, 0.6, 0.32, 0.85, 0.1, 0.4, -0.3, 0.6, 0.2, 0.5, -0.12, 0.2, 0], B: [-2.45, 0.15, -0.3, 0.1, -0.28, -0.35, -0.12, -0.25, -0.7, 0.9, 0.1, 0.6, 0, 0, 0], jump: 0.35 },
    // 6 terjangan tusukan ganda
    { A: [-0.75, 0.3, -1.6, 0.2, 0.0, 0.5, 0, 0.25, -0.3, 0.35, 0.2, 0.25, -0.05, 0.6, 0], B: [-1.52, 0.1, -0.06, 0, 0.32, -0.15, 0, -0.15, -0.9, 0.85, 0.75, 0.2, -0.2, 1.35, 0], lunge: 0.45, twice: true },
    // 7 hujaman melompat: pedang terangkat tinggi dua tangan → menghantam tanah (gelombang)
    { A: [-0.5, 0.4, -0.9, 0.2, 0.25, 0.2, 0, 0, -0.5, 0.8, 0.3, 0.7, -0.18, 0.3, 0], M: [-3.05, 0.1, -0.35, 0, -0.32, 0, 0, 0, -0.6, 1.0, 0.2, 1.1, 0, -0.2, 0], B: [-0.55, 0.42, -0.6, 0.25, 0.55, 0, 0, 0, -0.85, 0.85, 0.6, 0.9, -0.24, 0.45, 0], jump: 0.6 },
  ];
  const SC: SP[] = [
    // 0 tebas menuai diagonal turun (sabit dari atas bahu kanan ke depan-bawah kiri)
    { A: [-2.7, -0.35, -0.5, 0, -0.22, -0.55, -0.08, -0.3, -0.25, 0.3, 0.3, 0.25, 0, -0.1, 0], B: [-0.65, 0.85, -0.5, 0.35, 0.42, 0.65, 0.12, 0.35, -0.75, 0.75, 0.55, 0.45, -0.18, 0.35, 0] },
    // 1 sapuan balik horizontal (kiri → kanan), bilah dibalik memimpin
    { A: [-1.25, 1.05, -0.45, 0.3, 0.12, 1.05, 0, 0.45, -0.5, 0.55, 0.4, 0.45, -0.12, 1.25, PI], B: [-1.25, -0.7, -0.45, 0, 0.12, -1.0, 0, -0.45, -0.45, 0.5, 0.45, 0.55, -0.12, 1.25, PI] },
    // 2 sabetan rendah memutar (berjongkok, sabit menyapu kaki musuh)
    { A: [-0.9, 0.55, -0.5, 0.3, 0.45, 0.6, 0, 0.3, -0.9, 1.1, 0.75, 0.9, -0.32, 1.35, 0], B: [-0.9, 0.55, -0.5, 0.3, 0.45, 0.4, 0, 0, -0.9, 1.1, 0.75, 0.9, -0.3, 1.35, 0], spin: 1 },
    // 3 tebas menuai naik (dari bawah kanan menyabit ke langit)
    { A: [-0.25, 0.65, -1.2, 0.4, 0.42, 0.55, 0.08, 0.3, -0.6, 0.75, 0.45, 0.6, -0.2, -0.4, 0], B: [-2.8, 0.0, -0.3, 0, -0.32, -0.3, -0.1, -0.2, -0.3, 0.5, 0.2, 0.7, 0, 0.2, 0], jump: 0.22 },
    // 4 putaran 360° (sabit terentang penuh)
    { A: [-1.42, 0.3, -0.2, 0.1, 0.18, 0.3, 0, 0.2, -0.45, 0.5, 0.45, 0.5, -0.1, 1.3, 0], B: [-1.42, 0.3, -0.2, 0.1, 0.18, 0.2, 0, 0, -0.45, 0.5, 0.45, 0.5, -0.08, 1.3, 0], spin: 1, jump: 0.1 },
    // 5 tarikan kait: sabit dilempar jauh ke depan atas lalu DITARIK kuat ke dada (musuh terseret)
    { A: [-2.25, 0.1, -0.1, 0, 0.3, 0.05, 0, 0, -0.85, 0.8, 0.65, 0.3, -0.12, 0.25, 0], B: [-0.8, 0.25, -1.65, 0.2, -0.18, 0.25, 0, 0.15, -0.2, 0.55, 0.55, 0.75, -0.16, 0.65, 0], lunge: 0.45 },
    // 6 sapuan lebar ganda (berputar + menyapu kanan → kiri)
    { A: [-1.3, -0.85, -0.6, 0, 0.14, -1.1, 0, -0.45, -0.45, 0.5, 0.4, 0.45, -0.12, 1.2, 0], B: [-1.3, 1.05, -0.3, 0.3, 0.16, 1.1, 0, 0.45, -0.55, 0.55, 0.45, 0.5, -0.14, 1.2, 0], spin: 1 },
    // 7 tebas melompat (sabit terangkat tinggi di udara → menyabet turun)
    { A: [-3.0, 0.0, -0.4, 0, -0.3, 0, 0, 0, -0.7, 1.1, 0.1, 1.2, 0, -0.2, 0], M: [-3.0, 0.05, -0.3, 0, -0.35, 0, 0, 0, -0.8, 1.2, 0.1, 1.3, 0, -0.25, 0], B: [-0.45, 0.6, -0.5, 0.3, 0.5, 0.2, 0, 0.1, -0.8, 0.85, 0.6, 0.6, -0.22, 0.4, 0], jump: 0.65 },
    // 8 putaran ganda 720° (pusaran menuai)
    { A: [-1.3, 0.5, -0.3, 0.2, 0.2, 0.35, 0, 0.2, -0.5, 0.55, 0.5, 0.55, -0.1, 1.3, 0], B: [-1.3, 0.5, -0.3, 0.2, 0.2, 0.3, 0, 0, -0.5, 0.55, 0.5, 0.55, -0.08, 1.3, 0], spin: 2, jump: 0.18 },
    // 9 HUJAMAN MENUAI RAKSASA: sabit diangkat tinggi di belakang kepala → dihantamkan ke tanah (gelombang)
    { A: [-0.55, 0.3, -0.8, 0.2, 0.3, 0.25, 0, 0.1, -0.5, 0.8, 0.35, 0.7, -0.2, 0.4, 0], M: [-3.1, 0.0, -0.3, 0, -0.38, 0, 0, 0, -0.55, 0.9, 0.25, 1.0, 0, -0.35, 0], B: [-0.4, 0.5, -0.45, 0.25, 0.62, 0, 0, 0, -0.95, 0.95, 0.7, 0.95, -0.28, 0.55, 0], jump: 0.45 },
  ];
  let poseAim = 0, poseTw = 0;
  const comboPose = (k: number, step: number, scythe: boolean) => {
    const P = scythe ? SC[step % 10]! : SW[step % 8]!;
    // REVISI v49 — TEKNIK AYUNAN: ancang-ancang ditahan sebentar → tebasan MELEDAK cepat (ease-out kubik, bukan
    //  smoothstep yang lambat di awal) → follow-through melewati pose akhir sedikit lalu kembali. Pinggul memimpin
    //  (mulai lebih dulu) baru badan & lengan menyusul = ayunan berenergi dari pinggul, sabit menuai lebih dalam.
    const cl = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const wind = sm(0, 0.2, k), cut = 1 - (1 - cl((k - 0.18) / 0.3)) ** 3, rec = sm(0.72, 1, k), hold = 1 - rec;
    const hipCut = 1 - (1 - cl((k - 0.12) / 0.28)) ** 3, follow = Math.sin(cl((k - 0.42) / 0.32) * PI) * (scythe ? 0.12 : 0.08);
    // ancang-ancang → (puncak) → akhir tebasan; dua tusukan: maju-mundur-maju
    let q: number[];
    if (P.M) { const u1 = sm(0, 0.45, cut), u2 = sm(0.45, 1, cut); q = P.A.map((v, i) => mix(mix(v, P.M![i]!, u1), P.B[i]!, u2)); }
    else { const c = P.twice ? (cut < 0.5 ? sm(0, 0.5, cut) : 1 - 0.55 * Math.sin(((cut - 0.5) / 0.5) * PI)) : cut; q = P.A.map((v, i) => mix(v, P.B[i]!, c)); }
    r.armR.rotation.set(q[0]! - wind * (1 - cut) * 0.12, 0, q[1]!); fores[1]!.rotation.set(q[2]!, 0, q[3]!);
    if (!P.M && !P.twice) for (let i = 0; i < 8; i++) q[i] = q[i]! + (P.B[i]! - P.A[i]!) * follow;
    const hipY = mix(P.A[7]!, P.B[7]!, hipCut) * (scythe ? 1.25 : 1);
    r.torso.rotation.set(q[4]!, q[5]!, q[6]!); r.hips.rotation.set(0, hipY, 0);
    r.legL.rotation.set(q[8]! * hold, 0, 0.08); shins[0]!.rotation.x = q[9]! * hold;
    r.legR.rotation.set(q[10]! * hold, 0, -0.08); shins[1]!.rotation.x = q[11]! * hold;
    r.body.position.y += q[12]! * hold + (P.jump ?? 0) * Math.sin(Math.min(1, cut * 1.05) * PI);
    r.body.position.z = (P.lunge ?? 0.15) * Math.sin(cut * PI);
    if (P.spin) r.body.rotation.y = -sm3(cut) * TAU * P.spin;
    r.armL.rotation.set(-0.9, 0, 0.5); fores[0]!.rotation.set(-0.8, 0, 0);
    r.head.rotation.set(0.08 + 0.1 * Math.sin(cut * PI), -q[5]! * 0.5, 0);
    poseAim = q[13]!; poseTw = q[14]!;
  };
  return {
    root: r.root,
    update(g, a, emit) {
      const shOn = !!g.firman.shadow?.on && (a.hug ?? 0) <= 0 && !a.duo;
      const t = a.t, st = g.firman, hug = a.hug ?? 0, duo = !!a.duo, sword = st.swordT > 0 || duo || shOn, jet = hug > 0 || duo ? null : st.jet, grim = hug > 0 || duo ? null : st.grim, mv = a.mv;
      const still = 1 - Math.min(1, mv * 2.5);
      // ---- lokomosi luwes: langkah + lutut menekuk, ayunan lengan dengan siku, pinggul & dada memutar
      const ph = a.walk, sw = Math.sin(ph) * mv, bob = Math.abs(Math.cos(ph)) * mv;
      r.legL.rotation.set(sw * 0.7 - still * 0.02, 0, 0.03); r.legR.rotation.set(-sw * 0.7 + still * 0.06, 0, -0.03);
      shins[0]!.rotation.set(mv * (0.12 + 0.75 * Math.max(0, Math.sin(ph + 1.4))) + still * 0.05, 0, 0);
      shins[1]!.rotation.set(mv * (0.12 + 0.75 * Math.max(0, Math.sin(ph + 1.4 + PI))) + still * 0.12, 0, 0);
      const shift = Math.sin(t * 0.6) * 0.025 * still;
      r.hips.rotation.set(0, sw * 0.16, Math.cos(ph) * mv * 0.035 + shift);
      r.torso.rotation.set(mv * 0.18 + Math.sin(t * 1.7) * 0.012 * still, -sw * 0.24, -Math.cos(ph) * mv * 0.04 - shift * 0.7);
      r.armR.rotation.set(sw * 0.65 - mv * 0.1 + Math.sin(t * 1.1) * 0.03 * still, 0, -0.14 - mv * 0.08);
      fores[1]!.rotation.set(-0.18 - mv * 0.55 - Math.max(0, sw) * 0.3 + Math.sin(t * 1.3) * 0.04 * still, 0, 0);
      r.armL.rotation.set(-0.35 - sw * 0.2, 0, 0.3);
      fores[0]!.rotation.set(-0.85 - mv * 0.2 + Math.sin(t * 1.2) * 0.04, 0, -0.1);
      r.head.rotation.set(-mv * 0.1 + Math.sin(t * 0.9) * 0.03 * still, sw * 0.2 + Math.sin(t * 0.5) * 0.12 * still, shift * 0.6);
      r.body.position.set(Math.sin(t * 0.8) * 0.012 * still, Math.sin(t * 2) * 0.01 * still + bob * 0.06 - mv * 0.03 - still * 0.012, 0);
      r.body.rotation.set(0, 0, 0);
      // REVISI v38: wujud bayangan — lapisan jubah bertudung muncul setelah kabut berubah wujud menutupi tubuh
      const shT = shOn ? sm(0.35, 0.7, st.shadow!.morph) : 0;
      shK += ((shOn ? 1 : 0) - shK) * (1 - Math.exp(-10 * Math.max(a.dt, 1 / 240)));
      const shVis = shOn ? shT > 0.5 : shK > 0.5;
      for (const gg of SHD) gg.visible = shVis;
      for (const cg of COAT_P) cg.visible = !shVis;
      sash.visible = !shVis;
      hairG.visible = !shVis;
      for (const o of BASE) o.visible = !shVis;
      baseFace.setVisible(!shVis); shFace.setVisible(shVis);
      // REVISI v48: kedip mata alami (sesekali kedip ganda)
      fBlinkT -= Math.max(a.dt, 0); if (fBlinkT <= 0) { fBlinkOn = 0.12; fBlinkT = 2.4 + Math.random() * 3.2; if (Math.random() < 0.2) fBlinkT = 0.28; }
      if (fBlinkOn > 0) fBlinkOn -= a.dt;
      const eyeOpen = !(fBlinkOn > 0 || (a.hug ?? 0) > 0.6);
      baseFace.setBlink(eyeOpen); shFace.setBlink(eyeOpen);
      swordG.visible = sword && !shVis;
      swordGlow.material.opacity = sword && !shVis ? 0.45 + Math.sin(t * 6) * 0.12 : 0;
      const SHS = shOn ? st.shadow! : null;
      const shMist = SHS && SHS.odT > 0 ? 1 : 0;
      shBladeGlow.material.opacity = shVis ? shMist * (0.3 + Math.sin(t * 7) * 0.08) : 0; // v42: pedang polos, hanya berpendar saat Sovereign
      shBookGlow.material.opacity = shVis ? 0.4 + Math.sin(t * 4) * 0.1 : 0;
      // REVISI v42: pendar mata kecil (tidak menutupi wajah) + lidah API BIRU tipis meliuk naik ke samping-atas dari mata kanan
      for (const sp of [eyeGlowL, eyeGlowR, eyeAura]) sp.visible = shVis;
      eyeGlowL.material.opacity = shVis ? 0.55 + Math.sin(t * 3) * 0.12 : 0;
      eyeGlowR.material.opacity = shVis ? 0.42 + shMist * 0.15 : 0; // REVISI v43: pendar lebih lembut agar iris biru terlihat jelas
      eyeAura.material.opacity = shVis ? 0.22 + Math.sin(t * 5) * 0.06 + shMist * 0.15 : 0;
      eyeAura.scale.setScalar(0.12 + Math.sin(t * 4.3) * 0.015 + shMist * 0.05);
      eyeFlame.forEach((sp, i) => {
        sp.visible = shVis;
        const u = (t * (0.9 + (i % 3) * 0.2) + i / eyeFlame.length) % 1, big = 1 + shMist * 0.6 + (SHS?.atomic ? 0.8 : 0);
        const curl = Math.sin(u * 4.2 + t * 3 + i) * 0.018 * u;
        sp.position.set(-0.068 - u * 0.05 * big + curl, 0.01 + u * 0.16 * big, 0.172 - u * 0.03 * big);
        sp.scale.set((0.05 - u * 0.03) * big, (0.07 - u * 0.035) * big, 1);
        sp.material.opacity = shVis ? 0.9 * Math.sin((1 - u) * PI * 0.5 + 0.2) * (0.7 + 0.3 * Math.sin(t * 17 + i)) : 0;
      });
      swAura.rotation.y = t * 7;
      // REVISI: Grimoire MELAYANG di samping bahu & TERTUTUP; hanya terbuka (beraura hitam-biru) saat Pedang Hitam dihunus
      let open = 0, bx = 0.5, by = 1.5 + Math.sin(t * 1.8) * 0.06, bz = -0.08, brx = -0.25;
      if (sword && a.k < 0 && hug <= 0) {
        // REVISI sikap siap DUA TANGAN (chudan): gagang di depan pusar, bilah serong ke atas-depan, kuda-kuda rendah
        const br = Math.sin(t * 2.2) * 0.03;
        r.armR.rotation.set(-0.55 + sw * 0.12 + br, 0, 0.42); fores[1]!.rotation.set(-1.05 - br, 0, 0.35);
        r.torso.rotation.y += 0.22; r.torso.rotation.x += 0.08; r.hips.rotation.y -= 0.16;
        r.legL.rotation.x -= 0.3 * still; r.legR.rotation.x += 0.3 * still; shins[0]!.rotation.x += 0.32 * still; shins[1]!.rotation.x += 0.4 * still;
        r.legL.rotation.z += 0.08 * still; r.legR.rotation.z -= 0.08 * still;
        r.body.position.y -= 0.08 * still;
        r.head.rotation.x += 0.08;
      }
      if (jet) {
        const Q = FIRMAN_Q_AIM, charge = sm(0, Q, jet.t);
        r.armR.rotation.set(-PI / 2 - (1 - charge) * 0.6, 0, -0.05); fores[1]!.rotation.set(-0.05, 0, 0);
        r.armL.rotation.set(-1.2 * (1 - charge) - 0.3, 0, 0.6 + (1 - charge) * 0.5); fores[0]!.rotation.set(-1.0, 0, 0);
        r.torso.rotation.set(0.05, -0.15, 0); r.hips.rotation.set(0, 0.15, 0);
        r.legL.rotation.set(-0.5, 0, 0.1); r.legR.rotation.set(0.45, 0, -0.1); shins[0]!.rotation.x = 0.55; shins[1]!.rotation.x = 0.35;
        r.body.position.y -= 0.1 * charge;
        by = 1.75; bz = -0.2; bx = 0.55;
      } else if (grim) {
        r.armL.rotation.set(-2.5, 0, 0.25); fores[0]!.rotation.set(-0.3, 0, 0); r.armR.rotation.set(-0.8, 0, -0.6); fores[1]!.rotation.set(-0.6, 0, 0);
        open = 1.45; bx = 0.25; by = 2.05; bz = 0.25; brx = -1.2;
        r.head.rotation.x = -0.2;
      } else if (a.k >= 0 && sword && shOn) {
        comboPose(a.k, a.step, !!SHS && SHS.odT > 0);
      } else if (a.k >= 0 && sword) {
        // REVISI 6 jurus pedang: diagonal → sapuan balik → tusukan menerjang → tebasan naik melompat → putaran ganda → hujaman melompat
        const k = a.k, s = duo ? (a.step % 3) * 2 + 1 : a.step % 6, wind = sm(0, 0.25, k), cut = sm(0.18, 0.55, k), rec = sm(0.65, 1, k), hold = 1 - rec;
        if (s === 0) {
          r.armR.rotation.set(mix(-2.7, -0.55, cut) - wind * 0.15, 0, mix(0.15, 0.8, cut)); fores[1]!.rotation.set(mix(-0.7, -0.45, cut), 0, mix(0.2, 0.5, cut));
          r.torso.rotation.set(mix(-0.15, 0.32, cut), mix(0.55, -0.45, cut), 0); r.hips.rotation.y = mix(0.2, -0.2, cut);
          r.armL.rotation.set(-0.3, 0, mix(0.4, 0.9, cut));
          r.legL.rotation.x = -0.5 * cut * hold; shins[0]!.rotation.x = 0.4 * cut * hold; r.legR.rotation.x = 0.35 * cut * hold; shins[1]!.rotation.x = 0.5 * cut * hold;
        } else if (s === 1) {
          r.armR.rotation.set(-1.25, 0, mix(0.95, 0.35, cut)); fores[1]!.rotation.set(mix(-1.2, -0.35, cut), 0, mix(0.6, 0.1, cut));
          r.torso.rotation.set(0.15, mix(-0.95, 0.85, cut), 0); r.hips.rotation.y = mix(-0.3, 0.3, cut);
          r.armL.rotation.set(-0.6, 0, 0.9); fores[0]!.rotation.set(-0.6, 0, 0);
          r.legR.rotation.x = -0.45 * cut * hold; shins[1]!.rotation.x = 0.45 * cut * hold; r.legL.rotation.x = 0.3 * cut * hold; shins[0]!.rotation.x = 0.4 * cut * hold;
        } else if (s === 2) {
          // tusukan menerjang: kuda-kuda sangat rendah, lengan lurus
          r.armR.rotation.set(mix(-0.6, -1.45, cut), 0, 0.5); fores[1]!.rotation.set(mix(-1.5, -0.2, cut), 0, 0.3);
          r.torso.rotation.set(0.35 * cut, mix(0.5, -0.2, cut), 0); r.armL.rotation.set(mix(-0.4, 0.5, cut), 0, 0.5); fores[0]!.rotation.set(-0.2, 0, 0);
          r.legL.rotation.x = -0.95 * cut * hold; shins[0]!.rotation.x = 0.9 * cut * hold; r.legR.rotation.x = 0.7 * cut * hold; shins[1]!.rotation.x = 0.3 * cut * hold;
          r.body.position.y -= 0.16 * cut * hold;
        } else if (s === 3) {
          // tebasan naik + lompatan
          r.armR.rotation.set(mix(-0.1, -2.75, cut), 0, 0.55); fores[1]!.rotation.set(mix(-0.9, -0.3, cut), 0, 0.3);
          r.torso.rotation.set(mix(0.4, -0.3, cut), mix(-0.2, 0.2, cut), 0); r.armL.rotation.set(-0.3, 0, 0.8);
          r.body.position.y += Math.sin(Math.min(1, k * 1.3) * PI) * 0.35;
          r.legL.rotation.x = mix(0.2, -0.6, cut) * hold; shins[0]!.rotation.x = 0.9 * cut * hold; shins[1]!.rotation.x = 0.4 * hold;
        } else if (s === 4) {
          // putaran ganda 720°
          r.armR.rotation.set(-1.35, 0, 0.6); fores[1]!.rotation.set(-0.55, 0, 0.35);
          r.armL.rotation.set(-0.5, 0, 1.2); fores[0]!.rotation.set(-0.3, 0, 0);
          r.body.rotation.y = -cut * TAU * 2;
          r.torso.rotation.set(0.28, 0.3, 0);
          r.legL.rotation.set(-0.45, 0, 0.3); r.legR.rotation.set(0.45, 0, -0.3); shins[0]!.rotation.x = 0.5; shins[1]!.rotation.x = 0.5;
          r.body.position.y += Math.sin(cut * PI) * 0.18 - 0.06;
        } else if (s === 6) {
          // REVISI v47 — SABETAN SABIT: sabit digenggam DUA tangan, ditarik dari belakang-kanan menyapu lebar ke kiri
          //  setinggi pinggang (gerak menuai malaikat maut), kuda-kuda lebar & rendah, badan memutar penuh
          r.armR.rotation.set(mix(-0.9, -1.2, cut), 0, mix(1.1, -0.15, cut)); fores[1]!.rotation.set(mix(-1.0, -0.35, cut), 0, mix(0.4, -0.1, cut));
          r.armL.rotation.set(-1.0, 0, 0.6); fores[0]!.rotation.set(-0.7, 0, 0);
          r.torso.rotation.set(0.22, mix(1.0, -1.0, cut) - wind * 0.15, 0); r.hips.rotation.y = mix(0.45, -0.45, cut);
          r.legL.rotation.set(-0.55 * hold, 0, 0.28); r.legR.rotation.set(0.45 * hold, 0, -0.28); shins[0]!.rotation.x = 0.6 * hold; shins[1]!.rotation.x = 0.45 * hold;
          r.body.position.y -= 0.14 * hold;
        } else {
          // hujaman melompat: pedang terangkat tinggi dua tangan → menghantam tanah
          const up = sm(0, 0.4, k), dn = sm(0.4, 0.6, k);
          const ax = mix(mix(-0.4, -3.0, up), -0.6, dn);
          r.armR.rotation.set(ax, 0, 0.5); r.armL.rotation.set(ax, 0, -0.25); fores[1]!.rotation.set(-0.35 - 0.3 * dn, 0, 0.3); fores[0]!.rotation.set(-0.5, 0, 0.3);
          r.torso.rotation.x = mix(-0.25 * up, 0.5, dn);
          r.body.position.y += 0.55 * Math.sin(up * PI * 0.5) * (1 - dn) - 0.12 * dn * hold;
          r.legL.rotation.x = mix(-0.6 * up, -0.8, dn) * hold; shins[0]!.rotation.x = mix(1.0 * up, 0.8, dn) * hold;
          r.legR.rotation.x = mix(0.2 * up, 0.6, dn) * hold; shins[1]!.rotation.x = mix(1.1 * up, 0.9, dn) * hold;
        }
        // REVISI jurus lebih hidup: badan condong mengikuti arah tebasan, ancang-ancang merendah, tangan kiri mengimbangi
        const arcK = Math.sin(cut * PI), side = s === 1 ? -1 : 1;
        if (s !== 4) {
          r.torso.rotation.z += side * 0.16 * arcK;
          r.hips.rotation.z -= side * 0.05 * arcK;
          r.head.rotation.y -= r.torso.rotation.y * 0.45;
          r.head.rotation.x += 0.1 * arcK;
          r.armL.rotation.z += 0.3 * arcK * (twoW < 0.5 ? 1 : 0.3);
        }
        r.body.position.y -= 0.08 * wind * (1 - cut) + (s < 4 ? 0.05 * arcK : 0);
        r.body.position.z = 0.22 * Math.sin(cut * PI) * (s === 2 ? 2 : 1);
      } else if (a.k >= 0) {
        const k = a.k, rel = sm(0.15, 0.5, k), s = a.step % 4;
        r.armL.rotation.set(mix(-0.6, -1.5, rel), 0, mix(0.35, 0.05, rel)); fores[0]!.rotation.set(mix(-0.9, -0.2, rel), 0, 0);
        if (s === 3) { r.armR.rotation.set(mix(-0.4, -2.4, rel), 0, -0.3); fores[1]!.rotation.set(mix(-0.8, -0.1, rel), 0, 0); r.torso.rotation.x = -0.12 * rel; }
        else { r.armR.rotation.set(-0.3 - rel * 0.4, 0, -0.3 - rel * 0.3); fores[1]!.rotation.set(-0.5, 0, 0); }
        r.torso.rotation.y = mix(-0.2, 0.15, rel);
        shins[1]!.rotation.x = 0.2 * rel;
        bz = mix(0.1, 0.45, rel); by = 1.4; bx = 0.45;
      } else if (a.cast > 0) {
        r.armL.rotation.set(-1.9, 0, 0.3); r.armR.rotation.set(-1.6, 0, -0.5); fores[0]!.rotation.set(-0.3, 0, 0); fores[1]!.rotation.set(-0.4, 0, 0);
        by = 1.7; bz = 0.35;
      }
      // ---- REVISI v40: pose khusus wujud bayangan (Blink Backstab, Azure Threads, Blink Thrust, Obsidian Blue Atomic)
      let shFree = false, shBook = 0, shIdle = 0;
      if (SHS && shVis && hug <= 0) {
        const bl = SHS.blink, th = SHS.threads, sb = SHS.stab, at = SHS.atomic;
        if (at) {
          // pedang lurus diarahkan ke depan, kitab terbuka di samping, jubah berkibar lebar
          const k = sm(0, 0.8, at.t);
          r.armR.rotation.set(mix(r.armR.rotation.x, -PI / 2, k), 0, mix(r.armR.rotation.z, 0.02, k)); fores[1]!.rotation.set(mix(fores[1]!.rotation.x, -0.02, k), 0, 0);
          r.armL.rotation.set(-1.2, 0, 1.0); fores[0]!.rotation.set(-0.5, 0, 0);
          r.torso.rotation.set(-0.05, 0.1, 0); r.head.rotation.set(0.12, 0, 0);
          r.legL.rotation.set(-0.3, 0, 0.12); r.legR.rotation.set(0.25, 0, -0.12); shins[0]!.rotation.x = 0.3; shins[1]!.rotation.x = 0.35;
          r.body.position.y += 0.25 * k + Math.sin(t * 2) * 0.04;
          shFree = true; shBook = 2;
        } else if (bl && !bl.done) {
          // E: berjongkok rendah sesaat sebelum lenyap (kedipan)
          r.armR.rotation.set(0.6, 0, 0.8); fores[1]!.rotation.set(-0.4, 0, 0.3);
          r.armL.rotation.set(0.3, 0, 0.5); r.torso.rotation.set(0.5, -0.3, 0);
          r.legL.rotation.set(-0.8, 0, 0.1); r.legR.rotation.set(0.6, 0, -0.1); shins[0]!.rotation.x = 0.9; shins[1]!.rotation.x = 0.6;
          r.body.position.y -= 0.22;
          shFree = true;
        } else if (bl && bl.done) {
          // E: tebasan punggung — ayunan diagonal besar dari atas bahu menyapu ke bawah
          const k = sm(0, 0.18, bl.t - FIRMAN_SHADOW_BLINK);
          r.armR.rotation.set(mix(-2.8, -0.4, k), 0, mix(0.2, 0.9, k)); fores[1]!.rotation.set(mix(-0.6, -0.2, k), 0, 0.4);
          r.armL.rotation.set(mix(-0.8, 0.2, k), 0, 0.9); fores[0]!.rotation.set(-0.4, 0, 0);
          r.torso.rotation.set(mix(-0.2, 0.45, k), mix(0.6, -0.5, k), 0);
          r.legL.rotation.x = -0.7; r.legR.rotation.x = 0.55; shins[0]!.rotation.x = 0.7; shins[1]!.rotation.x = 0.5;
          r.body.position.y -= 0.14 * k;
          shFree = true;
        } else if (sb && sb.t < 0.22) {
          // R: tusukan bayangan — lengan lurus menghunjam ke depan, kuda-kuda menerjang
          const k = sm(0, 0.08, sb.t);
          r.armR.rotation.set(mix(-0.4, -1.55, k), 0, 0.15); fores[1]!.rotation.set(mix(-1.4, -0.05, k), 0, 0.1);
          r.armL.rotation.set(0.5, 0, 0.7); fores[0]!.rotation.set(-0.3, 0, 0);
          r.torso.rotation.set(0.32, -0.35, 0); r.head.rotation.x = -0.15;
          r.legL.rotation.x = -1.0; shins[0]!.rotation.x = 0.85; r.legR.rotation.x = 0.8; shins[1]!.rotation.x = 0.3;
          r.body.position.y -= 0.2;
          shFree = true;
        } else if (th && th.t < 0.8) {
          // Q: Kitab Vanitas diangkat, tangan kanan direntangkan — benang-benang melesat
          r.armL.rotation.set(-2.5, 0, 0.3); fores[0]!.rotation.set(-0.25, 0, 0);
          r.armR.rotation.set(-1.4, 0, -0.6); fores[1]!.rotation.set(-0.2, 0, 0);
          r.head.rotation.x = -0.15; r.torso.rotation.x = -0.1;
          shFree = true; shBook = 3;
        } else if (a.k < 0 && !sb && !jet && !grim) {
          // REVISI v42 — sikap SIAGA wujud bayangan (seperti ilustrasi): pedang hitam dipegang SATU tangan di samping,
          //  bilah menunjuk serong ke bawah-depan; tangan kiri terangkat memegang Kitab Vanitas berantai biru.
          const br = Math.sin(t * 1.6) * 0.03, walk = Math.min(1, mv * 1.5);
          r.armR.rotation.set(-0.12 + sw * 0.35 * walk + br * 0.5, 0, -0.32 - 0.05 * walk); fores[1]!.rotation.set(-0.42 - 0.15 * walk, 0, -0.1);
          r.armL.rotation.set(mix(-0.75, -0.35 - sw * 0.2, walk), 0, mix(0.55, 0.3, walk)); fores[0]!.rotation.set(mix(-1.05, -0.9, walk) + br, 0, mix(-0.15, -0.1, walk));
          r.head.rotation.x += 0.05;
          shFree = true; shBook = 4; shIdle = 1;
          if (SHS.odT > 0) {
            // REVISI v48 — SABIT DIPANGGUL di bahu kanan seperti memikul cangkul: lengan kanan menekuk, gagang di atas
            //  bahu condong ke belakang, bilah menggantung ke BAWAH di belakang punggung (tidak menyentuh tanah/tubuh)
            r.armR.rotation.set(-0.95 + sw * 0.06 * walk + br * 0.3, 0, -0.12); fores[1]!.rotation.set(-1.45, 0, 0.12);
            r.torso.rotation.x -= 0.04;
            shIdle = 2;
          }
        }
      }
      // pedang siaga: bilah diputar menunjuk serong ke bawah-depan (bukan teracung di depan wajah)
      shDown += ((shIdle ? 1 : 0) - shDown) * (1 - Math.exp(-12 * Math.max(a.dt, 1 / 240)));
      // ---- REVISI v47: SENJATA SLIME BERUBAH — tiap jurus memilih senjatanya; senjata lama meleleh masuk ke kepalan
      //  (skala memendek ke genggaman), gumpalan slime menggelembung di tangan, lalu senjata baru MENGALIR keluar
      //  dengan sedikit pantulan elastis. Diam ±0,9 dtk → kembali ke pedang (sikap siaga).
      {
        const dt = Math.max(a.dt, 1 / 240);
        // REVISI v48: pedang biasa; SABIT hanya selama T Sovereign (aura auto-kritikal). Transisi slime lebih lambat & mulus:
        //  pedang meleleh masuk ke kepalan (~0,25 dtk) → gumpalan slime menggelembung → sabit mengalir keluar memanjang
        wWant = shOn && SHS && SHS.odT > 0 ? 1 : 0;
        let others = 0;
        for (let i = 0; i < 2; i++) {
          if (i === wWant) continue;
          wK[i] = Math.max(0, wK[i]! - dt * 4.2);
          others = Math.max(others, wK[i]!);
        }
        if (others < 0.35) wK[wWant] = Math.min(1, wK[wWant]! + dt * 3.4);
        let blob = 0;
        for (let i = 0; i < 2; i++) {
          const e = sm3(wK[i]!), W = WEAPONS[i]!;
          W.visible = e > 0.01;
          const wob = 1 + 0.12 * Math.sin(e * PI) * (i === wWant ? 1 : 0);
          W.scale.set(0.25 + 0.75 * e, Math.max(0.001, e * wob), 0.25 + 0.75 * e);
          blob = Math.max(blob, Math.sin(e * PI));
        }
        shBlob.visible = shVis && blob > 0.02;
        shBlob.scale.set(0.5 + blob * 1.2, 0.5 + blob * 1.5 + 0.15 * Math.sin(t * 17) * blob, 0.5 + blob * 1.2);
        if (shVis && blob > 0.3 && Math.random() < dt * 30) {
          r.root.updateMatrixWorld(); shBlob.getWorldPosition(_p);
          emit?.(10, _p.x, _p.y, _p.z, 1, 1.2, -6, 0.5, 0.12);
        }
        const aimT = a.k >= 0 && shOn ? poseAim : 0, twT = a.k >= 0 && shOn ? poseTw : 0;
        wAim += (aimT - wAim) * (1 - Math.exp(-22 * dt));
        wTw += (twT - wTw) * (1 - Math.exp(-22 * dt));
      }
      // siaga pedang: bilah serong ke bawah-depan · siaga sabit (shCarry): gagang di atas bahu, bilah menggantung ke bawah
      shCarry += ((shIdle === 2 ? 1 : 0) - shCarry) * (1 - Math.exp(-10 * Math.max(a.dt, 1 / 240)));
      const sd = shDown * (1 - shCarry);
      shIn.rotation.y = PI / 2 + wTw + PI * shCarry; wScythe.position.y = 0.35 * shCarry;
      shBlade.rotation.set(PI / 2 + 0.27 * PI * sd + wAim - 0.6 * shCarry, 0, -0.2 * sd);
      // ---- REVISI PENCABUTAN PEDANG: pedang diangkat tinggi ke langit (pilar air meledak), lalu diturunkan ke kuda-kuda
      const drawU = sword && !duo ? FIRMAN.sword.dur - st.swordT : 9;
      if (drawU < 0.85 && a.k < 0 && !jet && !grim && hug <= 0) {
        const up = sm(0, 0.3, drawU), dn = sm(0.5, 0.85, drawU), hi = up * (1 - dn);
        r.armR.rotation.set(mix(r.armR.rotation.x, -3.0, hi), 0, mix(r.armR.rotation.z, 0.12, hi)); fores[1]!.rotation.set(mix(fores[1]!.rotation.x, -0.15, hi), 0, mix(fores[1]!.rotation.z, 0.05, hi));
        r.armL.rotation.set(mix(r.armL.rotation.x, -0.9, hi), 0, mix(r.armL.rotation.z, 1.0, hi)); fores[0]!.rotation.set(mix(fores[0]!.rotation.x, -0.4, hi), 0, 0);
        r.torso.rotation.x = mix(r.torso.rotation.x, -0.22, hi); r.torso.rotation.y = mix(r.torso.rotation.y, -0.1, hi);
        r.head.rotation.x = mix(r.head.rotation.x, -0.35, hi);
        r.legL.rotation.x = mix(r.legL.rotation.x, -0.35, hi); r.legR.rotation.x = mix(r.legR.rotation.x, 0.3, hi); shins[0]!.rotation.x = mix(shins[0]!.rotation.x, 0.3, hi);
        r.body.position.y += 0.12 * Math.sin(Math.min(1, drawU / 0.6) * PI);
      }
      // ---- PELUKAN KEKASIH: memeluk pinggang Rukkhadevata, kepala menunduk ke arahnya
      if (hug > 0) {
        const hh = sm3(hug);
        r.armL.rotation.set(mix(r.armL.rotation.x, -1.05, hh), 0, mix(r.armL.rotation.z, -0.35, hh));
        r.armR.rotation.set(mix(r.armR.rotation.x, -1.05, hh), 0, mix(r.armR.rotation.z, 0.35, hh));
        fores[0]!.rotation.set(mix(fores[0]!.rotation.x, -0.35, hh), 0, mix(fores[0]!.rotation.z, -1.2, hh));
        fores[1]!.rotation.set(mix(fores[1]!.rotation.x, -0.35, hh), 0, mix(fores[1]!.rotation.z, 1.2, hh));
        r.head.rotation.set(mix(r.head.rotation.x, 0.3, hh), r.head.rotation.y * (1 - hh), mix(r.head.rotation.z, -0.1, hh));
        r.torso.rotation.x = mix(r.torso.rotation.x, 0.12, hh); r.torso.rotation.y *= 1 - hh;
        swordG.visible = false; open = 0; by = 1.0; bx = 0.5; bz = -0.1;
      }
      if (sword && hug <= 0) { open = 1.5; bx = 0.62; by = 1.62 + Math.sin(t * 1.6) * 0.07; bz = -0.38; brx = -0.1; }
      if (shBook === 1) { open = 1.5; bx = 0.12; by = 1.45; bz = 0.62; brx = -1.35; }
      else if (shBook === 2) { open = 1.5; bx = 0.75; by = 1.7 + Math.sin(t * 2) * 0.05; bz = 0.25; brx = -0.6; }
      else if (shBook === 3) { open = 1.5; bx = 0.28; by = 2.35; bz = 0.2; brx = -1.3; }
      else if (shBook === 4) { open = 1.5; bx = 0.52; by = 1.33 + Math.sin(t * 1.8) * 0.025 - Math.min(1, mv * 1.5) * 0.1; bz = 0.12; brx = -0.7; }
      book.visible = hug < 0.3;
      // haluskan (sendi mendekati target) — tebasan tetap tajam dengan respon lebih cepat saat menyerang
      const resp = 1 - Math.exp(-(a.k >= 0 || jet ? 32 : 13) * Math.max(a.dt, 1 / 240));
      joints.forEach((j, i) => {
        const p0 = prev[i]!;
        if (first) p0.copy(j.rotation);
        else if (j === r.body) { p0.copy(j.rotation); }
        else { p0.x += (j.rotation.x - p0.x) * resp; p0.y += (j.rotation.y - p0.y) * resp; p0.z += (j.rotation.z - p0.z) * resp; j.rotation.set(p0.x, p0.y, p0.z); }
      });
      first = false;
      // dua tangan memegang gagang pedang (IK lengan kiri)
      twoW += ((sword && hug <= 0 && !jet && !shFree ? 1 : 0) - twoW) * (1 - Math.exp(-14 * Math.max(a.dt, 1 / 240)));
      gripY = shOn ? mix(WGRIP[0]!, WGRIP[wWant]!, sm3(wK[wWant]!)) : null;
      twoHand(twoW);
      book.position.set(bx, by, bz);
      // REVISI v45: saat tertutup kitab diputar ¼ agar sampul depan menghadap depan; saat membuka putaran itu hilang
      //  bersamaan kedua sampul membentang ke KIRI & KANAN → halaman menghadap DEPAN (+Z kitab), tidak terbalik lagi
      const okY = bookK * bookK * (3 - 2 * bookK);
      // REVISI v50: kitab yang TERBUKA lebih menekuk ke depan (+0,38 rad) & sedikit maju — Firman biasa maupun Shadow
      bookIn.rotation.set(brx + 0.38 * okY, Math.sin(t * 0.8) * 0.15 * okY + (PI / 2) * (1 - okY), Math.sin(t * 1.1) * 0.08);
      book.position.z += 0.06 * okY;
      // REVISI v32 BUKU TERTUTUP: dulu kedua sampul berjajar datar (open = 0) sehingga buku TAMPAK TERBUKA terus.
      //  Kini sampul belakang terlipat 180° di balik sampul depan (buku biasa tertutup) dan baru membuka mulus saat Pedang Hitam
      bookK += ((open > 0.5 ? 1 : 0) - bookK) * (1 - Math.exp(-6 * Math.max(a.dt, 1 / 240)));
      const ok = bookK * bookK * (3 - 2 * bookK);
      // REVISI v45 BUKA SIMETRIS: kedua sampul bergerak bersamaan 90° ke arah berlawanan (kiri & kanan), sisi dalam
      //  bertulisan mantra menghadap depan; halaman ikut membentang dua arah lalu 2 halaman membalik bergantian
      const OPEN_V = 0.22;
      // REVISI v51: rantai biru melilit kitab mengembang mulus saat kitab terbuka & berputar mengalir
      {
        const ck = Math.max(0.001, ok);
        // (visibilitas tetap diatur daftar SHD = hanya wujud Shadow; saat kitab tertutup rantai menyusut habis)
        bookChain.scale.setScalar(ck < 0.02 ? 0.001 : 0.25 + 0.75 * ck);
        bookChainSpin.forEach((sp, i) => { sp.rotation.y = t * (i ? -0.9 : 0.75); });
      }
      coverR.rotation.y = PI / 2 + (PI / 2 - OPEN_V) * ok; coverR.position.set(0.02 * (1 - ok), 0, 0);
      coverL.rotation.y = -PI / 2 - (PI / 2 - OPEN_V) * ok; coverL.position.set(-0.02 * (1 - ok), 0, 0);
      pagesBlock.visible = ok < 0.3;
      pageG.forEach((pg, i) => {
        pg.visible = ok > 0.3;
        let th: number;
        if (i < 2) th = OPEN_V + 0.02 - i * 0.05;                       // tumpukan kanan
        else if (i < 4) th = PI - OPEN_V - 0.02 + (i - 2) * 0.05;        // tumpukan kiri
        else { const u = (t * 0.55 + (i - 4) * 0.5) % 1, e = u * u * (3 - 2 * u); th = OPEN_V - e * PI; } // membalik lewat depan
        th += Math.sin(t * 3 + i * 1.7) * 0.03;
        const closed = PI / 2;
        pg.rotation.y = closed + (th - closed) * ok;
        pg.position.set(0, 0, 0);
      });
      bookGlow.material.opacity = bookK * (0.35 + Math.sin(t * 5) * 0.1);
      const darkOn = sword && hug <= 0 ? 1 : 0;
      bookDark.material.opacity = darkOn * (0.55 + Math.sin(t * 4) * 0.1); bookDark.scale.setScalar(1.1 + Math.sin(t * 3) * 0.12);
      bookBlue.material.opacity = darkOn * (0.5 + Math.sin(t * 6) * 0.15); bookBlue.scale.setScalar(1.3 + Math.sin(t * 5) * 0.15);
      // aura hitam-biru menyala di sekitar tubuh (mode pedang) / megah saat ulti water jet
      // REVISI v41: wujud bayangan → aura tubuh digambar shadowFx (di BELAKANG tubuh, tidak menutupi model)
      const auraK = shVis ? 0 : sword && hug <= 0 ? 1 : jet ? 0.8 : 0;
      smoke.forEach((sp, i) => {
        const u = (t * 0.55 + i / smoke.length) % 1, a2 = i * 2.4 + t * 0.7;
        sp.position.set(Math.sin(a2) * (0.32 + u * 0.15), 0.25 + u * 1.9, Math.cos(a2) * (0.28 + u * 0.12) - 0.05);
        sp.scale.setScalar((0.55 + u * 0.6) * (jet ? 1.4 : 1));
        sp.material.opacity = auraK * 0.42 * Math.sin(u * PI);
      });
      flames.forEach((sp, i) => {
        const u = (t * 0.9 + i / flames.length) % 1, a2 = i * 1.9 - t * 1.4;
        sp.position.set(Math.sin(a2) * 0.38, 0.2 + u * 2.0, Math.cos(a2) * 0.34);
        sp.scale.setScalar((0.45 + (1 - u) * 0.4) * (jet ? 1.5 : 1));
        sp.material.opacity = auraK * 0.75 * Math.sin(u * PI);
      });
      // mantel & pita berkibar mengikuti gerak / ayunan pedang
      swingT = a.k >= 0 ? Math.min(1, swingT + a.dt * 6) : Math.max(0, swingT - a.dt * 2);
      const flap = Math.sin(t * 1.5) * 0.05 + Math.sin(t * 3.1 + ph) * 0.04 * mv;
      // REVISI v47: rok jas — panel depan ikut kaki yang MAJU, panel belakang ikut kaki yang MUNDUR (+ kibaran saat
      //  berlari/menebas); sedikit mekar ke samping saat kuda-kuda lebar → kain tidak pernah tertembus paha
      {
        const kick = 0.85;
        for (const [cg, leg, front, sd] of [[coatFL, r.legL, true, 1], [coatFR, r.legR, true, -1], [coatBL, r.legL, false, 1], [coatBR, r.legR, false, -1]] as const) {
          const lx = leg.rotation.x, lz = leg.rotation.z;
          const rx = front ? Math.min(0, lx) * kick - 0.03 - mv * 0.04 - swingT * 0.04 : Math.max(0, lx) * kick + 0.05 + mv * 0.22 + flap * 0.6 + swingT * 0.12 + (jet ? 0.2 : 0);
          cg.rotation.set(rx, 0, sd * (Math.max(0, sd * lz) * 0.9 + 0.02 + mv * 0.03));
        }
      }
      // REVISI v41: jubah kain utuh — miring sedikit saja (panel depan tidak menembus kaki), sisanya kibaran per-vertex
      sCape.rotation.set(0.03 + mv * 0.07 + flap * 0.25 + swingT * 0.05, 0, Math.sin(t * 0.9) * 0.02 - sw * 0.03); sCapeL.rotation.set(0.04 + mv * 0.35 + flap * 0.8 + swingT * 0.22, 0, 0.05 + mv * 0.08 + swingT * 0.1); sCapeR.rotation.set(sCapeL.rotation.x, 0, -sCapeL.rotation.z);
      if (shVis) coat.update(t, mv, swingT, SHS?.atomic ? 1 : SHS && SHS.odT > 0 ? 0.45 : 0);
      sash.rotation.set(0.04 + mv * 0.3 + Math.sin(t * 2.3) * 0.06 + swingT * 0.2, 0, 0.06 + Math.abs(Math.sin(t * 1.6)) * 0.08);
      aura.material.opacity = sword ? 0.18 : grim ? 0.22 : jet ? 0.3 : 0;
      // REVISI v46 — PIJAK TANAH (bug Firman tenggelam, normal & Shadow): pose jongkok/serang/idle menurunkan badan tanpa
      //  menekuk kaki cukup → sol sepatu masuk ke tanah. Setelah semua pose dihitung, ukur titik tumit & ujung sepatu
      //  terendah (ruang lokal root) dan angkat badan seperlunya. Hanya MENDORONG KE ATAS, tidak pernah menarik ke bawah,
      //  jadi lompat/terbang/melayang Shadow tetap utuh.
      r.root.updateMatrixWorld(true);
      FM_INV.copy(r.root.matrixWorld).invert();
      let sole = 1e9;
      for (const sn of shins) for (const zz of FM_SOLE_Z) { FM_V.set(0, shVis ? FM_SOLE_Y_SH : FM_SOLE_Y, zz).applyMatrix4(sn.matrixWorld).applyMatrix4(FM_INV); if (FM_V.y < sole) sole = FM_V.y; }
      if (sole < 0) { r.body.position.y -= sole; r.root.updateMatrixWorld(true); }
      const P = r.root.position, yw = r.root.rotation.y;
      if (open > 0.6 && Math.random() < 0.35) emit(10, P.x + Math.sin(yw) * 0.4 + (Math.random() - 0.5) * 0.4, P.y + by, P.z + Math.cos(yw) * 0.4, 1, 0.6, -0.4, 0.8, 0.1);
      if (sword && Math.random() < 0.4) emit(Math.random() < 0.5 ? 2 : 10, P.x + (Math.random() - 0.5) * 1.2, P.y + 0.4 + Math.random() * 1.4, P.z + (Math.random() - 0.5) * 1.2, 1, 0.5, 0.6, 0.7, 0.12);
    },
  };
}

// ================================================================ HERO BARU: Xbalaque — Penguasa Api Purba (Pyro)
// Pria suku Natlan berotot, kulit sawo matang gelap, rambut merah ke jingga berantakan + kepang manik emas, mata amber.
// Dada terbuka dengan TATO SUKU merah & lambang matahari emas, kerah & pelindung bahu emas, lengan baju hitam berbalut gelang emas,
// celana biru tua bermotif, kain cawat merah-putih bermotif geometris. Saat Aura Api Purba: tato & rambut MENYALA + api di tubuh.
function xbalaque(): HeroView {
  const r = makeRig(1.12);
  r.head.position.y = 0.655;
  r.head.scale.setScalar(0.9);
  const SKIN = 0xa86a44, SKIN2 = 0x8a5232, HAIR = 0xc8341a, HAIR2 = 0xe8601e, TIP = 0xffa040, EYE = 0xffa21a;
  const SLEEVE = 0x1a1c2a, GOLD = 0xe8b84a, GOLD2 = 0xb8862e, PANTS = 0x1d2a4a, STRIPE = 0x6aa8e0, RED = 0xb8241c, CLOTH = 0xefe6d6, TAT = 0xa8140e, TATG = 0xffc040;
  const J = animeBody(r, { skin: SKIN, top: SKIN, arm: SLEEVE, hand: SKIN, leg: PANTS, boot: SKIN2, w: 1.12, jointed: true });
  const fores = J.fore, shins = J.shin;
  // ===== dada & perut berotot (otot dada, perut kotak-kotak) di atas lathe torso
  const W = 1.12;
  const prof: [number, number][] = [[0.112, -0.02], [0.112, 0.08], [0.125 * W, 0.2], [0.145 * W, 0.32], [0.148 * W, 0.4], [0.125 * W, 0.45]];
  const rad = (y: number) => { for (let i = 1; i < prof.length; i++) { const [r1, y1] = prof[i]!, [r0, y0] = prof[i - 1]!; if (y <= y1) return r0 + (r1 - r0) * ((y - y0) / (y1 - y0)); } return prof[prof.length - 1]![0]; };
  const sz = (x: number, y: number, d = 0.004) => Math.sqrt(Math.max(0, rad(y) ** 2 - x * x)) * 0.7 + d;
  const tp = new PB();
  for (const sd of [-1, 1]) {
    tp.add(sph(0.075, 18, 14), SKIN, [sd * 0.07, 0.34, sz(sd * 0.07, 0.34, -0.035)], Z, [1.15, 0.72, 0.5]);
    for (let i = 0; i < 3; i++) tp.add(sph(0.032, 12, 10), SKIN, [sd * 0.035, 0.2 - i * 0.065, sz(sd * 0.035, 0.2 - i * 0.065, -0.018)], Z, [1.1, 0.85, 0.5]);
  }
  // kerah emas lebar + kalung manik
  tp.add(lathe([[0.085, 0.5], [0.13, 0.47], [0.175, 0.43], [0.19, 0.405]], 40), GOLD, Z, Z, [1, 1, 0.82])
    .add(lathe([[0.19, 0.4], [0.186, 0.39], [0.14, 0.4]], 40), GOLD2, Z, Z, [1, 1, 0.82]);
  for (let i = 0; i < 13; i++) { const a = -1.3 + (i / 12) * 2.6; tp.add(oct(0.012), i % 2 ? RED : 0x2a8ad8, [Math.sin(a) * 0.155, 0.415, Math.cos(a) * 0.155 * 0.82 + 0.008], Z, 1, i % 2 ? "lit" : "glow"); }
  // pelindung bahu emas (kiri besar berlapis, kanan lebih kecil)
  tp.add(sph(0.1, 20, 14), GOLD, [0.2, 0.43, 0], Z, [1.25, 0.55, 1.1]).add(sph(0.085, 18, 12), GOLD2, [0.24, 0.39, 0], Z, [1.2, 0.45, 1.05])
    .add(oct(0.02), 0x2a8ad8, [0.24, 0.46, 0.07], Z, 1, "glow")
    .add(sph(0.075, 18, 12), GOLD, [-0.2, 0.44, 0], Z, [1.1, 0.45, 1.0]);
  // sabuk putih-emas
  tp.add(lathe([[0.122, -0.02], [0.124, 0.03], [0.12, 0.07]], 36), CLOTH, Z, Z, [1, 1, 0.74])
    .add(tor(0.124, 0.009, TAU, 36), GOLD, [0, 0.03, 0], [PI / 2, 0, 0], [1, 0.74, 1])
    .add(plate([[0, 0.045], [0.04, 0], [0, -0.045], [-0.04, 0]], 0.012, 0.004), GOLD, [0, 0.025, 0.095])
    .add(gem(0.012, 0.03), RED, [0, 0.025, 0.104], Z, 1, "glow");
  tp.build(r.torso);
  // ===== TATO SUKU: versi biasa (merah tua) & versi MENYALA (emas-jingga, tampil saat Aura Api)
  const tatLines: V3[][] = [];
  const onSkin = (pts: [number, number][]): V3[] => pts.map(([x, y]) => [x, y, sz(x, y, 0.006)] as V3);
  for (const sd of [-1, 1]) {
    tatLines.push(onSkin([[sd * 0.03, 0.375], [sd * 0.08, 0.385], [sd * 0.125, 0.36], [sd * 0.14, 0.3]]));
    tatLines.push(onSkin([[sd * 0.15, 0.42], [sd * 0.09, 0.32], [sd * 0.03, 0.26]]));
    for (const y of [0.17, 0.105, 0.04]) tatLines.push(onSkin([[sd * 0.085, y + 0.035], [sd * 0.035, y + 0.005], [0, y]]));
    tatLines.push(onSkin([[sd * 0.13, 0.25], [sd * 0.105, 0.2], [sd * 0.13, 0.15], [sd * 0.105, 0.1], [sd * 0.125, 0.05]]));
  }
  const tat = new PB(), tatG = new PB();
  for (const l of tatLines) { tat.add(taper(l, 0.006, 0.004, 16, 5), TAT); tatG.add(taper(l, 0.008, 0.005, 16, 5), TATG, Z, Z, 1, "glow"); }
  // lambang matahari di tulang dada
  const sunY = 0.29, sunZ = sz(0, 0.29, 0.008);
  tat.add(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 20).rotateX(PI / 2), GOLD, [0, sunY, sunZ], Z, 1, "glow");
  tatG.add(new THREE.CylinderGeometry(0.036, 0.036, 0.008, 20).rotateX(PI / 2), 0xfff0a0, [0, sunY, sunZ + 0.002], Z, 1, "glow");
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; tat.add(box(0.008, 0.03, 0.004), GOLD, [Math.sin(a) * 0.05, sunY + Math.cos(a) * 0.05, sunZ], [0, 0, -a], 1, "glow"); tatG.add(box(0.012, 0.04, 0.006), TATG, [Math.sin(a) * 0.055, sunY + Math.cos(a) * 0.055, sunZ + 0.002], [0, 0, -a], 1, "glow"); }
  // tato punggung
  for (const sd of [-1, 1]) for (const y of [0.36, 0.26, 0.16]) {
    const l: V3[] = [[sd * 0.02, y, -sz(0.02, y, 0.006)], [sd * 0.08, y + 0.03, -sz(0.08, y + 0.03, 0.006)], [sd * 0.13, y - 0.01, -sz(0.13, y - 0.01, 0.006)]];
    tat.add(taper(l, 0.006, 0.004, 12, 5), TAT); tatG.add(taper(l, 0.008, 0.005, 12, 5), TATG, Z, Z, 1, "glow");
  }
  tat.build(r.torso);
  const tatGlow = tatG.build(r.torso); tatGlow.visible = false;
  // ===== lengan: lengan baju hitam + gelang emas & balutan tangan
  for (const [i, arm] of [[0, r.armL], [1, r.armR]] as const) {
    new PB().add(tor(0.05, 0.01, TAU, 18), GOLD, [0, -0.25, 0], [PI / 2, 0, 0]).build(arm);
    new PB().add(new THREE.CylinderGeometry(0.046, 0.042, 0.08, 16), GOLD, [0, -0.2, 0]).add(tor(0.046, 0.006, TAU, 16), RED, [0, -0.2, 0], [PI / 2, 0, 0])
      .add(oct(0.012), 0x2a8ad8, [0, -0.2, 0.046], Z, 1, "glow")
      .add(new THREE.CylinderGeometry(0.038, 0.04, 0.06, 14), CLOTH, [0, -0.27, 0])
      .build(fores[i]!);
  }
  // api di kepalan (tampil saat menyerang / aura)
  const fistFire = [0, 1].map((i) => { const s = glowSprite(0xff8a2a, 0.55, 0); s.position.set(0, -0.32, 0.01); fores[i]!.add(s); return s; });
  // ===== celana biru tua bermotif + balutan betis + sandal
  for (const [i, leg] of [[0, r.legL], [1, r.legR]] as const) {
    const lp = new PB();
    for (let k = 0; k < 4; k++) lp.add(tor(0.072, 0.004, TAU, 18), STRIPE, [0, -0.08 - k * 0.09, 0], [PI / 2, 0, 0]);
    lp.build(leg);
    new PB().add(new THREE.CylinderGeometry(0.052, 0.046, 0.14, 14), CLOTH, [0, -0.32, -0.006]).add(tor(0.05, 0.005, TAU, 14), GOLD, [0, -0.25, -0.006], [PI / 2, 0, 0])
      .add(box(0.11, 0.012, 0.16), 0x4a2a18, [0, -0.47, 0.025]).build(shins[i]!);
  }
  // ===== kain cawat merah-putih bermotif (depan & belakang) — berayun
  const flapF = grp(r.hips, 0, -0.02, 0.1), flapB = grp(r.hips, 0, -0.02, -0.1);
  for (const [fg, sd] of [[flapF, 1], [flapB, -1]] as const) {
    const fp = new PB().add(cloth(0.15, 0.12, 0.42, 0.01, 0.03, 6, 10), RED, [0, 0, sd * 0.002]);
    for (let k = 0; k < 4; k++) fp.add(box(0.12 - k * 0.006, 0.02, 0.016), CLOTH, [0, -0.07 - k * 0.09, sd * 0.004]);
    for (let k = 0; k < 4; k++) fp.add(plate([[0, 0.02], [0.02, 0], [0, -0.02], [-0.02, 0]], 0.018, 0), GOLD, [0, -0.115 - k * 0.09, sd * 0.006]);
    fp.add(box(0.13, 0.01, 0.016), GOLD, [0, -0.41, sd * 0.004]);
    fp.build(fg);
    if (sd < 0) fg.rotation.y = PI;
  }
  // ===== kepala: rambut merah-jingga berantakan + kepang manik emas
  const hd = animeSkull(new PB(), SKIN, false, 1.05);
  hd.add(sph(0.163, 34, 24), HAIR, [0, 0.045, -0.025], Z, [1.03, 0.93, 1.05]);
  // geometri rambut dipakai dua kali: biasa & versi MENYALA
  const hairPts: { pts: V3[]; r0: number; c: number }[] = [];
  const lock = (pts: V3[], r0: number, c = HAIR) => hairPts.push({ pts, r0, c });
  for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.034, j = R(i + 7) * 0.04; lock([[x * 0.8, 0.17, 0.08], [x * 1.1, 0.13, 0.15], [x * 1.3 + (i % 2 ? 0.02 : -0.02), 0.05 - j, 0.172]], 0.03, i % 3 ? HAIR : HAIR2); }
  for (const sd of [-1, 1]) {
    lock([[sd * 0.13, 0.09, 0.05], [sd * 0.18, 0.0, 0.07], [sd * 0.17, -0.09, 0.06]], 0.032, HAIR2);
    lock([[sd * 0.15, 0.05, -0.03], [sd * 0.2, -0.04, -0.04], [sd * 0.19, -0.15, -0.05]], 0.03);
  }
  // pucuk-pucuk mencuat ke atas-belakang (rambut liar seperti api)
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU, rr = 0.11, h0 = 0.14 + R(i) * 0.03;
    lock([[Math.sin(a) * rr * 0.5, 0.17, Math.cos(a) * rr * 0.5 - 0.03], [Math.sin(a) * rr * 1.2, h0 + 0.06, Math.cos(a) * rr * 1.2 - 0.06], [Math.sin(a) * rr * 1.8, h0 + 0.02 + R(i + 3) * 0.06, Math.cos(a) * rr * 1.8 - 0.13]], 0.034, i % 2 ? HAIR2 : HAIR);
  }
  for (let i = 0; i < 9; i++) { const a = PI + (i - 4) * 0.32; lock([[Math.sin(a) * 0.12, 0.06, Math.cos(a) * 0.12 - 0.03], [Math.sin(a) * 0.17, -0.07, Math.cos(a) * 0.17 - 0.06], [Math.sin(a) * 0.16 + (R(i) - 0.5) * 0.06, -0.22 - R(i + 2) * 0.06, Math.cos(a) * 0.15 - 0.09]], 0.036, i % 2 ? HAIR : HAIR2); }
  lock([[-0.02, 0.2, 0.05], [0.03, 0.31, 0.03], [0.09, 0.3, -0.02]], 0.014, HAIR2);   // ahoge
  for (const h of hairPts) hd.add(taper(h.pts, h.r0, 0.004, 16, 9), h.c);
  // ujung rambut jingga terang
  for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.034 * 1.3; hd.add(sph(0.009, 6, 5), TIP, [x, 0.05 - R(i + 7) * 0.04 + 0.01, 0.17], Z, 1); }
  // kepang manik emas di sisi kiri wajah
  for (let k = 0; k < 6; k++) hd.add(sph(0.018, 10, 8), k % 2 ? HAIR2 : HAIR, [0.16, -0.05 - k * 0.035, 0.05 - k * 0.004], Z, [1, 1.2, 1]);
  hd.add(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 12), GOLD, [0.16, -0.27, 0.03]).add(oct(0.012), 0x2a8ad8, [0.16, -0.3, 0.03], Z, 1, "glow");
  // ornamen emas di rambut + anting biru
  hd.add(plate([[0, 0.03], [0.03, 0], [0, -0.03], [-0.03, 0]], 0.01, 0.003), GOLD, [-0.12, 0.13, 0.1], [0, -0.6, 0]).add(gem(0.008, 0.03), 0x2a8ad8, [-0.153, -0.1, 0.0], Z, 1, "glow");
  // tato wajah: garis merah di bawah mata
  for (const sd of [-1, 1]) { const x = sd * 0.062, y = -0.04; hd.add(box(0.03, 0.006, 0.006), TAT, [x, y, Math.sqrt(Math.max(0, 0.155 ** 2 - x * x - y * y)) * 0.985 + 0.002], [0, sd * 0.38, sd * 0.3]); }
  hd.build(r.head);
  const hg = new PB();
  for (const h of hairPts) hg.add(taper(h.pts.map(([x, y, z]) => [x * 1.04, y * 1.04 + 0.004, z * 1.04] as V3), h.r0 * 1.08, 0.006, 16, 7), h.c === HAIR ? 0xff6a1a : 0xffb040, Z, Z, 1, "glow");
  const hairGlow = hg.build(r.head); hairGlow.visible = false;
  buildFace(animeFace(new PB(), { eye: EYE, eye2: 0xffe08a, iris3: 0x8a3a06, irisGlow: true, lash: 0x2a120a, brow: HAIR, sharp: 0.5, lip: 0x8a4a36, shade: SKIN2, pupil: 0x2a0a02 }), r.head);
  // aura api tubuh (sprite)
  const auraS = Array.from({ length: 10 }, () => { const s = glowSprite(0xff6a1a, 0.7, 0); r.body.add(s); return s; });
  const headFire = glowSprite(0xffa040, 1.1, 0); headFire.position.set(0, 1.9, -0.05); r.body.add(headFire);
  // ===== animasi
  const joints: THREE.Object3D[] = [r.armL, r.armR, r.torso, r.head, r.legL, r.legR, r.hips, fores[0]!, fores[1]!, shins[0]!, shins[1]!];
  const prev = joints.map((j) => j.rotation.clone());
  let first = true;
  return {
    root: r.root,
    update(g, a, emit) {
      const t = a.t, X = g.xbal, mv = a.mv, aura = X.auraT > 0, still = 1 - Math.min(1, mv * 2.5);
      const ph = a.walk, sw = Math.sin(ph) * mv, bob = Math.abs(Math.cos(ph)) * mv;
      // ---- kuda-kuda BOXING: kaki kiri di depan, kepalan melindungi dagu, badan memantul ringan
      const bounce = Math.sin(t * 6) * 0.025 * still;
      r.legL.rotation.set(sw * 0.75 - 0.28 * still, 0, 0.06); r.legR.rotation.set(-sw * 0.75 + 0.22 * still, 0, -0.06);
      shins[0]!.rotation.set(mv * (0.15 + 0.8 * Math.max(0, Math.sin(ph + 1.4))) + 0.3 * still, 0, 0);
      shins[1]!.rotation.set(mv * (0.15 + 0.8 * Math.max(0, Math.sin(ph + 1.4 + PI))) + 0.35 * still, 0, 0);
      r.hips.rotation.set(0, sw * 0.18 + 0.3 * still, 0);
      r.torso.rotation.set(0.12 + mv * 0.15, -sw * 0.2 - 0.12 * still, 0);
      r.armL.rotation.set(-1.0 - mv * 0.15, 0, 0.32); fores[0]!.rotation.set(-1.95, 0, -0.25);
      r.armR.rotation.set(-0.8 - mv * 0.1, 0, -0.38); fores[1]!.rotation.set(-2.15, 0, 0.3);
      r.head.rotation.set(0.08 - mv * 0.05, -0.28 * still + sw * 0.1, 0);
      r.body.position.set(0, bounce + bob * 0.06 - mv * 0.03 - 0.06 * still, 0);
      r.body.rotation.set(0, 0, 0);
      let fireK = aura ? 0.6 : 0;
      const k = a.k;
      // gerak lengan pukulan: lurus ke depan dari kuda-kuda
      const punch = (arm: THREE.Object3D, fore: THREE.Object3D, side: number, u: number, hook = 0, up = 0) => {
        arm.rotation.set(mix(arm.rotation.x, -1.55 - up * 0.9, u), 0, mix(arm.rotation.z, side * (0.05 + hook * 1.1), u));
        fore.rotation.set(mix(fore.rotation.x, -0.08 - hook * 1.3 - up * 0.9, u), 0, mix(fore.rotation.z, 0, u));
      };
      const B = X.beam, K = X.kick, M = X.meteor;
      if (M) {
        const Q = XBAL.q, t1 = Q.crouch, t2 = t1 + Q.rise, t3 = t2 + Q.apex, t4 = t3 + Q.dive, mt = M.t;
        fireK = 1.4;
        if (mt < t1) {
          const u = sm(0, t1, mt);
          r.legL.rotation.set(-1.2 * u, 0, 0.3); r.legR.rotation.set(-0.9 * u, 0, -0.3); shins[0]!.rotation.x = 1.8 * u; shins[1]!.rotation.x = 1.7 * u;
          r.torso.rotation.set(0.55 * u, 0, 0); r.armL.rotation.set(0.6 * u, 0, 0.5); r.armR.rotation.set(0.6 * u, 0, -0.5); fores[0]!.rotation.x = -0.6; fores[1]!.rotation.x = -0.6;
          r.body.position.y -= 0.35 * u; r.head.rotation.x = -0.3 * u;
        } else if (mt < t2) {
          r.legL.rotation.set(0.1, 0, 0.05); r.legR.rotation.set(0.15, 0, -0.05); shins[0]!.rotation.x = 0.1; shins[1]!.rotation.x = 0.2;
          r.armL.rotation.set(0.5, 0, 0.35); r.armR.rotation.set(0.5, 0, -0.35); fores[0]!.rotation.x = -0.2; fores[1]!.rotation.x = -0.2;
          r.torso.rotation.set(-0.1, 0, 0); r.head.rotation.x = -0.4;
        } else if (mt < t3) {
          const u = sm(t2, t3, mt);
          // puncak di luar angkasa: tangan terentang lalu meringkuk mengumpulkan api
          r.armL.rotation.set(mix(-0.3, -1.2, u), 0, mix(1.5, 0.6, u)); r.armR.rotation.set(mix(-0.3, -1.2, u), 0, mix(-1.5, -0.6, u));
          fores[0]!.rotation.x = mix(-0.2, -1.8, u); fores[1]!.rotation.x = mix(-0.2, -1.8, u);
          r.legL.rotation.set(mix(0, -1.3, u), 0, 0.1); shins[0]!.rotation.x = mix(0.1, 2.0, u); r.legR.rotation.set(mix(0, -0.6, u), 0, -0.1); shins[1]!.rotation.x = mix(0.1, 1.2, u);
          r.torso.rotation.x = mix(-0.3, 0.3, u); r.head.rotation.x = mix(-0.5, 0.4, u);
          r.body.rotation.x = mix(0, 0.5, u);
        } else {
          // tendangan meteor menukik: kaki kanan lurus menghujam ke bawah
          r.body.rotation.x = -0.35; r.legR.rotation.set(-1.0, 0, -0.05); shins[1]!.rotation.x = 0.05;
          r.legL.rotation.set(-1.5, 0, 0.15); shins[0]!.rotation.x = 2.1;
          r.armL.rotation.set(-0.4, 0, 1.2); r.armR.rotation.set(-0.4, 0, -1.2); fores[0]!.rotation.x = -0.6; fores[1]!.rotation.x = -0.6;
          r.torso.rotation.set(0.35, 0, 0); r.head.rotation.x = 0.55;
          if (mt >= t4) { const u = sm(t4, t4 + 0.5, mt); r.body.rotation.x = -0.35 * (1 - u); r.legR.rotation.x = mix(-1.0, -0.8, u); r.legL.rotation.x = mix(-1.5, 0.4, u); shins[0]!.rotation.x = mix(2.1, 1.2, u); r.body.position.y -= 0.35 * (1 - u); }
        }
      } else if (K) {
        const T = XBAL.t, kt = K.t, t1 = T.rise, t2 = t1 + T.hang;
        fireK = 1;
        if (kt < t2) {
          const u = sm(0, t1, kt);
          r.legL.rotation.set(-1.4 * u, 0, 0.1); shins[0]!.rotation.x = 2.0 * u; r.legR.rotation.set(-1.1 * u, 0, -0.1); shins[1]!.rotation.x = 1.9 * u;
          r.armL.rotation.set(-2.4 * u, 0, 0.5); r.armR.rotation.set(-2.4 * u, 0, -0.5); fores[0]!.rotation.x = -0.4; fores[1]!.rotation.x = -0.4;
          r.body.rotation.x = 0.3 * sm(t1, t2, kt); r.torso.rotation.x = 0.3;
        } else {
          r.body.rotation.x = -0.45; r.legR.rotation.set(-1.15, 0, 0); shins[1]!.rotation.x = 0.05; r.legL.rotation.set(-1.5, 0, 0.2); shins[0]!.rotation.x = 2.0;
          r.armL.rotation.set(0.6, 0, 0.9); r.armR.rotation.set(0.6, 0, -0.9); r.torso.rotation.x = 0.4; r.head.rotation.x = 0.5;
        }
      } else if (B) {
        const R2 = XBAL.r, c = sm(0, R2.charge, B.t);
        fireK = 1.2;
        // telapak menyatu: tarik ke pinggang (mengisi) → dorong lurus ke depan (tembak)
        const fire = B.t >= R2.charge ? 1 : 0;
        r.armL.rotation.set(mix(0.2, -1.5, fire), 0, mix(0.2, -0.28, fire)); r.armR.rotation.set(mix(0.2, -1.5, fire), 0, mix(-0.2, 0.28, fire));
        fores[0]!.rotation.set(mix(-1.4, -0.08, fire), 0, 0); fores[1]!.rotation.set(mix(-1.4, -0.08, fire), 0, 0);
        r.hips.rotation.y = mix(0.5 * c, 0, fire); r.torso.rotation.set(0.15, mix(-0.6 * c, 0, fire), 0);
        r.legL.rotation.set(-0.6, 0, 0.25); r.legR.rotation.set(0.5, 0, -0.25); shins[0]!.rotation.x = 0.7; shins[1]!.rotation.x = 0.35;
        r.body.position.y -= 0.12;
      } else if (k >= 0) {
        const s = a.step, hit = Math.sin(Math.min(1, k * 1.7) * PI), cut = sm(0.1, 0.45, k);
        fireK = Math.max(fireK, 0.6 + hit * 0.8);
        if (!aura) {
          if (s === 0) { punch(r.armL, fores[0]!, 1, hit); r.torso.rotation.y += 0.25 * hit; }
          else if (s === 1) { punch(r.armR, fores[1]!, -1, hit); r.torso.rotation.y -= 0.55 * hit; r.hips.rotation.y -= 0.35 * hit; r.legR.rotation.x += 0.2 * hit; }
          else if (s === 2) { punch(r.armL, fores[0]!, 1, hit, 1); r.torso.rotation.y -= 0.7 * hit; r.hips.rotation.y -= 0.3 * hit; }
          else { punch(r.armR, fores[1]!, -1, hit, 0.2, 0.9 * cut); r.torso.rotation.x -= 0.3 * hit; r.body.position.y += 0.18 * hit; shins[0]!.rotation.x *= 1 - hit; shins[1]!.rotation.x *= 1 - hit; }
        } else {
          // 7 jurus Aura Api
          if (s === 0) { const l = k < 0.5, h2 = Math.sin(Math.min(1, ((k * 2) % 1) * 1.7) * PI); punch(l ? r.armL : r.armR, l ? fores[0]! : fores[1]!, l ? 1 : -1, h2); r.torso.rotation.y += (l ? 0.3 : -0.4) * h2; }
          else if (s === 1) { punch(r.armR, fores[1]!, -1, hit); r.torso.rotation.y -= 0.8 * hit; r.hips.rotation.y -= 0.45 * hit; r.legL.rotation.x -= 0.4 * hit; shins[0]!.rotation.x += 0.4 * hit; r.body.position.z = 0.25 * hit; r.body.position.y -= 0.1 * hit; }
          else if (s === 2) { r.body.rotation.y = -sm(0, 0.8, k) * TAU; r.armR.rotation.set(-1.5, 0, -1.3 * hit - 0.2); fores[1]!.rotation.set(-0.15, 0, 0); r.torso.rotation.z = 0.15 * hit; }
          else if (s === 3) {
            r.body.rotation.y = -sm(0, 0.75, k) * PI * 1.2;
            r.legR.rotation.set(-1.3 * hit, 0, -1.25 * hit); shins[1]!.rotation.x = 0.4 * (1 - hit); r.legL.rotation.x = 0.1; shins[0]!.rotation.x = 0.25;
            r.torso.rotation.z = 0.45 * hit; r.armL.rotation.z += 0.4 * hit; r.armR.rotation.z -= 0.5 * hit;
          } else if (s === 4) {
            const knee = Math.sin(Math.min(1, k / 0.45) * PI), up = Math.sin(Math.min(1, Math.max(0, (k - 0.4) / 0.6)) * PI);
            r.legR.rotation.x = -1.7 * knee; shins[1]!.rotation.x = 1.9 * knee;
            punch(r.armR, fores[1]!, -1, up, 0.2, 1.0);
            r.body.position.y += 0.35 * up; r.torso.rotation.x -= 0.35 * up;
          } else if (s === 5) {
            const ph2 = k * 7 * PI, hl = Math.max(0, Math.sin(ph2)), hr = Math.max(0, -Math.sin(ph2));
            punch(r.armL, fores[0]!, 1, hl); punch(r.armR, fores[1]!, -1, hr);
            r.torso.rotation.y += (hl - hr) * 0.3; r.body.position.z = 0.1; fireK = 1.4;
          } else {
            // tendangan kapak naga api: kaki terangkat tinggi lalu menghujam
            const up = sm(0, 0.45, k), dn = sm(0.45, 0.6, k);
            r.legR.rotation.set(mix(-2.6 * up, -0.4, dn), 0, -0.1); shins[1]!.rotation.x = mix(0.1, 0.3, dn);
            r.body.position.y += 0.45 * Math.sin(Math.min(1, k / 0.55) * PI);
            r.torso.rotation.x = mix(-0.25 * up, 0.35, dn); r.armL.rotation.set(-0.5, 0, 1.1); r.armR.rotation.set(-0.5, 0, -1.1);
            r.legL.rotation.x = 0.25 * up; shins[0]!.rotation.x = 0.4;
          }
        }
      } else if (a.cast > 0 && aura) {
        // membuka aura: kedua tangan mengepal ke bawah, berteriak
        const u = Math.min(1, a.cast * 2);
        r.armL.rotation.set(0.2, 0, 0.55 * u); r.armR.rotation.set(0.2, 0, -0.55 * u); fores[0]!.rotation.x = -0.9; fores[1]!.rotation.x = -0.9;
        r.torso.rotation.x = -0.25 * u; r.head.rotation.x = -0.35 * u; r.legL.rotation.z = 0.35; r.legR.rotation.z = -0.35; shins[0]!.rotation.x = 0.6; shins[1]!.rotation.x = 0.6; r.body.position.y -= 0.12;
      }
      const resp = 1 - Math.exp(-(k >= 0 || B || K || M ? 34 : 14) * Math.max(a.dt, 1 / 240));
      joints.forEach((j, i) => {
        const p0 = prev[i]!;
        if (first) p0.copy(j.rotation);
        else { p0.x += (j.rotation.x - p0.x) * resp; p0.y += (j.rotation.y - p0.y) * resp; p0.z += (j.rotation.z - p0.z) * resp; j.rotation.set(p0.x, p0.y, p0.z); }
      });
      first = false;
      // kain cawat berayun
      flapF.rotation.x = -0.05 - mv * 0.35 + Math.sin(t * 2.5) * 0.04 - Math.max(0, -r.legL.rotation.x, -r.legR.rotation.x) * 0.45;
      flapB.rotation.x = 0.05 + mv * 0.3 + Math.sin(t * 2.2) * 0.04;
      // tato & rambut MENYALA saat Aura Api
      const glowOn = aura || !!M;
      tatGlow.visible = glowOn; hairGlow.visible = glowOn;
      const pulse = 0.75 + Math.sin(t * 8) * 0.25;
      for (const s of fistFire) { s.material.opacity = Math.min(1, fireK * 0.65) * pulse; s.scale.setScalar(0.45 + fireK * 0.35); }
      auraS.forEach((s, i) => {
        const u = (t * 0.9 + i / auraS.length) % 1, a2 = i * 2.2 + t * 1.5;
        s.position.set(Math.sin(a2) * 0.36, 0.2 + u * 1.9, Math.cos(a2) * 0.3);
        s.scale.setScalar(0.5 + (1 - u) * 0.5);
        s.material.opacity = (glowOn ? 0.8 : 0) * Math.sin(u * PI);
      });
      headFire.material.opacity = glowOn ? 0.55 + Math.sin(t * 11) * 0.15 : 0;
      const P = r.root.position;
      if (glowOn && Math.random() < 0.6) emit(11, P.x + (Math.random() - 0.5) * 0.8, P.y + 0.4 + Math.random() * 1.6, P.z + (Math.random() - 0.5) * 0.8, 1, 0.6, -0.8, 0.7, 0.1);
      if (k >= 0 && Math.random() < 0.5) emit(11, P.x + Math.sin(r.root.rotation.y) * 0.7, P.y + 1.2, P.z + Math.cos(r.root.rotation.y) * 0.7, 1, 1.2, -0.5, 0.4, 0.1);
    },
  };
}

/** REVISI v3 Nameless Axe-Sword: tekstur batu hijau-lumut (bercak gelap/terang lembut + guratan retak). */
let _stoneMoss: THREE.CanvasTexture | null = null;
function stoneMossTexture() {
  if (_stoneMoss) return _stoneMoss;
  const S = 256, c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d")!;
  x.fillStyle = "#3b4433";
  x.fillRect(0, 0, S, S);
  const blot = (cx: number, cy: number, r: number, col: string) => {
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      const gr = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, r);
      gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = gr; x.fillRect(cx + ox - r, cy + oy - r, r * 2, r * 2);
    }
  };
  for (let i = 0; i < 70; i++) {
    const h = R(i + 500), k = R(i + 900);
    blot(R(i + 100) * S, R(i + 300) * S, 14 + h * 46, k < 0.35 ? "rgba(20,26,18,0.55)" : k < 0.7 ? "rgba(92,108,74,0.42)" : "rgba(120,128,104,0.28)");
  }
  x.strokeStyle = "rgba(14,18,12,0.7)";
  for (let i = 0; i < 9; i++) {
    let px = R(i + 40) * S, py = R(i + 60) * S;
    x.lineWidth = 1 + R(i + 80) * 1.6;
    x.beginPath(); x.moveTo(px, py);
    for (let j = 0; j < 6; j++) { px += (R(i * 7 + j) - 0.5) * 40; py += 10 + R(i * 5 + j + 3) * 18; x.lineTo(px, py); }
    x.stroke();
  }
  _stoneMoss = new THREE.CanvasTexture(c);
  _stoneMoss.colorSpace = THREE.SRGBColorSpace;
  _stoneMoss.userData["shared"] = true;
  return _stoneMoss;
}
// ================================================================ HERO BARU: Berserker Heracles (Physical)
// Demigod Mad Enhancement: tubuh 1,45× tinggi & ±2× lebar hero manusia, otot masif, kulit cokelat gelap,
// rambut hitam liar panjang, mata MERAH menyala, dada terbuka, bracer besi-kulit, rok perang kulit berlapis,
// TANPA alas kaki, rantai putus di pergelangan, Nameless Axe-Sword batu-besi kasar bergerigi (hampir setinggi hero manusia).
function heracles(): HeroView {
  const S = HERC.scale;
  const r = makeRig(S);
  // REVISI BERSERKER (Fate/stay night): demigod ±2,5 m — bahu SANGAT lebar, dada tebal menonjol, trapezius masif
  r.armL.position.set(0.3, 0.45, 0);
  r.armR.position.set(-0.3, 0.45, 0);
  r.legL.position.x = 0.12;
  r.legR.position.x = -0.12;
  r.head.position.set(0, 0.665, 0.03);
  r.head.scale.setScalar(0.84);
  // kulit ABU TEMBAGA GELAP seperti batu perunggu (bukan cokelat manusia)
  // REVISI v22 (referensi Fate/stay night): kulit COKELAT-ABU keunguan seperti perunggu tua, bayangan otot tegas;
  // bracer & gelang kaki HITAM bercincin PERAK; pelat rok ABU TERANG persegi; cawat biru-slate gelap; pedang batu HIJAU-ABU.
  const SKIN = 0x5c4d49, SKIN2 = 0x3f3330, SKIN3 = 0x75645e, VEIN = 0x3b2f2c, HAIR = 0x121013, HAIR2 = 0x232026;
  const IRON = 0x232328, IRON2 = 0xb4b7bf, LEATH = 0x2d2826, LEATH2 = 0x1e1a19;
  const DARK = 0x252a38, LOIN = 0x2e3446, PLATE = 0x6d7077, PLATE2 = 0x5f6168;
  const STONE3 = 0x373a31;
  const J = animeBody(r, { skin: SKIN, top: SKIN, arm: SKIN, hand: SKIN2, leg: SKIN, boot: SKIN2, w: 1.6, jointed: true });
  const fores = J.fore, shins = J.shin;
  // ===== torso raksasa
  const tp = new PB();
  tp.add(lathe([[0.165, -0.03], [0.172, 0.08], [0.205, 0.2], [0.25, 0.31], [0.268, 0.39], [0.232, 0.46], [0.115, 0.515], [0.07, 0.525]], 36), SKIN, Z, Z, [1, 1, 0.74]);
  for (const sd of [-1, 1]) {
    // dada (pectoralis) besar, terbelah tegas di tengah, bayangan tegas di bawah
    tp.add(sph(0.128, 22, 16), SKIN, [sd * 0.1, 0.345, 0.1], Z, [1.22, 0.74, 0.62])
      .add(sph(0.11, 18, 12), SKIN3, [sd * 0.1, 0.37, 0.118], Z, [1.0, 0.42, 0.42])
      .add(sph(0.11, 16, 10), SKIN2, [sd * 0.1, 0.288, 0.11], Z, [1.12, 0.2, 0.5]);
    // perut 8 kotak simetris, terpahat dalam
    for (let i = 0; i < 4; i++)
      tp.add(sph(0.043, 14, 10), i % 2 ? SKIN : SKIN3, [sd * 0.047, 0.24 - i * 0.058, 0.112 - i * 0.004], Z, [1.15, 0.76, 0.52]);
    // serratus (rusuk) & oblique samping
    for (let i = 0; i < 4; i++) tp.add(sph(0.03, 10, 8), SKIN2, [sd * 0.158, 0.3 - i * 0.04, 0.078], [0, 0, sd * 0.55], [1.5, 0.55, 0.5]);
    tp.add(sph(0.06, 12, 10), SKIN, [sd * 0.135, 0.08, 0.075], [0, 0, sd * 0.2], [0.8, 1.35, 0.7]);
    tp.add(box(0.012, 0.16, 0.012), VEIN, [sd * 0.105, 0.1, 0.112], [0, 0, sd * -0.25]);
    // lats (punggung V) & otot punggung
    tp.add(sph(0.135, 16, 12), SKIN, [sd * 0.165, 0.3, -0.04], Z, [0.82, 1.28, 0.76]);
    tp.add(sph(0.1, 14, 12), SKIN2, [sd * 0.075, 0.35, -0.12], Z, [1.15, 1.05, 0.52]);
    tp.add(sph(0.07, 12, 10), SKIN, [sd * 0.06, 0.16, -0.11], Z, [1, 1.3, 0.5]);
    // TRAPEZIUS MASIF: menjulang dari bahu, menyatu tinggi ke leher di samping telinga
    tp.add(taper([[sd * 0.035, 0.6, -0.03], [sd * 0.14, 0.545, -0.035], [sd * 0.27, 0.47, 0]], 0.095, 0.08, 12, 12), SKIN)
      .add(sph(0.1, 16, 12), SKIN, [sd * 0.1, 0.545, -0.035], Z, [1.15, 0.85, 0.95])
      .add(sph(0.06, 12, 10), SKIN3, [sd * 0.08, 0.575, 0.0], Z, [1.0, 0.6, 0.7]);
  }
  // garis tengah dada & perut (linea alba) + alur tulang belakang
  tp.add(box(0.012, 0.13, 0.02), SKIN2, [0, 0.35, 0.155])
    .add(box(0.01, 0.22, 0.014), SKIN2, [0, 0.13, 0.122])
    .add(box(0.014, 0.4, 0.016), SKIN2, [0, 0.27, -0.155]);
  // leher tebal
  tp.add(new THREE.CylinderGeometry(0.088, 0.105, 0.17, 16), SKIN, [0, 0.555, 0.01]);
  // SABUK TEMPUR TEBAL: kulit gelap + pinggiran besi + gesper CINCIN perak di depan
  // REVISI: sabuk kulit LEBAR berlapis dua + gesper PERAK persegi berbingkai dengan cincin di tengah (seperti referensi)
  tp.add(lathe([[0.178, -0.085], [0.186, -0.02], [0.186, 0.03], [0.178, 0.08]], 40), LEATH, Z, Z, [1, 1, 0.76])
    .add(tor(0.18, 0.011, TAU, 40), IRON, [0, 0.07, 0], [PI / 2, 0, 0], [1, 0.76, 1])
    .add(tor(0.185, 0.011, TAU, 40), IRON, [0, -0.075, 0], [PI / 2, 0, 0], [1, 0.76, 1])
    .add(tor(0.187, 0.006, TAU, 40), IRON2, [0, 0.0, 0], [PI / 2, 0, 0], [1, 0.76, 1])
    .add(box(0.13, 0.11, 0.022), IRON, [0, -0.005, 0.135])
    .add(box(0.11, 0.09, 0.012), IRON2, [0, -0.005, 0.146])
    .add(box(0.07, 0.05, 0.012), 0x3a3b42, [0, -0.005, 0.152])
    .add(tor(0.026, 0.008, TAU, 18), IRON2, [0, -0.005, 0.16])
    .add(box(0.1, 0.012, 0.02), IRON2, [0, 0.03, 0.155]);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) tp.add(sph(0.008, 6, 5), 0xdfe2e8, [sx * 0.048, -0.005 + sy * 0.036, 0.154]);
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * TAU + 0.22;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.35) continue;
    tp.add(sph(0.011, 6, 5), IRON2, [Math.sin(a) * 0.183, 0, Math.cos(a) * 0.183 * 0.76]);
  }
  // bekas luka di dada
  tp.add(box(0.13, 0.008, 0.006), SKIN2, [0.02, 0.31, 0.16], [0, 0, 0.6]).add(box(0.08, 0.007, 0.006), SKIN2, [-0.07, 0.25, 0.135], [0, 0, -0.4]);
  tp.build(r.torso);
  // ===== lengan raksasa: deltoid bulat raksasa, bisep & trisep tebal, TAJI TANDUK di siku, gelang besi berpaku keling
  for (const [i, arm] of [[0, r.armL], [1, r.armR]] as const) {
    const sd = i === 0 ? 1 : -1;
    new PB()
      .add(sph(0.12, 20, 16), SKIN, [sd * 0.015, -0.015, 0], Z, [1.18, 1.05, 1.08])
      .add(sph(0.08, 14, 10), SKIN3, [sd * 0.035, 0.0, 0.035], Z, [0.9, 0.8, 0.7])
      .add(sph(0.084, 16, 12), SKIN3, [0, -0.16, 0.035], Z, [1.0, 1.35, 0.95])
      .add(sph(0.08, 14, 10), SKIN2, [0, -0.17, -0.035], Z, [1.0, 1.3, 0.9])
      .add(box(0.01, 0.14, 0.01), VEIN, [sd * 0.02, -0.17, 0.09], [0, 0, sd * 0.15])
      .build(arm);
    const fp = new PB()
      .add(sph(0.078, 14, 12), SKIN, [0, -0.07, 0.008], Z, [1.05, 1.45, 1.02])
      .add(box(0.01, 0.13, 0.01), VEIN, [0, -0.13, 0.07], [0.1, 0, 0])
      // pelat siku & TAJI TANDUK runcing yang mencuat ke belakang
      .add(box(0.07, 0.11, 0.025), IRON, [0, -0.05, -0.07], [0.15, 0, 0])
      .aim(shard(0.045, 0.24, 0.2), 0x6f7178, [0, -0.02, -0.09], [0, 0.6, -0.8])
      .aim(shard(0.026, 0.16, 0.2), 0x9a9ca2, [0, -0.06, -0.085], [0, 0.35, -0.94])
      // gelang besi tebal bergandengan paku keling di pergelangan
      .add(new THREE.CylinderGeometry(0.084, 0.08, 0.1, 20), IRON, [0, -0.24, 0])
      .add(tor(0.084, 0.011, TAU, 20), IRON2, [0, -0.193, 0], [PI / 2, 0, 0])
      .add(tor(0.082, 0.009, TAU, 20), IRON2, [0, -0.235, 0], [PI / 2, 0, 0])
      .add(tor(0.08, 0.011, TAU, 20), IRON2, [0, -0.288, 0], [PI / 2, 0, 0])
      // telapak tangan besar + jari kekar bercakar
      .add(sph(0.07, 16, 12), SKIN2, [0, -0.33, 0.01], Z, [1.0, 1.05, 0.82])
      .add(box(0.1, 0.034, 0.066), SKIN2, [0, -0.355, 0.03]);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU;
      fp.add(sph(0.011, 6, 5), IRON2, [Math.sin(a) * 0.08, -0.245, Math.cos(a) * 0.08]);
    }
    for (let k = 0; k < 4; k++) {
      const x = (k - 1.5) * 0.024;
      fp.add(sph(0.017, 8, 6), SKIN, [x, -0.38, 0.06], Z, [0.9, 1.1, 1.2]).aim(cone(0.008, 0.022, 5), STONE3, [x, -0.392, 0.078], [0, -0.6, 0.8]);
    }
    fp.add(sph(0.02, 8, 6), SKIN, [sd * 0.05, -0.335, 0.05], Z, [1, 1.2, 1]);
    fp.build(fores[i]!);
  }
  // ===== kaki: paha & betis berotot, CELANA KAIN GELAP menutup pangkal paha, gelang besi di pergelangan, kaki telanjang kekar
  for (const [i, leg] of [[0, r.legL], [1, r.legR]] as const) {
    new PB()
      .add(sph(0.112, 18, 14), SKIN, [0, -0.19, 0.02], Z, [1.0, 1.65, 0.98])
      .add(sph(0.075, 14, 10), SKIN3, [0, -0.33, 0.05], Z, [1.0, 1.1, 0.8])
      // kain pelindung gelap berserat tebal (pangkal sampai pertengahan paha) — tidak ada kulit telanjang di balik rok
      .add(new THREE.CylinderGeometry(0.138, 0.13, 0.25, 20), DARK, [0, -0.1, 0.012])
      .add(tor(0.131, 0.008, TAU, 20), LEATH2, [0, -0.222, 0.012], [PI / 2, 0, 0])
      .build(leg);
    const sp = new PB()
      .add(sph(0.078, 14, 10), SKIN, [0, -0.13, -0.035], Z, [1.0, 1.6, 0.9])
      .add(new THREE.CylinderGeometry(0.074, 0.076, 0.085, 18), IRON, [0, -0.36, -0.004])
      .add(tor(0.075, 0.01, TAU, 18), IRON2, [0, -0.322, -0.004], [PI / 2, 0, 0])
      .add(tor(0.076, 0.01, TAU, 18), IRON2, [0, -0.398, -0.004], [PI / 2, 0, 0])
      .add(sph(0.066, 14, 10), SKIN2, [0, -0.445, 0.045], Z, [1.08, 0.55, 1.75]);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU;
      sp.add(sph(0.01, 6, 5), IRON2, [Math.sin(a) * 0.073, -0.36, Math.cos(a) * 0.073 - 0.004]);
    }
    for (let k = 0; k < 5; k++) sp.add(sph(0.017 - k * 0.0012, 8, 6), SKIN2, [(i ? -1 : 1) * (0.035 - k * 0.017), -0.452, 0.135 - Math.abs(k - 1) * 0.006], Z, [1, 0.8, 1.2]);
    sp.build(shins[i]!);
  }
  // kain pinggul gelap (celana dalam) menutup selangkangan
  new PB().add(lathe([[0.178, 0.03], [0.182, -0.04], [0.17, -0.1], [0.12, -0.16], [0.04, -0.18]], 32), DARK, Z, Z, [1, 1, 0.8]).build(r.hips);
  // ===== REVISI DESAIN (referensi Fate/stay night & FGO): ZIRAH PINGGANG penuh menutup bagian bawah —
  // sabuk kulit lebar bergesper perak, di bawahnya ROK PELAT BAJA persegi 3 baris yang RAPAT melingkar (tanpa celah kulit),
  // tiap kolom punya alas kulit gelap di belakang pelat; depan & belakang: CAWAT kain biru-slate panjang sampai lutut.
  const flaps: THREE.Group[] = [];
  const flare: number[] = [];
  const RX = 0.29, RZ = 0.232, NT = 22;
  for (let i = 0; i < NT; i++) {
    const a = (i / NT) * TAU + PI / NT;
    const af = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    if (af < 0.3) continue; // celah depan sempit → cawat depan
    if (PI - af < 0.22) continue; // celah belakang sempit → cawat belakang
    const fg = grp(r.hips, Math.sin(a) * RX, -0.03, Math.cos(a) * RZ);
    fg.rotation.y = a;
    // alas kulit gelap selebar pelat (menutup celah antar pelat & paha di baliknya)
    const pb = new PB().add(box(0.098, 0.36, 0.01), LEATH2, [0, -0.18, -0.004]).add(box(0.1, 0.03, 0.02), LEATH, [0, -0.008, 0.004]);
    for (let row = 0; row < 3; row++) {
      const y = -0.075 - row * 0.112, wd = 0.094 + row * 0.006, zo = 0.008 + row * 0.008;
      // pelat persegi abu terang dengan bingkai lebih gelap & 4 paku keling (seperti referensi)
      // REVISI: zirah lebih GELAP — bingkai abu sedang, bagian TENGAH pelat abu lebih gelap
      pb.add(box(wd, 0.104, 0.016), row % 2 ? PLATE2 : PLATE, [0, y, zo])
        .add(box(wd * 0.78, 0.074, 0.006), row % 2 ? 0x404248 : 0x47494f, [0, y + 0.004, zo + 0.01])
        .add(box(wd + 0.004, 0.01, 0.02), PLATE2, [0, y - 0.05, zo + 0.002])
        .add(box(wd + 0.004, 0.008, 0.02), 0x5c5e64, [0, y + 0.05, zo + 0.002]);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) pb.add(sph(0.0075, 6, 5), IRON2, [sx * wd * 0.36, y + sy * 0.036, zo + 0.012]);
    }
    pb.build(fg);
    flaps.push(fg);
    flare.push(-0.18);
  }
  for (const back of [0, 1]) {
    // CAWAT kain biru-slate gelap menjuntai sampai bawah lutut, ujung bawah robek bergerigi
    const fg = grp(r.hips, 0, -0.03, back ? -RZ * 0.86 : RZ * 0.86);
    if (back) fg.rotation.y = PI;
    const L = back ? 0.5 : 0.56;
    const pb = new PB().add(cloth(0.19, 0.16, L, 0.014, 0.03, 6, 10), LOIN, [0, 0, 0.004]);
    pb.add(cloth(0.11, 0.08, L * 0.92, 0.012, 0.03, 4, 8), DARK, [0, -0.01, 0.009]);
    for (let k = 0; k < 7; k++) pb.aim(shard(0.014, 0.05 + R(k + 40 + back * 9) * 0.06, 0.15), LOIN, [(k - 3) * 0.023, -L, 0.02], [R(k + 9) * 0.3 - 0.15, -1, 0.15]);
    pb.add(box(0.19, 0.03, 0.022), LEATH2, [0, -0.012, 0.008]);
    pb.build(fg);
    flaps.push(fg);
    flare.push(-0.04);
  }
  // ===== kepala: rahang kotak menonjol, dahi berkerut, alis menukik, mata cekung merah menyala
  const hd = animeSkull(new PB(), SKIN, false, 1.25);
  // rahang kotak kokoh (membulat, bukan balok), tulang pipi, tonjolan alis, kerutan dahi
  hd.add(sph(0.1, 20, 14), SKIN, [0, -0.098, 0.055], Z, [1.05, 0.55, 0.92])
    .add(sph(0.05, 14, 10), SKIN3, [0, -0.13, 0.1], Z, [1.3, 0.55, 0.7])
    .add(sph(0.08, 18, 12), SKIN, [0, 0.045, 0.1], [0.1, 0, 0], [1.45, 0.38, 0.62])
    .add(sph(0.035, 10, 8), SKIN3, [0.072, -0.03, 0.118], Z, [1.2, 0.6, 0.6])
    .add(sph(0.035, 10, 8), SKIN3, [-0.072, -0.03, 0.118], Z, [1.2, 0.6, 0.6])
    .add(taper([[-0.045, 0.09, 0.146], [0, 0.083, 0.152], [0.045, 0.09, 0.146]], 0.0045, 0.0045, 8, 6), SKIN2)
    .add(taper([[-0.035, 0.112, 0.14], [0, 0.106, 0.145], [0.035, 0.112, 0.14]], 0.004, 0.004, 8, 6), SKIN2)
    .add(taper([[-0.028, -0.084, 0.15], [0, -0.09, 0.155], [0.028, -0.084, 0.15]], 0.004, 0.004, 8, 6), SKIN2);
  // mangkuk rambut di belakang (dahi tetap terlihat)
  hd.add(sph(0.168, 32, 22), HAIR, [0, 0.07, -0.06], Z, [1.08, 0.96, 1.05]);
  // SURAI HITAM LIAR: helai runcing meliuk seperti kobaran api hitam — naik, mekar ke samping, menjuntai ke punggung
  const locks: { pts: V3[]; r0: number; c: number }[] = [];
  const lock = (pts: V3[], r0: number, c = HAIR) => locks.push({ pts, r0, c });
  for (let i = 0; i < 14; i++) {
    // pucuk api di atas kepala & pelipis
    const a = -1.25 + (i / 13) * 2.5, sx = Math.sin(a), j = R(i + 70), cw = i % 2 ? 1 : -1;
    lock([[sx * 0.1, 0.15, 0.04 - Math.abs(sx) * 0.05], [sx * 0.18, 0.24 + j * 0.04, -0.07], [sx * 0.26 + cw * 0.04, 0.31 + j * 0.06, -0.17], [sx * 0.33 + cw * 0.07, 0.33 + j * 0.08, -0.25 - j * 0.06]], 0.042, i % 3 ? HAIR : HAIR2);
  }
  for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) {
    // mekar ke samping, ujung melengkung ke atas
    const y = 0.1 - i * 0.055, j = R(i * 3 + (sd > 0 ? 1 : 5));
    lock([[sd * 0.14, y, -0.02 - i * 0.01], [sd * 0.25, y + 0.02, -0.05], [sd * (0.34 + j * 0.06), y + 0.08 + j * 0.06, -0.08], [sd * (0.4 + j * 0.06), y + 0.16 + j * 0.08, -0.06]], 0.04, i % 2 ? HAIR2 : HAIR);
  }
  for (let i = 0; i < 15; i++) {
    // juntaian panjang bergelombang di belakang punggung
    const a = PI + (i - 7) * 0.2, sx = Math.sin(a), cz = Math.cos(a), w = (R(i + 20) - 0.5) * 0.12;
    lock([[sx * 0.13, 0.08, cz * 0.12 - 0.05], [sx * 0.22 + w, -0.08, cz * 0.2 - 0.1], [sx * 0.26 - w, -0.3 - R(i + 1) * 0.1, cz * 0.24 - 0.16], [sx * 0.3 + w, -0.52 - R(i + 2) * 0.14, cz * 0.22 - 0.24], [sx * 0.34 + w * 2, -0.66 - R(i + 3) * 0.18, cz * 0.18 - 0.2]], 0.045, i % 2 ? HAIR : HAIR2);
  }
  // REVISI v22: surai panjang LIAR berkibar ke belakang (seperti referensi) — helai tebal melambai ke belakang-samping
  for (let i = 0; i < 12; i++) {
    const sd = i % 2 ? 1 : -1, j = R(i + 140), y = 0.16 - (i >> 1) * 0.06;
    lock([[sd * 0.1, y, -0.1], [sd * (0.2 + j * 0.05), y + 0.04, -0.26], [sd * (0.3 + j * 0.08), y - 0.02 + j * 0.06, -0.42], [sd * (0.42 + j * 0.1), y + 0.06 + j * 0.08, -0.58], [sd * (0.5 + j * 0.12), y + 0.14 + j * 0.1, -0.7]], 0.05, i % 3 ? HAIR : HAIR2);
  }
  for (let i = 0; i < 5; i++) {
    // helai pembingkai wajah dari pelipis
    const sd = i % 2 ? 1 : -1, j = R(i + 90);
    lock([[sd * 0.12, 0.13, 0.08], [sd * (0.17 + j * 0.03), 0.06, 0.1], [sd * (0.2 + j * 0.04), -0.06, 0.07], [sd * 0.24, -0.12, 0.02]], 0.026, HAIR2);
  }
  for (const h of locks) hd.add(taper(h.pts, h.r0, 0.003, 16, 8), h.c);
  hd.build(r.head);
  buildFace(animeFace(new PB(), { eye: 0xff1111, eye2: 0xff5a3a, iris3: 0x4a0000, irisGlow: true, lash: 0x0e0808, brow: HAIR, sharp: 1, lip: 0x2a1f1d, shade: SKIN2, pupil: 0x200000 }), r.head);
  // alis tebal MENUKIK buas + rongga mata cekung gelap
  const brow = new PB();
  for (const sd of [-1, 1])
    brow.add(taper([[sd * 0.02, 0.04, 0.156], [sd * 0.058, 0.056, 0.152], [sd * 0.098, 0.074, 0.132]], 0.013, 0.006, 10, 8), HAIR)
      .add(sph(0.03, 10, 8), SKIN2, [sd * 0.056, 0.02, 0.142], Z, [1.3, 0.55, 0.4]);
  brow.build(r.head);
  const eyeGlow = [-1, 1].map((sd) => { const s = glowSprite(0xff1111, 0.12, 0.95); s.position.set(sd * 0.056, -0.004, 0.165); r.head.add(s); return s; });
  // ===== REVISI v3 NAMELESS AXE-SWORD (sesuai gambar referensi 3): lempeng BATU hijau-lumut gelap yang organik & membulat,
  // sempit di pangkal lalu MELEBAR besar ke bawah, punggung hampir lurus, ujung runcing di sisi punggung. Sisi tajam dibungkus
  // RUMBAI HITAM MENGILAP bergelombang (lipatan seperti kain/kerang, bukan gigi gergaji) dari tengah bilah sampai ujung.
  // Pangkal bilah punya LUBANG memanjang di samping gagang; gagang panjang dibalut kain gelap melilit.
  // REVISI cara pegang (gambar referensi 2): tangan menggenggam gagang TEPAT di atas lubang, sisa gagang menyembul sedikit
  // di atas kepalan, bilah menggantung TEGAK LURUS ke tanah di samping kaki kanan (sisi rumbai menghadap ke luar).
  const wep = new THREE.Group();
  fores[1]!.add(wep);
  wep.position.set(0, -0.33, 0.02);
  wep.scale.setScalar(0.48); // pedang batu raksasa: ujungnya tepat di atas tanah saat diam (tidak menembus lantai)
  const wepG = new THREE.Group();
  wepG.rotation.y = -PI / 2;
  // REVISI v4 (gambar referensi): kepalan MENGGENGGAM batang berbalut kain yang membentuk sisi LUBANG pangkal bilah
  // (jari masuk ke lubang). Titik genggam = tengah batang lubang (x −0.062, y −0.27) → dipindah ke titik asal tangan.
  wepG.position.set(0, 0.27, 0.062);
  wep.add(wepG);
  const BL = 0x37402f, BL2 = 0x4f5a42, BL3 = 0x262d22, BL4 = 0x5d6a4c, EDGE = 0x08090c, EDGE2 = 0x1d2028;
  const v2 = (x: number, y: number) => new THREE.Vector2(x, y);
  // garis luar bilah (x+ = sisi tajam/rumbai, y+ = menuju ujung). Kurva spline → tepi bulat organik seperti batu terpahat.
  const EDGE_PTS = [v2(0.14, 0.1), v2(0.18, 0.32), v2(0.23, 0.56), v2(0.32, 0.86), v2(0.41, 1.17), v2(0.47, 1.46), v2(0.47, 1.66)];
  const TIP_PTS = [v2(0.37, 1.8), v2(0.17, 1.92), v2(-0.04, 1.99), v2(-0.2, 2.05)];
  const SPINE_PTS = [v2(-0.155, 1.72), v2(-0.12, 1.32), v2(-0.09, 0.9), v2(-0.065, 0.46), v2(-0.045, 0.02)];
  // REVISI v4: pangkal bilah TERBELAH dua mengapit LUBANG genggam memanjang (seperti referensi): sisi tajam = CABANG BATU
  // yang melengkung naik, sisi punggung = BATANG lurus yang dibalut kain (tempat tangan menggenggam). Keduanya menyatu
  // lagi di atas lubang menjadi gagang atas berbalut kain yang meruncing.
  const PRONG_PTS = [v2(0.04, -0.66), v2(0.14, -0.5), v2(0.2, -0.26), v2(0.215, -0.02), v2(0.19, 0.16)];
  const bladeShape = (k = 1, withProng = true) => {
    const s = new THREE.Shape();
    const m = (p: THREE.Vector2) => v2(p.x * k, 0.02 + (p.y - 0.02) * (k > 1 ? 1 + (k - 1) * 0.3 : 1));
    if (withProng) {
      s.moveTo(-0.1 * k, -0.64);
      s.lineTo(0.03 * k, -0.68);
      s.splineThru(PRONG_PTS.map(m));
    } else {
      s.moveTo(-0.045 * k, 0.02);
      s.lineTo(0.14 * k, 0.1);
    }
    s.splineThru(EDGE_PTS.map(m));
    s.splineThru(TIP_PTS.map(m));
    s.splineThru(SPINE_PTS.map(m));
    if (withProng) s.lineTo(-0.1 * k, -0.64);
    return s;
  };
  const shape = bladeShape();
  // LUBANG genggam: di antara batang berbalut (sisi punggung) & cabang batu (sisi tajam), dari atas pangkal bilah
  const hole = new THREE.Path();
  hole.moveTo(-0.025, -0.52);
  hole.splineThru([v2(-0.03, -0.3), v2(-0.02, -0.08), v2(0.04, 0.03), v2(0.12, -0.04), v2(0.145, -0.24), v2(0.1, -0.45), v2(0.03, -0.57), v2(-0.025, -0.52)]);
  shape.holes.push(hole);
  const slab = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.02, bevelSegments: 3, curveSegments: 18 });
  slab.translate(0, 0, -0.035);
  // permukaan batu sedikit bergelombang (tonjolan halus) → tidak rata seperti papan
  {
    const pa = slab.getAttribute("position");
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
      const n = Math.sin(x * 23 + y * 7) * 0.006 + Math.sin(y * 17 - x * 11) * 0.005;
      pa.setZ(i, z + (z > 0 ? n : -n));
    }
    slab.computeVertexNormals();
  }
  const wp = new PB();
  // REVISI v3: lempeng batu memakai TEKSTUR bercak lumut & retakan (bukan bulatan tempel) → mirip batu hijau referensi
  {
    const tex = stoneMossTexture();
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.6, 1.6);
    const stoneMat = new THREE.MeshToonMaterial({ map: tex, gradientMap: mats().grad, color: 0xb8c4a4, side: THREE.DoubleSide });
    const slabMesh = new THREE.Mesh(slab, stoneMat);
    slabMesh.add(new THREE.Mesh(slab, mats().line));
    wepG.add(slabMesh);
  }
  // punggung bilah sedikit menebal (lempeng batu tebal di sisi punggung)
  wp.add(taper([[-0.05, 0.05, 0], [-0.075, 0.6, 0], [-0.105, 1.2, 0], [-0.15, 1.75, 0]], 0.048, 0.02, 14, 8), BL3, Z, Z, [1, 1, 1]);
  // ---- RUMBAI HITAM MENGILAP bergelombang di sepanjang sisi tajam sampai ujung (pita berlipat, tebal, tidak bergerigi)
  const rufPath = new THREE.SplineCurve([v2(0.2, 0.46), ...EDGE_PTS.slice(2), ...TIP_PTS]);
  const RN = 150, rPos: number[] = [], rIdx: number[] = [];
  const crest: [number, number, number, number, number][] = [];
  for (let i = 0; i <= RN; i++) {
    const u = i / RN, p = rufPath.getPoint(u), tg = rufPath.getTangent(u);
    let nx = tg.y, ny = -tg.x;
    const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    const grow = Math.min(1, u / 0.12) * (u > 0.93 ? Math.max(0.15, (1 - u) / 0.07) : 1);
    const ph = u * 88, wv = Math.sin(ph), W = (0.05 + 0.045 * grow + 0.015 * Math.abs(wv)) * grow, A = 0.034 * grow;
    const zo = wv * A, th = 0.012 + 0.012 * grow;
    const ix = p.x - nx * 0.02, iy = p.y - ny * 0.02, ox = p.x + nx * W, oy = p.y + ny * W;
    // 4 titik per irisan: dalam-atas, dalam-bawah, luar-atas, luar-bawah
    rPos.push(ix, iy, 0.045, ix, iy, -0.045, ox, oy, zo + th, ox, oy, zo - th);
    if (Math.abs(wv) > 0.96 && i % 2 === 0) crest.push([ox - nx * W * 0.45, oy - ny * W * 0.45, zo * 0.8 + Math.sign(wv) * th * 1.2, nx, ny]);
    if (i < RN) {
      const b = i * 4, n = b + 4;
      rIdx.push(b, n, b + 2, n, n + 2, b + 2); // permukaan atas
      rIdx.push(b + 1, b + 3, n + 1, n + 1, b + 3, n + 3); // permukaan bawah
      rIdx.push(b + 2, n + 2, b + 3, n + 2, n + 3, b + 3); // pinggir luar
    }
  }
  const ruf = new THREE.BufferGeometry();
  ruf.setAttribute("position", new THREE.Float32BufferAttribute(rPos, 3));
  ruf.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((rPos.length / 3) * 2), 2));
  ruf.setIndex(rIdx);
  ruf.computeVertexNormals();
  wp.add(ruf, EDGE);
  // kilau basah di puncak lipatan rumbai (kesan hitam mengilap seperti referensi)
  for (const [x, y, z, nx, ny] of crest) wp.aim(box(0.008, 0.05, 0.004), 0x9aa3b4, [x, y, z], [nx, ny, 0], 1, "glow");
  for (let k = 0; k < 9; k++) {
    const u = 0.15 + k * 0.09, p = rufPath.getPoint(u);
    wp.add(sph(0.02, 8, 6), EDGE2, [p.x, p.y, 0], Z, [1.4, 1.4, 1.6]);
  }
  // ---- REVISI v4 GAGANG (referensi): batang genggam di sisi lubang dibalut kain MIRING rapat, lalu di atas lubang
  // gagang atas yang lebar menyatu dan MERUNCING ke atas, melengkung sedikit, seluruhnya dibalut kain gelap berlapis.
  // REVISI v5: plester/kain dibuat lebih GELAP seperti referensi
  const GRIP = 0x2b2d35, GRIP2 = 0x3d404c, GRIP3 = 0x1b1c22;
  // batang genggam (menutup sisi punggung lubang) — tangan memegang di sini
  wp.add(new THREE.CylinderGeometry(0.05, 0.054, 0.66, 12), GRIP, [-0.062, -0.28, 0]);
  for (let k = 0; k < 17; k++) {
    const y = 0.03 - k * 0.038;
    wp.add(tor(0.054, 0.012, TAU, 12), k % 3 === 1 ? GRIP2 : GRIP3, [-0.062, y, 0], [PI / 2, 0.42, 0], [1, 0.95, 1]);
  }
  // gagang atas: tabung lebar yang MERUNCING & sedikit melengkung ke atas, berbalut pita kain miring
  // REVISI v5: gagang atas hampir LURUS (sebelumnya terlalu bengkok), hanya condong sedikit seperti referensi
  const HP: [number, number, number][] = [[0.0, -0.6, 0], [0.004, -0.8, 0], [0.01, -1.0, 0], [0.02, -1.18, 0]];
  wp.add(taper(HP, 0.1, 0.04, 18, 14), GRIP);
  const hc = new THREE.CatmullRomCurve3(HP.map((q) => new THREE.Vector3(...q)));
  for (let k = 0; k < 15; k++) {
    const u = 0.03 + k * 0.066, c = hc.getPointAt(Math.min(1, u)), rr = 0.1 + (0.04 - 0.1) * u;
    wp.add(tor(rr + 0.004, 0.011, TAU, 14), k % 3 === 2 ? GRIP2 : GRIP3, [c.x, c.y, 0], [PI / 2, k % 2 ? 0.45 : -0.35, 0], [1, 0.95, 1]);
  }
  // ujung gagang membulat + sobekan kain kecil
  wp.add(sph(0.042, 10, 8), GRIP, [0.02, -1.18, 0], Z, [1, 1.2, 1])
    .aim(shard(0.02, 0.1, 0.1), GRIP3, [0.01, -1.13, 0.03], [0.1, 1, 0.15]);
  // bingkai lubang: tepi batu menebal halus di cabang sisi tajam
  wp.add(taper([[0.12, -0.02, 0], [0.165, -0.24, 0], [0.12, -0.47, 0], [0.04, -0.62, 0]], 0.036, 0.026, 14, 8), BL3);
  wp.build(wepG);
  // jejak merah pada bilah saat menebas (aditif)
  const glowGeo = new THREE.ExtrudeGeometry(bladeShape(1.1, false), { depth: 0.12, bevelEnabled: false, curveSegments: 10 });
  glowGeo.translate(0, 0, -0.06);
  const bladeGlow = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ color: 0xff1a10, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  wepG.add(bladeGlow);
  // ===== aura hitam-merah: asap gelap (normal blending) + nyala merah (aditif) di sekitar tubuh
  const darkS = Array.from({ length: 9 }, () => {
    const s = glowSprite(0x000000, 0.9, 0);
    s.material.blending = THREE.NormalBlending;
    s.material.color.set(0x0a0204);
    r.body.add(s);
    return s;
  });
  const redS = Array.from({ length: 8 }, () => { const s = glowSprite(0xe0141a, 0.6, 0); r.body.add(s); return s; });
  const reviveS = glowSprite(0xffc8a0, 2.5, 0); reviveS.position.y = 1.0; r.body.add(reviveS);
  // ===== animasi
  const joints: THREE.Object3D[] = [r.armL, r.armR, r.torso, r.head, r.legL, r.legR, r.hips, fores[0]!, fores[1]!, shins[0]!, shins[1]!, r.body];
  const prev = joints.map((j) => j.rotation.clone());
  // pedang dihaluskan dengan QUATERNION (bukan Euler) → peralihan pose diam tegak ↔ seret/serang tidak berputar aneh
  const wepQ = new THREE.Quaternion(), wepT = new THREE.Quaternion(), wepDrag = new THREE.Quaternion(), wepIdle = new THREE.Quaternion();
  const wepE = new THREE.Euler();
  let first = true;
  // REVISI ULTI Nine Lives: SEMUA tebasan DUA TANGAN (kedua tangan menggenggam gagang panjang, seperti referensi).
  // [lengan.x (naik/turun), torso.y (putaran ayunan), torso.z (condong), pergelangan] per tebasan
  const NINE_POSE: [number, number, number, number][] = [
    [-2.5, -0.75, 0.14, 1.2], [-0.7, 0.85, -0.12, 1.4], [-1.5, -1.0, 0, 1.57], [-1.5, 1.0, 0, 1.3], [-2.8, 0.2, 0.18, 1.5],
    [-0.6, -0.7, -0.14, 1.1], [-2.3, 0.95, 0.14, 1.57], [-0.8, -0.95, -0.1, 1.4], [-1.4, 0.45, 0, 1.2],
  ];
  /** genggaman dua tangan: kedua lengan sejajar & menyilang ke tengah sehingga tangan kiri memegang gagang di bawah tangan kanan */
  /** pose diam: lengan kanan [x, z] + siku, dan rotasi pedang agar bilah tegak lurus ke tanah (dihitung dari rantai sendi) */
  // REVISI v3 pose diam (gambar referensi 2): lengan atas turun sedikit ke samping, siku ditekuk ke depan,
  // kepalan di depan-samping pinggang → pedang menggantung TEGAK di samping kaki kanan
  const IDLE_ARM = [-0.3, -1.02, -0.38] as const;
  // arah pedang saat diam di bingkai ROOT hero: bilah (+y pedang) ke bawah sedikit condong ke luar-depan,
  // sisi rumbai (+z pedang) menghadap ke luar (kanan hero = −x), sisi lebar bilah menghadap depan
  const idleRootQ = (() => {
    const yA = new THREE.Vector3(-0.07, -1, 0.05).normalize();
    const zA = new THREE.Vector3(-1, 0, 0.12);
    zA.addScaledVector(yA, -zA.dot(yA)).normalize();
    const xA = new THREE.Vector3().crossVectors(yA, zA).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, yA, zA));
  })();
  const _pq = new THREE.Quaternion(), _rq = new THREE.Quaternion();
  const twoHand = (ax: number, inward = 0.42) => {
    r.armR.rotation.set(ax, 0, inward);
    r.armL.rotation.set(ax + 0.06, 0, -inward - 0.04);
    fores[1]!.rotation.x = -0.3;
    fores[0]!.rotation.x = -0.12;
  };
  return {
    root: r.root,
    update(g, a, emit) {
      const t = a.t, X = g.herc, mv = a.mv, still = 1 - Math.min(1, mv * 2.5);
      const ph = a.walk * 0.85, sw = Math.sin(ph) * mv, bob = Math.abs(Math.cos(ph)) * mv;
      const rage = X.rageT > 0;
      const breath = Math.sin(t * (rage ? 5 : 2.2));
      // ---- idle: membungkuk buas, napas berat, senjata terseret di tangan kanan
      // REVISI pose diam (gambar referensi 2): berdiri TEGAK gagah, kaki agak terbuka, tangan kiri mengepal di samping,
      // tangan kanan terjulur ke depan-samping memegang gagang → pedang BERDIRI TEGAK, ujung ke tanah, sisi gerigi menghadap luar.
      // Saat berjalan berbaur kembali ke pose menyeret pedang (still → 0).
      const st = still;
      r.legL.rotation.set(sw * 0.6 - 0.04 * st, 0, 0.1 + 0.06 * st); r.legR.rotation.set(-sw * 0.6 + 0.03 * st, 0, -0.1 - 0.06 * st);
      shins[0]!.rotation.set(mv * (0.15 + 0.7 * Math.max(0, Math.sin(ph + 1.4))) + 0.06 * st, 0, 0);
      shins[1]!.rotation.set(mv * (0.15 + 0.7 * Math.max(0, Math.sin(ph + 1.4 + PI))) + 0.05 * st, 0, 0);
      r.hips.rotation.set(0, sw * 0.12 - 0.12 * st, 0);
      r.torso.rotation.set(mix(0.22 + mv * 0.12, 0.04, st) + breath * 0.025, -sw * 0.15 + 0.1 * st, 0);
      r.head.rotation.set(mix(0.12, 0.2, st) + breath * 0.03, -0.14 * st, 0);
      r.armL.rotation.set(-0.15 - sw * 0.4 + 0.12 * st, 0, mix(0.32, 0.24, st) + breath * 0.03); fores[0]!.rotation.set(mix(-0.5, -0.22, st), 0, 0);
      r.armR.rotation.set(mix(-0.3 + sw * 0.3, IDLE_ARM[0], st), 0, mix(-0.3, IDLE_ARM[1], st)); fores[1]!.rotation.set(mix(-0.45, IDLE_ARM[2], st), 0, 0);
      wep.rotation.set(PI / 2 + 1.05, 0, 0);
      const wIdleX = wep.rotation.x;
      r.body.position.set(0, bob * 0.05 - 0.01 * st + breath * 0.008, 0);
      r.body.rotation.set(0, 0, 0);
      // REVISI v22: aura makin pekat tiap nyawa God Hand hilang; nyawa tinggal 1 → aura menyeramkan (penuh)
      const lostL = Math.max(0, HERC.god.lives - X.lives), lastLife = X.lives <= 1 && g.active === 11;
      let auraK = rage ? 1.5 : lastLife ? 1.6 : 0.25 + lostL * 0.05, slashK = 0, basicAtk = false;
      const k = a.k, C = X.charge, G = X.guard, N = X.nine;
      const roarPose = (u: number) => {
        r.torso.rotation.x = mix(r.torso.rotation.x, -0.35, u); r.head.rotation.x = mix(r.head.rotation.x, -0.65, u);
        r.armL.rotation.set(mix(r.armL.rotation.x, 0.1, u), 0, mix(r.armL.rotation.z, 0.95, u)); fores[0]!.rotation.x = mix(fores[0]!.rotation.x, -0.9, u);
        r.armR.rotation.set(mix(r.armR.rotation.x, 0.15, u), 0, mix(r.armR.rotation.z, -0.85, u));
        r.legL.rotation.z = 0.28; r.legR.rotation.z = -0.28; shins[0]!.rotation.x = 0.4; shins[1]!.rotation.x = 0.4; r.body.position.y -= 0.06 * u;
      };
      if (X.reviveT > 0) {
        // GOD HAND: berlutut → bangkit sambil meraung
        const e = HERC.god.revive - X.reviveT, up = sm(0.5, 1.2, e);
        auraK = 1.3;
        r.legL.rotation.set(mix(-1.4, 0, up), 0, 0.15); shins[0]!.rotation.x = mix(1.9, 0.3, up);
        r.legR.rotation.set(mix(0.3, 0, up), 0, -0.15); shins[1]!.rotation.x = mix(2.2, 0.3, up);
        r.body.position.y -= mix(0.42, 0, up);
        r.torso.rotation.x = mix(0.75, 0.1, up); r.head.rotation.x = mix(0.6, 0, up);
        if (up > 0.5) roarPose(sm(0.5, 1, up));
        reviveS.material.opacity = Math.max(0, Math.sin(sm(0, HERC.god.revive, e) * PI)) * 0.9;
        reviveS.scale.setScalar(2 + e * 2.5);
      } else if (N) {
        const Q = HERC.q, nt = N.t, T2 = Q.stance + Q.n * Q.gap, T3 = T2 + Q.raise;
        auraK = 1.4;
        if (nt < Q.stance) {
          // kuda-kuda: meraung sebentar, lalu pedang batu DIGENGGAM DUA TANGAN di samping bahu kanan, siap menebas
          const u = sm(0, Q.stance * 0.6, nt), g2 = sm(Q.stance * 0.35, Q.stance, nt);
          roarPose(u * (1 - sm(Q.stance * 0.6, Q.stance, nt)));
          if (g2 > 0.01) {
            twoHand(mix(r.armR.rotation.x, -2.1, g2), 0.42 * g2);
            r.torso.rotation.y = -0.7 * g2;
          } else r.armR.rotation.set(mix(-0.3, 0.6, u), 0, -0.6);
          wep.rotation.x = mix(PI / 2 + 1.2, PI - 0.3 + 0.12 - 0.13, g2);
          r.legL.rotation.x = -0.6 * u; shins[0]!.rotation.x = 0.8 * u; r.legR.rotation.x = 0.45 * u; r.body.position.y -= 0.12 * u;
        } else if (nt < T2) {
          const i = Math.min(Q.n - 1, Math.floor((nt - Q.stance) / Q.gap)), u = sm(0, 0.7, ((nt - Q.stance) % Q.gap) / Q.gap);
          const P0 = i === 0 ? ([-2.1, -0.7, 0, 1.2] as const) : NINE_POSE[(i + Q.n - 1) % Q.n]!, P1 = NINE_POSE[i]!;
          twoHand(mix(P0[0], P1[0], u));
          r.torso.rotation.set(0.25, mix(P0[1], P1[1], u), mix(P0[2], P1[2], u)); r.hips.rotation.y = mix(P0[1], P1[1], u) * 0.5;
          wep.rotation.x = PI - 0.3 + mix(P0[3], P1[3], u) * 0.1 - 0.13;
          r.legL.rotation.set(-0.55, 0, 0.2); r.legR.rotation.set(0.45, 0, -0.2); shins[0]!.rotation.x = 0.6; shins[1]!.rotation.x = 0.4;
          r.body.position.y -= 0.1; r.body.position.z = Math.sin(u * PI) * 0.12;
          slashK = 1;
        } else if (nt < T3 + Q.slam) {
          const up = sm(T2, T3, nt), dn = sm(T3, T3 + Q.slam, nt);
          // hantaman penutup: pedang diangkat tinggi DUA TANGAN lalu dihantamkan ke tanah
          twoHand(mix(-3.0 * up - 0.6 * (1 - up), -1.1, dn), mix(0.2, 0.4, dn));
          fores[0]!.rotation.x = mix(-0.3, -0.08, dn); fores[1]!.rotation.x = mix(-0.45, -0.2, dn); wep.rotation.x = mix(PI / 2 + 0.9, PI - 0.5, dn);
          r.torso.rotation.set(mix(-0.35 * up, 0.6, dn), 0, 0); r.head.rotation.x = mix(-0.4 * up, 0.3, dn);
          r.legL.rotation.x = mix(-0.3, -0.9, dn); shins[0]!.rotation.x = mix(0.4, 1.2, dn); r.legR.rotation.x = mix(0.2, 0.5, dn);
          slashK = dn;
        } else {
          const u = sm(T3 + Q.slam, T3 + Q.slam + Q.after, nt);
          twoHand(-1.1 + 0.5 * u, 0.4 * (1 - u)); wep.rotation.x = PI - 0.5;
          r.torso.rotation.x = mix(0.6, 0.25, u); r.legL.rotation.x = -0.9 * (1 - u); shins[0]!.rotation.x = 1.2 * (1 - u) + 0.2; r.body.position.y -= 0.35 * (1 - u);
        }
      } else if (C) {
        // REVISI E "Titan Ram": meluncur jauh dengan BAHU KIRI di depan seperti mendobrak tembok
        const E = HERC.e, ct = C.t, t1 = E.roar;
        auraK = 1.1;
        if (ct < t1) {
          // ancang-ancang: merunduk, bahu diputar ke depan, meraung
          const u = sm(0, t1, ct);
          roarPose(sm(0, t1 * 0.6, ct) * (1 - u * 0.6));
          r.body.rotation.x = 0.35 * u; r.torso.rotation.y = -0.7 * u;
          r.legL.rotation.x = -0.7 * u; shins[0]!.rotation.x = 0.9 * u; r.legR.rotation.x = 0.55 * u; shins[1]!.rotation.x = 0.5 * u;
          r.body.position.y -= 0.22 * u;
        } else if (C.imp < 0) {
          // meluncur: tubuh condong tajam, bahu kiri menghunjam ke depan, lengan kiri melindungi dada,
          // senjata digenggam rendah di belakang; kaki menghentak cepat & menyeret tanah
          const rp = t * 26, s2 = Math.sin(rp);
          r.body.rotation.set(0.72, 0, 0); r.torso.rotation.set(0.18, -0.85, 0.12); r.hips.rotation.y = -0.35;
          r.head.rotation.set(-0.5, 0.55, 0);
          r.armL.rotation.set(-0.55, 0, 0.15); fores[0]!.rotation.x = -1.75;
          r.armR.rotation.set(0.85, 0, -0.35); fores[1]!.rotation.x = -0.35; wep.rotation.x = PI / 2 + 1.35;
          r.legL.rotation.x = s2 * 0.85 - 0.55; r.legR.rotation.x = -s2 * 0.85 - 0.2;
          shins[0]!.rotation.x = 0.5 + Math.max(0, Math.sin(rp + 1.4)) * 1.2; shins[1]!.rotation.x = 0.5 + Math.max(0, Math.sin(rp + 1.4 + PI)) * 1.2;
          r.body.position.y -= 0.18;
        } else {
          // benturan: tubuh tersentak ke belakang sedikit lalu kembali berdiri sambil mendengus
          const u = sm(C.imp, C.imp + E.rec, ct), hit = 1 - sm(C.imp, C.imp + 0.12, ct);
          r.body.rotation.set(mix(0.72, 0, u) - 0.15 * hit, 0, 0); r.torso.rotation.set(mix(0.18, 0.2, u), mix(-0.85, 0, u), 0);
          r.armL.rotation.set(mix(-0.55, -0.15, u), 0, mix(0.15, 0.32, u)); fores[0]!.rotation.x = mix(-1.75, -0.5, u);
          r.armR.rotation.set(mix(0.85, -0.3, u), 0, -0.3); wep.rotation.x = PI / 2 + mix(1.35, 1.05, u);
          r.legL.rotation.x = mix(-0.8, 0, u); shins[0]!.rotation.x = mix(1.0, 0.2, u); r.legR.rotation.x = mix(0.5, 0, u);
          r.body.position.y -= mix(0.3, 0, u);
        }
      } else if (G) {
        auraK = 0.9;
        if (G.ct < 0) {
          // kuda-kuda Eye of the Mind: senjata melintang di depan dada, kaki terbuka lebar
          const u = sm(0, 0.15, G.t);
          r.armR.rotation.set(-1.1 * u, 0, -0.1 + 0.7 * u); fores[1]!.rotation.x = -1.2 * u;
          r.armL.rotation.set(-1.0 * u, 0, -0.35 * u); fores[0]!.rotation.x = -1.4 * u;
          wep.rotation.set(PI / 2 + 1.05 * (1 - u), 0, -1.57 * u);
          r.legL.rotation.set(-0.35, 0, 0.42); r.legR.rotation.set(0.25, 0, -0.42); shins[0]!.rotation.x = 0.7; shins[1]!.rotation.x = 0.6;
          r.body.position.y -= 0.16 * u; r.torso.rotation.x = 0.3; r.head.rotation.x = -0.05;
          bladeGlow.material.opacity = 0.25 + Math.sin(t * 12) * 0.1;
        } else {
          // REVISI v3 COUNTER BERSERKER: tangkis keras → tebasan NAIK merobek → PUTARAN 360° → LOMPAT & hantam tanah
          const R2 = HERC.r, c = G.ct, [h0, h1, h2] = R2.hits;
          auraK = 1.5;
          if (c < h0) {
            // tangkisan: tubuh tersentak mundur menahan pukulan, lalu langsung menarik pedang rendah ke belakang kanan
            const u = sm(0, h0, c), jolt = 1 - sm(0, 0.07, c);
            r.armR.rotation.set(mix(-1.1, 0.75, u), 0, mix(0.6, -0.55, u)); fores[1]!.rotation.x = mix(-1.2, -0.35, u);
            r.armL.rotation.set(mix(-1.0, 0.2, u), 0, mix(-0.35, 0.5, u)); fores[0]!.rotation.x = mix(-1.4, -0.9, u);
            wep.rotation.set(mix(PI / 2, PI / 2 + 1.25, u), 0, mix(-1.57, 0, u));
            r.torso.rotation.set(mix(-0.25 * jolt + 0.3, 0.45, u), -0.75 * u, 0); r.head.rotation.x = mix(-0.5, -0.2, u);
            r.legL.rotation.set(-0.6, 0, 0.35); r.legR.rotation.set(0.45, 0, -0.35); shins[0]!.rotation.x = 0.9; shins[1]!.rotation.x = 0.7;
            r.body.position.y -= 0.28; r.body.position.z = -0.18 * jolt;
          } else if (c < h1 - 0.04) {
            // 1 · tebasan NAIK dari bawah kanan ke atas kiri (berotasi mengikuti badan)
            const u = sm(h0 - 0.04, h0 + 0.06, c), rec = sm(h0 + 0.08, h1 - 0.04, c);
            twoHand(mix(0.6, -2.9, u) + 0.4 * rec, mix(-0.2, 0.5, u));
            wep.rotation.x = PI - 0.3;
            r.torso.rotation.set(mix(0.45, -0.4, u), mix(-0.75, 0.65, u), mix(0, -0.25, u)); r.hips.rotation.y = mix(-0.3, 0.3, u);
            r.head.rotation.x = mix(-0.2, -0.45, u);
            r.legL.rotation.set(-0.55, 0, 0.3); r.legR.rotation.set(0.35, 0, -0.3); shins[0]!.rotation.x = mix(0.9, 0.4, u); shins[1]!.rotation.x = 0.4;
            r.body.position.y -= mix(0.28, 0.05, u);
            slashK = u * (1 - rec * 0.6);
          } else if (c < h1 + 0.1) {
            // 2 · PUTARAN 360° mendatar dengan pedang terentang
            const u = sm(h1 - 0.06, h1 + 0.08, c);
            r.armR.rotation.set(-1.45, 0, -1.15); fores[1]!.rotation.x = -0.15; wep.rotation.x = PI - 0.15;
            r.armL.rotation.set(-0.3, 0, 1.1); fores[0]!.rotation.x = -0.6;
            r.torso.rotation.set(0.2, mix(0.9, -0.4, u), 0); r.body.rotation.y = -u * TAU;
            r.legL.rotation.set(-0.4, 0, 0.35); r.legR.rotation.set(0.3, 0, -0.35); shins[0]!.rotation.x = 0.6; shins[1]!.rotation.x = 0.5;
            r.body.position.y -= 0.18;
            slashK = 1;
          } else if (c < h2) {
            // lompat: pedang diangkat tinggi dua tangan di atas kepala, punggung melengkung, kaki ditekuk
            const u = sm(h1 + 0.06, h2 - 0.06, c), dn = sm(h2 - 0.07, h2, c);
            twoHand(mix(mix(-1.45, -3.2, u), -1.05, dn), mix(0.3, 0.35, u));
            fores[0]!.rotation.x = fores[1]!.rotation.x = mix(-0.5, -0.1, dn); wep.rotation.x = mix(PI / 2 + 0.85, PI - 0.5, dn);
            r.torso.rotation.set(mix(-0.55 * u, 0.7, dn), 0, 0); r.head.rotation.x = mix(-0.5 * u, 0.3, dn);
            r.legL.rotation.set(mix(-0.4, -1.1, u), 0, 0.2); r.legR.rotation.set(mix(0.3, -0.3, u), 0, -0.2); shins[0]!.rotation.x = 1.3 * u; shins[1]!.rotation.x = 1.5 * u;
            slashK = dn;
          } else {
            // hantaman: berlutut satu kaki, pedang terbenam di tanah, lalu bangkit menggeram
            const u = sm(h2 + 0.05, R2.swing, c);
            twoHand(-1.05 + 0.55 * u, 0.35 * (1 - u)); fores[0]!.rotation.x = fores[1]!.rotation.x = -0.1; wep.rotation.x = PI - 0.5;
            r.torso.rotation.set(mix(0.75, 0.25, u), 0, 0); r.head.rotation.x = mix(0.1, -0.3, u);
            r.legL.rotation.set(-1.0 * (1 - u), 0, 0.2); shins[0]!.rotation.x = 1.3 * (1 - u) + 0.2; r.legR.rotation.set(0.6 * (1 - u), 0, -0.2); shins[1]!.rotation.x = 1.4 * (1 - u) + 0.2;
            r.body.position.y -= 0.45 * (1 - u);
            slashK = 1 - u;
          }
        }
      } else if (k >= 0) {
        const s = a.step, rg = rage;
        basicAtk = true; // REVISI v5: basic attack TANPA kilau merah di bilah
        const W = rg ? ((HERC.rage.hitAt[s % 6 as 0] ?? 0.08) / (HERC.rage.dur[s % 6 as 0] ?? 0.28)) : (HERC.atk.hitAt[s % HERC.atk.dmg.length as 0] / HERC.atk.dur[s % HERC.atk.dmg.length as 0]);
        const wind = sm(0, W * 0.85, k), cut = sm(W * 0.75, W + 0.1, k), rec = sm(0.7, 1, k);
        slashK = cut * (1 - rec);
        const pose = (x0: number, z0: number, y0: number, x1: number, z1: number, y1: number, wr = PI - 0.3) => {
          const ax = mix(mix(r.armR.rotation.x, x0, wind), x1, cut), az = mix(mix(-0.3, z0, wind), z1, cut);
          r.armR.rotation.set(mix(ax, -0.4, rec), 0, mix(az, -0.3, rec)); fores[1]!.rotation.x = mix(-0.6, -0.15, cut);
          const ty = mix(mix(0, y0, wind), y1, cut);
          r.torso.rotation.y = mix(ty, 0, rec); r.hips.rotation.y = ty * 0.4 * (1 - rec);
          wep.rotation.x = mix(PI / 2 + 1.05, wr, Math.max(wind, cut) * (1 - rec));
          r.armL.rotation.set(mix(r.armL.rotation.x, ax * 0.45, wind), 0, 0.5); fores[0]!.rotation.x = -0.9;
          r.legL.rotation.x += -0.45 * cut * (1 - rec); shins[0]!.rotation.x += 0.45 * cut * (1 - rec); r.legR.rotation.x += 0.3 * cut * (1 - rec);
          r.body.position.y -= 0.1 * cut * (1 - rec);
        };
        const big = (u: number) => {
          // hantaman vertikal dua tangan
          const up = wind, dn = cut;
          r.armR.rotation.set(mix(-3.1 * up, -1.0, dn), 0, -0.12); r.armL.rotation.set(mix(-3.0 * up, -1.0, dn), 0, 0.12);
          fores[0]!.rotation.x = fores[1]!.rotation.x = mix(-0.4, -0.1, dn); wep.rotation.x = mix(PI / 2 + 0.9, PI - 0.5, dn);
          r.torso.rotation.x = mix(-0.4 * up, 0.6, dn); r.head.rotation.x = mix(-0.35 * up, 0.25, dn);
          r.legL.rotation.x = -0.8 * dn; shins[0]!.rotation.x = 1.1 * dn + 0.2; r.body.position.y -= 0.3 * dn * (1 - u);
        };
        // REVISI v4 PAMUNGKAS COMBO: jongkok → LOMPAT tinggi sambil mengangkat pedang DUA TANGAN di atas kepala (punggung
        // melengkung) → menukik turun menebas lurus dari atas → mendarat berlutut, pedang menghantam tanah → bangkit.
        const leap = () => {
          const L0 = 0.12, top = mix(L0, W, 0.5);
          const crouch = sm(0, L0, k) * (1 - sm(L0, L0 + 0.08, k)), up = sm(L0 - 0.02, top, k), dn = sm(top + 0.04, W, k), land = sm(W, W + 0.08, k) * (1 - rec);
          const air = k > L0 && k < W ? Math.sin(PI * (k - L0) / (W - L0)) : 0;
          twoHand(mix(mix(mix(-0.5, -0.9, crouch), -3.15, up), -0.95, dn), mix(0.3, 0.38, up));
          fores[0]!.rotation.x = fores[1]!.rotation.x = mix(mix(-0.6, -0.55, up), -0.08, dn);
          wep.rotation.x = mix(mix(PI / 2 + 1.05, PI / 2 + 0.8, up), PI - 0.45, dn);
          r.torso.rotation.set(mix(mix(0.35 * crouch, -0.55, up), 0.75, dn) * (1 - rec * 0.7), 0, 0);
          r.head.rotation.x = mix(mix(0, -0.45, up), 0.3, dn);
          // kaki: jongkok → tertekuk di udara → mendarat satu lutut
          r.legL.rotation.set(mix(mix(-0.7 * crouch, -1.25, up * (1 - dn)), -1.05 * land, dn), 0, 0.2);
          r.legR.rotation.set(mix(mix(0.25 * crouch, -0.35, up * (1 - dn)), 0.55 * land, dn), 0, -0.2);
          shins[0]!.rotation.x = mix(1.1 * crouch, 1.5, up * (1 - dn)) + 1.2 * land;
          shins[1]!.rotation.x = mix(0.9 * crouch, 1.7, up * (1 - dn)) + 1.3 * land;
          r.body.position.y += HERC.atk.jumpH * air - 0.32 * crouch - 0.45 * land;
          slashK = Math.max(dn * (1 - rec), 0);
        };
        if (!rg) {
          if (s % HERC.atk.dmg.length === 0) pose(-2.7, -0.7, -0.45, -0.55, 0.55, 0.55);
          else if (s % HERC.atk.dmg.length === 1) pose(-0.4, 0.75, 0.5, -2.5, -1.0, -0.6);
          else if (s % HERC.atk.dmg.length === 2) pose(-1.45, -1.35, -0.9, -1.45, 1.05, 1.0, PI - 0.1);
          else if (s % HERC.atk.dmg.length === 3) pose(-1.45, 1.15, 0.95, -1.45, -1.3, -1.0, PI - 0.1);
          else leap();
        } else {
          auraK = 1.2;
          if (s === 0) pose(-2.5, -0.6, -0.4, -0.5, 0.6, 0.5);
          else if (s === 1) pose(-0.5, 0.7, 0.5, -2.4, -0.9, -0.5);
          else if (s === 2) pose(-1.4, -1.3, -0.9, -1.4, 1.1, 1.0, PI - 0.1);
          else if (s === 3) pose(-1.4, 1.1, 0.9, -1.4, -1.3, -0.9, PI - 0.1);
          else if (s === 4) { pose(-1.5, -1.2, 0, -1.5, -1.2, 0, PI - 0.1); r.body.rotation.y = -sm(W * 0.6, 1, k) * TAU; }
          else big(rec);
        }
      } else if (X.roarT > 0) roarPose(Math.min(1, X.roarT * 4));
      // gerak halus (persendian mengejar target pose — tidak patah-patah)
      const resp = 1 - Math.exp(-(k >= 0 || C || N || G ? 30 : 12) * Math.max(a.dt, 1 / 240));
      // tidak ada aksi yang mengubah pedang → frame diam/jalan: baurkan ke pose pedang BERDIRI TEGAK (gambar referensi 2)
      const wepFree = wep.rotation.x === wIdleX && wep.rotation.y === 0 && wep.rotation.z === 0 && st > 0;
      wepT.copy(wep.quaternion);
      joints.forEach((j, i) => {
        const p0 = prev[i]!;
        if (first) p0.copy(j.rotation);
        else {
          // REVISI v3: sumbu-y dihaluskan lewat selisih sudut TERBUNGKUS → putaran 360° (counter/rampage) tidak "berputar balik"
          let dy = j.rotation.y - p0.y; dy -= Math.round(dy / TAU) * TAU;
          p0.x += (j.rotation.x - p0.x) * resp; p0.y += dy * resp; p0.z += (j.rotation.z - p0.z) * resp; j.rotation.set(p0.x, p0.y, p0.z);
        }
      });
      if (wepFree) {
        // REVISI v3: arah pedang diam dihitung dari rantai sendi yang SUDAH dihaluskan → bilah selalu tegak lurus ke tanah
        // apa pun sudut lengan (tidak lagi miring diagonal seperti dulu)
        r.root.updateMatrixWorld(true);
        fores[1]!.getWorldQuaternion(_pq);
        r.root.getWorldQuaternion(_rq);
        wepIdle.copy(_pq.invert()).multiply(_rq).multiply(idleRootQ);
        wepDrag.setFromEuler(wepE.set(PI / 2 + 1.05, 0, 0));
        wepT.slerpQuaternions(wepDrag, wepIdle, st);
      }
      if (first) wepQ.copy(wepT);
      else wepQ.slerp(wepT, wepFree ? Math.max(resp, 1 - Math.exp(-20 * Math.max(a.dt, 1 / 240))) : resp);
      wep.quaternion.copy(wepQ);
      first = false;
      // rok kulit berayun mengikuti langkah & tebasan
      const legSw = Math.max(0, -r.legL.rotation.x, -r.legR.rotation.x);
      // REVISI: pelat zirah MEKAR ke luar (flare) + makin terdorong keluar saat paha berayun → paha tidak menembus pelat
      flaps.forEach((f, i) => {
        const front = Math.cos(f.rotation.y);
        f.rotation.x = (flare[i] ?? -0.06) - mv * 0.25 * front - legSw * 0.75 * Math.max(0, front) - legSw * 0.25 * Math.abs(Math.sin(f.rotation.y)) + Math.sin(t * 2.6 + i) * 0.03;
      });
      bladeGlow.material.opacity = basicAtk ? 0 : Math.max(G && G.ct < 0 ? 0.3 : 0, slashK * 0.75);
      // mata menyala lebih terang saat mengamuk
      const eg = (rage || N || lastLife ? 1 : 0.65) + Math.sin(t * 9) * 0.12;
      for (const s of eyeGlow) { s.material.opacity = eg; s.scale.setScalar(lastLife ? 0.22 : rage || N ? 0.16 : 0.11); }
      if (X.reviveT <= 0) reviveS.material.opacity = 0;
      // aura hitam-merah: asap gelap naik + nyala merah berputar
      darkS.forEach((s, i) => {
        const u = (t * 0.55 + i / darkS.length) % 1, a2 = i * 2.4 + t * 0.8;
        s.position.set(Math.sin(a2) * 0.42, 0.15 + u * 1.9, Math.cos(a2) * 0.34);
        // REVISI v3: saat Rampage asap tubuh dibuat TIPIS & rapat ke badan (aura seram ada di heracleFx), bukan gumpalan tebal
        s.scale.setScalar((0.6 + u * 0.7) * (rage ? 0.7 : auraK > 1 ? 1.45 : 1));
        s.material.opacity = (rage ? 0.45 : Math.min(0.85, auraK * 0.4)) * Math.sin(u * PI);
      });
      redS.forEach((s, i) => {
        const u = (t * 0.8 + i / redS.length) % 1, a2 = -i * 2.1 - t * 1.6;
        s.position.set(Math.sin(a2) * 0.36, 0.2 + u * 1.7, Math.cos(a2) * 0.3);
        s.scale.setScalar((0.35 + (1 - u) * 0.4) * (rage ? 0.75 : auraK > 1 ? 1.4 : 1));
        s.material.opacity = (rage ? 0.7 + 0.3 * Math.sin(t * 23 + i) : Math.min(1, auraK * 0.55)) * Math.sin(u * PI);
      });
      const P = r.root.position;
      if (auraK > 0.8 && Math.random() < 0.5) emit(12, P.x + (Math.random() - 0.5) * 1.2, P.y + 0.3 + Math.random() * 2.4, P.z + (Math.random() - 0.5) * 1.2, 1, 0.6, -0.9, 0.7, 0.14);
      if (mv > 0.3 && Math.random() < 0.15) emit(7, P.x, P.y + 0.1, P.z, 1, 0.8, 0.3, 0.5, 0.18);
    },
  };
}

/** REVISI HD Rukkhadevata: garis tinta lebih tipis & lembut (hijau-abu, bukan biru tua tebal) dan bayangan toon
 *  bergradasi halus 16 tingkat → saat diperdekat di lobby kulit/gaun terlihat lembut, tidak kotak-kotak. */
let fineLine: THREE.MeshBasicMaterial | null = null, softLit: THREE.MeshToonMaterial | null = null;
/** REVISI HD Firman: garis tinta TIPIS gelap (bukan garis biru tebal) agar siluet rapi seperti ilustrasi Vanitas. */
const fineInks = new Map<number, THREE.MeshBasicMaterial>();
function fineInk(root: THREE.Object3D, color: number) {
  const m = mats();
  let ln = fineInks.get(color);
  if (!ln) {
    ln = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
    ln.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed += normalize(normal) * 0.004;"); };
    ln.customProgramCacheKey = () => "fine-ink-" + color;
    fineInks.set(color, ln);
  }
  root.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh && me.material === m.line) me.material = ln!; });
}
function hdPolish(root: THREE.Object3D) {
  const m = mats();
  if (!fineLine) {
    fineLine = new THREE.MeshBasicMaterial({ color: 0x6f8279, side: THREE.BackSide });
    fineLine.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed += normalize(normal) * 0.0034;"); };
    const N = 16, d = new Uint8Array(N);
    for (let i = 0; i < N; i++) { const u = i / (N - 1), k = Math.min(1, Math.max(0, (u - 0.22) / 0.4)); d[i] = Math.round(150 + 105 * k * k * (3 - 2 * k)); }
    const gt = new THREE.DataTexture(d, N, 1, THREE.RedFormat); gt.minFilter = gt.magFilter = THREE.LinearFilter; gt.needsUpdate = true;
    softLit = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gt, side: THREE.DoubleSide });
    softLit.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", `float rimK = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
      outgoingLight += vec3(0.75, 1.0, 0.85) * smoothstep(0.6, 0.8, rimK) * 0.22;
      #include <opaque_fragment>`);
    };
    softLit.customProgramCacheKey = () => "rukkha-softlit";
  }
  root.traverse((o) => {
    const me = o as THREE.Mesh;
    if (!me.isMesh) return;
    if (me.material === m.line) me.material = fineLine!;
    else if (me.material === m.lit) me.material = softLit!;
  });
}
/** REVISI LOBBY: bangun SATU hero untuk penampil detail (perdekat/putar) di lobby, siap dengan garis tinta & polesan HD. */
export function buildHeroView(i: number): HeroView {
  const fns = [anastasya, rinnedottir, capitano, pierro, gilgamesh, arthur, ghost, ali, rukkhadevata, firman, xbalaque, heracles];
  const h = (fns[i] ?? anastasya)();
  outline(h.root);
  if (i === 8) hdPolish(h.root);
  if (i === 9) fineInk(h.root, 0x1a1d2c);
  if (i === 11) fineInk(h.root, 0x0a0606);
  return h;
}
export function buildHeroes(): HeroView[] {
  const all = [anastasya(), rinnedottir(), capitano(), pierro(), gilgamesh(), arthur(), ghost(), ali(), rukkhadevata(), firman(), xbalaque(), heracles()];
  for (const h of all) outline(h.root);
  hdPolish(all[8]!.root);
  fineInk(all[9]!.root, 0x1a1d2c);
  fineInk(all[11]!.root, 0x0a0606);
  return all;
}

/** REVISI v45 — tekstur "tulisan mantra" samar untuk kertas hitam grimoire Firman: baris aksara karangan (lengkung,
 *  titik, kait seperti rune air), lingkaran sigil kecil di atas, tinta biru pucat yang memudar di tepi. Dibuat sekali. */
let _spellTex: THREE.CanvasTexture | null = null;
function firmanSpellTexture() {
  if (_spellTex) return _spellTex;
  const W = 256, H = 360, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d");
  if (!x) return (_spellTex = new THREE.CanvasTexture(c)); // lingkungan tanpa kanvas 2D (tes) → tekstur kosong
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  x.clearRect(0, 0, W, H);
  x.lineCap = "round"; x.lineJoin = "round";
  // sigil lingkar di atas halaman
  const cx = W / 2, cy = 62;
  x.strokeStyle = "rgba(170,215,255,0.75)"; x.lineWidth = 2.2;
  x.beginPath(); x.arc(cx, cy, 40, 0, Math.PI * 2); x.stroke();
  x.lineWidth = 1.2; x.beginPath(); x.arc(cx, cy, 32, 0, Math.PI * 2); x.stroke();
  // REVISI v50: jari-jari 6 (bukan bintang segi-enam) — tanpa simbol bintang
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 - Math.PI / 2; x.beginPath(); x.moveTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8); x.lineTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30); x.stroke(); }
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; x.save(); x.translate(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36); x.rotate(a); x.beginPath(); x.moveTo(-2, 0); x.lineTo(2, -2); x.lineTo(2, 2); x.closePath(); x.stroke(); x.restore(); }
  x.fillStyle = "rgba(200,235,255,0.9)"; x.beginPath(); x.arc(cx, cy, 4, 0, Math.PI * 2); x.fill();
  // baris aksara mantra (huruf karangan)
  const glyph = (gx: number, gy: number, s: number) => {
    x.beginPath();
    const kind = Math.floor(rnd() * 7);
    if (kind === 0) { x.moveTo(gx, gy + s); x.quadraticCurveTo(gx + s * 0.5, gy - s * 0.6, gx + s, gy + s * 0.4); }
    else if (kind === 1) { x.arc(gx + s * 0.45, gy + s * 0.35, s * 0.38, Math.PI * 0.2, Math.PI * 1.7); x.moveTo(gx + s * 0.45, gy - s * 0.2); x.lineTo(gx + s * 0.45, gy + s); }
    else if (kind === 2) { x.moveTo(gx, gy); x.lineTo(gx + s * 0.5, gy + s); x.lineTo(gx + s, gy); x.moveTo(gx + s * 0.25, gy + s * 0.45); x.lineTo(gx + s * 0.8, gy + s * 0.45); }
    else if (kind === 3) { x.moveTo(gx + s * 0.1, gy + s * 0.9); x.bezierCurveTo(gx + s * 0.1, gy - s * 0.3, gx + s, gy - s * 0.1, gx + s * 0.6, gy + s * 0.6); x.lineTo(gx + s, gy + s); }
    else if (kind === 4) { x.moveTo(gx + s * 0.5, gy - s * 0.1); x.lineTo(gx + s * 0.5, gy + s); x.moveTo(gx, gy + s * 0.3); x.quadraticCurveTo(gx + s * 0.5, gy + s * 0.75, gx + s, gy + s * 0.3); }
    else if (kind === 5) { x.ellipse(gx + s * 0.5, gy + s * 0.5, s * 0.45, s * 0.25, 0.5, 0, Math.PI * 2); }
    else { x.moveTo(gx, gy + s * 0.5); x.lineTo(gx + s * 0.35, gy); x.lineTo(gx + s * 0.65, gy + s); x.lineTo(gx + s, gy + s * 0.5); }
    x.stroke();
    if (rnd() < 0.3) { x.beginPath(); x.arc(gx + s * (0.2 + rnd() * 0.6), gy - s * 0.35, 1.3, 0, Math.PI * 2); x.fill(); }
  };
  for (let row = 0; row < 11; row++) {
    const gy = 122 + row * 20, fade = 1 - row / 14;
    x.strokeStyle = `rgba(175,220,255,${(0.62 + rnd() * 0.2) * (0.55 + 0.45 * fade)})`; x.fillStyle = x.strokeStyle; x.lineWidth = 1.8;
    let gx = 22 + (row % 3) * 4;
    const end = W - 22 - (row === 10 ? 90 : rnd() * 18);
    while (gx < end) {
      const s = 7 + rnd() * 4;
      glyph(gx, gy, s);
      gx += s + 3 + (rnd() < 0.18 ? 9 : 0);
    }
  }
  // lingkaran kecil & garis penanda di kaki halaman
  x.strokeStyle = "rgba(150,200,255,0.45)"; x.lineWidth = 1.2;
  x.beginPath(); x.moveTo(40, H - 26); x.lineTo(W - 40, H - 26); x.stroke();
  x.beginPath(); x.arc(cx, H - 26, 7, 0, Math.PI * 2); x.stroke();
  // pudarkan tepi agar tinta tampak samar meresap di kertas
  x.globalCompositeOperation = "destination-in";
  const gr = x.createRadialGradient(cx, H / 2, 40, cx, H / 2, H * 0.62);
  gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.75, "rgba(0,0,0,0.85)"); gr.addColorStop(1, "rgba(0,0,0,0.15)");
  x.fillStyle = gr; x.fillRect(0, 0, W, H);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  return (_spellTex = tx);
}