// FILE: src/game/scene/anaFrostFx.ts  (FILE BARU — salin SELURUH isi di bawah ini ke src/game/scene/anaFrostFx.ts)
// REVISI Anastasya R "Mahkota Bintang Beku" → ARENA BEKU 10 dtk (off-field):
//  · lantai seluruh arena berubah jadi hamparan es kristal berpola retak-salju bercahaya biru
//  · gugusan kristal es tumbuh dari tanah di tepi arena, kabut dingin bergulung, salju & serpih es berjatuhan
//  · setiap musuh terbungkus BALOK ES kristal (mob beku), boss diselimuti embun es
// Murni membaca g.anaFrostT; pool instanced & dibatasi, tidak mengalokasi per frame.
import * as THREE from "three";
import type { Game } from "../engine";
import { ANA_R, ARENA_R } from "../rules";

const PI = Math.PI, TAU = PI * 2;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const hash = (i: number) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };

function frostTexture() {
  const S = 1024, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d")!, C = S / 2;
  const g = x.createRadialGradient(C, C, 0, C, C, C);
  g.addColorStop(0, "rgba(220,240,255,0.75)"); g.addColorStop(0.7, "rgba(170,215,255,0.55)"); g.addColorStop(0.93, "rgba(140,195,255,0.35)"); g.addColorStop(1, "rgba(140,195,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  // retakan es bercabang
  x.lineCap = "round";
  const branch = (px: number, py: number, a: number, len: number, w: number, d: number, seed: number) => {
    x.strokeStyle = `rgba(255,255,255,${0.35 + d * 0.2})`; x.lineWidth = w; x.beginPath(); x.moveTo(px, py);
    let cx = px, cy = py;
    for (let i = 0; i < 6; i++) { a += (hash(seed + i) - 0.5) * 0.7; cx += Math.cos(a) * len / 6; cy += Math.sin(a) * len / 6; x.lineTo(cx, cy); }
    x.stroke();
    if (d > 0) for (let k = 0; k < 2; k++) branch(cx, cy, a + (k ? 0.6 : -0.6), len * 0.55, w * 0.6, d - 1, seed * 3 + k * 17);
  };
  for (let i = 0; i < 14; i++) branch(C, C, (i / 14) * TAU, C * 0.42, 4, 2, i * 7 + 1);
  // kepingan salju besar
  for (let i = 0; i < 26; i++) {
    const a = hash(i * 3) * TAU, rr = C * (0.15 + hash(i * 5) * 0.75), sx = C + Math.cos(a) * rr, sy = C + Math.sin(a) * rr, s = 10 + hash(i) * 22;
    x.strokeStyle = "rgba(255,255,255,0.55)"; x.lineWidth = 2;
    for (let k = 0; k < 6; k++) { const b = (k / 6) * TAU; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(b) * s, sy + Math.sin(b) * s); x.stroke(); }
  }
  // cincin rune es
  for (const [rr, w] of [[0.62, 3], [0.88, 5]] as const) { x.strokeStyle = "rgba(255,255,255,0.5)"; x.lineWidth = w; x.beginPath(); x.arc(C, C, C * rr, 0, TAU); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function softTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.4, "rgba(255,255,255,0.35)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

export function createAnaFrostFx() {
  const root = new THREE.Group(); root.name = "ana-frost-fx";
  const R = ARENA_R + 4;
  const floorMat = new THREE.MeshBasicMaterial({ map: frostTexture(), transparent: true, opacity: 0, depthWrite: false, fog: false, color: 0xffffff });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 64).rotateX(-PI / 2), floorMat);
  floor.position.y = 0.06; floor.renderOrder = 3; root.add(floor);
  const sheenMat = new THREE.MeshBasicMaterial({ map: floorMat.map, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, color: 0x8fc8ff });
  const sheen = new THREE.Mesh(new THREE.CircleGeometry(R * 0.98, 64).rotateX(-PI / 2), sheenMat);
  sheen.position.y = 0.08; sheen.renderOrder = 3; root.add(sheen);
  // kristal es pejal (lit) untuk gugusan tepi arena & balok es musuh
  const crystalGeo = new THREE.OctahedronGeometry(1, 0); crystalGeo.scale(0.35, 1, 0.35);
  const iceMat = new THREE.MeshStandardMaterial({ color: 0xcfeaff, emissive: 0x4f8fd8, emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85, flatShading: true });
  const NC = 64;
  const cluster = new THREE.InstancedMesh(crystalGeo, iceMat, NC); cluster.frustumCulled = false; cluster.count = 0; root.add(cluster);
  const NE = 60;
  const shellGeo = new THREE.IcosahedronGeometry(1, 0);
  const shellMat = new THREE.MeshStandardMaterial({ color: 0xdff2ff, emissive: 0x5aa0ff, emissiveIntensity: 0.5, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.5, flatShading: true, depthWrite: false });
  const shells = new THREE.InstancedMesh(shellGeo, shellMat, NE); shells.frustumCulled = false; shells.count = 0; shells.renderOrder = 4; root.add(shells);
  const spikes = new THREE.InstancedMesh(crystalGeo, iceMat, NE * 3); spikes.frustumCulled = false; spikes.count = 0; root.add(spikes);
  // salju, serpih es, kabut
  const soft = softTexture();
  const NS = 320;
  const snow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), NS);
  snow.frustumCulled = false; snow.count = 0; snow.renderOrder = 6; root.add(snow);
  const NM = 40;
  const mist = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0.22, color: 0xcfe6ff, fog: false }), NM);
  mist.frustumCulled = false; mist.count = 0; mist.renderOrder = 5; root.add(mist);
  for (const m of [cluster, shells, spikes, snow, mist]) m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const o = new THREE.Object3D();
  const light = new THREE.PointLight(0x9fd0ff, 0, 60, 1.4); light.position.set(0, 9, 0); root.add(light);
  let k = 0, lastT = 0;
  return {
    root,
    update(g: Game, t: number, cam: THREE.Camera) {
      const dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t;
      const ft = g.anaFrostT ?? 0, dur = ANA_R.frost.dur;
      const target = ft > 0 ? clamp01(ft / 0.8) : 0;
      k += (target - k) * Math.min(1, dt * (target > k ? 5 : 2.5));
      const on = k > 0.01;
      root.visible = on;
      if (!on) { cluster.count = shells.count = spikes.count = snow.count = mist.count = 0; light.intensity = 0; return; }
      const grow = clamp01((dur - ft) / 0.9);
      floorMat.opacity = 0.62 * k; sheenMat.opacity = (0.25 + Math.sin(t * 2.2) * 0.08) * k;
      floor.scale.setScalar(0.2 + grow * 0.8); sheen.scale.setScalar(0.2 + grow * 0.8); sheen.rotation.y = t * 0.05;
      light.intensity = 2.2 * k;
      // gugusan kristal di tepi arena
      let n = 0;
      for (let i = 0; i < NC; i++) {
        const a = (i / NC) * TAU + hash(i) * 0.12, rr = ARENA_R * (0.82 + hash(i * 3) * 0.22), h = (0.9 + hash(i * 7) * 2.6) * grow * k;
        if (h < 0.02) continue;
        o.position.set(Math.sin(a) * rr, h * 0.45, Math.cos(a) * rr);
        o.rotation.set((hash(i * 5) - 0.5) * 0.6, a, (hash(i * 9) - 0.5) * 0.6);
        o.scale.set(h * 0.8, h, h * 0.8); o.updateMatrix(); cluster.setMatrixAt(n++, o.matrix);
      }
      cluster.count = n;
      // musuh terbungkus es
      let ns = 0, np = 0;
      for (const e of g.enemies) {
        if (e.dead || e.spawnT > 0 || ns >= NE) continue;
        const boss = e.kind === 2, r = e.r * (boss ? 1.05 : 1.25);
        if (!boss) {
          o.position.set(e.x, e.y + r * 0.9, e.z); o.rotation.set(0.2, e.id * 0.7, 0.1); o.scale.set(r, r * 1.25, r); o.updateMatrix(); shells.setMatrixAt(ns++, o.matrix);
        }
        for (let j = 0; j < (boss ? 3 : 2) && np < NE * 3; j++) {
          const a = e.id * 1.3 + j * 2.1, h = (boss ? 1.4 : 0.8) * r * k;
          o.position.set(e.x + Math.sin(a) * r * 0.8, h * 0.4, e.z + Math.cos(a) * r * 0.8);
          o.rotation.set(Math.sin(a) * 0.4, a, Math.cos(a) * 0.4); o.scale.set(h * 0.7, h, h * 0.7); o.updateMatrix(); spikes.setMatrixAt(np++, o.matrix);
        }
      }
      shells.count = ns; spikes.count = np;
      // salju & serpih es berjatuhan di seluruh arena
      for (let i = 0; i < NS; i++) {
        const u = (t * (0.12 + hash(i) * 0.1) + hash(i * 3)) % 1, a = hash(i * 5) * TAU, rr = Math.sqrt(hash(i * 7)) * R;
        o.position.set(Math.sin(a) * rr + Math.sin(t + i) * 0.6, 14 * (1 - u), Math.cos(a) * rr);
        o.quaternion.copy(cam.quaternion); o.scale.setScalar((0.08 + hash(i * 11) * 0.14) * k); o.updateMatrix(); snow.setMatrixAt(i, o.matrix);
      }
      snow.count = NS;
      for (let i = 0; i < NM; i++) {
        const a = (i / NM) * TAU + t * 0.04, rr = 4 + hash(i * 2) * (R - 6);
        o.position.set(Math.sin(a) * rr, 0.6 + hash(i) * 0.5, Math.cos(a) * rr);
        o.quaternion.copy(cam.quaternion); o.scale.setScalar((5 + hash(i * 4) * 4) * k); o.updateMatrix(); mist.setMatrixAt(i, o.matrix);
      }
      mist.count = NM;
      for (const m of [cluster, shells, spikes, snow, mist]) m.instanceMatrix.needsUpdate = true;
    },
  };
}