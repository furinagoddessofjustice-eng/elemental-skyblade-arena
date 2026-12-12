// REVISI Lantai 51-75: ARENA ISTANA DI PEGUNUNGAN TIONGKOK (HD)
//  • mode "plaza"     (Lantai 51-74): alun-alun batu granit luas di depan ISTANA MEGAH, pagar marmer putih, gerbang pailou,
//                                       kuali perunggu berasap dupa, lentera merah, panji kerajaan, PRAJURIT berjaga di luar arena.
//  • mode "colosseum" (Lantai 75)    : Colosseum Kekaisaran Qin — tribun bertingkat PENUH PENONTON bersorak, balkon kaisar,
//                                       tiang naga, anglo api raksasa, panji hitam-merah Qin.
//  Di luar arena (keduanya): pegunungan karst Tiongkok yang asri dan menjulang, pinus di puncak, KUIL & PAGODA tinggi di tebing,
//  air terjun, lautan awan di lembah, kabut berarak, dan kawanan burung bangau beterbangan.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PB, box, cone, cyl, glowSprite, mats, sph, tor, type V3 } from "./builders";
import { taper } from "./heroKit";
import { buildChinaMobParts } from "./chinaMobs";

const PI = Math.PI, TAU = PI * 2;
const Z: V3 = [0, 0, 0];
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

const MARBLE = 0xece8de, MARBLE2 = 0xd2ccbe, RED = 0xa8231e, RED2 = 0x7a1612, GOLD = 0xe0a830, GOLD2 = 0xf6d36a, TILE = 0xd9a22a, TILE2 = 0xb07a18,
  TEAL = 0x2f6a62, BLUE = 0x2a4a7a, BRONZE = 0x6e5a2e, ROCK = 0x8a8a84, ROCK2 = 0x5e605c, MOSS = 0x5e8a46, MOSS2 = 0x3e6a34, PINE = 0x2e5a36, PINE2 = 0x1f4428, BLACK = 0x161214;

