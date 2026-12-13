// Lantai World Boss (Stage 10/20/30/40): bentuk organik mengikuti organicArenaRadius,
// permukaan alami (salju / basalt lahar). Lantai 75 & 100 memakai lantai dari chinaArena.ts / persiaArena.ts.
import * as THREE from "three";
import { lavaGroundTextures, snowGroundTexture } from "./natureTex";
import { organicArenaRadius, WORLD_BOSS_STAGES } from "../rules";

const PI = Math.PI;
const TAU = PI * 2;
// REVISI PEMADATAN: World Boss kini Lantai 10/20/30/40 (urutan arena tetap sama)
const STAGES = WORLD_BOSS_STAGES.slice(0, 4);
const SPAN = 64; // satuan dunia yang ditutup satu tekstur

/** Satu entri per World Boss (25/50/75/100) agar indeks tetap sama dengan arena. */
const THEMES = STAGES;

export function createBossTerrain() {
  return THEMES.map((_stage, index) => {
    const root = new THREE.Group();
    root.name = `boss-terrain-${index}`;
    root.visible = false;
    // Lantai 75 (Colosseum Qin) & 100 (Istana Persepolis) memakai lantai arena sendiri — tidak dibangun di sini.
    if (index >= 2) return root;
    const stage = STAGES[index]!;
    const R = (a: number) => organicArenaRadius(stage, a);

    const points: THREE.Vector2[] = [];
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * TAU;
      points.push(new THREE.Vector2(Math.cos(a) * R(a), -Math.sin(a) * R(a)));
    }
    const geometry = new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth: 2.2, bevelEnabled: false, steps: 1 });
    const uv = geometry.getAttribute("uv");
    // REVISI 25 & 50: arena lebih luas → tekstur alami yang berulang mulus (salju sungguhan / basalt retak lava)
    const natural = index === 0 || index === 1;
    const NSPAN = 26;
    for (let i = 0; i < uv.count; i++) {
      if (natural) uv.setXY(i, uv.getX(i) / NSPAN, uv.getY(i) / NSPAN);
      else uv.setXY(i, (uv.getX(i) + SPAN / 2) / SPAN, (uv.getY(i) + SPAN / 2) / SPAN);
    }
    let floorMat: THREE.Material;
    if (index === 0) floorMat = new THREE.MeshLambertMaterial({ map: snowGroundTexture(1) });
    else { const lv = lavaGroundTextures(1); floorMat = new THREE.MeshLambertMaterial({ map: lv.map, emissive: 0xffffff, emissiveMap: lv.glow, emissiveIntensity: 1.2 }); }
    const floor = new THREE.Mesh(geometry, floorMat);
    floor.rotation.x = -PI / 2;
    floor.position.y = -2.2;
    root.add(floor);

    // REVISI: 25 & 50 tanpa pembatas di tepi arena — pemandangan luas ada di bossVistas.ts
    return root;
  });
}