// FILE: src/game/scene/oasisArena.ts  (salin SEMUA isi di bawah baris ini, Ctrl+A → Delete → tempel)
// Source path: src/game/scene/oasisArena.ts

// ARENA LATIHAN (vs Enkidu) — padang pasir luas (5× arena biasa) di kawasan OASIS, malam berbintang.
// REVISI HD: pemandangan luar dirombak total agar natural —
//  • Batu mesa berbentuk tabung DIHAPUS → diganti 3 lapis punggung pegunungan gurun bergerigi (siluet alami dari
//    noise berlapis) yang memudar ke kabut biru malam seperti di kejauhan sungguhan.
//  • Bukit pasir: punggung bukit tajam (barchan), lereng menghadap bulan lebih terang, lembah lebih gelap.
//  • Pohon kurma HD: batang melengkung mulus bercincin, 14–16 pelepah melengkung terkulai dengan anak daun
//    berbentuk sirip (bukan kotak), pelepah tua menguning di bawah, tandan kurma.
//  • Langit: bintang dengan ukuran/kecerahan alami (sedikit bintang terang, banyak bintang redup), warna
//    suhu bintang (biru-putih → kuning-jingga), berkelip pelan, Bima Sakti berawan dengan jalur debu gelap,
//    cahaya langit (airglow) di cakrawala, bulan sabit dengan bayangan kawah & cahaya bumi, meteor sesekali.
import { shadowSky } from "../shadowSky";
import * as THREE from "three";
import { cone, cyl, glowSprite, sph, type V3 } from "./builders";
import { sceneDetail } from "../settings";

const PI = Math.PI, TAU = PI * 2;
const Z: V3 = [0, 0, 0];
import { addFire, merge, noiseP, palm, put, rng, triGeo } from "./oasisKit";
const _v = new THREE.Vector3(), _c = new THREE.Color();
import { buildUrukCity, cityBrickMat } from "./urukCity";
import { sailBoatGeo } from "./urukHarbor";
import { sailCrew } from "./urukSailors";
import { splitForCulling } from "./cullSplit";
import * as UW from "../urukWorld";
import { civicView } from "../urukCivic";
import { jobOpen, lightK, lightsOn } from "../urukSchedule";
// ---------------------------------------------------------------- TEKSTUR
/** REVISI HD v5: medali lantai — Bintang Ishtar 8 sudut, cincin ganda & lingkar tanda paku (cuneiform) bertatah emas. */
function medallionTexture() {
  const S = 1024, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const g = cv.getContext("2d")!; const c = S / 2;
  g.translate(c, c);
  g.strokeStyle = "rgba(255,214,130,1)"; g.fillStyle = "rgba(255,214,130,1)";
  const ring = (rr: number, w: number) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, rr, 0, Math.PI * 2); g.stroke(); };
  ring(500, 10); ring(470, 4); ring(330, 6); ring(312, 3); ring(120, 5);
  // lingkar tanda paku
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2; g.save(); g.rotate(a); g.translate(0, -400);
    g.beginPath(); g.moveTo(-9, -22); g.lineTo(9, -22); g.lineTo(0, -4); g.closePath(); g.fill();
    g.fillRect(-2, -6, 4, 16 + (i % 3) * 8); if (i % 4 === 0) { g.beginPath(); g.moveTo(10, 14); g.lineTo(22, 6); g.lineTo(22, 22); g.closePath(); g.fill(); }
    g.restore();
  }
  // bintang Ishtar 8 sudut + sinar bergelombang
  g.beginPath();
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 120 : 300; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  g.closePath(); g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1; g.lineWidth = 6; g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8 - Math.PI / 2; g.lineWidth = 4; g.beginPath();
    for (let k = 0; k <= 20; k++) { const rr = 135 + k * 8.5, w = Math.sin(k * 0.9) * 10; g.lineTo(Math.cos(a) * rr - Math.sin(a) * w, Math.sin(a) * rr + Math.cos(a) * w); }
    g.stroke();
  }
  g.beginPath(); g.arc(0, 0, 46, 0, Math.PI * 2); g.globalAlpha = 0.6; g.fill(); g.globalAlpha = 1;
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
}
/** REVISI v40: bulan PURNAMA BIRU HD (wujud bayangan Firman) — piringan 1024px dengan gelap tepi (limb darkening),
 *  maria biru tua berlapis lembut, kawah halus bertepi terang, tepi tajam bersih; halo dipisah ke sprite sendiri. */
