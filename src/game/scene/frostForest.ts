// REVISI Lantai 1-24: ARENA HUTAN SALJU SERAM — lantai salju luas (radius FROST_ARENA_R), dikelilingi pagar
// tiang batu tua & pancang bertengkorak, obor api biru, totem tengkorak rusa, kerangka makhluk raksasa,
// pohon cemara gelap berselimut salju & pohon mati meliuk sampai jauh ke cakrawala, kabut rendah,
// dan sepasang-sepasang mata menyala yang mengintip dari kegelapan hutan.
import * as THREE from "three";
import { FROST_ARENA_R } from "../rules";
import { PB, box, cone, crystal, cyl, glowSprite, mats, sph, type V3 } from "./builders";
import { taper } from "./heroKit";

const PI = Math.PI, TAU = PI * 2;
const R = FROST_ARENA_R;

function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/** Lantai salju: piringan berpola (salju tebal, jejak terinjak, bercak es biru, akar & batu menyembul). */
function snowFloor(rnd: () => number) {
  const g = new THREE.CircleGeometry(R + 1.6, 128, 0, TAU);
  const pos = g.getAttribute("position");
  const cols: number[] = [];
  const c = new THREE.Color(), a = new THREE.Color(0xeef4fb), b = new THREE.Color(0xb9cadc), ice = new THREE.Color(0x9fd2f0), dirt = new THREE.Color(0x6f7c8c);
  const blobs = Array.from({ length: 26 }, () => ({ x: (rnd() - 0.5) * R * 1.8, y: (rnd() - 0.5) * R * 1.8, r: 1.5 + rnd() * 4, k: rnd() }));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), d = Math.hypot(x, y);
    let n = 0.5 + Math.sin(x * 0.7) * Math.cos(y * 0.6) * 0.18 + Math.sin(x * 2.3 + y * 1.7) * 0.08;
    c.copy(a).lerp(b, Math.max(0, Math.min(1, 1 - n)));
    for (const bl of blobs) {
      const q = 1 - Math.hypot(x - bl.x, y - bl.y) / bl.r;
      if (q > 0) c.lerp(bl.k < 0.35 ? ice : bl.k < 0.6 ? dirt : b, q * (bl.k < 0.35 ? 0.55 : 0.4));
    }
    if (d > R - 0.6) c.lerp(dirt, Math.min(1, (d - R + 0.6) / 2) * 0.5);   // tepi arena lebih gelap (batas jelas)
    cols.push(c.r, c.g, c.b);
    pos.setZ(i, Math.sin(x * 0.9 + y * 0.4) * 0.03);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  g.rotateX(-PI / 2);
  return g;
}

/** Tanah hutan di luar arena: bergelombang naik menjadi tebing/bukit salju di kejauhan. */
function outerGround(rnd: () => number) {
  const g = new THREE.RingGeometry(R + 1.2, 190, 96, 24);
  const pos = g.getAttribute("position");
  const cols: number[] = [];
  const c = new THREE.Color(), a = new THREE.Color(0xc9d6e4), b = new THREE.Color(0x56657a);
  const ph = rnd() * 10;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), d = Math.hypot(x, y), ang = Math.atan2(y, x);
    const u = Math.max(0, d - R - 2);
    const h = Math.pow(u / 40, 1.6) * 7 + Math.sin(ang * 5 + ph) * Math.min(u, 30) * 0.06 + Math.sin(ang * 13 + x * 0.05) * Math.min(u, 20) * 0.03 - 0.05;
    pos.setZ(i, h);
    c.copy(a).lerp(b, Math.min(1, u / 70) * 0.75 + (Math.sin(x * 0.3) * Math.cos(y * 0.27) * 0.1));
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  g.rotateX(-PI / 2);
  return g;
}
export function groundHeight(d: number, ang: number, ph: number) {
  const u = Math.max(0, d - R - 2);
  return Math.pow(u / 40, 1.6) * 7 + Math.sin(ang * 5 + ph) * Math.min(u, 30) * 0.06;
}

