// FILE: src/game/scene/gilEaFx.ts  (FILE BARU — salin SELURUH isi di bawah ini ke src/game/scene/gilEaFx.ts)
// REVISI Gilgamesh PLAYABLE — Enuma Elish memakai sinematik yang sama megahnya dengan Enuma Elish World Boss Gilgamesh:
//  · awan badai hitam-merah berputar di langit, kilat langit
//  · aura merah-hitam membungkus Gilgamesh + 3 cincin aura berputar
//  · garis badai merah berputar mengelilingi ujung Ea
//  · pusaran GALAKSI merah-hitam di bawah kaki sebagai pijakan
//  · petir merah SIMETRIS memancar dari ujung Ea (sudut dibagi rata), menjalar di galaksi, menyambar tanah saat dilepas
//  · pelepasan: pilar merah dari langit menghantam tanah, gelombang kejut silinder & cincin, kilatan putih
// Murni membaca g.ea (Gilgamesh playable); pool instanced & dibatasi.
import * as THREE from "three";
import type { Game } from "../engine";
import { GIL_Q } from "../rules";
import { glowSprite } from "./builders";

const PI = Math.PI, TAU = PI * 2;
/** Posisi dunia ujung Ea pada model Gilgamesh (diisi entities.ts tiap frame saat Enuma Elish). */
export const playableEaTip = { x: 0, y: 0, z: 0, ok: false };
const add = (color: number, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });

