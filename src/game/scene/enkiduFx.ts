// FILE: src/game/scene/enkiduFx.ts  (hapus SEMUA isi file lama, lalu tempel seluruh isi ini)
// REVISI TOTAL — Efek jurus ENKIDU (Arena Latihan) setara kualitas Gate of Babylon Gilgamesh, warna EMAS BERCAMPUR HIJAU.
// Semua portal terbuka DI TANAH (tidak ada portal di belakang/udara). Senjata = harta yang sama dengan Gilgamesh (treasury.ts)
// dengan aura emas + hijau. Rantai = mata rantai emas beraura hijau dengan ujung tombak emas (seperti rantai Enkidu milik Gilgamesh).
// Membaca g.practice.vfx (diisi engine):
//  0 portal tanah · 1 senjata menyembur dari portal tanah · 2 senjata melesat · 3 rantai lurus bermata tombak · 4 tebasan bilah tulang
//  7 cincin hantaman · 8 tanaman tumbuh · 9 percik · 11 perisai rantai Aegis · 12 perisai bumi emas · 13 sangkar rantai
//  15 celah bumi · 16 rantai hidup melengkung · 17 jaring rantai · 18 portal Enuma (rantai naik ke Enkidu) · 19 padang tanaman (AoE)
//  (5 & 14 lama dipetakan ke portal tanah / semburan senjata agar tak ada sisa efek lama)
// + rantai pemburu (enk.wolves), rantai ular (enk.snakes), jeratan pemain, METEOR UJUNG RANTAI RAKSASA (Enuma Elish).
import * as THREE from "three";
import type { Game } from "../engine";
import { PB, cone, cyl, crystal, glowSprite, mats, shard, sph, tor } from "./builders";
import { treasureGeometries } from "./treasury";
import { gobSurfaceTexture } from "./gobPortal";
import { enkiduView } from "./enkiduView";
import { ENKIDU } from "../rules";
import { enkUltAt } from "../enkiduUltPath";

const fwdZ = new THREE.Vector3(0, 0, 1);
const PI = Math.PI,
  TAU = PI * 2;
const add = (color: number, opacity = 0) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
const sm2 = (x: number) => {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
};
const GOLD = 0xffd257,
  PALE = 0xfff4c8,
  JADE = 0x46f08e;

/** REVISI: portal ENKIDU = portal Gate of Babylon (cairan emas beriak, DOMINAN EMAS) dengan sedikit sentuhan hijau:
 *  pusaran giok tipis di tengah riak & beberapa daun kecil hijau pucat di bingkai. */
export function gateTexture() {
  const S = 512,
    c = S / 2,
    cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  x.drawImage(gobSurfaceTexture().image as CanvasImageSource, 0, 0, S, S);
  x.globalCompositeOperation = "lighter";
  for (let arm = 0; arm < 3; arm++)
    for (let i = 0; i < 46; i++) {
      const u = i / 46,
        a = arm * (TAU / 3) + u * 3.2,
        rr = 18 + u * 150;
      x.fillStyle = `rgba(110,255,165,${0.055 * (1 - u * 0.7)})`;
      x.beginPath();
      x.arc(c + Math.cos(a) * rr, c + Math.sin(a) * rr, 5 + u * 8, 0, TAU);
      x.fill();
    }
  x.globalCompositeOperation = "source-over";
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + 0.1,
      r = c * 0.9;
    x.save();
    x.translate(c + Math.cos(a) * r, c + Math.sin(a) * r);
    x.rotate(a + (i % 2 ? 0.8 : -0.8));
    x.fillStyle = i % 2 ? "rgba(120,235,150,0.45)" : "rgba(170,255,190,0.35)";
    x.beginPath();
    x.ellipse(0, -7, 3.5, 8, 0, 0, TAU);
    x.fill();
    x.restore();
  }
  x.strokeStyle = "rgba(150,255,190,0.28)";
  x.lineWidth = 2;
  x.beginPath();
  x.arc(c, c, c * 0.82, 0, TAU);
  x.stroke();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
