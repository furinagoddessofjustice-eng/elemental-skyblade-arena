// Floating stone arena above a bright anime sky.
import * as THREE from "three";
import { ARENA_R, PRACTICE_R, CHINA_ARENA_R, CYRUS_ARENA_R, GAJAH_ARENA_R, JAPAN_ARENA_R, NUSA_ARENA_R, ODA_ARENA_R, PERSIA_ARENA_R, QIN_ARENA_R, WORLD_ARENA_SCALE } from "../rules";
import { mats } from "./builders";
/** REVISI v25: vektor sementara statis (tanpa alokasi per frame) */
const _viewDir = new THREE.Vector3();
import { exposureOf, sceneDetail, useSettings } from "../settings";
import { createPersiaArena, PERSIA_THEME, PERSEPOLIS_THEME } from "./persiaArena";
import { createOasisArena, OASIS_THEME } from "./oasisArena";
import { createBossTerrain } from "./terrain";
import { setUrukView } from "../urukWorld";
/** Tema langit panggung lama (disalin agar modul arena lama tidak ikut dimuat di awal). */
const FROST_FOREST_THEME = {
  skyBot: 0x2e3448, skyMid: 0x141a2a, skyTop: 0x05070f, cloud: 0x262c3c, sun: 0xffb070, fog: 0x1a1e2a,
  hemiSky: 0xfff0e2, hemiGnd: 0x4a4656, hemiInt: 1.65, dlCol: 0xffd6ae, dlInt: 1.5,
  floor: 0xffffff, stone: 0x4a5466, ruin: 0x5a6476, rune1: 0x7fe8ff, rune2: 0xd8f8ff, cry: 0x9fe0ff, cryEm: 0x1c4a6a,
  mote1: 0xffffff, mote2: 0xd6e8ff, fall: -1.3, stars: 0.3, eclipse: 0, voidHole: 0, grass: false,
} as const;
const VOLCANO_THEME = {
  skyBot: 0xa83a14, skyMid: 0x4a1610, skyTop: 0x120606, cloud: 0x3a2220, sun: 0xff8a40, fog: 0x3a1a12,
  hemiSky: 0xffb08a, hemiGnd: 0x4a1a10, hemiInt: 1.25, dlCol: 0xffc2a0, dlInt: 1.6,
  floor: 0xffffff, stone: 0x3a2e2c, ruin: 0x4a3a36, rune1: 0xff6a18, rune2: 0xffd080, cry: 0xff8a40, cryEm: 0x6a1a08,
  mote1: 0xff7a30, mote2: 0xffd080, fall: 0.6, stars: 0, eclipse: 0, voidHole: 0, grass: false,
} as const;
import { createChinaArena, CHINA_THEME, QIN_THEME } from "./chinaArena";
import { createRegionArena, NUSA_THEME, MAJAPAHIT_THEME, SAKURA_THEME, BLOODMOON_THEME } from "./regionArena";

const FLOOR_R = ARENA_R + 1.6;
const NOISE = `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<3;i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }`;

interface Theme {
  skyBot: number;
  skyMid: number;
  skyTop: number;
  cloud: number;
  sun: number;
  fog: number;
  hemiSky: number;
  hemiGnd: number;
  hemiInt: number;
  dlCol: number;
  dlInt: number;
  floor: number;
  stone: number;
  ruin: number;
  rune1: number;
  rune2: number;
  cry: number;
  cryEm: number;
  mote1: number;
  mote2: number;
  fall: number; // +1 rises, -1 falls (snow/rain)
  stars: number; // 0..1 starfield & nebula strength
  eclipse: number; // 0..1 blood ring eclipse
  voidHole: number; // 0..1 cosmic black hole disc
  grass: boolean;
}

// 5 regular-stage weather moods (shifting after each World Boss defeat)
const WEATHERS: readonly Theme[] = [
  { skyBot: 0xfff2db, skyMid: 0x8fccff, skyTop: 0x3880f5, cloud: 0xffffff, sun: 0xfffae6, fog: 0xcfe6ff, hemiSky: 0xdcefff, hemiGnd: 0x8a94c8, hemiInt: 1.5, dlCol: 0xfff4dd, dlInt: 2.2, floor: 0xffffff, stone: 0x66708f, ruin: 0x8792b4, rune1: 0xffb840, rune2: 0xfff2b3, cry: 0xbfeaff, cryEm: 0x2a5f88, mote1: 0xffc7db, mote2: 0xfff2b3, fall: 0.4, stars: 0, eclipse: 0, voidHole: 0, grass: true },
  { skyBot: 0xff9e5e, skyMid: 0xf07855, skyTop: 0x3b2c6e, cloud: 0xffd1a8, sun: 0xffc86b, fog: 0xd99b82, hemiSky: 0xffd2a6, hemiGnd: 0x6e475c, hemiInt: 1.35, dlCol: 0xffb470, dlInt: 2.0, floor: 0xf5decb, stone: 0x6b5663, ruin: 0x8f747d, rune1: 0xff9830, rune2: 0xffe49e, cry: 0xffc58a, cryEm: 0x6e351c, mote1: 0xffb36b, mote2: 0xffe3a1, fall: 0.35, stars: 0.2, eclipse: 0, voidHole: 0, grass: true },
  { skyBot: 0x2b457a, skyMid: 0x162452, skyTop: 0x070c26, cloud: 0x5c75a8, sun: 0xa8e0ff, fog: 0x1d2e5c, hemiSky: 0x7cb8e8, hemiGnd: 0x2a3559, hemiInt: 1.15, dlCol: 0xa6dcff, dlInt: 1.5, floor: 0xc9dbff, stone: 0x424e73, ruin: 0x5a6b94, rune1: 0x4de6ff, rune2: 0xb8f7ff, cry: 0x8ce8ff, cryEm: 0x1b5c7a, mote1: 0x66f0ff, mote2: 0xd6fcff, fall: 0.25, stars: 0.85, eclipse: 0, voidHole: 0, grass: true },
  { skyBot: 0x3a2a4d, skyMid: 0x221736, skyTop: 0x0c0718, cloud: 0x4e3c66, sun: 0xc89eff, fog: 0x241936, hemiSky: 0x9b7cc4, hemiGnd: 0x261a33, hemiInt: 1.05, dlCol: 0xc7a3ff, dlInt: 1.35, floor: 0xb8acc9, stone: 0x372d47, ruin: 0x4d4061, rune1: 0xb86eff, rune2: 0xe8ccff, cry: 0xc28cff, cryEm: 0x421d6b, mote1: 0xb56eff, mote2: 0xe3ccff, fall: -0.7, stars: 0.55, eclipse: 0, voidHole: 0, grass: false },
  { skyBot: 0xffd7c2, skyMid: 0xffb3c6, skyTop: 0x6b7be8, cloud: 0xfff3eb, sun: 0xfff7cf, fog: 0xf2d9e6, hemiSky: 0xffeef2, hemiGnd: 0x9e8ec4, hemiInt: 1.65, dlCol: 0xfff2cf, dlInt: 2.35, floor: 0xfff7f2, stone: 0x7a7699, ruin: 0xa39cc2, rune1: 0xffc852, rune2: 0xffffff, cry: 0xffe8a3, cryEm: 0x755924, mote1: 0xffe599, mote2: 0xffcce0, fall: 0.5, stars: 0.15, eclipse: 0, voidHole: 0, grass: true },
];

