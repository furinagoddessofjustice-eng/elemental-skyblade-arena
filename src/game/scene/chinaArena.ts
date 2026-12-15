// REVISI v3 Lantai 51-74 + Lantai 75: Pelataran Istana Pegunungan Tiongkok (HD) & Colosseum Kekaisaran Qin.
// - Lantai batu granit bertekstur (lempeng, nat, lumut, retak, medali naga emas) + bump map — tidak lagi polos/pucat.
// - Di luar arena: halaman istana, tangga marmer bertingkat menuju istana megah beratap lengkung ganda, gapura pailou,
//   prajurit penjaga berbaris, lentera, panji berkibar, singa batu, pohon pinus.
// - Pemandangan: lautan awan di jurang, puncak karst menjulang berlumut & berpinus, kuil/pagoda tinggi di tebing,
//   air terjun (REVISI v5: 16 air terjun bertingkat), bangau & burung layang-layang beterbangan, pegunungan biru berlapis di kejauhan.
// - Colosseum Qin: tribun bertingkat TERBUKA (tidak ada tutup silinder yang menutupi lantai — bug lama), penonton bersorak,
//   balkon kaisar, panji hitam-merah Qin, anglo api. Bangunan dekat kamera memudar (dither) agar tidak menghalangi pandangan.
import * as THREE from "three";
import { box, cone, cyl, glowSprite, mats, sph, tor, type V3 } from "./builders";
import { sceneDetail } from "../settings";

const PI = Math.PI, TAU = PI * 2;
const Z: V3 = [0, 0, 0];

// ------------------------------------------------------------------ util noise
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function hash2(x: number, y: number, s: number) { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(seed: number) {
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
function fbmOf(n: (x: number, y: number) => number) {
  return (x: number, y: number, oct = 4) => { let s = 0, a = 0.5, f = 1, t = 0; for (let i = 0; i < oct; i++) { s += n(x * f, y * f) * a; t += a; a *= 0.5; f *= 2; } return s / t; };
}
/** Noise tile yang bisa diulang (periodik) — untuk overlay tekstur tanpa sambungan. */
function noiseTile(S: number, seed: number, period: number, lo: number, hi: number) {
  const cv = document.createElement("canvas"); cv.width = cv.height = S;
  const ctx = cv.getContext("2d")!, img = ctx.createImageData(S, S), d = img.data;
  const n = (x: number, y: number, p: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const w = (a: number) => ((a % p) + p) % p;
    const a = hash2(w(xi), w(yi), seed), b = hash2(w(xi + 1), w(yi), seed), c = hash2(w(xi), w(yi + 1), seed), e = hash2(w(xi + 1), w(yi + 1), seed);
    return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v;
  };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let s = 0, amp = 0.5, tot = 0;
    for (let o = 0; o < 5; o++) { const p = period << o; s += n((x / S) * p, (y / S) * p, p) * amp; tot += amp; amp *= 0.5; }
    const g = lo + (s / tot) * (hi - lo), i = (y * S + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = g; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}
function texOf(cv: HTMLCanvasElement, rep = 1, srgb = true) {
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep);
  t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// ------------------------------------------------------------------ tekstur lantai granit (HD 2048)
/** Lantai lempeng granit melingkar konsentris + medali pusat. `qin`: medali hitam-merah lambang Qin. */
function floorTextures(qin: boolean) {
  const S = 2048, C = S / 2;
  const col = document.createElement("canvas"), bump = document.createElement("canvas");
  col.width = col.height = bump.width = bump.height = S;
  const c = col.getContext("2d")!, b = bump.getContext("2d")!;
  const r = rng(qin ? 7575 : 5151);
  const base = qin ? [124, 112, 100] : [138, 132, 120];
  c.fillStyle = qin ? "#3a302a" : "#4a463e"; c.fillRect(0, 0, S, S);       // nat (grout) gelap
  b.fillStyle = "#404040"; b.fillRect(0, 0, S, S);
  // cincin lempeng konsentris
  const rings = 15, rw = C / rings;
  for (let k = 2; k < rings + 1; k++) {
    const r0 = k * rw, r1 = r0 + rw, n = Math.max(8, Math.round((TAU * (r0 + rw / 2)) / (rw * 1.35)));
    const off = r() * TAU;
    for (let i = 0; i < n; i++) {
      const a0 = off + (i / n) * TAU, a1 = off + ((i + 1) / n) * TAU;
      const v = (r() - 0.5) * 26, warm = (r() - 0.5) * 10;
      c.fillStyle = `rgb(${base[0]! + v + warm},${base[1]! + v},${base[2]! + v - warm})`;
      c.beginPath(); c.arc(C, C, r1 - 3, a0 + 0.004, a1 - 0.004); c.arc(C, C, r0 + 3, a1 - 0.004, a0 + 0.004, true); c.closePath(); c.fill();
      const bv = 170 + (r() - 0.5) * 30; b.fillStyle = `rgb(${bv},${bv},${bv})`;
      b.beginPath(); b.arc(C, C, r1 - 4, a0 + 0.005, a1 - 0.005); b.arc(C, C, r0 + 4, a1 - 0.005, a0 + 0.005, true); b.closePath(); b.fill();
    }
  }
  // overlay noise batu (bintik granit + noda)
  const fine = noiseTile(512, 11, 64, 40, 215), blot = noiseTile(512, 23, 4, 90, 255);
  c.globalCompositeOperation = "overlay"; c.globalAlpha = 0.32; c.fillStyle = c.createPattern(fine, "repeat")!; c.fillRect(0, 0, S, S);
  c.globalCompositeOperation = "multiply"; c.globalAlpha = 0.28; c.fillStyle = c.createPattern(blot, "repeat")!; c.fillRect(0, 0, S, S);
  c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
  b.globalCompositeOperation = "overlay"; b.globalAlpha = 0.5; b.fillStyle = b.createPattern(fine, "repeat")!; b.fillRect(0, 0, S, S);
  b.globalCompositeOperation = "source-over"; b.globalAlpha = 1;
  // bintik mineral
  for (let i = 0; i < 26000; i++) { const g = r() < 0.5 ? 40 + r() * 40 : 190 + r() * 50; c.fillStyle = `rgba(${g},${g},${g},${0.25 + r() * 0.35})`; c.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
  // lumut di nat & retakan
  for (let i = 0; i < 520; i++) {
    const a = r() * TAU, rr = (2 + Math.floor(r() * (rings - 1))) * rw + (r() - 0.5) * 4, x = C + Math.cos(a) * rr, y = C + Math.sin(a) * rr;
    const g = c.createRadialGradient(x, y, 0, x, y, 6 + r() * 16);
    g.addColorStop(0, "rgba(70,96,46,0.55)"); g.addColorStop(1, "rgba(70,96,46,0)");
    c.fillStyle = g; c.beginPath(); c.arc(x, y, 22, 0, TAU); c.fill();
  }
  c.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    let x = r() * S, y = r() * S, a = r() * TAU; const len = 6 + Math.floor(r() * 14);
    c.strokeStyle = "rgba(40,36,32,0.55)"; b.strokeStyle = "rgba(60,60,60,0.9)"; c.lineWidth = b.lineWidth = 1.4;
    c.beginPath(); b.beginPath(); c.moveTo(x, y); b.moveTo(x, y);
    for (let k = 0; k < len; k++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 7; y += Math.sin(a) * 7; c.lineTo(x, y); b.lineTo(x, y); }
    c.stroke(); b.stroke();
  }
  // medali pusat
  const mr = rw * 2;
  c.save(); c.translate(C, C);
  const gold = qin ? "#d8a838" : "#c8963a", dark = qin ? "#1c1416" : "#5a4a3a", red = qin ? "#8a1612" : "#7a2a1c";
  c.fillStyle = dark; c.beginPath(); c.arc(0, 0, mr, 0, TAU); c.fill();
  c.strokeStyle = gold; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, mr - 8, 0, TAU); c.stroke();
  c.lineWidth = 4; c.beginPath(); c.arc(0, 0, mr - 26, 0, TAU); c.stroke();
  c.fillStyle = red; c.beginPath(); c.arc(0, 0, mr - 30, 0, TAU); c.fill();
  // motif awan & naga melingkar (spiral bersisik)
  c.strokeStyle = gold; c.lineWidth = 9;
  for (let k = 0; k < 2; k++) {
    c.beginPath();
    for (let i = 0; i <= 120; i++) { const u = i / 120, a = k * PI + u * TAU * 1.15, rr = (mr - 50) * (0.25 + 0.7 * u); const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
    c.stroke();
  }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; c.save(); c.rotate(a); c.fillStyle = gold; c.beginPath(); c.moveTo(mr - 34, 0); c.lineTo(mr - 60, 12); c.lineTo(mr - 60, -12); c.closePath(); c.fill(); c.restore(); }
  c.fillStyle = gold; c.beginPath(); c.arc(0, 0, 34, 0, TAU); c.fill();
  c.fillStyle = dark; c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.fill();
  if (qin) { c.fillStyle = gold; c.font = "bold 34px serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("秦", 0, 2); }
  c.restore();
  // cincin inlay emas/perunggu
  for (const k of [6, 11]) { c.strokeStyle = qin ? "rgba(150,30,24,0.9)" : "rgba(160,120,60,0.85)"; c.lineWidth = 10; c.beginPath(); c.arc(C, C, k * rw, 0, TAU); c.stroke(); }
  // bumpmap: medali sedikit cekung + nat lebih dalam
  b.fillStyle = "#9a9a9a"; b.beginPath(); b.arc(C, C, mr, 0, TAU); b.fill();
  // pinggiran luar memudar gelap (lapuk)
  const vg = c.createRadialGradient(C, C, C * 0.75, C, C, C);
  vg.addColorStop(0, "rgba(30,26,22,0)"); vg.addColorStop(1, "rgba(30,26,22,0.35)");
  c.fillStyle = vg; c.fillRect(0, 0, S, S);
  const map = texOf(col, 1), bm = texOf(bump, 1, false);
  map.wrapS = map.wrapT = bm.wrapS = bm.wrapT = THREE.ClampToEdgeWrapping;
  return { map, bump: bm };
}
let paveCache: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } | null = null;
/** Paving halaman istana: batu persegi besar berselang, tepi aus, lumut di nat. Tileable. */
function paveTextures() {
  if (paveCache) return paveCache;
  const S = 1024, col = document.createElement("canvas"), bump = document.createElement("canvas");
  col.width = col.height = bump.width = bump.height = S;
  const c = col.getContext("2d")!, b = bump.getContext("2d")!, r = rng(808);
  c.fillStyle = "#4a4a40"; c.fillRect(0, 0, S, S); b.fillStyle = "#303030"; b.fillRect(0, 0, S, S);
  const rows = 8, h = S / rows;
  for (let j = 0; j < rows; j++) {
    const n = 4 + (j % 2), w = S / n, off = (j % 2) * w * 0.5;
    for (let i = -1; i <= n; i++) {
      const x = i * w + off, v = (r() - 0.5) * 24;
      c.fillStyle = `rgb(${134 + v},${128 + v},${116 + v})`; c.fillRect(x + 4, j * h + 4, w - 8, h - 8);
      const bv = 180 + (r() - 0.5) * 40; b.fillStyle = `rgb(${bv},${bv},${bv})`; b.fillRect(x + 6, j * h + 6, w - 12, h - 12);
    }
  }
  const fine = noiseTile(256, 31, 16, 0, 255);
  c.globalCompositeOperation = "overlay"; c.globalAlpha = 0.6; c.fillStyle = c.createPattern(fine, "repeat")!; c.fillRect(0, 0, S, S);
  c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
  for (let i = 0; i < 9000; i++) { const g = r() < 0.5 ? 60 : 200; c.fillStyle = `rgba(${g},${g},${g},${0.2 + r() * 0.3})`; c.fillRect(r() * S, r() * S, 1.5, 1.5); }
  for (let i = 0; i < 160; i++) { const x = r() * S, y = Math.round(r() * rows) * h; const g = c.createRadialGradient(x, y, 0, x, y, 14); g.addColorStop(0, "rgba(64,92,40,0.6)"); g.addColorStop(1, "rgba(64,92,40,0)"); c.fillStyle = g; c.fillRect(x - 14, y - 14, 28, 28); }
  paveCache = { map: texOf(col, 1), bump: texOf(bump, 1, false) };
  return paveCache;
}
let rockCache: THREE.CanvasTexture | null = null;
/** Tekstur batu karst (strata horizontal + noise) untuk puncak gunung, dipakai bersama warna vertex. */
function rockTexture() {
  if (rockCache) return rockCache;
  const S = 512, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const c = cv.getContext("2d")!;
  c.drawImage(noiseTile(S, 61, 8, 150, 255), 0, 0);
  const r = rng(61);
  for (let i = 0; i < 90; i++) { const y = r() * S, g = 90 + r() * 60; c.fillStyle = `rgba(${g},${g},${g},${0.15 + r() * 0.25})`; c.fillRect(0, y, S, 1 + r() * 4); }
  c.globalCompositeOperation = "multiply"; c.globalAlpha = 0.5; c.drawImage(noiseTile(S, 67, 32, 120, 255), 0, 0);
  rockCache = texOf(cv, 1);
  return rockCache;
}
let cloudTexCache: THREE.CanvasTexture | null = null;
function cloudTexture() {
  if (cloudTexCache) return cloudTexCache;
  const S = 512, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const c = cv.getContext("2d")!, img = c.createImageData(S, S), d = img.data;
  const n = noiseTile(S, 91, 4, 0, 255).getContext("2d")!.getImageData(0, 0, S, S).data;
  for (let i = 0; i < S * S; i++) { const v = n[i * 4]! / 255; const a = Math.max(0, Math.min(1, (v - 0.38) * 3)); d[i * 4] = 255; d[i * 4 + 1] = 255; d[i * 4 + 2] = 255; d[i * 4 + 3] = a * 235; }
  c.putImageData(img, 0, 0);
  cloudTexCache = texOf(cv, 1);
  return cloudTexCache;
}
let puffCache: THREE.CanvasTexture | null = null;
function puffTexture() {
  if (puffCache) return puffCache;
  const S = 128, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const c = cv.getContext("2d")!, r = rng(5);
  for (let i = 0; i < 14; i++) { const x = 30 + r() * 68, y = 40 + r() * 48, rr = 16 + r() * 22; const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, "rgba(255,255,255,0.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, S, S); }
  puffCache = new THREE.CanvasTexture(cv); puffCache.colorSpace = THREE.SRGBColorSpace;
  return puffCache;
}
let fallCache: THREE.CanvasTexture | null = null;
function waterfallTexture() {
  if (fallCache) return fallCache;
  const W = 64, H = 256, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d")!, r = rng(77);
  c.fillStyle = "rgba(200,225,240,0.55)"; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 180; i++) { const x = r() * W, y = r() * H, l = 10 + r() * 40; c.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; c.fillRect(x, y, 1 + r() * 2, l); }
  fallCache = new THREE.CanvasTexture(cv); fallCache.colorSpace = THREE.SRGBColorSpace;
  fallCache.wrapS = fallCache.wrapT = THREE.RepeatWrapping;
  return fallCache;
}
let bannerCache: Record<string, THREE.CanvasTexture> = {};
function bannerTexture(bg: string, fg: string, glyph: string) {
  const key = bg + fg + glyph; if (bannerCache[key]) return bannerCache[key]!;
  const cv = document.createElement("canvas"); cv.width = 64; cv.height = 192;
  const c = cv.getContext("2d")!;
  c.fillStyle = bg; c.fillRect(0, 0, 64, 192);
  c.strokeStyle = fg; c.lineWidth = 4; c.strokeRect(5, 5, 54, 182);
  for (let i = 0; i < 6; i++) { c.fillStyle = fg; c.beginPath(); c.moveTo(i * 11, 192); c.lineTo(i * 11 + 5, 180); c.lineTo(i * 11 + 11, 192); c.fill(); }
  c.fillStyle = fg; c.font = "bold 40px serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(glyph, 32, 80);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  bannerCache[key] = t; return t;
}

// ------------------------------------------------------------------ dither memudar di dekat kamera
/** Fragmen dalam `near` meter dari kamera di-dither hilang, agar tribun/pagar tidak menutupi pemain. */
function nearFade<T extends THREE.Material>(m: T, near = 9): T {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, rd) => {
    prev?.call(m, sh, rd);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vCamD;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvCamD = -mvPosition.z;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vCamD;")
      .replace("void main() {", `void main() {
        float nf = clamp((vCamD - ${(near * 0.45).toFixed(2)}) / ${(near * 0.55).toFixed(2)}, 0.0, 1.0);
        vec2 dc = floor(gl_FragCoord.xy);
        float dth = fract(sin(dot(dc, vec2(12.9898, 78.233))) * 43758.5453);
        if (nf < dth) discard;`);
  };
  m.customProgramCacheKey = () => "nearFade" + near;
  return m;
}

// ------------------------------------------------------------------ geometri arsitektur
/** Atap pinggul Tiongkok melengkung: lereng cekung, sudut mencuat ke atas, alur genteng. Alas di y=0, lebar 2W x 2D. */
function roofGeo(W: number, D: number, H: number, lift = 0.35, ridge = 0.25, segU = 8, segS = 14) {
  const pos: number[] = [], colr: number[] = [];
  const sides: [number, number, number, number, number][] = [[0, 1, W, D, 0], [1, 0, D, W, 0], [0, -1, W, D, 0], [-1, 0, D, W, 0]];
  for (const [nx, nz, hw, hd] of sides) {
    const tx = -nz, tz = nx; // arah sepanjang tepi
    const grid: number[][] = [];
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const inset = hd * (1 - Math.pow(1 - u, 1.7)) * (1 - ridge * 0.0); // kedalaman dari tepi ke bubungan
      const out = hd - inset * (1 - ridge);
      const halfLen = hw - (hd - out);
      const y = H * (1 - Math.pow(1 - u, 2.2));
      for (let is = 0; is <= segS; is++) {
        const s = -1 + (2 * is) / segS;
        const corner = Math.pow(Math.abs(s), 5) * Math.pow(1 - u, 3);
        const x = nx * out + tx * s * halfLen, z = nz * out + tz * s * halfLen;
        grid.push([x + nx * corner * lift * 0.6, y + corner * lift * H * 1.4, z + nz * corner * lift * 0.6, s, u]);
      }
    }
    const row = segS + 1;
    for (let iu = 0; iu < segU; iu++) for (let is = 0; is < segS; is++) {
      const a = grid[iu * row + is]!, b2 = grid[iu * row + is + 1]!, c2 = grid[(iu + 1) * row + is]!, d2 = grid[(iu + 1) * row + is + 1]!;
      for (const p of [a, c2, b2, b2, c2, d2]) { pos.push(p[0]!, p[1]!, p[2]!); const tile = 0.82 + 0.18 * Math.abs(Math.sin(p[3]! * hw * 5)); colr.push(tile, tile, tile); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colr, 3));
  g.computeVertexNormals();
  return g;
}
/** Menambahkan geometri berwarna-vertex (dikalikan `color`) ke daftar, dengan transformasi. */
const _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _e4 = new THREE.Euler(), _v4 = new THREE.Vector3(), _s4 = new THREE.Vector3(), _c4 = new THREE.Color();
function put(list: THREE.BufferGeometry[], geo: THREE.BufferGeometry, color: number, p: V3, r: V3 = Z, s: V3 | number = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (geo.index) geo.dispose();
  if (typeof s === "number") _s4.set(s, s, s); else _s4.set(s[0], s[1], s[2]);
  g.applyMatrix4(_m4.compose(_v4.set(p[0], p[1], p[2]), _q4.setFromEuler(_e4.set(r[0], r[1], r[2])), _s4));
  _c4.set(color);
  const n = g.getAttribute("position").count, old = g.getAttribute("color") as THREE.BufferAttribute | undefined;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const kr = old ? old.getX(i) : 1, kg = old && old.itemSize >= 3 ? old.getY(i) : kr, kb = old && old.itemSize >= 3 ? old.getZ(i) : kr; col[i * 3] = _c4.r * kr; col[i * 3 + 1] = _c4.g * kg; col[i * 3 + 2] = _c4.b * kb; }  // REVISI: warna per-vertex RGB utuh (dulu hanya kanal R → gunung jadi abu-abu)
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal" && name !== "color") g.deleteAttribute(name);
  list.push(g);
}
function mergeList(list: THREE.BufferGeometry[]) {
  // gabung manual (semua non-indexed, atribut position/normal/color)
  let n = 0; for (const g of list) n += g.getAttribute("position").count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
  let o = 0;
  for (const g of list) {
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    P.set(g.getAttribute("position").array as Float32Array, o * 3);
    N.set(g.getAttribute("normal").array as Float32Array, o * 3);
    C.set(g.getAttribute("color").array as Float32Array, o * 3);
    o += g.getAttribute("position").count; g.dispose();
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.BufferAttribute(P, 3)); m.setAttribute("normal", new THREE.BufferAttribute(N, 3)); m.setAttribute("color", new THREE.BufferAttribute(C, 3));
  m.computeBoundingSphere();
  return m;
}

