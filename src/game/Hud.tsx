// FILE: src/game/Hud.tsx  (salin SELURUH isi di bawah ini, ganti total isi file src/game/Hud.tsx)
import { useEffect, useRef, useState, type ReactNode, type PointerEvent as RPE } from "react";
import { createPortal } from "react-dom";
import {
  Heart,
  Mountain,
  Snowflake,
  Sparkles,
  Sun,
  Sword,
  Wind,
  Zap,
  Pause,
  Play,
  RotateCcw,
  Home,
  Trophy,
  Maximize,
  Crown,
  Link,
  Plus,
  X,
  Users,
  Swords,
  Shield,
  BookOpen,
  Flame,
  Footprints,
  Landmark,
  Trees,
  Flower2,
  CheckCircle2,
  Settings2,
  Leaf,
  Droplets,
  Sprout,
  Eye,
  Axe,
  Skull,
  Music,
  Shuffle,
  SkipBack,
  SkipForward,
  Languages,
  Monitor,
  Globe,
  Target,
  Compass,
  ChevronRight,
  type LucideIcon,
  createLucideIcon,
} from "lucide-react";
import { saveParty, useHud } from "./store";
import { LANGS, useSettings, type Quality } from "./settings";
import { LANG_NAME, useT, type TKey } from "./i18n";
import { CULTURE_LABEL, LOBBY_TRACK_INFO, useLobby, type Culture } from "./lobby";
import { DASH, GIL_EA_SK, HEROES, SWITCH_CD, RIN_E, KING, KING_HERO, PARTY_SIZE, ARTHUR_SEAL, FIRMAN, FIRMAN_HERO, FIRMAN_SHADOW, FIRMAN_SHADOW_NAMES, CHAPTERS, chapterOf, SECRET_STAGE, type Chapter } from "./rules";
import { FIRMAN_ONLY_TEXT } from "./urukRomance";
const LOVERS_CD = FIRMAN.lovers.cd;
import { isKingUnlocked } from "./auth-save";
import { Lock, LockOpen, KeyRound, EyeOff, Moon, ChevronsUp, ChevronsDown } from "lucide-react";
import { held, input, joy } from "./input";
import { initAudio, isLobbyMusicPlaying, playLobbyTrack, setMusicEnabled, skipLobbyTrack, startLobbyMusic, stopLobbyMusic } from "./audio";
import { begin, game } from "./Game";
import { Button } from "@/components/ui/button";
import { BossTestMenu } from "./BossTestMenu";
import { BossTrainingPanel, ClashPrompt, EaEnergyRing, ExploreHud, PracticeMeter, PracticePanel } from "./PracticeHud";
import { beginExplore, beginPractice, leavePractice } from "./Game";
import { HeroViewer } from "./HeroViewer";
import { startBootWatch, useBoot, useLoading, withLoading } from "./loading";
import { L as LG } from "./i18nGame";

const LOOK: { icon: LucideIcon; text: string; ring: string; bg: string; title: string }[] = [
  { icon: Snowflake, text: "text-cryo", ring: "border-cryo", bg: "bg-cryo", title: "Cryo Blade" },
  { icon: Sun, text: "text-holy", ring: "border-holy", bg: "bg-holy", title: "Holy Priestess" },
  { icon: Mountain, text: "text-obsidian", ring: "border-obsidian", bg: "bg-obsidian", title: "Obsidian Titan" },
  { icon: Zap, text: "text-electro", ring: "border-electro", bg: "bg-electro", title: "Electro Vanguard" },
  { icon: Crown, text: "text-amber-300", ring: "border-amber-400", bg: "bg-amber-400", title: "King of Heroes" },
  { icon: Wind, text: "text-emerald-400", ring: "border-emerald-400", bg: "bg-emerald-500", title: "King of Britania" },
  { icon: Swords, text: "text-slate-200", ring: "border-slate-300", bg: "bg-slate-400", title: "Petualang Pemula" },
  { icon: Shield, text: "text-[#f0c070]", ring: "border-[#e2b66a]", bg: "bg-[#c99a4a]", title: "Shielder Padang Pasir" },
  { icon: Leaf, text: "text-[#8fdc3a]", ring: "border-[#7ccd2a]", bg: "bg-[#4f9a1c]", title: "Dewi Irminsul · EKSKLUSIF" },
  { icon: Droplets, text: "text-[#5cbcff]", ring: "border-[#3aa8ff]", bg: "bg-[#1d5fa8]", title: "Penyihir Grimoire (Air)" },
  { icon: Flame, text: "text-[#ff8a3a]", ring: "border-[#ff7a1f]", bg: "bg-[#b8401a]", title: "Penguasa Api Purba (Pyro)" },
  { icon: Axe, text: "text-[#ff4a3a]", ring: "border-[#b0101a]", bg: "bg-[#3a0a0c]", title: "Berserker · God Hand (Physical)" },
];
/** Ikon tombol R & T per hero (yang tidak tercantum pakai ikon rantai). */
const R_ICON: Record<number, LucideIcon> = { 8: Sprout, 9: BookOpen, 10: Flame, 11: Eye };
/** ikon "Raungan Ea" — Ea (tiga ruas silinder + gagang) dengan tiga busur gelombang raungan di depannya. */
const EaRoar = createLucideIcon("ea-roar", [
  ["path", { d: "M4 21.5h6", key: "p0" }],
  ["path", { d: "M7 21.5v-3", key: "p1" }],
  ["path", { d: "M3.5 18.5h7", key: "p2" }],
  ["path", { d: "M5 18.5v-5h4v5", key: "p3" }],
  ["path", { d: "M5.4 13.5v-4.5h3.2v4.5", key: "p4" }],
  ["path", { d: "M5.8 9v-4h2.4v4", key: "p5" }],
  ["path", { d: "M7 5v-3", key: "p6" }],
  ["path", { d: "M12 7a4.5 4.5 0 0 1 0 6.5", key: "p7" }],
  ["path", { d: "M15 4.2a8.5 8.5 0 0 1 0 12", key: "p8" }],
  ["path", { d: "M18 1.8a12 12 0 0 1 0 16.8", key: "p9" }],
]) as LucideIcon;
const T_ICON: Record<number, LucideIcon> = { 4: EaRoar, 8: Flower2, 9: Sword, 10: Footprints, 11: Skull };
/** Warna label reaksi (indeks palet). */
const REACT_TEXT: Record<number, string> = { 0: "text-cryo", 2: "text-obsidian", 3: "text-electro", 4: "text-[#ff7a4a]", 5: "text-emerald-300", 7: "text-[#e2b66a]", 9: "text-[#9be85a]", 10: "text-[#7cc8ff]", 11: "text-[#ff8a3a]" };
const GHOST_WEAPONS = ["Pedang", "Panah", "Tombak", "Kapak"] as const;

/** Seal Thirteen: 13 lambang perisai ksatria Meja Bundar melingkari tombol Excalibur (Q). Menyala satu per satu. */
function SealRing({ seals }: { seals: number }) {
  const need = ARTHUR_SEAL.need;
  const ready = seals >= need;
  return (
    <div className="pointer-events-none absolute right-[6.6rem] bottom-[5.6rem] size-16" aria-label={`Segel Excalibur ${seals} dari ${need}`}>
      {/* meja bundar */}
      <span className={`absolute -inset-[0.55rem] rounded-full border ${ready ? "border-holy shadow-[0_0_14px_rgba(255,216,102,0.8)]" : "border-holy/30"}`} />
      {ARTHUR_SEAL.knights.map((name, i) => {
        const a = (i / need) * Math.PI * 2 - Math.PI / 2;
        const lit = i < seals;
        return (
          <span
            key={name}
            title={name}
            className="absolute size-[0.62rem]"
            style={{ left: `calc(50% + ${Math.cos(a) * 2.45}rem - 0.31rem)`, top: `calc(50% + ${Math.sin(a) * 2.45}rem - 0.31rem)` }}
          >
            <span
              className={`absolute inset-0 ${lit ? "bg-gradient-to-b from-amber-200 via-holy to-amber-600 shadow-[0_0_6px_rgba(255,216,102,0.9)]" : "bg-ink/80"}`}
              style={{ clipPath: "polygon(0 0, 100% 0, 100% 58%, 50% 100%, 0 58%)" }}
            />
            {/* salib ksatria di tengah perisai */}
            <span className={`absolute top-[18%] left-1/2 h-[55%] w-[1.5px] -translate-x-1/2 ${lit ? "bg-ink/80" : "bg-holy/35"}`} />
            <span className={`absolute top-[34%] left-[22%] h-[1.5px] w-[56%] ${lit ? "bg-ink/80" : "bg-holy/35"}`} />
          </span>
        );
      })}
      <span className={`absolute -bottom-[1.35rem] left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-ink/70 px-1 text-[8px] font-black tracking-wider ${ready ? "text-holy" : "text-primary-foreground/80"}`}>
        {ready ? "EXCALIBUR" : `SEGEL ${seals}/${need}`}
      </span>
    </div>
  );
}

const JOY_R = 46;
const RECORD_KEY = "skyfrost_offline_save_v1";

interface OfflineData {
  highestWave: number;
  lastWave: number;
  /** 10 = data sudah memakai susunan 10 lantai per zona (1-41). */
  layout?: number;
}
const FLOOR_LAYOUT = 11;
/** REGION BARU: susunan 10 (1-41) → susunan 11 (1-61): Tiongkok 21-30 → 41-50, Persia 31-40 → 51-60, Uruk 41 → 61. */
function fromLayout10(w: number) {
  if (!Number.isFinite(w) || w < 1) return 1;
  if (w >= 41) return SECRET_STAGE;
  return w > 20 ? w + 20 : Math.floor(w);
}

/** Lantai susunan lama (1-101, 25 per zona) → lantai susunan baru (1-41, 10 per zona). */
function fromLegacyWave(w: number) {
  if (!Number.isFinite(w) || w < 1) return 1;
  if (w >= 101) return SECRET_STAGE;
  const zone = Math.min(3, Math.floor((w - 1) / 25));
  const pos = ((w - 1) % 25) + 1;
  const l10 = zone * 10 + Math.max(1, Math.round(1 + ((pos - 1) * 9) / 24));
  return fromLayout10(Math.min(40, l10));
}

function getOfflineData(): OfflineData {
  try {
    const raw = localStorage.getItem(RECORD_KEY);
    if (!raw) return { highestWave: 1, lastWave: 1, layout: FLOOR_LAYOUT };
    const d = JSON.parse(raw) as Partial<OfflineData>;
    const hi = Number(d.highestWave) || 1, last = Number(d.lastWave) || 1;
    // Simpanan lama (sebelum pemadatan lantai) dikonversi otomatis tanpa menghapus progres
    if (d.layout === 10) return { highestWave: fromLayout10(hi), lastWave: fromLayout10(last), layout: FLOOR_LAYOUT };
    if (d.layout !== FLOOR_LAYOUT) return { highestWave: fromLegacyWave(hi), lastWave: fromLegacyWave(last), layout: FLOOR_LAYOUT };
    const clamp = (w: number) => Math.max(1, Math.min(SECRET_STAGE, Math.floor(w)));
    return { highestWave: clamp(hi), lastWave: clamp(last), layout: FLOOR_LAYOUT };
  } catch {
    return { highestWave: 1, lastWave: 1, layout: FLOOR_LAYOUT };
  }
}

function saveOfflineWave(wave: number) {
  try {
    const cur = getOfflineData();
    cur.lastWave = wave;
    if (wave > cur.highestWave) cur.highestWave = wave;
    localStorage.setItem(RECORD_KEY, JSON.stringify(cur));
  } catch {}
}

/** chapter yang sudah TAMAT (World Boss-nya dikalahkan). */
const CHAPTER_KEY = "tob_chapters_cleared_v2";
/** REGION BARU: data chapter lama (v1: 3 Qin, 4 Persia, 5 Uruk) dipindah ke nomor baru (5, 6, 7). */
function getClearedChapters(): number[] {
  try {
    const raw = localStorage.getItem(CHAPTER_KEY);
    if (raw === null) {
      const old = JSON.parse(localStorage.getItem("tob_chapters_cleared_v1") ?? "[]");
      const moved = (Array.isArray(old) ? old : []).filter((n) => Number.isInteger(n)).map((n: number) => (n >= 3 ? n + 2 : n));
      localStorage.setItem(CHAPTER_KEY, JSON.stringify(moved));
      return moved;
    }
    const v = JSON.parse(raw); return Array.isArray(v) ? v.filter((n) => Number.isInteger(n)) : [];
  } catch { return []; }
}
function markChapterCleared(id: number) {
  try { const c = new Set(getClearedChapters()); c.add(id); localStorage.setItem(CHAPTER_KEY, JSON.stringify([...c])); } catch {}
}
function chapterUnlocked(c: Chapter, cleared: number[], highest: number) {
  return c.id === 1 || cleared.includes(c.id - 1) || highest >= c.from;
}

