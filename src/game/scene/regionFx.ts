// REGION BARU — efek visual skill Nusantara (Lantai 21-30) & Jepang (Lantai 31-40).
// Sengaja TIDAK meniru efek World Boss lain: keris berluk emas, batu candi, akar batu, motif Surya Majapahit,
// tebasan sabit tinta (sumi), siluet pasukan, garis peluru teppo, kipas api, kelopak sakura, rubah api biru,
// kepala ular Orochi, gada kanabō, asap teluh — plus pilar candi tempat berlindung & penembak teppo yang terlihat.
import * as THREE from "three";
import { BFX, regionView, type BFx, type Game } from "../engine";
import { box, cone, cyl, mats } from "./builders";
import { createFlamePool, flameMaterial, hellFlameMaterial } from "./fireFx";

const PI = Math.PI, TAU = PI * 2;
const COL = [0x9fe6ff, 0xffd866, 0x6b7cc0, 0xb46cff, 0xff5a2a, 0x7dffa0, 0xffffff, 0xc89a5a, 0x4aa8ff];
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const hash = (i: number) => { const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); };
function add(opacity = 1) {
  return new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
}
/** Tekstur motif Surya Majapahit (bintang 8 sudut + 8 sinar lengkung) — alpha putih untuk diwarnai. */
function suryaTexture() {
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
  const x = c.getContext("2d")!, C = S / 2;
  x.strokeStyle = "#fff"; x.fillStyle = "#fff"; x.lineWidth = 10;
  x.beginPath(); x.arc(C, C, C - 12, 0, TAU); x.stroke();
  x.lineWidth = 5; x.beginPath(); x.arc(C, C, C - 40, 0, TAU); x.stroke();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU, r0 = C * 0.42, r1 = C - 46;
    x.beginPath(); x.moveTo(C + Math.cos(a - 0.08) * r0, C + Math.sin(a - 0.08) * r0);
    x.quadraticCurveTo(C + Math.cos(a + 0.12) * (r0 + r1) / 2, C + Math.sin(a + 0.12) * (r0 + r1) / 2, C + Math.cos(a) * r1, C + Math.sin(a) * r1);
    x.quadraticCurveTo(C + Math.cos(a - 0.2) * (r0 + r1) / 2, C + Math.sin(a - 0.2) * (r0 + r1) / 2, C + Math.cos(a + 0.08) * r0, C + Math.sin(a + 0.08) * r0);
    x.fill();
  }
  x.beginPath();
  for (let i = 0; i <= 16; i++) { const a = (i / 16) * TAU, r = i % 2 ? C * 0.22 : C * 0.4; i ? x.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r) : x.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r); }
  x.closePath(); x.globalAlpha = 0.7; x.fill(); x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Tekstur tebasan tinta sumi (sabit tebal → menipis, tepi berserat). */
