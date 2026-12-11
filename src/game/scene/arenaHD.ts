// Pemandangan HD tambahan untuk arena World Boss 75 (Galaksi Bintang Mati) dan 100 (Pengadilan Surgawi).
// Semua objek berada DI LUAR lantai arena (r > 30) atau tinggi di langit, jadi tidak menghalangi pertarungan.
import * as THREE from "three";
import { PB, box, cone, crystal, cyl, gem, glowSprite, sph, tor } from "./builders";
import { lathe, ring as hring } from "./heroKit";

const PI = Math.PI, TAU = PI * 2;

function spiralTex(c1: string, c2: string) {
  const S = 512, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d");
  if (!x) throw new Error("Canvas 2D unavailable");
  const C = S / 2;
  const core = x.createRadialGradient(C, C, 0, C, C, C);
  core.addColorStop(0, "rgba(255,250,235,1)"); core.addColorStop(0.12, c1); core.addColorStop(0.5, "rgba(0,0,0,0)");
  x.fillStyle = core; x.fillRect(0, 0, S, S);
  for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 700; i++) {
    const u = i / 700, a = arm * TAU / 3 + u * 7.5, r = 12 + u * (C - 20);
    const px = C + Math.cos(a) * r + (Math.random() - 0.5) * 30 * u, py = C + Math.sin(a) * r + (Math.random() - 0.5) * 30 * u;
    const g = x.createRadialGradient(px, py, 0, px, py, 10 + u * 16);
    g.addColorStop(0, i % 5 === 0 ? c2 : c1); g.addColorStop(1, "rgba(0,0,0,0)");
    x.globalAlpha = 0.12 * (1 - u * 0.6); x.fillStyle = g; x.fillRect(px - 30, py - 30, 60, 60);
    if (i % 3 === 0) { x.globalAlpha = 0.9; x.fillStyle = "#fff"; x.fillRect(px, py, 1.5, 1.5); }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const addMat = (map: THREE.Texture | null, color: number, opacity: number) => new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });

/** 75 — galaksi spiral raksasa, planet bercincin, sabuk asteroid melayang, pilar kristal bintang. */
function cosmic() {
  const root = new THREE.Group(); root.name = "arena75-hd";
  const gal = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), addMat(spiralTex("rgba(90,200,255,0.9)", "rgba(255,110,210,0.9)"), 0xffffff, 0.95));
  gal.scale.setScalar(150); gal.position.set(-40, 70, -110); gal.rotation.set(-0.9, 0.3, 0.2); root.add(gal);
  const gal2 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), addMat(spiralTex("rgba(255,190,110,0.9)", "rgba(140,120,255,0.9)"), 0xffffff, 0.7));
  gal2.scale.setScalar(80); gal2.position.set(90, 45, 60); gal2.rotation.set(-1.2, -0.6, 0); root.add(gal2);
  // planet bercincin (lit) + bulan
  const planets = new PB()
    .add(sph(18, 48, 32), 0x3a6fd0, [70, 30, -95]).add(sph(18.4, 48, 32), 0x7fd8ff, [70, 30, -95], [0, 0, 0], [1, 0.12, 1])
    .add(hring(28, 1.4, TAU, 96), 0xe8c27a, [70, 30, -95], [1.25, 0.2, 0.3], [1, 1, 0.12])
    .add(hring(33, 0.8, TAU, 96), 0xb48cff, [70, 30, -95], [1.25, 0.2, 0.3], [1, 1, 0.12])
    .add(sph(7, 32, 20), 0xd86a4a, [-85, 22, 40]).add(sph(4, 24, 16), 0xd8d0c8, [-60, 40, 80])
    .add(sph(10, 36, 24), 0x6a3aa8, [20, 55, 110]);
  const pg = planets.build(); root.add(pg);
  { const gs = glowSprite(0x7fd8ff, 70, 0.35); gs.position.set(70, 30, -95); root.add(gs); }
  // sabuk asteroid mengorbit lambat di luar tepi arena
  const belt = new THREE.Group(); root.add(belt);
  const N = 70, ast = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshToonMaterial({ color: 0x5a6280 }), N);
  const o = new THREE.Object3D();
  for (let i = 0; i < N; i++) {
    const a = i * 2.39996, r = 33 + (i % 9) * 2.4;
    o.position.set(Math.cos(a) * r, -4 + (i * 7 % 13) - 3, Math.sin(a) * r); o.rotation.set(i, i * 2, 0);
    const s = 0.6 + (i % 5) * 0.45; o.scale.set(s * 1.4, s, s * 1.1); o.updateMatrix(); ast.setMatrixAt(i, o.matrix);
  }
  belt.add(ast);
  // pilar kristal bintang di sekeliling tepi (cyan & emas) dengan cincin melayang
  const py = new PB();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + 0.15, r = 31.5, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 7 + (i % 3) * 2.5;
    py.add(cyl(0.9, 1.3, 1.2, 8), 0x2a3150, [x, -0.4, z]).add(crystal(0.9, h, 6, 0.3), i % 2 ? 0x5ff0ff : 0xffd27a, [x, 0, z], [0, a, 0], 1, "glow")
      .add(tor(1.8, 0.07, TAU, 32), 0xffffff, [x, h * 0.55, z], [PI / 2, 0, 0], 1, "glow");
  }
  root.add(py.build());
  // bintang jatuh (komet) melintas di langit
  const comets = [0, 1, 2].map((i) => {
    const c = new THREE.Group();
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.8, 26, 10, 1, true), addMat(null, i === 1 ? 0xff9ad8 : 0x9fe8ff, 0.5));
    tail.rotation.z = PI / 2; tail.position.x = -13; c.add(tail, glowSprite(0xffffff, 6, 0.9));
    root.add(c); return c;
  });
  return {
    root,
    update(t: number) {
      belt.rotation.y = t * 0.03;
      gal.rotation.z = 0.2 + t * 0.01; gal2.rotation.z = -t * 0.015;
      comets.forEach((c, i) => {
        const u = ((t * 0.07 + i * 0.37) % 1);
        c.position.set(-120 + u * 240, 60 - u * 25 + i * 8, -80 + i * 50);
        c.visible = u < 0.85;
      });
    },
  };
}