/** Kartu "PILIH CHAPTER / WILAYAH": nama wilayah & ikon budaya/elemen untuk 5 babak peradaban. */
const CHAPTER_CARDS: Record<number, { key: TKey; title: string; label: string; icon: LucideIcon; tint: string }> = {
  1: { key: "ch1", title: "Chapter I", label: "Gletser Neraka", icon: Snowflake, tint: "from-sky-400/30 to-cyan-200/5 border-sky-300/50 text-sky-200" },
  2: { key: "ch2", title: "Chapter II", label: "Kaldera Api Agni", icon: Flame, tint: "from-orange-500/30 to-red-400/5 border-orange-400/50 text-orange-200" },
  3: { key: "ch3", title: "Chapter III", label: "Candi Nusantara Majapahit", icon: Trees, tint: "from-lime-500/30 to-emerald-300/5 border-lime-400/50 text-lime-200" },
  4: { key: "ch4", title: "Chapter IV", label: "Sakura & Kastil Sengoku", icon: Flower2, tint: "from-pink-400/30 to-rose-200/5 border-pink-300/50 text-pink-200" },
  5: { key: "ch5", title: "Chapter V", label: "Dinasti Qin & Karst Karang", icon: Landmark, tint: "from-emerald-500/30 to-teal-300/5 border-emerald-400/50 text-emerald-200" },
  6: { key: "ch6", title: "Chapter VI", label: "Kemegahan Persia Cyrus", icon: Sun, tint: "from-amber-400/30 to-yellow-200/5 border-amber-300/50 text-amber-200" },
  7: { key: "ch7", title: "Secret Chapter", label: "Gerbang Takhta Uruk", icon: Crown, tint: "from-rose-500/30 to-amber-300/5 border-rose-400/50 text-rose-200" },
};

/** layar loading global (lihat loading.ts) — arena dibangun di balik layar ini. */
export function startChapterAt(c: Chapter, wave: number) {
  initAudio();
  stopLobbyMusic(0.8); // musik lobby memudar halus agar pertempuran tidak bising
  saveOfflineWave(wave);
  withLoading(`Chapter ${c.id} · ${c.name}`, `Lantai ${wave}`, () => begin(wave, c.to));
}
const LOADING_TIPS = [
  "Dash tepat waktu memberi i-frame — gunakan untuk lolos dari jurus besar.",
  "Ganti hero (1–3) untuk memakai Shielder atau Healer saat HP kritis.",
  "Saat Qin Shi Huang bersiap counter, BERHENTI menyerang — damage-mu dibalikkan & kamu terpental sampai ujung arena!",
  "Lingkaran merah = area serangan. Lingkaran biru-emas = zona aman.",
  "Boss yang kelelahan menerima damage lebih besar — simpan Burst untuk saat itu.",
  "Arthur: Seal Thirteen DAN skill E sama-sama mengumpulkan segel. 13 segel = Excalibur siap.",
  "Ghost: ulti Kutukan Darah membuat semua serangan auto kritikal selama 7 detik — ganti ke Kapak untuk damage terbesar.",
  "Gilgamesh menukik dengan Merodach dari portal di sampingnya — dash menyamping saat ia membidik.",
  "Agni (Lantai 20): menjauh dari lingkaran lava sebelum semburan api menyembur dari tanah.",
  "Musik terasa berat di HP? Matikan MUSIK LATAR di Pengaturan, efek suara tetap terdengar.",
  "Grafik Rendah di Pengaturan membuat game jauh lebih lancar di HP lama.",
  "Combo terakhir Anastasya: ia melesat ke langit lalu menembakkan tombak es yang meledak dan membekukan.",
];
/** latar loading "Lintas Dunia" — langit malam berbintang, kabut senja & siluet lima negeri
 *  (menhir Celtic, kubah & menara Arab, pagoda Tiongkok, torii & Fuji Jepang, ziggurat & tiang Persia). Murni CSS/SVG. */
function RealmsBackdrop() {
  return (
    <>
      <div aria-hidden className="tob-boot-sky absolute inset-0" />
      <div aria-hidden className="tob-stars absolute inset-0" />
      <div aria-hidden className="tob-mist absolute inset-0" />
      <svg aria-hidden className="absolute inset-x-0 bottom-0 h-[58%] w-full" viewBox="0 0 1600 500" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="tobFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a2440" /><stop offset="1" stopColor="#1b1226" /></linearGradient>
          <linearGradient id="tobNear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a1020" /><stop offset="1" stopColor="#07050b" /></linearGradient>
          <radialGradient id="tobMoon"><stop offset="0" stopColor="#fff3d0" /><stop offset=".6" stopColor="#ffd98a" stopOpacity=".55" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
        </defs>
        <circle cx="1180" cy="120" r="120" fill="url(#tobMoon)" opacity=".55" />
        <circle cx="1180" cy="120" r="44" fill="#fff1cc" opacity=".9" />
        {/* lapis jauh: Gunung Fuji & pegunungan */}
        <path d="M0 380 L160 330 L300 350 L420 300 L520 330 L640 250 L700 225 L760 250 L880 330 L1000 300 L1120 340 L1260 290 L1400 330 L1600 300 V500 H0 Z" fill="url(#tobFar)" />
        <path d="M676 236 L700 225 L724 236 L712 246 L700 240 L688 246 Z" fill="#e8dcef" opacity=".7" />
        {/* lapis dekat: lima peradaban */}
        <g fill="url(#tobNear)">
          {/* Celtic: lingkaran menhir */}
          <path d="M60 430 h22 v-70 l-4 -10 h-14 l-4 10 Z M100 430 h26 v-90 h-26 Z M92 338 h42 v-10 h-42 Z M146 430 h20 v-62 l-3 -8 h-14 l-3 8 Z" />
          {/* Arabian: kubah bawang & menara */}
          <path d="M240 430 V360 Q240 318 285 300 Q330 318 330 360 V430 Z M282 300 v-18 h6 v18 Z M350 430 V300 l8 -10 l8 10 V430 Z M352 300 h12 v-8 h-12 Z" />
          {/* Chinese: pagoda bertingkat */}
          <path d="M520 430 V400 h-20 l14 -12 h12 V372 h-16 l12 -11 h10 V346 h-12 l10 -10 h8 V322 h-8 l12 -14 l12 14 h-8 V336 h8 l10 10 h-12 V361 h10 l12 11 h-16 V388 h12 l14 12 h-20 V430 Z" />
          {/* Japanese: torii */}
          <path d="M860 430 V352 h-26 l-6 -12 h108 l-6 12 h-26 V430 h-10 V352 h-24 V430 Z M842 366 h86 v-8 h-86 Z" />
          {/* Persian/Mesopotamia: ziggurat & tiang Persepolis */}
          <path d="M1060 430 V402 h20 V376 h22 V352 h24 V330 h60 V352 h24 V376 h22 V402 h20 V430 Z" />
          <path d="M1330 430 V330 h10 V430 Z M1370 430 V320 h10 V430 Z M1410 430 V330 h10 V430 Z M1320 330 h110 v-12 h-110 Z" />
          <path d="M0 430 Q400 410 800 425 T1600 420 V500 H0 Z" />
        </g>
      </svg>
      <div aria-hidden className="absolute inset-0 bg-linear-to-t from-[#05060f] via-[#05060f]/30 to-transparent" />
    </>
  );
}
/** lambang baru — pedang suci bersayap di depan bola dunia (garis bujur-lintang = banyak negeri/peradaban),
 *  cincin rune emas berputar dua arah & permata merah di gagang. Tidak lagi memakai 5 titik "lima negara". */
function Emblem({ size = 92 }: { size?: number }) {
  const ticks = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 120 120" className="drop-shadow-[0_0_18px_rgba(245,190,80,.5)]">
      <defs>
        <linearGradient id="tobGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff4cc" /><stop offset=".45" stopColor="#f2b544" /><stop offset="1" stopColor="#7a4610" /></linearGradient>
        <linearGradient id="tobBlade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#cfe6ff" /><stop offset=".5" stopColor="#ffffff" /><stop offset="1" stopColor="#8fb2d8" /></linearGradient>
        <radialGradient id="tobGlobe" cx=".4" cy=".35" r=".75"><stop offset="0" stopColor="#3b5a9a" /><stop offset=".7" stopColor="#152246" /><stop offset="1" stopColor="#070b1c" /></radialGradient>
        <radialGradient id="tobGem" cx=".35" cy=".35" r=".7"><stop offset="0" stopColor="#ffd1d1" /><stop offset=".5" stopColor="#e0283c" /><stop offset="1" stopColor="#5a0610" /></radialGradient>
      </defs>
      <g className="tob-ring">
        <circle cx="60" cy="60" r="55" fill="none" stroke="url(#tobGold)" strokeWidth="1.2" strokeDasharray="1.5 4" />
        {ticks.map((a) => (
          <line key={a} x1={60 + Math.cos(a * Math.PI / 180) * 50} y1={60 + Math.sin(a * Math.PI / 180) * 50}
            x2={60 + Math.cos(a * Math.PI / 180) * (a % 45 === 0 ? 45.5 : 48)} y2={60 + Math.sin(a * Math.PI / 180) * (a % 45 === 0 ? 45.5 : 48)}
            stroke="url(#tobGold)" strokeWidth={a % 45 === 0 ? 2 : 1} />
        ))}
      </g>
      <g className="tob-ring-rev"><circle cx="60" cy="60" r="43" fill="none" stroke="url(#tobGold)" strokeWidth="2" strokeDasharray="22 4 3 4" /></g>
      {/* bola dunia */}
      <circle cx="60" cy="60" r="30" fill="url(#tobGlobe)" stroke="url(#tobGold)" strokeWidth="2" />
      <g fill="none" stroke="#f6d27a" strokeOpacity=".55" strokeWidth=".9">
        <ellipse cx="60" cy="60" rx="12" ry="30" /><ellipse cx="60" cy="60" rx="23" ry="30" />
        <path d="M31 50 Q60 44 89 50 M30 60 H90 M31 70 Q60 76 89 70" />
      </g>
      {/* sayap */}
      <g fill="url(#tobGold)" stroke="#3a2208" strokeWidth=".8">
        <path d="M54 62 C40 56 26 46 14 30 C22 33 28 34 34 34 C28 38 30 41 36 42 C31 45 33 48 40 50 C36 53 40 56 47 57 Z" />
        <path d="M66 62 C80 56 94 46 106 30 C98 33 92 34 86 34 C92 38 90 41 84 42 C89 45 87 48 80 50 C84 53 80 56 73 57 Z" />
      </g>
      {/* pedang */}
      <path d="M60 12 L65 22 L64.5 76 L55.5 76 L55 22 Z" fill="url(#tobBlade)" stroke="#2a3a55" strokeWidth="1" />
      <path d="M60 15 V75" stroke="#ffffff" strokeOpacity=".8" strokeWidth=".8" />
      <path d="M42 76 Q60 70 78 76 L76 81 Q60 77 44 81 Z" fill="url(#tobGold)" stroke="#3a2208" strokeWidth="1" />
      <rect x="57" y="81" width="6" height="17" rx="1.5" fill="#5a2a10" stroke="#2a1205" strokeWidth=".8" />
      <path d="M57 85 h6 M57 89 h6 M57 93 h6" stroke="#f2b544" strokeWidth=".9" />
      <circle cx="60" cy="102" r="4.2" fill="url(#tobGold)" stroke="#3a2208" strokeWidth=".8" />
      <circle cx="60" cy="78.5" r="3.2" fill="url(#tobGem)" stroke="#3a2208" strokeWidth=".7" />
    </svg>
  );
}
/** Tips berganti tiap 3.2 dtk selama loading. */
function useRotatingTip(active: boolean) {
  const [tip, setTip] = useState(() => Math.floor(Math.random() * LOADING_TIPS.length));
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setTip((t) => (t + 1) % LOADING_TIPS.length), 3800);
    return () => window.clearInterval(id);
  }, [active]);
  return LOADING_TIPS[tip] ?? LOADING_TIPS[0]!;
}
function TipBox({ tip }: { tip: string }) {
  const { t } = useT();
  return (
    <div className="tob-glass mt-3 w-full max-w-lg rounded-xl px-4 py-2.5 text-start">
      <p className="flex items-center gap-1.5 text-[9px] font-bold tracking-[0.3em] text-holy"><Sparkles className="size-3" />{t("tips")}</p>
      <p key={tip} className="mt-0.5 text-[11px] leading-snug text-primary-foreground/85 animate-in fade-in duration-500" dir="ltr">{tip}</p>
    </div>
  );
}
function GoldBar({ p, pulse = false }: { p: number; pulse?: boolean }) {
  return (
    <div className="relative h-2 w-full overflow-hidden rounded-full border border-holy/30 bg-black/50">
      <div className={`tob-bar absolute inset-y-0 left-0 rounded-full transition-[width] duration-300 ${pulse ? "animate-pulse" : ""}`} style={{ width: `${Math.round(p * 100)}%` }} />
      <div className="tob-bar-glint absolute inset-y-0 left-0 w-1/3" />
    </div>
  );
}
export function LoadingCover() {
  const { text, sub } = useLoading();
  const { t } = useT();
  const tip = useRotatingTip(!!text);
  const [p, setP] = useState(0);
  useEffect(() => {
    if (!text) { setP(0); return; }
    const t0 = performance.now();
    const id = window.setInterval(() => setP(Math.min(0.92, 1 - Math.exp(-(performance.now() - t0) / 900))), 80);
    return () => window.clearInterval(id);
  }, [text]);
  if (!text) return null;
  return (
    <div className="pointer-events-auto fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-hidden bg-[#05060f] px-6 text-center text-primary-foreground">
      <RealmsBackdrop />
      <div className="relative flex w-full max-w-lg flex-col items-center gap-2">
        <Emblem size={64} />
        <p className="text-[10px] font-bold tracking-[0.4em] text-holy uppercase">{t("loadingArena")}</p>
        <h2 className="tob-title font-display text-2xl font-black sm:text-3xl">{text}</h2>
        {sub && <p className="text-xs text-primary-foreground/75">{sub}</p>}
        <div className="mt-1 w-64"><GoldBar p={p} /></div>
        <TipBox tip={tip} />
      </div>
    </div>
  );
}
/** layar pertama saat game dibuka — lambang berputar, judul emas, progres bertahap. */
export function BootCover() {
  const { done, progress } = useBoot();
  const { t } = useT();
  const [gone, setGone] = useState(false);
  const tip = useRotatingTip(!done);
  useEffect(() => { startBootWatch(); }, []);
  useEffect(() => { if (!done) return undefined; { const id = window.setTimeout(() => setGone(true), 650); return () => window.clearTimeout(id); } }, [done]);
  if (gone) return null;
  const step = progress < 0.28 ? t("bootStep1") : progress < 0.55 ? t("bootStep2") : progress < 0.82 ? t("bootStep3") : t("bootStep4");
  return (
    <div className={`pointer-events-auto fixed inset-0 z-[90] flex flex-col items-center justify-center overflow-hidden bg-[#05060f] px-6 text-center text-primary-foreground transition-opacity duration-600 ${done ? "opacity-0" : "opacity-100"}`}>
      <RealmsBackdrop />
      <div className="relative flex w-full max-w-lg flex-col items-center gap-1.5">
        <Emblem size={96} />
        <p className="mt-1 text-[10px] font-bold tracking-[0.45em] text-holy/90 uppercase">{t("tagline")}</p>
        <h1 className="tob-title font-display text-4xl font-black sm:text-5xl">TALES OF BABYLONIA</h1>
        <div className="tob-rule my-1 w-3/4" />
        <div className="mt-1 w-full max-w-sm"><GoldBar p={progress} /></div>
        <p className="flex w-full max-w-sm justify-between font-mono text-[10px] text-primary-foreground/65"><span>{step}…</span><span>{Math.round(progress * 100)}%</span></p>
        <TipBox tip={tip} />
      </div>
      <p className="absolute bottom-3 text-[9px] tracking-[0.3em] text-primary-foreground/35">{t("version")}</p>
    </div>
  );
}

