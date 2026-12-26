// FILE: src/game/scene/urukLife.ts  (salin SEMUA isi di bawah baris ini, Ctrl+A → Delete → tempel)
// Source path: src/game/scene/urukLife.ts

// REVISI JELAJAH URUK HD v2 (kehidupan kota yang lues & tidak kaku):
//  - WARGA URUK: berjalan di jalur lengkung kota, melangkah berbobot dengan ayunan lengan-tungkai terkoordinasi,
//    membawa guci/beban, pedagang di kios, petani di sawah/ladang.
//  - PATROLI PRAJURIT BABILONIA: formasi berbaris tegak di atas dinding tembok, jalan melingkar & pelataran istana,
//    membawa tombak perunggu tegak & perisai bundar, helm runcing bertingkat.
//  - KERETA KUDA: kuda berderap (4 tungkai bergerak bergantian alami), roda berputar, kusir memegang tali kekang.
//  - AULA SINGGASANA RAJA: Gilgamesh duduk bersandar di singgasana emas, melirik ke arah pemain saat mendekat,
//    Siduri memegang lempeng tanah liat dengan napas lembut, dan penjaga istana berdiri tegap.
// REVISI URUK HD v3: warga berperan (pembeli yang menawar di kios, pembawa air yang mengisi guci di kanal, penyapu di
//    depan rumah, bangsawan yang berhenti & membungkuk ke puncak istana di jembatan), pos penjaga berartikulasi
//    (kepala menoleh, memberi hormat), Siduri berartikulasi dengan nampan & piala emas, Gilgamesh bersandar dengan
//    lengan di sandaran singgasana, dan ENKIDU berlalu-lalang di kota (urukPeople.ts).
import * as THREE from "three";
import { cone, cyl, glowSprite, sph, outline, type V3 } from "./builders";
import { merge, put, rng } from "./oasisKit";
import { taper } from "./heroKit";
import { gilgamesh } from "./heroes";
import * as W from "../urukWorld";
import { cityEnkidu, guardPosts, NPC_ACTIVE_R, siduriRig } from "./urukPeople";
import { createUrukResidents } from "./urukResidents";
import { FISH_BOAT, fishBerths, fishInto, fishingBoatGeo } from "./urukHarbor";
import { jobOpen, lightsOn, QUEST_JOB, type UrukJob } from "../urukSchedule";
import { routeBetween } from "../urukRoutes";
import { civicPlaces, civicView, setCivicCrowd, setCivicSoldiers } from "../urukCivic";
import { createGobPortalMesh, createGobPortalSet } from "./gobPortal";
import { goldAuraMaterial, treasureGeometries } from "./treasury";
import { gateTexture, giantTipGeometry } from "./enkiduFx";
import {
  addBeard,
  addFemaleHairV,
  addMaleHair,
  addMaleHairV,
  addSmoothHead,
  addSpearArm,
  addTiara,
  addWarriorBody,
  addWarriorHead,
  cellOffset,
  crowdMaterial,
  FACE_CELL,
  faceDecalGeometry,
  faceDecalMesh,
  faceMaterial,
  faceMaterialInstanced,
  warriorHeadShape,
  type HeadShape,
} from "./npcFace";
/** REVISI v30: kepala warga pria & wanita (wanita: rahang lebih ramping) */
const HEAD_M: HeadShape = { cy: 1.62, cz: 0.005, rx: 0.1196, ry: 0.1365, rz: 0.13 };
const HEAD_W: HeadShape = { cy: 1.62, cz: 0.005, rx: 0.113, ry: 0.133, rz: 0.124, slim: 1 };

const PI = Math.PI,
  TAU = PI * 2;
const Z: V3 = [0, 0, 0];
/** REVISI v28: siklus berhenti mengobrol warga (±3.5 dtk tiap ±30 dtk, berbeda tiap warga) → 0..1 */
const chatK = (t: number, ph: number) => {
  const c = (t * 0.033 + ph * 0.159) % 1;
  return c < 0.11 ? Math.min(1, c / 0.012, (0.11 - c) / 0.012) : 0;
};
const { CY } = W;
const FIELD_NJ0 = W.FIELD.nj;
export interface UrukLife {
  group: THREE.Group;
  update(t: number, dt: number, cam: THREE.Vector3, camF: number, camS: number): void;
}
/** yaw dunia dari arah lokal kota (df, ds) */
const yawOfLocal = (df: number, ds: number) =>
  Math.atan2(W.FX * df + W.SX * ds, W.FZ * df + W.SZ * ds);
const lit = (vc = true) => new THREE.MeshLambertMaterial({ vertexColors: vc });

// ---------------------------------------------------------------- rute disampel
interface Path {
  x: Float32Array;
  z: Float32Array;
  y: Float32Array;
  c: Float32Array;
  len: number;
  loop: boolean;
}
function samplePath(rt: W.Route): Path {
  const xs: number[] = [],
    zs: number[] = [];
  for (let i = 0; i < rt.pts.length - 1; i++) {
    const [ax, az] = rt.pts[i]!,
      [bx, bz] = rt.pts[i + 1]!,
      n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5));
    for (let k = 0; k < n; k++) {
      xs.push(ax + ((bx - ax) * k) / n);
      zs.push(az + ((bz - az) * k) / n);
    }
  }
  const last = rt.pts[rt.pts.length - 1]!;
  xs.push(last[0]);
  zs.push(last[1]);
  const N = xs.length,
    x = new Float32Array(xs),
    z = new Float32Array(zs),
    y = new Float32Array(N),
    c = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const fl = rt.y !== undefined ? rt.y : W.exploreFloor(x[i]!, z[i]!);
    y[i] = fl >= W.BLOCK ? CY : Math.max(0, fl);
    if (i) c[i] = c[i - 1]! + Math.hypot(x[i]! - x[i - 1]!, z[i]! - z[i - 1]!);
  }
  return { x, z, y, c, len: c[N - 1]!, loop: rt.loop };
}
const _pp = { x: 0, y: 0, z: 0, yaw: 0 };
function pathAt(p: Path, u: number, dir: number) {
  let lo = 0,
    hi = p.c.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (p.c[m]! <= u) lo = m;
    else hi = m;
  }
  const seg = p.c[hi]! - p.c[lo]! || 1,
    w = Math.min(1, Math.max(0, (u - p.c[lo]!) / seg));
  _pp.x = p.x[lo]! + (p.x[hi]! - p.x[lo]!) * w;
  _pp.z = p.z[lo]! + (p.z[hi]! - p.z[lo]!) * w;
  _pp.y = p.y[lo]! + (p.y[hi]! - p.y[lo]!) * w;
  const dx = (p.x[hi]! - p.x[lo]!) * dir,
    dz = (p.z[hi]! - p.z[lo]!) * dir;
  _pp.yaw = Math.atan2(dx, dz);
  return _pp;
}
const angLerp = (a: number, b: number, k: number) => a + (((b - a + PI * 3) % TAU) - PI) * k;

// ---------------------------------------------------------------- bagian tubuh warga
export function partGeos() {
  const g = (fn: (L: THREE.BufferGeometry[]) => void) => {
    const L: THREE.BufferGeometry[] = [];
    fn(L);
    return merge(L);
  };
  const WH = 0xffffff;
  // nada kain: putih = warna kain penuh, abu-abu = nuansa lebih tua dari kain yang sama (lihat crowdMaterial)
  const SH1 = 0xc4c4c4,
    SH2 = 0x9a9a9a,
    GOLD = 0xe0b048,
    LAPIS = 0x2a56c8,
    LEATHER = 0x6a4426;
  const lathe = (pts: number[][], seg = 20) =>
    new THREE.LatheGeometry(
      pts.map(([r, y]) => new THREE.Vector2(r!, y!)),
      seg,
    );
  /** badan atas berprofil (dada, pinggang, bahu menyatu) — dipakai semua baju pria */
  const torsoM = (L: THREE.BufferGeometry[], c = WH, w = 1) => {
    put(L, lathe([[0.2 * w, 0.98], [0.205 * w, 1.12], [0.232 * w, 1.26], [0.242 * w, 1.35], [0.2 * w, 1.43], [0.1, 1.48], [0.058, 1.5]], 18), c, Z, Z, [1, 1, 0.8]);
    for (const sd of [-1, 1]) {
      put(L, sph(0.085, 12, 8), c, [sd * 0.22 * w, 1.38, 0], Z, [1.2, 0.85, 1]);
      put(L, cyl(0.05, 0.07, 0.2, 10), c, [sd * 0.12, 1.44, 0], [0, 0, sd * 1.25]);
    }
  };
  const torsoW = (L: THREE.BufferGeometry[], c = WH) => {
    put(L, lathe([[0.18, 0.98], [0.19, 1.12], [0.215, 1.26], [0.215, 1.36], [0.17, 1.43], [0.09, 1.47], [0.001, 1.48]], 20), c, Z, Z, [1, 1, 0.84]);
    for (const sd of [-1, 1]) put(L, sph(0.08, 12, 8), c, [sd * 0.2, 1.37, 0], Z, [1.15, 0.8, 0.95]);
  };
  const skirt = (L: THREE.BufferGeometry[], hem: number, rHem: number, c = WH, pleats = 0, zs = 0.84) => {
    put(L, lathe([[0.001, hem], [rHem, hem], [rHem * 0.96, hem + 0.12], [Math.max(0.215, rHem * 0.8), (hem + 0.86) / 2], [0.215, 0.86], [0.18, 1.0]], 20), c, Z, Z, [1, 1, zs]);
    for (let k = 0; k < pleats; k++) {
      const a = (k / pleats) * TAU,
        len = 0.86 - hem;
      put(L, cyl(0.014, 0.022, len, 4), c, [Math.sin(a) * (0.215 + rHem) * 0.5, hem + len / 2, Math.cos(a) * (0.215 + rHem) * 0.5 * zs], [Math.cos(a) * -0.08, 0, Math.sin(a) * 0.08]);
    }
  };
  /** lapisan rok berumbai (gaya kaunakes Sumeria) */
  const flounce = (L: THREE.BufferGeometry[], y0: number, y1: number, r0: number, r1: number, c: number, fringe: number) => {
    put(L, new THREE.CylinderGeometry(r0, r1, y1 - y0, 20, 1, true), c, [0, (y0 + y1) / 2, 0], Z, [1, 1, 0.84]);
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * TAU;
      put(L, cone(0.022, 0.07, 4), fringe, [Math.sin(a) * r1 * 0.99, y0 - 0.025, Math.cos(a) * r1 * 0.84 * 0.99], [PI, 0, 0]);
    }
  };
  return {
    // REVISI v30: 4 MODEL BAJU PRIA (siluet benar-benar berbeda)
    outfitM: [
      // 0 pekerja / petani: rok pendek berumbai di atas lutut, selempang kulit diagonal, ikat tali
      g((L) => {
        torsoM(L);
        put(L, lathe([[0.25, 0.6], [0.24, 0.7], [0.215, 0.86], [0.2, 1.0]], 18), WH, Z, Z, [1, 1, 0.8]);
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * TAU;
          put(L, cone(0.02, 0.07, 4), SH1, [Math.sin(a) * 0.248, 0.575, Math.cos(a) * 0.198], [PI, 0, 0]);
        }
        for (let k = 0; k < 12; k++) {
          const u = k / 11;
          put(L, new THREE.BoxGeometry(0.07, 0.06, 0.02), LEATHER, [0.17 - u * 0.36, 1.42 - u * 0.44, 0.2 + Math.sin(u * PI) * 0.012], [0.08, 0, 0.82]);
        }
        put(L, new THREE.TorusGeometry(0.205, 0.018, 5, 22), 0xa88a5a, [0, 0.99, 0], [PI / 2, 0, 0], [1, 0.8, 1]);
      }),
      // 1 pedagang: jubah panjang + jubah luar terbuka (nada lebih tua) bertepi emas, sabuk kulit lebar bergesper
      g((L) => {
        torsoM(L);
        skirt(L, 0.08, 0.3, WH, 0, 0.8);
        put(L, new THREE.CylinderGeometry(0.255, 0.34, 1.32, 18, 1, true, PI * 0.18, PI * 1.64), SH2, [0, 0.76, 0], Z, [1, 1, 0.82]);
        put(L, new THREE.SphereGeometry(0.27, 16, 8, 0, TAU, 0, PI * 0.32), SH2, [0, 1.36, 0], Z, [1, 0.55, 0.82]);
        for (const sd of [-1, 1])
          for (let k = 0; k < 8; k++) put(L, new THREE.BoxGeometry(0.03, 0.15, 0.012), 0xd8a83a, [sd * (0.085 + k * 0.009), 0.18 + k * 0.155, 0.27 - k * 0.006], [0, sd * 0.3, 0]);
        put(L, cyl(0.225, 0.228, 0.11, 22), LEATHER, [0, 0.98, 0], Z, [1, 1, 0.82]);
        put(L, new THREE.BoxGeometry(0.07, 0.07, 0.02), GOLD, [0, 0.98, 0.19]);
      }),
      // 2 bangsawan / ulama: jubah berlapis 3 tingkat berumbai, kerah lebar emas-lazuardi, mantel bahu
      g((L) => {
        torsoM(L);
        flounce(L, 0.06, 0.4, 0.27, 0.32, WH, SH1);
        flounce(L, 0.38, 0.68, 0.235, 0.29, SH1, WH);
        flounce(L, 0.66, 0.98, 0.205, 0.25, WH, SH1);
        put(L, new THREE.SphereGeometry(0.29, 18, 8, 0, TAU, 0, PI * 0.34), SH2, [0, 1.34, 0], Z, [1.02, 0.6, 0.84]);
        put(L, new THREE.TorusGeometry(0.13, 0.03, 6, 24), GOLD, [0, 1.47, 0.02], [PI / 2 - 0.2, 0, 0], [1.25, 1, 1]);
        for (let k = 0; k < 9; k++) {
          const a = -1.1 + (k / 8) * 2.2;
          put(L, sph(0.018, 6, 5), k % 2 ? LAPIS : 0xd88a30, [Math.sin(a) * 0.165, 1.43 - Math.cos(a) * 0.02, 0.05 + Math.cos(a) * 0.12]);
        }
        put(L, cyl(0.21, 0.21, 0.06, 22), GOLD, [0, 1.0, 0], Z, [1, 1, 0.82]);
      }),
      // 3 warga biasa: tunik selutut berlipit + ikat pinggang kain
      g((L) => {
        torsoM(L);
        put(L, lathe([[0.27, 0.5], [0.255, 0.62], [0.225, 0.86], [0.2, 1.0]], 18), WH, Z, Z, [1, 1, 0.8]);
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * TAU;
          put(L, cyl(0.022, 0.03, 0.34, 4), WH, [Math.sin(a) * 0.262, 0.66, Math.cos(a) * 0.262 * 0.8]);
        }
        put(L, new THREE.TorusGeometry(0.205, 0.028, 6, 22), 0x7a5232, [0, 1.0, 0], [PI / 2, 0, 0], [1, 0.8, 1]);
        put(L, new THREE.BoxGeometry(0.05, 0.16, 0.02), 0x7a5232, [0.08, 0.9, 0.17], [0, 0, 0.15]);
      }),
    ],
    // REVISI v30: 4 MODEL BAJU WANITA
    outfitW: [
      // 0 gaun polos berlipit
      g((L) => {
        torsoW(L);
        skirt(L, 0.04, 0.35, WH, 18);
        put(L, new THREE.TorusGeometry(0.183, 0.016, 5, 22), SH1, [0, 1.0, 0], [PI / 2, 0, 0], [1, 0.84, 1]);
      }),
      // 1 gaun berselempang bahu + sabuk hias emas & manik lazuardi
      g((L) => {
        torsoW(L);
        skirt(L, 0.04, 0.34, WH, 8);
        for (let k = 0; k < 16; k++) {
          const u = k / 15;
          put(L, new THREE.BoxGeometry(0.085, 0.07, 0.024), SH2, [0.18 - u * 0.4, 1.4 - u * 0.62, 0.17 + Math.sin(u * PI) * 0.035], [0.1, 0, 0.62]);
        }
        put(L, cyl(0.186, 0.19, 0.07, 22), GOLD, [0, 1.0, 0], Z, [1, 1, 0.84]);
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * TAU;
          put(L, sph(0.016, 6, 5), LAPIS, [Math.sin(a) * 0.19, 1.0, Math.cos(a) * 0.16]);
        }
        put(L, cone(0.03, 0.22, 6), GOLD, [0.06, 0.84, 0.16], [PI, 0, 0]);
      }),
      // 2 busana bangsawati berlapis 3 tingkat, kalung kerah manik, jubah belakang
      g((L) => {
        torsoW(L);
        flounce(L, 0.04, 0.36, 0.3, 0.36, WH, SH1);
        flounce(L, 0.34, 0.64, 0.25, 0.31, SH1, WH);
        flounce(L, 0.62, 0.92, 0.21, 0.26, WH, SH1);
        put(L, new THREE.CylinderGeometry(0.2, 0.36, 1.32, 14, 1, true, PI * 0.62, PI * 0.76), SH2, [0, 0.76, -0.02], Z, [1, 1, 0.9]);
        for (let r = 0; r < 3; r++)
          for (let k = 0; k < 11; k++) {
            const a = -1.2 + (k / 10) * 2.4;
            put(L, sph(0.014, 6, 5), (k + r) % 2 ? LAPIS : GOLD, [Math.sin(a) * (0.1 + r * 0.025), 1.44 - r * 0.03, 0.06 + Math.cos(a) * (0.07 + r * 0.025)]);
          }
      }),
      // 3 pakaian pasar: gaun lebih ringkas, celemek, selendang bergaris melingkari bahu
      g((L) => {
        torsoW(L);
        skirt(L, 0.1, 0.31, WH, 0);
        put(L, new THREE.BoxGeometry(0.3, 0.62, 0.02), 0xdedede, [0, 0.62, 0.235], [-0.12, 0, 0]);
        for (let k = 0; k < 18; k++) {
          const a = (k / 18) * TAU;
          put(L, new THREE.BoxGeometry(0.11, 0.07, 0.03), k % 3 ? 0xa0402a : 0xe8d8b0, [Math.sin(a) * 0.235, 1.33 + Math.cos(a) * 0.02, Math.cos(a) * 0.2], [0, a, 0.15]);
        }
        put(L, new THREE.BoxGeometry(0.12, 0.42, 0.025), 0xa0402a, [0.12, 1.08, 0.2], [0.08, 0, 0.12]);
      }),
    ],
    // REVISI v30: kepala HALUS satu permukaan (pria & wanita) — tanpa bola rahang/pipi/hidung
    headM: g((L) => addSmoothHead(L, HEAD_M, WH)),
    headW: g((L) => addSmoothHead(L, HEAD_W, WH)),
    // bidang wajah bertekstur (sel 0; sel tiap warga dipilih lewat aCell)
    faceM: faceDecalGeometry(HEAD_M, 0),
    faceW: faceDecalGeometry(HEAD_W, 0),
    hairM: [0, 1, 2, 3].map((v) => g((L) => addMaleHairV(L, HEAD_M, v))),
    hairW: [0, 1, 2, 3].map((v) => g((L) => addFemaleHairV(L, HEAD_W, v))),
    tiara: g((L) => addTiara(L, HEAD_W)),
    beard: g((L) => addBeard(L, HEAD_M, WH)),
    // REVISI v30: ANGGOTA BERSENDI — paha + betis (lutut), lengan atas + lengan bawah (siku)
    thigh: g((L) => {
      put(L, cyl(0.074, 0.062, 0.3, 12), WH, [0, -0.15, 0]);
      put(L, sph(0.058, 10, 8), WH, [0, -0.29, 0.004]);
    }),
    shin: g((L) => {
      put(L, cyl(0.058, 0.045, 0.24, 12), WH, [0, -0.12, 0]);
      put(L, sph(0.05, 10, 6), LEATHER, [0, -0.225, 0.05], Z, [1, 0.45, 2.1]);
      put(L, new THREE.BoxGeometry(0.11, 0.025, 0.24), 0x4a2e18, [0, -0.247, 0.045]);
      put(L, new THREE.TorusGeometry(0.05, 0.009, 4, 10), 0x4a2e18, [0, -0.21, 0], [PI / 2, 0, 0]);
    }),
    upArm: g((L) => {
      put(L, cyl(0.056, 0.048, 0.28, 12), WH, [0, -0.14, 0]);
      put(L, sph(0.047, 10, 8), WH, [0, -0.29, 0]);
    }),
    foreArm: g((L) => {
      put(L, cyl(0.046, 0.036, 0.26, 12), WH, [0, -0.13, 0]);
      put(L, sph(0.042, 10, 8), WH, [0, -0.3, 0.006], Z, [0.85, 1.2, 0.6]);
      for (let f = 0; f < 4; f++) put(L, cyl(0.0095, 0.008, 0.06, 5), WH, [(f - 1.5) * 0.017, -0.355, 0.012]);
      put(L, cyl(0.011, 0.009, 0.05, 5), WH, [0.04, -0.31, 0.02], [0.3, 0, -0.6]);
    }),
    // REVISI v26: ikat kepala wol + simpul berjuntai di belakang
    band: g((L) => {
      put(
        L,
        new THREE.TorusGeometry(0.138, 0.022, 5, 18),
        WH,
        [0, 1.69, -0.005],
        [PI / 2, 0, 0],
        [1, 1.06, 1],
      );
      put(L, new THREE.BoxGeometry(0.05, 0.16, 0.02), WH, [0.03, 1.6, -0.145], [0.15, 0, 0.18]);
      put(L, new THREE.BoxGeometry(0.05, 0.13, 0.02), WH, [-0.03, 1.61, -0.145], [0.15, 0, -0.22]);
    }),
    // keranjang anyaman gandum (petani & nelayan) — dasar di y 0
    basket: g((L) => {
      put(L, cyl(0.24, 0.18, 0.34, 12), 0xa8804a, [0, 0.17, 0]);
      put(L, cyl(0.18, 0.18, 0.02, 12), 0x7a5a30, [0, 0.01, 0]);
      put(L, new THREE.TorusGeometry(0.24, 0.025, 4, 14), 0x8a6638, [0, 0.34, 0], [PI / 2, 0, 0]);
      put(L, new THREE.TorusGeometry(0.21, 0.016, 4, 14), 0x8a6638, [0, 0.2, 0], [PI / 2, 0, 0]);
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * TAU;
        put(
          L,
          cone(0.035, 0.34, 4),
          0xe0bc5a,
          [Math.cos(a) * 0.1, 0.48, Math.sin(a) * 0.1],
          [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25],
        );
      }
    }),
    // kendi tanah liat dibawa di pinggang (titik pegang = leher kendi)
    jar: g((L) => {
      put(
        L,
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.001, -0.3),
            new THREE.Vector2(0.09, -0.3),
            new THREE.Vector2(0.15, -0.2),
            new THREE.Vector2(0.16, -0.08),
            new THREE.Vector2(0.09, 0.02),
            new THREE.Vector2(0.06, 0.06),
            new THREE.Vector2(0.075, 0.1),
          ],
          10,
        ),
        0xb0603a,
      );
      put(L, new THREE.TorusGeometry(0.155, 0.012, 3, 12), 0x5a2a14, [0, -0.13, 0], [PI / 2, 0, 0]);
    }),
    // joran nelayan + tali pancing (dasar di genggaman, mengarah ke depan saat diputar +0.9 rad)
    rod: g((L) => {
      put(L, cyl(0.02, 0.009, 3.2, 5), 0x6a4a28, [0, 1.6, 0]);
      put(
        L,
        cyl(0.005, 0.005, 2.3, 3),
        0xe8e0cc,
        [0, 3.2 - 0.62 * 1.15, 0.78 * 1.15],
        [-0.9, 0, 0],
      );
      put(L, sph(0.04, 5, 4), 0xd84a2a, [0, 3.2 - 0.62 * 2.3, 0.78 * 2.3]);
    }),
    load: g((L) => {
      put(L, cyl(0.15, 0.11, 0.28, 9), WH, [0, 1.92, 0]);
      put(L, sph(0.16, 9, 6), WH, [0, 1.98, 0], Z, [1, 0.6, 1]);
      put(L, new THREE.TorusGeometry(0.1, 0.03, 4, 10), WH, [0, 1.78, 0], [PI / 2, 0, 0]);
    }),
  };
}
// REVISI v26: palet jubah Mesopotamia — wol tak dicelup, krem, merah madder, nila, kunyit/safron, oker, hijau zaitun,
//  biru kobalt, cokelat kulit kenari & ungu tyria tipis (bangsawan) → kerumunan tidak lagi seragam
const CLOTH = [
  0xe8e0cc, 0xdccca4, 0xe8e0cc, 0xf0ece0, 0xcdbb94, 0x2a3e7a, 0x24407e, 0x9a2a22, 0xb0462a,
  0xc0902a, 0xd8a83a, 0xb07a3a, 0x4a6a3a, 0x6a7a3a, 0x7a4a8a, 0x8a5a3a, 0x3a5a7a,
];
/** ikat kepala (wol merah, nila, emas, putih, hijau) */
const BAND = [0x9a2a22, 0x2a3e7a, 0xd8a83a, 0xf0ece0, 0x4a6a3a, 0x7a2a4a];
const SKIN = [0xb07a50, 0x9a6a44, 0xc08a5e, 0x8a5a38];
const HAIR = [0x1a120c, 0x2a1a10, 0x140e0a, 0x3a2414, 0x4a2e18, 0x241810];
const LOADC = [0xa0603a, 0x8a5a30, 0xc8b090];

