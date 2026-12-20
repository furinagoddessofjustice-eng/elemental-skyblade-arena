// Source path: src/game/scene/urukDetail.ts

// REVISI URUK HD v3 — lapisan detail kota Uruk (mengikuti foto referensi malam & prompt "Upgrade and expand"):
//  1. AULA SINGGASANA MONUMENTAL berdepan terbuka: deretan tiang lazuardi bergalur bertepi emas, lantai MOZAIK marmer
//     bermotif emas, pita RELIEF singa & jin bersayap, PERMADANI SUTRA merah-emas yang berayun, anglo dupa emas berkaki
//     tiga dengan api & asap, undakan singgasana emas bertingkat (sekarang benar-benar di BELAKANG aula, sama dengan tabrakan).
//  2. 9 JEMBATAN LENGKUNG detail: 4 di kanal melingkar + 2 di kanal cabang (6 jembatan kanal) + 3 di parit istana —
//     geladak melengkung sesuai tinggi lantai engine, lengkung batu bervousoir, dinding spandrel bata, pagar lazuardi
//     bertiang dengan bola emas, obor di ujung.
//  3. VEGETASI: kurma yang pelepahnya bergoyang tertiup angin (shader), rumpun PAPIRUS di tepi kanal & sungai, daun
//     & bunga TERATAI di kanal/parit/kolam, semak gurun berbunga di pelataran.
//  4. AIR: buih tepi beranimasi di kanal, parit & tepi Eufrat; DERMAGA kayu dengan PERAHU ALANG-ALANG yang terayun;
//     kolam suci istana dengan undakan batu terendam, bingkai ubin lazuardi, PANCURAN singa emas & pantulan obor.
//  5. LADANG: rumpun gandum/jelai yang bergoyang, saluran air kayu (talang) melintasi petak-petak sawah.
//  6. JALAN: batu tepi (kerb) menyusuri jalan melingkar & jalan radial.
import * as THREE from "three";
import { cone, cyl, glowSprite, sph, type V3 } from "./builders";
import { addFire, merge, palm, put, rng } from "./oasisKit";
import * as W from "../urukWorld";
import { mosaicTexture, reliefTexture, softTexture, tapestryTexture } from "./urukTextures";

const PI = Math.PI,
  TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const { CY, CITY_ROT, toWorld } = W;
const P = (f: number, s: number, y: number): V3 => {
  const [x, z] = toWorld(f, s);
  return [x, y, z];
};
const yawL = (th: number) => CITY_ROT - th;
const ROT: V3 = [0, CITY_ROT, 0];
const lam = () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

/** waktu bersama untuk semua shader goyang (angin) di lapisan detail */
export const SWAY = { uT: { value: 0 }, uWind: { value: 1 } };
/** sisipkan goyangan angin ke vertex shader Lambert: bobot dari atribut "sw" (0 pangkal … 1 ujung) */
function swayMat(base: THREE.MeshLambertMaterial, amp: number, instanced = false) {
  base.onBeforeCompile = (sh) => {
    sh.uniforms["uT"] = SWAY.uT;
    sh.uniforms["uWind"] = SWAY.uWind;
    sh.vertexShader = sh.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uT; uniform float uWind;" +
          (instanced ? "" : "\nattribute float sw;"),
      )
      .replace(
        "#include <begin_vertex>",
        instanced
          ? `#include <begin_vertex>
        { vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]); float w = clamp(position.y / 2.4, 0.0, 1.0); w *= w;
          float ph = ip.x * 0.071 + ip.z * 0.053;
          transformed.x += (sin(uT * 1.7 + ph) * 0.6 + sin(uT * 3.1 + ph * 2.0) * 0.25) * ${amp.toFixed(3)} * w * uWind;
          transformed.z += cos(uT * 1.3 + ph) * ${(amp * 0.6).toFixed(3)} * w * uWind; }`
          : `#include <begin_vertex>
        { float ph = position.x * 0.043 + position.z * 0.061;
          float g = sin(uT * 1.1 + ph) * 0.6 + sin(uT * 2.3 + ph * 1.7) * 0.3 + sin(uT * 4.7 + ph * 3.1) * 0.1;
          transformed.x += g * ${amp.toFixed(3)} * sw * uWind;
          transformed.z += cos(uT * 0.9 + ph) * ${(amp * 0.7).toFixed(3)} * sw * uWind;
          transformed.y -= abs(g) * ${(amp * 0.15).toFixed(3)} * sw * uWind; }`,
      );
  };
  return base;
}
/** gabung geometri + atribut bobot goyang "sw" (pangkal 0 → ujung 1, dari tinggi relatif tiap pohon) */
function mergeSway(list: THREE.BufferGeometry[], weights: Float32Array[]) {
  const total = weights.reduce((a, w) => a + w.length, 0);
  const SW = new Float32Array(total);
  let o = 0;
  for (const w of weights) {
    SW.set(w, o);
    o += w.length;
  }
  const g = merge(list);
  g.setAttribute("sw", new THREE.BufferAttribute(SW, 1));
  return g;
}
/** KURMA BERGOYANG: kumpulkan palm() ke daftar terpisah + hitung bobot goyang per titik */
export class SwayPalms {
  L: THREE.BufferGeometry[] = [];
  Wt: Float32Array[] = [];
  add(x: number, y0: number, z: number, h: number, r: () => number, rich = 1) {
    const n0 = this.L.length;
    palm(this.L, x, y0, z, h, r, rich);
    for (let i = n0; i < this.L.length; i++) {
      const p = this.L[i]!.getAttribute("position") as THREE.BufferAttribute;
      const w = new Float32Array(p.count);
      for (let k = 0; k < p.count; k++) {
        const u = Math.max(0, (p.getY(k) - y0) / (h * 1.05));
        w[k] = Math.min(1.4, u * u * u);
      }
      this.Wt.push(w);
    }
  }
  build(group: THREE.Object3D) {
    if (!this.L.length) return;
    const m = new THREE.Mesh(mergeSway(this.L, this.Wt), swayMat(lam(), 0.55));
    m.frustumCulled = false;
    group.add(m);
  }
}

