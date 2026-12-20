// LOBBY: daftar lagu tema lobby (10 lagu Timur Tengah & Babilonia) + pemandangan arena yang menjadi latar lobby.
// File ini sengaja TANPA dependensi audio/three agar bisa dibaca HUD, Game & audio sekaligus.
import { create } from "zustand";
import { useSettings } from "./settings";

export type Culture = "babylonian" | "arabian" | "desert" | "sufi" | "egyptian" | "levantine" | "nabataean" | "sufidb";
/** REVISI v5: latar lobby SATU saja → Arena Enkidu (oasis + kota Uruk di kejauhan, indeks 7).
 *  Arena lain tidak dibangun di lobby sama sekali → lobby lebih ringan. */
export const CULTURE_SCENE: Record<Culture, number> = { babylonian: 7, arabian: 7, desert: 7, sufi: 7, egyptian: 7, levantine: 7, nabataean: 7, sufidb: 7 };
export const CULTURE_LABEL: Record<Culture, string> = {
  babylonian: "Babylonian", arabian: "Arabian", desert: "Desert · Darbuka", sufi: "Sufi",
  egyptian: "Egyptian · Darbuka", levantine: "Levantine", nabataean: "Nabataean · Petra",
  sufidb: "Sufi · Darbuka",
};

/** REVISI v20: 10 lagu Timur Tengah & Babilonia — SEMUA berdurasi sama persis (3:00).
 *  Urutan HARUS sama dengan LOBBY_THEMES di audio.ts. */
export const LOBBY_TRACK_SECONDS = 180;
/** REVISI: `file` = rekaman audio berlisensi milik pemain (taruh di public/music/). Bila file belum ada,
 *  diputar komposisi orisinal pengganti bernuansa ceria (seruling + darbuka) agar lobby tetap berbunyi. */
export const LOBBY_TRACK_INFO: { name: string; culture: Culture; file?: string }[] = [
  { name: "Gates of Uruk", culture: "babylonian" },
  { name: "Hanging Gardens", culture: "babylonian" },
  { name: "Caravan of the Darbuka", culture: "desert" },
  { name: "Whirling Dervish", culture: "sufi" },
  { name: "Nights of Baghdad", culture: "sufidb" },
  { name: "Bazaar of Uruk", culture: "desert" },
  { name: "Sands of Rub' al Khali", culture: "sufidb" },
  { name: "Daughter of the Nile", culture: "sufidb" },
  { name: "Rose of Damascus", culture: "sufi" },
  { name: "Oasis Dabke", culture: "desert" },
  { name: "Whirling of Leaves and Petals", culture: "sufidb", file: "/music/whirling-of-leaves-and-petals.mp3" },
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
export const useLobby = create<{ track: number; playing: boolean; scene: number; curtain: boolean; fileMissing?: boolean }>(() => {
  const fixed = useSettings.getState().lobbyTrack;
  const track = fixed >= 0 && fixed < LOBBY_TRACK_COUNT ? fixed : Math.floor(Math.random() * LOBBY_TRACK_COUNT);
  return { track, playing: false, scene: sceneOfTrack(track), curtain: false };
});