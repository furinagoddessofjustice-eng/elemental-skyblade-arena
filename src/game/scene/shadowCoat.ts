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
/** Tinggi jubah (dari puncak bahu ke ujung bawah) dalam koordinat grup jubah. */
const H = 1.34;
const YOKE = 0.1;
/** ujung koyak: gigi runcing tak beraturan, per sisi */
function tatter(u: number, sd: number) {
  const n = 7,
    f = u * n + (sd > 0 ? 0.35 : 0.8),
    i = Math.floor(f),
    fr = f - i;
  const tri = 1 - Math.abs(fr * 2 - 1);
  const amp = 0.03 + 0.11 * hash(i * 3.1 + sd * 17);
  const edge = sm(0, 0.06, u) * (1 - 0.4 * sm(0.94, 1, u));
  return amp * Math.pow(tri, 1.6) * edge;
}
/** titik permukaan jubah. sd = sisi (+1 kiri karakter / +x), u: 0 tepi depan → 1 belahan punggung, s: 0 kerah → 1 ujung. */
export function coatPoint(sd: number, u: number, s: number, out: THREE.Vector3, inset = 0) {
  let y: number, rx: number, rz: number, cz: number, v: number;
  if (s < YOKE) {
    // pundak: dari leher melengkung turun ke ujung bahu
    const w = Math.sin((s / YOKE) * PI * 0.5);
    v = 0;
    y = mix(0.14, 0.03, s / YOKE);
    rx = mix(0.11, 0.335, w);
    rz = mix(0.1, 0.172, w);
    cz = 0.065;
  } else {
    v = (s - YOKE) / (1 - YOKE);
    y = 0.03 - v * H - tatter(u, sd) * sm(0.8, 1, v);
    rx = 0.335 + 0.03 * v + 0.27 * Math.pow(v, 1.6);
    rz = 0.172 + 0.04 * v + 0.2 * Math.pow(v, 1.5);
    cz = 0.065 - 0.07 * v;
  }
  const phiF = 0.4 + 0.46 * sm(0.0, 0.42, v) + 0.06 * sm(0.6, 1, v);
  const phiB = PI - (0.012 + 0.12 * sm(0.5, 1, v));
  const phi = mix(phiF, phiB, u);
  // lipatan kain lembar besar (makin dalam ke bawah), tidak di tepi depan
  const pleat = (0.022 * Math.pow(v, 0.85) * Math.sin(u * TAU * 3.5 + sd * 0.7) + 0.008 * v * Math.sin(u * TAU * 9.0 + 1.3)) * sm(0.02, 0.12, u);
  const k = 1 + (pleat - inset) / ((rx + rz) * 0.5);
  out.set(sd * Math.sin(phi) * rx * k, y, cz + Math.cos(phi) * rz * k);
  return out;
}
/** normal kasar permukaan (ke luar) di (u,s) */
function coatFrame(sd: number, u: number, s: number) {
  const p = coatPoint(sd, u, s, new THREE.Vector3());
  const du = coatPoint(sd, Math.min(1, u + 0.01), s, new THREE.Vector3()).sub(coatPoint(sd, Math.max(0, u - 0.01), s, new THREE.Vector3())).normalize();
  const ds = coatPoint(sd, u, Math.min(1, s + 0.01), new THREE.Vector3()).sub(coatPoint(sd, u, Math.max(0, s - 0.01), new THREE.Vector3())).normalize();
  const n = new THREE.Vector3().crossVectors(ds, du).normalize();
  // pastikan menghadap keluar (menjauhi sumbu tubuh)
  const out = new THREE.Vector3(p.x, 0, p.z - 0.03);
  if (n.dot(out) < 0) n.negate();
  return { p, du, ds, n };
}
const _m4 = new THREE.Matrix4(),
  _eu = new THREE.Euler();