export function triggerLandscapeFullscreen() {
  const elem = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void>;
  };
  if (elem.requestFullscreen) {
    elem.requestFullscreen().catch(() => {});
  } else if (elem.webkitRequestFullscreen) {
    elem.webkitRequestFullscreen();
  }

  if (window.screen?.orientation && "lock" in window.screen.orientation) {
    (window.screen.orientation as any).lock("landscape").catch(() => {});
  }
}

/** GAME WAJIB LANDSCAPE — mode tegak (portrait) dihapus. Di HP/tablet yang dipegang tegak, layar
 *  diganti ajakan memiringkan HP (tidak bisa ditutup) & permainan dijeda otomatis sampai layar kembali mendatar.
 *  Tombol layar penuh juga mencoba mengunci orientasi landscape (Android Chrome). */
function LandscapePrompt() {
  const [isPortrait, setIsPortrait] = useState(false);
  const booted = useBoot((st) => st.done);
  const loadingText = useLoading((st) => st.text);

  useEffect(() => {
    const touch = typeof window !== "undefined" && (window.matchMedia?.("(pointer: coarse)").matches || "ontouchstart" in window);
    const check = () => {
      const p = touch && window.innerHeight > window.innerWidth;
      setIsPortrait(p);
      // jeda otomatis saat HP ditegakkan di tengah pertarungan (tidak ada input yang hilang / mati mendadak)
      if (p && useHud.getState().phase === "playing" && !useHud.getState().paused) useHud.setState({ paused: true });
    };
    let tid = 0;
    const onResize = () => { window.clearTimeout(tid); tid = window.setTimeout(check, 120); };
    check();
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    return () => {
      window.clearTimeout(tid);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };
  }, []);

  if (!isPortrait || !booted || loadingText) return null;

  return (
    <div className="pointer-events-auto fixed inset-0 z-[90] flex flex-col items-center justify-center bg-ink px-6 text-center text-primary-foreground select-none">
      <div className="flex size-20 animate-pulse items-center justify-center rounded-2xl border-2 border-holy/60 bg-holy/10 shadow-[0_0_25px_rgba(255,215,0,0.25)]">
        <RotateCcw className="size-10 text-holy" />
      </div>
      <h2 className="mt-5 font-display text-2xl font-bold tracking-wide text-holy">
        Miringkan HP ke Landscape
      </h2>
      <p className="mt-2 max-w-xs text-xs text-primary-foreground/80 leading-relaxed">
        Game ini hanya bisa dimainkan mendatar (landscape). Permainan dijeda dan otomatis siap lagi begitu HP dimiringkan.
      </p>
      <div className="mt-6 flex w-full max-w-xs flex-col gap-3">
        <Button
          type="button"
          onClick={() => triggerLandscapeFullscreen()}
          className="rounded-xl border border-holy bg-holy/90 py-3 font-display text-sm font-bold tracking-wider text-ink shadow-lg active:scale-95"
        >
          ⚡ LAYAR PENUH + KUNCI LANDSCAPE
        </Button>
      </div>
    </div>
  );
}

/** ikon ulti Gilgamesh. Terkunci = ikon redup dililit rantai emas + gembok emas berukir.
 *  Saat Raungan Ea dilepaskan: gembok TERBUKA & terlempar ke atas, rantai putus ke dua sisi, kilatan emas,
 *  lalu ikon Enuma Elish menyala emas terus-menerus. */
const GIL_ICON_CSS = `
@keyframes gilLockFly{0%{transform:translate(-50%,-50%) scale(1);opacity:1}30%{transform:translate(-50%,-70%) scale(1.25) rotate(-12deg);opacity:1}100%{transform:translate(-50%,-260%) scale(.6) rotate(-40deg);opacity:0}}
@keyframes gilChainL{0%{transform:translateX(0) rotate(-35deg);opacity:1}100%{transform:translateX(-26px) rotate(-70deg);opacity:0}}
@keyframes gilChainR{0%{transform:translateX(0) rotate(35deg);opacity:1}100%{transform:translateX(26px) rotate(70deg);opacity:0}}
@keyframes gilBurst{0%{transform:scale(.3);opacity:1}100%{transform:scale(2.6);opacity:0}}
@keyframes gilGlow{0%,100%{filter:drop-shadow(0 0 4px #ffd257) drop-shadow(0 0 10px rgba(255,190,60,.8))}50%{filter:drop-shadow(0 0 8px #fff1b0) drop-shadow(0 0 18px rgba(255,200,70,1))}}`;
function GilEaIcon({ unlocked, icon }: { unlocked: boolean; icon: ReactNode }) {
  const prev = useRef(unlocked);
  const [burst, setBurst] = useState(0);
  useEffect(() => {
    if (unlocked && !prev.current) setBurst((k) => k + 1);
    prev.current = unlocked;
  }, [unlocked]);
  const [anim, setAnim] = useState(false);
  useEffect(() => {
    if (!burst) return;
    setAnim(true);
    const id = window.setTimeout(() => setAnim(false), 1100);
    return () => window.clearTimeout(id);
  }, [burst]);
  return (
    <span className="relative flex size-10 items-center justify-center">
      <style>{GIL_ICON_CSS}</style>
      {unlocked ? (
        <>
          <span className="relative text-[#ffd257]" style={{ animation: "gilGlow 1.4s ease-in-out infinite" }}>{icon}</span>
          {anim && (
            <span key={burst} className="pointer-events-none absolute inset-0">
              <span className="absolute inset-0 rounded-full border-2 border-[#ffe08a]" style={{ animation: "gilBurst .7s ease-out forwards" }} />
              <span className="absolute inset-1 rounded-full bg-[#ffd257]/50" style={{ animation: "gilBurst .9s ease-out forwards" }} />
              <span className="absolute left-0 top-1/2 h-[3px] w-1/2 rounded bg-gradient-to-r from-[#b8862a] to-[#ffe08a]" style={{ animation: "gilChainL .8s ease-out forwards" }} />
              <span className="absolute right-0 top-1/2 h-[3px] w-1/2 rounded bg-gradient-to-l from-[#b8862a] to-[#ffe08a]" style={{ animation: "gilChainR .8s ease-out forwards" }} />
              <LockOpen className="absolute left-1/2 top-1/2 size-5 text-[#ffe08a] drop-shadow-[0_0_6px_rgba(255,210,90,1)]" style={{ animation: "gilLockFly 1s ease-out forwards" }} />
            </span>
          )}
        </>
      ) : (
        <>
          <span className="text-[#c9a24a] opacity-30">{icon}</span>
          {/* rantai emas menyilang */}
          <span className="pointer-events-none absolute left-0 top-1/2 h-[3px] w-full -translate-y-1/2 rotate-[35deg] rounded bg-[repeating-linear-gradient(90deg,#ffd257_0_5px,#8a5e14_5px_7px)] opacity-90" />
          <span className="pointer-events-none absolute left-0 top-1/2 h-[3px] w-full -translate-y-1/2 -rotate-[35deg] rounded bg-[repeating-linear-gradient(90deg,#ffd257_0_5px,#8a5e14_5px_7px)] opacity-90" />
          <span className="absolute flex size-6 items-center justify-center rounded-md border border-[#ffe08a] bg-gradient-to-b from-[#ffe08a] to-[#b8862a] shadow-[0_0_8px_rgba(255,200,70,0.7)]">
            <Lock className="size-3.5 text-[#4a2c06]" />
          </span>
          <KeyRound className="absolute -bottom-1 -right-1 size-3.5 text-[#ffd257] opacity-80" />
        </>
      )}
    </span>
  );
}

