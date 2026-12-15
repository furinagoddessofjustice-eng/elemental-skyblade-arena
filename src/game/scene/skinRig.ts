// FILE BARU: src/game/scene/skinRig.ts
// Rambut & kain yang BENAR-BENAR melentur halus (SkinnedMesh + rantai tulang), bukan potongan kaku.
// Satu mesh per material untuk seluruh rambut/rok → ringan (sedikit draw call) tapi gerakannya mulus.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PB, mats, type Kind, type V3 } from "./builders";

export type Weights = [number, number][];
/** Hitung skinIndex/skinWeight (maks 4 tulang, dinormalisasi) dari fungsi bobot per-verteks. */
function skinAttrs(geo: THREE.BufferGeometry, weigh: (x: number, y: number, z: number) => Weights) {
  const pos = geo.getAttribute("position");
  const n = pos.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const ws = weigh(pos.getX(i), pos.getY(i), pos.getZ(i)).filter(([, w]) => w > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4);
    let tot = 0;
    for (const [, w] of ws) tot += w;
    if (!ws.length || tot <= 0) { si[i * 4] = 0; sw[i * 4] = 1; continue; }
    ws.forEach(([b, w], k) => { si[i * 4 + k] = b; sw[i * 4 + k] = w / tot; });
  }
  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
}

export interface SkinPart {
  pb?: PB;
  /** geometri buatan sendiri (sudah punya atribut warna per-verteks, mis. gradasi putih → hijau). */
  geos?: Partial<Record<Kind, THREE.BufferGeometry>>;
  weigh: (x: number, y: number, z: number) => Weights;
  /** false = tanpa garis tinta (ornamen tipis). */
  ink?: boolean;
}
/**
 * Bangun SkinnedMesh dari beberapa bagian (tiap bagian punya fungsi bobotnya sendiri), semuanya memakai satu kerangka.
 * `bones[0]` = tulang akar (statis). Tulang lain sudah harus tersusun di bawahnya dalam pose istirahat.
 */
export function buildSkinned(parent: THREE.Object3D, bones: THREE.Bone[], parts: SkinPart[]) {
  const holder = new THREE.Group();
  parent.add(holder);
  const root = bones[0]!;
  holder.add(root);
  holder.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  const m = mats();
  const meshes: THREE.SkinnedMesh[] = [];
  for (const [kind, ink] of [["lit", true], ["lit", false], ["ice", true], ["glow", true]] as [Kind, boolean][]) {
    const list: THREE.BufferGeometry[] = [];
    for (const p of parts) {
      if (kind === "lit" && (p.ink ?? true) !== ink) continue;
      const raw = p.geos?.[kind] ?? p.pb?.geometry(kind) ?? null;
      if (!raw) continue;
      const g = raw.index ? raw.toNonIndexed() : raw;
      for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal" && name !== "color") g.deleteAttribute(name);
      if (!g.getAttribute("normal")) g.computeVertexNormals();
      skinAttrs(g, p.weigh);
      list.push(g);
    }
    if (!list.length) continue;
    const geo = list.length > 1 ? mergeGeometries(list)! : list[0]!;
    const mesh = new THREE.SkinnedMesh(geo, m[kind]);
    mesh.frustumCulled = false;
    if (!ink) mesh.userData["noOutline"] = true;
    if (kind === "ice") mesh.renderOrder = 2;
    holder.add(mesh);
    mesh.updateMatrixWorld(true);
    mesh.bind(skeleton, mesh.matrixWorld.clone());
    meshes.push(mesh);
  }
  return { holder, skeleton, meshes };
}

/** Rantai tulang menyusuri titik-titik (koordinat lokal tulang akar di origin); mengembalikan tulang berurutan dari pangkal. */
export function boneChain(parent: THREE.Object3D, pts: readonly V3[], all: THREE.Bone[]) {
  const out: THREE.Bone[] = [];
  let prev: THREE.Object3D = parent;
  let px = 0, py = 0, pz = 0;
  for (const [i, p] of pts.entries()) {
    const b = new THREE.Bone();
    b.position.set(p[0] - px, p[1] - py, p[2] - pz);
    prev.add(b);
    all.push(b);
    out.push(b);
    prev = b; px = p[0]; py = p[1]; pz = p[2];
  }
  return out;
}

