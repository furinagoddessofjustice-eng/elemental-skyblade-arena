// FILE: src/game/scene/hydroFx.ts  (salin SELURUH isi di bawah ini, ganti total isi file src/game/scene/hydroFx.ts)
// HERO Firman (Air/Hydro) — REVISI EFEK AIR HD. Semua efek visual skill Firman dibuat khusus (tidak memakai FX hero lain):
//  · Shader air mengalir (riak, buih putih di tepi, kilau) untuk tebasan pedang, aura, pilar & laser water jet.
//  · Serang biasa: bola air bening berkilau + ekor tetesan; hit ke-4 pilar air bergelombang + mahkota cipratan.
//  · Mode Pedang Hitam: tebasan sabit air biru BESAR (hit ke-4 tebasan putar 360°) + aura arus air mengorbit tubuh.
//  · E Rantai Abyss: portal air beriak → rantai HITAM menancap; boss dililit rantai BERDURI.
//  · R Grimoire Bintang Biru: semburan bintang biru + sigil di atas kepala musuh yang bingung, retakan DEF World Boss.
//  · Q Tebasan Water Jet (MEGAH): sigil air raksasa + pusaran air terkumpul di ujung jari → laser air tebal berlapis
//    dengan spiral air & kabut → tebasan putar 360° yang meninggalkan sayatan air di lantai + semburan darah.
// Semua pool instanced & dibatasi (AGENTS.md: VFX pooled/bounded), dibaca murni dari g.firman.
import * as THREE from "three";
import type { Game } from "../engine";
import { FIRMAN, FIRMAN_HERO } from "../rules";

const PI = Math.PI, TAU = PI * 2;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sstep = (a: number, b: number, v: number) => { const u = clamp01((v - a) / (b - a)); return u * u * (3 - 2 * u); };
const hash = (i: number) => { const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); };
const AQUA = 0x3aa8ff, DEEP = 0x1d5fa8, FOAM = 0xe8f6ff, ICEB = 0x9cd8ff, STAR = 0x5a8cff, BLACK = 0x0c0d12, CYAN = 0x6fe3ff, BLOOD = 0xb0101a;

function additive(map: THREE.Texture | null = null, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color: 0xffffff, map, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
}
function canvas(S: number) { const c = document.createElement("canvas"); c.width = c.height = S; return { c, x: c.getContext("2d")! }; }
function glowTexture() {
  const { c, x } = canvas(64), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,0.55)"); g.addColorStop(0.6, "rgba(255,255,255,0.12)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
/** Tetes air HD: badan bening, tepi terang, kilau tajam di kiri atas. */
function dropTexture() {
  const S = 64, { c, x } = canvas(S), C = S / 2;
  const g = x.createRadialGradient(C, C, 0, C, C, C - 2);
  g.addColorStop(0, "rgba(255,255,255,0.35)"); g.addColorStop(0.7, "rgba(255,255,255,0.55)"); g.addColorStop(0.92, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.beginPath(); x.arc(C, C, C - 2, 0, TAU); x.fill();
  x.fillStyle = "rgba(255,255,255,1)"; x.beginPath(); x.ellipse(C - 9, C - 10, 7, 4, -0.7, 0, TAU); x.fill();
  return new THREE.CanvasTexture(c);
}
/** Riak air: beberapa cincin bergelombang + buih. */
function rippleTexture() {
  const S = 256, { c, x } = canvas(S), C = S / 2;
  x.strokeStyle = "#fff";
  for (let i = 0; i < 6; i++) {
    x.globalAlpha = 1 - i * 0.14; x.lineWidth = 7 - i; x.beginPath();
    for (let k = 0; k <= 120; k++) { const a = (k / 120) * TAU, r = C - 8 - i * 17 + Math.sin(a * (7 + i) + i * 2) * 2.5 + Math.sin(a * 3 - i) * 2; k ? x.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r) : x.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r); }
    x.stroke();
  }
  x.globalAlpha = 1; x.fillStyle = "#fff";
  for (let i = 0; i < 90; i++) { const a = hash(i) * TAU, r = C - 10 - hash(i + 9) * 30; x.globalAlpha = 0.4 + hash(i + 3) * 0.6; x.beginPath(); x.arc(C + Math.cos(a) * r, C + Math.sin(a) * r, 1 + hash(i + 5) * 2.5, 0, TAU); x.fill(); }
  x.globalAlpha = 1; return new THREE.CanvasTexture(c);
}
/** Portal air: cincin beriak berlapis dengan pusat gelap. */
function portalTexture() {
  const S = 256, { c, x } = canvas(S), C = S / 2;
  x.strokeStyle = "#fff";
  for (let i = 0; i < 5; i++) {
    x.globalAlpha = 1 - i * 0.17; x.lineWidth = 9 - i * 1.4; x.beginPath();
    for (let k = 0; k <= 96; k++) { const a = (k / 96) * TAU, r = C - 12 - i * 16 + Math.sin(a * (6 + i) + i) * 3; k ? x.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r) : x.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r); }
    x.stroke();
  }
  x.globalAlpha = 1; return new THREE.CanvasTexture(c);
}
/** Kolom air: garis-garis arus vertikal, memudar ke atas. */
function columnTexture() {
  const S = 128, { c, x } = canvas(S);
  for (let i = 0; i < 26; i++) {
    const px = hash(i) * S, w = 2 + hash(i + 4) * 6, gr = x.createLinearGradient(0, S, 0, 0);
    gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(0.7, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = gr; x.fillRect(px, 0, w, S);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t;
}
/** Bintang 4 sudut tajam (Grimoire). */
function starTexture() {
  const S = 128, { c, x } = canvas(S), C = S / 2, g = x.createRadialGradient(C, C, 0, C, C, C);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.15, "rgba(255,255,255,0.8)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - PI / 2, r = i % 2 ? C * 0.12 : C * 0.98; i ? x.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r) : x.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r); }
  x.closePath(); x.fill(); return new THREE.CanvasTexture(c);
}
/** Sigil grimoire AIR (REVISI tanpa bintang/heptagram): lingkar + 8 tetes air melingkar + ombak spiral di tengah. */
function sigilTexture() {
  const S = 256, { c, x } = canvas(S), C = S / 2;
  x.strokeStyle = "#fff"; x.fillStyle = "#fff"; x.lineWidth = 6; x.beginPath(); x.arc(C, C, C - 10, 0, TAU); x.stroke();
  x.lineWidth = 3; x.beginPath(); x.arc(C, C, C - 30, 0, TAU); x.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU - PI / 2;
    x.save(); x.translate(C + Math.cos(a) * (C - 62), C + Math.sin(a) * (C - 62)); x.rotate(a + PI / 2);
    x.beginPath(); x.moveTo(0, -18); x.quadraticCurveTo(13, 4, 0, 14); x.quadraticCurveTo(-13, 4, 0, -18); x.fill(); x.restore();
  }
  x.lineWidth = 4; x.beginPath();
  for (let k = 0; k <= 120; k++) { const u = k / 120, a = u * TAU * 2, r = 6 + u * 34; k ? x.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r) : x.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r); }
  x.stroke();
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; x.beginPath(); x.arc(C + Math.cos(a) * (C - 20), C + Math.sin(a) * (C - 20), 4, 0, TAU); x.fill(); }
  return new THREE.CanvasTexture(c);
}
/** Sigil AIR ulti (HD 512): lingkar ganda, ombak melingkar, 12 glyph tetes air, gelombang melingkar & spiral air di tengah (REVISI: heksagram dihapus). */
function waterSigilTexture() {
  const S = 512, { c, x } = canvas(S), C = S / 2;
  x.strokeStyle = "#fff"; x.fillStyle = "#fff";
  x.lineWidth = 8; x.beginPath(); x.arc(C, C, C - 12, 0, TAU); x.stroke();
  x.lineWidth = 3; x.beginPath(); x.arc(C, C, C - 30, 0, TAU); x.stroke();
  // ombak melingkar di antara dua cincin
  x.lineWidth = 3; x.beginPath();
  for (let k = 0; k <= 240; k++) { const a = (k / 240) * TAU, r = C - 21 + Math.sin(a * 36) * 6; k ? x.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r) : x.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r); }
  x.stroke();
  // glyph tetes air
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, r = C - 62, px = C + Math.cos(a) * r, py = C + Math.sin(a) * r;
    x.save(); x.translate(px, py); x.rotate(a + PI / 2);
    x.beginPath(); x.moveTo(0, -16); x.quadraticCurveTo(12, 4, 0, 12); x.quadraticCurveTo(-12, 4, 0, -16); x.fill();
    x.restore();
  }
  x.lineWidth = 4; x.beginPath(); x.arc(C, C, C - 92, 0, TAU); x.stroke();
  // REVISI: heksagram diganti cincin gelombang air (lambang elemen Air)
  x.lineWidth = 4; x.beginPath();
  for (let k = 0; k <= 200; k++) { const a = (k / 200) * TAU, r = C - 120 + Math.sin(a * 12) * 9; k ? x.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r) : x.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r); }
  x.stroke();
  // spiral air di tengah
  x.lineWidth = 5; x.beginPath();
  for (let k = 0; k <= 160; k++) { const u = k / 160, a = u * TAU * 2.5, r = 10 + u * 70; k ? x.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r) : x.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r); }
  x.stroke();
  x.beginPath(); x.arc(C, C, 14, 0, TAU); x.fill();
  return new THREE.CanvasTexture(c);
}

