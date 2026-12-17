// FILE: src/game/scene/kingFx.ts  (salin SELURUH isi di bawah ini, ganti total isi file src/game/scene/kingFx.ts)
// Efek Secret Final Boss Gilgamesh: portal GOB & senjata (InstancedMesh, tetap 60 FPS), jerat Enkidu, zona suci & Enuma Elish.
import * as THREE from "three";
import type { Game } from "../engine";
import { KING, organicArenaRadius, SECRET_STAGE } from "../rules";
import { PB, box, cone, crystal, cyl, glowSprite, mats, oct, shard, sph, tor } from "./builders";
import { kingAnchor } from "./worldBosses";
import { goldAuraMaterial, treasureGeometries } from "./treasury";

const PI = Math.PI;
const TAU = PI * 2;
const MAX_PORTALS = 260;
const MAX_BLADES = 600;
const Zf = new THREE.Vector3(0, 0, 1);

function add(color: number, opacity: number) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
}
/** Lingkaran sihir emas (tekstur) untuk portal dan peringatan Enkidu. */
function sigilTexture() {
  const S = 256, c = S / 2;
  const cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  x.strokeStyle = "#fff"; x.fillStyle = "#fff";
  const ring = (r: number, w: number) => { x.lineWidth = w; x.beginPath(); x.arc(c, c, r, 0, TAU); x.stroke(); };
  ring(122, 6); ring(108, 2); ring(70, 3); ring(30, 2);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; x.save(); x.translate(c + Math.cos(a) * 90, c + Math.sin(a) * 90); x.rotate(a); x.fillRect(-2, -8, 4, 16); x.restore(); }
  // REVISI (tanpa pentagram): lambang Gerbang Babylon — 12 baji paku (cuneiform) + cincin bunga matahari Uruk
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU; x.save(); x.translate(c + Math.cos(a) * 50, c + Math.sin(a) * 50); x.rotate(a);
    x.beginPath(); x.moveTo(-14, -7); x.lineTo(14, 0); x.lineTo(-14, 7); x.closePath(); x.fill(); x.restore();
  }
  x.lineWidth = 2;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + TAU / 24; x.beginPath(); x.arc(c + Math.cos(a) * 104, c + Math.sin(a) * 104, 5, 0, TAU); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Pusaran galaksi merah-hitam (pijakan Gilgamesh saat Enuma Elish, seperti FGO). `dark` = lapisan hitam. */