/** Bobot verteks ke rantai polyline (tulang k di titik pts[k]); dihaluskan di sendi agar lentur mulus. */
export function chainWeights(pts: readonly V3[], boneIdx: readonly number[], rootIdx: number, anchor = 0.06) {
  const segs = pts.length - 1;
  return (x: number, y: number, z: number): Weights => {
    let best = 0, bt = 0, bd = 1e9;
    for (let j = 0; j < segs; j++) {
      const a = pts[j]!, b = pts[j + 1]!;
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L2 = dx * dx + dy * dy + dz * dz || 1;
      let t = ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / L2;
      t = Math.min(1, Math.max(0, t));
      const ex = a[0] + dx * t - x, ey = a[1] + dy * t - y, ez = a[2] + dz * t - z, d = ex * ex + ey * ey + ez * ez;
      if (d < bd) { bd = d; best = j; bt = t; }
    }
    // pangkal rantai menempel ke akar (kulit kepala / pinggang) supaya tidak "lepas"
    const first = pts[0]!, d0 = Math.hypot(x - first[0], y - first[1], z - first[2]);
    if (best === 0 && d0 < anchor) return [[rootIdx, 1 - d0 / anchor], [boneIdx[0]!, d0 / anchor]];
    const s = (v: number) => v * v * (3 - 2 * v);
    if (bt < 0.5) {
      const k = s(0.5 + bt);
      return best > 0 ? [[boneIdx[best - 1]!, 1 - k], [boneIdx[best]!, k]] : [[boneIdx[0]!, 1]];
    }
    const k = s(bt - 0.5);
    return best + 1 < boneIdx.length ? [[boneIdx[best]!, 1 - k], [boneIdx[best + 1]!, k]] : [[boneIdx[best]!, 1]];
  };
}

/** Pegas sudut kecil: tiap tulang mengejar target dengan lembam (rambut/kain terasa berat & halus). */
export class Spring {
  v = 0; x = 0;
  step(target: number, dt: number, k = 60, damp = 9) {
    const a = (target - this.x) * k - this.v * damp;
    this.v += a * dt;
    this.x += this.v * dt;
    return this.x;
  }
}

const _o = new THREE.Vector3();
const _rd = new THREE.Vector3();
const _ca = new THREE.Color();
/**
 * Tabung/pita halus bergradasi warna sepanjang kurva (rambut putih → ujung hijau zamrud).
 * `flat` memipihkan penampang ke arah `radial` (rambut jadi helai lebar, bukan pipa bulat).
 */
export function gradTube(points: readonly V3[], r0: number, r1: number, col: (u: number, out: THREE.Color) => THREE.Color, seg = 28, sides = 8, flat = 1, radial: V3 = [0, 0, 1], keepUv = false) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, seg, 1, sides, false);
  const pos = g.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  _rd.set(radial[0], radial[1], radial[2]).normalize();
  for (let ring = 0; ring <= seg; ring++) {
    const u = ring / seg, c = curve.getPointAt(u);
    // ujung helai meruncing halus (bukan terpotong)
    const k = (r0 + (r1 - r0) * u) * (u > 0.86 ? Math.max(0.12, 1 - ((u - 0.86) / 0.14) ** 1.6) : 1) * (u < 0.04 ? 0.6 + u * 10 : 1);
    col(u, _ca);
    for (let j = 0; j <= sides; j++) {
      const i = ring * (sides + 1) + j;
      _o.set(pos.getX(i) - c.x, pos.getY(i) - c.y, pos.getZ(i) - c.z);
      const dr = _o.dot(_rd);
      _o.addScaledVector(_rd, -dr * (1 - flat));
      pos.setXYZ(i, c.x + _o.x * k, c.y + _o.y * k, c.z + _o.z * k);
      colors[i * 3] = _ca.r; colors[i * 3 + 1] = _ca.g; colors[i * 3 + 2] = _ca.b;
    }
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  if (!keepUv) g.deleteAttribute("uv");
  g.computeVertexNormals();
  return g;
}
/** Gradasi dua warna dengan titik mulai `from` (0..1). */
export function grad(a: number, b: number, from = 0.5, to = 1) {
  const A = new THREE.Color(a), B = new THREE.Color(b);
  return (u: number, out: THREE.Color) => {
    const k = Math.min(1, Math.max(0, (u - from) / Math.max(1e-3, to - from)));
    return out.copy(A).lerp(B, k * k * (3 - 2 * k));
  };
}