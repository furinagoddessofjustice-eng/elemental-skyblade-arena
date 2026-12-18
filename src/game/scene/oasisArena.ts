// ARENA LATIHAN — padang pasir luas (5× arena biasa) di kawasan OASIS, malam berbintang dengan bulan sabit.
// Lantai arena: pasir padat bertepi batu & cincin rune lembut. Di luar arena: bukit pasir tandus bergelombang,
// kolam-kolam oasis memantulkan cahaya bulan, deretan pohon kurma & alang-alang, batu mesa di cakrawala,
// ribuan bintang, galaksi tipis, dan bulan sabit besar keemasan.
import * as THREE from "three";
import { box, cone, cyl, glowSprite, sph, type V3 } from "./builders";

const PI = Math.PI, TAU = PI * 2;
const Z: V3 = [0, 0, 0];
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
function put(list: THREE.BufferGeometry[], geo: THREE.BufferGeometry, color: number, p: V3, r: V3 = Z, s: V3 | number = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); geo.dispose();
  if (typeof s === "number") _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
  g.applyMatrix4(_m.compose(_v.set(p[0], p[1], p[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s));
  _c.set(color);
  const n = g.getAttribute("position").count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "color") g.deleteAttribute(k);
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  list.push(g);
}
function merge(list: THREE.BufferGeometry[]) {
  let n = 0; for (const g of list) n += g.getAttribute("position").count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
  let o = 0;
  for (const g of list) { P.set(g.getAttribute("position").array as Float32Array, o * 3); N.set(g.getAttribute("normal").array as Float32Array, o * 3); C.set(g.getAttribute("color").array as Float32Array, o * 3); o += g.getAttribute("position").count; g.dispose(); }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.BufferAttribute(P, 3)); m.setAttribute("normal", new THREE.BufferAttribute(N, 3)); m.setAttribute("color", new THREE.BufferAttribute(C, 3));
  m.computeBoundingSphere(); return m;
}
function palm(L: THREE.BufferGeometry[], x: number, y0: number, z: number, h: number, r: () => number) {
  const lean = 0.12 + r() * 0.3, la = r() * TAU;
  let px = x, pz = z, py = y0;
  const segs = 8;
  for (let i = 0; i < segs; i++) {
    const sh = h / segs, rad = 0.36 - i * 0.025, bend = lean * (i / segs) * (i / segs) * 2;
    px += Math.cos(la) * bend * sh; pz += Math.sin(la) * bend * sh;
    put(L, cyl(rad * 0.88, rad, sh * 1.04, 7), i % 2 ? 0x5a4630 : 0x4a3a28, [px, py + sh / 2, pz], [Math.sin(la) * bend, 0, -Math.cos(la) * bend]);
    py += sh;
  }
  put(L, sph(0.5, 8, 6), 0x3a2c1c, [px, py, pz]);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU + r() * 0.3;
    for (let j = 0; j < 5; j++) { const d = 0.5 + j * 0.85, droop = -0.05 - j * j * 0.17; put(L, box(0.85 - j * 0.13, 0.05, 1.0), j % 2 ? 0x1f4a2a : 0x183e24, [px + Math.cos(a) * d, py + droop, pz + Math.sin(a) * d], [0, -a, 0.12 + j * 0.27]); }
  }
  for (let k = 0; k < 5; k++) put(L, sph(0.15, 6, 5), 0x5a2a12, [px + Math.cos(k * 1.3) * 0.38, py - 0.35, pz + Math.sin(k * 1.3) * 0.38]);
}
function moonTexture() {
  const S = 512, c = S / 2, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  const g = x.createRadialGradient(c, c, c * 0.3, c, c, c); g.addColorStop(0, "rgba(255,236,180,0.35)"); g.addColorStop(1, "rgba(255,236,180,0)");
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  x.save(); x.beginPath(); x.arc(c, c, c * 0.42, 0, TAU); x.clip();
  const mg = x.createRadialGradient(c - 30, c - 20, 10, c, c, c * 0.42); mg.addColorStop(0, "#fff8dc"); mg.addColorStop(1, "#f0d28a");
  x.fillStyle = mg; x.fillRect(0, 0, S, S);
  x.globalCompositeOperation = "destination-out"; x.beginPath(); x.arc(c + c * 0.2, c - c * 0.08, c * 0.38, 0, TAU); x.fill();
  x.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** REVISI: lantai PASIR GURUN alami — tanpa lingkaran sasaran / garis jarak. Gradasi bukit kecil, riak angin tak beraturan,
 *  butiran, kerikil & jejak angin halus. Tekstur tunggal 1024² (dibuat sekali). */
function floorTexture() {
  const S = 1024, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  x.fillStyle = "#c9a46e"; x.fillRect(0, 0, S, S);
  const r = rng(91);
  // gundukan lembut (bercak terang/gelap besar)
  for (let i = 0; i < 90; i++) {
    const px = r() * S, py = r() * S, rr = 60 + r() * 180, lit = r() < 0.5;
    const g = x.createRadialGradient(px, py, 0, px, py, rr);
    g.addColorStop(0, lit ? "rgba(236,204,150,0.35)" : "rgba(150,112,70,0.28)"); g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g; x.fillRect(px - rr, py - rr, rr * 2, rr * 2);
  }
  // riak angin: lengkung tak beraturan, terang di punggung, bayangan di lembah
  for (let i = 0; i < 150; i++) {
    const y0 = r() * S, x0 = r() * S, len = 120 + r() * 260, amp = 4 + r() * 6, f = 0.015 + r() * 0.02, ph = r() * 6;
    for (const [col, off] of [["rgba(255,236,196,0.16)", 0], ["rgba(120,86,50,0.14)", 3]] as const) {
      x.strokeStyle = col; x.lineWidth = 2; x.beginPath();
      for (let k = 0; k <= 24; k++) { const px = x0 + (k / 24) * len, py = y0 + off + Math.sin(px * f + ph) * amp + (k / 24) * len * 0.12; if (k) x.lineTo(px, py); else x.moveTo(px, py); }
      x.stroke();
    }
  }
  // butiran pasir halus
  for (let i = 0; i < 26000; i++) { const px = r() * S, py = r() * S, v = 150 + r() * 90; x.fillStyle = `rgba(${v | 0},${(v * 0.8) | 0},${(v * 0.55) | 0},${0.18 + r() * 0.2})`; x.fillRect(px, py, 1 + (r() < 0.2 ? 1 : 0), 1); }
  // kerikil kecil + bayangannya
  for (let i = 0; i < 380; i++) {
    const px = r() * S, py = r() * S, rr = 1.5 + r() * 3.5, v = 90 + r() * 70;
    x.fillStyle = "rgba(70,50,30,0.35)"; x.beginPath(); x.ellipse(px + 1.5, py + 1.5, rr, rr * 0.7, 0, 0, TAU); x.fill();
    x.fillStyle = `rgb(${v | 0},${(v * 0.85) | 0},${(v * 0.7) | 0})`; x.beginPath(); x.ellipse(px, py, rr, rr * 0.7, r() * 3, 0, TAU); x.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.5, 2.5); return t;
}

export function createOasisArena(R: number) {
  const group = new THREE.Group(); group.name = "practice-oasis";
  const r = rng(5150);
  const L: THREE.BufferGeometry[] = [];
  const anim: ((t: number) => void)[] = [];
  // ---- lantai arena
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 1.5, 160), new THREE.MeshLambertMaterial({ map: floorTexture() }));
  floor.rotation.x = -PI / 2; floor.position.y = 0.004; group.add(floor);
  put(L, new THREE.LatheGeometry([new THREE.Vector2(R + 1.4, 0), new THREE.Vector2(R + 1.8, 0.12), new THREE.Vector2(R + 2.6, 0.3), new THREE.Vector2(R + 3.2, 0.15), new THREE.Vector2(R + 3.4, -0.6)], 200), 0xb48c58, Z);
  // REVISI: obor kayu sederhana (12 buah, tiap 30°) agar tepi arena terlihat alami, bukan cincin batu
  const flames: THREE.Sprite[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.13, x = Math.cos(a) * (R + 2.2), z = Math.sin(a) * (R + 2.2);
    put(L, cyl(0.12, 0.16, 2.6, 6), 0x5a3e24, [x, 1.3, z]); put(L, cyl(0.32, 0.18, 0.35, 8), 0x3a2a1a, [x, 2.7, z]); put(L, new THREE.DodecahedronGeometry(0.5, 0), 0x8a6a48, [x, 0.1, z], [r(), r(), r()], [1.2, 0.5, 1]);
    const f = glowSprite(0xffa040, 1.6, 0.9); f.position.set(x, 3.3, z); f.scale.set(1.4, 2, 1); group.add(f); flames.push(f);
  }
  anim.push((t) => flames.forEach((f, i) => { const s = 1 + Math.sin(t * 9 + i * 1.7) * 0.12; f.scale.set(1.4 * s, 2 * s, 1); }));
  // ---- tanah luar: bukit pasir
  const OUT = R + 520;
  const gh = (x: number, z: number, d: number) => {
    const u = Math.max(0, d - (R + 6)) / 80;
    const crest = Math.pow(1 - Math.abs(Math.sin(x * 0.018 + z * 0.008 + Math.sin(z * 0.011) * 1.6)), 2.2) * 12;
    return -0.6 + Math.min(1, u) * (Math.sin(x * 0.04 + Math.sin(z * 0.025) * 2) * 5 + Math.sin(z * 0.05 + x * 0.02) * 4 + 5 + crest);
  };
  // kolam oasis (di luar arena) — tanah di sekitarnya diratakan rendah
  const ponds = [{ a: 0.55, d: R + 42, r: 30 }, { a: 2.5, d: R + 60, r: 22 }, { a: 4.3, d: R + 38, r: 18 }, { a: 5.5, d: R + 85, r: 26 }];
  const pondAt = (x: number, z: number) => { let m = 0; for (const p of ponds) { const px = Math.cos(p.a) * p.d, pz = Math.sin(p.a) * p.d, dd = Math.hypot(x - px, z - pz); m = Math.max(m, 1 - Math.min(1, Math.max(0, dd - p.r) / 22)); } return m; };
  {
    const seg = 220, rings = 48, pos: number[] = [], col: number[] = [];
    const P = (a: number, j: number) => { const d = R + 3.2 + (OUT - R - 3.2) * Math.pow(j / rings, 1.7); const x = Math.cos(a) * d, z = Math.sin(a) * d, pm = pondAt(x, z); return [x, gh(x, z, d) * (1 - pm) - pm * 0.9, z, pm] as const; };
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
      for (const v of [P(a0, j), P(a1, j), P(a1, j + 1), P(a0, j), P(a1, j + 1), P(a0, j + 1)]) {
        pos.push(v[0], v[1], v[2]);
        const t = 0.8 + Math.sin(v[0] * 0.3 + v[2] * 0.2) * 0.04 + v[1] * 0.012, g2 = v[3];
        col.push((0.4 - g2 * 0.25) * t, (0.27 - g2 * 0.05) * t, (0.16 - g2 * 0.04) * t);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    group.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
  }
  // air oasis: memantulkan bulan (shininess tinggi) + kilau riak
  const waterMat = new THREE.MeshPhongMaterial({ color: 0x0e2a4a, emissive: 0x0a2440, shininess: 120, specular: 0x9ab8ff, transparent: true, opacity: 0.92 });
  const glints: THREE.Mesh[] = [];
  for (const p of ponds) {
    const px = Math.cos(p.a) * p.d, pz = Math.sin(p.a) * p.d;
    const w = new THREE.Mesh(new THREE.CircleGeometry(p.r + 6, 48), waterMat); w.rotation.x = -PI / 2; w.position.set(px, -0.35, pz); w.scale.set(1.25, 1, 1); group.add(w);
    const gl = new THREE.Mesh(new THREE.RingGeometry(p.r * 0.2, p.r * 0.95, 48), new THREE.MeshBasicMaterial({ color: 0x9fc0ff, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.rotation.x = -PI / 2; gl.position.set(px, -0.3, pz); group.add(gl); glints.push(gl);
    // pohon kurma & alang-alang mengelilingi kolam
    const n = Math.round(p.r * 0.75);
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.3, d = p.r + 6 + r() * 7; palm(L, px + Math.cos(a) * d * 1.2, -0.4, pz + Math.sin(a) * d, 7 + r() * 6, r); }
    for (let i = 0; i < n * 3; i++) { const a = r() * TAU, d = p.r + 3 + r() * 4; put(L, cone(0.08, 1.2 + r(), 3), r() < 0.5 ? 0x2a5a2a : 0x3a6a2a, [px + Math.cos(a) * d * 1.2, 0.2, pz + Math.sin(a) * d], [r() * 0.3, 0, r() * 0.3]); }
    for (let i = 0; i < 6; i++) { const a = r() * TAU, d = p.r + 5 + r() * 3; put(L, new THREE.DodecahedronGeometry(0.8 + r() * 1.2, 0), 0x6a5a48, [px + Math.cos(a) * d * 1.2, 0, pz + Math.sin(a) * d], [r(), r(), r()], [1.3, 0.7, 1]); }
  }
  anim.push((t) => glints.forEach((g, i) => { (g.material as THREE.MeshBasicMaterial).opacity = 0.06 + Math.sin(t * 0.8 + i) * 0.04; g.rotation.z = t * 0.03; }));
  // pohon kurma tersebar & semak kering di padang tandus
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = R + 16 + r() * 140, x = Math.cos(a) * d, z = Math.sin(a) * d; if (pondAt(x, z) > 0.2) continue; palm(L, x, gh(x, z, d) - 0.3, z, 6 + r() * 5, r); }
  for (let i = 0; i < 140; i++) { const a = r() * TAU, d = R + 8 + r() * 220, x = Math.cos(a) * d, z = Math.sin(a) * d; const y = gh(x, z, d); put(L, sph(0.5 + r() * 0.5, 5, 4), 0x5a4a30, [x, y + 0.2, z], Z, [1.3, 0.6, 1.3]); }
  // batu mesa di cakrawala
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + r() * 0.2, d = R + 330 + r() * 120, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 25 + r() * 45, w = 25 + r() * 40;
    put(L, cyl(w * 0.7, w, h, 9), i % 2 ? 0x5a4434 : 0x4a3a2e, [x, h / 2 - 2, z], [0, r() * TAU, 0]);
    put(L, cyl(w * 0.72, w * 0.7, 2, 9), 0x6a5240, [x, h - 1, z]);
  }
  // REVISI: oasis lebih rimbun — rumpun pakis & bunga di tepi air, batu basah, kilau kunang-kunang
  for (const p of ponds) {
    const px = Math.cos(p.a) * p.d, pz = Math.sin(p.a) * p.d;
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = p.r + 4.5 + r() * 2.5; put(L, sph(0.9 + r() * 0.8, 6, 4), r() < 0.5 ? 0x2e6a32 : 0x3f7d36, [px + Math.cos(a) * d * 1.2, 0.1, pz + Math.sin(a) * d], Z, [1.4, 0.7, 1.4]); }
    for (let i = 0; i < 14; i++) { const a = r() * TAU, d = p.r + 5 + r() * 3; put(L, sph(0.22, 5, 4), r() < 0.5 ? 0xf5f0e0 : 0xffd36a, [px + Math.cos(a) * d * 1.2, 0.9, pz + Math.sin(a) * d]); }
  }
  group.add(new THREE.Mesh(merge(L), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  // ---- langit malam: bintang, galaksi tipis, bulan sabit
  const sky = new THREE.Group(); group.add(sky);
  {
    const N = 3600, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const u = r(), v = r(), th = u * TAU, ph = Math.acos(1 - v * 0.95), rr = 900;
      // sebagian bintang memadat di pita galaksi
      const band = i % 3 === 0 ? (r() - 0.5) * 0.25 : 0;
      const t2 = band ? th : th, p2 = band ? Math.PI / 2 - 0.5 + band + Math.sin(th * 2) * 0.1 : ph;
      pos[i * 3] = Math.sin(p2) * Math.cos(t2) * rr; pos[i * 3 + 1] = Math.max(20, Math.cos(p2) * rr); pos[i * 3 + 2] = Math.sin(p2) * Math.sin(t2) * rr;
      const w = 0.7 + r() * 0.3, tint = r(); col[i * 3] = w * (tint < 0.2 ? 0.8 : 1); col[i * 3 + 1] = w * 0.95; col[i * 3 + 2] = w * (tint > 0.8 ? 0.8 : 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, fog: false }));
    stars.frustumCulled = false; sky.add(stars);
    const bg = g.clone(); bg.setDrawRange(0, 240);
    const big = new THREE.Points(bg, new THREE.PointsMaterial({ size: 3.6, sizeAttenuation: false, color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
    big.frustumCulled = false; sky.add(big);
    anim.push((t) => { (big.material as THREE.PointsMaterial).opacity = 0.6 + Math.sin(t * 2.3) * 0.3; sky.rotation.y = t * 0.002; });
  }
  // REVISI: DEBU PASIR BERTERBANGAN — titik pasir terbawa angin melintasi arena & helai debu lembut (satu Points, diperbarui ringan)
  {
    const N = 700, pos = new Float32Array(N * 3), seed = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const a = r() * TAU, d = Math.sqrt(r()) * (R + 30); seed[i * 3] = Math.cos(a) * d; seed[i * 3 + 1] = 0.1 + Math.pow(r(), 2) * 5; seed[i * 3 + 2] = Math.sin(a) * d; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xe8cc98, size: 0.12, transparent: true, opacity: 0.55, depthWrite: false }));
    dust.frustumCulled = false; group.add(dust);
    const veil = Array.from({ length: 10 }, (_, i) => { const s2 = glowSprite(0xd8b67e, 1, 0.1); s2.scale.set(26, 5, 1); s2.position.set(0, 1.5, 0); s2.userData["i"] = i; group.add(s2); return s2; });
    const W = (R + 30) * 2;
    let acc = 0;
    anim.push((t) => {
      acc++; if (acc % 2) return; // 30 Hz cukup untuk debu
      for (let i = 0; i < N; i++) {
        const sx = seed[i * 3]!, sy = seed[i * 3 + 1]!, sz = seed[i * 3 + 2]!, sp = 3 + (i % 7) * 0.6;
        let px = sx + t * sp; px = ((px + W / 2) % W + W) % W - W / 2;
        pos[i * 3] = px; pos[i * 3 + 1] = sy + Math.sin(t * 1.3 + i) * 0.25; pos[i * 3 + 2] = sz + Math.sin(t * 0.7 + i * 0.37) * 0.6;
      }
      g.getAttribute("position").needsUpdate = true;
      for (const v of veil) { const i = v.userData["i"] as number, u = ((t * 0.05 + i / veil.length) % 1); v.position.set(-R - 20 + u * (2 * R + 40), 1 + (i % 3) * 0.8, ((i * 37) % 60) - 30); v.material.opacity = Math.sin(u * Math.PI) * 0.12; }
    });
  }
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTexture(), transparent: true, depthWrite: false, fog: false }));
  moon.position.set(-190, 250, -600); moon.scale.setScalar(300); group.add(moon);
  const moonLight = new THREE.DirectionalLight(0xb8c8ff, 0.55); moonLight.position.set(-320, 330, -560); group.add(moonLight);
  return { group, update(t: number) { for (const f of anim) f(t); } };
}

export const OASIS_THEME = {
  skyBot: 0x2a3a6a, skyMid: 0x101a44, skyTop: 0x03061a, cloud: 0x2a3060, sun: 0xffe6a8, fog: 0x18204a,
  hemiSky: 0x8aa0e0, hemiGnd: 0x3a2e28, hemiInt: 1.15, dlCol: 0xc8d4ff, dlInt: 1.25,
  floor: 0xffffff, stone: 0x7a6a58, ruin: 0x9a8a70, rune1: 0x8affb0, rune2: 0xffd870, cry: 0x8affb0, cryEm: 0x1a5a3a,
  mote1: 0xbfd8ff, mote2: 0xffe8c0, fall: 0, stars: 1, eclipse: 0, voidHole: 0, grass: false,
} as const;