/** Tekstur lantai granit: lempeng persegi besar bernat, variasi warna halus, lumut di celah, medali naga di pusat. */
function plazaTexture(colosseum: boolean) {
  const S = 1024, c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d")!;
  const r = rng(colosseum ? 75 : 51);
  x.fillStyle = colosseum ? "#b9a888" : "#a9a69c";
  x.fillRect(0, 0, S, S);
  const n = colosseum ? 12 : 16, w = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const v = 0.86 + r() * 0.2;
    const base = colosseum ? [190, 172, 140] : [178, 175, 166];
    x.fillStyle = `rgb(${base.map((b) => Math.round(b * v)).join(",")})`;
    const off = (j % 2) * w * 0.5;
    x.fillRect(i * w + off + 2, j * w + 2, w - 4, w - 4);
    for (let k = 0; k < 6; k++) { x.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "40,40,40"},${r() * 0.06})`; x.fillRect(i * w + off + r() * w, j * w + r() * w, 4 + r() * 22, 3 + r() * 10); }
  }
  x.strokeStyle = "rgba(70,84,50,0.55)"; x.lineWidth = 3;
  for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(0, i * w); x.lineTo(S, i * w); x.stroke(); }
  // medali pusat: lingkaran berlapis, pola awan & naga melingkar disederhanakan (emas pudar)
  x.translate(S / 2, S / 2);
  for (const [rad, col, lw] of [[S * 0.3, "rgba(120,30,24,0.55)", 26], [S * 0.26, "rgba(214,170,70,0.75)", 8], [S * 0.18, "rgba(214,170,70,0.6)", 5], [S * 0.08, "rgba(120,30,24,0.6)", 18]] as const) {
    x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.arc(0, 0, rad, 0, TAU); x.stroke();
  }
  x.strokeStyle = "rgba(214,170,70,0.7)"; x.lineWidth = 6;
  for (let k = 0; k < 8; k++) {
    x.save(); x.rotate((k / 8) * TAU); x.beginPath();
    for (let t = 0; t <= 1; t += 0.05) { const rr = S * (0.09 + t * 0.15), a = t * 2.2; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    x.stroke(); x.restore();
  }
  // persegi bertingkat (pola stempel kekaisaran)
  x.strokeStyle = "rgba(214,170,70,0.65)"; x.lineWidth = 5; x.strokeRect(-S * 0.05, -S * 0.05, S * 0.1, S * 0.1);
  x.strokeRect(-S * 0.03, -S * 0.03, S * 0.06, S * 0.06);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** Puncak karst: tiang batu menjulang bertingkat tak beraturan, lumut hijau di bahu, hutan pinus di puncak. */
function karst(pb: PB, x: number, z: number, h: number, r: number, rnd: () => number) {
  const segs = 4 + Math.floor(rnd() * 3);
  let y = -40, rr = r * 1.35, ox = 0, oz = 0;
  const total = h + 40;
  for (let i = 0; i < segs; i++) {
    const sh = total / segs, r1 = rr * (0.82 + rnd() * 0.12);
    pb.add(cyl(r1, rr, sh, 7), i % 2 ? ROCK : ROCK2, [x + ox, y + sh / 2, z + oz], [0, rnd() * TAU, 0], [1, 1, 0.8 + rnd() * 0.4]);
    // tonjolan tebing & lumut di tiap bahu
    pb.add(sph(r1 * 0.75, 7, 5), i > segs / 2 ? MOSS : MOSS2, [x + ox + (rnd() - 0.5) * r1, y + sh, z + oz + (rnd() - 0.5) * r1], Z, [1, 0.35, 1]);
    y += sh; rr = r1; ox += (rnd() - 0.5) * r * 0.25; oz += (rnd() - 0.5) * r * 0.25;
  }
  // tudung hijau & pinus
  pb.add(sph(rr * 1.05, 9, 6), MOSS, [x + ox, y, z + oz], Z, [1, 0.5, 1]);
  const n = 4 + Math.floor(rnd() * 5);
  for (let k = 0; k < n; k++) {
    const a = rnd() * TAU, d = rnd() * rr * 0.8, px = x + ox + Math.cos(a) * d, pz = z + oz + Math.sin(a) * d, s = 0.7 + rnd() * 0.8;
    pb.add(cyl(0.18 * s, 0.25 * s, 2.2 * s, 5), 0x4a3424, [px, y + 1.1 * s, pz]);
    for (let l = 0; l < 3; l++) pb.add(cone((1.7 - l * 0.45) * s, 1.6 * s, 6), l % 2 ? PINE : PINE2, [px, y + (1.6 + l * 0.9) * s, pz], [0, rnd(), 0], [1, 0.75, 1]);
  }
  return { top: y, cx: x + ox, cz: z + oz, rr };
}
/** Atap pelana-perisai Tiongkok (hip roof) dengan ujung melengkung ke atas & bubungan naga. */
function roof(pb: PB, cx: number, y: number, cz: number, w: number, d: number, h: number, col = TILE, yaw = 0) {
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const P = (lx: number, ly: number, lz: number): V3 => [cx + lx * cs + lz * sn, y + ly, cz - lx * sn + lz * cs];
  // dua lapis: piramida terpancung lebar (emper) + puncak runcing
  pb.add(cone(1, 1, 4, ), col, P(0, h * 0.35, 0), [0, PI / 4 + yaw, 0], [w * 0.75, h * 0.7, d * 0.75]);
  pb.add(cone(1, 1, 4), TILE2, P(0, h * 0.75, 0), [0, PI / 4 + yaw, 0], [w * 0.42, h * 0.55, d * 0.42]);
  pb.add(box(w * 0.42, h * 0.08, 0.25), GOLD, P(0, h * 0.98, 0), [0, yaw, 0]);
  // ujung emper melengkung ke atas di keempat sudut
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    pb.aim(cone(0.28, h * 0.7, 5), col, P(sx * w * 0.5, h * 0.05, sz * d * 0.5), [sx * cs * 0.6 + sz * sn * 0.6, 0.85, -sx * sn * 0.6 + sz * cs * 0.6]);
  }
  // naga penjaga bubungan (chiwen) di kedua ujung
  for (const sx of [-1, 1]) pb.add(box(0.4, 0.9, 0.3), GOLD2, P(sx * w * 0.22, h * 1.1, 0), [0, yaw, sx * 0.3]);
  // bawah emper: tiang penopang dougong biru-hijau
  pb.add(box(w * 0.98, 0.35, d * 0.98), TEAL, P(0, -0.15, 0), [0, yaw, 0]);
  pb.add(box(w * 0.94, 0.18, d * 0.94), BLUE, P(0, -0.4, 0), [0, yaw, 0]);
}
/** Pagoda bertingkat (dipasang di puncak tebing). */
function pagoda(pb: PB, x: number, y: number, z: number, s: number, tiers: number) {
  for (let i = 0; i < tiers; i++) {
    const w = (3.2 - i * 0.42) * s, hy = y + i * 2.3 * s;
    pb.add(box(w * 0.72, 1.6 * s, w * 0.72), i === 0 ? RED2 : RED, [x, hy + 0.8 * s, z]);
    for (const a of [0, PI / 2, PI, PI * 1.5]) pb.add(box(0.5 * s, 0.9 * s, 0.05), GOLD, [x + Math.sin(a) * w * 0.365, hy + 0.9 * s, z + Math.cos(a) * w * 0.365], [0, a, 0]);
    roof(pb, x, hy + 1.7 * s, z, w * 1.15, w * 1.15, 1.1 * s);
  }
  pb.add(cyl(0.06 * s, 0.12 * s, 2.4 * s, 6), GOLD, [x, y + tiers * 2.3 * s + 1.6 * s, z]);
  for (let k = 0; k < 4; k++) pb.add(tor(0.22 * s, 0.05 * s), GOLD, [x, y + tiers * 2.3 * s + (1.0 + k * 0.4) * s, z], [PI / 2, 0, 0]);
}
/** Kuil gantung di tebing (gaya Kuil Gantung Xuankong): panggung merah ditopang tiang kayu panjang. */
function cliffTemple(pb: PB, x: number, y: number, z: number, yaw: number, s: number) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw), sx = Math.cos(yaw), sz = -Math.sin(yaw);
  for (let i = -1; i <= 1; i++) {
    const px = x + sx * i * 3.2 * s, pz = z + sz * i * 3.2 * s, py = y + (i === 0 ? 1.4 : 0) * s;
    pb.add(box(2.8 * s, 2.2 * s, 2.2 * s), RED, [px, py + 1.1 * s, pz], [0, yaw, 0]);
    pb.add(box(2.9 * s, 0.25 * s, 2.6 * s), 0x5a3a22, [px, py, pz], [0, yaw, 0]);
    roof(pb, px, py + 2.3 * s, pz, 3.6 * s, 3.0 * s, 1.3 * s, TILE, yaw);
    for (const k of [-1, 1]) pb.add(cyl(0.08 * s, 0.08 * s, 9 * s, 5), 0x4a3020, [px + sx * k * 1.1 * s + fx * 1.0 * s, py - 4.5 * s, pz + sz * k * 1.1 * s + fz * 1.0 * s]);
  }
  pb.add(box(10 * s, 0.15 * s, 0.9 * s), 0x5a3a22, [x + fx * 1.6 * s, y + 0.2 * s, z + fz * 1.6 * s], [0, yaw, 0]);
}
/** Istana megah (Aula Keharmonisan Tertinggi): teras marmer 3 tingkat, tangga lebar & lempeng naga, aula bertiang merah, atap ganda emas. */
function palace(pb: PB, cx: number, cz: number, s: number) {
  // teras bertingkat dengan pagar
  for (let i = 0; i < 3; i++) {
    const w = (70 - i * 9) * s, d = (34 - i * 5) * s, y = i * 2.4 * s;
    pb.add(box(w, 2.4 * s, d), i % 2 ? MARBLE2 : MARBLE, [cx, y + 1.2 * s, cz]);
    pb.add(box(w + 0.4, 0.3 * s, d + 0.4), MARBLE2, [cx, y + 2.45 * s, cz]);
    for (let k = 0; k < Math.floor(w / (2.4 * s)); k++) {
      const px = cx - w / 2 + k * 2.4 * s;
      if (Math.abs(px - cx) < 7 * s) continue;
      pb.add(box(0.28 * s, 1.1 * s, 0.28 * s), MARBLE, [px, y + 3.0 * s, cz + d / 2]);
    }
    pb.add(box(w * 0.98, 0.18 * s, 0.16 * s), MARBLE, [cx, y + 3.3 * s, cz + d / 2]);
  }
  // tangga tengah lebar + lempeng naga di tengah tangga
  for (let k = 0; k < 18; k++) pb.add(box(16 * s, 0.4 * s, 1.2 * s), k % 2 ? MARBLE : MARBLE2, [cx, k * 0.4 * s + 0.2 * s, cz + 17 * s + 10.5 * s - k * 0.6 * s]);
  pb.add(box(4 * s, 0.25 * s, 11 * s), 0xd8cfb8, [cx, 3.7 * s, cz + 22 * s], [0.58, 0, 0]);
  pb.add(taper([[cx - 1.2 * s, 2 * s, cz + 26 * s], [cx + 1 * s, 3.5 * s, cz + 22.5 * s], [cx - 0.8 * s, 5.2 * s, cz + 19 * s], [cx + 0.6 * s, 6.6 * s, cz + 16 * s]], 0.4 * s, 0.25 * s, 14, 6), GOLD);
  // aula utama
  const hy = 7.2 * s, hw = 44 * s, hd = 18 * s;
  pb.add(box(hw, 9 * s, hd), RED2, [cx, hy + 4.5 * s, cz - 1 * s]);
  for (let k = 0; k < 12; k++) {
    const px = cx - hw / 2 + 1.5 * s + k * (hw - 3 * s) / 11;
    pb.add(cyl(0.65 * s, 0.7 * s, 9 * s, 10), RED, [px, hy + 4.5 * s, cz + hd / 2 + 1.2 * s]);
    pb.add(box(1.6 * s, 0.6 * s, 1.6 * s), MARBLE, [px, hy + 0.3 * s, cz + hd / 2 + 1.2 * s]);
    // pintu kisi emas di antara tiang
    if (k < 11) pb.add(box((hw - 3 * s) / 11 * 0.8, 6 * s, 0.2 * s), k % 2 ? 0xc0402a : 0xb0301c, [px + (hw - 3 * s) / 22, hy + 3.6 * s, cz + hd / 2 + 0.05 * s]);
  }
  pb.add(box(hw + 2 * s, 1.1 * s, 0.6 * s), TEAL, [cx, hy + 9.4 * s, cz + hd / 2 + 1.4 * s]);
  pb.add(box(hw + 2 * s, 0.5 * s, 0.62 * s), GOLD, [cx, hy + 10.1 * s, cz + hd / 2 + 1.42 * s]);
  // papan nama emas di tengah
  pb.add(box(7 * s, 3 * s, 0.4 * s), BLUE, [cx, hy + 13 * s, cz + hd / 2 + 2.6 * s]).add(box(7.6 * s, 3.6 * s, 0.3 * s), GOLD, [cx, hy + 13 * s, cz + hd / 2 + 2.5 * s]);
  roof(pb, cx, hy + 9.6 * s, cz - 0.5 * s, hw + 9 * s, hd + 9 * s, 5 * s);
  roof(pb, cx, hy + 15 * s, cz - 0.5 * s, hw * 0.78, hd * 0.8, 6.5 * s);
  // menara gerbang (que) di kiri-kanan dengan tembok penghubung
  for (const sd of [-1, 1]) {
    const tx = cx + sd * 46 * s, tz = cz + 14 * s;
    pb.add(box(10 * s, 12 * s, 10 * s), RED2, [tx, 6 * s, tz]).add(box(11 * s, 1 * s, 11 * s), MARBLE, [tx, 0.5 * s, tz]);
    roof(pb, tx, 12.2 * s, tz, 14 * s, 14 * s, 4 * s);
    roof(pb, tx, 16.4 * s, tz, 9 * s, 9 * s, 3.4 * s);
    pb.add(box(26 * s, 7 * s, 3 * s), RED2, [cx + sd * 32 * s, 3.5 * s, cz + 14 * s]);
    pb.add(box(27 * s, 1 * s, 3.6 * s), TILE, [cx + sd * 32 * s, 7.4 * s, cz + 14 * s]);
  }
}
/** Gerbang pailou merah berpilar dua dengan atap emas. */
function pailou(pb: PB, x: number, z: number, yaw: number, s: number) {
  const sx = Math.cos(yaw), sz = -Math.sin(yaw);
  for (const k of [-1, 1]) {
    pb.add(cyl(0.38 * s, 0.42 * s, 7 * s, 10), RED, [x + sx * k * 3.4 * s, 3.5 * s, z + sz * k * 3.4 * s]);
    pb.add(box(1.3 * s, 1 * s, 1.3 * s), MARBLE, [x + sx * k * 3.4 * s, 0.5 * s, z + sz * k * 3.4 * s], [0, yaw, 0]);
  }
  pb.add(box(8.4 * s, 0.7 * s, 0.7 * s), TEAL, [x, 6.2 * s, z], [0, yaw, 0]).add(box(8.6 * s, 0.35 * s, 0.75 * s), GOLD, [x, 5.7 * s, z], [0, yaw, 0]);
  pb.add(box(2.4 * s, 1.1 * s, 0.3 * s), BLUE, [x, 5.2 * s, z], [0, yaw, 0]);
  roof(pb, x, 7 * s, z, 9.8 * s, 2.4 * s, 1.6 * s, TILE, yaw);
}
/** Kuali ding perunggu kaki tiga. */
function ding(pb: PB, x: number, z: number, s: number) {
  pb.add(sph(1.1 * s, 14, 10), BRONZE, [x, 1.6 * s, z], Z, [1, 0.75, 1]).add(cyl(1.15 * s, 1.0 * s, 0.4 * s, 14), 0x84703a, [x, 2.15 * s, z]);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; pb.add(cyl(0.13 * s, 0.18 * s, 1.3 * s, 6), BRONZE, [x + Math.cos(a) * 0.6 * s, 0.6 * s, z + Math.sin(a) * 0.6 * s]); }
  for (const k of [-1, 1]) pb.add(tor(0.3 * s, 0.07 * s, PI), 0x84703a, [x + k * 0.8 * s, 2.5 * s, z], [0, PI / 2, 0]);
  pb.add(box(1.8 * s, 0.6 * s, 1.8 * s), MARBLE2, [x, 0.3 * s, z]).add(sph(0.6 * s, 8, 6), 0xff8a30, [x, 2.2 * s, z], Z, [1, 0.3, 1], "glow");
}
/** Singa penjaga batu (shishi). */
function lion(pb: PB, x: number, z: number, yaw: number, s: number) {
  const f = (lx: number, ly: number, lz: number): V3 => [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), ly, z - lx * Math.sin(yaw) + lz * Math.cos(yaw)];
  pb.add(box(2 * s, 1.4 * s, 2.6 * s), MARBLE2, f(0, 0.7 * s, 0), [0, yaw, 0]);
  pb.add(sph(0.75 * s, 10, 8), 0xbab3a2, f(0, 2.2 * s, 0.1 * s), Z, [1, 1.1, 0.9]).add(sph(0.62 * s, 10, 8), 0xbab3a2, f(0, 3.3 * s, 0.35 * s));
  for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; pb.add(sph(0.22 * s, 6, 5), 0xa49c8a, f(Math.cos(a) * 0.55 * s, 3.3 * s + Math.sin(a) * 0.5 * s, 0.1 * s)); }
  pb.add(sph(0.32 * s, 8, 6), 0xa49c8a, f(0.45 * s, 1.75 * s, 0.6 * s));
}
/** Prajurit penjaga statis: gabungan geometri bagian chinaMobs (pose siaga). */
function guardGeometry(kind: 0 | 1 | 4 | 5) {
  const parts = buildChinaMobParts()[kind];
  const lits: THREE.BufferGeometry[] = [], glows: THREE.BufferGeometry[] = [];
  parts.forEach((pt, i) => {
    for (const [src, list] of [[pt.lit, lits], [pt.glow, glows]] as const) {
      if (!src) continue;
      const g = src.clone();
      if (i === 2) g.rotateX(kind === 5 ? -1.3 : -0.25);
      if (i === 3) g.rotateX(kind === 5 ? -1.2 : -0.6);
      g.translate(pt.pivot[0], pt.pivot[1], pt.pivot[2]);
      list.push(g);
    }
  });
  const merge = (l: THREE.BufferGeometry[]) => (l.length ? mergeGeometries(l) : null);
  return { lit: merge(lits), glow: merge(glows) };
}

export interface ChinaScene { group: THREE.Group; update: (t: number, dt: number) => void }
/** radius = jari-jari lantai arena dalam satuan dunia. */
export function createChinaArena(radius: number, mode: "plaza" | "colosseum"): ChinaScene {
  const R = radius, col = mode === "colosseum";
  const group = new THREE.Group();
  group.name = col ? "qin-colosseum-75" : "china-palace-plaza";
  const m = mats();
  const rnd = rng(col ? 7575 : 5151);
  const lit = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: m.grad });
  const add = (pb: PB) => {
    const l = pb.geometry("lit"), gl = pb.geometry("glow");
    if (l) group.add(new THREE.Mesh(l, lit));
    if (gl) group.add(new THREE.Mesh(gl, m.glow));
  };
  // ── lantai arena
  const floorTex = plazaTexture(col);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 1.6, 96), new THREE.MeshLambertMaterial({ map: floorTex }));
  floor.rotation.x = -PI / 2; floor.position.y = 0.004;
  group.add(floor);
  // ── pelataran luar (dataran tinggi) & tebing ke lembah
  const yard = new THREE.Mesh(new THREE.RingGeometry(R + 1.5, R + 70, 96, 1), new THREE.MeshLambertMaterial({ color: col ? 0x8f8270 : 0x8c8a80 }));
  yard.rotation.x = -PI / 2; yard.position.y = -0.02;
  group.add(yard);
  const grassRing = new THREE.Mesh(new THREE.RingGeometry(R + 70, R + 95, 96, 1), new THREE.MeshLambertMaterial({ color: 0x5e8a46 }));
  grassRing.rotation.x = -PI / 2; grassRing.position.y = -0.05;
  group.add(grassRing);
  {
    // bibir tebing dataran tinggi: bongkahan batu & pinus di tepi
    const pb = new PB();
    for (let i = 0; i < 80; i++) {
      const a = (i / 80) * TAU + rnd() * 0.05, r0 = R + 93 + rnd() * 4;
      pb.add(cyl(3 + rnd() * 2, 5 + rnd() * 2, 30, 6), i % 2 ? ROCK : ROCK2, [Math.cos(a) * r0, -15, Math.sin(a) * r0], [0, rnd() * TAU, 0]);
      if (i % 3 === 0) for (let l = 0; l < 3; l++) pb.add(cone(2.2 - l * 0.6, 2, 6), l % 2 ? PINE : PINE2, [Math.cos(a) * (r0 - 4), 1 + l * 1.2, Math.sin(a) * (r0 - 4)]);
    }
    add(pb);
  }
  // ── lautan awan di lembah
  const cloudSea = new THREE.Mesh(new THREE.RingGeometry(R + 90, 520, 64, 1), new THREE.MeshLambertMaterial({ color: 0xf2f0ea, emissive: 0x6a6a70, transparent: true, opacity: 0.92 }));
  cloudSea.rotation.x = -PI / 2; cloudSea.position.y = -22;
  group.add(cloudSea);
  // ── pegunungan karst + kuil & pagoda di tebing
  {
    const pb = new PB();
    const tops: { top: number; cx: number; cz: number; rr: number; a: number }[] = [];
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * TAU + (rnd() - 0.5) * 0.12, dist = 150 + rnd() * 110 + (i % 3) * 25;
      const h = 45 + rnd() * 70 + (i % 5 === 0 ? 40 : 0), r = 7 + rnd() * 9;
      const t = karst(pb, Math.cos(a) * dist, Math.sin(a) * dist, h, r, rnd);
      tops.push({ ...t, a });
    }
    // gugusan puncak dekat yang lebih dramatis di kiri & kanan (membingkai arena)
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1, a = side * (PI / 2) + (rnd() - 0.5) * 1.2, dist = R + 105 + rnd() * 40;
      const t = karst(pb, Math.cos(a) * dist, Math.sin(a) * dist, 35 + rnd() * 45, 5 + rnd() * 5, rnd);
      tops.push({ ...t, a });
    }
    // pagoda di puncak & kuil gantung di sisi tebing
    tops.forEach((t, i) => {
      if (i % 4 === 0) pagoda(pb, t.cx, t.top + 0.5, t.cz, 1.2 + (i % 3) * 0.3, 3 + (i % 3));
      else if (i % 7 === 3) cliffTemple(pb, t.cx - Math.cos(t.a) * t.rr * 0.9, t.top - 18, t.cz - Math.sin(t.a) * t.rr * 0.9, Math.atan2(-Math.cos(t.a), -Math.sin(t.a)), 1.4);
    });
    // pegunungan jauh berlapis (siluet biru kabut)
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU, dist = 360 + rnd() * 60;
      pb.add(cone(50 + rnd() * 40, 90 + rnd() * 80, 5), i % 2 ? 0x7a8ea0 : 0x8a9cae, [Math.cos(a) * dist, 0, Math.sin(a) * dist], [0, rnd(), 0]);
    }
    add(pb);
  }
  // ── air terjun di tebing dekat
  const falls: THREE.Mesh[] = [];
  {
    const fallMat = new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.7, depthWrite: false });
    for (let i = 0; i < 4; i++) {
      const a = (i % 2 ? 1 : -1) * (PI / 2 + 0.3 + i * 0.12), dist = R + 120 + i * 12;
      const f = new THREE.Mesh(new THREE.PlaneGeometry(5, 60), fallMat.clone());
      f.position.set(Math.cos(a) * dist, 5, Math.sin(a) * dist);
      f.lookAt(0, 5, 0);
      group.add(f); falls.push(f);
      const mist = glowSprite(0xffffff, 26, 0.45);
      mist.position.set(Math.cos(a) * dist, -20, Math.sin(a) * dist);
      group.add(mist);
    }
  }
  // ── kabut berarak di antara puncak
  const mists: THREE.Sprite[] = [];
  for (let i = 0; i < 18; i++) {
    const s = glowSprite(0xffffff, 60 + rnd() * 50, 0.32);
    s.userData["a"] = rnd() * TAU; s.userData["d"] = 170 + rnd() * 120; s.userData["h"] = 5 + rnd() * 30; s.userData["sp"] = (0.004 + rnd() * 0.006) * (i % 2 ? 1 : -1);
    group.add(s); mists.push(s);
  }

  if (!col) {
    // ═══════════ MODE PLAZA (Lantai 51-74) ═══════════
    const pb = new PB();
    // pagar marmer putih (dengan 4 celah gerbang)
    const posts = Math.round((TAU * (R + 1.6)) / 2.6);
    for (let i = 0; i < posts; i++) {
      const a = (i / posts) * TAU, near = [0, PI / 2, PI, PI * 1.5].some((g) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 0.13);
      if (near) continue;
      const x = Math.cos(a) * (R + 1.8), z = Math.sin(a) * (R + 1.8);
      pb.add(box(0.36, 1.25, 0.36), MARBLE, [x, 0.62, z], [0, -a, 0]).add(sph(0.22, 8, 6), MARBLE, [x, 1.36, z]);
      const a2 = ((i + 0.5) / posts) * TAU;
      pb.add(box(0.14, 0.8, 2.3), MARBLE2, [Math.cos(a2) * (R + 1.8), 0.6, Math.sin(a2) * (R + 1.8)], [0, -a2, 0]);
      pb.add(box(0.2, 0.12, 2.5), MARBLE, [Math.cos(a2) * (R + 1.8), 1.05, Math.sin(a2) * (R + 1.8)], [0, -a2, 0]);
    }
    pb.add(cyl(R + 2.3, R + 2.6, 0.3, 96), MARBLE2, [0, -0.1, 0]);
    // gerbang pailou di 3 sisi (utara = tangga istana)
    pailou(pb, 0, R + 3.5, 0, 1.3); pailou(pb, R + 3.5, 0, PI / 2, 1.3); pailou(pb, -(R + 3.5), 0, PI / 2, 1.3);
    // istana megah di utara (di belakang arena)
    palace(pb, 0, -(R + 48), 1.15);
    // singa penjaga di kaki tangga
    lion(pb, -11, -(R + 9), 0, 1.1); lion(pb, 11, -(R + 9), 0, 1.1);
    // kuali dupa & tiang lentera di sekeliling
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + PI / 8, r0 = R + 9;
      ding(pb, Math.cos(a) * r0, Math.sin(a) * r0, 1.1);
    }
    add(pb);
    // tiang panji & lentera merah menyala
    const lanternPB = new PB();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU, r0 = R + 5.5, x = Math.cos(a) * r0, z = Math.sin(a) * r0;
      lanternPB.add(cyl(0.12, 0.16, 7, 6), RED2, [x, 3.5, z]).add(box(0.9, 0.12, 0.12), GOLD, [x, 6.6, z], [0, -a, 0]);
      lanternPB.add(sph(0.5, 10, 8), 0xff4a2a, [x, 5.9, z], Z, [1, 1.2, 1], "glow").add(cyl(0.3, 0.3, 0.12, 8), GOLD, [x, 6.5, z]).add(cyl(0.3, 0.3, 0.12, 8), GOLD, [x, 5.3, z]);
      const s = glowSprite(0xff7040, 2.6, 0.55); s.position.set(x, 5.9, z); group.add(s);
    }
    add(lanternPB);
  } else {
    // ═══════════ MODE COLOSSEUM (Lantai 75) ═══════════
    const pb = new PB();
    // dinding podium berpanel merah-hitam & lis emas
    pb.add(cyl(R + 2.2, R + 2.2, 4, 96, ), BLACK, [0, 2, 0]);
    pb.add(cyl(R + 2.3, R + 2.3, 0.5, 96), GOLD, [0, 4.1, 0]);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      pb.add(box(3.4, 2.4, 0.2), i % 2 ? RED2 : RED, [Math.cos(a) * (R + 1.65), 2, Math.sin(a) * (R + 1.65)], [0, -a + PI / 2, 0]);
      pb.add(box(0.8, 0.8, 0.22), GOLD, [Math.cos(a) * (R + 1.6), 2, Math.sin(a) * (R + 1.6)], [0, -a + PI / 2, PI / 4]);
    }
    // tribun bertingkat
    const rows = 14;
    for (let k = 0; k < rows; k++) {
      const r0 = R + 3 + k * 1.5, y = 4.4 + k * 1.05;
      pb.add(cyl(r0 + 1.5, r0 + 1.5, 1.05, 80), k % 2 ? 0x9a8a72 : 0x8a7a64, [0, y - 0.52, 0]);
    }
    const topR = R + 3 + rows * 1.5, topY = 4.4 + rows * 1.05;
    // dinding luar & menara sudut
    pb.add(cyl(topR + 2, topR + 2.5, topY + 6, 80), RED2, [0, (topY + 6) / 2 - 0.5, 0]);
    pb.add(cyl(topR + 2.4, topR + 2.4, 0.8, 80), GOLD, [0, topY + 5.6, 0]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + PI / 8, x = Math.cos(a) * (topR + 2), z = Math.sin(a) * (topR + 2);
      pb.add(box(6, topY + 12, 6), RED2, [x, (topY + 12) / 2, z], [0, -a, 0]);
      roof(pb, x, topY + 12.2, z, 9, 9, 3.6, TILE, -a);
    }
    // balkon kaisar di utara
    pb.add(box(18, 6, 8), RED, [0, topY - 2, -(R + 8)]).add(box(19, 0.8, 9), GOLD, [0, topY + 1.2, -(R + 8)]);
    roof(pb, 0, topY + 6.5, -(R + 8), 22, 11, 4);
    for (let k = -2; k <= 2; k++) pb.add(cyl(0.45, 0.5, 6, 10), RED, [k * 4, topY + 4, -(R + 4.6)]);
    // tiang naga di tepi arena (8) — naga emas melilit tiang merah
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU, x = Math.cos(a) * (R + 1.2), z = Math.sin(a) * (R + 1.2);
      pb.add(cyl(0.7, 0.8, 10, 12), RED, [x, 5, z]).add(cyl(1.0, 1.0, 0.5, 12), GOLD, [x, 10.1, z]);
      const pts: V3[] = [];
      for (let k = 0; k <= 16; k++) { const u = k / 16, aa = u * TAU * 2.2 + a; pts.push([x + Math.cos(aa) * 0.95, 1 + u * 9, z + Math.sin(aa) * 0.95]); }
      pb.add(taper(pts, 0.32, 0.12, 48, 6), GOLD);
      pb.add(sph(0.5, 10, 8), GOLD2, pts[16]!, Z, [1, 0.8, 1.4]);
    }
    // anglo api raksasa
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + PI / 4, x = Math.cos(a) * (R - 1), z = Math.sin(a) * (R - 1);
      pb.add(cyl(1.3, 0.6, 1.4, 12), BRONZE, [x, 1.6, z]).add(cyl(0.3, 0.5, 1.2, 8), BRONZE, [x, 0.6, z]).add(sph(1.1, 10, 8), 0xffa040, [x, 2.4, z], Z, [1, 0.6, 1], "glow");
      const s = glowSprite(0xff8030, 7, 0.75); s.position.set(x, 3.2, z); group.add(s);
    }
    // istana jauh di utara di balik tribun (tetap "di depan istana")
    palace(pb, 0, -(topR + 70), 1.3);
    add(pb);
  }
  // ── panji kerajaan berkibar (kain hitam-merah, lambang emas)
  const banners: THREE.Mesh[] = [];
  {
    const bannerGeo = new THREE.PlaneGeometry(1.6, 4.2, 1, 6); bannerGeo.translate(0.8, -2.1, 0);
    const n = col ? 16 : 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.12, r0 = col ? R + 3 + 14 * 1.5 + 1 : R + 7, y = col ? 4.4 + 14 * 1.05 + 9 : 7.5;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, col ? 9 : 8, 6), new THREE.MeshLambertMaterial({ color: 0x3a2214 }));
      pole.position.set(Math.cos(a) * r0, y - (col ? 4.5 : 4), Math.sin(a) * r0);
      group.add(pole);
      const flag = new THREE.Mesh(bannerGeo, new THREE.MeshLambertMaterial({ color: i % 2 ? 0x1a1414 : 0xa01e1a, side: THREE.DoubleSide, emissive: 0x1a0606 }));
      flag.position.set(Math.cos(a) * r0, y, Math.sin(a) * r0);
      flag.userData["ph"] = rnd() * TAU;
      group.add(flag); banners.push(flag);
    }
  }
  // ── prajurit yang menjaga (di luar arena)
  {
    const kinds = [1, 0, 4, 5] as const;
    for (const k of kinds) {
      const gg = guardGeometry(k);
      const spots: { x: number; z: number; yaw: number; s: number }[] = [];
      if (!col) {
        const n = 26;
        for (let i = 0; i < n; i++) {
          if (i % kinds.length !== kinds.indexOf(k)) continue;
          const a = (i / n) * TAU + 0.06, r0 = R + 4.2;
          if ([0, PI / 2, PI, PI * 1.5].some((g) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 0.16)) continue;
          spots.push({ x: Math.cos(a) * r0, z: Math.sin(a) * r0, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), s: 1.15 });
        }
        // barisan pengawal di sepanjang tangga istana
        if (k === 1 || k === 4) for (let j = 0; j < 7; j++) for (const sd of [-1, 1]) spots.push({ x: sd * (k === 1 ? 10 : 13), z: -(R + 12 + j * 4.5), yaw: sd > 0 ? -PI / 2 : PI / 2, s: 1.2 });
      } else {
        // pengawal berdiri di atas dinding podium & di gerbang balkon kaisar
        const n = 24;
        for (let i = 0; i < n; i++) {
          if (i % kinds.length !== kinds.indexOf(k)) continue;
          const a = (i / n) * TAU + 0.13, r0 = R + 2.4;
          spots.push({ x: Math.cos(a) * r0, z: Math.sin(a) * r0, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), s: 1.1 });
        }
      }
      for (const [geo, mat] of [[gg.lit, lit], [gg.glow, m.glow]] as const) {
        if (!geo || !spots.length) continue;
        const im = new THREE.InstancedMesh(geo, mat, spots.length);
        const o = new THREE.Object3D();
        spots.forEach((s, i) => { o.position.set(s.x, col ? 4.35 : 0, s.z); o.rotation.set(0, s.yaw, 0); o.scale.setScalar(s.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
        im.instanceMatrix.needsUpdate = true;
        group.add(im);
      }
    }
  }
  // ── penonton Colosseum (bersorak, bergoyang)
  let crowd: THREE.InstancedMesh | null = null;
  let crowdHeads: THREE.InstancedMesh | null = null;
  const crowdSeats: { x: number; y: number; z: number; yaw: number; ph: number }[] = [];
  if (col) {
    const bodyPB = new PB();
    bodyPB.add(cyl(0.22, 0.34, 0.9, 6), 0xffffff, [0, 0.45, 0]).add(sph(0.1, 6, 4), 0xffffff, [0.28, 1.0, 0.05]).add(sph(0.1, 6, 4), 0xffffff, [-0.28, 1.0, 0.05]);
    const headPB = new PB();
    headPB.add(sph(0.17, 8, 6), 0xe8c0a0, [0, 1.08, 0]).add(cyl(0.1, 0.14, 0.12, 6), 0x1a1210, [0, 1.27, 0]);
    const rows = 14;
    for (let k = 0; k < rows; k++) {
      const r0 = R + 3.6 + k * 1.5, y = 4.4 + k * 1.05, n = Math.floor((TAU * r0) / 1.0);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + k * 0.37;
        // kosongkan area balkon kaisar & gerbang
        if (Math.abs(Math.atan2(Math.sin(a + PI / 2), Math.cos(a + PI / 2))) < 0.32) continue;
        if (rnd() < 0.12) continue;
        crowdSeats.push({ x: Math.cos(a) * r0, y, z: Math.sin(a) * r0, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), ph: rnd() * TAU });
      }
    }
    crowd = new THREE.InstancedMesh(bodyPB.geometry("lit")!, new THREE.MeshLambertMaterial({ color: 0xffffff }), crowdSeats.length);
    crowdHeads = new THREE.InstancedMesh(headPB.geometry("lit")!, new THREE.MeshLambertMaterial({ vertexColors: true }), crowdSeats.length);
    const palette = [0xa8231e, 0x2a3a6a, 0x3a6a4a, 0xd8c8a0, 0x6a3a7a, 0x1a1a1a, 0xc87a2a, 0x8a1a1a];
    const c = new THREE.Color();
    crowdSeats.forEach((_, i) => crowd!.setColorAt(i, c.setHex(palette[i % palette.length]!)));
    for (const im of [crowd, crowdHeads]) { im.frustumCulled = false; group.add(im); }
  }
  // ── burung bangau putih beterbangan
  const BN = 24;
  const birdBody = new THREE.InstancedMesh(new THREE.SphereGeometry(0.4, 8, 6).scale(0.6, 0.55, 1.9), new THREE.MeshLambertMaterial({ color: 0xf4f2ec }), BN);
  const wingG = new THREE.BoxGeometry(2.0, 0.04, 0.6); wingG.translate(1.0, 0, 0);
  const wingMat = new THREE.MeshLambertMaterial({ color: 0xeeeae2 });
  const wingL = new THREE.InstancedMesh(wingG, wingMat, BN), wingR = new THREE.InstancedMesh(wingG, wingMat, BN);
  for (const im of [birdBody, wingL, wingR]) { im.frustumCulled = false; group.add(im); }
  const birds = Array.from({ length: BN }, (_, i) => ({ cx: (rnd() - 0.5) * 120, cz: (rnd() - 0.5) * 120, rad: 30 + rnd() * 60, h: 22 + rnd() * 30, sp: (0.05 + rnd() * 0.07) * (i % 2 ? 1 : -1), ph: rnd() * TAU, sc: 0.9 + rnd() * 0.6 }));
  const bm = new THREE.Matrix4(), bq = new THREE.Quaternion(), be = new THREE.Euler(), bv = new THREE.Vector3(), bs = new THREE.Vector3();
  const o = new THREE.Object3D();
  let frame = 0;

  return {
    group,
    update(t: number) {
      frame++;
      banners.forEach((f) => { f.rotation.y = Math.sin(t * 1.6 + (f.userData["ph"] as number)) * 0.35 + 0.4; f.rotation.z = Math.sin(t * 2.3 + (f.userData["ph"] as number)) * 0.05; });
      mists.forEach((s) => {
        const a = (s.userData["a"] as number) + t * (s.userData["sp"] as number), d = s.userData["d"] as number;
        s.position.set(Math.cos(a) * d, (s.userData["h"] as number) + Math.sin(t * 0.2 + d) * 2, Math.sin(a) * d);
      });
      falls.forEach((f, i) => { (f.material as THREE.MeshBasicMaterial).opacity = 0.6 + Math.sin(t * 7 + i) * 0.08; });
      birds.forEach((bd, i) => {
        const a = bd.ph + t * bd.sp, x = bd.cx + Math.cos(a) * bd.rad, z = bd.cz + Math.sin(a) * bd.rad, y = bd.h + Math.sin(t * 0.4 + i) * 2;
        const yaw = Math.atan2(-Math.sin(a) * Math.sign(bd.sp), Math.cos(a) * Math.sign(bd.sp));
        const bank = -Math.sign(bd.sp) * 0.25;
        const flap = Math.sin(t * 0.5 + i * 1.3) > 0.2 ? Math.sin(t * 5 + i) * 0.6 : 0.05;
        bs.setScalar(bd.sc);
        be.set(0, yaw, bank, "YXZ"); bq.setFromEuler(be); bv.set(x, y, z);
        bm.compose(bv, bq, bs); birdBody.setMatrixAt(i, bm);
        be.set(0, yaw, bank + flap, "YXZ"); bq.setFromEuler(be); bm.compose(bv, bq, bs); wingL.setMatrixAt(i, bm);
        be.set(0, yaw + PI, -bank + flap, "YXZ"); bq.setFromEuler(be); bm.compose(bv, bq, bs); wingR.setMatrixAt(i, bm);
      });
      birdBody.instanceMatrix.needsUpdate = wingL.instanceMatrix.needsUpdate = wingR.instanceMatrix.needsUpdate = true;
      // penonton bersorak: diperbarui selang satu frame agar ringan
      if (crowd && crowdHeads && frame % 2 === 0) {
        crowdSeats.forEach((s, i) => {
          const j = Math.max(0, Math.sin(t * 6 + s.ph)) * 0.35;
          o.position.set(s.x, s.y + j, s.z); o.rotation.set(0, s.yaw, Math.sin(t * 3 + s.ph) * 0.08); o.scale.setScalar(1.25); o.updateMatrix();
          crowd!.setMatrixAt(i, o.matrix); crowdHeads!.setMatrixAt(i, o.matrix);
        });
        crowd.instanceMatrix.needsUpdate = crowdHeads.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

/** Tema langit (world.ts): pagi cerah pegunungan — langit biru jernih, matahari hangat, kabut putih kebiruan. */
export const CHINA_THEME = {
  skyBot: 0xdfe8ee, skyMid: 0x8ab4d8, skyTop: 0x3a6aa8, cloud: 0xf4f4f0, sun: 0xfff0c8, fog: 0xc8d6e0,
  hemiSky: 0xf0f4ff, hemiGnd: 0x6a6a52, hemiInt: 1.5, dlCol: 0xfff0d8, dlInt: 2.0,
  floor: 0xffffff, stone: 0x8a8a84, ruin: 0xb0aca0, rune1: 0xe0a830, rune2: 0xfff0c0, cry: 0xe0a830, cryEm: 0x6a4a10,
  mote1: 0xffffff, mote2: 0xffe8c0, fall: 0.15, stars: 0, eclipse: 0, voidHole: 0, grass: false,
} as const;
/** Tema Colosseum Qin (Lantai 75): senja keemasan dramatis di atas pegunungan. */
export const QIN_THEME = {
  skyBot: 0xffc07a, skyMid: 0xc8705a, skyTop: 0x3a2a5a, cloud: 0xffd8b0, sun: 0xffe0a0, fog: 0xd8a888,
  hemiSky: 0xffe8c8, hemiGnd: 0x5a3a2a, hemiInt: 1.45, dlCol: 0xffd8a8, dlInt: 2.1,
  floor: 0xffffff, stone: 0x8a7a64, ruin: 0xa8906a, rune1: 0xff5a3a, rune2: 0xffd080, cry: 0xffb060, cryEm: 0x6a2a10,
  mote1: 0xffd8a0, mote2: 0xff8a60, fall: 0.2, stars: 0, eclipse: 0, voidHole: 0, grass: false,
} as const;