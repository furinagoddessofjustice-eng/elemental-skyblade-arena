// REVISI World Boss 25 & 50: arena terbuka TANPA pembatas + pemandangan luas di sekelilingnya.
//  - 25: pegunungan bersalju yang seram (puncak bergerigi, hutan pohon mati, kerangka raksasa beku, badai salju).
//  - 50: kawah gunung berapi (REVISI v3: gunung berapi bergerigi raksasa, taring batu, gunung tengkorak, petir vulkanik; dinding kawah, danau lava, fumarol uap, kristal obsidian ungu, belerang kuning,
//        gunung erupsi di kejauhan) — warnanya bervariasi supaya tidak monoton merah.
import * as THREE from "three";
import { PB, box, cone, crystal, cyl, glowSprite, sph, type V3 } from "./builders";
import { taper } from "./heroKit";
import { snowGroundTexture } from "./natureTex";
import { organicArenaRadius, WORLD_BOSS_STAGES } from "../rules";

const PI = Math.PI, TAU = PI * 2;
const Z: V3 = [0, 0, 0];
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function vnoise(seed: number) {
  const h = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s); };
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
/** Pegunungan bergerigi: kerucut dengan simpul diacak + topi salju opsional. */
function peakGeo(r: () => number, rad: number, h: number, seg = 9) {
  const g = new THREE.ConeGeometry(rad, h, seg, 5);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), k = 1 - (y + h / 2) / h;
    if (k > 0.02) { p.setX(i, p.getX(i) * (0.75 + r() * 0.5)); p.setZ(i, p.getZ(i) * (0.75 + r() * 0.5)); p.setY(i, y + (r() - 0.5) * h * 0.06); }
  }
  g.translate(0, h / 2, 0);
  g.computeVertexNormals();
  return g;
}
/** REVISI 25: satu gunung utuh (batu + salju dalam SATU mesh berwarna verteks) — sebelumnya topi salju & batu dua
 *  mesh terpisah yang ujungnya saling tembus/terputus. Kaki gunung dilebarkan & dibenamkan agar menyatu dengan tanah. */
