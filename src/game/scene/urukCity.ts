// REVISI JELAJAH URUK — KERAJAAN URUK yang bisa dijelajahi (mengikuti gambar referensi): tembok kota bundar bergerigi
// bermenara, GERBANG ISHTAR biru lazuardi berhias banteng & naga emas, jalan raya & pasar, kanal melingkar berjembatan,
// ZIGGURAT agung 3 tingkat (tangga utama + 2 tangga samping, taman gantung, kuil putih & suar api di puncak), ratusan rumah
// bata lumpur beratap datar (tembok atap, balok kayu, tenda atap, guci), ISTANA RAJA GILGAMESH dengan aula singgasana,
// ladang gandum & kebun kurma di luar tembok. Semua posisi dari urukWorld → sama persis dengan tabrakan engine.
// Bangunan statis digabung (sedikit draw call); warga, kereta kuda & penghuni istana ada di urukLife.ts (dibuat saat dekat).
import * as THREE from "three";
import { cone, cyl, glowSprite, sph, type V3 } from "./builders";
import { addFire, merge, palm, put, rng, triGeo } from "./oasisKit";
import * as W from "../urukWorld";
import { createUrukLife, type UrukLife } from "./urukLife";

const PI = Math.PI,
  TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const { CY, CITY_ROT, toWorld } = W;
/** posisi dunia dari koordinat lokal kota */
const P = (f: number, s: number, y: number): V3 => {
  const [x, z] = toWorld(f, s);
  return [x, y, z];
};
/** rotasi Y agar sumbu Z kotak mengarah ke sudut lokal θ (0 = depan kota) */
const yawL = (th: number) => CITY_ROT - th;
const ROT: V3 = [0, CITY_ROT, 0];

export interface UrukCity {
  update(t: number, dt: number, cam: THREE.Vector3 | null): void;
}

