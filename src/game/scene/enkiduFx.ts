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
import { enkiduView } from "./enkiduView";
import { ENKIDU } from "../rules";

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

/** REVISI: sigil Gerbang ENKIDU — sangat berbeda dari portal Gate of Babylon (cairan emas): inti hijau-giok gelap berpusar,
 *  cincin sulur emas berdaun, kelopak teratai giok, untaian rantai kecil & paku huruf baji (cuneiform) di tepi. */
export function gateTexture() {
  const S = 512,
    c = S / 2,
    cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  const ring = (r: number, w: number, col: string) => {
    x.strokeStyle = col;
    x.lineWidth = w;
    x.beginPath();
    x.arc(c, c, r, 0, TAU);
    x.stroke();
  };
  // inti: pusaran hijau-giok gelap → pendar emas di tengah
  const bg = x.createRadialGradient(c, c, 0, c, c, c);
  bg.addColorStop(0, "rgba(255,250,215,1)");
  bg.addColorStop(0.12, "rgba(170,255,200,0.85)");
  bg.addColorStop(0.42, "rgba(20,140,90,0.55)");
  bg.addColorStop(0.78, "rgba(10,70,50,0.32)");
  bg.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = bg;
  x.fillRect(0, 0, S, S);
  x.globalCompositeOperation = "lighter";
  for (let arm = 0; arm < 6; arm++)
    for (let i = 0; i < 70; i++) {
      const u = i / 70,
        a = arm * (TAU / 6) + u * 3.6,
        rr = 20 + u * 150;
      x.fillStyle = `rgba(${90 + u * 120},255,${150 + u * 50},${0.1 * (1 - u * 0.6)})`;
      x.beginPath();
      x.arc(c + Math.cos(a) * rr, c + Math.sin(a) * rr, 4 + u * 9, 0, TAU);
      x.fill();
    }
  x.globalCompositeOperation = "source-over";
  // kelopak teratai giok
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    x.save();
    x.translate(c, c);
    x.rotate(a);
    const gr = x.createLinearGradient(0, 40, 0, 150);
    gr.addColorStop(0, "rgba(140,255,190,0.85)");
    gr.addColorStop(1, "rgba(30,160,100,0.05)");
    x.fillStyle = gr;
    x.beginPath();
    x.moveTo(0, 40);
    x.quadraticCurveTo(26, 95, 0, 150);
    x.quadraticCurveTo(-26, 95, 0, 40);
    x.fill();
    x.strokeStyle = "rgba(255,220,120,0.7)";
    x.lineWidth = 1.5;
    x.stroke();
    x.restore();
  }
  // cincin sulur emas + daun
  ring(176, 5, "#ffd257");
  ring(166, 2, "#b8ffd4");
  x.strokeStyle = "#ffe08a";
  x.lineWidth = 3;
  x.beginPath();
  for (let i = 0; i <= 240; i++) {
    const a = (i / 240) * TAU,
      r = 190 + Math.sin(a * 18) * 7;
    const px = c + Math.cos(a) * r,
      py = c + Math.sin(a) * r;
    if (i) x.lineTo(px, py);
    else x.moveTo(px, py);
  }
  x.stroke();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU + 0.05,
      r = 190 + Math.sin(a * 18) * 7;
    x.save();
    x.translate(c + Math.cos(a) * r, c + Math.sin(a) * r);
    x.rotate(a + (i % 2 ? 0.9 : -0.9));
    x.fillStyle = i % 2 ? "#5dffa0" : "#2fd47a";
    x.beginPath();
    x.ellipse(0, -9, 4.5, 10, 0, 0, TAU);
    x.fill();
    x.restore();
  }
  // untaian rantai kecil (oval bergantian)
  x.strokeStyle = "#ffe9a8";
  x.lineWidth = 2.2;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU;
    x.save();
    x.translate(c + Math.cos(a) * 214, c + Math.sin(a) * 214);
    x.rotate(a + (i % 2 ? PI / 2 : 0));
    x.beginPath();
    x.ellipse(0, 0, 9, 4.5, 0, 0, TAU);
    x.stroke();
    x.restore();
  }
  // paku cuneiform di tepi luar
  x.fillStyle = "#ffd257";
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU + 0.04;
    x.save();
    x.translate(c + Math.cos(a) * 238, c + Math.sin(a) * 238);
    x.rotate(a + PI / 2);
    x.beginPath();
    x.moveTo(-5, -6);
    x.lineTo(5, -6);
    x.lineTo(0, 8);
    x.closePath();
    x.fill();
    if (i % 3 === 0) x.fillRect(-1, 9, 2, 7);
    x.restore();
  }
  ring(248, 3, "#ffd257");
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
      color: 0x9dffc4,
      transparent: true,
      opacity: 0.55,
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
  portalA.renderOrder = portalB.renderOrder = 2;
  let np = 0;
  const camQ = new THREE.Quaternion();
  const pq = new THREE.Quaternion(), pn = new THREE.Vector3();
  /** REVISI: portal Enkidu berorientasi bebas (tanah: normal +Y, udara di belakang Enkidu: menghadap pemain).
   *  Tanpa kolom cahaya/tabung — hanya sigil giok-emas berlapis yang berputar berlawanan + pendar lembut. */
  const portalN = (x: number, y: number, z: number, nx: number, ny: number, nz: number, r: number, k: number, t: number, spin = 1) => {
    if (np >= MAXP || k <= 0.01) return;
    pn.set(nx, ny, nz);
    if (pn.lengthSq() < 1e-6) pn.set(0, 1, 0);
    pn.normalize();
    pq.setFromUnitVectors(up, pn);
    const open = k < 1 ? 1 - (1 - k) * (1 - k) : 1;
    o.position.set(x + pn.x * (np % 7) * 0.002, y + pn.y * (np % 7) * 0.002, z + pn.z * (np % 7) * 0.002);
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
    np++;
  };
  const portal = (x: number, z: number, r: number, k: number, t: number, spin = 1) => portalN(x, 0.05, z, 0, 1, 0, r, k, t, spin);

  // ---------- SENJATA HARTA beraura emas + hijau (geometri sama dengan Gate of Babylon) ----------
  const TG = treasureGeometries(),
    WI = [0, 1, 2, 3, 10];
  const MAXW = 220;
  const wBody = WI.map((i) => inst(TG[i]!, mats().lit, MAXW));
  const wGold = WI.map((i) => inst(TG[i]!, add(0xffcf4a, 0.32), MAXW));
  const wJade = WI.map((i) => inst(TG[i]!, add(JADE, 0.22), MAXW));
  const wN = WI.map(() => 0);
  const wHalo = inst(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: glowMap,
      color: 0xbfffcf,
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
  const LINKS = 7200;
  const linkGeo = new THREE.TorusGeometry(0.16, 0.045, 6, 12);
  const link = inst(
    linkGeo,
    new THREE.MeshToonMaterial({ color: 0xf2dfa0, emissive: 0x5a3a08, gradientMap: mats().grad }),
    LINKS,
  );
  const linkGold = inst(linkGeo, add(0xffcf4a, 0.3), LINKS);
  const linkJade = inst(new THREE.TorusGeometry(0.16, 0.085, 4, 10), add(JADE, 0.2), LINKS);
  let nl = 0;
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
      o.rotateY(i % 2 ? PI / 2 : 0);
      o.scale.set(sc * 0.7, sc * 1.2, sc);
      o.updateMatrix();
      link.setMatrixAt(nl, o.matrix);
      if (glow) {
        o.scale.set(sc * 0.76, sc * 1.28, sc * 1.06);
        o.updateMatrix();
        linkGold.setMatrixAt(nl, o.matrix);
        o.scale.set(sc * 0.8, sc * 1.3, sc * 1.1);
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
    tipsJade = inst(tipGeo, add(JADE, 0.3), MAXT);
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
    const m = new THREE.Mesh(ringGeo, add(i % 2 ? 0x9dffc4 : 0xffe08a));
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
  const fissMat = Array.from({ length: 30 }, () => add(0xffc84a));
  const fiss = fissMat.map((m) => {
    const me = new THREE.Mesh(fissGeo, m);
    me.visible = false;
    me.renderOrder = 2;
    root.add(me);
    const core = new THREE.Mesh(fissGeo, add(JADE, 0.5));
    core.scale.set(0.4, 1, 1);
    core.position.y = 0.01;
    me.add(core);
    return me;
  });
  // ---------- METEOR: UJUNG RANTAI EMAS RAKSASA (Enuma Elish) ----------
  const meteor = new THREE.Group();
  meteor.visible = false;
  root.add(meteor);
  const meteorBody = new THREE.Mesh(tipGeo, tipMat);
  meteorBody.scale.setScalar(5.2);
  meteor.add(meteorBody);
  const meteorGold = new THREE.Mesh(tipGeo, add(0xffe9a0, 0.45));
  meteorGold.scale.setScalar(5.9);
  meteor.add(meteorGold);
  const meteorJade = new THREE.Mesh(tipGeo, add(JADE, 0.32));
  meteorJade.scale.setScalar(6.8);
  meteor.add(meteorJade);
  const meteorGlow = glowSprite(0xffe08a, 14, 0.7);
  meteor.add(meteorGlow);
  const meteorGlow2 = glowSprite(0x7dffb0, 22, 0.35);
  meteor.add(meteorGlow2);
  // REVISI: aura EMAS megah — api emas memanjang ke atas, cincin emas berputar di pangkal, kilau emas
  const meteorFlame = Array.from({ length: 5 }, (_, i) => {
    const sp = glowSprite(i % 2 ? 0xffc23a : 0xfff0b0, 1, 0);
    meteor.add(sp);
    return sp;
  });
  const meteorRings = Array.from({ length: 3 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05 + i * 0.02, 8, 64), add(i === 1 ? 0xfff2c0 : GOLD, 0));
    meteor.add(m);
    return m;
  });
  const MOTES = 90;
  const motes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.22, 0), add(0xffe08a, 0.9), MOTES);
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
      if (cam) cam.getWorldQuaternion(camQ);
      else camQ.identity();
      void camWorld;
      np = nl = nt = nh = 0;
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
          fi = 0;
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
              portalN(v.x, v.y, v.z, v.x2, v.y2, v.z2, v.r, Math.min(1, v.t * 4) * Math.max(0, fade), t + v.s * 0.3, v.s % 2 ? -1 : 1);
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
              // sangkar rantai: rantai berdiri keluar dari portal tanah melingkari pemain
              const N = 16,
                H = 6,
                rise = sm2(v.t / 0.35);
              for (let i = 0; i < N; i++) {
                const a = (i / N) * TAU,
                  x = v.x + Math.cos(a) * v.r,
                  z = v.z + Math.sin(a) * v.r;
                chainLine(x, -0.2, z, x, H * rise, z, 1);
                tipAt(x, H * rise, z, 0, 1, 0, 1);
                if (i % 2 === 0) portal(x, z, 0.9, fade, t, 1);
              }
              portal(v.x, v.z, v.r, 0.6 * fade, t, -1);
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
              fissMat[fi - 1]!.opacity = 0.7 * fade;
              break;
            }
            case 16: {
              const ext =
                v.t < v.dur * 0.45
                  ? sm2(v.t / (v.dur * 0.45))
                  : v.t > v.dur * 0.75
                    ? 1 - (v.t - v.dur * 0.75) / (v.dur * 0.25)
                    : 1;
              curveChain(
                v.x,
                v.y,
                v.z,
                v.x2,
                v.y2,
                v.z2,
                Math.max(0.02, ext),
                0.9 * (1 - ext * 0.6),
                t * 9 + v.s,
                v.r,
              );
              if (v.y < 0.5) portal(v.x, v.z, 1.1, fade, t, 1);
              break;
            }
            case 17: {
              const on = v.t >= v.r,
                ext = Math.min(1, (v.t - v.r) / 0.25);
              // REVISI: tanpa garis "rantai mau menyerang" — rantai baru tampak saat benar-benar menyambar
              if (!on) break;
              chainLine(
                v.x,
                v.y,
                v.z,
                v.x + (v.x2 - v.x) * ext,
                v.y2,
                v.z + (v.z2 - v.z) * ext,
                1.15,
                true,
              );
              if (on && v.t - v.r < 0.15) {
                const S = sparks[ki++];
                if (S) {
                  S.visible = true;
                  S.position.set((v.x + v.x2) / 2, 0.8, (v.z + v.z2) / 2);
                  S.scale.setScalar(2.2);
                  (S.material as THREE.MeshBasicMaterial).opacity = 0.8;
                }
              }
              break;
            }
            case 18: {
              // portal Enuma: rantai melesat dari portal tanah ke tubuh Enkidu yang melompat ke langit
              portal(v.x, v.z, v.r, Math.min(1, v.t * 3) * fade, t + v.s, v.s % 2 ? -1 : 1);
              if (enk && v.s % 2 === 0) {
                const ext = sm2((v.t - (v.s % 6) * 0.05) / 0.7);
                if (ext > 0.01)
                  curveChain(
                    v.x,
                    0,
                    v.z,
                    enk.x,
                    enk.y + 1,
                    enk.z,
                    ext,
                    1.2,
                    t * 4 + v.s,
                    1.05,
                    0.3,
                  );
              }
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
        // rantai pemburu: keluar dari portal tanah, kepala bermata tombak meliuk mengejar pemain
        for (const w of pr.enk.wolves) {
          if (w.t < 0) continue;
          portal(w.sx, w.sz, 1.3, Math.min(1, w.t * 5), t, 1);
          const caught = w.jump > 0,
            hx = caught ? g.p.x : w.x,
            hz = caught ? g.p.z : w.z,
            hy = caught ? g.p.y + 1 : 0.9 + Math.sin(t * 7 + w.sx) * 0.35;
          curveChain(
            w.sx,
            -0.2,
            w.sz,
            hx,
            hy,
            hz,
            Math.min(1, w.t * 3 + 0.2),
            caught ? 0.3 : 1.1,
            t * 8 + w.sx,
            1,
            0.8,
          );
        }
        // rantai ular melata
        for (const s of pr.enk.snakes) {
          const tr = s.trail;
          if (nl > LINKS - 120) break;
          portal(s.ox, s.oz, 1, 1, t, 1);
          for (let i = 2; i < tr.length; i += 2)
            chainLine(
              tr[i - 2]!,
              0.25 + Math.sin(i + t * 9) * 0.1,
              tr[i - 1]!,
              tr[i]!,
              0.25 + Math.sin(i + 2 + t * 9) * 0.1,
              tr[i + 1]!,
              0.85,
            );
          const lx = tr[tr.length - 2] ?? s.x,
            lz = tr[tr.length - 1] ?? s.z,
            up2 = s.lunge > 0 ? Math.sin(Math.min(1, s.lunge / 0.5) * PI) * 3.5 : 0.3;
          chainLine(lx, 0.25, lz, s.x, up2, s.z, 0.85);
          tipAt(s.x, up2, s.z, Math.sin(s.yaw), s.lunge > 0 ? 2 : 0.1, Math.cos(s.yaw), 1.1);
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
          if (b.t < -0.6) continue;
          const open = b.t < 0 ? 1 + b.t / 0.6 : 1;
          const cA = b.end < 0 ? 1 : Math.max(0, 1 - b.end / BF.chainFade);
          const pA = b.end < BF.chainFade ? 1 : Math.max(0, 1 - (b.end - BF.chainFade) / BF.portalFade);
          if (b.own) portalN(b.ox, b.oy, b.oz, b.nx, b.ny, b.nz, b.pr, sm2(open) * pA, t + b.v * 0.7, b.v % 2 ? -1 : 1);
          if (b.t < 0 || cA <= 0.01) continue;
          if (b.kind === 1) {
            weapon(b.v, b.x, b.y, b.z, b.vx, b.vy, b.vz, 0.95 * (0.35 + 0.65 * cA));
            continue;
          }
          const sc = 0.95 * (0.5 + 0.5 * cA);
          const hx = b.ox + (b.x - b.ox) * cA, hy = b.oy + (b.y - b.oy) * cA, hz = b.oz + (b.z - b.oz) * cA;
          if (b.t < b.rise) {
            chainLine(b.ox, b.oy, b.oz, hx, hy, hz, sc);
            tipAt(hx, hy, hz, b.nx, b.ny, b.nz, sc);
            continue;
          }
          const ax = b.ox + b.nx * b.rh * cA, ay = b.oy + b.ny * b.rh * cA, az = b.oz + b.nz * b.rh * cA;
          const N = 10, sxp = -(hz - b.oz), szp = hx - b.ox, sl = Math.hypot(sxp, szp) || 1;
          let px = b.ox, py = b.oy, pz = b.oz, qx = px, qy = py, qz = pz;
          for (let i = 1; i <= N; i++) {
            const u = i / N, a = (1 - u) * (1 - u), m = 2 * (1 - u) * u, c2 = u * u;
            const w = Math.sin(u * PI * 2 + t * 9 + b.v) * 0.35 * Math.sin(u * PI);
            const x = a * b.ox + m * ax + c2 * hx + (sxp / sl) * w, y = a * b.oy + m * ay + c2 * hy, z = a * b.oz + m * az + c2 * hz + (szp / sl) * w;
            chainLine(px, py, pz, x, y, z, sc);
            qx = px; qy = py; qz = pz;
            px = x; py = y; pz = z;
          }
          tipAt(px, py, pz, px - qx, py - qy, pz - qz, sc);
        }
        // ENUMA ELISH: Enkidu menjadi ujung rantai emas raksasa → meteor dengan ribuan ekor rantai
        const sk = pr.enk.sk;
        if (enk && sk && sk.k === 12 && V.form > 0.5 && enk.y > 0.3) {
          const f = Math.min(1, (V.form - 0.5) / 0.4);
          meteor.visible = true;
          // REVISI: ujung rantai RAKSASA — pangkal di atas, mata tombak menunjuk ke bawah tepat di posisi Enkidu
          const MS = 10.5, tipLen = 0.9 * MS * (0.5 + 0.5 * f);
          const baseY = enk.y + tipLen;
          meteor.position.set(enk.x, baseY, enk.z);
          meteor.rotation.set(PI / 2, 0, t * 5);
          meteor.scale.setScalar((0.5 + 0.5 * f) * (MS / 5.2));
          (meteorGold.material as THREE.MeshBasicMaterial).opacity = 0.55 * f;
          (meteorJade.material as THREE.MeshBasicMaterial).opacity = 0.22 * f;
          meteorGlow.material.opacity = 0.85 * f;
          meteorGlow2.material.opacity = 0.3 * f;
          meteorFlame.forEach((sp, i) => {
            // sprite anak grup meteor (sumbu lokal -Z = ke atas setelah rotasi X +90°)
            sp.position.set(0, 0, -(0.3 + i * 0.55));
            sp.scale.set(2.2 - i * 0.25, 2.2 - i * 0.25, 1);
            sp.material.opacity = (0.75 - i * 0.12) * f * (0.85 + Math.sin(t * 20 + i) * 0.15);
          });
          meteorRings.forEach((m, i) => {
            m.position.set(0, 0, -0.1 - i * 0.12);
            m.rotation.set(0, 0, t * (i % 2 ? -3 : 2.2));
            m.scale.setScalar(0.55 + i * 0.28 + Math.sin(t * 6 + i) * 0.04);
            (m.material as THREE.MeshBasicMaterial).opacity = 0.85 * f;
          });
          for (let i = 0; i < MOTES; i++) {
            const ph = (t * 0.8 + i * 0.173) % 1, a = i * 2.39 + t * 2;
            o.position.set(enk.x + Math.cos(a) * (2 + ph * 6), baseY + ph * 26, enk.z + Math.sin(a) * (2 + ph * 6));
            o.rotation.set(t * 3 + i, t * 2, 0);
            o.scale.setScalar((1 - ph) * 1.4 * f);
            o.updateMatrix();
            motes.setMatrixAt(i, o.matrix);
          }
          motes.count = MOTES;
          motes.instanceMatrix.needsUpdate = true;
          // REVISI: ekor rantai RAKSASA & menyambung — tiap ekor berpangkal TEPAT di pangkal ujung rantai, meliuk spiral ke langit
          const TAILS = 10;
          for (let i = 0; i < TAILS; i++) {
            const a0 = (i / TAILS) * TAU + t * 1.4, L = 22 + (i % 4) * 6, SEG = 16, sc = 2.1;
            let px = enk.x + Math.cos(a0) * 0.6, py = baseY, pz = enk.z + Math.sin(a0) * 0.6;
            for (let j = 1; j <= SEG; j++) {
              const u = (j / SEG) * f, a = a0 + u * 2.4 + Math.sin(t * 3 + i) * 0.2, rr = 0.6 + u * (6 + (i % 3) * 3);
              const x = enk.x + Math.cos(a) * rr, y = baseY + u * L, z = enk.z + Math.sin(a) * rr;
              chainLine(px, py, pz, x, y, z, sc);
              px = x; py = y; pz = z;
            }
          }
          target.visible = true;
          target.position.set(enk.x, 0.09, enk.z);
          target.rotation.y = t * 2;
          target.scale.setScalar(6.5 * (0.6 + 0.4 * Math.sin(t * 9) * 0.1 + 0.4));
          (target.material as THREE.MeshBasicMaterial).opacity =
            0.35 + (1 - Math.min(1, enk.y / 34)) * 0.55;
        }
      }
      for (let i = 0; i < wN.length; i++)
        wBody[i]!.count = wGold[i]!.count = wJade[i]!.count = wN[i]!;
      wHalo.count = nh;
      portalA.count = portalB.count = portalRim.count = portalGlow.count = np;
      link.count = linkGold.count = linkJade.count = nl;
      tips.count = tipsGold.count = tipsJade.count = nt;
      for (const m of all) m.instanceMatrix.needsUpdate = true;
    },
  };
}