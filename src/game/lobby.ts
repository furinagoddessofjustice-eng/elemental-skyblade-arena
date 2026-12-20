// LOBBY: daftar lagu tema lobby (10 lagu · 5 budaya) + pemandangan arena yang menjadi latar lobby.
// File ini sengaja TANPA dependensi audio/three agar bisa dibaca HUD, Game & audio sekaligus.
import { create } from "zustand";
import { useSettings } from "./settings";

export type Culture = "celtic" | "arabian" | "chinese" | "japanese" | "persian";
/** Latar lobby = indeks arena World Boss yang dirender di belakang menu. */
export const CULTURE_SCENE: Record<Culture, number> = { celtic: 5, arabian: 7, chinese: 2, japanese: 6, persian: 3 };
export const CULTURE_LABEL: Record<Culture, string> = { celtic: "Celtic", arabian: "Arabian", chinese: "Chinese", japanese: "Japanese", persian: "Persian" };

export const LOBBY_TRACK_INFO: { name: string; culture: Culture }[] = [
  { name: "Mists of Avalon", culture: "celtic" },
  { name: "Highland Dawn", culture: "celtic" },
  { name: "Sands of Al-Andalus", culture: "arabian" },
  { name: "Caravan of Stars", culture: "arabian" },
  { name: "Jade Pavilion", culture: "chinese" },
  { name: "Moonlit Lotus", culture: "chinese" },
  { name: "Sakura Breeze", culture: "japanese" },
  { name: "Dawn over Fuji", culture: "japanese" },
  { name: "Gardens of Persepolis", culture: "persian" },
  { name: "Nights of Isfahan", culture: "persian" },
];
export const LOBBY_TRACK_COUNT = LOBBY_TRACK_INFO.length;

export function sceneOfTrack(i: number) {
  const t = LOBBY_TRACK_INFO[i] ?? LOBBY_TRACK_INFO[0]!;
  return CULTURE_SCENE[t.culture];
}

/**
 * track   = lagu lobby yang sedang/akan diputar
 * playing = true bila lagu benar-benar sedang berbunyi
 * scene   = arena latar lobby yang diminta (mengikuti budaya lagu)
 * curtain = tirai gelap saat latar lobby berganti (menutupi pembangunan arena)
 */
export const useLobby = create<{ track: number; playing: boolean; scene: number; curtain: boolean }>(() => {
  const fixed = useSettings.getState().lobbyTrack;
  const track = fixed >= 0 && fixed < LOBBY_TRACK_COUNT ? fixed : Math.floor(Math.random() * LOBBY_TRACK_COUNT);
  return { track, playing: false, scene: sceneOfTrack(track), curtain: false };
});