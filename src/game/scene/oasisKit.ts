// Perkakas geometri bersama Arena Enkidu (oasis) & Kerajaan Uruk: gabung geometri berwarna, pohon kurma HD, api menyala.
import * as THREE from "three";
import { glowSprite, sph, type V3 } from "./builders";

const PI = Math.PI, TAU = PI * 2;
const Z: V3 = [0, 0, 0];
export function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
export function put(list: THREE.BufferGeometry[], geo: THREE.BufferGeometry, color: number, p: V3 = Z, r: V3 = Z, s: V3 | number = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); geo.dispose();
  if (typeof s === "number") _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
  g.applyMatrix4(_m.compose(_v.set(p[0], p[1], p[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s));
  if (!g.getAttribute("color")) {
    _c.set(color);
    const n = g.getAttribute("position").count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  }
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "color") g.deleteAttribute(k);
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  list.push(g);
}
export function merge(list: THREE.BufferGeometry[]) {
  let n = 0; for (const g of list) n += g.getAttribute("position").count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
  let o = 0;
  for (const g of list) { P.set(g.getAttribute("position").array as Float32Array, o * 3); N.set(g.getAttribute("normal").array as Float32Array, o * 3); C.set(g.getAttribute("color").array as Float32Array, o * 3); o += g.getAttribute("position").count; g.dispose(); }
  list.length = 0;
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.BufferAttribute(P, 3)); m.setAttribute("normal", new THREE.BufferAttribute(N, 3)); m.setAttribute("color", new THREE.BufferAttribute(C, 3));
  m.computeBoundingSphere(); return m;
}
/** Geometri segitiga bebas (non-indexed) dengan warna per-titik. */
export function triGeo(pos: number[], col: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
/** REVISI v4: noise PERIODIK (periode p bilangan bulat) → siluet gunung menyambung mulus di sudut 0°/360°
 *  (dulu ada "patahan" tegak seperti kotak di cakrawala). */
export function noiseP(seed: number) {
  const r = rng(seed), T = Array.from({ length: 512 }, () => r());
  return (x: number, p: number) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), a = ((i % p) + p) % p, b = (a + 1) % p; return T[a]! * (1 - u) + T[b]! * u; };
}

// ---------------------------------------------------------------- POHON KURMA HD
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _sd = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
/**
 * REVISI v24 (SEGITIGA): batang 8×6 (dulu 14×7), pelepah 6 ruas (dulu 11), 10–13 pelepah tergambar (sirip sedikit lebih
 * lebar agar tajuk tetap rimbun) & tandan kurma = 1 oktahedron per tandan (dulu 6 bola mikro) → ±70% lebih hemat.
 * Urutan pemanggilan r() TIDAK diubah (pelepah yang dilewati tetap "mengundi") → tata letak pohon/objek lain identik.
 * `far` = pohon jauh (padang luar tembok & tepi danau oasis): batang 6×5, pelepah 5 ruas, 8–9 pelepah, tanpa tandan.
 */
