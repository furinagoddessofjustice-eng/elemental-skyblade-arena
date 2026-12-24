// FILE: src/game/urukSchedule.ts  (salin SEMUA isi di bawah baris ini, Ctrl+A → Delete → tempel)
// Source path: src/game/urukSchedule.ts
// REVISI v36 — JADWAL KERJA NPC URUK (satu sumber kebenaran untuk tampilan & logika).
//  Warga hanya bekerja di jam kerjanya → aktivitas tidak menumpuk & kota lebih ringan (NPC di luar jam kerja tidak
//  dihitung & tidak digambar). Jam kota 0..24 (civicView.hour); −1 = tidak sedang menjelajah → semua dianggap aktif.
//   - NELAYAN (perahu jala & awaknya, kerja perahu malam pemain) : 19.00 – 07.00
//   - PELABUHAN (lapak jual ikan, pembeli ikan, kuli)              : 07.00 – 19.00  (buka saat nelayan tidak melaut)
//   - PETANI GANDUM                                                 : 07.00 – 16.00  (lalu pulang)
//   - PASAR (pedagang kios, pembeli/penawar) & KERETA KUDA          : 03.00 – 15.00  (setelah itu sepi)
//   - separuh PEJALAN KAKI biasa                                    : 05.00 – 21.00  (malam kota sepi)
export type UrukJob = "fish" | "harbor" | "farm" | "market" | "stroll";

/** [jam mulai, jam selesai) — bila mulai > selesai, shift melewati tengah malam */
export const WORK_HOURS: Readonly<Record<UrukJob, readonly [number, number]>> = {
  fish: [19, 7],
  harbor: [7, 19],
  farm: [7, 16],
  market: [3, 15],
  /** separuh pejalan kaki biasa pulang larut malam (kota sepi & ringan) */
  stroll: [5, 21],
};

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