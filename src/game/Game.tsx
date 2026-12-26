// Source path: src/game/Game.tsx

// FILE: src/game/Game.tsx  (salin SELURUH isi di bawah ini, ganti total isi file src/game/Game.tsx)
// Canvas, single stepper, camera rig and input wiring. The simulation lives in ./engine.
import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  createGame,
  startGame,
  startWorldBossTest,
  step,
  FX,
  loversReady,
  startPractice,
  setPracticeMode,
  resetPracticeMeter,
  practiceStats,
  setPracticeExplore,
  practiceCivicAct,
  practiceTimeSkip,
  setPracticeAI,
  setPracticeTele,
  practiceResetBoss,
  practiceCast,
  practiceClash,
  practiceClashPress,
  setPracticeAuto,
  clashHeight,
  clashKnock,
  type PracticeAI,
  ZONE_NAME_SHORT,
} from "./engine";
import { createFrameProbe } from "./performance";
import { createUltra } from "./scene/ultraGfx";
import { CANAL, CX as URUK_CX, CZ as URUK_CZ, HOME_Y, MARKET_AVE, MARKET_GATE, RIVER_HALF_W, WALL_R as URUK_WALL_R, groundY as urukGroundY, homeAt, riverDist, toLocal as urukToLocal } from "./urukWorld";
import { civicView, crowdNear } from "./urukCivic";
import { cam, held, input, joy, keys, PINCH_MAX, PINCH_MIN } from "./input";
import {
  initAudio,
  play,
  setMasterVolume,
  setMusicEnabled,
  updateChapterBgm,
  stopGameplayMusic,
  updateUrukAmbience,
  prepareSfx,
} from "./audio";
import { useSettings } from "./settings";
import { useHud } from "./store";
import { useLobby } from "./lobby";
import { createWorld } from "./scene/world";
import { createEntities } from "./scene/entities";
import { BootCover, Hud, LoadingCover } from "./Hud";
import {
  ARENA_NAMES,
  bossName,
  DMG_NUM_LIFE,
  WEATHER_NAMES,
  weatherIndex,
  worldArena,
  WORLD_ATTACKS,
  MINI_BOSSES,
  KING,
  KING_BOSS,
  KING_HERO,
  normalizeParty,
  isFrostStage,
  isVolcanoStage,
  isChinaStage,
  isPersiaStage,
  isNusantaraStage,
  isJapanStage,
  bossesBefore,
  ascension,
  BASE_HP,
  ENKIDU,
  HERC_HERO,
  PRACTICE_R,
} from "./rules";
import { oasisLayout } from "./scene/oasisArena";
import { shadowReady } from "./engine";
import { createKingFx } from "./scene/kingFx";
import { createBossFx } from "./scene/bossFx";
import { createRegionFx } from "./scene/regionFx";
import { createDendroFx } from "./scene/dendroFx";
import { createHydroFx } from "./scene/hydroFx";
import { createShadowFx } from "./scene/shadowFx";
import { shadowSky } from "./shadowSky";
import { oasisClock } from "./scene/oasisArena";
import { FIRMAN_HERO as SHADOW_HERO, FIRMAN_SHADOW } from "./rules";
import { createPyroFx } from "./scene/pyroFx";
import { createHeracleFx } from "./scene/heracleFx";
import { createAnaFrostFx } from "./scene/anaFrostFx";
import { createGilEaFx } from "./scene/gilEaFx";
import { createEaStrikeFx } from "./scene/eaStrikeFx";
import { createEnkiduFx } from "./scene/enkiduFx";
import { createGobStormFx } from "./scene/gobStormFx";
import { createClashFx } from "./scene/clashFx";
import { createGilMeroFx } from "./scene/gilMeroFx";
import { kingAnchor, setKingGame } from "./scene/worldBosses";
import { isKingUnlocked, unlockKing } from "./auth-save";


/** REVISI v32 (SKILL FIRMAN TAK MUNCUL DI JELAJAH): dulu FX jurus hero hanya dinyalakan bila input skill terbaca di frame
 *  render — padahal engine sudah menghapus input di step yang sama, sehingga E (Rantai Abyss) & R (Grimoire) Firman yang
 *  tak memakai eT/qT tak pernah tampil. Kini FX hero tetap hidup selama ada efek jurus yang sedang berjalan. */
function heroFxLive(g: { firman?: { chains: unknown[]; grim: unknown; swordT: number; jet: unknown; bullets: unknown[]; splashes: unknown[]; slashes?: unknown[]; shadow?: { on: boolean } | null } }) {
  const f = g.firman;
  return !!f && (!!f.shadow?.on || f.chains.length > 0 || !!f.grim || f.swordT > 0 || !!f.jet || f.bullets.length > 0 || f.splashes.length > 0 || (f.slashes?.length ?? 0) > 0);
}

export const game = createGame();
setKingGame(game);
/** Gilgamesh terkunci di roster sampai Lantai 101 dimenangkan. */
function applyLocks() {
  game.heroLocked = game.heroLocked.map((_, i) => i === KING_HERO && !isKingUnlocked());
  // Hanya 3 hero party (dipilih di lobby) yang ikut ke dalam permainan
  game.party = normalizeParty(useHud.getState().party, game.heroLocked);
  if (game.heroLocked[game.active] || !game.party.includes(game.active))
    game.active = game.party[0] ?? 0;
}
let diagnostics: ReturnType<typeof createFrameProbe> | null = null;
export const performanceReport = () => diagnostics?.report() ?? "Belum ada frame.";

const CAM_DIST = 10.5;
const CAM_HEIGHT = 1.5;
const CAM_FOLLOW = 9;
const LOOK_SENS_MOUSE = 0.0026;
const LOOK_SENS_TOUCH = 0.0055;
const PITCH_MIN = 0.06;
const PITCH_MAX = 1.15;
/** How far the sky dims while Anastasya is in her ice form (her ultimate dims it fully). */
const DUSK_ICE_FORM = 0.55;
const DUSK_SPEED = 3;
/** Floating damage numbers: pooled DOM labels, coloured by the element that dealt the hit. */
const NUM_SLOTS = 40;
const NUM_RISE = 1.5;
// Index 4 diubah dari "var(--color-holy)" menjadi merah crimson "var(--color-rupture)" khusus Enuma Elish
const NUM_COLORS = [
  "var(--color-cryo)",
  "var(--color-holy)",
  "var(--color-obsidian)",
  "var(--color-electro)",
  "var(--color-rupture)",
  "var(--color-wind)",
  "var(--foreground)",
  // 7: Ali (Tanah) — cokelat
  "#b9772f",
  // 8: Ghost — hitam (diberi garis tepi terang agar tetap terbaca)
  "#0b0b0f",
  // 9: Rukkhadevata (Dendro) — HIJAU DAUN (lebih kuning-hijau & pekat, beda jelas dari hijau mint elemen Wind)
  "#7ccd2a",
  // 10: Firman (Air) — BIRU AIR
  "#38a6ff",
  // 11: Xbalaque (Pyro) — JINGGA API
  "#ff7a1f",
  // 12: HERO BARU Berserker Heracles (Physical) — HITAM pekat ber-pendar merah darah
  "#0a0406",
];
const _proj = new THREE.Vector3();
/** HP: antialias dimatikan (hemat memori GPU besar, mencegah crash). */
const MOBILE =
  typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
/** Error per lapisan dicatat sekali saja (tidak membanjiri konsol) — game tetap berjalan. */
const guardSeen = new Set<string>();
/** Kamera lobby per arena latar: r = jari-jari orbit, h = tinggi, far = titik pandang di seberang, lookH = tinggi titik pandang. */
const LOBBY_CAM: Record<number, { r: number; h: number; bob: number; far: number; lookH: number }> =
  {
    4: { r: 33, h: 19, bob: 2, far: 30, lookH: 8 }, // Kota Uruk (cadangan)
    5: { r: 26, h: 9, bob: 1.2, far: 34, lookH: 7 }, // Celtic → taman candi hijau Majapahit
    2: { r: 26, h: 10, bob: 1.2, far: 34, lookH: 7 }, // Chinese → Colosseum Qin
    3: { r: 26, h: 9, bob: 1.2, far: 34, lookH: 7 }, // Persian → Istana Persepolis
    6: { r: 26, h: 9, bob: 1.2, far: 34, lookH: 7 }, // Japanese → Kastil Azuchi
    7: { r: 40, h: 4.5, bob: 0.6, far: 60, lookH: 10 }, // Arabian → Oasis malam (langit berbintang)
  };

// ================================================================ REVISI v20: KAMERA SINEMATIK LOBBY (Arena Enkidu)
// 6 sudut pandang bergantian: orbit tinggi · menyusuri tepi arena · jalan prosesi ke Gerbang Ishtar · melintas di depan
// istana & ziggurat Uruk · dari udara (atas) · tepi oasis. Tiap sudut bergerak pelan sendiri; perpindahan dicampur
// 5 detik dengan kurva halus + pegas teredam → tidak ada patahan/"ceket" sama sekali.
const LOB_SHOT = 16,
  LOB_FADE = 5,
  LOB_ORDER = [0, 1, 2, 3, 6, 5, 4] as const;
const lobLay = oasisLayout(PRACTICE_R);
const lobCd = new THREE.Vector2(lobLay.cityX, lobLay.cityZ).normalize();
/** REVISI v38: objek jam dipakai ulang (tanpa alokasi per frame) */
const hourCk = { hour: 0, rain: 0, fog: 0, deep: 0 };
const lobS = { t: 0, init: false, pos: new THREE.Vector3(), look: new THREE.Vector3() };
const _lp = new THREE.Vector3(),
  _ll = new THREE.Vector3(),
  _lp2 = new THREE.Vector3(),
  _ll2 = new THREE.Vector3();
