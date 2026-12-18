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

/** Lingkaran Gerbang (gaya sigil Gate of Babylon) — cincin emas, baji paku hijau, inti emas→hijau. */
function gateTexture() {
  const S = 256,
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
  const bg = x.createRadialGradient(c, c, 0, c, c, c);
  bg.addColorStop(0, "rgba(255,246,200,0.95)");
  bg.addColorStop(0.28, "rgba(255,206,80,0.55)");
  bg.addColorStop(0.55, "rgba(70,240,142,0.28)");
  bg.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = bg;
  x.fillRect(0, 0, S, S);
  ring(122, 6, "#ffd257");
  ring(108, 2, "#7dffb4");
  ring(70, 3, "#ffd257");
  ring(30, 2, "#fff4c8");
  x.fillStyle = "#ffe08a";
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    x.save();
    x.translate(c + Math.cos(a) * 90, c + Math.sin(a) * 90);
    x.rotate(a);
    x.fillRect(-2, -8, 4, 16);
    x.restore();
  }
  x.fillStyle = "#5dffa0";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    x.save();
    x.translate(c + Math.cos(a) * 50, c + Math.sin(a) * 50);
    x.rotate(a);
    x.beginPath();
    x.moveTo(-14, -7);
    x.lineTo(14, 0);
    x.lineTo(-14, 7);
    x.closePath();
    x.fill();
    x.restore();
  }
  x.strokeStyle = "#ffd257";
  x.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + TAU / 24;
    x.beginPath();
    x.arc(c + Math.cos(a) * 104, c + Math.sin(a) * 104, 5, 0, TAU);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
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
  const MAXP = 72;
  const discGeo = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2);
  const portalA = inst(
    discGeo,
    new THREE.MeshBasicMaterial({
      map: gateMap,
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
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
  const portalCol = inst(
    new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0),
    add(0x7dffb0, 0.13),
    MAXP,
  );
  const portalGlow = inst(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: glowMap,
      color: 0xffd470,
      transparent: true,
      opacity: 0.4,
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
  const portal = (x: number, z: number, r: number, k: number, t: number, spin = 1) => {
    if (np >= MAXP || k <= 0.01) return;
    o.position.set(x, 0.05 + (np % 7) * 0.002, z);
    o.rotation.set(0, t * 1.2 * spin, 0);
    o.scale.setScalar(r * k);
    o.updateMatrix();
    portalA.setMatrixAt(np, o.matrix);
    o.rotation.set(0, -t * 2 * spin, 0);
    o.scale.setScalar(r * k * 0.66);
    o.position.y += 0.01;
    o.updateMatrix();
    portalB.setMatrixAt(np, o.matrix);
    o.rotation.set(0, 0, 0);
    o.scale.set(r * k, r * k, r * k);
    o.position.y = 0.08;
    o.updateMatrix();
    portalRim.setMatrixAt(np, o.matrix);
    o.scale.set(r * k * 0.72, 2.4 * k, r * k * 0.72);
    o.position.y = 0;
    o.updateMatrix();
    portalCol.setMatrixAt(np, o.matrix);
    o.position.set(x, 0.6, z);
    o.quaternion.copy(camQ);
    o.scale.setScalar(r * 2.6 * k);
    o.updateMatrix();
    portalGlow.setMatrixAt(np, o.matrix);
    np++;
  };

  // ---------- SENJATA HARTA beraura emas + hijau (geometri sama dengan Gate of Babylon) ----------
  const TG = treasureGeometries(),
    WI = [0, 1, 2, 3, 10];
  const MAXW = 110;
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
  const LINKS = 4600;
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
      n = Math.min(260, Math.floor(L / step));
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
  const MAXT = 140;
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
  const rings = Array.from({ length: 6 }, (_, i) => {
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
    portalCol,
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
            case 14: {
              // portal tanah terbuka lalu 3 senjata harta menyembur ke atas, condong keluar, lalu tenggelam lagi
              portal(v.x, v.z, v.r * 1.1, Math.min(1, v.t * 6) * fade, t, 1);
              const rise = sm2(v.t / 0.16),
                sink = u > 0.72 ? (u - 0.72) / 0.28 : 0;
              for (let j = 0; j < 3; j++) {
                const a = v.yaw + j * (TAU / 3),
                  tilt = 0.32,
                  dx = Math.cos(a) * Math.sin(tilt),
                  dz = Math.sin(a) * Math.sin(tilt);
                const h = -1.6 + rise * 2.4 - sink * 2.6;
                weapon(
                  v.s + j,
                  v.x + Math.cos(a) * 0.25 * v.r,
                  h,
                  v.z + Math.sin(a) * 0.25 * v.r,
                  dx,
                  Math.cos(tilt),
                  dz,
                  0.85 + v.r * 0.12,
                );
              }
              break;
            }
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
            case 7: {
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
                ext = Math.min(1, v.t / 0.25);
              chainLine(
                v.x,
                v.y,
                v.z,
                v.x + (v.x2 - v.x) * ext,
                v.y2,
                v.z + (v.z2 - v.z) * ext,
                on ? 1.15 : 0.6,
                on,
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
        // ENUMA ELISH: Enkidu menjadi ujung rantai emas raksasa → meteor dengan ribuan ekor rantai
        const sk = pr.enk.sk;
        if (enk && sk && sk.k === 12 && V.form > 0.5 && enk.y > 0.3) {
          const f = Math.min(1, (V.form - 0.5) / 0.4);
          meteor.visible = true;
          meteor.position.set(enk.x, enk.y + 2.5, enk.z);
          meteor.rotation.set(PI / 2, 0, t * 5);
          meteor.scale.setScalar(0.4 + 0.6 * f);
          (meteorGold.material as THREE.MeshBasicMaterial).opacity = 0.45 * f;
          (meteorJade.material as THREE.MeshBasicMaterial).opacity = 0.3 * f;
          meteorGlow.material.opacity = 0.7 * f;
          meteorGlow2.material.opacity = 0.35 * f;
          // ekor: belasan rantai meliuk ke atas dari pangkal ujung rantai
          const TAILS = 14;
          for (let i = 0; i < TAILS && nl < LINKS - 160; i++) {
            const a = (i / TAILS) * TAU + t * 1.6,
              rr = 1.2 + (i % 3) * 1.3,
              L = 10 + (i % 4) * 4;
            const bx = enk.x,
              by = enk.y + 6.5,
              bz = enk.z;
            curveChain(
              bx + Math.cos(a) * rr * 2.2,
              by + L,
              bz + Math.sin(a) * rr * 2.2,
              bx + Math.cos(a) * 0.4,
              by,
              bz + Math.sin(a) * 0.4,
              f,
              1.4,
              t * 6 + i,
              1.15,
              0.4,
            );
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
      portalA.count = portalB.count = portalRim.count = portalCol.count = portalGlow.count = np;
      link.count = linkGold.count = linkJade.count = nl;
      tips.count = tipsGold.count = tipsJade.count = nt;
      for (const m of all) m.instanceMatrix.needsUpdate = true;
    },
  };
}