function Btn({
  onPress,
  onRelease,
  cd = 0,
  max = 1,
  lit = false,
  locked = false,
  size,
  pos,
  ring,
  label,
  hint,
  children,
}: {
  onPress: () => void;
  onRelease?: () => void;
  cd?: number;
  max?: number;
  lit?: boolean;
  /** logo RANTAI mengunci skill selama Pedang Hitam dikeluarkan */
  locked?: boolean;
  size: string;
  pos: string;
  ring: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  const frac = Math.min(cd / max, 1);
  const stop = (e: RPE) => {
    e.stopPropagation();
    e.preventDefault();
  };
  return (
    <Button
      variant="ghost"
      type="button"
      aria-label={label}
      onPointerDown={(e) => {
        stop(e);
        initAudio();
        onPress();
      }}
      onPointerUp={(e) => {
        stop(e);
        onRelease?.();
      }}
      onPointerLeave={() => onRelease?.()}
      onPointerCancel={() => onRelease?.()}
      onContextMenu={(e) => e.preventDefault()}
      className={`pointer-events-auto absolute ${pos} ${size} ${ring} flex touch-none items-center justify-center overflow-hidden rounded-full border-2 bg-ink/55 text-primary-foreground shadow-lg backdrop-blur-sm transition-transform active:scale-90 ${
        lit ? "ring-4 ring-primary-foreground/70" : ""
      }`}
    >
      {children}
      {cd > 0.05 && (
        <span
          className="absolute inset-0 flex items-center justify-center text-sm font-bold"
          style={{
            background: `conic-gradient(transparent ${(1 - frac) * 360}deg, oklch(0.2 0.04 265 / 0.78) 0)`,
          }}
        >
          {cd >= 1 ? Math.ceil(cd) : cd.toFixed(1)}
        </span>
      )}
      {locked && (
        // logo rantai mengunci skill selama Pedang Hitam dikeluarkan
        <span className="absolute inset-0 flex items-center justify-center bg-ink/75">
          <Link className="absolute size-[78%] rotate-45 text-[#7cc8ff]/55" />
          <Link className="absolute size-[78%] -rotate-45 text-[#7cc8ff]/55" />
          <Lock className="relative size-5 text-[#dff1ff] drop-shadow-[0_0_6px_rgba(90,180,255,1)]" />
        </span>
      )}
      {hint && (
        <span className="absolute bottom-0.5 hidden text-[9px] font-bold tracking-wider text-primary-foreground/80 pointer-fine:block">
          {hint}
        </span>
      )}
    </Button>
  );
}

/** Joystick mengambang: sentuh di mana saja pada area kiri bawah, pangkal joystick muncul di titik sentuh. */
function Joystick() {
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const id = useRef(-1);
  const origin = useRef({ x: 0, y: 0 });
  const place = (x: number, y: number, active: boolean) => {
    const el = base.current;
    if (!el) return;
    if (active) { el.style.left = `${x}px`; el.style.top = `${y}px`; el.style.bottom = "auto"; el.style.opacity = "1"; el.style.transform = "translate(-50%, -50%)"; }
    else { el.style.left = ""; el.style.top = ""; el.style.bottom = ""; el.style.opacity = ""; el.style.transform = ""; }
  };
  const set = (e: RPE<HTMLDivElement>) => {
    let dx = e.clientX - origin.current.x;
    let dy = e.clientY - origin.current.y;
    const l = Math.hypot(dx, dy);
    if (l > JOY_R) { dx *= JOY_R / l; dy *= JOY_R / l; }
    // zona mati kecil agar karakter tidak bergeser tanpa sengaja
    const dead = l < 6 ? 0 : 1;
    joy.x = (dx / JOY_R) * dead;
    joy.y = (-dy / JOY_R) * dead;
    if (knob.current) knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  const end = (e: RPE<HTMLDivElement>) => {
    if (e.pointerId !== id.current) return;
    id.current = -1;
    joy.x = joy.y = 0;
    if (knob.current) knob.current.style.transform = "";
    place(0, 0, false);
  };
  return (
    <div
      aria-label="Area joystick gerak"
      className="combat-joy pointer-events-auto absolute h-[52%] w-[42%] touch-none pointer-fine:hidden"
      onPointerDown={(e) => {
        if (id.current !== -1) return;
        e.stopPropagation();
        initAudio();
        id.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        const r = e.currentTarget.getBoundingClientRect();
        origin.current = { x: e.clientX, y: e.clientY };
        place(e.clientX - r.left, e.clientY - r.top, true);
        set(e);
      }}
      onPointerMove={(e) => {
        if (e.pointerId === id.current) set(e);
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div
        ref={base}
        className="pointer-events-none absolute bottom-7 left-7 flex size-32 items-center justify-center rounded-full border-2 border-primary-foreground/35 bg-ink/25 opacity-60 backdrop-blur-[2px]"
      >
        <div
          ref={knob}
          className="size-13 rounded-full border-2 border-primary-foreground/80 bg-primary-foreground/40 shadow-lg"
        />
      </div>
    </div>
  );
}

function Overlay({
  title,
  sub,
  cta,
  onCta,
  children,
}: {
  title: string;
  sub: string;
  cta: string;
  onCta?: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="pointer-events-auto absolute inset-0 overflow-y-auto overscroll-contain bg-linear-to-b from-ink/30 via-ink/55 to-ink/85 text-center text-primary-foreground">
      <div className="overlay-shell mx-auto flex min-h-full w-full max-w-3xl flex-col items-center justify-center gap-4 px-6 py-5">
        <p className="text-xs font-bold tracking-[0.35em] text-holy uppercase">{sub}</p>
        <h1 className="overlay-title max-w-full font-display font-bold tracking-wide break-words drop-shadow-lg">{title}</h1>
        {children}
        <Button
          variant="ghost"
          type="button"
          onClick={() => (onCta ? onCta() : begin())}
          className="overlay-cta mt-1 rounded-full border-2 border-holy bg-holy/90 px-10 py-3 font-display text-lg font-bold tracking-widest text-ink shadow-xl transition-transform hover:scale-105 active:scale-95"
        >
          {cta}
        </Button>
      </div>
    </div>
  );
}

/** Lobby: pilih maks 3 hero untuk party + daftar hero untuk dimasukkan / dikeluarkan. */
function PartyPicker() {
  const { t } = useT();
  const party = useHud((st) => st.party);
  const kingOpen = isKingUnlocked();
  const isLocked = (i: number) => i === KING_HERO && !kingOpen;
  const members = party.filter((i) => !isLocked(i));
  const commit = (next: number[]) => { saveParty(next); useHud.setState({ party: next }); game.party = [...next]; };
  const kick = (i: number) => commit(members.filter((m) => m !== i));
  const join = (i: number) => {
    if (isLocked(i) || members.includes(i)) return;
    // party penuh: hero terakhir digantikan agar tetap 3
    commit(members.length >= PARTY_SIZE ? [...members.slice(0, PARTY_SIZE - 1), i] : [...members, i]);
  };
  // penampil detail hero 3D (perdekat sampai wajah, putar, ganti pose)
  const [view, setView] = useState<number | null>(null);
  const firstOpen = HEROES.findIndex((_, i) => !isLocked(i));
  return (
    <div className="w-full rounded-2xl border border-holy/15 bg-ink/50 p-3 text-start">
      {view !== null && <HeroViewer start={view} allowed={(i) => !isLocked(i)} onClose={() => setView(null)} />}
      <button type="button" onClick={() => setView(members[0] ?? Math.max(0, firstOpen))}
        className="mb-2 flex w-full items-center justify-center gap-2 rounded-xl border border-holy/60 bg-holy/15 py-2 font-display text-[11px] font-black tracking-[0.2em] text-holy active:scale-[0.98]">
        <Eye className="size-4" /> {t("viewHero")}
      </button>
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5 font-display text-xs font-black tracking-[0.2em] text-holy">
          <Users className="size-3.5" /> {t("partyCount")} ({members.length}/{PARTY_SIZE})
        </span>
        <span className="text-[10px] text-primary-foreground/60">{t("tapHero")}</span>
      </div>
      {/* 3 slot party */}
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: PARTY_SIZE }, (_, slot) => {
          const i = members[slot];
          const h = i !== undefined ? HEROES[i] : undefined;
          const L = i !== undefined ? LOOK[i] : undefined;
          if (!h || !L || i === undefined) {
            return (
              <div key={slot} className="flex h-16 flex-col items-center justify-center rounded-xl border border-dashed border-primary-foreground/30 bg-ink/40 text-primary-foreground/50">
                <Plus className="size-4" />
                <span className="text-[9px] font-bold">{t("slot")} {slot + 1}</span>
              </div>
            );
          }
          return (
            <button
              key={slot}
              type="button"
              onClick={() => kick(i)}
              aria-label={`Keluarkan ${h.name} dari party`}
              className={`relative flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl border-2 ${L.ring} bg-ink/80 px-1 transition-transform active:scale-95`}
            >
              <span className="absolute top-1 left-1.5 text-[9px] font-black text-primary-foreground/70">{slot + 1}</span>
              <X className="absolute top-1 right-1 size-3 text-primary-foreground/60" />
              <L.icon className={`size-5 ${L.text}`} />
              <span className="w-full truncate text-center text-[10px] font-bold">{h.name}</span>
            </button>
          );
        })}
      </div>
      {/* daftar hero */}
      <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {HEROES.map((h, i) => {
          const L = LOOK[i];
          if (!L) return null;
          const locked = isLocked(i), inParty = members.includes(i);
          return (
            <div key={h.name} className="relative">
            <button
              type="button"
              disabled={locked}
              onClick={() => (inParty ? kick(i) : join(i))}
              aria-pressed={inParty}
              aria-label={locked ? "Hero terkunci" : inParty ? `Keluarkan ${h.name}` : `Masukkan ${h.name}`}
              className={`flex min-h-12 w-full flex-col items-center justify-center rounded-lg border px-1 py-1 transition-all active:scale-95 ${
                inParty ? `${L.ring} bg-primary-foreground/10` : "border-primary-foreground/15 bg-ink/50"
              } ${locked ? "opacity-50" : ""}`}
            >
              {locked ? <Lock className="size-3.5 text-holy" /> : <L.icon className={`size-3.5 ${L.text}`} />}
              <span className="w-full truncate text-center text-[9px] font-bold">{locked ? "???" : h.name}</span>
              <span className={`text-[8px] font-bold ${inParty ? "text-holy" : "text-primary-foreground/50"}`}>
                {locked ? `${t("floor")} ${SECRET_STAGE}` : inParty ? t("inParty") : t("join")}
              </span>
            </button>
            {!locked && (
              <button type="button" onClick={() => setView(i)} aria-label={`Lihat detail ${h.name}`}
                className="absolute top-0.5 right-0.5 flex size-5 items-center justify-center rounded-full border border-holy/50 bg-ink/90 text-holy active:scale-90">
                <Eye className="size-3" />
              </button>
            )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

type MenuPanel = "home" | "chapter" | "party" | "settings" | "practice";

function Slider({ label, value, onChange, left, right }: { label: string; value: number; onChange: (v: number) => void; left: string; right: string }) {
  return (
    <label className="flex w-full flex-col gap-1 text-start">
      <span className="flex items-center justify-between text-[11px] font-bold tracking-widest text-primary-foreground/85">
        {label}<span className="font-mono text-holy">{Math.round(value * 100)}%</span>
      </span>
      <input type="range" min={0} max={100} step={1} value={Math.round(value * 100)} onChange={(e) => onChange(Number(e.target.value) / 100)} className="lobby-range w-full" aria-label={label} dir="ltr" />
      <span className="flex justify-between text-[9px] text-primary-foreground/50"><span>{left}</span><span>{right}</span></span>
    </label>
  );
}
function SectionTitle({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-widest text-holy">{icon}{children}</p>;
}
const CULTURE_TINT: Record<Culture, string> = {
  babylonian: "text-sky-300 border-sky-400/50", arabian: "text-amber-300 border-amber-400/50",
  desert: "text-orange-300 border-orange-400/50", sufi: "text-emerald-300 border-emerald-400/50",
  egyptian: "text-yellow-300 border-yellow-400/50", levantine: "text-rose-300 border-rose-400/50", nabataean: "text-red-300 border-red-400/50",
  sufidb: "text-teal-300 border-teal-400/50",
};

/** Pengaturan: grafis, penerangan, volume, musik + pilihan lagu tema lobby, bahasa, FPS. Tersimpan otomatis. */
function SettingsPanel() {
  const st = useSettings();
  const { t } = useT();
  const now = useLobby((l) => l.track);
  const QL = [t("qLow"), t("qMid"), t("qHigh"), t("qUltra")];
  const QH = [t("qHint0"), t("qHint1"), t("qHint2"), t("qHint3")];
  const pick = (i: number) => { st.set({ lobbyTrack: i }); if (i >= 0) { initAudio(); playLobbyTrack(i); } };
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-1.5 text-start">
        <SectionTitle icon={<Languages className="size-3.5" />}>{t("language")}</SectionTitle>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
          {LANGS.map((l) => (
            <button key={l} type="button" onClick={() => st.set({ lang: l })}
              className={`rounded-lg border px-1 py-2 text-[11px] font-bold active:scale-95 ${st.lang === l ? "border-holy bg-holy text-ink" : "border-primary-foreground/20 bg-ink/70 text-primary-foreground/85"}`}>
              {LANG_NAME[l]}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5 text-start">
        <SectionTitle icon={<Monitor className="size-3.5" />}>{t("gfx")}</SectionTitle>
        <div className="grid grid-cols-4 gap-1.5">
          {QL.map((q, i) => (
            <button key={i} type="button" onClick={() => st.set({ quality: i as Quality })}
              className={`rounded-lg border py-2 font-display text-[11px] font-black tracking-wider active:scale-95 ${st.quality === i ? "border-holy bg-holy text-ink" : "border-primary-foreground/25 bg-ink/70 text-primary-foreground/80"}`}>
              {q}
            </button>
          ))}
        </div>
        <p className="text-[10px] leading-snug text-primary-foreground/60">{QH[st.quality]} {t("qNote")}</p>
      </div>
      <div className="flex flex-col gap-1.5 text-start">
        <SectionTitle icon={<Sun className="size-3.5" />}>{t("arenaTime")}</SectionTitle>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
          {([[-1, t("tAuto")], [0, t("tDawn")], [1, t("tNoon")], [2, t("tMorning")], [3, t("tNight")], [4, t("tMidnight")]] as const).map(([v, lbl]) => (
            <button key={v} type="button" onClick={() => st.set({ oasisTime: v })}
              className={`rounded-lg border px-1 py-2 text-[10px] font-bold leading-tight active:scale-95 ${st.oasisTime === v ? "border-holy bg-holy text-ink" : "border-primary-foreground/20 bg-ink/70 text-primary-foreground/85"}`}>
              {lbl}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {([["weatherRain", t("tRain")], ["weatherFog", t("tFog")]] as const).map(([k, lbl]) => (
            <button key={k} type="button" aria-pressed={st[k]} onClick={() => st.set({ [k]: !st[k] })}
              className={`rounded-lg border px-1 py-2 text-[10px] font-bold leading-tight active:scale-95 ${st[k] ? "border-holy bg-holy text-ink" : "border-primary-foreground/20 bg-ink/70 text-primary-foreground/85"}`}>
              {lbl}
            </button>
          ))}
        </div>
        <p className="text-[10px] leading-snug text-primary-foreground/60">{t("arenaTimeSub")}</p>
      </div>
      <Slider label={t("bright")} value={st.brightness} onChange={(v) => st.set({ brightness: v })} left={t("dark")} right={t("light")} />
      <Slider label={t("volume")} value={st.volume} onChange={(v) => st.set({ volume: v })} left={t("mute")} right={t("loud")} />
      <label className="flex items-center justify-between rounded-lg border border-primary-foreground/20 bg-ink/60 px-3 py-2 text-[11px] font-bold tracking-widest">
        <span className="flex flex-col text-start">{t("music")}<span className="text-[9px] font-normal tracking-normal text-primary-foreground/55">{t("musicSub")}</span></span>
        <input type="checkbox" checked={st.music} onChange={(e) => {
          const on = e.target.checked;
          st.set({ music: on });
          setMusicEnabled(on);
          if (on && useHud.getState().phase === "menu") { initAudio(); startLobbyMusic(); }
        }} className="size-4 accent-amber-400" aria-label={t("music")} />
      </label>
      <div className="flex flex-col gap-1.5 text-start">
        <SectionTitle icon={<Music className="size-3.5" />}>{t("lobbyMusic")}</SectionTitle>
        <p className="text-[10px] leading-snug text-primary-foreground/55">{t("lobbyMusicSub")}</p>
        <button type="button" onClick={() => pick(-1)}
          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px] font-bold active:scale-[0.98] ${st.lobbyTrack < 0 ? "border-holy bg-holy/20 text-holy" : "border-primary-foreground/20 bg-ink/60"}`}>
          <Shuffle className="size-3.5" /> {t("shuffle")}
        </button>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {LOBBY_TRACK_INFO.map((tk, i) => (
            <button key={tk.name} type="button" onClick={() => pick(i)} disabled={!st.music}
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-start active:scale-[0.98] disabled:opacity-40 ${st.lobbyTrack === i ? "border-holy bg-holy/20" : "border-primary-foreground/15 bg-ink/60"}`}>
              <span className={`flex size-7 shrink-0 items-center justify-center rounded-md border bg-ink/80 ${CULTURE_TINT[tk.culture]}`}>
                {now === i ? <span className="tob-eq" data-on="true"><i /><i /><i /></span> : <Music className="size-3.5" />}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[11px] font-bold" dir="ltr">{tk.name}</span>
                <span className={`block text-[9px] font-bold tracking-widest uppercase ${CULTURE_TINT[tk.culture].split(" ")[0]}`}>{CULTURE_LABEL[tk.culture]}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <label className="flex items-center justify-between rounded-lg border border-primary-foreground/20 bg-ink/60 px-3 py-2 text-[11px] font-bold tracking-widest">
        {t("fps")}
        <input type="checkbox" checked={st.showFps} onChange={(e) => st.set({ showFps: e.target.checked })} className="size-4 accent-amber-400" />
      </label>
      <CreditsButton />
    </div>
  );
}

/** tombol kecil Credit — siapa pembuat game ini. */
function CreditsButton() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className="mx-auto mt-1 flex items-center gap-1.5 rounded-full border border-holy/40 bg-ink/60 px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-holy/90 active:scale-95">
        <Sparkles className="size-3" /> {t("credits")}
      </button>
      {open && createPortal(
        <div className="pointer-events-auto fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-6 backdrop-blur-sm" role="dialog" aria-label={t("credits")} onClick={() => setOpen(false)}>
          <div className="tob-glass relative w-full max-w-xs rounded-2xl border border-holy/50 px-6 py-6 text-center" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setOpen(false)} aria-label={t("close")} className="absolute top-2 end-2 flex size-7 items-center justify-center rounded-full border border-primary-foreground/25 text-primary-foreground/80 active:scale-90"><X className="size-3.5" /></button>
            <p className="font-display text-[10px] font-black tracking-[0.35em] text-holy/80">{t("credits")}</p>
            <div className="mx-auto my-3 h-px w-24 bg-gradient-to-r from-transparent via-holy to-transparent" />
            <p className="text-[10px] tracking-[0.25em] text-primary-foreground/60 uppercase">{t("createdBy")}</p>
            <p className="mt-2 font-display text-lg font-black tracking-wide text-primary-foreground" dir="ltr">Firman Maula Rosyadi</p>
            <p className="my-1 text-sm text-pink-300">&amp;</p>
            <p className="font-display text-lg font-black tracking-wide text-[#a6ec5c]" dir="ltr">Rukkhadevata</p>
            <p className="mt-3 text-[10px] italic text-primary-foreground/60">{t("withLove")} 💞</p>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

/** Pemutar musik lobby (kanan bawah): budaya, judul, ekualiser, lagu sebelum/berikut. */
function NowPlaying() {
  const { t } = useT();
  const music = useSettings((s) => s.music);
  const { track, playing, fileMissing } = useLobby();
  const info = LOBBY_TRACK_INFO[track] ?? LOBBY_TRACK_INFO[0]!;
  const skip = (d: 1 | -1) => { initAudio(); if (useSettings.getState().lobbyTrack >= 0) useSettings.getState().set({ lobbyTrack: -1 }); skipLobbyTrack(d); };
  return (
    <div className="tob-glass pointer-events-auto flex items-center gap-2 rounded-2xl px-2.5 py-1.5" dir="ltr">
      <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg border bg-ink/80 ${CULTURE_TINT[info.culture]}`}>
        <span className="tob-eq" data-on={playing && music ? "true" : "false"}><i /><i /><i /><i /></span>
      </span>
      <span className="min-w-0 max-w-[11rem]">
        <span className="block text-[8px] font-bold tracking-[0.25em] text-holy/80">{!music ? t("musicOff") : playing ? t("nowPlaying") : t("tapForMusic")}</span>
        <span className="block truncate font-display text-[11px] font-black">{info.name}</span>
        {info.file && fileMissing && <span className="block truncate text-[7px] text-primary-foreground/60">versi orisinal · taruh file di public{info.file}</span>}
        <span className={`block text-[8px] font-bold tracking-widest uppercase ${CULTURE_TINT[info.culture].split(" ")[0]}`}>{CULTURE_LABEL[info.culture]}</span>
      </span>
      <button type="button" aria-label="Previous" disabled={!music} onClick={() => skip(-1)} className="flex size-7 items-center justify-center rounded-full border border-primary-foreground/20 active:scale-90 disabled:opacity-40"><SkipBack className="size-3.5" /></button>
      <button type="button" aria-label="Next" disabled={!music} onClick={() => skip(1)} className="flex size-7 items-center justify-center rounded-full border border-holy/50 text-holy active:scale-90 disabled:opacity-40"><SkipForward className="size-3.5" /></button>
    </div>
  );
}


/** latar = arena 3D sesuai lagu tema, logo + menu ubin di kiri,
 *  panel kaca di kanan, party & pemutar musik di dok bawah. Arab otomatis RTL. */
function MainMenu() {
  const [data] = useState<OfflineData>(() => getOfflineData());
  const [cleared] = useState<number[]>(() => getClearedChapters());
  const [panel, setPanel] = useState<MenuPanel>("home");
  // MODE LIHAT PEMANDANGAN — tombol mata menyembunyikan SEMUA tombol & panel lobby → pemandangan Uruk penuh.
  //  Ketuk di mana saja (atau tombol mata kecil) untuk menampilkan menu lagi.
  const [viewOnly, setViewOnly] = useState(false);
  const { t, rtl } = useT();
  const curtain = useLobby((l) => l.curtain);
  const party = useHud((st) => st.party);
  const partyNames = party.map((i) => HEROES[i]?.name).filter(Boolean).join(" · ") || t("noHero");
  // MUSIK LOBBY: putar saat Main Menu tampil (termasuk kembali dari pause/tamat). Bila browser menahan
  // AudioContext (autoplay policy), musik dinyalakan pada klik/sentuhan/tombol pertama di lobby.
  useEffect(() => {
    startLobbyMusic();
    const kick = () => { if (!isLobbyMusicPlaying()) startLobbyMusic(); };
    window.addEventListener("pointerdown", kick);
    window.addEventListener("keydown", kick);
    window.addEventListener("touchstart", kick);
    return () => {
      window.removeEventListener("pointerdown", kick);
      window.removeEventListener("keydown", kick);
      window.removeEventListener("touchstart", kick);
      // meninggalkan lobby (MULAI / LANJUT / TES WORLD BOSS) → fade-out 0.8 detik
      stopLobbyMusic(0.8);
    };
  }, []);
  const title = panel === "practice" ? t("training") : panel === "chapter" ? t("chooseChapter") : panel === "party" ? t("heroParty") : panel === "settings" ? t("settings") : "";
  const open = (id: MenuPanel) => { initAudio(); setPanel(panel === id ? "home" : id); };
  const tile = (id: MenuPanel, icon: ReactNode, label: string, sub?: string) => (
    <button type="button" onClick={() => open(id)} data-on={panel === id}
      className="tob-tile lobby-tile group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-start active:scale-[0.98]">
      <span className="tob-icon lobby-tile-icon flex size-9 shrink-0 items-center justify-center rounded-lg text-holy">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[13px] font-black tracking-[0.16em] text-primary-foreground">{label}</span>
        {sub && <span className="block truncate text-[10px] text-primary-foreground/55">{sub}</span>}
      </span>
      <ChevronRight className={`size-4 shrink-0 text-holy/60 transition-transform group-hover:translate-x-0.5 ${rtl ? "rotate-180" : ""}`} />
    </button>
  );

  if (viewOnly)
    return (
      <div className="lobby pointer-events-auto absolute inset-0" onClick={() => setViewOnly(false)} role="button" aria-label="Tampilkan menu">
        <div aria-hidden className={`tob-curtain pointer-events-none absolute inset-0 z-20 bg-[#05060f] ${curtain ? "opacity-100" : "opacity-0"}`} />
        <button type="button" onClick={(e) => { e.stopPropagation(); setViewOnly(false); }} aria-label="Tampilkan menu"
          className="absolute top-[max(.6rem,env(safe-area-inset-top))] right-[max(.75rem,env(safe-area-inset-right))] z-30 flex size-9 items-center justify-center rounded-full bg-black/25 text-holy/70 active:scale-90">
          <EyeOff className="size-4" />
        </button>
      </div>
    );

  return (
    <div className="lobby pointer-events-auto absolute inset-0 text-primary-foreground" dir={rtl ? "rtl" : "ltr"}>
      {/* tirai saat latar lobby berganti (arena baru dibangun di baliknya) */}
      <div aria-hidden className={`tob-curtain pointer-events-none absolute inset-0 z-20 bg-[#05060f] ${curtain ? "opacity-100" : "opacity-0"}`} />
      {/* vignette: teks terbaca, pemandangan tetap terlihat di tengah */}
      <div aria-hidden className={`pointer-events-none absolute inset-0 ${rtl ? "bg-linear-to-l" : "bg-linear-to-r"} from-[#05060f]/90 via-[#05060f]/35 to-transparent`} />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-[#05060f]/80 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-linear-to-b from-[#05060f]/60 to-transparent" />

      <aside className="lobby-side relative z-10 flex h-full flex-col justify-center gap-2">
        <div className="flex items-center gap-2.5">
          <span className="lobby-emblem shrink-0"><Emblem size={58} /></span>
          <div className="min-w-0">
            <p className="lobby-tagline text-[9px] font-bold tracking-[0.35em] text-holy/90 uppercase">{t("tagline")}</p>
            <h1 className="lobby-title tob-title font-display font-black" dir="ltr">TALES OF<br />BABYLONIA</h1>
          </div>
        </div>
        <div className="tob-rule" />
        {data.highestWave > 1 && (
          <p className="lobby-record inline-flex items-center gap-1.5 text-[10px] text-holy/90">
            <Trophy className="size-3.5" /> {t("record")} {data.highestWave} · {t("chaptersDone")} {cleared.length}/{CHAPTERS.length}
          </p>
        )}
        <button type="button" onClick={() => open("chapter")}
          className="tob-play lobby-play mt-1 flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#fff2c4]/60 py-3 font-display text-ink active:scale-[0.98]">
          <Play className="size-5 fill-ink" />
          <span className="flex flex-col items-start leading-none">
            <span className="text-base font-black tracking-[0.25em]">{t("play")}</span>
            <span className="mt-0.5 text-[9px] font-bold tracking-wider opacity-80">{t("playSub")}</span>
          </span>
        </button>
        <nav className="flex flex-col gap-1.5">
          {tile("party", <Users className="size-4" />, t("heroParty"), partyNames)}
          {tile("practice", <Target className="size-4" />, t("training"), t("trainingSub"))}
          {/* tombol JELAJAH URUK dihapus — eksplorasi kini lewat MAIN → Chapter Babylonia */}
          {tile("settings", <Settings2 className="size-4" />, t("settings"), t("settingsSub"))}
          {/* TES WORLD BOSS dipindah ke GYM (Latihan) bersama Enkidu */}
        </nav>
        <p className="lobby-hint hidden text-[9px] leading-snug text-primary-foreground/50 pointer-fine:block">{t("controls")}</p>
      </aside>

      {/* tombol cepat kanan atas */}
      <div className={`absolute top-[max(.6rem,env(safe-area-inset-top))] z-10 flex gap-1.5 ${rtl ? "left-[max(.75rem,env(safe-area-inset-left))]" : "right-[max(.75rem,env(safe-area-inset-right))]"} ${panel !== "home" ? "hidden" : ""}`}>
        <button type="button" onClick={() => { setPanel("home"); setViewOnly(true); }} aria-label="Lihat pemandangan" title="Lihat pemandangan" className="tob-glass flex size-9 items-center justify-center rounded-full text-holy active:scale-90"><Eye className="size-4" /></button>
        <button type="button" onClick={triggerLandscapeFullscreen} aria-label={t("fullscreen")} className="tob-glass flex size-9 items-center justify-center rounded-full text-holy active:scale-90"><Maximize className="size-4" /></button>
        <button type="button" onClick={() => open("settings")} aria-label={t("settings")} className="tob-glass flex size-9 items-center justify-center rounded-full text-holy active:scale-90"><Globe className="size-4" /></button>
      </div>

      {/* dok bawah: party & pemutar musik */}
      <div className="lobby-dock absolute z-10 flex items-end justify-between gap-2" dir="ltr">
        {/* dok party dihapus — party & hero cukup di menu PARTY */}
        <div className={rtl ? "me-auto" : "ms-auto"}><NowPlaying /></div>
      </div>

      {panel !== "home" && (
        <section className="lobby-panel tob-glass absolute z-10 flex flex-col overflow-hidden rounded-2xl">
          <header className="flex shrink-0 items-center justify-between gap-2 border-b border-holy/15 bg-linear-to-r from-holy/10 to-transparent px-4 py-2.5">
            <h2 className="font-display text-sm font-black tracking-[0.25em] text-holy">{title}</h2>
            <button type="button" onClick={() => setPanel("home")} aria-label={t("close")} className="flex size-7 items-center justify-center rounded-full border border-primary-foreground/25 active:scale-95">
              <X className="size-4" />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3">
            {panel === "party" && <PartyPicker />}
            {panel === "settings" && <SettingsPanel />}
            {panel === "practice" && <div dir="ltr"><PracticePanel /></div>}
            {panel === "chapter" && (
              // MODE LANTAI 1–100 DINONAKTIFKAN SEMENTARA. Data kroco, mini boss, elite & world boss tetap utuh
              //  di rules.ts/engine.ts (CHAPTERS, ENEMY_STATS, BOSSES, …) sebagai DATA CADANGAN — hanya tidak ditampilkan.
              //  Satu-satunya chapter: BABYLONIA → Eksplorasi Kota Uruk.
              <div className="flex flex-col gap-2.5">
                <div role="button" tabIndex={0}
                  onClick={() => { initAudio(); withLoading(LG("Chapter Babylonia"), LG("Eksplorasi Kota Uruk"), () => beginExplore()); }}
                  onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); initAudio(); withLoading(LG("Chapter Babylonia"), LG("Eksplorasi Kota Uruk"), () => beginExplore()); } }}
                  className="chapter-card relative flex cursor-pointer flex-col gap-2 overflow-hidden rounded-2xl border border-[#ffd257]/50 bg-linear-to-br from-[#3a2a10]/80 via-ink/70 to-[#0e1a3a]/80 p-3 text-start shadow-[0_0_18px_rgba(251,191,36,0.18)] transition hover:brightness-110 active:scale-[0.98]">
                  <div className="flex items-center gap-2.5">
                    <div className="tob-icon flex size-11 shrink-0 items-center justify-center rounded-xl"><Compass className="size-5" /></div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[9px] font-bold tracking-[0.28em] uppercase opacity-90">{LG("Chapter Babylonia")}</p>
                      <p className="font-display text-sm leading-tight font-black text-primary-foreground">{LG("Eksplorasi Kota Uruk")}</p>
                    </div>
                  </div>
                  <p className="text-[10px] text-primary-foreground/70">{LG("Istana Raja Gilgamesh, Kuil Agung Anu, pasar & ladang")}</p>
                  <button type="button" onClick={(ev) => { ev.stopPropagation(); initAudio(); withLoading(LG("Chapter Babylonia"), LG("Eksplorasi Kota Uruk"), () => beginExplore()); }}
                    className="tob-play mt-auto flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#fff2c4]/50 px-3 py-2 font-display text-[10px] font-black tracking-[0.15em] text-ink active:scale-95">
                    <Compass className="size-3.5" /> {t("enter")}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

/** layar TAMAT setelah World Boss chapter dikalahkan. */
function ChapterClear({ wave, onLobby }: { wave: number; onLobby: () => void }) {
  const c = chapterOf(wave);
  const next = CHAPTERS.find((x) => x.id === c.id + 1);
  const { t, rtl } = useT();
  useEffect(() => { markChapterCleared(c.id); }, [c.id]);
  return (
    <div dir={rtl ? "rtl" : "ltr"} className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center gap-4 overflow-y-auto bg-ink/90 px-6 py-5 text-center text-primary-foreground">
      <p className="text-xs font-bold tracking-[0.35em] text-holy uppercase">{t("chapter")} {c.id} · {c.name}</p>
      <h1 className="font-display text-5xl font-black tracking-[0.2em] text-holy drop-shadow-lg sm:text-6xl">{t("theEnd")}</h1>
      <p className="max-w-sm text-sm text-primary-foreground/85">{c.boss} {t("conquered")}</p>
      <div className="flex w-full max-w-xs flex-col gap-2">
        {next && (
          <Button
            type="button"
            onClick={() => startChapterAt(next, next.from)}
            className="rounded-xl border border-holy bg-holy py-5 font-display text-sm font-black tracking-wider text-ink active:scale-95"
          >
            {t("nextChapter")} {next.id} · {t("floor")} {next.from}
          </Button>
        )}
        <Button type="button" variant="outline" onClick={onLobby} className="rounded-xl border-primary-foreground/30 bg-ink/60 py-4 font-display text-xs font-bold text-primary-foreground">
          <Home className="size-4" /> {t("toLobby")}
        </Button>
      </div>
    </div>
  );
}

export function Hud() {
  const s = useHud();
  const { t, rtl, lang } = useT();
  // atribut <html lang> mengikuti bahasa pilihan (font sistem CJK/Arab & pembaca layar)
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const [flash, setFlash] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [showBuffs, setShowBuffs] = useState(false);
  const lastHp = useRef(s.hp);

  useEffect(() => {
    if (s.hp < lastHp.current - 1) setFlash(true);
    lastHp.current = s.hp;
  }, [s.hp]);

  useEffect(() => {
    if (!flash) return undefined;
    const t = setTimeout(() => setFlash(false), 160);
    return () => clearTimeout(t);
  }, [flash]);

  useEffect(() => {
    if (s.phase !== "playing" && !isPaused) {
      held.touch = held.mouse = false;
      document.exitPointerLock?.();
    }
  }, [s.phase, isPaused]);

  useEffect(() => {
    if (s.phase === "playing" && s.wave > 1 && !game.practice) {
      saveOfflineWave(s.wave);
    }
  }, [s.phase, s.wave]);

  const handlePause = () => {
    initAudio();
    held.touch = held.mouse = false;
    document.exitPointerLock?.();
    game.phase = "menu";
    useHud.setState({ paused: true });
    setIsPaused(true);
  };

  const handleResume = () => {
    initAudio();
    game.phase = "playing";
    useHud.setState({ phase: "playing", paused: false });
    setIsPaused(false);
  };

  const handleRestartWave = () => {
    initAudio();
    setIsPaused(false);
    useHud.setState({ paused: false });
    if (game.practice) { beginPractice(game.practice.mode); return; }
    begin(game.wave, game.chapterEnd);
  };

  const handleExitToMenu = () => {
    initAudio();
    startLobbyMusic(); // kembali ke lobby → musik lobby menyala lagi
    setIsPaused(false);
    if (game.practice) leavePractice();
    game.phase = "menu";
    useHud.setState({ phase: "menu", paused: false });
  };

  if (s.phase === "menu" && !isPaused) {
    return (
      <div className="absolute inset-0">
        <LandscapePrompt />
        <MainMenu />
      </div>
    );
  }

  if (s.phase === "chapter")
    return (
      <div className="absolute inset-0">
        <ChapterClear wave={s.wave} onLobby={handleExitToMenu} />
      </div>
    );

  if (isPaused) {
    return (
      <div dir={rtl ? "rtl" : "ltr"} className="pause-shell pointer-events-auto absolute inset-0 z-50 flex flex-col items-center justify-center gap-4 overflow-y-auto overscroll-contain bg-ink/85 px-4 py-4 text-center text-primary-foreground backdrop-blur-md">
        <div className="inline-flex items-center gap-2 rounded-full border border-holy/40 bg-holy/10 px-4 py-1 text-xs font-bold tracking-widest text-holy uppercase">
          <Pause className="size-3.5 fill-holy" />
          <span>{t("paused")}</span>
        </div>

        <h2 className="font-display text-4xl font-black tracking-wider text-primary-foreground sm:text-5xl">
          {t("pauseTitle")}
        </h2>

        <div className="rounded-2xl border border-primary-foreground/20 bg-ink/60 px-6 py-2.5 text-xs text-primary-foreground/80">
          <p>
            {s.practice ? <>Arena Latihan · <strong className="text-holy">{s.practice.mode === "dummy" ? "Samsak Enkidu" : "Duel Enkidu"}</strong></> : <>{t("battle")}: <strong className="text-holy">{t("floor")} {s.wave}</strong> · {t("enemiesLeft")}: <strong>{s.left}</strong></>}
          </p>
          <p className="mt-1">
            {t("hero")}: <strong>{HEROES[s.active]?.name}</strong> ({HEROES[s.active]?.element})
          </p>
        </div>

        <div className="flex w-full max-w-xs flex-col gap-2.5">
          <Button
            type="button"
            onClick={handleResume}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-holy bg-holy py-5 font-display text-base font-bold text-ink shadow-lg hover:bg-holy/90 active:scale-95"
          >
            <Play className="size-4 fill-ink" />
            <span>{t("resumeGame")}</span>
          </Button>

          <Button
            variant="outline"
            type="button"
            onClick={triggerLandscapeFullscreen}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-holy/40 bg-holy/10 py-4 font-display text-xs font-bold tracking-wider text-holy hover:bg-holy/20 active:scale-95"
          >
            <Maximize className="size-4" />
            <span>{t("fullscreen")}</span>
          </Button>

          <Button
            variant="outline"
            type="button"
            onClick={handleRestartWave}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-primary-foreground/30 bg-ink/60 py-4 font-display text-xs font-semibold text-primary-foreground hover:bg-ink active:scale-95"
          >
            <RotateCcw className="size-4" />
            <span>{s.practice ? t("retryTraining") : `${t("retryStage")} ${s.wave}`}</span>
          </Button>

          <Button
            variant="destructive"
            type="button"
            onClick={handleExitToMenu}
            className="flex w-full items-center justify-center gap-2 rounded-xl py-4 font-display text-xs font-semibold active:scale-95"
          >
            <Home className="size-4" />
            <span>{t("toMenu")}</span>
          </Button>
        </div>
      </div>
    );
  }

  if (s.phase === "dead")
    return (
      <Overlay
        title={t("fallen")}
        sub={`${t("floor")} ${s.wave} · ${s.kills} ${t("enemiesDefeated")}`}
        cta={`${t("retryFloor")} ${s.wave}`}
        onCta={() => (s.bossTest ? begin() : startChapterAt(chapterOf(s.wave), s.wave))}
      >
        {s.stacks > 0 && <p className="text-sm text-holy">Boss Slayer Ascension ×{s.stacks}</p>}
        <button type="button" onClick={handleExitToMenu} className="text-xs text-primary-foreground/70 underline">{t("toLobby")}</button>
      </Overlay>
    );

  if (s.phase === "victory")
    return (
      <Overlay
        title={LG(s.kingWin ? "Trial of Humanity Dimenangkan" : s.bossTest ? "World Boss Ditaklukkan" : "Dunia Babylonia Selamat")}
        sub={`${t("stageClear")} · ${t("floor")} ${s.wave} · ${s.kills} ${t("enemiesDefeated")}`}
        cta={t("toLobby")}
        onCta={() => { if (s.kingWin) markChapterCleared(CHAPTERS[CHAPTERS.length - 1]!.id); handleExitToMenu(); }}
      >
        {!s.kingWin && <BossTestMenu />}
        <p className="max-w-sm text-sm text-primary-foreground/90">
          {s.kingWin
            ? <><span className="block font-display text-base italic text-holy">“{LG(KING.text.win)}”</span><span className="mt-2 block">{LG("Gilgamesh (Sovereign) kini terbuka permanen di tim-mu.")}</span></>
            : s.bossTest
            ? LG("Latihan selesai")
            : LG("Keempat World Boss telah ditaklukkan dan cahaya fajar kembali menyinari arena langit.")}
        </p>
        {s.stacks > 0 && <p className="text-sm font-bold text-holy">Boss Slayer Ascension ×{s.stacks}</p>}
      </Overlay>
    );

  const hero = HEROES[s.active] ?? HEROES[0];
  const st = s.heroes[s.active] ?? s.heroes[0];
  const L = LOOK[s.active] ?? LOOK[0];
  // selama Pedang Hitam dikeluarkan semua skill (E/R/T/Q) terkunci rantai
  const firLock = s.active === 9 && s.firmanSword > 0;
  // REVISI v38: wujud bayangan Firman — semua skill berganti nama & cooldown
  const sh = s.active === 9 && s.shadowOn;
  const SHN = FIRMAN_SHADOW_NAMES, SHC = FIRMAN_SHADOW.cd;
  if (!hero || !st || !L) return null;
  const hpFrac = Math.max(0, Math.min(1, s.hp / s.maxHp));
  const party = s.party.length ? s.party : [s.active];
  const hasBuff = s.stacks > 0 || s.covenant > 0 || s.pegasus > 0 || s.akasha > 0 || s.sanctuary > 0;
  const bossFrac = s.boss ? Math.max(0, Math.min(1, s.boss.hp / s.boss.max)) : 0;

  return (
    <div className="pointer-events-none absolute inset-0 text-primary-foreground select-none">
      <LandscapePrompt />

      <div className={`absolute inset-0 bg-boss/25 transition-opacity duration-150 ${flash ? "opacity-100" : "opacity-0"}`} />

      {/* Kiri atas: info stage ringkas + tombol buff (detail disembunyikan) */}
      <div className="combat-top pointer-events-auto absolute z-20 flex items-center gap-1.5">
        {/* REVISI v24: badge STAGE · musuh disembunyikan saat Jelajah Uruk (tidak ada pertempuran) */}
        {!s.practice?.explore && (
          <div className="rounded-xl border border-primary-foreground/15 bg-ink/55 px-2 py-1 backdrop-blur-sm">
            <span className="font-display text-xs font-black tracking-wider">STAGE {s.wave}</span>
            <span className="ml-1.5 text-[9px] text-primary-foreground/65">{s.left} musuh</span>
          </div>
        )}
        <button
          type="button"
          onClick={() => setShowBuffs((v) => !v)}
          aria-label={LG("Lihat buff aktif")}
          aria-expanded={showBuffs}
          className={`relative flex size-8 items-center justify-center rounded-xl border bg-ink/55 backdrop-blur-sm transition-transform active:scale-90 ${showBuffs ? "border-holy text-holy" : "border-primary-foreground/25 text-primary-foreground"}`}
        >
          <Sparkles className="size-4" />
          {hasBuff && <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-holy" />}
        </button>
      </div>
      {showBuffs && (
        <div className="combat-practice pointer-events-auto absolute z-30 mt-8 w-56 rounded-xl border border-holy/30 bg-ink/85 p-2.5 text-left text-[10px] shadow-xl backdrop-blur-md">
          <p className="mb-1 font-display text-[10px] font-black tracking-[0.2em] text-holy">{LG("BUFF AKTIF")}</p>
          {s.envLabel && <p className="truncate text-primary-foreground/70">{LG(s.envLabel)}</p>}
          <p className="text-primary-foreground/70">{s.kills} {LG("musuh dikalahkan")}</p>
          {s.stacks > 0 && <p className="mt-1 flex items-center gap-1 font-bold text-holy"><Sparkles className="size-3" /> Boss Slayer Ascension ×{s.stacks}</p>}
          {s.covenant > 0 && <p className="mt-1 flex items-center gap-1 font-bold text-holy"><Sparkles className="size-3 text-amber-300" /> CR +{RIN_E.critRate * 100}% · CDM +{RIN_E.critDamage * 100}% · {Math.ceil(s.covenant)}s</p>}
          {s.pegasus > 0 && <p className="mt-1 flex items-center gap-1 font-bold text-holy"><Sun className="size-3 text-amber-300" /> Pegasus · {Math.ceil(s.pegasus)}s</p>}
          {s.akasha > 0 && <p className="mt-1 flex items-center gap-1 font-bold text-[#a6ec5c]"><Leaf className="size-3" /> {LG("Akasha Blessing: Kec. serang +25% · Damage +20% · CD E −2s")} · {Math.ceil(s.akasha)}s</p>}
          {s.sanctuary > 0 && <p className="mt-1 flex items-center gap-1 font-bold text-[#a6ec5c]"><Link className="size-3" /> {LG("Segel Irminsul · Damage tim −20%")} · {Math.ceil(s.sanctuary)}s</p>}
          {!hasBuff && <p className="mt-1 text-primary-foreground/50">{LG("Belum ada buff aktif.")}</p>}
        </div>
      )}

      {/* Kanan atas: pause */}
      <div className="pointer-events-auto absolute z-20 flex items-center" style={{ top: "max(.5rem, env(safe-area-inset-top))", right: "max(.5rem, env(safe-area-inset-right))" }}>
        <Button
          variant="ghost"
          type="button"
          aria-label={LG("Jeda Permainan")}
          onClick={handlePause}
          className="flex size-9 items-center justify-center rounded-xl border border-primary-foreground/30 bg-ink/55 p-0 text-primary-foreground shadow-md backdrop-blur-sm transition-transform hover:border-holy hover:bg-ink active:scale-90"
        >
          <Pause className="size-4" />
        </Button>
      </div>

      {/* REVISI v30: Jelajah Uruk → tombol ganti karakter disembunyikan; MC dikunci ke Firman */}
      {/* REVISI v34: keterangan Firman hanya tampil SEKILAS (±4 dtk) saat masuk Jelajah, lalu menyusut jadi ikon kecil */}
      {s.practice?.explore && <FirmanNote text={LG(FIRMAN_ONLY_TEXT)} />}
      {/* Party 3 hero (samping tombol pause) */}
      <div className={`combat-party pointer-events-auto absolute z-10 flex flex-row items-center gap-1.5 ${s.practice?.explore ? "hidden" : ""}`}>
        {party.map((i, slot) => {
          const h = HEROES[i];
          const H = LOOK[i] ?? LOOK[0];
          if (!h || !H) return null;
          const on = i === s.active;
          const lockedHero = !!s.locked[i];
          return (
            <Button
              variant="ghost"
              key={h.name}
              disabled={lockedHero}
              title={h.name}
              type="button"
              aria-label={`${LG("Ganti ke")} ${h.name}`}
              onPointerDown={(e) => {
                e.stopPropagation();
                initAudio();
                input.switchTo = i;
              }}
              className={`relative flex size-10 touch-none items-center justify-center overflow-hidden rounded-xl border-2 p-0 ${H.ring} ${
                on ? `${H.bg} scale-105 text-ink shadow-[0_0_12px_rgba(255,255,255,0.35)]` : "bg-ink/55 text-primary-foreground"
              } shadow-md backdrop-blur-sm transition-transform active:scale-90`}
            >
              {lockedHero ? <Lock className="size-4 opacity-70" /> : <H.icon className="size-4.5" />}
              <span className="absolute top-0.5 left-1 text-[8px] font-black">{slot + 1}</span>
              {!on && s.switchCd > 0.05 && (
                <span className="absolute inset-x-0 bottom-0 bg-ink/70" style={{ height: `${(s.switchCd / SWITCH_CD) * 100}%` }} />
              )}
            </Button>
          );
        })}
      </div>

      {s.reactions.length > 0 && (
        <div className="absolute inset-x-0 top-[36%] flex flex-col items-center gap-0.5">
          {s.reactions.map((r, i) => <span key={`${r.text}-${i}`} className={`text-[11px] font-bold drop-shadow ${REACT_TEXT[r.c] ?? "text-holy"}`}>{r.text}</span>)}
        </div>
      )}

      {!s.practice && <BossTestMenu compact />}
      {s.practice && !s.practice.explore && <PracticeMeter p={s.practice} />}
      {s.practice && !s.practice.explore && <BossTrainingPanel p={s.practice} />}
      {s.practice?.explore && <ExploreHud e={s.practice.explore} />}
      {s.practice?.clash && <ClashPrompt p={s.practice} />}

      {/* Bar Boss: ringkas di atas tengah, peringatan satu baris kecil (tidak menutupi layar) */}
      {s.boss && (
        <div className="combat-boss absolute left-1/2 z-10 -translate-x-1/2">
          <div className="flex items-end justify-between gap-2 px-0.5">
            <p className="truncate font-display text-[11px] font-black tracking-[0.18em] text-primary-foreground drop-shadow">
              {LG(s.boss.name).toUpperCase()}
            </p>
            {s.boss.maxLives > 1 && (
              <div className="flex shrink-0 gap-0.5" aria-label={`Nyawa ${s.boss.lives} dari ${s.boss.maxLives}`}>
                {Array.from({ length: s.boss.maxLives }, (_, i) => (
                  <span key={i} className={`size-2 rotate-45 border border-holy/80 ${i < (s.boss?.lives ?? 0) ? "bg-holy" : "bg-ink/70"}`} />
                ))}
              </div>
            )}
          </div>
          <div className="relative mt-0.5 h-3 overflow-hidden rounded-sm border border-holy/50 bg-ink/75 shadow-[0_0_10px_rgba(0,0,0,0.5)]">
            <div className="h-full bg-gradient-to-r from-red-700 via-boss to-orange-400 transition-[width] duration-150" style={{ width: `${bossFrac * 100}%` }} />
            <span className="absolute inset-0 flex items-center justify-center text-[8px] font-bold text-primary-foreground/90 drop-shadow">{Math.round(bossFrac * 100)}%</span>
          </div>
          <div role="progressbar" aria-label="Ketahanan boss" aria-valuenow={Math.round((s.boss.stagger / s.boss.maxStagger) * 100)} aria-valuemin={0} aria-valuemax={100} className="mt-0.5 h-1 overflow-hidden rounded-full bg-ink/70">
            <div className={`h-full ${s.boss.staggerT > 0 ? "bg-holy" : "bg-primary-foreground/80"}`} style={{ width: `${s.boss.staggerT > 0 ? (s.boss.staggerT / 4.5) * 100 : (s.boss.stagger / s.boss.maxStagger) * 100}%` }} />
          </div>
          {s.boss.staggerT > 0 ? (
            <p className="mt-0.5 text-center text-[9px] font-bold text-holy">BREAK · {s.boss.staggerT.toFixed(1)}s</p>
          ) : s.bossWarn ? (
            <p key={s.bossWarn} className="mx-auto mt-1 w-fit max-w-full truncate rounded-md border border-holy/40 bg-ink/70 px-2 py-0.5 text-center text-[9px] font-black tracking-wide text-holy">
              ⚠ {LG(s.bossWarn)}
            </p>
          ) : s.bossAttack ? (
            <p className="mt-0.5 truncate text-center text-[9px] font-bold text-amber-300 drop-shadow">{LG(s.bossAttack)}</p>
          ) : null}
          {/* Dialog boss & banner ditumpuk RAPI di bawah bar HP boss (satu kolom, tidak saling menimpa / menutupi layar) */}
          {s.bossLine && (
            <div key={s.bossLine.sub} className="mx-auto mt-1 w-fit max-w-full animate-in rounded-md border border-holy/50 bg-ink/65 px-2 py-0.5 text-center duration-300 fade-in">
              <p className="truncate text-[9px] leading-tight">
                <span className="mr-1 font-display font-black tracking-widest text-red-400">{LG(s.bossLine.text)}</span>
                <span className="font-bold italic text-holy/90">“{LG(s.bossLine.sub)}”</span>
              </p>
            </div>
          )}
          {s.banner && (
            <p key={s.banner} className="mx-auto mt-1 w-fit max-w-full animate-in truncate rounded-md bg-ink/45 px-2 py-0.5 text-center font-display text-[10px] font-black tracking-widest text-holy drop-shadow duration-300 fade-in">
              {LG(s.banner)}
            </p>
          )}
        </div>
      )}

      {/* Dialog Gilgamesh saat break fase (lebih kecil) */}
      {s.bossLine && !s.boss && (
        <div key={s.bossLine.sub} className="pointer-events-none absolute inset-x-0 top-[18%] flex justify-center px-4 animate-in duration-300 fade-in slide-in-from-top-2">
          <div className="relative max-w-sm rounded-xl border border-holy/70 bg-ink/75 px-4 pt-4 pb-2 shadow-[0_0_20px_rgba(255,60,40,0.35)] backdrop-blur-sm">
            <span className="absolute -top-2.5 left-3 rounded-md border border-holy bg-gradient-to-r from-amber-400 via-holy to-amber-500 px-2 py-0.5 font-display text-[9px] font-black tracking-[0.3em] text-ink">GILGAMESH</span>
            <p className="text-center font-display text-xl font-black tracking-widest text-red-500 drop-shadow-[0_2px_8px_rgba(255,0,0,0.6)] sm:text-2xl">{LG(s.bossLine.text)}</p>
            <p className="mt-0.5 text-center text-[10px] font-bold italic text-holy sm:text-xs">“{LG(s.bossLine.sub)}”</p>
          </div>
        </div>
      )}

      {/* Banner pengumuman (kecil, tidak menutupi arena) */}
      {s.banner && !s.boss && (
        <div key={s.banner} className="absolute inset-x-0 top-[24%] flex animate-in justify-center px-4 text-center duration-300 fade-in zoom-in-90">
          <span className="max-w-[80vw] rounded-lg bg-ink/45 px-3 py-1 font-display text-sm font-black tracking-widest text-holy drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] sm:text-xl">
            {LG(s.banner)}
          </span>
        </div>
      )}

      {/* HP karakter: hanya di bawah, ringkas */}
      <div className="combat-hp absolute left-1/2 z-10 -translate-x-1/2">
        <div className="mb-0.5 flex items-center justify-between px-0.5 text-[10px] font-bold drop-shadow">
          <span className="flex min-w-0 items-center gap-1">
            <L.icon className={`size-3 shrink-0 ${L.text}`} />
            <span className="truncate">{hero.name}</span>
          </span>
          <span className="shrink-0 whitespace-nowrap pl-1 tabular-nums text-primary-foreground/85">{Math.ceil(s.hp)} / {Math.round(s.maxHp)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Heart className="size-3 shrink-0 fill-hp text-hp" />
          <div className="relative h-2.5 min-w-0 flex-1 overflow-hidden rounded-full border border-primary-foreground/40 bg-ink/80 shadow-[0_0_6px_rgba(0,0,0,.5)]">
            <div className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-150 ${hpFrac < 0.3 ? "bg-red-500" : "bg-hp"}`} style={{ width: `${Math.max(0, Math.min(1, hpFrac)) * 100}%` }} />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-full bg-white/20" />
          </div>
        </div>
        {/* Shield pasir Ali: bar cokelat cerah tipis tepat di bawah bar HP */}
        {s.shield > 0 && (
          <div className="mt-[2px] ml-[18px] h-[5px] overflow-hidden rounded-full bg-ink/60">
            <div className="h-full rounded-full bg-[#dcae64] transition-[width] duration-150" style={{ width: `${Math.min(1, s.shield / s.maxHp) * 100}%` }} />
          </div>
        )}
        {(s.shield > 0 || s.taunt > 0) && (
          <div className="mt-0.5 flex items-center justify-between px-0.5 text-[9px] font-bold text-[#f0c070] drop-shadow">
            <span>{s.shield > 0 ? `Shield ${Math.ceil(s.shield)}` : ""}</span>
            <span>{s.taunt > 0 ? `Taunt Ali ${s.taunt.toFixed(1)}s` : ""}</span>
          </div>
        )}
        {/* Rukkhadevata: Segel Irminsul (−20% damage tim) & Akasha Blessing — satu baris hijau daun, tidak menumpuk */}
        {(s.sanctuary > 0 || s.akasha > 0) && (
          <div className="mt-0.5 flex items-center justify-between gap-2 px-0.5 text-[9px] font-bold text-[#a6ec5c] drop-shadow">
            <span>{s.sanctuary > 0 ? `${LG("Segel Irminsul")} −20% ${s.sanctuary.toFixed(1)}s` : ""}</span>
            <span>{s.akasha > 0 ? `Akasha ${s.akasha.toFixed(1)}s` : ""}</span>
          </div>
        )}
        {(s.grass > 0 || s.reactPen > 0) && (
          <div className="mt-0.5 flex items-center justify-between gap-2 px-0.5 text-[9px] font-bold text-[#a6ec5c] drop-shadow">
            <span>{s.grass > 0 ? `Taman Sumeru ${s.grass.toFixed(1)}s` : ""}</span>
            <span>{s.reactPen > 0 ? `Penetrasi Reaksi +20% ${s.reactPen.toFixed(1)}s` : ""}</span>
          </div>
        )}
        {s.firmanSword > 0 && (
          <div className="mt-0.5 px-0.5 text-[9px] font-bold text-[#7cc8ff] drop-shadow">{LG("Pedang Hitam · auto kritikal")} {s.firmanSword.toFixed(1)}s</div>
        )}
        {s.active === 10 && s.xbalAura > 0 && (
          <div className="mt-0.5 px-0.5 text-[9px] font-bold text-[#ff8a3a] drop-shadow">{LG("Aura Api Purba · 7 jurus · reaksi Pyro")} {s.xbalAura.toFixed(1)}s</div>
        )}
        {/* HERO BARU Heracles — God Hand: 11 orb kebangkitan (total 12 nyawa), orb padam satu per satu tiap bangkit */}
        {s.party.includes(11) && (
          <div className="mt-0.5 flex items-center gap-1 px-0.5" aria-label={`God Hand: sisa ${s.hercRevives} kebangkitan`}>
            <span className="text-[8px] font-black tracking-wider text-[#ff5a4a] drop-shadow">GOD HAND</span>
            <span className="flex gap-[2px]">
              {Array.from({ length: 11 }, (_, i) => (
                <span
                  key={i}
                  className={`size-[7px] rounded-full border ${i < s.hercRevives ? "border-[#ff8a6a] bg-gradient-to-b from-[#ff6a4a] to-[#6a0008] shadow-[0_0_4px_rgba(255,40,30,0.9)]" : "border-primary-foreground/25 bg-ink/70"}`}
                />
              ))}
            </span>
            {s.hercRes && <span className="truncate text-[8px] font-bold text-[#ffb09a]/90">Resist {s.hercRes}</span>}
          </div>
        )}
        {s.active === 11 && (s.hercRage > 0 || s.hercGuard) && (
          <div className="mt-0.5 px-0.5 text-[9px] font-bold text-[#ff5a4a] drop-shadow">
            {s.hercRage > 0 ? `Frenzied Rampage · Super Armor ${s.hercRage.toFixed(1)}s` : LG("Eye of the Mind · siap menangkis")}
          </div>
        )}
      </div>

      {/* Kontrol sentuh */}
      <Joystick />

      <div className="combat-pad pointer-events-none absolute size-0">
        {/* Serang utama */}
        <Btn label="Serang" hint="KLIK" size="size-20" pos="right-5 bottom-5" ring="border-primary-foreground/80" onPress={() => (held.touch = true)} onRelease={() => (held.touch = false)}>
          <Sword className="size-9" />
        </Btn>
        {/* Skill E */}
        <Btn
          label={sh ? `Skill: ${SHN.e}` : s.active === 2 && st.eT > 0 ? "Skill: Obsidian Plunge" : s.active === 4 && s.gilEaKey ? `Skill: ${GIL_EA_SK.e.name}` : `Skill: ${hero.eName}`}
          hint="E"
          locked={firLock}
          size="size-14"
          pos="right-[7.4rem] bottom-3"
          ring={L.ring}
          cd={s.active === 2 && st.eT > 0 ? 0 : st.eCd}
          max={sh ? SHC.e : s.active === 4 && s.gilEaKey ? GIL_EA_SK.e.cd : hero.eCd}
          lit={st.eT > 0}
          onPress={() => (input.skill = true)}
        >
          {s.active === 2 && st.eT > 0 ? <Sword className={`size-5 rotate-180 ${L.text}`} /> : <span className={`font-display text-lg font-black ${L.text}`}>E</span>}
        </Btn>
        {/* Burst Q */}
        <Btn label={sh ? `Skill: ${SHN.q}` : s.active === 4 && !s.gilEaKey ? `Burst: ${hero.qName} (terkunci — pakai Raungan Ea)` : s.active === 4 && s.gilEaEnergy < 100 && st.qT <= 0 ? `Burst: ${hero.qName} (Energi Ea ${Math.floor(s.gilEaEnergy)}% — serang dulu)` : `Burst: ${hero.qName}`} hint="Q" locked={firLock} size="size-16" pos="right-[6.6rem] bottom-[5.6rem]" ring={sh ? "border-sky-400/90" : L.ring} cd={st.qCd} max={sh ? SHC.q : hero.qCd} lit={st.qT > 0} onPress={() => (input.burst = true)}>
          {s.active === 5 ? (
            s.arthurSeals < ARTHUR_SEAL.need ? (
              // Excalibur masih tersegel: pedang redup + gembok
              <span className="relative flex items-center justify-center">
                <Sword className="size-7 -rotate-45 text-holy opacity-35" />
                <Lock className="absolute size-4 text-holy" />
              </span>
            ) : (
              // Segel terbuka: ikon PEDANG Excalibur langsung bercahaya
              <span className="relative flex items-center justify-center">
                <span className="absolute size-9 animate-ping rounded-full bg-holy/30" />
                <Sword className="relative size-7 -rotate-45 text-holy drop-shadow-[0_0_8px_rgba(255,216,102,1)]" />
              </span>
            )
          ) : s.active === 4 ? (
            <GilEaIcon unlocked={!!s.gilEaKey || st.qT > 0} icon={<L.icon className={`size-7 ${s.gilEaKey && s.gilEaEnergy < 100 && st.qT <= 0 ? "opacity-60 saturate-50" : ""}`} />} />
          ) : (
            <L.icon className={`size-7 ${L.text}`} />
          )}
        </Btn>
        {s.active === 4 && (s.gilEaKey || st.qT > 0) && (
          // PASIF Ea Terbangun: cincin Energi Ea mengisi saat serangan dasar Ea kena; PENUH → aura emas & merah + petir hitam
          <EaEnergyRing energy={st.qT > 0 ? 100 : s.gilEaEnergy} unlocked pos="right-[6.6rem] bottom-[5.6rem]" />
        )}
        {s.active === 5 && s.arthurSeals >= ARTHUR_SEAL.need && (
          // cahaya emas berdenyut mengelilingi tombol ulti begitu 13 segel terbuka
          <span className="pointer-events-none absolute right-[6.6rem] bottom-[5.6rem] size-16 animate-pulse rounded-full ring-2 ring-holy shadow-[0_0_18px_6px_rgba(255,216,102,0.85),inset_0_0_12px_rgba(255,216,102,0.6)]" />
        )}
        {s.active === 5 && <SealRing seals={s.arthurSeals} />}
        {/* Skill R (Rantai Enkidu) */}
        {hero.rName && (
          <Btn label={sh ? `Skill: ${SHN.r}` : s.active === 6 ? `Ganti Senjata (${GHOST_WEAPONS[s.ghostW] ?? "Pedang"})` : s.active === 4 && s.gilEaKey ? `Skill: ${GIL_EA_SK.r.name}` : `Skill: ${hero.rName}`} hint="R" locked={firLock} size="size-12" pos="right-[11.6rem] bottom-4" ring={L.ring} cd={st.rCd} max={sh ? SHC.r : hero.rCd ?? 7} onPress={() => (input.skill2 = true)}>
            {s.active === 6 ? <span className={`font-display text-[10px] font-black leading-none ${L.text}`}>{GHOST_WEAPONS[s.ghostW] ?? "Pedang"}</span> : (() => { const I = R_ICON[s.active] ?? Link; return <I className={`size-5 ${L.text}`} />; })()}
          </Btn>
        )}
        {/* Skill ke-3 (T / F): Rukkhadevata & Firman */}
        {hero.tName && (
          <Btn label={`Skill: ${sh ? SHN.t : hero.tName}`} hint="T" locked={firLock} size="size-12" pos="right-[11.4rem] bottom-[5.4rem]" ring={L.ring} cd={st.tCd ?? 0} max={sh ? SHC.t : hero.tCd ?? 10} lit={(s.active === 9 && s.firmanSword > 0) || (sh && s.shadowMist > 0)} onPress={() => (input.skill3 = true)}>
            {(() => { const I = T_ICON[s.active] ?? Link; return <I className={`size-5 ${L.text}`} />; })()}
          </Btn>
        )}
        {/* SKILL BARU Gilgamesh (F): Gate of Babylon — Tembok Raja di belakang Gilgamesh */}
        {hero.fName && (
          <Btn label={s.active === 4 && s.gilEaKey ? `Skill: ${GIL_EA_SK.f.name}` : `Skill: ${hero.fName}`} hint="F" size="size-12" pos="right-[16.2rem] bottom-[2.8rem]" ring={L.ring} cd={st.fCd ?? 0} max={s.active === 4 && s.gilEaKey ? GIL_EA_SK.f.cd : hero.fCd ?? 7} onPress={() => (input.skill4 = true)}>
            <Swords className={`size-5 ${L.text}`} />
          </Btn>
        )}
        {/* REVISI v40: F khusus wujud bayangan Firman — ULTIMATE I Am... Obsidian Blue Atomic */}
        {sh && (
          <Btn label={`Ultimate: ${SHN.f} (100.000.000 TRUE DAMAGE)`} hint="F" size="size-14" pos="right-[16rem] bottom-[2.4rem]" ring="border-sky-300/90" cd={st.fCd ?? 0} max={SHC.f} lit={(st.fCd ?? 0) <= 0} onPress={() => (input.skill4 = true)}>
            <Moon className="size-6 fill-sky-400/40 text-sky-200 drop-shadow-[0_0_8px_rgba(125,190,255,1)]" />
          </Btn>
        )}
        {/* REVISI v41: C khusus wujud bayangan Firman — Abyssal Bloodthorn (duri slime hitam dari tanah) */}
        {sh && (
          <Btn label={`Skill: ${SHN.c}`} hint="C" size="size-12" pos="right-[16rem] bottom-[11.2rem]" ring="border-sky-400/90" cd={s.shadowCCd} max={SHC.c} onPress={() => (input.skill5 = true)}>
            <Droplets className="size-5 fill-red-700/60 text-sky-300 drop-shadow-[0_0_6px_rgba(90,160,255,0.9)]" />
          </Btn>
        )}
        {/* REVISI v38: tombol khusus berubah wujud (V) — hanya bisa 17.00–05.00 */}
        {s.active === 9 && (
          <Btn
            label={s.shadowOn ? "Lepas Wujud Bayangan" : s.shadowReady ? "Wujud Bayangan: Shadow of Vanitas" : "Wujud Bayangan (hanya 17.00–05.00)"}
            hint="V"
            size="size-12"
            pos="right-[16rem] bottom-[7rem]"
            ring={s.shadowOn ? "border-sky-300" : "border-sky-500/70"}
            cd={s.shadowCd}
            max={FIRMAN_SHADOW.toggleCd}
            lit={s.shadowOn}
            locked={!s.shadowOn && !s.shadowReady}
            onPress={() => (input.shadow = true)}
          >
            <Moon className={`size-5 ${s.shadowOn ? "fill-sky-300/70 text-sky-200 drop-shadow-[0_0_8px_rgba(125,190,255,1)]" : "text-sky-300"}`} />
          </Btn>
        )}
        {/* REVISI v38: pasif terbang (Uruk) — tahan untuk naik / turun */}
        {sh && !!s.practice?.explore && (
          <>
            <Btn label="Terbang naik" hint="X" size="size-11" pos="right-[20.6rem] bottom-[7.4rem]" ring="border-sky-300/70" onPress={() => (held.flyUp = true)} onRelease={() => (held.flyUp = false)}>
              <ChevronsUp className="size-5 text-sky-200" />
            </Btn>
            <Btn label="Turun / mendarat" hint="Z" size="size-11" pos="right-[20.6rem] bottom-[3.6rem]" ring="border-sky-300/70" lit={s.shadowAir} onPress={() => (held.flyDown = true)} onRelease={() => (held.flyDown = false)}>
              <ChevronsDown className="size-5 text-sky-200" />
            </Btn>
          </>
        )}
        {/* khusus Firman × Rukkhadevata satu tim — berpelukan lalu 3 serangan bersama */}
        {s.loversOn && (
          <Btn label="Kekasih: Firman × Rukkhadevata" hint="G" size="size-12" pos="right-[11.2rem] bottom-[9rem]" ring="border-pink-300/80" cd={s.loversCd} max={LOVERS_CD} lit={s.loversActive} onPress={() => (input.lovers = true)}>
            <Heart className={`size-5 text-pink-300 ${s.loversCd <= 0 ? "fill-pink-300/70 drop-shadow-[0_0_6px_rgba(249,168,212,0.9)]" : ""}`} />
          </Btn>
        )}
        {/* Dash */}
        <Btn label="Dash" hint="SPASI" size="size-14" pos="right-4 bottom-[7.4rem]" ring="border-primary-foreground/60" cd={s.dashCd} max={DASH.cd} onPress={() => (input.dash = true)}>
          <Wind className="size-6" />
        </Btn>
      </div>
    </div>
  );
}
/** REVISI v34: catatan "hanya sebagai Firman" — sekilas lalu jadi ikon (tidak terus-terusan menyorot layar) */
function FirmanNote({ text }: { text: string }) {
  const [full, setFull] = useState(true);
  useEffect(() => {
    const a = window.setTimeout(() => setFull(false), 4000);
    return () => window.clearTimeout(a);
  }, []);
  const F = LOOK[FIRMAN_HERO];
  return (
    <div
      title={text}
      className={`combat-party pointer-events-none absolute z-10 flex items-center gap-1.5 rounded-xl border border-primary-foreground/20 bg-ink/50 text-[9px] leading-tight font-bold text-primary-foreground/80 shadow backdrop-blur-sm transition-all duration-700 ${full ? "max-w-[11rem] px-2 py-1" : "max-w-[2rem] px-1.5 py-1 opacity-70"}`}
    >
      {F ? <F.icon className="size-3.5 shrink-0 text-holy" /> : null}
      {full && <span>{text}</span>}
    </div>
  );
}