/** Sampel lintasan sungai berdasarkan jarak kumulatif (bukan indeks diskret) agar kamera tidak melompat. */
function riverAtDistance(rv: [number, number, number][], distance: number, out: THREE.Vector3) {
  const end = rv[rv.length - 1]![2];
  const d = Math.max(0, Math.min(end, distance));
  let lo = 0,
    hi = rv.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (rv[mid]![2] <= d) lo = mid;
    else hi = mid;
  }
  const a = rv[lo]!,
    b = rv[hi]!,
    w = (d - a[2]) / Math.max(0.001, b[2] - a[2]);
  return out.set(a[0] + (b[0] - a[0]) * w, 0, a[1] + (b[1] - a[1]) * w);
}
function lobbyShot(i: number, u: number, T: number, pos: THREE.Vector3, look: THREE.Vector3) {
  const R = PRACTICE_R,
    cx = lobCd.x,
    cz = lobCd.y,
    sx = -cz,
    sz = cx;
  if (i === 0) {
    const a = 0.6 + T * 0.03;
    pos.set(Math.sin(a) * 150, 46, Math.cos(a) * 150);
    look.set(0, 4, 0);
  } else if (i === 1) {
    const a = 2 + u * 0.5;
    pos.set(Math.cos(a) * (R + 6), 9, Math.sin(a) * (R + 6));
    look.set(Math.cos(a + 0.38) * R, 5, Math.sin(a + 0.38) * R);
  }
  // REVISI URUK HD v4: dulu titik pandang setinggi 55 m dari kamera 14 m → kamera mendongak ke langit kosong.
  //  Kini memandang lurus ke Gerbang Ishtar & ziggurat (tinggi 24 m) sambil maju menyusuri jalan prosesi.
  else if (i === 2) {
    const d = R + 15 + u * 90;
    pos.set(cx * d + sx * 16, 16, cz * d + sz * 16);
    look.set(cx * lobLay.cityD, 24, cz * lobLay.cityD);
  }
  // REVISI v21: kamera kota kini DI LUAR tembok (dulu menembus tembok → sudut jelek) — melintas pelan di depan Gerbang Ishtar,
  //  prajurit penjaga, istana & ziggurat
  else if (i === 3) {
    const lat = -55 + u * 110,
      d = lobLay.gateD - 70;
    pos.set(cx * d + sx * lat, 26, cz * d + sz * lat);
    look.set(cx * (lobLay.gateD + 60), 30, cz * (lobLay.gateD + 60));
  } else if (i === 6) {
    // REVISI v21: menyusuri Sungai Eufrat — kamera rendah di atas air, memandang ke hilir
    const rv = lobLay.river,
      f = 0.3 + u * 0.12,
      total = rv[rv.length - 1]![2];
    const here = riverAtDistance(rv, total * f, _lp2);
    const ahead = riverAtDistance(rv, total * f + 150, _ll2);
    pos.set(here.x, 11, here.z);
    look.set(ahead.x, 4, ahead.z);
  } else if (i === 4) {
    const p0 = lobLay.ponds[0]!,
      a = p0.a + (u - 0.5) * 0.14;
    pos.set(Math.cos(a) * (R + 3), 7, Math.sin(a) * (R + 3));
    look.set(Math.cos(p0.a) * (p0.d + 30), 3, Math.sin(p0.a) * (p0.d + 30));
  }
  // REVISI URUK HD v4: PANORAMA UDARA — kamera tinggi di belakang arena, menyapu pelan; arena di depan & seluruh
  //  Kota Uruk (tembok bundar, sungai, ladang, istana-ziggurat) terlihat utuh dari atas
  else {
    const lat = -70 + u * 140,
      back = 95;
    pos.set(-cx * back + sx * lat, 235, -cz * back + sz * lat);
    look.set(cx * lobLay.cityD * 0.55, 0, cz * lobLay.cityD * 0.55);
  }
}
function lobbyCamera(dt: number, c: THREE.PerspectiveCamera) {
  lobS.t += Math.min(dt, 0.05);
  const T = lobS.t,
    n = Math.floor(T / LOB_SHOT),
    local = T - n * LOB_SHOT;
  const cur = LOB_ORDER[n % LOB_ORDER.length]!,
    nxt = LOB_ORDER[(n + 1) % LOB_ORDER.length]!;
  lobbyShot(cur, local / LOB_SHOT, T, _lp, _ll);
  const w0 = Math.min(1, Math.max(0, (local - (LOB_SHOT - LOB_FADE)) / LOB_FADE));
  if (w0 > 0) {
    const w = w0 * w0 * w0 * (w0 * (w0 * 6 - 15) + 10); // smootherstep
    lobbyShot(nxt, (local - LOB_SHOT) / LOB_SHOT, T, _lp2, _ll2);
    _lp.lerp(_lp2, w);
    _ll.lerp(_ll2, w);
  }
  if (!lobS.init) {
    lobS.pos.copy(_lp);
    lobS.look.copy(_ll);
    lobS.init = true;
  }
  const k = 1 - Math.exp(-2.2 * Math.min(dt, 0.05));
  lobS.pos.lerp(_lp, k);
  lobS.look.lerp(_ll, k);
  c.position.copy(lobS.pos);
  c.lookAt(lobS.look);
}

function guard(name: string, fn: () => void) {
  try {
    fn();
  } catch (err) {
    if (!guardSeen.has(name)) {
      guardSeen.add(name);
      console.error(`[game] ${name} error — frame dilewati`, err);
    }
  }
}

/** Bila terjadi error React/Three yang tak terduga, tampilkan layar pemulihan, bukan layar putih kosong. */
class CrashGuard extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch(err: unknown) {
    console.error("[game] crash", err);
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    return <RecoverScreen text="Terjadi gangguan grafis." />;
  }
}
/**
 * REVISI v9 (FPS mulus Sedang/Tinggi): penggerak frame sendiri.
 * - Saat bermain: maksimal ~60 fps dengan jarak antar-frame RATA. Layar 120/144 Hz dulu dipaksa menggambar 120×/detik →
 *   GPU HP kepanasan, frame naik-turun (terasa patah-patah) dan audio ikut kresek. Kini digambar tiap k frame layar
 *   (120 Hz → 60 fps stabil, 90 Hz tetap 90, 60 Hz tetap 60) — kualitas grafis tidak diturunkan sama sekali.
 * - REVISI v20: lobby / layar chapter memakai pacing yang sama (±60 fps rata) agar kamera sinematik mulus.
 */
function FrameDriver({ idle }: { idle: boolean }) {
  const advance = useThree((st) => st.advance);
  const setFrameloop = useThree((st) => st.setFrameloop);
  useEffect(() => {
    setFrameloop("never");
    let raf = 0,
      prev = 0,
      lastDraw = 0,
      rafMs = 16.7,
      n = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const gap = prev ? now - prev : 16.7;
      prev = now;
      if (gap > 4 && gap < 50) rafMs += (gap - rafMs) * 0.05; // perkiraan refresh rate layar
      if (document.hidden) return;
      // REVISI v20: lobby & layar chapter kini juga ±60 fps rata (dulu ±15 fps → kamera lobby terasa patah-patah)
      {
        const k = Math.max(1, Math.floor(16.67 / rafMs + 0.1)); // 60 Hz→1, 90 Hz→1, 120 Hz→2, 144 Hz→2
        if (++n % k !== 0) return;
      }
      lastDraw = now;
      advance(now / 1000, true);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [idle, advance, setFrameloop]);
  return null;
}
/** REVISI v60: GRAFIK ULTRA (PC) — mengambil alih penggambaran (prioritas 1, setelah useFrame utama Scene)
 *  dan menggambar lewat pipeline pasca-proses: bayangan dinamis, AO, bloom, color grading. Hanya terpasang di Ultra. */
function UltraRender() {
  const gl = useThree((st) => st.gl);
  const scene = useThree((st) => st.scene);
  const camera = useThree((st) => st.camera);
  // dibuat di effect (bukan useMemo) agar StrictMode tidak membuat salinan ganda yang bocor
  const ultra = useRef<ReturnType<typeof createUltra> | null>(null);
  useEffect(() => {
    const u = createUltra(gl, scene, camera);
    ultra.current = u;
    return () => {
      u.dispose();
      if (ultra.current === u) ultra.current = null;
    };
  }, [gl, scene, camera]);
  useFrame((st, delta) => {
    if (ultra.current) ultra.current.render(st.camera, Math.min(0.1, delta));
    else st.gl.render(st.scene, st.camera);
  }, 1);
  return null;
}
function RecoverScreen({ text }: { text: string }) {
  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-ink/95 p-6 text-center text-foreground">
      <p className="font-display text-lg">{text}</p>
      <p className="text-sm opacity-75">
        Chapter yang sudah TAMAT tetap tersimpan. Tekan tombol di bawah untuk memuat ulang game.
      </p>
      <button
        type="button"
        className="rounded-full border border-white/30 bg-white/10 px-6 py-2 font-display"
        onClick={() => window.location.reload()}
      >
        Muat Ulang
      </button>
    </div>
  );
}

/** Mulai dari lantai `targetWave`. REVISI: `chapterEnd` > 0 = mode chapter (berhenti "TAMAT" setelah lantai itu). */
export function begin(targetWave = 1, chapterEnd = 0) {
  initAudio();
  startGame(game);
  applyLocks();
  game.chapterEnd = chapterEnd;
  if (targetWave > 1) {
    game.wave = targetWave;
    // Lanjut dari lantai tersimpan: cuaca ikut jumlah World Boss yang sudah dilewati
    // (mis. lantai 21-30 = Malam Aurora), tidak kembali ke siang.
    game.worldKills = Math.max(game.worldKills, Math.floor((Math.min(targetWave, 61) - 1) / 10));
    // REVISI chapter: Ascension sama seperti bila semua boss sebelumnya sudah dikalahkan
    game.bossKills = Math.max(game.bossKills, bossesBefore(targetWave));
    game.maxHp = BASE_HP * ascension(game.bossKills).maxHpMul;
    game.hp = game.maxHp;
  }
  cam.yaw = 0;
  cam.pitch = 0.38;
  cam.zoom = 1;
  useHud.setState({ phase: "playing" });
}

export function beginWorldBoss(stage: number) {
  initAudio();
  if (!startWorldBossTest(game, stage)) return;
  applyLocks();
  held.mouse = held.key = held.touch = false;
  keys.clear();
  joy.x = joy.y = 0;
  Object.assign(input, {
    mx: 0,
    my: 0,
    attack: false,
    skill: false,
    skill2: false,
    burst: false,
    dash: false,
    switchTo: -1,
  });
  cam.yaw = 0;
  cam.pitch = 0.38;
  cam.zoom = 1.55;
  syncHud();
}

