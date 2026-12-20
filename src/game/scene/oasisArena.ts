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
import * as THREE from "three";
import { cone, cyl, glowSprite, sph, type V3 } from "./builders";
import { sceneDetail } from "../settings";

const PI = Math.PI, TAU = PI * 2;
const Z: V3 = [0, 0, 0];
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
function put(list: THREE.BufferGeometry[], geo: THREE.BufferGeometry, color: number, p: V3 = Z, r: V3 = Z, s: V3 | number = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); geo.dispose();
  if (typeof s === "number") _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
  g.applyMatrix4(_m.compose(_v.set(p[0], p[1], p[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s));
  if (!g.getAttribute("color")) {
    _c.set(color);
    const n = g.getAttribute("position").count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  }
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "color") g.deleteAttribute(k);
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  list.push(g);
}
function merge(list: THREE.BufferGeometry[]) {
  let n = 0; for (const g of list) n += g.getAttribute("position").count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
  let o = 0;
  for (const g of list) { P.set(g.getAttribute("position").array as Float32Array, o * 3); N.set(g.getAttribute("normal").array as Float32Array, o * 3); C.set(g.getAttribute("color").array as Float32Array, o * 3); o += g.getAttribute("position").count; g.dispose(); }
  list.length = 0;
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.BufferAttribute(P, 3)); m.setAttribute("normal", new THREE.BufferAttribute(N, 3)); m.setAttribute("color", new THREE.BufferAttribute(C, 3));
  m.computeBoundingSphere(); return m;
}
/** Geometri segitiga bebas (non-indexed) dengan warna per-titik. */
function triGeo(pos: number[], col: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
/** REVISI v4: noise PERIODIK (periode p bilangan bulat) → siluet gunung menyambung mulus di sudut 0°/360°
 *  (dulu ada "patahan" tegak seperti kotak di cakrawala). */
function noiseP(seed: number) {
  const r = rng(seed), T = Array.from({ length: 512 }, () => r());
  return (x: number, p: number) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), a = ((i % p) + p) % p, b = (a + 1) % p; return T[a]! * (1 - u) + T[b]! * u; };
}

// ---------------------------------------------------------------- POHON KURMA HD
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _sd = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
function palm(L: THREE.BufferGeometry[], x: number, y0: number, z: number, h: number, r: () => number, rich = 1) {
  const lean = 0.18 + r() * 0.42, la = r() * TAU, lx = Math.cos(la), lz = Math.sin(la);
  // --- batang: tabung melengkung mulus (pangkal mengembang), cincin bekas pelepah bergantian warna
  const SEG = 14, SIDES = 7, pos: number[] = [], col: number[] = [];
  const C1 = new THREE.Color(0x6b5236), C2 = new THREE.Color(0x4f3c27), CB = new THREE.Color(0x3a2c1d);
  const ctr = (s: number): [number, number, number] => { const b = lean * h * s * s * 0.55; return [x + lx * b, y0 + s * h, z + lz * b]; };
  const rad = (s: number) => 0.36 * (1 - 0.42 * s) + 0.22 * Math.max(0, 1 - s * 7);
  const ring = (s: number) => { const c = ctr(s), rr = rad(s); return Array.from({ length: SIDES }, (_, k) => { const a = (k / SIDES) * TAU; return [c[0] + Math.cos(a) * rr, c[1], c[2] + Math.sin(a) * rr] as const; }); };
  let prev = ring(0);
  for (let i = 1; i <= SEG; i++) {
    const s = i / SEG, cur = ring(s), cc = i % 2 ? C1 : C2, cl = i === 1 ? CB : cc;
    for (let k = 0; k < SIDES; k++) {
      const k2 = (k + 1) % SIDES, A = prev[k]!, B = prev[k2]!, Cc = cur[k2]!, D = cur[k]!;
      pos.push(...A, ...B, ...Cc, ...A, ...Cc, ...D);
      for (let q = 0; q < 6; q++) col.push(cl.r, cl.g, cl.b);
    }
    prev = cur;
  }
  put(L, triGeo(pos, col), 0);
  const top = ctr(1);
  put(L, sph(0.46, 8, 6), 0x3e3020, [top[0], top[1] + 0.05, top[2]], Z, [1, 0.8, 1]);
  // --- pelepah: rachis melengkung terkulai + anak daun sirip kiri-kanan
  const nF = Math.round((13 + r() * 3) * rich);
  const fp: number[] = [], fc: number[] = [];
  const G1 = new THREE.Color(0x24552c), G2 = new THREE.Color(0x1b4424), G3 = new THREE.Color(0x2f6a33), GY = new THREE.Color(0x6a6a2a), GD = new THREE.Color(0x0f2a16);
  for (let f = 0; f < nF; f++) {
    const a = (f / nF) * TAU + r() * 0.35, tier = f % 3;
    const e0 = tier === 0 ? 0.75 + r() * 0.3 : tier === 1 ? 0.3 + r() * 0.25 : -0.05 + r() * 0.2;   // pelepah muda tegak, tua terkulai
    const len = 3.0 + r() * 1.6 + (tier === 2 ? 0.4 : 0), droop = 1.5 + r() * 0.7 + tier * 0.35;
    const base = tier === 2 && r() < 0.5 ? GY : tier === 0 ? G3 : r() < 0.5 ? G1 : G2;
    const N = 11, step = len / N;
    _a.set(top[0], top[1], top[2]);
    for (let i = 0; i < N; i++) {
      const t = i / N, el = e0 - droop * Math.pow(t, 1.4);
      _d.set(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
      _b.copy(_a).addScaledVector(_d, step);
      _sd.crossVectors(_d, _up).normalize();
      const w = 0.95 * Math.sin(PI * (0.12 + 0.88 * t)) * (1 - t * 0.35), sag = 0.45 * w;
      for (const side of [-1, 1]) {
        const tx = _a.x + _sd.x * w * side + _d.x * step * 0.9, ty = _a.y - sag + _d.y * step * 0.9, tz = _a.z + _sd.z * w * side + _d.z * step * 0.9;
        // sirip = dua segitiga (pangkal di rachis, ujung meruncing ke luar & turun)
        fp.push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, tx, ty, tz);
        const k = 0.75 + 0.25 * Math.sin(i * 1.7 + f);
        fc.push(base.r * 0.7, base.g * 0.7, base.b * 0.7, base.r * k, base.g * k, base.b * k, base.r * 1.15, base.g * 1.15, base.b * 1.15);
      }
      // rachis (tulang pelepah) tipis
      fp.push(_a.x, _a.y + 0.04, _a.z, _b.x, _b.y + 0.04, _b.z, _b.x, _b.y - 0.04, _b.z);
      fc.push(GD.r, GD.g, GD.b, GD.r, GD.g, GD.b, GD.r, GD.g, GD.b);
      _a.copy(_b);
    }
  }
  put(L, triGeo(fp, fc), 0);
  // tandan kurma menggantung di bawah tajuk
  const nB = 2 + Math.floor(r() * 3);
  for (let k = 0; k < nB; k++) {
    const a = r() * TAU, bx = top[0] + Math.cos(a) * 0.45, bz = top[2] + Math.sin(a) * 0.45;
    for (let j = 0; j < 6; j++) put(L, sph(0.11, 5, 4), j % 2 ? 0x7a3a14 : 0x9a5a1c, [bx + (r() - 0.5) * 0.3, top[1] - 0.45 - r() * 0.45, bz + (r() - 0.5) * 0.3]);
  }
}


