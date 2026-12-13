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