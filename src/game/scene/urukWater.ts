// REVISI v23 (PARIT & KANAL URUK HD): satu sistem saluran air kota yang utuh & menyambung —
//  kanal melingkar, 2 kanal cabang (berakhir di gorong-gorong berjeruji di kaki tembok), parit bujur sangkar istana.
//  • muka air TURUN di bawah tanah kota (W.CITY_WATER_Y), dasar saluran dalam (W.CHANNEL_FLOOR)
//  • dinding penahan bata di kedua tepi + lis batu kapur + pagar pembatas (terbuka di jembatan & dermaga)
//  • dermaga/pelataran berpaving (W.QUAY) menutup tepi tanah kota → tak ada lagi tepi bergerigi / tanah "hancur"
//  • bidang air & dasar SATU lapis tanpa tumpang-tindih (sudut parit dipotong miring) → tak ada sudut gelap berkedip
//  • jembatan lengkung PBR dengan LUBANG LENGKUNG sungguhan → air terlihat mengalir di bawah jembatan
import * as THREE from "three";
import { sph, type V3 } from "./builders";
import { addFire } from "./oasisKit";
import * as W from "../urukWorld";
import { PBRKit, type PK } from "./urukPBR";
import { bridgeSpans } from "./urukDetail";

const PI = Math.PI,
  TAU = PI * 2;
const { CY, CITY_ROT, toWorld } = W;
const P = (f: number, s: number, y: number): V3 => {
  const [x, z] = toWorld(f, s);
  return [x, y, z];
};
const yawL = (th: number) => CITY_ROT - th;
type Pt = [number, number];

/** penampung segitiga per material PBR (posisi dunia) */
class Tri {
  acc = new Map<PK, { p: number[]; c: number[] }>();
  constructor(public K: PBRKit) {}
  /** segi empat A-B-C-D (lokal f,s,y) dengan arah hadap n (lokal nf, ny, ns) */
  quad(k: PK, A: V3, B: V3, C: V3, D: V3, n: V3, tint = 0xffffff) {
    let L = this.acc.get(k);
    if (!L) this.acc.set(k, (L = { p: [], c: [] }));
    const w = [A, B, C, D].map(([f, s, y]) => P(f, s, y));
    const e1 = new THREE.Vector3(w[1]![0] - w[0]![0], w[1]![1] - w[0]![1], w[1]![2] - w[0]![2]);
    const e2 = new THREE.Vector3(w[2]![0] - w[0]![0], w[2]![1] - w[0]![1], w[2]![2] - w[0]![2]);
    const nn = e1.cross(e2);
    const [nx, , nz] = P(n[0], n[2], 0),
      [ox, , oz] = P(0, 0, 0);
    const want = new THREE.Vector3(nx - ox, n[1], nz - oz);
    const order = nn.dot(want) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    const col = new THREE.Color(tint);
    for (const i of order) {
      L.p.push(...w[i]!);
      L.c.push(col.r, col.g, col.b);
    }
  }
  flush() {
    for (const [k, L] of this.acc) {
      if (!L.p.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(L.p, 3));
      this.K.add(k, g, 0xffffff);
    }
    this.acc.clear();
  }
}