function snowPeakGeo(r: () => number, n: (x: number, y: number) => number, rad: number, h: number, seg = 11) {
  const g = new THREE.ConeGeometry(rad, h, seg, 9);
  const p = g.getAttribute("position"), col: number[] = [], c = new THREE.Color();
  const rockC = new THREE.Color(0x3a4250), rock2 = new THREE.Color(0x56606e), snowC = new THREE.Color(0xf2f6fb), snow2 = new THREE.Color(0xc8d6e8);
  const jit = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (y + h / 2) / h;   // 0 kaki → 1 puncak
    const key = `${Math.round(Math.atan2(z, x) * 100)}:${Math.round(y * 10)}`;
    let j = jit.get(key); if (j === undefined) { j = 0.78 + r() * 0.44; jit.set(key, j); }
    const flare = 1 + Math.pow(1 - k, 3) * 0.55;                     // kaki melebar landai
    const jj = k > 0.03 && k < 0.98 ? j : 1;
    p.setXYZ(i, x * jj * flare, y, z * jj * flare);
    const ang = Math.atan2(z, x), line = 0.5 + (n(ang * 3 + 7, k * 4) - 0.5) * 0.35;
    if (k > line) c.copy(snowC).lerp(snow2, n(ang * 8, k * 9) * 0.5);
    else c.copy(rockC).lerp(rock2, n(ang * 6 + 2, k * 7));
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.translate(0, h / 2, 0);
  g.computeVertexNormals();
  return g;
}
function ground(inner: number, outer: number, height: (d: number, a: number) => number, color: (d: number, a: number, h: number, c: THREE.Color) => void) {
  const g = new THREE.RingGeometry(inner, outer, 160, 46);
  const p = g.getAttribute("position"), col: number[] = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), d = Math.hypot(x, y), a = Math.atan2(-y, x);
    const h = height(d, a);
    p.setZ(i, h);
    color(d, a, h, c);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.rotateX(-PI / 2);
  g.computeVertexNormals();
  return g;
}
function mergeG(list: THREE.BufferGeometry[]) {
  let n = 0; for (const g of list) n += g.getAttribute("position").count;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const g of list) { const p = g.getAttribute("position"), c = g.getAttribute("color"); for (let i = 0; i < p.count; i++, o++) { pos.set([p.getX(i), p.getY(i), p.getZ(i)], o * 3); col.set([c.getX(i), c.getY(i), c.getZ(i)], o * 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  return g;
}
let dotTex: THREE.CanvasTexture | null = null;
/** Titik bulat lembut untuk kepingan salju/bara (bukan kotak). */
function dotTexture() {
  if (dotTex) return dotTex;
  const c = document.createElement("canvas"); c.width = c.height = 32;
  const x = c.getContext("2d")!, g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.5, "rgba(255,255,255,0.6)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  dotTex = new THREE.CanvasTexture(c);
  return dotTex;
}
function deadTree(pb: PB, r: () => number, x: number, z: number, y: number, s: number, col: number) {
  const tr: V3[] = [[x, y, z], [x + (r() - 0.5) * 0.6 * s, y + 2.4 * s, z + (r() - 0.5) * 0.6 * s], [x + (r() - 0.5) * 1.2 * s, y + 5 * s, z + (r() - 0.5) * 1.2 * s]];
  pb.add(taper(tr, 0.28 * s, 0.05 * s, 10, 6), col);
  for (let i = 0; i < 5; i++) {
    const a = r() * TAU, hy = y + (2 + r() * 2.6) * s, l = (1 + r() * 1.6) * s;
    pb.add(taper([[x, hy, z], [x + Math.cos(a) * l * 0.6, hy + l * 0.4, z + Math.sin(a) * l * 0.6], [x + Math.cos(a) * l, hy + l * 0.35 - 0.3 * s, z + Math.sin(a) * l]], 0.09 * s, 0.015, 6, 4), col);
  }
}

/** World Boss 25 — Pegunungan Salju Seram. R0 = jari-jari terluar lantai arena. */
export function createSnowPeaksVista(R0: number) {
  const group = new THREE.Group();
  group.name = "vista-snow-25";
  const r = rng(2525), n = vnoise(3);
  const H = (d: number, a: number) => {
    // REVISI: lereng naik landai lalu MENDATAR (dulu terus naik curam lalu terpotong di r=270 → tepi dunia terlihat putus)
    const u = Math.max(0, d - R0 - 6);
    const ridge = n(Math.cos(a) * 3 + d * 0.02, Math.sin(a) * 3) * 0.8 + 0.4;
    return -0.05 + (1 - Math.exp(-u / 55)) * 20 * ridge + n(a * 6, d * 0.08) * Math.min(u, 20) * 0.1;
  };
  const snowC = new THREE.Color(0xe8eef6), rockC = new THREE.Color(0x4a5464), shadowC = new THREE.Color(0xa8b8d0);
  // REVISI BUG: tanah pemandangan dulu mulai di R0-3, padahal tepi lantai arena bergelombang (min ±0.82·R0) → ada
  // CELAH berlubang yang memperlihatkan sisi gelap lantai. Sekarang tanah dimulai jauh di bawah lantai (tanpa celah)
  // dan diperluas sampai 520 agar cakrawala tertutup kabut.
  const gnd = ground(R0 * 0.7, 520, H, (d, a, h, c) => {
    c.copy(snowC).lerp(shadowC, n(a * 9, d * 0.05) * 0.45);
    if (h > 8 && n(a * 14, d * 0.1) > 0.62) c.lerp(rockC, 0.6);
  });
  group.add(new THREE.Mesh(gnd, new THREE.MeshLambertMaterial({ vertexColors: true, map: snowGroundTexture(22) })));

  // jajaran puncak gunung bersalju bergerigi di cakrawala
  const peakMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  // dua lapis: jajaran puncak utama + bukit kaki yang menjembatani tanah dan gunung (tidak ada lagi gunung "melayang")
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU + r() * 0.12, d = 165 + r() * 80, h = 60 + r() * 75, rad = 34 + r() * 26;
    const m = new THREE.Mesh(snowPeakGeo(r, n, rad, h), peakMat);
    m.position.set(Math.cos(a) * d, H(d, a) - h * 0.12, Math.sin(a) * d);
    m.rotation.y = r() * TAU;
    group.add(m);
  }
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * TAU + r() * 0.2, d = 110 + r() * 50, h = 18 + r() * 22, rad = 22 + r() * 16;
    const m = new THREE.Mesh(snowPeakGeo(r, n, rad, h, 9), peakMat);
    m.position.set(Math.cos(a) * d, H(d, a) - h * 0.25, Math.sin(a) * d);
    m.rotation.y = r() * TAU;
    group.add(m);
  }
  void peakGeo;
  const pb = new PB();
  // hutan pohon mati hitam yang menghitam & tertimbun salju
  for (let i = 0; i < 90; i++) {
    const a = r() * TAU, d = R0 + 8 + Math.pow(r(), 0.8) * 85;
    deadTree(pb, r, Math.cos(a) * d, Math.sin(a) * d, H(d, a) - 0.2, 0.9 + r() * 1.1, r() < 0.5 ? 0x1a1614 : 0x262220);
  }
  // kerangka makhluk raksasa yang membeku setengah terkubur salju
  for (let k = 0; k < 2; k++) {
    const a = k ? 2.4 : 5.4, d = R0 + 24, cx = Math.cos(a) * d, cz = Math.sin(a) * d, ry = a + PI / 2, B = 0xd8d0bc;
    const dirx = Math.cos(ry), dirz = -Math.sin(ry);
    for (let i = 0; i < 9; i++) {
      const o = (i - 4) * 2.2, x = cx + dirx * o, z = cz + dirz * o, hh = 5.5 - Math.abs(i - 3) * 0.5;
      pb.add(sph(0.6, 8, 6), B, [x, H(d, a) + 0.4, z]);
      for (const sd of [-1, 1]) pb.add(taper([[x, H(d, a) + 0.4, z], [x - dirz * sd * 3, H(d, a) + hh, z + dirx * sd * 3], [x - dirz * sd * 4.2, H(d, a) + hh * 0.35, z + dirx * sd * 4.2]], 0.32, 0.12, 10, 6), B);
    }
    const hx = cx + dirx * 12, hz = cz + dirz * 12;
    pb.add(sph(2.6, 12, 10), B, [hx, H(d, a) + 1.6, hz], Z, [1.2, 0.9, 1.6]).add(sph(0.7, 8, 6), 0x0a0c14, [hx - dirz * 1.1 + dirx * 1.6, H(d, a) + 2.2, hz + dirx * 1.1 + dirz * 1.6])
      .add(sph(0.7, 8, 6), 0x0a0c14, [hx + dirz * 1.1 + dirx * 1.6, H(d, a) + 2.2, hz - dirx * 1.1 + dirz * 1.6]);
    for (const sd of [-1, 1]) pb.add(taper([[hx - dirz * sd * 1.5, H(d, a) + 3, hz + dirx * sd * 1.5], [hx - dirz * sd * 4, H(d, a) + 7, hz + dirx * sd * 4], [hx - dirz * sd * 3, H(d, a) + 11, hz + dirx * sd * 3]], 0.4, 0.06, 10, 6), B);
  }
  // tugu batu runtuh berukir rune biru, tumpukan es tajam & batu
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + 0.3, d = R0 + 12 + r() * 14, x = Math.cos(a) * d, z = Math.sin(a) * d, y = H(d, a);
    pb.add(box(1.6, 7 + r() * 4, 1.6), 0x3c4452, [x, y + 3, z], [(r() - 0.5) * 0.25, r() * 3, (r() - 0.5) * 0.25]);
    pb.add(box(0.2, 2.2, 1.65), 0x5ad8ff, [x, y + 3.5, z], [0, r() * 3, 0], 1, "glow");
  }
  for (let i = 0; i < 26; i++) {
    const a = r() * TAU, d = R0 + 5 + r() * 40, x = Math.cos(a) * d, z = Math.sin(a) * d, y = H(d, a);
    for (let j = 0; j < 4; j++) pb.aim(crystal(0.7 + r() * 0.5, 3 + r() * 4, 5, 0.25), 0xbfe8ff, [x + (r() - 0.5) * 2, y - 0.3, z + (r() - 0.5) * 2], [(r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7], 1, "ice");
    pb.add(new THREE.DodecahedronGeometry(1.4 + r() * 1.5, 0), 0x46505e, [x + 3, y - 0.2, z + 2], [r(), r(), r()], [1.3, 0.7, 1]);
  }
  group.add(new THREE.Mesh(pb.geometry("lit")!, new THREE.MeshLambertMaterial({ vertexColors: true })));
  const glowG = pb.geometry("glow"); if (glowG) group.add(new THREE.Mesh(glowG, new THREE.MeshBasicMaterial({ vertexColors: true })));
  const iceG = pb.geometry("ice"); if (iceG) group.add(new THREE.Mesh(iceG, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.85, emissive: 0x1a4a6a })));
  // REVISI 25: BERCAK DARAH & MAYAT bekas mangsa di DALAM arena (dekorasi, tidak menghalangi gerak)
  {
    const edge = (a: number) => organicArenaRadius(WORLD_BOSS_STAGES[0], a);
    const bloodMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const blood: THREE.BufferGeometry[] = [];
    const splat = (x: number, z: number, rad: number, dark: number) => {
      const g = new THREE.CircleGeometry(rad, 22), p = g.getAttribute("position"), col: number[] = [], c = new THREE.Color();
      for (let k = 0; k < p.count; k++) {
        const s2 = k === 0 ? 1 : 0.55 + n(k * 0.9 + x, z * 0.3) * 0.75;
        p.setXY(k, p.getX(k) * s2, p.getY(k) * s2);
        c.setHex(k === 0 ? 0x4a0606 : 0x7a0c0c).lerp(new THREE.Color(0x2a0404), dark);
        col.push(c.r, c.g, c.b);
      }
      g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      g.rotateX(-PI / 2); g.rotateY(r() * TAU); g.translate(x, 0.02, z);
      blood.push(g.toNonIndexed ? g.toNonIndexed() : g);
    };
    const bp = new PB();
    const BONE = 0xe2d8c2, MEAT = 0x6a1414, CLOTH = 0x3a3028, IRON = 0x5a5e66;
    const corpse = (x: number, z: number, yaw: number, kind: number) => {
      const c = Math.cos(yaw), s2 = Math.sin(yaw);
      const P = (lx: number, ly: number, lz: number): V3 => [x + lx * c + lz * s2, ly, z - lx * s2 + lz * c];
      if (kind === 0) {
        // prajurit/pendaki: tengkorak, tulang rusuk berdaging, kain sobek, pedang patah
        bp.add(sph(0.2, 10, 8), BONE, P(0, 0.16, 0.9)).add(sph(0.05, 6, 4), 0x0a0808, P(0.07, 0.2, 1.06)).add(sph(0.05, 6, 4), 0x0a0808, P(-0.07, 0.2, 1.06));
        bp.add(sph(0.36, 10, 8), MEAT, P(0, 0.12, 0.25), [0, yaw, 0], [1, 0.35, 1.3]);
        for (let k = 0; k < 5; k++) for (const sd of [-1, 1]) bp.add(taper([P(0, 0.15, 0.45 - k * 0.14), P(sd * 0.26, 0.3, 0.45 - k * 0.14), P(sd * 0.32, 0.08, 0.42 - k * 0.14)], 0.03, 0.015, 6, 4), BONE);
        bp.add(box(0.9, 0.04, 0.7), CLOTH, P(0.1, 0.05, -0.3), [0.05, yaw + 0.3, 0.04]);
        bp.add(taper([P(0.4, 0.06, -0.6), P(0.5, 0.07, -1.1)], 0.05, 0.04, 4, 6), BONE).add(taper([P(-0.3, 0.06, -0.6), P(-0.55, 0.07, -1.05)], 0.05, 0.04, 4, 6), BONE);
        bp.add(box(0.06, 0.02, 0.8), IRON, P(0.9, 0.04, 0.3), [0, yaw + 0.8, 0]).add(box(0.24, 0.05, 0.05), 0x3a2a1a, P(0.75, 0.05, -0.05), [0, yaw + 0.8, 0]);
      } else if (kind === 1) {
        // bangkai rusa/kuda salju setengah dimakan
        bp.add(sph(0.7, 12, 10), 0x6a5a48, P(0, 0.35, 0), [0, yaw, 0], [0.9, 0.55, 1.6]).add(sph(0.45, 10, 8), MEAT, P(0.25, 0.42, 0.1), [0, yaw, 0], [0.7, 0.6, 1.1]);
        for (let k = 0; k < 6; k++) bp.add(taper([P(0.3, 0.4, 0.6 - k * 0.22), P(0.75, 0.7, 0.6 - k * 0.22), P(0.85, 0.2, 0.55 - k * 0.22)], 0.04, 0.02, 6, 4), BONE);
        bp.add(sph(0.28, 10, 8), 0x5a4a3a, P(0, 0.3, 1.45), [0, yaw, 0], [0.8, 0.8, 1.3]);
        for (const sd of [-1, 1]) bp.add(taper([P(sd * 0.1, 0.5, 1.5), P(sd * 0.4, 0.95, 1.4), P(sd * 0.55, 1.2, 1.6)], 0.04, 0.01, 8, 5), BONE);
        for (let k = 0; k < 4; k++) bp.add(taper([P(k < 2 ? 0.35 : -0.35, 0.2, k % 2 ? 0.8 : -0.8), P((k < 2 ? 1 : -1) * 0.9, 0.08, k % 2 ? 1.1 : -1.0)], 0.07, 0.04, 4, 6), 0x4a3a2a);
      } else {
        // tumpukan tulang & tengkorak
        for (let k = 0; k < 7; k++) bp.add(taper([P((r() - 0.5) * 1.2, 0.06, (r() - 0.5) * 1.2), P((r() - 0.5) * 1.4, 0.08, (r() - 0.5) * 1.4)], 0.05, 0.04, 4, 6), BONE);
        for (let k = 0; k < 3; k++) bp.add(sph(0.18, 10, 8), BONE, P((r() - 0.5) * 0.8, 0.15, (r() - 0.5) * 0.8));
        bp.add(sph(0.5, 10, 8), MEAT, P(0, 0.05, 0), Z, [1.2, 0.18, 1]);
      }
    };
    for (let i = 0; i < 46; i++) {
      const a = r() * TAU, d = 6 + Math.sqrt(r()) * (edge(a) - 9), x = Math.cos(a) * d, z = Math.sin(a) * d;
      splat(x, z, 0.8 + r() * 2.4, r());
      if (r() < 0.5) for (let k = 0; k < 4; k++) splat(x + (r() - 0.5) * 5, z + (r() - 0.5) * 5, 0.15 + r() * 0.4, r());  // cipratan
    }
    // jejak seretan darah
    for (let k = 0; k < 6; k++) { const a0 = r() * TAU, d0 = 10 + r() * 14; for (let j = 0; j < 9; j++) { const a = a0 + j * 0.05, d = d0 + j * 0.9; splat(Math.cos(a) * d, Math.sin(a) * d, 0.5 + r() * 0.3, 0.3); } }
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + r() * 0.3, d = 9 + r() * (edge(a) - 13), x = Math.cos(a) * d, z = Math.sin(a) * d;
      splat(x, z, 1.8 + r() * 1.4, 0.6);
      corpse(x, z, r() * TAU, i % 3);
    }
    const bm = new THREE.Mesh(mergeG(blood), bloodMat); bm.renderOrder = 1; group.add(bm);
    const lit = bp.geometry("lit"); if (lit) group.add(new THREE.Mesh(lit, new THREE.MeshLambertMaterial({ vertexColors: true })));
  }
  // mata merah samar dari hutan mati (seram)
  const eyes: THREE.Sprite[] = [];
  for (let i = 0; i < 14; i++) {
    const a = r() * TAU, d = R0 + 14 + r() * 30, y = H(d, a) + 1 + r() * 2;
    for (const sd of [-1, 1]) { const s = glowSprite(0xff2010, 0.7, 0.9); s.position.set(Math.cos(a) * d - Math.sin(a) * sd * 0.28, y, Math.sin(a) * d + Math.cos(a) * sd * 0.28); group.add(s); eyes.push(s); }
  }
  // kabut tipis menyusuri tanah
  for (let i = 0; i < 26; i++) {
    const a = r() * TAU, d = R0 + 6 + r() * 60, s = glowSprite(0xdde8f6, 26 + r() * 20, 0.16);
    s.position.set(Math.cos(a) * d, H(d, a) + 2, Math.sin(a) * d); group.add(s);
  }
  // badai salju yang tertiup angin
  const NS = 1600, sp = new Float32Array(NS * 3);
  for (let i = 0; i < NS; i++) { sp[i * 3] = (r() - 0.5) * 160; sp[i * 3 + 1] = r() * 40; sp[i * 3 + 2] = (r() - 0.5) * 160; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const flakes = new THREE.Points(sg, new THREE.PointsMaterial({ map: dotTexture(), color: 0xffffff, size: 0.3, transparent: true, opacity: 0.85, depthWrite: false }));
  flakes.frustumCulled = false;
  group.add(flakes);
  return {
    group,
    update(t: number, dt = 1 / 60) {
      const p = sg.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < NS; i++) {
        let x = p.getX(i) + (5 + Math.sin(t * 0.4 + i) * 1.5) * dt, y = p.getY(i) - (3 + (i % 5)) * dt;
        if (y < 0) { y = 40; } if (x > 80) x -= 160;
        p.setXY(i, x, y);
      }
      p.needsUpdate = true;
      eyes.forEach((e, i) => { const k = Math.floor(i / 2), blink = ((t * 0.3 + k * 1.37) % 5) > 4.85 ? 0.05 : 1; e.scale.setScalar(0.7 * blink); });
    },
  };
}

