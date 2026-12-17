// Visual skill boss biasa & World Boss: bongkah es, meteor, semburan napas, tangan tengkorak, arwah,
// sabit roh, pusaran salju, duri kristal/tanduk dan sinar. Semua memakai pool terbatas (tanpa alokasi per frame).
// REVISI v4 (Lantai 51-75): pedang JIAN Tiongkok (hujan pedang Ming / Pedang Goujian Qin), pedang terbang, anak panah
// prajurit, gelombang energi vertikal, dan gelembung angin Tortoise Ripple — menggantikan pedang suci & tombak cahaya Eropa.
import * as THREE from "three";
import { BFX, type BFx, type Game } from "../engine";
import { PB, box, cone, crystal, cyl, mats, sph } from "./builders";
import { plate } from "./heroKit";
import { createFlamePool } from "./fireFx";

const PI = Math.PI;
const TAU = PI * 2;
const COL = [0x9fe6ff, 0xffd866, 0x6b7cc0, 0xb46cff, 0xff6a2a, 0x7dffa0, 0xffffff, 0xffc04a, 0x4aa8ff];
const HOT = [0xffffff, 0xfff4c8, 0xc8d4ff, 0xf0d8ff, 0xffe08a, 0xd8ffe0, 0xffffff, 0xfff0b0, 0xd8f0ff];
const hash = (i: number) => { const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); };
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function add(opacity = 1) {
  return new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
}