const RED = 0xa8261e, RED2 = 0x7a1a14, GOLD = 0xd8a640, GOLD2 = 0xf0c860, MARBLE = 0xd8d4c8, MARBLE2 = 0xb8b2a4, ROOF = 0x2e3a3a, ROOF_Y = 0xc89a2e, WOOD = 0x5a3220, JADE = 0x2a7a64;

/** Aula bertiang dengan atap ganda (gaya Taihedian). Alas di y=0, menghadap +Z. */
function hall(L: THREE.BufferGeometry[], x: number, y: number, z: number, w: number, d: number, h: number, roofCol: number, ry = 0, double = true) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const P = (lx: number, ly: number, lz: number): V3 => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
  // dinding dalam merah gelap & pintu kisi
  put(L, box(w * 2 - 1.2, h, d * 2 - 1.2), RED2, P(0, h / 2, 0), [0, ry, 0]);
  const nCol = Math.max(4, Math.round(w / 1.6));
  for (let i = 0; i <= nCol; i++) {
    const lx = -w + 0.4 + ((w * 2 - 0.8) * i) / nCol;
    for (const lz of [d - 0.35, -d + 0.35]) put(L, cyl(0.28, 0.32, h, 10), RED, P(lx, h / 2, lz));
    if (i < nCol) { const mx = lx + (w * 2 - 0.8) / nCol / 2; put(L, box((w * 2 - 0.8) / nCol - 0.7, h * 0.7, 0.12), 0x6a2216, P(mx, h * 0.38, d - 0.62), [0, ry, 0]); put(L, box((w * 2 - 0.8) / nCol - 0.9, h * 0.6, 0.05), GOLD, P(mx, h * 0.38, d - 0.54), [0, ry, 0], [1, 1, 0.3]); }
  }
  // balok dougong (biru-hijau berlis emas)
  put(L, box(w * 2 + 0.4, 0.55, d * 2 + 0.4), JADE, P(0, h + 0.27, 0), [0, ry, 0]);
  put(L, box(w * 2 + 0.6, 0.12, d * 2 + 0.6), GOLD, P(0, h + 0.58, 0), [0, ry, 0]);
  for (let i = 0; i < nCol * 2; i++) { const lx = -w + (w * 2 * i) / (nCol * 2 - 1); put(L, box(0.3, 0.3, 0.5), 0x2a5a8a, P(lx, h + 0.8, d + 0.2), [0, ry, 0]); put(L, box(0.3, 0.3, 0.5), 0x2a5a8a, P(lx, h + 0.8, -d - 0.2), [0, ry, 0]); }
  // atap bawah & atas
  const rh = h * 0.55;
  put(L, roofGeo(w + 2.2, d + 2.2, rh, 0.45, 0.35), roofCol, P(0, h + 0.9, 0), [0, ry, 0]);
  if (double) {
    put(L, box(w * 1.5, h * 0.42, d * 1.4), RED2, P(0, h + 0.9 + rh * 0.7 + h * 0.21, 0), [0, ry, 0]);
    put(L, box(w * 1.56, 0.4, d * 1.46), JADE, P(0, h + 0.9 + rh * 0.7 + h * 0.42, 0), [0, ry, 0]);
    put(L, roofGeo(w * 0.95 + 1.8, d * 0.9 + 1.6, rh * 1.1, 0.5, 0.18), roofCol, P(0, h + 1.3 + rh * 0.7 + h * 0.42, 0), [0, ry, 0]);
    const topY = h + 1.3 + rh * 0.7 + h * 0.42 + rh * 1.1;
    put(L, box(w * 0.75, 0.5, 0.5), roofCol, P(0, topY, 0), [0, ry, 0]);
    for (const sx of [-1, 1]) put(L, cone(0.45, 1.6, 6), GOLD, P(sx * w * 0.37, topY + 0.6, 0), [0, 0, sx * 0.4]);
  }
}
/** Pagoda bertingkat — atap melengkung tiap lantai. */
function pagoda(L: THREE.BufferGeometry[], x: number, y: number, z: number, w: number, levels: number, roofCol: number, wall = RED) {
  let yy = y, ww = w;
  put(L, box(w * 2.6, 1.0, w * 2.6), MARBLE2, [x, yy + 0.5, z]); yy += 1;
  for (let i = 0; i < levels; i++) {
    const h = w * (i === 0 ? 1.5 : 1.05);
    put(L, cyl(ww * 0.95, ww, h, 8), wall, [x, yy + h / 2, z], [0, PI / 8, 0]);
    put(L, cyl(ww * 1.02, ww * 1.02, 0.3, 8), GOLD, [x, yy + h - 0.1, z], [0, PI / 8, 0]);
    put(L, roofGeo(ww * 1.55, ww * 1.55, ww * 0.55, 0.6, 0.3, 6, 10), roofCol, [x, yy + h, z]);
    yy += h + ww * 0.42; ww *= 0.84;
  }
  put(L, cyl(0.12 * w, 0.18 * w, w * 1.6, 8), GOLD, [x, yy + w * 0.8, z]);
  for (let k = 0; k < 5; k++) put(L, sph(0.22 * w, 8, 6), GOLD2, [x, yy + w * (0.3 + k * 0.28), z]);
}

