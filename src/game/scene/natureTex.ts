// REVISI: tekstur tanah alami (bukan garis/pola radial) untuk arena salju & arena kawah lava.
// Dibuat sekali di kanvas dengan noise berulang mulus (tileable), lalu di-cache.
import * as THREE from "three";

function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/** Value-noise periodik: hasilnya menyambung mulus di tepi tekstur (bisa diulang tanpa sambungan terlihat). */
function makeNoise(seed: number) {
  const N = 256, perm = new Uint8Array(N * 2), r = rng(seed);
  const vals = new Float32Array(N);
  for (let i = 0; i < N; i++) { perm[i] = i; vals[i] = r(); }
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = perm[i]!; perm[i] = perm[j]!; perm[j] = t; }
  for (let i = 0; i < N; i++) perm[i + N] = perm[i]!;
  const h = (x: number, y: number) => vals[perm[(perm[x & 255]! + (y & 255)) & 511]!]!;
  const sm = (t: number) => t * t * (3 - 2 * t);
  /** p = periode lattice (sel per tekstur) */
  const noise = (x: number, y: number, p: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const x0 = ((xi % p) + p) % p, y0 = ((yi % p) + p) % p, x1 = (x0 + 1) % p, y1 = (y0 + 1) % p;
    const u = sm(xf), v = sm(yf);
    const a = h(x0, y0), b = h(x1, y0), c = h(x0, y1), d = h(x1, y1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (u: number, v: number, base: number, oct: number) => {
    let s = 0, amp = 0.5, f = base, n = 0;
    for (let i = 0; i < oct; i++) { s += amp * noise(u * f, v * f, f); n += amp; amp *= 0.5; f *= 2; }
    return s / n;
  };
  return { noise, fbm };
}

/** Worley periodik: jarak ke titik sel terdekat (f1) & kedua (f2) → retakan alami di tepi sel. */
function makeWorley(seed: number, cells: number) {
  const r = rng(seed);
  const pts = new Float32Array(cells * cells * 2);
  for (let i = 0; i < cells * cells; i++) { pts[i * 2] = r(); pts[i * 2 + 1] = r(); }
  return (u: number, v: number) => {
    const x = u * cells, y = v * cells, xi = Math.floor(x), yi = Math.floor(y);
    let f1 = 9, f2 = 9;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const cx = xi + ox, cy = yi + oy;
      const wx = ((cx % cells) + cells) % cells, wy = ((cy % cells) + cells) % cells;
      const k = (wy * cells + wx) * 2;
      const dx = cx + pts[k]! - x, dy = cy + pts[k + 1]! - y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    return { f1, f2 };
  };
}

function canvasTex(cv: HTMLCanvasElement, repeat: number, srgb = true) {
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

let snowCache: HTMLCanvasElement | null = null;
/** Salju alami: gundukan lembut, bayangan biru, riak angin halus, jejak terinjak, kilau kristal kecil. */
function snowCanvas() {
  if (snowCache) return snowCache;
  const S = 1024, cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const ctx = cv.getContext("2d")!;
  const img = ctx.createImageData(S, S), d = img.data;
  const { fbm, noise } = makeNoise(7711);
  const r = rng(99);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S;
    const big = fbm(u, v, 3, 4);                  // gundukan salju besar
    const mid = fbm(u + 0.31, v + 0.17, 12, 3);   // tekstur permukaan
    const ripple = noise(u * 40 + mid * 6, v * 8 + big * 3, 40); // riak angin (sastrugi) yang tidak lurus
    let l = 0.86 + (big - 0.5) * 0.22 + (mid - 0.5) * 0.1 + (ripple - 0.5) * 0.035;
    // bayangan kebiruan di cekungan, putih hangat di puncak gundukan
    const shade = Math.max(0, 0.5 - big) * 0.5;
    let R = l * (232 - shade * 70), G = l * (240 - shade * 40), B = l * (250 + shade * 10);
    // bercak salju tipis yang memperlihatkan tanah/es gelap di beberapa tempat
    const patch = fbm(u + 0.7, v + 0.4, 6, 4);
    if (patch > 0.68) { const k = Math.min(1, (patch - 0.68) * 9) * 0.55; R = R * (1 - k) + 96 * k; G = G * (1 - k) + 108 * k; B = B * (1 - k) + 124 * k; }
    const ice = fbm(u + 0.2, v + 0.9, 4, 3);
    if (ice > 0.66) { const k = Math.min(1, (ice - 0.66) * 7) * 0.45; R = R * (1 - k) + 150 * k; G = G * (1 - k) + 205 * k; B = B * (1 - k) + 235 * k; }
    const i = (y * S + x) * 4;
    d[i] = Math.min(255, R); d[i + 1] = Math.min(255, G); d[i + 2] = Math.min(255, B); d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // jejak kaki & cekungan terinjak (oval lembut berbayang)
  for (let i = 0; i < 70; i++) {
    const x = r() * S, y = r() * S, a = r() * Math.PI;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 9);
    g.addColorStop(0, "rgba(120,140,175,0.28)"); g.addColorStop(1, "rgba(120,140,175,0)");
    ctx.fillStyle = g; ctx.scale(1, 1.8); ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // kilau kristal es kecil
  for (let i = 0; i < 2600; i++) { ctx.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.6})`; ctx.fillRect(r() * S, r() * S, 1 + r() * 1.5, 1 + r() * 1.5); }
  snowCache = cv;
  return cv;
}
export function snowGroundTexture(repeat = 3) { return canvasTex(snowCanvas(), repeat); }

let lavaCache: { col: HTMLCanvasElement; glow: HTMLCanvasElement } | null = null;
/** Basalt hangus retak-retak: kerak batu gelap per lempeng, celah lava menyala di tepi lempeng, kolam lava kecil, abu. */
function lavaCanvas() {
  if (lavaCache) return lavaCache;
  const S = 1024;
  const col = document.createElement("canvas"), glow = document.createElement("canvas");
  col.width = col.height = glow.width = glow.height = S;
  const c1 = col.getContext("2d")!, c2 = glow.getContext("2d")!;
  const a = c1.createImageData(S, S), b = c2.createImageData(S, S);
  const { fbm } = makeNoise(4242);
  const wor = makeWorley(31, 11), wor2 = makeWorley(77, 26);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S;
    const warpU = u + (fbm(u, v, 5, 3) - 0.5) * 0.04, warpV = v + (fbm(u + 0.5, v + 0.5, 5, 3) - 0.5) * 0.04;
    const w = wor(((warpU % 1) + 1) % 1, ((warpV % 1) + 1) % 1), w2 = wor2(u, v);
    const edge = w.f2 - w.f1, edge2 = w2.f2 - w2.f1;
    const n = fbm(u, v, 8, 4), heat = fbm(u + 0.3, v + 0.8, 3, 3);
    // batu: tengah lempeng sedikit lebih terang, menggelap ke tepi
    let l = 0.17 + n * 0.16 + Math.min(edge, 0.5) * 0.18;
    let R = l * 255 * 1.05, G = l * 255 * 0.88, B = l * 255 * 0.82;
    // abu kelabu di beberapa lempeng
    const ash = fbm(u + 0.9, v + 0.2, 4, 3);
    if (ash > 0.6) { const k = Math.min(1, (ash - 0.6) * 5) * 0.5; R = R * (1 - k) + 105 * k; G = G * (1 - k) + 98 * k; B = B * (1 - k) + 94 * k; }
    // celah lava: lebar celah berubah-ubah mengikuti "panas" bawah tanah
    const width = 0.035 + heat * 0.06;
    let gl = 0;
    if (edge < width) gl = Math.pow(1 - edge / width, 1.6);
    if (edge2 < 0.04 && heat > 0.5) gl = Math.max(gl, (1 - edge2 / 0.04) * (heat - 0.5) * 1.4);  // retak rambut kecil
    // kerak memerah di sekitar celah
    const rim = edge < width * 2.6 ? (1 - edge / (width * 2.6)) * 0.55 : 0;
    R += rim * 90; G += rim * 22;
    // kolam lava kecil di titik paling panas
    if (heat > 0.72) gl = Math.max(gl, Math.min(1, (heat - 0.72) * 7));
    const gR = 255, gG = 70 + gl * 150, gB = 10 + gl * gl * 60;
    R = R * (1 - gl) + gR * gl; G = G * (1 - gl) + gG * gl; B = B * (1 - gl) + gB * gl;
    const i = (y * S + x) * 4;
    a.data[i] = Math.min(255, R); a.data[i + 1] = Math.min(255, G); a.data[i + 2] = Math.min(255, B); a.data[i + 3] = 255;
    const e = gl * (0.75 + heat * 0.5);
    b.data[i] = Math.min(255, 255 * e); b.data[i + 1] = Math.min(255, (60 + gl * 140) * e); b.data[i + 2] = Math.min(255, 12 * e); b.data[i + 3] = 255;
  }
  c1.putImageData(a, 0, 0); c2.putImageData(b, 0, 0);
  lavaCache = { col, glow };
  return lavaCache;
}
export function lavaGroundTextures(repeat = 3) {
  const { col, glow } = lavaCanvas();
  return { map: canvasTex(col, repeat), glow: canvasTex(glow, repeat) };
}