// Pengaturan grafis & suara pemain (disimpan di localStorage).
// quality: 0 = Rendah, 1 = Sedang, 2 = Tinggi. Detail pemandangan dibaca saat arena dibangun
// (efek penuh di chapter berikutnya), resolusi & anti-aliasing langsung berubah.
import { create } from "zustand";

export type Quality = 0 | 1 | 2;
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
}

const KEY = "skyblade-settings-v1";
const DEFAULTS: Settings = { quality: 1, brightness: 0.5, volume: 0.8, showFps: false, music: true };

function load(): Settings {
  try {
    if (typeof localStorage === "undefined") return DEFAULTS;
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const v = JSON.parse(raw) as Partial<Settings>;
    const q = v.quality === 0 || v.quality === 1 || v.quality === 2 ? v.quality : DEFAULTS.quality;
    const clamp = (n: unknown, d: number) => (typeof n === "number" && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : d);
    return { quality: q, brightness: clamp(v.brightness, DEFAULTS.brightness), volume: clamp(v.volume, DEFAULTS.volume), showFps: !!v.showFps, music: v.music !== false };
  } catch {
    return DEFAULTS;
  }
}

export const useSettings = create<Settings & { set: (p: Partial<Settings>) => void }>((setState, get) => ({
  ...load(),
  set: (p) => {
    setState(p);
    const { quality, brightness, volume, showFps, music } = get();
    try { localStorage.setItem(KEY, JSON.stringify({ quality, brightness, volume, showFps, music })); } catch { /* storage penuh/diblokir */ }
  },
}));

/** Pengali jumlah objek pemandangan berulang (penonton, pohon, prajurit, batu…) per kualitas. */
export const DETAIL = [0.4, 0.7, 1] as const;
export function sceneDetail(): number { return DETAIL[useSettings.getState().quality]; }
/** Pengali resolusi render per kualitas. */
export const RES_MUL = [0.72, 1, 1.25] as const;
/** Paparan cahaya (tone-mapping exposure) dari slider kecerahan: 0 → 0.6, 0.5 → 1.0, 1 → 1.5 */
export function exposureOf(b: number): number { return b <= 0.5 ? 0.6 + b * 0.8 : 1 + (b - 0.5); }