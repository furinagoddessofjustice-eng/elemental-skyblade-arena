// REVISI HD v2 — ARENA NUSANTARA (Lantai 21-30) & JEPANG (Lantai 31-40), kualitas setara arena Tiongkok.
// Mengikuti gambar referensi:
// - "temple" (21-29): pelataran bata merah bundar bermedali Surya emas, cincin batu berukir & garis belah ketupat,
//   pagar langkan bata, gapura candi bentar kecil di 4 sudut, payung emas & merah, obor perunggu, gentong dupa berasap,
//   candi bentar besar + arca dwarapala di utara, tembok bata runtuh, hutan beringin, kelapa, pisang, pakis, gunung berapi.
// - "palace" (30, Gajah Mada): istana Majapahit di atas teras — meru bertingkat, singgasana emas berpayung, patung
//   Garuda & Naga emas, kori agung, umbul-umbul merah, kolam teratai dengan tangga berpagar naga, mangkuk api emas.
// - "coast" (31-39): pelataran latihan samurai — lingkar batu bermon, lantai papan kayu, pagar bambu, lentera batu,
//   keranjang api besi, rak senjata, peti & tong, panji nobori, pagar kayu runcing, gerbang kastil dengan menara,
//   sakura & pinus, torii di bukit, pegunungan berkabut, DAN pesisir pantai: pasir, ombak, karang, dermaga, perahu, camar.
// - "castle" (40, Oda Nobunaga): pelataran batu hitam di atas benteng — mon Oda merah menyala, cincin emas, pagar hitam
//   berujung emas, anglo api ungu, lentera ungu, arca oni, torii hitam bertali shimenawa, taiko, rak katana, panji merah,
//   tenshu hitam-emas, gunung terbakar, bulan darah, kilat, bara & kelopak sakura.
import * as THREE from "three";
import { box, cone, cyl, glowSprite, mats, sph, tor, type V3 } from "./builders";
import { sceneDetail } from "../settings";

const PI = Math.PI, TAU = PI * 2;
const Z: V3 = [0, 0, 0];
type Kind = "temple" | "palace" | "coast" | "castle";

// ------------------------------------------------------------------ util
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function hash2(x: number, y: number, s: number) { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const noiseCache: Record<string, HTMLCanvasElement> = {};
/** Noise fBm periodik (bisa diulang tanpa sambungan). */
function noiseTile(S: number, seed: number, period: number, lo: number, hi: number) {
  const key = `${S}_${seed}_${period}_${lo}_${hi}`; if (noiseCache[key]) return noiseCache[key]!;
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
  noiseCache[key] = cv;
  return cv;
}
function texOf(cv: HTMLCanvasElement, rep = 1, srgb = true) {
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep);
  t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
/** Fragmen dalam `near` meter dari kamera di-dither hilang, agar pagar/gapura tidak menutupi pemain. */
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
  m.customProgramCacheKey = () => "rgnFade" + near;
  return m;
}
/** REVISI HD: pola PASANGAN BATA & BATU berbasis posisi dunia (triplanar) untuk semua bangunan prosedural.
 *  Warna bata (merah-cokelat) → bata kecil 0.5×0.22 m bernat gelap; warna batu (abu, saturasi rendah) → blok andesit
 *  0.9×0.45 m. Emas, kain merah, kayu gelap & plester putih tidak terpengaruh. Tanpa tekstur tambahan (0 KB, 0 draw call). */
/** Material toon bersama untuk objek bergerak (kapal). */
function lit0() { return mats().lit; }
function masonry<T extends THREE.Material>(m: T): T {
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (sh, rd) => {
    prev?.call(m, sh, rd);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vMsW;\nvarying vec3 vMsN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMsW = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvMsN = mat3(modelMatrix) * objectNormal;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vMsW;\nvarying vec3 vMsN;")
      .replace("#include <color_fragment>", `#include <color_fragment>
      {
        vec3 c = diffuseColor.rgb;
        float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = (mx - mn) / max(mx, 0.001);
        float brick = step(0.1, c.r - c.b) * step(0.32, c.g / max(c.r, 0.001)) * step(c.g, 0.5) * step(mx, 0.82) * step(0.12, mx);
        float stone = (1.0 - brick) * step(sat, 0.17) * step(0.16, mx) * step(mx, 0.66);
        float k = max(brick, stone);
        if (k > 0.0) {
          vec3 n = abs(normalize(vMsN));
          vec2 uv = n.y > 0.7 ? vMsW.xz : (n.x > n.z ? vMsW.zy : vMsW.xy);
          vec2 sz = brick > 0.0 ? vec2(0.5, 0.22) : vec2(0.9, 0.45);
          vec2 gq = uv / sz; float row = floor(gq.y); gq.x += mod(row, 2.0) * 0.5;
          vec2 cell = floor(gq), f = fract(gq);
          float mw = brick > 0.0 ? 0.07 : 0.05;
          float mortar = smoothstep(0.0, mw, f.x) * smoothstep(0.0, mw, 1.0 - f.x) * smoothstep(0.0, mw * 1.8, f.y) * smoothstep(0.0, mw * 1.8, 1.0 - f.y);
          float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
          float grain = fract(sin(dot(floor(uv * 16.0), vec2(12.9898, 78.233))) * 43758.5453);
          vec3 tint = c * (0.84 + h * 0.3) * (0.93 + grain * 0.12);
          tint = mix(c * (brick > 0.0 ? 0.6 : 0.7), tint, mortar);
          diffuseColor.rgb = mix(c, tint, k);
        }
      }`);
  };
  m.customProgramCacheKey = () => (prevKey ? prevKey() : "") + "|masonry";
  return m;
}
const _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _e4 = new THREE.Euler(), _v4 = new THREE.Vector3(), _s4 = new THREE.Vector3(), _c4 = new THREE.Color();
/** Tambah geometri berwarna-vertex (dikalikan `color`, atau warna vertex bawaan) ke daftar. */
function put(list: THREE.BufferGeometry[], geo: THREE.BufferGeometry, color: number, p: V3, r: V3 = Z, s: V3 | number = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  geo.dispose();
  if (typeof s === "number") _s4.set(s, s, s); else _s4.set(s[0], s[1], s[2]);
  g.applyMatrix4(_m4.compose(_v4.set(p[0], p[1], p[2]), _q4.setFromEuler(_e4.set(r[0], r[1], r[2])), _s4));
  _c4.set(color);
  const n = g.getAttribute("position").count, old = g.getAttribute("color") as THREE.BufferAttribute | undefined;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const kr = old ? old.getX(i) : 1, kg = old && old.itemSize >= 3 ? old.getY(i) : kr, kb = old && old.itemSize >= 3 ? old.getZ(i) : kr; col[i * 3] = _c4.r * kr; col[i * 3 + 1] = _c4.g * kg; col[i * 3 + 2] = _c4.b * kb; }  // REVISI: warna per-vertex RGB utuh (dulu hanya kanal R → gunung jadi abu-abu)
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal" && name !== "color") g.deleteAttribute(name);
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  list.push(g);
}
function mergeList(list: THREE.BufferGeometry[]) {
  let n = 0; for (const g of list) n += g.getAttribute("position").count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
  let o = 0;
  for (const g of list) {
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
/** Atap pinggul melengkung Asia (sudut mencuat, alur genteng). Alas di y=0, lebar 2W x 2D. */
function roofGeo(W: number, D: number, H: number, lift = 0.35, segU = 7, segS = 12) {
  const pos: number[] = [], colr: number[] = [];
  const sides: [number, number, number, number][] = [[0, 1, W, D], [1, 0, D, W], [0, -1, W, D], [-1, 0, D, W]];
  for (const [nx, nz, hw, hd] of sides) {
    const tx = -nz, tz = nx, grid: number[][] = [];
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU, inset = hd * (1 - Math.pow(1 - u, 1.7)), out = hd - inset * 0.75, halfLen = hw - (hd - out);
      const y = H * (1 - Math.pow(1 - u, 2.2));
      for (let is = 0; is <= segS; is++) {
        const s = -1 + (2 * is) / segS, corner = Math.pow(Math.abs(s), 5) * Math.pow(1 - u, 3);
        const x = nx * out + tx * s * halfLen, z = nz * out + tz * s * halfLen;
        grid.push([x + nx * corner * lift * 0.6, y + corner * lift * H * 1.4, z + nz * corner * lift * 0.6, s]);
      }
    }
    const row = segS + 1;
    for (let iu = 0; iu < segU; iu++) for (let is = 0; is < segS; is++) {
      const a = grid[iu * row + is]!, b2 = grid[iu * row + is + 1]!, c2 = grid[(iu + 1) * row + is]!, d2 = grid[(iu + 1) * row + is + 1]!;
      for (const p of [a, c2, b2, b2, c2, d2]) { pos.push(p[0]!, p[1]!, p[2]!); const tile = 0.8 + 0.2 * Math.abs(Math.sin(p[3]! * hw * 5)); colr.push(tile, tile, tile); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colr, 3));
  g.computeVertexNormals();
  return g;
}
/** Lingkaran poligon terisi (untuk pola kanvas). */
function starPath(c: CanvasRenderingContext2D, n: number, r0: number, r1: number, rot = 0) {
  c.beginPath();
  for (let i = 0; i <= n * 2; i++) { const a = rot + (i / (n * 2)) * TAU, rr = i % 2 ? r1 : r0; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  c.closePath();
}

// ------------------------------------------------------------------ tekstur lantai HD 2048 (warna + bump + cahaya)
function floorTextures(kind: Kind) {
  const S = 2048, C = S / 2, r = rng(kind.length * 977 + kind.charCodeAt(0));
  const col = document.createElement("canvas"), bump = document.createElement("canvas"), glow = document.createElement("canvas");
  col.width = col.height = bump.width = bump.height = glow.width = glow.height = S;
  const c = col.getContext("2d")!, b = bump.getContext("2d")!, g = glow.getContext("2d")!;
  g.fillStyle = "#000"; g.fillRect(0, 0, S, S);
  const ring = (ctx: CanvasRenderingContext2D, r0: number, r1: number, a0: number, a1: number) => { ctx.beginPath(); ctx.arc(C, C, r1, a0, a1); ctx.arc(C, C, r0, a1, a0, true); ctx.closePath(); };
  /** cincin bata/lempeng konsentris */
  const bricks = (from: number, to: number, rows: number, rgb: [number, number, number], vari: number, lenK: number, gap = 3) => {
    const rw = (to - from) / rows;
    for (let k = 0; k < rows; k++) {
      const r0 = from + k * rw, r1 = r0 + rw, n = Math.max(8, Math.round((TAU * (r0 + rw / 2)) / (rw * lenK))), off = r() * TAU;
      for (let i = 0; i < n; i++) {
        const a0 = off + (i / n) * TAU, a1 = off + ((i + 1) / n) * TAU, v = (r() - 0.5) * vari, w = (r() - 0.5) * vari * 0.4;
        c.fillStyle = `rgb(${rgb[0] + v + w},${rgb[1] + v * 0.7},${rgb[2] + v * 0.6 - w})`;
        const ga = gap / (r0 + rw / 2);
        ring(c, r0 + gap, r1 - gap, a0 + ga, a1 - ga); c.fill();
        const bv = 175 + (r() - 0.5) * 40; b.fillStyle = `rgb(${bv},${bv},${bv})`; ring(b, r0 + gap + 1, r1 - gap - 1, a0 + ga, a1 - ga); b.fill();
      }
    }
  };
  /** pita batu berukir (blok + motif lingkaran/rosette) */
  const carvedBand = (r0: number, r1: number, base: [number, number, number], motif: string) => {
    const mid = (r0 + r1) / 2, n = Math.round((TAU * mid) / ((r1 - r0) * 1.6));
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, v = (r() - 0.5) * 18;
      c.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v})`; ring(c, r0 + 3, r1 - 3, a0 + 0.003, a1 - 0.003); c.fill();
      b.fillStyle = "#c8c8c8"; ring(b, r0 + 4, r1 - 4, a0 + 0.004, a1 - 0.004); b.fill();
      const am = (a0 + a1) / 2, x = C + Math.cos(am) * mid, y = C + Math.sin(am) * mid, rr = (r1 - r0) * 0.3;
      c.strokeStyle = motif; c.lineWidth = 3; b.strokeStyle = "#707070"; b.lineWidth = 4;
      for (const ctx of [c, b]) { ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.stroke(); for (let k = 0; k < 4; k++) { const aa = am + (k / 4) * TAU; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); ctx.stroke(); } }
    }
  };
  const goldLine = (rr: number, w: number, color = "#e8c060", glowA = 0) => {
    c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.arc(C, C, rr, 0, TAU); c.stroke();
    b.strokeStyle = "#e0e0e0"; b.lineWidth = w; b.beginPath(); b.arc(C, C, rr, 0, TAU); b.stroke();
    if (glowA) { g.strokeStyle = `rgba(255,200,90,${glowA})`; g.lineWidth = w + 4; g.beginPath(); g.arc(C, C, rr, 0, TAU); g.stroke(); }
  };

  if (kind === "temple" || kind === "palace") {
    const pal = kind === "palace";
    c.fillStyle = "#5a3424"; c.fillRect(0, 0, S, S); b.fillStyle = "#3a3a3a"; b.fillRect(0, 0, S, S);
    // bata merah konsentris (seluruh lantai)
    bricks(C * (pal ? 0.47 : 0.34), C * 0.86, pal ? 16 : 18, [176, 86, 56], 34, 2.3);
    // pita batu abu berukir di tepi luar
    carvedBand(C * 0.86, C * 0.995, [128, 122, 112], "rgba(70,64,58,0.8)");
    // cincin batu di sekitar medali
    carvedBand(C * (pal ? 0.42 : 0.29), C * (pal ? 0.47 : 0.34), [134, 128, 116], "rgba(80,72,60,0.7)");
    // garis belah ketupat batu (seperti referensi) + simpul
    c.save(); c.translate(C, C);
    c.strokeStyle = "rgba(140,134,122,0.95)"; c.lineWidth = 16; b.save(); b.translate(C, C); b.strokeStyle = "#c0c0c0"; b.lineWidth = 16;
    for (const ctx of [c, b]) { ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; const x = Math.cos(a) * C * 0.6, y = Math.sin(a) * C * 0.6; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.closePath(); ctx.stroke(); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, d = i % 2 ? C * 0.6 * Math.SQRT1_2 : C * 0.6; c.fillStyle = "#8c867a"; c.save(); c.rotate(a); c.translate(d, 0); c.rotate(PI / 4); c.fillRect(-26, -26, 52, 52); c.fillStyle = "#b8a070"; c.fillRect(-12, -12, 24, 24); c.restore(); }
    if (pal) {
      // pita segitiga merah tua (pola tumpal) di 0.66-0.72
      for (let i = 0; i < 64; i++) { const a = (i / 64) * TAU, a2 = ((i + 0.5) / 64) * TAU, a3 = ((i + 1) / 64) * TAU; c.fillStyle = i % 2 ? "#7a2418" : "#9a3a22"; c.beginPath(); c.moveTo(Math.cos(a) * C * 0.66, Math.sin(a) * C * 0.66); c.lineTo(Math.cos(a2) * C * 0.72, Math.sin(a2) * C * 0.72); c.lineTo(Math.cos(a3) * C * 0.66, Math.sin(a3) * C * 0.66); c.fill(); }
    }
    b.restore(); c.restore();
    // medali Surya Majapahit
    const mr = C * (pal ? 0.41 : 0.28);
    c.save(); c.translate(C, C); g.save(); g.translate(C, C); b.save(); b.translate(C, C);
    c.fillStyle = pal ? "#3a3634" : "#5a3e1e"; c.beginPath(); c.arc(0, 0, mr, 0, TAU); c.fill();
    const gold = "#f4c848", gold2 = "#b8801e", red = "#b0201a";
    // sinar 16 (panjang-pendek)
    c.fillStyle = gold2; starPath(c, 16, mr * 0.95, mr * 0.55); c.fill();
    c.fillStyle = gold; starPath(c, 16, mr * 0.88, mr * 0.5, PI / 16); c.fill();
    g.fillStyle = "rgba(255,190,80,0.35)"; starPath(g, 16, mr * 0.88, mr * 0.5, PI / 16); g.fill();
    b.fillStyle = "#f0f0f0"; starPath(b, 16, mr * 0.9, mr * 0.5, PI / 16); b.fill();
    if (pal) for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; c.fillStyle = red; c.save(); c.rotate(a); c.beginPath(); c.moveTo(mr * 0.72, 0); c.lineTo(mr * 0.58, 10); c.lineTo(mr * 0.58, -10); c.closePath(); c.fill(); c.restore(); g.fillStyle = "rgba(255,60,40,0.5)"; g.save(); g.rotate(a); g.beginPath(); g.arc(mr * 0.64, 0, 9, 0, TAU); g.fill(); g.restore(); }
    c.strokeStyle = "#7a5a20"; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, mr * 0.5, 0, TAU); c.stroke();
    c.fillStyle = gold; c.beginPath(); c.arc(0, 0, mr * 0.47, 0, TAU); c.fill();
    // teratai 8 kelopak + ukiran
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; c.save(); c.rotate(a); c.fillStyle = gold2; c.beginPath(); c.ellipse(mr * 0.26, 0, mr * 0.18, mr * 0.07, 0, 0, TAU); c.fill(); c.strokeStyle = "#7a5a20"; c.lineWidth = 3; c.stroke(); c.restore(); }
    c.fillStyle = pal ? red : gold2; c.beginPath(); c.arc(0, 0, mr * 0.11, 0, TAU); c.fill();
    c.strokeStyle = "#7a5a20"; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, mr * 0.11, 0, TAU); c.stroke();
    g.fillStyle = pal ? "rgba(255,70,50,0.6)" : "rgba(255,200,90,0.3)"; g.beginPath(); g.arc(0, 0, mr * 0.11, 0, TAU); g.fill();
    b.fillStyle = "#d0d0d0"; b.beginPath(); b.arc(0, 0, mr * 0.47, 0, TAU); b.fill();
    c.restore(); g.restore(); b.restore();
    goldLine(mr + 6, 10, gold, pal ? 0.4 : 0.15);
    if (pal) { goldLine(C * 0.62, 8, "#d8a848", 0.25); goldLine(C * 0.76, 6, "#d8a848", 0.2); }
  } else if (kind === "coast") {
    // papan kayu di 4 kuadran + salib batu + lingkar batu bermon + piringan batu tengah
    c.fillStyle = "#3a2c20"; c.fillRect(0, 0, S, S); b.fillStyle = "#383838"; b.fillRect(0, 0, S, S);
    const pw = 46;
    for (let q = 0; q < 2; q++) for (let i = 0; i * pw < S; i++) {
      const v = (r() - 0.5) * 30;
      for (let j = 0; j < 6; j++) {
        const y0 = (j / 6) * S + (i % 2) * (S / 12), len = S / 6 - 4;
        c.fillStyle = `rgb(${118 + v + (r() - 0.5) * 16},${88 + v * 0.8},${62 + v * 0.6})`;
        b.fillStyle = `rgb(${180 + (r() - 0.5) * 30},${180},${180})`;
        if (q === 0) { c.fillRect(i * pw + 2, y0, pw - 4, len); b.fillRect(i * pw + 3, y0, pw - 6, len); }
        // serat kayu
        c.strokeStyle = "rgba(60,40,24,0.35)"; c.lineWidth = 1.5;
        if (q === 0) for (let k = 0; k < 3; k++) { const x = i * pw + 6 + r() * (pw - 12); c.beginPath(); c.moveTo(x, y0); c.bezierCurveTo(x + 4, y0 + len * 0.3, x - 4, y0 + len * 0.6, x + 2, y0 + len); c.stroke(); }
      }
    }
    // putar papan untuk 2 kuadran (horizontal) — salin bagian kiri-bawah & kanan-atas dengan rotasi
    const tmp = document.createElement("canvas"); tmp.width = tmp.height = C; const tc = tmp.getContext("2d")!;
    tc.save(); tc.translate(C / 2, C / 2); tc.rotate(PI / 2); tc.drawImage(col, 0, 0, C, C, -C / 2, -C / 2, C, C); tc.restore();
    c.drawImage(tmp, C, 0); c.drawImage(tmp, 0, C);
    tc.clearRect(0, 0, C, C); tc.save(); tc.translate(C / 2, C / 2); tc.rotate(PI / 2); tc.drawImage(bump, 0, 0, C, C, -C / 2, -C / 2, C, C); tc.restore();
    b.drawImage(tmp, C, 0); b.drawImage(tmp, 0, C);
    // batu (salib + cincin + piringan + tepi)
    const flag = (x0: number, y0: number, w: number, h: number) => { const v = (r() - 0.5) * 24; c.fillStyle = `rgb(${132 + v},${130 + v},${124 + v})`; c.fillRect(x0 + 3, y0 + 3, w - 6, h - 6); b.fillStyle = `rgb(${190 + v},${190 + v},${190 + v})`; b.fillRect(x0 + 4, y0 + 4, w - 8, h - 8); };
    const inStone = (x: number, y: number) => { const dx = x - C, dy = y - C, d = Math.hypot(dx, dy); return d < C * 0.42 || (d > C * 0.6 && d < C * 0.72) || d > C * 0.9 || Math.abs(dx) < C * 0.07 || Math.abs(dy) < C * 0.07; };
    c.fillStyle = "#4a4640"; for (let y = 0; y < S; y += 8) for (let x = 0; x < S; x += 8) if (inStone(x, y)) c.fillRect(x, y, 8, 8);
    b.fillStyle = "#404040"; for (let y = 0; y < S; y += 8) for (let x = 0; x < S; x += 8) if (inStone(x, y)) b.fillRect(x, y, 8, 8);
    for (let y = 0; y < S; y += 56) { const off = (Math.floor(y / 56) % 2) * 34; for (let x = -off; x < S; x += 68 + Math.floor(r() * 20)) { const w = 64 + r() * 20; if (inStone(x + w / 2, y + 28)) flag(x, y, w, 56); } }
    // mon (lambang) di tengah & 4 di cincin
    const mon = (x: number, y: number, rr: number) => {
      c.fillStyle = "#9a968c"; c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill();
      c.strokeStyle = "#5a5650"; c.lineWidth = 6; c.beginPath(); c.arc(x, y, rr - 6, 0, TAU); c.stroke();
      c.lineWidth = 5; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - PI / 2; c.beginPath(); c.arc(x + Math.cos(a) * rr * 0.36, y + Math.sin(a) * rr * 0.36, rr * 0.3, 0, TAU); c.stroke(); }
      b.fillStyle = "#909090"; b.beginPath(); b.arc(x, y, rr - 4, 0, TAU); b.fill();
    };
    mon(C, C, C * 0.17);
    for (let i = 0; i < 4; i++) { const a = PI / 4 + (i / 4) * TAU; mon(C + Math.cos(a) * C * 0.27, C + Math.sin(a) * C * 0.27, C * 0.075); mon(C + Math.cos(a) * C * 0.66, C + Math.sin(a) * C * 0.66, C * 0.055); }
    goldLine(C * 0.42, 10, "#5e5a54"); goldLine(C * 0.6, 8, "#5e5a54"); goldLine(C * 0.72, 8, "#5e5a54");
    // kelopak sakura di lantai
    for (let i = 0; i < 900; i++) { c.fillStyle = r() < 0.75 ? "#ffb8cc" : "#fff0f4"; c.save(); c.translate(r() * S, r() * S); c.rotate(r() * PI); c.beginPath(); c.ellipse(0, 0, 6, 3.5, 0, 0, TAU); c.fill(); c.restore(); }
  } else {
    // castle: lempeng batu hitam + cincin emas berukir + mon Oda merah menyala
    c.fillStyle = "#1a181c"; c.fillRect(0, 0, S, S); b.fillStyle = "#383838"; b.fillRect(0, 0, S, S);
    bricks(C * 0.08, C * 0.995, 14, [74, 70, 76], 20, 1.6, 4);
    for (const rr of [0.6, 0.66]) goldLine(C * rr, 12, "#c8a040", 0.35);
    // sulur emas di antara cincin
    c.strokeStyle = "#b89038"; c.lineWidth = 5;
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; const x = C + Math.cos(a) * C * 0.63, y = C + Math.sin(a) * C * 0.63; c.beginPath(); c.arc(x, y, 14, a, a + PI * 1.4); c.stroke(); g.strokeStyle = "rgba(255,190,90,0.25)"; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 14, a, a + PI * 1.4); g.stroke(); }
    goldLine(C * 0.44, 10, "#c8a040", 0.4); goldLine(C * 0.97, 10, "#8a6a2a", 0.2);
    // piringan merah tua bermotif
    c.fillStyle = "#4a0e14"; c.beginPath(); c.arc(C, C, C * 0.42, 0, TAU); c.fill();
    c.strokeStyle = "#7a1a20"; c.lineWidth = 4; for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; c.beginPath(); c.arc(C + Math.cos(a) * C * 0.36, C + Math.sin(a) * C * 0.36, 26, 0, TAU); c.stroke(); }
    // mon Oda (mokko): 5 kelopak membulat + bunga dalam
    c.save(); c.translate(C, C); g.save(); g.translate(C, C); b.save(); b.translate(C, C);
    const pr = C * 0.3;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - PI / 2;
      for (const [ctx, fill] of [[c, "#b02a1e"], [g, "rgba(200,40,24,0.32)"], [b, "#d8d8d8"]] as const) {
        ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(Math.cos(a) * pr * 0.52, Math.sin(a) * pr * 0.52, pr * 0.48, pr * 0.42, a, 0, TAU); ctx.fill();
      }
      c.strokeStyle = "#6a0e10"; c.lineWidth = 8; c.beginPath(); c.ellipse(Math.cos(a) * pr * 0.52, Math.sin(a) * pr * 0.52, pr * 0.38, pr * 0.32, a, 0, TAU); c.stroke();
    }
    c.fillStyle = "#d8a040"; c.beginPath(); c.arc(0, 0, pr * 0.3, 0, TAU); c.fill(); c.strokeStyle = "#e8c060"; c.lineWidth = 6; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - PI / 2; c.beginPath(); c.ellipse(Math.cos(a) * pr * 0.52, Math.sin(a) * pr * 0.52, pr * 0.46, pr * 0.4, a, 0, TAU); c.stroke(); }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - PI / 2 + PI / 5; c.fillStyle = "#ffd0a0"; c.beginPath(); c.ellipse(Math.cos(a) * pr * 0.2, Math.sin(a) * pr * 0.2, pr * 0.12, pr * 0.06, a, 0, TAU); c.fill(); }
    g.fillStyle = "rgba(255,170,80,0.5)"; g.beginPath(); g.arc(0, 0, pr * 0.3, 0, TAU); g.fill(); g.strokeStyle = "rgba(255,190,90,0.55)"; g.lineWidth = 8; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - PI / 2; g.beginPath(); g.ellipse(Math.cos(a) * pr * 0.52, Math.sin(a) * pr * 0.52, pr * 0.46, pr * 0.4, a, 0, TAU); g.stroke(); }
    c.restore(); g.restore(); b.restore();
    // kelopak sakura & abu
    for (let i = 0; i < 500; i++) { c.fillStyle = r() < 0.6 ? "#e890a8" : "#5a5058"; c.save(); c.translate(r() * S, r() * S); c.rotate(r() * PI); c.beginPath(); c.ellipse(0, 0, 6, 3.5, 0, 0, TAU); c.fill(); c.restore(); }
  }
  // overlay noise batu + bintik + noda + retakan (semua jenis)
  const fine = noiseTile(512, 11, 64, 40, 215), blot = noiseTile(512, 23, 4, 90, 255);
  c.globalCompositeOperation = "overlay"; c.globalAlpha = 0.3; c.fillStyle = c.createPattern(fine, "repeat")!; c.fillRect(0, 0, S, S);
  c.globalCompositeOperation = "multiply"; c.globalAlpha = kind === "castle" ? 0.18 : 0.18; c.fillStyle = c.createPattern(blot, "repeat")!; c.fillRect(0, 0, S, S);
  c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
  b.globalCompositeOperation = "overlay"; b.globalAlpha = 0.5; b.fillStyle = b.createPattern(fine, "repeat")!; b.fillRect(0, 0, S, S);
  b.globalCompositeOperation = "source-over"; b.globalAlpha = 1;
  for (let i = 0; i < 20000; i++) { const v = r() < 0.5 ? 40 + r() * 40 : 190 + r() * 50; c.fillStyle = `rgba(${v},${v},${v},${0.15 + r() * 0.25})`; c.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
  if (kind === "temple" || kind === "coast") for (let i = 0; i < 380; i++) {
    const x = r() * S, y = r() * S; if (Math.hypot(x - C, y - C) < C * 0.45) continue; const gg = c.createRadialGradient(x, y, 0, x, y, 8 + r() * 18);
    gg.addColorStop(0, "rgba(70,100,44,0.5)"); gg.addColorStop(1, "rgba(70,100,44,0)"); c.fillStyle = gg; c.fillRect(x - 26, y - 26, 52, 52);
  }
  c.lineCap = "round";
  for (let i = 0; i < 60; i++) {
    let x = r() * S, y = r() * S, a = r() * TAU; const len = 5 + Math.floor(r() * 12);
    c.strokeStyle = "rgba(30,24,20,0.5)"; b.strokeStyle = "rgba(60,60,60,0.9)"; c.lineWidth = b.lineWidth = 1.4;
    c.beginPath(); b.beginPath(); c.moveTo(x, y); b.moveTo(x, y);
    for (let k = 0; k < len; k++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 7; y += Math.sin(a) * 7; c.lineTo(x, y); b.lineTo(x, y); }
    c.stroke(); b.stroke();
  }
  const vg = c.createRadialGradient(C, C, C * 0.8, C, C, C);
  vg.addColorStop(0, "rgba(20,16,12,0)"); vg.addColorStop(1, "rgba(20,16,12,0.35)"); c.fillStyle = vg; c.fillRect(0, 0, S, S);
  const map = texOf(col, 1), bm = texOf(bump, 1, false), gl = texOf(glow, 1);
  for (const t of [map, bm, gl]) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return { map, bump: bm, glow: gl };
}
/** Tekstur tanah luar tileable: rumput tropis / rumput Jepang / pasir / tanah hangus. */
function groundTexture(kind: "grass" | "jgrass" | "sand" | "ash") {
  const S = 512, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const c = cv.getContext("2d")!, r = rng(kind.length * 131);
  const base = kind === "sand" ? [222, 202, 160] : kind === "ash" ? [70, 62, 62] : kind === "jgrass" ? [150, 176, 110] : [120, 160, 84];
  c.drawImage(noiseTile(S, 41 + kind.length, 8, 150, 255), 0, 0);
  c.globalCompositeOperation = "multiply"; c.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`; c.fillRect(0, 0, S, S); c.globalCompositeOperation = "source-over";
  for (let i = 0; i < (kind === "sand" ? 6000 : 9000); i++) {
    const x = r() * S, y = r() * S;
    if (kind === "sand" || kind === "ash") { const v = r() < 0.5 ? -40 : 30; c.fillStyle = `rgba(${base[0]! + v},${base[1]! + v},${base[2]! + v},0.4)`; c.fillRect(x, y, 1.5, 1.5); }
    else { const v = (r() - 0.5) * 60; c.strokeStyle = `rgba(${base[0]! * 0.7 + v},${base[1]! + v},${base[2]! * 0.6 + v * 0.5},0.55)`; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 3, y - 4 - r() * 6); c.stroke(); }
  }
  if (kind === "grass" || kind === "jgrass") for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S, gg = c.createRadialGradient(x, y, 0, x, y, 20); gg.addColorStop(0, "rgba(120,96,60,0.35)"); gg.addColorStop(1, "rgba(120,96,60,0)"); c.fillStyle = gg; c.fillRect(x - 20, y - 20, 40, 40); }
  if (kind === "ash") for (let i = 0; i < 60; i++) { const x = r() * S, y = r() * S, gg = c.createRadialGradient(x, y, 0, x, y, 10); gg.addColorStop(0, "rgba(255,90,30,0.35)"); gg.addColorStop(1, "rgba(255,90,30,0)"); c.fillStyle = gg; c.fillRect(x - 10, y - 10, 20, 20); }
  return texOf(cv, 1);
}
function flameTexture(core: string, mid: string) {
  const c = document.createElement("canvas"); c.width = 64; c.height = 128;
  const x = c.getContext("2d")!, g = x.createRadialGradient(32, 92, 2, 32, 78, 54);
  g.addColorStop(0, core); g.addColorStop(0.4, mid); g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g; x.beginPath(); x.moveTo(32, 4); x.bezierCurveTo(62, 60, 58, 122, 32, 124); x.bezierCurveTo(6, 122, 2, 60, 32, 4); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function dotTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 32;
  const x = c.getContext("2d")!, g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}
function petalTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 32;
  const x = c.getContext("2d")!; x.fillStyle = "#ffc4d8";
  x.beginPath(); x.moveTo(16, 2); x.bezierCurveTo(30, 10, 26, 26, 16, 30); x.bezierCurveTo(6, 26, 2, 10, 16, 2); x.fill();
  return new THREE.CanvasTexture(c);
}
function puffTexture() {
  const S = 128, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const c = cv.getContext("2d")!, r = rng(5);
  for (let i = 0; i < 14; i++) { const x = 30 + r() * 68, y = 40 + r() * 48, rr = 16 + r() * 22; const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, "rgba(255,255,255,0.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, S, S); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Panji kain bergambar (nobori Jepang / umbul-umbul / panji Oda). */
function bannerTexture(bg: string, fg: string, style: "mon" | "umbul" | "oda") {
  const cv = document.createElement("canvas"); cv.width = 64; cv.height = 256;
  const c = cv.getContext("2d")!;
  c.fillStyle = bg; c.fillRect(0, 0, 64, 256);
  c.strokeStyle = fg; c.lineWidth = 4; c.strokeRect(4, 4, 56, 248);
  if (style === "umbul") { for (let i = 0; i < 8; i++) { c.fillStyle = fg; c.beginPath(); c.moveTo(4, 30 + i * 28); c.lineTo(60, 44 + i * 28); c.lineTo(4, 58 + i * 28); c.fill(); } }
  else {
    const cy = style === "oda" ? 70 : 80;
    c.fillStyle = fg; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - PI / 2; c.beginPath(); c.ellipse(32 + Math.cos(a) * 11, cy + Math.sin(a) * 11, 10, 9, a, 0, TAU); c.fill(); }
    c.fillStyle = bg; c.beginPath(); c.arc(32, cy, 6, 0, TAU); c.fill();
    if (style === "oda") { c.fillStyle = fg; for (let i = 0; i < 3; i++) c.fillRect(14, 130 + i * 30, 36, 6); }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function waterTexture(deep: string, light: string) {
  const S = 256, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const c = cv.getContext("2d")!, r = rng(99);
  c.fillStyle = deep; c.fillRect(0, 0, S, S);
  c.globalAlpha = 0.5; c.drawImage(noiseTile(S, 77, 4, 0, 255), 0, 0); c.globalAlpha = 1;
  c.globalCompositeOperation = "multiply"; c.fillStyle = deep; c.fillRect(0, 0, S, S); c.globalCompositeOperation = "source-over";
  c.strokeStyle = light; c.lineWidth = 2;
  for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S, w = 10 + r() * 30; c.globalAlpha = 0.25 + r() * 0.5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 3, x + w, y); c.stroke(); }
  c.globalAlpha = 1;
  return texOf(cv, 1);
}

// ------------------------------------------------------------------ geometri organik
/** Pita melengkung terkulai (pelepah kelapa / daun pisang / kelopak). Pangkal di asal, memanjang ke +X. */
function ribbon(len: number, w: number, droop: number, seg = 8, jag = 0) {
  const pos: number[] = [];
  const pt = (u: number, side: number): [number, number, number] => {
    const ww = w * Math.sin(Math.min(1, u * 1.15) * PI * 0.92 + 0.15) * (jag ? (Math.floor(u * seg * 2) % 2 ? 1 : 0.55) : 1);
    return [u * len, -droop * u * u * len + side * ww * 0.15, side * ww];
  };
  for (let i = 0; i < seg; i++) {
    const u0 = i / seg, u1 = (i + 1) / seg;
    const a = pt(u0, -1), b = pt(u1, -1), c = pt(u0, 0), d = pt(u1, 0), e = pt(u0, 1), f = pt(u1, 1);
    c[1] += 0.04 * len; d[1] += 0.04 * len;
    for (const p of [a, c, b, b, c, d, c, e, d, d, e, f]) pos.push(p[0], p[1], p[2]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
}
/** Gumpalan dedaunan bergerigi (icosahedron digoyang). */
function blob(r: number, seed: number, detail = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.getAttribute("position"), rr = rng(seed);
  const off = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)}_${p.getY(i).toFixed(3)}_${p.getZ(i).toFixed(3)}`;
    if (!off.has(k)) off.set(k, 0.8 + rr() * 0.4);
    const s = off.get(k)!; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.8, p.getZ(i) * s);
  }
  g.computeVertexNormals(); return g;
}
function tubeAlong(points: V3[], r: number, seg = 24, radial = 6) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  return new THREE.TubeGeometry(curve, seg, r, radial, false);
}

// ------------------------------------------------------------------ properti NUSANTARA
const BRICK = 0xa8553a, BRICK2 = 0x8a4430, STONE = 0x8a857a, STONE2 = 0x6e6a62, GOLD = 0xe0b040, GOLD2 = 0xffd870, RED = 0xb02218, DGREEN = 0x2e5a26;
type L = THREE.BufferGeometry[];
function tf(x: number, y: number, z: number, ry: number) { const c = Math.cos(ry), s = Math.sin(ry); return (lx: number, ly: number, lz: number): V3 => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c]; }

function brickPost(L: L, x: number, y: number, z: number, h: number, w = 0.7) {
  put(L, box(w + 0.2, 0.25, w + 0.2), STONE, [x, y + 0.12, z]);
  put(L, box(w, h, w), BRICK, [x, y + 0.25 + h / 2, z]);
  put(L, box(w + 0.12, 0.12, w + 0.12), STONE, [x, y + 0.25 + h * 0.35, z]);
  put(L, box(w + 0.2, 0.18, w + 0.2), STONE, [x, y + 0.34 + h, z]);
  put(L, box(w * 0.7, 0.2, w * 0.7), BRICK2, [x, y + 0.53 + h, z]);
  put(L, cone(w * 0.32, 0.5, 4), STONE, [x, y + 0.88 + h, z], [0, PI / 4, 0]);
}
/** Pagar langkan bata melingkar dengan celah tangga pada sudut-sudut `gaps`. */
function langkan(L: L, R: number, y: number, gaps: number[], h = 0.9) {
  const n = Math.round((TAU * R) / 3.2), gapW = 0.16;
  const inGap = (a: number) => gaps.some((g) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < gapW);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, a2 = ((i + 1) / n) * TAU;
    if (inGap(a)) continue;
    brickPost(L, Math.cos(a) * R, y, Math.sin(a) * R, h, 0.55);
    if (inGap(a2)) continue;
    const am = (a + a2) / 2, seg = 2 * R * Math.sin(PI / n), cx = Math.cos(am) * R, cz = Math.sin(am) * R, ry = -am + PI / 2;
    put(L, box(seg, 0.18, 0.42), BRICK, [cx, y + 0.12, cz], [0, ry, 0]);
    put(L, box(seg, 0.14, 0.38), STONE, [cx, y + h * 0.95, cz], [0, ry, 0]);
    for (let k = 1; k < 5; k++) { const t = -0.5 + k / 5, bx = cx + Math.cos(ry) * t * seg, bz = cz - Math.sin(ry) * t * seg; put(L, cyl(0.07, 0.09, h * 0.7, 6), BRICK2, [bx, y + 0.21 + h * 0.35, bz]); }
  }
}
/** Tekstur buih ombak (dipakai pantai Jepang & lautan senja Oda). */
function foamTexture() {
  const fc = document.createElement("canvas"); fc.width = 256; fc.height = 32; const fx = fc.getContext("2d")!; for (let i = 0; i < 160; i++) { fx.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.6})`; fx.beginPath(); fx.ellipse(Math.random() * 256, 8 + Math.random() * 16, 6 + Math.random() * 14, 2 + Math.random() * 3, 0, 0, TAU); fx.fill(); }
  const foamT = new THREE.CanvasTexture(fc); foamT.wrapS = THREE.RepeatWrapping; foamT.repeat.set(30, 1); return foamT;
}
/** Gapura candi bentar: dua menara bertingkat terbelah. */
function candiBentar(L: L, x: number, y: number, z: number, ry: number, s: number) {
  const T = tf(x, y, z, ry);
  for (const side of [-1, 1]) {
    let yy = 0;
    const tiers = 7;
    for (let k = 0; k < tiers; k++) {
      const w = (1.9 - k * 0.2) * s, h = (k === 0 ? 1.6 : 0.75) * s, d = (2.0 - k * 0.2) * s, cx = side * (1.3 * s + w / 2 + k * 0.03 * s);
      put(L, box(w, h, d), k % 2 ? BRICK2 : BRICK, T(cx, yy + h / 2, 0), [0, ry, 0]);
      put(L, box(w + 0.16 * s, 0.12 * s, d + 0.16 * s), STONE, T(cx, yy + h, 0), [0, ry, 0]);
      if (k > 0) for (const cz of [-1, 1]) put(L, cone(0.16 * s, 0.4 * s, 4), STONE, T(cx + side * w * 0.42, yy + h + 0.2 * s, cz * d * 0.42), [0, ry + PI / 4, 0]);
      yy += h;
    }
    put(L, cone(0.35 * s, 1.0 * s, 4), STONE, T(side * (1.3 * s + 0.55 * s), yy + 0.5 * s, 0), [0, ry + PI / 4, 0]);
    // ukiran kala di permukaan dalam
    put(L, box(0.06 * s, 0.9 * s, 1.0 * s), STONE2, T(side * 1.29 * s, 1.0 * s, 0), [0, ry, 0]);
  }
  for (let k = 0; k < 3; k++) put(L, box(2.6 * s, 0.18 * s, (2.6 - k * 0.5) * s), STONE, T(0, -0.09 * s - k * 0.18 * s, (k * 0.3) * s), [0, ry, 0]);
}
function payung(L: L, x: number, y: number, z: number, h: number, col: number) {
  put(L, cyl(0.05, 0.06, h, 6), 0x5a3a20, [x, y + h / 2, z]);
  put(L, cone(1.0, 0.45, 14), col, [x, y + h - 0.1, z]);
  put(L, cyl(1.0, 1.0, 0.28, 14), col === GOLD ? 0xc89030 : 0x8a1a12, [x, y + h - 0.45, z]);
  put(L, tor(1.0, 0.04, TAU, 18), GOLD2, [x, y + h - 0.32, z], [PI / 2, 0, 0]);
  put(L, cone(0.7, 0.32, 12), col, [x, y + h + 0.22, z]);
  put(L, sph(0.1, 6, 5), GOLD2, [x, y + h + 0.45, z]);
}
function bowlStand(L: L, x: number, y: number, z: number, h: number, metal: number) {
  put(L, cyl(0.45, 0.6, 0.3, 8), STONE, [x, y + 0.15, z]);
  put(L, cyl(0.16, 0.22, h, 8), metal, [x, y + 0.3 + h / 2, z]);
  put(L, sph(0.2, 8, 6), metal, [x, y + 0.3 + h * 0.5, z]);
  put(L, cyl(0.55, 0.25, 0.4, 12), metal, [x, y + 0.5 + h, z]);
  put(L, tor(0.55, 0.05, TAU, 16), GOLD2, [x, y + 0.7 + h, z], [PI / 2, 0, 0]);
}
function dwarapala(L: L, x: number, y: number, z: number, ry: number, s: number) {
  const T = tf(x, y, z, ry), st = 0x7a786e, moss = 0x5a6a48;
  put(L, box(1.8 * s, 0.6 * s, 1.6 * s), STONE2, T(0, 0.3 * s, 0), [0, ry, 0]);
  put(L, box(1.4 * s, 0.4 * s, 1.0 * s), st, T(0, 0.8 * s, 0.1 * s), [0, ry, 0]);          // kaki bersila
  put(L, sph(0.62 * s, 10, 8), st, T(0, 1.55 * s, 0), [0, ry, 0], [1, 1.15, 0.85]);        // perut buncit
  put(L, sph(0.5 * s, 10, 8), st, T(0, 2.3 * s, -0.05 * s), [0, ry, 0], [1.1, 0.9, 0.85]); // dada
  put(L, sph(0.42 * s, 10, 8), st, T(0, 2.95 * s, 0.05 * s), [0, ry, 0]);                   // kepala
  for (const e of [-1, 1]) {
    put(L, sph(0.11 * s, 6, 5), 0xe8e4d8, T(e * 0.16 * s, 3.02 * s, 0.4 * s));             // mata melotot
    put(L, cone(0.05 * s, 0.18 * s, 4), 0xe8e4d8, T(e * 0.1 * s, 2.72 * s, 0.4 * s), [PI, 0, 0]); // taring
    put(L, cyl(0.15 * s, 0.13 * s, 1.0 * s, 6), st, T(e * 0.7 * s, 2.1 * s, 0.1 * s), [0, 0, e * 0.35]);
    put(L, tor(0.17 * s, 0.05 * s, TAU, 10), GOLD, T(e * 0.82 * s, 1.75 * s, 0.1 * s), [PI / 2, 0, 0]);
  }
  put(L, cyl(0.38 * s, 0.4 * s, 0.35 * s, 10), moss, T(0, 3.3 * s, 0));                     // mahkota rambut gimbal
  put(L, cyl(0.12 * s, 0.16 * s, 1.9 * s, 8), st, T(0.85 * s, 1.6 * s, 0.4 * s), [0.2, ry, -0.15]); // gada
  put(L, sph(0.32 * s, 8, 6), moss, T(0.95 * s, 2.5 * s, 0.55 * s));
}
function banyan(F: L, x: number, y: number, z: number, s: number, r: () => number) {
  put(F, cyl(0.7 * s, 1.2 * s, 6 * s, 9), 0x5a4a36, [x, y + 3 * s, z]);
  for (let i = 0; i < 6; i++) { const a = r() * TAU; put(F, cyl(0.12 * s, 0.35 * s, 2.4 * s, 5), 0x5a4a36, [x + Math.cos(a) * 1.1 * s, y + 0.9 * s, z + Math.sin(a) * 1.1 * s], [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]); }
  for (let i = 0; i < 5; i++) { const a = r() * TAU, d = 2 + r() * 2; put(F, cyl(0.3 * s, 0.5 * s, 4 * s, 6), 0x5a4a36, [x + Math.cos(a) * d * 0.5 * s, y + 6.5 * s, z + Math.sin(a) * d * 0.5 * s], [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]); }
  for (let i = 0; i < 14; i++) { const a = r() * TAU, d = r() * 4.2; put(F, cyl(0.04 * s, 0.05 * s, 5 * s, 3), 0x6a5a42, [x + Math.cos(a) * d * s, y + 5 * s, z + Math.sin(a) * d * s]); }
  for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r() * 3.6, h = 8 + r() * 2.5; const v = 0.75 + r() * 0.35; put(F, blob((2.2 + r() * 1.4) * s, i * 13 + 7), new THREE.Color(0.2 * v, 0.42 * v, 0.16 * v).getHex(), [x + Math.cos(a) * d * s, y + h * s, z + Math.sin(a) * d * s]); }
}
const frondT = ribbon(3.2, 0.5, 0.35, 8, 1);
function coconut(F: L, x: number, y: number, z: number, h: number, r: () => number) {
  const lean = r() * TAU, k = 0.12 + r() * 0.18;
  let px = x, pz = z, py = y;
  const segs = 6;
  for (let i = 0; i < segs; i++) {
    const u = (i + 0.5) / segs, dx = Math.cos(lean) * k * u * 2, dz = Math.sin(lean) * k * u * 2, sh = h / segs;
    put(F, cyl(0.17 - u * 0.05, 0.2 - u * 0.05, sh * 1.04, 7), i % 2 ? 0x8a7458 : 0x7a644a, [px + dx * sh / 2, py + sh / 2, pz + dz * sh / 2], [dz, 0, -dx]);
    px += dx * sh; pz += dz * sh; py += sh;
  }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + r() * 0.3; put(F, frondT.clone(), i % 2 ? 0x3a7a2a : 0x4a8a32, [px, py, pz], [0, -a, 0.25 + r() * 0.3], 1 + r() * 0.3); }
  for (let i = 0; i < 4; i++) put(F, sph(0.18, 6, 5), 0x6a5a22, [px + Math.cos(i * 1.6) * 0.25, py - 0.25, pz + Math.sin(i * 1.6) * 0.25]);
}
const bananaLeafT = ribbon(2.2, 0.55, 0.25, 7, 0);
function banana(F: L, x: number, y: number, z: number, s: number, r: () => number) {
  put(F, cyl(0.16 * s, 0.22 * s, 1.8 * s, 7), 0x6a8a3a, [x, y + 0.9 * s, z]);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + r(); put(F, bananaLeafT.clone(), i % 2 ? 0x5aa03a : 0x4a9030, [x, y + 1.7 * s, z], [0, -a, 0.6 + r() * 0.4], s); }
}
function fern(F: L, x: number, y: number, z: number, s: number, r: () => number) {
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + r(); put(F, frondT.clone(), 0x3e7a2c, [x, y + 0.1, z], [0, -a, 0.5 + r() * 0.3], 0.35 * s); }
}
/** Meru (pagoda bertumpang) Bali/Majapahit. */
function meru(L: L, x: number, y: number, z: number, tiers: number, s: number, ry = 0) {
  // REVISI: batur (fondasi batu) dalam yang tertanam ke tanah — meru di lereng tidak lagi melayang
  put(L, box(5.6 * s, 7 * s, 5.6 * s), 0x5e5a52, [x, y - 3.2 * s, z], [0, ry, 0]);
  put(L, box(6.2 * s, 0.4 * s, 6.2 * s), STONE, [x, y + 0.05 * s, z], [0, ry, 0]);
  put(L, box(5 * s, 1.0 * s, 5 * s), STONE, [x, y + 0.5 * s, z], [0, ry, 0]);
  put(L, box(3.6 * s, 2.6 * s, 3.6 * s), BRICK, [x, y + 2.3 * s, z], [0, ry, 0]);
  put(L, box(3.8 * s, 0.2 * s, 3.8 * s), STONE, [x, y + 3.6 * s, z], [0, ry, 0]);
  const T = tf(x, y, z, ry);
  put(L, box(1.0 * s, 1.8 * s, 0.1 * s), 0x4a2a14, T(0, 1.9 * s, 1.82 * s), [0, ry, 0]);
  put(L, box(1.3 * s, 0.25 * s, 0.14 * s), GOLD, T(0, 2.9 * s, 1.84 * s), [0, ry, 0]);
  let yy = 3.7 * s;
  for (let k = 0; k < tiers; k++) {
    const w = (3.2 - k * (2.2 / tiers)) * s;
    put(L, cyl(w * 0.35, w * 0.35, 0.5 * s, 4), 0x5a3a24, [x, yy + 0.25 * s, z], [0, ry + PI / 4, 0]);
    put(L, roofGeo(w, w, 1.0 * s, 0.15), 0x3a2e24, [x, yy + 0.4 * s, z], [0, ry, 0]);
    yy += 1.0 * s;
  }
  put(L, cyl(0.06 * s, 0.2 * s, 1.0 * s, 6), GOLD, [x, yy + 0.8 * s, z]);
  put(L, sph(0.2 * s, 8, 6), GOLD2, [x, yy + 1.35 * s, z]);
}
function koriAgung(L: L, x: number, y: number, z: number, ry: number, s: number) {
  const T = tf(x, y, z, ry);
  let yy = 0;
  for (let k = 0; k < 6; k++) { const w = (3.6 - k * 0.42) * s, h = (k === 0 ? 3.2 : 1.0) * s; put(L, box(w, h, w * 0.8), k % 2 ? BRICK2 : BRICK, T(0, yy + h / 2, 0), [0, ry, 0]); put(L, box(w + 0.15 * s, 0.14 * s, w * 0.8 + 0.15 * s), STONE, T(0, yy + h, 0), [0, ry, 0]); yy += h; }
  put(L, cone(0.4 * s, 1.2 * s, 4), STONE, T(0, yy + 0.6 * s, 0), [0, ry + PI / 4, 0]);
  put(L, box(1.2 * s, 2.2 * s, 0.1 * s), 0x3a2010, T(0, 1.1 * s, 1.45 * s), [0, ry, 0]);
  put(L, box(1.6 * s, 0.9 * s, 0.14 * s), STONE2, T(0, 2.7 * s, 1.47 * s), [0, ry, 0]); // kepala kala
}
function garuda(L: L, x: number, y: number, z: number, ry: number, s: number) {
  const T = tf(x, y, z, ry);
  put(L, box(2 * s, 1.6 * s, 2 * s), STONE, T(0, 0.8 * s, 0), [0, ry, 0]);
  put(L, box(2.3 * s, 0.2 * s, 2.3 * s), GOLD, T(0, 1.65 * s, 0), [0, ry, 0]);
  put(L, sph(0.55 * s, 10, 8), GOLD, T(0, 2.6 * s, 0), [0, ry, 0], [1, 1.4, 0.8]);
  put(L, sph(0.34 * s, 10, 8), GOLD, T(0, 3.6 * s, 0.15 * s));
  put(L, cone(0.12 * s, 0.5 * s, 6), 0xc87a20, T(0, 3.52 * s, 0.55 * s), [PI / 2 + 0.4, ry, 0]);
  put(L, cone(0.3 * s, 0.6 * s, 8), GOLD2, T(0, 4.0 * s, 0.1 * s));
  for (const e of [-1, 1]) {
    for (let k = 0; k < 5; k++) put(L, ribbon(2.2 * s, 0.3 * s, -0.25, 6), k % 2 ? GOLD : 0xc89030, T(e * 0.4 * s, 2.9 * s - k * 0.12 * s, -0.1 * s), [0, e > 0 ? -0.1 : PI + 0.1, (0.9 - k * 0.22)]);
    put(L, cyl(0.12 * s, 0.1 * s, 1.0 * s, 6), GOLD, T(e * 0.25 * s, 1.95 * s, 0.1 * s));
  }
  for (let k = 0; k < 5; k++) put(L, ribbon(1.4 * s, 0.22 * s, 0.1, 5), 0xc89030, T(0, 2.0 * s, -0.4 * s), [0, PI / 2 + (k - 2) * 0.25, -0.5]);
}
function naga(L: L, x: number, y: number, z: number, ry: number, s: number) {
  const T = tf(x, y, z, ry);
  put(L, box(2 * s, 1.6 * s, 2 * s), STONE, T(0, 0.8 * s, 0), [0, ry, 0]);
  put(L, box(2.3 * s, 0.2 * s, 2.3 * s), GOLD, T(0, 1.65 * s, 0), [0, ry, 0]);
  const pts: V3[] = [];
  for (let i = 0; i <= 16; i++) { const u = i / 16, a = u * TAU * 1.6; pts.push(T(Math.cos(a) * 0.8 * s * (1 - u * 0.4), 1.9 * s + u * 2.6 * s, Math.sin(a) * 0.8 * s * (1 - u * 0.4))); }
  put(L, tubeAlong(pts, 0.28 * s, 48, 8), GOLD, Z);
  const hd = pts[pts.length - 1]!;
  put(L, sph(0.42 * s, 10, 8), GOLD, [hd[0], hd[1] + 0.2 * s, hd[2]], [0, ry, 0], [1, 0.8, 1.4]);
  put(L, cone(0.35 * s, 0.9 * s, 8), GOLD2, [hd[0], hd[1] + 0.85 * s, hd[2]]);
  put(L, sph(0.07 * s, 6, 5), RED, [hd[0] + 0.2 * s, hd[1] + 0.3 * s, hd[2] + 0.4 * s]);
}
function lotusPool(L: L, G: L, x: number, y: number, z: number, w: number, d: number, r: () => number) {
  for (const [sx, sz, ww, dd] of [[0, d / 2, w + 1, 0.6], [0, -d / 2, w + 1, 0.6], [w / 2, 0, 0.6, d], [-w / 2, 0, 0.6, d]] as const) put(L, box(ww, 0.7, dd), STONE, [x + sx, y + 0.1, z + sz]);
  for (let i = 0; i < 14; i++) { const lx = x + (r() - 0.5) * (w - 1.5), lz = z + (r() - 0.5) * (d - 1.5); put(L, cyl(0.45 + r() * 0.3, 0.45, 0.04, 10), 0x3a7a30, [lx, y - 0.08, lz]); if (r() < 0.5) { put(L, cone(0.18, 0.3, 6), 0xff8ab8, [lx + 0.15, y + 0.1, lz]); put(G, sph(0.06, 5, 4), 0xffe080, [lx + 0.15, y + 0.12, lz]); } }
}