/** tempel primitive datar ke permukaan jubah (bidang XY primitive → bidang kain, +Z → normal keluar) */
function stick(pb: PB, geo: THREE.BufferGeometry, color: number, sd: number, u: number, s: number, lift = 0.006, kind: "lit" | "glow" = "lit", spin = 0, scale: V3 | number = 1) {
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
  pb.add(geo, color, [p.x + n.x * lift, p.y + n.y * lift, p.z + n.z * lift], [_eu.x, _eu.y, _eu.z], scale, kind);
}
/** tabung tipis mengikuti jalur (u,s) di atas permukaan jubah */
function trace(pb: PB, pts: [number, number][], sd: number, r: number, color: number, kind: "lit" | "glow", lift = 0.008, n = 0) {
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
  const pb = new PB();
  const NU = 40,
    NV = 30;
  for (const sd of [-1, 1]) {
    // kain luar hitam + lapisan dalam ungu tua (sedikit masuk ke dalam)
    pb.add(gridGeo(NU, NV, (u, s, o) => coatPoint(sd, u, s, o)), C.cloth);
    pb.add(gridGeo(NU, NV, (u, s, o) => coatPoint(sd, u, s, o, 0.007)), C.lining);
    // LIS EMAS: tepi depan (kerah → ujung), ujung koyak, tepi belahan punggung
    const front: V3[] = [],
      hemL: V3[] = [],
      slit: V3[] = [],
      band: V3[] = [];
    for (let i = 0; i <= 40; i++) {
      const s = i / 40,
        f = coatFrame(sd, 0.004, s);
      front.push([f.p.x + f.n.x * 0.004, f.p.y, f.p.z + f.n.z * 0.004]);
    }
    for (let i = 0; i <= 120; i++) {
      const u = i / 120,
        f = coatFrame(sd, u, 0.997);
      hemL.push([f.p.x + f.n.x * 0.004, f.p.y + 0.004, f.p.z + f.n.z * 0.004]);
    }
    for (let i = 0; i <= 16; i++) {
      const s = sOf(0.5 + (i / 16) * 0.5),
        f = coatFrame(sd, 0.996, s);
      slit.push([f.p.x + f.n.x * 0.004, f.p.y, f.p.z + f.n.z * 0.004]);
    }
    for (let i = 0; i <= 40; i++) {
      const u = 0.02 + (i / 40) * 0.96,
        f = coatFrame(sd, u, sOf(0.82));
      band.push([f.p.x + f.n.x * 0.006, f.p.y, f.p.z + f.n.z * 0.006]);
    }
    pb.add(taper(front, 0.011, 0.011, 80, 6), C.gold);
    pb.add(taper(hemL, 0.008, 0.008, 240, 5), C.gold);
    pb.add(taper(slit, 0.007, 0.007, 32, 5), C.gold);
    pb.add(taper(band, 0.0055, 0.0055, 80, 5), C.gold);
    // garis emas kedua di dalam tepi depan (bawah)
    trace(pb, [[0.045, sOf(0.3)], [0.045, sOf(0.95)]], sd, 0.0045, C.gold, "lit", 0.006, 24);
    // ORNAMEN EMAS geometris (belah ketupat & mata panah) di bawah, dekat tepi depan & belahan punggung
    for (const [u, v, sc] of [
      [0.1, 0.9, 1],
      [0.2, 0.92, 0.8],
      [0.86, 0.9, 1],
      [0.93, 0.76, 0.75],
      [0.1, 0.74, 0.7],
    ] as const) {
      stick(pb, plate([[0, 0.05], [0.032, 0], [0, -0.05], [-0.032, 0]], 0.004, 0.0015), C.gold, sd, u, sOf(v), 0.007, "lit", 0, sc);
      stick(pb, plate([[0, 0.028], [0.017, 0], [0, -0.028], [-0.017, 0]], 0.004, 0.001), C.cloth, sd, u, sOf(v), 0.011, "lit", 0, sc);
      stick(pb, plate([[0, 0.012], [0.007, 0], [0, -0.012], [-0.007, 0]], 0.004, 0.001), C.rune2, sd, u, sOf(v), 0.013, "glow", 0, sc);
      // mata panah di atas & bawah belah ketupat
      stick(pb, plate([[-0.03, 0], [0, 0.03], [0.03, 0], [0.024, 0.0], [0, 0.022], [-0.024, 0]], 0.004, 0.001), C.gold, sd, u, sOf(v - 0.05 * sc), 0.007, "lit", 0, sc);
      stick(pb, plate([[-0.03, 0], [0, -0.03], [0.03, 0], [0.024, 0.0], [0, -0.022], [-0.024, 0]], 0.004, 0.001), C.gold, sd, u, sOf(v + 0.05 * sc), 0.007, "lit", 0, sc);
    }
    // POLA SIRKUIT BIRU menyala: jalur vertikal bercabang + simpul bulat
    for (let i = 0; i < 6; i++) {
      const u0 = 0.12 + i * 0.145 + (hash(i + sd * 9) - 0.5) * 0.04,
        v0 = 0.28 + hash(i * 2 + sd) * 0.18,
        v1 = v0 + 0.16 + hash(i + 4) * 0.12,
        du = (hash(i + 7 + sd) > 0.5 ? 1 : -1) * 0.05,
        v2 = Math.min(0.78, v1 + 0.12 + hash(i + 11) * 0.08);
      trace(pb, [[u0, sOf(v0)], [u0, sOf(v1)]], sd, 0.0042, C.rune, "glow", 0.007, 10);
      trace(pb, [[u0, sOf(v1)], [u0 + du, sOf(v1 + 0.04)]], sd, 0.0042, C.rune, "glow", 0.007, 5);
      trace(pb, [[u0 + du, sOf(v1 + 0.04)], [u0 + du, sOf(v2)]], sd, 0.0042, C.rune, "glow", 0.007, 8);
      stick(pb, tor(0.014, 0.0035, TAU, 14), C.rune2, sd, u0 + du, sOf(v2 + 0.012), 0.008, "glow");
      stick(pb, tor(0.011, 0.0032, TAU, 12), C.rune2, sd, u0, sOf(v0 - 0.01), 0.008, "glow");
    }
    // garis rune biru sejajar lis emas (tepi depan & bawah) seperti referensi
    trace(pb, [[0.022, sOf(0.08)], [0.022, sOf(0.96)]], sd, 0.0035, C.rune, "glow", 0.007, 30);
    const rl: V3[] = [];
    for (let i = 0; i <= 40; i++) {
      const f = coatFrame(sd, 0.02 + (i / 40) * 0.96, sOf(0.8));
      rl.push([f.p.x + f.n.x * 0.007, f.p.y, f.p.z + f.n.z * 0.007]);
    }
    pb.add(taper(rl, 0.0032, 0.0032, 80, 5), C.rune, Z, Z, 1, "glow");
  }
  const built = pb.build(group);
  // ---------- animasi kain per-vertex
  type Anim = { geo: THREE.BufferGeometry; base: Float32Array; w: Float32Array; rx: Float32Array; rz: Float32Array; ph: Float32Array; fr: Float32Array };
  const anims: Anim[] = [];
  built.traverse((o) => {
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
      const v = clamp01((0.03 - y) / H);
      w[i] = v * v;
      const dx = x,
        dz = z - 0.03,
        L = Math.hypot(dx, dz) || 1;
      rx[i] = dx / L;
      rz[i] = dz / L;
      ph[i] = Math.atan2(dx, dz);
      fr[i] = Math.max(0, dz / L); // 1 = panel depan
    }
    anims.push({ geo, base, w, rx, rz, ph, fr });
  });
  let lastT = -1;
  return {
    group,
    update(t, mv, swing, gust) {
      if (!group.visible || t === lastT) return;
      lastT = t;
      const drag = mv * 0.16 + swing * 0.07 + gust * 0.14;
      const amp = 1 + mv * 0.8 + gust * 2.2;
      for (const A of anims) {
        const pa = A.geo.getAttribute("position") as THREE.BufferAttribute,
          arr = pa.array as Float32Array,
          b = A.base;
        for (let i = 0, n = A.w.length; i < n; i++) {
          const w = A.w[i]!;
          if (w < 1e-4) continue;
          const ph = A.ph[i]!,
            f = A.fr[i]!;
          const wave = (0.016 * Math.sin(t * 2.4 + ph * 1.6 + w * 5) + 0.01 * Math.sin(t * 3.9 - ph * 2.7 + w * 3)) * amp * w;
          const flare = gust * 0.12 * w;
          const back = drag * w * (0.75 - 0.55 * f);
          arr[i * 3] = b[i * 3]! + A.rx[i]! * (wave + flare) + Math.sign(A.rx[i]!) * drag * 0.25 * f * w;
          arr[i * 3 + 1] = b[i * 3 + 1]! + (drag * 0.3 + gust * 0.08) * w;
          arr[i * 3 + 2] = b[i * 3 + 2]! + A.rz[i]! * (wave + flare) - back;
        }
        pa.needsUpdate = true;
      }
    },
  };
}