/** polilinea tepi air: titik lokal + normal satuan per titik ke arah AIR */
interface Edge {
  pts: Pt[];
  closed: boolean;
}
const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
const nrm = (v: Pt): Pt => {
  const l = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / l, v[1] / l];
};
/** normal ruas ke arah air (diuji dengan W.cityChannel) */
function segN(a: Pt, b: Pt): Pt {
  const t = nrm(sub(b, a)),
    n: Pt = [-t[1], t[0]];
  const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  return W.cityChannel(m[0] + n[0] * 0.4, m[1] + n[1] * 0.4) ? n : [-n[0], -n[1]];
}
/** offset titik-titik polilinea ke darat sejauh d (sudut di-miter) */
function offsetLand(e: Edge, d: number): Pt[] {
  const P0 = e.pts,
    n = P0.length,
    segs = n - 1 + (e.closed ? 1 : 0),
    sn: Pt[] = [];
  for (let i = 0; i < segs; i++) sn.push(segN(P0[i]!, P0[(i + 1) % n]!));
  return P0.map((p, i) => {
    const a = e.closed ? sn[(i - 1 + segs) % segs]! : sn[Math.max(0, i - 1)]!,
      b = e.closed ? sn[i % segs]! : sn[Math.min(segs - 1, i)]!;
    const m = nrm([a[0] + b[0], a[1] + b[1]]),
      k = d / Math.max(0.5, m[0] * a[0] + m[1] * a[1]);
    return [p[0] - m[0] * k, p[1] - m[1] * k];
  });
}
const arcPts = (r: number, a0: number, a1: number, step = 2): Pt[] => {
  const n = Math.max(2, Math.ceil((Math.abs(a1 - a0) * r) / step));
  const o: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    o.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return o;
};
const linePts = (a: Pt, b: Pt, step = 2): Pt[] => {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
  const o: Pt[] = [];
  for (let i = 0; i <= n; i++) o.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  return o;
};
const squarePts = (h: number, step = 2): Pt[] => {
  const cs: Pt[] = [
    [h, -h],
    [h, h],
    [-h, h],
    [-h, -h],
  ];
  const o: Pt[] = [];
  for (let k = 0; k < 4; k++) o.push(...linePts(cs[k]!, cs[(k + 1) % 4]!, step).slice(0, -1));
  return o;
};

/** semua tepi saluran kota */
export function waterEdges(): Edge[] {
  const C = W.CANAL,
    M = W.MOAT,
    w = C.spokeW,
    out: Edge[] = [];
  out.push({ pts: arcPts(C.r0, 0, TAU).slice(0, -1), closed: true });
  const dA = Math.asin(w / C.r1),
    [s1, s2] = [...C.spokes].sort((a, b) => a - b) as [number, number];
  out.push({ pts: arcPts(C.r1, s1 + dA, s2 - dA), closed: false });
  out.push({ pts: arcPts(C.r1, s2 + dA, s1 + TAU - dA), closed: false });
  const x0 = Math.sqrt(C.r1 * C.r1 - w * w);
  for (const a of C.spokes) {
    const c = Math.cos(a),
      sn = Math.sin(a);
    const at = (x: number, lat: number): Pt => [c * x - sn * lat, sn * x + c * lat];
    // dua sisi + ujung (dinding gorong-gorong) dalam SATU polilinea → sudut ujung di-miter rapi
    out.push({
      pts: [
        ...linePts(at(x0, -w), at(C.spokeTo, -w)),
        ...linePts(at(C.spokeTo, -w), at(C.spokeTo, w)).slice(1),
        ...linePts(at(C.spokeTo, w), at(x0, w)).slice(1),
      ],
      closed: false,
    });
  }
  out.push({ pts: squarePts(M.i), closed: true });
  out.push({ pts: squarePts(M.o), closed: true });
  return out;
}

