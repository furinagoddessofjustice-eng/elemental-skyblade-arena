// Source path: src/game/scene/urukTextures.ts

// REVISI URUK HD v3 — tekstur prosedural (kanvas) untuk kota Uruk, dibuat sekali & dipakai ulang:
//  - batu bulat jalan kota (cobblestone) tak beraturan dengan nat gelap
//  - lempeng batu kapur pelataran istana (paving) bersambungan rapi
//  - pasir bergelombang tertiup angin + normal map-nya (padang di luar tembok)
//  - lantai MOZAIK marmer aula singgasana bermotif geometris emas & roset lazuardi
//  - pita RELIEF dinding aula: singa melangkah & jin bersayap emas di atas glasir lazuardi
//  - PERMADANI SUTRA merah tua bersulam emas
// Semua tekstur berulang (RepeatWrapping), bermipmap & anisotropi tinggi agar tetap tajam dari kejauhan.
import * as THREE from "three";
import { sceneDetail } from "../settings";

type Ctx = CanvasRenderingContext2D;
const cache = new Map<string, THREE.Texture>();

function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  return g ? [c, g] : null;
}
function finish(c: HTMLCanvasElement, srgb = true, rep = true) {
  const t = new THREE.CanvasTexture(c);
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
function memo(key: string, make: () => THREE.Texture | null) {
  const hit = cache.get(key);
  if (hit) return hit;
  const t = make();
  if (t) cache.set(key, t);
  return t;
}
/** derau nilai halus berulang (periode p) */
function vnoise(x: number, y: number, p: number) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    xf = x - xi,
    yf = y - yi;
  const h = (a: number, b: number) => hash((((a % p) + p) % p) * 57 + (((b % p) + p) % p) * 131);
  const u = xf * xf * (3 - 2 * xf),
    v = yf * yf * (3 - 2 * yf);
  return (
    (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) +
    (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v
  );
}

/** BATU BULAT jalan kota: sel Voronoi berulang → batu cembung tak beraturan, nat gelap di antaranya (≈ 4 m / ulang)
 *  REVISI v31 (URUK HD): resolusi 1024 di grafis Tinggi (pencarian Voronoi GRID 3×3 → 9× lebih cepat dari dulu),
 *  tiap batu diberi cahaya kubah terarah (kiri-atas) + bayang, 3 jenis batu (kapur krem, batu pasir, basal kelabu),
 *  NAT TERISI PASIR hangat dengan kerikil kecil, retak rambut, aus di tengah jalur & noda gelap — tidak lagi datar. */
export function cobbleTexture() {
  const hi = typeof document !== "undefined" && sceneDetail() >= 1;
  return memo(hi ? "cobble-hd" : "cobble", () => {
    const S = hi ? 1024 : 512,
      cv = canvas(S, S);
    if (!cv) return null;
    const [c, g] = cv;
    const NC = 9;
    const P = new Float32Array(NC * NC * 3);
    for (let i = 0; i < NC; i++)
      for (let j = 0; j < NC; j++) {
        const k = (i * NC + j) * 3;
        P[k] = (i + 0.18 + hash(i * 31 + j) * 0.64) / NC;
        P[k + 1] = (j + 0.18 + hash(i * 17 + j * 7 + 3) * 0.64) / NC;
        P[k + 2] = hash(i * 7 + j * 13);
      }
    // warna dasar 3 jenis batu (linier 0..1)
    const KIND = [
      [1.02, 0.94, 0.8], // kapur krem
      [0.98, 0.83, 0.62], // batu pasir
      [0.78, 0.76, 0.72], // basal kelabu (jarang)
    ];
    const img = g.createImageData(S, S),
      d = img.data;
    for (let y = 0; y < S; y++) {
      const v = y / S,
        cj = Math.floor(v * NC);
      for (let x = 0; x < S; x++) {
        const u = x / S,
          ci = Math.floor(u * NC);
        let d1 = 9,
          d2 = 9,
          id = 0,
          ox = 0,
          oy = 0;
        for (let a = -1; a <= 1; a++)
          for (let b = -1; b <= 1; b++) {
            const ii = (ci + a + NC) % NC,
              jj = (cj + b + NC) % NC,
              k = (ii * NC + jj) * 3;
            let dx = u - P[k]!,
              dy = v - P[k + 1]!;
            dx -= Math.round(dx);
            dy -= Math.round(dy);
            const dd = dx * dx + dy * dy;
            if (dd < d1) {
              d2 = d1;
              d1 = dd;
              id = k;
              ox = dx;
              oy = dy;
            } else if (dd < d2) d2 = dd;
          }
        const edge = Math.sqrt(d2) - Math.sqrt(d1);
        const t = P[id + 2]!;
        const grain = vnoise(u * 96, v * 96, 96) * 0.12 + vnoise(u * 24, v * 24, 24) * 0.12;
        const stain = vnoise(u * 5, v * 5, 5);
        const o = (y * S + x) * 4;
        let r: number, gg: number, bb: number;
        if (edge < 0.014) {
          // nat berisi pasir halus + kerikil kecil
          const peb = vnoise(u * 180, v * 180, 180);
          const sandL = 0.62 + grain * 0.6 + (peb > 0.72 ? 0.16 : 0) - (edge < 0.006 ? 0.12 : 0);
          r = sandL * 0.86;
          gg = sandL * 0.72;
          bb = sandL * 0.52;
        } else {
          const kind = t < 0.55 ? 0 : t < 0.88 ? 1 : 2;
          const K = KIND[kind]!;
          // kubah: tepi melengkung turun, cahaya dari kiri-atas, bayang di kanan-bawah
          const dome = Math.min(1, edge * 26);
          const len = Math.sqrt(d1) + 1e-5;
          const lit = (-ox * 0.7 - oy * 0.7) / len;
          const shade = 0.8 + dome * 0.2 + lit * (1 - dome) * 0.16;
          const vary = 0.88 + hash(id * 3.1) * 0.2;
          // retak rambut pada sebagian batu
          const crack = t > 0.3 && t < 0.42 && Math.abs(Math.sin((ox * 3 + oy * 7) * 90 + t * 40)) < 0.05 ? 0.78 : 1;
          // aus: batu di jalur tengah sedikit lebih halus & terang, noda gelap acak
          const L = (vary + grain - 0.12) * shade * crack * (0.9 + (stain - 0.5) * 0.22);
          r = K[0]! * L;
          gg = K[1]! * L;
          bb = K[2]! * L;
        }
        d[o] = Math.min(255, r * 255);
        d[o + 1] = Math.min(255, gg * 255);
        d[o + 2] = Math.min(255, bb * 255);
        d[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return finish(c);
  });
}

/** LEMPENG BATU KAPUR pelataran: 4×4 lempeng per ulang dengan variasi warna, retak halus & nat */
export function slabTexture() {
  return memo("slab", () => {
    const S = 512,
      cv = canvas(S, S);
    if (!cv) return null;
    const [c, g] = cv;
    const img = g.createImageData(S, S),
      d = img.data;
    const N = 4,
      cs = S / N;
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const row = Math.floor(y / cs),
          off = row % 2 ? cs / 2 : 0,
          xx = (x + off) % S,
          col = Math.floor(xx / cs);
        const lx = xx % cs,
          ly = y % cs,
          t = hash(row * 11 + col * 5);
        const grain = vnoise(x / 6, y / 6, S / 6) * 0.1 + vnoise(x / 40, y / 40, S / 40) * 0.08;
        let L = 0.9 + t * 0.12 + grain - 0.09;
        const e = Math.min(lx, ly, cs - lx, cs - ly);
        if (e < 2.2) L = 0.58;
        else if (e < 5) L *= 0.93;
        const o = (y * S + x) * 4;
        d[o] = Math.min(255, L * 250);
        d[o + 1] = Math.min(255, L * 236);
        d[o + 2] = Math.min(255, L * 208);
        d[o + 3] = 255;
      }
    g.putImageData(img, 0, 0);
    return finish(c);
  });
}

/** PASIR BERGELOMBANG: guratan angin + butiran; dikalikan warna-titik tanah (rata-rata ≈ 1) */
export function sandTexture() {
  return memo("sand", () => {
    const S = 512,
      cv = canvas(S, S);
    if (!cv) return null;
    const [c, g] = cv;
    const img = g.createImageData(S, S),
      d = img.data;
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const u = x / S,
          v = y / S;
        const h = sandH(u, v);
        const grain = hash(x * 3.1 + y * 7.7) * 0.08;
        const L = 0.9 + h * 0.14 + grain;
        const o = (y * S + x) * 4;
        d[o] = Math.min(255, L * 246);
        d[o + 1] = Math.min(255, L * 236);
        d[o + 2] = Math.min(255, L * 220);
        d[o + 3] = 255;
      }
    g.putImageData(img, 0, 0);
    return finish(c);
  });
}
function sandH(u: number, v: number) {
  const w = vnoise(u * 6, v * 6, 6) * 1.6;
  return Math.sin((v * 22 + w) * Math.PI * 2) * 0.5 + 0.5 * vnoise(u * 24, v * 24, 24) - 0.25;
}
/** normal map dari tinggi pasir bergelombang */
export function sandNormal() {
  return memo("sandN", () => {
    const S = 256,
      cv = canvas(S, S);
    if (!cv) return null;
    const [c, g] = cv;
    const img = g.createImageData(S, S),
      d = img.data,
      e = 1 / S;
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const u = x / S,
          v = y / S;
        const dx = (sandH(u + e, v) - sandH(u - e, v)) * 2.2,
          dy = (sandH(u, v + e) - sandH(u, v - e)) * 2.2;
        const l = Math.hypot(dx, dy, 1);
        const o = (y * S + x) * 4;
        d[o] = (-dx / l) * 127 + 128;
        d[o + 1] = (-dy / l) * 127 + 128;
        d[o + 2] = (1 / l) * 127 + 128;
        d[o + 3] = 255;
      }
    g.putImageData(img, 0, 0);
    return finish(c, false);
  });
}

// ---------------------------------------------------------------- AULA SINGGASANA
function rosette(g: Ctx, x: number, y: number, r: number, petal: string, core: string) {
  g.fillStyle = petal;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    g.beginPath();
    g.ellipse(
      x + Math.cos(a) * r * 0.55,
      y + Math.sin(a) * r * 0.55,
      r * 0.42,
      r * 0.2,
      a,
      0,
      Math.PI * 2,
    );
    g.fill();
  }
  g.fillStyle = core;
  g.beginPath();
  g.arc(x, y, r * 0.28, 0, Math.PI * 2);
  g.fill();
}
/** LANTAI MOZAIK MARMER: ubin marmer krem berurat, jalur prosesi tengah, bintang segi delapan emas & roset lazuardi */
export function mosaicTexture() {
  return memo("mosaic", () => {
    const S = 2048,
      cv = canvas(S, S);
    if (!cv) return null;
    const [c, g] = cv;
    g.fillStyle = "#efe6d2";
    g.fillRect(0, 0, S, S);
    const N = 12,
      cs = S / N;
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const x = i * cs,
          y = j * cs,
          t = hash(i * 13 + j * 7);
        g.fillStyle =
          (i + j) % 2
            ? `rgb(${236 + t * 10},${226 + t * 10},${206 + t * 8})`
            : `rgb(${222 + t * 10},${210 + t * 10},${188 + t * 8})`;
        g.fillRect(x, y, cs, cs);
        // urat marmer
        g.strokeStyle = "rgba(150,130,110,0.18)";
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(x, y + cs * hash(i + j * 3));
        for (let k = 1; k <= 6; k++)
          g.lineTo(x + (cs * k) / 6, y + cs * (0.2 + 0.6 * hash(i * 5 + j + k)));
        g.stroke();
        g.strokeStyle = "rgba(120,90,40,0.55)";
        g.lineWidth = 2;
        g.strokeRect(x + 1, y + 1, cs - 2, cs - 2);
        const cx = x + cs / 2,
          cy = y + cs / 2;
        if ((i + j) % 2 === 0) {
          // bintang segi delapan emas
          g.fillStyle = "#d9a83a";
          for (const rot of [0, Math.PI / 4]) {
            g.save();
            g.translate(cx, cy);
            g.rotate(rot);
            g.fillRect(-cs * 0.26, -cs * 0.26, cs * 0.52, cs * 0.52);
            g.restore();
          }
          g.fillStyle = "#1f4aa0";
          g.beginPath();
          g.arc(cx, cy, cs * 0.17, 0, Math.PI * 2);
          g.fill();
          rosette(g, cx, cy, cs * 0.15, "#f4e2a8", "#d9a83a");
        } else {
          rosette(g, cx, cy, cs * 0.3, "#2456b8", "#e8bc58");
          g.strokeStyle = "#d9a83a";
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(cx, y + 6);
          g.lineTo(x + cs - 6, cy);
          g.lineTo(cx, y + cs - 6);
          g.lineTo(x + 6, cy);
          g.closePath();
          g.stroke();
        }
      }
    // bingkai emas-lazuardi bertingkat di tepi
    for (const [w, col] of [
      [34, "#1f4aa0"],
      [22, "#d9a83a"],
      [8, "#7a1a1a"],
    ] as const) {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.strokeRect(w / 2 + 6, w / 2 + 6, S - w - 12, S - w - 12);
    }
    return finish(c, true, false);
  });
}
function lion(g: Ctx, x: number, y: number, s: number) {
  g.beginPath();
  g.ellipse(x, y, s * 0.9, s * 0.32, 0, 0, Math.PI * 2); // badan
  g.fill();
  g.beginPath();
  g.arc(x + s * 0.85, y - s * 0.22, s * 0.36, 0, Math.PI * 2); // surai
  g.fill();
  g.beginPath();
  g.ellipse(x + s * 1.18, y - s * 0.16, s * 0.2, s * 0.15, 0, 0, Math.PI * 2); // moncong
  g.fill();
  for (const [lx, ph] of [
    [-0.6, 0.15],
    [-0.3, -0.12],
    [0.45, -0.12],
    [0.7, 0.15],
  ] as const) {
    g.save();
    g.translate(x + lx * s, y + s * 0.2);
    g.rotate(ph);
    g.fillRect(-s * 0.08, 0, s * 0.16, s * 0.62);
    g.restore();
  }
  g.lineWidth = s * 0.08;
  g.beginPath();
  g.moveTo(x - s * 0.85, y - s * 0.05);
  g.quadraticCurveTo(x - s * 1.4, y - s * 0.7, x - s * 1.15, y - s * 0.75);
  g.stroke();
}
function genie(g: Ctx, x: number, y: number, s: number) {
  // jin bersayap (apkallu): tubuh berjubah, sayap terbentang berlapis bulu
  g.beginPath();
  g.moveTo(x - s * 0.22, y + s);
  g.lineTo(x + s * 0.22, y + s);
  g.lineTo(x + s * 0.14, y - s * 0.3);
  g.lineTo(x - s * 0.14, y - s * 0.3);
  g.closePath();
  g.fill();
  g.beginPath();
  g.arc(x, y - s * 0.48, s * 0.17, 0, Math.PI * 2);
  g.fill();
  g.fillRect(x - s * 0.12, y - s * 0.78, s * 0.24, s * 0.16); // mahkota bertanduk
  for (const sd of [-1, 1])
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      g.moveTo(x + sd * s * 0.1, y - s * 0.25 + k * s * 0.12);
      g.lineTo(x + sd * s * (0.95 - k * 0.12), y - s * (0.75 - k * 0.12));
      g.lineTo(x + sd * s * (0.85 - k * 0.12), y - s * (0.52 - k * 0.12));
      g.closePath();
      g.fill();
    }
}
/** PITA RELIEF dinding aula: glasir lazuardi bermotif bata, singa melangkah & jin bersayap emas, deret roset atas-bawah */
export function reliefTexture() {
  return memo("relief", () => {
    const W = 2048,
      H = 512,
      cv = canvas(W, H);
    if (!cv) return null;
    const [c, g] = cv;
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, "#1d3f8e");
    grd.addColorStop(0.5, "#2456b8");
    grd.addColorStop(1, "#1a3a84");
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(10,20,50,0.35)";
    g.lineWidth = 2;
    for (let y = 0; y < H; y += 32) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
      for (let x = (y / 32) % 2 ? 0 : 32; x < W; x += 64) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + 32);
        g.stroke();
      }
    }
    for (const yy of [40, H - 40]) {
      g.fillStyle = "#e8bc58";
      g.fillRect(0, yy - 26, W, 4);
      g.fillRect(0, yy + 22, W, 4);
      for (let x = 32; x < W; x += 64) rosette(g, x, yy, 20, "#f4ecd8", "#e8bc58");
    }
    // relief timbul: bayangan gelap dulu lalu emas (kesan pahatan menonjol)
    for (const [dx, dy, col] of [
      [6, 6, "rgba(8,14,40,0.6)"],
      [0, 0, "#e0b04a"],
    ] as const) {
      g.fillStyle = col;
      g.strokeStyle = col;
      for (let k = 0; k < 4; k++) {
        const x0 = k * 512;
        lion(g, x0 + 150 + dx, 300 + dy, 70);
        genie(g, x0 + 400 + dx, 230 + dy, 120);
      }
    }
    g.fillStyle = "rgba(255,240,200,0.25)";
    for (let k = 0; k < 4; k++) lion(g, k * 512 + 146, 296, 66);
    return finish(c);
  });
}
/** PERMADANI SUTRA merah tua: tepi emas berlapis, belah ketupat & cakram matahari emas di tengah, rumbai bawah */
export function tapestryTexture() {
  return memo("tapestry", () => {
    const W = 512,
      H = 1024,
      cv = canvas(W, H);
    if (!cv) return null;
    const [c, g] = cv;
    const grd = g.createLinearGradient(0, 0, W, 0);
    grd.addColorStop(0, "#5a0c12");
    grd.addColorStop(0.5, "#8e1620");
    grd.addColorStop(1, "#5a0c12");
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);
    // tenunan halus
    g.fillStyle = "rgba(255,255,255,0.035)";
    for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
    g.strokeStyle = "#e0b04a";
    for (const [i, w] of [
      [18, 10],
      [40, 4],
      [56, 2],
    ] as const) {
      g.lineWidth = w;
      g.strokeRect(i, i, W - i * 2, H - i * 2 - 60);
    }
    g.fillStyle = "#d9a83a";
    for (let y = 120; y < H - 160; y += 110)
      for (let x = 110; x < W - 80; x += 145) {
        g.beginPath();
        g.moveTo(x, y - 34);
        g.lineTo(x + 26, y);
        g.lineTo(x, y + 34);
        g.lineTo(x - 26, y);
        g.closePath();
        g.fill();
      }
    // cakram matahari Shamash
    g.save();
    g.translate(W / 2, H * 0.42);
    g.fillStyle = "#f0c860";
    for (let k = 0; k < 16; k++) {
      g.rotate(Math.PI / 8);
      g.beginPath();
      g.moveTo(0, -150);
      g.lineTo(18, -70);
      g.lineTo(-18, -70);
      g.closePath();
      g.fill();
    }
    g.beginPath();
    g.arc(0, 0, 78, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#8e1620";
    g.beginPath();
    g.arc(0, 0, 52, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#f0c860";
    g.beginPath();
    g.arc(0, 0, 30, 0, Math.PI * 2);
    g.fill();
    g.restore();
    // rumbai emas
    g.fillStyle = "#e0b04a";
    for (let x = 8; x < W; x += 14) g.fillRect(x, H - 60, 6, 52 + (x % 28 ? 0 : 6));
    return finish(c, true, false);
  });
}
/** tekstur lembut asap / pantulan obor (radial) */
export function softTexture() {
  return memo("soft", () => {
    const S = 128,
      cv = canvas(S, S);
    if (!cv) return null;
    const [c, g] = cv;
    const grd = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.45, "rgba(255,255,255,0.45)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, S, S);
    return finish(c, true, false);
  });
}
/** REVISI v22: DETAIL BATA LUMPUR (abu-abu, rata-rata ≈ 0.82) — dikalikan ke warna dinding kota/rumah/lapak lewat
 *  proyeksi triplanar (lihat urukCity.ts brickDetail). 1 ulangan = 8 lapis bata × 4 bata, nat tipis & retak halus. */
export function brickDetailTexture() {
  return memo("brickDetail", () => {
    const S = 512,
      cv = canvas(S, S);
    if (!cv) return null;
    const [c, g] = cv;
    const img = g.createImageData(S, S),
      d = img.data;
    const RW = S / 8,
      BW = S / 4;
    for (let y = 0; y < S; y++) {
      const row = Math.floor(y / RW),
        yy = y - row * RW;
      for (let x = 0; x < S; x++) {
        const xs = (x + (row % 2 ? BW / 2 : 0)) % S,
          col = Math.floor(xs / BW),
          xx = xs - col * BW;
        const edge = Math.min(yy, RW - 1 - yy, xx, BW - 1 - xx);
        const id = hash(row * 17.3 + col * 5.1);
        let L: number;
        if (edge < 3) L = 0.6 + hash(x * 1.7 + y * 3.3) * 0.06; // nat lumpur
        else {
          const bevel = Math.min(1, (edge - 3) / 5);
          L =
            0.78 +
            id * 0.14 +
            bevel * 0.06 +
            (vnoise((x / S) * 32, (y / S) * 32, 32) - 0.5) * 0.12 +
            (hash(x * 3.1 + y * 7.7) - 0.5) * 0.06;
          // retak & lubang jerami kecil
          if (hash(x * 0.31 + y * 0.77 + id) > 0.997) L -= 0.18;
        }
        const o = (y * S + x) * 4,
          v = Math.max(0, Math.min(255, L * 255));
        d[o] = v;
        d[o + 1] = v;
        d[o + 2] = v;
        d[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return finish(c, false);
  });
}
/** REVISI v29: PLESTER DINDING interior rumah — sapuan kapi halus, noda usia & butir pasir (berwarna, sRGB). */
export function plasterTexture(base = "#e8d2aa") {
  return memo("plaster" + base, () => {
    const S = 512,
      cv = canvas(S, S);
    if (!cv) return null;
    const [c, g] = cv;
    g.fillStyle = base;
    g.fillRect(0, 0, S, S);
    const img = g.getImageData(0, 0, S, S),
      d = img.data;
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const n =
          (vnoise((x / S) * 6, (y / S) * 6, 6) - 0.5) * 0.14 +
          (vnoise((x / S) * 24, (y / S) * 24, 24) - 0.5) * 0.08 +
          (hash(x * 1.31 + y * 7.17) - 0.5) * 0.05 +
          // sapuan kapi melengkung
          Math.sin((x + vnoise((x / S) * 4, (y / S) * 4, 4) * 90) * 0.06 + y * 0.025) * 0.018;
        const o = (y * S + x) * 4,
          k = 1 + n;
        d[o] = Math.min(255, d[o]! * k);
        d[o + 1] = Math.min(255, d[o + 1]! * k);
        d[o + 2] = Math.min(255, d[o + 2]! * k);
      }
    g.putImageData(img, 0, 0);
    return finish(c, true);
  });
}
/** REVISI v29: LANTAI PAPAN KAYU CEDAR — papan berserat, sambungan & paku, warna bervariasi tiap papan. */
export function plankTexture() {
  return memo("plank", () => {
    const S = 512,
      cv = canvas(S, S);
    if (!cv) return null;
    const [c, g] = cv;
    const img = g.createImageData(S, S),
      d = img.data;
    const PW = S / 6;
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const p = Math.floor(x / PW),
          xx = x - p * PW,
          seg = Math.floor((y + hash(p * 3.7) * S) / (S / 2)),
          yy = (y + hash(p * 3.7) * S) % (S / 2);
        const id = hash(p * 11.3 + seg * 7.1);
        const grain =
          Math.sin((xx + vnoise((x / S) * 3, (y / S) * 40, 40) * 14) * 0.9) * 0.05 +
          (vnoise((x / S) * 60, (y / S) * 6, 6) - 0.5) * 0.1;
        let L = 0.86 + id * 0.16 + grain;
        if (xx < 2 || yy < 2) L = 0.45;
        const o = (y * S + x) * 4;
        d[o] = Math.min(255, 168 * L);
        d[o + 1] = Math.min(255, 112 * L);
        d[o + 2] = Math.min(255, 66 * L);
        d[o + 3] = 255;
      }
    g.putImageData(img, 0, 0);
    return finish(c, true);
  });
}