/** 100 — Pengadilan Surgawi: patung hakim bertudung raksasa memegang timbangan, gerbang emas, halo melayang, pilar cahaya. */
function heaven() {
  const root = new THREE.Group(); root.name = "arena100-hd";
  const MARBLE = 0x1d1916, MARBLE2 = 0x2c2620, GOLD = 0xe8be55, GOLD2 = 0xa8822e, IVORY = 0xe9e2cf;
  const pb = new PB();
  // 4 patung hakim raksasa bertudung (setinggi ±30) di luar arena, menghadap pusat
  for (let k = 0; k < 4; k++) {
    const a = k * TAU / 4 + PI / 4, r = 46, x = Math.cos(a) * r, z = Math.sin(a) * r, face = -a - PI / 2;
    // tubuh jubah (lathe) & tudung
    pb.add(lathe([[0.001, 26], [4, 25.5], [4.6, 21], [5.2, 14], [6.4, 6], [7.6, -6]], 24), MARBLE2, [x, 0, z])
      .add(sph(3.8, 24, 16), MARBLE, [x, 27, z], [0, face, 0], [1, 1.15, 1.1])
      .add(sph(2.9, 18, 12), 0x020203, [x - Math.cos(a) * 1.6, 26.6, z - Math.sin(a) * 1.6], [0, 0, 0], [1, 1.1, 1], "glow")
      .add(gem(0.35, 1.0, 0.6), 0xffd36a, [x - Math.cos(a) * 3.3 + Math.sin(a) * 0.9, 27, z - Math.sin(a) * 3.3 - Math.cos(a) * 0.9], [0, 0, PI / 2], 1, "glow")
      .add(gem(0.35, 1.0, 0.6), 0xffd36a, [x - Math.cos(a) * 3.3 - Math.sin(a) * 0.9, 27, z - Math.sin(a) * 3.3 + Math.cos(a) * 0.9], [0, 0, PI / 2], 1, "glow")
      .add(hring(5.2, 0.3, TAU, 48), GOLD, [x, 21.5, z], [PI / 2, 0, 0])
      .add(hring(6.5, 0.35, TAU, 48), GOLD, [x + Math.cos(a) * 2.5, 29, z + Math.sin(a) * 2.5], [0, -a + PI / 2, 0]);    // halo di belakang kepala
    // timbangan raksasa di tangan patung (ke arah arena)
    const hx = x - Math.cos(a) * 6, hz = z - Math.sin(a) * 6, tx = -Math.sin(a), tz = Math.cos(a);
    pb.add(cyl(0.35, 0.45, 12, 10), GOLD, [hx, 22, hz]).add(sph(0.9, 14, 10), GOLD, [hx, 28.2, hz])
      .add(box(16, 0.5, 0.5), GOLD, [hx, 27.5, hz], [0, -a + PI / 2 + PI / 2, 0]);
    for (const sd of [1, -1]) {
      const px = hx + tx * 8 * sd, pz = hz + tz * 8 * sd;
      for (let c = 0; c < 3; c++) { const ca = c * TAU / 3; pb.add(cyl(0.06, 0.06, 5, 4), GOLD2, [px + Math.cos(ca) * 1.2, 25, pz + Math.sin(ca) * 1.2]); }
      pb.add(lathe([[0.001, -1.2], [2.0, -1.0], [2.6, -0.2], [2.7, 0]], 20), GOLD, [px, 22.4, pz])
        .add(gem(0.6, 1.4, 0.6), sd > 0 ? 0xff6a3a : 0x8fe6ff, [px, 23, pz], [0, 0, 0], 1, "glow");
    }
    // pedang raksasa ditancapkan di depan patung
    const sx = x - Math.cos(a) * 4 + tx * -4, sz = z - Math.sin(a) * 4 + tz * -4;
    pb.add(box(1.2, 16, 0.3), IVORY, [sx, 6, sz], [0, -a, 0]).add(box(5, 0.7, 0.7), GOLD, [sx, 14.2, sz], [0, -a, 0]).add(cyl(0.3, 0.3, 3, 8), GOLD2, [sx, 16, sz])
      .add(gem(0.6, 1.2, 0.6), 0xffd36a, [sx, 17.8, sz], [0, 0, 0], 1, "glow");
  }
  // gerbang-gerbang emas berbentuk lengkung di antara patung
  for (let k = 0; k < 4; k++) {
    const a = k * TAU / 4, r = 42, x = Math.cos(a) * r, z = Math.sin(a) * r;
    pb.add(cyl(1.0, 1.3, 18, 12), MARBLE2, [x + Math.sin(a) * 6, 6, z - Math.cos(a) * 6]).add(cyl(1.0, 1.3, 18, 12), MARBLE2, [x - Math.sin(a) * 6, 6, z + Math.cos(a) * 6])
      .add(tor(6, 0.7, PI, 32), GOLD, [x, 15, z], [0, -a + PI / 2, 0]).add(tor(4.8, 0.25, PI, 32), 0xfff2b8, [x, 15, z], [0, -a + PI / 2, 0], 1, "glow")
      .add(cone(1.4, 3, 8), GOLD, [x + Math.sin(a) * 6, 16.5, z - Math.cos(a) * 6]).add(cone(1.4, 3, 8), GOLD, [x - Math.sin(a) * 6, 16.5, z + Math.cos(a) * 6]);
  }
  root.add(pb.build());
  // lautan awan keemasan di bawah arena
  const cloudMat = new THREE.MeshToonMaterial({ color: 0xffe2b0, transparent: true, opacity: 0.92 });
  const NC = 46, clouds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), cloudMat, NC);
  const o = new THREE.Object3D();
  for (let i = 0; i < NC; i++) { const a = i * 2.39996, r = 30 + (i % 7) * 9; o.position.set(Math.cos(a) * r, -9 - (i % 3) * 2, Math.sin(a) * r); o.scale.set(9 + (i % 4) * 3, 3 + (i % 3), 7 + (i % 5) * 2); o.updateMatrix(); clouds.setMatrixAt(i, o.matrix); }
  root.add(clouds);
  // tiga halo emas raksasa melayang tinggi di atas arena (berputar pelan, tetap terlihat kamera)
  const halos = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(hring(14 + i * 5, 0.25 + i * 0.05, TAU, 128), new THREE.MeshBasicMaterial({ color: i === 1 ? 0xffffff : 0xffd36a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    m.position.y = 30 + i * 6; m.rotation.x = PI / 2; root.add(m); return m;
  });
  // berkas cahaya surgawi jatuh dari langit di sekeliling tepi arena
  const beams = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
    const a = i * TAU / 8 + 0.4, m = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 3.2, 70, 20, 1, true), addMat(null, 0xfff0c0, 0.12));
    m.position.set(Math.cos(a) * 36, 30, Math.sin(a) * 36); root.add(m); return m;
  });
  { const gs = glowSprite(0xffe2a0, 120, 0.25); gs.position.set(0, 60, -120); root.add(gs); }
  return {
    root,
    update(t: number) {
      halos.forEach((h, i) => { h.rotation.z = t * (0.04 + i * 0.03) * (i % 2 ? -1 : 1); });
      beams.forEach((b, i) => { (b.material as THREE.MeshBasicMaterial).opacity = 0.08 + Math.max(0, Math.sin(t * 0.6 + i * 1.3)) * 0.12; });
    },
  };
}

export function createArenaHD() {
  const c = cosmic(), h = heaven();
  return { arena75: c.root, arena100: h.root, update(t: number, arenaIdx: number) { if (arenaIdx === 2) c.update(t); else if (arenaIdx === 3) h.update(t); } };
}