function sumiTexture() {
  const W = 512, H = 128, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d")!;
  for (let k = 0; k < 40; k++) {
    const y = H * (0.25 + (k / 40) * 0.5), a = 0.15 + 0.85 * Math.sin((k / 40) * PI);
    x.strokeStyle = `rgba(255,255,255,${a * 0.5})`; x.lineWidth = 2 + Math.random() * 3;
    x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(W * 0.3, y - 10 + Math.random() * 20, W * 0.7, y - 8 + Math.random() * 16, W * (0.75 + Math.random() * 0.25), H / 2 + (y - H / 2) * 0.2); x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Kelopak sakura (sprite kecil berwarna). */
function petalTexture() {
  const S = 64, c = document.createElement("canvas"); c.width = c.height = S;
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff"; x.beginPath(); x.moveTo(32, 6); x.bezierCurveTo(58, 18, 52, 50, 32, 58); x.bezierCurveTo(12, 50, 6, 18, 32, 6); x.fill();
  x.globalCompositeOperation = "destination-out"; x.beginPath(); x.moveTo(26, 6); x.lineTo(32, 16); x.lineTo(38, 6); x.fill();
  return new THREE.CanvasTexture(c);
}
function smokeTexture() {
  const S = 128, c = document.createElement("canvas"); c.width = c.height = S;
  const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, "rgba(255,255,255,0.9)"); g.addColorStop(0.5, "rgba(255,255,255,0.35)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, S, S); return new THREE.CanvasTexture(c);
}

export function createRegionFx() {
  const root = new THREE.Group(); root.name = "region-fx";
  const o = new THREE.Object3D(), col = new THREE.Color(), v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const pools: THREE.InstancedMesh[] = [];
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, col.set(0xffffff));
    root.add(m); pools.push(m); return m;
  };
  const toon = () => new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: mats().grad });
  // REVISI ODA v2: di lantai 40 semua warna oranye/emas dipetakan ulang ke palet neraka (merah darah / ungu iblis)
  let hell = false; const hsl = { h: 0, s: 0, l: 0 };
  const put = (m: THREE.InstancedMesh, c: number, k = 1) => {
    if (m.count >= m.instanceMatrix.count) return;
    o.updateMatrix(); const i = m.count++; m.setMatrixAt(i, o.matrix); col.set(c);
    if (hell) { col.getHSL(hsl); if (hsl.s > 0.25 && hsl.h > 0.02 && hsl.h < 0.2) { if (hsl.h < 0.1) col.setHSL(0.985, Math.min(1, hsl.s * 1.05), Math.min(0.62, hsl.l * 0.85)); else col.setHSL(0.79, 0.85, Math.min(0.6, hsl.l * 0.7)); } }
    if (k !== 1) col.multiplyScalar(k); m.setColorAt(i, col);
  };
  const fire = createFlamePool(280); root.add(fire.mesh);

  // ---- geometri
  // keris berluk (7 lekuk) memanjang +Z
  const kerisGeo = (() => {
    const pts: THREE.Vector2[] = []; const N = 28;
    for (let i = 0; i <= N; i++) { const u = i / N, w = 0.16 * (1 - u * 0.85), wav = Math.sin(u * PI * 7) * 0.07 * (1 - u); pts.push(new THREE.Vector2(wav + w, u * 2.4)); }
    for (let i = N; i >= 0; i--) { const u = i / N, w = 0.16 * (1 - u * 0.85), wav = Math.sin(u * PI * 7) * 0.07 * (1 - u); pts.push(new THREE.Vector2(wav - w, u * 2.4)); }
    return new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.04, bevelEnabled: false }).translate(0, 0, -0.02).rotateX(PI / 2);
  })();
  const keris = inst(kerisGeo, toon(), 24), kerisGlow = inst(kerisGeo.clone().scale(1.5, 1.5, 1.15), add(0.55), 24);
  const rootSpike = inst(new THREE.ConeGeometry(0.35, 1.8, 5).translate(0, 0.9, 0), toon(), 120);
  const ring = inst(new THREE.RingGeometry(0.92, 1, 96).rotateX(-PI / 2), add(0.85), 32);
  const ringInner = inst(new THREE.RingGeometry(0.6, 1, 96).rotateX(-PI / 2), add(0.25), 32);
  const disc = inst(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), add(0.3), 40);
  const surya = inst(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: suryaTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 12);
  const sumiMat = new THREE.MeshBasicMaterial({ map: sumiTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const arcGeo = (() => { const g = new THREE.RingGeometry(0.75, 1, 48, 1, 0, 1); const uv = g.getAttribute("uv") as THREE.BufferAttribute, p = g.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, clamp01(a), (r - 0.75) / 0.25); } return g.rotateX(-PI / 2); })();
  const slash = inst(arcGeo, sumiMat, 24);
  const laneGeo = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5);
  const lane = inst(laneGeo, add(0.5), 220), laneCore = inst(laneGeo, add(0.95), 420);
  const tracer = inst(new THREE.CylinderGeometry(0.05, 0.05, 1, 6).rotateX(PI / 2), add(1), 96);
  const troop = inst(new THREE.CylinderGeometry(0.22, 0.3, 1.6, 6).translate(0, 0.8, 0), toon(), 80);
  const troopHead = inst(new THREE.ConeGeometry(0.42, 0.3, 10).translate(0, 1.85, 0), toon(), 80);
  const spear = inst(new THREE.CylinderGeometry(0.025, 0.025, 2.6, 4).rotateX(PI / 2 - 0.1).translate(0, 1.2, 0.8), toon(), 80);
  const gunBody = inst(new THREE.CylinderGeometry(0.28, 0.34, 1.5, 8).translate(0, 0.75, 0), toon(), 24);
  const gunHat = inst(new THREE.ConeGeometry(0.5, 0.32, 12).translate(0, 1.7, 0), toon(), 24);
  const gunBarrel = inst(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 6).rotateX(PI / 2).translate(0, 1.25, 0.6), toon(), 24);
  const muzzle = inst(new THREE.SphereGeometry(0.4, 10, 8), add(0.9), 64);
  const pillar = inst(new THREE.CylinderGeometry(1.2, 1.5, 7, 8).translate(0, 3.5, 0), toon(), 12);
  const pillarCap = inst(new THREE.CylinderGeometry(1.7, 1.4, 0.8, 8).translate(0, 7.2, 0), toon(), 12);
  const shard = inst(new THREE.DodecahedronGeometry(0.6, 0), toon(), 180);
  // REVISI: TARING BUMI — taring batu bergerigi yang meletus dari tanah (pengganti batu bata jatuh)
  const fangGeo = (() => { const g = new THREE.ConeGeometry(1, 1, 6, 3).translate(0, 0.5, 0); const p = g.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), j = 1 + (Math.sin(i * 12.9898) * 43758.5453 % 1) * 0.28 * (1 - y); p.setX(i, p.getX(i) * j); p.setZ(i, p.getZ(i) * (2 - j) * 0.92); }
    g.computeVertexNormals(); return g; })();
  const fang = inst(fangGeo, toon(), 340), fangGlow = inst(fangGeo, add(0.4), 340);
  const bolt = inst(new THREE.CylinderGeometry(0.12, 0.04, 1, 5).translate(0, 0.5, 0), add(1), 48);
  const orb = inst(new THREE.IcosahedronGeometry(1, 1), add(0.9), 96);
  const orbHalo = inst(new THREE.IcosahedronGeometry(1, 1), add(0.3), 48);
  const head = inst(new THREE.ConeGeometry(0.9, 2.4, 8).rotateX(PI / 2), toon(), 16);
  const eye = inst(new THREE.SphereGeometry(0.16, 8, 6), add(1), 32);
  const club = inst(new THREE.CylinderGeometry(0.35, 0.25, 2.6, 8).rotateZ(PI / 2), toon(), 8);
  const petalMat = new THREE.MeshBasicMaterial({ map: petalTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, alphaTest: 0.05 });
  const petal = inst(new THREE.PlaneGeometry(0.3, 0.3), petalMat, 200);
  const smokeMat = new THREE.MeshBasicMaterial({ map: smokeTexture(), transparent: true, depthWrite: false, fog: false, opacity: 0.55 });
  const smoke = inst(new THREE.PlaneGeometry(1, 1), smokeMat, 260);
  const wave = inst(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true, -0.9, 1.8).translate(0, 0.5, 0), add(0.55), 16);
  const cam = new THREE.Quaternion();
  // ---- REVISI ODA v2: Senapan Melayang (Phantom Tanegashima) berpelat besi hitam + aura ungu
  const gunIron = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.85, roughness: 0.35 });
  const pGunBarrel = inst(new THREE.CylinderGeometry(0.045, 0.06, 1.5, 10).rotateX(PI / 2).translate(0, 0, 0.55), gunIron, 64);
  const pGunStock = inst(new THREE.BoxGeometry(0.13, 0.2, 0.75).translate(0, -0.06, -0.38), toon(), 64);
  const pGunBand = inst(new THREE.TorusGeometry(0.075, 0.018, 6, 12), gunIron, 192);
  const pGunAura = inst(new THREE.CylinderGeometry(0.16, 0.2, 2.1, 10, 1, true).rotateX(PI / 2).translate(0, 0, 0.25), add(0.32), 64);
  // Tebasan Pedang Iblis: bilah sabit hitam (meruncing di ujung) bertepi ungu neraka
  const crescentGeo = (span: number) => {
    const N = 40, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) { const u = i / N, a = -span / 2 + span * u, th = 0.06 + 0.3 * Math.sin(u * PI) ** 0.8; pos.push(Math.sin(a), 0, Math.cos(a), Math.sin(a) * (1 - th), 0, Math.cos(a) * (1 - th)); if (i < N) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
  };
  const darkMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const CSPANS = [1.2, 1.7, 2.2, 3.8];
  const cDark = CSPANS.map((sp) => inst(crescentGeo(sp), darkMat, 16)), cEdge = CSPANS.map((sp) => inst(crescentGeo(sp), add(0.85), 16));
  // retakan dimensi (Kurogane Battou) & kerucut ledakan mesiu (Shisouka) & lambang Mon Oda (ultimate)
  const crack = inst(new THREE.BoxGeometry(1, 1, 1), darkMat, 160), crackGlow = inst(new THREE.BoxGeometry(1, 1, 1), add(0.7), 160);
  const coneGeo = (() => { const g = new THREE.CircleGeometry(1, 28, PI / 2 - 0.6, 1.2).rotateX(-PI / 2); return g; })();
  const blastCone = inst(coneGeo, add(0.8), 12);
  const monTex = (() => {
    const S = 512, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d")!, C = S / 2;
    x.strokeStyle = "#fff"; x.fillStyle = "#fff"; x.lineWidth = 12;
    x.beginPath(); x.arc(C, C, C - 10, 0, TAU); x.stroke();
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - PI / 2; x.beginPath(); x.ellipse(C + Math.cos(a) * C * 0.42, C + Math.sin(a) * C * 0.42, C * 0.34, C * 0.25, a, 0, TAU); x.lineWidth = 10; x.stroke(); }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - PI / 2 + PI / 5; x.beginPath(); x.ellipse(C + Math.cos(a) * C * 0.2, C + Math.sin(a) * C * 0.2, C * 0.12, C * 0.07, a, 0, TAU); x.fill(); }
    x.beginPath(); x.arc(C, C, C * 0.1, 0, TAU); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const mon = inst(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: monTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 2);

  const flash = (b: BFx) => clamp01((b.t - b.d) / Math.max(0.0001, b.dur - b.d));
  const warnK = (b: BFx) => (b.d > 0 ? clamp01(b.t / b.d) : 1);
  const laneAt = (x: number, z: number, x2: number, z2: number, w: number, c: number, k: number, core = false) => {
    const L = Math.hypot(x2 - x, z2 - z); if (L < 0.01) return;
    o.position.set(x, 0.07, z); o.rotation.set(0, Math.atan2(x2 - x, z2 - z), 0); o.scale.set(w * 2, 1, L);
    put(core ? laneCore : lane, c, k);
  };

  return {
    root,
    update(g: Game, time: number, camera?: THREE.Camera) {
      for (const m of pools) m.count = 0;
      fire.begin();
      // Lantai 40 (Oda Nobunaga): semua api memakai API NERAKA merah-ungu — beda jelas dari api emas Cyrus.
      { const m = g.wave === 40 ? hellFlameMaterial() : flameMaterial(); if (fire.mesh.material !== m) fire.mesh.material = m; }
      hell = g.wave === 40;
      if (camera) cam.copy(camera.quaternion);
      // ---- objek arena dari state: pilar candi (Lantai 30) & penembak teppo (Lantai 40)
      const rv = regionView(g);
      if (rv) {
        for (const pl of rv.pillars) {
          const x = Math.cos(pl.a) * pl.r, z = Math.sin(pl.a) * pl.r, sink = pl.crumbleT;
          o.position.set(x, -sink * 7, z); o.rotation.set(sink * 0.4, pl.a, 0); o.scale.set(1, 1 - sink * 0.6, 1);
          put(pillar, 0x7a7466); put(pillarCap, 0x8a5a3a);
        }
        for (const gn of rv.gunners) {
          o.position.set(gn.x, 0, gn.z); o.rotation.set(0, gn.yaw, 0); o.scale.setScalar(1);
          put(gunBody, 0x3a2a24); put(gunHat, 0x1a1a1e); put(gunBarrel, 0x2a2a2e);
        }
        // Senapan Melayang Oda: laras besi hitam, popor gelap, pita besi, aura ungu; kilat moncong merah darah + asap hitam
        for (let gi = 0; gi < rv.guns.length; gi++) {
          const gn = rv.guns[gi]!; const born = clamp01((g.time - gn.born) / 0.35); if (born <= 0) continue;
          const fadeOut = Number.isFinite(gn.die) ? clamp01((gn.die - g.time) / 0.3) : 1, sc = born * fadeOut; if (sc <= 0.01) continue;
          const since = g.time - gn.shot, kick = since >= 0 && since < 0.2 ? (1 - since / 0.2) * 0.25 : 0;
          o.position.set(gn.x - Math.sin(gn.yaw) * kick, gn.y, gn.z - Math.cos(gn.yaw) * kick); o.rotation.set(-0.05, gn.yaw, Math.sin(time * 2 + gi) * 0.1); o.scale.setScalar(sc * 1.15);
          put(pGunBarrel, 0x26222c); put(pGunStock, 0x3a1418); put(pGunAura, gi % 2 ? 0x6a1090 : 0x9a0e14, 0.55 + Math.sin(time * 6 + gi) * 0.2);
          const bx = o.position.x, by = o.position.y, bz = o.position.z, sy = Math.sin(gn.yaw), cy = Math.cos(gn.yaw);
          for (const zz of [0.1, 0.55, 1.05]) { o.position.set(bx + sy * zz * sc, by, bz + cy * zz * sc); o.rotation.set(0, gn.yaw, 0); o.scale.setScalar(sc); put(pGunBand, 0x4a4250); }
          if (since >= 0 && since < 0.14) { const f = 1 - since / 0.14; o.position.set(bx + sy * 1.4 * sc, by, bz + cy * 1.4 * sc); o.rotation.set(0, gn.yaw, 0); o.scale.set(0.6 + f * 0.7, 0.6 + f * 0.7, 1.2 + f * 2.2); put(muzzle, 0xff3020, f); o.scale.setScalar(0.4 * f + 0.2); put(muzzle, 0xb040ff, f * 0.7); }
          if (since >= 0 && since < 1.0) for (let k = 0; k < 3; k++) { const e2 = since, dd = 1.5 + k * 0.35 + e2 * (1 + k * 0.4); o.position.set(bx + sy * dd, by + e2 * (0.6 + k * 0.3), bz + cy * dd); o.quaternion.copy(cam); o.scale.setScalar(0.45 + e2 * 1.8 + k * 0.15); put(smoke, 0x18141a, 0.75 * (1 - e2) * (1 - k * 0.2)); }
          else if (hash(gi + Math.floor(time * 3)) > 0.8) { o.position.set(bx, by + 0.2, bz); o.quaternion.copy(cam); o.scale.setScalar(0.5); put(smoke, 0x2a1030, 0.25); }
        }
        if (rv.ult && rv.ult.kind === 2) {
          // Domain Honno-ji: lambang Mon Oda raksasa merah darah di lantai + lingkar api neraka
          const u = clamp01(rv.ult.t / 0.8) * (1 - clamp01((rv.ult.t - rv.ult.dur + 0.6) / 0.6));
          o.position.set(0, 0.09, 0); o.rotation.set(0, time * 0.15, 0); o.scale.setScalar(15 * (0.8 + 0.2 * u)); put(mon, 0x9a0e14, 1.4 * u);
          o.scale.setScalar(15.4); o.rotation.y = -time * 0.1; put(mon, 0x6a1090, 0.5 * u);
        }
        if (rv.honnoji > 0) {
          // api Honno-ji: lingkar api di tepi arena saat Oda di bar nyawa terakhir
          const R = 31, n = 40;
          for (let i = 0; i < n; i++) { const a = (i / n) * TAU + time * 0.05; fire.put(Math.cos(a) * R, 0, Math.sin(a) * R, 2.2, (2.4 + hash(i) * 2) * rv.honnoji, 0.8 * rv.honnoji, 0xff6a30); }
        }
      }
      for (let bi = 0; bi < g.bfx.length; bi++) {
        const b = g.bfx[bi]!;
        if (b.k < BFX.RKERIS || b.k > BFX.RBLAST) continue;
        const c = COL[b.c] ?? 0xffffff, seed = bi * 7.13 + b.x * 0.37 + b.z * 0.51;
        const life = clamp01(b.t / b.dur), fade = 1 - clamp01((b.t - b.dur * 0.75) / (b.dur * 0.25));
        switch (b.k) {
          case BFX.RKERIS: {
            // Tikaman keris pusaka: garis peringatan emas, lalu keris raksasa melesat + jejak gelombang emas
            laneAt(b.x, b.z, b.x2, b.z2, b.r, c, 0.25 + warnK(b) * 0.4);
            const u = flash(b); if (b.t < b.d) break;
            const yaw = Math.atan2(b.x2 - b.x, b.z2 - b.z);
            o.position.set(b.x + (b.x2 - b.x) * u, b.y, b.z + (b.z2 - b.z) * u); o.rotation.set(0, yaw, 0); o.scale.setScalar(1.3);
            put(keris, 0xe8d8a8); put(kerisGlow, c, fade);
            laneAt(b.x, b.z, o.position.x, o.position.z, b.r * 0.4, 0xfff0b0, fade, true);
            break;
          }
          case BFX.RSTONE: {
            // REVISI: TARING BUMI — bukan lagi batu bata yang dilempar dari langit. Retakan menyala di tanah (peringatan),
            //  lalu gugusan taring batu bergerigi MELETUS dari tanah dengan serpihan & debu, kemudian amblas kembali.
            const lava = b.c === 4, k = warnK(b);
            const rockA = lava ? 0x2e2628 : 0x7a6450, rockB = lava ? 0x4a3c36 : 0x9c8466, glowC = lava ? 0xff6a20 : 0xffb850;
            o.rotation.set(0, 0, 0); o.position.set(b.x, 0.06, b.z); o.scale.setScalar(b.r * (0.45 + k * 0.75)); put(disc, glowC, (b.t < b.d ? 0.18 + 0.3 * k : 0.3) * fade);
            for (let i = 0; i < 6; i++) { const a = b.yaw + (i / 6) * TAU + hash(i + seed) * 0.5, L = b.r * (0.9 + hash(i * 3 + seed) * 0.7) * (0.35 + 0.65 * k); laneAt(b.x, b.z, b.x + Math.sin(a) * L, b.z + Math.cos(a) * L, 0.05 + b.r * 0.03, glowC, (0.45 + 0.55 * k) * fade, true); }
            if (b.t < b.d) break;
            const e = b.t - b.d, rise = clamp01(e / 0.13), sink = clamp01((b.t - b.dur * 0.72) / (b.dur * 0.28));
            const pop = rise < 1 ? rise * rise * (3 - 2 * rise) * 1.15 : 1.15 - Math.min(0.15, (e - 0.13) * 0.9), hk = Math.max(0.02, pop * (1 - sink));
            for (let i = 0; i < 6; i++) {
              const ctr = i === 0, a = b.yaw + (i / 5) * TAU, dd = ctr ? 0 : b.r * (0.5 + hash(i + seed) * 0.25), tilt = ctr ? 0.05 : 0.38 + hash(i * 5 + seed) * 0.2;
              const H = b.r * (ctr ? 2.1 : 1.0 + hash(i * 7 + seed) * 0.7), W2 = b.r * (ctr ? 0.5 : 0.32);
              o.position.set(b.x + Math.sin(a) * dd, -0.2 - sink * 0.6, b.z + Math.cos(a) * dd);
              o.rotation.set(Math.cos(a) * tilt, i * 1.3 + seed, -Math.sin(a) * tilt); o.scale.set(W2, H * hk, W2);
              put(fang, i % 2 ? rockA : rockB);
              o.scale.set(W2 * 1.1, H * hk * 0.42, W2 * 1.1); put(fangGlow, glowC, (lava ? 0.7 : 0.45) * (1 - sink));
            }
            if (e < 0.7) for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + seed, sp = b.r * (2.2 + hash(i) * 1.5), tt = e; o.position.set(b.x + Math.sin(a) * sp * tt, 0.3 + tt * 6 - tt * tt * 11, b.z + Math.cos(a) * sp * tt); o.rotation.set(tt * 9 + i, i, tt * 7); o.scale.setScalar(0.12 + b.r * 0.12); if (o.position.y > 0) put(shard, rockA); }
            if (e < 1.0) for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + seed * 2, rr = b.r * (0.6 + e * 1.4); o.position.set(b.x + Math.sin(a) * rr, 0.4 + e * 1.4 + hash(i) * 0.5, b.z + Math.cos(a) * rr); o.quaternion.copy(cam); o.scale.setScalar(b.r * (0.8 + e * 1.6)); put(smoke, lava ? 0x4a3a36 : 0xc8a878, 0.55 * (1 - e)); }
            if (lava && sink < 1) for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + seed; fire.put(b.x + Math.sin(a) * b.r * 0.5, 0, b.z + Math.cos(a) * b.r * 0.5, b.r * 0.6, b.r * 1.2 * (1 - sink), 0.8, 0xff7a30); }
            break;
          }
          case BFX.RROOT: {
            // Akar batu menjalar dari boss → pemain (duri batu muncul berurutan)
            const L = Math.hypot(b.x2 - b.x, b.z2 - b.z), n = Math.max(4, Math.round(L / 0.9)), grow = clamp01(b.t / Math.max(0.01, b.d));
            laneAt(b.x, b.z, b.x2, b.z2, b.r, c, 0.25 * fade);
            for (let i = 0; i < n; i++) {
              const f = i / (n - 1); if (f > grow) break;
              const side = (i % 2 ? 1 : -1) * b.r * 0.5 * hash(i + seed);
              const yaw = Math.atan2(b.x2 - b.x, b.z2 - b.z), px = Math.cos(yaw) * side, pz = -Math.sin(yaw) * side;
              o.position.set(b.x + (b.x2 - b.x) * f + px, -0.2, b.z + (b.z2 - b.z) * f + pz); o.rotation.set((hash(i * 3) - 0.5) * 0.6, i, (hash(i * 5) - 0.5) * 0.6);
              o.scale.set(b.r * 0.9, b.r * (0.8 + hash(i * 7) * 0.8) * fade, b.r * 0.9); put(rootSpike, b.c === 5 ? 0x3a6a3a : 0x6a5a48);
            }
            break;
          }
          case BFX.RSTORM: {
            // Pusaran debu/badai: partikel berputar + cincin (yaw=1 → seluruh arena, ultimate)
            const R = b.r, n = b.yaw === 1 ? 70 : 28;
            for (let i = 0; i < n; i++) {
              const a = (i / n) * TAU + time * (1.5 + hash(i) * 2), rr = R * (0.3 + hash(i * 3.1) * 0.7), y = (hash(i * 5.3) * 4 + time * 3) % 5;
              o.position.set(b.x + Math.cos(a) * rr, y, b.z + Math.sin(a) * rr); o.quaternion.copy(cam); o.scale.setScalar(1.4 + hash(i) * 1.4); put(smoke, b.c === 1 ? 0xffd890 : b.c === 0 ? 0xbfe6ff : 0xc8a070, 0.6 * fade);
            }
            o.rotation.set(0, 0, 0); o.position.set(b.x, 0.08, b.z); o.scale.setScalar(R); put(ring, c, 0.6 * fade);
            break;
          }
          case BFX.RSLASH: {
            // Tebasan tinta sumi bercahaya (sabit) — y2 = lebar sudut; x2/z2 → gelombang tebasan yang melaju
            const travel = b.x2 !== b.x || b.z2 !== b.z;
            const u = flash(b);
            const cx = travel ? b.x + (b.x2 - b.x) * u : b.x, cz = travel ? b.z + (b.z2 - b.z) * u : b.z;
            if (travel) laneAt(b.x, b.z, b.x2, b.z2, b.r * 0.5, c, 0.2 * (1 - u));
            if (b.t < b.d) break;
            const span = Math.min(TAU, b.y2 || 1.6);
            if (hell && b.c === 4) {
              // REVISI ODA v2: Tebasan Pedang Iblis — bilah sabit HITAM bertepi ungu neraka (bukan busur api pipih)
              let ci = 0; for (let q = 1; q < CSPANS.length; q++) if (Math.abs(CSPANS[q]! - span) < Math.abs(CSPANS[ci]! - span)) ci = q;
              const rr = b.r * (0.8 + u * 0.3), a1 = 1 - u * 0.85;
              o.position.set(cx, b.y, cz); o.rotation.set(0, b.yaw + (travel ? 0 : (u - 0.5) * 0.5), 0.05);
              o.scale.setScalar(rr * 1.04); put(cEdge[ci]!, 0x6a1090, 1.4 * a1); o.scale.setScalar(rr * 1.015); put(cEdge[ci]!, 0x9a0e14, 0.9 * a1);
              o.scale.setScalar(rr); put(cDark[ci]!, 0x18141a, 1);
              o.position.y = b.y + 0.12; put(cDark[ci]!, 0x0a080c, 1);
              const nF = 7;
              for (let j = 0; j < nF; j++) { const a = b.yaw - span / 2 + (span * j) / (nF - 1); if (j % 2) fire.put(cx + Math.sin(a) * rr, b.y - 0.9, cz + Math.cos(a) * rr, 0.6, 1.1 * (1 - u), 1 - u, 0xb040ff); }
              break;
            }
            o.position.set(cx, b.y, cz); o.rotation.set(0, b.yaw + span / 2 - PI / 2 + (travel ? 0 : (1 - u) * 0.6), 0);
            o.scale.set(b.r * (0.75 + u * 0.3), 1, b.r * (0.75 + u * 0.3) * (span / 1)); o.scale.z = o.scale.x;
            // arcGeo menyapu 1 rad; ulangi untuk sudut lebar
            const segs = Math.max(1, Math.ceil(span));
            for (let s = 0; s < segs; s++) { o.rotation.y = b.yaw + span / 2 - PI / 2 - s * (span / segs); put(slash, c, 1.3 * (1 - u * 0.8)); }
            // REVISI: tebasan Oda = bulan sabit API sungguhan (lidah api di sepanjang busur); tebasan Gajah Mada = debu tanah
            if (b.c === 4 || b.c === 7) {
              const nF = Math.min(16, 6 + Math.round(span * 3)), rr = b.r * (0.75 + u * 0.3) * 0.9;
              for (let j = 0; j < nF; j++) {
                const a = b.yaw - span / 2 + (span * j) / Math.max(1, nF - 1), px = cx + Math.sin(a) * rr, pz = cz + Math.cos(a) * rr, tip = Math.sin((j / Math.max(1, nF - 1)) * PI);
                if (b.c === 4) fire.put(px, b.y - 0.9, pz, 0.7 + tip * 0.9, (1.0 + tip * 1.6) * (1 - u * 0.7), 1 - u * 0.6, j % 3 ? 0xff7a2a : 0xffc060);
                else if (j % 2 === 0) { o.position.set(px, 0.5 + u, pz); o.quaternion.copy(cam); o.scale.setScalar(0.9 + u * 1.6); put(smoke, 0xc8a878, 0.5 * (1 - u)); }
              }
            }
            break;
          }
          case BFX.RTROOP: {
            // Siluet pasukan menyerbu (Bhayangkara / ashigaru yari) sepanjang jalur
            laneAt(b.x, b.z, b.x2, b.z2, 1.4, c, 0.3 * warnK(b));
            const u = b.t < b.d ? 0 : flash(b), yaw = Math.atan2(b.x2 - b.x, b.z2 - b.z), nx = Math.cos(yaw), nz = -Math.sin(yaw);
            for (let i = 0; i < 5; i++) {
              const side = (i - 2) * 0.7, lag = Math.abs(i - 2) * 0.06, f = clamp01(u - lag);
              o.position.set(b.x + (b.x2 - b.x) * f + nx * side, Math.abs(Math.sin(time * 14 + i)) * 0.15, b.z + (b.z2 - b.z) * f + nz * side); o.rotation.set(0.15, yaw, 0); o.scale.setScalar(1);
              const body = b.c === 4 ? 0x5a2a20 : 0x7a3a22; put(troop, body, fade); put(troopHead, b.c === 4 ? 0x1a1a1e : 0x9a2222, fade); put(spear, 0x6a5038, fade);
            }
            break;
          }
          case BFX.RBULLET: {
            // REVISI: tembakan tanegashima — garis bidik merah TIPIS yang menajam, lalu kilat moncong, peluru berjejak cahaya,
            //  kepulan asap mesiu di moncong & percikan di titik akhir (bukan lagi jalur lebar yang menumpuk).
            const k = warnK(b), dx = b.x2 - b.x, dz = b.z2 - b.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, yaw = Math.atan2(dx, dz);
            if (b.t < b.d) {
              laneAt(b.x, b.z, b.x2, b.z2, b.r, 0xff2a18, 0.08 + 0.12 * k);
              laneAt(b.x, b.z, b.x2, b.z2, 0.04 + 0.05 * (1 - k), 0xff4a30, 0.4 + 0.6 * k, true);
              o.rotation.set(0, 0, 0); o.position.set(b.x, b.y, b.z); o.scale.setScalar(0.12 + 0.22 * k); put(orb, 0xffb060, 0.5 + 0.5 * k);
              break;
            }
            const e = b.t - b.d, u = clamp01(e / 0.14), head = u * L, tail = Math.max(0, head - 4);
            if (e < 0.22) {
              const mid = (head + tail) / 2, len = Math.max(0.2, head - tail), al = 1 - clamp01((e - 0.14) / 0.08);
              o.position.set(b.x + ux * mid, b.y, b.z + uz * mid); o.rotation.set(0, yaw, 0);
              o.scale.set(1.6, 1.6, len); put(tracer, hell ? 0xffc8d0 : 0xfff6d0, al); o.scale.set(4.5, 4.5, len); put(tracer, hell ? (b.c === 3 ? 0x8a20d0 : 0x9a0e14) : 0xff8a30, (hell ? 0.7 : 0.45) * al);
              o.position.set(b.x + ux * head, b.y, b.z + uz * head); o.scale.setScalar(0.35); put(orb, 0xffe0a0, al);
            }
            if (e < 0.12) { const f = 1 - e / 0.12; o.position.set(b.x + ux * 0.45, b.y, b.z + uz * 0.45); o.rotation.set(0, yaw, 0); o.scale.set(0.5 + 0.5 * f, 0.5 + 0.5 * f, 0.9 + 1.4 * f); put(muzzle, 0xffd070, f); fire.put(b.x + ux * 0.5, b.y - 0.3, b.z + uz * 0.5, 0.5, 0.7 * f, f, 0xffa040); }
            for (let i = 0; i < 4; i++) { const dd = 0.4 + i * 0.4 + e * (1.2 + i * 0.3); o.position.set(b.x + ux * dd, b.y + e * (0.7 + i * 0.2), b.z + uz * dd); o.quaternion.copy(cam); o.scale.setScalar(0.35 + e * 1.6 + i * 0.12); put(smoke, hell ? 0x18141a : 0xd8d0c4, (hell ? 0.7 : 0.5) * fade * (1 - i * 0.18)); }
            if (u >= 1 && e < 0.5) { const ee = e - 0.14; for (let i = 0; i < 6; i++) { const a = yaw + PI + (hash(i + seed) - 0.5) * 2.2, sp = 5 + hash(i * 3) * 4; o.rotation.set(0, 0, 0); o.position.set(b.x2 + Math.sin(a) * sp * ee, 0.6 + ee * 3 - ee * ee * 12, b.z2 + Math.cos(a) * sp * ee); o.scale.setScalar(0.07); if (o.position.y > 0) put(orb, 0xffc070, 1 - ee * 2); } }
            break;
          }
          case BFX.RGUNNER: {
            // Penembak muncul dari tanah membawa teppo (sebelum barisan menembak)
            const u = clamp01(b.t / 0.35);
            o.position.set(b.x, (u - 1) * 2, b.z); o.rotation.set(0, b.yaw, 0); o.scale.setScalar(1);
            put(gunBody, 0x3a2a24); put(gunHat, 0x1a1a1e); put(gunBarrel, 0x2a2a2e);
            if (b.t > b.d && b.t < b.d + 0.18) { o.position.set(b.x + Math.sin(b.yaw) * 1.3, 1.25, b.z + Math.cos(b.yaw) * 1.3); o.scale.setScalar(1.3); put(muzzle, 0xffc060); }
            break;
          }
          case BFX.RFLARE: {
            // Panah api/peluru suar jatuh → kobaran
            const k = warnK(b);
            if (b.r > 0) { o.position.set(b.x2, 0.06, b.z2); o.rotation.set(0, 0, 0); o.scale.setScalar(b.r * (0.4 + k * 0.6)); put(disc, 0xff5a2a, 0.35 * fade); o.scale.setScalar(b.r); put(ringInner, 0xff8a40, 0.6 * fade); }
            if (b.t < b.d) { const u = k; o.position.set(b.x2, b.y + (1 - u) * 16 + 0.5, b.z2); o.scale.setScalar(0.35); put(orb, 0xffd080); fire.put(o.position.x, o.position.y - 0.4, o.position.z, 0.6, 1.4, 1, 0xff7a30); }
            else if (b.r > 0) for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + seed, d = b.r * 0.55 * hash(i + seed); fire.put(b.x2 + Math.cos(a) * d, 0, b.z2 + Math.sin(a) * d, b.r * 0.6, b.r * (0.8 + hash(i) * 0.8) * fade, fade, 0xff6a2a); }
            else { o.position.set(b.x, b.y, b.z); o.scale.setScalar(1 + life * 2); put(orbHalo, 0xff6a2a, fade); }
            break;
          }
          case BFX.RFIRE: {
            // Jejak api membakar (garis atau lingkaran)
            const L = Math.hypot(b.x2 - b.x, b.z2 - b.z), n = Math.max(1, Math.round(L / 1.4)), grow = clamp01(b.t / 0.4);
            for (let i = 0; i <= n; i++) { const f = n ? i / n : 0; fire.put(b.x + (b.x2 - b.x) * f + (hash(i + seed) - 0.5) * b.r, 0, b.z + (b.z2 - b.z) * f + (hash(i * 2 + seed) - 0.5) * b.r, b.r * 1.3, b.r * (1.3 + hash(i) * 0.8) * grow * fade, fade * 0.9, 0xff6a2a); }
            if (L < 0.01) { o.position.set(b.x, 0.06, b.z); o.rotation.set(0, 0, 0); o.scale.setScalar(b.r); put(disc, 0xff4a1a, 0.3 * fade); }
            break;
          }
          case BFX.RRING: {
            // Gelombang kejut menjalar (dash saat lewat!) — yaw=1 berapi
            const u = b.t < b.d ? 0 : (b.t - b.d) * b.y2, r = Math.min(b.r, u);
            if (b.t < b.d) { o.position.set(b.x, 0.07, b.z); o.rotation.set(0, 0, 0); o.scale.setScalar(1.5 + warnK(b) * 1.5); put(ring, c, 0.8); break; }
            if (u > b.r) break;
            o.position.set(b.x, 0.08, b.z); o.rotation.set(0, 0, 0); o.scale.setScalar(r); put(ring, c, 1.2); o.scale.setScalar(r * 1.02); put(ringInner, c, 0.6);
            o.scale.set(r, 1.2, r); put(wave, c, 0.6); o.rotation.y = PI; put(wave, c, 0.6); o.rotation.y = PI / 2; put(wave, c, 0.4); o.rotation.y = -PI / 2; put(wave, c, 0.4);
            if (b.yaw === 1) for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + seed; fire.put(b.x + Math.cos(a) * r, 0, b.z + Math.sin(a) * r, 1.6, 2.2, 0.8, 0xff5a2a); }
            break;
          }
          case BFX.RGAPRING: {
            // REVISI: gelombang api ber-CELAH (ultimate Oda). x2 = sudut celah, z2 = setengah lebar celah.
            //  Celah ditandai garis cahaya emas di lantai sejak sebelum gelombang muncul.
            const gp = b.x2, gw = b.z2, R0 = b.r, gx = Math.cos(gp), gz = Math.sin(gp);
            const glowK = b.t < b.d ? 0.4 + 0.6 * warnK(b) : 1;
            laneAt(b.x + gx * 2, b.z + gz * 2, b.x + gx * R0, b.z + gz * R0, 0.9, 0xffe080, 0.55 * glowK * fade, true);
            for (const sd of [-1, 1]) { const a = gp + sd * gw; laneAt(b.x + Math.cos(a) * 3, b.z + Math.sin(a) * 3, b.x + Math.cos(a) * R0, b.z + Math.sin(a) * R0, 0.12, 0xfff0c0, 0.7 * glowK * fade, true); }
            if (b.t < b.d) { o.rotation.set(0, 0, 0); o.position.set(b.x, 0.07, b.z); o.scale.setScalar(1.5 + warnK(b) * 1.5); put(ring, c, 0.8); break; }
            const r = Math.min(R0, (b.t - b.d) * b.y2); if (r >= R0) break;
            const N = 64;
            for (let i = 0; i < N; i++) {
              const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU, am = (a0 + a1) / 2;
              if (Math.abs(Math.atan2(Math.sin(am - gp), Math.cos(am - gp))) < gw) continue;
              laneAt(b.x + Math.cos(a0) * r, b.z + Math.sin(a0) * r, b.x + Math.cos(a1) * r, b.z + Math.sin(a1) * r, 0.55, c, 1.1, true);
              if (i % 2 === 0) fire.put(b.x + Math.cos(am) * r, 0, b.z + Math.sin(am) * r, 1.5, 2.6 + hash(i + seed) * 1.2, 0.9, i % 4 ? 0xff6a2a : 0xffa040);
            }
            break;
          }
          case BFX.RRIFT: {
            // Kurogane Battou: retakan HITAM bergerigi di udara sepanjang jalur pedang, bertepi ungu, lalu pecah
            if (b.t < b.d) break;
            const dx = b.x2 - b.x, dz = b.z2 - b.z, L = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, dz), grow = clamp01((b.t - b.d) / 0.12);
            const n = Math.min(40, Math.round(L / 0.7)), shake = b.t > b.dur * 0.55 ? (b.t - b.dur * 0.55) * 4 : 0;
            for (let i = 0; i < n; i++) {
              const f = i / n; if (f > grow) break;
              const jy = (hash(i + seed) - 0.5) * 0.9 * b.r, w = 0.12 + hash(i * 3 + seed) * 0.12;
              o.position.set(b.x + dx * f + (hash(i * 7) - 0.5) * shake, b.y + jy, b.z + dz * f); o.rotation.set((hash(i * 5 + seed) - 0.5) * 1.6, yaw, 0);
              o.scale.set(w * 1.8, 0.9 * b.r * fade, L / n * 1.3); put(crackGlow, i % 3 ? 0x6a1090 : 0x9a0e14, 1.1 * fade);
              o.scale.set(w, 0.75 * b.r * fade, L / n * 1.2); put(crack, 0x0a060c, 1);
            }
            laneAt(b.x, b.z, b.x2, b.z2, 0.25 * b.r, 0x6a1090, 0.8 * fade, true);
            break;
          }
          case BFX.RBLAST: {
            // Shisouka: kerucut ledakan mesiu point-blank — kilat merah darah, inti ungu, asap mesiu hitam pekat
            const k = warnK(b);
            o.position.set(b.x, 0.08, b.z); o.rotation.set(0, b.yaw, 0); o.scale.setScalar(b.r); put(blastCone, 0x9a0e14, b.t < b.d ? 0.15 + 0.35 * k : 0);
            if (b.t < b.d) { o.position.set(b.x + Math.sin(b.yaw) * 0.8, b.y, b.z + Math.cos(b.yaw) * 0.8); o.scale.setScalar(0.15 + 0.2 * k); put(orb, 0xff3040, k); break; }
            const e = b.t - b.d, f = 1 - clamp01(e / 0.18);
            o.position.set(b.x, b.y - 0.2, b.z); o.rotation.set(0, b.yaw, 0); o.scale.setScalar(b.r * (0.6 + 0.4 * (1 - f))); put(blastCone, 0xff2a20, 1.6 * f); o.scale.setScalar(b.r * 0.55); put(blastCone, 0xb040ff, 1.4 * f);
            for (let i = 0; i < 10; i++) { const a = b.yaw + (hash(i + seed) - 0.5) * 1.1, dd = 0.8 + e * (b.r * 1.2) * (0.5 + hash(i * 3) * 0.6); o.position.set(b.x + Math.sin(a) * dd, b.y + (hash(i * 5) - 0.3) * 0.8 + e * 0.8, b.z + Math.cos(a) * dd); o.quaternion.copy(cam); o.scale.setScalar(0.8 + e * 3); put(smoke, 0x18141a, 0.85 * fade); }
            if (e < 0.4) for (let i = 0; i < 5; i++) { const a = b.yaw + (hash(i * 9 + seed) - 0.5) * 1.0, dd = 1 + e * 9; fire.put(b.x + Math.sin(a) * dd, 0, b.z + Math.cos(a) * dd, 0.8, 1.4 * (1 - e * 2.5), 1 - e * 2.5, 0xff3040); }
            break;
          }
          case BFX.RSUN: {
            // Motif Surya Majapahit di tanah (berputar perlahan, memudar)
            o.position.set(b.x, b.y, b.z); o.rotation.set(0, time * 0.4 + seed, 0); o.scale.setScalar(b.r * (0.85 + life * 0.15)); put(surya, c, 1.2 * fade);
            break;
          }
          case BFX.RWAVE: {
            // Ombak Laut Selatan bergulung maju
            laneAt(b.x, b.z, b.x2, b.z2, b.r, c, 0.25 * warnK(b));
            if (b.t < b.d) break;
            const u = flash(b), yaw = Math.atan2(b.x2 - b.x, b.z2 - b.z);
            o.position.set(b.x + (b.x2 - b.x) * u, 0, b.z + (b.z2 - b.z) * u); o.rotation.set(0, yaw + PI / 2, 0); o.scale.set(b.r * 1.3, 2.4 * fade, b.r * 1.3); put(wave, c, 0.9);
            for (let i = 0; i < 8; i++) { o.position.set(o.position.x + (hash(i + seed) - 0.5) * 0.6, 2.2 + hash(i) * 0.6, o.position.z); o.quaternion.copy(cam); o.scale.setScalar(0.8); put(smoke, 0xe8fff8, 0.6 * fade); o.rotation.set(0, yaw + PI / 2, 0); }
            break;
          }
          case BFX.RFOX: {
            // Kitsunebi: bola api rubah biru terbang melengkung
            const u = flash(b), arc = Math.sin(u * PI) * (b.yaw === 1 ? 3 : 1.5);
            o.position.set(b.x + (b.x2 - b.x) * u, b.y + arc, b.z + (b.z2 - b.z) * u); o.rotation.set(0, 0, 0);
            o.scale.setScalar(b.r * 0.55); put(orb, 0xd8f0ff); o.scale.setScalar(b.r * 1.2); put(orbHalo, 0x60a8ff, fade);
            fire.put(o.position.x, o.position.y - b.r * 0.6, o.position.z, b.r * 1.4, b.r * 2.2, 0.9, 0x5aa0ff);
            break;
          }
          case BFX.RBOLT: {
            // Petir badai Susanoo / Gatotkaca: zig-zag dari langit
            const k = warnK(b);
            o.position.set(b.x, 0.06, b.z); o.rotation.set(0, 0, 0); o.scale.setScalar(b.r * (0.4 + k * 0.6)); put(disc, c, 0.3); o.scale.setScalar(b.r); put(ringInner, c, 0.7);
            if (b.t < b.d) break;
            let px = b.x, pz = b.z, py = 0;
            for (let i = 0; i < 8; i++) {
              const nx = b.x + (hash(i + seed + Math.floor(time * 20)) - 0.5) * 1.6, nz = b.z + (hash(i * 2 + seed + Math.floor(time * 20)) - 0.5) * 1.6, ny = py + 3;
              v.set(nx - px, ny - py, nz - pz); const L = v.length(); v.normalize();
              o.position.set(px, py, pz); o.quaternion.setFromUnitVectors(UP, v); o.scale.set(1.4, L, 1.4); put(bolt, 0xffffff, fade); o.scale.set(3, L, 3); put(bolt, c, 0.5 * fade);
              px = nx; pz = nz; py = ny;
            }
            o.quaternion.identity();
            break;
          }
          case BFX.RHEAD: {
            // Kepala ular Orochi menerjang dari langit
            laneAt(b.x, b.z, b.x2, b.z2, 1.2, c, 0.3 * warnK(b));
            const u = b.t < b.d ? 0 : flash(b), yaw = Math.atan2(b.x2 - b.x, b.z2 - b.z);
            o.position.set(b.x + (b.x2 - b.x) * u, b.y + Math.sin(u * PI) * 1.5 - u * 1.4, b.z + (b.z2 - b.z) * u); o.rotation.set(0.2, yaw, 0); o.scale.setScalar(1.1);
            put(head, b.c === 5 ? 0x2e5a2e : 0x5a2a2a, fade);
            for (const s of [-1, 1]) { o.position.x += Math.cos(yaw) * s * 0.35; o.position.z -= Math.sin(yaw) * s * 0.35; o.position.y += 0.4; o.scale.setScalar(1); put(eye, 0xff2020, fade); o.position.y -= 0.4; o.position.x -= Math.cos(yaw) * s * 0.35; o.position.z += Math.sin(yaw) * s * 0.35; }
            break;
          }
          case BFX.RPETAL: {
            // Badai kelopak sakura berputar (Tamamo / Susanoo)
            const n = Math.round(30 + b.r * 6);
            for (let i = 0; i < n; i++) {
              const a = (i / n) * TAU + time * 2 + hash(i) * 2, rr = b.r * (0.2 + life * 0.8) * (0.5 + hash(i * 3) * 0.5);
              o.position.set(b.x + Math.cos(a) * rr, b.y + hash(i * 7) * 2.5 + Math.sin(time * 3 + i) * 0.3, b.z + Math.sin(a) * rr);
              o.rotation.set(time * 3 + i, time * 2 + i * 0.7, i); o.scale.setScalar(1.3 * fade);
              put(petal, b.c === 1 ? 0xffe0a0 : i % 3 ? 0xffb8d0 : 0xffffff);
            }
            break;
          }
          case BFX.RCLUB: {
            // Kanabō Ibaraki dilempar berputar
            const u = flash(b);
            o.position.set(b.x + (b.x2 - b.x) * u, b.y + Math.sin(u * PI) * 3, b.z + (b.z2 - b.z) * u); o.rotation.set(0, Math.atan2(b.x2 - b.x, b.z2 - b.z), time * 14); o.scale.setScalar(1);
            put(club, 0x3a3a40); fire.put(o.position.x, o.position.y - 0.6, o.position.z, 1.2, 1.6, 0.6, 0xff6a20);
            o.rotation.set(0, 0, 0); o.position.set(b.x2, 0.06, b.z2); o.scale.setScalar(2.2); put(ringInner, 0xff5a2a, 0.5 * (1 - u));
            break;
          }
          case BFX.RSMOKE: {
            // Asap teluh hijau pekat (Dukun Teluh / Calon Arang)
            const k = warnK(b);
            o.rotation.set(0, 0, 0); o.position.set(b.x, 0.06, b.z); o.scale.setScalar(b.r * (0.4 + k * 0.6)); put(disc, c, 0.3 * fade);
            for (let i = 0; i < 14; i++) {
              const a = (i / 14) * TAU + time * 0.6 + seed, rr = b.r * (0.2 + hash(i) * 0.8) * (0.4 + k * 0.6);
              o.position.set(b.x + Math.cos(a) * rr, 0.5 + hash(i * 3) * 1.6 + life * 1.2, b.z + Math.sin(a) * rr); o.quaternion.copy(cam); o.scale.setScalar(1.6 + hash(i) * 1.4);
              put(smoke, hell ? (b.c === 6 ? 0x18141a : 0x4a1060) : b.c === 5 ? 0x5aff8a : 0xb070ff, (hell ? 0.75 : 0.5) * fade);
            }
            break;
          }
        }
      }
      for (const m of pools) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
      fire.end();
    },
  };
}
void box; void cone; void cyl;