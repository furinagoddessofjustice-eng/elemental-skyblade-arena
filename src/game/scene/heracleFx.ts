// FILE: src/game/scene/heracleFx.ts  (hapus SEMUA isi file lama, lalu tempel seluruh isi ini)
// FILE: src/game/scene/heracleFx.ts  (FILE BARU — salin SELURUH isi di bawah ini ke src/game/scene/heracleFx.ts)
// HERO BARU Berserker Heracles — semua efek khusus Heracles (tidak meniru efek hero lain):
//  · Jejak tebasan MERAH berlapis (bayangan merah tua + nyala merah + inti terang) yang tersapu mengikuti arah ayunan.
//  · Darah stylized: semburan tetes berbobot (gravitasi) + kabut darah + NODA darah di tanah yang mengering perlahan.
//  · Hantaman tanah: retakan gelap ber-cahaya merah, gelombang kejut, debu tebal & PECAHAN BATU terlempar.
//  · Aura hitam-merah: lingkar rune merah di kaki saat Frenzied Rampage, kilatan merah tiap tebasan Nine Lives.
//  · Kebangkitan God Hand: pilar cahaya merah-emas + cincin & debu.
// Semua pool instanced, jumlah dibatasi, dibaca murni dari g.herc (tidak mengubah state game).
import * as THREE from "three";
import type { Game } from "../engine";
import { HERC_HERO } from "../rules";

const PI = Math.PI, TAU = PI * 2;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (v: number) => 1 - (1 - clamp01(v)) ** 3;
const hash = (i: number) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };

/** REVISI v3: bekas tebasan memanjang di tanah — alur gelap dalam bertepi tanah terkoyak (alpha), dipakai juga untuk nyala merah */
function gashTexture() {
  const W = 64, H = 256, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d")!;
  x.clearRect(0, 0, W, H);
  // lebar alur: meruncing di kedua ujung, terlebar di sepertiga awal (seperti bilah menghunjam lalu terangkat)
  const wAt = (v: number) => Math.sin(Math.min(1, v * 1.15) * PI) ** 0.6 * (1 - 0.35 * v);
  for (let y = 0; y < H; y++) {
    const v = y / H, w = wAt(v) * W * 0.42, j = Math.sin(y * 0.9) * 1.2 + Math.sin(y * 0.23) * 2;
    const g = x.createLinearGradient(W / 2 - w + j, 0, W / 2 + w + j, 0);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.22, "rgba(255,255,255,0.75)"); g.addColorStop(0.5, "rgba(255,255,255,1)");
    g.addColorStop(0.78, "rgba(255,255,255,0.75)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, y, W, 1);
  }
  const t = new THREE.CanvasTexture(c);
  return t;
}
function canvas(S: number) { const c = document.createElement("canvas"); c.width = c.height = S; return { c, x: c.getContext("2d")! }; }
/** Noda darah: gumpalan tak beraturan + cipratan tetes di sekelilingnya. */
function splatTexture() {
  const S = 256, { c, x } = canvas(S), C = S / 2;
  x.fillStyle = "#fff";
  x.beginPath();
  for (let k = 0; k <= 48; k++) {
    const a = (k / 48) * TAU, r = C * (0.38 + hash(k) * 0.14 + Math.sin(a * 5) * 0.05);
    k ? x.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r) : x.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r);
  }
  x.fill();
  for (let i = 0; i < 26; i++) {
    const a = hash(i * 3.1) * TAU, d = C * (0.45 + hash(i * 7.3) * 0.5), r = 2 + hash(i * 1.7) * 9;
    x.beginPath(); x.arc(C + Math.cos(a) * d, C + Math.sin(a) * d, r, 0, TAU); x.fill();
    if (i % 3 === 0) { x.lineWidth = r * 0.8; x.strokeStyle = "#fff"; x.beginPath(); x.moveTo(C + Math.cos(a) * C * 0.4, C + Math.sin(a) * C * 0.4); x.lineTo(C + Math.cos(a) * d, C + Math.sin(a) * d); x.stroke(); }
  }
  return new THREE.CanvasTexture(c);
}
/** Retakan tanah bercabang. */
function crackTexture() {
  const S = 512, { c, x } = canvas(S), C = S / 2;
  x.lineCap = "round"; x.strokeStyle = "#fff";
  const branch = (px: number, py: number, a: number, len: number, w: number, depth: number, seed: number) => {
    let cx = px, cy = py;
    x.lineWidth = w; x.beginPath(); x.moveTo(cx, cy);
    for (let i = 0; i < 9; i++) {
      a += (hash(seed + i) - 0.5) * 0.9; cx += (Math.cos(a) * len) / 9; cy += (Math.sin(a) * len) / 9; x.lineTo(cx, cy);
      if (depth > 0 && hash(seed + i * 7) > 0.7) { x.stroke(); branch(cx, cy, a + (hash(seed + i * 3) - 0.5) * 2.2, len * 0.45, w * 0.55, depth - 1, seed + i * 31); x.lineWidth = w; x.beginPath(); x.moveTo(cx, cy); }
      x.lineWidth = Math.max(1.5, w * (1 - i / 11));
    }
    x.stroke();
  };
  for (let i = 0; i < 13; i++) branch(C, C, (i / 13) * TAU + hash(i) * 0.4, C * (0.6 + hash(i + 3) * 0.36), 11, 2, i * 17);
  const gr = x.createRadialGradient(C, C, 0, C, C, 70); gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = gr; x.fillRect(0, 0, S, S);
  return new THREE.CanvasTexture(c);
}
/** Lingkar rune Mad Enhancement (Frenzied Rampage). */
function runeTexture() {
  const S = 512, { c, x } = canvas(S), C = S / 2;
  x.strokeStyle = "#fff"; x.fillStyle = "#fff";
  for (const [r, w] of [[C - 10, 8], [C - 34, 3], [C * 0.52, 5]] as const) { x.lineWidth = w; x.beginPath(); x.arc(C, C, r, 0, TAU); x.stroke(); }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, r = C - 22;
    x.save(); x.translate(C + Math.cos(a) * r, C + Math.sin(a) * r); x.rotate(a + PI / 2);
    // REVISI v49: daun zaitun/laurel Yunani (dulu salib + bintang 6 bersilang = kesan simbol satanic)
    x.beginPath(); x.ellipse(0, 0, 4.5, 11, 0, 0, TAU); x.fill(); x.restore();
  }
  // pita meander Yunani (pola kunci) di cincin dalam — lambang Heracles, bukan bintang/segitiga
  x.lineWidth = 4;
  for (let i = 0; i < 24; i++) {
    const a0 = (i / 24) * TAU, a1 = ((i + 0.5) / 24) * TAU, r0 = C * 0.42, r1 = C * 0.5;
    x.beginPath();
    x.moveTo(C + Math.cos(a0) * r0, C + Math.sin(a0) * r0); x.lineTo(C + Math.cos(a0) * r1, C + Math.sin(a0) * r1);
    x.arc(C, C, r1, a0, a1); x.lineTo(C + Math.cos(a1) * r0, C + Math.sin(a1) * r0);
    x.stroke();
  }
  return new THREE.CanvasTexture(c);
}
/** Busur tebasan: pita melengkung dengan uv.x = sepanjang busur (0 ekor → 1 kepala), uv.y = dalam → luar. */
function arcGeometry(seg = 36, span = PI * 1.15) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, a = -span / 2 + u * span;
    for (let j = 0; j < 2; j++) {
      const r = j ? 1 : 0.6 + 0.25 * Math.sin(u * PI);
      pos.push(Math.sin(a) * r, 0, Math.cos(a) * r);
      uv.push(u, j);
    }
    if (i < seg) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