// ------------------------------------------------------------------ puncak karst
interface Peak { x: number; z: number; r: number; h: number; base: number }
/** Puncak karst organik: lathe dengan profil cembung tinggi + noise per-vertex; warna vertex batu/lumut/hutan. */
function karstPeak(r: () => number, p: Peak, n: (x: number, y: number) => number) {
  const seg = 28, rings = 26;
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= rings; i++) {
    const u = i / rings;
    const rad = p.r * (1.15 - 0.25 * u) * Math.pow(Math.max(0, 1 - Math.pow(u, 3.2)), 0.55) + (u >= 1 ? 0 : 0.01);
    prof.push(new THREE.Vector2(Math.max(0.01, rad), p.base + (p.h - p.base) * u));
  }
  const g0 = new THREE.LatheGeometry(prof, seg);
  const g = g0.toNonIndexed(); g0.dispose();
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  const ph = r() * 100;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const a = Math.atan2(z, x), u = (y - p.base) / (p.h - p.base);
    const k = 1 + (n(a * 2.2 + ph, u * 4) - 0.5) * 0.55 + (n(a * 7 + ph, u * 14) - 0.5) * 0.18;
    const ledge = Math.sin(u * 22 + n(a * 3, ph) * 4) > 0.75 ? 1.06 : 1;
    pos.setXYZ(i, p.x + x * k * ledge, y, p.z + z * k * ledge);
  }
  g.computeVertexNormals();
  const nor = g.getAttribute("normal") as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3), uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), up = nor.getY(i);
    const u = (y - p.base) / (p.h - p.base), a = Math.atan2(z - p.z, x - p.x);
    let R = 0.52, G = 0.52, B = 0.5;                                   // batu abu kebiruan
    const strata = 0.9 + 0.1 * Math.sin(y * 1.3 + n(a * 4, y * 0.1) * 3);
    R *= strata; G *= strata; B *= strata;
    if (n(a * 5, y * 0.4) > 0.6) { R *= 0.72; G *= 0.72; B *= 0.74; }   // noda basah
    const green = Math.max(0, Math.min(1, (up - 0.35) * 2.5)) * (0.55 + 0.45 * n(a * 6 + 3, y * 0.3)) + (u > 0.82 ? 0.6 : 0);
    const gk = Math.min(1, green);
    R = R * (1 - gk) + 0.2 * gk; G = G * (1 - gk) + 0.38 * gk; B = B * (1 - gk) + 0.16 * gk;
    col[i * 3] = R; col[i * 3 + 1] = G; col[i * 3 + 2] = B;
    uv[i * 2] = (a / TAU) * 6; uv[i * 2 + 1] = y / 14;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}
/** Rangkaian pegunungan jauh berlapis (siluet biru). */
function ridgeRing(radius: number, hMin: number, hMax: number, seed: number, color: number) {
  const n = fbmOf(vnoise(seed)), seg = 220;
  const pos: number[] = [], colr: number[] = [];
  const cc = new THREE.Color(color);
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
    const h0 = hMin + (hMax - hMin) * Math.pow(n(a0 * 3, seed), 1.6) * 1.6, h1 = hMin + (hMax - hMin) * Math.pow(n(a1 * 3, seed), 1.6) * 1.6;
    const p = (a: number, rr: number, y: number) => [Math.cos(a) * rr, y, Math.sin(a) * rr];
    const A = p(a0, radius, -80), B = p(a1, radius, -80), C = p(a1, radius - 10, h1), D = p(a0, radius - 10, h0);
    for (const v of [A, B, C, A, C, D]) { pos.push(...v); const k = v[1]! < 0 ? 0.8 : 1; colr.push(cc.r * k, cc.g * k, cc.b * k); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(colr, 3));
  g.computeVertexNormals();
  return g;
}

// ------------------------------------------------------------------ prajurit penjaga statis (instanced)
function guardGeometry(): { lit: THREE.BufferGeometry; } {
  const L: THREE.BufferGeometry[] = [];
  const ARM = 0x2a2226, ARM2 = 0x4a3a3a, SK = 0xe0b896;
  put(L, cyl(0.1, 0.09, 0.8, 8), ARM, [0.12, 0.4, 0]); put(L, cyl(0.1, 0.09, 0.8, 8), ARM, [-0.12, 0.4, 0]);
  put(L, box(0.16, 0.1, 0.26), 0x1a1414, [0.12, 0.05, 0.04]); put(L, box(0.16, 0.1, 0.26), 0x1a1414, [-0.12, 0.05, 0.04]);
  put(L, cyl(0.3, 0.38, 0.55, 10), RED2, [0, 0.82, 0]);                // rok zirah
  put(L, cyl(0.24, 0.27, 0.62, 10), ARM2, [0, 1.3, 0]);               // badan
  for (let i = 0; i < 4; i++) put(L, cyl(0.255 + i * 0.004, 0.265 + i * 0.004, 0.08, 10), i % 2 ? ARM : 0x5a2a22, [0, 1.12 + i * 0.13, 0]);
  put(L, cyl(0.26, 0.26, 0.08, 10), GOLD, [0, 1.06, 0]);
  for (const s of [-1, 1]) { put(L, sph(0.15, 8, 6), ARM, [s * 0.3, 1.56, 0], Z, [1.2, 0.8, 1]); put(L, cyl(0.07, 0.06, 0.6, 6), RED2, [s * 0.33, 1.25, 0.02]); put(L, sph(0.07, 6, 5), SK, [s * 0.33, 0.93, 0.05]); }
  put(L, cyl(0.07, 0.08, 0.12, 8), SK, [0, 1.66, 0]);
  put(L, sph(0.15, 12, 10), SK, [0, 1.84, 0.01], Z, [0.9, 1.05, 0.95]);
  put(L, sph(0.17, 12, 8), 0x3a3434, [0, 1.92, -0.01], Z, [1, 0.75, 1]);                     // helm
  put(L, cone(0.04, 0.3, 6), RED, [0, 2.15, 0]);                                               // jambul
  put(L, box(0.2, 0.06, 0.02), 0x2a1a1a, [0, 1.84, 0.14]);
  // tombak
  put(L, cyl(0.025, 0.025, 3.0, 6), WOOD, [0.36, 1.5, 0.08]);
  put(L, cone(0.06, 0.32, 4), 0xd0d8e0, [0.36, 3.15, 0.08]);
  put(L, cone(0.09, 0.2, 8), RED, [0.36, 2.92, 0.08], [PI, 0, 0]);
  // perisai
  put(L, box(0.5, 0.8, 0.05), RED2, [-0.38, 1.2, 0.2], [0, 0.2, 0]); put(L, sph(0.08, 8, 6), GOLD, [-0.38, 1.25, 0.24]);
  return { lit: mergeList(L) };
}

// ------------------------------------------------------------------ penonton (instanced, bervariasi)
function spectatorGeometry() {
  // REVISI HD: penonton berbentuk utuh — kaki duduk, badan berjubah, lengan terangkat bersorak, kepala, rambut sanggul/topi.
  const L: THREE.BufferGeometry[] = [];
  put(L, box(0.42, 0.18, 0.5), 0xbbbbbb, [0, 0.12, 0.12]);
  put(L, cyl(0.17, 0.27, 0.7, 6), 0xffffff, [0, 0.52, 0]);
  put(L, cyl(0.2, 0.2, 0.08, 6), 0xdddddd, [0, 0.66, 0]);
  for (const s of [-1, 1]) { put(L, cyl(0.05, 0.06, 0.48, 4), 0xffffff, [s * 0.26, 0.98, 0.04], [0, 0, s * -0.35]); put(L, sph(0.06, 4, 3), 0xf0d0b0, [s * 0.35, 1.2, 0.05]); }
  put(L, cyl(0.06, 0.07, 0.1, 4), 0xf0d0b0, [0, 0.93, 0]);
  put(L, sph(0.15, 7, 5), 0xf0d0b0, [0, 1.07, 0]);
  put(L, sph(0.155, 7, 4), 0x222222, [0, 1.12, -0.03], Z, [1, 0.7, 1]);
  put(L, sph(0.07, 4, 3), 0x222222, [0, 1.25, -0.04]);
  return mergeList(L);
}
/** Prajurit Terakota Qin (statis, instanced): zirah lamellar, jubah, kunciran rambut, tombak ji. */
function terracottaGeometry() {
  const L: THREE.BufferGeometry[] = [];
  const CLAY = 0xa8785a, CLAY2 = 0x8a5e44, ARMR = 0x5a4034, SKIN = 0xb88a68;
  for (const s of [-1, 1]) { put(L, cyl(0.11, 0.1, 0.8, 7), CLAY2, [s * 0.14, 0.4, 0]); put(L, box(0.18, 0.1, 0.3), ARMR, [s * 0.14, 0.05, 0.04]); }
  put(L, cyl(0.3, 0.4, 0.6, 10), CLAY, [0, 0.9, 0]);
  put(L, cyl(0.26, 0.3, 0.62, 10), ARMR, [0, 1.42, 0]);
  // REVISI PERFORMA: 40 keping lamellar (box) → 5 cincin zirah (hemat ±60% segitiga, tampilan sama dari jauh)
  for (let i = 0; i < 5; i++) put(L, new THREE.CylinderGeometry(0.295 - i * 0.004, 0.3 - i * 0.004, 0.06, 10, 1, true), 0x3a2a22, [0, 1.2 + i * 0.11, 0]);
  for (const s of [-1, 1]) { put(L, sph(0.15, 8, 6), ARMR, [s * 0.32, 1.68, 0], Z, [1.2, 0.8, 1]); put(L, cyl(0.07, 0.06, 0.62, 6), CLAY, [s * 0.35, 1.36, 0.04]); put(L, sph(0.07, 6, 5), SKIN, [s * 0.35, 1.04, 0.08]); }
  put(L, cyl(0.08, 0.09, 0.12, 8), SKIN, [0, 1.8, 0]);
  put(L, sph(0.16, 9, 7), SKIN, [0, 1.98, 0.01], Z, [0.92, 1.08, 0.96]);
  put(L, sph(0.165, 9, 6), 0x3a2a22, [0, 2.04, -0.02], Z, [1, 0.6, 1]);
  put(L, sph(0.07, 8, 6), 0x3a2a22, [0.06, 2.18, -0.06]);
  put(L, box(0.14, 0.03, 0.02), 0x3a2a22, [0, 1.92, 0.15]);
  put(L, cyl(0.025, 0.025, 3.2, 6), WOOD, [0.38, 1.6, 0.1]);
  put(L, cone(0.06, 0.34, 4), 0x6a7a6a, [0.38, 3.35, 0.1]); put(L, box(0.3, 0.05, 0.03), 0x6a7a6a, [0.48, 3.1, 0.1]);
  return mergeList(L);
}

