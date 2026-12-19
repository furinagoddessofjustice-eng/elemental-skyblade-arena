// PASIF "EA TERBANGUN" — efek serangan dasar Gilgamesh memakai Ea (setelah Raungan Ea):
//  · tebasan: bulan sabit angin MERAH tipis + garis angin yang melesat lurus
//  · tusukan: BOR angin merah (dua spiral berputar + inti) menembus jauh ke depan
//  · penutup: pusaran angin merah melingkar di tanah
//  · petir merah TIPIS bercabang menjalar dari bilah Ea; saat Energi Ea PENUH: Ea diselimuti aura emas-merah & petir hitam.
// Murni membaca g.gilEaHits / g.gilEaEnergy; pool tetap & dibatasi.
import * as THREE from "three";
import { clashPlayableEa } from "./clashPlayable";
import type { Game } from "../engine";
import { GIL_EA } from "../rules";
import { glowSprite } from "./builders";

const PI = Math.PI, TAU = PI * 2;
/** Posisi dunia ujung & genggaman Ea saat pasif Ea aktif (diisi entities.ts). */
export const eaBasicTip = { x: 0, y: 0, z: 0, ok: false };
export const eaBasicGrip = { x: 0, y: 0, z: 0, ok: false };
const add = (color: number, opacity = 0) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });

