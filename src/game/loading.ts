// REVISI v7: layar loading global — tampil SEBELUM arena dibangun dan baru hilang setelah beberapa frame
// pertama arena selesai dirender (pembangunan geometri + kompilasi shader terjadi di balik layar ini).
import { create } from "zustand";

export const useLoading = create<{ text: string; sub: string }>(() => ({ text: "", sub: "" }));

let token = 0;
/** Tampilkan layar loading, jalankan `fn` setelah layar terlukis, lalu tunggu arena stabil sebelum menutup. */
export function withLoading(text: string, sub: string, fn: () => void, minMs = 900) {
  const id = ++token;
  const t0 = performance.now();
  useLoading.setState({ text, sub });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (id !== token) return;
    try { fn(); } finally {
      // tunggu sampai frame kembali lancar (atau maks 4 dtk), minimal minMs
      let frames = 0, smooth = 0, last = performance.now();
      const tick = () => {
        if (id !== token) return;
        const now = performance.now(), dt = now - last; last = now;
        frames++;
        smooth = dt < 50 ? smooth + 1 : 0;
        if ((frames >= 6 && smooth >= 4 && now - t0 >= minMs) || now - t0 > 4000) useLoading.setState({ text: "", sub: "" });
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }));
}
// ---------------------------------------------------------------- REVISI v8: loading awal (boot)
/** Layar loading pertama saat game dibuka: tetap tampil sampai pemandangan Uruk di lobby selesai dirender & frame stabil,
 *  baru setelah itu notifikasi "Miringkan HP" boleh muncul (tidak lagi tiba-tiba di atas layar kosong). */
export const useBoot = create<{ done: boolean; progress: number }>(() => ({ done: false, progress: 0 }));
let bootStarted = false;
/** REVISI LOADING v2: minimal 1.4 dtk (bukan 2.6), selesai begitu 12 frame berturut-turut lancar, maks 7 dtk.
 *  Progres hanya dikirim ke React bila naik ≥1% → layar loading tidak ikut membebani frame saat arena dibangun. */
export function startBootWatch(minMs = 1400, maxMs = 7000) {
  if (bootStarted) return;
  bootStarted = true;
  const t0 = performance.now();
  let last = t0, smooth = 0, shown = 0;
  const tick = () => {
    const now = performance.now(), dt = now - last; last = now;
    smooth = dt < 45 ? smooth + 1 : 0;
    const el = now - t0;
    // progres terasa jalan terus, tapi baru 100% saat frame stabil
    const p = Math.min(0.94, el / (minMs * 1.6)) * 0.8 + Math.min(1, smooth / 12) * 0.2;
    if ((el >= minMs && smooth >= 12) || el > maxMs) { useBoot.setState({ done: true, progress: 1 }); return; }
    if (p - shown >= 0.01) { shown = p; useBoot.setState({ progress: p }); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}