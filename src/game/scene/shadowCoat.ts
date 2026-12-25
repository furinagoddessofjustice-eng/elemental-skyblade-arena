// REVISI v41 — JUBAH & TUDUNG KAIN "SHADOW OF VANITAS" (Firman wujud bayangan) — dibangun ulang mengikuti ilustrasi referensi.
//  · Jubah PANJANG satu permukaan kain melengkung (bukan panel datar): bahu lebar, lipatan lembut, melebar ke bawah,
//    terbuka di depan, belahan di punggung, ujung KOYAK tak beraturan, lis EMAS di tepi, lapisan dalam UNGU tua,
//    pola SIRKUIT biru menyala & ornamen emas geometris di bagian bawah.
//  · Tudung KAIN lembut (bukan helm): pas di kepala, ujung lancip jatuh ke belakang, tepi depan menjorok menaungi dahi,
//    kain terjuntai ke bahu, lis emas tipis di bukaan wajah.
//  · Kain berkibar per-vertex (angin + gerak + ayunan) — satu fungsi perpindahan untuk semua lapisan supaya lis & rune
//    tetap menempel di kain.
import * as THREE from "three";
import { PB, box, cone, gem, oct, sph, tor, type V3 } from "./builders";
import { plate, taper } from "./heroKit";

const PI = Math.PI,
  TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sm = (a: number, b: number, v: number) => {
  const k = clamp01((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const hash = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export interface CoatColors {
  cloth: number;
  cloth2: number;
  lining: number;
  gold: number;
  rune: number;
  rune2: number;
}

/** grid (nu × nv) → BufferGeometry ber-index dengan position, normal, uv (cocok untuk mergeGeometries PB). */
function gridGeo(nu: number, nv: number, f: (u: number, v: number, out: THREE.Vector3) => void) {
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3),
    uv = new Float32Array((nu + 1) * (nv + 1) * 2);
  const p = new THREE.Vector3();
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const k = j * (nu + 1) + i;
      f(i / nu, j / nv, p);
      pos[k * 3] = p.x;
      pos[k * 3 + 1] = p.y;
      pos[k * 3 + 2] = p.z;
      uv[k * 2] = i / nu;
      uv[k * 2 + 1] = 1 - j / nv;
    }
  const idx: number[] = [];
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i,
        b = a + 1,
        c = a + nu + 1,
        d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ------------------------------------------------------------------ JUBAH
/** REVISI v42: jubah PANJANG kini PAS BADAN di dada (berlengan, bukan tenda di atas bahu) lalu MELEBAR dari pinggang
 *  sampai betis, seperti ilustrasi. Siluet lebar & dramatis datang dari JUBAH BAHU (cape) terpisah di bawah. */
const H = 1.34;
const YOKE = 0.08;
/** profil jubah: [y grup, rx, rz] dari bahu ke ujung bawah */
const PROF: readonly (readonly [number, number, number])[] = [
  [0.0, 0.205, 0.152],
  [-0.08, 0.19, 0.146],
  [-0.2, 0.176, 0.138],
  [-0.32, 0.165, 0.13],
  [-0.42, 0.158, 0.126],
  [-0.52, 0.19, 0.15],
  [-0.68, 0.25, 0.19],
  [-0.9, 0.32, 0.235],
  [-1.12, 0.38, 0.27],
  [-1.34, 0.43, 0.3],
];
function prof(y: number) {
  for (let i = 1; i < PROF.length; i++) {
    const a = PROF[i - 1]!,
      b = PROF[i]!;
    if (y >= b[0] || i === PROF.length - 1) {
      const k = clamp01((a[0] - y) / (a[0] - b[0])),
        e = k * k * (3 - 2 * k) * 0.35 + k * 0.65;
      return [mix(a[1], b[1], e), mix(a[2], b[2], e)] as const;
    }
  }
  return [PROF[0]![1], PROF[0]![2]] as const;
}
/** ujung koyak: gigi runcing tak beraturan, per sisi */
function tatter(u: number, sd: number, n = 8, big = 0.09) {
  const f = u * n + (sd > 0 ? 0.35 : 0.8),
    i = Math.floor(f),
    fr = f - i;
  const tri = 1 - Math.abs(fr * 2 - 1);
  const amp = 0.02 + big * hash(i * 3.1 + sd * 17);
  const edge = sm(0, 0.05, u) * (1 - 0.35 * sm(0.95, 1, u));
  return amp * Math.pow(tri, 1.7) * edge;
}
/** titik permukaan jubah. sd = sisi (+1 kiri karakter / +x), u: 0 tepi depan → 1 belahan punggung, s: 0 kerah → 1 ujung. */
export function coatPoint(sd: number, u: number, s: number, out: THREE.Vector3, inset = 0) {
  let y: number, rx: number, rz: number, v: number;
  const cz = 0.07;
  if (s < YOKE) {
    // pundak: dari pangkal kerah melengkung turun ke ujung bahu
    const w = Math.sin((s / YOKE) * PI * 0.5);
    v = 0;
    y = mix(0.085, 0.0, w);
    rx = mix(0.095, 0.205, w);
    rz = mix(0.085, 0.152, w);
  } else {
    v = (s - YOKE) / (1 - YOKE);
    y = -v * H - tatter(u, sd) * sm(0.85, 1, v);
    [rx, rz] = prof(-v * H);
  }
  // tepi depan: rapat di dada (rompi terlihat sedikit), terbuka lebar dari pinggang ke bawah
  const phiF = 0.36 + 0.06 * sm(0.0, 0.25, v) + 0.36 * sm(0.3, 0.55, v) + 0.1 * sm(0.7, 1, v);
  const phiB = PI - (0.004 + 0.1 * sm(0.55, 1, v));
  const phi = mix(phiF, phiB, u);
  // lipatan kain (hanya di bagian rok yang melebar)
  const pleat =
    (0.02 * Math.pow(sm(0.3, 1, v), 0.9) * Math.sin(u * TAU * 3.5 + sd * 0.7) +
      0.007 * sm(0.3, 1, v) * Math.sin(u * TAU * 9.0 + 1.3)) *
    sm(0.02, 0.12, u);
  const k = 1 + (pleat - inset) / ((rx + rz) * 0.5);
  out.set(sd * Math.sin(phi) * rx * k, y, cz + Math.cos(phi) * rz * k);
  return out;
}
// ------------------------------------------------------------------ JUBAH BAHU (CAPE)
/** REVISI v42: cape lebar dari bahu yang jatuh di BELAKANG lengan dan mengembang ke samping sampai lutut — ujung koyak
 *  besar, lis emas, lapisan dalam ungu, sirkuit biru; dari belakang bagian tengah punggung jubah tetap terlihat. */
const HC = 0.98;
const CYOKE = 0.12;
export function capePoint(sd: number, u: number, s: number, out: THREE.Vector3, inset = 0) {
  let y: number, rx: number, rz: number, v: number;
  if (s < CYOKE) {
    const w = Math.sin((s / CYOKE) * PI * 0.5);
    v = 0;
    y = mix(0.07, 0.035, w);
    rx = mix(0.16, 0.255, w);
    rz = mix(0.15, 0.2, w);
  } else {
    v = (s - CYOKE) / (1 - CYOKE);
    y =
      0.035 -
      v * HC -
      tatter(u, sd, 6, 0.2) * sm(0.7, 1, v) -
      0.1 * Math.pow(sm(0.55, 1, u), 1.5) * v;
    // REVISI v43: cape mengembang LEBIH LEBAR ke samping (siluet segitiga lebar dari belakang seperti ilustrasi)
    rx = 0.255 + 0.12 * v + 0.6 * Math.pow(v, 1.25);
    rz = 0.2 + 0.08 * v + 0.22 * Math.pow(v, 1.3);
  }
  // tepi depan: di depan bahu di atas, lalu di BELAKANG lengan, ujung bawah sedikit maju (sudut runcing dari depan)
  const phiF = 0.85 + 0.62 * sm(0.0, 0.3, v) - 0.3 * sm(0.55, 1, v);
  const phiB = 2.5 - 0.1 * sm(0.0, 0.5, v) + 0.1 * sm(0.5, 1, v);
  const phi = mix(phiF, phiB, u);
  const pleat =
    0.025 *
    Math.pow(v, 0.9) *
    Math.sin(u * TAU * 2.5 + sd) *
    sm(0.05, 0.2, u) *
    (1 - sm(0.85, 1, u));
  const k = 1 + (pleat - inset) / ((rx + rz) * 0.5);
  out.set(sd * Math.sin(phi) * rx * k, y, 0.05 + Math.cos(phi) * rz * k);
  return out;
}
type SurfFn = (
  sd: number,
  u: number,
  s: number,
  out: THREE.Vector3,
  inset?: number,
) => THREE.Vector3;
let SURF: SurfFn = coatPoint;
/** normal kasar permukaan (ke luar) di (u,s) */
function coatFrame(sd: number, u: number, s: number) {
  const p = SURF(sd, u, s, new THREE.Vector3());
  const du = SURF(sd, Math.min(1, u + 0.01), s, new THREE.Vector3())
    .sub(SURF(sd, Math.max(0, u - 0.01), s, new THREE.Vector3()))
    .normalize();
  const ds = SURF(sd, u, Math.min(1, s + 0.01), new THREE.Vector3())
    .sub(SURF(sd, u, Math.max(0, s - 0.01), new THREE.Vector3()))
    .normalize();
  const n = new THREE.Vector3().crossVectors(ds, du).normalize();
  // pastikan menghadap keluar (menjauhi sumbu tubuh)
  const out = new THREE.Vector3(p.x, 0, p.z - 0.06);
  if (n.dot(out) < 0) n.negate();
  return { p, du, ds, n };
}
const _m4 = new THREE.Matrix4(),
  _eu = new THREE.Euler();
/** tempel primitive datar ke permukaan jubah (bidang XY primitive → bidang kain, +Z → normal keluar) */
function stick(
  pb: PB,
  geo: THREE.BufferGeometry,
  color: number,
  sd: number,
  u: number,
  s: number,
  lift = 0.006,
  kind: "lit" | "glow" = "lit",
  spin = 0,
  scale: V3 | number = 1,
) {
  const { p, du, ds, n } = coatFrame(sd, u, s);
  const xA = du.clone().multiplyScalar(sd),
    yA = ds.clone().negate();
  if (spin) {
    const c = Math.cos(spin),
      sn = Math.sin(spin);
    const x2 = xA.clone().multiplyScalar(c).addScaledVector(yA, sn),
      y2 = yA.clone().multiplyScalar(c).addScaledVector(xA, -sn);
    xA.copy(x2);
    yA.copy(y2);
  }
  const zA = new THREE.Vector3().crossVectors(xA, yA).normalize();
  if (zA.dot(n) < 0) zA.negate();
  yA.crossVectors(zA, xA).normalize();
  _m4.makeBasis(xA.normalize(), yA, zA);
  _eu.setFromRotationMatrix(_m4);
  pb.add(
    geo,
    color,
    [p.x + n.x * lift, p.y + n.y * lift, p.z + n.z * lift],
    [_eu.x, _eu.y, _eu.z],
    scale,
    kind,
  );
}
/** tabung tipis mengikuti jalur (u,s) di atas permukaan jubah */
function trace(
  pb: PB,
  pts: [number, number][],
  sd: number,
  r: number,
  color: number,
  kind: "lit" | "glow",
  lift = 0.008,
  n = 0,
) {
  const P: V3[] = [];
  const steps = n || pts.length;
  for (let i = 0; i < steps; i++) {
    const [u, s] = n ? pts[0]! : pts[i]!;
    if (n) {
      const k = i / (n - 1);
      const [u0, s0] = pts[0]!,
        [u1, s1] = pts[1]!;
      const f = coatFrame(sd, mix(u0, u1, k), mix(s0, s1, k));
      P.push([f.p.x + f.n.x * lift, f.p.y + f.n.y * lift, f.p.z + f.n.z * lift]);
      continue;
    }
    const f = coatFrame(sd, u, s);
    P.push([f.p.x + f.n.x * lift, f.p.y + f.n.y * lift, f.p.z + f.n.z * lift]);
  }
  pb.add(taper(P, r, r, Math.max(4, P.length * 2), 5), color, Z, Z, 1, kind);
}
const sOf = (v: number) => YOKE + v * (1 - YOKE);

export interface CoatRig {
  group: THREE.Group;
  /** mv 0..1 gerak, swing 0..1 ayunan, gust 0..1 hembusan (ulti/Sovereign) */
  update(t: number, mv: number, swing: number, gust: number): void;
}
export function buildShadowCoat(parent: THREE.Object3D, C: CoatColors): CoatRig {
  const group = new THREE.Group();
  parent.add(group);
  // ================= JUBAH PANJANG
  SURF = coatPoint;
  const pb = new PB();
  const NU = 40,
    NV = 34;
  for (const sd of [-1, 1]) {
    // kain luar hitam + lapisan dalam ungu tua (sedikit masuk ke dalam)
    pb.add(
      gridGeo(NU, NV, (u, s, o) => coatPoint(sd, u, s, o)),
      C.cloth,
    );
    pb.add(
      gridGeo(NU, NV, (u, s, o) => coatPoint(sd, u, s, o, 0.006)),
      C.lining,
    );
    // LIS EMAS: tepi depan (kerah → ujung), ujung koyak, tepi belahan punggung
    const front: V3[] = [],
      hemL: V3[] = [],
      slit: V3[] = [];
    for (let i = 0; i <= 48; i++) {
      const f = coatFrame(sd, 0.004, i / 48);
      front.push([f.p.x + f.n.x * 0.004, f.p.y, f.p.z + f.n.z * 0.004]);
    }
    for (let i = 0; i <= 120; i++) {
      const f = coatFrame(sd, i / 120, 0.997);
      hemL.push([f.p.x + f.n.x * 0.004, f.p.y + 0.004, f.p.z + f.n.z * 0.004]);
    }
    for (let i = 0; i <= 16; i++) {
      const f = coatFrame(sd, 0.996, sOf(0.55 + (i / 16) * 0.45));
      slit.push([f.p.x + f.n.x * 0.004, f.p.y, f.p.z + f.n.z * 0.004]);
    }
    pb.add(taper(front, 0.0105, 0.0105, 96, 6), C.gold);
    pb.add(taper(hemL, 0.008, 0.008, 240, 5), C.gold);
    pb.add(taper(slit, 0.007, 0.007, 32, 5), C.gold);
    // garis emas kedua di dalam tepi depan (rok) + garis rune biru sejajar
    trace(
      pb,
      [
        [0.05, sOf(0.42)],
        [0.05, sOf(0.96)],
      ],
      sd,
      0.0042,
      C.gold,
      "lit",
      0.006,
      24,
    );
    trace(
      pb,
      [
        [0.025, sOf(0.05)],
        [0.025, sOf(0.96)],
      ],
      sd,
      0.0032,
      C.rune,
      "glow",
      0.007,
      30,
    );
    // pita emas di atas ujung bawah
    const band: V3[] = [];
    for (let i = 0; i <= 40; i++) {
      const f = coatFrame(sd, 0.02 + (i / 40) * 0.96, sOf(0.86));
      band.push([f.p.x + f.n.x * 0.006, f.p.y, f.p.z + f.n.z * 0.006]);
    }
    pb.add(taper(band, 0.005, 0.005, 80, 5), C.gold);
    // ORNAMEN EMAS geometris (belah ketupat bertingkat + mata panah) di rok bawah, depan & punggung
    for (const [u, v, sc] of [
      [0.12, 0.93, 1],
      [0.86, 0.93, 1],
      [0.94, 0.8, 0.8],
      [0.12, 0.77, 0.75],
    ] as const) {
      stick(
        pb,
        plate(
          [
            [0, 0.05],
            [0.032, 0],
            [0, -0.05],
            [-0.032, 0],
          ],
          0.004,
          0.0015,
        ),
        C.gold,
        sd,
        u,
        sOf(v),
        0.007,
        "lit",
        0,
        sc,
      );
      stick(
        pb,
        plate(
          [
            [0, 0.03],
            [0.018, 0],
            [0, -0.03],
            [-0.018, 0],
          ],
          0.004,
          0.001,
        ),
        C.cloth,
        sd,
        u,
        sOf(v),
        0.011,
        "lit",
        0,
        sc,
      );
      stick(
        pb,
        plate(
          [
            [0, 0.013],
            [0.008, 0],
            [0, -0.013],
            [-0.008, 0],
          ],
          0.004,
          0.001,
        ),
        C.rune2,
        sd,
        u,
        sOf(v),
        0.013,
        "glow",
        0,
        sc,
      );
      stick(
        pb,
        plate(
          [
            [-0.03, 0],
            [0, 0.03],
            [0.03, 0],
            [0.024, 0.0],
            [0, 0.022],
            [-0.024, 0],
          ],
          0.004,
          0.001,
        ),
        C.gold,
        sd,
        u,
        sOf(v - 0.05 * sc),
        0.007,
        "lit",
        0,
        sc,
      );
    }
    // POLA SIRKUIT BIRU menyala (rok & punggung): jalur vertikal bercabang siku + simpul bulat
    for (let i = 0; i < 6; i++) {
      const u0 = 0.14 + i * 0.14 + (hash(i + sd * 9) - 0.5) * 0.04,
        v0 = 0.12 + hash(i * 2 + sd) * 0.2,
        v1 = v0 + 0.18 + hash(i + 4) * 0.14,
        du = (hash(i + 7 + sd) > 0.5 ? 1 : -1) * 0.05,
        v2 = Math.min(0.8, v1 + 0.14 + hash(i + 11) * 0.1);
      trace(
        pb,
        [
          [u0, sOf(v0)],
          [u0, sOf(v1)],
        ],
        sd,
        0.0038,
        C.rune,
        "glow",
        0.007,
        12,
      );
      trace(
        pb,
        [
          [u0, sOf(v1)],
          [u0 + du, sOf(v1 + 0.04)],
        ],
        sd,
        0.0038,
        C.rune,
        "glow",
        0.007,
        5,
      );
      trace(
        pb,
        [
          [u0 + du, sOf(v1 + 0.04)],
          [u0 + du, sOf(v2)],
        ],
        sd,
        0.0038,
        C.rune,
        "glow",
        0.007,
        8,
      );
      stick(pb, tor(0.012, 0.0032, TAU, 14), C.rune2, sd, u0 + du, sOf(v2 + 0.012), 0.008, "glow");
    }
  }
  // REVISI v43: DETAIL PUNGGUNG seperti ilustrasi — sabuk hitam berlis emas + gesper belah ketupat, rantai perak
  //  melintang punggung atas di antara dua kancing emas, sirkuit biru tegak di tengah punggung.
  {
    const sW = sOf(0.31);
    const dia = (w: number, h: number) =>
      plate(
        [
          [0, h],
          [w, 0],
          [0, -h],
          [-w, 0],
        ],
        0.004,
        0.0015,
      );
    for (const sd of [-1, 1]) {
      const belt: V3[] = [],
        bt: V3[] = [],
        bb: V3[] = [];
      for (let i = 0; i <= 28; i++) {
        const f = coatFrame(sd, 0.45 + (i / 28) * 0.555, sW);
        belt.push([f.p.x + f.n.x * 0.01, f.p.y, f.p.z + f.n.z * 0.01]);
        bt.push([f.p.x + f.n.x * 0.016, f.p.y + 0.016, f.p.z + f.n.z * 0.016]);
        bb.push([f.p.x + f.n.x * 0.016, f.p.y - 0.016, f.p.z + f.n.z * 0.016]);
      }
      pb.add(taper(belt, 0.017, 0.017, 56, 6), C.cloth2);
      pb.add(taper(bt, 0.0045, 0.0045, 56, 5), C.gold);
      pb.add(taper(bb, 0.0045, 0.0045, 56, 5), C.gold);
      // kancing emas di tulang belikat (pengait rantai)
      stick(pb, dia(0.024, 0.034), C.gold, sd, 0.78, sOf(0.045), 0.012);
      stick(pb, dia(0.011, 0.016), C.rune2, sd, 0.78, sOf(0.045), 0.017, "glow");
      // sirkuit biru tegak di punggung atas + cabang siku ke bahu
      trace(
        pb,
        [
          [0.93, sOf(0.02)],
          [0.93, sOf(0.28)],
        ],
        sd,
        0.0036,
        C.rune,
        "glow",
        0.009,
        16,
      );
      trace(
        pb,
        [
          [0.93, sOf(0.1)],
          [0.82, sOf(0.15)],
        ],
        sd,
        0.0034,
        C.rune,
        "glow",
        0.009,
        6,
      );
      trace(
        pb,
        [
          [0.82, sOf(0.15)],
          [0.82, sOf(0.26)],
        ],
        sd,
        0.0034,
        C.rune,
        "glow",
        0.009,
        8,
      );
      stick(pb, tor(0.011, 0.003, TAU, 14), C.rune2, sd, 0.82, sOf(0.27), 0.009, "glow");
    }
    // gesper belah ketupat di tengah punggung
    stick(pb, dia(0.036, 0.03), C.gold, 1, 0.995, sW, 0.03);
    stick(pb, dia(0.018, 0.015), C.rune2, 1, 0.995, sW, 0.036, "glow");
    // rantai melintang punggung atas, melengkung ke bawah
    const a = coatFrame(-1, 0.78, sOf(0.045)).p,
      b = coatFrame(1, 0.78, sOf(0.045)).p;
    const NL = 17;
    for (let i = 0; i < NL; i++) {
      const k = (i + 0.5) / NL,
        sg = Math.sin(k * PI);
      pb.add(
        tor(0.0095, 0.0026, TAU, 10),
        0xa9b0c2,
        [mix(a.x, b.x, k), mix(a.y, b.y, k) - 0.07 * sg, mix(a.z, b.z, k) - 0.012 - 0.03 * sg],
        [i % 2 ? PI / 2 : 0, 0, 0],
      );
    }
  }
  const coatMesh = pb.build(group);
  // ================= JUBAH BAHU (CAPE)
  SURF = capePoint;
  const cb = new PB();
  for (const sd of [-1, 1]) {
    cb.add(
      gridGeo(36, 30, (u, s, o) => capePoint(sd, u, s, o)),
      C.cloth,
    );
    cb.add(
      gridGeo(36, 30, (u, s, o) => capePoint(sd, u, s, o, 0.008)),
      C.lining,
    );
    // lis emas tebal: tepi depan, ujung koyak, tepi belakang + garis emas kedua di dalam
    const fr: V3[] = [],
      hem: V3[] = [],
      bk: V3[] = [];
    for (let i = 0; i <= 40; i++) {
      const f = coatFrame(sd, 0.004, i / 40);
      fr.push([f.p.x + f.n.x * 0.005, f.p.y, f.p.z + f.n.z * 0.005]);
    }
    for (let i = 0; i <= 140; i++) {
      const f = coatFrame(sd, i / 140, 0.996);
      hem.push([f.p.x + f.n.x * 0.005, f.p.y + 0.004, f.p.z + f.n.z * 0.005]);
    }
    for (let i = 0; i <= 40; i++) {
      const f = coatFrame(sd, 0.996, i / 40);
      bk.push([f.p.x + f.n.x * 0.005, f.p.y, f.p.z + f.n.z * 0.005]);
    }
    cb.add(taper(fr, 0.012, 0.012, 80, 6), C.gold);
    cb.add(taper(hem, 0.01, 0.01, 280, 6), C.gold);
    cb.add(taper(bk, 0.01, 0.01, 80, 6), C.gold);
    trace(
      cb,
      [
        [0.06, 0.2],
        [0.06, 0.9],
      ],
      sd,
      0.0045,
      C.gold,
      "lit",
      0.007,
      24,
    );
    // ornamen emas di dekat ujung (seperti ilustrasi) + permata biru
    for (const [u, v, sc] of [
      [0.2, 0.86, 1.1],
      [0.62, 0.82, 1],
    ] as const) {
      stick(
        cb,
        plate(
          [
            [0, 0.06],
            [0.036, 0],
            [0, -0.06],
            [-0.036, 0],
          ],
          0.004,
          0.0015,
        ),
        C.gold,
        sd,
        u,
        v,
        0.008,
        "lit",
        0,
        sc,
      );
      stick(
        cb,
        plate(
          [
            [0, 0.036],
            [0.02, 0],
            [0, -0.036],
            [-0.02, 0],
          ],
          0.004,
          0.001,
        ),
        C.cloth,
        sd,
        u,
        v,
        0.012,
        "lit",
        0,
        sc,
      );
      stick(
        cb,
        plate(
          [
            [0, 0.014],
            [0.008, 0],
            [0, -0.014],
            [-0.008, 0],
          ],
          0.004,
          0.001,
        ),
        C.rune2,
        sd,
        u,
        v,
        0.014,
        "glow",
        0,
        sc,
      );
      stick(
        cb,
        plate(
          [
            [-0.034, 0],
            [0, 0.034],
            [0.034, 0],
            [0.027, 0.0],
            [0, 0.025],
            [-0.027, 0],
          ],
          0.004,
          0.001,
        ),
        C.gold,
        sd,
        u,
        v - 0.07 * sc,
        0.008,
        "lit",
        0,
        sc,
      );
    }
    // sirkuit biru di permukaan cape
    for (let i = 0; i < 4; i++) {
      const u0 = 0.15 + i * 0.22 + (hash(i * 5 + sd) - 0.5) * 0.05,
        v0 = 0.3 + hash(i + 2 * sd) * 0.15,
        v1 = v0 + 0.2 + hash(i + 9) * 0.12,
        du = (i % 2 ? 1 : -1) * 0.06;
      trace(
        cb,
        [
          [u0, v0],
          [u0, v1],
        ],
        sd,
        0.0038,
        C.rune,
        "glow",
        0.008,
        10,
      );
      trace(
        cb,
        [
          [u0, v1],
          [u0 + du, v1 + 0.05],
        ],
        sd,
        0.0038,
        C.rune,
        "glow",
        0.008,
        5,
      );
      trace(
        cb,
        [
          [u0 + du, v1 + 0.05],
          [u0 + du, Math.min(0.78, v1 + 0.2)],
        ],
        sd,
        0.0038,
        C.rune,
        "glow",
        0.008,
        8,
      );
      stick(
        cb,
        tor(0.012, 0.0032, TAU, 14),
        C.rune2,
        sd,
        u0 + du,
        Math.min(0.79, v1 + 0.21),
        0.009,
        "glow",
      );
    }
  }
  const capeMesh = cb.build(group);
  SURF = coatPoint;
  // ---------- animasi kain per-vertex
  type Anim = {
    geo: THREE.BufferGeometry;
    base: Float32Array;
    w: Float32Array;
    rx: Float32Array;
    rz: Float32Array;
    ph: Float32Array;
    fr: Float32Array;
    amp: number;
  };
  const anims: Anim[] = [];
  const rig = (root: THREE.Object3D, HH: number, amp: number, top: number) =>
    root.traverse((o) => {
      const me = o as THREE.Mesh;
      if (!me.isMesh) return;
      me.frustumCulled = false;
      const geo = me.geometry,
        pa = geo.getAttribute("position") as THREE.BufferAttribute;
      pa.setUsage(THREE.DynamicDrawUsage);
      const base = new Float32Array(pa.array as Float32Array),
        n = pa.count;
      const w = new Float32Array(n),
        rx = new Float32Array(n),
        rz = new Float32Array(n),
        ph = new Float32Array(n),
        fr = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const x = base[i * 3]!,
          y = base[i * 3 + 1]!,
          z = base[i * 3 + 2]!;
        // jubah panjang: bagian dada diam (pas badan), hanya rok yang berkibar
        const v = clamp01((top - y) / (HH - (top < -0.1 ? -top : 0)));
        w[i] = v * v;
        const dx = x,
          dz = z - 0.05,
          L = Math.hypot(dx, dz) || 1;
        rx[i] = dx / L;
        rz[i] = dz / L;
        ph[i] = Math.atan2(dx, dz);
        fr[i] = Math.max(0, dz / L); // 1 = panel depan
      }
      anims.push({ geo, base, w, rx, rz, ph, fr, amp });
    });
  rig(coatMesh, H, 0.8, -0.45);
  rig(capeMesh, HC, 1.25, 0.0);
  let lastT = -1;
  return {
    group,
    update(t, mv, swing, gust) {
      if (!group.visible || t === lastT) return;
      lastT = t;
      const drag = mv * 0.16 + swing * 0.07 + gust * 0.14;
      for (const A of anims) {
        const amp = (1 + mv * 0.8 + gust * 2.2) * A.amp;
        const pa = A.geo.getAttribute("position") as THREE.BufferAttribute,
          arr = pa.array as Float32Array,
          b = A.base;
        for (let i = 0, n = A.w.length; i < n; i++) {
          const w = A.w[i]!;
          if (w < 1e-4) continue;
          const ph = A.ph[i]!,
            f = A.fr[i]!;
          const wave =
            (0.016 * Math.sin(t * 2.4 + ph * 1.6 + w * 5) +
              0.01 * Math.sin(t * 3.9 - ph * 2.7 + w * 3)) *
            amp *
            w;
          const flare = gust * 0.12 * w;
          const back = drag * w * (0.75 - 0.55 * f);
          arr[i * 3] =
            b[i * 3]! + A.rx[i]! * (wave + flare) + Math.sign(A.rx[i]!) * drag * 0.25 * f * w;
          arr[i * 3 + 1] = b[i * 3 + 1]! + (drag * 0.3 + gust * 0.08) * w;
          arr[i * 3 + 2] = b[i * 3 + 2]! + A.rz[i]! * (wave + flare) - back;
        }
        pa.needsUpdate = true;
      }
    },
  };
}

// ------------------------------------------------------------------ TUDUNG
/** REVISI v42: tudung KAIN lebih besar & lemas (tidak lagi seperti helm): kain jatuh dari puncak lancip ke belakang,
 *  tepi depan bergulung tebal berlis emas yang membingkai wajah sampai rahang, lalu melebar menjadi kerudung yang
 *  menutupi leher & bahu di balik kerah tinggi. Bukaan wajah dilebarkan → wajah, poni & mata terlihat jelas. */
const HCN = new THREE.Vector3(0, 0.03, -0.028);
const PEAK = new THREE.Vector3(0, 0.66, -0.75).normalize();
/** titik tudung. c: 0..1 mengelilingi kepala (mulai dari tepi bukaan kanan), s: 0 puncak → 1 ujung juntaian */
function hoodPoint(c: number, s: number, out: THREE.Vector3, inset = 0) {
  const SE = 0.58,
    thEq = 0.6 * PI;
  const rx = 0.212 - inset,
    ry = 0.222 - inset,
    rz = 0.232 - inset;
  // setengah lebar bukaan wajah (radian) sebagai fungsi sudut dari puncak
  // REVISI v44: bukaan wajah dipersempit (1.12 → 0.9 rad) → tudung lebih menutupi sisi wajah
  const open = (th: number) => 0.9 * sm(0.15 * PI, 0.42 * PI, th);
  if (s < SE) {
    const th = (s / SE) * thEq;
    const w = open(th);
    const phi = w + c * (TAU - 2 * w);
    out.set(
      Math.sin(th) * Math.sin(phi) * rx,
      Math.cos(th) * ry,
      Math.sin(th) * Math.cos(phi) * rz,
    );
    // lipatan kain lembut: gelombang menurun dari puncak ke sisi & belakang (bukan permukaan bola licin)
    const back = 1 - Math.max(0, Math.cos(phi));
    const fold =
      1 +
      0.03 * Math.sin(phi * 6 + th * 4) * Math.sin(th) * back +
      0.018 * Math.sin(phi * 11 - th * 3) * Math.sin(th) * back;
    out.multiplyScalar(fold);
    // kain mengendur di samping kepala (menggembung keluar) & tepi depan menjorok menaungi dahi
    out.x *= 1 + 0.06 * sm(0.25 * PI, 0.55 * PI, th) * back;
    const cf = Math.max(0, Math.cos(phi));
    // REVISI v44: tepi depan lebih menjorok & lebih rendah → menaungi dahi sampai alis (wajah lebih tertutup bayangan)
    out.z += 0.085 * cf * cf * sm(0.06 * PI, 0.3 * PI, th) * (1 - sm(0.4 * PI, 0.58 * PI, th));
    out.y -= 0.035 * cf * sm(0.1 * PI, 0.3 * PI, th);
  } else {
    // REVISI v44: kerudung kini PENDEK & MERAPAT ke leher sehingga seluruhnya TERSIMPAN DI DALAM KERAH TINGGI (dulu
    //  melebar 0.39 & turun 0.27 → menembus keluar kerah jadi sayap kain aneh di punggung)
    const k = (s - SE) / (1 - SE);
    const w = open(thEq) + 0.2 * k;
    const phi = w + c * (TAU - 2 * w);
    const se = Math.sin(thEq);
    const fold = 1 + 0.025 * k * Math.sin(phi * 5 + 0.5) + 0.012 * k * Math.sin(phi * 12);
    out.set(
      Math.sin(phi) * (rx * se - 0.03 * k) * fold,
      Math.cos(thEq) * ry - k * 0.075,
      Math.cos(phi) * (rz * se - 0.035 * k) * fold - 0.01 * k,
    );
  }
  // ujung lancip tudung jatuh melengkung ke belakang (kain lemas)
  const n = out.clone().normalize(),
    dd = n.dot(PEAK);
  if (dd > 0.45) {
    const q = (dd - 0.45) / 0.55;
    out.addScaledVector(PEAK, 0.12 * Math.pow(q, 2.6));
    out.y -= 0.06 * Math.pow(q, 5);
    out.z -= 0.07 * Math.pow(q, 4);
  }
  out.add(HCN);
  return out;
}
/** helai rambut runcing: tumbuh dari (a) melengkung ke ujung (b) */
function lock(pb: PB, pts: V3[], r0: number, col: number) {
  pb.add(taper(pts, r0, 0.0025, 16, 8), col);
}
export function buildShadowHood(
  head: THREE.Object3D,
  torso: THREE.Object3D,
  C: CoatColors & { hair: number; hair2: number; inner: number; chain: number; gem: number },
) {
  const hood = new THREE.Group();
  head.add(hood);
  const pb = new PB();
  pb.add(
    gridGeo(96, 56, (c, s, o) => hoodPoint(c, s, o)),
    C.cloth,
  );
  pb.add(
    gridGeo(96, 56, (c, s, o) => hoodPoint(c, s, o, 0.007)),
    C.inner,
  );
  // tepi depan BERGULUNG tebal (kain dilipat) + lis EMAS di atasnya, membingkai wajah sampai ke kerudung
  const edge = (off: number): V3[] => {
    const E: V3[] = [];
    for (let i = 0; i <= 80; i++) {
      const k = i / 80,
        s = k < 0.5 ? mix(1, 0.14, k * 2) : mix(0.14, 1, (k - 0.5) * 2),
        c = k < 0.5 ? 0.0 : 1.0;
      const p = hoodPoint(c, s, new THREE.Vector3(), off);
      E.push([p.x, p.y, p.z]);
    }
    return E;
  };
  pb.add(taper(edge(-0.002), 0.013, 0.013, 160, 8), C.cloth);
  pb.add(taper(edge(-0.012), 0.0065, 0.0065, 160, 6), C.gold);
  pb.add(taper(edge(0.004), 0.0045, 0.0045, 160, 6), C.gold);
  // rune biru tipis sejajar lis di sisi tudung
  {
    const R: V3[] = [];
    for (let i = 0; i <= 40; i++) {
      const p = hoodPoint(0.07, mix(0.3, 0.95, i / 40), new THREE.Vector3(), -0.003);
      R.push([p.x, p.y, p.z]);
    }
    pb.add(taper(R, 0.0028, 0.0028, 60, 5), C.rune, Z, Z, 1, "glow");
    const L: V3[] = R.map(([x, y, z]) => [-x, y, z]);
    pb.add(taper(L, 0.0028, 0.0028, 60, 5), C.rune, Z, Z, 1, "glow");
  }
  pb.build(hood);
  // ===== RAMBUT HITAM HD di bawah tudung: poni berhelai runcing menutup dahi + helai samping membingkai pipi
  const hp = new PB();
  hp.add(
    new THREE.SphereGeometry(0.168, 32, 16, 0, TAU, 0, 0.5 * PI),
    C.hair,
    [0, 0.035, -0.028],
    [-0.35, 0, 0],
    [1.0, 0.95, 1.02],
  );
  const scalp = (ax: number, el: number, rr: number): V3 => [
    Math.sin(ax) * Math.cos(el) * rr,
    0.04 + Math.sin(el) * rr * 0.95,
    -0.02 + Math.cos(ax) * Math.cos(el) * rr,
  ];
  for (let i = 0; i < 11; i++) {
    const u = (i - 5) / 5,
      ax = u * 0.78,
      x = Math.sin(ax) * 0.16,
      len = 0.05 + (1 - Math.abs(u)) * 0.05 + hash(i + 3) * 0.018;
    const tipX = x * 1.08 + (i % 2 ? 0.018 : -0.018) * (1 - Math.abs(u) * 0.4);
    lock(
      hp,
      [
        scalp(ax, 1.0, 0.168),
        [x * 1.03, 0.115, 0.152 + (1 - Math.abs(u)) * 0.014],
        [tipX, 0.105 - len, 0.163 + (1 - Math.abs(u)) * 0.008],
      ],
      0.03,
      i % 3 ? C.hair : C.hair2,
    );
  }
  for (const sd of [-1, 1]) {
    lock(
      hp,
      [
        scalp(sd * 1.0, 0.7, 0.17),
        [sd * 0.158, 0.0, 0.09],
        [sd * 0.15, -0.1, 0.085],
        [sd * 0.14, -0.17, 0.075],
      ],
      0.028,
      C.hair,
    );
    lock(
      hp,
      [scalp(sd * 1.28, 0.6, 0.17), [sd * 0.172, -0.03, 0.035], [sd * 0.166, -0.13, 0.03]],
      0.026,
      C.hair2,
    );
  }
  // kilau rambut biru tipis
  for (let i = 0; i < 4; i++)
    hp.add(
      taper(
        [
          [(i - 1.5) * 0.045, 0.12, 0.15],
          [(i - 1.5) * 0.05, 0.085, 0.168],
        ],
        0.004,
        0.0015,
        6,
        4,
      ),
      0x34477e,
    );
  // anting kristal biru menjuntai (telinga kanan)
  hp.add(
    taper(
      [
        [-0.152, -0.06, 0.0],
        [-0.152, -0.105, 0.0],
      ],
      0.0028,
      0.0028,
      4,
      3,
    ),
    C.chain,
  ).add(gem(0.011, 0.045), C.rune2, [-0.152, -0.13, 0.0], Z, 1, "glow");
  hp.build(hood);
  // ===== KERAH TINGGI berdiri melebar (luar hitam, dalam UNGU, bibir emas) — terbuka di depan seperti ilustrasi
  const collar = new THREE.Group();
  torso.add(collar);
  const cp = new PB();
  const colPt = (c: number, s: number, o: THREE.Vector3, inset = 0) => {
    const ph0 = 0.62,
      phi = ph0 + c * (TAU - 2 * ph0);
    const back = Math.max(0, -Math.cos(phi));
    // REVISI v44: kerah TINGGI & MELEBAR seperti ilustrasi — bagian belakang justru paling tinggi & lebar sehingga
    //  tudung duduk DI DALAM kerah (dulu belakang kerah lebih rendah & sempit → tudung menyembul keluar)
    const r = mix(0.112, 0.235 + 0.06 * back, Math.pow(s, 1.1)) - inset,
      y = 0.45 + s * (0.2 + 0.07 * back);
    o.set(Math.sin(phi) * r * 1.1, y, Math.cos(phi) * r * 0.95 - 0.012 - 0.025 * s * back);
    return o;
  };
  cp.add(
    gridGeo(72, 16, (c, s, o) => colPt(c, s, o)),
    C.cloth,
  );
  cp.add(
    gridGeo(72, 16, (c, s, o) => colPt(c, s, o, 0.008)),
    C.lining,
  );
  const lip: V3[] = [];
  for (let i = 0; i <= 60; i++) {
    const p = colPt(i / 60, 1, new THREE.Vector3(), -0.002);
    lip.push([p.x, p.y, p.z]);
  }
  cp.add(taper(lip, 0.0105, 0.0105, 160, 8), C.gold);
  // REVISI v44: lis emas tipis kedua di sisi dalam kerah + garis rune biru sejajar → kerah lebih HD
  {
    const lip2: V3[] = [],
      rn: V3[] = [];
    for (let i = 0; i <= 60; i++) {
      const p = colPt(i / 60, 0.9, new THREE.Vector3(), 0.01);
      lip2.push([p.x, p.y, p.z]);
      const q = colPt(i / 60, 0.78, new THREE.Vector3(), -0.003);
      rn.push([q.x, q.y, q.z]);
    }
    cp.add(taper(lip2, 0.0045, 0.0045, 160, 6), C.gold);
    cp.add(taper(rn, 0.0025, 0.0025, 160, 5), C.rune, Z, Z, 1, "glow");
  }
  for (const sd of [-1, 1]) {
    const f: V3[] = [];
    for (let i = 0; i <= 12; i++) {
      const p = colPt(sd > 0 ? 0 : 1, i / 12, new THREE.Vector3(), -0.002);
      f.push([p.x, p.y, p.z]);
    }
    cp.add(taper(f, 0.0095, 0.0095, 24, 6), C.gold);
  }
  // kemeja hitam berkerah tinggi di bawahnya (menutup leher)
  cp.add(new THREE.CylinderGeometry(0.066, 0.078, 0.13, 24, 1, true), 0x0c0d12, [0, 0.52, 0.0]).add(
    tor(0.068, 0.006, TAU, 24),
    C.gold,
    [0, 0.585, 0.0],
    [PI / 2, 0, 0],
    [1, 1, 1],
  );
  // BROS: permata ungu-biru berbingkai emas di leher
  cp.add(
    plate(
      [
        [0, 0.05],
        [0.032, 0],
        [0, -0.05],
        [-0.032, 0],
      ],
      0.01,
      0.003,
    ),
    C.gold,
    [0, 0.47, 0.128],
    [0.1, 0, 0],
  )
    .add(
      plate(
        [
          [0, 0.036],
          [0.022, 0],
          [0, -0.036],
          [-0.022, 0],
        ],
        0.008,
        0.002,
      ),
      0x0a0a10,
      [0, 0.47, 0.135],
      [0.1, 0, 0],
    )
    .add(gem(0.017, 0.058, 0.5), C.gem, [0, 0.47, 0.142], Z, 1, "glow");
  cp.build(collar);
  void box;
  void cone;
  void sph;
  void oct;
  return { hood, collar };
}