/** ARENA LATIHAN (bukan story): masuk arena oasis — Enkidu sebagai samsak atau lawan duel. */
export function beginPractice(mode: "dummy" | "duel" = "dummy") {
  initAudio();
  startPractice(game, mode);
  applyLocks();
  held.mouse = held.key = held.touch = false;
  keys.clear();
  joy.x = joy.y = 0;
  Object.assign(input, {
    mx: 0,
    my: 0,
    attack: false,
    skill: false,
    skill2: false,
    burst: false,
    dash: false,
    switchTo: -1,
  });
  cam.yaw = 0;
  cam.pitch = 0.38;
  cam.zoom = 1.3;
  useHud.setState({ phase: "playing" });
  syncHud();
}
export function practiceMode(mode: "dummy" | "duel") {
  setPracticeMode(game, mode);
  syncHud();
}
export function practiceReset() {
  resetPracticeMeter(game);
  syncHud();
}
/** REVISI Boss Training Panel (Gym Mode Enkidu) */
export function practiceAI(ai: PracticeAI) {
  setPracticeAI(game, ai);
  syncHud();
}
export function practiceTele(on: boolean) {
  setPracticeTele(game, on);
  syncHud();
}
export function practiceBossReset() {
  practiceResetBoss(game);
  syncHud();
}
export function practiceSkill(n: number) {
  practiceCast(game, n);
  syncHud();
}
/** REVISI Gym: panggil tantangan adu kekuatan Enkidu / tekan tombol khusus adu kekuatan */
export function practiceClashStart() {
  practiceClash(game);
  syncHud();
}
export function practiceClashButton() {
  practiceClashPress(game);
  syncHud();
}
/** REVISI MODE AI: Gilgamesh (AI) vs Enkidu (AI) */
export function practiceAuto(on: boolean) {
  setPracticeAuto(game, on);
  syncHud();
}
/** REVISI JELAJAH URUK: jalan-jalan bebas dari arena oasis ke Kerajaan Uruk (tanpa pertarungan). */
export function practiceExplore(on: boolean) {
  setPracticeExplore(game, on);
  cam.zoom = on ? 1.05 : 1.3;
  cam.pitch = on ? 0.3 : 0.38;
  syncHud();
}
/** REVISI v26: tombol aksi kota Uruk (quest kerja, beli rumah, tidur, duduk santai, curi) */
export function practiceCivic(id: string) {
  practiceCivicAct(game, id);
  syncHud();
}
/** REVISI v39: Jelajah Uruk — lompat waktu ke jam pilihan pemain */
export function practiceTime(hour: number) {
  practiceTimeSkip(game, hour);
  syncHud();
}
export function beginExplore() {
  beginPractice("dummy");
  practiceExplore(true);
}
/** Keluar dari arena latihan tanpa menyentuh simpanan story. */
export function leavePractice() {
  setPracticeExplore(game, false);
  game.practice = null;
  game.enemies = [];
  game.tele = [];
  game.bfx = [];
  game.timed = [];
  game.phase = "menu";
  useHud.setState({ phase: "menu", practice: null, paused: false });
}

function syncHud() {
  const g = game;
  const boss = g.enemies.find((e) => e.kind === 2 && !e.dead);
  const arena = worldArena(g.wave);
  const envLabel =
    (arena >= 0 ? ARENA_NAMES[arena] : WEATHER_NAMES[weatherIndex(g.worldKills)]) ?? "";
  useHud.setState({
    phase: g.phase,
    hp: g.hp,
    maxHp: g.maxHp,
    wave: g.wave,
    left: g.enemies.length,
    kills: g.kills,
    active: g.active,
    heroes: g.heroes.map((h) => ({
      rCd: h.rCd,
      tCd: h.tCd ?? 0,
      fCd: h.fCd ?? 0,
      eCd: h.eCd,
      qCd: h.qCd,
      eT: h.eT,
      qT: h.qT,
    })),
    switchCd: g.switchCd,
    loversOn: loversReady(g),
    loversCd: g.loversCd,
    loversActive: !!g.lovers,
    // REVISI v38: wujud bayangan Firman
    shadowOn: g.active === 9 && !!g.firman.shadow?.on,
    shadowReady: shadowReady(g),
    shadowCd: g.firman.shadow?.cd ?? 0,
    shadowAir: !!g.firman.shadow?.air,
    shadowMist: g.firman.shadow?.odT ?? 0,
    shadowCCd: g.firman.shadow?.cCd ?? 0,
    gameHour: g.hour ?? -1,
    dashCd: g.p.dashCd,
    boss: boss
      ? {
          hp: boss.hp,
          max: boss.maxHp,
          name:
            boss.boss === KING_BOSS
              ? KING.title
              : boss.eliteMini
                ? `ELIT · ${MINI_BOSSES[boss.mini ?? 0]?.name ?? ""}`
                : bossName(game.wave, boss.boss),
          lives: boss.lives,
          maxLives: boss.maxLives,
          stagger: boss.stagger,
          maxStagger: boss.maxStagger,
          staggerT: boss.staggerT,
        }
      : null,
    stacks: g.bossKills,
    banner: g.banner.t > 0 ? g.banner.text : "",
    covenant: g.orbsT,
    shield: g.shield,
    shieldMax: g.shieldMax,
    taunt: g.taunt?.t ?? 0,
    ghostW: g.ghostW,
    arthurSeals: g.arthurSeals ?? 0,
    akasha: g.rukkha.akasha ? Math.max(0, g.rukkha.akasha.dur - g.rukkha.akasha.t) : 0,
    sanctuary: g.rukkha.link?.t ?? 0,
    // REVISI: sisa mode Pedang Hitam Firman (tombol skill terkunci rantai) & Aura Api Xbalaque
    firmanSword: g.firman.swordT,
    gilEaKey: !!g.gilEaKey,
    gilEaEnergy: g.gilEaEnergy ?? 0,
    practice: practiceStats(g),
    xbalAura: g.xbal.auraT,
    hercRevives: Math.max(0, g.herc.lives - 1),
    hercRage: g.herc.rageT,
    hercGuard: !!g.herc.guard && g.herc.guard.ct < 0,
    hercRes: g.herc.res
      .map((v, z) => (v > 0 ? `${ZONE_NAME_SHORT[z] ?? ""} ${Math.round(v * 100)}%` : ""))
      .filter(Boolean)
      .join(" · "),
    pegasus: g.peg?.t ?? 0,
    plunge: g.plunge !== null,
    envLabel,
    bossTest: g.bossTest,
    reactions: g.reactions.map((r) => ({ ...r })),
    blessing: !!boss,
    bossAttack:
      boss && boss.wind > 0 && boss.attack >= 0
        ? boss.boss >= 3
          ? (WORLD_ATTACKS[boss.boss - 3]?.[boss.attack] ?? "")
          : boss.mini !== undefined
            ? (MINI_BOSSES[boss.mini]?.skills[boss.attack] ?? "")
            : ""
        : "",
    bossWarn: g.king && g.king.warnT > 0 ? g.king.warn : "",
    bossLine:
      g.king?.line && g.king.line.t > 0 ? { text: g.king.line.text, sub: g.king.line.sub } : null,
    locked: [...g.heroLocked],
    // Di lobby, party milik pilihan pemain (store) — jangan ditimpa party game lama (penyebab pilih hero "macet")
    party: g.phase !== "menu" && g.party.length ? [...g.party] : useHud.getState().party,
    kingWin: g.unlockHero === KING_HERO,
  });
}