// ------------------------------------------------------------------ TUDUNG
const HC = new THREE.Vector3(0, 0.035, -0.02);
const PEAK = new THREE.Vector3(0, 0.78, -0.62).normalize();
/** titik tudung. c: 0..1 mengelilingi kepala (mulai dari tepi bukaan kanan), s: 0 puncak → 1 ujung juntaian */
function hoodPoint(c: number, s: number, out: THREE.Vector3, inset = 0) {
  const SE = 0.6,
    thEq = 0.56 * PI;
  const rx = 0.2 - inset,
    ry = 0.208 - inset,
    rz = 0.218 - inset;
  if (s < SE) {
    const th = (s / SE) * thEq;
    const w = 1.02 * sm(0.17 * PI, 0.46 * PI, th);
    const phi = w + c * (TAU - 2 * w);
    out.set(Math.sin(th) * Math.sin(phi) * rx, Math.cos(th) * ry, Math.sin(th) * Math.cos(phi) * rz);
    // lipatan halus kain
    const wr = 1 + (0.035 * Math.sin(phi * 7 + th * 5) * Math.sin(th) * (1 - Math.max(0, Math.cos(phi))) ) * 0.2;
    out.multiplyScalar(wr);
    // tepi depan menjorok ke depan menaungi dahi
    const cf = Math.max(0, Math.cos(phi));
    out.z += 0.04 * cf * cf * sm(0.1 * PI, 0.32 * PI, th) * (1 - sm(0.42 * PI, 0.56 * PI, th));
    out.y -= 0.012 * cf * sm(0.15 * PI, 0.3 * PI, th);
  } else {
    const k = (s - SE) / (1 - SE);
    const w = 1.02 + 0.32 * k;
    const phi = w + c * (TAU - 2 * w);
    const se = Math.sin(thEq);
    const fold = 1 + 0.06 * k * Math.sin(phi * 5 + 0.5);
    out.set(
      Math.sin(phi) * (rx * se + 0.1 * k + 0.07 * k * k) * fold,
      Math.cos(thEq) * ry - k * 0.3,
      Math.cos(phi) * (rz * se + 0.08 * k + 0.05 * k * k) * fold - 0.035 * k,
    );
  }
  // ujung lancip tudung jatuh melengkung ke belakang (kain lemas)
  const n = out.clone().normalize(),
    dd = n.dot(PEAK);
  if (dd > 0.5) {
    const q = (dd - 0.5) / 0.5;
    out.addScaledVector(PEAK, 0.15 * Math.pow(q, 2.4));
    out.y -= 0.05 * Math.pow(q, 5);
    out.z -= 0.05 * Math.pow(q, 4);
  }
  out.add(HC);
  return out;
}
export function buildShadowHood(head: THREE.Object3D, torso: THREE.Object3D, C: CoatColors & { hair: number; inner: number; chain: number }) {
  const hood = new THREE.Group();
  head.add(hood);
  const pb = new PB();
  pb.add(gridGeo(64, 40, (c, s, o) => hoodPoint(c, s, o)), C.cloth);
  pb.add(gridGeo(64, 40, (c, s, o) => hoodPoint(c, s, o, 0.008)), C.inner);
  // lis emas tipis di bukaan wajah (kanan naik → puncak dahi → kiri turun)
  const edge: V3[] = [];
  for (let i = 0; i <= 60; i++) {
    const k = i / 60,
      s = k < 0.5 ? mix(1, 0.2, k * 2) : mix(0.2, 1, (k - 0.5) * 2),
      c = k < 0.5 ? 0.0 : 1.0;
    const p = hoodPoint(c, s, new THREE.Vector3(), -0.004);
    edge.push([p.x, p.y, p.z]);
  }
  pb.add(taper(edge, 0.007, 0.007, 120, 6), C.gold);
  // rambut HITAM di bawah tudung: tudung kepala + poni menutup dahi + helai samping
  pb.add(new THREE.SphereGeometry(0.166, 28, 14, 0, TAU, 0, 0.42 * PI), C.hair, [0, 0.03, -0.03], [-0.5, 0, 0], [1.0, 0.95, 1.0]);
  // poni tipis menutup dahi saja (tidak menutupi mata)
  for (const [x, y, rz, len] of [
    [0.07, 0.115, 0.3, 0.075],
    [0.035, 0.125, 0.12, 0.085],
    [0.0, 0.128, 0.0, 0.08],
    [-0.035, 0.125, -0.12, 0.085],
    [-0.07, 0.115, -0.3, 0.075],
    [0.11, 0.08, 0.55, 0.09],
    [-0.11, 0.08, -0.55, 0.09],
  ] as const)
    pb.add(cone(0.024, len, 6), C.hair, [x, y, 0.135], [-2.98, 0, rz]);
  // helai panjang keluar dari sisi tudung
  pb.add(taper([[0.15, -0.02, 0.06], [0.165, -0.12, 0.07], [0.16, -0.22, 0.05]], 0.026, 0.004, 8, 5), C.hair);
  pb.add(taper([[-0.15, -0.02, 0.06], [-0.165, -0.12, 0.07], [-0.16, -0.22, 0.05]], 0.026, 0.004, 8, 5), C.hair);
  // anting kristal biru menjuntai (telinga kanan)
  pb.add(taper([[-0.152, -0.06, 0.0], [-0.152, -0.11, 0.0]], 0.003, 0.003, 4, 3), C.chain).add(gem(0.011, 0.045), C.rune2, [-0.152, -0.135, 0.0], Z, 1, "glow");
  pb.build(hood);
  // KERAH TINGGI berdiri melebar (luar hitam, dalam ungu, bibir emas) — seperti referensi
  const collar = new THREE.Group();
  torso.add(collar);
  const cp = new PB();
  const colPt = (c: number, s: number, o: THREE.Vector3, inset = 0) => {
    const ph0 = 0.95,
      phi = ph0 + c * (TAU - 2 * ph0);
    const r = mix(0.1, 0.19, Math.pow(s, 1.3)) - inset,
      y = 0.47 + s * 0.22;
    const back = Math.max(0, -Math.cos(phi));
    o.set(Math.sin(phi) * r * 1.08, y + 0.04 * back * s, Math.cos(phi) * r * 0.95 - 0.01 - 0.03 * s * back);
    return o;
  };
  cp.add(gridGeo(40, 8, (c, s, o) => colPt(c, s, o)), C.cloth);
  cp.add(gridGeo(40, 8, (c, s, o) => colPt(c, s, o, 0.008)), C.lining);
  const lip: V3[] = [];
  for (let i = 0; i <= 50; i++) {
    const p = colPt(i / 50, 1, new THREE.Vector3(), -0.002);
    lip.push([p.x, p.y, p.z]);
  }
  cp.add(taper(lip, 0.01, 0.01, 100, 6), C.gold);
  for (const sd of [-1, 1]) {
    const f: V3[] = [];
    for (let i = 0; i <= 10; i++) {
      const p = colPt(sd > 0 ? 0 : 1, i / 10, new THREE.Vector3(), -0.002);
      f.push([p.x, p.y, p.z]);
    }
    cp.add(taper(f, 0.009, 0.009, 20, 6), C.gold);
  }
  // permata biru berbingkai emas di dada (bros kerah)
  cp.add(plate([[0, 0.045], [0.03, 0], [0, -0.045], [-0.03, 0]], 0.01, 0.003), C.gold, [0, 0.43, 0.135], [0.12, 0, 0])
    .add(gem(0.018, 0.06, 0.5), C.rune2, [0, 0.43, 0.145], Z, 1, "glow")
    .add(oct(0.008), C.gold, [0, 0.475, 0.13]);
  cp.build(collar);
  void box;
  return { hood, collar };
}