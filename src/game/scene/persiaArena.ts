// ZONA 4 PERSIA (Lantai 76-100) — gaya Low-Poly Anime Cel-Shaded HD.
// - "desert" (Lantai 76-99): Reruntuhan Gurun Persepolis — lantai batu pasir bermotif bintang Shamseh biru-emas,
//   tembok reruntuhan batu kapur, 4 gerbang lengkung (iwan), 4 mangkuk obor emas di tangga, palem, bukit pasir, debu melayang.
// - "palace" (Lantai 100): Istana Megah Persepolis Malam — lantai marmer Shamseh biru-emas-toska menyala + cincin Lapis Lazuli,
//   pilar raksasa berkepala banteng kembar, 6 anglo api biru, 2 obelisk, panggung singgasana utara bertirai merah,
//   lambang Faravahar, singa bersayap (lamassu), langit malam berbintang + galaksi + gerhana cincin emas.
import * as THREE from "three";
import { box, cone, cyl, glowSprite, mats, sph, tor, type V3 } from "./builders";

const PI = Math.PI, TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const LIME = 0xe8dcc0, LIME2 = 0xcbbd9c, GOLD = 0xe0b040, GOLD2 = 0xffd870, LAPIS = 0x1e3a8a, RED = 0x8a1420;

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
function put(list: THREE.BufferGeometry[], geo: THREE.BufferGeometry, color: number, p: V3, r: V3 = Z, s: V3 | number = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  geo.dispose();
  if (typeof s === "number") _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
  g.applyMatrix4(_m.compose(_v.set(p[0], p[1], p[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s));
  _c.set(color);
  const n = g.getAttribute("position").count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "color") g.deleteAttribute(k);
  list.push(g);
}
function merge(list: THREE.BufferGeometry[]) {
  let n = 0; for (const g of list) n += g.getAttribute("position").count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
  let o = 0;
  for (const g of list) {
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    P.set(g.getAttribute("position").array as Float32Array, o * 3); N.set(g.getAttribute("normal").array as Float32Array, o * 3); C.set(g.getAttribute("color").array as Float32Array, o * 3);
    o += g.getAttribute("position").count; g.dispose();
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.BufferAttribute(P, 3)); m.setAttribute("normal", new THREE.BufferAttribute(N, 3)); m.setAttribute("color", new THREE.BufferAttribute(C, 3));
  m.computeBoundingSphere();
  return m;
}

// ------------------------------------------------------------------ tekstur lantai Shamseh (2048)
function starPath(c: CanvasRenderingContext2D, cx: number, cy: number, n: number, r0: number, r1: number, rot = 0) {
  c.beginPath();
  for (let i = 0; i <= n * 2; i++) { const a = rot + (i / (n * 2)) * TAU, rr = i % 2 ? r1 : r0; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  c.closePath();
}
function floorTextures(palace: boolean) {
  const S = 2048, C = S / 2, r = rng(palace ? 1000 : 7600);
  const col = document.createElement("canvas"), glow = document.createElement("canvas");
  col.width = col.height = glow.width = glow.height = S;
  const c = col.getContext("2d")!, g = glow.getContext("2d")!;
  g.fillStyle = "#000"; g.fillRect(0, 0, S, S);
  // dasar: batu pasir (gurun) / marmer pasir (istana) — lempeng konsentris + nat
  c.fillStyle = palace ? "#7a6246" : "#8a6e48"; c.fillRect(0, 0, S, S);
  const base = palace ? [228, 204, 162] : [226, 196, 146];   // REVISI Cyrus: marmer batu pasir hangat (sesuai referensi senja)
  const rings = 14, rw = C / rings;
  for (let k = 3; k <= rings; k++) {
    const r0 = k * rw, n = Math.max(10, Math.round((TAU * r0) / (rw * 1.4))), off = r() * TAU;
    for (let i = 0; i < n; i++) {
      const a0 = off + (i / n) * TAU, a1 = off + ((i + 1) / n) * TAU, v = (r() - 0.5) * 22;
      c.fillStyle = `rgb(${base[0]! + v},${base[1]! + v},${base[2]! + v * 0.8})`;
      c.beginPath(); c.arc(C, C, r0 + rw - 3, a0 + 0.004, a1 - 0.004); c.arc(C, C, r0 + 3, a1 - 0.004, a0 + 0.004, true); c.closePath(); c.fill();
    }
  }
  // pita ukiran geometris (girih) di tengah radius
  const band = (rad: number, w: number, a: string, b: string, glowCol: string | null) => {
    c.lineWidth = w; c.strokeStyle = a; c.beginPath(); c.arc(C, C, rad, 0, TAU); c.stroke();
    const n = Math.round((TAU * rad) / (w * 1.6));
    for (let i = 0; i < n; i++) { const t = (i / n) * TAU; starPath(c, C + Math.cos(t) * rad, C + Math.sin(t) * rad, 4, w * 0.48, w * 0.2, t); c.fillStyle = b; c.fill(); if (glowCol) { starPath(g, C + Math.cos(t) * rad, C + Math.sin(t) * rad, 4, w * 0.45, w * 0.18, t); g.fillStyle = glowCol; g.fill(); } }
  };
  band(C * 0.9, 48, palace ? "#1e3a8a" : "#2a4a9a", palace ? "#e8c050" : "#e0b040", palace ? "#3a6aff" : null);
  band(C * 0.62, 30, palace ? "#2aa8a8" : "#c8a060", palace ? "#f0d070" : "#3a8a9a", palace ? "#40e0d0" : null);
  // Shamseh pusat: matahari 16 sinar + bintang 8 bertumpuk biru-emas
  c.fillStyle = palace ? "#132a6a" : "#c8b088"; c.beginPath(); c.arc(C, C, C * 0.46, 0, TAU); c.fill();
  starPath(c, C, C, 16, C * 0.44, C * 0.3); c.fillStyle = palace ? "#e8c050" : "#d8a838"; c.fill();
  starPath(c, C, C, 8, C * 0.33, C * 0.17, PI / 8); c.fillStyle = palace ? "#2aa8a8" : "#5aa0a8"; c.fill();
  starPath(c, C, C, 8, C * 0.25, C * 0.12); c.fillStyle = palace ? "#f4e2a0" : "#f0d070"; c.fill();
  c.fillStyle = palace ? "#1e3a8a" : "#1e3a8a"; c.beginPath(); c.arc(C, C, C * 0.08, 0, TAU); c.fill();
  c.lineWidth = 6; c.strokeStyle = "#f0d070"; for (const rr of [0.46, 0.335, 0.08]) { c.beginPath(); c.arc(C, C, C * rr, 0, TAU); c.stroke(); }
  if (palace) {
    g.lineWidth = 10; g.strokeStyle = "#e8b840";
    starPath(g, C, C, 16, C * 0.44, C * 0.3); g.stroke();
    starPath(g, C, C, 8, C * 0.33, C * 0.17, PI / 8); g.strokeStyle = "#40e0d0"; g.stroke();
    g.lineWidth = 14; g.strokeStyle = "#3a6aff"; g.beginPath(); g.arc(C, C, C * 0.97, 0, TAU); g.stroke();
    // cincin Lapis Lazuli tepi
    c.lineWidth = 46; c.strokeStyle = "#1e3a8a"; c.beginPath(); c.arc(C, C, C * 0.97, 0, TAU); c.stroke();
    c.lineWidth = 6; c.strokeStyle = "#f0d070"; for (const rr of [0.952, 0.99]) { c.beginPath(); c.arc(C, C, C * rr, 0, TAU); c.stroke(); }
  }
  // debu pasir, retak, keausan
  for (let i = 0; i < 26000; i++) { const v = r() < 0.5 ? 80 : 255; c.fillStyle = `rgba(${v},${v * 0.9},${v * 0.7},${0.05 + r() * 0.12})`; c.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
  if (!palace) for (let i = 0; i < 40; i++) { let x = r() * S, y = r() * S; c.strokeStyle = "rgba(90,64,36,0.45)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; c.lineTo(x, y); } c.stroke(); }
  if (!palace) for (let i = 0; i < 22; i++) { const x = r() * S, y = r() * S, rr = 40 + r() * 120; const gr = c.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, "rgba(240,210,150,0.45)"); gr.addColorStop(1, "rgba(240,210,150,0)"); c.fillStyle = gr; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  const tex = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  // REVISI HD: bintik mineral + bump map (relief nat & ukiran) agar setara arena Tiongkok
  for (let i = 0; i < 22000; i++) { const v = r() < 0.5 ? 70 + r() * 40 : 200 + r() * 40; c.fillStyle = `rgba(${v},${v * 0.95},${v * 0.85},${0.12 + r() * 0.2})`; c.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
  const bump = document.createElement("canvas"); bump.width = bump.height = S;
  const bc = bump.getContext("2d")!; bc.filter = "grayscale(1) contrast(1.8) blur(1px)"; bc.drawImage(col, 0, 0); bc.filter = "none";
  const bt = new THREE.CanvasTexture(bump); bt.anisotropy = 8;
  return { map: tex(col), glow: tex(glow), bump: bt };
}
function flameTexture(core: string, edge: string) {
  const cv = document.createElement("canvas"); cv.width = 64; cv.height = 128;
  const c = cv.getContext("2d")!;
  const gr = c.createRadialGradient(32, 96, 2, 32, 80, 60); gr.addColorStop(0, core); gr.addColorStop(0.35, edge); gr.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = gr; c.beginPath(); c.moveTo(32, 2); c.bezierCurveTo(60, 50, 62, 110, 32, 126); c.bezierCurveTo(2, 110, 4, 50, 32, 2); c.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function dustTexture() {
  const cv = document.createElement("canvas"); cv.width = cv.height = 32; const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, "rgba(255,240,210,1)"); g.addColorStop(1, "rgba(255,240,210,0)");
  c.fillStyle = g; c.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(cv);
}
function curtainTexture() {
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 256; const c = cv.getContext("2d")!;
  c.fillStyle = "#6a0e18"; c.fillRect(0, 0, 128, 256);
  for (let x = 0; x < 128; x += 16) { const g = c.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, "rgba(0,0,0,0.35)"); g.addColorStop(0.5, "rgba(255,80,80,0.12)"); g.addColorStop(1, "rgba(0,0,0,0.35)"); c.fillStyle = g; c.fillRect(x, 0, 16, 256); }
  c.fillStyle = "#e0b040"; c.fillRect(0, 0, 128, 10); c.fillRect(0, 236, 128, 20);
  for (let x = 4; x < 128; x += 12) { c.beginPath(); c.moveTo(x, 236); c.lineTo(x + 6, 226); c.lineTo(x + 12, 236); c.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function eclipseTexture() {
  const S = 512, cv = document.createElement("canvas"); cv.width = cv.height = S; const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(S / 2, S / 2, S * 0.17, S / 2, S / 2, S / 2);
  g.addColorStop(0, "rgba(255,240,180,1)"); g.addColorStop(0.08, "rgba(255,200,90,0.9)"); g.addColorStop(0.3, "rgba(255,150,40,0.35)"); g.addColorStop(1, "rgba(255,120,20,0)");
  c.fillStyle = g; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; c.strokeStyle = `rgba(255,220,140,${0.15 + (i % 3) * 0.08})`; c.lineWidth = 2; c.beginPath(); c.moveTo(S / 2 + Math.cos(a) * S * 0.18, S / 2 + Math.sin(a) * S * 0.18); c.lineTo(S / 2 + Math.cos(a) * S * (0.32 + (i % 4) * 0.04), S / 2 + Math.sin(a) * S * (0.32 + (i % 4) * 0.04)); c.stroke(); }
  c.fillStyle = "#07061a"; c.beginPath(); c.arc(S / 2, S / 2, S * 0.165, 0, TAU); c.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function galaxyTexture() {
  const W = 1024, H = 256, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d")!, r = rng(42);
  for (let i = 0; i < 90; i++) { const x = r() * W, y = H / 2 + (r() - 0.5) * H * 0.4, rr = 30 + r() * 80; const g = c.createRadialGradient(x, y, 0, x, y, rr); const hue = r() < 0.5 ? "120,90,220" : "60,120,230"; g.addColorStop(0, `rgba(${hue},0.22)`); g.addColorStop(1, `rgba(${hue},0)`); c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 2600; i++) { const y = H / 2 + (r() + r() + r() - 1.5) * H * 0.35; c.fillStyle = `rgba(255,255,255,${r() * 0.8})`; c.fillRect(r() * W, y, 1 + r() * 1.5, 1 + r() * 1.5); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ------------------------------------------------------------------ elemen arsitektur
/** Gerbang lengkung Persia (iwan): dua pilar, lengkung runcing, panel ubin biru, menghadap pusat. */
function iwan(L: THREE.BufferGeometry[], G: THREE.BufferGeometry[], x: number, z: number, ry: number, w = 3.4, h = 6.5, broken = false) {
  const c = Math.cos(ry), s = Math.sin(ry), P = (lx: number, ly: number, lz: number): V3 => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
  for (const sx of [-1, 1]) {
    put(L, box(1.6, h, 1.8), LIME, P(sx * (w + 0.8), h / 2, 0), [0, ry, 0]);
    put(L, box(0.5, h * 0.8, 0.12), LAPIS, P(sx * (w + 0.8), h * 0.45, 0.95), [0, ry, 0]);
    put(L, box(0.3, h * 0.7, 0.14), GOLD, P(sx * (w + 0.8), h * 0.45, 0.97), [0, ry, 0], [1, 1, 0.5]);
    put(L, box(2.0, 0.5, 2.2), LIME2, P(sx * (w + 0.8), 0.25, 0), [0, ry, 0]);
  }
  // lengkung runcing (2 busur torus bertemu di puncak)
  const arcR = w * 1.15;
  for (const sx of [-1, 1]) put(L, tor(arcR, 0.45, PI * 0.42, 12), LIME, P(sx * (arcR - w), h, 0), [0, ry, sx > 0 ? PI * 0.58 : 0]);
  if (!broken) {
    put(L, box(w * 2 + 3.2, 2.4, 1.8), LIME2, P(0, h + 2.0, 0), [0, ry, 0]);
    put(L, box(w * 2 + 2.4, 1.4, 0.12), LAPIS, P(0, h + 2.0, 0.95), [0, ry, 0]);
    for (let i = 0; i < 7; i++) put(L, cone(0.35, 0.7, 4), GOLD, P(-w - 1 + i * ((w * 2 + 2) / 6), h + 3.5, 0), [0, ry + PI / 4, 0]);
    put(G, sph(0.3, 8, 6), GOLD2, P(0, h + 2.0, 1.05));
  } else {
    put(L, box(w + 1, 1.6, 1.8), LIME2, P(-w * 0.5 - 0.6, h + 1.6, 0), [0, ry, 0.12]);
    put(L, box(1.4, 0.8, 1.2), LIME2, P(w * 0.6, 0.4, 2.2), [0.3, ry + 0.5, 0.2]);
  }
}
function palm(L: THREE.BufferGeometry[], x: number, z: number, h: number, r: () => number) {
  const lean = (r() - 0.5) * 0.35, la = r() * TAU;
  let px = x, pz = z, py = 0;
  const segs = 7;
  for (let i = 0; i < segs; i++) {
    const sh = h / segs, rad = 0.38 - i * 0.03;
    px += Math.cos(la) * lean * sh * 0.5; pz += Math.sin(la) * lean * sh * 0.5;
    put(L, cyl(rad * 0.9, rad, sh, 7), i % 2 ? 0x8a6a42 : 0x7a5a36, [px, py + sh / 2, pz], [Math.sin(la) * lean, 0, -Math.cos(la) * lean]);
    py += sh;
  }
  put(L, sph(0.55, 8, 6), 0x6a4a2a, [px, py, pz]);
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * TAU + r() * 0.3;
    for (let j = 0; j < 4; j++) {
      const d = 0.6 + j * 0.95, droop = -0.12 - j * j * 0.16;
      put(L, box(0.95 - j * 0.15, 0.06, 1.1), j % 2 ? 0x3a7a2a : 0x2e6a24, [px + Math.cos(a) * d, py + droop, pz + Math.sin(a) * d], [0, -a, 0.15 + j * 0.25]);
    }
  }
  for (let k = 0; k < 4; k++) put(L, sph(0.16, 6, 5), 0x6a3a1a, [px + Math.cos(k * 1.6) * 0.4, py - 0.35, pz + Math.sin(k * 1.6) * 0.4]);
}
/** Mangkuk obor emas berkaki tiga dengan api (oranye / biru). */
function brazier(L: THREE.BufferGeometry[], G: THREE.BufferGeometry[], x: number, z: number, s: number, blue: boolean, y = 0) {
  put(L, cyl(0.9 * s, 1.1 * s, 0.5 * s, 12), LIME2, [x, y + 0.25 * s, z]);
  put(L, cyl(0.22 * s, 0.32 * s, 2.2 * s, 10), GOLD, [x, y + 1.5 * s, z]);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; put(L, box(0.12 * s, 1.6 * s, 0.12 * s), GOLD, [x + Math.cos(a) * 0.5 * s, y + 1.2 * s, z + Math.sin(a) * 0.5 * s], [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]); }
  put(L, sph(1.0 * s, 14, 8), GOLD, [x, y + 2.9 * s, z], Z, [1, 0.45, 1]);
  put(L, tor(1.0 * s, 0.1 * s, TAU, 18), GOLD2, [x, y + 3.1 * s, z], [PI / 2, 0, 0]);
  put(G, sph(0.8 * s, 10, 6), blue ? 0x60c8ff : 0xffa030, [x, y + 3.15 * s, z], Z, [1, 0.35, 1]);
}
/** Pilar Persepolis berkepala banteng kembar. */
function bullColumn(L: THREE.BufferGeometry[], x: number, z: number, h: number, ry: number, broken = 0) {
  const top = broken ? h * broken : h;
  put(L, cyl(1.5, 1.7, 0.8, 16), LIME2, [x, 0.4, z]);
  put(L, cyl(1.2, 1.5, 0.9, 16), LIME, [x, 1.15, z], Z, [1, 1, 1]);
  put(L, cyl(0.85, 0.95, top - 1.6, 16), LIME, [x, 1.6 + (top - 1.6) / 2, z]);
  for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; put(L, box(0.1, top - 2.2, 0.12), LIME2, [x + Math.cos(a) * 0.88, 1.6 + (top - 1.6) / 2, z + Math.sin(a) * 0.88], [0, -a, 0]); }
  if (broken) { put(L, cyl(0.85, 0.8, 0.6, 9), LIME2, [x, top + 0.1, z], [0.15, 0, 0.1]); return; }
  put(L, cyl(1.1, 0.85, 1.4, 14), LIME, [x, h + 0.7, z]);
  for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; put(L, sph(0.42, 7, 5), LIME2, [x + Math.cos(a) * 1.0, h + 1.2, z + Math.sin(a) * 1.0], Z, [0.6, 1.4, 0.6]); }
  const c = Math.cos(ry), s = Math.sin(ry), P = (lx: number, ly: number, lz: number): V3 => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
  for (const sx of [-1, 1]) {
    put(L, box(1.6, 1.5, 1.4), 0xd8c8a4, P(sx * 1.1, h + 2.3, 0), [0, ry, 0]);
    put(L, box(0.9, 1.1, 1.0), 0xd8c8a4, P(sx * 2.1, h + 2.2, 0), [0, ry, 0]);
    put(L, box(0.6, 0.6, 0.7), 0xc8b894, P(sx * 2.7, h + 1.9, 0), [0, ry, 0]);
    put(L, cone(0.14, 0.9, 6), GOLD, P(sx * 2.2, h + 3.0, 0.35), [0.3, ry, sx * -0.7]);
    put(L, cone(0.14, 0.9, 6), GOLD, P(sx * 2.2, h + 3.0, -0.35), [-0.3, ry, sx * -0.7]);
    for (const lz of [-0.4, 0.4]) put(L, box(0.3, 0.9, 0.3), 0xc8b894, P(sx * 1.9, h + 1.3, lz), [0, ry, 0]);
  }
  put(L, box(5.8, 0.5, 1.8), LIME2, P(0, h + 3.25, 0), [0, ry, 0]);
}
/** Singa bersayap penjaga (lamassu-singa) duduk menghadap depan. */
function wingedLion(L: THREE.BufferGeometry[], x: number, y: number, z: number, s: number, ry: number) {
  const c = Math.cos(ry), sn = Math.sin(ry), P = (lx: number, ly: number, lz: number): V3 => [x + (lx * c + lz * sn) * s, y + ly * s, z + (-lx * sn + lz * c) * s];
  put(L, box(2.2 * s, 1.2 * s, 3.2 * s), LIME2, P(0, 0.6, 0), [0, ry, 0]);
  put(L, sph(1.0, 12, 8), 0xd8b870, P(0, 2.0, -0.4), [0, ry, 0], [0.9 * s, 0.85 * s, 1.5 * s]);
  put(L, sph(0.9, 12, 8), 0xd8b870, P(0, 2.7, 0.8), [0, ry, 0], [1.0 * s, 1.0 * s, 0.9 * s]);
  put(L, sph(1.0, 12, 8), 0xb88a40, P(0, 3.1, 0.8), [0, ry, 0], [1.2 * s, 1.1 * s, 1.0 * s]);
  put(L, sph(0.6, 10, 8), 0xd8b870, P(0, 3.6, 1.4), [0, ry, 0], [1 * s, 0.95 * s, 1.1 * s]);
  put(L, box(0.5 * s, 0.25 * s, 0.4 * s), 0xc8a060, P(0, 3.45, 1.95), [0, ry, 0]);
  for (const sx of [-1, 1]) {
    put(L, cyl(0.22 * s, 0.26 * s, 1.6 * s, 7), 0xd8b870, P(sx * 0.45, 1.9, 1.3));
    put(L, sph(0.3 * s, 7, 5), 0xd8b870, P(sx * 0.45, 1.25, 1.5));
    put(L, sph(0.4 * s, 7, 5), 0xd8b870, P(sx * 0.6, 1.5, -1.2), Z, [1, 1.2, 1.4]);
    put(L, sph(0.08 * s, 6, 4), 0x1a1020, P(sx * 0.22, 3.75, 1.9));
    for (let k = 0; k < 6; k++) put(L, box(0.18 * s, (2.2 - k * 0.25) * s, 0.5 * s), k % 2 ? GOLD : 0xc8a050, P(sx * (0.7 + k * 0.05), 3.0 + k * 0.32, -0.4 - k * 0.42), [0, ry, sx * (0.9 + k * 0.08)]);
  }
}
/** Lambang Faravahar bersayap (glow emas). */
function faravahar(G: THREE.BufferGeometry[], L: THREE.BufferGeometry[], x: number, y: number, z: number, s: number) {
  put(G, tor(0.9 * s, 0.14 * s, TAU, 24), GOLD2, [x, y, z]);
  put(L, sph(0.36 * s, 10, 8), GOLD, [x, y + 0.9 * s, z + 0.1]);
  put(L, cyl(0.32 * s, 0.5 * s, 1.1 * s, 10), GOLD, [x, y + 0.3 * s, z + 0.1]);
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) put(G, box((3.6 - k * 0.6) * s, 0.24 * s, 0.1), k % 2 ? GOLD : GOLD2, [x + sx * (1.0 + (3.6 - k * 0.6) * s * 0.5 - 0.3), y - k * 0.28 * s, z], [0, 0, sx * -0.08 * k]);
  for (let k = 0; k < 3; k++) put(G, box((1.6 - k * 0.4) * s, 0.24 * s, 0.1), GOLD2, [x, y - 1.0 * s - k * 0.28 * s, z]);
}

// ------------------------------------------------------------------ export

/** REVISI HD: pegunungan gurun ALAMI (bukan kerucut) — punggungan memanjang terkikis angin, lapisan strata batu pasir,
 *  kaki gunung landai tertimbun pasir. stretch = memanjang searah garis singgung, rot = arah bentang. */
function desertRange(L: THREE.BufferGeometry[], x: number, y0: number, z: number, rad: number, h: number, seed: number, stretch = 2, rot = 0) {
  const rings = 22, segs = 64, r = rng(seed * 131 + 7), ph = [r() * TAU, r() * TAU, r() * TAU, r() * TAU];
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const STR = [new THREE.Color(0xc89a64), new THREE.Color(0xb07c4c), new THREE.Color(0xd8ac74), new THREE.Color(0x9a6a44), new THREE.Color(0xe2bc86)];
  const sand = new THREE.Color(0xe8c890), cc = new THREE.Color();
  const cr = Math.cos(rot), sr = Math.sin(rot);
  for (let i = 0; i <= rings; i++) {
    const u = i / rings;
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * TAU;
      const ridge = 0.45 * Math.abs(Math.sin(a * 4 + ph[0]! + u * 3)) + 0.35 * Math.abs(Math.sin(a * 9 + ph[1]! - u * 4)) + 0.2 * Math.abs(Math.sin(a * 19 + ph[2]!));
      const peak = 1 + 0.35 * Math.sin(a * 2 + ph[3]!) * (1 - u);
      let hh = h * (Math.pow(1 - u, 1.25) * 0.45 + Math.pow(1 - u * u, 2) * 0.55) * (0.7 + 0.45 * ridge * (0.3 + u)) * peak;
      hh = Math.round(hh / (h * 0.07)) * (h * 0.07) * 0.35 + hh * 0.65;   // teras-teras erosi (mesa kecil)
      const lx = Math.cos(a) * rad * u * stretch * (1 + 0.1 * Math.sin(a * 3 + ph[1]!)), lz = Math.sin(a) * rad * u * (1 + 0.12 * Math.sin(a * 5 + ph[2]!));
      pos.push(x + lx * cr - lz * sr, y0 + hh - u * u * 3, z + lx * sr + lz * cr);
      const band = Math.floor((hh / h) * 9 + Math.sin(a * 2 + ph[0]!) * 0.6);
      cc.copy(STR[((band % STR.length) + STR.length) % STR.length]!);
      if (u > 0.72) cc.lerp(sand, (u - 0.72) / 0.28);
      if (ridge < 0.25 && u < 0.7) cc.multiplyScalar(0.82);
      const v = 0.9 + r() * 0.1; col.push(cc.r * v, cc.g * v, cc.b * v);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) { const a = i * (segs + 1) + j, b = a + segs + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const ng = g.toNonIndexed(); ng.computeVertexNormals();
  const cs = new Float32Array(ng.getAttribute("position").count * 3); const ii = idx; for (let k = 0; k < ii.length; k++) { const v = ii[k]!; cs[k * 3] = col[v * 3]!; cs[k * 3 + 1] = col[v * 3 + 1]!; cs[k * 3 + 2] = col[v * 3 + 2]!; }
  ng.setAttribute("color", new THREE.BufferAttribute(cs, 3)); g.dispose();
  L.push(ng);
}

export interface PersiaScene { group: THREE.Group; update: (t: number, dt: number) => void }

export function createPersiaArena(radius: number, mode: "desert" | "palace"): PersiaScene {
  const R = radius, palace = mode === "palace";
  const group = new THREE.Group(); group.name = palace ? "persepolis-palace-100" : "persia-desert-ruins";
  const r = rng(palace ? 10001 : 7601);
  const m = mats();
  const toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: m.grad, side: THREE.DoubleSide });
  const L: THREE.BufferGeometry[] = [], G: THREE.BufferGeometry[] = [];
  const anim: ((t: number, dt: number) => void)[] = [];

  // ---------- lantai arena (Shamseh)
  const ft = floorTextures(palace);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 1.2, 128), new THREE.MeshPhongMaterial({ map: ft.map, bumpMap: ft.bump, bumpScale: 1.6, shininess: palace ? 40 : 6, specular: new THREE.Color(palace ? 0x2a2a3a : 0x111111), emissive: 0xffffff, emissiveMap: ft.glow, emissiveIntensity: palace ? 0.9 : 0 }));
  floor.rotation.x = -PI / 2; floor.position.y = 0.003; group.add(floor);
  put(L, new THREE.LatheGeometry([new THREE.Vector2(R + 1.15, 0), new THREE.Vector2(R + 1.2, 0.3), new THREE.Vector2(R + 1.7, 0.36), new THREE.Vector2(R + 2.6, 0.3), new THREE.Vector2(R + 2.7, -0.6)], 128), palace ? 0xd8ccb4 : LIME2, Z);
  if (palace) {
    const ringG = new THREE.Mesh(new THREE.RingGeometry(R + 1.25, R + 1.55, 128), new THREE.MeshBasicMaterial({ color: 0x4a7aff, transparent: true, opacity: 0.85 }));
    ringG.rotation.x = -PI / 2; ringG.position.y = 0.37; group.add(ringG);
    anim.push((t) => { (ringG.material as THREE.MeshBasicMaterial).opacity = 0.6 + Math.sin(t * 1.4) * 0.25; (floor.material as THREE.MeshPhongMaterial).emissiveIntensity = 0.75 + Math.sin(t * 1.1) * 0.2; });
  }
  // tangga 4 penjuru turun ke halaman luar
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + PI / 4, ca = Math.cos(a), sa = Math.sin(a);
    for (let s = 0; s < 3; s++) put(L, box(7, 0.3, 1.0), palace ? 0xd8ccb4 : LIME, [ca * (R + 3.2 + s), 0.15 - s * 0.3, sa * (R + 3.2 + s)], [0, -a + PI / 2, 0]);
  }

  // ---------- tanah luar: REVISI — gurun bukit pasir bergelombang untuk 76-99 DAN Istana 100
  // (istana: halaman batu datar sampai R+58, lalu padang pasir & bukit — dulu cuma dataran polos).
  const yard = R + 58;
  const groundH = (x: number, z: number, d: number) => {
    const start = palace ? yard : R + 10;
    const u = Math.max(0, d - start) / 60;
    // REVISI v5: tambah punggung bukit pasir BERUJUNG TAJAM (barchan) — lebih mirip gurun asli, bukan gelombang mulus
    const crest = Math.pow(1 - Math.abs(Math.sin(x * 0.021 + z * 0.009 + Math.sin(z * 0.012) * 1.6)), 2.2) * 9;
    return -0.6 + Math.min(1, u) * (Math.sin(x * 0.05 + Math.sin(z * 0.03) * 2) * 4 + Math.sin(z * 0.07 + x * 0.02) * 3 + 4 + crest) * Math.min(1, u * 1.4) + Math.max(0, d - start - 110) * 0.12;
  };
  {
    const outer = R + 300, seg = 192, rings = 40, pos: number[] = [], col: number[] = [];
    const P = (a: number, j: number) => { const d = R + 2.6 + (outer - R - 2.6) * Math.pow(j / rings, 1.6); const x = Math.cos(a) * d, z = Math.sin(a) * d; return [x, groundH(x, z, d), z, d] as const; };
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
      const q = [P(a0, j), P(a1, j), P(a1, j + 1), P(a0, j), P(a1, j + 1), P(a0, j + 1)];
      for (const v of q) {
        pos.push(v[0], v[1], v[2]);
        if (palace && v[3] < yard + 2) { const t = 0.75 + ((Math.floor(v[0] / 4) + Math.floor(v[2] / 4)) & 1) * 0.08; col.push(0.8 * t, 0.66 * t, 0.5 * t); }
        else { const t = 0.8 + Math.sin(v[0] * 0.3 + v[2] * 0.2) * 0.04 + Math.sin(v[0] * 1.3 + v[2] * 0.7) * 0.025 + v[1] * 0.016, warm = Math.min(1, Math.max(0, v[1] / 14)); col.push((0.9 + warm * 0.06) * t, (0.72 + warm * 0.05) * t, (0.48 - warm * 0.04) * t); }   // REVISI v5: riak angin + puncak lebih terang
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    group.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
  }
  // ---------- REVISI HD pemandangan gurun malam (76-100): pegunungan batu berlapis, oase bercahaya bulan,
  // kafilah unta berlentera di punggung bukit, kota Persia berlampu di kejauhan, menara api & bulan purnama.
  {
    const onG = (a: number, d: number) => { const x = Math.cos(a) * d, z = Math.sin(a) * d; return [x, groundH(x, z, d), z] as const; };
    // REVISI HD: pegunungan gurun alami dua lapis — punggungan memanjang berstrata, terkikis angin (dulu kerucut lancip yang aneh)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + r() * 0.12, d = R + 240 + (i % 2) * 55 + r() * 20, [x, y, z] = onG(a, d);
      desertRange(L, x, y - 4, z, 26 + r() * 14, 34 + r() * 40 + (i % 2) * 18, i + 1, 2.2 + r() * 0.8, a + PI / 2);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.3 + r() * 0.1, d = R + 175 + r() * 25, [x, y, z] = onG(a, d);
      if ([PI * 0.62, PI * 0.95, PI * 1.05].some((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.2)) continue;
      desertRange(L, x, y - 3, z, 14 + r() * 8, 14 + r() * 14, 40 + i, 1.6 + r() * 0.8, a + PI / 2);
    }
    // oase: kolam + palem + batu (sisi timur)
    {
      const a = palace ? 0.15 : -0.35, d = palace ? yard + 30 : R + 46, [ox, oy, oz] = onG(a, d);
      const water = new THREE.Mesh(new THREE.CircleGeometry(13, 40), new THREE.MeshStandardMaterial({ color: 0x1d3c6a, roughness: 0.15, metalness: 0.4, emissive: 0x0c1c3a, emissiveIntensity: 0.8 }));
      water.rotation.x = -PI / 2; water.position.set(ox, oy + 0.35, oz); group.add(water);
      put(L, new THREE.TorusGeometry(13.3, 0.9, 6, 40), 0xb89a6a, [ox, oy + 0.2, oz], [PI / 2, 0, 0]);
      for (let k = 0; k < 11; k++) { const b = (k / 11) * TAU + r() * 0.3, dd = 15 + r() * 4; palm(L, ox + Math.cos(b) * dd, oz + Math.sin(b) * dd, 6 + r() * 5, r); }
      for (let k = 0; k < 8; k++) { const b = r() * TAU; put(L, new THREE.DodecahedronGeometry(1, 0), 0x8a7458, [ox + Math.cos(b) * 14.5, oy + 0.3, oz + Math.sin(b) * 14.5], [r() * 3, r() * 3, 0], [1.4, 0.7, 1.1]); }
      const shine = glowSprite(0xbcd4ff, 14, 0.35); shine.position.set(ox, oy + 0.8, oz); group.add(shine);
    }
    // kafilah unta di punggung bukit (siluet + lentera)
    for (let k = 0; k < 8; k++) {
      const a = PI * 0.62 + k * 0.035, d = R + 150, [x, y, z] = onG(a, d), ry = -a;
      const c = Math.cos(ry), sn = Math.sin(ry), P2 = (lx: number, ly: number, lz: number): V3 => [x + lx * c + lz * sn, y + ly, z - lx * sn + lz * c];
      const CAM = 0x5a4632;
      put(L, sph(1.1, 7, 5), CAM, P2(0, 2.4, 0), [0, ry, 0], [1.6, 0.8, 0.9]);
      put(L, sph(0.7, 6, 4), CAM, P2(0, 3.2, 0), [0, ry, 0]);
      put(L, cyl(0.25, 0.35, 1.8, 5), CAM, P2(1.7, 3.0, 0), [0, ry, -0.7]);
      put(L, box(0.8, 0.4, 0.4), CAM, P2(2.4, 3.8, 0), [0, ry, 0]);
      for (const lx of [-0.9, 0.9]) for (const lz of [-0.4, 0.4]) put(L, cyl(0.12, 0.1, 2, 4), CAM, P2(lx, 1, lz));
      if (k % 2 === 0) put(L, box(1.4, 0.8, 1.6), 0x8a2a2a, P2(0, 3.6, 0), [0, ry, 0]);
      if (k % 3 === 0) { put(G, sph(0.25, 6, 4), 0xffb050, P2(1.2, 3.6, 0.6)); const gl = glowSprite(0xffa040, 4, 0.6); gl.position.set(...P2(1.2, 3.6, 0.6)); group.add(gl); }
    }
    // kota Persia berlampu di kejauhan (barat daya) + menara api zoroaster
    for (let i = 0; i < 46; i++) {
      const a = PI * 0.95 + (r() - 0.5) * 0.5, d = R + 175 + r() * 50, [x, y, z] = onG(a, d), w = 4 + r() * 6, hh = 3 + r() * 7;
      put(L, box(w, hh, w * (0.7 + r() * 0.5)), r() < 0.5 ? 0xb8a07a : 0x9a8462, [x, y + hh / 2 - 0.5, z], [0, -a, 0]);
      if (i % 2 === 0) put(G, box(0.8, 0.9, 0.1), 0xffc060, [x + Math.cos(a) * -w * 0.52, y + hh * 0.55, z + Math.sin(a) * -w * 0.52], [0, -a + PI / 2, 0]);
      if (i % 9 === 0) { put(L, cyl(1.6, 2.2, 14, 8), 0xc8b088, [x + 6, y + 6.5, z]); put(L, sph(2.2, 10, 6), 0x2a6a8a, [x + 6, y + 14, z], Z, [1, 1.2, 1]); }
    }
    for (const a of [PI * 0.9, PI * 1.05]) { const [x, y, z] = onG(a, R + 165); put(L, cyl(2.6, 3.4, 18, 8), 0xa89070, [x, y + 9, z]); put(G, cone(2, 5, 7), 0xff9a30, [x, y + 20.5, z]); const gl = glowSprite(0xff8a28, 22, 0.55); gl.position.set(x, y + 21, z); group.add(gl); anim.push((t) => { gl.material.opacity = 0.45 + Math.sin(t * 7 + a) * 0.1; }); }
    // bulan purnama + halo (76-99; istana 100 memakai gerhana)
    if (!palace) {
      const moon = glowSprite(0xf2f4ff, 70, 0.95); moon.material.fog = false; moon.position.set(-120, 170, -360); group.add(moon);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(16, 40), new THREE.MeshBasicMaterial({ color: 0xf6f2e4, fog: false }));
      disc.position.set(-120, 170, -362); disc.lookAt(0, 0, 0); group.add(disc);
    }
  }

  if (!palace) {
    // ---------- REVISI 76-99: tembok reruntuhan batu kapur + 4 gerbang iwan + 4 mangkuk obor emas
    const WR = R + 6.5;
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU, gate = Math.abs(Math.sin((a - PI / 4) * 2)) < 0.16;
      if (gate) continue;
      const hgt = 2.2 + Math.abs(Math.sin(i * 2.7)) * 3.6 + (i % 5 === 0 ? 2 : 0);
      if (i % 7 === 3) { put(L, box(1.6, 0.8, 1.2), LIME2, [Math.cos(a) * (WR - 1.5), 0.3, Math.sin(a) * (WR - 1.5)], [0.2, -a, 0.4]); continue; }
      const seg = (TAU * WR) / 40 + 0.2;
      put(L, box(seg, hgt, 1.4), i % 2 ? LIME : LIME2, [Math.cos(a) * WR, hgt / 2 - 0.4, Math.sin(a) * WR], [0, -a + PI / 2, 0]);
      for (let k = 0; k < 2; k++) put(L, box(seg * 0.42, 0.5, 1.5), LIME2, [Math.cos(a + (k - 0.5) * 0.06) * WR, hgt - 0.2 + k * 0.2, Math.sin(a + (k - 0.5) * 0.06) * WR], [0, -a + PI / 2, (r() - 0.5) * 0.2]);
      if (i % 4 === 1) put(L, box(seg * 0.6, 0.6, 0.12), LAPIS, [Math.cos(a) * (WR - 0.72), hgt * 0.55, Math.sin(a) * (WR - 0.72)], [0, -a + PI / 2, 0]);
    }
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + PI / 4, ca = Math.cos(a), sa = Math.sin(a);
      iwan(L, G, ca * WR, sa * WR, Math.atan2(-ca, -sa), 3.4, 6.5, k === 3);
      for (const sx of [-1, 1]) {
        const bx = ca * (R + 2.2) - sa * sx * 4.6, bz = sa * (R + 2.2) + ca * sx * 4.6;
        if (sx > 0) brazier(L, G, bx, bz, 0.8, false);
      }
    }
    // tiang patah & balok berserakan
    for (let i = 0; i < 18; i++) { const a = r() * TAU, d = R + 12 + r() * 34; bullColumn(L, Math.cos(a) * d, Math.sin(a) * d, 9, 0, 0.25 + r() * 0.5); if (i % 2) put(L, cyl(0.85, 0.85, 2.4, 10), LIME2, [Math.cos(a) * d + 2.5, 0.2, Math.sin(a) * d + 1.5], [PI / 2, r() * TAU, 0]); }
    // teras Persepolis jauh (utara) dengan deretan pilar tinggi
    {
      const PZ = -(R + 70);
      put(L, box(90, 6, 36), LIME2, [0, 3, PZ]);
      for (let s = 0; s < 10; s++) put(L, box(16, 0.6, 1.2), LIME, [0, 0.3 + s * 0.6, PZ + 18 + 6 - s * 0.6]);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) bullColumn(L, -35 + i * 10, PZ - 6 + j * 10, 14, 0, (i + j) % 3 === 0 ? 0.45 : 0);
      for (let i = 0; i < 10; i++) put(L, box(4, 2.2, 0.4), LIME, [-40 + i * 9, 7.1, PZ + 18], Z);
    }
    // palem
    for (let i = 0; i < 30; i++) { const a = r() * TAU, d = R + 10 + r() * 60; if (Math.sin(a) < -0.6 && d > R + 40) continue; palm(L, Math.cos(a) * d, Math.sin(a) * d, 6 + r() * 4, r); }
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + PI / 4; for (const sx of [-1, 1]) palm(L, Math.cos(a) * (R + 9) - Math.sin(a) * sx * 7, Math.sin(a) * (R + 9) + Math.cos(a) * sx * 7, 7.5, r); }
  } else {
    // ---------- REVISI 100: Istana Megah Persepolis malam
    const CR = R + 7;
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU + PI / 20; if (Math.sin(a) < -0.86) continue;    // sisi utara untuk singgasana
      bullColumn(L, Math.cos(a) * CR, Math.sin(a) * CR, 15, Math.atan2(Math.cos(a), Math.sin(a)) + PI / 2);
    }
    for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; if (Math.sin(a) < -0.8) continue; bullColumn(L, Math.cos(a) * (CR + 12), Math.sin(a) * (CR + 12), 19, Math.atan2(Math.cos(a), Math.sin(a)) + PI / 2); }
    // REVISI (sesuai referensi): lengkung monumental menghubungkan pilar luar + balok entablatur bergaris ubin biru-emas
    for (let i = 0; i < 28; i++) {
      const a0 = (i / 28) * TAU, a1 = ((i + 1) / 28) * TAU; if (Math.sin(a0) < -0.8 || Math.sin(a1) < -0.8) continue;
      const am = (a0 + a1) / 2, rr = CR + 12, half = rr * Math.sin(PI / 28), cx = Math.cos(am) * rr * Math.cos(PI / 28), cz = Math.sin(am) * rr * Math.cos(PI / 28), ry = -am + PI / 2;
      put(L, tor(half, 0.55, PI, 16), 0xd8b888, [cx, 21.2, cz], [0, ry, 0]);
      put(L, box(half * 2 + 1.6, 1.4, 1.6), 0xd0b080, [cx, 21.2 + half + 0.4, cz], [0, ry, 0]);
      put(L, box(half * 2 + 1.6, 0.45, 1.7), LAPIS, [cx, 21.2 + half - 0.1, cz], [0, ry, 0]);
      put(L, box(half * 2 + 1.7, 0.18, 1.75), GOLD, [cx, 21.2 + half + 1.15, cz], [0, ry, 0]);
      for (let k = 0; k < 3; k++) put(L, box(0.9, 0.9, 0.5), GOLD, [cx + Math.cos(ry) * (k - 1) * half * 0.6, 21.2 + half + 1.6, cz - Math.sin(ry) * (k - 1) * half * 0.6], [0, ry, PI / 4]);
    }
    // 6 anglo api suci biru
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + PI / 6; brazier(L, G, Math.cos(a) * (R + 3.4), Math.sin(a) * (R + 3.4), 1.0, false); }   // REVISI: api jingga hangat seperti referensi
    // 2 obelisk tinggi
    for (const sx of [-1, 1]) {
      const x = sx * (R + 14), z = R * 0.4;
      put(L, box(3.4, 1.6, 3.4), LIME2, [x, 0.8, z]); put(L, cyl(0.9, 1.4, 22, 4), 0x3a3448, [x, 12.6, z], [0, PI / 4, 0]);
      put(L, cone(0.95, 2.4, 4), GOLD, [x, 24.8, z], [0, PI / 4, 0]); put(G, sph(0.5, 8, 6), 0x80d8ff, [x, 26.3, z]);
      for (let k = 0; k < 6; k++) put(G, box(0.8, 0.12, 0.06), 0x60b8ff, [x, 4 + k * 3, z + 1.2 - k * 0.03]);
    }
    // panggung singgasana bertingkat (utara)
    {
      const TZ = -(R + 12);
      for (let s = 0; s < 6; s++) put(L, box(30 - s * 3, 1.0, 14 - s * 1.2), s % 2 ? 0xd8ccb4 : LIME, [0, 0.5 + s, TZ - s * 0.6]);
      for (let s = 0; s < 6; s++) put(L, box(8, 0.06, 1.1), RED, [0, 1.03 + s, TZ + 6.6 - s * 1.2 - 0.6]);
      put(L, box(26, 14, 1.2), 0x2a2034, [0, 13, TZ - 6.5]);
      for (let i = 0; i < 7; i++) bullColumn(L, -12 + i * 4, TZ - 4.6, 12, 0);
      // singgasana emas-merah
      put(L, box(4.2, 1.2, 3), GOLD, [0, 6.6, TZ - 3.2]); put(L, box(3.6, 1.0, 2.6), RED, [0, 7.6, TZ - 3.2]);
      put(L, box(4.2, 6, 0.6), GOLD, [0, 10, TZ - 4.5]); put(L, box(3.4, 5, 0.65), RED, [0, 9.6, TZ - 4.45]);
      for (const sx of [-1, 1]) { put(L, box(0.6, 2.2, 3), GOLD, [sx * 2.1, 7.6, TZ - 3.2]); put(L, sph(0.4, 8, 6), GOLD2, [sx * 2.1, 8.9, TZ - 2]); }
      faravahar(G, L, 0, 16, TZ - 5.7, 2.2);
      // tirai merah tua beraksen emas (bergoyang)
      const ct = curtainTexture();
      for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) {
        const pg = new THREE.PlaneGeometry(4, 11, 6, 8), mesh = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ map: ct, side: THREE.DoubleSide }));
        mesh.position.set(sx * (6 + k * 4), 12, TZ - 5.7); group.add(mesh);
        const p0 = (pg.getAttribute("position") as THREE.BufferAttribute).array.slice();
        anim.push((t) => { const p = pg.getAttribute("position") as THREE.BufferAttribute; for (let v = 0; v < p.count; v++) { const xx = p0[v * 3]!, yy = p0[v * 3 + 1]!; p.setZ(v, Math.sin(xx * 2.2 + t * 1.4 + k) * 0.25 + Math.sin(t * 0.9 + sx) * (5.5 - yy) * 0.03); } p.needsUpdate = true; });
      }
      wingedLion(L, -7, 0, TZ + 8.4, 1.0, 0); wingedLion(L, 7, 0, TZ + 8.4, 1.0, 0);
      for (const sx of [-1, 1]) brazier(L, G, sx * 11, TZ + 6, 0.9, false, 0);
    }
    // istana-istana Apadana di kejauhan + tembok kota
    for (let i = 0; i < 9; i++) {
      const a = PI * 0.2 + (i / 8) * PI * 0.6 + PI, d = R + 70 + (i % 3) * 18, x = Math.cos(a) * d, z = Math.sin(a) * d, gy = groundH(x, z, d) + 0.6;
      put(L, box(26, 12, 18), LIME2, [x, gy + 1, z], [0, -a, 0]); put(L, box(22, 10, 14), 0xb08a60, [x, gy + 11, z], [0, -a, 0]); put(L, box(22.2, 1.2, 14.2), LAPIS, [x, gy + 13, z], [0, -a, 0]); put(L, box(24, 1, 16), GOLD, [x, gy + 16.5, z], [0, -a, 0]);
      put(G, box(6, 4, 0.2), 0xffb050, [x + Math.cos(a) * -7.2, gy + 9, z + Math.sin(a) * -7.2], [0, -a + PI / 2, 0]);
    }
    put(L, new THREE.LatheGeometry([new THREE.Vector2(yard - 2, -1), new THREE.Vector2(yard - 2, 7), new THREE.Vector2(yard, 7), new THREE.Vector2(yard, -1)], 96), 0x8a7a66, Z);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; put(L, box(3, 10, 3), 0x9a8a72, [Math.cos(a) * (yard - 1), 4, Math.sin(a) * (yard - 1)], [0, -a, 0]); put(G, sph(0.5, 6, 4), 0xffb050, [Math.cos(a) * (yard - 2.6), 9.4, Math.sin(a) * (yard - 2.6)]); }
  }

  const fireSpotsX: [number, number, number, number, boolean][] = [];
  // ---------- REVISI v5: PEMANDANGAN LUAR HD (76-100) — mesa batu pasir berlapis, lengkung batu alam, padang reruntuhan
  // tiang Achaemenid & kepala banteng tumbang, Makam Koresh (Pasargadae), tebing makam Naqsh-e Rustam, menara angin (badgir),
  // pohon sipres, taman Chahar Bagh berkanal air (khusus istana Cyrus), dan pusaran pasir berkilau.
  {
    const onG = (a: number, d: number) => { const x = Math.cos(a) * d, z = Math.sin(a) * d; return [x, groundH(x, z, d), z] as const; };
    const near = palace ? yard + 34 : R + 40;
    const busy = (a: number) => [palace ? 0.15 : -0.35, PI * 0.62, PI * 0.95, PI * 1.05].some((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.22);
    const STRATA = [0xc89a64, 0xb4844f, 0xd8ae78, 0xa8744a, 0xe0bc88];
    // mesa / butte bertingkat (lapisan warna strata)
    for (let i = 0, n = 0; i < 80 && n < 16; i++) {
      const a = r() * TAU; if (busy(a)) continue;
      const d = near + 60 + r() * 120, [x, y, z] = onG(a, d), rad = 9 + r() * 14, layers = 4 + Math.floor(r() * 4);
      let yy = y - 2, rr = rad;
      for (let k = 0; k < layers; k++) { const h = 3 + r() * 4; put(L, cyl(rr * 0.92, rr, h, 9), STRATA[(k + i) % STRATA.length]!, [x, yy + h / 2, z], [0, r() * TAU, 0]); yy += h; rr *= 0.9 + r() * 0.06; }
      put(L, cyl(rr * 0.95, rr * 0.92, 0.8, 9), 0xe8c898, [x, yy + 0.4, z]);
      for (let k = 0; k < 6; k++) { const b = r() * TAU; put(L, new THREE.DodecahedronGeometry(1, 0), 0xa87a50, [x + Math.cos(b) * (rad + 2 + r() * 4), y, z + Math.sin(b) * (rad + 2 + r() * 4)], [r() * 3, r() * 3, 0], 1.2 + r() * 2.2); }
      n++;
    }
    // lengkung batu alam
    for (let i = 0, n = 0; i < 40 && n < 4; i++) {
      const a = r() * TAU; if (busy(a)) continue;
      const d = near + 40 + r() * 80, [x, y, z] = onG(a, d), s = 7 + r() * 5;
      put(L, tor(s, s * 0.22, PI, 14), 0xc08a58, [x, y - 1, z], [0, -a + PI / 2, 0]);
      for (const sx of [-1, 1]) put(L, cyl(s * 0.3, s * 0.42, 3, 7), 0xb07a4a, [x + Math.sin(a) * sx * s, y + 0.5, z - Math.cos(a) * sx * s]);
      n++;
    }
    // padang reruntuhan: barisan tiang Apadana tinggi, beberapa patah, dengan kepala banteng kembar tumbang di pasir
    for (let c = 0, n = 0; c < 40 && n < 6; c++) {
      const a = r() * TAU; if (busy(a)) continue;
      const d = near + 18 + r() * 60, [cx, cy, cz] = onG(a, d), ry = -a + PI / 2;
      const ux = Math.cos(ry), uz = -Math.sin(ry), vx = Math.sin(ry), vz = Math.cos(ry);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
        const x = cx + ux * (i - 1.5) * 5 + vx * (j - 0.5) * 6, z = cz + uz * (i - 1.5) * 5 + vz * (j - 0.5) * 6, broken = r() < 0.45, h = broken ? 3 + r() * 7 : 14 + r() * 3;
        put(L, cyl(1.2, 1.4, 0.8, 12), LIME2, [x, cy + 0.2, z]);
        for (let f = 0; f < 3; f++) put(L, cyl(0.62, 0.7, h / 3, 14), f % 2 ? LIME : LIME2, [x, cy + 0.6 + (f + 0.5) * h / 3, z]);
        if (!broken) { put(L, box(2.6, 0.7, 1.3), LIME2, [x, cy + h + 1, z], [0, ry, 0]); for (const s of [-1, 1]) put(L, sph(0.75, 8, 6), LIME, [x + ux * s * 1.1, cy + h + 1.7, z + uz * s * 1.1], Z, [1.3, 0.9, 0.8]); }
      }
      for (let k = 0; k < 3; k++) {     // tiang tumbang + kepala banteng
        const b = r() * TAU, x = cx + Math.cos(b) * (6 + r() * 6), z = cz + Math.sin(b) * (6 + r() * 6);
        put(L, cyl(0.65, 0.7, 6 + r() * 4, 14), LIME, [x, cy + 0.5, z], [PI / 2, r() * TAU, 0]);
        put(L, sph(1, 8, 6), LIME2, [x + 2, cy + 0.6, z + 1], [0, r() * TAU, 0.6], [1.6, 1, 1]);
      }
      n++;
    }
    // MAKAM KORESH (Pasargadae): alas 6 undakan + bilik beratap pelana — selalu terlihat di depan arah pandang
    {
      const a = palace ? -PI * 0.25 : -PI * 0.7, [x, y, z] = onG(a, near + 46), ry = -a + PI / 2;
      for (let k = 0; k < 6; k++) { const w = 13 - k * 1.3, h = k < 3 ? 1.6 : 1.1; put(L, box(w, h, w * 0.85), k % 2 ? LIME2 : LIME, [x, y + (k < 3 ? k * 1.6 : 4.8 + (k - 3) * 1.1) + h / 2, z], [0, ry, 0]); }
      const top = y + 8.1;
      put(L, box(5.4, 4.2, 4.4), LIME, [x, top + 2.1, z], [0, ry, 0]);
      put(L, box(1.3, 2.4, 0.3), 0x2a2018, [x + Math.cos(a + PI) * 2.25, top + 1.2, z + Math.sin(a + PI) * 2.25], [0, ry + PI / 2, 0]);
      put(L, cone(3.9, 2.4, 4), LIME2, [x, top + 5.4, z], [0, ry + PI / 4, 0], [1, 1, 0.82]);
      put(G, sph(0.35, 8, 6), 0xffc060, [x, top + 6.9, z]);
      for (const s of [-1, 1]) { const bx = x + Math.cos(a + PI / 2) * s * 9, bz = z + Math.sin(a + PI / 2) * s * 9; brazier(L, G, bx, bz, 1, false, y); fireSpotsX.push([bx, y + 2.6, bz, 1, false]); }
      for (let k = 0; k < 12; k++) { const b = (k / 12) * TAU; put(L, cone(0.9, 6, 7), 0x23402a, [x + Math.cos(b) * 15, y + 3, z + Math.sin(b) * 15]); put(L, cyl(0.15, 0.2, 1.2, 5), 0x4a3020, [x + Math.cos(b) * 15, y - 0.2, z + Math.sin(b) * 15]); }
    }
    // tebing makam Naqsh-e Rustam (fasad salib terpahat di dinding batu)
    {
      const a = palace ? PI * 0.35 : PI * 0.3, [x, y, z] = onG(a, near + 110), ry = -a - PI / 2;
      const ux = Math.cos(ry), uz = -Math.sin(ry), fx = -Math.cos(a), fz = -Math.sin(a);
      put(L, box(90, 46, 16), 0xb08458, [x, y + 20, z], [0, ry, 0]);
      for (let k = 0; k < 9; k++) put(L, new THREE.DodecahedronGeometry(1, 1), k % 2 ? 0xa8784e : 0xb8885a, [x + ux * (k - 4) * 10, y + 43 + r() * 2, z + uz * (k - 4) * 10], [r() * 3, r() * TAU, 0], [8 + r() * 4, 4 + r() * 4, 7 + r() * 3]);   // REVISI: puncak tebing membulat alami
      for (let t = 0; t < 4; t++) {
        const ox = x + ux * (t - 1.5) * 20 + fx * 8.2, oz = z + uz * (t - 1.5) * 20 + fz * 8.2, oy = y + 22;
        put(L, box(14, 4.5, 0.6), 0x8a6440, [ox, oy + 9, oz], [0, ry, 0]);
        put(L, box(5, 26, 0.6), 0x8a6440, [ox, oy, oz], [0, ry, 0]);
        for (let c = 0; c < 4; c++) put(L, cyl(0.35, 0.35, 6, 8), LIME2, [ox + ux * (c - 1.5) * 2.4 + fx * 0.5, oy + 2.5, oz + uz * (c - 1.5) * 2.4 + fz * 0.5]);
        put(L, box(1.6, 2.6, 0.3), 0x1a120c, [ox + fx * 0.4, oy + 1.4, oz + fz * 0.4], [0, ry, 0]);
        put(G, box(2.4, 0.5, 0.2), 0xffc060, [ox + fx * 0.6, oy + 9.5, oz + fz * 0.6], [0, ry, 0]);
      }
    }
    // menara angin (badgir) di kota jauh + pohon sipres
    for (let i = 0; i < 12; i++) {
      const a = PI * 0.95 + (r() - 0.5) * 0.45, [x, y, z] = onG(a, R + 180 + r() * 45), h = 10 + r() * 6;
      put(L, box(2.6, h, 2.6), 0xc4a882, [x, y + h / 2, z], [0, -a, 0]);
      for (const s of [-1, 1]) put(L, box(0.5, 2.6, 2.7), 0x9a8462, [x + s * 0.8, y + h - 1.3, z], [0, -a, 0]);
      put(L, box(3, 0.4, 3), 0xb89a70, [x, y + h + 0.2, z], [0, -a, 0]);
    }
    for (let i = 0, n = 0; i < 160 && n < 40; i++) {
      const a = r() * TAU; if (busy(a)) continue;
      const [x, y, z] = onG(a, near + 6 + r() * 70), h = 5 + r() * 5;
      put(L, cone(0.9, h, 7), r() < 0.5 ? 0x22402a : 0x2c4c30, [x, y + h / 2 + 0.8, z]); put(L, cyl(0.12, 0.18, 1.2, 5), 0x4a3020, [x, y + 0.4, z]);
      n++;
    }
    // TAMAN CHAHAR BAGH (istana Cyrus): 4 kanal air memancar dari kolam pusat, berbaris sipres & air mancur
    if (palace) {
      const a = PI * 0.5, [x, y, z] = onG(a, yard + 46);
      const wm = new THREE.MeshStandardMaterial({ color: 0x1d4a7a, roughness: 0.1, metalness: 0.45, emissive: 0x0e2a50, emissiveIntensity: 0.9 });
      const pool = new THREE.Mesh(new THREE.CircleGeometry(5, 32), wm); pool.rotation.x = -PI / 2; pool.position.set(x, y + 0.5, z); group.add(pool);
      put(L, new THREE.TorusGeometry(5.2, 0.5, 6, 32), LIME, [x, y + 0.4, z], [PI / 2, 0, 0]);
      for (let k = 0; k < 4; k++) {
        const b = (k / 4) * TAU + PI / 4, cx = Math.cos(b), cz = Math.sin(b);
        const ch = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 26), wm); ch.rotation.set(-PI / 2, 0, -b + PI / 2); ch.position.set(x + cx * 18, y + 0.45, z + cz * 18); group.add(ch);
        for (let j = 0; j < 6; j++) for (const s of [-1, 1]) { const px = x + cx * (7 + j * 4.2) - cz * s * 2.6, pz = z + cz * (7 + j * 4.2) + cx * s * 2.6; put(L, cone(0.8, 5.5, 7), 0x1f3c26, [px, y + 3.2, pz]); put(L, box(1.1, 0.4, 1.1), LIME2, [px, y + 0.2, pz]); }
        const fl = glowSprite(0x9ad0ff, 5, 0.4); fl.position.set(x + cx * 31, y + 1.2, z + cz * 31); group.add(fl);
      }
      put(L, cyl(0.6, 1, 2.4, 10), LIME, [x, y + 1.2, z]); put(G, sph(0.5, 10, 8), 0xbfe4ff, [x, y + 2.7, z]);
      const fg = glowSprite(0xbfe4ff, 7, 0.55); fg.position.set(x, y + 3, z); group.add(fg); anim.push((t) => { fg.material.opacity = 0.45 + Math.sin(t * 3) * 0.12; });
    }
    // pusaran pasir berkilau (dust devil) yang berkeliaran di gurun
    for (let k = 0; k < 4; k++) {
      const dv = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 0.5, 18, 16, 1, true).translate(0, 9, 0), new THREE.MeshBasicMaterial({ color: 0xe8c890, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
      const a0 = r() * TAU, d0 = near + 30 + r() * 70; group.add(dv);
      anim.push((t) => { const a = a0 + t * 0.03, d = d0 + Math.sin(t * 0.2 + k) * 12, [x, y, z] = onG(a, d); dv.position.set(x, y, z); dv.rotation.y = t * 3; dv.scale.set(1 + Math.sin(t * 1.7 + k) * 0.15, 1, 1 + Math.cos(t * 1.3 + k) * 0.15); (dv.material as THREE.MeshBasicMaterial).opacity = 0.12 + Math.sin(t * 0.8 + k) * 0.05; });
    }
  }

  // ---------- api obor (sprite berkedip)
  const flameO = flameTexture("rgba(255,250,220,1)", "rgba(255,140,30,0.8)"), flameB = flameTexture("rgba(230,250,255,1)", "rgba(60,150,255,0.85)");
  const fireSpots: [number, number, number, number, boolean][] = [];
  if (!palace) for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + PI / 4, ca = Math.cos(a), sa = Math.sin(a); fireSpots.push([ca * (R + 2.2) - sa * 4.6, 2.65, sa * (R + 2.2) + ca * 4.6, 0.8, false]); }
  else {
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + PI / 6; fireSpots.push([Math.cos(a) * (R + 3.4), 3.3, Math.sin(a) * (R + 3.4), 1.25, false]); }
    for (const sx of [-1, 1]) fireSpots.push([sx * 11, 2.95, -(R + 12) + 6, 1.1, false]);
  }
  fireSpots.push(...fireSpotsX);
  fireSpots.forEach(([x, y, z, s, blue], i) => {
    const mat = new THREE.SpriteMaterial({ map: blue ? flameB : flameO, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const sp = new THREE.Sprite(mat); sp.position.set(x, y + 1.2 * s, z); sp.scale.set(1.8 * s, 3.2 * s, 1); group.add(sp);
    const gl = glowSprite(blue ? 0x4aa0ff : 0xff8a30, 6 * s, 0.55); gl.position.set(x, y + 0.8 * s, z); group.add(gl);
    anim.push((t) => { const f = 1 + Math.sin(t * 11 + i * 1.7) * 0.08 + Math.sin(t * 23 + i) * 0.05; sp.scale.set(1.8 * s * (2 - f), 3.2 * s * f, 1); gl.material.opacity = 0.45 + Math.sin(t * 9 + i) * 0.1; });
  });

  // ---------- langit malam: galaksi + gerhana cincin emas (Lantai 100)
  if (palace) {
    // REVISI Cyrus (sesuai gambar referensi): matahari senja keemasan tenggelam di balik gurun + awan jingga + bintang pertama
    // REVISI SUBUH: matahari baru terbit — setengah piringan di cakrawala, sinar fajar menyebar, bintang fajar (Venus)
    // REVISI v3 SUBUH JAM 4: matahari BELUM terbit — hanya semburat biru-ungu redup di cakrawala timur, bintang masih
    //  terang, bintang fajar (Venus) bersinar, awan gelap kebiruan, KABUT TEBAL bergulung di tanah, dan BEKAS PERTEMPURAN
    //  semalam di luar arena: tombak & perisai patah, kereta perang terbalik, bara & asap yang masih mengepul, obor penjaga.
    const sunG = glowSprite(0x6a6ab0, 340, 0.4); sunG.material.fog = false; sunG.position.set(40, -20, -470); group.add(sunG);
    const sunG2 = glowSprite(0xc07a8a, 160, 0.18); sunG2.material.fog = false; sunG2.position.set(40, -10, -468); group.add(sunG2);
    const venus = glowSprite(0xf4f0ff, 20, 1); venus.material.fog = false; venus.position.set(-180, 120, -430); group.add(venus);
    const gx = new THREE.Mesh(new THREE.PlaneGeometry(900, 220), new THREE.MeshBasicMaterial({ map: galaxyTexture(), transparent: true, opacity: 0.32, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    gx.position.set(-60, 260, -300); gx.rotation.set(0.6, 0.25, -0.5); group.add(gx);
    const cloudM = new THREE.MeshBasicMaterial({ color: 0x2c3252, transparent: true, opacity: 0.75, fog: false, depthWrite: false });
    for (let k = 0; k < 7; k++) { const cl = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 6), cloudM); cl.scale.set(60 + k * 12, 5 + (k % 3) * 2, 12); cl.position.set(-220 + k * 75, 70 + (k % 3) * 22, -440 + (k % 2) * 30); group.add(cl); }
    // kabut subuh tebal: lapisan bertumpuk yang bergulung pelan
    const mistTex = dustTexture();
    const mistM = new THREE.MeshBasicMaterial({ map: mistTex, color: 0x7a86a8, transparent: true, opacity: 0.28, depthWrite: false });
    const mists: THREE.Mesh[] = [];
    for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU, d = R + 6 + (k % 3) * 9; const m = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), mistM); m.rotation.x = -PI / 2; m.position.set(Math.cos(a) * d, 0.6 + (k % 4) * 0.5, Math.sin(a) * d); group.add(m); mists.push(m); }
    // bekas pertempuran
    const darkM = new THREE.MeshLambertMaterial({ color: 0x3a2e26 }), ironM = new THREE.MeshLambertMaterial({ color: 0x4a4c56 }), goldM = new THREE.MeshLambertMaterial({ color: 0x8a6a2a });
    const spearG = new THREE.CylinderGeometry(0.05, 0.05, 3.2, 5), shieldG = new THREE.CylinderGeometry(0.75, 0.75, 0.12, 14), wheelG = new THREE.TorusGeometry(0.9, 0.1, 6, 14), boxG = new THREE.BoxGeometry(2.2, 0.9, 1.3);
    const embers: { sp: THREE.Sprite; gl: THREE.Sprite; i: number }[] = [], smokes: { m: THREE.Sprite; x: number; z: number; p: number }[] = [];
    const smokeM = new THREE.SpriteMaterial({ map: mistTex, color: 0x3a3a48, transparent: true, opacity: 0.4, depthWrite: false });
    for (let k = 0; k < 18; k++) {
      const a = r() * TAU, d = R + 3 + r() * 16, x = Math.cos(a) * d, z = Math.sin(a) * d;
      for (let j = 0; j < 3; j++) { const sp = new THREE.Mesh(spearG, darkM); sp.position.set(x + (r() - 0.5) * 3, 0.9, z + (r() - 0.5) * 3); sp.rotation.set((r() - 0.5) * 1.6, r() * TAU, (r() - 0.5) * 1.6); group.add(sp); }
      const sh = new THREE.Mesh(shieldG, k % 3 ? ironM : goldM); sh.position.set(x + 1, 0.15, z - 0.6); sh.rotation.set((r() - 0.5) * 0.6, r() * TAU, (r() - 0.5) * 0.6); group.add(sh);
      if (k % 4 === 0) { const ch = new THREE.Mesh(boxG, darkM); ch.position.set(x, 0.5, z); ch.rotation.set(0, r() * TAU, 0.35); group.add(ch); const wh = new THREE.Mesh(wheelG, darkM); wh.position.set(x + 1.2, 0.9, z); wh.rotation.set(0, r() * TAU, 0.3); group.add(wh); }
      if (k % 2 === 0) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameO, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })); sp.position.set(x, 0.5, z); sp.scale.set(1.1, 1.4, 1); group.add(sp);
        const gl = glowSprite(0xff7a30, 5, 0.45); gl.position.set(x, 0.6, z); group.add(gl); embers.push({ sp, gl, i: k });
        for (let j = 0; j < 3; j++) { const m = new THREE.Sprite(smokeM); group.add(m); smokes.push({ m, x, z, p: j / 3 }); }
      }
    }
    anim.push((t) => {
      sunG.material.opacity = 0.36 + Math.sin(t * 0.3) * 0.04; venus.material.opacity = 0.8 + Math.sin(t * 1.3) * 0.15;
      for (let k = 0; k < mists.length; k++) { const m = mists[k]!; m.rotation.z = t * 0.02 * (k % 2 ? 1 : -1); }
      mistM.opacity = 0.26 + Math.sin(t * 0.25) * 0.04;
      for (const e of embers) { const f = 1 + Math.sin(t * 9 + e.i) * 0.15; e.sp.scale.set(1.1 * (2 - f), 1.4 * f, 1); e.gl.material.opacity = 0.35 + Math.sin(t * 7 + e.i) * 0.12; }
      for (const s2 of smokes) { const u = (t * 0.12 + s2.p) % 1; s2.m.position.set(s2.x + u * 2.5, 0.8 + u * 9, s2.z + u * 1.2); s2.m.scale.setScalar(1.5 + u * 6); }
      smokeM.opacity = 0.35;
    });
  }

  // ---------- partikel debu pasir (gurun) / bara biru & kunang emas (istana)
  {
    const N = palace ? 260 : 420, pos = new Float32Array(N * 3), sp = new Float32Array(N);
    for (let i = 0; i < N; i++) { const a = r() * TAU, d = r() * (R + 30); pos[i * 3] = Math.cos(a) * d; pos[i * 3 + 1] = r() * 12; pos[i * 3 + 2] = Math.sin(a) * d; sp[i] = 0.5 + r(); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: dustTexture(), size: palace ? 0.35 : 0.28, color: palace ? 0x9ad0ff : 0xf2d6a0, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
    pts.frustumCulled = false; group.add(pts);
    anim.push((_t, dt) => {
      const p = g.getAttribute("position") as THREE.BufferAttribute, arr = p.array as Float32Array;
      for (let i = 0; i < N; i++) {
        arr[i * 3] = arr[i * 3]! + (palace ? 0.1 : 1.6) * sp[i]! * dt;
        arr[i * 3 + 1] = arr[i * 3 + 1]! + (palace ? 0.5 : 0.15) * sp[i]! * dt;
        if (arr[i * 3 + 1]! > 12 || arr[i * 3]! > R + 30) { const a = Math.random() * TAU, d = Math.random() * (R + 30); arr[i * 3] = Math.cos(a) * d - (palace ? 0 : 10); arr[i * 3 + 1] = Math.random() * (palace ? 1 : 10); arr[i * 3 + 2] = Math.sin(a) * d; }
      }
      p.needsUpdate = true;
    });
  }

  if (L.length) group.add(new THREE.Mesh(merge(L), toon));
  if (G.length) group.add(new THREE.Mesh(merge(G), new THREE.MeshBasicMaterial({ vertexColors: true })));
  return { group, update(t, dt) { for (const f of anim) f(t, dt); } };
}

