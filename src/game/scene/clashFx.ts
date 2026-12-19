// REVISI GYM MODE — ADU KEKUATAN Gilgamesh vs Enkidu (ala Fate/strange Fake). Murni membaca g.practice.clash.
// REVISI v2: jumlah portal dikurangi drastis; Gate of Babylon TINGGI di langit (tidak menyentuh tanah, tidak sejajar punggung);
//  langit: pusaran AWAN berputar di atas keduanya + petir merah, hitam & emas; fase Enuma = berkas Ea seperti ulti Gilgamesh
//  vs ujung rantai emas RAKSASA Enkidu yang melesat KE ATAS dari portal emas raksasa; ledakan + kawah tanah megah.
//  Fase Gate: ribuan portal Gate of Babylon di langit di BELAKANG Gilgamesh vs ratusan portal Age of Babylon di tanah sekitar
//  Enkidu. Senjata dari dua sisi melesat (milik Enkidu melesat KE ATAS dulu baru berbelok), BERTABRAKAN di udara, lalu jatuh
//  dan MENANCAP di tanah tanpa aura. Fase Enuma: Ea full power (pusaran merah-hitam-emas) dari langit vs Enuma Elish Enkidu
//  (pusaran emas-giok) dari tanah, beradu di titik tengah, lalu LEDAKAN dahsyat seluas arena.
import * as THREE from "three";
import type { Game } from "../engine";
import { clashHeight, clashKnock } from "../engine";
import { ENKIDU } from "../rules";
import { glowSprite, mats } from "./builders";
import { treasureGeometries } from "./treasury";
import { createGobPortalSet } from "./gobPortal";
import { gateTexture, giantTipGeometry } from "./enkiduFx";
import { createLightningHD, funnelGeometry, vortexMaterial } from "./eaHD";

const TAU = Math.PI * 2;
const sm = (x: number) => {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
};
const add = (c: number, o = 0) =>
  new THREE.MeshBasicMaterial({
    color: c,
    transparent: true,
    opacity: o,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    side: THREE.DoubleSide,
  });

