// Browser-side render diagnostics; no React state in the frame loop.
import type { Camera, Object3D, WebGLRenderer } from "three";
import { RES_MUL, useSettings } from "./settings";

export const TARGET_RESOLUTION = 900;
/** Render tajam tapi tetap lancar: sisi terpendek ±900px, TIDAK melebihi kerapatan layar perangkat
 *  (sebelumnya bisa melampaui DPR sehingga HP landscape merender terlalu banyak piksel & patah-patah).
 *  tier 0 = hemat (HP lambat ±750px), 1 = normal, 2 = tajam (±1035px). */
export function resolutionRatio(width: number, height: number, tier = 1, quality: 0 | 1 | 2 = 1) {
  const shortest = Math.max(1, Math.min(width, height));
  const floor = Math.max(1, Math.ceil(TARGET_RESOLUTION / shortest * 10000) / 10000);
  const dpr = typeof window !== "undefined" && window.devicePixelRatio ? window.devicePixelRatio : 2;
  // batas bawah 740p tetap dijaga; di atas itu tidak melebihi kerapatan layar perangkat
  const minRatio = Math.ceil(740 / shortest * 10000) / 10000;
  const q = RES_MUL[quality];
  // Rendah: boleh di bawah 740p (HP lemah lancar). Tinggi: boleh sampai 1.25× kerapatan layar (maks 3).
  if (quality === 0) return Math.max(0.6, Math.min(floor * q * ([0.85, 1, 1.1][tier] ?? 1), Math.max(1, dpr)));
  return Math.max(1, minRatio, Math.min(floor * q * ([0.83, 1, 1.15][tier] ?? 1), Math.min(2, Math.max(1, dpr) * (quality === 2 ? 1.25 : 1))));
}
export function createFrameProbe(gl: WebGLRenderer) {
  let last = 0, elapsed = 0, sum = 0, count = 0, slow = 0, fast = 0;
  let tier = 1;
  /** REVISI v9: batas atas tier. Setelah tier turun karena berat, tier tidak naik lagi melewati batas ini →
   *  resolusi tidak naik-turun terus (tiap ganti resolusi = canvas dialokasi ulang = tersendat sesaat). */
  let ceiling = 2;
  const samples: { interval: number; work: number; calls: number; triangles: number }[] = [];
  const dips: { wave: number; fx: number; ms: number; programs: number }[] = [];
  let latest = { fps: 0, work: 0, calls: 0, triangles: 0, ratio: 1 };
  const resize = () => {
    const target = resolutionRatio(gl.domElement.clientWidth, gl.domElement.clientHeight, tier, useSettings.getState().quality);
    // REVISI v9: abaikan selisih kecil (<3%) — mengubah pixel ratio memaksa alokasi ulang buffer (hitch)
    const cur = gl.getPixelRatio();
    if (Math.abs(cur - target) > Math.max(0.01, cur * 0.03)) gl.setPixelRatio(target);
  };
  return {
    sample(now: number, work: number, dt: number, wave: number, fx: number) {
      const interval = last ? now - last : 0;
      last = now;
      if (document.hidden || interval <= 0 || interval > 500) return;
      const row = { interval, work, calls: gl.info.render.calls, triangles: gl.info.render.triangles };
      if (import.meta.env.DEV) {
        samples.push(row);
        if (samples.length > 600) samples.shift();
        if (interval > 45) {
          const prev = dips[dips.length - 1];
          if (!prev || prev.wave !== wave || prev.fx !== fx) dips.push({ wave, fx, ms: interval, programs: gl.info.programs?.length ?? 0 });
          else prev.ms = Math.max(prev.ms, interval);
          if (dips.length > 30) dips.shift();
        }
      }
      elapsed += dt; sum += interval; count++;
      if (elapsed < 1) return;
      const average = sum / count;
      latest = { fps: Math.round(1000 / average), work, calls: row.calls, triangles: row.triangles, ratio: gl.getPixelRatio() };
      slow = average > 24 ? slow + elapsed : 0;
      fast = average < 17.5 ? fast + elapsed : 0;
      // REVISI v9: turun tier perlu berat 3 dtk berturut-turut (dulu 2 dtk — lonjakan sesaat saat skill besar ikut menurunkan resolusi)
      // REVISI v12 (grafis "tiba-tiba turun"): dulu batas atas dikunci PERMANEN begitu tier turun sekali (mis. saat layar
      //  loading/arena baru dibangun) → resolusi hero & efek tetap buram sampai game ditutup. Kini lonjakan karena loading
      //  (rata-rata > 120 ms) tidak dihitung, dan batas atas pulih lagi setelah 20 dtk lancar berturut-turut.
      if (average > 120) slow = 0;
      if (slow > 3 && tier > 0) { tier--; ceiling = tier; slow = fast = 0; resize(); }
      else if (fast > 12 && tier < ceiling) { tier++; slow = fast = 0; resize(); }
      else if (fast > 20 && ceiling < 2) { ceiling++; }
      elapsed = sum = count = 0;
    },
    resize,
    get latest() { return latest; },
    report() {
      const sorted = samples.map((s) => s.interval).sort((a, b) => a - b);
      const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
      return `# Skyfrost render report\nFrames: ${samples.length}\nFPS: ${latest.fps}\nFrame p95: ${p95.toFixed(1)} ms\nGame work: ${latest.work.toFixed(2)} ms\nDraw calls: ${latest.calls}\nTriangles: ${latest.triangles}\nPixel ratio: ${gl.getPixelRatio()}\nGPU time: unavailable; frame interval also includes browser/display wait\nRenderer: ${gl.getContext().getParameter(gl.getContext().RENDERER)}\nDips: ${JSON.stringify(dips)}`;
    },
    async sweep(scene: Object3D, camera: Camera) {
      // Diagnostic-only weighing at a fixed camera; never leave a group hidden.
      const results: { group: string; calls: number; triangles: number; cpuMs: number }[] = [];
      const render = async () => {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        const start = performance.now(); gl.render(scene, camera);
        return { calls: gl.info.render.calls, triangles: gl.info.render.triangles, cpuMs: performance.now() - start };
      };
      results.push({ group: "all", ...await render() });
      for (const group of scene.children.filter((o) => o.visible)) {
        const visible = group.visible;
        try { group.visible = false; results.push({ group: group.name || group.type, ...await render() }); }
        finally { group.visible = visible; }
      }
      return results;
    },
  };
}