/** REVISI: Malam gurun diterangi bulan purnama (Lantai 76-99) — langit biru tua berbintang, cakrawala hangat tipis. */
export const PERSIA_THEME = {
  skyBot: 0xffe6b8, skyMid: 0xa8ccec, skyTop: 0x3a78d0, cloud: 0xfff4e0, sun: 0xfff2cc, fog: 0xe8d4ac,
  hemiSky: 0xfff0d4, hemiGnd: 0xa07a48, hemiInt: 1.45, dlCol: 0xffe8c0, dlInt: 2.25,
  floor: 0xffffff, stone: 0xa89a80, ruin: 0xd0c4a8, rune1: 0xe0b040, rune2: 0x2a5ab0, cry: 0xe0b040, cryEm: 0x6a4a10,
  mote1: 0xffd8a0, mote2: 0xfff0d0, fall: 0, stars: 0, eclipse: 0, voidHole: 0, grass: false,
} as const;
/** REVISI (sesuai gambar referensi): senja keemasan di Istana Cyrus (Lantai 100) — langit jingga-ungu, cahaya matahari hangat. */
/** REVISI: Persepolis saat SUBUH (Lantai 60) — fajar merekah: cakrawala emas-persik, langit mawar-lavender, puncak
 *  biru nila dengan bintang terakhir yang memudar, kabut pagi tipis kemerahan. */
export const PERSEPOLIS_THEME = {
  // REVISI v3 SUBUH JAM 4: masih GELAP — langit nila pekat, cakrawala hanya semburat biru-ungu redup, kabut tebal kebiruan
  skyBot: 0x4a4a6e, skyMid: 0x1e2444, skyTop: 0x070a1a, cloud: 0x2a3050, sun: 0x8a8ab8, fog: 0x262c44,
  hemiSky: 0x5a6a9a, hemiGnd: 0x1a1820, hemiInt: 0.95, dlCol: 0x9aa8d8, dlInt: 1.05,
  floor: 0xffffff, stone: 0xb89a70, ruin: 0xd8c09a, rune1: 0x4a8aff, rune2: 0xe8c050, cry: 0x4a8aff, cryEm: 0x1a3a8a,
  mote1: 0xffb070, mote2: 0xc8d4ff, fall: 0, stars: 0.85, eclipse: 0, voidHole: 0, grass: false,
} as const;