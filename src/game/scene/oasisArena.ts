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
  const nF = Math.round((rich >= 1 ? 16 + r() * 4 : 13 + r() * 3) * Math.min(1, rich));   // REVISI v21: tajuk lebih rimbun (HD)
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


// ---------------------------------------------------------------- REVISI v21: API MENYALA SUNGGUHAN (bukan bola lampu)
// Lidah api digambar di kanvas (4 bingkai berbeda: inti putih-kuning → jingga → ujung merah transparan), dipasang sebagai
// sprite additive berpangkal di mangkuk/obor. Tiap api berganti bingkai acak, bergoyang & berdenyut sendiri, plus pendar
// hangat lembut di sekitarnya. Badan api TIDAK diredupkan saat siang (api tetap menyala); hanya pendarnya.
let _fireTex: THREE.CanvasTexture[] | null = null;
function fireTextures() {
  if (_fireTex) return _fireTex;
  const out: THREE.CanvasTexture[] = [], r = rng(9091);
  for (let f = 0; f < 4; f++) {
    const W = 64, H = 128, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const x = cv.getContext("2d")!; x.globalCompositeOperation = "lighter";
    const lick = (cx: number, h: number, w: number, col: [number, number, number], a: number, bend: number) => {
      for (let k = 0; k < 26; k++) {
        const u = k / 25, y = H * 0.92 - u * h, ww = w * Math.sin(PI * Math.min(1, 0.18 + u * 0.95)) * (1 - u * 0.75);
        const px = cx + Math.sin(u * 3.2 + f * 1.7) * bend * u;
        const g = x.createRadialGradient(px, y, 0, px, y, Math.max(1, ww));
        g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${a * (1 - u * 0.85)})`); g.addColorStop(1, "rgba(0,0,0,0)");
        x.fillStyle = g; x.beginPath(); x.arc(px, y, Math.max(1, ww), 0, TAU); x.fill();
      }
    };
    // lidah-lidah luar merah-jingga, lalu jingga, lalu inti kuning-putih
    for (let k = 0; k < 3; k++) lick(W / 2 + (r() - 0.5) * 16, H * (0.62 + r() * 0.25), 15 + r() * 5, [255, 70 + (r() * 30 | 0), 18], 0.32, (r() - 0.5) * 18);
    lick(W / 2, H * 0.66, 17, [255, 140, 30], 0.42, (r() - 0.5) * 10);
    lick(W / 2, H * 0.42, 11, [255, 214, 110], 0.55, (r() - 0.5) * 6);
    lick(W / 2, H * 0.22, 7, [255, 250, 225], 0.75, 0);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; out.push(t);
  }
  _fireTex = out; return out;
}
/** Pasang api di (x,y,z) = dasar api (permukaan mangkuk/obor). size ≈ tinggi api. */
function addFire(parent: THREE.Object3D, anim: ((t: number) => void)[], x: number, y: number, z: number, size: number, halo = true) {
  const tex = fireTextures();
  const mk = (sc: number, op: number) => {
    const m = new THREE.SpriteMaterial({ map: tex[0]!, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
    const s2 = new THREE.Sprite(m); s2.center.set(0.5, 0.07); s2.position.set(x, y, z); s2.scale.set(size * 0.55 * sc, size * sc, 1);
    s2.userData["fire"] = true; parent.add(s2); return s2;
  };
  const outer = mk(1, 0.95), inner = mk(0.62, 0.9);
  let hz: THREE.Sprite | null = null;
  if (halo) { hz = glowSprite(0xff9a40, 1, 0.22); hz.position.set(x, y + size * 0.45, z); hz.scale.set(size * 3.2, size * 2.6, 1); parent.add(hz); }
  const ph = Math.random() * 100;
  let fr = 0, next = 0;
  anim.push((t) => {
    if (t > next) { fr = (fr + 1 + Math.floor(Math.random() * 3)) % 4; outer.material.map = tex[fr]!; inner.material.map = tex[(fr + 2) % 4]!; next = t + 0.07 + Math.random() * 0.06; }
    const q = 1 + Math.sin(t * 13 + ph) * 0.08 + Math.sin(t * 29 + ph * 2) * 0.05;
    outer.scale.set(size * 0.55 * (2 - q), size * q, 1); inner.scale.set(size * 0.34 * (2 - q), size * 0.62 * (0.9 + q * 0.1), 1);
    outer.material.rotation = Math.sin(t * 2.1 + ph) * 0.07; inner.material.rotation = outer.material.rotation * 0.6;
    if (hz) hz.material.opacity = 0.18 + Math.sin(t * 9 + ph) * 0.04;
  });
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
      put(L, cyl(1.1, 0.6, 0.9, 10), 0xe0b048, [x0 + fx * 4.4, y0 + WH + 2.6, z0 + fz * 4.4]);
      addFire(group, anim, x0 + fx * 4.4, y0 + WH + 3, z0 + fz * 4.4, 4);
      // REVISI v20: panji lazuardi-emas di tiap menara tembok
      put(L, cyl(0.18, 0.18, 7, 5), 0x4a3422, [x0, y0 + WH + 10, z0]);
      put(L, new THREE.BoxGeometry(0.12, 4, 2.4), i % 8 === 0 ? 0x8a1c1c : 0x2456b8, [x0 + fx * 0.1 + sx * 1.3, y0 + WH + 11.4, z0 + fz * 0.1 + sz * 1.3], [0, rotY + PI / 2, 0]);
      put(L, new THREE.BoxGeometry(0.14, 0.4, 2.5), 0xe0b048, [x0 + fx * 0.1 + sx * 1.3, y0 + WH + 9.5, z0 + fz * 0.1 + sz * 1.3], [0, rotY + PI / 2, 0]);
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
    // REVISI v20: jalan prosesi lama (pendek & melayang) DIGANTI jalan HD penuh dari tepi arena sampai gerbang (lihat processionalRoad)
    // REVISI v20 ISTANA HD: sepasang LAMASSU (banteng bersayap berkepala manusia) menjaga gerbang + roset emas di pita gerbang
    for (const sd of [-1, 1]) {
      const [lx, lz] = at(WR + 9, sd * 14), ly = groundY(lx, lz);
      put(L, new THREE.BoxGeometry(3, 2, 3.2), 0x8a7458, [lx, ly + 1, lz], [0, rotY, 0]);
      put(L, new THREE.BoxGeometry(2.2, 2.6, 5.2), 0xc8b088, [lx, ly + 3.4, lz], [0, rotY, 0]);
      for (const lg of [-1, 1]) for (const fb of [-1, 1]) { const [qx, qz] = at(WR + 9 + fb * 1.9, sd * 14 + lg * 0.7); put(L, cyl(0.38, 0.42, 2.4, 6), 0xbea47c, [qx, ly + 3.2, qz]); }
      const [hx, hz] = at(WR + 9 + 3, sd * 14); put(L, sph(0.95, 10, 8), 0xd2ba92, [hx, ly + 5.6, hz]);
      put(L, cyl(0.85, 1, 1.1, 10), 0x3a2a1c, [hx, ly + 6.6, hz]);           // mahkota bertanduk
      put(L, new THREE.BoxGeometry(1.1, 1.6, 0.6), 0x3a2a1c, [hx + fx * 0.75, ly + 4.7, hz + fz * 0.75], [0, rotY, 0]);   // janggut bergelung
      const [wx, wz] = at(WR + 8.5, sd * 14 + sd * 1.25);
      put(L, new THREE.BoxGeometry(0.35, 3.4, 5.4), 0xe0b048, [wx, ly + 5.6, wz], [0, rotY, 0]);   // sayap emas
    }
    for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) for (let m = 0; m < 3; m++) {
      const [rx, rz] = at(WR + 4.75, sd * 9 + (m - 1) * 2.4);
      put(L, new THREE.BoxGeometry(0.8, 0.8, 0.2), 0xf6d070, [rx, gy + 3.2 + k * 4.4 + 2.2, rz], [0, rotY, PI / 4]);
    }
  }
  // rumah bata lumpur bertingkat (makin ke tengah makin tinggi) + jendela menyala
  const nH = Math.round(220 * Math.max(0.6, detail));
  for (let i = 0; i < nH; i++) {
    const a = r() * TAU, d = 14 + Math.sqrt(r()) * (WR - 20);
    const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    if (d < 64) continue;                                // ruang ziggurat
    { const fw = (x - cx) * fx + (z - cz) * fz, lt = (x - cx) * sx + (z - cz) * sz; if (fw > 0 && Math.abs(lt) < 14) continue; if (Math.abs(fw - 8) < 34 && Math.abs(Math.abs(lt) - 86) < 32) continue; }   // jalan prosesi gerbang → tangga ziggurat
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
        put(L, cyl(1.2, 0.7, 0.9, 10), 0xe0b048, [px, y2 + 0.45, pz]);
        addFire(group, anim, px, y2 + 0.85, pz, 3.6);
      }
    }
    for (let k = 0; k < 12; k++) { if (Math.abs(k - 5.5) < 1.5) continue; const [wx, wz] = at(42.4, (k - 5.5) * 6.5); win(wx, zy + 6, wz, 1, 2); win(wx - fx * 10, zy + 26, wz - fz * 10, 0.9, 1.8); }
  }
  // REVISI v21 ISTANA HD: dua kompleks istana luas di kiri-kanan ziggurat — teras podium bertangga agung, aula dua lantai
  //  dengan RUANG DALAM terbuka (lantai, dinding belakang diterangi api, tiang dalam, singgasana & permadani), deretan jendela
  //  berbingkai emas, serambi bertiang, balkon berpagar, menara sudut, pita lazuardi beroset & taman atap.
  const winArch = (x: number, y: number, z: number, w: number, h: number) => {
    win(x, y, z, w, h);
    win(x, y + h, z, w * 0.62, w * 0.32);                                   // puncak lengkung jendela
    put(L, new THREE.BoxGeometry(w + 0.5, 0.25, 0.5), 0xe0b048, [x + fx * 0.1, y - 0.15, z + fz * 0.1], [0, rotY, 0]);   // ambang emas
  };
  for (const sd of [-1, 1]) {
    const F = 8, S0 = sd * 86;
    const [px, pz] = at(F, S0), py = groundY(px, pz);
    const WALL = 0xc2a47a, WALL2 = 0xb08e64, LAP = 0x2456b8, GLD = 0xe0b048;
    // podium & tangga agung (anak tangga pejal)
    put(L, new THREE.BoxGeometry(56, 4, 40), 0x9c7f5c, [px, py + 2, pz], [0, rotY, 0]);
    put(L, new THREE.BoxGeometry(57, 0.6, 41), GLD, [px, py + 4.1, pz], [0, rotY, 0]);
    for (let k = 0; k < 8; k++) { const [qx, qz] = at(F + 20 + 7.6 - k * 0.95, S0); put(L, new THREE.BoxGeometry(18, (k + 1) * 0.5, 1), k % 2 ? 0xd8c098 : 0xc8ae84, [qx, py + (k + 1) * 0.25, qz], [0, rotY, 0]); }
    for (const e of [-1, 1]) { const [qx, qz] = at(F + 24, S0 + e * 9.8); put(L, new THREE.BoxGeometry(1.4, 4.4, 8.6), 0x8a6c48, [qx, py + 2.2, qz], [0, rotY, 0]); addFire(group, anim, qx, py + 4.9, qz, 2.2); put(L, cyl(0.9, 0.5, 0.7, 10), GLD, [qx, py + 4.6, qz]); }
    const y1 = py + 4.4;
    // lantai 1: dinding depan bercelah pintu agung → ruang dalam terlihat
    const D1 = 26, W1 = 44, H1 = 13;
    const front = (off: number, w: number, h: number, y: number) => { const [qx, qz] = at(F + D1 / 2, S0 + off); put(L, new THREE.BoxGeometry(w, h, 1.2), WALL, [qx, y + h / 2, qz], [0, rotY, 0]); };
    front(-14.5, 15, H1, y1); front(14.5, 15, H1, y1); front(0, 14, 4, y1 + 9);   // sisi kiri, kanan, ambang atas pintu
    for (const e of [-1, 1]) { const [qx, qz] = at(F, S0 + e * (W1 / 2)); put(L, new THREE.BoxGeometry(1.2, H1, D1), WALL2, [qx, y1 + H1 / 2, qz], [0, rotY, 0]); }
    { const [qx, qz] = at(F - D1 / 2, S0); put(L, new THREE.BoxGeometry(W1, H1, 1.2), WALL2, [qx, y1 + H1 / 2, qz], [0, rotY, 0]); }
    { put(L, new THREE.BoxGeometry(W1, 1, D1), 0x8a6c48, [px, y1 + H1 + 0.5, pz], [0, rotY, 0]); }
    // ruang dalam: lantai ubin, permadani merah, tiang dalam, singgasana & dinding belakang diterangi
    put(L, new THREE.BoxGeometry(W1 - 1.4, 0.2, D1 - 1.4), 0xd8c49c, [px, y1 + 0.1, pz], [0, rotY, 0]);
    { const [qx, qz] = at(F + 2, S0); put(L, new THREE.BoxGeometry(5, 0.08, 20), 0x8a1c1c, [qx, y1 + 0.24, qz], [0, rotY, 0]); }
    for (const e of [-1, 1]) for (let k = 0; k < 3; k++) { const [qx, qz] = at(F + 8 - k * 7, S0 + e * 6.5); put(L, cyl(0.55, 0.65, H1 - 0.4, 10), 0xe8d8b0, [qx, y1 + H1 / 2, qz]); put(L, new THREE.BoxGeometry(1.6, 0.6, 1.6), GLD, [qx, y1 + H1 - 0.6, qz]); }
    { const [qx, qz] = at(F - D1 / 2 + 2, S0); put(L, new THREE.BoxGeometry(3.2, 1.2, 2.4), GLD, [qx, y1 + 0.8, qz], [0, rotY, 0]); put(L, new THREE.BoxGeometry(3.2, 4, 0.5), GLD, [qx - fx * 1.2, y1 + 2.6, qz - fz * 1.2], [0, rotY, 0]); }
    { const [qx, qz] = at(F - D1 / 2 + 0.75, S0); win(qx, y1 + 1, qz, 12, 9); }                      // dinding belakang bercahaya api
    for (const e of [-1, 1]) { const [qx, qz] = at(F - 6, S0 + e * 10); addFire(group, anim, qx, y1 + 1.6, qz, 1.8, false); put(L, cyl(0.6, 0.35, 1.4, 8), GLD, [qx, y1 + 0.8, qz]); }
    // jendela lantai 1 (depan)
    for (const e of [-1, 1]) for (let k = 0; k < 3; k++) { const [qx, qz] = at(F + D1 / 2 + 0.6, S0 + e * (9.5 + k * 4)); winArch(qx, y1 + 3.5, qz, 1.8, 4); }
    // serambi bertiang di depan
    for (let k = -4; k <= 4; k++) { if (k === 0) continue; const [qx, qz] = at(F + D1 / 2 + 4, S0 + k * 4.8); put(L, cyl(0.6, 0.7, H1, 10), 0xe8d8b0, [qx, y1 + H1 / 2, qz]); put(L, new THREE.BoxGeometry(1.8, 0.7, 1.8), GLD, [qx, y1 + H1 - 0.3, qz]); put(L, new THREE.BoxGeometry(1.8, 0.6, 1.8), GLD, [qx, y1 + 0.3, qz]); }
    { const [qx, qz] = at(F + D1 / 2 + 2.5, S0); put(L, new THREE.BoxGeometry(W1 + 2, 1.2, 5.5), 0x8a6c48, [qx, y1 + H1 + 0.4, qz], [0, rotY, 0]); put(L, new THREE.BoxGeometry(W1 + 2, 1.4, 0.4), LAP, [qx + fx * 2.8, y1 + H1 + 0.4, qz + fz * 2.8], [0, rotY, 0]); }
    for (let k = -8; k <= 8; k++) { const [qx, qz] = at(F + D1 / 2 + 5.3, S0 + k * 2.6); put(L, new THREE.BoxGeometry(0.9, 0.9, 0.2), 0xf6d070, [qx, y1 + H1 + 0.4, qz], [0, rotY, PI / 4]); }
    // balkon berpagar di atas serambi
    for (let k = -11; k <= 11; k++) { const [qx, qz] = at(F + D1 / 2 + 5, S0 + k * 2); put(L, cyl(0.12, 0.12, 1.3, 5), GLD, [qx, y1 + H1 + 1.6, qz]); }
    { const [qx, qz] = at(F + D1 / 2 + 5, S0); put(L, new THREE.BoxGeometry(W1 + 2, 0.2, 0.3), GLD, [qx, y1 + H1 + 2.25, qz], [0, rotY, 0]); }
    // lantai 2
    const y2 = y1 + H1 + 1, W2 = 32, D2 = 18, H2 = 9;
    put(L, new THREE.BoxGeometry(W2, H2, D2), WALL, [px, y2 + H2 / 2, pz], [0, rotY, 0]);
    put(L, new THREE.BoxGeometry(W2 + 0.6, 2, D2 + 0.6), LAP, [px, y2 + H2 - 1.6, pz], [0, rotY, 0]);
    put(L, new THREE.BoxGeometry(W2 + 1, 0.6, D2 + 1), GLD, [px, y2 + H2, pz], [0, rotY, 0]);
    for (let k = -6; k <= 6; k++) { const [qx, qz] = at(F + D2 / 2 + 0.05, S0 + k * 2.4); put(L, new THREE.BoxGeometry(1, 1.4, 1), WALL2, [qx, y2 + H2 + 1, qz], [0, rotY, 0]); }
    for (let k = -3; k <= 3; k++) { const [qx, qz] = at(F + D2 / 2 + 0.06, S0 + k * 4.2); winArch(qx, y2 + 2, qz, 1.6, 3.4); }
    // menara sudut
    for (const e of [-1, 1]) for (const fb of [-1, 1]) {
      const [qx, qz] = at(F + fb * (D1 / 2 + 1), S0 + e * (W1 / 2 + 1)), th = H1 + 13;
      put(L, new THREE.BoxGeometry(6, th, 6), WALL2, [qx, y1 + th / 2, qz], [0, rotY, 0]);
      put(L, new THREE.BoxGeometry(6.6, 1.6, 6.6), LAP, [qx, y1 + th - 2.4, qz], [0, rotY, 0]);
      for (let c = 0; c < 4; c++) { const ca = c * PI / 2 + PI / 4 - rotY; put(L, new THREE.BoxGeometry(1.4, 1.6, 1.4), WALL2, [qx + Math.cos(ca) * 2.4, y1 + th + 0.8, qz + Math.sin(ca) * 2.4]); }
      if (fb > 0) for (let w2 = 0; w2 < 3; w2++) { const [wx, wz] = at(F + D1 / 2 + 4.05, S0 + e * (W1 / 2 + 1)); winArch(wx, y1 + 3 + w2 * 6.5, wz, 1.2, 2.6); }
      addFire(group, anim, qx, y1 + th + 0.4, qz, 2.6);
    }
    // taman atap
    for (let k = 0; k < 10; k++) { const [qx, qz] = at(F + (r() - 0.5) * 14, S0 + (r() - 0.5) * 26); put(L, sph(1 + r() * 0.9, 7, 5), r() < 0.5 ? 0x2f6a30 : 0x3e7a34, [qx, y2 + H2 + 0.9, qz], Z, [1.3, 0.7, 1.3]); }
    const [ppx, ppz] = at(F - 3, S0 + sd * 10); palm(L, ppx, y2 + H2 + 0.3, ppz, 6, r, 0.6);
    for (let k = -3; k <= 3; k++) { const [qx, qz] = at(F + D1 / 2 + 5.4, S0 + k * 6 + 2); put(L, new THREE.BoxGeometry(0.5, 3, 0.2), 0x2f6a30, [qx, y1 + H1 - 1, qz], [0, rotY, 0]); }
  }
  // REVISI v21: JALAN DALAM KOTA dari Gerbang Ishtar ke tangga ziggurat — ubin batu, anglo api, panji & prajurit patroli
  {
    for (let k = 0; k < 10; k++) {
      const f = 82 + k * 3.6, [qx, qz] = at(f, 0);
      put(L, new THREE.BoxGeometry(14, 0.3, 3.7), k % 2 ? 0xcab28a : 0xbca27a, [qx, groundY(qx, qz) + 0.05, qz], [0, rotY, 0]);
      if (k % 3 === 1) for (const e of [-1, 1]) {
        const [bx, bz] = at(f, e * 8.5), by = groundY(bx, bz);
        put(L, cyl(0.25, 0.32, 3.2, 8), 0x8a6c48, [bx, by + 1.6, bz]); put(L, cyl(0.8, 0.4, 0.6, 10), 0xe0b048, [bx, by + 3.4, bz]);
        addFire(group, anim, bx, by + 3.65, bz, 1.8);
      }
    }
  }
  // REVISI v21: PRAJURIT BABILONIA — 2 penjaga di Gerbang Ishtar + patroli di jalan dalam kota (helm perunggu runcing,
  //  tunik merah/biru bersabuk emas, perisai bundar & tombak tegak)
  const soldier = (f: number, s2: number, tunic: number) => {
    const [x, z] = at(f, s2), y = groundY(x, z);
    const SK = 0xb07a50, BR = 0xb88a3a;
    for (const lg of [-1, 1]) put(L, cyl(0.15, 0.13, 1.1, 6), SK, [x + sx * lg * 0.2, y + 0.55, z + sz * lg * 0.2]);
    put(L, cyl(0.42, 0.55, 1.1, 8), tunic, [x, y + 1.25, z]);
    put(L, new THREE.BoxGeometry(0.85, 0.9, 0.5), tunic, [x, y + 2.15, z], [0, rotY, 0]);
    put(L, new THREE.BoxGeometry(0.9, 0.18, 0.55), 0xe0b048, [x, y + 1.75, z], [0, rotY, 0]);
    put(L, sph(0.27, 8, 6), SK, [x, y + 2.9, z]);
    put(L, cone(0.3, 0.55, 8), BR, [x, y + 3.25, z]);
    put(L, new THREE.BoxGeometry(0.34, 0.36, 0.14), 0x1a120c, [x + fx * 0.22, y + 2.72, z + fz * 0.22], [0, rotY, 0]);   // janggut
    for (const ar of [-1, 1]) put(L, cyl(0.11, 0.1, 0.95, 6), SK, [x + sx * ar * 0.55, y + 2.05, z + sz * ar * 0.55]);
    put(L, cyl(0.6, 0.6, 0.12, 14), BR, [x + sx * 0.72 + fx * 0.15, y + 2, z + sz * 0.72 + fz * 0.15], [0, rotY, PI / 2]);   // perisai
    put(L, cyl(0.05, 0.05, 4, 5), 0x4a3422, [x - sx * 0.62 + fx * 0.15, y + 2, z - sz * 0.62 + fz * 0.15]);                  // tombak
    put(L, cone(0.1, 0.45, 5), 0xd8d8d0, [x - sx * 0.62 + fx * 0.15, y + 4.2, z - sz * 0.62 + fz * 0.15]);
  };
  soldier(WR + 6, -5.2, 0x8a1c1c); soldier(WR + 6, 5.2, 0x8a1c1c);
  for (let k = 0; k < 3; k++) for (const e of [-1, 1]) soldier(86 + k * 10, e * 5.4, k % 2 ? 0x8a1c1c : 0x2456b8);
  // REVISI v20: Taman Gantung di tiap teras ziggurat (semak & sulur hijau menjuntai di tepi tingkat)
  {
    const tiers2: [number, number][] = [[84, 24], [64, 20], [46, 16]];
    let y3 = base;
    for (const [w, h] of tiers2) {
      y3 += h;
      for (let k = 0; k < Math.round(16 * Math.max(0.6, detail)); k++) {
        const side = k % 4, u = (r() - 0.5) * w * 0.85;
        const [qx, qz] = side === 0 ? at(w / 2 - 1, u) : side === 1 ? at(-w / 2 + 1, u) : side === 2 ? at(u, w / 2 - 1) : at(u, -w / 2 + 1);
        if (side === 0 && Math.abs(u) < 7) continue;   // jangan menutupi tangga
        put(L, sph(1.3 + r() * 0.8, 7, 5), r() < 0.5 ? 0x2f6a30 : 0x447e36, [qx, y3 + 1, qz], Z, [1.4, 0.7, 1.4]);
        put(L, new THREE.BoxGeometry(0.6, 3 + r() * 3, 0.6), 0x2a5e2a, [qx, y3 - 1.6, qz]);
      }
    }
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
    uniforms: { uBand: { value: band.clone() }, uCore: { value: core.normalize() }, uVis: { value: 1 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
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
        vC = aCol * tw * (0.35 + 0.65*ext) * uVis; gl_PointSize = aSize * (0.4 + 0.6 * uVis); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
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
export function oasisClock(mode: number, nowMs: number, rainOn = false, fogOn = false) {
  const autoH = (nowMs / 60000) % 24;
  const hour = mode === 0 ? 5.45 : mode === 1 ? 12.5 : mode === 2 ? 17.2 : mode === 3 ? 20.6 : mode === 4 ? 0.2 : autoH;
  const deep = hour >= 12 ? sm(20.8, 23.6, hour) : 1 - sm(1.2, 4.2, hour);
  return { hour, rain: rainOn ? 1 : 0, fog: fogOn ? 1 : 0, deep };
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
        float rr = length(vL) / uR;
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
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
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
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/** REVISI v21: SUNGAI EUFRAT — lintasan berkelok mulus dari kaki pegunungan, menyusuri sisi kota Uruk, melengkung
 *  di depan arena (di balik oasis) lalu menghilang ke cakrawala. Titik sampel [x, z, jarak kumulatif]. */
export function riverPath(R: number) {
  const ctl: [number, number][] = [[-0.72, R + 575], [-0.86, R + 400], [-0.62, R + 235], [-0.1, R + 165], [0.55, R + 185], [1.15, R + 260], [1.55, R + 420], [1.75, R + 575]];
  const curve = new THREE.CatmullRomCurve3(ctl.map(([a, d]) => new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d)), false, "centripetal");
  const N = 260, pts: [number, number, number][] = [];
  let acc = 0, px = 0, pz = 0;
  for (let i = 0; i <= N; i++) { const v = curve.getPoint(i / N); if (i) acc += Math.hypot(v.x - px, v.z - pz); pts.push([v.x, v.z, acc]); px = v.x; pz = v.z; }
  return pts;
}
export const RIVER_HALF_W = 16;
/** Tata letak Arena Enkidu (dipakai juga oleh kamera sinematik lobby). */
export function oasisLayout(R: number) {
  const a = Math.atan2(-600, -190) + 0.42, d = R + 360;
  return { cityA: a, cityX: Math.cos(a) * d, cityZ: Math.sin(a) * d, cityD: d, gateD: d - 118 * 1.5, river: riverPath(R),
    ponds: [{ a: 0.55, d: R + 42, r: 30 }, { a: 2.5, d: R + 60, r: 22 }, { a: 4.3, d: R + 38, r: 18 }, { a: 5.5, d: R + 85, r: 26 }] };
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
  // REVISI v20: koridor JALAN PROSESI dari tepi arena ke Gerbang Ishtar diratakan (jalan menempel tanah, tidak melayang)
  const CDX = Math.cos(CITY_A), CDZ = Math.sin(CITY_A), GATE_D = CITY_D - 118 * 1.5;
  const roadY = (d: number) => -0.45 + 1.65 * sm(R + 3, GATE_D - 20, d);
  const roadMask = (x: number, z: number) => {
    const al = x * CDX + z * CDZ, lat = Math.abs(-x * CDZ + z * CDX);
    if (al < R || al > GATE_D + 30) return 0;
    return 1 - sm(10, 24, lat);
  };
  // REVISI v21: SUNGAI EUFRAT — dasar sungai digali ke tanah, tebing landai berpasir basah
  const RIV = riverPath(R), RW = RIVER_HALF_W;
  let rxMin = Infinity, rxMax = -Infinity, rzMin = Infinity, rzMax = -Infinity;
  for (const [x, z] of RIV) { rxMin = Math.min(rxMin, x); rxMax = Math.max(rxMax, x); rzMin = Math.min(rzMin, z); rzMax = Math.max(rzMax, z); }
  const riverDist = (x: number, z: number) => {
    if (x < rxMin - 80 || x > rxMax + 80 || z < rzMin - 80 || z > rzMax + 80) return 1e9;
    let best = 1e18;
    for (let i = 0; i < RIV.length - 1; i++) {
      const [ax, az] = RIV[i]!, [bx, bz] = RIV[i + 1]!, dx = bx - ax, dz = bz - az;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const ex = ax + dx * u - x, ez = az + dz * u - z, q = ex * ex + ez * ez; if (q < best) best = q;
    }
    return Math.sqrt(best);
  };
  const riverMask = (x: number, z: number) => 1 - sm(RW - 2, RW + 34, riverDist(x, z));
  const groundY = (x: number, z: number) => {
    const d = Math.hypot(x, z), pm = pondAt(x, z), base = gh(x, z, d) * (1 - pm) - pm * 0.9, rm = roadMask(x, z);
    const b2 = rm > 0 ? base * (1 - rm) + roadY(x * CDX + z * CDZ) * rm : base;
    const vm = riverMask(x, z);
    return vm > 0 ? b2 * (1 - vm) + -2.6 * vm : b2;
  };
  {
    const seg = Math.round(320 * Math.max(0.7, detail)), rings = Math.round(80 * Math.max(0.7, detail));
    const pos = new Float32Array((rings + 1) * seg * 3), col = new Float32Array((rings + 1) * seg * 3), colD = new Float32Array((rings + 1) * seg * 3), idx: number[] = [];
    // REVISI v20: warna SIANG dipanggang juga (matahari tinggi) → dicampur di GPU sesuai jam
    const dLit = new THREE.Color(0xf4d9a4), dMid = new THREE.Color(0xd9b47a), dDark = new THREE.Color(0xa98352), dWet = new THREE.Color(0x6c7a4c), dNear = new THREE.Color(0xd2ac74), dHaze = new THREE.Color(0xc7c9c8);
    const sunBake = new THREE.Vector3(0.35, 0.8, -0.45).normalize(), td = new THREE.Color();
    // REVISI v4: warna pasir hangat diterangi bulan (bukan ungu); dekat arena = senada lantai pasir arena
    const sandLit = new THREE.Color(0xa48c6a), sandMid = new THREE.Color(0x6f5d49), sandDark = new THREE.Color(0x3a312c), wet = new THREE.Color(0x26302c);
    const sandNear = new THREE.Color(0x7c6b56), hazeC = new THREE.Color(0x2a2f4c);
    const tc = new THREE.Color();
    for (let j = 0; j <= rings; j++) for (let i = 0; i < seg; i++) {
      const a = (i / seg) * TAU, d = R + 3.2 + (OUT - R - 3.2) * Math.pow(j / rings, 1.75);
      const x = Math.cos(a) * d, z = Math.sin(a) * d, y = groundY(x, z), e = 0.8;
      const nx = groundY(x - e, z) - groundY(x + e, z), nz = groundY(x, z - e) - groundY(x, z + e);
      _v.set(nx, 2 * e, nz).normalize();
      const lam = Math.max(0, _v.dot(moonDir)), pm = Math.max(pondAt(x, z), riverMask(x, z) * 0.9);
      const fade = Math.min(1, Math.max(0, d - (R + 260)) / 300);   // jauh = sedikit kebiruan (perspektif udara)
      const near = 1 - Math.min(1, Math.max(0, d - (R + 4)) / 45);   // sambungan mulus dengan lantai arena
      tc.copy(sandDark).lerp(sandMid, Math.min(1, lam * 2.2)).lerp(sandLit, Math.pow(Math.min(1, lam * 1.25), 3) * 0.85);
      tc.lerp(sandNear, near * 0.8).lerp(wet, pm * 0.85).lerp(hazeC, fade * 0.35);
      const o = (j * seg + i) * 3; pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; col[o] = tc.r; col[o + 1] = tc.g; col[o + 2] = tc.b;
      const ls = Math.max(0, _v.dot(sunBake));
      td.copy(dDark).lerp(dMid, Math.min(1, ls * 1.6)).lerp(dLit, Math.pow(Math.min(1, ls * 1.1), 4) * 0.8);
      td.lerp(dNear, near * 0.85).lerp(dWet, pm * 0.8).lerp(dHaze, fade * 0.45);
      colD[o] = td.r; colD[o + 1] = td.g; colD[o + 2] = td.b;
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const i2 = (i + 1) % seg, A = j * seg + i, B = j * seg + i2, C = (j + 1) * seg + i2, D = (j + 1) * seg + i;
      idx.push(A, B, C, A, C, D);   // REVISI v4: urutan sisi diperbaiki → permukaan menghadap ke atas (dulu terbalik & ter-cull = "pasir hilang")
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("colorDay", new THREE.BufferAttribute(colD, 3)); g.setIndex(idx); g.computeVertexNormals();
    // warna sudah berisi pencahayaan → material Basic (ringan) + kabut; REVISI v20: + detail pasir HD & campuran siang/malam
    const gm = new THREE.MeshBasicMaterial({ vertexColors: true }); patchDual(gm, U, { sand: true });
    group.add(new THREE.Mesh(g, gm));
  }
  // ---- pegunungan gurun jauh: 3 lapis siluet (pengganti batu mesa tabung). Warna kabut malam dipanggang langsung
  //      (tanpa kabut scene) → lapis terjauh paling pudar kebiruan, tepi atas tersentuh cahaya bulan.
  {
    const layers = [
      { d: R + 560, h: 16, v: 58, big: 13, c: 0x10132a, top: 0x262b4c, seed: 11, cD: 0x9c7c62, tD: 0xc4a184 },
      { d: R + 660, h: 30, v: 92, big: 9, c: 0x141a36, top: 0x2a3256, seed: 23, cD: 0x9e8c8e, tD: 0xb9a7a4 },
      { d: R + 770, h: 48, v: 130, big: 6, c: 0x19213f, top: 0x2f3a62, seed: 37, cD: 0xa2a6ba, tD: 0xbcc2d2 },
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
        pos.push(x0, -10, z0, x1, -10, z1, x1, h1, z1, x0, -10, z0, x1, h1, z1, x0, h0, z0);
        col.push(cB.r, cB.g, cB.b, cB.r, cB.g, cB.b, tt.r, tt.g, tt.b, cB.r, cB.g, cB.b, tt.r, tt.g, tt.b, tt.r, tt.g, tt.b);
        const sunF = Math.max(0, Math.cos(a0) * 0.6 - Math.sin(a0) * 0.3), dd = dT.clone().lerp(dM, Math.min(0.45, sunF * 0.3 + slope * 0.5));
        colD.push(dB.r, dB.g, dB.b, dB.r, dB.g, dB.b, dd.r, dd.g, dd.b, dB.r, dB.g, dB.b, dd.r, dd.g, dd.b, dd.r, dd.g, dd.b);
      }
      const mg2 = triGeo(pos, col); mg2.setAttribute("colorDay", new THREE.Float32BufferAttribute(colD, 3));
      const mm2 = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }); patchDual(mm2, U, { haze: true });
      group.add(new THREE.Mesh(mg2, mm2));
    }
  }
  // ---- air oasis: memantulkan bulan + kilau riak + jalur pantulan bulan
  // REVISI v20: AIR OASIS HD (shader riak, pantulan langit, kilau matahari/bulan, kaustik, buih & riak hujan)
  const WU = { uT: { value: 0 }, uNight: { value: 1 }, uRain: { value: 0 }, uSky: { value: new THREE.Color(0x0b1238) }, uHor: { value: new THREE.Color(0x1e2a58) },
    uSunDir: { value: moonDir.clone() }, uSunCol: { value: new THREE.Color(0xb8c8ff) }, uFogC: { value: new THREE.Color(0x161c40) }, uFogN: { value: 160 }, uFogF: { value: 900 } };
  const nPalm = (k: number) => Math.round(k * detail);
  for (const p of ponds) {
    const px = Math.cos(p.a) * p.d, pz = Math.sin(p.a) * p.d;
    const w = new THREE.Mesh(new THREE.CircleGeometry(p.r + 6, 96), waterMaterial(p.r + 6, WU)); w.rotation.x = -PI / 2; w.position.set(px, -0.35, pz); w.scale.set(1.25, 1, 1); group.add(w);
    // REVISI v21: cincin kilau "donat" DIHAPUS → air biasa yang jernih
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
  // kurma tunggal & kelompok kecil di padang (bukan di puncak bukit) + semak kering bercabang
  for (let i = 0; i < nPalm(30); i++) {
    const a = r() * TAU, d = R + 18 + r() * 170, x = Math.cos(a) * d, z = Math.sin(a) * d; if (pondAt(x, z) > 0.2 || cityMask(x, z) > 0 || roadMask(x, z) > 0 || riverMask(x, z) > 0.05) continue;
    const grp = r() < 0.4 ? 3 : 1;
    for (let k = 0; k < grp; k++) { const ox = x + (r() - 0.5) * 7, oz = z + (r() - 0.5) * 7; palm(L, ox, groundY(ox, oz) - 0.3, oz, 6 + r() * 6, r, 0.8); }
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
    // alang-alang, kurma & batu di tebing
    const rp: number[] = [], rc: number[] = [], RG = [new THREE.Color(0x2a5a2a), new THREE.Color(0x3a6a2a), new THREE.Color(0x56743a)];
    for (let i = 2; i < RIV.length - 2; i++) {
      const [x, z] = RIV[i]!, [x2, z2] = RIV[i + 1]!; let tx = x2 - x, tz = z2 - z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      for (const sd of [-1, 1]) {
        if (r() < 0.8) for (let c2 = 0; c2 < 3; c2++) {
          const off = RW + 5 + r() * 8, cx2 = x - tz * off * sd + tx * (r() - 0.5) * 6, cz2 = z + tx * off * sd + tz * (r() - 0.5) * 6, cy = groundY(cx2, cz2);
          if (cityMask(cx2, cz2) > 0.5) continue;
          for (let b = 0; b < 5; b++) {
            const ba = r() * TAU, hh = 1 + r() * 1.8, lx = Math.cos(ba) * 0.4, lz = Math.sin(ba) * 0.4, ox = cx2 + (r() - 0.5) * 0.6, oz = cz2 + (r() - 0.5) * 0.6;
            rp.push(ox - 0.06, cy - 0.1, oz, ox + 0.06, cy - 0.1, oz, ox + lx, cy + hh, oz + lz);
            const cc = RG[b % 3]!; rc.push(cc.r * 0.6, cc.g * 0.6, cc.b * 0.6, cc.r * 0.6, cc.g * 0.6, cc.b * 0.6, cc.r * 1.2, cc.g * 1.2, cc.b * 1.2);
          }
        }
        if (i % 5 === 0 && r() < 0.75 * detail + 0.2) {
          const off = RW + 14 + r() * 14, px2 = x - tz * off * sd, pz2 = z + tx * off * sd;
          if (cityMask(px2, pz2) < 0.3 && roadMask(px2, pz2) <= 0) palm(L, px2, groundY(px2, pz2) - 0.3, pz2, 7 + r() * 7, r, detail > 0.6 ? 0.9 : 0.7);
        }
      }
    }
    put(L, triGeo(rp, rc), 0);
    // perahu layar (felucca) hanyut pelan menyusuri arus
    const boats: { m: THREE.Group; u: number; sd: number }[] = [];
    for (let k = 0; k < 5; k++) {
      const b = new THREE.Group(), BL: THREE.BufferGeometry[] = [];
      put(BL, new THREE.BoxGeometry(2.2, 0.8, 7.5), 0x5a3a22, [0, 0.1, 0]);
      put(BL, new THREE.BoxGeometry(1.6, 0.5, 6.4), 0x7a5232, [0, 0.45, 0]);
      put(BL, cone(1.1, 2, 4), 0x5a3a22, [0, 0.1, 4.5], [PI / 2, 0, 0], [1, 1, 0.5]);
      put(BL, cyl(0.09, 0.11, 7.5, 5), 0x3a2a1a, [0, 4.1, 0.6]);
      const sail: number[] = [0, 7.6, 2.8, 0, 1.2, -2.6, 0, 1.4, 2.6], sc: number[] = [];
      for (let q = 0; q < 3; q++) sc.push(0.92, 0.88, 0.78);
      put(BL, triGeo(sail, sc), 0);
      b.add(new THREE.Mesh(merge(BL), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
      group.add(b); boats.push({ m: b, u: 0.12 + k * 0.17, sd: k % 2 ? 1 : -1 });
    }
    anim.push((t) => {
      for (const bt of boats) {
        const f = ((bt.u + t * 0.0016) % 0.9) + 0.05, fi = f * (RIV.length - 1), i0 = Math.floor(fi), w = fi - i0;
        const [ax, az] = RIV[i0]!, [bx, bz] = RIV[i0 + 1]!;
        const x = ax + (bx - ax) * w, z = az + (bz - az) * w, tl = Math.hypot(bx - ax, bz - az) || 1, tx = (bx - ax) / tl, tz = (bz - az) / tl;
        bt.m.position.set(x - tz * 6 * bt.sd, -0.5 + Math.sin(t * 1.3 + bt.u * 20) * 0.08, z + tx * 6 * bt.sd);
        bt.m.rotation.set(Math.sin(t * 0.9 + bt.u * 9) * 0.03, Math.atan2(tx, tz), Math.sin(t * 1.1 + bt.u * 7) * 0.04);
      }
    });
  }
  urukCity(group, groundY, CX, CZ, r, detail, anim);
  // ---- REVISI v20: JALAN PROSESI HD dari tepi arena sampai Gerbang Ishtar — ubin batu bertekstur, bingkai batu kapur,
  //      pita lazuardi, tiang lampu anglo, kurma, patung singa Babilonia & panji berselang-seling, plus perkemahan kafilah.
  {
    const RW = 7.5, d0 = R + 3.2, d1 = GATE_D + 2, N = Math.round(90 * Math.max(0.7, detail));
    const sx = -CDZ, sz = CDX;   // arah samping jalan
    const pos: number[] = [], uv: number[] = [];
    for (let i = 0; i <= N; i++) {
      const d = d0 + (d1 - d0) * (i / N), y = roadY(d) + 0.14;
      for (const sd of [-1, 1]) { pos.push(CDX * d + sx * RW * sd, y, CDZ * d + sz * RW * sd); uv.push(sd < 0 ? 0 : 2, (d - d0) / (RW * 2 / 2)); }
    }
    const idx: number[] = [];
    for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); rg.setIndex(idx); rg.computeVertexNormals();
    const rm = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ map: pavingTexture(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 }));
    group.add(rm);
    const segs = Math.round((d1 - d0) / 6);
    for (let i = 0; i < segs; i++) {
      const d = d0 + (i + 0.5) * ((d1 - d0) / segs), y = roadY(d), ang = -CITY_A + PI / 2;
      for (const sd of [-1, 1]) {
        const ex = CDX * d + sx * (RW + 0.5) * sd, ez = CDZ * d + sz * (RW + 0.5) * sd;
        put(L, new THREE.BoxGeometry(1, 0.55, (d1 - d0) / segs + 0.05), 0xd8c49c, [ex, y + 0.2, ez], [0, ang, 0]);          // bingkai batu kapur
        put(L, new THREE.BoxGeometry(0.35, 0.2, (d1 - d0) / segs + 0.05), 0x2456b8, [ex - sx * sd * 0.55, y + 0.4, ez - sz * sd * 0.55], [0, ang, 0]);   // pita lazuardi
      }
    }
    let k = 0;
    for (let d = d0 + 8; d < d1 - 6; d += 15, k++) {
      const y = roadY(d);
      for (const sd of [-1, 1]) {
        const ox = CDX * d + sx * (RW + 3) * sd, oz = CDZ * d + sz * (RW + 3) * sd;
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
    // perkemahan kafilah di samping jalan: tenda kain bergaris, unta beristirahat, api unggun
    const cd = (d0 + d1) * 0.5, side = 1, cx0 = CDX * cd + sx * 30 * side, cz0 = CDZ * cd + sz * 30 * side;
    const TENT = [0x8a2a22, 0xc8a070, 0x2a3e6a];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4, tx = cx0 + Math.cos(a) * 9, tz = cz0 + Math.sin(a) * 9, ty = groundY(tx, tz);
      put(L, cone(3.4, 3.2, 4), TENT[i % 3]!, [tx, ty + 1.6, tz], [0, a, 0], [1.4, 1, 1]);
      put(L, cyl(0.08, 0.08, 4, 4), 0x4a3422, [tx, ty + 2, tz]);
    }
    for (let i = 0; i < 3; i++) {
      const a = r() * TAU, ux = cx0 + Math.cos(a) * 15, uz = cz0 + Math.sin(a) * 15, uy = groundY(ux, uz), fa = r() * TAU, fxx = Math.cos(fa), fzz = Math.sin(fa);
      put(L, sph(1, 8, 6), 0xb08654, [ux, uy + 0.9, uz], [0, -fa, 0], [1.7, 0.75, 0.9]);         // badan unta (duduk)
      put(L, sph(0.6, 8, 6), 0xa07a4a, [ux, uy + 1.7, uz], Z, [1, 0.9, 1]);                       // punuk
      put(L, cyl(0.2, 0.26, 1.6, 6), 0xb08654, [ux + fxx * 1.7, uy + 1.6, uz + fzz * 1.7], [0, 0, 0]);   // leher
      put(L, sph(0.34, 7, 5), 0xa07a4a, [ux + fxx * 2.05, uy + 2.45, uz + fzz * 2.05], Z, [1.5, 0.8, 0.8]);
    }
    addFire(group, anim, cx0, groundY(cx0, cz0) + 0.2, cz0, 3.2);
    put(L, new THREE.TorusGeometry(1.1, 0.35, 5, 12), 0x5a5048, [cx0, groundY(cx0, cz0) + 0.2, cz0], [PI / 2, 0, 0]);
  }
  group.add(new THREE.Mesh(merge(L), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));

  // ---- langit: REVISI v20 kubah siang–senja–malam + Bima Sakti & bintang (tampak saat malam cerah)
  const SU = { uTop: { value: new THREE.Color(0x02040f) }, uMid: { value: new THREE.Color(0x0b1238) }, uBot: { value: new THREE.Color(0x1e2a58) },
    uSunDir: { value: new THREE.Vector3(0, -1, 0) }, uSunCol: { value: new THREE.Color(0xfff0d0) }, uCloudCol: { value: new THREE.Color(0x1a2040) },
    uSunVis: { value: 0 }, uGold: { value: 0 }, uCloud: { value: 0.2 }, uT: { value: 0 }, uFlash: { value: 0 }, uNight: { value: 1 } };
  group.add(daySkyDome(940, SU));
  const sky = new THREE.Group(); group.add(sky);
  const bandN = new THREE.Vector3(0.55, 0.28, 0.79).normalize();
  const mw = milkyWayDome(960, bandN); sky.add(mw.mesh);
  const stars = starField(930, Math.round(6500 * Math.max(0.6, detail)), r, bandN);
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
  const glows: { m: THREE.SpriteMaterial; c: THREE.Color }[] = [];
  group.traverse((o) => { if (o instanceof THREE.Sprite && o !== moon && o !== sunGlow && !mist.includes(o) && !o.userData["fire"]) glows.push({ m: o.material, c: o.material.color.clone() }); });
  const nightBasic: { m: THREE.MeshBasicMaterial; c: THREE.Color }[] = [];
  group.traverse((o) => { if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial && o.material.vertexColors && o.geometry.getAttribute("colorDay") === undefined) {
    // jendela kota menyala (satu-satunya MeshBasic berwarna-titik tanpa colorDay di grup ini)
    nightBasic.push({ m: o.material, c: o.material.color.clone() });
  } });

  // ---- REVISI v20: TEMA DINAMIS (dibaca world.ts tiap frame): warna langit, kabut, cahaya mengikuti jam & cuaca
  const theme = { ...OASIS_THEME_BASE, fogNear: 160, fogFar: 900, lightDir: moonDir.clone(), hour: 0, rain: 0, fogK: 0 };
  const P = {
    top: new THREE.Color(), mid: new THREE.Color(), bot: new THREE.Color(), fog: new THREE.Color(), cloud: new THREE.Color(), hs: new THREE.Color(), hg: new THREE.Color(), dl: new THREE.Color(), sun: new THREE.Color(),
    hemiInt: 1.15, dlInt: 1.25, near: 160, far: 900, day: 0, night: 1, gold: 0, sunVis: 0, star: 1, rain: 0, fogK: 0, haze: 0, city: 1, tint: new THREE.Color(1, 1, 1), sunDir: new THREE.Vector3(), lightDir: moonDir.clone(),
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
  const target = (mode: number, now: number, rainOn: boolean, fogOn: boolean) => {
    const ck = oasisClock(mode, now, rainOn, fogOn);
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
    const nearN = 160 + (240 - 160) * P.day, farN = 900 + (1150 - 900) * P.day;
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
  let lastT = -1, first = true, flashV = 0, nextFlash = 4, lastCity = -1;
  return { group, theme,
    /** t = waktu scene; cam = posisi kamera (untuk hujan); mode = pilihan waktu (-1 otomatis). */
    update(t: number, cam?: THREE.Vector3, mode = -1, rainOn = false, fogOn = false) {
      const dt = lastT < 0 ? 0.016 : Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
      target(mode, Date.now(), rainOn, fogOn);
      // transisi halus antar waktu/cuaca (± 2 dtk) — tidak ada lompatan warna saat mengganti pilihan
      const k = first ? 1 : 1 - Math.exp(-1.6 * dt); first = false;
      for (const key of [...keys, "sun", "tint"] as const) Q[key].lerp(P[key], k);
      for (const key of ["hemiInt", "dlInt", "near", "far", "day", "night", "gold", "sunVis", "star", "rain", "fogK", "haze", "city"] as const) Q[key] += (P[key] - Q[key]) * k;
      Q.sunDir.lerp(P.sunDir, k).normalize(); Q.lightDir.lerp(P.lightDir, k).normalize();
      for (const f of anim) f(t);
      // langit
      SU.uTop.value.copy(Q.top); SU.uMid.value.copy(Q.mid); SU.uBot.value.copy(Q.bot); SU.uCloudCol.value.copy(Q.cloud); SU.uSunCol.value.copy(Q.sun);
      SU.uSunDir.value.copy(Q.sunDir); SU.uSunVis.value = Q.sunVis; SU.uGold.value = Q.gold * (1 - Q.rain); SU.uCloud.value = 0.22 + 0.78 * Math.max(Q.rain, Q.fogK * 0.6); SU.uT.value = t; SU.uNight.value = Q.night;
      starVis = Q.star; mw.mat.uniforms["uVis"]!.value = Q.star; stars.mat.uniforms["uVis"]!.value = Q.star; stars.pts.visible = mw.mesh.visible = Q.star > 0.01;
      moon.material.opacity = (1 - sm(0.0, 0.22, Q.sunDir.y)) * (1 - Q.rain * 0.9) * (1 - Q.fogK * 0.6); moon.visible = moon.material.opacity > 0.01;
      moonLight.intensity = 0.55 * Q.night * (1 - Q.rain * 0.7);
      sunGlow.position.copy(Q.sunDir).multiplyScalar(820); sunGlow.material.opacity = Q.sunVis * 0.55; sunGlow.material.color.copy(Q.sun); sunGlow.visible = Q.sunVis > 0.01;
      // tanah, gunung, air
      U.uDay.value = Q.day; U.uTint.value.copy(Q.tint); // gunung jauh menyatu ke warna cakrawala (tak jadi siluet gelap saat hujan/kabut); campuran terjadi SETELAH konversi
      // ruang warna di shader → warna kabut dikonversi ke sRGB dulu
      U.uHaze.value.copy(Q.bot).lerp(Q.fog, 0.35).convertLinearToSRGB(); U.uHazeAmt.value = Q.haze; U.uRainK.value = Q.rain;
      WU.uT.value = t; WU.uNight.value = Q.night; WU.uRain.value = Q.rain; WU.uSky.value.copy(Q.top).lerp(Q.mid, 0.4); WU.uHor.value.copy(Q.bot);
      if (Q.sunVis > 0.02) { WU.uSunDir.value.copy(Q.sunDir); WU.uSunCol.value.copy(Q.sun).multiplyScalar(Q.sunVis); }
      else { WU.uSunDir.value.copy(moonDir); WU.uSunCol.value.setHex(0xb8c8ff).multiplyScalar(0.7 * Q.night * (1 - Q.rain)); }
      WU.uFogC.value.copy(Q.fog); WU.uFogN.value = Q.near; WU.uFogF.value = Q.far;
      // cahaya malam: api tetap menyala, jendela & suar kota redup di siang hari
      if (Math.abs(Q.city - lastCity) > 0.004) {
        lastCity = Q.city;
        for (const g of glows) g.m.color.copy(g.c).multiplyScalar(Q.city);
        for (const g of nightBasic) g.m.color.copy(g.c).multiplyScalar(0.25 + 0.75 * (1 - Q.day));
      }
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