function Scene({
  onReady,
  numsEl,
}: {
  onReady: () => void;
  numsEl: RefObject<HTMLDivElement | null>;
}) {
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const probe = useMemo(() => createFrameProbe(gl), [gl]);
  const world = useMemo(createWorld, []);
  const ents = useMemo(createEntities, []);
  const kingFx = useMemo(createKingFx, []);
  const bossFx = useMemo(createBossFx, []);
  const regionFx = useMemo(createRegionFx, []);
  const dendroFx = useMemo(createDendroFx, []);
  // REVISI: efek air Firman sebelumnya TIDAK pernah dipasang ke scene (skill Firman tak terlihat) — sekarang dirender
  const hydroFx = useMemo(createHydroFx, []);
  const shadowFx = useMemo(createShadowFx, []);
  const pyroFx = useMemo(createPyroFx, []);
  const heracleFx = useMemo(createHeracleFx, []);
  // REVISI Anastasya R: ARENA BEKU off-field 10 dtk
  const anaFrostFx = useMemo(createAnaFrostFx, []);
  // REVISI Gilgamesh playable: Enuma Elish dengan sinematik setara World Boss Gilgamesh
  const gilEaFx = useMemo(createGilEaFx, []);
  const eaStrikeFx = useMemo(createEaStrikeFx, []);
  const enkiduFx = useMemo(createEnkiduFx, []);
  const gobStormFx = useMemo(createGobStormFx, []);
  const clashFx = useMemo(createClashFx, []);
  const gilMeroFx = useMemo(createGilMeroFx, []);
  const tgt = useRef(new THREE.Vector3(0, CAM_HEIGHT, 0));
  /** 0..1 bobot kamera sinematik Enuma Elish boss. */
  const cine = useRef(0);
  // REVISI LOBBY v2: arena latar lobby yang sedang tampil + jadwal tirai pergantian latar
  const lobbyScene = useRef(useLobby.getState().scene);
  const lobbySwapAt = useRef(0);
  const lobbyOpenAt = useRef(0);
  const xcam = useRef(0);
  /** REVISI v38: kamera Azure Atomic (mundur jauh agar kubah & ledakan seluas Uruk terlihat utuh) */
  const shCam = useRef(0);
  const shYaw = useRef<number | null>(null);
  const shRoll = useRef(0); // REVISI v57: Dutch tilt saat ledakan
  const shWarm = useRef(false);
  const shPos = useMemo(() => new THREE.Vector3(), []);
  const shLook = useMemo(() => new THREE.Vector3(), []);
  // REVISI v22: kamera MULUS — dt diratakan (HP sering memberi jarak frame tak rata → sorot "ceket-ceket") &
  // sudut putar kamera dihaluskan (geser jari langsung memutar kamera secara patah).
  const camDt = useRef(1 / 60);
  const camAng = useRef({ yaw: 0, pitch: 0, init: false });
  /** REVISI: Enuma Elish Gilgamesh terbang lebih tinggi — kamera mundur agar Gilgamesh & ledakan terlihat utuh. */
  const gcam = useRef(0);
  const rideCine = useRef(0);
  const pierroCam = useRef(0);
  const pierroLook = useMemo(() => new THREE.Vector3(), []);
  const cineLook = useMemo(() => new THREE.Vector3(), []);
  const clashWant = useMemo(() => new THREE.Vector3(), []);
  const exCam = useRef(0);
  const clashCam = useRef(0);
  /** REVISI v3: kamera adu kekuatan bisa DIPUTAR — sudut yaw/pitch kamera saat adu dimulai (acuan orbit) */
  const clashYaw0 = useRef<number | null>(null);
  const clashPitch0 = useRef(0.38);
  const clashLook = useMemo(() => new THREE.Vector3(), []);
  // REVISI v21: kamera sinematik ulti Enkidu (Enuma Elish rantai) — mundur & menengadah agar jalur tinggi tetap terlihat
  const enkCam = useRef(0);
  const enkLook = useMemo(() => new THREE.Vector3(), []);
  const enkTmp = useMemo(() => new THREE.Vector3(), []);
  const exLook = useMemo(() => new THREE.Vector3(), []);
  const hudT = useRef(0);
  const frames = useRef(0);
  const dark = useRef(0);
  /** Detik tanpa aksi tempur selama Jelajah Uruk (efek tempur dilewati setelah tenang). */
  const exploreQuiet = useRef(0);
  const exploreActed = useRef(false);
  const ambFrame = useRef(0);
  const sitCam = useRef<{ zoom: number; pitch: number } | null>(null);
  const sleptSeen = useRef(0);

  useEffect(() => {
    diagnostics = probe;
    probe.resize();
    window.addEventListener("resize", probe.resize);
    const unsubQ = useSettings.subscribe((st, prev) => {
      if (st.quality !== prev.quality) probe.resize();
    });
    world.root.name = "world";
    ents.root.name = "entities";
    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>)["__render"] = {
        report: probe.report,
        stats: () => ({
          ...probe.latest,
          calls: gl.info.render.calls,
          triangles: gl.info.render.triangles,
          ratio: gl.getPixelRatio(),
        }),
        sweep: () => probe.sweep(scene, camera),
      };
    }
    scene.fog = world.fog;
    return () => {
      scene.fog = null;
      unsubQ();
      window.removeEventListener("resize", probe.resize);
    };
  }, [scene, world, ents, gl, camera, probe]);

  useFrame((st, delta) => {
    const frameStart = performance.now();
    const dt = Math.min(delta, 0.05);
    const t = st.clock.elapsedTime;

    // 1. input
    let mx = joy.x;
    let my = joy.y;
    if (keys.has("KeyD") || keys.has("ArrowRight")) mx += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) mx -= 1;
    if (keys.has("KeyW") || keys.has("ArrowUp")) my += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) my -= 1;
    input.mx = mx;
    input.my = my;
    input.camYaw = cam.yaw;
    input.attack = held.mouse || held.key || held.touch;
    // REVISI v38: terbang naik (X) / turun (Z) — pasif wujud bayangan Firman di Uruk
    input.flyUp = keys.has("KeyX") || held.flyUp;
    input.flyDown = keys.has("KeyZ") || held.flyDown;
    // REVISI v38: jam game untuk gerbang wujud bayangan (17.00–05.00) = jam langit Arena Enkidu / kota Uruk
    {
      const ws = useSettings.getState();
      game.hour =
        game.explore || worldArena(game.wave) === 7
          ? oasisClock(ws.oasisTime, Date.now(), false, false, hourCk, civicView.hour).hour
          : -1;
    }
    if (game.phase === "menu" && !useHud.getState().paused) cam.yaw += dt * 0.06;

    // 2. simulation
    const was = game.phase;
    guard("step", () => step(game, input, dt));

    // 3. audio
    for (const s of game.sfx) play(s);
    game.sfx.length = 0;
    const isPaused = useHud.getState().paused;
    if (game.phase === "playing" && !isPaused) {
      const hasWorldBoss = game.enemies.some((e) => e.kind === 2 && e.boss >= 3 && !e.dead);
      // ARENA LATIHAN: ambien gurun (zona Persia); drum tempur hanya saat duel
      updateChapterBgm(
        game.practice ? 55 : game.wave,
        hasWorldBoss && game.practice?.mode !== "dummy",
      );
    } else {
      stopGameplayMusic(0.6);
    }

    // 4. camera
    const p = game.p;
    const worldBoss = game.enemies.find((e) => e.kind === 2 && e.boss >= 3 && !e.dead);
    const bossDistance = worldBoss ? Math.hypot(worldBoss.x - p.x, worldBoss.z - p.z) : 30;
    const bossFraming = worldBoss ? Math.max(0, 1 - bossDistance / 32) : 0;
    camDt.current += (Math.min(dt, 0.1) - camDt.current) * 0.25;
    const cdt = camDt.current;
    const k = 1 - Math.exp(-CAM_FOLLOW * cdt);
    const ca = camAng.current;
    if (!ca.init || game.phase !== "playing") {
      ca.yaw = cam.yaw;
      ca.pitch = cam.pitch;
      ca.init = true;
    } else {
      const ka = 1 - Math.exp(-22 * cdt);
      let dy = cam.yaw - ca.yaw;
      dy -= Math.round(dy / (Math.PI * 2)) * Math.PI * 2;
      ca.yaw += dy * ka;
      ca.pitch += (cam.pitch - ca.pitch) * ka;
    }
    // REVISI v28: pindah ruang (masuk/keluar rumah) → kamera langsung lompat, tidak terbang melintasi gurun
    if (game.explore && Math.hypot(p.x - tgt.current.x, p.z - tgt.current.z) > 60) {
      tgt.current.x = p.x;
      tgt.current.y = p.y + CAM_HEIGHT;
      tgt.current.z = p.z;
    }
    const homeIn = game.explore ? homeAt(p.x, p.z) : null;
    tgt.current.x += (p.x - tgt.current.x) * k;
    // HERO BARU Xbalaque: saat ulti meteor kamera ikut naik cepat ke luar angkasa & mundur supaya meteor raksasa terlihat utuh
    const xbalSky = game.active === 10 && !!game.xbal.meteor;
    xcam.current += ((xbalSky ? 1 : 0) - xcam.current) * (1 - Math.exp(-3 * dt));
    const gilSky = game.active === 4 && !!game.ea;
    gcam.current += ((gilSky ? 1 : 0) - gcam.current) * (1 - Math.exp(-2.5 * dt));
    // REVISI: saat Enuma Elish kamera IKUT Gilgamesh naik & turun (target = tinggi tubuhnya), sedikit mundur agar Ea & hempasan terlihat
    tgt.current.y +=
      (p.y * (1 - 0.1 * gcam.current) +
        CAM_HEIGHT +
        (game.active === HERC_HERO ? 0.55 : 0) +
        bossFraming * 2.5 -
        tgt.current.y) *
      (xbalSky ? 1 - Math.exp(-14 * dt) : gilSky ? 1 - Math.exp(-9 * dt) : k);
    tgt.current.z += (p.z - tgt.current.z) * k;
    const c = st.camera as THREE.PerspectiveCamera;
    // REVISI v20: game WAJIB landscape → pengali jarak kamera mode tegak dihapus
    const dist =
      CAM_DIST *
      Math.max(cam.zoom, worldBoss ? 1.65 : 1) *
      (1 + xcam.current * 1.1) *
      (1 + gcam.current * 0.85) *
      // Heracles 1,45× lebih tinggi: kamera sedikit mundur agar tubuh & senjatanya tetap utuh di layar
      (game.active === HERC_HERO ? 1.14 : 1) *
      // REVISI v28: di dalam rumah kamera lebih dekat agar ruangan terasa lega & tidak menembus dinding
      (homeIn ? 0.62 : 1) *
      // REVISI v44: zoom cubit 2 jari / roda mouse — dekatkan kamera untuk melihat karakter & NPC dari dekat
      cam.pinch;
    const cp = Math.cos(ca.pitch);
    const sh = game.shake * 0.35;
    c.position.set(
      tgt.current.x + Math.sin(ca.yaw) * cp * dist + (Math.random() - 0.5) * sh,
      Math.max(tgt.current.y + Math.sin(ca.pitch) * dist + (Math.random() - 0.5) * sh, 0.4),
      tgt.current.z + Math.cos(ca.yaw) * cp * dist + (Math.random() - 0.5) * sh,
    );
    c.lookAt(tgt.current);
    if (homeIn) {
      // REVISI v28: kamera dijepit di dalam dinding & di bawah plafon rumah
      const m = 0.4;
      c.position.x = Math.min(
        homeIn.x + homeIn.hx - m,
        Math.max(homeIn.x - homeIn.hx + m, c.position.x),
      );
      c.position.z = Math.min(
        homeIn.z + homeIn.hz - m,
        Math.max(homeIn.z - homeIn.hz + m, c.position.z),
      );
      c.position.y = Math.min(HOME_Y + homeIn.h - 0.35, Math.max(HOME_Y + 0.6, c.position.y));
      c.lookAt(tgt.current);
    }
    // Lobby: kamera sinematik mengitari arena latar perlahan. REVISI LOBBY v2: latar berganti mengikuti budaya
    // lagu tema (Celtic → taman candi hijau Majapahit, Arabian → oasis malam, Chinese → Colosseum Qin, Japanese → Kastil Azuchi,
    // Persian → Istana Persepolis). Pergantian latar ditutup tirai gelap singkat agar pembangunan arena tak terlihat.
    if (game.phase === "menu" && !useHud.getState().paused) {
      const lb = useLobby.getState();
      if (lb.scene !== lobbyScene.current) {
        if (!lb.curtain) {
          useLobby.setState({ curtain: true });
          lobbySwapAt.current = t + 0.6;
        } else if (t >= lobbySwapAt.current) {
          lobbyScene.current = lb.scene;
          lobbyOpenAt.current = t + 0.45;
        }
      } else if (lb.curtain && t >= lobbyOpenAt.current) useLobby.setState({ curtain: false });
      if (lobbyScene.current === 7) lobbyCamera(cdt, c);
      else {
        const lc = LOBBY_CAM[lobbyScene.current] ?? LOBBY_CAM[4]!;
        const ly = cam.yaw;
        c.position.set(
          Math.sin(ly) * lc.r,
          lc.h + Math.sin(t * 0.15) * lc.bob,
          Math.cos(ly) * lc.r,
        );
        c.lookAt(-Math.sin(ly) * lc.far, lc.lookH, -Math.cos(ly) * lc.far);
      }
    } else lobS.init = false;
    // REVISI v55 — I Am... Obsidian Blue Atomic: dari bawah ke Firman → atas-samping barier (ditahan sampai ledakan selesai)
    {
      const at = game.active === SHADOW_HERO && game.phase === "playing" ? game.firman.shadow?.atomic : null;
      // REVISI v50: kembali ke Shadow lebih pelan & lembut (2,4 → 1,5) — awan jamur memudar bersamaan
      // REVISI v53: masuk ke kamera ulti lebih lembut (1,8 → 1,25) → transisi saat barier mulai keluar tidak tersentak
      shCam.current += ((at ? 1 : 0) - shCam.current) * (1 - Math.exp(-(at ? 1.25 : 1.5) * dt));
      const moonOn = game.phase === "playing" && game.active === SHADOW_HERO && !!game.firman.shadow?.on;
      shadowSky.k += ((moonOn ? 1 : 0) - shadowSky.k) * (1 - Math.exp(-(moonOn ? 1.4 : 2.2) * dt));
      const SQ = FIRMAN_SHADOW.ult;
      // langit gelap sesaat sebelum meledak, kilat biru saat meledak
      const darkK = at ? (at.t < SQ.dome ? Math.min(1, at.t / SQ.dome) ** 1.5 : Math.max(0, 1 - (at.t - SQ.dome) / 0.5) * 0.6) : 0;
      shadowSky.ult = shCam.current;
      shadowSky.dark += (darkK - shadowSky.dark) * (1 - Math.exp(-6 * dt));
      shadowSky.flash = at && at.t >= SQ.dome ? Math.max(0, 1 - (at.t - SQ.dome) / 1.8) : 0; // REVISI v58: kilat tetap ±1,8 dtk
      if (shCam.current > 0.002) {
        const w = shCam.current * shCam.current * (3 - 2 * shCam.current);
        // (REVISI v51 mengganti sudut atas v50 di bawah dengan kamera sinematik rendah — lihat blok posisi kamera)
        // REVISI v50 — KAMERA ULTI DARI ATAS (dulu rendah & menengadah dari bawah):
        //  (1) pelepasan barier: sudut atas ±40° dekat Shadow, (2) ±1,2 dtk sebelum DUAR mundur & NAIK mulus ke ±600 m
        //  di atas tanah menunduk ±38° → kubah barier, awan jamur (±500 m) & gelombang kejut terlihat utuh,
        //  (3) posisi kamera DIKUNCI di dalam peta (r ≤ 860 m) & arah pandang selalu ke dalam peta → tidak pernah
        //  melihat tepi dunia, (4) saat skill selesai pose terakhir DIBEKUKAN lalu kamera meluncur mulus kembali
        //  ke Shadow (dulu titik pandang & jarak melompat seketika = "ceket").
        if (at) {
          const sm = (a0: number, a1: number, v: number) => {
            const k = Math.min(1, Math.max(0, (v - a0) / (a1 - a0)));
            return k * k * (3 - 2 * k);
          };
          const ax = at.x,
            az = at.z,
            gy0 = Math.max(0, Math.min(at.y, 40));
          const mix = (a0: number, a1: number, k: number) => a0 + (a1 - a0) * k;
          // arah kamera: arah pandang pemain, dibelokkan supaya kamera berada di sisi TEPI peta & menatap ke pusat
          let yaw = ca.yaw;
          const rc = Math.hypot(ax, az);
          // REVISI v52: di dalam Uruk kamera tidak lagi dibelokkan ke tepi peta (tetap di dalam kota)
          if (rc > 120 && Math.hypot(ax - URUK_CX, az - URUK_CZ) >= URUK_WALL_R) {
            const out = Math.atan2(ax, az); // arah keluar dari pusat peta
            let dy = out - yaw;
            dy = Math.atan2(Math.sin(dy), Math.cos(dy));
            const pull = Math.min(1, (rc - 120) / 380) * 0.85;
            yaw += dy * pull;
          }
          if (shYaw.current == null) shYaw.current = yaw;
          let dyw = yaw - shYaw.current;
          dyw = Math.atan2(Math.sin(dyw), Math.cos(dyw));
          // REVISI v56: setelah barier pecah arah kamera DIKUNCI (tidak ikut geser/putar) → stabil
          if (at.t < SQ.dome) shYaw.current += dyw * (1 - Math.exp(-2 * dt));
          // REVISI v55 — KAMERA 2 BABAK v56 (babak "menunduk dari atas" v54 DIHAPUS — terlalu tinggi):
          //  (1) 0–1,1 dtk: dekat & RENDAH di kaki Firman, menyorot dari bawah ke tubuh Firman saat barier mulai keluar,
          //  (2) melengkung mulus ke ATAS-SAMPING barier (±300 m, ±220 m tinggi) menatap kubah, lalu POSE INI DITAHAN
          //      sampai barier pecah & ledakan selesai → kamera tidak naik lagi, tidak mendongak, gurun luar tak tersorot.
          //      Saat DUAR kamera mundur halus ±30% lalu DIAM (tanpa guncang/putar) agar kolom ledakan utuh terlihat.
          const R = SQ.r;
          const sy = Math.max(gy0, at.y) + 1.6;
          const toSide = sm(1.1, SQ.dome - 0.25, at.t), // babak 1 → 2
            boomK = sm(SQ.dome, SQ.dome + 1.2, at.t); // REVISI v56: mundur sedikit lebih jauh saat ledakan, mulus
          const orbit = Math.min(at.t, SQ.dome) * 0.05 - 0.1; // REVISI v56: putaran berhenti saat meledak
          // jarak horizontal & tinggi (interpolasi kutub → kamera melengkung mulus, tidak memotong lurus)
          // REVISI v57 — SOROT "I AM ATOMIC": saat barier pecah kamera MUNDUR ke ±2 R & NAIK ke ±1,05 R menunduk
          //  → kota, kaki kolom, bibir asap hitam & 2–3 cincin radiasi di separuh bawah layar, kolom menjulang keluar atas
          const Lw = mix(mix(6.5, R * 0.84, toSide), R * 1.95, boomK);
          let H = mix(mix(sy - 1.1, gy0 + R * 0.6, toSide), gy0 + R * 1.05, boomK);
          let px = ax + Math.sin(shYaw.current + orbit) * Lw,
            pz = az + Math.cos(shYaw.current + orbit) * Lw;
          const rp = Math.hypot(px, pz),
            RMAX = 860;
          if (rp > RMAX) {
            px *= RMAX / rp;
            pz *= RMAX / rp;
          }
          // babak 1 di dalam kota: jangan menembus tanah/tembok; babak 2 sudah jauh di atas atap
          const gnd = Math.max(gy0, urukGroundY(px, pz));
          H = Math.max(H, gnd + mix(0.35, 6, toSide));
          // REVISI v56: TANPA guncangan — kamera diam stabil saat ledakan
          shPos.set(px, H, pz);
          // titik pandang: tubuh Firman (dari bawah) → tengah kubah barier (DITAHAN sampai akhir ledakan)
          const lookY = mix(mix(sy + 1.2, gy0 + R * 0.3, toSide), gy0 + R * 0.4, boomK);
          shLook.set(ax, lookY, az);
        } else shYaw.current = null;
        c.position.lerp(shPos, w);
        cineLook.copy(tgt.current).lerp(shLook, w);
        c.lookAt(cineLook);
        // REVISI v57: DUTCH TILT ±13° masuk mulus saat ledakan, kembali tepat ke 0 saat ulti selesai (tanpa guncang)
        const rollT = at && at.t >= SQ.dome ? (13 * Math.PI) / 180 : 0;
        shRoll.current += (rollT - shRoll.current) * (1 - Math.exp(-(at ? 2.6 : 3.2) * dt));
        c.rotateZ(shRoll.current * w);
      } else shRoll.current = 0;
    }
    // 4b. Enuma Elish (boss Gilgamesh): kamera TIDAK dikunci ke Gilgamesh. Arah kamera tetap dikendalikan pemain
    // (geser/putar seperti biasa) agar mudah mencari zona aman; kamera mundur, naik JAUH LEBIH TINGGI dan
    // pandangan diangkat ke arah Gilgamesh di langit supaya terlihat jelas saat mengangkat Ea.
    const ken = game.king?.enuma;
    const kingE = ken
      ? game.enemies.find((e) => e.kind === 2 && e.boss === KING_BOSS && !e.dead)
      : undefined;
    cine.current +=
      ((ken && kingE ? 1 : 0) - cine.current) * (1 - Math.exp(-(ken ? 2.2 : 3.5) * dt));
    if (cine.current > 0.002) {
      const w = cine.current * cine.current * (3 - 2 * cine.current);
      const boom =
        ken && ken.t >= KING.enuma.charge ? 1 - Math.min(1, (ken.t - KING.enuma.charge) / 0.9) : 0;
      const far = dist * (1 + 0.85 * w),
        pitch = cam.pitch + 0.32 * w,
        cpp = Math.cos(pitch);
      const jit = (game.shake * 0.5 + boom * 0.8) * w;
      c.position.set(
        tgt.current.x + Math.sin(cam.yaw) * cpp * far + (Math.random() - 0.5) * jit,
        Math.max(tgt.current.y + Math.sin(pitch) * far + 5 * w + (Math.random() - 0.5) * jit, 0.4),
        tgt.current.z + Math.cos(cam.yaw) * cpp * far + (Math.random() - 0.5) * jit,
      );
      // Titik pandang naik ke arah tubuh Gilgamesh (posisi dunia dari rig), sedikit bergeser ke arahnya
      const gx = kingE && kingAnchor.ok ? kingAnchor.chest.x : tgt.current.x;
      const gy = kingE && kingAnchor.ok ? kingAnchor.chest.y : tgt.current.y + KING.enuma.rise;
      const gz = kingE && kingAnchor.ok ? kingAnchor.chest.z : tgt.current.z;
      cineLook.set(
        tgt.current.x + (gx - tgt.current.x) * 0.3 * w,
        tgt.current.y + (gy - tgt.current.y) * 0.55 * w,
        tgt.current.z + (gz - tgt.current.z) * 0.3 * w,
      );
      c.lookAt(cineLook);
    }
    // 4c. Gilgamesh Fase 2 (Vimana tinggi di langit) & skill Ea Fase 3: kamera mundur dan naik sedikit, pandangan
    // diangkat ke arah Gilgamesh agar terlihat megah — arah kamera tetap dikendalikan pemain.
    const kg = game.king;
    const kingNow =
      kg && !ken
        ? game.enemies.find((e) => e.kind === 2 && e.boss === KING_BOSS && !e.dead)
        : undefined;
    const wantRide =
      kingNow && kg
        ? kg.cine
          ? 1
          : kg.riding && kg.vimana
            ? 1
            : kg.sk && kg.sk.kind >= 10
              ? 0.7
              : 0
        : 0;
    rideCine.current += (wantRide - rideCine.current) * (1 - Math.exp(-2.2 * dt));
    if (rideCine.current > 0.002 && cine.current < 0.5) {
      const r0 = rideCine.current,
        w = r0 * r0 * (3 - 2 * r0) * (1 - cine.current * 2);
      const far = dist * (1 + 0.5 * w),
        pitch = cam.pitch - 0.12 * w,
        cpp = Math.cos(pitch);
      const sh2 = game.shake * 0.35;
      c.position.set(
        tgt.current.x + Math.sin(cam.yaw) * cpp * far + (Math.random() - 0.5) * sh2,
        Math.max(
          tgt.current.y + Math.sin(pitch) * far + 1.5 * w + (Math.random() - 0.5) * sh2,
          0.4,
        ),
        tgt.current.z + Math.cos(cam.yaw) * cpp * far + (Math.random() - 0.5) * sh2,
      );
      // Saat naik Vimana: arahkan pandangan ke kapal (posisi dunia Vimana); saat skill Ea: ke dada Gilgamesh
      const vm = kg && kg.riding ? kg.vimana : null;
      const gx = vm ? vm.x : kingNow && kingAnchor.ok ? kingAnchor.chest.x : tgt.current.x;
      const gy = vm ? vm.y : kingNow && kingAnchor.ok ? kingAnchor.chest.y : tgt.current.y;
      const gz = vm ? vm.z : kingNow && kingAnchor.ok ? kingAnchor.chest.z : tgt.current.z;
      cineLook.set(
        tgt.current.x + (gx - tgt.current.x) * 0.22 * w,
        tgt.current.y + (gy - tgt.current.y) * 0.7 * w,
        tgt.current.z + (gz - tgt.current.z) * 0.22 * w,
      );
      c.lookAt(cineLook);
    }
    // 4d. Ulti Pierro (Pilar Mata Fatui): kamera mundur & mendongak ke portal raksasa di langit — portal terlihat
    // terbuka DULU, baru pilar keluar & menghujam. Arah kamera tetap dikendalikan pemain.
    let fat: (typeof game.fx)[number] | undefined;
    for (const f of game.fx) if (f.kind === FX.FATUI && f.t < (f.v || 1) + 0.5) fat = f;
    if (fat) pierroLook.set(fat.x, 20 + (fat.r - 1) * 12, fat.z);
    pierroCam.current +=
      ((fat ? 1 : 0) - pierroCam.current) * (1 - Math.exp(-(fat ? 3 : 1.6) * dt));
    if (pierroCam.current > 0.002 && cine.current < 0.5 && rideCine.current < 0.5) {
      const r0 = pierroCam.current,
        w = r0 * r0 * (3 - 2 * r0);
      const far = dist * (1 + 0.9 * w),
        pitch = cam.pitch - 0.2 * w,
        cpp = Math.cos(pitch);
      const sh3 = game.shake * 0.35;
      c.position.set(
        tgt.current.x + Math.sin(cam.yaw) * cpp * far + (Math.random() - 0.5) * sh3,
        Math.max(
          tgt.current.y + Math.sin(pitch) * far + 0.5 * w + (Math.random() - 0.5) * sh3,
          0.4,
        ),
        tgt.current.z + Math.cos(cam.yaw) * cpp * far + (Math.random() - 0.5) * sh3,
      );
      cineLook.set(
        tgt.current.x + (pierroLook.x - tgt.current.x) * 0.4 * w,
        tgt.current.y + (pierroLook.y * 0.66 - tgt.current.y) * w,
        tgt.current.z + (pierroLook.z - tgt.current.z) * 0.4 * w,
      );
      c.lookAt(cineLook);
    }
    // 4e. Excalibur Arthur: kamera mundur & naik agar pancaran cahaya dan ledakan di ujungnya terlihat utuh
    // (ledakan selalu jauh di depan, jadi tidak menutupi pandangan). Arah kamera tetap dikendalikan pemain.
    let exF: (typeof game.fx)[number] | undefined, exB: (typeof game.fx)[number] | undefined;
    for (const f of game.fx) {
      if (f.kind === FX.EXCALIBEAM) exF = f;
      else if (f.kind === FX.EXBLAST && f.t < f.dur * 0.7) exB = f;
    }
    const exCast = game.active === 5 && (game.heroes[5]?.qT ?? 0) > 0;
    if (exB) exLook.set(exB.x, 3, exB.z);
    else if (exF) exLook.set(exF.x2, 2, exF.z2);
    else if (exCast) exLook.set(p.x + Math.sin(p.yaw) * 18, 2, p.z + Math.cos(p.yaw) * 18);
    exCam.current +=
      ((exCast || exF || exB ? 1 : 0) - exCam.current) *
      (1 - Math.exp(-(exCast || exF || exB ? 3.2 : 1.4) * dt));
    if (
      exCam.current > 0.002 &&
      cine.current < 0.5 &&
      rideCine.current < 0.5 &&
      pierroCam.current < 0.5
    ) {
      const r0 = exCam.current,
        w = r0 * r0 * (3 - 2 * r0);
      const far = dist * (1 + 0.75 * w),
        pitch = cam.pitch + 0.18 * w,
        cpp = Math.cos(pitch);
      const sh4 = game.shake * 0.3;
      c.position.set(
        tgt.current.x + Math.sin(cam.yaw) * cpp * far + (Math.random() - 0.5) * sh4,
        Math.max(
          tgt.current.y + Math.sin(pitch) * far + 2.5 * w + (Math.random() - 0.5) * sh4,
          0.4,
        ),
        tgt.current.z + Math.cos(cam.yaw) * cpp * far + (Math.random() - 0.5) * sh4,
      );
      cineLook.set(
        tgt.current.x + (exLook.x - tgt.current.x) * 0.45 * w,
        tgt.current.y + (exLook.y - tgt.current.y) * 0.5 * w,
        tgt.current.z + (exLook.z - tgt.current.z) * 0.45 * w,
      );
      c.lookAt(cineLook);
    }
    {
      const esk = game.practice?.enk.sk;
      const ek =
        esk && esk.k === 12 && !game.practice?.clash
          ? game.enemies.find((e) => e.kind === 2 && !e.dead)
          : undefined;
      // REVISI v22: kamera menatap titik TENGAH portal asal ↔ kepala rantai yang DIHALUSKAN — tidak lagi ikut menyentak
      // kanan-kiri mengikuti kepala rantai yang melesat.
      if (ek) {
        const ox = esk?.ox ?? ek.x,
          oz = esk?.oz ?? ek.z,
          lx = ox + (ek.x - ox) * 0.5,
          ly = Math.min(ek.y, ENKIDU.s12.height) * 0.6,
          lz = oz + (ek.z - oz) * 0.5;
        if (enkCam.current < 0.02) enkLook.set(lx, ly, lz);
        else enkLook.lerp(enkTmp.set(lx, ly, lz), 1 - Math.exp(-2.5 * dt));
      }
      enkCam.current += ((ek ? 1 : 0) - enkCam.current) * (1 - Math.exp(-(ek ? 2.4 : 1.3) * dt));
      if (
        enkCam.current > 0.002 &&
        cine.current < 0.5 &&
        rideCine.current < 0.5 &&
        pierroCam.current < 0.5 &&
        exCam.current < 0.5
      ) {
        const r0 = enkCam.current,
          w = r0 * r0 * (3 - 2 * r0);
        // REVISI v3: Enuma Elish lebih tinggi (34 m) → kamera mundur sedikit lebih jauh agar puncak tetap terlihat
        const far = dist * (1 + 1.15 * w),
          pitch = cam.pitch - 0.16 * w,
          cpp = Math.cos(pitch);
        const sh6 = game.shake * 0.3;
        c.position.set(
          tgt.current.x + Math.sin(cam.yaw) * cpp * far + (Math.random() - 0.5) * sh6,
          Math.max(
            tgt.current.y + Math.sin(pitch) * far + 1 * w + (Math.random() - 0.5) * sh6,
            0.4,
          ),
          tgt.current.z + Math.cos(cam.yaw) * cpp * far + (Math.random() - 0.5) * sh6,
        );
        cineLook.set(
          tgt.current.x + (enkLook.x - tgt.current.x) * 0.35 * w,
          tgt.current.y + (enkLook.y - tgt.current.y) * 0.55 * w,
          tgt.current.z + (enkLook.z - tgt.current.z) * 0.35 * w,
        );
        c.lookAt(cineLook);
      }
    }
    // REVISI GYM: kamera sinematik lebar ADU KEKUATAN Gilgamesh (langit) vs Enkidu (tanah)
    const clash = game.practice?.clash;
    clashCam.current +=
      ((clash && clash.ph > 0 ? 1 : 0) - clashCam.current) * (1 - Math.exp(-2.2 * dt));
    if (clash && clashCam.current > 0.002) {
      const w = clashCam.current * clashCam.current * (3 - 2 * clashCam.current);
      const gy = clashHeight(clash),
        mx = (clash.gx + clash.ex) / 2,
        mz = (clash.gz + clash.ez) / 2;
      const lx = clash.ex - clash.gx,
        lz = clash.ez - clash.gz,
        ll = Math.hypot(lx, lz) || 1,
        sx = -lz / ll,
        sz = lx / ll;
      // REVISI v3: kamera ORBIT yang bisa diputar (geser layar/mouse) mengelilingi kedua petarung; default dari samping,
      // agak rendah & menengadah agar Gilgamesh yang terbang tinggi, portal langit & rantai raksasa terlihat utuh.
      if (clashYaw0.current === null) {
        clashYaw0.current = cam.yaw;
        clashPitch0.current = cam.pitch;
      }
      const kn = clashKnock(clash),
        ux = lx / ll,
        uz = lz / ll;
      const gX = clash.gx - ux * kn.gb,
        gZ = clash.gz - uz * kn.gb,
        eX = clash.ex + ux * kn.ge,
        eZ = clash.ez + uz * kn.ge;
      const span = Math.hypot(eX - gX, eZ - gZ);
      const boom = clash.ph === 5 ? 1.08 : 1,
        sh5 = game.shake * 0.5;
      const orbit = Math.atan2(sx, sz) + (cam.yaw - clashYaw0.current),
        pitch = Math.max(0.02, Math.min(0.75, 0.16 + (cam.pitch - clashPitch0.current) * 0.8)),
        R = (span * 1.1 + 26 + gy * 0.5) * boom;
      // titik pandang: tengah aduan, condong ke pihak yang tertusuk saat ledakan
      const loser = clash.ph === 5 && clash.win ? (clash.win < 0 ? 0.3 : -0.3) : 0;
      clashLook.set(
        (gX + eX) / 2 + (gX - eX) * loser,
        gy * 0.5 + 4,
        (gZ + eZ) / 2 + (gZ - eZ) * loser,
      );
      const want = clashWant.set(
        clashLook.x + Math.sin(orbit) * Math.cos(pitch) * R + (Math.random() - 0.5) * sh5,
        Math.max(3, clashLook.y + Math.sin(pitch) * R * 0.9 - 4) + (Math.random() - 0.5) * sh5,
        clashLook.z + Math.cos(orbit) * Math.cos(pitch) * R,
      );
      void mx;
      void mz;
      c.position.lerp(want, w);
      c.lookAt(clashLook);
    } else if (!clash) clashYaw0.current = null;
    const wantFov =
      55 +
      clashCam.current * 10 +
      shCam.current * 10 +
      exCam.current * (1 - cine.current) * 8 +
      cine.current * (14 + (ken && ken.t >= KING.enuma.charge ? 6 : 0)) +
      rideCine.current * (1 - cine.current) * 8 +
      pierroCam.current * (1 - cine.current) * 20;
    if (Math.abs(c.fov - wantFov) > 0.01) {
      c.fov += (wantFov - c.fov) * (1 - Math.exp(-6 * dt));
      c.updateProjectionMatrix();
    }

    // 5. scene
    const pxScale = (st.size.height * gl.getPixelRatio()) / (2 * Math.tan((c.fov * Math.PI) / 360));
    const anaIce = game.phase === "playing" && game.active === 0 && (game.heroes[0]?.eT ?? 0) > 0;
    const dkTarget = game.dark > 0 ? 1 : anaIce ? DUSK_ICE_FORM : 0;
    dark.current += (dkTarget - dark.current) * (1 - Math.exp(-DUSK_SPEED * dt));
    // REVISI ANTI-CRASH: tiap lapisan grafis dijaga sendiri — bila satu efek error, frame itu dilewati
    // (game tetap jalan) alih-alih seluruh layar jadi putih.
    // REVISI LOBBY v2: di lobby (bukan saat jeda) latar = arena budaya lagu tema yang sedang diputar
    const lobby = game.phase === "menu" && !useHud.getState().paused;
    guard("world", () =>
      lobby
        ? world.update(
            t,
            dt,
            c,
            pxScale,
            0,
            lobbyScene.current,
            0,
            0,
            1,
            false,
            false,
            false,
            false,
            false,
            false,
          )
        : world.update(
            t,
            dt,
            c,
            pxScale,
            dark.current,
            worldArena(game.wave),
            weatherIndex(game.worldKills),
            game.king?.rift ?? 0,
            game.king ? (game.king.phase3 ? 3 : game.king.phase2 ? 2 : 1) : 1,
            isFrostStage(game.wave),
            isVolcanoStage(game.wave),
            isChinaStage(game.wave),
            isPersiaStage(game.wave),
            isNusantaraStage(game.wave),
            isJapanStage(game.wave),
            !!game.rukkha.akasha && game.phase !== "menu",
          ),
    );
    // REVISI v47: saat kamera ultimate Shadow mundur ±1,2 km, kabut didorong jauh → kota Uruk & ledakan seluas zona
    //  tetap terlihat (dulu kabut 330 m menelan kota jadi dataran pucat)
    if (shCam.current > 0.002 && scene.fog instanceof THREE.Fog) {
      const w = shCam.current;
      // REVISI v51: kamera ulti kini rendah & ±520 m dari ledakan → kabut cukup didorong sampai ±1,7 km sehingga
      //  ledakan & kota tetap jelas, sedangkan cakrawala/tepi peta di belakangnya tertelan kabut (tidak "bolong").
      scene.fog.near = Math.max(scene.fog.near, 60 + 520 * w);
      scene.fog.far = Math.max(scene.fog.far, 330 + 1400 * w);
    }
    // arena chapter baru: kompilasi shader di depan (sekali) agar tidak tersendat saat arena/boss pertama muncul
    guard("compile", () => {
      const cg = world.takeCompile();
      if (cg) for (const g of cg) gl.compile(g, c, scene);
    });
    // REVISI v49: shader ultimate Shadow dikompilasi sekali saat Shadow pertama kali dipakai bertarung → ledakan tidak
    //  lagi tersendat di frame DUAR karena kompilasi shader mendadak
    if (!shWarm.current && !lobby && game.active === SHADOW_HERO && game.phase === "playing") {
      shWarm.current = true;
      guard("shadow-warm", () => shadowFx.prewarm((o) => gl.compile(o, c, scene)));
      // REVISI v53: bunyi barier & DUAR di-render ke buffer dari awal → tidak tersendat saat ulti dipakai
      guard("shadow-sfx", () => prepareSfx(["shadow_barrier", "shadow_nuke"]));
    }
    // REVISI PERFORMA (audit WebGL): di lobby SELURUH grup entitas tempur (pool monster, rig bos, senjata, efek)
    //  disembunyikan & tidak di-update. Dulu `!lobby || enemies.length === 0` selalu TRUE di lobby → ±500 draw call
    //  dan ±2 juta segitiga tersembunyi ikut digambar di belakang pemandangan Uruk.
    ents.root.visible = !lobby;
    kingFx.root.visible =
      bossFx.root.visible =
      regionFx.root.visible =
      dendroFx.root.visible =
      hydroFx.root.visible =
      shadowFx.root.visible =
      pyroFx.root.visible =
      heracleFx.root.visible =
        !lobby;
    if (!lobby) guard("entities", () => ents.update(game, dt, t, pxScale));
    // Jelajah Uruk: efek bos/latihan tidak pernah dipakai; efek hero dilewati setelah 2 dtk tanpa aksi tempur.
    const exploring = !lobby && !!game.explore;
    const busy =
      game.fx.length > 0 ||
      game.bfx.length > 0 ||
      !!game.ea ||
      !!game.gilBreak ||
      !!game.rukkha.akasha ||
      game.dark > 0 ||
      input.attack ||
      input.skill ||
      !!input.skill2 ||
      !!input.skill3 ||
      !!input.skill4 ||
      !!input.skill5 ||
      input.burst ||
      game.heroes.some((h) => h.eT > 0 || h.qT > 0) ||
      heroFxLive(game);
    exploreQuiet.current = exploring && !busy ? exploreQuiet.current + dt : 0;
    // REVISI v24: FX jurus hero langsung disembunyikan begitu masuk Jelajah; jeda 2 dtk hanya berlaku SETELAH pemain
    //  benar-benar menyerang / memakai skill di mode jelajah
    const acted =
      input.attack ||
      input.skill ||
      !!input.skill2 ||
      !!input.skill3 ||
      !!input.skill4 ||
      !!input.skill5 ||
      input.burst ||
      !!game.exSkill ||
      game.heroes.some((h) => h.eT > 0 || h.qT > 0) ||
      heroFxLive(game);
    // REVISI v26: DUDUK SANTAI = kamera nyaman mengorbit pelan & sedikit menjauh; TIDUR = ganti siang ↔ malam
    if (exploring && game.civic) {
      const sitting = game.civic.mode === "sit";
      if (sitting) {
        if (!sitCam.current) sitCam.current = { zoom: cam.zoom, pitch: cam.pitch };
        cam.yaw += dt * 0.09;
        cam.zoom += ((game.civic.home ? 1.05 : 1.7) - cam.zoom) * (1 - Math.exp(-1.5 * dt));
        cam.pitch += (0.2 - cam.pitch) * (1 - Math.exp(-1.5 * dt));
      } else if (sitCam.current) {
        cam.zoom = sitCam.current.zoom;
        cam.pitch = sitCam.current.pitch;
        sitCam.current = null;
      }
      const sl = game.civicSlept ?? 0;
      if (sl !== sleptSeen.current) {
        sleptSeen.current = sl;
        // REVISI v31: langit kini mengikuti HARI kota — bangun tidur = pagi 06.00 (dulu memaksa pengaturan waktu ke
        //  sore/malam & tersimpan permanen sehingga siklus hari "macet")
      }
    }
    // REVISI v31: SUASANA KOTA URUK — angin, sungai/kanal, gumam & langkah warga, pasar, jangkrik malam (dicampur dari
    //  posisi pemain & jam kota; dihitung tiap 6 frame agar murah)
    ambFrame.current = (ambFrame.current + 1) % 6;
    if (!exploring) updateUrukAmbience(false, 0, 0, 0, 0, 0, dt);
    else if (ambFrame.current === 0) {
      const px = game.p.x,
        pz = game.p.z;
      const [lf, ls] = urukToLocal(px, pz);
      const lr = Math.hypot(lf, ls);
      const water = Math.max(
        1 - Math.min(1, Math.max(0, (riverDist(px, pz) - RIVER_HALF_W) / 45)),
        1 - Math.min(1, Math.abs(lr - (CANAL.r0 + CANAL.r1) / 2) / 26),
      );
      const crowd = Math.min(1, crowdNear(px, pz, 16) / 10);
      const mf = Math.min(1, Math.max(0, 1 - Math.max(MARKET_AVE.f0 - 12 - lf, lf - (MARKET_GATE.f1 + 10), 0) / 30));
      const market = mf * Math.min(1, Math.max(0, 1 - (Math.abs(ls) - MARKET_GATE.w) / 25));
      const hr = civicView.hour;
      const night = hr < 0 ? 0 : 1 - Math.min(1, Math.max(0, Math.min((hr - 4.5) / 2, (19.5 - hr) / 2)));
      updateUrukAmbience(true, water, crowd, market, night, civicView.home ? 1 : 0, dt * 6);
    }
    if (!exploring) exploreActed.current = false;
    else if (acted) exploreActed.current = true;
    // REVISI PERFORMA: manager efek bos & jurus dibekukan di LOBBY dan saat jelajah santai (tanpa pertempuran)
    const skipBoss = lobby || exploring;
    const skipHero = lobby || (exploring && (!exploreActed.current || exploreQuiet.current > 2));
    if (skipBoss)
      kingFx.root.visible =
        bossFx.root.visible =
        regionFx.root.visible =
        enkiduFx.root.visible =
        gobStormFx.root.visible =
        clashFx.root.visible =
        eaStrikeFx.root.visible =
          false;
    if (skipHero)
      dendroFx.root.visible =
        hydroFx.root.visible =
        shadowFx.root.visible =
        pyroFx.root.visible =
        heracleFx.root.visible =
        gilEaFx.root.visible =
        gilMeroFx.root.visible =
        anaFrostFx.root.visible =
          false;
    if (!skipBoss) {
      guard("kingFx", () => kingFx.update(game, t, c));
      guard("bossFx", () => bossFx.update(game, t));
      guard("regionFx", () => regionFx.update(game, t, c));
    }
    if (!skipHero) {
      guard("dendroFx", () => dendroFx.update(game, t, c));
      guard("hydroFx", () => hydroFx.update(game, t, c));
      guard("shadowFx", () => shadowFx.update(game, t, c));
      guard("pyroFx", () => pyroFx.update(game, t, c));
      guard("heracleFx", () => heracleFx.update(game, t, c));
      guard("gilEaFx", () => {
        if (lobby) gilEaFx.root.visible = false;
        else gilEaFx.update(game, t, c);
      });
    }
    if (!skipBoss) {
      guard("eaStrikeFx", () => {
        eaStrikeFx.root.visible = !lobby;
        if (!lobby) eaStrikeFx.update(game, t);
      });
      guard("enkiduFx", () => {
        enkiduFx.root.visible = !lobby && !!game.practice;
        if (!lobby) enkiduFx.update(game, t, dt, c);
      });
      guard("gobStormFx", () => {
        if (lobby) gobStormFx.root.visible = false;
        else gobStormFx.update(game, t, dt, c);
      });
      guard("clashFx", () => {
        if (lobby || !game.practice) clashFx.root.visible = false;
        else clashFx.update(game, t, dt, c);
      });
    }
    if (!skipHero) {
      guard("gilMeroFx", () => {
        if (lobby) gilMeroFx.root.visible = false;
        else gilMeroFx.update(game, t);
      });
      guard("anaFrostFx", () => {
        if (lobby) anaFrostFx.root.visible = false;
        else anaFrostFx.update(game, t, c);
      });
    }
    if (game.unlockHero === KING_HERO && !isKingUnlocked()) unlockKing();

    // 5b. damage numbers: project each hit to the screen and move its pooled label
    const host = numsEl.current;
    if (host) {
      const small = st.size.width < 640;
      for (let i = 0; i < NUM_SLOTS; i++) {
        const el = host.children[i] as HTMLElement | undefined;
        if (!el) break;
        const n = game.nums[i];
        if (n) _proj.set(n.x, n.y + (1 - (1 - n.t / DMG_NUM_LIFE) ** 2) * NUM_RISE, n.z).project(c);
        if (!n || _proj.z > 1 || _proj.z < -1) {
          if (el.style.display !== "none") el.style.display = "none";
          continue;
        }
        const k = n.t / DMG_NUM_LIFE;
        const id = String(n.id);
        if (el.dataset["id"] !== id) {
          el.dataset["id"] = id;
          el.textContent = `${n.crit ? "✦ " : ""}${n.v}`;
          el.dataset["crit"] = String(n.crit);
          el.style.color = NUM_COLORS[n.c] ?? "var(--foreground)";
          el.style.textShadow =
            n.c === 8
              ? "0 0 2px #fff, 0 0 4px #fff, 1px 1px 0 #fff, -1px -1px 0 #fff"
              : n.c === 7
                ? "0 0 3px #2a1606, 1px 1px 0 #2a1606"
                : n.c === 9
                  ? "0 0 3px #0f3d0c, 1px 1px 0 #0f3d0c, 0 0 8px #b8ff6a88"
                  : n.c === 10
                    ? "0 0 3px #062a5a, 1px 1px 0 #062a5a, 0 0 8px #6fd0ff99"
                    : n.c === 11
                      ? "0 0 3px #4a0f02, 1px 1px 0 #4a0f02, 0 0 8px #ffb04a99"
                      : n.c === 12
                        ? "0 0 2px #ff2a1a, 0 0 6px #d0101a, 1px 1px 0 #ff3a2a, -1px -1px 0 #7a0008"
                        : "";
          el.style.webkitTextStroke =
            n.c === 8 ? "0.6px #ffffffcc" : n.c === 12 ? "0.6px #ff3a2acc" : "";
          el.style.fontSize = `${(n.crit ? 34 : n.big ? 30 : 20) * (small ? 0.85 : 1)}px`;
        }
        el.style.display = "block";
        el.style.opacity = String(k > 0.6 ? (1 - k) / 0.4 : 1);
        const popS = k < 0.15 ? 1.6 - (k / 0.15) * 0.6 : 1;
        el.style.transform = `translate3d(${((_proj.x * 0.5 + 0.5) * st.size.width).toFixed(1)}px,${((0.5 - _proj.y * 0.5) * st.size.height).toFixed(1)}px,0) translate(-50%,-50%) scale(${popS.toFixed(2)})`;
      }
    }

    // 6. HUD (10 Hz)
    hudT.current -= dt;
    if (hudT.current <= 0 || was !== game.phase) {
      hudT.current = 0.1;
      syncHud();
    }
    if (frames.current < 3 && ++frames.current === 3) onReady();
    probe.sample(
      frameStart,
      performance.now() - frameStart,
      Math.min(delta, 0.25),
      game.wave,
      game.fx.length,
    );
  });

  return (
    <>
      <primitive object={world.root} />
      <primitive object={ents.root} />
      <primitive object={kingFx.root} />
      <primitive object={bossFx.root} />
      <primitive object={regionFx.root} />
      <primitive object={dendroFx.root} />
      <primitive object={hydroFx.root} />
      <primitive object={shadowFx.root} />
      <primitive object={pyroFx.root} />
      <primitive object={heracleFx.root} />
      <primitive object={anaFrostFx.root} />
      <primitive object={gilEaFx.root} />
      <primitive object={eaStrikeFx.root} />
      <primitive object={enkiduFx.root} />
      <primitive object={gobStormFx.root} />
      <primitive object={clashFx.root} />
      <primitive object={gilMeroFx.root} />
    </>
  );
}