// ================================================================================================ AULA SINGGASANA
/** tiang bergalur (24 galur) — permukaan beralur tajam (normal datar per segi) */
function flutedColumn(rad: number, h: number) {
  const g = new THREE.CylinderGeometry(rad, rad * 1.04, h, 48, 6, true);
  const p = g.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      a = Math.atan2(z, x),
      k = 1 - 0.085 * Math.pow(Math.abs(Math.sin(12 * a)), 0.7);
    p.setXYZ(i, x * k, p.getY(i), z * k);
  }
  g.deleteAttribute("normal");
  return g;
}
export function buildThroneHall(
  group: THREE.Group,
  anim: ((t: number) => void)[],
  detail: number,
): THREE.Mesh {
  const L: THREE.BufferGeometry[] = [];
  const PL = W.PALACE,
    FL = PL.floorY,
    // REVISI URUK HD v4: bata aula disamakan dengan bata ziggurat (puncak istana tak lagi beda warna)
    WALL = 0xc29d6e,
    LAP = 0x2456b8,
    LAP2 = 0x1a3f8e,
    GLD = 0xe8bc58,
    GLD2 = 0xc8922a,
    MAR = 0xf0e8d8,
    MAR2 = 0xdcd2bc;
  const box = (f: number, s: number, y0: number, ws: number, h: number, df: number, col: number) =>
    put(L, new THREE.BoxGeometry(ws, h, df), col, P(f, s, y0 + h / 2), ROT);
  const palaceTop = () => PL.floorY + 1.35 + 5.6;
  const cf = (PL.f0 + PL.f1) / 2,
    WF = PL.f1 - PL.f0,
    WS = PL.s1 - PL.s0,
    inF0 = PL.f0 + PL.wall,
    inS = PL.s1 - PL.wall;
  // --- pelat lantai marmer + MOZAIK (tekstur emas & lazuardi)
  box(cf, 0, FL - 0.4, WS + 2, 0.4, WF + 2, MAR2);
  {
    const tex = mosaicTexture();
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(inS * 2, PL.f1 - inF0),
      new THREE.MeshLambertMaterial({
        map: tex,
        color: tex ? 0xffffff : MAR,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    m.rotation.order = "YXZ";
    m.rotation.set(-PI / 2, CITY_ROT, 0);
    m.position.set(...P((PL.f1 + inF0) / 2, 0, FL + 0.012));
    group.add(m);
  }
  // permadani merah berbingkai emas dari muka depan ke undakan
  const d0 = PL.dais.f[0]!;
  box((PL.f1 + d0) / 2, 0, FL + 0.02, 4.6, 0.05, PL.f1 - d0, GLD);
  box((PL.f1 + d0) / 2, 0, FL + 0.025, 3.9, 0.05, PL.f1 - d0, 0x8a1c1c);
  for (let k = 0; k < 7; k++) box(d0 + 1.6 + k * 3.3, 0, FL + 0.03, 1.6, 0.05, 1.6, 0xd9a83a);
  // --- UNDAKAN SINGGASANA: 3 anak tangga marmer bertepi emas dari dinding belakang (cocok dgn palaceDaisY)
  PL.dais.f.forEach((df, i) => {
    const h = 0.45 * (i + 1),
      len = df - inF0,
      w = PL.dais.s * 2 - i * 0.6;
    box((inF0 + df) / 2, 0, FL, w, h, len, i % 2 ? MAR : MAR2);
    box(df - 0.06, 0, FL + h - 0.08, w + 0.04, 0.1, 0.14, GLD); // bibir emas
    box(df - 0.05, 0, FL + h * 0.5 - 0.05, w + 0.02, 0.1, 0.12, LAP); // pita lazuardi di muka anak tangga
    for (const sd of [-1, 1])
      box((inF0 + df) / 2, sd * (w / 2 - 0.05), FL + h - 0.08, 0.14, 0.1, len, GLD);
  });
  // singa emas kecil penjaga undakan
  for (const sd of [-1, 1]) {
    const [x, , z] = P(d0 + 0.6, sd * (PL.dais.s + 0.6), 0);
    put(L, new THREE.BoxGeometry(0.9, 0.9, 0.9), GLD2, [x, FL + 0.45, z], ROT);
    put(L, sph(0.42, 10, 8), GLD, [x, FL + 1.25, z], ROT, [1.1, 0.8, 1.4]);
    put(L, sph(0.36, 10, 8), GLD, P(d0 + 1.0, sd * (PL.dais.s + 0.6), FL + 1.65), ROT);
  }
  // --- DINDING (belakang, kiri, kanan): bata krem, pita lazuardi & emas
  const wall = (f0: number, f1: number, s0: number, s1: number) => {
    box((f0 + f1) / 2, (s0 + s1) / 2, FL - 0.3, s1 - s0, PL.h + 0.3, f1 - f0, WALL);
    box((f0 + f1) / 2, (s0 + s1) / 2, FL + PL.h - 2.6, s1 - s0 + 0.3, 1.3, f1 - f0 + 0.3, LAP);
    box((f0 + f1) / 2, (s0 + s1) / 2, FL + PL.h - 1.2, s1 - s0 + 0.4, 0.3, f1 - f0 + 0.4, GLD);
    box((f0 + f1) / 2, (s0 + s1) / 2, FL + 0.0, s1 - s0 + 0.12, 0.9, f1 - f0 + 0.12, LAP2);
    box((f0 + f1) / 2, (s0 + s1) / 2, FL + 0.9, s1 - s0 + 0.16, 0.14, f1 - f0 + 0.16, GLD);
  };
  wall(PL.f0, PL.f1, PL.s0, PL.s0 + PL.wall);
  wall(PL.f0, PL.f0 + PL.wall, PL.s0, PL.s1);
  wall(PL.f0, PL.f1, PL.s1 - PL.wall, PL.s1);
  // pilaster emas di dinding samping (irama vertikal)
  for (const sd of [-1, 1])
    for (let f = PL.f0 + 3; f < PL.f1 - 1; f += 4)
      box(f, sd * (inS - 0.12), FL + 0.9, 0.25, PL.h - 3.6, 0.7, GLD2);
  // --- MUKA DEPAN TERBUKA: balok ambang lazuardi-emas di atas tiang depan + anak tangga marmer ke serambi
  box(PL.f1 - 0.9, 0, FL + PL.h - 3.4, WS, 3.4, 1.8, WALL);
  box(PL.f1 - 0.05, 0, FL + PL.h - 3.0, WS - 1, 1.3, 0.2, LAP);
  box(PL.f1 + 0.02, 0, FL + PL.h - 1.55, WS - 1, 0.3, 0.2, GLD);
  for (let k = 0; k < 15; k++) {
    const s = -WS / 2 + 1.6 + k * ((WS - 3.2) / 14);
    const [x, , z] = P(PL.f1 + 0.08, s, 0);
    put(L, sph(0.32, 10, 6), 0xf4ecd8, [x, FL + PL.h - 2.35, z], ROT, [1, 1, 0.3]);
    put(L, sph(0.13, 8, 6), GLD, [x, FL + PL.h - 2.35, z], ROT, [1, 1, 0.5]);
  }
  box(PL.f1 + 0.5, 0, FL - 0.4, WS - 3, 0.4, 1.4, MAR);
  // --- TIANG LAZUARDI BERGALUR bertepi emas: deret depan + 8 tiang dalam
  const column = (f: number, s: number, rad: number) => {
    const [x, , z] = P(f, s, 0),
      H = PL.h - 3.4;
    put(L, cyl(rad * 1.45, rad * 1.6, 0.35, 24), GLD2, [x, FL + 0.17, z]);
    put(L, cyl(rad * 1.25, rad * 1.4, 0.4, 24), GLD, [x, FL + 0.55, z]);
    put(L, new THREE.TorusGeometry(rad * 1.18, 0.09, 6, 28), GLD, [x, FL + 0.8, z], [PI / 2, 0, 0]);
    put(L, flutedColumn(rad, H - 2.2), LAP, [x, FL + 0.75 + (H - 2.2) / 2, z]);
    for (const y of [FL + 3.2, FL + 6.6])
      put(L, new THREE.TorusGeometry(rad * 1.02, 0.07, 6, 28), GLD, [x, y, z], [PI / 2, 0, 0]);
    // kapital: daun palem emas melengkung + abakus
    const yc = FL + 0.75 + H - 2.2;
    put(L, new THREE.TorusGeometry(rad * 1.05, 0.1, 6, 28), GLD, [x, yc, z], [PI / 2, 0, 0]);
    put(L, cyl(rad * 1.7, rad * 1.05, 1.0, 24), GLD, [x, yc + 0.5, z]);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU;
      put(
        L,
        new THREE.BoxGeometry(0.16, 0.9, 0.08),
        GLD2,
        [x + Math.cos(a) * rad * 1.45, yc + 0.55, z + Math.sin(a) * rad * 1.45],
        [0.35 * Math.sin(a), -a, -0.35 * Math.cos(a)],
      );
    }
    put(L, new THREE.BoxGeometry(rad * 3.8, 0.55, rad * 3.8), GLD2, [x, yc + 1.27, z], ROT);
    put(L, new THREE.BoxGeometry(rad * 3.4, 0.5, rad * 3.4), LAP2, [x, yc + 1.75, z], ROT);
  };
  for (const s of PL.front) column(PL.f1 - 0.9, s, 0.78);
  for (const [f, s] of PL.cols) column(f, s, 0.72);
  // REVISI URUK HD v5 (GLITCH "TEMBOK TAK TERLIHAT" DI DEPAN AULA): kotak tabrakan serambi (4 tiang), 2 lamassu & 4 menara
  // sudut aula sudah ada di urukWorld tetapi TIDAK PERNAH DIGAMBAR → karakter tertahan benda tak kasatmata. Kini semuanya
  // dibangun tepat di kotak tabrakannya: serambi bertiang + atap ambang, lamassu banteng bersayap, menara sudut bergerigi.
  {
    const PF = PL.f1 + 4.5;
    for (const s of [-11, -6.5, 6.5, 11]) column(PF, s, 0.72);
    const yL = FL + PL.h - 3.4;
    box(PF, 0, yL, 25, 1.8, 2.0, WALL);
    box(PF + 1.02, 0, yL + 0.4, 24, 1.0, 0.1, LAP);
    box(PF + 1.05, 0, yL + 1.5, 24.4, 0.25, 0.14, GLD);
    box((PL.f1 + PF) / 2 + 0.4, 0, FL + PL.h - 1.6, 25, 0.7, PF - PL.f1 + 1.6, WALL); // atap serambi
    box((PL.f1 + PF) / 2 + 0.4, 0, FL + PL.h - 0.9, 25.4, 0.3, PF - PL.f1 + 2.0, GLD);
    for (let k = 0; k < 13; k++) {
      const [x, , z] = P(PF + 1.08, -11.5 + k * (23 / 12), 0);
      put(L, sph(0.3, 10, 6), 0xf4ecd8, [x, yL + 0.9, z], ROT, [1, 1, 0.3]);
      put(L, sph(0.12, 8, 6), GLD, [x, yL + 0.9, z], ROT, [1, 1, 0.5]);
    }
    // LAMASSU: banteng bersayap berkepala manusia bermahkota tanduk, di atas alas lazuardi (menghadap tangga)
    for (const sd of [-1, 1]) {
      const fc = PL.f1 + 1.9,
        sc = sd * (PL.door + 1.6);
      box(fc, sc, FL, 1.6, 0.7, 3.4, LAP2);
      box(fc, sc, FL + 0.7, 1.7, 0.12, 3.5, GLD);
      box(fc - 0.2, sc, FL + 1.5, 1.15, 1.35, 2.6, 0xd8c8a8); // badan
      for (const lf of [-1, 1])
        for (const ls of [-1, 1]) box(fc - 0.2 + lf * 0.95, sc + ls * 0.38, FL + 0.82, 0.35, 0.75, 0.35, 0xccbc9a); // kaki
      // sayap bergaris bulu (dua sisi, menyapu ke belakang & atas)
      for (const ws of [-1, 1])
        for (let q = 0; q < 4; q++) {
          const g = new THREE.BoxGeometry(0.1, 0.32, 2.6 - q * 0.35);
          g.rotateX(-0.42);
          put(L, g, q % 2 ? GLD2 : 0xe4d6b6, P(fc - 0.55 - q * 0.05, sc + ws * 0.62, FL + 2.3 + q * 0.33), ROT);
        }
      put(L, sph(0.42, 12, 10), 0xe0d2b2, P(fc + 1.25, sc, FL + 3.0)); // kepala
      put(L, new THREE.BoxGeometry(0.62, 0.7, 0.32), 0x3a2a1e, P(fc + 1.45, sc, FL + 2.55), ROT); // janggut keriting
      put(L, cyl(0.38, 0.42, 0.62, 14), GLD, [...P(fc + 1.22, sc, FL + 3.55)] as V3); // mahkota bertanduk
      for (let q = 0; q < 3; q++) put(L, new THREE.TorusGeometry(0.4, 0.05, 6, 18), GLD2, P(fc + 1.22, sc, FL + 3.33 + q * 0.18), [PI / 2, 0, 0]);
    }
    // MENARA SUDUT aula (6 × 6 m, lebih tinggi dari atap) — bata, pita lazuardi & emas, gerigi bertingkat Babilonia
    for (const ef of [PL.f0, PL.f1])
      for (const es of [PL.s0, PL.s1]) {
        const H = PL.h + 6;
        box(ef, es, FL - 0.3, 6, H + 0.3, 6, WALL);
        box(ef, es, FL + H - 4.2, 6.3, 1.4, 6.3, LAP);
        box(ef, es, FL + H - 2.6, 6.4, 0.3, 6.4, GLD);
        box(ef, es, FL + 0.0, 6.12, 0.9, 6.12, LAP2);
        for (let k = -1; k <= 1; k++)
          for (const sd of [-1, 1]) {
            box(ef + k * 2.1, es + sd * 2.75, FL + H, 0.5, 1.4, 1.1, 0xc6a272);
            box(ef + sd * 2.75, es + k * 2.1, FL + H, 1.1, 1.4, 0.5, 0xc6a272);
          }
        put(L, cyl(0.5, 0.3, 0.5, 10), GLD, P(ef, es, FL + H + 0.25));
        const [fx, fy, fz] = P(ef, es, FL + H + 0.6);
        addFire(group, anim, fx, fy, fz, 1.8, true);
      }
    // BALDAKIN emas di atas singgasana: 4 tiang ramping + atap bertepi lazuardi & cakram bersayap
    const tf = PL.throne.f,
      top = palaceTop();
    for (const df of [-2.2, 2.4])
      for (const ds of [-4.6, 4.6]) {
        const [x, , z] = P(tf + df, ds, 0);
        const y0 = W.palaceDaisY(tf + df, ds);
        put(L, cyl(0.16, 0.2, top - y0, 12), GLD, [x, (top + y0) / 2, z]);
        put(L, cyl(0.32, 0.32, 0.25, 12), GLD2, [x, y0 + 0.12, z]);
      }
    box(tf + 0.1, 0, top, 9.8, 0.4, 5.2, GLD2);
    box(tf + 0.1, 0, top + 0.4, 10.2, 0.35, 5.6, LAP);
    box(tf + 0.1, 0, top + 0.75, 9.4, 0.25, 4.8, GLD);
    for (const sd of [-1, 1]) {
      const g = new THREE.BoxGeometry(3.2, 0.5, 0.12);
      g.rotateZ(sd * -0.25);
      put(L, g, GLD, P(tf + 2.75, sd * 1.9, top + 1.45), ROT);
    }
    put(L, new THREE.TorusGeometry(0.6, 0.12, 8, 24), GLD, P(tf + 2.75, 0, top + 1.5), ROT);
    put(L, sph(0.42, 12, 10), 0xffd870, P(tf + 2.75, 0, top + 1.5), Z, [1, 1, 0.4]);
  }
  // cakram matahari Babilonia emas di dinding belakang
  {
    const [x, , z] = P(inF0 + 0.15, 0, 0);
    put(L, new THREE.TorusGeometry(3.4, 0.22, 8, 48), GLD, [x, FL + 10.2, z], ROT);
    put(L, new THREE.TorusGeometry(2.2, 0.14, 8, 40), GLD, [x, FL + 10.2, z], ROT);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TAU;
      const [qx, , qz] = P(inF0 + 0.18, Math.cos(a) * 2.8, 0);
      put(
        L,
        new THREE.BoxGeometry(0.16, 1.1, 0.08),
        GLD2,
        [qx, FL + 10.2 + Math.sin(a) * 2.8, qz],
        [0, CITY_ROT, a + PI / 2],
      );
    }
    put(L, sph(1.1, 16, 12), 0xffd870, P(inF0 + 0.2, 0, FL + 10.2), Z, [0.25, 1, 1]);
  }
  const mesh = new THREE.Mesh(merge(L), lam());
  group.add(mesh);

  // --- PITA RELIEF singa & jin bersayap (tekstur) di dinding dalam
  const rtex = reliefTexture();
  if (rtex) {
    const mk = (len: number, f: number, s: number, th: number) => {
      const t = rtex.clone();
      t.needsUpdate = true;
      t.repeat.set(len / 12, 1);
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(len, 3.0),
        new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -2 }),
      );
      m.position.set(...P(f, s, FL + 5.2));
      m.rotation.y = yawL(th);
      group.add(m);
    };
    for (const sd of [-1, 1])
      mk(PL.f1 - inF0 - 1, (PL.f1 + inF0) / 2, sd * (inS - 0.03), sd > 0 ? -PI / 2 : PI / 2);
    for (const sd of [-1, 1]) mk(9, inF0 + 0.03, sd * 10.5, 0);
  }
  // --- PERMADANI SUTRA merah-emas berayun (shader gelombang, ujung atas terpaku)
  const ttex = tapestryTexture();
  const tapU = { uT: { value: 0 } };
  const tapMat = new THREE.MeshLambertMaterial({
    map: ttex,
    color: ttex ? 0xffffff : 0x8e1620,
    side: THREE.DoubleSide,
  });
  tapMat.onBeforeCompile = (sh) => {
    sh.uniforms["uT"] = tapU.uT;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uT;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      { float w = 1.0 - uv.y; w = w * w; float ph = modelMatrix[3][0] * 0.3 + modelMatrix[3][2] * 0.2;
        transformed.z += (sin(uT * 1.4 + position.x * 0.9 + position.y * 0.7 + ph) * 0.09 + sin(uT * 2.7 + position.y * 1.3 + ph) * 0.04) * w; }`,
      );
  };
  const tap = (f: number, s: number, th: number, w: number, h: number, top: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 10, 16), tapMat);
    m.position.set(...P(f, s, top - h / 2));
    m.rotation.y = yawL(th);
    group.add(m);
    // batang gantungan emas
    const rod = new THREE.Mesh(
      cyl(0.07, 0.07, w + 0.6, 8),
      new THREE.MeshLambertMaterial({ color: GLD }),
    );
    rod.position.set(...P(f, s, top + 0.05));
    rod.rotation.set(0, yawL(th), PI / 2, "YXZ");
    group.add(rod);
  };
  tap(inF0 + 0.25, 0, 0, 7.5, 7.6, FL + 8.0); // di belakang singgasana
  for (const sd of [-1, 1])
    for (const f of [-1, 5, 11])
      tap(f, sd * (inS - 0.28), sd > 0 ? -PI / 2 : PI / 2, 2.6, 6.2, FL + 11.0);
  for (const sd of [-1, 1]) tap(PL.f1 - 0.2, sd * 13.6, 0, 2.2, 7.5, FL + PL.h - 3.5); // panji di muka depan
  // --- ANGLO DUPA emas berkaki tiga: api + asap dupa naik berliuk
  const smokeTex = softTexture();
  const smoke: { s: THREE.Sprite; x: number; z: number; y: number; ph: number }[] = [];
  {
    const BL: THREE.BufferGeometry[] = [];
    for (const [f, s] of PL.braziers) {
      const [x, , z] = P(f, s, 0);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * TAU;
        put(
          BL,
          cyl(0.05, 0.07, 1.6, 6),
          GLD2,
          [x + Math.cos(a) * 0.32, FL + 0.75, z + Math.sin(a) * 0.32],
          [Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22],
        );
        put(BL, sph(0.09, 6, 5), GLD, [x + Math.cos(a) * 0.5, FL + 0.06, z + Math.sin(a) * 0.5]);
      }
      put(
        BL,
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.05, 0),
            new THREE.Vector2(0.45, 0.1),
            new THREE.Vector2(0.62, 0.38),
            new THREE.Vector2(0.66, 0.46),
            new THREE.Vector2(0.58, 0.46),
          ],
          20,
        ),
        GLD,
        [x, FL + 1.45, z],
      );
      put(BL, new THREE.TorusGeometry(0.62, 0.05, 6, 24), GLD2, [x, FL + 1.9, z], [PI / 2, 0, 0]);
      put(BL, sph(0.38, 10, 6), 0x3a1608, [x, FL + 1.8, z], Z, [1.3, 0.35, 1.3]);
      addFire(group, anim, x, FL + 1.8, z, 1.1, true);
      for (let k = 0; k < 3; k++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: smokeTex,
            color: 0xb8aea0,
            transparent: true,
            opacity: 0,
            depthWrite: false,
          }),
        );
        sp.userData["fire"] = true;
        group.add(sp);
        smoke.push({ s: sp, x, z, y: FL + 2.4, ph: k / 3 + f * 0.1 });
      }
    }
    group.add(new THREE.Mesh(merge(BL), lam()));
  }
  anim.push((t) => {
    tapU.uT.value = t;
    for (const m of smoke) {
      const u = (t * 0.16 + m.ph) % 1;
      m.s.position.set(
        m.x + Math.sin(t * 0.7 + m.ph * 9) * 0.5 * u,
        m.y + u * 6.5,
        m.z + Math.cos(t * 0.6 + m.ph * 7) * 0.5 * u,
      );
      const sc = 0.7 + u * 2.6;
      m.s.scale.set(sc, sc, 1);
      m.s.material.opacity = Math.sin(u * PI) * 0.22;
    }
  });
  void detail;
  // --- atap aula (disembunyikan saat kamera masuk) + langit-langit balok cedar
  const RL: THREE.BufferGeometry[] = [];
  put(RL, new THREE.BoxGeometry(WS + 1.0, 1.0, WF + 1.0), 0xb08a5c, P(cf, 0, FL + PL.h + 0.5), ROT);
  put(RL, new THREE.BoxGeometry(WS + 1.4, 0.45, WF + 1.4), GLD, P(cf, 0, FL + PL.h + 1.15), ROT);
  for (let f = PL.f0 + 2; f < PL.f1; f += 2.6)
    put(RL, new THREE.BoxGeometry(WS - 2, 0.5, 0.45), 0x6a4426, P(f, 0, FL + PL.h - 0.25), ROT);
  const roof = new THREE.Mesh(merge(RL), lam());
  group.add(roof);
  return roof;
}

// ================================================================================================ JEMBATAN LENGKUNG
interface Span {
  /** pusat lokal */
  cf: number;
  cs: number;
  /** arah sepanjang bentang (satuan, lokal) */
  af: number;
  as: number;
  /** setengah bentang tabrakan (u = ±1) */
  half: number;
  /** setengah lebar geladak */
  hw: number;
  hump: number;
}
export function bridgeSpans(): Span[] {
  const out: Span[] = [];
  const C = W.CANAL,
    M = W.MOAT;
  for (const a of W.RING_BRIDGES) {
    const mid = (C.r0 + C.r1) / 2;
    out.push({
      cf: Math.cos(a) * mid,
      cs: Math.sin(a) * mid,
      af: Math.cos(a),
      as: Math.sin(a),
      half: (C.r1 - C.r0) / 2 + 1,
      hw: C.bridgeW,
      hump: W.ARCH.ring,
    });
  }
  for (const a of C.spokes)
    out.push({
      cf: Math.cos(a) * W.SPOKE_BRIDGE_R,
      cs: Math.sin(a) * W.SPOKE_BRIDGE_R,
      af: -Math.sin(a),
      as: Math.cos(a),
      half: C.spokeW + 1,
      hw: 5.5,
      hump: W.ARCH.spoke,
    });
  for (const a of W.MOAT_BRIDGES) {
    const mid = (M.i + M.o) / 2;
    out.push({
      cf: Math.cos(a) * mid,
      cs: Math.sin(a) * mid,
      af: Math.round(Math.cos(a)),
      as: Math.round(Math.sin(a)),
      half: (M.o - M.i) / 2 + 1,
      hw: M.bridgeW,
      hump: W.ARCH.moat,
    });
  }
  return out;
}
export function buildBridges(group: THREE.Group, anim: ((t: number) => void)[]) {
  const L: THREE.BufferGeometry[] = [];
  const STONE = 0xd6c098,
    STONE2 = 0xb89c74,
    BRICK = 0xa88458,
    LAP = 0x2456b8,
    GLD = 0xe0b048;
  /** kotak miring 3D dari titik lokal A ke B (lebar w, tebal t), condong mengikuti kemiringan */
  const seg = (
    f0: number,
    s0: number,
    y0: number,
    f1: number,
    s1: number,
    y1: number,
    w: number,
    t: number,
    col: number,
  ) => {
    const len = Math.hypot(f1 - f0, s1 - s0);
    const g = new THREE.BoxGeometry(w, t, Math.hypot(len, y1 - y0) + 0.02);
    g.rotateX(-Math.atan2(y1 - y0, len));
    g.rotateY(yawL(Math.atan2(s1 - s0, f1 - f0)));
    const [x, , z] = P((f0 + f1) / 2, (s0 + s1) / 2, 0);
    g.translate(x, (y0 + y1) / 2, z);
    put(L, g, col);
  };
  const spans = bridgeSpans();
  for (const b of spans) {
    const cf_ = -b.as,
      cs_ = b.af; // arah melintang
    const at = (u: number, lat: number): [number, number] => [
      b.cf + b.af * u * b.half + cf_ * lat,
      b.cs + b.as * u * b.half + cs_ * lat,
    ];
    const yAt = (u: number) =>
      Math.abs(u) <= 1 ? W.archY(u, b.hump) : CY + 0.8 - (Math.abs(u) - 1) * 4 * 0.5;
    const NS = 12,
      U0 = -1.14,
      U1 = 1.14;
    for (let i = 0; i < NS; i++) {
      const ua = U0 + ((U1 - U0) * i) / NS,
        ub = U0 + ((U1 - U0) * (i + 1)) / NS;
      const [fa, sa] = at(ua, 0),
        [fb, sb] = at(ub, 0);
      const ya = yAt(ua),
        yb = yAt(ub);
      seg(fa, sa, ya - 0.06, fb, sb, yb - 0.06, b.hw * 2, 0.12, STONE); // permukaan geladak (batu kapur)
      seg(fa, sa, ya - 0.55, fb, sb, yb - 0.55, b.hw * 2 + 0.3, 0.8, STONE2); // badan geladak
      for (const sd of [-1, 1]) {
        const lat = sd * (b.hw - 0.3);
        const [pa, qa] = at(ua, lat),
          [pb, qb] = at(ub, lat);
        seg(pa, qa, ya + 0.45, pb, qb, yb + 0.45, 0.5, 0.9, LAP); // pagar lazuardi
        seg(pa, qa, ya + 0.95, pb, qb, yb + 0.95, 0.66, 0.14, GLD); // tutup pagar emas
        // dinding spandrel bata di bawah geladak
        const lat2 = sd * (b.hw + 0.1);
        const [ra, ta] = at(ua, lat2),
          [rb, tb] = at(ub, lat2);
        seg(
          ra,
          ta,
          (ya + CY - 1.2) / 2 - 0.4,
          rb,
          tb,
          (yb + CY - 1.2) / 2 - 0.4,
          0.3,
          Math.max(0.4, (ya + yb) / 2 - CY + 0.4),
          BRICK,
        );
      }
    }
    // tiang pagar berbola emas
    for (let k = -3; k <= 3; k++) {
      const u = k / 3;
      for (const sd of [-1, 1]) {
        const [f, s] = at(u, sd * (b.hw - 0.3)),
          y = yAt(u);
        const [x, , z] = P(f, s, 0);
        put(L, new THREE.BoxGeometry(0.7, 1.3, 0.7), LAP, [x, y + 0.6, z], ROT);
        put(L, sph(0.22, 10, 8), GLD, [x, y + 1.42, z]);
      }
    }
    // LENGKUNG BATU di kedua sisi: cincin vousoir (batu baji) + kunci emas di puncak
    for (const sd of [-1, 1]) {
      const lat = sd * (b.hw + 0.28);
      const NV = 13,
        R = b.half * 0.82,
        rise = 1.55 + b.hump * 0.6,
        base = CY - 1.0;
      for (let k = 0; k < NV; k++) {
        const a0 = PI - (k / NV) * PI,
          a1 = PI - ((k + 1) / NV) * PI;
        const [fa, sa] = at((Math.cos(a0) * R) / b.half, lat),
          [fb, sb] = at((Math.cos(a1) * R) / b.half, lat);
        seg(
          fa,
          sa,
          base + Math.sin(a0) * rise,
          fb,
          sb,
          base + Math.sin(a1) * rise,
          0.5,
          0.55,
          k === NV >> 1 ? GLD : k % 2 ? STONE : STONE2,
        );
      }
      // pangkal (abutmen) di kedua tepi
      for (const u of [-1.08, 1.08]) {
        const [f, s] = at(u, sd * (b.hw - 0.2));
        const [x, , z] = P(f, s, 0);
        put(
          L,
          new THREE.BoxGeometry(1.4, 2.4, 1.4),
          STONE2,
          [x, CY - 0.5, z],
          [0, yawL(Math.atan2(b.as, b.af)), 0],
        );
      }
    }
    // obor di ujung jembatan (diagonal)
    for (const sd of [-1, 1]) {
      const [f, s] = at(sd * 1.12, sd * (b.hw + 0.6));
      const [x, , z] = P(f, s, 0);
      put(L, cyl(0.12, 0.16, 2.4, 8), 0x3a2a1a, [x, CY + 1.2, z]);
      put(L, cyl(0.36, 0.2, 0.4, 10), GLD, [x, CY + 2.55, z]);
      addFire(group, anim, x, CY + 2.7, z, 1.0, true);
    }
  }
  group.add(new THREE.Mesh(merge(L), lam()));
}

// ================================================================================================ BUIH TEPI AIR
const foamMat = (U: { uT: { value: number }; uNight: { value: number } }) =>
  new THREE.ShaderMaterial({
    uniforms: U,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uT; uniform float uNight; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        float x = vUv.x, a = vUv.y;
        float wave = 0.5 + 0.5 * sin(a * 1.3 - uT * 1.6 + n(vec2(a * 0.2, uT * 0.1)) * 4.0);
        float lace = n(vec2(a * 2.2 - uT * 0.5, x * 5.0 + uT * 0.3)) * n(vec2(a * 5.0 + uT * 0.4, x * 9.0));
        float band = smoothstep(0.0, 0.18, x) * (1.0 - smoothstep(0.25 + wave * 0.45, 0.95, x));
        float al = band * (0.35 + lace * 1.4) * (0.55 + 0.45 * wave);
        vec3 c = mix(vec3(0.95, 0.97, 0.95), vec3(0.45, 0.55, 0.7), uNight);
        gl_FragColor = vec4(c * al * 0.38 * (1.0 - uNight * 0.55), 1.0);
      }`,
  });