// ------------------------------------------------------------------ REVISI HD: pegunungan alami & pemandangan luar
/** Gunung alami (bukan kerucut): kubah polar dengan punggungan, lembah & warna menurut ketinggian.
 *  pal: "trop" hutan tropis, "snow" bersalju (Fuji), "jp" pinus Jepang, "ash" vulkanik terbakar. */
function mountain(F: L, x: number, y0: number, z: number, rad: number, h: number, seed: number, pal: "trop" | "snow" | "jp" | "ash", crater = false, flat = 1): (a: number, u: number) => V3 {
  const rings = 26, segs = 72, rr = rng(seed * 7919 + 3);
  const ph = [rr() * TAU, rr() * TAU, rr() * TAU, rr() * TAU, rr() * TAU];
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const cc = new THREE.Color();
  const C = pal === "ash"
    ? [new THREE.Color(0x2a2020), new THREE.Color(0x3a2a26), new THREE.Color(0x4a3430), new THREE.Color(0x6a2a1a)]
    : pal === "snow"
      ? [new THREE.Color(0x3e6a3a), new THREE.Color(0x4a5a48), new THREE.Color(0x6a6a72), new THREE.Color(0xf4f6ff)]
      : pal === "jp"
        ? [new THREE.Color(0x2e5a34), new THREE.Color(0x2a4a30), new THREE.Color(0x3e5a3c), new THREE.Color(0x6a6e60)]
        : [new THREE.Color(0x3a7a2e), new THREE.Color(0x2c5e26), new THREE.Color(0x5a6a3e), new THREE.Color(0x7a6e5a)];
  const surf = (a: number, u: number): V3 => {
    const ridge = 0.5 * Math.abs(Math.sin(a * 3 + ph[0]! + u * 2.2)) + 0.32 * Math.abs(Math.sin(a * 7 + ph[1]! - u * 3.1)) + 0.18 * Math.abs(Math.sin(a * 15 + ph[2]! + u * 5));
    let prof = Math.pow(1 - u, 1.55 * flat) * (1 + 0.6 * u * (1 - u));
    if (crater && u < 0.1) prof = 0.9 + u * 0.9 - (0.1 - u) * 1.2;
    const hh = h * prof * (0.8 + 0.28 * ridge * (0.25 + u * 1.4)) + Math.sin(a * 2 + ph[3]!) * h * 0.04 * u;
    const dr = rad * u * (1 + 0.14 * Math.sin(a * 2 + ph[4]!) + 0.07 * Math.sin(a * 5 + ph[0]!));
    return [x + Math.cos(a) * dr, y0 + hh - u * u * 4, z + Math.sin(a) * dr];
  };
  for (let i = 0; i <= rings; i++) {
    const u = i / rings;
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * TAU;
      const ridge = 0.5 * Math.abs(Math.sin(a * 3 + ph[0]! + u * 2.2)) + 0.32 * Math.abs(Math.sin(a * 7 + ph[1]! - u * 3.1)) + 0.18 * Math.abs(Math.sin(a * 15 + ph[2]! + u * 5));
      let prof = Math.pow(1 - u, 1.55 * flat) * (1 + 0.6 * u * (1 - u));
      if (crater && u < 0.1) prof = 0.9 + u * 0.9 - (0.1 - u) * 1.2;
      const hh = h * prof * (0.8 + 0.28 * ridge * (0.25 + u * 1.4)) + Math.sin(a * 2 + ph[3]!) * h * 0.04 * u;
      const dr = rad * u * (1 + 0.14 * Math.sin(a * 2 + ph[4]!) + 0.07 * Math.sin(a * 5 + ph[0]!));
      const px = x + Math.cos(a) * dr, pz = z + Math.sin(a) * dr, py = y0 + hh - u * u * 4;
      pos.push(px, py, pz);
      const hf = hh / h;
      if (pal === "snow") { const sl = 0.62 + Math.sin(a * 9 + ph[1]!) * 0.06 + ridge * 0.05; cc.copy(hf < 0.3 ? C[0]! : hf < 0.5 ? C[1]! : C[2]!); if (hf > sl) cc.copy(C[3]!).multiplyScalar(0.92 + ridge * 0.08); }
      else if (pal === "ash") { cc.copy(C[0]!).lerp(C[2]!, hf); if (ridge < 0.22 && hf > 0.35) cc.lerp(C[3]!, 0.6); }
      else { cc.copy(C[0]!).lerp(C[1]!, Math.min(1, hf * 1.6)); if (hf > 0.62) cc.lerp(C[2]!, (hf - 0.62) * 2.2); if (ridge > 0.72 && hf > 0.4) cc.lerp(C[3]!, 0.35); }
      const v = 0.86 + hash2(i, j, seed) * 0.16 - (1 - ridge) * 0.06; col.push(cc.r * v, cc.g * v, cc.b * v);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) { const a = i * (segs + 1) + j, b = a + segs + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  // REVISI: satukan normal di sambungan a=0/2π & di puncak — dulu muncul garis lurus gelap membelah lereng gunung
  { const nm = g.getAttribute("normal") as THREE.BufferAttribute, n = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i <= rings; i++) { const a0 = i * (segs + 1), a1 = a0 + segs; n.fromBufferAttribute(nm, a0).add(q.fromBufferAttribute(nm, a1)).normalize(); nm.setXYZ(a0, n.x, n.y, n.z); nm.setXYZ(a1, n.x, n.y, n.z); }
    n.set(0, 0, 0); for (let j = 0; j <= segs; j++) n.add(q.fromBufferAttribute(nm, j)); n.normalize(); for (let j = 0; j <= segs; j++) nm.setXYZ(j, n.x, n.y, n.z);
    nm.needsUpdate = true; }
  put(F, g, 0xffffff, Z);
  return surf;
}
/** Pohon hutan jauh: 3 gumpalan berbeda warna (lebih rimbun dari satu gumpal). */
function farTree(F: L, x: number, y: number, z: number, s: number, r: () => number, tint: [number, number, number]) {
  put(F, cyl(0.25 * s, 0.4 * s, 3 * s, 5), 0x4a3a2a, [x, y + 1.5 * s, z]);
  for (let k = 0; k < 3; k++) { const v = 0.7 + r() * 0.45, a = r() * TAU; put(F, blob((1.8 + r() * 1.2) * s, Math.floor(r() * 999), 0), new THREE.Color(tint[0] * v, tint[1] * v, tint[2] * v).getHex(), [x + Math.cos(a) * 0.9 * s, y + (3.6 + k * 0.9) * s, z + Math.sin(a) * 0.9 * s]); }
}
/** Bukit sawah bertingkat (subak): teras melengkung berisi air berkilau + pematang hijau. */
function riceHill(F: L, G: L, x: number, y: number, z: number, s: number, face: number, r: () => number) {
  const steps = 7;
  for (let k = 0; k < steps; k++) {
    const rad = (16 - k * 2) * s, yy = y + k * 1.15 * s, span = 2.2 - k * 0.08, t0 = face - span / 2;
    const wall = new THREE.CylinderGeometry(rad, rad + 0.5 * s, 1.2 * s, 28, 1, false, t0, span);
    put(F, wall, k % 2 ? 0x5a7a34 : 0x6a8a3a, [x, yy + 0.6 * s, z]);
    const top = new THREE.RingGeometry(rad - 2 * s, rad, 28, 1, t0 - PI / 2, span).rotateX(-PI / 2);
    put(F, top, 0xffffff, [x, yy + 1.2 * s, z]);
    const tg = F[F.length - 1]!, c = tg.getAttribute("color") as THREE.BufferAttribute, wet = k % 3 !== 1;
    for (let i = 0; i < c.count; i++) { const v = 0.9 + Math.random() * 0.1; if (wet) c.setXYZ(i, 0.48 * v, 0.72 * v, 0.66 * v); else c.setXYZ(i, 0.5 * v, 0.78 * v, 0.24 * v); }
    if (k < steps - 1) for (let i = 0; i < 2; i++) { const a = t0 + r() * span; put(F, cone(0.5 * s, 1.0 * s, 6), 0xd8b860, [x + Math.sin(a) * (rad - 1) , yy + 1.7 * s, z + Math.cos(a) * (rad - 1)]); }
  }
  put(F, blob(5 * s, 31, 1), 0x3a6a2a, [x, y + steps * 1.15 * s + 1.5 * s, z]);
  void G;
}
/** Candi stupa bertingkat ala Borobudur — berdiri di atas bukit (alas ditanam ke tanah). */
function stupaTemple(L: L, G: L, x: number, y: number, z: number, s: number) {
  const ST = 0x8a8478, ST2 = 0x6e6a60, ST3 = 0xa09a8c;
  put(L, box(30 * s, 6 * s, 30 * s), ST2, [x, y - 2 * s, z]);
  put(L, box(32 * s, 12 * s, 32 * s), 0x5e5a52, [x, y - 10 * s, z]);   // REVISI: fondasi dalam (tidak melayang di lereng)
  let yy = y + 1 * s;
  for (let k = 0; k < 5; k++) {
    const w = (26 - k * 3.4) * s;
    put(L, box(w, 2.2 * s, w), k % 2 ? ST : ST3, [x, yy + 1.1 * s, z]);
    put(L, box(w + 0.6 * s, 0.35 * s, w + 0.6 * s), ST2, [x, yy + 2.2 * s, z]);
    for (const e of [-1, 1]) for (let i = 0; i < 7; i++) { const o = (i - 3) / 7 * w; put(L, cone(0.4 * s, 1 * s, 4), ST, [x + o, yy + 2.8 * s, z + e * w / 2], [0, PI / 4, 0]); put(L, cone(0.4 * s, 1 * s, 4), ST, [x + e * w / 2, yy + 2.8 * s, z + o], [0, PI / 4, 0]); }
    for (const e of [-1, 1]) { put(L, box(3 * s, 2.3 * s, 0.4 * s), ST2, [x, yy + 1.1 * s, z + e * (w / 2 + 0.1 * s)]); put(L, box(0.4 * s, 2.3 * s, 3 * s), ST2, [x + e * (w / 2 + 0.1 * s), yy + 1.1 * s, z]); }
    yy += 2.4 * s;
  }
  for (let k = 0; k < 3; k++) {
    const rr = (7.5 - k * 2.2) * s;
    put(L, cyl(rr + 1.2 * s, rr + 1.4 * s, 1.0 * s, 32), ST3, [x, yy + 0.5 * s, z]);
    const n = 24 - k * 6;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, bx = x + Math.cos(a) * rr, bz = z + Math.sin(a) * rr; put(L, new THREE.SphereGeometry(0.75 * s, 10, 6, 0, TAU, 0, PI * 0.62), ST, [bx, yy + 1.0 * s, bz], Z, [1, 1.25, 1]); put(L, cyl(0.12 * s, 0.25 * s, 0.9 * s, 6), ST, [bx, yy + 2.3 * s, bz]); }
    yy += 1.0 * s;
  }
  put(L, new THREE.SphereGeometry(2.8 * s, 16, 10, 0, TAU, 0, PI * 0.6), ST3, [x, yy + 0.2 * s, z], Z, [1, 1.15, 1]);
  put(L, cyl(0.6 * s, 1.0 * s, 1.0 * s, 8), ST, [x, yy + 3.6 * s, z]);
  put(L, cone(0.5 * s, 3.2 * s, 8), ST, [x, yy + 5.6 * s, z]);
  put(G, sph(0.35 * s, 8, 6), 0xffe0a0, [x, yy + 7.4 * s, z]);
}
/** Candi menjulang ala Prambanan (ratna di setiap tingkat). */
function candiSpire(L: L, x: number, y: number, z: number, s: number, col = 0x9a5038) {
  // REVISI: batur bertingkat yang tertanam dalam ke bukit — kaki candi selalu menyentuh tanah (tidak melayang)
  // REVISI NYAMBUNG: dulu kaki & tingkat selang-seling selalu abu-abu walau tubuh candi bata merah (terlihat tambal-sulam).
  //  Sekarang seluruh candi memakai satu keluarga warna: bata Majapahit (default) atau andesit abu.
  const brick = ((col >> 16) & 255) - (col & 255) > 30;
  const B0 = brick ? 0x6a3424 : 0x5e5a52, B1 = brick ? 0x7a3c28 : 0x6e6a60, ALT = brick ? 0x8a4430 : 0x7a7468, DOOR = brick ? 0x2a1610 : 0x3a3428;
  put(L, box(10 * s, 10 * s, 10 * s), B0, [x, y - 8 * s, z]);
  put(L, box(9 * s, 1.2 * s, 9 * s), B1, [x, y - 3.4 * s, z]);
  put(L, box(8 * s, 6 * s, 8 * s), B1, [x, y - 1 * s, z]);
  put(L, box(6.4 * s, 4.5 * s, 6.4 * s), col, [x, y + 4.2 * s, z]);
  for (const e of [-1, 1]) { put(L, box(1.6 * s, 3 * s, 0.4 * s), DOOR, [x, y + 3.8 * s, z + e * 3.25 * s]); put(L, box(0.4 * s, 3 * s, 1.6 * s), DOOR, [x + e * 3.25 * s, y + 3.8 * s, z]); }
  let yy = y + 6.4 * s;
  for (let k = 0; k < 5; k++) {
    const w = (5.6 - k * 0.95) * s;
    put(L, box(w, 1.3 * s, w), k % 2 ? ALT : col, [x, yy + 0.65 * s, z]);
    for (const ex of [-1, 1]) for (const ez of [-1, 1]) put(L, cone(0.3 * s, 0.9 * s, 6), col, [x + ex * w * 0.45, yy + 1.7 * s, z + ez * w * 0.45]);
    yy += 1.35 * s;
  }
  put(L, cyl(0.5 * s, 0.9 * s, 1.2 * s, 8), col, [x, yy + 0.6 * s, z]);
  put(L, cone(0.45 * s, 2.4 * s, 8), col, [x, yy + 2.4 * s, z]);
}
/** REVISI RAMAI: warga / penonton sederhana (kain batik, baju, kepala, blangkon/udeng). */
function person(L: L, x: number, y: number, z: number, ry: number, s: number, cloth: number, top: number, skin = 0xc08a5e, hat = 0x3a2a1e) {
  const T = tf(x, y, z, ry);
  put(L, cyl(0.2 * s, 0.27 * s, 0.85 * s, 8), cloth, T(0, 0.43 * s, 0));
  put(L, cyl(0.2 * s, 0.17 * s, 0.6 * s, 8), top, T(0, 1.15 * s, 0));
  for (const e of [-1, 1]) put(L, cyl(0.055 * s, 0.05 * s, 0.55 * s, 6), top === skin ? skin : top, T(e * 0.25 * s, 1.12 * s, 0.02 * s), [0.1, ry, e * 0.15]);
  put(L, sph(0.15 * s, 10, 8), skin, T(0, 1.6 * s, 0));
  put(L, cyl(0.155 * s, 0.16 * s, 0.09 * s, 10), hat, T(0, 1.69 * s, 0));
}
/** Prajurit Bhayangkara: zirah kulit, ketopong emas, tombak & tameng bundar. */
function bhayangkara(L: L, x: number, y: number, z: number, ry: number, s: number) {
  const T = tf(x, y, z, ry);
  person(L, x, y, z, ry, s, 0x7a1a14, 0x5a3a22, 0xb88258, 0xe0b040);
  put(L, cone(0.17 * s, 0.25 * s, 10), 0xe0b040, T(0, 1.82 * s, 0));
  put(L, cyl(0.03 * s, 0.03 * s, 2.7 * s, 5), 0x4a3020, T(0.32 * s, 1.35 * s, 0.05 * s));
  put(L, cone(0.06 * s, 0.32 * s, 6), 0xd8d8e0, T(0.32 * s, 2.85 * s, 0.05 * s));
  put(L, cyl(0.36 * s, 0.36 * s, 0.06 * s, 14), 0x8a2a1a, T(-0.3 * s, 1.1 * s, 0.14 * s), [PI / 2, ry, 0]);
  put(L, cyl(0.1 * s, 0.1 * s, 0.08 * s, 10), 0xe0b040, T(-0.3 * s, 1.1 * s, 0.18 * s), [PI / 2, ry, 0]);
}
/** Pendopo gamelan: atap joglo, bilah saron, deretan bonang & gong ageng tergantung. */
function gamelanPendopo(L: L, x: number, y: number, z: number, ry: number, s: number) {
  const T = tf(x, y, z, ry);
  put(L, box(10 * s, 0.6 * s, 7 * s), 0x7a3c28, T(0, 0.3 * s, 0), [0, ry, 0]);
  for (const px of [-4.2, 4.2]) for (const pz of [-2.8, 2.8]) put(L, cyl(0.18 * s, 0.2 * s, 3.6 * s, 8), 0x6a2a18, T(px * s, 2.4 * s, pz * s));
  put(L, roofGeo(6.2 * s, 4.4 * s, 2.4 * s, 0.3), 0x4a2e1e, T(0, 4.2 * s, 0), [0, ry, 0]);
  put(L, roofGeo(3 * s, 2 * s, 1.6 * s, 0.25), 0x4a2e1e, T(0, 6.3 * s, 0), [0, ry, 0]);
  for (let i = 0; i < 4; i++) { put(L, box(1.4 * s, 0.35 * s, 0.6 * s), 0x5a2a18, T((-3 + i * 2) * s, 0.8 * s, 1.2 * s), [0, ry, 0]); for (let k = 0; k < 6; k++) put(L, box(0.16 * s, 0.05 * s, 0.5 * s), 0xd0a040, T((-3.6 + i * 2 + k * 0.22) * s, 1.0 * s, 1.2 * s), [0, ry, 0]); }
  for (let i = 0; i < 10; i++) put(L, sph(0.14 * s, 10, 6), 0xc89838, T((-2.5 + i * 0.55) * s, 1.05 * s, -0.6 * s), Z, [1, 0.55, 1]);
  put(L, box(3.4 * s, 0.15 * s, 0.15 * s), 0x5a2a18, T(0, 3.0 * s, -2.2 * s), [0, ry, 0]);
  for (const e of [-1, 1]) put(L, box(0.15 * s, 2.4 * s, 0.15 * s), 0x5a2a18, T(e * 1.7 * s, 1.8 * s, -2.2 * s));
  put(L, cyl(0.9 * s, 0.9 * s, 0.16 * s, 24), 0xb88a30, T(0, 1.95 * s, -2.2 * s), [PI / 2, ry, 0]);
  put(L, sph(0.22 * s, 10, 8), 0xd8a840, T(0, 1.95 * s, -2.1 * s), Z, [1, 1, 0.5]);
  for (let i = 0; i < 5; i++) person(L, x + Math.cos(ry) * (-3 + i * 1.5) * s, y + 0.6 * s, z - Math.sin(ry) * (-3 + i * 1.5) * s + 0.1, ry, 0.9 * s, 0x3a2a5a, 0xc08a5e);
}
/** ATAKEBUNE — kapal perang lapis besi armada Oda (1578): lambung hitam berlapis pelat besi, menara 3 tingkat, layar mon Oda. */
function atakebune(L: L, G: L, s: number) {
  put(L, box(6 * s, 2.6 * s, 22 * s), 0x1e1a1c, [0, 0.6 * s, 0]);
  put(L, cone(3.4 * s, 6 * s, 4), 0x1e1a1c, [0, 0.6 * s, 13.6 * s], [PI / 2, PI / 4, 0], [1, 1, 0.55]);
  for (const e of [-1, 1]) for (let k = 0; k < 9; k++) { put(L, box(0.12 * s, 1.5 * s, 2.2 * s), 0x2c2c32, [e * 3.06 * s, 1.4 * s, (-9 + k * 2.3) * s]); put(L, cyl(0.12 * s, 0.12 * s, 0.9 * s, 6), 0x141414, [e * 3.3 * s, 1.6 * s, (-8 + k * 2.3) * s], [0, 0, PI / 2]); }
  put(L, box(6.4 * s, 0.3 * s, 22.4 * s), 0x3a2a1e, [0, 2.0 * s, 0]);
  put(L, box(4.6 * s, 2.6 * s, 9 * s), 0x2a2224, [0, 3.4 * s, -2 * s]); put(L, roofGeo(3 * s, 5.4 * s, 1.4 * s, 0.25), 0x24262c, [0, 4.7 * s, -2 * s]);
  put(L, box(3.2 * s, 2 * s, 4.4 * s), 0xece6d8, [0, 6.3 * s, -2.5 * s]); put(L, roofGeo(2.2 * s, 2.8 * s, 1.2 * s, 0.3), 0x24262c, [0, 7.3 * s, -2.5 * s]);
  put(L, box(3.3 * s, 0.12 * s, 0.12 * s), 0xe0b040, [0, 7.35 * s, -1 * s]);
  put(L, cyl(0.16 * s, 0.2 * s, 12 * s, 6), 0x3a2a1e, [0, 8 * s, 4 * s]);
  put(L, box(7 * s, 6 * s, 0.12 * s), 0xe8dcc0, [0, 10 * s, 4.1 * s]);
  put(L, cyl(1.5 * s, 1.5 * s, 0.14 * s, 20), 0x8a1414, [0, 10 * s, 4.2 * s], [PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; put(L, sph(0.42 * s, 8, 6), 0x1a1214, [Math.sin(a) * 0.62 * s, 10 * s + Math.cos(a) * 0.62 * s, 4.32 * s], Z, [1, 1, 0.3]); }
  for (const e of [-1, 1]) put(G, box(0.4 * s, 0.6 * s, 0.4 * s), 0xffb060, [e * 2.6 * s, 2.6 * s, -9 * s]);
}
/** Rumah joglo / limasan desa (atap tinggi bertumpang). */
function joglo(L: L, x: number, y: number, z: number, ry: number, s: number, r: () => number) {
  const T = tf(x, y, z, ry);
  put(L, box(6 * s, 0.6 * s, 5 * s), 0x8a7a64, T(0, 0.3 * s, 0), [0, ry, 0]);
  put(L, box(5.2 * s, 2.4 * s, 4.2 * s), r() < 0.5 ? 0xc8a878 : 0xb8966a, T(0, 1.8 * s, 0), [0, ry, 0]);
  put(L, box(1 * s, 1.8 * s, 0.1 * s), 0x4a2a14, T(0, 1.5 * s, 2.12 * s), [0, ry, 0]);
  put(L, roofGeo(3.6 * s, 3.0 * s, 1.6 * s, 0.15), 0x7a3a24, T(0, 3.0 * s, 0), [0, ry, 0]);
  put(L, roofGeo(1.9 * s, 1.5 * s, 1.6 * s, 0.1), 0x8a4428, T(0, 4.4 * s, 0), [0, ry, 0]);
}

// ------------------------------------------------------------------ properti JEPANG
const WOODJ = 0x6a4a30, WOODD = 0x3a2a1e, PLASTER = 0xece6d8, TILE = 0x3e434a, IRON = 0x2a2828, VERM = 0xc8321e;
function toro(L: L, G: L, x: number, y: number, z: number, s: number, glowCol: number) {
  put(L, cyl(0.5 * s, 0.6 * s, 0.25 * s, 6), STONE, [x, y + 0.12 * s, z]);
  put(L, cyl(0.15 * s, 0.2 * s, 1.3 * s, 8), STONE, [x, y + 0.9 * s, z]);
  put(L, cyl(0.42 * s, 0.32 * s, 0.2 * s, 6), STONE, [x, y + 1.6 * s, z]);
  put(L, box(0.5 * s, 0.5 * s, 0.5 * s), STONE2, [x, y + 1.95 * s, z]);
  put(G, box(0.36 * s, 0.32 * s, 0.54 * s), glowCol, [x, y + 1.95 * s, z]);
  put(G, box(0.54 * s, 0.32 * s, 0.36 * s), glowCol, [x, y + 1.95 * s, z]);
  put(L, roofGeo(0.55 * s, 0.55 * s, 0.4 * s, 0.4, 4, 6), STONE, [x, y + 2.2 * s, z]);
  put(L, sph(0.12 * s, 6, 5), STONE, [x, y + 2.7 * s, z]);
}
function fireBasket(L: L, x: number, y: number, z: number, h: number) {
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; put(L, cyl(0.04, 0.05, h * 1.05, 5), IRON, [x + Math.cos(a) * 0.3, y + h / 2, z + Math.sin(a) * 0.3], [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3]); }
  put(L, cyl(0.45, 0.3, 0.5, 10, ), IRON, [x, y + h + 0.1, z]);
  put(L, tor(0.45, 0.03, TAU, 12), IRON, [x, y + h + 0.35, z], [PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) put(L, box(0.1, 0.4, 0.1), 0x3a2414, [x + Math.cos(i * 1.3) * 0.2, y + h + 0.4, z + Math.sin(i * 1.3) * 0.2], [0.4, i, 0]);
}
function weaponRack(L: L, x: number, y: number, z: number, ry: number, katana = false) {
  const T = tf(x, y, z, ry);
  for (const e of [-1, 1]) put(L, box(0.14, 1.8, 0.14), WOODD, T(e * 1.0, 0.9, 0), [0, ry, 0]);
  put(L, box(2.3, 0.12, 0.2), WOODD, T(0, 1.5, 0), [0, ry, 0]); put(L, box(2.3, 0.12, 0.2), WOODD, T(0, 0.4, 0), [0, ry, 0]);
  for (let i = 0; i < 5; i++) {
    const lx = -0.8 + i * 0.4;
    if (katana) { put(L, box(0.06, 1.3, 0.04), 0x1a1a1a, T(lx, 0.95, 0.12), [0.05, ry, 0]); put(L, box(0.16, 0.03, 0.12), GOLD, T(lx, 0.62, 0.12), [0, ry, 0]); }
    else { put(L, cyl(0.025, 0.03, 2.6, 4), WOODJ, T(lx, 1.3, 0.12), [0.12, ry, 0]); put(L, cone(0.05, 0.3, 4), 0xc0c4cc, T(lx, 2.7, 0.28), [0.12, ry, 0]); }
  }
}
function crateStack(L: L, x: number, y: number, z: number, r: () => number) {
  for (let i = 0; i < 3; i++) { const s = 0.7 + r() * 0.4; put(L, box(s, s, s), i % 2 ? 0x8a6a44 : 0x7a5a38, [x + (r() - 0.5) * 1.4, y + s / 2 + (i === 2 ? 0.8 : 0), z + (r() - 0.5) * 1.4], [0, r() * PI, 0]); }
  for (let i = 0; i < 2; i++) { const bx = x + 1.2 + i * 0.75, bz = z + (r() - 0.5); put(L, cyl(0.34, 0.34, 0.85, 10), 0x7a5232, [bx, y + 0.42, bz]); put(L, tor(0.35, 0.03, TAU, 12), IRON, [bx, y + 0.65, bz], [PI / 2, 0, 0]); put(L, tor(0.35, 0.03, TAU, 12), IRON, [bx, y + 0.2, bz], [PI / 2, 0, 0]); }
}
function torii(L: L, x: number, y: number, z: number, ry: number, s: number, col: number, rope = false) {
  const T = tf(x, y, z, ry);
  for (const e of [-1, 1]) { put(L, cyl(0.24 * s, 0.3 * s, 5 * s, 10), col, T(e * 2 * s, 2.5 * s, 0)); put(L, cyl(0.36 * s, 0.36 * s, 0.4 * s, 10), 0x1a1a1a, T(e * 2 * s, 0.2 * s, 0)); }
  put(L, box(5.4 * s, 0.32 * s, 0.4 * s), col, T(0, 4.0 * s, 0), [0, ry, 0]);
  const kas = new THREE.BoxGeometry(6.6 * s, 0.4 * s, 0.6 * s, 12, 1, 1), kp = kas.getAttribute("position");
  for (let i = 0; i < kp.count; i++) { const u = kp.getX(i) / (3.3 * s); kp.setY(i, kp.getY(i) + Math.pow(Math.abs(u), 3) * 0.35 * s); }
  kas.computeVertexNormals();
  put(L, kas, 0x1a1a1a, T(0, 5.1 * s, 0), [0, ry, 0]);
  put(L, box(6.2 * s, 0.25 * s, 0.5 * s), col, T(0, 4.8 * s, 0), [0, ry, 0]);
  put(L, box(0.3 * s, 0.7 * s, 0.3 * s), col, T(0, 4.45 * s, 0), [0, ry, 0]);
  if (rope) {
    const pts: V3[] = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(T(-2 * s + u * 4 * s, 3.4 * s - Math.sin(u * PI) * 0.5 * s, 0)); }
    put(L, tubeAlong(pts, 0.12 * s, 20, 6), 0xc8b480, Z);
    for (let i = 1; i < 6; i++) { const p = pts[i * 2 - 1]!; put(L, box(0.2 * s, 0.6 * s, 0.02 * s), 0xffffff, [p[0], p[1] - 0.4 * s, p[2]], [0, ry, 0.1]); }
  }
}
function sakura(F: L, x: number, y: number, z: number, s: number, r: () => number) {
  put(F, cyl(0.25 * s, 0.4 * s, 3 * s, 8), 0x4a3430, [x, y + 1.5 * s, z], [0, 0, (r() - 0.5) * 0.2]);
  for (let i = 0; i < 5; i++) { const a = r() * TAU; put(F, cyl(0.08 * s, 0.18 * s, 3 * s, 6), 0x4a3430, [x + Math.cos(a) * 1.0 * s, y + 3.6 * s, z + Math.sin(a) * 1.0 * s], [Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8]); }
  for (let i = 0; i < 11; i++) { const a = r() * TAU, d = r() * 2.8, v = r(); put(F, blob((1.0 + r() * 0.8) * s, i * 7 + 3), v < 0.33 ? 0xffb8cc : v < 0.66 ? 0xffc8d8 : 0xffe0ea, [x + Math.cos(a) * d * s, y + (4.2 + r() * 1.6) * s, z + Math.sin(a) * d * s]); }
}
function pine(F: L, x: number, y: number, z: number, s: number, r: () => number) {
  const lean = (r() - 0.5) * 0.5;
  put(F, cyl(0.18 * s, 0.32 * s, 5 * s, 7), 0x4a3a2e, [x, y + 2.5 * s, z], [0, 0, lean]);
  for (let i = 0; i < 4; i++) { const a = r() * TAU, d = 0.6 + r() * 1.4, h = 2.4 + i * 0.9; put(F, sph((1.0 + r() * 0.4) * s, 9, 6), 0x2a4a2a, [x + Math.cos(a) * d * s - lean * h * s, y + h * s, z + Math.sin(a) * d * s], Z, [1.5, 0.42, 1.2]); }
  put(F, sph(0.9 * s, 9, 6), 0x2e522e, [x - lean * 5.5 * s, y + 5.6 * s, z], Z, [1.3, 0.5, 1.1]);
}
/** Menara/bangunan kayu Jepang bertingkat (yagura / tenshu). */
function tower(L: L, G: L, x: number, y: number, z: number, ry: number, tiers: number, s: number, wall: number, roof: number, trim: number, windowGlow: number) {
  const T = tf(x, y, z, ry);
  // fondasi ishigaki miring
  put(L, cyl(3.8 * s, 4.8 * s, 3.5 * s, 4), 0x7a766c, T(0, 1.75 * s, 0), [0, ry + PI / 4, 0]);
  let yy = 3.5 * s;
  for (let k = 0; k < tiers; k++) {
    const w = (5.0 - k * (3.0 / Math.max(1, tiers))) * s, h = (k === 0 ? 2.4 : 1.8) * s;
    put(L, box(w, h, w), wall, T(0, yy + h / 2, 0), [0, ry, 0]);
    put(L, box(w + 0.05 * s, 0.15 * s, w + 0.05 * s), trim, T(0, yy + h * 0.25, 0), [0, ry, 0]);
    for (const e of [-1, 1]) for (let wdx = -1; wdx <= 1; wdx++) put(G, box(0.45 * s, 0.4 * s, 0.05 * s), windowGlow, T(wdx * w * 0.28, yy + h * 0.6, e * (w / 2 + 0.03 * s)), [0, ry, 0]);
    put(L, roofGeo(w * 0.78, w * 0.78, 1.3 * s, 0.5), roof, T(0, yy + h, 0), [0, ry, 0]);
    put(L, box(w * 1.56, 0.08 * s, 0.08 * s), trim, T(0, yy + h + 0.05 * s, w * 0.78), [0, ry, 0]);
    put(L, box(w * 1.56, 0.08 * s, 0.08 * s), trim, T(0, yy + h + 0.05 * s, -w * 0.78), [0, ry, 0]);
    yy += h + 1.0 * s;
  }
  put(L, box(0.3 * s, 0.6 * s, 2.0 * s), roof, T(0, yy + 0.2 * s, 0), [0, ry, 0]);
  for (const e of [-1, 1]) put(L, cone(0.18 * s, 0.7 * s, 5), GOLD, T(0, yy + 0.6 * s, e * 1.0 * s), [e * 0.6, ry, 0]); // shachihoko
  return yy;
}
function bambooFence(L: L, x0: number, z0: number, x1: number, z1: number, y: number, h: number) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(len / 0.16)), ry = -Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; put(L, cyl(0.07, 0.07, h + (i % 3) * 0.08, 5), i % 2 ? 0xb8a26a : 0xa8925a, [x0 + (x1 - x0) * u, y + h / 2, z0 + (z1 - z0) * u]); }
  for (const hh of [0.3, 0.75]) put(L, box(len, 0.06, 0.12), 0x5a4a2a, [(x0 + x1) / 2, y + h * hh, (z0 + z1) / 2], [0, ry, 0]);
}
function palisade(L: L, x: number, y: number, z: number, ry: number, n: number) {
  const T = tf(x, y, z, ry);
  for (let i = 0; i < n; i++) { const lx = (i - (n - 1) / 2) * 0.42; put(L, cyl(0.15, 0.17, 2.2, 6), 0x6a5034, T(lx, 1.0, 0), [0.45, ry, 0]); put(L, cone(0.15, 0.4, 6), 0x8a6a44, T(lx, 2.0, 0.48), [0.45, ry, 0]); }
  put(L, box(n * 0.42, 0.12, 0.12), 0x3a2a1a, T(0, 0.9, 0.2), [0, ry, 0]);
}
function oni(L: L, x: number, y: number, z: number, ry: number, s: number) {
  const T = tf(x, y, z, ry), sk = 0x5a5458;
  put(L, box(2.0 * s, 0.8 * s, 2.0 * s), 0x2a2828, T(0, 0.4 * s, 0), [0, ry, 0]);
  for (const e of [-1, 1]) { put(L, cyl(0.28 * s, 0.24 * s, 1.5 * s, 8), sk, T(e * 0.4 * s, 1.55 * s, 0)); put(L, cyl(0.22 * s, 0.2 * s, 1.3 * s, 8), sk, T(e * 0.85 * s, 3.0 * s, 0.1 * s), [0, 0, e * 0.5]); put(L, cone(0.1 * s, 0.6 * s, 6), 0xe8e0c8, T(e * 0.25 * s, 4.65 * s, 0), [0, 0, -e * 0.35]); }
  put(L, sph(0.75 * s, 10, 8), sk, T(0, 3.0 * s, 0), Z, [1, 1.2, 0.8]);
  put(L, sph(0.42 * s, 10, 8), sk, T(0, 4.1 * s, 0.05 * s));
  put(L, box(1.4 * s, 0.4 * s, 0.9 * s), 0x8a1a1a, T(0, 2.3 * s, 0), [0, ry, 0]); // cawat
  put(L, cyl(0.1 * s, 0.24 * s, 2.6 * s, 8), 0x1a1a1a, T(1.25 * s, 2.6 * s, 0.4 * s), [0.3, ry, -0.4]); // kanabo
  for (let k = 0; k < 6; k++) put(L, cone(0.06 * s, 0.14 * s, 4), 0x8a8a8a, T(1.25 * s + 0.4 * s * Math.sin(-0.4), 3.2 * s + k * 0.18 * s, 0.55 * s), [0, 0, PI / 2]);
}
function taiko(L: L, x: number, y: number, z: number, ry: number, s: number) {
  const T = tf(x, y, z, ry);
  for (const e of [-1, 1]) put(L, box(0.14 * s, 1.6 * s, 0.14 * s), 0x1a1a1a, T(e * 0.9 * s, 0.8 * s, 0), [0, ry, 0]);
  put(L, cyl(0.85 * s, 0.85 * s, 1.0 * s, 16), 0x8a1a18, T(0, 1.6 * s, 0), [0, ry, PI / 2]);
  for (const e of [-1, 1]) put(L, cyl(0.8 * s, 0.8 * s, 0.03 * s, 16), 0xe8dcc0, T(e * 0.52 * s, 1.6 * s, 0), [0, ry, PI / 2]);
}
function boat(F: L, x: number, y: number, z: number, ry: number, s: number) {
  put(F, sph(1.0, 12, 6), 0x6a4a2a, [x, y, z], [0, ry, 0], [2.6 * s, 0.5 * s, 0.8 * s]);
  put(F, cyl(0.06 * s, 0.06 * s, 4 * s, 5), WOODD, [x, y + 2 * s, z]);
  put(F, box(0.05 * s, 2.6 * s, 1.8 * s), 0xe8e0d0, [x, y + 2.4 * s, z], [0, ry + PI / 2, 0]);
}