export function buildUrukCity(
  group0: THREE.Group,
  anim: ((t: number) => void)[],
  detail: number,
  waterMat: (rad: number) => THREE.Material,
): UrukCity {
  const group = new THREE.Group();
  group.name = "uruk-city";
  group0.add(group);
  const L: THREE.BufferGeometry[] = [];
  const r = rng(40417);
  const LY = W.urukLayout();
  // ---- jendela & pintu menyala (MeshBasic → diredupkan siang hari oleh oasisArena)
  const winP: number[] = [],
    winC: number[] = [];
  const WC = [new THREE.Color(0xffb35a), new THREE.Color(0xffd27a), new THREE.Color(0xff9a40)];
  /** jendela di muka kotak: (f,s) titik tengah muka, normal lokal (nf,ns) */
  const win = (f: number, s: number, y: number, w: number, h: number, nf: number, ns: number, c = WC[Math.floor(r() * 3)]!) => {
    const tf = -ns,
      ts = nf,
      of = f + nf * 0.06,
      os = s + ns * 0.06;
    const A = P(of - tf * w * 0.5, os - ts * w * 0.5, y),
      B = P(of + tf * w * 0.5, os + ts * w * 0.5, y),
      C = P(of + tf * w * 0.5, os + ts * w * 0.5, y + h),
      D = P(of - tf * w * 0.5, os - ts * w * 0.5, y + h);
    winP.push(...A, ...B, ...C, ...A, ...C, ...D);
    for (let k = 0; k < 6; k++) winC.push(c.r, c.g, c.b);
  };
  /** kotak sejajar sumbu kota: lebar ws (arah s), tinggi h, dalam df (arah f), alas di y0 */
  const box = (f: number, s: number, y0: number, ws: number, h: number, df: number, col: number) =>
    put(L, new THREE.BoxGeometry(ws, h, df), col, P(f, s, y0 + h / 2), ROT);
  /** kotak radial: di sudut θ, jari-jari rr; tg = lebar tangensial, rd = tebal radial */
  const rbox = (th: number, rr: number, y0: number, tg: number, h: number, rd: number, col: number) =>
    put(L, new THREE.BoxGeometry(tg, h, rd), col, P(Math.cos(th) * rr, Math.sin(th) * rr, y0 + h / 2), [0, yawL(th), 0]);

  // ================================================================ TANAH KOTA (satu mesh berwarna: alun-alun, jalan, ladang)
  {
    const EXT = 200,
      STEP = detail > 0.7 ? 1.6 : 2.2,
      N = Math.ceil((EXT * 2) / STEP);
    const pos: number[] = [],
      col: number[] = [];
    const cEarth = new THREE.Color(0xb3824c),
      cStreet = new THREE.Color(0xcf9f62),
      cPlaza = new THREE.Color(0xd9aa6c),
      cTile = new THREE.Color(0x2c5aa8),
      cSoil = new THREE.Color(0x5f4a2e),
      cDitch = new THREE.Color(0x2e4e52),
      cGrass = new THREE.Color(0x5a6a34),
      cRoad = new THREE.Color(0xc0955e),
      tmp = new THREE.Color();
    const colorAt = (f: number, s: number) => {
      const rr = Math.hypot(f, s),
        th = Math.atan2(s, f);
      const n = Math.sin(f * 0.37 + s * 0.11) * 0.5 + Math.sin(s * 0.29 - f * 0.17) * 0.5;
      if (rr < W.CANAL.r0) {
        if (Math.abs(rr - 70) < 0.8) return tmp.copy(cTile);
        return tmp.copy(cPlaza).multiplyScalar(0.96 + n * 0.04);
      }
      if (rr < W.WALL_R + 3) {
        let st = false;
        if (rr > W.RING_STREET.r0 && rr < W.RING_STREET.r1) st = true;
        if (f > 0 && Math.abs(s) < 8) st = true;
        for (const a of W.RADIAL) if (Math.cos(th - a) > 0 && Math.abs(rr * Math.sin(th - a)) < 3) st = true;
        if (f > 112 && Math.abs(s) < 24) st = true;
        if (Math.abs(f) < 27 && s < -84 && s > -130) st = true;
        return tmp.copy(st ? cStreet : cEarth).multiplyScalar(0.93 + n * 0.06);
      }
      if (rr < 153) return tmp.copy(cRoad).multiplyScalar(0.95 + n * 0.05);
      // ladang: parit irigasi melingkar + tanah olahan gelap
      for (const dr of [153.5, 166.5, 179.5]) if (Math.abs(rr - dr) < 0.9) return tmp.copy(cDitch);
      if (rr < 193) return tmp.copy(cSoil).lerp(cGrass, 0.3 + n * 0.2);
      return tmp.copy(cEarth).lerp(cGrass, Math.max(0, 0.25 - (rr - 193) * 0.05));
    };
    const lift = (f: number, s: number) => {
      const rr = Math.hypot(f, s);
      return rr < 196 ? CY + 0.06 : -99;
    };
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const f0 = -EXT + i * STEP,
          s0 = -EXT + j * STEP,
          f1 = f0 + STEP,
          s1 = s0 + STEP;
        if (Math.hypot(f0 + STEP / 2, s0 + STEP / 2) > 195) continue;
        const q = [
          [f0, s0],
          [f1, s0],
          [f1, s1],
          [f0, s1],
        ] as const;
        const v = q.map(([f, s]) => P(f, s, lift(f, s)));
        const c = colorAt(f0 + STEP / 2, s0 + STEP / 2);
        pos.push(...v[0]!, ...v[2]!, ...v[1]!, ...v[0]!, ...v[3]!, ...v[2]!);
        for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
      }
    const g = triGeo(pos, col);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    group.add(m);
  }

  // ================================================================ TEMBOK KOTA bermenara & bergerigi
  const inGate = (th: number, pad: number) =>
    W.GATES.some((g) => Math.abs(((th - g.a + PI * 3) % TAU) - PI) * W.WALL_R < g.w + pad);
  {
    const NS = 150,
      segL = (TAU * W.WALL_R) / NS;
    for (let i = 0; i < NS; i++) {
      const th = (i / NS) * TAU;
      if (inGate(th, segL * 0.5)) continue;
      rbox(th, W.WALL_R, CY - 0.5, segL + 0.25, W.WALL_H + 0.5, W.WALL_T, i % 2 ? 0xb48c5e : 0xae875a);
      rbox(th, W.WALL_R + 3.4, CY - 0.5, segL + 0.3, 2.2, 1.2, 0x8e6c48); // kaki tembok
      rbox(th, W.WALL_R + 0.4, CY + W.WALL_H - 3, segL + 0.3, 0.6, W.WALL_T + 0.3, 0x9a7650); // pita bata gelap
      // gerigi (merlon) di tepi luar & pagar rendah di tepi dalam
      for (let k = 0; k < 3; k++) {
        const a2 = th + ((k - 1) / 3) * (segL / W.WALL_R);
        rbox(a2, W.WALL_R + W.WALL_T / 2 - 0.5, CY + W.WALL_H, 1.25, 1.7, 0.9, 0xb89064);
      }
      rbox(th, W.WALL_R - W.WALL_T / 2 + 0.4, CY + W.WALL_H, segL, 0.8, 0.5, 0xa88058);
    }
    // menara tembok
    const NT = 40;
    let torch = 0;
    for (let i = 0; i < NT; i++) {
      const th = (i / NT) * TAU + PI / NT;
      if (inGate(th, 9)) continue;
      const rr = W.WALL_R + 1.2,
        H = W.WALL_H + 6;
      rbox(th, rr, CY - 0.5, 9, H + 0.5, 10, 0xb08758);
      rbox(th, rr, CY + H - 2.2, 9.4, 0.7, 10.4, 0x2456b8); // pita lazuardi
      for (const dt of [-1, 0, 1])
        for (const dr of [-1, 1]) {
          const a2 = th + (dt * 3.4) / rr;
          rbox(a2, rr + dr * 4.3, CY + H, 1.4, 1.9, 1.2, 0xb89064);
        }
      for (const dt of [-1, 1]) rbox(th + (dt * 4.3) / rr, rr, CY + H, 1.2, 1.9, 1.4, 0xb89064);
      // celah panah menyala
      const [ff, ss] = [Math.cos(th) * (rr + 5.05), Math.sin(th) * (rr + 5.05)];
      win(ff, ss, CY + H - 6, 0.5, 1.6, Math.cos(th), Math.sin(th), WC[0]);
      if (i % 4 === 0 && torch < 10) {
        torch++;
        const [x, y, z] = P(Math.cos(th) * (rr + 5.6), Math.sin(th) * (rr + 5.6), CY + H - 3.2);
        put(L, cyl(0.45, 0.22, 0.5, 8), 0xe0b048, [x, y, z]);
        addFire(group, anim, x, y + 0.25, z, 1.7, false);
      }
    }
  }
  // ================================================================ GERBANG ISHTAR (depan) & gerbang belakang
  {
    const G = W.GATES[0]!,
      F0 = W.WALL_R,
      LAP = 0x1d4aa8,
      LAP2 = 0x163a8a,
      GLD = 0xe8bc58,
      WHT = 0xf0e6c8;
    for (const sd of [-1, 1]) {
      const sc = sd * (G.w + 5);
      box(F0, sc, CY - 0.5, 12, 27, 12, LAP);
      box(F0, sc, CY - 0.5, 12.6, 1.6, 12.6, 0x8a6c48); // alas
      for (const hy of [5.2, 10.6, 16, 21.4]) box(F0, sc, CY + hy, 12.3, 0.45, 12.3, GLD);
      // relief banteng (emas) & naga mušḫuššu (putih-emas) berderet di muka depan & dalam
      for (const face of [1, -1])
        for (let row = 0; row < 3; row++)
          for (let k = 0; k < 3; k++) {
            const sOff = sc + (k - 1) * 3.6,
              y = CY + 7 + row * 5.4,
              f = F0 + face * 6.08;
            const c = row % 2 ? WHT : GLD;
            put(L, new THREE.BoxGeometry(2.3, 1.1, 0.16), c, P(f, sOff, y), ROT); // badan
            put(L, new THREE.BoxGeometry(0.5, 0.7, 0.16), c, P(f, sOff + 1.3, y + 0.55), ROT); // kepala
            for (const lg of [-0.8, 0.8]) put(L, new THREE.BoxGeometry(0.22, 0.75, 0.16), c, P(f, sOff + lg, y - 0.85), ROT);
            if (row % 2 === 0) put(L, new THREE.BoxGeometry(0.15, 0.5, 0.16), c, P(f, sOff + 1.55, y + 1.05), [0, CITY_ROT, 0.5]); // tanduk
            else put(L, new THREE.BoxGeometry(0.9, 0.18, 0.16), c, P(f, sOff - 1.5, y + 0.35), [0, CITY_ROT, 0.6]); // ekor naga
          }
      // gerigi bertingkat khas Babilonia
      for (let k = 0; k < 5; k++) {
        const s2 = sc + (k - 2) * 2.4;
        for (const ff of [F0 + 5.4, F0 - 5.4]) {
          box(ff, s2, CY + 26.5, 1.4, 1.2, 1.2, WHT);
          box(ff, s2, CY + 27.7, 0.8, 0.8, 0.8, WHT);
        }
      }
      // obor gerbang
      const [x, y, z] = P(F0 + 7.2, sd * (G.w + 1.2), CY + 6.4);
      put(L, new THREE.BoxGeometry(0.6, 0.6, 0.6), 0x5a4024, [x, y - 0.6, z], ROT);
      put(L, cyl(0.6, 0.3, 0.55, 10), GLD, [x, y, z]);
      addFire(group, anim, x, y + 0.3, z, 2.4);
    }
    // lengkung & ambang atas gerbang
    box(F0, 0, CY + 15.5, G.w * 2 + 0.2, 11, 11, LAP2);
    for (const hy of [16, 21.4]) box(F0, 0, CY + hy, G.w * 2 + 0.4, 0.45, 11.4, GLD);
    for (const ff of [F0 + 5.55, F0 - 5.55]) {
      put(L, new THREE.TorusGeometry(G.w, 0.55, 6, 28, PI), GLD, P(ff, 0, CY + 9.2), ROT);
      for (const sd of [-1, 1]) box(ff, sd * G.w, CY, 0.9, 9.2, 0.9, GLD);
      // rosette lazuardi-putih di atas lengkung
      for (let k = -3; k <= 3; k++) put(L, new THREE.BoxGeometry(0.8, 0.8, 0.15), k % 2 ? WHT : GLD, P(ff + Math.sign(ff - F0) * 0.08, k * 1.6, CY + 18.8), [0, CITY_ROT, PI / 4]);
    }
    for (let k = 0; k < 6; k++) {
      const s2 = (k - 2.5) * 2.2;
      for (const ff of [F0 + 5.4, F0 - 5.4]) box(ff, s2, CY + 26.5, 1.3, 1.1, 1.1, WHT);
    }
    // gerbang belakang (bata lumpur, pita lazuardi)
    for (const g of W.GATES) {
      if (g.main) continue;
      const ca = Math.cos(g.a),
        sa = Math.sin(g.a);
      for (const sd of [-1, 1]) {
        const off = g.w + 3.5,
          fc = ca * W.WALL_R - sa * off * sd,
          sc = sa * W.WALL_R + ca * off * sd;
        put(L, new THREE.BoxGeometry(9, 22, 9), 0xb08758, P(fc, sc, CY + 10.5), [0, yawL(g.a), 0]);
        put(L, new THREE.BoxGeometry(9.4, 0.8, 9.4), 0x2456b8, P(fc, sc, CY + 18), [0, yawL(g.a), 0]);
      }
      rbox(g.a, W.WALL_R, CY + 12, g.w * 2 + 1, 6, 8, 0xa88058);
      rbox(g.a, W.WALL_R + 4.05, CY + 13, g.w * 2 - 1, 1, 0.2, 0x2456b8);
    }
  }
  // ================================================================ KANAL MELINGKAR + KANAL CABANG + JEMBATAN
  {
    const pos: number[] = [];
    const ring = new THREE.RingGeometry(W.CANAL.r0, W.CANAL.r1, 192, 1);
    const rp = ring.getAttribute("position") as THREE.BufferAttribute;
    const idx = ring.getIndex()!;
    for (let i = 0; i < idx.count; i++) {
      const k = idx.getX(i);
      pos.push(rp.getX(k), rp.getY(k), 0);
    }
    ring.dispose();
    for (const a of W.CANAL.spokes) {
      const c = Math.cos(a),
        sn = Math.sin(a),
        w = W.CANAL.spokeW;
      const q = (rr: number, lat: number): [number, number, number] => {
        const f = c * rr - sn * lat,
          s = sn * rr + c * lat;
        return [f, s, 0];
      };
      const A = q(W.CANAL.r1 - 0.5, -w),
        B = q(W.CANAL.spokeTo, -w),
        C = q(W.CANAL.spokeTo, w),
        D = q(W.CANAL.r1 - 0.5, w);
      pos.push(...A, ...B, ...C, ...A, ...C, ...D);
    }
    // lokal (f,s) → dunia: mesh diputar sesuai sumbu kota
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const wm = new THREE.Mesh(g, waterMat(W.CANAL.r1 + 8));
    // vertex (f,s,0) → putar: X lokal = f, Y lokal = s; tegakkan ke bidang XZ lalu putar ke arah kota
    const holder = new THREE.Group();
    holder.position.set(W.CX, CY + 0.2, W.CZ);
    holder.rotation.y = -Math.atan2(W.FZ, W.FX);
    wm.rotation.x = PI / 2;
    holder.add(wm);
    group.add(holder);
    // tebing batu kanal (pagar rendah dalam & luar)
    for (const rr of [W.CANAL.r0, W.CANAL.r1]) {
      const NS = 120;
      for (let i = 0; i < NS; i++) {
        const th = (i / NS) * TAU;
        const bridge = W.RING_BRIDGES.some((a) => Math.abs(((th - a + PI * 3) % TAU) - PI) * rr < W.CANAL.bridgeW + 0.5);
        const spoke = rr === W.CANAL.r1 && W.CANAL.spokes.some((a) => Math.abs(((th - a + PI * 3) % TAU) - PI) * rr < W.CANAL.spokeW);
        if (bridge || spoke) continue;
        rbox(th, rr + (rr === W.CANAL.r0 ? -0.35 : 0.35), CY - 0.4, (TAU * rr) / NS + 0.1, 1.05, 0.7, 0xc2a57c);
        if (i % 2 === 0) rbox(th, rr + (rr === W.CANAL.r0 ? -0.35 : 0.35), CY + 0.65, 0.5, 0.2, 0.8, 0x2456b8);
      }
    }
    for (const a of W.CANAL.spokes)
      for (const sd of [-1, 1]) {
        const L0 = W.CANAL.r1,
          L1 = W.CANAL.spokeTo;
        for (let rr = L0; rr < L1; rr += 4) {
          if (Math.abs(rr + 2 - W.SPOKE_BRIDGE_R) < 4.8) continue;
          const c = Math.cos(a),
            sn = Math.sin(a),
            lat = sd * (W.CANAL.spokeW + 0.35);
          put(L, new THREE.BoxGeometry(0.7, 1.05, 4.05), 0xc2a57c, P(c * (rr + 2) - sn * lat, sn * (rr + 2) + c * lat, CY - 0.4 + 0.525), [0, yawL(a), 0]);
        }
      }
    // jembatan kanal melingkar: geladak batu berpagar lazuardi-emas, tiang lampu di ujung
    for (const a of W.RING_BRIDGES) {
      const mid = (W.CANAL.r0 + W.CANAL.r1) / 2;
      rbox(a, mid, CY - 0.3, W.CANAL.bridgeW * 2, 1.05, W.CANAL.r1 - W.CANAL.r0 + 4, 0xd2bc94);
      rbox(a, mid, CY - 0.6, W.CANAL.bridgeW * 2 - 2, 0.6, W.CANAL.r1 - W.CANAL.r0 - 1, 0x8a7050);
      for (const sd of [-1, 1]) {
        const t2 = a + (sd * (W.CANAL.bridgeW - 0.3)) / mid;
        rbox(t2, mid, CY + 0.75, 0.5, 0.9, W.CANAL.r1 - W.CANAL.r0 + 3, 0x2456b8);
        rbox(t2, mid, CY + 1.62, 0.6, 0.14, W.CANAL.r1 - W.CANAL.r0 + 3.2, 0xe0b048);
      }
      if (a === 0 || a === PI)
        for (const sd of [-1, 1])
          for (const rr of [W.CANAL.r0 - 1.8, W.CANAL.r1 + 1.8]) {
            const t2 = a + (sd * (W.CANAL.bridgeW - 0.3)) / rr,
              [x, y, z] = P(Math.cos(t2) * rr, Math.sin(t2) * rr, CY);
            put(L, cyl(0.2, 0.26, 2.6, 8), 0x8a6c48, [x, y + 1.3, z]);
            put(L, cyl(0.45, 0.22, 0.4, 8), 0xe0b048, [x, y + 2.75, z]);
            if (a === 0) addFire(group, anim, x, y + 2.95, z, 1.3, false);
          }
    }
    for (const a of W.CANAL.spokes) {
      const c = Math.cos(a),
        sn = Math.sin(a),
        R0 = W.SPOKE_BRIDGE_R;
      put(L, new THREE.BoxGeometry(W.CANAL.spokeW * 2 + 3, 1.05, 9), 0xd2bc94, P(c * R0, sn * R0, CY - 0.3 + 0.525), [0, yawL(a), 0]);
      for (const sd of [-1, 1]) put(L, new THREE.BoxGeometry(W.CANAL.spokeW * 2 + 3, 0.7, 0.4), 0x2456b8, P(c * (R0 + sd * 4.4), sn * (R0 + sd * 4.4), CY + 1.1), [0, yawL(a), 0]);
    }
  }
  // ================================================================ ZIGGURAT AGUNG
  {
    const Zg = W.ZIG,
      TC = [0xa07a50, 0xae8758, 0xbc9668];
    let prev = 0;
    Zg.tiers.forEach((t, i) => {
      const y0 = i ? CY + prev : CY - 0.5;
      box(0, 0, CY - 0.5, t.half * 2, t.top + 0.5, t.half * 2, TC[i]!);
      // pilaster bergerigi khas Sumeria di keempat sisi
      const n = Math.floor((t.half * 2) / 3.2);
      for (let k = 0; k <= n; k++) {
        const u = -t.half + (k * t.half * 2) / n;
        for (const sd of [-1, 1]) {
          if (!(sd > 0 && Math.abs(u) < Zg.stair.w + 1)) box(sd * (t.half + 0.25), u, y0, 1.1, t.top - prev, 0.5, 0x8e6a44);
          box(u, sd * (t.half + 0.25), y0, 0.5, t.top - prev, 1.1, 0x8e6a44);
        }
      }
      // tepi atas: pita lazuardi + mahkota emas tipis
      box(0, 0, CY + t.top - 1.6, t.half * 2 + 0.4, 1.2, t.half * 2 + 0.4, i === 2 ? 0x2456b8 : 0x8a6a44);
      box(0, 0, CY + t.top - 0.1, t.half * 2 + 0.6, 0.35, t.half * 2 + 0.6, 0xe0b048);
      // taman gantung: semak & sulur menjuntai di tepi teras
      const nB = Math.round((10 + t.half) * Math.max(0.6, detail));
      for (let k = 0; k < nB; k++) {
        const side = k % 4,
          u = (r() - 0.5) * t.half * 1.8;
        const [f, s] = side === 0 ? [t.half - 1.2, u] : side === 1 ? [-t.half + 1.2, u] : side === 2 ? [u, t.half - 1.2] : [u, -t.half + 1.2];
        if (side === 0 && Math.abs(u) < Zg.stair.w + 2) continue;
        if (i === 0 && side === 0 && Math.abs(u) > Zg.side.s1 - 2) continue;
        put(L, sph(1.1 + r() * 0.8, 7, 5), r() < 0.5 ? 0x2f6a30 : 0x447e36, P(f, s, CY + t.top + 0.7), Z, [1.4, 0.7, 1.4]);
        const [nf, ns] = side === 0 ? [1, 0] : side === 1 ? [-1, 0] : side === 2 ? [0, 1] : [0, -1];
        const vl = 2.5 + r() * 4;
        put(L, new THREE.BoxGeometry(0.5, vl, 0.5), 0x2a5e2a, P(f + nf * 1.6, s + ns * 1.6, CY + t.top - vl / 2), ROT);
      }
      prev = t.top;
    });
    // tangga utama: anak tangga pejal dari alun-alun ke puncak tingkat 3
    const S = Zg.stair,
      NST = 48;
    for (let k = 0; k < NST; k++) {
      const f1 = S.f0 - (k * (S.f0 - S.f1)) / NST,
        f2 = S.f0 - ((k + 1) * (S.f0 - S.f1)) / NST,
        top = (S.top * (k + 1)) / NST;
      box((f1 + f2) / 2, 0, CY - 0.4, S.w * 2, top + 0.4, f1 - f2 + 0.02, k % 2 ? 0xd8c098 : 0xc8ae84);
      if (k % 2 === 0) for (const sd of [-1, 1]) box((f1 + f2) / 2, sd * (S.w + 0.45), CY - 0.4, 0.9, top + 1.3, (f1 - f2) * 2 + 0.05, 0x9a7650);
    }
    // tangga samping di muka tingkat 1
    const SS = Zg.side,
      NSS = 23;
    for (const sd of [-1, 1])
      for (let k = 0; k < NSS; k++) {
        const s1 = SS.s0 - (k * (SS.s0 - SS.s1)) / NSS,
          s2 = SS.s0 - ((k + 1) * (SS.s0 - SS.s1)) / NSS,
          top = (SS.top * (k + 1)) / NSS;
        box((SS.f0 + SS.f1) / 2, (sd * (s1 + s2)) / 2, CY - 0.4, s1 - s2 + 0.02, top + 0.4, SS.f1 - SS.f0, k % 2 ? 0xd8c098 : 0xc8ae84);
        if (k % 2 === 0) box(SS.f1 + 0.4, (sd * (s1 + s2)) / 2, CY - 0.4, (s1 - s2) * 2, top + 1.2, 0.8, 0x9a7650);
      }
    // kuil putih di puncak (pintu bercahaya, tanduk emas), anglo api di sudut teras teratas
    const T = Zg.tiers[2]!.top,
      SH = Zg.shrine;
    box(0, 0, CY + T, SH.half * 2, SH.top - T, SH.half * 2, 0xeae2cc);
    box(0, 0, CY + SH.top - 2, SH.half * 2 + 0.5, 1, SH.half * 2 + 0.5, 0x2456b8);
    box(0, 0, CY + SH.top - 0.4, SH.half * 2 + 1, 0.6, SH.half * 2 + 1, 0xe0b048);
    for (let k = -2; k <= 2; k++) for (const ff of [SH.half + 0.1, -SH.half - 0.1]) box(ff, k * 2.6, CY + SH.top + 0.2, 1.2, 1.4, 0.8, 0xeae2cc);
    win(SH.half + 0.05, 0, CY + T, 3, 5.2, 1, 0, new THREE.Color(0xffc870));
    for (const sd of [-1, 1]) win(SH.half + 0.05, sd * 4.2, CY + T + 3.4, 1, 1.8, 1, 0);
    for (const sd of [-1, 1]) put(L, cone(0.35, 3.2, 6), 0xf0c050, P(0, sd * 2.2, CY + SH.top + 2), [0, 0, sd * 0.5]);
    {
      const [x, y, z] = P(0, 0, CY + SH.top + 0.2);
      put(L, cyl(1.6, 0.9, 1.2, 12), 0xe0b048, [x, y + 0.6, z]);
      addFire(group, anim, x, y + 1.2, z, 6.5);
      const beacon = glowSprite(0xffa040, 1, 0.5);
      beacon.position.set(x, y + 5, z);
      beacon.scale.set(30, 30, 1);
      group.add(beacon);
      anim.push((t) => {
        beacon.material.opacity = 0.32 + Math.sin(t * 1.7) * 0.08;
      });
    }
    for (const sf of [-1, 1])
      for (const ss of [-1, 1]) {
        const h2 = Zg.tiers[2]!.half - 1.5,
          [x, y, z] = P(sf * h2, ss * h2, CY + T);
        put(L, cyl(0.25, 0.3, 1.8, 8), 0x6a5034, [x, y + 0.9, z]);
        put(L, cyl(0.8, 0.4, 0.6, 10), 0xe0b048, [x, y + 2, z]);
        addFire(group, anim, x, y + 2.3, z, 2.2);
      }
  }
  // ================================================================ ALUN-ALUN: kurma, anglo, kios pasar
  {
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU + 0.15;
      if (W.RING_BRIDGES.some((b) => Math.abs(((a - b + PI * 3) % TAU) - PI) < 0.16)) continue;
      const [x, , z] = P(Math.cos(a) * 71.5, Math.sin(a) * 71.5, 0);
      palm(L, x, CY - 0.2, z, 7 + r() * 5, r, detail > 0.7 ? 0.85 : 0.65);
    }
    for (const a of [0.2, -0.2, 2.2, -2.2]) {
      const [x, y, z] = P(Math.cos(a) * 66, Math.sin(a) * 66, CY);
      put(L, new THREE.BoxGeometry(1.4, 1.2, 1.4), 0x8a6c48, [x, y + 0.6, z], ROT);
      put(L, cyl(1, 0.5, 0.7, 10), 0xe0b048, [x, y + 1.55, z]);
      addFire(group, anim, x, y + 1.9, z, 2.6);
    }
    const CLOTH = [0x9a2a22, 0x2a4a8a, 0xd8b060, 0x3a6a3a];
    for (const st of LY.stalls) {
      const c = Math.cos(st.yaw),
        sn = Math.sin(st.yaw);
      const at = (u: number, v: number, y: number) => P(st.f + c * u - sn * v, st.s + sn * u + c * v, y);
      for (const [u, v] of [
        [-1.3, -1.3],
        [-1.3, 1.3],
        [1.3, -1.3],
        [1.3, 1.3],
      ] as const)
        put(L, cyl(0.07, 0.08, 2.7, 5), 0x5a3e24, at(u, v, CY + 1.35));
      put(L, new THREE.BoxGeometry(3.1, 0.12, 3.2), CLOTH[st.c]!, at(0, 0, CY + 2.75), [0, yawL(st.yaw), 0.0]);
      put(L, new THREE.BoxGeometry(3.15, 0.5, 0.06), CLOTH[(st.c + 2) % 4]!, at(1.62, 0, CY + 2.5), [0, yawL(st.yaw), 0]);
      put(L, new THREE.BoxGeometry(2.6, 0.9, 1.1), 0x7a5a38, at(0.9, 0, CY + 0.45), [0, yawL(st.yaw), 0]);
      for (let k = 0; k < 7; k++) {
        const kind = (k + st.c) % 3;
        const pp = at(0.9 + (r() - 0.5) * 0.7, (k - 3) * 0.36, CY + 1.02);
        if (kind === 0) put(L, sph(0.17, 6, 5), r() < 0.5 ? 0xc0602a : 0x8a2a1a, pp);
        else if (kind === 1) put(L, cyl(0.14, 0.18, 0.4, 7), 0xb07040, [pp[0], pp[1] + 0.12, pp[2]]);
        else put(L, sph(0.2, 6, 5), 0xd8c070, pp, Z, [1, 0.6, 1]);
      }
    }
    // patung singa & panji di jalan raya (gerbang → alun-alun), lampu anglo
    for (let f = 92; f < 136; f += 11)
      for (const sd of [-1, 1]) {
        const [x, y, z] = P(f, sd * 9.2, CY);
        if (Math.round((f - 92) / 11) % 2 === 0) {
          put(L, new THREE.BoxGeometry(1.6, 1, 3.4), 0x2456b8, [x, y + 0.5, z], ROT);
          put(L, new THREE.BoxGeometry(1.1, 1.1, 2.4), 0xdcb866, [x, y + 1.55, z], ROT);
          const [hx, , hz] = P(f + 1.4, sd * 9.2, 0);
          put(L, sph(0.75, 8, 6), 0xc89a48, [hx, y + 2.3, hz]);
          put(L, sph(0.45, 8, 6), 0xdcb866, [hx + W.FX * 0.6, y + 2.2, hz + W.FZ * 0.6]);
        } else {
          put(L, cyl(0.12, 0.14, 7, 6), 0x4a3422, [x, y + 3.5, z]);
          put(L, new THREE.BoxGeometry(0.08, 2.8, 1.5), sd > 0 ? 0x2456b8 : 0x9a1e1e, [x + W.FX * 0.8, y + 5.2, z + W.FZ * 0.8], [0, CITY_ROT + PI / 2, 0]);
          put(L, cyl(0.5, 0.25, 0.45, 8), 0xe0b048, [x, y + 7.2, z]);
          addFire(group, anim, x, y + 7.45, z, 1.6, false);
        }
      }
  }
  // ================================================================ RUMAH BATA LUMPUR
  {
    const HC = [0xb8956a, 0xa88458, 0xc4a37a, 0x9c7a52, 0xb08a60];
    for (const h of LY.houses) {
      const c = HC[h.c]!,
        top = CY + h.h;
      box(h.f, h.s, CY - 0.3, h.w, h.h + 0.3, h.d, c);
      // tembok atap (parapet)
      const dk = new THREE.Color(c).multiplyScalar(0.82).getHex();
      box(h.f + h.d / 2 - 0.15, h.s, top, h.w, 0.55, 0.3, dk);
      box(h.f - h.d / 2 + 0.15, h.s, top, h.w, 0.55, 0.3, dk);
      box(h.f, h.s + h.w / 2 - 0.15, top, 0.3, 0.55, h.d, dk);
      box(h.f, h.s - h.w / 2 + 0.15, top, 0.3, 0.55, h.d, dk);
      // pintu & jendela menghadap jalan (muka yang paling dekat ke pusat/jalan melingkar)
      const rr = Math.hypot(h.f, h.s),
        nf0 = -h.f / rr,
        ns0 = -h.s / rr;
      const useF = Math.abs(nf0) > Math.abs(ns0),
        nf = useF ? Math.sign(nf0) : 0,
        ns = useF ? 0 : Math.sign(ns0);
      const ff = h.f + nf * (h.d / 2),
        ss = h.s + ns * (h.w / 2);
      box(ff + nf * 0.05, ss + ns * 0.05, CY, useF ? 1.1 : 0.12, 2.1, useF ? 0.12 : 1.1, 0x2a1c12);
      if (r() < 0.55) win(ff, ss, CY + 0.05, 1.0, 1.9, nf, ns, WC[2]);
      const nW = h.h > 5.5 ? 2 : 1;
      for (let k = 0; k < nW; k++) {
        const off = nW === 2 ? (k ? 1.3 : -1.3) : 1.3;
        if (r() < 0.7) win(ff + (useF ? 0 : off), ss + (useF ? off : 0), CY + h.h - 2.2, 0.55, 0.8, nf, ns);
      }
      // ujung balok kayu menonjol di bawah atap
      for (let k = -2; k <= 2; k++) box(ff + nf * 0.25 + (useF ? 0 : k * 1.2), ss + ns * 0.25 + (useF ? k * 1.2 : 0), top - 0.7, useF ? 0.2 : 0.5, 0.2, useF ? 0.5 : 0.2, 0x5a3e24);
      // lantai atas
      if (h.up > 0) {
        const uf = h.f - nf * h.d * 0.2,
          us = h.s - ns * h.w * 0.2;
        box(uf, us, top, h.w * 0.5, h.up, h.d * 0.5, c);
        win(uf + nf * h.d * 0.25, us + ns * h.w * 0.25, top + h.up * 0.35, 0.5, 0.7, nf, ns);
      } else {
        const q = r();
        if (q < 0.35) {
          // tenda atap dari kain
          for (const [u, v] of [
            [-1, -1],
            [-1, 1],
            [1, -1],
            [1, 1],
          ] as const)
            box(h.f + u * h.d * 0.25, h.s + v * h.w * 0.25, top, 0.12, 1.9, 0.12, 0x5a3e24);
          box(h.f, h.s, top + 1.9, h.w * 0.6, 0.08, h.d * 0.6, [0x9a2a22, 0xd8c8a0, 0x2a4a8a][Math.floor(r() * 3)]!);
        } else if (q < 0.6) {
          for (let k = 0; k < 2; k++) {
            const [x, y, z] = P(h.f + (r() - 0.5) * h.d * 0.6, h.s + (r() - 0.5) * h.w * 0.6, top);
            put(L, cyl(0.25, 0.32, 0.8, 7), 0xa0603a, [x, y + 0.4, z]);
          }
        }
      }
    }
  }
  // ================================================================ ISTANA RAJA GILGAMESH (aula singgasana)
  let roof: THREE.Mesh | null = null;
  {
    const PL = W.PALACE,
      WALL = 0xd6c09a,
      WALL2 = 0xc2a47a,
      LAP = 0x2456b8,
      GLD = 0xe8bc58,
      FL = CY + PL.floor;
    const cf = (PL.f0 + PL.f1) / 2,
      cs = (PL.s0 + PL.s1) / 2,
      WF = PL.f1 - PL.f0,
      WS = PL.s1 - PL.s0;
    // lantai ubin papan catur + permadani merah
    box(cf, cs, CY - 0.3, WS + 2, PL.floor + 0.3, WF + 2, 0xd8c49c);
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 13; j++)
        if ((i + j) % 2 === 0) box(PL.f0 + 1.1 + i * 2, PL.s0 + 1.7 + j * 2, FL, 2, 0.03, 2, 0xb8a27c);
    box(0, (PL.s1 - 1 + PL.dais.s[0]!) / 2, FL + 0.03, Math.abs(PL.s1 - 1 - PL.dais.s[0]!), 0.04, 4, 0x8a1c1c);
    box(0, (PL.s1 - 1 + PL.dais.s[0]!) / 2, FL + 0.035, Math.abs(PL.s1 - 1 - PL.dais.s[0]!), 0.04, 4.6, 0xe0b048);
    box(0, (PL.s1 - 1 + PL.dais.s[0]!) / 2, FL + 0.04, Math.abs(PL.s1 - 1 - PL.dais.s[0]!) + 0.1, 0.04, 3.4, 0x9a1c1c);
    // undakan singgasana (marmer)
    PL.dais.s.forEach((ds, i) => {
      const s0 = PL.s0 + PL.wall;
      box(0, (ds + s0) / 2, FL, ds - s0, 0.4 * (i + 1), PL.dais.f * 2 - i * 1.2, i % 2 ? 0xeee6d2 : 0xdcd2bc);
      box(0, ds - 0.05, FL + 0.4 * (i + 1) - 0.06, 0.12, 0.08, PL.dais.f * 2 - i * 1.2, GLD);
    });
    // dinding (luar & dalam), pita lazuardi & emas
    const wall = (f0: number, f1: number, s0: number, s1: number) => {
      box((f0 + f1) / 2, (s0 + s1) / 2, CY - 0.3, s1 - s0, PL.h + 0.3, f1 - f0, WALL);
      box((f0 + f1) / 2, (s0 + s1) / 2, CY + PL.h - 2.6, s1 - s0 + 0.3, 1.3, f1 - f0 + 0.3, LAP);
      box((f0 + f1) / 2, (s0 + s1) / 2, CY + PL.h - 1.2, s1 - s0 + 0.4, 0.3, f1 - f0 + 0.4, GLD);
      box((f0 + f1) / 2, (s0 + s1) / 2, CY + 2.2, s1 - s0 + 0.2, 0.3, f1 - f0 + 0.2, GLD);
    };
    wall(PL.f0, PL.f1, PL.s0, PL.s0 + PL.wall);
    wall(PL.f0, PL.f0 + PL.wall, PL.s0, PL.s1);
    wall(PL.f1 - PL.wall, PL.f1, PL.s0, PL.s1);
    wall(PL.f0, -PL.door, PL.s1 - PL.wall, PL.s1);
    wall(PL.door, PL.f1, PL.s1 - PL.wall, PL.s1);
    box(0, PL.s1 - PL.wall / 2, CY + 8, PL.wall, PL.h - 8, PL.door * 2, WALL2); // ambang atas pintu
    for (const sd of [-1, 1]) box(sd * (PL.door + 0.3), PL.s1 - PL.wall / 2, CY, PL.wall + 0.4, 8, 0.6, GLD); // kusen emas
    box(0, PL.s1 - PL.wall / 2, CY + 7.7, PL.wall + 0.4, 0.6, PL.door * 2 + 1.2, GLD);
    // relief banteng bersayap emas di dinding dalam kiri-kanan + jendela tinggi bercahaya
    for (const sd of [-1, 1])
      for (let k = 0; k < 4; k++) {
        const s = PL.s1 - 5 - k * 5.5,
          f = sd * (PL.f1 - PL.wall - 0.06);
        box(f, s, CY + 3.6, 2.4, 1.4, 0.1, GLD);
        box(f, s + 0.9, CY + 4.9, 1.2, 0.9, 0.1, GLD);
        win(f, s, CY + 6.6, 1.1, 2, -sd, 0, new THREE.Color(0xffd890));
        win(sd * (PL.f1 + 0.06), s, CY + 6.6, 1.1, 2, sd, 0, new THREE.Color(0xffc060));
      }
    // tiang kayu cedar berkepala emas
    for (const [f, s] of PL.cols) {
      const [x, , z] = P(f, s, 0);
      put(L, cyl(0.75, 0.85, PL.h - 0.6, 14), 0x8a5a32, [x, FL + (PL.h - 0.6) / 2, z]);
      put(L, cyl(1.05, 0.8, 0.7, 14), GLD, [x, CY + PL.h - 0.6, z]);
      put(L, cyl(0.95, 1.05, 0.5, 14), GLD, [x, FL + 0.25, z]);
      for (const hy of [3, 6]) put(L, new THREE.TorusGeometry(0.8, 0.08, 4, 16), GLD, [x, FL + hy, z], [PI / 2, 0, 0]);
    }
    // cakram matahari "Gerbang Babilonia" emas di dinding belakang singgasana
    {
      const [x, , z] = P(0, PL.s0 + PL.wall + 0.15, 0);
      put(L, new THREE.TorusGeometry(3.4, 0.22, 6, 40), GLD, [x, CY + 7, z], [0, CITY_ROT + PI / 2, 0]);
      put(L, new THREE.TorusGeometry(2.2, 0.14, 6, 32), GLD, [x, CY + 7, z], [0, CITY_ROT + PI / 2, 0]);
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * TAU;
        put(L, sph(0.22, 6, 5), GLD, P(Math.cos(a) * 2.8, PL.s0 + PL.wall + 0.2, CY + 7 + Math.sin(a) * 2.8));
      }
      put(L, sph(1.1, 12, 8), 0xffd870, P(0, PL.s0 + PL.wall + 0.2, CY + 7), Z, [1, 1, 0.25]);
      box(0, PL.s0 + PL.wall + 0.12, FL + 1.2, 0.1, 5, 9, 0x6a141c); // tirai merah di belakang singgasana
    }
    // singa emas di sisi undakan
    for (const sd of [-1, 1]) {
      const [x, , z] = P(sd * 6, PL.dais.s[0]! + 0.8, 0);
      put(L, new THREE.BoxGeometry(0.8, 0.8, 1.6), 0xd8a840, [x, FL + 0.6, z], ROT);
      put(L, sph(0.42, 8, 6), 0xc89030, [x + W.SX * 0, FL + 1.3, z + 0], Z);
      put(L, new THREE.BoxGeometry(1, 0.4, 1.8), 0xeee6d2, [x, FL + 0.2, z], ROT);
    }
    // anglo api di aula
    for (const sd of [-1, 1])
      for (const s of [PL.s1 - 4, PL.s0 + 9]) {
        const [x, , z] = P(sd * 12.5, s, 0);
        put(L, cyl(0.2, 0.3, 1.6, 8), 0x6a5034, [x, FL + 0.8, z]);
        put(L, cyl(0.75, 0.35, 0.55, 10), GLD, [x, FL + 1.85, z]);
        addFire(group, anim, x, FL + 2.1, z, 1.8, false);
      }
    // menara sudut istana
    for (const ef of [PL.f0, PL.f1])
      for (const es of [PL.s0, PL.s1]) {
        box(ef, es, CY - 0.3, 6, PL.h + 6.3, 6, WALL2);
        box(ef, es, CY + PL.h + 3.4, 6.4, 1, 6.4, LAP);
        for (const [u, v] of [
          [-2.3, -2.3],
          [-2.3, 2.3],
          [2.3, -2.3],
          [2.3, 2.3],
        ] as const)
          box(ef + u, es + v, CY + PL.h + 6, 1.2, 1.3, 1.2, WALL);
      }
    // lamassu (banteng bersayap berkepala manusia) mengapit pintu
    for (const sd of [-1, 1]) {
      const f = sd * (PL.door + 2.4),
        s = PL.s1 + 1.6;
      box(f, s, CY, 3.4, 1, 1.6, 0xb8a27c);
      box(f, s, CY + 1, 3, 1.8, 1.3, 0xe0d4b4);
      box(f, s - 0.2, CY + 2.8, 2.6, 1.7, 0.25, 0xd8c8a4); // sayap
      const [hx, , hz] = P(f, s + 1.8, 0);
      put(L, sph(0.5, 8, 6), 0xe0d4b4, [hx, CY + 3.2, hz]);
      put(L, cyl(0.45, 0.5, 0.7, 10), GLD, [hx, CY + 3.85, hz]);
      box(f, s + 2.1, CY + 2.6, 0.3, 0.7, 0.6, 0x3a2a1a); // janggut
    }
    // halaman depan: kolam kembar, kurma, anglo
    for (const sd of [-1, 1]) {
      box(sd * 10, (PL.court.s0 + PL.court.s1) / 2, CY - 0.2, PL.court.s1 - PL.court.s0 - 2, 0.6, 7, 0xd2bc94);
      const [x, , z] = P(sd * 10, (PL.court.s0 + PL.court.s1) / 2, 0);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(6.2, PL.court.s1 - PL.court.s0 - 3), waterMat(4));
      pool.rotation.set(-PI / 2, 0, CITY_ROT - PI / 2);
      pool.position.set(x, CY + 0.45, z);
      group.add(pool);
      const [px, , pz] = P(sd * 19, PL.court.s0 + 4, 0);
      palm(L, px, CY - 0.2, pz, 9 + r() * 3, r, 0.8);
      const [bx, , bz] = P(sd * 5.6, PL.court.s1 - 1.5, 0);
      put(L, cyl(0.6, 0.3, 0.5, 10), GLD, [bx, CY + 1.6, bz]);
      put(L, cyl(0.18, 0.24, 1.4, 8), 0x6a5034, [bx, CY + 0.7, bz]);
      addFire(group, anim, bx, CY + 1.85, bz, 2);
    }
    // ATAP aula (disembunyikan saat kamera masuk aula)
    {
      const RL: THREE.BufferGeometry[] = [];
      put(RL, new THREE.BoxGeometry(WS + 0.8, 1, WF + 0.8), 0x9a7c58, P(cf, cs, CY + PL.h + 0.5), ROT);
      put(RL, new THREE.BoxGeometry(WS + 1.2, 0.4, WF + 1.2), GLD, P(cf, cs, CY + PL.h + 1.1), ROT);
      for (let k = -6; k <= 6; k++)
        for (const ff of [PL.f0 + 0.4, PL.f1 - 0.4]) put(RL, new THREE.BoxGeometry(1, 1.2, 0.8), WALL, P(ff, cs + k * 2.2, CY + PL.h + 1.9), ROT);
      for (let k = -7; k <= 7; k++)
        for (const ss of [PL.s0 + 0.4, PL.s1 - 0.4]) put(RL, new THREE.BoxGeometry(0.8, 1.2, 1), WALL, P(k * 2.2, ss, CY + PL.h + 1.9), ROT);
      // taman atap kecil
      for (let k = 0; k < 6; k++) put(RL, sph(1 + r() * 0.5, 7, 5), 0x3f7a36, P((r() - 0.5) * 26, cs + (r() - 0.5) * 20, CY + PL.h + 1.6), Z, [1.3, 0.7, 1.3]);
      roof = new THREE.Mesh(merge(RL), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
      group.add(roof);
    }
  }
  // ================================================================ LADANG, KEBUN KURMA & SHADUF di luar tembok
  {
    const CROP = [
      [0xc8a44c, 0xb08a38],
      [0x4f7a32, 0x3f6a2a],
      [0x8aa046, 0x6f8a3a],
    ];
    let palms = 0;
    const palmCap = Math.round(110 * detail);
    for (const fd of LY.fields) {
      const c = Math.cos(fd.yaw),
        sn = Math.sin(fd.yaw);
      if (fd.kind === 3) {
        if (palms < palmCap)
          for (let k = 0; k < 2; k++) {
            const u = (k - 0.5) * 5 + (r() - 0.5) * 2,
              v = (r() - 0.5) * 6;
            const [x, , z] = P(fd.f + c * u - sn * v, fd.s + sn * u + c * v, 0);
            palm(L, x, CY - 0.2, z, 7 + r() * 6, r, 0.7);
            palms++;
          }
        continue;
      }
      const [c1, c2] = CROP[fd.kind]!;
      for (let k = 0; k < 5; k++) {
        const u = (k - 2) * 2.2;
        put(L, new THREE.BoxGeometry(fd.w - 1.5, fd.kind === 0 ? 0.9 : 0.5, 0.9), k % 2 ? c1! : c2!, P(fd.f + c * u, fd.s + sn * u, CY + (fd.kind === 0 ? 0.45 : 0.25)), [0, yawL(fd.yaw), 0]);
      }
    }
    // shaduf (pengungkit air) di tepi parit
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU + 0.3;
      if (Math.abs(((a + PI * 3) % TAU) - PI) < 0.2) continue;
      const [x, , z] = P(Math.cos(a) * 154.5, Math.sin(a) * 154.5, 0);
      put(L, cyl(0.12, 0.15, 3.2, 5), 0x5a3e24, [x, CY + 1.6, z]);
      put(L, cyl(0.07, 0.07, 6, 5), 0x6a4a2a, [x, CY + 3.4, z], [0, a, 0.5]);
      put(L, sph(0.35, 6, 5), 0x8a7a6a, [x - Math.cos(a) * 0, CY + 4.6, z], Z, [1, 1, 1]);
    }
    // kurma di dalam tembok (taman rumah)
    for (let i = 0; i < Math.round(26 * detail); i++) {
      const a = r() * TAU,
        rr = 88 + r() * 44;
      const f = Math.cos(a) * rr,
        s = Math.sin(a) * rr;
      if (W.cityFloor(f, s) > CY + 0.1) continue;
      const [x, , z] = P(f, s, 0);
      palm(L, x, CY - 0.2, z, 8 + r() * 6, r, 0.65);
    }
  }
  // ---- gabung
  if (winP.length) {
    const wm = new THREE.Mesh(triGeo(winP, winC), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    group.add(wm);
  }
  const dome = glowSprite(0xffa860, 1.2, 0.24);
  dome.position.set(W.CX, CY + 34, W.CZ);
  dome.scale.set(380, 130, 1);
  group.add(dome);
  anim.push((t) => {
    dome.material.opacity = 0.2 + Math.sin(t * 0.4) * 0.04;
  });
  group.add(new THREE.Mesh(merge(L), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));

  // ---- warga & penghuni istana: dibuat saat kamera mendekat (hemat memori di lobby / duel)
  let life: UrukLife | null = null;
  const _l = { f: 0, s: 0 };
  return {
    update(t, dt, cam) {
      if (!cam) return;
      const [f, s] = W.toLocal(cam.x, cam.z);
      _l.f = f;
      _l.s = s;
      const dCity = Math.hypot(f, s);
      const near = dCity < 330 || W.exploreActive();
      if (near && !life) {
        life = createUrukLife(detail);
        group.add(life.group);
      }
      if (life) {
        life.group.visible = near;
        if (near) life.update(t, dt, cam, f, s);
      }
      // atap aula hilang saat kamera di dalam aula singgasana
      const PL = W.PALACE;
      if (roof) roof.visible = !(f > PL.f0 - 1 && f < PL.f1 + 1 && s > PL.s0 - 1 && s < PL.s1 + 1 && cam.y < CY + PL.h + 3);
    },
  };
}