/** pita buih di sepanjang garis tepi (titik lokal f,s + arah ke air), lebar w */
function foamStrip(pts: [number, number, number, number][], y: number, w: number) {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const [f, s, nf, ns] = pts[i]!;
    if (i) acc += Math.hypot(f - pts[i - 1]![0], s - pts[i - 1]![1]);
    const a = P(f, s, y),
      b = P(f + nf * w, s + ns * w, y);
    pos.push(...a, ...b);
    uv.push(0, acc, 1, acc);
    if (i) {
      const o = (i - 1) * 2;
      idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ================================================================================================ PERAHU ALANG-ALANG
function reedBoat(): THREE.BufferGeometry {
  const L: THREE.BufferGeometry[] = [];
  const REED = 0xc8a860,
    REED2 = 0xa88848,
    TIE = 0x5a3a1e;
  for (const lat of [-0.32, 0, 0.32]) {
    const pts = [];
    for (let k = 0; k <= 12; k++) {
      const u = k / 12 - 0.5,
        z = u * 6.2;
      pts.push(
        new THREE.Vector3(
          lat * (1 - Math.abs(u) * 1.4),
          0.25 + Math.pow(Math.abs(u) * 2, 3.2) * 1.0 - (lat === 0 ? 0.08 : 0),
          z,
        ),
      );
    }
    const c = new THREE.CatmullRomCurve3(pts);
    const tg = new THREE.TubeGeometry(c, 24, lat === 0 ? 0.3 : 0.24, 8, false);
    // ujung meruncing
    const p = tg.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i),
        k = 1 - Math.pow(Math.abs(z) / 3.2, 4) * 0.85;
      const cp = c.getPointAt(Math.min(1, Math.max(0, z / 6.2 + 0.5)));
      p.setXYZ(i, cp.x + (p.getX(i) - cp.x) * k, cp.y + (p.getY(i) - cp.y) * k, z);
    }
    tg.deleteAttribute("normal");
    put(L, tg, lat === 0 ? REED : REED2);
  }
  for (let k = -5; k <= 5; k++) {
    const z = k * 0.52,
      u = z / 6.2,
      y = 0.25 + Math.pow(Math.abs(u) * 2, 3.2) * 1.0;
    put(L, new THREE.TorusGeometry(0.42 * (1 - Math.abs(u) * 1.2), 0.04, 4, 12), TIE, [0, y, z]);
  }
  put(L, new THREE.BoxGeometry(0.75, 0.06, 1.6), 0x8a6a40, [0, 0.52, 0.3]);
  put(L, cyl(0.035, 0.035, 3.6, 5), 0x5a4026, [0.15, 1.2, -0.6], [0.5, 0, 0.15]);
  return merge(L);
}