/** World Boss 50 — Kawah Gunung Berapi. R0 = jari-jari terluar lantai arena. */
export function createCraterVista(R0: number) {
  const group = new THREE.Group();
  group.name = "vista-crater-50";
  const r = rng(5050), n = vnoise(9);
  const RIM = R0 + 85;
  const edge50 = (a: number) => organicArenaRadius(WORLD_BOSS_STAGES[1], a);
  const riverC = (a: number) => edge50(a) + 4.2 + Math.sin(a * 4 + 1) * 1.1;   // garis tengah sungai berkelok
  const H = (d: number, a: number) => {
    const u = Math.max(0, d - R0 - 4);
    // REVISI 50: alur SUNGAI LAVA di pinggir arena (tanah turun membentuk palung)
    const dip = Math.exp(-Math.pow((d - riverC(a)) / 2.8, 2)) * 1.25;
    // REVISI v3: bibir kawah lebih rendah agar gunung berapi raksasa & gunung tengkorak di belakangnya terlihat
    const rim = Math.exp(-Math.pow((d - RIM) / 22, 2)) * (13 + n(a * 5, 1) * 10);
    const outside = d > RIM ? Math.max(0, 1 - (d - RIM) / 120) * 12 : 0;
    return -0.05 - dip + Math.min(u, 30) * 0.06 + (d < RIM ? rim : outside + rim * 0.2) + n(a * 12, d * 0.07) * Math.min(u, 14) * 0.14;
  };
  const basalt = new THREE.Color(0x2a2426), ash = new THREE.Color(0x6e6862), sulfur = new THREE.Color(0xc8b040), rust = new THREE.Color(0x6a3a26), hot = new THREE.Color(0x9a2a10);
  // REVISI BUG: tanah mulai di bawah lantai arena (dulu R0-3 → celah di tepi lantai yang bergelombang)
  const gnd = ground(R0 * 0.7, 300, H, (d, a, h, c) => {
    c.copy(basalt).lerp(ash, Math.min(1, Math.max(0, (d - R0 - 10) / 50)) * (0.5 + n(a * 8, d * 0.04) * 0.6));
    const sn = n(a * 20 + 3, d * 0.09);
    if (sn > 0.72 && d < RIM - 10) c.lerp(sulfur, (sn - 0.72) * 2.6);
    if (h > 9) c.lerp(rust, 0.35);
    if (d < R0 + 4) c.lerp(hot, 0.35 * (1 - (d - R0 + 3) / 7));
  });
  group.add(new THREE.Mesh(gnd, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));

  // REVISI 50: SUNGAI LAVA mengalir mengelilingi pinggir arena — pita berkelok dengan tekstur aliran bergerak
  const flowTex = (() => {
    const c = document.createElement("canvas"); c.width = 128; c.height = 512;
    const x = c.getContext("2d")!;
    const gr = x.createLinearGradient(0, 0, 128, 0);
    gr.addColorStop(0, "#5a0e04"); gr.addColorStop(0.18, "#d83a0a"); gr.addColorStop(0.5, "#ff9a26"); gr.addColorStop(0.82, "#d83a0a"); gr.addColorStop(1, "#5a0e04");
    x.fillStyle = gr; x.fillRect(0, 0, 128, 512);
    const rr2 = rng(77);
    for (let i = 0; i < 260; i++) {           // kerak gelap & garis panas memanjang searah aliran
      const px = 10 + rr2() * 108, py = rr2() * 512, l = 20 + rr2() * 70;
      x.strokeStyle = rr2() < 0.45 ? `rgba(40,8,4,${0.35 + rr2() * 0.4})` : `rgba(255,${200 + Math.floor(rr2() * 55)},90,${0.4 + rr2() * 0.4})`;
      x.lineWidth = 1.5 + rr2() * 4; x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + (rr2() - 0.5) * 16, py + l * 0.3, px + (rr2() - 0.5) * 16, py + l * 0.6, px + (rr2() - 0.5) * 8, py + l); x.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const riverMat = new THREE.MeshBasicMaterial({ map: flowTex });
  const riverGlowMat = new THREE.MeshBasicMaterial({ map: flowTex, color: 0xffd080, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false });
  {
    const N = 360, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    let v = 0;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * TAU, c = riverC(a), w = 2.1 + Math.sin(a * 7 + 2) * 0.6 + Math.sin(a * 3) * 0.4;
      if (i > 0) v += (TAU / N) * c / 9;
      for (const [k, d] of [[0, c - w], [1, c + w]] as const) { pos.push(Math.cos(a) * d, 0, Math.sin(a) * d); uv.push(k, v); }
      if (i < N) { const b = i * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals();
    const river = new THREE.Mesh(g, riverMat); river.position.y = -0.55; group.add(river);
    const sheen = new THREE.Mesh(g, riverGlowMat); sheen.position.y = -0.5; group.add(sheen);
    // batu kerak hitam di tepi sungai
    const bk = new PB();
    for (let i = 0; i < 120; i++) { const a = r() * TAU, sd = r() < 0.5 ? -1 : 1, d = riverC(a) + sd * (2.4 + r() * 1.2), s2 = 0.3 + r() * 0.7; bk.add(new THREE.DodecahedronGeometry(1, 0), r() < 0.5 ? 0x1c1414 : 0x2a201e, [Math.cos(a) * d, -0.45, Math.sin(a) * d], [r() * 3, r() * 3, r() * 3], [s2 * 1.3, s2 * 0.5, s2]); }
    group.add(new THREE.Mesh(bk.geometry("lit")!, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  }
  const riverGlows: THREE.Sprite[] = [];
  for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, d = riverC(a), s2 = glowSprite(0xff6a18, 9, 0.35); s2.position.set(Math.cos(a) * d, 0.6, Math.sin(a) * d); group.add(s2); riverGlows.push(s2); }
  // danau lava tidak beraturan (tersebar, bukan cincin)
  const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff5a14 });
  const crustMat = new THREE.MeshBasicMaterial({ color: 0xffc040, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
  const lavaGlows: THREE.Sprite[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + r() * 0.4, d = R0 + 24 + r() * 40, rad = 4 + r() * 6;
    const g = new THREE.CircleGeometry(rad, 28), p = g.getAttribute("position");
    for (let k = 1; k < p.count; k++) { const s = 0.7 + n(k * 0.6 + i * 10, i) * 0.6; p.setXY(k, p.getX(k) * s, p.getY(k) * s); }
    g.rotateX(-PI / 2);
    const x = Math.cos(a) * d, z = Math.sin(a) * d, y = H(d, a) + 0.15;
    const m = new THREE.Mesh(g, lavaMat); m.position.set(x, y, z);
    const m2 = new THREE.Mesh(g, crustMat); m2.position.set(x, y + 0.05, z); m2.scale.setScalar(0.6);
    group.add(m, m2);
    const gl = glowSprite(0xff7a20, rad * 3.2, 0.45); gl.position.set(x, y + 1.5, z); group.add(gl); lavaGlows.push(gl);
  }
  const pb = new PB();
  // kristal obsidian ungu-hitam & menara batu
  for (let i = 0; i < 30; i++) {
    const a = r() * TAU, d = R0 + 11 + r() * 60, x = Math.cos(a) * d, z = Math.sin(a) * d, y = H(d, a);
    for (let j = 0; j < 3 + (i % 3); j++) pb.aim(crystal(0.8 + r() * 0.8, 4 + r() * 7, 6, 0.2), j % 2 ? 0x1c1426 : 0x2a1c3a, [x + (r() - 0.5) * 3, y - 0.3, z + (r() - 0.5) * 3], [(r() - 0.5) * 0.6, 1, (r() - 0.5) * 0.6]);
    if (i % 3 === 0) pb.aim(crystal(0.25, 2.5, 5, 0.2), 0xb46cff, [x, y + 0.5, z], [0, 1, 0], 1, "glow");
  }
  // kristal belerang kuning di sekitar fumarol
  const vents: { x: number; y: number; z: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const a = r() * TAU, d = R0 + 12 + r() * 45, x = Math.cos(a) * d, z = Math.sin(a) * d, y = H(d, a);
    vents.push({ x, y, z });
    pb.add(cone(1.6, 1.4, 7), 0x8a7a40, [x, y + 0.5, z]);
    for (let j = 0; j < 5; j++) pb.aim(crystal(0.25, 0.9 + r(), 5, 0.3), 0xe8d050, [x + (r() - 0.5) * 2.4, y + 0.2, z + (r() - 0.5) * 2.4], [(r() - 0.5), 1, (r() - 0.5)], 1, "glow");
  }
  // reruntuhan altar & tengkorak raksasa di lereng kawah
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.5, d = R0 + 20, x = Math.cos(a) * d, z = Math.sin(a) * d, y = H(d, a);
    pb.add(box(1.4, 8 + r() * 5, 1.4), 0x3a2e2c, [x, y + 4, z], [(r() - 0.5) * 0.3, a, (r() - 0.5) * 0.3]).add(box(2.2, 0.6, 2.2), 0x2a2020, [x, y + 0.3, z]);
    pb.add(sph(1.1, 10, 8), 0xd8ccb0, [x, y + 9.5, z], Z, [1, 1.05, 1.15]).add(sph(0.3, 6, 4), 0xff4a10, [x + Math.cos(a + PI) * 0.4 - Math.sin(a) * 0.35, y + 9.6, z + Math.sin(a + PI) * 0.4 + Math.cos(a) * 0.35], Z, 1, "glow");
  }
  group.add(new THREE.Mesh(pb.geometry("lit")!, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  const glowG = pb.geometry("glow"); if (glowG) group.add(new THREE.Mesh(glowG, new THREE.MeshBasicMaterial({ vertexColors: true })));

  // REVISI v3 Lantai 50: PEGUNUNGAN SERAM — gunung berapi raksasa bergerigi dengan kaldera menganga, urat lava menyala
  // di lerengnya, cincin taring batu hitam mengelilingi kawah, gunung-tengkorak dengan mata membara, dan petir vulkanik
  // menyambar di dalam tiang abu. (Dulu: kerucut polos & bidang datar sebagai aliran lava — tidak seram.)
  const rockV = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const lavaFlowMat = new THREE.MeshBasicMaterial({ color: 0xff5a14 });
  const plumes: THREE.Sprite[] = [];
  const bolts: { m: THREE.Line; t: number; x: number; y: number; z: number; h: number }[] = [];
  const boltMat = new THREE.LineBasicMaterial({ color: 0xd8c8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const veinPb = new PB();
  /** Gunung berapi bergerigi berwarna verteks: kaki basalt hitam, lereng karat, bibir kaldera membara. */
  const volcanoGeo = (rad: number, h: number, seed: number) => {
    const rr = rng(seed), nn = vnoise(seed);
    const g = new THREE.CylinderGeometry(rad * 0.16, rad, h, 48, 22, true);
    const p = g.getAttribute("position"), col: number[] = [], c = new THREE.Color();
    const base = new THREE.Color(0x120c0e), mid = new THREE.Color(0x2c1e1c), rustC = new THREE.Color(0x4a2418), ember = new THREE.Color(0xa02a0c);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (y + h / 2) / h, ang = Math.atan2(z, x);
      // punggungan tajam: noise berfrekuensi tinggi + "rusuk" radial yang membentuk jurang dalam
      const ridge = Math.pow(Math.abs(Math.sin(ang * 7 + nn(ang * 2, 3) * 4)), 3) * 0.22;
      const jag = 1 + (nn(ang * 6, k * 8) - 0.5) * 0.45 - ridge * (1 - k) + Math.pow(1 - k, 4) * 0.3;
      p.setXYZ(i, x * jag, y + (nn(ang * 9, k * 5) - 0.5) * h * 0.05 * (1 - k), z * jag);
      c.copy(base).lerp(mid, nn(ang * 5 + 2, k * 6) * 0.8 + k * 0.2);
      if (k > 0.55) c.lerp(rustC, (k - 0.55) * 1.4);
      if (k > 0.9) c.lerp(ember, (k - 0.9) * 8);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.translate(0, h / 2, 0); g.computeVertexNormals();
    void rr;
    return g;
  };
  const volc = [[1.0, 245, 190, 11], [2.2, 270, 140, 12], [3.3, 250, 175, 13], [4.45, 275, 130, 14], [5.5, 255, 160, 15]] as const;
  for (const [a, d, h, seed] of volc) {
    const x = Math.cos(a) * d, z = Math.sin(a) * d, rad = h * 0.42;
    const m = new THREE.Mesh(volcanoGeo(rad, h, seed), rockV); m.position.set(x, -6, z); group.add(m);
    // kaldera: kolam lava di mulut kawah + cahaya merah menyala dari dalam
    const pool = new THREE.Mesh(new THREE.CircleGeometry(rad * 0.15, 24), lavaFlowMat); pool.rotation.x = -PI / 2; pool.position.set(x, h - 6 - h * 0.03, z); group.add(pool);
    const top = glowSprite(0xff4a10, h * 0.55, 0.8); top.position.set(x, h - 2, z); group.add(top);
    // urat lava mengalir menuruni lereng (mengikuti permukaan kerucut, berkelok)
    for (let k = 0; k < 5; k++) {
      const fa = a + PI + (k - 2) * 0.32 + (r() - 0.5) * 0.2, pts: V3[] = [];
      for (let j = 0; j <= 8; j++) {
        const u = j / 8, yy = h * (0.97 - u * 0.75), rr = rad * (0.16 + (1 - yy / h) * 0.84) * 1.02, wob = Math.sin(u * 9 + k) * 0.08;
        pts.push([x + Math.cos(fa + wob) * rr, yy - 6, z + Math.sin(fa + wob) * rr]);
      }
      veinPb.add(taper(pts, 1.6, 0.5, 24, 5), k % 2 ? 0xff6a18 : 0xff3a0a, Z, Z, 1, "glow");
    }
    // tiang abu raksasa
    for (let k = 0; k < 7; k++) { const sp = glowSprite(k < 3 ? 0x1e1416 : 0x3a2e34, h * (0.5 + k * 0.22), 0.62); sp.position.set(x + Math.sin(k) * 4, h + k * h * 0.2, z); group.add(sp); plumes.push(sp); }
    // petir vulkanik di dalam asap
    for (let k = 0; k < 2; k++) {
      const pts: THREE.Vector3[] = [];
      let bx = 0, by = 0, bz = 0;
      for (let j = 0; j < 9; j++) { pts.push(new THREE.Vector3(bx, by, bz)); bx += (r() - 0.5) * 10; by -= h * 0.06 + r() * 4; bz += (r() - 0.5) * 10; }
      const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), boltMat.clone());
      ln.frustumCulled = false; group.add(ln);
      bolts.push({ m: ln, t: r() * 4, x, y: h * 1.6, z, h });
    }
  }
  // cincin TARING batu hitam bergerigi di bibir kawah — siluet seperti rahang raksasa yang mengatup
  const fangPb = new PB();
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * TAU + (r() - 0.5) * 0.05, d = RIM + 8 + r() * 14, x = Math.cos(a) * d, z = Math.sin(a) * d, y = H(d, a) - 2;
    const tall = 14 + r() * 26 + (i % 5 === 0 ? 18 : 0);
    fangPb.aim(crystal(2.2 + r() * 2.5, tall, 5, 0.12, 0.7), r() < 0.5 ? 0x140e10 : 0x221618, [x, y, z], [-Math.cos(a) * 0.35, 1, -Math.sin(a) * 0.35]);
    if (i % 3 === 0) fangPb.aim(crystal(1.2, tall * 0.55, 5, 0.12, 0.7), 0x1a1214, [x + Math.sin(a) * 3, y, z - Math.cos(a) * 3], [-Math.cos(a) * 0.5, 1, -Math.sin(a) * 0.5]);
  }
  group.add(new THREE.Mesh(fangPb.geometry("lit")!, rockV));
  // GUNUNG TENGKORAK di kejauhan: tebing raksasa berbentuk tengkorak dengan rongga mata membara & lava mengalir dari mulut
  {
    const a = 0.0, d = 255, x = Math.cos(a) * d, z = Math.sin(a) * d, sk = new PB(), S = 34;
    const fx = -Math.cos(a), fz = -Math.sin(a);           // menghadap ke arena
    const yaw = Math.atan2(fx, fz);
    const o = new THREE.Group(); o.position.set(x, -4, z); o.rotation.y = yaw; group.add(o);
    sk.add(sph(S, 28, 22), 0x2a2224, [0, S * 1.5, 0], Z, [1.05, 1.0, 0.95])
      .add(sph(S * 0.75, 24, 18), 0x241c1e, [0, S * 0.85, S * 0.35], Z, [1.05, 0.7, 0.85])
      .add(sph(S * 0.24, 16, 12), 0x080506, [-S * 0.38, S * 1.42, S * 0.82], Z, [1, 0.9, 0.5])
      .add(sph(S * 0.24, 16, 12), 0x080506, [S * 0.38, S * 1.42, S * 0.82], Z, [1, 0.9, 0.5])
      .add(cone(S * 0.12, S * 0.3, 3), 0x080506, [0, S * 1.12, S * 0.9], [PI, 0, 0], [1, 1, 0.5]);
    for (let i = 0; i < 8; i++) sk.add(box(S * 0.11, S * 0.2, S * 0.1), 0x3a3230, [(i - 3.5) * S * 0.13, S * 0.72, S * 0.92]);
    sk.add(new THREE.CylinderGeometry(S * 1.6, S * 2.4, S * 1.2, 16, 1, true), 0x140e10, [0, S * 0.3, 0]);
    o.add(new THREE.Mesh(sk.geometry("lit")!, rockV));
    for (const s of [-1, 1]) { const e = glowSprite(0xff2a08, S * 0.9, 0.9); e.position.set(s * S * 0.38, S * 1.42, S * 0.9); o.add(e); plumes.push(e); }
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(S * 0.5, S * 0.9), lavaFlowMat); fall.position.set(0, S * 0.3, S * 1.0); o.add(fall);
  }
  const veinG = veinPb.geometry("glow");
  if (veinG) group.add(new THREE.Mesh(veinG, new THREE.MeshBasicMaterial({ vertexColors: true })));
  // uap putih dari fumarol (kontras dengan merah)
  const steams: { s: THREE.Sprite; v: (typeof vents)[number]; ph: number }[] = [];
  for (const v of vents) for (let k = 0; k < 3; k++) { const s = glowSprite(0xf0ece8, 4, 0.3); group.add(s); steams.push({ s, v, ph: r() * 4 }); }
  // abu & bara melayang
  const NE = 900, ep = new Float32Array(NE * 3);
  for (let i = 0; i < NE; i++) { ep[i * 3] = (r() - 0.5) * 150; ep[i * 3 + 1] = r() * 45; ep[i * 3 + 2] = (r() - 0.5) * 150; }
  const eg = new THREE.BufferGeometry(); eg.setAttribute("position", new THREE.BufferAttribute(ep, 3));
  const embers = new THREE.Points(eg, new THREE.PointsMaterial({ map: dotTexture(), color: 0xffa040, size: 0.35, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  embers.frustumCulled = false;
  group.add(embers);
  return {
    group,
    update(t: number, dt = 1 / 60) {
      lavaMat.color.setRGB(1, 0.33 + Math.sin(t * 1.3) * 0.05, 0.08);
      flowTex.offset.y = -t * 0.18;
      riverGlowMat.opacity = 0.38 + Math.sin(t * 2.1) * 0.1;
      riverGlows.forEach((g, i) => { (g.material as THREE.SpriteMaterial).opacity = 0.3 + Math.sin(t * 1.7 + i * 0.9) * 0.08; });
      lavaGlows.forEach((g, i) => { (g.material as THREE.SpriteMaterial).opacity = 0.4 + Math.sin(t * 2 + i) * 0.08; });
      plumes.forEach((s, i) => { s.position.y += Math.sin(t * 0.3 + i) * 0.02; (s.material as THREE.SpriteMaterial).rotation = t * 0.05 * (i % 2 ? 1 : -1); });
      lavaFlowMat.color.setRGB(1, 0.3 + Math.sin(t * 1.7) * 0.06, 0.06);
      for (const b of bolts) {
        b.t -= dt;
        if (b.t <= 0) { b.t = 2.5 + Math.random() * 5; b.m.position.set(b.x + (Math.random() - 0.5) * b.h * 0.4, b.y + Math.random() * b.h * 0.3, b.z + (Math.random() - 0.5) * b.h * 0.4); b.m.rotation.y = Math.random() * TAU; }
        (b.m.material as THREE.LineBasicMaterial).opacity = b.t < 0.18 ? (Math.sin(b.t * 90) > 0 ? 1 : 0.3) : 0;
      }
      for (const st of steams) {
        const k = ((t * 0.35 + st.ph) % 1);
        st.s.position.set(st.v.x + Math.sin(t + st.ph) * 0.6, st.v.y + 1.4 + k * 9, st.v.z);
        st.s.scale.setScalar(2.5 + k * 7);
        (st.s.material as THREE.SpriteMaterial).opacity = 0.32 * (1 - k);
      }
      const p = eg.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < NE; i++) { let y = p.getY(i) + (1.2 + (i % 4) * 0.5) * dt; if (y > 45) y = 0; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t + i) * 0.01); }
      p.needsUpdate = true;
    },
  };
}