export function createBossFx() {
  const root = new THREE.Group();
  root.name = "boss-fx";
  const o = new THREE.Object3D();
  const col = new THREE.Color();
  const v = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const pools: THREE.InstancedMesh[] = [];
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false; m.count = 0;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.setColorAt(0, col.set(0xffffff));
    root.add(m); pools.push(m);
    return m;
  };
  const toon = () => new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: mats().grad });
  /** REVISI v5: toon + warna vertex asli (gagang, rumbai, bulu panah tidak lagi putih polos). */
  const vtoon = () => new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: mats().grad });
  const put = (m: THREE.InstancedMesh, c: number | THREE.Color, k = 1) => {
    o.updateMatrix();
    const i = m.count++;
    m.setMatrixAt(i, o.matrix);
    if (typeof c === "number") col.set(c); else col.copy(c);
    if (k !== 1) col.multiplyScalar(k);
    m.setColorAt(i, col);
  };

  // ---------- Bongkah es / batu lempar
  const boulder = inst(new THREE.IcosahedronGeometry(1, 0), toon(), 24);
  const boulderGlow = inst(new THREE.IcosahedronGeometry(1.25, 1), add(0.5), 24);
  // ---------- Meteor & tombak es
  const rock = inst(new THREE.DodecahedronGeometry(1, 0), toon(), 48);
  const icicle = inst(crystal(0.55, 3.2, 6, 0.3).translate(0, -1.6, 0), toon(), 48);
  const core = inst(new THREE.IcosahedronGeometry(1, 1), add(0.9), 48);
  const trail = inst(new THREE.ConeGeometry(0.85, 1, 10, 1, true).rotateX(PI).translate(0, -0.5, 0), add(0.55), 48);
  // ---------- Semburan napas
  const FLAME_N = 34;
  const flame = inst(new THREE.IcosahedronGeometry(1, 0), add(0.55), 16 * FLAME_N);
  // ---------- Tangan tengkorak
  const handPB = new PB().add(box(0.75, 0.55, 0.28), 0xe6dccb, [0, 0.3, 0]).add(cyl(0.16, 0.22, 1.6, 6), 0xd8ccb8, [0, -0.5, 0]);
  for (let f = 0; f < 4; f++) {
    const x = (f - 1.5) * 0.18;
    handPB.add(cyl(0.05, 0.065, 0.55, 5), 0xf1e8d8, [x, 0.82, 0.04], [0.25, 0, 0])
      .add(cyl(0.04, 0.05, 0.45, 5), 0xf1e8d8, [x, 1.25, 0.2], [0.75, 0, 0])
      .add(crystal(0.05, 0.3, 4, 0.2), 0x2a1830, [x, 1.4, 0.38], [1.4, 0, 0]);
  }
  handPB.add(cyl(0.055, 0.07, 0.5, 5), 0xf1e8d8, [0.45, 0.45, 0.1], [0.3, 0, -0.9]).add(crystal(0.05, 0.28, 4, 0.2), 0x2a1830, [0.66, 0.68, 0.22], [0.8, 0, -0.6]);
  const hand = inst(handPB.geometry("lit")!, toon(), 32);
  const handDisc = inst(new THREE.RingGeometry(0.2, 1, 28).rotateX(-PI / 2), add(0.7), 32);
  // ---------- Arwah (wisp)
  const wispHead = inst(new THREE.IcosahedronGeometry(0.55, 1), add(0.95), 48);
  const wispTail = inst(new THREE.ConeGeometry(0.5, 3.2, 8, 1, true).rotateX(-PI / 2).translate(0, 0, -1.6), add(0.45), 48);
  const wispEye = inst(new THREE.SphereGeometry(0.1, 5, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 96);
  // ---------- Sabit roh (non-instanced: blade + jejak busur)
  const crescent = new THREE.Shape();
  crescent.moveTo(0, 0);
  crescent.quadraticCurveTo(1.6, 0.9, 3.2, 0.1);
  crescent.quadraticCurveTo(1.7, 0.45, 0.15, -0.35);
  crescent.lineTo(0, 0);
  const bladeGeo = new THREE.ShapeGeometry(crescent, 10);
  const scythes = Array.from({ length: 6 }, () => {
    const g = new THREE.Group();
    const blade = new THREE.Mesh(bladeGeo, add(0.95));
    const bladeDark = new THREE.Mesh(bladeGeo, new THREE.MeshBasicMaterial({ color: 0x14081c, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
    bladeDark.scale.set(0.82, 0.55, 1); bladeDark.position.set(0.25, 0.06, 0.01);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), add(0.8));
    const arc = new THREE.Mesh(new THREE.RingGeometry(0.15, 1, 48, 1, 0, 1.9).rotateX(-PI / 2), add(0.5));
    g.add(blade, bladeDark, shaft, arc);
    g.visible = false; root.add(g);
    return { g, blade, bladeDark, shaft, arc };
  });
  // ---------- Pusaran salju / singularitas
  const FLAKES = 54;
  const flake = inst(new THREE.OctahedronGeometry(0.16), add(0.9), 12 * FLAKES);
  const columns = Array.from({ length: 12 }, () => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.55, 1, 28, 1, true), add(0.18));
    m.visible = false; root.add(m); return m;
  });
  // ---------- Duri kristal / tanduk tulang
  const spikePB = new PB().add(crystal(0.42, 2.6, 6, 0.22), 0xffffff).add(crystal(0.26, 1.6, 5, 0.25), 0xe0e0e0, [0.38, 0, 0.1], [0, 0, -0.45])
    .add(crystal(0.24, 1.4, 5, 0.25), 0xe0e0e0, [-0.32, 0, -0.12], [0.2, 0, 0.5]).add(crystal(0.2, 1.1, 5, 0.25), 0xd0d0d0, [0.05, 0, 0.36], [-0.5, 0, 0]);
  const spike = inst(spikePB.geometry("lit")!, toon(), 240);
  const spikeGlow = inst(new THREE.RingGeometry(0.3, 1, 20).rotateX(-PI / 2), add(0.6), 240);
  // ---------- Sinar tanah
  const rayFloor = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5), add(0.85), 40);
  const rayWall = inst(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0).rotateY(PI / 2).translate(0, 0, 0.5), add(0.5), 80);

  // ---------- Pedang suci raksasa (jatuh dari langit & menancap) — bilah putih-emas, pelindung bersayap, gagang & permata
  const swordPB = new PB()
    .add(plate([[-0.32, 0], [0.32, 0], [0.28, -4.6], [0, -5.6], [-0.28, -4.6]], 0.12, 0.03), 0xfff8e6)
    .add(plate([[-0.06, -0.25], [0.06, -0.25], [0.05, -4.3], [0, -4.8], [-0.05, -4.3]], 0.16, 0.01), 0xf2c84a)
    .add(plate([[-1.3, 0.15], [-0.3, 0], [0.3, 0], [1.3, 0.15], [1.55, 0.5], [0.8, 0.32], [0, 0.42], [-0.8, 0.32], [-1.55, 0.5]], 0.22, 0.03), 0xf2c84a)
    .add(cyl(0.1, 0.12, 1.2, 10), 0xb88a2a, [0, 1.0, 0])
    .add(new THREE.OctahedronGeometry(0.2), 0x66d8ff, [0, 0.25, 0.12])
    .add(new THREE.SphereGeometry(0.2, 12, 8), 0xf2c84a, [0, 1.7, 0]);
  const sword = inst(swordPB.geometry("lit")!, toon(), 40);
  const swordGlow = inst(new THREE.CylinderGeometry(0.5, 0.5, 1, 16, 1, true).translate(0, 0.5, 0), add(0.55), 40);
  const swordMark = inst(new THREE.RingGeometry(0.55, 1, 32).rotateX(-PI / 2), add(0.8), 40);
  // ---------- Tombak cahaya (dilempar miring, menancap)
  const spearPB = new PB()
    .add(cyl(0.07, 0.07, 4.2, 8), 0xf2c84a, [0, -2.1, 0])
    .add(plate([[-0.28, 0], [0.28, 0], [0, 1.3]], 0.1, 0.02), 0xffffff, [0, 0, 0])
    .add(plate([[-0.5, -0.1], [-0.1, 0.25], [0, 0], [0.1, 0.25], [0.5, -0.1], [0, 0.1]], 0.1, 0.02), 0xf2c84a, [0, -0.1, 0]);
  const spear = inst(spearPB.geometry("lit")!.rotateX(PI / 2), vtoon(), 40);
  const spearTrail = inst(new THREE.ConeGeometry(0.35, 1, 10, 1, true).rotateX(-PI / 2).translate(0, 0, -0.5), add(0.6), 40);
  // ---------- Roda takhta (Ophanim): cincin emas berbilah yang berputar
  const wheelRing = inst(new THREE.TorusGeometry(1, 0.05, 8, 64).rotateX(PI / 2), add(0.95), 12);
  const wheelBladePB = new PB().add(plate([[0, -0.18], [1.1, -0.06], [1.5, 0.15], [1.0, 0.12], [0, 0.18]], 0.08, 0.02), 0xfff2c0);
  const wheelBlade = inst(wheelBladePB.geometry("lit")!.rotateX(PI / 2), toon(), 12 * 10);
  // ---------- Bulu malaikat tajam (terbang menyebar)
  const featherPB = new PB().add(plate([[0, 0], [0.16, 0.25], [0.12, 1.1], [0, 1.45], [-0.12, 1.1], [-0.16, 0.25]], 0.05, 0.01), 0xffffff);
  const feather = inst(featherPB.geometry("lit")!.rotateX(PI / 2), toon(), 160);
  const featherGlow = inst(new THREE.OctahedronGeometry(0.35), add(0.8), 160);
  // ---------- Geiser lava / es (kolom menyembur dari tanah)
  const geyser = inst(new THREE.CylinderGeometry(0.6, 1, 1, 18, 1, true).translate(0, 0.5, 0), add(0.75), 48);
  const geyserCore = inst(new THREE.CylinderGeometry(0.3, 0.55, 1, 12, 1, true).translate(0, 0.5, 0), add(0.95), 48);
  const geyserBlob = inst(new THREE.IcosahedronGeometry(0.5, 1), add(0.9), 48 * 6);

  // ---------- REVISI v4: JIAN Tiongkok (ujung di bawah, gagang di atas). Bilah putih → diwarnai per karakter lewat warna instance;
  //            gagang (pelindung bersayap emas, gagang terlilit, pommel cincin, rumbai merah) memakai warna aslinya.
  const JL = 5.2;
  const jianBladePB = new PB()
    .add(plate([[-0.2, 0], [0.2, 0], [0.18, -JL * 0.86], [0, -JL], [-0.18, -JL * 0.86]], 0.07, 0.025), 0xffffff)
    .add(plate([[-0.03, -0.1], [0.03, -0.1], [0.025, -JL * 0.84], [0, -JL * 0.93], [-0.025, -JL * 0.84]], 0.1, 0.01), 0xdddddd);
  const jianBlade = inst(jianBladePB.geometry("lit")!, vtoon(), 60);
  const jianHiltPB = new PB()
    .add(plate([[-0.62, 0.05], [-0.2, -0.12], [0, -0.2], [0.2, -0.12], [0.62, 0.05], [0.5, 0.2], [0.18, 0.12], [0, 0.22], [-0.18, 0.12], [-0.5, 0.2]], 0.2, 0.03), 0xe8b440)
    .add(sph(0.11, 10, 8), 0xfff0b8, [0, 0.02, 0.1])
    .add(cyl(0.085, 0.095, 1.0, 10), 0x2a1810, [0, 0.66, 0])
    .add(cyl(0.1, 0.1, 0.06, 10), 0xe8b440, [0, 0.3, 0]).add(cyl(0.1, 0.1, 0.06, 10), 0xe8b440, [0, 1.0, 0])
    .add(new THREE.TorusGeometry(0.16, 0.045, 8, 16), 0xe8b440, [0, 1.3, 0])
    .add(cone(0.12, 0.9, 8), 0xc81e1e, [0.0, 1.0, 0.0], [PI, 0, 0.35]);
  const jianHilt = inst(jianHiltPB.geometry("lit")!, vtoon(), 60);
  const jianGlow = inst(new THREE.CylinderGeometry(0.5, 0.5, 1, 16, 1, true).translate(0, 0.5, 0), add(0.5), 60);
  // ---------- REVISI v4: anak panah prajurit (batang kayu, mata baja, bulu merah) — panjang 1.6, ujung di +Z
  const arrowPB = new PB()
    .add(cyl(0.025, 0.025, 1.4, 6), 0x7a5230, [0, 0, -0.1], [PI / 2, 0, 0])
    .add(cone(0.06, 0.24, 4), 0xd8e0e8, [0, 0, 0.72], [PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) arrowPB.add(plate([[0, 0], [0.09, -0.05], [0.07, -0.3], [0, -0.26]], 0.01, 0), 0xc8302a, [0, 0, -0.62], [PI / 2, (i / 3) * TAU, 0]);
  const arrow = inst(arrowPB.geometry("lit")!, vtoon(), 80);
  const arrowTrail = inst(new THREE.ConeGeometry(0.08, 1, 6, 1, true).rotateX(-PI / 2).translate(0, 0, -0.5), add(0.5), 80);
  // ---------- REVISI v4: gelombang energi vertikal (bulan sabit berdiri) — White Tiger, Yan-Cut, Crossbow Form
  const waveShape = new THREE.Shape();
  waveShape.moveTo(-1, 0); waveShape.quadraticCurveTo(-0.9, 0.8, 0, 1); waveShape.quadraticCurveTo(0.9, 0.8, 1, 0);
  waveShape.quadraticCurveTo(0.6, 0.45, 0, 0.55); waveShape.quadraticCurveTo(-0.6, 0.45, -1, 0);
  const waveGeo = new THREE.ShapeGeometry(waveShape, 14);
  const wave = inst(waveGeo, add(0.75), 40);
  const waveCore = inst(waveGeo.clone().scale(0.7, 0.85, 1), add(0.95), 40);
  // ---------- REVISI v4: gelembung angin Tortoise Ripple (bola bening + cincin pusaran)
  const bubble = inst(new THREE.SphereGeometry(1, 18, 12), add(0.28), 12);
  const bubbleRing = inst(new THREE.TorusGeometry(1.05, 0.06, 6, 28), add(0.8), 24);

  // ---------- REVISI Qin Shi Huang (HD, ala Records of Ragnarok): tebasan "sword-qi" emas berbentuk bulan sabit 3D
  //            yang miring diagonal (bukan lengkung V terbalik), berlapis (cahaya luar · bilah emas · inti putih),
  //            ada bayangan gerak, retakan tanah bercahaya, dan percikan emas. Satu warna: EMAS–PUTIH.
  const qinArcGeo = (thick: number, segs = 28) => {
    const pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, ang = -1.35 + 2.7 * t, w = thick * Math.pow(Math.sin(Math.PI * t), 0.7);
      const back = -0.45 * (1 - Math.cos(ang));          // ujung sabit tertinggal di belakang → bentuk 3D melengkung
      for (const rr of [1 + w * 0.5, 1 - w * 0.5]) pos.push(Math.sin(ang) * rr, Math.cos(ang) * rr - 0.35, back);
      if (i < segs) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    return geo;
  };
  const qinGlow = inst(qinArcGeo(0.42), add(0.45), 48);
  const qinBlade = inst(qinArcGeo(0.2), add(0.9), 48);
  const qinCore = inst(qinArcGeo(0.07), add(1), 48);
  const qinScar = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, -0.5), add(0.7), 24);
  const qinSpark = inst(new THREE.OctahedronGeometry(0.12, 0), add(1), 160);
  const QIN_GOLD = 0xffc23a, QIN_PALE = 0xffe7a0, QIN_WHITE = 0xfffbef;
  /** Gambar satu tebasan Qin di titik (x,z) menghadap yaw. w = setengah lebar, h = tinggi, k = kekuatan cahaya. */
  const qinSlash = (x: number, z: number, yaw: number, w: number, h: number, k: number, roll: number, time: number, seed: number, trail: number) => {
    if (qinBlade.count >= 46) return;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    // bayangan gerak (afterimage) di belakang
    for (let a = 2; a >= 1; a--) {
      const off = a * 0.9 * trail;
      o.position.set(x - fx * off, h * 0.07, z - fz * off); o.rotation.set(0, yaw, roll, "YXZ"); o.scale.set(w, h * 0.5, w);
      put(qinGlow, QIN_GOLD, k * (0.35 - a * 0.1));
    }
    o.position.set(x, h * 0.07, z); o.rotation.set(0, yaw, roll, "YXZ");
    o.scale.set(w * 1.08, h * 0.54, w); put(qinGlow, QIN_GOLD, k * 0.8);
    o.scale.set(w, h * 0.5, w); put(qinBlade, QIN_PALE, k);
    o.scale.set(w * 0.98, h * 0.49, w); put(qinCore, QIN_WHITE, k);
    o.rotation.order = "XYZ";
    // percikan emas di sepanjang tepi bilah
    for (let i = 0; i < 6 && qinSpark.count < 158; i++) {
      const hh = hash(i + seed), ff = (time * 2.2 + hh) % 1, ang = -1.2 + 2.4 * hh;
      const lx = Math.sin(ang) * w * (1 + ff * 0.4), ly = (Math.cos(ang) - 0.35) * h * 0.5 * (1 + ff * 0.3);
      const cr = Math.cos(roll), sr = Math.sin(roll), rx = lx * cr - ly * sr, ry = lx * sr + ly * cr;
      o.position.set(x + fz * rx - fx * ff * 1.5, h * 0.07 + ry, z - fx * rx - fz * ff * 1.5);
      o.rotation.set(time * 9 + i, time * 7, 0); o.scale.setScalar((1 - ff) * (0.8 + w * 0.15));
      put(qinSpark, i % 2 ? QIN_WHITE : QIN_GOLD, k * (1 - ff));
    }
  };

  // =====================================================================================================
  // REVISI v5 — MODEL SENJATA HD (vertex color asli + cel-shading) untuk Qin (Goujian) & Cyrus (akinakes, sagaris, tombak matahari)
  // =====================================================================================================
  // ---------- PEDANG GOUJIAN (perunggu-emas, pola belah ketupat hitam, pelindung bertatah pirus, rumbai merah). Ujung di y=0.
  const GJ = 6;
  const gjPB = new PB()
    .add(plate([[-0.36, 0], [0.36, 0], [0.32, -GJ * 0.3], [0.25, -GJ * 0.56], [0.31, -GJ * 0.8], [0, -GJ], [-0.31, -GJ * 0.8], [-0.25, -GJ * 0.56], [-0.32, -GJ * 0.3]], 0.1, 0.03), 0xe0aa40)
    .add(plate([[-0.05, -0.15], [0.05, -0.15], [0.04, -GJ * 0.9], [0, -GJ * 0.97], [-0.04, -GJ * 0.9]], 0.14, 0.01), 0xfff0c0);
  for (let i = 0; i < 8; i++) for (const sx of [-0.15, 0.15]) gjPB.add(plate([[0, 0.1], [0.08, 0], [0, -0.1], [-0.08, 0]], 0.125, 0), 0x2a1a10, [sx, -0.45 - i * 0.6, 0]);
  gjPB
    .add(plate([[-0.75, 0.0], [-0.42, -0.22], [0, -0.3], [0.42, -0.22], [0.75, 0.0], [0.55, 0.22], [0, 0.16], [-0.55, 0.22]], 0.32, 0.04), 0xc8922e, [0, 0.05, 0])
    .add(sph(0.12, 10, 8), 0x2fc6b0, [0, 0, 0.17]).add(sph(0.12, 10, 8), 0x2fc6b0, [0, 0, -0.17])
    .add(sph(0.08, 8, 6), 0x2fc6b0, [0.45, 0.02, 0.15]).add(sph(0.08, 8, 6), 0x2fc6b0, [-0.45, 0.02, 0.15])
    .add(cyl(0.1, 0.11, 1.15, 10), 0x2a1410, [0, 0.8, 0]);
  for (let i = 0; i < 5; i++) gjPB.add(cyl(0.12, 0.12, 0.05, 10), 0xe8b440, [0, 0.32 + i * 0.24, 0]);
  gjPB.add(cyl(0.3, 0.3, 0.09, 16), 0xe8b440, [0, 1.45, 0], [PI / 2, 0, 0]).add(cyl(0.18, 0.18, 0.11, 12), 0x2fc6b0, [0, 1.45, 0], [PI / 2, 0, 0])
    .add(cone(0.14, 1.1, 8), 0xc81e1e, [0.1, 1.05, 0.05], [PI, 0, 0.3]).add(cone(0.1, 0.9, 8), 0xa01414, [-0.08, 1.15, -0.04], [PI, 0, -0.25]);
  const gjGeo = gjPB.geometry("lit")!.translate(0, GJ, 0);
  const goujian = inst(gjGeo, vtoon(), 24);
  const gjAura = inst(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), add(0.6), 48);
  const glyph = (() => {      // segel kaisar: cincin ganda + 8 tanda + bunga awan 8 kelopak (REVISI: bintang dihapus), datar di lantai
    const gs: THREE.BufferGeometry[] = [];
    gs.push(new THREE.RingGeometry(0.92, 1, 64), new THREE.RingGeometry(0.7, 0.74, 64));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; gs.push(new THREE.PlaneGeometry(0.05, 0.2).rotateZ(-a).translate(Math.sin(a) * 0.82, Math.cos(a) * 0.82, 0)); }
    // REVISI (tanpa bintang): lambang ANGIN/Kaisar — 8 kelopak awan melengkung + cakram giok di tengah
    const st = new THREE.Shape(); for (let i = 0; i <= 96; i++) { const a = (i / 96) * TAU, r = 0.42 + Math.abs(Math.sin(a * 4)) * 0.16; if (i) st.lineTo(Math.sin(a) * r, Math.cos(a) * r); else st.moveTo(Math.sin(a) * r, Math.cos(a) * r); }
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.34, 0, TAU, true); st.holes.push(hole);
    const sg = new THREE.ShapeGeometry(st); const inner = new THREE.RingGeometry(0.12, 0.26, 32);
    gs.push(sg, inner);
    const all = gs.map((g) => g.index ? g.toNonIndexed() : g);
    let n = 0; for (const g of all) n += g.getAttribute("position").count;
    const P = new Float32Array(n * 3); let o2 = 0; for (const g of all) { P.set(g.getAttribute("position").array as Float32Array, o2 * 3); o2 += g.getAttribute("position").count; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(P, 3)); geo.rotateX(-PI / 2);
    return geo;
  })();
  const sigilMesh = inst(glyph, add(0.85), 32);
  const crack = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5), add(0.8), 200);
  const pillar = inst(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0), add(0.45), 32);
  const ember = inst(new THREE.OctahedronGeometry(0.1, 0), add(1), 300);
  // ---------- AKINAKES (pedang pendek Persia: bilah daun, pelindung bentuk hati, pommel dua singa) — bilah sepanjang +Z
  const akPB = new PB()
    .add(plate([[-0.22, 0], [0.22, 0], [0.3, 1.2], [0.26, 2.4], [0, 3.3], [-0.26, 2.4], [-0.3, 1.2]], 0.08, 0.025), 0xfff2d0)
    .add(plate([[-0.04, 0.1], [0.04, 0.1], [0.03, 2.9], [-0.03, 2.9]], 0.11, 0.0), 0xffb030)
    .add(plate([[-0.45, 0.1], [0, -0.25], [0.45, 0.1], [0.3, 0.2], [0, 0.0], [-0.3, 0.2]], 0.22, 0.03), 0xe8b440)
    .add(cyl(0.08, 0.09, 0.7, 8), 0x3a2010, [0, -0.6, 0])
    .add(plate([[-0.35, 0], [-0.12, 0.12], [0, 0.05], [0.12, 0.12], [0.35, 0], [0.18, -0.1], [-0.18, -0.1]], 0.2, 0.03), 0xe8b440, [0, -1.0, 0])
    .add(sph(0.09, 8, 6), 0x2a58c8, [0, -0.15, 0.12]);
  const akGeo = akPB.geometry("lit")!.rotateX(PI / 2);
  const akinakes = inst(akGeo, vtoon(), 24);
  const fanTrail = inst(new THREE.RingGeometry(0.15, 1, 40, 1, -PI / 2 - 1.1, 2.2).rotateX(-PI / 2), add(0.6), 24);
  // ---------- SAGARIS (kapak perang Skithia-Persia: kepala bulan sabit + paku belakang, gagang berbalut emas). Kepala di +Y.
  const sgPB = new PB()
    .add(cyl(0.11, 0.13, 4.4, 10), 0x4a2c16, [0, 2.2, 0]);
  for (let i = 0; i < 6; i++) sgPB.add(cyl(0.15, 0.15, 0.08, 10), 0xe8b440, [0, 0.4 + i * 0.75, 0]);
  sgPB.add(plate([[0, -0.35], [0.7, -0.75], [1.25, -0.55], [1.45, 0], [1.25, 0.55], [0.7, 0.75], [0, 0.35]], 0.16, 0.04), 0xd8dce2, [0.12, 4.0, 0])
    .add(plate([[0.95, -0.6], [1.3, -0.5], [1.48, 0], [1.3, 0.5], [0.95, 0.6], [1.2, 0]], 0.18, 0.0), 0xfff4e0, [0.12, 4.0, 0])
    .add(cone(0.16, 0.95, 6), 0xd8dce2, [-0.55, 4.0, 0], [0, 0, PI / 2])
    .add(box(0.4, 0.75, 0.3), 0xe8b440, [0, 4.0, 0]).add(sph(0.12, 8, 6), 0x2a58c8, [0, 4.0, 0.17])
    .add(cone(0.2, 0.6, 8), 0xe8b440, [0, 4.6, 0]);
  // ---------- TOMBAK MATAHARI (tombak Abadi: mata lebar, bola penyeimbang emas, rumbai biru) — ujung di +Z
  const ssPB = new PB()
    .add(cyl(0.06, 0.07, 4.6, 8), 0x6a4020, [0, -2.0, 0])
    .add(plate([[-0.22, 0], [0.22, 0], [0.16, 0.9], [0, 1.5], [-0.16, 0.9]], 0.07, 0.02), 0xfff4d8, [0, 0.2, 0])
    .add(cyl(0.11, 0.08, 0.3, 8), 0xe8b440, [0, 0.1, 0])
    .add(sph(0.2, 10, 8), 0xe8b440, [0, -4.3, 0])
    .add(cone(0.12, 0.6, 8), 0x2a58c8, [0, -0.15, 0], [PI, 0, 0]);
  const sunSpear = inst(ssPB.geometry("lit")!.rotateX(PI / 2), vtoon(), 40);
  // ---------- CAKRAM MATAHARI bergerigi (simbol Faravahar-surya), bergulir tegak di lantai
  const discPB = new PB().add(new THREE.TorusGeometry(1, 0.1, 8, 40), 0xffd060).add(cyl(0.55, 0.55, 0.12, 24), 0xffe8a0, [0, 0, 0], [PI / 2, 0, 0]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; discPB.add(plate([[-0.14, 0], [0.14, 0], [0, 0.5]], 0.08, 0.0), 0xffa020, [Math.sin(a) * 1.05, Math.cos(a) * 1.05, 0], [0, 0, -a]); }
  const sunDisc = inst(discPB.geometry("lit")!, vtoon(), 24);
  const discGlow = inst(new THREE.CircleGeometry(1, 32), add(0.5), 24);
  const SUN = 0xff9a2a, SUN_HOT = 0xffe0a0;


  // =====================================================================================================
  // REVISI v6 — CYRUS THE GREAT: model skill baru (kereta perang bersabit, Lamassu, Silinder Koresh, pilar Persepolis,
  // kapak sagaris ayun, sinar Mata Persepolis) + API REALISTIS untuk Dekret Empat Penjuru.
  // =====================================================================================================
  const fire = createFlamePool(900); root.add(fire.mesh);  // REVISI v8: lebih banyak lidah api asli (1 draw call)
  // ---------- SAGARIS ayun (bilah menghadap arah ayunan): pivot di gagang bawah, kepala di +Y·4 → diputar sumbu X
  const sagChop = inst(sgPB.geometry("lit")!.rotateY(-PI / 2), vtoon(), 12);
  const chopTrail = inst(new THREE.RingGeometry(0.7, 1.08, 28, 1, 0, 1.5).rotateY(-PI / 2), add(0.7), 24);
  // ---------- KERETA PERANG BERSABIT (maju ke +Z): bak kayu berlapis emas, 2 kuda, sabit di poros roda
  const WOOD = 0x6a3c1c, BRONZE = 0xc8922e, HORSE = 0x8a5a32, MANE = 0x2a1a10;
  const chPB = new PB()
    .add(box(1.7, 0.85, 1.5), WOOD, [0, 1.15, 0]).add(box(1.8, 0.12, 1.6), BRONZE, [0, 1.62, 0])
    .add(box(1.75, 0.5, 0.1), 0x1d3f8f, [0, 1.2, 0.76]).add(box(1.0, 0.3, 0.12), BRONZE, [0, 1.25, 0.82])
    .add(cyl(0.07, 0.07, 2.4, 6), WOOD, [0, 0.85, 0], [0, 0, PI / 2])
    .add(cyl(0.06, 0.06, 2.6, 6), WOOD, [0, 1.0, 1.9], [PI / 2 - 0.08, 0, 0])
    .add(box(1.6, 0.08, 0.1), WOOD, [0, 1.55, 3.0]);
  for (const sx of [-1, 1]) {
    chPB.add(plate([[0, -0.12], [1.3, -0.25], [2.1, 0], [1.3, 0.1], [0, 0.12]], 0.05, 0.01), 0xe8eef4, [sx * 1.2, 0.85, 0], [PI / 2, sx < 0 ? PI : 0, 0]);
    const hx = sx * 0.5, hz = 3.4;
    chPB.add(box(0.55, 0.65, 1.7), HORSE, [hx, 1.45, hz]).add(box(0.32, 0.75, 0.4), HORSE, [hx, 1.95, hz + 0.85], [-0.6, 0, 0])
      .add(box(0.28, 0.3, 0.62), HORSE, [hx, 2.35, hz + 1.25], [0.35, 0, 0]).add(box(0.08, 0.5, 0.5), MANE, [hx, 2.1, hz + 0.7], [-0.6, 0, 0])
      .add(box(0.5, 0.2, 0.4), 0x1d3f8f, [hx, 1.82, hz]).add(cone(0.08, 0.6, 5), MANE, [hx, 1.45, hz - 0.95], [-2.4, 0, 0]);
    for (const lz of [-0.6, 0.6]) for (const lx of [-0.17, 0.17]) chPB.add(cyl(0.07, 0.06, 1.15, 5), HORSE, [hx + lx, 0.58, hz + lz]);
  }
  const chariot = inst(chPB.geometry("lit")!, vtoon(), 8);
  const whPB = new PB().add(new THREE.TorusGeometry(0.78, 0.08, 6, 24).rotateY(PI / 2), BRONZE).add(cyl(0.16, 0.16, 0.3, 8), BRONZE, [0, 0, 0], [0, 0, PI / 2]);
  for (let i = 0; i < 8; i++) whPB.add(cyl(0.035, 0.035, 0.78, 4), WOOD, [0, Math.cos((i / 8) * TAU) * 0.39, Math.sin((i / 8) * TAU) * 0.39], [(i / 8) * TAU, 0, 0]);
  const chWheel = inst(whPB.geometry("lit")!, vtoon(), 16);
  // ---------- LAMASSU (banteng bersayap berkepala manusia) — penjaga gerbang Persepolis, maju ke +Z
  const STONE = 0xe8d8b0, LGOLD = 0xe8b440, BEARD = 0x3a3050;
  const lmPB = new PB()
    .add(box(1.4, 1.5, 2.8), STONE, [0, 1.95, 0]).add(box(1.5, 1.2, 0.9), STONE, [0, 2.1, 1.3])
    .add(box(0.85, 0.95, 0.85), STONE, [0, 3.15, 1.75]).add(box(0.9, 0.9, 0.5), BEARD, [0, 2.6, 2.05])
    .add(cyl(0.48, 0.42, 0.75, 10), LGOLD, [0, 3.95, 1.7]).add(cyl(0.52, 0.52, 0.1, 10), 0xfff0b8, [0, 3.62, 1.7])
    .add(box(0.86, 0.12, 0.1), 0x1d3f8f, [0, 3.25, 2.18]).add(cone(0.12, 0.9, 5), STONE, [0, 1.9, -1.7], [-2.2, 0, 0]);
  for (const lz of [-1.05, 1.05]) for (const lx of [-0.45, 0.45]) lmPB.add(cyl(0.22, 0.18, 1.35, 6), STONE, [lx, 0.68, lz]).add(box(0.32, 0.18, 0.4), LGOLD, [lx, 0.08, lz + 0.05]);
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++)
    lmPB.add(plate([[0, 0], [0.5, 0.25 + k * 0.05], [2.9 - k * 0.45, 1.4 - k * 0.15], [2.6 - k * 0.45, 0.9 - k * 0.15], [0.3, -0.15]], 0.08, 0.01), k % 2 ? 0xfff0b8 : LGOLD, [sx * 0.72, 2.55 - k * 0.22, 0.9 - k * 0.15], [sx * 0.12, PI / 2, 0]);
  const lamassu = inst(lmPB.geometry("lit")!, vtoon(), 8);
  // ---------- SILINDER KORESH (tabung tanah liat beraksara paku), sumbu X — menggelinding ke +Z
  const cyPB = new PB().add(cyl(1, 1, 1, 22), 0xc89a62, [0, 0, 0], [0, 0, PI / 2]).add(cyl(0.96, 0.96, 1.02, 22), 0xb07f4a, [0, 0, 0], [0, 0, PI / 2]);
  for (let i = 0; i < 4; i++) cyPB.add(new THREE.TorusGeometry(1.01, 0.025, 4, 32).rotateY(PI / 2), LGOLD, [-0.36 + i * 0.24, 0, 0]);
  for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU * 3, x = -0.44 + (i % 10) * 0.1; cyPB.add(box(0.05, 0.03, 0.12), 0x5a3a20, [x, Math.cos(a) * 1.0, Math.sin(a) * 1.0], [a, 0, 0]); }
  const clayCyl = inst(cyPB.geometry("lit")!, vtoon(), 8);
  // ---------- PILAR APADANA PERSEPOLIS (tinggi 10, alas di y=0): umpak lonceng, batang beralur, kapital banteng kembar
  const coPB = new PB().add(cyl(0.95, 1.15, 0.7, 14), STONE, [0, 0.35, 0]).add(cyl(0.62, 0.68, 7.6, 16), 0xf0e2c0, [0, 4.4, 0]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; coPB.add(box(0.08, 7.4, 0.08), 0xc8b490, [Math.cos(a) * 0.64, 4.4, Math.sin(a) * 0.64]); }
  coPB.add(cyl(0.85, 0.62, 0.6, 14), LGOLD, [0, 8.5, 0]).add(box(3.2, 0.9, 0.9), STONE, [0, 9.3, 0]);
  for (const sx of [-1, 1]) coPB.add(box(0.7, 0.8, 1.1), STONE, [sx * 1.6, 9.4, 0.25]).add(cone(0.12, 0.5, 5), LGOLD, [sx * 1.7, 10.0, 0.4], [0.4, 0, sx * 0.5]);
  const column = inst(coPB.geometry("lit")!, vtoon(), 10);
  const SAND = 0xe8c890;

  const flash = (b: BFx) => clamp01((b.t - b.d) / Math.max(0.0001, b.dur - b.d));
  /** REVISI v8: warna api asli → pakai lidah api shader (bukan tabung silinder). */
  const isFire = (c: number) => c === 4 || c === 7;
  /** Pilar api alami: lidah api bertumpuk yang bergoyang + bara beterbangan. h = tinggi, r = jari-jari dasar. */
  const fireColumn = (x: number, z: number, r: number, h: number, k: number, seed: number, time: number) => {
    if (k <= 0.01 || h <= 0.05) return;
    // dasar: cincin lidah api lebar
    const nb = 7 + Math.min(6, Math.round(r * 1.5));
    for (let i = 0; i < nb; i++) {
      const a = (i / nb) * TAU + seed, rr = r * (0.35 + hash(i + seed) * 0.55);
      fire.put(x + Math.cos(a) * rr, -0.05, z + Math.sin(a) * rr, r * 0.9, h * (0.28 + hash(i * 2.3 + seed) * 0.22), k * 0.75);
    }
    // batang: lidah api bertingkat, menyempit ke atas dan meliuk
    const lv = 6;
    for (let j = 0; j < lv; j++) {
      const f = j / lv, sway = Math.sin(time * 5 + j * 1.3 + seed) * r * 0.18 * f;
      const w = r * (1.25 - f * 0.75), yy = h * f * 0.78;
      fire.put(x + sway, yy, z + Math.cos(time * 4 + j + seed) * r * 0.12 * f, w, h * (0.42 - f * 0.12), k * (0.95 - f * 0.35));
      fire.put(x - sway * 0.6, yy + h * 0.05, z, w * 0.55, h * 0.3, k * 0.9, 0xfff2c8);   // inti panas putih-kuning
    }
    // bara terbang
    for (let i = 0; i < 6; i++) {
      const ff = (time * 0.9 + hash(i * 3.7 + seed)) % 1, a = i * 2.4 + seed;
      fire.put(x + Math.cos(a) * r * 0.6 * ff, h * (0.6 + ff * 0.7), z + Math.sin(a) * r * 0.6 * ff, 0.35 * (1 - ff), 0.7 * (1 - ff), k * (1 - ff));
    }
  };

  return {
    root,
    update(g: Game, time: number) {
      for (const m of pools) m.count = 0;
      for (const s of scythes) s.g.visible = false;
      for (const c of columns) c.visible = false;
      let nSc = 0, nCol = 0;
      fire.begin();
      for (let bi = 0; bi < g.bfx.length; bi++) {
        const b = g.bfx[bi]!;
        const c = COL[b.c] ?? 0xffffff, hot = HOT[b.c] ?? 0xffffff;
        const seed = bi * 7.13 + b.x * 0.37 + b.z * 0.51;
        if (b.k === BFX.BOULDER) {
          if (boulder.count >= 24) continue;
          const u = flash(b);
          o.position.set(b.x + (b.x2 - b.x) * u, b.y + (0.8 - b.y) * u + Math.sin(u * PI) * b.y2, b.z + (b.z2 - b.z) * u);
          o.rotation.set(time * 6 + seed, time * 4, seed);
          o.scale.setScalar(b.r * (b.c === 0 ? 1 : 0.9));
          put(boulder, b.c === 0 ? 0xcfefff : 0x3a2c2a);
          o.scale.setScalar(b.r * 1.05);
          put(boulderGlow, c, 0.6);
        } else if (b.k === BFX.METEOR) {
          if (b.t < b.d || core.count >= 48) continue;
          const u = flash(b);
          v.set(b.x2 - b.x, -b.y, b.z2 - b.z).normalize();
          o.position.set(b.x + (b.x2 - b.x) * u, b.y * (1 - u) + 0.3, b.z + (b.z2 - b.z) * u);
          o.quaternion.setFromUnitVectors(UP, v);
          o.scale.setScalar(b.r);
          if (b.c === 0) put(icicle, 0xd8f6ff);
          else { o.rotation.set(time * 3 + seed, time * 2, 0); put(rock, b.c === 3 ? 0x2a1840 : 0x3a1a10); }
          o.scale.setScalar(b.r * (b.c === 0 ? 0.7 : 1.25));
          put(core, b.c === 0 ? c : hot, 0.9);
          o.quaternion.setFromUnitVectors(UP, v);
          o.scale.set(b.r * 1.1, 7 + b.r * 3, b.r * 1.1);
          put(trail, c, isFire(b.c) ? 0.45 : 0.85);
          o.quaternion.identity();
          if (isFire(b.c)) {
            // REVISI v8: meteor diselimuti api asli + ekor lidah api
            const mx = o.position.x, my = o.position.y, mz = o.position.z;
            for (let i = 0; i < 5; i++) {
              const back = i * 0.9 * b.r;
              fire.put(mx - v.x * back, my - v.y * back - b.r * 0.9, mz - v.z * back, b.r * (2.4 - i * 0.35), b.r * (3.2 - i * 0.4), 1 - i * 0.16);
            }
            if (u > 0.97) fireColumn(b.x2, b.z2, b.r * 1.6, b.r * 4, 1, seed, time);
          }
        } else if (b.k === BFX.FLAME) {
          if (b.t < b.d) continue;
          const u = flash(b), fade = Math.min(1, (b.t - b.d) * 6) * Math.min(1, (1 - u) * 4);
          const sy = Math.sin(b.yaw), cy = Math.cos(b.yaw), px = cy, pz = -sy;
          if (isFire(b.c)) {
            // REVISI v8: napas api asli — lidah api billboard yang membesar sepanjang semburan
            for (let i = 0; i < 26; i++) {
              const h = hash(i + seed), f = (time * 1.7 + i / 26 + h * 0.3) % 1;
              const dist = f * b.r, side = (hash(i * 3.1 + seed) - 0.5) * 2 * (0.3 + f * 0.4) * dist * 0.6;
              const yy = b.y + (0.2 - b.y) * Math.min(1, f * 1.3);
              const w = 0.8 + f * 3.2;
              fire.put(b.x + sy * dist + px * side, yy - w * 0.35, b.z + cy * dist + pz * side, w, w * 1.5, fade * (1.05 - f * 0.5), f < 0.2 ? 0xfff0c0 : 0xffffff);
            }
            continue;
          }
          for (let i = 0; i < FLAME_N; i++) {
            if (flame.count >= 16 * FLAME_N) break;
            const h = hash(i + seed), f = (time * 1.9 + i / FLAME_N + h * 0.3) % 1;
            const dist = f * b.r, side = (hash(i * 3.1 + seed) - 0.5) * 2 * (0.3 + f * 0.35) * dist * 0.75;
            const yy = b.y + (1.1 - b.y) * Math.min(1, f * 1.4) + Math.sin(time * 9 + i) * 0.25 * f;
            o.position.set(b.x + sy * dist + px * side, yy, b.z + cy * dist + pz * side);
            o.rotation.set(time * 4 + i, i, time * 3);
            o.scale.setScalar((0.35 + f * 1.7) * (b.c === 0 ? 0.85 : 1));
            col.set(f < 0.25 ? hot : c);
            put(flame, col, fade * (1 - f * 0.55));
          }
        } else if (b.k === BFX.HAND) {
          if (hand.count >= 32) continue;
          const hit = b.dur - 0.75, rise = clamp01((b.t - (hit - 0.32)) / 0.3), sink = clamp01((b.t - hit - 0.35) / 0.4);
          const y = -3.2 * b.r * (1 - rise) - 3.2 * b.r * sink;
          o.position.set(b.x, 0.06, b.z); o.rotation.set(0, 0, 0);
          o.scale.setScalar(b.r * (0.4 + Math.min(1, b.t / Math.max(0.2, hit)) * 0.9));
          put(handDisc, c, b.t < hit ? 0.5 + Math.sin(time * 18) * 0.25 : (1 - sink));
          if (rise > 0 && sink < 1) {
            const grab = clamp01((b.t - hit) / 0.25);
            o.position.set(b.x, y, b.z);
            o.rotation.set(-0.15 + grab * 0.55, b.yaw, Math.sin(time * 7 + seed) * 0.08);
            o.scale.setScalar(b.r * 1.3);
            put(hand, 0xffffff);
          }
        } else if (b.k === BFX.WISP) {
          if (wispHead.count >= 48) continue;
          const pre = b.t < b.d, u = pre ? 0 : flash(b);
          const len = Math.hypot(b.x2 - b.x, b.z2 - b.z) || 1, dx = (b.x2 - b.x) / len, dz = (b.z2 - b.z) / len;
          const wob = Math.sin(u * 9 + seed) * 0.6 * u;
          o.position.set(b.x + (b.x2 - b.x) * u + dz * wob, b.y + Math.sin(time * 6 + seed) * 0.2 + (pre ? 0.4 * Math.min(1, b.t * 2) : 0), b.z + (b.z2 - b.z) * u - dx * wob);
          o.rotation.set(0, Math.atan2(dx, dz), 0);
          const sc = pre ? 0.6 + Math.min(1, b.t) * 0.5 : 1.2 * (1 - u * 0.4);
          o.scale.setScalar(sc);
          put(wispHead, c, 1 - u * 0.6);
          if (!pre) { o.scale.set(sc, sc, sc * (0.6 + Math.min(1, (b.t - b.d) * 4))); put(wispTail, c, 0.8 * (1 - u)); }
          const base = tmp.copy(o.position);
          for (const s of [-1, 1]) {
            o.position.set(base.x + dz * 0.2 * s * sc + dx * 0.45 * sc, base.y + 0.08, base.z - dx * 0.2 * s * sc + dz * 0.45 * sc);
            o.scale.setScalar(sc);
            put(wispEye, 0x0a1430);
          }
        } else if (b.k === BFX.SCYTHE) {
          if (b.t < b.d - 0.25 || nSc >= scythes.length) continue;
          const s = scythes[nSc++]!;
          const u = clamp01((b.t - b.d) / Math.max(0.1, b.dur - b.d)), ease = 1 - (1 - u) * (1 - u);
          const ang = b.yaw - PI / 2 + ease * TAU * 1.05;
          s.g.visible = true;
          s.g.position.set(b.x, b.y, b.z);
          s.g.rotation.set(0, ang, 0);
          const R = b.r;
          s.blade.position.set(0, 0, 0); s.blade.rotation.set(-PI / 2, 0, 0);
          s.blade.scale.set(R / 3.2, R / 3.2 * 0.9, 1);
          s.bladeDark.position.set(R * 0.08, 0.01, 0); s.bladeDark.rotation.set(-PI / 2, 0, 0); s.bladeDark.scale.set(R / 3.2 * 0.82, R / 3.2 * 0.5, 1);
          s.shaft.visible = false;
          (s.blade.material as THREE.MeshBasicMaterial).color.set(c);
          const a = b.t < b.d ? clamp01((b.t - b.d + 0.25) * 4) : 1 - Math.max(0, u - 0.75) * 4;
          (s.blade.material as THREE.MeshBasicMaterial).opacity = 0.95 * a;
          (s.bladeDark.material as THREE.MeshBasicMaterial).opacity = 0.8 * a;
          s.arc.scale.setScalar(R);
          s.arc.rotation.set(0, -0.15, 0);
          s.arc.position.y = -b.y + 0.12;
          (s.arc.material as THREE.MeshBasicMaterial).color.set(c);
          (s.arc.material as THREE.MeshBasicMaterial).opacity = b.t < b.d ? 0 : 0.55 * a;
        } else if (b.k === BFX.BLIZZARD) {
          const u = b.t / b.dur, fade = Math.min(1, b.t * 4) * Math.min(1, (1 - u) * 4);
          const inward = b.c === 3;
          for (let i = 0; i < FLAKES; i++) {
            if (flake.count >= 12 * FLAKES) break;
            const h = hash(i + seed), h2 = hash(i * 1.7 + seed);
            const ph = (time * (inward ? 0.9 : 0.55) + h) % 1;
            const rad = b.r * (inward ? 1 - ph : 0.25 + h2 * 0.8);
            const a = time * (inward ? 5 : 3.2) * (1 + h * 0.5) + i * 2.399;
            o.position.set(b.x + Math.cos(a) * rad, inward ? 0.4 + h2 * 3 * (1 - ph) : ph * 6, b.z + Math.sin(a) * rad);
            o.rotation.set(a, time * 3 + i, 0);
            o.scale.setScalar(inward ? 1.4 : 1 + h * 1.4);
            put(flake, i % 3 === 0 ? 0xffffff : c, fade);
          }
          if (nCol < columns.length) {
            const m = columns[nCol++]!;
            m.visible = true;
            m.position.set(b.x, 3, b.z);
            m.scale.set(b.r * (inward ? 1 - u * 0.5 : 0.9), 6, b.r * (inward ? 1 - u * 0.5 : 0.9));
            m.rotation.y = time * 2;
            const mm = m.material as THREE.MeshBasicMaterial;
            mm.color.set(c); mm.opacity = 0.2 * fade;
          }
        } else if (b.k === BFX.SPIKE) {
          if (b.t < b.d - 0.6 || spike.count >= 240) continue;
          o.position.set(b.x, 0.07, b.z); o.rotation.set(0, 0, 0);
          if (b.t < b.d) { o.scale.setScalar(b.r * 0.9 * clamp01((b.t - b.d + 0.6) / 0.6)); put(spikeGlow, b.c === 3 ? 0x8a3cff : COL[b.c] ?? 0xffffff, 0.8); continue; }
          const k = b.t - b.d, up = Math.min(1, k / 0.12), sink = clamp01((b.t - (b.dur - 0.3)) / 0.3);
          const over = up < 1 ? up : 1 + Math.sin(Math.min(1, (k - 0.12) / 0.2) * PI) * 0.12;
          o.position.set(b.x, -2.4 * b.r * (1 - up) - 2.6 * b.r * sink, b.z);
          o.rotation.set(Math.cos(b.yaw) * 0.22, b.yaw + seed, -Math.sin(b.yaw) * 0.22);
          o.scale.set(b.r * 0.9, b.r * over, b.r * 0.9);
          put(spike, b.c === 0 ? 0xbfeeff : b.c === 3 ? 0xe2d6c4 : 0xffffff);
          o.position.set(b.x, 0.08, b.z); o.rotation.set(0, 0, 0); o.scale.setScalar(b.r * 1.3);
          put(spikeGlow, c, 0.6 * (1 - sink));
        } else if (b.k === BFX.SWORD) {
          if (sword.count >= 40) continue;
          // tanda di tanah sejak awal; pedang muncul dari langit 0.45 dtk sebelum menghantam
          const fallT = 0.45, k0 = (b.t - (b.d - fallT)) / fallT, sink = clamp01((b.t - (b.dur - 0.35)) / 0.35);
          o.position.set(b.x, 0.08, b.z); o.rotation.set(0, 0, 0);
          o.scale.setScalar(b.r * (b.t < b.d ? 0.5 + 0.5 * clamp01(b.t / Math.max(0.1, b.d)) : 1.15));
          put(swordMark, c, (b.t < b.d ? 0.5 + Math.sin(time * 16) * 0.3 : 1 - sink));
          if (k0 > 0) {
            const u = clamp01(k0), sc = b.r * 0.5, y = 5.6 * sc * 0.8 + (1 - u * u) * 22 - sink * 6 * sc;
            o.position.set(b.x, y, b.z); o.rotation.set(0, b.yaw, 0); o.scale.setScalar(sc);
            put(sword, 0xffffff);
            if (u < 1) { o.position.set(b.x, y, b.z); o.rotation.set(0, 0, 0); o.scale.set(0.7 * b.r * 0.5, 12, 0.7 * b.r * 0.5); put(swordGlow, hot, 0.6); }
          }
        } else if (b.k === BFX.SPEAR) {
          if (spear.count >= 40 || b.t < b.d - 0.4) continue;
          const u = clamp01((b.t - (b.d - 0.4)) / 0.4), stuck = b.t >= b.d, sink = clamp01((b.t - (b.dur - 0.3)) / 0.3);
          v.set(b.x2 - b.x, -b.y, b.z2 - b.z).normalize();
          o.position.set(b.x + (b.x2 - b.x) * u, b.y * (1 - u) + (stuck ? 1.2 : 0) - sink * 3, b.z + (b.z2 - b.z) * u);
          o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v);
          o.scale.setScalar(b.r);
          put(spear, 0xffffff);
          if (!stuck) { o.scale.set(b.r, b.r, 6); put(spearTrail, hot, 0.8); }
          o.quaternion.identity();
        } else if (b.k === BFX.WHEEL) {
          if (wheelRing.count >= 12) continue;
          const u = clamp01(b.t / b.dur), grow = Math.min(1, b.t * 2.5), fade = Math.min(1, (1 - u) * 5);
          const spin = time * (b.t < b.d ? 2 : 7) + seed;
          for (let ri = 0; ri < 2; ri++) { o.position.set(b.x, 0.6 + ri * 0.35, b.z); o.rotation.set(0, 0, 0); o.scale.setScalar(b.r * grow * (ri ? 0.55 : 1)); put(wheelRing, ri ? hot : c, fade); }
          for (let i = 0; i < 10; i++) {
            const a = spin + (i * TAU) / 10, R = b.r * grow * 0.8;
            o.position.set(b.x + Math.cos(a) * R, 0.8, b.z + Math.sin(a) * R);
            o.rotation.set(0, -a - PI / 2, 0); o.scale.setScalar(Math.max(0.6, b.r * 0.22) * fade);
            put(wheelBlade, 0xffffff);
          }
        } else if (b.k === BFX.FEATHER) {
          if (b.t < b.d) continue;
          const u = flash(b), fade = Math.min(1, (1 - u) * 6);
          for (let i = 0; i < 7; i++) {
            if (feather.count >= 160) break;
            const sp = (i - 3) * 0.06, dist = u * b.r, a = b.yaw + sp;
            o.position.set(b.x + Math.sin(a) * dist, b.y + Math.sin(i * 1.7) * 0.3, b.z + Math.cos(a) * dist);
            o.rotation.set(0, a, Math.sin(time * 9 + i) * 0.3); o.scale.setScalar(1.6);
            put(feather, 0xffffff);
            o.scale.setScalar(0.8 * fade); put(featherGlow, c, fade);
          }
        } else if (b.k === BFX.GEYSER) {
          if (geyser.count >= 48) continue;
          o.position.set(b.x, 0.08, b.z); o.rotation.set(0, 0, 0);
          if (b.t < b.d) { o.scale.setScalar(b.r * clamp01(b.t / Math.max(0.1, b.d)) * 0.6); put(swordMark, c, 0.5 + Math.sin(time * 18) * 0.3); continue; }
          const k = b.t - b.d, u = flash(b), h = Math.min(1, k / 0.15) * (1 - u * u) * 9 * b.r / 2.5;
          if (isFire(b.c)) {
            // REVISI v8: semburan API ASLI (Cyrus, Agni, mini boss api) — bukan tabung
            fireColumn(b.x, b.z, b.r * 0.75, Math.max(0.1, h * 1.1), (1 - u) * Math.min(1, k * 8), seed, time);
            o.position.set(b.x, 0.07, b.z); o.rotation.set(0, time, 0); o.scale.setScalar(b.r * (1 + u * 0.4)); put(swordMark, c, 0.7 * (1 - u));
            for (let i = 0; i < 6; i++) {
              const hh = hash(i + seed), ff = (k * 1.6 + hh) % 1;
              o.position.set(b.x + Math.cos(i * 2.4 + seed) * b.r * 0.8 * ff, h * (0.3 + ff * 0.9) - ff * ff * 3, b.z + Math.sin(i * 2.4 + seed) * b.r * 0.8 * ff);
              o.scale.setScalar(b.r * 0.14 * (1 - ff)); put(geyserBlob, i % 2 ? c : hot, 1 - u);
            }
            continue;
          }
          o.position.set(b.x, 0, b.z); o.rotation.set(0, time * 3, 0); o.scale.set(b.r * 0.9, Math.max(0.01, h), b.r * 0.9);
          put(geyser, c, 1 - u); o.scale.set(b.r * 0.6, Math.max(0.01, h * 1.1), b.r * 0.6); put(geyserCore, hot, 1 - u);
          for (let i = 0; i < 6; i++) {
            const hh = hash(i + seed), ff = (k * 1.6 + hh) % 1;
            o.position.set(b.x + Math.cos(i * 2.4 + seed) * b.r * 0.6 * ff, h * (0.4 + ff * 0.8) - ff * ff * 3, b.z + Math.sin(i * 2.4 + seed) * b.r * 0.6 * ff);
            o.scale.setScalar(b.r * 0.35 * (1 - ff)); put(geyserBlob, i % 2 ? c : hot, 1 - u);
          }
        } else if (b.k === BFX.JIAN) {
          // Jian jatuh dari langit & menancap (Ming: biru-perak, Qin: emas). r ≥ 3 = Pedang Goujian raksasa + pilar cahaya.
          if (jianBlade.count >= 60) continue;
          const fallT = 0.35, k0 = (b.t - (b.d - fallT)) / fallT, sink = clamp01((b.t - (b.dur - 0.35)) / 0.35);
          o.position.set(b.x, 0.08, b.z); o.rotation.set(0, 0, 0);
          o.scale.setScalar(b.r * (b.t < b.d ? 0.5 + 0.5 * clamp01(b.t / Math.max(0.1, b.d)) : 1.1));
          put(swordMark, c, (b.t < b.d ? 0.45 + Math.sin(time * 16) * 0.3 : 1 - sink));
          if (k0 > 0) {
            const u = clamp01(k0), sc = b.r * 0.42, tip = JL * sc * 0.35;
            const y = tip + (1 - u * u) * 20 - sink * JL * sc;
            o.position.set(b.x, y, b.z); o.rotation.set(Math.sin(seed) * 0.08, b.yaw, Math.cos(seed) * 0.08); o.scale.setScalar(sc);
            put(jianBlade, b.c === 0 ? 0xcfe8ff : 0xffd870);
            put(jianHilt, 0xffffff);
            if (u < 1) { o.rotation.set(0, 0, 0); o.scale.set(0.35 * sc, 10, 0.35 * sc); put(jianGlow, hot, 0.6); }
            else if (b.r >= 3) { o.position.set(b.x, 0, b.z); o.rotation.set(0, time, 0); o.scale.set(b.r * 0.55, 14 * (1 - sink), b.r * 0.55); put(jianGlow, b.c === 1 ? 0xffc040 : c, 0.55 * (1 - sink)); }
          }
        } else if (b.k === BFX.FLYSWORD) {
          // Pedang terbang: melayang & membidik, melesat lurus di detik d, lalu menancap miring di ujung jalur.
          if (jianBlade.count >= 60) continue;
          const len = Math.hypot(b.x2 - b.x, b.z2 - b.z) || 1, yaw = Math.atan2(b.x2 - b.x, b.z2 - b.z);
          const u = b.t < b.d ? 0 : clamp01((b.t - b.d) / 0.22), fade = 1 - clamp01((b.t - (b.dur - 0.25)) / 0.25);
          o.position.set(b.x + (b.x2 - b.x) * u, b.y * (1 - u) + 0.9 * u + (b.t < b.d ? Math.sin(time * 9 + seed) * 0.08 : 0), b.z + (b.z2 - b.z) * u);
          o.rotation.set(-PI / 2 + (u >= 1 ? 0.5 : 0), yaw, 0, "YXZ"); o.scale.setScalar(0.22 * b.r * fade);
          put(jianBlade, b.c === 0 ? 0xcfe8ff : 0xffd870); put(jianHilt, 0xffffff);
          o.rotation.set(0, 0, 0, "XYZ");
          if (u > 0 && u < 1) { o.position.set(b.x + (b.x2 - b.x) * u, b.y * (1 - u) + 0.9 * u, b.z + (b.z2 - b.z) * u); o.rotation.set(0, yaw, 0); o.scale.set(0.3, 0.3, Math.min(6, len * u)); put(arrowTrail, hot, 0.9); }
          o.rotation.set(0, 0, 0, "XYZ");
        } else if (b.k === BFX.ARROW) {
          // Anak panah prajurit: terbang di 0.3 dtk terakhir sebelum d, lalu menancap di ujung jalur.
          if (arrow.count >= 80 || b.t < b.d - 0.3) continue;
          const u = clamp01((b.t - (b.d - 0.3)) / 0.3), stuck = b.t >= b.d, sink = clamp01((b.t - (b.dur - 0.25)) / 0.25);
          const yaw = Math.atan2(b.x2 - b.x, b.z2 - b.z);
          o.position.set(b.x + (b.x2 - b.x) * u, b.y * (1 - u) + 0.35 * u + Math.sin(u * PI) * 0.8 - sink * 0.5, b.z + (b.z2 - b.z) * u);
          o.rotation.set(stuck ? 0.6 : (u - 0.5) * 0.4, yaw, 0, "YXZ"); o.scale.setScalar(1.2 * b.r);
          put(arrow, 0xffffff);
          o.rotation.order = "XYZ";
          if (!stuck) { o.rotation.set(0, yaw, 0); o.scale.set(1, 1, 3); put(arrowTrail, hot, 0.7); }
        } else if (b.k === BFX.WAVE) {
          // Gelombang energi vertikal melaju dari (x,z) ke (x2,z2): lebar r, tinggi y2.
          if (wave.count >= 40 || b.t < b.d) continue;
          const u = flash(b), yaw = Math.atan2(b.x2 - b.x, b.z2 - b.z), fade = Math.min(1, (1 - u) * 3) * Math.min(1, (b.t - b.d) * 10);
          o.position.set(b.x + (b.x2 - b.x) * u, 0.05, b.z + (b.z2 - b.z) * u);
          o.rotation.set(0, yaw, 0); o.scale.set(b.r, b.y2 || 4, 1);
          put(wave, c, fade); put(waveCore, hot, fade);
        } else if (b.k === BFX.QINWAVE) {
          // REVISI Qin: tebasan sword-qi emas melaju dari (x,z) ke (x2,z2) + retakan tanah bercahaya di belakangnya
          if (b.t < b.d) continue;
          const u = flash(b), yaw = Math.atan2(b.x2 - b.x, b.z2 - b.z), fade = Math.min(1, (1 - u) * 3) * Math.min(1, (b.t - b.d) * 10);
          const len = Math.hypot(b.x2 - b.x, b.z2 - b.z), px = b.x + (b.x2 - b.x) * u, pz = b.z + (b.z2 - b.z) * u;
          const roll = (hash(seed) < 0.5 ? -1 : 1) * (0.12 + hash(seed + 3) * 0.12);   // REVISI v5: tegak & menempel lantai
          qinSlash(px, pz, yaw, b.r, b.y2 || 4, fade, roll, time, seed, 1);
          if (qinScar.count < 24 && len * u > 0.1) {
            o.position.set(px, 0.06, pz); o.rotation.set(0, yaw, 0); o.scale.set(Math.max(0.3, b.r * 0.22), 1, len * u);
            put(qinScar, QIN_GOLD, 0.8 * (1 - u * 0.6));
          }
        } else if (b.k === BFX.GOUJIAN) {
          // REVISI v5: Pedang Goujian jatuh lurus dari langit (0.3 dtk), MENANCAP miring sedikit, segel emas berputar,
          // retakan bercahaya memancar, pilar cahaya + bara naik, lalu pedang tenggelam ke tanah.
          if (goujian.count >= 24) continue;
          const fallT = 0.3, k0 = (b.t - (b.d - fallT)) / fallT, stuck = b.t >= b.d, sink = clamp01((b.t - (b.dur - 0.4)) / 0.4);
          const sc = b.r * 0.42, impact = stuck ? clamp01((b.t - b.d) / 0.25) : 0;
          // segel di lantai (sejak telegraf)
          o.position.set(b.x, 0.07, b.z); o.rotation.set(0, time * (stuck ? 0.6 : 2) + seed, 0);
          o.scale.setScalar(b.r * (stuck ? 1 + impact * 0.35 : 0.5 + 0.5 * clamp01(b.t / Math.max(0.1, b.d))));
          put(sigilMesh, QIN_GOLD, (stuck ? 1 - sink : 0.45 + Math.sin(time * 14) * 0.25));
          if (k0 <= 0) continue;
          const u = clamp01(k0), y = (1 - u * u) * 26 - GJ * sc * 0.22 - sink * GJ * sc * 0.8;
          o.position.set(b.x, y, b.z); o.rotation.set(Math.sin(seed) * 0.1, b.yaw, Math.cos(seed) * 0.1); o.scale.setScalar(sc);
          put(goujian, 0xffffff);
          // aura bilah: dua bidang silang menyala
          for (let a = 0; a < 2; a++) { o.position.set(b.x, Math.max(0, y), b.z); o.rotation.set(0, b.yaw + a * PI / 2, 0); o.scale.set(sc * 1.2, GJ * sc * 1.1, 1); put(gjAura, QIN_GOLD, (stuck ? 0.5 * (1 - sink) : 0.8)); }
          if (!stuck) { o.position.set(b.x, y, b.z); o.rotation.set(0, 0, 0); o.scale.set(sc * 0.4, 14, sc * 0.4); put(jianGlow, QIN_PALE, 0.7); continue; }
          const fade = 1 - sink;
          o.position.set(b.x, 0, b.z); o.rotation.set(0, time * 1.5, 0); o.scale.set(b.r * 0.35 * (1.6 - impact * 0.6), 18 * fade, b.r * 0.35 * (1.6 - impact * 0.6));
          put(pillar, QIN_GOLD, 0.55 * fade); o.scale.set(b.r * 0.15, 22 * fade, b.r * 0.15); put(pillar, QIN_WHITE, 0.8 * fade);
          for (let i = 0; i < 10 && crack.count < 198; i++) {
            const a = (i / 10) * TAU + hash(seed + i) * 0.5, L = b.r * (1.1 + hash(seed + i * 3) * 0.9) * impact;
            o.position.set(b.x, 0.06, b.z); o.rotation.set(0, a, 0); o.scale.set(0.18 + hash(i + seed) * 0.15, 1, L); put(crack, i % 2 ? QIN_GOLD : QIN_PALE, 0.9 * fade);
          }
          for (let i = 0; i < 12 && ember.count < 298; i++) {
            const hh = hash(i * 1.7 + seed), ff = ((b.t - b.d) * 0.9 + hh) % 1, a = i * 2.4 + seed, rr = b.r * 0.5 * (0.3 + hh);
            o.position.set(b.x + Math.cos(a) * rr, ff * 7, b.z + Math.sin(a) * rr); o.rotation.set(time * 5, i, 0); o.scale.setScalar(1.6 * (1 - ff));
            put(ember, i % 3 ? QIN_GOLD : QIN_WHITE, fade * (1 - ff));
          }
        } else if (b.k === BFX.AKINAKES) {
          // REVISI v5 Cyrus: akinakes raksasa menyapu setengah lingkaran (warna MATAHARI jingga-emas, bukan sword-qi Qin)
          if (akinakes.count >= 24) continue;
          const sw = clamp01((b.t - (b.d - 0.18)) / 0.32), dir = b.y2 < 0 ? -1 : 1, fade = 1 - clamp01((b.t - (b.dur - 0.25)) / 0.25);
          const a = b.yaw - dir * 1.2 + dir * 2.4 * (1 - Math.pow(1 - sw, 3));
          o.position.set(b.x + Math.sin(a) * 0.6, 1.5, b.z + Math.cos(a) * 0.6); o.rotation.set(0, a, dir * 0.25); o.scale.setScalar(b.r * 0.55 * fade);
          put(akinakes, 0xffffff);
          if (sw > 0) {
            o.position.set(b.x, 1.45, b.z); o.rotation.set(0, b.yaw, 0);
            o.scale.set(b.r * 1.2, 1, b.r * 1.2); put(fanTrail, SUN, (1 - sw * 0.5) * fade * 0.9);
            o.scale.set(b.r * 1.05, 1, b.r * 1.05); o.position.y = 1.5; put(fanTrail, SUN_HOT, (1 - sw * 0.6) * fade * 0.8);
          }
        } else if (b.k === BFX.SAGARIS) {
          // REVISI v6 Cyrus: kapak sagaris spektral DIAYUN dari atas kepala Cyrus (pivot = gagang di tangannya), menghantam
          // titik target dengan bilah menghadap ke bawah — bukan lagi kapak jatuh dari langit. x,z = titik hantam, y2 = jangkauan.
          if (sagChop.count >= 12) continue;
          const reach = b.y2 || 3.2, sc = reach / 4.1, fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
          const px = b.x - fx * reach, pz = b.z - fz * reach, py = 0.45;
          const appear = clamp01(b.t / 0.25), stuck = b.t >= b.d, sink = clamp01((b.t - (b.dur - 0.35)) / 0.35);
          const chopT = 0.28, lift = clamp01(b.t / Math.max(0.1, b.d - chopT)), chop = clamp01((b.t - (b.d - chopT)) / chopT);
          const th = stuck ? PI / 2 + 0.06 : chop > 0 ? -0.75 + (PI / 2 + 0.75) * chop * chop : 0.25 - 1.0 * (1 - (1 - lift) * (1 - lift));
          // segel pasir di titik hantam
          o.position.set(b.x, 0.07, b.z); o.rotation.set(0, -time * 2, 0); o.scale.setScalar(b.r * (stuck ? 1.1 : 0.5 + lift * 0.4));
          put(sigilMesh, SUN, stuck ? 1 - sink : 0.45 + Math.sin(time * 12) * 0.25);
          o.position.set(px, py - sink * 2, pz); o.rotation.set(th, b.yaw, 0, "YXZ"); o.scale.setScalar(sc * appear * (1 - sink * 0.3));
          put(sagChop, 0xffffff);
          if (chop > 0 && !stuck || (stuck && b.t - b.d < 0.15)) {
            const tc = PI / 2 - th, fk = stuck ? 1 - (b.t - b.d) / 0.15 : 1;
            o.position.set(px, py, pz); o.rotation.set(-tc, b.yaw, 0, "YXZ"); o.scale.setScalar(reach);
            put(chopTrail, SUN, 0.9 * fk); o.scale.setScalar(reach * 0.93); put(chopTrail, SUN_HOT, 0.8 * fk);
          }
          o.rotation.order = "XYZ";
          if (stuck) {
            const k = clamp01((b.t - b.d) / 0.3), fade = 1 - sink;
            for (let i = 0; i < 9 && crack.count < 198; i++) { o.position.set(b.x, 0.06, b.z); o.rotation.set(0, (i / 9) * TAU + seed, 0); o.scale.set(0.28, 1, b.r * 1.3 * k * (0.7 + hash(i + seed) * 0.5)); put(crack, SUN, 0.85 * fade); }
            for (let i = 0; i < 18 && ember.count < 298; i++) { const hh = hash(i + seed), ff = ((b.t - b.d) * 1.4 + hh) % 1, a = i * 2.4; o.position.set(b.x + Math.cos(a) * b.r * ff, Math.sin(ff * PI) * 2.8, b.z + Math.sin(a) * b.r * ff); o.rotation.set(time * 4, i, 0); o.scale.setScalar(2.4 * (1 - ff)); put(ember, i % 2 ? SAND : SUN, fade * (1 - ff)); }
            if (b.t - b.d < 0.6) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + seed; fire.put(b.x + Math.cos(a) * b.r * 0.5 * k, 0, b.z + Math.sin(a) * b.r * 0.5 * k, 1.2, 2.4 * (1 - (b.t - b.d) / 0.6), 0.9); }
          }
        } else if (b.k === BFX.SUNSPEAR) {
          // REVISI v5 Cyrus: tombak Abadi berapi terbang 0.4 dtk lalu menancap + lingkar api
          if (sunSpear.count >= 40 || b.t < b.d - 0.4) continue;
          const u = clamp01((b.t - (b.d - 0.4)) / 0.4), stuck = b.t >= b.d, sink = clamp01((b.t - (b.dur - 0.3)) / 0.3);
          v.set(b.x2 - b.x, -b.y, b.z2 - b.z).normalize();
          o.position.set(b.x + (b.x2 - b.x) * u, b.y * (1 - u) + (stuck ? 1.0 : 0) - sink * 3, b.z + (b.z2 - b.z) * u);
          o.quaternion.setFromUnitVectors(tmp.set(0, 0, 1), v); o.scale.setScalar(b.r);
          put(sunSpear, 0xffffff);
          if (!stuck) { o.scale.set(b.r * 1.3, b.r * 1.3, 7); put(spearTrail, SUN, 0.85); }
          o.quaternion.identity();
          if (stuck) { o.position.set(b.x2, 0.07, b.z2); o.rotation.set(0, time, 0); o.scale.setScalar(b.r * 1.4 * (1 + clamp01((b.t - b.d) / 0.2) * 0.5)); put(sigilMesh, SUN, 1 - sink); }
        } else if (b.k === BFX.SUNDISC) {
          // REVISI v5 Cyrus: cakram matahari bergerigi bergulir tegak sepanjang jalur + jejak api di lantai
          if (sunDisc.count >= 24) continue;
          const yaw = Math.atan2(b.x2 - b.x, b.z2 - b.z), len = Math.hypot(b.x2 - b.x, b.z2 - b.z);
          const u = b.t < b.d ? 0 : flash(b), fade = Math.min(1, (1 - u) * 4);
          const px = b.x + (b.x2 - b.x) * u, pz = b.z + (b.z2 - b.z) * u, R = b.r;
          o.position.set(px, R * 1.05, pz); o.rotation.set(0, yaw + PI / 2, -(b.t * 14), "YXZ");
          o.scale.setScalar(R * (b.t < b.d ? clamp01(b.t / Math.max(0.1, b.d)) : 1) * fade); put(sunDisc, 0xffffff);
          o.scale.setScalar(R * 1.6 * fade); put(discGlow, SUN, 0.6 * fade);
          o.rotation.order = "XYZ";
          if (u > 0) { o.position.set(b.x, 0.06, b.z); o.rotation.set(0, yaw, 0); o.scale.set(R * 0.8, 1, len * u); put(crack, SUN, 0.75 * fade); }
          for (let i = 0; i < 6 && ember.count < 298; i++) { const hh = hash(i + seed), ff = (time * 2 + hh) % 1; o.position.set(px - Math.sin(yaw) * ff * 2 + (hh - 0.5) * R, ff * 2.5, pz - Math.cos(yaw) * ff * 2); o.rotation.set(time, i, 0); o.scale.setScalar(2 * (1 - ff)); put(ember, i % 2 ? SUN_HOT : SUN, fade * (1 - ff)); }
        } else if (b.k === BFX.CHARIOT || b.k === BFX.LAMASSU || b.k === BFX.CYLINDER) {
          // REVISI v6 Cyrus: kereta bersabit / Lamassu / Silinder Koresh melaju dari (x,z) ke (x2,z2) antara d..dur
          if (b.t < b.d - 0.15) continue;
          const yaw = Math.atan2(b.x2 - b.x, b.z2 - b.z), len = Math.hypot(b.x2 - b.x, b.z2 - b.z);
          const u = clamp01((b.t - b.d) / Math.max(0.1, b.dur - b.d)), fade = Math.min(clamp01((b.t - b.d + 0.15) / 0.15), clamp01((1 - u) * 8));
          const px = b.x + (b.x2 - b.x) * u, pz = b.z + (b.z2 - b.z) * u, fx = Math.sin(yaw), fz = Math.cos(yaw);
          const sc = b.r * fade;
          if (b.k === BFX.CHARIOT) {
            if (chariot.count >= 8) continue;
            o.position.set(px, Math.abs(Math.sin(b.t * 18)) * 0.06 * sc, pz); o.rotation.set(0, yaw, 0); o.scale.setScalar(sc); put(chariot, 0xffffff);
            for (const sx of [-1, 1]) { o.position.set(px + fz * 1.05 * sx * sc, 0.8 * sc, pz - fx * 1.05 * sx * sc); o.rotation.set((len * u) / (0.8 * Math.max(0.3, b.r)), yaw, 0, "YXZ"); o.scale.setScalar(sc); put(chWheel, 0xffffff); o.rotation.order = "XYZ"; }
          } else if (b.k === BFX.LAMASSU) {
            if (lamassu.count >= 8) continue;
            o.position.set(px, Math.abs(Math.sin(b.t * 9)) * 0.35 * sc, pz); o.rotation.set(Math.sin(b.t * 9) * 0.06, yaw, 0, "YXZ"); o.scale.setScalar(sc); put(lamassu, 0xffffff);
            o.rotation.order = "XYZ";
          } else {
            if (clayCyl.count >= 8) continue;
            const R = b.r, L = b.y2 || 8;
            o.position.set(px, R, pz); o.rotation.set((len * u) / R, yaw, 0, "YXZ"); o.scale.set(L * fade, R, R); put(clayCyl, 0xffffff);
            o.rotation.order = "XYZ";
          }
          // debu & bara di belakangnya + jejak di lantai
          for (let i = 0; i < 8 && ember.count < 298; i++) { const hh = hash(i + seed), ff = (time * 2.2 + hh) % 1; o.position.set(px - fx * ff * 3 + fz * (hh - 0.5) * 2.4 * b.r, ff * 1.8, pz - fz * ff * 3 - fx * (hh - 0.5) * 2.4 * b.r); o.rotation.set(time, i, 0); o.scale.setScalar(2.6 * (1 - ff)); put(ember, i % 3 ? SAND : SUN, fade * (1 - ff) * 0.9); }
          if (u > 0 && crack.count < 198) { o.position.set(b.x, 0.06, b.z); o.rotation.set(0, yaw, 0); o.scale.set(b.k === BFX.CYLINDER ? (b.y2 || 8) * 0.9 : 1.6 * b.r, 1, len * u); put(crack, SUN, 0.45 * fade); }
        } else if (b.k === BFX.COLUMN) {
          // REVISI v6 Cyrus: pilar Apadana muncul dari tanah lalu ROBOH ke arah yaw (jatuh berakselerasi), hancur jadi debu
          if (column.count >= 10) continue;
          const H = b.r, sc = H / 10, rise = clamp01(b.t / 0.35), fallT = 0.6;
          const f = clamp01((b.t - (b.d - fallT)) / fallT), th = b.t >= b.d ? PI / 2 : (PI / 2) * f * f * f, sink = clamp01((b.t - (b.dur - 0.4)) / 0.4);
          o.position.set(b.x, -H * (1 - rise) - sink * 1.5, b.z); o.rotation.set(th, b.yaw, 0, "YXZ"); o.scale.setScalar(sc); put(column, 0xffffff);
          o.rotation.order = "XYZ";
          if (b.t >= b.d) {
            const k = b.t - b.d;
            for (let i = 0; i < 14 && ember.count < 298; i++) { const hh = hash(i + seed), ff = (k * 1.2 + hh) % 1, along = H * (0.15 + hh * 0.85); o.position.set(b.x + Math.sin(b.yaw) * along + (hash(i * 3 + seed) - 0.5) * 2, Math.sin(ff * PI) * 2, b.z + Math.cos(b.yaw) * along + (hash(i * 5 + seed) - 0.5) * 2); o.rotation.set(time, i, 0); o.scale.setScalar(3 * (1 - ff)); put(ember, SAND, (1 - sink) * (1 - ff)); }
          }
        } else if (b.k === BFX.FIREFIELD) {
          // REVISI v6 Cyrus: Dekret Empat Penjuru — juring arena terbakar API ASLI. yaw = arah tengah, y2 = setengah sudut.
          const pre = b.t < b.d, k = pre ? 0.35 + 0.15 * Math.sin(time * 10) : Math.min(1, (b.t - b.d) * 6) * (1 - clamp01((b.t - (b.dur - 0.35)) / 0.35));
          for (let i = 0; i < 46; i++) {
            const h1 = hash(i * 1.3 + seed), h2 = hash(i * 2.7 + seed), rr = 1.8 + Math.sqrt(h1) * (b.r - 1.8), a = b.yaw + (h2 * 2 - 1) * b.y2 * 0.94;
            const hh = pre ? 0.5 + h1 * 0.5 : (2.4 + hash(i + seed * 3) * 2.4);
            fire.put(b.x + Math.sin(a) * rr, -0.05, b.z + Math.cos(a) * rr, hh * 0.85, hh, k * 0.55);
          }
        } else if (b.k === BFX.SUNRAY) {
          // REVISI v6 Cyrus: sinar Mata Persepolis — yaw diperbarui engine tiap frame, lebar y2 = lebar hitbox sebenarnya
          if (rayFloor.count >= 38) continue;
          const w = b.y2 || 2, fade = 1 - clamp01((b.t - (b.dur - 0.25)) / 0.25);
          o.position.set(b.x, 0.12, b.z); o.rotation.set(0, b.yaw, 0);
          if (b.t < b.d) { o.scale.set(w * (0.35 + 0.15 * Math.sin(time * 16)), 1, b.r); put(rayFloor, 0xff5a2a, 0.55); continue; }
          o.scale.set(w, 1, b.r); put(rayFloor, SUN, 0.8 * fade);
          o.scale.set(w * 0.35, 1, b.r); o.position.y = 0.14; put(rayFloor, SUN_HOT, 0.9 * fade);
          o.position.set(b.x, 0.05, b.z); o.scale.set(1, 5 * fade, b.r); put(rayWall, SUN_HOT, 0.7 * fade);
        } else if (b.k === BFX.RAY) {
          if (b.t < b.d || rayFloor.count >= 40) continue;
          const u = flash(b), k = (1 - u) * Math.min(1, (b.t - b.d) * 10);
          o.position.set(b.x, 0.14, b.z); o.rotation.set(0, b.yaw, 0);
          o.scale.set(1.6 + (1 - u) * 1.2, 1, b.r);
          put(rayFloor, c, k);
          o.position.set(b.x, 0.05, b.z);
          o.scale.set(1, (isFire(b.c) ? 1.2 : 4.5) * k + 0.5, b.r);
          put(rayWall, hot, k * (isFire(b.c) ? 0.35 : 0.8));
          if (isFire(b.c)) {
            // REVISI v8: sungai lava menyala dengan dinding lidah api asli sepanjang jalur
            const n = Math.min(18, Math.round(b.r / 2));
            for (let i = 0; i < n; i++) {
              const along = ((i + 0.5) / n) * b.r, jit = (hash(i + seed) - 0.5) * 1.4;
              const hh = 1.6 + hash(i * 1.9 + seed) * 2.2 + Math.sin(time * 6 + i) * 0.3;
              fire.put(b.x + Math.sin(b.yaw) * along + Math.cos(b.yaw) * jit, -0.05, b.z + Math.cos(b.yaw) * along - Math.sin(b.yaw) * jit, 1.8, hh * k, k * 0.8);
            }
          }
        }
      }
      // REVISI v4: peluru Qin Shi Huang digambar tepat di posisi hitbox-nya (gelembung pengejar & gelombang White Tiger)
      for (const qb of g.qin?.bullets ?? []) {
        const yaw = Math.atan2(qb.vx, qb.vz);
        if (qb.kind === 0) {
          if (bubble.count >= 12) continue;
          const pop = qb.hit ? 1.6 : 1;
          o.position.set(qb.x, qb.y, qb.z); o.rotation.set(0, 0, 0); o.scale.setScalar(qb.r * pop);
          // REVISI Qin: gelembung angin kini emas–putih (tanpa biru), selaras aura Qin
          put(bubble, QIN_PALE, qb.hit ? 0.4 : 0.8);
          for (let k = 0; k < 2; k++) { o.rotation.set(time * (k ? 5 : -4), yaw + k * 1.2, time * 3); o.scale.setScalar(qb.r * (0.75 + k * 0.2) * pop); put(bubbleRing, k ? QIN_WHITE : QIN_GOLD, 0.9); }
        } else {
          // White Tiger: tebasan sword-qi raksasa (bukan lengkung V)
          // REVISI v5: berdiri DI LANTAI (ujung sabit menyentuh tanah) + retakan & debu sepanjang jalur — tidak melayang
          qinSlash(qb.x, qb.z, yaw, qb.r * 1.2, 9, qb.hit ? 0.5 : 1, 0, time, qb.x * 0.7 + qb.z, 0.8);
          if (crack.count < 196) { o.position.set(qb.x, 0.06, qb.z); o.rotation.set(0, yaw + PI, 0); o.scale.set(qb.r * 0.5, 1, 6); put(crack, QIN_GOLD, 0.8); }
          for (let i = 0; i < 4 && ember.count < 296; i++) { const ff = (time * 3 + i * 0.25) % 1; o.position.set(qb.x + (hash(i + qb.x) - 0.5) * qb.r * 2, ff * 1.5, qb.z); o.rotation.set(time, i, 0); o.scale.setScalar(2 * (1 - ff)); put(ember, QIN_PALE, 1 - ff); }
        }
      }
      fire.end();
      for (const m of pools) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    },
  };
}