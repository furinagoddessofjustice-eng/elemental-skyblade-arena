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
/** sabit tebasan: inti putih-biru, badan hitam (dikalikan warna), ekor memudar */
function crescentTexture() {
  const S = 256,
    { c, x } = canvas(S);
  x.translate(S / 2, S / 2);
  for (let i = 0; i < 40; i++) {
    const k = i / 39,
      a0 = -PI * 0.5,
      a1 = -PI * 0.5 + PI * (0.25 + 0.75 * k);
    x.strokeStyle = `rgba(255,255,255,${0.04 + 0.5 * k * k})`;
    x.lineWidth = 2 + 16 * (1 - Math.abs(k - 0.85) * 1.6);
    x.beginPath();
    x.arc(0, 0, S * 0.42 - (1 - k) * 18, a0, a1);
    x.stroke();
  }
  x.strokeStyle = "rgba(255,255,255,1)";
  x.lineWidth = 3;
  x.beginPath();
  x.arc(0, 0, S * 0.43, -PI * 0.5, PI * 0.5);
  x.stroke();
  return new THREE.CanvasTexture(c);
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
  // heksagram + segitiga bertumpuk
  x.lineWidth = S / 300;
  for (let k = 0; k < 2; k++) {
    x.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (i / 3) * TAU + k * PI / 3 - PI / 2;
      const px = Math.cos(a) * C * 0.78,
        py = Math.sin(a) * C * 0.78;
      if (i) x.lineTo(px, py);
      else x.moveTo(px, py);
    }
    x.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    x.beginPath();
    x.moveTo(Math.cos(a) * C * 0.22, Math.sin(a) * C * 0.22);
    x.lineTo(Math.cos(a) * C * 0.5, Math.sin(a) * C * 0.5);
    x.stroke();
  }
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
  for (const [r, n, amp] of [[0.905, 96, 0.018], [0.67, 64, 0.016]] as const) {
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
  // heksagram & bintang 12 di pusat
  x.lineWidth = S / 320;
  for (let k = 0; k < 2; k++) {
    x.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (i / 3) * TAU + (k * PI) / 3 - PI / 2;
      if (i) x.lineTo(Math.cos(a) * C * 0.44, Math.sin(a) * C * 0.44);
      else x.moveTo(Math.cos(a) * C * 0.44, Math.sin(a) * C * 0.44);
    }
    x.stroke();
  }
  x.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * TAU,
      r = C * (i % 2 ? 0.16 : 0.29);
    if (i) x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else x.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  x.stroke();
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
/** REVISI v41: barier SATU lapis — perisai kristal heksagonal: fresnel tepi, garis heksa tipis, sel menyala acak,
 *  cincin pindai naik, tirai aurora vertikal, pita rune di kaki kubah; uCrack = retak putih-panas sebelum pecah. */