// ---------- model prop (digabung per jenis, lalu di-instance) ----------
function pineGeo(snowy: number) {
  const pb = new PB();
  const T = 0x2a2018, N1 = 0x10201e, N2 = 0x18302c, S = 0xe8f0f8;
  pb.add(cyl(0.12, 0.28, 3.2, 7), T, [0, 1.6, 0]);
  for (let i = 0; i < 6; i++) {
    const y = 1.4 + i * 1.05, r = 2.2 - i * 0.33;
    pb.add(cone(r, 1.9, 9), i % 2 ? N1 : N2, [0, y + 0.9, 0], [0, i * 0.5, 0])
      .add(cone(r * 0.82, 0.7 + snowy * 0.25, 9), S, [0, y + 1.25 + snowy * 0.05, 0], [0, i * 0.5 + 0.3, 0]); // tudung salju
  }
  pb.add(cone(0.3, 1.1, 7), N2, [0, 8.2, 0]).add(cone(0.22, 0.5, 7), S, [0, 8.0, 0]);
  return pb.geometry("lit")!;
}
function deadTreeGeo(seed: number) {
  const r = rng(seed), pb = new PB(), T = 0x2b2622, T2 = 0x1a1714, S = 0xe4ecf4;
  const trunk: V3[] = [[0, 0, 0], [0.15, 1.6, 0.05], [-0.1, 3.2, 0.2], [0.25, 4.8, -0.1], [0.1, 6.0, 0.15]];
  pb.add(taper(trunk, 0.42, 0.06, 14, 10), T);
  for (let i = 0; i < 4; i++) { const a = r() * TAU; pb.add(taper([[0, 0.2, 0], [Math.cos(a) * 0.7, 0.05, Math.sin(a) * 0.7], [Math.cos(a) * 1.3, -0.1, Math.sin(a) * 1.3]], 0.16, 0.03, 8, 6), T2); } // akar
  for (let i = 0; i < 9; i++) {
    const y = 2.2 + i * 0.42, a = r() * TAU, l = 1.2 + r() * 1.8 - i * 0.08;
    const p0: V3 = [0, y, 0], p1: V3 = [Math.cos(a) * l * 0.5, y + 0.4 + r() * 0.4, Math.sin(a) * l * 0.5], p2: V3 = [Math.cos(a + 0.4) * l, y + 0.2 + r() * 1.2, Math.sin(a + 0.4) * l];
    pb.add(taper([p0, p1, p2], 0.12 - i * 0.008, 0.012, 8, 6), i % 2 ? T : T2);
    pb.add(taper([p1, [p1[0] + Math.cos(a - 1) * 0.6, p1[1] + 0.5, p1[2] + Math.sin(a - 1) * 0.6]], 0.04, 0.008, 6, 4), T2); // ranting seperti jari
    if (i % 3 === 0) pb.add(box(0.5, 0.06, 0.18), S, [p1[0], p1[1] + 0.08, p1[2]], [0, -a, 0]);
  }
  return pb.geometry("lit")!;
}
function rockGeo(seed: number) {
  const r = rng(seed), pb = new PB();
  for (let i = 0; i < 4; i++) pb.add(new THREE.DodecahedronGeometry(0.6 + r() * 0.6, 0), 0x4e5868, [(r() - 0.5) * 1.2, 0.3 + r() * 0.3, (r() - 0.5) * 1.2], [r() * 3, r() * 3, r() * 3], [1, 0.7 + r() * 0.4, 1]);
  pb.add(sph(0.9, 10, 6), 0xe8f0f8, [0, 0.75, 0], Z3, [1.2, 0.35, 1.1]);
  return pb.geometry("lit")!;
}
const Z3: V3 = [0, 0, 0];
/** Tiang pagar batu tua retak berlumut es + rantai. */
function pillarGeo() {
  const pb = new PB(), S = 0x5a6474, S2 = 0x3e4654, SN = 0xe8f0f8;
  pb.add(box(0.8, 0.4, 0.8), S2, [0, 0.2, 0]).add(box(0.6, 2.6, 0.6), S, [0, 1.7, 0], [0, 0, 0.03])
    .add(box(0.75, 0.25, 0.75), S2, [0, 3.0, 0]).add(box(0.7, 0.14, 0.7), SN, [0, 3.18, 0])
    .add(box(0.62, 0.06, 0.02), 0x22272f, [0, 1.6, 0.31], [0, 0, 0.6]).add(box(0.4, 0.05, 0.02), 0x22272f, [0.1, 2.2, 0.31], [0, 0, -0.5]); // retakan
  for (let i = 0; i < 4; i++) pb.aim(crystal(0.06, 0.4, 5, 0.2), 0xa9e6ff, [0.3 * Math.cos(i * 1.57), 0.5, 0.3 * Math.sin(i * 1.57)], [Math.cos(i * 1.57), 1, Math.sin(i * 1.57)]);
  return pb.geometry("lit")!;
}
/** Pancang kayu dengan tengkorak & kain merah lusuh (peringatan untuk penyusup). */
function stakeGeo() {
  const pb = new PB(), W = 0x3a2e24, B = 0xe2ded0, D = 0x08090c, RED = 0x6a1a1a;
  pb.add(cyl(0.08, 0.11, 2.6, 6), W, [0, 1.3, 0], [0.08, 0, 0.05]).add(cone(0.08, 0.3, 6), W, [0.06, 2.75, 0.1]);
  pb.add(sph(0.2, 12, 10), B, [0.05, 2.25, 0.12], Z3, [0.9, 1, 1.05]).add(sph(0.05, 8, 6), D, [0.11, 2.28, 0.3]).add(sph(0.05, 8, 6), D, [-0.01, 2.28, 0.3])
    .add(box(0.12, 0.05, 0.08), B, [0.05, 2.1, 0.24]);
  for (let i = 0; i < 3; i++) pb.add(taper([[0.05, 2.0, 0.05], [0.12 + i * 0.05, 1.6, 0.1], [0.08 + i * 0.08, 1.2 - i * 0.1, 0.12]], 0.05, 0.01, 8, 4), RED);
  return pb.geometry("lit")!;
}
/** Totem tengkorak rusa bertanduk lebar. */
function totemGeo() {
  const pb = new PB(), W = 0x2e241c, B = 0xe0dccc, B2 = 0xb0aa98, D = 0x08090c;
  pb.add(cyl(0.16, 0.22, 4.4, 7), W, [0, 2.2, 0]).add(box(1.6, 0.14, 0.14), W, [0, 3.6, 0]);
  pb.add(sph(0.32, 14, 10), B, [0, 4.5, 0.12], Z3, [0.8, 0.9, 1]).add(taper([[0, 4.4, 0.3], [0, 4.2, 0.65], [0, 4.05, 0.85]], 0.16, 0.08, 10, 6), B)
    .add(sph(0.08, 8, 6), D, [0.11, 4.55, 0.32]).add(sph(0.08, 8, 6), D, [-0.11, 4.55, 0.32]);
  for (const s of [1, -1]) {
    pb.add(taper([[s * 0.15, 4.7, 0.05], [s * 0.55, 5.2, -0.05], [s * 0.9, 5.9, 0.0], [s * 1.2, 6.6, 0.1]], 0.07, 0.02, 12, 6), B2);
    for (let k = 0; k < 3; k++) pb.add(taper([[s * (0.45 + k * 0.25), 5.05 + k * 0.5, 0], [s * (0.55 + k * 0.3), 5.6 + k * 0.5, 0.25]], 0.035, 0.01, 8, 4), B2);
    for (let k = 0; k < 3; k++) pb.add(taper([[s * 0.7, 3.6, 0.08], [s * (0.72 + k * 0.04), 3.0, 0.1], [s * (0.7 + k * 0.08), 2.4 - k * 0.2, 0.12]], 0.06, 0.012, 8, 4), k === 1 ? 0x6a1a1a : 0x3a3a44);
    pb.add(sph(0.1, 8, 6), B, [s * 0.7, 3.35, 0.1]); // tengkorak kecil tergantung
  }
  return pb.geometry("lit")!;
}
/** Obor besi berapi biru dingin. */
function torchGeo() {
  const pb = new PB();
  pb.add(cyl(0.06, 0.08, 2.4, 6), 0x2e3440, [0, 1.2, 0]).add(cyl(0.22, 0.12, 0.3, 8), 0x3a404c, [0, 2.5, 0]);
  return pb.geometry("lit")!;
}
function flameGeo() {
  const pb = new PB();
  pb.aim(crystal(0.16, 0.7, 6, 0.3), 0x7ff0ff, [0, 2.6, 0], [0, 1, 0], 1, "glow").aim(crystal(0.09, 0.45, 5, 0.3), 0xe8ffff, [0, 2.6, 0], [0, 1, 0], 1, "glow");
  return pb.geometry("glow")!;
}
/** Kerangka makhluk raksasa setengah terkubur salju (rusuk melengkung + tengkorak bertanduk). */
function giantSkeleton() {
  const pb = new PB(), B = 0xd8d4c4, B2 = 0xa8a290, D = 0x0a0b0e, S = 0xe8f0f8;
  for (let i = 0; i < 9; i++) {
    const z = i * 1.1, h = 4.2 - Math.abs(i - 3) * 0.35;
    pb.add(sph(0.35, 8, 6), B2, [0, 0.2, z]);
    for (const s of [1, -1]) pb.add(taper([[0, 0.3, z], [s * 1.8, h * 0.75, z - 0.2], [s * 2.6, h * 0.5, z - 0.3], [s * 2.3, -0.2, z - 0.2]], 0.18, 0.07, 14, 8), i % 2 ? B : B2);
  }
  pb.add(sph(1.3, 14, 10), B, [0, 0.9, -1.8], Z3, [1, 0.85, 1.3]).add(taper([[0, 0.7, -2.6], [0, 0.4, -3.8], [0, 0.2, -4.6]], 0.8, 0.35, 12, 8), B)
    .add(sph(0.35, 10, 8), D, [0.55, 1.15, -2.7]).add(sph(0.35, 10, 8), D, [-0.55, 1.15, -2.7]);
  for (const s of [1, -1]) pb.add(taper([[s * 0.8, 1.6, -1.6], [s * 2.0, 2.8, -1.2], [s * 2.4, 4.4, -2.0], [s * 1.9, 5.4, -3.0]], 0.3, 0.05, 14, 8), B2);
  pb.add(sph(3.5, 16, 8), S, [0, -1.6, 3.5], Z3, [1.2, 0.5, 1.8]);    // gundukan salju yang menimbun separuh badan
  return pb.geometry("lit")!;
}