// 4 World Boss thematic arenas (Stage 25 / 50 / 75 / 100) matching the visual reference
const ARENAS: readonly Theme[] = [
  // Stage 25: Glacial Frozen Citadel (es kristal glasial, badai salju lebat, rune es biru)
  // REVISI: langit badai kelabu-biru yang suram untuk pegunungan salju seram
  { skyBot: 0x8a9ab4, skyMid: 0x3a4a68, skyTop: 0x0e1424, cloud: 0x7a8aa4, sun: 0xd0dcf0, fog: 0x7a8aa6, hemiSky: 0xd0def0, hemiGnd: 0x3a4660, hemiInt: 1.4, dlCol: 0xe0eaff, dlInt: 1.8, floor: 0x9cd8ff, stone: 0x355c85, ruin: 0x75b8e3, rune1: 0x38d4ff, rune2: 0xd9fbff, cry: 0x8ce8ff, cryEm: 0x1c79a8, mote1: 0xffffff, mote2: 0xa6e8ff, fall: -1.8, stars: 0.25, eclipse: 0, voidHole: 0, grass: false },
  // Stage 50: Volcanic Caldera / Obsidian Rift (obsidian hitam dengan retakan lava, hujan abu bara api)
  // REVISI: senja ungu-jingga berasap (tidak monoton merah)
  { skyBot: 0xff9a5a, skyMid: 0x5a3a6a, skyTop: 0x120a24, cloud: 0x5e4c60, sun: 0xffb070, fog: 0x4e3e52, hemiSky: 0xffc8a0, hemiGnd: 0x2a2030, hemiInt: 1.35, dlCol: 0xffc898, dlInt: 1.9, floor: 0x332b2d, stone: 0x1f191c, ruin: 0x332528, rune1: 0xff3b0a, rune2: 0xffb833, cry: 0xff6b26, cryEm: 0x9e2508, mote1: 0xff5e1a, mote2: 0xffc84a, fall: 1.3, stars: 0.1, eclipse: 0, voidHole: 0, grass: false },
  // Stage 75: Galaksi Bintang Mati (nebula biru-magenta, galaksi spiral, planet bercincin, lantai lebih terang)
  { skyBot: 0x2b4a9a, skyMid: 0x141c5a, skyTop: 0x02030f, cloud: 0x2a3a78, sun: 0x9fe8ff, fog: 0x141c48, hemiSky: 0xa8d8ff, hemiGnd: 0x2a2450, hemiInt: 1.55, dlCol: 0xd8ecff, dlInt: 2.0, floor: 0xe6e2ff, stone: 0x2a3150, ruin: 0x4a5688, rune1: 0x5ff0ff, rune2: 0xffffff, cry: 0x7fe8ff, cryEm: 0x1d6a9e, mote1: 0x8ff0ff, mote2: 0xffb8e8, fall: 0.2, stars: 1.2, eclipse: 0, voidHole: 1, grass: false },
  // Stage 100: Pengadilan Surgawi (langit senja emas-hitam, marmer hitam berukir emas, patung hakim raksasa)
  { skyBot: 0xffb456, skyMid: 0x4a2f63, skyTop: 0x0a0618, cloud: 0xffdca0, sun: 0xfff0b0, fog: 0x3e2c48, hemiSky: 0xffe6b8, hemiGnd: 0x3a2e40, hemiInt: 1.6, dlCol: 0xffe2a8, dlInt: 2.3, floor: 0xffffff, stone: 0x2a2420, ruin: 0xd8b060, rune1: 0xffc840, rune2: 0xfff6d8, cry: 0xffe0a0, cryEm: 0x8a6420, mote1: 0xffe08a, mote2: 0xffffff, fall: 0.35, stars: 0.8, eclipse: 0, voidHole: 0, grass: false },
  // Lantai 101: Senja Uruk (langit jingga-ungu lembut, bulan sabit emas, cahaya hangat yang nyaman di mata)
  { skyBot: 0xf0a868, skyMid: 0x7d6290, skyTop: 0x22295a, cloud: 0xe8b08a, sun: 0xffc878, fog: 0x8c7078, hemiSky: 0xffe0b8, hemiGnd: 0x6a4c36, hemiInt: 1.3, dlCol: 0xffd8a4, dlInt: 1.65, floor: 0xd8c09a, stone: 0x9c7a55, ruin: 0xb08c62, rune1: 0xffc940, rune2: 0xfff0b8, cry: 0xffd27a, cryEm: 0x6b4a10, mote1: 0xffd77a, mote2: 0xfff1c4, fall: 0.12, stars: 0.35, eclipse: 0, voidHole: 0, grass: false },
];

// Lantai 101 Fase 1: Malam Uruk — bulan purnama keperakan & langit bertabur bintang (lampu kota tetap hangat)
const URUK_NIGHT: Theme = { skyBot: 0x2a3a6e, skyMid: 0x142050, skyTop: 0x060b26, cloud: 0x34406e, sun: 0xe4ecff, fog: 0x1c2848, hemiSky: 0xa8bce8, hemiGnd: 0x3a2e3c, hemiInt: 1.25, dlCol: 0xd6e2ff, dlInt: 1.55, floor: 0xc8c0b0, stone: 0x6e6680, ruin: 0x8a8098, rune1: 0xffc940, rune2: 0xfff0b8, cry: 0xffd27a, cryEm: 0x6b4a10, mote1: 0xfff1c4, mote2: 0xbfd4ff, fall: 0.08, stars: 1, eclipse: 0, voidHole: 0, grass: false };
// Lantai 101 Fase 2: Tengah Malam Uruk — lebih gelap, bintang lebih rapat (arena tetap terbaca dari cahaya bulan)
// REVISI v7: Fase 3 tetap MALAM (dulu senja) — malam merah darah karena retakan dimensi Ea, bulan & bintang tetap ada.
const URUK_CRIMSON: Theme = { skyBot: 0x5a1a2a, skyMid: 0x2a0c22, skyTop: 0x08030e, cloud: 0x4a1a2a, sun: 0xffd0b0, fog: 0x2a1020, hemiSky: 0xd8a8b8, hemiGnd: 0x3a1e22, hemiInt: 1.2, dlCol: 0xffd0c0, dlInt: 1.5, floor: 0xc8b8a8, stone: 0x6a5060, ruin: 0x806070, rune1: 0xffb830, rune2: 0xffe6a0, cry: 0xffc860, cryEm: 0x5a3c0c, mote1: 0xffd0a0, mote2: 0xffb0b0, fall: 0.06, stars: 0.9, eclipse: 0, voidHole: 0, grass: false };
const URUK_MIDNIGHT: Theme = { skyBot: 0x161f44, skyMid: 0x0a1030, skyTop: 0x020414, cloud: 0x1e2648, sun: 0xd2dcff, fog: 0x0f1630, hemiSky: 0x8a9cd0, hemiGnd: 0x221a2a, hemiInt: 1.0, dlCol: 0xc0d0ff, dlInt: 1.25, floor: 0xb0a898, stone: 0x544e66, ruin: 0x6a6280, rune1: 0xffb830, rune2: 0xffe6a0, cry: 0xffc860, cryEm: 0x5a3c0c, mote1: 0xffe8b0, mote2: 0xaac2ff, fall: 0.06, stars: 1.25, eclipse: 0, voidHole: 0, grass: false };

