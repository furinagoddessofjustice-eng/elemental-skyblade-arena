// REVISI Lantai 26-49: ARENA KAWAH GUNUNG BERAPI AKTIF — lantai basalt hangus luas (radius VOLCANO_ARENA_R) dengan retakan lava
// menyala, dikelilingi pagar duri obsidian, anglo api, tiang rantai bertengkorak & patung kepala iblis.
// Di luar arena: lautan lava, sungai magma yang mengalir, pegunungan vulkanik bergerigi, gunung berapi raksasa yang
// terus erupsi di cakrawala, geiser lava, hujan abu & bara yang naik — suasana neraka yang mencekam.
import * as THREE from "three";
import { VOLCANO_ARENA_R } from "../rules";
import { PB, box, cone, crystal, cyl, glowSprite, mats, sph, type V3 } from "./builders";
import { taper } from "./heroKit";
import { lavaGroundTextures } from "./natureTex";

const PI = Math.PI, TAU = PI * 2;
let R = VOLCANO_ARENA_R;
const Z: V3 = [0, 0, 0];
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/** Lantai basalt: warna hangus bergradasi, bercak abu, kerak lava mendingin kemerahan di dekat retakan. */
function basaltFloor(rnd: () => number) {
  const g = new THREE.CircleGeometry(R + 1.6, 140, 0, TAU);
  const pos = g.getAttribute("position");
  const cols: number[] = [];
  const c = new THREE.Color(), a = new THREE.Color(0x3a302c), b = new THREE.Color(0x1c1716), ash = new THREE.Color(0x5e5652), hot = new THREE.Color(0x7a2a12);
  const blobs = Array.from({ length: 30 }, () => ({ x: (rnd() - 0.5) * R * 1.8, y: (rnd() - 0.5) * R * 1.8, r: 1.5 + rnd() * 4.5, k: rnd() }));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), d = Math.hypot(x, y);
    const n = 0.5 + Math.sin(x * 0.8) * Math.cos(y * 0.7) * 0.2 + Math.sin(x * 2.1 + y * 1.9) * 0.1;
    c.copy(a).lerp(b, Math.max(0, Math.min(1, 1 - n)));
    for (const bl of blobs) {
      const q = 1 - Math.hypot(x - bl.x, y - bl.y) / bl.r;
      if (q > 0) c.lerp(bl.k < 0.3 ? hot : bl.k < 0.65 ? ash : b, q * (bl.k < 0.3 ? 0.6 : 0.45));
    }
    // pola heksagonal kolom basalt samar
    const hx = Math.abs(Math.sin(x * 1.3) + Math.sin((x * 0.5 + y * 0.87) * 1.3) + Math.sin((x * 0.5 - y * 0.87) * 1.3));
    if (hx < 0.25) c.multiplyScalar(0.7);
    if (d > R - 0.8) c.lerp(hot, Math.min(1, (d - R + 0.8) / 2) * 0.6);
    cols.push(c.r, c.g, c.b);
    pos.setZ(i, Math.sin(x * 0.9 + y * 0.4) * 0.04);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  g.rotateX(-PI / 2);
  return g;
}
/** Retakan lava bercabang di lantai (garis menyala, satu geometri glow). */
function crackGeo(rnd: () => number) {
  const pb = new PB();
  const branch = (x: number, z: number, ang: number, len: number, w: number, depth: number) => {
    const pts: V3[] = [[x, 0.03, z]];
    let cx = x, cz = z, a = ang;
    for (let i = 0; i < 5; i++) { a += (rnd() - 0.5) * 0.8; cx += Math.cos(a) * len / 5; cz += Math.sin(a) * len / 5; if (Math.hypot(cx, cz) > R - 0.5) break; pts.push([cx, 0.03, cz]); }
    if (pts.length < 2) return;
    pb.add(taper(pts, w, w * 0.25, 18, 4), 0xff5a10, Z, Z, [1, 0.12, 1], "glow");
    if (depth > 0) for (let k = 0; k < 2; k++) { const p = pts[1 + Math.floor(rnd() * (pts.length - 1))]!; branch(p[0], p[2], a + (rnd() - 0.5) * 2.2, len * 0.55, w * 0.6, depth - 1); }
  };
  for (let i = 0; i < 9; i++) { const a = rnd() * TAU, d = 4 + rnd() * (R - 8); branch(Math.cos(a) * d, Math.sin(a) * d, rnd() * TAU, 6 + rnd() * 6, 0.16, 2); }
  // lingkaran rune neraka di tengah arena (ukiran retak menyala)
  const ring = new THREE.TorusGeometry(6.5, 0.07, 4, 96); ring.rotateX(PI / 2);
  pb.add(ring, 0xff7a20, [0, 0.03, 0], Z, 1, "glow");
  const ring2 = new THREE.TorusGeometry(4.2, 0.05, 4, 80); ring2.rotateX(PI / 2);
  pb.add(ring2, 0xffb040, [0, 0.03, 0], Z, 1, "glow");
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; pb.add(box(0.12, 0.02, 2.2), 0xff6a18, [Math.cos(a) * 5.35, 0.03, Math.sin(a) * 5.35], [0, -a + PI / 2, 0], 1, "glow"); }
  return pb.geometry("glow")!;
}
/** Dataran di luar arena: kerak hitam yang naik menjadi pegunungan vulkanik bergerigi, dengan lembah lava. */
/** REVISI: sungai lava berkelok yang mengalir dari parit arena keluar menembus lembah pegunungan. */
const RIVERS = [0.55, 2.2, 3.75, 5.15];
function riverAngle(k: number, d: number) { return RIVERS[k]! + Math.sin(d * 0.055 + k * 1.7) * 0.16 + Math.sin(d * 0.13 + k) * 0.05; }
/** 0 di tengah sungai, 1 jauh dari sungai (untuk membelah lembah di pegunungan). */
function riverMask(d: number, ang: number) {
  if (d < R + 5) return 1;
  let m = 1;
  for (let k = 0; k < RIVERS.length; k++) {
    let da = Math.abs(ang - riverAngle(k, d)) % TAU; if (da > PI) da = TAU - da;
    const w = da * d;
    m = Math.min(m, Math.max(0, Math.min(1, (w - 2.6) / 7)));
  }
  return m;
}
function riverGeo(k: number) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const N = 90, d0 = R + 5.5, d1 = 215;
  for (let i = 0; i <= N; i++) {
    const d = d0 + (d1 - d0) * (i / N), a = riverAngle(k, d), a2 = riverAngle(k, d + 1);
    const cx = Math.cos(a) * d, cz = Math.sin(a) * d, nx = Math.cos(a2) * (d + 1) - cx, nz = Math.sin(a2) * (d + 1) - cz;
    const l = Math.hypot(nx, nz) || 1, px = -nz / l, pz = nx / l, w = 2.1 + Math.sin(i * 0.4 + k) * 0.5;
    pos.push(cx + px * w, 0, cz + pz * w, cx - px * w, 0, cz - pz * w);
    uv.push(0, i * 0.35, 1, i * 0.35);
    if (i < N) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
/** REVISI: tengkorak manusia UTUH (tempurung, rongga mata, lubang hidung, deret gigi, rahang). */
function skullGeo(pb: PB, p: V3, s: number, ry: number, col = 0xe2d8be) {
  const D = 0x0a0606, T = 0xf0e8d4;
  const c = Math.cos(ry), si = Math.sin(ry);
  const at = (x: number, y: number, z: number): V3 => [p[0] + (x * c + z * si) * s, p[1] + y * s, p[2] + (-x * si + z * c) * s];
  pb.add(sph(0.5, 14, 10), col, at(0, 0.55, -0.05), [0, ry, 0], [s * 0.92, s * 0.95, s * 1.1])
    .add(sph(0.36, 12, 8), col, at(0, 0.28, 0.18), [0, ry, 0], [s, s * 0.8, s * 0.9])
    .add(box(0.5, 0.18, 0.3), col, at(0, 0.1, 0.22), [0, ry, 0], [s, s, s])
    .add(sph(0.13, 8, 6), D, at(0.17, 0.42, 0.38), [0, ry, 0], [s * 1.1, s, s * 0.6]).add(sph(0.13, 8, 6), D, at(-0.17, 0.42, 0.38), [0, ry, 0], [s * 1.1, s, s * 0.6])
    .add(cone(0.06, 0.14, 3), D, at(0, 0.25, 0.44), [PI, ry, 0], [s, s, s]);
  for (let i = 0; i < 6; i++) pb.add(box(0.055, 0.08, 0.04), T, at(-0.14 + i * 0.056, 0.06, 0.37), [0, ry, 0], [s, s, s]);
  pb.add(box(0.44, 0.08, 0.26), col, at(0, -0.04, 0.2), [0.1, ry, 0], [s, s, s]);
}
/** Gundukan tengkorak bertumpuk. */
function skullPile(n: number, seed: number) {
  const r = rng(seed), pb = new PB();
  for (let i = 0; i < n; i++) {
    const layer = i < n * 0.5 ? 0 : i < n * 0.8 ? 1 : 2, rad = (2 - layer) * 0.75 + 0.2;
    const a = r() * TAU, d = r() * rad;
    skullGeo(pb, [Math.cos(a) * d, layer * 0.55 - 0.05, Math.sin(a) * d], 0.75 + r() * 0.35, r() * TAU, r() < 0.3 ? 0xc8bc9e : 0xe2d8be);
  }
  return pb;
}
/** Pancang berkepala tengkorak dengan noda darah menetes. */
function skullPike() {
  const pb = new PB().add(cyl(0.07, 0.1, 3.4, 6), 0x2a1e18, [0, 1.7, 0]).add(cone(0.07, 0.35, 6), 0x2a1e18, [0, 3.55, 0]);
  skullGeo(pb, [0, 2.95, 0], 0.62, 0);
  for (let i = 0; i < 4; i++) pb.add(box(0.035, 0.35 + i * 0.12, 0.02), 0x6a0808, [-0.1 + i * 0.07, 2.7 - i * 0.06, 0.2]);
  pb.add(box(0.12, 0.6, 0.12), 0x5a0606, [0, 2.4, 0.05]);
  return pb;
}
/** Patung tengkorak raksasa dari batu (monumen menyeramkan). */
function skullStatue() {
  const pb = new PB().add(box(4.4, 1.4, 4.0), 0x2a2224, [0, 0.7, 0]).add(box(3.8, 0.4, 3.4), 0x3a3032, [0, 1.6, 0]);
  skullGeo(pb, [0, 1.6, 0], 5.2, 0, 0xcfc3a6);
  pb.add(sph(0.35, 10, 8), 0xff3a10, [0.86, 3.85, 1.85], Z, [1.2, 1, 0.6], "glow").add(sph(0.35, 10, 8), 0xff3a10, [-0.86, 3.85, 1.85], Z, [1.2, 1, 0.6], "glow");
  for (let i = 0; i < 5; i++) pb.add(box(0.12, 1.2 + i * 0.3, 0.06), 0x6a0808, [-0.9 + i * 0.45, 3.0 - i * 0.1, 2.0], [0.2, 0, 0]);
  return pb;
}
/** Burung pemakan bangkai bertengger (gagak hitam). */
function crowGeo() {
  return new PB().add(sph(0.16, 8, 6), 0x0c0c10, [0, 0.2, 0], Z, [0.8, 0.9, 1.5]).add(sph(0.09, 8, 6), 0x101016, [0, 0.36, 0.2])
    .add(cone(0.035, 0.14, 4), 0x2a2a2a, [0, 0.35, 0.33], [PI / 2, 0, 0]).add(box(0.12, 0.03, 0.25), 0x08080c, [0, 0.18, -0.26], [0.3, 0, 0])
    .add(sph(0.018, 6, 4), 0xff3a10, [0.05, 0.38, 0.27], Z, 1, "glow").add(sph(0.018, 6, 4), 0xff3a10, [-0.05, 0.38, 0.27], Z, 1, "glow");
}
let bloodTex: THREE.CanvasTexture | null = null;
function bloodTexture() {
  if (bloodTex) return bloodTex;
  const S = 256, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const c = cv.getContext("2d")!, r = rng(66);
  const blob = (x: number, y: number, rad: number, a: number) => { const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, `rgba(120,6,6,${a})`); g.addColorStop(0.7, `rgba(90,4,4,${a * 0.9})`); g.addColorStop(1, "rgba(60,0,0,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); };
  blob(128, 128, 60, 0.95);
  for (let i = 0; i < 14; i++) { const a = r() * TAU, d = 40 + r() * 70; blob(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 6 + r() * 16, 0.9); }
  for (let i = 0; i < 40; i++) { const a = r() * TAU, d = 60 + r() * 60; blob(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 1.5 + r() * 4, 0.9); }
  bloodTex = new THREE.CanvasTexture(cv); bloodTex.colorSpace = THREE.SRGBColorSpace;
  return bloodTex;
}
function outerGround(rnd: () => number) {
  const g = new THREE.RingGeometry(R + 1.2, 220, 140, 34);
  const pos = g.getAttribute("position");
  const cols: number[] = [];
  const c = new THREE.Color(), a = new THREE.Color(0x2a2220), b = new THREE.Color(0x120e0e), red = new THREE.Color(0x5a1a0c);
  const ph = rnd() * 10;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), d = Math.hypot(x, y), ang = Math.atan2(y, x);
    const u = Math.max(0, d - R - 6);
    const ridge = Math.abs(Math.sin(ang * 7 + ph)) * Math.abs(Math.sin(ang * 3.3 - ph));
    const h = Math.pow(u / 45, 1.7) * 14 * (0.5 + ridge) + Math.sin(ang * 11 + x * 0.04) * Math.min(u, 25) * 0.08 - 0.6 * Math.max(0, 1 - Math.abs(d - R - 4) / 3);
    const rm = riverMask(d, -ang);
    pos.setZ(i, h * rm - (1 - rm) * 0.5);
    c.copy(a).lerp(b, Math.min(1, u / 80) * 0.8);
    if (d < R + 8) c.lerp(red, 0.5 * (1 - (d - R) / 8));
    if (rm < 1) c.lerp(red, (1 - rm) * 0.7);
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  g.rotateX(-PI / 2);
  return g;
}
function obsidianSpike() {
  return new PB().aim(crystal(0.45, 3.2, 6, 0.15), 0x1a1418, [0, 0, 0], [0, 1, 0.08])
    .aim(crystal(0.25, 1.8, 5, 0.2), 0x2a2026, [0.35, 0, 0.1], [0.4, 1, 0])
    .aim(crystal(0.22, 1.5, 5, 0.2), 0x2a2026, [-0.3, 0, -0.1], [-0.4, 1, 0.1])
    .add(taper([[0, 0.3, 0.3], [0.05, 1.4, 0.28], [0, 2.4, 0.15]], 0.04, 0.01, 8, 4), 0xff5a10, Z, Z, 1, "glow");
}
function brazierGeo() {
  const pb = new PB()
    .add(cyl(0.18, 0.28, 1.9, 8), 0x2a2222, [0, 0.95, 0])
    .add(cyl(0.65, 0.35, 0.5, 10), 0x3a2e2a, [0, 2.1, 0])
    .add(new THREE.TorusGeometry(0.62, 0.06, 6, 20), 0x8a6a2a, [0, 2.35, 0], [PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; pb.aim(cone(0.07, 0.4, 5), 0x1a1414, [Math.cos(a) * 0.62, 2.35, Math.sin(a) * 0.62], [Math.cos(a), 0.6, Math.sin(a)]); }
  for (let i = 0; i < 3; i++) pb.add(sph(0.09, 8, 6), 0xe8dcc0, [Math.cos(i * 2.1) * 0.25, 1.4, Math.sin(i * 2.1) * 0.25]);
  return pb;
}
function brazierFlame() {
  const pb = new PB();
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; pb.aim(cone(0.22, 1.1 + (i % 2) * 0.4, 6), i % 2 ? 0xff5a10 : 0xffa030, [Math.cos(a) * 0.22, 2.35, Math.sin(a) * 0.22], [Math.cos(a) * 0.2, 1, Math.sin(a) * 0.2], 1, "glow"); }
  pb.aim(cone(0.25, 1.7, 6), 0xffe080, [0, 2.35, 0], [0, 1, 0], 1, "glow");
  return pb.geometry("glow")!;
}
/** Tiang rantai: korban kerangka tergantung terbakar. */
function chainPost() {
  const pb = new PB().add(cyl(0.16, 0.22, 4.2, 6), 0x2a2020, [0, 2.1, 0]).add(box(1.6, 0.18, 0.18), 0x2a2020, [0.6, 4.0, 0]);
  for (let i = 0; i < 6; i++) pb.add(new THREE.TorusGeometry(0.07, 0.022, 4, 8), 0x4a3e3a, [1.25, 3.85 - i * 0.14, 0], [0, i % 2 ? PI / 2 : 0, 0]);
  pb.add(sph(0.17, 10, 8), 0xd8ccb0, [1.25, 2.9, 0]).add(sph(0.04, 6, 4), 0xff5a10, [1.2, 2.92, 0.14], Z, 1, "glow").add(sph(0.04, 6, 4), 0xff5a10, [1.3, 2.92, 0.14], Z, 1, "glow")
    .add(taper([[1.25, 2.72, 0], [1.25, 2.2, 0.02], [1.25, 1.75, 0]], 0.1, 0.06, 8, 6), 0xc8bca0);
  for (let r = 0; r < 4; r++) pb.add(new THREE.TorusGeometry(0.15 - r * 0.012, 0.018, 4, 10), 0xc8bca0, [1.25, 2.55 - r * 0.12, 0], [PI / 2, 0, 0]);
  for (const s of [1, -1]) pb.add(taper([[1.25 + s * 0.12, 2.6, 0], [1.25 + s * 0.2, 2.2, 0.05], [1.25 + s * 0.22, 1.85, 0.08]], 0.03, 0.02, 6, 4), 0xc8bca0)
    .add(taper([[1.25 + s * 0.06, 1.75, 0], [1.25 + s * 0.08, 1.2, 0.04], [1.25 + s * 0.08, 0.75, 0]], 0.035, 0.025, 6, 4), 0xc8bca0);
  return pb;
}
/** Patung kepala iblis raksasa bertanduk yang mulutnya memuntahkan lava. */
function demonStatue() {
  const S = 0x2a2224, S2 = 0x3c3234;
  const pb = new PB()
    .add(box(3.4, 1.2, 3.0), S2, [0, 0.6, 0])
    .add(sph(2.0, 20, 16), S, [0, 3.0, 0], Z, [1, 1.1, 0.95])
    .add(box(2.4, 0.5, 0.8), S2, [0, 3.6, 1.6], [-0.2, 0, 0])
    .add(sph(0.36, 10, 8), 0x080404, [0.7, 3.25, 1.75]).add(sph(0.36, 10, 8), 0x080404, [-0.7, 3.25, 1.75])
    .add(sph(0.2, 10, 8), 0xff3a10, [0.7, 3.25, 1.95], Z, 1, "glow").add(sph(0.2, 10, 8), 0xff3a10, [-0.7, 3.25, 1.95], Z, 1, "glow")
    .add(box(1.8, 0.8, 0.6), 0x080404, [0, 2.0, 1.75])
    .add(box(1.5, 0.3, 0.5), 0xff5a10, [0, 1.75, 1.8], Z, 1, "glow")
    .add(box(1.2, 1.5, 0.3), 0xff7a20, [0, 0.9, 2.0], [-0.15, 0, 0], 1, "glow");          // aliran lava dari mulut
  for (let i = 0; i < 6; i++) pb.aim(cone(0.12, 0.55, 5), 0xd8ccb0, [-0.75 + i * 0.3, 2.3, 1.9], [0, -1, 0.15]);
  for (const s of [1, -1]) pb.add(taper([[s * 1.4, 4.0, 0], [s * 2.6, 4.8, -0.3], [s * 3.0, 6.4, 0.2], [s * 2.5, 7.6, 0.8]], 0.55, 0.06, 18, 10), 0x141010);
  return pb;
}
/** Gunung berapi raksasa di cakrawala: kerucut bergerigi, kawah menyala, aliran lava menuruni lereng. */
function bigVolcano(rnd: () => number) {
  const pb = new PB();
  const prof: [number, number][] = [[40, 0], [34, 6], [26, 16], [18, 28], [12, 38], [9, 44], [10, 45], [7, 44]];
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 40);
  const pos = g.getAttribute("position");
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i); const n = 1 + Math.sin(Math.atan2(z, x) * 9 + y * 0.2) * 0.07 + (rnd() - 0.5) * 0.05; pos.setX(i, x * n); pos.setZ(i, z * n); }
  g.computeVertexNormals();
  pb.add(g, 0x1e1818);
  pb.add(new THREE.CircleGeometry(8.5, 28), 0xff6a14, [0, 44.2, 0], [-PI / 2, 0, 0], 1, "glow");
  // aliran lava menuruni lereng
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + rnd() * 0.4, pts: V3[] = [];
    for (let k = 0; k <= 8; k++) { const u = k / 8, r = 9 + u * 29, y = 44 - u * 42; pts.push([Math.cos(a + Math.sin(u * 5 + i) * 0.12) * r * 1.02, y, Math.sin(a + Math.sin(u * 5 + i) * 0.12) * r * 1.02]); }
    pb.add(taper(pts, 1.4, 0.6, 30, 5), i % 2 ? 0xff5a10 : 0xff8a28, Z, Z, 1, "glow");
  }
  return pb;
}

