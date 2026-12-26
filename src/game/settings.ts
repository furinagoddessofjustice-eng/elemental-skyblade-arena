// Pengaturan grafis & suara pemain (disimpan di localStorage).
// quality: 0 = Rendah, 1 = Sedang, 2 = Tinggi, 3 = Ultra (PC: bayangan dinamis, AO, bloom, color grading). Detail pemandangan dibaca saat arena dibangun
// (efek penuh di chapter berikutnya), resolusi & anti-aliasing langsung berubah.
import { create } from "zustand";

export type Quality = 0 | 1 | 2 | 3;
export interface Settings {
  quality: Quality;
  /** 0..1 — kecerahan/penerangan (0.5 = normal) */
  brightness: number;
  /** 0..1 — volume utama */
  volume: number;
  /** tampilkan penghitung FPS */
  showFps: boolean;
  /** REVISI v8: musik latar (lobby, stage, World Boss) nyala/mati — efek suara tetap */
  music: boolean;
  /** Lagu lobby: -1 = acak (shuffle), 0..9 = selalu putar lagu tersebut */
  lobbyTrack: number;
  /** Bahasa antarmuka */
  lang: Lang;
  /** REVISI v21: CUACA utama — -1 otomatis (24 jam game = 24 menit nyata), 0 subuh gelap, 1 siang, 2 sore, 3 malam, 4 tengah malam */
  oasisTime: number;
  /** REVISI v21: hujan (terpisah dari waktu) */
  weatherRain: boolean;
  /** REVISI v21: berkabut (terpisah dari waktu) */
  weatherFog: boolean;
}
export type Lang = "en" | "id" | "zh" | "ja" | "ar";
export const LANGS: Lang[] = ["en", "id", "zh", "ja", "ar"];

const KEY = "skyblade-settings-v1";
function defaultLang(): Lang {
  try {
    const n = (typeof navigator !== "undefined" ? navigator.language : "id").toLowerCase();
    if (n.startsWith("en")) return "en"; if (n.startsWith("zh")) return "zh"; if (n.startsWith("ja")) return "ja"; if (n.startsWith("ar")) return "ar";
  } catch { /* SSR */ }
  return "id";
}
const DEFAULTS: Settings = { quality: 1, brightness: 0.5, volume: 0.8, showFps: false, music: true, lobbyTrack: -1, lang: "id", oasisTime: -1, weatherRain: false, weatherFog: false };

function load(): Settings {
  try {
    if (typeof localStorage === "undefined") return DEFAULTS;
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS, lang: defaultLang() };
    const v = JSON.parse(raw) as Partial<Settings>;
    const q = v.quality === 0 || v.quality === 1 || v.quality === 2 || v.quality === 3 ? v.quality : DEFAULTS.quality;
    const clamp = (n: unknown, d: number) => (typeof n === "number" && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : d);
    return { quality: q, brightness: clamp(v.brightness, DEFAULTS.brightness), volume: clamp(v.volume, DEFAULTS.volume), showFps: !!v.showFps, music: v.music !== false,
      lobbyTrack: typeof v.lobbyTrack === "number" && Number.isInteger(v.lobbyTrack) && v.lobbyTrack >= -1 && v.lobbyTrack < 8 ? v.lobbyTrack : -1,
      lang: LANGS.includes(v.lang as Lang) ? (v.lang as Lang) : defaultLang(),
      oasisTime: typeof v.oasisTime === "number" && Number.isInteger(v.oasisTime) && v.oasisTime >= -1 && v.oasisTime <= 4 ? v.oasisTime : -1,
      weatherRain: v.weatherRain === true, weatherFog: v.weatherFog === true };
  } catch {
    return DEFAULTS;
  }
}

export const useSettings = create<Settings & { set: (p: Partial<Settings>) => void }>((setState, get) => ({
  ...load(),
  set: (p) => {
    setState(p);
    const { quality, brightness, volume, showFps, music, lobbyTrack, lang, oasisTime, weatherRain, weatherFog } = get();
    try { localStorage.setItem(KEY, JSON.stringify({ quality, brightness, volume, showFps, music, lobbyTrack, lang, oasisTime, weatherRain, weatherFog })); } catch { /* storage penuh/diblokir */ }
  },
}));

/** Pengali jumlah objek pemandangan berulang (penonton, pohon, prajurit, batu…) per kualitas. */
export const DETAIL = [0.4, 0.7, 1, 1] as const;
export function sceneDetail(): number { return DETAIL[useSettings.getState().quality]; }
/** Pengali resolusi render per kualitas. */
export const RES_MUL = [0.72, 1, 1.25, 1.35] as const;
/** Paparan cahaya (tone-mapping exposure) dari slider kecerahan: 0 → 0.6, 0.5 → 1.0, 1 → 1.5 */
export function exposureOf(b: number): number { return b <= 0.5 ? 0.6 + b * 0.8 : 1 + (b - 0.5); }