/** REVISI v20: posisi ujung & genggaman Ea Gilgamesh selama adu Enuma Elish (diisi entities.ts) — berkas keluar dari ujung Ea */
export const clashEa = { tx: 0, ty: 0, tz: 0, gx: 0, gy: 0, gz: 0, ok: false };
export function createClashFx() {
  const root = new THREE.Group();
  root.name = "clash-fx";
  root.visible = false;
  const C = ENKIDU.clash;
  const NG = C.portalsGil,
    NE = C.portalsEnk,
    NW = Math.ceil(C.rate * C.gate);
  const gob = createGobPortalSet(root, NG);
  // portal Enkidu: sigil giok-emas datar di tanah
  const eMat = new THREE.MeshBasicMaterial({
    map: gateTexture(),
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    side: THREE.DoubleSide,
  });
  const ePortals = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    eMat,
    NE,
  );
  ePortals.frustumCulled = false;
  ePortals.count = 0;
  ePortals.renderOrder = 3;
  root.add(ePortals);
  // REVISI v3: Age of Babylon di adu kekuatan memakai lingkar HIJAU GIOK seperti portal Enkidu biasa (pembeda dari Gate of Babylon)
  const eJade = new THREE.InstancedMesh(
    new THREE.RingGeometry(0.92, 1.35, 48).rotateX(-Math.PI / 2),
    add(0x2ee88a, 0.6),
    NE,
  );
  const eJadeIn = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.95, 0.05, 6, 48).rotateX(Math.PI / 2),
    add(0x7dffb8, 0.85),
    NE,
  );
  for (const m of [eJade, eJadeIn]) {
    m.frustumCulled = false;
    m.count = 0;
    m.renderOrder = 4;
    root.add(m);
  }
  // senjata harta: 4 bentuk, badan + halo (aura) emas (Gilgamesh) / giok (Enkidu)
  const TG = treasureGeometries(),
    WI = [0, 1, 2, 3].map((i) => i % TG.length);
  const CAP = 900;
  const wBody = WI.map((i) => {
    const m = new THREE.InstancedMesh(TG[i]!, mats().lit, CAP);
    m.frustumCulled = false;
    m.count = 0;
    root.add(m);
    return m;
  });
  // REVISI v3: aura emas/giok membungkus tiap senjata (persis senjata Gate of Babylon ulti), bukan sekadar badan polos
  const wAuraG = WI.map((i) => {
    const m = new THREE.InstancedMesh(TG[i]!, add(0xffc84a, 0.38), CAP);
    m.frustumCulled = false;
    m.count = 0;
    m.renderOrder = 6;
    root.add(m);
    return m;
  });
  const wAuraE = WI.map((i) => {
    const m = new THREE.InstancedMesh(TG[i]!, add(0x46f08e, 0.32), CAP);
    m.frustumCulled = false;
    m.count = 0;
    m.renderOrder = 6;
    root.add(m);
    return m;
  });
  const wN = WI.map(() => 0),
    aGN = WI.map(() => 0),
    aEN = WI.map(() => 0);
  const glowMap = (() => {
    const s = glowSprite(0xffffff, 1);
    const m = s.material.map;
    s.material.dispose();
    return m;
  })();
  const haloMat = (c: number, o: number) =>
    new THREE.MeshBasicMaterial({
      map: glowMap,
      color: c,
      transparent: true,
      opacity: o,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      side: THREE.DoubleSide,
    });
  const quad = new THREE.PlaneGeometry(1, 1);
  const mkH = (c: number, o: number, n: number) => {
    const m = new THREE.InstancedMesh(quad, haloMat(c, o), n);
    m.frustumCulled = false;
    m.count = 0;
    m.renderOrder = 7;
    root.add(m);
    return m;
  };
  const haloG = mkH(0xffd257, 0.65, 1500),
    haloE = mkH(0xb8ffd8, 0.5, 1500),
    spark = mkH(0xfff6d8, 0.95, 400);
  let nG = 0,
    nE = 0,
    nS = 0;
  // beam Enuma Elish
  const fGeo = funnelGeometry(0.45, 0.6, 64, 40);
  const eaMat = vortexMaterial({
    color: 0xff2a14,
    color2: 0xffd257,
    bands: 5,
    twist: 6,
    speed: 2.6,
    flow: 3,
    rim: 0.4,
    hard: 0.6,
    gain: 1.4,
  });
  const eaDark = vortexMaterial({
    color: 0x20000a,
    color2: 0x5a0010,
    bands: 3,
    twist: -4,
    speed: 1.8,
    flow: 2,
    rim: 0.3,
    dark: true,
  });
  const enMat = vortexMaterial({
    color: 0xffe08a,
    color2: 0xffb93a,
    bands: 6,
    twist: -7,
    speed: 2.8,
    flow: 3,
    rim: 0.4,
    hard: 0.6,
    gain: 1.4,
  });
  const eaBeam = new THREE.Mesh(fGeo, eaMat),
    eaBeam2 = new THREE.Mesh(fGeo, eaDark),
    enBeam = new THREE.Mesh(fGeo, enMat);
  const coreGeo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true)
    .rotateX(Math.PI / 2)
    .translate(0, 0, 0.5);
  const eaCore = new THREE.Mesh(coreGeo, add(0xfff0d0)),
    enCore = new THREE.Mesh(coreGeo, add(0xfff8c8));
  for (const m of [eaBeam, eaBeam2, enBeam, eaCore, enCore]) {
    m.frustumCulled = false;
    m.renderOrder = 8;
    root.add(m);
  }
  // REVISI v14: bola cahaya EMAS terang di ujung Ea (seperti ulti playable) + inti putih
  const eaOrbCore = glowSprite(0xfffbe8, 1, 0);
  root.add(eaOrbCore);
  const eaOrb = glowSprite(0xffcf4a, 1, 0),
    enOrb = glowSprite(0xffe08a, 1, 0),
    hitGlow = glowSprite(0xfff4d0, 1, 0),
    hitGlow2 = glowSprite(0xffb040, 1, 0);
  root.add(eaOrb, enOrb, hitGlow, hitGlow2);
  const enRing = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: eMat.map,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      side: THREE.DoubleSide,
    }),
  );
  root.add(enRing);
  // ledakan dahsyat
  const boomA = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), add(0xfff2c0)),
    boomB = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), add(0xff3010));
  const boomRing = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1, 96).rotateX(-Math.PI / 2),
      add(0xffe08a),
    ),
    boomRing2 = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 1, 96).rotateX(-Math.PI / 2),
      add(0xffb040),
    );
  for (const m of [boomA, boomB, boomRing, boomRing2]) {
    m.frustumCulled = false;
    m.renderOrder = 9;
    root.add(m);
  }
  const bolts = createLightningHD(48, 0xff2010, 0xfff0e8),
    boltsG = createLightningHD(32, 0xffc23a, 0xfffbe0);
  root.add(bolts.mesh, boltsG.mesh);
  // ---- langit: pusaran AWAN berputar di atas keduanya
  const NC = 44;
  const cDark = new THREE.SpriteMaterial({
    map: glowMap,
    color: 0x12030a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const cRed = new THREE.SpriteMaterial({
    map: glowMap,
    color: 0xff2410,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const cGold = new THREE.SpriteMaterial({
    map: glowMap,
    color: 0xffc23a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const sky = Array.from({ length: NC }, (_, i) => {
    const sp = new THREE.Sprite(i % 5 === 1 ? cRed : i % 5 === 3 ? cGold : cDark);
    sp.renderOrder = 1;
    root.add(sp);
    return sp;
  });
  const skyEye = glowSprite(0xff3a18, 1, 0),
    skyEye2 = glowSprite(0xffd257, 1, 0);
  root.add(skyEye, skyEye2);
  const boltsK = createLightningHD(36, 0x52000a, 0x040001),
    boltsY = createLightningHD(36, 0xffb52a, 0xfffbe6);
  (boltsK.mesh.material as THREE.ShaderMaterial).blending = THREE.NormalBlending;
  boltsK.mesh.renderOrder = 12;
  root.add(boltsK.mesh, boltsY.mesh);
  let skyBoltT = 0;
  // ---- berkas Ea seperti ulti Gilgamesh (4 lapis: hitam, merah, jingga, inti putih)
  const qDefs = [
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
  ];
  // REVISI v14: berkas Ea aduan = berkas Ultimate Ea Gilgamesh PLAYABLE (lapisan, lebar & corong yang sama persis)
  const qLayers = qDefs.map((d, i) => {
    const me = new THREE.Mesh(funnelGeometry(d.r0, d.pw), d.m);
    me.frustumCulled = false;
    me.renderOrder = 8 + i;
    me.visible = false;
    root.add(me);
    return { me, ...d };
  });
  // ---- Enuma Elish Enkidu: ujung rantai emas RAKSASA naik dari portal raksasa, ekor rantai menjuntai ke portal
  const giantMat = new THREE.MeshToonMaterial({
    vertexColors: true,
    gradientMap: mats().grad,
    emissive: 0x6a4608,
  });
  const giant = new THREE.Mesh(giantTipGeometry(), giantMat),
    giantGlow = new THREE.Mesh(giantTipGeometry(), add(0xffe9a0, 0));
  for (const m of [giant, giantGlow]) {
    m.frustumCulled = false;
    m.visible = false;
    root.add(m);
  }
  const eaPortal = glowSprite(0xffd870, 1, 0),
    eaPortalR = glowSprite(0xff3a1a, 1, 0);
  root.add(eaPortal, eaPortalR);
  const giantHalo = glowSprite(0xffe08a, 1, 0);
  root.add(giantHalo);
  const mergeGlow = glowSprite(0xffe7a0, 1, 0);
  root.add(mergeGlow);
  const LINKS = 2400,
    linkGeo = new THREE.TorusGeometry(0.16, 0.045, 6, 12);
  const links = new THREE.InstancedMesh(
    linkGeo,
    new THREE.MeshToonMaterial({ color: 0xf2dfa0, emissive: 0x5a3a08, gradientMap: mats().grad }),
    LINKS,
  );
  const linksGlow = new THREE.InstancedMesh(linkGeo, add(0xffcf4a, 0.3), LINKS);
  for (const m of [links, linksGlow]) {
    m.frustumCulled = false;
    m.count = 0;
    root.add(m);
  }
  let nL = 0,
    lp = 0;
  const lq = new THREE.Quaternion(),
    lUp = new THREE.Vector3(0, 1, 0),
    lDir = new THREE.Vector3(),
    lo = new THREE.Object3D();
  const chainLine = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    sc: number,
  ) => {
    lDir.set(x2 - x1, y2 - y1, z2 - z1);
    const L = lDir.length();
    if (L < 0.01) return;
    lDir.divideScalar(L);
    lq.setFromUnitVectors(lUp, lDir);
    const n = Math.min(200, Math.max(1, Math.round(L / (0.3 * sc))));
    for (let i = 0; i < n && nL < LINKS; i++) {
      const u = (i + 0.5) / n;
      lo.position.set(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, z1 + (z2 - z1) * u);
      lo.quaternion.copy(lq);
      lo.rotateY(lp++ % 2 ? Math.PI / 2 : 0);
      lo.scale.set(sc * 0.7, sc * 1.2, sc);
      lo.updateMatrix();
      links.setMatrixAt(nL, lo.matrix);
      lo.scale.set(sc * 0.78, sc * 1.3, sc * 1.08);
      lo.updateMatrix();
      linksGlow.setMatrixAt(nL, lo.matrix);
      nL++;
    }
  };
  const bigPortal = new THREE.Mesh(
    new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: eMat.map,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      side: THREE.DoubleSide,
    }),
  );
  bigPortal.renderOrder = 3;
  root.add(bigPortal);
  const bigJade = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.3, 96).rotateX(-Math.PI / 2), add(0x2ee88a, 0));
  bigJade.renderOrder = 4;
  root.add(bigJade);
  // ---- kawah & efek tanah ledakan
  const craterTex = (() => {
    const S = 512,
      c = S / 2,
      cv = document.createElement("canvas");
    cv.width = cv.height = S;
    const x = cv.getContext("2d")!;
    const gr = x.createRadialGradient(c, c, 0, c, c, c);
    gr.addColorStop(0, "rgba(20,8,4,0.95)");
    gr.addColorStop(0.55, "rgba(40,20,10,0.75)");
    gr.addColorStop(0.85, "rgba(70,45,25,0.35)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, S, S);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const crackTex = (() => {
    const S = 512,
      c = S / 2,
      cv = document.createElement("canvas");
    cv.width = cv.height = S;
    const x = cv.getContext("2d")!;
    x.lineCap = "round";
    let sd = 5;
    const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 26; k++) {
      let a = (k / 26) * TAU + r() * 0.2,
        px = c + Math.cos(a) * 30,
        py = c + Math.sin(a) * 30;
      x.strokeStyle = k % 3 ? "rgba(255,150,60,0.95)" : "rgba(255,230,140,0.95)";
      x.lineWidth = 5;
      x.beginPath();
      x.moveTo(px, py);
      for (let j = 0; j < 9; j++) {
        a += (r() - 0.5) * 0.5;
        const st = 12 + r() * 16;
        px += Math.cos(a) * st;
        py += Math.sin(a) * st;
        x.lineTo(px, py);
        x.lineWidth = Math.max(1, 5 - j * 0.5);
      }
      x.stroke();
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const crater = new THREE.Mesh(
    new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: craterTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    }),
  );
  const cracks = new THREE.Mesh(
    new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: crackTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  crater.renderOrder = 2;
  cracks.renderOrder = 3;
  root.add(crater, cracks);
  const dustMat = new THREE.SpriteMaterial({
    map: glowMap,
    color: 0x9a7048,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const ND = 40,
    dustS = Array.from({ length: ND }, () => {
      const sp = new THREE.Sprite(dustMat);
      sp.visible = false;
      root.add(sp);
      return sp;
    });
  const NR = 60,
    rocks = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.6, 0),
      new THREE.MeshLambertMaterial({ color: 0x6b5238 }),
      NR,
    );
  rocks.frustumCulled = false;
  rocks.count = 0;
  root.add(rocks);
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1.4, 1, 32, 1, true).translate(0, 0.5, 0),
    add(0xfff0c8),
  );
  pillar.frustumCulled = false;
  root.add(pillar);
  const flash = glowSprite(0xfff4d8, 1, 0);
  root.add(flash);
  // REVISI v21 LEDAKAN MEGAH: bola api bergulung & awan jamur, 3 gelombang kejut udara, kilatan susulan, kubah energi
  const fireMat = new THREE.SpriteMaterial({ map: glowMap, color: 0xff7a2a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const fireGold = new THREE.SpriteMaterial({ map: glowMap, color: 0xffd870, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const smokeMat = new THREE.SpriteMaterial({ map: glowMap, color: 0x2a1a12, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const NF = 30,
    fireS = Array.from({ length: NF }, (_, i) => {
      const sp = new THREE.Sprite(i % 3 === 0 ? smokeMat : i % 3 === 1 ? fireMat : fireGold);
      sp.visible = false;
      sp.renderOrder = i % 3 === 0 ? 4 : 8;
      root.add(sp);
      return sp;
    });
  const airShock = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 128), add(i === 1 ? 0xffd27a : 0xfff4e0));
    m.visible = false;
    root.add(m);
    return m;
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), add(0xffb040));
  dome.visible = false;
  root.add(dome);
  const subFlash = Array.from({ length: 6 }, (_, i) => {
    const sp = glowSprite(i % 2 ? 0xffe0a0 : 0xff6a2a, 1, 0);
    root.add(sp);
    return sp;
  });
  const o = new THREE.Object3D(),
    camQ = new THREE.Quaternion(),
    dir = new THREE.Vector3(),
    fwd = new THREE.Vector3(0, 0, 1),
    q = new THREE.Quaternion();
  const G = new THREE.Vector3(),
    E = new THREE.Vector3(),
    X = new THREE.Vector3(),
    tip = new THREE.Vector3();
  let seed = 0;
  const h = (i: number, k: number) => {
    const v = Math.sin(i * 12.9898 + k * 78.233 + seed * 0.001) * 43758.5453;
    return v - Math.floor(v);
  };
  const halo = (m: THREE.InstancedMesh, n: number, x: number, y: number, z: number, s: number) => {
    if (n >= m.instanceMatrix.count) return n;
    o.position.set(x, y, z);
    o.quaternion.copy(camQ);
    o.scale.setScalar(s);
    o.updateMatrix();
    m.setMatrixAt(n, o.matrix);
    return n + 1;
  };
  const weapon = (
    v: number,
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    sc: number,
    aura = 0,
  ) => {
    const k = v % WI.length,
      n = wN[k]!;
    if (n >= CAP) return;
    dir.set(dx, dy, dz);
    if (dir.lengthSq() < 1e-6) dir.set(0, -1, 0);
    dir.normalize();
    q.setFromUnitVectors(fwd, dir);
    o.position.set(x, y, z);
    o.quaternion.copy(q);
    o.scale.setScalar(sc);
    o.updateMatrix();
    wBody[k]!.setMatrixAt(n, o.matrix);
    wN[k] = n + 1;
    if (aura) {
      const A = aura > 0 ? wAuraG : wAuraE,
        AN = aura > 0 ? aGN : aEN,
        an = AN[k]!;
      if (an < CAP) {
        o.scale.set(sc * 1.4, sc * 1.4, sc * 1.12);
        o.updateMatrix();
        A[k]!.setMatrixAt(an, o.matrix);
        AN[k] = an + 1;
      }
    }
  };
  let boltT = 0,
    boomLatch = false,
    headInit = false,
    dirInit = false,
    pierceLatch = false,
    eaBoltT = 0;
  const headS = new THREE.Vector3(),
    dirS = new THREE.Vector3(0, 1, 0),
    tanS = new THREE.Vector3(),
    pierceP = new THREE.Vector3(),
    pierceD = new THREE.Vector3(),
    mergeS = new THREE.Vector3(),
    aimS = new THREE.Vector3(),
    v0 = new THREE.Vector3(),
    v1 = new THREE.Vector3();
  const BC = new THREE.Vector3();
  return {
    root,
    update(g: Game, t: number, dt: number, cam: THREE.Camera) {
      const c = g.practice?.clash;
      if (!c || c.ph === 0) {
        if (root.visible) {
          bolts.clear();
          boltsG.clear();
          boltsK.clear();
          boltsY.clear();
        }
        root.visible = false;
        return;
      }
      root.visible = true;
      cam.getWorldQuaternion(camQ);
      seed = c.seed;
      const gy = clashHeight(c);
      const lx = c.ex - c.gx,
        lz = c.ez - c.gz,
        ll = Math.hypot(lx, lz) || 1,
        ux = lx / ll,
        uz = lz / ll,
        sx = -uz,
        sz = ux;
      // REVISI v3: pihak yang kalah terpental (Gilgamesh mundur di langit / Enkidu terlempar ke belakang)
      const kn = clashKnock(c);
      G.set(c.gx - ux * kn.gb, gy + 1.5, c.gz - uz * kn.gb);
      E.set(c.ex + ux * kn.ge, kn.ey, c.ez + uz * kn.ge);
      const win = c.win ?? 0,
        P5 = C.pierce,
        w5 = c.ph === 5 ? sm(c.t / P5) : 0;
      for (let i = 0; i < wN.length; i++) wN[i] = aGN[i] = aEN[i] = 0;
      nG = nE = nS = 0;
      // ---------------- FASE GATE vs AGE ----------------
      // REVISI v14: fase 6 = hasil adu Gate vs Age — senjata pemenang membanjiri pihak yang kalah, portal yang kalah padam dulu
      const ph6 = c.ph === 6,
        gT = c.ph === 1 ? c.t - C.rise * 0.5 : ph6 ? C.rise * 0.5 + C.gate + 0.6 + c.t : c.ph >= 2 ? 99 : -1;
      const close6 = ph6 ? 1 - sm((c.t - C.gobRes + 1.0) / 0.9) : 1;
      const gateOpen =
        c.ph === 1
          ? sm((c.t - C.rise * 0.3) / 1)
          : c.ph === 2
            ? 1 - sm(c.t / 0.8)
            : ph6
              ? (win < 0 ? 1 - sm((c.t - C.gobHit) / 0.5) : close6)
              : 0;
      const ageOpen = ph6 ? (win > 0 ? 1 - sm((c.t - C.gobHit) / 0.5) : close6) : gateOpen;
      gob.begin();
      if (gateOpen > 0.01) {
        for (let i = 0; i < NG; i++) {
          const a = h(i, 1),
            b = h(i, 2),
            stg = sm(gateOpen * 1.6 - h(i, 3) * 0.6);
          if (stg <= 0.01) continue;
          // REVISI: portal TINGGI di langit di atas-belakang Gilgamesh (tidak menyentuh tanah, tidak sejajar punggung)
          const side = (a - 0.5) * C.gilSpan * 2,
            up = C.height + C.gilUp + b * C.gilSpan,
            back = 4 + h(i, 4) * 12 + Math.abs(side) * 0.1;
          o.position.set(G.x - ux * back + sx * side, up, G.z - uz * back + sz * side);
          o.lookAt(E.x + sx * side * 0.3, 14, E.z + sz * side * 0.3);
          gob.add(o, (0.9 + h(i, 5) * 0.7) * stg, t, i);
        }
      }
      gob.end();
      // portal Enkidu di tanah
      let ne = 0;
      const eOpen = ageOpen;
      if (eOpen > 0.01) {
        for (let i = 0; i < NE; i++) {
          const a = h(i, 7) * TAU,
            r = 3 + Math.sqrt(h(i, 8)) * 22,
            stg = sm(eOpen * 1.6 - h(i, 9) * 0.6);
          if (stg <= 0.01) continue;
          const cx = E.x - ux * 6,
            cz = E.z - uz * 6;
          o.position.set(cx + Math.cos(a) * r, 0.06 + (i % 5) * 0.002, cz + Math.sin(a) * r * 0.8);
          o.quaternion.identity();
          o.rotateY(t * (i % 2 ? 1.2 : -1.2) + i);
          o.scale.setScalar((1.2 + h(i, 10) * 0.8) * stg);
          o.updateMatrix();
          ePortals.setMatrixAt(ne, o.matrix);
          o.position.y += 0.01;
          o.updateMatrix();
          eJade.setMatrixAt(ne, o.matrix);
          o.rotateY(-t * 2);
          o.scale.multiplyScalar(1 + Math.sin(t * 4 + i) * 0.03);
          o.updateMatrix();
          eJadeIn.setMatrixAt(ne, o.matrix);
          ne++;
        }
      }
      ePortals.count = eJade.count = eJadeIn.count = ne;
      ePortals.instanceMatrix.needsUpdate = eJade.instanceMatrix.needsUpdate = eJadeIn.instanceMatrix.needsUpdate = true;
      (eJade.material as THREE.MeshBasicMaterial).opacity = 0.55 * eOpen;
      (eJadeIn.material as THREE.MeshBasicMaterial).opacity = 0.8 * eOpen;
      eMat.opacity = 0.9;
      // senjata beradu
      if (gT > -0.5) {
        const fly = C.fly,
          fall = 0.3,
          // REVISI v21: senjata langsung lebur setelah beradu — tidak ada sisa senjata di tanah
          linger = 0;
        // titik tabrakan bergeser jelas mengikuti tarik-ulur; fase 6 → terdorong sampai ke pihak yang kalah
        // REVISI v20: arah DIPERBAIKI — pihak yang unggul MENDORONG titik tabrakan ke arah lawan (bal > 0 = Gilgamesh unggul)
        const mid0 = Math.max(0.1, Math.min(0.9, 0.5 + (c.bal ?? 0) * C.shift * 1.35)),
          mid = ph6 ? mid0 + ((win > 0 ? 0.96 : 0.04) - mid0) * sm(c.t / C.gobHit) : mid0,
          mx = G.x + (E.x - G.x) * mid,
          mz = G.z + (E.z - G.z) * mid;
        for (let i = 0; i < NW; i++) {
          const ts = i / C.rate,
            lt = gT - ts;
          if (lt < 0) break;
          const tEnd = fly + fall;
          if (lt > tEnd + linger) continue;
          // titik tabrakan
          const cxp = mx + sx * (h(i, 11) - 0.5) * 44 + ux * (h(i, 12) - 0.5) * 10,
            cyp = 18 + h(i, 13) * 24, // REVISI v21: titik beradu lebih TINGGI (mendekati Gilgamesh di langit)
            czp = mz + sz * (h(i, 11) - 0.5) * 44 + uz * (h(i, 12) - 0.5) * 10;
          const gi = Math.floor(h(i, 14) * NG),
            ei = Math.floor(h(i, 15) * NE);
          // asal Gilgamesh (portal langit)
          const ga = h(gi, 1),
            gb = h(gi, 2),
            gside = (ga - 0.5) * C.gilSpan * 2,
            gback = 4 + h(gi, 4) * 12 + Math.abs(gside) * 0.1;
          const g0x = G.x - ux * gback + sx * gside,
            g0y = C.height + C.gilUp + gb * C.gilSpan,
            g0z = G.z - uz * gback + sz * gside;
          // asal Enkidu (portal tanah) → melesat ke atas dulu
          const ea2 = h(ei, 7) * TAU,
            er = 3 + Math.sqrt(h(ei, 8)) * 22,
            ecx = E.x - ux * 6,
            ecz = E.z - uz * 6;
          const e0x = ecx + Math.cos(ea2) * er,
            e0z = ecz + Math.sin(ea2) * er * 0.8,
            rh = 5 + h(i, 16) * 7;
          const v = i % WI.length;
          if (lt < fly) {
            const u = lt / fly,
              ue = u * u * (3 - 2 * u) * 0.3 + u * 0.7;
            // Gilgamesh: lurus dari portal
            const x1 = g0x + (cxp - g0x) * ue,
              y1 = g0y + (cyp - g0y) * ue,
              z1 = g0z + (czp - g0z) * ue;
            weapon(v, x1, y1, z1, cxp - g0x, cyp - g0y, czp - g0z, 2.3, 1);
            nG = halo(haloG, nG, x1, y1, z1, 3.8);
            // jejak cahaya emas di belakang senjata (seperti tembakan Gate of Babylon ulti)
            for (let tr = 1; tr <= 2; tr++) {
              const ut = Math.max(0, ue - tr * 0.07);
              nG = halo(haloG, nG, g0x + (cxp - g0x) * ut, g0y + (cyp - g0y) * ut, g0z + (czp - g0z) * ut, 3.2 - tr * 0.9);
            }
            // REVISI v21 Enkidu: senjata KELUAR TEGAK dari portal tanahnya (muncul dari dalam portal), melesat TINGGI ke atas,
            // baru melengkung ke titik beradu — kurva kubik: pangkal & kendali pertama tepat di atas portal
            const u3 = u,
              a3 = (1 - u3) ** 3,
              b3 = 3 * (1 - u3) ** 2 * u3,
              c3 = 3 * (1 - u3) * u3 * u3,
              d3 = u3 ** 3;
            const k1y = cyp * 0.85 + rh,
              k2x = cxp + (e0x - cxp) * 0.15,
              k2y = cyp + rh * 0.9,
              k2z = czp + (e0z - czp) * 0.15;
            const x2 = a3 * e0x + b3 * e0x + c3 * k2x + d3 * cxp,
              y2 = a3 * -0.6 + b3 * k1y + c3 * k2y + d3 * cyp,
              z2 = a3 * e0z + b3 * e0z + c3 * k2z + d3 * czp;
            const dx2 = 3 * (1 - u3) ** 2 * 0 + 6 * (1 - u3) * u3 * (k2x - e0x) + 3 * u3 * u3 * (cxp - k2x),
              dy2 = 3 * (1 - u3) ** 2 * (k1y + 0.6) + 6 * (1 - u3) * u3 * (k2y - k1y) + 3 * u3 * u3 * (cyp - k2y),
              dz2 = 6 * (1 - u3) * u3 * (k2z - e0z) + 3 * u3 * u3 * (czp - k2z);
            const em = sm(u3 / 0.12);
            weapon(v + 1, x2, y2, z2, dx2, dy2, dz2, 2 * (0.35 + 0.65 * em), -1);
            if (u3 < 0.18) nE = halo(haloE, nE, e0x, 0.4, e0z, (1 - u3 / 0.18) * 4.5);
            nE = halo(haloE, nE, x2, y2, z2, 3.2);
          } else {
            // REVISI v21: setelah beradu senjata LANGSUNG pecah jadi percikan cahaya & HILANG (tidak jatuh ke tanah)
            const lf = lt - fly,
              k = 1 - lf / 0.3;
            if (k > 0) {
              nS = halo(spark, nS, cxp, cyp, czp, k * 8 + 1.5);
              for (let s = 0; s < 3; s++) {
                const a = h(i, 17 + s) * TAU,
                  rr = (1 - k) * (3 + h(i, 20 + s) * 3);
                const px = cxp + Math.cos(a) * rr * sx + ux * Math.sin(a) * rr * 0.4,
                  py = cyp + Math.sin(a * 1.7) * rr * 0.7,
                  pz = czp + Math.cos(a) * rr * sz + uz * Math.sin(a) * rr * 0.4;
                if ((i + s) % 2) nG = halo(haloG, nG, px, py, pz, 2.2 * k);
                else nE = halo(haloE, nE, px, py, pz, 2.2 * k);
              }
            }
          }
        }
        // REVISI v20 MEGAH: dinding cahaya di garis tabrakan — sisi pemenang lebih terang & condong ke lawan
        if ((c.ph === 1 && c.t > C.rise) || (ph6 && c.t < C.gobHit + 0.4)) {
          const bal = ph6 ? win : c.bal ?? 0,
            wk = c.ph === 1 ? sm((c.t - C.rise) / 0.8) : 1 - sm((c.t - C.gobHit) / 0.4);
          for (let k = 0; k < 9; k++) {
            const off = (k / 8 - 0.5) * 48,
              yy = 12 + ((k * 5) % 9) * 2.2,
              pul = 0.8 + Math.sin(t * 11 + k * 1.7) * 0.2;
            nS = halo(spark, nS, mx + sx * off, yy, mz + sz * off, (7 + Math.abs(bal) * 4) * pul * wk);
            nG = halo(haloG, nG, mx + sx * off - ux * 2.5, yy, mz + sz * off - uz * 2.5, (10 + Math.max(0, bal) * 10) * pul * wk);
            nE = halo(haloE, nE, mx + sx * off + ux * 2.5, yy, mz + sz * off + uz * 2.5, (9 + Math.max(0, -bal) * 10) * pul * wk);
          }
        }
        boltT -= dt;
        if (c.ph === 1 && c.t > C.rise && boltT <= 0) {
          boltT = 0.04;
          const a = Math.random();
          const x0 = mx + sx * (a - 0.5) * 60,
            z0 = mz + sz * (a - 0.5) * 60,
            y0 = 8 + Math.random() * 16;
          (Math.random() < 0.5 ? bolts : boltsG).strike(
            x0,
            y0,
            z0,
            x0 + (Math.random() - 0.5) * 8,
            y0 + (Math.random() - 0.5) * 8,
            z0 + (Math.random() - 0.5) * 8,
            0.35,
            0.12,
            2,
            0.2,
          );
        }
      }
      for (let i = 0; i < wN.length; i++) {
        wBody[i]!.count = wN[i]!;
        wBody[i]!.instanceMatrix.needsUpdate = true;
        wAuraG[i]!.count = aGN[i]!;
        wAuraG[i]!.instanceMatrix.needsUpdate = true;
        wAuraE[i]!.count = aEN[i]!;
        wAuraE[i]!.instanceMatrix.needsUpdate = true;
      }
      const auraPulse = 0.32 + Math.sin(t * 9) * 0.08;
      for (const m of wAuraG) (m.material as THREE.MeshBasicMaterial).opacity = auraPulse;
      for (const m of wAuraE) (m.material as THREE.MeshBasicMaterial).opacity = auraPulse * 0.85;
      for (const [m, n] of [
        [haloG, nG],
        [haloE, nE],
        [spark, nS],
      ] as const) {
        m.count = n;
        m.instanceMatrix.needsUpdate = true;
      }
      // ---------------- FASE ENUMA ELISH vs ENUMA ELISH ----------------
      const charge =
        c.ph === 3 ? sm(c.t / C.charge) : c.ph === 4 ? 1 : c.ph === 5 ? 1 - sm(c.t / 0.5) : 0;
      // REVISI v3: pemenang tetap menembak sampai menembus pihak yang kalah; yang kalah padam lebih dulu
      const push =
        c.ph === 4 ? sm(c.t / 0.5) : c.ph === 5 ? (win > 0 ? 1 - sm((c.t - 1.1) / 0.5) : 1 - sm(c.t / 0.35)) : 0;
      const enPush =
        c.ph === 4 ? sm(c.t / 0.5) : c.ph === 5 ? (win < 0 ? 1 - sm((c.t - 1.3) / 0.5) : 1 - sm(c.t / 0.35)) : 0;
      if (clashEa.ok && c.ph >= 3 && c.ph <= 5) tip.set(clashEa.tx, clashEa.ty, clashEa.tz);
      else tip.set(G.x + ux * 2.5, G.y + 1, G.z + uz * 2.5);
      // REVISI v20: portal emas-merah kecil di genggaman — Ea keluar dari sini (fase 3 awal)
      {
        const pk = 0; // REVISI v21: fase mengisi memakai portal & Ea dari ulti PLAYABLE (gilEaFx) — portal lama dimatikan
        eaPortal.visible = eaPortalR.visible = pk > 0.01;
        if (pk > 0.01) {
          const px = clashEa.ok ? clashEa.gx : tip.x,
            py = clashEa.ok ? clashEa.gy : tip.y,
            pz = clashEa.ok ? clashEa.gz : tip.z;
          eaPortal.position.set(px, py, pz);
          eaPortal.scale.setScalar(3.2 * pk * (1 + Math.sin(t * 14) * 0.08));
          eaPortal.material.opacity = 0.85 * pk;
          eaPortalR.position.set(px, py, pz);
          eaPortalR.scale.setScalar(5.5 * pk);
          eaPortalR.material.opacity = 0.5 * pk;
        }
      }
      // REVISI v21: bola cahaya di ujung Ea hanya saat beradu (saat mengisi, pucuk Ea = efek ulti playable)
      const gCh = c.ph === 3 ? 0 : charge;
      eaOrb.position.copy(tip);
      eaOrb.scale.setScalar(4 + gCh * 9 + Math.sin(t * 30) * 0.6);
      eaOrb.material.opacity = gCh * 0.6;
      eaOrbCore.position.copy(tip);
      eaOrbCore.scale.setScalar(1.5 + gCh * 5 + Math.sin(t * 40) * 0.4);
      eaOrbCore.material.opacity = gCh * 0.95;
      enOrb.position.set(E.x, 1.5, E.z);
      enOrb.scale.setScalar(5 + charge * 16);
      enOrb.material.opacity = charge * 0.8;
      enRing.position.set(E.x, 0.08, E.z);
      enRing.rotation.y = t * 1.5;
      enRing.scale.setScalar(4 + charge * 14);
      (enRing.material as THREE.MeshBasicMaterial).opacity = charge * 0.9;
      // REVISI: titik tabrakan TEPAT DI TENGAH (Gilgamesh ↔ Enkidu), hanya bergeser sedikit mengikuti tarik-ulur + getaran
      const share =
        0.5 + (c.bal ?? 0) * C.shift + (c.ph === 4 ? Math.sin(t * 5.3) * 0.012 + Math.sin(t * 11.7) * 0.006 : 0);
      X.set(
        tip.x + (E.x - tip.x) * share,
        tip.y + (1.5 - tip.y) * share,
        tip.z + (E.z - tip.z) * share,
      );
      // fase ledakan: titik tabrakan melaju menembus pihak yang kalah (Ea → Enkidu, rantai raksasa → Gilgamesh di langit)
      if (w5 > 0) {
        if (win < 0) X.lerp(G, w5);
        else X.set(X.x + (E.x - X.x) * w5, X.y + (E.y + 1.5 - X.y) * w5, X.z + (E.z - X.z) * w5);
      }
      const showBeam = enPush > 0.01;
      eaBeam.visible = eaBeam2.visible = eaCore.visible = false;
      enBeam.visible = enCore.visible = showBeam;
      // REVISI v3: langit dinaikkan mengikuti Gilgamesh yang terbang lebih tinggi
      const SKY = 74 + (C.height - 24) * 1.4;
      // ---- LANGIT: pusaran awan berputar di atas keduanya + petir merah, hitam & emas
      const M = (G.x + E.x) / 2,
        Mz = (G.z + E.z) / 2,
        skyK =
          c.ph === 1
            ? sm(c.t / 1.2) * 0.75
            : c.ph === 2
              ? 0.75
              : c.ph === 5
                ? 1 - sm((c.t - 1.2) / 1.2)
                : 1;
      cDark.opacity = 0.85 * skyK;
      cRed.opacity = (0.28 + Math.sin(t * 7) * 0.06) * skyK;
      cGold.opacity = (0.2 + Math.sin(t * 5 + 1) * 0.05) * skyK;
      sky.forEach((sp, i) => {
        sp.visible = skyK > 0.01;
        if (!sp.visible) return;
        const a = (i / NC) * TAU * 3 + t * (0.18 + (i % 4) * 0.03),
          r = 12 + ((i * 37) % 60);
        sp.position.set(
          M + Math.cos(a) * r,
          SKY + ((i * 7) % 9) * 1.5 + r * 0.08,
          Mz + Math.sin(a) * r,
        );
        sp.scale.setScalar(20 + ((i * 13) % 16));
      });
      skyEye.position.set(M, SKY + 4, Mz);
      skyEye.scale.setScalar(30 + Math.sin(t * 6) * 3);
      skyEye.material.opacity = 0.35 * skyK * (c.ph >= 3 ? 1.4 : 1);
      skyEye2.position.set(M, SKY + 5, Mz);
      skyEye2.scale.setScalar(14 + Math.sin(t * 9) * 2);
      skyEye2.material.opacity = 0.25 * skyK;
      skyBoltT -= dt;
      while (skyK > 0.3 && skyBoltT <= 0) {
        skyBoltT += (c.ph >= 3 ? 0.05 : 0.11) + Math.random() * 0.08;
        const a0 = Math.random() * TAU,
          r0 = 10 + Math.random() * 55,
          a1 = a0 + (Math.random() - 0.5) * 1.4,
          r1 = 10 + Math.random() * 55,
          k = Math.random();
        const L = k < 0.38 ? bolts : k < 0.7 ? boltsK : boltsY;
        if (Math.random() < 0.3)
          L.strike(
            M + Math.cos(a0) * r0,
            SKY + 2,
            Mz + Math.sin(a0) * r0,
            M + Math.cos(a0) * r0 * 0.9 + (Math.random() - 0.5) * 8,
            0.2,
            Mz + Math.sin(a0) * r0 * 0.9 + (Math.random() - 0.5) * 8,
            0.9,
            0.3,
            3,
            0.18,
          );
        else
          L.strike(
            M + Math.cos(a0) * r0,
            SKY + Math.random() * 8,
            Mz + Math.sin(a0) * r0,
            M + Math.cos(a1) * r1,
            SKY - 2 + Math.random() * 10,
            Mz + Math.sin(a1) * r1,
            0.7,
            0.22,
            2,
            0.16,
          );
      }
      // ---- Gilgamesh: berkas Ea seperti ultinya (4 lapis pusaran)
      // REVISI v20: berkas pendek baru muncul saat Ea SUDAH diturunkan membidik (bukan saat Ea masih menunjuk langit)
      const qOn = c.ph === 3 ? 0 : push;
      qLayers.forEach((l, i) => {
        l.me.visible = qOn > 0.01;
        if (!l.me.visible) return;
        const Lg = Math.max(1, tip.distanceTo(X) * (c.ph === 3 ? 0.25 : 1)),
          Rg = l.w * Math.max(0.25, qOn) * (1 + Math.sin(t * 24 + i) * 0.03);
        l.me.position.copy(tip);
        l.me.lookAt(X);
        l.me.rotateZ(t * (i % 2 ? -3 : 4));
        l.me.scale.set(Rg, Rg, Lg);
        l.m.uniforms.uTime.value = t;
        l.m.uniforms.uOp.value = l.op * qOn * (i === 1 ? 0.88 + Math.sin(t * 30) * 0.12 : 1);
      });
      // REVISI v14 (grafik ulti playable): 2 petir EMAS dari langit menyambar & menyatu di ujung Ea saat mengisi,
      // lalu petir merah & hitam merayap di sepanjang berkas Ea saat beradu
      eaBoltT -= dt;
      // REVISI v21: petir pengisian Ea kini dari ulti playable (gilEaFx)
      if (c.ph === 4 && push > 0.2 && eaBoltT <= 0) {
        eaBoltT = 0.03 + Math.random() * 0.03;
        const f0 = Math.random() * 0.8,
          f1 = Math.min(1, f0 + 0.1 + Math.random() * 0.2),
          a0 = Math.random() * TAU,
          lx2 = X.x - tip.x,
          ly2 = X.y - tip.y,
          lz2 = X.z - tip.z,
          rr0 = 7.5 * (0.08 + 0.92 * Math.pow(f0, 0.85)) * 0.6,
          rr1 = 7.5 * (0.08 + 0.92 * Math.pow(f1, 0.85)) * 0.6;
        (Math.random() < 0.55 ? bolts : boltsK).strike(
          tip.x + lx2 * f0 + Math.cos(a0) * rr0,
          tip.y + ly2 * f0 + Math.sin(a0) * rr0,
          tip.z + lz2 * f0,
          tip.x + lx2 * f1 + Math.cos(a0 + 1.2) * rr1,
          tip.y + ly2 * f1 + Math.sin(a0 + 1.2) * rr1,
          tip.z + lz2 * f1,
          0.55,
          0.14,
          2,
          0.16,
        );
      }
      // ---- Enkidu: ujung rantai emas RAKSASA melesat KE ATAS dari portal raksasa, ekor rantai menjuntai ke portal
      const gOn =
        c.ph === 3
          ? sm(c.t / C.charge)
          : c.ph === 4
            ? 1
            : c.ph === 5
              ? win < 0
                ? 1 - sm((c.t - P5 - 2.6) / 0.6)
                : 1 - sm(c.t / 0.45)
              : 0;
      // REVISI v14: setelah menusuk, rantai TETAP di langit — ujung tombak padam dulu, lalu rantai memudar dari ujung
      // ke bawah sampai portal, baru portal menutup
      const holdT = c.ph === 5 && win < 0 ? c.t - P5 : -1,
        tipFade = holdT < 0 ? 1 : 1 - sm((holdT - 0.5) / 0.45),
        chainFrac = holdT < 0 ? 1 : 1 - sm((holdT - 0.75) / 1.8);
      bigPortal.visible = gOn > 0.01 || charge > 0.01;
      bigPortal.position.set(E.x, 0.1, E.z);
      bigPortal.rotation.y = t * 0.8;
      bigPortal.scale.setScalar(4 + Math.max(gOn, charge) * 14);
      (bigPortal.material as THREE.MeshBasicMaterial).opacity = 0.95 * Math.max(gOn, charge);
      bigJade.visible = bigPortal.visible;
      bigJade.position.set(E.x, 0.12, E.z);
      bigJade.rotation.y = -t * 0.5;
      bigJade.scale.setScalar((4 + Math.max(gOn, charge) * 14) * 1.02);
      (bigJade.material as THREE.MeshBasicMaterial).opacity = 0.6 * Math.max(gOn, charge);
      nL = 0;
      if (c.ph < 3) headInit = false;
      if (gOn > 0.01) {
        const MS = 9;
        // REVISI v20 ENUMA ELISH (adu): (1) rantai-rantai KECIL keluar dari portal, berpilin naik & bertemu di TITIK MENYATU
        // (2) dari titik itu tumbuh SATU rantai raksasa (mata rantai seukuran kerah ujung tombak) (3) kepala naik lalu condong
        // ke Gilgamesh. Badan = kurva kubik yang tangennya di kepala = ARAH UJUNG TOMBAK → ujung tidak bengkok lagi.
        const cT = c.ph === 3 ? c.t / C.charge : 1,
          emerge = sm(cT / 0.42),
          gk = sm((cT - 0.3) / 0.5),
          rise = sm((cT - 0.3) / 0.7);
        const MH = 7 + 4 * emerge;
        mergeS.set(E.x, MH, E.z);
        // arah ujung: tegak saat naik → menuju ujung Ea saat beradu
        let hk = 0;
        if (c.ph === 4) hk = sm(c.t / 0.9);
        else if (c.ph === 5) hk = win < 0 ? 1 : 1 - sm(c.t / 0.45);
        aimS.set(tip.x - X.x, tip.y - X.y, tip.z - X.z);
        if (aimS.lengthSq() < 1e-4) aimS.set(0, 1, 0);
        aimS.normalize();
        aimS.set(aimS.x * hk, 1 - hk + aimS.y * hk, aimS.z * hk);
        if (aimS.lengthSq() < 1e-4) aimS.set(0, 1, 0);
        aimS.normalize();
        if (holdT >= 0) {
          if (!pierceLatch) {
            pierceLatch = true;
            pierceP.copy(headS);
            pierceD.copy(dirS);
          }
        } else pierceLatch = false;
        const tipLen = 1.25 * MS,
          topY = MH + 2 + rise * 15;
        // kepala: titik pangkal ujung tombak; saat beradu ujung tombak TEPAT di titik tabrakan
        if (holdT >= 0) {
          headS.copy(pierceP);
          dirS.copy(pierceD);
        } else {
          const tx = E.x + (X.x - aimS.x * tipLen - E.x) * hk,
            ty = topY + (X.y - aimS.y * tipLen - topY) * hk,
            tz = E.z + (X.z - aimS.z * tipLen - E.z) * hk;
          if (!headInit) {
            headInit = true;
            headS.set(tx, ty, tz);
          } else headS.lerp(dir.set(tx, ty, tz), 1 - Math.exp(-14 * dt));
          dirS.copy(aimS);
        }
        const hx = headS.x,
          hy = headS.y,
          hz = headS.z;
        const L = Math.max(4, Math.hypot(hx - mergeS.x, hy - mergeS.y, hz - mergeS.z));
        // pangkal: tegak saat naik, ikut condong ke arah bidikan saat beradu → tidak ada tekukan tajam di titik menyatu
        const p1x = mergeS.x + aimS.x * L * 0.3 * hk,
          p1y = mergeS.y + L * (0.38 * (1 - hk) + Math.max(0.08, aimS.y) * 0.3 * hk),
          p1z = mergeS.z + aimS.z * L * 0.3 * hk,
          p2x = hx - dirS.x * L * 0.38,
          p2y = hy - dirS.y * L * 0.38,
          p2z = hz - dirS.z * L * 0.38;
        const bez = (u: number, out: THREE.Vector3) => {
          const k0 = (1 - u) * (1 - u) * (1 - u),
            k1 = 3 * (1 - u) * (1 - u) * u,
            k2 = 3 * (1 - u) * u * u,
            k3 = u * u * u;
          return out.set(
            k0 * mergeS.x + k1 * p1x + k2 * p2x + k3 * hx,
            k0 * mergeS.y + k1 * p1y + k2 * p2y + k3 * hy,
            k0 * mergeS.z + k1 * p1z + k2 * p2z + k3 * hz,
          );
        };
        const tipOn = gOn * tipFade * gk;
        const gS = MS * (0.3 + 0.7 * gk);
        giant.visible = giantGlow.visible = tipOn > 0.01;
        q.setFromUnitVectors(fwd, dirS);
        // kepala ikut tumbuh dari titik menyatu (tidak muncul tiba-tiba di puncak)
        giant.position.set(hx, hy, hz);
        giant.quaternion.copy(q);
        giant.rotateZ(t * 2.5);
        giant.scale.setScalar(gS);
        giantGlow.position.copy(giant.position);
        giantGlow.quaternion.copy(giant.quaternion);
        giantGlow.scale.setScalar(gS * 1.08);
        (giantGlow.material as THREE.MeshBasicMaterial).opacity = 0.45 * tipOn;
        giantHalo.position.set(hx + dirS.x * tipLen * 0.5, hy + dirS.y * tipLen * 0.5, hz + dirS.z * tipLen * 0.5);
        giantHalo.scale.setScalar(22 * tipOn + Math.sin(t * 20) * 1.5 * tipOn);
        giantHalo.material.opacity = 0.5 * tipOn;
        // cahaya emas di titik menyatu (sambungan rantai kecil → raksasa tampak halus)
        const bundleK = holdT < 0 ? emerge * gOn : 1 - sm((holdT - 2.2) / 0.6);
        mergeGlow.position.copy(mergeS);
        mergeGlow.scale.setScalar((6 + 6 * gk) * (1 + Math.sin(t * 9) * 0.06));
        mergeGlow.material.opacity = 0.5 * bundleK * (0.4 + 0.6 * gk);
        // badan rantai RAKSASA dari titik menyatu → kepala (memudar dari ujung ke pangkal setelah menusuk)
        const SEG = 24,
          uMax = Math.max(0, chainFrac) * gk;
        const SCG = 7 * (0.3 + 0.7 * gk);
        if (uMax > 0.01) {
          let prev = bez(0, v0).clone();
          for (let j = 1; j <= SEG; j++) {
            const u = (j / SEG) * uMax,
              cur = bez(u, v1);
            chainLine(prev.x, prev.y, prev.z, cur.x, cur.y, cur.z, SCG);
            prev.copy(cur);
          }
        }
        // rantai KECIL dari portal: berpilin naik & menyatu (makin tebal mendekati titik menyatu)
        if (bundleK > 0.01) {
          const NB = 10,
            SB = 12;
          for (let i = 0; i < NB; i++) {
            const a0 = (i / NB) * TAU + h(i, 41) * 0.5,
              r0 = 4 + h(i, 42) * 9,
              ext = Math.min(1, bundleK * (1.15 - h(i, 43) * 0.3));
            let px = E.x + Math.cos(a0) * r0,
              py = 0.15,
              pz = E.z + Math.sin(a0) * r0;
            for (let j = 1; j <= SB; j++) {
              const u = (j / SB) * ext,
                a = a0 + u * 2.4 + t * 0.5,
                rr = r0 * (1 - u) * (1 - u * 0.25);
              const x = E.x + Math.cos(a) * rr,
                y = 0.15 + (MH - 0.15) * (u * u * (3 - 2 * u) * 0.6 + u * 0.4),
                z = E.z + Math.sin(a) * rr;
              chainLine(px, py, pz, x, y, z, 1.1 + u * 1.6);
              px = x;
              py = y;
              pz = z;
            }
          }
        }
      } else {
        giant.visible = giantGlow.visible = false;
        giantHalo.material.opacity = 0;
        mergeGlow.material.opacity = 0;
        dirInit = false;
      }
      links.count = linksGlow.count = nL;
      links.instanceMatrix.needsUpdate = linksGlow.instanceMatrix.needsUpdate = true;
      if (showBeam) {
        const Le = Math.hypot(X.x - E.x, X.y - 1.5, X.z - E.z),
          Re = 4.2 * enPush;
        enBeam.position.set(E.x, 1.5, E.z);
        enBeam.lookAt(X);
        enBeam.scale.set(Re, Re, Le);
        enCore.position.copy(enBeam.position);
        enCore.quaternion.copy(enBeam.quaternion);
        enCore.scale.set(Re * 0.3, Re * 0.3, Le);
        enMat.uniforms.uTime.value = t;
        enMat.uniforms.uOp.value = enPush * 0.75;
        (enCore.material as THREE.MeshBasicMaterial).opacity = 0.7 * enPush;
        boltT -= dt;
        if (boltT <= 0) {
          boltT = 0.035;
          const a = Math.random() * TAU,
            r = 7 + Math.random() * 12;
          bolts.strike(
            X.x,
            X.y,
            X.z,
            X.x + Math.cos(a) * r,
            X.y + (Math.random() - 0.3) * r,
            X.z + Math.sin(a) * r,
            0.55,
            0.1,
            3,
            0.2,
          );
          (Math.random() < 0.5 ? boltsK : boltsY).strike(
            X.x,
            X.y,
            X.z,
            X.x - Math.cos(a) * r,
            X.y + (Math.random() - 0.5) * r,
            X.z - Math.sin(a) * r,
            0.5,
            0.1,
            2,
            0.2,
          );
        }
      } else if (c.ph === 3 && Math.random() < dt * 25) {
        boltsY.strike(
          E.x + (Math.random() - 0.5) * 14,
          0.2,
          E.z + (Math.random() - 0.5) * 14,
          E.x,
          6 + Math.random() * 10,
          E.z,
          0.4,
          0.12,
          2,
          0.2,
        );
      }
      hitGlow.position.copy(X);
      hitGlow2.position.copy(X);
      const hp2 = Math.max(push, enPush);
      hitGlow.scale.setScalar(hp2 * (16 + Math.sin(t * 40) * 3));
      hitGlow.material.opacity = hp2 * 0.95;
      hitGlow2.scale.setScalar(hp2 * 30);
      hitGlow2.material.opacity = hp2 * 0.5;
      // ---------------- LEDAKAN ----------------
      // REVISI v3: ledakan terjadi saat tusukan mengenai pihak yang KALAH, berpusat di tubuhnya (Gilgamesh di langit / Enkidu)
      const bt = c.ph === 5 && c.t >= P5 ? c.t - P5 : -1;
      if (bt >= 0 && !boomLatch) {
        boomLatch = true;
        if (win < 0) BC.copy(G);
        else BC.set(E.x, E.y + 1.5, E.z);
      } else if (bt < 0) boomLatch = false;
      const bk = bt < 0 ? 0 : sm(bt / 0.9);
      const bf = bt < 0 ? 0 : 1 - sm((bt - 0.5) / (C.boom - 0.5));
      for (const m of [boomA, boomB, boomRing, boomRing2]) m.visible = bt >= 0 && bf > 0.01;
      if (bt >= 0) {
        const cx = BC.x,
          cz = BC.z,
          cy = Math.max(4, BC.y);
        boomA.position.set(cx, cy, cz);
        boomA.scale.setScalar(5 + bk * C.boomR * 0.62);
        boomB.position.set(cx, cy, cz);
        boomB.scale.setScalar(8 + bk * C.boomR * 0.85);
        (boomA.material as THREE.MeshBasicMaterial).opacity = 0.7 * bf * (1 - bk * 0.4);
        (boomB.material as THREE.MeshBasicMaterial).opacity = 0.42 * bf;
        boomRing.position.set(cx, 0.2, cz);
        boomRing.scale.setScalar(5 + sm(bt / 1.4) * C.boomR);
        (boomRing.material as THREE.MeshBasicMaterial).opacity = 0.9 * bf;
        boomRing2.position.set(cx, 0.15, cz);
        boomRing2.scale.setScalar(3 + sm(bt / 1.9) * C.boomR * 0.8);
        (boomRing2.material as THREE.MeshBasicMaterial).opacity = 0.7 * bf;
      }
      // REVISI v21 LEDAKAN MEGAH: bola api & awan jamur naik bergulung, gelombang kejut udara berlapis, kubah energi,
      // kilatan susulan acak & semburan petir ke segala arah saat ledakan dimulai
      {
        const on = bt >= 0,
          cx = BC.x,
          cz = BC.z,
          gy0 = Math.max(0, BC.y - 1.5),
          R0 = C.boomR;
        const life = on ? 1 - sm((bt - C.boom * 0.55) / (C.boom * 0.45)) : 0;
        fireMat.opacity = 0.75 * life * (on ? Math.min(1, bt / 0.15) : 0);
        fireGold.opacity = 0.6 * life * (on ? Math.max(0.25, 1 - bt / 1.6) : 0);
        smokeMat.opacity = 0.55 * life * (on ? sm(bt / 0.8) : 0);
        fireS.forEach((sp, i) => {
          sp.visible = on && life > 0.01;
          if (!sp.visible) return;
          const col = i < 18,
            a = h(i, 61) * TAU + bt * (0.4 + h(i, 62) * 0.3),
            rise = sm(bt / 2.6);
          if (col) {
            // batang jamur: gumpalan berpilin naik dari pusat ledakan
            const f = i / 18,
              rr = (3 + f * 5) * (0.6 + 0.4 * rise);
            sp.position.set(cx + Math.cos(a) * rr * 0.5, gy0 + f * (12 + 38 * rise), cz + Math.sin(a) * rr * 0.5);
            sp.scale.setScalar((9 + f * 8) * (0.5 + 0.7 * sm(bt / 0.6)));
          } else {
            // tudung jamur: cincin gumpalan melebar di puncak
            const f = (i - 18) / 12,
              ang = f * TAU + bt * 0.25,
              rr = 6 + rise * 20;
            sp.position.set(cx + Math.cos(ang) * rr, gy0 + 14 + 38 * rise + Math.sin(f * 9) * 2, cz + Math.sin(ang) * rr);
            sp.scale.setScalar((14 + h(i, 63) * 8) * (0.4 + 0.8 * rise));
          }
        });
        airShock.forEach((m, i) => {
          const st = bt - i * 0.22,
            k = st < 0 ? -1 : st / (1.1 + i * 0.25);
          m.visible = on && k >= 0 && k < 1;
          if (!m.visible) return;
          m.position.set(cx, Math.max(4, BC.y) + i * 3, cz);
          m.rotation.set(-Math.PI / 2 + (i - 1) * 0.18, 0, 0);
          m.scale.setScalar(6 + sm(k) * R0 * (1.25 - i * 0.18));
          (m.material as THREE.MeshBasicMaterial).opacity = (1 - k) * (1 - k) * 0.95;
        });
        const dk2 = on ? Math.max(0, 1 - bt / 1.6) : 0;
        dome.visible = dk2 > 0.01;
        dome.position.set(cx, gy0, cz);
        dome.scale.set(8 + sm(bt / 0.9) * R0 * 0.55, 6 + sm(bt / 0.9) * R0 * 0.4, 8 + sm(bt / 0.9) * R0 * 0.55);
        (dome.material as THREE.MeshBasicMaterial).opacity = 0.45 * dk2;
        subFlash.forEach((sp, i) => {
          const st = bt - (0.15 + i * 0.28),
            k = st < 0 ? 0 : Math.max(0, 1 - st / 0.35);
          sp.material.opacity = on ? k * 0.9 : 0;
          if (k <= 0) return;
          const a = h(i, 71) * TAU,
            rr = 8 + h(i, 72) * R0 * 0.35;
          sp.position.set(cx + Math.cos(a) * rr, gy0 + 3 + h(i, 73) * 18, cz + Math.sin(a) * rr);
          sp.scale.setScalar(18 + (1 - k) * 26);
        });
        if (on && bt < dt + 0.001)
          for (let b = 0; b < 16; b++) {
            const a = (b / 16) * TAU + Math.random() * 0.3,
              rr = 25 + Math.random() * 35,
              L = b % 3 === 0 ? boltsY : b % 3 === 1 ? bolts : boltsK;
            L.strike(cx, Math.max(3, BC.y), cz, cx + Math.cos(a) * rr, Math.max(0.3, BC.y + (Math.random() - 0.4) * 30), cz + Math.sin(a) * rr, 1.1, 0.45, 3, 0.2);
          }
        if (on && bt < 1.6 && Math.random() < dt * 14) {
          const a = Math.random() * TAU,
            rr = 10 + Math.random() * 30;
          (Math.random() < 0.5 ? bolts : boltsY).strike(cx, gy0 + 5 + Math.random() * 20, cz, cx + Math.cos(a) * rr, 0.3, cz + Math.sin(a) * rr, 0.8, 0.25, 2, 0.2);
        }
      }
      // REVISI MEGAH: kilatan, pilar cahaya, kawah hangus + retakan membara, cincin debu & batu terlempar
      {
        const on = bt >= 0,
          cx = BC.x,
          cz = BC.z;
        const fk = on ? Math.max(0, 1 - bt / 0.7) : 0;
        flash.visible = fk > 0.01;
        flash.position.set(cx, Math.max(10, BC.y), cz);
        flash.scale.setScalar(60 + (1 - fk) * 120);
        flash.material.opacity = fk;
        const pk = on ? Math.max(0, 1 - bt / 1.4) : 0;
        pillar.visible = pk > 0.01;
        pillar.position.set(cx, 0, cz);
        pillar.scale.set(6 + (1 - pk) * 10, 140, 6 + (1 - pk) * 10);
        (pillar.material as THREE.MeshBasicMaterial).opacity = 0.8 * pk;
        const ck = on ? Math.min(1, bt / 0.35) * (1 - sm((bt - C.boom + 0.8) / 0.8)) : 0;
        crater.visible = cracks.visible = ck > 0.01;
        crater.position.set(cx, 0.05, cz);
        crater.scale.setScalar(C.boomR * 0.32);
        (crater.material as THREE.MeshBasicMaterial).opacity = 0.9 * ck;
        cracks.position.set(cx, 0.07, cz);
        cracks.rotation.y = 0.4;
        cracks.scale.setScalar(C.boomR * 0.36 * (0.6 + 0.4 * Math.min(1, bt / 0.4)));
        (cracks.material as THREE.MeshBasicMaterial).opacity =
          ck * (0.75 + Math.sin(t * 9) * 0.2) * Math.max(0.3, 1 - bt / C.boom);
        const dk = on ? bf : 0;
        dustMat.opacity = 0.55 * dk;
        dustS.forEach((d, i) => {
          d.visible = dk > 0.01;
          if (!d.visible) return;
          const a = (i / ND) * TAU,
            rr = 6 + sm(bt / 1.6) * C.boomR * (0.45 + (i % 3) * 0.06);
          d.position.set(cx + Math.cos(a) * rr, 2 + (i % 4) * 1.4 + bt * 2, cz + Math.sin(a) * rr);
          d.scale.setScalar(10 + bt * 8 + (i % 5) * 2);
        });
        let nr = 0;
        if (on && bt < C.boom)
          for (let i = 0; i < NR; i++) {
            const a = h(i, 31) * TAU,
              sp = 18 + h(i, 32) * 30,
              vy = 14 + h(i, 33) * 22,
              tt = Math.min(bt, 2.4),
              y = vy * tt - 9.8 * tt * tt * 0.5;
            if (y < -0.5) continue;
            o.position.set(
              cx + Math.cos(a) * sp * tt,
              Math.max(0.3, y),
              cz + Math.sin(a) * sp * tt,
            );
            o.rotation.set(t * 3 + i, t * 2, 0);
            o.scale.setScalar(0.6 + h(i, 34) * 1.4);
            o.updateMatrix();
            rocks.setMatrixAt(nr++, o.matrix);
          }
        rocks.count = nr;
        rocks.instanceMatrix.needsUpdate = true;
      }
      bolts.update(dt, cam, 1);
      boltsG.update(dt, cam, 1);
      boltsK.update(dt, cam, 1);
      boltsY.update(dt, cam, 1);
    },
  };
}