/** Rumah nelayan / minka beratap jerami. */
function minka(L: L, G: L, x: number, y: number, z: number, ry: number, s: number) {
  const T = tf(x, y, z, ry);
  put(L, box(5 * s, 0.5 * s, 4 * s), 0x6a665e, T(0, 0.25 * s, 0), [0, ry, 0]);
  put(L, box(4.6 * s, 2.2 * s, 3.6 * s), 0xd8ccb0, T(0, 1.6 * s, 0), [0, ry, 0]);
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) put(L, box(0.12 * s, 2.2 * s, 0.12 * s), WOODD, T(-2.2 * s + i * 1.47 * s, 1.6 * s, e * 1.82 * s), [0, ry, 0]);
  put(G, box(1.2 * s, 0.8 * s, 0.05 * s), 0xffd890, T(0.8 * s, 1.6 * s, 1.84 * s), [0, ry, 0]);
  put(L, roofGeo(3.2 * s, 2.6 * s, 2.4 * s, 0.05), 0x8a7448, T(0, 2.7 * s, 0), [0, ry, 0]);
  put(L, box(0.4 * s, 0.4 * s, 4.6 * s), 0x3a2a1e, T(0, 5.1 * s, 0), [0, ry + PI / 2, 0]);
}
/** Pagoda lima tingkat (goju-no-to). */
function pagoda(L: L, G: L, x: number, y: number, z: number, s: number) {
  put(L, box(5 * s, 1.0 * s, 5 * s), 0x7a766c, [x, y + 0.5 * s, z]);
  let yy = y + 1 * s;
  for (let k = 0; k < 5; k++) {
    const w = (3.4 - k * 0.38) * s;
    put(L, box(w, 1.5 * s, w), VERM, [x, yy + 0.75 * s, z]);
    put(G, box(w * 0.5, 0.5 * s, w + 0.04 * s), 0xffd890, [x, yy + 0.8 * s, z]);
    put(L, roofGeo(w * 0.85, w * 0.85, 0.9 * s, 0.45), TILE, [x, yy + 1.5 * s, z]);
    yy += 2.2 * s;
  }
  put(L, cyl(0.12 * s, 0.12 * s, 4 * s, 6), GOLD, [x, yy + 1.6 * s, z]);
  for (let k = 0; k < 6; k++) put(L, tor(0.32 * s, 0.05 * s, TAU, 10), GOLD, [x, yy + 0.6 * s + k * 0.45 * s, z], [PI / 2, 0, 0]);
}
/** Pulau karang kecil dengan pinus bengkok (ala Matsushima). */
function rockIsle(F: L, x: number, y: number, z: number, s: number, r: () => number) {
  put(F, blob(3 * s, Math.floor(r() * 999), 1), 0x6e6a62, [x, y + 1.2 * s, z], Z, [1, 1.9, 1]);
  put(F, blob(2.2 * s, Math.floor(r() * 999), 1), 0x5e5a54, [x + 1.4 * s, y + 0.5 * s, z + 0.8 * s], Z, [1, 1.3, 1]);
  put(F, cyl(3.6 * s, 3.8 * s, 0.3 * s, 14), 0xeaf4ff, [x, y + 0.1, z]);
  for (let k = 0; k < 2; k++) pine(F, x + (r() - 0.5) * 2 * s, y + 4.6 * s, z + (r() - 0.5) * 2 * s, 0.6 * s, r);
}

