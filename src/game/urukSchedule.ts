// FILE: src/game/urukSchedule.ts  (salin SEMUA isi di bawah baris ini, Ctrl+A → Delete → tempel)
// Source path: src/game/urukSchedule.ts
// REVISI v36 — JADWAL KERJA NPC URUK (satu sumber kebenaran untuk tampilan & logika).
// REVISI v37 — HARI KOTA LEBIH PANJANG, CUACA ACAK HARIAN, JAM KERJA SEMUA WARGA & JAM LAMPU:
//  - 1 hari kota = 48 menit nyata (dulu 12 menit) → 1 jam kota = 2 menit nyata.
//  - Cuaca berganti TIDAK MENENTU per hari (tetap sama untuk hari yang sama → simpan/muat konsisten):
//      hari HUJAN PENUH (±18 %), KABUT PAGI (04.30–09.30, ±35 %), KABUT MALAM (20.30–03.00, ±28 %).
//  - SEMUA warga punya jam kerja; di luar jam kerja mereka PULANG ke rumah (malam kota sepi). Yang tetap keluar malam
//    hanya prajurit patroli & nelayan perahu (berangkat kerja malam) serta pengelana kafilah yang berkemah.
//  - SEMUA lampu, obor & api di Uruk (termasuk arena) menyala 17.00 – 05.00, di luar itu wajib padam.
//   - NELAYAN (perahu jala & awaknya, kerja perahu malam pemain) : 19.00 – 07.00
//   - PELABUHAN (lapak jual ikan, pembeli ikan, perahu layar)      : 07.00 – 19.00
//   - PETANI GANDUM                                                 : 07.00 – 16.00
//   - PASAR (pedagang kios, pembeli/penawar) & KERETA KUDA          : 03.00 – 15.00  (setelah itu sepi)
//   - PEJALAN KAKI biasa                                            : 06.00 – 19.00
//   - PEMBAWA AIR 06–18 · PENYAPU 06–17 · BANGSAWAN 08–17 · JURU TULIS / PEMANCING / ISTANA / PENJUAL RUMAH 07–17
//   - PENJAGA OBOR (quest nyalakan anglo) 16–22 · PERKEMAHAN KAFILAH 17–05 (datang malam saja)
export type UrukJob =
  | "fish"
  | "harbor"
  | "farm"
  | "market"
  | "stroll"
  | "water"
  | "sweep"
  | "noble"
  | "office"
  | "angler"
  | "palace"
  | "torch"
  | "seller"
  | "camp";

/** [jam mulai, jam selesai) — bila mulai > selesai, shift melewati tengah malam */
export const WORK_HOURS: Readonly<Record<UrukJob, readonly [number, number]>> = {
  fish: [19, 7],
  harbor: [7, 19],
  farm: [7, 16],
  market: [3, 15],
  stroll: [6, 19],
  water: [6, 18],
  sweep: [6, 17],
  noble: [8, 17],
  office: [7, 17],
  angler: [7, 17],
  palace: [7, 17],
  torch: [16, 22],
  seller: [7, 17],
  camp: [17, 5],
};

/** REVISI v37: lama satu hari kota (detik nyata) — 48 menit; 1 jam kota = 120 detik */
export const DAY_SEC = 48 * 60;
export const HOUR_SEC = DAY_SEC / 24;

/** jam h berada di dalam shift [a, b)? (b < a = lewat tengah malam). h < 0 → selalu aktif */
export function inShift(h: number, a: number, b: number): boolean {
  if (h < 0 || !Number.isFinite(h)) return true;
  const x = ((h % 24) + 24) % 24;
  return a <= b ? x >= a && x < b : x >= a || x < b;
}

/** pekerjaan sedang buka pada jam kota ini? */
export const jobOpen = (job: UrukJob, hour: number) => {
  const [a, b] = WORK_HOURS[job];
  return inShift(hour, a, b);
};

/** label jam "HH.MM–HH.MM" untuk teks HUD/menu */
export const jobHoursLabel = (job: UrukJob) => {
  const [a, b] = WORK_HOURS[job];
  const f = (h: number) => `${String(h).padStart(2, "0")}.00`;
  return `${f(a)}–${f(b)}`;
};