/** `radius` & `withFloor` dipakai ulang untuk pemandangan Kaldera World Boss 50 (lantai dari terrain.ts). */
export function createVolcanoArena(radius = VOLCANO_ARENA_R, withFloor = true) {
  R = radius;
  const group = new THREE.Group();
  group.name = withFloor ? "volcano-arena" : "caldera-50-scenery";
  const m = mats();
  const rnd = rng(20261212);
  const lit = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: m.grad });
  // REVISI: lantai basalt RETAK-RETAK ALAMI dengan lava menyala di celahnya (tekstur, tanpa garis/cincin rune)
  void basaltFloor;
  const lava = lavaGroundTextures(3.4);
  const floorMat = new THREE.MeshLambertMaterial({ map: lava.map, emissive: 0xffffff, emissiveMap: lava.glow, emissiveIntensity: 1.25 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 1.6, 110), floorMat);
  floor.rotation.x = -PI / 2;
  floor.position.y = 0.002;
  const cracks = new THREE.Mesh(crackGeo(rnd), m.glow);
  if (withFloor) group.add(floor);
  const outer = new THREE.Mesh(outerGround(rnd), lit);
  group.add(outer);
  // parit lava yang mengelilingi arena (danau lava menyala tepat di luar tepi)
  const moatMat = new THREE.MeshBasicMaterial({ color: 0xff5010, transparent: true, opacity: 0.95, depthWrite: true });
  const moat = new THREE.Mesh(new THREE.RingGeometry(R + 2.2, R + 7.5, 110, 1), moatMat);
  moat.rotation.x = -PI / 2; moat.position.y = -0.35;
  group.add(moat);
  const moatHot = new THREE.Mesh(new THREE.RingGeometry(R + 3.6, R + 5.6, 110, 1), new THREE.MeshBasicMaterial({ color: 0xffc040, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  moatHot.rotation.x = -PI / 2; moatHot.position.y = -0.3;
  group.add(moatHot);
  // bibir arena: cincin basalt tebal
  {
    // REVISI: bibir arena dari bongkahan basalt tidak beraturan (bukan cincin garis)
    const pb = new PB();
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * TAU + rnd() * 0.06, d = R + 1.3 + rnd() * 0.8, s2 = 0.6 + rnd() * 0.8;
      pb.add(new THREE.DodecahedronGeometry(1, 0), rnd() < 0.5 ? 0x2a2220 : 0x1c1616, [Math.cos(a) * d, -0.1, Math.sin(a) * d], [rnd() * 3, rnd() * 3, rnd() * 3], [s2 * 1.3, s2 * 0.55, s2]);
    }
    group.add(new THREE.Mesh(pb.geometry("lit")!, lit));
  }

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
  const placePB = (pb: PB, list: Parameters<typeof place>[2]) => {
    const l = pb.geometry("lit"), gl = pb.geometry("glow");
    if (l) place(l, lit, list);
    if (gl) place(gl, m.glow, list);
  };
  // pagar duri obsidian rapat di bibir arena
  { const list = []; const N = 40; for (let i = 0; i < N; i++) { const a = (i / N) * TAU + 0.05; if (i % 5 === 0) continue; list.push({ x: Math.cos(a) * (R + 1.9), z: Math.sin(a) * (R + 1.9), s: 0.7 + rnd() * 0.55, ry: rnd() * TAU, tilt: (rnd() - 0.5) * 0.25 }); } placePB(obsidianSpike(), list); }
  // anglo api besar di 8 penjuru
  const braz: { x: number; z: number; s: number; ry: number }[] = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; braz.push({ x: Math.cos(a) * (R + 1.9), z: Math.sin(a) * (R + 1.9), s: 1.15, ry: 0 }); }
  placePB(brazierGeo(), braz);
  const flames = place(brazierFlame(), m.glow, braz);
  const brazGlows = braz.map((b) => { const s = glowSprite(0xff7a20, 5, 0.55); s.position.set(b.x, 3.4, b.z); group.add(s); return s; });
  // tiang rantai dengan kerangka korban
  { const list = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.35; const d = R + 9 + rnd() * 4; list.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, y: 0, s: 1.2, ry: -a + PI / 2, tilt: (rnd() - 0.5) * 0.1 }); } placePB(chainPost(), list); }
  // patung kepala iblis raksasa menghadap arena
  { const list = []; for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + PI / 4; const d = R + 15; list.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, y: -0.4, s: 1.6, ry: -a - PI / 2 }); } placePB(demonStatue(), list); }
  // pilar basalt heksagonal & batu meteor di dataran luar
  {
    const col = new PB().add(cyl(0.9, 1.0, 6, 6), 0x241c1c, [0, 3, 0]).add(cyl(0.7, 0.9, 3.5, 6), 0x2e2424, [1.4, 1.75, 0.4]).add(cyl(0.6, 0.7, 2.2, 6), 0x1c1616, [-1.2, 1.1, -0.3])
      .add(taper([[0.9, 0.5, 0], [0.92, 3, 0.1], [0.85, 5.5, 0]], 0.05, 0.02, 8, 4), 0xff5a10, Z, Z, 1, "glow");
    const list = []; for (let i = 0; i < 28; i++) { const a = rnd() * TAU, d = R + 10 + rnd() * 40; list.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, y: -0.5 + Math.max(0, d - R - 6) * 0.08, s: 0.8 + rnd() * 1.6, ry: rnd() * TAU, tilt: (rnd() - 0.5) * 0.2 }); }
    placePB(col, list);
  }
  // gunung berapi raksasa di utara + dua gunung lebih kecil
  const volc = bigVolcano(rnd);
  const vl = volc.geometry("lit")!, vg = volc.geometry("glow")!;
  const vPos = [[0, -150, 1.3], [-120, -95, 0.75], [125, -110, 0.85]] as const;
  for (const [x, z, s] of vPos) { const a = new THREE.Mesh(vl, lit), b = new THREE.Mesh(vg, m.glow); for (const k of [a, b]) { k.position.set(x, -2, z); k.scale.setScalar(s); group.add(k); } }
  // kawah erupsi: cahaya besar + gumpalan asap gelap + semburan lava naik turun
  const craterGlow = glowSprite(0xff5a10, 70, 0.75); craterGlow.position.set(0, 58, -150); group.add(craterGlow);
  const smokes: THREE.Sprite[] = [];
  for (let i = 0; i < 14; i++) {
    const s = glowSprite(0x1a1212, 40 + rnd() * 30, 0.75);
    (s.material as THREE.SpriteMaterial).blending = THREE.NormalBlending;
    s.userData["ph"] = rnd(); s.userData["dx"] = (rnd() - 0.5) * 30;
    group.add(s); smokes.push(s);
  }
  const blobGeo = new THREE.IcosahedronGeometry(1.6, 0);
  const blobs = new THREE.InstancedMesh(blobGeo, new THREE.MeshBasicMaterial({ color: 0xff7a20 }), 24);
  blobs.frustumCulled = false; group.add(blobs);
  const blobSeed = Array.from({ length: 24 }, () => ({ a: rnd() * TAU, v: 18 + rnd() * 20, sp: 12 + rnd() * 14, ph: rnd() * 6 }));
  // geiser lava di sekitar parit
  const geysers: { g: THREE.Mesh; s: THREE.Sprite; ph: number }[] = [];
  const gGeo = new THREE.ConeGeometry(0.7, 1, 8, 1, true); gGeo.translate(0, 0.5, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.6, d = R + 4.6;
    const g = new THREE.Mesh(gGeo, new THREE.MeshBasicMaterial({ color: 0xffa030, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    g.position.set(Math.cos(a) * d, -0.3, Math.sin(a) * d); g.rotation.x = PI;  g.rotation.x = 0;
    const s = glowSprite(0xff6a18, 6, 0.6); s.position.copy(g.position); s.position.y = 2;
    group.add(g, s); geysers.push({ g, s, ph: rnd() * 10 });
  }
  // bara yang terus naik dari lava (satu Points ringan)
  const EN = 260, ePos = new Float32Array(EN * 3), eSeed: number[] = [];
  for (let i = 0; i < EN; i++) { const a = rnd() * TAU, d = R * 0.2 + rnd() * (R + 30); ePos[i * 3] = Math.cos(a) * d; ePos[i * 3 + 2] = Math.sin(a) * d; ePos[i * 3 + 1] = rnd() * 16; eSeed.push(0.6 + rnd() * 1.6); }
  const eGeo = new THREE.BufferGeometry(); eGeo.setAttribute("position", new THREE.BufferAttribute(ePos, 3));
  const embers = new THREE.Points(eGeo, new THREE.PointsMaterial({ color: 0xff8a30, size: 0.22, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
  embers.frustumCulled = false; group.add(embers);
  // REVISI: sungai lava berkelok mengalir keluar menembus lembah pegunungan
  const riverMat = new THREE.MeshBasicMaterial({ color: 0xff4a10 });
  const flowTex = lavaGroundTextures(1).glow; flowTex.repeat.set(1, 1);
  const flowMat = new THREE.MeshBasicMaterial({ map: flowTex, color: 0xffd080, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let k = 0; k < RIVERS.length; k++) {
    const rg = riverGeo(k);
    const base = new THREE.Mesh(rg, riverMat); base.position.y = -0.42;
    const flow = new THREE.Mesh(rg, flowMat); flow.position.y = -0.38;
    group.add(base, flow);
  }
  // REVISI: tengkorak utuh dipajang di mana-mana — gundukan tengkorak, pancang tengkorak berdarah, patung tengkorak raksasa
  const pilePos: { x: number; z: number; s: number; ry: number; y?: number }[] = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.2 + rnd() * 0.2, d = R + 3.2 + rnd() * 1.5; pilePos.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, s: 0.8 + rnd() * 0.5, ry: rnd() * TAU }); }
  placePB(skullPile(14, 3), pilePos.filter((_, i) => i % 2 === 0));
  placePB(skullPile(9, 8), pilePos.filter((_, i) => i % 2 === 1));
  { const list = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + 0.1, d = R + 2.3 + (i % 2) * 0.8; list.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, s: 0.95 + rnd() * 0.25, ry: -a - PI / 2, tilt: (rnd() - 0.5) * 0.2 }); } placePB(skullPike(), list); }
  { const list = []; for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; const d = R + 17; list.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, y: -0.3, s: 1.3, ry: -a - PI / 2 }); } placePB(skullStatue(), list); }
  // bercak darah di tanah sekitar tengkorak & di tepi arena
  const bloodMat = new THREE.MeshBasicMaterial({ map: bloodTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const bloodGeo = new THREE.PlaneGeometry(1, 1); bloodGeo.rotateX(-PI / 2);
  const bloods: { x: number; z: number; s: number; ry: number; y?: number }[] = [];
  for (const p of pilePos) bloods.push({ x: p.x, z: p.z, y: 0.03, s: 3 + rnd() * 2, ry: rnd() * TAU });
  for (let i = 0; i < 14; i++) { const a = rnd() * TAU, d = R - 2 - rnd() * 5; bloods.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, y: 0.03, s: 1.4 + rnd() * 1.8, ry: rnd() * TAU }); }
  place(bloodGeo, bloodMat, bloods);
  // gagak hitam bermata merah bertengger di atas gundukan tengkorak
  { const list = []; for (const p of pilePos) for (let k = 0; k < 2; k++) list.push({ x: p.x + (rnd() - 0.5) * 1.2, z: p.z + (rnd() - 0.5) * 1.2, y: 1.0 + rnd() * 0.3, s: 1.3, ry: rnd() * TAU }); placePB(crowGeo(), list); }
  // burung bangkai & gagak berputar-putar di langit (meluncur, sesekali mengepak)
  const birdBody = new THREE.InstancedMesh(new THREE.SphereGeometry(0.35, 8, 6).scale(0.7, 0.6, 1.6), new THREE.MeshLambertMaterial({ color: 0x18120f }), 26);
  const wingG = new THREE.BoxGeometry(1.6, 0.04, 0.55); wingG.translate(0.8, 0, 0);
  const wingMat = new THREE.MeshLambertMaterial({ color: 0x120e0c });
  const wingL = new THREE.InstancedMesh(wingG, wingMat, 26), wingR = new THREE.InstancedMesh(wingG, wingMat, 26);
  for (const im of [birdBody, wingL, wingR]) { im.frustumCulled = false; group.add(im); }
  const birds = Array.from({ length: 26 }, (_, i) => ({ cx: (rnd() - 0.5) * 50, cz: (rnd() - 0.5) * 50, rad: 10 + rnd() * 22, h: 16 + rnd() * 18, sp: (0.12 + rnd() * 0.15) * (i % 2 ? 1 : -1), ph: rnd() * TAU, sc: i < 10 ? 1.5 : 0.8 }));
  const bm = new THREE.Matrix4(), bq = new THREE.Quaternion(), be = new THREE.Euler(), bv = new THREE.Vector3(), bs = new THREE.Vector3();
  // cahaya merah dari lava (menerangi model dari bawah)
  const lavaLight = new THREE.PointLight(0xff5a20, 1.0, R * 2.6, 1.4); lavaLight.position.set(0, 4, 0); group.add(lavaLight);
  void cone;
  const tmpM = new THREE.Matrix4();
  return {
    group,
    update(t: number) {
      brazGlows.forEach((s, i) => { const f = 0.8 + Math.sin(t * 11 + i * 2.1) * 0.12 + Math.sin(t * 23 + i) * 0.08; s.scale.setScalar(5 * f); });
      flames.scale.y = 1;
      (moatHot.material as THREE.MeshBasicMaterial).opacity = 0.45 + Math.sin(t * 1.6) * 0.15;
      moatMat.color.setRGB(1, 0.3 + Math.sin(t * 0.9) * 0.05, 0.06);
      (cracks.material as THREE.Material).opacity = 1;
      lavaLight.intensity = 0.95 + Math.sin(t * 2.3) * 0.2 + Math.sin(t * 7.1) * 0.1;
      // erupsi berdenyut
      const er = 0.6 + Math.max(0, Math.sin(t * 0.6)) * 0.4;
      (craterGlow.material as THREE.SpriteMaterial).opacity = 0.55 + er * 0.3;
      smokes.forEach((s, i) => {
        const u = ((t * 0.035 + (s.userData["ph"] as number)) % 1);
        s.position.set((s.userData["dx"] as number) + u * 40 + Math.sin(i) * 6, 60 + u * 90, -150 + u * 30);
        s.scale.setScalar(30 + u * 70);
        (s.material as THREE.SpriteMaterial).opacity = 0.75 * (1 - u);
      });
      blobSeed.forEach((b, i) => {
        const T = (t * 0.8 + b.ph) % 4, y = 58 + b.v * T - 9 * T * T;
        o.position.set(Math.cos(b.a) * b.sp * T, Math.max(-50, y), -150 + Math.sin(b.a) * b.sp * T);
        o.rotation.set(t + i, t * 0.7, 0); o.scale.setScalar(y > 0 ? 1 : 0);
        o.updateMatrix(); blobs.setMatrixAt(i, o.matrix);
      });
      blobs.instanceMatrix.needsUpdate = true;
      geysers.forEach((gy) => {
        const c = (t * 0.45 + gy.ph) % 3, h = c < 0.9 ? Math.sin((c / 0.9) * PI) * 9 : 0;
        gy.g.scale.set(1, Math.max(0.01, h), 1); gy.g.visible = h > 0.05;
        gy.s.position.y = 0.5 + h * 0.6; gy.s.scale.setScalar(2 + h);
      });
      const p = eGeo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < EN; i++) {
        let y = p.getY(i) + eSeed[i]! * 0.016;
        if (y > 16) y = 0;
        p.setY(i, y);
        p.setX(i, p.getX(i) + Math.sin(t * 1.3 + i) * 0.006);
      }
      p.needsUpdate = true;
      void tmpM;
      flowTex.offset.y = -t * 0.12;
      riverMat.color.setRGB(1, 0.28 + Math.sin(t * 1.1) * 0.04, 0.05);
      birds.forEach((bd, i) => {
        const a = bd.ph + t * bd.sp, x = bd.cx + Math.cos(a) * bd.rad, z = bd.cz + Math.sin(a) * bd.rad, y = bd.h + Math.sin(t * 0.5 + i) * 1.2;
        const yaw = Math.atan2(-Math.sin(a) * Math.sign(bd.sp), Math.cos(a) * Math.sign(bd.sp));
        const bank = -Math.sign(bd.sp) * 0.35;
        const flapOn = Math.sin(t * 0.4 + i * 1.3) > 0.55;
        const flap = flapOn ? Math.sin(t * 9 + i) * 0.55 : 0.08 + Math.sin(t * 1.5 + i) * 0.04;
        bs.setScalar(bd.sc);
        be.set(0, yaw, bank, "YXZ"); bq.setFromEuler(be); bv.set(x, y, z);
        bm.compose(bv, bq, bs); birdBody.setMatrixAt(i, bm);
        be.set(0, yaw, bank + flap, "YXZ"); bq.setFromEuler(be); bm.compose(bv, bq, bs); wingL.setMatrixAt(i, bm);
        be.set(0, yaw + PI, -bank + flap, "YXZ"); bq.setFromEuler(be); bm.compose(bv, bq, bs); wingR.setMatrixAt(i, bm);
      });
      birdBody.instanceMatrix.needsUpdate = wingL.instanceMatrix.needsUpdate = wingR.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Tema langit/cahaya kawah (dibaca oleh world.ts): langit merah-hitam berasap, kabut abu panas. */
export const VOLCANO_THEME = {
  skyBot: 0xa83a14, skyMid: 0x4a1610, skyTop: 0x120606, cloud: 0x3a2220, sun: 0xff8a40, fog: 0x3a1a12,
  hemiSky: 0xffb08a, hemiGnd: 0x4a1a10, hemiInt: 1.25, dlCol: 0xffc2a0, dlInt: 1.6,
  floor: 0xffffff, stone: 0x3a2e2c, ruin: 0x4a3a36, rune1: 0xff6a18, rune2: 0xffd080, cry: 0xff8a40, cryEm: 0x6a1a08,
  mote1: 0xff7a30, mote2: 0xffd080, fall: 0.6, stars: 0, eclipse: 0, voidHole: 0, grass: false,
} as const;