function blueMoonTexture() {
  const S = 1024, c = S / 2, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  const R0 = c * 0.9;
  // piringan dasar: terang di tengah-kiri atas, gelap halus ke tepi
  const mg = x.createRadialGradient(c - R0 * 0.25, c - R0 * 0.22, R0 * 0.05, c, c, R0);
  mg.addColorStop(0, "#f2f8ff"); mg.addColorStop(0.45, "#c3dcff"); mg.addColorStop(0.8, "#86b2f6"); mg.addColorStop(1, "#4f7fe0");
  x.fillStyle = mg; x.beginPath(); x.arc(c, c, R0, 0, TAU); x.fill();
  const r = rng(91);
  x.save(); x.beginPath(); x.arc(c, c, R0, 0, TAU); x.clip();
  // maria: gumpalan biru tua berlapis lembut (blur) seperti "laut" bulan
  x.filter = "blur(14px)";
  for (let i = 0; i < 16; i++) {
    const a = r() * TAU, d = r() * R0 * 0.62, rr = R0 * (0.08 + r() * 0.2);
    x.fillStyle = `rgba(28,58,150,${0.12 + r() * 0.14})`;
    x.beginPath(); x.ellipse(c + Math.cos(a) * d, c + Math.sin(a) * d, rr, rr * (0.6 + r() * 0.4), r() * 3, 0, TAU); x.fill();
  }
  x.filter = "blur(2px)";
  // kawah: lekuk gelap + bibir terang di sisi cahaya
  for (let i = 0; i < 70; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * R0 * 0.9, rr = 3 + r() * r() * 26;
    const px = c + Math.cos(a) * d, py = c + Math.sin(a) * d;
    x.fillStyle = `rgba(36,70,170,${0.18 + r() * 0.16})`; x.beginPath(); x.arc(px, py, rr, 0, TAU); x.fill();
    x.strokeStyle = "rgba(235,245,255,0.28)"; x.lineWidth = Math.max(1, rr * 0.18);
    x.beginPath(); x.arc(px, py, rr, PI * 0.9, PI * 1.6); x.stroke();
  }
  x.filter = "none";
  // gelap tepi (limb darkening) + kilau tipis di tepi
  const lg = x.createRadialGradient(c, c, R0 * 0.55, c, c, R0);
  lg.addColorStop(0, "rgba(10,30,90,0)"); lg.addColorStop(0.85, "rgba(10,30,90,0.18)"); lg.addColorStop(1, "rgba(10,30,90,0.42)");
  x.fillStyle = lg; x.fillRect(0, 0, S, S);
  x.restore();
  x.strokeStyle = "rgba(200,225,255,0.55)"; x.lineWidth = 3; x.beginPath(); x.arc(c, c, R0 - 1.5, 0, TAU); x.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** halo bulan biru: cahaya lembut berlapis + cincin tipis (dipasang aditif, lebih besar dari piringan) */
function blueHaloTexture() {
  const S = 512, c = S / 2, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  const g = x.createRadialGradient(c, c, c * 0.3, c, c, c);
  g.addColorStop(0, "rgba(140,190,255,0.55)"); g.addColorStop(0.22, "rgba(90,150,255,0.3)"); g.addColorStop(0.5, "rgba(50,100,255,0.1)"); g.addColorStop(1, "rgba(30,70,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  x.strokeStyle = "rgba(150,200,255,0.18)"; x.lineWidth = 6; x.beginPath(); x.arc(c, c, c * 0.62, 0, TAU); x.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function moonTexture() {
  const S = 512, c = S / 2, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  const g = x.createRadialGradient(c, c, c * 0.3, c, c, c); g.addColorStop(0, "rgba(255,236,190,0.30)"); g.addColorStop(0.5, "rgba(200,210,255,0.08)"); g.addColorStop(1, "rgba(200,210,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  const R0 = c * 0.4;
  // cahaya bumi (earthshine): seluruh piringan bulan sangat redup
  x.fillStyle = "rgba(120,130,170,0.16)"; x.beginPath(); x.arc(c, c, R0, 0, TAU); x.fill();
  // bagian terang (sabit) dengan maria & kawah
  const lit = document.createElement("canvas"); lit.width = lit.height = S;
  const y = lit.getContext("2d")!;
  const mg = y.createRadialGradient(c - 40, c - 30, 10, c, c, R0); mg.addColorStop(0, "#fffaf0"); mg.addColorStop(1, "#e9d6a6");
  y.fillStyle = mg; y.beginPath(); y.arc(c, c, R0, 0, TAU); y.fill();
  const r = rng(77);
  y.globalCompositeOperation = "source-atop";
  for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r() * R0 * 0.7, rr = 14 + r() * 34; y.fillStyle = `rgba(150,140,120,${0.18 + r() * 0.16})`; y.beginPath(); y.ellipse(c + Math.cos(a) * d, c + Math.sin(a) * d, rr, rr * (0.7 + r() * 0.3), r() * 3, 0, TAU); y.fill(); }
  for (let i = 0; i < 40; i++) { const a = r() * TAU, d = r() * R0 * 0.9, rr = 2 + r() * 6, px = c + Math.cos(a) * d, py = c + Math.sin(a) * d; y.strokeStyle = "rgba(120,110,95,0.35)"; y.lineWidth = 1.2; y.beginPath(); y.arc(px, py, rr, 0, TAU); y.stroke(); }
  // terminator lembut: lingkaran "bayangan" bergradasi digeser ke kanan
  y.globalCompositeOperation = "destination-out";
  const sh = y.createRadialGradient(c + R0 * 0.52, c - R0 * 0.18, R0 * 0.78, c + R0 * 0.52, c - R0 * 0.18, R0 * 0.98);
  sh.addColorStop(0, "rgba(0,0,0,1)"); sh.addColorStop(1, "rgba(0,0,0,0)");
  y.fillStyle = sh; y.fillRect(0, 0, S, S);
  x.drawImage(lit, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Lantai pasir alami (gundukan, riak angin, butiran, kerikil). Tekstur tunggal 1024². */
function floorTexture() {
  // REVISI v4: tekstur SEAMLESS — setiap gundukan/riak/kerikil yang menyentuh tepi digambar ulang di sisi seberang,
  // jadi saat diulang (repeat) tidak ada lagi garis lurus/patahan terang-gelap di lantai arena.
  const S = 1024, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  x.fillStyle = "#c9a46e"; x.fillRect(0, 0, S, S);
  const r = rng(91);
  const wrap = (px: number, py: number, m: number, draw: (ox: number, oy: number) => void) => {
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      if (px + ox + m < 0 || px + ox - m > S || py + oy + m < 0 || py + oy - m > S) continue;
      draw(ox, oy);
    }
  };
  for (let i = 0; i < 90; i++) {
    const px = r() * S, py = r() * S, rr = 60 + r() * 180, lit = r() < 0.5;
    wrap(px, py, rr, (ox, oy) => {
      const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, rr);
      g.addColorStop(0, lit ? "rgba(236,204,150,0.35)" : "rgba(150,112,70,0.28)"); g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g; x.fillRect(px + ox - rr, py + oy - rr, rr * 2, rr * 2);
    });
  }
  for (let i = 0; i < 150; i++) {
    const y0 = r() * S, x0 = r() * S, len = 120 + r() * 260, amp = 4 + r() * 6, f = 0.015 + r() * 0.02, ph = r() * 6;
    wrap(x0 + len / 2, y0 + len * 0.06, len * 0.6 + 20, (ox, oy) => {
      for (const [col, off] of [["rgba(255,236,196,0.16)", 0], ["rgba(120,86,50,0.14)", 3]] as const) {
        x.strokeStyle = col; x.lineWidth = 2; x.beginPath();
        for (let k = 0; k <= 24; k++) { const px = x0 + (k / 24) * len, py = y0 + off + Math.sin(px * f + ph) * amp + (k / 24) * len * 0.12; if (k) x.lineTo(px + ox, py + oy); else x.moveTo(px + ox, py + oy); }
        x.stroke();
      }
    });
  }
  for (let i = 0; i < 26000; i++) { const px = r() * S, py = r() * S, v = 150 + r() * 90; x.fillStyle = `rgba(${v | 0},${(v * 0.8) | 0},${(v * 0.55) | 0},${0.18 + r() * 0.2})`; x.fillRect(px, py, 1 + (r() < 0.2 ? 1 : 0), 1); }
  for (let i = 0; i < 380; i++) {
    const px = r() * S, py = r() * S, rr = 1.5 + r() * 3.5, v = 90 + r() * 70, rot = r() * 3;
    wrap(px, py, rr + 3, (ox, oy) => {
      x.fillStyle = "rgba(70,50,30,0.35)"; x.beginPath(); x.ellipse(px + ox + 1.5, py + oy + 1.5, rr, rr * 0.7, 0, 0, TAU); x.fill();
      x.fillStyle = `rgb(${v | 0},${(v * 0.85) | 0},${(v * 0.7) | 0})`; x.beginPath(); x.ellipse(px + ox, py + oy, rr, rr * 0.7, rot, 0, TAU); x.fill();
    });
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.5, 2.5); return t;
}

// ---------------------------------------------------------------- LANGIT MALAM
/** REVISI URUK HD v4 (BUG LINGKARAN BESAR): kubah langit r 1450–1480 lebih jauh dari bidang jauh kamera (far 1200) →
 *  bagian kubah di tengah pandangan TERPOTONG bidang jauh & tampak sebagai lingkaran hitam raksasa. Kini semua kubah
 *  langit & bintang dipaku ke bidang jauh di shader (z = w) sehingga tidak pernah terpotong, berapa pun jaraknya.
 * Bima Sakti + airglow cakrawala: kubah langit additive (dihitung di shader dari arah pandang, tanpa tekstur). */
function milkyWayDome(radius: number, band: THREE.Vector3) {
  // pusat galaksi terletak PADA pita, agak tinggi di langit (arah berlawanan bulan)
  const c0 = new THREE.Vector3().crossVectors(band, new THREE.Vector3(0, 1, 0)).normalize();
  if (c0.z < 0) c0.negate();
  const core = c0.clone().multiplyScalar(Math.cos(0.55)).addScaledVector(new THREE.Vector3().crossVectors(band, c0).normalize(), Math.sin(0.55));
  if (core.y < 0) core.y = -core.y;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uBand: { value: band.clone() }, uCore: { value: core.normalize() }, uVis: { value: 1 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w * 0.99999; }`,
    fragmentShader: `
      varying vec3 vDir; uniform vec3 uBand; uniform vec3 uCore; uniform float uVis;
      float h(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*n3(p); p*=2.03; a*=0.5; } return s; }
      void main(){
        vec3 d = normalize(vDir);
        float up = max(d.y, 0.0);
        float b = dot(d, uBand);
        float band = exp(-b*b/0.022);
        float wide = exp(-b*b/0.09);
        float cl = fbm(d*5.0);
        float dust = smoothstep(0.42, 0.68, fbm(d*9.0 + 3.1)) * exp(-b*b/0.006);
        float core = pow(max(dot(d, uCore), 0.0), 6.0);
        float mw = (band * (0.55 + 0.9*cl) + wide*0.25*cl) * (1.0 - 0.8*dust) * (0.55 + 1.1*core);
        vec3 col = mix(vec3(0.42,0.52,0.86), vec3(1.0,0.84,0.62), core*0.85 + band*0.15) * mw * 0.3;
        // airglow & cahaya kota-oasis jauh di cakrawala
        float hz = exp(-up*9.0);
        col += vec3(0.10,0.16,0.30) * hz * 0.55 + vec3(0.06,0.10,0.05) * exp(-up*22.0) * 0.6;
        col *= smoothstep(-0.05, 0.08, d.y) * uVis;
        gl_FragColor = vec4(col, 1.0);
      }`,
    side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, fog: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), mat);
  m.frustumCulled = false; m.renderOrder = -10;
  return { mesh: m, mat };
}
/** Bintang alami: distribusi kecerahan pangkat (banyak redup, sedikit terang), warna suhu, kelip halus, bentuk bulat lembut. */
function starField(radius: number, count: number, r: () => number, band: THREE.Vector3) {
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), size = new Float32Array(count), ph = new Float32Array(count);
  const tmp = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
  u.crossVectors(band, new THREE.Vector3(0, 1, 0)).normalize(); v.crossVectors(band, u).normalize();
  const cold = new THREE.Color(0xaec8ff), white = new THREE.Color(0xfff8ee), warm = new THREE.Color(0xffd29a), red = new THREE.Color(0xffa070);
  let i = 0;
  while (i < count) {
    if (i % 5 < 2) {   // 40% memadat di pita Bima Sakti
      const a = r() * TAU, off = (r() + r() + r() - 1.5) * 0.18;
      tmp.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a)).addScaledVector(band, off).normalize();
    } else {
      const z = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - z * z); tmp.set(q * Math.cos(a), z, q * Math.sin(a));
    }
    if (tmp.y < 0.015) continue;
    pos[i * 3] = tmp.x * radius; pos[i * 3 + 1] = tmp.y * radius; pos[i * 3 + 2] = tmp.z * radius;
    const m = Math.pow(r(), 7);                      // 0..1, sebagian besar kecil
    size[i] = 1.1 + m * 5.2 + (r() < 0.004 ? 2.5 : 0);
    const k = r(), c = k < 0.18 ? cold : k < 0.72 ? white : k < 0.93 ? warm : red;
    const br = (0.28 + 0.72 * Math.sqrt(m)) * (0.7 + 0.3 * tmp.y);
    col[i * 3] = c.r * br; col[i * 3 + 1] = c.g * br; col[i * 3 + 2] = c.b * br;
    ph[i] = r() * 100;
    i++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aCol", new THREE.BufferAttribute(col, 3));
  g.setAttribute("aSize", new THREE.BufferAttribute(size, 1)); g.setAttribute("aPh", new THREE.BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uVis: { value: 1 } },
    vertexShader: `attribute vec3 aCol; attribute float aSize; attribute float aPh; uniform float uT; uniform float uVis; varying vec3 vC;
      void main(){ float tw = 0.78 + 0.22*sin(uT*(1.3 + fract(aPh)*2.4) + aPh) * step(2.0, aSize);
        vec3 d = normalize(position); float ext = smoothstep(0.0, 0.25, d.y);   // redup di dekat cakrawala (ekstingsi atmosfer)
        vC = aCol * tw * (0.35 + 0.65*ext) * uVis; gl_PointSize = aSize * (0.4 + 0.6 * uVis); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w * 0.99999; }`,
    fragmentShader: `varying vec3 vC; void main(){ vec2 p = gl_PointCoord - 0.5; float d = dot(p,p)*4.0; float a = exp(-d*3.2) + 0.25*exp(-d*0.8)*step(0.0,1.0-d);
        if (a < 0.02) discard; gl_FragColor = vec4(vC * a, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false;
  return { pts, mat };
}


// ================================================================ REVISI v20: SIKLUS WAKTU 24 JAM (= 24 MENIT NYATA) & CUACA
/** REVISI v21 CUACA: -1 Otomatis (24 jam game = 24 menit nyata), 0 Subuh gelap, 1 Siang, 2 Sore, 3 Malam, 4 Tengah malam.
 *  Hujan & kabut kini TERPISAH (tombol sendiri) dan bisa dipadukan dengan waktu apa pun. */
export const OASIS_TIME_COUNT = 5;
const sm = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/** Jam (0..24), hujan (0..1), kabut (0..1) & "deep" (0..1 = kegelapan tengah malam). Mode otomatis: 1 menit nyata = 1 jam game. */
export function oasisClock(mode: number, nowMs: number, rainOn = false, fogOn = false, out?: { hour: number; rain: number; fog: number; deep: number }, cityHour = -1) {
  // REVISI v31: selama Jelajah Uruk jam langit SELALU mengikuti penghitung HARI kota (pagi → senja → malam)
  const autoH = (nowMs / 60000) % 24;
  const hour = cityHour >= 0 ? cityHour : mode === 0 ? 5.45 : mode === 1 ? 12.5 : mode === 2 ? 17.2 : mode === 3 ? 20.6 : mode === 4 ? 0.2 : autoH;
  const deep = hour >= 12 ? sm(20.8, 23.6, hour) : 1 - sm(1.2, 4.2, hour);
  // REVISI v25: objek keluaran bisa dipakai ulang (loop render tanpa alokasi)
  const o = out ?? { hour: 0, rain: 0, fog: 0, deep: 0 };
  o.hour = hour; o.rain = rainOn ? 1 : 0; o.fog = fogOn ? 1 : 0; o.deep = deep;
  return o;
}
function sunDirOf(hour: number, out: THREE.Vector3) {
  const th = ((hour - 6) / 12) * PI;   // 6:00 terbit di timur, 18:00 terbenam di barat
  return out.set(Math.cos(th), Math.sin(th) * 0.92, -0.36 - 0.12 * Math.sin(th)).normalize();
}
/** Material tanah/gunung: dua warna dipanggang (malam & siang) dicampur di GPU + tint waktu + kabut manual (opsional)
 *  + detail pasir HD dari tekstur lantai (sampel ruang-dunia 2 skala → tidak ada pengulangan pola yang terlihat). */
interface TodU { uDay: { value: number }; uTint: { value: THREE.Color }; uHaze: { value: THREE.Color }; uHazeAmt: { value: number }; uSand: { value: THREE.Texture | null }; uRainK: { value: number } }
function patchDual(mat: THREE.Material, U: TodU, opt: { haze?: boolean; sand?: boolean }) {
  // kunci cache program unik per varian — tanpa ini Three.js memakai ulang shader varian lain (gunung kehilangan kabut)
  const key = `oasisDual-${opt.haze ? 1 : 0}${opt.sand ? 1 : 0}`;
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 colorDay; uniform float uDay; uniform vec3 uTint; varying vec3 vWP2;")
      .replace("#include <color_vertex>", "#include <color_vertex>\n  vColor.rgb = mix(color.rgb, colorDay, uDay) * uTint;")
      .replace("#include <project_vertex>", "#include <project_vertex>\n  vWP2 = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    let f = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uHaze; uniform float uHazeAmt; uniform float uRainK; uniform sampler2D uSand; varying vec3 vWP2;");
    if (opt.sand) f = f.replace("#include <color_fragment>", `#include <color_fragment>
      {
        float dc = length(vWP2 - cameraPosition);
        vec3 lw = vec3(0.3, 0.59, 0.11);
        float a = dot(texture2D(uSand, vWP2.xz * 0.031).rgb, lw) / 0.41;
        float b = dot(texture2D(uSand, vWP2.xz * 0.0075 + 0.37).rgb, lw) / 0.41;
        float near = 1.0 - smoothstep(60.0, 260.0, dc);
        diffuseColor.rgb *= mix(1.0, a, 0.55 * near) * mix(1.0, b, 0.35);
        // REVISI v21 PASIR HD: riak angin halus (garis bergelombang) yang memudar menjauh
        float wv = dot(vWP2.xz, vec2(0.83, 0.56)) * 1.9 + sin(vWP2.x * 0.11 + vWP2.z * 0.07) * 3.0 + b * 4.0;
        float rip = pow(0.5 + 0.5 * sin(wv), 3.0);
        diffuseColor.rgb *= 1.0 + (rip - 0.3) * 0.16 * (1.0 - smoothstep(30.0, 170.0, dc));
        diffuseColor.rgb *= 1.0 - uRainK * 0.22;   // pasir basah saat hujan
      }`);
    if (opt.haze) f = f.replace("#include <dithering_fragment>", "#include <dithering_fragment>\n  gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, uHazeAmt);");
    sh.fragmentShader = f;
  };
}
/** Lantai arena: detail pasir HD (tekstur yang sama disampel di 2 skala tambahan) — tanpa tekstur baru (hemat memori GPU HP). */
function patchFloor(mat: THREE.MeshLambertMaterial, U: TodU) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms["uRainK"] = U.uRainK;
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uRainK;").replace("#include <map_fragment>", `#include <map_fragment>
      {
        vec3 lw = vec3(0.3, 0.59, 0.11);
        float a = dot(texture2D(map, vMapUv * 6.3 + vec2(0.37, 0.11)).rgb, lw) / 0.41;
        float b = dot(texture2D(map, vMapUv * 0.37 + vec2(0.71, 0.29)).rgb, lw) / 0.41;
        diffuseColor.rgb *= mix(1.0, a, 0.42) * mix(1.0, b, 0.3);
        float rip = pow(0.5 + 0.5 * sin(dot(vMapUv, vec2(83.0, 56.0)) + sin(vMapUv.x * 11.0 + vMapUv.y * 7.0) * 3.0 + b * 4.0), 3.0);
        diffuseColor.rgb *= 1.0 + (rip - 0.3) * 0.1;
        diffuseColor.rgb *= 1.0 - uRainK * 0.25;
      }`);
  };
}
/** Air oasis HD: riak berlapis bergerak, pantulan langit (fresnel), kilau matahari/bulan, kedalaman toska → dangkal,
 *  kaustik, buih tepi & riak tetes hujan. Kabut dihitung manual agar menyatu dengan cuaca. */
function waterMaterial(rad: number, W: Record<string, { value: unknown }>) {
  return new THREE.ShaderMaterial({
    uniforms: { ...W, uR: { value: rad } },
    transparent: true, depthWrite: false,
    vertexShader: `varying vec3 vW; varying vec2 vL; void main(){ vL = position.xy; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      uniform float uT; uniform float uNight; uniform float uRain; uniform float uR; uniform vec3 uSky; uniform vec3 uHor; uniform vec3 uSunDir; uniform vec3 uSunCol;
      uniform vec3 uFogC; uniform float uFogN; uniform float uFogF; varying vec3 vW; varying vec2 vL;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      vec2 gr(vec2 p){ float e = 0.2; return vec2(n2(p + vec2(e, 0)) - n2(p - vec2(e, 0)), n2(p + vec2(0, e)) - n2(p - vec2(0, e))) / (2.0 * e); }
      void main(){
        vec2 p = vW.xz;
        vec2 g = gr(p * 0.33 + vec2(uT * 0.22, uT * 0.15)) * 0.6 + gr(p * 0.85 - vec2(uT * 0.37, -uT * 0.29)) * 0.33 + gr(p * 2.2 + vec2(uT * 0.8, uT * 0.6)) * 0.14;
        if (uRain > 0.01) {
          vec2 q = p * 0.8, c = floor(q), f = fract(q) - 0.5 - (vec2(h2(c + 3.1), h2(c + 7.7)) - 0.5) * 0.5;
          float ph = fract(uT * 1.1 + h2(c) * 9.0), r = length(f);
          g += normalize(f + 1e-4) * sin((r - ph * 0.55) * 44.0) * exp(-r * 6.0) * (1.0 - ph) * uRain * 0.9;
        }
        vec3 N = normalize(vec3(-g.x * 0.3, 1.0, -g.y * 0.3));
        vec3 V = normalize(cameraPosition - vW);
        float fres = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
        vec3 R = reflect(-V, N);
        vec3 refl = mix(uHor, uSky, smoothstep(0.0, 0.55, R.y));
        // REVISI v24 (AIR KOTA TAK TERENDER): uR <= 0 = mode AIR KOTA (kanal, parit, kolam, irigasi) — warna & alpha
        //  merata di seluruh permukaan. Dulu rr = jarak verteks / uR → kanal & saluran > ~133 m dari pusat memudar
        //  sampai TRANSPARAN (air "tidak kerender" di sebagian Uruk).
        float rr = uR > 0.0 ? length(vL) / uR : 0.55;
        vec3 deep = mix(vec3(0.02, 0.22, 0.27), vec3(0.01, 0.04, 0.09), uNight);
        vec3 shallow = mix(vec3(0.20, 0.58, 0.50), vec3(0.04, 0.10, 0.14), uNight);
        vec3 body = mix(deep, shallow, smoothstep(0.4, 0.98, rr));
        float ca = pow(n2(p * 1.5 + g * 3.0 + uT * 0.5), 5.0) * (1.0 - uNight) * (1.0 - rr * 0.4);
        body += vec3(0.55, 0.85, 0.7) * ca * 0.35;
        vec3 col = mix(body, refl, clamp(fres * 0.9, 0.0, 1.0));
        float sd = max(dot(R, uSunDir), 0.0);
        col += uSunCol * (pow(sd, 260.0) * 3.0 + pow(sd, 32.0) * 0.22);
        // REVISI v21: tepi air dangkal yang lembut (tanpa cincin buih melingkar)
        float edge = smoothstep(0.88, 0.99, rr) * (0.6 + 0.4 * n2(p * 0.7 + uT * 0.2));
        col = mix(col, vec3(0.62, 0.66, 0.58) * (1.0 - uNight * 0.75), edge * 0.18);
        float dist = length(cameraPosition - vW);
        col = mix(col, uFogC, smoothstep(uFogN, uFogF, dist));
        gl_FragColor = vec4(col, (1.0 - smoothstep(0.95, 1.0, rr)) * 0.96);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
/** Kubah langit siang–senja–malam: gradasi atmosfer, halo & piringan matahari, cahaya cakrawala ke arah matahari,
 *  awan bervolume (lebih tebal & kelabu saat hujan), kilat. Bintang & Bima Sakti digambar di atasnya saat malam. */
function daySkyDome(radius: number, U: Record<string, { value: unknown }>) {
  const mat = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }`,
    fragmentShader: `
      varying vec3 vDir; uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uBot; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uCloudCol;
      uniform float uSunVis; uniform float uGold; uniform float uCloud; uniform float uT; uniform float uFlash; uniform float uNight;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n2(p); p = p * 2.07 + 13.1; a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(vDir); float h = d.y;
        vec3 col = mix(uBot, uMid, smoothstep(-0.02, 0.2, h));
        col = mix(col, uTop, smoothstep(0.16, 0.9, h));
        col = mix(col, uBot * 0.8, smoothstep(0.0, -0.3, h));
        float s = max(dot(d, uSunDir), 0.0);
        vec2 hz = normalize(vec2(d.x, d.z) + 1e-5), hs = normalize(vec2(uSunDir.x, uSunDir.z) + 1e-5);
        float az = max(dot(hz, hs), 0.0);
        col += uSunCol * pow(az, 3.0) * exp(-max(h, 0.0) * 5.0) * 0.45 * uGold;     // cakrawala menyala ke arah matahari (fajar/senja)
        col += uSunCol * (pow(s, 6.0) * 0.22 + pow(s, 48.0) * 0.5) * uSunVis;
        col = mix(col, uSunCol * 1.5 + 0.35, smoothstep(0.99905, 0.99935, s) * uSunVis);
        vec2 uv = d.xz / (h + 0.13) * 1.25 + vec2(uT * 0.006, uT * 0.0025);
        float c = fbm(uv), cov = mix(0.66, 0.3, uCloud);
        float cl = smoothstep(cov, cov + 0.2, c) * smoothstep(0.0, 0.14, h);
        float sh = fbm(uv * 1.7 + 3.0);
        vec3 cc = mix(uCloudCol * (0.72 + 0.35 * sh), uSunCol * 1.1, pow(s, 4.0) * 0.55 * uSunVis);
        cc += uSunCol * smoothstep(cov + 0.02, cov + 0.09, c) * (1.0 - smoothstep(cov + 0.09, cov + 0.2, c)) * 0.25 * uSunVis;   // tepi awan berkilau
        col = mix(col, cc, cl * mix(0.9, 0.55, uNight));
        col += vec3(0.75, 0.8, 1.0) * uFlash * (0.35 + cl * 0.6);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), mat);
  m.frustumCulled = false; m.renderOrder = -11;
  return m;
}
/** Tekstur ubin batu jalan prosesi (bata bakar & batu kapur berpola, nat gelap, retak halus). 512² berulang. */
function pavingTexture() {
  const S = 512, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d")!; const r = rng(4242);
  x.fillStyle = "#3e3226"; x.fillRect(0, 0, S, S);
  const rows = 8, rh = S / rows;
  for (let j = 0; j < rows; j++) {
    let px = j % 2 ? -rh * 0.6 : 0;
    while (px < S) {
      const w = rh * (1.1 + r() * 0.9), v = 150 + r() * 50, warm = r() < 0.5;
      x.fillStyle = warm ? `rgb(${v | 0},${(v * 0.82) | 0},${(v * 0.6) | 0})` : `rgb(${(v * 0.95) | 0},${(v * 0.9) | 0},${(v * 0.78) | 0})`;
      x.fillRect(px + 3, j * rh + 3, w - 6, rh - 6);
      const g = x.createLinearGradient(0, j * rh, 0, j * rh + rh); g.addColorStop(0, "rgba(255,240,210,0.18)"); g.addColorStop(1, "rgba(40,25,10,0.22)");
      x.fillStyle = g; x.fillRect(px + 3, j * rh + 3, w - 6, rh - 6);
      for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(${r() < 0.5 ? "60,40,20" : "255,240,220"},${0.06 + r() * 0.08})`; x.fillRect(px + 3 + r() * (w - 8), j * rh + 3 + r() * (rh - 8), 2, 2); }
      px += w;
    }
  }
  x.strokeStyle = "rgba(30,20,12,0.35)"; x.lineWidth = 1;
  for (let k = 0; k < 18; k++) { x.beginPath(); let cx = r() * S, cy = r() * S; x.moveTo(cx, cy); for (let q = 0; q < 5; q++) { cx += (r() - 0.5) * 30; cy += (r() - 0.5) * 30; x.lineTo(cx, cy); } x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/** REVISI JELAJAH URUK: lintasan Sungai Eufrat & tata letak kota kini dari urukWorld (dipakai engine & scene bersama). */
export function riverPath(_R: number) { return UW.riverPath(); }
export const RIVER_HALF_W = UW.RIVER_HALF_W;
/** Tata letak Arena Enkidu (dipakai juga oleh kamera sinematik lobby). */
export function oasisLayout(_R: number) {
  return { cityA: UW.CITY_A, cityX: UW.CX, cityZ: UW.CZ, cityD: UW.CITY_D, gateD: UW.GATE_D, river: UW.riverPath(), ponds: UW.PONDS };
}

export function createOasisArena(R: number) {
  const group = new THREE.Group(); group.name = "practice-oasis";
  const r = rng(5150);
  const detail = Math.max(0.45, Math.min(1, sceneDetail()));
  const L: THREE.BufferGeometry[] = [];
  const anim: ((t: number) => void)[] = [];
  const moonDir = new THREE.Vector3(-190, 250, -600).normalize();
  // REVISI v20: seragam waktu & cuaca bersama (tanah, gunung, air, langit)
  const sandTex = floorTexture();
  const U: TodU = { uDay: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uHaze: { value: new THREE.Color(0x161c40) }, uHazeAmt: { value: 0 }, uSand: { value: sandTex }, uRainK: { value: 0 } };
  // ---- lantai arena
  const floorMat = new THREE.MeshLambertMaterial({ map: sandTex }); patchFloor(floorMat, U);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 1.5, 160), floorMat);
  floor.rotation.x = -PI / 2; floor.position.y = 0.004; group.add(floor);
  put(L, new THREE.LatheGeometry([new THREE.Vector2(R + 1.4, 0), new THREE.Vector2(R + 1.8, 0.12), new THREE.Vector2(R + 2.6, 0.3), new THREE.Vector2(R + 3.2, 0.15), new THREE.Vector2(R + 3.4, -0.6)], 200), 0xb48c58, Z);
  const flames: THREE.Sprite[] = [];
  // REVISI HD v5: pita ubin lazuardi bertepi emas di tepi arena + medali Bintang Ishtar di tengah lantai
  put(L, new THREE.LatheGeometry([new THREE.Vector2(R + 1.55, 0.13), new THREE.Vector2(R + 2.5, 0.31), new THREE.Vector2(R + 2.5, 0.36), new THREE.Vector2(R + 1.55, 0.18)], 220), 0x2456b8, Z);
  put(L, new THREE.TorusGeometry(R + 2.52, 0.09, 4, 220), 0xe8bc58, [0, 0.36, 0], [PI / 2, 0, 0]);
  put(L, new THREE.TorusGeometry(R + 1.55, 0.07, 4, 220), 0xe8bc58, [0, 0.18, 0], [PI / 2, 0, 0]);
  {
    const md = new THREE.Mesh(new THREE.CircleGeometry(30, 96), new THREE.MeshBasicMaterial({ map: medallionTexture(), color: 0xe0b058, transparent: true, opacity: 0.56, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    md.rotation.x = -PI / 2; md.position.y = 0.02; md.renderOrder = 1; group.add(md);
    const mg = new THREE.Mesh(new THREE.CircleGeometry(30, 96), new THREE.MeshBasicMaterial({ map: (md.material as THREE.MeshBasicMaterial).map, color: 0xffc860, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }));
    mg.rotation.x = -PI / 2; mg.position.y = 0.03; group.add(mg);
    anim.push((t) => { (mg.material as THREE.MeshBasicMaterial).opacity = 0.08 + Math.sin(t * 0.9) * 0.04; });
  }
  // REVISI HD v5: 8 pilar lazuardi Babilonia berpita emas dengan mangkuk api di luar tepi arena
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + PI / 8, x = Math.cos(a) * (R + 10), z = Math.sin(a) * (R + 10);
    put(L, new THREE.BoxGeometry(3.6, 1.4, 3.6), 0x9a8466, [x, 0.5, z], [0, -a, 0]);
    put(L, new THREE.BoxGeometry(3, 0.5, 3), 0xe0b450, [x, 1.4, z], [0, -a, 0]);
    put(L, cyl(0.95, 1.1, 13, 14), 0x2456b8, [x, 8, z]);
    for (const hy of [2.2, 6, 10, 14]) put(L, new THREE.TorusGeometry(1.08, 0.14, 5, 18), 0xe8bc58, [x, hy, z], [PI / 2, 0, 0]);
    put(L, cyl(1.7, 1.0, 1.1, 14), 0xe0b450, [x, 15, z]);
    put(L, cyl(1.9, 1.4, 0.9, 14), 0x5a4024, [x, 16, z]);
    addFire(group, anim, x, 16.35, z, 4.2);   // REVISI v21: api menyala di mangkuk pilar
  }
  // obor kayu di tepi arena (12 buah)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.13, x = Math.cos(a) * (R + 2.2), z = Math.sin(a) * (R + 2.2);
    put(L, cyl(0.12, 0.16, 2.6, 6), 0x5a3e24, [x, 1.3, z]); put(L, cyl(0.32, 0.18, 0.35, 8), 0x3a2a1a, [x, 2.7, z]); put(L, new THREE.DodecahedronGeometry(0.5, 0), 0x8a6a48, [x, 0.1, z], [r(), r(), r()], [1.2, 0.5, 1]);
    addFire(group, anim, x, 2.85, z, 1.9);
  }
  // REVISI v20: ukuran dasar api disimpan per sprite (api jalan prosesi ditambahkan belakangan)
  anim.push((t) => flames.forEach((f, i) => {
    let b = f.userData["b0"] as [number, number] | undefined; if (!b) { b = [f.scale.x, f.scale.y]; f.userData["b0"] = b; }
    const s = 1 + Math.sin(t * 9 + i * 1.7) * 0.12; f.scale.set(b[0] * s, b[1] * s, 1);
  }));

  // ---- tanah luar: bukit pasir dengan punggung tajam & pencahayaan bulan yang dipanggang
  const OUT = R + 900;   // REVISI URUK HD: kota dimundurkan & diperbesar → medan diperluas
  // REVISI JELAJAH URUK: medan (bukit pasir, kolam, jalan prosesi, sungai) dari urukWorld → sama persis dengan tabrakan engine
  const { CITY_A, CX, CZ, cityMask, pondAt, CDX, CDZ, GATE_D, roadY, roadMask, riverMask, groundY } = UW;
  // REVISI v35: tinggi permukaan YANG DIGAMBAR (gurun / lempeng tanah kota) — tanaman & tenda tak lagi tenggelam
  const sY = (x: number, z: number) => Math.max(groundY(x, z), UW.urukSurfaceY(x, z));
  void CX; void CZ;
  const ponds = UW.PONDS;
  let desertColors: (x: number, z: number, n: THREE.Vector3, outN: THREE.Color, outD: THREE.Color) => void = () => {};
  let desertMat: THREE.Material | null = null;
  const bridgeCam = new THREE.Vector3(1e5, 0, 1e5);   // REVISI URUK HD v5: posisi kamera untuk jembatan angkat
  const RIV = UW.riverPath(), RW = UW.RIVER_HALF_W;
  {
    const seg = Math.round(280 * Math.max(0.75, detail)), rings = Math.round(96 * Math.max(0.75, detail));   // REVISI v24: 400×128 → 280×96 (detail pasir tetap dari tekstur & kabut)
    const pos = new Float32Array((rings + 1) * seg * 3), col = new Float32Array((rings + 1) * seg * 3), colD = new Float32Array((rings + 1) * seg * 3), idx: number[] = [];
    // REVISI v20: warna SIANG dipanggang juga (matahari tinggi) → dicampur di GPU sesuai jam
    const dLit = new THREE.Color(0xf4d9a4), dMid = new THREE.Color(0xd9b47a), dDark = new THREE.Color(0xa98352), dWet = new THREE.Color(0x6c7a4c), dNear = new THREE.Color(0xd2ac74), dHaze = new THREE.Color(0xc7c9c8);
    const sunBake = new THREE.Vector3(0.35, 0.8, -0.45).normalize(), td = new THREE.Color();
    // REVISI v4: warna pasir hangat diterangi bulan (bukan ungu); dekat arena = senada lantai pasir arena
    const sandLit = new THREE.Color(0xa48c6a), sandMid = new THREE.Color(0x6f5d49), sandDark = new THREE.Color(0x3a312c), wet = new THREE.Color(0x26302c);
    const sandNear = new THREE.Color(0x7c6b56), hazeC = new THREE.Color(0x2a2f4c);
    const tc = new THREE.Color();
    // REVISI URUK HD v5: rumus warna pasir gurun dijadikan fungsi → dipakai juga oleh pasir di luar tembok Uruk (sama persis)
    desertColors = (x, z, n, outN, outD) => {
      const d = Math.hypot(x, z);
      const lam = Math.max(0, n.dot(moonDir)), pm = Math.max(pondAt(x, z), riverMask(x, z) * 0.9);
      const fade = Math.min(1, Math.max(0, d - (R + 260)) / 300);   // jauh = sedikit kebiruan (perspektif udara)
      const near = 1 - Math.min(1, Math.max(0, d - (R + 4)) / 45);   // sambungan mulus dengan lantai arena
      outN.copy(sandDark).lerp(sandMid, Math.min(1, lam * 2.2)).lerp(sandLit, Math.pow(Math.min(1, lam * 1.25), 3) * 0.85);
      outN.lerp(sandNear, near * 0.8).lerp(wet, pm * 0.85).lerp(hazeC, fade * 0.35);
      const ls = Math.max(0, n.dot(sunBake));
      outD.copy(dDark).lerp(dMid, Math.min(1, ls * 1.6)).lerp(dLit, Math.pow(Math.min(1, ls * 1.1), 4) * 0.8);
      outD.lerp(dNear, near * 0.85).lerp(dWet, pm * 0.8).lerp(dHaze, fade * 0.45);
    };
    const UR = UW.FLAT_R + 25;
    for (let j = 0; j <= rings; j++) for (let i = 0; i < seg; i++) {
      const a = (i / seg) * TAU, d = R + 3.2 + (OUT - R - 3.2) * Math.pow(j / rings, 1.75);
      const x = Math.cos(a) * d, z = Math.sin(a) * d, e = 0.8;
      let y = groundY(x, z);
      const nx = groundY(x - e, z) - groundY(x + e, z), nz = groundY(x, z - e) - groundY(x, z + e);
      _v.set(nx, 2 * e, nz).normalize();
      desertColors(x, z, _v, tc, td);
      // REVISI URUK HD v5 (GLITCH BUKIT PASIR DI SEKITAR URUK): segitiga gurun yang kasar (±12 m) dulu menembus tanah kota
      // yang halus → punggung pasir bergerigi. Di bawah tanah kota (r < FLAT_R+25) vertex gurun diturunkan & tak terlihat.
      if (Math.hypot(x - UW.CX, z - UW.CZ) < UR) y = Math.min(y, UW.CY) - 4;
      const o = (j * seg + i) * 3; pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; col[o] = tc.r; col[o + 1] = tc.g; col[o + 2] = tc.b;
      colD[o] = td.r; colD[o + 1] = td.g; colD[o + 2] = td.b;
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const i2 = (i + 1) % seg, A = j * seg + i, B = j * seg + i2, C = (j + 1) * seg + i2, D = (j + 1) * seg + i;
      idx.push(A, B, C, A, C, D);   // REVISI v4: urutan sisi diperbaiki → permukaan menghadap ke atas (dulu terbalik & ter-cull = "pasir hilang")
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("colorDay", new THREE.BufferAttribute(colD, 3)); g.setIndex(idx); g.computeVertexNormals();
    // warna sudah berisi pencahayaan → material Basic (ringan) + kabut; REVISI v20: + detail pasir HD & campuran siang/malam
    const gm = new THREE.MeshBasicMaterial({ vertexColors: true }); patchDual(gm, U, { sand: true });
    const dm = new THREE.Mesh(g, gm);
    group.add(dm);
    // REVISI v23 (LAG): hamparan pasir 400×128 (±205 rb segitiga) dulu SATU mesh → selalu digambar penuh walau 3/4-nya
    //  di belakang kamera. Kini dipecah per petak 360 m (geometri, resolusi & warna identik) → yang di luar pandangan
    //  kamera tidak digambar sama sekali.
    splitForCulling(dm, { cell: 360, minSpan: 100 });   // REVISI v24: resolusi gurun diturunkan → petak 360 m tetap paling hemat draw call
    desertMat = gm;
  }
  // ---- pegunungan gurun jauh: 3 lapis siluet (pengganti batu mesa tabung). Warna kabut malam dipanggang langsung
  //      (tanpa kabut scene) → lapis terjauh paling pudar kebiruan, tepi atas tersentuh cahaya bulan.
  {
    const layers = [
      { d: R + 920, h: 18, v: 58, big: 13, c: 0x10132a, top: 0x262b4c, seed: 11, cD: 0x9c7c62, tD: 0xc4a184 },
      { d: R + 1010, h: 34, v: 100, big: 9, c: 0x141a36, top: 0x2a3256, seed: 23, cD: 0x9e8c8e, tD: 0xb9a7a4 },
      { d: R + 1110, h: 54, v: 145, big: 6, c: 0x19213f, top: 0x2f3a62, seed: 37, cD: 0xa2a6ba, tD: 0xbcc2d2 },
    ];
    for (const ly of layers) {
      const n1 = noiseP(ly.seed), n2 = noiseP(ly.seed + 5), n3 = noiseP(ly.seed + 9), B3 = Math.round(ly.big * 3);
      const N = 640, pos: number[] = [], col: number[] = [], colD: number[] = [];
      const cB = new THREE.Color(ly.c), cT = new THREE.Color(ly.top), cM = new THREE.Color(0x5a6492);
      const dB = new THREE.Color(ly.cD), dT = new THREE.Color(ly.tD), dM = new THREE.Color(0xe8d0b0);
      const H = (u: number) => {
        // punggung gunung LEMBUT: tanpa puncak runcing (ridge kuadrat, bukan |x|) & detail halus frekuensi rendah
        const m = n1(u * ly.big, ly.big), q = n2(u * B3, B3) * 2 - 1, ridge = 1 - q * q;
        return Math.max(0, ly.h + ly.v * (0.75 * m * m + 0.2 * ridge * m + 0.03 * n3(u * 60, 60)) - ly.v * 0.2 * (1 - Math.min(1, m / 0.3)));
      };
      for (let i = 0; i < N; i++) {
        const u0 = i / N, u1 = (i + 1) / N, a0 = u0 * TAU, a1 = u1 * TAU, h0 = H(u0), h1 = H(u1);
        const x0 = Math.cos(a0) * ly.d, z0 = Math.sin(a0) * ly.d, x1 = Math.cos(a1) * ly.d, z1 = Math.sin(a1) * ly.d;
        const facing = Math.max(0, -(Math.cos(a0) * moonDir.x + Math.sin(a0) * moonDir.z));
        const slope = Math.max(0, (h0 - h1) / (ly.d * TAU / N)) ;   // lereng menghadap bulan sedikit terang
        const tt = cT.clone().lerp(cM, Math.min(0.5, facing * 0.25 + slope * 0.6));
        // REVISI v22 (GUNUNG HILANG SAAT KAMERA TINGGI): dulu tiap lapis hanya DINDING TEGAK setipis kertas → dilihat dari
        //  atas nyaris tak tampak. Kini gunung bervolume: lereng depan landai ke arah kota + lereng belakang menjauh.
        const fw0 = 30 + h0 * 1.6, fw1 = 30 + h1 * 1.6, bw0 = 50 + h0 * 2.4, bw1 = 50 + h1 * 2.4;
        const fx0 = Math.cos(a0) * (ly.d - fw0), fz0 = Math.sin(a0) * (ly.d - fw0), fx1 = Math.cos(a1) * (ly.d - fw1), fz1 = Math.sin(a1) * (ly.d - fw1);
        const bx0 = Math.cos(a0) * (ly.d + bw0), bz0 = Math.sin(a0) * (ly.d + bw0), bx1 = Math.cos(a1) * (ly.d + bw1), bz1 = Math.sin(a1) * (ly.d + bw1);
        pos.push(fx0, -10, fz0, fx1, -10, fz1, x1, h1, z1, fx0, -10, fz0, x1, h1, z1, x0, h0, z0);
        pos.push(x0, h0, z0, x1, h1, z1, bx1, -10, bz1, x0, h0, z0, bx1, -10, bz1, bx0, -10, bz0);
        col.push(cB.r, cB.g, cB.b, cB.r, cB.g, cB.b, tt.r, tt.g, tt.b, cB.r, cB.g, cB.b, tt.r, tt.g, tt.b, tt.r, tt.g, tt.b);
        col.push(tt.r, tt.g, tt.b, tt.r, tt.g, tt.b, cB.r, cB.g, cB.b, tt.r, tt.g, tt.b, cB.r, cB.g, cB.b, cB.r, cB.g, cB.b);
        const sunF = Math.max(0, Math.cos(a0) * 0.6 - Math.sin(a0) * 0.3), dd = dT.clone().lerp(dM, Math.min(0.45, sunF * 0.3 + slope * 0.5));
        colD.push(dB.r, dB.g, dB.b, dB.r, dB.g, dB.b, dd.r, dd.g, dd.b, dB.r, dB.g, dB.b, dd.r, dd.g, dd.b, dd.r, dd.g, dd.b);
        colD.push(dd.r, dd.g, dd.b, dd.r, dd.g, dd.b, dB.r, dB.g, dB.b, dd.r, dd.g, dd.b, dB.r, dB.g, dB.b, dB.r, dB.g, dB.b);
      }
      const mg2 = triGeo(pos, col); mg2.setAttribute("colorDay", new THREE.Float32BufferAttribute(colD, 3));
      const mm2 = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }); patchDual(mm2, U, { haze: true });
      group.add(new THREE.Mesh(mg2, mm2));
    }
  }
  // ---- air oasis: memantulkan bulan + kilau riak + jalur pantulan bulan
  // REVISI v20: AIR OASIS HD (shader riak, pantulan langit, kilau matahari/bulan, kaustik, buih & riak hujan)
  const WU = { uT: { value: 0 }, uNight: { value: 1 }, uRain: { value: 0 }, uSky: { value: new THREE.Color(0x0b1238) }, uHor: { value: new THREE.Color(0x1e2a58) },
    uSunDir: { value: moonDir.clone() }, uSunCol: { value: new THREE.Color(0xb8c8ff) }, uFogC: { value: new THREE.Color(0x161c40) }, uFogN: { value: 220 }, uFogF: { value: 1250 } };
  const nPalm = (k: number) => Math.round(k * detail);
  for (const p of ponds) {
    const px = Math.cos(p.a) * p.d, pz = Math.sin(p.a) * p.d;
    const w = new THREE.Mesh(new THREE.CircleGeometry(p.r + 6, 96), waterMaterial(p.r + 6, WU)); w.rotation.x = -PI / 2; w.position.set(px, -0.35, pz); w.scale.set(1.25, 1, 1); group.add(w);
    // REVISI v21: cincin kilau "donat" DIHAPUS → air biasa yang jernih
    // pohon kurma rimbun mengelilingi kolam (berkelompok, tinggi bervariasi)
    const n = nPalm(p.r * 0.85);
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.35, d = p.r + 6 + r() * 9; const x = px + Math.cos(a) * d * 1.2, z = pz + Math.sin(a) * d; palm(L, x, sY(x, z) - 0.3, z, 7 + r() * 7, r, detail > 0.6 ? 1 : 0.75, Math.hypot(x, z) > p.d + 4); }   // REVISI v24: sisi danau yang jauh dari arena = kurma ringan
    // alang-alang & rumput tepi air: helai tipis (segitiga) bergerombol
    const rp: number[] = [], rc: number[] = [];
    const RG = [new THREE.Color(0x2a5a2a), new THREE.Color(0x3a6a2a), new THREE.Color(0x4a6a30)];
    for (let c2 = 0; c2 < Math.round(p.r * 3 * detail); c2++) {
      const a = r() * TAU, d = p.r + 2.5 + r() * 5, cx = px + Math.cos(a) * d * 1.2, cz = pz + Math.sin(a) * d;
      for (let b = 0; b < 6; b++) {
        const ba = r() * TAU, hh = 0.9 + r() * 1.4, lx = Math.cos(ba) * 0.35, lz = Math.sin(ba) * 0.35, ox = cx + (r() - 0.5) * 0.5, oz = cz + (r() - 0.5) * 0.5, wv = 0.05;
        const gy0 = Math.max(-0.3, sY(ox, oz) - 0.12); rp.push(ox - wv, gy0, oz, ox + wv, gy0, oz, ox + lx, hh + gy0, oz + lz);
        const cc = RG[b % 3]!; rc.push(cc.r * 0.6, cc.g * 0.6, cc.b * 0.6, cc.r * 0.6, cc.g * 0.6, cc.b * 0.6, cc.r * 1.2, cc.g * 1.2, cc.b * 1.2);
      }
    }
    put(L, triGeo(rp, rc), 0);
    for (let i = 0; i < 7; i++) { const a = r() * TAU, d = p.r + 5 + r() * 3; put(L, new THREE.DodecahedronGeometry(0.8 + r() * 1.2, 1), 0x4e4a52, [px + Math.cos(a) * d * 1.2, 0, pz + Math.sin(a) * d], [r(), r(), r()], [1.3, 0.6, 1]); }
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = p.r + 4.5 + r() * 2.5; put(L, sph(0.8 + r() * 0.8, 7, 5), r() < 0.5 ? 0x24502a : 0x2f5e30, [px + Math.cos(a) * d * 1.2, sY(px + Math.cos(a) * d * 1.2, pz + Math.sin(a) * d) + 0.1, pz + Math.sin(a) * d], Z, [1.4, 0.65, 1.4]); }
    for (let i = 0; i < 14; i++) { const a = r() * TAU, d = p.r + 5 + r() * 3; put(L, sph(0.18, 5, 4), r() < 0.5 ? 0xf5f0e0 : 0xffd36a, [px + Math.cos(a) * d * 1.2, sY(px + Math.cos(a) * d * 1.2, pz + Math.sin(a) * d) + 0.85, pz + Math.sin(a) * d]); }
  }
  // kurma tunggal & kelompok kecil di padang (bukan di puncak bukit) + semak kering bercabang
  for (let i = 0; i < nPalm(30); i++) {
    const a = r() * TAU, d = R + 18 + r() * 170, x = Math.cos(a) * d, z = Math.sin(a) * d; if (pondAt(x, z) > 0.2 || cityMask(x, z) > 0 || roadMask(x, z) > 0 || riverMask(x, z) > 0.05) continue;
    const grp = r() < 0.4 ? 3 : 1;
    for (let k = 0; k < grp; k++) { const ox = x + (r() - 0.5) * 7, oz = z + (r() - 0.5) * 7; palm(L, ox, groundY(ox, oz) - 0.3, oz, 6 + r() * 6, r, 0.8, true); }
  }
  {
    const bp: number[] = [], bc: number[] = [], BC = new THREE.Color(0x5a4632), BC2 = new THREE.Color(0x6e5a3a);
    for (let i = 0; i < Math.round(160 * detail); i++) {
      const a = r() * TAU, d = R + 8 + r() * 240, x = Math.cos(a) * d, z = Math.sin(a) * d, y = groundY(x, z);
      if (cityMask(x, z) > 0 || roadMask(x, z) > 0 || riverMask(x, z) > 0.05) continue;
      for (let b = 0; b < 7; b++) {
        const ba = r() * TAU, el = 0.4 + r() * 0.8, l = 0.6 + r() * 0.7, tx = x + Math.cos(ba) * Math.cos(el) * l, ty = y + Math.sin(el) * l, tz = z + Math.sin(ba) * Math.cos(el) * l;
        bp.push(x - 0.04, y, z, x + 0.04, y, z, tx, ty, tz);
        const cc = b % 2 ? BC : BC2; bc.push(cc.r * 0.6, cc.g * 0.6, cc.b * 0.6, cc.r * 0.6, cc.g * 0.6, cc.b * 0.6, cc.r, cc.g, cc.b);
      }
    }
    put(L, triGeo(bp, bc), 0);
  }
  // batu-batu gurun berkelompok di kaki bukit (bentuk alami, bukan tabung)
  for (let i = 0; i < Math.round(26 * detail); i++) {
    const a = r() * TAU, d = R + 60 + r() * 300, x = Math.cos(a) * d, z = Math.sin(a) * d; if (pondAt(x, z) > 0.1 || cityMask(x, z) > 0 || roadMask(x, z) > 0 || riverMask(x, z) > 0.05) continue;
    const y = groundY(x, z), s0 = 1.2 + r() * 2.6;
    for (let k = 0; k < 3; k++) put(L, new THREE.DodecahedronGeometry(s0 * (0.5 + r() * 0.6), 1), k % 2 ? 0x9a8670 : 0x8a7662, [x + (r() - 0.5) * s0 * 2, y - s0 * 0.2, z + (r() - 0.5) * s0 * 2], [r(), r(), r()], [1.3, 0.5 + r() * 0.25, 1]);
  }
  // ---- REVISI v21: SUNGAI EUFRAT HD — pita air mengalir (arah arus dianimasikan), pantulan langit, kilau matahari/bulan,
  //      tepi dangkal kehijauan; alang-alang, kurma & perahu layar di sepanjang tebing
  {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], WW = RW + 9;
    for (let i = 0; i < RIV.length; i++) {
      const [x, z, acc] = RIV[i]!, [x2, z2] = RIV[Math.min(RIV.length - 1, i + 1)]!, [x0, z0] = RIV[Math.max(0, i - 1)]!;
      let tx = x2 - x0, tz = z2 - z0; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      for (const sd of [-1, 1]) { pos.push(x - tz * WW * sd, -0.55, z + tx * WW * sd); uv.push(sd < 0 ? 0 : 1, acc); }
    }
    for (let i = 0; i < RIV.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const total = RIV[RIV.length - 1]![2];
    const rm = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...WU, uLen: { value: total } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `varying vec3 vW; varying vec2 vUv2; void main(){ vUv2 = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
        uniform float uT; uniform float uNight; uniform float uRain; uniform float uLen; uniform vec3 uSky; uniform vec3 uHor; uniform vec3 uSunDir; uniform vec3 uSunCol;
        uniform vec3 uFogC; uniform float uFogN; uniform float uFogF; varying vec3 vW; varying vec2 vUv2;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
        vec2 gr(vec2 p){ float e = 0.2; return vec2(n2(p + vec2(e, 0)) - n2(p - vec2(e, 0)), n2(p + vec2(0, e)) - n2(p - vec2(0, e))) / (2.0 * e); }
        void main(){
          float across = vUv2.x, along = vUv2.y;
          float mid = 1.0 - abs(across - 0.5) * 2.0;
          vec2 q = vec2(across * 9.0, along * 0.32 - uT * 0.9);                  // aliran: pola bergerak searah sungai
          vec2 g = gr(q) * 0.55 + gr(q * 2.3 + vec2(3.1, -uT * 0.7)) * 0.3 + gr(vW.xz * 0.6 + uT * 0.3) * 0.15;
          vec3 N = normalize(vec3(-g.x * 0.28, 1.0, -g.y * 0.28));
          vec3 V = normalize(cameraPosition - vW);
          float fres = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
          vec3 R = reflect(-V, N);
          vec3 refl = mix(uHor, uSky, smoothstep(0.0, 0.55, R.y));
          vec3 deep = mix(vec3(0.04, 0.2, 0.24), vec3(0.01, 0.035, 0.08), uNight);
          vec3 shal = mix(vec3(0.26, 0.5, 0.4), vec3(0.04, 0.09, 0.12), uNight);
          vec3 col = mix(shal, deep, smoothstep(0.1, 0.75, mid));
          col = mix(col, refl, clamp(fres * 0.85, 0.0, 1.0));
          float sd = max(dot(R, uSunDir), 0.0);
          col += uSunCol * (pow(sd, 240.0) * 2.6 + pow(sd, 28.0) * 0.18);
          float streak = smoothstep(0.72, 0.95, n2(vec2(across * 22.0, along * 0.08 - uT * 0.6))) * mid;   // garis arus halus
          col += vec3(0.6, 0.7, 0.7) * streak * 0.05 * (1.0 - uNight * 0.7);
          float ends = smoothstep(0.0, 40.0, along) * (1.0 - smoothstep(uLen - 40.0, uLen, along));
          col = mix(col, uFogC, smoothstep(uFogN, uFogF, length(cameraPosition - vW)));
          gl_FragColor = vec4(col, smoothstep(0.0, 0.16, mid) * 0.95 * ends);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    rm.frustumCulled = false; group.add(rm);
    // REVISI URUK HD v5: JEMBATAN SUNGAI DIROMBAK — jembatan batu-bata Babilonia berlengkung: pilar pemecah arus di air,
    // lengkung voussoir di kedua sisi, pagar bata berpita lazuardi & tutup emas, tiang ujung bermahkota emas. Jembatan
    // UTAMA di depan Gerbang Ishtar = JEMBATAN ANGKAT (bascule): dua daun tengah terangkat saat perahu layar lewat, diapit
    // 4 menara mesin lazuardi bergerbang atas & rantai perunggu. Tabrakan tetap sama (onRiverBridge) → jalur tidak berubah.
    // REVISI v36: SEMUA 5 jembatan sungai = jembatan angkat (bascule) seperti jembatan utama → perahu layar berlayar
    //  mengelilingi kota & melewati celah daun yang terbuka (tidak lagi menembus geladak/pilar).
    const bridgeLeaves: { a: THREE.Group; b: THREE.Group; chains: THREE.Mesh[]; tops: THREE.Vector3[]; g: THREE.Group; w: number; half: number; f: number; open: number }[] = [];
    {
      // REVISI v23 (JEMBATAN HD): bata bertekstur detail (dulu warna polos)
      const brickM = cityBrickMat();
      for (const br of UW.RIVER_BRIDGES) {
        const c = Math.cos(br.a), sn = Math.sin(br.a), mid = UW.ringR(br.a);
        const [x, z] = UW.toWorld(c * mid, sn * mid), yaw = -UW.CITY_A + PI / 2 - br.a;
        const spanLen = UW.BRIDGE_DECK_HALF * 2, H = spanLen / 2, w = br.w;
        const bg = new THREE.Group(); bg.position.set(x, UW.BRIDGE_Y, z); bg.rotation.y = yaw; group.add(bg);
        const BL: THREE.BufferGeometry[] = [];
        const bx = (sx: number, sy: number, sz: number, px: number, py: number, pz: number, col: number, rot?: V3) => put(BL, new THREE.BoxGeometry(sx, sy, sz), col, [px, py, pz], rot);
        const GAP = br.main ? 12 : 10, PIER = GAP / 2 + 1.6;
        const BRICK = 0xc4a47a, BRICK2 = 0xb08e64, LAPC = 0x2456b8, GOLD = 0xe0b048, PAVE = 0xd8c49c;
        // geladak (bagian tetap) — permukaan atas = BRIDGE_Y + 0.1
        const decks: [number, number][] = [[-H, -GAP / 2], [GAP / 2, H]];
        for (const [z0, z1] of decks) {
          bx(w * 2, 0.9, z1 - z0, 0, -0.35, (z0 + z1) / 2, PAVE);
          for (let q = z0 + 1.5; q < z1 - 0.5; q += 3) bx(w * 2 - 1.4, 0.04, 0.12, 0, 0.11, q, 0xb8a47e); // nat ubin
        }
        // pilar pemecah arus
        for (const pz of [-PIER, PIER]) {
          bx(w * 2 + 1.2, 4.2, 3.0, 0, -4.6 + 2.1, pz, BRICK2);
          for (const e of [-1, 1]) put(BL, new THREE.CylinderGeometry(0, 1.6, 4.2, 4, 1), BRICK2, [e * (w + 0.8), -2.5, pz], [0, PI / 4, 0], [0.6, 1, 1]);
        }
        // lengkung voussoir di kedua muka jembatan (antara tumpuan)
        const supports = [-H, -PIER, PIER, H];
        for (const sd of [-1, 1])
          for (let k = 0; k < supports.length - 1; k++) {
            const za = supports[k]! + (k === 0 ? 0 : 1.5), zb = supports[k + 1]! - (k === supports.length - 2 ? 0 : 1.5);
            if (k === 1) continue; // celah daun angkat
            const zc = (za + zb) / 2, rad = (zb - za) / 2, N = 12;
            for (let q = 0; q <= N; q++) {
              const th = (q / N) * PI, zz = zc - Math.cos(th) * rad, yy = -0.8 - (1 - Math.sin(th)) * 2.6;
              bx(0.5, 0.45, (PI * rad) / N + 0.1, sd * (w + 0.05), yy, zz, q % 2 ? 0xe0cfa8 : BRICK, [th - PI / 2, 0, 0]);
            }
            bx(0.3, 0.6, zb - za, sd * (w + 0.1), -0.55, zc, LAPC); // pita lazuardi di bawah pagar
          }
        // pagar bata + tutup emas + tiang bermahkota (pada bagian tetap)
        for (const [z0, z1] of decks)
          for (const sd of [-1, 1]) {
            bx(0.6, 1.0, z1 - z0, sd * (w - 0.3), 0.6, (z0 + z1) / 2, BRICK);
            bx(0.66, 0.3, z1 - z0 - 0.02, sd * (w - 0.3), 0.75, (z0 + z1) / 2, LAPC); // REVISI v36: sedikit lebih lebar → tanpa kedip
            bx(0.75, 0.16, z1 - z0 + 0.05, sd * (w - 0.3), 1.18, (z0 + z1) / 2, GOLD);
            for (let q = z0 + 0.4; q <= z1 - 0.3; q += Math.max(2.5, (z1 - z0 - 0.7) / Math.max(1, Math.round((z1 - z0) / 3.5)))) {
              bx(0.9, 1.6, 0.9, sd * (w - 0.3), 0.8, q, BRICK2);
              bx(1.0, 0.14, 1.0, sd * (w - 0.3), 1.66, q, GOLD);
              put(BL, sph(0.22, 8, 6), GOLD, [sd * (w - 0.3), 1.9, q]);
            }
          }
        // tiang ujung (pylon) lazuardi di keempat sudut jembatan
        for (const ez of [-H, H])
          for (const sd of [-1, 1]) {
            const ph = br.main ? 5.5 : 3.4;
            bx(1.7, ph, 1.7, sd * (w + 0.2), ph / 2, ez, LAPC);
            bx(1.9, 0.3, 1.9, sd * (w + 0.2), ph + 0.15, ez, GOLD);
            for (let q = 0; q < 3; q++) bx(1.74, 0.12, 1.74, sd * (w + 0.2), 0.8 + q * (ph / 3), ez, 0xf0e0b0);
            put(BL, cone(0.6, 1.2, 4), GOLD, [sd * (w + 0.2), ph + 0.9, ez], [0, PI / 4, 0]);
            if (br.main) { // singa emas di atas alas di luar pylon
              const lz = ez + Math.sign(ez) * 2.8;
              bx(1.6, 1.0, 3.4, sd * (w - 0.9), 0.5, lz, LAPC);
              bx(1.0, 1.0, 2.4, sd * (w - 0.9), 1.5, lz, 0xdcb866);
              put(BL, sph(0.68, 10, 8), 0xc89a48, [sd * (w - 0.9), 2.2, lz - Math.sign(ez) * 1.1]);
              put(BL, sph(0.44, 10, 8), 0xdcb866, [sd * (w - 0.9), 2.1, lz - Math.sign(ez) * 1.6]);
            }
          }
        // menara mesin jembatan angkat + gerbang atas
        const tops: THREE.Vector3[] = [];
        const TH = br.main ? 11 : 9.5;
        {
          for (const tz of [-PIER, PIER])
            for (const sd of [-1, 1]) {
              const tx = sd * (w + 1.0);
              bx(2.6, TH, 2.6, tx, TH / 2 - 0.4, tz, BRICK);
              bx(2.7, 1.2, 2.7, tx, TH * 0.55, tz, LAPC);
              bx(2.8, 0.25, 2.8, tx, TH * 0.55 + 0.7, tz, GOLD);
              bx(2.9, 0.6, 2.9, tx, TH - 0.1, tz, LAPC);
              for (const cx of [-1, 1]) for (const cz of [-1, 1]) bx(0.7, 0.9, 0.7, tx + cx * 1.0, TH + 0.6, tz + cz * 1.0, BRICK2);
              put(BL, cyl(0.5, 0.5, 2.9, 12), 0x8a5a2a, [tx, TH - 1.4, tz - Math.sign(tz) * 1.4], [0, 0, PI / 2]); // gulungan katrol
              tops.push(new THREE.Vector3(tx * 0.82, TH - 1.4, tz - Math.sign(tz) * 1.6));
            }
          for (const tz of [-PIER, PIER]) { // balok gerbang atas
            bx(w * 2 + 2, 1.4, 1.6, 0, TH + 0.3, tz, BRICK);
            bx(w * 2 + 2.1, 0.5, 1.7, 0, TH - 0.4, tz, LAPC);
            bx(w * 2 + 2.2, 0.2, 1.8, 0, TH + 1.1, tz, GOLD);
            const nR = Math.max(2, Math.floor(w / 2.2));
            for (let q = -nR; q <= nR; q++) put(BL, sph(0.25, 8, 6), 0xf4ecd8, [q * 2.2, TH - 0.4, tz + Math.sign(tz) * 0.9]);
          }
        }
        bg.add(new THREE.Mesh(merge(BL), brickM));
        // daun angkat (bascule) — engsel di tepi celah, ujung bebas di tengah
        {
          const leaf = (dir: number) => {
            const pv = new THREE.Group(); pv.position.set(0, 0, dir * GAP / 2); bg.add(pv);
            const LL: THREE.BufferGeometry[] = [], half = GAP / 2;
            put(LL, new THREE.BoxGeometry(w * 2 - 0.2, 0.7, half - 0.08), 0x8a6238, [0, -0.25, -dir * (half / 2)]);
            const nb = Math.max(3, Math.round(half / 1.15) - 1);
            for (let q = 0; q < nb; q++) put(LL, new THREE.BoxGeometry(w * 2 - 0.3, 0.06, 0.18), 0x5a3a22, [0, 0.13, -dir * (0.6 + q * ((half - 1.0) / Math.max(1, nb - 1)))]);
            // REVISI v36: paku perunggu & pelat engsel emas (HD)
            for (let q = 0; q < 4; q++) for (const sd of [-1, 1]) put(LL, sph(0.07, 6, 4), GOLD, [sd * (w - 0.9), 0.14, -dir * (0.9 + q * (half - 1.4) / 3)]);
            for (const sd of [-1, 1]) put(LL, new THREE.BoxGeometry(0.9, 0.12, 0.3), GOLD, [sd * (w * 0.5), 0.12, -dir * 0.2]);
            for (const sd of [-1, 1]) {
              put(LL, new THREE.BoxGeometry(0.25, 0.9, half - 0.2), 0x5a3a22, [sd * (w - 0.35), 0.55, -dir * (half / 2)]);
              put(LL, new THREE.BoxGeometry(0.32, 0.12, half - 0.1), GOLD, [sd * (w - 0.35), 1.05, -dir * (half / 2)]);
              put(LL, new THREE.BoxGeometry(0.5, 0.25, 0.5), GOLD, [sd * (w - 0.6), 0.15, -dir * (half - 0.4)]);
            }
            put(LL, new THREE.BoxGeometry(w * 2 - 0.2, 0.35, 0.5), LAPC, [0, -0.45, -dir * (half - 0.3)]);
            pv.add(new THREE.Mesh(merge(LL), brickM));
            return pv;
          };
          const la = leaf(1), lb = leaf(-1);
          const chainM = new THREE.MeshLambertMaterial({ color: 0x6a4a2a });
          const chains: THREE.Mesh[] = [];
          for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 5), chainM); bg.add(m); chains.push(m); }
          // posisi jembatan di sepanjang sungai (pecahan 0..1) → perahu menunggu / lewat
          let best = 1e9, bf = 0;
          for (let i = 0; i < RIV.length; i++) { const dd = Math.hypot(RIV[i]![0] - x, RIV[i]![1] - z); if (dd < best) { best = dd; bf = i / (RIV.length - 1); } }
          bridgeLeaves.push({ a: la, b: lb, chains, tops, g: bg, w, half: GAP / 2, f: bf, open: 0 });
        }
      }
      // REVISI v22: RAMP LANDAI menyatu dengan geladak — permukaan atas persis sama dengan tabrakan (UW.riverBridgeY):
      // turun mulus dari geladak (BRIDGE_Y + 0.1) ke tanah tanggul. Dulu kotak tumpuan menonjol di atas geladak & tabrakan
      // langsung turun ke tanah → kaki pemain/NPC terbenam di ujung jembatan. Batu tepi + pita lazuardi di kedua sisi.
      {
        const RL: THREE.BufferGeometry[] = [];
        const tp: number[] = [], tc: number[] = [];
        const quad = (a: number[], b: number[], c: number[], d: number[], col: THREE.Color) => {
          tp.push(...a, ...b, ...c, ...a, ...c, ...d);
          for (let q = 0; q < 6; q++) tc.push(col.r, col.g, col.b);
        };
        const cTop = new THREE.Color(0xd8c49c), cSide = new THREE.Color(0xb08e64), cCurb = new THREE.Color(0xe6d6ae), cLap = new THREE.Color(0x2456b8);
        UW.RIVER_BRIDGES.forEach((br, bi) => {
          const c = Math.cos(br.a), sn = Math.sin(br.a), mid = UW.ringR(br.a);
          for (const sign of [-1, 1]) {
            const P = (d: number, lat: number, y: number) => {
              const dd = mid + sign * d;
              const [wx, wz] = UW.toWorld(c * dd - sn * lat, sn * dd + c * lat);
              return [wx, y, wz];
            };
            const d0 = UW.BRIDGE_DECK_HALF - 0.05, d1 = UW.BRIDGE_DECK_HALF + UW.BRIDGE_RAMP, y0 = UW.BRIDGE_Y + 0.1, y1 = UW.bridgeRampGround(bi, sign) + (br.main ? 0.14 : 0.05);
            const w = br.w, N = 6;
            for (let q = 0; q < N; q++) {
              const ka = q / N, kb = (q + 1) / N, da = d0 + (d1 - d0) * ka, db = d0 + (d1 - d0) * kb;
              const ya = y0 + (y1 - y0) * ka, yb = y0 + (y1 - y0) * kb;
              const shade = cTop.clone().multiplyScalar(q % 2 ? 0.97 : 1.02);
              // permukaan jalan ramp
              quad(P(da, -w + 0.7, ya), P(da, w - 0.7, ya), P(db, w - 0.7, yb), P(db, -w + 0.7, yb), shade);
              for (const sd of [-1, 1]) {
                const li = sd * (w - 0.7), lo = sd * w, hc = 0.32;
                // batu tepi (curb) sedikit lebih tinggi, dengan pita lazuardi di sisi luar
                quad(P(da, li, ya + hc), P(da, lo, ya + hc), P(db, lo, yb + hc), P(db, li, yb + hc), cCurb);
                quad(P(da, li, ya), P(da, li, ya + hc), P(db, li, yb + hc), P(db, li, yb), cCurb);
                quad(P(da, lo, ya + hc), P(da, lo, ya - 0.25), P(db, lo, yb - 0.25), P(db, lo, yb + hc), cLap);
                // dinding sayap bata menutup sela di bawah ramp sampai tanah
                quad(P(da, lo, ya - 0.25), P(da, lo, y1 - 1.6), P(db, lo, y1 - 1.6), P(db, lo, yb - 0.25), cSide);
              }
            }
          }
        });
        if (tp.length) {
          put(RL, triGeo(tp, tc), 0);
          const rampMesh = new THREE.Mesh(merge(RL), cityBrickMat());
          group.add(rampMesh);
        }
      }
    }
    // alang-alang, kurma & batu di tebing
    const rp: number[] = [], rc: number[] = [], RG = [new THREE.Color(0x2a5a2a), new THREE.Color(0x3a6a2a), new THREE.Color(0x56743a)];
    for (let i = 2; i < RIV.length - 2; i++) {
      const [x, z] = RIV[i]!, [x2, z2] = RIV[i + 1]!; let tx = x2 - x, tz = z2 - z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      for (const sd of [-1, 1]) {
        if (r() < 0.8) for (let c2 = 0; c2 < 3; c2++) {
          const off = RW + 5 + r() * 8, cx2 = x - tz * off * sd + tx * (r() - 0.5) * 6, cz2 = z + tx * off * sd + tz * (r() - 0.5) * 6, cy = sY(cx2, cz2);
          if (cityMask(cx2, cz2) > 0.5) continue;
          for (let b = 0; b < 5; b++) {
            const ba = r() * TAU, hh = 1 + r() * 1.8, lx = Math.cos(ba) * 0.4, lz = Math.sin(ba) * 0.4, ox = cx2 + (r() - 0.5) * 0.6, oz = cz2 + (r() - 0.5) * 0.6;
            rp.push(ox - 0.06, cy - 0.1, oz, ox + 0.06, cy - 0.1, oz, ox + lx, cy + hh, oz + lz);
            const cc = RG[b % 3]!; rc.push(cc.r * 0.6, cc.g * 0.6, cc.b * 0.6, cc.r * 0.6, cc.g * 0.6, cc.b * 0.6, cc.r * 1.2, cc.g * 1.2, cc.b * 1.2);
          }
        }
        if (i % 5 === 0 && r() < 0.75 * detail + 0.2) {
          const off = RW + 14 + r() * 14, px2 = x - tz * off * sd, pz2 = z + tx * off * sd;
          if (cityMask(px2, pz2) < 0.3 && roadMask(px2, pz2) <= 0) palm(L, px2, sY(px2, pz2) - 0.3, pz2, 7 + r() * 7, r, detail > 0.6 ? 0.9 : 0.7, true);
        }
      }
    }
    put(L, triGeo(rp, rc), 0);
    // perahu layar (felucca) hanyut pelan menyusuri arus
    const boats: { m: THREE.Group; u: number; f: number; dir: number; lg: THREE.Sprite; bf: number; side: number; lat: number }[] = [];
    // REVISI v36: semua jembatan bisa diangkat → perahu layar berlayar bolak-balik di SELURUH lingkar sungai kota
    //  (dari sebelum jembatan pertama sampai sesudah jembatan terakhir), lewat TENGAH celah tiap jembatan angkat.
    const rivLen = RIV[RIV.length - 1]![2];
    const fs = bridgeLeaves.map((b) => b.f), margin = 70 / rivLen;
    const boatLo = Math.max(0.03, Math.min(...fs) - margin), boatHi = Math.min(0.97, Math.max(...fs) + margin);
    const sailGeo = sailBoatGeo(true), sailMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    for (let k = 0; k < 4; k++) {
      const b = new THREE.Group();
      b.add(new THREE.Mesh(sailGeo, sailMat));
      b.add(sailCrew()); // REVISI v50: awak perahu layar berbentuk orang (geometri & wajah warga asli)
      const lg = glowSprite(0xffb050, 2.2, 0.55); lg.position.set(0.5, 2.1, -3.3); b.add(lg);
      group.add(b); boats.push({ m: b, u: 0.12 + k * 0.17, f: boatLo + (boatHi - boatLo) * (0.1 + k * 0.24), dir: k % 2 ? 1 : -1, lg, bf: 0, side: k % 2 ? 1 : -1, lat: 0 });
    }
    // REVISI v37: PERAHU LAYAR HANYA BERLAYAR DI JAM PELABUHAN (07.00–19.00). Di luar jam itu tiap perahu menuju tempat
    //  labuh SENDIRI di tepi sungai (≥ 45 m dari jembatan, antar-perahu ≥ 60 m → tidak menumpuk), menepi & berlabuh.
    {
      const cand: number[] = [];
      for (let f = boatLo; f <= boatHi; f += 4 / rivLen) if (fs.every((bf) => Math.abs(bf - f) * rivLen > 45)) cand.push(f);
      const pick: number[] = [];
      for (const bt of boats) {
        let best = -1, bd = Infinity;
        for (const f of cand) {
          if (pick.some((p) => Math.abs(p - f) * rivLen < 60)) continue;
          const d = Math.abs(f - bt.f);
          if (d < bd) { bd = d; best = f; }
        }
        bt.bf = best >= 0 ? best : bt.f;
        pick.push(bt.bf);
      }
    }
    let lastT = -1;
    const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
    const want = bridgeLeaves.map(() => false);
    anim.push((t) => {
      const dt = lastT < 0 ? 0 : Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
      want.fill(false);
      const hrB = civicView.hour, sailing = hrB < 0 || jobOpen("harbor", hrB), lampB = hrB < 0 || lightsOn(hrB);
      for (const bt of boats) {
        bt.lg.visible = lampB;
        // malam: menuju tempat labuh sendiri lalu menepi; siang: kembali ke lajur tengah & berlayar lagi
        let moor = false;
        if (!sailing) {
          const gap = (bt.bf - bt.f) * rivLen;
          if (Math.abs(gap) < 0.6) moor = true;
          else bt.dir = gap > 0 ? 1 : -1;
        }
        const latT = moor ? bt.side * (RW - 4.5) : 0;
        bt.lat += Math.max(-dt * 0.6, Math.min(dt * 0.6, latT - bt.lat));
        if (moor || (sailing && Math.abs(bt.lat) > 0.3)) continue;
        // jembatan TERDEKAT di depan perahu: minta dibuka bila ≤ 45 m; berhenti menunggu bila daun belum terbuka penuh
        let stop = false;
        for (let bi = 0; bi < bridgeLeaves.length; bi++) {
          const bl = bridgeLeaves[bi]!, ahead = (bl.f - bt.f) * rivLen * bt.dir;
          if (ahead > -16 && ahead < 45) want[bi] = true;
          if (ahead > 12 && ahead < 26 && bl.open < 0.97) stop = true;
        }
        // jaga jarak dengan perahu lain di depan (tidak bertabrakan saat antre di jembatan)
        for (const o of boats) if (o !== bt && o.dir === bt.dir) { const gap = (o.f - bt.f) * rivLen * bt.dir; if (gap > 0 && gap < 14) stop = true; }
        if (!stop) bt.f += sailing ? dt * 0.0016 * bt.dir : Math.min(Math.abs(bt.bf - bt.f), dt * 0.0016) * bt.dir;
        if (bt.f > boatHi) { bt.f = boatHi; bt.dir = -1; }
        if (bt.f < boatLo) { bt.f = boatLo; bt.dir = 1; }
      }
      for (let bi = 0; bi < bridgeLeaves.length; bi++) {
        const bl = bridgeLeaves[bi]!;
        // buka hanya bila kamera/pemain jauh (> 70 m) → pemain tidak pernah melihat/berjalan di atas celah terbuka
        const camFar = Math.hypot(bridgeCam.x - bl.g.position.x, bridgeCam.z - bl.g.position.z) > 70;
        bl.open = Math.min(1, Math.max(0, bl.open + (want[bi] && camFar ? dt * 0.25 : -dt * (camFar ? 0.3 : 0.6))));
        const e = bl.open * bl.open * (3 - 2 * bl.open), ang = e * 1.25;
        bl.a.rotation.x = ang; bl.b.rotation.x = -ang;
        if (!bl.g.visible) continue;
        // rantai perunggu: dari katrol menara ke ujung daun
        bl.a.updateMatrix(); bl.b.updateMatrix();
        for (let k = 0; k < 4; k++) {
          const lf = k < 2 ? bl.b : bl.a, top = bl.tops[k]!, sd = k % 2 ? 1 : -1;
          const hw = bl.w - 0.6, half = bl.half;
          _q.set(sd * hw, 0.2, (lf === bl.a ? -1 : 1) * (half - 0.4)).applyMatrix4(lf.matrix);
          _p.copy(top); _p.x = Math.sign(top.x) === sd ? top.x : -top.x;
          const ch = bl.chains[k]!, len = _p.distanceTo(_q);
          ch.position.copy(_p).add(_q).multiplyScalar(0.5); ch.scale.set(1, len, 1);
          ch.quaternion.setFromUnitVectors(_up, _q.clone().sub(_p).normalize());
        }
      }
      for (const bt of boats) {
        const f = bt.f, fi = f * (RIV.length - 1), i0 = Math.min(RIV.length - 2, Math.floor(fi)), w = fi - i0;
        const [ax, az] = RIV[i0]!, [bx, bz] = RIV[i0 + 1]!;
        const tx = bx - ax, tz = bz - az, tl = Math.hypot(tx, tz) || 1;
        const x = ax + (bx - ax) * w - (tz / tl) * bt.lat, z = az + (bz - az) * w + (tx / tl) * bt.lat;
        // jalur TENGAH sungai (perahu nelayan menjala di lajur ±4.5 m) → selalu tepat di tengah celah jembatan
        bt.m.position.set(x, -0.5 + Math.sin(t * 1.3 + bt.u * 20) * 0.08, z);
        bt.m.rotation.set(Math.sin(t * 0.9 + bt.u * 9) * 0.03, Math.atan2(tx, tz) + (bt.dir < 0 ? PI : 0), Math.sin(t * 1.1 + bt.u * 7) * 0.04);
      }
    });
  }
  const city = buildUrukCity(group, anim, detail, (rad) => waterMaterial(rad, WU), desertMat ? { mat: desertMat, colors: desertColors } : undefined);
  // ---- REVISI v20: JALAN PROSESI HD dari tepi arena sampai Gerbang Ishtar — ubin batu bertekstur, bingkai batu kapur,
  //      pita lazuardi, tiang lampu anglo, kurma, patung singa Babilonia & panji berselang-seling, plus perkemahan kafilah.
  {
    // REVISI v24 (SAMBUNGAN JALAN ↔ JEMBATAN SIMETRIS): lebar jalan = lebar lajur ramp jembatan utama (dulu 7.5 vs 8.3 m)
    const RW = UW.RIVER_BRIDGES[0]!.w - 0.7, d0 = R + 3.2, d1 = GATE_D + 2, N = Math.round(90 * Math.max(0.7, detail));
    const sx = -CDZ, sz = CDX;   // arah samping jalan
    // REVISI v23 (BETON DI CELAH JEMBATAN ANGKAT): dulu pita jalan & bingkainya digambar MENERUS melewati sungai →
    //  saat daun jembatan angkat terbuka, celahnya tetap tertutup "beton". Kini jalan berhenti di pangkal ramp jembatan
    //  utama; geladak, ramp & daun angkat jembatan sendiri yang menjadi permukaan jalan di atas sungai.
    const mb = UW.RIVER_BRIDGES.find((b) => b.main)!;
    const [mbx, mbz] = UW.toWorld(UW.ringR(mb.a) * Math.cos(mb.a), UW.ringR(mb.a) * Math.sin(mb.a));
    const dB = mbx * CDX + mbz * CDZ, dSkip = UW.BRIDGE_DECK_HALF + UW.BRIDGE_RAMP;
    const onBr = (d: number) => Math.abs(d - dB) < dSkip;
    // REVISI v24: jalan berhenti TEPAT di ujung ramp di kedua sisi sungai (dulu berhenti di kelipatan ruas 3 m → celah
    //  tanah tak sama panjang di sisi gerbang & sisi arena). Titik ujung ramp disisipkan ke deret ruas.
    const dl: number[] = [];
    for (let i = 0; i <= N; i++) dl.push(d0 + (d1 - d0) * (i / N));
    dl.push(dB - dSkip, dB + dSkip);
    dl.sort((a, b) => a - b);
    const pos: number[] = [], uv: number[] = [];
    for (const d of dl) {
      const y = roadY(d) + 0.14;
      for (const sd of [-1, 1]) { pos.push(CDX * d + sx * RW * sd, y, CDZ * d + sz * RW * sd); uv.push(sd < 0 ? 0 : 2, (d - d0) / (RW * 2 / 2)); }
    }
    const idx: number[] = [];
    for (let i = 0; i < dl.length - 1; i++) { const a = i * 2; if (onBr((dl[i]! + dl[i + 1]!) / 2) || dl[i + 1]! - dl[i]! < 1e-3) continue; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); rg.setIndex(idx); rg.computeVertexNormals();
    const rm = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ map: pavingTexture(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 }));
    group.add(rm);
    const segs = Math.round((d1 - d0) / 6);
    // REVISI v24: bingkai jalan DIPOTONG PRESISI di ujung ramp jembatan (simetris di kedua sisi sungai)
    for (let i = 0; i < segs; i++) {
      const sa = d0 + i * ((d1 - d0) / segs), sb = sa + (d1 - d0) / segs, ang = -CITY_A + PI / 2;
      const pieces: [number, number][] = [];
      if (sb <= dB - dSkip || sa >= dB + dSkip) pieces.push([sa, sb]);
      else { if (sa < dB - dSkip) pieces.push([sa, dB - dSkip]); if (sb > dB + dSkip) pieces.push([dB + dSkip, sb]); }
      for (const [pa, pb] of pieces) {
        if (pb - pa < 0.05) continue;
        const d = (pa + pb) / 2, y = roadY(d), len = pb - pa + 0.05;
        for (const sd of [-1, 1]) {
          const ex = CDX * d + sx * (RW + 0.5) * sd, ez = CDZ * d + sz * (RW + 0.5) * sd;
          put(L, new THREE.BoxGeometry(1, 0.55, len), 0xd8c49c, [ex, y + 0.2, ez], [0, ang, 0]);          // bingkai batu kapur
          put(L, new THREE.BoxGeometry(0.35, 0.2, len), 0x2456b8, [ex - sx * sd * 0.55, y + 0.4, ez - sz * sd * 0.55], [0, ang, 0]);   // pita lazuardi
        }
      }
    }
    let k = 0;
    for (let d = d0 + 8; d < d1 - 6; d += 15, k++) {
      const y = roadY(d);
      for (const sd of [-1, 1]) {
        const ox = CDX * d + sx * (RW + 3) * sd, oz = CDZ * d + sz * (RW + 3) * sd;
        if (UW.riverDist(ox, oz) < UW.RIVER_HALF_W + 14) continue;   // REVISI URUK HD: jalan menyeberang sungai lewat jembatan
        if (Math.abs(d - dB) < dSkip + 9) continue;   // REVISI v24: pangkal jembatan diisi gapura kembar simetris (di bawah)
        if (k % 3 === 1) {
          // patung singa Babilonia (berjalan, bersurai) di atas alas berglasir biru
          put(L, new THREE.BoxGeometry(2.4, 1.1, 4.2), 0x2456b8, [ox, y + 0.55, oz], [0, -CITY_A + PI / 2, 0]);
          put(L, new THREE.BoxGeometry(1.5, 1.4, 3), 0xdcb866, [ox, y + 1.95, oz], [0, -CITY_A + PI / 2, 0]);
          put(L, sph(0.95, 8, 6), 0xc89a48, [ox - CDX * 1.6, y + 2.9, oz - CDZ * 1.6]);
          put(L, sph(0.6, 8, 6), 0xdcb866, [ox - CDX * 2.3, y + 2.8, oz - CDZ * 2.3]);
          for (const lg of [-1, 1]) for (const fb of [-1, 1]) put(L, cyl(0.22, 0.25, 1.2, 6), 0xdcb866, [ox + CDX * fb * 1.1 + sx * lg * 0.5, y + 1.6, oz + CDZ * fb * 1.1 + sz * lg * 0.5]);
        } else if (k % 3 === 2) {
          palm(L, ox + sx * sd * 1.5, y - 0.3, oz + sz * sd * 1.5, 7 + r() * 4, r, 0.85);
          // panji tinggi biru-emas
          put(L, cyl(0.14, 0.16, 8, 6), 0x4a3422, [ox, y + 4, oz]);
          put(L, new THREE.BoxGeometry(0.1, 3.2, 1.8), sd > 0 ? 0x2456b8 : 0x9a1e1e, [ox + CDX * 0.9, y + 6, oz + CDZ * 0.9], [0, -CITY_A, 0]);
        }
        // tiang lampu: tiang bata + mangkuk anglo + api
        put(L, new THREE.BoxGeometry(0.9, 0.5, 0.9), 0x8a7050, [ox - sx * sd * 1.6, y + 0.25, oz - sz * sd * 1.6]);
        put(L, cyl(0.24, 0.3, 3.6, 8), 0x9a7c58, [ox - sx * sd * 1.6, y + 2.2, oz - sz * sd * 1.6]);
        put(L, cyl(0.6, 0.3, 0.45, 10), 0xe0b048, [ox - sx * sd * 1.6, y + 4.15, oz - sz * sd * 1.6]);
        addFire(group, anim, ox - sx * sd * 1.6, y + 4.3, oz - sz * sd * 1.6, 2.2);
      }
    }
    // REVISI v24 (PANGKAL JEMBATAN SIMETRIS): di KEDUA ujung ramp jembatan utama — sisi Gerbang Ishtar & sisi arena —
    //  sepasang singa penjaga berglasir di atas alas lazuardi-emas + tiang anglo menyala, diletakkan cermin persis.
    for (const side2 of [-1, 1]) {
      const d = dB + side2 * (dSkip + 2.2), y = roadY(d);
      for (const sd of [-1, 1]) {
        const ox = CDX * d + sx * (RW + 2.4) * sd, oz = CDZ * d + sz * (RW + 2.4) * sd, ang = -CITY_A + PI / 2;
        put(L, new THREE.BoxGeometry(2.8, 1.2, 4.4), 0x2456b8, [ox, y + 0.6, oz], [0, ang, 0]);
        put(L, new THREE.BoxGeometry(3.0, 0.16, 4.6), 0xe0b048, [ox, y + 1.25, oz], [0, ang, 0]);
        put(L, new THREE.BoxGeometry(1.5, 1.4, 3), 0xdcb866, [ox, y + 2.0, oz], [0, ang, 0]);
        // kepala singa menghadap jalan (ke arah sungai)
        const hx = -CDX * side2, hz = -CDZ * side2;
        put(L, sph(0.95, 10, 8), 0xc89a48, [ox + hx * 1.6, y + 2.95, oz + hz * 1.6]);
        put(L, sph(0.6, 10, 8), 0xdcb866, [ox + hx * 2.3, y + 2.85, oz + hz * 2.3]);
        for (const lg of [-1, 1]) for (const fb of [-1, 1]) put(L, cyl(0.22, 0.25, 1.2, 6), 0xdcb866, [ox + CDX * fb * 1.1 + sx * lg * 0.5, y + 1.65, oz + CDZ * fb * 1.1 + sz * lg * 0.5]);
        const lx = ox - CDX * side2 * 3.6, lz = oz - CDZ * side2 * 3.6;
        put(L, new THREE.BoxGeometry(1.0, 0.6, 1.0), 0x2456b8, [lx, y + 0.3, lz], [0, ang, 0]);
        put(L, cyl(0.26, 0.32, 3.8, 10), 0xd8c49c, [lx, y + 2.5, lz]);
        put(L, cyl(0.66, 0.32, 0.5, 12), 0xe0b048, [lx, y + 4.6, lz]);
        addFire(group, anim, lx, y + 4.8, lz, 2.2);
      }
    }
    // ---- REVISI v36: PERKEMAHAN KAFILAH HD (kecil, rapi, PADAT) — 3 tenda kafilah kecil mengelilingi api unggun, pintu
    //  menghadap api, 3 bantal duduk para pengelana yang begadang bercerita (NPC di urukLife), 2 unta berbaring di
    //  belakang kemah. Tata letak & tabrakan: UW.caravanCamp() / UW.campSolid() — yang digambar = yang ditabrak.
    //  Dulu 4 tenda besar + unta berpusat ±29 m dari sungai → sebagian "kelewat" ke tebing sungai & bisa ditembus.
    const surf = (x: number, z: number) => Math.max(groundY(x, z), UW.urukSurfaceY(x, z));
    const CAMP = UW.caravanCamp();
    const cx0 = CAMP.x, cz0 = CAMP.z;
    const TENT = [0x8a2a22, 0x2a3e6a, 0x6a4a2a], STRIPE = [0xeadcc0, 0xe0b048, 0xd8c49c], TRIM = [0xe0b048, 0xc83a2a, 0x2456b8];
    CAMP.tents.forEach((T, i) => {
      const tx = T.x, tz = T.z;
      let ty = -1e9;
      for (const [ox, oz] of [[0, 0], [1.2, 1.5], [-1.2, 1.5], [1.2, -1.5], [-1.2, -1.5]] as const) ty = Math.max(ty, surf(tx + ox, tz + oz));
      const yaw = T.yaw, c = Math.cos(yaw), sn = Math.sin(yaw), col = TENT[i % 3]!, stc = STRIPE[i % 3]!, trc = TRIM[i % 3]!;
      const at = (lx: number, ly: number, lz: number): V3 => [tx + c * lx + sn * lz, ty + ly, tz - sn * lx + c * lz];
      const HW = T.hw, HL = T.hl - 0.05, RY = 1.78, EY = 0.42;
      // REVISI v63 — KEMAH HD TANPA GLITCH: dulu alas, garis atap & permadani adalah kotak-kotak tipis yang SALING
      //  MENUMPUK sebidang (selisih 4–5 mm) → berkedip (z-fighting) saat kamera bergerak. Kini tiap warna adalah
      //  bidang SENDIRI yang bersebelahan (tidak menumpuk), dan atap kain berupa jaring lengkung yang melendut alami.
      // alas permadani: lajur-lajur bersebelahan (merah · emas · biru) setebal 4 cm, 5 cm di atas tanah
      {
        const W2 = HW + 0.15, L0 = -HL + 0.15 - 0.25, L1 = HL + 0.15 + 0.25, xs = [-W2, -0.96, -0.9, -0.48, -0.36, 0.36, 0.48, 0.9, 0.96, W2];
        const cs = [0x7a2a1e, 0xe0b048, 0x7a2a1e, 0x2456b8, 0x7a2a1e, 0x2456b8, 0x7a2a1e, 0xe0b048, 0x7a2a1e];
        for (let k = 0; k < cs.length; k++) {
          const a0 = xs[k]!, a1 = xs[k + 1]!;
          put(L, new THREE.BoxGeometry(a1 - a0, 0.04, L1 - L0), cs[k]!, at((a0 + a1) / 2, 0.05, (L0 + L1) / 2), [0, yaw, 0]);
        }
      }
      // atap pelana KAIN HD: jaring 14×10 per sisi, melendut di antara bubungan & tepi (dan di tengah panjangnya),
      //  garis tenun = lajur warna pada jaring itu sendiri (bukan kotak ditumpuk) + rumbai di sisi bawah
      for (const sd of [-1, 1]) {
        const NU = 14, NV = 10, P: number[] = [], C: number[] = [], cA = new THREE.Color(col), cS = new THREE.Color(stc), cD = new THREE.Color(col).multiplyScalar(0.82);
        const pt = (u: number, v: number): V3 => {
          const lz = -HL + v * HL * 2,
            sag = 0.09 * Math.sin(PI * u) + 0.05 * Math.sin(PI * v) * (0.4 + 0.6 * u);
          return at(sd * HW * u * 1.03, RY - (RY - EY) * u - sag, lz);
        };
        for (let i = 0; i < NU; i++)
          for (let j = 0; j < NV; j++) {
            const u0 = i / NU, u1 = (i + 1) / NU, v0 = j / NV, v1 = (j + 1) / NV, um = (u0 + u1) / 2;
            const stripe = (um > 0.2 && um < 0.27) || (um > 0.5 && um < 0.57) || (um > 0.8 && um < 0.87);
            const cc = stripe ? cS : (i + j) % 2 ? cA : cA.clone().lerp(cD, 0.35);
            const a = pt(u0, v0), b = pt(u1, v0), c2 = pt(u1, v1), d = pt(u0, v1);
            P.push(...a, ...b, ...c2, ...a, ...c2, ...d);
            for (let q = 0; q < 6; q++) C.push(cc.r, cc.g, cc.b);
          }
        put(L, triGeo(P, C), 0);
        for (let k = 0; k < 9; k++) put(L, new THREE.BoxGeometry(0.05, 0.16, 0.12), k % 2 ? trc : 0xeadcc0, at(sd * (HW * 1.03 + 0.03), EY - 0.08, -HL + 0.15 + k * ((HL * 2 - 0.3) / 8)), [0, yaw, 0]);
      }
      // dinding belakang (segitiga + dinding rendah) — kain lebih gelap
      {
        const cc = new THREE.Color(col).multiplyScalar(0.72);
        const p1 = at(-HW, EY, -HL), p2 = at(HW, EY, -HL), p3 = at(0, RY, -HL);
        put(L, triGeo([...p1, ...p2, ...p3], [cc.r, cc.g, cc.b, cc.r, cc.g, cc.b, cc.r, cc.g, cc.b]), 0);
        put(L, new THREE.BoxGeometry(HW * 2, EY, 0.04), cc.getHex(), at(0, EY / 2, -HL), [0, yaw, 0]);
        for (const sd of [-1, 1]) put(L, new THREE.BoxGeometry(0.04, EY, HL * 2), cc.getHex(), at(sd * HW, EY / 2, 0), [0, yaw, 0]);
      }
      // pintu depan: 2 tirai segitiga TERSINGKAP diikat ke tiang (bagian dalam tampak: bantal, peti & lentera)
      {
        const cc = new THREE.Color(col).multiplyScalar(0.9);
        for (const sd of [-1, 1]) {
          const p1 = at(0, RY, HL), p2 = at(sd * HW, EY, HL), p3 = at(sd * HW * 0.55, 0.05, HL + 0.25);
          put(L, triGeo([...p1, ...p2, ...p3], [cc.r, cc.g, cc.b, cc.r, cc.g, cc.b, cc.r, cc.g, cc.b]), 0);
          put(L, cyl(0.03, 0.03, 0.2, 5), trc, at(sd * HW * 0.62, 0.55, HL + 0.18));
        }
        put(L, sph(0.32, 10, 6), 0x9a2a2a, at(-0.45, 0.16, -0.6), [0, yaw, 0], [1.2, 0.45, 0.9]);
        put(L, sph(0.3, 10, 6), 0x2456b8, at(0.45, 0.15, -0.75), [0, yaw, 0], [1.2, 0.45, 0.9]);
        put(L, new THREE.BoxGeometry(0.7, 0.42, 0.42), 0x6a4422, at(0, 0.24, -1.1), [0, yaw, 0]);
        put(L, new THREE.BoxGeometry(0.74, 0.06, 0.46), 0xe0b048, at(0, 0.46, -1.1), [0, yaw, 0]);
        put(L, cyl(0.09, 0.07, 0.2, 8), 0xffc060, at(0.25, 0.6, -1.1));
      }
      // tiang depan-belakang + bubungan + tali pasak
      for (const lz of [-HL, HL]) put(L, cyl(0.045, 0.055, RY + 0.12, 6), 0x4a3422, at(0, (RY + 0.12) / 2, lz));
      put(L, cyl(0.04, 0.04, HL * 2 + 0.3, 6), 0x4a3422, at(0, RY + 0.02, 0), [PI / 2, yaw, 0]);
      put(L, sph(0.07, 8, 6), 0xe0b048, at(0, RY + 0.16, HL));
      for (const sd of [-1, 1]) for (const lz of [-HL + 0.3, HL - 0.3]) {
        const g0 = at(sd * HW, EY, lz), g1 = at(sd * (HW + 0.75), 0.02, lz), len = Math.hypot(g1[0] - g0[0], g1[1] - g0[1], g1[2] - g0[2]);
        const rope = new THREE.CylinderGeometry(0.012, 0.012, len, 3);
        const dir = new THREE.Vector3(g1[0] - g0[0], g1[1] - g0[1], g1[2] - g0[2]).normalize();
        const qq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), ee = new THREE.Euler().setFromQuaternion(qq);
        put(L, rope, 0xc8b088, [(g0[0] + g1[0]) / 2, (g0[1] + g1[1]) / 2, (g0[2] + g1[2]) / 2], [ee.x, ee.y, ee.z]);
        put(L, cyl(0.03, 0.02, 0.22, 4), 0x5a3a1e, [g1[0], g1[1] + 0.05, g1[2]]);
      }
    });
    // bantal duduk para pengelana (NPC duduk begadang di urukLife) + cangkir & kendi di depan masing-masing
    CAMP.seats.forEach((S, i) => {
      const y = surf(S.x, S.z);
      // REVISI v63: bantal HD (bulat lebih halus + jumbai emas di 4 sudut), duduk di atas permadani (bukan menembusnya)
      put(L, sph(0.36, 16, 10), [0x9a2a2a, 0x2456b8, 0xc89a48][i % 3]!, [S.x, y + 0.13, S.z], [0, -S.yaw, 0], [1.25, 0.3, 1.1]);
      for (let q = 0; q < 4; q++) {
        const qa = -S.yaw + PI / 4 + (q * PI) / 2;
        put(L, sph(0.045, 6, 4), 0xe0b048, [S.x + Math.cos(qa) * 0.42, y + 0.12, S.z - Math.sin(qa) * 0.38]);
      }
      const fx = S.x + Math.sin(S.yaw) * 0.6, fz = S.z + Math.cos(S.yaw) * 0.6;
      put(L, cyl(0.05, 0.04, 0.09, 8), 0xc89a48, [fx + Math.cos(S.yaw) * 0.25, y + 0.105, fz - Math.sin(S.yaw) * 0.25]); // REVISI v63: di atas permadani
    });
    // unta berbaring (badan, punuk, leher melengkung, kepala, kaki terlipat) + pelana & kantong bawaan
    for (const K of CAMP.camels) {
      const uy = surf(K.x, K.z), fxx = Math.sin(K.yaw), fzz = Math.cos(K.yaw), rx = Math.cos(K.yaw), rz = -Math.sin(K.yaw);
      put(L, sph(1, 12, 8), 0xb08654, [K.x, uy + 0.62, K.z], [0, K.yaw, 0], [0.62, 0.55, 1.15]);
      put(L, sph(0.5, 10, 8), 0xa07a4a, [K.x - fxx * 0.1, uy + 1.15, K.z - fzz * 0.1], [0, K.yaw, 0], [0.9, 0.8, 1.1]);
      put(L, new THREE.BoxGeometry(1.05, 0.12, 0.9), 0x9a2a2a, [K.x, uy + 1.28, K.z], [0, K.yaw, 0]);
      for (const sd of [-1, 1]) put(L, sph(0.26, 8, 6), 0x7a5a32, [K.x + rx * sd * 0.62, uy + 0.88, K.z + rz * sd * 0.62], [0, K.yaw, 0], [0.6, 1, 1.1]);
      put(L, cyl(0.15, 0.2, 1.1, 8), 0xb08654, [K.x + fxx * 1.25, uy + 1.0, K.z + fzz * 1.25], [0.75, K.yaw, 0]);
      put(L, sph(0.22, 10, 8), 0xa07a4a, [K.x + fxx * 1.62, uy + 1.45, K.z + fzz * 1.62], [0, K.yaw, 0], [0.8, 0.75, 1.6]);
      for (const sd of [-1, 1]) for (const fb of [-0.65, 0.6]) put(L, cyl(0.1, 0.09, 0.85, 6), 0x9a7448, [K.x + rx * sd * 0.5 + fxx * fb, uy + 0.12, K.z + rz * sd * 0.5 + fzz * fb], [PI / 2, K.yaw, 0]);
    }
    // api unggun: lingkar batu + kayu bakar bersilang + bara + tungku tiga kaki dengan periuk tembaga
    const fy = surf(cx0, cz0);
    for (let k = 0; k < 12; k++) {
      const aa = (k / 12) * TAU;
      put(L, sph(0.24, 8, 6), k % 2 ? 0x6a6058 : 0x5a5048, [cx0 + Math.cos(aa) * 0.88, fy + 0.1, cz0 + Math.sin(aa) * 0.88], [0, aa, 0], [1.25, 0.7, 1]);
    }
    for (let k = 0; k < 6; k++) {
      const aa = (k / 6) * TAU + 0.3;
      put(L, cyl(0.07, 0.09, 1.1, 6), k % 2 ? 0x4a3020 : 0x5a3a22, [cx0 + Math.cos(aa) * 0.24, fy + 0.33, cz0 + Math.sin(aa) * 0.24], [Math.sin(aa) * 0.9, 0, -Math.cos(aa) * 0.9]);
    }
    put(L, cyl(0.5, 0.58, 0.06, 14), 0xff6a20, [cx0, fy + 0.05, cz0]);
    for (let k = 0; k < 3; k++) {
      const aa = (k / 3) * TAU + 0.5;
      put(L, cyl(0.025, 0.025, 1.6, 5), 0x2a2420, [cx0 + Math.cos(aa) * 0.5, fy + 0.78, cz0 + Math.sin(aa) * 0.5], [Math.sin(aa) * -0.32, 0, Math.cos(aa) * 0.32]);
    }
    put(L, sph(0.2, 10, 8), 0xb06a3a, [cx0, fy + 1.05, cz0], Z, [1, 0.8, 1]);
    put(L, cyl(0.01, 0.01, 0.4, 3), 0x2a2420, [cx0, fy + 1.4, cz0]);
    // kayu bakar cadangan & kendi air
    for (let k = 0; k < 4; k++) put(L, cyl(0.07, 0.07, 1.0, 6), 0x5a3a22, [cx0 + Math.cos(CAMP.seats[0]!.yaw + PI / 2) * 3.4, fy + 0.07 + (k > 2 ? 0.13 : 0), cz0 + k * 0.15 - Math.sin(CAMP.seats[0]!.yaw + PI / 2) * 3.4], [0, 0.3, PI / 2]);
    // REVISI v37: KEMAH LEBIH HD — permadani bundar bermotif di sekeliling api (tempat duduk bersila), tiang lentera di sela
    //  tenda (menyala 17.00–05.00 bersama api unggun), pelana, kantong air kulit & karung rempah di dekat unta, tikar kecil
    {
      // REVISI v63: permadani bundar = cincin-cincin BERSEBELAHAN (tidak menumpuk → tidak berkedip), 6 cm di atas
      //  tanah dengan bingkai tepi setebal kain; motif belah ketupat berupa ubin timbul 2 cm (bukan stiker sebidang)
      const RUG = 0.06;
      const ringAt = (r0: number, r1: number, col: number) => {
        const g = new THREE.RingGeometry(r0, r1, 64);
        g.rotateX(-PI / 2);
        put(L, g, col, [cx0, fy + RUG, cz0]);
      };
      const bands: [number, number, number][] = [
        [1.2, 1.32, 0x8a2a22], [1.32, 1.5, 0xe0b048], [1.5, 2.0, 0x8a2a22], [2.0, 2.12, 0x2456b8], [2.12, 2.55, 0x8a2a22],
        [2.55, 2.68, 0xe0b048], [2.68, 3.15, 0x8a2a22], [3.15, 3.35, 0xeadcc0],
      ];
      for (const [a0, a1, c0] of bands) ringAt(a0, a1, c0);
      put(L, new THREE.CylinderGeometry(3.35, 3.37, RUG, 64, 1, true), 0x6a2018, [cx0, fy + RUG / 2, cz0]);
      put(L, new THREE.CylinderGeometry(1.2, 1.2, RUG, 48, 1, true), 0x6a2018, [cx0, fy + RUG / 2, cz0]);
      // motif belah ketupat di cincin tengah (ubin timbul)
      for (let k = 0; k < 16; k++) {
        const aa = (k / 16) * TAU;
        put(L, new THREE.BoxGeometry(0.22, 0.02, 0.22), k % 2 ? 0xeadcc0 : 0x2a3e6a, [cx0 + Math.cos(aa) * 2.34, fy + RUG + 0.01, cz0 + Math.sin(aa) * 2.34], [0, aa + PI / 4, 0]);
      }
      // tiang lentera di 2 sela tenda (bukan di sisi jalan masuk)
      const ta = CAMP.tents.map((T) => Math.atan2(T.z - cz0, T.x - cx0)).sort((a, b) => a - b);
      const gaps = ta.map((a, i) => {
        const b = i + 1 < ta.length ? ta[i + 1]! : ta[0]! + TAU;
        return { mid: (a + b) / 2, w: b - a };
      }).sort((a, b) => a.w - b.w);
      for (const gp of gaps.slice(0, 2)) {
        const lx = cx0 + Math.cos(gp.mid) * 4.9, lz = cz0 + Math.sin(gp.mid) * 4.9, ly = surf(lx, lz);
        put(L, cyl(0.05, 0.065, 2.3, 6), 0x4a3422, [lx, ly + 1.15, lz]);
        put(L, cyl(0.03, 0.03, 0.5, 5), 0x4a3422, [lx + Math.cos(gp.mid) * -0.22, ly + 2.25, lz + Math.sin(gp.mid) * -0.22], [0, -gp.mid, PI / 2]);
        const hx = lx - Math.cos(gp.mid) * 0.42, hz = lz - Math.sin(gp.mid) * 0.42;
        put(L, cyl(0.11, 0.13, 0.26, 8), 0x8a6a2a, [hx, ly + 1.92, hz]);
        put(L, cone(0.14, 0.14, 8), 0xe0b048, [hx, ly + 2.12, hz]);
        addFire(group, anim, hx, ly + 1.86, hz, 0.32, true);
      }
      // pelana, kantong air kulit & karung rempah di dekat unta
      for (const K of CAMP.camels) {
        const uy = surf(K.x, K.z), rx = Math.cos(K.yaw), rz = -Math.sin(K.yaw);
        const bx = K.x - rx * 1.7, bz = K.z - rz * 1.7;
        put(L, sph(0.3, 10, 7), 0x8a6a3a, [bx, uy + 0.22, bz], [0, K.yaw, 0], [1, 0.75, 1.2]);
        put(L, sph(0.22, 8, 6), 0x6a4a2a, [bx + 0.45, uy + 0.18, bz + 0.25], [0, K.yaw, 0], [1.3, 0.8, 0.9]);
        put(L, cyl(0.2, 0.26, 0.5, 9), 0xd8c49c, [bx - 0.35, uy + 0.25, bz - 0.4]);
        put(L, cyl(0.21, 0.21, 0.05, 9), 0xa0582a, [bx - 0.35, uy + 0.52, bz - 0.4]);
        put(L, new THREE.BoxGeometry(1.1, 0.04, 0.7), 0x2a3e6a, [bx, uy + 0.05, bz], [0, K.yaw, 0]); // REVISI v63: tikar tidak sebidang tanah
      }
    }
    addFire(group, anim, cx0, fy + 0.42, cz0, 1.6);
  }
  group.add(new THREE.Mesh(merge(L), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));

  // ---- langit: REVISI v20 kubah siang–senja–malam + Bima Sakti & bintang (tampak saat malam cerah)
  const SU = { uTop: { value: new THREE.Color(0x02040f) }, uMid: { value: new THREE.Color(0x0b1238) }, uBot: { value: new THREE.Color(0x1e2a58) },
    uSunDir: { value: new THREE.Vector3(0, -1, 0) }, uSunCol: { value: new THREE.Color(0xfff0d0) }, uCloudCol: { value: new THREE.Color(0x1a2040) },
    uSunVis: { value: 0 }, uGold: { value: 0 }, uCloud: { value: 0.2 }, uT: { value: 0 }, uFlash: { value: 0 }, uNight: { value: 1 } };
  const skyDome = daySkyDome(1450, SU); group.add(skyDome);
  const sky = new THREE.Group(); group.add(sky);
  const bandN = new THREE.Vector3(0.55, 0.28, 0.79).normalize();
  const mw = milkyWayDome(1480, bandN); sky.add(mw.mesh);
  const stars = starField(1430, Math.round(6500 * Math.max(0.6, detail)), r, bandN);
  sky.add(stars.pts);
  anim.push((t) => { stars.mat.uniforms["uT"]!.value = t; sky.rotation.y = t * 0.0015; });
  // meteor sesekali (garis cahaya tipis yang melintas) — hanya saat malam cerah
  let starVis = 1;
  {
    const mg = new THREE.PlaneGeometry(1, 1); mg.translate(-0.5, 0, 0);
    const mm = new THREE.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const met = new THREE.Mesh(mg, mm); met.frustumCulled = false; sky.add(met);
    let next = 6, st = -1; const a0 = new THREE.Vector3(), dir = new THREE.Vector3();
    anim.push((t) => {
      if (st < 0 && t > next) { if (starVis < 0.5) { next = t + 5; return; } st = t; const az = r() * TAU, el = 0.5 + r() * 0.6; a0.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).multiplyScalar(900); dir.set(-Math.sin(az), -0.35, Math.cos(az)).normalize(); }
      if (st >= 0) {
        const u = (t - st) / 0.9;
        if (u >= 1) { st = -1; next = t + 7 + r() * 10; mm.opacity = 0; return; }
        met.position.copy(a0).addScaledVector(dir, u * 160);
        met.lookAt(0, 0, 0); met.rotateZ(Math.atan2(dir.y, 1));
        met.scale.set(70 * Math.sin(u * PI), 0.9, 1); mm.opacity = Math.sin(u * PI) * 0.75 * starVis;
      }
    });
  }
  // debu pasir terbawa angin melintasi arena
  let dustK = 1;
  {
    const N = Math.round(700 * detail), pos = new Float32Array(N * 3), seed = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const a = r() * TAU, d = Math.sqrt(r()) * (R + 30); seed[i * 3] = Math.cos(a) * d; seed[i * 3 + 1] = 0.1 + Math.pow(r(), 2) * 5; seed[i * 3 + 2] = Math.sin(a) * d; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const dustMat = new THREE.PointsMaterial({ color: 0xe8cc98, size: 0.12, transparent: true, opacity: 0.5, depthWrite: false });
    const dust = new THREE.Points(g, dustMat);
    dust.frustumCulled = false; group.add(dust);
    const veil = Array.from({ length: 10 }, (_, i) => { const s2 = glowSprite(0xd8b67e, 1, 0.1); s2.scale.set(26, 5, 1); s2.position.set(0, 1.5, 0); s2.userData["i"] = i; group.add(s2); return s2; });
    const W = (R + 30) * 2;
    let acc = 0;
    anim.push((t) => {
      dustMat.opacity = 0.5 * dustK; dust.visible = dustK > 0.02;
      acc++; if (acc % 2 || !dust.visible) return;
      for (let i = 0; i < N; i++) {
        const sx = seed[i * 3]!, sy = seed[i * 3 + 1]!, sz = seed[i * 3 + 2]!, sp = 3 + (i % 7) * 0.6;
        let px = sx + t * sp; px = ((px + W / 2) % W + W) % W - W / 2;
        pos[i * 3] = px; pos[i * 3 + 1] = sy + Math.sin(t * 1.3 + i) * 0.25; pos[i * 3 + 2] = sz + Math.sin(t * 0.7 + i * 0.37) * 0.6;
      }
      g.getAttribute("position").needsUpdate = true;
      for (const v of veil) { const i = v.userData["i"] as number, u = ((t * 0.05 + i / veil.length) % 1); v.position.set(-R - 20 + u * (2 * R + 40), 1 + (i % 3) * 0.8, ((i * 37) % 60) - 30); v.material.opacity = Math.sin(u * Math.PI) * 0.1 * dustK; }
    });
  }
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTexture(), transparent: true, depthWrite: false, fog: false }));
  moon.position.set(-190, 250, -600); moon.scale.setScalar(260); group.add(moon);
  const moonLight = new THREE.DirectionalLight(0xb8c8ff, 0.55); moonLight.position.set(-320, 330, -560); group.add(moonLight);
  // REVISI v38: bulan purnama biru (wujud bayangan Firman) — sprite terpisah, bulan biasa memudar
  const blueMoon = new THREE.Sprite(new THREE.SpriteMaterial({ map: blueMoonTexture(), transparent: true, opacity: 0, depthWrite: false, fog: false }));
  blueMoon.position.set(-190, 250, -600); blueMoon.scale.setScalar(150); blueMoon.visible = false; blueMoon.renderOrder = 1; group.add(blueMoon);
  const blueHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: blueHaloTexture(), transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  blueHalo.position.copy(blueMoon.position); blueHalo.scale.setScalar(520); blueHalo.visible = false; group.add(blueHalo);
  // REVISI v50: langit lebih indah karena bulan biru — halo kedua lebih luas (cahaya bulan menyebar lembut ke langit)
  //  + selimut cahaya biru muda yang sangat lebar di sekitar bulan (tanpa cincin)
  const blueHalo2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: blueHaloTexture(), color: 0x6fa8ff, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  blueHalo2.scale.setScalar(1100); blueHalo2.visible = false; group.add(blueHalo2);
  const moonSky = glowSprite(0x3f7fe8, 0, 0); moonSky.material.fog = false; moonSky.material.depthWrite = false; moonSky.scale.setScalar(1900); moonSky.visible = false; group.add(moonSky);
  blueMoon.scale.setScalar(175);
  // REVISI v50: hamparan pasir cakrawala di balik pegunungan (dipakai saat kamera ulti Shadow dari atas)
  const horizonSkirt = new THREE.Mesh(new THREE.RingGeometry(R + 1150, R + 2900, 96, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0a1a44, fog: true }));
  horizonSkirt.position.y = -8; horizonSkirt.visible = false; group.add(horizonSkirt);
  const SH_TOP = new THREE.Color(0x04103a), SH_MID = new THREE.Color(0x12348a), SH_BOT = new THREE.Color(0x2c5cb8), SH_FOG = new THREE.Color(0x0a1a44), SH_HEMI = new THREE.Color(0x4f7fd8), SH_DL = new THREE.Color(0x7fb0ff), SH_BLK = new THREE.Color(0x000004);
  // REVISI v20: matahari (cahaya mekar lembut di atas piringan langit)
  const sunGlow = glowSprite(0xffe2a8, 1, 0.8); sunGlow.material.fog = false; sunGlow.scale.set(170, 170, 1); group.add(sunGlow);
  // ---- REVISI v20: HUJAN (garis tetes mengikuti kamera, dihitung di GPU) + kilat
  const RN = Math.round(2600 * detail);
  const rainU = { uCam: { value: new THREE.Vector3() }, uT: { value: 0 }, uRain: { value: 0 } };
  const rain = (() => {
    const seed = new Float32Array(RN * 2 * 3), end = new Float32Array(RN * 2);
    for (let i = 0; i < RN; i++) { const x = r() * 90, y = r() * 46, z = r() * 90; for (let e = 0; e < 2; e++) { seed.set([x, y, z], (i * 2 + e) * 3); end[i * 2 + e] = e; } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(seed, 3)); g.setAttribute("aEnd", new THREE.BufferAttribute(end, 1));
    const m = new THREE.ShaderMaterial({ uniforms: rainU, transparent: true, depthWrite: false, fog: false,
      vertexShader: `attribute float aEnd; uniform vec3 uCam; uniform float uT; varying float vA;
        void main(){ vec3 p; p.x = uCam.x + mod(position.x - uCam.x, 90.0) - 45.0; p.z = uCam.z + mod(position.z - uCam.z, 90.0) - 45.0;
          p.y = uCam.y - 18.0 + mod(position.y - uT * 34.0, 46.0); p.x += aEnd * 0.32; p.y += aEnd * 1.7; vA = aEnd;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float uRain; varying float vA; void main(){ gl_FragColor = vec4(0.78, 0.82, 0.9, uRain * 0.34 * (0.35 + 0.65 * vA)); }` });
    const l = new THREE.LineSegments(g, m); l.frustumCulled = false; l.visible = false; group.add(l); return l;
  })();
  // ---- REVISI v20: KABUT SUBUH — lapisan kabut rendah melayang pelan di atas pasir & oasis
  const mist = Array.from({ length: Math.round(18 * Math.max(0.6, detail)) }, (_, i) => {
    const sp = glowSprite(0xd0d8e4, 1, 0); sp.material.fog = false; const a = r() * TAU, d = 20 + r() * (R + 80);
    sp.position.set(Math.cos(a) * d, 2 + r() * 4, Math.sin(a) * d); sp.scale.set(70 + r() * 40, 12 + r() * 6, 1); sp.userData["i"] = i; group.add(sp); return sp;
  });
  // ---- kumpulkan cahaya malam (api, jendela, suar kota) → diredupkan siang hari
  // REVISI v37: lamp = lampu/obor/api (padam di luar 17.00–05.00); selain itu hanya diredupkan siang hari seperti dulu
  const glows: { m: { color: THREE.Color }; c: THREE.Color; lamp: boolean }[] = [];
  group.traverse((o) => { if (o instanceof THREE.Sprite && o !== moon && o !== sunGlow && !mist.includes(o) && !o.userData["fire"]) {
    const c = o.material.color;
    glows.push({ m: o.material, c: c.clone(), lamp: o.material.opacity >= 0.2 && c.r > 0.9 && c.b < 0.8 });
  } });
  // REVISI PERFORMA: pendar api kini satu mesh batch per induk (warna di uniform) → tetap ikut diredupkan siang hari
  group.traverse((o) => { const hc = o.userData["fireHalo"] as THREE.Color | undefined; if (hc) glows.push({ m: { color: hc }, c: hc.clone(), lamp: true }); });
  // REVISI v37: SEMUA API (batch nyala api obor/anglo/lentera/api unggun + pantulan api di air) — padam 05.00–17.00
  const fireObjs: THREE.Object3D[] = [];
  const flameCols: { c: THREE.Color; base: THREE.Color }[] = [];
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.userData["fire"]) return;
    fireObjs.push(o);
    if (o.name === "fire-batch" && o.material instanceof THREE.ShaderMaterial) {
      const c = o.material.uniforms["uColor"]?.value as THREE.Color | undefined;
      if (c) flameCols.push({ c, base: c.clone() });
    }
  });
  let firesShown = true;
  const nightBasic: { m: THREE.MeshBasicMaterial; c: THREE.Color }[] = [];
  // REVISI v38 (PASIR GURUN GELAP SAAT SIANG): setelah splitForCulling, mesh induk gurun tinggal cangkang TANPA atribut
  //  (tanpa colorDay) tetapi masih memakai material pasir yang SAMA → dulu ikut dianggap "jendela kota" dan warna
  //  materialnya diredupkan ke 25% tiap siang. Material yang dipakai mesh ber-colorDay (pasir/gunung) kini dikecualikan.
  const dualMats = new Set<THREE.Material>();
  group.traverse((o) => { if (o instanceof THREE.Mesh && o.geometry.getAttribute("colorDay") !== undefined) dualMats.add(o.material as THREE.Material); });
  group.traverse((o) => { if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial && o.material.vertexColors && !dualMats.has(o.material) && o.geometry.getAttribute("position") !== undefined && o.geometry.getAttribute("colorDay") === undefined) {
    // jendela kota menyala (satu-satunya MeshBasic berwarna-titik tanpa colorDay di grup ini)
    nightBasic.push({ m: o.material, c: o.material.color.clone() });
  } });

  // ---- REVISI v20: TEMA DINAMIS (dibaca world.ts tiap frame): warna langit, kabut, cahaya mengikuti jam & cuaca
  const theme = { ...OASIS_THEME_BASE, fogNear: 220, fogFar: 1250, lightDir: moonDir.clone(), hour: 0, rain: 0, fogK: 0 };
  const P = {
    top: new THREE.Color(), mid: new THREE.Color(), bot: new THREE.Color(), fog: new THREE.Color(), cloud: new THREE.Color(), hs: new THREE.Color(), hg: new THREE.Color(), dl: new THREE.Color(), sun: new THREE.Color(),
    hemiInt: 1.15, dlInt: 1.25, near: 220, far: 1250, day: 0, night: 1, gold: 0, sunVis: 0, star: 1, rain: 0, fogK: 0, haze: 0, city: 1, lit: 1, tint: new THREE.Color(1, 1, 1), sunDir: new THREE.Vector3(), lightDir: moonDir.clone(),
  };
  const Q = { ...P, top: P.top.clone(), mid: P.mid.clone(), bot: P.bot.clone(), fog: P.fog.clone(), cloud: P.cloud.clone(), hs: P.hs.clone(), hg: P.hg.clone(), dl: P.dl.clone(), sun: P.sun.clone(), tint: P.tint.clone(), sunDir: P.sunDir.clone(), lightDir: P.lightDir.clone() };
  const C = (h: number) => _c.setHex(h);
  const NIGHT = { top: 0x02040f, mid: 0x0b1238, bot: 0x1e2a58, fog: 0x161c40, cloud: 0x1a2040, hs: 0x8aa0e0, hg: 0x3a2e28, dl: 0xc8d4ff };
  const DAY = { top: 0x1d5cbc, mid: 0x5b9ce0, bot: 0xcde0ea, fog: 0xd8d2c2, cloud: 0xffffff, hs: 0xd2e6ff, hg: 0xbf9e6c, dl: 0xfff0d4 };
  const GOLD = { top: 0x2a3c78, mid: 0xd4875c, bot: 0xffb36c, fog: 0xd8a078, cloud: 0xffb488, hs: 0xffc8a4, hg: 0x8a5a3a, dl: 0xffa45c };
  const RAINP = { top: 0x3b434f, mid: 0x5a626c, bot: 0x7c838a, fog: 0x6e757b, cloud: 0x666c74, hs: 0x9aa4b0, hg: 0x5a5450, dl: 0xa8b0bc };
  const DEEP = { top: 0x000106, mid: 0x02050f, bot: 0x060a1c, fog: 0x04060f, cloud: 0x05070f, hs: 0x3a4670, hg: 0x14100e, dl: 0x6a7699 };
  const FOGP = { top: 0x5a6476, mid: 0x8e98a8, bot: 0xaab2c0, fog: 0xa4adbb, cloud: 0x9aa2ae, hs: 0xb0b8c8, hg: 0x6a6460, dl: 0xc8ccd8 };
  type Pal = typeof NIGHT;
  const keys = ["top", "mid", "bot", "fog", "cloud", "hs", "hg", "dl"] as const;
  const mixPal = (dst: typeof P, a: Pal, b: Pal, k: number) => { for (const key of keys) dst[key].setHex(a[key]).lerp(C(b[key]), k); };
  const layer = (dst: typeof P, b: Pal, k: number, dim = 1) => { if (k <= 0) return; for (const key of keys) dst[key].lerp(C(b[key]).multiplyScalar(dim), k); };
  const _ck = { hour: 0, rain: 0, fog: 0, deep: 0 };
  const target = (mode: number, now: number, rainOn: boolean, fogOn: boolean) => {
    const ck = oasisClock(mode, now, rainOn, fogOn, _ck, civicView.hour);
    // REVISI v37: selama Jelajah cuaca kota TIDAK MENENTU per hari (hujan sehari penuh / kabut pagi / kabut malam);
    //  tombol Hujan / Kabut di Pengaturan tetap bisa memaksa cuaca itu menyala.
    if (civicView.hour >= 0) { ck.rain = Math.max(ck.rain, civicView.rain); ck.fog = Math.max(ck.fog, civicView.fog); }
    P.lit = lightK(ck.hour);
    sunDirOf(ck.hour, P.sunDir);
    const e = P.sunDir.y;
    P.day = sm(-0.08, 0.3, e); P.night = 1 - sm(-0.24, -0.02, e); P.gold = Math.exp(-(((e - 0.04) / 0.14) ** 2));
    P.rain = ck.rain; P.fogK = ck.fog;
    mixPal(P, NIGHT, DAY, P.day);
    layer(P, DEEP, ck.deep * 0.75 * P.night);   // tengah malam jauh lebih gelap dari malam biasa
    layer(P, GOLD, P.gold * 0.85 * (1 - ck.rain * 0.7));
    const dim = 0.25 + 0.75 * (1 - P.night);
    layer(P, RAINP, ck.rain * 0.85, dim);
    layer(P, FOGP, ck.fog * 0.9, 0.35 + 0.65 * (1 - P.night * 0.8));
    P.sun.setHex(0xfff2da).lerp(C(0xff9a4a), P.gold);
    P.hemiInt = (1.15 + 0.65 * P.day) * (1 - 0.3 * ck.rain) * (1 - 0.42 * ck.deep * P.night);
    P.dlInt = (1.25 + 2.2 * P.day) * (1 - 0.55 * ck.rain) * (1 - 0.4 * ck.fog) * (1 - 0.4 * ck.deep * P.night);
    const nearN = 220 + (300 - 220) * P.day, farN = 1250 + (1500 - 1250) * P.day;   // REVISI URUK HD: kota jauh tetap jelas
    P.near = nearN + (55 - nearN) * ck.rain; P.far = farN + (430 - farN) * ck.rain;
    P.near += (12 - P.near) * ck.fog; P.far += (260 - P.far) * ck.fog;
    P.sunVis = sm(-0.06, 0.05, e) * (1 - ck.rain) * (1 - ck.fog * 0.55);
    P.star = P.night * (1 - ck.rain) * (1 - ck.fog * 0.8);
    P.haze = Math.max(ck.rain * 0.8, ck.fog * 0.93, P.day * 0.18);
    P.city = 0.3 + 0.7 * (1 - P.day);
    P.tint.setRGB(1, 1, 1).lerp(_c.setRGB(1.14, 0.86, 0.66), P.gold * 0.75 * P.day + P.gold * 0.3).multiplyScalar(1 - 0.36 * ck.rain).multiplyScalar(1 - 0.22 * ck.fog);
    const lk = sm(-0.12, 0.06, e); P.lightDir.copy(moonDir).lerp(P.sunDir, lk).normalize();
    theme.hour = ck.hour;
  };
  // REVISI v25 (ZERO-ALLOCATION): daftar kunci transisi dibuat SEKALI (dulu array baru disusun tiap frame → GC tersendat)
  const COL_KEYS = [...keys, "sun", "tint"] as const;
  const NUM_KEYS = ["hemiInt", "dlInt", "near", "far", "day", "night", "gold", "sunVis", "star", "rain", "fogK", "haze", "city", "lit"] as const;
  const shTmp = new THREE.Color();
  let lastT = -1, first = true, flashV = 0, nextFlash = 4, lastCity = -1, lastLit = -1;
  return { group, theme,
    /** t = waktu scene; cam = posisi kamera (untuk hujan); mode = pilihan waktu (-1 otomatis). */
    update(t: number, cam?: THREE.Vector3, mode = -1, rainOn = false, fogOn = false) {
      const dt = lastT < 0 ? 0.016 : Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
      target(mode, Date.now(), rainOn, fogOn);
      // transisi halus antar waktu/cuaca (± 2 dtk) — tidak ada lompatan warna saat mengganti pilihan
      const k = first ? 1 : 1 - Math.exp(-1.6 * dt); first = false;
      for (let i = 0; i < COL_KEYS.length; i++) { const key = COL_KEYS[i]!; Q[key].lerp(P[key], k); }
      for (let i = 0; i < NUM_KEYS.length; i++) { const key = NUM_KEYS[i]!; Q[key] += (P[key] - Q[key]) * k; }
      Q.sunDir.lerp(P.sunDir, k).normalize(); Q.lightDir.lerp(P.lightDir, k).normalize();
      for (const f of anim) f(t);
      // REVISI JELAJAH URUK: langit, bintang, bulan & matahari ikut kamera (tak "menabrak" kubah saat jalan jauh), kota hidup
      if (cam) {
        skyDome.position.set(cam.x, 0, cam.z); sky.position.set(cam.x, 0, cam.z);
        moon.position.set(-190 + cam.x, 250, -600 + cam.z); blueMoon.position.set(-190 + cam.x, 250 + cam.y, -600 + cam.z); blueHalo.position.copy(blueMoon.position); blueHalo2.position.copy(blueMoon.position); moonSky.position.copy(blueMoon.position);
      }
      if (cam) bridgeCam.copy(cam);
      city.update(t, dt, cam ?? null);
      // langit
      SU.uTop.value.copy(Q.top); SU.uMid.value.copy(Q.mid); SU.uBot.value.copy(Q.bot); SU.uCloudCol.value.copy(Q.cloud); SU.uSunCol.value.copy(Q.sun);
      SU.uSunDir.value.copy(Q.sunDir); SU.uSunVis.value = Q.sunVis; SU.uGold.value = Q.gold * (1 - Q.rain); SU.uCloud.value = 0.22 + 0.78 * Math.max(Q.rain, Q.fogK * 0.6); SU.uT.value = t; SU.uNight.value = Q.night;
      starVis = Q.star; mw.mat.uniforms["uVis"]!.value = Q.star; stars.mat.uniforms["uVis"]!.value = Q.star; stars.pts.visible = mw.mesh.visible = Q.star > 0.01;
      moon.material.opacity = (1 - sm(0.0, 0.22, Q.sunDir.y)) * (1 - Q.rain * 0.9) * (1 - Q.fogK * 0.6); moon.visible = moon.material.opacity > 0.01;
      moonLight.intensity = 0.55 * Q.night * (1 - Q.rain * 0.7);
      // REVISI v38: wujud bayangan Firman → langit malam biru indah + bulan purnama biru (cukup gelap untuk bersembunyi)
      const shK = shadowSky.k, shD = shadowSky.dark, shF = shadowSky.flash;
      if (shK > 0.002 || shD > 0.002 || shF > 0.002) {
        moon.material.opacity *= 1 - shK; moon.visible = moon.material.opacity > 0.01;
        // REVISI v50 (BULAN BIRU HILANG): baris penampil bulan dulu tertelan komentar → blueMoon.visible tak pernah true.
        //  Kini bulan biru PERMANEN & diam selama wujud bayangan (juga saat ulti — bulan gerhana dihapus).
        blueMoon.material.opacity = shK * (1 - Q.rain * 0.5) * (1 - shD * 0.3);
        blueMoon.visible = blueMoon.material.opacity > 0.01;
        const pulse = 0.9 + 0.06 * Math.sin(performance.now() * 0.0005);
        blueHalo.material.opacity = blueMoon.material.opacity * 0.85 * pulse; blueHalo.visible = blueMoon.visible;
        blueHalo2.material.opacity = blueMoon.material.opacity * 0.5 * pulse; blueHalo2.visible = blueMoon.visible;
        moonSky.material.opacity = blueMoon.material.opacity * 0.55; moonSky.visible = blueMoon.visible;
        SU.uTop.value.lerp(SH_TOP, shK * 0.75); SU.uMid.value.lerp(SH_MID, shK * 0.65); SU.uBot.value.lerp(SH_BOT, shK * 0.55);
        SU.uTop.value.lerp(SH_BLK, shD * 0.9); SU.uMid.value.lerp(SH_BLK, shD * 0.85); SU.uBot.value.lerp(SH_BLK, shD * 0.75);
        moonLight.color.setHex(0xb8c8ff).lerp(SH_DL, shK); moonLight.intensity = (0.55 + 0.2 * shK) * Q.night * (1 - Q.rain * 0.7) * (1 - shD * 0.8) + shF * 3;
        SU.uFlash.value = Math.max(SU.uFlash.value, shF * 0.9);
      } else if (blueMoon.visible) { blueMoon.visible = false; blueHalo.visible = false; blueHalo2.visible = false; moonSky.visible = false; moonLight.color.setHex(0xb8c8ff); }
      // REVISI v50: hamparan cakrawala (hanya saat kamera ulti Shadow tinggi) → tak pernah tampak "ujung dunia"
      horizonSkirt.visible = shadowSky.ult > 0.01;
      if (horizonSkirt.visible && cam) (horizonSkirt.material as THREE.MeshBasicMaterial).color.copy(Q.fog).lerp(SH_FOG, shK).multiplyScalar(0.85);
      sunGlow.position.copy(Q.sunDir).multiplyScalar(820); if (cam) { sunGlow.position.x += cam.x; sunGlow.position.z += cam.z; } sunGlow.material.opacity = Q.sunVis * 0.55; sunGlow.material.color.copy(Q.sun); sunGlow.visible = Q.sunVis > 0.01;
      // tanah, gunung, air
      U.uDay.value = Q.day; U.uTint.value.copy(Q.tint); // gunung jauh menyatu ke warna cakrawala (tak jadi siluet gelap saat hujan/kabut); campuran terjadi SETELAH konversi
      // ruang warna di shader → warna kabut dikonversi ke sRGB dulu
      U.uHaze.value.copy(Q.bot).lerp(Q.fog, 0.35).convertLinearToSRGB(); U.uHazeAmt.value = Q.haze; U.uRainK.value = Q.rain;
      WU.uT.value = t; WU.uNight.value = Q.night; WU.uRain.value = Q.rain; WU.uSky.value.copy(Q.top).lerp(Q.mid, 0.4); WU.uHor.value.copy(Q.bot);
      if (Q.sunVis > 0.02) { WU.uSunDir.value.copy(Q.sunDir); WU.uSunCol.value.copy(Q.sun).multiplyScalar(Q.sunVis); }
      else { WU.uSunDir.value.copy(moonDir); WU.uSunCol.value.setHex(0xb8c8ff).multiplyScalar(0.7 * Q.night * (1 - Q.rain)); }
      WU.uFogC.value.copy(Q.fog); WU.uFogN.value = Q.near; WU.uFogF.value = Q.far;
      // cahaya malam: api tetap menyala, jendela & suar kota redup di siang hari
      // REVISI v37: lampu, obor & api menyala HANYA 17.00–05.00 (peralihan halus ±6 menit kota), siang padam total
      if (Math.abs(Q.city - lastCity) > 0.004 || Math.abs(Q.lit - lastLit) > 0.004) {
        lastCity = Q.city; lastLit = Q.lit;
        for (const g of glows) g.m.color.copy(g.c).multiplyScalar(Q.city * (g.lamp ? Q.lit : 1));
        for (const g of nightBasic) g.m.color.copy(g.c).multiplyScalar((0.25 + 0.75 * (1 - Q.day)) * (0.35 + 0.65 * Q.lit));
        for (const f of flameCols) f.c.copy(f.base).multiplyScalar(Q.lit);
      }
      const showF = Q.lit > 0.02;
      if (showF !== firesShown) { firesShown = showF; for (const o of fireObjs) o.visible = showF; }
      dustK = (1 - Q.rain) * (0.6 + 0.4 * Q.day);
      // hujan + kilat
      rain.visible = Q.rain > 0.01; rainU.uRain.value = Q.rain; rainU.uT.value = t; if (cam) rainU.uCam.value.copy(cam);
      if (Q.rain > 0.6) { nextFlash -= dt; if (nextFlash <= 0) { flashV = 1; nextFlash = 6 + Math.random() * 9; } }
      flashV = Math.max(0, flashV - dt * 3.5); SU.uFlash.value = flashV * (flashV > 0.6 || flashV < 0.3 ? 1 : 0.4);
      // kabut subuh
      for (const m2 of mist) { const i = m2.userData["i"] as number; m2.material.opacity = Q.fogK * 0.22 * (0.7 + 0.3 * Math.sin(t * 0.2 + i)); m2.visible = Q.fogK > 0.01; m2.position.x += Math.sin(i) * dt * 0.8; }
      // tema untuk world.ts
      theme.skyBot = Q.bot.getHex(); theme.skyMid = Q.mid.getHex(); theme.skyTop = Q.top.getHex(); theme.cloud = Q.cloud.getHex(); theme.fog = Q.fog.getHex(); theme.sun = Q.sun.getHex();
      theme.hemiSky = Q.hs.getHex(); theme.hemiGnd = Q.hg.getHex(); theme.dlCol = Q.dl.getHex(); theme.hemiInt = Q.hemiInt + flashV * 0.6; theme.dlInt = Q.dlInt;
      theme.fogNear = Q.near; theme.fogFar = Q.far; theme.lightDir.copy(Q.lightDir); theme.rain = Q.rain; theme.fogK = Q.fogK;
      if (shK > 0.002 || shD > 0.002 || shF > 0.002) {
        // biru lembut, sedikit lebih redup dari malam biasa (bayang-bayang lebih pekat) · kubah Azure: gelap gulita · ledakan: kilat biru-putih
        shTmp.setHex(theme.skyTop).lerp(SH_TOP, shK * 0.75).lerp(SH_BLK, shD * 0.9); theme.skyTop = shTmp.getHex();
        shTmp.setHex(theme.skyMid).lerp(SH_MID, shK * 0.65).lerp(SH_BLK, shD * 0.85); theme.skyMid = shTmp.getHex();
        shTmp.setHex(theme.skyBot).lerp(SH_BOT, shK * 0.55).lerp(SH_BLK, shD * 0.75); theme.skyBot = shTmp.getHex();
        shTmp.setHex(theme.fog).lerp(SH_FOG, shK * 0.6).lerp(SH_BLK, shD * 0.8); theme.fog = shTmp.getHex();
        shTmp.setHex(theme.hemiSky).lerp(SH_HEMI, shK * 0.6); theme.hemiSky = shTmp.getHex();
        shTmp.setHex(theme.dlCol).lerp(SH_DL, shK * 0.7); theme.dlCol = shTmp.getHex();
        theme.hemiInt = theme.hemiInt * (1 - 0.12 * shK) * (1 - 0.75 * shD) + shF * 2.4;
        theme.dlInt = theme.dlInt * (1 - 0.1 * shK) * (1 - 0.8 * shD) + shF * 2;
      }
    } };
}

const OASIS_THEME_BASE = {
  skyBot: 0x1e2a58, skyMid: 0x0b1238, skyTop: 0x02040f, cloud: 0x0b1238, sun: 0xffe6a8, fog: 0x161c40,
  hemiSky: 0x8aa0e0, hemiGnd: 0x3a2e28, hemiInt: 1.15, dlCol: 0xc8d4ff, dlInt: 1.25,
  floor: 0xffffff, stone: 0x7a6a58, ruin: 0x9a8a70, rune1: 0x8affb0, rune2: 0xffd870, cry: 0x8affb0, cryEm: 0x1a5a3a,
  mote1: 0xbfd8ff, mote2: 0xffe8c0, fall: 0, stars: 0, eclipse: 0, voidHole: 0, grass: false,
};
/** Tema dasar (malam) — dipakai bila arena belum dibangun. */
export const OASIS_THEME = OASIS_THEME_BASE;