// ------------------------------------------------------------------ PERAKITAN ARENA
export interface RegionScene { group: THREE.Group; update: (t: number, dt: number) => void }
type Fire = { x: number; y: number; z: number; s: number; purple: boolean };
type Smoke = { x: number; y: number; z: number; s: number };
type Banner = { x: number; y: number; z: number; ry: number; h: number; tex: THREE.Texture };
/** Arah local +Z menghadap pusat arena dari sudut a. */
const faceC = (a: number) => Math.atan2(-Math.cos(a), -Math.sin(a));
const NORTH = -PI / 2, SOUTH = PI / 2, EAST = 0, WEST = PI;

export function createRegionArena(radius: number, kind: Kind): RegionScene {
  const R = radius, nusa = kind === "temple" || kind === "palace", boss = kind === "palace" || kind === "castle";
  const group = new THREE.Group(); group.name = `region-hd-${kind}`;
  const r = rng(kind === "temple" ? 2101 : kind === "palace" ? 3001 : kind === "coast" ? 3101 : 4001);
  const detail = Math.max(0.45, Math.min(1, sceneDetail()));
  const Ln: L = [], Lf: L = [], F: L = [], G: L = [];
  const fires: Fire[] = [], smokes: Smoke[] = [], banners: Banner[] = [];
  const updaters: ((t: number, dt: number) => void)[] = [];
  const at = (a: number, d: number): [number, number] => [Math.cos(a) * d, Math.sin(a) * d];
  const angDist = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

  // ---------- lantai arena HD + tepi panggung
  const ft = floorTextures(kind);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 1.2, 160), new THREE.MeshPhongMaterial({
    map: ft.map, bumpMap: ft.bump, bumpScale: 2.2, shininess: kind === "castle" ? 30 : 8, specular: new THREE.Color(kind === "castle" ? 0x332a2a : 0x111111),
    emissive: 0xffffff, emissiveMap: ft.glow, emissiveIntensity: kind === "castle" ? 0.9 : kind === "palace" ? 0.9 : 0.5,
  }));
  floor.rotation.x = -PI / 2; floor.position.y = 0.012; floor.receiveShadow = true; group.add(floor);
  const rimTop = 0.25, base = kind === "castle" ? -7 : kind === "coast" ? -1.6 : -1.4;
  const rimCol = kind === "castle" ? 0x3a3638 : kind === "coast" ? 0x8a867c : BRICK;
  put(Lf, new THREE.LatheGeometry([new THREE.Vector2(R + 1.15, 0), new THREE.Vector2(R + 1.2, rimTop), new THREE.Vector2(R + 2.5, rimTop), new THREE.Vector2(R + 2.55, rimTop - 0.25), new THREE.Vector2(R + 2.6, base * 0.5), new THREE.Vector2(R + (kind === "castle" ? 5 : 2.9), base)], 128), rimCol, Z);
  put(Lf, new THREE.LatheGeometry([new THREE.Vector2(R + 2.5, rimTop + 0.01), new THREE.Vector2(R + 2.58, rimTop + 0.01), new THREE.Vector2(R + 2.6, rimTop - 0.2)], 128), kind === "castle" ? GOLD : STONE, Z);
  // tangga di celah
  const gaps = kind === "palace" || kind === "castle" ? [NORTH, SOUTH] : [NORTH, SOUTH, EAST, WEST];
  for (const g of gaps) {
    const steps = kind === "castle" ? 12 : 5, drop = (rimTop - base) / steps;
    for (let s = 0; s < steps; s++) { const [x, z] = at(g, R + 2.2 + s * 0.7); put(Lf, box(6, drop + 0.05, 0.75), kind === "castle" ? 0x2e2c30 : kind === "coast" ? 0x908c82 : STONE, [x, rimTop - (s + 0.5) * drop, z], [0, -g + PI / 2, 0]); }
    for (const e of [-1, 1]) { const [x, z] = at(g, R + 2.2 + steps * 0.35); put(Lf, box(0.6, 0.6, steps * 0.75), kind === "castle" ? 0x2e2c30 : STONE2, [x + Math.cos(g + PI / 2) * e * 3.3, (rimTop + base) / 2 + 0.2, z + Math.sin(g + PI / 2) * e * 3.3], [-((rimTop - base) / (steps * 0.75)) * 0.7, -g + PI / 2, 0]); }
  }

  // ---------- terrain luar (tekstur tileable + warna vertex + bukit)
  const seaX = R + 48;
  const hgt = (x: number, z: number) => {
    const d = Math.hypot(x, z);
    let h = base - 0.05;
    const hill = Math.sin(x * 0.021) * Math.cos(z * 0.017) * 6 + Math.sin(x * 0.052 + z * 0.031) * 2.4 + Math.sin(z * 0.09 - x * 0.04) * 0.8;
    const k = THREE.MathUtils.smoothstep(d, R + 14, R + 90);
    h += hill * k + k * (kind === "castle" ? 2 : 4) + THREE.MathUtils.smoothstep(d, R + 120, 520) * (kind === "castle" ? 30 : 46);
    if (kind === "coast") { const s = THREE.MathUtils.smoothstep(x, R + 34, seaX + 10); h = h * (1 - s) + (base - 4.2) * s; }
    // REVISI: kastil Oda menghadap LAUTAN SENJA di barat — tanah melandai ke pantai
    if (kind === "castle") { const s = THREE.MathUtils.smoothstep(-x, R + 70, R + 112); h = h * (1 - s) + (base - 6.5) * s; }
    if (kind === "palace") { const nz = THREE.MathUtils.smoothstep(-z, R + 4, R + 10) * (1 - THREE.MathUtils.smoothstep(Math.abs(x), 30, 36)) * (1 - THREE.MathUtils.smoothstep(-z, R + 44, R + 50)); h = h * (1 - nz) + 3 * nz; }
    return h;
  };
  {
    const rings = 70, segs = 160, r0 = R + 2.6, r1 = 560;
    const pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [];
    const lowC = new THREE.Color(kind === "castle" ? 0x4a3a38 : kind === "coast" ? 0x9ab07a : 0x7aa858), highC = new THREE.Color(kind === "castle" ? 0x2a2224 : kind === "coast" ? 0x5a7a4a : 0x4a7a38), sandC = new THREE.Color(0xf0dcb0), cc = new THREE.Color();
    for (let i = 0; i <= rings; i++) {
      const u = i / rings, rr = r0 + (r1 - r0) * u * u;
      for (let j = 0; j <= segs; j++) {
        const a = (j / segs) * TAU, x = Math.cos(a) * rr, z = Math.sin(a) * rr, y = hgt(x, z);
        pos.push(x, y, z); uv.push(x / 7, z / 7);
        cc.copy(lowC).lerp(highC, THREE.MathUtils.clamp((y - base) / 14, 0, 1));
        if (kind === "coast") cc.lerp(sandC, THREE.MathUtils.smoothstep(x, R + 30, R + 44));
        const v = 0.9 + hash2(i, j, 5) * 0.18; col.push(cc.r * v, cc.g * v, cc.b * v);
      }
    }
    for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) { const a = i * (segs + 1) + j, b = a + segs + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }   // REVISI: urutan segitiga dibalik — dulu menghadap ke bawah sehingga tanah luar tak terlihat (pohon & candi tampak melayang)
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const gt = groundTexture(kind === "castle" ? "ash" : kind === "coast" ? "jgrass" : "grass");
    const terr = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: gt, vertexColors: true }));
    terr.receiveShadow = true; group.add(terr);
  }
  const gy = (x: number, z: number) => hgt(x, z);
  /** REVISI: tinggi tanah TERENDAH di bawah tapak bangunan (pusat + 8 titik keliling) — bangunan di lereng tidak melayang. */
  const gyMin = (x: number, z: number, rad: number) => { let m = hgt(x, z); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; m = Math.min(m, hgt(x + Math.cos(a) * rad, z + Math.sin(a) * rad)); } return m; };
  /** sebar objek pada cincin, menghindari sudut terlarang */
  const scatter = (n: number, d0: number, d1: number, fn: (x: number, y: number, z: number, a: number) => void, avoid: number[] = [], aw = 0.18, ok?: (x: number, z: number) => boolean) => {
    let made = 0, tries = 0;
    while (made < n && tries < n * 8) {
      tries++;
      const a = r() * TAU, d = d0 + r() * (d1 - d0);
      if (avoid.some((v) => angDist(a, v) < aw)) continue;
      const [x, z] = at(a, d);
      if (ok && !ok(x, z)) continue;
      fn(x, gy(x, z), z, a); made++;
    }
  };

  if (nusa) {
    const pal = kind === "palace";
    // pagar langkan bata
    langkan(Ln, R + 1.85, rimTop, gaps);
    // obor perunggu di sisi tangga + mangkuk api emas
    for (const g of gaps) for (const e of [-1, 1]) { const [x, z] = at(g + e * 0.13, R + 1.85); bowlStand(Ln, x, rimTop, z, 1.2, pal ? GOLD : 0x8a6a3a); fires.push({ x, y: rimTop + 2.0, z, s: 1.1, purple: false }); }
    if (pal) for (let i = 0; i < 4; i++) { const a = PI / 4 + (i / 4) * TAU, [x, z] = at(a, R + 1.85); bowlStand(Ln, x, rimTop, z, 1.6, GOLD); fires.push({ x, y: rimTop + 2.4, z, s: 1.3, purple: false }); }
    // payung emas & merah
    for (let i = 0; i < 8; i++) { const a = PI / 4 + (Math.floor(i / 2) / 4) * TAU + (i % 2 ? 0.2 : -0.2), [x, z] = at(a, R + 3.4); payung(Ln, x, rimTop, z, 3.4, i % 2 ? GOLD : RED); }
    // gentong dupa berasap
    for (let i = 0; i < 4; i++) { const a = PI / 4 + (i / 4) * TAU, [x, z] = at(a, R + 4.8); const y = gy(x, z); put(Ln, sph(0.6, 10, 8), 0x6a4a2e, [x, y + 0.55, z], Z, [1, 0.9, 1]); put(Ln, tor(0.4, 0.07, TAU, 12), GOLD, [x, y + 1.05, z], [PI / 2, 0, 0]); smokes.push({ x, y: y + 1.1, z, s: 0.8 }); }
    // gapura candi bentar di setiap tangga
    for (const g of gaps) {
      const big = pal ? g === SOUTH : g === NORTH, d = R + 2.2 + 5 * 0.7 + 3, [x, z] = at(g, d);
      if (pal && g === NORTH) continue;
      candiBentar(Lf, x, gy(x, z) + 0.2, z, faceC(g), big ? 2.0 : 1.4);
      if (big) for (const e of [-1, 1]) { const ax = x + Math.cos(g + PI / 2) * e * 7.5, az = z + Math.sin(g + PI / 2) * e * 7.5; dwarapala(Lf, ax, gy(ax, az), az, faceC(g) + PI, 1.15); }
    }
    // REVISI HD: pagar bata keliling Majapahit (gaya Trowulan) — tembok MENYAMBUNG dengan pilar berkepala ratna,
    //  alas batu, lis bertingkat & tumbuhan rambat. Dulu: lempeng bata datar acak yang terputus-putus & melayang.
    {
      const N = 44, d = R + 17;
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU, am = (a0 + a1) / 2;
        if (pal && angDist(am, NORTH) < 0.9) continue;
        const gapHere = gaps.some((g) => angDist(am, g) < 0.24);
        const [px, pz] = at(a0, d), py = gyMin(px, pz, 1.2);
        const gapPrev = gaps.some((g) => angDist(a0 - PI / N, g) < 0.24);
        if (!(gapHere && gapPrev)) {
          // pilar: alas, badan, lis bertingkat, ratna
          put(Lf, box(1.5, 0.5, 1.5), STONE, [px, py + 0.25, pz], [0, -a0 + PI / 2, 0]);
          put(Lf, box(1.2, 3.0, 1.2), BRICK, [px, py + 2.0, pz], [0, -a0 + PI / 2, 0]);
          put(Lf, box(1.45, 0.22, 1.45), BRICK2, [px, py + 3.6, pz], [0, -a0 + PI / 2, 0]);
          put(Lf, box(1.1, 0.3, 1.1), BRICK, [px, py + 3.85, pz], [0, -a0 + PI / 2, 0]);
          put(Lf, box(0.8, 0.25, 0.8), BRICK2, [px, py + 4.1, pz], [0, -a0 + PI / 2, 0]);
          put(Lf, cone(0.38, 0.9, 8), BRICK, [px, py + 4.65, pz]);
          put(Lf, sph(0.14, 8, 6), STONE, [px, py + 5.15, pz]);
        }
        if (gapHere) continue;
        const [mx, mz] = at(am, d), my = gyMin(mx, mz, 2.2), w = 2 * d * Math.sin(PI / N) - 1.1, ry = -am + PI / 2;
        put(Lf, box(w, 0.5, 1.3), STONE, [mx, my + 0.25, mz], [0, ry, 0]);
        put(Lf, box(w, 2.3, 0.85), i % 3 ? BRICK : BRICK2, [mx, my + 1.65, mz], [0, ry, 0]);
        put(Lf, box(w, 0.2, 1.05), BRICK2, [mx, my + 2.9, mz], [0, ry, 0]);
        put(Lf, box(w * 0.94, 0.28, 0.75), BRICK, [mx, my + 3.13, mz], [0, ry, 0]);
        // panel relief di tengah dinding
        put(Lf, box(w * 0.5, 1.0, 0.9), BRICK2, [mx, my + 1.6, mz], [0, ry, 0]);
        if (i % 4 === 1) put(F, blob(0.8, i), DGREEN, [mx, my + 3.3, mz], Z, [1.6, 0.6, 0.8]);
        if (i % 5 === 2) put(F, blob(0.6, i + 77), DGREEN, [mx + Math.cos(am) * 0.5, my + 1.2, mz + Math.sin(am) * 0.5], Z, [0.8, 1.6, 0.5]);
      }
    }
    if (pal) {
      // teras istana di utara
      const tz0 = R + 7, tz1 = R + 48, ty = 3;
      put(Lf, box(64, ty + 1.6, tz1 - tz0), BRICK, [0, ty / 2 - 0.8 + base * 0.2, -(tz0 + tz1) / 2]);
      put(Lf, box(65, 0.35, tz1 - tz0 + 1), STONE, [0, ty + 0.05, -(tz0 + tz1) / 2]);
      for (let i = 0; i < 9; i++) put(Lf, box(64, 0.25, 0.9), BRICK2, [0, ty - 0.6 - i * 0.0, -tz0 + 0.1], Z, [1, 1, 0.3]);
      // tangga besar ke teras
      for (let s = 0; s < 10; s++) put(Lf, box(10, 0.5, 0.9), STONE, [0, ty - s * 0.42 - 0.2, -(tz0 - 0.4) + s * 0.75 - 0.5]);
      // karpet merah
      put(Lf, box(4, 0.06, 26), 0x9a1a14, [0, ty + 0.25, -(tz0 + 12)]);
      // pendopo singgasana
      const pz = -(tz0 + 12);
      for (const px of [-5, 5]) for (const pzz of [-4, 4]) { put(Lf, cyl(0.35, 0.4, 5, 10), 0xa02a1a, [px, ty + 2.7, pz + pzz]); put(Lf, box(1, 0.4, 1), GOLD, [px, ty + 5.1, pz + pzz]); }
      put(Lf, box(12, 0.5, 10), 0x5a2a18, [0, ty + 5.4, pz]);
      put(Lf, roofGeo(7.5, 6.5, 3.2, 0.25), 0x3a2e24, [0, ty + 5.6, pz]);
      put(Lf, roofGeo(4, 3.5, 2.2, 0.2), 0x3a2e24, [0, ty + 8.4, pz]);
      put(Lf, box(3.2, 0.8, 2.2), GOLD, [0, ty + 0.6, pz - 1.5]);
      put(Lf, box(3.2, 3.2, 0.5), GOLD, [0, ty + 2.2, pz - 2.6]);
      put(Lf, cyl(1.4, 1.4, 0.4, 16), RED, [0, ty + 3.9, pz - 2.6], [PI / 2, 0, 0]);
      put(G, sph(0.35, 8, 6), 0xff5a3a, [0, ty + 3.9, pz - 2.3]);
      for (const e of [-1, 1]) payung(Lf, e * 3.2, ty + 0.2, pz - 1, 4.4, GOLD);
      // meru-meru
      meru(Lf, 0, ty, -(tz0 + 30), 7, 2.1);
      for (const e of [-1, 1]) { meru(Lf, e * 19, ty, -(tz0 + 26), 5, 1.5); meru(Lf, e * 28, ty, -(tz0 + 12), 3, 1.15); koriAgung(Lf, e * 8.5, ty, -(tz0 + 1.5), 0, 1.2); }
      // Garuda & Naga emas
      { const [x, z] = at(NORTH - 0.55, R + 6); garuda(Lf, x, gy(x, z), z, faceC(NORTH - 0.55), 1.4); }
      { const [x, z] = at(NORTH + 0.55, R + 6); naga(Lf, x, gy(x, z), z, faceC(NORTH + 0.55), 1.4); }
      // REVISI (sesuai gambar referensi): cincin tiang bata berapi mengelilingi arena + sepasang candi menjulang di belakang istana
      for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU + PI / 20; if (gaps.some((g) => angDist(a, g) < 0.3)) continue; if (angDist(a, NORTH) < 0.95) continue; const [x, z] = at(a, R + 5.6), y = gy(x, z); brickPost(Lf, x, y, z, 2.8, 0.8); bowlStand(Lf, x, y + 3.6, z, 0.3, GOLD); fires.push({ x, y: y + 4.6, z, s: 1.2, purple: false }); }
      for (const e of [-1, 1]) candiSpire(Lf, e * 44, gyMin(e * 44, -(tz0 + 34), 9), -(tz0 + 34), 2.2, 0x9a4a30);
      // kolam teratai kiri & kanan
      for (const e of [-1, 1]) { const x = e * (R + 15), z = 2; lotusPool(Lf, G, x, base + 0.3, z, 14, 24, r); }
      // umbul-umbul
      for (let i = 0; i < 10; i++) { const a = NORTH + 0.95 + (i / 9) * (TAU - 1.9); if (gaps.some((g) => angDist(a, g) < 0.25)) continue; const [x, z] = at(a, R + 6.2); banners.push({ x, y: gy(x, z), z, ry: faceC(a), h: 7, tex: bannerTexture(i % 2 ? "#c8201a" : "#e8c040", i % 2 ? "#e8c040" : "#c8201a", "umbul") }); }
    } else {
      // kuil kecil (meru 3) di hutan
      for (const a of [NORTH - 0.7, NORTH + 0.75, SOUTH + 0.6, WEST + 0.5]) { const [x, z] = at(a, R + 26); meru(Lf, x, gyMin(x, z, 3.2), z, 3, 1.1, -a); }
      for (let i = 0; i < 6; i++) { const a = PI / 4 + (i / 6) * TAU, [x, z] = at(a, R + 7); banners.push({ x, y: gy(x, z), z, ry: faceC(a), h: 5.5, tex: bannerTexture(i % 2 ? "#c8201a" : "#f0e8d0", i % 2 ? "#f0e8d0" : "#c8201a", "umbul") }); }
    }
    // ---------- REVISI RAMAI: prajurit Bhayangkara berjaga, penonton warga berbatik, pendopo gamelan
    {
      const batik = [0x6a3a1a, 0x3a2a5a, 0x7a5a1a, 0x2a4a3a, 0x8a2a1a, 0x4a2a1a], tops = [0xc08a5e, 0xe8dcc0, 0x8a2a1a, 0x2a3a6a, 0xc08a5e];
      // barisan prajurit menghadap arena di sela tiang
      const nG = pal ? 28 : 16;
      for (let i = 0; i < nG; i++) { const a = (i / nG) * TAU + PI / nG; if (gaps.some((g) => angDist(a, g) < 0.16)) continue; if (pal && angDist(a, NORTH) < 0.95) continue; const [x, z] = at(a, R + 7.4); bhayangkara(Lf, x, gy(x, z), z, faceC(a), 1.05); }
      // pengawal di kiri-kanan tiap tangga/gapura
      for (const g of gaps) for (const e of [-1, 1]) for (let k = 0; k < 2; k++) { const [x, z] = at(g + e * (0.12 + k * 0.05), R + 3.2 + k * 1.4); bhayangkara(Ln, x, gy(x, z), z, faceC(g), 1.05); }
      // kerumunan penonton warga di tepi (tribun tanah) — tidak di depan tangga
      const nC = Math.round((pal ? 120 : 80) * detail);
      for (let i = 0; i < nC; i++) {
        const a = r() * TAU; if (gaps.some((g) => angDist(a, g) < 0.24)) continue; if (pal && angDist(a, NORTH) < 1.05) continue;
        const d = R + 10 + r() * 7, [x, z] = at(a, d); if (pal && Math.abs(Math.abs(x) - (R + 15)) < 9 && Math.abs(z - 2) < 14) continue;
        person(Lf, x, gy(x, z), z, faceC(a) + (r() - 0.5) * 0.6, 0.92 + r() * 0.18, batik[i % batik.length]!, tops[(i * 7) % tops.length]!, 0xc08a5e, r() < 0.5 ? 0x3a2a1e : 0xe8dcc0);
      }
      // pendopo gamelan (timur) + rombongan penari di depannya
      { const a = pal ? EAST + 0.42 : EAST + 0.5, [x, z] = at(a, R + 15); gamelanPendopo(Lf, x, gy(x, z), z, faceC(a), 1); }
      if (pal) for (const a of [WEST - 0.42, WEST + 0.42]) { const [x, z] = at(a, R + 14); gamelanPendopo(Lf, x, gy(x, z), z, faceC(a), 0.9); }
      // tangga besar istana dijaga 2 baris pengawal
      if (pal) { const tz0 = R + 6; for (let k = 0; k < 6; k++) for (const e of [-1, 1]) bhayangkara(Lf, e * 6.2, gy(e * 6.2, -(tz0 + 1 + k * 1.6)), -(tz0 + 1 + k * 1.6), e > 0 ? -PI / 2 : PI / 2, 1.05); }
    }
    // ---------- REVISI HD: pemandangan luar Nusantara — tanah berbukit yang benar-benar terlihat, hutan rimbun berlapis,
    // sawah bertingkat (subak), candi stupa & candi menjulang yang BERDIRI di bukit (tidak melayang), desa joglo, gunung alami.
    const ok = (x: number, z: number) => !(pal && z < -(R + 4) && Math.abs(x) < 36 && z > -(R + 52)) && !(pal && Math.abs(Math.abs(x) - (R + 15)) < 9 && Math.abs(z - 2) < 14);
    const keep: [number, number, number][] = [];
    const far = (x: number, z: number) => ok(x, z) && !keep.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr);
    // landmark: sawah bertingkat di lereng bukit
    const riceA = pal ? [WEST + 0.45, EAST - 0.45, SOUTH + 0.75, SOUTH - 0.75] : [WEST + 0.4, WEST - 0.55, EAST - 0.5, EAST + 0.6, SOUTH + 0.85];
    for (const a of riceA) { const d = R + 78 + r() * 16, [x, z] = at(a, d); riceHill(F, G, x, gy(x, z) - 1.2, z, 1.05, Math.atan2(-x, -z), r); keep.push([x, z, 20]); }
    // candi stupa besar di bukit utara-timur & trio candi menjulang di barat laut
    { const [x, z] = at(NORTH + (pal ? 0.62 : 0.5), R + 128); stupaTemple(Lf, G, x, gyMin(x, z, 18), z, 1.25); keep.push([x, z, 26]); }
    { const [x, z] = at(NORTH - (pal ? 0.66 : 0.48), R + 104); for (const [ox, oz, ss] of [[0, 0, 1.5], [-12, 6, 1.0], [12, 6, 1.0]] as const) candiSpire(Lf, x + ox, gyMin(x + ox, z + oz, 4.5 * ss), z + oz, ss); keep.push([x, z, 22]); }
    // desa joglo di tepi hutan + jalan setapak
    for (const [a0, d0] of (pal ? [[WEST + 0.05, R + 48], [EAST - 0.05, R + 48]] : [[WEST + 0.95, R + 46], [EAST - 0.95, R + 46], [SOUTH + 0.4, R + 52]]) as [number, number][]) {
      for (let k = 0; k < 6; k++) { const a = a0 + (r() - 0.5) * 0.32, d = d0 + (r() - 0.5) * 14, [x, z] = at(a, d); if (!ok(x, z)) continue; joglo(Lf, x, gy(x, z), z, faceC(a) + (r() - 0.5) * 0.6, 0.9 + r() * 0.3, r); }
      const [cx, cz] = at(a0, d0); keep.push([cx, cz, 14]);
    }
    // hutan tropis dekat (tetap) + semak bunga
    scatter(Math.round(14 * detail), R + 24, R + 70, (x, y, z) => banyan(F, x, y, z, 0.9 + r() * 0.5, r), gaps, 0.15, far);
    scatter(Math.round(56 * detail), R + 9, R + 110, (x, y, z) => coconut(F, x, y, z, 7 + r() * 6, r), gaps, 0.12, far);
    scatter(Math.round(30 * detail), R + 7, R + 44, (x, y, z) => banana(F, x, y, z, 0.9 + r() * 0.4, r), gaps, 0.18, far);
    scatter(Math.round(70 * detail), R + 5, R + 26, (x, y, z) => fern(F, x, y, z, 1 + r(), r), gaps, 0.15, ok);
    scatter(Math.round(90 * detail), R + 6, R + 60, (x, y, z) => { const v = 0.75 + r() * 0.35; put(F, blob(0.7 + r() * 0.9, Math.floor(r() * 999), 0), new THREE.Color(0.2 * v, 0.46 * v, 0.17 * v).getHex(), [x, y + 0.35, z]); if (r() < 0.4) put(G, sph(0.14, 5, 4), r() < 0.5 ? 0xff5a8a : 0xffe060, [x, y + 0.95, z]); }, gaps, 0.12, ok);
    // hutan jauh berlapis — pohon 3 gumpal (rimbun, tidak lagi gumpalan tunggal yang sepi)
    scatter(Math.round(320 * detail), R + 60, 360, (x, y, z) => farTree(F, x, y, z, 1.3 + r() * 0.9, r, r() < 0.5 ? [0.2, 0.42, 0.16] : [0.16, 0.36, 0.14]), [], 0, far);
    scatter(Math.round(40 * detail), R + 90, 300, (x, y, z) => coconut(F, x, y, z, 9 + r() * 6, r), [], 0, far);
    // gunung berapi & pegunungan alami (punggungan + lembah, kaki hijau, puncak batu) — bukan kerucut polos
    const vols: [number, number, number, number, boolean][] = [[-150, -470, 190, 175, true], [170, -430, 150, 135, true], [430, -80, 170, 105, false], [-430, 60, 170, 110, false], [-60, 470, 160, 90, false], [330, 330, 140, 85, false]];
    vols.forEach(([x, z, rad, h, cr], i) => { const y0 = gy(x, z) - 6; mountain(F, x, y0, z, rad, h, i + 1, "trop", cr); if (cr) smokes.push({ x, y: y0 + h * 0.92, z, s: 26 - i * 4 }); });
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.3, [x, z] = at(a, 300 + r() * 40); mountain(F, x, gy(x, z) - 4, z, 70 + r() * 30, 30 + r() * 20, 40 + i, "trop"); }
  } else if (kind === "coast") {
    // lentera batu di tepi + keranjang api
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + PI / 16; const [x, z] = at(a, R + 1.85); toro(Ln, G, x, rimTop, z, 0.75, 0xffd08a); }
    for (let i = 0; i < 4; i++) { const a = PI / 4 + (i / 4) * TAU, [x, z] = at(a, R + 4); fireBasket(Ln, x, gy(x, z), z, 1.5); fires.push({ x, y: gy(x, z) + 2.1, z, s: 1.2, purple: false }); }
    // rak senjata, peti, tong, nobori
    for (let i = 0; i < 4; i++) { const a = PI / 4 + (i / 4) * TAU + 0.28, [x, z] = at(a, R + 6); weaponRack(Ln, x, gy(x, z), z, faceC(a), i % 2 === 0); }
    for (let i = 0; i < 4; i++) { const a = PI / 4 + (i / 4) * TAU - 0.3, [x, z] = at(a, R + 7); crateStack(Lf, x, gy(x, z), z, r); }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.31; if (gaps.some((g) => angDist(a, g) < 0.22)) continue; const [x, z] = at(a, R + 3.6); banners.push({ x, y: gy(x, z), z, ry: faceC(a), h: 5, tex: bannerTexture(i % 3 ? "#f4f0e6" : "#2a2a32", i % 3 ? "#1a1a22" : "#f4f0e6", "mon") }); }
    // pagar bambu (kecuali sisi laut)
    const fn = 40;
    for (let i = 0; i < fn; i++) { const a0 = (i / fn) * TAU, a1 = ((i + 1) / fn) * TAU; if (gaps.some((g) => angDist(a0, g) < 0.12 || angDist(a1, g) < 0.12)) continue; if (angDist(a0, EAST) < 0.75) continue; const [x0, z0] = at(a0, R + 11), [x1, z1] = at(a1, R + 11); bambooFence(Lf, x0, z0, x1, z1, gy(x0, z0), 1.8); }
    for (let i = 0; i < 6; i++) { const a = WEST - 0.9 + (i / 5) * 1.8; if (angDist(a, WEST) < 0.2) continue; const [x, z] = at(a, R + 15); palisade(Lf, x, gy(x, z), z, faceC(a) + PI, 8); }
    // gerbang kastil & menara jaga
    { const z = -(R + 13), y = gy(0, z);
      for (const e of [-1, 1]) { put(Lf, box(7, 3.5, 4), 0x7a766c, [e * 6.5, y + 1.75, z]); put(Lf, box(7.2, 0.4, 4.2), PLASTER, [e * 6.5, y + 3.7, z]); bambooFence(Lf, e * 10, z, e * 26, z - 2, y, 2.2); }
      for (const e of [-1, 1]) put(Lf, box(0.8, 5, 0.8), WOODD, [e * 2.6, y + 2.5, z + 1]);
      put(Lf, box(6.4, 0.8, 1.2), WOODD, [0, y + 5, z + 1]); put(Lf, roofGeo(4.2, 2.2, 1.6, 0.5), TILE, [0, y + 5.4, z + 1]);
      put(Lf, box(2.4, 4.4, 0.25), 0x4a3424, [-1.25, y + 2.2, z - 0.2], [0, 0.7, 0]); put(Lf, box(2.4, 4.4, 0.25), 0x4a3424, [1.25, y + 2.2, z - 0.2], [0, -0.7, 0]);
      for (const e of [-1, 1]) tower(Lf, G, e * 11, y - 1.5, z - 4, 0, 2, 0.9, PLASTER, TILE, 0x2a2a2a, 0xffd890);
      tower(F, G, 30, gy(30, -(R + 110)), -(R + 110), 0.2, 4, 2.4, PLASTER, TILE, 0x2a2a2a, 0xffe0a0);
    }
    // torii di bukit barat + tangga batu
    { const x = -(R + 46), z = 14, y = gy(x, z); torii(Lf, x, y, z, PI / 2, 1.3, VERM); torii(Lf, x - 8, gy(x - 8, z), z, PI / 2, 1.1, VERM); for (let s = 0; s < 8; s++) put(Lf, box(1.2, 0.3, 4), STONE, [x + 6 - s * 1.2, gy(x + 6 - s * 1.2, z) + 0.15, z]); put(Lf, roofGeo(3, 2.4, 1.6, 0.5), 0x5a3a2a, [x - 16, gy(x - 16, z) + 3.4, z]); put(Lf, box(4, 3.4, 3.2), 0xd8c8a8, [x - 16, gy(x - 16, z) + 1.7, z]); }
    // ---------- REVISI HD: pemandangan luar Jepang — pesisir pantai indah: pasir, karang & buih, torii di laut (Itsukushima),
    // desa nelayan, pagoda lima tingkat di bukit, pulau-pulau karang berpinus, Fuji bersalju yang anggun & pegunungan alami.
    const land = (x: number) => x < R + 30;
    const keepJ: [number, number, number][] = [];
    const freeJ = (x: number, z: number) => land(x) && !keepJ.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr);
    // pagoda lima tingkat di bukit utara-barat + kuil kecil
    { const [x, z] = at(NORTH - 0.55, R + 62); pagoda(Lf, G, x, gy(x, z) - 0.5, z, 1.5); keepJ.push([x, z, 10]); for (let s = 0; s < 3; s++) toro(Lf, G, x + 6, gy(x + 6, z + 5 + s * 4), z + 5 + s * 4, 0.9, 0xffd08a); }
    // desa nelayan di tepi pantai selatan-timur
    for (let k = 0; k < 8; k++) { const x = R + 8 + r() * 20, z = 40 + k * 9 + (r() - 0.5) * 4; minka(Lf, G, x, gy(x, z), z, -PI / 2 + (r() - 0.5) * 0.4, 0.85 + r() * 0.25); keepJ.push([x, z, 5]); }
    for (let k = 0; k < 6; k++) { const x = R + 10 + r() * 20, z = 36 + k * 13; put(Lf, box(0.1, 1.6, 4), 0x8a6a44, [x, gy(x, z) + 0.8, z]); put(Lf, box(0.05, 1.2, 3.8), 0x6a6a5a, [x + 0.08, gy(x, z) + 1.0, z]); }  // rak jemur jala
    // sakura & pinus (pinus hitam khas pesisir di dekat pantai)
    scatter(Math.round(34 * detail), R + 12, R + 72, (x, y, z) => sakura(F, x, y, z, 0.9 + r() * 0.5, r), gaps, 0.14, (x, z) => freeJ(x, z));
    scatter(Math.round(40 * detail), R + 18, R + 120, (x, y, z) => pine(F, x, y, z, 1 + r() * 0.6, r), gaps, 0.1, (x, z) => freeJ(x, z));
    for (let k = 0; k < 26; k++) { const z = -120 + k * 9.5 + (r() - 0.5) * 5, x = R + 30 + r() * 8; if (Math.abs(z - 26) < 5) continue; pine(F, x, gy(x, z), z, 0.9 + r() * 0.5, r); }
    // hutan jauh: cemara berlapis 2 tingkat (bukan kerucut tunggal)
    scatter(Math.round(260 * detail), R + 100, 380, (x, y, z) => { const v = 0.7 + r() * 0.4, s = 1 + r() * 0.8, c = new THREE.Color(0.15 * v, 0.3 * v, 0.18 * v).getHex(); put(F, cyl(0.25 * s, 0.35 * s, 3 * s, 5), 0x3a2e24, [x, y + 1.5 * s, z]); put(F, cone(3.2 * s, 6 * s, 7), c, [x, y + 4.5 * s, z]); put(F, cone(2.3 * s, 5 * s, 7), c, [x, y + 7.6 * s, z]); }, [], 0, (x) => x < R + 20);
    // karang & batu pantai di garis pantai + pasir basah
    for (let k = 0; k < 40; k++) { const z = -160 + k * 8 + (r() - 0.5) * 6, x = seaX - 6 + r() * 10; if (Math.abs(z - 26) < 4) continue; const s = 0.6 + r() * 1.6; put(F, blob(s, k + 300, 1), r() < 0.5 ? 0x6e6a62 : 0x5a5650, [x, base - 2.6 + s * 0.4, z], [r(), r() * 3, 0], [1.3, 0.8, 1]); }
    { const wet = new THREE.Mesh(new THREE.PlaneGeometry(10, 420), new THREE.MeshPhongMaterial({ color: 0xb8a882, shininess: 60, specular: new THREE.Color(0x667788), transparent: true, opacity: 0.55, depthWrite: false })); wet.rotation.x = -PI / 2; wet.position.set(seaX - 7, base - 2.35, 40); group.add(wet); }
    // tebing karang di ujung utara pantai
    for (let k = 0; k < 7; k++) { const z = -(R + 60) - k * 12, x = seaX - 10 + k * 3; put(F, blob(6 + r() * 4, k + 400, 1), 0x6a665e, [x, base + 2 + r() * 4, z], [0, r() * 3, 0], [1.2, 1.8, 1]); pine(F, x, base + 10 + r() * 3, z, 0.8, r); }
    // pegunungan alami + FUJI bersalju (profil cekung anggun, kawah datar) — tidak lagi kerucut abu-abu raksasa di dekat arena
    mountain(F, -90, gy(-90, -500) - 8, -500, 210, 215, 7, "snow", true, 1.3);
    const mts: [number, number, number, number][] = [[-420, -240, 150, 95], [150, -470, 150, 100], [-470, 170, 170, 105], [-260, 420, 150, 85], [-330, -420, 120, 80]];
    mts.forEach(([x, z, rad, h], i) => mountain(F, x, gy(x, z) - 6, z, rad, h, 8 + i, "jp"));
    for (let i = 0; i < 8; i++) { const a = PI * 0.6 + (i / 7) * PI * 0.8 + (r() - 0.5) * 0.1, [x, z] = at(a, 290 + r() * 40); mountain(F, x, gy(x, z) - 4, z, 70 + r() * 30, 34 + r() * 22, 30 + i, "jp"); }
    // laut, buih ombak berlapis, dermaga, perahu, pulau-pulau
    const wt = waterTexture("#2a6aa8", "#cfeaff"); wt.repeat.set(60, 60);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 880), new THREE.MeshPhongMaterial({ map: wt, color: 0x9ad0ff, shininess: 90, specular: new THREE.Color(0x88aacc), transparent: true, opacity: 0.94 }));
    sea.rotation.x = -PI / 2; sea.position.set(seaX + 700 - 6, base - 2.4, 270); group.add(sea);
    const shallow = new THREE.Mesh(new THREE.PlaneGeometry(26, 420), new THREE.MeshBasicMaterial({ color: 0x5ad8d0, transparent: true, opacity: 0.32, depthWrite: false }));
    shallow.rotation.x = -PI / 2; shallow.position.set(seaX + 9, base - 2.37, 40); group.add(shallow);
    const foamT = foamTexture();
    const foams = [0, 1, 2].map((k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(420, 5 - k), new THREE.MeshBasicMaterial({ map: foamT, transparent: true, opacity: 0.85, depthWrite: false })); m.rotation.set(-PI / 2, 0, PI / 2); m.position.set(seaX - 4 + k * 7, base - 2.3, 40); group.add(m); return m; });
    updaters.push((t) => { wt.offset.set(t * 0.004, t * 0.002); foamT.offset.x = t * 0.02; foams.forEach((m, k) => { const w = (t * 0.25 + k / 3) % 1; m.position.x = seaX - 4 + k * 7 - w * 6; (m.material as THREE.MeshBasicMaterial).opacity = Math.sin(w * PI) * (0.85 - k * 0.2); }); });
    // TORII DI LAUT (Itsukushima) menghadap arena + lentera apung
    { const tx = seaX + 34, tz = -14; torii(Lf, tx, base - 2.6, tz, faceC(EAST), 2.3, VERM, true); for (const e of [-1, 1]) toro(Lf, G, tx - 8, base - 2.5, tz + e * 7, 0.8, 0xffd08a); }
    for (let i = 0; i < 18; i++) { const x = seaX + 4 + r() * 90, z = (r() - 0.5) * 220; put(F, blob(1 + r() * 3, i + 50), 0x6a6862, [x, base - 2.4, z]); }
    for (let k = 0; k < 14; k++) { const x = seaX - 8 + k * 2.4; for (const e of [-1, 1]) put(F, cyl(0.15, 0.15, 4, 6), WOODD, [x, base - 2.6, 26 + e * 1.2]); put(F, box(2.5, 0.15, 3), 0x8a6a44, [x, base - 0.55, 26]); }
    toro(Lf, G, seaX + 25, base - 0.5, 26, 0.6, 0xffd08a);
    boat(F, seaX + 24, base - 2.3, 31, 0.3, 1); boat(F, seaX + 60, base - 2.3, -40, -0.8, 1.2); boat(F, seaX + 140, base - 2.3, 70, 1.2, 1.6); boat(F, seaX + 95, base - 2.3, 10, 2.2, 1.3); boat(F, seaX + 200, base - 2.3, -90, 0.5, 2);
    for (let i = 0; i < 9; i++) rockIsle(F, seaX + 40 + r() * 140, base - 2.5, (r() - 0.5) * 260, 1 + r() * 1.4, r);
    mountain(F, 380, base - 8, -130, 80, 48, 12, "jp"); mountain(F, 440, base - 8, 170, 95, 58, 13, "jp"); mountain(F, 560, base - 8, 30, 60, 30, 14, "jp");
    // REVISI: tanjung berbukit menutup sisi utara teluk — laut & buih tidak lagi memanjang menembus kaki Fuji
    //  (dulu tampak seperti "gunung terbelah" oleh garis lurus gelap).
    for (let k = 0; k < 6; k++) { const x = seaX - 20 + k * 70, z = -200 - (k % 2) * 30; mountain(F, x, base - 8, z, 60 + (k % 3) * 14, 26 + (k % 3) * 10, 70 + k, "jp"); }
    for (let k = 0; k < 10; k++) { const x = seaX + k * 9 + r() * 4, z = -168 - r() * 10; put(F, blob(3 + r() * 3, k + 900, 1), 0x5e5a52, [x, base - 1.5, z], [0, r() * 3, 0], [1.4, 1.2, 1]); if (k % 2) pine(F, x, base + 2.5, z, 0.9, r); }
  } else {
    // ---------- castle (Oda): pagar hitam berujung emas
    const n = 56;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, a2 = ((i + 1) / n) * TAU; if (gaps.some((g) => angDist(a, g) < 0.14)) continue;
      const [x, z] = at(a, R + 1.85); put(Ln, box(0.22, 1.3, 0.22), 0x1a1618, [x, rimTop + 0.65, z]); put(Ln, sph(0.13, 6, 5), GOLD, [x, rimTop + 1.38, z]);
      if (gaps.some((g) => angDist(a2, g) < 0.14)) continue;
      const am = (a + a2) / 2, [mx, mz] = at(am, R + 1.85), seg = 2 * (R + 1.85) * Math.sin(PI / n);
      for (const h of [0.45, 1.1]) put(Ln, box(seg, 0.09, 0.1), h > 1 ? 0x2a1214 : 0x1a1618, [mx, rimTop + h, mz], [0, -am + PI / 2, 0]);
    }
    // anglo api ungu & lentera ungu
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + PI / 6, [x, z] = at(a, R + 3.6); bowlStand(Ln, x, rimTop, z, 1.6, IRON); fires.push({ x, y: rimTop + 2.9, z, s: 2.4, purple: false }); }   // REVISI: api oranye biasa, kobaran lebih besar
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + PI / 8, [x, z] = at(a, R + 1.85); if (gaps.some((g) => angDist(a, g) < 0.2)) continue; toro(Ln, G, x + Math.cos(a) * 1.2, rimTop, z + Math.sin(a) * 1.2, 0.8, 0xffc070); }
    for (const e of [-1, 1]) { const [x, z] = at(NORTH, R + 6); oni(Lf, x + e * 6.5, rimTop, z, faceC(NORTH), 1.25); }
    for (const a of [EAST, WEST]) { const [x, z] = at(a, R + 7); torii(Lf, x, rimTop, z, faceC(a), 1.5, 0x161416, true); }
    { const [x, z] = at(SOUTH, R + 12); torii(Lf, x, gy(x, z), z, faceC(SOUTH), 1.7, 0x9a1a14, true); }
    for (const e of [-1, 1]) { const [x, z] = at(SOUTH + e * 0.35, R + 5); taiko(Ln, x, rimTop, z, faceC(SOUTH + e * 0.35), 1.1); }
    for (let i = 0; i < 4; i++) { const a = PI / 4 + (i / 4) * TAU, [x, z] = at(a, R + 6); weaponRack(Ln, x, rimTop, z, faceC(a), true); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.26; if (gaps.some((g) => angDist(a, g) < 0.25)) continue; const [x, z] = at(a, R + 4.6); banners.push({ x, y: rimTop, z, ry: faceC(a), h: 5.5, tex: bannerTexture("#8a1414", "#e8c050", "oda") }); }
    // teras atas lebar di luar pagar (lantai benteng)
    put(Lf, new THREE.RingGeometry(R + 2.6, R + 9, 96, 1).rotateX(-PI / 2), 0x2e2a2e, [0, rimTop - 0.01, 0]);
    put(Lf, new THREE.LatheGeometry([new THREE.Vector2(R + 9, rimTop), new THREE.Vector2(R + 9.2, rimTop - 0.4), new THREE.Vector2(R + 12, base)], 96), 0x4a4648, Z);
    // tenshu & menara samping
    const tz = -(R + 42);
    tower(Lf, G, 0, gy(0, tz) + 3, tz, 0, 5, 2.4, 0x1e1c20, 0x24262c, GOLD, 0xff7a3a);
    for (const e of [-1, 1]) { tower(Lf, G, e * 24, gy(e * 24, tz + 10) + 1, tz + 10, 0, 2, 1.4, 0x1e1c20, 0x24262c, GOLD, 0xff6a2a); put(Lf, box(18, 5, 3), 0x7a766c, [e * 12, gy(e * 12, tz + 12) + 2.5, tz + 12]); put(Lf, box(18, 1.5, 3.2), 0x1e1c20, [e * 12, gy(e * 12, tz + 12) + 5.7, tz + 12]); }
    // sakura gelap & gunung terbakar
    scatter(Math.round(22 * detail), R + 14, R + 60, (x, y, z) => sakura(F, x, y, z, 0.9 + r() * 0.4, r), [NORTH], 0.5);
    scatter(Math.round(18 * detail), R + 14, R + 80, (x, y, z) => pine(F, x, y, z, 1.1 + r() * 0.5, r), [NORTH], 0.5);
    // REVISI: gunung berapi utama yang JELAS di utara di belakang tenshu + gunung api di timur (barat kini lautan senja)
    const lava: [number, number, number, number][] = [[-40, -370, 200, 215], [230, -400, 170, 165], [430, 110, 160, 140], [170, 470, 150, 110]];
    // REVISI HD: gunung api alami berpunggungan (bukan kerucut) dengan aliran lava yang mengikuti lereng
    lava.forEach(([x, z, rad, h], i) => {
      const y0 = gy(x, z) - 6;
      const surf = mountain(F, x, y0, z, rad, h, 20 + i, "ash", true);
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + i * 0.7, pts: V3[] = []; for (let s = 0; s <= 14; s++) { const u = 0.1 + (s / 14) * 0.6, p = surf(a + Math.sin(u * 7 + k) * 0.03, u); pts.push([p[0], p[1] + 0.9, p[2]]); } put(G, tubeAlong(pts, 1.5 - k * 0.12, 32, 4), k % 2 ? 0xff5a1a : 0xff8a2a, Z); }
      smokes.push({ x, y: y0 + h * 1.05, z, s: 34 });
      const gl = glowSprite(0xff7a2a, rad * 0.75, 0.6); gl.position.set(x, y0 + h * 0.95, z); group.add(gl);
      // kobaran api letusan besar di kawah (api oranye alami, bukan merah pekat)
      fires.push({ x, y: y0 + h * 0.98, z, s: i === 0 ? 22 : 15, purple: false });
    });
    // REVISI: pegunungan gelap lapis kedua + kota kastil berlampu di bawah benteng
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.4, [x, z] = at(a, 300 + r() * 40); if (x < -150) continue; mountain(F, x, gy(x, z) - 4, z, 80 + r() * 30, 36 + r() * 24, 60 + i, "ash"); }
    for (let i = 0; i < 70; i++) { const a = SOUTH + (r() - 0.5) * 2.6, d = R + 24 + r() * 60, [x, z] = at(a, d), y = gy(x, z); if (angDist(a, SOUTH) < 0.08 && d < R + 40) continue; if (x < -(R + 62)) continue; const w = 2.2 + r() * 2; put(Lf, box(w, 1.6, w * 0.8), 0x2a2224, [x, y + 0.8, z], [0, -a, 0]); put(Lf, roofGeo(w * 0.62, w * 0.5, 0.9, 0.3), 0x1a181c, [x, y + 1.6, z], [0, -a, 0]); if (r() < 0.6) put(G, box(0.5, 0.4, w * 0.82), r() < 0.6 ? 0xffa050 : 0xffd080, [x, y + 0.9, z], [0, -a, 0]); }
    // REVISI (sesuai gambar referensi): balairung singgasana Oda di utara — pilar merah, tirai merah, byobu emas, singgasana & lambang mon
    { const hz = -(R + 22), hy = gy(0, hz) + 0.2;
      put(Lf, box(26, 2.4, 14), 0x5a5658, [0, hy + 1.2, hz]);
      for (let s = 0; s < 5; s++) put(Lf, box(8, 0.48, 0.8), 0x3a3638, [0, hy + 0.24 + s * 0.48, hz + 7.4 - s * 0.0 + (4 - s) * 0.8 - 3.2]);
      put(Lf, box(25, 0.2, 13), 0x2a1a14, [0, hy + 2.5, hz]);
      for (const px of [-11, -6, 6, 11]) for (const pz of [-5.5, 5.5]) { put(Lf, cyl(0.42, 0.48, 7, 10), 0x9a1a14, [px, hy + 6, hz + pz]); put(Lf, box(1.1, 0.5, 1.1), GOLD, [px, hy + 9.4, hz + pz]); }
      put(Lf, box(26, 1, 14), 0x1a1214, [0, hy + 10, hz]); put(Lf, roofGeo(15, 9, 3.6, 0.45), 0x1c1e24, [0, hy + 10.5, hz]); put(Lf, roofGeo(8, 5, 2.6, 0.4), 0x1c1e24, [0, hy + 14, hz]);
      put(Lf, box(15, 0.3, 0.3), GOLD, [0, hy + 10.6, hz + 9]);
      for (const e of [-1, 1]) for (let k = 0; k < 3; k++) put(Lf, box(2.4, 6.6, 0.2), k % 2 ? 0x7a0e0e : 0x9a1414, [e * (8.6 - k * 0.9), hy + 6.2, hz + 5.6 - k * 0.6], [0, e * (0.3 + k * 0.15), 0]);
      for (let k = 0; k < 6; k++) put(G, box(2.2, 4.4, 0.12), k % 2 ? 0xd8a838 : 0xe8bc48, [-5.5 + k * 2.2, hy + 4.9, hz - 5.6], [0, (k % 2 ? 0.25 : -0.25), 0]);
      put(Lf, box(3.4, 1.0, 2.4), 0x1a1214, [0, hy + 3.0, hz - 3.6]); put(Lf, box(3.0, 0.5, 2.0), 0x8a1414, [0, hy + 3.7, hz - 3.6]); put(Lf, box(3.4, 3.2, 0.4), 0x1a1214, [0, hy + 5.2, hz - 4.8]); put(G, sph(0.5, 10, 8), 0xffc040, [0, hy + 6.0, hz - 4.55]);
      for (const e of [-1, 1]) { put(Lf, cyl(0.25, 0.3, 4, 8), 0x2a1a14, [e * 3, hy + 4.5, hz + 4]); put(G, box(0.9, 1.4, 0.9), 0xff8a40, [e * 3, hy + 7.1, hz + 4]); fires.push({ x: e * 3, y: hy + 7.6, z: hz + 4, s: 0.8, purple: false }); }
    }
    // REVISI: LAUTAN SENJA di barat — air jingga-ungu memantulkan matahari terbenam, jalur kilau matahari, perahu & tebing pantai
    { const sx = -(R + 104);
      const wt = waterTexture("#5a3a6a", "#ffc890"); wt.repeat.set(60, 60);
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshPhongMaterial({ map: wt, color: 0xffc8a0, shininess: 100, specular: new THREE.Color(0xffb070), transparent: true, opacity: 0.95 }));
      sea.rotation.x = -PI / 2; sea.position.set(sx - 700 + 8, base - 4.6, 0); group.add(sea);
      const glintMat = new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      const glint = new THREE.Mesh(new THREE.PlaneGeometry(620, 22), glintMat); glint.rotation.x = -PI / 2; glint.position.set(sx - 320, base - 4.5, 0); group.add(glint);
      const glint2 = new THREE.Mesh(new THREE.PlaneGeometry(620, 7), glintMat.clone()); glint2.rotation.x = -PI / 2; glint2.position.set(sx - 320, base - 4.48, 0); (glint2.material as THREE.MeshBasicMaterial).color.set(0xffe0a0); group.add(glint2);
      const foamT = foamTexture(); const foam = new THREE.Mesh(new THREE.PlaneGeometry(900, 4), new THREE.MeshBasicMaterial({ map: foamT, transparent: true, opacity: 0.6, depthWrite: false, color: 0xffe0c8 })); foam.rotation.set(-PI / 2, 0, PI / 2); foam.position.set(sx + 6, base - 4.5, 0); group.add(foam);
      // matahari terbenam di cakrawala laut + bulan pucat SAMAR yang mulai muncul di timur (pertanda malam)
      const sunG = glowSprite(0xff9a4a, 300, 0.85); sunG.position.set(-640, 34, 0); group.add(sunG);
      const sunC = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshBasicMaterial({ color: 0xffd890, fog: false })); sunC.position.set(-660, 30, 0); sunC.lookAt(0, 20, 0); group.add(sunC);
      const moonG = glowSprite(0xfff0e0, 80, 0.16); moonG.position.set(320, 170, -440); group.add(moonG);
      const moonC = new THREE.Mesh(new THREE.CircleGeometry(15, 40), new THREE.MeshBasicMaterial({ color: 0xf6eee4, fog: false, transparent: true, opacity: 0.26, depthWrite: false })); moonC.position.set(322, 170, -442); moonC.lookAt(0, 0, 0); group.add(moonC);
      for (let i = 0; i < 6; i++) boat(F, sx - 30 - r() * 200, base - 4.5, (r() - 0.5) * 300, r() * TAU, 1 + r());
      // ---------- REVISI PERTAHANAN LAUT ODA: tembok laut ishigaki, menara yagura & suar api, meriam/teppo, dermaga,
      //  rantai penghalang pelabuhan, dan ARMADA ATAKEBUNE lapis besi yang berlabuh siaga menghadap laut.
      const wx = sx + 4;
      for (let k = 0; k < 26; k++) {
        const z = -150 + k * 12, top = Math.max(base - 1, gy(wx + 10, z)) + 1.6;
        const h = top - (base - 7);
        put(Lf, box(9, h, 12.4), 0x6e6a62, [wx, base - 7 + h / 2, z], [0, 0, -0.32]);
        put(Lf, box(3, 1.2, 12.4), 0xece6d8, [wx + 2.2, top + 0.4, z]); put(Lf, box(3.3, 0.35, 12.6), 0x24262c, [wx + 2.2, top + 1.1, z]);
        if (k % 2 === 0) { put(Lf, box(1.4, 0.8, 1.6), 0x1a1618, [wx - 0.4, top + 0.3, z]); put(Lf, cyl(0.28, 0.32, 2.4, 8), 0x141414, [wx - 1.6, top + 0.6, z], [0, 0, PI / 2 - 0.08]); }
        if (k % 5 === 2) { tower(Lf, G, wx + 6, top - 1.2, z, -PI / 2, 2, 0.85, 0xece6d8, 0x24262c, 0x1a1a1a, 0xffc070); fires.push({ x: wx + 6, y: top + 14, z, s: 2.2, purple: false }); }
        if (k % 3 === 0) banners.push({ x: wx + 3.6, y: top + 1.2, z: z + 3, ry: PI / 2, h: 5, tex: bannerTexture("#1a1214", "#e8c050", "oda") });
      }
      // dermaga batu + tangga ke air
      for (let k = 0; k < 10; k++) { put(Lf, box(4, 0.6, 3), 0x5e5a52, [wx - 6 - k * 3, base - 4.0, -20]); for (const e of [-1, 1]) put(F, cyl(0.25, 0.25, 4, 6), 0x3a2a1e, [wx - 6 - k * 3, base - 5.5, -20 + e * 1.6]); }
      // rantai penghalang pelabuhan: pelampung kayu bersambung
      for (let k = 0; k < 40; k++) { const z = -80 + k * 4; put(F, cyl(0.35, 0.35, 3.6, 8), 0x3a2a1e, [wx - 70 - Math.sin(k * 0.2) * 6, base - 4.45, z], [PI / 2, 0, 0]); }
      // armada atakebune — tiap kapal mesh sendiri agar bisa terayun ombak
      const fleet: { m: THREE.Mesh; y: number; ph: number; ry: number }[] = [];
      const shipMat = lit0();
      const shipPos: [number, number, number, number][] = [[wx - 40, -60, 1.0, PI / 2 + 0.1], [wx - 46, 10, 1.15, PI / 2], [wx - 40, 78, 1.0, PI / 2 - 0.1], [wx - 110, -120, 0.95, PI / 2 + 0.3], [wx - 120, 40, 1.1, PI / 2 - 0.2], [wx - 190, -30, 1.0, PI / 2], [wx - 210, 120, 0.9, PI / 2 + 0.2]];
      for (const [x, z, s2, ry] of shipPos) {
        const SL: L = [], SG: L = [];
        atakebune(SL, SG, s2);
        const m = new THREE.Mesh(mergeList(SL), shipMat); m.castShadow = true;
        if (SG.length) m.add(new THREE.Mesh(mergeList(SG), mats().glow));
        m.position.set(x, base - 5.2, z); m.rotation.y = ry; group.add(m);
        fleet.push({ m, y: base - 5.2, ph: x * 0.1 + z * 0.07, ry });
      }
      updaters.push((t) => { for (const f2 of fleet) { f2.m.position.y = f2.y + Math.sin(t * 0.8 + f2.ph) * 0.25; f2.m.rotation.z = Math.sin(t * 0.6 + f2.ph) * 0.025; f2.m.rotation.x = Math.sin(t * 0.5 + f2.ph * 2) * 0.015; } });
      for (let i = 0; i < 8; i++) rockIsle(F, sx - 20 - r() * 160, base - 4.7, (r() - 0.5) * 320, 1 + r() * 1.6, r);
      updaters.push((t) => { wt.offset.set(-t * 0.004, t * 0.002); foamT.offset.x = t * 0.02; glintMat.opacity = 0.34 + Math.sin(t * 1.7) * 0.06; (glint2.material as THREE.MeshBasicMaterial).opacity = 0.5 + Math.sin(t * 2.9) * 0.15; moonC.material.opacity = 0.22 + Math.sin(t * 0.3) * 0.05; });
    }
  }

  // ---------- rakit mesh statis
  const lit = mats().lit;
  const near = nearFade(lit.clone(), 10);
  const far = lit;
  const lamb = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  if (Ln.length) { const m = new THREE.Mesh(mergeList(Ln), masonry(near.clone())); m.castShadow = true; m.receiveShadow = true; group.add(m); }
  if (Lf.length) { const m = new THREE.Mesh(mergeList(Lf), masonry(nearFade(far.clone(), 8))); m.castShadow = true; m.receiveShadow = true; group.add(m); }
  if (F.length) { const m = new THREE.Mesh(mergeList(F), lamb); m.receiveShadow = true; group.add(m); }
  if (G.length) group.add(new THREE.Mesh(mergeList(G), mats().glow));

  // ---------- api (sprite berkedip + cahaya)
  const flameO = flameTexture("rgba(255,250,220,1)", "rgba(255,140,40,0.9)"), flameP = flameTexture("rgba(255,230,255,1)", "rgba(170,60,255,0.9)");
  const flames = fires.map((f) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: f.purple ? flameP : flameO, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.position.set(f.x, f.y, f.z); sp.scale.set(0.9 * f.s, 1.6 * f.s, 1); group.add(sp);
    const gl = glowSprite(f.purple ? 0xa050ff : 0xff9a40, 3.6 * f.s, 0.5); gl.position.set(f.x, f.y - 0.2, f.z); group.add(gl);
    return { sp, gl, s: f.s, ph: Math.random() * 10 };
  });
  const lightCol = kind === "castle" ? 0xffa050 : 0xffa050;
  const fl = new THREE.PointLight(lightCol, kind === "castle" ? 2.2 : 1.4, R * 2.2, 1.6); fl.position.set(0, 6, 0); group.add(fl);
  updaters.push((t) => { for (const f of flames) { const k = 1 + Math.sin(t * 13 + f.ph) * 0.08 + Math.sin(t * 7.3 + f.ph * 2) * 0.06; f.sp.scale.set(0.9 * f.s * (2 - k), 1.6 * f.s * k, 1); (f.gl.material as THREE.SpriteMaterial).opacity = 0.42 + (k - 1) * 0.8; } fl.intensity = (kind === "castle" ? 2.2 : 1.4) * (1 + Math.sin(t * 9) * 0.05); });

  // ---------- asap (dupa / kawah)
  if (smokes.length) {
    const pt = puffTexture();
    const puffs: { sp: THREE.Sprite; src: Smoke; ph: number }[] = [];
    for (const s of smokes) for (let k = 0; k < 4; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: pt, color: kind === "castle" ? 0x3a2a2a : 0xd8d0c8, transparent: true, depthWrite: false, opacity: 0.5 })); group.add(sp); puffs.push({ sp, src: s, ph: k / 4 }); }
    updaters.push((t) => { for (const p of puffs) { const u = (t * (p.src.s > 5 ? 0.03 : 0.18) + p.ph) % 1, s = p.src.s; p.sp.position.set(p.src.x + Math.sin(u * 3 + p.ph * 9) * s * 0.3 + u * s * 0.6, p.src.y + u * s * 3, p.src.z); p.sp.scale.setScalar(s * (0.8 + u * 2.4)); (p.sp.material as THREE.SpriteMaterial).opacity = Math.sin(u * PI) * (s > 5 ? 0.55 : 0.4); } });
  }

  // ---------- panji berkibar
  for (const b2 of banners) {
    const T = tf(b2.x, b2.y, b2.z, b2.ry);
    const geo = new THREE.PlaneGeometry(0.95, b2.h * 0.62, 6, 10); geo.translate(0.55, 0, 0);
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: b2.tex, side: THREE.DoubleSide }));
    const p0 = T(0, b2.h * 0.62, 0.08); mesh.position.set(p0[0], p0[1], p0[2]); mesh.rotation.y = b2.ry + PI / 2; group.add(mesh);
    const top = new THREE.Mesh(box(1.1, 0.06, 0.06), new THREE.MeshLambertMaterial({ color: 0x3a2a1a })); const p1 = T(0, b2.h * 0.93, 0.08); top.position.set(p1[0] + 0, p1[1], p1[2]); top.rotation.y = b2.ry + PI / 2; top.position.x += Math.cos(-(b2.ry + PI / 2)) * 0.55; top.position.z += Math.sin(-(b2.ry + PI / 2)) * 0.55; group.add(top);
    const pos = geo.getAttribute("position") as THREE.BufferAttribute, bx = Float32Array.from(pos.array as Float32Array), ph = Math.random() * 6;
    updaters.push((t) => { for (let i = 0; i < pos.count; i++) { const x = bx[i * 3]!, y = bx[i * 3 + 1]!; pos.setZ(i, Math.sin(t * 3.2 + x * 3 + y * 0.6 + ph) * 0.14 * x); } pos.needsUpdate = true; });
  }
  // (tiang panji ditambahkan ke Ln setelah merge — rakit ulang kecil)
  if (banners.length) { const extra: L = []; for (const b2 of banners) put(extra, cyl(0.06, 0.07, b2.h, 6), kind === "castle" ? 0x1a1a1a : 0x5a3a20, [b2.x, b2.y + b2.h / 2, b2.z]); group.add(new THREE.Mesh(mergeList(extra), near)); }

  // ---------- partikel: kunang-kunang / kelopak / bara
  {
    const N = Math.round((kind === "castle" ? 420 : 320) * detail), pos = new Float32Array(N * 3), sp = new Float32Array(N);
    const spread = R + 26;
    for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * spread * 2; pos[i * 3 + 1] = Math.random() * 14; pos[i * 3 + 2] = (Math.random() - 0.5) * spread * 2; sp[i] = 0.5 + Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const petal = kind === "coast" || kind === "castle";
    const pm = new THREE.PointsMaterial({ map: petal && kind === "coast" ? petalTexture() : dotTexture(), size: kind === "coast" ? 0.32 : kind === "castle" ? 0.26 : 0.22, color: kind === "castle" ? 0xff7a30 : kind === "coast" ? 0xffffff : 0xd8ff7a, transparent: true, depthWrite: false, blending: kind === "coast" ? THREE.NormalBlending : THREE.AdditiveBlending });
    const pts = new THREE.Points(g, pm); group.add(pts);
    updaters.push((t, dt) => {
      const a = g.getAttribute("position") as THREE.BufferAttribute, arr = a.array as Float32Array;
      for (let i = 0; i < N; i++) {
        const s = sp[i]!;
        if (kind === "coast") { arr[i * 3] = arr[i * 3]! + (0.9 + Math.sin(t + i) * 0.4) * s * dt; arr[i * 3 + 1] = arr[i * 3 + 1]! - 0.55 * s * dt; arr[i * 3 + 2] = arr[i * 3 + 2]! + Math.sin(t * 1.3 + i) * 0.4 * dt; if (arr[i * 3 + 1]! < 0) { arr[i * 3] = (Math.random() - 0.5) * spread * 2 - 10; arr[i * 3 + 1] = 12 + Math.random() * 4; arr[i * 3 + 2] = (Math.random() - 0.5) * spread * 2; } }
        else if (kind === "castle") { arr[i * 3 + 1] = arr[i * 3 + 1]! + 1.4 * s * dt; arr[i * 3] = arr[i * 3]! + Math.sin(t * 2 + i) * 0.6 * dt; if (arr[i * 3 + 1]! > 16) { arr[i * 3 + 1] = 0; arr[i * 3] = (Math.random() - 0.5) * spread * 2; arr[i * 3 + 2] = (Math.random() - 0.5) * spread * 2; } }
        else { arr[i * 3] = arr[i * 3]! + Math.sin(t * 0.7 * s + i) * 0.5 * dt; arr[i * 3 + 1] = 0.6 + ((i * 0.37) % 1) * 6 + Math.sin(t * 0.9 * s + i * 2) * 0.8; arr[i * 3 + 2] = arr[i * 3 + 2]! + Math.cos(t * 0.6 * s + i) * 0.5 * dt; }
      }
      a.needsUpdate = true;
      if (!petal) pm.opacity = 0.55 + Math.sin(t * 2) * 0.25;
    });
  }

  // ---------- burung beterbangan (walet / camar / gagak)
  {
    const nb = kind === "castle" ? 14 : nusa ? 34 : 18;   // REVISI RAMAI: kawanan burung kuntul/walet lebih banyak di Nusantara
    const wing = new THREE.BufferGeometry();
    wing.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.35, -1.2, 0.35, -0.1, 0, 0, -0.35, 0, 0, 0.35, 1.2, 0.35, -0.1, 0, 0, -0.35], 3)); wing.computeVertexNormals();
    const bm = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ color: kind === "coast" ? 0xf4f4f4 : kind === "castle" ? 0x1a1014 : 0x2a2a2e, side: THREE.DoubleSide }), nb);
    const birds = Array.from({ length: nb }, (_, i) => ({ cx: kind === "coast" ? seaX + 20 + Math.random() * 60 : (Math.random() - 0.5) * 120, cz: (Math.random() - 0.5) * 160 - (kind === "coast" ? 0 : 40), rad: 14 + Math.random() * 30, h: 22 + Math.random() * 26, sp: (0.25 + Math.random() * 0.3) * (i % 2 ? 1 : -1), ph: Math.random() * TAU, s: 0.8 + Math.random() * 0.8 }));
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    group.add(bm);
    updaters.push((t) => {
      birds.forEach((b2, i) => {
        const a = b2.ph + t * b2.sp, x = b2.cx + Math.cos(a) * b2.rad, z = b2.cz + Math.sin(a) * b2.rad, y = b2.h + Math.sin(t * 0.7 + i) * 2;
        const flap = Math.sin(t * 9 + i * 1.7);
        m4.compose(v.set(x, y, z), q.setFromEuler(e.set(0, -a + (b2.sp > 0 ? 0 : PI), 0)), sc.set(b2.s, b2.s * flap, b2.s)); bm.setMatrixAt(i, m4);
      });
      bm.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------- REVISI RAMAI: layang-layang warga melayang di atas desa (Nusantara)
  if (nusa) {
    const kg = new THREE.BufferGeometry();
    kg.setAttribute("position", new THREE.Float32BufferAttribute([0, 1.1, 0, -0.8, 0, 0, 0, -1.3, 0, 0, 1.1, 0, 0, -1.3, 0, 0.8, 0, 0], 3)); kg.computeVertexNormals();
    const nk = 7, km = new THREE.InstancedMesh(kg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: true }), nk);
    const kites = Array.from({ length: nk }, (_, i) => { const a = (i / nk) * TAU + 0.4, d = R + 50 + (i % 3) * 18; return { x: Math.cos(a) * d, z: Math.sin(a) * d, h: 26 + (i % 4) * 6, ph: i * 1.3 }; });
    const kc = new THREE.Color(), cols = [0xd82a1a, 0xf0c040, 0x2a6ad8, 0xffffff, 0x2aa86a];
    kites.forEach((_, i) => km.setColorAt(i, kc.set(cols[i % cols.length]!)));
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(2.2, 2.2, 2.2);
    group.add(km);
    updaters.push((t) => { kites.forEach((k, i) => { m4.compose(v.set(k.x + Math.sin(t * 0.5 + k.ph) * 2, k.h + Math.sin(t * 0.8 + k.ph) * 1.5, k.z), q.setFromEuler(e.set(0, Math.atan2(-k.x, -k.z), Math.sin(t * 1.4 + k.ph) * 0.35)), sc); km.setMatrixAt(i, m4); }); km.instanceMatrix.needsUpdate = true; });
  }

  return { group, update: (t, dt) => { for (const u of updaters) u(t, dt); } };
}