// HERO BARU Rukkhadevata — Heart of Irminsul: langit malam kosmik toska-ungu, cahaya zamrud, bintang rapat, daun gugur
const IRMINSUL_THEME: Theme = { skyBot: 0x2fc9a8, skyMid: 0x3b2a86, skyTop: 0x060a28, cloud: 0x5a4aa0, sun: 0xd8fff0, fog: 0x1e3a50, hemiSky: 0xb0ffe4, hemiGnd: 0x3a2a5e, hemiInt: 1.45, dlCol: 0xdcfff2, dlInt: 1.7, floor: 0xe8fff4, stone: 0x3a5a5a, ruin: 0x5a8a80, rune1: 0x2affa0, rune2: 0xbfffe8, cry: 0x8affd0, cryEm: 0x1a7a5a, mote1: 0x9bff6a, mote2: 0xd8ffe8, fall: -0.45, stars: 1.15, eclipse: 0, voidHole: 0, grass: true };

function floorTexture() {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d")!;
  x.fillStyle = "#6e7b9b";
  x.fillRect(0, 0, S, S);
  x.translate(S / 2, S / 2);
  const rings = [0.12, 0.26, 0.42, 0.6, 0.78, 0.93, 1];
  for (let i = rings.length - 1; i > 0; i--) {
    const r0 = rings[i - 1]! * S * 0.5, r1 = rings[i]! * S * 0.5;
    const n = 6 + i * 5;
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2 + i * 0.3, a1 = ((k + 1) / n) * Math.PI * 2 + i * 0.3;
      const v = 95 + Math.floor(Math.random() * 28);
      x.fillStyle = `rgb(${v},${v + 12},${v + 42})`;
      x.beginPath();
      x.arc(0, 0, r1, a0, a1);
      x.arc(0, 0, r0, a1, a0, true);
      x.closePath();
      x.fill();
      x.strokeStyle = "rgba(40,48,80,0.55)";
      x.lineWidth = 3;
      x.stroke();
    }
  }
  x.fillStyle = "#8590b4";
  x.beginPath();
  x.arc(0, 0, rings[0]! * S * 0.5, 0, 7);
  x.fill();
  for (let i = 0; i < 900; i++) {
    x.fillStyle = `rgba(${Math.random() < 0.5 ? "255,255,255" : "20,30,60"},${Math.random() * 0.06})`;
    x.fillRect((Math.random() - 0.5) * S, (Math.random() - 0.5) * S, 3 + Math.random() * 14, 3 + Math.random() * 14);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Buang geometri, material & tekstur satu pohon objek (material bersama dari mats() aman: three membuatnya ulang saat dipakai). */
function disposeTree(root: THREE.Object3D) {
  // material bersama (dipakai hero/boss di semua chapter) TIDAK dibuang — mencegah shader dikompilasi ulang (patah-patah)
  const seen = new Set<unknown>(Object.values(mats()).filter((v) => v instanceof THREE.Material));
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); }
    const mat = (m as { material?: THREE.Material | THREE.Material[] }).material;
    for (const x of Array.isArray(mat) ? mat : mat ? [mat] : []) {
      if (seen.has(x)) continue; seen.add(x);
      for (const v of Object.values(x as unknown as Record<string, unknown>)) if (v instanceof THREE.Texture && !seen.has(v) && !v.userData["shared"]) { seen.add(v); v.dispose(); }
      x.dispose();
    }
    if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose();
  });
}
/** Kualitas Rendah/Sedang: kurangi objek berulang (penonton, pohon, prajurit, batu) secara merata — bentuk arena tetap utuh. */
function thinScenery(root: THREE.Object3D) {
  const keep = sceneDetail();
  if (keep >= 1) return;
  root.traverse((o) => {
    const im = o as THREE.InstancedMesh;
    if (!im.isInstancedMesh || im.count < 40 || im.userData["noThin"]) return;
    // acak urutan instance (deterministik) lalu potong — pengurangan tersebar merata, bukan memotong satu sisi
    const n = im.count, mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), cA = new THREE.Color(), cB = new THREE.Color();
    let seed = 1234567;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      im.getMatrixAt(i, mA); im.getMatrixAt(j, mB); im.setMatrixAt(i, mB); im.setMatrixAt(j, mA);
      if (im.instanceColor) { im.getColorAt(i, cA); im.getColorAt(j, cB); im.setColorAt(i, cB); im.setColorAt(j, cA); }
    }
    im.count = Math.max(20, Math.floor(n * keep));
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  });
}

