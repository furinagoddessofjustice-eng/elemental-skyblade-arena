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
import { GIL_Q, GIL_T } from "../rules";
const GIL_T_HALF = GIL_T.half;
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
  // REVISI MEGAH: kubah langit merah-hitam yang menggelapkan dunia selama Ea diisi
  const skyDomeMat = new THREE.MeshBasicMaterial({ color: 0x2a0004, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, fog: false });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 16), skyDomeMat); skyDome.renderOrder = -2; root.add(skyDome);
  // REVISI MEGAH: 4 pilar sekunder simetris + topan spiral merah mengelilingi pilar utama
  const subPillarMat = add(0xff2a10, 0);
  const subPillars = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.2, 120, 16, 1, true), subPillarMat); root.add(m); return m; });
  const HELIX = 120;
  const helix = inst(new THREE.CylinderGeometry(0.08, 0.35, 1, 4).rotateX(PI / 2), add(0xff3a1e, 0.85), HELIX);
  const helixDark = inst(new THREE.CylinderGeometry(0.12, 0.5, 1, 4).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: 0x140006, transparent: true, opacity: 0.7, depthWrite: false, fog: false }), HELIX);
  // garis-garis merah (sirkuit cahaya) mengalir dari langit ke Ea saat diisi — seperti Fate/Zero
  const LINES = 24;
  const redLines = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), add(0xff2a18, 0), LINES);

  // ===== SKILL T "Hempasan Aura Ea" (Break Fase 3 versi playable): topan aura merah-hitam berbentuk kerucut ke depan
  const swirlTex = (() => {
    const W = 256, H = 256, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const x = cv.getContext("2d")!;
    for (let i = 0; i < 28; i++) {
      const y0 = (i / 28) * H, w = 2 + ((i * 7) % 5) * 3, al = 0.25 + ((i * 13) % 7) / 10;
      const gr = x.createLinearGradient(0, 0, W, 0);
      gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.3, `rgba(255,255,255,${al})`); gr.addColorStop(0.7, `rgba(255,255,255,${al})`); gr.addColorStop(1, "rgba(255,255,255,0)");
      x.strokeStyle = gr; x.lineWidth = w;
      x.beginPath(); x.moveTo(0, y0); x.bezierCurveTo(W * 0.33, y0 + 40, W * 0.66, y0 - 40, W, y0 + 20); x.stroke();
    }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  })();
  const brk = new THREE.Group(); root.add(brk);
  const coneGeo = (r: number) => new THREE.ConeGeometry(r, 1, 40, 1, true).rotateX(-PI / 2).translate(0, 0, 0.5);
  const mkCone = (color: number, opacity: number, dark = false) => {
    const m = new THREE.MeshBasicMaterial({ color, map: swirlTex.clone(), transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: dark ? THREE.NormalBlending : THREE.AdditiveBlending, fog: false });
    if (m.map) { m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.needsUpdate = true; }
    return m;
  };
  const brkCones = [
    new THREE.Mesh(coneGeo(1), mkCone(0x1a0006, 0, true)),
    new THREE.Mesh(coneGeo(0.86), mkCone(0xff2414, 0)),
    new THREE.Mesh(coneGeo(0.62), mkCone(0xff7a50, 0)),
    new THREE.Mesh(coneGeo(0.35), mkCone(0xfff0e0, 0)),
  ];
  brkCones.forEach((m, i) => { m.renderOrder = 4 + i; brk.add(m); });
  const BWIND = 140;
  const brkWind = inst(new THREE.CylinderGeometry(0.06, 0.3, 1, 4).rotateX(PI / 2), add(0xff4a28, 0.9), BWIND);
  const brkScarMat = new THREE.MeshBasicMaterial({ map: glowMap, color: 0xff1a08, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const brkScar = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5), brkScarMat); brkScar.renderOrder = 2; brk.add(brkScar);
  // REVISI: bekas PARIT TOPAN milik T sendiri (merah-emas memanjang searah hempasan + garis angin), bukan retakan/galaksi Enuma Elish
  const scarRoot = new THREE.Group(); scarRoot.visible = false;
  const scarMat = new THREE.MeshBasicMaterial({ map: glowMap, color: 0xff5a1e, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const scarGold = new THREE.MeshBasicMaterial({ color: 0xffc84a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
  const scarBed = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5), scarMat); scarBed.renderOrder = 2; scarRoot.add(scarBed);
  const scarLines = [-2, -1, 0, 1, 2].map((k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 1).rotateX(-PI / 2).translate(0, 0.02, 0.5), scarGold); m.userData["k"] = k; m.renderOrder = 3; scarRoot.add(m); return m; });
  const brkFlash = glowSprite(0xffd0b0, 30, 0); root.add(brkFlash);
  // ===== REVISI T: sinematik pra-hempasan seperti Break Fase 3 boss — portal emas → KUNCI Ea (belum jadi) → langit merah & tirai merah → Ea terbentuk
  const cine = new THREE.Group(); root.add(cine); cine.visible = false;
  const gold = (c: number, op = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: op < 1, opacity: op, fog: false });
  const cinePortal = new THREE.Group(); cine.add(cinePortal);
  const portalRings = [1, 0.74, 0.5].map((r, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, i ? 0.03 : 0.07, 8, 64), add(i === 1 ? 0xfff2c0 : 0xffc640, 0)); cinePortal.add(m); return m; });
  const portalCore = new THREE.Mesh(new THREE.CircleGeometry(0.96, 48), add(0xc07a10, 0)); cinePortal.add(portalCore);
  const portalSpokes = inst(new THREE.BoxGeometry(1, 1, 1), add(0xffe08a, 0), 16); cinePortal.add(portalSpokes);
  const portalGlow = glowSprite(0xffb640, 3.2, 0); cinePortal.add(portalGlow);
  // kunci Ea: gagang cincin emas, batang emas berukir, mata kunci berupa 3 ruas hitam bergaris merah (cikal bakal Ea)
  const key = new THREE.Group(); cine.add(key);
  const keyBody = new THREE.Group(); key.add(keyBody);
  const GK = 0xe8b844, GK2 = 0xb8841e;
  const at = (m: THREE.Mesh, z: number) => { m.position.z = z; return m; };
  keyBody.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 10, 32), gold(GK)), -0.78));
  keyBody.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 24), gold(GK2)), -0.78));
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.2, 12).rotateX(PI / 2), gold(GK)); keyBody.add(shaft);
  for (let i = 0; i < 4; i++) keyBody.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.014, 6, 16), gold(GK2)), -0.45 + i * 0.22));
  const keyBits: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 14).rotateX(PI / 2), gold(0x0b0a10)); seg.position.z = 0.62 + i * 0.17; keyBody.add(seg); keyBits.push(seg);
    const line = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.01, 4, 20), add(0xff2414, 0.95)); line.position.z = 0.62 + i * 0.17; keyBody.add(line);
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.08), gold(GK)); tooth.position.set(i % 2 ? 0.1 : -0.1, 0, 0.62 + i * 0.17); keyBody.add(tooth);
  }
  const keyGlow = glowSprite(0xff2a14, 2.2, 0); key.add(keyGlow); keyGlow.position.z = 0.75;
  const keyGold = glowSprite(0xffd257, 2.6, 0); key.add(keyGold);
  // tirai sirkuit merah turun dari langit (melingkar), seperti Fate/Zero
  const curtainTex = (() => {
    const W = 128, H = 512, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d")!;
    for (let i = 0; i < 9; i++) {
      const cx = 8 + i * 14 + ((i * 5) % 4); x.fillStyle = `rgba(255,${40 + (i % 3) * 30},30,${0.5 + (i % 2) * 0.4})`; x.fillRect(cx, 0, 2 + (i % 2), H);
      for (let k = 0; k < 14; k++) { const y = ((k * 97 + i * 41) % H); x.fillRect(cx, y, (k % 2 ? 9 : -9), 2); x.fillRect(cx + (k % 2 ? 9 : -9), y, 2, 16 + (k % 3) * 10); }
    }
    const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.15, "rgba(0,0,0,1)"); gr.addColorStop(0.85, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    x.globalCompositeOperation = "destination-in"; x.fillStyle = gr; x.fillRect(0, 0, W, H);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  })();
  const CURT = 14;
  const curtainMat = new THREE.MeshBasicMaterial({ map: curtainTex, color: 0xff3020, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  const curtains = Array.from({ length: CURT }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0), curtainMat); m.renderOrder = 3; cine.add(m); return m; });
  const redSun = glowSprite(0xff1a0a, 40, 0); cine.add(redSun);
  const formFlash = glowSprite(0xfff0d8, 9, 0); cine.add(formFlash);
  const _q = new THREE.Vector3();
  function updateCine(b: { t: number; dx: number; dz: number }, p: { x: number; y: number; z: number }, t: number) {
    const k1 = GIL_T.portal, k2 = k1 + GIL_T.key, k3 = k2 + GIL_T.red, R = GIL_T.raise;
    const on = b.t < R + 0.25; cine.visible = on; if (!on) return null;
    const yaw = Math.atan2(b.dx, b.dz), fx = b.dx, fz = b.dz;
    // portal di depan dada Gilgamesh
    const pOpen = Math.min(1, b.t / k1), pClose = b.t < k2 ? 1 : Math.max(0, 1 - (b.t - k2) / (GIL_T.red * 0.6));
    const ps = pOpen * pClose;
    cinePortal.visible = ps > 0.01;
    cinePortal.position.set(p.x + fx * 1.5, p.y + 1.9, p.z + fz * 1.5); cinePortal.rotation.set(0, yaw, 0); cinePortal.scale.setScalar(0.01 + ps * 0.95);
    portalRings.forEach((m, i) => { m.rotation.z = t * (i % 2 ? -2.5 : 3); (m.material as THREE.MeshBasicMaterial).opacity = 0.8 * ps; });
    (portalCore.material as THREE.MeshBasicMaterial).opacity = 0.16 * ps; portalGlow.material.opacity = 0.4 * ps;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + t * 1.4; o.position.set(Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0); o.rotation.set(0, 0, a); o.scale.set(0.2, 0.025, 0.02); o.updateMatrix(); portalSpokes.setMatrixAt(i, o.matrix); }
    portalSpokes.count = 16; portalSpokes.instanceMatrix.needsUpdate = true; (portalSpokes.material as THREE.MeshBasicMaterial).opacity = 0.9 * ps;
    // kunci: keluar dari portal → diputar → naik ke atas kepala & menarik garis merah → lebur menjadi Ea
    const kOn = b.t >= k1 * 0.6 && b.t < R + 0.05; key.visible = kOn;
    let tip: { x: number; y: number; z: number } | null = null;
    if (kOn) {
      const emerge = Math.min(1, (b.t - k1 * 0.6) / (GIL_T.key * 0.55)), turn = Math.max(0, Math.min(1, (b.t - k1 - GIL_T.key * 0.45) / (GIL_T.key * 0.55)));
      const lift = b.t < k2 ? 0 : Math.min(1, (b.t - k2) / (GIL_T.red * 0.5)), sl = lift * lift * (3 - 2 * lift);
      const bx = p.x + fx * (1.5 - emerge * 0.55), by = p.y + 1.9, bz = p.z + fz * (1.5 - emerge * 0.55);
      const ux = p.x + fx * 0.25, uy = p.y + 4.2, uz = p.z + fz * 0.25;
      key.position.set(bx + (ux - bx) * sl, by + (uy - by) * sl, bz + (uz - bz) * sl);
      // menunjuk ke portal, lalu tegak ke langit saat diangkat
      _q.set(key.position.x + fx * (1 - sl), key.position.y + sl * 1.5, key.position.z + fz * (1 - sl)); key.lookAt(_q);
      keyBody.rotation.z = turn * PI * 0.5 + (b.t > k2 ? (b.t - k2) * (6 + (b.t - k2) * 14) : 0);
      const fade = b.t < k3 ? 1 : Math.max(0, 1 - (b.t - k3) / (GIL_T.form * 0.7));
      key.scale.setScalar((0.35 + emerge * 0.75) * (0.4 + fade * 0.6));
      keyGlow.material.opacity = (0.4 + lift * 0.6) * fade * (0.8 + Math.sin(t * 30) * 0.2); keyGlow.scale.setScalar(1.5 + lift * 3);
      keyGold.material.opacity = 0.3 * fade * (1 - lift * 0.5);
      key.visible = fade > 0.02;
      tip = { x: key.position.x, y: key.position.y + 0.6 * sl, z: key.position.z };
    }
    // langit merah + tirai sirkuit merah turun dari langit
    const red = b.t < k2 ? 0 : Math.min(1, (b.t - k2) / (GIL_T.red * 0.7)), redFade = b.t < R ? 1 : Math.max(0, 1 - (b.t - R) / 0.25);
    curtainMat.opacity = 0.85 * red * redFade; curtainTex.offset.y = -t * 0.8;
    curtains.forEach((m, i) => {
      const a = (i / CURT) * TAU + t * 0.25, rr = 8.5 + (i % 3) * 1.4, drop = red * (26 + (i % 4) * 3);
      m.position.set(p.x + Math.cos(a) * rr, p.y + 30, p.z + Math.sin(a) * rr); m.lookAt(p.x, p.y + 30, p.z); m.scale.set(2.4 + (i % 2), Math.max(0.01, drop), 1);
    });
    redSun.position.set(p.x, p.y + 34, p.z); redSun.material.opacity = 0.55 * red * redFade; redSun.scale.setScalar(30 + red * 30);
    formFlash.position.set(p.x + fx * 0.25, p.y + 4.2, p.z + fz * 0.25);
    const fu = b.t < k3 ? 0 : Math.min(1, (b.t - k3) / GIL_T.form); formFlash.material.opacity = Math.sin(fu * PI) * 0.95; formFlash.scale.setScalar(4 + fu * 9);
    return { tip, red };
  }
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
  /** Petir hempasan: dari ujung Ea menjalar ke depan sepanjang kerucut topan (simetris kiri-kanan). */
  function rebuildBreakBolts(tx: number, ty: number, tz: number, dx: number, dz: number, reach: number) {
    boltN = 0; boltSeed += 0.37;
    const want = 28, sx = -dz, sz = dx;
    for (let b = 0; b < want; b++) {
      const side = b % 2 ? 1 : -1, k = Math.floor(b / 2) / (want / 2), d = reach * (0.35 + k * 0.65);
      const spread = Math.tan(GIL_T_HALF) * d * (0.3 + ((b * 7) % 5) / 6);
      const ax = tx, ay = ty, az = tz;
      const bx = tx + dx * d + sx * spread * side, by = Math.max(0, ty - d * 0.18 + (((b * 5) % 7) - 3) * 0.6), bz = tz + dz * d + sz * spread * side;
      const len = Math.hypot(bx - ax, by - ay, bz - az), jag = Math.min(3.5, len * 0.12);
      for (let i = 0; i <= SEG; i++) {
        const u = i / SEG, j = i === 0 || i === SEG ? 0 : jag, o3 = (b * (SEG + 1) + i) * 3;
        boltPts[o3] = ax + (bx - ax) * u + (Math.random() - 0.5) * j;
        boltPts[o3 + 1] = ay + (by - ay) * u + (Math.random() - 0.5) * j;
        boltPts[o3 + 2] = az + (bz - az) * u + (Math.random() - 0.5) * j;
      }
      boltW[b] = b < 6 ? 0.3 : 0.16; boltN++;
    }
  }
  const drawBolts = (flick: number, aCore: number, aGlow: number) => {
    let nb = 0;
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
    (boltCore.material as THREE.MeshBasicMaterial).opacity = aCore * flick;
    (boltGlow.material as THREE.MeshBasicMaterial).opacity = aGlow * flick;
  };
  /** Garis merah mengalir dari langit menuju ujung Ea (simetris). */
  const drawRedLines = (tipX: number, tipY: number, tipZ: number, t: number, k: number) => {
    for (let i = 0; i < LINES; i++) {
      const a = (i / LINES) * TAU + t * 0.6, r = 14 + (i % 3) * 5, ph = (t * 1.6 + i * 0.37) % 1;
      const sx = tipX + Math.cos(a) * r, sy = tipY + 18 + (i % 4) * 3, sz = tipZ + Math.sin(a) * r;
      // segmen pendek bergerak dari langit ke Ea
      const u0 = ph, u1 = Math.min(1, ph + 0.35);
      o.position.set(sx + (tipX - sx) * u0, sy + (tipY - sy) * u0, sz + (tipZ - sz) * u0);
      v.set(sx + (tipX - sx) * u1, sy + (tipY - sy) * u1, sz + (tipZ - sz) * u1);
      const len = o.position.distanceTo(v); o.lookAt(v); o.scale.set(0.09, 0.09, len); o.updateMatrix(); redLines.setMatrixAt(i, o.matrix);
    }
    redLines.count = LINES; redLines.instanceMatrix.needsUpdate = true;
    (redLines.material as THREE.MeshBasicMaterial).opacity = 0.9 * k;
  };
  function updateBreak(g: Game, t: number, dt: number) {
    const b = g.gilBreak!, p = g.p, R = GIL_T.raise, blasting = b.t >= R;
    const kForm = GIL_T.portal + GIL_T.key + GIL_T.red;
    // aura & kilat baru menguat setelah langit memerah (fase kunci tetap tenang & berwibawa)
    const ch = Math.min(1, Math.max(0, (b.t - GIL_T.portal - GIL_T.key) / (R - GIL_T.portal - GIL_T.key)));
    const u = blasting ? Math.min(1, (b.t - R) / GIL_T.storm) : 0, fadeOut = blasting ? 1 - Math.max(0, (u - 0.7) / 0.3) : 1;
    const cs = updateCine(b, p, t);
    const T = b.t >= kForm && playableEaTip.ok ? playableEaTip : cs?.tip ?? (playableEaTip.ok ? playableEaTip : null);
    const tipX = T ? T.x : p.x, tipY = T ? T.y : p.y + 3.8, tipZ = T ? T.z : p.z, cx = p.x, cy = p.y + 1.3, cz = p.z;
    // aura merah-hitam di tubuh Gilgamesh
    darkAura.position.set(cx, cy, cz); darkAura.scale.set(1.6 + ch, 2.4 + ch, 1.6 + ch);
    (darkAura.material as THREE.MeshBasicMaterial).opacity = 0.35 * ch * fadeOut;
    redAura.position.set(cx, cy, cz); redAura.material.opacity = 0.85 * ch * (0.75 + Math.sin(t * 17) * 0.25) * fadeOut; redAura.scale.setScalar(6 + ch * 6);
    redAura2.position.set(cx, cy, cz); redAura2.material.opacity = 0.4 * ch * fadeOut; redAura2.scale.setScalar(12 + ch * 10);
    auraRings.forEach((m, i) => {
      m.position.set(tipX, tipY - 0.4 + i * 0.4, tipZ); m.rotation.set(PI / 2 + Math.sin(t * 1.3 + i) * 0.3, t * (i % 2 ? -3 : 3.5), 0);
      m.scale.setScalar(0.4 + ch * 0.5); (m.material as THREE.MeshBasicMaterial).opacity = 0.8 * ch * fadeOut;
    });
    tipGlow.position.set(tipX, tipY, tipZ); tipGlow.material.opacity = ch * fadeOut; tipGlow.scale.setScalar(3 + ch * 6 + Math.sin(t * 25) * 0.7);
    skyDome.position.set(cx, 0, cz); skyDomeMat.opacity = Math.max(0.32 * ch, 0.5 * (cs?.red ?? 0)) * fadeOut;
    if (!blasting && (cs?.red ?? 0) > 0) drawRedLines(tipX, tipY, tipZ, t, Math.max(ch, cs?.red ?? 0)); else redLines.count = 0;
    // garis badai berputar di ujung Ea
    for (let i = 0; i < STREAKS; i++) {
      const a = (i / STREAKS) * TAU + t * 8, rr = 0.9 + (i % 6) * 0.4, yy = tipY - 1 + ((i * 7) % 13) * 0.18;
      o.position.set(tipX + Math.cos(a) * rr, yy, tipZ + Math.sin(a) * rr);
      v.set(tipX + Math.cos(a + 0.5) * rr, yy + 0.3, tipZ + Math.sin(a + 0.5) * rr); o.lookAt(v);
      o.scale.set(1, 1, (1 + ch * 2.5) * fadeOut * Math.min(1, ch * 4 + (blasting ? 1 : 0)) + 0.001); o.updateMatrix(); streaks.setMatrixAt(i, o.matrix);
    }
    streaks.count = STREAKS; streaks.instanceMatrix.needsUpdate = true;
    // kerucut topan
    brk.visible = blasting;
    const yaw = Math.atan2(b.dx, b.dz);
    if (blasting) {
      const grow = 1 - Math.pow(1 - Math.min(1, u * 2.2), 3), L = 6 + grow * (b.len ?? GIL_T.len), W = Math.tan(GIL_T_HALF) * L;
      brk.position.set(tipX, Math.max(1.2, tipY - 0.6), tipZ); brk.rotation.set(0, yaw, 0);
      // kerucut sedikit menunduk ke tanah agar topan menyapu lantai
      const tilt = Math.atan2(Math.max(0.5, tipY - 1.2), L) * 0.85;
      brkCones.forEach((m, i) => {
        m.rotation.set(tilt, 0, t * (i % 2 ? -6 : 7)); m.scale.set(W, W * 0.8, L * (1 - i * 0.08));
        const mat = m.material as THREE.MeshBasicMaterial; if (mat.map) mat.map.offset.set(t * (1.5 + i * 0.6) * (i % 2 ? -1 : 1), -t * (2 + i));
        mat.opacity = (i === 0 ? 0.55 : i === 3 ? 0.55 * (1 - u) : 0.75) * fadeOut;
      });
      brkScar.position.set(0, 0.12 - brk.position.y, 0); brkScar.scale.set(W * 1.6, 1, L * 1.05); brkScarMat.opacity = 0.75 * fadeOut;
      // pusaran angin heliks melaju sepanjang kerucut
      const sx = -b.dz, sz = b.dx;
      for (let i = 0; i < BWIND; i++) {
        const ph = (i / BWIND + t * 0.9) % 1, d = ph * L, rad = Math.tan(GIL_T_HALF) * d * (0.55 + (i % 4) * 0.13), a = ph * 18 + i * 0.7 + t * 9;
        const yy = brk.position.y - Math.tan(tilt) * d + Math.sin(a) * rad * 0.6;
        o.position.set(tipX + b.dx * d + sx * Math.cos(a) * rad, Math.max(0.2, yy), tipZ + b.dz * d + sz * Math.cos(a) * rad);
        v.set(tipX + b.dx * (d + 1.2) + sx * Math.cos(a + 0.6) * rad, Math.max(0.2, yy + 0.3), tipZ + b.dz * (d + 1.2) + sz * Math.cos(a + 0.6) * rad);
        o.lookAt(v); o.scale.set(1, 1, (1.6 + (i % 3)) * fadeOut + 0.001); o.updateMatrix(); brkWind.setMatrixAt(i, o.matrix);
      }
      brkWind.count = BWIND; brkWind.instanceMatrix.needsUpdate = true;
      brkFlash.position.set(tipX + b.dx * 3, tipY, tipZ + b.dz * 3); brkFlash.material.opacity = Math.max(0, 1 - u * 3) * 0.9;
      boltT -= dt;
      if (boltT <= 0) { rebuildBreakBolts(tipX, tipY, tipZ, b.dx, b.dz, L); boltT = 0.05 + Math.random() * 0.04; }
      drawBolts(0.55 + Math.random() * 0.45, fadeOut, 0.55 * fadeOut);
    } else {
      brkWind.count = 0; brkFlash.material.opacity = 0;
      boltT -= dt;
      if (boltT <= 0) { rebuildBolts(tipX, tipY, tipZ, ch * 0.6, false); boltT = 0.06 + Math.random() * 0.05; }
      const pre = Math.min(1, ch * 4);
      drawBolts(0.55 + Math.random() * 0.45, (0.3 + ch * 0.6) * pre, (0.12 + ch * 0.35) * pre);
    }
  }
  const drawScar = (g: Game, t: number) => {
    const sc = g.gilScar, b = g.gilBreak, blasting = !!b && b.t >= GIL_T.raise;
    if (!sc || g.active !== 4 || blasting) { scarRoot.visible = false; return; }
    const age = Math.max(0, sc.t - GIL_T.storm), k = Math.max(0, 1 - age / 1.6);
    scarRoot.visible = k > 0; if (!scarRoot.visible) return;
    if (!scarRoot.parent) root.parent?.add(scarRoot);
    const L = 6 + (sc.len ?? GIL_T.len), W = Math.tan(GIL_T_HALF) * L;
    scarRoot.position.set(sc.x, 0.1, sc.z); scarRoot.rotation.set(0, Math.atan2(sc.dx, sc.dz), 0);
    scarBed.scale.set(W * 1.4, 1, L); scarMat.opacity = 0.55 * k * (0.85 + Math.sin(t * 9) * 0.15);
    scarLines.forEach((m) => { const kk = m.userData["k"] as number; m.position.x = kk * W * 0.22; m.rotation.y = -kk * GIL_T_HALF * 0.35; m.scale.set(1, 1, L * (0.75 + 0.05 * Math.abs(kk))); });
    scarGold.opacity = 0.7 * k;
  };
  const hideAll = () => { root.visible = false; cine.visible = false; streaks.count = boltCore.count = boltGlow.count = helix.count = helixDark.count = redLines.count = brkWind.count = 0; };
  let lastT = 0;
  return {
    root,
    update(g: Game, t: number, cam: THREE.Camera) {
      void cam;
      const dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t;
      const ea = g.ea;
      drawScar(g, t);
      if (g.gilBreak && !ea && g.active === 4) {
        root.visible = true;
        clouds.forEach((c) => { c.s.visible = false; }); galaxy.visible = false; skyFlash.material.opacity = 0;
        pillar.visible = pillarCore.visible = shock.visible = shock2.visible = shock3.visible = flash.visible = false;
        subPillars.forEach((m) => { m.visible = false; }); helix.count = helixDark.count = 0;
        updateBreak(g, t, dt);
        return;
      }
      brk.visible = false; brkWind.count = 0; brkFlash.material.opacity = 0; cine.visible = false;
      if (!ea || g.active !== 4) { hideAll(); playableEaTip.ok = false; return; }
      // REVISI v13: semua efek Ea HABIS di udara (selama `hold`) — saat Gilgamesh mulai turun, efek sudah tidak ada
      if (ea.t >= GIL_Q.rise + GIL_Q.spin + GIL_Q.strike + GIL_Q.hold) { hideAll(); return; }
      root.visible = true;
      clouds.forEach((c) => { c.s.visible = true; });
      const p = g.p, T1 = GIL_Q.rise, T2 = T1 + GIL_Q.spin, T3 = T2 + GIL_Q.strike;
      const ch = Math.min(1, ea.t / T3), struck = ea.t >= T3, u = struck ? Math.min(1, (ea.t - T3) / (GIL_Q.hold * 0.92)) : 0;
      const T = playableEaTip.ok ? playableEaTip : null;
      const cx = p.x, cy = p.y + 1.3, cz = p.z, tipX = T ? T.x : p.x, tipY = T ? T.y : p.y + 3.8, tipZ = T ? T.z : p.z, feetY = p.y;
      // awan badai
      cloudMat.opacity = Math.min(0.85, ch * 1.3) * (struck ? 1 - u : 1);
      cloudRed.opacity = ((0.18 + ch * 0.4) * (0.6 + Math.random() * 0.4) + (struck ? (1 - u) * 0.5 : 0)) * (struck ? 1 - u : 1);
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
      skyDome.position.set(cx, 0, cz); skyDomeMat.opacity = Math.min(0.45, ch * 0.6) * (struck ? 1 - u : 1);
      if (!struck) drawRedLines(tipX, tipY, tipZ, t, Math.min(1, ch * 1.6)); else redLines.count = 0;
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
      gR = 2.6 + ch * 10 + Math.sin(t * 3) * 0.2; gY = Math.max(0.12, feetY - 0.12); gX = p.x; gZ = p.z;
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
      (boltCore.material as THREE.MeshBasicMaterial).opacity = Math.min(1, 0.4 + ch) * flick * (struck ? 1 - u : 1);
      (boltGlow.material as THREE.MeshBasicMaterial).opacity = Math.min(0.55, 0.15 + ch * 0.45) * flick * (struck ? 1 - u : 1);
      skyFlash.position.set(tipX, tipY + 6, tipZ);
      skyFlash.material.opacity = (Math.random() < 0.08 + ch * 0.12 ? 0.25 + ch * 0.25 : skyFlash.material.opacity * 0.8) * (struck ? 1 - u : 1);
      // pelepasan: pilar merah + gelombang kejut berlapis
      pillar.visible = pillarCore.visible = shock.visible = shock2.visible = shock3.visible = flash.visible = struck;
      subPillars.forEach((m) => { m.visible = struck; });
      if (!struck) helix.count = helixDark.count = 0;
      if (struck) {
        // 4 pilar sekunder simetris menghantam sekeliling titik ledakan
        subPillars.forEach((m, i) => {
          const a = (i / 4) * TAU + PI / 4 + u * 0.8, rr = 6 + u * 16;
          m.position.set(ea.x + Math.cos(a) * rr, 60, ea.z + Math.sin(a) * rr); m.scale.set(1.5 + u * 3, 1, 1.5 + u * 3);
        });
        subPillarMat.opacity = (1 - u) * 0.7;
        // topan spiral merah-hitam naik mengelilingi pilar
        for (let i = 0; i < HELIX; i++) {
          const ph = (i / HELIX + t * 0.7) % 1, a = ph * TAU * 5 + t * 6 + (i % 2) * PI, rr = 3 + ph * 9 + u * 6, yy = ph * 46;
          o.position.set(ea.x + Math.cos(a) * rr, yy, ea.z + Math.sin(a) * rr);
          v.set(ea.x + Math.cos(a + 0.4) * rr, yy + 1.2, ea.z + Math.sin(a + 0.4) * rr); o.lookAt(v);
          const L = (3 + (i % 3)) * (1 - u) + 0.001, dark = i % 3 === 0;
          o.scale.set(1.4, 1.4, dark ? 0.0001 : L); o.updateMatrix(); helix.setMatrixAt(i, o.matrix);
          o.scale.set(1.4, 1.4, dark ? L : 0.0001); o.updateMatrix(); helixDark.setMatrixAt(i, o.matrix);
        }
        helix.count = helixDark.count = HELIX; helix.instanceMatrix.needsUpdate = helixDark.instanceMatrix.needsUpdate = true;
        (helix.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - u); (helixDark.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - u);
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