function domeMaterial(runeTex: THREE.Texture, circ: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uT: { value: 0 },
      uK: { value: 0 },
      uRune: { value: runeTex },
      uCirc: { value: circ },
      uCol: { value: new THREE.Color(AZ) },
      uCol2: { value: new THREE.Color(0x5fe8ff) },
      uHot: { value: 0 },
      uCrack: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uT; varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying vec3 vW;
      void main(){
        vUv = uv;
        vec3 pos = position + normal * sin(position.y * 14.0 + position.x * 6.0 - uT * 2.2) * 0.003;
        vec4 wp = modelMatrix * vec4(pos,1.0);
        vW = position;
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    // REVISI v42: SIHIR AIR BERSIRKUIT — jalur sirkuit menyambung di seluruh kubah, cahaya mengalir di jalur seperti
    //  arus air, riak kaustik air, pita rune di kaki, mahkota lingkaran sihir di puncak. Satu lapis saja.
    fragmentShader: /* glsl */ `
      uniform float uT; uniform float uK; uniform float uHot; uniform float uCrack; uniform sampler2D uRune; uniform sampler2D uCirc; uniform vec3 uCol; uniform vec3 uCol2;
      varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying vec3 vW;
      void main(){
        float fr = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
        vec2 cu = vec2(vUv.x * 14.0, vUv.y * 4.2);
        float cir = texture2D(uCirc, cu).r;
        float cir2 = texture2D(uCirc, cu * 2.3 + vec2(0.37, 0.11)).r * 0.45;
        // arus cahaya mengalir di sepanjang jalur sirkuit (naik & memutar)
        float flow = pow(0.5 + 0.5 * sin(vUv.y * 60.0 - uT * 4.0 + sin(vUv.x * 6.2831 * 7.0) * 3.0), 6.0);
        float flow2 = pow(0.5 + 0.5 * sin(vUv.x * 6.2831 * 22.0 + uT * 2.5 + vUv.y * 9.0), 8.0);
        // kaustik air
        vec2 q = vW.xz * 9.0 + vec2(vW.y * 6.0);
        float ca = sin(q.x + sin(q.y * 1.3 + uT * 1.1) * 1.7) * sin(q.y * 1.1 + sin(q.x * 0.9 - uT * 1.4) * 1.7);
        float caus = pow(abs(ca), 0.35) * 0.18;
        float baseBand = smoothstep(0.08, 0.0, vUv.y);
        float rune = texture2D(uRune, fract(vec2(vUv.x * 18.0 - uT * 0.03, vUv.y * 12.0))).r * baseBand;
        float top = smoothstep(0.9, 1.0, vUv.y) * 0.4;
        float lines = cir * (0.35 + 1.4 * max(flow, flow2)) + cir2 * (0.25 + 0.6 * flow);
        float al = fr * 0.7 + lines * (0.55 + 0.45 * fr) + caus * (0.4 + fr) + rune * 0.9 + top + 0.02;
        vec3 col = mix(uCol, uCol2, clamp(caus * 2.0 + flow * cir * 0.6 + fr * 0.3, 0.0, 1.0));
        col = mix(col, vec3(0.85, 0.97, 1.0), clamp(cir * max(flow, flow2) * 0.7 + rune * 0.4 + uHot * 0.8, 0.0, 1.0));
        al += uCrack * lines * 1.2;
        gl_FragColor = vec4(col * (1.0 + uHot * 1.6), clamp(al, 0.0, 1.0) * uK);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
}
/** bola api atom biru: inti putih panas, turbulensi, tepi biru */
function fireMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uK: { value: 0 } },
    vertexShader: /* glsl */ `
      uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      float n3(vec3 p){ return sin(p.x*1.7+uT*2.3)*sin(p.y*2.1-uT*1.9)*sin(p.z*1.9+uT*1.7); }
      void main(){
        vP = position;
        vec3 pos = position * (1.0 + 0.09 * n3(position * 3.0));
        vec4 wp = modelMatrix * vec4(pos,1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uT; uniform float uK; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        float f = abs(dot(normalize(vN), normalize(vV)));
        float tur = 0.5 + 0.5 * sin(vP.x*9.0 + uT*4.0) * sin(vP.y*11.0 - uT*5.0) * sin(vP.z*8.0 + uT*3.0);
        vec3 hot = vec3(0.62, 0.82, 1.0), mid = vec3(0.22, 0.42, 1.0), rim = vec3(0.36, 0.1, 0.85);
        vec3 col = mix(rim, mix(mid, hot, smoothstep(0.7, 1.0, f)), smoothstep(0.1, 0.6, f + tur * 0.25));
        float ring = smoothstep(0.25, 0.0, abs(f - 0.55 - 0.1 * sin(uT * 2.0)));
        col = mix(col, vec3(0.05, 0.12, 0.55), (1.0 - tur) * 0.45 * (1.0 - f));
        gl_FragColor = vec4(col * (0.55 + tur * 0.85 + ring * 0.3), uK * (0.2 + 0.5 * f + 0.15 * tur));
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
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
  const flame = inst(new THREE.PlaneGeometry(1, 1).translate(0, 0.42, 0), additive(flameTex), 420, 7);
  const smoke = inst(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, map: smokeTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    700,
    6,
  );
  const cresc = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), additive(crescTex), 96, 7);
  // badan sabit HITAM (blending normal) di bawah tepi emas/biru → bayangan pekat
  const crescDark = inst(
    new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffffff, map: crescTex, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    96,
    6,
  );
  const sigil = inst(new THREE.PlaneGeometry(1, 1), additive(runeSm), 80, 6);
  const floorSigil = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), additive(runeSm), 40, 5);
  const circSigil = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), additive(circTex), 60, 5);
  const beam = inst(new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, 0.5, 0), additive(glowTex, 0.9), 220, 6);
  // REVISI v40: benang slime biru tipis (Q) — silinder 4 sisi, aditif terang
  const thread = inst(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0), additive(null, 0.95), 1100, 6);
  // REVISI v41: duri slime HITAM (C) — badan hitam melengkung + selubung biru (sisi belakang, aditif) = tepi aura biru
  const spikeGeo = (() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 14; i++) {
      const y = i / 14;
      pts.push(new THREE.Vector2(Math.max(0.002, Math.pow(1 - y, 1.25) * (1 + 0.14 * Math.sin(y * 15))), y));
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
  const spike = inst(spikeGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 220, 5);
  const spikeRim = inst(spikeGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, fog: false }), 220, 4);
  // darah: tetes (bola kecil, blending normal) + genangan di tanah
  const drop = inst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, fog: false }), 520, 6);
  const splat = inst(new THREE.CircleGeometry(1, 12).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, map: smokeTex, transparent: true, depthWrite: false, fog: false }), 260, 5);
  // cincin simpul ikatan benang di tubuh musuh
  const ring = inst(new THREE.TorusGeometry(1, 0.03, 4, 32), additive(null, 1), 90, 6);
  const link = inst(
    new THREE.TorusGeometry(0.16, 0.045, 6, 12).scale(1.5, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }),
    1600,
    5,
  );

  // ---------------- ULTIMATE (mesh tunggal, raksasa)
  const R = FIRMAN_SHADOW.ult.r;
  const domeMat = domeMaterial(runeTex, circTile);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 36, 0, TAU, 0, PI / 2), domeMat);
  dome.frustumCulled = false;
  dome.renderOrder = 4;
  root.add(dome);
  const domeMat2 = domeMaterial(runeTex, circTile);
  domeMat2.uniforms["uCol"]!.value.set(AZD);
  const dome2 = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, TAU, 0, PI / 2), domeMat2);
  dome2.frustumCulled = false;
  dome2.renderOrder = 4;
  root.add(dome2);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 128).rotateX(-PI / 2), additive(circTex, 1));
  floor.frustumCulled = false;
  floor.renderOrder = 4;
  root.add(floor);
  const floor2 = new THREE.Mesh(new THREE.CircleGeometry(1, 128).rotateX(-PI / 2), additive(circTex, 1));
  floor2.frustumCulled = false;
  floor2.renderOrder = 4;
  root.add(floor2);
  // dua cincin mantra biru yang mengorbit kubah (seperti bingkai jam astronomi)
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1, 0.006, 6, 160), additive(null, 1));
  halo.frustumCulled = false;
  root.add(halo);
  const halo2 = new THREE.Mesh(new THREE.TorusGeometry(1, 0.005, 6, 160), additive(null, 1));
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
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.5, 64), new THREE.MeshBasicMaterial({ color: 0x02030a, transparent: true, opacity: 1, depthWrite: false, fog: false }));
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
  const fireMat = fireMaterial();
  const fire = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 5), fireMat);
  fire.frustumCulled = false;
  fire.renderOrder = 8;
  root.add(fire);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), new THREE.MeshBasicMaterial({ color: WHITE, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  core.frustumCulled = false;
  core.renderOrder = 9;
  root.add(core);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1, 1, 40, 8, true).translate(0, 0.5, 0), fireMaterial());
  stem.frustumCulled = false;
  root.add(stem);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24).scale(1.6, 0.75, 1.6), fireMaterial());
  cap.frustumCulled = false;
  root.add(cap);
  const capRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 10, 96).rotateX(PI / 2), fireMaterial());
  capRing.frustumCulled = false;
  root.add(capRing);
  const shock = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 128).rotateX(-PI / 2), additive(glowTex, 1));
  shock.frustumCulled = false;
  root.add(shock);
  const shock2 = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 128).rotateX(-PI / 2), additive(null, 1));
  shock2.frustumCulled = false;
  root.add(shock2);
  const scorch = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-PI / 2), additive(runeTex, 1));
  scorch.frustumCulled = false;
  root.add(scorch);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.MeshBasicMaterial({ color: WHITE, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, fog: false }));
  flash.frustumCulled = false;
  root.add(flash);
  const big: THREE.Object3D[] = [dome, dome2, floor, floor2, halo, halo2, eclipse, fire, core, stem, cap, capRing, shock, shock2, scorch, flash];
  const spikeOn = (S: NonNullable<Game["firman"]["shadow"]>) => !!S.spikes;
  const hideBig = () => big.forEach((m) => (m.visible = false));
  hideBig();
  const tint = (m: THREE.Mesh, c: number, k: number) => (m.material as THREE.MeshBasicMaterial).color.set(c).multiplyScalar(Math.max(0, k));
  const fireK = (m: THREE.Mesh, t: number, k: number) => {
    const u = (m.material as THREE.ShaderMaterial).uniforms;
    u["uT"]!.value = t;
    u["uK"]!.value = k;
  };

  const cam = new THREE.Vector3(),
    camQ = new THREE.Quaternion();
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
  const chain = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, c: number, k: number, wob = 0, t = 0, c2 = -1) => {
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
  const crescent = (x: number, y: number, z: number, yaw: number, r: number, tilt: number, sw: number, cEdge: number, k: number, dark = 1) => {
    o.position.set(x, y, z);
    // FIX v39: bidang sabit menonjol ke +X lokal → rotasi (yaw − 90°) membuat lengkungnya tepat di DEPAN tubuh
    o.rotation.set(0, yaw - PI / 2, 0);
    o.rotateX(tilt);
    o.scale.set(r * 2, 1, r * 2 * sw);
    if (dark > 0) put(crescDark, VOID, k * dark);
    o.scale.multiplyScalar(1.05);
    put(cresc, cEdge, k * 1.25);
  };

  function update(g: Game, t: number, camera: THREE.Camera) {
    for (const m of pools) m.count = 0;
    const S = g.firman?.shadow;
    if (!S || (!S.on && !S.atomic && !S.threads && !spikeOn(S) && !S.tele.length && !S.slashes.length && !S.blood.length && !S.gaze.length)) {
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
        bb(p.x + bx * (0.55 + u * 0.45) + lx * sd * rr, py + 0.15 + u * (2.5 + od * 1.0), p.z + bz * (0.55 + u * 0.45) + lz * sd * rr, (0.6 + u * 0.9) * (1 + od * 0.4));
        put(smoke, VOID, (0.46 + od * 0.24) * mk * Math.sin(u * PI));
      }
      // sulur bayangan tipis dari bahu & punggung, mengalir naik ke belakang
      for (let i = 0; i < 12; i++) {
        const u = (t * 0.85 + i / 12) % 1,
          sd = i % 2 ? 1 : -1,
          w = Math.sin(t * 3 + i) * 0.12;
        bb(p.x + bx * (0.3 + u * 0.7) + lx * sd * (0.3 + w), py + 1.35 + u * 1.5, p.z + bz * (0.3 + u * 0.7) + lz * sd * (0.3 + w), 0.32 - u * 0.18);
        put(smoke, VOID, 0.7 * mk * (1 - u));
      }
      // pendar biru lembut di balik tubuh (siluet menyala, bukan kabut di depan)
      bb(p.x + bx * 0.6, py + 1.2, p.z + bz * 0.6, 2.4 + od * 0.8, 3.0 + od);
      put(glow, AZD, (0.35 + od * 0.2) * mk);
      // lidah api biru menjilat dari ujung jubah — makin besar & pekat saat Sovereign (T)
      const nF = 12 + od * 10;
      for (let i = 0; i < nF; i++) {
        const ph = (t * 1.6 + hash(i) * 5) % 1,
          a = (i / nF) * TAU + Math.sin(t * 0.7 + i) * 0.3;
        const rr = 0.42 + hash(i + 4) * 0.2;
        fl(p.x + Math.cos(a) * rr, py + 0.02 + ph * 0.25, p.z + Math.sin(a) * rr, (0.2 + hash(i + 2) * 0.12) * (1 - ph * 0.5) * (1 + od * 0.5), (0.45 + hash(i + 7) * 0.3) * (1 - ph * 0.4) * (1 + od * 0.9));
        put(flame, i % 4 ? AZ : AZL, mk * 0.85 * Math.sin((1 - ph) * PI * 0.9 + 0.1));
      }
      for (let i = 0; i < 14; i++) {
        const ph = (t * 0.9 + hash(i) * 7) % 1,
          a = hash(i + 3) * TAU + t * 0.4;
        bb(p.x + Math.cos(a) * (0.4 + hash(i + 9) * 0.5), py + 0.1 + ph * 2.6, p.z + Math.sin(a) * (0.4 + hash(i + 9) * 0.5), 0.14 * (1 - ph));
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
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU + t * 1.6,
            r = 1.0 + Math.sin(t * 3 + i) * 0.15;
          bb(p.x + Math.cos(a) * r, py + 0.4 + ((t * 0.8 + i / 12) % 1) * 2.2, p.z + Math.sin(a) * r, 0.55);
          put(smoke, VOID, 0.75);
          bb(p.x + Math.cos(a + 0.3) * r * 0.9, py + 0.6 + Math.sin(t * 2 + i) * 0.5, p.z + Math.sin(a + 0.3) * r * 0.9, 0.22);
          put(glow, AZL, 0.7);
        }
        bb(p.x, py + 1.1, p.z, 3.4);
        put(glow, AZD, 0.4);
      }
      // berubah wujud: pilar bayangan naik dari kaki
      if (S.morph < FIRMAN_SHADOW.morph + 0.4) {
        const k = 1 - sstep(FIRMAN_SHADOW.morph * 0.6, FIRMAN_SHADOW.morph + 0.4, S.morph);
        o.position.set(p.x, py, p.z);
        o.rotation.set(0, 0, 0);
        o.scale.set(1.3, 9 * sstep(0, 0.5, S.morph), 1.3);
        put(beam, AZ, k);
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * TAU + S.morph * 4;
          bb(p.x + Math.cos(a) * 1.4 * (1 - k * 0.5), py + 0.3 + S.morph * 2.5 + hash(i) * 0.8, p.z + Math.sin(a) * 1.4 * (1 - k * 0.5), 0.9);
          put(smoke, VOID, k * 0.9);
        }
      }
      // terbang: jejak kabut di bawah kaki
      if (S.air) {
        for (let i = 0; i < 5; i++) {
          bb(p.x + (hash(i + t) - 0.5) * 0.4, py - 0.3 - i * 0.35, p.z + (hash(i * 3 + t) - 0.5) * 0.4, 0.9 - i * 0.12);
          put(smoke, VOID, 0.55 - i * 0.09);
          bb(p.x, py - 0.2 - i * 0.35, p.z, 0.35);
          put(glow, AZ, 0.4 - i * 0.07);
        }
      }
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
      const life = s.k === 3 ? 0.4 : s.k === 4 ? 0.5 : s.k === 5 ? 0.28 : s.k >= 10 ? 0.38 : 0.32,
        u = clamp01(s.t / life);
      if (u >= 1) continue;
      const k = (1 - u) * (1 - u);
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
        // T: 8 jurus — sabit lebih besar, HITAM PEKAT (lapisan gelap ganda) + aura biru
        const m = s.k - 10;
        const tilts = [0.5, -0.55, 0.05, 0.9, 0, -0.9, 0.1, 1.3];
        const sw = m % 2 ? -1 : 1,
          rr = s.r * (m === 7 ? 1.05 : 0.85);
        const ax = me && u < 0.6 ? p.x : s.x,
          az = me && u < 0.6 ? p.z : s.z,
          ay = me && u < 0.6 ? py + 1.1 : s.y;
        const sweep = (u - 0.3) * 0.6 * sw;
        if (m === 4) {
          // putaran: cincin sabit penuh mengelilingi tubuh
          for (let j = 0; j < 4; j++) crescent(ax, ay - 0.2, az, s.yaw + (j * PI) / 2 + u * 3, rr * 0.75, 0.05, 1, j % 2 ? AZ : AZL, k, 1.2);
          continue;
        }
        crescent(ax + fx * 0.35, ay - 0.08, az + fz * 0.35, s.yaw - sweep - 0.2 * sw, rr * 1.1, (tilts[m] ?? 0) * sw, sw, AZD, k * 0.8, 1.3);
        crescent(ax + fx * 0.5, ay, az + fz * 0.5, s.yaw - sweep, rr, (tilts[m] ?? 0) * sw, sw, AZL, k * 1.1, 1.2);
        continue;
      }
      const tilts = [0.45, -0.5, 0.12, 0];
      const sw = s.k === 1 ? -1 : 1,
        rr = s.k === 3 ? 2.4 : s.r * 0.8;
      const ax = me && u < 0.6 ? p.x : s.x,
        az = me && u < 0.6 ? p.z : s.z,
        ay = me && u < 0.6 ? py + 1.1 : s.y;
      const sweep = (u - 0.3) * 0.5 * sw;
      crescent(ax + fx * 0.35, ay - 0.08, az + fz * 0.35, s.yaw - sweep - 0.18 * sw, rr * 1.06, (tilts[s.k] ?? 0) * sw, sw, AZD, k * 0.75, 0.9);
      crescent(ax + fx * 0.5, ay, az + fz * 0.5, s.yaw - sweep, rr, (tilts[s.k] ?? 0) * sw, sw, AZ, k, 0.8);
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
        crescent(w.x + fx * (d - 0.6), py + 1.0, w.z + fz * (d - 0.6), w.yaw, 2.6, 0, 1, AZD, k * 0.8, 1);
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
        fl(e.x + Math.cos(a) * rr, 0.05 + ph * h * 0.5, e.z + Math.sin(a) * rr, 0.35 + e.r * 0.15, (0.7 + e.r * 0.3) * (1 - ph * 0.5));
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
        bb(tp.ox + Math.cos(a) * u * 1.2, tp.y + 0.4 + hash(i + 3) * 1.6, tp.oz + Math.sin(a) * u * 1.2, 0.5);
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
        by = (g.explore ? g.exploreY ?? 0 : 0) + 0.05;
      const seg = (ax: number, ay: number, az: number, bx: number, by2: number, bz: number, w: number, c: number, k: number) => {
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
      for (let i = 0; i < pts.length; i++) {
        const P = pts[i]!,
          hs = i * 7.3 + (b.a0 ?? 0),
          grow = sstep(P.d, P.d + 0.24, b.t);
        const topY = by + Q.len * (0.85 + hash(hs) * 0.3),
          upY = by + Q.len * (0.55 + hash(hs + 1) * 0.25);
        // portal / sigil asal
        const oy = P.up ? by + 0.04 : topY;
        o.position.set(P.x, oy, P.z);
        o.rotation.set(0, t * (i % 2 ? 1.4 : -1.4), 0);
        o.scale.setScalar(2.6 * sstep(P.d - 0.15, P.d, b.t));
        put(circSigil, P.up ? AZ : AZL, 0.95 * end);
        if (!P.up) {
          bb(P.x, topY, P.z, 2.2 * sstep(P.d - 0.15, P.d, b.t));
          put(glow, AZ, 0.7 * end);
        }
        if (grow <= 0.01) continue;
        // ujung benang bergerak: turun ke tanah / naik ke langit
        const y0 = P.up ? by + 0.05 : topY,
          y1 = P.up ? mix(by + 0.05, upY, grow) : mix(topY, by + 0.05, grow);
        const flick = 0.85 + 0.15 * Math.sin(t * 29 + i * 3.1);
        seg(P.x, y0, P.z, P.x, y1, P.z, 0.03, WHITE, end * 1.2 * flick);
        seg(P.x, y0, P.z, P.x, y1, P.z, 0.11, AZ, end * 0.5 * flick);
        seg(P.x, y0, P.z, P.x, y1, P.z, 0.2, AZD, end * 0.12);
        // dua benang spiral memilin di sekeliling inti (emas pucat & biru muda) — kesan mewah
        const N = 12,
          L = y1 - y0;
        for (let h2 = 0; h2 < 2; h2++) {
          let px = P.x + Math.cos(h2 * PI) * 0.2,
            pz = P.z + Math.sin(h2 * PI) * 0.2,
            pyy = y0;
          for (let j = 1; j <= N; j++) {
            const u = j / N,
              ang = h2 * PI + u * 9 + t * 6 * (h2 ? -1 : 1),
              rr = 0.2 * (1 - 0.5 * Math.abs(u - 0.5));
            const nx = P.x + Math.cos(ang) * rr,
              nz = P.z + Math.sin(ang) * rr,
              ny = y0 + L * u;
            seg(px, pyy, pz, nx, ny, nz, 0.014, h2 ? AZL : 0xd8c27a, end * 0.9);
            px = nx;
            pz = nz;
            pyy = ny;
          }
        }
        // denyut cahaya mengalir di sepanjang benang
        for (let j = 0; j < 3; j++) {
          const u = (t * 1.6 + j / 3 + hash(hs + j)) % 1;
          bb(P.x, y0 + L * u * grow, P.z, 0.5);
          put(glow, AZL, end * 0.8 * grow);
        }
        // kepala benang menyala + kilat tumbukan ketika menyentuh tanah / puncak
        bb(P.x, y1, P.z, 0.7 + (1 - grow) * 1.2);
        put(glow, WHITE, end);
        const hit = sstep(P.d + 0.22, P.d + 0.3, b.t) * (1 - sstep(P.d + 0.3, P.d + 0.8, b.t));
        if (hit > 0.01) {
          o.position.set(P.x, by + 0.08, P.z);
          o.rotation.set(-PI / 2, 0, 0);
          o.scale.setScalar(0.6 + 2.6 * sstep(P.d + 0.22, P.d + 0.8, b.t));
          put(ring, AZL, hit * 1.3);
          bb(P.x, by + 0.4, P.z, 2.4);
          put(glow, AZ, hit);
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
          for (let j = 0; j < 2; j++) seg(bp.x, by + 1 + j * 1.2, bp.z, e.x, ey + j * 0.4, e.z, 0.014, AZL, end);
        for (let j = 0; j < 4; j++) {
          o.position.set(e.x, ey + j * (e.kind === 2 ? 0.9 : 0.34) - 0.3, e.z);
          o.rotation.set(PI / 2 + Math.sin(t * 2 + j) * 0.3, Math.cos(t * 1.7 + j) * 0.25, t * (j % 2 ? 1.2 : -1.2));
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
        gy0 = (g.explore ? g.exploreY ?? 0 : 0) + 0.04;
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
          fl(sx + Math.cos(aa) * W * 0.6, gy0, sz + Math.sin(aa) * W * 0.6, 1.2 * (1 - ph * 0.4), (2.6 + H * 0.15) * (1 - ph * 0.3));
          put(flame, j % 2 ? AZ : AZL, 0.85 * fade * Math.sin((1 - ph) * PI * 0.9 + 0.1));
        }
      }
      // dinding API BIRU di tepi luar area + bara biru melayang naik
      if (tt >= K.rise2 - 0.1) {
        const wk = sstep(K.rise2 - 0.1, K.rise2 + 0.2, tt) * fade;
        for (let i = 0; i < 36; i++) {
          const a = (i / 36) * TAU + k.seed,
            ph = (t * 1.3 + hash(i + k.seed)) % 1;
          fl(k.x + Math.cos(a) * K.r2, gy0, k.z + Math.sin(a) * K.r2, 1.6 * (1 - ph * 0.4), 3.2 * (1 - ph * 0.3));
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
          bb(k.x + Math.cos(a) * K.r * 0.8, gy0 + 2.5 + Math.sin(t + i) * 0.4, k.z + Math.sin(a) * K.r * 0.8, 6);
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
    // ---------------- cipratan DARAH (tetes balistik + genangan di tanah)
    for (const bl of S.blood) {
      const tt = bl.t;
      const n = Math.min(24, bl.n);
      for (let i = 0; i < n; i++) {
        const a = bl.yaw + (hash(i + bl.x) - 0.5) * 2.2,
          sp = (bl.big ? 5 : 3.2) * (0.4 + hash(i + 2) * 0.8),
          vy = 1.5 + hash(i + 7) * (bl.big ? 4.5 : 3);
        const y = bl.y + vy * tt - 4.9 * tt * tt;
        const k = 1 - clamp01(tt / 1.0);
        if (y > 0.03) {
          o.position.set(bl.x + Math.sin(a) * sp * tt, y, bl.z + Math.cos(a) * sp * tt);
          o.rotation.set(0, 0, 0);
          o.scale.setScalar((bl.big ? 0.09 : 0.065) * (0.6 + hash(i + 5) * 0.8));
          put(drop, i % 3 ? BLOOD : BLOODD, k);
        } else if (i % 2 === 0) {
          // genangan kecil di tanah
          const land = (vy + Math.sqrt(vy * vy + 2 * 4.9 * 2 * bl.y)) / 9.8;
          o.position.set(bl.x + Math.sin(a) * sp * land, 0.04, bl.z + Math.cos(a) * sp * land);
          o.rotation.set(0, hash(i) * TAU, 0);
          o.scale.setScalar((bl.big ? 0.4 : 0.26) * (0.6 + hash(i + 8) * 0.8));
          put(splat, BLOODD, k);
        }
      }
      // semburan awal (kabut darah pekat)
      if (tt < 0.18) {
        bb(bl.x + Math.sin(bl.yaw) * 0.3, bl.y, bl.z + Math.cos(bl.yaw) * 0.3, bl.big ? 1.4 : 0.8);
        put(smoke, BLOODD, 0.8 * (1 - tt / 0.18));
      }
    }
    // ---------------- F: I Am... Obsidian Blue Atomic
    const A = S.atomic;
    if (!A) hideBig();
    else {
      const Q = FIRMAN_SHADOW.ult,
        at = A.t,
        gy = 0.15;
      const cx = A.x,
        cz = A.z;
      const open = sstep(0, 1.2, at),
        rise = sstep(0.6, 2.4, at);
      const pre = at < Q.dome;
      const fadeOut = pre ? 1 : 1 - sstep(Q.dome + 0.1, Q.dome + 0.8, at);
      // --- gerhana bulan biru: muncul di langit di balik kota (searah pandangan kamera)
      const ek = sstep(0.2, 1.6, at) * (1 - sstep(Q.dome + Q.blast * 0.6, Q.dome + Q.blast + Q.tail, at));
      eclipse.visible = ek > 0.01;
      if (eclipse.visible) {
        let dx = cx - cam.x,
          dz = cz - cam.z;
        const dl = Math.hypot(dx, dz) || 1;
        dx /= dl;
        dz /= dl;
        const ES = 150 + 40 * sstep(0, Q.dome, at);
        eclipse.position.set(cx + dx * R * 0.9, 210 + 25 * sstep(0, Q.dome, at), cz + dz * R * 0.9);
        eclipse.lookAt(cam);
        eclipse.scale.setScalar(ES);
        const burst = pre ? 0 : 1 - sstep(0, 1.2, at - Q.dome);
        tint(corona, AZ, ek * (0.9 + 0.3 * Math.sin(t * 2) + burst * 1.5));
        corona.rotation.z = t * 0.05;
        (disc.material as THREE.MeshBasicMaterial).opacity = ek;
        tint(rimGold, AZL, ek * 1.3);
        tint(rimGold2, AZ, ek * 0.9);
        tint(rimRune, AZL, ek * 0.7);
        rimRune.rotation.z = -t * 0.12;
      }
      // REVISI v42: SATU lapis barier SIHIR AIR BERSIRKUIT. Urutan: barier terbentuk → menahan → MENGERUT ke pusat &
      //  lenyap (0,55 dtk terakhir) → baru DOOOM ledakan nuklir sebesar Uruk. Barier TIDAK ada saat meledak.
      dome2.visible = floor2.visible = halo2.visible = false;
      const bt = at - Q.dome;
      const col = pre ? sstep(Q.dome - 0.7, Q.dome - 0.04, at) : 1,
        col3 = col * col;
      const domeK = pre ? 1 - sstep(Q.dome - 0.12, Q.dome, at) : 0;
      floor.visible = dome.visible = halo.visible = domeK > 0.01;
      const sq = Math.max(0.004, 1 - 0.995 * col3);
      floor.position.set(cx, gy, cz);
      floor.scale.setScalar(R * 1.02 * open * sq);
      floor.rotation.y = at * 0.1;
      tint(floor, AZ, 1.1 * domeK * (1 + col * 1.5));
      dome.position.set(cx, gy, cz);
      dome.scale.set(R * sq, R * 0.8 * rise * sq, R * sq);
      domeMat.uniforms["uT"]!.value = t;
      domeMat.uniforms["uK"]!.value = rise * domeK * (0.92 + 0.08 * Math.sin(at * 9));
      domeMat.uniforms["uHot"]!.value = col * 0.7;
      domeMat.uniforms["uCrack"]!.value = col * 0.6;
      halo.position.set(cx, gy + 0.6, cz);
      halo.rotation.set(PI / 2, 0, 0);
      halo.scale.setScalar(R * sq * open);
      tint(halo, AZL, 1.6 * domeK);
      if (pre) {
        const cK = sstep(1, Q.dome, at),
          coreY = A.y + 6 + cK * 30;
        const imp = 1 - col * 0.9;
        bb(cx, coreY, cz, (4 + cK * 26) * imp);
        put(glow, WHITE, 0.6 + cK + col);
        bb(cx, coreY, cz, (10 + cK * 60) * imp);
        put(glow, AZ, 0.5 + cK * 0.5);
        bb(cx, coreY, cz, (6 + cK * 40) * imp);
        put(glow, 0x6a3dff, 0.35 + cK * 0.4);
        if (eclipse.visible) chain(eclipse.position.x, eclipse.position.y - 40, eclipse.position.z, cx, coreY + 2, cz, AZL, ek * 0.5 * cK, 0, t, AZD);
        // PILAR ARUS AIR dari simpul sirkuit lantai naik ke dinding barier → semua tersambung
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU + at * 0.1,
            rr = R * 0.74 * sq;
          o.position.set(cx + Math.cos(a) * rr, gy, cz + Math.sin(a) * rr);
          o.rotation.set(0, 0, 0);
          o.scale.set(1.4, R * 0.62 * rise * sq, 1.4);
          put(beam, i % 2 ? AZL : 0x5fe8ff, 0.5 * rise * domeK);
        }
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * TAU + at * 1.2,
            rr = 2 + Math.sin(at * 3 + i) * 0.6;
          bb(cx + Math.cos(a) * rr, A.y + 0.5 + ((at * 0.9 + i / 18) % 1) * 4, cz + Math.sin(a) * rr, 1.6);
          put(smoke, VOID, 0.85 * rise);
        }
        // partikel cahaya tersedot ke inti — makin deras saat barier mengerut
        for (let i = 0; i < 120; i++) {
          const a = hash(i) * TAU,
            ph = (at * (0.5 + col * 2.5) + hash(i + 4)) % 1,
            r = R * (1 - ph) * hash(i + 8) * (0.4 + 0.6 * sq);
          bb(cx + Math.cos(a) * r, coreY + (1 - ph) * hash(i + 2) * 60 * sq, cz + Math.sin(a) * r, 2.2 + col * 3);
          put(glow, i % 3 ? AZ : AZL, ph * rise);
        }
        fire.visible = core.visible = stem.visible = cap.visible = capRing.visible = shock.visible = shock2.visible = scorch.visible = flash.visible = false;
      } else {
        // ===== DOOOM — LEDAKAN NUKLIR biru-ungu sebesar Uruk: kilat → bola api → naik jadi JAMUR raksasa + cincin kondensasi
        const T2 = Q.blast + Q.tail,
          bk = 1 - sstep(T2 - 1.1, T2, bt);
        const eo = 1 - Math.pow(1 - sstep(0, 0.75, bt), 3),
          lift = sstep(0.45, 3.2, bt);
        const fr = R * (0.08 + 0.42 * eo + 0.08 * lift),
          fy = gy + R * 0.78 * lift;
        fire.visible = core.visible = flash.visible = shock.visible = shock2.visible = scorch.visible = true;
        // bola api → kepala jamur (memipih saat naik)
        fire.position.set(cx, fy, cz);
        fire.scale.set(fr * (1 + 0.25 * lift), fr * (0.85 - 0.3 * lift), fr * (1 + 0.25 * lift));
        fireMat.uniforms["uT"]!.value = t;
        fireMat.uniforms["uK"]!.value = bk * 1.1;
        // mahkota luar kepala jamur bergulung
        cap.visible = lift > 0.02 && bk > 0.01;
        cap.position.set(cx, fy + fr * 0.08, cz);
        cap.scale.setScalar(fr * (0.72 + 0.12 * lift));
        fireK(cap, t * 0.7, bk * 0.6 * lift);
        // inti putih panas
        core.position.set(cx, fy, cz);
        core.scale.setScalar(fr * (0.55 + 0.05 * Math.sin(t * 22)));
        (core.material as THREE.MeshBasicMaterial).opacity = 0.95 * (1 - sstep(0.1, 1.6, bt));
        // BATANG jamur dari tanah ke kepala
        stem.visible = lift > 0.02 && bk > 0.01;
        stem.position.set(cx, gy, cz);
        stem.scale.set(R * 0.17 * (1 + 0.08 * Math.sin(t * 6)), Math.max(1, fy - gy), R * 0.17 * (1 + 0.08 * Math.sin(t * 6)));
        fireK(stem, t, bk * 1.1 * lift);
        // CINCIN KONDENSASI (awan Wilson) melebar di pinggang batang
        const rk = sstep(0.6, 3.0, bt);
        capRing.visible = rk > 0.01 && bk > 0.01;
        capRing.position.set(cx, gy + (fy - gy) * 0.55, cz);
        capRing.scale.setScalar(R * (0.3 + 0.75 * rk));
        fireK(capRing, t, bk * (1 - rk * 0.7) * 1.6);
        // gelombang kejut tanah ganda menyapu seluruh kota
        shock.position.set(cx, gy + 0.3, cz);
        shock.scale.setScalar(R * (0.15 + 1.7 * sstep(0, 2.4, bt)));
        tint(shock, AZL, 1.8 * (1 - sstep(1.2, 2.8, bt)));
        shock2.position.set(cx, gy + 0.5, cz);
        shock2.scale.setScalar(R * (0.1 + 1.25 * sstep(0.25, 2.8, bt)));
        tint(shock2, 0x7a4dff, 1.4 * (1 - sstep(1.4, 3.2, bt)));
        scorch.position.set(cx, gy + 0.02, cz);
        scorch.rotation.y = at * 0.1;
        scorch.scale.setScalar(R * 0.6 * eo);
        tint(scorch, AZ, 0.7 * bk);
        // KILAT PUTIH membutakan tepat saat DOOOM
        flash.position.copy(cam);
        flash.scale.setScalar(20);
        (flash.material as THREE.MeshBasicMaterial).opacity = 1.0 * (1 - sstep(0, 0.4, bt));
        // rok debu bergulung di kaki ledakan, ikut gelombang kejut
        for (let i = 0; i < 70; i++) {
          const a = (i / 70) * TAU + hash(i) * 0.2,
            d = R * (0.2 + 0.9 * sstep(0, 2.2, bt)) * (0.85 + hash(i + 1) * 0.3);
          bb(cx + Math.cos(a) * d, gy + 10 + hash(i + 2) * 25, cz + Math.sin(a) * d, 45 + hash(i + 3) * 40);
          put(smoke, i % 3 ? 0x6a62a0 : 0x4a4380, 0.9 * bk * sstep(0.05, 0.4, bt));
        }
        // gumpalan awan gelap & pendar biru menyelimuti kepala jamur (volume)
        for (let i = 0; i < 60; i++) {
          const a = hash(i + 300) * TAU,
            el = (hash(i + 301) - 0.3) * 1.2,
            d = fr * (0.85 + hash(i + 302) * 0.35);
          const x2 = cx + Math.cos(a) * Math.cos(el) * d * 1.2,
            y2 = fy + Math.sin(el) * d * 0.6,
            z2 = cz + Math.sin(a) * Math.cos(el) * d * 1.2;
          bb(x2, y2, z2, 40 + hash(i + 304) * 50);
          put(glow, i % 3 ? AZ : 0x8f6dff, 0.45 * bk);
        }
        // batang berkabut naik
        for (let i = 0; i < 30; i++) {
          const u = (bt * 0.4 + i / 30) % 1,
            a = i * 2.4 + t * 0.3;
          bb(cx + Math.cos(a) * R * 0.08, gy + (fy - gy) * u, cz + Math.sin(a) * R * 0.08, 34);
          put(glow, i % 2 ? AZ : AZL, 0.35 * bk * lift * Math.sin(u * PI));
        }
        // percikan & puing bercahaya terlempar
        for (let i = 0; i < 90; i++) {
          const a = hash(i) * TAU,
            sp = 0.5 + hash(i + 3) * 0.5,
            d = R * sp * sstep(0, 1.4, bt);
          bb(cx + Math.cos(a) * d, gy + hash(i + 6) * R * 0.4 * sstep(0, 1, bt) - bt * bt * 6, cz + Math.sin(a) * d, 5 + hash(i + 1) * 8);
          put(glow, i % 4 ? AZL : 0x8f6dff, bk * (1 - sstep(0.8, 2.4, bt)));
        }
      }
    }
    for (const m of pools) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  return { root, update };
}