// ------------------------------------------------------------------ export
export interface ChinaScene { group: THREE.Group; update: (t: number, dt: number) => void }

export function createChinaArena(radius: number, mode: "plaza" | "colosseum"): ChinaScene {
  const R = radius, qin = mode === "colosseum";
  const group = new THREE.Group();
  group.name = qin ? "china-colosseum-75" : "china-plaza";
  const r = rng(qin ? 7501 : 5101);
  const n2 = fbmOf(vnoise(qin ? 75 : 51));
  const m = mats();
  const toon = nearFade(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: m.grad, side: THREE.DoubleSide }), 10);
  const toonFar = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const L: THREE.BufferGeometry[] = [];     // bangunan dekat (toon, memudar dekat kamera)
  const F: THREE.BufferGeometry[] = [];     // bangunan jauh (lambert)
  const G: THREE.BufferGeometry[] = [];     // glow
  const anim: ((t: number, dt: number) => void)[] = [];

  // ---------- lantai arena
  const ft = floorTextures(qin);
  const floorMat = new THREE.MeshLambertMaterial({ map: ft.map, bumpMap: ft.bump, bumpScale: 1.6 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 1.3, 128), floorMat);
  floor.rotation.x = -PI / 2; floor.position.y = 0.002;
  group.add(floor);
  // bingkai lantai (cincin batu marmer ber-profil, TANPA tutup dalam)
  const curb = new THREE.LatheGeometry([new THREE.Vector2(R + 1.2, 0), new THREE.Vector2(R + 1.25, 0.28), new THREE.Vector2(R + 1.6, 0.34), new THREE.Vector2(R + 2.4, 0.3), new THREE.Vector2(R + 2.5, -0.5)].map((v) => v), 128);
  put(L, curb, MARBLE, Z);

  // ---------- tanah luar (halaman paving) dengan tepi jurang bergerigi
  const pave = paveTextures();
  const yardR = qin ? R + 64 : R + 72;
  {
    const seg = 160, rings = 14, pos: number[] = [], uv: number[] = [], col: number[] = [];
    const edge = (a: number) => yardR + (n2(a * 3, 1) - 0.5) * 14;
    const P = (a: number, k: number): [number, number, number] => {
      const e = edge(a), rr = R + 2.4 + (e - R - 2.4) * Math.min(1, k);
      const drop = k > 1 ? -(k - 1) * 70 : 0;
      const rr2 = k > 1 ? e + (k - 1) * 6 + (n2(a * 9, k * 3) - 0.5) * 6 : rr;
      return [Math.cos(a) * rr2, drop - (k > 0.9 && k <= 1 ? (k - 0.9) * 2 : 0), Math.sin(a) * rr2];
    };
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const k0 = j <= 9 ? j / 9 : 1 + (j - 9) / 4, k1 = j + 1 <= 9 ? (j + 1) / 9 : 1 + (j + 1 - 9) / 4;
      const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
      const q = [P(a0, k0), P(a1, k0), P(a1, k1), P(a0, k0), P(a1, k1), P(a0, k1)], ks = [k0, k0, k1, k0, k1, k1];
      q.forEach((v, vi) => {
        pos.push(...v); uv.push(v[0] / 7, v[2] / 7);
        const cliff = ks[vi]! > 1;
        const tone = cliff ? 0.55 + n2(v[0] * 0.2, v[1] * 0.2) * 0.3 : 0.95 + (n2(v[0] * 0.05, v[2] * 0.05) - 0.5) * 0.2;
        col.push(cliff ? tone * 0.9 : tone, cliff ? tone * 0.92 : tone, cliff ? tone * 0.88 : tone * 0.96);
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const yard = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: pave.map, bumpMap: pave.bump, bumpScale: 1.2, vertexColors: true }));
    yard.position.y = -0.01;
    group.add(yard);
  }

  // ---------- pembatas: pagar marmer balustrade (rendah, tidak menghalangi)
  if (!qin) {
    const BR = R + 2.0, posts = 64;
    for (let i = 0; i < posts; i++) {
      const a = (i / posts) * TAU, a2 = ((i + 0.5) / posts) * TAU;
      const gate = Math.abs(Math.sin(a * 2)) < 0.08;    // celah di 4 arah mata angin
      if (gate) continue;
      put(L, box(0.32, 1.2, 0.32), MARBLE, [Math.cos(a) * BR, 0.9, Math.sin(a) * BR], [0, -a, 0]);
      put(L, sph(0.2, 8, 6), MARBLE2, [Math.cos(a) * BR, 1.62, Math.sin(a) * BR], Z, [1, 1.3, 1]);
      const seg = (TAU * BR) / posts;
      put(L, box(0.18, 0.16, seg), MARBLE, [Math.cos(a2) * BR, 1.32, Math.sin(a2) * BR], [0, -a2, 0]);
      put(L, box(0.14, 0.6, seg - 0.4), MARBLE2, [Math.cos(a2) * BR, 0.74, Math.sin(a2) * BR], [0, -a2, 0]);
    }
  }

  // ---------- COLOSSEUM (Lantai 75): dinding arena + tribun terbuka + penonton
  const crowdList: { mesh: THREE.InstancedMesh; base: THREE.Matrix4[]; ph: number[] }[] = [];
  if (qin) {
    const W0 = R + 2.6, wallH = 4.2;
    // dinding podium: lathe sisi dalam saja (tidak ada piringan penutup)
    put(L, new THREE.LatheGeometry([new THREE.Vector2(W0, -0.2), new THREE.Vector2(W0, wallH), new THREE.Vector2(W0 + 0.6, wallH + 0.25), new THREE.Vector2(W0 + 2.2, wallH + 0.25)], 160), 0x5a1a16, Z);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU, c = Math.cos(a), s = Math.sin(a);
      put(L, box(0.5, wallH + 0.4, 0.5), i % 6 === 0 ? GOLD : 0x2a1a1a, [c * (W0 - 0.2), wallH / 2, s * (W0 - 0.2)], [0, -a, 0]);
      if (i % 2 === 0) put(L, box(2.2, 1.4, 0.08), 0x1a1214, [Math.cos(a + 0.065) * (W0 - 0.05), wallH * 0.55, Math.sin(a + 0.065) * (W0 - 0.05)], [0, -a - 0.065 + PI / 2, 0]);
    }
    put(L, new THREE.LatheGeometry([new THREE.Vector2(W0 - 0.1, wallH - 0.25), new THREE.Vector2(W0 - 0.1, wallH + 0.05)], 160), GOLD, Z);
    // tribun bertingkat (permukaan anak tangga terbuka)
    const rows = 13, rowW = 1.7, rowH = 1.05, T0 = W0 + 2.2, Y0 = wallH + 0.25;
    const prof: THREE.Vector2[] = [];
    for (let k = 0; k <= rows; k++) { prof.push(new THREE.Vector2(T0 + k * rowW, Y0 + k * rowH)); prof.push(new THREE.Vector2(T0 + (k + 1) * rowW - 0.02, Y0 + k * rowH)); prof.push(new THREE.Vector2(T0 + (k + 1) * rowW, Y0 + (k + 1) * rowH)); }
    put(L, new THREE.LatheGeometry(prof, 160), MARBLE2, Z);
    const TopR = T0 + (rows + 1) * rowW, TopY = Y0 + (rows + 1) * rowH;
    // dinding luar + menara merah beratap
    put(L, new THREE.LatheGeometry([new THREE.Vector2(TopR, TopY), new THREE.Vector2(TopR, TopY + 3.2), new THREE.Vector2(TopR + 1.4, TopY + 3.2), new THREE.Vector2(TopR + 1.4, -30)], 160), RED2, Z);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + 0.1, x = Math.cos(a) * (TopR + 0.7), z = Math.sin(a) * (TopR + 0.7);
      put(L, box(3.2, 6.5, 3.2), RED, [x, TopY + 3.2, z], [0, -a, 0]);
      put(L, roofGeo(2.6, 2.6, 1.6, 0.6, 0.3, 6, 10), ROOF, [x, TopY + 6.4, z], [0, -a, 0]);
    }
    // tangga lorong vertikal (pemisah sektor) + balkon kaisar di utara
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; for (let k = 0; k <= rows; k++) put(L, box(1.1, 0.2, rowW), MARBLE, [Math.cos(a) * (T0 + (k + 0.5) * rowW), Y0 + k * rowH + 0.1, Math.sin(a) * (T0 + (k + 0.5) * rowW)], [0, -a + PI / 2, 0]); }
    {
      const bz = -(T0 + 5), bw = 8;
      put(L, box(bw * 2, 1.0, 9), MARBLE, [0, Y0 + 3.5, bz]);
      put(L, box(bw * 2 + 0.4, 0.25, 0.3), GOLD, [0, Y0 + 4.1, bz + 4.4]);
      hall(L, 0, Y0 + 4, bz - 1.5, bw * 0.8, 3, 4.2, 0x1a1418, 0, true);
      put(L, box(2.2, 2.6, 1.2), GOLD, [0, Y0 + 5.3, bz + 2.5]);                    // singgasana
      put(L, box(1.8, 1.2, 1.4), RED, [0, Y0 + 4.6, bz + 2.6]);
    }
    // penonton (instanced; tiap baris bergoyang/bersorak)
    const spec = spectatorGeometry();
    const sm = nearFade(new THREE.MeshLambertMaterial({ vertexColors: false }), 10);
    const palette = [0x8a1a1a, 0x1a1a22, 0xc8a040, 0x2a4a6a, 0x5a3a2a, 0x7a6a50, 0x3a5a3a, 0xa83a2a, 0xe0d0b0];
    // REVISI PERFORMA: penonton dikurangi (150 → 76 per baris) + geometri lebih ringan — mencegah crash layar putih di HP.
    const perRow = Math.round(76 * sceneDetail()), total = rows * perRow;
    const mesh = new THREE.InstancedMesh(spec, sm, total);
    mesh.userData["noThin"] = true;   // jumlah sudah diatur lewat perRow (animasi sorak memakai indeks baris)
    const base: THREE.Matrix4[] = [], ph: number[] = [];
    const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), vv = new THREE.Vector3(), ss = new THREE.Vector3(), cc = new THREE.Color();
    let idx = 0;
    for (let k = 0; k < rows; k++) for (let i = 0; i < perRow; i++) {
      const a = (i / perRow) * TAU + k * 0.013 + (r() - 0.5) * 0.01;
      const sector = Math.abs(((a / TAU) * 12) % 1 - 0.5) > 0.44;          // lorong tangga kosong
      const north = Math.sin(a) < -0.9 && k > 2;                           // balkon kaisar
      const rr = T0 + (k + 0.55) * rowW;
      vv.set(Math.cos(a) * rr, Y0 + k * rowH, Math.sin(a) * rr);
      qq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a - PI / 2);
      const sc = sector || north || r() < 0.06 ? 0.0001 : 0.95 + r() * 0.25;
      ss.set(sc, sc, sc);
      mm.compose(vv, qq, ss);
      mesh.setMatrixAt(idx, mm); base.push(mm.clone()); ph.push(r() * TAU);
      mesh.setColorAt(idx, cc.setHex(palette[Math.floor(r() * palette.length)]!).multiplyScalar(0.85 + r() * 0.3));
      idx++;
    }
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false;
    group.add(mesh);
    crowdList.push({ mesh, base, ph });
    // anglo api di atas dinding podium
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + 0.2, x = Math.cos(a) * (W0 + 1.2), z = Math.sin(a) * (W0 + 1.2);
      put(L, cyl(0.55, 0.3, 0.6, 10), 0x3a2a1a, [x, wallH + 0.55, z]); put(L, cyl(0.06, 0.12, 0.4, 6), 0x2a1a10, [x, wallH + 0.25, z]);
      put(G, cone(0.4, 0.9, 7), 0xff8a2a, [x, wallH + 1.25, z]);
      const gl = glowSprite(0xff7a28, 3.2, 0.6); gl.position.set(x, wallH + 1.4, z); group.add(gl);
      anim.push((t) => { gl.material.opacity = 0.5 + Math.sin(t * 9 + i) * 0.12; });
    }
    // REVISI HD luar Colosseum Qin: formasi Pasukan Terakota berbaris di 4 penjuru, kereta perang berkuda 4,
    // menara pengawas beratap, genderang perang raksasa, dan jalan kekaisaran berpanji.
    {
      const army = terracottaGeometry();
      const spotsA: [number, number, number][] = [];
      for (const a0 of [PI / 2, 0, PI, PI * 1.25, PI * 1.75, PI * 0.25, PI * 0.75]) {
        const fx = Math.cos(a0), fz = Math.sin(a0), rx = -fz, rz = fx, d0 = TopR + 9;
        for (let row = 0; row < 5; row++) for (let col = -5; col <= 5; col++) {
          const d = d0 + row * 2.0, o = col * 1.5;
          spotsA.push([fx * d + rx * o, fz * d + rz * o, Math.atan2(-fx, -fz) + PI]);
        }
        // kereta perang di depan formasi
        const cx = fx * (d0 - 3.5), cz = fz * (d0 - 3.5), ry = Math.atan2(fx, fz) + PI;
        const c2 = Math.cos(ry), s2 = Math.sin(ry), Pp = (lx: number, ly: number, lz: number): V3 => [cx + lx * c2 + lz * s2, ly, cz - lx * s2 + lz * c2];
        put(L, box(2.2, 0.9, 1.8), 0x5a3a24, Pp(0, 1.2, -1.2), [0, ry, 0]); put(L, sph(1.0, 10, 6), 0x7a1a14, Pp(0, 2.4, -1.2), Z, [1.1, 0.25, 1.1]); put(L, cyl(0.05, 0.05, 1.3, 6), WOOD, Pp(0, 1.8, -1.2));
        for (const sx of [-1, 1]) { put(L, tor(0.8, 0.08, TAU, 14), 0x3a2a18, Pp(sx * 1.25, 0.8, -1.2), [0, ry + PI / 2, 0]); for (let k = 0; k < 4; k++) put(L, box(0.05, 1.5, 0.05), 0x3a2a18, Pp(sx * 1.25, 0.8, -1.2), [k * PI / 4, ry + PI / 2, 0]); }
        put(L, box(0.12, 0.12, 3.2), WOOD, Pp(0, 1.0, 0.6), [0, ry, 0]);
        for (let h = 0; h < 4; h++) { const hx = (h - 1.5) * 0.75; put(L, sph(0.42, 9, 7), 0x8a6a4a, Pp(hx, 1.45, 1.6), [0, ry, 0], [0.7, 0.7, 1.5]); put(L, sph(0.2, 8, 6), 0x8a6a4a, Pp(hx, 2.1, 2.45), [0, ry, 0], [0.8, 1, 1.5]); for (const lz of [1.1, 2.1]) for (const lx of [-0.18, 0.18]) put(L, cyl(0.07, 0.05, 1.1, 5), 0x7a5a3a, Pp(hx + lx, 0.55, lz)); }
      }
      const imA = new THREE.InstancedMesh(army, toon, spotsA.length);
      const mA = new THREE.Matrix4(), qA = new THREE.Quaternion(), vA = new THREE.Vector3(), sA = new THREE.Vector3(1.1, 1.1, 1.1);
      spotsA.forEach(([x, z, ry], i) => { mA.compose(vA.set(x, 0, z), qA.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), sA); imA.setMatrixAt(i, mA); });
      imA.instanceMatrix.needsUpdate = true; group.add(imA);
      // menara pengawas & genderang perang
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + PI / 8, x = Math.cos(a) * (TopR + 28), z = Math.sin(a) * (TopR + 28);
        put(L, box(4.5, 1.2, 4.5), MARBLE2, [x, 0.6, z]); for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]] as const) put(L, cyl(0.3, 0.34, 11, 8), RED2, [x + dx, 6.7, z + dz]);
        put(L, box(4.8, 0.5, 4.8), 0x2a1a1a, [x, 12.2, z]); put(L, box(4.2, 1.4, 4.2), RED, [x, 13.1, z]); put(L, roofGeo(3.2, 3.2, 2.2, 0.6, 0.3, 6, 10), ROOF, [x, 13.8, z], [0, -a, 0]);
        put(G, sph(0.5, 8, 6), 0xff8a3a, [x, 13.2, z + 2.2]);
        const dx = Math.cos(a + 0.12) * (TopR + 20), dz = Math.sin(a + 0.12) * (TopR + 20);
        put(L, cyl(1.5, 1.5, 1.6, 16), 0x7a1a14, [dx, 2.6, dz], [PI / 2, -a, 0]); put(L, cyl(1.55, 1.55, 0.1, 16), 0xe8d8b0, [dx, 2.6, dz], [PI / 2, -a, 0]);
        for (const sx of [-1, 1]) put(L, box(0.2, 2.4, 0.2), WOOD, [dx + Math.cos(a + PI / 2) * sx * 1.3, 1.2, dz + Math.sin(a + PI / 2) * sx * 1.3]);
      }
      // jalan kekaisaran (selatan) berpaving merah
      put(L, box(10, 0.08, 34), 0x6a2a20, [0, 0.05, TopR + 20]);
    }
    // panji hitam-merah Qin di dinding luar
    const banMat = new THREE.MeshLambertMaterial({ map: bannerTexture("#141014", "#c8a040", "秦"), side: THREE.DoubleSide, transparent: true });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU, x = Math.cos(a) * (TopR + 0.2), z = Math.sin(a) * (TopR + 0.2);
      put(L, cyl(0.07, 0.07, 9, 6), 0x2a1a10, [x, TopY + 4.5, z]);
      const bg = new THREE.PlaneGeometry(1.4, 4.2, 1, 8); bg.translate(0.75, -2.1, 0);
      const ban = new THREE.Mesh(bg, banMat); ban.position.set(x, TopY + 8.6, z); ban.rotation.y = -a + PI / 2; group.add(ban);
      const p0 = (bg.getAttribute("position") as THREE.BufferAttribute).array.slice();
      anim.push((t) => { const p = bg.getAttribute("position") as THREE.BufferAttribute; for (let v = 0; v < p.count; v++) { const xx = p0[v * 3]!; p.setZ(v, Math.sin(t * 3 + xx * 2 + i) * 0.25 * xx); } p.needsUpdate = true; });
    }
  }

  // ---------- PLAZA (Lantai 51-74): tangga istana, gapura, lentera, singa, penjaga, pinus
  if (!qin) {
    const PZ = -(R + 46);   // istana utama di utara (depan pandangan awal)
    // teras marmer 3 tingkat + tangga besar + lantai ramp naga tengah
    for (let k = 0; k < 3; k++) {
      const w = 46 - k * 7, d = 18 - k * 3, y = k * 3.2, z = PZ - k * 3;
      put(L, box(w * 2, 3.2, d * 2), k % 2 ? MARBLE2 : MARBLE, [0, y + 1.6, z]);
      for (let i = 0; i < Math.round(w * 1.4); i++) { const x = -w + (i + 0.5) * (2 * w / Math.round(w * 1.4)); put(L, box(0.28, 0.9, 0.28), MARBLE, [x, y + 3.65, z + d - 0.2]); }
      put(L, box(w * 2, 0.2, 0.25), MARBLE2, [0, y + 4.0, z + d - 0.2]);
      // tangga
      for (let s = 0; s < 8; s++) put(L, box(16, 0.4, 0.9), MARBLE, [0, y + 0.2 + s * 0.4, z + d + 7.2 - s * 0.9]);
      put(L, box(4, 0.25, 7.6), 0xc8b890, [0, y + 1.7, z + d + 3.6], [0.4, 0, 0]);                // ramp ukiran naga
    }
    hall(L, 0, 9.6, PZ - 7, 22, 9, 8.5, ROOF_Y, 0, true);
    hall(L, -40, 3.2, PZ + 2, 9, 6, 6.5, ROOF_Y, 0.35, true);
    hall(L, 40, 3.2, PZ + 2, 9, 6, 6.5, ROOF_Y, -0.35, true);
    // menara genderang & lonceng di samping
    pagoda(L, -58, 0, PZ + 20, 3.2, 3, ROOF_Y); pagoda(L, 58, 0, PZ + 20, 3.2, 3, ROOF_Y);
    // REVISI HD depan kuil: karpet merah di tangga, papan nama emas, kepala naga di sudut teras, lampu batu,
    // patung bangau & kura-kura perunggu, pot bonsai, gerbang dalam berpintu paku emas, dan anglo dupa besar berasap.
    {
      for (let k = 0; k < 3; k++) { const y = k * 3.2, z = PZ - k * 3, d = 18 - k * 3, w = 46 - k * 7; put(L, box(5.2, 0.06, 7.8), 0x8a1a16, [0, y + 1.82, z + d + 3.6], [0.4, 0, 0]); for (const sx of [-1, 1]) { put(L, box(0.9, 0.9, 1.6), MARBLE2, [sx * w, y + 2.6, z + d + 0.4]); put(L, cone(0.3, 0.9, 6), MARBLE, [sx * w, y + 2.6, z + d + 1.6], [PI / 2, 0, 0]); } }
      put(L, box(7, 2.2, 0.3), 0x1a2a4a, [0, 9.6 + 8.5 + 0.2, PZ - 7 + 9.4]); put(L, box(6.2, 1.6, 0.34), GOLD, [0, 9.6 + 8.5 + 0.2, PZ - 7 + 9.4], Z, [1, 1, 0.5]);
      for (let i = 0; i < 6; i++) { const lx = -6.5 + i * 2.6; put(L, box(2.2, 6.4, 0.2), 0x7a1a14, [lx, 9.6 + 3.2, PZ - 7 + 8.45]); for (let a2 = 0; a2 < 5; a2++) for (let b2 = 0; b2 < 3; b2++) put(L, sph(0.09, 6, 4), GOLD2, [lx - 0.6 + b2 * 0.6, 9.6 + 1 + a2 * 1.1, PZ - 7 + 8.58]); }
      for (const sx of [-1, 1]) {
        for (let k = 0; k < 4; k++) { const x = sx * 13, z = PZ + 24 - k * 6; put(L, box(1.1, 0.4, 1.1), MARBLE2, [x, 0.2, z]); put(L, cyl(0.22, 0.3, 1.6, 8), MARBLE, [x, 1.2, z]); put(L, box(1.0, 0.9, 1.0), MARBLE2, [x, 2.4, z]); put(G, box(0.6, 0.5, 0.6), 0xffb050, [x, 2.4, z]); put(L, roofGeo(0.8, 0.8, 0.5, 0.5, 0.2, 4, 6), 0x5a5448, [x, 2.85, z]); }
        const cx = sx * 16, cz = PZ + 16;
        put(L, sph(0.45, 10, 8), 0x5a4a2a, [cx, 2.2, cz], Z, [0.8, 1, 1.4]); put(L, cyl(0.07, 0.07, 1.6, 6), 0x5a4a2a, [cx, 1.1, cz]); put(L, cyl(0.06, 0.04, 1.2, 6), 0x5a4a2a, [cx, 3.0, cz + 0.4], [-0.5, 0, 0]); put(L, cone(0.06, 0.4, 5), 0x3a2a14, [cx, 3.5, cz + 0.9], [PI / 2, 0, 0]);
        put(L, sph(0.8, 10, 6), 0x4a4228, [cx + sx * 3, 0.5, cz + 2], Z, [1.2, 0.5, 1.4]); put(L, sph(0.3, 8, 6), 0x4a4228, [cx + sx * 3, 0.6, cz + 3.3]);
        for (let k = 0; k < 3; k++) { const px = sx * (22 + k * 5), pz = PZ + 23; put(L, cyl(0.7, 0.5, 0.9, 10), 0x2a5a8a, [px, 0.45, pz]); put(L, cyl(0.08, 0.12, 1.0, 6), 0x4a3020, [px, 1.4, pz]); put(L, sph(0.7, 9, 6), 0x2a6a32, [px + 0.3, 2.1, pz], Z, [1.4, 0.55, 1]); put(L, sph(0.5, 9, 6), 0x347a3a, [px - 0.3, 2.6, pz], Z, [1.3, 0.5, 1]); }
      }
      put(L, cyl(1.6, 1.3, 2.2, 14), 0x5a4a28, [0, 1.3, PZ + 30]); put(L, cyl(1.8, 1.8, 0.25, 14), GOLD, [0, 2.4, PZ + 30]);
      for (let k = 0; k < 4; k++) { const a2 = (k / 4) * TAU + PI / 4; put(L, cyl(0.16, 0.12, 1.2, 6), 0x4a3a20, [Math.cos(a2) * 1.1, 0.1, PZ + 30 + Math.sin(a2) * 1.1]); }
      put(L, roofGeo(1.6, 1.6, 1.1, 0.6, 0.3, 5, 8), 0x4a3a20, [0, 3.6, PZ + 30]); put(L, cyl(0.2, 0.2, 1.2, 6), 0x4a3a20, [0, 3.0, PZ + 30]);
      put(G, sph(0.9, 10, 8), 0xff9030, [0, 2.6, PZ + 30]);
      const smoke = puffTexture();
      for (let k = 0; k < 5; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smoke, transparent: true, opacity: 0.35, depthWrite: false, color: 0xd8d4cc })); group.add(sp); const ph = k / 5; anim.push((t) => { const u = (t * 0.18 + ph) % 1; sp.position.set(Math.sin(t * 0.7 + k) * 0.6 * u, 3.6 + u * 9, PZ + 30); sp.scale.setScalar(1.5 + u * 5); sp.material.opacity = 0.4 * (1 - u); }); }
    }
    // gapura pailou di Timur, Barat, Selatan
    for (const [a, w] of [[0, 1], [PI, 1], [PI / 2, 1.2]] as const) {
      const gx = Math.cos(a) * (R + 9), gz = Math.sin(a) * (R + 9), ry = -a + PI / 2;
      const c = Math.cos(ry), s = Math.sin(ry);
      for (const lx of [-4.5, -1.6, 1.6, 4.5].map((v) => v * w)) {
        const h = Math.abs(lx) < 2 * w ? 7 : 5.6;
        put(L, cyl(0.32, 0.36, h, 10), RED, [gx + lx * c, h / 2, gz - lx * s]);
        put(L, box(0.9, 0.6, 0.9), MARBLE, [gx + lx * c, 0.3, gz - lx * s], [0, ry, 0]);
      }
      put(L, box(10 * w, 0.6, 0.6), JADE, [gx, 6.4, gz], [0, ry, 0]); put(L, box(10 * w, 0.18, 0.7), GOLD, [gx, 6.0, gz], [0, ry, 0]);
      put(L, box(3.6 * w, 1.0, 0.25), 0x1a2a3a, [gx, 5.3, gz], [0, ry, 0]); put(L, box(3.2 * w, 0.7, 0.28), GOLD, [gx, 5.3, gz], [0, ry, 0], [1, 1, 0.5]);
      put(L, roofGeo(3.0 * w, 1.1, 1.2, 0.7, 0.3, 5, 10), ROOF_Y, [gx, 7.1, gz], [0, ry, 0]);
      for (const lx of [-4.5 * w, 4.5 * w]) put(L, roofGeo(1.4, 0.9, 0.9, 0.6, 0.3, 4, 8), ROOF_Y, [gx + lx * c, 5.9, gz - lx * s], [0, ry, 0]);
    }
    // singa batu penjaga di kaki tangga
    for (const sx of [-1, 1]) {
      const x = sx * 10, z = PZ + 26;
      put(L, box(2.2, 1.6, 2.2), MARBLE2, [x, 0.8, z]);
      put(L, sph(0.9, 12, 10), 0x7a7468, [x, 2.4, z - 0.2], Z, [0.9, 1.1, 1]); put(L, sph(0.75, 12, 10), 0x7a7468, [x, 3.5, z + 0.3]);
      put(L, sph(0.85, 10, 8), 0x5a5448, [x, 3.6, z + 0.1], Z, [1.15, 1, 0.9]);
      put(L, sph(0.35, 8, 6), 0x8a8478, [x + sx * 0.5, 2.0, z + 0.8]);
    }
    // ding perunggu & pembakar dupa
    for (const sx of [-1, 1]) { const x = sx * 20, z = PZ + 25; put(L, sph(1.3, 14, 10), 0x5a4a28, [x, 1.8, z], Z, [1, 0.8, 1]); for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; put(L, cyl(0.14, 0.1, 1.4, 6), 0x4a3a20, [x + Math.cos(a) * 0.8, 0.7, z + Math.sin(a) * 0.8]); } put(G, sph(0.6, 8, 6), 0xffa040, [x, 2.6, z]); }
    // lentera tiang merah (glow) mengelilingi arena
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU + PI / 20, x = Math.cos(a) * (R + 5.5), z = Math.sin(a) * (R + 5.5);
      put(L, cyl(0.1, 0.14, 5.5, 8), 0x2a1a14, [x, 2.75, z]); put(L, box(1.4, 0.12, 0.12), 0x2a1a14, [x, 5.4, z], [0, -a, 0]);
      put(G, sph(0.42, 12, 10), 0xff4a2a, [x + Math.cos(a) * 0.55, 4.8, z + Math.sin(a) * 0.55], Z, [1, 1.2, 1]);
      put(L, cyl(0.2, 0.2, 0.12, 8), GOLD, [x + Math.cos(a) * 0.55, 5.25, z + Math.sin(a) * 0.55]);
      const gl = glowSprite(0xff6a3a, 2.2, 0.5); gl.position.set(x + Math.cos(a) * 0.55, 4.8, z + Math.sin(a) * 0.55); group.add(gl);
    }
    // pinus & cemara di halaman
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU, rr = R + 14 + r() * 40, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if (z < PZ + 30 && Math.abs(x) < 50) continue;
      pine(L, x, 0, z, 1 + r() * 0.6, r);
    }
    // panji merah berkibar di sepanjang teras
    const banMat = new THREE.MeshLambertMaterial({ map: bannerTexture("#a01e18", "#e8b840", "龍"), side: THREE.DoubleSide });
    for (let i = 0; i < 10; i++) {
      const x = -36 + i * 8, z = PZ + 21;
      put(L, cyl(0.08, 0.08, 10, 6), 0x2a1a10, [x, 5, z]); put(G, sph(0.18, 8, 6), GOLD2, [x, 10.1, z]);
      const bg = new THREE.PlaneGeometry(1.3, 4.5, 1, 8); bg.translate(0.7, -2.2, 0);
      const ban = new THREE.Mesh(bg, banMat); ban.position.set(x, 9.8, z); group.add(ban);
      const p0 = (bg.getAttribute("position") as THREE.BufferAttribute).array.slice();
      anim.push((t) => { const p = bg.getAttribute("position") as THREE.BufferAttribute; for (let v = 0; v < p.count; v++) { const xx = p0[v * 3]!; p.setZ(v, Math.sin(t * 3 + xx * 2 + i) * 0.28 * xx); } p.needsUpdate = true; });
    }
  }

  // ---------- prajurit penjaga berbaris (instanced)
  {
    const gg = guardGeometry();
    const spots: [number, number, number][] = [];
    if (!qin) {
      const PZ = -(R + 46);
      for (let i = 0; i < 16; i++) { const z = PZ + 30 - i * 0.0; spots.push([-9 + (i % 8) * 0 - 1.5, PZ + 22 + 1.6 * (i % 8), 0]); spots.push([9 + 1.5, PZ + 22 + 1.6 * (i % 8), 0]); void z; }
      for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU + PI / 28; if (Math.abs(Math.sin(a * 2)) < 0.15) continue; spots.push([Math.cos(a) * (R + 4), Math.sin(a) * (R + 4), -a - PI / 2]); }
      for (let i = 0; i < 24; i++) spots.push([-30 + (i % 12) * 5, PZ + 14 + Math.floor(i / 12) * 0, 0]);
      for (const a of [0, PI, PI / 2]) for (const s of [-1, 1]) { const gx = Math.cos(a) * (R + 9) + Math.cos(a + PI / 2) * s * 6, gz = Math.sin(a) * (R + 9) + Math.sin(a + PI / 2) * s * 6; spots.push([gx, gz, Math.atan2(-gx, -gz)]); }
    } else {
      for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; spots.push([Math.cos(a) * (R + 3.6), Math.sin(a) * (R + 3.6), Math.atan2(-Math.cos(a), -Math.sin(a))]); }
    }
    const im = new THREE.InstancedMesh(gg.lit, toon, spots.length);
    const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), vv = new THREE.Vector3(), ss = new THREE.Vector3(1.05, 1.05, 1.05);
    spots.forEach(([x, z, ry], i) => {
      const yy = qin ? 4.45 : terraceY(x, z, R);
      mm.compose(vv.set(x, yy, z), qq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), ss);
      im.setMatrixAt(i, mm);
    });
    im.instanceMatrix.needsUpdate = true;
    group.add(im);
  }

  // ---------- pemandangan jauh: lautan awan, puncak karst, kuil tebing, air terjun, pegunungan berlapis
  const peaks: Peak[] = [];
  {
    const nP = vnoise(qin ? 991 : 551);
    const peakGeos: THREE.BufferGeometry[] = [];
    const placed: Peak[] = [];
    let tries = 0;
    while (placed.length < 46 && tries++ < 900) {
      const a = r() * TAU, dist = 150 + r() * 260;
      const x = Math.cos(a) * dist, z = Math.sin(a) * dist;
      if (!qin && z < -(R + 30) && z > -(R + 120) && Math.abs(x) < 80) continue;   // jangan tutupi istana
      const rad = 10 + r() * 16 + dist * 0.03, h = 30 + r() * 70 + (dist > 300 ? 40 : 0);
      if (placed.some((p) => Math.hypot(p.x - x, p.z - z) < (p.r + rad) * 0.85)) continue;
      placed.push({ x, z, r: rad, h, base: -120 });
    }
    // beberapa puncak dekat & tinggi di sisi kiri-kanan pandangan (bingkai sinematik)
    for (const [x, z, rad, h] of [[-120, -150, 18, 120], [130, -170, 22, 110], [-190, -40, 20, 95], [200, 10, 24, 100], [-150, 140, 18, 85], [170, 160, 20, 90]] as const) placed.push({ x, z, r: rad, h, base: -120 });
    for (const p of placed) { peakGeos.push(karstPeak(r, p, nP)); peaks.push(p); }
    // REVISI HD: titik air terjun diambil dari permukaan tebing ASLI (sampling vertex) agar air menempel ke tebing,
    // keluar dari mata air di teras batu — tidak lagi "melayang tiba-tiba" di pucuk tebing.
    const nearIdx = placed.map((p, i) => ({ i, d: Math.hypot(p.x, p.z) })).sort((a, b) => a.d - b.d).slice(0, 12).map((o) => o.i);
    const fallSpots: { p: Peak; a: number; ySrc: number; rSrc: number; yMid: number; rMid: number; yLow: number; rLow: number }[] = [];
    const surfR = (g: THREE.BufferGeometry, p: Peak, a: number, y0: number, y1: number) => {
      const pos = g.getAttribute("position") as THREE.BufferAttribute; let best = 0;
      for (let v = 0; v < pos.count; v++) {
        const y = pos.getY(v); if (y < y0 || y > y1) continue;
        const dx = pos.getX(v) - p.x, dz = pos.getZ(v) - p.z;
        let da = Math.atan2(dz, dx) - a; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) < 0.22) best = Math.max(best, Math.hypot(dx, dz));
      }
      return best || p.r;
    };
    // REVISI v5: air terjun jauh lebih banyak — 11 tebing terdekat punya air terjun, 5 terdekat punya DUA (kembar kiri-kanan)
    const wfList: [number, number][] = [];
    nearIdx.slice(0, 11).forEach((pi, k) => { wfList.push([pi, k % 2 ? 0.45 : -0.45]); if (k < 5) wfList.push([pi, k % 2 ? -0.75 : 0.75]); });
    wfList.forEach(([pi, side]) => {
      const p = placed[pi]!, g = peakGeos[pi]!;
      const a = Math.atan2(-p.z, -p.x) + side;       // menghadap arena (terlihat pemain)
      const H = p.h - p.base, ySrc = p.base + H * 0.68, yMid = p.base + H * 0.42, yLow = -36;
      fallSpots.push({ p, a, ySrc, rSrc: surfR(g, p, a, ySrc - 3, ySrc + 3), yMid, rMid: surfR(g, p, a, yMid - 3, yMid + 3), yLow, rLow: surfR(g, p, a, yLow - 4, yLow + 4) });
    });
    // gabung puncak
    let total = 0; for (const g of peakGeos) total += g.getAttribute("position").count;
    const P = new Float32Array(total * 3), N = new Float32Array(total * 3), C = new Float32Array(total * 3), U = new Float32Array(total * 2);
    let o = 0;
    for (const g of peakGeos) { const c = g.getAttribute("position").count; P.set(g.getAttribute("position").array as Float32Array, o * 3); N.set(g.getAttribute("normal").array as Float32Array, o * 3); C.set(g.getAttribute("color").array as Float32Array, o * 3); U.set(g.getAttribute("uv").array as Float32Array, o * 2); o += c; g.dispose(); }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute("position", new THREE.BufferAttribute(P, 3)); pg.setAttribute("normal", new THREE.BufferAttribute(N, 3)); pg.setAttribute("color", new THREE.BufferAttribute(C, 3)); pg.setAttribute("uv", new THREE.BufferAttribute(U, 2));
    const rt = rockTexture();
    group.add(new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ vertexColors: true, map: rt })));
    // pinus di lereng & puncak (instanced)
    const treeG = (() => { const T: THREE.BufferGeometry[] = []; put(T, cyl(0.25, 0.4, 2.4, 6), 0x4a3020, [0, 1.2, 0]); for (let k = 0; k < 4; k++) put(T, cone(2.2 - k * 0.45, 2.2, 8), k % 2 ? 0x2a5a2a : 0x1e4a24, [0, 2.2 + k * 1.3, 0]); return mergeList(T); })();
    const trees = new THREE.InstancedMesh(treeG, new THREE.MeshLambertMaterial({ vertexColors: true }), 700);
    const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), vv = new THREE.Vector3(), ss = new THREE.Vector3();
    let ti = 0;
    for (const p of peaks) {
      const cnt = 12 + Math.floor(r() * 6);
      for (let k = 0; k < cnt && ti < 700; k++) {
        const u = 0.55 + r() * 0.45, a = r() * TAU;
        const rad = p.r * (1.15 - 0.25 * u) * Math.pow(Math.max(0, 1 - Math.pow(u, 3.2)), 0.55) * 0.85;
        const s = 0.7 + r() * 0.9;
        mm.compose(vv.set(p.x + Math.cos(a) * rad, p.base + (p.h - p.base) * u - 0.5, p.z + Math.sin(a) * rad), qq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * TAU), ss.set(s, s * (0.9 + r() * 0.4), s));
        trees.setMatrixAt(ti++, mm);
      }
    }
    trees.count = ti; trees.instanceMatrix.needsUpdate = true;
    group.add(trees);
    // kuil & pagoda tinggi di puncak / tebing (beberapa puncak terdekat)
    const sorted = [...peaks].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).slice(0, 12);
    sorted.forEach((p, i) => {
      if (i % 3 === 0) pagoda(F, p.x, p.h - 1.5, p.z, 2.4 + r() * 1, 4 + Math.floor(r() * 3), i % 2 ? 0x2a3a3a : ROOF_Y);
      else hall(F, p.x, p.h - 1, p.z, 5 + r() * 2, 3.5, 4, i % 2 ? 0x2a3a3a : ROOF_Y, Math.atan2(-p.x, -p.z), true);
      // tangga batu zigzag di tebing + jembatan gantung ke puncak tetangga
      for (let k = 0; k < 14; k++) { const a = Math.atan2(-p.z, -p.x) + Math.sin(k * 0.9) * 0.5, u = 1 - k * 0.045; const rad = p.r * (1.15 - 0.25 * u) * Math.pow(Math.max(0, 1 - Math.pow(u, 3.2)), 0.55) + 0.6; put(F, box(2.2, 0.4, 1.2), 0xa09888, [p.x + Math.cos(a) * rad, p.base + (p.h - p.base) * u - 1.5, p.z + Math.sin(a) * rad], [0, -a, 0]); }
      const lg = glowSprite(0xffa050, 3, 0.45); lg.position.set(p.x, p.h + 3, p.z); group.add(lg);
    });
    // air terjun bertingkat: mata air di teras tebing -> jatuhan atas -> kolam teras tengah -> jatuhan panjang ke lautan awan
    const wf = waterfallTexture(), mistTex = puffTexture();
    fallSpots.forEach((f, i) => {
      const { p, a } = f, ca = Math.cos(a), sa = Math.sin(a);
      const at = (rr: number, y: number): THREE.Vector3 => new THREE.Vector3(p.x + ca * rr, y, p.z + sa * rr);
      // teras batu + kolam mata air + kuil kecil penjaga mata air
      const src = at(f.rSrc + 1.6, f.ySrc);
      put(F, box(9, 1.6, 6), 0x8a8478, [src.x, f.ySrc - 0.8, src.z], [0, -a + PI / 2, 0]);
      put(F, box(7.6, 0.25, 4.6), 0x3a7a98, [src.x, f.ySrc + 0.05, src.z], [0, -a + PI / 2, 0]);
      for (let k = 0; k < 6; k++) { const o = (k - 2.5) * 1.4; put(F, sph(0.7, 7, 5), 0x6a665c, [src.x - sa * o + ca * 2.6, f.ySrc + 0.2, src.z + ca * o + sa * 2.6], Z, [1.2, 0.6, 1]); }
      hall(F, src.x - ca * 2.2 + sa * 3.2, f.ySrc, src.z - sa * 2.2 - ca * 3.2, 2, 1.6, 2.4, i % 2 ? 0x2a3a3a : ROOF_Y, -a - PI / 2, false);
      const mkFall = (yTop: number, yBot: number, rTop: number, rBot: number, w: number, op: number, speed: number) => {
        const top = at(rTop + 2.4, yTop), bot = at(rBot + 2.4, yBot);
        const len = top.distanceTo(bot), mid = top.clone().add(bot).multiplyScalar(0.5);
        const tex = wf.clone(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, Math.max(2, len / 14)); tex.needsUpdate = true;
        const wm = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, fog: true });
        // tirai air melengkung (cembung ke luar) menempel kontur tebing, sedikit miring mengikuti lereng
        const g = new THREE.CylinderGeometry(w, w * 1.25, len, 10, 6, true, -0.55, 1.1);
        const m = new THREE.Mesh(g, wm);
        m.rotation.order = "YXZ";
        m.rotation.set(-Math.atan2(rBot - rTop, yTop - yBot), Math.atan2(ca, sa), 0);
        m.position.set(mid.x - ca * w, mid.y, mid.z - sa * w);
        group.add(m);
        anim.push((t) => { tex.offset.y = t * speed + i * 0.37; });
        return bot;
      };
      mkFall(f.ySrc, f.yMid + 0.5, f.rSrc, f.rMid, 2.2, 0.9, 1.6);
      // kolam teras tengah (tempat air jatuh lalu tumpah lagi)
      const midP = at(f.rMid + 2.2, f.yMid);
      put(F, cyl(4.2, 3.4, 1.4, 12), 0x7a766a, [midP.x, f.yMid - 0.7, midP.z]);
      put(F, cyl(3.7, 3.7, 0.2, 12), 0x4a8aa8, [midP.x, f.yMid + 0.02, midP.z]);
      mkFall(f.yMid, f.yLow, f.rMid, Math.max(f.rMid, f.rLow), 3.2, 0.85, 2.1);
      // kabut percikan di dasar tiap jatuhan + pelangi tipis
      for (const [mp, sz] of [[midP, 9], [at(Math.max(f.rMid, f.rLow) + 3, -30), 26]] as const) {
        for (let k = 0; k < 3; k++) {
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, opacity: 0.55, depthWrite: false, color: 0xf4fbff }));
          sp.scale.set(sz, sz * 0.55, 1); sp.position.set(mp.x + (k - 1) * sz * 0.2, mp.y + 1 + k, mp.z); group.add(sp);
          const ph = r() * TAU; anim.push((t) => { sp.material.opacity = 0.4 + Math.sin(t * 1.7 + ph) * 0.15; sp.scale.x = sz * (1 + Math.sin(t * 1.1 + ph) * 0.08); });
        }
      }
      const bow = new THREE.Mesh(new THREE.TorusGeometry(7, 0.35, 4, 24, PI), new THREE.MeshBasicMaterial({ color: 0xffe8c0, transparent: true, opacity: 0.16, depthWrite: false }));
      bow.position.set(midP.x, f.yMid - 6, midP.z); bow.rotation.y = -a + PI / 2; group.add(bow);
    });
    // pegunungan jauh berlapis (biru memudar)
    group.add(new THREE.Mesh(ridgeRing(470, 30, 95, 3, 0x7a90a8), new THREE.MeshBasicMaterial({ vertexColors: true, fog: true })));
    group.add(new THREE.Mesh(ridgeRing(430, 10, 60, 9, 0x5e7890), new THREE.MeshLambertMaterial({ vertexColors: true })));
  }
  // lautan awan di jurang + kepulan awan di antara puncak
  {
    const ct = cloudTexture();
    const seaMat = new THREE.MeshBasicMaterial({ map: ct, transparent: true, opacity: 0.95, depthWrite: false, color: qin ? 0xffd8c0 : 0xffffff });
    ct.repeat.set(5, 5);
    const sea = new THREE.Mesh(new THREE.RingGeometry(yardR + 4, 520, 96, 1), seaMat);
    sea.rotation.x = -PI / 2; sea.position.y = -34; group.add(sea);
    const sea2 = new THREE.Mesh(new THREE.RingGeometry(yardR - 6, 520, 96, 1), new THREE.MeshBasicMaterial({ color: qin ? 0xe0b8a0 : 0xdfe8ef, fog: true }));
    sea2.rotation.x = -PI / 2; sea2.position.y = -48; group.add(sea2);
    anim.push((t) => { ct.offset.set(t * 0.004, t * 0.002); });
    const puff = puffTexture();
    for (let i = 0; i < 44; i++) {
      const a = r() * TAU, d = yardR + 25 + r() * 300;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, opacity: 0.55 + r() * 0.3, depthWrite: false, color: qin ? 0xffe0c8 : 0xffffff }));
      const s = 40 + r() * 70; sp.scale.set(s, s * 0.45, 1);
      sp.position.set(Math.cos(a) * d, -20 + r() * 40, Math.sin(a) * d);
      group.add(sp);
      const sp0 = sp.position.x, ph = r() * TAU;
      anim.push((t) => { sp.position.x = sp0 + Math.sin(t * 0.03 + ph) * 8; });
    }
  }

  // ---------- burung: bangau putih (besar, mengepak lambat) + kawanan layang-layang
  {
    const bodyG = new THREE.SphereGeometry(0.5, 10, 8).scale(0.45, 0.4, 1.6);
    const neck = new THREE.CylinderGeometry(0.05, 0.08, 1.0, 6).rotateX(-1.0).translate(0, 0.35, 0.95);
    const head = new THREE.SphereGeometry(0.12, 8, 6).translate(0, 0.7, 1.35);
    const beak = new THREE.ConeGeometry(0.04, 0.4, 5).rotateX(PI / 2).translate(0, 0.68, 1.6);
    const craneBody = new THREE.InstancedMesh(mergeAll([bodyG, neck, head, beak]), new THREE.MeshLambertMaterial({ color: 0xf6f4ee }), 14);
    const wingShape = new THREE.Shape(); wingShape.moveTo(0, 0.3); wingShape.lineTo(2.4, 0.1); wingShape.lineTo(2.8, -0.35); wingShape.lineTo(0, -0.4);
    const wingG = new THREE.ShapeGeometry(wingShape); wingG.rotateX(-PI / 2);
    const wingMat = new THREE.MeshLambertMaterial({ color: 0xf2f0ea, side: THREE.DoubleSide });
    const wingL = new THREE.InstancedMesh(wingG, wingMat, 14), wingR = new THREE.InstancedMesh(wingG, wingMat, 14);
    const tipG = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(1.9, 0.12), new THREE.Vector2(2.8, -0.35), new THREE.Vector2(1.9, -0.38)])); tipG.rotateX(-PI / 2); tipG.translate(0, 0.01, 0);
    const tipMat = new THREE.MeshBasicMaterial({ color: 0x1a1a1a, side: THREE.DoubleSide });
    const tipL = new THREE.InstancedMesh(tipG, tipMat, 14), tipR = new THREE.InstancedMesh(tipG, tipMat, 14);
    const crane = Array.from({ length: 14 }, () => ({ rad: 70 + r() * 140, h: 18 + r() * 40, sp: (0.04 + r() * 0.05) * (r() < 0.5 ? 1 : -1), ph: r() * TAU, fl: 1.6 + r() * 0.8 }));
    const swallowG = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0.5), new THREE.Vector2(0.9, -0.2), new THREE.Vector2(0.15, -0.05), new THREE.Vector2(0, -0.6), new THREE.Vector2(-0.15, -0.05), new THREE.Vector2(-0.9, -0.2)]));
    swallowG.rotateX(-PI / 2);
    const swallows = new THREE.InstancedMesh(swallowG, new THREE.MeshBasicMaterial({ color: 0x1a1a24, side: THREE.DoubleSide }), 40);
    const flock = Array.from({ length: 40 }, () => ({ ox: (r() - 0.5) * 16, oy: (r() - 0.5) * 6, oz: (r() - 0.5) * 16, ph: r() * TAU }));
    for (const im of [craneBody, wingL, wingR, tipL, tipR, swallows]) { im.frustumCulled = false; group.add(im); }
    const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), qw = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), sc = new THREE.Vector3(1.4, 1.4, 1.4);
    const eu = new THREE.Euler(), off = new THREE.Vector3();
    anim.push((t) => {
      crane.forEach((c, i) => {
        const a = c.ph + t * c.sp, x = Math.cos(a) * c.rad, z = Math.sin(a) * c.rad, y = c.h + Math.sin(t * 0.5 + c.ph) * 3;
        const yaw = Math.atan2(-Math.sin(a) * Math.sign(c.sp), Math.cos(a) * Math.sign(c.sp));
        q.setFromEuler(eu.set(0, yaw, Math.sign(c.sp) * 0.25));
        v.set(x, y, z);
        mm.compose(v, q, sc); craneBody.setMatrixAt(i, mm);
        const flap = Math.sin(t * c.fl + c.ph) * 0.55;
        for (const [im, tip, side] of [[wingL, tipL, 1], [wingR, tipR, -1]] as const) {
          qw.setFromEuler(eu.set(0, side > 0 ? 0 : PI, side * flap));
          const qq = q.clone().multiply(qw);
          off.set(0, 0.1, 0).applyQuaternion(q).multiplyScalar(1.4);
          mm.compose(v.clone().add(off), qq, sc); im.setMatrixAt(i, mm); tip.setMatrixAt(i, mm);
        }
      });
      const cx = Math.cos(t * 0.11) * 60, cz = Math.sin(t * 0.11) * 60 - 20, cy = 22 + Math.sin(t * 0.4) * 5;
      flock.forEach((f, i) => {
        v.set(cx + f.ox + Math.sin(t * 1.3 + f.ph) * 2, cy + f.oy + Math.sin(t * 2 + f.ph), cz + f.oz + Math.cos(t * 1.1 + f.ph) * 2);
        q.setFromEuler(eu.set(Math.sin(t * 9 + f.ph) * 0.4, -t * 0.11 + PI, 0));
        mm.compose(v, q, one); swallows.setMatrixAt(i, mm);
      });
      for (const im of [craneBody, wingL, wingR, tipL, tipR, swallows]) im.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------- bangun mesh gabungan
  if (L.length) { const mesh = new THREE.Mesh(mergeList(L), toon); group.add(mesh); }
  if (F.length) group.add(new THREE.Mesh(mergeList(F), toonFar));
  if (G.length) group.add(new THREE.Mesh(mergeList(G), new THREE.MeshBasicMaterial({ vertexColors: true })));
  // kelopak bunga/daun jatuh sudah dari partikel world (fall). Kabut tipis pelataran:
  const mistMat = new THREE.SpriteMaterial({ map: puffTexture(), transparent: true, opacity: 0.18, depthWrite: false, color: qin ? 0xffd8b8 : 0xffffff });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, sp = new THREE.Sprite(mistMat); sp.scale.set(30, 8, 1); sp.position.set(Math.cos(a) * (yardR - 6), 2, Math.sin(a) * (yardR - 6)); group.add(sp); }

  const _mm = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
  let crowdClock = 0;
  return {
    group,
    update(t: number, dt: number) {
      for (const f of anim) f(t, dt);
      // penonton bersorak: lompat kecil bergelombang mengelilingi tribun
      // REVISI PERFORMA: animasi penonton cukup 20x per detik (bukan tiap frame)
      crowdClock += dt;
      if (crowdClock >= 0.05) for (const c of crowdList) {
        const wave = t * 1.6;
        for (let i = 0; i < c.base.length; i += 1) {
          const bm = c.base[i]!;
          bm.decompose(_p, _q, _s);
          if (_s.x < 0.01) continue;
          const a = Math.atan2(_p.z, _p.x);
          const w = Math.max(0, Math.sin(a * 2 - wave)) ** 6;
          _p.y += Math.abs(Math.sin(t * 7 + c.ph[i]!)) * 0.12 + w * 0.45;
          _mm.compose(_p, _q, _s);
          c.mesh.setMatrixAt(i, _mm);
        }
        c.mesh.instanceMatrix.needsUpdate = true;
      }
      if (crowdClock >= 0.05) crowdClock = 0;
    },
  };
}