// ---------------------------------------------------------------- REVISI HD v5: KOTA URUK DI KEJAUHAN
/** Siluet kota Uruk kuno di seberang gurun: tembok kota bermenara, Gerbang Ishtar biru lazuardi berhias emas,
 *  ratusan rumah bata lumpur beratap datar dengan jendela menyala, ziggurat agung bertingkat dengan kuil & suar
 *  emas di puncak, obor di tembok, dan kubah cahaya hangat kota di langit malam. Semua statis & digabung → ringan. */
function urukCity(group0: THREE.Group, groundY: (x: number, z: number) => number, cx: number, cz: number, r: () => number, detail: number, anim: ((t: number) => void)[]) {
  const S = 1.5, group = new THREE.Group(), L: THREE.BufferGeometry[] = [];
  group.position.set(cx * (1 - S), 0, cz * (1 - S)); group.scale.setScalar(S); group0.add(group);
  const face = Math.atan2(-cz, -cx);                 // arah dari kota menuju arena
  const fx = Math.cos(face), fz = Math.sin(face), sx = -fz, sz = fx;   // maju (ke arena) & samping
  const at = (f: number, s2: number): [number, number] => [cx + fx * f + sx * s2, cz + fz * f + sz * s2];
  const rotY = -face + PI / 2;                        // sumbu lokal Z (kedalaman) menghadap arena
  const base = groundY(cx, cz);
  const winP: number[] = [], winC: number[] = [];
  const WC = [new THREE.Color(0xffb35a), new THREE.Color(0xffd27a), new THREE.Color(0xff9a40)];
  const win = (x: number, y: number, z: number, w: number, h: number) => {
    // jendela kecil menghadap arena (quad tegak, sejajar muka bangunan)
    const ax = sx * w / 2, az = sz * w / 2, ox = x + fx * 0.05, oz = z + fz * 0.05, c = WC[Math.floor(r() * 3)]!;
    winP.push(ox - ax, y, oz - az, ox + ax, y, oz + az, ox + ax, y + h, oz + az, ox - ax, y, oz - az, ox + ax, y + h, oz + az, ox - ax, y + h, oz - az);
    for (let k = 0; k < 6; k++) winC.push(c.r, c.g, c.b);
  };
  const BRICK = [0xb8986e, 0xa88a64, 0xc4a478, 0x9c7f5c, 0xceb084];
  // tembok kota (setengah lingkaran depan + sisi) bermenara & bergerigi
  const WR = 118, WH = 11;
  const segs = 46;
  for (let i = 0; i < segs; i++) {
    const a0 = face - PI * 0.62 + (i / segs) * PI * 1.24, a1 = face - PI * 0.62 + ((i + 1) / segs) * PI * 1.24;
    const x0 = cx + Math.cos(a0) * WR, z0 = cz + Math.sin(a0) * WR, x1 = cx + Math.cos(a1) * WR, z1 = cz + Math.sin(a1) * WR;
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, len = Math.hypot(x1 - x0, z1 - z0) + 0.6, ang = Math.atan2(z1 - z0, x1 - x0);
    const y0 = groundY(mx, mz);
    const gate = Math.abs(((a0 + a1) / 2 - face + PI * 3) % TAU - PI) < 0.07;
    if (gate) continue;
    put(L, new THREE.BoxGeometry(len, WH, 4), 0x8e7252, [mx, y0 + WH / 2 - 1, mz], [0, -ang, 0]);
    put(L, new THREE.BoxGeometry(len, 0.8, 4.6), 0x6e5638, [mx, y0 + WH - 0.6, mz], [0, -ang, 0]);
    for (let k = 0; k < 3; k++) { const u = (k + 0.5) / 3, px = x0 + (x1 - x0) * u, pz = z0 + (z1 - z0) * u; put(L, new THREE.BoxGeometry(1.4, 1.6, 4.4), 0x8e7252, [px, y0 + WH + 0.6, pz], [0, -ang, 0]); }
    if (i % 4 === 0) {
      put(L, cyl(4.2, 4.8, WH + 7, 10), 0x9a7c58, [x0, y0 + (WH + 7) / 2 - 1, z0]);
      for (let k = 0; k < 8; k++) { const ta = (k / 8) * TAU; put(L, new THREE.BoxGeometry(1.5, 1.8, 1.5), 0x9a7c58, [x0 + Math.cos(ta) * 4, y0 + WH + 6.8, z0 + Math.sin(ta) * 4]); }
      const tf = glowSprite(0xff9a40, 1.6, 0.85); tf.position.set(x0 + fx * 4.4, y0 + WH + 4, z0 + fz * 4.4); tf.scale.set(5, 6, 1); group.add(tf);
      anim.push((t) => { const q = 1 + Math.sin(t * 8 + i) * 0.14; tf.scale.set(5 * q, 6 * q, 1); });
    }
  }
  // GERBANG ISHTAR: dua menara biru lazuardi, lengkung, pita emas & relief hewan emas
  {
    const [gx, gz] = at(WR, 0), gy = groundY(gx, gz);
    for (const sd of [-1, 1]) {
      const [tx, tz] = at(WR, sd * 9);
      put(L, new THREE.BoxGeometry(8, 20, 9), 0x2456b8, [tx, gy + 9, tz], [0, rotY, 0]);
      for (let k = 0; k < 4; k++) put(L, new THREE.BoxGeometry(8.4, 0.7, 9.4), 0xe0b048, [tx, gy + 3 + k * 4.4, tz], [0, rotY, 0]);
      for (let k = 0; k < 4; k++) { const [bx, bz] = at(WR, sd * 9 + (k - 1.5) * 1.9); put(L, new THREE.BoxGeometry(1.3, 2, 9.6), 0x2456b8, [bx, gy + 20, bz], [0, rotY, 0]); }
      for (let k = 0; k < 3; k++) { const [lx, lz] = at(WR + 4.7, sd * 9); put(L, new THREE.BoxGeometry(3.2, 1.6, 0.3), 0xf2c860, [lx, gy + 5.2 + k * 4.4, lz], [0, rotY, 0]); }
    }
    put(L, new THREE.BoxGeometry(10, 5, 9), 0x2456b8, [gx, gy + 15, gz], [0, rotY, 0]);
    put(L, new THREE.TorusGeometry(5, 0.9, 6, 16, PI), 0xe0b048, [gx + fx * 4.6, gy + 11.8, gz + fz * 4.6], [0, rotY, 0]);
    const gg = glowSprite(0xffc870, 1.4, 0.55); gg.position.set(gx + fx * 5, gy + 8, gz + fz * 5); gg.scale.set(14, 14, 1); group.add(gg);
    // jalan prosesi menuju gerbang dari arah gurun
    for (let k = 1; k < 9; k++) {
      const [px, pz] = at(WR + k * 9, 0), py = groundY(px, pz);
      for (const sd of [-1, 1]) { const [ox, oz] = at(WR + k * 9, sd * 7); const f = glowSprite(0xffa850, 1.4, 0.8); f.position.set(ox, groundY(ox, oz) + 3.2, oz); f.scale.set(2.2, 3, 1); group.add(f); put(L, cyl(0.3, 0.4, 3, 6), 0x4a3422, [ox, groundY(ox, oz) + 1.5, oz]); }
      put(L, new THREE.BoxGeometry(10, 0.3, 9.2), 0x6e6150, [px, py + 0.1, pz], [0, rotY, 0]);
    }
  }
  // rumah bata lumpur bertingkat (makin ke tengah makin tinggi) + jendela menyala
  const nH = Math.round(220 * Math.max(0.6, detail));
  for (let i = 0; i < nH; i++) {
    const a = r() * TAU, d = 14 + Math.sqrt(r()) * (WR - 20);
    const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    if (d < 64) continue;                                // ruang ziggurat
    { const fw = (x - cx) * fx + (z - cz) * fz, lt = (x - cx) * sx + (z - cz) * sz; if (fw > 0 && Math.abs(lt) < 14) continue; }   // jalan prosesi gerbang → tangga ziggurat
    const w = 4 + r() * 6, dd = 4 + r() * 6, h = 3 + r() * 5 + (1 - d / WR) * 6, y = groundY(x, z), rot = rotY + (r() < 0.5 ? 0 : PI / 2);
    put(L, new THREE.BoxGeometry(w, h, dd), BRICK[Math.floor(r() * BRICK.length)]!, [x, y + h / 2 - 0.5, z], [0, rot, 0]);
    put(L, new THREE.BoxGeometry(w + 0.4, 0.4, dd + 0.4), 0x6a5236, [x, y + h - 0.3, z], [0, rot, 0]);
    if (r() < 0.35) put(L, new THREE.BoxGeometry(w * 0.45, 2.2, dd * 0.45), BRICK[Math.floor(r() * BRICK.length)]!, [x, y + h + 1, z], [0, rot, 0]);
    // jendela menghadap arena (hanya rumah di sisi depan agar tidak boros)
    const dot = (x - cx) * fx + (z - cz) * fz;
    if (dot > -20) { const nw = 1 + Math.floor(r() * 3); for (let k = 0; k < nw; k++) if (r() < 0.75) win(x + fx * (dd / 2 + 0.05) + sx * (k - (nw - 1) / 2) * 1.6, y + 1 + r() * (h - 2.4), z + fz * (dd / 2 + 0.05) + sz * (k - (nw - 1) / 2) * 1.6, 0.8, 1.1); }
  }
  // ZIGGURAT AGUNG Eanna: 4 tingkat, tangga tiga jalur menghadap arena, kuil biru-emas & suar di puncak
  {
    const zy = base;
    const tiers: [number, number, number][] = [[84, 24, 0xa88a60], [64, 20, 0xb4946a], [46, 16, 0xbea074], [30, 12, 0xc8aa7e]];
    let yy = zy;
    for (const [w, h, c] of tiers) {
      put(L, new THREE.BoxGeometry(w, h, w), c, [cx, yy + h / 2, cz], [0, rotY, 0]);
      put(L, new THREE.BoxGeometry(w + 1, 0.8, w + 1), 0x6e5436, [cx, yy + h, cz], [0, rotY, 0]);
      // pilaster vertikal (relung khas ziggurat)
      for (let k = -3; k <= 3; k++) { const [px, pz] = [cx + fx * (w / 2 + 0.3) + sx * k * w / 8, cz + fz * (w / 2 + 0.3) + sz * k * w / 8]; put(L, new THREE.BoxGeometry(1.2, h - 1, 0.8), 0x7e623e, [px, yy + h / 2, pz], [0, rotY, 0]); }
      yy += h;
    }
    // tangga utama (naik sampai tingkat 2) & dua tangga samping (sampai tingkat 1)
    for (let k = 0; k < 24; k++) {
      const u = k / 24, [px, pz] = at(80 - u * 48, 0);
      put(L, new THREE.BoxGeometry(11, 44 / 24 + 0.05, 48 / 24 + 0.3), k % 2 ? 0xd0b088 : 0xc0a078, [px, zy + u * 44 + 44 / 48, pz], [0, rotY, 0]);
    }
    for (const sd of [-1, 1]) { const [wx, wz] = at(56, sd * 6.2); put(L, new THREE.BoxGeometry(1.4, 3, 66), 0x8a6c48, [wx, zy + 22, wz], [0, rotY, 0]); }
    for (const sd of [-1, 1]) for (let k = 0; k < 12; k++) {
      const u = k / 12, [px, pz] = at(43, sd * (62 - u * 34));
      put(L, new THREE.BoxGeometry(6, 24 / 12 + 0.05, 3.4), 0xc0a078, [px, zy + u * 24 + 1, pz], [0, rotY + PI / 2, 0]);
    }
    // kuil puncak
    const ty = yy;
    put(L, new THREE.BoxGeometry(14, 7, 12), 0x1d4fa8, [cx, ty + 3.5, cz], [0, rotY, 0]);
    put(L, new THREE.BoxGeometry(15, 1, 13), 0xe0b048, [cx, ty + 7.3, cz], [0, rotY, 0]);
    for (let k = -2; k <= 2; k++) { const [px, pz] = at(6.2, k * 2.6); put(L, cyl(0.45, 0.5, 6.5, 8), 0xe8c060, [px, ty + 3.3, pz]); }
    put(L, cone(2.2, 6, 8), 0xf2c860, [cx, ty + 10.8, cz]);
    const beacon = glowSprite(0xffd070, 1.8, 0.95); beacon.position.set(cx, ty + 12, cz); beacon.scale.set(26, 26, 1); group.add(beacon);
    const ray = glowSprite(0xffe2a0, 1.2, 0.22); ray.position.set(cx, ty + 70, cz); ray.scale.set(10, 140, 1); group.add(ray);
    anim.push((t) => { const q = 1 + Math.sin(t * 1.6) * 0.08; beacon.scale.set(26 * q, 26 * q, 1); ray.material.opacity = 0.16 + Math.sin(t * 0.7) * 0.06; });
    // anglo api di tiap sudut tingkat
    let y2 = zy;
    for (const [w, h] of tiers) {
      y2 += h;
      for (const [a2, b2] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
        const [px, pz] = at(a2 * w / 2 * 0.95, b2 * w / 2 * 0.95);
        const f = glowSprite(0xff9440, 1.6, 0.9); f.position.set(px, y2 + 1.6, pz); f.scale.set(3.4, 4.2, 1); group.add(f);
      }
    }
    for (let k = 0; k < 12; k++) { if (Math.abs(k - 5.5) < 1.5) continue; const [wx, wz] = at(42.4, (k - 5.5) * 6.5); win(wx, zy + 6, wz, 1, 2); win(wx - fx * 10, zy + 26, wz - fz * 10, 0.9, 1.8); }
  }
  // istana & menara kecil di kiri-kanan ziggurat
  for (const sd of [-1, 1]) {
    const [px, pz] = at(5, sd * 80), py = groundY(px, pz);
    put(L, new THREE.BoxGeometry(30, 14, 22), 0xa08058, [px, py + 7, pz], [0, rotY, 0]);
    put(L, new THREE.BoxGeometry(31, 1, 23), 0xe0b048, [px, py + 14.2, pz], [0, rotY, 0]);
    for (let k = -3; k <= 3; k++) { const [qx, qz] = at(5 + 11.2, sd * 80 + k * 4); put(L, cyl(0.7, 0.8, 12, 8), 0xd8c098, [qx, py + 6, qz]); win(qx + fx * 0.4, py + 3, qz + fz * 0.4, 1.6, 4.5); }
  }
  // kurma di dalam & luar tembok
  for (let i = 0; i < Math.round(40 * detail); i++) {
    const a = face + (r() - 0.5) * PI * 1.2, d = WR + 6 + r() * 30, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    palm(L, x, groundY(x, z) - 0.3, z, 9 + r() * 8, r, 0.7);
  }
  // jendela menyala (satu mesh, tidak terpengaruh cahaya) + kubah cahaya kota
  if (winP.length) {
    const wm = new THREE.Mesh(triGeo(winP, winC), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    group.add(wm);
  }
  const dome = glowSprite(0xffa860, 1.2, 0.26); dome.position.set(cx, base + 30, cz); dome.scale.set(340, 120, 1); group.add(dome);
  anim.push((t) => { dome.material.opacity = 0.22 + Math.sin(t * 0.4) * 0.04; });
  group.add(new THREE.Mesh(merge(L), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
}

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
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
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
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.5, 2.5); return t;
}

// ---------------------------------------------------------------- LANGIT MALAM
/** Bima Sakti + airglow cakrawala: kubah langit additive (dihitung di shader dari arah pandang, tanpa tekstur). */
function milkyWayDome(radius: number, band: THREE.Vector3) {
  // pusat galaksi terletak PADA pita, agak tinggi di langit (arah berlawanan bulan)
  const c0 = new THREE.Vector3().crossVectors(band, new THREE.Vector3(0, 1, 0)).normalize();
  if (c0.z < 0) c0.negate();
  const core = c0.clone().multiplyScalar(Math.cos(0.55)).addScaledVector(new THREE.Vector3().crossVectors(band, c0).normalize(), Math.sin(0.55));
  if (core.y < 0) core.y = -core.y;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uBand: { value: band.clone() }, uCore: { value: core.normalize() } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vDir; uniform vec3 uBand; uniform vec3 uCore;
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
        col *= smoothstep(-0.05, 0.08, d.y);
        gl_FragColor = vec4(col, 1.0);
      }`,
    side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, fog: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), mat);
  m.frustumCulled = false; m.renderOrder = -10;
  return m;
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
    uniforms: { uT: { value: 0 } },
    vertexShader: `attribute vec3 aCol; attribute float aSize; attribute float aPh; uniform float uT; varying vec3 vC;
      void main(){ float tw = 0.78 + 0.22*sin(uT*(1.3 + fract(aPh)*2.4) + aPh) * step(2.0, aSize);
        vec3 d = normalize(position); float ext = smoothstep(0.0, 0.25, d.y);   // redup di dekat cakrawala (ekstingsi atmosfer)
        vC = aCol * tw * (0.35 + 0.65*ext); gl_PointSize = aSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vC; void main(){ vec2 p = gl_PointCoord - 0.5; float d = dot(p,p)*4.0; float a = exp(-d*3.2) + 0.25*exp(-d*0.8)*step(0.0,1.0-d);
        if (a < 0.02) discard; gl_FragColor = vec4(vC * a, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false;
  return { pts, mat };
}

export function createOasisArena(R: number) {
  const group = new THREE.Group(); group.name = "practice-oasis";
  const r = rng(5150);
  const detail = Math.max(0.45, Math.min(1, sceneDetail()));
  const L: THREE.BufferGeometry[] = [];
  const anim: ((t: number) => void)[] = [];
  const moonDir = new THREE.Vector3(-190, 250, -600).normalize();
  // ---- lantai arena
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 1.5, 160), new THREE.MeshLambertMaterial({ map: floorTexture() }));
  floor.rotation.x = -PI / 2; floor.position.y = 0.004; group.add(floor);
  put(L, new THREE.LatheGeometry([new THREE.Vector2(R + 1.4, 0), new THREE.Vector2(R + 1.8, 0.12), new THREE.Vector2(R + 2.6, 0.3), new THREE.Vector2(R + 3.2, 0.15), new THREE.Vector2(R + 3.4, -0.6)], 200), 0xb48c58, Z);
  const flames: THREE.Sprite[] = [];
  // REVISI HD v5: pita ubin lazuardi bertepi emas di tepi arena + medali Bintang Ishtar di tengah lantai
  put(L, new THREE.LatheGeometry([new THREE.Vector2(R + 1.55, 0.13), new THREE.Vector2(R + 2.5, 0.31), new THREE.Vector2(R + 2.5, 0.36), new THREE.Vector2(R + 1.55, 0.18)], 220), 0x2456b8, Z);
  put(L, new THREE.TorusGeometry(R + 2.52, 0.09, 4, 220), 0xe8bc58, [0, 0.36, 0], [PI / 2, 0, 0]);
  put(L, new THREE.TorusGeometry(R + 1.55, 0.07, 4, 220), 0xe8bc58, [0, 0.18, 0], [PI / 2, 0, 0]);
  {
    const md = new THREE.Mesh(new THREE.CircleGeometry(30, 96), new THREE.MeshBasicMaterial({ map: medallionTexture(), color: 0xc89a52, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    md.rotation.x = -PI / 2; md.position.y = 0.02; md.renderOrder = 1; group.add(md);
    const mg = new THREE.Mesh(new THREE.CircleGeometry(30, 96), new THREE.MeshBasicMaterial({ map: (md.material as THREE.MeshBasicMaterial).map, color: 0xffc860, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }));
    mg.rotation.x = -PI / 2; mg.position.y = 0.03; group.add(mg);
    anim.push((t) => { (mg.material as THREE.MeshBasicMaterial).opacity = 0.05 + Math.sin(t * 0.9) * 0.04; });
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
    const f = glowSprite(0xffa040, 1.7, 0.95); f.position.set(x, 17.6, z); f.scale.set(3.4, 4.4, 1); group.add(f); flames.push(f);
    const hz = glowSprite(0xff9a40, 1, 0.18); hz.position.set(x, 16.5, z); hz.scale.set(14, 10, 1); group.add(hz);
  }
  // obor kayu di tepi arena (12 buah)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.13, x = Math.cos(a) * (R + 2.2), z = Math.sin(a) * (R + 2.2);
    put(L, cyl(0.12, 0.16, 2.6, 6), 0x5a3e24, [x, 1.3, z]); put(L, cyl(0.32, 0.18, 0.35, 8), 0x3a2a1a, [x, 2.7, z]); put(L, new THREE.DodecahedronGeometry(0.5, 0), 0x8a6a48, [x, 0.1, z], [r(), r(), r()], [1.2, 0.5, 1]);
    const f = glowSprite(0xffa040, 1.6, 0.9); f.position.set(x, 3.3, z); f.scale.set(1.4, 2, 1); group.add(f); flames.push(f);
  }
  const fl0 = flames.map((f) => [f.scale.x, f.scale.y] as const);
  anim.push((t) => flames.forEach((f, i) => { const s = 1 + Math.sin(t * 9 + i * 1.7) * 0.12; f.scale.set(fl0[i]![0] * s, fl0[i]![1] * s, 1); }));

  // ---- tanah luar: bukit pasir dengan punggung tajam & pencahayaan bulan yang dipanggang
  const OUT = R + 560;
  // REVISI HD v5: KOTA URUK di kejauhan (searah bulan → siluet indah di bawah cahaya bulan). Tanah di bawahnya diratakan.
  const CITY_A = Math.atan2(-600, -190) + 0.42, CITY_D = R + 360;
  const CX = Math.cos(CITY_A) * CITY_D, CZ = Math.sin(CITY_A) * CITY_D;
  const cityMask = (x: number, z: number) => { const dd = Math.hypot(x - CX, z - CZ); const u = 1 - Math.min(1, Math.max(0, dd - 200) / 70); return u * u * (3 - 2 * u); };
  const gh = (x: number, z: number, d: number) => { const cm = cityMask(x, z); return cm >= 1 ? 1.2 : ghRaw(x, z, d) * (1 - cm) + 1.2 * cm; };
  const ghRaw = (x: number, z: number, d: number) => {
    // REVISI v4: bukit pasir BULAT & landai (bukan punggung runcing bergerigi). Naik halus dari tepi arena.
    const u0 = Math.min(1, Math.max(0, d - (R + 6)) / 110), u = u0 * u0 * (3 - 2 * u0);
    const sm = (v: number) => { const q = 0.5 + 0.5 * v; return q * q * (3 - 2 * q); };
    const w1 = x * 0.011 + z * 0.005 + Math.sin(z * 0.006 + x * 0.002) * 1.4;
    const dune1 = sm(Math.sin(w1)) * 11;
    const w2 = x * 0.005 - z * 0.009 + Math.sin(x * 0.004) * 1.6;
    const dune2 = sm(Math.sin(w2)) * 8;
    const roll = Math.sin(x * 0.021 + Math.sin(z * 0.013) * 1.5) * 2 + Math.sin(z * 0.027 + x * 0.011) * 1.6;
    const far = Math.min(1, Math.max(0, d - (R + 200)) / 300);
    return -0.6 + u * (roll + 3 + dune1 + dune2 * (0.7 + far * 0.5)) * (1 + far * 0.35);
  };
  const ponds = [{ a: 0.55, d: R + 42, r: 30 }, { a: 2.5, d: R + 60, r: 22 }, { a: 4.3, d: R + 38, r: 18 }, { a: 5.5, d: R + 85, r: 26 }];
  const pondAt = (x: number, z: number) => { let m = 0; for (const p of ponds) { const px = Math.cos(p.a) * p.d, pz = Math.sin(p.a) * p.d, dd = Math.hypot(x - px, z - pz); m = Math.max(m, 1 - Math.min(1, Math.max(0, dd - p.r) / 22)); } return m; };
  const groundY = (x: number, z: number) => { const d = Math.hypot(x, z), pm = pondAt(x, z); return gh(x, z, d) * (1 - pm) - pm * 0.9; };
  {
    const seg = Math.round(260 * Math.max(0.7, detail)), rings = Math.round(64 * Math.max(0.7, detail));
    const pos = new Float32Array((rings + 1) * seg * 3), col = new Float32Array((rings + 1) * seg * 3), idx: number[] = [];
    // REVISI v4: warna pasir hangat diterangi bulan (bukan ungu); dekat arena = senada lantai pasir arena
    const sandLit = new THREE.Color(0xa48c6a), sandMid = new THREE.Color(0x6f5d49), sandDark = new THREE.Color(0x3a312c), wet = new THREE.Color(0x26302c);
    const sandNear = new THREE.Color(0x7c6b56), hazeC = new THREE.Color(0x2a2f4c);
    const tc = new THREE.Color();
    for (let j = 0; j <= rings; j++) for (let i = 0; i < seg; i++) {
      const a = (i / seg) * TAU, d = R + 3.2 + (OUT - R - 3.2) * Math.pow(j / rings, 1.75);
      const x = Math.cos(a) * d, z = Math.sin(a) * d, y = groundY(x, z), e = 0.8;
      const nx = groundY(x - e, z) - groundY(x + e, z), nz = groundY(x, z - e) - groundY(x, z + e);
      _v.set(nx, 2 * e, nz).normalize();
      const lam = Math.max(0, _v.dot(moonDir)), pm = pondAt(x, z);
      const fade = Math.min(1, Math.max(0, d - (R + 260)) / 300);   // jauh = sedikit kebiruan (perspektif udara)
      const near = 1 - Math.min(1, Math.max(0, d - (R + 4)) / 45);   // sambungan mulus dengan lantai arena
      tc.copy(sandDark).lerp(sandMid, Math.min(1, lam * 2.2)).lerp(sandLit, Math.pow(Math.min(1, lam * 1.25), 3) * 0.85);
      tc.lerp(sandNear, near * 0.8).lerp(wet, pm * 0.85).lerp(hazeC, fade * 0.35);
      const o = (j * seg + i) * 3; pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; col[o] = tc.r; col[o + 1] = tc.g; col[o + 2] = tc.b;
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const i2 = (i + 1) % seg, A = j * seg + i, B = j * seg + i2, C = (j + 1) * seg + i2, D = (j + 1) * seg + i;
      idx.push(A, B, C, A, C, D);   // REVISI v4: urutan sisi diperbaiki → permukaan menghadap ke atas (dulu terbalik & ter-cull = "pasir hilang")
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    // warna sudah berisi pencahayaan bulan → material Basic (tanpa hitung cahaya ulang, ringan) + kabut
    group.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })));
  }
  // ---- pegunungan gurun jauh: 3 lapis siluet (pengganti batu mesa tabung). Warna kabut malam dipanggang langsung
  //      (tanpa kabut scene) → lapis terjauh paling pudar kebiruan, tepi atas tersentuh cahaya bulan.
  {
    const layers = [
      { d: R + 560, h: 16, v: 58, big: 13, c: 0x10132a, top: 0x262b4c, seed: 11 },
      { d: R + 660, h: 30, v: 92, big: 9, c: 0x141a36, top: 0x2a3256, seed: 23 },
      { d: R + 770, h: 48, v: 130, big: 6, c: 0x19213f, top: 0x2f3a62, seed: 37 },
    ];
    for (const ly of layers) {
      const n1 = noiseP(ly.seed), n2 = noiseP(ly.seed + 5), n3 = noiseP(ly.seed + 9), B3 = Math.round(ly.big * 3);
      const N = 640, pos: number[] = [], col: number[] = [];
      const cB = new THREE.Color(ly.c), cT = new THREE.Color(ly.top), cM = new THREE.Color(0x5a6492);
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
        pos.push(x0, -10, z0, x1, -10, z1, x1, h1, z1, x0, -10, z0, x1, h1, z1, x0, h0, z0);
        col.push(cB.r, cB.g, cB.b, cB.r, cB.g, cB.b, tt.r, tt.g, tt.b, cB.r, cB.g, cB.b, tt.r, tt.g, tt.b, tt.r, tt.g, tt.b);
      }
      group.add(new THREE.Mesh(triGeo(pos, col), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })));
    }
  }
  // ---- air oasis: memantulkan bulan + kilau riak + jalur pantulan bulan
  const waterMat = new THREE.MeshPhongMaterial({ color: 0x0b2240, emissive: 0x081a33, shininess: 140, specular: 0xb8c8ff, transparent: true, opacity: 0.94 });
  const glints: THREE.Mesh[] = [];
  const nPalm = (k: number) => Math.round(k * detail);
  for (const p of ponds) {
    const px = Math.cos(p.a) * p.d, pz = Math.sin(p.a) * p.d;
    const w = new THREE.Mesh(new THREE.CircleGeometry(p.r + 6, 56), waterMat); w.rotation.x = -PI / 2; w.position.set(px, -0.35, pz); w.scale.set(1.25, 1, 1); group.add(w);
    const gl = new THREE.Mesh(new THREE.RingGeometry(p.r * 0.2, p.r * 0.95, 56), new THREE.MeshBasicMaterial({ color: 0x9fc0ff, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.rotation.x = -PI / 2; gl.position.set(px, -0.3, pz); group.add(gl); glints.push(gl);
    // pohon kurma rimbun mengelilingi kolam (berkelompok, tinggi bervariasi)
    const n = nPalm(p.r * 0.85);
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.35, d = p.r + 6 + r() * 9; const x = px + Math.cos(a) * d * 1.2, z = pz + Math.sin(a) * d; palm(L, x, groundY(x, z) - 0.3, z, 7 + r() * 7, r, detail > 0.6 ? 1 : 0.75); }
    // alang-alang & rumput tepi air: helai tipis (segitiga) bergerombol
    const rp: number[] = [], rc: number[] = [];
    const RG = [new THREE.Color(0x2a5a2a), new THREE.Color(0x3a6a2a), new THREE.Color(0x4a6a30)];
    for (let c2 = 0; c2 < Math.round(p.r * 3 * detail); c2++) {
      const a = r() * TAU, d = p.r + 2.5 + r() * 5, cx = px + Math.cos(a) * d * 1.2, cz = pz + Math.sin(a) * d;
      for (let b = 0; b < 6; b++) {
        const ba = r() * TAU, hh = 0.9 + r() * 1.4, lx = Math.cos(ba) * 0.35, lz = Math.sin(ba) * 0.35, ox = cx + (r() - 0.5) * 0.5, oz = cz + (r() - 0.5) * 0.5, wv = 0.05;
        rp.push(ox - wv, -0.2, oz, ox + wv, -0.2, oz, ox + lx, hh - 0.2, oz + lz);
        const cc = RG[b % 3]!; rc.push(cc.r * 0.6, cc.g * 0.6, cc.b * 0.6, cc.r * 0.6, cc.g * 0.6, cc.b * 0.6, cc.r * 1.2, cc.g * 1.2, cc.b * 1.2);
      }
    }
    put(L, triGeo(rp, rc), 0);
    for (let i = 0; i < 7; i++) { const a = r() * TAU, d = p.r + 5 + r() * 3; put(L, new THREE.DodecahedronGeometry(0.8 + r() * 1.2, 1), 0x4e4a52, [px + Math.cos(a) * d * 1.2, 0, pz + Math.sin(a) * d], [r(), r(), r()], [1.3, 0.6, 1]); }
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = p.r + 4.5 + r() * 2.5; put(L, sph(0.8 + r() * 0.8, 7, 5), r() < 0.5 ? 0x24502a : 0x2f5e30, [px + Math.cos(a) * d * 1.2, 0.1, pz + Math.sin(a) * d], Z, [1.4, 0.65, 1.4]); }
    for (let i = 0; i < 14; i++) { const a = r() * TAU, d = p.r + 5 + r() * 3; put(L, sph(0.18, 5, 4), r() < 0.5 ? 0xf5f0e0 : 0xffd36a, [px + Math.cos(a) * d * 1.2, 0.85, pz + Math.sin(a) * d]); }
  }
  anim.push((t) => glints.forEach((g, i) => { (g.material as THREE.MeshBasicMaterial).opacity = 0.06 + Math.sin(t * 0.8 + i) * 0.04; g.rotation.z = t * 0.03; }));
  // kurma tunggal & kelompok kecil di padang (bukan di puncak bukit) + semak kering bercabang
  for (let i = 0; i < nPalm(30); i++) {
    const a = r() * TAU, d = R + 18 + r() * 170, x = Math.cos(a) * d, z = Math.sin(a) * d; if (pondAt(x, z) > 0.2 || cityMask(x, z) > 0) continue;
    const grp = r() < 0.4 ? 3 : 1;
    for (let k = 0; k < grp; k++) { const ox = x + (r() - 0.5) * 7, oz = z + (r() - 0.5) * 7; palm(L, ox, groundY(ox, oz) - 0.3, oz, 6 + r() * 6, r, 0.8); }
  }
  {
    const bp: number[] = [], bc: number[] = [], BC = new THREE.Color(0x5a4632), BC2 = new THREE.Color(0x6e5a3a);
    for (let i = 0; i < Math.round(160 * detail); i++) {
      const a = r() * TAU, d = R + 8 + r() * 240, x = Math.cos(a) * d, z = Math.sin(a) * d, y = groundY(x, z);
      if (cityMask(x, z) > 0) continue;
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
    const a = r() * TAU, d = R + 60 + r() * 300, x = Math.cos(a) * d, z = Math.sin(a) * d; if (pondAt(x, z) > 0.1 || cityMask(x, z) > 0) continue;
    const y = groundY(x, z), s0 = 1.2 + r() * 2.6;
    for (let k = 0; k < 3; k++) put(L, new THREE.DodecahedronGeometry(s0 * (0.5 + r() * 0.6), 1), k % 2 ? 0x9a8670 : 0x8a7662, [x + (r() - 0.5) * s0 * 2, y - s0 * 0.2, z + (r() - 0.5) * s0 * 2], [r(), r(), r()], [1.3, 0.5 + r() * 0.25, 1]);
  }
  urukCity(group, groundY, CX, CZ, r, detail, anim);
  group.add(new THREE.Mesh(merge(L), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));

  // ---- langit malam
  const sky = new THREE.Group(); group.add(sky);
  const bandN = new THREE.Vector3(0.55, 0.28, 0.79).normalize();
  sky.add(milkyWayDome(960, bandN));
  const stars = starField(930, Math.round(6500 * Math.max(0.6, detail)), r, bandN);
  sky.add(stars.pts);
  anim.push((t) => { stars.mat.uniforms["uT"]!.value = t; sky.rotation.y = t * 0.0015; });
  // meteor sesekali (garis cahaya tipis yang melintas)
  {
    const mg = new THREE.PlaneGeometry(1, 1); mg.translate(-0.5, 0, 0);
    const mm = new THREE.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const met = new THREE.Mesh(mg, mm); met.frustumCulled = false; sky.add(met);
    let next = 6, st = -1; const a0 = new THREE.Vector3(), dir = new THREE.Vector3();
    anim.push((t) => {
      if (st < 0 && t > next) { st = t; const az = r() * TAU, el = 0.5 + r() * 0.6; a0.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).multiplyScalar(900); dir.set(-Math.sin(az), -0.35, Math.cos(az)).normalize(); }
      if (st >= 0) {
        const u = (t - st) / 0.9;
        if (u >= 1) { st = -1; next = t + 7 + r() * 10; mm.opacity = 0; return; }
        met.position.copy(a0).addScaledVector(dir, u * 160);
        met.lookAt(0, 0, 0); met.rotateZ(Math.atan2(dir.y, 1));
        met.scale.set(70 * Math.sin(u * PI), 0.9, 1); mm.opacity = Math.sin(u * PI) * 0.75;
      }
    });
  }
  // debu pasir terbawa angin melintasi arena
  {
    const N = Math.round(700 * detail), pos = new Float32Array(N * 3), seed = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const a = r() * TAU, d = Math.sqrt(r()) * (R + 30); seed[i * 3] = Math.cos(a) * d; seed[i * 3 + 1] = 0.1 + Math.pow(r(), 2) * 5; seed[i * 3 + 2] = Math.sin(a) * d; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xe8cc98, size: 0.12, transparent: true, opacity: 0.5, depthWrite: false }));
    dust.frustumCulled = false; group.add(dust);
    const veil = Array.from({ length: 10 }, (_, i) => { const s2 = glowSprite(0xd8b67e, 1, 0.1); s2.scale.set(26, 5, 1); s2.position.set(0, 1.5, 0); s2.userData["i"] = i; group.add(s2); return s2; });
    const W = (R + 30) * 2;
    let acc = 0;
    anim.push((t) => {
      acc++; if (acc % 2) return;
      for (let i = 0; i < N; i++) {
        const sx = seed[i * 3]!, sy = seed[i * 3 + 1]!, sz = seed[i * 3 + 2]!, sp = 3 + (i % 7) * 0.6;
        let px = sx + t * sp; px = ((px + W / 2) % W + W) % W - W / 2;
        pos[i * 3] = px; pos[i * 3 + 1] = sy + Math.sin(t * 1.3 + i) * 0.25; pos[i * 3 + 2] = sz + Math.sin(t * 0.7 + i * 0.37) * 0.6;
      }
      g.getAttribute("position").needsUpdate = true;
      for (const v of veil) { const i = v.userData["i"] as number, u = ((t * 0.05 + i / veil.length) % 1); v.position.set(-R - 20 + u * (2 * R + 40), 1 + (i % 3) * 0.8, ((i * 37) % 60) - 30); v.material.opacity = Math.sin(u * Math.PI) * 0.1; }
    });
  }
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTexture(), transparent: true, depthWrite: false, fog: false }));
  moon.position.set(-190, 250, -600); moon.scale.setScalar(260); group.add(moon);
  const moonLight = new THREE.DirectionalLight(0xb8c8ff, 0.55); moonLight.position.set(-320, 330, -560); group.add(moonLight);
  return { group, update(t: number) { for (const f of anim) f(t); } };
}

export const OASIS_THEME = {
  skyBot: 0x1e2a58, skyMid: 0x0b1238, skyTop: 0x02040f, cloud: 0x0b1238, sun: 0xffe6a8, fog: 0x161c40,
  hemiSky: 0x8aa0e0, hemiGnd: 0x3a2e28, hemiInt: 1.15, dlCol: 0xc8d4ff, dlInt: 1.25,
  floor: 0xffffff, stone: 0x7a6a58, ruin: 0x9a8a70, rune1: 0x8affb0, rune2: 0xffd870, cry: 0x8affb0, cryEm: 0x1a5a3a,
  mote1: 0xbfd8ff, mote2: 0xffe8c0, fall: 0, stars: 0, eclipse: 0, voidHole: 0, grass: false,
} as const;