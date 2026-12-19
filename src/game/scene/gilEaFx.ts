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
import { clashPlayableEa } from "./clashPlayable";
import type { Game } from "../engine";
import { GIL_Q, GIL_T, gilQPhase, gilTPhase } from "../rules";
const GIL_T_HALF = GIL_T.half;
import { glowSprite } from "./builders";
import {
  createCircuitColumn,
  createLightningHD,
  funnelGeometry,
  vortexMaterial,
  type VortexMat,
} from "./eaHD";
import { createEaSkillFx } from "./eaSkillFx";
import { createEaVortexFx } from "./eaVortexFx";
import { createGobPortalMesh } from "./gobPortal";

const PI = Math.PI,
  TAU = PI * 2;
/** Posisi dunia ujung Ea pada model Gilgamesh (diisi entities.ts tiap frame saat Enuma Elish). */
export const playableEaTip = { x: 0, y: 0, z: 0, ok: false };
/** REVISI v10: posisi genggaman Ea (tangan kanan Gilgamesh) — tempat kunci & portal emas muncul. */
export const playableEaGrip = { x: 0, y: 0, z: 0, ok: false };
const add = (color: number, opacity: number) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });

/** Pusaran galaksi merah-hitam (sama dengan pijakan Enuma Elish boss). */
function galaxyTexture(dark: boolean) {
  const S = 512,
    c = S / 2,
    cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const x = cv.getContext("2d")!,
    bg = x.createRadialGradient(c, c, 0, c, c, c);
  if (dark) {
    bg.addColorStop(0, "rgba(0,0,0,0.95)");
    bg.addColorStop(0.55, "rgba(10,0,4,0.8)");
    bg.addColorStop(1, "rgba(0,0,0,0)");
  } else {
    bg.addColorStop(0, "rgba(255,235,220,1)");
    bg.addColorStop(0.08, "rgba(255,60,30,0.95)");
    bg.addColorStop(0.4, "rgba(150,0,10,0.35)");
    bg.addColorStop(1, "rgba(0,0,0,0)");
  }
  x.fillStyle = bg;
  x.fillRect(0, 0, S, S);
  for (let a = 0; a < 4; a++)
    for (let i = 0; i < 520; i++) {
      const u = i / 520,
        th = a * (TAU / 4) + u * 4.6,
        r = 14 + u * (c - 24),
        sp = (Math.random() - 0.5) * (8 + u * 46);
      const px = c + Math.cos(th) * r + Math.cos(th + PI / 2) * sp,
        py = c + Math.sin(th) * r + Math.sin(th + PI / 2) * sp,
        al = (1 - u) * 0.75 + 0.1;
      x.fillStyle = dark
        ? `rgba(0,0,0,${al})`
        : Math.random() < 0.12
          ? `rgba(255,220,200,${al})`
          : `rgba(${(200 + Math.random() * 55) | 0},${(Math.random() * 40) | 0},${(Math.random() * 30) | 0},${al})`;
      x.beginPath();
      x.arc(px, py, (1 - u) * 7 + Math.random() * 3, 0, TAU);
      x.fill();
    }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** panjang visual maksimum topan Raungan Ea (≈ panjang di arena story) */
const GIL_T_VIS_LEN = 70;
export function createGilEaFx() {
  const root = new THREE.Group();
  root.name = "gil-ea-fx";
  const o = new THREE.Object3D(),
    v = new THREE.Vector3();
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false;
    m.count = 0;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    root.add(m);
    return m;
  };
  // awan badai
  const glowSrc = glowSprite(0xffffff, 1),
    glowMap = glowSrc.material.map;
  glowSrc.material.dispose();
  // REVISI v21: awan badai Enuma Elish DIBANYAKKAN (34 → 64) & dibesarkan
  const CLOUDS = 64;
  const cloudMat = new THREE.SpriteMaterial({
    map: glowMap,
    color: 0x12030a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const cloudRed = new THREE.SpriteMaterial({
    map: glowMap,
    color: 0xff1a10,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const clouds: { s: THREE.Sprite; a: number; r: number; h: number; z: number }[] = [];
  for (let i = 0; i < CLOUDS; i++) {
    const red = i % 4 === 0,
      sp = new THREE.Sprite(red ? cloudRed : cloudMat);
    const a = (i / CLOUDS) * TAU * 3.1,
      r = 3 + ((i * 37) % 31) + (i >= 34 ? 14 + ((i * 11) % 16) : 0),
      z = red ? 9 + (i % 3) * 3 : 16 + ((i * 13) % 12);
    root.add(sp);
    clouds.push({ s: sp, a, r, h: 5.5 + ((i * 7) % 5) * 0.8, z });
  }
  // aura merah-hitam
  const darkAura = new THREE.Mesh(
    new THREE.SphereGeometry(1, 20, 14),
    new THREE.MeshBasicMaterial({
      color: 0x0a0003,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    }),
  );
  const redAura = glowSprite(0xff1408, 10, 0),
    redAura2 = glowSprite(0x9a0010, 18, 0);
  const auraRings = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(2.6 + i * 1.1, 0.07, 6, 48),
      add(i === 1 ? 0x1a0005 : 0xff2a14, 0),
    );
    if (i === 1) (m.material as THREE.MeshBasicMaterial).blending = THREE.NormalBlending;
    root.add(m);
    return m;
  });
  root.add(darkAura, redAura, redAura2);
  // garis badai merah
  const STREAKS = 36;
  const streaks = inst(
    new THREE.CylinderGeometry(0.05, 0.25, 1, 4).rotateX(PI / 2),
    add(0xff4a22, 0.75),
    STREAKS,
  );
  // petir
  const BOLTS = 44,
    SEG = 8;
  const boltCore = inst(
    new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5),
    add(0xfff0f0, 0),
    BOLTS * SEG,
  );
  const boltGlow = inst(
    new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5),
    add(0xff2414, 0),
    BOLTS * SEG,
  );
  const boltPts = new Float32Array(BOLTS * (SEG + 1) * 3),
    boltW = new Float32Array(BOLTS);
  let boltT = 0,
    boltN = 0,
    boltSeed = 0;
  const skyFlash = glowSprite(0xff5a4a, 80, 0);
  root.add(skyFlash);
  const tipGlow = glowSprite(0xff2a14, 4, 0);
  root.add(tipGlow);
  // galaksi
  const galaxy = new THREE.Group();
  root.add(galaxy);
  const galDarkMat = new THREE.MeshBasicMaterial({
    map: galaxyTexture(true),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const galRedMat = new THREE.MeshBasicMaterial({
    map: galaxyTexture(false),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const galRed2Mat = galRedMat.clone();
  const disc = () => new THREE.CircleGeometry(1, 64).rotateX(-PI / 2);
  const galDark = new THREE.Mesh(disc(), galDarkMat),
    galRed = new THREE.Mesh(disc(), galRedMat),
    galRed2 = new THREE.Mesh(disc(), galRed2Mat);
  galDark.position.y = -0.06;
  galRed2.position.y = 0.05;
  galDark.renderOrder = 2;
  galRed.renderOrder = 3;
  galRed2.renderOrder = 3;
  const galRim = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.025, 6, 96).rotateX(PI / 2),
    add(0xff3a1a, 0),
  );
  const galCore = glowSprite(0xff2a10, 3, 0);
  galaxy.add(galDark, galRed, galRed2, galRim, galCore);
  // pelepasan
  const pillarMat = add(0xff3018, 0);
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.6, 160, 32, 1, true), pillarMat);
  root.add(pillar);
  const pillarCoreMat = add(0xfff0d0, 0);
  const pillarCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.6, 160, 16, 1, true),
    pillarCoreMat,
  );
  root.add(pillarCore);
  const shockMat = add(0xff5a2a, 0),
    shock = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 5, 64, 1, true), shockMat);
  root.add(shock);
  const shock2Mat = add(0xffd890, 0),
    shock2 = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 96).rotateX(-PI / 2), shock2Mat);
  root.add(shock2);
  const shock3Mat = add(0xff2010, 0),
    shock3 = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 96).rotateX(-PI / 2), shock3Mat);
  root.add(shock3);
  const flash = glowSprite(0xffe6c0, 60, 0);
  root.add(flash);
  // REVISI MEGAH: kubah langit merah-hitam yang menggelapkan dunia selama Ea diisi
  const skyDomeMat = new THREE.MeshBasicMaterial({
    color: 0x2a0004,
    transparent: true,
    opacity: 0,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 16), skyDomeMat);
  skyDome.renderOrder = -2;
  root.add(skyDome);
  // REVISI MEGAH: 4 pilar sekunder simetris + topan spiral merah mengelilingi pilar utama
  const subPillarMat = add(0xff2a10, 0);
  const subPillars = [0, 1, 2, 3].map(() => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.2, 120, 16, 1, true), subPillarMat);
    root.add(m);
    return m;
  });
  const HELIX = 120;
  // ===== REVISI v15: HANTAMAN TANAH Enuma Elish baru — kawah retak merah membara, kubah runtuhan ruang, puing batu terlempar,
  // semburan energi dari ujung retakan & riak tanah bergelombang (menggantikan cincin datar polos)
  const crackTex = (() => {
    const S = 512,
      cv = document.createElement("canvas");
    cv.width = cv.height = S;
    const x = cv.getContext("2d")!;
    const c = S / 2;
    const rg = x.createRadialGradient(c, c, 0, c, c, c);
    rg.addColorStop(0, "rgba(20,0,2,0.95)");
    rg.addColorStop(0.35, "rgba(30,4,4,0.85)");
    rg.addColorStop(0.75, "rgba(25,6,4,0.45)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = rg;
    x.fillRect(0, 0, S, S);
    x.lineCap = "round";
    x.lineJoin = "round";
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const branch = (sx: number, sy: number, a: number, len: number, w: number, depth: number) => {
      let px = sx,
        py = sy;
      x.beginPath();
      x.moveTo(px, py);
      const n = 7;
      for (let i = 0; i < n; i++) {
        a += (rnd() - 0.5) * 0.7;
        px += (Math.cos(a) * len) / n;
        py += (Math.sin(a) * len) / n;
        x.lineTo(px, py);
      }
      for (const [col, lw] of [
        ["rgba(255,40,10,0.35)", w * 4],
        ["rgba(255,90,30,0.9)", w * 1.6],
        ["rgba(255,236,190,1)", w * 0.55],
      ] as const) {
        x.strokeStyle = col;
        x.lineWidth = lw;
        x.stroke();
      }
      if (depth > 0)
        for (let k = 0; k < 2; k++)
          branch(
            px - Math.cos(a) * len * 0.4,
            py - Math.sin(a) * len * 0.4,
            a + (k ? 0.6 : -0.6) + (rnd() - 0.5) * 0.3,
            len * 0.5,
            w * 0.6,
            depth - 1,
          );
    };
    for (let i = 0; i < 14; i++)
      branch(c, c, (i / 14) * Math.PI * 2 + rnd() * 0.3, c * (0.6 + rnd() * 0.32), 5, 2);
    for (let r = 0; r < 3; r++) {
      x.strokeStyle = "rgba(255,70,20,0.55)";
      x.lineWidth = 3;
      x.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * Math.PI * 2,
          rr = c * (0.28 + r * 0.2) * (0.92 + rnd() * 0.16);
        if (i) x.lineTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr);
        else x.moveTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr);
      }
      x.stroke();
    }
    return new THREE.CanvasTexture(cv);
  })();
  const crater = new THREE.Group();
  root.add(crater);
  crater.visible = false;
  const crackMat = new THREE.MeshBasicMaterial({
    map: crackTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const crackGlowMat = new THREE.MeshBasicMaterial({
    map: crackTex,
    color: 0xff6a2a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const crackDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-PI / 2), crackMat);
  crackDisc.renderOrder = 2;
  const crackGlow = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-PI / 2), crackGlowMat);
  crackGlow.position.y = 0.03;
  crackGlow.renderOrder = 3;
  const domeMat = new THREE.MeshBasicMaterial({
    color: 0xff2a12,
    map: swirlTexQ(),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 16, 0, TAU, 0, PI / 2), domeMat);
  dome.renderOrder = 5;
  const domeDarkMat = new THREE.MeshBasicMaterial({
    color: 0x120003,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.BackSide,
    fog: false,
  });
  const domeDark = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 12, 0, TAU, 0, PI / 2),
    domeDarkMat,
  );
  domeDark.renderOrder = 4;
  const ripples = [0, 1, 2, 3].map((i) => {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.06 + i * 0.01, 6, 96).rotateX(PI / 2),
      add(i % 2 ? 0xffc070 : 0xff3a18, 0),
    );
    crater.add(m);
    return m;
  });
  crater.add(crackDisc, crackGlow, domeDark, dome);
  const DEB = 56;
  const debris = inst(
    new THREE.DodecahedronGeometry(1, 0),
    new THREE.MeshBasicMaterial({ color: 0x2b1712, fog: false }),
    DEB,
  );
  const debrisHot = inst(new THREE.DodecahedronGeometry(1.15, 0), add(0xff4a1a, 0.55), DEB);
  const debSeed = Array.from({ length: DEB }, (_, i) => ({
    a: (i / DEB) * TAU * 3.7 + Math.sin(i * 12.9) * 0.4,
    sp: 9 + ((i * 37) % 17),
    up: 10 + ((i * 53) % 15),
    s: 0.25 + ((i * 29) % 10) / 14,
    sp2: 2 + (i % 5),
  }));
  const JETS = 14;
  const jets = inst(
    new THREE.ConeGeometry(0.5, 1, 6, 1, true).translate(0, 0.5, 0),
    add(0xff3418, 0),
    JETS,
  );
  const jetsCore = inst(
    new THREE.ConeGeometry(0.2, 1, 6, 1, true).translate(0, 0.5, 0),
    add(0xfff0d0, 0),
    JETS,
  );
  const craterGlow = glowSprite(0xff3010, 30, 0);
  crater.add(craterGlow);
  function swirlTexQ() {
    const W = 128,
      H = 128,
      cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const x = cv.getContext("2d")!;
    for (let i = 0; i < 16; i++) {
      x.strokeStyle = `rgba(255,255,255,${0.2 + (i % 4) * 0.18})`;
      x.lineWidth = 2 + (i % 3) * 2;
      x.beginPath();
      x.moveTo(0, (i / 16) * H);
      x.bezierCurveTo(W * 0.3, (i / 16) * H + 30, W * 0.7, (i / 16) * H - 30, W, (i / 16) * H);
      x.stroke();
    }
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  function drawCrater(x0: number, z0: number, u: number, t: number) {
    crater.visible = true;
    crater.position.set(x0, 0.11, z0);
    const grow = 1 - Math.pow(1 - Math.min(1, u * 3), 3),
      fade = u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25;
    crackDisc.scale.setScalar(4 + grow * 20);
    crackGlow.scale.setScalar(4 + grow * 20);
    crackMat.opacity = 0.95 * fade;
    crackGlowMat.opacity = (0.75 + Math.sin(t * 13) * 0.2) * fade;
    const du = Math.min(1, u * 1.8),
      dk = Math.sin(Math.min(1, du) * PI);
    dome.scale.set(3 + du * 22, (3 + du * 22) * 0.55, 3 + du * 22);
    domeMat.opacity = 0.55 * dk;
    dome.rotation.y = t * 1.5;
    if (domeMat.map) domeMat.map.offset.set(t * 0.8, -t * 1.6);
    domeDark.scale.set(2 + du * 18, (2 + du * 18) * 0.5, 2 + du * 18);
    domeDarkMat.opacity = 0.35 * dk;
    ripples.forEach((m, i) => {
      const ru = Math.max(0, Math.min(1, u * 1.6 - i * 0.12));
      m.scale.setScalar(2 + ru * 34);
      m.position.y = Math.sin(ru * PI * 3) * 0.5 * (1 - ru);
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - ru) * 0.85 * (ru > 0 ? 1 : 0);
    });
    craterGlow.position.y = 1;
    craterGlow.material.opacity = 0.7 * fade * (1 - u * 0.6);
    craterGlow.scale.setScalar(10 + grow * 26);
    // puing batu: terlempar keluar & naik lalu jatuh (gravitasi), berputar
    const tt = u * GIL_Q.hold;
    for (let i = 0; i < DEB; i++) {
      const d = debSeed[i]!,
        tl = Math.max(0, tt - (i % 4) * 0.04),
        y = Math.max(0, d.up * tl - 14 * tl * tl),
        rr = 1.5 + d.sp * tl;
      o.position.set(x0 + Math.cos(d.a) * rr, y + 0.2, z0 + Math.sin(d.a) * rr);
      o.rotation.set(t * d.sp2, t * d.sp2 * 0.7, 0);
      const sc = d.s * fade * (y > 0 || tl < 0.2 ? 1 : 0.6);
      o.scale.setScalar(sc + 0.0001);
      o.updateMatrix();
      debris.setMatrixAt(i, o.matrix);
      o.scale.setScalar(sc * 1.15 + 0.0001);
      o.updateMatrix();
      debrisHot.setMatrixAt(i, o.matrix);
    }
    debris.count = debrisHot.count = DEB;
    debris.instanceMatrix.needsUpdate = debrisHot.instanceMatrix.needsUpdate = true;
    (debrisHot.material as THREE.MeshBasicMaterial).opacity = 0.5 * fade;
    // semburan energi dari ujung-ujung retakan (bertahap keluar)
    for (let i = 0; i < JETS; i++) {
      const a = (i / JETS) * TAU + 0.2,
        delay = 0.08 + (i % 7) * 0.05,
        ju = Math.max(0, Math.min(1, (u - delay) / 0.35)),
        h = Math.sin(ju * PI) * (8 + (i % 3) * 4);
      const rr = (6 + (i % 4) * 3.5) * (0.5 + grow * 0.5);
      o.position.set(x0 + Math.cos(a) * rr, 0, z0 + Math.sin(a) * rr);
      o.rotation.set(0, 0, 0);
      o.scale.set(1.3, h + 0.0001, 1.3);
      o.updateMatrix();
      jets.setMatrixAt(i, o.matrix);
      o.scale.set(1, h * 1.05 + 0.0001, 1);
      o.updateMatrix();
      jetsCore.setMatrixAt(i, o.matrix);
    }
    jets.count = jetsCore.count = JETS;
    jets.instanceMatrix.needsUpdate = jetsCore.instanceMatrix.needsUpdate = true;
    (jets.material as THREE.MeshBasicMaterial).opacity = 0.8 * fade;
    (jetsCore.material as THREE.MeshBasicMaterial).opacity = 0.75 * fade;
  }
  const hideCrater = () => {
    crater.visible = false;
    debris.count = debrisHot.count = jets.count = jetsCore.count = 0;
  };
  const helix = inst(
    new THREE.CylinderGeometry(0.08, 0.35, 1, 4).rotateX(PI / 2),
    add(0xff3a1e, 0.85),
    HELIX,
  );
  const helixDark = inst(
    new THREE.CylinderGeometry(0.12, 0.5, 1, 4).rotateX(PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0x140006,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      fog: false,
    }),
    HELIX,
  );
  // garis-garis merah (sirkuit cahaya) mengalir dari langit ke Ea saat diisi — seperti Fate/Zero
  const LINES = 24;
  const redLines = inst(
    new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5),
    add(0xff2a18, 0),
    LINES,
  );

  // ===== SKILL T "Hempasan Aura Ea" (Break Fase 3 versi playable): topan aura merah-hitam berbentuk kerucut ke depan
  const swirlTex = (() => {
    const W = 256,
      H = 256,
      cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const x = cv.getContext("2d")!;
    for (let i = 0; i < 28; i++) {
      const y0 = (i / 28) * H,
        w = 2 + ((i * 7) % 5) * 3,
        al = 0.25 + ((i * 13) % 7) / 10;
      const gr = x.createLinearGradient(0, 0, W, 0);
      gr.addColorStop(0, "rgba(255,255,255,0)");
      gr.addColorStop(0.3, `rgba(255,255,255,${al})`);
      gr.addColorStop(0.7, `rgba(255,255,255,${al})`);
      gr.addColorStop(1, "rgba(255,255,255,0)");
      x.strokeStyle = gr;
      x.lineWidth = w;
      x.beginPath();
      x.moveTo(0, y0);
      x.bezierCurveTo(W * 0.33, y0 + 40, W * 0.66, y0 - 40, W, y0 + 20);
      x.stroke();
    }
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  })();
  const brk = new THREE.Group();
  root.add(brk);
  const coneGeo = (r: number) =>
    new THREE.ConeGeometry(r, 1, 40, 1, true).rotateX(-PI / 2).translate(0, 0, 0.5);
  const mkCone = (color: number, opacity: number, dark = false) => {
    const m = new THREE.MeshBasicMaterial({
      color,
      map: swirlTex.clone(),
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: dark ? THREE.NormalBlending : THREE.AdditiveBlending,
      fog: false,
    });
    if (m.map) {
      m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping;
      m.map.needsUpdate = true;
    }
    return m;
  };
  const brkCones = [
    new THREE.Mesh(coneGeo(1), mkCone(0x1a0006, 0, true)),
    new THREE.Mesh(coneGeo(0.86), mkCone(0xff2414, 0)),
    new THREE.Mesh(coneGeo(0.62), mkCone(0xff7a50, 0)),
    new THREE.Mesh(coneGeo(0.35), mkCone(0xfff0e0, 0)),
  ];
  brkCones.forEach((m, i) => {
    m.renderOrder = 4 + i;
    brk.add(m);
  });
  // REVISI v15 "Raungan Ea": gelombang suara-angin berbentuk busur yang menjalar ke depan (bukan kerucut laser)
  const ROAR = 6;
  const roarMats = Array.from({ length: ROAR }, (_, i) => mkCone(i % 2 ? 0xff6a3a : 0xff2414, 0));
  const roarDarkMats = Array.from({ length: ROAR }, () => mkCone(0x1a0006, 0, true));
  const roarGeo = new THREE.CylinderGeometry(
    1,
    1,
    1,
    48,
    1,
    true,
    -GIL_T_HALF,
    GIL_T_HALF * 2,
  ).translate(0, 0.5, 0);
  const roarWaves = roarMats.map((m, i) => {
    const me = new THREE.Mesh(roarGeo, m);
    me.renderOrder = 6 + i;
    brk.add(me);
    return me;
  });
  const roarDark = roarDarkMats.map((m, i) => {
    const me = new THREE.Mesh(roarGeo, m);
    me.renderOrder = 4 + i;
    brk.add(me);
    return me;
  });
  const BWIND = 140;
  const brkWind = inst(
    new THREE.CylinderGeometry(0.06, 0.3, 1, 4).rotateX(PI / 2),
    add(0xff4a28, 0.9),
    BWIND,
  );
  const brkScarMat = new THREE.MeshBasicMaterial({
    map: glowMap,
    color: 0xff1a08,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const brkScar = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5),
    brkScarMat,
  );
  brkScar.renderOrder = 2;
  brk.add(brkScar);
  // REVISI: bekas PARIT TOPAN milik T sendiri (merah-emas memanjang searah hempasan + garis angin), bukan retakan/galaksi Enuma Elish
  const scarRoot = new THREE.Group();
  scarRoot.visible = false;
  const scarMat = new THREE.MeshBasicMaterial({
    map: glowMap,
    color: 0xff5a1e,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const scarGold = new THREE.MeshBasicMaterial({
    color: 0xffc84a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    side: THREE.DoubleSide,
  });
  const scarBed = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5),
    scarMat,
  );
  scarBed.renderOrder = 2;
  scarRoot.add(scarBed);
  const scarLines = [-2, -1, 0, 1, 2].map((k) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.12, 1).rotateX(-PI / 2).translate(0, 0.02, 0.5),
      scarGold,
    );
    m.userData["k"] = k;
    m.renderOrder = 3;
    scarRoot.add(m);
    return m;
  });
  const brkFlash = glowSprite(0xffb090, 14, 0);
  root.add(brkFlash);
  // REVISI v16: topan Ea gaya Break Fase 3 boss — spiral hitam, cincin tekanan, garis angin, pusaran di ujung Ea
  const BSW = BWIND;
  const brkSwirlDark = inst(
    new THREE.CylinderGeometry(0.1, 0.45, 1, 4).rotateX(PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0x0a0003,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    }),
    BSW,
  );
  const BRINGS = 10;
  const brkRings = inst(new THREE.TorusGeometry(1, 0.018, 4, 48), add(0xff3a24, 0), BRINGS);
  const BLINES = 56;
  const brkLines = inst(
    new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5),
    add(0xffb0a0, 0),
    BLINES,
  );
  const lineData = Array.from({ length: BLINES }, (_, i) => ({
    s: ((i * 37) % 100) / 50 - 1,
    h: 0.3 + ((i * 53) % 70) / 10,
    o: ((i * 61) % 100) / 100,
    l: 4 + ((i * 29) % 9),
  }));
  const tipFunMats = [mkCone(0xff2a14, 0), mkCone(0x1a0006, 0, true)];
  const tipFunnel = tipFunMats.map((m, i) => {
    const me = new THREE.Mesh(coneGeo(1), m);
    me.renderOrder = 8 - i;
    me.visible = false;
    root.add(me);
    return me;
  });
  // ===== REVISI v17 HD: petir alami bercabang + pusaran shader ala Enuma Elish vs Iskandar (Fate/Zero)
  const bolt = createLightningHD(160);
  root.add(bolt.mesh);
  // REVISI Q: 2 petir EMAS raksasa dari langit menyambar ujung Ea lalu MENYATU jadi bola cahaya emas terang
  const goldBolt = createLightningHD(24, 0xffb52a, 0xfffbe6);
  root.add(goldBolt.mesh);
  // REVISI: petir MERAH & HITAM bercampur dengan petir emas — makin banyak setelah pusaran emas diam (langit mendung)
  const redBolt = createLightningHD(72, 0xff1608, 0xffd6c8);
  root.add(redBolt.mesh);
  const blackBolt = createLightningHD(64, 0x52000a, 0x040001);
  root.add(blackBolt.mesh);
  (blackBolt.mesh.material as THREE.ShaderMaterial).blending = THREE.NormalBlending;
  blackBolt.mesh.renderOrder = 11;
  // REVISI: jurus Ea (E Sumbu Badai / F Pilar Pemisah Langit) — modul efek sendiri, digambar di parent yang sama
  const eaSkill = createEaSkillFx();
  const eaVortex = createEaVortexFx();
  const goldOrb = glowSprite(0xffcf4a, 6, 0),
    goldOrbCore = glowSprite(0xfffbe8, 2.4, 0),
    goldHalo = glowSprite(0xffa820, 14, 0);
  root.add(goldOrb, goldOrbCore, goldHalo);
  const goldRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 64), add(0xffe08a, 0));
  root.add(goldRing);
  // titik asal tiap petir di langit (kiri & kanan, tinggi) — relatif terhadap ujung Ea
  const BOLT_SRC = [
    [-11, 16, 4],
    [12, 17, -5],
  ] as const;
  const circuit = createCircuitColumn();
  root.add(circuit.root);
  // REVISI: PUNCAK kolom sirkuit Raungan Ea — gumpalan AWAN BADAI hitam-merah berputar + petir merah/hitam, supaya kolom
  // punya "ujung atas" yang jelas saat kamera jauh (tampilan dekat tetap sama).
  const CAP = 22;
  const capDarkMat = new THREE.SpriteMaterial({
    map: glowMap,
    color: 0x14030a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const capRedMat = new THREE.SpriteMaterial({
    map: glowMap,
    color: 0xff2410,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const capClouds = Array.from({ length: CAP }, (_, i) => {
    const sp = new THREE.Sprite(i % 4 === 1 ? capRedMat : capDarkMat);
    sp.visible = false;
    sp.renderOrder = 10;
    root.add(sp);
    return sp;
  });
  const capCore = glowSprite(0xff2a14, 10, 0);
  capCore.renderOrder = 11;
  root.add(capCore);
  let capBoltT = 0;
  // REVISI MEGAH Raungan Ea: kilatan langit merah saat dilepas, gelombang kejut tanah berlapis, debu pasir terhempas
  const roarGround = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.78 - i * 0.1, 1, 96).rotateX(-PI / 2),
      add(i === 1 ? 0xffb070 : 0xff2a14, 0),
    );
    m.renderOrder = 3;
    m.visible = false;
    root.add(m);
    return m;
  });
  const roarDustMat = new THREE.SpriteMaterial({
    map: glowMap,
    color: 0x8a5a3a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const roarDust = Array.from({ length: 26 }, () => {
    const sp = new THREE.Sprite(roarDustMat);
    sp.visible = false;
    root.add(sp);
    return sp;
  });
  const roarSky = glowSprite(0xff2a14, 90, 0);
  root.add(roarSky);
  let roarSkyT = 0;
  let qAimed = false;
  let hdBoltT = 0,
    hdSkyT = 0,
    hdGroundT = 0,
    hdRimT = 0;
  type Layer = { me: THREE.Mesh; m: VortexMat; w: number; op: number; r0: number; pw: number };
  const mkLayers = (
    defs: { m: VortexMat; w: number; op: number; r0: number; pw: number }[],
    order: number,
  ) =>
    defs.map((d, i) => {
      const me = new THREE.Mesh(funnelGeometry(d.r0, d.pw), d.m);
      me.renderOrder = order + i;
      me.frustumCulled = false;
      me.visible = false;
      me.userData["noOutline"] = true;
      root.add(me);
      return { ...d, me } as Layer;
    });
  // Q — pusaran angin melilit Ea saat diangkat & diputar (corong menghadap ke atas dari ujung Ea)
  const qSpin = mkLayers(
    [
      {
        m: vortexMaterial({
          color: 0x14000a,
          bands: 2,
          twist: 2.5,
          speed: -2.4,
          flow: 2,
          rim: 0.4,
          dark: true,
          hard: 0.7,
        }),
        w: 1.15,
        op: 0.5,
        r0: 0.16,
        pw: 0.8,
      },
      {
        m: vortexMaterial({
          color: 0xff2a14,
          color2: 0x5a0008,
          bands: 3,
          twist: 3,
          speed: 3.2,
          flow: 3,
          rim: 0.7,
          hard: 0.7,
        }),
        w: 1,
        op: 0.85,
        r0: 0.16,
        pw: 0.8,
      },
      {
        m: vortexMaterial({
          color: 0xffb080,
          color2: 0xff2a10,
          bands: 5,
          twist: 5,
          speed: 5,
          flow: 5,
          rim: 0.5,
        }),
        w: 0.55,
        op: 0.55,
        r0: 0.2,
        pw: 0.8,
      },
    ],
    5,
  );
  // Q — BERKAS Ea: lahir TEPAT dari ujung Ea, menghunjam ke bawah sampai tanah (tidak lagi pilar dari langit di atas Ea)
  const qBeam = mkLayers(
    [
      {
        m: vortexMaterial({
          color: 0x1a0006,
          color2: 0x000000,
          bands: 3,
          twist: 5,
          speed: -1.4,
          flow: 2,
          rim: 0.35,
          dark: true,
          hard: 0.6,
        }),
        w: 9,
        op: 0.5,
        r0: 0.08,
        pw: 0.85,
      },
      {
        m: vortexMaterial({
          color: 0xff2414,
          color2: 0x6a0008,
          bands: 4,
          twist: 6,
          speed: 2.6,
          flow: 3,
          rim: 0.7,
          hard: 0.7,
        }),
        w: 7.5,
        op: 0.95,
        r0: 0.08,
        pw: 0.85,
      },
      {
        m: vortexMaterial({
          color: 0xff7a3a,
          color2: 0xff1a08,
          bands: 7,
          twist: 10,
          speed: 4.5,
          flow: 5,
          rim: 0.6,
        }),
        w: 4.6,
        op: 0.75,
        r0: 0.1,
        pw: 0.85,
      },
      {
        m: vortexMaterial({
          color: 0xfff2e0,
          color2: 0xff6a40,
          bands: 2,
          twist: 3,
          speed: 6,
          flow: 6,
          rim: 0.15,
          hard: 0.1,
        }),
        w: 1.7,
        op: 0.9,
        r0: 0.3,
        pw: 0.9,
      },
    ],
    6,
  );
  // T — topan Ea horizontal raksasa: pita spiral merah-hitam tebal melilit, garis angin halus, inti putih panas
  const tVortex = mkLayers(
    [
      {
        m: vortexMaterial({
          color: 0x0c0006,
          color2: 0x000000,
          bands: 3,
          twist: 6,
          speed: -1.5,
          flow: 2,
          rim: 0.2,
          dark: true,
          hard: 0.85,
        }),
        w: 1.12,
        op: 0.85,
        r0: 0.05,
        pw: 0.7,
      },
      {
        m: vortexMaterial({
          color: 0xff1408,
          color2: 0x7a0006,
          bands: 3,
          twist: 4,
          speed: 2.2,
          flow: 2.5,
          rim: 0.55,
          hard: 0.95,
          gain: 1.5,
        }),
        w: 1,
        op: 1,
        r0: 0.05,
        pw: 0.7,
      },
      {
        m: vortexMaterial({
          color: 0x1a0008,
          color2: 0x000000,
          bands: 5,
          twist: 7,
          speed: 2.8,
          flow: 3,
          rim: 0.3,
          dark: true,
          hard: 0.9,
        }),
        w: 0.9,
        op: 0.55,
        r0: 0.05,
        pw: 0.7,
      },
      {
        m: vortexMaterial({
          color: 0xff3a1a,
          color2: 0xb00010,
          bands: 9,
          twist: 12,
          speed: 3.6,
          flow: 4,
          rim: 0.5,
          hard: 0.85,
          gain: 1.4,
        }),
        w: 0.8,
        op: 0.9,
        r0: 0.05,
        pw: 0.7,
      },
      {
        m: vortexMaterial({
          color: 0xffa060,
          color2: 0xff2010,
          bands: 6,
          twist: 9,
          speed: 5,
          flow: 5,
          rim: 0.45,
          hard: 0.8,
          gain: 1.3,
        }),
        w: 0.48,
        op: 0.8,
        r0: 0.06,
        pw: 0.75,
      },
      {
        m: vortexMaterial({
          color: 0xfff0e0,
          color2: 0xff5030,
          bands: 2,
          twist: 3,
          speed: 7,
          flow: 7,
          rim: 0.1,
          hard: 0.15,
          gain: 1.2,
        }),
        w: 0.17,
        op: 0.9,
        r0: 0.25,
        pw: 0.8,
      },
    ],
    6,
  );
  // T — corong penghisap angin di ujung Ea saat diangkat (angin mengalir MASUK ke Ea)
  const tGather = mkLayers(
    [
      {
        m: vortexMaterial({
          color: 0x14000a,
          bands: 2,
          twist: 2,
          speed: 2.4,
          flow: -2.5,
          rim: 0.4,
          dark: true,
          hard: 0.7,
        }),
        w: 1.2,
        op: 0.45,
        r0: 0.12,
        pw: 0.7,
      },
      {
        m: vortexMaterial({
          color: 0xff2a14,
          color2: 0x60000a,
          bands: 3,
          twist: 3,
          speed: -3.4,
          flow: -3.5,
          rim: 0.7,
          hard: 0.7,
        }),
        w: 1,
        op: 0.8,
        r0: 0.12,
        pw: 0.7,
      },
    ],
    5,
  );
  const hideLayers = (ls: Layer[]) => ls.forEach((l) => (l.me.visible = false));
  const showLayer = (l: Layer, t: number, op: number, end = 1) => {
    l.me.visible = op > 0.004;
    l.m.uniforms.uTime.value = t;
    l.m.uniforms.uOp.value = op;
    l.m.uniforms.uEnd.value = end;
  };
  // gelombang kejut di ujung Ea saat dilepas (cincin tipis + piringan cahaya)
  const tipShockMat = add(0xffb08a, 0),
    tipShock = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 6, 96), tipShockMat);
  root.add(tipShock);
  const tipShock2Mat = add(0xff3018, 0),
    tipShock2 = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 96), tipShock2Mat);
  root.add(tipShock2);
  const _d = new THREE.Vector3();
  // ===== REVISI T: sinematik pra-hempasan seperti Break Fase 3 boss — portal emas → KUNCI Ea (belum jadi) → langit merah & tirai merah → Ea terbentuk
  const cine = new THREE.Group();
  root.add(cine);
  cine.visible = false;
  const gold = (c: number, op = 1) =>
    new THREE.MeshBasicMaterial({ color: c, transparent: op < 1, opacity: op, fog: false });
  const cinePortal = new THREE.Group();
  cine.add(cinePortal);
  // REVISI: kunci Ea keluar dari portal GOB BIASA (tampilan sama dengan semua portal Gilgamesh) — tanpa jari-jari/pendar ekstra
  const stdPortal = createGobPortalMesh();
  cinePortal.add(stdPortal.group);

  // kunci Ea: gagang cincin emas, batang emas berukir, mata kunci berupa 3 ruas hitam bergaris merah (cikal bakal Ea)
  const key = new THREE.Group();
  cine.add(key);
  const keyBody = new THREE.Group();
  key.add(keyBody);
  const GK = 0xe8b844,
    GK2 = 0xb8841e;
  const at = (m: THREE.Mesh, z: number) => {
    m.position.z = z;
    return m;
  };
  // REVISI (gambar referensi Fate/Zero): kunci Ea emas logam — gagang SILINDER berukir balok-balok mekanis, piringan
  // pelindung bundar ber-bingkai, lalu bilah PIPIH lebar bergerigi (anak tangga & celah persegi, takik bundar di sisi).
  // Ukuran dibuat lebih ringkas (±1,25 unit) agar tidak terlalu besar di genggaman.
  const metal = (c: number, em: number) =>
    new THREE.MeshStandardMaterial({
      color: c,
      metalness: 0.75,
      roughness: 0.26,
      emissive: em,
      emissiveIntensity: 0.55,
      fog: false,
    });
  const KG = metal(0xf3c14a, 0x6a4200),
    KG2 = metal(0xcf951f, 0x4a2c00),
    KHOLE = new THREE.MeshBasicMaterial({ color: 0x4a2c06, fog: false });
  const kb = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
    const me = new THREE.Mesh(geo, m);
    me.position.set(x, y, z);
    keyBody.add(me);
    return me;
  };
  // gagang silinder + kelompok balok mekanis di permukaannya
  kb(new THREE.CylinderGeometry(0.12, 0.12, 0.34, 20).rotateX(PI / 2), KG2, 0, 0, -0.5);
  kb(new THREE.CylinderGeometry(0.135, 0.135, 0.04, 20).rotateX(PI / 2), KG, 0, 0, -0.66);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + (i % 2) * 0.2,
      rr = 0.12 + (i % 3) * 0.012,
      z = -0.62 + (i % 4) * 0.075;
    const bx = kb(
      new THREE.BoxGeometry(0.06 + (i % 3) * 0.015, 0.05 + (i % 2) * 0.02, 0.07 + (i % 4) * 0.012),
      i % 3 ? KG : KG2,
      Math.cos(a) * rr,
      Math.sin(a) * rr,
      z,
    );
    bx.rotation.z = a;
  }
  // piringan pelindung bundar + bingkai ganda
  kb(new THREE.CylinderGeometry(0.22, 0.22, 0.035, 36).rotateX(PI / 2), KG, 0, 0, -0.3);
  kb(new THREE.TorusGeometry(0.22, 0.018, 8, 40), KG2, 0, 0, -0.29);
  kb(new THREE.TorusGeometry(0.15, 0.01, 6, 36), KG2, 0, 0, -0.275);
  // leher pendek & bilah pipih lebar
  kb(new THREE.BoxGeometry(0.11, 0.07, 0.12), KG, 0.02, 0, -0.22);
  kb(new THREE.BoxGeometry(0.3, 0.055, 0.74), KG, 0, 0, 0.2);
  // takik bundar di kedua sisi bilah (dekat pangkal & ujung) — tampak seperti lubang
  for (const [x, z] of [
    [0.15, 0.0],
    [-0.15, 0.05],
    [0.15, 0.46],
    [-0.15, 0.5],
  ] as const) {
    kb(new THREE.CylinderGeometry(0.045, 0.045, 0.058, 16), KHOLE, x, 0, z);
  }
  // gerigi "anak tangga" di permukaan atas + celah persegi gelap di antaranya
  for (let i = 0; i < 6; i++) {
    const z = 0.04 + i * 0.075,
      w = 0.12 + ((i * 3) % 4) * 0.03;
    kb(new THREE.BoxGeometry(w, 0.035, 0.034), KG2, i % 2 ? 0.04 : -0.03, 0.04, z);
    if (i % 2 === 0 && i < 5)
      kb(new THREE.BoxGeometry(0.05, 0.058, 0.04), KHOLE, i % 4 ? -0.07 : 0.07, 0, z + 0.037);
  }
  // ujung bilah berundak (gigi kunci)
  kb(new THREE.BoxGeometry(0.2, 0.055, 0.06), KG, 0.05, 0, 0.6);
  kb(new THREE.BoxGeometry(0.09, 0.055, 0.05), KG, -0.09, 0, 0.59);
  kb(new THREE.BoxGeometry(0.06, 0.07, 0.04), KG2, 0.12, 0, 0.66);
  void GK;
  void GK2;
  void at;
  const keyGlow = glowSprite(0xff2a14, 1.8, 0);
  key.add(keyGlow);
  keyGlow.position.z = 0.45;
  const keyGold = glowSprite(0xffd257, 2.6, 0);
  key.add(keyGold);
  // tirai sirkuit merah turun dari langit (melingkar), seperti Fate/Zero
  const curtainTex = (() => {
    const W = 128,
      H = 512,
      cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const x = cv.getContext("2d")!;
    for (let i = 0; i < 9; i++) {
      const cx = 8 + i * 14 + ((i * 5) % 4);
      x.fillStyle = `rgba(255,${40 + (i % 3) * 30},30,${0.5 + (i % 2) * 0.4})`;
      x.fillRect(cx, 0, 2 + (i % 2), H);
      for (let k = 0; k < 14; k++) {
        const y = (k * 97 + i * 41) % H;
        x.fillRect(cx, y, k % 2 ? 9 : -9, 2);
        x.fillRect(cx + (k % 2 ? 9 : -9), y, 2, 16 + (k % 3) * 10);
      }
    }
    const gr = x.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, "rgba(0,0,0,0)");
    gr.addColorStop(0.15, "rgba(0,0,0,1)");
    gr.addColorStop(0.85, "rgba(0,0,0,1)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    x.globalCompositeOperation = "destination-in";
    x.fillStyle = gr;
    x.fillRect(0, 0, W, H);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  })();
  const CURT = 14;
  const curtainMat = new THREE.MeshBasicMaterial({
    map: curtainTex,
    color: 0xff3020,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const curtains = Array.from({ length: CURT }, () => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0), curtainMat);
    m.renderOrder = 3;
    cine.add(m);
    return m;
  });
  const redSun = glowSprite(0xff1a0a, 40, 0);
  cine.add(redSun);
  const formFlash = glowSprite(0xfff0d8, 9, 0);
  cine.add(formFlash);
  const _q = new THREE.Vector3();
  function updateCine(
    b: { t: number; dx: number; dz: number },
    p: { x: number; y: number; z: number },
    t: number,
  ) {
    const k1 = GIL_T.portal,
      k2 = k1 + GIL_T.key,
      k3 = k2 + GIL_T.red,
      R = GIL_T.raise;
    const on = b.t < R + 0.25;
    cine.visible = on;
    if (!on) return null;
    const yaw = Math.atan2(b.dx, b.dz),
      fx = b.dx,
      fz = b.dz;
    // portal di depan dada Gilgamesh
    const pOpen = Math.min(1, b.t / k1),
      pClose = b.t < k2 ? 1 : Math.max(0, 1 - (b.t - k2) / (GIL_T.red * 0.6));
    const ps = pOpen * pClose;
    cinePortal.visible = ps > 0.01;
    cinePortal.position.set(p.x + fx * 1.5, p.y + 1.9, p.z + fz * 1.5);
    cinePortal.rotation.set(0, yaw, 0);
    cinePortal.scale.setScalar(0.01 + ps * 0.95);
    stdPortal.set(ps, t);
    // kunci: keluar dari portal → diputar → naik ke atas kepala & menarik garis merah → lebur menjadi Ea
    const kOn = b.t >= k1 * 0.6 && b.t < R + 0.05;
    key.visible = kOn;
    let tip: { x: number; y: number; z: number } | null = null;
    if (kOn) {
      const emerge = Math.min(1, (b.t - k1 * 0.6) / (GIL_T.key * 0.55)),
        turn = Math.max(0, Math.min(1, (b.t - k1 - GIL_T.key * 0.45) / (GIL_T.key * 0.55)));
      const lift = b.t < k2 ? 0 : Math.min(1, (b.t - k2) / (GIL_T.red * 0.5)),
        sl = lift * lift * (3 - 2 * lift);
      const bx = p.x + fx * (1.5 - emerge * 0.55),
        by = p.y + 1.9,
        bz = p.z + fz * (1.5 - emerge * 0.55);
      const ux = p.x + fx * 0.25,
        uy = p.y + 4.2,
        uz = p.z + fz * 0.25;
      key.position.set(bx + (ux - bx) * sl, by + (uy - by) * sl, bz + (uz - bz) * sl);
      // menunjuk ke portal, lalu tegak ke langit saat diangkat
      _q.set(
        key.position.x + fx * (1 - sl),
        key.position.y + sl * 1.5,
        key.position.z + fz * (1 - sl),
      );
      key.lookAt(_q);
      keyBody.rotation.z = turn * PI * 0.5 + (b.t > k2 ? (b.t - k2) * (6 + (b.t - k2) * 14) : 0);
      const fade = b.t < k3 ? 1 : Math.max(0, 1 - (b.t - k3) / (GIL_T.form * 0.7));
      key.scale.setScalar((0.35 + emerge * 0.75) * (0.4 + fade * 0.6));
      keyGlow.material.opacity = (0.4 + lift * 0.6) * fade * (0.8 + Math.sin(t * 30) * 0.2);
      keyGlow.scale.setScalar(1.5 + lift * 3);
      keyGold.material.opacity = 0.3 * fade * (1 - lift * 0.5);
      key.visible = fade > 0.02;
      tip = { x: key.position.x, y: key.position.y + 0.6 * sl, z: key.position.z };
    }
    // langit merah + tirai sirkuit merah turun dari langit
    const red = b.t < k2 ? 0 : Math.min(1, (b.t - k2) / (GIL_T.red * 0.7)),
      redFade = b.t < R ? 1 : Math.max(0, 1 - (b.t - R) / 0.25);
    curtainMat.opacity = 0.85 * red * redFade;
    curtainTex.offset.y = -t * 0.8;
    curtains.forEach((m, i) => {
      const a = (i / CURT) * TAU + t * 0.25,
        rr = 8.5 + (i % 3) * 1.4,
        drop = red * (26 + (i % 4) * 3);
      m.position.set(p.x + Math.cos(a) * rr, p.y + 30, p.z + Math.sin(a) * rr);
      m.lookAt(p.x, p.y + 30, p.z);
      m.scale.set(2.4 + (i % 2), Math.max(0.01, drop), 1);
    });
    redSun.position.set(p.x, p.y + 34, p.z);
    redSun.material.opacity = 0.55 * red * redFade;
    redSun.scale.setScalar(30 + red * 30);
    formFlash.position.set(p.x + fx * 0.25, p.y + 4.2, p.z + fz * 0.25);
    const fu = b.t < k3 ? 0 : Math.min(1, (b.t - k3) / GIL_T.form);
    formFlash.material.opacity = Math.sin(fu * PI) * 0.95;
    formFlash.scale.setScalar(4 + fu * 9);
    return { tip, red };
  }
  let gR = 1,
    gX = 0,
    gY = 0,
    gZ = 0;

  /** Petir SIMETRIS: sudut tiap baut dibagi rata mengelilingi ujung Ea (bukan acak berat sebelah). */
  function rebuildBolts(tx: number, ty: number, tz: number, ch: number, strike: boolean) {
    boltN = 0;
    boltSeed += 0.37;
    // REVISI v15: petir lebih sedikit & berupa HANTAMAN dari langit ke tanah (bukan aura laser yang memancar dari Ea)
    const want = Math.min(BOLTS, 5 + Math.round(ch * 7) + (strike ? 8 : 0));
    const rot = boltSeed;
    for (let b = 0; b < want; b++) {
      const kind: number = strike && b < 8 ? 5 : b % 3 === 2 ? 2 : 5;
      const a1 = rot + (b / want) * TAU + (Math.random() - 0.5) * 0.15;
      let ax = tx,
        ay = ty,
        az = tz,
        bx: number,
        by: number,
        bz: number;
      if (kind === 0) {
        const r = 8 + Math.random() * 12,
          el = 0.15 + Math.random() * 0.9;
        bx = tx + Math.cos(a1) * Math.cos(el) * r;
        by = ty + Math.sin(el) * r;
        bz = tz + Math.sin(a1) * Math.cos(el) * r;
      } else if (kind === 1) {
        const r = 5 + Math.random() * 10;
        bx = tx + Math.cos(a1) * r;
        by = ty + 9 + Math.random() * 5;
        bz = tz + Math.sin(a1) * r;
      } else if (kind === 2) {
        const r = 1 + Math.random() * 2;
        ax = tx + Math.cos(a1) * r * 0.4;
        ay = ty + (Math.random() - 0.5) * 1.2;
        az = tz + Math.sin(a1) * r * 0.4;
        bx = tx + Math.cos(a1 + 1.2) * r;
        by = ty + (Math.random() - 0.3) * 2;
        bz = tz + Math.sin(a1 + 1.2) * r;
      } else if (kind === 4) {
        const r1 = gR * 0.2,
          r2 = gR * (0.7 + Math.random() * 0.3),
          a2 = a1 + 0.9;
        ax = gX + Math.cos(a1) * r1;
        ay = gY + 0.1;
        az = gZ + Math.sin(a1) * r1;
        bx = gX + Math.cos(a2) * r2;
        by = gY + 0.1;
        bz = gZ + Math.sin(a2) * r2;
      } else if (kind === 5) {
        const r = 7 + Math.random() * 20;
        bx = gX + Math.cos(a1) * r;
        by = 0;
        bz = gZ + Math.sin(a1) * r;
        ax = bx + (Math.random() - 0.5) * 4;
        ay = ty + 12 + Math.random() * 8;
        az = bz + (Math.random() - 0.5) * 4;
      } else {
        const r = 10 + Math.random() * 16;
        bx = tx + Math.cos(a1) * r;
        by = 0;
        bz = tz + Math.sin(a1) * r;
      }
      const len = Math.hypot(bx - ax, by - ay, bz - az),
        jag = Math.min(3, len * 0.13);
      for (let i = 0; i <= SEG; i++) {
        const u = i / SEG,
          j = i === 0 || i === SEG ? 0 : jag,
          o3 = (b * (SEG + 1) + i) * 3;
        boltPts[o3] = ax + (bx - ax) * u + (Math.random() - 0.5) * j;
        boltPts[o3 + 1] = ay + (by - ay) * u + (Math.random() - 0.5) * j;
        boltPts[o3 + 2] = az + (bz - az) * u + (Math.random() - 0.5) * j;
      }
      boltW[b] =
        kind === 5 ? 0.13 : kind === 3 ? 0.2 : kind === 2 ? 0.05 : kind === 4 ? 0.08 : 0.12;
      boltN++;
    }
  }
  /** REVISI v16: listrik merah menyambar DI DALAM topan (sepanjang sumbu dari ujung Ea), seperti Break Fase 3 boss. */
  function rebuildBreakBolts(
    ox: number,
    oy: number,
    oz: number,
    ax: number,
    ay: number,
    az: number,
    len: number,
    W: number,
  ) {
    boltN = 0;
    boltSeed += 0.37;
    const want = 14,
      sx = -az,
      sz = ax;
    for (let b = 0; b < want; b++) {
      const f = Math.random(),
        a = Math.random() * TAU,
        rr = (0.3 + W * 0.5 * f) * Math.random();
      const cx = ox + ax * len * f,
        cy = oy + ay * len * f,
        cz = oz + az * len * f;
      const x0 = cx + sx * Math.cos(a) * rr,
        y0 = Math.max(0.3, cy + Math.sin(a) * rr * 0.6),
        z0 = cz + sz * Math.cos(a) * rr;
      const l = 3 + Math.random() * 4;
      const x1 = x0 + ax * l + (Math.random() - 0.5) * 3,
        y1 = Math.max(0.2, y0 + ay * l + (Math.random() - 0.5) * 3),
        z1 = z0 + az * l + (Math.random() - 0.5) * 3;
      for (let i = 0; i <= SEG; i++) {
        const u = i / SEG,
          j = i === 0 || i === SEG ? 0 : 0.9,
          o3 = (b * (SEG + 1) + i) * 3;
        boltPts[o3] = x0 + (x1 - x0) * u + (Math.random() - 0.5) * j;
        boltPts[o3 + 1] = y0 + (y1 - y0) * u + (Math.random() - 0.5) * j;
        boltPts[o3 + 2] = z0 + (z1 - z0) * u + (Math.random() - 0.5) * j;
      }
      boltW[b] = b < 4 ? 0.11 : 0.07;
      boltN++;
    }
  }
  /** Listrik kecil melingkari pusaran di ujung Ea saat diangkat. */
  function rebuildTipBolts(tx: number, ty: number, tz: number, ch: number) {
    boltN = 0;
    const want = 4 + Math.round(ch * 5);
    for (let b = 0; b < want; b++) {
      const a = Math.random() * TAU,
        r = 1 + Math.random() * 2.2 * ch;
      const x1 = tx + Math.cos(a) * r,
        y1 = ty + (Math.random() - 0.3) * 2.5,
        z1 = tz + Math.sin(a) * r;
      for (let i = 0; i <= SEG; i++) {
        const u = i / SEG,
          j = i === 0 || i === SEG ? 0 : 0.5,
          o3 = (b * (SEG + 1) + i) * 3;
        boltPts[o3] = tx + (x1 - tx) * u + (Math.random() - 0.5) * j;
        boltPts[o3 + 1] = ty + (y1 - ty) * u + (Math.random() - 0.5) * j;
        boltPts[o3 + 2] = tz + (z1 - tz) * u + (Math.random() - 0.5) * j;
      }
      boltW[b] = 0.05;
      boltN++;
    }
  }
  const drawBolts = (flick: number, aCore: number, aGlow: number) => {
    let nb = 0;
    for (let b = 0; b < boltN; b++)
      for (let i = 0; i < SEG; i++) {
        const o3 = (b * (SEG + 1) + i) * 3;
        o.position.set(boltPts[o3]!, boltPts[o3 + 1]!, boltPts[o3 + 2]!);
        v.set(boltPts[o3 + 3]!, boltPts[o3 + 4]!, boltPts[o3 + 5]!);
        const len = o.position.distanceTo(v);
        o.lookAt(v);
        o.scale.set(boltW[b]!, boltW[b]!, len);
        o.updateMatrix();
        boltCore.setMatrixAt(nb, o.matrix);
        o.scale.set(boltW[b]! * 3, boltW[b]! * 3, len);
        o.updateMatrix();
        boltGlow.setMatrixAt(nb, o.matrix);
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
      const a = (i / LINES) * TAU + t * 0.6,
        r = 14 + (i % 3) * 5,
        ph = (t * 1.6 + i * 0.37) % 1;
      const sx = tipX + Math.cos(a) * r,
        sy = tipY + 18 + (i % 4) * 3,
        sz = tipZ + Math.sin(a) * r;
      // segmen pendek bergerak dari langit ke Ea
      const u0 = ph,
        u1 = Math.min(1, ph + 0.35);
      o.position.set(sx + (tipX - sx) * u0, sy + (tipY - sy) * u0, sz + (tipZ - sz) * u0);
      v.set(sx + (tipX - sx) * u1, sy + (tipY - sy) * u1, sz + (tipZ - sz) * u1);
      const len = o.position.distanceTo(v);
      o.lookAt(v);
      o.scale.set(0.09, 0.09, len);
      o.updateMatrix();
      redLines.setMatrixAt(i, o.matrix);
    }
    redLines.count = LINES;
    redLines.instanceMatrix.needsUpdate = true;
    (redLines.material as THREE.MeshBasicMaterial).opacity = 0.9 * k;
  };
  function updateBreak(g: Game, t: number, dt: number) {
    // REVISI v17 "RAUNGAN EA" ala Fate/Zero: Ea diangkat → angin terhisap MASUK ke ujung Ea (corong spiral) →
    // Ea meraung melepaskan TOPAN SPIRAL horizontal raksasa merah-hitam dari ujung Ea (shader HD, pita melilit tebal +
    // garis angin halus + inti putih), petir tipis alami menyambar di dalam topan, gelombang kejut di ujung Ea.
    const b = g.gilBreak!,
      p = g.p,
      R = GIL_T.raise,
      blasting = b.t >= R;
    const ch = Math.min(1, b.t / R);
    const u = blasting ? Math.min(1, (b.t - R) / GIL_T.storm) : 0,
      fadeOut = blasting ? 1 - Math.max(0, (u - 0.72) / 0.28) : 1;
    cine.visible = false;
    const T = playableEaTip.ok ? playableEaTip : null;
    const tipX = T ? T.x : p.x,
      tipY = T ? T.y : p.y + 3.8,
      tipZ = T ? T.z : p.z,
      cx = p.x,
      cy = p.y + 1.3,
      cz = p.z;
    darkAura.position.set(cx, cy, cz);
    darkAura.scale.set(1.3 + ch * 0.3, 2 + ch * 0.3, 1.3 + ch * 0.3);
    (darkAura.material as THREE.MeshBasicMaterial).opacity = 0.1 * ch * fadeOut;
    redAura.position.set(cx, cy, cz);
    redAura.material.opacity = 0.18 * ch * fadeOut;
    redAura.scale.setScalar(3.5 + ch * 1.5);
    redAura2.position.set(cx, cy, cz);
    redAura2.material.opacity = 0.05 * ch * fadeOut;
    redAura2.scale.setScalar(7 + ch * 3);
    auraRings.forEach((m) => {
      (m.material as THREE.MeshBasicMaterial).opacity = 0;
    });
    tipGlow.position.set(tipX, tipY, tipZ);
    tipGlow.material.opacity = 0.55 * ch * fadeOut;
    tipGlow.scale.setScalar(1.6 + ch * 1.8 + Math.sin(t * 25) * 0.3);
    skyDome.position.set(cx, 0, cz);
    skyDomeMat.opacity = 0.22 * (blasting ? fadeOut : ch * 0.7);
    redLines.count = 0;
    streaks.count = 0;
    brkCones.forEach((m) => {
      m.visible = false;
    });
    roarWaves.forEach((m, i) => {
      m.visible = roarDark[i]!.visible = false;
    });
    tipFunnel.forEach((m) => {
      m.visible = false;
    });
    brkScar.visible = false;
    brk.visible = false;
    // REVISI v18: sebelum raungan — kolom garis sirkuit merah-pink naik dari ujung Ea ke langit (bukan topan)
    hideLayers(tGather);
    // REVISI v10: urutan pra-raungan
    //  1) COL  : kunci Ea di tangan, kolom sirkuit lebar mekar ke langit dari ujung kunci (lebih lama)
    //  2) FALL : kolom menghilang perlahan dari ATAS, menyempit jadi SATU garis yang turun masuk ke kunci
    //  3) GATE : portal emas bersinar terbuka di genggaman, kunci tenggelam, Ea yang sudah jadi keluar dari portal
    // REVISI v19 urutan pra-raungan:
    //  P0→P1 portal emas terbuka di SAMPING kanan  ·  P1→P2 kunci Ea keluar dari portal ke genggaman
    //  P2→P3 kunci DIANGKAT tegak ke langit  ·  P3→P4 BARU garis sirkuit merah keluar dari ujung kunci
    //  P4→P5 semuanya menyusut jadi BOLA EMAS terang  ·  P5→P6 bola berubah jadi PORTAL emas  ·  P6→P7 Ea keluar dari portal
    const TP = gilTPhase(),
      KS = 0.62;
    const G = playableEaGrip.ok ? playableEaGrip : { x: p.x, y: p.y + 2.6, z: p.z };
    const yaw = Math.atan2(b.dx, b.dz),
      rX = -b.dz,
      rZ = b.dx;
    const sm = (v: number) => {
      const u = Math.max(0, Math.min(1, v));
      return u * u * (3 - 2 * u);
    };
    const keyTipY = G.y + (0.5 + 0.66) * KS;
    const colRev = b.t < TP.P3 ? 0 : Math.min(1, (b.t - TP.P3) / (GIL_T.col * 0.6)),
      coll = b.t < TP.P4 ? 0 : Math.min(1, (b.t - TP.P4) / GIL_T.fall);
    const cOp = b.t >= TP.P3 && b.t < TP.P5 ? Math.min(1, (b.t - TP.P3) / 0.2) : 0;
    if (cOp > 0) circuit.set(G.x, keyTipY, G.z, colRev, cOp, t, coll);
    else circuit.hide();
    {
      const ck = cOp * Math.max(0, colRev * 1.3 - 0.15) * (1 - coll);
      const topY = keyTipY + 22 * Math.min(1, colRev * 1.05) + 1.2,
        CR = 10.5;
      capDarkMat.opacity = 0.9 * Math.min(1, ck);
      capRedMat.opacity = (0.32 + Math.sin(t * 9) * 0.08) * Math.min(1, ck);
      capClouds.forEach((sp, i) => {
        sp.visible = ck > 0.01;
        if (!sp.visible) return;
        const a = (i / CAP) * TAU * 2 + t * (0.5 + (i % 3) * 0.12),
          r = CR * (0.25 + ((i * 37) % 10) / 13);
        sp.position.set(
          G.x + Math.cos(a) * r,
          topY + ((i * 7) % 5) * 0.7 - 0.6,
          G.z + Math.sin(a) * r,
        );
        sp.scale.setScalar((7 + ((i * 13) % 7)) * (0.5 + 0.5 * Math.min(1, ck)));
      });
      capCore.position.set(G.x, topY - 0.5, G.z);
      capCore.material.opacity = 0.5 * Math.min(1, ck) * (0.8 + Math.sin(t * 23) * 0.2);
      capCore.scale.setScalar(9 + Math.sin(t * 11) * 1.2);
      capBoltT -= dt;
      while (ck > 0.25 && capBoltT <= 0) {
        capBoltT += 0.05 + Math.random() * 0.06;
        const a0 = Math.random() * TAU,
          a1 = a0 + (Math.random() - 0.5) * 2,
          r0 = CR * (0.2 + Math.random() * 0.8),
          r1 = CR * (0.3 + Math.random() * 0.9);
        const dk = Math.random() < 0.45;
        (dk ? blackBolt : redBolt).strike(
          G.x + Math.cos(a0) * r0,
          topY + Math.random() * 2,
          G.z + Math.sin(a0) * r0,
          G.x + Math.cos(a1) * r1,
          topY - 1 + Math.random() * 2.5,
          G.z + Math.sin(a1) * r1,
          dk ? 0.38 : 0.3,
          0.14,
          2,
          0.14,
        );
        if (Math.random() < 0.25) {
          const a = Math.random() * TAU,
            rr = CR * 0.35 * Math.random();
          redBolt.strike(
            G.x + Math.cos(a) * rr,
            topY,
            G.z + Math.sin(a) * rr,
            G.x + Math.cos(a) * rr * 0.3,
            keyTipY + 22 * colRev * (0.35 + Math.random() * 0.3),
            G.z + Math.sin(a) * rr * 0.3,
            0.32,
            0.2,
            2,
            0.12,
          );
        }
      }
    }
    const gk = b.t < TP.P6 ? 0 : Math.min(1, (b.t - TP.P6) / GIL_T.gate);
    const eaIn = Math.max(0, Math.min(1, (gk - 0.1) / 0.65));
    cine.visible = !blasting && b.t < TP.P7 + 0.05;
    curtainMat.opacity = 0;
    redSun.material.opacity = 0;
    const portalDraw = (
      ps: number,
      x: number,
      y: number,
      z: number,
      rx: number,
      ry: number,
      sc: number,
    ) => {
      cinePortal.visible = ps > 0.01;
      if (!cinePortal.visible) return;
      cinePortal.position.set(x, y, z);
      cinePortal.rotation.set(rx, ry, 0);
      cinePortal.scale.setScalar(0.01 + ps * sc);
      stdPortal.set(ps, t);
    };
    let orbK = 0;
    if (cine.visible) {
      formFlash.material.opacity = 0;
      if (b.t < TP.P2 + 0.35) {
        // portal samping (vertikal), terbuka lalu menutup setelah kunci tercabut
        const ps = sm(b.t / TP.P1) * (b.t < TP.P2 ? 1 : 1 - sm((b.t - TP.P2) / 0.35));
        const px = p.x + rX * 1.6 + b.dx * 0.15,
          pz = p.z + rZ * 1.6 + b.dz * 0.15;
        portalDraw(ps, px, p.y + 1.85, pz, 0, yaw - PI / 2, 0.85);
      } else if (b.t >= TP.P5) {
        // bola emas berubah jadi portal emas horizontal di genggaman → Ea keluar menembusnya
        const ps =
          b.t < TP.P6 ? sm((b.t - TP.P5) / GIL_T.form) : gk > 0.82 ? 1 - sm((gk - 0.82) / 0.18) : 1;
        portalDraw(ps, G.x, G.y + 0.05, G.z, -PI / 2, 0, 1.2);
      } else cinePortal.visible = false;
      // kunci Ea
      const kOn = b.t >= TP.P1 * 0.4 && b.t < TP.P5;
      key.visible = kOn;
      if (kOn) {
        const em = sm((b.t - TP.P1 * 0.4) / (TP.P2 - TP.P1 * 0.4)),
          sl = sm((b.t - TP.P2) / GIL_T.lift);
        const dx0 = rX * (1 - sl),
          dy0 = sl,
          dz0 = rZ * (1 - sl),
          dl = Math.hypot(dx0, dy0, dz0) || 1,
          dX = dx0 / dl,
          dY = dy0 / dl,
          dZ = dz0 / dl;
        const hx = G.x + dX * 0.5 * KS,
          hy = G.y + dY * 0.5 * KS,
          hz = G.z + dZ * 0.5 * KS;
        const sx = p.x + rX * 1.6,
          sy = p.y + 1.85,
          sz = p.z + rZ * 1.6;
        key.position.set(sx + (hx - sx) * em, sy + (hy - sy) * em, sz + (hz - sz) * em);
        _q.set(key.position.x + dX, key.position.y + dY, key.position.z + dZ);
        key.lookAt(_q);
        keyBody.rotation.z = b.t < TP.P3 ? 0 : (b.t - TP.P3) * (2 + (b.t - TP.P3) * 4);
        const shrink = b.t < TP.P4 ? 0 : sm((b.t - TP.P4) / GIL_T.fall);
        key.scale.setScalar(KS * (0.45 + 0.55 * em) * (1 - shrink * 0.97));
        keyGlow.material.opacity =
          (b.t < TP.P3 ? 0 : 0.6 + coll * 0.4) * (1 - shrink) * (0.8 + Math.sin(t * 30) * 0.2);
        keyGlow.scale.setScalar(1.4 + colRev * 1.6);
        keyGold.material.opacity = (0.3 + (1 - em) * 0.5) * (1 - shrink);
        keyGold.scale.setScalar(2 + (1 - em) * 2);
        orbK = shrink;
      }
      // REVISI: tanpa bola emas / kilatan yang melebihi portal — kunci menyusut langsung masuk ke portal biasa
      void orbK;
      goldOrb.material.opacity = goldOrbCore.material.opacity = goldHalo.material.opacity = 0;
      // (kilatan di ujung Ea saat keluar dihapus — hanya portal biasa)
    } else {
      goldOrb.material.opacity = goldOrbCore.material.opacity = goldHalo.material.opacity = 0;
    }
    const eaLive = blasting ? 1 : eaIn;
    tipGlow.material.opacity *= eaLive;
    if (blasting) {
      // REVISI v14: tampilan topan Raungan Ea di GYM disamakan dengan STORY — panjang visual dibatasi (arena latihan 5× lebih
      // luas membuat topan 3× lebih panjang & lebar sehingga bentuknya berbeda). Jangkauan damage tetap penuh (engine).
      const LEN = Math.min(b.len ?? GIL_T.len, GIL_T_VIS_LEN),
        k0 = b.t - R;
      const grow = 1 - Math.pow(1 - Math.min(1, k0 / 0.4), 3);
      const Wf = Math.tan(GIL_T_HALF) * LEN * 1.42; // REVISI MEGAH: topan raungan jauh lebih TEBAL & padat (1.18 → 1.42)
      const ox = tipX + b.dx * 0.4,
        oy = tipY,
        oz = tipZ + b.dz * 0.4;
      const ex = ox + b.dx * LEN,
        ey = 1.6,
        ez = oz + b.dz * LEN;
      const len3 = Math.hypot(ex - ox, ey - oy, ez - oz),
        ax = (ex - ox) / len3,
        ay = (ey - oy) / len3,
        az = (ez - oz) / len3;
      const sw = 0.6 + 0.4 * grow;
      tVortex.forEach((l, i) => {
        l.me.position.set(ox, oy, oz);
        l.me.lookAt(ex, ey, ez);
        const W = Wf * l.w * sw;
        l.me.scale.set(W, W * 0.95, len3);
        showLayer(
          l,
          t,
          Math.min(1, l.op * 1.4) * fadeOut * (i === 1 ? 0.88 + Math.sin(t * 30) * 0.12 : 1),
          Math.max(0.02, grow),
        );
      });
      const rAt = (f: number) => Wf * sw * (0.05 + 0.95 * Math.pow(f, 0.7));
      const sxp = -b.dz,
        szp = b.dx;
      // cincin tekanan angin bergulung dari ujung Ea ke depan (mengikuti profil topan)
      let nr = 0;
      for (let r = 0; r < BRINGS; r++) {
        const f = ((t * 1.4 + r / BRINGS) % 1) * grow;
        o.position.set(ox + ax * len3 * f, oy + ay * len3 * f, oz + az * len3 * f);
        _d.set(o.position.x + ax, o.position.y + ay, o.position.z + az);
        o.lookAt(_d);
        o.rotateZ(t * 8 + r);
        const rr = rAt(f) * 0.95;
        o.scale.set(rr, rr * 0.8, rr);
        o.updateMatrix();
        brkRings.setMatrixAt(nr++, o.matrix);
      }
      brkRings.count = nr;
      brkRings.instanceMatrix.needsUpdate = true;
      (brkRings.material as THREE.MeshBasicMaterial).opacity = 0.5 * fadeOut;
      // serpihan angin & puing yang ikut terseret spiral di dalam topan
      for (let i = 0; i < BSW; i++) {
        const lane = i % 5,
          f = ((i / BSW + t * 0.8) % 1) * grow;
        const a = f * TAU * 5 + lane * (TAU / 5) - t * 8,
          rr = rAt(f) * (0.55 + (lane % 3) * 0.18);
        const px = ox + ax * len3 * f,
          py = oy + ay * len3 * f,
          pz = oz + az * len3 * f;
        o.position.set(
          px + sxp * Math.cos(a) * rr,
          Math.max(0.2, py + Math.sin(a) * rr * 0.8),
          pz + szp * Math.cos(a) * rr,
        );
        const a2 = a + 0.3,
          f2 = f + 0.01,
          qx = ox + ax * len3 * f2,
          qy = oy + ay * len3 * f2,
          qz = oz + az * len3 * f2;
        v.set(
          qx + sxp * Math.cos(a2) * rr,
          Math.max(0.2, qy + Math.sin(a2) * rr * 0.8),
          qz + szp * Math.cos(a2) * rr,
        );
        o.lookAt(v);
        o.scale.set(0.6 + f * 1.1, 0.6 + f * 1.1, 2.2 + f * 6);
        o.updateMatrix();
        brkWind.setMatrixAt(i, o.matrix);
        brkSwirlDark.setMatrixAt(i, o.matrix);
      }
      brkWind.count = brkSwirlDark.count = BSW;
      brkWind.instanceMatrix.needsUpdate = brkSwirlDark.instanceMatrix.needsUpdate = true;
      (brkWind.material as THREE.MeshBasicMaterial).opacity = 0.42 * fadeOut;
      (brkSwirlDark.material as THREE.MeshBasicMaterial).opacity = 0.45 * fadeOut;
      // garis angin kencang di lantai searah hempasan
      for (let i = 0; i < BLINES; i++) {
        const d = lineData[i]!,
          f = (d.o + t * 2.4) % 1,
          along = -4 + f * (LEN * grow + 8),
          side = d.s * (rAt(Math.min(1, Math.max(0, along / LEN))) + 3);
        o.position.set(
          ox + b.dx * along + sxp * side,
          0.2 + d.h * 0.35,
          oz + b.dz * along + szp * side,
        );
        v.set(o.position.x + b.dx, o.position.y, o.position.z + b.dz);
        o.lookAt(v);
        o.scale.set(0.05, 0.05, d.l * (0.6 + grow));
        o.updateMatrix();
        brkLines.setMatrixAt(i, o.matrix);
      }
      brkLines.count = BLINES;
      brkLines.instanceMatrix.needsUpdate = true;
      (brkLines.material as THREE.MeshBasicMaterial).opacity = 0.4 * fadeOut;
      // gelombang kejut di ujung Ea saat raungan dilepas
      const sk = Math.min(1, k0 / 0.5);
      for (const [m, mt, sc0, op] of [
        [tipShock, tipShockMat, 34, 1],
        [tipShock2, tipShock2Mat, 22, 0.75],
      ] as const) {
        m.visible = sk < 1;
        m.position.set(ox, oy, oz);
        _d.set(ox + ax, oy + ay, oz + az);
        m.lookAt(_d);
        m.scale.setScalar(0.5 + sk * sc0);
        mt.opacity = (1 - sk) * (1 - sk) * op;
      }
      brkFlash.position.set(ox, oy, oz);
      brkFlash.material.opacity = Math.max(0.2, 1 - k0 * 3) * 0.6 * fadeOut;
      brkFlash.scale.setScalar(4 + Math.sin(t * 30) * 0.6);
      tipGlow.material.opacity = 0.75 * fadeOut;
      tipGlow.scale.setScalar(3 + Math.sin(t * 25) * 0.5);
      const P = (f: number, a: number, r: number) =>
        [
          ox + ax * len3 * f + sxp * Math.cos(a) * r,
          Math.max(0.3, oy + ay * len3 * f + Math.sin(a) * r * 0.8),
          oz + az * len3 * f + szp * Math.cos(a) * r,
        ] as const;
      // REVISI MEGAH: kilatan langit merah, 3 gelombang kejut tanah, debu pasir terhempas, petir langit menyambar jalur topan
      roarSky.position.set(ox + b.dx * LEN * 0.35, 40, oz + b.dz * LEN * 0.35);
      roarSky.material.opacity = (Math.max(0, 1 - k0 * 2.2) * 0.8 + 0.12) * fadeOut;
      roarSky.scale.setScalar(110 + Math.sin(t * 13) * 8);
      roarGround.forEach((m, i) => {
        const gk = Math.min(1, Math.max(0, (k0 - i * 0.22) / 1.1));
        m.visible = gk > 0 && gk < 1;
        if (!m.visible) return;
        m.position.set(p.x, 0.12 + i * 0.01, p.z);
        m.scale.setScalar(2 + gk * (26 + i * 10));
        (m.material as THREE.MeshBasicMaterial).opacity =
          (1 - gk) * (1 - gk) * (i === 1 ? 0.6 : 0.9);
      });
      roarDustMat.opacity = 0.5 * fadeOut * Math.min(1, k0 * 3);
      roarDust.forEach((d, i) => {
        d.visible = fadeOut > 0.02;
        if (!d.visible) return;
        const f = ((i * 0.618) % 1) * grow,
          side = ((i * 37) % 100) / 50 - 1,
          drift = (k0 * (6 + (i % 5))) % 14;
        d.position.set(
          ox + b.dx * (LEN * f + drift) + sxp * side * (rAt(f) + 4),
          0.8 + (i % 4) * 0.7 + drift * 0.15,
          oz + b.dz * (LEN * f + drift) + szp * side * (rAt(f) + 4),
        );
        d.scale.setScalar(5 + (i % 5) * 1.6 + drift * 0.4);
      });
      roarSkyT -= dt;
      if (roarSkyT <= 0 && fadeOut > 0.25) {
        roarSkyT = 0.07 + Math.random() * 0.07;
        const f = 0.15 + Math.random() * 0.8 * grow,
          a = Math.random() * TAU,
          A = P(f, a, rAt(f) * 0.8);
        (Math.random() < 0.5 ? redBolt : blackBolt).strike(
          A[0] + (Math.random() - 0.5) * 10,
          34 + Math.random() * 8,
          A[2] + (Math.random() - 0.5) * 10,
          A[0],
          A[1],
          A[2],
          0.75,
          0.25,
          3,
          0.16,
        );
      }
      // petir TIPIS alami menyambar di dalam topan (bercabang, berkedip lalu padam)
      hdBoltT -= dt;
      hdSkyT -= dt;
      while (hdBoltT <= 0 && fadeOut > 0.12) {
        hdBoltT += 0.012 + Math.random() * 0.014;
        const f0 = 0.03 + Math.random() * Math.max(0.05, grow * 0.85),
          f1 = Math.min(1, f0 + 0.08 + Math.random() * 0.16);
        const a0 = Math.random() * TAU,
          a1 = a0 + (Math.random() - 0.5) * 2.2,
          r0 = rAt(f0) * Math.random() * 0.85,
          r1 = rAt(f1) * Math.random() * 0.85;
        const A = P(f0, a0, r0),
          B = P(f1, a1, r1);
        bolt.strike(
          A[0],
          A[1],
          A[2],
          B[0],
          B[1],
          B[2],
          0.34 + Math.random() * 0.24,
          0.13 + Math.random() * 0.09,
          1 + (Math.random() < 0.5 ? 1 : 0),
          0.15,
        );
      }
      // REVISI: petir TIPIS merah & hitam berkeretak DI SEKELILING permukaan luar topan
      hdRimT -= dt;
      while (hdRimT <= 0 && fadeOut > 0.15) {
        hdRimT += 0.018 + Math.random() * 0.02;
        const f0 = 0.05 + Math.random() * Math.max(0.05, grow * 0.9),
          f1 = Math.min(1, f0 + 0.04 + Math.random() * 0.1);
        const a0 = Math.random() * TAU,
          a1 = a0 + (Math.random() - 0.5) * 1.2;
        const A = P(f0, a0, rAt(f0) * (1.0 + Math.random() * 0.25)),
          B = P(f1, a1, rAt(f1) * (1.0 + Math.random() * 0.3));
        (Math.random() < 0.5 ? blackBolt : bolt).strike(
          A[0],
          A[1],
          A[2],
          B[0],
          B[1],
          B[2],
          0.16 + Math.random() * 0.1,
          0.1,
          1,
          0.12,
        );
      }
      // sambaran panjang menjalar di sepanjang topan
      if (hdSkyT <= 0 && fadeOut > 0.2) {
        hdSkyT = 0.08 + Math.random() * 0.06;
        const f0 = Math.random() * 0.2,
          f1 = Math.min(grow, f0 + 0.35 + Math.random() * 0.3),
          a0 = Math.random() * TAU;
        const A = P(f0, a0, rAt(f0) * 0.5),
          B = P(f1, a0 + (Math.random() - 0.5) * 3, rAt(f1) * 0.7);
        bolt.strike(A[0], A[1], A[2], B[0], B[1], B[2], 0.55, 0.2, 3, 0.12);
        // petir HITAM tebal ikut menjalar di dalam topan (lebih mendominasi)
        const C = P(f0 + 0.05, a0 + 1.4, rAt(f0) * 0.6),
          D = P(Math.min(grow, f1 + 0.1), a0 - 1.2, rAt(f1) * 0.8);
        blackBolt.strike(C[0], C[1], C[2], D[0], D[1], D[2], 0.7, 0.24, 2, 0.14);
      }
    } else {
      hideLayers(tVortex);
      tipShock.visible = tipShock2.visible = false;
      roarGround.forEach((m) => {
        m.visible = false;
      });
      roarDust.forEach((d) => {
        d.visible = false;
      });
      roarSky.material.opacity = 0;
      brkWind.count = brkSwirlDark.count = brkRings.count = brkLines.count = 0;
      brkFlash.material.opacity = 0;
      // listrik kecil alami berkeretak di sekitar ujung Ea saat diangkat
      hdBoltT -= dt;
      if (hdBoltT <= 0 && eaLive > 0.6) {
        hdBoltT = 0.08 + Math.random() * 0.07;
        const a = Math.random() * TAU,
          r = 1.2 + Math.random() * 1.8 * ch;
        bolt.strike(
          tipX,
          tipY,
          tipZ,
          tipX + Math.cos(a) * r,
          tipY + (Math.random() - 0.2) * 2,
          tipZ + Math.sin(a) * r,
          0.14,
          0.12,
          1,
          0.18,
        );
      }
    }
  }
  const drawScar = (g: Game, t: number) => {
    const sc = g.gilScar,
      b = g.gilBreak,
      blasting = !!b && b.t >= GIL_T.raise;
    if (!sc || g.active !== 4 || blasting) {
      scarRoot.visible = false;
      return;
    }
    const age = Math.max(0, sc.t - GIL_T.storm),
      k = Math.max(0, 1 - age / 1.6);
    scarRoot.visible = k > 0;
    if (!scarRoot.visible) return;
    if (!scarRoot.parent) root.parent?.add(scarRoot);
    const L = 6 + Math.min(sc.len ?? GIL_T.len, GIL_T_VIS_LEN),
      W = Math.tan(GIL_T_HALF) * L;
    scarRoot.position.set(sc.x, 0.1, sc.z);
    scarRoot.rotation.set(0, Math.atan2(sc.dx, sc.dz), 0);
    scarBed.scale.set(W * 1.4, 1, L);
    scarMat.opacity = 0.55 * k * (0.85 + Math.sin(t * 9) * 0.15);
    scarLines.forEach((m) => {
      const kk = m.userData["k"] as number;
      m.position.x = kk * W * 0.22;
      m.rotation.y = -kk * GIL_T_HALF * 0.35;
      m.scale.set(1, 1, L * (0.75 + 0.05 * Math.abs(kk)));
    });
    scarGold.opacity = 0.7 * k;
  };
  const hideCap = () => {
    capClouds.forEach((c) => {
      c.visible = false;
    });
    capCore.material.opacity = 0;
    roarGround.forEach((m) => {
      m.visible = false;
    });
    roarDust.forEach((d) => {
      d.visible = false;
    });
    roarSky.material.opacity = 0;
  };
  const hideAll = () => {
    hideCrater();
    bolt.clear();
    goldBolt.clear();
    redBolt.clear();
    blackBolt.clear();
    goldOrb.material.opacity = goldOrbCore.material.opacity = goldHalo.material.opacity = 0;
    (goldRing.material as THREE.MeshBasicMaterial).opacity = 0;
    circuit.hide();
    hideCap();
    qAimed = false;
    hideLayers(qSpin);
    hideLayers(qBeam);
    hideLayers(tVortex);
    hideLayers(tGather);
    tipShock.visible = tipShock2.visible = false;
    root.visible = false;
    cine.visible = false;
    streaks.count =
      boltCore.count =
      boltGlow.count =
      helix.count =
      helixDark.count =
      redLines.count =
      brkWind.count =
      brkSwirlDark.count =
      brkRings.count =
      brkLines.count =
        0;
    tipFunnel.forEach((m) => {
      m.visible = false;
    });
  };
  let lastT = 0;
  return {
    root,
    update(g: Game, t: number, cam: THREE.Camera) {
      const dt = Math.min(0.05, Math.max(0, t - lastT));
      lastT = t;
      // REVISI v21: saat adu Enuma Elish vs Enkidu (fase mengisi) efek ulti PLAYABLE dipakai apa adanya
      const ea = g.ea ?? clashPlayableEa(g);
      if (!eaSkill.root.parent && root.parent) root.parent.add(eaSkill.root);
      eaSkill.update(g, t, dt, cam);
      if (!eaVortex.root.parent && root.parent) root.parent.add(eaVortex.root);
      eaVortex.update(g, t, dt, cam);
      drawScar(g, t);
      // REVISI v17: petir lama (kotak bergetar) & pilar langit tidak dipakai lagi
      boltCore.count = boltGlow.count = 0;
      pillar.visible = pillarCore.visible = false;
      subPillars.forEach((m) => {
        m.visible = false;
      });
      if (g.gilBreak && !ea && g.active === 4) {
        root.visible = true;
        galaxy.visible = false;
        skyFlash.material.opacity = 0;
        // REVISI: langit ikut MENDUNG berputar di atas Gilgamesh selama Raungan Ea (lebih megah & mendominasi)
        {
          const bb = g.gilBreak,
            P3 = gilTPhase().P3,
            pp = g.p;
          const bf =
            bb.t >= GIL_T.raise
              ? Math.min(1, 0.6 + (bb.t - GIL_T.raise) / 0.3) *
                Math.max(0, 1 - Math.max(0, bb.t - GIL_T.raise - GIL_T.storm + 0.9) / 0.9)
              : Math.max(0, Math.min(1, (bb.t - P3) / Math.max(0.1, GIL_T.raise - P3))) * 0.6;
          cloudMat.opacity = 0.85 * bf;
          cloudRed.opacity = (0.3 + Math.sin(t * 7) * 0.08) * bf;
          clouds.forEach((c, i) => {
            c.s.visible = bf > 0.01 && i < 34;
            if (!c.s.visible) return;
            const a = c.a + t * (0.35 + (i % 3) * 0.08);
            c.s.position.set(
              pp.x + Math.cos(a) * c.r * 1.1,
              pp.y + 10 + c.h + c.r * 0.25,
              pp.z + Math.sin(a) * c.r * 1.1,
            );
            c.s.scale.setScalar(c.z * 1.15);
          });
          skyDome.position.set(pp.x, 0, pp.z);
          skyDomeMat.opacity = 0.5 * bf;
          redBolt.update(dt, cam, 1);
          blackBolt.update(dt, cam, 1);
          if (bf > 0.3 && Math.random() < dt * 5) {
            const a = Math.random() * TAU,
              r = 8 + Math.random() * 18;
            redBolt.strike(
              pp.x + Math.cos(a) * r,
              pp.y + 16,
              pp.z + Math.sin(a) * r,
              pp.x + Math.cos(a + 0.4) * (r + 4),
              0,
              pp.z + Math.sin(a + 0.4) * (r + 4),
              0.6,
              0.25,
              3,
              0.15,
            );
          }
        }
        shock.visible = shock2.visible = shock3.visible = flash.visible = false;
        helix.count = helixDark.count = 0;
        hideCrater();
        hideLayers(qSpin);
        hideLayers(qBeam);
        updateBreak(g, t, dt);
        bolt.update(dt, cam);
        return;
      }
      brk.visible = false;
      brkWind.count = brkSwirlDark.count = brkRings.count = brkLines.count = 0;
      brkFlash.material.opacity = 0;
      cine.visible = false;
      tipFunnel.forEach((m) => {
        m.visible = false;
      });
      hideLayers(tVortex);
      hideLayers(tGather);
      circuit.hide();
      hideCap();
      if (!ea || g.active !== 4) {
        hideAll();
        playableEaTip.ok = false;
        return;
      }
      // REVISI v13: semua efek Ea HABIS di udara (selama `hold`) — saat Gilgamesh mulai turun, efek sudah tidak ada
      if (ea.t >= GIL_Q.rise + GIL_Q.spin + GIL_Q.strike + GIL_Q.hold) {
        hideAll();
        return;
      }
      root.visible = true;
      clouds.forEach((c) => {
        c.s.visible = true;
      });
      const p = g.p,
        T1 = GIL_Q.rise,
        T2 = T1 + GIL_Q.spin,
        T3 = T2 + GIL_Q.strike;
      const ch = Math.min(1, ea.t / T3),
        struck = ea.t >= T3,
        u = struck ? Math.min(1, (ea.t - T3) / (GIL_Q.hold * 0.92)) : 0;
      const aiming = ea.t >= T2,
        sp = aiming ? Math.min(1, (ea.t - T2) / GIL_Q.strike) : 0;
      const T = playableEaTip.ok ? playableEaTip : null;
      const cx = p.x,
        cy = p.y + 1.3,
        cz = p.z,
        tipX = T ? T.x : p.x,
        tipY = T ? T.y : p.y + 3.8,
        tipZ = T ? T.z : p.z,
        feetY = p.y;
      const fadeA = struck ? 1 - u : 1;
      // awan badai — REVISI: begitu pusaran emas DIAM (QP.D), petir menggelegar & langit LANGSUNG mendung pekat,
      // awan membentuk PUSARAN berputar mengikuti pusaran Ea di atas (makin jauh makin tinggi → corong badai)
      const QD = gilQPhase().D,
        storm = ea.t < QD ? 0 : Math.min(1, (ea.t - QD) / 0.15);
      cloudMat.opacity = Math.max(Math.min(0.85, ch * 1.3), storm * 0.97) * fadeA;
      cloudRed.opacity = (0.14 + ch * 0.3 + storm * 0.2) * (0.75 + Math.sin(t * 7) * 0.25) * fadeA;
      clouds.forEach((c, i) => {
        const a = c.a + t * (0.12 + (i % 3) * 0.05 + storm * 0.55);
        const rr = c.r * 1.3 * (0.5 + ch * 0.6) * (1 + storm * 0.3);
        c.s.position.set(
          tipX + Math.cos(a) * rr,
          Math.max(tipY, feetY + 2) + 5 + c.h * 1.4 + storm * rr * 0.45,
          tipZ + Math.sin(a) * rr,
        );
        // REVISI v21: gumpalan awan lebih BESAR & tebal
        c.s.scale.setScalar(c.z * 1.65 * (0.55 + ch * 0.7) * (1 + storm * 0.4));
      });
      // aura tubuh kecil (fokus ke Ea, tidak menutupi layar)
      darkAura.position.set(cx, cy, cz);
      darkAura.scale.set(1.3 + ch * 0.5, 2 + ch * 0.6, 1.3 + ch * 0.5);
      (darkAura.material as THREE.MeshBasicMaterial).opacity = Math.min(0.12, ch * 0.2) * fadeA;
      redAura.position.set(cx, cy, cz);
      redAura.material.opacity = Math.min(0.2, ch * 0.3) * (0.85 + Math.sin(t * 17) * 0.15) * fadeA;
      redAura.scale.setScalar(3.5 + ch * 1.5);
      redAura2.position.set(cx, cy, cz);
      redAura2.material.opacity = ch * 0.05 * fadeA;
      redAura2.scale.setScalar(7 + ch * 3);
      auraRings.forEach((m) => {
        (m.material as THREE.MeshBasicMaterial).opacity = 0;
      });
      skyDome.position.set(cx, 0, cz);
      skyDomeMat.opacity = Math.max(Math.min(0.4, ch * 0.55), storm * 0.72) * fadeA;
      redLines.count = 0;
      streaks.count = 0;
      tipGlow.position.set(tipX, tipY, tipZ);
      tipGlow.material.opacity = Math.min(0.7, ch * 0.9) * fadeA;
      tipGlow.scale.setScalar(1.8 + ch * 2.2 + Math.sin(t * 25) * 0.4);
      // pusaran angin melilit Ea saat diputar (menghadap ke atas), memudar saat Ea diarahkan ke bawah
      // REVISI v18: saat Ea dilancarkan ke bawah, pusaran atas & petir langit langsung hilang (tidak ada lagi efek berlebih di atas Ea)
      if (aiming && !qAimed) {
        bolt.clear();
        goldBolt.clear();
      }
      qAimed = aiming;
      // REVISI v19: TIDAK ada lagi topan melilit Ea. Selama fase GATHER, badai dari langit turun perlahan sebagai corong
      // yang MENGALIR MASUK ke pucuk Ea dan makin pendek sampai habis terserap — lalu hilang (diam sebentar).
      const QP = gilQPhase(),
        sm = (v0: number) => {
          const q = Math.max(0, Math.min(1, v0));
          return q * q * (3 - 2 * q);
        };
      hideLayers(qSpin);
      const gu = ea.t < QP.C ? 0 : Math.min(1, (ea.t - QP.C) / GIL_Q.gather);
      const gOn =
        ea.t >= QP.C && ea.t < QP.D
          ? Math.min(1, (ea.t - QP.C) / 0.4) * (1 - sm((gu - 0.75) / 0.25))
          : 0;
      tGather.forEach((l) => {
        if (gOn <= 0.004) {
          l.me.visible = false;
          return;
        }
        l.me.position.set(tipX, tipY + 0.1, tipZ);
        l.me.lookAt(tipX, tipY + 10, tipZ);
        const W = (3.2 - gu * 2.4) * l.w,
          L = 14 * (1 - gu * 0.85);
        l.me.scale.set(W, W, L);
        showLayer(l, t, l.op * gOn);
      });
      // portal emas cahaya DI ANTARA KAKI Gilgamesh (galaksi merah pijakan tetap ada di bawahnya) — Ea keluar dari sini
      {
        const pOn = ea.t >= QP.A - 0.05 && ea.t < QP.B + 0.5;
        cine.visible = pOn;
        key.visible = false;
        curtainMat.opacity = 0;
        redSun.material.opacity = 0;
        if (pOn) {
          const ps =
            sm((ea.t - QP.A + 0.05) / 0.35) *
            (ea.t < QP.B + 0.1 ? 1 : 1 - sm((ea.t - QP.B - 0.1) / 0.4));
          cinePortal.visible = ps > 0.01;
          cinePortal.position.set(p.x, feetY - 0.2, p.z);
          cinePortal.rotation.set(-PI / 2, 0, 0);
          cinePortal.scale.setScalar(0.01 + ps * 1.5);
          stdPortal.set(ps, t);
          const fl =
            ea.t > QP.B - 0.15 && ea.t < QP.B + 0.25
              ? Math.sin(((ea.t - QP.B + 0.15) / 0.4) * PI)
              : 0;
          formFlash.position.set(tipX, tipY, tipZ);
          formFlash.material.opacity = fl * 0.6;
          formFlash.scale.setScalar(3 + fl * 4);
        }
      }
      // galaksi di bawah kaki
      gR = 2.6 + ch * 10 + Math.sin(t * 3) * 0.2;
      gY = Math.max(0.12, feetY - 0.12);
      gX = p.x;
      gZ = p.z;
      const galOn = !struck || u < 1;
      galaxy.visible = galOn;
      if (galOn) {
        const fade = struck ? 1 - u : Math.min(1, ch * 3);
        galaxy.position.set(gX, gY, gZ);
        galDark.scale.setScalar(gR * 1.15);
        galRed.scale.setScalar(gR);
        galRed2.scale.setScalar(gR * 0.7);
        galDark.rotation.y = t * 0.5;
        galRed.rotation.y = t * 1.4;
        galRed2.rotation.y = -t * 2.3;
        galDarkMat.opacity = 0.85 * fade;
        galRedMat.opacity = 0.95 * fade;
        galRed2Mat.opacity = 0.6 * fade;
        galRim.scale.setScalar(gR);
        (galRim.material as THREE.MeshBasicMaterial).opacity =
          (0.5 + Math.sin(t * 14) * 0.3) * fade;
        galCore.material.opacity = 0.8 * fade;
        galCore.scale.setScalar(2 + ch * 3);
      }
      // ===== BERKAS Ea: dari UJUNG Ea lurus ke titik hantaman di tanah (tumbuh ke bawah saat Ea diarahkan)
      const gx = ea.gx ?? ea.x,
        gz = ea.gz ?? ea.z,
        bLen = Math.max(1, Math.hypot(tipX - gx, tipY, tipZ - gz));
      const beamOn = aiming ? (struck ? Math.max(0, 1 - Math.max(0, (u - 0.6) / 0.4)) : 1) : 0;
      const beamEnd = aiming ? Math.max(0.02, struck ? 1 : sp * sp) : 0;
      qBeam.forEach((l, i) => {
        if (!aiming) {
          l.me.visible = false;
          return;
        }
        l.me.position.set(tipX, tipY, tipZ);
        l.me.lookAt(gx, 0, gz);
        const W = l.w * (struck ? 1 + u * 0.35 : 0.7 + sp * 0.3);
        l.me.scale.set(W, W, bLen);
        showLayer(l, t, l.op * beamOn * (i === 1 ? 0.88 + Math.sin(t * 28) * 0.12 : 1), beamEnd);
      });
      const beamR = (f: number) =>
        7.5 * (struck ? 1 + u * 0.35 : 1) * (0.08 + 0.92 * Math.pow(f, 0.85));
      // gelombang kejut di ujung Ea saat Ea mulai melepaskan berkas
      if (aiming) {
        const sk = Math.min(1, (ea.t - T2) / 0.6);
        for (const [m, mt, sc0, op] of [
          [tipShock, tipShockMat, 16, 0.9],
          [tipShock2, tipShock2Mat, 10, 0.6],
        ] as const) {
          m.visible = sk < 1;
          m.position.set(tipX, tipY, tipZ);
          m.lookAt(tipX, tipY - 1, tipZ);
          m.scale.setScalar(0.5 + sk * sc0);
          mt.opacity = (1 - sk) * (1 - sk) * op;
        }
      } else tipShock.visible = tipShock2.visible = false;
      // ===== PETIR HD alami
      hdBoltT -= dt;
      hdSkyT -= dt;
      hdGroundT -= dt;
      if (!aiming) {
        // REVISI v19: petir emas dari langit MENGALIR MASUK ke pucuk Ea (makin sering & makin dekat selama gather),
        // diam sebentar (still), lalu petir emas TIPIS berkeretak di pucuk saat Ea mulai berputar (spinUp)
        if (ea.t >= QP.C && ea.t < QP.D && Math.random() < dt * (6 + gu * 26)) {
          const k = Math.floor(Math.random() * 6),
            a = (k / 6) * TAU + t * 0.3,
            rr = 14 - gu * 7,
            hh = 16 - gu * 6;
          const big = Math.random() < 0.25;
          goldBolt.strike(
            tipX + Math.cos(a) * rr,
            tipY + hh,
            tipZ + Math.sin(a) * rr,
            tipX,
            tipY + 0.15,
            tipZ,
            big ? 0.8 : 0.5,
            big ? 0.28 : 0.14,
            big ? 4 : 2,
            0.2,
          );
        }
        // REVISI: petir MERAH & HITAM ikut mengalir masuk ke pucuk Ea bersama petir emas (selama gather)
        if (ea.t >= QP.C && ea.t < QP.D && Math.random() < dt * (5 + gu * 18)) {
          const a = Math.random() * TAU,
            rr = 15 - gu * 7,
            hh = 15 - gu * 5,
            red = Math.random() < 0.55;
          (red ? redBolt : blackBolt).strike(
            tipX + Math.cos(a) * rr,
            tipY + hh,
            tipZ + Math.sin(a) * rr,
            tipX,
            tipY + 0.15,
            tipZ,
            red ? 0.5 : 0.65,
            0.16,
            2,
            0.2,
          );
        }
        // REVISI: setelah pusaran emas DIAM — badai petir merah-hitam menyambar dari awan pusaran ke pucuk Ea, antar-awan & ke tanah
        if (storm > 0 && Math.random() < dt * 30) {
          const kind = Math.random(),
            a = Math.random() * TAU,
            rr = 6 + Math.random() * 16,
            sy = tipY + 9 + Math.random() * 8;
          const sx0 = tipX + Math.cos(a) * rr,
            sz0 = tipZ + Math.sin(a) * rr,
            B = kind < 0.45 ? redBolt : kind < 0.88 ? blackBolt : goldBolt;
          const mode = Math.random();
          if (mode < 0.45)
            B.strike(
              sx0,
              sy,
              sz0,
              tipX,
              tipY + 0.2,
              tipZ,
              0.55 + Math.random() * 0.4,
              0.18,
              2,
              0.18,
            );
          else if (mode < 0.75) {
            const a2 = a + 0.6 + Math.random();
            B.strike(
              sx0,
              sy,
              sz0,
              tipX + Math.cos(a2) * rr,
              sy + (Math.random() - 0.5) * 3,
              tipZ + Math.sin(a2) * rr,
              0.45,
              0.2,
              2,
              0.2,
            );
          } else
            B.strike(
              sx0,
              sy,
              sz0,
              sx0 + (Math.random() - 0.5) * 6,
              0,
              sz0 + (Math.random() - 0.5) * 6,
              0.7,
              0.24,
              3,
              0.15,
            );
          if (Math.random() < 0.2) skyFlash.material.opacity = 0.35;
        }
        if (
          ea.t >= QP.E &&
          ea.t < T2 &&
          Math.random() < dt * (14 + (30 * (ea.t - QP.E)) / GIL_Q.spinUp)
        ) {
          const a = Math.random() * TAU,
            r = 0.5 + Math.random() * 1.1;
          goldBolt.strike(
            tipX,
            tipY + 0.1,
            tipZ,
            tipX + Math.cos(a) * r,
            tipY + (Math.random() - 0.3) * 1.2,
            tipZ + Math.sin(a) * r,
            0.12,
            0.05,
            1,
            0.12,
          );
        }
        if (ea.t < QP.C) {
          /* belum ada petir sebelum Ea terangkat */
        } else if (hdBoltT <= 0 && ch > 0.1) {
          hdBoltT = 0.06 + Math.random() * 0.06;
          const a = Math.random() * TAU,
            r = 1 + Math.random() * 1.6;
          bolt.strike(
            tipX,
            tipY,
            tipZ,
            tipX + Math.cos(a) * r,
            tipY + (Math.random() - 0.4) * 2.2,
            tipZ + Math.sin(a) * r,
            0.16,
            0.12,
            1,
            0.2,
          );
        }
        // sesekali petir alam dari awan menyambar tanah di kejauhan
        if (hdGroundT <= 0 && ch > 0.35) {
          hdGroundT = 0.35 + Math.random() * 0.4;
          const a = Math.random() * TAU,
            r = 10 + Math.random() * 16,
            bx = cx + Math.cos(a) * r,
            bz = cz + Math.sin(a) * r;
          bolt.strike(
            bx + (Math.random() - 0.5) * 4,
            tipY + 12,
            bz + (Math.random() - 0.5) * 4,
            bx,
            0,
            bz,
            0.5,
            0.26,
            3,
            0.15,
          );
        }
      } else if (beamOn > 0.1) {
        // berkas: petir merayap di permukaan berkas dari ujung Ea ke bawah + menjalar di tanah dari titik hantaman
        if (hdBoltT <= 0) {
          hdBoltT = 0.04 + Math.random() * 0.04;
          const f0 = Math.random() * beamEnd * 0.85,
            f1 = Math.min(beamEnd, f0 + 0.12 + Math.random() * 0.15);
          const a0 = Math.random() * TAU,
            a1 = a0 + (Math.random() - 0.5) * 1.5;
          const bx = (gx - tipX) / bLen,
            by = -tipY / bLen,
            bz = (gz - tipZ) / bLen;
          const P = (f: number, a: number) => {
            const r = beamR(f) * 0.62;
            return [
              tipX + bx * bLen * f + Math.cos(a) * r,
              tipY + by * bLen * f,
              tipZ + bz * bLen * f + Math.sin(a) * r,
            ] as const;
          };
          const A = P(f0, a0),
            B = P(f1, a1);
          bolt.strike(A[0], A[1], A[2], B[0], B[1], B[2], 0.3, 0.14, 1, 0.14);
        }
        if (struck && hdGroundT <= 0 && u < 0.8) {
          hdGroundT = 0.06 + Math.random() * 0.06;
          const a = Math.random() * TAU,
            r0 = 3 + Math.random() * 2,
            r1 = 10 + Math.random() * 12;
          bolt.strike(
            gx + Math.cos(a) * r0,
            0.25,
            gz + Math.sin(a) * r0,
            gx + Math.cos(a + 0.3) * r1,
            0.15,
            gz + Math.sin(a + 0.3) * r1,
            0.34,
            0.18,
            2,
            0.12,
          );
        }
      }
      bolt.update(dt, cam, struck ? Math.max(0, 1 - u * 0.9) : 1);
      goldBolt.update(dt, cam, 1);
      redBolt.update(dt, cam, struck ? Math.max(0, 1 - u) : 1);
      blackBolt.update(dt, cam, struck ? Math.max(0, 1 - u) : 1);
      // bola cahaya emas di ujung Ea: tumbuh saat 2 petir masuk, MEMBESAR & menyilaukan saat menyatu, lalu dilancarkan
      {
        // REVISI v19: bola kekuatan emas tumbuh perlahan selama gather, penuh & menyilaukan saat diam (still)
        const g1 = gu,
          mg = ea.t < QP.D ? 0 : Math.min(1, (ea.t - QP.D) / 0.35);
        const rel = aiming ? Math.max(0, 1 - (ea.t - T2) / (GIL_Q.strike + 0.4)) : 1;
        const k = (0.35 * g1 + 0.65 * mg) * rel,
          fl = 0.85 + Math.sin(t * 38) * 0.15;
        for (const m of [goldOrb, goldOrbCore, goldHalo]) m.position.set(tipX, tipY, tipZ);
        goldOrb.material.opacity = Math.min(1, k * 1.1) * fl;
        goldOrb.scale.setScalar(1 + g1 * 2 + mg * 3.5);
        goldOrbCore.material.opacity = Math.min(1, k * 1.3);
        goldOrbCore.scale.setScalar(0.6 + g1 + mg * 1.6);
        goldHalo.material.opacity = 0.45 * mg * rel;
        goldHalo.scale.setScalar(8 + mg * 10 + Math.sin(t * 6) * 0.8);
        // cincin kejut emas saat kedua petir menyatu
        const rk = ea.t < QP.D ? -1 : (ea.t - QP.D) / 0.6;
        goldRing.visible = rk >= 0 && rk < 1;
        if (goldRing.visible) {
          goldRing.position.set(tipX, tipY, tipZ);
          goldRing.lookAt(cam.position);
          goldRing.scale.setScalar(0.5 + rk * 9);
          (goldRing.material as THREE.MeshBasicMaterial).opacity = (1 - rk) * 0.9;
        }
      }
      skyFlash.position.set(tipX, tipY + 6, tipZ);
      skyFlash.material.opacity =
        (Math.random() < 0.04 + ch * 0.06 ? 0.1 + ch * 0.1 : skyFlash.material.opacity * 0.8) *
        fadeA;
      // hantaman: kawah + gelombang kejut berlapis di tanah, topan spiral melilit BERKAS (antara ujung Ea dan tanah)
      shock.visible = shock2.visible = shock3.visible = flash.visible = struck;
      if (!struck) {
        helix.count = helixDark.count = 0;
        hideCrater();
      }
      if (struck) {
        drawCrater(gx, gz, u, t);
        for (let i = 0; i < HELIX; i++) {
          const ph = (i / HELIX + t * 0.7) % 1,
            f = 1 - ph,
            a = ph * TAU * 5 + t * 6 + (i % 2) * PI,
            rr = beamR(f) * 1.08 + 0.6;
          const yy = tipY * ph;
          const bxp = gx + (tipX - gx) * ph,
            bzp = gz + (tipZ - gz) * ph;
          o.position.set(bxp + Math.cos(a) * rr, yy, bzp + Math.sin(a) * rr);
          v.set(bxp + Math.cos(a + 0.4) * rr, yy + 1.2, bzp + Math.sin(a + 0.4) * rr);
          o.lookAt(v);
          const L = (2 + (i % 3)) * (1 - u) + 0.001,
            dark = i % 3 === 0;
          o.scale.set(0.9, 0.9, dark ? 0.0001 : L);
          o.updateMatrix();
          helix.setMatrixAt(i, o.matrix);
          o.scale.set(0.9, 0.9, dark ? L : 0.0001);
          o.updateMatrix();
          helixDark.setMatrixAt(i, o.matrix);
        }
        helix.count = helixDark.count = HELIX;
        helix.instanceMatrix.needsUpdate = helixDark.instanceMatrix.needsUpdate = true;
        (helix.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - u);
        (helixDark.material as THREE.MeshBasicMaterial).opacity = 0.45 * (1 - u);
        shock.position.set(gx, 2.5, gz);
        shock.scale.set(2 + u * 38, 1 + u * 2, 2 + u * 38);
        shockMat.opacity = (1 - u) * 0.6;
        shock2.position.set(gx, 0.15, gz);
        shock2.scale.setScalar(2 + u * 45);
        shock2Mat.opacity = (1 - u) * 0.55;
        const u2 = Math.min(1, u * 1.4);
        shock3.position.set(gx, 0.17, gz);
        shock3.scale.setScalar(1 + u2 * 30);
        shock3Mat.opacity = (1 - u2) * 0.8;
        flash.position.set(gx, 4, gz);
        flash.material.opacity = (1 - u) * (1 - u) * 0.75;
      }
    },
  };
}