// ---- shader AIR mengalir (aditif)
const NOISE = `
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ return vn(p) * 0.55 + vn(p * 2.1 + 3.7) * 0.3 + vn(p * 4.3 + 7.1) * 0.15; }`;
const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
/** Sabit air: u sepanjang lengkung (0→1), v melintang (0 dalam → 1 tepi luar). uP = kepala tebasan, uTr = panjang ekor. */
function crescentMat() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uT: { value: 0 }, uA: { value: 0 }, uP: { value: 1 }, uTr: { value: 0.9 }, uC1: { value: new THREE.Color(FOAM) }, uC2: { value: new THREE.Color(AQUA) }, uC3: { value: new THREE.Color(DEEP) } },
    vertexShader: VERT,
    fragmentShader: `varying vec2 vUv; uniform float uT, uA, uP, uTr; uniform vec3 uC1, uC2, uC3; ${NOISE}
      void main(){
        float u = vUv.x, v = vUv.y;
        float head = step(u, uP) * smoothstep(uP - uTr, uP, u);
        float prof = smoothstep(0.0, 0.3, v) * (1.0 - smoothstep(0.88, 1.0, v));
        float flow = fbm(vec2(u * 26.0 - uT * 7.0, v * 3.5 + uT * 1.5));
        float foam = smoothstep(0.62, 0.92, v) * smoothstep(0.45, 0.8, flow) + smoothstep(uP - 0.06, uP, u) * step(u, uP) * 0.8;
        float glint = pow(vn(vec2(u * 30.0 - uT * 12.0, v * 4.0)), 6.0) * 1.6;
        vec3 col = mix(uC3, uC2, smoothstep(0.1, 0.7, v + flow * 0.3));
        col = mix(col, uC1, clamp(foam + glint, 0.0, 1.0));
        float a = head * prof * (0.45 + 0.75 * flow) * uA;
        gl_FragColor = vec4(col * a, 1.0);
      }`,
  });
}
/** Laser water jet: v sepanjang laser, u melingkar. uL = panjang (dunia) agar arus tetap rapat. */
function beamMat(c1: number, c2: number, speed: number) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uT: { value: 0 }, uA: { value: 0 }, uL: { value: 10 }, uC1: { value: new THREE.Color(c1) }, uC2: { value: new THREE.Color(c2) } },
    vertexShader: VERT,
    fragmentShader: `varying vec2 vUv; uniform float uT, uA, uL; uniform vec3 uC1, uC2; ${NOISE}
      void main(){
        float along = vUv.y * uL;
        float s = fbm(vec2(vUv.x * 10.0, along * 0.9 - uT * ${speed.toFixed(1)}));
        float streak = pow(vn(vec2(vUv.x * 24.0, along * 0.35 - uT * ${(speed * 1.6).toFixed(1)})), 3.0);
        vec3 col = mix(uC2, uC1, clamp(s * 0.8 + streak, 0.0, 1.0));
        float tipFade = 1.0 - smoothstep(0.96, 1.0, vUv.y);
        float a = (0.45 + 0.7 * s + streak) * tipFade * uA;
        gl_FragColor = vec4(col * a, 1.0);
      }`,
  });
}
/** Geometri sabit di bidang XZ (pusat di origin, ujung tengah menghadap +Z), radius luar 1. */
function crescentGeo(arc: number, full: boolean, segs = 64) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs, a = full ? u * TAU : -arc / 2 + arc * u;
    const w = full ? 0.55 + 0.45 * Math.sin(u * PI) : Math.pow(Math.sin(u * PI), 0.65);
    const inner = 1 - 0.38 * w - 0.02;
    for (const j of [0, 1]) {
      const r = j ? 1 : inner, y = j ? 0.04 * w : -0.02 * w;
      pos.push(Math.sin(a) * r, y, Math.cos(a) * r); uv.push(u, j);
    }
    if (i < segs) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

