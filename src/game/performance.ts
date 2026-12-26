// Browser-side render diagnostics; no React state in the frame loop.
import type { Camera, Object3D, WebGLRenderer } from "three";
import { RES_MUL, useSettings } from "./settings";

export const TARGET_RESOLUTION = 900;
/** Render tajam tapi tetap lancar: sisi terpendek ±900px,
 *  Sedang sampai DPR perangkat (maks 2.75), Tinggi sampai 1.25× DPR (maks 3). */
export function resolutionRatio(width: number, height: number, tier = 1, quality: 0 | 1 | 2 | 3 = 1) {
  const shortest = Math.max(1, Math.min(width, height));
  const floor = Math.max(1, Math.ceil((TARGET_RESOLUTION / shortest) * 10000) / 10000);
  const dpr = typeof window !== "undefined" && window.devicePixelRatio ? window.devicePixelRatio : 2;
  // REVISI v51 (GRAFIS "TIBA-TIBA BURIK"): di Sedang/Tinggi resolusi TIDAK PERNAH turun di bawah ±860p (dulu 740p) —
  //  penurunan otomatis karena HP berat kini nyaris tak terlihat, bukan lompatan buram mendadak di tengah main.
  // REVISI v60: Ultra (PC) — minimal 1080p di sisi terpendek
  const minRatio = Math.ceil(((quality === 3 ? 1080 : quality === 2 ? 900 : 860) / shortest) * 10000) / 10000;
  const q = RES_MUL[quality];
  // Rendah: boleh di bawah 740p (HP lemah lancar).
  if (quality === 0) {
    return Math.max(0.6, Math.min(floor * q * ([0.85, 1, 1.1][tier] ?? 1), Math.max(1, dpr)));
  }
  const maxRatio = quality === 3 ? Math.min(3, Math.max(1.5, dpr * 1.5)) : quality === 2 ? Math.min(3, Math.max(1, dpr) * 1.25) : Math.min(2.75, Math.max(1, dpr));
  const tierMul = [0.9, 1, 1.15][tier] ?? 1;
  return Math.max(1, minRatio, Math.min(floor * q * tierMul, maxRatio));
}

export function createFrameProbe(gl: WebGLRenderer) {
  let last = 0, elapsed = 0, sum = 0, count = 0, slow = 0, fast = 0;
  let tier = 1;
  let ceiling = 2;
  /** REVISI v51: jumlah penurunan tier — setelah 2× turun, batas atas tidak dinaikkan lagi (cegah naik-turun bolak-balik) */
  let drops = 0;
  const samples: { interval: number; work: number; calls: number; triangles: number }[] = [];
  const dips: { wave: number; fx: number; ms: number; programs: number }[] = [];
  let latest = { fps: 0, work: 0, calls: 0, triangles: 0, ratio: 1 };
  const resize = () => {
    const target = resolutionRatio(
      gl.domElement.clientWidth,
      gl.domElement.clientHeight,
      tier,
      useSettings.getState().quality,
    );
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
          if (!prev || prev.wave !== wave || prev.fx !== fx) {
            dips.push({ wave, fx, ms: interval, programs: gl.info.programs?.length ?? 0 });
          } else {
            prev.ms = Math.max(prev.ms, interval);
          }
          if (dips.length > 30) dips.shift();
        }
      }
      elapsed += dt;
      sum += interval;
      count++;
      if (elapsed < 1) return;
      const average = sum / count;
      latest = {
        fps: Math.round(1000 / average),
        work,
        calls: row.calls,
        triangles: row.triangles,
        ratio: gl.getPixelRatio(),
      };
      // REVISI v51: lonjakan sesaat saat efek besar (ulti, ledakan, banyak FX) TIDAK lagi menurunkan resolusi —
      //  dulu satu ulti berat menurunkan tier & mengunci batas atas → grafis buram sampai game ditutup.
      //  Pulih juga lebih mudah: HP 60 Hz yang stabil ±45 fps (≤ 24 ms) kini dihitung "lancar".
      const heavyFx = fx > 40;
      slow = average > 30 && !heavyFx ? slow + elapsed : heavyFx ? slow : 0;
      fast = average < 24 ? fast + elapsed : 0;
      if (average > 120) slow = 0;
      if (slow > 6 && tier > 0) {
        drops++;
        tier--;
        ceiling = tier;
        slow = fast = 0;
        resize();
      } else if (fast > 6 && tier < ceiling) {
        tier++;
        slow = fast = 0;
        resize();
      } else if (fast > 12 && ceiling < 2 && drops < 2) {
        ceiling++;
      }
      elapsed = sum = count = 0;
    },
    resize,
    get latest() {
      return latest;
    },
    report() {
      const sorted = samples.map((s) => s.interval).sort((a, b) => a - b);
      const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
      return `# Skyfrost render report\nFrames: ${samples.length}\nFPS: ${latest.fps}\nFrame p95: ${p95.toFixed(1)} ms\nGame work: ${latest.work.toFixed(2)} ms\nDraw calls: ${latest.calls}\nTriangles: ${latest.triangles}\nPixel ratio: ${gl.getPixelRatio()}\nGPU time: unavailable; frame interval also includes browser/display wait\nRenderer: ${gl.getContext().getParameter(gl.getContext().RENDERER)}\nDips: ${JSON.stringify(dips)}`;
    },
    async sweep(scene: Object3D, camera: Camera) {
      const results: { group: string; calls: number; triangles: number; cpuMs: number }[] = [];
      const render = async () => {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        const start = performance.now();
        gl.render(scene, camera);
        return {
          calls: gl.info.render.calls,
          triangles: gl.info.render.triangles,
          cpuMs: performance.now() - start,
        };
      };
      results.push({ group: "all", ...(await render()) });
      for (const group of scene.children.filter((o) => o.visible)) {
        const visible = group.visible;
        try {
          group.visible = false;
          results.push({ group: group.name || group.type, ...(await render()) });
        } finally {
          group.visible = visible;
        }
      }
      return results;
    },
  };
}