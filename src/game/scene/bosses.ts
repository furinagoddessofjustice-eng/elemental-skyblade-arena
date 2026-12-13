// Boss rigs registry and elite monsters with thematic biological details and articulated poses.
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, crystal, cyl, gem, glowSprite, mats, outline, shard, sph, tor, type V3 } from "./builders";
import { buildKingRig } from "./worldBosses";
import { WORLD_HD_FACTORIES } from "./worldBossesHD";
import { MINI_FACTORIES } from "./miniBosses";
import { gajahMadaHD, odaNobunagaHD } from "./regionBosses";

const PI = Math.PI;
const TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const BN = 0xded3b8;

export interface BossRig {
  root: THREE.Group;
  scale: number;
  update: (e: Enemy, t: number, dt: number) => void;
}

/** Smoothed 0..1 "winding up an attack" value shared by every rig. */
function windUp() {
  let u = 0;
  return (e: Enemy, dt: number) => {
    u += ((e.wind > 0 && e.freezeT <= 0 ? 1 : 0) - u) * (1 - Math.exp(-9 * dt));
    return u;
  };
}

/**
 * REVISI PERFORMA: model boss TIDAK lagi dibangun semuanya saat game dibuka (dulu 16 mini boss + 4 World Boss +
 * Gilgamesh sekaligus → lobby berat & memori HP penuh). Sekarang tiap model dibuat saat boss itu pertama kali tampil.
 * Indeks: 0..2 = slot boss biasa lama (fallback), 3..6 = World Boss, 7 = Gilgamesh, 8 = Gajah Mada, 9 = Oda Nobunaga,
 * 100+ = mini boss (100 + indeks MINI_BOSSES).
 */
export function createBossRigs() {
  const cache = new Map<number, BossRig>();
  const made: BossRig[] = [];
  let solid: THREE.Material | null = null;
  const LEGACY = [2, 4, 0];
  const key = (i: number) => (i >= 0 && i < 3 ? 100 + LEGACY[i]! : i);
  const factory = (k: number): (() => BossRig) | undefined =>
    k >= 3 && k <= 6 ? WORLD_HD_FACTORIES[k - 3] : k === 7 ? buildKingRig : k === 8 ? gajahMadaHD : k === 9 ? odaNobunagaHD : k >= 100 ? MINI_FACTORIES[k - 100] : undefined;
  return {
    /** Model untuk indeks boss — dibuat saat pertama kali diminta. `onNew` dipanggil sekali untuk menambahkannya ke scene. */
    get(i: number, onNew: (r: BossRig) => void): BossRig {
      const k = key(i);
      const hit = cache.get(k);
      if (hit) return hit;
      const make = factory(k) ?? factory(100 + LEGACY[0]!)!;
      const r = make();
      if (!solid) { const m = mats().lit.clone(); m.transparent = false; m.opacity = 1; m.depthWrite = true; solid = m; }
      const sm = solid;
      r.root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && m.material === mats().lit) m.material = sm;
      });
      cache.set(k, r); made.push(r); onNew(r);
      return r;
    },
    /** Semua model yang sudah pernah dibuat (untuk disembunyikan saat tidak dipakai). */
    made,
  };
}




function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number) {
  o.position.set(x, y, z);
  return o;
}