// ---------------------------------------------------------------- penjaga Babilonia (helm perunggu, tunik, perisai, tombak)
/** tinggi sendi pinggul prajurit (poros ayun kaki saat melangkah) */
const GUARD_HIP = 0.58;
function guardGeo(tunic: number, legs = true) {
  // REVISI v28: prajurit patroli lebih GAGAH — bahu lebar ber-pauldron, zirah sisik, jubah, helm berjambul,
  //  wajah jelas (dua mata, alis) & janggut ikal di BAWAH mulut (dulu kotak hitam setinggi mata seperti visor)
  const L: THREE.BufferGeometry[] = [];
  const SK = 0xb07a50,
    BR = 0xc0903a,
    GL = 0xe0b048,
    RD = 0xa01818;
  if (legs)
    for (const lg of [-1, 1]) {
      put(L, cyl(0.078, 0.062, 0.55, 8), SK, [lg * 0.1, 0.3, 0]);
      put(L, new THREE.BoxGeometry(0.12, 0.08, 0.24), 0x5a3a20, [lg * 0.1, 0.04, 0.04]);
      put(L, cyl(0.088, 0.078, 0.24, 8), BR, [lg * 0.1, 0.2, 0.01]);
    }
  addWarriorBody(L, {
    tunic,
    cape: tunic === 0x8a1c1c ? 0x2a3e8a : 0x8a1c1c,
    skin: SK,
    bronze: BR,
    gold: GL,
  });
  addWarriorHead(L, {
    cy: 1.66,
    skin: SK,
    bronze: BR,
    gold: GL,
    crest: RD,
    beard: 0x1e140c,
    v: tunic === 0x8a1c1c ? 1 : 0,
  });
  addSpearArm(L, { skin: SK, gold: GL, crest: RD });
  return merge(L);
}
/** REVISI v30: bidang wajah prajurit (kepala y 1.66 di lokal badan) — satu geometri dipakai bersama */
const WAR_FACE = faceDecalGeometry(warriorHeadShape(1.66), FACE_CELL.warrior);
/** REVISI NPC: satu kaki prajurit (betis + pelindung kulit + sandal), poros di pinggul (y = 0) → bisa diayun melangkah */
function guardLegGeo() {
  const L: THREE.BufferGeometry[] = [];
  const SK = 0xb07a50;
  put(L, cyl(0.075, 0.06, 0.55, 12), SK, [0, 0.3 - GUARD_HIP, 0]);
  put(L, new THREE.BoxGeometry(0.12, 0.08, 0.24), 0x5a3a20, [0, 0.04 - GUARD_HIP, 0.04]);
  put(L, cyl(0.085, 0.075, 0.2, 12), 0x5a3a20, [0, 0.16 - GUARD_HIP, 0]);
  return merge(L);
}

// ---------------------------------------------------------------- KERETA KUDA
interface Cart {
  root: THREE.Group;
  legs: THREE.Object3D[];
  wheels: THREE.Mesh;
  path: Path;
  u: number;
  dir: number;
  sp: number;
  yaw: number;
  /** REVISI v36: kereta pasar beroperasi 03.00–15.00 (jadwal pasar) */
  on?: boolean;
}
/** kepala kusir kereta (lokal kereta) */
const CART_KH: HeadShape = { cy: 2.0, cz: -0.6, rx: 0.11, ry: 0.125, rz: 0.12 };
function cartParts() {
  // REVISI v29: KUDA HD — anatomi kuda nyata: dada bidang, perut, pinggul berotot, leher melengkung meruncing, kepala
  //  panjang bermoncong dengan mata, lubang hidung & telinga, surai berhelai, jambul dahi, ekor mengalir, tali kekang
  //  & kalung pakaian kerajaan; kaki bersendi (paha berotot → lutut → tulang kering → bulu kaki → kuku)
  const horse = (coat: number) => {
    const L: THREE.BufferGeometry[] = [];
    const MN = 0x1a120c,
      DK = new THREE.Color(coat).multiplyScalar(0.78).getHex(),
      LT = new THREE.Color(coat).lerp(new THREE.Color(0xffffff), 0.12).getHex();
    // badan: perut, dada, pinggul kiri-kanan, punggung
    put(L, sph(0.5, 24, 16), coat, [0, 1.36, 0.92], Z, [0.82, 0.86, 1.7]);
    put(L, sph(0.44, 20, 14), coat, [0, 1.46, 1.55], Z, [0.86, 0.95, 0.8]);
    for (const sd of [-1, 1]) {
      put(L, sph(0.34, 18, 12), coat, [sd * 0.17, 1.42, 0.32], Z, [0.85, 1, 1.15]);
      put(L, sph(0.22, 14, 10), LT, [sd * 0.2, 1.28, 1.62], Z, [0.6, 1, 0.8]);
    }
    put(L, sph(0.4, 18, 12), coat, [0, 1.5, 0.22], Z, [0.95, 0.8, 0.9]);
    put(L, sph(0.42, 18, 10), DK, [0, 1.12, 0.95], Z, [0.7, 0.45, 1.5]);
    // leher melengkung meruncing
    put(
      L,
      taper(
        [
          [0, 1.62, 1.6],
          [0, 1.98, 1.86],
          [0, 2.24, 2.02],
        ],
        0.27,
        0.14,
        12,
        14,
      ),
      coat,
    );
    // kepala: tengkorak, pipi, moncong meruncing, hidung
    put(L, sph(0.17, 18, 12), coat, [0, 2.32, 2.12], Z, [0.78, 0.9, 1.05]);
    for (const sd of [-1, 1]) put(L, sph(0.1, 12, 8), coat, [sd * 0.07, 2.22, 2.18], Z, [0.6, 1, 1.1]);
    put(
      L,
      taper(
        [
          [0, 2.3, 2.2],
          [0, 2.18, 2.42],
          [0, 2.06, 2.6],
        ],
        0.13,
        0.085,
        8,
        12,
      ),
      coat,
    );
    put(L, sph(0.095, 12, 8), DK, [0, 2.04, 2.64], Z, [1.05, 0.85, 0.9]);
    for (const sd of [-1, 1]) {
      put(L, sph(0.022, 6, 4), MN, [sd * 0.045, 2.03, 2.72], Z, [1, 0.7, 0.6]);
      // mata besar gelap + kilau
      put(L, sph(0.034, 10, 8), 0x120a06, [sd * 0.115, 2.36, 2.16], Z, [0.6, 1, 1.2]);
      put(L, sph(0.009, 5, 4), 0xffffff, [sd * 0.135, 2.375, 2.18]);
      // telinga
      put(L, cone(0.045, 0.17, 7), coat, [sd * 0.075, 2.5, 2.05], [-0.2, 0, sd * -0.25], [1, 1, 0.6]);
    }
    // surai berhelai sepanjang leher + jambul dahi
    for (let k = 0; k < 12; k++) {
      const u = k / 11;
      const y = 1.72 + u * 0.66,
        z = 1.48 + u * 0.6;
      put(
        L,
        new THREE.BoxGeometry(0.05, 0.3 - u * 0.08, 0.12),
        MN,
        [(k % 2 ? 0.035 : -0.035) * 1, y + 0.12, z - 0.08],
        [0.55 + Math.sin(k * 1.3) * 0.1, 0, (k % 2 ? 1 : -1) * 0.25],
      );
    }
    put(L, cone(0.07, 0.2, 6), MN, [0, 2.42, 2.25], [1.4, 0, 0]);
    // ekor mengalir (tiga helai meruncing)
    for (const sd of [-1, 0, 1])
      put(
        L,
        taper(
          [
            [0, 1.55, -0.08],
            [sd * 0.05, 1.25, -0.32],
            [sd * 0.09, 0.8, -0.38],
          ],
          0.075,
          0.025,
          10,
          8,
        ),
        MN,
      );
    // tali kekang: pita moncong, tali pipi, kekang ke kusir
    put(L, new THREE.TorusGeometry(0.1, 0.014, 5, 16), 0x5a3a20, [0, 2.12, 2.48], [0.5, 0, 0], [0.95, 1, 1]);
    for (const sd of [-1, 1]) {
      put(L, cyl(0.011, 0.011, 0.34, 4), 0x5a3a20, [sd * 0.12, 2.25, 2.3], [0.9, 0, 0]);
      put(L, sph(0.022, 6, 4), 0xe0b048, [sd * 0.125, 2.15, 2.45]);
      put(L, cyl(0.008, 0.008, 2.2, 4), 0x4a2e18, [sd * 0.16, 1.82, 1.0], [PI / 2 - 0.35, 0, 0]);
    }
    // kalung pakaian & alas pelana merah berumbai emas
    put(L, new THREE.TorusGeometry(0.36, 0.05, 6, 20), 0x5a3a20, [0, 1.72, 1.6], [0.75, 0, 0]);
    for (let k = 0; k < 8; k++) put(L, sph(0.03, 6, 4), 0xe0b048, [Math.sin((k / 8) * TAU) * 0.36, 1.72 + Math.cos((k / 8) * TAU) * 0.26, 1.6 + Math.cos((k / 8) * TAU) * 0.18]);
    put(L, new THREE.BoxGeometry(0.82, 0.06, 0.62), 0x8a1c1c, [0, 1.84, 0.82], [0, 0, 0], [1, 1, 1]);
    for (const sd of [-1, 1]) {
      put(L, new THREE.BoxGeometry(0.03, 0.34, 0.62), 0x8a1c1c, [sd * 0.42, 1.68, 0.82]);
      put(L, new THREE.BoxGeometry(0.035, 0.04, 0.64), 0xe0b048, [sd * 0.425, 1.52, 0.82]);
    }
    return merge(L);
  };
  const leg = (coat: number) => {
    const L: THREE.BufferGeometry[] = [];
    const DK = new THREE.Color(coat).multiplyScalar(0.72).getHex();
    put(L, cyl(0.13, 0.075, 0.42, 12), coat, [0, -0.2, 0]);
    put(L, sph(0.075, 10, 8), coat, [0, -0.43, 0.01]);
    put(L, cyl(0.055, 0.05, 0.42, 10), coat, [0, -0.66, 0]);
    put(L, sph(0.06, 10, 8), DK, [0, -0.88, 0.005]);
    // bulu kaki di atas kuku
    put(L, cyl(0.07, 0.085, 0.08, 10), 0xe8dcc8, [0, -0.93, 0.01]);
    put(L, cyl(0.075, 0.095, 0.11, 12), 0x2a2018, [0, -1.03, 0.025]);
    return merge(L);
  };
  const cart = (() => {
    const L: THREE.BufferGeometry[] = [];
    const WD = 0x7a5232,
      WD2 = 0x5a3a22;
    put(L, new THREE.BoxGeometry(1.7, 0.18, 2.1), WD, [0, 0.95, -1.6]);
    for (const sd of [-1, 1]) {
      put(L, new THREE.BoxGeometry(0.08, 0.45, 2.1), WD2, [sd * 0.83, 1.25, -1.6]);
      put(L, cyl(0.05, 0.05, 2.6, 5), WD2, [sd * 0.42, 1.1, 0.2], [PI / 2 - 0.06, 0, 0]);
    }
    put(L, new THREE.BoxGeometry(1.7, 0.45, 0.08), WD2, [0, 1.25, -2.62]);
    put(L, cyl(0.05, 0.05, 1.9, 6), 0x3a2a1a, [0, 0.6, -1.9], [0, 0, PI / 2]);
    for (let k = 0; k < 4; k++)
      put(L, cyl(0.16, 0.13, 0.5, 8), k % 2 ? 0xa0603a : 0xb8804a, [-0.45 + k * 0.3, 1.3, -2.1]);
    put(L, sph(0.32, 8, 6), 0xc8b090, [0.35, 1.3, -1.3], Z, [1, 0.7, 1.2]);
    put(L, sph(0.28, 8, 6), 0xb8a080, [-0.35, 1.28, -1.25], Z, [1, 0.7, 1.2]);
    put(L, new THREE.BoxGeometry(0.6, 0.12, 0.35), WD, [0, 1.25, -0.6]);
    put(L, cyl(0.17, 0.22, 0.55, 9), 0xe8e0cc, [0, 1.6, -0.62]);
    // REVISI v29: kusir berwajah HD (wajah varian pria, rambut, janggut) — dulu bola polos tanpa wajah
    {
      // REVISI v30: kepala halus + bidang wajah tekstur (dipasang di createUrukLife lewat CART_KH)
      addSmoothHead(L, CART_KH, 0xb07a50, false);
      addMaleHair(L, CART_KH, 0x1a120c);
      addBeard(L, CART_KH, 0x1a120c, 0.9);
    }
    for (const sd of [-1, 1]) {
      put(L, cyl(0.055, 0.05, 0.5, 6), 0xe8e0cc, [sd * 0.2, 1.42, -0.45], [PI / 2 - 0.2, 0, 0]);
      put(L, cyl(0.05, 0.05, 0.5, 6), 0xb07a50, [sd * 0.18, 1.6, -0.35], [-0.9, 0, 0]);
    }
    return merge(L);
  })();
  const wheels = (() => {
    const L: THREE.BufferGeometry[] = [];
    for (const sd of [-1, 1]) {
      put(
        L,
        new THREE.TorusGeometry(0.58, 0.06, 6, 20),
        0x4a3420,
        [sd * 0.95, 0, 0],
        [0, PI / 2, 0],
      );
      put(L, cyl(0.12, 0.12, 0.16, 8), 0x3a2a1a, [sd * 0.95, 0, 0], [0, 0, PI / 2]);
      for (let k = 0; k < 6; k++)
        put(
          L,
          new THREE.BoxGeometry(0.04, 1.1, 0.05),
          0x5a3a22,
          [sd * 0.95, 0, 0],
          [(k / 6) * PI, 0, 0],
        );
    }
    return merge(L);
  })();
  return { horse, leg, cart, wheels };
}