/** Ketinggian lantai di posisi penjaga (teras istana plaza). */
function terraceY(x: number, z: number, R: number) {
  const PZ = -(R + 46);
  for (let k = 2; k >= 0; k--) { const w = 46 - k * 7, d = 18 - k * 3, zz = PZ - k * 3; if (Math.abs(x) < w && Math.abs(z - zz) < d) return (k + 1) * 3.2; }
  return 0;
}
function pine(L: THREE.BufferGeometry[], x: number, y: number, z: number, s: number, r: () => number) {
  put(L, box(2.4 * s, 0.8, 2.4 * s), MARBLE2, [x, 0.4, z]);
  put(L, cyl(0.25 * s, 0.4 * s, 3.5 * s, 7), 0x4a2e1e, [x, y + 1.75 * s + 0.8, z]);
  for (let k = 0; k < 4; k++) { const a = r() * TAU; put(L, sph(1.5 * s - k * 0.2 * s, 9, 6), k % 2 ? 0x2a5a2c : 0x1e4a26, [x + Math.cos(a) * 0.8 * s, y + (3.2 + k * 1.0) * s, z + Math.sin(a) * 0.8 * s], Z, [1.5, 0.45, 1.5]); }
}
function mergeAll(gs: THREE.BufferGeometry[]) {
  const ni = gs.map((g) => { const x = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(x.attributes)) if (k !== "position" && k !== "normal") x.deleteAttribute(k); return x; });
  let n = 0; for (const g of ni) n += g.getAttribute("position").count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
  for (const g of ni) { P.set(g.getAttribute("position").array as Float32Array, o * 3); N.set(g.getAttribute("normal").array as Float32Array, o * 3); o += g.getAttribute("position").count; }
  const m = new THREE.BufferGeometry(); m.setAttribute("position", new THREE.BufferAttribute(P, 3)); m.setAttribute("normal", new THREE.BufferAttribute(N, 3));
  return m;
}

