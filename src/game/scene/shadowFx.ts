// REVISI v40 — EFEK WUJUD BAYANGAN FIRMAN "SHADOW OF VANITAS" — ROMBAK: HITAM & BIRU SAJA (tanpa emas/merah)
//  Semua efek dibaca murni dari g.firman.shadow; pool instanced & dibatasi (AGENTS.md: VFX pooled/bounded).
//  · Aura: kabut hitam pekat + lidah API BIRU di ujung jubah, sigil biru di kaki.
//  · Serang biasa: sabit hitam bertepi biru di DEPAN tubuh; ke-4 gelombang Kitab Vanitas.
//  · E Blink Backstab: tubuh lenyap jadi kabut → muncul di belakang → sabit silang hitam-biru + DARAH.
//  · Q Hundred Azure Threads: RATUSAN benang slime biru tipis menusuk & mengikat musuh + DARAH.
//  · R Shadow Blink Thrust: siluet bayangan tertinggal tiap kedipan, tusukan garis tajam + DARAH.
//  · T Sovereign of the Obsidian Night: aura bayangan pekat, 8 jurus sabit hitam pekat + aura biru, DARAH.
//  · F I Am... Obsidian Blue Atomic: gerhana bulan biru, barier biru-hitam melebihi Uruk, ledakan nuklir biru.
//  REVISI v41: aura bayangan lebih pekat tapi di BELAKANG tubuh (tidak menutupi model) · Q benang LASER biru panjang
//   memancar 360° · C "Abyssal Bloodthorn" duri slime hitam dari tanah · F barier SATU lapis kristal heksagonal yang indah
//   → ledakan atom biru-ungu TERKURUNG di dalam barier, barier retak & pecah, pilar cahaya + cincin kejut (gaya "I Am Atomic").
import * as THREE from "three";
import type { Game } from "../engine";
import { FIRMAN_HERO, FIRMAN_SHADOW } from "../rules";
import { urukSurfaceY } from "../urukWorld";

const PI = Math.PI,
  TAU = PI * 2;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sstep = (a: number, b: number, v: number) => {
  const u = clamp01((v - a) / (b - a));
  return u * u * (3 - 2 * u);
};
const hash = (i: number) => {
  const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
  return s - Math.floor(s);
};
const AZ = 0x3f8cff,
  AZL = 0x9fd0ff,
  // REVISI v55: palet ledakan HD — biru elektrik, safir, biru laut dalam (bukan sekadar putih kebiruan)
  CYN = 0x38b6ff,
  SAPH = 0x1a3dff,
  ABYSS = 0x0b1d7a,
  AZD = 0x1638a8,
  VOID = 0x0a0c1c,
  WHITE = 0xeaf4ff,
  BLOOD = 0x9a0a12,
  BLOODD = 0x5a0309;