/** Pusaran galaksi merah-hitam (sama dengan pijakan Enuma Elish boss). */
function galaxyTexture(dark: boolean) {
  const S = 512, c = S / 2, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d")!, bg = x.createRadialGradient(c, c, 0, c, c, c);
  if (dark) { bg.addColorStop(0, "rgba(0,0,0,0.95)"); bg.addColorStop(0.55, "rgba(10,0,4,0.8)"); bg.addColorStop(1, "rgba(0,0,0,0)"); }
  else { bg.addColorStop(0, "rgba(255,235,220,1)"); bg.addColorStop(0.08, "rgba(255,60,30,0.95)"); bg.addColorStop(0.4, "rgba(150,0,10,0.35)"); bg.addColorStop(1, "rgba(0,0,0,0)"); }
  x.fillStyle = bg; x.fillRect(0, 0, S, S);
  for (let a = 0; a < 4; a++) for (let i = 0; i < 520; i++) {
    const u = i / 520, th = a * (TAU / 4) + u * 4.6, r = 14 + u * (c - 24), sp = (Math.random() - 0.5) * (8 + u * 46);
    const px = c + Math.cos(th) * r + Math.cos(th + PI / 2) * sp, py = c + Math.sin(th) * r + Math.sin(th + PI / 2) * sp, al = (1 - u) * 0.75 + 0.1;
    x.fillStyle = dark ? `rgba(0,0,0,${al})` : Math.random() < 0.12 ? `rgba(255,220,200,${al})` : `rgba(${200 + Math.random() * 55 | 0},${Math.random() * 40 | 0},${Math.random() * 30 | 0},${al})`;
    x.beginPath(); x.arc(px, py, (1 - u) * 7 + Math.random() * 3, 0, TAU); x.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createGilEaFx() {
  const root = new THREE.Group(); root.name = "gil-ea-fx";
  const o = new THREE.Object3D(), v = new THREE.Vector3();
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(m); return m; };
  // awan badai
  const glowSrc = glowSprite(0xffffff, 1), glowMap = glowSrc.material.map; glowSrc.material.dispose();
  const CLOUDS = 34;
  const cloudMat = new THREE.SpriteMaterial({ map: glowMap, color: 0x12030a, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const cloudRed = new THREE.SpriteMaterial({ map: glowMap, color: 0xff1a10, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const clouds: { s: THREE.Sprite; a: number; r: number; h: number; z: number }[] = [];
  for (let i = 0; i < CLOUDS; i++) {
    const red = i % 4 === 0, sp = new THREE.Sprite(red ? cloudRed : cloudMat);
    const a = (i / CLOUDS) * TAU * 3.1, r = 3 + ((i * 37) % 31), z = red ? 9 + (i % 3) * 3 : 16 + ((i * 13) % 12);
    root.add(sp); clouds.push({ s: sp, a, r, h: 5.5 + ((i * 7) % 5) * 0.8, z });
  }
  // aura merah-hitam
  const darkAura = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0x0a0003, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  const redAura = glowSprite(0xff1408, 10, 0), redAura2 = glowSprite(0x9a0010, 18, 0);
  const auraRings = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(2.6 + i * 1.1, 0.07, 6, 48), add(i === 1 ? 0x1a0005 : 0xff2a14, 0)); if (i === 1) (m.material as THREE.MeshBasicMaterial).blending = THREE.NormalBlending; root.add(m); return m; });
  root.add(darkAura, redAura, redAura2);
  // garis badai merah
  const STREAKS = 36;
  const streaks = inst(new THREE.CylinderGeometry(0.05, 0.25, 1, 4).rotateX(PI / 2), add(0xff4a22, 0.75), STREAKS);
  // petir
  const BOLTS = 44, SEG = 8;
  const boltCore = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), add(0xfff0f0, 0), BOLTS * SEG);
  const boltGlow = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), add(0xff2414, 0), BOLTS * SEG);
  const boltPts = new Float32Array(BOLTS * (SEG + 1) * 3), boltW = new Float32Array(BOLTS);
  let boltT = 0, boltN = 0, boltSeed = 0;
  const skyFlash = glowSprite(0xff5a4a, 80, 0); root.add(skyFlash);
  const tipGlow = glowSprite(0xff2a14, 4, 0); root.add(tipGlow);
  // galaksi
  const galaxy = new THREE.Group(); root.add(galaxy);
  const galDarkMat = new THREE.MeshBasicMaterial({ map: galaxyTexture(true), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const galRedMat = new THREE.MeshBasicMaterial({ map: galaxyTexture(false), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  const galRed2Mat = galRedMat.clone();
  const disc = () => new THREE.CircleGeometry(1, 64).rotateX(-PI / 2);
  const galDark = new THREE.Mesh(disc(), galDarkMat), galRed = new THREE.Mesh(disc(), galRedMat), galRed2 = new THREE.Mesh(disc(), galRed2Mat);
  galDark.position.y = -0.06; galRed2.position.y = 0.05; galDark.renderOrder = 2; galRed.renderOrder = 3; galRed2.renderOrder = 3;
  const galRim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 6, 96).rotateX(PI / 2), add(0xff3a1a, 0));
  const galCore = glowSprite(0xff2a10, 3, 0);
  galaxy.add(galDark, galRed, galRed2, galRim, galCore);
  // pelepasan
  const pillarMat = add(0xff3018, 0);
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.6, 160, 32, 1, true), pillarMat); root.add(pillar);
  const pillarCoreMat = add(0xfff0d0, 0);
  const pillarCore = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 160, 16, 1, true), pillarCoreMat); root.add(pillarCore);
  const shockMat = add(0xff5a2a, 0), shock = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 5, 64, 1, true), shockMat); root.add(shock);
  const shock2Mat = add(0xffd890, 0), shock2 = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 96).rotateX(-PI / 2), shock2Mat); root.add(shock2);
  const shock3Mat = add(0xff2010, 0), shock3 = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 96).rotateX(-PI / 2), shock3Mat); root.add(shock3);
  const flash = glowSprite(0xffe6c0, 60, 0); root.add(flash);
  let gR = 1, gX = 0, gY = 0, gZ = 0;

  /** Petir SIMETRIS: sudut tiap baut dibagi rata mengelilingi ujung Ea (bukan acak berat sebelah). */
  function rebuildBolts(tx: number, ty: number, tz: number, ch: number, strike: boolean) {
    boltN = 0; boltSeed += 0.37;
    const want = Math.min(BOLTS, 12 + Math.round(ch * 20) + (strike ? 12 : 0));
    const rot = boltSeed;
    for (let b = 0; b < want; b++) {
      const kind = strike && b < 12 ? 3 : b % 4 === 3 ? 4 : b % 4 === 2 ? 2 : b % 4 === 1 ? 1 : 0;
      const a1 = rot + (b / want) * TAU + (Math.random() - 0.5) * 0.15;
      let ax = tx, ay = ty, az = tz, bx: number, by: number, bz: number;
      if (kind === 0) { const r = 8 + Math.random() * 12, el = 0.15 + Math.random() * 0.9; bx = tx + Math.cos(a1) * Math.cos(el) * r; by = ty + Math.sin(el) * r; bz = tz + Math.sin(a1) * Math.cos(el) * r; }
      else if (kind === 1) { const r = 5 + Math.random() * 10; bx = tx + Math.cos(a1) * r; by = ty + 9 + Math.random() * 5; bz = tz + Math.sin(a1) * r; }
      else if (kind === 2) { const r = 1 + Math.random() * 2; ax = tx + Math.cos(a1) * r * 0.4; ay = ty + (Math.random() - 0.5) * 1.2; az = tz + Math.sin(a1) * r * 0.4; bx = tx + Math.cos(a1 + 1.2) * r; by = ty + (Math.random() - 0.3) * 2; bz = tz + Math.sin(a1 + 1.2) * r; }
      else if (kind === 4) { const r1 = gR * 0.2, r2 = gR * (0.7 + Math.random() * 0.3), a2 = a1 + 0.9; ax = gX + Math.cos(a1) * r1; ay = gY + 0.1; az = gZ + Math.sin(a1) * r1; bx = gX + Math.cos(a2) * r2; by = gY + 0.1; bz = gZ + Math.sin(a2) * r2; }
      else { const r = 10 + Math.random() * 16; bx = tx + Math.cos(a1) * r; by = 0; bz = tz + Math.sin(a1) * r; }
      const len = Math.hypot(bx - ax, by - ay, bz - az), jag = Math.min(3, len * 0.13);
      for (let i = 0; i <= SEG; i++) {
        const u = i / SEG, j = i === 0 || i === SEG ? 0 : jag, o3 = (b * (SEG + 1) + i) * 3;
        boltPts[o3] = ax + (bx - ax) * u + (Math.random() - 0.5) * j;
        boltPts[o3 + 1] = ay + (by - ay) * u + (Math.random() - 0.5) * j;
        boltPts[o3 + 2] = az + (bz - az) * u + (Math.random() - 0.5) * j;
      }
      boltW[b] = kind === 3 ? 0.34 : kind === 2 ? 0.09 : kind === 4 ? 0.12 : 0.2;
      boltN++;
    }
  }
  const hideAll = () => { root.visible = false; streaks.count = boltCore.count = boltGlow.count = 0; };
  let lastT = 0;
  return {
    root,
    update(g: Game, t: number, cam: THREE.Camera) {
      void cam;
      const dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t;
      const ea = g.ea;
      if (!ea || g.active !== 4) { hideAll(); playableEaTip.ok = false; return; }
      root.visible = true;
      const p = g.p, T1 = GIL_Q.rise, T2 = T1 + GIL_Q.spin, T3 = T2 + GIL_Q.strike;
      const ch = Math.min(1, ea.t / T3), struck = ea.t >= T3, u = struck ? Math.min(1, (ea.t - T3) / 0.9) : 0;
      const T = playableEaTip.ok ? playableEaTip : null;
      const cx = p.x, cy = p.y + 1.3, cz = p.z, tipX = T ? T.x : p.x, tipY = T ? T.y : p.y + 3.8, tipZ = T ? T.z : p.z, feetY = p.y;
      // awan badai
      cloudMat.opacity = Math.min(0.85, ch * 1.3) * (struck ? 1 - u * 0.6 : 1);
      cloudRed.opacity = (0.18 + ch * 0.4) * (0.6 + Math.random() * 0.4) + (struck ? (1 - u) * 0.5 : 0);
      clouds.forEach((c, i) => {
        const a = c.a + t * (0.12 + (i % 3) * 0.05);
        c.s.position.set(cx + Math.cos(a) * c.r * (0.5 + ch * 0.6), tipY + 3 + c.h, cz + Math.sin(a) * c.r * (0.5 + ch * 0.6));
        c.s.scale.setScalar(c.z * (0.5 + ch * 0.7));
      });
      // aura merah-hitam
      const fadeA = struck ? 1 - u : 1;
      darkAura.position.set(cx, cy, cz); darkAura.scale.set(1.4 + ch * 0.9, 2.2 + ch * 1.1, 1.4 + ch * 0.9);
      (darkAura.material as THREE.MeshBasicMaterial).opacity = Math.min(0.35, ch * 0.5) * fadeA;
      redAura.position.set(cx, cy, cz); redAura.material.opacity = Math.min(0.9, ch * 1.2) * (0.75 + Math.sin(t * 17) * 0.25) * fadeA;
      redAura.scale.setScalar(6 + ch * 5 + Math.sin(t * 9) * 0.6);
      redAura2.position.set(cx, cy, cz); redAura2.material.opacity = ch * 0.45 * fadeA; redAura2.scale.setScalar(12 + ch * 9);
      auraRings.forEach((m, i) => {
        m.position.set(cx, cy - 0.6 + i * 0.6, cz);
        m.rotation.set(PI / 2 + Math.sin(t * 1.3 + i) * 0.35, t * (i % 2 ? -2.5 : 3), Math.cos(t * 1.1 + i) * 0.3);
        m.scale.setScalar(0.6 + ch * 0.6);
        (m.material as THREE.MeshBasicMaterial).opacity = Math.min(i === 1 ? 0.7 : 0.85, ch * 1.4) * fadeA;
      });
      tipGlow.position.set(tipX, tipY, tipZ); tipGlow.material.opacity = Math.min(1, ch * 1.5) * fadeA; tipGlow.scale.setScalar(3 + ch * 5 + Math.sin(t * 25) * 0.6);
      // garis badai berputar mengelilingi ujung Ea
      for (let i = 0; i < STREAKS; i++) {
        const a = (i / STREAKS) * TAU + t * (3 + ch * 6), rr = 1.2 + (i % 6) * 0.55 * (0.5 + ch), yy = tipY - 1.5 + ((i * 7) % 13) * 0.3;
        o.position.set(tipX + Math.cos(a) * rr, yy, tipZ + Math.sin(a) * rr);
        v.set(tipX + Math.cos(a + 0.5) * rr, yy + 0.4, tipZ + Math.sin(a + 0.5) * rr); o.lookAt(v);
        o.scale.set(1, 1, (1.5 + ch * 3) * fadeA + 0.001); o.updateMatrix(); streaks.setMatrixAt(i, o.matrix);
      }
      streaks.count = STREAKS; streaks.instanceMatrix.needsUpdate = true;
      // galaksi di bawah kaki
      gR = 2.2 + ch * 6.5 + Math.sin(t * 3) * 0.15; gY = Math.max(0.12, feetY - 0.12); gX = p.x; gZ = p.z;
      const galOn = !struck || u < 1;
      galaxy.visible = galOn;
      if (galOn) {
        const fade = struck ? 1 - u : Math.min(1, ch * 3);
        galaxy.position.set(gX, gY, gZ);
        galDark.scale.setScalar(gR * 1.15); galRed.scale.setScalar(gR); galRed2.scale.setScalar(gR * 0.7);
        galDark.rotation.y = t * 0.5; galRed.rotation.y = t * 1.4; galRed2.rotation.y = -t * 2.3;
        galDarkMat.opacity = 0.85 * fade; galRedMat.opacity = 0.95 * fade; galRed2Mat.opacity = 0.6 * fade;
        galRim.scale.setScalar(gR); (galRim.material as THREE.MeshBasicMaterial).opacity = (0.5 + Math.sin(t * 14) * 0.3) * fade;
        galCore.material.opacity = 0.8 * fade; galCore.scale.setScalar(2 + ch * 3);
      }
      // petir simetris
      boltT -= dt;
      if (boltT <= 0) { rebuildBolts(tipX, tipY, tipZ, ch, struck && u < 0.6); boltT = 0.05 + Math.random() * 0.05; }
      let nb = 0;
      const flick = 0.55 + Math.random() * 0.45;
      for (let b = 0; b < boltN; b++) for (let i = 0; i < SEG; i++) {
        const o3 = (b * (SEG + 1) + i) * 3;
        o.position.set(boltPts[o3]!, boltPts[o3 + 1]!, boltPts[o3 + 2]!);
        v.set(boltPts[o3 + 3]!, boltPts[o3 + 4]!, boltPts[o3 + 5]!);
        const len = o.position.distanceTo(v); o.lookAt(v);
        o.scale.set(boltW[b]!, boltW[b]!, len); o.updateMatrix(); boltCore.setMatrixAt(nb, o.matrix);
        o.scale.set(boltW[b]! * 4, boltW[b]! * 4, len); o.updateMatrix(); boltGlow.setMatrixAt(nb, o.matrix);
        nb++;
      }
      boltCore.count = boltGlow.count = nb;
      boltCore.instanceMatrix.needsUpdate = boltGlow.instanceMatrix.needsUpdate = true;
      (boltCore.material as THREE.MeshBasicMaterial).opacity = Math.min(1, 0.4 + ch) * flick * (struck ? 1 - u * 0.7 : 1);
      (boltGlow.material as THREE.MeshBasicMaterial).opacity = Math.min(0.55, 0.15 + ch * 0.45) * flick * (struck ? 1 - u * 0.7 : 1);
      skyFlash.position.set(tipX, tipY + 6, tipZ);
      skyFlash.material.opacity = Math.random() < 0.08 + ch * 0.12 ? 0.25 + ch * 0.25 : skyFlash.material.opacity * 0.8;
      // pelepasan: pilar merah + gelombang kejut berlapis
      pillar.visible = pillarCore.visible = shock.visible = shock2.visible = shock3.visible = flash.visible = struck;
      if (struck) {
        const top = Math.max(tipY, feetY + 1) + 40;
        pillar.position.set(ea.x, top / 2, ea.z); pillarCore.position.set(ea.x, top / 2, ea.z);
        pillar.scale.set(4 + u * 9, top / 160, 4 + u * 9); pillarCore.scale.set(3 + u * 4, top / 160, 3 + u * 4); pillar.rotation.y = t * 4;
        pillarMat.opacity = (1 - u) * 0.9; pillarCoreMat.opacity = (1 - u) * 0.8;
        shock.position.set(ea.x, 2.5, ea.z); shock.scale.set(2 + u * 38, 1 + u * 2, 2 + u * 38); shockMat.opacity = (1 - u) * 0.7;
        shock2.position.set(ea.x, 0.15, ea.z); shock2.scale.setScalar(2 + u * 45); shock2Mat.opacity = (1 - u) * 0.9;
        const u2 = Math.min(1, u * 1.4); shock3.position.set(ea.x, 0.17, ea.z); shock3.scale.setScalar(1 + u2 * 30); shock3Mat.opacity = (1 - u2) * 0.8;
        flash.position.set(ea.x, 6, ea.z); flash.material.opacity = (1 - u) * (1 - u) * 0.9;
      }
    },
  };
}