function crescentGeo() {
  // bulan sabit tipis: busur 150°, tebal di tengah, runcing di ujung (bidang XZ, muka +Z)
  const N = 28, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, a = -PI * 0.42 + u * PI * 0.84, w = Math.sin(u * PI) * 0.22;
    pos.push(Math.sin(a) * (1 - w), 0, Math.cos(a) * (1 - w), Math.sin(a) * (1 + w * 0.4), 0, Math.cos(a) * (1 + w * 0.4));
    if (i < N) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
function helixGeo(turns: number, r0: number, r1: number) {
  // pita spiral sepanjang +Z (0..1), jari-jari mengecil ke ujung → bentuk bor
  const N = 90, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, a = u * turns * TAU, r = r0 + (r1 - r0) * u, w = 0.05 * (1 - u * 0.6);
    pos.push(Math.cos(a) * r, Math.sin(a) * r, u - w, Math.cos(a) * r, Math.sin(a) * r, u + w);
    if (i < N) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}

export function createEaStrikeFx() {
  const root = new THREE.Group(); root.name = "ea-strike-fx";
  // tebasan
  const crescent = crescentGeo();
  const arcs = Array.from({ length: 6 }, () => { const core = new THREE.Mesh(crescent, add(0xff2a1a)), rim = new THREE.Mesh(crescent, add(0xffb08a)); rim.scale.set(0.97, 1, 0.97); const g = new THREE.Group(); g.add(core, rim); g.visible = false; root.add(g); return { g, core, rim }; });
  const streakGeo = new THREE.PlaneGeometry(0.16, 1); streakGeo.rotateX(-PI / 2); streakGeo.translate(0, 0, 0.5);
  const streaks = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(streakGeo, add(0xff3322)); m.visible = false; root.add(m); return m; });
  // bor
  const hA = helixGeo(5, 0.55, 0.12), hB = helixGeo(5, 0.4, 0.08);
  const coreGeo = new THREE.ConeGeometry(0.22, 1, 10, 1, true); coreGeo.rotateX(PI / 2); coreGeo.translate(0, 0, 0.5);
  const drills = Array.from({ length: 3 }, () => {
    const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
    const a = new THREE.Mesh(hA, add(0xff2a1a)), b = new THREE.Mesh(hB, add(0xffc0a0)); b.rotation.z = PI;
    const c = new THREE.Mesh(coreGeo, add(0xb00810)); spin.add(a, b, c); g.visible = false; root.add(g); return { g, spin, a, b, c };
  });
  // pusaran tanah
  const ringGeo = new THREE.RingGeometry(0.7, 1, 40, 1); ringGeo.rotateX(-PI / 2);
  const vort = Array.from({ length: 2 }, () => { const g = new THREE.Group(); const a = new THREE.Mesh(ringGeo, add(0xff2a1a)), b = new THREE.Mesh(ringGeo, add(0xffd257)); b.scale.setScalar(0.6); g.add(a, b); g.visible = false; root.add(g); return { g, a, b }; });
  // petir tipis (merah) + petir hitam (energi penuh)
  const MAXV = 1400;
  const mkLines = (color: number, blend: THREE.Blending) => {
    const geo = new THREE.BufferGeometry(); const buf = new Float32Array(MAXV * 3); geo.setAttribute("position", new THREE.BufferAttribute(buf, 3).setUsage(THREE.DynamicDrawUsage)); geo.setDrawRange(0, 0);
    const m = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95, blending: blend, depthWrite: false, fog: false })); m.frustumCulled = false; root.add(m);
    return { m, geo, buf, n: 0 };
  };
  const red = mkLines(0xff3020, THREE.AdditiveBlending), black = mkLines(0x080006, THREE.NormalBlending);
  const push = (L: typeof red, x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, jag: number, segs = 6) => {
    let px = x1, py = y1, pz = z1;
    for (let i = 1; i <= segs; i++) {
      if (L.n + 2 > MAXV) return;
      const u = i / segs, j = i === segs ? 0 : jag;
      const nx = x1 + (x2 - x1) * u + (Math.random() - 0.5) * j, ny = y1 + (y2 - y1) * u + (Math.random() - 0.5) * j, nz = z1 + (z2 - z1) * u + (Math.random() - 0.5) * j;
      const o = L.n * 3; L.buf[o] = px; L.buf[o + 1] = py; L.buf[o + 2] = pz; L.buf[o + 3] = nx; L.buf[o + 4] = ny; L.buf[o + 5] = nz; L.n += 2;
      px = nx; py = ny; pz = nz;
    }
  };
  const tipGlow = glowSprite(0xff2211, 1.4, 0), goldGlow = glowSprite(0xffd257, 2.2, 0);
  root.add(tipGlow, goldGlow);
  return {
    root,
    update(g: Game, t: number) {
      red.n = 0; black.n = 0;
      arcs.forEach((a) => (a.g.visible = false)); streaks.forEach((s) => (s.visible = false));
      drills.forEach((d) => (d.g.visible = false)); vort.forEach((v) => (v.g.visible = false));
      const on = g.active === 4 && !!g.gilEaKey && !g.ea && g.phase === "playing" && !clashPlayableEa(g);
      tipGlow.material.opacity = goldGlow.material.opacity = 0;
      if (!on) { red.geo.setDrawRange(0, 0); black.geo.setDrawRange(0, 0); eaBasicTip.ok = false; return; }
      let ai = 0, si = 0, di = 0, vi = 0;
      for (const h of g.gilEaHits ?? []) {
        const age = g.time - h.at;
        if (age < 0 || age > 0.5) continue;
        const f = 1 - age / 0.5, sn = Math.sin(h.yaw), cs = Math.cos(h.yaw);
        if ((h.k === 0 || h.k === 2) && ai < arcs.length) {
          const A = arcs[ai++]!, R = h.len * (0.7 + age * 1.2);
          A.g.visible = true; A.g.position.set(h.x, h.y + (h.k === 0 ? 1.3 : 1.0), h.z);
          A.g.rotation.set(0, h.yaw, h.k === 0 ? 0.45 : -0.12); A.g.scale.setScalar(R);
          (A.core.material as THREE.MeshBasicMaterial).opacity = 0.75 * f; (A.rim.material as THREE.MeshBasicMaterial).opacity = 0.35 * f;
          if (si < streaks.length) { const S = streaks[si++]!; S.visible = true; S.position.set(h.x + sn * (1 + age * 18), h.y + 1.15, h.z + cs * (1 + age * 18)); S.rotation.set(0, h.yaw, 0); S.scale.set(1.2 + f, 1, 3 + f * 2); (S.material as THREE.MeshBasicMaterial).opacity = 0.6 * f; }
          // petir merah tipis menjalar di sepanjang busur
          for (let b = 0; b < 3; b++) { const a1 = h.yaw - 0.9 + b * 0.6, a2 = a1 + 0.5; push(red, h.x + Math.sin(a1) * R, h.y + 1.2, h.z + Math.cos(a1) * R, h.x + Math.sin(a2) * R * 1.05, h.y + 1.1, h.z + Math.cos(a2) * R * 1.05, 0.35 * f); }
        } else if (h.k === 1 && di < drills.length) {
          const D = drills[di++]!, L = h.len * Math.min(1, age * 6 + 0.35);
          D.g.visible = true; D.g.position.set(h.x + sn * 0.8, h.y + 1.25, h.z + cs * 0.8); D.g.rotation.set(0, h.yaw, 0); D.g.scale.set(1 + (1 - f) * 0.5, 1 + (1 - f) * 0.5, L);
          D.spin.rotation.z = t * 28;
          (D.a.material as THREE.MeshBasicMaterial).opacity = 0.8 * f; (D.b.material as THREE.MeshBasicMaterial).opacity = 0.45 * f; (D.c.material as THREE.MeshBasicMaterial).opacity = 0.35 * f;
          for (let b = 0; b < 4; b++) { const u = Math.random(); push(red, h.x + sn * (0.8 + u * L), h.y + 1.25, h.z + cs * (0.8 + u * L), h.x + sn * (0.8 + u * L) + (Math.random() - 0.5) * 1.6, h.y + 1.25 + (Math.random() - 0.5) * 1.4, h.z + cs * (0.8 + u * L) + (Math.random() - 0.5) * 1.6, 0.3 * f, 4); }
        } else if (h.k === 3 && vi < vort.length) {
          const V = vort[vi++]!, R = (h.len + 3) * (0.4 + (1 - f) * 0.8);
          V.g.visible = true; V.g.position.set(h.x + sn * 2.2, 0.12, h.z + cs * 2.2); V.g.rotation.y = t * 6; V.g.scale.setScalar(R);
          (V.a.material as THREE.MeshBasicMaterial).opacity = 0.7 * f; (V.b.material as THREE.MeshBasicMaterial).opacity = 0.4 * f;
          for (let b = 0; b < 8; b++) { const a = (b / 8) * TAU + t * 3; push(red, h.x + sn * 2.2, 0.2, h.z + cs * 2.2, h.x + sn * 2.2 + Math.cos(a) * R, 0.15 + Math.random() * 0.6, h.z + cs * 2.2 + Math.sin(a) * R, 0.6 * f, 7); }
        }
      }
      // petir tipis merah menjalar di bilah Ea (selalu, makin rapat seiring energi); energi PENUH → petir hitam + aura emas-merah
      const E = Math.min(1, (g.gilEaEnergy ?? 0) / GIL_EA.max), full = E >= 1;
      if (eaBasicTip.ok && eaBasicGrip.ok) {
        const T = eaBasicTip, G = eaBasicGrip;
        const n = (full ? 4 : E > 0.5 ? 2 : 1) * (Math.random() < 0.6 ? 1 : 0);
        for (let i = 0; i < n; i++) {
          const u = 0.35 + Math.random() * 0.65, x = G.x + (T.x - G.x) * u, y = G.y + (T.y - G.y) * u, z = G.z + (T.z - G.z) * u;
          push(red, x, y, z, x + (Math.random() - 0.5) * 0.9, y + (Math.random() - 0.5) * 0.9, z + (Math.random() - 0.5) * 0.9, 0.18, 3);
        }
        tipGlow.position.set(T.x, T.y, T.z); goldGlow.position.set((T.x + G.x) / 2, (T.y + G.y) / 2, (T.z + G.z) / 2);
        tipGlow.material.opacity = 0.25 + E * 0.35 + (full ? Math.sin(t * 18) * 0.15 : 0);
        tipGlow.scale.setScalar(0.8 + E * 0.8);
        if (full) {
          goldGlow.material.opacity = 0.35 + Math.sin(t * 6) * 0.12; goldGlow.scale.setScalar(2.4);
          for (let i = 0; i < 3; i++) {
            const a = Math.random() * TAU, r = 0.9 + Math.random() * 0.8;
            push(black, T.x, T.y, T.z, T.x + Math.cos(a) * r, T.y + (Math.random() - 0.3) * r, T.z + Math.sin(a) * r, 0.3, 5);
          }
          if (Math.random() < 0.5) push(red, T.x, T.y, T.z, T.x + (Math.random() - 0.5) * 2, T.y + Math.random() * 1.5, T.z + (Math.random() - 0.5) * 2, 0.4, 5);
        }
      }
      red.geo.setDrawRange(0, red.n); red.geo.getAttribute("position").needsUpdate = true;
      black.geo.setDrawRange(0, black.n); black.geo.getAttribute("position").needsUpdate = true;
    },
  };
}