export function createUrukLife(detail: number): UrukLife {
  const group = new THREE.Group();
  group.name = "uruk-life";
  const r = rng(20251);
  const LY = W.urukLayout(),
    RT = W.urukRoutes();
  const walkP = RT.walk.map(samplePath),
    nobleP = RT.noble.map(samplePath),
    waterP = RT.water.map(samplePath),
    cartP = RT.cart.map(samplePath),
    patrolP = RT.patrol.map(samplePath),
    fishP = RT.fish.map(samplePath); // REVISI v35: pembeli ikan pulang

  // ================================================================ WARGA
  type Npc = {
    /** 0 pejalan, 1 pedagang, 2 petani, 3 pembeli di kios, 4 pembawa air, 5 penyapu, 6 bangsawan,
     *  7 nelayan (REVISI v26), 8 pemberi quest / penjual rumah berdiri (REVISI v26),
     *  9 pengelana duduk begadang bercerita di api unggun perkemahan kafilah (REVISI v36) */
    kind: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
    /** REVISI v36: jadwal kerja (urukSchedule.ts) — di luar jam kerja tidak dihitung & tidak digambar */
    job?: UrukJob;
    /** REVISI v36: status hadir saat ini (diganti hanya saat jauh dari kamera → tidak "muncul/hilang" di depan mata) */
    on?: boolean;
    /** REVISI v36: duduk (paha datar ke depan, betis turun) — awak perahu & pengelana kemah */
    sit?: boolean;
    /** REVISI v36: indeks kursi di api unggun kemah (giliran bercerita) */
    camp?: number;
    /** REVISI v37: duduk BERSILA di tanah (pengelana kemah) — paha melebar ke samping, betis bersilang */
    cross?: boolean;
    /** REVISI v37: PULANG KE RUMAH — rute berjalan (titik dunia) yang sedang ditempuh setelah jam kerja habis */
    go?: { pts: [number, number][]; cum: number[]; len: number; d: number } | null;
    /** REVISI v37: sudah minta rute pulang (dihitung bergiliran, maks. 1 rute A* per frame) */
    goReq?: boolean;
    /** REVISI v37: lama tertahan menunggu tak terlihat (rute tak ditemukan) */
    goWait?: number;
    /** REVISI v37: posisi kerja awal (x, y, z, yaw) → dipulihkan saat warga datang lagi besok */
    w0?: [number, number, number, number];
    sit0?: boolean;
    /** REVISI v26: ikat kepala & kendi di pinggang */
    band?: boolean;
    jar?: boolean;
    path?: Path;
    wait?: number;
    /** u titik berhenti (puncak jembatan) untuk bangsawan */
    stop?: number;
    stopped?: boolean;
    p: number;
    u: number;
    dir: number;
    sp: number;
    x: number;
    y: number;
    z: number;
    yaw: number;
    ph: number;
    fem: boolean;
    load: boolean;
    sc: number;
    bend: number;
    /** REVISI NPC: geser lajur kiri/kanan yang DIHALUSKAN (dulu meloncat 1.8 m saat berbalik arah di ujung jalan) */
    lat?: number;
    /** REVISI v28: sedang berhenti mengobrol (0..1) */
    chat?: number;
    /** REVISI v35: pembeli ikan (pelabuhan → rumah); ramai malam sampai pagi, siang beristirahat di rumah */
    fishB?: boolean;
    /** REVISI v34: awak perahu nelayan (indeks perahu) & kursi (0 pendayung buritan, 1 penebar jala haluan) */
    boat?: number;
    seat?: number;
    /** REVISI v34: petani berkeliling — indeks petak, titik tujuan, sisa waktu memanen, jumlah panen */
    fp?: number;
    tx?: number;
    tz?: number;
    fw?: number;
    hv?: number;
  };
  const npcs: Npc[] = [];
  // ================================================================ REVISI v34: PERAHU NELAYAN (posisi murni dari waktu)
  /** siklus 17 dtk: 0–7 berlayar pelan, 7–8.4 menebar jala, 8.4–11.5 jala tenggelam, 11.5–14.5 menarik jala, 14.5–17 memilah ikan */
  const BOAT_T = 17,
    BOAT_DRIFT = 7;
  // REVISI v35: +2 perahu di ruas belakang (dekat pelabuhan baru & gerbang samping) → seluruh Eufrat dijala
  // REVISI v36: tiap perahu jala BERLAYAR DI ANTARA 2 jembatan (tidak lagi menembus jembatan): ruas 0..1.45 rad,
  //  1.45..2.36 rad & 2.36..2.72 rad di kedua sisi kota (jembatan di 0, ±1.45, ±2.36 rad). Melaut hanya 19.00–07.00.
  const BOATS = [0.72, -0.72, 1.9, -1.9, 2.55, -2.55].map((mid, i) => ({
    mid,
    amp: i >= 4 ? 0.07 : i >= 2 ? 0.28 : 0.42,
    w: 0.006 + i * 0.0012,
    ph: i * 1.7,
    off: (i % 2 ? -1 : 1) * 4.5,
    to: i * 4.3,
  }));
  const boatAt = (b: (typeof BOATS)[number], a: number): [number, number] => {
    const r2 = W.ringR(a) + b.off;
    return W.toWorld(Math.cos(a) * r2, Math.sin(a) * r2);
  };
  type BoatState = { x: number; z: number; y: number; yaw: number; tau: number; cyc: number; side: number; t: number };
  /** REVISI v36: perahu sedang melaut (jadwal nelayan) — diganti hanya saat jauh dari kamera */
  const boatOn: boolean[] = BOATS.map(() => true);
  const boatSt: BoatState[] = BOATS.map(() => ({ x: 0, z: 0, y: 0, yaw: 0, tau: -1, cyc: 0, side: 1, t: NaN }));
  const boatState = (bi: number, t: number): BoatState => {
    const S = boatSt[bi]!;
    if (S.t === t) return S;
    const b = BOATS[bi]!;
    const tt = t + b.to,
      cyc = Math.floor(tt / BOAT_T),
      tm = tt - cyc * BOAT_T;
    const sd = cyc * BOAT_DRIFT + Math.min(tm, BOAT_DRIFT);
    const arg = sd * b.w * 6 * (BOAT_T / BOAT_DRIFT) + b.ph;
    const a = b.mid + Math.sin(arg) * b.amp;
    const dir = Math.cos(arg) >= 0 ? 1 : -1;
    const [x, z] = boatAt(b, a),
      [x2, z2] = boatAt(b, a + dir * 0.004);
    S.x = x;
    S.z = z;
    S.yaw = Math.atan2(x2 - x, z2 - z);
    S.y = -0.52 + Math.sin(t * 1.3 + b.ph) * 0.04;
    S.tau = tm >= BOAT_DRIFT ? tm - BOAT_DRIFT : -1;
    S.cyc = cyc;
    // jala ditebar ke sisi perahu yang menghadap tengah sungai
    if (S.tau < 0 || Number.isNaN(S.t)) {
      const rx = Math.cos(S.yaw),
        rz = -Math.sin(S.yaw);
      S.side = W.riverDist(x + rx * 5, z + rz * 5) <= W.riverDist(x - rx * 5, z - rz * 5) ? 1 : -1;
    }
    S.t = t;
    return S;
  };
  /** titik lokal perahu (lx kanan, lz depan) → dunia */
  const boatPt = (S: BoatState, lx: number, lz: number): [number, number] => {
    const c = Math.cos(S.yaw),
      sn = Math.sin(S.yaw);
    return [S.x + c * lx + sn * lz, S.z - sn * lx + c * lz];
  };
  // REVISI v23: warga sedikit dikurangi (90+70·detail → 64+46·detail) — kota tetap ramai di sekitar pemain
  // REVISI v29: model warga jauh lebih HD → jumlah dikurangi sedikit (64+46·detail → 50+36·detail)
  const budget = Math.round(50 + 36 * detail);
  const totalLen = walkP.reduce((a, p) => a + p.len, 0);
  walkP.forEach((p, i) => {
    const n = Math.max(1, Math.round((budget * p.len) / totalLen));
    for (let k = 0; k < n; k++)
      npcs.push({
        kind: 0,
        p: i,
        u: r() * p.len,
        dir: r() < 0.5 ? 1 : -1,
        sp: 1.0 + r() * 0.6,
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        ph: r() * TAU,
        fem: r() < 0.45,
        load: r() < 0.3,
        sc: 1.02 + r() * 0.12,
        bend: 0,
        // REVISI v37: SEMUA pejalan kaki pulang malam (dulu hanya separuh) → malam kota sepi
        job: "stroll" as const,
      });
  });
  // pedagang
  for (const st of LY.stalls) {
    const c = Math.cos(st.yaw),
      sn = Math.sin(st.yaw);
    const [x, z] = W.toWorld(st.f - c * 0.3, st.s - sn * 0.3);
    npcs.push({
      kind: 1,
      p: -1,
      u: 0,
      dir: 1,
      sp: 0,
      x,
      y: CY,
      z,
      yaw: yawOfLocal(c, sn),
      ph: r() * TAU,
      fem: r() < 0.4,
      load: false,
      sc: 1.05,
      bend: 0,
      job: "market",
    });
  }
  // petani di sawah & ladang — REVISI v34: jumlah TETAP 24, kini BERKELILING memanen (jalan ke titik petak, menyabit
  //  beberapa detik, pindah ke rumpun berikut / petak sebelah, sesekali memikul ikatan gandum). Separuh di ladang DEPAN.
  const crops = LY.parcels.filter((p) => p.kind <= 3);
  const parcelIx = new Map<number, number>();
  LY.parcels.forEach((p, i) => parcelIx.set(p.b * 160 + p.j, i));
  const farmSpot = (pi: number): [number, number] => {
    const fd = LY.parcels[pi]!;
    const a = fd.a0 + (0.15 + r() * 0.7) * (fd.a1 - fd.a0),
      rr = fd.r0 + (0.15 + r() * 0.7) * (fd.r1 - fd.r0);
    return W.toWorld(Math.cos(a) * rr, Math.sin(a) * rr);
  };
  const front = crops.filter((p) => Math.abs((p.a0 + p.a1) / 2) < 1.6),
    rest = crops.filter((p) => Math.abs((p.a0 + p.a1) / 2) >= 1.6);
  for (let k = 0; k < Math.min(24, crops.length); k++) {
    const pool = k % 2 === 0 && front.length ? front : rest.length ? rest : crops;
    const fd = pool[Math.floor(r() * pool.length)]!;
    const pi = parcelIx.get(fd.b * 160 + fd.j)!;
    const [x, z] = farmSpot(pi);
    const [tx, tz] = farmSpot(pi);
    npcs.push({
      kind: 2,
      p: -1,
      u: 0,
      dir: 1,
      sp: 0.6 + r() * 0.25,
      x,
      y: CY,
      z,
      yaw: r() * TAU,
      ph: r() * TAU,
      fem: r() < 0.35,
      load: false,
      sc: 1.04,
      bend: 0,
      fp: pi,
      tx,
      tz,
      fw: 1 + r() * 6,
      hv: 0,
      job: "farm",
    });
  }
  /** titik panen berikut: 75 % petak yang sama, 25 % petak tetangga di jalur yang sama */
  const nextFarm = (n: Npc) => {
    let pi = n.fp!;
    if (r() < 0.25) {
      const p = LY.parcels[pi]!;
      const nb = parcelIx.get(p.b * 160 + ((p.j + (r() < 0.5 ? 1 : -1) + FIELD_NJ0) % FIELD_NJ0));
      if (nb !== undefined && LY.parcels[nb]!.kind <= 3) pi = nb;
    }
    n.fp = pi;
    [n.tx, n.tz] = farmSpot(pi);
  };

  // ---- REVISI URUK HD v3: WARGA BERPERAN
  const base = (kind: Npc["kind"], x: number, z: number, y: number, yaw: number): Npc => ({
    kind,
    p: -1,
    u: 0,
    dir: 1,
    sp: 0,
    x,
    y,
    z,
    yaw,
    ph: r() * TAU,
    fem: r() < 0.4,
    load: false,
    sc: 1.03 + r() * 0.1,
    bend: 0,
  });
  // pembeli menawar di depan kios (berhadapan dengan pedagang)
  LY.stalls.forEach((st, i) => {
    if (i % 2) return;
    const c = Math.cos(st.yaw),
      sn = Math.sin(st.yaw);
    const [x, z] = W.toWorld(st.f + c * 2.3, st.s + sn * 2.3 + (r() - 0.5) * 0.8);
    const nb = base(3, x, z, CY, yawOfLocal(-c, -sn));
    nb.job = "market";
    npcs.push(nb);
  });
  // pembawa air: kanal → rumah (berhenti mengisi guci di tepi kanal)
  waterP.forEach((path) => {
    for (let k = 0; k < 2; k++) {
      const n = base(4, 0, 0, CY, 0);
      n.path = path;
      n.u = r() * path.len;
      n.dir = r() < 0.5 ? 1 : -1;
      n.sp = 0.95 + r() * 0.3;
      n.load = true;
      n.fem = r() < 0.6;
      n.wait = 0;
      n.job = "water"; // REVISI v37: pembawa air 06.00–18.00
      npcs.push(n);
    }
  });
  // REVISI v35: PEMBELI IKAN — membeli di lapak pelabuhan (membungkuk memilih ikan), lalu memikul keranjang ikan pulang
  //  lewat gerbang samping ke rumahnya, lalu kembali lagi. Ramai malam–pagi (18.00–09.00), siang tinggal di rumah.
  fishP.forEach((path, pi) => {
    for (let k = 0; k < 3; k++) {
      const n = base(4, 0, 0, CY, 0);
      n.path = path;
      n.u = ((k + pi * 0.37) / 3) * path.len;
      n.dir = k % 2 ? -1 : 1;
      n.sp = 0.9 + r() * 0.3;
      n.load = true;
      n.fishB = true;
      n.job = "harbor"; // REVISI v36: pembeli ikan datang saat pelabuhan buka (07.00–19.00)
      n.fem = (k + pi) % 2 === 0;
      n.wait = 0;
      npcs.push(n);
    }
  });
  // penyapu di depan pintu rumah yang menghadap jalan
  {
    let made = 0;
    for (const h of LY.houses) {
      if (made >= Math.round(16 + 10 * detail)) break;
      if (r() > 0.08) continue;
      const cf = Math.cos(h.yaw),
        sn = Math.sin(h.yaw);
      const f = h.f + cf * (h.d / 2 + 1.1),
        s = h.s + sn * (h.d / 2 + 1.1);
      if (!W.inStreet(f, s, 0) || Math.abs(W.cityFloor(f, s) - CY) > 0.01) continue;
      const [x, z] = W.toWorld(f, s);
      const n = base(5, x, z, CY, yawOfLocal(cf, sn) + (r() - 0.5));
      n.job = "sweep"; // REVISI v37: penyapu 06.00–17.00
      npcs.push(n);
      made++;
    }
  }
  // bangsawan menyeberangi jembatan lengkung: berhenti di puncak & membungkuk ke arah puncak istana
  nobleP.forEach((path) => {
    let top = 0,
      ty = -1e9;
    for (let i = 0; i < path.y.length; i++)
      if (path.y[i]! > ty + 0.01) {
        ty = path.y[i]!;
        top = path.c[i]!;
      }
    for (let k = 0; k < 2; k++) {
      const n = base(6, 0, 0, CY, 0);
      n.path = path;
      n.u = r() * path.len;
      n.dir = k ? -1 : 1;
      n.sp = 0.75 + r() * 0.2;
      n.stop = top;
      n.stopped = false;
      n.wait = 0;
      n.sc = 1.08;
      n.job = "noble"; // REVISI v37: bangsawan 08.00–17.00
      npcs.push(n);
    }
  });
  // ---- REVISI v26: NELAYAN di tepi dalam Sungai Eufrat (menghadap air, memegang joran) + PEMBERI QUEST & PENJUAL RUMAH
  {
    const CP = civicPlaces();
    const riverFace = (f: number, s: number) => {
      const a = Math.atan2(s, f);
      return yawOfLocal(Math.cos(a), Math.sin(a));
    };
    // REVISI v34: 3 nelayan joran di dekat pelabuhan dipindah ke PERAHU (lihat awak perahu di bawah)
    // REVISI v36: nelayan joran di tepi sungai DIHAPUS — nelayan Uruk kini duduk menebar JALA di perahu (bukan memancing)
    const fishA: number[] = [];
    for (const a of fishA) {
      if (W.RIVER_BRIDGES.some((b) => Math.abs(((a - b.a + PI * 3) % TAU) - PI) < 0.12)) continue;
      const rr = W.ringR(a) - W.RIVER_HALF_W - 3.4,
        f = Math.cos(a) * rr,
        sv = Math.sin(a) * rr;
      const [x, z] = W.toWorld(f, sv);
      const fl = W.exploreFloor(x, z);
      if (fl >= W.BLOCK) continue;
      npcs.push(base(7, x, z, fl, riverFace(f, sv)));
    }
    for (const q of CP.quests) {
      if (q.id === "vendor" || q.id === "siduri") continue; // pedagang kios & Siduri sudah ada
      const [x, z] = W.toWorld(q.at[0], q.at[1]);
      // REVISI v37 (NELAYAN ADAPA MELAYANG): tepi sungai miring → lantai jalan (dijepit ≥ 0) lebih tinggi dari tanah yang
      //  TERLIHAT (±−0.6 m) → nelayan tampak terbang. Kini berdiri di permukaan tanah sebenarnya → pelampung jatuh di air.
      const fl =
        q.id === "fisher" ? W.urukSurfaceY(x, z) : Math.max(0, W.exploreFloor(x, z));
      const n = base(
        q.id === "fisher" ? 7 : 8,
        x,
        z,
        fl,
        q.id === "fisher" ? riverFace(q.at[0], q.at[1]) : yawOfLocal(1, 0),
      );
      // REVISI v28: pemberi quest harian baru — juru masak kedai, pembawa air & penenun adalah wanita
      n.fem = q.id === "bakery" || q.id === "water" || q.id === "weave";
      n.band = !n.fem;
      // REVISI v37: pemberi quest ikut jam kerjanya & pulang di luar jam itu (tidak ada pemberi quest di malam hari)
      const qj = QUEST_JOB[q.id];
      if (qj) n.job = qj;
      npcs.push(n);
    }
    // REVISI v34: AWAK PERAHU NELAYAN — tiap perahu 2 orang: pendayung di buritan & penebar jala di haluan
    BOATS.forEach((_, bi) => {
      for (const seat of [0, 1]) {
        const n = base(7, 0, 0, 0, 0);
        n.boat = bi;
        n.seat = seat;
        n.sit = true;
        n.job = "fish";
        n.fem = false;
        n.band = true;
        npcs.push(n);
      }
    });
    // REVISI v34: PELABUHAN IKAN — penjual di balik meja lapak (menghadap darat) & pembeli yang menawar ikan
    {
      const H = W.harborFrame();
      // REVISI v35: 4 lapak (indeks 0, 1, 5, 6) + kuli angkut peti di pangkal dermaga
      [0, 1, 5, 6].map((k) => H.solids[k]!).forEach((sl, si0) => {
        const si = si0 % 2;
        const uc = (sl.u0 + sl.u1) / 2,
          tc = (sl.t0 + sl.t1) / 2;
        {
          const [x, z] = W.harborPoint(sl.u1 + 0.65, tc);
          const n = base(1, x, z, H.quay.top, yawOfLocal(-H.c, -H.sn));
          n.fem = si === 1;
          n.job = "harbor";
          npcs.push(n);
        }
        for (let b = 0; b < (si ? 1 : 2); b++) {
          const [x, z] = W.harborPoint(sl.u0 - 0.75, tc + (b - (si ? 0 : 0.5)) * 1.4);
          const n = base(3, x, z, H.quay.top, yawOfLocal(H.c, H.sn));
          n.fem = b === 0;
          n.job = "harbor";
          npcs.push(n);
        }
        void uc;
      });
    }
    {
      const [x, z] = W.toWorld(CP.seller[0], CP.seller[1]);
      const [dx, dz] = W.toWorld(CP.door[0], CP.door[1]);
      const n = base(8, x, z, CY, Math.atan2(dx - x, dz - z) + 0.6);
      n.fem = false;
      n.sc = 1.08;
      n.job = "seller"; // REVISI v37: penjual rumah 07.00–17.00
      npcs.push(n);
    }
  }
  // REVISI v36: 3 PENGELANA KAFILAH duduk begadang mengelilingi api unggun, bergiliran bercerita (W.caravanCamp)
  W.caravanCamp().seats.forEach((S, i) => {
    const fl = W.exploreFloor(S.x, S.z);
    // REVISI v37: pengelana DATANG MALAM SAJA (17.00–05.00) & duduk BERSILA di bantal (pinggul ±0.2 m di atas tanah)
    const gy = Math.max(W.urukSurfaceY(S.x, S.z), fl >= W.BLOCK ? -1e3 : fl);
    const n = base(9, S.x, S.z, gy - 0.31, S.yaw); // REVISI v63: bantal kini 5 cm lebih tinggi (di atas permadani)
    n.sit = true;
    n.cross = true;
    n.job = "camp";
    n.camp = i;
    n.fem = i === 1;
    n.band = i !== 1;
    n.sc = 1.05;
    npcs.push(n);
  });
  // variasi aksesori (hash per warga → tidak mengganggu urutan acak tata letak)
  npcs.forEach((n, i) => {
    const h = ((i * 2654435761) >>> 0) / 4294967296;
    if (n.band === undefined) n.band = !n.fem && n.kind !== 6 && h < 0.55;
    n.jar = n.kind === 0 && n.fem && !n.load && h > 0.62;
    // REVISI v37: posisi kerja awal warga diam / petani → dipulihkan saat datang bekerja lagi setelah pulang
    if (!n.path && n.kind !== 0 && n.boat === undefined) n.w0 = [n.x, n.y, n.z, n.yaw];
    n.sit0 = !!n.sit;
  });
  const nBroom = npcs.filter((n) => n.kind === 5).length;

  // REVISI v30: MODEL BAJU, RAMBUT & WAJAH per warga — siluet berbeda sesuai peran (bukan hanya warna)
  const N = npcs.length,
    G = partGeos();
  const cOut = new Uint8Array(N),
    cHairV = new Uint8Array(N),
    cCell = new Uint8Array(N);
  npcs.forEach((n, i) => {
    const hb = ((i * 2246822519) >>> 0) >>> 5;
    const pick = (a: readonly number[]) => a[hb % a.length]!;
    if (!n.fem)
      cOut[i] =
        n.kind === 6 ? 2 : n.kind === 1 ? 1 : n.kind === 2 || n.kind === 4 || n.kind === 5 || n.kind === 7 ? 0 : n.kind === 3 ? pick([1, 3]) : n.kind === 8 ? 3 : pick([0, 1, 3, 3, 0, 1, 2]);
    else
      cOut[i] =
        n.kind === 6 ? 2 : n.kind === 1 || n.kind === 2 ? 3 : n.kind === 3 ? pick([1, 3]) : n.kind === 4 ? pick([0, 3]) : n.kind === 8 ? 1 : pick([0, 1, 3, 0, 1, 2, 3]);
    cHairV[i] = n.fem
      ? n.kind === 6 ? pick([1, 1, 3]) : pick([0, 1, 2, 3, 0, 2])
      : n.kind === 6 ? pick([3, 1]) : n.kind === 2 || n.kind === 7 ? pick([2, 0]) : pick([0, 1, 2, 0, 1, 3]);
    // sorban / kopiah / kerudung sudah menutup kepala → tanpa ikat kepala
    if (!n.fem && cHairV[i]! >= 2) n.band = false;
    cCell[i] = n.fem
      ? n.kind === 6 ? FACE_CELL.noble : FACE_CELL.female + ((hb >>> 3) % 4)
      : n.kind === 6 && hb % 2 ? FACE_CELL.elder : FACE_CELL.male + ((hb >>> 3) % 4);
  });
  const count = (fn: (n: Npc, i: number) => boolean) => npcs.filter(fn).length;
  const nM = count((n) => !n.fem),
    nW = N - nM,
    nL = count((n) => n.load || n.fp !== undefined), // REVISI v34: petani bisa memikul ikatan gandum
    nBand = count((n) => !!n.band),
    nBasket = count((n) => n.kind === 2 || n.kind === 7),
    nJar = count((n) => !!n.jar),
    nRod = count((n) => n.kind === 7);
  const crowdSphere = new THREE.Sphere(new THREE.Vector3(W.CX, W.CY + 4, W.CZ), W.WALL_R + 40);
  // REVISI v30: satu material kerumunan (warna instans hanya mewarnai bagian kain/kulit/rambut, aksen tetap)
  const cMat = crowdMaterial();
  const mk = (geo: THREE.BufferGeometry, n: number, mat: THREE.Material = cMat) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
    m.count = 0;
    // REVISI v25 (FRUSTUM CULLING PINTAR): culling AKTIF dengan bola batas tetap seluas kota (instans bergerak di dalamnya)
    m.frustumCulled = true;
    m.boundingSphere = crowdSphere;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.visible = false;
    group.add(m);
    return m;
  };
  /** mesh berwarna instans: slot warna dibuat SEKALI di awal (tidak pernah dibuat belakangan → tidak ada slot putih) */
  const mkC = (geo: THREE.BufferGeometry, n: number) => {
    const m = mk(geo, n);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3).fill(0.6), 3);
    m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    return m;
  };
  const mkFace = (geo: THREE.BufferGeometry, n: number) => {
    const cell = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 2), 2);
    cell.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("aCell", cell);
    const m = mk(geo, n, faceMaterialInstanced());
    m.renderOrder = 2;
    return { m, cell };
  };
  const nO = [0, 1, 2, 3, 4, 5, 6, 7].map((v) => count((n, i) => (n.fem ? 4 : 0) + cOut[i]! === v)),
    nH = [0, 1, 2, 3, 4, 5, 6, 7].map((v) => count((n, i) => (n.fem ? 4 : 0) + cHairV[i]! === v));
  const FM = mkFace(G.faceM, nM),
    FWf = mkFace(G.faceW, nW);
  const I = {
    outfit: [...G.outfitM, ...G.outfitW].map((geo, v) => mkC(geo, nO[v]!)),
    hair: [...G.hairM, ...G.hairW].map((geo, v) => mkC(geo, nH[v]!)),
    headM: mkC(G.headM, nM),
    headW: mkC(G.headW, nW),
    faceM: FM.m,
    faceW: FWf.m,
    tiara: mk(G.tiara, nW),
    beard: mkC(G.beard, nM),
    thigh: mkC(G.thigh, N * 2),
    shin: mkC(G.shin, N * 2),
    upArm: mkC(G.upArm, N * 2),
    foreArm: mkC(G.foreArm, N * 2),
    load: mkC(G.load, nL),
    band: mkC(G.band, nBand),
    basket: mk(G.basket, nBasket),
    jar: mk(G.jar, nJar),
    rod: mk(G.rod, nRod),
    broom: mk(
      (() => {
        const L: THREE.BufferGeometry[] = [];
        // REVISI v31: sapu buluh Mesopotamia — gagang kayu + ikatan tali + ijuk MELEBAR ke bawah (dulu kerucut terbalik)
        put(L, cyl(0.022, 0.02, 1.35, 6), 0x8a6a3a, [0, 0.6, 0]);
        put(L, new THREE.CylinderGeometry(0.045, 0.17, 0.42, 9, 1, true), 0xc8b070, [0, -0.15, 0], Z, [1, 1, 0.42]);
        put(L, cyl(0.17, 0.17, 0.012, 9), 0xb09a5a, [0, -0.36, 0], Z, [1, 1, 0.42]);
        put(L, new THREE.TorusGeometry(0.05, 0.012, 4, 10), 0x5a3a1a, [0, 0.05, 0], [PI / 2, 0, 0], [1, 0.5, 1]);
        put(L, new THREE.TorusGeometry(0.075, 0.01, 4, 10), 0x5a3a1a, [0, -0.06, 0], [PI / 2, 0, 0], [1, 0.48, 1]);
        return merge(L);
      })(),
      nBroom,
    ),
  };
  // REVISI v31: nama mesh alat & lengan (diagnostik/uji genggaman)
  I.broom.name = "npc-broom";
  I.rod.name = "npc-rod";
  I.jar.name = "npc-jar";
  I.foreArm.name = "npc-forearm";
  const col = new THREE.Color();
  // REVISI v23: warna tiap warga disimpan → instans DIPADATKAN tiap frame (hanya warga terlihat yang digambar)
  const cSkin = new Uint32Array(N),
    cCloth = new Uint32Array(N),
    cHair = new Uint32Array(N),
    cHair2 = new Uint32Array(N),
    cLoad = new Uint32Array(N),
    cBand = new Uint32Array(N),
    cBeard = new Float32Array(N),
    cTiara = new Float32Array(N),
    cCellU = new Float32Array(N),
    cCellV = new Float32Array(N);
  const VEIL = [0xe8e0cc, 0x2a3e7a, 0x9a2a22, 0x4a6a3a, 0xd8c8a0, 0x7a4a8a, 0xc0902a];
  npcs.forEach((n, i) => {
    const skin = SKIN[Math.floor(r() * SKIN.length)]!,
      cl =
        n.kind === 6
          ? [0x2a3e7a, 0x7a2a4a, 0xe8dcc0][Math.floor(r() * 3)]!
          : CLOTH[Math.floor(r() * CLOTH.length)]!,
      hr = HAIR[Math.floor(r() * HAIR.length)]!;
    cSkin[i] = skin;
    cCloth[i] = cl;
    cHair[i] = hr;
    const hv = cHairV[i]!;
    // warna mesh rambut: rambut asli, atau warna kain untuk sorban/kopiah/kerudung
    cHair2[i] = !n.fem && hv >= 2 ? VEIL[(i * 5 + 1) % VEIL.length]! : n.fem && hv === 3 ? VEIL[(i * 3 + 2) % VEIL.length]! : hr;
    if (n.load) cLoad[i] = LOADC[Math.floor(r() * LOADC.length)]!;
    cBand[i] = BAND[(i * 7 + 3) % BAND.length]!;
    // REVISI v28: variasi janggut pria (0 = tanpa janggut/pemuda, pendek, sedang, panjang) & hiasan emas wanita
    const hb = (i * 2654435761) >>> 0;
    cBeard[i] = n.fem ? 0 : [0.001, 0.55, 1, 1, 1.3][hb % 5]!;
    cTiara[i] = n.fem && hv !== 3 ? ((hb >>> 4) % 3 === 0 ? 0.001 : 1) : 0.001;
    const [cu, cv] = cellOffset(cCell[i]!);
    cCellU[i] = cu;
    cCellV[i] = cv;
  });

  // ================================================================ PATROLI PRAJURIT
  // REVISI NPC: prajurit patroli kini BERSENDI — badan + 2 kaki yang diayun dari pinggul, langkah disamakan dengan
  //  jarak tempuh (kaki menapak, tidak lagi "melayang/meluncur" seperti patung yang digeser). Semua prajurit = 3 draw call.
  type PatrolSoldier = {
    p: number;
    u: number;
    dir: number;
    sp: number;
    ph: number;
    blue: boolean;
    yaw: number;
  };
  const patrolSoldiers: PatrolSoldier[] = [];
  const gBlue = guardGeo(0x2456b8),
    gRed = guardGeo(0x8a1c1c),
    gMat = lit();
  patrolP.forEach((path, i) => {
    const count = i < 3 ? 4 : 3; // lebih banyak prajurit di atas tembok
    for (let k = 0; k < count; k++)
      patrolSoldiers.push({
        p: i,
        u: (k / count) * path.len,
        dir: 1,
        sp: 1.15,
        ph: k * 1.5,
        blue: (i + k) % 2 === 1,
        yaw: 0,
      });
  });
  const soldierSphere = new THREE.Sphere(new THREE.Vector3(W.CX, W.CY + 4, W.CZ), W.WALL_R + 40);
  // REVISI v26 (PRAJURIT NYASAR TANPA KAKI): dulu matriks instans bawaan = identitas & count penuh → prajurit yang belum
  //  pernah diperbarui (di luar jarak pandang) tergambar menumpuk di titik (0,0,0) TANPA KAKI. Kini semua slot diawali
  //  skala 0 (tersembunyi), count = 0, dan tiap frame instans DIPADATKAN: hanya prajurit terlihat (badan + 2 kaki).
  const _hide = new THREE.Matrix4().makeScale(0, 0, 0);
  const mkSoldierIM = (geo: THREE.BufferGeometry, count: number, mat: THREE.Material = gMat) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, count));
    for (let i = 0; i < Math.max(1, count); i++) m.setMatrixAt(i, _hide);
    m.count = 0;
    m.boundingSphere = soldierSphere;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(m);
    return m;
  };
  const nBlueS = patrolSoldiers.filter((p) => p.blue).length;
  const SOL = {
    blue: mkSoldierIM(guardGeo(0x2456b8, false), nBlueS),
    red: mkSoldierIM(guardGeo(0x8a1c1c, false), patrolSoldiers.length - nBlueS),
    leg: mkSoldierIM(guardLegGeo(), patrolSoldiers.length * 2),
    // REVISI v30: wajah prajurit = bidang tekstur anime (sel prajurit), ikut matriks badan
    face: mkSoldierIM(WAR_FACE, patrolSoldiers.length, faceMaterial()),
  };

  // ================================================================ REVISI v27: VISUAL KEHIDUPAN KOTA (simulasi di urukCivic)
  //  regu penjaga pengejar · RANTAI SURGAWI Enkidu (aset HD gym) · Gilgamesh + Gate of Babylon (aset HD hero playable)
  //  · pilar cahaya tujuan quest + panah penunjuk · Siduri turun ke kaki tangga · ikon "!" pemberi quest · rumah
  const CVX = (() => {
    const root = new THREE.Group();
    root.name = "uruk-civic";
    group.add(root);
    // ---- regu penjaga pengejar (badan + 2 kaki berayun), pool 10
    const GPOOL = 10;
    const guardsG = Array.from({ length: GPOOL }, (_, i) => {
      const gr = new THREE.Group();
      gr.add(new THREE.Mesh(guardGeo(i % 2 ? 0x2456b8 : 0x8a1c1c, false), gMat));
      gr.add(new THREE.Mesh(WAR_FACE, faceMaterial()));
      const legs: THREE.Object3D[] = [];
      for (const sd of [-1, 1]) {
        const pv = new THREE.Group();
        pv.position.set(sd * 0.1, GUARD_HIP, 0);
        pv.add(new THREE.Mesh(guardLegGeo(), gMat));
        gr.add(pv);
        legs.push(pv);
      }
      gr.scale.setScalar(1.08);
      gr.visible = false;
      root.add(gr);
      return { gr, legs, ph: 0, px: 0, pz: 0 };
    });
    const add = (c: number, o = 1) =>
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: o,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      });
    // ---- RANTAI (dipakai Enkidu & Gilgamesh): mata rantai emas + cangkang emas bercahaya + aura giok
    const MAXL = 1400;
    const linkGeo = new THREE.TorusGeometry(0.16, 0.045, 6, 12);
    const mkI = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
      const m = new THREE.InstancedMesh(geo, mat, n);
      m.frustumCulled = false;
      m.count = 0;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      root.add(m);
      return m;
    };
    const links = mkI(
      linkGeo,
      new THREE.MeshLambertMaterial({ color: 0xf2dfa0, emissive: 0x6a4a0a }),
      MAXL,
    );
    const linksGlow = mkI(linkGeo, add(0xffcf4a, 0.32), MAXL);
    const linksJade = mkI(new THREE.TorusGeometry(0.16, 0.085, 4, 10), add(0x46f08e, 0.1), MAXL);
    const MAXT = 24;
    const tips = mkI(
      giantTipGeometry(),
      new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x5a3a08 }),
      MAXT,
    );
    const tipsGlow = mkI(giantTipGeometry(), add(0xffe9a0, 0.35), MAXT);
    // REVISI v29: kepala tombak kristal emas khas rantai Gilgamesh playable (bilah kristal 4 sisi + 2 duri + cincin)
    const MAXG = 12;
    const gSpearGeo = (() => {
      const L: THREE.BufferGeometry[] = [];
      put(L, new THREE.OctahedronGeometry(0.2, 0), 0xfff0b8, [0, 0, 0.42], Z, [0.85, 0.85, 3.1]);
      put(L, new THREE.OctahedronGeometry(0.12, 0), 0xffd257, [0, 0, 0.1], Z, [1.4, 0.5, 1.2]);
      for (const sd of [-1, 1])
        put(L, cone(0.06, 0.36, 4), 0xffd257, [sd * 0.15, 0, -0.02], [-PI / 2, 0, sd * 0.7]);
      put(L, new THREE.TorusGeometry(0.1, 0.028, 5, 12), 0xe0a030, [0, 0, -0.08]);
      return merge(L);
    })();
    const gSpear = mkI(
      gSpearGeo,
      new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x7a5410 }),
      MAXG,
    );
    const gSpearAura = mkI(gSpearGeo, goldAuraMaterial(0.42), MAXG);
    // REVISI v29: AKAR & SULUR Enkidu (spesialis alam): akar hijau-emas tumbuh dari tanah melilit kaki pemain + rumput
    const ROOTS = 14;
    const rootGeo = (() => {
      const L: THREE.BufferGeometry[] = [];
      put(L, cone(0.1, 1.7, 6), 0x3a8a3a, [0, 0.85, 0]);
      put(L, cone(0.05, 0.5, 5), 0x6ad04a, [0.06, 1.1, 0], [0, 0, -0.9]);
      put(L, sph(0.09, 6, 4), 0x8aff6a, [0.25, 1.3, 0], Z, [1.6, 0.35, 0.8]);
      put(L, sph(0.07, 6, 4), 0x8aff6a, [-0.18, 0.7, 0.05], Z, [1.5, 0.35, 0.8]);
      return merge(L);
    })();
    const roots = mkI(
      rootGeo,
      new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0a2a08 }),
      ROOTS,
    );
    const rootsGlow = mkI(rootGeo, add(0x9affb0, 0.16), ROOTS);
    const eSigil = new THREE.Mesh(
      new THREE.RingGeometry(0.82, 1, 72).rotateX(-PI / 2),
      add(0xffe08a, 0),
    );
    const eSigil2 = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), add(0x7aff9a, 0));
    root.add(eSigil, eSigil2);
    let nl = 0,
      nt = 0,
      ng = 0,
      jade = true;
    const _o = new THREE.Object3D(),
      _d = new THREE.Vector3(),
      _a = new THREE.Vector3(),
      _b = new THREE.Vector3(),
      _c = new THREE.Vector3(),
      _y = new THREE.Vector3(0, 1, 0),
      _zf = new THREE.Vector3(0, 0, 1);
    const putLink = (
      x: number,
      y: number,
      z: number,
      dx: number,
      dy: number,
      dz: number,
      i: number,
      sc: number,
    ) => {
      if (nl >= MAXL) return;
      _d.set(dx, dy, dz).normalize();
      _o.position.set(x, y, z);
      _o.quaternion.setFromUnitVectors(_y, _d);
      _o.rotateY(i % 2 ? PI / 2 : 0);
      _o.scale.set(sc * 0.7, sc * 1.2, sc);
      _o.updateMatrix();
      links.setMatrixAt(nl, _o.matrix);
      _o.scale.set(sc * 0.76, sc * 1.28, sc * 1.06);
      _o.updateMatrix();
      linksGlow.setMatrixAt(nl, _o.matrix);
      if (jade) _o.scale.set(sc * 0.8, sc * 1.3, sc * 1.1);
      else _o.scale.setScalar(0.0001);
      _o.updateMatrix();
      linksJade.setMatrixAt(nl, _o.matrix);
      nl++;
    };
    /** waktu animasi rantai (diisi tiap frame) */
    let chainT = 0;
    /** rantai melengkung (Bezier kuadrat) dari a ke b dengan tonjolan `bow`, digambar sampai fraksi `k`.
     *  REVISI v29: `wave` = liukan ular ke samping (rantai Enkidu MENGEJAR, tidak lurus kaku) yang mereda saat
     *  rantai sampai & mengencang; `gilTip` = kepala tombak kristal emas Gilgamesh (seperti skill playable-nya) */
    const chainCurve = (
      a: THREE.Vector3,
      b: THREE.Vector3,
      bow: number,
      k: number,
      sc: number,
      tip: boolean,
      wave = 0,
      gilTip = false,
      seed = 0,
    ) => {
      _c.set((a.x + b.x) / 2, (a.y + b.y) / 2 + bow, (a.z + b.z) / 2);
      const L = a.distanceTo(b) + Math.abs(bow);
      const n = Math.min(90, Math.max(4, Math.round((L * k) / (0.3 * sc))));
      const hx = b.x - a.x,
        hz = b.z - a.z,
        hl = Math.hypot(hx, hz) || 1,
        sx = -hz / hl,
        sz = hx / hl,
        wv = wave * (k < 1 ? 1 : 0.18);
      let px = a.x,
        py = a.y,
        pz = a.z;
      for (let i = 1; i <= n; i++) {
        const u = (i / n) * k,
          v = 1 - u;
        const w =
          wv * Math.sin(u * PI * 3.2 - chainT * 11 + seed) * Math.sin((u / Math.max(k, 0.01)) * PI);
        const x = v * v * a.x + 2 * v * u * _c.x + u * u * b.x + sx * w,
          y =
            v * v * a.y +
            2 * v * u * _c.y +
            u * u * b.y +
            wv * 0.35 * Math.cos(u * PI * 2.4 - chainT * 8 + seed) * Math.sin(u * PI),
          z = v * v * a.z + 2 * v * u * _c.z + u * u * b.z + sz * w;
        putLink((x + px) / 2, (y + py) / 2, (z + pz) / 2, x - px, y - py, z - pz, i, sc);
        px = x;
        py = y;
        pz = z;
      }
      if (tip && gilTip && ng < MAXG && k < 0.999) {
        const u = k,
          v = 1 - u;
        _d.set(
          2 * v * (_c.x - a.x) + 2 * u * (b.x - _c.x),
          2 * v * (_c.y - a.y) + 2 * u * (b.y - _c.y),
          2 * v * (_c.z - a.z) + 2 * u * (b.z - _c.z),
        ).normalize();
        _o.position.set(px, py, pz);
        _o.quaternion.setFromUnitVectors(_zf, _d);
        _o.scale.setScalar(1.15 * sc);
        _o.updateMatrix();
        gSpear.setMatrixAt(ng, _o.matrix);
        _o.scale.setScalar(1.45 * sc);
        _o.updateMatrix();
        gSpearAura.setMatrixAt(ng++, _o.matrix);
        return;
      }
      if (tip && nt < MAXT && k < 0.999) {
        // ujung tombak emas di kepala rantai yang masih melesat
        const u = k,
          v = 1 - u;
        _d.set(
          2 * v * (_c.x - a.x) + 2 * u * (b.x - _c.x),
          2 * v * (_c.y - a.y) + 2 * u * (b.y - _c.y),
          2 * v * (_c.z - a.z) + 2 * u * (b.z - _c.z),
        ).normalize();
        _o.position.set(px, py, pz);
        _o.quaternion.setFromUnitVectors(_zf, _d);
        _o.scale.setScalar(0.55 * sc);
        _o.updateMatrix();
        tips.setMatrixAt(nt, _o.matrix);
        _o.scale.setScalar(0.62 * sc);
        _o.updateMatrix();
        tipsGlow.setMatrixAt(nt++, _o.matrix);
      }
    };
    /** lilitan rantai mengikat tubuh (3 cincin miring berputar pelan) */
    const coil = (x: number, y: number, z: number, k: number, t: number) => {
      for (let r = 0; r < 3; r++) {
        const hy = y + 0.55 + r * 0.42,
          rad = 0.42 - r * 0.04,
          tilt = (r - 1) * 0.28,
          n = Math.round(14 * k);
        for (let i = 0; i < n; i++) {
          const a = (i / 14) * TAU + t * (r % 2 ? 0.6 : -0.6) + r;
          const cx = x + Math.cos(a) * rad,
            cz = z + Math.sin(a) * rad,
            cy = hy + Math.sin(a) * tilt * rad;
          putLink(cx, cy, cz, -Math.sin(a), Math.cos(a) * tilt * 0.4, Math.cos(a), i, 0.85);
        }
      }
    };
    const chainsBegin = () => {
      nl = nt = ng = 0;
    };
    const chainsEnd = () => {
      for (const m of [links, linksGlow, linksJade]) {
        m.count = nl;
        m.instanceMatrix.needsUpdate = nl > 0;
      }
      for (const m of [tips, tipsGlow]) {
        m.count = nt;
        m.instanceMatrix.needsUpdate = nt > 0;
      }
      for (const m of [gSpear, gSpearAura]) {
        m.count = ng;
        m.instanceMatrix.needsUpdate = ng > 0;
      }
    };
    // ---- portal Enkidu (permukaan emas beriak dengan sentuhan giok) — 10 portal dari segala arah
    const EN = 10;
    const eSurf = mkI(
      new THREE.CircleGeometry(1, 40),
      new THREE.MeshBasicMaterial({
        map: gateTexture(),
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
      }),
      EN,
    );
    const eRim = mkI(new THREE.TorusGeometry(0.98, 0.035, 6, 64), add(0xbfffd0, 0.9), EN);
    const eGlow = glowSprite(0x9affb8, 1, 0);
    root.add(eGlow);
    // REVISI v29: portal Enkidu SELALU terbuka di TANAH (khas Enkidu — beda dengan GOB Gilgamesh di udara),
    //  melingkar di sekitar pemain pada dua cincin jarak; rantai menyembul lalu meliuk mengejar seperti ular
    const ePts = Array.from({ length: EN }, (_, k) => {
      const a = (k / EN) * TAU + 0.3;
      return { a, r: k % 2 ? 6.2 : 4.0, h: 0.06, d: 0.05 + (k % 5) * 0.09 };
    });
    // ---- Gilgamesh + Gate of Babylon
    const gil = gilgamesh();
    outline(gil.root);
    gil.root.traverse((o) => {
      if (o.name === "ea-charge-tip") o.visible = false;
    });
    gil.root.children.forEach((c, i) => {
      if (i > 0 && c !== gil.rig.body) c.visible = false;
    });
    const gilHold = new THREE.Group();
    gilHold.add(gil.root);
    gilHold.visible = false;
    root.add(gilHold);
    const disk = new THREE.Mesh(new THREE.CircleGeometry(1.6, 40), add(0xffd257, 0.6));
    disk.rotation.x = -PI / 2;
    gilHold.add(disk);
    const gilGlow = glowSprite(0xffe08a, 1, 0);
    root.add(gilGlow);
    const GP = 40,
      CHP = 6;
    const gob = createGobPortalSet(root, GP + CHP);
    const TG = treasureGeometries().slice(0, 4);
    const tMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x4a3008 });
    const aura = goldAuraMaterial(0.32);
    const wpn = TG.map((geo) => ({ body: mkI(geo, tMat, GP), shell: mkI(geo, aura, GP) }));
    const BL = 14;
    const blasts = Array.from({ length: BL }, () => {
      const s = glowSprite(0xffe6a0, 1, 0);
      root.add(s);
      return s;
    });
    const dust = Array.from({ length: BL }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.3, 1, 28), add(0xffd890, 0));
      m.rotation.x = -PI / 2;
      root.add(m);
      return m;
    });
    const _po = new THREE.Object3D();
    // ---- pilar cahaya tujuan quest + cincin + panah penunjuk di tanah dekat pemain
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 22, 20, 1, true),
      add(0x7fe8ff, 0.28),
    );
    beam.visible = false;
    root.add(beam);
    const beamCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 22, 10, 1, true),
      add(0xdff8ff, 0.45),
    );
    beam.add(beamCore);
    const tRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.75, 40), add(0x7fe8ff, 0.8));
    tRing.rotation.x = -PI / 2;
    tRing.visible = false;
    root.add(tRing);
    const arrowG = (() => {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0.9);
      sh.lineTo(0.55, 0.05);
      sh.lineTo(0.2, 0.05);
      sh.lineTo(0.2, -0.6);
      sh.lineTo(-0.2, -0.6);
      sh.lineTo(-0.2, 0.05);
      sh.lineTo(-0.55, 0.05);
      sh.closePath();
      const g2 = new THREE.ShapeGeometry(sh);
      g2.rotateX(-PI / 2);
      g2.rotateY(PI); // ujung panah ke +Z lokal
      return g2;
    })();
    const arrow = new THREE.Mesh(arrowG, add(0x7fe8ff, 0.85));
    arrow.visible = false;
    root.add(arrow);
    // ---- Siduri turun menemui pemain di kaki tangga
    const sid2 = siduriRig();
    sid2.root.scale.setScalar(1.06);
    sid2.root.visible = false;
    root.add(sid2.root);
    const [stx, stz] = W.toWorld(W.ZIG.stair.f0 - 6, 1.6);
    // ---- hadiah Raja: portal emas kecil di atas pemain + kilau
    const giftP = createGobPortalMesh();
    giftP.group.rotation.x = PI / 2;
    root.add(giftP.group);
    const giftGlow = glowSprite(0xffe08a, 1, 0);
    root.add(giftGlow);
    // ---- tikar duduk / alas tidur di depan rumah
    const mat = new THREE.Mesh(
      ((L: THREE.BufferGeometry[]) => {
        put(L, new THREE.BoxGeometry(1.3, 0.05, 2.3), 0xc8a060, [0, 0.025, 0]);
        for (let k = 0; k < 7; k++)
          put(L, new THREE.BoxGeometry(1.32, 0.055, 0.04), 0x8a6a30, [0, 0.03, -1 + k * 0.33]);
        put(L, new THREE.BoxGeometry(0.9, 0.16, 0.38), 0x7a2a28, [0, 0.1, -0.9]);
        put(L, new THREE.BoxGeometry(1.2, 0.06, 1.2), 0x3a5a8a, [0, 0.06, 0.45]);
        return merge(L);
      })([]),
      lit(),
    );
    mat.visible = false;
    root.add(mat);
    // ---- ikon "!" emas di atas pemberi quest + rumah emas kecil di atas penjual / rumah pribadi
    const bang = (() => {
      const L: THREE.BufferGeometry[] = [];
      put(L, new THREE.BoxGeometry(0.16, 0.5, 0.16), 0xffd257, [0, 0.42, 0]);
      put(L, new THREE.BoxGeometry(0.16, 0.16, 0.16), 0xffd257, [0, 0, 0]);
      return merge(L);
    })();
    const hut = (() => {
      const L: THREE.BufferGeometry[] = [];
      put(L, new THREE.BoxGeometry(0.5, 0.36, 0.5), 0x8affb0, [0, 0, 0]);
      put(L, cone(0.45, 0.32, 4), 0xffd257, [0, 0.34, 0], [0, PI / 4, 0]);
      return merge(L);
    })();
    const iconMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    const CP = civicPlaces();
    const fl0 = (x: number, z: number) => {
      const y = W.exploreFloor(x, z);
      return y >= W.BLOCK ? 0 : Math.max(0, y);
    };
    const iconAt = (f: number, s: number, hh: number) => {
      const [x, z] = W.toWorld(f, s);
      return new THREE.Vector3(x, Math.max(0, W.exploreFloor(x, z)) + hh, z);
    };
    const qIcons = CP.quests.map((q) => {
      let f = q.at[0],
        sv = q.at[1];
      if (q.id === "vendor") {
        const st = LY.stalls[0]!;
        f = st.f - Math.cos(st.yaw) * 0.3;
        sv = st.s - Math.sin(st.yaw) * 0.3;
      }
      const m = new THREE.Mesh(bang, iconMat);
      m.position.copy(iconAt(f, sv, 2.75));
      m.visible = false;
      root.add(m);
      return m;
    });
    const hIcon = new THREE.Mesh(hut, iconMat);
    hIcon.visible = false;
    root.add(hIcon);
    // REVISI v28: ikon kedua — rumah mewah (bila dimiliki) atau penjual rumah (bila rumah biasa sudah dibeli)
    const hIcon2 = new THREE.Mesh(hut, iconMat);
    hIcon2.visible = false;
    root.add(hIcon2);
    // ---- REVISI v28: ANGLO jalur tembok (quest Periksa Obor Malam) — menyala setelah diperiksa
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0xffa040,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const brzGeo = (() => {
      const L: THREE.BufferGeometry[] = [];
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * TAU;
        put(
          L,
          cyl(0.035, 0.03, 1.15, 5),
          0x6a4a28,
          [Math.cos(a) * 0.22, 0.55, Math.sin(a) * 0.22],
          [Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2],
        );
      }
      put(L, cyl(0.38, 0.2, 0.24, 14), 0xa8742a, [0, 1.15, 0]);
      put(L, new THREE.TorusGeometry(0.38, 0.03, 5, 18), 0xe0b048, [0, 1.27, 0], [PI / 2, 0, 0]);
      put(L, cyl(0.32, 0.32, 0.05, 12), 0x2a1a12, [0, 1.24, 0]);
      return merge(L);
    })();
    const brzMat = lit();
    const fireGeo = cone(0.26, 0.75, 9);
    const braziers = CP.torches.map(([f, sv]) => {
      const [x, z] = W.toWorld(f + 2.2, sv);
      const y = fl0(x, z);
      const g2 = new THREE.Group();
      g2.position.set(x, y, z);
      g2.add(new THREE.Mesh(brzGeo, brzMat));
      const fire = new THREE.Mesh(fireGeo, flameMat);
      fire.position.y = 1.6;
      const glow = glowSprite(0xffa040, 2.6, 0.55);
      glow.position.y = 1.6;
      g2.add(fire, glow);
      g2.visible = false;
      root.add(g2);
      return { g: g2, fire, glow, x, z };
    });
    // ---- REVISI v34: PERAHU NELAYAN bergerak pelan di Sungai Eufrat — awaknya warga HD (lihat BOATS / boatState),
    //  jala bundar DITEBAR (melebar di udara, mendarat dengan cipratan, tenggelam, ditarik kembali berisi ikan) dan
    //  tumpukan ikan di perahu bertambah setiap tarikan; dayung buritan mengayuh saat berlayar.
    const boatGeo = fishingBoatGeo(false);
    // REVISI v35: DoubleSide + lambung 2 lapis → perahu nelayan tidak lagi tembus pandang
    const boatMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    // lentera buritan (tiang + kap tembaga), menyala malam
    const lampGeo = (() => {
      const L: THREE.BufferGeometry[] = [];
      put(L, cyl(0.035, 0.045, 1.5, 5), 0x4a3018, [-0.45, 1.1, -2.55]);
      put(L, new THREE.BoxGeometry(0.4, 0.04, 0.05), 0x4a3018, [-0.3, 1.84, -2.55]);
      put(L, cyl(0.11, 0.09, 0.26, 8), 0xd89a3a, [-0.12, 1.66, -2.55]);
      put(L, cone(0.14, 0.12, 8), 0x5a3a1e, [-0.12, 1.86, -2.55]);
      return merge(L);
    })();
    const fishPileGeo = (() => {
      const L: THREE.BufferGeometry[] = [];
      const rr = rng(5151);
      put(L, cyl(0.36, 0.28, 0.44, 10), 0xb08a50, [0.3, 0.34, -0.7]);
      for (let k = 0; k < 14; k++)
        fishInto(L, [(rr() - 0.5) * 0.9, 0.18 + rr() * 0.16, -0.3 + (rr() - 0.5) * 1.8], rr() * TAU, 0.9 + rr() * 0.4, rr() < 0.25 ? 0xd8a070 : 0xb9c6cf);
      return merge(L);
    })();
    const netTex = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const g = c.getContext("2d")!;
      g.strokeStyle = "rgba(232,222,190,0.95)";
      g.lineWidth = 2;
      for (let i = -128; i <= 256; i += 12) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i + 128, 128);
        g.stroke();
        g.beginPath();
        g.moveTo(i, 128);
        g.lineTo(i + 128, 0);
        g.stroke();
      }
      const t2 = new THREE.CanvasTexture(c);
      t2.wrapS = t2.wrapT = THREE.RepeatWrapping;
      t2.repeat.set(3, 3);
      t2.colorSpace = THREE.SRGBColorSpace;
      return t2;
    })();
    const netGeo = new THREE.SphereGeometry(1, 20, 6, 0, TAU, PI / 2, PI / 2); // kubah terbalik = kantong jala
    const netMat = new THREE.MeshLambertMaterial({ map: netTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, color: 0xd8ccaa, depthWrite: false });
    const netRimGeo = new THREE.TorusGeometry(1, 0.035, 4, 28);
    const netRimMat = new THREE.MeshLambertMaterial({ color: 0x8a7a5a });
    const netFishGeo = (() => {
      const L: THREE.BufferGeometry[] = [];
      const rr = rng(6262);
      for (let k = 0; k < 10; k++) fishInto(L, [(rr() - 0.5) * 0.7, -0.35 - rr() * 0.3, (rr() - 0.5) * 0.7], rr() * TAU, 1, 0xc8d4dc);
      return merge(L);
    })();
    const splashMat = new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const ropeMat = new THREE.LineBasicMaterial({ color: 0xcfc39a });
    const oarGeo = (() => {
      const L: THREE.BufferGeometry[] = [];
      put(L, cyl(0.035, 0.035, 2.6, 5), 0x6a4a28, [0, -1.0, 0]);
      put(L, new THREE.BoxGeometry(0.05, 0.6, 0.22), 0x7a5432, [0, -2.25, 0]);
      return merge(L);
    })();
    const boats = BOATS.map((_, i) => {
      const g2 = new THREE.Group();
      g2.visible = false;
      const hull = new THREE.Mesh(boatGeo, boatMat);
      const pile = new THREE.Mesh(fishPileGeo, boatMat);
      const oar = new THREE.Mesh(oarGeo, boatMat);
      oar.position.set(0.72, 0.95, -2.3);
      const lamp = new THREE.Mesh(lampGeo, boatMat);
      const lglow = glowSprite(0xffb050, 2.4, 0.6);
      lglow.position.set(-0.12, 1.66, -2.55);
      const lfire = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), flameMat);
      lfire.position.copy(lglow.position);
      g2.add(hull, pile, oar, lamp, lglow, lfire);
      root.add(g2);
      const net = new THREE.Group();
      const bag = new THREE.Mesh(netGeo, netMat);
      const rim = new THREE.Mesh(netRimGeo, netRimMat);
      rim.rotation.x = PI / 2;
      const catchM = new THREE.Mesh(netFishGeo, boatMat);
      net.add(bag, rim, catchM);
      net.visible = false;
      root.add(net);
      const splash = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 28), splashMat.clone());
      splash.rotation.x = -PI / 2;
      splash.visible = false;
      root.add(splash);
      const ropeG = new THREE.BufferGeometry();
      ropeG.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
      const rope = new THREE.Line(ropeG, ropeMat);
      rope.frustumCulled = false;
      rope.visible = false;
      root.add(rope);
      return { g: g2, pile, oar, net, bag, rim, catchM, splash, rope, i, lglow, lfire };
    });
    // ---- REVISI v35: PERAHU TUMPANGAN PEMAIN (kerja Nelayan Perahu Malam) — perahu juragan lebih besar dengan geladak
    //  berdiri, lentera buritan & jala di haluan; mengikuti pemain di atas air, berayun & meninggalkan riak.
    const ride = (() => {
      const g2 = new THREE.Group();
      const hull = new THREE.Mesh(fishingBoatGeo(true, true), boatMat);
      hull.scale.setScalar(1.25);
      const lamp = new THREE.Mesh(lampGeo, boatMat);
      lamp.scale.setScalar(1.25);
      const glow = glowSprite(0xffb050, 3.2, 0.65);
      glow.position.set(-0.15, 2.08, -3.2);
      const wake = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.2, 32), splashMat.clone());
      wake.rotation.x = -PI / 2;
      wake.position.y = 0.08;
      g2.add(hull, lamp, glow, wake);
      g2.visible = false;
      root.add(g2);
      return { g: g2, glow, wake, yaw: 0, px: NaN, pz: NaN, sp: 0 };
    })();
    // ---- REVISI v28: ASAP TIPIS dapur rumah & dupa kuil (sprite ringan, hanya dihitung bila dekat kamera)
    const smokeSrc: { x: number; y: number; z: number; ph: number }[] = [];
    LY.houses.forEach((h, i) => {
      if (smokeSrc.length >= 7 || i % 23 !== 5) return;
      const [x, z] = W.toWorld(h.f, h.s);
      smokeSrc.push({ x, y: CY + h.h + 0.6, z, ph: i * 0.37 });
    });
    {
      const [x, z] = W.toWorld(W.TEMPLE.f, W.TEMPLE.s);
      smokeSrc.push({ x, y: CY + W.TEMPLE.tiers[2]!.top + 1.2, z, ph: 0.5 });
    }
    const PUFF = 5;
    const puffs = smokeSrc.flatMap(() =>
      Array.from({ length: PUFF }, () => {
        const sp = glowSprite(0xb8b2aa, 1, 0);
        sp.material.depthWrite = false;
        sp.visible = false;
        root.add(sp);
        return sp;
      }),
    );
    const fl = fl0;
    return {
      update(t: number, dt: number, cam: THREE.Vector3) {
        const V = civicView;
        // ---- penjaga (kaki melangkah sesuai jarak tempuh, tidak meluncur)
        for (let i = 0; i < GPOOL; i++) {
          const G = guardsG[i]!,
            gv = V.guards[i];
          G.gr.visible = !!gv;
          if (!gv) continue;
          const moved = Math.hypot(gv.x - G.px, gv.z - G.pz);
          G.px = gv.x;
          G.pz = gv.z;
          if (moved < 3) G.ph += moved / 0.22;
          G.gr.position.set(gv.x, fl(gv.x, gv.z), gv.z);
          G.gr.rotation.y = gv.yaw;
          const run = gv.run >= 0 && moved > 0.001;
          for (let k = 0; k < 2; k++)
            G.legs[k]!.rotation.x = run ? Math.sin(G.ph + k * PI) * 0.8 : 0;
          G.gr.position.y += run ? Math.abs(Math.cos(G.ph)) * 0.05 : 0;
          G.gr.rotation.x = run ? 0.14 : 0;
        }
        chainsBegin();
        chainT = t;
        // ---- ENKIDU: rantai surgawi dari 10 portal (tanah, samping & udara) — pasti mengikat
        const ev = V.enk;
        let eN = 0;
        if (ev) {
          jade = true;
          const py = fl(ev.px, ev.pz);
          _b.set(ev.px, py + 1.05, ev.pz);
          for (let k = 0; k < EN; k++) {
            const P = ePts[k]!;
            const open = Math.min(1, Math.max(0, (ev.t - P.d * 0.6) / 0.45));
            if (open <= 0) continue;
            // portal tidak boleh menghalangi kamera → geser menjauh dari arah kamera
            const camA = Math.atan2(cam.z - ev.pz, cam.x - ev.px);
            let da = Math.atan2(Math.sin(P.a - camA), Math.cos(P.a - camA));
            if (Math.abs(da) < 0.75) da = da < 0 ? -0.75 : 0.75;
            const pa = camA + da;
            const x = ev.px + Math.cos(pa) * P.r,
              z = ev.pz + Math.sin(pa) * P.r,
              y = py + P.h + (P.h < 1 ? 0.05 : 0);
            _a.set(x, y, z);
            _o.position.copy(_a);
            if (P.h < 1) _o.quaternion.setFromAxisAngle(_d.set(1, 0, 0), -PI / 2);
            else _o.lookAt(_b);
            _o.rotateZ(t * 0.8 + k);
            _o.scale.setScalar(open * (P.h < 1 ? 1.1 : 0.95));
            _o.updateMatrix();
            eSurf.setMatrixAt(eN, _o.matrix);
            eRim.setMatrixAt(eN++, _o.matrix);
            const k2 = Math.min(1, Math.max(0, (ev.t - 0.45 - P.d) / 0.65));
            // rantai menyembul dari portal tanah, melengkung tinggi & meliuk seperti ular sebelum mengikat
            if (k2 > 0) chainCurve(_a, _b, 2.2 + (k % 3) * 0.5, k2, 1, true, 0.75, false, k * 1.7);
          }
          const bind = Math.min(1, Math.max(0, (ev.t - 1.1) / 0.6));
          if (bind > 0) coil(ev.px, py, ev.pz, bind, t);
          // akar & sulur alam tumbuh dari tanah melilit kaki (t 0.8 →), lingkar sigil emas-giok di tanah
          const gr = Math.min(1, Math.max(0, (ev.t - 0.8) / 0.9));
          let nr = 0;
          if (gr > 0)
            for (let k = 0; k < ROOTS; k++) {
              const a = (k / ROOTS) * TAU + k * 0.37,
                rr = 0.55 + (k % 3) * 0.32,
                g2 = Math.min(1, Math.max(0, gr * 1.4 - (k % 4) * 0.12));
              if (g2 <= 0) continue;
              _o.position.set(ev.px + Math.cos(a) * rr, py, ev.pz + Math.sin(a) * rr);
              // condong ke dalam (melilit tubuh) & bergoyang pelan
              _o.rotation.set(0, -a + PI / 2, 0);
              _o.rotateZ(0.42 + Math.sin(t * 2 + k) * 0.06);
              _o.scale.set(0.9 + (k % 2) * 0.3, g2 * (0.8 + (k % 3) * 0.25), 0.9);
              _o.updateMatrix();
              roots.setMatrixAt(nr, _o.matrix);
              rootsGlow.setMatrixAt(nr++, _o.matrix);
            }
          roots.count = rootsGlow.count = nr;
          roots.instanceMatrix.needsUpdate = rootsGlow.instanceMatrix.needsUpdate = nr > 0;
          const sg = Math.min(1, ev.t / 0.5);
          eSigil.visible = eSigil2.visible = true;
          eSigil.position.set(ev.px, py + 0.07, ev.pz);
          eSigil.scale.setScalar(6.8 * sg);
          eSigil.rotation.y = t * 0.6;
          (eSigil.material as THREE.MeshBasicMaterial).opacity = 0.55 * sg;
          eSigil2.position.set(ev.px, py + 0.06, ev.pz);
          eSigil2.scale.setScalar(6.6 * sg);
          (eSigil2.material as THREE.MeshBasicMaterial).opacity = 0.09 + Math.sin(t * 3) * 0.03;
          eGlow.position.set(ev.px, py + 1.1, ev.pz);
          eGlow.scale.set(2.4, 3.2, 1);
          eGlow.material.opacity = 0.14 + Math.sin(t * 5) * 0.04;
        } else {
          eGlow.material.opacity = 0;
          eSigil.visible = eSigil2.visible = false;
          roots.count = rootsGlow.count = 0;
        }
        eSurf.count = eRim.count = eN;
        eSurf.instanceMatrix.needsUpdate = eRim.instanceMatrix.needsUpdate = eN > 0;
        // ---- GILGAMESH: muncul melayang → memaki → rantai Enkidu dari portal emas → Gate of Babylon
        const gv = V.gil;
        gob.begin();
        let wN = [0, 0, 0, 0],
          bi = 0;
        gilHold.visible = !!gv;
        if (gv) {
          jade = false;
          const py = fl(gv.px, gv.pz);
          const ky = Math.max(fl(gv.x, gv.z), py) + 3.2;
          const app = Math.min(1, gv.t / 0.9);
          gilHold.position.set(gv.x, ky - (1 - app) * 2, gv.z);
          gilHold.rotation.y = gv.yaw;
          gil.root.scale.setScalar(Math.max(0.02, app));
          disk.scale.setScalar(0.6 + app * 0.6);
          (disk.material as THREE.MeshBasicMaterial).opacity = 0.45 + Math.sin(t * 4) * 0.1;
          // pose: lengan bersedekap angkuh → tangan kanan terangkat memerintah gerbang harta
          const cmd = Math.min(1, Math.max(0, (gv.t - 4.3) / 0.4));
          const kr2 = gil.rig;
          kr2.armL.rotation.set(-0.75, 0, 0.55);
          gil.fores[0]!.rotation.x = -1.55;
          kr2.armR.rotation.set(-0.75 - cmd * 1.9, 0, -0.55 + cmd * 0.35);
          gil.fores[1]!.rotation.x = -1.55 * (1 - cmd) - 0.1;
          kr2.head.rotation.set(-0.12, 0, 0);
          kr2.torso.rotation.set(-0.06, 0, 0);
          kr2.legL.rotation.set(0, 0, 0.05);
          kr2.legR.rotation.set(0, 0, -0.05);
          gil.shins[0]!.rotation.x = gil.shins[1]!.rotation.x = 0;
          gilGlow.position.set(gv.x, ky + 1.2, gv.z);
          gilGlow.scale.set(5, 7, 1);
          gilGlow.material.opacity = (1 - app) * 0.9 + 0.12;
          // rantai emas dari 6 portal GOB di sekeliling pemain (t 2.4 →)
          _b.set(gv.px, py + 1.05, gv.pz);
          for (let k = 0; k < CHP; k++) {
            const open = Math.min(1, Math.max(0, (gv.t - 2.4 - k * 0.06) / 0.35));
            if (open <= 0) continue;
            // REVISI v29: seperti Rantai Surgawi Gilgamesh PLAYABLE — portal GOB melayang di UDARA (2.4–4.2 m),
            //  rantai emas melesat lurus (sedikit melendut) berkepala tombak kristal lalu mengunci
            const a = (k / CHP) * TAU + 0.5,
              h = 2.4 + (k % 3) * 0.9;
            _a.set(gv.px + Math.cos(a) * 5, py + h, gv.pz + Math.sin(a) * 5);
            _po.position.copy(_a);
            _po.lookAt(_b);
            gob.add(_po, open * 0.9, t, k);
            const k2 = Math.min(1, Math.max(0, (gv.t - 2.6 - k * 0.06) / 0.35));
            if (k2 > 0) chainCurve(_a, _b, -0.3 * (1 - k2 * 0.7), k2, 1, true, 0, true);
          }
          const bind = Math.min(1, Math.max(0, (gv.t - 3) / 0.5));
          if (bind > 0) coil(gv.px, py, gv.pz, bind, t);
          // dinding Gate of Babylon di belakang Raja (seperti melawan Berserker di Fate/Zero)
          const open = Math.min(1, Math.max(0, (gv.t - 4.2) / 0.7));
          if (open > 0) {
            const bx = Math.sin(gv.yaw),
              bz = Math.cos(gv.yaw); // arah Raja → pemain
            const rx = bz,
              rz = -bx;
            for (let k = 0; k < GP; k++) {
              const col = (k % 10) - 4.5,
                row = Math.floor(k / 10);
              const lat = col * 2.6 + (row % 2) * 1.3,
                back = 2.5 + Math.abs(col) * 0.35 + row * 0.6,
                hh = 1.5 + row * 2.9 + Math.cos(col * 0.35) * 1.2;
              const x = gv.x - bx * back + rx * lat,
                z = gv.z - bz * back + rz * lat,
                y = ky + hh - 1.5;
              _a.set(x, y, z);
              _po.position.copy(_a);
              _po.lookAt(_b);
              const s = open * (0.75 + ((k * 7) % 5) * 0.08);
              gob.add(_po, s, t, k + CHP);
              // senjata: muncul dari portal, melesat ke pemain, menancap sebentar
              if (gv.t < 4.8) continue;
              const rate = 1.35,
                cyc = ((((gv.t - 4.8) * rate + k * 0.618) % 1) + 1) % 1;
              const kind = (k * 3) % 4;
              const ox = Math.sin(k * 2.3) * 1.6,
                oz = Math.cos(k * 1.7) * 1.6;
              const tx = gv.px + ox,
                tz = gv.pz + oz,
                ty = py + 0.35;
              let px2: number, py2: number, pz2: number;
              const fly = 0.32;
              if (cyc < 0.12) {
                // ujung senjata keluar dari riak portal
                const e = cyc / 0.12;
                _d.set(tx - x, ty - y, tz - z).normalize();
                px2 = x - _d.x * (1 - e) * 1.2;
                py2 = y - _d.y * (1 - e) * 1.2;
                pz2 = z - _d.z * (1 - e) * 1.2;
              } else if (cyc < 0.12 + fly) {
                const e = (cyc - 0.12) / fly;
                const ee = e * e;
                px2 = x + (tx - x) * ee;
                py2 = y + (ty - y) * ee;
                pz2 = z + (tz - z) * ee;
              } else {
                px2 = tx;
                py2 = ty;
                pz2 = tz;
                if (cyc < 0.12 + fly + 0.09 && bi < BL) {
                  const e = (cyc - 0.12 - fly) / 0.09;
                  const bs = blasts[bi]!,
                    du = dust[bi]!;
                  bs.position.set(tx, ty + 0.4, tz);
                  bs.scale.setScalar(2.2 + e * 3);
                  bs.material.opacity = (1 - e) * 0.9;
                  du.position.set(tx, py + 0.06, tz);
                  du.scale.setScalar(0.6 + e * 2.4);
                  (du.material as THREE.MeshBasicMaterial).opacity = (1 - e) * 0.7;
                  bi++;
                }
                if (cyc > 0.86) continue; // tertancap lalu memudar kembali ke harta Raja
              }
              _d.set(tx - x, ty - y, tz - z).normalize();
              _o.position.set(px2, py2, pz2);
              _o.quaternion.setFromUnitVectors(_zf, _d);
              _o.scale.setScalar(1.25);
              _o.updateMatrix();
              const W4 = wpn[kind]!;
              W4.body.setMatrixAt(wN[kind]!, _o.matrix);
              _o.scale.setScalar(1.34);
              _o.updateMatrix();
              W4.shell.setMatrixAt(wN[kind]!++, _o.matrix);
            }
          }
        } else gilGlow.material.opacity = 0;
        gob.end();
        for (let k = 0; k < 4; k++) {
          const W4 = wpn[k]!;
          W4.body.count = W4.shell.count = wN[k]!;
          W4.body.instanceMatrix.needsUpdate = W4.shell.instanceMatrix.needsUpdate = wN[k]! > 0;
        }
        for (let k = bi; k < BL; k++) {
          blasts[k]!.material.opacity = 0;
          (dust[k]!.material as THREE.MeshBasicMaterial).opacity = 0;
        }
        chainsEnd();
        // ---- pilar cahaya tujuan + panah penunjuk
        const tg = V.target;
        beam.visible = tRing.visible = !!tg;
        if (tg) {
          const ty = fl(tg[0], tg[1]);
          beam.position.set(tg[0], ty + 11, tg[1]);
          (beam.material as THREE.MeshBasicMaterial).opacity = 0.22 + Math.sin(t * 3) * 0.06;
          tRing.position.set(tg[0], ty + 0.07, tg[1]);
          tRing.scale.setScalar(1 + ((t * 0.8) % 1) * 0.5);
          (tRing.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - ((t * 0.8) % 1));
        }
        const [mx, mz] = V.me;
        const dd = tg ? Math.hypot(tg[0] - mx, tg[1] - mz) : 0;
        arrow.visible = !!tg && dd > 6 && !V.enk && !V.gil;
        if (arrow.visible && tg) {
          const a = Math.atan2(tg[0] - mx, tg[1] - mz);
          arrow.position.set(mx + Math.sin(a) * 2.2, fl(mx, mz) + 0.12, mz + Math.cos(a) * 2.2);
          arrow.rotation.y = a;
          arrow.scale.setScalar(1 + Math.sin(t * 5) * 0.08);
        }
        // ---- Siduri turun dari tangga agung ke kaki tangga
        const sv = V.siduri;
        sid2.root.visible = !!sv;
        if (sv) {
          const k = Math.min(1, sv.t / 2.2),
            e = k * k * (3 - 2 * k);
          const x = stx + (sv.x - stx) * e,
            z = stz + (sv.z - stz) * e;
          sid2.root.position.set(x, fl(x, z), z);
          sid2.root.rotation.y = k < 1 ? Math.atan2(sv.x - stx, sv.z - stz) : sv.yaw;
          _c.set(mx, fl(mx, mz) + 1.6, mz);
          sid2.update(t, _c);
        }
        // ---- hadiah Raja
        const gf = V.gift;
        if (gf) {
          const k = Math.min(1, gf.t / 0.5) * Math.min(1, (4 - gf.t) / 0.6);
          giftP.group.position.set(gf.x, fl(gf.x, gf.z) + 4.2, gf.z);
          giftP.set(Math.max(0, k), t);
          giftGlow.position.set(gf.x, fl(gf.x, gf.z) + 1.4, gf.z);
          giftGlow.scale.set(4, 6, 1);
          giftGlow.material.opacity = Math.max(0, k) * (0.5 + Math.sin(t * 9) * 0.2);
        } else {
          giftP.set(0, t);
          giftGlow.material.opacity = 0;
        }
        // ---- tikar / alas tidur di pintu rumah
        const rs = V.rest;
        mat.visible = !!rs;
        if (rs) {
          const off = rs.sleep ? -1.0 : 0.3;
          const mx2 = rs.x + Math.sin(rs.yaw) * off,
            mz2 = rs.z + Math.cos(rs.yaw) * off;
          mat.position.set(mx2, fl(rs.x, rs.z), mz2);
          mat.rotation.y = rs.yaw;
        }
        // ---- ikon quest & rumah (hanya selama Jelajah: civicView.givers kosong di luar Jelajah)
        for (let k = 0; k < qIcons.length; k++) {
          const m = qIcons[k]!,
            on = !!V.givers[k]?.on;
          m.visible = on && m.position.distanceToSquared(cam) < 140 * 140;
          if (m.visible) {
            m.rotation.y = t * 1.6;
            m.position.y += Math.sin(t * 2.2 + k) * 0.004;
          }
        }
        const hp = V.house ?? V.seller;
        hIcon.visible = !!hp && (cam.x - hp[0]) ** 2 + (cam.z - hp[1]) ** 2 < 140 * 140;
        if (hp && hIcon.visible) {
          hIcon.position.set(hp[0], CY + 3.1 + Math.sin(t * 2) * 0.08, hp[1]);
          hIcon.rotation.y = t * 0.8;
        }
        const hp2 = V.houseLux ?? (V.house ? V.seller : null);
        hIcon2.visible = !!hp2 && (cam.x - hp2[0]) ** 2 + (cam.z - hp2[1]) ** 2 < 140 * 140;
        if (hp2 && hIcon2.visible) {
          hIcon2.position.set(hp2[0], CY + 3.4 + Math.sin(t * 2 + 1) * 0.08, hp2[1]);
          hIcon2.rotation.y = -t * 0.8;
          hIcon2.scale.setScalar(V.houseLux ? 1.35 : 1);
        }
        // ---- anglo jalur tembok
        const exploring = V.givers.length > 0;
        for (let k = 0; k < braziers.length; k++) {
          const b = braziers[k]!,
            near = exploring && (cam.x - b.x) ** 2 + (cam.z - b.z) ** 2 < 150 * 150;
          b.g.visible = near;
          const on = near && !!V.torches[k]?.on;
          b.fire.visible = b.glow.visible = on;
          if (on) {
            b.fire.scale.set(
              1,
              0.85 + Math.sin(t * 13 + k) * 0.15 + Math.sin(t * 5.3 + k * 2) * 0.08,
              1,
            );
            b.glow.material.opacity = 0.45 + Math.sin(t * 9 + k) * 0.08;
          }
        }
        // ---- REVISI v35: perahu tumpangan pemain
        {
          const B = V.boat;
          ride.g.visible = !!B;
          if (B) {
            const mv = Number.isNaN(ride.px) ? 0 : Math.hypot(B.x - ride.px, B.z - ride.pz);
            ride.sp += (Math.min(1, mv / Math.max(1e-3, dt) / 6) - ride.sp) * Math.min(1, dt * 3);
            if (mv > 0.01 && mv < 3) ride.yaw = angLerp(ride.yaw, Math.atan2(B.x - ride.px, B.z - ride.pz), Math.min(1, dt * 2.5));
            else if (Number.isNaN(ride.px)) ride.yaw = B.yaw;
            ride.px = B.x;
            ride.pz = B.z;
            ride.g.position.set(B.x, -0.62 + Math.sin(t * 1.4) * 0.04, B.z);
            ride.g.rotation.set(Math.sin(t * 0.9) * 0.02, ride.yaw, Math.sin(t * 1.2) * 0.03);
            const wm = ride.wake.material as THREE.MeshBasicMaterial;
            wm.opacity = 0.35 * ride.sp;
            ride.wake.scale.setScalar(1 + ((t * 0.8) % 1) * 0.6);
            ride.glow.material.opacity = 0.55 + Math.sin(t * 8) * 0.06;
          } else ride.px = ride.pz = NaN;
        }
        // ---- REVISI v34: perahu nelayan Eufrat + jala tebar
        for (const b of boats) {
          const S = boatState(b.i, t);
          const B = berths[b.i % berths.length]!;
          // REVISI v36: perahu jala hanya melaut di jam nelayan (19.00–07.00); berganti saat jauh dari kamera (> 90 m)
          // REVISI v37: di luar jam nelayan perahu TIDAK hilang — BERSANDAR di slot tambat pelabuhan masing-masing
          //  (berjajar ±4 m, tidak menumpuk). Peralihan sungai ↔ dermaga hanya saat KEDUA tempat jauh / tak terlihat.
          {
            const want = jobOpen("fish", V.hour),
              far =
                (cam.x - S.x) ** 2 + (cam.z - S.z) ** 2 > 90 * 90 && (cam.x - B.x) ** 2 + (cam.z - B.z) ** 2 > 90 * 90;
            if (boatOn[b.i] !== want && (far || !b.g.visible)) boatOn[b.i] = want;
          }
          if (!boatOn[b.i]) {
            const nearD = exploring && (cam.x - B.x) ** 2 + (cam.z - B.z) ** 2 < 260 * 260;
            b.g.visible = nearD;
            b.net.visible = b.splash.visible = b.rope.visible = false;
            if (!nearD) continue;
            b.g.position.set(B.x, -0.6 + Math.sin(t * 1.2 + b.i * 2.1) * 0.04, B.z);
            b.g.rotation.set(0, B.yaw, Math.sin(t * 0.9 + b.i) * 0.03);
            const lampD = lightsOn(V.hour);
            b.lglow.visible = b.lfire.visible = lampD;
            b.oar.rotation.set(0.2, 0, 0.35);
            b.pile.scale.set(1, 0.3, 1);
            continue;
          }
          const near = exploring && (cam.x - S.x) ** 2 + (cam.z - S.z) ** 2 < 260 * 260;
          b.g.visible = near;
          if (!near) {
            b.net.visible = b.splash.visible = b.rope.visible = false;
            continue;
          }
          b.g.position.set(S.x, S.y, S.z);
          b.g.rotation.set(0, S.yaw, Math.sin(t * 1.1 + b.i) * 0.03);
          // REVISI v35: lentera buritan menyala dari senja sampai fajar
          // REVISI v37: semua lampu Uruk 17.00–05.00
          const lampOn = lightsOn(V.hour);
          b.lglow.visible = b.lfire.visible = lampOn;
          if (lampOn) b.lglow.material.opacity = 0.5 + Math.sin(t * 8 + b.i) * 0.07;
          const tau = S.tau;
          // dayung buritan: mengayuh saat berlayar, diam saat menjala
          b.oar.rotation.set(tau < 0 ? Math.sin(t * 1.9 + b.i) * 0.55 : 0.2, 0, 0.35);
          // tumpukan ikan bertambah tiap tarikan (5 tarikan → penuh, lalu dibongkar di pelabuhan)
          const full = (S.cyc % 6) / 5 + (tau > 7.5 ? 0.2 : 0);
          b.pile.scale.set(1, 0.35 + Math.min(1, full) * 0.75, 1);
          // titik tangan penebar jala & titik jatuh jala (5 m ke sisi tengah sungai)
          const [hx, hz] = boatPt(S, 0.15 + S.side * 0.45, 1.5),
            hy = S.y + 1.7;
          const [px, pz] = boatPt(S, S.side * 5.2, 2.2),
            wy = -0.5;
          let show = tau >= 0.6 && tau < 7.5,
            cx = px,
            cz = pz,
            cyy = wy,
            R = 2.4,
            depth = 0.25;
          if (tau >= 0.6 && tau < 1.4) {
            const k = (tau - 0.6) / 0.8;
            cx = hx + (px - hx) * k;
            cz = hz + (pz - hz) * k;
            cyy = hy + (wy - hy) * k + Math.sin(PI * k) * 2.2;
            R = 0.3 + 2.1 * Math.pow(k, 0.7);
            depth = 0.08;
          } else if (tau >= 1.4 && tau < 4.5) {
            const k = (tau - 1.4) / 3.1;
            cyy = wy - k * 0.25;
            depth = 0.25 + k * 0.25;
          } else if (tau >= 4.5 && tau < 7.5) {
            const k = (tau - 4.5) / 3;
            const [sx, sz] = boatPt(S, S.side * 1.2, 1.6);
            cx = px + (sx - px) * k;
            cz = pz + (sz - pz) * k;
            cyy = wy - 0.25 + (S.y + 1.0 - (wy - 0.25)) * k * k;
            R = 2.4 * (1 - k) + 0.42 * k;
            depth = 0.5 + k * 0.6;
          }
          b.net.visible = show;
          if (show) {
            b.net.position.set(cx, cyy, cz);
            b.net.rotation.set(0, t * 0.3, 0);
            b.bag.scale.set(R, depth, R);
            b.rim.scale.set(R, R, 1);
            b.catchM.visible = tau > 5.2;
            b.catchM.scale.setScalar(Math.max(0.3, Math.min(1, R)));
            b.catchM.position.y = -depth * 0.3;
            const ps = b.rope.geometry.getAttribute("position") as THREE.BufferAttribute;
            ps.setXYZ(0, hx, hy - 0.2, hz);
            ps.setXYZ(1, cx, cyy, cz);
            ps.needsUpdate = true;
          }
          b.rope.visible = show;
          // cipratan saat jala menyentuh air
          const sp = tau >= 1.4 && tau < 2.4;
          b.splash.visible = sp;
          if (sp) {
            const k = (tau - 1.4) / 1.0;
            b.splash.position.set(px, -0.47, pz);
            b.splash.scale.setScalar(2.2 + k * 1.8);
            (b.splash.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - k);
          }
        }
        // ---- asap tipis dapur & dupa
        for (let si = 0; si < smokeSrc.length; si++) {
          const S = smokeSrc[si]!,
            near = exploring && (cam.x - S.x) ** 2 + (cam.z - S.z) ** 2 < 130 * 130;
          for (let j = 0; j < PUFF; j++) {
            const sp = puffs[si * PUFF + j]!;
            sp.visible = near;
            if (!near) continue;
            const u = (t * 0.11 + j / PUFF + S.ph) % 1;
            sp.position.set(
              S.x + u * 1.6 + Math.sin(t * 0.7 + j) * 0.2,
              S.y + u * 6.5,
              S.z + u * 0.6,
            );
            const sc = 0.7 + u * 2.6;
            sp.scale.set(sc, sc, 1);
            sp.material.opacity = 0.2 * (1 - u) * Math.min(1, u * 6);
          }
        }
      },
    };
  })();

  // ================================================================ KERETA KUDA
  const CP = cartParts(),
    COATS = [0x6a4024, 0x8a4a22, 0xd8d0c0, 0x2a2420, 0x9a6a3a];
  const carts: Cart[] = [];
  const cartMat = lit();
  cartP.forEach((path, i) => {
    const coat = COATS[i % COATS.length]!;
    const root = new THREE.Group();
    const hg = CP.horse(coat),
      lg = CP.leg(coat);
    root.add(new THREE.Mesh(hg, cartMat), new THREE.Mesh(CP.cart, cartMat));
    root.add(faceDecalMesh(CART_KH, FACE_CELL.elder));
    const legs: THREE.Object3D[] = [];
    for (const [x, z] of [
      [0.2, 1.55],
      [-0.2, 1.55],
      [0.2, 0.25],
      [-0.2, 0.25],
    ] as const) {
      const pv = new THREE.Group();
      pv.position.set(x, 1.08, z);
      pv.add(new THREE.Mesh(lg, cartMat));
      root.add(pv);
      legs.push(pv);
    }
    const wheels = new THREE.Mesh(CP.wheels, cartMat);
    wheels.position.set(0, 0.6, -1.9);
    root.add(wheels);
    root.scale.setScalar(1.12);
    group.add(root);
    carts.push({
      root,
      legs,
      wheels,
      path,
      u: r() * path.len,
      dir: i % 2 ? -1 : 1,
      sp: 2.4 + r() * 0.8,
      yaw: 0,
    });
  });

  // ================================================================ PENJAGA GERBANG & ISTANA, SIDURI, RAJA GILGAMESH
  const palace = new THREE.Group();
  group.add(palace);
  const place = (o: THREE.Object3D, f: number, s: number, y: number, df: number, ds: number) => {
    const [x, z] = W.toWorld(f, s);
    o.position.set(x, y, z);
    o.rotation.y = yawOfLocal(df, ds);
  };
  const guards: THREE.Mesh[] = [];
  const PL = W.PALACE,
    FL = PL.floorY;
  PL.guards.forEach(([f, s], i) => {
    const m = new THREE.Mesh(i % 2 ? gBlue : gRed, gMat);
    m.add(new THREE.Mesh(WAR_FACE, faceMaterial()));
    m.scale.setScalar(1.1);
    const inside = f < PL.f1;
    place(
      m,
      f,
      s,
      inside ? FL : CY,
      inside && Math.abs(s) > 9 ? 0 : 1,
      inside && Math.abs(s) > 9 ? -Math.sign(s) : 0,
    );
    palace.add(m);
    guards.push(m);
  });
  // penjaga Gerbang Ishtar: TEPAT 2 prajurit di depan gerbang (kiri & kanan pintu), menghadap jembatan / pendatang
  for (const sd of [-1, 1]) {
    const m = new THREE.Mesh(sd > 0 ? gBlue : gRed, gMat);
    m.add(new THREE.Mesh(WAR_FACE, faceMaterial()));
    m.scale.setScalar(1.1);
    place(m, W.WALL_R + 9, sd * 7.5, CY, 1, 0);
    group.add(m);
    guards.push(m);
  }
  // REVISI URUK HD v3: Siduri berartikulasi di samping singgasana (lantai = undakan teratas, tepat menapak)
  const sid = siduriRig();
  sid.root.scale.setScalar(1.06);
  place(sid.root, PL.siduri.f, PL.siduri.s, W.palaceDaisY(PL.siduri.f, PL.siduri.s), 0.85, -0.55);
  palace.add(sid.root);
  // POS PENJAGA berartikulasi: Gerbang Ishtar (dalam), ujung 6 jembatan kanal, 3 jembatan parit, kaki tangga agung
  const posts: [number, number, number, number, number][] = [];
  const addPost = (f: number, s: number, df: number, ds: number) => {
    const y = W.cityFloor(f, s);
    if (y >= W.BLOCK || y === -Infinity) return;
    posts.push([f, s, y, df, ds]);
  };
  // REVISI GERBANG: pos penjaga di BALIK Gerbang Ishtar & di jembatan kanal jalan utama (a = 0) DIHAPUS — dulu mereka
  //  berdiri berderet di tengah jalan prosesi membelakangi gerbang. Gerbang kini cukup dijaga 2 prajurit DI DEPAN gerbang.
  for (const a of W.RING_BRIDGES)
    for (const sd of [-1, 1]) {
      if (Math.abs(a) < 0.01) continue;
      const c = Math.cos(a),
        sn = Math.sin(a),
        rr = W.CANAL.r1 + 3,
        lat = sd * (W.CANAL.bridgeW + 1.3);
      addPost(c * rr - sn * lat, sn * rr + c * lat, -c, -sn);
    }
  for (const a of W.CANAL.spokes)
    for (const sd of [-1, 1]) {
      const c = Math.cos(a),
        sn = Math.sin(a),
        lat = sd * (W.CANAL.spokeW + 2.2),
        rr = W.SPOKE_BRIDGE_R + 4.6;
      addPost(c * rr - sn * lat, sn * rr + c * lat, -sn * -sd, c * -sd);
    }
  for (const a of W.MOAT_BRIDGES)
    for (const sd of [-1, 1]) {
      const c = Math.round(Math.cos(a)),
        sn = Math.round(Math.sin(a)),
        rr = W.MOAT.o + 2.5,
        lat = sd * (W.MOAT.bridgeW + 1.2);
      addPost(c * rr - sn * lat, sn * rr + c * lat, c, sn);
    }
  for (const sd of [-1, 1]) addPost(W.ZIG.stair.f0 + 2, sd * (W.ZIG.stair.w + 1.6), 1, 0);
  const gp = guardPosts(posts);
  group.add(gp.group);
  // ENKIDU berlalu-lalang di jalan-jalan dalam kota (posisi & waktu muncul acak)
  const inner = [...RT.walk, ...RT.noble]
    .filter((rt) => rt.pts.every(([x, z]) => Math.hypot(...W.toLocal(x, z)) < W.WALL_R - 4))
    .map(samplePath);
  const enk = cityEnkidu(inner, pathAt);
  group.add(enk.root);
  // REVISI v30: penghuni playable & wanita kota bernama (dibangun malas saat didekati)
  const residents = createUrukResidents();
  group.add(residents.group);

  // Raja Gilgamesh duduk di singgasana
  const king = gilgamesh();
  outline(king.root);
  king.root.children.forEach((c, i) => {
    if (i > 0 && c !== king.rig.body) c.visible = false;
  });
  king.root.traverse((o) => {
    if (o.name === "ea-charge-tip") o.visible = false;
  });
  const kr = king.rig;
  const pose = (t: number) => {
    kr.legL.rotation.set(-1.42, 0.12, 0.08);
    kr.legR.rotation.set(-1.5, -0.18, -0.02);
    king.shins[0]!.rotation.x = 1.32;
    king.shins[1]!.rotation.x = 1.5;
    // REVISI URUK HD v3: bersandar santai ke belakang, lengan kiri bertumpu di sandaran tangan, lengan kanan
    // bertelekan di sandaran dengan tangan menopang pipi — angkuh & berwibawa
    kr.armL.rotation.set(-0.18, 0, 0.34);
    king.fores[0]!.rotation.x = -1.25;
    kr.armR.rotation.set(-0.25, 0, -0.42);
    king.fores[1]!.rotation.x = -2.25;
    kr.torso.rotation.set(0.1 + Math.sin(t * 1.2) * 0.012, 0.08, 0);
    kr.hips.rotation.set(0, 0, 0);
  };
  pose(0);
  const kingHolder = new THREE.Group();
  kingHolder.add(king.root);
  palace.add(kingHolder);
  kingHolder.updateMatrixWorld(true);
  // REVISI URUK HD v6: ukur HANYA bagian tubuh yang terlihat (dulu senjata/efek tersembunyi ikut terhitung →
  // telapak kaki dikira jauh lebih rendah → dudukan singgasana kelewat tinggi & kaki Raja menggantung)
  const visBox = (root: THREE.Object3D) => {
    const out = new THREE.Box3(),
      tb = new THREE.Box3();
    const vis = (o: THREE.Object3D) => {
      for (let q: THREE.Object3D | null = o; q; q = q.parent) if (!q.visible) return false;
      return true;
    };
    root.traverse((o) => {
      if (o instanceof THREE.Mesh && vis(o)) {
        o.geometry.computeBoundingBox();
        tb.copy(o.geometry.boundingBox!).applyMatrix4(o.matrixWorld);
        out.union(tb);
      }
    });
    return out;
  };
  // telapak kaki = titik terendah KAKI (tulang kering), puncak = kepala; senjata yang dipegang tidak ikut diukur
  const bb = new THREE.Box3();
  for (const sh of king.shins) if (sh) bb.union(visBox(sh));
  bb.union(visBox(kr.head));
  if (bb.isEmpty()) bb.setFromObject(king.root);
  const hipW = new THREE.Vector3();
  kr.hips.getWorldPosition(hipW);
  // REVISI URUK HD v6: SINGGASANA BARU — proporsional dengan tubuh Raja (dulu sandaran 2,6 m + cakram → terlalu tinggi).
  // Dudukan = tinggi pinggul duduk, sandaran = setinggi kepala duduk + sedikit, pijakan kaki rendah, sandaran tangan
  // berkepala singa, rangka perunggu tua, panel lazuardi & lambang kerajaan emas, kaki berukir cakar singa.
  const FOOT = 0.16;
  const feet = bb.min.y,
    seatH = Math.max(0.45, hipW.y - feet - 0.1) + FOOT,
    headH = bb.max.y - feet + FOOT;
  const daisTop = W.palaceDaisY(PL.throne.f + 0.35, PL.throne.s);
  king.root.position.y = -feet + FOOT;
  // Gilgamesh menghadap ke depan pintu (+f)
  place(kingHolder, PL.throne.f + 0.35, PL.throne.s, daisTop, 1, 0);
  {
    const L: THREE.BufferGeometry[] = [];
    const GD = 0xe2b24e,
      GD2 = 0xb88a2e,
      BZ = 0x5a4026,
      LZ = 0x1f4aa8,
      LZ2 = 0x2e64c8,
      RD = 0x8a1c1c;
    const W2 = 0.95,
      back = -0.62,
      backTop = Math.min(headH + 0.2, seatH + 1.75);
    // platform kerajaan rendah (di atas undakan) + pijakan kaki
    put(L, new THREE.BoxGeometry(2.5, 0.08, 2.3), GD2, [0, 0.04, 0.0]);
    put(L, new THREE.BoxGeometry(1.7, FOOT - 0.02, 0.8), BZ, [0, (FOOT - 0.02) / 2, 0.72]);
    put(L, new THREE.BoxGeometry(1.5, 0.04, 0.66), RD, [0, FOOT, 0.72]);
    put(L, new THREE.BoxGeometry(1.76, 0.04, 0.86), GD, [0, FOOT - 0.06, 0.72]);
    // dudukan lebar
    put(L, new THREE.BoxGeometry(W2 * 2, seatH - 0.3, 1.1), BZ, [
      0,
      0.15 + (seatH - 0.3) / 2,
      -0.1,
    ]);
    put(L, new THREE.BoxGeometry(W2 * 2 - 0.2, (seatH - 0.5) * 0.7, 0.04), LZ, [
      0,
      0.25 + (seatH - 0.5) * 0.45,
      0.47,
    ]);
    put(L, new THREE.BoxGeometry(W2 * 2 + 0.06, 0.1, 1.16), GD, [0, seatH - 0.15, -0.1]);
    put(L, new THREE.BoxGeometry(W2 * 2 - 0.25, 0.14, 1.0), RD, [0, seatH - 0.05, -0.08]);
    for (let k = 0; k < 7; k++)
      put(L, sph(0.05, 6, 5), GD, [(k - 3) * 0.24, 0.25 + (seatH - 0.5) * 0.45, 0.5]);
    // kaki berukir cakar singa
    for (const sd of [-1, 1])
      for (const ez of [0.38, -0.58]) {
        put(L, new THREE.BoxGeometry(0.24, 0.3, 0.24), GD2, [sd * (W2 - 0.1), 0.15, ez]);
        put(L, sph(0.16, 10, 8), GD, [sd * (W2 - 0.1), 0.09, ez + 0.08], Z, [1.2, 0.6, 1.5]);
        for (let c = -1; c <= 1; c++)
          put(L, sph(0.045, 6, 5), GD, [sd * (W2 - 0.1) + c * 0.07, 0.05, ez + 0.24]);
      }
    // sandaran: rangka perunggu, panel lazuardi, bingkai & lambang emas (tinggi ≈ kepala duduk)
    const bh = backTop - seatH + 0.1;
    put(L, new THREE.BoxGeometry(W2 * 2, bh, 0.16), BZ, [0, seatH - 0.1 + bh / 2, back]);
    put(L, new THREE.BoxGeometry(W2 * 2 - 0.3, bh - 0.32, 0.04), LZ, [
      0,
      seatH - 0.1 + bh / 2,
      back + 0.09,
    ]);
    put(L, new THREE.BoxGeometry(W2 * 2 - 0.5, bh - 0.6, 0.03), LZ2, [
      0,
      seatH - 0.1 + bh / 2,
      back + 0.11,
    ]);
    for (const sd of [-1, 1]) {
      put(L, new THREE.BoxGeometry(0.07, bh - 0.24, 0.05), GD, [
        sd * (W2 - 0.18),
        seatH - 0.1 + bh / 2,
        back + 0.1,
      ]);
      put(L, cyl(0.07, 0.07, bh, 10), GD2, [sd * W2, seatH - 0.1 + bh / 2, back]);
      put(L, sph(0.11, 10, 8), GD, [sd * W2, backTop + 0.08, back]);
    }
    put(L, new THREE.BoxGeometry(W2 * 2 - 0.2, 0.07, 0.05), GD, [0, backTop - 0.16, back + 0.1]);
    put(L, new THREE.BoxGeometry(W2 * 2 + 0.1, 0.12, 0.22), GD, [0, backTop + 0.02, back]);
    // lambang kerajaan: roset bintang 8 sinar + mahkota bertanduk kecil di puncak sandaran (tidak menjulang)
    const ey = seatH + (backTop - seatH) * 0.62;
    put(L, new THREE.TorusGeometry(0.24, 0.035, 6, 24), GD, [0, ey, back + 0.13]);
    put(L, sph(0.1, 10, 8), GD, [0, ey, back + 0.13], Z, [1, 1, 0.5]);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU,
        g = new THREE.BoxGeometry(0.035, 0.16, 0.03);
      g.rotateZ(a);
      put(L, g, GD, [Math.sin(-a) * 0.33, ey + Math.cos(a) * 0.33, back + 0.13]);
    }
    put(L, new THREE.BoxGeometry(0.5, 0.14, 0.14), GD, [0, backTop + 0.15, back]);
    for (const sd of [-1, 1])
      put(L, cone(0.05, 0.26, 6), GD, [sd * 0.18, backTop + 0.32, back], [0, 0, sd * 0.4]);
    // sandaran tangan berkepala singa
    for (const sd of [-1, 1]) {
      const ax = sd * (W2 - 0.08);
      put(L, new THREE.BoxGeometry(0.2, 0.34, 0.95), BZ, [ax, seatH + 0.12, -0.12]);
      put(L, new THREE.BoxGeometry(0.24, 0.07, 1.0), GD, [ax, seatH + 0.31, -0.12]);
      put(L, new THREE.BoxGeometry(0.03, 0.22, 0.8), LZ, [ax + sd * 0.11, seatH + 0.12, -0.12]);
      put(L, sph(0.15, 10, 8), GD, [ax, seatH + 0.36, 0.42], Z, [1.1, 1.15, 1]); // surai
      put(L, sph(0.1, 10, 8), GD2, [ax, seatH + 0.35, 0.53]); // moncong
      for (const e of [-1, 1]) put(L, sph(0.035, 6, 5), GD, [ax + e * 0.06, seatH + 0.47, 0.5]); // telinga
      put(L, sph(0.025, 5, 4), LZ, [ax, seatH + 0.4, 0.6]);
    }
    const throne = new THREE.Mesh(merge(L), lit());
    place(throne, PL.throne.f + 0.35, PL.throne.s, daisTop, 1, 0);
    palace.add(throne);
  }

  // ================================================================ UPDATE
  const _m = new THREE.Matrix4(),
    _m2 = new THREE.Matrix4(),
    _t = new THREE.Matrix4(),
    _t2 = new THREE.Matrix4(),
    _t3 = new THREE.Matrix4(),
    _r = new THREE.Matrix4(),
    _q = new THREE.Quaternion(),
    _p = new THREE.Vector3(),
    _s = new THREE.Vector3(),
    _up = new THREE.Vector3(0, 1, 0);
  // REVISI v31: IK 2-tulang lengan warga (bahu → siku → telapak) agar tangan BENAR-BENAR menggenggam alat
  //  (sapu, joran, kendi). Semua vektor dialokasikan sekali (zero-allocation di loop render).
  const ARM_L1 = 0.29,
    ARM_L2 = 0.335,
    _ikV = new THREE.Vector3(),
    _ikW = new THREE.Vector3(),
    _ikU = new THREE.Vector3(),
    _ikN = new THREE.Vector3(),
    _ikX = new THREE.Vector3(),
    _ikY = new THREE.Vector3(),
    _gA = new THREE.Vector3(),
    _gB = new THREE.Vector3(),
    _gT = new THREE.Vector3(),
    _gD = new THREE.Vector3(),
    _bend = new THREE.Matrix4(),
    _bendI = new THREE.Matrix4(),
    _tool = new THREE.Matrix4(),
    _hand = new THREE.Vector3();
  const gripL = new THREE.Vector3(),
    gripR = new THREE.Vector3();
  let gripOn = false;
  /** bahu (sx,sy,sz) → target genggaman; pole = arah siku menonjol. Menulis basis lengan atas ke `out`, kembalikan sudut siku. */
  const armIK = (sx: number, sy: number, sz: number, tg: THREE.Vector3, px: number, py: number, pz: number, out: THREE.Matrix4) => {
    _ikV.set(tg.x - sx, tg.y - sy, tg.z - sz);
    const d = Math.min(ARM_L1 + ARM_L2 - 0.005, Math.max(0.1, _ikV.length()));
    _ikV.normalize();
    const ca = Math.max(-1, Math.min(1, (ARM_L1 * ARM_L1 + d * d - ARM_L2 * ARM_L2) / (2 * ARM_L1 * d)));
    const cb = Math.max(-1, Math.min(1, (ARM_L1 * ARM_L1 + ARM_L2 * ARM_L2 - d * d) / (2 * ARM_L1 * ARM_L2)));
    const al = Math.acos(ca);
    _ikW.set(px, py, pz);
    _ikW.addScaledVector(_ikV, -_ikW.dot(_ikV));
    if (_ikW.lengthSq() < 1e-6) _ikW.set(0, 0, -1).addScaledVector(_ikV, _ikV.z);
    _ikW.normalize();
    _ikU.copy(_ikV).multiplyScalar(Math.cos(al)).addScaledVector(_ikW, Math.sin(al));
    _ikN.copy(_ikV).addScaledVector(_ikU, -_ikV.dot(_ikU));
    if (_ikN.lengthSq() < 1e-6) _ikN.copy(_ikW).negate();
    _ikN.normalize();
    _ikY.copy(_ikU).negate();
    _ikX.crossVectors(_ikY, _ikN);
    out.makeBasis(_ikX, _ikY, _ikN).setPosition(sx, sy, sz);
    return PI - Math.acos(cb);
  };
  // ================================================================ REVISI v37: WARGA PULANG KE RUMAH
  const berths = fishBerths();
  /** pintu rumah yang bisa dipijak di dalam tembok (lokal kota) */
  const homeDoors: [number, number][] = [];
  for (const h of LY.houses) {
    const f = h.f + Math.cos(h.yaw) * (h.d / 2 + 1.6),
      sv = h.s + Math.sin(h.yaw) * (h.d / 2 + 1.6);
    if (Math.hypot(f, sv) > W.WALL_R - 8) continue;
    const [x, z] = W.toWorld(f, sv);
    if (W.exploreFloor(x, z) >= W.BLOCK) continue;
    homeDoors.push([f, sv]);
  }
  const angD = (a: number, b: number) => Math.abs((((a - b + PI * 3) % TAU) + TAU) % TAU - PI);
  /** rute pulang (titik dunia): dalam kota → A* ke pintu rumah terdekat; luar tembok → (jembatan) → gerbang → masuk kota;
   *  pengelana kemah → berjalan menjauh ke padang pasir */
  const planHome = (n: Npc): [number, number][] | null => {
    if (n.kind === 9) {
      const C = W.caravanCamp();
      const ox = n.x - C.x,
        oz = n.z - C.z,
        ol = Math.hypot(ox, oz) || 1;
      const sx = -W.CDZ,
        sz = W.CDX;
      return [
        [n.x, n.z],
        [n.x + (ox / ol) * 4, n.z + (oz / ol) * 4],
        [C.x + sx * 46 - W.CDX * 18 + (ox / ol) * 5, C.z + sz * 46 - W.CDZ * 18 + (oz / ol) * 5],
      ];
    }
    const [f, sv] = W.toLocal(n.x, n.z);
    const r0 = Math.hypot(f, sv);
    if (r0 < W.WALL_R - 6) {
      let best: [number, number] | null = null,
        bd = Infinity;
      for (const d of homeDoors) {
        const dd = (d[0] - f) ** 2 + (d[1] - sv) ** 2;
        if (dd < bd && dd > 4) {
          bd = dd;
          best = d;
        }
      }
      if (!best) return null;
      const R = routeBetween([f, sv], best);
      if (!R) return bd < 30 * 30 ? [[n.x, n.z], W.toWorld(best[0], best[1])] : null;
      return R.pts.map((q) => W.toWorld(q[0], q[1]));
    }
    // luar tembok: lewat jembatan sungai terdekat (bila di seberang sungai) lalu gerbang kota terdekat
    const th = Math.atan2(sv, f);
    const pts: [number, number][] = [[n.x, n.z]];
    let aRef = th;
    const ringHere = W.ringR(th);
    const P = (a: number, rr: number) => W.toWorld(Math.cos(a) * rr, Math.sin(a) * rr);
    if (r0 > ringHere - W.RIVER_HALF_W) {
      let bb = W.RIVER_BRIDGES[0]!;
      for (const b of W.RIVER_BRIDGES) if (angD(b.a, th) < angD(bb.a, th)) bb = b;
      const rb = W.ringR(bb.a);
      if (r0 > ringHere) pts.push(P(bb.a, rb + W.RIVER_HALF_W + 7));
      pts.push(P(bb.a, rb - W.RIVER_HALF_W - 7));
      aRef = bb.a;
    }
    let g = W.GATES[0]!;
    for (const q of W.GATES) if (angD(q.a, aRef) < angD(g.a, aRef)) g = q;
    pts.push(P(g.a, W.WALL_R + 10), P(g.a, W.WALL_R - 14));
    return pts;
  };
  const startGo = (n: Npc, pts: [number, number][]) => {
    const cum = [0];
    for (let k = 1; k < pts.length; k++)
      cum.push(cum[k - 1]! + Math.hypot(pts[k]![0] - pts[k - 1]![0], pts[k]![1] - pts[k - 1]![1]));
    n.go = { pts, cum, len: cum[cum.length - 1]!, d: 0 };
    n.sit = false;
    n.chat = 0;
  };
  /** warga selesai pulang / masuk rumah → tidak digambar; posisi kerja dipulihkan untuk besok */
  const goneHome = (n: Npc) => {
    n.on = false;
    n.go = null;
    n.goReq = false;
    n.goWait = 0;
  };
  const backToWork = (n: Npc) => {
    n.sit = !!n.sit0;
    if (n.kind === 2 && n.fp !== undefined) {
      [n.x, n.z] = farmSpot(n.fp);
      [n.tx, n.tz] = farmSpot(n.fp);
      n.fw = 1 + r() * 4;
      n.load = false;
    } else if (n.w0) {
      n.x = n.w0[0];
      n.y = n.w0[1];
      n.z = n.w0[2];
      n.yaw = n.w0[3];
    }
  };
  let frame = 0;
  // REVISI v25 (ZERO-ALLOCATION): semua titik tetap dihitung sekali, daftar mesh instans disimpan (tanpa Object.values per frame)
  const [throneX, throneZ] = W.toWorld(PL.throne.f, PL.throne.s);
  const [cityCX, cityCZ] = W.toWorld(0, 0);
  const instList: THREE.InstancedMesh[] = [
    ...I.outfit,
    ...I.hair,
    I.headM, I.headW, I.faceM, I.faceW, I.tiara, I.beard, I.thigh, I.shin, I.upArm, I.foreArm,
    I.load, I.band, I.basket, I.jar, I.rod, I.broom,
  ];
  const solList = [SOL.blue, SOL.red, SOL.leg, SOL.face];
  const cntO = new Int32Array(8),
    cntH = new Int32Array(8);
  let lastHash = 0;
  const crowdXZ = new Float32Array(512);
  const solXZ = new Float32Array(160);
  const visIdx = new Int32Array(Math.max(1, N)).fill(-1);
  let lastCN = -1;
  /** REVISI v25: titik (x,z) terlihat kamera? (dekat = selalu; selain itu di dalam kerucut pandang ±115° yang longgar) */
  let vcx = 0,
    vcz = 0,
    primed = false;
  const NPC_R2 = NPC_ACTIVE_R * NPC_ACTIVE_R;
  // REVISI v23: jarak gambar warga 48 → 32 m (NPC_ACTIVE_R); prajurit tembok & kereta tetap sampai 90 m
  const FAR_UNIT2 = 90 * 90;
  /** REVISI v37: titik TIDAK terlihat pemain (jauh > 45 m atau di belakang kamera) → aman untuk datang/pulang */
  const unseen = (x: number, z: number) => {
    const dx = x - vcx,
      dz = z - vcz,
      d2 = dx * dx + dz * dz;
    if (d2 > 45 * 45) return true;
    if (d2 < 100 || !W.urukView.set) return false;
    return dx * W.urukView.dx + dz * W.urukView.dz < -0.35 * Math.sqrt(d2);
  };
  const seen = (x: number, z: number, r2 = NPC_R2) => {
    const dx = x - vcx,
      dz = z - vcz,
      d2 = dx * dx + dz * dz;
    if (!primed) return d2 < r2;
    if (d2 > r2) return false;
    if (d2 < 196) return true;
    // LOD jarak: NPC jauh tetap BERJALAN (posisi dihitung tiap frame), hanya matriksnya diperbarui bergiliran
    if (d2 > FAR2 && (frame + slot) % 3 !== 0) return false;
    if (!W.urukView.set) return true;
    const dot = dx * W.urukView.dx + dz * W.urukView.dz;
    return dot > -0.42 * Math.sqrt(d2);
  };
  let slot = 0;
  const FAR2 = 120 * 120;
  let lastCnt = new Int32Array(0);
  return {
    group,
    update(t, dt, cam, camF, camS) {
      vcx = cam.x;
      vcz = cam.z;
      const nearPal = Math.hypot(camF, camS) < 105;
      palace.visible = nearPal;
      if (nearPal) {
        pose(t);
        const hx = throneX,
          hz = throneZ;
        const want = Math.atan2(cam.x - hx, cam.z - hz) - kingHolder.rotation.y;
        const w = ((want + PI * 3) % TAU) - PI;
        kr.head.rotation.set(0.08, Math.max(-0.7, Math.min(0.7, w)) * 0.8, 0.1);
        sid.update(t, kingHolder.position);
      }
      gp.update(t, cam);
      enk.update(t, dt, cam, civicView.enk);
      residents.update(t, dt, cam);
      CVX.update(t, dt, cam);
      for (let i = 0; i < guards.length; i++) guards[i]!.rotation.z = Math.sin(t * 0.9 + i) * 0.008;

      // REVISI NPC (CEKET-CEKET): dulu seluruh NPC hanya dihitung 40×/detik & NPC > 48 m dibekukan total → tampak
      //  patah-patah lalu "meloncat". Kini gerak dihitung TIAP FRAME untuk semua NPC (murah); hanya matriks NPC yang
      //  jauh (> 120 m) diperbarui bergiliran tiap 3 frame, dan yang di belakang kamera dilewati (tidak terlihat).
      const step = Math.min(dt, 0.1);
      frame++;

      // --- patroli prajurit
      let si = 0,
        iBlue = 0,
        iRed = 0,
        iLeg = 0;
      for (const p of patrolSoldiers) {
        const path = patrolP[p.p]!;
        p.u += p.sp * step * p.dir;
        if (path.loop) p.u = ((p.u % path.len) + path.len) % path.len;
        else if (p.u > path.len) {
          p.u = path.len;
          p.dir = -1;
        } else if (p.u < 0) {
          p.u = 0;
          p.dir = 1;
        }
        const q = pathAt(path, p.u, p.dir);
        p.yaw = angLerp(p.yaw, q.yaw, Math.min(1, step * 5));
        if (si < 80) {
          solXZ[si * 2] = q.x;
          solXZ[si * 2 + 1] = q.z;
        }
        slot = si++;
        if (!seen(q.x, q.z, FAR_UNIT2)) continue; // tak terlihat: TIDAK digambar (gerak tetap berjalan)
        const idx = iLeg++,
          bi = p.blue ? iBlue++ : iRed++;
        // langkah: 1 siklus kaki = 2 langkah ±0.5 m → fase = jarak / 0.16 (kaki menapak, tidak meluncur)
        const ph = p.u / 0.16 + p.ph;
        const sw = Math.sin(ph) * 0.45;
        const bob = Math.abs(Math.cos(ph)) * 0.028;
        const S = 1.08;
        _q.setFromAxisAngle(_up, p.yaw);
        _m.compose(_p.set(q.x, q.y + bob, q.z), _q, _s.set(S, S, S));
        // badan sedikit bergoyang kiri-kanan mengikuti langkah
        _m2.copy(_m).multiply(_r.makeRotationZ(Math.sin(ph) * 0.025));
        (p.blue ? SOL.blue : SOL.red).setMatrixAt(bi, _m2);
        SOL.face.setMatrixAt(idx, _m2);
        for (let k = 0; k < 2; k++) {
          const sd = k ? -1 : 1;
          _r.copy(_m)
            .multiply(_t.makeTranslation(sd * 0.1, GUARD_HIP, 0))
            .multiply(_t.makeRotationX(sd * sw));
          SOL.leg.setMatrixAt(idx * 2 + k, _r);
        }
      }
      SOL.blue.count = iBlue;
      SOL.red.count = iRed;
      SOL.leg.count = iLeg * 2;
      SOL.face.count = iLeg;
      for (const m of solList)
        if (m.count > 0) {
          m.instanceMatrix.clearUpdateRanges();
          m.instanceMatrix.addUpdateRange(0, m.count * 16);
          m.instanceMatrix.needsUpdate = true;
        }

      // --- kereta kuda
      for (const c of carts) {
        // REVISI v36: kereta kuda ikut jadwal pasar (03.00–15.00) — berganti saat jauh dari kamera (> 90 m)
        {
          const want = jobOpen("market", civicView.hour);
          if (c.on === undefined) c.on = want;
          else if (c.on !== want && (c.root.position.x - vcx) ** 2 + (c.root.position.z - vcz) ** 2 > 90 * 90) c.on = want;
          if (!c.on) {
            c.root.visible = false;
            continue;
          }
        }
        c.u += c.sp * step * c.dir;
        if (c.u > c.path.len) {
          c.u = c.path.len;
          c.dir = -1;
        } else if (c.u < 0) {
          c.u = 0;
          c.dir = 1;
        }
        const q = pathAt(c.path, c.u, c.dir);
        c.yaw = angLerp(c.yaw, q.yaw, Math.min(1, step * 3));
        slot = 0;
        // REVISI v23: kereta di luar jangkauan DISEMBUNYIKAN (dulu tetap digambar membeku → draw call terbuang)
        const cv = seen(q.x, q.z, FAR_UNIT2);
        c.root.visible = cv;
        if (!cv) continue;
        c.root.position.set(q.x, q.y, q.z);
        c.root.rotation.y = c.yaw;
        const gait = c.u * 2.6;
        for (let k = 0; k < c.legs.length; k++)
          c.legs[k]!.rotation.x = Math.sin(gait + (k === 0 || k === 3 ? 0 : PI)) * 0.45;
        c.wheels.rotation.x = (c.u * c.dir) / 0.6;
      }

      // --- warga
      cntO.fill(0);
      cntH.fill(0);
      let visHash = 0;
      let iM = 0,
        iW = 0,
        iL = 0,
        iB = 0,
        iBd = 0,
        iBk = 0,
        iJ = 0,
        iRd = 0,
        cN = 0;
      const hourNow = civicView.hour;
      let routeBudget = 1; // REVISI v37: maks. 1 rute A* pulang per frame (tanpa patah-patah)
      for (let i = 0; i < N; i++) {
        const n = npcs[i]!;
        // REVISI v36: JADWAL KERJA — di luar jam kerja warga "pulang": tidak dihitung & tidak digambar (lebih ringan).
        //  Status hanya berganti saat warga jauh dari kamera (> 45 m) → tidak hilang/muncul tiba-tiba di depan mata.
        // REVISI v37: JAM KERJA DITEGAKKAN — saat jam kerja habis warga yang terlihat BERJALAN PULANG ke pintu rumah
        //  terdekat (rute A*, keluar ladang lewat gerbang, pengelana kemah pergi ke padang pasir) lalu masuk rumah.
        //  Warga yang tak terlihat (> 45 m / di belakang kamera) langsung dianggap sudah pulang. Datang kerja lagi hanya
        //  saat tempat kerjanya tak terlihat → tidak muncul tiba-tiba di depan mata.
        if (n.boat !== undefined) {
          if (!boatOn[n.boat]) continue;
        } else if (n.job) {
          const want = jobOpen(n.job, hourNow);
          if (n.on === undefined) n.on = want;
          else if (n.on !== want) {
            if (want) {
              if (!n.go) {
                const ax = n.w0 ? n.w0[0] : n.x,
                  az = n.w0 ? n.w0[2] : n.z;
                if (n.kind === 2 || unseen(ax, az)) {
                  backToWork(n);
                  n.on = true;
                }
              }
            } else if (unseen(n.x, n.z)) goneHome(n);
            else if (!n.go) {
              n.goWait = (n.goWait ?? 0) + step;
              if (!n.goReq && routeBudget > 0) {
                routeBudget--;
                n.goReq = true;
                const pts = planHome(n);
                if (pts && pts.length > 1) startGo(n, pts);
              } else if (n.goReq && n.goWait > 20) goneHome(n); // tak ada rute → masuk diam-diam
            }
          }
          if (!n.on) continue;
        }
        let sw = 0,
          bob = 0,
          armExtra = 0,
          tw = 0;
        if (n.go) {
          // REVISI v37: BERJALAN PULANG menyusuri rute
          const G = n.go;
          G.d += 1.35 * step;
          if (G.d >= G.len) {
            goneHome(n);
            continue;
          }
          let k = 1;
          while (k < G.pts.length - 1 && G.cum[k]! < G.d) k++;
          const a = G.pts[k - 1]!,
            b = G.pts[k]!,
            seg = Math.max(1e-6, G.cum[k]! - G.cum[k - 1]!),
            u = (G.d - G.cum[k - 1]!) / seg;
          n.x = a[0] + (b[0] - a[0]) * u;
          n.z = a[1] + (b[1] - a[1]) * u;
          const gy = W.urukSurfaceY(n.x, n.z),
            fy = W.exploreFloor(n.x, n.z);
          n.y = fy < W.BLOCK && fy > gy + 0.3 ? fy : gy;
          n.yaw = angLerp(n.yaw, Math.atan2(b[0] - a[0], b[1] - a[1]), Math.min(1, step * 5));
          n.u += 1.35 * step;
          n.bend = 0.03;
          n.chat = 0;
          const ph = n.u / 0.17 + n.ph;
          sw = Math.sin(ph) * 0.5;
          bob = Math.abs(Math.cos(ph)) * 0.03;
        } else if (n.kind === 4 || n.kind === 6) {
          // REVISI URUK HD v3: pejalan berperan dengan jeda (mengisi guci / membungkuk di puncak jembatan)
          const p = n.path!;
          if (n.wait! > 0) {
            n.wait! -= step;
            if (n.kind === 4) {
              const filling = n.u < 1;
              n.bend = filling ? 0.85 + Math.sin(t * 2 + n.ph) * 0.08 : 0.25;
              armExtra = filling ? -1.3 : -0.4;
            } else {
              const k = Math.max(0, Math.min(1, n.wait! / 4.5));
              n.bend = Math.sin(k * PI) * 0.45;
              // menghadap puncak istana (pusat kota)
              n.yaw = angLerp(n.yaw, Math.atan2(cityCX - n.x, cityCZ - n.z), Math.min(1, step * 3));
            }
          } else {
            n.bend = 0;
            n.u += n.sp * step * n.dir;
            if (n.kind === 6 && !n.stopped && Math.abs(n.u - n.stop!) < 0.6) {
              n.stopped = true;
              n.wait = 4.5;
            }
            if (n.u > p.len) {
              n.u = p.len;
              n.dir = -1;
              n.stopped = false;
              n.wait = n.kind === 4 ? 2.5 : 1.5;
              // REVISI v35: pembeli ikan tiba di rumah → keranjang ditaruh; siang hari tinggal lebih lama di rumah
              if (n.fishB) {
                n.load = false;
                const hr = civicView.hour;
                n.wait = hr >= 9 && hr < 18 ? 25 + n.ph * 3 : 6;
              }
            } else if (n.u < 0) {
              n.u = 0;
              n.dir = 1;
              n.stopped = false;
              n.wait = n.kind === 4 ? 4 : 1.5;
              if (n.fishB) {
                n.load = true; // ikan sudah dibeli → dipikul pulang
                n.wait = 5;
              }
            }
            const q = pathAt(p, n.u, n.dir);
            n.lat =
              (n.lat ?? 0.9 * n.dir) +
              (0.9 * n.dir - (n.lat ?? 0.9 * n.dir)) * Math.min(1, step * 1.6);
            n.x = q.x + Math.cos(q.yaw) * n.lat;
            n.z = q.z - Math.sin(q.yaw) * n.lat;
            n.y = q.y;
            n.yaw = angLerp(n.yaw, q.yaw, Math.min(1, step * 4));
            // langkah selaras jarak tempuh (bangsawan melangkah lebih pendek & anggun)
            const ph = (n.u / (n.kind === 6 ? 0.12 : 0.17)) * n.dir + n.ph;
            sw = Math.sin(ph) * (n.kind === 6 ? 0.35 : 0.5);
            bob = Math.abs(Math.cos(ph)) * 0.03;
          }
        } else if (n.kind === 3) {
          // menawar: menunjuk barang, mengangguk, bergantian dengan pedagang
          armExtra = -0.3 - Math.max(0, Math.sin(t * 1.3 + n.ph + PI)) * 0.9;
          n.bend = 0.06 + Math.max(0, Math.sin(t * 2.6 + n.ph)) * 0.06;
        } else if (n.kind === 5) {
          // REVISI v31: badan menunduk + sedikit memutar (Y) SEFASE dengan ayunan sapu (t * 2.4 + n.ph)
          const bph = t * 2.4 + n.ph;
          n.bend = 0.42 + Math.cos(bph) * 0.04;
          tw = Math.sin(bph) * 0.2;
        } else if (n.kind === 0 && chatK(t, n.ph) > 0) {
          // REVISI v28: warga sesekali BERHENTI MENGOBROL — badan menoleh ke samping, tangan bergerak, kepala mengangguk
          n.chat = chatK(t, n.ph);
          n.bend = 0.04 + Math.max(0, Math.sin(t * 2.2 + n.ph)) * 0.05 * n.chat;
          bob = 0;
          sw = 0;
        } else if (n.kind === 0) {
          n.chat = 0;
          const p = walkP[n.p]!;
          n.u += n.sp * step * n.dir;
          if (p.loop) n.u = ((n.u % p.len) + p.len) % p.len;
          else if (n.u > p.len) {
            n.u = p.len;
            n.dir = -1;
          } else if (n.u < 0) {
            n.u = 0;
            n.dir = 1;
          }
          const q = pathAt(p, n.u, n.dir);
          n.lat =
            (n.lat ?? 0.9 * n.dir) +
            (0.9 * n.dir - (n.lat ?? 0.9 * n.dir)) * Math.min(1, step * 1.6);
          n.x = q.x + Math.cos(q.yaw) * n.lat;
          n.z = q.z - Math.sin(q.yaw) * n.lat;
          n.y = q.y;
          n.yaw = angLerp(n.yaw, q.yaw, Math.min(1, step * 4));
          // REVISI NPC: fase langkah = jarak / 0.17 → telapak kaki menapak tanah (dulu /0.55: kaki terlalu lambat, tubuh meluncur)
          const ph = (n.u / 0.17) * n.dir + n.ph;
          sw = Math.sin(ph) * 0.5;
          bob = Math.abs(Math.cos(ph)) * 0.03;
        } else if (n.kind === 1) {
          armExtra = -0.5 - Math.max(0, Math.sin(t * 1.3 + n.ph)) * 0.8;
          bob = Math.sin(t * 1.1 + n.ph) * 0.005;
        } else if (n.kind === 7 && n.boat !== undefined) {
          // REVISI v34: awak perahu — ikut perahu; pendayung mengayuh, penebar jala: tebar → tunggu → tarik → pilah ikan
          const S = boatState(n.boat, t);
          // REVISI v36: awak DUDUK di bangku perahu (pendayung bangku buritan, penebar jala bangku haluan)
          const [x, z] = boatPt(S, 0, n.seat ? FISH_BOAT.benches[2] : FISH_BOAT.benches[0]);
          n.x = x;
          n.z = z;
          n.y = S.y + FISH_BOAT.benchY + 0.05 - 0.55;
          const tau = S.tau;
          if (!n.seat) {
            n.yaw = S.yaw;
            const row = tau < 0 ? Math.sin(t * 1.9 + n.ph) : 0;
            armExtra = tau < 0 ? -1.15 + row * 0.45 : -0.25;
            n.bend = tau < 0 ? 0.22 + row * 0.12 : 0.08;
            tw = tau < 0 ? row * 0.18 : 0;
          } else {
            n.yaw = S.yaw + (S.side > 0 ? PI / 2 : -PI / 2);
            if (tau < 0) {
              armExtra = -0.25;
              n.bend = 0.06;
            } else if (tau < 1.4) {
              const k = tau / 1.4;
              armExtra = k < 0.45 ? -0.5 + (k / 0.45) * 0.45 : -0.05 - ((k - 0.45) / 0.55) * 2.3;
              tw = k < 0.45 ? -(k / 0.45) * 0.55 : -0.55 + ((k - 0.45) / 0.55) * 0.9;
              n.bend = 0.12 + (k > 0.45 ? 0.15 : 0);
            } else if (tau < 4.5) {
              armExtra = -0.95;
              n.bend = 0.14;
            } else if (tau < 7.5) {
              const pull = Math.sin((tau - 4.5) * 5.5);
              armExtra = -1.25 + pull * 0.5;
              n.bend = 0.3 + pull * 0.1;
            } else {
              armExtra = -0.8 - Math.sin(t * 2.2 + n.ph) * 0.3;
              n.bend = 0.62 + Math.sin(t * 1.1 + n.ph) * 0.06;
            }
          }
        } else if (n.kind === 7) {
          // nelayan: kedua tangan menggenggam joran ke depan, sesekali menyentak tali
          const jerk = Math.max(0, Math.sin(t * 0.45 + n.ph) - 0.93) * 9;
          armExtra = -1.1 - jerk * 0.25;
          n.bend = 0.1 + jerk * 0.05;
        } else if (n.kind === 9) {
          // REVISI v36: begadang di api unggun — satu orang bercerita (tangan bergerak, badan condong), dua mendengarkan
          //  (mengangguk, sesekali tertawa); giliran bercerita berpindah tiap ±7 detik
          const turn = Math.floor((t + 3) / 7) % 3 === n.camp;
          if (turn) {
            n.chat = 1;
            n.bend = 0.12 + Math.max(0, Math.sin(t * 2.1 + n.ph)) * 0.08;
            tw = Math.sin(t * 0.7 + n.ph) * 0.25;
          } else {
            n.chat = 0;
            const laugh = Math.max(0, Math.sin(t * 0.9 + n.ph * 3) - 0.9) * 10;
            n.bend = 0.18 + Math.sin(t * 1.6 + n.ph) * 0.03 - laugh * 0.08;
            armExtra = -0.75;
            tw = 0;
          }
        } else if (n.kind === 8) {
          // pemberi quest: berdiri tegak, melambai memanggil pemain
          armExtra = -0.15;
          bob = Math.sin(t * 1.2 + n.ph) * 0.006;
        } else if (n.kind === 2 && n.fp !== undefined) {
          // REVISI v34: PETANI BERKELILING — memanen (menyabit membungkuk) lalu berjalan ke rumpun berikutnya
          if (n.fw! > 0) {
            n.fw! -= step;
            n.bend = 0.7 + Math.sin(t * 0.9 + n.ph) * 0.25;
            armExtra = -0.9 - Math.sin(t * 1.8 + n.ph) * 0.35;
            if (n.fw! <= 0) {
              n.hv = (n.hv ?? 0) + 1;
              n.load = n.hv % 4 === 0; // tiap 4 kali panen memikul ikatan gandum ke rumpun berikut
              nextFarm(n);
            }
          } else {
            const dx = n.tx! - n.x,
              dz = n.tz! - n.z,
              d = Math.hypot(dx, dz);
            if (d < 0.25) {
              n.fw = 3.5 + r() * 4.5;
              n.load = false;
            } else {
              const mv = Math.min(d, n.sp * step);
              n.x += (dx / d) * mv;
              n.z += (dz / d) * mv;
              n.u += mv;
              n.yaw = angLerp(n.yaw, Math.atan2(dx, dz), Math.min(1, step * 5));
              n.bend = 0.05;
              const ph = n.u / 0.16 + n.ph;
              sw = Math.sin(ph) * 0.42;
              bob = Math.abs(Math.cos(ph)) * 0.028;
            }
          }
        } else {
          n.bend = 0.7 + Math.sin(t * 0.9 + n.ph) * 0.25;
          armExtra = -0.9 - Math.sin(t * 1.8 + n.ph) * 0.35;
        }
        // NPC tak terlihat → indeks instans tetap dimajukan, matriks dilewati (posisi tetap dihitung di atas)
        slot = i;
        // REVISI v23 (LAG): warga tak terlihat / > 32 m TIDAK digambar sama sekali — instans dipadatkan
        if (!seen(n.x, n.z)) continue;
        const ci = cN++;
        if (ci < 256) {
          crowdXZ[ci * 2] = n.x;
          crowdXZ[ci * 2 + 1] = n.z;
        }
        visHash = (Math.imul(visHash, 31) + i + 1) | 0;
        const s = n.sc;
        _q.setFromAxisAngle(_up, n.yaw);
        _m.compose(_p.set(n.x, n.y + bob, n.z), _q, _s.set(s, s, s));
        _m2.copy(_m);
        if (n.bend || tw) {
          // matriks tekuk pinggang (lokal) disimpan → titik genggam alat bisa dipindah antar-ruang (akar ↔ badan atas)
          _bend
            .makeTranslation(0, 0.95, 0)
            .multiply(_r.makeRotationY(tw))
            .multiply(_t.makeRotationX(n.bend ?? 0))
            .multiply(_t.makeTranslation(0, -0.95, 0));
          _m2.multiply(_bend);
        } else _bend.identity();
        gripOn = false;
        if (n.kind === 5) {
          // REVISI v31 (SAPU DIGENGGAM): tangan kanan (atas) di ujung gagang dekat dada, tangan kiri (bawah)
          //  lebih rendah & maju di tengah gagang. Sapu dihitung DARI titik genggam atas → ujung ijuk tetap menyentuh tanah.
          const bs = Math.sin(t * 2.4 + n.ph);
          _gT.set(-0.03 - bs * 0.05, 1.14, 0.2).applyMatrix4(_bend); // genggam atas di depan dada (ruang akar)
          const LG = 1.3; // jarak ujung ijuk → genggam atas di sepanjang sapu (gagang sisa ±33 cm di atas tangan)
          const hy = Math.min(_gT.y, LG - 0.05),
            hd = Math.sqrt(LG * LG - hy * hy),
            psi = bs * 0.3; // ayunan ijuk kiri-kanan (sebagian besar dibawa putaran badan tw)
          _gA.set(_gT.x + Math.sin(psi) * hd, _gT.y - hy, _gT.z + Math.cos(psi) * hd); // ujung ijuk di tanah
          _gD.copy(_gT).sub(_gA).normalize(); // arah gagang (naik)
          _gB.copy(_gA).addScaledVector(_gD, 0.36); // pangkal ijuk = titik asal geometri sapu
          _ikX.set(1, 0, 0).addScaledVector(_gD, -_gD.x).normalize();
          _ikN.crossVectors(_ikX, _gD);
          _tool.makeBasis(_ikX, _gD, _ikN).setPosition(_gB);
          _r.copy(_m).multiply(_tool);
          I.broom.setMatrixAt(iB++, _r);
          // titik genggam → ruang badan atas (untuk IK lengan)
          _bendI.copy(_bend).invert();
          gripR.copy(_gT).applyMatrix4(_bendI);
          gripL.copy(_gB).addScaledVector(_gD, 0.68).applyMatrix4(_bendI); // tangan bawah 26 cm di bawah tangan atas
          gripOn = true;
        } else if (n.kind === 7 && n.boat === undefined && !n.go) {
          // REVISI v31: joran DIGENGGAM dua tangan — tangan bawah di pangkal, tangan atas ±16 cm di depannya
          const jerk = Math.max(0, Math.sin(t * 0.45 + n.ph) - 0.93) * 9;
          const th = 0.9 + Math.sin(t * 0.8 + n.ph) * 0.04 - jerk * 0.12;
          _gD.set(0, Math.cos(th), Math.sin(th));
          _gB.set(0.03, 1.0, 0.32);
          _r.copy(_m2)
            .multiply(_t.makeTranslation(_gB.x - _gD.x * 0.08, _gB.y - _gD.y * 0.08, _gB.z - _gD.z * 0.08))
            .multiply(_t2.makeRotationX(th));
          I.rod.setMatrixAt(iRd++, _r);
          gripL.copy(_gB);
          gripR.copy(_gB).addScaledVector(_gD, 0.16);
          gripOn = true;
        }
        // REVISI v30 (BUG WAJAH PUTIH): warna SEMUA slot terlihat ditulis tiap frame (murah: ±80 warga) —
        //  dulu hanya ditulis saat daftar terlihat berubah → slot yang bergeser bisa tertinggal warna lama/putih
        const ov = (n.fem ? 4 : 0) + cOut[i]!,
          hv = (n.fem ? 4 : 0) + cHairV[i]!;
        const oi = cntO[ov]!++,
          hi = cntH[hv]!++;
        I.outfit[ov]!.setMatrixAt(oi, _m2);
        I.outfit[ov]!.setColorAt(oi, col.setHex(cCloth[i]!));
        I.hair[hv]!.setMatrixAt(hi, _m2);
        I.hair[hv]!.setColorAt(hi, col.setHex(cHair2[i]!));
        if (n.fem) {
          I.headW.setMatrixAt(iW, _m2);
          I.headW.setColorAt(iW, col.setHex(cSkin[i]!));
          I.faceW.setMatrixAt(iW, _m2);
          FWf.cell.setXY(iW, cCellU[i]!, cCellV[i]!);
          const tk = cTiara[i]!;
          if (tk < 0.01) I.tiara.setMatrixAt(iW, _r.copy(_m2).multiply(_t.makeScale(0.001, 0.001, 0.001)));
          else I.tiara.setMatrixAt(iW, _m2);
          iW++;
        } else {
          I.headM.setMatrixAt(iM, _m2);
          I.headM.setColorAt(iM, col.setHex(cSkin[i]!));
          I.faceM.setMatrixAt(iM, _m2);
          FM.cell.setXY(iM, cCellU[i]!, cCellV[i]!);
          // janggut diskala dari dagu (y 1.555) → pendek / panjang / tanpa janggut
          const bk = cBeard[i]!;
          _r.copy(_m2)
            .multiply(_t.makeTranslation(0, 1.555, 0.1))
            .multiply(_t2.makeScale(bk < 0.01 ? 0.001 : 1, bk, bk < 0.01 ? 0.001 : 1))
            .multiply(_t3.makeTranslation(0, -1.555, -0.1));
          I.beard.setMatrixAt(iM, _r);
          I.beard.setColorAt(iM, col.setHex(cHair[i]!));
          iM++;
        }
        if (n.load) {
          I.load.setColorAt(iL, col.setHex(cLoad[i]!));
          I.load.setMatrixAt(iL++, _m2);
        }
        if (n.band) {
          I.band.setColorAt(iBd, col.setHex(cBand[i]!));
          I.band.setMatrixAt(iBd++, _m2);
        }
        if (!n.go && ((n.kind === 2 && !(n.fw! <= 0)) || (n.kind === 7 && n.boat === undefined))) {
          // keranjang gandum / ikan di tanah, di samping kaki (REVISI v34: petani yang berjalan tidak menyeret keranjang)
          _r.copy(_m).multiply(_t.makeTranslation(0.5, 0, n.kind === 7 ? -0.35 : 0.3));
          I.basket.setMatrixAt(iBk++, _r);
        }
        col.setHex(cSkin[i]!);
        const walking = sw !== 0;
        for (let k = 0; k < 2; k++) {
          const sd = k ? -1 : 1,
            li = ci * 2 + k;
          // REVISI v30: LUTUT menekuk saat kaki terayun ke belakang & diangkat (langkah luwes, bukan tongkat lurus)
          const legA = n.sit ? -1.48 + (k ? 0.05 : -0.04) : sd * sw;
          if (n.cross && n.sit) {
            // REVISI v37: DUDUK BERSILA — paha datar melebar ke samping-depan, betis terlipat bersilang di depan pinggul
            //  (kaki kanan sedikit di depan kaki kiri → tidak saling tembus)
            _r.copy(_m)
              .multiply(_t.makeTranslation(sd * 0.1, 0.55, 0))
              .multiply(_t.makeRotationY(sd * 0.78))
              .multiply(_t.makeRotationX(-1.5 + (k ? 0.06 : 0)));
            I.thigh.setMatrixAt(li, _r);
            I.thigh.setColorAt(li, col);
            _r.multiply(_t.makeTranslation(0, -0.29, 0))
              .multiply(_t.makeRotationZ(-sd * (k ? 2.12 : 2.3)))
              .multiply(_t.makeRotationX(k ? 0.08 : -0.04));
            I.shin.setMatrixAt(li, _r);
            I.shin.setColorAt(li, col);
          } else {
            _r.copy(_m)
              .multiply(_t.makeTranslation(sd * 0.1, 0.55, 0))
              .multiply(_t.makeRotationX(legA));
            I.thigh.setMatrixAt(li, _r);
            I.thigh.setColorAt(li, col);
            const knee = n.sit ? 1.42 : walking ? 0.12 + Math.max(0, legA) * 1.3 : 0.04 + (n.bend ?? 0) * 0.6;
            _r.multiply(_t.makeTranslation(0, -0.29, 0)).multiply(_t.makeRotationX(knee));
            I.shin.setMatrixAt(li, _r);
            I.shin.setColorAt(li, col);
          }
          const armSw =
            n.load && k === 0
              ? -2.8
              : n.jar && k === 0
                ? -0.12
                : n.kind === 8 && k === 0 && !n.go
                  ? -2.4 + Math.sin(t * 5 + n.ph) * 0.35
                  : n.kind === 7 && !n.go
                    ? armExtra
                    : n.chat
                      ? (k === 1
                          ? -0.55 - Math.abs(Math.sin(t * 3.1 + n.ph)) * 0.75
                          : -0.25 + Math.sin(t * 2.3 + n.ph) * 0.22) * n.chat
                      : -sd * sw * 0.8 + armExtra;
          let ikElbow = -1;
          if (gripOn) {
            // REVISI v31: lengan atas diputar KE DALAM menuju gagang (IK); siku menonjol ke bawah-luar
            ikElbow = armIK(sd * 0.23, 1.37, 0.01, k ? gripR : gripL, sd * 0.55, -1, -0.35, _tool);
            _r.copy(_m2).multiply(_tool);
          } else
            _r.copy(_m2)
              .multiply(_t.makeTranslation(sd * 0.25, 1.38, 0))
              .multiply(_t.makeRotationX(armSw))
              .multiply(_t.makeRotationZ(sd * 0.08));
          I.upArm.setMatrixAt(li, _r);
          I.upArm.setColorAt(li, col);
          // SIKU: sedikit menekuk saat berayun ke depan, menekuk dalam saat memikul / memegang / bergerak menjelaskan
          const elbow =
            n.load && k === 0
              ? 0.5
              : n.kind === 7
                ? 0.6
                : n.chat
                  ? (k === 1 ? 0.9 + Math.sin(t * 3.1 + n.ph) * 0.35 : 0.45) * n.chat + 0.2
                  : n.kind === 8 && k === 0
                    ? 0.35
                    : n.jar && k === 0
                      ? 0.9
                      : 0.22 + Math.max(0, -armSw) * 0.35 + (n.kind === 3 || n.kind === 1 ? 0.5 : 0);
          _r.multiply(_t.makeTranslation(0, -0.29, 0)).multiply(_t.makeRotationX(-(ikElbow >= 0 ? ikElbow : elbow)));
          I.foreArm.setMatrixAt(li, _r);
          I.foreArm.setColorAt(li, col);
          if (n.jar && k === 0) {
            // REVISI v31: kendi MENEMPEL di telapak (leher kendi di genggaman) → ikut ayunan lengan & tekukan badan
            _hand.set(0, -0.335, 0.01).applyMatrix4(_r);
            _r.copy(_m).setPosition(_hand.x, _hand.y - 0.07 * n.sc, _hand.z);
            I.jar.setMatrixAt(iJ++, _r);
          }
        }
      }
      I.thigh.count = I.shin.count = I.upArm.count = I.foreArm.count = cN * 2;
      I.headW.count = I.faceW.count = I.tiara.count = iW;
      I.headM.count = I.faceM.count = I.beard.count = iM;
      for (let k = 0; k < 8; k++) {
        I.outfit[k]!.count = cntO[k]!;
        I.hair[k]!.count = cntH[k]!;
      }
      I.load.count = iL;
      I.broom.count = iB;
      I.band.count = iBd;
      I.basket.count = iBk;
      I.jar.count = iJ;
      I.rod.count = iRd;
      // REVISI v26: posisi warga terlihat → simulasi kota (memukul warga / skill sembarangan)
      setCivicCrowd(crowdXZ, Math.min(cN, 256));
      // REVISI v27: posisi prajurit patroli → ikut mengejar pada hukuman level 2
      setCivicSoldiers(solXZ, Math.min(patrolSoldiers.length, 80));
      // REVISI v24/v30 (GPU): unggah hanya bagian buffer yang terpakai; warna & sel wajah diunggah bila daftar warga
      //  terlihat berubah (hash urutan) + penyegaran berkala tiap 30 frame sebagai pengaman
      if (lastCnt.length !== instList.length) lastCnt = new Int32Array(instList.length).fill(-1);
      let anyCnt = false;
      const colDirty = !primed || visHash !== lastHash || cN !== lastCN || frame % 30 === 0;
      lastHash = visHash;
      lastCN = cN;
      for (let k = 0; k < instList.length; k++) {
        const m = instList[k]!;
        m.visible = m.count > 0;
        if (m.count <= 0) continue;
        m.instanceMatrix.clearUpdateRanges();
        m.instanceMatrix.addUpdateRange(0, m.count * 16);
        m.instanceMatrix.needsUpdate = true;
        // jumlah instans mesh ini berubah (mis. warga mulai memikul barang) → warna slot baru langsung diunggah
        //  (dulu slot baru bisa tampil PUTIH sampai penyegaran berkala)
        const cntChanged = lastCnt[k] !== m.count;
        lastCnt[k] = m.count;
        if (cntChanged) anyCnt = true;
        if ((colDirty || cntChanged) && m.instanceColor) {
          m.instanceColor.clearUpdateRanges();
          m.instanceColor.addUpdateRange(0, m.count * 3);
          m.instanceColor.needsUpdate = true;
        }
      }
      if (colDirty || anyCnt) {
        FM.cell.needsUpdate = true;
        FWf.cell.needsUpdate = true;
      }
      primed = true;
    },
  };
}