// ------------------------------------------------------------------ TEMA LANGIT & CAHAYA
/** Sore tropis hangat Nusantara (Lantai 21-29). */
export const NUSA_THEME = {
  skyBot: 0xffe0b0, skyMid: 0x9ac8f0, skyTop: 0x3a6ac8, cloud: 0xfff0dc, sun: 0xfff0c8, fog: 0xc8d8c8,
  hemiSky: 0xfff0d8, hemiGnd: 0x5a6a3a, hemiInt: 1.45, dlCol: 0xffe4b8, dlInt: 2.15,
  floor: 0xffffff, stone: 0x6e6a60, ruin: 0x8a8070, rune1: 0xe8c060, rune2: 0xfff0c0, cry: 0xe8c060, cryEm: 0x6a4a10,
  mote1: 0xd8ff7a, mote2: 0xfff0b0, fall: 0, stars: 0, eclipse: 0, voidHole: 0, grass: false,
} as const;
/** Istana Majapahit — sore keemasan megah (Lantai 30). */
export const MAJAPAHIT_THEME = {
  skyBot: 0xffb46a, skyMid: 0xe0785a, skyTop: 0x3a3a7a, cloud: 0xffd0a0, sun: 0xffe0a0, fog: 0xc89070,
  hemiSky: 0xffdcb0, hemiGnd: 0x5a3a2a, hemiInt: 1.4, dlCol: 0xffcc90, dlInt: 2.1,
  floor: 0xffffff, stone: 0x8a3a22, ruin: 0xa04a2c, rune1: 0xe8c060, rune2: 0xfff0c0, cry: 0xe8c060, cryEm: 0x6a4a10,
  mote1: 0xffd890, mote2: 0xfff0b0, fall: 0, stars: 0.1, eclipse: 0, voidHole: 0, grass: false,
} as const;
/** Pagi cerah pesisir sakura dengan Fuji (Lantai 31-39). */
export const SAKURA_THEME = {
  skyBot: 0xfff0ec, skyMid: 0xa8d4f4, skyTop: 0x4a80dc, cloud: 0xffffff, sun: 0xfff6e0, fog: 0xdce6f4,
  hemiSky: 0xf0f6ff, hemiGnd: 0x7a7a5a, hemiInt: 1.55, dlCol: 0xfff4e8, dlInt: 2.25,
  floor: 0xffffff, stone: 0x8a867c, ruin: 0xa8a090, rune1: 0xff8ab0, rune2: 0xffffff, cry: 0xffb8d0, cryEm: 0x7a3a50,
  mote1: 0xffc4d8, mote2: 0xffffff, fall: 0, stars: 0, eclipse: 0, voidHole: 0, grass: false,
} as const;
/** REVISI: Kastil Oda saat SENJA (Lantai 40) — langit jingga-ungu, laut senja, gunung berapi jelas, bulan samar mulai muncul. */
export const BLOODMOON_THEME = {
  skyBot: 0xffa060, skyMid: 0xc8607a, skyTop: 0x3a2e66, cloud: 0xffb890, sun: 0xffb070, fog: 0xb07a78,
  hemiSky: 0xffd8b8, hemiGnd: 0x4a3036, hemiInt: 1.4, dlCol: 0xffc090, dlInt: 2.0,
  floor: 0xffffff, stone: 0x5a5658, ruin: 0x6a6266, rune1: 0xff6a2a, rune2: 0xffd0a0, cry: 0xffa060, cryEm: 0x6a2a0a,
  mote1: 0xff9a40, mote2: 0xffd080, fall: 0, stars: 0.12, eclipse: 0, voidHole: 0, grass: false,
} as const;