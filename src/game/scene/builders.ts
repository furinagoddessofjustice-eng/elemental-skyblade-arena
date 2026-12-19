// Low-poly cel-shaded mesh builder: merges coloured primitives into one mesh per material.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type V3 = readonly [number, number, number];
export type Kind = "lit" | "glow" | "ice";
const Z: V3 = [0, 0, 0];
const UP = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _d = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();

let _mats: { lit: THREE.MeshToonMaterial; glow: THREE.MeshBasicMaterial; ice: THREE.MeshBasicMaterial; line: THREE.MeshBasicMaterial; grad: THREE.DataTexture } | null = null;
export function mats() {
  if (_mats) return _mats;
  const grad = new THREE.DataTexture(new Uint8Array([110, 175, 230, 255]), 4, 1, THREE.RedFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter;
  grad.needsUpdate = true;
  const lit = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad, side: THREE.DoubleSide });
  // anime rim light: a cool band on silhouette edges
  lit.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float rimK = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
      outgoingLight += vec3(0.6, 0.78, 1.0) * smoothstep(0.62, 0.74, rimK) * 0.28;
      #include <opaque_fragment>`,
    );
  };
  // inverted-hull ink outline for cel shading
  const line = new THREE.MeshBasicMaterial({ color: 0x27305a, side: THREE.BackSide });
  line.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed += normalize(normal) * 0.011;");
  };
  _mats = {
    grad,
    lit,
    line,
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }),
    ice: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.5, depthWrite: false, fog: false }),
  };
  return _mats;
}

export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const sph = (r: number, ws = 10, hs = 8) => new THREE.SphereGeometry(r, ws, hs);
export const cyl = (rt: number, rb: number, h: number, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg);
/** Open-ended tube with a slit of `slit` radians centred on +Z (front). */
export const tube = (rt: number, rb: number, h: number, slit = 0, seg = 14) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, true, slit / 2, Math.PI * 2 - slit);
export const cone = (r: number, h: number, seg = 6) => new THREE.ConeGeometry(r, h, seg);
export const oct = (r: number) => new THREE.OctahedronGeometry(r);
export const tor = (r: number, t: number, arc = Math.PI * 2, ts = 20) => new THREE.TorusGeometry(r, t, 5, ts, arc);
/** Concave membrane/cloth silhouette triangulated once, not a fan of crystal needles. */
export function sheet(points: readonly V3[]) {
  const ys = points.map((p) => p[1]), zs = points.map((p) => p[2]);
  const xy = Math.max(...ys) - Math.min(...ys) > Math.max(...zs) - Math.min(...zs);
  const contour = points.map((p) => new THREE.Vector2(p[0], xy ? p[1] : p[2]));
  const faces = THREE.ShapeUtils.triangulateShape(contour, []);
  const positions: number[] = [];
  for (const face of faces) for (const index of face) {
    const p = points[index]; if (p) positions.push(...p);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(positions.length / 3 * 2), 2));
  geometry.computeVertexNormals();
  return geometry;
}
/** Flat crystal blade pointing +Y, base at the origin. */
export function shard(w: number, len: number, thick = 0.25) {
  const g = new THREE.ConeGeometry(w, len, 4);
  g.rotateY(Math.PI / 4);
  g.scale(1, 1, thick);
  g.translate(0, len / 2, 0);
  return g;
}
/** Faceted volumetric crystal spike pointing +Y, base at the origin. `base` is where the widest point sits (0..1). */
export function crystal(w: number, len: number, seg = 6, base = 0.16, thick = 1) {
  const l = new THREE.LatheGeometry([new THREE.Vector2(0.0001, 0), new THREE.Vector2(w, len * base), new THREE.Vector2(0.0001, len)], seg);
  const g = l.toNonIndexed();
  l.dispose();
  if (thick !== 1) g.scale(1, 1, thick);
  g.computeVertexNormals();
  return g;
}
let _glowTex: THREE.CanvasTexture | null = null;
/** Soft additive glow billboard. */
export function glowSprite(color: number, size: number, opacity = 0.7) {
  if (!_glowTex) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d");
    if (!x) throw new Error("Canvas 2D unavailable");
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.25, "rgba(255,255,255,0.55)");
    gr.addColorStop(0.6, "rgba(255,255,255,0.12)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    _glowTex = new THREE.CanvasTexture(c); _glowTex.userData["shared"] = true;
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: _glowTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  sp.scale.setScalar(size);
  sp.renderOrder = 3;
  return sp;
}
/** Adds an ink outline to every toon-lit mesh under `root`. */
export function outline(root: THREE.Object3D, minVertices = 0) {
  const m = mats();
  const found: THREE.Mesh[] = [];
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && !mesh.userData["noOutline"] && mesh.material === m.lit && mesh.geometry.getAttribute("position").count >= minVertices) found.push(mesh);
  });
  for (const me of found) {
    // Rambut/kain lentur (SkinnedMesh): garis tinta ikut melentur dengan kerangka yang sama
    if ((me as THREE.SkinnedMesh).isSkinnedMesh) {
      const sk = me as THREE.SkinnedMesh, ol = new THREE.SkinnedMesh(sk.geometry, m.line);
      ol.frustumCulled = false;
      me.add(ol);
      ol.updateMatrixWorld(true);
      ol.bind(sk.skeleton, sk.bindMatrix);
      continue;
    }
    me.add(new THREE.Mesh(me.geometry, m.line));
  }
}
/** Double-ended crystal along Y, centred. */
export function gem(w: number, len: number, thick = 1) {
  const g = new THREE.OctahedronGeometry(1);
  g.scale(w, len / 2, w * thick);
  return g;
}