/** REVISI v37: pemberi quest ikut jam kerja pekerjaannya (di luar jam itu pulang → quest tidak tersedia) */
export const QUEST_JOB: Readonly<Record<string, UrukJob>> = {
  vendor: "market",
  farmer: "farm",
  fisher: "angler",
  boat: "fish",
  siduri: "palace",
  bakery: "market",
  letter: "office",
  water: "water",
  torch: "torch",
  weave: "market",
};
/** quest bisa diambil pada jam ini? (quest tak terdaftar → selalu) */
export const questOpen = (id: string, hour: number) => {
  const j = QUEST_JOB[id];
  return j ? jobOpen(j, hour) : true;
};

// ---------------------------------------------------------------- LAMPU
/** REVISI v37: jam lampu kota — 17.00 sampai 05.00 */
export const LIGHT_HOURS = [17, 5] as const;
/** lampu, obor & api menyala pada jam ini? (h < 0 = tidak menjelajah → ikut jam langit yang diberikan) */
export const lightsOn = (hour: number) => {
  if (!Number.isFinite(hour)) return true;
  const x = ((hour % 24) + 24) % 24;
  return x >= LIGHT_HOURS[0] || x < LIGHT_HOURS[1];
};
/** nyala lampu 0..1 dengan peralihan halus ±6 menit kota di sekitar 17.00 & 05.00 (tidak berkedip di batas jam) */
export function lightK(hour: number) {
  if (!Number.isFinite(hour)) return 1;
  const x = ((hour % 24) + 24) % 24;
  const on = Math.min(1, Math.max(0, (x - LIGHT_HOURS[0]) / 0.1)),
    off = Math.min(1, Math.max(0, (LIGHT_HOURS[1] - x) / 0.1));
  return x >= 12 ? on : off;
}

// ---------------------------------------------------------------- CUACA ACAK HARIAN
/** hash 0..1 deterministik per (hari kalender, saluran) */
function hash01(d: number, ch: number) {
  let h = (Math.imul(d | 0, 374761393) + Math.imul(ch + 1, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
/** jendela [a, b] jam absolut dengan tepi halus `ramp` jam */
const env = (x: number, a: number, b: number, ramp: number) => smooth(a, a + ramp, x) * (1 - smooth(b - ramp, b, x));
export interface UrukWeather {
  /** 0..1 */
  rain: number;
  /** 0..1 */
  fog: number;
}
/** peluang cuaca per hari kalender */
export const WEATHER_CHANCE = { rain: 0.18, fogMorning: 0.35, fogNight: 0.28 } as const;
/** hari kalender (mulai tengah malam) ke-cd hujan penuh? */
export const rainyDay = (cd: number) => hash01(cd, 1) < WEATHER_CHANCE.rain;
/**
 * cuaca kota pada hari kota `day` (dimulai 06.00) & jam `hour` (0..24). Hasil sama untuk hari & jam yang sama.
 * Hari hujan = hujan sepanjang hari (gerimis mulai/berhenti ±1 jam di sekitar tengah malam).
 */
export function urukWeather(day: number, hour: number, out: UrukWeather = { rain: 0, fog: 0 }): UrukWeather {
  out.rain = out.fog = 0;
  if (!(hour >= 0) || !Number.isFinite(day)) return out;
  // jam absolut sejak tengah malam hari kalender 0 (hari kota 1 dimulai pukul 06.00)
  const abs = (day - 1) * 24 + 6 + ((((hour - 6) % 24) + 24) % 24);
  const cd = Math.floor(abs / 24);
  let rain = 0,
    fog = 0;
  for (let d = cd - 1; d <= cd + 1; d++) {
    const t0 = d * 24;
    if (rainyDay(d)) rain = Math.max(rain, env(abs, t0 - 0.6, t0 + 24.6, 1.2));
    else {
      const amp = 0.75 + 0.25 * hash01(d, 4);
      if (hash01(d, 2) < WEATHER_CHANCE.fogMorning) fog = Math.max(fog, env(abs, t0 + 4.5, t0 + 9.5, 1.2) * amp);
      if (hash01(d, 3) < WEATHER_CHANCE.fogNight) fog = Math.max(fog, env(abs, t0 + 20.5, t0 + 27, 1.3) * amp);
    }
  }
  out.rain = rain;
  // hujan deras sudah menurunkan jarak pandang → kabut tipis saja saat hujan
  out.fog = Math.max(fog * (1 - rain), rain * 0.25);
  return out;
}