/** Penghitung FPS kecil (opsional, dari Pengaturan). Membaca probe render tiap 0.5 detik — tanpa beban frame. */
function FpsMeter() {
  const [fps, setFps] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setFps(diagnostics?.latest.fps ?? 0), 500);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="pointer-events-none fixed bottom-2 left-2 z-50 rounded-md bg-black/55 px-2 py-0.5 font-mono text-[11px] text-white/90">
      {fps} FPS
    </div>
  );
}

export default function GameScreen() {
  const wrap = useRef<HTMLDivElement>(null);
  const nums = useRef<HTMLDivElement>(null);
  const [glLost, setGlLost] = useState(false);
  // REVISI PERFORMA LOBBY: saat di lobby / layar TAMAT, 3D cukup digambar ~15x per detik (bukan 60) — HP tidak panas & notif tidak patah-patah
  const hudPhase = useHud((st) => st.phase);
  const idle = hudPhase === "menu" || hudPhase === "chapter";
  // Pengaturan grafis: anti-aliasing aktif di Sedang/Tinggi (tepi halus), mati di Rendah (HP lemah).
  // Diganti hanya dari lobby — Canvas dibuat ulang sekali.
  const quality = useSettings((st) => st.quality);
  const aa = quality >= 1;
  const ultra = quality === 3;
  const showFps = useSettings((st) => st.showFps);
  const volume = useSettings((st) => st.volume);
  useEffect(() => {
    setMasterVolume(volume);
  }, [volume]);
  const music = useSettings((st) => st.music);
  useEffect(() => {
    setMusicEnabled(music);
  }, [music]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>)["__game"] = {
        game,
        input,
        cam,
        begin,
        bossTest: beginWorldBoss,
        explore: beginExplore,
        sim(seconds: number) {
          for (let i = 0; i < seconds * 60; i++) step(game, input, 1 / 60);
        },
      };
    }
    const down = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const c = e.code;
      keys.add(c);
      if (c === "KeyE") input.skill = true;
      else if (c === "KeyR") input.skill2 = true;
      else if (c === "KeyG") input.lovers = true;
      else if (c === "KeyV") input.shadow = true;
      else if (c === "KeyT") input.skill3 = true;
      else if (c === "KeyF") input.skill4 = true;
      else if (c === "KeyC") input.skill5 = true; // REVISI v41: Firman wujud bayangan — Abyssal Bloodthorn
      else if (c === "KeyQ") input.burst = true;
      else if (c === "Space" || c === "ShiftLeft" || c === "ShiftRight") input.dash = true;
      else if (c === "KeyJ") held.key = true;
      else if (c >= "Digit1" && c <= "Digit3") {
        // tombol 1–3 = slot party 1–3
        const slot = Number(c.slice(5)) - 1,
          hero = game.party[slot];
        if (hero !== undefined) input.switchTo = hero;
      } else if (c === "Enter" && game.phase === "dead") begin(game.wave, game.chapterEnd);
      if (c === "Space" || c.startsWith("Arrow")) e.preventDefault();
    };
    const up = (e: KeyboardEvent) => {
      keys.delete(e.code);
      if (e.code === "KeyJ") held.key = false;
    };
    const blur = () => {
      keys.clear();
      held.key = held.mouse = held.touch = false;
      joy.x = joy.y = 0;
    };
    const touches = new Map<number, { x: number; y: number }>();
    const look = (dx: number, dy: number, s: number) => {
      cam.yaw -= dx * s;
      cam.pitch = Math.min(PITCH_MAX, Math.max(PITCH_MIN, cam.pitch + dy * s));
    };
    const pd = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        if (e.button === 0 && game.phase === "playing") {
          initAudio();
          held.mouse = true;
          if (document.pointerLockElement !== el) {
            try {
              void Promise.resolve(el.requestPointerLock()).catch(() => {});
            } catch {
              /* pointer lock unavailable: drag still rotates */
            }
          }
        }
      } else touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    const pm = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        if (document.pointerLockElement === el || e.buttons)
          look(e.movementX, e.movementY, LOOK_SENS_MOUSE);
        return;
      }
      const l = touches.get(e.pointerId);
      if (!l) return;
      // REVISI v44: dua jari di layar = CUBIT untuk zoom (jarak jari melebar → kamera mendekat), bukan memutar kamera
      if (touches.size >= 2) {
        const [a, b] = [...touches.values()];
        const d0 = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        l.x = e.clientX;
        l.y = e.clientY;
        const d1 = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        if (d0 > 20 && d1 > 20)
          cam.pinch = Math.min(PINCH_MAX, Math.max(PINCH_MIN, (cam.pinch * d0) / d1));
        return;
      }
      look(e.clientX - l.x, e.clientY - l.y, LOOK_SENS_TOUCH);
      l.x = e.clientX;
      l.y = e.clientY;
    };
    const pu = (e: PointerEvent) => {
      if (e.pointerType === "mouse") held.mouse = false;
      else touches.delete(e.pointerId);
    };
    const ctx = (e: Event) => e.preventDefault();
    // REVISI v44: roda mouse = zoom kamera (PC)
    const wh = (e: WheelEvent) => {
      e.preventDefault();
      cam.pinch = Math.min(PINCH_MAX, Math.max(PINCH_MIN, cam.pinch * Math.exp(e.deltaY * 0.0012)));
    };
    el.addEventListener("wheel", wh, { passive: false });
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    el.addEventListener("pointerdown", pd);
    el.addEventListener("pointermove", pm);
    window.addEventListener("pointerup", pu);
    window.addEventListener("pointercancel", pu);
    el.addEventListener("contextmenu", ctx);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      el.removeEventListener("pointerdown", pd);
      el.removeEventListener("pointermove", pm);
      window.removeEventListener("pointerup", pu);
      window.removeEventListener("pointercancel", pu);
      el.removeEventListener("contextmenu", ctx);
      el.removeEventListener("wheel", wh);
    };
  }, []);

  return (
    <div className="fixed inset-0 touch-none overflow-hidden bg-ink select-none">
      <div ref={wrap} className="absolute inset-0">
        <CrashGuard>
          <Canvas
            key={aa ? "aa" : "noaa"}
            frameloop="never"
            flat
            dpr={1}
            camera={{ fov: 55, near: 0.3, far: 3000, position: [0, 5, 10] }}
            gl={{ antialias: aa, powerPreference: "high-performance" }}
            onCreated={({ gl }) => {
              // REVISI ANTI-CRASH: bila GPU HP kehabisan memori, WebGL "hilang" → tampilkan layar pemulihan, bukan layar putih
              const cv = gl.domElement;
              cv.addEventListener("webglcontextlost", (e) => {
                e.preventDefault();
                setGlLost(true);
              });
              cv.addEventListener("webglcontextrestored", () => setGlLost(false));
            }}
          >
            <FrameDriver idle={idle} />
            {ultra && <UltraRender />}
            <Scene
              numsEl={nums}
              onReady={() => wrap.current?.setAttribute("data-scene-ready", "1")}
            />
          </Canvas>
        </CrashGuard>
        {glLost && <RecoverScreen text="Memori grafis HP penuh." />}
      </div>
      {showFps && <FpsMeter />}
      <div ref={nums} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: NUM_SLOTS }, (_, i) => (
          <span
            key={i}
            data-testid="dmg-num"
            className="dmg-num absolute top-0 left-0"
            style={{ display: "none" }}
          />
        ))}
      </div>
      <Hud />
      <LoadingCover />
      <BootCover />
    </div>
  );
}