export function buildCityWaterworks(
  group: THREE.Group,
  anim: ((t: number) => void)[],
  detail: number,
  waterMat: (rad: number) => THREE.Material,
) {
  const K = new PBRKit(detail),
    T = new Tri(K);
  const WY = W.CITY_WATER_Y,
    FL = W.CHANNEL_FLOOR,
    TOP = CY + 0.12,
    COP = CY + 0.32,
    Q = W.QUAY;
  const C = W.CANAL,
    M = W.MOAT;

  // ---------------------------------------------------------------- dinding penahan + lis + pagar
  for (const e of waterEdges()) {
    const A = e.pts,
      n = A.length,
      segs = n - 1 + (e.closed ? 1 : 0);
    const cop = offsetLand(e, 0.75),
      rail = offsetLand(e, 0.38);
    for (let i = 0; i < segs; i++) {
      const a = A[i]!,
        b = A[(i + 1) % n]!,
        sn = segN(a, b),
        nw: V3 = [sn[0], 0, sn[1]];
      const ca = cop[i]!,
        cb = cop[(i + 1) % n]!;
      // muka dinding bata (dari dasar sampai bibir) + pita basah di garis air
      T.quad("brick", [a[0], a[1], FL], [b[0], b[1], FL], [b[0], b[1], TOP], [a[0], a[1], TOP], nw, 0xd2b48c);
      T.quad(
        "brick",
        [a[0] + sn[0] * 0.02, a[1] + sn[1] * 0.02, FL],
        [b[0] + sn[0] * 0.02, b[1] + sn[1] * 0.02, FL],
        [b[0] + sn[0] * 0.02, b[1] + sn[1] * 0.02, WY + 0.22],
        [a[0] + sn[0] * 0.02, a[1] + sn[1] * 0.02, WY + 0.22],
        nw,
        0x6e6250,
      );
      // lis batu kapur menjorok 6 cm ke air (muka depan + atas)
      // REVISI v25: lis DIPOTONG TEGAK LURUS (per segmen) di pangkal jembatan & gorong-gorong tangga agung → tidak
      //  menembus ramp/undakan jembatan. Ujung potongan ditutup muka tegak agar tidak tampak berongga.
      const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const cutA = W.copingGap(a[0] - sn[0] * 0.4, a[1] - sn[1] * 0.4),
        cutB = W.copingGap(b[0] - sn[0] * 0.4, b[1] - sn[1] * 0.4);
      const ox = sn[0] * 0.06,
        oy = sn[1] * 0.06;
      if (!W.copingGap(m[0] - sn[0] * 0.4, m[1] - sn[1] * 0.4)) {
        T.quad("lime", [a[0] + ox, a[1] + oy, TOP], [b[0] + ox, b[1] + oy, TOP], [b[0] + ox, b[1] + oy, COP], [a[0] + ox, a[1] + oy, COP], nw, 0xf4ead8);
        T.quad("lime", [a[0] + ox, a[1] + oy, COP], [b[0] + ox, b[1] + oy, COP], [cb[0], cb[1], COP], [ca[0], ca[1], COP], [0, 1, 0], 0xf4ead8);
        T.quad("lime", [ca[0], ca[1], COP], [cb[0], cb[1], COP], [cb[0], cb[1], CY + 0.08], [ca[0], ca[1], CY + 0.08], [-sn[0], 0, -sn[1]], 0xe8dcc4);
        // tutup ujung potongan (muka tegak lurus terhadap tepi air)
        const tg: V3 = [b[0] - a[0], 0, b[1] - a[1]];
        const tl = Math.hypot(tg[0], tg[2]) || 1;
        if (cutB) T.quad("lime", [b[0] + ox, b[1] + oy, TOP], [cb[0], cb[1], CY + 0.08], [cb[0], cb[1], COP], [b[0] + ox, b[1] + oy, COP], [tg[0] / tl, 0, tg[2] / tl], 0xe8dcc4);
        if (cutA) T.quad("lime", [a[0] + ox, a[1] + oy, COP], [ca[0], ca[1], COP], [ca[0], ca[1], CY + 0.08], [a[0] + ox, a[1] + oy, TOP], [-tg[0] / tl, 0, -tg[2] / tl], 0xe8dcc4);
      }
      // pagar pembatas bata berlapis lazuardi (di atas lis, sisi darat)
      if (W.waterRailGap(m[0] - sn[0] * 0.4, m[1] - sn[1] * 0.4)) continue;
      const ra = rail[i]!,
        rb = rail[(i + 1) % n]!,
        len = Math.hypot(rb[0] - ra[0], rb[1] - ra[1]),
        th = Math.atan2(rb[1] - ra[1], rb[0] - ra[0]),
        rm: Pt = [(ra[0] + rb[0]) / 2, (ra[1] + rb[1]) / 2];
      K.add("sand", new THREE.BoxGeometry(0.42, 0.62, len + 0.04), 0xf0e2c8, P(rm[0], rm[1], COP + 0.31), [0, yawL(th), 0]);
      K.add("glaze", new THREE.BoxGeometry(0.44, 0.16, len + 0.05), 0xffffff, P(rm[0], rm[1], COP + 0.5), [0, yawL(th), 0]);
      K.add("lime", new THREE.BoxGeometry(0.56, 0.1, len + 0.06), 0xfff6e6, P(rm[0], rm[1], COP + 0.67), [0, yawL(th), 0]);
      if (i % 3 === 0) {
        K.add("lapis", new THREE.BoxGeometry(0.62, 1.05, 0.62), 0xffffff, P(ra[0], ra[1], COP + 0.52), [0, yawL(th), 0]);
        K.add("gold", new THREE.BoxGeometry(0.72, 0.1, 0.72), 0xffffff, P(ra[0], ra[1], COP + 1.08), [0, yawL(th), 0]);
      }
    }
  }

  // ---------------------------------------------------------------- dasar saluran, dermaga berpaving, bidang air
  const wpos: number[] = [];
  /** potongan cincin r0–r1 antara sudut θ0(r)…θ1(r) → quad (lokal); fn dipanggil per quad */
  const annulus = (
    r0: number,
    r1: number,
    th0: (r: number) => number,
    th1: (r: number) => number,
    fn: (A: Pt, B: Pt, Cc: Pt, D: Pt) => void,
  ) => {
    const n = Math.max(4, Math.ceil((Math.abs(th1(r1) - th0(r1)) * r1) / 2.2));
    for (let i = 0; i < n; i++) {
      const u0 = i / n,
        u1 = (i + 1) / n;
      const ai0 = th0(r0) + (th1(r0) - th0(r0)) * u0,
        ai1 = th0(r0) + (th1(r0) - th0(r0)) * u1,
        ao0 = th0(r1) + (th1(r1) - th0(r1)) * u0,
        ao1 = th0(r1) + (th1(r1) - th0(r1)) * u1;
      fn(
        [Math.cos(ai0) * r0, Math.sin(ai0) * r0],
        [Math.cos(ai1) * r0, Math.sin(ai1) * r0],
        [Math.cos(ao1) * r1, Math.sin(ao1) * r1],
        [Math.cos(ao0) * r1, Math.sin(ao0) * r1],
      );
    }
  };
  const water = (A: Pt, B: Pt, Cc: Pt, D: Pt) =>
    wpos.push(A[0], A[1], 0, B[0], B[1], 0, Cc[0], Cc[1], 0, A[0], A[1], 0, Cc[0], Cc[1], 0, D[0], D[1], 0);
  const bed = (A: Pt, B: Pt, Cc: Pt, D: Pt) =>
    T.quad("pave", [A[0], A[1], FL], [B[0], B[1], FL], [Cc[0], Cc[1], FL], [D[0], D[1], FL], [0, 1, 0], 0x6a6050);
  const quay = (A: Pt, B: Pt, Cc: Pt, D: Pt) =>
    T.quad("pave", [A[0], A[1], CY + 0.1], [B[0], B[1], CY + 0.1], [Cc[0], Cc[1], CY + 0.1], [D[0], D[1], CY + 0.1], [0, 1, 0], 0xf0e0c4);
  const both = (A: Pt, B: Pt, Cc: Pt, D: Pt) => {
    water(A, B, Cc, D);
    bed(A, B, Cc, D);
  };
  // kanal melingkar
  annulus(C.r0, C.r1, () => 0, () => TAU, both);
  annulus(C.r0 - Q, C.r0, () => 0, () => TAU, quay);
  // dermaga luar kanal melingkar: terpotong rapi di garis dermaga kanal cabang (lat = w + Q)
  {
    const w = C.spokeW,
      L = w + Q,
      [s1, s2] = [...C.spokes].sort((a, b) => a - b) as [number, number];
    const lim = (a: number, sg: number) => (r: number) => a + sg * Math.asin(Math.min(1, L / r));
    annulus(C.r1, C.r1 + Q, lim(s1, 1), lim(s2, -1), quay);
    annulus(C.r1, C.r1 + Q, lim(s2, 1), lim(s1 + TAU, -1), quay);
    const x0 = Math.sqrt(C.r1 * C.r1 - w * w);
    for (const a of C.spokes) {
      const c = Math.cos(a),
        sn = Math.sin(a);
      const at = (x: number, lat: number): Pt => [c * x - sn * lat, sn * x + c * lat];
      const N = Math.ceil((C.spokeTo - x0) / 2.2);
      for (let i = 0; i < N; i++) {
        const xa = x0 + ((C.spokeTo - x0) * i) / N,
          xb = x0 + ((C.spokeTo - x0) * (i + 1)) / N;
        both(at(xa, -w), at(xb, -w), at(xb, w), at(xa, w));
      }
      // dermaga kedua sisi kanal cabang (pangkal mengikuti lengkung kanal melingkar)
      for (const sd of [-1, 1]) {
        const xs = Math.sqrt(C.r1 * C.r1 - L * L),
          xe = C.spokeTo + Q;
        quay(at(x0, sd * w), at(C.spokeTo + Q, sd * w), at(xe, sd * L), at(xs, sd * L));
      }
      quay(at(C.spokeTo, -w), at(C.spokeTo + Q, -w), at(C.spokeTo + Q, w), at(C.spokeTo, w));
    }
  }
  // parit istana: 4 trapesium bersudut miring (tanpa tumpang-tindih) + dermaga dalam & luar
  {
    const ring = (h0: number, h1: number, fn: (A: Pt, B: Pt, Cc: Pt, D: Pt) => void) => {
      const cs: Pt[] = [
        [1, -1],
        [1, 1],
        [-1, 1],
        [-1, -1],
      ];
      for (let k = 0; k < 4; k++) {
        const a = cs[k]!,
          b = cs[(k + 1) % 4]!;
        // bagi tiap sisi jadi 10 potong agar UV/pencahayaan halus
        for (let q = 0; q < 10; q++) {
          const u0 = q / 10,
            u1 = (q + 1) / 10;
          const li = (h: number, u: number): Pt => [
            (a[0] + (b[0] - a[0]) * u) * h,
            (a[1] + (b[1] - a[1]) * u) * h,
          ];
          fn(li(h0, u0), li(h0, u1), li(h1, u1), li(h1, u0));
        }
      }
    };
    ring(M.i, M.o, both);
    ring(M.i - Q, M.i, quay);
    ring(M.o, M.o + Q, quay);
    // bingkai ubin lazuardi PERSEGI di luar dermaga parit (dulu cincin bundar r 76 memotong parit)
    ring(M.o + Q, M.o + Q + 0.9, (A, B, Cc, D) =>
      T.quad("lapis", [A[0], A[1], CY + 0.12], [B[0], B[1], CY + 0.12], [Cc[0], Cc[1], CY + 0.12], [D[0], D[1], CY + 0.12], [0, 1, 0]),
    );
  }

  // ---------------------------------------------------------------- GORONG-GORONG berjeruji: ujung kanal cabang & parit belakang
  {
    const culvert = (cf: number, cs: number, nf: number, ns: number, wHalf: number) => {
      // nf,ns = arah hadap muka dinding (ke air)
      const tf = -ns,
        ts = nf;
      const at = (u: number, d: number): Pt => [cf + tf * u + nf * d, cs + ts * u + ns * d];
      const R = wHalf * 0.78,
        spring = WY - 0.4,
        rise = Math.min(R, TOP - spring - 0.35);
      const NA = 12;
      for (let k = 0; k < NA; k++) {
        const a0 = (k / NA) * PI,
          a1 = ((k + 1) / NA) * PI;
        const p0 = at(Math.cos(a0) * R, 0.03),
          p1 = at(Math.cos(a1) * R, 0.03);
        const y0 = spring + Math.sin(a0) * rise,
          y1 = spring + Math.sin(a1) * rise;
        // lubang gelap (rongga terowongan)
        T.quad("brick", [p0[0], p0[1], FL + 0.05], [p1[0], p1[1], FL + 0.05], [p1[0], p1[1], y1], [p0[0], p0[1], y0], [nf, 0, ns], 0x141210);
        // batu baji lengkung
        const q0 = at(Math.cos(a0) * (R + 0.55), 0.06),
          q1 = at(Math.cos(a1) * (R + 0.55), 0.06);
        T.quad(
          k === NA >> 1 ? "gold" : "lime",
          [p0[0] + nf * 0.03, p0[1] + ns * 0.03, y0],
          [p1[0] + nf * 0.03, p1[1] + ns * 0.03, y1],
          [q1[0], q1[1], spring + Math.sin(a1) * (rise + 0.55)],
          [q0[0], q0[1], spring + Math.sin(a0) * (rise + 0.55)],
          [nf, 0, ns],
          0xf2e6d0,
        );
      }
      // jeruji perunggu
      for (let u = -R + 0.4; u < R - 0.2; u += 0.45) {
        const top = spring + Math.sqrt(Math.max(0, 1 - (u / R) ** 2)) * rise;
        const [f, s] = at(u, 0.12);
        K.add("bronze", new THREE.BoxGeometry(0.09, top - FL, 0.09), 0xffffff, P(f, s, (top + FL) / 2), [0, CITY_ROT, 0]);
      }
      for (const y of [WY + 0.3, spring + rise * 0.6]) {
        const [f, s] = at(0, 0.14);
        K.add("bronze", new THREE.BoxGeometry(2 * R * 0.95, 0.1, 0.1), 0xffffff, P(f, s, y), [0, yawL(Math.atan2(ts, tf)) + PI / 2, 0]);
      }
    };
    for (const a of C.spokes) culvert(Math.cos(a) * C.spokeTo, Math.sin(a) * C.spokeTo, -Math.cos(a), -Math.sin(a), C.spokeW);
    for (const sd of [-1, 1]) culvert(-M.o, sd * 36, 1, 0, 3.2);
    // gorong-gorong DI BAWAH TANGGA AGUNG: muka lengkung di kedua sisi parit depan
    for (const ss of [-1, 1]) {
      void ss;
    }
  }

  // bidang air (satu mesh, tanpa tumpang-tindih)
  {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(wpos, 3));
    const wMat = waterMat(-1);
    (wMat as THREE.Material).side = THREE.DoubleSide;
    const wm = new THREE.Mesh(g, wMat);
    const holder = new THREE.Group();
    holder.position.set(W.CX, WY, W.CZ);
    holder.rotation.y = -Math.atan2(W.FZ, W.FX);
    wm.rotation.x = PI / 2;
    wm.renderOrder = 1;
    holder.add(wm);
    group.add(holder);
  }
  T.flush();
  buildCityBridges(K, T, group, anim);
  T.flush();
  K.build(group);
}