export function createFrostForest() {
  const group = new THREE.Group();
  group.name = "frost-forest";
  const m = mats();
  const rnd = rng(20251212);
  const lit = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: m.grad });
  const floor = new THREE.Mesh(snowFloor(rnd), lit);
  floor.position.y = 0.002;
  group.add(floor);
  const ph = rnd() * 10;
  const outer = new THREE.Mesh(outerGround(rnd), lit);
  group.add(outer);
  // sisi lantai: bibir salju tebal yang menandai batas arena
  const lip = new THREE.Mesh(new THREE.TorusGeometry(R + 1.3, 0.5, 6, 96), new THREE.MeshToonMaterial({ color: 0xd4e0ec, gradientMap: m.grad }));
  lip.rotation.x = PI / 2; lip.scale.set(1, 1, 0.5); lip.position.y = 0.05;
  group.add(lip);

  const o = new THREE.Object3D();
  const place = (geo: THREE.BufferGeometry, mat: THREE.Material, list: { x: number; z: number; y?: number; s: number; ry: number; tilt?: number }[]) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((p, i) => {
      o.position.set(p.x, p.y ?? 0, p.z);
      o.rotation.set(p.tilt ?? 0, p.ry, (p.tilt ?? 0) * 0.6);
      o.scale.setScalar(p.s);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    });
    im.frustumCulled = false;
    group.add(im);
    return im;
  };
  const onGround = (d: number, a: number) => groundHeight(d, a, ph);
  // hutan cemara lebat (makin jauh makin rapat & tinggi) — dua varian salju
  for (const v of [0, 1]) {
    const list = [];
    for (let i = 0; i < 150; i++) {
      const a = rnd() * TAU, d = R + 6 + Math.pow(rnd(), 0.7) * 95;
      list.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, y: onGround(d, a) - 0.2, s: 0.9 + rnd() * 0.9 + (d > 60 ? 0.4 : 0), ry: rnd() * TAU, tilt: (rnd() - 0.5) * 0.08 });
    }
    place(pineGeo(v), lit, list);
  }
  // pohon mati meliuk di barisan terdepan hutan (paling dekat ke pemain = paling menyeramkan)
  for (let v = 0; v < 3; v++) {
    const list = [];
    for (let i = 0; i < 14; i++) { const a = rnd() * TAU, d = R + 3.5 + rnd() * 12; list.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, y: onGround(d, a) - 0.1, s: 0.9 + rnd() * 0.6, ry: rnd() * TAU, tilt: (rnd() - 0.5) * 0.25 }); }
    place(deadTreeGeo(17 + v * 31), lit, list);
  }
  // bebatuan bersalju
  { const list = []; for (let i = 0; i < 40; i++) { const a = rnd() * TAU, d = R + 2.5 + rnd() * 30; list.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, y: onGround(d, a) - 0.2, s: 0.7 + rnd() * 1.4, ry: rnd() * TAU }); } place(rockGeo(5), lit, list); }
  // pagar arena: tiang batu tua berselang pancang tengkorak
  {
    const pil = [], stk = [];
    const N = 24;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU + 0.07;
      if (i % 2 === 0) pil.push({ x: Math.cos(a) * (R + 1.9), z: Math.sin(a) * (R + 1.9), s: 0.9 + rnd() * 0.25, ry: -a, tilt: (rnd() - 0.5) * 0.12 });
      else stk.push({ x: Math.cos(a) * (R + 2.1), z: Math.sin(a) * (R + 2.1), s: 1 + rnd() * 0.2, ry: -a + PI / 2, tilt: (rnd() - 0.5) * 0.3 });
    }
    place(pillarGeo(), lit, pil);
    place(stakeGeo(), lit, stk);
  }
  // obor api biru di antara pagar
  const torches: { x: number; z: number; s: number; ry: number }[] = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + PI / 8; torches.push({ x: Math.cos(a) * (R + 2.6), z: Math.sin(a) * (R + 2.6), s: 1, ry: 0 }); }
  place(torchGeo(), lit, torches);
  const flames = place(flameGeo(), m.glow, torches);
  const torchGlows = torches.map((tc) => { const s = glowSprite(0x7fe8ff, 3.2, 0.45); s.position.set(tc.x, 2.9, tc.z); group.add(s); return s; });
  // totem tengkorak rusa di empat penjuru
  { const list = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; const d = R + 5 + rnd() * 2; list.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, y: onGround(d, a), s: 1.1, ry: -a - PI / 2 }); } place(totemGeo(), lit, list); }
  // kerangka raksasa di luar arena
  const skel = new THREE.Mesh(giantSkeleton(), lit);
  skel.position.set(R + 9, 0, -10); skel.rotation.y = 0.9; skel.scale.setScalar(1.4);
  group.add(skel);
  // kabut rendah yang menggantung di sela pohon
  const mists: THREE.Sprite[] = [];
  for (let i = 0; i < 26; i++) {
    const s = glowSprite(0xc8d8ea, 14 + rnd() * 10, 0.18);
    (s.material as THREE.SpriteMaterial).blending = THREE.NormalBlending;
    const a = rnd() * TAU, d = R + 4 + rnd() * 26;
    s.position.set(Math.cos(a) * d, 0.8 + rnd() * 1.2, Math.sin(a) * d);
    s.scale.y *= 0.35;
    s.userData["a"] = a; s.userData["d"] = d;
    group.add(s); mists.push(s);
  }
  // mata-mata menyala yang mengintip dari hutan (berkedip, sebagian merah, sebagian biru pucat)
  const eyes: { l: THREE.Sprite; r: THREE.Sprite; ph: number; sp: number }[] = [];
  for (let i = 0; i < 18; i++) {
    const a = rnd() * TAU, d = R + 12 + rnd() * 30, y = onGround(d, a) + 0.8 + rnd() * 2.2, red = rnd() < 0.6;
    const col = red ? 0xff2a1a : 0x8ff6ff, gap = 0.22 + rnd() * 0.12;
    const tx = -Math.sin(a), tz = Math.cos(a);
    const l = glowSprite(col, 0.55, 0.95), r = glowSprite(col, 0.55, 0.95);
    l.position.set(Math.cos(a) * d + tx * gap, y, Math.sin(a) * d + tz * gap);
    r.position.set(Math.cos(a) * d - tx * gap, y, Math.sin(a) * d - tz * gap);
    group.add(l, r);
    eyes.push({ l, r, ph: rnd() * 40, sp: 0.15 + rnd() * 0.25 });
  }
  void cone; void box;
  return {
    group,
    update(t: number) {
      // nyala obor berkedip
      torchGlows.forEach((s, i) => { const f = 0.75 + Math.sin(t * 11 + i * 2.1) * 0.12 + Math.sin(t * 23 + i) * 0.08; s.scale.setScalar(3.2 * f); });
      flames.scale.y = 1;
      // kabut berputar pelan
      mists.forEach((s, i) => { const a = (s.userData["a"] as number) + t * 0.01 * (i % 2 ? 1 : -1), d = s.userData["d"] as number; s.position.x = Math.cos(a) * d; s.position.z = Math.sin(a) * d; });
      // mata berkedip, kadang menghilang lalu muncul lagi di tempat yang sama
      for (const e of eyes) {
        const cyc = (t * e.sp + e.ph) % 6;
        const vis = cyc < 4.2 ? (Math.sin(t * 0.7 + e.ph) > -0.2 ? 1 : 0) : 0;
        const blink = (t * 1.3 + e.ph) % 3.5 < 0.12 ? 0.05 : 1;
        const sc = 0.55 * vis * blink;
        e.l.scale.setScalar(sc); e.r.scale.setScalar(sc);
      }
    },
  };
}

/** Tema langit/cahaya malam hutan salju (dibaca oleh world.ts). */
export const FROST_FOREST_THEME = {
  skyBot: 0x4a5a74, skyMid: 0x1e2a40, skyTop: 0x070b18, cloud: 0x34405a, sun: 0xc6dcff, fog: 0x26334a,
  hemiSky: 0xb4cae8, hemiGnd: 0x3a4458, hemiInt: 1.3, dlCol: 0xd2e2ff, dlInt: 1.5,
  floor: 0xffffff, stone: 0x4a5466, ruin: 0x5a6476, rune1: 0x7fe8ff, rune2: 0xd8f8ff, cry: 0x9fe0ff, cryEm: 0x1c4a6a,
  mote1: 0xffffff, mote2: 0xd6e8ff, fall: -1.3, stars: 0.3, eclipse: 0, voidHole: 0, grass: false,
} as const;