// ================================================================================================ DETAIL KOTA
export interface DetailHooks {
  /** kumpulan geometri statis kota (digabung oleh urukCity) */
  L: THREE.BufferGeometry[];
  palms: SwayPalms;
  waterU: { uT: { value: number }; uNight: { value: number } };
}
export function buildCityDetail(
  group: THREE.Group,
  anim: ((t: number) => void)[],
  detail: number,
  H: DetailHooks,
) {
  const r = rng(77031);
  const L = H.L;
  const LY = W.urukLayout();
  const C = W.CANAL,
    M = W.MOAT;
  const nearBridge = (f: number, s: number, pad: number) =>
    bridgeSpans().some((b) => {
      const df = f - b.cf,
        ds = s - b.cs;
      const along = df * b.af + ds * b.as,
        lat = -df * b.as + ds * b.af;
      return Math.abs(along) < b.half + pad && Math.abs(lat) < b.hw + pad;
    });
  const spans = bridgeSpans();
  void spans;

  // ------------------------------------------------------------ BUIH TEPI: kanal melingkar, kanal cabang, parit, kolam, Eufrat
  {
    const geos: THREE.BufferGeometry[] = [];
    const NS = 360;
    for (const [rr, dir] of [
      [C.r0, 1],
      [C.r1, -1],
    ] as const) {
      const pts: [number, number, number, number][] = [];
      for (let i = 0; i <= NS; i++) {
        const th = (i / NS) * TAU,
          c = Math.cos(th),
          s = Math.sin(th);
        pts.push([c * rr, s * rr, c * dir, s * dir]);
      }
      geos.push(foamStrip(pts, CY + 0.2, 1.3));
    }
    for (const a of C.spokes)
      for (const sd of [-1, 1]) {
        const c = Math.cos(a),
          s = Math.sin(a),
          pts: [number, number, number, number][] = [];
        for (let rr = C.r1 + 0.5; rr <= C.spokeTo; rr += 2)
          pts.push([c * rr - s * sd * C.spokeW, s * rr + c * sd * C.spokeW, s * sd, -c * sd]);
        geos.push(foamStrip(pts, CY + 0.2, 1.0));
      }
    const sq = (h: number, dir: number) => {
      const pts: [number, number, number, number][] = [];
      const cs: [number, number][] = [
        [h, h],
        [-h, h],
        [-h, -h],
        [h, -h],
        [h, h],
      ];
      for (let k = 0; k < 4; k++) {
        const [f0, s0] = cs[k]!,
          [f1, s1] = cs[k + 1]!;
        const nf = -(f0 + f1) / 2 / h,
          ns = -(s0 + s1) / 2 / h;
        for (let q = 0; q <= 20; q++) {
          const u = q / 20;
          pts.push([
            f0 + (f1 - f0) * u,
            s0 + (s1 - s0) * u,
            Math.round(nf) * dir,
            Math.round(ns) * dir,
          ]);
        }
      }
      geos.push(foamStrip(pts, CY + 0.2, 1.1));
    };
    sq(M.i, -1);
    sq(M.o, 1);
    // tepi Eufrat dekat kota: garis pantai dicari dari tinggi tanah (perpotongan dengan muka air -0.55)
    const RIV = W.riverPath();
    for (const sd of [-1, 1]) {
      const pts: [number, number, number, number][] = [];
      const flush = () => {
        if (pts.length > 3) {
          const g = new THREE.BufferGeometry();
          const pos: number[] = [],
            uv: number[] = [],
            idx: number[] = [];
          pts.forEach(([x, z, nx, nz], i) => {
            pos.push(x, -0.52, z, x + nx * 2.2, -0.52, z + nz * 2.2);
            uv.push(0, i * 3, 1, i * 3);
            if (i) {
              const o = (i - 1) * 2;
              idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
            }
          });
          g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
          g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
          g.setIndex(idx);
          geos.push(g);
        }
        pts.length = 0;
      };
      for (let i = 1; i < RIV.length - 1; i += 2) {
        const [x, z] = RIV[i]!,
          [x2, z2] = RIV[i + 1]!,
          [x0, z0] = RIV[i - 1]!;
        let tx = x2 - x0,
          tz = z2 - z0;
        const tl = Math.hypot(tx, tz) || 1;
        tx /= tl;
        tz /= tl;
        const nx = -tz * sd,
          nz = tx * sd;
        const [lf, ls] = W.toLocal(x, z);
        if (Math.hypot(lf, ls) > W.FLAT_R + 30 || W.onRiverBridge(x + nx * 22, z + nz * 22)) {
          flush();
          continue;
        }
        let d = 26;
        for (let k = 0; k < 14; k++) {
          const gy = W.groundY(x + nx * d, z + nz * d);
          d += gy > -0.55 ? -0.5 : 0.5;
        }
        pts.push([x + nx * d, z + nz * d, -nx, -nz]);
      }
      flush();
    }
    const fm = foamMat(H.waterU);
    for (const g of geos) {
      const m = new THREE.Mesh(g, fm);
      m.renderOrder = 2;
      group.add(m);
    }
  }

  // ------------------------------------------------------------ KOLAM SUCI ISTANA (parit): dasar ubin, undakan terendam, bingkai lazuardi
  {
    const LAP = 0x2456b8,
      LAPD = 0x173a7a,
      GLD = 0xe0b048,
      STONE = 0xcbb48a;
    const sides: [number, number][] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    const mid = (M.i + M.o) / 2,
      wd = M.o - M.i;
    for (const [nf, ns] of sides) {
      const along = (u: number, d: number): [number, number] => [nf * d - ns * u, ns * d + nf * u];
      const len = M.o * 2;
      // dasar kolam ubin lazuardi gelap
      {
        const [f, s] = along(0, mid);
        put(
          L,
          new THREE.BoxGeometry(nf ? wd : len, 0.2, nf ? len : wd),
          LAPD,
          P(f, s, CY - 1.7),
          ROT,
        );
      }
      // undakan terendam (3 anak tangga) menyusuri tepi dalam
      for (let k = 0; k < 3; k++) {
        const [f, s] = along(0, M.i + 0.45 + k * 0.9);
        const hgt = 1.45 - k * 0.42;
        put(
          L,
          new THREE.BoxGeometry(nf ? 0.9 : len - 2, hgt, nf ? len - 2 : 0.9),
          k % 2 ? STONE : 0xb8a07a,
          P(f, s, CY - 1.6 + hgt / 2),
          ROT,
        );
      }
      // bingkai ubin lazuardi + garis emas (tepi dalam & luar)
      for (const d of [M.i - 0.45, M.o + 0.45]) {
        const [f, s] = along(0, d);
        const ln = d * 2 + 0.9;
        put(
          L,
          new THREE.BoxGeometry(nf ? 0.9 : ln, 0.32, nf ? ln : 0.9),
          LAP,
          P(f, s, CY + 0.02),
          ROT,
        );
        put(
          L,
          new THREE.BoxGeometry(nf ? 0.95 : ln, 0.07, nf ? ln : 0.95),
          GLD,
          P(f, s, CY + 0.36),
          ROT,
        );
      }
    }
    // PANCURAN SINGA EMAS: kepala singa di tepi dalam memancurkan air melengkung ke kolam
    const arcs: THREE.BufferGeometry[] = [];
    const lionPos: [number, number, number, number][] = [];
    for (const [nf, ns] of sides)
      for (const u of [-34, 34]) {
        const f = nf * (M.i - 0.6) - ns * u,
          s = ns * (M.i - 0.6) + nf * u;
        if (nf === 1 && Math.abs(s) < W.ZIG.stair.w + 3) continue;
        lionPos.push([f, s, nf, ns]);
      }
    for (const [f, s, nf, ns] of lionPos) {
      const [x, , z] = P(f, s, 0);
      put(L, new THREE.BoxGeometry(1.1, 1.6, 1.1), LAP, [x, CY + 0.8, z], ROT);
      put(L, new THREE.BoxGeometry(1.25, 0.15, 1.25), GLD, [x, CY + 1.65, z], ROT);
      const [hx, , hz] = P(f + nf * 0.55, s + ns * 0.55, 0);
      put(L, sph(0.42, 12, 10), GLD, [hx, CY + 1.25, hz], Z, [1, 1, 1]);
      put(
        L,
        new THREE.TorusGeometry(0.42, 0.13, 6, 16),
        0xc8922a,
        [hx, CY + 1.25, hz],
        [0, yawL(Math.atan2(ns, nf)), 0],
      );
      const [mx, , mz] = P(f + nf * 0.9, s + ns * 0.9, 0);
      put(L, sph(0.18, 8, 6), 0xc8922a, [mx, CY + 1.15, mz]);
      // lengkung air (parabola)
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 10; k++) {
        const u = k / 10;
        const [ax, , az] = P(f + nf * (0.95 + u * 3.2), s + ns * (0.95 + u * 3.2), 0);
        pts.push(new THREE.Vector3(ax, CY + 1.15 + u * 0.5 - u * u * 1.45, az));
      }
      arcs.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.09, 6, false));
    }
    const jetU = { uT: H.waterU.uT };
    const jet = new THREE.ShaderMaterial({
      uniforms: jetU,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uT; varying vec2 vUv;
        void main(){ float s = 0.55 + 0.45 * sin(vUv.x * 40.0 - uT * 14.0); float edge = sin(vUv.y * 3.14159);
          gl_FragColor = vec4(mix(vec3(0.55, 0.78, 0.95), vec3(1.0), s * 0.6), (0.35 + s * 0.4) * edge); }`,
    });
    for (const g of arcs) group.add(new THREE.Mesh(g, jet));
    // obor di sudut kolam + pantulan obor bergetar di permukaan air
    const glowT = softTexture();
    for (const sf of [-1, 1])
      for (const ss of [-1, 1]) {
        const f = sf * (M.o + 1.6),
          s = ss * (M.o + 1.6);
        const [x, , z] = P(f, s, 0);
        put(L, new THREE.BoxGeometry(1.2, 2.6, 1.2), LAP, [x, CY + 1.3, z], ROT);
        put(L, cyl(0.55, 0.35, 0.5, 12), GLD, [x, CY + 2.85, z]);
        addFire(group, anim, x, CY + 3.1, z, 1.5, true);
        const refl = new THREE.Mesh(
          new THREE.PlaneGeometry(2.4, 7),
          new THREE.MeshBasicMaterial({
            map: glowT,
            color: 0xff9a40,
            transparent: true,
            opacity: 0.4,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
        );
        refl.userData["fire"] = true;
        const [rx, , rz] = P(f - sf * 4.2, s - ss * 4.2, 0);
        refl.position.set(rx, CY + 0.24, rz);
        refl.rotation.set(-PI / 2, 0, Math.atan2(sf, ss) + CITY_ROT);
        group.add(refl);
        const ph = r() * 10;
        anim.push((t) => {
          (refl.material as THREE.MeshBasicMaterial).opacity =
            0.28 + Math.sin(t * 7 + ph) * 0.06 + Math.sin(t * 13 + ph) * 0.04;
          refl.scale.set(1 + Math.sin(t * 2.3 + ph) * 0.08, 1, 1);
        });
      }
  }

  // ------------------------------------------------------------ PAPIRUS & ALANG-ALANG (instanced, bergoyang)
  {
    const PL: THREE.BufferGeometry[] = [];
    const rp = rng(551);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU + rp() * 0.5,
        lean = 0.08 + rp() * 0.18,
        h = 1.6 + rp() * 1.0;
      const bx = Math.cos(a) * 0.22,
        bz = Math.sin(a) * 0.22;
      const tx = bx + Math.cos(a) * lean * h,
        tz = bz + Math.sin(a) * lean * h;
      const g = cyl(0.025, 0.04, h, 4);
      g.rotateZ(-Math.cos(a) * lean);
      g.rotateX(Math.sin(a) * lean);
      g.translate((bx + tx) / 2, h / 2, (bz + tz) / 2);
      put(PL, g, 0x4f7a2c);
      // kepala papirus: payung serat halus
      put(
        PL,
        new THREE.ConeGeometry(0.28, 0.34, 9, 1, true),
        0x7a9a3a,
        [tx, h + 0.12, tz],
        [PI, 0, 0],
      );
      put(PL, sph(0.06, 6, 4), 0x8aa040, [tx, h, tz]);
    }
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      const g = new THREE.BoxGeometry(0.06, 0.9, 0.02);
      g.translate(0, 0.45, 0);
      g.rotateZ(0.5);
      g.rotateY(a);
      put(PL, g, 0x3a6a26);
    }
    const geo = merge(PL);
    const pos: [number, number, number, number][] = [];
    const add = (f: number, s: number, y: number) => pos.push([f, s, y, rp()]);
    const step = 2.2 / Math.max(0.6, detail);
    for (const [rr, dir] of [
      [C.r0 - 1.3, -1],
      [C.r1 + 1.3, 1],
    ] as const)
      for (let a = 0; a < TAU; a += step / rr) {
        const f = Math.cos(a) * rr,
          s = Math.sin(a) * rr;
        if (nearBridge(f, s, 3) || W.inStreet(f, s, -2.5) || rp() < 0.25) continue;
        void dir;
        add(f + (rp() - 0.5) * 0.8, s + (rp() - 0.5) * 0.8, CY);
      }
    for (const sd of [-1, 1])
      for (let a = 0; a < TAU; a += (step * 1.4) / (M.o + 1.5)) {
        const rr = M.o + 1.6;
        const c = Math.cos(a),
          s = Math.sin(a);
        const k = rr / Math.max(Math.abs(c), Math.abs(s));
        const f = c * k,
          ss = s * k;
        if (nearBridge(f, ss, 2) || (f > 0 && Math.abs(ss) < 14) || rp() < 0.5) continue;
        if (sd > 0) add(f, ss, CY);
      }
    // tepi Eufrat (sisi kota & sisi luar)
    const RIV = W.riverPath();
    for (let i = 1; i < RIV.length - 1; i++) {
      const [x, z] = RIV[i]!,
        [x2, z2] = RIV[i + 1]!;
      const [lf, ls] = W.toLocal(x, z);
      if (Math.hypot(lf, ls) > W.FLAT_R + 20) continue;
      let tx = x2 - x,
        tz = z2 - z;
      const tl = Math.hypot(tx, tz) || 1;
      tx /= tl;
      tz /= tl;
      for (const sd of [-1, 1]) {
        if (rp() < 0.35) continue;
        const d = 23 + rp() * 4,
          px = x - tz * sd * d,
          pz = z + tx * sd * d;
        if (W.onRiverBridge(px, pz) || W.bridgeCorridor(px, pz) > 0.2) continue;
        const gy = W.groundY(px, pz);
        if (gy < -0.9) continue;
        const [f, s] = W.toLocal(px, pz);
        add(f, s, gy);
      }
    }
    const m = new THREE.InstancedMesh(geo, swayMat(lam(), 0.35, true), pos.length);
    const _m = new THREE.Matrix4(),
      _q = new THREE.Quaternion(),
      _p = new THREE.Vector3(),
      _s = new THREE.Vector3(),
      up = new THREE.Vector3(0, 1, 0);
    pos.forEach(([f, s, y, q], i) => {
      const [x, , z] = P(f, s, y);
      const sc = 0.75 + q * 0.6;
      _m.compose(
        _p.set(x, y - 0.05, z),
        _q.setFromAxisAngle(up, q * TAU),
        _s.set(sc, sc * (0.85 + q * 0.4), sc),
      );
      m.setMatrixAt(i, _m);
    });
    m.computeBoundingSphere();
    group.add(m);
  }

  // ------------------------------------------------------------ TERATAI: daun & bunga di kanal, parit & kolam cermin
  {
    const pad = new THREE.CircleGeometry(0.55, 14, 0.25, TAU - 0.5);
    pad.rotateX(-PI / 2);
    const PG: THREE.BufferGeometry[] = [];
    put(PG, pad, 0x2f6a2a);
    const padG = merge(PG);
    const FLW: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU;
      put(
        FLW,
        sph(0.12, 6, 4),
        0xf0a8c0,
        [Math.cos(a) * 0.11, 0.12, Math.sin(a) * 0.11],
        [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5],
        [0.6, 1.4, 0.6],
      );
    }
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + 0.3;
      put(
        FLW,
        sph(0.1, 6, 4),
        0xfcd0dc,
        [Math.cos(a) * 0.05, 0.2, Math.sin(a) * 0.05],
        Z,
        [0.6, 1.3, 0.6],
      );
    }
    put(FLW, sph(0.05, 6, 4), 0xf0d040, [0, 0.26, 0]);
    const flG = merge(FLW);
    const spots: [number, number][] = [];
    const rl = rng(8811);
    let guard = 0;
    while (spots.length < Math.round(420 * detail) && guard++ < 20000) {
      let f: number, s: number;
      const pick = rl();
      if (pick < 0.55) {
        const a = rl() * TAU,
          rr = C.r0 + 0.8 + rl() * (C.r1 - C.r0 - 1.6);
        f = Math.cos(a) * rr;
        s = Math.sin(a) * rr;
      } else if (pick < 0.85) {
        const a = rl() * TAU,
          rr = M.i + 0.8 + rl() * (M.o - M.i - 1.6),
          c = Math.cos(a),
          sn = Math.sin(a),
          k = rr / Math.max(Math.abs(c), Math.abs(sn));
        f = c * k;
        s = sn * k;
      } else {
        const p = W.POOLS[Math.floor(rl() * W.POOLS.length)]!;
        f = p.f0 + 0.8 + rl() * (p.f1 - p.f0 - 1.6);
        s = p.s0 + 0.8 + rl() * (p.s1 - p.s0 - 1.6);
      }
      if (!W.cityWater(f, s) || nearBridge(f, s, 1.5)) continue;
      // kelompok: tambah 2–4 daun berdekatan
      const nC = 1 + Math.floor(rl() * 3);
      for (let k = 0; k < nC; k++) {
        const ff = f + (rl() - 0.5) * 2.2,
          ss = s + (rl() - 0.5) * 2.2;
        if (W.cityWater(ff, ss)) spots.push([ff, ss]);
      }
    }
    const pm = new THREE.InstancedMesh(padG, lam(), spots.length);
    const fls = spots.filter((_, i) => i % 4 === 0);
    const fm = new THREE.InstancedMesh(flG, lam(), fls.length);
    const _m = new THREE.Matrix4(),
      _q = new THREE.Quaternion(),
      _p = new THREE.Vector3(),
      _s = new THREE.Vector3(),
      up = new THREE.Vector3(0, 1, 0);
    spots.forEach(([f, s], i) => {
      const [x, , z] = P(f, s, 0);
      const sc = 0.6 + rl() * 0.8;
      _m.compose(
        _p.set(x, CY + 0.215 + i * 0.00001, z),
        _q.setFromAxisAngle(up, rl() * TAU),
        _s.set(sc, 1, sc),
      );
      pm.setMatrixAt(i, _m);
    });
    fls.forEach(([f, s], i) => {
      const [x, , z] = P(f + 0.15, s + 0.1, 0);
      _m.compose(
        _p.set(x, CY + 0.22, z),
        _q.setFromAxisAngle(up, rl() * TAU),
        _s.set(1.1, 1.1, 1.1),
      );
      fm.setMatrixAt(i, _m);
    });
    pm.computeBoundingSphere();
    fm.computeBoundingSphere();
    group.add(pm, fm);
  }

  // ------------------------------------------------------------ SEMAK GURUN BERBUNGA (oleander, bugenvil) di pelataran & taman rumah
  {
    const FC = [0xe0407a, 0xf06a9a, 0xf4f0e8, 0xf0c040, 0xd83a3a, 0xc060d0];
    const rs = rng(3301);
    let made = 0,
      tries = 0;
    const cap = Math.round(380 * detail);
    while (made < cap && tries++ < 30000) {
      const a = rs() * TAU,
        rr = 70 + rs() * (W.WALL_R - 80);
      const f = Math.cos(a) * rr,
        s = Math.sin(a) * rr;
      // tepat di tepi jalan (bukan di tengah jalan), tidak di air/rumah
      if (W.inStreet(f, s, 0.2) || !W.inStreet(f, s, 2.4)) continue;
      if (W.cityWater(f, s) || nearBridge(f, s, 3)) continue;
      const y = W.cityFloor(f, s);
      if (Math.abs(y - CY) > 0.01) continue;
      const [x, , z] = P(f, s, 0);
      const sz = 0.55 + rs() * 0.55;
      for (let k = 0; k < 3; k++)
        put(
          L,
          new THREE.IcosahedronGeometry(sz * (0.7 + rs() * 0.4), 1),
          k % 2 ? 0x3a6a2a : 0x2e5a24,
          [x + (rs() - 0.5) * sz, CY + sz * 0.7, z + (rs() - 0.5) * sz],
          Z,
          [1, 0.8, 1],
        );
      const fc = FC[Math.floor(rs() * FC.length)]!;
      for (let k = 0; k < 9; k++) {
        const aa = rs() * TAU,
          el = rs() * 1.2;
        put(L, sph(0.09, 5, 4), fc, [
          x + Math.cos(aa) * Math.cos(el) * sz * 1.05,
          CY + sz * 0.75 + Math.sin(el) * sz * 0.9,
          z + Math.sin(aa) * Math.cos(el) * sz * 1.05,
        ]);
      }
      made++;
    }
  }

  // ------------------------------------------------------------ BATU TEPI JALAN (kerb) di jalan melingkar
  {
    const RS = W.RING_STREET;
    for (const [rr, out] of [
      [RS.r0 - 0.2, -1],
      [RS.r1 + 0.2, 1],
    ] as const) {
      const n = Math.round((TAU * rr) / 1.9);
      for (let i = 0; i < n; i++) {
        const th = (i / n) * TAU,
          f = Math.cos(th) * (rr + out * 0.9),
          s = Math.sin(th) * (rr + out * 0.9);
        if (
          W.inStreet(f, s, 0) ||
          W.cityWater(f, s) ||
          nearBridge(Math.cos(th) * rr, Math.sin(th) * rr, 1)
        )
          continue;
        put(
          L,
          new THREE.BoxGeometry(1.75, 0.22, 0.42),
          i % 3 ? 0xd8c8a4 : 0xc8b690,
          P(Math.cos(th) * rr, Math.sin(th) * rr, CY + 0.11),
          [0, yawL(th), 0],
        );
      }
    }
  }

  // ------------------------------------------------------------ DERMAGA KAYU + PERAHU ALANG-ALANG (kanal & Eufrat)
  {
    const boatG = reedBoat();
    const boats: { m: THREE.Mesh; y: number; ph: number }[] = [];
    const bm = lam();
    const WOOD = 0x7a5432,
      WOOD2 = 0x5e3e22;
    const dock = (
      f0: number,
      s0: number,
      nf: number,
      ns: number,
      len: number,
      deckY: number,
      bedY: (f: number, s: number) => number,
      waterY: number,
    ) => {
      // nf,ns = arah dari darat ke air
      const tf = -ns,
        ts = nf;
      for (let k = 0; k < Math.round(len / 0.5); k++) {
        const u = k * 0.5 + 0.25;
        const [x, , z] = P(f0 + nf * u, s0 + ns * u, 0);
        put(
          L,
          new THREE.BoxGeometry(3.2, 0.1, 0.46),
          k % 2 ? WOOD : 0x8a6440,
          [x, deckY, z],
          [0, yawL(Math.atan2(ns, nf)), 0],
        );
      }
      for (let u = 0.3; u <= len; u += 1.8)
        for (const sd of [-1, 1]) {
          const f = f0 + nf * u + tf * sd * 1.45,
            s = s0 + ns * u + ts * sd * 1.45;
          const [x, , z] = P(f, s, 0);
          const b = Math.min(bedY(f, s), waterY - 0.6);
          put(L, cyl(0.11, 0.13, deckY + 0.9 - b, 6), WOOD2, [x, (deckY + 0.9 + b) / 2, z]);
        }
      // dua perahu ditambat di sisi dermaga
      for (const sd of [-1, 1]) {
        const u = len * (0.45 + 0.25 * sd);
        const f = f0 + nf * u + tf * sd * 3.1,
          s = s0 + ns * u + ts * sd * 3.1;
        const m = new THREE.Mesh(boatG, bm);
        const [x, , z] = P(f, s, 0);
        m.position.set(x, waterY - 0.28, z);
        m.rotation.y = yawL(Math.atan2(ns, nf)) + (r() - 0.5) * 0.15;
        group.add(m);
        boats.push({ m, y: waterY - 0.28, ph: r() * TAU });
      }
    };
    // kanal melingkar: 4 dermaga di tepi luar (r1) menjorok ke air
    for (const a of [PI / 4 + 0.22, -PI / 4 - 0.22, (3 * PI) / 4 - 0.18, (-3 * PI) / 4 + 0.18]) {
      const c = Math.cos(a),
        s = Math.sin(a);
      dock(c * (C.r1 + 1.2), s * (C.r1 + 1.2), -c, -s, 5.2, CY + 0.32, () => CY - 1.6, CY + 0.18);
    }
    // Eufrat: dermaga di tepi kota, dekat jembatan sungai
    for (const b of W.RIVER_BRIDGES)
      for (const off of [0.07, -0.07]) {
        const th = b.a + off + (b.main ? Math.sign(off) * 0.04 : 0);
        const rr = W.ringR(th) - W.RIVER_HALF_W;
        const c = Math.cos(th),
          s = Math.sin(th);
        // cari garis pantai sepanjang radial ke arah sungai
        let d = rr - 14;
        for (let k = 0; k < 40; k++) {
          const [x, z] = toWorld(c * d, s * d);
          if (W.groundY(x, z) < -0.3) break;
          d += 0.5;
        }
        const [wx, wz] = toWorld(c * d, s * d);
        if (W.onRiverBridge(wx, wz)) continue;
        dock(
          c * (d - 3),
          s * (d - 3),
          c,
          s,
          9,
          0.38,
          (f, ss) => {
            const [x, z] = toWorld(f, ss);
            return W.groundY(x, z);
          },
          -0.55,
        );
      }
    anim.push((t) => {
      for (const b of boats) {
        b.m.position.y = b.y + Math.sin(t * 1.3 + b.ph) * 0.06;
        b.m.rotation.z = Math.sin(t * 1.1 + b.ph) * 0.035;
        b.m.rotation.x = Math.sin(t * 0.8 + b.ph * 2) * 0.02;
      }
    });
  }

  // ------------------------------------------------------------ LADANG: rumpun gandum/jelai bergoyang + talang air kayu
  {
    const TL: THREE.BufferGeometry[] = [];
    const rt = rng(9090);
    for (let k = 0; k < 9; k++) {
      const a = rt() * TAU,
        d = rt() * 0.28,
        h = 0.8 + rt() * 0.35,
        lean = (rt() - 0.5) * 0.25;
      const g = new THREE.BoxGeometry(0.025, h, 0.025);
      g.translate(0, h / 2, 0);
      g.rotateZ(lean);
      g.translate(Math.cos(a) * d, 0, Math.sin(a) * d);
      put(TL, g, 0xffffff);
      const e = new THREE.BoxGeometry(0.06, 0.2, 0.06);
      e.translate(Math.cos(a) * d - Math.sin(lean) * h, h + 0.05, Math.sin(a) * d);
      put(TL, e, 0xf2e2b0);
    }
    const tuft = merge(TL);
    const spots: [number, number, number][] = [];
    const per = Math.round(26 * detail);
    for (const p of LY.parcels) {
      if (p.kind !== 0 && p.kind !== 1) continue;
      for (let k = 0; k < per; k++) {
        const a = p.a0 + (0.08 + rt() * 0.84) * (p.a1 - p.a0),
          rr = p.r0 + (0.1 + rt() * 0.8) * (p.r1 - p.r0);
        spots.push([Math.cos(a) * rr, Math.sin(a) * rr, p.kind]);
      }
    }
    const m = new THREE.InstancedMesh(
      tuft,
      swayMat(new THREE.MeshLambertMaterial({ vertexColors: true }), 0.18, true),
      spots.length,
    );
    const _m = new THREE.Matrix4(),
      _q = new THREE.Quaternion(),
      _p = new THREE.Vector3(),
      _s = new THREE.Vector3(),
      up = new THREE.Vector3(0, 1, 0),
      col = new THREE.Color();
    spots.forEach(([f, s, kd], i) => {
      const [x, , z] = P(f, s, 0);
      const sc = 0.85 + rt() * 0.4;
      _m.compose(_p.set(x, CY + 0.02, z), _q.setFromAxisAngle(up, rt() * TAU), _s.set(sc, sc, sc));
      m.setMatrixAt(i, _m);
      m.setColorAt(
        i,
        kd === 0
          ? col.setHex(0xd8b048).offsetHSL(0, 0, (rt() - 0.5) * 0.08)
          : col.setHex(0x8aa448).offsetHSL(0, 0, (rt() - 0.5) * 0.08),
      );
    });
    m.computeBoundingSphere();
    group.add(m);
    // REVISI URUK HD v4: talang kayu diganti saluran irigasi berair yang tersambung ke sungai (lihat urukCity.ts)
  }
}

// ================================================================================================ DETAIL RUMAH
/** pintu kayu cedar berceruk & berbingkai, kisi jendela, lentera gantung, tangga atap, guci, karpet & sulur atap */
export function houseDetail(
  h: W.House,
  ybox: (
    f: number,
    s: number,
    y0: number,
    ws: number,
    hh: number,
    df: number,
    yaw: number,
    col: number,
  ) => void,
  win: (
    f: number,
    s: number,
    y: number,
    w: number,
    hh: number,
    nf: number,
    ns: number,
    c?: THREE.Color,
  ) => void,
  L: THREE.BufferGeometry[],
  q: () => number,
) {
  const cf = Math.cos(h.yaw),
    sn = Math.sin(h.yaw),
    top = CY + h.h;
  const ofF = (du: number, dv: number) =>
    [h.f + cf * du - sn * dv, h.s + sn * du + cf * dv] as const;
  const hv = (h.v * 9301 + h.f * 0.37) % 1;
  // pintu: bingkai kayu menonjol + daun pintu ceruk (55%) atau ambang terbuka menyala (45%)
  const [ff, ss] = ofF(h.d / 2, 0);
  for (const sd of [-1, 1]) {
    const [jf, js] = ofF(h.d / 2 + 0.06, sd * 0.62);
    ybox(jf, js, CY, 0.2, 2.25, 0.16, h.yaw, 0x4a2e18);
  }
  {
    const [lf, ls] = ofF(h.d / 2 + 0.07, 0);
    ybox(lf, ls, CY + 2.15, 1.5, 0.24, 0.2, h.yaw, 0x5a3a20);
  }
  if (hv < 0.55) {
    const [df, ds] = ofF(h.d / 2 + 0.015, 0);
    ybox(df, ds, CY + 0.02, 1.04, 2.1, 0.06, h.yaw, 0x6a4424);
    for (const k of [-0.26, 0, 0.26]) {
      const [pf, ps] = ofF(h.d / 2 + 0.05, k);
      ybox(pf, ps, CY + 0.1, 0.03, 1.9, 0.02, h.yaw, 0x3a2412);
    }
    const [kf, ks] = ofF(h.d / 2 + 0.07, 0.36);
    const [x, , z] = P(kf, ks, 0);
    put(L, sph(0.05, 6, 4), 0xc8922a, [x, CY + 1.05, z]);
  } else win(ff, ss, CY + 0.05, 1.0, 2.0, cf, sn);
  // jendela atas berkisi kayu
  if (h.h > 5) {
    for (const k of [-0.15, 0.15]) {
      const [wf, ws] = ofF(h.d / 2 + 0.09, k);
      ybox(wf, ws, CY + h.h - 2.25, 0.04, 1.0, 0.04, h.yaw, 0x3a2412);
    }
    for (const y of [CY + h.h - 1.95, CY + h.h - 1.65]) {
      const [wf, ws] = ofF(h.d / 2 + 0.09, 0);
      ybox(wf, ws, y, 0.68, 0.04, 0.04, h.yaw, 0x3a2412);
    }
  }
  // jendela samping berkisi
  if (h.w > 5 && hv > 0.3) {
    const [sf, ss2] = ofF(0, h.w / 2 + 0.05);
    win(sf, ss2, CY + Math.min(h.h - 1.6, 2.6), 0.6, 0.8, -sn, cf);
    for (const k of [-0.15, 0.15]) {
      const [kf2, ks2] = ofF(k, h.w / 2 + 0.11);
      ybox(kf2, ks2, CY + Math.min(h.h - 1.6, 2.6) - 0.05, 0.04, 0.9, 0.04, h.yaw, 0x3a2412);
    }
  }
  // lentera gantung di samping pintu
  if (hv > 0.25 && hv < 0.6) {
    const [lf, ls] = ofF(h.d / 2 + 0.35, 0.95);
    ybox(lf, ls, CY + 2.35, 0.06, 0.06, 0.5, h.yaw, 0x2a1a10);
    const [x, , z] = P(lf, ls, 0);
    put(L, cyl(0.13, 0.1, 0.32, 6), 0x8a5a2a, [x, CY + 2.05, z]);
    win(lf, ls, CY + 1.92, 0.22, 0.26, cf, sn, new THREE.Color(0xffc060));
  }
  // guci tanah liat di depan pintu
  const nj = Math.floor(hv * 3.3);
  for (let k = 0; k < nj; k++) {
    const [af, as] = ofF(h.d / 2 + 0.55 + k * 0.1, (k % 2 ? -1 : 1) * (0.95 + k * 0.45));
    const [x, , z] = P(af, as, 0);
    const sc = 0.8 + q() * 0.5;
    put(
      L,
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.001, 0),
          new THREE.Vector2(0.16, 0.02),
          new THREE.Vector2(0.3, 0.3),
          new THREE.Vector2(0.26, 0.62),
          new THREE.Vector2(0.11, 0.78),
          new THREE.Vector2(0.13, 0.86),
          new THREE.Vector2(0.001, 0.86),
        ],
        9,
      ),
      k % 2 ? 0xa0603a : 0xb87848,
      [x, CY, z],
      Z,
      sc,
    );
  }
  // tangga luar ke atap (rumah rendah)
  if (h.up === 0 && h.h < 7 && hv > 0.78) {
    const nS = Math.max(4, Math.round(h.h / 0.55));
    for (let k = 0; k < nS; k++) {
      const u = -h.d / 2 + 0.4 + (k / nS) * (h.d - 0.8);
      const [tf, ts] = ofF(u, h.w / 2 + 0.45);
      ybox(tf, ts, CY, 0.85, ((k + 1) / nS) * h.h, (h.d - 0.8) / nS + 0.02, h.yaw, 0xa88458);
    }
  }
  // karpet tenun bergaris dijemur di parapet
  if (hv > 0.6 && hv < 0.72) {
    const CC = [0x9a2a22, 0x2a4a8a, 0xd8a840, 0xe8e0cc];
    for (let k = 0; k < 4; k++) {
      const [cf2, cs2] = ofF(h.d / 2 + 0.2, -0.9 + k * 0.6);
      ybox(cf2, cs2, top - 1.6, 0.6, 2.1, 0.04, h.yaw, CC[(k + Math.floor(hv * 40)) % 4]!);
    }
  }
  // taman atap & sulur menjuntai
  if (h.up === 0 && hv > 0.72 && hv < 0.78) {
    for (let k = -2; k <= 2; k++) {
      const [vf, vs] = ofF(h.d / 2 + 0.12, k * (h.w / 5.5));
      const len = 1.2 + ((k * 7 + 11) % 5) * 0.45;
      ybox(vf, vs, top + 0.4 - len, 0.16, len, 0.05, h.yaw, 0x2e5a24);
      const [x, , z] = P(vf, vs, 0);
      for (let j = 0; j < 3; j++)
        put(L, sph(0.17, 5, 4), j % 2 ? 0x3a6a2a : 0x4a7a30, [
          x,
          top + 0.3 - (len * (j + 0.5)) / 3,
          z,
        ]);
    }
    const [x, , z] = P(h.f, h.s, 0);
    for (let k = 0; k < 4; k++)
      put(
        L,
        new THREE.IcosahedronGeometry(0.5, 0),
        0x3a6a2a,
        [x + (k - 1.5) * 0.9, top + 0.55, z],
        Z,
        [1, 0.7, 1],
      );
  }
}

/** kain & barang dagangan tambahan di kios pasar */
export function stallDetail(
  st: { f: number; s: number; yaw: number; c: number },
  L: THREE.BufferGeometry[],
  q: () => number,
) {
  const c = Math.cos(st.yaw),
    s = Math.sin(st.yaw);
  const at = (du: number, dv: number) => P(st.f + c * du - s * dv, st.s + s * du + c * dv, 0);
  const FAB = [0x9a2a22, 0x2456b8, 0xd8a840, 0x6a2a7a, 0x2a7a5a];
  // kain celup digantung di sisi kios
  for (const sd of [-1, 1]) {
    const [x, , z] = at(0.2, sd * 1.5);
    put(
      L,
      new THREE.BoxGeometry(0.04, 1.4, 1.2),
      FAB[(st.c + (sd > 0 ? 1 : 3)) % 5]!,
      [x, CY + 1.55, z],
      [0, yawL(st.yaw), 0.04 * sd],
    );
  }
  // keranjang buah & tumpukan gerabah di depan kios
  for (const k of [-0.7, 0.7]) {
    const [x, , z] = at(1.75, k);
    put(L, cyl(0.32, 0.24, 0.32, 10), 0x9a7440, [x, CY + 0.16, z]);
    const FR = [0xd83a2a, 0xf0a030, 0x6a2a5a, 0xe8c040];
    for (let j = 0; j < 6; j++)
      put(L, sph(0.09, 6, 4), FR[(j + st.c) % 4]!, [
        x + (q() - 0.5) * 0.36,
        CY + 0.36 + q() * 0.06,
        z + (q() - 0.5) * 0.36,
      ]);
  }
  const [px, , pz] = at(1.6, 0);
  for (let j = 0; j < 3; j++)
    put(L, cyl(0.18 - j * 0.03, 0.14 - j * 0.02, 0.22, 8), 0xb87848, [
      px,
      CY + 0.11 + j * 0.22,
      pz,
    ]);
}

void cone;
void glowSprite;