// ================================================================================================ JEMBATAN LENGKUNG PBR
/** REVISI v23: jembatan batu-bata ber-LUBANG LENGKUNG (barrel vault) — dulu dinding spandrel padat menutup air,
 *  sehingga air seolah berhenti di tiap jembatan. Geladak = profil tabrakan W.cityDeckY persis. */
function buildCityBridges(K: PBRKit, T: Tri, group: THREE.Group, anim: ((t: number) => void)[]) {
  const WY = W.CITY_WATER_Y,
    FL = W.CHANNEL_FLOOR;
  for (const b of bridgeSpans()) {
    const lf = -b.as,
      ls = b.af; // arah melintang
    const yAt = (u: number) => W.cityDeckY(u, b.hump, b.half);
    const UE = 1 + W.CITY_BRIDGE_END / b.half;
    const cw = b.half - 1; // setengah lebar air
    const R = cw * 0.8,
      spring = WY - 0.25,
      rise = Math.max(1.0, Math.min(R * 0.9, yAt(0) - 0.85 - spring));
    // ---- badan jembatan: bentuk 2D (x = sepanjang bentang m, y = tinggi) diekstrusi selebar geladak
    const sh = new THREE.Shape();
    const XE = UE * b.half,
      NS = 24;
    sh.moveTo(-XE, CY - 0.3);
    for (let i = 0; i <= NS; i++) {
      const x = -XE + (2 * XE * i) / NS;
      sh.lineTo(x, yAt(x / b.half) - 0.14);
    }
    sh.lineTo(XE, CY - 0.3);
    sh.lineTo(cw, CY - 0.3);
    sh.lineTo(cw, FL);
    sh.lineTo(R, FL);
    sh.lineTo(R, spring);
    for (let k = 1; k < 18; k++) {
      const a = (k / 18) * PI;
      sh.lineTo(Math.cos(a) * R, spring + Math.sin(a) * rise);
    }
    sh.lineTo(-R, spring);
    sh.lineTo(-R, FL);
    sh.lineTo(-cw, FL);
    sh.lineTo(-cw, CY - 0.3);
    sh.closePath();
    const D = b.hw * 2 + 0.2;
    const eg = new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false, curveSegments: 1 });
    const pa = eg.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i),
        y = pa.getY(i),
        z = pa.getZ(i) - D / 2;
      const [X, , Z] = P(b.cf + b.af * x + lf * z, b.cs + b.as * x + ls * z, 0);
      pa.setXYZ(i, X, y, Z);
    }
    eg.deleteAttribute("normal");
    eg.deleteAttribute("uv");
    const ng = eg.toNonIndexed();
    eg.dispose();
    ng.computeVertexNormals();
    // ExtrudeGeometry: arah lilitan berubah bila matriks membalik (lf×af) → pastikan muka menghadap keluar
    {
      const p = ng.getAttribute("position") as THREE.BufferAttribute;
      const [cx, , cz] = P(b.cf, b.cs, 0);
      let flip = 0;
      const a = new THREE.Vector3(),
        bb = new THREE.Vector3(),
        c = new THREE.Vector3();
      for (let i = 0; i < p.count; i += 3) {
        a.fromBufferAttribute(p, i);
        bb.fromBufferAttribute(p, i + 1);
        c.fromBufferAttribute(p, i + 2);
        const n = bb.clone().sub(a).cross(c.clone().sub(a));
        const m = a.clone().add(bb).add(c).divideScalar(3);
        const out = new THREE.Vector3(m.x - cx, 0, m.z - cz);
        if (Math.abs(n.y) < Math.abs(n.x) + Math.abs(n.z)) flip += Math.sign(n.dot(out));
      }
      if (flip < 0)
        for (let i = 0; i < p.count; i += 3) {
          const x = p.getX(i),
            y = p.getY(i),
            z = p.getZ(i);
          p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1));
          p.setXYZ(i + 1, x, y, z);
        }
      ng.deleteAttribute("normal");
    }
    K.add("brick", ng, 0xe6cfb0);
    const at = (x: number, lat: number): Pt => [b.cf + b.af * x + lf * lat, b.cs + b.as * x + ls * lat];
    // ---- geladak paving + bingkai batu kapur, cincin batu baji di kedua muka lengkung
    for (let i = 0; i < NS; i++) {
      const xa = -XE + (2 * XE * i) / NS,
        xb = -XE + (2 * XE * (i + 1)) / NS,
        ya = yAt(xa / b.half),
        yb = yAt(xb / b.half);
      const A = at(xa, -b.hw),
        B = at(xb, -b.hw),
        Cc = at(xb, b.hw),
        Dd = at(xa, b.hw);
      T.quad("pave", [A[0], A[1], ya + 0.005], [B[0], B[1], yb + 0.005], [Cc[0], Cc[1], yb + 0.005], [Dd[0], Dd[1], ya + 0.005], [0, 1, 0], 0xf4e4c8);
      for (const sd of [-1, 1]) {
        const o = sd * (D / 2 + 0.01);
        const p0 = at(xa, o),
          p1 = at(xb, o);
        T.quad("lime", [p0[0], p0[1], ya - 0.55], [p1[0], p1[1], yb - 0.55], [p1[0], p1[1], yb + 0.02], [p0[0], p0[1], ya + 0.02], [lf * sd, 0, ls * sd], 0xf6ecda);
      }
    }
    for (const sd of [-1, 1]) {
      const o = sd * (D / 2 + 0.02);
      const NA = 15;
      for (let k = 0; k < NA; k++) {
        const a0 = (k / NA) * PI,
          a1 = ((k + 1) / NA) * PI;
        const i0 = at(Math.cos(a0) * R, o),
          i1 = at(Math.cos(a1) * R, o),
          o0 = at(Math.cos(a0) * (R + 0.6), o),
          o1 = at(Math.cos(a1) * (R + 0.6), o);
        T.quad(
          k === NA >> 1 ? "gold" : "lime",
          [i0[0], i0[1], spring + Math.sin(a0) * rise],
          [i1[0], i1[1], spring + Math.sin(a1) * rise],
          [o1[0], o1[1], spring + Math.sin(a1) * (rise + 0.6)],
          [o0[0], o0[1], spring + Math.sin(a0) * (rise + 0.6)],
          [lf * sd, 0, ls * sd],
          k % 2 ? 0xf6ecda : 0xe2d2b6,
        );
      }
      // pita lazuardi bermotif di atas lengkung
      const g0 = at(-R - 0.6, o),
        g1 = at(R + 0.6, o);
      const yb = spring + rise + 0.75;
      T.quad("glaze", [g0[0], g0[1], yb], [g1[0], g1[1], yb], [g1[0], g1[1], yb + 0.32], [g0[0], g0[1], yb + 0.32], [lf * sd, 0, ls * sd]);
    }
    // ---- pagar lazuardi bertutup emas + tiang berbola
    for (let i = 0; i < NS; i++) {
      const xa = -XE * 0.92 + (2 * XE * 0.92 * i) / NS,
        xb = -XE * 0.92 + (2 * XE * 0.92 * (i + 1)) / NS;
      const ya = yAt(xa / b.half),
        yb = yAt(xb / b.half);
      for (const sd of [-1, 1]) {
        const lat = sd * (b.hw - 0.28);
        const p0 = at(xa, lat),
          p1 = at(xb, lat);
        const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]),
          rl = Math.hypot(len, yb - ya),
          th = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]),
          pitch = Math.atan2(yb - ya, len);
        const mid = P((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 0);
        for (const [k, w, h, y, tint] of [
          ["lapis", 0.48, 0.9, 0.45, 0xffffff],
          ["gold", 0.64, 0.12, 0.96, 0xffffff],
        ] as [PK, number, number, number, number][]) {
          const g = new THREE.BoxGeometry(w, h, rl + 0.02);
          g.rotateX(-pitch);
          g.rotateY(yawL(th));
          K.add(k, g, tint, [mid[0], (ya + yb) / 2 + y, mid[2]]);
        }
      }
    }
    for (let k = -3; k <= 3; k++) {
      const x = (k / 3) * XE * 0.9,
        y = yAt(x / b.half);
      for (const sd of [-1, 1]) {
        const [f, s] = at(x, sd * (b.hw - 0.28));
        K.add("lapis", new THREE.BoxGeometry(0.72, 1.3, 0.72), 0xffffff, P(f, s, y + 0.62), [0, CITY_ROT, 0]);
        K.add("gold", sph(0.22, 12, 10), 0xffffff, P(f, s, y + 1.45));
      }
    }
    // obor di ujung jembatan (diagonal)
    for (const sd of [-1, 1]) {
      const [f, s] = at(sd * (XE + 0.3), sd * (b.hw + 0.7));
      const [x, , z] = P(f, s, 0);
      K.add("bronze", new THREE.CylinderGeometry(0.12, 0.16, 2.4, 8), 0xffffff, [x, CY + 1.3, z]);
      K.add("gold", new THREE.CylinderGeometry(0.36, 0.2, 0.4, 10), 0xffffff, [x, CY + 2.65, z]);
      addFire(group, anim, x, CY + 2.8, z, 1.0, true);
    }
  }
}