export function createWorld() {
  const root = new THREE.Group();
  // Wadah pemandangan World Boss per arena (0=Lantai 25, 1=50, 2=75, 3=100; 4=Uruk ditambahkan di bawah)
  const sanctums: THREE.Object3D[] = [0, 1, 2, 3].map((i) => { const g = new THREE.Group(); g.name = `sanctum-${i}`; g.visible = false; return g; });
  // REVISI PERFORMA (lobby ringan): arena TIDAK lagi dibangun semua saat game dibuka. Tiap arena baru dibuat
  // saat chapter/World Boss-nya pertama kali dimainkan (lazy) — memori & waktu loading lobby turun drastis,
  // dan HP tidak lagi kehabisan memori (penyebab layar putih/crash di tengah pertarungan).
  function lazy<T extends { group: THREE.Object3D }>(make: () => T, parent: THREE.Object3D, onRelease?: (v: T) => void) {
    let v: T | null = null;
    return {
      get(): T { if (!v) { v = make(); thinScenery(v.group); parent.add(v.group); } return v; },
      peek(): T | null { return v; },
      /** Lepas arena dari scene & memori GPU (dipanggil saat pindah chapter). Dibuat ulang bila dibutuhkan lagi. */
      release() {
        if (!v) return;
        parent.remove(v.group);
        disposeTree(v.group);
        onRelease?.(v);
        v = null;
      },
    };
  }
  /**
   * Seperti `lazy`, tetapi modulnya baru diunduh saat arena itu pertama kali dibutuhkan (code-split).
   * `get()` mengembalikan null selama modul masih dimuat. Dipakai untuk panggung lama (salju, kawah, Uruk lama)
   * agar Arena Enkidu / Jelajah Uruk tidak ikut memuat & mem-parse kodenya.
   */
  function lazyMod<M, T extends { group: THREE.Object3D }>(load: () => Promise<M>, make: (m: M) => T, parent: THREE.Object3D, onRelease?: (v: T) => void) {
    let mod: M | null = null,
      loading = false,
      v: T | null = null;
    return {
      get(): T | null {
        if (v) return v;
        if (!mod) {
          if (!loading) {
            loading = true;
            load().then(
              (m) => { mod = m; },
              (e) => { loading = false; console.warn("arena load failed", e); },
            );
          }
          return null;
        }
        v = make(mod);
        thinScenery(v.group);
        parent.add(v.group);
        return v;
      },
      peek(): T | null { return v; },
      release() {
        if (!v) return;
        parent.remove(v.group);
        disposeTree(v.group);
        onRelease?.(v);
        v = null;
      },
    };
  }
  // REVISI Lantai 75: Colosseum Kekaisaran Qin di pegunungan Tiongkok
  const qinArena = lazy(() => createChinaArena(WORLD_ARENA_SCALE * QIN_ARENA_R, "colosseum"), sanctums[2]!);
  // REVISI Lantai 100: Istana Megah Persepolis malam (Cyrus the Great)
  const persepolis = lazy(() => createPersiaArena(WORLD_ARENA_SCALE * CYRUS_ARENA_R, "palace"), sanctums[3]!);
  // World Boss 25 & 50: pemandangan terbuka (puncak salju / kaldera)
  const snowVista = lazyMod(() => import("./bossVistas"), (m) => m.createSnowPeaksVista(WORLD_ARENA_SCALE * 28.6), sanctums[0]!);
  const caldera = lazyMod(() => import("./bossVistas"), (m) => m.createCraterVista(WORLD_ARENA_SCALE * 31.2), sanctums[1]!);
  // Lantai 101: kota Uruk (kota + lantai terrain dibuat bersamaan, sekali saja)
  const urukHolder = new THREE.Group(); urukHolder.name = "uruk-holder";
  const terrainUruk = new THREE.Group(); terrainUruk.visible = false;
  const uruk = lazyMod(() => import("./uruk"), (m) => { const u = m.createUruk(); u.city.visible = true; terrainUruk.add(u.terrain); return { ...u, group: u.city }; }, urukHolder,
    // PERBAIKAN: lantai Uruk ikut dilepas — dulu tertinggal & menumpuk dobel tiap kali Lantai 101 dimuat ulang
    (u) => { terrainUruk.remove(u.terrain); disposeTree(u.terrain); });
  // Lantai 1-24 hutan salju · 26-49 kawah gunung berapi · 51-74 istana Tiongkok · 76-99 gurun Persepolis
  const forest = lazyMod(() => import("./frostForest"), (m) => m.createFrostForest(), root);
  const volcano = lazyMod(() => import("./volcanoArena"), (m) => m.createVolcanoArena(), root);
  const china = lazy(() => createChinaArena(CHINA_ARENA_R, "plaza"), root);
  const persia = lazy(() => createPersiaArena(PERSIA_ARENA_R, "desert"), root);
  // arena per chapter: 0 salju (1-25), 1 kawah (26-50), 2 Tiongkok (51-75), 3 Persia (76-100), 4 Uruk (101)
  // REGION BARU: Nusantara (21-30) & Jepang (31-40) — arena biasa + arena World Boss (sanctum 5 & 6)
  const sanctumNusa = new THREE.Group(); sanctumNusa.name = "sanctum-5"; sanctumNusa.visible = false;
  const sanctumJapan = new THREE.Group(); sanctumJapan.name = "sanctum-6"; sanctumJapan.visible = false;
  const nusa = lazy(() => createRegionArena(NUSA_ARENA_R, "temple"), root);
  const japan = lazy(() => createRegionArena(JAPAN_ARENA_R, "coast"), root);
  const majapahit = lazy(() => createRegionArena(WORLD_ARENA_SCALE * GAJAH_ARENA_R, "palace"), sanctumNusa);
  const azuchi = lazy(() => createRegionArena(WORLD_ARENA_SCALE * ODA_ARENA_R, "castle"), sanctumJapan);
  // indeks = indeks arena World Boss: 0 salju, 1 kawah, 2 Tiongkok, 3 Persia, 4 Uruk, 5 Nusantara, 6 Jepang
  // ARENA LATIHAN (indeks 7): padang pasir oasis malam berbintang — 5× arena biasa
  const sanctumOasis = new THREE.Group(); sanctumOasis.name = "sanctum-7"; sanctumOasis.visible = false;
  const oasis = lazy(() => createOasisArena(PRACTICE_R), sanctumOasis);
  const chapterSets = [[forest, snowVista], [volcano, caldera], [china, qinArena], [persia, persepolis], [uruk], [nusa, majapahit], [japan, azuchi], [oasis]] as const;
  let chapterNow = -1;
  let pendingCompile: THREE.Object3D[] | null = null;
  const terrains: THREE.Object3D[] = [...createBossTerrain(), terrainUruk];
  root.add(...terrains);
  root.add(...sanctums);
  sanctums.push(urukHolder);
  root.add(urukHolder);
  sanctums.push(sanctumNusa, sanctumJapan, sanctumOasis);
  root.add(sanctumNusa, sanctumJapan, sanctumOasis);
  const m = mats();
  const time = { value: 0 };
  const dark = { value: 0 };
  const flash = { value: 0 };
  const sun = new THREE.Vector3(0.45, 0.5, -0.74).normalize();
  const uSkyBot = { value: new THREE.Color(WEATHERS[0]!.skyBot) };
  const uSkyMid = { value: new THREE.Color(WEATHERS[0]!.skyMid) };
  const uSkyTop = { value: new THREE.Color(WEATHERS[0]!.skyTop) };
  const uCloudCol = { value: new THREE.Color(WEATHERS[0]!.cloud) };
  const uSunCol = { value: new THREE.Color(WEATHERS[0]!.sun) };
  const uStars = { value: 0 };
  const uEclipse = { value: 0 };
  const uVoidHole = { value: 0 };
  const uArena = { value: -1 };
  const uUruk = { value: 0 };
  const uRift = { value: 0 };
  /** 1 = bulan purnama (Fase 1–2 Lantai 101), 0 = bulan sabit emas (Fase 3, cuaca lama). */
  const uMoon = { value: 1 };
  const uRune1 = { value: new THREE.Color(WEATHERS[0]!.rune1) };
  const uRune2 = { value: new THREE.Color(WEATHERS[0]!.rune2) };
  const uMote1 = { value: new THREE.Color(WEATHERS[0]!.mote1) };
  const uMote2 = { value: new THREE.Color(WEATHERS[0]!.mote2) };
  const uFall = { value: WEATHERS[0]!.fall };

  // toon sky with dynamic weather, nebula, black hole & blood-ring eclipse
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(500, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: time, uSun: { value: sun }, uDark: dark, uFlash: flash,
        uSkyBot, uSkyMid, uSkyTop, uCloudCol, uSunCol, uStars, uEclipse, uVoidHole, uArena, uUruk, uRift, uMoon,
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `varying vec3 vDir; uniform float uTime; uniform vec3 uSun; uniform float uDark; uniform float uFlash;
      uniform vec3 uSkyBot; uniform vec3 uSkyMid; uniform vec3 uSkyTop; uniform vec3 uCloudCol; uniform vec3 uSunCol;
      uniform float uStars; uniform float uEclipse; uniform float uVoidHole; uniform float uArena; uniform float uUruk; uniform float uRift; uniform float uMoon; ${NOISE}
      void main(){
        vec3 d = normalize(vDir); float h = d.y;
        vec3 col = mix(uSkyBot, uSkyMid, smoothstep(-.02,.24,h));
        col = mix(col, uSkyTop, smoothstep(.15,.85,h));
        col = mix(col, mix(uSkyBot, uSkyMid, .5), smoothstep(0.,-.35,h));
        float s = dot(d, uSun);
        // Normal sun, Blood-Ring Eclipse (Stage 100), or Cosmic Black Hole (Stage 75)
        float normalSun = max(0., 1. - uEclipse - uVoidHole - uUruk);
        // Oasis malam (7): bulan & langit digambar oasisArena → matahari shader dimatikan (tak ada 'bulan kedua')
        normalSun *= 1. - step(6.5, uArena) * step(uArena, 7.5);
        col += uSunCol * pow(max(s,0.), 20.) * .4 * normalSun;
        col = mix(col, uSunCol, smoothstep(.9965,.9972,s) * normalSun);
        if(uEclipse > .01){
          float ring = smoothstep(.984,.991,s) * (1. - smoothstep(.991,.995,s));
          float core = smoothstep(.991,.993,s);
          col += vec3(1.,.14,.18) * pow(max(s,0.), 16.) * .65 * uEclipse;
          col = mix(col, vec3(1.,.22,.22), ring * uEclipse);
          col = mix(col, vec3(.02,.0,.01), core * uEclipse);
        }
        if(uVoidHole > .01){
          float halo = smoothstep(.978,.987,s) * (1. - smoothstep(.987,.994,s));
          float core = smoothstep(.990,.9925,s);
          float accretion = smoothstep(.972,.978,s) * (1. - smoothstep(.978,.983,s));
          col += vec3(.65,.28,1.) * pow(max(s,0.), 18.) * .9 * uVoidHole;
          col = mix(col, vec3(.95,.58,1.), max(halo,accretion*.75) * uVoidHole);
          col = mix(col, vec3(.005,.0,.015), core * uVoidHole);
          // A broad, textured Milky Way crosses the sky behind the black hole.
          float lane = h - .22 - sin(d.x*3.4 + d.z*2.)*.13;
          float milky = exp(-lane*lane*26.) * (.45 + fbm(d.xz*7. + d.xy*3.));
          col += mix(vec3(.28,.38,.75),vec3(.82,.48,1.),fbm(d.xz*4.)) * milky * .7 * uVoidHole;
        }
        // Nebula & starfield for Cosmic Void / Aurora / Eclipse
        if(uStars > .01){
          float neb = fbm(vec2(d.x*2.6 + uTime*.02, d.z*2.6 - uTime*.015)) * smoothstep(.02,.35,h);
          col += mix(vec3(.25,.75,.85), vec3(.62,.24,.95), uVoidHole) * smoothstep(.42,.78,neb) * .48 * uStars * (1. - uUruk*.8);
          vec2 sg = floor(d.xz / (abs(h)+.2) * 68.);
          col += vec3(.92,.95,1.) * step(.989 - uUruk*.006, hash(sg)) * smoothstep(.03,.25,h) * (.55+.45*sin(uTime*3.+hash(sg+1.)*40.)) * uStars;
        }
        // Lantai 101: Fase 1–2 bulan purnama keperakan + Bima Sakti; Fase 3 bulan sabit emas + aurora emas (cuaca lama)
        if(uUruk > .01){
          vec3 shDir = normalize(uSun + vec3(-.045,.03,.02));
          float disc = smoothstep(.9950,.9957,s);
          float bite = smoothstep(.9952,.9958,dot(d,shDir)) * (1. - uMoon);
          float moonShape = disc * (1. - bite);
          float maria = smoothstep(.42,.68,fbm(d.xz*240. + d.y*90.));
          vec3 moonCol = mix(vec3(1.,.86,.5), mix(vec3(.97,.98,1.), vec3(.74,.78,.86), maria*.6), uMoon);
          col += mix(vec3(1.,.8,.42), vec3(.72,.82,1.), uMoon) * pow(max(s,0.), 90.) * (.45 + uMoon*.4) * uUruk;
          col += vec3(.55,.65,1.) * pow(max(s,0.), 10.) * .14 * uMoon * uUruk;
          col = mix(col, moonCol, moonShape * uUruk);
          float lane = h - .3 - sin(d.x*2.6 + d.z*1.7)*.16;
          float milky = exp(-lane*lane*22.) * (.4 + fbm(d.xz*6. + d.xy*2.5)) * smoothstep(.05,.3,h);
          col += mix(vec3(.3,.4,.78), vec3(.75,.7,1.), fbm(d.xz*3.)) * milky * .38 * uMoon * uUruk;
          float az = atan(d.z,d.x);
          float au = fbm(vec2(az*4. + uTime*.04, h*7. - uTime*.03));
          float band = smoothstep(.015,.08,h) * (1.-smoothstep(.16,.34,h));
          col += vec3(1.,.74,.28) * smoothstep(.48,.78,au) * band * .32 * uUruk * (1. - uMoon);
          col += mix(vec3(.9,.65,.3), vec3(.35,.45,.8), uMoon) * (1.-smoothstep(0.,.06,abs(h))) * .08 * uUruk;
        }
        // Fase 2 Gilgamesh: langit memerah dengan retakan dimensi (Rift)
        if(uRift > .01){
          col = mix(col, col*vec3(1.35,.5,.42) + vec3(.14,.0,.02), uRift*.55);
          float cr = abs(fbm(d.xz*4.5/(abs(h)+.35) + vec2(3.1,1.7)) - .5);
          float crack = (1.-smoothstep(.0,.018,cr)) * smoothstep(.12,.4,h);
          col += vec3(1.,.25,.12) * crack * uRift * .85;
          col += vec3(1.,.9,.6) * (1.-smoothstep(.0,.006,cr)) * smoothstep(.12,.4,h) * uRift * .4;
        }
        vec2 uv = d.xz / (abs(h) + .22) * 1.3 + vec2(uTime*.012, 0.);
        float n = fbm(uv);
        float fade = smoothstep(.0,.16,h) * (1.-smoothstep(.6,.95,h));
        float c1 = smoothstep(.52,.54,n), c2 = smoothstep(.62,.64,n);
        // Arena latihan Oasis (7): langit gurun cerah tanpa awan — langit & bintangnya digambar oleh oasisArena
        float noCloud = 1. - step(6.5, uArena) * step(uArena, 7.5);
        c1 *= noCloud; c2 *= noCloud;
        col = mix(col, mix(uSkyMid, uCloudCol, .65), c1*fade*(1.-uVoidHole*.65)*(1.-uUruk*.85));
        col = mix(col, uCloudCol, c2*fade*(1.-uVoidHole*.7)*(1.-uUruk*.9));
        // Broad god rays sweep through the heavenly cloud layer on Stage 100.
        if(uArena > 2.5 && uArena < 3.5){
          float a = atan(d.z,d.x);
          float rays = pow(.5+.5*sin(a*18. + sin(h*9.) + uTime*.06), 10.);
          float vertical = smoothstep(-.05,.22,h) * (1.-smoothstep(.72,.98,h));
          col += uSunCol * rays * vertical * .28;
          col += uSunCol * pow(max(s,0.), 7.) * .42;
        }
        if(uArena > .5 && uArena < 1.5){
          vec2 ash = vec2(d.x*11.+h*5., h*14.+uTime*.22);
          float streak = (1.-smoothstep(.006,.025,abs(fract(ash.x)-.5))) * pow(max(0.,1.-fract(ash.y)),12.);
          col += uSunCol * streak * step(.75,hash(floor(ash))) * smoothstep(.03,.25,h);
        }
        if(uArena > -.5 && uArena < .5){
          float curtain = .5+.5*sin(d.x*8.+d.z*5.+sin(h*7.+uTime*.12));
          col += uSunCol * pow(curtain,7.) * smoothstep(.12,.35,h)*(1.-smoothstep(.5,.85,h))*.18;
        }
        // frozen night: deep blue dusk with stars and a drifting aurora
        if(uDark > .01){
        vec3 night = mix(vec3(.20,.30,.62), vec3(.03,.05,.20), smoothstep(-.05,.75,h));
        night = mix(night, vec3(.30,.42,.74), smoothstep(0.,-.35,h));
        float au = fbm(vec2(d.x*3. + uTime*.05, d.z*3.)) * smoothstep(.08,.3,h) * (1.-smoothstep(.45,.8,h));
        night += vec3(.25,.75,.85) * smoothstep(.45,.8,au) * .45;
        vec2 sg = floor(d.xz / (abs(h)+.2) * 60.);
        night += vec3(.9,.95,1.) * step(.992, hash(sg)) * smoothstep(.05,.3,h) * (.6+.4*sin(uTime*3.+hash(sg+1.)*40.));
        night = mix(night, vec3(.42,.52,.80), c1*fade*.5);
        col = mix(col, night, uDark);
        }
        gl_FragColor = vec4(col,1.);
      }`,
    }),
  );
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  root.add(sky);

  const hemi = new THREE.HemisphereLight(0xdcefff, 0x8a94c8, 1.5);
  root.add(hemi);
  const dl = new THREE.DirectionalLight(0xfff4dd, 2.2);
  dl.position.copy(sun).multiplyScalar(50);
  root.add(dl);

  // sea of clouds below
  const cloudMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: m.grad });
  const clouds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 7), cloudMat, 110);
  const o = new THREE.Object3D();
  for (let i = 0; i < 110; i++) {
    // the cloud sea stays far below the floor; the few high clouds sit far out on the horizon, so none can drift over the arena
    const high = i < 14;
    const a = Math.random() * 6.283, r = high ? 230 + Math.random() * 120 : 60 + Math.random() * 190;
    const s = 8 + Math.random() * 22;
    o.position.set(Math.cos(a) * r, high ? 30 + Math.random() * 70 : -34 - Math.random() * 14, Math.sin(a) * r);
    o.scale.set(s * 1.6, s * 0.55, s * 1.3);
    o.updateMatrix();
    clouds.setMatrixAt(i, o.matrix);
  }
  root.add(clouds);

  // stone platform
  const stone = new THREE.MeshToonMaterial({ color: 0x66708f, gradientMap: m.grad });
  const top = new THREE.MeshToonMaterial({ map: floorTexture(), gradientMap: m.grad });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(FLOOR_R, FLOOR_R - 0.6, 1.4, 64), [stone, top, stone]);
  floor.position.y = -0.7;
  root.add(floor);
  const underMat = new THREE.MeshToonMaterial({ color: 0x4d5674, gradientMap: m.grad });
  const under = new THREE.Mesh(new THREE.ConeGeometry(FLOOR_R - 0.6, 20, 11), underMat);
  under.rotation.x = Math.PI;
  under.position.y = -11.4;
  root.add(under);
  const rocks = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 3, 5), new THREE.MeshToonMaterial({ color: 0x586285, gradientMap: m.grad }), 16);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283 + Math.random() * 0.3, r = FLOOR_R * (0.45 + Math.random() * 0.5);
    o.position.set(Math.cos(a) * r, -3 - Math.random() * 2, Math.sin(a) * r);
    o.rotation.set(Math.PI, Math.random() * 6, 0);
    o.scale.set(1.5 + Math.random() * 1.5, 1 + Math.random() * 2, 1.5 + Math.random() * 1.5);
    o.updateMatrix();
    rocks.setMatrixAt(i, o.matrix);
  }
  root.add(rocks);

  // low ruined wall stones on the rim (kept short so they never hide the fight)
  const ruinMat = new THREE.MeshToonMaterial({ color: 0x8792b4, gradientMap: m.grad });
  const ruins = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), ruinMat, 44);
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * 6.283 + (Math.random() - 0.5) * 0.05;
    const hgt = i % 4 === 0 ? 1.3 + Math.random() * 1.1 : 0.35 + Math.random() * 0.5;
    o.position.set(Math.cos(a) * (FLOOR_R - 0.55), hgt / 2, Math.sin(a) * (FLOOR_R - 0.55));
    o.rotation.set((Math.random() - 0.5) * 0.12, -a + Math.PI / 2 + (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.12);
    o.scale.set(i % 4 === 0 ? 0.9 : 2.4 + Math.random() * 0.5, hgt, i % 4 === 0 ? 0.9 : 0.6);
    o.updateMatrix();
    ruins.setMatrixAt(i, o.matrix);
  }
  root.add(ruins);

  // distant floating islands, each with a tall monolith and a glowing crystal
  const NI = 9;
  const isl = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1.6, 7), new THREE.MeshToonMaterial({ color: 0x5c6688, gradientMap: m.grad }), NI);
  const islTop = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.12, 7), new THREE.MeshToonMaterial({ color: 0x6fc27a, gradientMap: m.grad }), NI);
  const mono = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.16, 1, 5), ruinMat, NI);
  const monoGemMat = new THREE.MeshBasicMaterial({ color: 0xbfeaff, fog: false });
  const monoGem = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), monoGemMat, NI);
  for (let i = 0; i < NI; i++) {
    const a = (i / NI) * 6.283 + Math.random() * 0.4, r = 62 + Math.random() * 55;
    const s = 7 + Math.random() * 7, y = -14 + Math.random() * 22;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    o.rotation.set(Math.PI, Math.random() * 6, 0);
    o.position.set(x, y - s * 0.8, z);
    o.scale.set(s, s, s);
    o.updateMatrix();
    isl.setMatrixAt(i, o.matrix);
    o.rotation.set(0, Math.random() * 6, 0);
    o.position.set(x, y, z);
    o.scale.set(s, 1, s);
    o.updateMatrix();
    islTop.setMatrixAt(i, o.matrix);
    o.position.set(x, y + s * 0.9, z);
    o.scale.set(s * 0.9, s * 1.8, s * 0.9);
    o.updateMatrix();
    mono.setMatrixAt(i, o.matrix);
    o.position.set(x, y + s * 2.1, z);
    o.scale.set(s * 0.12, s * 0.26, s * 0.12);
    o.updateMatrix();
    monoGem.setMatrixAt(i, o.matrix);
  }
  root.add(isl, islTop, mono, monoGem);

  // glowing golden rune inlay
  const inlay = new THREE.Mesh(
    new THREE.CircleGeometry(ARENA_R + 0.6, 64),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: time, uC1: uRune1, uC2: uRune2, uArena },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy / ${(ARENA_R + 0.6).toFixed(1)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `varying vec2 vP; uniform float uTime; uniform vec3 uC1; uniform vec3 uC2; uniform float uArena; ${NOISE}
      float ring(float r, float c, float w){ return 1. - smoothstep(w*.5, w, abs(r-c)); }
      void main(){
        float r = length(vP); float a = atan(vP.y, vP.x);
        float v = ring(r,.18,.008) + ring(r,.44,.006) + ring(r,.52,.006) + ring(r,.80,.01) + ring(r,.955,.012);
        // rune glyph band
        float seg = floor((a + uTime*.05) * 28. / 6.2832);
        vec2 cell = vec2(fract((a + uTime*.05) * 28. / 6.2832), (r-.455)/.05);
        float glyph = step(.2,cell.x)*step(cell.x,.8)*step(.1,cell.y)*step(cell.y,.9);
        vec2 q = floor(cell * vec2(3.,4.));
        glyph *= step(.45, hash(q + seg*7.3));
        v += glyph * .9;
        // eight-point star and spokes
        float star = abs(cos(a*4. - uTime*.03)) ;
        v += ring(r, .62 + star*.12, .006) * step(.52,r);
        v += (1.-smoothstep(.0,.012,abs(sin(a*8.)) * r)) * step(.2,r) * step(r,.42) * .8;
        v += ring(r,.30 + .03*sin(a*12.),.006);
        if(uArena > -.5){
          vec2 p = vP*9.; p += vec2(noise(p*1.5),noise(p.yx*1.3))*.7;
          vec2 cellEdge = abs(fract(p)-.5);
          float crack = 1.-smoothstep(.465,.495,max(cellEdge.x,cellEdge.y));
          crack = 1.-crack;
          v += crack * (uArena > .5 && uArena < 1.5 ? .9 : .18) * step(r,.96);
          v += ring(r,.985,.01);
        }
        float pulse = .6 + .4*sin(uTime*1.6 - r*9.);
        vec3 col = mix(uC1, uC2, pulse);
        gl_FragColor = vec4(col, clamp(v,0.,1.) * (.45 + .5*pulse));
      }`,
    }),
  );
  inlay.rotation.x = -Math.PI / 2;
  inlay.position.y = 0.02;
  root.add(inlay);

  // instanced crystal rocks around the rim
  const cryMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: m.grad, emissive: 0x2a5f88 });
  const cry = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), cryMat, 70);
  const col = new THREE.Color();
  for (let i = 0; i < 70; i++) {
    const cluster = Math.floor(i / 5);
    const a = cluster * 0.449 + (Math.random() - 0.5) * 0.16, r = FLOOR_R - 0.5 - Math.random() * 0.9;
    const s = 0.25 + Math.random() * 0.55;
    o.position.set(Math.cos(a) * r, s * 0.9, Math.sin(a) * r);
    o.rotation.set((Math.random() - 0.5) * 0.7, Math.random() * 6, (Math.random() - 0.5) * 0.7);
    o.scale.set(s * 0.5, s * (1.6 + Math.random() * 1.6), s * 0.5);
    o.updateMatrix();
    cry.setMatrixAt(i, o.matrix);
    cry.setColorAt(i, col.setHSL(0.52 + Math.random() * 0.1, 0.75, 0.68 + Math.random() * 0.15));
  }
  root.add(cry);

  // wind-blown grass (custom vertex shader)
  const blade = new THREE.BufferGeometry();
  blade.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-0.05, 0, 0, 0.05, 0, 0, 0, 1, 0]), 3));
  const N = 2600;
  const grass = new THREE.InstancedMesh(
    blade,
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { uTime: time },
      vertexShader: `uniform float uTime; varying float vH; varying float vT;
      void main(){ vH = position.y; vec4 wp = instanceMatrix * vec4(position,1.);
        float w = sin(uTime*2.2 + wp.x*.6 + wp.z*.45) + .5*sin(uTime*3.7 + wp.x*1.3);
        wp.x += w * .16 * vH * vH; wp.z += w * .09 * vH * vH; vT = w;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * wp; }`,
      fragmentShader: `varying float vH; varying float vT;
      void main(){ vec3 c = mix(vec3(.18,.52,.36), vec3(.62,.92,.50), vH); c += vT*.04*vH; gl_FragColor = vec4(c,1.); }`,
    }),
    N,
  );
  for (let i = 0; i < N; i++) {
    const a = Math.random() * 6.283;
    const r = FLOOR_R - 0.15 - Math.pow(Math.random(), 1.8) * 3.4;
    o.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    o.rotation.set(0, Math.random() * 6.283, 0);
    const s = 0.35 + Math.random() * 0.5;
    o.scale.set(1.6, s, 1);
    o.updateMatrix();
    grass.setMatrixAt(i, o.matrix);
  }
  grass.frustumCulled = false;
  root.add(grass);

  // ambient motes and petals
  const MN = 260;
  const mp = new Float32Array(MN * 3), ms = new Float32Array(MN);
  for (let i = 0; i < MN; i++) {
    mp[i * 3] = (Math.random() - 0.5) * 52;
    mp[i * 3 + 1] = Math.random() * 12;
    mp[i * 3 + 2] = (Math.random() - 0.5) * 52;
    ms[i] = Math.random();
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute("position", new THREE.BufferAttribute(mp, 3));
  mg.setAttribute("aSeed", new THREE.BufferAttribute(ms, 1));
  const motes = new THREE.Points(
    mg,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: time, uScale: { value: 600 }, uC1: uMote1, uC2: uMote2, uFall },
      vertexShader: `uniform float uTime; uniform float uScale; uniform float uFall; attribute float aSeed; varying float vS;
      void main(){ vS = aSeed; vec3 p = position;
        p.y = mod(p.y + uTime*uFall*(.6+aSeed*.8), 12.);
        p.x += sin(uTime*.5 + aSeed*40.)*1.2; p.z += cos(uTime*.4 + aSeed*30.)*1.2;
        vec4 mv = modelViewMatrix * vec4(p,1.);
        gl_PointSize = (.10 + aSeed*.14) * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vS; uniform vec3 uC1; uniform vec3 uC2; void main(){ vec2 c = gl_PointCoord - .5; float d = length(c * vec2(1., 1.6));
        if(d>.5) discard; vec3 col = vS > .55 ? uC1 : uC2;
        gl_FragColor = vec4(col, (1.-d*2.)*.9); }`,
    }),
  );
  motes.frustumCulled = false;
  root.add(motes);

  const fog = new THREE.Fog(0xcfe6ff, 60, 330);
  const FOG_NIGHT = new THREE.Color(0x24336e);
  const fogBase = new THREE.Color(WEATHERS[0]!.fog);
  const tmp = new THREE.Color();
  let lightningT = 2.5;
  return {
    root,
    /** Arena yang baru dibangun & perlu kompilasi shader di depan (sekali), lalu dikosongkan. */
    takeCompile(): THREE.Object3D[] | null { const c = pendingCompile; pendingCompile = null; return c; },
    fog,
    /** Smoothly shifts sky, floor, runes, crystals and weather particles per World Boss arena or post-boss weather. */
    update(t: number, dt: number, camera: THREE.Camera, pxScale: number, dk = 0, arenaIdx = -1, weatherIdx = 0, rift = 0, kingPhase = 1, frost = false, volcanoZone = false, chinaZone = false, persiaZone = false, nusaZone = false, japanZone = false, irminsul = false) {
      time.value = t;
      const inVolc = volcanoZone && arenaIdx < 0;
      const inChina = chinaZone && arenaIdx < 0;
      const inPersia = persiaZone && arenaIdx < 0;
      const inNusa = nusaZone && arenaIdx < 0, inJapan = japanZone && arenaIdx < 0;
      const inForest = (frost && arenaIdx < 0) || inVolc || inChina || inPersia || inNusa || inJapan;   // "inForest" = arena tematik khusus (sembunyikan pulau default)
      // arena yang tidak dipakai disembunyikan; arena yang dipakai dibuat saat pertama kali dibutuhkan
      const ch = arenaIdx >= 0 ? arenaIdx : nusaZone ? 5 : japanZone ? 6 : chinaZone ? 2 : persiaZone ? 3 : volcanoZone ? 1 : 0;
      if (ch !== chapterNow) {
        // pindah chapter → arena chapter lain dilepas dari memori (HP tidak menumpuk 5 arena sekaligus)
        chapterNow = ch;
        chapterSets.forEach((set, i) => { if (i !== ch) for (const a of set) a.release(); });
        // REVISI ANTI-LAG: arena biasa + arena World Boss chapter ini dibangun SEKALIGUS di awal chapter (saat layar
        // loading), lalu shader-nya dikompilasi di depan — dulu arena boss (mis. Colosseum Qin) baru dibangun saat
        // lantai 75 dimulai sehingga game tersendat/freeze di tengah permainan.
        pendingCompile = (chapterSets[ch]! as readonly { get(): { group: THREE.Object3D } | null }[]).flatMap((a) => { const v = a.get(); return v ? [v.group] : []; });
      }
      const showForest = frost && arenaIdx < 0;
      if (showForest) forest.get()?.update(t);
      if (forest.peek()) forest.peek()!.group.visible = showForest;
      if (inVolc) volcano.get()?.update(t);
      if (volcano.peek()) volcano.peek()!.group.visible = inVolc;
      if (inChina) china.get().update(t, dt);
      if (china.peek()) china.peek()!.group.visible = inChina;
      if (inPersia) persia.get().update(t, dt);
      if (persia.peek()) persia.peek()!.group.visible = inPersia;
      if (inNusa) nusa.get().update(t, dt);
      if (nusa.peek()) nusa.peek()!.group.visible = inNusa;
      if (inJapan) japan.get().update(t, dt);
      if (japan.peek()) japan.peek()!.group.visible = inJapan;
      if (arenaIdx === 5) majapahit.get().update(t, dt);
      if (arenaIdx === 6) azuchi.get().update(t, dt);
      uArena.value = arenaIdx;
      sanctums.forEach((s, i) => { s.visible = i === arenaIdx; });
      if (arenaIdx === 3) persepolis.get().update(t, dt);
      if (arenaIdx === 2) qinArena.get().update(t, dt);
      if (arenaIdx === 1) caldera.get()?.update(t, dt);
      if (arenaIdx === 0) snowVista.get()?.update(t, dt);
      if (arenaIdx === 4) uruk.get();
      // REVISI v20: Arena Enkidu punya siklus waktu 24 jam (= 24 menit) & cuaca sendiri (Pengaturan → Waktu Arena Enkidu)
      const oasisTh = arenaIdx === 7 ? oasis.get() : null;
      if (oasisTh) { camera.getWorldDirection(_viewDir); setUrukView(_viewDir.x, _viewDir.z); const ws = useSettings.getState(); oasisTh.update(t, camera.position, ws.oasisTime, ws.weatherRain, ws.weatherFog); }
      sky.visible = arenaIdx !== 7;
      terrains.forEach((terrain, i) => { terrain.visible = i === arenaIdx && i !== 2 && i !== 3; if (i === 4 && terrain.visible) terrain.children.forEach((c) => { c.visible = true; }); });   // Lantai 75 & 100 memakai lantai arena sendiri
      floor.visible = under.visible = rocks.visible = ruins.visible = cry.visible = inlay.visible = arenaIdx < 0 && !inForest;
      clouds.visible = arenaIdx < 0 && !inForest;
      isl.visible = islTop.visible = mono.visible = monoGem.visible = arenaIdx < 0 && !inForest;
      dark.value = dk;
      uUruk.value += ((arenaIdx === 4 ? 1 : 0) - uUruk.value) * (1 - Math.exp(-2.6 * dt));
      uRift.value += ((arenaIdx === 4 ? rift : 0) - uRift.value) * (1 - Math.exp(-2 * dt));
      if (arenaIdx === 4) uruk.get()?.update(t, uRift.value);
      // REVISI v7: Lantai 61 SELALU malam — Fase 1 malam purnama, Fase 2 tengah malam, Fase 3 malam merah darah
      const uruk4 = arenaIdx === 4;
      const th = irminsul ? IRMINSUL_THEME : uruk4 ? (kingPhase >= 3 ? URUK_CRIMSON : kingPhase === 2 ? URUK_MIDNIGHT : URUK_NIGHT)
        : arenaIdx === 7 ? (oasisTh ? oasisTh.theme : OASIS_THEME) : arenaIdx === 2 ? QIN_THEME : arenaIdx === 3 ? PERSEPOLIS_THEME : arenaIdx === 5 ? MAJAPAHIT_THEME : arenaIdx === 6 ? BLOODMOON_THEME : inNusa ? NUSA_THEME : inJapan ? SAKURA_THEME : arenaIdx >= 0 ? ARENAS[arenaIdx] ?? WEATHERS[0]! : inChina ? CHINA_THEME : inPersia ? PERSIA_THEME : inVolc ? VOLCANO_THEME : inForest ? FROST_FOREST_THEME : WEATHERS[weatherIdx] ?? WEATHERS[0]!;
      uMoon.value += ((uruk4 ? 1 : 0) - uMoon.value) * (1 - Math.exp(-1.5 * dt));
      const k = 1 - Math.exp(-2.6 * dt);
      const lerpC = (c: THREE.Color, hex: number) => c.lerp(tmp.setHex(hex), k);
      lerpC(uSkyBot.value, th.skyBot);
      lerpC(uSkyMid.value, th.skyMid);
      lerpC(uSkyTop.value, th.skyTop);
      lerpC(uCloudCol.value, th.cloud);
      lerpC(uSunCol.value, th.sun);
      lerpC(fogBase, th.fog);
      lerpC(hemi.color, th.hemiSky);
      lerpC(hemi.groundColor, th.hemiGnd);
      lerpC(dl.color, th.dlCol);
      lerpC(top.color, th.floor);
      lerpC(stone.color, th.stone);
      lerpC(underMat.color, th.stone);
      lerpC(ruinMat.color, th.ruin);
      lerpC(cloudMat.color, th.cloud);
      lerpC(uRune1.value, th.rune1);
      lerpC(uRune2.value, th.rune2);
      lerpC(cryMat.color, th.cry);
      lerpC(cryMat.emissive, th.cryEm);
      lerpC(monoGemMat.color, th.cry);
      lerpC(uMote1.value, th.mote1);
      lerpC(uMote2.value, th.mote2);
      uFall.value += (th.fall - uFall.value) * k;
      uStars.value += (th.stars - uStars.value) * k;
      uEclipse.value += (th.eclipse - uEclipse.value) * k;
      uVoidHole.value += (th.voidHole - uVoidHole.value) * k;
      grass.visible = th.grass && !inForest;
      // hutan: kabut lebih dekat & pekat agar pepohonan memudar ke kegelapan
      // REVISI v3 Tiongkok (51-75): kabut jauh & tipis agar pegunungan, kuil tebing & lautan awan terlihat jelas
      const chinaView = inChina || arenaIdx === 2;
      // REVISI v3 Lantai 50: kabut sedikit lebih jauh agar siluet gunung berapi & gunung tengkorak tampak mengancam
      const persiaView = inPersia || arenaIdx === 3;
      const regionView = inNusa || inJapan || arenaIdx === 5 || arenaIdx === 6;
      fog.near += ((oasisTh ? oasisTh.theme.fogNear : regionView ? 100 : persiaView ? 90 : chinaView ? 110 : arenaIdx === 1 ? 70 : inVolc ? 40 : inForest ? 22 : 60) - fog.near) * k;
      fog.far += ((oasisTh ? oasisTh.theme.fogFar : regionView ? (inJapan ? 760 : 600) : persiaView ? 560 : chinaView ? 720 : arenaIdx === 1 ? 560 : inVolc ? 240 : inForest ? 110 : 330) - fog.far) * k;
      if (th.eclipse > 0.5) {
        lightningT -= dt;
        if (lightningT <= 0) {
          flash.value = 0.85;
          lightningT = 2.4 + Math.random() * 3.8;
        }
      }
      flash.value = Math.max(0, flash.value - dt * 3.2);
      // slider Penerangan (Pengaturan): 0 → 60%, normal 100%, maks 150%
      const lm = exposureOf(useSettings.getState().brightness);
      hemi.intensity = ((th.hemiInt - 0.6 * dk) + flash.value * 0.5) * lm;
      dl.intensity = ((th.dlInt - 1.3 * dk) + flash.value * 0.8) * lm;
      fog.color.copy(fogBase).lerp(FOG_NIGHT, dk);
      // arah cahaya utama: Arena Enkidu mengikuti matahari/bulan; arena lain tetap
      if (oasisTh) dl.position.copy(oasisTh.theme.lightDir).multiplyScalar(50); else dl.position.copy(sun).multiplyScalar(50);
      sky.position.copy(camera.position);
      clouds.rotation.y = t * 0.004;
      (motes.material as THREE.ShaderMaterial).uniforms["uScale"]!.value = pxScale;
    },
  };
}