export class PB {
  private g: Record<Kind, THREE.BufferGeometry[]> = { lit: [], glow: [], ice: [] };
  private put(geo: THREE.BufferGeometry, color: number, p: V3, s: V3 | number, kind: Kind) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (typeof s === "number") _s.set(s, s, s);
    else _s.set(s[0], s[1], s[2]);
    g.applyMatrix4(_m.compose(_p.set(p[0], p[1], p[2]), _q, _s));
    _c.set(color);
    const n = g.getAttribute("position").count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      col[i * 3] = _c.r;
      col[i * 3 + 1] = _c.g;
      col[i * 3 + 2] = _c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    if (geo.index) geo.dispose();
    this.g[kind].push(g);
    return this;
  }
  /** Add a primitive with an Euler rotation. */
  add(geo: THREE.BufferGeometry, color: number, p: V3 = Z, r: V3 = Z, s: V3 | number = 1, kind: Kind = "lit") {
    _q.setFromEuler(_e.set(r[0], r[1], r[2]));
    return this.put(geo, color, p, s, kind);
  }
  /** Add a +Y primitive pointing along `dir`. */
  aim(geo: THREE.BufferGeometry, color: number, p: V3, dir: V3, s: V3 | number = 1, kind: Kind = "lit") {
    _q.setFromUnitVectors(UP, _d.set(dir[0], dir[1], dir[2]).normalize());
    return this.put(geo, color, p, s, kind);
  }
  /** Add a +Y blade at compass angle `a`, tilted `tilt` rad outward from straight down, its flat side facing out. */
  petal(geo: THREE.BufferGeometry, color: number, p: V3, a: number, tilt: number, kind: Kind = "lit") {
    _q.setFromEuler(_e.set(Math.PI - tilt, a, 0, "YXZ"));
    _e.order = "XYZ";
    return this.put(geo, color, p, 1, kind);
  }
  /** Bangun sub-model di bingkainya sendiri (muka +Z, atas +Y, pusat di origin), lalu tempatkan utuh dengan posisi + rotasi Euler. */
  group(fn: (pb: PB) => void, p: V3, r: V3 = Z, s = 1) {
    const sub = new PB();
    fn(sub);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2])), new THREE.Vector3(s, s, s));
    (["lit", "glow", "ice"] as const).forEach((k) => { for (const g of sub.g[k]) { g.applyMatrix4(m); this.g[k].push(g); } });
    return this;
  }
  geometry(kind: Kind) {
    const list = this.g[kind];
    return list.length ? mergeGeometries(list) : null;
  }
  build(parent?: THREE.Object3D) {
    const grp = new THREE.Group();
    const m = mats();
    (["lit", "glow", "ice"] as const).forEach((k) => {
      const geo = this.geometry(k);
      if (!geo) return;
      const mesh = new THREE.Mesh(geo, m[k]);
      if (k === "ice") mesh.renderOrder = 2;
      grp.add(mesh);
    });
    parent?.add(grp);
    return grp;
  }
}

/** 0 cryo, 1 holy, 2 obsidian, 3 electro, 4 merah, 5 angin, 6 netral (Ghost), 7 pasir (Ali), 8 netral, 9 Dendro (Rukkhadevata), 10 Air (Firman, biru laut), 11 api (Xbalaque), 12 merah darah (Heracles). */
export const PALETTE = [0xbfeaff, 0xffd866, 0x3d5296, 0xb46cff, 0xff5a4a, 0x7dffa0, 0xffffff, 0xe2b66a, 0xffffff, 0x8ee04a, 0x3aa8ff, 0xff7a1f, 0xd0101a];