type Inst = THREE.InstancedMesh;
export function createHydroFx() {
  const root = new THREE.Group(); root.name = "hydro-fx";
  const o = new THREE.Object3D(), col = new THREE.Color(), v = new THREE.Vector3(), q = new THREE.Quaternion();
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Zv = new THREE.Vector3(0, 0, 1);
  const pools: Inst[] = [];
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, order = 4) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false; m.count = 0; m.renderOrder = order;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, col.set(0xffffff));
    root.add(m); pools.push(m); return m;
  };
  const put = (m: Inst, c: number, k = 1) => {
    if (m.count >= m.instanceMatrix.count || k <= 0.002) return;
    o.updateMatrix(); const i = m.count++; m.setMatrixAt(i, o.matrix); col.set(c); if (k !== 1) col.multiplyScalar(k); m.setColorAt(i, col);
  };
  const glowTex = glowTexture(), portalTex = portalTexture(), starTex = starTexture(), sigilTex = sigilTexture();
  const dropTex = dropTexture(), rippleTex = rippleTexture(), colTex = columnTexture(), wSigilTex = waterSigilTexture();
  const glow = inst(new THREE.PlaneGeometry(1, 1), additive(glowTex), 900, 6);
  const drop = inst(new THREE.PlaneGeometry(1, 1), additive(dropTex), 900, 6);
  const portal = inst(new THREE.PlaneGeometry(1, 1), additive(portalTex), 60, 5);
  const star = inst(new THREE.PlaneGeometry(1, 1), additive(starTex), 260, 6);
  const sigil = inst(new THREE.PlaneGeometry(1, 1), additive(sigilTex), 60, 6);
  const floorSigil = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), additive(sigilTex), 20, 5);
  const ripple = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), additive(rippleTex), 140, 5);
  // tetes darah (tidak aditif — merah pekat)
  const blood = inst(new THREE.SphereGeometry(0.07, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 360, 5);
  // rantai HITAM pekat (solid) + duri
  const link = inst(new THREE.TorusGeometry(0.13, 0.035, 6, 12).scale(1.5, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.85, roughness: 0.35 }), 1100, 5);
  const thorn = inst(new THREE.ConeGeometry(0.05, 0.24, 5).translate(0, 0.12, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.8, roughness: 0.4 }), 500, 5);
  const bead = inst(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, fog: false }), 260, 5);
  const column = inst(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0), additive(colTex, 0.75), 40, 5);
  // ---- sabit air HD (pedang hitam): pool 8 + 1 cincin penuh untuk hit ke-4 + 2 pita aura
  const arcGeo = crescentGeo(2.5, false), ringGeo = crescentGeo(TAU, true, 96);
  const mkMesh = (geo: THREE.BufferGeometry, mat: THREE.ShaderMaterial, order: number) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.visible = false; m.renderOrder = order; root.add(m); return m; };
  const slashMeshes = Array.from({ length: 8 }, () => mkMesh(arcGeo, crescentMat(), 7));
  const slashInner = Array.from({ length: 8 }, () => { const mm = crescentMat(); mm.uniforms["uC2"]!.value.set(CYAN); return mkMesh(arcGeo, mm, 7); });
  const slashOuter = Array.from({ length: 8 }, () => { const mm = crescentMat(); mm.uniforms["uC1"]!.value.set(ICEB); mm.uniforms["uC2"]!.value.set(DEEP); mm.uniforms["uC3"]!.value.set(0x0a2a66); return mkMesh(arcGeo, mm, 6); });
  const fullMeshes = Array.from({ length: 3 }, () => mkMesh(ringGeo, crescentMat(), 7));
  const auraMeshes = Array.from({ length: 3 }, () => mkMesh(ringGeo, crescentMat(), 6));
  // ---- laser water jet: inti putih + arus air (shader) + selubung luar + sigil air raksasa
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).rotateX(PI / 2).translate(0, 0, 0.5);
  const jetCore = new THREE.Mesh(beamGeo, additive(glowTex, 1)); (jetCore.material as THREE.MeshBasicMaterial).color.set(0xffffff);
  const jetMid = new THREE.Mesh(beamGeo, beamMat(FOAM, AQUA, 30));
  const jetOuter = new THREE.Mesh(beamGeo, beamMat(ICEB, DEEP, 18));
  for (const m of [jetCore, jetMid, jetOuter]) { m.frustumCulled = false; m.visible = false; root.add(m); }
  jetCore.renderOrder = 8; jetMid.renderOrder = 7; jetOuter.renderOrder = 6;
  const bigSigil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), additive(wSigilTex, 0));
  const backSigil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), additive(wSigilTex, 0));
  for (const m of [bigSigil, backSigil]) { m.frustumCulled = false; m.visible = false; m.renderOrder = 5; root.add(m); }
  const billboard = (cam: THREE.Camera, roll = 0) => { o.quaternion.copy(cam.quaternion); if (roll) o.quaternion.multiply(q.setFromAxisAngle(Zv, roll)); };
  const chainLine = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, k: number, thorny: boolean, seed: number, t: number) => {
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz) || 0.01, n = Math.min(44, Math.max(3, Math.round(d / 0.3)));
    v.set(dx, dy, dz).normalize();
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, wob = Math.sin(u * 9 + t * 6 + seed) * 0.06 * (1 - u);
      o.position.set(ax + dx * u + wob, ay + dy * u, az + dz * u - wob);
      o.quaternion.setFromUnitVectors(X, v);
      if (i % 2) o.quaternion.premultiply(q.setFromAxisAngle(v, PI / 2));
      o.scale.setScalar(1);
      put(link, BLACK, k);
      if (thorny && i % 2 === 0) {
        for (const sd of [-1, 1]) {
          o.quaternion.setFromUnitVectors(Y, v); o.quaternion.multiply(q.setFromAxisAngle(Zv, sd * 1.2 + i));
          o.scale.setScalar(1); put(thorn, 0x1a1c24, k);
        }
      }
    }
  };
  const setU = (m: THREE.Mesh, a: number, p = 1, tr = 0.9, t = 0) => { const u = (m.material as THREE.ShaderMaterial).uniforms; u["uA"]!.value = a; u["uP"]!.value = p; u["uTr"]!.value = tr; u["uT"]!.value = t; };
  /** cipratan tetes air (billboard) mengikuti lintasan parabola */
  const spray = (cam: THREE.Camera, x: number, y: number, z: number, n: number, u: number, r: number, h: number, seed: number, c = FOAM, size = 0.35) => {
    const f = 1 - u;
    for (let k = 0; k < n; k++) {
      const a = hash(k * 1.3 + seed) * TAU, sp = 0.5 + hash(k * 2.7 + seed) * 0.6, rr = u * r * sp, yy = y + h * sp * (u * 2 - u * u * 2.2);
      billboard(cam); o.position.set(x + Math.sin(a) * rr, Math.max(gy + 0.05, yy), z + Math.cos(a) * rr); o.scale.setScalar(size * (0.5 + hash(k + seed) * 0.8) * (0.4 + f * 0.8));
      put(drop, k % 3 ? ICEB : c, f * 1.2);
    }
  };
  let lastT = 0,
    gy = 0;
  return {
    root,
    update(g: Game, t: number, cam: THREE.Camera) {
      const dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t; void dt;
      for (const m of pools) m.count = 0;
      const st = g.firman, p = g.p;
      // REVISI v32: di Jelajah Uruk lantai tidak di y = 0 (tanah kota, tangga, jembatan) → efek lantai ikut naik
      gy = g.explore ? (g.exploreY ?? 0) : 0;
      o.rotation.set(0, 0, 0); o.scale.setScalar(1);
      // ===== peluru air HD: bola bening berlapis + kilau + ekor tetesan
      for (const b of st.bullets) {
        billboard(cam); o.position.set(b.x, b.y, b.z); o.scale.setScalar(0.62); put(drop, FOAM, 1.3);
        o.scale.setScalar(1.5); put(glow, AQUA, 1);
        billboard(cam, t * 6); o.scale.setScalar(0.95); put(ripple, CYAN, 0.6);
        const sp = Math.hypot(b.vx, b.vy, b.vz) || 1;
        for (let k = 1; k <= 8; k++) {
          billboard(cam);
          o.position.set(b.x - b.vx / sp * k * 0.24 + Math.sin(t * 30 + k) * 0.03, b.y - b.vy / sp * k * 0.24 + Math.cos(t * 24 + k) * 0.03, b.z - b.vz / sp * k * 0.24);
          o.scale.setScalar(0.42 - k * 0.04); put(k % 2 ? drop : glow, k % 2 ? ICEB : AQUA, 1 - k * 0.1);
        }
      }
      // ===== cipratan, pilar air & genangan darah-air
      for (const s of st.splashes) {
        const life = s.k === 0 ? 0.9 : 0.6, u = clamp01(s.t / life), f = 1 - u, isBlood = s.k === 4;
        o.quaternion.identity();
        for (let r2 = 0; r2 < 2; r2++) {
          o.position.set(s.x, gy + 0.06 + r2 * 0.01, s.z); o.rotation.set(0, t * (r2 ? -1.5 : 2) + s.x, 0); o.quaternion.setFromEuler(o.rotation);
          o.scale.setScalar(s.r * 2 * (0.25 + u * (r2 ? 1.3 : 0.9))); put(ripple, isBlood ? 0x7a0a10 : r2 ? CYAN : AQUA, (r2 ? 0.8 : 1.3) * f);
        }
        if (s.k === 0) {
          const hgt = 6 * sstep(0, 0.22, u) * (1 - sstep(0.6, 1, u));
          o.quaternion.identity(); o.position.set(s.x, gy + 0, s.z); o.rotation.set(0, t * 3, 0); o.quaternion.setFromEuler(o.rotation);
          o.scale.set(s.r * 0.5, hgt + 0.01, s.r * 0.5); put(column, AQUA, 1);
          o.rotation.set(0, -t * 4, 0); o.quaternion.setFromEuler(o.rotation);
          o.scale.set(s.r * 0.3, hgt * 1.15 + 0.01, s.r * 0.3); put(column, FOAM, 1);
          o.scale.set(s.r * 0.72, hgt * 0.45 + 0.01, s.r * 0.72); put(column, DEEP, 0.8);
          billboard(cam); o.position.set(s.x, gy + hgt + 0.2, s.z); o.scale.setScalar(s.r * 1.1 * f + 0.2); put(glow, FOAM, f);
        }
        if (isBlood) {
          for (let k = 0; k < 14; k++) {
            const a = hash(k * 1.7 + s.x) * TAU, sp = 0.4 + hash(k * 3.1 + s.z) * 0.8, rr = u * s.r * 1.6 * sp, yy = gy + 0.6 + 2.4 * sp * (u * 2 - u * u * 2.4);
            o.quaternion.identity(); o.position.set(s.x + Math.sin(a) * rr, Math.max(gy + 0.04, yy), s.z + Math.cos(a) * rr); o.scale.setScalar((0.7 + hash(k) * 1.1) * (0.5 + f)); put(blood, k % 3 ? BLOOD : 0x6a050a, 1);
          }
        } else spray(cam, s.x, gy + 0.3, s.z, s.k === 2 ? 8 : 16, u, s.r * 1.1, s.k === 0 ? 4.5 : 1.8, s.x + s.z);
        billboard(cam); o.position.set(s.x, gy + 0.8, s.z); o.scale.setScalar(s.r * 1.3 * f); put(glow, isBlood ? 0x5a0a10 : AQUA, 0.7 * f);
      }
      // ===== tebasan sabit air HD (Pedang Hitam)
      let si = 0, fi = 0;
      for (const s of st.slashes ?? []) {
        const u = clamp01(s.t / (s.full ? 0.5 : 0.36)), head = sstep(0, 0.55, u), fade = 1 - sstep(0.55, 1, u);
        if (s.full) {
          const m = fullMeshes[fi++]; if (!m) continue;
          m.visible = true; m.position.set(s.x, gy + 1.0, s.z); m.rotation.set(0, s.yaw, 0); m.scale.setScalar(s.r * (0.85 + u * 0.25));
          setU(m, 1.6 * fade, head, 0.95, t);
        } else {
          const m = slashMeshes[si], mi = slashInner[si]; si++; if (!m || !mi) continue;
          const side = s.s % 2 ? -1 : 1, tilt = (s.s === 2 ? 0.55 : 0.28) * side;
          const mo = slashOuter[si - 1];
          for (const [mm, sc, a, lag] of [[m, 1, 1.9, 0], [mi, 0.78, 1.25, 0], [mo, 1.18, 0.9, 0.12]] as const) {
            if (!mm) continue;
            // REVISI: lapisan ke-3 (bayangan arus air biru tua) sedikit tertinggal → tebasan lebih tebal, panjang & megah
            mm.visible = true; mm.position.set(s.x + Math.sin(s.yaw) * 0.3, gy + 1.05 - lag, s.z + Math.cos(s.yaw) * 0.3);
            mm.rotation.set(0, s.yaw - side * lag, tilt * (1 + lag), "YXZ"); mm.scale.set(side * s.r * sc, s.r * sc, s.r * sc * (0.9 + u * 0.2));
            setU(mm, a * fade, Math.max(0, head - lag), 0.85, t);
          }
          // kilatan di kepala tebasan + kabut air
          const ha = s.yaw + side * (-1.25 + 2.5 * head);
          billboard(cam); o.position.set(s.x + Math.sin(ha) * s.r * 0.95, gy + 1.05, s.z + Math.cos(ha) * s.r * 0.95); o.scale.setScalar(1.6 * fade); put(glow, FOAM, 1.1 * fade);
          o.scale.setScalar(2.8 * fade); put(glow, AQUA, 0.6 * fade);
        }
        // tetes air terlempar di sepanjang lengkung
        const arc = s.full ? TAU : 2.5, n = s.full ? 26 : 14;
        for (let k = 0; k < n; k++) {
          const w = hash(k * 1.9 + s.yaw), aa = s.yaw + (s.full ? w * TAU : (w - 0.5) * arc) * (s.s % 2 ? -1 : 1), rr = s.r * (0.75 + hash(k * 2.3) * 0.4) + u * 1.6;
          billboard(cam); o.position.set(s.x + Math.sin(aa) * rr, gy + 1.0 + (hash(k * 3.7) - 0.3) * 1.2 - u * u * 1.2, s.z + Math.cos(aa) * rr); o.scale.setScalar(0.3 + hash(k) * 0.3);
          put(drop, k % 2 ? FOAM : ICEB, (1 - u) * 1.3);
        }
      }
      for (; si < slashMeshes.length; si++) { slashMeshes[si]!.visible = false; slashInner[si]!.visible = false; slashOuter[si]!.visible = false; }
      for (; fi < fullMeshes.length; fi++) fullMeshes[fi]!.visible = false;
      // ===== Rantai Abyss
      const E = FIRMAN.e;
      st.chains.forEach((c, i) => {
        const lt = c.t - c.d; if (lt < 0) return;
        const open = sstep(0, 0.2, lt), close = 1 - sstep(E.delay + c.dur - 0.4, E.delay + c.dur, lt), k = open * close;
        const tgt = c.tid >= 0 ? g.enemies.find((e) => e.id === c.tid && !e.dead) : undefined;
        const ex = tgt ? tgt.x : c.ex, ez = tgt ? tgt.z : c.ez, ey = tgt ? Math.max(gy + 0.4, tgt.y + tgt.r * 0.9) : gy;
        v.set(ex - c.px, ey - c.py, ez - c.pz).normalize();
        o.position.set(c.px, c.py, c.pz); o.quaternion.setFromUnitVectors(Zv, v); o.quaternion.multiply(q.setFromAxisAngle(Zv, t * 2 + i));
        o.scale.setScalar(1.6 * k); put(portal, AQUA, 1.3 * k);
        o.quaternion.multiply(q.setFromAxisAngle(Zv, -t * 4)); o.scale.setScalar(1.15 * k); put(ripple, FOAM, 0.8 * k);
        billboard(cam); o.position.set(c.px, c.py, c.pz); o.scale.setScalar(1.9 * k); put(glow, DEEP, 0.8 * k);
        if (lt < 0.5) for (let d = 0; d < 4; d++) { billboard(cam); o.position.set(c.px + (hash(d + i) - 0.5) * 0.8, c.py - lt * 3 - d * 0.2, c.pz + (hash(d * 3 + i) - 0.5) * 0.8); o.scale.setScalar(0.25); put(drop, ICEB, k); }
        const fly = sstep(0, E.delay, lt);
        chainLine(c.px, c.py, c.pz, c.px + (ex - c.px) * fly, c.py + (ey - c.py) * fly, c.pz + (ez - c.pz) * fly, close, c.thorn, i, t);
        if (c.hit && !tgt) { o.quaternion.identity(); o.position.set(ex, gy + 0.07, ez); o.rotation.set(0, i, 0); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(1.6); put(ripple, DEEP, 0.9 * close); }
      });
      for (const e of g.enemies) {
        if (e.dead) continue;
        if ((e.thornT ?? 0) > 0) {
          const k = clamp01((e.thornT ?? 0) / 0.5), H = Math.max(1.4, e.r * 1.8), rad = e.r * 0.8 + 0.2;
          for (let s2 = 0; s2 < 2; s2++) {
            let px = 0, py = 0, pz = 0;
            for (let j = 0; j <= 16; j++) {
              const u = j / 16, a = u * TAU * 2 + s2 * PI + t * 0.8, x = e.x + Math.sin(a) * rad, y = e.y + 0.3 + u * H, z = e.z + Math.cos(a) * rad;
              if (j) chainLine(px, py, pz, x, y, z, k, true, j + s2 * 20, t);
              px = x; py = y; pz = z;
            }
          }
        }
        if ((e.charmT ?? 0) > 0) {
          const k = clamp01((e.charmT ?? 0) / 0.5), hy = e.y + e.r * 2 + 0.9;
          billboard(cam, t * 2 + e.id); o.position.set(e.x, hy, e.z); o.scale.setScalar(1.1 + e.r * 0.3); put(sigil, STAR, 1.2 * k);
          for (let s2 = 0; s2 < 3; s2++) { const a = t * 3 + (s2 / 3) * TAU; billboard(cam, t * 4); o.position.set(e.x + Math.sin(a) * 0.6, hy + 0.1, e.z + Math.cos(a) * 0.6); o.scale.setScalar(0.5); put(star, ICEB, k); }
        }
        if ((e.defDownT ?? 0) > 0) {
          const k = clamp01((e.defDownT ?? 0) / 0.5);
          o.position.set(e.x, gy + 0.08, e.z); o.rotation.set(0, -t * 0.7, 0); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar((e.r + 1.4) * 2.2); put(floorSigil, STAR, 1.1 * k);
        }
      }
      // ===== Grimoire Bintang Biru
      if (st.grim) {
        const u = clamp01(st.grim.t / st.grim.dur), f = 1 - sstep(0.7, 1, u), bx = p.x + Math.sin(p.yaw) * 0.3, bz = p.z + Math.cos(p.yaw) * 0.3, by = p.y + 2.2;
        o.position.set(p.x, gy + 0.08, p.z); o.rotation.set(0, t, 0); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(6 + u * 10); put(floorSigil, STAR, 1.2 * f);
        o.rotation.set(0, -t * 1.4, 0); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(4 + u * 14); put(ripple, AQUA, 0.9 * f);
        for (let i = 0; i < 150; i++) {
          const s0 = hash(i * 1.7), a = hash(i * 2.3) * TAU, el = (hash(i * 3.1) - 0.3) * 1.4, r = (u * 1.4 + s0 * 0.25) % 1 * (6 + s0 * 14);
          billboard(cam, t * (1 + s0) + i); o.position.set(bx + Math.cos(el) * Math.sin(a) * r, by + Math.sin(el) * r * 0.6, bz + Math.cos(el) * Math.cos(a) * r);
          o.scale.setScalar(0.25 + s0 * 0.6); put(star, i % 4 ? STAR : FOAM, f * (0.6 + 0.6 * Math.sin(t * 9 + i)));
        }
        billboard(cam); o.position.set(bx, by, bz); o.scale.setScalar(3 * f); put(glow, STAR, 1.2 * f);
      }
      // ===== AURA AIR mode Pedang Hitam: arus air mengorbit tubuh + tetesan naik + riak di kaki
      const swordOn = st.swordT > 0 && g.active === FIRMAN_HERO;
      const jetOn = !!st.jet && g.active === FIRMAN_HERO;
      auraMeshes.forEach((m, i) => {
        m.visible = swordOn || jetOn;
        if (!m.visible) return;
        const k = jetOn ? 1 : clamp01(st.swordT / 0.5) * clamp01((FIRMAN.sword.dur - st.swordT) / 0.3 + 0.2);
        m.position.set(p.x, p.y + 0.45 + i * (jetOn ? 0.9 : 0.55) + Math.sin(t * 2 + i) * 0.08, p.z);
        m.rotation.set(0.25 * Math.sin(t + i * 2), t * (2.6 + i * 0.5) * (i % 2 ? -1 : 1), 0.3 * Math.cos(t * 1.3 + i), "YXZ");
        m.scale.setScalar((0.85 + i * 0.12) * (jetOn ? 1.9 : 1));
        setU(m, 1.1 * k, 1, 0.55, t);
      });
      // ===== REVISI PENCABUTAN PEDANG MEGAH (0–1.6 dtk pertama mode Pedang Hitam):
      // pusaran air naik ke langit dari ujung pedang, sigil air di lantai, gelombang kejut berlapis, rantai hitam PECAH beterbangan
      const drawU = swordOn ? FIRMAN.sword.dur - st.swordT : 9;
      if (drawU < 1.6) {
        const rise = sstep(0, 0.35, drawU), fade = 1 - sstep(0.9, 1.6, drawU), burst = sstep(0.3, 1.1, drawU);
        o.quaternion.identity();
        for (let c2 = 0; c2 < 3; c2++) {
          const hh = (4 + c2 * 3.5) * rise;
          o.position.set(p.x, gy + 0, p.z); o.rotation.set(0, t * (4 + c2) * (c2 % 2 ? -1 : 1), 0); o.quaternion.setFromEuler(o.rotation);
          o.scale.set(1.5 - c2 * 0.35 + burst * 0.6, hh + 0.01, 1.5 - c2 * 0.35 + burst * 0.6); put(column, c2 === 0 ? DEEP : c2 === 1 ? AQUA : FOAM, 1.1 * fade);
        }
        o.position.set(p.x, gy + 0.08, p.z); o.rotation.set(0, t * 1.2, 0); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(4 + burst * 6); put(floorSigil, AQUA, 1.4 * fade);
        o.rotation.set(0, -t * 2, 0); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(2 + burst * 9); put(floorSigil, STAR, 0.9 * fade);
        for (let w2 = 0; w2 < 3; w2++) {
          const u2 = clamp01((drawU - 0.3 - w2 * 0.15) / 0.8); if (u2 <= 0) continue;
          o.rotation.set(0, w2 + t, 0); o.quaternion.setFromEuler(o.rotation); o.position.set(p.x, gy + 0.07 + w2 * 0.01, p.z); o.scale.setScalar(2 + u2 * 16); put(ripple, w2 % 2 ? CYAN : FOAM, 1.3 * (1 - u2));
        }
        // rantai hitam pecah terlempar keluar
        for (let c3 = 0; c3 < 8; c3++) {
          const a3 = (c3 / 8) * TAU + 0.3, r0 = 0.6 + burst * 5.5, r1 = r0 + 1.4, y0 = 1.2 + Math.sin(c3 * 2.1) * 0.5 + burst * 1.2 - burst * burst * 1.8;
          chainLine(p.x + Math.sin(a3) * r0, gy + Math.max(0.2, y0), p.z + Math.cos(a3) * r0, p.x + Math.sin(a3 + 0.15) * r1, gy + Math.max(0.2, y0 + 0.4), p.z + Math.cos(a3 + 0.15) * r1, fade * (1 - burst * 0.5), false, c3, t);
        }
        // semburan tetes & kilau di ujung pedang (di atas kepala)
        spray(cam, p.x, gy + 2.6, p.z, 30, clamp01(drawU / 1.3), 6, 5, 7.7, FOAM, 0.5);
        billboard(cam); o.position.set(p.x, p.y + 3.2 * rise, p.z); o.scale.setScalar(4.5 * fade * (0.6 + rise * 0.6)); put(glow, FOAM, 1.2 * fade);
        o.scale.setScalar(8 * fade * burst); put(glow, AQUA, 0.7 * fade);
        for (let k4 = 0; k4 < 24; k4++) { billboard(cam, t * 3 + k4); const a4 = hash(k4) * TAU, rr = burst * (3 + hash(k4 + 4) * 6); o.position.set(p.x + Math.sin(a4) * rr, gy + 0.6 + hash(k4 * 2) * 4 * rise, p.z + Math.cos(a4) * rr); o.scale.setScalar(0.35 + hash(k4 * 5) * 0.4); put(star, k4 % 3 ? CYAN : FOAM, fade); }
      }
      // REVISI ulti MEGAH: pusaran air menjulang (tornado berlapis) + bintang air mengorbit di sekitar Firman
      if (jetOn) {
        const J0 = st.jet!, Q0 = FIRMAN.q, tE = Q0.aim + Q0.thrust + Q0.sweep + 0.35;
        const kk = sstep(0, 0.35, J0.t) * (1 - sstep(tE - 0.35, tE, J0.t));
        for (let i = 0; i < 3; i++) {
          o.quaternion.identity(); o.position.set(p.x, gy + 0, p.z); o.rotation.set(0, t * (3 + i) * (i % 2 ? -1 : 1), 0); o.quaternion.setFromEuler(o.rotation);
          o.scale.set(1.1 + i * 0.55, (5.5 - i * 1.2) * kk + 0.01, 1.1 + i * 0.55); put(column, i === 0 ? FOAM : i === 1 ? AQUA : DEEP, (i === 2 ? 0.7 : 0.9) * kk);
        }
        for (let i = 0; i < 40; i++) {
          const a = t * (1.6 + hash(i) * 1.2) + i * 0.9, rr = 1.4 + hash(i * 3.1) * 2.4, yy = 0.3 + ((t * 0.6 + hash(i * 1.7)) % 1) * 5;
          billboard(cam, t * 4 + i); o.position.set(p.x + Math.sin(a) * rr, yy, p.z + Math.cos(a) * rr); o.scale.setScalar(0.28 + hash(i) * 0.3); put(i % 3 ? drop : star, i % 2 ? FOAM : CYAN, kk);
        }
        billboard(cam); o.position.set(p.x, gy + 1.4, p.z); o.scale.setScalar(5.5); put(glow, AQUA, 0.45 * kk);
        o.scale.setScalar(3); put(glow, DEEP, 0.5 * kk);
      }
      if (swordOn) {
        const k = clamp01(st.swordT / 0.5);
        o.position.set(p.x, gy + 0.07, p.z); o.rotation.set(0, t * 1.5, 0); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(3.2 + Math.sin(t * 3) * 0.2); put(ripple, AQUA, 0.8 * k);
        for (let i = 0; i < 14; i++) { const a = t * 2.5 + (i / 14) * TAU; billboard(cam); o.position.set(p.x + Math.sin(a) * 0.9, gy + 0.2 + ((t * 0.8 + i * 0.37) % 1) * 2, p.z + Math.cos(a) * 0.9); o.scale.setScalar(0.22); put(drop, i % 2 ? FOAM : ICEB, k); }
        billboard(cam); o.position.set(p.x, gy + 1.1, p.z); o.scale.setScalar(2.6); put(glow, DEEP, 0.35 * k);
      }
      // ===== Tebasan Water Jet (MEGAH)
      const J = st.jet, Q = FIRMAN.q;
      if (J) {
        const fx = Math.sin(J.yaw), fz = Math.cos(J.yaw), rx = Math.cos(J.yaw), rz = -Math.sin(J.yaw);
        const ox = p.x + fx * 0.85 - rx * 0.22, oz = p.z + fz * 0.85 - rz * 0.22, oy = p.y + 1.5;
        const tEnd = Q.aim + Q.thrust + Q.sweep + 0.35;
        const aimK = sstep(0, Q.aim, J.t), shoot = J.t >= Q.aim, ext = sstep(Q.aim, Q.aim + Q.thrust * 0.5, J.t), end = 1 - sstep(tEnd - 0.35, tEnd, J.t);
        // sigil air raksasa di lantai & di punggung Firman
        bigSigil.visible = backSigil.visible = true;
        bigSigil.position.set(p.x, gy + 0.09, p.z); bigSigil.rotation.set(0, t * 0.6, 0); bigSigil.scale.setScalar(4 + aimK * 7 + (shoot ? Math.sin(t * 8) * 0.2 : 0));
        (bigSigil.material as THREE.MeshBasicMaterial).color.set(AQUA); (bigSigil.material as THREE.MeshBasicMaterial).opacity = 1.1 * end * aimK;
        backSigil.position.set(p.x - Math.sin(J.yaw0) * 0.9, p.y + 2.1, p.z - Math.cos(J.yaw0) * 0.9); backSigil.rotation.set(0, J.yaw0, t * 0.8); backSigil.scale.setScalar(1.5 + aimK * 2.3);
        (backSigil.material as THREE.MeshBasicMaterial).color.set(CYAN); (backSigil.material as THREE.MeshBasicMaterial).opacity = 0.9 * end * aimK;
        // pengisian: arus air spiral dari sekeliling terhisap ke ujung jari
        billboard(cam); o.position.set(ox, oy, oz); o.scale.setScalar(0.6 + aimK * 1.1 + (shoot ? Math.sin(t * 40) * 0.18 : 0)); put(glow, 0xffffff, 1.5 * end);
        o.scale.setScalar(1.8 + aimK * 1.4); put(glow, AQUA, 1.0 * end);
        if (!shoot) for (let i = 0; i < 60; i++) {
          const s0 = hash(i * 2.1), uu = (s0 + J.t * 1.8) % 1, a = i * 0.7 + uu * 6 + t * 2, rr = 5 * (1 - uu) + 0.1;
          billboard(cam); o.position.set(ox + Math.sin(a) * rr, oy + Math.cos(a * 0.7) * rr * 0.35 + (1 - uu) * 0.6, oz + Math.cos(a) * rr);
          o.scale.setScalar(0.18 + uu * 0.22); put(drop, i % 3 ? ICEB : FOAM, 1.2 * aimK);
        }
        const beamOn = shoot && end > 0.01;
        jetCore.visible = jetMid.visible = jetOuter.visible = beamOn;
        if (beamOn) {
          const L = J.len * ext;
          const pulse = 1 + Math.sin(t * 55) * 0.08;
          for (const m of [jetCore, jetMid, jetOuter]) { m.position.set(ox, oy, oz); m.rotation.set(0, J.yaw, 0); }
          jetCore.scale.set(0.022 * pulse, 0.022 * pulse, L); (jetCore.material as THREE.MeshBasicMaterial).opacity = end;
          jetMid.scale.set(0.06 * pulse, 0.06 * pulse, L); jetOuter.scale.set(0.13 + Math.sin(t * 30) * 0.015, 0.13, L);
          for (const [m, a] of [[jetMid, 1.3], [jetOuter, 0.6]] as const) { const uu = (m.material as THREE.ShaderMaterial).uniforms; uu["uA"]!.value = a * end; uu["uT"]!.value = t; uu["uL"]!.value = L; }
          // spiral air ganda mengelilingi laser
          for (let i = 0; i < 70; i++) {
            const uu = i / 70, d = uu * L, a = d * 2.2 - t * 18 + (i % 2) * PI, rr = 0.17 + Math.sin(uu * 20 + t * 6) * 0.03;
            billboard(cam); o.position.set(ox + fx * d + rx * Math.cos(a) * rr, oy + Math.sin(a) * rr, oz + fz * d + rz * Math.cos(a) * rr);
            o.scale.setScalar(0.09 + (i % 3) * 0.03); put(drop, i % 2 ? FOAM : CYAN, end);
          }
          // kabut berkilau sepanjang laser
          for (let i = 0; i < 46; i++) {
            const uu = hash(i * 1.9 + Math.floor(t * 30)), d = uu * L;
            billboard(cam); o.position.set(ox + fx * d, oy + (hash(i * 3.3) - 0.5) * 0.3, oz + fz * d); o.scale.setScalar(0.22 + hash(i) * 0.25); put(glow, i % 3 ? AQUA : FOAM, 0.5 * end);
          }
          // gelombang kejut cincin sepanjang tusukan
          if (J.t < Q.aim + Q.thrust + 0.2) {
            const k2 = sstep(Q.aim, Q.aim + Q.thrust + 0.2, J.t);
            for (let i = 0; i < 6; i++) {
              const d = (i + 1) / 7 * L;
              o.position.set(ox + fx * d, oy, oz + fz * d); o.quaternion.setFromUnitVectors(Zv, v.set(fx, 0, fz)); o.scale.setScalar(0.8 + k2 * 2.2 + i * 0.1); put(ripple, FOAM, 1.1 * (1 - k2));
            }
          }
          // semburan di ujung laser (menghantam dinding/tanah)
          const tx = ox + fx * L, tz = oz + fz * L;
          for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU + t * 9; billboard(cam); o.position.set(tx + Math.sin(a) * 0.9, gy + 0.3 + Math.abs(Math.cos(a * 2 + t * 10)) * 2, tz + Math.cos(a) * 0.9); o.scale.setScalar(0.45); put(drop, FOAM, end); }
          billboard(cam); o.position.set(tx, gy + 0.8, tz); o.scale.setScalar(3.2); put(glow, AQUA, end);
          o.quaternion.identity(); o.position.set(tx, gy + 0.06, tz); o.rotation.set(0, t * 3, 0); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(3.4); put(ripple, CYAN, end);
          // SAYATAN AIR di lantai sepanjang sapuan tebasan (bertahan sampai akhir ulti)
          const swept = Math.abs(J.yaw - J.yaw0), steps = Math.min(64, Math.ceil(swept / 0.1));
          for (let i = 0; i <= steps; i++) {
            const aa = J.yaw0 + J.dir * (steps ? (i / steps) * swept : 0), age = steps ? 1 - i / steps : 0;
            for (let k = 0; k < 3; k++) {
              const d = 3 + hash(i * 7.1 + k) * (L - 3);
              o.quaternion.identity(); o.position.set(p.x + Math.sin(aa) * d, gy + 0.05, p.z + Math.cos(aa) * d); o.rotation.set(0, aa, 0); o.quaternion.setFromEuler(o.rotation);
              o.scale.setScalar(0.9 + hash(i + k) * 0.8); put(ripple, k ? AQUA : FOAM, (0.9 - age * 0.5) * end);
            }
            if (i % 2 === 0) { const d = 2 + hash(i * 3.3) * (L - 2); billboard(cam); o.position.set(p.x + Math.sin(aa) * d, gy + 0.4 + hash(i) * 0.9 * (1 - age), p.z + Math.cos(aa) * d); o.scale.setScalar(0.35); put(drop, FOAM, (1 - age) * end); }
          }
          // badai tetes di sekitar Firman selama tebasan
          spray(cam, p.x, gy + 0.4, p.z, 24, (t * 1.3) % 1, 4, 2.5, 11);
        }
      } else { jetCore.visible = jetMid.visible = jetOuter.visible = bigSigil.visible = backSigil.visible = false; }
      for (const m of pools) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    },
  };
}