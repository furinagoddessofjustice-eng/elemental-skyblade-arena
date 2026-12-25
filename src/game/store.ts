// FILE: src/game/store.ts  (salin SELURUH isi di bawah ini, ganti total isi file src/game/store.ts)
import { create } from "zustand";
import type { CivicHud } from "./urukCivic";
import { BASE_HP, HEROES, PARTY_SIZE } from "./rules";

/** Party tersimpan di perangkat (maks 3 hero). */
export const PARTY_KEY = "tales_of_babylonia_party_v1";
export function loadParty(): number[] {
  try {
    if (typeof window === "undefined") return [0, 1, 2];
    const raw = JSON.parse(localStorage.getItem(PARTY_KEY) ?? "null");
    if (Array.isArray(raw)) {
      const list = raw.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < HEROES.length);
      return [...new Set(list)].slice(0, PARTY_SIZE);
    }
  } catch { /* abaikan */ }
  return [0, 1, 2];
}
export function saveParty(list: number[]) {
  try { localStorage.setItem(PARTY_KEY, JSON.stringify(list.slice(0, PARTY_SIZE))); } catch { /* abaikan */ }
}

export interface Hud {
  phase: "menu" | "playing" | "dead" | "victory" | "chapter";
  /** true saat permainan dijeda (lobby 3D tetap menampilkan arena pertarungan, bukan Uruk) */
  paused: boolean;
  hp: number;
  maxHp: number;
  wave: number;
  left: number;
  kills: number;
  active: number;
  heroes: { rCd: number; tCd: number; fCd?: number; eCd: number; qCd: number; eT: number; qT: number }[];
  switchCd: number;
  dashCd: number;
  boss: { hp: number; max: number; name: string; lives: number; maxLives: number; stagger: number; maxStagger: number; staggerT: number } | null;
  stacks: number;
  banner: string;
  covenant: number;
  pegasus: number;
  /** Shield tim dari Ali. */
  shield: number;
  shieldMax: number;
  /** Sisa detik taunt Ali. */
  taunt: number;
  /** Senjata Ghost: 0 pedang, 1 panah, 2 tombak, 3 kapak. */
  ghostW: number;
  /** Arthur: segel Excalibur yang sudah terkumpul (0-13). */
  arthurSeals: number;
  /** Rukkhadevata: sisa detik Akasha Blessing (ulti) & rantai Segel Irminsul (E). */
  akasha: number;
  sanctuary: number;
  /** Rukkhadevata: sisa detik Taman Sumeru (R) & buff Penetrasi Reaksi (T). */
  grass: number;
  reactPen: number;
  /** Firman: sisa detik mode Pedang Hitam. */
  firmanSword: number;
  /** REVISI: kunci Ea Gilgamesh terbuka (Raungan Ea sudah dilepas) → Enuma Elish bisa dipakai. */
  gilEaKey: boolean;
  /** PASIF Ea Terbangun: energi Ea 0..100 — Enuma Elish (Q) butuh energi PENUH. */
  gilEaEnergy: number;
  /** ARENA LATIHAN (bukan story): papan damage & status samsak/duel Enkidu. null = bukan arena latihan. */
  practice: PracticeHud | null;
  /** Xbalaque: sisa detik Aura Api Purba. */
  xbalAura: number;
  /** HERO BARU Heracles: sisa kebangkitan God Hand (0..11), sisa detik Frenzied Rampage, kuda-kuda R aktif,
   *  dan resistansi tertinggi yang sudah didapat (label + persen). */
  hercRevives: number;
  hercRage: number;
  hercGuard: boolean;
  hercRes: string;
  /** REVISI Kekasih: tombol tampil hanya saat Firman & Rukkhadevata satu tim. */
  loversOn: boolean;
  loversCd: number;
  loversActive: boolean;
  /** REVISI v38: wujud bayangan Firman (Shadow of Vanitas) */
  shadowOn: boolean;
  shadowReady: boolean;
  shadowCd: number;
  shadowAir: boolean;
  shadowMist: number;
  /** REVISI v41: jeda skill C (Abyssal Bloodthorn) */
  shadowCCd: number;
  gameHour: number;
  plunge: boolean;
  envLabel: string;
  bossTest: boolean;
  blessing: boolean;
  bossAttack: string;
  /** Peringatan pola boss di bawah bar HP (satu baris, tidak bertumpuk). */
  bossWarn: string;
  /** Dialog Gilgamesh saat break fase ("ZASSHU!!!"). */
  bossLine: { text: string; sub: string } | null;
  /** Hero yang masih terkunci. */
  locked: boolean[];
  /** Party aktif: maks 3 indeks HEROES, dipilih di lobby. */
  party: number[];
  kingWin: boolean;
  reactions: {text: string; c: number; t: number}[];
}
export interface PracticeHud {
  mode: "dummy" | "duel";
  total: number; hits: number; crits: number; maxHit: number; time: number;
  dps: number; dps5: number;
  top: { hero: number; dmg: number }[];
  wins: number; losses: number; gil: boolean; respawn: number;
  /** REVISI Gym Mode: status AI, telegraph merah, fase, overdrive, skill aktif (0 = tidak ada), perisai 0..1 */
  ai: "passive" | "spar" | "rival"; tele: boolean; phase: number; od: boolean; skill: number; shield: number;
  /** REVISI: adu kekuatan Gilgamesh vs Enkidu (null = tidak aktif), canClash = tombol panggil tersedia */
  clash: { ph: number; t: number; power: number; bal?: number; win?: number } | null; canClash: boolean;
  /** REVISI v14: bar stagger Gilgamesh 0..1 (1 = sedang BREAK) */
  gStag?: number;
  /** REVISI MODE AI: Gilgamesh dikendalikan AI melawan Enkidu */
  auto?: boolean;
  /** REVISI JELAJAH URUK: lokasi, percakapan & posisi pemain (null = tidak menjelajah) */
  explore?: { zone: string; talk: string; x: number; z: number; yaw: number; civic?: CivicHud | null } | null;
}
export const useHud = create<Hud>(() => ({
  phase: "menu",
  paused: false,
  hp: BASE_HP,
  maxHp: BASE_HP,
  wave: 1,
  left: 0,
  kills: 0,
  active: 0,
  heroes: HEROES.map(() => ({ rCd: 0, tCd: 0, fCd: 0, eCd: 0, qCd: 0, eT: 0, qT: 0 })),
  switchCd: 0,
  dashCd: 0,
  boss: null,
  stacks: 0,
  banner: "",
  covenant: 0,
  pegasus: 0,
  shield: 0,
  shieldMax: 0,
  taunt: 0,
  ghostW: 0,
  arthurSeals: 0,
  akasha: 0,
  sanctuary: 0,
  grass: 0,
  reactPen: 0,
  firmanSword: 0,
  gilEaKey: false,
  gilEaEnergy: 0,
  practice: null,
  xbalAura: 0,
  hercRevives: 11,
  hercRage: 0,
  hercGuard: false,
  hercRes: "",
  loversOn: false,
  loversCd: 0,
  loversActive: false,
  shadowOn: false,
  shadowReady: false,
  shadowCd: 0,
  shadowAir: false,
  shadowMist: 0,
  shadowCCd: 0,
  gameHour: -1,
  plunge: false,
  envLabel: "",
  bossTest: false,
  blessing: false,
  bossAttack: "",
  bossWarn: "",
  bossLine: null,
  locked: HEROES.map(() => false),
  party: loadParty(),
  kingWin: false,
  reactions: [],
}));