/** Tema langit (world.ts): pagi cerah pegunungan — biru jernih, matahari hangat, kabut kebiruan untuk kedalaman. */
export const CHINA_THEME = {
  skyBot: 0xe8eef2, skyMid: 0x9cc4e4, skyTop: 0x3a72b8, cloud: 0xffffff, sun: 0xfff0c8, fog: 0xc4d4e2,
  hemiSky: 0xe8f0ff, hemiGnd: 0x5a5a48, hemiInt: 1.05, dlCol: 0xfff0d8, dlInt: 1.7,
  floor: 0xffffff, stone: 0x8a8a84, ruin: 0xb0aca0, rune1: 0xe0a830, rune2: 0xfff0c0, cry: 0xe0a830, cryEm: 0x6a4a10,
  mote1: 0xffd0dc, mote2: 0xfff0f0, fall: 0.15, stars: 0, eclipse: 0, voidHole: 0, grass: false,
} as const;
/** Tema Colosseum Qin (Lantai 75): senja keemasan dramatis di atas pegunungan. */
export const QIN_THEME = {
  skyBot: 0xffc07a, skyMid: 0xd07a5a, skyTop: 0x3a2a5a, cloud: 0xffd8b0, sun: 0xffe0a0, fog: 0xd8a888,
  hemiSky: 0xffe0c0, hemiGnd: 0x4a3028, hemiInt: 1.0, dlCol: 0xffd8a8, dlInt: 1.75,
  floor: 0xffffff, stone: 0x8a7a64, ruin: 0xa8906a, rune1: 0xff5a3a, rune2: 0xffd080, cry: 0xffb060, cryEm: 0x6a2a10,
  mote1: 0xffd8a0, mote2: 0xff8a60, fall: 0.2, stars: 0, eclipse: 0, voidHole: 0, grass: false,
} as const;