function galaxyTexture(dark: boolean) {
  const S = 512, c = S / 2;
  const cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  const bg = x.createRadialGradient(c, c, 0, c, c, c);
  if (dark) { bg.addColorStop(0, "rgba(0,0,0,0.95)"); bg.addColorStop(0.55, "rgba(10,0,4,0.8)"); bg.addColorStop(1, "rgba(0,0,0,0)"); }
  else { bg.addColorStop(0, "rgba(255,235,220,1)"); bg.addColorStop(0.08, "rgba(255,60,30,0.95)"); bg.addColorStop(0.4, "rgba(150,0,10,0.35)"); bg.addColorStop(1, "rgba(0,0,0,0)"); }
  x.fillStyle = bg; x.fillRect(0, 0, S, S);
  // lengan spiral
  const ARMS = 4;
  for (let a = 0; a < ARMS; a++) {
    for (let i = 0; i < 520; i++) {
      const u = i / 520, th = a * (TAU / ARMS) + u * 4.6, r = 14 + u * (c - 24);
      const sp = (Math.random() - 0.5) * (8 + u * 46);
      const px = c + Math.cos(th) * r + Math.cos(th + PI / 2) * sp, py = c + Math.sin(th) * r + Math.sin(th + PI / 2) * sp;
      const sz = (1 - u) * 7 + Math.random() * 3;
      const al = (1 - u) * 0.75 + 0.1;
      x.fillStyle = dark ? `rgba(0,0,0,${al})` : Math.random() < 0.12 ? `rgba(255,220,200,${al})` : `rgba(${200 + Math.random() * 55 | 0},${Math.random() * 40 | 0},${Math.random() * 30 | 0},${al})`;
      x.beginPath(); x.arc(px, py, sz, 0, TAU); x.fill();
    }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** Sayap zamrud Vimana: sel hijau menyala dengan rusuk gelap (sesuai artwork Fate). */
function wingTexture() {
  const W = 512, H = 256;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d")!;
  const gr = x.createLinearGradient(0, 0, W, H);
  gr.addColorStop(0, "#b8ffd0"); gr.addColorStop(0.35, "#3cf58a"); gr.addColorStop(1, "#0e9a4c");
  x.fillStyle = gr; x.fillRect(0, 0, W, H);
  x.strokeStyle = "#062b18"; x.lineCap = "round";
  // rusuk memancar dari pangkal sayap
  x.lineWidth = 9;
  for (let i = 0; i <= 7; i++) { const yy = (i / 7) * H; x.beginPath(); x.moveTo(0, H * 0.5); x.quadraticCurveTo(W * 0.45, yy * 0.9 + H * 0.05, W, yy); x.stroke(); }
  // garis melintang membentuk sel
  x.lineWidth = 6;
  for (let i = 1; i <= 6; i++) { const xx = (i / 7) * W; x.beginPath(); x.moveTo(xx, 0); x.quadraticCurveTo(xx - 30, H / 2, xx + 10, H); x.stroke(); }
  // tepi tebal
  x.lineWidth = 14; x.strokeRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Retakan lantai merah menyala (Fase 3: arena terbelah oleh kekuatan Ea). */
function crackTexture() {
  const S = 1024, c = S / 2;
  const cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  x.strokeStyle = "#fff"; x.lineCap = "round"; x.lineJoin = "round";
  const crack = (a: number, r0: number, r1: number, w: number, depth: number) => {
    let r = r0, th = a; x.lineWidth = w; x.beginPath(); x.moveTo(c + Math.cos(th) * r, c + Math.sin(th) * r);
    while (r < r1) {
      r += 14 + Math.random() * 26; th += (Math.random() - 0.5) * 0.22;
      x.lineTo(c + Math.cos(th) * r, c + Math.sin(th) * r);
      if (depth > 0 && Math.random() < 0.12) { x.stroke(); crack(th + (Math.random() - 0.5) * 0.9, r, Math.min(r1, r + 60 + Math.random() * 120), w * 0.55, depth - 1); x.lineWidth = w; x.beginPath(); x.moveTo(c + Math.cos(th) * r, c + Math.sin(th) * r); }
    }
    x.stroke();
  };
  for (let i = 0; i < 14; i++) crack((i / 14) * TAU + Math.random() * 0.3, 30 + Math.random() * 60, c - 6, 5 + Math.random() * 3, 2);
  // cincin retak terputus-putus
  for (const rr of [170, 300, 430]) { x.lineWidth = 3; for (let i = 0; i < 18; i++) { if (Math.random() < 0.35) continue; const a0 = (i / 18) * TAU; x.beginPath(); x.arc(c, c, rr + (Math.random() - 0.5) * 10, a0, a0 + TAU / 18 * (0.5 + Math.random() * 0.45)); x.stroke(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Pusaran darah merah tua TANPA inti putih/emas (dipakai Gelombang Aura Ea: cukup aura merah-hitam). */
function bloodVortexTexture() {
  const S = 512, c = S / 2;
  const cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  const bg = x.createRadialGradient(c, c, 0, c, c, c);
  bg.addColorStop(0, "rgba(255,20,30,0.95)"); bg.addColorStop(0.25, "rgba(200,0,16,0.7)"); bg.addColorStop(0.6, "rgba(110,0,10,0.3)"); bg.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = bg; x.fillRect(0, 0, S, S);
  const ARMS = 5;
  for (let a = 0; a < ARMS; a++) {
    for (let i = 0; i < 420; i++) {
      const u = i / 420, th = a * (TAU / ARMS) + u * 5.2, r = 10 + u * (c - 20);
      const sp = (Math.random() - 0.5) * (6 + u * 40);
      const px = c + Math.cos(th) * r + Math.cos(th + PI / 2) * sp, py = c + Math.sin(th) * r + Math.sin(th + PI / 2) * sp;
      const al = (1 - u) * 0.8 + 0.1;
      x.fillStyle = `rgba(${170 + Math.random() * 85 | 0},0,${Math.random() * 25 | 0},${al})`;
      x.beginPath(); x.arc(px, py, (1 - u) * 6 + Math.random() * 2.5, 0, TAU); x.fill();
    }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** Goresan angin (topan): garis-garis miring tipis untuk silinder topan yang berputar. */
function windStreakTexture() {
  const W = 256, H = 256;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d")!;
  x.clearRect(0, 0, W, H); x.lineCap = "round";
  for (let i = 0; i < 46; i++) {
    const y0 = Math.random() * H, len = 40 + Math.random() * 140, w = 1 + Math.random() * 4;
    const gr = x.createLinearGradient(0, y0, len, y0 - len * 0.35);
    gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, `rgba(255,255,255,${0.5 + Math.random() * 0.5})`); gr.addColorStop(1, "rgba(255,255,255,0)");
    x.strokeStyle = gr; x.lineWidth = w;
    const x0 = Math.random() * W;
    x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + len, y0 - len * 0.35); x.stroke();
    x.beginPath(); x.moveTo(x0 - W, y0); x.lineTo(x0 - W + len, y0 - len * 0.35); x.stroke();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** Garis-garis merah Ea (referensi Fate/Zero): sirkuit cahaya bertangga — jalur vertikal dengan belokan siku,
 *  merah/merah muda dengan kilau putih, latar transparan. Dipakai untuk "tirai" cahaya merah yang turun dari langit. */
function circuitTexture() {
  const W = 512, H = 1024;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d")!;
  x.clearRect(0, 0, W, H); x.lineJoin = "miter"; x.lineCap = "square";
  const cols = ["rgba(255,30,40,", "rgba(255,60,120,", "rgba(255,110,170,", "rgba(230,20,60,", "rgba(255,170,200,"];
  for (let i = 0; i < 150; i++) {
    let px = Math.random() * W, py = Math.random() * H * 0.2 - 40;
    const al = 0.35 + Math.random() * 0.6, c = cols[i % cols.length]!;
    x.strokeStyle = c + al + ")"; x.lineWidth = i % 7 === 0 ? 3 : 1 + Math.random() * 1.6;
    x.beginPath(); x.moveTo(px, py);
    while (py < H + 20) {
      py += 20 + Math.random() * 90; x.lineTo(px, py);
      if (Math.random() < 0.55) { px += (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 26); x.lineTo(px, py); }
      // kotak kecil sirkuit (seperti pola di foto)
      if (Math.random() < 0.12) { x.stroke(); x.strokeRect(px - 4, py, 8 + Math.random() * 10, 10 + Math.random() * 16); x.beginPath(); x.moveTo(px, py); }
    }
    x.stroke();
  }
  // kilau putih tipis di beberapa jalur
  x.strokeStyle = "rgba(255,240,250,0.85)"; x.lineWidth = 1;
  for (let i = 0; i < 26; i++) { const px = Math.random() * W, py = Math.random() * H, l = 60 + Math.random() * 200; x.beginPath(); x.moveTo(px, py); x.lineTo(px, py + l); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function createKingFx() {
  const root = new THREE.Group();
  root.name = "king-fx";
  const o = new THREE.Object3D();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const col = new THREE.Color();
  const sigil = sigilTexture();

  // ---------- Gate of Babylon: geometri sama persis dengan skill Gilgamesh yang bisa dimainkan ----------
  const GOLD = 0xffd257, PALE = 0xfff4c8, DEEP = 0xd99a2a;
  const Z0: [number, number, number] = [0, 0, 0];
  const geoOf = (b: PB, kind: "lit" | "glow" = "lit") => { const geo = b.geometry(kind); if (!geo) throw new Error("Missing Gilgamesh geometry"); return geo; };
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; root.add(m); return m; };
  const portalGeo = geoOf(new PB().add(tor(1, 0.11, TAU, 28), GOLD, Z0, Z0, 1, "glow").add(tor(0.72, 0.04, TAU, 24), PALE, Z0, Z0, 1, "glow").add(tor(0.45, 0.03, TAU, 20), GOLD, Z0, Z0, 1, "glow"), "glow");
  const portalRing = inst(portalGeo, mats().glow, MAX_PORTALS);
  const portalDisc = inst(new THREE.CircleGeometry(0.95, 24), add(0xffc94a, 0.6), MAX_PORTALS);
  const bloomSrc = glowSprite(GOLD, 1);
  const portalCore = inst(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: bloomSrc.material.map, color: GOLD, transparent: true, opacity: 0.48, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), MAX_PORTALS);
  bloomSrc.material.dispose();

  // ---------- harta senjata GOB (dibagi dengan Gilgamesh yang bisa dimainkan, lihat treasury.ts) ----------
  // 0 pedang, 1 tombak, 2 flamberge, 3 kapak ganda, 4-9 harta raksasa Vimana, 10 Merodach
  const weaponGeos = treasureGeometries();
  const blades = weaponGeos.map((geo) => inst(geo, mats().lit, MAX_BLADES));
  // aura keemasan membungkus SEMUA senjata harta (GOB biasa, Enkidu, Merodach, Vimana) seperti GOB raksasa
  const weaponAuraMat = goldAuraMaterial(0.42);
  const weaponAura = weaponGeos.map((geo) => inst(geo, weaponAuraMat, MAX_BLADES));
  const weaponHalo = inst(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowSprite(GOLD, 1).material.map, color: 0xffd060, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), MAX_BLADES);
  const NV = weaponGeos.length;
  // jejak cahaya tipis & penanda lantai
  const trail = inst(new THREE.CylinderGeometry(0.02, 0.07, 1, 5).rotateX(PI / 2), add(0xffd25a, 0.45), MAX_BLADES);
  const mark = inst(new THREE.RingGeometry(0.75, 1, 20).rotateX(-PI / 2), add(0xffb43a, 0.6), MAX_BLADES);

  // ---------- Jerat Enkidu ----------
  const enk = new THREE.Group(); root.add(enk);
  const enkCircle = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: sigil, color: 0xffcc44, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const enkFill = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), add(0xffb020, 0.25));
  const enkRing = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 64).rotateX(-PI / 2), add(0xfff0a0, 0.95));
  enkCircle.position.y = 0.06; enkFill.position.y = 0.07; enkRing.position.y = 0.08;
  enk.add(enkCircle, enkFill, enkRing);
  // Rantai Enkidu: mata rantai, kepala tombak & portal jangkar sama dengan Ultimate Gilgamesh in-game
  const LINKS = 48, CHAINS = 6, LINK_POOL = 900, SPEAR_POOL = 16;
  const linkMat = new THREE.MeshToonMaterial({ color: 0xf2dfa0, emissive: 0x5a3a08, gradientMap: mats().grad, transparent: true, opacity: 1 });
  const linkGeo = new THREE.TorusGeometry(0.16, 0.045, 5, 10);
  const links = inst(linkGeo, linkMat, LINK_POOL);
  // aura emas pada mata rantai Enkidu
  const linkAuraMat = goldAuraMaterial(0.38);
  const linkAura = inst(linkGeo, linkAuraMat, LINK_POOL);
  const spearMat = add(GOLD, 1); spearMat.blending = THREE.NormalBlending;
  const spearGeo = geoOf(new PB().aim(crystal(0.17, 0.9, 4, 0.22), 0xffffff, Z0, [0, 0, 1], 1, "glow").aim(shard(0.13, 0.34), 0xffffff, [0, 0, 0.1], [0.8, 0, -1], 1, "glow").aim(shard(0.13, 0.34), 0xffffff, [0, 0, 0.1], [-0.8, 0, -1], 1, "glow").add(tor(0.09, 0.025, TAU, 10), 0xffe08a, [0, 0, -0.02], Z0, 1, "glow"), "glow");
  const spears = inst(spearGeo, spearMat, SPEAR_POOL);
  const spearAura = inst(spearGeo, goldAuraMaterial(0.45), SPEAR_POOL);

  // ---------- Enuma Elish: zona suci & pusaran Ea ----------
  const safe = new THREE.Group(); root.add(safe);
  const safeDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: sigil, color: 0x6fd8ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const safeRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1, 64).rotateX(-PI / 2), add(0xffe08a, 1));
  const safeWall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 7, 48, 1, true), add(0x7fd4ff, 0.22));
  safeDisc.position.y = 0.09; safeRing.position.y = 0.1; safeWall.position.y = 3.5;
  const safeGlow = glowSprite(0xbfe9ff, 8, 0.45); safeGlow.position.y = 2;
  safe.add(safeDisc, safeRing, safeWall, safeGlow);
  const danger = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 128).rotateX(-PI / 2), add(0xff2a1a, 0.9));
  danger.position.y = 0.12; root.add(danger);
  const dangerFill = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-PI / 2), add(0xff1a0a, 0.12));
  dangerFill.position.y = 0.04; root.add(dangerFill);
  const vortex = new THREE.Group(); root.add(vortex);
  const vMats = [add(0xff2a14, 0.55), new THREE.MeshBasicMaterial({ color: 0x120204, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, fog: false }), add(0xff7a3a, 0.35)];
  const vParts = vMats.map((m, i) => { const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.4 + i * 0.5, 2.4 + i * 1.2, 26, 24, 6, true), m); mesh.position.y = 13; vortex.add(mesh); return mesh; });
  const vGlow = glowSprite(0xff2a14, 14, 0.6); vGlow.position.y = 6; vortex.add(vGlow);
  // aura emas raja
  const aura = glowSprite(0xffcc55, 7, 0.0); root.add(aura);

  // ---------- Enuma Elish: sinematik megah ----------
  // Tiga cincin sigil merah raksasa berputar di belakang Gilgamesh, pilar langit, gelombang kejut & mahkota portal
  const eaCine = new THREE.Group(); root.add(eaCine);
  const haloMats = [0xff2a14, 0xffb347, 0xff4a1a].map((c, i) => new THREE.MeshBasicMaterial({ map: sigil, color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const halos = haloMats.map((m, i) => { const h = new THREE.Mesh(new THREE.CircleGeometry(1, 64), m); h.scale.setScalar(6 + i * 3.5); eaCine.add(h); return h; });
  const floorSigil = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: sigil, color: 0xff3a1a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  floorSigil.position.y = 0.11; root.add(floorSigil);
  const pillarMat = add(0xff3018, 0);
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.6, 160, 32, 1, true), pillarMat); pillar.position.y = 80; root.add(pillar);
  const pillarCore = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 160, 16, 1, true), add(0xfff0d0, 0)); pillarCore.position.y = 80; root.add(pillarCore);
  const shockMat = add(0xff5a2a, 0);
  const shock = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 5, 64, 1, true), shockMat); shock.position.y = 2.5; root.add(shock);
  const shock2Mat = add(0xffd890, 0);
  const shock2 = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 96).rotateX(-PI / 2), shock2Mat); shock2.position.y = 0.15; root.add(shock2);
  const flash = glowSprite(0xffe6c0, 60, 0); root.add(flash);
  // Garis-garis badai merah yang berputar mengelilingi pusaran (bilah angin Ea)
  const STREAKS = 36;
  const streaks = inst(new THREE.CylinderGeometry(0.05, 0.25, 1, 4).rotateX(PI / 2), add(0xff4a22, 0.75), STREAKS);

  // ---------- Enuma Elish: badai langit (awan gelap, petir megah, aura merah-hitam) ----------
  const storm = new THREE.Group(); root.add(storm);
  const glowSrc = glowSprite(0xffffff, 1);
  const glowMap = glowSrc.material.map; glowSrc.material.dispose();
  const CLOUDS = 34;
  const cloudMat = new THREE.SpriteMaterial({ map: glowMap, color: 0x12030a, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const cloudRed = new THREE.SpriteMaterial({ map: glowMap, color: 0xff1a10, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const clouds: { s: THREE.Sprite; a: number; r: number; h: number; z: number }[] = [];
  for (let i = 0; i < CLOUDS; i++) {
    const red = i % 4 === 0;
    const sp = new THREE.Sprite(red ? cloudRed : cloudMat);
    const a = (i / CLOUDS) * TAU * 3.1, r = 3 + ((i * 37) % 31), z = red ? 9 + (i % 3) * 3 : 16 + ((i * 13) % 12);
    sp.scale.setScalar(z);
    storm.add(sp);
    clouds.push({ s: sp, a, r, h: 5.5 + ((i * 7) % 5) * 0.8, z });
  }
  // aura merah-hitam membungkus Gilgamesh
  const darkAura = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0x0a0003, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  const redAura = glowSprite(0xff1408, 10, 0);
  const redAura2 = glowSprite(0x9a0010, 18, 0);
  const auraRings = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(2.6 + i * 1.1, 0.07, 6, 48), add(i === 1 ? 0x1a0005 : 0xff2a14, 0)); if (i === 1) (m.material as THREE.MeshBasicMaterial).blending = THREE.NormalBlending; storm.add(m); return m; });
  storm.add(darkAura, redAura, redAura2);
  // petir: tiap baut = rantai segmen zig-zag (InstancedMesh, satu draw call)
  const BOLTS = 40, SEG = 8;
  const boltCore = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), add(0xfff0f0, 0), BOLTS * SEG);
  const boltGlow = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), add(0xff2414, 0), BOLTS * SEG);
  const boltPts = new Float32Array(BOLTS * (SEG + 1) * 3);
  const boltW = new Float32Array(BOLTS);
  let boltT = 0, boltN = 0;
  const skyFlash = glowSprite(0xff5a4a, 80, 0); storm.add(skyFlash);
  // Pusaran galaksi merah-hitam di bawah kaki Gilgamesh (pijakan melancarkan Ea)
  const galaxy = new THREE.Group(); root.add(galaxy);
  const galDarkMat = new THREE.MeshBasicMaterial({ map: galaxyTexture(true), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const galRedMat = new THREE.MeshBasicMaterial({ map: galaxyTexture(false), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  const galRed2Mat = galRedMat.clone();
  const galDark = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-PI / 2), galDarkMat);
  const galRed = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-PI / 2), galRedMat);
  const galRed2 = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-PI / 2), galRed2Mat);
  galDark.position.y = -0.06; galRed.position.y = 0; galRed2.position.y = 0.05;
  galDark.renderOrder = 2; galRed.renderOrder = 3; galRed2.renderOrder = 3;
  const galRim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 6, 96).rotateX(PI / 2), add(0xff3a1a, 0));
  const galCore = glowSprite(0xff2a10, 3, 0);
  galaxy.add(galDark, galRed, galRed2, galRim, galCore);
  let gR = 1, gY = 0, gX = 0, gZ = 0;
  /** Bangun ulang petir berpusat di UJUNG Ea (tx,ty,tz): memancar ke segala arah & ke langit, antar awan,
   *  busur rapat di ujung Ea, menjalar di pusaran galaksi bawah kaki, dan menyambar tanah saat dilepaskan. */
  function rebuildBolts(tx: number, ty: number, tz: number, ch: number, strike: boolean) {
    boltN = 0;
    const want = Math.min(BOLTS, Math.round(10 + ch * 22 + (strike ? 8 : 0)));
    for (let b = 0; b < want; b++) {
      let ax: number, ay: number, az: number, bx: number, by: number, bz: number;
      const kind = strike && b < 8 ? 3 : b % 6 === 5 ? 4 : b % 6 === 4 ? 1 : b % 6 === 3 ? 2 : 0;
      const a1 = Math.random() * TAU;
      ax = tx; ay = ty; az = tz;
      if (kind === 0) { // dari ujung Ea memancar ke segala arah (condong ke atas / langit)
        const r = 6 + Math.random() * 18, el = -0.15 + Math.random() * 1.35;
        bx = tx + Math.cos(a1) * Math.cos(el) * r; by = ty + Math.sin(el) * r; bz = tz + Math.sin(a1) * Math.cos(el) * r;
      } else if (kind === 1) { // ujung Ea → awan badai di atas
        const r = 4 + Math.random() * 16;
        bx = tx + Math.cos(a1) * r; by = ty + 8 + Math.random() * 6; bz = tz + Math.sin(a1) * r;
      } else if (kind === 2) { // busur rapat menyelimuti ujung Ea
        const r = 0.8 + Math.random() * 2.4;
        ax = tx + Math.cos(a1) * r * 0.4; ay = ty + (Math.random() - 0.5) * 1.5; az = tz + Math.sin(a1) * r * 0.4;
        bx = tx + Math.cos(a1 + 1.5) * r; by = ty + (Math.random() - 0.3) * 2.5; bz = tz + Math.sin(a1 + 1.5) * r;
      } else if (kind === 4) { // petir menjalar di pusaran galaksi bawah kaki
        const r1 = gR * (0.15 + Math.random() * 0.35), r2 = gR * (0.55 + Math.random() * 0.45), a2 = a1 + 0.6 + Math.random() * 1.2;
        ax = gX + Math.cos(a1) * r1; ay = gY + 0.1; az = gZ + Math.sin(a1) * r1;
        bx = gX + Math.cos(a2) * r2; by = gY + (Math.random() - 0.5) * 0.8; bz = gZ + Math.sin(a2) * r2;
      } else { // dilepaskan: ujung Ea → tanah
        const r = Math.random() * 26;
        bx = tx + Math.cos(a1) * r; by = 0; bz = tz + Math.sin(a1) * r;
      }
      const len = Math.hypot(bx - ax, by - ay, bz - az), jag = Math.min(3.2, len * 0.14);
      for (let i = 0; i <= SEG; i++) {
        const u = i / SEG, j = i === 0 || i === SEG ? 0 : jag;
        const o3 = (b * (SEG + 1) + i) * 3;
        boltPts[o3] = ax + (bx - ax) * u + (Math.random() - 0.5) * j;
        boltPts[o3 + 1] = ay + (by - ay) * u + (Math.random() - 0.5) * j;
        boltPts[o3 + 2] = az + (bz - az) * u + (Math.random() - 0.5) * j;
      }
      boltW[b] = kind === 3 ? 0.32 : kind === 2 ? 0.09 : kind === 4 ? 0.12 : 0.2;
      boltN++;
    }
  }

  // ---------- Merodach: jalur terjangan (garis emas di lantai) + jejak tebasan ----------
  const merLaneMat = add(0xffb030, 0.25);
  const merLane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5), merLaneMat); merLane.position.y = 0.085; root.add(merLane);
  const merEdgeMat = add(0xfff0b0, 0.8);
  const merEdges = [1, -1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5), merEdgeMat); m.position.y = 0.09; root.add(m); return m; });
  const merTrailMat = add(0xffe28a, 0);
  const merTrail = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), merTrailMat); root.add(merTrail);

  // ---------- Garis peringatan (Ig-Alima & jalur Vimana) ----------
  const laneMat = add(0xff6a1a, 0.3);
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), laneMat); lane.position.y = 0.08; root.add(lane);
  const IGMARK = 12;
  const igMarks = inst(new THREE.RingGeometry(0.8, 1, 32).rotateX(-PI / 2), add(0xffa030, 0.85), IGMARK);

  // ---------- Penjara Babylon: celah keluar bercahaya ----------
  const gapBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 12, 16, 1, true), add(0x7fffd0, 0.35)); gapBeam.position.y = 6;
  const gapMark = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32).rotateX(-PI / 2), add(0x7fffd0, 0.5)); gapMark.position.y = 0.1;
  const prisonRing = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 96).rotateX(-PI / 2), add(0xffb43a, 0.7)); prisonRing.position.y = 0.09;
  const gapGrp = new THREE.Group(); gapGrp.add(gapBeam, gapMark); root.add(gapGrp, prisonRing);

  // ---------- Vimana: kapal terbang emas raksasa dengan sayap zamrud & singgasana merah (Fate/Zero) ----------
  // Koordinat lokal: depan = +Z. Panjang ±24, bentang sayap ±32 (dikali KING.vimana.size).
  const vim = new THREE.Group(); root.add(vim);
  const EMR = 0x2dffa8, HULL = 0xf4e9bd, HULL2 = 0xd9c68c, TRED = 0xb0141c, TRED2 = 0x6e0a10;
  const SY = KING.vimana.seatY, SZ = KING.vimana.seatZ;
  const hull = new PB()
    // badan utama krem-emas memanjang
    .add(box(3.2, 0.9, 11), HULL, [0, 0.45, -2])
    .add(box(2.6, 0.22, 10), GOLD, [0, 0.98, -2])
    .add(box(2.1, 0.7, 10), HULL2, [0, -0.25, -2])
    // haluan: tombak panjang meruncing ke depan
    .aim(cone(1.6, 11, 4), HULL, [0, 0.45, 9], [0, 0, 1])
    .aim(cone(0.55, 9, 4), GOLD, [0, 1.08, 7.8], [0, 0, 1])
    .aim(cone(1.05, 8, 4), HULL2, [0, -0.25, 7.3], [0, 0, 1])
    // buritan meruncing ke belakang
    .aim(cone(1.5, 6, 4), HULL, [0, 0.45, -10.5], [0, 0, -1])
    .aim(cone(0.9, 4.5, 4), HULL2, [0, -0.25, -9.6], [0, 0, -1]);
  // rel samping berlubang (pola titik pada artwork)
  for (const sd of [1, -1]) {
    hull.add(box(0.32, 0.55, 15), GOLD, [sd * 1.72, 0.55, -1.5]);
    for (let i = 0; i < 9; i++) hull.add(cyl(0.13, 0.13, 0.08, 10), 0x4a3a16, [sd * 1.9, 0.55, -8.2 + i * 1.65], [0, 0, PI / 2]);
    hull.aim(cone(0.3, 2.4, 4), GOLD, [sd * 1.5, 0.3, -11], [sd * 0.3, 0, -1]);
  }
  // ---- Singgasana (kursi merah berbingkai emas) ----
  hull
    .add(box(2.3, SY - 1.05, 2.0), GOLD, [0, 1.05 + (SY - 1.05) / 2 - 0.02, SZ])         // alas bertingkat
    .add(box(2.6, 0.2, 2.3), HULL2, [0, 1.12, SZ])
    .add(box(1.75, 0.34, 1.45), TRED, [0, SY - 0.16, SZ + 0.15])                            // bantalan duduk
    .add(box(1.85, 3.6, 0.32), TRED, [0, SY + 1.75, SZ - 0.62])                             // sandaran tinggi merah
    .add(box(0.16, 3.9, 0.4), GOLD, [0.98, SY + 1.85, SZ - 0.62]).add(box(0.16, 3.9, 0.4), GOLD, [-0.98, SY + 1.85, SZ - 0.62])
    .add(box(2.15, 0.22, 0.45), GOLD, [0, SY + 3.7, SZ - 0.62])
    .aim(cone(0.32, 0.9, 4), GOLD, [0, SY + 4.15, SZ - 0.62], [0, 1, 0])
    .add(oct(0.2), 0xff3a2a, [0, SY + 3.3, SZ - 0.42])
    .add(box(0.3, 0.55, 1.6), GOLD, [1.02, SY + 0.12, SZ + 0.1]).add(box(0.3, 0.55, 1.6), GOLD, [-1.02, SY + 0.12, SZ + 0.1]) // sandaran tangan
    .add(sph(0.16, 8, 6), GOLD, [1.02, SY + 0.45, SZ + 0.85]).add(sph(0.16, 8, 6), GOLD, [-1.02, SY + 0.45, SZ + 0.85]);
  // tirai merah di sisi & belakang singgasana
  for (const sd of [1, -1]) {
    hull.aim(crystal(0.55, 3.4, 4, 0.55, 0.25), TRED2, [sd * 1.35, SY + 3.3, SZ - 0.7], [sd * 0.35, -1, -0.15]);
    hull.aim(crystal(0.45, 2.8, 4, 0.55, 0.25), TRED, [sd * 1.2, SY + 3.5, SZ - 0.9], [sd * 0.15, -1, -0.3]);
  }
  // kanopi berbentuk A (atap runcing merah-emas) di atas singgasana
  for (const sd of [1, -1]) {
    hull.add(box(0.28, 6.4, 2.6), TRED2, [sd * 1.55, SY + 2.2, SZ - 0.3], [0, 0, sd * 0.36]);
    hull.add(box(0.12, 6.6, 0.18), GOLD, [sd * 1.62, SY + 2.2, SZ + 1.0], [0, 0, sd * 0.36]);
    hull.add(box(0.12, 6.6, 0.18), GOLD, [sd * 1.62, SY + 2.2, SZ - 1.6], [0, 0, sd * 0.36]);
  }
  hull.aim(cone(0.5, 1.6, 4), GOLD, [0, SY + 5.4, SZ - 0.3], [0, 1, 0]).add(oct(0.28), 0xff3a2a, [0, SY + 6.3, SZ - 0.3]);
  // tulang punggung menonjol + sirip-sirip emas sepanjang dek (seperti artwork)
  hull.add(box(0.5, 0.45, 13), HULL2, [0, 1.2, -3.5]);
  for (let i = 0; i < 6; i++) hull.aim(crystal(0.28, 1.4 - i * 0.12, 4, 0.3, 0.35), GOLD, [0, 1.4, -5 - i * 1.4], [0, 1, -0.9]);
  // dua tanduk melengkung (bentuk C) mengapit singgasana
  for (const sd of [1, -1]) {
    hull.add(tor(1.5, 0.16, PI * 1.15, 16), GOLD, [sd * 1.6, SY + 1.2, SZ - 1.4], [0, PI / 2, sd > 0 ? -0.2 : PI + 0.2]);
    hull.aim(cone(0.2, 1.1, 5), GOLD, [sd * 1.6, SY + 2.7, SZ - 0.6], [0, 1, 0.6]);
  }
  // permata zamrud oval di bawah lambung
  hull.add(sph(0.9, 12, 10), EMR, [0, -0.75, 1.2], Z0, [1, 0.45, 1.6], "glow");
  hull.add(tor(0.95, 0.12, TAU, 20), GOLD, [0, -0.72, 1.2], [PI / 2, 0, 0], [1, 1.6, 1]);
  hull.build(vim);
  // sayap zamrud: tiap sisi 3 panel bulu panjang melengkung ke belakang & menjuntai ke bawah, berkisi gelap (sesuai artwork)
  const wingMap = wingTexture();
  const wingMat = new THREE.MeshBasicMaterial({ map: wingMap, transparent: true, opacity: 0.93, side: THREE.DoubleSide, depthWrite: false, fog: false });
  const wingGlowMat = new THREE.MeshBasicMaterial({ color: EMR, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const FL = 17, fc = (x: number) => -0.022 * x * x, fw = (x: number) => 0.8 + 4.6 * Math.sin(Math.PI * Math.min(1, x / FL) * 0.92) * (1 - x / (FL * 1.25));
  const fPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) { const x = (i / 24) * FL; fPts.push(new THREE.Vector2(x, fc(x) + fw(x) / 2)); }
  for (let i = 24; i >= 0; i--) { const x = (i / 24) * FL; fPts.push(new THREE.Vector2(x, fc(x) - fw(x) / 2 - (i > 2 && i < 23 && i % 4 === 0 ? 0.45 : 0))); }
  const wingGeo = new THREE.ShapeGeometry(new THREE.Shape(fPts), 4);
  {
    const pos = wingGeo.getAttribute("position"), uv = wingGeo.getAttribute("uv");
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i); uv.setXY(i, x / FL, (pos.getY(i) - fc(x)) / Math.max(0.3, fw(x)) + 0.5); }
    uv.needsUpdate = true;
    wingGeo.rotateX(PI / 2);
  }
  // rusuk emas di tepi depan panel (ikut lengkungan)
  const spar = new PB();
  for (let i = 0; i < 12; i++) {
    const x0 = (i / 12) * FL, x1 = ((i + 1) / 12) * FL, z0 = fc(x0) + fw(x0) / 2, z1 = fc(x1) + fw(x1) / 2;
    spar.aim(cyl(0.14 - i * 0.008, 0.13 - i * 0.008, Math.hypot(x1 - x0, z1 - z0) + 0.05, 6), GOLD, [(x0 + x1) / 2, 0, (z0 + z1) / 2], [x1 - x0, 0, z1 - z0]);
  }
  const sparGeo = spar.geometry("lit")!;
  const wings: { g: THREE.Group; side: number; base: number }[] = [];
  const addWing = (side: number, px: number, py: number, pz: number, sc: number, rz: number, ry: number) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(wingGeo, wingMat), new THREE.Mesh(wingGeo, wingGlowMat), new THREE.Mesh(sparGeo, mats().lit));
    g.position.set(px * side, py, pz); g.scale.set(sc * side, sc, sc); g.rotation.set(0, ry * side, rz * side);
    vim.add(g); wings.push({ g, side, base: rz });
  };
  for (const sd of [1, -1]) {
    addWing(sd, 1.2, 0.9, 2.2, 1.0, -0.12, -0.12);   // panel depan (paling panjang)
    addWing(sd, 1.2, 0.7, -1.2, 0.9, -0.3, 0.12);    // panel tengah, lebih menjuntai
    addWing(sd, 1.1, 0.5, -4.6, 0.78, -0.5, 0.34);   // panel belakang, menjuntai ke bawah
    addWing(sd, 0.6, 0.2, -10.5, 0.3, -0.8, 0.5);    // sirip ekor kecil
  }
  // bola cahaya emas mengambang di sekitar kapal (artwork) + pendar mesin
  const orbs = [0, 1, 2, 3, 4, 5].map((i) => { const o2 = glowSprite(0xfff0a0, 5, 0.6); const c2 = glowSprite(0xffffff, 1.6, 0.9); o2.add(c2); vim.add(o2); return { o: o2, i }; });
  const vimGlow = glowSprite(EMR, 9, 0.5); vimGlow.position.set(0, -0.8, -9); vim.add(vimGlow);
  const vimGold = glowSprite(GOLD, 16, 0.25); vimGold.position.set(0, 0.5, -1); vim.add(vimGold);
  const vimUnder = glowSprite(0xffd060, 10, 0.35); vimUnder.position.set(0, -1.2, 1); vim.add(vimUnder);

  // ---------- Fase 3: Ea belum full power — tebasan tekanan angin (laser) & badai petir purba ----------
  const MAX_BEAMS = 28;
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true).rotateX(PI / 2).translate(0, 0, 0.5);
  const beamOuter = inst(beamGeo, add(0xff2a14, 0.5), MAX_BEAMS);
  const beamMid = inst(beamGeo, add(0xff7a4a, 0.45), MAX_BEAMS);
  const beamCore = inst(beamGeo, add(0xfff2e6, 0.95), MAX_BEAMS);
  const beamRing = inst(new THREE.TorusGeometry(1, 0.07, 6, 28), add(0xff1a10, 0.75), MAX_BEAMS * 4);
  const beamLine = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5), add(0xff2a10, 0.42), MAX_BEAMS);
  const beamEdge = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5), add(0xffd0a0, 0.8), MAX_BEAMS * 2);
  const tipGlow = glowSprite(0xff3a1a, 4, 0); root.add(tipGlow);
  const tipGlow2 = glowSprite(0xffd0d0, 1.6, 0); root.add(tipGlow2);
  const MAX_STRIKES = 24;
  const strikeRing = inst(new THREE.RingGeometry(0.9, 1, 40).rotateX(-PI / 2), add(0xff3a1a, 0.9), MAX_STRIKES);
  const strikeFill = inst(new THREE.CircleGeometry(1, 32).rotateX(-PI / 2), add(0xff2010, 0.28), MAX_STRIKES);
  const strikeGlow = inst(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowMap, color: 0xff5a3a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), MAX_STRIKES);
  const stormRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1, 96).rotateX(-PI / 2), add(0xff2a14, 0)); stormRing.position.y = 0.1; root.add(stormRing);
  const stormFill = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-PI / 2), add(0xff1a0a, 0)); stormFill.position.y = 0.06; root.add(stormFill);
  const stormAura = glowSprite(0xff1a10, 9, 0); root.add(stormAura);
  // busur listrik generik (instanced, dibangun ulang tiap frame agar berkedip)
  const ARCS = 170, ASEG = 7;
  const arcGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5);
  const arcCore = inst(arcGeo, add(0xfff0f0, 0.95), ARCS * ASEG);
  const arcGlow = inst(arcGeo, add(0xff2414, 0.45), ARCS * ASEG);
  let na = 0;
  const arc = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, w: number, jag?: number) => {
    if (na + ASEG > ARCS * ASEG) return;
    const len = Math.hypot(bx - ax, by - ay, bz - az), j = jag ?? Math.min(2.5, len * 0.15);
    let px = ax, py = ay, pz = az;
    for (let i = 1; i <= ASEG; i++) {
      const u = i / ASEG, jj = i === ASEG ? 0 : j;
      const qx = ax + (bx - ax) * u + (Math.random() - 0.5) * jj, qy = ay + (by - ay) * u + (Math.random() - 0.5) * jj, qz = az + (bz - az) * u + (Math.random() - 0.5) * jj;
      o.position.set(px, py, pz); v.set(qx, qy, qz);
      const L = o.position.distanceTo(v); o.lookAt(v);
      o.scale.set(w, w, L); o.updateMatrix(); arcCore.setMatrixAt(na, o.matrix);
      o.scale.set(w * 3, w * 3, L); o.updateMatrix(); arcGlow.setMatrixAt(na, o.matrix);
      na++; px = qx; py = qy; pz = qz;
    }
  };

  // ---------- Arena berubah per fase ----------
  // Fase 2: lingkaran harta emas raksasa di lantai + serbuk emas melayang naik (langit Babylon)
  // Fase 3: lantai retak merah menyala, puing batu melayang mengitari arena, bara merah & petir di cakrawala
  const AR = organicArenaRadius(SECRET_STAGE, 0) + 0.5;
  const p2Mat = new THREE.MeshBasicMaterial({ map: sigil, color: 0xffc23a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const p2Floor = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-PI / 2), p2Mat); p2Floor.position.y = 0.03; p2Floor.scale.setScalar(AR); root.add(p2Floor);
  const p2Ring = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 128).rotateX(-PI / 2), add(0xffe08a, 0)); p2Ring.position.y = 0.04; p2Ring.scale.setScalar(AR); root.add(p2Ring);
  const p3Mat = new THREE.MeshBasicMaterial({ map: crackTexture(), color: 0xff3418, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const p3Floor = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-PI / 2), p3Mat); p3Floor.position.y = 0.035; p3Floor.scale.setScalar(AR); root.add(p3Floor);
  const MOTES = 280;
  const motePos = new Float32Array(MOTES * 3);
  const moteData = Array.from({ length: MOTES }, () => ({ a: Math.random() * TAU, r: 4 + Math.sqrt(Math.random()) * 34, y: Math.random() * 26, s: 0.8 + Math.random() * 2.2 }));
  const moteGeo = new THREE.BufferGeometry(); moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({ map: glowMap, color: 0xffd060, size: 0.75, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const motes = new THREE.Points(moteGeo, moteMat); motes.frustumCulled = false; root.add(motes);
  const ROCKS = 36;
  const rockMat = new THREE.MeshToonMaterial({ color: 0x2c1a1c, gradientMap: mats().grad, transparent: true, opacity: 1 });
  const rocks = inst(new THREE.DodecahedronGeometry(1, 0), rockMat, ROCKS);
  const rockGlow = inst(new THREE.DodecahedronGeometry(1, 0), add(0xff2a10, 0.08), ROCKS);
  const rockData = Array.from({ length: ROCKS }, (_, i) => ({ a: (i / ROCKS) * TAU + Math.random() * 0.2, r: 58 + Math.random() * 22, y: 8 + Math.random() * 22, s: 1 + Math.random() * 2.6, sp: 0.04 + Math.random() * 0.08, rx: Math.random() * 6, ry: Math.random() * 6 }));
  const horizon: { x: number; z: number; t: number }[] = [];
  let hzT = 0, p2w = 0, p3w = 0, lastT = -1;

  // ---------- Enuma Elish: Pemisah Langit & Bumi — aura angin merah ala Fate/Zero (tanpa pusaran void) ----------
  const sun = new THREE.Group(); root.add(sun);
  const sunAura = glowSprite(0xff1a10, 9, 0); const sunAura2 = glowSprite(0xb0000e, 4, 0); const sunTip = glowSprite(0xffd0d0, 2.4, 0);
  sun.add(sunAura, sunAura2, sunTip);
  const SUNW = 64;
  const sunWind = inst(new THREE.CylinderGeometry(0.04, 0.16, 1, 4).rotateX(PI / 2), add(0xff3a1a, 0.7), SUNW);
  const sunWind2 = inst(new THREE.CylinderGeometry(0.02, 0.07, 1, 4).rotateX(PI / 2), add(0xff4a3a, 0.75), SUNW);
  const sunRings = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.7 + i * 0.45, 0.05, 6, 40), add(i === 1 ? 0xff4a3a : 0xff1a10, 0)); sun.add(m); return m; });
  // bilah angin raksasa saat menyapu + jejak tanah terbelah (strip lantai merah yang memudar)
  const bladeGeo = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true).rotateX(PI / 2).translate(0, 0, 0.5);
  const bladeOuterMat = add(0xff2410, 0), bladeMidMat = add(0xff8a4a, 0), bladeCoreMat = add(0xfff4ea, 0);
  const bladeOuter = new THREE.Mesh(bladeGeo, bladeOuterMat), bladeMid = new THREE.Mesh(bladeGeo, bladeMidMat), bladeCore = new THREE.Mesh(bladeGeo, bladeCoreMat);
  root.add(bladeOuter, bladeMid, bladeCore);
  // Pemisah Langit & Bumi (REVISI): aura hitam-merah menyelimuti Gilgamesh + listrik kecil di sekitarnya (seperti foto)
  const sunDarkMat = new THREE.SpriteMaterial({ map: glowMap, color: 0x0a0003, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const sunDark = new THREE.Sprite(sunDarkMat); root.add(sunDark);
  const sunBlood = glowSprite(0xd0000c, 12, 0); root.add(sunBlood);
  const sunPuffs = Array.from({ length: 12 }, (_, j) => {
    const sp = j % 2 === 0 ? new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: 0x0a0003, transparent: true, opacity: 0, depthWrite: false, fog: false })) : glowSprite(0xe0000e, 3, 0);
    sp.visible = false; root.add(sp); return sp;
  });
  const SUNT = 90;
  const sunStrip = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5), add(0xff3a14, 0.5), SUNT);
  const sunTrail: { a: number; t: number }[] = [];
  let sunLastT = -1;
  // peringatan sapuan Pemisah Langit & Bumi: kipas merah lembut di lantai (menggantikan laser bombardir)
  const fanPivot = new THREE.Group(); root.add(fanPivot);
  const fanMat = add(0xff2a14, 0);
  const fanEdgeMat = add(0xffb08a, 0);
  let fanArc = -1;
  const fan = new THREE.Mesh(new THREE.BufferGeometry(), fanMat); fan.rotation.x = -PI / 2; fan.position.y = 0.075; fanPivot.add(fan);
  const fanEdge = new THREE.Mesh(new THREE.BufferGeometry(), fanEdgeMat); fanEdge.rotation.x = -PI / 2; fanEdge.position.y = 0.08; fanPivot.add(fanEdge);

  // ---------- Ea: Gelombang Aura — dinding angin merah berbentuk cincin yang menyebar ----------
  const WAVES = 4;
  const waveWallGeo = new THREE.CylinderGeometry(1, 1, 1, 64, 1, true).translate(0, 0.5, 0);
  const waveFloorGeo = new THREE.RingGeometry(0.9, 1, 72).rotateX(-PI / 2);
  const darkMat = (o2: number) => new THREE.MeshBasicMaterial({ color: 0x080003, transparent: true, opacity: o2, depthWrite: false, side: THREE.DoubleSide, fog: false });
  // REVISI: tanpa unsur emas/oranye di bawahnya — lantai digelapkan dulu (hitam) lalu merah darah di atasnya
  const waveDarkFloorGeo = new THREE.RingGeometry(0.82, 1.04, 72).rotateX(-PI / 2);
  const waveSet = Array.from({ length: WAVES }, () => {
    const wallMat = add(0xd0000e, 0), coreMat = add(0xff2418, 0), floorMat = add(0xff1010, 0), darkWallMat = darkMat(0), darkFloorMat = darkMat(0);
    const wall = new THREE.Mesh(waveWallGeo, wallMat), core = new THREE.Mesh(waveWallGeo, coreMat), floor = new THREE.Mesh(waveFloorGeo, floorMat);
    const dark = new THREE.Mesh(waveWallGeo, darkWallMat), darkFloor = new THREE.Mesh(waveDarkFloorGeo, darkFloorMat);
    darkFloor.renderOrder = 2; floor.renderOrder = 3;
    root.add(darkFloor, dark, wall, core, floor);
    return { wall, core, floor, dark, darkFloor, wallMat, coreMat, floorMat, darkWallMat, darkFloorMat };
  });
  // duri aura merah-hitam yang menyembul di sepanjang muka gelombang (AoE lebih seram)
  const WSPIKE = 48 * WAVES;
  const waveSpike = inst(new THREE.ConeGeometry(0.35, 1, 5, 1, true).translate(0, 0.5, 0), add(0xff1a10, 0.7), WSPIKE);
  const waveSpikeDark = inst(new THREE.ConeGeometry(0.5, 1, 5, 1, true).translate(0, 0.5, 0), darkMat(0.55), WSPIKE);
  // Pusat aura Ea hitam-merah: pusaran galaksi di lantai + pilar aura gelap membungkus Gilgamesh (sinematik)
  const auraVortexDark = new THREE.Mesh(new THREE.CircleGeometry(1, 56), new THREE.MeshBasicMaterial({ map: galaxyTexture(true), transparent: true, opacity: 0, depthWrite: false, fog: false }));
  const auraVortexRed = new THREE.Mesh(new THREE.CircleGeometry(1, 56), new THREE.MeshBasicMaterial({ map: bloodVortexTexture(), transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  auraVortexDark.renderOrder = 2; auraVortexRed.renderOrder = 3;
  // REVISI: bukan tabung ke atas lagi — aura Ea DILEPASKAN dari tubuh Gilgamesh: arus-arus aura merah & hitam
  // berpilin keluar dari dada turun ke pusaran di lantai, plus selubung aura gelap-merah di tubuhnya.
  const AST_L = 7, AST_S = 18, AST = AST_L * AST_S;
  const auraStream = inst(new THREE.CylinderGeometry(0.05, 0.16, 1, 8).rotateX(PI / 2), add(0xff1a10, 0), AST);
  const auraStreamDark = inst(new THREE.CylinderGeometry(0.1, 0.26, 1, 8).rotateX(PI / 2), darkMat(0), AST);
  const auraBodyDark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: 0x0a0003, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  const auraBodyRed = glowSprite(0xd0000c, 10, 0);
  root.add(auraVortexDark, auraVortexRed, auraBodyDark, auraBodyRed);
  const darkArcs = inst(arcGeo, darkMat(0.9), 64 * ASEG);
  let nda = 0;
  const darkArc = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, w: number) => {
    if (nda + ASEG > 64 * ASEG) return;
    const j = Math.min(2.5, Math.hypot(bx - ax, by - ay, bz - az) * 0.18);
    let px = ax, py = ay, pz = az;
    for (let i = 1; i <= ASEG; i++) {
      const u = i / ASEG, jj = i === ASEG ? 0 : j;
      const qx = ax + (bx - ax) * u + (Math.random() - 0.5) * jj, qy = ay + (by - ay) * u + (Math.random() - 0.5) * jj, qz = az + (bz - az) * u + (Math.random() - 0.5) * jj;
      o.position.set(px, py, pz); v.set(qx, qy, qz);
      const L = o.position.distanceTo(v); o.lookAt(v);
      o.scale.set(w * 2.2, w * 2.2, L); o.updateMatrix(); darkArcs.setMatrixAt(nda++, o.matrix);
      px = qx; py = qy; pz = qz;
    }
  };

  // ---------- Merodach: aura emas & bayangan terjangan ----------
  const merAura = glowSprite(0xffc23a, 6, 0), merAura2 = glowSprite(0xfff2c0, 2.6, 0);
  root.add(merAura, merAura2);
  const MER_GHOSTS = 8;
  const merGhosts = Array.from({ length: MER_GHOSTS }, () => { const sp = glowSprite(0xffcc55, 3, 0); root.add(sp); return sp; });
  const merBoomMat = add(0xffe08a, 0);
  const merBoom = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 40), merBoomMat); root.add(merBoom);
  const bladeRings = inst(new THREE.TorusGeometry(1, 0.05, 6, 32), add(0xffb48a, 0.7), 12);
  const merDust = inst(new THREE.CylinderGeometry(0.03, 0.1, 1, 4).rotateX(PI / 2), add(0xffd27a, 0.75), 24);

  // ---------- Ea (Fase 3): Terjangan Raja Penakluk — garis bidik, aura merah & jejak tanah terbakar ----------
  const rushLineMat = add(0xff2a14, 0), rushCoreMat = add(0xffc0a0, 0);
  const lanePlane = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5);
  const rushLine = new THREE.Mesh(lanePlane, rushLineMat), rushCore = new THREE.Mesh(lanePlane, rushCoreMat);
  rushLine.position.y = 0.09; rushCore.position.y = 0.1; root.add(rushLine, rushCore);
  const rushAura = glowSprite(0xff1a0a, 8, 0), rushAura2 = glowSprite(0x2a0006, 12, 0); rushAura2.material.blending = THREE.NormalBlending;
  root.add(rushAura2, rushAura);
  const RUSHW = 28;
  const rushWind = inst(new THREE.CylinderGeometry(0.04, 0.2, 1, 4).rotateX(PI / 2), add(0xff3a1a, 0.75), RUSHW);
  // REVISI: topan Ea merah-hitam berlistrik (seperti E Arthur, tapi merah & hitam) — berputar membungkus Gilgamesh,
  // lalu jadi bor topan mendatar searah terjangan.
  const windTex = windStreakTexture();
  const twMat = (c: number, o2: number, addB: boolean, rep2: number) => { const tx = windTex.clone(); tx.needsUpdate = true; tx.repeat.set(rep2, 1.5); return new THREE.MeshBasicMaterial({ map: tx, color: c, transparent: true, opacity: o2, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: addB ? THREE.AdditiveBlending : THREE.NormalBlending }); };
  const twGeo = new THREE.CylinderGeometry(1, 0.38, 1, 32, 1, true).translate(0, 0.5, 0);
  const twLayers = [twMat(0x050002, 0, false, 3), twMat(0xff1408, 0, true, 4), twMat(0xff6a5a, 0, true, 5)].map((m) => { const mesh = new THREE.Mesh(twGeo, m); root.add(mesh); return mesh; });
  const drGeo = new THREE.CylinderGeometry(0.18, 1, 1, 32, 1, true).translate(0, 0.5, 0).rotateX(PI / 2);
  const drLayers = [twMat(0x050002, 0, false, 3), twMat(0xff1408, 0, true, 4), twMat(0xff7060, 0, true, 6)].map((m) => { const mesh = new THREE.Mesh(drGeo, m); mesh.matrixAutoUpdate = false; root.add(mesh); return mesh; });
  // REVISI 2: jejak terjangan BUKAN bulatan di tanah lagi — bor topan merah-hitam berlistrik yang tertinggal
  // di sepanjang jalur terjangan (seperti E Arthur tapi lebih gahar), lalu memudar.
  const RUSHT = 64;
  const trGeo = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, 0.5, 0).rotateX(PI / 2);
  const rushTrailMatDark = twMat(0x050002, 0.5, false, 2), rushTrailMat = twMat(0xff1408, 0.8, true, 2), rushTrailMatCore = twMat(0xff7a66, 0.45, true, 3);
  const rushTrailDark = inst(trGeo, rushTrailMatDark, RUSHT), rushTrail = inst(trGeo, rushTrailMat, RUSHT), rushTrailCore = inst(trGeo, rushTrailMatCore, RUSHT);

  // ---------- Sinematik Fase 3 (Fate/Zero vs Iskandar): portal → kunci Ea → merah-merah → Ea utuh → hempasan aura ----------
  const cine = new THREE.Group(); root.add(cine);
  const cPortalMat = new THREE.MeshBasicMaterial({ map: sigil, color: 0xffc94a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const cPortal = new THREE.Mesh(new THREE.CircleGeometry(1, 64), cPortalMat);
  const cPortalRingMat = add(0xffe08a, 0);
  const cPortalRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 64), cPortalRingMat);
  const cPortalGlow = glowSprite(0xffd257, 5, 0);
  cine.add(cPortal, cPortalRing, cPortalGlow);
  // Kunci Gudang Harta Raja (kunci Ea): batang emas, gagang cincin berukir & gerigi
  const keyGrp = new THREE.Group(); cine.add(keyGrp);
  const keyMat = new THREE.MeshToonMaterial({ color: 0xffd257, emissive: 0x5a3a08, gradientMap: mats().grad, transparent: true, opacity: 1 });
  const keyRedMat = add(0xff2010, 0);
  const keyParts: THREE.Mesh[] = [];
  const kp = (geo: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0) => { const m = new THREE.Mesh(geo, keyMat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); keyGrp.add(m); keyParts.push(m); return m; };
  kp(new THREE.CylinderGeometry(0.07, 0.07, 1.7, 10), 0, 0, 0.85, PI / 2);
  kp(new THREE.TorusGeometry(0.3, 0.06, 8, 24), 0, 0, -0.15);
  kp(new THREE.TorusGeometry(0.16, 0.035, 6, 18), 0, 0, -0.15);
  kp(new THREE.BoxGeometry(0.06, 0.28, 0.12), 0, -0.16, 1.45);
  kp(new THREE.BoxGeometry(0.06, 0.2, 0.1), 0, -0.12, 1.25);
  kp(new THREE.BoxGeometry(0.06, 0.34, 0.08), 0, -0.19, 1.62);
  kp(new THREE.OctahedronGeometry(0.11, 0), 0, 0, -0.15);
  const keyAura = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.2, 10, 1, true).rotateX(PI / 2).translate(0, 0, 0.75), keyRedMat); keyGrp.add(keyAura);
  const keyGlow = glowSprite(0xffd890, 2.4, 0); keyGrp.add(keyGlow);
  // merah-merah: garis cahaya merah memancar ke langit (seperti adegan Ea di Fate/Zero), cincin rune merah bertingkat
  const CSTREAK = 72;
  const cStreakMat = add(0xff1a10, 0), cStreakCoreMat = add(0xffd0c0, 0);
  const cStreak = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), cStreakMat, CSTREAK);
  const cStreakCore = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), cStreakCoreMat, CSTREAK);
  const runeMats = [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial({ map: sigil, color: 0xff2010, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const runes = runeMats.map((m) => { const r = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-PI / 2), m); cine.add(r); return r; });
  const cRedSky = glowSprite(0xff1408, 46, 0); cine.add(cRedSky);
  const cTip = glowSprite(0xff3a1a, 6, 0), cTip2 = glowSprite(0xfff0e0, 2.5, 0); cine.add(cTip, cTip2);
  // hempasan aura Ea: kerucut angin merah-hitam melebar dari Gilgamesh ke arah pemain
  const blastGeo = new THREE.ConeGeometry(1, 1, 40, 1, true).rotateX(-PI / 2).translate(0, 0, 0.5);
  const blastRedMat = add(0xff1a0c, 0), blastCoreMat = add(0xffb08a, 0), blastDarkMat = darkMat(0);
  const blastDark = new THREE.Mesh(blastGeo, blastDarkMat), blastRed = new THREE.Mesh(blastGeo, blastRedMat), blastCore = new THREE.Mesh(blastGeo, blastCoreMat);
  for (const m of [blastDark, blastRed, blastCore]) { m.matrixAutoUpdate = false; root.add(m); }
  const blastRings = inst(new THREE.TorusGeometry(1, 0.06, 6, 40), add(0xff2a1a, 0.75), 14);
  // REVISI: tirai cahaya merah "sirkuit" Ea yang mengalir dari langit ke kunci (seperti foto Fate/Zero)
  const circTex = circuitTexture();
  const curtainMat = (c: number, rep2: number) => { const tx = circTex.clone(); tx.needsUpdate = true; tx.repeat.set(rep2, 1); return new THREE.MeshBasicMaterial({ map: tx, color: c, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending }); };
  const curtainGeo = new THREE.CylinderGeometry(1, 0.03, 1, 56, 1, true).translate(0, 0.5, 0);
  const curtains = [curtainMat(0xff2a3a, 5), curtainMat(0xff4a9a, 7), curtainMat(0xff1a1a, 4)].map((m) => { const mesh = new THREE.Mesh(curtainGeo, m); cine.add(mesh); return mesh; });
  const CSPARK = 260;
  const sparkPos = new Float32Array(CSPARK * 3);
  const sparkData = Array.from({ length: CSPARK }, () => ({ a: Math.random() * TAU, r: Math.random(), y: Math.random(), s: 0.25 + Math.random() * 0.6 }));
  const sparkGeo = new THREE.BufferGeometry(); sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({ map: glowMap, color: 0xcfe6ff, size: 0.55, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const sparks = new THREE.Points(sparkGeo, sparkMat); sparks.frustumCulled = false; cine.add(sparks);
  // hempasan Ea: spiral topan merah-hitam di sepanjang kerucut + garis angin kencang melintasi seluruh arena
  const BSW = 140;
  const blastSwirl = inst(new THREE.CylinderGeometry(0.06, 0.3, 1, 4).rotateX(PI / 2), add(0xff2010, 0.8), BSW);
  const blastSwirlDark = inst(new THREE.CylinderGeometry(0.1, 0.45, 1, 4).rotateX(PI / 2), darkMat(0.6), BSW);
  const BWIND = 70;
  const blastWind = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), add(0xffb0a0, 0.6), BWIND);
  const blastWindData = Array.from({ length: BWIND }, () => ({ s: Math.random() * 2 - 1, h: 0.3 + Math.random() * 7, o: Math.random(), l: 4 + Math.random() * 9 }));

  const IDQ = new THREE.Quaternion();
  function update(g: Game, t: number, cam?: THREE.Camera) {
    const camQ = cam ? cam.quaternion : IDQ;
    const k = g.king;
    root.visible = !!k;
    if (!k) return;
    const boss = g.enemies.find((e) => e.kind === 2 && e.boss === 7 && !e.dead);

    // portal (gaya in-game: tiga cincin emas + inti + pendar)
    let n = 0;
    const portal = (x: number, y: number, z: number, ax: number, ay: number, az: number, sc: number) => {
      if (n >= MAX_PORTALS || sc <= 0.01) return;
      o.position.set(x, y, z);
      v.set(x + ax, y + ay, z + az);
      o.lookAt(v);
      o.rotateZ(t * 1.5 + n);
      o.scale.setScalar(sc);
      o.updateMatrix();
      portalRing.setMatrixAt(n, o.matrix); portalDisc.setMatrixAt(n, o.matrix); portalCore.setMatrixAt(n, o.matrix);
      n++;
    };
    k.portals.forEach((p, i) => portal(p.x, p.y, p.z, p.ax, p.ay, p.az, 1.2 * p.open * (p.s ?? 1) * (1 + Math.sin(t * 6 + i) * 0.05)));
    (k.sky ?? []).forEach((p, i) => portal(p.x, p.y, p.z, p.ax, p.ay, p.az, 1.1 * p.open * (1 + Math.sin(t * 5 + i) * 0.06)));

    // senjata
    const nbl = new Array<number>(NV).fill(0), nau = new Array<number>(NV).fill(0);
    let nt = 0, nm = 0, nh = 0;
    for (const b of k.blades) {
      const vi = b.v >= 0 && b.v < NV ? b.v : Math.abs(b.v) % 4;
      const im = blades[vi]!, c = nbl[vi]!;
      if (c >= MAX_BLADES) continue;
      const stuck = b.stuck > 0;
      o.position.set(b.x, b.y + (stuck ? 0.6 : 0), b.z);
      v.set(o.position.x + b.vx, o.position.y + b.vy, o.position.z + b.vz);
      o.lookAt(v);
      const bs = 1.25 * (b.big ?? 1);
      o.scale.setScalar(stuck ? Math.max(0.01, Math.min(1, b.stuck / 0.25)) * bs : bs);
      o.updateMatrix();
      im.setMatrixAt(c, o.matrix);
      nbl[vi] = c + 1;
      {
        // aura emas untuk semua senjata: cangkang bercahaya + pendar di tengah senjata
        const ac = nau[vi]!;
        o.scale.set(o.scale.x * 1.35, o.scale.y * 1.35, o.scale.z * 1.08); o.updateMatrix();
        weaponAura[vi]!.setMatrixAt(ac, o.matrix); nau[vi] = ac + 1;
        if (nh < MAX_BLADES) {
          const hs = (stuck ? Math.max(0, Math.min(1, b.stuck / 0.25)) : 1) * (vi >= 4 ? 2.2 : 1.6) * (b.big ?? 1);
          o.quaternion.copy(camQ); o.scale.set(hs, hs, hs); o.updateMatrix();
          weaponHalo.setMatrixAt(nh++, o.matrix);
        }
      }
      if (!stuck) {
        o.translateZ(-1.6 * (b.big ?? 1)); o.scale.set(b.big ?? 1, b.big ?? 1, 3 * (b.big ?? 1)); o.updateMatrix(); trail.setMatrixAt(nt++, o.matrix);
        const k2 = Math.min(1, b.t / b.life);
        o.position.set(b.tx, 0.05, b.tz); o.rotation.set(0, 0, 0);
        o.scale.setScalar((b.focus ? 0.7 : b.r ?? KING.gate.hitR) * (0.4 + k2 * 0.6));
        o.updateMatrix(); mark.setMatrixAt(nm++, o.matrix);
      }
    }
    blades.forEach((im, i) => { im.count = nbl[i]!; im.instanceMatrix.needsUpdate = true; });
    weaponAura.forEach((im, i) => { im.count = nau[i]!; im.instanceMatrix.needsUpdate = true; });
    weaponHalo.count = nh; weaponHalo.instanceMatrix.needsUpdate = true;
    weaponAuraMat.opacity = 0.32 + Math.sin(t * 9) * 0.1;
    trail.count = nt; mark.count = nm;
    trail.instanceMatrix.needsUpdate = mark.instanceMatrix.needsUpdate = true;

    // Enkidu
    const en = k.enkidu;
    enk.visible = !!en && !en.resolved;
    let nl = 0, nsp = 0;
    const putLink = () => { if (nl >= LINK_POOL) return; o.updateMatrix(); links.setMatrixAt(nl, o.matrix); o.scale.multiplyScalar(1.45); o.updateMatrix(); linkAura.setMatrixAt(nl, o.matrix); nl++; };
    const putSpear = (s2: number) => { if (nsp >= SPEAR_POOL) return; o.scale.setScalar(s2); o.updateMatrix(); spears.setMatrixAt(nsp, o.matrix); o.scale.setScalar(s2 * 1.35); o.updateMatrix(); spearAura.setMatrixAt(nsp, o.matrix); nsp++; };
    if (en) {
      const r = KING.enkidu.r;
      enk.position.set(en.x, 0, en.z);
      enk.scale.setScalar(r);
      const warnK = Math.min(1, en.t / KING.enkidu.warn);
      enkCircle.rotation.y = t * 1.5;
      enkFill.scale.setScalar(en.resolved ? 1 : warnK);
      (enkRing.material as THREE.MeshBasicMaterial).opacity = 0.6 + Math.sin(t * 18) * 0.35;
      if (en.bind > 0) {
        // portal jangkar muncul di udara, rantai melesat dengan kepala tombak lalu mengikat
        const el = KING.enkidu.bind - en.bind;
        const shoot = Math.min(1, el / 0.35);
        const vis = Math.min(1, en.bind / 0.3);
        linkMat.opacity = spearMat.opacity = vis;
        const ex = g.p.x, ey = g.p.y + 1, ez = g.p.z;
        for (let c = 0; c < CHAINS; c++) {
          const a = (c / CHAINS) * TAU + 0.4;
          const ax = ex + Math.cos(a) * 5, ay = 2.4 + (c % 3) * 0.9, az = ez + Math.sin(a) * 5;
          portal(ax, ay, az, ex - ax, 0, ez - az, 0.75 * Math.min(1, el / 0.25) * vis);
          const dx = ex - ax, dy = ey - ay, dz = ez - az, len = Math.hypot(dx, dy, dz) || 1;
          const spacing = Math.max(0.27, len / 47), N = Math.min(LINKS, Math.floor((len * shoot) / spacing) + 1);
          for (let i = 0; i < N && nl < LINK_POOL; i++) {
            const u = Math.min(shoot, (i * spacing) / len), sag = Math.sin(u * PI) * 0.3 * (1 - shoot * 0.7);
            o.position.set(ax + dx * u, ay + dy * u - sag, az + dz * u);
            v.set(ex, ey, ez); o.lookAt(v); o.rotateY(PI / 2); o.rotateX(i % 2 ? PI / 2 : 0);
            o.scale.setScalar(1); putLink();
          }
          o.position.set(ax + dx * shoot, ay + dy * shoot, az + dz * shoot);
          v.set(o.position.x + dx, o.position.y + dy, o.position.z + dz); o.lookAt(v);
          putSpear(1.2);
        }
      }
    }
    // Rantai Enkidu: Perburuan — rantai meliuk seperti ular mengejar pemain dari segala sisi, lalu melilit brutal
    const hu = k.hunt;
    if (hu) {
      linkMat.opacity = spearMat.opacity = 1;
      const hsk = k.sk;
      const openK = hsk ? Math.min(1, hsk.t / 0.35) : 1;
      hu.chains.forEach((ch, ci) => {
        const dx = ch.x - ch.ax, dy = ch.y - ch.ay, dz = ch.z - ch.az, len = Math.hypot(dx, dy, dz);
        portal(ch.ax, ch.ay, ch.az, len > 0.05 ? dx : g.p.x - ch.ax, len > 0.05 ? dy : 0, len > 0.05 ? dz : g.p.z - ch.az, 0.85 * openK);
        if (!ch.on || len < 0.2) return;
        const hl = Math.hypot(dx, dz) || 1, sx = -dz / hl, sz = dx / hl;
        const spacing = 0.29, N = Math.min(140, Math.floor(len / spacing) + 1);
        for (let i = 0; i < N && nl < LINK_POOL; i++) {
          const u = (i * spacing) / len;
          const wave = Math.sin(u * PI * 3 - t * 14 + ci) * 0.4 * Math.sin(u * PI) * (hu.caught ? 0.25 : 1);
          o.position.set(ch.ax + dx * u + sx * wave, ch.ay + dy * u + Math.cos(u * PI * 2 + t * 9 + ci) * 0.15, ch.az + dz * u + sz * wave);
          v.set(ch.x, ch.y, ch.z); o.lookAt(v); o.rotateY(PI / 2); o.rotateX(i % 2 ? PI / 2 : 0);
          o.scale.setScalar(1); putLink();
        }
        o.position.set(ch.x, ch.y, ch.z);
        if (hu.caught) v.set(g.p.x, ch.y, g.p.z); else v.set(ch.x + ch.vx, ch.y + ch.vy, ch.z + ch.vz);
        o.lookAt(v);
        putSpear(1.25);
      });
      if (hu.caught) {
        // lilitan rantai emas melingkari tubuh pemain
        for (let c2 = 0; c2 < 3; c2++) for (let j = 0; j < 16 && nl < LINK_POOL; j++) {
          const a = (j / 16) * TAU + t * 3 * (c2 % 2 ? -1 : 1);
          const px = g.p.x + Math.cos(a) * 0.62, py = g.p.y + 0.45 + c2 * 0.55, pz = g.p.z + Math.sin(a) * 0.62;
          o.position.set(px, py, pz);
          v.set(g.p.x + Math.cos(a + 0.3) * 0.62, py, g.p.z + Math.sin(a + 0.3) * 0.62); o.lookAt(v); o.rotateY(PI / 2); o.rotateX(j % 2 ? PI / 2 : 0);
          o.scale.setScalar(0.85); putLink();
        }
      }
    }
    spears.count = spearAura.count = nsp; spears.instanceMatrix.needsUpdate = spearAura.instanceMatrix.needsUpdate = true;
    // (Mahkota portal di belakang Gilgamesh saat Enuma Elish dihapus: langit badai & petir menggantikannya)
    for (const m of [portalRing, portalDisc, portalCore]) { m.count = n; m.instanceMatrix.needsUpdate = true; }
    links.count = linkAura.count = nl; links.instanceMatrix.needsUpdate = linkAura.instanceMatrix.needsUpdate = true;
    linkAuraMat.opacity = 0.3 + Math.sin(t * 8) * 0.08;

    // Posisi dunia model Gilgamesh (rig mengisi kingAnchor tiap frame); cadangan bila belum tersedia
    const S = KING.modelScale;
    const anc = boss && kingAnchor.ok ? kingAnchor : null;
    const feetY = anc ? anc.feet.y : boss ? boss.y * S : 0;
    const chX = anc ? anc.chest.x : boss?.x ?? 0, chY = anc ? anc.chest.y : feetY + 2.4, chZ = anc ? anc.chest.z : boss?.z ?? 0;

    // Enuma Elish
    const ea = k.enuma;
    safe.visible = !!ea;
    danger.visible = dangerFill.visible = !!ea && !ea.done;
    // Pusaran Ea hanya saat tebasan dilepaskan (tidak ada lagi warna merah di bawah pijakan saat terbang biasa)
    vortex.visible = !!ea && ea.done;
    if (ea) {
      const sr = KING.enuma.safeR;
      safe.position.set(ea.sx, 0, ea.sz);
      safe.scale.set(sr, 1, sr);
      safeDisc.rotation.y = -t * 0.8;
      (safeWall.material as THREE.MeshBasicMaterial).opacity = 0.16 + Math.sin(t * 6) * 0.06;
      const ch = Math.min(1, ea.t / KING.enuma.charge);
      danger.scale.setScalar(AR);
      dangerFill.scale.setScalar(AR);
      (dangerFill.material as THREE.MeshBasicMaterial).opacity = 0.06 + ch * 0.16 + Math.sin(t * 10) * 0.03;
      vortex.position.set(ea.x, 0, ea.z);
      vortex.scale.set(2.6 + ch, Math.max(0.6, feetY / 26), 2.6 + ch);
    }
    vParts.forEach((m, i) => { m.rotation.y = t * (i % 2 ? -6 : 8); });

    // ---- Sinematik Enuma Elish: terbang tinggi, aura merah, Ea diangkat dengan petir di ujungnya,
    //      pusaran galaksi merah-hitam berpetir di bawah kaki sebagai pijakan, lalu Ea diayunkan ----
    const nn = k.enuma;
    eaCine.visible = false; // tidak ada apa pun di belakang Gilgamesh
    floorSigil.visible = false;
    streaks.visible = storm.visible = !!nn && !!boss;
    const struck = !!nn && nn.t >= KING.enuma.charge;
    pillar.visible = pillarCore.visible = shock.visible = shock2.visible = flash.visible = struck;
    const galOn = !!nn && !!boss && nn.t < KING.enuma.charge + 0.9;
    galaxy.visible = galOn;
    if (nn && boss) {
      const ch = Math.min(1, nn.t / KING.enuma.charge);
      const cx = chX, cy = chY, cz = chZ;
      const tipX = anc ? anc.tip.x : cx, tipY = anc ? anc.tip.y : cy + 2.4, tipZ = anc ? anc.tip.z : cz;
      const u = struck ? Math.min(1, (nn.t - KING.enuma.charge) / 0.9) : 0;
      // awan badai berputar di atas
      storm.position.set(0, 0, 0);
      cloudMat.opacity = Math.min(0.85, ch * 1.3);
      cloudRed.opacity = (0.18 + ch * 0.4) * (0.6 + Math.random() * 0.4) + (struck ? (1 - u) * 0.5 : 0);
      clouds.forEach((c, i) => {
        const a = c.a + t * (0.12 + (i % 3) * 0.05);
        c.s.position.set(cx + Math.cos(a) * c.r * (0.5 + ch * 0.6), tipY + 3 + c.h, cz + Math.sin(a) * c.r * (0.5 + ch * 0.6));
        c.s.scale.setScalar(c.z * (0.5 + ch * 0.7));
      });
      // aura merah membungkus tubuh Gilgamesh
      darkAura.position.set(cx, cy, cz); darkAura.scale.set(1.4 + ch * 0.9, 2.2 + ch * 1.1, 1.4 + ch * 0.9);
      (darkAura.material as THREE.MeshBasicMaterial).opacity = Math.min(0.35, ch * 0.5) * (struck ? 1 - u : 1);
      redAura.position.set(cx, cy, cz); redAura.material.opacity = Math.min(0.9, ch * 1.2) * (0.75 + Math.sin(t * 17) * 0.25);
      redAura.scale.setScalar(6 + ch * 5 + Math.sin(t * 9) * 0.6);
      redAura2.position.set(cx, cy, cz); redAura2.material.opacity = ch * 0.45; redAura2.scale.setScalar(12 + ch * 9);
      auraRings.forEach((m, i) => {
        m.position.set(cx, cy - 0.6 + i * 0.6, cz);
        m.rotation.set(PI / 2 + Math.sin(t * 1.3 + i) * 0.35, t * (i % 2 ? -2.5 : 3), Math.cos(t * 1.1 + i) * 0.3);
        m.scale.setScalar(0.6 + ch * 0.6);
        (m.material as THREE.MeshBasicMaterial).opacity = Math.min(i === 1 ? 0.7 : 0.85, ch * 1.4);
      });
      // garis badai merah berputar mengelilingi ujung Ea
      for (let i = 0; i < STREAKS; i++) {
        const a = (i / STREAKS) * TAU + t * (3 + ch * 6), rr = 1.2 + (i % 6) * 0.55 * (0.5 + ch), yy = tipY - 1.5 + ((i * 7) % 13) * 0.3;
        o.position.set(tipX + Math.cos(a) * rr, yy, tipZ + Math.sin(a) * rr);
        v.set(tipX + Math.cos(a + 0.5) * rr, yy + 0.4, tipZ + Math.sin(a + 0.5) * rr); o.lookAt(v);
        o.scale.set(1, 1, 1.5 + ch * 3); o.updateMatrix(); streaks.setMatrixAt(i, o.matrix);
      }
      streaks.count = STREAKS; streaks.instanceMatrix.needsUpdate = true;
      // pusaran galaksi di bawah kaki
      gR = 2.2 + ch * 6.5 + Math.sin(t * 3) * 0.15; gY = feetY - 0.12; gX = anc ? anc.feet.x : boss.x; gZ = anc ? anc.feet.z : boss.z;
      if (galOn) {
        const fade = struck ? 1 - u : Math.min(1, ch * 3);
        galaxy.position.set(gX, gY, gZ);
        galDark.scale.setScalar(gR * 1.15); galRed.scale.setScalar(gR); galRed2.scale.setScalar(gR * 0.7);
        galDark.rotation.y = t * 0.5; galRed.rotation.y = t * 1.4; galRed2.rotation.y = -t * 2.3;
        galDarkMat.opacity = 0.85 * fade; galRedMat.opacity = 0.95 * fade; galRed2Mat.opacity = 0.6 * fade;
        galRim.scale.setScalar(gR); (galRim.material as THREE.MeshBasicMaterial).opacity = (0.5 + Math.sin(t * 14) * 0.3) * fade;
        galCore.material.opacity = 0.8 * fade; galCore.scale.setScalar(2 + ch * 3);
      }
      // petir berpusat di ujung Ea
      boltT -= 1 / 60;
      if (boltT <= 0) { rebuildBolts(tipX, tipY, tipZ, ch, struck && u < 0.6); boltT = 0.05 + Math.random() * 0.06; }
      let nb = 0;
      const flick = 0.55 + Math.random() * 0.45;
      for (let b = 0; b < boltN; b++) for (let i = 0; i < SEG; i++) {
        const o3 = (b * (SEG + 1) + i) * 3;
        o.position.set(boltPts[o3]!, boltPts[o3 + 1]!, boltPts[o3 + 2]!);
        v.set(boltPts[o3 + 3]!, boltPts[o3 + 4]!, boltPts[o3 + 5]!);
        const len = o.position.distanceTo(v);
        o.lookAt(v);
        o.scale.set(boltW[b]!, boltW[b]!, len); o.updateMatrix(); boltCore.setMatrixAt(nb, o.matrix);
        o.scale.set(boltW[b]! * 4, boltW[b]! * 4, len); o.updateMatrix(); boltGlow.setMatrixAt(nb, o.matrix);
        nb++;
      }
      boltCore.count = boltGlow.count = nb;
      boltCore.instanceMatrix.needsUpdate = boltGlow.instanceMatrix.needsUpdate = true;
      (boltCore.material as THREE.MeshBasicMaterial).opacity = Math.min(1, 0.4 + ch) * flick;
      (boltGlow.material as THREE.MeshBasicMaterial).opacity = Math.min(0.55, 0.15 + ch * 0.45) * flick;
      skyFlash.position.set(tipX, tipY + 6, tipZ);
      skyFlash.material.opacity = Math.random() < 0.08 + ch * 0.12 ? 0.25 + ch * 0.25 : skyFlash.material.opacity * 0.8;
      if (struck) {
        // Ea diayunkan: pilar merah dari ujung Ea menghantam tanah + gelombang kejut
        const top = Math.max(tipY, feetY + 1);
        pillar.position.set(nn.x, top / 2, nn.z); pillarCore.position.set(nn.x, top / 2, nn.z);
        pillar.scale.set(4 + u * 9, top / 160, 4 + u * 9); pillarCore.scale.set(3 + u * 4, top / 160, 3 + u * 4); pillar.rotation.y = t * 4;
        pillarMat.opacity = (1 - u) * 0.9; (pillarCore.material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.8;
        shock.position.set(nn.x, 2.5, nn.z); shock.scale.set(2 + u * 38, 1 + u * 2, 2 + u * 38);
        shockMat.opacity = (1 - u) * 0.7;
        shock2.position.set(nn.x, 0.15, nn.z); shock2.scale.setScalar(2 + u * 45);
        shock2Mat.opacity = (1 - u) * 0.9;
        flash.position.set(nn.x, 6, nn.z); flash.material.opacity = (1 - u) * (1 - u) * 0.9;
      }
    } else { streaks.count = 0; boltCore.count = boltGlow.count = 0; }

    // ---- Merodach: garis jalur terjangan saat membidik, jejak tebasan emas saat menerjang ----
    const sk = k.sk;
    const MC = KING.merodach, mt2 = MC.descend + MC.draw, mt3 = mt2 + MC.aim, mt4 = mt3 + MC.dash;
    const mer = sk?.kind === 4 && boss ? sk : null;
    const aiming = !!mer && mer.t >= mt2 - 0.2 && mer.t < mt3;
    merLane.visible = merEdges[0]!.visible = merEdges[1]!.visible = aiming;
    if (mer && boss && aiming) {
      const yaw = Math.atan2(mer.dx, mer.dz), L = MC.len;
      merLane.position.set(boss.x, 0.085, boss.z); merLane.rotation.set(0, yaw, 0); merLane.scale.set(MC.w * 2, 1, L);
      const locked = mer.t >= mt3 - MC.lock;
      merLaneMat.opacity = locked ? 0.42 + Math.sin(t * 40) * 0.15 : 0.18 + Math.sin(t * 12) * 0.06;
      merEdges.forEach((m, i) => { const sd = i ? -1 : 1; m.position.set(boss.x + Math.cos(yaw) * MC.w * sd, 0.09, boss.z - Math.sin(yaw) * MC.w * sd); m.rotation.set(0, yaw, 0); m.scale.set(0.14, 1, L); });
    }
    const trailOn = !!mer && mer.t >= mt3 && mer.t < mt4 + 0.45 && mer.gap > 0;
    merTrail.visible = trailOn;
    if (mer && boss && trailOn) {
      const u = Math.min(1, (mer.t - mt3) / 0.45 - MC.dash / 0.45 + 1);
      o.position.set(mer.sx, 1.3, mer.sz); v.set(boss.x, 1.3, boss.z);
      const L = Math.max(0.1, o.position.distanceTo(v)); o.lookAt(v);
      o.scale.set(0.5 * (1 - u * 0.6), 1.4 * (1 - u * 0.5), L); o.updateMatrix(); merTrail.matrix.copy(o.matrix); merTrail.matrixAutoUpdate = false;
      merTrailMat.opacity = mer.t < mt4 ? 0.75 : 0.75 * (1 - (mer.t - mt4) / 0.45);
    }
    // aura emas membesar saat mencabut & membidik, meledak saat menerjang; bayangan emas di sepanjang jalur
    const merOn = !!mer && !!boss && mer.t > MC.descend;
    merAura.visible = merAura2.visible = merOn;
    let nmd = 0;
    if (mer && boss && merOn) {
      const ch = Math.min(1, (mer.t - MC.descend) / (MC.draw + MC.aim));
      const dashing = mer.t >= mt3 && mer.t < mt4;
      const after = mer.t >= mt4 ? Math.max(0, 1 - (mer.t - mt4) / 0.6) : 1;
      merAura.position.set(chX, chY, chZ); merAura.material.opacity = (0.25 + ch * 0.4 + (dashing ? 0.25 : 0)) * after; merAura.scale.setScalar((3 + ch * 3 + (dashing ? 2 : 0)) * (1 + Math.sin(t * 12) * 0.06));
      merAura2.position.set(chX, chY, chZ); merAura2.material.opacity = (0.4 + ch * 0.4) * after; merAura2.scale.setScalar(1.6 + ch * 1.2);
      // garis-garis angin emas tersedot ke tubuh saat mengisi, lalu menyembur ke belakang saat menerjang
      for (let i = 0; i < 24; i++) {
        const f = ((i / 24) + t * (dashing ? 3 : 1.2)) % 1, a = i * 2.4 + t * 2;
        const rr = dashing ? 0.6 + f * 1.4 : (1 - f) * 3.2 + 0.4;
        const back = dashing ? f * 4 : 0;
        o.position.set(chX + Math.cos(a) * rr - mer.dx * back, chY - 1 + (i % 5) * 0.45, chZ + Math.sin(a) * rr - mer.dz * back);
        if (dashing) v.set(o.position.x - mer.dx, o.position.y, o.position.z - mer.dz); else v.set(chX, chY, chZ);
        o.lookAt(v); const sc = (dashing ? 1.6 : 0.8) * after * (0.3 + ch); o.scale.set(1, 1, sc + 0.01); o.updateMatrix(); merDust.setMatrixAt(nmd++, o.matrix);
      }
    }
    merDust.count = nmd; merDust.instanceMatrix.needsUpdate = true;
    const ghostOn = !!mer && !!boss && mer.t >= mt3 && mer.t < mt4 + 0.5 && mer.gap > 0;
    merGhosts.forEach((sp, i) => {
      sp.visible = ghostOn;
      if (!ghostOn || !mer || !boss) return;
      const f = (i + 1) / (MER_GHOSTS + 1);
      sp.position.set(mer.sx + (boss.x - mer.sx) * f, 1.4, mer.sz + (boss.z - mer.sz) * f);
      const fade = mer.t < mt4 ? 1 : 1 - (mer.t - mt4) / 0.5;
      sp.material.opacity = 0.55 * fade * (0.5 + f * 0.5); sp.scale.setScalar(2.2 + f * 1.4);
    });
    const boomOn = !!mer && !!boss && mer.t >= mt3 && mer.t < mt3 + 0.45;
    merBoom.visible = boomOn;
    if (boomOn && mer && boss) {
      const u = (mer.t - mt3) / 0.45;
      merBoom.position.set(boss.x + mer.dx * 1.2, 1.4, boss.z + mer.dz * 1.2);
      merBoom.lookAt(merBoom.position.x + mer.dx, 1.4, merBoom.position.z + mer.dz);
      merBoom.scale.setScalar(1 + u * 3.5); merBoomMat.opacity = (1 - u) * 0.85;
    }
    // ---- Ig-Alima & Vimana: garis peringatan ----
    let ni = 0;
    lane.visible = false;
    if (sk?.kind === 7) {
      const c = KING.igalima, L = c.count * c.step + 2;
      lane.visible = true;
      lane.position.set(sk.x + sk.dx * (2.5 + L / 2 - c.step / 2), 0.08, sk.z + sk.dz * (2.5 + L / 2 - c.step / 2));
      lane.rotation.set(0, Math.atan2(sk.dx, sk.dz), 0); lane.scale.set(c.r * 2, 1, L);
      laneMat.opacity = 0.18 + Math.sin(t * 16) * 0.08;
      for (let i = sk.i; i < c.count && ni < IGMARK; i++) { o.position.set(sk.x + sk.dx * (2.5 + i * c.step), 0.1, sk.z + sk.dz * (2.5 + i * c.step)); o.rotation.set(0, 0, 0); o.scale.setScalar(c.r); o.updateMatrix(); igMarks.setMatrixAt(ni++, o.matrix); }
    } else if (sk?.kind === 5 && sk.t < KING.vimana.warn + KING.vimana.fly) {
      const c = KING.vimana;
      lane.visible = true;
      lane.position.set(sk.x + sk.dx * c.len / 2, 0.08, sk.z + sk.dz * c.len / 2);
      lane.rotation.set(0, Math.atan2(sk.dx, sk.dz), 0); lane.scale.set(c.strip * 2, 1, c.len + 6);
      laneMat.opacity = 0.14 + Math.sin(t * 12) * 0.06;
    }
    igMarks.count = ni; igMarks.instanceMatrix.needsUpdate = true;
    // ---- Penjara Babylon ----
    const pr = sk?.kind === 6 ? sk : null;
    gapGrp.visible = prisonRing.visible = !!pr;
    if (pr) {
      const R = KING.prison.r;
      gapGrp.position.set(pr.x + Math.cos(pr.gap) * R, 0, pr.z + Math.sin(pr.gap) * R);
      (gapBeam.material as THREE.MeshBasicMaterial).opacity = 0.25 + Math.sin(t * 10) * 0.12;
      prisonRing.position.set(pr.x, 0.09, pr.z); prisonRing.scale.setScalar(R);
    }
    // ---- Vimana ----
    const vm = k.vimana;
    vim.visible = !!vm && vm.on > 0.01;
    if (vm && vim.visible) {
      // posisi & arah sama persis dengan simulasi agar singgasana pas di bawah Gilgamesh
      vim.position.set(vm.x, vm.y, vm.z);
      vim.rotation.set(0, vm.yaw, Math.sin(t * 1.3) * 0.015);
      const on = Math.max(0.01, vm.on);
      vim.scale.setScalar(KING.vimana.size * (on < 1 ? 0.6 + on * 0.4 : 1));
      wings.forEach(({ g: w, side, base }, i) => { w.rotation.z = side * (base + Math.sin(t * 2.2 + i * 0.6) * 0.04); });
      wingMat.opacity = 0.93 * Math.min(1, on * 1.5);
      wingGlowMat.opacity = (0.18 + Math.sin(t * 5) * 0.08) * on;
      orbs.forEach(({ o: ob, i }) => {
        const a = (i / 6) * TAU + t * 0.35;
        ob.position.set(Math.cos(a) * 11, 2 + Math.sin(t * 1.7 + i) * 0.8, Math.sin(a) * 9 - 1);
        ob.material.opacity = (0.45 + Math.sin(t * 4 + i) * 0.15) * on;
      });
    }

    // ================= Fase 3: Ea belum full power + arena per fase =================
    const fdt = lastT < 0 ? 1 / 60 : Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
    na = 0;
    const eTx = anc ? anc.tip.x : chX, eTy = anc ? anc.tip.y : chY + 2, eTz = anc ? anc.tip.z : chZ;
    const esk = k.sk && k.sk.kind >= 10 && boss ? k.sk : null;
    // --- Ea: Gelombang Aura (cincin angin merah yang menyebar dari Gilgamesh) ---
    beamOuter.count = beamMid.count = beamCore.count = beamLine.count = beamEdge.count = 0;
    let nbr = 0;
    const AC = KING.eaAura;
    const auraSk = k.sk?.kind === 10 && boss ? k.sk : null;
    nda = 0;
    let nws = 0;
    waveSet.forEach((w, i) => {
      const wv = auraSk ? k.waves?.[i] : undefined;
      const on = !!wv && !!auraSk;
      w.wall.visible = w.core.visible = w.floor.visible = w.dark.visible = w.darkFloor.visible = on;
      if (!on || !wv || !auraSk) return;
      const fade = 1 - wv.r / AC.maxR;
      const h = 3.4 * (0.6 + fade * 0.4);
      // dinding hitam di luar, merah menyala di dalam, inti terang — gelombang aura Ea hitam-merah
      w.dark.position.set(auraSk.x, 0, auraSk.z); w.dark.scale.set(wv.r + 0.35, h * 1.15, wv.r + 0.35);
      w.wall.position.set(auraSk.x, 0, auraSk.z); w.wall.scale.set(wv.r, h, wv.r); w.wall.rotation.y = t * 2;
      w.core.position.set(auraSk.x, 0, auraSk.z); w.core.scale.set(wv.r * 0.985, h * 0.4, wv.r * 0.985);
      w.floor.position.set(auraSk.x, 0.09, auraSk.z); w.floor.scale.setScalar(wv.r + AC.w * 0.5);
      w.darkFloor.position.set(auraSk.x, 0.085, auraSk.z); w.darkFloor.scale.setScalar(wv.r + AC.w * 0.5);
      w.darkWallMat.opacity = 0.6 * fade; w.wallMat.opacity = 0.6 * fade; w.coreMat.opacity = 0.5 * fade; w.floorMat.opacity = 0.8 * fade; w.darkFloorMat.opacity = 0.7 * fade;
      // duri aura merah-hitam menyembul berdenyut di sepanjang muka gelombang
      const NSP = Math.min(48, Math.floor(wv.r * 2.2) + 10);
      for (let j = 0; j < NSP && nws < WSPIKE; j++) {
        const a = (j / NSP) * TAU + i * 0.4 + t * 0.6, fl = 0.55 + 0.45 * Math.abs(Math.sin(t * 9 + j * 1.7));
        const sh = h * (0.7 + (j % 3) * 0.3) * fl;
        o.position.set(auraSk.x + Math.cos(a) * wv.r, 0, auraSk.z + Math.sin(a) * wv.r);
        o.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
        o.scale.set(1, sh, 1); o.updateMatrix(); waveSpike.setMatrixAt(nws, o.matrix);
        o.scale.set(1.15, sh * 1.1, 1.15); o.updateMatrix(); waveSpikeDark.setMatrixAt(nws, o.matrix);
        nws++;
      }
      // petir hitam & merah merambat di puncak dinding gelombang (lebih banyak)
      for (let j = 0; j < 6; j++) {
        const a0 = Math.random() * TAU, a1 = a0 + 0.35 + Math.random() * 0.4;
        const x0 = auraSk.x + Math.cos(a0) * wv.r, z0 = auraSk.z + Math.sin(a0) * wv.r, x1 = auraSk.x + Math.cos(a1) * wv.r, z1 = auraSk.z + Math.sin(a1) * wv.r;
        if (j < 2) arc(x0, h, z0, x1, h * (0.3 + Math.random() * 0.7), z1, 0.05, 1.2);
        else darkArc(x0, h * Math.random(), z0, x1, h, z1, 0.05);
      }
    });
    waveSpike.count = waveSpikeDark.count = nws; waveSpike.instanceMatrix.needsUpdate = waveSpikeDark.instanceMatrix.needsUpdate = true;
    (waveSpike.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(t * 20) * 0.15;
    {
      const on = !!auraSk && !!boss;
      auraVortexDark.visible = auraVortexRed.visible = auraBodyDark.visible = auraBodyRed.visible = on;
      let nas = 0;
      if (on && auraSk && boss) {
        const ch = Math.min(1, auraSk.t / AC.charge);
        const end = auraSk.i >= AC.waves && !(k.waves?.length) ? 0 : 1;
        const R = (4 + ch * 8) * (0.96 + Math.sin(t * 6) * 0.04);
        auraVortexDark.position.set(boss.x, 0.07, boss.z); auraVortexDark.rotation.set(-PI / 2, 0, t * 1.2); auraVortexDark.scale.setScalar(R * 1.15);
        auraVortexRed.position.set(boss.x, 0.08, boss.z); auraVortexRed.rotation.set(-PI / 2, 0, -t * 2.2); auraVortexRed.scale.setScalar(R);
        (auraVortexDark.material as THREE.MeshBasicMaterial).opacity = 0.9 * ch * end;
        (auraVortexRed.material as THREE.MeshBasicMaterial).opacity = 0.85 * ch * end;
        // selubung aura di tubuh
        auraBodyDark.position.set(chX, chY, chZ); auraBodyDark.material.opacity = 0.7 * ch * end; auraBodyDark.scale.setScalar(7 + ch * 4 + Math.sin(t * 5) * 0.5);
        auraBodyRed.position.set(chX, chY, chZ); auraBodyRed.material.opacity = (0.55 + Math.sin(t * 16) * 0.12) * ch * end; auraBodyRed.scale.setScalar(8 + ch * 5);
        // arus aura berpilin keluar dari dada → lantai pusaran (mengalir terus ke luar = aura dilepaskan)
        if (end) for (let l = 0; l < AST_L; l++) {
          for (let si = 0; si < AST_S; si++) {
            const u = ((si / AST_S) + t * 0.7 + l * 0.13) % 1, du = 0.06;
            const pt = (uu: number) => {
              const a = (l / AST_L) * TAU + uu * 2.8 + t * 1.6, r = 0.8 + uu * R * 0.95;
              return [boss.x + Math.cos(a) * r, chY * (1 - uu) ** 1.6 + 0.25, boss.z + Math.sin(a) * r] as const;
            };
            const [x0, y0, z0] = pt(u), [x1, y1, z1] = pt(Math.min(1, u + du));
            o.position.set(x0, y0, z0); v.set(x1, y1, z1); const L = o.position.distanceTo(v) + 0.05; o.lookAt(v);
            const w = (0.45 + u * 1.0) * ch * (1 - u * 0.35);
            o.scale.set(w, w, L); o.updateMatrix();
            auraStream.setMatrixAt(nas, o.matrix); auraStreamDark.setMatrixAt(nas, o.matrix); nas++;
          }
        }
        (auraStream.material as THREE.MeshBasicMaterial).opacity = (0.7 + Math.sin(t * 22) * 0.12) * ch * end;
        (auraStreamDark.material as THREE.MeshBasicMaterial).opacity = 0.3 * ch * end;
        // petir hitam-merah menyambar dari langit & menjalar di permukaan pusaran
        if (end) for (let j = 0; j < 6; j++) {
          const a = Math.random() * TAU, rr = R * (0.3 + Math.random() * 0.7);
          if (j === 0) arc(boss.x + Math.cos(a) * rr, 22, boss.z + Math.sin(a) * rr, boss.x + Math.cos(a) * rr * 0.6, 0.1, boss.z + Math.sin(a) * rr * 0.6, 0.08, 2.5);
          else darkArc(boss.x, 0.15, boss.z, boss.x + Math.cos(a) * rr, 0.15 + Math.random() * 1.5, boss.z + Math.sin(a) * rr, 0.06);
        }
      }
      auraStream.count = auraStreamDark.count = nas; auraStream.instanceMatrix.needsUpdate = auraStreamDark.instanceMatrix.needsUpdate = true;
    }
    if (auraSk && boss) {
      // cincin angin berputar di bilah Ea selama mengisi & melepas gelombang
      const ch = Math.min(1, auraSk.t / AC.charge);
      for (let r = 0; r < 6 && nbr < MAX_BEAMS * 4; r++) {
        o.position.set(eTx, eTy - r * 0.5, eTz); o.rotation.set(PI / 2 + Math.sin(t * 3 + r) * 0.3, t * (r % 2 ? -6 : 7), 0);
        const rs = (0.6 + r * 0.35) * (0.5 + ch * 0.6); o.scale.set(rs, rs, rs); o.updateMatrix(); beamRing.setMatrixAt(nbr++, o.matrix);
      }
      // gelombang tekanan angin di permukaan lantai di bawah Gilgamesh
      for (let r = 0; r < 4 && nbr < MAX_BEAMS * 4; r++) {
        const f = (t * 0.9 + r / 4) % 1;
        o.position.set(boss.x, 0.2 + f * 0.6, boss.z); o.rotation.set(PI / 2, 0, t + r);
        const rs = 1 + f * 5 * ch; o.scale.set(rs, rs, rs * 2); o.updateMatrix(); beamRing.setMatrixAt(nbr++, o.matrix);
      }
    }
    beamRing.count = nbr;
    for (const m of [beamOuter, beamMid, beamCore, beamRing, beamLine, beamEdge]) m.instanceMatrix.needsUpdate = true;
    // pendar di ujung Ea selama skill Ea
    tipGlow.visible = tipGlow2.visible = !!esk;
    if (esk) {
      tipGlow.position.set(eTx, eTy, eTz); tipGlow2.position.set(eTx, eTy, eTz);
      tipGlow.material.opacity = 0.7 + Math.sin(t * 30) * 0.2; tipGlow.scale.setScalar(3.5 + Math.sin(t * 13) * 0.6);
      tipGlow2.material.opacity = 0.9;
      const tipN = esk.kind === 10 || esk.kind === 12 ? 1 : 3;
      for (let i = 0; i < tipN; i++) { const a = Math.random() * TAU, r = 0.8 + Math.random() * 1.8; arc(eTx, eTy, eTz, eTx + Math.cos(a) * r, eTy + (Math.random() - 0.4) * 2.2, eTz + Math.sin(a) * r, 0.045, 0.5); }
    }
    // --- badai petir purba ---
    const SC = KING.eaStorm;
    const storming = !!esk && esk.kind === 11;
    stormRing.visible = stormFill.visible = stormAura.visible = storming;
    if (storming && boss) {
      const bx = boss.x, bz = boss.z;
      stormRing.position.set(bx, 0.1, bz); stormRing.scale.setScalar(SC.auraR);
      (stormRing.material as THREE.MeshBasicMaterial).opacity = 0.65 + Math.sin(t * 20) * 0.25;
      stormFill.position.set(bx, 0.06, bz); stormFill.scale.setScalar(SC.auraR);
      (stormFill.material as THREE.MeshBasicMaterial).opacity = 0.14 + Math.sin(t * 9) * 0.05;
      stormAura.position.set(chX, chY, chZ); stormAura.material.opacity = 0.75 + Math.random() * 0.2; stormAura.scale.setScalar(8 + Math.sin(t * 11) * 1.2);
      // aura listrik: busur dari tubuh ke sekeliling & ke lantai lingkaran aura
      for (let i = 0; i < 5; i++) { const a = Math.random() * TAU, r = 1.5 + Math.random() * 3; arc(chX, chY, chZ, chX + Math.cos(a) * r, chY + (Math.random() - 0.5) * 4, chZ + Math.sin(a) * r, 0.06, 0.9); }
      for (let i = 0; i < 2; i++) { const a = Math.random() * TAU; arc(eTx, eTy, eTz, bx + Math.cos(a) * SC.auraR, 0.1, bz + Math.sin(a) * SC.auraR, 0.09); }
    }
    let nst = 0, nsg = 0;
    for (const st of k.strikes ?? []) {
      if (nst >= MAX_STRIKES) break;
      if (!st.done) {
        const u = Math.min(1, st.t / SC.warn);
        o.position.set(st.x, 0.09, st.z); o.rotation.set(0, 0, 0); o.scale.setScalar(SC.r); o.updateMatrix(); strikeRing.setMatrixAt(nst, o.matrix);
        o.scale.setScalar(SC.r * (0.15 + 0.85 * u)); o.updateMatrix(); strikeFill.setMatrixAt(nst, o.matrix);
        nst++;
      } else {
        const u = Math.min(1, (st.t - SC.warn) / 0.45);
        if (u < 0.75) { arc(st.x + (Math.random() - 0.5) * 3, 34, st.z + (Math.random() - 0.5) * 3, st.x, 0.05, st.z, 0.16 * (1 - u) + 0.04, 3.2); arc(eTx, eTy, eTz, st.x, 0.1, st.z, 0.05, 2.2); }
        if (nsg < MAX_STRIKES) { o.position.set(st.x, 1.2, st.z); o.quaternion.copy(camQ); const gs = (1 - u) * 9 + 0.01; o.scale.set(gs, gs, gs); o.updateMatrix(); strikeGlow.setMatrixAt(nsg++, o.matrix); }
      }
    }
    strikeRing.count = strikeFill.count = nst; strikeGlow.count = nsg;
    strikeRing.instanceMatrix.needsUpdate = strikeFill.instanceMatrix.needsUpdate = strikeGlow.instanceMatrix.needsUpdate = true;
    (strikeRing.material as THREE.MeshBasicMaterial).opacity = 0.6 + Math.sin(t * 24) * 0.3;

    // --- Pemisah Langit & Bumi: aura angin merah berpusar (Fate/Zero), bilah angin, tanah terbelah ---
    const SD = KING.sunder;
    // aura angin merah Ea dipakai bersama oleh Pemisah Langit & Bumi (12) dan Gelombang Aura (10)
    const su = (k.sk?.kind === 12 || k.sk?.kind === 10) && boss ? k.sk : null;
    const isSunder = su?.kind === 12;
    const chargeT = isSunder ? SD.charge : KING.eaAura.charge;
    sun.visible = !!su;
    let nw = 0, nsp2 = 0, nbr2 = 0;
    // kipas peringatan di lantai selama Ea mengisi kekuatan
    const fanOn = !!su && isSunder && !!boss && su.t < SD.charge;
    fan.visible = fanEdge.visible = fanOn;
    if (fanOn && su && boss) {
      if (fanArc !== SD.arc) {
        fanArc = SD.arc;
        fan.geometry.dispose(); fan.geometry = new THREE.RingGeometry(SD.inner, SD.len, 64, 1, 0, SD.arc);
        fanEdge.geometry.dispose(); fanEdge.geometry = new THREE.RingGeometry(SD.len - 0.5, SD.len, 64, 1, 0, SD.arc);
      }
      const maxA = su.dx > 0 ? su.sx + SD.arc : su.sx;
      fanPivot.position.set(boss.x, 0, boss.z); fanPivot.rotation.set(0, -maxA, 0);
      const u = su.t / SD.charge;
      fanMat.opacity = (0.08 + u * 0.14) * (0.85 + Math.sin(t * 10) * 0.15);
      fanEdgeMat.opacity = 0.35 + u * 0.4;
    }
    if (su && boss) {
      const ch = Math.min(1, su.t / chargeT), sweeping = isSunder && su.t >= SD.charge && su.t < SD.charge + SD.sweep;
      const after = isSunder
        ? (su.t >= SD.charge + SD.sweep ? Math.min(1, (su.t - SD.charge - SD.sweep) / 0.6) : 0)
        : (su.i >= KING.eaAura.waves && !(k.waves?.length) ? 1 : 0);
      const fade = 1 - after;
      sunAura.position.set(chX, chY, chZ); sunAura.material.opacity = (0.35 + ch * 0.45) * fade * (0.85 + Math.sin(t * 13) * 0.15); sunAura.scale.setScalar(5 + ch * 5 + Math.sin(t * 7) * 0.5);
      sunAura2.position.set(chX, chY, chZ); sunAura2.material.opacity = (0.3 + ch * 0.3) * fade; sunAura2.scale.setScalar(3 + ch * 2);
      sunTip.position.set(eTx, eTy, eTz); sunTip.material.opacity = (0.5 + ch * 0.5) * fade; sunTip.scale.setScalar(1.8 + ch * 2.4 + Math.sin(t * 30) * 0.3);
      // angin merah berpusar naik membungkus tubuh & Ea (heliks)
      for (let i = 0; i < SUNW; i++) {
        const lane2 = i % 4, f = ((i / SUNW) + t * (0.6 + ch * 0.8)) % 1;
        const a = f * TAU * 3 + lane2 * (TAU / 4) + t * (4 + ch * 6) * (lane2 % 2 ? -1 : 1);
        const rr2 = (1.1 + lane2 * 0.45) * (0.7 + ch * 0.6) * (1 - f * 0.35);
        const yy = (anc ? anc.feet.y : feetY) + f * 5.5;
        o.position.set(chX + Math.cos(a) * rr2, yy, chZ + Math.sin(a) * rr2);
        v.set(chX + Math.cos(a + 0.4) * rr2, yy + 0.25, chZ + Math.sin(a + 0.4) * rr2); o.lookAt(v);
        o.scale.set(1, 1, (1.2 + ch * 1.6) * fade + 0.01); o.updateMatrix();
        if (i % 3) sunWind.setMatrixAt(nw++, o.matrix); else sunWind2.setMatrixAt(nsp2++, o.matrix);
      }
      (sunWind.material as THREE.MeshBasicMaterial).opacity = (0.35 + ch * 0.45) * fade;
      (sunWind2.material as THREE.MeshBasicMaterial).opacity = (0.4 + ch * 0.4) * fade;
      // cincin tekanan angin berputar di bilah Ea
      sunRings.forEach((m, i) => {
        m.position.set(eTx, eTy, eTz);
        m.rotation.set(PI / 2 + Math.sin(t * 2 + i) * 0.5, t * (i % 2 ? -7 : 9), Math.cos(t * 1.7 + i) * 0.5);
        m.scale.setScalar((0.8 + ch * 0.9) * (1 + Math.sin(t * 20 + i) * 0.06));
        (m.material as THREE.MeshBasicMaterial).opacity = (0.4 + ch * 0.5) * fade;
      });
      // REVISI Pemisah Langit & Bumi: aura hitam-merah menyelimuti tubuh + listrik kecil merah & hitam di sekitarnya
      sunDark.visible = sunBlood.visible = isSunder;
      if (!isSunder) sunPuffs.forEach((sp) => (sp.visible = false));
      if (isSunder) {
        const pw = (0.55 + ch * 0.45) * fade * (sweeping ? 1.15 : 1);
        sunDark.position.set(chX, chY, chZ); sunDarkMat.opacity = Math.min(0.85, 0.6 * pw); sunDark.scale.setScalar(9 + ch * 4 + Math.sin(t * 5) * 0.6);
        sunBlood.position.set(chX, chY, chZ); sunBlood.material.opacity = 0.55 * pw * (0.85 + Math.sin(t * 17) * 0.15); sunBlood.scale.setScalar(11 + ch * 5);
        // REVISI 2: petir dikurangi, aura merah-hitam diperbanyak (gumpalan aura berputar & naik di sekeliling tubuh)
        sunPuffs.forEach((sp, j) => {
          const dark = j % 2 === 0, ph = (t * 0.55 + j / sunPuffs.length) % 1;
          const a = (j / sunPuffs.length) * TAU + t * (dark ? 1.1 : -1.4), r = 1.6 + Math.sin(t * 2 + j) * 0.6 + ph * 1.4;
          sp.position.set(chX + Math.cos(a) * r, chY - 2 + ph * 5, chZ + Math.sin(a) * r);
          sp.material.opacity = (dark ? 0.75 : 0.6) * pw * Math.sin(ph * PI);
          sp.scale.setScalar((dark ? 4.2 : 3.4) * (0.7 + ph * 0.8));
          sp.visible = true;
        });
        for (let j = 0; j < 3; j++) {
          const a = Math.random() * TAU, r = 1.2 + Math.random() * 3.2, y = chY + (Math.random() - 0.5) * 4.5;
          const x0 = chX + Math.cos(a) * r * 0.4, z0 = chZ + Math.sin(a) * r * 0.4, x1 = chX + Math.cos(a + 0.8) * r, z1 = chZ + Math.sin(a + 0.8) * r;
          if (j < 1) arc(x0, y, z0, x1, y + (Math.random() - 0.5) * 2, z1, 0.03, 0.6);
          else darkArc(x0, y, z0, x1, y + (Math.random() - 0.5) * 2, z1, 0.04);
        }
        // listrik kecil di sepanjang bilah angin saat menyapu
        if (sweeping) {
          const u3 = (su.t - SD.charge) / SD.sweep, a3 = su.sx + su.dx * SD.arc * u3;
          for (let j = 0; j < 2; j++) {
            const f = Math.random(), bx = boss.x + Math.cos(a3) * SD.len * f, bz = boss.z + Math.sin(a3) * SD.len * f, by = eTy * (1 - f) + 0.2;
            const a = Math.random() * TAU, r = 1 + Math.random() * 2;
            if (j % 2) arc(bx, by, bz, bx + Math.cos(a) * r, by + (Math.random() - 0.2) * 2, bz + Math.sin(a) * r, 0.04, 0.8);
            else darkArc(bx, by, bz, bx + Math.cos(a) * r, by + Math.random() * 2, bz + Math.sin(a) * r, 0.04);
          }
        }
      }
      // bilah angin raksasa dari ujung Ea menyapu sepanjang sudut sapuan
      bladeOuter.visible = bladeMid.visible = bladeCore.visible = sweeping;
      if (sweeping) {
        const u2 = (su.t - SD.charge) / SD.sweep, a = su.sx + su.dx * SD.arc * u2;
        const ex = boss.x + Math.cos(a) * SD.len, ez = boss.z + Math.sin(a) * SD.len;
        o.position.set(eTx, eTy, eTz); v.set(ex, 0.2, ez); const L = o.position.distanceTo(v); o.lookAt(v);
        const wv = SD.w * (1 + Math.sin(t * 50) * 0.08);
        for (const [m, mul] of [[bladeOuter, 1.25], [bladeMid, 0.7], [bladeCore, 0.25]] as const) { o.scale.set(wv * mul, wv * mul * 0.55, L); o.updateMatrix(); m.matrix.copy(o.matrix); m.matrixAutoUpdate = false; }
        bladeOuterMat.opacity = 0.45; bladeMidMat.opacity = 0.55; bladeCoreMat.opacity = 0.95;
        if (sunLastT < 0 || t - sunLastT > 0.03) { sunTrail.push({ a, t }); sunLastT = t; }
        // cincin tekanan angin berputar mengalir sepanjang bilah (dari ujung Ea ke tanah)
        for (let r = 0; r < 12; r++) {
          const f = (t * 1.8 + r / 12) % 1;
          o.position.set(eTx + (ex - eTx) * f, eTy + (0.2 - eTy) * f, eTz + (ez - eTz) * f); o.lookAt(v); o.rotateZ(t * 9 + r);
          const rs = wv * (0.9 + f * 1.3); o.scale.set(rs, rs, rs); o.updateMatrix(); bladeRings.setMatrixAt(nbr2++, o.matrix);
        }
      }
    } else { bladeOuter.visible = bladeMid.visible = bladeCore.visible = false; sunDark.visible = sunBlood.visible = false; sunPuffs.forEach((sp) => (sp.visible = false)); if (sunTrail.length) sunTrail.length = 0; sunLastT = -1; }
    sunWind.count = nw; sunWind2.count = nsp2; sunWind.instanceMatrix.needsUpdate = sunWind2.instanceMatrix.needsUpdate = true;
    bladeRings.count = nbr2; bladeRings.instanceMatrix.needsUpdate = true;
    // jejak tanah terbelah: strip merah di lantai yang memudar perlahan
    let nts = 0;
    if (su && boss) for (const tr of sunTrail) {
      if (nts >= SUNT) break;
      const age = t - tr.t; if (age > 1.8) continue;
      o.position.set(boss.x + Math.cos(tr.a) * SD.inner, 0.07, boss.z + Math.sin(tr.a) * SD.inner);
      o.rotation.set(0, Math.atan2(Math.cos(tr.a), Math.sin(tr.a)), 0);
      o.scale.set(SD.w * 1.1 * Math.max(0.05, 1 - age / 1.8), 1, SD.len - SD.inner); o.updateMatrix(); sunStrip.setMatrixAt(nts++, o.matrix);
    }
    sunStrip.count = nts; sunStrip.instanceMatrix.needsUpdate = true;

    // --- Ea: Terjangan Raja Penakluk ---
    {
      const RC = KING.eaRush;
      const rs = k.sk?.kind === 13 && boss ? k.sk : null;
      const cyc = RC.aim + RC.dash + RC.gap, u = rs ? rs.t % cyc : 0, j = rs ? Math.floor(rs.t / cyc) : 0;
      const aiming = !!rs && j < RC.dashes && u < RC.aim, dashing = !!rs && j < RC.dashes && u >= RC.aim && u < RC.aim + RC.dash;
      rushLine.visible = rushCore.visible = aiming;
      if (aiming && rs) {
        const yaw = Math.atan2(rs.dx, rs.dz), f = u / RC.aim;
        for (const [m, w] of [[rushLine, RC.w * 2], [rushCore, 0.25]] as const) { m.position.set(rs.sx, m.position.y, rs.sz); m.rotation.set(0, yaw, 0); m.scale.set(w, 1, RC.len * Math.min(1, f * 2.5)); }
        rushLineMat.opacity = (0.16 + f * 0.22) * (0.8 + Math.sin(t * 18) * 0.2); rushCoreMat.opacity = 0.5 + f * 0.4;
      }
      rushAura.visible = rushAura2.visible = !!rs;
      let nw2 = 0;
      if (rs && boss) {
        const pw = dashing ? 1 : aiming ? 0.6 : 0.35;
        rushAura.position.set(chX, chY, chZ); rushAura.material.opacity = 0.75 * pw; rushAura.scale.setScalar(6 + pw * 4 + Math.sin(t * 20) * 0.6);
        rushAura2.position.set(chX, chY, chZ); rushAura2.material.opacity = 0.35 * pw; rushAura2.scale.setScalar(9 + pw * 4);
        // angin merah tersapu ke belakang saat menerjang
        if (dashing) for (let i = 0; i < RUSHW; i++) {
          const a = (i / RUSHW) * TAU + t * 9, rr = 1 + (i % 3) * 0.5, back = ((i * 0.37 + t * 5) % 1) * 5;
          o.position.set(chX + Math.cos(a) * rr - rs.dx * back, chY - 1 + Math.sin(a) * rr * 0.7, chZ + Math.sin(a) * rr - rs.dz * back);
          v.set(o.position.x - rs.dx, o.position.y, o.position.z - rs.dz); o.lookAt(v); o.scale.set(1, 1, 2.2); o.updateMatrix(); rushWind.setMatrixAt(nw2++, o.matrix);
        }
        for (let i = 0; i < 2; i++) { const a = Math.random() * TAU; arc(eTx, eTy, eTz, chX + Math.cos(a) * 2.4, chY + (Math.random() - 0.5) * 3, chZ + Math.sin(a) * 2.4, 0.05, 0.8); }
      }
      rushWind.count = nw2; rushWind.instanceMatrix.needsUpdate = true;
      // topan Ea merah-hitam berlistrik: berputar tegak membungkus Gilgamesh saat membidik/jeda,
      // berubah jadi bor topan mendatar dari titik awal sampai depan Gilgamesh saat menerjang
      const twOn = !!rs && !!boss && !dashing;
      twLayers.forEach((m, i) => {
        m.visible = twOn;
        if (!twOn || !boss) return;
        const pw = aiming ? 0.6 + 0.4 * (u / RC.aim) : 0.5;
        const R = (2.2 + i * 0.35) * (0.8 + pw * 0.4), H = 7 + pw * 4 - i * 0.6;
        m.position.set(boss.x, Math.max(0, feetY - 0.3), boss.z); m.scale.set(R, H, R); m.rotation.y = t * (10 + i * 4) * (i % 2 ? -1 : 1);
        const mt = m.material as THREE.MeshBasicMaterial;
        mt.opacity = (i === 0 ? 0.5 : i === 1 ? 0.75 : 0.4) * pw;
        if (mt.map) mt.map.offset.y = -t * (1.6 + i * 0.5);
      });
      drLayers.forEach((m, i) => {
        m.visible = dashing && !!rs && !!boss;
        if (!m.visible || !rs || !boss) return;
        const ax = rs.sx - rs.dx * 1.5, az = rs.sz - rs.dz * 1.5, bx = boss.x + rs.dx * 3.2, bz = boss.z + rs.dz * 3.2;
        const L = Math.max(2, Math.hypot(bx - ax, bz - az)), rad = (RC.w * 1.25 + i * 0.3) * (1 + Math.sin(t * 40 + i) * 0.05);
        o.position.set(ax, chY - 0.6, az); v.set(bx, chY - 0.8, bz); o.lookAt(v); o.rotateZ(t * (16 + i * 5) * (i % 2 ? -1 : 1));
        o.scale.set(rad, rad, L); o.updateMatrix(); m.matrix.copy(o.matrix);
        const mt = m.material as THREE.MeshBasicMaterial;
        mt.opacity = i === 0 ? 0.5 : i === 1 ? 0.8 : 0.45;
        if (mt.map) mt.map.offset.y = -t * (3 + i);
      });
      if (rs && boss) {
        // listrik merah & hitam menyambar di sekitar topan
        for (let i = 0; i < 5; i++) {
          const a = Math.random() * TAU, r = 1.5 + Math.random() * 2.5, y0 = feetY + Math.random() * (dashing ? 3 : 9);
          const cx = dashing ? boss.x - rs.dx * Math.random() * 8 : boss.x, cz = dashing ? boss.z - rs.dz * Math.random() * 8 : boss.z;
          const x0 = cx + Math.cos(a) * r, z0 = cz + Math.sin(a) * r, x1 = cx + Math.cos(a + 1.1) * (r + 0.8), z1 = cz + Math.sin(a + 1.1) * (r + 0.8);
          if (i < 3) arc(x0, y0, z0, x1, y0 + (Math.random() - 0.5) * 2.5, z1, 0.045, 0.9);
          else darkArc(x0, y0, z0, x1, y0 + (Math.random() - 0.5) * 2.5, z1, 0.05);
        }
      }
      let ntr = 0;
      const trl = (rs ? k.trail : null) ?? [];
      for (let i = 1; i < trl.length && ntr < RUSHT; i++) {
        const ta = trl[i - 1]!, tb = trl[i]!, dl = Math.hypot(tb.x - ta.x, tb.z - ta.z);
        if (dl > 12 || dl < 0.01) continue;
        const f = Math.max(0, 1 - tb.t / RC.trail), rad = RC.w * 0.95 * (0.35 + 0.65 * f) * (1 + Math.sin(t * 30 + i) * 0.06);
        const ex = (tb.x - ta.x) / dl, ez = (tb.z - ta.z) / dl;
        o.position.set(ta.x - ex * 0.4, 1.2 + Math.sin(t * 6 + i * 0.7) * 0.08, ta.z - ez * 0.4); v.set(tb.x + ex * 0.4, o.position.y, tb.z + ez * 0.4);
        o.lookAt(v); o.rotateZ(t * 14 + i);
        const L = dl + 0.8;
        o.scale.set(rad * 1.2, rad * 1.2, L); o.updateMatrix(); rushTrailDark.setMatrixAt(ntr, o.matrix);
        o.scale.set(rad, rad, L); o.updateMatrix(); rushTrail.setMatrixAt(ntr, o.matrix);
        o.scale.set(rad * 0.55, rad * 0.55, L); o.updateMatrix(); rushTrailCore.setMatrixAt(ntr, o.matrix);
        if (Math.random() < 0.12 * f) {
          const a = Math.random() * TAU;
          if (Math.random() < 0.6) arc(ta.x + Math.cos(a) * rad, 1.2 + Math.sin(a) * rad, ta.z + Math.sin(a) * rad, tb.x + Math.cos(a + 1) * rad * 1.3, 1.2 + Math.sin(a + 1) * rad, tb.z + Math.sin(a + 1) * rad * 1.3, 0.04, 0.7);
          else darkArc(ta.x, 1.2, ta.z, tb.x + Math.cos(a) * rad * 1.4, 1.2 + Math.sin(a) * rad, tb.z + Math.sin(a) * rad * 1.4, 0.05);
        }
        ntr++;
      }
      rushTrail.count = rushTrailDark.count = rushTrailCore.count = ntr;
      rushTrail.instanceMatrix.needsUpdate = rushTrailDark.instanceMatrix.needsUpdate = rushTrailCore.instanceMatrix.needsUpdate = true;
      for (const [mt, sp] of [[rushTrailMatDark, 1.5], [rushTrailMat, 2.4], [rushTrailMatCore, 3.2]] as const) if (mt.map) mt.map.offset.y = -t * sp;
    }
    // --- Sinematik Fase 3 (REVISI): portal → kunci Ea → tirai sirkuit merah dari langit → Ea utuh → hempasan topan ---
    {
      const cn = k.cine, CC = KING.eaCine;
      cine.visible = !!cn && !!boss;
      let ncs = 0, nbr3 = 0, nsw = 0, nbw = 0;
      blastDark.visible = blastRed.visible = blastCore.visible = false;
      if (cn && boss) {
        const ct = cn.t, t1 = CC.portal, t2 = t1 + CC.key, t3 = t2 + CC.red, t4 = t3 + CC.form, t5 = t4 + CC.blast;
        const yaw = boss.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw);
        const px = chX + fx * 2.4, py = chY + 0.3, pz = chZ + fz * 2.4;
        // portal emas di depan Gilgamesh
        const rage = (cn.rage ?? 0) > 0;
        const pOpen = rage ? 0 : Math.min(1, ct / 0.6) * (ct > t3 ? Math.max(0, 1 - (ct - t3) / 0.6) : 1);
        cPortal.position.set(px, py, pz); cPortal.lookAt(px + fx, py, pz + fz); cPortal.rotateZ(t * 1.5); cPortal.scale.setScalar(1.8 * pOpen + 0.001);
        cPortalRing.position.copy(cPortal.position); cPortalRing.quaternion.copy(cPortal.quaternion); cPortalRing.scale.setScalar(1.85 * pOpen + 0.001);
        cPortalGlow.position.set(px, py, pz); cPortalGlow.scale.setScalar(5 * pOpen + 0.01);
        cPortalMat.opacity = 0.9 * pOpen; cPortalRingMat.opacity = pOpen; cPortalGlow.material.opacity = 0.55 * pOpen;
        // merah menjalar ke portal saat kunci diputar
        const redK = ct < t2 ? 0 : Math.min(1, (ct - t2) / 0.5);
        cPortalMat.color.setRGB(1, 0.79 - redK * 0.65, 0.29 - redK * 0.25);
        // kunci: keluar dari portal, ditarik ke tangan, lalu diputar
        const keyOn = !rage && ct > t1 * 0.7 && ct < t3 + 0.4;
        keyGrp.visible = keyOn;
        const kx = px - fx * 1.6, ky = py, kz = pz - fz * 1.6;
        if (keyOn) {
          const out = Math.min(1, Math.max(0, (ct - t1 * 0.7) / 0.8));
          const turn = ct > t1 + 0.9 ? Math.min(1, (ct - t1 - 0.9) / 0.4) : 0;
          const fade = ct > t3 ? Math.max(0, 1 - (ct - t3) / 0.4) : 1;
          keyGrp.position.set(px - fx * 1.6 * out, py, pz - fz * 1.6 * out);
          keyGrp.lookAt(px + fx * 3, py, pz + fz * 3);
          keyGrp.rotateZ(turn * PI * 0.5 + (ct > t2 ? Math.sin(t * 30) * 0.03 : 0));
          keyGrp.scale.setScalar(1.3 * Math.max(0.01, out) * fade + 0.001);
          keyMat.opacity = fade; keyMat.emissive.setRGB(0.35 + redK * 0.6, 0.23 - redK * 0.2, 0.03);
          keyRedMat.opacity = redK * 0.55 * fade * (0.8 + Math.sin(t * 25) * 0.2);
          keyGlow.material.opacity = (0.5 + redK * 0.4) * fade; keyGlow.material.color.setRGB(1, 0.85 - redK * 0.7, 0.55 - redK * 0.5);
        }
        // merah-merah (Fate/Zero): tirai garis sirkuit merah/merah muda berbentuk kerucut terbalik raksasa,
        // mengalir dari langit turun ke kunci di tangan Gilgamesh; saat Ea terbentuk, semuanya mengerut ke ujung Ea.
        const red = ct < t2 ? 0 : ct < t4 ? Math.min(1, (ct - t2) / 0.8) : Math.max(0, 1 - (ct - t4) / 0.7);
        const conv = ct > t3 ? Math.min(1, (ct - t3) / CC.form) : 0;
        const ax = kx + (eTx - kx) * conv, ay = ky + (eTy - ky) * conv, az = kz + (eTz - kz) * conv;
        const grow = ct < t2 ? 0 : Math.min(1, (ct - t2) / 1.2);
        curtains.forEach((m, i) => {
          m.visible = red > 0.01;
          if (!m.visible) return;
          const R = (20 + i * 5) * (0.35 + grow * 0.65) * (1 - conv * 0.92), H = (36 + i * 6) * (0.4 + grow * 0.6) * (1 - conv * 0.75);
          m.position.set(ax, ay, az); m.scale.set(R, H, R); m.rotation.y = t * (0.12 + i * 0.05) * (i % 2 ? -1 : 1) + i;
          const mt = m.material as THREE.MeshBasicMaterial;
          mt.opacity = (i === 1 ? 0.75 : 0.9) * red * (0.85 + Math.sin(t * 7 + i) * 0.15);
          if (mt.map) mt.map.offset.y = t * (0.35 + i * 0.12);
        });
        cStreakMat.opacity = 0.85 * red; cStreakCoreMat.opacity = 0.8 * red;
        sparks.visible = red > 0.01;
        if (red > 0.01) {
          // garis cahaya merah tebal jatuh lurus dari langit lalu berbelok siku ke kunci (seperti sirkuit)
          for (let i = 0; i < CSTREAK; i++) {
            const lane = i % 24, ring = Math.floor(i / 24);
            const a = (lane / 24) * TAU + ring * 0.7 + t * 0.15 * (ring % 2 ? -1 : 1);
            const R0 = (6 + ring * 6 + (i % 5)) * (0.4 + grow * 0.6) * (1 - conv * 0.9);
            const topY = ay + (26 + ring * 6 + (i % 7)) * (0.5 + grow * 0.5) * (1 - conv * 0.7);
            const sx = ax + Math.cos(a) * R0, sz = az + Math.sin(a) * R0;
            const fall = ((t * (0.9 + (i % 4) * 0.25) + i * 0.137) % 1);
            const y0 = topY - fall * (topY - ay) * 0.9, y1 = Math.max(ay, y0 - (4 + (i % 3) * 2));
            const k1 = (topY - y1) / Math.max(0.01, topY - ay);
            const ex = sx + (ax - sx) * k1 * k1, ez = sz + (az - sz) * k1 * k1;
            const bx0 = sx + (ax - sx) * ((topY - y0) / Math.max(0.01, topY - ay)) ** 2, bz0 = sz + (az - sz) * ((topY - y0) / Math.max(0.01, topY - ay)) ** 2;
            o.position.set(bx0, y0, bz0); v.set(ex, y1, ez); const L = o.position.distanceTo(v) + 0.01; o.lookAt(v);
            const w = 0.07 + (i % 3) * 0.05;
            o.scale.set(w * 2.6, w * 2.6, L); o.updateMatrix(); cStreak.setMatrixAt(ncs, o.matrix);
            o.scale.set(w * 0.7, w * 0.7, L); o.updateMatrix(); cStreakCore.setMatrixAt(ncs, o.matrix);
            ncs++;
          }
          // percikan cahaya biru-putih & merah muda berjatuhan di dalam tirai
          sparkMat.opacity = 0.9 * red; sparkMat.size = 0.4 + grow * 0.3;
          for (let i = 0; i < CSPARK; i++) {
            const sd = sparkData[i]!;
            sd.y -= fdt * sd.s; if (sd.y < 0) { sd.y = 1; sd.a = Math.random() * TAU; sd.r = Math.random(); }
            const R = (20 * sd.y + 1) * (0.35 + grow * 0.65) * (1 - conv * 0.9) * sd.r, Y = ay + sd.y * 38 * (0.4 + grow * 0.6) * (1 - conv * 0.75);
            sparkPos[i * 3] = ax + Math.cos(sd.a) * R; sparkPos[i * 3 + 1] = Y; sparkPos[i * 3 + 2] = az + Math.sin(sd.a) * R;
          }
          sparkGeo.attributes["position"]!.needsUpdate = true;
          sparkMat.color.setRGB(0.85 + Math.sin(t * 3) * 0.15, 0.75, 1);
          runes.forEach((rn, i) => {
            rn.position.set(chX, feetY + 0.2 + i * 3.2 * red, chZ); rn.rotation.set(0, t * (i % 2 ? -1.2 : 1.6), 0);
            rn.scale.setScalar((5 + i * 2.2) * (0.6 + red * 0.4) * (1 - conv * 0.6));
            runeMats[i]!.opacity = (0.6 - i * 0.12) * red;
          });
          cRedSky.position.set(ax, ay + 20, az); cRedSky.material.opacity = 0.4 * red; cRedSky.scale.setScalar(50 + Math.sin(t * 4) * 4);
          for (let i = 0; i < 4; i++) { const a = Math.random() * TAU, r = 3 + Math.random() * 10; arc(ax + Math.cos(a) * r, ay + 30, az + Math.sin(a) * r, ax + Math.cos(a) * r * 0.2, ay, az + Math.sin(a) * r * 0.2, 0.08, 3); }
        } else { runeMats.forEach((m) => (m.opacity = 0)); cRedSky.material.opacity = 0; }
        // ujung Ea menyala selama terbentuk & saat dihempaskan
        const tipOn = ct > t3 ? Math.min(1, (ct - t3) / 0.4) * (ct > t4 + 0.8 ? Math.max(0, 1 - (ct - t4 - 0.8) / 0.6) : 1) : 0;
        cTip.position.set(eTx, eTy, eTz); cTip2.position.set(eTx, eTy, eTz);
        cTip.material.opacity = 0.85 * tipOn; cTip.scale.setScalar(4 + tipOn * 5 + Math.sin(t * 30) * 0.8); cTip2.material.opacity = tipOn;
        if (tipOn > 0.1) for (let i = 0; i < 5; i++) { const a = Math.random() * TAU, r = 1 + Math.random() * 3; if (i < 3) arc(eTx, eTy, eTz, eTx + Math.cos(a) * r, eTy + (Math.random() - 0.4) * 3, eTz + Math.sin(a) * r, 0.05, 0.7); else darkArc(eTx, eTy, eTz, eTx + Math.cos(a) * r, eTy + (Math.random() - 0.4) * 3, eTz + Math.sin(a) * r, 0.05); }
        // hempasan aura Ea (Gilgamesh vs Iskandar): topan merah-hitam raksasa berlistrik + angin kencang
        // melebar dari Gilgamesh, lebih luas dari arena, menelan pemain.
        if (cn.blast && ct < t5 + 0.6) {
          const bu = Math.min(1, (ct - t4) / 0.6), bf = ct > t4 + 1.0 ? Math.max(0, 1 - (ct - t4 - 1.0) / Math.max(0.3, CC.blast - 0.4)) : 1;
          const L = 6 + bu * CC.blastLen, W = 3 + bu * CC.blastW;
          const ox = chX, oy = chY - 0.6, oz = chZ;
          o.position.set(ox, oy, oz); v.set(ox + cn.dx, oy - 0.08, oz + cn.dz); o.lookAt(v);
          const base = o.quaternion.clone();
          for (const [m, mul] of [[blastDark, 1.12], [blastRed, 1], [blastCore, 0.45]] as const) {
            o.quaternion.copy(base); o.rotateZ(t * (mul === 1 ? 4 : -3));
            o.scale.set(W * mul, W * mul * 0.6, L); o.updateMatrix(); m.matrix.copy(o.matrix); m.visible = true;
          }
          blastDarkMat.opacity = 0.62 * bf; blastRedMat.opacity = 0.62 * bf * (0.85 + Math.sin(t * 30) * 0.15); blastCoreMat.opacity = 0.35 * bf;
          // cincin tekanan angin bergulung sepanjang hempasan
          for (let r = 0; r < 14; r++) {
            const f = ((t * 1.8 + r / 14) % 1) * bu;
            o.position.set(ox + cn.dx * L * f, oy - f * 1.2, oz + cn.dz * L * f); v.set(o.position.x + cn.dx, o.position.y, o.position.z + cn.dz); o.lookAt(v); o.rotateZ(t * 8 + r);
            const rr = 1 + W * f * 0.95; o.scale.set(rr, rr * 0.6, rr); o.updateMatrix(); blastRings.setMatrixAt(nbr3++, o.matrix);
          }
          (blastRings.material as THREE.MeshBasicMaterial).opacity = 0.7 * bf;
          // spiral topan merah & hitam berputar di sepanjang kerucut hempasan
          const sxp = -cn.dz, szp = cn.dx;
          for (let i = 0; i < BSW; i++) {
            const lane = i % 5, f = (((i / BSW) + t * 0.9) % 1) * bu;
            const a = f * TAU * 6 + lane * (TAU / 5) - t * 9;
            const rr = (0.6 + W * 0.5 * f) * (0.75 + (lane % 2) * 0.3);
            const cx = ox + cn.dx * L * f, cz = oz + cn.dz * L * f;
            o.position.set(cx + sxp * Math.cos(a) * rr, Math.max(0.2, oy + Math.sin(a) * rr * 0.6), cz + szp * Math.cos(a) * rr);
            const a2 = a + 0.35, f2 = f + 0.01;
            v.set(ox + cn.dx * L * f2 + sxp * Math.cos(a2) * rr, Math.max(0.2, oy + Math.sin(a2) * rr * 0.6), oz + cn.dz * L * f2 + szp * Math.cos(a2) * rr);
            o.lookAt(v); o.scale.set(1 + f * 2, 1 + f * 2, 2 + f * 6); o.updateMatrix();
            blastSwirl.setMatrixAt(nsw, o.matrix); blastSwirlDark.setMatrixAt(nsw, o.matrix); nsw++;
          }
          (blastSwirl.material as THREE.MeshBasicMaterial).opacity = 0.8 * bf; (blastSwirlDark.material as THREE.MeshBasicMaterial).opacity = 0.55 * bf;
          // garis angin kencang melintasi SELURUH arena searah hempasan
          for (let i = 0; i < BWIND; i++) {
            const d = blastWindData[i]!, f = (d.o + t * 2.4) % 1;
            const along = -10 + f * (L + 20), side = d.s * (W * 0.6 + 8);
            o.position.set(ox + cn.dx * along + sxp * side, d.h, oz + cn.dz * along + szp * side);
            v.set(o.position.x + cn.dx, d.h, o.position.z + cn.dz); o.lookAt(v);
            o.scale.set(0.06, 0.06, d.l * (0.6 + bu)); o.updateMatrix(); blastWind.setMatrixAt(nbw++, o.matrix);
          }
          (blastWind.material as THREE.MeshBasicMaterial).opacity = 0.55 * bf;
          // listrik merah & hitam menyambar di dalam topan hempasan
          for (let i = 0; i < 9; i++) {
            const f = Math.random() * bu, a = Math.random() * TAU, cx = ox + cn.dx * L * f, cz = oz + cn.dz * L * f, rr = W * 0.5 * f;
            const x0 = cx + sxp * Math.cos(a) * rr, y0 = Math.max(0.3, oy + Math.sin(a) * rr * 0.6), z0 = cz + szp * Math.cos(a) * rr;
            if (i < 5) arc(x0, y0, z0, x0 + cn.dx * 4 + (Math.random() - 0.5) * 4, y0 + (Math.random() - 0.5) * 4, z0 + cn.dz * 4 + (Math.random() - 0.5) * 4, 0.07, 2);
            else darkArc(x0, y0, z0, x0 + cn.dx * 4 + (Math.random() - 0.5) * 4, y0 + (Math.random() - 0.5) * 4, z0 + cn.dz * 4 + (Math.random() - 0.5) * 4, 0.07);
          }
        }
      } else { curtains.forEach((m) => (m.visible = false)); sparks.visible = false; }
      cStreak.count = cStreakCore.count = ncs; cStreak.instanceMatrix.needsUpdate = cStreakCore.instanceMatrix.needsUpdate = true;
      blastRings.count = nbr3; blastRings.instanceMatrix.needsUpdate = true;
      blastSwirl.count = blastSwirlDark.count = nsw; blastSwirl.instanceMatrix.needsUpdate = blastSwirlDark.instanceMatrix.needsUpdate = true;
      blastWind.count = nbw; blastWind.instanceMatrix.needsUpdate = true;
    }

    // --- arena per fase ---
    const sm = 1 - Math.exp(-0.9 * fdt);
    p2w += ((k.riding ? 1 : 0) - p2w) * sm;
    p3w += ((k.phase3 ? 1 : 0) - p3w) * sm;
    p2Floor.visible = p2Ring.visible = p2w > 0.005;
    if (p2Floor.visible) {
      p2Mat.opacity = 0.16 * p2w; p2Floor.rotation.y = t * 0.05;
      (p2Ring.material as THREE.MeshBasicMaterial).opacity = (0.5 + Math.sin(t * 2) * 0.15) * p2w;
    }
    p3Floor.visible = p3w > 0.005;
    // retakan merah lembut (tanpa kedip acak agar tidak menyilaukan mata)
    if (p3Floor.visible) p3Mat.opacity = (0.26 + Math.sin(t * 1.6) * 0.06) * p3w;
    const mw = Math.max(p2w, p3w);
    motes.visible = mw > 0.01;
    if (motes.visible) {
      moteMat.opacity = 0.85 * mw;
      moteMat.color.setRGB(1, 0.82 - p3w * 0.6, 0.38 - p3w * 0.3);
      moteMat.size = 0.6 + p3w * 0.25;
      for (let i = 0; i < MOTES; i++) {
        const m = moteData[i]!;
        m.y += fdt * m.s * (1 + p3w); m.a += fdt * 0.05 * (1 + p3w * 2);
        if (m.y > 26) { m.y = 0; m.r = 4 + Math.sqrt(Math.random()) * 34; }
        motePos[i * 3] = Math.cos(m.a) * m.r; motePos[i * 3 + 1] = m.y; motePos[i * 3 + 2] = Math.sin(m.a) * m.r;
      }
      moteGeo.attributes["position"]!.needsUpdate = true;
    }
    // puing batu melayang mengitari tepi arena (Fase 3)
    let nr = 0;
    if (p3w > 0.01) {
      // (puing batu gelap dihapus: terlihat seperti void aneh) — hanya petir merah di cakrawala
      if (rockData.length < 0) for (const rk of rockData) {
        rk.a += fdt * rk.sp;
        o.position.set(Math.cos(rk.a) * rk.r, rk.y * p3w + Math.sin(t * 0.8 + rk.rx) * 0.8 - (1 - p3w) * 4, Math.sin(rk.a) * rk.r);
        o.rotation.set(t * 0.3 + rk.rx, t * 0.2 + rk.ry, 0);
        o.scale.setScalar(rk.s * Math.min(1, p3w * 1.5)); o.updateMatrix(); rocks.setMatrixAt(nr, o.matrix);
        o.scale.multiplyScalar(1.12); o.updateMatrix(); rockGlow.setMatrixAt(nr, o.matrix);
        nr++;
      }
      // petir merah di cakrawala
      hzT -= fdt;
      if (hzT <= 0 && p3w > 0.5) { const a = Math.random() * TAU, r = 45 + Math.random() * 40; horizon.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, t: 0.22 }); hzT = 0.5 + Math.random() * 1.1; }
    }
    rocks.count = rockGlow.count = nr; rocks.instanceMatrix.needsUpdate = rockGlow.instanceMatrix.needsUpdate = true;
    for (const h of horizon) { h.t -= fdt; if (h.t > 0) { arc(h.x, 70, h.z, h.x + (Math.random() - 0.5) * 8, -2, h.z + (Math.random() - 0.5) * 8, 0.6, 9); arc(h.x, 70, h.z, h.x + (Math.random() - 0.5) * 30, 25 + Math.random() * 20, h.z + (Math.random() - 0.5) * 30, 0.35, 6); } }
    for (let i = horizon.length - 1; i >= 0; i--) if (horizon[i]!.t <= 0) horizon.splice(i, 1);
    arcCore.count = arcGlow.count = na;
    darkArcs.count = nda; darkArcs.instanceMatrix.needsUpdate = true;
    arcCore.instanceMatrix.needsUpdate = arcGlow.instanceMatrix.needsUpdate = true;

    if (boss) {
      aura.position.set(chX, chY, chZ);
      aura.material.opacity = k.exhaust > 0 ? 0.08 : 0.24 + Math.sin(t * 3) * 0.05;
      // Fase 3 saat skill Ea / sinematik: aura merah (tanpa emas); selain itu emas
      const redNow = !!k.phase3 && (!!k.cine || (!!k.sk && k.sk.kind >= 10));
      aura.material.color.setHex(redNow ? 0xff2a14 : 0xffcc55);
    }
  }
  return { root, update };
}