function canvas(S: number) {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  return { c, x: c.getContext("2d")! };
}
function glowTexture() {
  const { c, x } = canvas(64),
    g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.3, "rgba(255,255,255,0.5)");
  g.addColorStop(0.65, "rgba(255,255,255,0.1)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
/** asap gelap (blending normal → benar-benar menghitamkan) */
function smokeTexture() {
  const S = 64,
    { c, x } = canvas(S);
  for (let i = 0; i < 14; i++) {
    const px = 32 + (hash(i) - 0.5) * 26,
      py = 32 + (hash(i + 7) - 0.5) * 26,
      r = 10 + hash(i + 3) * 14;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, "rgba(255,255,255,0.32)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, S, S);
  }
  return new THREE.CanvasTexture(c);
}
/** REVISI v49 — cipratan darah HD: genangan inti bertepi tegas + bercak satelit + garis semprot runcing + kilau
 *  basah tipis. Putih→merah lewat warna instans (tekstur menyimpan pencahayaan, RGB tetap terang). */
function bloodSplatTexture() {
  const S = 512,
    { c, x } = canvas(S);
  x.translate(S / 2, S / 2);
  let sd = 11;
  const r = () => {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647;
  };
  const C = S / 2;
  const blob = (cx: number, cy: number, rad: number, a: number) => {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, `rgba(205,205,205,${a})`);
    g.addColorStop(0.82, `rgba(255,255,255,${a})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.beginPath();
    x.arc(cx, cy, rad, 0, TAU);
    x.fill();
  };
  // genangan inti berlekuk
  x.fillStyle = "rgba(230,230,230,1)";
  x.beginPath();
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * TAU,
      rr = C * (0.34 + 0.06 * Math.sin(a * 5 + 1) + 0.04 * Math.sin(a * 11));
    if (i) x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  x.fill();
  for (let i = 0; i < 12; i++) {
    const a = r() * TAU,
      d = C * (0.3 + r() * 0.2);
    blob(Math.cos(a) * d, Math.sin(a) * d, C * (0.07 + r() * 0.08), 1);
  }
  // garis semprot runcing (lancip di ujung) + tetes di ujungnya
  for (let i = 0; i < 14; i++) {
    const a = r() * TAU,
      d0 = C * 0.3,
      d1 = C * (0.6 + r() * 0.32),
      w = C * (0.015 + r() * 0.02);
    const nx = -Math.sin(a),
      nz = Math.cos(a);
    x.fillStyle = "rgba(240,240,240,0.95)";
    x.beginPath();
    x.moveTo(Math.cos(a) * d0 + nx * w, Math.sin(a) * d0 + nz * w);
    x.lineTo(Math.cos(a) * d1, Math.sin(a) * d1);
    x.lineTo(Math.cos(a) * d0 - nx * w, Math.sin(a) * d0 - nz * w);
    x.fill();
    blob(Math.cos(a) * (d1 + w), Math.sin(a) * (d1 + w), w * 1.4, 1);
  }
  for (let i = 0; i < 46; i++) {
    const a = r() * TAU,
      d = C * (0.45 + r() * 0.5);
    blob(Math.cos(a) * d, Math.sin(a) * d, C * (0.008 + r() * 0.022), 1);
  }
  // kilau basah: busur terang tipis di sisi atas-kiri genangan
  x.strokeStyle = "rgba(255,255,255,0.9)";
  x.lineWidth = C * 0.018;
  x.lineCap = "round";
  x.beginPath();
  x.arc(-C * 0.05, -C * 0.05, C * 0.22, PI * 1.05, PI * 1.45);
  x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** REVISI v49 — sabit tebasan HD (1024², dihitung per piksel, anti-alias): bentuk BULAN SABIT SEJATI — irisan dua
 *  lingkaran → KEDUA UJUNG LANCIP (dulu tumpukan busur bertepi "butt" → ujung tumpul). Tepi luar berupa garis inti
 *  menyilaukan tipis, badan bergradasi halus ke tepi dalam, ekor memudar ke arah awal sapuan (u=0 atas → 1 kepala bawah). */
function crescentTexture() {
  const S = 1024,
    { c, x } = canvas(S);
  const img = x.createImageData(S, S),
    D = img.data;
  const Ro = 0.9,
    dIn = 0.27,
    Ri = Math.sqrt(dIn * dIn + Ro * Ro);
  const px = 2 / S;
  const ss = (a: number, b: number, v: number) => {
    const u = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  for (let j = 0; j < S; j++) {
    const yy = ((j + 0.5) / S) * 2 - 1;
    for (let i = S >> 1; i < S; i++) {
      const xx = ((i + 0.5) / S) * 2 - 1;
      const r = Math.hypot(xx, yy);
      const outer = Ro - r; // >0 di dalam lingkar luar
      const inner = Math.hypot(xx + dIn, yy) - Ri; // >0 di luar lingkar dalam
      if (outer < -px || inner < -px) continue;
      const cover = ss(-px, px, outer) * ss(-px, px, inner);
      if (cover <= 0) continue;
      const thick = Math.max(1e-4, outer + inner);
      const v = outer / thick; // 0 tepi luar → 1 tepi dalam
      const u = (Math.atan2(yy, xx) + Math.PI / 2) / Math.PI; // 0 ekor (atas) → 1 kepala (bawah)
      const along = Math.pow(ss(0, 0.85, u), 1.3) * (1 - 0.25 * ss(0.92, 1, u));
      const core = Math.exp(-Math.pow(outer / 0.01, 2));
      const body = Math.pow(1 - v, 1.8) * 0.55 + 0.12;
      const a = Math.min(1, (body + core * 0.95) * along) * cover;
      const k = (j * S + i) * 4;
      D[k] = D[k + 1] = D[k + 2] = 255;
      D[k + 3] = Math.round(a * 255);
    }
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
/** korona gerhana: cincin terang + sinar memancar (tengah transparan) */
function coronaTexture() {
  const S = 512,
    { c, x } = canvas(S),
    C = S / 2;
  const g = x.createRadialGradient(C, C, C * 0.36, C, C, C);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.08, "rgba(255,255,255,1)");
  g.addColorStop(0.2, "rgba(255,255,255,0.55)");
  g.addColorStop(0.5, "rgba(255,255,255,0.16)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, S, S);
  x.translate(C, C);
  for (let i = 0; i < 90; i++) {
    const a = hash(i) * TAU,
      l = C * (0.5 + hash(i + 5) * 0.45);
    x.strokeStyle = `rgba(255,255,255,${0.05 + hash(i + 9) * 0.18})`;
    x.lineWidth = 1 + hash(i + 2) * 3;
    x.beginPath();
    x.moveTo(Math.cos(a) * C * 0.4, Math.sin(a) * C * 0.4);
    x.lineTo(Math.cos(a) * l, Math.sin(a) * l);
    x.stroke();
  }
  return new THREE.CanvasTexture(c);
}
/** lidah api (tegak, ujung runcing) */
function flameTexture() {
  const W = 64,
    H = 128,
    c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d")!;
  for (let i = 0; i < 3; i++) {
    const w = W * (0.45 - i * 0.12);
    const g = x.createRadialGradient(W / 2, H * 0.72, 0, W / 2, H * 0.72, w);
    g.addColorStop(0, `rgba(255,255,255,${0.55 + i * 0.2})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(W / 2, H * (0.04 + i * 0.12));
    x.quadraticCurveTo(W / 2 + w, H * 0.6, W / 2, H * 0.98);
    x.quadraticCurveTo(W / 2 - w, H * 0.6, W / 2, H * (0.04 + i * 0.12));
    x.fill();
  }
  return new THREE.CanvasTexture(c);
}
/** lingkaran mantra runik (lantai kubah, sigil grimoire, tanda Malnomen) */
function runeTexture(S = 1024) {
  const { c, x } = canvas(S);
  const C = S / 2;
  x.translate(C, C);
  x.strokeStyle = "rgba(255,255,255,1)";
  x.fillStyle = "rgba(255,255,255,1)";
  const ring = (r: number, w: number) => {
    x.lineWidth = w;
    x.beginPath();
    x.arc(0, 0, r, 0, TAU);
    x.stroke();
  };
  ring(C * 0.97, S / 170);
  ring(C * 0.92, S / 380);
  ring(C * 0.78, S / 230);
  ring(C * 0.5, S / 260);
  ring(C * 0.22, S / 200);
  // aksara runik di dua pita melingkar
  const glyph = (seed: number, s: number) => {
    x.beginPath();
    const n = 2 + Math.floor(hash(seed) * 3);
    for (let i = 0; i < n; i++) {
      const ax = (hash(seed + i * 3.1) - 0.5) * s,
        ay = (hash(seed + i * 5.7) - 0.5) * s * 1.4;
      const bx = (hash(seed + i * 7.3) - 0.5) * s,
        by = (hash(seed + i * 9.9) - 0.5) * s * 1.4;
      x.moveTo(ax, ay);
      x.lineTo(bx, by);
    }
    x.stroke();
    if (hash(seed + 99) > 0.6) {
      x.beginPath();
      x.arc(0, 0, s * 0.18, 0, TAU);
      x.stroke();
    }
  };
  for (const [r, n, s] of [
    [C * 0.85, 64, C * 0.09],
    [C * 0.64, 40, C * 0.1],
  ] as const) {
    for (let i = 0; i < n; i++) {
      x.save();
      x.rotate((i / n) * TAU);
      x.translate(0, -r);
      x.lineWidth = S / 420;
      glyph(i * 13.7 + r, s);
      x.restore();
    }
  }
  // REVISI v49: TANPA heksagram/segitiga bertumpuk (tidak boleh ada simbol satanic) → bunga teratai 12 kelopak
  //  + cincin ombak air (lambang bayangan-air Firman)
  x.lineWidth = S / 300;
  for (let i = 0; i < 12; i++) {
    x.save();
    x.rotate((i / 12) * TAU);
    x.beginPath();
    x.moveTo(0, -C * 0.24);
    x.quadraticCurveTo(C * 0.085, -C * 0.5, 0, -C * 0.74);
    x.quadraticCurveTo(-C * 0.085, -C * 0.5, 0, -C * 0.24);
    x.stroke();
    x.restore();
  }
  x.beginPath();
  for (let i = 0; i <= 360; i++) {
    const a = (i / 360) * TAU,
      rr = C * (0.36 + 0.02 * Math.sin(a * 18));
    if (i) x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  x.stroke();
  // mata bulan sabit di pusat
  x.beginPath();
  x.arc(0, 0, C * 0.12, 0, TAU);
  x.fill();
  x.globalCompositeOperation = "destination-out";
  x.beginPath();
  x.arc(C * 0.05, -C * 0.02, C * 0.11, 0, TAU);
  x.fill();
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}
/** REVISI v42 — LINGKARAN SIHIR AIR bersirkuit: cincin konsentris tersambung jalur sirkuit bersiku, simpul bulat,
 *  ombak/pusaran air & aksara di pita luar. Semua jalur SALING TERHUBUNG seperti papan sirkuit sihir. */
function circuitCircle(S = 2048) {
  const { c, x } = canvas(S);
  const C = S / 2;
  x.translate(C, C);
  x.strokeStyle = "#fff";
  x.fillStyle = "#fff";
  x.lineCap = "round";
  const ring = (r: number, w: number) => {
    x.lineWidth = w;
    x.beginPath();
    x.arc(0, 0, r, 0, TAU);
    x.stroke();
  };
  const RR = [0.985, 0.955, 0.86, 0.74, 0.6, 0.44, 0.3, 0.16];
  RR.forEach((r, i) => ring(C * r, S / (i < 2 ? 260 : 340)));
  // pita gelombang air di antara dua cincin luar
  x.lineWidth = S / 420;
  for (const [r, n, amp] of [
    [0.905, 96, 0.018],
    [0.67, 64, 0.016],
  ] as const) {
    x.beginPath();
    for (let i = 0; i <= 720; i++) {
      const a = (i / 720) * TAU,
        rr = C * (r + amp * Math.sin(a * n));
      if (i) x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    x.stroke();
  }
  // jalur SIRKUIT bersiku menghubungkan antar cincin (radial → busur → radial), simpul di tiap sambungan
  const node = (a: number, r: number, s: number, fill: boolean) => {
    x.beginPath();
    x.arc(Math.cos(a) * r, Math.sin(a) * r, s, 0, TAU);
    if (fill) x.fill();
    else {
      x.lineWidth = S / 600;
      x.stroke();
    }
  };
  for (let k = 0; k < RR.length - 1; k++) {
    const r0 = C * RR[k + 1]!,
      r1 = C * RR[k]!,
      n = Math.round(10 + RR[k]! * 30);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + k * 0.37,
        da = ((hash(i + k * 31) - 0.5) * 1.6 * TAU) / n,
        rm = mix2(r0, r1, 0.35 + hash(i * 3 + k) * 0.3);
      x.lineWidth = S / 620;
      x.beginPath();
      x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      x.lineTo(Math.cos(a) * rm, Math.sin(a) * rm);
      x.arc(0, 0, rm, a, a + da, da < 0);
      x.lineTo(Math.cos(a + da) * r1, Math.sin(a + da) * r1);
      x.stroke();
      node(a, r0, S / 420, true);
      node(a + da, r1, S / 420, true);
      if (hash(i + k * 7) > 0.6) node(a, rm, S / 260, false);
    }
  }
  // tetes & pusaran air di pita dalam
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU,
      r = C * 0.52;
    x.save();
    x.rotate(a);
    x.translate(0, -r);
    x.lineWidth = S / 380;
    x.beginPath();
    x.moveTo(0, -C * 0.05);
    x.quadraticCurveTo(C * 0.035, 0, 0, C * 0.03);
    x.quadraticCurveTo(-C * 0.035, 0, 0, -C * 0.05);
    x.stroke();
    x.beginPath();
    x.arc(0, C * 0.005, C * 0.012, 0, TAU * 0.75);
    x.stroke();
    x.restore();
  }
  // REVISI v49: TANPA heksagram/bintang runcing (tidak boleh ada simbol satanic) → pusaran air spiral ganda
  //  + mahkota tetes air bulat di pusat lingkaran sirkuit
  x.lineWidth = S / 320;
  for (let k = 0; k < 2; k++) {
    x.beginPath();
    for (let i = 0; i <= 200; i++) {
      const u = i / 200,
        a = u * TAU * 1.5 + k * PI,
        rr = C * (0.05 + 0.37 * u);
      if (i) x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    x.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    x.beginPath();
    x.arc(Math.cos(a) * C * 0.4, Math.sin(a) * C * 0.4, C * 0.018, 0, TAU);
    x.fill();
  }
  // aksara di pita terluar
  x.lineWidth = S / 520;
  for (let i = 0; i < 120; i++) {
    x.save();
    x.rotate((i / 120) * TAU);
    x.translate(0, -C * 0.97);
    x.beginPath();
    const n = 2 + Math.floor(hash(i * 1.7) * 3);
    for (let j = 0; j < n; j++) {
      x.moveTo((hash(i + j * 3.1) - 0.5) * C * 0.03, (hash(i + j * 5.7) - 0.5) * C * 0.024);
      x.lineTo((hash(i + j * 7.3) - 0.5) * C * 0.03, (hash(i + j * 9.9) - 0.5) * C * 0.024);
    }
    x.stroke();
    x.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}
const mix2 = (a: number, b: number, k: number) => a + (b - a) * k;
/** REVISI v42 — ubin sirkuit sihir air yang MENYAMBUNG di semua tepi (dipakai dinding barier, di-tile) */
function circuitTile(S = 1024) {
  const { c, x } = canvas(S);
  x.strokeStyle = "#fff";
  x.fillStyle = "#fff";
  x.lineCap = "round";
  const N = 8,
    cs = S / N;
  // jalur utama mengikuti kisi (tersambung lintas ubin) + belokan 45° + simpul
  const seg = (ax: number, ay: number, bx: number, by: number, w: number) => {
    for (const ox of [-S, 0, S])
      for (const oy of [-S, 0, S]) {
        x.lineWidth = w;
        x.beginPath();
        x.moveTo(ax + ox, ay + oy);
        x.lineTo(bx + ox, by + oy);
        x.stroke();
      }
  };
  const dot = (px: number, py: number, r: number, fill = true) => {
    for (const ox of [-S, 0, S])
      for (const oy of [-S, 0, S]) {
        x.beginPath();
        x.arc(px + ox, py + oy, r, 0, TAU);
        if (fill) x.fill();
        else {
          x.lineWidth = S / 500;
          x.stroke();
        }
      }
  };
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const h = hash(i * 17 + j * 31),
        px = (i + 0.5) * cs,
        py = (j + 0.5) * cs;
      if (h < 0.45) seg(px, py, px + cs, py, S / 360);
      else if (h < 0.7) {
        seg(px, py, px + cs * 0.5, py, S / 360);
        seg(px + cs * 0.5, py, px + cs, py + cs * 0.5 > S ? py : py + cs * 0.5, S / 360);
        seg(px + cs, py + cs * 0.5, px + cs, py + cs, S / 360);
      }
      if (hash(i * 7 + j * 13 + 2) < 0.55) seg(px, py, px, py + cs, S / 360);
      if (h > 0.55) dot(px, py, S / 160);
      else if (h > 0.3) dot(px, py, S / 110, false);
    }
  // riak air melengkung di sela sirkuit
  x.lineWidth = S / 700;
  for (let k = 0; k < 6; k++) {
    const yy = (k + 0.25) * (S / 6);
    for (const oy of [-S, 0, S]) {
      x.beginPath();
      for (let i = 0; i <= 200; i++) {
        const xx = (i / 200) * S,
          y = yy + oy + Math.sin((xx / S) * TAU * 4 + k) * cs * 0.12;
        if (i) x.lineTo(xx, y);
        else x.moveTo(xx, y);
      }
      x.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function additive(map: THREE.Texture | null, opacity = 1) {
  return new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
}
/** REVISI v43 — CORAK BARIER "I AM ATOMIC": seluruh corak berpusat di SHADOW lalu memancar keluar.
 *  Koordinat jalur `sp`: 0 = titik Shadow (pusat lantai) → 1 = tepi lantai → 2 = puncak kubah, sehingga satu corak
 *  menyambung dari kaki Shadow, menyebar di lantai, naik di dinding kubah sampai ke puncak. Arus cahaya mengalir
 *  KELUAR dari Shadow saat barier terbentuk, lalu BERBALIK tersedot ke Shadow sesaat sebelum meledak. */
const ATOM_GLSL = /* glsl */ `
  uniform float uT; uniform float uK; uniform float uFront; uniform float uIn; uniform float uHot; uniform float uCrack;
  uniform sampler2D uRune; uniform vec3 uCol; uniform vec3 uCol2; uniform vec3 uCol3;
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ln(float x, float w){ float d = abs(fract(x) - 0.5) * 2.0; float fw = fwidth(x) * 2.0 + 1e-4; return 1.0 - smoothstep(w, w + fw * 1.5, 1.0 - d); }
  float band(float x, float c, float w){ float fw = fwidth(x) + 1e-4; return 1.0 - smoothstep(w, w + fw * 1.5, abs(x - c)); }
  // corak: x = garis, y = rune, z = arus cahaya
  vec3 atomPattern(float sp, float az){
    float a = az / 6.28318;
    // jari-jari utama (36) + cabang sirkuit (144) yang terputus-putus per cincin
    float fade0 = smoothstep(0.035, 0.09, sp);
    float sp36 = ln(a * 36.0, 0.035) * fade0;
    float seg = floor(sp * 10.0);
    float on = step(0.45, h21(vec2(floor(a * 144.0), seg)));
    float sp144 = ln(a * 144.0, 0.05) * on * smoothstep(0.12, 0.25, sp) * 0.7;
    // cincin konsentris (rapat di dekat Shadow) + cincin ganda berrune
    float rings = ln(sqrt(max(sp, 0.0)) * 9.0, 0.06) * 0.9;
    float r1 = band(sp, 0.16, 0.004) + band(sp, 0.19, 0.0025);
    float r2 = band(sp, 0.5, 0.004) + band(sp, 0.56, 0.004);
    float r3 = band(sp, 0.965, 0.005) + band(sp, 0.995, 0.006);
    float r4 = band(sp, 1.33, 0.006) + band(sp, 1.4, 0.006) + band(sp, 1.78, 0.006);
    float rn = 0.0;
    rn += texture2D(uRune, vec2(a * 24.0, (sp - 0.163) / 0.024 + 0.5)).r * step(abs(sp - 0.175), 0.012);
    rn += texture2D(uRune, vec2(a * 60.0, (sp - 0.53) / 0.05 + 0.5)).r * step(abs(sp - 0.53), 0.025);
    rn += texture2D(uRune, vec2(a * 110.0, (sp - 0.98) / 0.026 + 0.5)).r * step(abs(sp - 0.98), 0.013);
    rn += texture2D(uRune, vec2(a * 80.0 - uT * 0.02, (sp - 1.365) / 0.06 + 0.5)).r * step(abs(sp - 1.365), 0.03);
    // simpul lingkaran kecil di persilangan jari-jari & cincin
    vec2 cell = vec2(fract(a * 36.0) - 0.5, fract(sp * 8.0) - 0.5);
    float node = band(length(cell * vec2(1.0, 0.7)), 0.12, 0.02) * step(0.3, sp) * step(sp, 1.0);
    // segitiga/heksagram sihir di lantai (tiga garis lurus memotong) — bentuk bintang mengelilingi Shadow
    // REVISI v59: ornamen sedikit lebih MEWAH — renda kelopak (lengkung bergerigi) + cincin manik-manik + rune luar
    float petal = band(sp - 0.035 * abs(sin(a * 3.14159 * 48.0)), 0.74, 0.0035) * step(sp, 1.0);
    float pr2 = band(sp, 0.705, 0.0025) + band(sp, 0.79, 0.0025);
    vec2 bd = vec2((fract(a * 96.0) - 0.5) * 0.9, (sp - 0.88) * 55.0);
    float bead = (1.0 - smoothstep(0.16, 0.24, length(bd))) * step(abs(sp - 0.88), 0.02);
    float bd2 = band(sp, 0.86, 0.0018) + band(sp, 0.9, 0.0018);
    // ukiran rune & manik-manik ikut naik di dinding (sp 1..2)
    vec2 bw = vec2((fract(a * 72.0) - 0.5) * 0.9, (sp - 1.55) * 40.0);
    float beadW = (1.0 - smoothstep(0.16, 0.24, length(bw))) * step(abs(sp - 1.55), 0.03);
    float lines = max(max(sp36, sp144), max(rings * step(sp, 1.0), 0.0)) + r1 + r2 + r3 + r4 + node * 0.8
      + petal * 0.9 + pr2 * 0.7 + bead * 0.85 + bd2 * 0.6 + beadW * 0.7 + band(sp, 1.5, 0.003) + band(sp, 1.6, 0.003);
    // arus cahaya mengalir sepanjang jari-jari: keluar (uIn = 0) atau tersedot ke Shadow (uIn = 1)
    float dir = mix(1.0, -1.0, uIn);
    float fl = pow(0.5 + 0.5 * sin(sp * 26.0 - uT * 9.0 * dir + h21(vec2(floor(a * 36.0), 3.0)) * 6.28), 10.0);
    float flow = fl * (sp36 + sp144 * 0.6) + pow(0.5 + 0.5 * sin(sp * 7.0 - uT * 5.0 * dir), 16.0) * (r1 + r2 + r3 + r4 + rings * 0.5);
    return vec3(lines, rn, flow);
  }
  // retakan kristal (sel voronoi) sebelum barier pecah
  float cracks(vec2 p){
    vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y)); vec2 o = vec2(h21(i + g), h21(i + g + 17.3));
      float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    return 1.0 - smoothstep(0.0, 0.06, d2 - d1);
  }
  vec4 atomShade(float sp, float az, float fr){
    vec3 P = atomPattern(sp, az);
    // muka gelombang penyebaran corak dari Shadow
    float rev = smoothstep(uFront, uFront - 0.08, sp);
    float edge = band(sp, uFront - 0.02, 0.03) * step(uFront, 2.05);
    float ln2 = P.x * (0.45 + 0.55 * fr) + P.y * 0.95;
    // REVISI v53 (hemat GPU): voronoi retakan hanya dihitung saat barier mulai retak
    float cr = uCrack > 0.001 ? cracks(vec2(az * 5.0, sp * 7.0)) * uCrack * 0.6 : 0.0;
    float al = (ln2 * (0.75 + 1.6 * P.z) + P.z * 0.8) * rev + edge * 1.6 + cr * 1.5;
    vec3 col = mix(uCol, uCol2, clamp(0.25 + 0.5 * sin(az * 3.0 + sp * 4.0 + uT * 0.6), 0.0, 1.0) * 0.45);
    col = mix(col, uCol3, clamp(P.z * 0.9 + edge + P.y * 0.35 + uHot * 0.6 + cr, 0.0, 1.0));
    return vec4(col * (1.0 + uHot * 0.75), al); // REVISI v59: tidak memutih saat memanas (tetap biru)
  }
`;
function atomUniforms(runeTex: THREE.Texture) {
  return {
    uT: { value: 0 },
    uK: { value: 0 },
    uFront: { value: 0 },
    uIn: { value: 0 },
    uHot: { value: 0 },
    uCrack: { value: 0 },
    uRune: { value: runeTex },
    // REVISI v57: biru barier lebih jernih & mewah (royal → azure → putih es)
    // REVISI v59: biru disesuaikan — biru safir pekat → azure → biru es (bukan putih) agar tidak pudar jadi putih
    uCol: { value: new THREE.Color(0x1a58ff) },
    uCol2: { value: new THREE.Color(0x3a94ff) },
    uCol3: { value: new THREE.Color(0xb4dcff) },
  };
}
/** dinding kubah: fresnel lembut biru kobalt + corak yang naik dari lantai ke puncak */
function domeMaterial(runeTex: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: atomUniforms(runeTex),
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying vec3 vL;
      void main(){
        vL = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      ${ATOM_GLSL}
      varying vec3 vN; varying vec3 vV; varying vec3 vL;
      void main(){
        float fr = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
        float el = asin(clamp(vL.y, 0.0, 1.0));
        float sp = 1.0 + el / 1.5708;
        float az = atan(vL.z, vL.x) + 3.14159;
        vec4 c = atomShade(sp, az, fr);
        float body = (fr * 0.85 + 0.05) * smoothstep(uFront - 0.02, uFront - 0.2, sp);
        vec3 col = mix(c.rgb, uCol * 1.1 + uCol2 * 0.25, body / (body + c.a + 1e-3));
        gl_FragColor = vec4(col, clamp(c.a + body, 0.0, 1.0) * uK);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
}
/** lantai lingkaran sihir: corak berpusat di Shadow, menyebar keluar sampai tepi barier */
function floorMaterial(runeTex: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: atomUniforms(runeTex),
    vertexShader: /* glsl */ `
      varying vec2 vP;
      void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${ATOM_GLSL}
      varying vec2 vP;
      void main(){
        float sp = length(vP);
        if (sp > 1.0) discard;
        float az = atan(vP.y, vP.x) + 3.14159;
        vec4 c = atomShade(sp, az, 0.6);
        // pendar inti di kaki Shadow
        float core = exp(-sp * 26.0) * 1.4 + exp(-sp * 6.0) * 0.18;
        float fill = 0.06 * smoothstep(uFront, uFront - 0.1, sp);
        gl_FragColor = vec4(c.rgb + uCol3 * core, clamp(c.a + core + fill, 0.0, 1.0) * uK);
      }`,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
}
/** REVISI v43: PLASMA ATOM — bola energi biru kobalt-ungu bergolak (bukan jamur): filamen petir putih, inti putih panas,
 *  tepi ungu. Dipakai untuk bola ledakan yang memenuhi kurungan barier. */
function fireMaterial() {
  // REVISI v52 — PLASMA RINGAN (mulus di HP): noise 3D dipangkas jadi MAKS 2 OKTAF (dulu fbm 5 + warp 3 + detail 3 oktaf),
  //  displacement 1 frekuensi, tanpa lapisan detail/percikan tambahan. Tampilan biru-ungu & filamen putih tetap.
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uK: { value: 0 }, uHot: { value: 1 } },
    vertexShader: /* glsl */ `
      uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        vP = position;
        float w = sin(position.x * 4.0 + uT * 3.1) * sin(position.y * 5.0 - uT * 2.6) * sin(position.z * 4.5 + uT * 2.2);
        vec3 pos = position * (1.0 + 0.04 * w);
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uT; uniform float uK; uniform float uHot; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float vn(vec3 p){
        vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      // MAKS 2 OKTAF
      float fbm2(vec3 p){ return (0.5 * vn(p) + 0.25 * vn(p * 2.03 + 1.7)) / 0.75; }
      void main(){
        float f = abs(dot(normalize(vN), normalize(vV)));
        vec3 q = vP * 3.4 + vec3(0.0, -uT * 0.95, uT * 0.3);
        float n = fbm2(q);
        float rid = pow(1.0 - abs(n * 2.0 - 1.0), 8.0);            // filamen petir
        vec3 deep = vec3(0.015, 0.03, 0.22), az = vec3(0.1, 0.34, 1.0), vio = vec3(0.12, 0.26, 0.95), hot = vec3(0.62, 0.86, 1.0); // REVISI v55: panas biru elektrik (dulu nyaris putih)
        float dens = smoothstep(0.22, 0.8, n);
        vec3 col = mix(deep, az, dens);
        col = mix(col, vio, pow(1.0 - f, 2.0) * 0.75);
        col = mix(col, hot, clamp(pow(f, 3.0) * uHot + rid * 0.95, 0.0, 1.0));
        float al = (0.2 + 0.62 * dens) * (0.35 + 0.65 * f) + rid * 0.62 + pow(1.0 - f, 3.0) * 0.55;
        gl_FragColor = vec4(col * (0.8 + 0.85 * uHot), clamp(al, 0.0, 1.0) * uK);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
}
/** REVISI v60 — KOLOM "I AM ATOMIC" persis referensi (Cid Kagenou), versi BIRU: batang cahaya SOLID & tebal
 *  (blending normal, pekat — seperti v58 yang sudah benar, bukan tabung aditif tipis v59), inti putih-es,
 *  PITA BERGELOMBANG lebar bergerigi lembut (puncak-lembah seperti sisik awan) berwarna biru pucat yang naik pelan,
 *  ARSIRAN garis tegak rapat di dalam pita (goresan cahaya), makin ke atas makin biru elektrik.
 *  Pita & arsiran dihitung dalam METER dunia (uPH/uPW) → kepadatan tetap sama saat kolom melesat & melebar.
 *  Garis halus memakai fwidth → tidak berkedip/aliasing di layar HP. */
function atomicColumnMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uK: { value: 0 }, uH: { value: 1 }, uPH: { value: 1 }, uPW: { value: 1 }, uThin: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying vec2 vUv;
      void main(){
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uT; uniform float uK; uniform float uH; uniform float uPH; uniform float uPW; uniform float uThin;
      varying vec3 vN; varying vec3 vV; varying vec2 vUv;
      float h11(float x){ return fract(sin(x * 127.1) * 43758.5453); }
      void main(){
        float f = abs(dot(normalize(vN), normalize(vV)));     // 1 = tengah kolom → 0 = tepi siluet
        float yw = vUv.y * uPH;                                // tinggi dalam meter
        float ax = vUv.x * 6.2831853;                          // sudut keliling
        // --- PITA BERGELOMBANG (jarak ±0,34 lebar kolom, naik pelan) ---
        // REVISI v63: corak pita SEDIKIT LEBIH KECIL (0,4 → 0,3 lebar kolom) & BERGERAK hidup seperti referensi:
        //  pita naik lebih cepat, gerigi bergoyang ke samping, lapis gerigi halus ikut berdenyut
        float bandH = max(uPW * 0.3, 7.0);
        float wav = 0.15 * sin(ax * 14.0 + uT * 0.9) + 0.09 * abs(sin(ax * 33.0 + 1.3 + uT * 0.55)) + 0.05 * sin(ax * 61.0 - uT * 1.4)
          + 0.03 * sin(ax * 97.0 + yw * 0.05 + uT * 2.1);
        float wv = yw / bandH - uT * 0.42 + wav;
        float sb = fract(wv);
        float aw = fwidth(wv) * 1.5 + 0.02;
        // bentuk pita: tepi bawah bergerigi tegas, tepi atas lembut memudar (seperti sapuan kuas)
        float band = smoothstep(0.08 - aw, 0.08 + aw, sb) * (1.0 - smoothstep(0.42, 0.78, sb));
        // --- ARSIRAN GARIS TEGAK rapat (goresan) — paling kuat di dalam pita ---
        float cx = vUv.x * 520.0, id = floor(cx), fx = fract(cx);
        float r = h11(id), r2 = h11(id + 71.0);
        float lw = fwidth(cx) * 0.9 + 0.08 + 0.1 * r;
        float line = 1.0 - smoothstep(0.0, lw, abs(fx - 0.5));
        float seg = smoothstep(0.25, 0.6, fract(yw / (bandH * (0.18 + 0.2 * r2)) - uT * (0.9 + 1.2 * r) + r * 7.0)); // REVISI v63: goresan mengalir naik
        float hatch = line * seg * step(0.3, r);
        float lineFade = 1.0 - smoothstep(0.35, 0.9, fwidth(cx));   // jauh/kecil di layar → arsiran memudar halus
        hatch *= lineFade;
        // --- WARNA (biru) ---
        // REVISI v64: biru LEBIH BIRU & TERANG (dulu condong putih pucat) — inti biru es menyala, pita biru langit
        vec3 ice = vec3(0.72, 0.88, 1.0), pale = vec3(0.42, 0.66, 1.0), mid = vec3(0.2, 0.48, 1.0), elec = vec3(0.1, 0.34, 1.0);
        vec3 col = mix(mid, ice, smoothstep(0.08, 0.7, f));                 // tepi biru → inti putih-es
        col = mix(col, pale, band * (0.55 + 0.3 * f));                       // pita biru pucat
        col = mix(col, pale * 0.8, hatch * band * 0.55);                     // goresan lebih gelap di dalam pita
        col = mix(col, vec3(1.0), hatch * (1.0 - band) * 0.35);              // goresan terang di sela pita
        float up = smoothstep(uPW * 1.2, uPH * 0.55, yw);
        col = mix(col, elec, up * (0.35 + 0.45 * (1.0 - f)));                // makin tinggi makin biru elektrik
        col += vec3(0.18, 0.22, 0.3) * (1.0 - smoothstep(0.0, uPW * 0.5, yw)) * uH; // kaki menyilaukan saat DUAR
        // REVISI v64: KAKI & TENGAH kolom bercahaya biru indah (seperti referensi): pendar biru es di kaki,
        //  sabuk cahaya biru berdenyut di tengah tinggi kolom, dan garis sumbu tengah yang menyala
        // REVISI v65: sabuk cahaya DIAM di tengah kolom DIHAPUS (terlihat tidak bergerak). Gantinya kaki kolom
        //  berpendar biru indah yang MENGALIR naik (berkilau mengikuti waktu) & tetap biru saat kolom mengecil
        float foot = 1.0 - smoothstep(0.0, uPW * 1.1, yw);
        float shim = 0.72 + 0.28 * sin(yw / max(uPW * 0.12, 2.0) - uT * 3.2 + ax * 2.0 + 1.3 * sin(ax * 5.0 + uT));
        col = mix(col, vec3(0.32, 0.62, 1.0), foot * 0.6 * shim);
        col += vec3(0.05, 0.16, 0.45) * foot * foot * shim;
        col = mix(col, vec3(0.85, 0.95, 1.0), pow(f, 10.0) * 0.5);
        // REVISI v63: saat ledakan MENGECIL jadi berkas tipis → cahaya biru es terang bersih (corak memudar)
        col = mix(col, mix(vec3(0.55, 0.8, 1.0), vec3(0.92, 0.97, 1.0), f), uThin * 0.85);
        float fade = smoothstep(0.0, 0.004, vUv.y) * (1.0 - smoothstep(0.93, 1.0, vUv.y));
        gl_FragColor = vec4(col, (0.93 + 0.07 * f) * fade * uK);
      }`,
    transparent: true,
    depthWrite: true,
    blending: THREE.NormalBlending,
    side: THREE.FrontSide,
    fog: false,
  });
}
/** REVISI v63 — ROK ASAP BIRU-HITAM di kaki kolom (persis referensi ke-2, versi biru):
 *  - MENEMPEL kolom: pita kerucut yang bagian atasnya tepat di dinding kolom & bagian bawahnya melebar ke tanah,
 *    pangkalnya tertanam ±25% di bawah tanah → tidak ada lagi celah/jeda tanah antara asap & ledakan.
 *  - BERGERAK hidup: 3 lapis gumpalan (besar, sedang, halus) berputar dengan arah & kecepatan berbeda, tiap gumpalan
 *    "mendidih" (membesar-mengecil) sendiri, gumpalan kecil sesekali terlepas naik, isi asap bergulung naik.
 *  - Warna biru gelap pekat (biru malam → nila), pinggir atas disinari biru dari kolom. */
function atomicSkirtMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uK: { value: 0 }, uG: { value: 0.25 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying float vSide;
      void main(){
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec2 c = modelMatrix[3].xz;
        // sisi rok yang menghadap kamera (1) ↔ di belakang kolom (−1): sisi belakang disembunyikan → tidak ada
        //  garis gelap di balik kaki kolom (di sana yang tampak aura biru, seperti referensi)
        vSide = dot(normalize(wp.xz - c), normalize(cameraPosition.xz - c));
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uT; uniform float uK; uniform float uG; varying vec2 vUv; varying float vSide;
      float h11(float x){ return fract(sin(x * 91.3) * 43758.5453); }
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
      // gumpalan bulat: tiap sel punya tinggi & denyut sendiri (mendidih), lebar ikut berdenyut
      float puff(float u, float n, float seed, float base, float amp, float sp, float boil){
        float ax = u * n, id = floor(ax), fx = fract(ax) - 0.5;
        float ph = uT * sp * (0.7 + 0.6 * h11(id + seed + 3.0)) + h11(id + seed) * 6.2831;
        float hh = base + amp * h11(id + seed) + boil * sin(ph);
        float wid = 4.0 + 1.6 * h11(id + seed + 9.0) - 0.8 * sin(ph + 1.1);
        return hh * sqrt(max(0.0, 1.0 - fx * fx * wid));
      }
      void main(){
        float y = (vUv.y - uG) / (1.0 - uG);                         // 0 = permukaan tanah → 1 = puncak pita
        float u1 = fract(vUv.x + uT * 0.018), u2 = fract(vUv.x - uT * 0.013 + 0.37), u3 = fract(vUv.x + uT * 0.03 + 0.71);
        float top = max(puff(u1, 30.0, 0.0, 0.5, 0.36, 1.6, 0.1), puff(u2, 46.0, 40.0, 0.36, 0.26, 2.2, 0.08));
        top = max(top, puff(u3, 92.0, 80.0, 0.3, 0.14, 3.1, 0.05));
        top = max(top, 0.3);
        // gumpalan kecil terlepas naik dari puncak (muncul, naik, memudar)
        float cx = fract(vUv.x + uT * 0.01) * 60.0, cid = floor(cx), cf = fract(cx) - 0.5;
        float life = fract(uT * (0.25 + 0.2 * h11(cid + 5.0)) + h11(cid + 17.0));
        float py = top + 0.06 + life * 0.3, pr = 0.07 * (1.0 - life * 0.6);
        float blob = (1.0 - smoothstep(pr * 0.6, pr, length(vec2(cf * 0.34, y - py)))) * (1.0 - life) * step(0.55, h11(cid + 29.0));
        // tepi atas berbulu halus: noise 2 lapis yang ikut naik
        vec2 q = vec2(vUv.x * 240.0, y * 10.0 - uT * 0.9);
        float nz = vn(q) * 0.62 + vn(q * 2.4 + 3.1) * 0.38;
        top += (nz - 0.5) * 0.08;
        float aw = fwidth(y) * 1.5 + 0.018;
        float al = max(1.0 - smoothstep(top - aw - 0.035, top + aw, y), blob * 0.85);
        // isi asap bergulung naik (gelap-terang bergantian), BIRU gelap pekat
        vec2 r = vec2(vUv.x * 110.0 + uT * 0.7, y * 6.0 - uT * 0.8);
        float roll = vn(r) * 0.6 + vn(r * 2.1 + 7.7) * 0.4;
        vec3 col = mix(vec3(0.004, 0.005, 0.014), vec3(0.018, 0.024, 0.06), roll * roll); // REVISI v65: HITAM pekat
        // bayang bulat tiap gumpalan (lebih gelap di bawah, sedikit terang dekat puncak) → terasa bervolume
        float rim = smoothstep(top - 0.16, top, y);
        col = mix(col, vec3(0.13, 0.24, 0.62), rim * 0.14); // REVISI v65: kilau puncak tipis saja (tetap hitam)
        col *= 0.75 + 0.25 * smoothstep(-0.1, 0.6, y);
        al *= smoothstep(-0.3, 0.05, vSide);
        if (al * uK < 0.03) discard;
        gl_FragColor = vec4(col, al * uK);
      }`,
    transparent: true,
    depthWrite: true,
    blending: THREE.NormalBlending,
    side: THREE.FrontSide,
    fog: false,
  });
}
/** REVISI v59 — EFEK TANAH ULTI (cincin radiasi + angin cahaya + gelombang kejut) digambar pada SATU piringan yang
 *  MENEMPEL MEDAN (tinggi tiap titik diambil dari permukaan gurun/kota) → tidak lagi tenggelam ke bukit pasir.
 *  Bentuk & warnanya sama dengan versi instanced v58; seluruhnya dihitung di shader (1 draw call). */
function groundFxMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uT: { value: 0 },
      uR: { value: 1 },
      uBt: { value: 0 },
      uWK: { value: 0 },
      uRing: { value: Array.from({ length: 6 }, () => new THREE.Vector2()) },
      uShock: { value: new THREE.Vector2() },
      uBase: { value: new THREE.Vector2() },
      uSwirl: { value: new THREE.Vector2() },
    },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uT; uniform float uR; uniform float uBt; uniform float uWK;
      uniform vec2 uRing[6]; uniform vec2 uShock; uniform vec2 uBase; uniform vec2 uSwirl;
      varying vec2 vP;
      float h1(float x){ return fract(sin(x * 91.7 + 3.1) * 43758.5453); }
      float bnd(float r, float a, float b, float aa){ return smoothstep(a - aa, a + aa, r) * (1.0 - smoothstep(b - aa, b + aa, r)); }
      void main(){
        float r = length(vP);
        float ang = atan(vP.y, vP.x) + 3.14159265;
        float aa = max(fwidth(r) * 1.2, 0.4);
        vec3 col = vec3(0.0);
        // cincin radiasi biru (lembut + garis inti putih-es + pinggir sian)
        for (int w = 0; w < 6; w++) {
          float rad = uRing[w].x, k = uRing[w].y;
          if (k < 0.002) continue;
          vec3 cs = (mod(float(w), 2.0) > 0.5) ? vec3(0.184, 0.42, 1.0) : vec3(0.247, 0.55, 1.0);
          float soft = bnd(r, rad * 0.62, rad, aa) * smoothstep(rad * 0.62, rad, r);
          col += cs * soft * 0.85 * 0.55 * k;
          col += vec3(0.9, 0.96, 1.0) * bnd(r, rad * 0.955, rad * 0.99, aa) * 1.6 * k;
          col += vec3(0.22, 0.78, 1.0) * bnd(r, rad * 0.99, rad * 1.12, aa) * (1.0 - smoothstep(rad * 0.99, rad * 1.12, r)) * 0.7 * 0.9 * k;
        }
        // gelombang kejut lebar
        if (uShock.y > 0.002) {
          float g = bnd(r, uShock.x * 0.86, uShock.x, aa);
          float c = 1.0 - abs((r / uShock.x - 0.93) / 0.07);
          col += vec3(0.37, 0.7, 1.0) * g * clamp(c, 0.0, 1.0) * 1.1 * uShock.y;
        }
        // pendar tanah di kaki kolom
        if (uBase.y > 0.002) col += vec3(0.247, 0.55, 1.0) * bnd(r, uBase.x * 0.93, uBase.x, aa) * 0.9 * uBase.y;
        // REVISI v63 — AURA BIRU TERANG & PUSARAN ANGIN di kaki ledakan (persis referensi ke-2, versi biru):
        //  pendar biru es menempel tepat di luar rok asap lalu meredup keluar, ditimpa pita-pita angin melengkung
        //  (spiral) yang berputar menjauh dari kolom + kilau butir cahaya. Lembut, tidak memutihkan layar.
        if (uSwirl.y > 0.002) {
          float r0 = uSwirl.x, x = max(0.0, r - r0 * 0.98) / r0;
          // REVISI v65: aura biru terang di kaki LEBIH KUAT & lebar (seperti referensi), tetap biru (bukan putih)
          float halo = exp(-x * 1.9) * smoothstep(r0 * 0.96, r0 * 1.02, r);
          col += mix(vec3(0.16, 0.4, 1.0), vec3(0.5, 0.8, 1.0), exp(-x * 6.0)) * halo * 1.15 * uSwirl.y;
          col += vec3(0.1, 0.22, 0.85) * exp(-x * 0.7) * smoothstep(r0 * 0.96, r0 * 1.02, r) * 0.25 * uSwirl.y;
          float lr = log(max(r, 1.0) / r0);
          float s1 = ang * 4.0 + lr * 5.5 - uBt * 1.6;
          float s2 = ang * 7.0 - lr * 8.0 - uBt * 2.3 + 1.7;
          float w1 = pow(0.5 + 0.5 * sin(s1 + 0.6 * sin(lr * 9.0 + uBt)), 14.0);
          float w2 = pow(0.5 + 0.5 * sin(s2), 22.0);
          float win = smoothstep(r0 * 1.0, r0 * 1.25, r) * exp(-x * 1.1) * (1.0 - smoothstep(uR * 2.2, uR * 2.6, r));
          col += vec3(0.32, 0.66, 1.0) * w1 * win * 0.9 * uSwirl.y + vec3(0.7, 0.88, 1.0) * w2 * win * 0.55 * uSwirl.y;
          vec2 cell = floor(vec2(ang * 60.0, r / 6.0));
          float sp = h1(cell.x * 13.1 + cell.y * 7.7);
          float tw = max(0.0, sin(uBt * (4.0 + sp * 5.0) + sp * 40.0));
          vec2 fc = fract(vec2(ang * 60.0, r / 6.0)) - 0.5;
          col += vec3(0.6, 0.85, 1.0) * step(0.86, sp) * (1.0 - smoothstep(0.0, 0.32, length(fc))) * tw * win * 0.9 * uSwirl.y;
        }
        // angin cahaya: 120 garis pipih melesat keluar dari kaki kolom
        if (uWK > 0.002) {
          float sec = ang / 6.2831853 * 120.0, id = floor(sec);
          for (int j = -1; j <= 1; j++) {
            float i = id + float(j);
            float ii = mod(i + 120.0, 120.0);
            float ac = (i + 0.2 + 0.6 * h1(ii)) / 120.0 * 6.2831853;
            float sp = 0.35 + h1(ii + 11.0) * 0.35;
            float ph = fract(uBt * sp + h1(ii + 23.0));
            float rr = uR * (0.4 + 2.2 * ph);
            float len = uR * (0.12 + 0.18 * h1(ii + 37.0)) * (0.6 + 0.8 * ph);
            float wid = uR * (0.006 + 0.01 * h1(ii + 51.0));
            float da = ang - ac - ph * 0.35; da = atan(sin(da), cos(da)); // REVISI v63: angin melengkung (pusaran)
            vec2 q = vec2((r - rr) / (len * 0.5), (da * r) / (wid * 0.5));
            float gl = 1.0 - smoothstep(0.0, 1.0, length(q));
            float cidx = mod(ii, 3.0);
            vec3 c = cidx > 0.5 ? vec3(0.29, 0.61, 1.0) : (mod(ii, 2.0) > 0.5 ? vec3(0.75, 0.9, 1.0) : vec3(0.184, 0.42, 1.0));
            col += c * gl * gl * sin(ph * 3.14159) * 0.9 * uWK;
          }
        }
        float edge = 1.0 - smoothstep(uR * 2.55, uR * 2.72, r);
        // REVISI v62: tanah tepat di bawah/sekitar kaki kolom BERSIH dari cincin biru (yang ada hanya rok asap hitam);
        //  cincin radiasi baru menyala setelah melewati rok asap
        //  REVISI v63: tepat di bawah rok asap tetap bersih; di LUAR rok, aura & pusaran langsung menempel (tanpa jeda)
        edge *= uSwirl.x > 0.0 ? smoothstep(uSwirl.x * 0.97, uSwirl.x * 1.0, r) : 1.0;
        gl_FragColor = vec4(col * edge, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    fog: false,
  });
}
/** REVISI v57/v58 — AURA di kiri–kanan kolom (aditif tipis): v58 BIRU es-sian di dekat kolom → memudar ke
 *  biru kobalt pekat di langit. Tabung lebih lebar; hanya bagian di LUAR siluet kolom yang menyala. */
function columnAuraMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uK: { value: 0 }, uX0: { value: 0.62 }, uB: { value: 0.02 } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying vec2 vUv;
      void main(){
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uT; uniform float uK; uniform float uX0; uniform float uB; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
      void main(){
        float f = abs(dot(normalize(vN), normalize(vV)));
        float x = sqrt(max(0.0, 1.0 - f * f));               // jarak layar dari sumbu (0 tengah → 1 tepi aura)
        float g = smoothstep(1.0, uX0, x) * step(uX0 * 0.97, x); // hanya di luar siluet kolom
        float hy = vUv.y;
        // REVISI v58: aura BIRU MEGAH — biru es-sian di dekat kolom → biru elektrik → kobalt pekat di langit
        vec3 ice = vec3(0.5, 0.82, 1.0), elec = vec3(0.16, 0.48, 1.0), cob = vec3(0.05, 0.14, 0.75); // REVISI v64: biru lebih pekat & terang
        vec3 col = mix(ice, elec, smoothstep(0.0, 0.25, hy));
        col = mix(col, cob, smoothstep(0.25, 0.8, hy));
        float pul = 0.85 + 0.15 * sin(uT * 3.0 + hy * 20.0);
        float al = 1.9 * g * g * pul * (1.0 - smoothstep(0.65, 1.0, hy)) * smoothstep(uB * 0.35, uB, hy); // REVISI v60: kaki aura memudar → tidak membentuk "V" putih menutupi rok asap
        gl_FragColor = vec4(col * al, 1.0) * uK;
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    // REVISI v61: hanya SISI BELAKANG tabung aura → selalu di belakang kolom solid (tertutup depth kolom),
    //  jadi aura murni berpendar di KIRI–KANAN kolom seperti referensi, tidak lagi menimpa kaki kolom jadi "V" putih
    side: THREE.BackSide,
    fog: false,
  });
}
/** PILAR CAHAYA menembus langit: tabung aditif, terang di tengah (fresnel terbalik), garis arus naik bergolak */
function pillarMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uK: { value: 0 }, uW: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying vec2 vUv;
      void main(){
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uT; uniform float uK; uniform float uW; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
      void main(){
        float f = abs(dot(normalize(vN), normalize(vV)));
        float st = pow(0.5 + 0.5 * sin(vUv.x * 6.2831 * 9.0 + sin(vUv.y * 12.0 - uT * 6.0) * 1.5), 6.0);
        float st2 = pow(0.5 + 0.5 * sin(vUv.x * 6.2831 * 23.0 - uT * 3.0 + vUv.y * 30.0), 12.0);
        float up = pow(0.5 + 0.5 * sin(vUv.y * 40.0 - uT * 22.0), 4.0);
        float fade = smoothstep(0.0, 0.03, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
        // REVISI v55 — PALET HD: gradasi TINGGI (biru elektrik di kaki → safir → biru laut dalam di puncak),
        //  tepi gelap biru tua, inti putih HANYA di garis tengah tipis; badan lebih transparan supaya garis arus,
        //  petir & asap obsidian di belakangnya terlihat (tidak lagi blok putih kebiruan rata).
        float hy = clamp(vUv.y / 0.7, 0.0, 1.0);
        vec3 base = mix(vec3(0.2, 0.72, 1.0), vec3(0.08, 0.26, 1.0), smoothstep(0.0, 0.45, hy));
        base = mix(base, vec3(0.03, 0.08, 0.5), smoothstep(0.4, 1.0, hy));
        vec3 col = mix(base * 0.7, base, pow(f, 1.5));
        col = mix(col, vec3(0.02, 0.05, 0.35), (1.0 - f) * (1.0 - f) * 0.6 * (1.0 - uW)); // tepi biru tua
        col = mix(col, vec3(0.82, 0.93, 1.0), pow(f, 6.0) * (0.25 + 0.75 * uW));         // inti putih tipis
        col += vec3(0.25, 0.6, 1.0) * st2 * 0.6;                                             // kilau arus elektrik
        float al = (pow(f, 1.8) * 0.62 + st * 0.55 + st2 * 0.45 + up * 0.22 * f) * fade;
        gl_FragColor = vec4(col, clamp(al, 0.0, 1.0) * uK);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
}

type Inst = THREE.InstancedMesh;
export function createShadowFx() {
  const root = new THREE.Group();
  root.name = "shadow-fx";
  const o = new THREE.Object3D(),
    col = new THREE.Color(),
    v = new THREE.Vector3(),
    q = new THREE.Quaternion(),
    X1 = new THREE.Vector3(1, 0, 0),
    Y1 = new THREE.Vector3(0, 1, 0);
  const pools: Inst[] = [];
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, order = 5) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false;
    m.count = 0;
    m.renderOrder = order;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.setColorAt(0, col.set(0xffffff));
    root.add(m);
    pools.push(m);
    return m;
  };
  const put = (m: Inst, c: number, k = 1) => {
    if (m.count >= m.instanceMatrix.count || k <= 0.002) return;
    o.updateMatrix();
    const i = m.count++;
    m.setMatrixAt(i, o.matrix);
    col.set(c);
    if (k !== 1) col.multiplyScalar(k);
    m.setColorAt(i, col);
  };
  const glowTex = glowTexture(),
    smokeTex = smokeTexture(),
    crescTex = crescentTexture(),
    flameTex = flameTexture(),
    coronaTex = coronaTexture(),
    runeTex = runeTexture(1024),
    runeSm = runeTexture(256),
    circTex = circuitCircle(2048),
    circTile = circuitTile(1024);
  runeTex.wrapS = runeTex.wrapT = THREE.RepeatWrapping;
  const glow = inst(new THREE.PlaneGeometry(1, 1), additive(glowTex), 1600, 7);
  const flame = inst(
    new THREE.PlaneGeometry(1, 1).translate(0, 0.42, 0),
    additive(flameTex),
    420,
    7,
  );
  const smoke = inst(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: smokeTex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }),
    700,
    6,
  );
  const cresc = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), additive(crescTex), 96, 7);
  // badan sabit HITAM (blending normal) di bawah tepi emas/biru → bayangan pekat
  const crescDark = inst(
    new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: crescTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }),
    96,
    6,
  );
  const sigil = inst(new THREE.PlaneGeometry(1, 1), additive(runeSm), 80, 6);
  const floorSigil = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), additive(runeSm), 40, 5);
  const circSigil = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), additive(circTex), 60, 5);
  const beam = inst(
    new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, 0.5, 0),
    additive(glowTex, 0.9),
    220,
    6,
  );
  // REVISI v40: benang slime biru tipis (Q) — silinder 4 sisi, aditif terang
  const thread = inst(
    new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0),
    additive(null, 0.95),
    1800,
    6,
  );
  // REVISI v41: duri slime HITAM (C) — badan hitam melengkung + selubung biru (sisi belakang, aditif) = tepi aura biru
  const spikeGeo = (() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 14; i++) {
      const y = i / 14;
      pts.push(
        new THREE.Vector2(
          Math.max(0.002, Math.pow(1 - y, 1.25) * (1 + 0.14 * Math.sin(y * 15))),
          y,
        ),
      );
    }
    const g0 = new THREE.LatheGeometry(pts, 7);
    const pa = g0.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) {
      const y = pa.getY(i);
      pa.setX(i, pa.getX(i) + 0.22 * y * y);
    }
    g0.computeVertexNormals();
    return g0;
  })();
  const spike = inst(
    spikeGeo,
    new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }),
    220,
    5,
  );
  const spikeRim = inst(
    spikeGeo,
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.BackSide,
      fog: false,
    }),
    220,
    4,
  );
  // darah: tetes (bola kecil, blending normal) + genangan di tanah
  // REVISI v49: tetes darah HD — bola halus (bukan ikosahedron bersudut) yang diregangkan searah lajunya (tetes lonjong)
  const drop = inst(
    new THREE.SphereGeometry(1, 12, 9),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
    520,
    6,
  );
  const splat = inst(
    new THREE.CircleGeometry(1, 12).rotateX(-PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: smokeTex,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
    900,
    5,
  );
  // REVISI v47: genangan darah BASAH bertepi tegas (tanpa tekstur kabut) — inti genangan & cipratan memanjang
  const splatH = inst(
    new THREE.CircleGeometry(1, 22).rotateX(-PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    700,
    5,
  );
  // REVISI v49: decal cipratan darah HD (512², tepi tegas, bercak satelit & garis semprot + kilau basah) — setara
  //  noda darah HD Firman mode biasa; menggantikan lingkaran bertekstur kabut yang buram
  const bloodDecal = inst(
    new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: bloodSplatTexture(),
      transparent: true,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
    160,
    5,
  );
  // cincin simpul ikatan benang di tubuh musuh
  const ring = inst(new THREE.TorusGeometry(1, 0.03, 4, 32), additive(null, 1), 90, 6);
  // REVISI v47: cincin cahaya TIPIS untuk ledakan raksasa (cincin biasa berskala 800 m jadi pita putih setebal 24 m)
  const thinRing = inst(new THREE.TorusGeometry(1, 0.0045, 3, 128), additive(null, 1), 48, 6);
  const link = inst(
    new THREE.TorusGeometry(0.16, 0.045, 6, 12).scale(1.5, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }),
    1600,
    5,
  );

  // ---------------- ULTIMATE (mesh tunggal, raksasa) — REVISI v43
  const R = FIRMAN_SHADOW.ult.r;
  const domeMat = domeMaterial(runeTex);
  // REVISI v48: kubah diperpanjang sedikit DI BAWAH khatulistiwa (rok terkubur ke tanah) → kaki barier selalu menempel
  //  ke tanah walau permukaan kota naik-turun (dulu tepi bawah tampak mengambang). Bentuk barier tidak berubah.
  const DOME_SKIRT = 0.2;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 52, 0, TAU, 0, PI / 2 + DOME_SKIRT),
    domeMat,
  );
  dome.frustumCulled = false;
  dome.renderOrder = 4;
  root.add(dome);
  // lapisan kedua sedikit lebih besar: kilau tepi ungu tipis (memberi ketebalan kristal)
  const domeMat2 = domeMaterial(runeTex);
  domeMat2.uniforms["uCol"]!.value.set(0x1546e0); // REVISI v57: lapis kedua biru (dulu ungu)
  domeMat2.uniforms["uCol3"]!.value.set(0xa8dcff);
  const dome2 = new THREE.Mesh(
    new THREE.SphereGeometry(1, 64, 36, 0, TAU, 0, PI / 2 + DOME_SKIRT),
    domeMat2,
  );
  dome2.frustumCulled = false;
  dome2.renderOrder = 4;
  root.add(dome2);
  const floorMat = floorMaterial(runeTex);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 160).rotateX(-PI / 2), floorMat);
  floor.frustumCulled = false;
  floor.renderOrder = 3;
  root.add(floor);
  // lingkaran sihir kecil berputar tepat di bawah kaki Shadow (pusat semua corak)
  const floor2 = new THREE.Mesh(
    new THREE.CircleGeometry(1, 96).rotateX(-PI / 2),
    additive(circTex, 1),
  );
  floor2.frustumCulled = false;
  floor2.renderOrder = 5;
  root.add(floor2);
  // cincin mantra yang naik menyusuri dinding kubah
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1, 0.0022, 6, 200), additive(null, 1));
  halo.frustumCulled = false;
  root.add(halo);
  const halo2 = new THREE.Mesh(new THREE.TorusGeometry(1, 0.0016, 6, 200), additive(null, 1));
  halo2.frustumCulled = false;
  root.add(halo2);
  // GERHANA BULAN BIRU: cakram hitam + korona biru + bingkai biru berlapis
  const eclipse = new THREE.Group();
  eclipse.frustumCulled = false;
  root.add(eclipse);
  const corona = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), additive(coronaTex, 1));
  corona.renderOrder = 3;
  corona.scale.setScalar(3.2);
  eclipse.add(corona);
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, 64),
    new THREE.MeshBasicMaterial({
      color: 0x02030a,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      fog: false,
    }),
  );
  disc.renderOrder = 4;
  eclipse.add(disc);
  const rimGold = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.53, 96), additive(null, 1));
  rimGold.renderOrder = 5;
  eclipse.add(rimGold);
  const rimGold2 = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.628, 96), additive(null, 1));
  rimGold2.renderOrder = 5;
  eclipse.add(rimGold2);
  const rimRune = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.82, 96), additive(runeTex, 1));
  rimRune.renderOrder = 5;
  eclipse.add(rimRune);
  for (const m of eclipse.children) m.frustumCulled = false;
  // PLASMA ATOM: bola luar bergolak + bola dalam (inti) — memenuhi kurungan barier
  const fireMat = fireMaterial();
  const fire = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), fireMat);
  fire.frustumCulled = false;
  fire.renderOrder = 8;
  root.add(fire);
  const fire2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), fireMaterial());
  fire2.frustumCulled = false;
  fire2.renderOrder = 8;
  root.add(fire2);
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1, 2),
    new THREE.MeshBasicMaterial({
      color: WHITE,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  core.frustumCulled = false;
  core.renderOrder = 9;
  root.add(core);
  // PILAR CAHAYA menembus langit (dua lapis: lebar lembut + inti tipis menyilaukan)
  const pillarMat = pillarMaterial();
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1, 72, 1, true).translate(0, 0.5, 0),
    pillarMat,
  );
  pillar.frustumCulled = false;
  pillar.renderOrder = 9;
  root.add(pillar);
  const pillar2 = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1, 48, 1, true).translate(0, 0.5, 0),
    pillarMaterial(),
  );
  pillar2.frustumCulled = false;
  pillar2.renderOrder = 9;
  root.add(pillar2);
  // REVISI v56 — KOLOM ATOMIC tunggal (1 lapis, FrontSide → tidak ada dinding belakang yang menumpuk)
  const colMat = atomicColumnMaterial();
  const column = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1, 96, 1, true).translate(0, 0.5, 0),
    colMat,
  );
  column.frustumCulled = false;
  column.renderOrder = 9;
  root.add(column);
  // REVISI v57: aura neon ungu-pink di kiri–kanan kolom (aditif, digambar sesudah kolom solid)
  const auraMat = columnAuraMaterial();
  const columnAura = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1, 48, 1, true).translate(0, 0.5, 0),
    auraMat,
  );
  columnAura.frustumCulled = false;
  columnAura.renderOrder = 11;
  root.add(columnAura);
  // REVISI v60/v62: rok asap HITAM PEKAT bergerigi di kaki kolom (pita kerucut: bawah lebar → atas menempel kolom)
  const rokMat = atomicSkirtMaterial();
  const atomRok = new THREE.Mesh(
    // REVISI v63: atas = dinding kolom (r 1,0), bawah melebar ke tanah (r 1,16) → asap menempel kolom tanpa celah
    new THREE.CylinderGeometry(1.0, 1.16, 1, 200, 4, true).translate(0, 0.5, 0),
    rokMat,
  );
  atomRok.frustumCulled = false;
  atomRok.renderOrder = 10;
  root.add(atomRok);
  // REVISI v64: pendar biru & gumpalan asap 3D yang digambar SETELAH kolom (kolom menulis depth → efek yang
  //  dulu berada di balik dinding kolom tertutup). glowTop = cahaya di depan kaki/tengah kolom; smokeTop = asap
  //  bergumpal bervolume yang menutupi kaki kolom (menempel, bukan pita tipis terpisah)
  const glowTop = inst(new THREE.PlaneGeometry(1, 1), additive(glowTex), 90, 12);
  const smokeTop = inst(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, map: smokeTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    260,
    13,
  );
  // REVISI v52 — AWAN JAMUR DIHAPUS (tanpa capTop/capRing/stem/atomRok). Ledakan kini PILAR LURUS KE ATAS ala
  //  "I Am Atomic" + RADIASI BERGELOMBANG di tanah: 4 cincin energi biru-ungu (instanced, 1 draw call per lapis)
  // REVISI v58: 6 cincin radiasi BIRU megah (biru elektrik + garis inti putih-es + pinggir sian) menyapu JAUH
  //  melewati tepi barier, ditambah ANGIN CAHAYA TANAH: garis-garis cahaya pipih di tanah melesat keluar dari kaki kolom
  const shock = new THREE.Mesh(
    new THREE.RingGeometry(0.86, 1, 96).rotateX(-PI / 2),
    additive(glowTex, 1),
  );
  shock.frustumCulled = false;
  root.add(shock);
  // REVISI v59: piringan efek tanah yang menempel medan (tinggi dihitung bertahap selama barier terbentuk)
  const GNA = 180,
    GNR = 100,
    GRM = R * 2.75;
  const gfMat = groundFxMaterial();
  gfMat.uniforms["uR"]!.value = R;
  const gfGeo = new THREE.BufferGeometry();
  {
    const pos = new Float32Array((GNR + 1) * GNA * 3),
      idx: number[] = [];
    for (let j = 0; j <= GNR; j++)
      for (let i = 0; i < GNA; i++) {
        const a = (i / GNA) * TAU,
          rr = GRM * Math.pow(j / GNR, 1.15),
          k = (j * GNA + i) * 3;
        pos[k] = Math.cos(a) * rr;
        pos[k + 2] = Math.sin(a) * rr;
      }
    for (let j = 0; j < GNR; j++)
      for (let i = 0; i < GNA; i++) {
        const a0 = j * GNA + i,
          a1 = j * GNA + ((i + 1) % GNA),
          b0 = a0 + GNA,
          b1 = a1 + GNA;
        idx.push(a0, b0, a1, a1, b0, b1);
      }
    gfGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    gfGeo.setIndex(idx);
  }
  const groundFx = new THREE.Mesh(gfGeo, gfMat);
  groundFx.frustumCulled = false;
  groundFx.renderOrder = 6;
  root.add(groundFx);
  /** tinggi medan piringan: dihitung baris demi baris (±2 baris/frame) → tidak ada frame berat */
  const gfState = { x: NaN, z: NaN, row: 0 };
  const gfBuild = (cx: number, cz: number, gy: number, rows: number) => {
    if (gfState.x !== cx || gfState.z !== cz) {
      gfState.x = cx;
      gfState.z = cz;
      gfState.row = 0;
    }
    if (gfState.row > GNR) return;
    const pa = gfGeo.attributes["position"] as THREE.BufferAttribute,
      arr = pa.array as Float32Array;
    const end = Math.min(GNR, gfState.row + rows - 1);
    for (let j = gfState.row; j <= end; j++)
      for (let i = 0; i < GNA; i++) {
        const k = (j * GNA + i) * 3,
          x = arr[k]!,
          z = arr[k + 2]!;
        let h = gy;
        try {
          h = urukSurfaceY(cx + x, cz + z);
        } catch {
          /* di luar peta: datar */
        }
        // sedikit di atas pasir; di dekat kaki Shadow (kota bertingkat) tidak di bawah lantai pijakan
        arr[k + 1] = Math.max(h, j / GNR < 0.06 ? gy - 0.15 : -50) + 2.2 - gy;
      }
    gfState.row = end + 1;
    pa.needsUpdate = true;
  };
  const shock2 = new THREE.Mesh(
    new THREE.RingGeometry(0.93, 1, 96).rotateX(-PI / 2),
    additive(null, 1),
  );
  shock2.frustumCulled = false;
  root.add(shock2);
  // cincin kejut VERTIKAL (mahkota) di sekeliling pilar, mengembang di udara
  const crown = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.03, 6, 72).rotateX(PI / 2),
    additive(null, 1),
  );
  crown.frustumCulled = false;
  root.add(crown);
  const scorch = new THREE.Mesh(
    new THREE.CircleGeometry(1, 64).rotateX(-PI / 2),
    additive(runeTex, 1),
  );
  scorch.frustumCulled = false;
  root.add(scorch);
  const flash = new THREE.Mesh(
    new THREE.SphereGeometry(1, 16, 8),
    new THREE.MeshBasicMaterial({
      color: WHITE,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.BackSide,
      fog: false,
    }),
  );
  flash.frustumCulled = false;
  root.add(flash);
  // PECAHAN KRISTAL barier (instanced, aditif) — terlempar keluar saat kurungan pecah
  const shardGeo = new THREE.BufferGeometry();
  shardGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute([0, 0.6, 0, -0.35, -0.4, 0, 0.42, -0.3, 0], 3),
  );
  shardGeo.computeVertexNormals();
  const shard = inst(shardGeo, additive(null, 1), 260, 8);
  const big: THREE.Object3D[] = [
    dome,
    dome2,
    floor,
    floor2,
    halo,
    halo2,
    eclipse,
    fire,
    fire2,
    core,
    pillar,
    pillar2,
    column,
    atomRok,
    columnAura,
    shock,
    shock2,
    groundFx,
    crown,
    scorch,
    flash,
  ];
  const spikeOn = (S: NonNullable<Game["firman"]["shadow"]>) => !!S.spikes;
  const hideBig = () => big.forEach((m) => (m.visible = false));
  hideBig();
  const tint = (m: THREE.Mesh, c: number, k: number) =>
    (m.material as THREE.MeshBasicMaterial).color.set(c).multiplyScalar(Math.max(0, k));
  const fireK = (m: THREE.Mesh, t: number, k: number) => {
    const u = (m.material as THREE.ShaderMaterial).uniforms;
    u["uT"]!.value = t;
    u["uK"]!.value = k;
  };

  const cam = new THREE.Vector3(),
    camQ = new THREE.Quaternion();
  // REVISI v47: riwayat lintasan terbang Shadow (jejak kabut halus)
  /** billboard menghadap kamera */
  const bb = (x: number, y: number, z: number, s: number, sy = s) => {
    o.position.set(x, y, z);
    o.quaternion.copy(camQ);
    o.scale.set(s, sy, 1);
  };
  /** lidah api tegak menghadap kamera (hanya berputar di sumbu Y) */
  const fl = (x: number, y: number, z: number, w: number, h: number) => {
    o.position.set(x, y, z);
    o.rotation.set(0, Math.atan2(cam.x - x, cam.z - z), 0);
    o.scale.set(w, h, 1);
  };
  /** rantai lurus dari a ke b (mata rantai berselang emas/biru bila c2 diisi) */
  const chain = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    c: number,
    k: number,
    wob = 0,
    t = 0,
    c2 = -1,
  ) => {
    const dx = bx - ax,
      dy = by - ay,
      dz = bz - az,
      L = Math.hypot(dx, dy, dz) || 1;
    const n = Math.min(60, Math.ceil(L / 0.36));
    v.set(dx / L, dy / L, dz / L);
    q.setFromUnitVectors(X1, v);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        sw = Math.sin(u * PI) * wob * Math.sin(t * 7 + i * 0.5);
      o.position.set(ax + dx * u, ay + dy * u + sw, az + dz * u);
      o.quaternion.copy(q);
      if (i & 1) o.rotateX(PI / 2);
      o.scale.setScalar(1);
      put(link, c2 >= 0 && i % 2 ? c2 : i % 5 === 0 ? AZL : c, k);
    }
  };
  /** sabit tebasan DI DEPAN arah hadap (yaw). sw = arah sapuan (±1), tilt = kemiringan diagonal. */
  const crescent = (
    x: number,
    y: number,
    z: number,
    yaw: number,
    r: number,
    tilt: number,
    sw: number,
    cEdge: number,
    k: number,
    dark = 1,
  ) => {
    o.position.set(x, y, z);
    // FIX v39: bidang sabit menonjol ke +X lokal → rotasi (yaw − 90°) membuat lengkungnya tepat di DEPAN tubuh
    o.rotation.set(0, yaw - PI / 2, 0);
    o.rotateX(tilt);
    o.scale.set(r * 2, 1, r * 2 * sw);
    if (dark > 0) put(crescDark, VOID, k * dark);
    o.scale.multiplyScalar(1.05);
    put(cresc, cEdge, k * 1.25);
  };

  // REVISI v50 — AWAN JAMUR MEMUDAR MULUS: dulu jamur langsung hilang (hideBig) saat skill selesai — tepat ketika
  //  kamera mulai kembali ke Shadow → terasa "ceket". Kini ledakan terakhir disimpan & terus dianimasikan LINGER dtk
  //  lagi sambil memudar halus selama kamera kembali.
  const LINGER = 1.8;
  let lastAtom: { t: number; x: number; z: number; y: number } | null = null,
    lastAtomAt = -1;
  function update(g: Game, t: number, camera: THREE.Camera) {
    for (const m of pools) m.count = 0;
    const S = g.firman?.shadow;
    const lingerOn = !!lastAtom && !S?.atomic && t - lastAtomAt < LINGER && t >= lastAtomAt;
    if (
      !S ||
      (!S.on &&
        !S.atomic &&
        !lingerOn &&
        !S.threads &&
        !spikeOn(S) &&
        !S.tele.length &&
        !S.slashes.length &&
        !S.blood.length &&
        !S.gaze.length)
    ) {
      hideBig();
      for (const m of pools) m.instanceMatrix.needsUpdate = true;
      return;
    }
    camera.getWorldPosition(cam);
    camera.getWorldQuaternion(camQ);
    const p = g.p,
      me = g.active === FIRMAN_HERO,
      py = p.y,
      od = S.on && S.odT > 0 ? 1 : 0;
    // ---------------- aura tubuh: kabut HITAM pekat + API BIRU di ujung jubah + sigil biru di kaki
    if (S.on && me) {
      const mk = sstep(0, FIRMAN_SHADOW.morph, S.morph);
      // REVISI v41: AURA BAYANGAN lebih pekat & bergulung, tapi digeser ke BELAKANG tubuh (menjauhi kamera) → tidak menutupi model
      let bx = p.x - cam.x,
        bz = p.z - cam.z;
      const bl = Math.hypot(bx, bz) || 1;
      bx /= bl;
      bz /= bl;
      const lx = bz,
        lz = -bx;
      const nS = 16 + od * 12;
      for (let i = 0; i < nS; i++) {
        const u = (t * (0.42 + od * 0.25) + i * 0.137) % 1,
          sd = Math.sin(hash(i) * TAU + t * 0.6),
          rr = 0.3 + 0.3 * hash(i + 1) + u * 0.55;
        // REVISI v47: dulu gumpalan 0,6–1,5 m pekat → tampak seperti AWAN HITAM besar menggantung di belakang kepala.
        //  Kini kabut tipis & ramping menempel di punggung, puncaknya tidak melewati kepala jauh.
        bb(
          p.x + bx * (0.4 + u * 0.3) + lx * sd * rr * 0.7,
          py + 0.2 + u * (2.0 + od * 0.6),
          p.z + bz * (0.4 + u * 0.3) + lz * sd * rr * 0.7,
          (0.35 + u * 0.4) * (1 + od * 0.3),
          (0.5 + u * 0.55) * (1 + od * 0.3),
        );
        put(smoke, VOID, (0.3 + od * 0.15) * mk * Math.sin(u * PI) * (1 - u * 0.35));
      }
      // REVISI v49: saat TERBANG sulur bahu & lidah api kaki tidak digambar (terbaca seperti "ekor" yang menjuntai)
      const gnd = S.air ? 0 : 1;
      // sulur bayangan tipis dari bahu & punggung, mengalir naik ke belakang
      for (let i = 0; i < 12 * gnd; i++) {
        const u = (t * 0.85 + i / 12) % 1,
          sd = i % 2 ? 1 : -1,
          w = Math.sin(t * 3 + i) * 0.12;
        bb(
          p.x + bx * (0.3 + u * 0.7) + lx * sd * (0.3 + w),
          py + 1.35 + u * 1.5,
          p.z + bz * (0.3 + u * 0.7) + lz * sd * (0.3 + w),
          0.32 - u * 0.18,
        );
        put(smoke, VOID, 0.7 * mk * (1 - u));
      }
      // pendar biru lembut di balik tubuh (siluet menyala, bukan kabut di depan)
      bb(p.x + bx * 0.6, py + 1.2, p.z + bz * 0.6, 2.4 + od * 0.8, 3.0 + od);
      put(glow, AZD, (0.35 + od * 0.2) * mk);
      // lidah api biru menjilat dari ujung jubah — makin besar & pekat saat Sovereign (T)
      const nF = (12 + od * 10) * gnd;
      for (let i = 0; i < nF; i++) {
        const ph = (t * 1.6 + hash(i) * 5) % 1,
          a = (i / nF) * TAU + Math.sin(t * 0.7 + i) * 0.3;
        const rr = 0.42 + hash(i + 4) * 0.2;
        fl(
          p.x + Math.cos(a) * rr,
          py + 0.02 + ph * 0.25,
          p.z + Math.sin(a) * rr,
          (0.2 + hash(i + 2) * 0.12) * (1 - ph * 0.5) * (1 + od * 0.5),
          (0.45 + hash(i + 7) * 0.3) * (1 - ph * 0.4) * (1 + od * 0.9),
        );
        put(flame, i % 4 ? AZ : AZL, mk * 0.85 * Math.sin((1 - ph) * PI * 0.9 + 0.1));
      }
      for (let i = 0; i < 14; i++) {
        const ph = (t * 0.9 + hash(i) * 7) % 1,
          a = hash(i + 3) * TAU + t * 0.4;
        bb(
          p.x + Math.cos(a) * (0.4 + hash(i + 9) * 0.5),
          py + 0.1 + ph * 2.6,
          p.z + Math.sin(a) * (0.4 + hash(i + 9) * 0.5),
          0.14 * (1 - ph),
        );
        put(glow, i % 3 ? AZ : AZL, mk);
      }
      o.position.set(p.x, py + 0.04, p.z);
      o.rotation.set(0, t * 0.5, 0);
      o.scale.setScalar(2.6 * mk * (1 + od * 0.5));
      put(floorSigil, AZ, 0.55);
      if (od) {
        // Sovereign: pusaran bayangan berlapis + nyala biru dingin di sekeliling tubuh
        o.position.set(p.x, py + 0.05, p.z);
        o.rotation.set(0, -t * 0.8, 0);
        o.scale.setScalar(5.2);
        put(floorSigil, AZD, 0.5);
        // REVISI v47 — AURA SOVEREIGN DIPERBAIKI: dulu 12 gumpalan asap hitam pekat yang tiba-tiba "lompat" kembali
        //  ke bawah tiap putaran (tanpa fade) + bola cahaya besar datar. Kini berlapis & mengalir:
        //  (1) pusaran asap hitam spiral naik yang muncul & memudar halus sepanjang tingginya,
        //  (2) lidah api biru tipis menjilat naik dekat tubuh, (3) percik bara biru kecil melayang,
        //  (4) pendar biru tua lembut berdenyut di badan + cincin riak di lantai.
        for (let i = 0; i < 16; i++) {
          const u = (t * 0.7 + i / 16) % 1,
            a = (i / 16) * TAU + t * 1.4 + u * 2.2,
            r = (1.15 - u * 0.45) * (1 + Math.sin(t * 2.6 + i) * 0.08);
          bb(
            p.x + Math.cos(a) * r,
            py + 0.15 + u * 2.5,
            p.z + Math.sin(a) * r,
            0.62 * (1 - u * 0.5),
            0.75 + 0.5 * u,
          );
          put(smoke, VOID, 0.6 * Math.sin(u * PI));
        }
        for (let i = 0; i < 10; i++) {
          const u = (t * 1.25 + i / 10) % 1,
            a = (i / 10) * TAU - t * 0.9,
            r = 0.45 + 0.08 * Math.sin(t * 5 + i * 2);
          bb(
            p.x + Math.cos(a) * r,
            py + 0.2 + u * 2.0,
            p.z + Math.sin(a) * r,
            0.16 * (1 - u) + 0.05,
            0.5 * (1 - u) + 0.15,
          );
          put(glow, i % 3 ? AZ : AZL, 0.85 * Math.sin(u * PI) * (1 - u * 0.4));
        }
        for (let i = 0; i < 10; i++) {
          const u = (t * 0.45 + hash(i + 91)) % 1,
            a = hash(i + 93) * TAU + t * 0.3;
          bb(
            p.x + Math.cos(a) * (0.6 + u * 0.9),
            py + 0.3 + u * 3.0,
            p.z + Math.sin(a) * (0.6 + u * 0.9),
            0.07,
          );
          put(glow, AZL, 0.9 * Math.sin(u * PI));
        }
        const pul = 0.32 + 0.1 * Math.sin(t * 3.2);
        bb(p.x, py + 1.05, p.z, 2.2, 3.0);
        put(glow, AZD, pul);
        const rip = (t * 0.8) % 1;
        o.position.set(p.x, py + 0.06, p.z);
        o.rotation.set(0, t * 0.3, 0);
        o.scale.setScalar(2 + rip * 4.5);
        put(floorSigil, AZL, 0.35 * (1 - rip));
      }
      // REVISI v45 — TRANSISI BERUBAH WUJUD: genangan SLIME HITAM meluas dari bawah kaki → sulur slime hitam bertepi
      //  biru merambat naik melilit tubuh → sulur & kabut tersedot MENYATU ke tubuh (model berganti saat ini) →
      //  denyut cahaya biru + gelombang aura dari kaki. (dulu: hanya pilar cahaya + kabut melingkar)
      const MM = FIRMAN_SHADOW.morph;
      if (S.morph < MM + 0.5) {
        const m = S.morph,
          gy0 = py + 0.03,
          pool = sstep(0, 0.28, m) * (1 - sstep(MM - 0.1, MM + 0.5, m)),
          suck = sstep(0.42, 0.72, m),
          fadeAll = 1 - sstep(MM, MM + 0.5, m);
        // genangan slime + sigil biru di tepinya
        o.position.set(p.x, gy0, p.z);
        o.rotation.set(0, m * 0.8, 0);
        o.scale.setScalar(3.4 * pool * (1 - suck * 0.55));
        put(splat, VOID, 0.95 * pool);
        o.position.set(p.x, gy0 + 0.02, p.z);
        o.rotation.set(0, -m * 1.6, 0);
        o.scale.setScalar(4.2 * pool * (1 - suck * 0.4));
        put(floorSigil, AZ, 0.8 * pool);
        // gelembung slime meletup di permukaan genangan
        for (let i = 0; i < 14; i++) {
          const a = hash(i + 31) * TAU,
            rr = Math.sqrt(hash(i + 37)) * 1.5 * pool * (1 - suck * 0.6),
            u = (m * 2.6 + hash(i + 41)) % 1;
          bb(p.x + Math.cos(a) * rr, gy0 + u * 0.35, p.z + Math.sin(a) * rr, 0.16 * (1 - u) + 0.04);
          put(glow, i % 3 ? AZ : AZL, 0.8 * pool * (1 - u));
        }
        // sulur slime hitam bertepi biru: tumbuh dari tepi genangan, condong & melilit ke tubuh, lalu tersedot masuk
        for (let i = 0; i < 12; i++) {
          const st = 0.06 + hash(i + 51) * 0.14,
            e = sstep(st, st + 0.22, m) * (1 - suck);
          if (e <= 0.02) continue;
          const a = (i / 12) * TAU + m * (1.6 + suck * 3) + hash(i + 53) * 0.4,
            rr = (1.15 + hash(i + 55) * 0.35) * (1 - suck * 0.85),
            sx = p.x + Math.cos(a) * rr,
            sz = p.z + Math.sin(a) * rr;
          const H = (1.1 + hash(i + 57) * 0.9) * e,
            W = 0.16 + hash(i + 59) * 0.1,
            lean = 0.5 + suck * 0.6;
          v.set(
            -Math.cos(a) * lean + Math.sin(a) * 0.25,
            1,
            -Math.sin(a) * lean - Math.cos(a) * 0.25,
          ).normalize();
          q.setFromUnitVectors(Y1, v);
          o.position.set(sx, gy0 - 0.05, sz);
          o.quaternion.copy(q);
          o.rotateY(a);
          o.scale.set(W, H, W);
          put(spike, 0x05060d, 1);
          o.scale.set(W * 1.22, H * 1.04, W * 1.22);
          put(spikeRim, i % 3 ? AZ : AZL, (0.65 + 0.3 * Math.sin(t * 9 + i)) * e);
        }
        // tetes & kabut slime berputar spiral, tersedot ke dada
        for (let i = 0; i < 26; i++) {
          const c0 = sstep(0.1 + hash(i + 61) * 0.2, 0.7, m),
            a = hash(i + 63) * TAU + m * 5 + c0 * 4,
            rr = (1.4 + hash(i + 65) * 0.5) * (1 - c0) + 0.12,
            y = gy0 + 0.15 + c0 * (0.9 + hash(i + 67) * 0.6);
          bb(
            p.x + Math.cos(a) * rr,
            y,
            p.z + Math.sin(a) * rr,
            (0.55 + hash(i + 69) * 0.4) * (1 - c0 * 0.6),
          );
          put(smoke, VOID, 0.85 * fadeAll * (m < 0.08 ? m / 0.08 : 1) * (1 - sstep(0.62, 0.8, m)));
          if (i % 3 === 0) {
            bb(p.x + Math.cos(a) * rr, y, p.z + Math.sin(a) * rr, 0.12);
            put(glow, AZL, 0.9 * (1 - sstep(0.6, 0.78, m)));
          }
        }
        // saat menyatu: denyut cahaya biru di tubuh + gelombang aura melingkar dari kaki
        const pulse = sstep(0.5, 0.62, m) * (1 - sstep(0.62, 1.05, m));
        if (pulse > 0.01) {
          bb(p.x, py + 1.05, p.z, 2.8 + pulse * 1.2, 3.6 + pulse * 1.4);
          put(glow, AZ, 0.75 * pulse);
          bb(p.x, py + 1.1, p.z, 1.2, 2.2);
          put(glow, WHITE, 0.55 * pulse);
        }
        const ringK = sstep(0.55, 1.15, m);
        if (ringK > 0 && ringK < 1) {
          o.position.set(p.x, gy0 + 0.04, p.z);
          o.rotation.set(0, m * 2, 0);
          o.scale.setScalar(2 + ringK * 7);
          put(floorSigil, AZL, 0.85 * (1 - ringK));
          for (let i = 0; i < 18; i++) {
            const a = (i / 18) * TAU + m;
            bb(
              p.x + Math.cos(a) * (1 + ringK * 3.4),
              gy0 + 0.25,
              p.z + Math.sin(a) * (1 + ringK * 3.4),
              0.9,
            );
            put(smoke, VOID, 0.55 * (1 - ringK));
          }
        }
        // berkas aura tipis naik dari kaki (lebih halus dari pilar lama)
        o.position.set(p.x, py, p.z);
        o.rotation.set(0, 0, 0);
        o.scale.set(0.75 + suck * 0.3, 4.5 * sstep(0.3, 0.6, m), 0.75 + suck * 0.3);
        put(beam, AZ, 0.55 * pulse + 0.2 * suck * fadeAll);
      }
      // terbang: jejak kabut di bawah kaki — REVISI v47: dulu 5 gumpalan hitam besar bertumpuk tegak di bawah lingkaran
      //  yang posisinya diacak ULANG tiap frame (hash(i + t)) → tampak seperti ekor hitam bergetar/berkedip. Kini:
      //  (1) jejak lembut mengikuti LINTASAN terbang (riwayat posisi), mengecil & memudar halus, bertepi biru;
      //  (2) beberapa sulur tipis menjuntai di bawah lingkaran, mengalir turun & bergoyang pelan (tetap "berjalan").
      // REVISI v49: aura "ekor" saat terbang (jejak kabut lintasan + sulur menjuntai) DIHAPUS sesuai permintaan —
      //  terbang kini bersih, hanya aura tubuh biasa. Riwayat lintasan tidak lagi dihitung.
      // Dual Gaze: kilat kedua mata BIRU saat serangan ke-4
      if (S.gazeT >= 0) {
        const k = 1 - clamp01(S.gazeT / 0.8),
          rx = Math.cos(p.yaw),
          rz = -Math.sin(p.yaw),
          hy = py + 1.62;
        const fx = Math.sin(p.yaw) * 0.18,
          fz = Math.cos(p.yaw) * 0.18;
        for (const sd of [-1, 1]) {
          bb(p.x + fx + sd * rx * 0.06, hy, p.z + fz + sd * rz * 0.06, 0.8 * k + 0.18);
          put(glow, AZL, k * 1.3);
        }
      }
    }
    // ---------------- tebasan: sabit HITAM PEKAT bertepi biru DI DEPAN tubuh
    for (const s of S.slashes) {
      const life =
          s.k === 3
            ? 0.4
            : s.k === 4
              ? 0.5
              : s.k === 5
                ? 0.28
                : s.k >= 20
                  ? 0.46
                  : s.k >= 10
                    ? 0.38
                    : 0.32,
        u = clamp01(s.t / life);
      if (u >= 1) continue;
      // REVISI v49: muncul mulus (bukan langsung penuh di frame pertama) lalu memudar halus → tebasan tidak "kedip"
      const k = sstep(0, 0.07, u) * Math.pow(1 - u, 1.6);
      const fx = Math.sin(s.yaw),
        fz = Math.cos(s.yaw);
      if (s.k === 5) {
        // R: tusukan bayangan — garis tajam lurus ke depan (inti putih-biru, selubung hitam) + kilat di ujung
        const L = s.r * (0.5 + 0.5 * sstep(0, 0.25, u));
        v.set(fx, 0, fz);
        q.setFromUnitVectors(Y1, v);
        o.position.set(s.x + fx * 0.4, s.y, s.z + fz * 0.4);
        o.quaternion.copy(q);
        o.scale.set(0.05, L, 0.05);
        put(beam, WHITE, k * 1.4);
        o.scale.set(0.16, L * 0.95, 0.16);
        put(beam, AZ, k);
        for (let i = 0; i < 6; i++) {
          bb(s.x + fx * (0.6 + (i / 6) * L), s.y, s.z + fz * (0.6 + (i / 6) * L), 0.5, 0.35);
          put(smoke, VOID, k * 0.6);
        }
        bb(s.x + fx * (L + 0.4), s.y, s.z + fz * (L + 0.4), 1.4 * k + 0.3);
        put(glow, AZL, k * 1.2);
        continue;
      }
      if (s.k === 4) {
        // E: tebas punggung — dua sabit diagonal besar hitam berpinggir biru menyilang
        crescent(s.x + fx * 0.4, s.y, s.z + fz * 0.4, s.yaw, 2.8, 0.95, 1, AZL, k, 1.1);
        crescent(s.x + fx * 0.4, s.y + 0.05, s.z + fz * 0.4, s.yaw, 2.5, -0.7, -1, AZ, k * 0.85, 1);
        continue;
      }
      if (s.k >= 10) {
        // REVISI v48: 10–17 = 8 jurus PEDANG serangan dasar · 20–29 = 10 jurus SABIT BESAR (T Sovereign)
        const scy = s.k >= 20,
          m = s.k - (scy ? 20 : 10);
        const tilts = scy
          ? [0.85, 0.05, 0.02, -1.1, 0, 0.3, 0.08, 1.2, 0, 1.45]
          : [-0.75, 0.6, 0.05, 0.08, 0, -1.0, 0.1, 1.3];
        const sw = (scy ? m === 1 : m % 2 === 1) ? -1 : 1,
          // REVISI v49: sabit jauh LEBIH LUAS (1,05 → 1,3; hujaman 1,25 → 1,55)
          rr = s.r * (scy ? (m === 9 ? 1.55 : 1.3) : m === 7 ? 1.05 : 0.85);
        const ax = me && u < 0.6 ? p.x : s.x,
          az = me && u < 0.6 ? p.z : s.z,
          ay = me && u < 0.6 ? py + 1.1 : s.y;
        const sweep = (u - 0.3) * 0.6 * sw;
        if (scy && (m === 2 || m === 4 || m === 8)) {
          // putaran sabit: cincin bulan sabit penuh (rendah untuk sabetan kaki, ganda untuk 720°)
          const n = m === 8 ? 6 : 4,
            yy = m === 2 ? -0.75 : -0.2;
          for (let j = 0; j < n; j++)
            crescent(
              ax,
              ay + yy + (m === 8 ? (j % 2) * 0.35 : 0),
              az,
              s.yaw + (j * TAU) / n + u * (m === 8 ? 5 : 3),
              rr * 0.95,
              m === 2 ? 0.02 : 0.08,
              1,
              j % 2 ? AZ : AZL,
              k,
              1.35,
            );
          crescent(ax, ay + yy, az, s.yaw + u * 4, rr * 1.02, 0.04, 1, WHITE, k * 0.55, 0.3);
          continue;
        }
        if (scy) {
          // sabit tebal hitam pekat + tepi cyan + garis inti putih tipis (tebasan HD tajam), jurus 9 raksasa
          const R2 = rr * (m === 5 ? 1.0 : 1.2);
          crescent(
            ax + fx * 0.3,
            ay - 0.1,
            az + fz * 0.3,
            s.yaw - sweep - 0.22 * sw,
            R2 * 1.08,
            (tilts[m] ?? 0) * sw,
            sw,
            AZD,
            k * 0.85,
            1.45,
          );
          crescent(
            ax + fx * 0.45,
            ay,
            az + fz * 0.45,
            s.yaw - sweep,
            R2,
            (tilts[m] ?? 0) * sw,
            sw,
            AZL,
            k * 1.15,
            1.3,
          );
          crescent(
            ax + fx * 0.5,
            ay + 0.03,
            az + fz * 0.5,
            s.yaw - sweep + 0.05 * sw,
            R2 * 0.97,
            (tilts[m] ?? 0) * sw,
            sw,
            WHITE,
            k * 0.7,
            0.25,
          );
          if (m === 9) {
            crescent(
              ax + fx * 0.6,
              ay + 0.2,
              az + fz * 0.6,
              s.yaw,
              R2 * 1.35,
              1.5,
              1,
              AZ,
              k * 0.8,
              1.2,
            );
            bb(ax + fx * 3, py + 0.3, az + fz * 3, 4.5 * k + 0.5);
            put(glow, AZL, k * 1.1);
          }
          continue;
        }
        if (m === 2 || m === 6) {
          // REVISI v48: tusukan PEDANG menerjang — garis tajam lurus (inti putih-biru, selubung hitam), bukan sabit
          const L = s.r * 1.25 * (0.45 + 0.55 * sstep(0, 0.22, u));
          v.set(fx, 0, fz);
          q.setFromUnitVectors(Y1, v);
          o.position.set(ax + fx * 0.6, ay, az + fz * 0.6);
          o.quaternion.copy(q);
          o.scale.set(0.05, L, 0.05);
          put(beam, WHITE, k * 1.3);
          o.scale.set(0.2, L * 0.95, 0.2);
          put(beam, AZ, k * 0.9);
          o.scale.set(0.42, L * 0.85, 0.42);
          put(beam, AZD, k * 0.5);
          for (let i = 0; i < 5; i++) {
            const d = 0.8 + (i / 5) * L;
            bb(ax + fx * d, ay, az + fz * d, 0.55 - i * 0.05, 0.35);
            put(smoke, VOID, k * 0.55);
          }
          bb(ax + fx * (L + 0.6), ay, az + fz * (L + 0.6), 1.6 * k + 0.3);
          put(glow, AZL, k * 1.2);
          continue;
        }
        if (m === 4) {
          // putaran: cincin sabit penuh mengelilingi tubuh
          for (let j = 0; j < 4; j++)
            crescent(
              ax,
              ay - 0.2,
              az,
              s.yaw + (j * PI) / 2 + u * 3,
              rr * 0.75,
              0.05,
              1,
              j % 2 ? AZ : AZL,
              k,
              1.2,
            );
          continue;
        }
        crescent(
          ax + fx * 0.35,
          ay - 0.08,
          az + fz * 0.35,
          s.yaw - sweep - 0.2 * sw,
          rr * 1.1,
          (tilts[m] ?? 0) * sw,
          sw,
          AZD,
          k * 0.8,
          1.3,
        );
        crescent(
          ax + fx * 0.5,
          ay,
          az + fz * 0.5,
          s.yaw - sweep,
          rr,
          (tilts[m] ?? 0) * sw,
          sw,
          AZL,
          k * 1.1,
          1.2,
        );
        // REVISI v48: garis inti putih tipis → tebasan pedang lebih tajam & HD
        crescent(
          ax + fx * 0.55,
          ay + 0.02,
          az + fz * 0.55,
          s.yaw - sweep + 0.04 * sw,
          rr * 0.97,
          (tilts[m] ?? 0) * sw,
          sw,
          WHITE,
          k * 0.75,
          0.22,
        );
        continue;
      }
      const tilts = [0.45, -0.5, 0.12, 0];
      const sw = s.k === 1 ? -1 : 1,
        rr = s.k === 3 ? 2.4 : s.r * 0.8;
      const ax = me && u < 0.6 ? p.x : s.x,
        az = me && u < 0.6 ? p.z : s.z,
        ay = me && u < 0.6 ? py + 1.1 : s.y;
      const sweep = (u - 0.3) * 0.5 * sw;
      crescent(
        ax + fx * 0.35,
        ay - 0.08,
        az + fz * 0.35,
        s.yaw - sweep - 0.18 * sw,
        rr * 1.06,
        (tilts[s.k] ?? 0) * sw,
        sw,
        AZD,
        k * 0.75,
        0.9,
      );
      crescent(
        ax + fx * 0.5,
        ay,
        az + fz * 0.5,
        s.yaw - sweep,
        rr,
        (tilts[s.k] ?? 0) * sw,
        sw,
        AZ,
        k,
        0.8,
      );
    }
    // ---------------- gelombang energi Kitab Vanitas (ke-4) & gelombang hitam jurus T
    for (const w of S.waves) {
      const u = clamp01(w.t / 0.5),
        k = 1 - u,
        fx = Math.sin(w.yaw),
        fz = Math.cos(w.yaw),
        d = w.len * Math.min(1, u * 2.2);
      if (w.od) {
        crescent(w.x + fx * d, py + 1.0, w.z + fz * d, w.yaw, 2.4, 0, 1, AZL, k, 1.3);
        crescent(
          w.x + fx * (d - 0.6),
          py + 1.0,
          w.z + fz * (d - 0.6),
          w.yaw,
          2.6,
          0,
          1,
          AZD,
          k * 0.8,
          1,
        );
        continue;
      }
      for (let i = 0; i < 10; i++) {
        const dd = (i / 10) * d;
        bb(w.x + fx * dd, py + 1.05, w.z + fz * dd, 1.5 - i * 0.07);
        put(glow, i % 2 ? AZ : AZL, k * 0.9);
      }
      o.position.set(w.x + fx * d, py + 1.05, w.z + fz * d);
      o.rotation.set(0, w.yaw, t * 4);
      o.scale.set(2.6, 2.6, 1);
      put(sigil, AZL, k);
      o.rotation.set(0, w.yaw, -t * 3);
      o.scale.set(1.8, 1.8, 1);
      put(sigil, AZD, k);
    }
    // ---------------- Dual Gaze pada musuh: api biru dingin & biru pekat
    for (const m of S.gaze) {
      const e = g.enemies.find((q2) => q2.id === m.id && !q2.dead);
      if (!e) continue;
      const k = clamp01(m.t),
        h = e.kind === 2 ? 3.2 : 1.4,
        rr = e.r * 0.8 + 0.3;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + t * 0.8,
          ph = (t * 1.8 + hash(i + m.id)) % 1;
        fl(
          e.x + Math.cos(a) * rr,
          0.05 + ph * h * 0.5,
          e.z + Math.sin(a) * rr,
          0.35 + e.r * 0.15,
          (0.7 + e.r * 0.3) * (1 - ph * 0.5),
        );
        put(flame, i % 2 ? AZD : AZ, k * 0.8 * (1 - ph));
      }
    }
    // ---------------- kedipan teleport: siluet bayangan tertinggal, garis biru tipis, letupan di titik muncul
    for (const tp of S.tele) {
      const u = clamp01(tp.t / 0.45),
        k = 1 - u;
      const dx = tp.x - tp.ox,
        dz = tp.z - tp.oz;
      // siluet asap tubuh di titik asal (memudar & menyebar)
      bb(tp.ox, tp.y + 1.0, tp.oz, 0.9 + u * 0.6, 2.1 + u * 0.4);
      put(smoke, VOID, 0.9 * k);
      for (let i = 0; i < 6; i++) {
        const a = hash(i + tp.ox) * TAU;
        bb(
          tp.ox + Math.cos(a) * u * 1.2,
          tp.y + 0.4 + hash(i + 3) * 1.6,
          tp.oz + Math.sin(a) * u * 1.2,
          0.5,
        );
        put(smoke, VOID, 0.6 * k);
      }
      // garis kilat biru tipis asal → tujuan (secepat kedipan)
      if (u < 0.4) {
        const L = Math.hypot(dx, dz);
        if (L > 0.3) {
          v.set(dx / L, 0, dz / L);
          q.setFromUnitVectors(Y1, v);
          o.position.set(tp.ox, tp.y + 1.0, tp.oz);
          o.quaternion.copy(q);
          o.scale.set(0.035, L, 0.035);
          put(beam, AZL, (1 - u / 0.4) * 1.2);
        }
      }
      // letupan bayangan di titik muncul
      bb(tp.x, tp.y + 1.0, tp.z, 1.6 + u * 1.4);
      put(glow, AZ, k * 0.8);
      o.position.set(tp.x, tp.y + 0.05, tp.z);
      o.rotation.set(0, t, 0);
      o.scale.setScalar(1.4 + u * 2.4);
      put(floorSigil, AZ, k * 0.7);
    }
    // ---------------- E: kedipan — tubuh lenyap jadi kabut sebelum muncul di belakang
    if (S.blink && !S.blink.done) {
      const m = S.blink;
      for (let i = 0; i < 10; i++) {
        const a = hash(i) * TAU,
          r = 0.2 + hash(i + 1) * 0.6 + m.t * 6;
        bb(m.ox + Math.cos(a) * r, py + 0.3 + hash(i + 2) * 1.6, m.oz + Math.sin(a) * r, 1.0);
        put(smoke, VOID, 0.85);
      }
    }
    // ---------------- Q (REVISI v42): BENANG LASER BIRU seperti RANTAI FIRMAN — separuh menghujam TURUN dari portal
    //  sihir di langit, separuh MELESAT NAIK dari sigil di tanah, tersebar di seluruh area (AoE segala sisi).
    //  Tiap benang: inti putih tipis + selubung biru + DUA benang spiral emas-biru yang memilin + denyut cahaya mengalir.
    if (S.threads) {
      const b = S.threads,
        Q = FIRMAN_SHADOW.thread,
        end = 1 - sstep(Q.rise + Q.bind - 0.5, Q.rise + Q.bind, b.t),
        by = (g.explore ? (g.exploreY ?? 0) : 0) + 0.05;
      const seg = (
        ax: number,
        ay: number,
        az: number,
        bx: number,
        by2: number,
        bz: number,
        w: number,
        c: number,
        k: number,
      ) => {
        const dx = bx - ax,
          dy = by2 - ay,
          dz = bz - az,
          SL = Math.hypot(dx, dy, dz) || 1;
        v.set(dx / SL, dy / SL, dz / SL);
        q.setFromUnitVectors(Y1, v);
        o.position.set(ax, ay, az);
        o.quaternion.copy(q);
        o.scale.set(w, SL, w);
        put(thread, c, k);
      };
      // lingkaran sihir besar di bawah Firman + cincin batas area
      o.position.set(b.x, by + 0.03, b.z);
      o.rotation.set(0, t * 0.5, 0);
      o.scale.setScalar(Q.r * 2.1 * sstep(0, 0.4, b.t));
      put(circSigil, AZ, 0.55 * end);
      o.rotation.set(0, -t * 0.9, 0);
      o.scale.setScalar(9 * sstep(0, 0.25, b.t));
      put(circSigil, AZL, 0.9 * end);
      bb(b.x, by + 1.2, b.z, 4 * (1 - sstep(0, 0.5, b.t)) + 0.6);
      put(glow, AZL, end);
      const pts = b.pts ?? [];
      // REVISI v43: benang slime TIDAK lagi lurus ke atas — tiap titik memunculkan 3 benang TIPIS biru pekat yang melesat
      //  dari portal kecil melayang ke ARAH ACAK (miring, menyilang, dari segala sisi) seperti rantai Firman biasa,
      //  melengkung & bergelombang seperti slime, lalu menancap ke tanah/titik sasaran.
      const SN = 3,
        NS = 7;
      const BLUE = 0x2a6bff,
        BLUE2 = 0x4f8dff,
        DEEP = 0x1638c8;
      for (let i = 0; i < pts.length; i++) {
        const P = pts[i]!;
        for (let s = 0; s < SN; s++) {
          const hs = i * 7.3 + s * 31.7 + (b.a0 ?? 0),
            d0 = P.d + s * 0.07,
            grow = sstep(d0, d0 + 0.22, b.t);
          // asal: portal melayang di arah acak di sekitar titik (azimut, jarak, tinggi semuanya acak)
          const az = hash(hs) * TAU,
            dist = 5 + hash(hs + 1) * 11,
            hy = s === 0 && P.up ? 0.6 : 2 + hash(hs + 2) * Q.len * 0.9;
          const ox = P.x + Math.cos(az) * dist,
            oy = by + hy,
            oz = P.z + Math.sin(az) * dist;
          // sasaran: tanah sedikit melewati titik (benang menembus & menancap)
          const tx = P.x - Math.cos(az) * (1 + hash(hs + 3) * 3),
            ty = by + 0.05 + (s === 2 ? hash(hs + 4) * 1.5 : 0),
            tz = P.z - Math.sin(az) * (1 + hash(hs + 3) * 3);
          const appear = sstep(d0 - 0.15, d0, b.t);
          if (appear > 0.01) {
            const dx = tx - ox,
              dy = ty - oy,
              dz = tz - oz;
            const dl = Math.hypot(dx, dy, dz) || 1;
            v.set(dx / dl, dy / dl, dz / dl);
            q.setFromUnitVectors(Y1, v);
            o.position.set(ox, oy, oz);
            o.quaternion.copy(q);
            o.scale.setScalar(1.3 * appear);
            put(circSigil, s % 2 ? BLUE2 : BLUE, 0.9 * end);
            bb(ox, oy, oz, 1.2 * appear);
            put(glow, BLUE, 0.6 * end);
          }
          if (grow <= 0.01) continue;
          // REVISI v44: benang LURUS seperti LASER (posisi asal & sasaran tetap sama) — dulu lengkung bezier + gelombang
          //  slime membuatnya mleyot. Kini garis lurus kaku dari portal ke titik tancap, berlapis HD:
          //  inti putih sangat tipis · benang biru terang · selubung biru pekat · pendar luar lembut,
          //  plus denyut cahaya yang mengalir lurus di sepanjang benang.
          const flick = 0.88 + 0.12 * Math.sin(t * 31 + i * 3.1 + s);
          const px = ox + (tx - ox) * grow,
            pyy = oy + (ty - oy) * grow,
            pz = oz + (tz - oz) * grow;
          seg(ox, oy, oz, px, pyy, pz, 0.011, 0xffffff, end * 1.1 * flick);
          seg(ox, oy, oz, px, pyy, pz, 0.026, BLUE2, end * 1.2 * flick);
          seg(ox, oy, oz, px, pyy, pz, 0.065, BLUE, end * 0.55);
          seg(ox, oy, oz, px, pyy, pz, 0.15, DEEP, end * 0.22);
          // denyut cahaya mengalir (2 per benang) — tetap di garis lurus
          for (let k2 = 0; k2 < 2; k2++) {
            const u = (((t * 1.6 + hash(hs + 9) + k2 * 0.5) % 1) + 1) % 1;
            if (u > grow) continue;
            const ux = ox + (tx - ox) * u,
              uy = oy + (ty - oy) * u,
              uz = oz + (tz - oz) * u;
            bb(ux, uy, uz, 0.32);
            put(glow, 0xbfe0ff, end * 0.8);
          }
          // denyut cahaya biru mengalir & kepala benang
          bb(px, pyy, pz, 0.45 + (1 - grow) * 0.8);
          put(glow, BLUE2, end);
          const hit = sstep(d0 + 0.2, d0 + 0.28, b.t) * (1 - sstep(d0 + 0.28, d0 + 0.75, b.t));
          if (hit > 0.01 && s === 0) {
            o.position.set(P.x, by + 0.08, P.z);
            o.rotation.set(-PI / 2, 0, 0);
            o.scale.setScalar(0.6 + 2.4 * sstep(d0 + 0.2, d0 + 0.75, b.t));
            put(ring, BLUE2, hit * 1.2);
            bb(P.x, by + 0.4, P.z, 2.2);
            put(glow, BLUE, hit);
          }
        }
      }
      // musuh terjerat: lilitan cincin benang + benang cabang dari benang terdekat ke tubuh
      const tg = b.hit ? g.enemies.filter((e) => !e.dead && b.ids.includes(e.id)).slice(0, 40) : [];
      for (const e of tg) {
        const ey = (e.kind === 2 ? 1.4 : 0.6) + by;
        let bp = pts[0],
          bd = 1e9;
        for (const P of pts) {
          const d = (P.x - e.x) ** 2 + (P.z - e.z) ** 2;
          if (d < bd) {
            bd = d;
            bp = P;
          }
        }
        if (bp && bd > 0.3)
          for (let j = 0; j < 2; j++)
            seg(bp.x, by + 1 + j * 1.2, bp.z, e.x, ey + j * 0.4, e.z, 0.016, 0x4f8dff, end);
        for (let j = 0; j < 4; j++) {
          o.position.set(e.x, ey + j * (e.kind === 2 ? 0.9 : 0.34) - 0.3, e.z);
          o.rotation.set(
            PI / 2 + Math.sin(t * 2 + j) * 0.3,
            Math.cos(t * 1.7 + j) * 0.25,
            t * (j % 2 ? 1.2 : -1.2),
          );
          o.scale.setScalar(e.r * 0.95 + 0.2);
          put(ring, j % 2 ? AZL : AZ, end);
        }
      }
    }
    // ---------------- C (REVISI v41): ABYSSAL BLOODTHORN — genangan slime hitam + sigil biru → duri hitam menusuk TINGGI
    if (S.spikes) {
      const k = S.spikes,
        K = FIRMAN_SHADOW.spike,
        tt = k.t,
        gy0 = (g.explore ? (g.exploreY ?? 0) : 0) + 0.04;
      const pool = sstep(0, K.rise, tt),
        fade = 1 - sstep(K.life - 0.5, K.life, tt),
        sink = sstep(K.life - 0.75, K.life - 0.1, tt);
      // genangan slime hitam meluas + sigil biru berputar (dalam & luar)
      o.position.set(k.x, gy0, k.z);
      o.rotation.set(0, k.seed, 0);
      o.scale.setScalar(K.r * 1.25 * pool + sstep(K.rise2 - 0.2, K.rise2, tt) * (K.r2 - K.r) * 1.1);
      put(splat, VOID, 0.95 * fade);
      o.position.set(k.x, gy0 + 0.03, k.z);
      o.rotation.set(0, t * 0.9, 0);
      o.scale.setScalar(K.r * 2.2 * pool);
      put(floorSigil, AZ, 0.85 * fade);
      o.rotation.set(0, -t * 0.6, 0);
      o.scale.setScalar(K.r2 * 2.1 * sstep(K.rise, K.rise2, tt));
      put(floorSigil, AZD, 0.6 * fade);
      // REVISI v42: lingkaran sihir bersirkuit raksasa di bawah seluruh area (mewah, berputar pelan)
      o.position.set(k.x, gy0 + 0.05, k.z);
      o.rotation.set(0, t * 0.25 + k.seed, 0);
      o.scale.setScalar(K.r2 * 2.25 * sstep(0, K.rise2, tt));
      put(circSigil, AZ, 0.75 * fade);
      // gelembung slime & nyala biru sebelum meletus
      if (tt < K.rise + 0.1)
        for (let i = 0; i < 16; i++) {
          const a = hash(i + k.seed) * TAU,
            rr = Math.sqrt(hash(i + 2 + k.seed)) * K.r * pool,
            u = (tt * 2.2 + hash(i + 5)) % 1;
          bb(k.x + Math.cos(a) * rr, gy0 + u * 0.8, k.z + Math.sin(a) * rr, 0.35 * (1 - u));
          put(glow, i % 3 ? AZ : AZL, pool);
        }
      const NT = K.n + K.n2;
      for (let i = 0; i < NT; i++) {
        const w1 = i < K.n,
          hs = i + k.seed * 7,
          a = hash(hs) * TAU,
          rr = w1 ? Math.sqrt(hash(hs + 1)) * K.r * 0.95 : K.r + hash(hs + 1) * (K.r2 - K.r),
          st = (w1 ? K.rise : K.rise2) + hash(hs + 2) * 0.12,
          e = sstep(st, st + 0.1, tt);
        if (e <= 0.01) continue;
        const H = K.h * (0.45 + 0.55 * hash(hs + 3)) * (w1 ? 1 : 0.6) * e * (1 - sink * 0.95),
          W = (w1 ? 0.32 : 0.24) + hash(hs + 4) * 0.3,
          lean = 0.12 + hash(hs + 5) * 0.32;
        const sx = k.x + Math.cos(a) * rr,
          sz = k.z + Math.sin(a) * rr;
        // jangan menembus tubuh Firman sendiri
        if (me && (sx - p.x) ** 2 + (sz - p.z) ** 2 < 2.2 * 2.2) continue;
        v.set(Math.cos(a) * lean, 1, Math.sin(a) * lean).normalize();
        q.setFromUnitVectors(Y1, v);
        o.position.set(sx, gy0 - 0.1, sz);
        o.quaternion.copy(q);
        o.rotateY(hash(hs + 6) * TAU);
        o.scale.set(W, H, W);
        put(spike, 0x05060d, 1);
        o.scale.set(W * 1.18, H * 1.03, W * 1.18);
        put(spikeRim, i % 4 ? AZ : AZL, (0.75 + 0.25 * Math.sin(t * 8 + i)) * fade);
        // darah mengalir turun dari ujung duri + kabut darah di ujung saat menusuk
        const tipx = sx + v.x * H,
          tipy = gy0 + v.y * H,
          tipz = sz + v.z * H;
        if (i % 2 === 0) {
          for (let j = 0; j < 3; j++) {
            const u = ((tt - st) * 0.8 + j / 3 + hash(hs + 7)) % 1;
            o.position.set(tipx - v.x * H * u, tipy - v.y * H * u, tipz - v.z * H * u);
            o.rotation.set(0, 0, 0);
            o.scale.set(0.07, 0.12, 0.07);
            put(drop, j % 2 ? BLOOD : BLOODD, fade * (1 - sink));
          }
        }
        const burst = 1 - sstep(st, st + 0.35, tt);
        if (burst > 0.02) {
          bb(tipx, tipy, tipz, 0.9 * W + 0.4);
          put(smoke, BLOODD, 0.7 * burst);
          bb(sx, gy0 + 0.3, sz, 1.4 * W + 0.6);
          put(smoke, VOID, 0.8 * burst);
        }
        // api biru menjilat di kaki duri (aura)
        if (i % 3 === 0) {
          const ph = (t * 1.8 + hash(hs + 8)) % 1;
          fl(sx, gy0, sz, 0.45 * (1 - ph * 0.4), (1.0 + H * 0.12) * (1 - ph * 0.3));
          put(flame, i % 2 ? AZ : AZL, 0.75 * fade * Math.sin((1 - ph) * PI * 0.9 + 0.1));
        }
      }
      // REVISI v42: DURI RAKSASA di pusat + 6 duri besar bermahkota melingkar (siluet megah), berlumur darah
      for (let i = 0; i < 7; i++) {
        const st = K.rise + (i ? 0.08 + i * 0.025 : 0),
          e = sstep(st, st + 0.14, tt);
        if (e <= 0.01) continue;
        const a = (i / 6) * TAU + k.seed,
          rr = i ? K.r * 0.55 : 0,
          sx = k.x + Math.cos(a) * rr,
          sz = k.z + Math.sin(a) * rr;
        if (me && (sx - p.x) ** 2 + (sz - p.z) ** 2 < 3 * 3) continue;
        const H = K.h * (i ? 1.5 : 2.4) * e * (1 - sink * 0.95),
          W = i ? 0.95 : 1.6;
        v.set(Math.cos(a) * (i ? 0.22 : 0), 1, Math.sin(a) * (i ? 0.22 : 0)).normalize();
        q.setFromUnitVectors(Y1, v);
        o.position.set(sx, gy0 - 0.2, sz);
        o.quaternion.copy(q);
        o.rotateY(i * 1.3);
        o.scale.set(W, H, W);
        put(spike, 0x05060d, 1);
        o.scale.set(W * 1.14, H * 1.02, W * 1.14);
        put(spikeRim, AZL, (0.9 + 0.3 * Math.sin(t * 6 + i)) * fade);
        // darah mengucur deras dari ujung duri besar
        for (let j = 0; j < 6; j++) {
          const u = ((tt - st) * 0.7 + j / 6) % 1;
          o.position.set(sx + v.x * H * (1 - u), gy0 + v.y * H * (1 - u), sz + v.z * H * (1 - u));
          o.rotation.set(0, 0, 0);
          o.scale.set(0.12, 0.22, 0.12);
          put(drop, j % 2 ? BLOOD : BLOODD, fade * (1 - sink));
        }
        // api biru tinggi menjilat dari kaki duri besar
        for (let j = 0; j < 3; j++) {
          const ph = (t * 1.5 + j / 3 + i * 0.13) % 1,
            aa = (j / 3) * TAU + i;
          fl(
            sx + Math.cos(aa) * W * 0.6,
            gy0,
            sz + Math.sin(aa) * W * 0.6,
            1.2 * (1 - ph * 0.4),
            (2.6 + H * 0.15) * (1 - ph * 0.3),
          );
          put(flame, j % 2 ? AZ : AZL, 0.85 * fade * Math.sin((1 - ph) * PI * 0.9 + 0.1));
        }
      }
      // dinding API BIRU di tepi luar area + bara biru melayang naik
      if (tt >= K.rise2 - 0.1) {
        const wk = sstep(K.rise2 - 0.1, K.rise2 + 0.2, tt) * fade;
        for (let i = 0; i < 36; i++) {
          const a = (i / 36) * TAU + k.seed,
            ph = (t * 1.3 + hash(i + k.seed)) % 1;
          fl(
            k.x + Math.cos(a) * K.r2,
            gy0,
            k.z + Math.sin(a) * K.r2,
            1.6 * (1 - ph * 0.4),
            3.2 * (1 - ph * 0.3),
          );
          put(flame, i % 3 ? AZ : AZL, 0.8 * wk * Math.sin((1 - ph) * PI * 0.9 + 0.1));
        }
        for (let i = 0; i < 40; i++) {
          const a = hash(i * 3 + k.seed) * TAU,
            rr = Math.sqrt(hash(i * 5 + k.seed)) * K.r2,
            u = (t * 0.6 + hash(i + 9)) % 1;
          bb(k.x + Math.cos(a) * rr, gy0 + u * 9, k.z + Math.sin(a) * rr, 0.25 * (1 - u) + 0.08);
          put(glow, i % 4 ? AZ : AZL, wk * Math.sin(u * PI));
        }
        // kabut darah tipis menggantung di atas area
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU + t * 0.1;
          bb(
            k.x + Math.cos(a) * K.r * 0.8,
            gy0 + 2.5 + Math.sin(t + i) * 0.4,
            k.z + Math.sin(a) * K.r * 0.8,
            6,
          );
          put(smoke, BLOODD, 0.25 * wk);
        }
      }
      // kilat biru saat meletus
      const f1 = 1 - sstep(K.rise, K.rise + 0.35, tt),
        f2 = 1 - sstep(K.rise2, K.rise2 + 0.35, tt);
      if (tt >= K.rise) {
        bb(k.x, gy0 + 2, k.z, K.r * 2.2);
        put(glow, AZ, f1 * 0.9);
      }
      if (tt >= K.rise2) {
        o.position.set(k.x, gy0 + 0.1, k.z);
        o.rotation.set(-PI / 2, 0, 0);
        o.scale.setScalar(K.r2 * (0.8 + 0.4 * (1 - f2)));
        put(ring, AZL, f2);
      }
    }
    // ---------------- cipratan DARAH — REVISI v47 (lebih SADIS di lantai): dulu genangan kecil kabur yang hilang
    //  setelah 1 dtk. Kini: tetes balistik lebih banyak & besar → tiap tetes yang jatuh meninggalkan noda basah;
    //  GENANGAN utama melebar perlahan di bawah korban (inti merah tua pekat + tepi basah), CIPRATAN MEMANJANG
    //  searah tebasan, percik halus di sekitarnya; noda bertahan ±6 dtk lalu memudar pelan.
    const gb = g.explore ? (g.exploreY ?? 0) : 0;
    // material darah berblending normal → 'opacity' lewat warna akan MENGHITAM; maka noda memudar dengan MENGERING
    //  (mengecil perlahan) sambil warnanya tetap merah tua
    const putB = (m: Inst, c: number, k: number, stay: number) => {
      if (stay <= 0.01) return;
      o.scale.multiplyScalar(0.15 + 0.85 * stay);
      put(m, c, k);
    };
    for (const bl of S.blood) {
      const tt = bl.t;
      const n = Math.min(34, bl.n + 6);
      const stay = 1 - sstep(4.6, 6, tt);
      const fly = 1 - clamp01(tt / 1.2);
      const sx = Math.sin(bl.yaw),
        cz = Math.cos(bl.yaw);
      for (let i = 0; i < n; i++) {
        const a = bl.yaw + (hash(i + bl.x) - 0.5) * 2.0,
          sp = (bl.big ? 5.5 : 3.6) * (0.35 + hash(i + 2) * 0.85),
          vy = 1.5 + hash(i + 7) * (bl.big ? 4.5 : 3);
        const y = gb + bl.y + vy * tt - 4.9 * tt * tt;
        if (y > gb + 0.03) {
          if (fly <= 0) continue;
          // REVISI v49: tetes lonjong searah laju (hukum jatuh) → semburan darah terbaca HD, bukan butiran bola
          const vyy = vy - 9.8 * tt,
            spd = Math.hypot(sp, vyy) || 1;
          v.set((Math.sin(a) * sp) / spd, vyy / spd, (Math.cos(a) * sp) / spd);
          q.setFromUnitVectors(Y1, v);
          const ds = (bl.big ? 0.085 : 0.064) * (0.6 + hash(i + 5) * 0.8);
          o.position.set(bl.x + Math.sin(a) * sp * tt, y, bl.z + Math.cos(a) * sp * tt);
          o.quaternion.copy(q);
          o.scale.set(ds, ds * (1.6 + Math.min(2.2, spd * 0.28)), ds);
          put(drop, i % 3 ? BLOOD : BLOODD, fly);
          if (i % 4 === 0) {
            o.scale.set(ds * 0.35, ds * 0.9, ds * 0.35);
            o.position.set(o.position.x, o.position.y + ds * 0.4, o.position.z);
            put(drop, 0xff6a6a, fly * 0.8);
          }
        } else {
          // noda tetes di lantai: muncul memercik (sedikit melebar) lalu menetap
          const land = (vy + Math.sqrt(vy * vy + 2 * 4.9 * bl.y)) / 9.8,
            age = tt - land,
            gr = sstep(0, 0.12, age);
          const lx = bl.x + Math.sin(a) * sp * land,
            lz = bl.z + Math.cos(a) * sp * land;
          const R = (bl.big ? 0.3 : 0.2) * (0.5 + hash(i + 8) * 0.9) * (0.6 + 0.4 * gr);
          o.position.set(lx, gb + 0.045 + (i % 5) * 0.0015, lz);
          o.rotation.set(0, a, 0);
          o.scale.set(R * 0.75, 1, R * (1.2 + hash(i + 9) * 0.8));
          putB(splatH, i % 4 ? BLOODD : BLOOD, 0.92, stay);
          if (i % 3 === 0) {
            o.position.set(lx + Math.sin(a) * R * 1.5, gb + 0.046, lz + Math.cos(a) * R * 1.5);
            o.scale.set(R * 0.28, 1, R * 0.5);
            putB(splatH, BLOODD, 0.9, stay);
          }
        }
      }
      // genangan utama di bawah korban: melebar pelan, berlapis (tepi basah → inti pekat)
      const pr = (bl.big ? 1.9 : 1.15) * (0.35 + 0.65 * sstep(0, 2.4, tt));
      const px = bl.x + sx * 0.45,
        pz = bl.z + cz * 0.45;
      for (let j = 0; j < 5; j++) {
        const aa = hash(j + bl.z) * TAU,
          off = j ? pr * 0.42 : 0;
        o.position.set(px + Math.cos(aa) * off, gb + 0.042 + j * 0.001, pz + Math.sin(aa) * off);
        o.rotation.set(0, aa, 0);
        const rr = pr * (j ? 0.55 + hash(j + 3) * 0.3 : 0.8);
        o.scale.set(rr, 1, rr * (0.75 + hash(j + 4) * 0.4));
        putB(splatH, BLOODD, 0.95, stay);
      }
      // REVISI v49: decal cipratan HD (tepi tegas + bercak satelit + semprot runcing) menggantikan noda kabut buram
      o.position.set(px, gb + 0.05, pz);
      o.rotation.set(0, bl.yaw + hash(bl.x) * TAU, 0);
      o.scale.set(pr * 2.6, 1, pr * 2.4);
      putB(bloodDecal, BLOOD, 1, stay);
      // cipratan MEMANJANG searah tebasan (seperti disemprot)
      const ns = bl.big ? 7 : 4;
      for (let j = 0; j < ns; j++) {
        const aa = bl.yaw + (hash(j + bl.x * 3) - 0.5) * 1.3,
          L = (bl.big ? 2.4 : 1.5) * (0.5 + hash(j + 11) * 0.7) * sstep(0, 0.35, tt),
          d0 = 0.7 + L * 0.6;
        if (L < 0.02) continue;
        o.position.set(bl.x + Math.sin(aa) * d0, gb + 0.047 + j * 0.0012, bl.z + Math.cos(aa) * d0);
        o.rotation.set(0, aa, 0);
        o.scale.set(0.07 + hash(j + 13) * 0.08, 1, L * 0.5);
        putB(splatH, j % 2 ? BLOOD : BLOODD, 0.9, stay);
      }
      // semburan awal (kabut darah pekat)
      if (tt < 0.2) {
        bb(bl.x + sx * 0.3, gb + bl.y, bl.z + cz * 0.3, bl.big ? 1.6 : 0.95);
        put(smoke, BLOODD, 0.85 * (1 - tt / 0.2));
      }
    }
    // ---------------- F: I Am... Obsidian Blue Atomic — REVISI v43 (dirombak total)
    //  Urutan: (1) corak menyebar dari kaki Shadow ke seluruh lantai → (2) dinding barier naik, corak merambat dari lantai
    //  ke puncak → (3) "MAU MELEDAK": arus cahaya BERBALIK tersedot ke Shadow, inti mengecil jadi bintang menyilaukan,
    //  barier memanas & retak, pilar cahaya tipis menembus langit → (4) DOOOM: plasma biru-ungu memenuhi KURUNGAN barier,
    //  pilar cahaya raksasa menembus awan, cincin mahkota & gelombang kejut → (5) barier PECAH jadi kristal, plasma meredup.
    let A: { t: number; x: number; z: number; y: number } | null = S.atomic;
    if (A) {
      lastAtom = { t: A.t, x: A.x, z: A.z, y: A.y };
      lastAtomAt = t;
    } else if (lingerOn && lastAtom && lastAtom.t >= FIRMAN_SHADOW.ult.dome)
      A = { ...lastAtom, t: lastAtom.t + (t - lastAtomAt) };
    else lastAtom = null;
    if (!A) hideBig();
    else {
      const Q = FIRMAN_SHADOW.ult,
        at = A.t,
        // REVISI v48: lantai barier di tanah tempat Shadow berdiri (kota Uruk punya elevasi) — dulu selalu y = 0,15
        gy = Math.max(0, Math.min(A.y, 40)) + 0.15;
      const cx = A.x,
        cz = A.z,
        sy = A.y + 1.2;
      const pre = at < Q.dome,
        bt = at - Q.dome,
        T2 = Q.blast + Q.tail;
      // REVISI v59: barier SEDIKIT LEBIH KECIL (0,8 R) agar pas dengan lebar ledakan — TINGGI tetap R·0,82
      const RB = R * 0.8,
        HB = R * 0.82;
      gfBuild(cx, cz, gy, 3);
      // --- gerhana bulan biru di langit di balik kota (searah pandangan kamera)
      // REVISI v48: bulan gerhana biru IKUT KAMERA ulti — dipasang pada arah pandang kamera (kiri-atas layar, jauh di
      //  belakang jamur) sehingga selalu tampak dan bergerak bersama sorotan kamera, tidak diam di satu titik langit
      // REVISI v50: bulan gerhana ("lubang hitam") DIHAPUS — langit memakai bulan biru permanen yang diam (oasisArena)
      const ek = 0;
      eclipse.visible = false;
      if (eclipse.visible) {
        const MD = 1650;
        v.set(-0.52, 0.3, -1).normalize().applyQuaternion(camQ);
        eclipse.position.copy(cam).addScaledVector(v, MD);
        eclipse.quaternion.copy(camQ);
        const ES = 230 + 50 * sstep(0, Q.dome, at);
        eclipse.scale.setScalar(ES);
        const burst = pre ? 0 : 1 - sstep(0, 1.2, bt);
        tint(corona, AZ, ek * (0.9 + 0.3 * Math.sin(t * 2) + burst * 1.5));
        corona.rotation.z = t * 0.05;
        (disc.material as THREE.MeshBasicMaterial).opacity = ek;
        tint(rimGold, AZL, ek * 1.3);
        tint(rimGold2, AZ, ek * 0.9);
        tint(rimRune, AZL, ek * 0.7);
        rimRune.rotation.z = -t * 0.12;
      }
      // --- waktu tiap tahap
      const D = Q.dome,
        spread = sstep(0, D * 0.32, at), // corak lantai menyebar
        // REVISI v59: barier TUMBUH MULUS dari kaki Shadow — gelembung melebar (ease-out) sambil dinding naik
        grow = 1 - Math.pow(1 - sstep(0.02, D * 0.55, at), 3),
        rise = 1 - Math.pow(1 - sstep(D * 0.06, D * 0.62, at), 2.4), // dinding naik
        climb = sstep(D * 0.3, D * 0.78, at), // corak merambat ke puncak
        charge = sstep(D * 0.62, D - 0.05, at), // "mau meledak"
        // REVISI v44: barier PECAH SEKETIKA saat DUAR (dulu bertahan ±2 dtk sampai ledakan selesai)
        // REVISI v46: pecah barier sedikit lebih LEMBUT (0,22 → 0,32 dtk) → transisi kubah → ledakan mulus, tidak "tersentak"
        // REVISI v59: pecah lebih panjang & halus (0,32 → 0,5 dtk, ease) → menyatu mulus ke ledakan
        hold = pre ? 1 : 1 - sstep(0, 0.5, bt),
        brk = pre ? 0 : sstep(0, 0.5, bt);
      const front = pre ? Math.min(2.1, spread * 1.02 + climb * 1.08) : 2.1;
      // pembengkakan kecil kubah saat plasma menekan dari dalam
      const bulge = pre ? 1 - 0.015 * charge : 1 + 0.05 * sstep(0, 0.5, bt);
      const domeOn = hold > 0.01;
      dome.visible = dome2.visible = floor.visible = domeOn;
      floor2.visible = pre || bt < 0.4;
      // REVISI v62: cincin mantra tidak lenyap seketika saat DUAR — memudar bersama barier (hold)
      halo.visible = halo2.visible = rise > 0.02 && (pre || bt < 0.5);
      const setU = (m: THREE.ShaderMaterial, k: number) => {
        const u = m.uniforms;
        u["uT"]!.value = t;
        u["uK"]!.value = k;
        u["uFront"]!.value = front;
        // REVISI v62 (TRANSISI MULUS): nilai sesudah DUAR berangkat dari nilai akhir fase barier lalu meluncur
        //  (dulu melompat seketika: arus masuk 1 → 0, panas 0,7 → 0,35 = barier "berkedip"/ceket)
        u["uIn"]!.value = pre ? sstep(D * 0.62, D * 0.72, at) : 1 - sstep(0, 0.25, bt);
        u["uHot"]!.value = pre ? charge * 0.7 : mix(0.7, 0.35, sstep(0, 0.25, bt)) * (1 - brk);
        u["uCrack"]!.value = pre ? sstep(D * 0.8, D, at) * 0.7 : 0.7 + 1.3 * sstep(0, 0.12, bt);
      };
      if (domeOn) {
        const gR = 0.3 + 0.7 * grow, // mulai dari cincin lebar di sekitar kaki (bukan bola kecil menyilaukan)
          domeIn = sstep(0.05, D * 0.4, at),
          hR = RB * bulge * gR;
        floor.position.set(cx, gy, cz);
        floor.scale.setScalar(RB); // corak lantai tetap ukuran penuh; menyebar dari kaki lewat uFront
        setU(floorMat, (pre ? 1 : 1 - 0.2 * sstep(0, 0.3, bt)) * hold);
        dome.position.set(cx, gy, cz);
        dome.scale.set(hR, HB * bulge * Math.max(0.002, rise * gR), hR);
        setU(
          domeMat,
          (0.9 + 0.1 * Math.sin(at * 11)) * hold * (0.25 + 0.75 * rise) * domeIn * (pre ? 1 : 1 - 0.5 * sstep(0, 0.3, bt)),
        );
        dome2.position.copy(dome.position);
        dome2.scale.set(hR * 1.012, HB * 1.012 * bulge * Math.max(0.002, rise * gR), hR * 1.012);
        // REVISI v59: lapis kedua memudar saat "mau meledak" (kurangi tumpukan layar penuh → tidak tersendat)
        setU(domeMat2, 0.45 * hold * rise * (pre ? 1 - 0.85 * charge : mix(0.15, 0.25, sstep(0, 0.3, bt))));
        dome2.visible = domeMat2.uniforms["uK"]!.value > 0.01;
        // cincin mantra naik menyusuri dinding kubah
        for (const [hm, ph] of [
          [halo, 0],
          [halo2, 0.5],
        ] as const) {
          const u = (at * 0.45 + ph) % 1,
            el = u * 1.35;
          hm.position.set(cx, gy + Math.sin(el) * HB * rise * gR, cz);
          hm.rotation.set(PI / 2, 0, 0);
          hm.scale.setScalar(RB * gR * Math.cos(el) * bulge);
          tint(hm, ph ? 0x2f8cff : 0x7cc4ff, 1.4 * Math.sin(u * PI) * rise * hold);
        }
      }
      if (floor2.visible) {
        floor2.position.set(cx, gy + 0.05, cz);
        floor2.rotation.y = -t * 1.3;
        floor2.scale.setScalar(6 + 10 * spread + 8 * charge);
        tint(floor2, AZL, (0.9 + charge * 1.5) * (pre ? 1 : 1 - sstep(0, 0.4, bt)));
      }
      if (pre) {
        fire.visible =
          fire2.visible =
          shock.visible =
          shock2.visible =
          crown.visible =
          scorch.visible =
          flash.visible =
            false;
        // REVISI v48: CAHAYA LEDAKAN MERAMBAT dari tubuh Firman memenuhi SELURUH barier sesaat sebelum meledak
        const lk = sstep(D * 0.76, D, at);
        if (lk > 0.001) {
          // REVISI v59: tanpa billboard pendar selebar layar (penyebab layar memutih & frame tersendat) — plasma
          //  naik mulus (uK & uHot dinaikkan bertahap, nilai akhirnya sama dengan awal fase ledakan → tanpa lompatan)
          const lr = RB * 0.97 * (1 - Math.pow(1 - lk, 2.2)) + 2;
          fire.visible = true;
          fire.position.set(cx, gy, cz);
          fire.scale.set(lr, Math.min(lr * (HB / RB), HB * 0.98), lr);
          fireMat.uniforms["uT"]!.value = t * 0.8;
          fireMat.uniforms["uK"]!.value = 0.7 * lk * lk * (3 - 2 * lk);
          fireMat.uniforms["uHot"]!.value = 0.8 + 0.3 * lk;
        }
        // REVISI v59: TANPA bola cahaya — tubuh Shadow sendiri yang makin BERCAHAYA (pendar ramping setinggi badan
        //  + sinar tepi biru), makin terang saat energi terkumpul
        const gather = sstep(0.3, D * 0.7, at),
          comp = sstep(D * 0.7, D - 0.05, at);
        core.visible = false;
        const by = A.y + 1.25,
          gk = 0.3 + 0.7 * gather;
        // pendar ramping mengikuti siluet badan (bukan bola) — tidak menembus tanah
        bb(cx, by, cz, 0.9 + comp * 0.3, 2.3 + comp * 0.3);
        put(glow, AZL, (0.35 + comp * 0.3) * gk);
        bb(cx, by + 0.1, cz, 1.6 + comp * 0.4, 2.9 + comp * 0.4);
        put(glow, 0x2d6bff, (0.25 + comp * 0.2) * gk);
        for (let i = 0; i < 10; i++) {
          const ph = (at * (0.6 + hash(i + 5100) * 0.5) + hash(i + 5101)) % 1,
            a2 = hash(i + 5102) * TAU + at * 0.8;
          bb(cx + Math.cos(a2) * 0.55, A.y + ph * 2.4, cz + Math.sin(a2) * 0.55, 0.22 + 0.2 * comp);
          put(glow, i % 2 ? AZL : 0x6fb4ff, Math.sin(ph * PI) * 0.9 * gk);
        }
        // pilar cahaya TIPIS menembus langit sesaat sebelum meledak
        const pk = sstep(D * 0.78, D - 0.1, at);
        pillar.visible = pillar2.visible = pk > 0.01;
        if (pillar.visible) {
          pillar.position.set(cx, gy, cz);
          pillar.scale.set(1.2 + pk * 2, 1400, 1.2 + pk * 2);
          pillarMat.uniforms["uT"]!.value = t;
          pillarMat.uniforms["uK"]!.value = pk;
          pillar2.position.set(cx, gy, cz);
          pillar2.scale.set(0.5, 1400, 0.5);
          (pillar2.material as THREE.ShaderMaterial).uniforms["uT"]!.value = t * 1.3;
          (pillar2.material as THREE.ShaderMaterial).uniforms["uK"]!.value = pk * 1.4;
        }
        if (eclipse.visible && gather > 0.05)
          chain(
            eclipse.position.x,
            eclipse.position.y - 40,
            eclipse.position.z,
            cx,
            sy + 3,
            cz,
            AZL,
            ek * 0.45 * gather,
            0,
            t,
            AZD,
          );
        // PILAR ARUS dari simpul lantai naik ke dinding barier (menyala bergiliran mengikuti muka corak)
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * TAU,
            rr = RB * grow * (i % 2 ? 0.5 : 0.965);
          const k = sstep(rr / R - 0.05, rr / R + 0.05, front) * (0.5 + 0.5 * rise);
          if (k < 0.01) continue;
          o.position.set(cx + Math.cos(a) * rr, gy, cz + Math.sin(a) * rr);
          o.rotation.set(0, 0, 0);
          o.scale.set(
            i % 2 ? 0.9 : 1.6,
            HB * (i % 2 ? 0.22 : 0.51) * (0.4 + 0.6 * rise) * (1 + charge * 0.4),
            i % 2 ? 0.9 : 1.6,
          );
          put(beam, i % 3 ? 0x2d5bff : 0x6f9bff, 0.65 * k * (1 + charge));
        }
        // kabut bayangan berputar di kaki Shadow
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * TAU + at * 1.2,
            rr = 2 + Math.sin(at * 3 + i) * 0.6;
          bb(
            cx + Math.cos(a) * rr,
            A.y + 0.3 + ((at * 0.9 + i / 18) % 1) * 1.4, // REVISI v59: kabut tetap di sekitar kaki (dulu naik di atas kepala)
            cz + Math.sin(a) * rr,
            1.2,
          );
          put(smoke, VOID, 0.55 * rise);
        }
        // partikel cahaya: keluar mengikuti corak, lalu TERSEDOT deras ke inti saat "mau meledak"
        const inK = sstep(D * 0.62, D * 0.72, at);
        for (let i = 0; i < 200; i++) {
          const a = hash(i) * TAU,
            spd = 0.35 + hash(i + 4) * 0.5 + inK * 1.6,
            ph = (at * spd + hash(i + 8)) % 1,
            u = inK > 0.5 ? 1 - ph : ph,
            r = RB * grow * u * 0.98 * (inK > 0.5 ? 1 : spread);
          const elv =
            hash(i + 2) < 0.5
              ? 0
              : Math.min(1, Math.max(0, (u - 0.2) * 1.2)) * hash(i + 3) * 0.6 * rise;
          bb(
            cx + Math.cos(a) * r * Math.cos(elv),
            gy + 0.5 + Math.sin(elv) * HB + (1 - u) * (sy + 1.5 - gy) * inK,
            cz + Math.sin(a) * r * Math.cos(elv),
            2.4 + inK * 2.5,
          );
          put(glow, i % 3 ? 0x3f6dff : i % 2 ? AZL : 0x2d5bff, Math.sin(ph * PI) * (0.6 + inK));
        }
      } else {
        // ===== REVISI v56 — "I AM ATOMIC" persis referensi Cid Kagenou: SATU KOLOM CAHAYA (1 lapis) selebar barier
        //  menembus langit — tekstur garis hujan cahaya tegak + pita bergelombang, BIBIR ASAP HITAM bergerigi di kakinya,
        //  cincin cahaya lembut menyebar di tanah. DIHAPUS: pilar kedua, billboard pendar raksasa (lapis ke-2),
        //  petir tanah, angin radiasi, petir naik, mahkota, pecahan berputar, lantai rune → jauh lebih ringan.
        // REVISI v63 — AKHIR LEDAKAN TIDAK LANGSUNG HILANG: menyala penuh sampai HOLD, lalu kolom MENGECIL mulus
        //  (melebar → menyempit) sampai jadi berkas cahaya tipis tepat di akhir skill (T2), berkas tipis itu meredup
        //  pelan selama kamera kembali ke Shadow (LINGER).
        const HOLD = Math.min(2.8, T2 * 0.55),
          shrink = sstep(HOLD, T2, bt),
          shK = Math.pow(shrink, 1.6), // mengecil bertahap (pelan di awal, makin cepat menjelang berkas tipis)
          bk = 1 - sstep(T2 + 0.15, T2 + LINGER, bt),
          hot = 1 - sstep(0.05, 1.3, bt);
        // REVISI v60 — TRANSISI: berkas cahaya keluar dari TUBUH SHADOW dulu (ramping, melesat ke atas menembus langit),
        //  lalu MELEBAR mulus (ease-out) sampai kolom tebal persis referensi; barier yang penuh cahaya menyusut bersamaan
        const shoot = 1 - Math.pow(1 - sstep(0, 0.55, bt), 3);
        const PH = mix(HB * 0.6, R * 3.8, shoot);
        const collapse = sstep(0, 0.6, bt);
        const widen = 1 - Math.pow(1 - sstep(0.12, 1.15, bt), 3);
        const PW_END = R * 0.85; // REVISI v61: kolom jauh lebih lebar (± selebar barier) persis referensi
        const thin = sstep(T2, T2 + LINGER, bt);
        const pw = mix(mix(mix(2.2, PW_END, widen), 2.6, shK), 0.9, thin);
        const pK = sstep(0, 0.12, bt) * bk;
        const yC = gy + R * 0.35;
        fire2.visible = crown.visible = scorch.visible = false;
        // REVISI v62: pilar tipis & percik cahaya fase barier MEMUDAR ±0,3 dtk (dulu lenyap di frame DUAR = ceket)
        const preK = 1 - sstep(0, 0.3, bt);
        pillar.visible = pillar2.visible = preK > 0.01;
        if (pillar.visible) {
          pillar.position.set(cx, gy, cz);
          pillar.scale.set(3.2, 1400, 3.2);
          pillarMat.uniforms["uT"]!.value = t;
          pillarMat.uniforms["uK"]!.value = preK;
          pillar2.position.set(cx, gy, cz);
          pillar2.scale.set(0.5, 1400, 0.5);
          (pillar2.material as THREE.ShaderMaterial).uniforms["uT"]!.value = t * 1.3;
          (pillar2.material as THREE.ShaderMaterial).uniforms["uK"]!.value = preK * 1.4;
          for (let i = 0; i < 200; i += 2) {
            const a = hash(i) * TAU,
              spd = 0.35 + hash(i + 4) * 0.5 + 1.6,
              ph = (at * spd + hash(i + 8)) % 1,
              u = 1 - ph,
              r = RB * u * 0.98;
            const elv = hash(i + 2) < 0.5 ? 0 : Math.min(1, Math.max(0, (u - 0.2) * 1.2)) * hash(i + 3) * 0.6;
            bb(
              cx + Math.cos(a) * r * Math.cos(elv),
              gy + 0.5 + Math.sin(elv) * HB + (1 - u) * (sy + 1.5 - gy),
              cz + Math.sin(a) * r * Math.cos(elv),
              4.9,
            );
            put(glow, i % 3 ? 0x3f6dff : i % 2 ? AZL : 0x2d5bff, Math.sin(ph * PI) * 1.6 * preK);
          }
        }
        fire.visible = collapse < 0.999;
        core.visible = flash.visible = true;
        column.visible = columnAura.visible = pK > 0.01;
        // (0) cahaya yang memenuhi barier → tersedot jadi kolom (sambung mulus dari uK 0,7 · uHot 1,4)
        if (fire.visible) {
          const fr = RB * 0.97 + 2 * (1 - collapse); // REVISI v62: sambung persis ukuran akhir fase barier
          fire.position.set(cx, gy + R * 0.25 * collapse, cz);
          fire.scale.set(fr, HB * 0.98 * (1 + 0.6 * collapse), fr);
          fireMat.uniforms["uT"]!.value = t * 0.8;
          fireMat.uniforms["uK"]!.value = 0.7 * (1 - collapse);
          fireMat.uniforms["uHot"]!.value = mix(1.1, 1.25, collapse); // REVISI v59: biru menyala, tidak memutih
        }
        // (1) KOLOM CAHAYA tunggal
        if (column.visible) {
          column.position.set(cx, gy, cz);
          column.scale.set(pw, PH, pw);
          colMat.uniforms["uT"]!.value = t;
          colMat.uniforms["uK"]!.value = pK;
          colMat.uniforms["uH"]!.value = hot;
          colMat.uniforms["uPH"]!.value = PH;
          colMat.uniforms["uPW"]!.value = PW_END;
          colMat.uniforms["uThin"]!.value = sstep(0.55, 1, shK);
          column.position.y = gy - 6; // REVISI v63: kaki kolom tertanam → tidak melayang di atas bukit pasir
          column.scale.y = PH + 6;
          columnAura.position.set(cx, gy, cz);
          // REVISI v63: aura biru terang lebih lebar (1,9 → 2,4 × kolom) — lembut, hanya di luar siluet kolom
          const AW = mix(2.4, 3.2, shK);
          columnAura.scale.set(pw * AW, PH, pw * AW);
          auraMat.uniforms["uT"]!.value = t;
          auraMat.uniforms["uK"]!.value = pK;
          auraMat.uniforms["uX0"]!.value = 1 / AW;
          // REVISI v65: aura biru MENYALA SAMPAI KE TANAH (dulu 30% bawah kolom kosong → kaki tidak biru, terutama saat mengecil).
          //  Aura (sisi belakang) tertutup depth rok asap → tidak lagi memutihkan asap.
          auraMat.uniforms["uB"]!.value = 0.012;
          // REVISI v58: kabut BIRU megah di kiri–kanan kaki kolom, memudar ke langit kobalt
          // REVISI v60: kabut sisi diredam & dinaikkan → tidak lagi memutihkan kaki kolom jadi bentuk "V"
          bb(cx, gy + pw * 1.6, cz, pw * 5.2, pw * 2.4);
          put(glow, 0x2f7cff, 0.16 * pK);
          bb(cx, gy + pw * 3.2, cz, pw * 6, pw * 3.8);
          put(glow, 0x1f46e0, 0.22 * pK);
          // REVISI v63: AURA BIRU TERANG menyelimuti kaki ledakan (kabut cahaya rendah melebar di atas tanah)
          bb(cx, gy + pw * 0.35, cz, pw * 3.6, pw * 1.1);
          put(glow, 0x4f9bff, 0.3 * pK * (1 - 0.6 * shK));
          bb(cx, gy + pw * 0.12, cz, pw * 2.6, pw * 0.42);
          put(glow, 0x9fd0ff, 0.22 * pK * (1 - 0.7 * shK));
        }
        // inti panas di kaki kolom (memudar cepat)
        core.position.set(cx, gy + pw * 0.3, cz);
        core.scale.set(pw * 0.3, pw * 0.3, pw * 0.3);
        (core.material as THREE.MeshBasicMaterial).opacity = 0.3 * hot * bk;
        // kilat singkat biru + kilau anamorfik tipis (tanpa billboard selebar layar)
        (flash.material as THREE.MeshBasicMaterial).color.setHex(0x5f9dff);
        flash.position.copy(cam);
        flash.scale.setScalar(20);
        // REVISI v62: kilat & pendar DUAR naik dalam ±0,1 dtk (dulu muncul penuh di 1 frame = sentakan)
        (flash.material as THREE.MeshBasicMaterial).opacity =
          0.32 * sstep(0, 0.08, bt) * (1 - sstep(0.08, 0.45, bt));
        const fk = sstep(0, 0.12, bt) * (1 - sstep(0.12, 0.9, bt));
        if (fk > 0.01) {
          bb(cx, yC, cz, R * 0.4 * (1 + 0.5 * (1 - fk)));
          put(glow, WHITE, 0.8 * fk);
          bb(cx, yC, cz, R * 2.2 * (0.6 + 0.4 * fk), R * 0.03);
          put(glow, CYN, 1.2 * fk);
        }
        // (2) ROK ASAP HITAM PEKAT bergerigi di kaki kolom — REVISI v62 (dulu v61 tanah cokelat), satu mesh
        //  mengikuti lebar kolom saat melebar; tinggi ±0,3 lebar kolom
        {
          // REVISI v65: asap TIDAK hilang saat kolom mengecil — ikut MENGECIL bersama kolom, baru memudar saat jadi berkas tipis
          const rk = sstep(0.25, 0.8, bt) * bk * (1 - sstep(0.0, 0.5, thin));
          atomRok.visible = rk > 0.01;
          if (atomRok.visible) {
            // REVISI v63: atas pita TEPAT di dinding kolom (dulu 1,07 × → ada celah tanah di kiri-kanan kolom),
            //  pangkal tertanam 25% di bawah tanah & melebar ke luar → asap menyatu dengan kaki ledakan
            const sr = pw * 1.004,
              SH = ((pw * 0.3) / 0.75) * Math.max(0.05, Math.min(1, rk * 1.6));
            atomRok.position.set(cx, gy - SH * 0.25, cz);
            atomRok.scale.set(sr, SH, sr);
            rokMat.uniforms["uT"]!.value = t;
            rokMat.uniforms["uK"]!.value = Math.min(1, rk * 4);
          }
        }
        // REVISI v64 — ASAP OBSIDIAN BERVOLUME menempel di kaki kolom + CAHAYA BIRU di kaki & tengah kolom
        {
          const rk2 = sstep(0.2, 0.7, bt) * bk * (1 - sstep(0.0, 0.5, thin)); // REVISI v65: ikut mengecil
          v.set(cam.x - cx, 0, cam.z - cz);
          const cl = Math.hypot(v.x, v.z) || 1;
          const tx = v.x / cl, tz = v.z / cl;
          // REVISI v65: billboard cahaya DIAM di depan kolom (sabuk tengah & bulatan terang yang tidak bergerak) DIHAPUS.
          //  Cahaya biru di kaki kini dari shader kolom (mengalir), aura sisi sampai tanah & pendar tanah di LUAR asap
          //  (pendar tidak lagi ditaruh di atas asap → asap tetap hitam pekat). Hanya pendar rendah di belakang asap.
          const lowK = pK * (1 - 0.5 * sstep(0.0, 1.0, thin));
          bb(cx - tx * pw * 0.2, gy + pw * 0.55, cz - tz * pw * 0.2, pw * 3.4, pw * 1.1);
          put(glowTop, 0x2f74ff, 0.42 * lowK);
          // gumpalan asap: 3 baris bertumpuk tepat di dinding kolom (sisi yang menghadap kamera), mendidih & bergulung
          // REVISI v65: gumpalan sprite lembut DIMATIKAN (membuat kaki kolom tampak buram/berasap) → bibir ledakan kini
          //  murni rok bergerigi hitam yang TEGAS seperti referensi (rok shader di atas). Kode disimpan bila diperlukan lagi.
          const PUFF_ROWS: number = 0;
          if (rk2 > 0.01)
            for (let row = 0; row < PUFF_ROWS; row++) {
              const N = 64 - row * 12;
              for (let i = 0; i < N; i++) {
                const h0 = hash(i * 7 + row * 131 + 5000);
                const a = (i / N) * TAU + row * 0.37 + t * (row % 2 ? 0.018 : -0.014) + h0 * 0.05;
                const dx = Math.cos(a), dz = Math.sin(a);
                const facing = dx * tx + dz * tz;
                if (facing < -0.25) continue; // sisi di balik kolom tak terlihat
                const boil = Math.sin(t * (1.2 + h0 * 1.4) + h0 * 9);
                const life = (t * (0.12 + 0.08 * h0) + h0) % 1;
                const rr = pw * (1.05 + 0.03 * row + 0.04 * h0);
                const sz = pw * (0.5 - 0.1 * row) * (0.85 + 0.3 * h0) * (1 + 0.08 * boil) * (row === 2 ? 0.75 + 0.4 * life : 1);
                const yy = gy + pw * (0.07 + 0.09 * row) + (row === 2 ? life * pw * 0.08 : boil * pw * 0.01);
                const kk = rk2 * Math.min(1, (facing + 0.25) * 3) * (row === 2 ? Math.sin(life * PI) : 1);
                const sc0 = row === 0 ? 0x010205 : row === 1 ? (i % 3 ? 0x020308 : 0x04060f) : 0x060914; // REVISI v65: hitam pekat
                bb(cx + dx * rr, yy, cz + dz * rr, sz, sz * 0.8);
                put(smokeTop, sc0, kk);
                // lapis kedua sedikit bergeser → gumpalan padat, tidak tembus pandang
                bb(cx + dx * rr * 1.01, yy - sz * 0.08, cz + dz * rr * 1.01, sz * 0.8, sz * 0.62);
                put(smokeTop, sc0, kk);
                // pinggir atas gumpalan disinari biru dari kolom (memberi bentuk 3D)
                // REVISI v65: titik-titik biru di pinggir asap DIHAPUS (membuat asap berbintik biru, tidak natural)
              }
            }
        }
        // percik cahaya halus naik di dalam kolom (kecil, murah)
        for (let i = 0; i < 50; i++) {
          const ph = (t * (0.3 + hash(i + 3000) * 0.4) + hash(i + 3001)) % 1,
            a = hash(i + 3002) * TAU,
            rr = pw * (1.02 + 0.04 * hash(i + 3003)); // di permukaan (kolom kini solid)
          bb(
            cx + Math.cos(a) * rr,
            gy + ph * PH * 0.8,
            cz + Math.sin(a) * rr,
            3 + hash(i + 3004) * 4,
          );
          put(glow, i % 3 ? AZL : WHITE, 0.8 * Math.sin(ph * PI) * pK);
        }
        // PECAHAN KRISTAL barier: terlempar keluar saat barier pecah (sekali, lalu hilang)
        if (bt < 3.2)
          for (let i = 0; i < 120; i++) {
            const a = hash(i + 900) * TAU,
              el = hash(i + 901) * 1.45,
              sp2 = 0.5 + hash(i + 902) * 0.9,
              tt = Math.max(0, bt - hash(i + 903) * 0.1);
            const d = RB * (1 + tt * sp2 * 0.08),
              yy = gy + Math.sin(el) * HB + tt * sp2 * 110 - tt * tt * 30;
            o.position.set(
              cx + Math.cos(a) * Math.cos(el) * d,
              yy,
              cz + Math.sin(a) * Math.cos(el) * d,
            );
            o.rotation.set(t * (1 + hash(i) * 3), t * (2 + hash(i + 1) * 2), hash(i + 2) * TAU);
            o.scale.setScalar(R * (0.025 + hash(i + 904) * 0.05));
            put(shard, i % 3 ? 0x5f8cff : i % 2 ? AZL : WHITE, (1 - sstep(0.9, 2.5, tt)) * 1.4);
          }
        // (3)+(4) CINCIN RADIASI, ANGIN CAHAYA & GELOMBANG KEJUT — REVISI v59: digambar di piringan yang MENEMPEL
        //  MEDAN (groundFx) dengan rumus sama seperti v58 → tidak lagi tenggelam di balik bukit pasir
        groundFx.visible = true;
        groundFx.position.set(cx, gy, cz);
        const gu = gfMat.uniforms;
        gu["uT"]!.value = t;
        gu["uBt"]!.value = bt;
        const rings = gu["uRing"]!.value as THREE.Vector2[];
        for (let w = 0; w < 6; w++) {
          const s0 = 0.08 + w * 0.55,
            u = sstep(s0, s0 + 2.6, bt);
          if (u <= 0.001 || u >= 0.999) {
            rings[w]!.set(1, 0);
            continue;
          }
          const e = 1 - (1 - u) * (1 - u);
          rings[w]!.set(
            R * (0.15 + 2.25 * e),
            Math.pow(1 - u, 1.2) * sstep(s0, s0 + 0.1, bt) * (0.6 + 0.4 * bk),
          );
        }
        gu["uWK"]!.value = sstep(0.05, 0.3, bt) * bk * (1 - 0.7 * shK);
        // REVISI v63: aura biru & pusaran angin mulai TEPAT dari dinding kolom (di depan tertutup rok asap) → tanpa jeda tanah gelap
        (gu["uSwirl"]!.value as THREE.Vector2).set(pw, sstep(0.1, 0.6, bt) * bk * (1 - sstep(0.0, 0.7, thin))); // REVISI v65: tetap biru saat mengecil
        const sw = 1 - Math.pow(1 - sstep(0, 2.8, bt), 2);
        (gu["uShock"]!.value as THREE.Vector2).set(
          R * (0.3 + 2.3 * sw),
          bk * (1 - sstep(0.7, 1, sw)) * sstep(0, 0.15, bt), // REVISI v62: tidak muncul penuh seketika
        );
        // REVISI v62: cincin biru di kaki kolom DIHAPUS (diganti rok asap hitam)
        (gu["uBase"]!.value as THREE.Vector2).set(pw * 1.12, 0);
        shock.visible = shock2.visible = false;
        // percik cahaya kecil di tanah dalam barier
        for (let i = 0; i < 40; i++) {
          const a = hash(i + 3700) * TAU,
            rr = R * (0.3 + 0.68 * hash(i + 3701)),
            tw = Math.max(0, Math.sin(t * (3 + hash(i + 3702) * 4) + i));
          bb(cx + Math.cos(a) * rr, gy + 1.5, cz + Math.sin(a) * rr, 3.5);
          put(glow, i % 2 ? CYN : AZL, tw * pK * 0.9);
        }
      }
    }
    for (const m of pools) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  /** REVISI v49 — PRA-KOMPILASI shader ultimate: semua mesh raksasa (kubah, jamur, batang, gelombang kejut, kilat)
   *  dulu baru pertama kali tampil TEPAT saat DUAR → GPU mengompilasi belasan shader di frame itu = "ceket"/tersendat.
   *  Kini dikompilasi sekali di awal pertarungan Shadow (selagi tersembunyi kembali sesudahnya). */
  function prewarm(compile: (o: THREE.Object3D) => void) {
    const rv = root.visible;
    root.visible = true;
    for (const m of big) m.visible = true;
    try {
      compile(root);
    } finally {
      hideBig();
      root.visible = rv;
    }
  }
  return { root, update, prewarm };
}