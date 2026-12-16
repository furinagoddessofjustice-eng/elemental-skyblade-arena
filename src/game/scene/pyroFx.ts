// FILE: src/game/scene/pyroFx.ts  (FILE BARU — salin SELURUH isi di bawah ini ke src/game/scene/pyroFx.ts)
// HERO BARU Xbalaque — Penguasa Api Purba (Pyro). Semua efek api dibuat khusus untuk Xbalaque:
//  · Tinju api: semburan lidah api + kilat panas di ujung kepalan, gelombang kejut api untuk pukulan besar.
//  · E Aura Api Purba: pilar api menyelimuti tubuh, bara naik, cincin api berputar di kaki.
//  · R Sinar Api Natlan: laser api raksasa berlapis (inti putih → jingga → merah) + lidah api di sepanjang sinar.
//  · T Tendangan Elang Api: ekor api saat menukik, ledakan api + tanah terbakar.
//  · Q Meteor Matahari Purba: retakan lava saat melompat, kubah LUAR ANGKASA berbintang di puncak, aura api raksasa,
//    METEOR raksasa menukik dengan ekor api panjang, penanda target, ledakan nuke berlapis + jamur api + retakan lava.
//  · Musuh BURNING: api menempel di tubuh musuh.
// Semua pool instanced & dibatasi, dibaca murni dari g.xbal (tidak mengubah state game).
import * as THREE from "three";
import type { Game } from "../engine";
import { XBAL, XBAL_HERO } from "../rules";
import { createFlamePool, tickFlames } from "./fireFx";

const PI = Math.PI, TAU = PI * 2;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sstep = (a: number, b: number, v: number) => { const u = clamp01((v - a) / (b - a)); return u * u * (3 - 2 * u); };
const hash = (i: number) => { const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); };
const WHITE = 0xfff4d8, YEL = 0xffd25a, ORA = 0xff7a1f, RED = 0xe0300a, DEEP = 0x8a1404, LAVA = 0xff5a10;

function canvas(S: number) { const c = document.createElement("canvas"); c.width = c.height = S; return { c, x: c.getContext("2d")! }; }
function glowTexture() {
  const { c, x } = canvas(64), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,0.55)"); g.addColorStop(0.6, "rgba(255,255,255,0.12)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
/** Cincin api bergerigi (gelombang kejut). */
function ringTexture() {
  const S = 256, { c, x } = canvas(S), C = S / 2;
  for (let i = 0; i < 3; i++) {
    x.globalAlpha = 1 - i * 0.3; x.strokeStyle = "#fff"; x.lineWidth = 14 - i * 4; x.beginPath();
    for (let k = 0; k <= 160; k++) { const a = (k / 160) * TAU, r = C - 14 - i * 12 + Math.sin(a * 23 + i) * 4 + Math.sin(a * 7) * 3; k ? x.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r) : x.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r); }
    x.stroke();
  }
  x.globalAlpha = 1; return new THREE.CanvasTexture(c);
}
/** Retakan tanah bercahaya lava. */
function crackTexture() {
  const S = 512, { c, x } = canvas(S), C = S / 2;
  x.lineCap = "round"; x.strokeStyle = "#fff";
  const branch = (px: number, py: number, a: number, len: number, w: number, depth: number, seed: number) => {
    let cx = px, cy = py;
    x.lineWidth = w; x.beginPath(); x.moveTo(cx, cy);
    const n = 8;
    for (let i = 0; i < n; i++) { a += (hash(seed + i) - 0.5) * 0.8; cx += Math.cos(a) * len / n; cy += Math.sin(a) * len / n; x.lineTo(cx, cy); if (depth > 0 && hash(seed + i * 7) > 0.72) { x.stroke(); branch(cx, cy, a + (hash(seed + i * 3) - 0.5) * 2, len * 0.45, w * 0.55, depth - 1, seed + i * 31); x.lineWidth = w; x.beginPath(); x.moveTo(cx, cy); } }
    x.stroke();
  };
  for (let i = 0; i < 11; i++) branch(C, C, (i / 11) * TAU + hash(i) * 0.4, C * (0.7 + hash(i + 3) * 0.28), 7, 2, i * 13);
  const g = x.createRadialGradient(C, C, 0, C, C, 60); g.addColorStop(0, "rgba(255,255,255,0.9)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  return new THREE.CanvasTexture(c);
}
/** Langit luar angkasa: gelap pekat + bintang + nebula merah samar. */
function spaceTexture() {
  const W = 1024, H = 512, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#02020a"); g.addColorStop(0.55, "#050414"); g.addColorStop(1, "#140612");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) { const nx = hash(i * 5) * W, ny = hash(i * 9) * H * 0.8, r = 80 + hash(i * 3) * 160, ng = x.createRadialGradient(nx, ny, 0, nx, ny, r); ng.addColorStop(0, i % 2 ? "rgba(140,30,60,0.35)" : "rgba(60,40,140,0.3)"); ng.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = ng; x.fillRect(0, 0, W, H); }
  for (let i = 0; i < 1400; i++) { const sx = hash(i * 1.37) * W, sy = hash(i * 2.71) * H, b = hash(i * 3.3); x.fillStyle = `rgba(255,${230 + Math.floor(b * 25)},${200 + Math.floor(b * 55)},${0.35 + b * 0.65})`; x.fillRect(sx, sy, b > 0.93 ? 2.2 : 1.1, b > 0.93 ? 2.2 : 1.1); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Bola api: noise prosedural bergulung (inti putih → kuning → jingga → tepi merah). */
function fireballMat() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uT: { value: 0 }, uA: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix * normal); vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vN; varying vec3 vP; uniform float uT, uA;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main(){
        float fr = 1.0 - abs(vN.z);
        float n = n3(vP * 2.2 + vec3(0.0, -uT * 3.0, uT)) * 0.6 + n3(vP * 5.0 - vec3(uT * 2.0, uT * 4.0, 0.0)) * 0.4;
        float heat = clamp((1.0 - fr * 0.9) * (0.55 + n * 0.8), 0.0, 1.0);
        vec3 col = mix(vec3(0.55, 0.05, 0.0), vec3(1.0, 0.35, 0.03), smoothstep(0.15, 0.5, heat));
        col = mix(col, vec3(1.0, 0.78, 0.25), smoothstep(0.5, 0.8, heat));
        col = mix(col, vec3(1.0, 0.97, 0.85), smoothstep(0.82, 1.0, heat));
        gl_FragColor = vec4(col * uA * (0.6 + heat), 1.0);
      }`,
  });
}
/** Sinar api: v sepanjang sinar, u melingkar; arus api mengalir maju. */
function beamMat(c1: number, c2: number, speed: number) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uT: { value: 0 }, uA: { value: 0 }, uL: { value: 10 }, uC1: { value: new THREE.Color(c1) }, uC2: { value: new THREE.Color(c2) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 vUv; uniform float uT, uA, uL; uniform vec3 uC1, uC2;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main(){
        float along = vUv.y * uL;
        float s = vn(vec2(vUv.x * 9.0, along * 0.8 - uT * ${speed.toFixed(1)})) * 0.6 + vn(vec2(vUv.x * 19.0, along * 1.7 - uT * ${(speed * 1.7).toFixed(1)})) * 0.4;
        vec3 col = mix(uC2, uC1, clamp(s * 1.2, 0.0, 1.0));
        float tip = 1.0 - smoothstep(0.95, 1.0, vUv.y);
        gl_FragColor = vec4(col * (0.4 + s * 0.9) * tip * uA, 1.0);
      }`,
  });
}