/** Hamparan rumput hijau-emas (AoE tanaman Enuma Elish). */
function meadowTexture() {
  const S = 256,
    c = S / 2,
    cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  const bg = x.createRadialGradient(c, c, 0, c, c, c);
  bg.addColorStop(0, "rgba(90,190,80,0.95)");
  bg.addColorStop(0.7, "rgba(60,150,60,0.75)");
  bg.addColorStop(1, "rgba(40,110,40,0)");
  x.fillStyle = bg;
  x.fillRect(0, 0, S, S);
  for (let i = 0; i < 1400; i++) {
    const a = Math.random() * TAU,
      r = Math.sqrt(Math.random()) * c * 0.95;
    x.fillStyle =
      Math.random() < 0.08
        ? "rgba(255,240,160,0.9)"
        : `rgba(${(60 + Math.random() * 60) | 0},${(140 + Math.random() * 80) | 0},${(50 + Math.random() * 40) | 0},0.7)`;
    x.fillRect(c + Math.cos(a) * r, c + Math.sin(a) * r, 2, 3);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** REVISI: UJUNG RANTAI EMAS RAKSASA (Enuma Elish Enkidu) — mata tombak emas berukir sepanjang +Z: bilah kristal utama
 *  berpunggung, dua kait besar & dua kait kecil, kerah cincin ganda, permata giok kecil di tengah kerah, rumbai daun emas. */
let _giantTip: THREE.BufferGeometry | null = null;
export function giantTipGeometry() {
  if (_giantTip) return _giantTip;
  const pb = new PB();
  pb.aim(crystal(0.2, 1.25, 6, 0.24), 0xffe08a, [0, 0, 0.1], [0, 0, 1]);
  pb.aim(crystal(0.09, 1.05, 4, 0.2, 0.6), 0xfff2c0, [0, 0, 0.18], [0, 0, 1]);
  pb.aim(shard(0.16, 0.5), 0xffcf4a, [0.12, 0, 0.12], [0.9, 0, -1]);
  pb.aim(shard(0.16, 0.5), 0xffcf4a, [-0.12, 0, 0.12], [-0.9, 0, -1]);
  pb.aim(shard(0.1, 0.3), 0xffd970, [0, 0.12, 0.3], [0, 0.9, -1]);
  pb.aim(shard(0.1, 0.3), 0xffd970, [0, -0.12, 0.3], [0, -0.9, -1]);
  pb.add(tor(0.16, 0.035, TAU, 18), 0xffe9a8, [0, 0, -0.02]);
  pb.add(tor(0.12, 0.028, TAU, 16), 0xc89a2a, [0, 0, -0.1]);
  pb.add(sph(0.055, 8, 6), 0x5ff0a0, [0, 0.1, -0.02]);
  pb.add(sph(0.055, 8, 6), 0x5ff0a0, [0, -0.1, -0.02]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    pb.aim(
      shard(0.05, 0.22),
      0xffd257,
      [Math.cos(a) * 0.15, Math.sin(a) * 0.15, -0.16],
      [Math.cos(a) * 0.6, Math.sin(a) * 0.6, -1],
    );
  }
  _giantTip = pb.geometry("lit")!;
  return _giantTip;
}

export function createEnkiduFx() {
  const root = new THREE.Group();
  root.name = "enkidu-fx";
  const gateMap = gateTexture();
  const o = new THREE.Object3D(),
    q = new THREE.Quaternion(),
    dir = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0),
    fwd = new THREE.Vector3(0, 0, 1);
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false;
    m.count = 0;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    root.add(m);
    return m;
  };
  const glowMap = (() => {
    const s = glowSprite(0xffffff, 1);
    const m = s.material.map;
    s.material.dispose();
    return m;
  })();

  // ---------- PORTAL TANAH (sigil berputar + piringan kontra + pendar + kolom cahaya tipis) ----------
  const MAXP = 180;
  const discGeo = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2);
  const portalA = inst(
    discGeo,
    new THREE.MeshBasicMaterial({
      map: gateMap,
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
    MAXP,
  );
  const portalB = inst(
    discGeo,
    new THREE.MeshBasicMaterial({
      map: gateMap,
      color: 0xfff0c0,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
    MAXP,
  );
  const portalRim = inst(
    new THREE.TorusGeometry(1, 0.05, 6, 48).rotateX(PI / 2),
    add(GOLD, 0.9),
    MAXP,
  );
  const portalGlow = inst(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: glowMap,
      color: 0xffd470,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      side: THREE.DoubleSide,
    }),
    MAXP,
  );
  // REVISI: lingkar HIJAU GIOK di sekeliling emas portal Enkidu — pembeda jelas dari portal Gate of Babylon Gilgamesh
  const portalJade = inst(
    new THREE.TorusGeometry(1, 0.08, 6, 56).rotateX(PI / 2),
    add(JADE, 0.75),
    MAXP,
  );
  const portalJadeOuter = inst(
    new THREE.RingGeometry(0.98, 1.45, 56).rotateX(-PI / 2),
    new THREE.MeshBasicMaterial({
      map: glowMap,
      color: 0x2ee88a,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
    MAXP,
  );
  const portalJadeGlow = inst(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: glowMap,
      color: 0x34f59a,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      side: THREE.DoubleSide,
    }),
    MAXP,
  );
  portalA.renderOrder = portalB.renderOrder = 2;
  let np = 0;
  const camQ = new THREE.Quaternion();
  const pq = new THREE.Quaternion(),
    pn = new THREE.Vector3();
  /** REVISI: portal Enkidu berorientasi bebas (tanah: normal +Y, udara di belakang Enkidu: menghadap pemain).
   *  Tanpa kolom cahaya/tabung — hanya sigil giok-emas berlapis yang berputar berlawanan + pendar lembut. */
  const portalN = (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    r: number,
    k: number,
    t: number,
    spin = 1,
  ) => {
    if (np >= MAXP || k <= 0.01) return;
    pn.set(nx, ny, nz);
    if (pn.lengthSq() < 1e-6) pn.set(0, 1, 0);
    pn.normalize();
    pq.setFromUnitVectors(up, pn);
    const open = k < 1 ? 1 - (1 - k) * (1 - k) : 1;
    o.position.set(
      x + pn.x * (np % 7) * 0.002,
      y + pn.y * (np % 7) * 0.002,
      z + pn.z * (np % 7) * 0.002,
    );
    o.quaternion.copy(pq);
    o.rotateY(t * 1.1 * spin);
    o.scale.setScalar(r * open);
    o.updateMatrix();
    portalA.setMatrixAt(np, o.matrix);
    o.quaternion.copy(pq);
    o.rotateY(-t * 1.9 * spin);
    o.position.addScaledVector(pn, 0.012);
    o.scale.setScalar(r * open * 0.62);
    o.updateMatrix();
    portalB.setMatrixAt(np, o.matrix);
    o.quaternion.copy(pq);
    o.rotateY(t * 0.4);
    o.position.addScaledVector(pn, 0.02);
    o.scale.setScalar(r * open * (1.02 + Math.sin(t * 3 + np) * 0.02));
    o.updateMatrix();
    portalRim.setMatrixAt(np, o.matrix);
    o.position.set(x + pn.x * 0.3, y + pn.y * 0.3, z + pn.z * 0.3);
    o.quaternion.copy(camQ);
    o.scale.setScalar(r * 2.1 * k);
    o.updateMatrix();
    portalGlow.setMatrixAt(np, o.matrix);
    o.scale.setScalar(r * 2.9 * k * (1 + Math.sin(t * 2.3 + np) * 0.05));
    o.updateMatrix();
    portalJadeGlow.setMatrixAt(np, o.matrix);
    o.position.set(x + pn.x * 0.026, y + pn.y * 0.026, z + pn.z * 0.026);
    o.quaternion.copy(pq);
    o.rotateY(-t * 0.6 * spin);
    o.scale.setScalar(r * open * (1.1 + Math.sin(t * 4 + np) * 0.025));
    o.updateMatrix();
    portalJade.setMatrixAt(np, o.matrix);
    o.scale.setScalar(r * open * 1.02);
    o.updateMatrix();
    portalJadeOuter.setMatrixAt(np, o.matrix);
    np++;
  };
  const portal = (x: number, z: number, r: number, k: number, t: number, spin = 1) =>
    portalN(x, 0.05, z, 0, 1, 0, r, k, t, spin);

  // ---------- SENJATA HARTA beraura emas + hijau (geometri sama dengan Gate of Babylon) ----------
  const TG = treasureGeometries(),
    WI = [0, 1, 2, 3, 10];
  const MAXW = 220;
  const wBody = WI.map((i) => inst(TG[i]!, mats().lit, MAXW));
  const wGold = WI.map((i) => inst(TG[i]!, add(0xffcf4a, 0.32), MAXW));
  const wJade = WI.map((i) => inst(TG[i]!, add(JADE, 0.07), MAXW));
  const wN = WI.map(() => 0);
  const wHalo = inst(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: glowMap,
      color: 0xffe6a0,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      side: THREE.DoubleSide,
    }),
    MAXW,
  );
  let nh = 0;
  const weapon = (
    v: number,
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    sc: number,
  ) => {
    const k = ((v % WI.length) + WI.length) % WI.length,
      n = wN[k]!;
    if (n >= MAXW) return;
    dir.set(dx, dy, dz);
    if (dir.lengthSq() < 1e-6) dir.set(0, 1, 0);
    dir.normalize();
    q.setFromUnitVectors(fwd, dir);
    o.position.set(x, y, z);
    o.quaternion.copy(q);
    o.scale.setScalar(sc);
    o.updateMatrix();
    wBody[k]!.setMatrixAt(n, o.matrix);
    o.scale.set(sc * 1.12, sc * 1.12, sc * 1.04);
    o.updateMatrix();
    wGold[k]!.setMatrixAt(n, o.matrix);
    o.scale.set(sc * 1.26, sc * 1.26, sc * 1.08);
    o.updateMatrix();
    wJade[k]!.setMatrixAt(n, o.matrix);
    wN[k] = n + 1;
    if (nh < MAXW) {
      o.position.set(x + dir.x * 0.6 * sc, y + dir.y * 0.6 * sc, z + dir.z * 0.6 * sc);
      o.quaternion.copy(camQ);
      o.scale.setScalar(1.8 * sc);
      o.updateMatrix();
      wHalo.setMatrixAt(nh++, o.matrix);
    }
  };

  // ---------- RANTAI emas beraura hijau + UJUNG TOMBAK emas ----------
  const LINKS = 9600; // REVISI v21: pool rantai diperbesar — rantai kecil dari portal tidak lagi terpotong saat memanjang
  const linkGeo = new THREE.TorusGeometry(0.16, 0.045, 6, 12);
  const link = inst(
    linkGeo,
    new THREE.MeshToonMaterial({ color: 0xf2dfa0, emissive: 0x5a3a08, gradientMap: mats().grad }),
    LINKS,
  );
  const linkGold = inst(linkGeo, add(0xffcf4a, 0.3), LINKS);
  const linkJade = inst(new THREE.TorusGeometry(0.16, 0.085, 4, 10), add(JADE, 0.06), LINKS);
  let nl = 0,
    lp = 0;
  /** REVISI Enuma Elish v2: true selama menggambar ultimate → lapisan aura HIJAU disembunyikan (rantai emas murni) */
  let noJade = false;
  const chainLine = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    sc: number,
    glow = true,
  ) => {
    dir.set(x2 - x1, y2 - y1, z2 - z1);
    const L = dir.length();
    if (L < 0.01) return;
    dir.divideScalar(L);
    q.setFromUnitVectors(up, dir);
    const step = 0.3 * sc,
      n = Math.min(260, Math.max(1, Math.round(L / step)));
    for (let i = 0; i < n && nl < LINKS; i++) {
      const u = (i + 0.5) / n;
      o.position.set(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, z1 + (z2 - z1) * u);
      o.quaternion.copy(q);
      o.rotateY(lp++ % 2 ? PI / 2 : 0);
      o.scale.set(sc * 0.7, sc * 1.2, sc);
      o.updateMatrix();
      link.setMatrixAt(nl, o.matrix);
      if (glow) {
        o.scale.set(sc * 0.76, sc * 1.28, sc * 1.06);
        o.updateMatrix();
        linkGold.setMatrixAt(nl, o.matrix);
        if (noJade) o.scale.setScalar(0);
        else o.scale.set(sc * 0.8, sc * 1.3, sc * 1.1);
        o.updateMatrix();
        linkJade.setMatrixAt(nl, o.matrix);
      } else {
        o.scale.setScalar(0);
        o.updateMatrix();
        linkGold.setMatrixAt(nl, o.matrix);
        linkJade.setMatrixAt(nl, o.matrix);
      }
      nl++;
    }
  };
  // ujung rantai: mata tombak kristal emas + dua kait (sama seperti rantai Enkidu milik Gilgamesh), sepanjang +Z
  const tipGeo = (() => {
    const g = new PB()
      .aim(crystal(0.17, 0.9, 4, 0.22), 0xffffff, [0, 0, 0], [0, 0, 1], 1, "glow")
      .aim(shard(0.13, 0.34), 0xffffff, [0, 0, 0.1], [0.8, 0, -1], 1, "glow")
      .aim(shard(0.13, 0.34), 0xffffff, [0, 0, 0.1], [-0.8, 0, -1], 1, "glow")
      .add(tor(0.09, 0.025, TAU, 10), 0xffe08a, [0, 0, -0.02], [0, 0, 0], 1, "glow")
      .geometry("glow");
    if (!g) throw new Error("tip");
    return g;
  })();
  const MAXT = 320;
  const tipMat = add(GOLD, 1);
  tipMat.blending = THREE.NormalBlending;
  const tips = inst(tipGeo, tipMat, MAXT),
    tipsGold = inst(tipGeo, add(0xffe9a0, 0.4), MAXT),
    tipsJade = inst(tipGeo, add(JADE, 0.1), MAXT);
  let nt = 0;
  const tipAt = (
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    sc: number,
  ) => {
    if (nt >= MAXT) return;
    dir.set(dx, dy, dz);
    if (dir.lengthSq() < 1e-6) dir.set(0, 1, 0);
    dir.normalize();
    q.setFromUnitVectors(fwd, dir);
    o.position.set(x, y, z);
    o.quaternion.copy(q);
    o.scale.setScalar(sc * 1.4);
    o.updateMatrix();
    tips.setMatrixAt(nt, o.matrix);
    o.scale.setScalar(sc * 1.62);
    o.updateMatrix();
    tipsGold.setMatrixAt(nt, o.matrix);
    o.scale.setScalar(sc * 1.9);
    o.updateMatrix();
    tipsJade.setMatrixAt(nt, o.matrix);
    nt++;
  };
  const P0 = new THREE.Vector3(),
    P1 = new THREE.Vector3();
  /** rantai hidup melengkung (liukan ular) dari (x1..) ke (x2..), ext = 0..1 panjang yang sudah menjulur */
  const curveChain = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    ext: number,
    wob: number,
    ph: number,
    sc: number,
    lift = 0.6,
  ) => {
    const N = 14,
      sx = -(z2 - z1),
      sz = x2 - x1,
      sl = Math.hypot(sx, sz) || 1;
    let px = x1,
      py = y1,
      pz = z1;
    for (let i = 1; i <= N; i++) {
      const u = (i / N) * ext,
        w = Math.sin(u * PI * 2.2 + ph) * wob * Math.sin(u * PI);
      const x = x1 + (x2 - x1) * u + (sx / sl) * w,
        y = y1 + (y2 - y1) * u + Math.sin(u * PI) * wob * lift,
        z = z1 + (z2 - z1) * u + (sz / sl) * w;
      chainLine(px, py, pz, x, y, z, sc);
      P0.set(px, py, pz);
      P1.set(x, y, z);
      px = x;
      py = y;
      pz = z;
    }
    tipAt(px, py, pz, P1.x - P0.x, P1.y - P0.y, P1.z - P0.z, sc);
  };

  // ---------- tebasan bilah tulang (PUTIH TULANG, bukan hijau) ----------
  const slashGeo = (() => {
    const N = 24,
      pos: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        a = -PI * 0.45 + u * PI * 0.9,
        w = Math.sin(u * PI) * 0.25;
      pos.push(Math.sin(a) * (1 - w), 0, Math.cos(a) * (1 - w), Math.sin(a), 0, Math.cos(a));
      if (i < N) {
        const j = i * 2;
        idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    return g;
  })();
  const slashes = Array.from({ length: 8 }, () => {
    const g = new THREE.Group();
    const a = new THREE.Mesh(slashGeo, add(0xfffaf0)),
      b = new THREE.Mesh(slashGeo, add(0xe8dcc0));
    b.scale.setScalar(0.9);
    g.add(a, b);
    g.visible = false;
    root.add(g);
    return { g, a, b };
  });
  // ---------- cincin hantaman ----------
  const ringGeo = new THREE.RingGeometry(0.8, 1, 64).rotateX(-PI / 2);
  const rings = Array.from({ length: 12 }, (_, i) => {
    const m = new THREE.Mesh(ringGeo, add(i % 3 === 2 ? 0xc8ffd8 : 0xffe08a));
    m.visible = false;
    root.add(m);
    return m;
  });
  // ---------- tanaman HD: rumput, daun lebar, sulur & bunga putih-kuning ----------
  const plantTpl = (() => {
    const pb = new PB();
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU + (i % 2) * 0.2,
        h = 0.55 + (i % 4) * 0.22;
      pb.add(
        cone(0.035, h, 3),
        i % 3 ? 0x5fae3e : 0x3e8a2e,
        [Math.cos(a) * 0.13, h / 2, Math.sin(a) * 0.13],
        [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35],
      );
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      pb.add(
        sph(0.2, 10, 6),
        i % 2 ? 0x6fc24a : 0x58a83a,
        [Math.cos(a) * 0.26, 0.1, Math.sin(a) * 0.26],
        [0, -a, 0.25],
        [1, 0.1, 0.45],
      );
    }
    for (let j = 0; j < 3; j++) {
      const a = j * 2.1;
      pb.add(cyl(0.012, 0.014, 0.75, 4), 0x4e9a2e, [Math.cos(a) * 0.08, 0.37, Math.sin(a) * 0.08]);
      for (let i = 0; i < 6; i++) {
        const b = (i / 6) * TAU;
        pb.add(
          sph(0.045, 6, 4),
          j === 1 ? 0xfff4b0 : 0xfaf6ea,
          [Math.cos(a) * 0.08 + Math.cos(b) * 0.05, 0.76, Math.sin(a) * 0.08 + Math.sin(b) * 0.05],
          undefined,
          [1, 0.35, 1],
        );
      }
      pb.add(
        sph(0.03, 6, 4),
        0xffc838,
        [Math.cos(a) * 0.08, 0.77, Math.sin(a) * 0.08],
        undefined,
        1,
        "glow",
      );
    }
    const g = new THREE.Group();
    pb.build(g);
    return g;
  })();
  const plants = Array.from({ length: 110 }, () => {
    const g = plantTpl.clone();
    g.visible = false;
    root.add(g);
    return g;
  });
  const meadowMat = new THREE.MeshLambertMaterial({
    map: meadowTexture(),
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const meadow = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), meadowMat);
  meadow.visible = false;
  meadow.renderOrder = 1;
  root.add(meadow);
  const meadowGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 1, 64).rotateX(-PI / 2),
    add(0x9dffb0),
  );
  meadowGlow.visible = false;
  root.add(meadowGlow);
  // ---------- percik emas ----------
  const sparkGeo = new THREE.OctahedronGeometry(0.2, 0);
  const sparks = Array.from({ length: 12 }, () => {
    const m = new THREE.Mesh(sparkGeo, add(0xffe9a0));
    m.visible = false;
    root.add(m);
    return m;
  });
  // ---------- perisai bumi (Consummated Shape) ----------
  const domeMat = add(0xffcf4a),
    dome = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), domeMat);
  dome.visible = false;
  root.add(dome);
  const domeWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.02, 1)),
    new THREE.LineBasicMaterial({
      color: 0x7dffb0,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  dome.add(domeWire);
  const aegisMat = add(0x9dffc4),
    aegis = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true), aegisMat);
  aegis.visible = false;
  root.add(aegis);
  // ---------- celah bumi ----------
  const fissGeo = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5);
  const fissMat = Array.from(
    { length: 30 },
    () =>
      new THREE.MeshBasicMaterial({
        color: 0x241509,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        fog: false,
      }),
  );
  const fiss = fissMat.map((m) => {
    const me = new THREE.Mesh(fissGeo, m);
    me.visible = false;
    me.renderOrder = 2;
    root.add(me);
    const core = new THREE.Mesh(
      fissGeo,
      new THREE.MeshBasicMaterial({
        color: 0x0e0803,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        fog: false,
      }),
    );
    core.scale.set(0.4, 1, 1);
    core.position.y = 0.01;
    me.add(core);
    return me;
  });
  // ---------- REVISI ALAM (Enkidu = penguasa alam, ala Fate/strange Fake): AKAR berduri, SULUR merambat, POHON kecil ----------
  const rootGeo = (() => {
    const pb = new PB(),
      N = 6,
      pts: [number, number, number][] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      pts.push([Math.sin(u * 1.9) * 0.22 * u, u, Math.sin(u * 3.1) * 0.06 * u]);
    }
    for (let i = 0; i < N; i++) {
      const a = pts[i]!,
        b = pts[i + 1]!,
        r0 = 0.2 * (1 - i / N) + 0.016,
        r1 = 0.2 * (1 - (i + 1) / N) + 0.008;
      const mid: [number, number, number] = [
        (a[0] + b[0]) / 2,
        (a[1] + b[1]) / 2,
        (a[2] + b[2]) / 2,
      ];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      pb.aim(cyl(r1, r0, len * 1.08, 6), i % 2 ? 0x5c3b22 : 0x6e4a2b, mid, [
        b[0] - a[0],
        b[1] - a[1],
        b[2] - a[2],
      ]);
      if (i > 0 && i < N - 1) {
        const ang = i * 2.2;
        pb.aim(
          cone(0.035, 0.17, 4),
          0xd8c8a0,
          [mid[0] + Math.cos(ang) * r0 * 0.9, mid[1], mid[2] + Math.sin(ang) * r0 * 0.9],
          [Math.cos(ang), 0.55, Math.sin(ang)],
        );
      }
    }
    pb.add(
      sph(0.11, 7, 5),
      0x4f9a3a,
      [pts[3]![0] + 0.1, pts[3]![1], pts[3]![2]],
      [0, 0, 0.6],
      [1, 0.25, 0.6],
    );
    pb.add(
      sph(0.1, 7, 5),
      0x63b04a,
      [pts[5]![0] - 0.07, pts[5]![1], pts[5]![2]],
      [0, 1, -0.6],
      [1, 0.25, 0.6],
    );
    pb.add(sph(0.32, 8, 4), 0x6b5236, [0, 0.02, 0], [0, 0, 0], [1, 0.22, 1]);
    return pb.geometry("lit")!;
  })();
  const MAXR = 720;
  const roots = inst(rootGeo, mats().lit, MAXR);
  let nr = 0;
  /** akar berdiri di (x,y,z): tinggi h, tebal w, condong `lean` rad ke arah `yaw` */
  const rootAt = (
    x: number,
    y: number,
    z: number,
    h: number,
    w: number,
    yaw: number,
    lean: number,
  ) => {
    if (nr >= MAXR || h < 0.03) return;
    o.position.set(x, y, z);
    o.rotation.set(0, yaw, 0);
    o.rotateX(lean);
    o.scale.set(w, h, w);
    o.updateMatrix();
    roots.setMatrixAt(nr++, o.matrix);
  };
  const rootDir = (
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    h: number,
    w: number,
  ) => {
    const L = Math.hypot(dx, dy, dz) || 1;
    rootAt(x, y, z, h, w, Math.atan2(dx, dz), Math.acos(Math.max(-1, Math.min(1, dy / L))));
  };
  const vineGeo = (() => {
    const pb = new PB();
    pb.add(cyl(0.05, 0.06, 1, 6), 0x4a7a2a);
    pb.add(sph(0.1, 6, 4), 0x5fae3e, [0.09, 0.18, 0], [0, 0, 0.8], [1, 0.2, 0.55]);
    pb.add(sph(0.085, 6, 4), 0x4e9a35, [-0.08, -0.22, 0.02], [0, 2, -0.8], [1, 0.2, 0.55]);
    return pb.geometry("lit")!;
  })();
  const MAXV = 2600;
  const vines = inst(vineGeo, mats().lit, MAXV);
  let nv = 0;
  const vineLine = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    sc: number,
  ) => {
    dir.set(x2 - x1, y2 - y1, z2 - z1);
    const L = dir.length();
    if (L < 0.01) return;
    dir.divideScalar(L);
    q.setFromUnitVectors(up, dir);
    const n = Math.min(80, Math.max(1, Math.round(L / (0.5 * sc))));
    for (let i = 0; i < n && nv < MAXV; i++) {
      const u = (i + 0.5) / n;
      o.position.set(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, z1 + (z2 - z1) * u);
      o.quaternion.copy(q);
      o.rotateY(nv * 2.1);
      o.scale.set(sc, (L / n) * 1.06, sc);
      o.updateMatrix();
      vines.setMatrixAt(nv++, o.matrix);
    }
  };
  /** sulur melengkung dari a ke b; ext = 0..1 sudah tumbuh; ujungnya akar berduri */
  const vineCurve = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    ext: number,
    wob: number,
    ph: number,
    sc: number,
    lift = 0.6,
    tip = true,
  ) => {
    const N = 12,
      sx = -(z2 - z1),
      sz = x2 - x1,
      sl = Math.hypot(sx, sz) || 1;
    let px = x1,
      py = y1,
      pz = z1,
      qx = px,
      qy = py,
      qz = pz;
    for (let i = 1; i <= N; i++) {
      const u = (i / N) * ext,
        w = Math.sin(u * PI * 2 + ph) * wob * Math.sin(u * PI);
      const x = x1 + (x2 - x1) * u + (sx / sl) * w,
        y = y1 + (y2 - y1) * u + Math.sin(u * PI) * wob * lift,
        z = z1 + (z2 - z1) * u + (sz / sl) * w;
      vineLine(px, py, pz, x, y, z, sc);
      qx = px;
      qy = py;
      qz = pz;
      px = x;
      py = y;
      pz = z;
    }
    if (tip)
      rootDir(
        qx,
        qy,
        qz,
        px - qx,
        py - qy,
        pz - qz,
        1.1 * sc + Math.hypot(px - qx, py - qy, pz - qz) * 0.6,
        0.9 * sc,
      );
  };
  const treeTpl = (() => {
    const pb = new PB();
    pb.add(cyl(0.07, 0.13, 1.3, 7), 0x6a4a2c, [0, 0.65, 0]);
    pb.aim(cyl(0.03, 0.05, 0.6, 5), 0x6a4a2c, [0.16, 1.05, 0], [0.7, 1, 0]);
    pb.aim(cyl(0.03, 0.05, 0.5, 5), 0x6a4a2c, [-0.12, 1.1, 0.05], [-0.6, 1, 0.2]);
    pb.add(sph(0.56, 10, 7), 0x3f8a32, [0, 1.55, 0], [0, 0, 0], [1, 0.85, 1]);
    pb.add(sph(0.42, 9, 6), 0x56a83e, [0.36, 1.35, 0.1]);
    pb.add(sph(0.4, 9, 6), 0x4a9a38, [-0.34, 1.4, -0.12]);
    pb.add(sph(0.34, 8, 6), 0x6cc04c, [0.05, 1.95, 0.08]);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      pb.add(sph(0.05, 5, 4), i % 2 ? 0xfff4b0 : 0xfaf6ea, [
        Math.cos(a) * 0.5,
        1.45 + (i % 3) * 0.18,
        Math.sin(a) * 0.5,
      ]);
    }
    pb.add(sph(0.3, 8, 4), 0x5a8a34, [0, 0.03, 0], [0, 0, 0], [1.4, 0.15, 1.4]);
    const g = new THREE.Group();
    pb.build(g);
    return g;
  })();
  const trees = Array.from({ length: 16 }, () => {
    const g = treeTpl.clone();
    g.visible = false;
    root.add(g);
    return g;
  });
  /** REVISI HD: rantai disusun MENGIKUTI JALUR (titik-titik di `PTS`), dihaluskan (Chaikin) & dipotong sepanjang `frac`. */
  const RAW = new Float32Array(3 * 140),
    PTS = new Float32Array(3 * 280);
  let nRaw = 0;
  const rawPush = (x: number, y: number, z: number) => {
    if (nRaw >= 140) return;
    RAW[nRaw * 3] = x;
    RAW[nRaw * 3 + 1] = y;
    RAW[nRaw * 3 + 2] = z;
    nRaw++;
  };
  const pathChain = (frac: number, sc: number, withTip = true, sc0 = -1, cut = 2, band = 0.14) => {
    // sc0 >= 0: ukuran mata rantai menebal halus dari sc0 (pangkal) ke sc (ujung)
    // cut < 1: rantai LARUT dari ujung → pangkal (posisi mata rantai DIAM, hanya mengecil & hilang — tidak ditarik balik)
    const scAt0 = (u: number) => (sc0 < 0 ? sc : sc0 + (sc - sc0) * (u * u * (3 - 2 * u)));
    const scAt = (u: number) => {
      if (cut > 1.5) return scAt0(u);
      const w = Math.max(0, Math.min(1, (u - (cut - band)) / band)),
        m = 1 - w * w * (3 - 2 * w);
      return scAt0(u) * m;
    };
    // haluskan
    let n = 0;
    const put = (x: number, y: number, z: number) => {
      PTS[n * 3] = x;
      PTS[n * 3 + 1] = y;
      PTS[n * 3 + 2] = z;
      n++;
    };
    if (nRaw < 2) return;
    put(RAW[0]!, RAW[1]!, RAW[2]!);
    for (let i = 0; i < nRaw - 1; i++) {
      const ax = RAW[i * 3]!,
        ay = RAW[i * 3 + 1]!,
        az = RAW[i * 3 + 2]!,
        bx = RAW[i * 3 + 3]!,
        by = RAW[i * 3 + 4]!,
        bz = RAW[i * 3 + 5]!;
      if (i > 0) put(ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25, az * 0.75 + bz * 0.25);
      if (i < nRaw - 2) put(ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75, az * 0.25 + bz * 0.75);
    }
    put(RAW[(nRaw - 1) * 3]!, RAW[(nRaw - 1) * 3 + 1]!, RAW[(nRaw - 1) * 3 + 2]!);
    let total = 0;
    for (let i = 1; i < n; i++)
      total += Math.hypot(
        PTS[i * 3]! - PTS[i * 3 - 3]!,
        PTS[i * 3 + 1]! - PTS[i * 3 - 2]!,
        PTS[i * 3 + 2]! - PTS[i * 3 - 1]!,
      );
    const lim = total * Math.max(0, Math.min(1, frac));
    let acc = 0,
      px = PTS[0]!,
      py = PTS[1]!,
      pz = PTS[2]!,
      dx = 0,
      dy = 1,
      dz = 0;
    for (let i = 1; i < n; i++) {
      const x = PTS[i * 3]!,
        y = PTS[i * 3 + 1]!,
        z = PTS[i * 3 + 2]!,
        d = Math.hypot(x - px, y - py, z - pz);
      if (d < 1e-4) continue;
      dx = x - px;
      dy = y - py;
      dz = z - pz;
      if (acc + d >= lim) {
        const f = (lim - acc) / d,
          ex = px + dx * f,
          ey = py + dy * f,
          ez = pz + dz * f;
        const sE = scAt(total > 0 ? lim / total : 1);
        if (sE > 0.05) chainLine(px, py, pz, ex, ey, ez, sE);
        if (withTip) tipAt(ex, ey, ez, dx, dy, dz, sc);
        return;
      }
      const sM = scAt(total > 0 ? (acc + d * 0.5) / total : 1);
      if (sM > 0.05) chainLine(px, py, pz, x, y, z, sM);
      // serbuk emas di garis larut
      if (cut < 1.5 && total > 0) {
        const uu = (acc + d * 0.5) / total;
        if (Math.abs(uu - cut + band * 0.5) < band * 0.5 && (i & 1) === 0)
          glowAt(x, y, z, sc * 0.9, 0xffd977, 0.9);
      }
      acc += d;
      px = x;
      py = y;
      pz = z;
    }
    if (withTip) tipAt(px, py, pz, dx, dy, dz, sc);
  };
  // ---------- REVISI: RUMPUT TIPIS (tuft) di sekitar portal & duri kecil — instanced, murah ----------
  const grassGeo = (() => {
    const pb = new PB();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + (i % 2) * 0.3,
        h = 0.35 + (i % 4) * 0.14,
        rr = 0.05 + (i % 3) * 0.05;
      pb.add(
        cone(0.022, h, 3),
        i % 3 === 0 ? 0x7cc94e : i % 3 === 1 ? 0x5aa83a : 0x9ad868,
        [Math.cos(a) * rr, h / 2, Math.sin(a) * rr],
        [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4],
      );
    }
    pb.add(sph(0.035, 6, 4), 0xfff2b0, [0.06, 0.5, 0.02], undefined, [1, 0.5, 1]);
    pb.add(sph(0.03, 6, 4), 0xffffff, [-0.07, 0.42, -0.04], undefined, [1, 0.5, 1]);
    return pb.geometry("lit")!;
  })();
  const MAXG = 1600;
  const grass = inst(grassGeo, mats().lit, MAXG);
  let ng = 0;
  const grassAt = (x: number, z: number, sc: number, yaw: number) => {
    if (ng >= MAXG || sc < 0.03) return;
    o.position.set(x, 0, z);
    o.rotation.set(Math.sin(yaw * 3.1) * 0.08, yaw, Math.cos(yaw * 2.3) * 0.08);
    o.scale.set(sc, sc * (0.85 + ((yaw * 7) % 1) * 0.3), sc);
    o.updateMatrix();
    grass.setMatrixAt(ng++, o.matrix);
  };
  /** cincin rumput tipis mengelilingi titik (x,z) */
  const grassRing = (x: number, z: number, r: number, n: number, k: number, seed: number) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + seed * 0.37,
        rr = r * (0.85 + (((i * 37 + seed * 11) % 10) / 10) * 0.5);
      grassAt(x + Math.cos(a) * rr, z + Math.sin(a) * rr, (0.8 + ((i * 53) % 7) / 10) * k, a + seed);
    }
  };
  // ---------- REVISI: AURA giok-emas untuk akar besar (billboard pendar + cincin tanah) ----------
  const MAXA = 420;
  const auraJ = inst(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: glowMap,
      color: 0x3dff9e,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      side: THREE.DoubleSide,
    }),
    MAXA,
  );
  const auraG = inst(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: glowMap,
      color: 0xffd257,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      side: THREE.DoubleSide,
    }),
    MAXA,
  );
  const auraRingM = inst(
    new THREE.RingGeometry(0.55, 1, 40).rotateX(-PI / 2),
    add(0x5dffae, 0.45),
    MAXA,
  );
  let na = 0;
  /** aura di sekitar akar setinggi h: pendar giok di badan, kilau emas di ujung, cincin di tanah */
  const auraAt = (x: number, z: number, h: number, w: number, k: number, t: number) => {
    if (na >= MAXA || k <= 0.02) return;
    const fl = 0.85 + Math.sin(t * 7 + x * 1.3 + z) * 0.15;
    o.quaternion.copy(camQ);
    o.position.set(x, h * 0.45, z);
    o.scale.set(w * 2.4 * k * fl, h * 1.25 * k, 1);
    o.updateMatrix();
    auraJ.setMatrixAt(na, o.matrix);
    o.position.set(x, h * 0.95, z);
    o.scale.setScalar(w * 1.6 * k * fl);
    o.updateMatrix();
    auraG.setMatrixAt(na, o.matrix);
    o.quaternion.identity();
    o.position.set(x, 0.07, z);
    o.rotation.set(0, t * 1.5, 0);
    o.scale.setScalar(w * 1.7 * k);
    o.updateMatrix();
    auraRingM.setMatrixAt(na, o.matrix);
    na++;
  };
  // ---------- REVISI: RETAKAN BUMI MEMBARA & LEDAKAN (pengganti pohon setelah Enuma Elish menghantam) ----------
  // REVISI v2: retakan TIPIS bergerigi (lebar mengecil di kedua ujung) — bukan baji hitam lebar seperti sinar matahari
  const crackGeo = (() => {
    const pos: number[] = [],
      N = 14;
    const xs: number[] = [],
      ws: number[] = [];
    for (let i = 0; i <= N; i++) {
      const z = i / N;
      xs.push(i === 0 ? 0 : (((i * 73) % 11) / 11 - 0.5) * 0.9 * Math.sin(z * PI) + (i % 2 ? 0.12 : -0.12));
      ws.push(0.5 * Math.pow(Math.sin(Math.min(1, z * 0.9 + 0.08) * PI), 0.6) * (1 - z * 0.45) + 0.015);
    }
    for (let i = 0; i < N; i++) {
      const z0 = i / N,
        z1 = (i + 1) / N,
        x0 = xs[i]!,
        x1 = xs[i + 1]!,
        w0 = ws[i]!,
        w1 = i + 1 === N ? 0 : ws[i + 1]!;
      pos.push(x0 - w0, 0, z0, x1 - w1, 0, z1, x1 + w1, 0, z1, x0 - w0, 0, z0, x1 + w1, 0, z1, x0 + w0, 0, z0);
    }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return gg;
  })();
  // REVISI v2: KAWAH hangus bundar (gradasi gelap → tepi tanah terbakar) + cincin bara di tepinya
  const craterMap = (() => {
    const S = 256,
      c = S / 2,
      cv = document.createElement("canvas");
    cv.width = cv.height = S;
    const x = cv.getContext("2d")!;
    const gr = x.createRadialGradient(c, c, 0, c, c, c);
    gr.addColorStop(0, "rgba(28,14,6,0.92)");
    gr.addColorStop(0.45, "rgba(48,26,12,0.8)");
    gr.addColorStop(0.78, "rgba(80,52,28,0.45)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, S, S);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const emberMap = (() => {
    const S = 256,
      c = S / 2,
      cv = document.createElement("canvas");
    cv.width = cv.height = S;
    const x = cv.getContext("2d")!;
    const gr = x.createRadialGradient(c, c, c * 0.55, c, c, c);
    gr.addColorStop(0, "rgba(255,170,60,0)");
    gr.addColorStop(0.55, "rgba(255,196,90,0.85)");
    gr.addColorStop(0.75, "rgba(120,255,170,0.35)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, S, S);
    const t = new THREE.CanvasTexture(cv);
    return t;
  })();
  const craterM = inst(
    new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2),
    new THREE.MeshBasicMaterial({ map: craterMap, transparent: true, opacity: 0.9, depthWrite: false, fog: false }),
    8,
  );
  const emberM = inst(
    new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2),
    new THREE.MeshBasicMaterial({
      map: emberMap,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
    8,
  );
  craterM.renderOrder = 1;
  emberM.renderOrder = 2;
  let ncr = 0;
  const MAXC = 90;
  const crackDark = inst(
    crackGeo,
    new THREE.MeshBasicMaterial({ color: 0x1c0f06, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    MAXC,
  );
  const crackHot = inst(crackGeo, add(0xffc23a, 0.95), MAXC);
  const crackJade = inst(crackGeo, add(0x46f08e, 0.22), MAXC);
  crackDark.renderOrder = 2;
  crackHot.renderOrder = crackJade.renderOrder = 3;
  let nc = 0;
  const crackAt = (x: number, z: number, yaw: number, L: number, w: number, k: number, hot: number) => {
    if (nc >= MAXC || k <= 0.01) return;
    o.quaternion.identity();
    o.position.set(x, 0.06 + nc * 0.0006, z);
    o.rotation.set(0, yaw, 0);
    // REVISI v2: celah gelap tipis + inti bara emas tipis + pendar giok samar (tidak menutup tanah)
    o.scale.set(w * 0.95, 1, L * k);
    o.updateMatrix();
    crackDark.setMatrixAt(nc, o.matrix);
    o.position.y += 0.012;
    o.scale.set(w * 0.32 * hot, 1, L * k * 0.97);
    o.updateMatrix();
    crackHot.setMatrixAt(nc, o.matrix);
    o.scale.set(w * 0.8 * hot, 1, L * k);
    o.updateMatrix();
    crackJade.setMatrixAt(nc, o.matrix);
    nc++;
  };
  const booms = Array.from({ length: 8 }, () => {
    const g0 = new THREE.Group();
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), add(0xfff0b0, 0));
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), add(0xffb825, 0));
    const jade = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), add(0x46f08e, 0));
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.2, 1, 24, 1, true).translate(0, 0.5, 0), add(0xffe7a0, 0));
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 56).rotateX(-PI / 2), add(0xffd257, 0));
    const flare = glowSprite(0xfff0c0, 1, 0);
    g0.add(core, shell, jade, col, ring, flare);
    g0.visible = false;
    root.add(g0);
    return { g: g0, core, shell, jade, col, ring, flare };
  });
  const MAXRK = 160;
  const rocks = inst(new THREE.DodecahedronGeometry(0.4, 0), mats().lit, MAXRK);
  let nrk = 0;
  // ---------- METEOR: UJUNG RANTAI EMAS RAKSASA (Enuma Elish) ----------
  const meteor = new THREE.Group();
  meteor.visible = false;
  root.add(meteor);
  const meteorBody = new THREE.Mesh(
    giantTipGeometry(),
    new THREE.MeshToonMaterial({
      vertexColors: true,
      gradientMap: mats().grad,
      emissive: 0x6a4608,
    }),
  );
  meteorBody.scale.setScalar(5.2);
  meteor.add(meteorBody);
  const meteorGold = new THREE.Mesh(meteorBody.geometry, add(0xffe9a0, 0.45));
  meteorGold.scale.setScalar(5.6);
  meteor.add(meteorGold);
  const meteorJade = new THREE.Mesh(meteorBody.geometry, add(JADE, 0.12));
  meteorJade.visible = false; // REVISI v2: tanpa lapisan hijau di ujung tombak
  meteorJade.scale.setScalar(6.2);
  meteor.add(meteorJade);
  // REVISI v21: kilau emas di titik menyatu rantai kecil → rantai raksasa
  const mergeFlare = glowSprite(0xffe7a0, 9, 0);
  root.add(mergeFlare);
  // REVISI Ultimate Enkidu: cahaya HIJAU terang di sepanjang rantai kecil + partikel energi (instanced, billboard, aditif)
  const MAXJG = 900;
  const jadeGlow = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: glowMap,
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
    MAXJG,
  );
  jadeGlow.frustumCulled = false;
  jadeGlow.count = 0;
  jadeGlow.renderOrder = 6;
  jadeGlow.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  jadeGlow.setColorAt(0, new THREE.Color(0xffffff));
  root.add(jadeGlow);
  const gCol = new THREE.Color();
  let ngl = 0;
  const glowAt = (x: number, y: number, z: number, size: number, color: number, k: number) => {
    if (ngl >= MAXJG || k <= 0.01 || size <= 0.01) return;
    o.position.set(x, y, z);
    o.quaternion.copy(camQ);
    o.scale.setScalar(size);
    o.updateMatrix();
    jadeGlow.setMatrixAt(ngl, o.matrix);
    gCol.set(color).multiplyScalar(Math.min(1.5, k));
    jadeGlow.setColorAt(ngl, gCol);
    ngl++;
  };
  // energi emas-kehijauan yang berkumpul di ujung sebelum mata tombak raksasa terbentuk
  const tipCore = glowSprite(0xfff0b0, 1, 0),
    tipHalo = glowSprite(0xffc94a, 1, 0),
    forgeFlash = glowSprite(0xfff4d0, 1, 0);
  root.add(tipCore, tipHalo, forgeFlash);
  let forgeT = 0,
    tipFlashT = 0,
    prevBody = 0,
    prevTip = 0;
  const meteorGlow = glowSprite(0xffe08a, 14, 0.7);
  meteor.add(meteorGlow);
  const meteorGlow2 = glowSprite(0xffd27a, 30, 0.35);
  meteor.add(meteorGlow2);
  // REVISI: aura EMAS megah — api emas memanjang ke atas, cincin emas berputar di pangkal, kilau emas
  const meteorFlame = Array.from({ length: 5 }, (_, i) => {
    const sp = glowSprite(i % 2 ? 0xffc23a : 0xfff0b0, 1, 0);
    meteor.add(sp);
    return sp;
  });
  const meteorRings = Array.from({ length: 3 }, (_, i) => {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.05 + i * 0.02, 8, 64),
      add(i === 1 ? 0xfff2c0 : GOLD, 0),
    );
    meteor.add(m);
    return m;
  });
  const MOTES = 90;
  const motes = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.22, 0),
    add(0xffe08a, 0.9),
    MOTES,
  );
  motes.frustumCulled = false;
  motes.count = 0;
  root.add(motes);
  const target = new THREE.Mesh(
    new THREE.CircleGeometry(1, 64).rotateX(-PI / 2),
    new THREE.MeshBasicMaterial({
      map: gateMap,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  target.visible = false;
  target.renderOrder = 3;
  root.add(target);
  // ---------- debu mana emas-hijau di kaki Enkidu ----------
  const DUST = 60,
    dustGeo = new THREE.BufferGeometry(),
    dustPos = new Float32Array(DUST * 3);
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0x9dffc4,
      size: 0.14,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  dust.frustumCulled = false;
  root.add(dust);
  const dust2 = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0xffd257,
      size: 0.1,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  dust2.frustumCulled = false;
  dust2.rotation.y = 1.3;
  root.add(dust2);
  const all = [
    portalA,
    portalB,
    portalRim,
    portalGlow,
    link,
    linkGold,
    linkJade,
    tips,
    tipsGold,
    tipsJade,
    wHalo,
    ...wBody,
    ...wGold,
    ...wJade,
  ];
  const camWorld = new THREE.Vector3();
  // REVISI v20 ENUMA ELISH: titik MENYATU — rantai-rantai kecil dari portal naik & bertemu di sini, lalu dari titik ini ke
  // atas baru menjadi SATU rantai raksasa (ukuran mata rantai = kerah ujung tombak raksasa)
  const mergeP = new THREE.Vector3();
  // ROMBAK Enuma Elish: buffer titik/arah jalur analitik + sumbu samping TETAP (tegak lurus bidang serangan) supaya putaran
  // mata rantai & ujung tombak stabil (tidak melompat / berputar liar)
  const UP_ = [0, 0, 0],
    UD_ = [0, 1, 0],
    uSide = new THREE.Vector3(1, 0, 0),
    uDir = new THREE.Vector3(0, 1, 0),
    uX = new THREE.Vector3(),
    uY = new THREE.Vector3(),
    uZ = new THREE.Vector3(),
    uM = new THREE.Matrix4();
  /** basis stabil: sumbu `ax` (Y untuk mata rantai, Z untuk ujung tombak) = arah jalur, X = sumbu samping */
  const basisQ = (dx: number, dy: number, dz: number, axisZ: boolean, out: THREE.Quaternion) => {
    const T = axisZ ? uZ : uY;
    T.set(dx, dy, dz).normalize();
    uX.copy(uSide).addScaledVector(T, -uSide.dot(T));
    if (uX.lengthSq() < 1e-6) uX.set(T.y, -T.x, 0);
    uX.normalize();
    if (axisZ) uY.crossVectors(uZ, uX);
    else uZ.crossVectors(uX, uY);
    uM.makeBasis(uX, uY, uZ);
    out.setFromRotationMatrix(uM);
  };
  return {
    root,
    update(g: Game, t: number, _dt: number, cam?: THREE.Camera) {
      const pr = g.practice;
      const V = enkiduView;
      const enk =
        g.enemies.find((e) => e.kind === 2 && !e.dead && e.boss === 10) ??
        g.enemies.find((e) => e.kind === 2 && !e.dead);
      V.on = !!pr && !!enk;
      V.dummy = pr?.mode !== "duel";
      V.k = pr?.enk.sk?.k ?? -1;
      V.form = pr?.enk.form ?? 0;
      V.guard = pr?.enk.guardT ?? 0;
      V.vuln = pr?.enk.vulnT ?? 0;
      V.clash = pr?.clash?.ph ?? 0;
      if (cam) cam.getWorldQuaternion(camQ);
      else camQ.identity();
      // ROMBAK ENUMA ELISH — urutan sinematik baru:
      //  1) Enkidu naik lurus ke puncak. Rantai-rantai kecil keluar dari SEMUA portal tanah dan merambat ke SATU titik
      //     menyatu yang RENDAH (ENKIDU.s12.mergeH) tepat di atas portal raksasa.
      //  2) JEDA: titik menyatu berdenyut terang, rantai kecil makin rapat terpilin.
      //  3) Dari titik menyatu, SATU rantai raksasa tumbuh lurus ke atas menyambung ke Enkidu di puncak.
      //  4) Energi emas berkumpul → ujung tombak raksasa terbentuk → tukikan melengkung halus ke pemain.
      let mergeOk = false,
        bundK = 0,
        ultSk: NonNullable<NonNullable<Game["practice"]>["enk"]["sk"]> | null = null;
      let convK = 0,
        gapK = 0,
        bodyK = 0,
        enK = 0,
        tipF = 0,
        reachK = 0;
      const fdt = Math.max(0.001, _dt || 1 / 60);
      forgeT = Math.max(0, forgeT - fdt * 1.4);
      tipFlashT = Math.max(0, tipFlashT - fdt * 1.8);
      {
        const s0 = pr?.enk.sk;
        if (enk && s0 && s0.k === 12 && s0.ox !== undefined) {
          ultSk = s0;
          const U = ENKIDU.s12,
            L1 = U.leap,
            ce = s0.ce ?? L1 + U.charge,
            after = !!s0.c0 || (s0.hitT ?? -1) >= 0,
            q12 = after ? 1 : Math.min(1, Math.max(0, (s0.t - L1) / Math.max(0.01, ce - L1)));
          convK = after ? 1 : sm2(q12 / U.ph.conv);
          gapK = after ? 1 : sm2((q12 - U.ph.conv) / (U.ph.gap - U.ph.conv));
          bodyK = after ? 1 : sm2((q12 - U.ph.gap) / (U.ph.body - U.ph.gap));
          enK = after ? 1 : sm2((q12 - U.ph.body * 0.95) / (U.ph.energy - U.ph.body * 0.95));
          tipF = after ? 1 : sm2((q12 - U.ph.energy) / (1 - U.ph.energy));
          // rantai kecil mencapai titik menyatu tepat di akhir fase `conv`
          reachK = after ? 1 : sm2(s0.t / Math.max(0.05, L1 + (ce - L1) * U.ph.conv));
          if (prevBody < 0.985 && bodyK >= 0.985) forgeT = 1;
          if (prevTip < 0.985 && tipF >= 0.985) tipFlashT = 1;
          prevBody = bodyK;
          prevTip = tipF;
          mergeP.set(s0.ox, U.mergeH, s0.oz ?? enk.z);
          // sumbu samping = tegak lurus arah serangan (dikunci engine saat tukikan)
          uSide.set(s0.az ?? 1, 0, -(s0.ax ?? 0));
          if (uSide.lengthSq() < 1e-6) uSide.set(1, 0, 0);
          uSide.normalize();
          const hitT0 = s0.hitT ?? -1,
            af0 = hitT0 >= 0 ? s0.t - hitT0 : -1;
          bundK = af0 < 0 ? sm2(s0.t / 0.5) : 1 - sm2((af0 - U.hold - U.fade * 0.8) / 0.55);
          mergeOk = true;
        } else {
          prevBody = prevTip = 0;
        }
      }
      /** satu rantai kecil: dari portal tanah (vx,vz) naik lalu melengkung MULUS ke titik menyatu (tanpa goyangan acak) */
      const bundleChain = (vx: number, vz: number, ph: number, sc: number, ext: number) => {
        const e2 = Math.min(ext, reachK);
        if (!mergeOk || e2 <= 0.01) return;
        const mx = mergeP.x,
          my = mergeP.y,
          mz = mergeP.z,
          ddx = vx - mx,
          ddz = vz - mz,
          dl = Math.hypot(ddx, ddz) || 1,
          // kurva kubik: naik tegak dari portal → masuk ke titik menyatu dari samping-bawah
          q1y = Math.max(1.6, my * 0.75),
          q2x = mx + ddx * 0.22,
          q2y = my * 0.92,
          q2z = mz + ddz * 0.22;
        // pilinan kecil TETAP (bergantung posisi di rantai, bukan waktu) → makin rapat saat jeda
        const sx = -ddz / dl,
          sz = ddx / dl,
          amp = 0.35 * (1 - 0.7 * gapK),
          dirS = ph % 2 ? 1 : -1,
          N = 14;
        let px = vx,
          py = 0.05,
          pz = vz;
        for (let j = 1; j <= N; j++) {
          const u = (j / N) * e2,
            v = 1 - u,
            a3 = v * v * v,
            b3 = 3 * v * v * u,
            c3 = 3 * v * u * u,
            d3 = u * u * u;
          let x = a3 * vx + b3 * vx + c3 * q2x + d3 * mx,
            y = b3 * q1y + c3 * q2y + d3 * my,
            z = a3 * vz + b3 * vz + c3 * q2z + d3 * mz;
          const w = Math.sin(u * PI) * amp * Math.sin(u * PI * 2.5 * dirS + ph);
          x += sx * w;
          z += sz * w;
          y = Math.max(0.05, y);
          chainLine(px, py, pz, x, y, z, sc * (1 + u * 0.3));
          if (j % 5 === 0) glowAt(x, y, z, 1.1 + u * 0.9, 0xffd36a, e2 * 0.35 * (0.6 + 0.4 * convK));
          px = x;
          py = y;
          pz = z;
        }
        // kepala rantai kecil yang masih merambat
        if (e2 < 0.98) glowAt(px, py, pz, 1.4, 0xfff0b0, 0.8);
      };
      void camWorld;
      np = nl = nt = nh = nr = nv = 0;
      noJade = false;
      ngl = 0;
      tipCore.material.opacity = tipHalo.material.opacity = forgeFlash.material.opacity = 0;
      mergeFlare.material.opacity = 0;
      ng = na = nc = nrk = ncr = 0;
      for (const b of booms) b.g.visible = false;
      for (const tr of trees) tr.visible = false;
      for (let i = 0; i < wN.length; i++) wN[i] = 0;
      for (const s of slashes) s.g.visible = false;
      for (const m of rings) m.visible = false;
      for (const p of plants) p.visible = false;
      for (const s of sparks) s.visible = false;
      for (const f of fiss) f.visible = false;
      motes.count = 0;
      dome.visible =
        aegis.visible =
        meteor.visible =
        target.visible =
        meadow.visible =
        meadowGlow.visible =
          false;
      dust.visible = dust2.visible = !!enk && enk.y < 3;
      if (enk) {
        for (let i = 0; i < DUST; i++) {
          const ph = (t * 0.35 + i * 0.137) % 1,
            a = i * 2.39 + t * 0.4;
          dustPos[i * 3] = enk.x + Math.cos(a) * (0.5 + (i % 5) * 0.25);
          dustPos[i * 3 + 1] = enk.y + ph * 2.6;
          dustPos[i * 3 + 2] = enk.z + Math.sin(a) * (0.5 + (i % 5) * 0.25);
        }
        dustGeo.getAttribute("position").needsUpdate = true;
      }
      if (pr) {
        let si = 0,
          ri = 0,
          li = 0,
          ki = 0,
          fi = 0,
          tiN = 0;
        for (const v of pr.vfx) {
          const u = Math.min(1, v.t / Math.max(0.01, v.dur)),
            fade = u < 0.12 ? u / 0.12 : u > 0.75 ? (1 - u) / 0.25 : 1;
          switch (v.k) {
            case 0:
            case 5:
              portal(
                v.x,
                v.z,
                v.r,
                Math.min(1, v.t * 4) * Math.max(0, fade),
                t + v.s,
                v.s % 2 ? -1 : 1,
              );
              break;
            case 1:
            case 14:
              // REVISI: portal "senjata muncul saja" dihapus — tinggal portal yang membuka & menutup
              portal(v.x, v.z, v.r * 1.1, Math.min(1, v.t * 6) * fade, t, 1);
              break;
            case 20:
              // REVISI: portal udara di BELAKANG Enkidu (normal di x2,y2,z2 menghadap pemain)
              portalN(
                v.x,
                v.y,
                v.z,
                v.x2,
                v.y2,
                v.z2,
                v.r,
                Math.min(1, v.t * 4) * Math.max(0, fade),
                t + v.s * 0.3,
                v.s % 2 ? -1 : 1,
              );
              break;
            case 2: {
              const f = Math.min(1, v.t / (v.dur * 0.8));
              weapon(
                v.s,
                v.x + (v.x2 - v.x) * f,
                v.y + (v.y2 - v.y) * f + Math.sin(f * PI) * 0.8,
                v.z + (v.z2 - v.z) * f,
                v.x2 - v.x,
                v.y2 - v.y + Math.cos(f * PI) * 1.2,
                v.z2 - v.z,
                0.95,
              );
              break;
            }
            case 3: {
              const ext =
                v.t < v.dur * 0.35
                  ? sm2(v.t / (v.dur * 0.35))
                  : v.t > v.dur * 0.7
                    ? 1 - (v.t - v.dur * 0.7) / (v.dur * 0.3)
                    : 1;
              const ex = v.x + (v.x2 - v.x) * ext,
                ey = v.y + (v.y2 - v.y) * ext,
                ez = v.z + (v.z2 - v.z) * ext;
              chainLine(v.x, v.y, v.z, ex, ey, ez, v.r);
              tipAt(ex, ey, ez, v.x2 - v.x, v.y2 - v.y, v.z2 - v.z, v.r);
              if (v.s) portal(v.x, v.z, 1.4, fade, t, 1);
              break;
            }
            case 4: {
              const S = slashes[si++];
              if (!S) break;
              S.g.visible = true;
              S.g.position.set(v.x, v.y, v.z);
              S.g.rotation.set(
                0,
                v.yaw + (v.s ? 0.3 : -0.3) - (v.s ? 1 : -1) * (u - 0.5) * 0.8,
                v.s ? 0.4 : -0.4,
              );
              S.g.scale.setScalar(v.r);
              (S.a.material as THREE.MeshBasicMaterial).opacity = 0.95 * (1 - u);
              (S.b.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - u);
              break;
            }
            case 7:
            case 21: {
              const m = rings[ri++];
              if (!m) break;
              m.visible = true;
              m.position.set(v.x, 0.12, v.z);
              m.scale.setScalar(v.r * (0.2 + sm2(u) * 0.9));
              (m.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - u);
              break;
            }
            case 8: {
              const p = plants[li++];
              if (!p) break;
              const grow = Math.min(1, v.t / 0.5),
                wither = v.t > v.dur - 0.8 ? (v.dur - v.t) / 0.8 : 1;
              p.visible = true;
              p.position.set(v.x, 0, v.z);
              p.rotation.y = v.s * 1.7;
              p.scale.setScalar(
                v.r * Math.max(0.01, grow * (2 - grow)) * Math.max(0.01, wither) * 1.6,
              );
              p.rotation.z = Math.sin(t * 1.5 + v.s) * 0.06;
              break;
            }
            case 9: {
              const s = sparks[ki++];
              if (!s) break;
              s.visible = true;
              s.position.set(v.x, v.y + u * 0.6, v.z);
              s.rotation.set(t * 9, t * 7, 0);
              s.scale.setScalar(v.r * (1 + u * 2));
              (s.material as THREE.MeshBasicMaterial).opacity = 1 - u;
              break;
            }
            case 11: {
              // KUDA-KUDA AEGIS: tiga cincin rantai emas berputar mengelilingi Enkidu + selubung cahaya hijau
              if (!enk) break;
              aegis.visible = true;
              aegis.position.set(enk.x, 1.4, enk.z);
              aegis.scale.set(v.r, 2.8, v.r);
              aegisMat.opacity = 0.14 * fade * (0.8 + Math.sin(t * 16) * 0.2);
              for (let c = 0; c < 3; c++) {
                const yy = 0.4 + c * 1.1,
                  N = 16,
                  rr = v.r * (1 - c * 0.08),
                  ph = t * (c % 2 ? -2.4 : 2.8);
                for (let i = 0; i < N; i++) {
                  const a0 = ph + (i / N) * TAU,
                    a1 = ph + ((i + 1) / N) * TAU;
                  chainLine(
                    enk.x + Math.cos(a0) * rr,
                    yy,
                    enk.z + Math.sin(a0) * rr,
                    enk.x + Math.cos(a1) * rr,
                    yy,
                    enk.z + Math.sin(a1) * rr,
                    0.75,
                  );
                }
              }
              portal(enk.x, enk.z, v.r * 0.8, fade, t, 1);
              break;
            }
            case 12: {
              if (!enk) break;
              const sh = enk.maxShield > 0 ? enk.shield / enk.maxShield : 0;
              if (sh <= 0) break;
              dome.visible = true;
              dome.position.set(enk.x, 0.6, enk.z);
              dome.scale.setScalar(v.r * (1 + Math.sin(t * 6) * 0.02));
              dome.rotation.y = t * 0.6;
              domeMat.opacity = (0.1 + 0.18 * sh) * fade;
              (domeWire.material as THREE.LineBasicMaterial).opacity = (0.3 + 0.6 * sh) * fade;
              for (let i = 0; i < 6; i++) {
                const a = (i / 6) * TAU + t * 0.5;
                chainLine(
                  enk.x + Math.cos(a) * v.r,
                  0.1,
                  enk.z + Math.sin(a) * v.r,
                  enk.x,
                  v.r * 0.95,
                  enk.z,
                  0.9,
                );
              }
              portal(enk.x, enk.z, v.r, fade, t, 1);
              break;
            }
            case 13: {
              // REVISI SANGKAR SULUR: sulur tanaman tumbuh dari lingkaran tanah, melengkung membentuk kubah di atas pemain
              const N = 14,
                H = 6.5,
                rise = sm2(v.t / 0.5),
                wither = u > 0.8 ? Math.max(0, (1 - u) / 0.2) : 1;
              for (let i = 0; i < N; i++) {
                const a = (i / N) * TAU + Math.sin(t * 0.8 + i) * 0.04;
                let px = v.x + Math.cos(a) * v.r,
                  py = 0,
                  pz = v.z + Math.sin(a) * v.r;
                const SEG = 9,
                  ext = rise * wither;
                for (let j = 1; j <= SEG; j++) {
                  const w = (j / SEG) * ext,
                    rr = v.r * Math.cos(w * PI * 0.5),
                    aa = a + Math.sin(w * PI) * 0.35;
                  const x = v.x + Math.cos(aa) * rr,
                    y = H * Math.sin(w * PI * 0.5),
                    z = v.z + Math.sin(aa) * rr;
                  vineLine(px, py, pz, x, y, z, 1.25);
                  px = x;
                  py = y;
                  pz = z;
                }
                rootAt(
                  v.x + Math.cos(a) * v.r,
                  0,
                  v.z + Math.sin(a) * v.r,
                  1.3 * rise * wither,
                  1.1,
                  a,
                  0.3,
                );
              }
              break;
            }
            case 15: {
              const m = fiss[fi++];
              if (!m) break;
              const L = Math.hypot(v.x2 - v.x, v.z2 - v.z);
              m.visible = true;
              m.position.set(v.x, 0.08 + fi * 0.002, v.z);
              m.rotation.y = Math.atan2(v.x2 - v.x, v.z2 - v.z);
              m.scale.set(v.r * (1 + Math.sin(t * 13 + v.s) * 0.1), 1, L * Math.min(1, v.t / 0.12));
              fissMat[fi - 1]!.opacity = 0.55 * fade;
              // REVISI: akar berduri meletus di sepanjang retakan (bukan garis emas)
              if (v.t > 0.38) {
                const gr = sm2((v.t - 0.38) / 0.18) * Math.max(0, fade),
                  n = Math.max(2, Math.round(L / 1.7)),
                  yaw = Math.atan2(v.x2 - v.x, v.z2 - v.z);
                for (let i = 0; i < n; i++) {
                  const f = (i + 0.5) / n,
                    hh = ((i * 37 + v.s * 11) % 10) / 10;
                  rootAt(
                    v.x + (v.x2 - v.x) * f,
                    0,
                    v.z + (v.z2 - v.z) * f,
                    (1.2 + hh * 1.3) * gr,
                    0.9 + hh * 0.5,
                    yaw + (i % 2 ? 1.57 : -1.57),
                    0.25 + hh * 0.2,
                  );
                  if (i % 2 === 0)
                    auraAt(v.x + (v.x2 - v.x) * f, v.z + (v.z2 - v.z) * f, (1.2 + hh * 1.3) * 1.2, 0.9, gr, t);
                }
              }
              break;
            }
            case 16: {
              // REVISI: akar berduri menghujam dari tepi sangkar ke tengah
              const ext =
                v.t < v.dur * 0.45
                  ? sm2(v.t / (v.dur * 0.45))
                  : v.t > v.dur * 0.75
                    ? 1 - (v.t - v.dur * 0.75) / (v.dur * 0.25)
                    : 1;
              vineCurve(
                v.x,
                v.y,
                v.z,
                v.x2,
                v.y2,
                v.z2,
                Math.max(0.02, ext),
                0.7 * (1 - ext * 0.6),
                t * 6 + v.s,
                1.4,
                0.6,
              );
              break;
            }
            case 17: {
              // REVISI HUTAN DURI: tunas kecil menandai jalur, lalu dinding AKAR BERDURI meletus melintang arena
              const L = Math.hypot(v.x2 - v.x, v.z2 - v.z),
                yaw = Math.atan2(v.x2 - v.x, v.z2 - v.z),
                nx = Math.cos(yaw),
                nz = -Math.sin(yaw);
              if (v.t < v.r) {
                const gk = sm2(v.t / 0.4),
                  n = Math.max(2, Math.round(L / 2.6));
                for (let i = 0; i < n; i++) {
                  const f = (i + 0.5) / n;
                  rootAt(
                    v.x + (v.x2 - v.x) * f,
                    0,
                    v.z + (v.z2 - v.z) * f,
                    0.28 * gk,
                    0.55,
                    yaw + i,
                    0.2,
                  );
                }
                break;
              }
              const ext = Math.min(1, (v.t - v.r) / 0.3),
                wither = Math.max(0, fade),
                n = Math.max(2, Math.round(L / 1.9));
              for (let i = 0; i < n; i++) {
                const f = (i + 0.5) / n;
                if (f > ext) break;
                const hh = ((i * 53 + v.s * 7) % 10) / 10,
                  gr = sm2((ext - f) * 6) * wither,
                  sd = i % 2 ? 1 : -1;
                rootAt(
                  v.x + (v.x2 - v.x) * f + nx * sd * 0.35,
                  0,
                  v.z + (v.z2 - v.z) * f + nz * sd * 0.35,
                  (1.9 + hh * 1.6) * gr,
                  1.05 + hh * 0.5,
                  yaw + sd * 1.57,
                  0.2 + hh * 0.25,
                );
                // REVISI: aura giok-emas pada dinding akar besar
                if (i % 2 === 0)
                  auraAt(
                    v.x + (v.x2 - v.x) * f,
                    v.z + (v.z2 - v.z) * f,
                    (1.9 + hh * 1.6) * 1.15,
                    1.2,
                    gr,
                    t,
                  );
              }
              break;
            }
            case 22: {
              // REVISI: gugus AKAR BERDURI meletus dari tanah (Akar Merambat Bumi)
              const gr = sm2(v.t / 0.28) * Math.max(0, fade),
                N = v.r > 1.5 ? 7 : 3;
              for (let i = 0; i < N; i++) {
                const a = (i / N) * TAU + v.s * 0.7,
                  hh = ((i * 37 + v.s * 13) % 10) / 10,
                  rr = i === 0 ? 0 : v.r * (0.3 + hh * 0.35);
                rootAt(
                  v.x + Math.cos(a) * rr,
                  0,
                  v.z + Math.sin(a) * rr,
                  v.r * (0.9 + hh * 0.7) * gr,
                  0.8 + v.r * 0.25,
                  a + PI / 2,
                  i === 0 ? 0.08 : 0.35 + hh * 0.2,
                );
              }
              // REVISI: akar LUAS beraura; duri KECIL dikelilingi rumput tipis
              if (v.r > 1.5) auraAt(v.x, v.z, v.r * 1.8, v.r * 0.9, gr, t);
              else grassRing(v.x, v.z, v.r * 0.9, 9, sm2(v.t / 0.2) * Math.max(0, fade) * 1.1, v.s);
              break;
            }
            case 23:
              // REVISI: pohon setelah Enuma Elish DIHAPUS (diganti retakan & ledakan, k 24/25)
              void tiN;
              break;
            case 24: {
              // retakan bumi membara menjalar dari tepi kawah (x,z) → (x2,z2), bara meredup perlahan
              const L = Math.hypot(v.x2 - v.x, v.z2 - v.z),
                yaw = Math.atan2(v.x2 - v.x, v.z2 - v.z),
                grow = sm2(v.t / 0.45),
                hot = Math.max(0.15, 1 - u * 0.8) * (0.85 + Math.sin(t * 7 + v.s) * 0.15);
              crackAt(v.x, v.z, yaw, L, v.r, grow * Math.max(0, fade), hot);
              // dua cabang kecil menyerong
              for (const sd of [1, -1])
                if ((v.s + (sd > 0 ? 0 : 1)) % 2 === 0)
                  crackAt(
                    v.x + (v.x2 - v.x) * (sd > 0 ? 0.45 : 0.68),
                    v.z + (v.z2 - v.z) * (sd > 0 ? 0.45 : 0.68),
                    yaw + sd * 0.62,
                    L * 0.3,
                    v.r * 0.55,
                    sm2((v.t - 0.2) / 0.35) * Math.max(0, fade),
                    hot,
                  );
              break;
            }
            case 26: {
              // kawah hangus bundar + cincin bara di tepi
              if (ncr >= 8) break;
              const gk = sm2(v.t / 0.3) * Math.max(0, fade);
              o.quaternion.identity();
              o.position.set(v.x, 0.05, v.z);
              o.rotation.set(0, v.s, 0);
              o.scale.setScalar(v.r * (0.85 + 0.15 * gk));
              o.updateMatrix();
              craterM.setMatrixAt(ncr, o.matrix);
              o.position.y = 0.075;
              o.scale.setScalar(v.r * (0.9 + 0.1 * gk) * 1.05);
              o.updateMatrix();
              emberM.setMatrixAt(ncr, o.matrix);
              (emberM.material as THREE.MeshBasicMaterial).opacity = 0.8 * Math.max(0.2, 1 - u * 0.9) * (0.85 + Math.sin(t * 6) * 0.15);
              ncr++;
              break;
            }
            case 25: {
              // ledakan emas-giok berlapis: inti, kulit, kubah giok, kolom cahaya, cincin & batu terlempar
              const B = booms.find((b) => !b.g.visible);
              if (!B) break;
              const R = v.r,
                ek = sm2(u * 1.6),
                fo = Math.max(0, 1 - u) ** 1.4;
              B.g.visible = true;
              B.g.position.set(v.x, 0, v.z);
              B.core.position.y = R * 0.25;
              B.core.scale.setScalar(R * (0.25 + ek * 0.5));
              (B.core.material as THREE.MeshBasicMaterial).opacity = 0.95 * fo;
              B.shell.position.y = R * 0.2;
              B.shell.scale.set(R * (0.4 + ek * 0.9), R * (0.3 + ek * 0.6), R * (0.4 + ek * 0.9));
              (B.shell.material as THREE.MeshBasicMaterial).opacity = 0.55 * fo;
              B.jade.position.y = R * 0.1;
              B.jade.scale.set(R * (0.5 + ek * 1.1), R * (0.2 + ek * 0.45), R * (0.5 + ek * 1.1));
              B.jade.rotation.y = t;
              (B.jade.material as THREE.MeshBasicMaterial).opacity = 0.3 * fo;
              B.col.scale.set(R * 0.22 * (1 + ek), R * 6 * sm2(u * 4), R * 0.22 * (1 + ek));
              (B.col.material as THREE.MeshBasicMaterial).opacity = 0.7 * fo;
              B.ring.position.y = 0.1;
              B.ring.scale.setScalar(R * (0.4 + sm2(u * 1.2) * 2.4));
              (B.ring.material as THREE.MeshBasicMaterial).opacity = 0.9 * fo;
              B.flare.position.set(0, R * 0.5, 0);
              B.flare.scale.setScalar(R * (2 + ek * 3));
              B.flare.material.opacity = Math.max(0, 1 - u * 2.2);
              for (let i = 0; i < 12 && nrk < MAXRK; i++) {
                const a = (i / 12) * TAU + v.s,
                  sp = R * (0.6 + ((i * 37) % 10) / 10),
                  tt = Math.min(u * v.dur, 1.4);
                o.quaternion.identity();
                o.position.set(
                  v.x + Math.cos(a) * sp * tt * 1.4,
                  Math.max(0.2, sp * 1.6 * tt - 9 * tt * tt),
                  v.z + Math.sin(a) * sp * tt * 1.4,
                );
                o.rotation.set(t * 4 + i, t * 3, 0);
                o.scale.setScalar((0.6 + (i % 3) * 0.35) * (R / 6) * Math.max(0, 1 - u * 0.8));
                o.updateMatrix();
                rocks.setMatrixAt(nrk++, o.matrix);
              }
              break;
            }
            case 18: {
              // portal Enuma: rantai melesat dari portal tanah ke tubuh Enkidu yang melompat ke langit
              portal(v.x, v.z, v.r * 1.9, Math.min(1, v.t * 3) * fade, t + v.s, v.s % 2 ? -1 : 1);
              // REVISI: SEMUA portal melepas rantai (dulu hanya separuh → ada portal kosong tanpa rantai)
              if (enk) {
                const ext = sm2((v.t - (v.s % 6) * 0.05) / 0.7);
                // REVISI v21: rantai KECIL dari tiap portal TERUS mengalir naik menyusuri jalur kepala sampai titik menyatu
                // (puncak lengkung) — tidak berkurang saat Enkidu makin tinggi
                // REVISI BUG: setelah ultimate meluncur/selesai, portal TIDAK lagi menarik rantai liar ke tubuh Enkidu
                // (dulu fallback curveChain → puluhan rantai menumpuk di belakangnya). Portal cukup memudar + aura.
                const s18 = pr?.enk.sk,
                  live18 = mergeOk && !!s18 && s18.k === 12 && (s18.hitT ?? -1) < 0;
                if (ext > 0.01 && mergeOk && bundK > 0.01) bundleChain(v.x, v.z, v.s, 1.0, ext * bundK);
                if (!live18) {
                  const fk = Math.max(0, fade);
                  for (let i = 0; i < 5; i++) {
                    const ph = (t * 0.6 + i * 0.2 + v.s * 0.13) % 1,
                      a = i * 2.39 + v.s + t * 0.8,
                      rr = v.r * (0.6 + ph * 0.9);
                    glowAt(v.x + Math.cos(a) * rr, 0.3 + ph * 3.2, v.z + Math.sin(a) * rr, 0.7 + ph * 0.6, i % 2 ? 0xffe08a : 0x6dffa0, fk * 0.7 * Math.sin(ph * PI));
                  }
                }
              }
              // REVISI: rumput tipis & tanaman kecil tumbuh DI LUAR portal (melewati cincin giok), bukan di atas portal
              grassRing(v.x, v.z, v.r * 3.6, 9, sm2(v.t / 0.6) * Math.max(0, fade) * 1.3, v.s);
              grassRing(v.x, v.z, v.r * 4.6, 7, sm2((v.t - 0.15) / 0.6) * Math.max(0, fade) * 1.1, v.s + 5);
              break;
            }
            case 19: {
              const grow = sm2(v.t / 0.6),
                wither = v.t > v.dur - 0.9 ? (v.dur - v.t) / 0.9 : 1,
                k = grow * Math.max(0, wither);
              meadow.visible = meadowGlow.visible = k > 0.01;
              meadow.position.set(v.x, 0.03, v.z);
              meadow.scale.setScalar(v.r * (0.3 + 0.7 * grow));
              meadowMat.opacity = 0.85 * k;
              meadowGlow.position.set(v.x, 0.06, v.z);
              meadowGlow.scale.setScalar(v.r * (0.3 + 0.7 * grow));
              (meadowGlow.material as THREE.MeshBasicMaterial).opacity =
                0.55 * k * (0.8 + Math.sin(t * 6) * 0.2);
              break;
            }
          }
        }
        // REVISI HD rantai pemburu: badan rantai MENGIKUTI JALUR yang dilalui kepala (meliuk halus seperti ular), kepala
        // bermata tombak berayun naik-turun; saat menjerat, ujung terakhir melesat ke tubuh pemain.
        for (const w of pr.enk.wolves) {
          if (w.t < 0) continue;
          portal(w.sx, w.sz, 1.3, Math.min(1, w.t * 5), t, 1);
          const caught = w.jump > 0,
            tr = w.tr ?? [w.sx, w.sz];
          nRaw = 0;
          rawPush(w.sx, -0.2, w.sz);
          const m = tr.length / 2;
          for (let i = 1; i < m; i++)
            rawPush(
              tr[i * 2]!,
              0.55 + Math.sin(i * 0.7 - t * 6) * 0.22 * Math.min(1, i / 4),
              tr[i * 2 + 1]!,
            );
          rawPush(w.x, 0.9 + Math.sin(t * 7 + w.sx) * 0.3, w.z);
          if (caught) rawPush(g.p.x, g.p.y + 1, g.p.z);
          pathChain(Math.min(1, w.t * 3 + 0.2), 1);
        }
        // REVISI "AKAR MERAMBAT BUMI": sulur merayap di tanah mengikuti pemain (bukan rantai emas di lantai), kepala = tunas akar
        for (const s2 of pr.enk.snakes) {
          const tr = s2.trail;
          if (nv > MAXV - 80) break;
          for (let i = 2; i < tr.length; i += 2)
            vineLine(tr[i - 2]!, 0.08, tr[i - 1]!, tr[i]!, 0.08, tr[i + 1]!, 1.1);
          const lx = tr[tr.length - 2] ?? s2.x,
            lz = tr[tr.length - 1] ?? s2.z;
          vineLine(lx, 0.08, lz, s2.x, 0.1, s2.z, 1.1);
          if (s2.lunge <= 0)
            rootAt(s2.x, 0, s2.z, 0.7 + Math.sin(t * 9 + s2.ox) * 0.12, 0.8, s2.yaw, 0.55);
        }
        // jeratan pemain: rantai dari portal tanah melilit tubuh
        if (pr.bindT > 0) {
          const p = g.p;
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * TAU + 0.4,
              x = p.x + Math.cos(a) * 2.2,
              z = p.z + Math.sin(a) * 2.2;
            portal(x, z, 0.9, 1, t, 1);
            chainLine(
              x,
              0,
              z,
              p.x + Math.cos(a) * 0.35,
              p.y + 0.6 + i * 0.25,
              p.z + Math.sin(a) * 0.35,
              0.8,
            );
          }
          for (let i = 0; i < 18; i++) {
            const a0 = (i / 18) * TAU * 3 + t * 3,
              a1 = ((i + 1) / 18) * TAU * 3 + t * 3;
            chainLine(
              p.x + Math.cos(a0) * 0.45,
              p.y + 0.3 + i * 0.07,
              p.z + Math.sin(a0) * 0.45,
              p.x + Math.cos(a1) * 0.45,
              p.y + 0.37 + i * 0.07,
              p.z + Math.sin(a1) * 0.45,
              0.6,
            );
          }
        }
        // REVISI: PROYEKTIL HIDUP Enkidu — rantai/senjata melesat keluar portal (ke atas dari tanah) lalu mengejar pemain.
        // Saat selesai: rantai DITARIK & MEMUDAR DULU, baru portalnya menutup.
        const BF = ENKIDU.boltFade;
        for (const b of pr.enk.bolts) {
          if (b.t < -BF.open) continue;
          const open = b.t < 0 ? 1 + b.t / BF.open : 1;
          const cA = b.end < 0 ? 1 : Math.max(0, 1 - b.end / BF.chainFade);
          const pA =
            b.end < BF.chainFade ? 1 : Math.max(0, 1 - (b.end - BF.chainFade) / BF.portalFade);
          if (b.own)
            portalN(
              b.ox,
              b.oy,
              b.oz,
              b.nx,
              b.ny,
              b.nz,
              b.pr,
              sm2(open) * pA,
              t + b.v * 0.7,
              b.v % 2 ? -1 : 1,
            );
          if (b.t < 0 || cA <= 0.01) continue;
          if (b.kind === 1) {
            weapon(b.v, b.x, b.y, b.z, b.vx, b.vy, b.vz, 0.95 * (0.35 + 0.65 * cA));
            continue;
          }
          // REVISI HD: badan rantai mengikuti JEJAK kepala (lihat engine enkTrail) → gerak meliuk halus, bukan garis kaku.
          // Saat selesai, rantai ditarik masuk kembali menyusuri jalurnya sendiri sambil menipis, lalu portal menutup.
          const sc = 0.95 * (0.55 + 0.45 * cA);
          nRaw = 0;
          rawPush(b.ox, b.oy, b.oz);
          const tr = b.tr,
            m = tr.length / 3,
            stp = m > 120 ? 2 : 1;
          for (let i = 0; i < m; i += stp) rawPush(tr[i * 3]!, tr[i * 3 + 1]!, tr[i * 3 + 2]!);
          rawPush(b.x, b.y, b.z);
          pathChain(sm2(cA), sc);
        }
        // ROMBAK ENUMA ELISH: Enkidu = ujung tombak rantai emas raksasa. Badan rantai digambar LANGSUNG dari jalur analitik
        // (enkiduUltPath) dengan mata rantai di posisi panjang-busur TETAP → tidak merayap, tidak goyang, ujung tidak bengkok.
        const sk = pr.enk.sk;
        const U12 = ENKIDU.s12;
        if (enk && sk && sk.k === 12 && ultSk === sk) {
          noJade = false; // REVISI: rantai kecil dalam juga berlapis giok seperti biasa
          const hitT = sk.hitT ?? -1,
            af = hitT >= 0 ? sk.t - hitT : -1,
            dis = af < 0 ? 0 : sm2(Math.max(0, af - U12.hold) / U12.fade),
            tipK = af < 0 ? tipF : 1 - sm2(Math.max(0, af - U12.hold) / 0.5),
            cutU = af < 0 ? 2 : 1.14 * (1 - dis);
          const H = U12.height,
            ox = sk.ox ?? enk.x,
            oz = sk.oz ?? enk.z,
            c = sk.c0 && sk.c0.length >= 12 ? sk.c0 : null,
            lut = c ? (sk.lut ?? null) : null,
            hs = sk.hs ?? Math.max(0, enk.y);
          enkUltAt(ox, oz, H, c, lut, hs, UP_, UD_);
          const hx0 = UP_[0]!,
            hy0 = Math.max(0, UP_[1]!),
            hz0 = UP_[2]!;
          uDir.set(UD_[0]!, UD_[1]!, UD_[2]!);
          if (uDir.lengthSq() < 1e-6) uDir.set(0, 1, 0);
          uDir.normalize();
          const MS = 7,
            tipSolid = sm2((tipK - 0.3) / 0.7),
            tipGS = (MS / 5.2) * (0.35 + 0.65 * sm2(tipK));
          // ---- badan rantai raksasa: dari titik menyatu (s = mergeH) naik → melengkung → kerah ujung tombak
          const SC = 5.4,
            step = 0.3 * SC,
            s0 = U12.mergeH,
            sHead = Math.max(s0, hs - 0.9),
            span = Math.max(0.01, sHead - s0),
            sEnd = s0 + span * bodyK;
          if (bodyK > 0.005 && sEnd > s0) {
            const P = UP_,
              D = UD_;
            let kk = 0;
            for (let sAt = s0; sAt <= sEnd + 1e-3 && nl < LINKS; sAt += step, kk++) {
              const u = (sAt - s0) / span;
              // ujung pertumbuhan menebal bertahap (3 mata rantai terakhir), lalu larut dari ujung → pangkal setelah menghantam
              let k = sm2((sEnd - sAt) / (step * 3) + 0.25);
              if (cutU < 1.5) k *= 1 - sm2((u - (cutU - 0.12)) / 0.12);
              if (k < 0.04) continue;
              enkUltAt(ox, oz, H, c, lut, sAt, P, D);
              const sc = SC * (0.55 + 0.45 * k);
              basisQ(D[0]!, D[1]!, D[2]!, false, q);
              o.position.set(P[0]!, Math.max(0.05, P[1]!), P[2]!);
              o.quaternion.copy(q);
              if (kk % 2) o.rotateY(PI / 2);
              o.scale.set(sc * 0.7, sc * 1.2, sc);
              o.updateMatrix();
              link.setMatrixAt(nl, o.matrix);
              // REVISI warna: lapisan SAMA PERSIS dengan rantai kecil Enkidu (logam + kulit emas + kulit giok),
              // jadi rantai raksasa & rantai kecil serupa warnanya; aura di sekelilingnya tetap emas.
              o.scale.set(sc * 0.76, sc * 1.28, sc * 1.06);
              o.updateMatrix();
              linkGold.setMatrixAt(nl, o.matrix);
              o.scale.set(sc * 0.8, sc * 1.3, sc * 1.1);
              o.updateMatrix();
              linkJade.setMatrixAt(nl, o.matrix);
              nl++;
            }
            // aura emas berpilin MENGIKUTI lengkung rantai (bukan garis lurus)
            const forging = bodyK < 1 ? Math.sin(bodyK * PI) : 0;
            for (let i = 0; i < 30; i++) {
              const u = (t * 0.45 + i * 0.0333) % 1,
                sAt = s0 + (sEnd - s0) * u;
              if (cutU < 1.5 && u > cutU) continue;
              enkUltAt(ox, oz, H, c, lut, sAt, P, D);
              const a = i * 2.39 + t * 2.2,
                rr = 2.2 + Math.sin(i * 1.7) * 0.6;
              basisQ(D[0]!, D[1]!, D[2]!, false, q);
              uX.set(Math.cos(a) * rr, 0, Math.sin(a) * rr).applyQuaternion(q);
              glowAt(P[0]! + uX.x, P[1]! + uX.y, P[2]! + uX.z, 0.9 + (i % 3) * 0.4, 0xffdf7a, (0.3 + forging * 0.9) * (1 - dis));
            }
          }
          // ---- REVISI v4 RANTAI PENGIRING (tidak ada lagi potongan rantai melayang di langit):
          //  (a) NAIK: tiap rantai keluar dari portal tanahnya sendiri, berpilin naik mengitari kolom rantai raksasa mengikuti
          //      Enkidu — SELALU menyambung dari portal. Saat tukikan dimulai rantai ini ditarik kembali masuk ke portalnya.
          //  (b) TUKIKAN → SELESAI: rantai menyembur dari portal-portal baru di sekitar pemain dan menghantam titik acak
          //      (data siklus dari engine sk.esc), lalu ditarik pulang ke portal. Terus berulang sampai rantai raksasa habis.
          {
            const NE = U12.escorts,
              dv = sk.dv,
              P = UP_,
              D = UD_,
              rise = sm2(sk.t / 0.45),
              back = dv === undefined ? 1 : 1 - sm2((sk.t - dv) / 0.45);
            if (rise * back > 0.01)
              for (let i = 0; i < NE; i++) {
                const j = i * 5 + 2,
                  pa = (j / U12.portals) * TAU * 2,
                  pr0 = 4 + (j % 6) * 3,
                  lag = 2 + (i % 4) * 1.6,
                  top = Math.max(0, Math.min(H, hs) - lag) * rise * back,
                  dirS = i % 2 ? 1 : -1,
                  sc = 1.3 + (i % 2) * 0.25,
                  seg = 1.2;
                if (top < 0.3) continue;
                let px = ox + Math.cos(pa) * pr0,
                  py = 0.05,
                  pz = oz + Math.sin(pa) * pr0;
                for (let y = seg; ; y += seg) {
                  const yy = Math.min(y, top),
                    // keluar tegak dari portal, lalu merapat ke kolom raksasa dan berpilin
                    w = sm2(yy / 7),
                    rad = pr0 * (1 - w) + (2.8 + (i % 3) * 0.9) * w,
                    a = pa * (1 - w) + (pa + dirS * (yy * 0.22 + t * 1.3)) * w,
                    x = ox + Math.cos(a) * rad,
                    z = oz + Math.sin(a) * rad;
                  chainLine(px, py, pz, x, yy, z, sc, true);
                  px = x;
                  py = yy;
                  pz = z;
                  if (yy >= top) break;
                }
                glowAt(px, py, pz, 1.5 + Math.sin(t * 12 + i) * 0.3, 0xffe08a, 0.85);
              }
            const esc = sk.esc,
              ES = U12.esc;
            if (esc)
              for (let i = 0; i < NE; i++) {
                const b = i * 6,
                  st = esc[b + 5] ?? -1;
                if (st < 0) continue;
                const ph = sk.t - st,
                  end = ES.ext + ES.hold + ES.ret;
                if (ph < 0 || ph > end + 0.25) continue;
                const px0 = esc[b + 1]!,
                  pz0 = esc[b + 2]!,
                  tx = esc[b + 3]!,
                  tz = esc[b + 4]!,
                  // portal membuka sebelum rantai keluar & menutup setelah rantai masuk kembali
                  pk = Math.min(1, ph / 0.12) * (1 - sm2((ph - end) / 0.25));
                portal(px0, pz0, 1.5, pk, t + i, i % 2 ? -1 : 1);
                const ext = ph < ES.ext ? sm2(ph / ES.ext) : ph < ES.ext + ES.hold ? 1 : 1 - sm2((ph - ES.ext - ES.hold) / ES.ret);
                if (ext <= 0.01) continue;
                // busur: naik tegak dari portal → melengkung tinggi → menghujam sasaran dari atas
                const dx = tx - px0,
                  dz = tz - pz0,
                  hh = 6 + (i % 3) * 1.5,
                  c1x = px0 + dx * 0.1,
                  c1z = pz0 + dz * 0.1,
                  c2x = tx - dx * 0.05,
                  c2z = tz - dz * 0.05,
                  N = 16,
                  sc = 1.25 + (i % 2) * 0.2;
                let qx = px0,
                  qy = 0.05,
                  qz = pz0;
                for (let k2 = 1; k2 <= N; k2++) {
                  const u = (k2 / N) * ext,
                    v = 1 - u,
                    b1 = 3 * v * v * u,
                    b2 = 3 * v * u * u,
                    b3 = u * u * u,
                    x = v * v * v * px0 + b1 * c1x + b2 * c2x + b3 * tx,
                    y = Math.max(0.05, b1 * hh * 1.15 + b2 * hh * 1.05),
                    z = v * v * v * pz0 + b1 * c1z + b2 * c2z + b3 * tz;
                  chainLine(qx, qy, qz, x, y, z, sc, true);
                  qx = x;
                  qy = y;
                  qz = z;
                }
                glowAt(qx, qy, qz, 1.4, 0xfff0b0, 0.8);
                if (ph >= ES.ext && ph < ES.ext + 0.22) glowAt(tx, 0.3, tz, 4.5, 0xffd36a, 0.9 * (1 - (ph - ES.ext) / 0.22));
              }
          }
          // ---- rantai kecil bagian dalam dari portal raksasa asal (selain rantai dari 36 portal kecil)
          if (bundK > 0.01)
            for (let i = 0; i < 8; i++) {
              const a = (i / 8) * TAU + 0.2;
              bundleChain(ox + Math.cos(a) * 3.6, oz + Math.sin(a) * 3.6, i, 1.45 + (i % 2) * 0.3, bundK);
            }
          // titik menyatu: berdenyut terang selama JEDA, lalu meredup saat badan raksasa sudah terbentuk
          mergeFlare.position.copy(mergeP);
          const pulse = 0.75 + 0.25 * Math.sin(t * 9);
          mergeFlare.material.opacity = bundK * (0.25 * convK + 0.6 * gapK * (1 - 0.6 * bodyK) * pulse);
          mergeFlare.scale.setScalar(7 + gapK * 5 * pulse);
          if (forgeT > 0) {
            forgeFlash.position.set((mergeP.x + hx0) / 2, (mergeP.y + hy0) / 2, (mergeP.z + hz0) / 2);
            forgeFlash.scale.setScalar(14 + (1 - forgeT) * 16);
            forgeFlash.material.opacity = 0.85 * forgeT * forgeT;
          }
          // energi emas berkumpul di ujung tombak
          const energy = af < 0 ? enK * (1 - 0.75 * tipF) : 0;
          if (energy > 0.01 || tipFlashT > 0) {
            const pz2 = 0.85 + Math.sin(t * 14) * 0.15;
            tipCore.position.set(hx0, hy0, hz0);
            tipCore.scale.setScalar((1.5 + enK * 5.5) * pz2 + tipFlashT * 10);
            tipCore.material.opacity = Math.min(1, energy * 0.95 + tipFlashT * 0.9);
            tipHalo.position.set(hx0, hy0, hz0);
            tipHalo.scale.setScalar(5 + enK * 12 + tipFlashT * 18);
            tipHalo.material.opacity = Math.min(0.8, energy * 0.45 + tipFlashT * 0.6);
          }
          // ---- ujung tombak raksasa tepat di kepala jalur, arah = tangen jalur yang persis (basis stabil)
          meteor.visible = tipK > 0.01;
          if (meteor.visible) {
            const f = tipK;
            meteor.position.set(hx0, hy0, hz0);
            basisQ(uDir.x, uDir.y, uDir.z, true, meteor.quaternion);
            meteor.rotateZ(t * 2);
            const solid = tipSolid;
            meteor.scale.setScalar(tipGS * (af < 0 ? 1 : 0.25 + 0.75 * tipK));
            meteorBody.visible = solid > 0.02;
            meteorBody.scale.setScalar(5.2 * Math.max(0.02, solid));
            (meteorGold.material as THREE.MeshBasicMaterial).opacity = (0.55 + 0.4 * (1 - solid)) * f;
            (meteorJade.material as THREE.MeshBasicMaterial).opacity = (0.22 + 0.3 * (1 - solid)) * f;
            meteorGlow.material.opacity = 0.85 * f;
            meteorGlow2.material.opacity = 0.14 * f;
            meteorFlame.forEach((sp, i) => {
              sp.position.set(0, 0, -(0.3 + i * 0.55));
              sp.scale.set(2.2 - i * 0.25, 2.2 - i * 0.25, 1);
              sp.material.opacity = (0.75 - i * 0.12) * f * (0.85 + Math.sin(t * 20 + i) * 0.15);
            });
            meteorRings.forEach((mr, i) => {
              mr.position.set(0, 0, -0.1 - i * 0.12);
              mr.rotation.set(0, 0, t * (i % 2 ? -3 : 2.2));
              mr.scale.setScalar(0.55 + i * 0.28 + Math.sin(t * 6 + i) * 0.04);
              (mr.material as THREE.MeshBasicMaterial).opacity = 0.85 * f;
            });
            // serbuk emas mengalir MENYUSURI jalur di belakang kepala (ikut lengkungnya)
            for (let i = 0; i < MOTES; i++) {
              const ph = (t * 0.9 + i * 0.173) % 1,
                a = i * 2.39 + t * 2,
                rr = 1.5 + ph * 3.5;
              enkUltAt(ox, oz, H, c, lut, Math.max(0, hs - ph * 14), UP_, UD_);
              o.position.set(UP_[0]! + Math.cos(a) * rr, UP_[1]! + Math.sin(a * 1.3) * rr * 0.6, UP_[2]! + Math.sin(a) * rr);
              o.rotation.set(t * 3 + i, t * 2, 0);
              o.scale.setScalar((1 - ph) * 1.3 * f);
              o.updateMatrix();
              motes.setMatrixAt(i, o.matrix);
            }
            motes.count = MOTES;
            motes.instanceMatrix.needsUpdate = true;
          }
          noJade = false;
          // lingkar sasaran di tanah (hanya saat menukik ke pemain di tanah)
          const aimGround = af < 0 && !(sk.air ?? false) && sk.t > U12.leap;
          target.visible = aimGround;
          if (aimGround) {
            target.position.set(g.p.x, 0.09, g.p.z);
            target.rotation.y = t * 2;
            target.scale.setScalar(U12.r * 1.6);
            (target.material as THREE.MeshBasicMaterial).opacity = 0.35 + (1 - Math.min(1, hy0 / U12.height)) * 0.5;
          }
        }
      }
      for (let i = 0; i < wN.length; i++)
        wBody[i]!.count = wGold[i]!.count = wJade[i]!.count = wN[i]!;
      wHalo.count = nh;
      portalA.count = portalB.count = portalRim.count = portalGlow.count = np;
      portalJade.count = portalJadeOuter.count = portalJadeGlow.count = np;
      grass.count = ng;
      auraJ.count = auraG.count = auraRingM.count = na;
      crackDark.count = crackHot.count = crackJade.count = nc;
      craterM.count = emberM.count = ncr;
      rocks.count = nrk;
      for (const m of [portalJade, portalJadeOuter, portalJadeGlow, grass, auraJ, auraG, auraRingM, crackDark, crackHot, crackJade, rocks, craterM, emberM])
        m.instanceMatrix.needsUpdate = true;
      jadeGlow.count = ngl;
      jadeGlow.instanceMatrix.needsUpdate = true;
      if (jadeGlow.instanceColor) jadeGlow.instanceColor.needsUpdate = true;
      link.count = linkGold.count = linkJade.count = nl;
      tips.count = tipsGold.count = tipsJade.count = nt;
      roots.count = nr;
      vines.count = nv;
      roots.instanceMatrix.needsUpdate = vines.instanceMatrix.needsUpdate = true;
      for (const m of all) m.instanceMatrix.needsUpdate = true;
    },
  };
}