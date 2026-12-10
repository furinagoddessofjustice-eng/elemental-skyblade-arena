// Efek Secret Final Boss Gilgamesh: portal GOB & senjata (InstancedMesh, tetap 60 FPS), jerat Enkidu, zona suci & Enuma Elish.
import * as THREE from "three";
import type { Game } from "../engine";
import { KING } from "../rules";
import { PB, box, cone, crystal, cyl, glowSprite, mats, oct, shard, tor } from "./builders";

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
  x.lineWidth = 2; x.beginPath();
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * TAU * 5, px = c + Math.cos(a) * 104, py = c + Math.sin(a) * 104; i ? x.lineTo(px, py) : x.moveTo(px, py); }
  x.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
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

  // ---------- harta senjata GOB: pedang, tombak, pedang bergelombang, kapak (sama dengan in-game) ----------
  const weaponGeos = [
    new PB().add(box(0.2, 0.04, 1.5), PALE, [0, 0, 0.55]).aim(shard(0.2, 0.35, 0.3), PALE, [0, 0, 1.3], [0, 0, 1]).add(box(0.06, 0.06, 1.4), GOLD, [0, 0, 0.55]).add(box(0.55, 0.08, 0.08), GOLD, [0, 0, -0.22]).add(cyl(0.035, 0.035, 0.4, 5), DEEP, [0, 0, -0.45], [PI / 2, 0, 0]).add(oct(0.07), 0xff4a3a, [0, 0, -0.68]),
    new PB().add(cyl(0.035, 0.035, 2.2, 5), GOLD, Z0, [PI / 2, 0, 0]).aim(crystal(0.12, 0.7, 4, 0.2), PALE, [0, 0, 1.05], [0, 0, 1]).add(tor(0.12, 0.02, TAU, 10), DEEP, [0, 0, 1]).aim(shard(0.12, 0.3), GOLD, [0, 0, 1.05], [0.7, 0, -1]).aim(shard(0.12, 0.3), GOLD, [0, 0, 1.05], [-0.7, 0, -1]),
    (() => { const b = new PB().add(cyl(0.035, 0.035, 0.4, 5), DEEP, [0, 0, -0.55], [PI / 2, 0, 0]).add(box(0.4, 0.07, 0.07), GOLD, [0, 0, -0.33]); for (let i = 0; i < 6; i++) b.add(box(0.2 - i * 0.015, 0.035, 0.3), i % 2 ? PALE : 0xffe6a0, [i * i * 0.012, 0, -0.15 + i * 0.27], [0, i * 0.09, 0]); return b; })(),
    new PB().add(cyl(0.04, 0.04, 1.8, 5), DEEP, Z0, [PI / 2, 0, 0]).add(cyl(0.38, 0.38, 0.05, 12), PALE, [0.25, 0, 0.75], Z0, [1, 1, 0.75]).add(cyl(0.38, 0.38, 0.05, 12), PALE, [-0.25, 0, 0.75], Z0, [1, 1, 0.75]).add(oct(0.1), GOLD, [0, 0, 0.75]).aim(cone(0.06, 0.3, 4), GOLD, [0, 0, 1], [0, 0, 1]),
  ].map((b) => geoOf(b));
  const blades = weaponGeos.map((geo) => inst(geo, mats().lit, MAX_BLADES));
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
  const LINKS = 48, CHAINS = 6;
  const linkMat = new THREE.MeshToonMaterial({ color: 0xe8dcb0, gradientMap: mats().grad, transparent: true, opacity: 1 });
  const links = inst(new THREE.TorusGeometry(0.16, 0.045, 5, 10), linkMat, LINKS * CHAINS);
  const spearMat = add(GOLD, 1); spearMat.blending = THREE.NormalBlending;
  const spears = inst(geoOf(new PB().aim(crystal(0.16, 0.8, 4, 0.2), 0xffffff, Z0, [0, 0, 1], 1, "glow").aim(shard(0.12, 0.3), 0xffffff, [0, 0, 0.1], [0.8, 0, -1], 1, "glow").aim(shard(0.12, 0.3), 0xffffff, [0, 0, 0.1], [-0.8, 0, -1], 1, "glow"), "glow"), spearMat, CHAINS);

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
  const BOLTS = 26, SEG = 8;
  const boltCore = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), add(0xfff0f0, 0), BOLTS * SEG);
  const boltGlow = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), add(0xff2414, 0), BOLTS * SEG);
  const boltPts = new Float32Array(BOLTS * (SEG + 1) * 3);
  const boltW = new Float32Array(BOLTS);
  let boltT = 0, boltN = 0;
  const skyFlash = glowSprite(0xff5a4a, 80, 0); storm.add(skyFlash);
  /** Bangun ulang petir: dari awan ke Gilgamesh, antar awan, lingkar aura, dan ke tanah saat dentuman. */
  function rebuildBolts(cx: number, cy: number, cz: number, ch: number, strike: boolean) {
    boltN = 0;
    const want = Math.min(BOLTS, Math.round(6 + ch * 14 + (strike ? 6 : 0)));
    for (let b = 0; b < want; b++) {
      let ax: number, ay: number, az: number, bx: number, by: number, bz: number;
      const kind = strike && b < 8 ? 3 : b % 3;
      const a1 = Math.random() * TAU, a2 = a1 + (Math.random() - 0.5) * 2.4;
      if (kind === 0) { // awan → Gilgamesh
        const r = 8 + Math.random() * 20;
        ax = cx + Math.cos(a1) * r; ay = cy + 6 + Math.random() * 4; az = cz + Math.sin(a1) * r;
        bx = cx + (Math.random() - 0.5) * 1.2; by = cy + (Math.random() - 0.3) * 1.5; bz = cz + (Math.random() - 0.5) * 1.2;
      } else if (kind === 1) { // menyambar antar awan
        const r1 = 6 + Math.random() * 26, r2 = 6 + Math.random() * 26;
        ax = cx + Math.cos(a1) * r1; ay = cy + 5 + Math.random() * 4; az = cz + Math.sin(a1) * r1;
        bx = cx + Math.cos(a2) * r2; by = cy + 5 + Math.random() * 4; bz = cz + Math.sin(a2) * r2;
      } else if (kind === 2) { // busur di sekitar tubuh
        const r = 1.6 + Math.random() * 2.2;
        ax = cx + Math.cos(a1) * r; ay = cy + (Math.random() - 0.5) * 3.5; az = cz + Math.sin(a1) * r;
        bx = cx + Math.cos(a1 + 1.2 + Math.random()) * r; by = cy + (Math.random() - 0.5) * 3.5; bz = cz + Math.sin(a1 + 1.2 + Math.random()) * r;
      } else { // dentuman: langit → tanah
        const r = Math.random() * 30;
        ax = cx + Math.cos(a1) * r * 0.6; ay = cy + 8; az = cz + Math.sin(a1) * r * 0.6;
        bx = cx + Math.cos(a1) * r; by = 0; bz = cz + Math.sin(a1) * r;
      }
      const len = Math.hypot(bx - ax, by - ay, bz - az), jag = Math.min(3.2, len * 0.14);
      for (let i = 0; i <= SEG; i++) {
        const u = i / SEG, j = i === 0 || i === SEG ? 0 : jag;
        const o3 = (b * (SEG + 1) + i) * 3;
        boltPts[o3] = ax + (bx - ax) * u + (Math.random() - 0.5) * j;
        boltPts[o3 + 1] = ay + (by - ay) * u + (Math.random() - 0.5) * j;
        boltPts[o3 + 2] = az + (bz - az) * u + (Math.random() - 0.5) * j;
      }
      boltW[b] = kind === 3 ? 0.32 : kind === 2 ? 0.1 : 0.2;
      boltN++;
    }
  }

  // ---------- Merodach: penanda lingkaran emas ----------
  const merMark = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: sigil, color: 0xffc23a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const merFill = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-PI / 2), add(0xff8a1a, 0.3));
  merMark.position.y = 0.09; merFill.position.y = 0.1; root.add(merMark, merFill);
  const merBeam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 30, 24, 1, true), add(0xffd060, 0.12)); merBeam.position.y = 15; root.add(merBeam);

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

  // ---------- Vimana: kapal terbang emas dengan sayap zamrud ----------
  const vim = new THREE.Group(); root.add(vim);
  const EMR = 0x2dffa8;
  const vimHull = geoOf(new PB()
    .add(box(1.6, 0.35, 4.2), GOLD, [0, 0, 0])
    .aim(cone(0.8, 1.8, 4), GOLD, [0, 0, 2.9], [0, 0, 1])
    .add(box(1.2, 0.25, 3.4), DEEP, [0, -0.25, -0.1])
    .aim(cone(0.6, 1.4, 4), DEEP, [0, -0.25, 2.4], [0, 0, 1])
    .add(box(1.9, 0.12, 0.5), PALE, [0, 0.2, -1.6])
    .add(box(0.9, 0.9, 0.25), GOLD, [0, 0.6, -1.85])
    .add(oct(0.25), 0xff4a3a, [0, 1.2, -1.85])
    .add(tor(0.55, 0.06, TAU, 20), PALE, [0, 0.2, 0.6], [PI / 2, 0, 0])
    .add(cyl(0.2, 0.3, 0.6, 8), GOLD, [0, -0.5, -1.9], [PI / 2, 0, 0]));
  vim.add(new THREE.Mesh(vimHull, mats().lit));
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.8, 4.2, 0.3, -0.6, 3.4, 0.1, -1.6, 0, 0, -1.2, 0, 0, 0.8, 3.4, 0.1, -1.6], 3));
  const wingMat = new THREE.MeshBasicMaterial({ color: EMR, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const wingL = new THREE.Mesh(wingGeo, wingMat), wingR = new THREE.Mesh(wingGeo, wingMat);
  wingL.position.set(0.7, 0.05, -0.2); wingR.position.set(-0.7, 0.05, -0.2); wingR.scale.x = -1;
  vim.add(wingL, wingR);
  const vimGlow = glowSprite(EMR, 5, 0.5); vimGlow.position.set(0, -0.6, -2.2); vim.add(vimGlow);
  const vimGold = glowSprite(GOLD, 6, 0.35); vim.add(vimGold);

  function update(g: Game, t: number) {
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
    k.portals.forEach((p, i) => portal(p.x, p.y, p.z, p.ax, p.ay, p.az, 1.2 * p.open * (1 + Math.sin(t * 6 + i) * 0.05)));
    (k.sky ?? []).forEach((p, i) => portal(p.x, p.y, p.z, p.ax, p.ay, p.az, 1.1 * p.open * (1 + Math.sin(t * 5 + i) * 0.06)));

    // senjata
    const nbl = [0, 0, 0, 0];
    let nt = 0, nm = 0;
    for (const b of k.blades) {
      const im = blades[b.v % 4]!, c = nbl[b.v % 4]!;
      if (c >= MAX_BLADES) continue;
      const stuck = b.stuck > 0;
      o.position.set(b.x, b.y + (stuck ? 0.6 : 0), b.z);
      v.set(o.position.x + b.vx, o.position.y + b.vy, o.position.z + b.vz);
      o.lookAt(v);
      const bs = 1.25 * (b.big ?? 1);
      o.scale.setScalar(stuck ? Math.max(0.01, Math.min(1, b.stuck / 0.25)) * bs : bs);
      o.updateMatrix();
      im.setMatrixAt(c, o.matrix);
      nbl[b.v % 4] = c + 1;
      if (!stuck) {
        o.translateZ(-1.6 * (b.big ?? 1)); o.scale.set(b.big ?? 1, b.big ?? 1, 3 * (b.big ?? 1)); o.updateMatrix(); trail.setMatrixAt(nt++, o.matrix);
        const k2 = Math.min(1, b.t / b.life);
        o.position.set(b.tx, 0.05, b.tz); o.rotation.set(0, 0, 0);
        o.scale.setScalar((b.focus ? 0.7 : b.r ?? KING.gate.hitR) * (0.4 + k2 * 0.6));
        o.updateMatrix(); mark.setMatrixAt(nm++, o.matrix);
      }
    }
    blades.forEach((im, i) => { im.count = nbl[i]!; im.instanceMatrix.needsUpdate = true; });
    trail.count = nt; mark.count = nm;
    trail.instanceMatrix.needsUpdate = mark.instanceMatrix.needsUpdate = true;

    // Enkidu
    const en = k.enkidu;
    enk.visible = !!en && !en.resolved;
    let nl = 0;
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
          for (let i = 0; i < N && nl < LINKS * CHAINS; i++) {
            const u = Math.min(shoot, (i * spacing) / len), sag = Math.sin(u * PI) * 0.3 * (1 - shoot * 0.7);
            o.position.set(ax + dx * u, ay + dy * u - sag, az + dz * u);
            v.set(ex, ey, ez); o.lookAt(v); o.rotateY(PI / 2); o.rotateX(i % 2 ? PI / 2 : 0);
            o.scale.setScalar(1); o.updateMatrix();
            links.setMatrixAt(nl++, o.matrix);
          }
          o.position.set(ax + dx * shoot, ay + dy * shoot, az + dz * shoot);
          v.set(o.position.x + dx, o.position.y + dy, o.position.z + dz); o.lookAt(v);
          o.scale.setScalar(1.2); o.updateMatrix();
          spears.setMatrixAt(c, o.matrix);
        }
      }
    }
    spears.count = en && en.bind > 0 ? CHAINS : 0; spears.instanceMatrix.needsUpdate = true;
    // (Mahkota portal di belakang Gilgamesh saat Enuma Elish dihapus: langit badai & petir menggantikannya)
    for (const m of [portalRing, portalDisc, portalCore]) { m.count = n; m.instanceMatrix.needsUpdate = true; }
    links.count = nl; links.instanceMatrix.needsUpdate = true;

    // Enuma Elish
    const ea = k.enuma;
    safe.visible = !!ea;
    danger.visible = dangerFill.visible = !!ea && !ea.done;
    vortex.visible = (!!ea && ea.done) || (!ea && k.phase2 && !!boss && k.exhaust <= 0);
    if (ea) {
      const sr = KING.enuma.safeR;
      safe.position.set(ea.sx, 0, ea.sz);
      safe.scale.set(sr, 1, sr);
      safeDisc.rotation.y = -t * 0.8;
      (safeWall.material as THREE.MeshBasicMaterial).opacity = 0.16 + Math.sin(t * 6) * 0.06;
      const ch = Math.min(1, ea.t / KING.enuma.charge);
      danger.scale.setScalar(27.5);
      dangerFill.scale.setScalar(27.5);
      (dangerFill.material as THREE.MeshBasicMaterial).opacity = 0.06 + ch * 0.16 + Math.sin(t * 10) * 0.03;
      // Tebasan Ea: pusaran merah dari pedang menghantam tanah (hanya setelah dihunuskan)
      const by = boss ? boss.y : KING.enuma.rise;
      vortex.position.set(ea.x, 0, ea.z);
      vortex.scale.set(2.6 + ch, Math.max(0.6, by / 26), 2.6 + ch);
    } else if (boss) {
      vortex.position.set(boss.x, 0, boss.z);
      vortex.scale.set(0.12, 0.12, 0.12);
    }
    vParts.forEach((m, i) => { m.rotation.y = t * (i % 2 ? -6 : 8); });

    // ---- Sinematik Enuma Elish: terbang sangat tinggi, langit badai, petir & aura merah-hitam, lalu Ea dihunuskan ----
    const nn = k.enuma;
    eaCine.visible = false; // tidak ada apa pun di belakang Gilgamesh
    floorSigil.visible = !!nn && !!boss;
    streaks.visible = storm.visible = !!nn && !!boss;
    const struck = !!nn && nn.t >= KING.enuma.charge;
    pillar.visible = pillarCore.visible = shock.visible = shock2.visible = flash.visible = struck;
    if (nn && boss) {
      const ch = Math.min(1, nn.t / KING.enuma.charge);
      const cx = boss.x, cz = boss.z, cy = boss.y + 2.4;
      const u = struck ? Math.min(1, (nn.t - KING.enuma.charge) / 0.9) : 0;
      // awan badai berputar di atas
      storm.position.set(0, 0, 0);
      cloudMat.opacity = Math.min(0.85, ch * 1.3);
      cloudRed.opacity = (0.18 + ch * 0.4) * (0.6 + Math.random() * 0.4) + (struck ? (1 - u) * 0.5 : 0);
      clouds.forEach((c, i) => {
        const a = c.a + t * (0.12 + (i % 3) * 0.05);
        c.s.position.set(cx + Math.cos(a) * c.r * (0.5 + ch * 0.6), cy + c.h, cz + Math.sin(a) * c.r * (0.5 + ch * 0.6));
        c.s.scale.setScalar(c.z * (0.5 + ch * 0.7));
      });
      // aura merah-hitam
      darkAura.position.set(cx, cy, cz); darkAura.scale.set(1.6 + ch * 1.2, 2.4 + ch * 1.4, 1.6 + ch * 1.2);
      (darkAura.material as THREE.MeshBasicMaterial).opacity = Math.min(0.5, ch * 0.7) * (struck ? 1 - u : 1);
      redAura.position.set(cx, cy, cz); redAura.material.opacity = Math.min(0.9, ch * 1.2) * (0.75 + Math.sin(t * 17) * 0.25);
      redAura.scale.setScalar(8 + ch * 6 + Math.sin(t * 9) * 0.6);
      redAura2.position.set(cx, cy, cz); redAura2.material.opacity = ch * 0.45; redAura2.scale.setScalar(16 + ch * 10);
      auraRings.forEach((m, i) => {
        m.position.set(cx, cy - 0.6 + i * 0.6, cz);
        m.rotation.set(PI / 2 + Math.sin(t * 1.3 + i) * 0.35, t * (i % 2 ? -2.5 : 3), Math.cos(t * 1.1 + i) * 0.3);
        m.scale.setScalar(0.6 + ch * 0.6);
        (m.material as THREE.MeshBasicMaterial).opacity = Math.min(i === 1 ? 0.7 : 0.85, ch * 1.4);
      });
      // garis badai merah berputar membungkus Gilgamesh di udara
      for (let i = 0; i < STREAKS; i++) {
        const a = (i / STREAKS) * TAU + t * (3 + ch * 6), rr = 2 + (i % 6) * 0.7 * (0.5 + ch), yy = cy - 2.5 + ((i * 7) % 13) * 0.42;
        o.position.set(cx + Math.cos(a) * rr, yy, cz + Math.sin(a) * rr);
        v.set(cx + Math.cos(a + 0.5) * rr, yy + 0.4, cz + Math.sin(a + 0.5) * rr); o.lookAt(v);
        o.scale.set(1, 1, 1.5 + ch * 3); o.updateMatrix(); streaks.setMatrixAt(i, o.matrix);
      }
      streaks.count = STREAKS; streaks.instanceMatrix.needsUpdate = true;
      // petir
      boltT -= 1 / 60;
      if (boltT <= 0) { rebuildBolts(cx, cy, cz, ch, struck && u < 0.6); boltT = 0.05 + Math.random() * 0.06; }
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
      skyFlash.position.set(cx, cy + 8, cz);
      skyFlash.material.opacity = Math.random() < 0.08 + ch * 0.12 ? 0.25 + ch * 0.25 : skyFlash.material.opacity * 0.8;
      floorSigil.position.set(nn.x, 0.11, nn.z); floorSigil.rotation.y = t * 1.6;
      floorSigil.scale.setScalar(4 + ch * 16);
      (floorSigil.material as THREE.MeshBasicMaterial).opacity = 0.2 + ch * 0.45;
      if (struck) {
        // Ea dihunuskan: pilar merah dari ujung Ea menghantam tanah + gelombang kejut
        pillar.position.set(nn.x, cy / 2, nn.z); pillarCore.position.set(nn.x, cy / 2, nn.z);
        pillar.scale.set(4 + u * 9, cy / 160, 4 + u * 9); pillarCore.scale.set(3 + u * 4, cy / 160, 3 + u * 4); pillar.rotation.y = t * 4;
        pillarMat.opacity = (1 - u) * 0.9; (pillarCore.material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.8;
        shock.position.set(nn.x, 2.5, nn.z); shock.scale.set(2 + u * 38, 1 + u * 2, 2 + u * 38);
        shockMat.opacity = (1 - u) * 0.7;
        shock2.position.set(nn.x, 0.15, nn.z); shock2.scale.setScalar(2 + u * 45);
        shock2Mat.opacity = (1 - u) * 0.9;
        flash.position.set(nn.x, 6, nn.z); flash.material.opacity = (1 - u) * (1 - u) * 0.9;
      }
    } else { streaks.count = 0; boltCore.count = boltGlow.count = 0; }

    // ---- Merodach ----
    const sk = k.sk;
    const mer = sk?.kind === 4 && !sk.done ? sk : null;
    merMark.visible = merFill.visible = merBeam.visible = !!mer;
    if (mer) {
      const R = KING.merodach.r, lockK = Math.min(1, mer.t / (KING.merodach.track + KING.merodach.lock));
      merMark.position.set(mer.x, 0.09, mer.z); merMark.scale.setScalar(R); merMark.rotation.y = -t * 2;
      merFill.position.set(mer.x, 0.1, mer.z); merFill.scale.setScalar(R * lockK);
      (merFill.material as THREE.MeshBasicMaterial).opacity = 0.2 + (mer.t > KING.merodach.track ? 0.25 + Math.sin(t * 30) * 0.15 : 0);
      merBeam.position.set(mer.x, 15, mer.z); merBeam.scale.set(R * 0.9, 1, R * 0.9);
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
      k.portals.forEach((pt, i) => { if (i < sk.i || ni >= IGMARK) return; o.position.set(pt.x, 0.1, pt.z); o.rotation.set(0, 0, 0); o.scale.setScalar(c.r); o.updateMatrix(); igMarks.setMatrixAt(ni++, o.matrix); });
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
      vim.position.set(vm.x, vm.y + Math.sin(t * 3) * 0.12, vm.z);
      vim.rotation.set(Math.sin(t * 1.7) * 0.04, vm.yaw, Math.sin(t * 2.3) * 0.06);
      vim.scale.setScalar(Math.max(0.01, vm.on) * 1.15);
      wingL.rotation.z = 0.12 + Math.sin(t * 6) * 0.08; wingR.rotation.z = -wingL.rotation.z;
      wingMat.opacity = 0.55 + Math.sin(t * 9) * 0.2;
    }

    if (boss) {
      aura.position.set(boss.x, boss.y + 2.6, boss.z);
      aura.material.opacity = k.exhaust > 0 ? 0.08 : 0.28 + Math.sin(t * 3) * 0.06;
      aura.material.color.setHex(k.phase2 ? 0xff5a3a : 0xffcc55);
    }
  }
  return { root, update };
}