type Inst = THREE.InstancedMesh;
export function createPyroFx() {
  const root = new THREE.Group(); root.name = "pyro-fx";
  const o = new THREE.Object3D(), col = new THREE.Color(), Zv = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion();
  const pools: Inst[] = [];
  const additive = (map: THREE.Texture | null, opacity = 1) => new THREE.MeshBasicMaterial({ color: 0xffffff, map, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, order = 5) => {
    const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; m.renderOrder = order;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, col.set(0xffffff)); root.add(m); pools.push(m); return m;
  };
  const put = (m: Inst, c: number, k = 1) => {
    if (m.count >= m.instanceMatrix.count || k <= 0.002) return;
    o.updateMatrix(); const i = m.count++; m.setMatrixAt(i, o.matrix); col.set(c); if (k !== 1) col.multiplyScalar(k); m.setColorAt(i, col);
  };
  const glowTex = glowTexture(), ringTex = ringTexture(), crackTex = crackTexture();
  const glow = inst(new THREE.PlaneGeometry(1, 1), additive(glowTex), 1300, 6);
  const ring = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), additive(ringTex), 120, 5);
  const crack = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), additive(crackTex), 32, 4);
  const ember = inst(new THREE.PlaneGeometry(1, 1), additive(glowTex), 1100, 6);
  const flames = createFlamePool(1600); flames.mesh.renderOrder = 6; root.add(flames.mesh);
  // laser api: inti putih + 2 lapisan arus api
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).rotateX(PI / 2).translate(0, 0, 0.5);
  const beamCore = new THREE.Mesh(beamGeo, additive(glowTex, 1));
  const beamMid = new THREE.Mesh(beamGeo, beamMat(0xffe08a, 0xff6a10, 26));
  const beamOut = new THREE.Mesh(beamGeo, beamMat(0xff8a2a, 0x9a1804, 14));
  for (const m of [beamCore, beamMid, beamOut]) { m.frustumCulled = false; m.visible = false; root.add(m); }
  beamCore.renderOrder = 8; beamMid.renderOrder = 7; beamOut.renderOrder = 6;
  // meteor: bola api + selubung
  const ballGeo = new THREE.SphereGeometry(1, 32, 24);
  const ball = new THREE.Mesh(ballGeo, fireballMat()), shell = new THREE.Mesh(ballGeo, fireballMat());
  for (const m of [ball, shell]) { m.frustumCulled = false; m.visible = false; m.renderOrder = 7; root.add(m); }
  // ledakan nuke: kubah api
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, TAU, 0, PI / 2), fireballMat()); dome.frustumCulled = false; dome.visible = false; dome.renderOrder = 6; root.add(dome);
  // kubah LUAR ANGKASA (di puncak lompatan ulti)
  const space = new THREE.Mesh(new THREE.SphereGeometry(240, 32, 16), new THREE.MeshBasicMaterial({ map: spaceTexture(), side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  space.frustumCulled = false; space.visible = false; space.renderOrder = -1; root.add(space);
  const setU = (m: THREE.Mesh, a: number, t: number, L?: number) => { const u = (m.material as THREE.ShaderMaterial).uniforms; u["uA"]!.value = a; u["uT"]!.value = t; if (L !== undefined && u["uL"]) u["uL"]!.value = L; };
  const bill = (cam: THREE.Camera, roll = 0) => { o.quaternion.copy(cam.quaternion); if (roll) o.quaternion.multiply(q.setFromAxisAngle(Zv, roll)); };
  const flat = (x: number, y: number, z: number, s: number, rot = 0) => { o.position.set(x, y, z); o.rotation.set(0, rot, 0); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(s); };
  /** api menyala di lingkaran (tanah / tubuh) */
  const fireRing = (x: number, y: number, z: number, r: number, n: number, h: number, k: number, t: number, seed: number) => {
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + seed + t * 0.3, rr = r * (0.75 + hash(i + seed) * 0.35); flames.put(x + Math.sin(a) * rr, y, z + Math.cos(a) * rr, h * (0.5 + hash(i * 3 + seed) * 0.4), h * (0.7 + hash(i * 7 + seed) * 0.6), k); }
  };
  let lastT = 0;
  return {
    root,
    update(g: Game, t: number, cam: THREE.Camera) {
      const dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t; void dt;
      for (const m of pools) m.count = 0;
      flames.begin(); tickFlames(t);
      const X = g.xbal, p = g.p, me = g.active === XBAL_HERO;
      o.rotation.set(0, 0, 0); o.scale.setScalar(1);
      // ===== AURA API PURBA: api menyelimuti seluruh tubuh, bara naik, cincin api di kaki
      if (me && X.auraT > 0) {
        const k = clamp01(X.auraT / 0.6) * clamp01((XBAL.aura.dur - X.auraT) / 0.3 + 0.3);
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU + t * 1.6, rr = 0.42 + Math.sin(t * 5 + i) * 0.06, hy = p.y + 0.1 + (i % 4) * 0.45;
          flames.put(p.x + Math.sin(a) * rr, hy, p.z + Math.cos(a) * rr, 0.55, 0.9 + hash(i) * 0.6, 0.9 * k);
        }
        flames.put(p.x, p.y + 1.7, p.z, 0.9, 1.3, 0.8 * k);   // rambut api di atas kepala
        fireRing(p.x, 0.05, p.z, 1.1, 12, 0.7, 0.7 * k, t * 2, 1);
        flat(p.x, 0.06, p.z, 3.4 + Math.sin(t * 6) * 0.2, t * 2); put(ring, ORA, 1.1 * k);
        bill(cam); o.position.set(p.x, p.y + 1.1, p.z); o.scale.setScalar(3.2); put(glow, ORA, 0.55 * k);
        for (let i = 0; i < 26; i++) {
          const u = (t * 0.7 + hash(i)) % 1, a = hash(i * 3) * TAU + t;
          bill(cam); o.position.set(p.x + Math.sin(a) * (0.3 + u * 0.6), p.y + 0.2 + u * 2.8, p.z + Math.cos(a) * (0.3 + u * 0.6)); o.scale.setScalar(0.12 + (1 - u) * 0.12); put(ember, u < 0.5 ? YEL : ORA, (1 - u) * 1.4 * k);
        }
      }
      // ===== REVISI: kejaran kilat api (serangan biasa mengejar musuh) — jejak lidah api di sepanjang lintasan
      const C = X.chase;
      if (me && C) {
        const dx = p.x - C.sx, dz = p.z - C.sz;
        for (let i = 0; i < 12; i++) { const u = i / 12; flames.put(C.sx + dx * u, 0.05, C.sz + dz * u, 0.7 + u * 0.5, 0.9 + u * 0.9, 0.5 + u * 0.7); }
        bill(cam); o.position.set(p.x, p.y + 1, p.z); o.scale.setScalar(2.6); put(glow, ORA, 0.9);
      }
      // ===== REVISI: AUTO KRITIKAL pasca-meteor — mahkota api putih-emas berputar di tubuh
      if (me && (X.critT ?? 0) > 0) {
        const k = clamp01((X.critT ?? 0) / 0.6);
        for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - t * 3; flames.put(p.x + Math.sin(a) * 0.75, p.y + 0.2 + Math.sin(t * 4 + i) * 0.2, p.z + Math.cos(a) * 0.75, 0.45, 1.1, 0.9 * k); }
        flat(p.x, 0.07, p.z, 2.6 + Math.sin(t * 8) * 0.15, -t * 4); put(ring, YEL, 1.2 * k);
        for (let i = 0; i < 14; i++) { const u = (t * 1.1 + hash(i * 7)) % 1, a = hash(i) * TAU + t * 2; bill(cam); o.position.set(p.x + Math.sin(a) * 0.6, p.y + 0.4 + u * 2.6, p.z + Math.cos(a) * 0.6); o.scale.setScalar(0.16); put(ember, WHITE, (1 - u) * 1.6 * k); }
      }
      // ===== TINJU / TENDANGAN API
      for (const h of X.hits) {
        const u = clamp01(h.t / (h.k === 4 ? 0.6 : 0.35)), f = 1 - u, big = h.k === 1 || h.k === 4;
        const fx = Math.sin(h.yaw), fz = Math.cos(h.yaw);
        if (h.k === 2) {
          // sapuan memutar: cincin api horizontal
          flat(g.p.x, h.y, g.p.z, h.r * 2 * (0.6 + u * 0.5), h.yaw + u * 3); put(ring, ORA, 1.4 * f);
          for (let i = 0; i < 14; i++) { const a = h.yaw + (i / 14) * TAU + u * 4; flames.put(g.p.x + Math.sin(a) * h.r * 0.8, h.y - 0.4, g.p.z + Math.cos(a) * h.r * 0.8, 0.7, 1.2 * f, f); }
          continue;
        }
        if (h.k === 4) {
          // hantaman tanah: tiang api + cincin
          fireRing(h.x, 0.05, h.z, h.r * (0.3 + u * 0.7), 18, 2.4 * f + 0.3, f * 1.2, t, h.x);
          flat(h.x, 0.07, h.z, h.r * 2 * (0.4 + u * 0.8)); put(ring, YEL, 1.3 * f);
        }
        // semburan api memanjang searah pukulan
        const n = big ? 9 : 5;
        for (let i = 0; i < n; i++) {
          const d = (i / n) * (big ? 2.4 : 1.2) * (0.4 + u);
          flames.put(h.x + fx * d, h.y - 0.35 + (hash(i + h.x) - 0.5) * 0.3, h.z + fz * d, (big ? 1.1 : 0.6) * (1 - i / n * 0.5), (big ? 1.4 : 0.8) * f, 1.2 * f);
        }
        bill(cam); o.position.set(h.x, h.y, h.z); o.scale.setScalar(h.r * (0.8 + u * 0.8)); put(glow, YEL, 1.3 * f);
        o.scale.setScalar(h.r * 1.8 * (0.6 + u)); put(glow, RED, 0.7 * f);
        if (big) { bill(cam, h.yaw); o.position.set(h.x + fx * 0.6, h.y, h.z + fz * 0.6); o.scale.setScalar(h.r * 1.4 * (0.4 + u)); put(glow, WHITE, f); }
        for (let i = 0; i < (big ? 10 : 5); i++) { const a = h.yaw + (hash(i * 2 + h.z) - 0.5) * 1.8, rr = u * (1.5 + hash(i) * 2); bill(cam); o.position.set(h.x + Math.sin(a) * rr, h.y + (hash(i * 5) - 0.3) * u * 1.5, h.z + Math.cos(a) * rr); o.scale.setScalar(0.14); put(ember, YEL, 1.5 * f); }
      }
      // ===== R: LASER API RAKSASA
      const B = X.beam;
      if (me && B) {
        const R = XBAL.r, charge = sstep(0, R.charge, B.t), on = B.t >= R.charge ? sstep(R.charge, R.charge + 0.1, B.t) * (1 - sstep(R.charge + R.dur - 0.25, R.charge + R.dur, B.t)) : 0;
        const fx = Math.sin(B.yaw), fz = Math.cos(B.yaw), sx = p.x + fx * 0.9, sy = p.y + 1.25, sz = p.z + fz * 0.9;
        // pengisian: bola api di kedua telapak
        bill(cam); o.position.set(sx, sy, sz); o.scale.setScalar(0.8 + charge * 1.8 + on * 0.6 + Math.sin(t * 30) * 0.1); put(glow, YEL, 1.4 * (charge + on));
        o.scale.setScalar(2.5 + charge * 2 + on * 1.2); put(glow, RED, 0.8 * (charge + on));
        if (B.t < R.charge) for (let i = 0; i < 18; i++) { const a = hash(i) * TAU + t * 3, rr = (1 - ((t * 2 + hash(i * 3)) % 1)) * 2.5; bill(cam); o.position.set(sx + Math.sin(a) * rr, sy + Math.cos(a * 1.7) * rr * 0.6, sz + Math.cos(a) * rr); o.scale.setScalar(0.18); put(ember, YEL, 1.4); }
        const L = R.len, W = R.w;
        for (const [m, w, a] of [[beamCore, W * 0.32, 1.1], [beamMid, W * 0.75, 1.3], [beamOut, W * 1.15, 1.0]] as const) {
          m.visible = on > 0.01; if (!m.visible) continue;
          m.position.set(sx, sy, sz); m.rotation.set(0, B.yaw, 0); m.scale.set(w * (1 + Math.sin(t * 40) * 0.05), w * (1 + Math.cos(t * 37) * 0.05), L);
          if (m === beamCore) (m.material as THREE.MeshBasicMaterial).opacity = on; else setU(m, a * on, t, L);
        }
        if (on > 0.01) {
          for (let i = 0; i < 26; i++) { const d = ((i / 26) * L + t * 30) % L, wob = Math.sin(t * 9 + i) * W * 0.5; flames.put(sx + fx * d + fz * wob * 0.3, Math.max(0, sy - W * 0.9), sz + fz * d - fx * wob * 0.3, W * 1.3, W * 2.2, on * 0.9); }
          // tanah terbakar di bawah sinar + ujung ledakan
          for (let i = 0; i < 10; i++) { const d = (i + 0.5) / 10 * L; flames.put(sx + fx * d, 0.02, sz + fz * d, 0.9, 0.9 + Math.sin(t * 7 + i) * 0.3, 0.6 * on); }
          bill(cam); o.position.set(sx + fx * L, sy, sz + fz * L); o.scale.setScalar(4 * on); put(glow, ORA, on);
        }
      } else for (const m of [beamCore, beamMid, beamOut]) m.visible = false;
      // ===== T: ekor api saat menukik
      const K = X.kick;
      if (me && K) {
        const T = XBAL.t, k2 = sstep(T.rise * 0.3, T.rise, K.t) * (1 - sstep(T.rise + T.hang + T.dive, T.rise + T.hang + T.dive + 0.2, K.t));
        for (let i = 0; i < 8; i++) flames.put(p.x, p.y + 0.4 + i * 0.35, p.z, 1.0 - i * 0.08, 1.2, 1.1 * k2);
        bill(cam); o.position.set(p.x, p.y + 0.5, p.z); o.scale.setScalar(2.4); put(glow, YEL, k2);
        if (K.t > T.rise + T.hang * 0.5 && !K.done) { flat(K.tx, 0.07, K.tz, T.r * 2, t); put(ring, RED, 0.8); }
      }
      // ===== Q: METEOR MATAHARI PURBA
      const M = X.meteor;
      let spaceK = 0;
      ball.visible = shell.visible = false;
      if (me && M) {
        const Q = XBAL.q, t1 = Q.crouch, t2 = t1 + Q.rise, t3 = t2 + Q.apex, t4 = t3 + Q.dive;
        spaceK = sstep(t1 + Q.rise * 0.5, t2, M.t) * (1 - sstep(t3 + Q.dive * 0.15, t3 + Q.dive * 0.6, M.t));
        // pengisian di tanah: api berkumpul di kaki
        if (M.t < t1) { const u = M.t / t1; fireRing(p.x, 0.05, p.z, 2.2 * (1 - u) + 0.5, 16, 1.2 + u, 1, t, 3); bill(cam); o.position.set(p.x, 1, p.z); o.scale.setScalar(2 + u * 3); put(glow, ORA, u); }
        // naik: ekor api panjang ke bawah
        // REVISI naik: pilar api roket megah — ekor api tebal, pita api spiral melilit tubuh, cincin panas & semburan bara
        if (M.t >= t1 && M.t < t2) {
          const u = (M.t - t1) / Q.rise;
          for (let i = 0; i < 30; i++) { const v = i / 30, w = 1 + v * 2.2; flames.put(p.x + (hash(i) - 0.5) * w, p.y - v * Math.min(60, p.y + 2), p.z + (hash(i * 2) - 0.5) * w, (2.2 - v * 0.6) * (0.8 + hash(i * 5) * 0.4), 3.4, 1.3 * (1 - v * 0.8)); }
          for (let s2 = 0; s2 < 3; s2++) for (let i = 0; i < 12; i++) { const v = i / 12, a = s2 * (TAU / 3) + v * 7 + t * 9, rr = 0.9 + v * 0.8; flames.put(p.x + Math.sin(a) * rr, p.y + 1.4 - v * 5, p.z + Math.cos(a) * rr, 0.6, 1.1, 1.1 * (1 - v)); }
          for (let i = 0; i < 4; i++) { const v = ((t * 1.6 + i / 4) % 1); flat(p.x, p.y - v * 14, p.z, 3 + v * 12, t * 2 + i); put(ring, i % 2 ? ORA : YEL, 1.1 * (1 - v)); }
          bill(cam); o.position.set(p.x, p.y + 1, p.z); o.scale.setScalar(6 + u * 4); put(glow, YEL, 1.2); o.scale.setScalar(12 + u * 6); put(glow, RED, 0.6);
          // kolom api di tanah tempat lepas landas
          fireRing(M.sx, 0.05, M.sz, 3 + u * 2, 22, 3.5 * (1 - u) + 1, 1.1 * (1 - u * 0.6), t, 9);
          for (let i = 0; i < 34; i++) { const v = (t * 1.3 + hash(i * 3)) % 1, a = hash(i) * TAU; bill(cam); o.position.set(p.x + Math.sin(a) * (1 + v * 5), p.y - v * 18, p.z + Math.cos(a) * (1 + v * 5)); o.scale.setScalar(0.25 + hash(i) * 0.35); put(ember, v < 0.4 ? YEL : ORA, 1.5 * (1 - v)); }
        }
        // puncak & menukik: aura api RAKSASA lalu meteor
        const grow = sstep(t2, t2 + Q.apex * 0.7, M.t), diving = M.t >= t3 && M.t < t4;
        if (M.t >= t2 && M.t < t4) {
          const R0 = 1.5 + grow * 4.5;
          ball.visible = shell.visible = true;
          ball.position.set(p.x, p.y + 1, p.z); ball.scale.setScalar(R0 * 0.75); ball.rotation.set(t * 0.7, t * 1.3, 0); setU(ball, 1.3, t);
          shell.position.copy(ball.position); shell.scale.setScalar(R0 * (1.05 + Math.sin(t * 9) * 0.04)); shell.rotation.set(-t, t * 0.5, 0); setU(shell, 0.7, t * 1.4);
          bill(cam); o.position.set(p.x, p.y + 1, p.z); o.scale.setScalar(R0 * 3.2); put(glow, ORA, 1.1); o.scale.setScalar(R0 * 6); put(glow, RED, 0.6);
          // lidah api menjilat dari permukaan meteor
          for (let i = 0; i < 40; i++) {
            const a = hash(i) * TAU, el = (hash(i * 3) - 0.5) * PI;
            flames.put(p.x + Math.sin(a) * Math.cos(el) * R0 * 0.8, p.y + 1 + Math.sin(el) * R0 * 0.8, p.z + Math.cos(a) * Math.cos(el) * R0 * 0.8, R0 * 0.55, R0 * (0.7 + hash(i * 5) * 0.6), 1);
          }
          // ekor meteor (ke atas saat menukik)
          if (diving) {
            // REVISI: ekor meteor raksasa berlapis — inti putih panas, jubah api jingga melebar, asap-bara merah tua
            for (let i = 0; i < 50; i++) { const u = i / 50, wob = Math.sin(t * 14 + i * 0.8) * R0 * 0.25 * u; flames.put(p.x + (hash(i) - 0.5) * R0 * (1.2 - u * 0.4) + wob, p.y + 1 + u * 60, p.z + (hash(i * 2) - 0.5) * R0 * (1.2 - u * 0.4) - wob, R0 * (1.9 - u * 0.9), R0 * 3.2, 1.35 * (1 - u * 0.85)); }
            for (let i = 0; i < 16; i++) { const u = i / 16; bill(cam); o.position.set(p.x, p.y + 1 + u * 34, p.z); o.scale.setScalar(R0 * (1.6 - u * 0.8)); put(glow, u < 0.3 ? WHITE : ORA, 0.9 * (1 - u)); }
            for (let s2 = 0; s2 < 4; s2++) for (let i = 0; i < 10; i++) { const v = i / 10, a = s2 * (TAU / 4) + v * 5 - t * 12, rr = R0 * (1 + v * 0.9); flames.put(p.x + Math.sin(a) * rr, p.y + 1 + v * 22, p.z + Math.cos(a) * rr, R0 * 0.5, R0 * 0.9, 1.0 * (1 - v)); }
            for (let i = 0; i < 40; i++) { const u = (hash(i) + t * 2) % 1; bill(cam); o.position.set(p.x + (hash(i * 3) - 0.5) * R0 * 2, p.y + 1 + u * 30, p.z + (hash(i * 7) - 0.5) * R0 * 2); o.scale.setScalar(0.4 + hash(i) * 0.5); put(ember, YEL, 1.5 * (1 - u)); }
            // penanda target di tanah
            const dk = sstep(t3, t4, M.t);
            flat(M.tx, 0.08, M.tz, Q.r * 2 * (1.1 - dk * 0.1), -t * 2); put(ring, RED, 1.2);
            flat(M.tx, 0.09, M.tz, Q.r * 2 * dk, t * 3); put(ring, ORA, 0.9);
            bill(cam); o.position.set(M.tx, 0.5, M.tz); o.scale.setScalar(Q.r * dk); put(glow, RED, 0.5 * dk);
            // tanah memanas: retakan lava menyala & api kecil menyembur di tepi sasaran sebelum tumbukan
            flat(M.tx, 0.06, M.tz, Q.r * 1.6 * dk, t * 0.3); put(crack, LAVA, 1.2 * dk);
            fireRing(M.tx, 0.05, M.tz, Q.r * 0.95, 26, 1.2 + dk * 2.4, 0.9 * dk, t, 5);
          } else {
            // REVISI puncak: KORONA MATAHARI — lidah api surya menjulur & melengkung dari permukaan, cincin surya berputar
            for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + t * 0.6, ln = R0 * (1.2 + Math.sin(t * 3 + i * 1.7) * 0.35); for (let j = 0; j < 4; j++) { const v = j / 4, bend = a + v * 0.5; flames.put(p.x + Math.sin(bend) * (R0 * 0.9 + ln * v), p.y + 1 + Math.cos(bend) * (R0 * 0.9 + ln * v) * 0.9, p.z + Math.cos(i * 0.9) * R0 * 0.25, R0 * 0.45 * (1 - v * 0.5), R0 * 0.7, 1.1 * (1 - v * 0.6)); } }
            for (let i = 0; i < 3; i++) { bill(cam, t * (i % 2 ? 1.2 : -0.9)); o.position.set(p.x, p.y + 1, p.z); o.scale.setScalar(R0 * (3.6 + i * 1.4) * grow); put(ring, i === 0 ? YEL : i === 1 ? ORA : RED, 1.2 - i * 0.25); }
            // spiral api berkumpul di puncak (luar angkasa)
            for (let i = 0; i < 30; i++) { const u = ((t * 0.8 + hash(i)) % 1), a = i * 0.7 + t * 4, rr = (1 - u) * 14 + R0; bill(cam); o.position.set(p.x + Math.sin(a) * rr, p.y + 1 + (hash(i * 9) - 0.5) * 6 * (1 - u), p.z + Math.cos(a) * rr); o.scale.setScalar(0.6 + u * 0.6); put(ember, u > 0.6 ? YEL : ORA, 1.4 * u); }
          }
        }
      }
      // langit luar angkasa
      space.visible = spaceK > 0.01;
      if (space.visible) { space.position.set(p.x, p.y, p.z); (space.material as THREE.MeshBasicMaterial).opacity = spaceK; space.rotation.y = t * 0.01; }
      // ===== RETAKAN LAVA
      for (const c of X.cracks) {
        const k = sstep(0, 0.15, c.t) * (1 - sstep(3.5, 5, c.t)), pulse = 0.8 + Math.sin(t * 5 + c.x) * 0.2;
        flat(c.x, 0.04 + c.r * 0.0004, c.z, c.r * 2 * (0.6 + sstep(0, 0.25, c.t) * 0.4), c.yaw); put(crack, LAVA, 1.3 * k * pulse);
        if (c.t < 0.6) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + c.yaw, rr = c.r * 0.5 * hash(i + c.x); bill(cam); o.position.set(c.x + Math.sin(a) * rr, 0.3 + c.t * 3 * hash(i), c.z + Math.cos(a) * rr); o.scale.setScalar(0.3 + c.r * 0.05); put(glow, 0x6a4a3a, (1 - c.t / 0.6) * 0.8); }
      }
      // ===== LEDAKAN API (kecil / tendangan / NUKE meteor)
      dome.visible = false;
      for (const b of X.booms) {
        const life = b.k === 2 ? 3.2 : b.k === 1 ? 1.2 : 0.7, u = clamp01(b.t / life), f = 1 - u;
        const fast = sstep(0, b.k === 2 ? 0.25 : 0.15, b.t);
        flat(b.x, 0.08, b.z, b.r * 2 * (0.3 + fast * 0.9 + u * 0.3), b.x); put(ring, YEL, 1.5 * f);
        flat(b.x, 0.1, b.z, b.r * 2.6 * (0.2 + fast + u * 0.5), -b.z); put(ring, RED, 1.0 * f);
        bill(cam); o.position.set(b.x, b.r * 0.25, b.z); o.scale.setScalar(b.r * (1 + fast * 1.5) ); put(glow, WHITE, 1.5 * (1 - sstep(0, 0.4, b.t)));
        o.scale.setScalar(b.r * 3 * fast); put(glow, ORA, 0.9 * f);
        const n = b.k === 2 ? 70 : b.k === 1 ? 30 : 12;
        for (let i = 0; i < n; i++) {
          const a = hash(i * 1.3 + b.x) * TAU, rr = b.r * (0.15 + hash(i * 2.1) * 0.85) * (0.3 + fast * 0.7);
          flames.put(b.x + Math.sin(a) * rr, 0.02, b.z + Math.cos(a) * rr, (b.k === 2 ? 3 : 1.3) * (0.6 + hash(i) * 0.5), (b.k === 2 ? 5.5 : 2.2) * f * (0.6 + hash(i * 5) * 0.7) * (1.3 - fast * 0.3), 1.2 * f);
        }
        for (let i = 0; i < (b.k === 2 ? 60 : 16); i++) {
          const a = hash(i * 2.7 + b.z) * TAU, sp = 0.4 + hash(i * 1.9) * 0.8, rr = b.r * sp * u * 1.4, yy = b.r * 0.9 * sp * (u * 2 - u * u * 1.8);
          bill(cam); o.position.set(b.x + Math.sin(a) * rr, Math.max(0.1, yy), b.z + Math.cos(a) * rr); o.scale.setScalar(0.2 + hash(i) * 0.3); put(ember, i % 3 ? ORA : YEL, 1.6 * f);
        }
        if (b.k === 2) {
          // kubah api nuke + jamur api naik
          dome.visible = true; dome.position.set(b.x, 0, b.z); dome.scale.set(b.r * (0.3 + fast * 0.8), b.r * (0.25 + fast * 0.55) * (1 - u * 0.5), b.r * (0.3 + fast * 0.8)); dome.rotation.y = t * 0.5; setU(dome, 1.4 * (1 - sstep(0.4, 1, u)), t);
          const colH = 4 + u * 26;
          for (let i = 0; i < 16; i++) { const v = i / 16; flames.put(b.x + Math.sin(i * 2.3) * 1.5, v * colH, b.z + Math.cos(i * 2.3) * 1.5, 4 - v * 1.5, 5, f * 1.1); }
          for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + t * 0.4; flames.put(b.x + Math.sin(a) * (3 + u * 9), colH, b.z + Math.cos(a) * (3 + u * 9), 5, 4.5, f); }
          bill(cam); o.position.set(b.x, colH, b.z); o.scale.setScalar(14 * fast); put(glow, ORA, 0.8 * f);
          // REVISI: gelombang kejut api menyapu jauh + 10 pilar api menyembur di sekeliling kawah
          const sw = sstep(0, 0.9, b.t);
          flat(b.x, 0.12, b.z, b.r * 2 * (0.4 + sw * 2.4), t); put(ring, WHITE, 1.6 * (1 - sw));
          flat(b.x, 0.13, b.z, b.r * 2 * (0.3 + sw * 1.9), -t); put(ring, ORA, 1.4 * (1 - sw));
          for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, rr = b.r * (0.4 + sw * 2.2); flames.put(b.x + Math.sin(a) * rr, 0.03, b.z + Math.cos(a) * rr, 2.2, 3 * (1 - sw) + 0.2, 1.2 * (1 - sw)); }
          const pk = sstep(0.1, 0.4, b.t) * (1 - sstep(1.8, 3.1, b.t));
          for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.3, rr = b.r * 0.78; for (let j = 0; j < 7; j++) { const v = j / 7; flames.put(b.x + Math.sin(a) * rr, v * 16 * pk, b.z + Math.cos(a) * rr, 2.4 - v, 3.6, 1.2 * pk * (1 - v * 0.6)); } }
        }
      }
      // ===== REVISI: TANAH MEMBARA bekas Meteor / Tendangan (5 dtk) — hamparan api berkobar & lava berdenyut
      for (const z of g.zones) {
        if (z.source !== XBAL_HERO || z.t <= 0) continue;
        const k = clamp01(z.t / 0.8), big = z.r > 8, n = big ? 60 : 18;
        flat(z.x, 0.05, z.z, z.r * 2.1, z.x); put(crack, LAVA, (0.9 + Math.sin(t * 4) * 0.25) * k);
        for (let i = 0; i < n; i++) {
          const a = hash(i * 1.7 + z.x) * TAU, rr = z.r * Math.sqrt(hash(i * 3.1 + z.z)), fl = 0.7 + Math.sin(t * 7 + i * 2.3) * 0.3;
          flames.put(z.x + Math.sin(a) * rr, 0.03, z.z + Math.cos(a) * rr, (big ? 1.8 : 1.0) * (0.7 + hash(i) * 0.5), (big ? 2.8 : 1.5) * fl, 1.0 * k);
        }
        for (let i = 0; i < (big ? 30 : 10); i++) { const u = (t * 0.8 + hash(i * 5)) % 1, a = hash(i) * TAU, rr = z.r * hash(i * 9); bill(cam); o.position.set(z.x + Math.sin(a) * rr, 0.3 + u * (big ? 7 : 3), z.z + Math.cos(a) * rr); o.scale.setScalar(0.2 + hash(i) * 0.25); put(ember, u < 0.5 ? YEL : ORA, (1 - u) * 1.4 * k); }
        bill(cam); o.position.set(z.x, 1, z.z); o.scale.setScalar(z.r * 1.6); put(glow, RED, 0.35 * k);
      }
      // ===== musuh BURNING
      for (const e of g.enemies) {
        if (e.dead || !((e.burnT ?? 0) > 0)) continue;
        const k = clamp01((e.burnT ?? 0) / 0.5), r = e.r;
        for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + t * 1.2 + e.id; flames.put(e.x + Math.sin(a) * r * 0.55, e.y + 0.1 + (i % 2) * r * 0.6, e.z + Math.cos(a) * r * 0.55, 0.5 + r * 0.4, 0.8 + r * 0.7, 0.85 * k); }
        bill(cam); o.position.set(e.x, e.y + r, e.z); o.scale.setScalar(1.2 + r); put(glow, RED, 0.45 * k);
      }
      flames.end();
      for (const m of pools) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    },
  };
}