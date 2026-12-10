import { create } from "zustand";
import { BASE_HP, HEROES } from "./rules";

export interface Hud {
  phase: "menu" | "playing" | "dead" | "victory";
  hp: number;
  maxHp: number;
  wave: number;
  left: number;
  kills: number;
  active: number;
  heroes: { rCd: number; eCd: number; qCd: number; eT: number; qT: number }[];
  switchCd: number;
  dashCd: number;
  boss: { hp: number; max: number; name: string; lives: number; maxLives: number; stagger: number; maxStagger: number; staggerT: number } | null;
  stacks: number;
  banner: string;
  covenant: number;
  pegasus: number;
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
  kingWin: boolean;
  reactions: {text: string; c: number; t: number}[];
}
export const useHud = create<Hud>(() => ({
  phase: "menu",
  hp: BASE_HP,
  maxHp: BASE_HP,
  wave: 1,
  left: 0,
  kills: 0,
  active: 0,
  heroes: HEROES.map(() => ({ rCd: 0, eCd: 0, qCd: 0, eT: 0, qT: 0 })),
  switchCd: 0,
  dashCd: 0,
  boss: null,
  stacks: 0,
  banner: "",
  covenant: 0,
  pegasus: 0,
  plunge: false,
  envLabel: "",
  bossTest: false,
  blessing: false,
  bossAttack: "",
  bossWarn: "",
  bossLine: null,
  locked: HEROES.map(() => false),
  kingWin: false,
  reactions: [],
}));