const VERT = `attribute vec4 aC; attribute vec2 aP; varying vec2 vUv; varying vec4 vC; varying vec2 vP;
  void main(){ vUv = uv; vC = aC; vP = aP; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }`;
/** mode 0 lembut melingkar · 1 tekstur alfa · 2 busur tebasan (aP.x = sapuan 0..1, aP.y = 1 inti tipis) */
function fxMat(mode: number, blend: THREE.Blending, map: THREE.Texture | null = null) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: blend, side: THREE.DoubleSide, fog: false,
    polygonOffset: mode === 1, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uMap: { value: map } },
    vertexShader: VERT,
    fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying vec4 vC; varying vec2 vP;
      void main(){
        float a;
        #if ${mode} == 0
          float d = length(vUv - 0.5) * 2.0; a = 1.0 - smoothstep(0.15, 1.0, d);
        #elif ${mode} == 1
          a = texture2D(uMap, vUv).a;
        #else
          float u = vUv.x, v = vUv.y;
          float head = step(u, vP.x) * smoothstep(vP.x, vP.x - 0.06, u + 0.06);
          float tail = smoothstep(0.0, 0.55, u);
          float edge = vP.y > 0.5 ? smoothstep(0.7, 0.97, v) * (1.0 - smoothstep(0.97, 1.0, v)) : pow(v, 2.2);
          a = head * tail * edge * (0.45 + 0.55 * u);
        #endif
        if (a * vC.a < 0.004) discard;
        gl_FragColor = vec4(vC.rgb, a * vC.a);
      }`,
  });
}
type Pool = THREE.InstancedMesh & { aC: THREE.InstancedBufferAttribute; aP: THREE.InstancedBufferAttribute };

export function createHeracleFx() {
  const root = new THREE.Group(); root.name = "heracles-fx";
  const o = new THREE.Object3D(), col = new THREE.Color(), camQ = new THREE.Quaternion(), qa = new THREE.Quaternion(), ax = new THREE.Vector3();
  const pools: Pool[] = [];
  const pool = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, order: number) => {
    const m = new THREE.InstancedMesh(geo, mat, n) as Pool;
    m.aC = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); m.aC.setUsage(THREE.DynamicDrawUsage);
    m.aP = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); m.aP.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("aC", m.aC); geo.setAttribute("aP", m.aP);
    m.frustumCulled = false; m.count = 0; m.renderOrder = order;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    root.add(m); pools.push(m); return m;
  };
  const put = (m: Pool, c: number, a: number, p0 = 1, p1 = 0) => {
    if (m.count >= m.instanceMatrix.count || a <= 0.003) return;
    o.updateMatrix(); const i = m.count++;
    m.setMatrixAt(i, o.matrix); col.set(c);
    m.aC.setXYZW(i, col.r, col.g, col.b, a); m.aP.setXY(i, p0, p1);
  };
  const quad = () => new THREE.PlaneGeometry(1, 1);
  const flat = () => new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2);
  const splatTex = splatTexture(), crackTex = crackTexture(), runeTex = runeTexture();
  // busur tebasan berlapis
  const arcG = () => arcGeometry();
  const slashDark = pool(arcG(), fxMat(2, THREE.NormalBlending), 32, 6);
  const slashRed = pool(arcG(), fxMat(2, THREE.AdditiveBlending), 32, 7);
  const slashCore = pool(arcG(), fxMat(2, THREE.AdditiveBlending), 32, 8);
  // darah
  const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), 720);
  drops.frustumCulled = false; drops.count = 0; drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage); drops.setColorAt(0, col.set(0xffffff)); root.add(drops);
  const mist = pool(quad(), fxMat(0, THREE.NormalBlending), 160, 6);
  const splat = pool(flat(), fxMat(1, THREE.NormalBlending, splatTex), 50, 2);
  // tanah
  const crack = pool(flat(), fxMat(1, THREE.NormalBlending, crackTex), 16, 3);
  const crackGlow = pool(flat(), fxMat(1, THREE.AdditiveBlending, crackTex), 16, 4);
  const ring = pool(flat(), fxMat(0, THREE.AdditiveBlending), 40, 5);
  const ringDark = pool(flat(), fxMat(0, THREE.NormalBlending), 24, 4);
  const dust = pool(quad(), fxMat(0, THREE.NormalBlending), 720, 6);
  const glow = pool(quad(), fxMat(0, THREE.AdditiveBlending), 520, 8);
  const rune = pool(flat(), fxMat(1, THREE.AdditiveBlending, runeTex), 6, 3);
  // REVISI v3: bekas tebasan di tanah (alur gelap + nyala merah yang mendingin)
  const gashTex = gashTexture();
  const scarDark = pool(flat(), fxMat(1, THREE.NormalBlending, gashTex), 44, 3);
  const scarGlow = pool(flat(), fxMat(1, THREE.AdditiveBlending, gashTex), 44, 4);
  // REVISI v3: lidah api/uap tipis memanjang untuk aura Rampage (billboard diregangkan vertikal)
  const tongue = pool(quad(), fxMat(0, THREE.AdditiveBlending), 90, 8);
  const smoke = pool(quad(), fxMat(0, THREE.NormalBlending), 60, 6);
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), 260);
  rocks.frustumCulled = false; rocks.count = 0; rocks.instanceMatrix.setUsage(THREE.DynamicDrawUsage); rocks.setColorAt(0, col.set(0xffffff)); root.add(rocks);
  const pillarMat = new THREE.MeshBasicMaterial({ color: 0xff3a20, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.4, 1, 28, 1, true).translate(0, 0.5, 0), pillarMat);
  pillar.frustumCulled = false; pillar.visible = false; pillar.renderOrder = 7; root.add(pillar);

  const bill = (x: number, y: number, z: number, s: number) => { o.position.set(x, y, z); o.quaternion.copy(camQ); o.scale.setScalar(s); };
  const ground = (x: number, y: number, z: number, s: number, rot = 0) => { o.position.set(x, y, z); o.rotation.set(0, rot, 0); o.scale.set(s, 1, s); };
  let nd = 0, nr = 0;
  const drop = (x: number, y: number, z: number, s: number, c: number) => {
    if (nd >= 720 || s <= 0.005) return;
    o.position.set(x, y, z); o.rotation.set(x * 3, y * 5, z * 2); o.scale.set(s, s * 1.4, s); o.updateMatrix();
    drops.setMatrixAt(nd, o.matrix); drops.setColorAt(nd, col.set(c)); nd++;
  };
  const rock = (x: number, y: number, z: number, s: number, rot: number, c: number) => {
    if (nr >= 260 || s <= 0.01) return;
    o.position.set(x, y, z); o.rotation.set(rot, rot * 1.3, rot * 0.7); o.scale.set(s, s * 0.75, s * 0.9); o.updateMatrix();
    rocks.setMatrixAt(nr, o.matrix); rocks.setColorAt(nr, col.set(c)); nr++;
  };

  function update(g: Game, t: number, cam: THREE.Camera) {
    for (const m of pools) m.count = 0;
    nd = nr = 0;
    pillar.visible = false;
    const X = g.herc;
    camQ.copy(cam.quaternion);
    const live = g.phase !== "menu";
    if (live) {
      // ---- jejak tebasan
      for (const s of X.slashes) {
        const life = s.k === 3 ? 0.3 : s.k === 2 ? 0.45 : 0.36, u = s.t / life;
        if (u >= 1) continue;
        const sweep = ease(s.t / 0.09), fade = 1 - u * u, d = 1.4;
        const cx = s.x - Math.sin(s.yaw) * d, cz = s.z - Math.cos(s.yaw) * d;
        o.position.set(cx, s.y, cz);
        o.quaternion.setFromAxisAngle(ax.set(0, 1, 0), s.yaw);
        qa.setFromAxisAngle(ax.set(0, 0, 1), s.tilt); o.quaternion.multiply(qa);
        const R0 = s.r * (s.k === 3 ? 0.9 : 1);
        o.scale.setScalar(R0 * 1.08); put(slashDark, 0x3a0004, 0.45 * fade, sweep, 0);
        o.scale.setScalar(R0); put(slashRed, s.k === 3 ? 0xff2a3a : 0xff1a10, 0.95 * fade, sweep, 0);
        o.scale.setScalar(R0 * 1.005); put(slashCore, 0xffd0c0, 0.9 * fade, sweep, 1);
        // percikan merah di ujung bilah
        if (s.t < 0.12) {
          const ha = s.yaw + (sweep - 0.5) * PI * 1.15;
          bill(cx + Math.sin(ha) * R0, s.y, cz + Math.cos(ha) * R0, 1.2 + s.r * 0.15);
          put(glow, 0xff3a20, 0.9 * (1 - s.t / 0.12));
        }
      }
      // ---- darah: tetes berbobot + kabut
      for (const b of X.blood) {
        const n = Math.min(26, 6 + b.n * 4), life = 1.2;
        if (b.t >= life) continue;
        for (let i = 0; i < n; i++) {
          const h1 = hash(b.seed + i * 1.3), h2 = hash(b.seed * 0.7 + i * 2.9), h3 = hash(b.seed + i * 5.1);
          const a = b.yaw + (h1 - 0.5) * 2.4, sp = 2.5 + h2 * 5 + b.n * 0.6, vy = 1.5 + h3 * 4.5;
          const tt = b.t, y = b.y + vy * tt - 9.8 * tt * tt;
          if (y < 0.05) continue;
          const s = (0.05 + h2 * 0.07) * (1 + b.n * 0.12) * (1 - tt / life);
          drop(b.x + Math.sin(a) * sp * tt, y, b.z + Math.cos(a) * sp * tt, s, i % 3 ? 0x8a0008 : 0xc0101c);
        }
        if (b.t < 0.4) {
          const k = b.t / 0.4;
          for (let i = 0; i < 3; i++) {
            const a = b.yaw + (hash(b.seed + i) - 0.5) * 1.2;
            bill(b.x + Math.sin(a) * k * 1.1, b.y + k * 0.3, b.z + Math.cos(a) * k * 1.1, (0.8 + b.n * 0.25) * (0.6 + k));
            put(mist, i ? 0x6a0006 : 0x9a0a12, 0.75 * (1 - k));
          }
        }
      }
      // ---- noda darah di tanah (mengering: merah → cokelat tua)
      X.splats.forEach((s, i) => {
        const grow = ease(s.t / 0.25), fade = 1 - clamp01((s.t - 5.5) / 1.5);
        ground(s.x, 0.03 + (i % 8) * 0.002, s.z, s.r * 2 * grow, s.rot);
        put(splat, s.t < 2 ? 0x7a0008 : 0x4a0606, 0.92 * fade);
      });
      // ---- retakan tanah
      for (const c of X.cracks) {
        const grow = ease(c.t / 0.18), fade = 1 - clamp01((c.t - 3.8) / 1.2);
        ground(c.x, 0.04, c.z, c.r * 2.1 * grow, c.yaw);
        put(crack, 0x140c0a, 0.9 * fade);
        o.position.y = 0.05; put(crackGlow, 0xff2010, Math.max(0, 1 - c.t / 1.2) * 0.9);
      }
      // ---- REVISI v3: bekas tebasan memanjang di tanah (muncul cepat searah tebasan, nyala merah mendingin, lalu memudar)
      for (const sc of X.scars) {
        const grow = ease(sc.t / 0.12), fade = 1 - clamp01((sc.t - 4.6) / 1.4), L = sc.len * grow;
        if (L < 0.05) continue;
        const cx = sc.x + Math.sin(sc.yaw) * L * 0.5, cz = sc.z + Math.cos(sc.yaw) * L * 0.5;
        o.position.set(cx, 0.045, cz); o.rotation.set(0, sc.yaw, 0); o.scale.set(sc.w * 2.2, 1, L);
        put(scarDark, 0x0c0605, 0.95 * fade);
        o.position.y = 0.055; o.scale.set(sc.w * 1.1, 1, L * 0.96);
        put(scarGlow, sc.t < 0.25 ? 0xffb090 : 0xff1a0c, Math.max(0, 1 - sc.t / 2.2) * 0.95);
        // debu & serpih terlempar di sepanjang alur saat baru tergores
        if (sc.t < 0.35) {
          const n = 5;
          for (let i = 0; i < n; i++) {
            const k = (i + 0.5) / n, h = hash(sc.x * 3.1 + sc.z * 1.7 + i);
            bill(sc.x + Math.sin(sc.yaw) * L * k + Math.cos(sc.yaw) * (h - 0.5) * sc.w * 2, 0.3 + sc.t * 2 * (0.5 + h), sc.z + Math.cos(sc.yaw) * L * k - Math.sin(sc.yaw) * (h - 0.5) * sc.w * 2, 0.6 + sc.t * 3);
            put(dust, 0x5a4e44, 0.5 * (1 - sc.t / 0.35));
          }
        }
      }
      // ---- gelombang kejut, debu & pecahan batu
      for (const w of X.waves) {
        const seed = Math.floor(w.x * 13.7 + w.z * 7.1) + w.k * 101;
        if (w.t < 0.7) {
          const u = w.t / 0.7, rr = w.r * ease(u);
          ground(w.x, 0.08, w.z, rr * 2.2);
          if (w.k !== 5) put(ring, w.k === 3 ? 0xffb050 : w.k === 6 ? 0x9a0610 : 0xff2a14, (1 - u) * (w.k === 2 || w.k === 4 ? 1 : 0.75));
          ground(w.x, 0.07, w.z, rr * 2.5);
          put(ringDark, 0x1a0a06, (1 - u) * 0.45);
        }
        const nDust = w.k === 2 ? 30 : w.k === 4 ? 28 : w.k === 5 ? 4 : w.k === 6 ? 16 : w.k === 0 ? 10 : 20, dl = w.k === 5 ? 0.8 : 1.5;
        if (w.t < dl)
          for (let i = 0; i < nDust; i++) {
            const h1 = hash(seed + i), h2 = hash(seed + i * 3.3), u = w.t / dl;
            const a = (i / nDust) * TAU + h1 * 0.5, rr = w.r * (0.25 + 0.75 * ease(w.t / 0.6)) * (0.55 + h2 * 0.45);
            bill(w.x + Math.cos(a) * rr, 0.35 + u * (1 + h2 * 1.8), w.z + Math.sin(a) * rr, (1.1 + h1 * 1.2 + u * 2.4) * (w.k === 2 ? 1.4 : 1));
            put(dust, h1 > 0.5 ? 0x6e6052 : 0x4e4438, 0.55 * (1 - u) * Math.min(1, w.t * 10));
          }
        const nRock = w.k === 2 ? 34 : w.k === 4 ? 28 : w.k === 1 ? 16 : w.k === 3 ? 20 : 0;
        for (let i = 0; i < nRock; i++) {
          const h1 = hash(seed * 1.7 + i), h2 = hash(seed + i * 4.1), h3 = hash(seed + i * 9.7);
          const a = h1 * TAU, sp = 3 + h2 * 6, vy = 4 + h3 * 7, tt = Math.min(w.t, 1.6);
          // lintasan parabola: terbang lalu diam di tanah setelah mendarat
          const tf = (vy + Math.sqrt(vy * vy + 4 * 14 * 0.08)) / 28, ft = Math.min(tt, tf);
          const y = Math.max(0.12, 0.2 + vy * ft - 14 * ft * ft);
          const dd = w.r * 0.25 + sp * ft;
          rock(w.x + Math.cos(a) * dd, y, w.z + Math.sin(a) * dd, (0.1 + h2 * 0.18) * (w.k === 2 ? 1.35 : 1) * (1 - clamp01((w.t - 1.1) / 0.5)), tt * (4 + h3 * 6), h3 > 0.5 ? 0x5a5048 : 0x3e3630);
        }
        // kebangkitan God Hand: pilar cahaya merah-emas
        if (w.k === 3 && w.t < 1.4) {
          const u = w.t / 1.4;
          pillar.visible = true;
          pillar.position.set(w.x, 0, w.z);
          pillar.scale.set(1.2 + u * 1.6, 14 * ease(u * 3), 1.2 + u * 1.6);
          pillarMat.opacity = 0.55 * (1 - u);
          pillarMat.color.set(u < 0.4 ? 0xffc060 : 0xff3a20);
        }
      }
      // ---- aura di kaki: lingkar rune merah saat Rampage / Nine Lives
      const p = g.p, on = g.active === HERC_HERO;
      const rk = on ? Math.max(X.rageT > 0 ? 1 : 0, X.nine ? 1.2 : 0, X.guard ? 0.6 : 0) : 0;
      if (rk > 0) {
        o.position.set(p.x, 0.06, p.z); o.rotation.set(0, t * 1.2, 0); o.scale.set(4.2, 1, 4.2);
        put(rune, 0xff1a14, (0.55 + Math.sin(t * 7) * 0.15) * Math.min(1, rk));
        o.rotation.set(0, -t * 0.7, 0); o.scale.set(5.6, 1, 5.6);
        put(rune, 0x8a0408, 0.4 * Math.min(1, rk));
        if (Math.random() < (X.rageT > 0 ? 0.2 : 0.5)) { bill(p.x + (Math.random() - 0.5) * 2, 0.3 + Math.random() * 2.5, p.z + (Math.random() - 0.5) * 2, 0.9 + Math.random()); put(dust, 0x120406, 0.5); }
      }
      // REVISI Titan Ram: gelombang tekanan merah-hitam di depan bahu + garis kecepatan selama meluncur
      const Cc = on ? X.charge : null;
      if (Cc && Cc.imp < 0 && Cc.t > 0.3) {
        const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
        for (let i = 0; i < 3; i++) {
          bill(p.x + fx * (2 + i * 0.5), 1.3, p.z + fz * (2 + i * 0.5), 2.6 + i * 0.9);
          put(glow, i ? 0x8a0408 : 0xff3020, 0.55 - i * 0.14);
        }
        bill(p.x + fx * 2.4, 1.2, p.z + fz * 2.4, 4.2);
        put(dust, 0x1a0406, 0.35);
        // REVISI v3: kerucut tekanan udara (cincin berlapis menghadap arah terjang) + percikan tanah dari kaki
        for (let i = 0; i < 4; i++) {
          const k = ((t * 9 + i * 0.25) % 1);
          o.position.set(p.x + fx * (1.6 + k * 2.2), 1.4, p.z + fz * (1.6 + k * 2.2));
          o.quaternion.setFromAxisAngle(ax.set(0, 1, 0), p.yaw); qa.setFromAxisAngle(ax.set(1, 0, 0), PI / 2); o.quaternion.multiply(qa);
          o.scale.set(1.5 + k * 2.6, 1, 1.5 + k * 2.6);
          put(ring, 0xff3020, 0.55 * (1 - k));
        }
        for (let i = 0; i < 6; i++) {
          const h = hash(i * 5.3 + Math.floor(t * 40));
          rock(p.x - fx * (0.8 + h * 1.5) + fz * (h - 0.5) * 1.6, 0.2 + h * 0.9, p.z - fz * (0.8 + h * 1.5) - fx * (h - 0.5) * 1.6, 0.08 + h * 0.08, t * 7 + i, 0x4e4438);
        }
        for (let i = 0; i < 10; i++) {
          const h = hash(i * 7.7 + Math.floor(t * 30)), sd = (h - 0.5) * 2.4, back = 1.5 + hash(i * 3.1 + Math.floor(t * 30)) * 6;
          bill(p.x - fx * back + fz * sd, 0.4 + hash(i * 1.9) * 1.8, p.z - fz * back - fx * sd, 0.6 + h * 0.6);
          put(dust, 0x5a4e44, 0.45 * (1 - back / 8));
        }
      }
      // REVISI v3 Frenzied Rampage: aura TIPIS tapi SERAM — tidak lagi gumpalan asap tebal. Lidah api merah darah tipis
      // menjilat naik dari tubuh (berkedip liar), uap hitam tipis mengalir dari bahu & punggung, urat kilat merah menyambar,
      // denyut seperti detak jantung, dan bayangan merah gelap yang merayap di tanah. Bara kecil = tanda buff ATK & SPD aktif.
      if (on && X.rageT > 0) {
        const fadeIn = Math.min(1, (6 - X.rageT) * 3 + 0.2), beat = Math.pow(Math.max(0, Math.sin(t * 7.5)), 8), py = p.y;
        // lidah api tipis memanjang (vertikal) mengelilingi tubuh
        for (let i = 0; i < 26; i++) {
          const u = (t * 1.25 + hash(i * 3.7)) % 1, a = i * 2.39 + t * 0.9 + Math.sin(t * 3 + i) * 0.3, rr = 0.5 + hash(i) * 0.45 - u * 0.25;
          const flick = 0.6 + 0.4 * Math.sin(t * 31 + i * 1.7);
          bill(p.x + Math.sin(a) * rr, py + 0.3 + u * 3.6 + hash(i * 1.3) * 0.6, p.z + Math.cos(a) * rr, 1);
          o.scale.set(0.16 + (1 - u) * 0.18, 0.9 + (1 - u) * 1.1, 1);
          put(tongue, i % 5 === 0 ? 0xff5030 : i % 2 ? 0xb00010 : 0xe0101a, 0.85 * Math.sin(u * PI) * flick * fadeIn);
        }
        // uap hitam tipis menjalar naik dari bahu & punggung (sedikit, rapat ke badan)
        for (let i = 0; i < 12; i++) {
          const u = (t * 0.55 + i / 12) % 1, sd = i % 2 ? 1 : -1, a = p.yaw + PI + sd * (0.9 + hash(i) * 0.4);
          bill(p.x + Math.sin(a) * (0.55 + u * 0.5), py + 2.4 + u * 2.4, p.z + Math.cos(a) * (0.55 + u * 0.5), 1);
          o.scale.set(0.5 + u * 0.7, 0.8 + u * 1.2, 1);
          put(smoke, 0x050002, 0.55 * Math.sin(u * PI) * fadeIn);
        }
        // denyut jantung: kilatan merah singkat di dada (kecil, bukan bola raksasa)
        bill(p.x, py + 2.0, p.z, 1.6 + beat * 1.4); put(glow, 0xff1010, (0.25 + beat * 0.55) * fadeIn);
        // urat kilat merah menyambar di sekitar tubuh
        if (Math.random() < 0.3) {
          const a = Math.random() * TAU, y0 = py + 0.8 + Math.random() * 2.6;
          for (let j = 0; j < 7; j++) {
            bill(p.x + Math.sin(a + j * 0.18) * (0.5 + j * 0.22), y0 + (Math.random() - 0.5) * 0.5, p.z + Math.cos(a + j * 0.18) * (0.5 + j * 0.22), 0.22);
            put(glow, j < 2 ? 0xffd0c0 : 0xff2a1a, 0.95);
          }
        }
        // bayangan merah gelap merayap di tanah + jejak kaki menyala
        ground(p.x, 0.045, p.z, 4.2 + beat * 0.6); put(ringDark, 0x0a0000, 0.5 * fadeIn);
        o.position.set(p.x, 0.07, p.z); o.rotation.set(0, -t * 2.2, 0); o.scale.set(3.4 + beat * 0.5, 1, 3.4 + beat * 0.5);
        put(rune, 0xff1010, (0.35 + beat * 0.4) * fadeIn);
        // bara kecil naik (buff ATK & kecepatan serang)
        for (let i = 0; i < 8; i++) {
          const u = (t * 2 + i * 0.13) % 1, a = i * 1.7 + t * 3;
          bill(p.x + Math.sin(a) * (0.7 + u * 0.4), py + 0.5 + u * 3.4, p.z + Math.cos(a) * (0.7 + u * 0.4), 0.18 + (1 - u) * 0.12);
          put(glow, 0xffa060, 0.9 * (1 - u) * fadeIn);
        }
      }
      // REVISI v22 God Hand: makin banyak nyawa hilang → aura merah samar makin pekat. NYAWA TINGGAL 1 → AURA MENYERAMKAN:
      // kolom asap hitam pekat, kobaran merah darah berdenyut seperti detak jantung, lingkar rune gelap di tanah & kilat merah.
      if (on && X.reviveT <= 0) {
        const lost = Math.max(0, 12 - X.lives);
        if (lost > 0 && X.lives > 1) {
          const k = lost / 11;
          for (let i = 0; i < 4 + Math.round(k * 10); i++) {
            const u = (t * 0.6 + i * 0.137) % 1, a = i * 2.39 + t * 0.5;
            bill(p.x + Math.sin(a) * 0.7, p.y + 0.3 + u * 3, p.z + Math.cos(a) * 0.7, 0.9 + u);
            put(glow, 0xa00810, (0.15 + 0.35 * k) * Math.sin(u * PI));
          }
        }
        if (X.lives <= 1) {
          const beat = Math.pow(Math.max(0, Math.sin(t * 5.2)), 6), pulse = 0.75 + beat * 0.5;
          for (let i = 0; i < 40; i++) {
            const u = (t * 0.5 + i / 40) % 1, a = i * 2.39 - t * 0.45, rr = 0.8 + u * 2.2;
            bill(p.x + Math.sin(a) * rr, p.y + 0.1 + u * 6.5, p.z + Math.cos(a) * rr, 1.8 + u * 3.2);
            put(dust, i % 4 ? 0x070002 : 0x220004, 0.8 * Math.sin(u * PI));
          }
          for (let i = 0; i < 22; i++) {
            const u = (t * 1.1 + i / 22) % 1, a = -i * 2.1 + t * 1.3, rr = 0.5 + u * 0.9;
            bill(p.x + Math.sin(a) * rr, p.y + 0.3 + u * 4.4, p.z + Math.cos(a) * rr, (1.2 + (1 - u) * 1.3) * pulse);
            put(glow, i % 3 ? 0xc00010 : 0xff2a1a, 0.75 * (1 - u));
          }
          bill(p.x, p.y + 1.8, p.z, 7.5 * pulse); put(glow, 0x7a0008, 0.5);
          bill(p.x, p.y + 1.8, p.z, 12 * pulse); put(dust, 0x050001, 0.35);
          // REVISI v66 MODE MENGAMUK — lebih MENCEKAM: pilar asap hitam pekat berpusar jauh di atas kepala,
          // lidah api merah darah menjilat naik dari tubuh, kabut merah gelap merayap di kaki, dan
          // duri cahaya merah memancar di tanah yang berdenyut mengikuti detak jantung.
          for (let i = 0; i < 30; i++) {
            const u = (t * 0.32 + i / 30) % 1, a = i * 2.39 + t * 0.9 + u * 2.2, rr = 0.5 + u * 1.6;
            bill(p.x + Math.sin(a) * rr, p.y + 0.6 + u * 10, p.z + Math.cos(a) * rr, 2.2 + u * 4);
            put(dust, i % 5 ? 0x020000 : 0x1a0003, 0.72 * Math.sin(u * PI));
          }
          for (let i = 0; i < 18; i++) {
            const u = (t * 1.6 + i / 18) % 1, a = i * 1.93 - t * 0.7, rr = 0.6 + Math.sin(i * 3.1) * 0.25;
            bill(p.x + Math.sin(a) * rr, p.y + 0.6 + u * 4.6, p.z + Math.cos(a) * rr, 1);
            o.scale.set((0.55 + (1 - u) * 0.45) * pulse, 1.6 + u * 1.4, 1);
            put(tongue, i % 3 ? 0xb0000c : 0xff2416, 0.6 * (1 - u) * Math.min(1, u * 6));
          }
          for (let i = 0; i < 16; i++) {
            const a = i * (TAU / 16) + t * 0.15, u = (t * 0.4 + i * 0.29) % 1, rr = 2 + u * 3.5;
            bill(p.x + Math.sin(a) * rr, 0.35 + u * 0.4, p.z + Math.cos(a) * rr, 2.6 + u * 2);
            put(mist, i % 2 ? 0x2a0004 : 0x120001, 0.55 * Math.sin(u * PI));
          }
          for (let i = 0; i < 12; i++) {
            const a = i * (TAU / 12) + Math.sin(i * 7.3) * 0.2, L = 2.6 + beat * 2.4 + Math.sin(i * 4.1) * 0.6;
            for (let j = 0; j < 6; j++) {
              const k = j / 6;
              bill(p.x + Math.sin(a) * (1.1 + k * L), 0.12, p.z + Math.cos(a) * (1.1 + k * L), 0.45 * (1 - k) + 0.15);
              put(glow, j < 2 ? 0xff3020 : 0xa0000a, (0.45 + beat * 0.45) * (1 - k));
            }
          }
          o.position.set(p.x, 0.07, p.z); o.rotation.set(0, -t * 0.5, 0); o.scale.set(7.5 * pulse, 1, 7.5 * pulse);
          put(rune, 0x9a0008, 0.6 + beat * 0.3);
          o.position.set(p.x, 0.08, p.z); o.rotation.set(0, t * 0.9, 0); o.scale.set(4.8, 1, 4.8);
          put(rune, 0xff1010, 0.45 + beat * 0.35);
          ground(p.x, 0.05, p.z, 9 * pulse); put(ringDark, 0x000000, 0.5);
          // kilat merah menyambar di sekitar tubuh
          if (Math.random() < 0.35) {
            const a = Math.random() * TAU, y0 = 0.5 + Math.random() * 3;
            for (let j = 0; j < 6; j++) {
              bill(p.x + Math.sin(a + j * 0.15) * (0.6 + j * 0.35), y0 + (Math.random() - 0.5) * 0.6, p.z + Math.cos(a + j * 0.15) * (0.6 + j * 0.35), 0.35);
              put(glow, 0xff6050, 0.95);
            }
          }
        }
      }
      // Nine Lives: kilat merah di jalur tiap lesatan Heracles (gerak terlalu cepat untuk dilihat)
      for (const st of X.streaks) {
        const u = st.t / 0.5;
        if (u >= 1) continue;
        const n = 9;
        for (let i = 0; i <= n; i++) {
          const k = i / n;
          bill(st.x1 + (st.x2 - st.x1) * k, st.y + Math.sin(k * PI) * 0.4, st.z1 + (st.z2 - st.z1) * k, (1.5 - Math.abs(k - 0.5)) * (1 - u * 0.5));
          put(glow, k > 0.85 ? 0xffd0c0 : 0xff1a14, 0.75 * (1 - u) * (0.5 + 0.5 * k));
        }
      }
      // Nine Lives: kilatan merah di titik sasaran tiap tebasan
      if (on && X.nine && X.nine.n > 0 && !X.nine.fin) {
        const N = X.nine;
        bill(N.tx, 1.4, N.tz, 3 + Math.sin(t * 40) * 0.4);
        put(glow, 0xff2010, 0.7);
        bill(N.tx, 1.4, N.tz, 6);
        put(glow, 0x6a0004, 0.5);
      }
      // God Hand bangkit: kilau di tubuh
      if (on && X.reviveT > 0) {
        const u = X.reviveT / 1.6;
        bill(p.x, 1.4, p.z, 5 * (1 - u) + 2);
        put(glow, 0xffb060, 0.8 * u);
      }
    }
    for (const m of pools) {
      m.instanceMatrix.needsUpdate = true;
      m.aC.needsUpdate = true;
      m.aP.needsUpdate = true;
    }
    drops.count = nd; drops.instanceMatrix.needsUpdate = true; if (drops.instanceColor) drops.instanceColor.needsUpdate = true;
    rocks.count = nr; rocks.instanceMatrix.needsUpdate = true; if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  }
  return { root, update };
}