export function palm(L: THREE.BufferGeometry[], x: number, y0: number, z: number, h: number, r: () => number, rich = 1, far = false) {
  const lean = 0.18 + r() * 0.42, la = r() * TAU, lx = Math.cos(la), lz = Math.sin(la);
  // --- batang: tabung melengkung mulus (pangkal mengembang), cincin bekas pelepah bergantian warna
  const SEG = far ? 6 : 8, SIDES = far ? 5 : 6, pos: number[] = [], col: number[] = [];
  const C1 = new THREE.Color(0x6b5236), C2 = new THREE.Color(0x4f3c27), CB = new THREE.Color(0x3a2c1d);
  const ctr = (s: number): [number, number, number] => { const b = lean * h * s * s * 0.55; return [x + lx * b, y0 + s * h, z + lz * b]; };
  const rad = (s: number) => 0.36 * (1 - 0.42 * s) + 0.22 * Math.max(0, 1 - s * 7);
  const ring = (s: number) => { const c = ctr(s), rr = rad(s); return Array.from({ length: SIDES }, (_, k) => { const a = (k / SIDES) * TAU; return [c[0] + Math.cos(a) * rr, c[1], c[2] + Math.sin(a) * rr] as const; }); };
  let prev = ring(0);
  for (let i = 1; i <= SEG; i++) {
    const s = i / SEG, cur = ring(s), cc = i % 2 ? C1 : C2, cl = i === 1 ? CB : cc;
    for (let k = 0; k < SIDES; k++) {
      const k2 = (k + 1) % SIDES, A = prev[k]!, B = prev[k2]!, Cc = cur[k2]!, D = cur[k]!;
      pos.push(...A, ...B, ...Cc, ...A, ...Cc, ...D);
      for (let q = 0; q < 6; q++) col.push(cl.r, cl.g, cl.b);
    }
    prev = cur;
  }
  put(L, triGeo(pos, col), 0);
  const top = ctr(1);
  put(L, far ? sph(0.46, 5, 4) : sph(0.46, 7, 5), 0x3e3020, [top[0], top[1] + 0.05, top[2]], Z, [1, 0.8, 1]);
  // --- pelepah: rachis melengkung terkulai + anak daun sirip kiri-kanan
  const nF = Math.round((rich >= 1 ? 16 + r() * 4 : 13 + r() * 3) * Math.min(1, rich));   // REVISI v21: tajuk lebih rimbun (HD)
  const fp: number[] = [], fc: number[] = [];
  const G1 = new THREE.Color(0x24552c), G2 = new THREE.Color(0x1b4424), G3 = new THREE.Color(0x2f6a33), GY = new THREE.Color(0x6a6a2a), GD = new THREE.Color(0x0f2a16);
  // pelepah yang benar-benar digambar (tersebar merata di keliling tajuk)
  const keep = Math.min(nF, far ? Math.max(8, Math.min(9, Math.round(nF * 0.5))) : Math.max(10, Math.min(13, Math.round(nF * 0.68))));
  const fill = Math.min(1.3, Math.sqrt(nF / Math.max(1, keep)));   // sirip lebih lebar = kerapatan tajuk terjaga
  for (let f = 0; f < nF; f++) {
    const a = (f / nF) * TAU + r() * 0.35, tier = f % 3;
    const e0 = tier === 0 ? 0.75 + r() * 0.3 : tier === 1 ? 0.3 + r() * 0.25 : -0.05 + r() * 0.2;   // pelepah muda tegak, tua terkulai
    const len = 3.0 + r() * 1.6 + (tier === 2 ? 0.4 : 0), droop = 1.5 + r() * 0.7 + tier * 0.35;
    const base = tier === 2 && r() < 0.5 ? GY : tier === 0 ? G3 : r() < 0.5 ? G1 : G2;
    if (Math.floor(((f + 1) * keep) / nF) === Math.floor((f * keep) / nF)) continue;
    const N = far ? 5 : 6, step = len / N;
    _a.set(top[0], top[1], top[2]);
    for (let i = 0; i < N; i++) {
      const t = i / N, el = e0 - droop * Math.pow(t, 1.4);
      _d.set(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
      _b.copy(_a).addScaledVector(_d, step);
      _sd.crossVectors(_d, _up).normalize();
      const w = 0.95 * fill * Math.sin(PI * (0.12 + 0.88 * t)) * (1 - t * 0.35), sag = 0.45 * w;
      for (const side of [-1, 1]) {
        const tx = _a.x + _sd.x * w * side + _d.x * step * 0.9, ty = _a.y - sag + _d.y * step * 0.9, tz = _a.z + _sd.z * w * side + _d.z * step * 0.9;
        // sirip = dua segitiga (pangkal di rachis, ujung meruncing ke luar & turun)
        fp.push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, tx, ty, tz);
        const k = 0.75 + 0.25 * Math.sin(i * 1.7 + f);
        fc.push(base.r * 0.7, base.g * 0.7, base.b * 0.7, base.r * k, base.g * k, base.b * k, base.r * 1.15, base.g * 1.15, base.b * 1.15);
      }
      // rachis (tulang pelepah) tipis
      fp.push(_a.x, _a.y + 0.04, _a.z, _b.x, _b.y + 0.04, _b.z, _b.x, _b.y - 0.04, _b.z);
      fc.push(GD.r, GD.g, GD.b, GD.r, GD.g, GD.b, GD.r, GD.g, GD.b);
      _a.copy(_b);
    }
  }
  put(L, triGeo(fp, fc), 0);
  // tandan kurma menggantung di bawah tajuk
  const nB = 2 + Math.floor(r() * 3);
  for (let k = 0; k < nB; k++) {
    const a = r() * TAU, bx = top[0] + Math.cos(a) * 0.45, bz = top[2] + Math.sin(a) * 0.45;
    // 1 oktahedron per tandan (r() tetap diundi 6×3 kali seperti dulu → tata letak lain tidak bergeser)
    let sy = 0; for (let j = 0; j < 6; j++) { r(); sy += r(); r(); }
    if (!far) put(L, new THREE.OctahedronGeometry(0.3, 0), k % 2 ? 0x7a3a14 : 0x9a5a1c, [bx, top[1] - 0.45 - (sy / 6) * 0.45 - 0.1, bz], [0, a, 0], [1, 1.35, 1]);
  }
}


// ---------------------------------------------------------------- REVISI v21: API MENYALA SUNGGUHAN (bukan bola lampu)
// Lidah api digambar di kanvas (4 bingkai berbeda: inti putih-kuning → jingga → ujung merah transparan), dipasang sebagai
// sprite additive berpangkal di mangkuk/obor. Tiap api berganti bingkai acak, bergoyang & berdenyut sendiri, plus pendar
// hangat lembut di sekitarnya. Badan api TIDAK diredupkan saat siang (api tetap menyala); hanya pendarnya.
let _fireTex: THREE.CanvasTexture[] | null = null;
export function fireTextures() {
  if (_fireTex) return _fireTex;
  const out: THREE.CanvasTexture[] = [], r = rng(9091);
  for (let f = 0; f < 4; f++) {
    const W = 64, H = 128, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const x = cv.getContext("2d")!; x.globalCompositeOperation = "lighter";
    const lick = (cx: number, h: number, w: number, col: [number, number, number], a: number, bend: number) => {
      for (let k = 0; k < 26; k++) {
        const u = k / 25, y = H * 0.92 - u * h, ww = w * Math.sin(PI * Math.min(1, 0.18 + u * 0.95)) * (1 - u * 0.75);
        const px = cx + Math.sin(u * 3.2 + f * 1.7) * bend * u;
        const g = x.createRadialGradient(px, y, 0, px, y, Math.max(1, ww));
        g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${a * (1 - u * 0.85)})`); g.addColorStop(1, "rgba(0,0,0,0)");
        x.fillStyle = g; x.beginPath(); x.arc(px, y, Math.max(1, ww), 0, TAU); x.fill();
      }
    };
    // lidah-lidah luar merah-jingga, lalu jingga, lalu inti kuning-putih
    for (let k = 0; k < 3; k++) lick(W / 2 + (r() - 0.5) * 16, H * (0.62 + r() * 0.25), 15 + r() * 5, [255, 70 + (r() * 30 | 0), 18], 0.32, (r() - 0.5) * 18);
    lick(W / 2, H * 0.66, 17, [255, 140, 30], 0.42, (r() - 0.5) * 10);
    lick(W / 2, H * 0.42, 11, [255, 214, 110], 0.55, (r() - 0.5) * 6);
    lick(W / 2, H * 0.22, 7, [255, 250, 225], 0.75, 0);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; out.push(t);
  }
  _fireTex = out; return out;
}
// REVISI PERFORMA (audit WebGL): dulu tiap api = 3 Sprite dengan material sendiri (lidah luar, inti, pendar) + 1 fungsi
//  animasi CPU per api → ±115 api di Uruk/oasis = ±345 draw call & ratusan pergantian tekstur tiap frame.
//  Kini SEMUA api dalam satu induk digambar BATCH: 1 draw call untuk lidah api + 1 untuk pendar, dianimasikan di GPU
//  (pergantian bingkai acak, denyut & goyangan sama seperti sebelumnya). Tampilan & tanda tangan addFire() tidak berubah.
const FIRE_VS = /* glsl */ `
  attribute vec3 aPos; attribute vec4 aData; // aData: size, phase, kind (0 luar, 1 inti, 2 pendar), unused
  uniform float uT;
  varying vec2 vUv; varying float vA; varying float vFrame;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    float size = aData.x, ph = aData.y, kind = aData.z;
    float q = 1.0 + sin(uT * 13.0 + ph) * 0.08 + sin(uT * 29.0 + ph * 2.0) * 0.05;
    vec2 sc; vec2 c; float rot = 0.0;
    if (kind < 0.5) { sc = vec2(size * 0.55 * (2.0 - q), size * q); c = vec2(0.5, 0.07); rot = sin(uT * 2.1 + ph) * 0.07; vA = 0.95; }
    else if (kind < 1.5) { sc = vec2(size * 0.34 * (2.0 - q), size * 0.62 * (0.9 + q * 0.1)); c = vec2(0.5, 0.07); rot = sin(uT * 2.1 + ph) * 0.042; vA = 0.9; }
    else { sc = vec2(size * 3.2, size * 2.6); c = vec2(0.5, 0.5); vA = 0.18 + sin(uT * 9.0 + ph) * 0.04; }
    // bingkai acak berganti tiap ±0.07–0.13 dtk (inti selalu 2 bingkai dari lidah luar)
    float slot = floor(uT * 10.0 + ph * 3.7);
    float fr = mod(floor(fract(sin(slot * 12.9898 + ph * 78.233) * 43758.5453) * 4.0) + (kind > 0.5 ? 2.0 : 0.0), 4.0);
    vFrame = fr; vUv = uv;
    vec3 wsc = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), 1.0);
    vec4 mvPosition = modelViewMatrix * vec4(aPos, 1.0);
    vec2 p = (uv - c) * sc * wsc.xy;
    float cr = cos(rot), sr = sin(rot);
    mvPosition.xy += vec2(cr * p.x - sr * p.y, sr * p.x + cr * p.y);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const FIRE_FS = /* glsl */ `
  uniform sampler2D uMap; uniform vec3 uColor; uniform float uAtlas;
  varying vec2 vUv; varying float vA; varying float vFrame;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    vec2 uv = uAtlas > 0.5 ? vec2((vUv.x + vFrame) * 0.25, vUv.y) : vUv;
    vec4 tx = texture2D(uMap, uv);
    gl_FragColor = vec4(tx.rgb * uColor, tx.a * vA);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
let _fireAtlas: THREE.CanvasTexture | null = null;
let _haloTex: THREE.Texture | null = null;
function fireAtlas() {
  if (_fireAtlas) return _fireAtlas;
  const tex = fireTextures();
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 128;
  const x = cv.getContext("2d")!;
  tex.forEach((t, i) => x.drawImage(t.image as HTMLCanvasElement, i * 64, 0));
  _fireAtlas = new THREE.CanvasTexture(cv);
  _fireAtlas.colorSpace = THREE.SRGBColorSpace;
  _fireAtlas.userData["shared"] = true;
  return _fireAtlas;
}
type FireBatch = { pos: number[]; data: number[]; mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry };
const _batches = new WeakMap<THREE.Object3D, { flame: FireBatch; halo: FireBatch }>();
function makeBatch(parent: THREE.Object3D, anim: ((t: number) => void)[], halo: boolean, uT: { value: number }): FireBatch {
  const geo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  quad.translate(0.5, 0.5, 0); // uv == posisi sudut 0..1
  geo.index = quad.index;
  geo.setAttribute("position", quad.attributes["position"]!);
  geo.setAttribute("uv", quad.attributes["uv"]!);
  geo.instanceCount = 0;
  if (halo && !_haloTex) _haloTex = glowSprite(0xffffff, 1).material.map;
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      { uMap: { value: null }, uColor: { value: new THREE.Color(halo ? 0xff9a40 : 0xffffff) }, uAtlas: { value: halo ? 0 : 1 } },
    ]),
    vertexShader: FIRE_VS,
    fragmentShader: FIRE_FS,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: !halo,
  });
  mat.uniforms["uMap"]!.value = halo ? _haloTex : fireAtlas();
  mat.uniforms["uT"] = uT;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = halo ? 3 : 0;
  mesh.name = halo ? "fire-halo-batch" : "fire-batch";
  mesh.userData["fire"] = true;
  // pendar ikut diredupkan siang hari oleh oasisArena (dulu Sprite pendar masuk daftar `glows`)
  if (halo) mesh.userData["fireHalo"] = mat.uniforms["uColor"]!.value;
  parent.add(mesh);
  return { pos: [], data: [], mesh, geo };
}
function pushFire(b: FireBatch, x: number, y: number, z: number, size: number, ph: number, kind: number) {
  b.pos.push(x, y, z);
  b.data.push(size, ph, kind, 0);
  const n = b.pos.length / 3;
  b.geo.setAttribute("aPos", new THREE.InstancedBufferAttribute(new Float32Array(b.pos), 3));
  b.geo.setAttribute("aData", new THREE.InstancedBufferAttribute(new Float32Array(b.data), 4));
  b.geo.instanceCount = n;
}
/** Pasang api di (x,y,z) = dasar api (permukaan mangkuk/obor). size ≈ tinggi api. */
export function addFire(parent: THREE.Object3D, anim: ((t: number) => void)[], x: number, y: number, z: number, size: number, halo = true) {
  let B = _batches.get(parent);
  if (!B) {
    const uT = { value: 0 };
    B = { flame: makeBatch(parent, anim, false, uT), halo: makeBatch(parent, anim, true, uT) };
    _batches.set(parent, B);
    anim.push((t) => {
      uT.value = t;
    });
  }
  const ph = Math.random() * 100;
  pushFire(B.flame, x, y, z, size, ph, 0);
  pushFire(B.flame, x, y, z, size, ph, 1);
  if (halo) pushFire(B.halo, x, y + size * 0.45, z, size, ph, 2);
}