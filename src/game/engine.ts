// REVISI TOTAL — Model ENKIDU HD (Arena Latihan), dibangun dengan kerangka & tubuh anime bersendi yang SAMA dengan Gilgamesh
// (animeBody jointed + animeSkull + animeFace) agar gerakannya luwes, tidak kaku. Sesuai foto referensi:
//  · rambut hijau sangat panjang lurus sampai lutut, poni terbelah di tengah, helai samping membingkai wajah
//  · mata biru kehijauan lembut, wajah androgini tenang
//  · jubah/tunik PUTIH panjang berlengan lebar (lonceng), kerah tinggi lembut, terbelah di samping sampai paha
//  · tali HITAM menyilang dari bahu ke pinggang + sabuk tali hitam, ujung-ujungnya bandul EMAS
//  · celana abu-abu muda, BERTELANJANG KAKI
//  · SATU bilah tulang putih (tangan kanan) yang lihai — muncul saat menebas/menangkis
//  · Enuma Elish: tubuh larut menjadi rantai lalu berubah jadi ujung rantai emas raksasa (digambar enkiduFx)
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, glowSprite, outline, sph, tor, type V3 } from "./builders";
import { animeBody, animeFace, animeSkull, cloth, lathe, taper } from "./heroKit";
import type { BossRig } from "./bosses";
import { ENKIDU } from "../rules";
import { enkiduView } from "./enkiduView";

const PI = Math.PI,
  TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const ease = (v: number, w: number, k: number, dt: number) => v + (w - v) * (1 - Math.exp(-k * dt));
const sm = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};
function grp(parent: THREE.Object3D, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

export function enkiduHD(): BossRig {
  const SKIN = 0xf7e4d6,
    HAIR = 0x7fd6a4,
    HAIR2 = 0x5bb486,
    HAIR3 = 0xa8efc4,
    ROBE = 0xf7f6f2,
    ROBE2 = 0xe4e2dc,
    ROBE3 = 0xcfccc4;
  const PANTS = 0xc4c2c8,
    CORD = 0x17171c,
    GOLD = 0xf2c14e,
    GOLD2 = 0xc8902a,
    BONE = 0xf3ecdc,
    BONE2 = 0xd9cdb2;
  // ---------- kerangka (sama dengan hero) ----------
  const root = new THREE.Group();
  const lift = grp(root);
  const body = grp(lift);
  const hips = grp(body, 0, 0.92, 0);
  const torso = grp(hips);
  const head = grp(torso, 0, 0.62, 0);
  const armL = grp(torso, 0.19, 0.44, 0),
    armR = grp(torso, -0.19, 0.44, 0);
  const legL = grp(hips, 0.08, 0, 0),
    legR = grp(hips, -0.08, 0, 0);
  const J = animeBody(
    { torso, armL, armR, legL, legR },
    {
      skin: SKIN,
      top: ROBE,
      arm: ROBE,
      hand: SKIN,
      leg: PANTS,
      boot: SKIN,
      w: 0.9,
      jointed: true,
      waist: 0.95,
    },
  );
  const fores = J.fore,
    shins = J.shin;
  // ---------- kepala ----------
  const hd = animeSkull(new PB(), SKIN, false, 0.88);
  const fc = animeFace(new PB(), {
    eye: 0x2f8fb8,
    eye2: 0x8fe6ff,
    iris3: 0x123c5a,
    lash: 0x2a4a3a,
    brow: 0x4f9a72,
    sharp: 0.12,
    lip: 0xd4a49a,
    female: true,
    irisGlow: true,
  });
  // tempurung rambut + poni terbelah di tengah
  hd.add(sph(0.166, 26, 20), HAIR, [0, 0.045, -0.03], Z, [1.04, 0.98, 1.02]);
  const lock = (pts: V3[], r0: number, c: number) => hd.add(taper(pts, r0, 0.003, 12, 8), c);
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const x0 = s * (0.012 + i * 0.03),
        sw = s * (0.02 + i * 0.022);
      lock(
        [
          [x0 * 0.4, 0.16, 0.1],
          [x0, 0.12, 0.15],
          [x0 + sw, 0.05, 0.165],
          [x0 + sw * 1.4, -0.02 - i * 0.012, 0.158],
        ],
        0.024,
        i % 2 ? HAIR2 : HAIR,
      );
    }
  // helai samping panjang membingkai wajah sampai dada
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      lock(
        [
          [s * (0.13 + i * 0.012), 0.08, 0.06 - i * 0.03],
          [s * (0.155 + i * 0.01), -0.05, 0.07 - i * 0.03],
          [s * (0.16 + i * 0.01), -0.2, 0.06 - i * 0.03],
          [s * (0.15 + i * 0.015), -0.42 - i * 0.05, 0.05 - i * 0.03],
        ],
        0.03,
        i === 1 ? HAIR3 : HAIR,
      );
    }
  hd.build(head);
  {
    const g = fc.build(head);
    const m = new THREE.MeshToonMaterial();
    void m;
    g.userData["noOutline"] = true;
  }
  // rambut belakang SANGAT panjang (sampai lutut) — menempel di badan agar mengikuti gerak tubuh, dengan ayunan sekunder
  const hairBack = grp(torso, 0, 0.66, -0.02);
  {
    const hb = new PB(),
      N = 17;
    for (let i = 0; i < N; i++) {
      const a = PI * 0.52 + (PI * 0.96 * i) / (N - 1),
        sa = Math.sin(a),
        ca = Math.cos(a),
        w = (i % 3) * 0.012;
      const pts: V3[] = [
        [sa * 0.15, 0.02, ca * 0.15],
        [sa * 0.175, -0.2, ca * 0.17 - 0.02],
        [sa * (0.17 + w), -0.55, ca * 0.15 - 0.05],
        [sa * (0.165 + w), -0.95, ca * 0.13 - 0.07],
        [sa * (0.15 + w), -1.3, ca * 0.11 - 0.08],
        [sa * 0.12, -1.55 - (i % 4) * 0.04, ca * 0.09 - 0.09],
      ];
      hb.add(taper(pts, 0.05, 0.006, 20, 8), i % 3 === 0 ? HAIR2 : i % 3 === 1 ? HAIR : HAIR3);
    }
    hb.build(hairBack);
  }
  // ---------- jubah putih ----------
  const tp = new PB()
    .add(
      lathe(
        [
          [0.13, -0.02],
          [0.135, 0.1],
          [0.15, 0.22],
          [0.165, 0.34],
          [0.165, 0.42],
          [0.13, 0.47],
          [0.07, 0.5],
        ],
        30,
      ),
      ROBE,
      Z,
      Z,
      [1.04, 1, 0.8],
    )
    // kerah tinggi lembut (melipat seperti tudung)
    .add(
      lathe(
        [
          [0.07, 0.47],
          [0.082, 0.51],
          [0.086, 0.55],
          [0.08, 0.57],
        ],
        26,
      ),
      ROBE2,
      Z,
      Z,
      [1, 1, 0.95],
    )
    .add(tor(0.082, 0.012, TAU, 30), ROBE3, [0, 0.565, 0], [PI / 2, 0, 0], [1, 0.95, 1]);
  // tali hitam menyilang dari bahu kiri ke pinggang kanan (+ bandul emas)
  tp.add(
    taper(
      [
        [0.12, 0.46, 0.06],
        [0.08, 0.34, 0.135],
        [0.0, 0.2, 0.145],
        [-0.09, 0.05, 0.135],
        [-0.12, -0.02, 0.1],
      ],
      0.009,
      0.009,
      14,
      6,
    ),
    CORD,
  )
    .add(
      taper(
        [
          [0.12, 0.46, -0.06],
          [0.05, 0.3, -0.12],
          [-0.06, 0.12, -0.12],
          [-0.12, -0.02, -0.08],
        ],
        0.009,
        0.009,
        12,
        6,
      ),
      CORD,
    )
    .add(
      taper(
        [
          [-0.1, 0.0, 0.12],
          [-0.11, -0.15, 0.14],
          [-0.1, -0.32, 0.15],
        ],
        0.007,
        0.006,
        10,
        5,
      ),
      CORD,
    )
    .aim(cone(0.018, 0.07, 8), GOLD, [-0.1, -0.36, 0.15], [0, -1, 0])
    .add(sph(0.016, 8, 6), GOLD2, [-0.1, -0.325, 0.15]);
  tp.build(torso);
  // sabuk tali hitam + dua untai berujung emas di depan
  const belt = new PB().add(
    tor(0.142, 0.011, TAU, 40),
    CORD,
    [0, 0.0, 0],
    [PI / 2, 0, 0],
    [1.03, 0.82, 1],
  );
  for (const s of [-1, 1])
    belt
      .add(
        taper(
          [
            [s * 0.03, 0, 0.12],
            [s * 0.035, -0.18, 0.15],
            [s * 0.04, -0.38, 0.16],
          ],
          0.007,
          0.006,
          10,
          5,
        ),
        CORD,
      )
      .aim(cone(0.016, 0.065, 8), GOLD, [s * 0.04, -0.42, 0.16], [0, -1, 0]);
  belt.build(hips);
  // rok jubah depan & belakang (panel lebar) — ikut ayunan kaki
  const robeF = grp(hips, 0, -0.02, 0.02),
    robeB = grp(hips, 0, -0.02, -0.02);
  {
    const prof: [number, number][] = [
      [0.15, 0.02],
      [0.165, -0.15],
      [0.19, -0.4],
      [0.215, -0.62],
      [0.235, -0.8],
      [0.232, -0.82],
    ];
    const half = (phi0: number) =>
      new THREE.LatheGeometry(
        prof.map(([r, y]) => new THREE.Vector2(r, y)),
        20,
        phi0,
        PI,
      );
    new PB().add(half(-PI / 2), ROBE, Z, Z, [1.08, 1, 0.92]).build(robeF);
    new PB().add(half(PI / 2), ROBE, Z, Z, [1.08, 1, 0.92]).build(robeB);
  }
  // kain samping menempel di paha (belahan samping jubah)
  for (const [i, l] of [legL, legR].entries()) {
    const s = i === 0 ? 1 : -1;
    new PB()
      .add(
        cloth(0.11, 0.14, 0.5, 0.03, 0.02, 6, 6),
        ROBE2,
        [s * 0.05, -0.02, 0],
        [0, (s * PI) / 2, 0],
      )
      .build(l);
  }
  // lengan jubah lebar berbentuk lonceng di lengan bawah
  for (const f of fores)
    new PB()
      .add(
        lathe(
          [
            [0.046, 0.04],
            [0.055, -0.06],
            [0.068, -0.16],
            [0.08, -0.24],
            [0.078, -0.26],
          ],
          24,
        ),
        ROBE,
        Z,
        Z,
        [1, 1, 0.92],
      )
      .add(tor(0.078, 0.007, TAU, 30), ROBE3, [0, -0.255, 0], [PI / 2, 0, 0])
      .build(f);
  // ---------- SATU bilah tulang putih di tangan kanan ----------
  const blade = grp(fores[1]!, 0, -0.3, 0.02);
  {
    const pb = new PB().add(
      taper(
        [
          [0, 0, 0],
          [0.02, -0.22, 0.02],
          [0.03, -0.55, 0.06],
          [0.0, -0.85, 0.14],
          [-0.05, -1.02, 0.22],
        ],
        0.05,
        0.004,
        22,
        7,
      ),
      BONE,
      Z,
      Z,
      [1, 1, 0.38],
    );
    for (let i = 0; i < 4; i++)
      pb.add(
        cone(0.02, 0.1, 5),
        BONE2,
        [0.04, -0.18 - i * 0.18, 0.02 + i * 0.03],
        [0, 0, -1.0 - i * 0.05],
      );
    pb.add(sph(0.045, 10, 8), BONE2, [0, 0, 0], Z, [1, 0.7, 0.8]);
    pb.build(blade);
    const gl = glowSprite(0xffffff, 1.3, 0.22);
    gl.position.set(0, -0.55, 0.08);
    gl.scale.set(0.5, 1.4, 1);
    blade.add(gl);
  }
  blade.visible = false;
  // ---------- rantai emas mengorbit (saat jurus rantai) ----------
  const orbit = grp(root, 0, 1.15, 0);
  {
    const pb = new PB();
    for (let c = 0; c < 2; c++)
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * TAU,
          rr = 1.0 + c * 0.25,
          y = Math.sin(a * 2 + c) * 0.25 + (c - 0.5) * 0.4;
        pb.add(
          tor(0.034, 0.009, TAU, 10),
          0xf5c04a,
          [Math.cos(a) * rr, y, Math.sin(a) * rr],
          [i % 2 ? PI / 2 : 0, -a, 0],
        );
      }
    pb.build(orbit);
  }
  // wujud rantai (awal Enuma Elish): spiral rantai emas membungkus tubuh sebelum menjadi ujung rantai raksasa
  const chainForm = grp(root, 0, 0, 0);
  {
    const pb = new PB();
    for (let i = 0; i < 80; i++) {
      const u = i / 80,
        a = u * TAU * 5.5,
        rr = 0.5 - u * 0.2;
      pb.add(
        tor(0.09, 0.024, TAU, 10),
        0xf5c04a,
        [Math.cos(a) * rr, 0.05 + u * 2.3, Math.sin(a) * rr],
        [i % 2 ? PI / 2 : 0, -a, 0.3],
      );
    }
    pb.build(chainForm);
    const g1 = glowSprite(0x9dffc4, 3.2, 0.45);
    g1.position.y = 1.2;
    chainForm.add(g1);
  }
  chainForm.visible = false;
  // REVISI: pusaran partikel emas-giok — tubuh Enkidu larut berangsur menjadi partikel ini menjelang puncak lengkung
  const dissolve = grp(root, 0, 0, 0);
  const motes: THREE.Sprite[] = [];
  for (let i = 0; i < 36; i++) {
    const sp = glowSprite(i % 3 === 0 ? 0xffe08a : 0x7dffb4, 0.32 + (i % 4) * 0.08, 0);
    dissolve.add(sp);
    motes.push(sp);
  }
  dissolve.visible = false;
  let formS = 0;
  const auraS = glowSprite(0xc8ffd8, 3.4, 0);
  auraS.position.set(0, 1.2, 0);
  root.add(auraS);
  const ground = new THREE.Mesh(
    new THREE.RingGeometry(0.8, 1.5, 40),
    new THREE.MeshBasicMaterial({
      color: 0x7dffb0,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  ground.rotation.x = -PI / 2;
  ground.position.y = 0.03;
  root.add(ground);
  outline(root, 150);
  // ---------- animasi halus (pegas ease per sendi) ----------
  let lx = 0,
    lz = 0,
    init = false,
    mv = 0,
    walk = 0,
    ct = 0,
    lastK = -2,
    prevYaw = 0,
    sway = 0,
    swayV = 0;
  const P = {
    aRx: 0,
    aRz: 0,
    aLx: 0,
    aLz: 0,
    fR: 0,
    fL: 0,
    lL: 0,
    lR: 0,
    sL: 0,
    sR: 0,
    tx: 0,
    ty: 0,
    hx: 0,
    hy: 0,
    lift: 0,
  };
  let bladeK = 0,
    orbitK = 0;
  return {
    root,
    scale: ENKIDU.modelScale,
    update(e: Enemy, t: number, dt: number) {
      const V = enkiduView;
      if (!init) {
        lx = e.x;
        lz = e.z;
        init = true;
        prevYaw = root.rotation.y;
      }
      const sp = dt > 0 ? Math.hypot(e.x - lx, e.z - lz) / dt : 0;
      lx = e.x;
      lz = e.z;
      mv = ease(mv, sp > 0.6 && e.y < 0.5 ? Math.min(1.6, sp / 4.5) : 0, 8, dt);
      walk += dt * (6 + mv * 4) * Math.min(1, mv * 2);
      root.position.y = e.y;
      if (V.k !== lastK) {
        ct = 0;
        lastK = V.k;
      } else ct += dt;
      const k = V.on ? V.k : -1;
      const sw = Math.sin(walk) * Math.min(1, mv),
        br = Math.sin(t * 1.6);
      // pose dasar (idle seperti foto: lengan kanan sedikit terbuka, berdiri tenang) + jalan
      let aRx = sw * 0.45 - 0.05,
        aRz = -0.32,
        aLx = -sw * 0.45 - 0.05,
        aLz = 0.16,
        fR = -0.25 - mv * 0.3,
        fL = -0.2 - mv * 0.3;
      let lL = sw * 0.6,
        lR = -sw * 0.6,
        sL = Math.max(0, -sw) * 0.7 + 0.05,
        sR = Math.max(0, sw) * 0.7 + 0.05;
      const hy = 0;
      let tx = mv * 0.1 + br * 0.01,
        ty = -sw * 0.1,
        hx = 0,
        lf = 0,
        kk = 9;
      if (k === 1 || k === 3 || k === 11) {
        // memanggil portal tanah: tangan kanan terulur ke depan-bawah, telapak menghadap tanah; kiri terbuka ke samping
        aRx = -1.15 + Math.sin(t * 4) * 0.05;
        aRz = -0.15;
        fR = -0.15;
        aLx = -0.3;
        aLz = 0.85;
        fL = -0.35;
        tx = 0.12;
        hx = 0.18;
        kk = 12;
      } else if (k === 2) {
        // BILAH TULANG: kombo tebasan lincah satu tangan (forehand → backhand → tusukan), tubuh memutar, kuda-kuda rendah
        const ph = (ct % 0.8) / 0.8,
          st = Math.floor(ct / 0.8) % 3,
          w = ph < 0.45 ? sm(ph / 0.45) : 1;
        if (st === 0) {
          aRx = -1.6 + 0.4 * w;
          aRz = 1.0 - 1.9 * w;
          fR = -0.6 + 0.5 * w;
          ty = 0.7 - 1.3 * w;
        } else if (st === 1) {
          aRx = -1.3 + 0.2 * w;
          aRz = -1.1 + 1.9 * w;
          fR = -0.2 - 0.5 * w;
          ty = -0.6 + 1.2 * w;
        } else {
          aRx = -0.6 - 0.95 * w;
          aRz = -0.2;
          fR = -1.4 + 1.35 * w;
          ty = -0.3 + 0.35 * w;
        }
        aLx = 0.5;
        aLz = 0.9;
        fL = -0.6;
        tx = 0.28;
        lL = -0.65;
        lR = 0.45;
        sL = 0.6;
        sR = 0.4;
        lf = -0.08;
        kk = 24;
      } else if (k === 4 || (k >= 7 && k <= 10)) {
        // jurus rantai: kedua lengan terentang ke depan mengendalikan rantai, jari mengarah
        const wv = Math.sin(t * 6) * 0.12;
        aRx = -1.4 + wv;
        aRz = -0.35;
        aLx = -1.4 - wv;
        aLz = 0.35;
        fR = -0.1;
        fL = -0.1;
        tx = 0.12;
        ty = Math.sin(t * 3) * 0.12;
        kk = 14;
      } else if (k === 5) {
        // AEGIS: bilah tulang diangkat melintang menangkis, tangan kiri terbuka ke depan
        aRx = -1.5;
        aRz = 0.55;
        fR = -1.1;
        aLx = -1.2;
        aLz = -0.25;
        fL = -0.2;
        tx = 0.06;
        lL = -0.3;
        lR = 0.25;
        sL = 0.35;
        sR = 0.3;
        lf = -0.05;
        kk = 16;
      } else if (k === 6) {
        // CONSUMMATED SHAPE: berlutut satu kaki, telapak kanan menyentuh bumi
        aRx = -0.55;
        aRz = -0.1;
        fR = -0.1;
        aLx = -0.2;
        aLz = 0.35;
        fL = -0.6;
        tx = 0.5;
        hx = 0.25;
        lL = -1.4;
        sL = 1.6;
        lR = 0.25;
        sR = 1.9;
        lf = -0.38;
        kk = 8;
      } else if (k === 12) {
        // ENUMA ELISH: lompatan tinggi, kedua lengan menjulang ke langit, tubuh meregang
        aRx = -2.9;
        aRz = -0.3;
        aLx = -2.9;
        aLz = 0.3;
        fR = fL = -0.05;
        tx = -0.2;
        hx = -0.35;
        lL = 0.2;
        lR = -0.2;
        sL = sR = 0.5;
        kk = 10;
      }
      // REVISI v20: pose ADU KEKUATAN vs Gilgamesh (dulu diam idle) — Gate vs Age: kedua lengan mengendalikan rantai;
      // Enuma Elish: kedua lengan terangkat memanggil rantai raksasa dari portal
      if (k < 0 && V.clash > 0) {
        const cp = V.clash;
        if (cp === 1 || cp === 2 || cp === 6) {
          const wv = Math.sin(t * 5) * 0.1;
          aRx = -1.35 + wv;
          aRz = -0.45;
          aLx = -1.35 - wv;
          aLz = 0.45;
          fR = fL = -0.15;
          tx = 0.1;
          lL = -0.35;
          lR = 0.3;
          sL = 0.4;
          sR = 0.3;
          kk = 6;
        } else {
          aRx = -2.6 + Math.sin(t * 3) * 0.05;
          aRz = -0.45;
          aLx = -2.6 - Math.sin(t * 3) * 0.05;
          aLz = 0.45;
          fR = fL = -0.1;
          tx = -0.12;
          hx = -0.3;
          lL = -0.3;
          lR = 0.35;
          sL = 0.45;
          sR = 0.3;
          kk = 5;
        }
      }
      if (V.dummy && k < 0 && !V.clash) {
        aRz = -0.5;
        aRx = -0.15;
      }
      P.aRx = ease(P.aRx, aRx, kk, dt);
      P.aRz = ease(P.aRz, aRz, kk, dt);
      P.aLx = ease(P.aLx, aLx, kk, dt);
      P.aLz = ease(P.aLz, aLz, kk, dt);
      P.fR = ease(P.fR, fR, kk, dt);
      P.fL = ease(P.fL, fL, kk, dt);
      P.lL = ease(P.lL, lL, kk + 4, dt);
      P.lR = ease(P.lR, lR, kk + 4, dt);
      P.sL = ease(P.sL, sL, kk + 4, dt);
      P.sR = ease(P.sR, sR, kk + 4, dt);
      P.tx = ease(P.tx, tx, kk, dt);
      P.ty = ease(P.ty, ty, kk, dt);
      P.hx = ease(P.hx, hx, 8, dt);
      P.hy = ease(P.hy, hy + Math.sin(t * 0.45) * 0.08, 6, dt);
      P.lift = ease(P.lift, lf, 8, dt);
      armR.rotation.set(P.aRx, 0, P.aRz);
      armL.rotation.set(P.aLx, 0, P.aLz);
      fores[1]!.rotation.set(P.fR, 0, 0);
      fores[0]!.rotation.set(P.fL, 0, 0);
      legL.rotation.set(P.lL, 0, 0.03);
      legR.rotation.set(P.lR, 0, -0.03);
      shins[0]!.rotation.set(P.sL, 0, 0);
      shins[1]!.rotation.set(P.sR, 0, 0);
      torso.rotation.set(P.tx, P.ty, 0);
      hips.rotation.y = -P.ty * 0.35;
      head.rotation.set(P.hx, -P.ty * 0.5 + P.hy, 0);
      body.position.y = P.lift + br * 0.008 + Math.abs(Math.cos(walk)) * Math.min(1, mv) * 0.035;
      // jubah mengikuti kaki; rambut berayun (pegas) saat berbelok & bergerak
      robeF.rotation.x = Math.min(0, Math.min(P.lL, P.lR)) * 0.5 - mv * 0.04;
      robeB.rotation.x = Math.max(0, Math.max(P.lL, P.lR)) * 0.5 + mv * 0.12;
      const yaw = root.rotation.y,
        dy = Math.atan2(Math.sin(yaw - prevYaw), Math.cos(yaw - prevYaw));
      prevYaw = yaw;
      swayV += (-(dy / Math.max(dt, 1e-3)) * 0.04 - sway) * 30 * dt;
      swayV *= Math.exp(-6 * dt);
      sway += swayV * dt;
      hairBack.rotation.set(
        0.12 + mv * 0.25 - P.tx * 0.6 + Math.sin(t * 1.3) * 0.02 + (k === 12 ? 0.5 : 0),
        0,
        Math.max(-0.4, Math.min(0.4, sway)) + Math.sin(t * 0.9) * 0.02,
      );
      // REVISI v20 MULUS: bilah tulang & orbit rantai tumbuh/menyusut halus (dulu muncul/hilang instan)
      bladeK = ease(bladeK, k === 2 || k === 5 || V.guard > 0 ? 1 : 0, 14, dt);
      blade.visible = bladeK > 0.03;
      blade.scale.setScalar(Math.max(0.03, bladeK));
      // Enuma Elish: tubuh larut jadi rantai → hilang (diganti ujung rantai raksasa di enkiduFx)
      // REVISI: pelarutan BERANGSUR — bentuk dihaluskan (pegas), tubuh mengecil & memudar perlahan sambil terurai jadi
      // pusaran partikel emas-giok; tidak ada lagi tubuh yang hilang mendadak.
      formS = ease(formS, V.form, 6, dt);
      const f = formS,
        gone = Math.min(1, Math.max(0, (f - 0.3) / 0.62)),
        goneS = gone * gone * (3 - 2 * gone);
      const cf = Math.sin(Math.min(1, Math.max(0, (f - 0.05) / 0.9)) * PI);
      chainForm.visible = cf > 0.02;
      chainForm.scale.set((1 + f * 0.6) * (0.3 + 0.7 * cf), (0.4 + f * 1.2) * (0.3 + 0.7 * cf), (1 + f * 0.6) * (0.3 + 0.7 * cf));
      chainForm.rotation.y += dt * (2 + f * 9);
      lift.visible = goneS < 0.985;
      lift.scale.setScalar(Math.max(0.02, 1 - goneS * 0.92));
      lift.position.y = goneS * 0.9;
      const dk = Math.sin(Math.min(1, gone * 1.15) * PI) + (gone >= 0.87 ? 0.25 * (1 - (f - 0.87) / 0.13) : 0);
      dissolve.visible = dk > 0.02 && f > 0.25;
      if (dissolve.visible)
        for (let i = 0; i < motes.length; i++) {
          const sp = motes[i]!,
            ph = (t * (0.35 + (i % 5) * 0.06) + i * 0.0277) % 1,
            a = i * 2.39 + t * (2.5 + gone * 4),
            rr = (0.55 - ph * 0.35) * (1 + gone * 0.8);
          sp.position.set(Math.cos(a) * rr, 0.2 + ph * 2.4, Math.sin(a) * rr);
          sp.material.opacity = Math.min(1, dk) * 0.85 * Math.sin(ph * PI);
        }
      orbitK = ease(orbitK, k === 4 || (k >= 7 && k <= 11) ? 1 : 0, 10, dt);
      orbit.visible = orbitK > 0.03;
      orbit.scale.setScalar(Math.max(0.03, orbitK));
      orbit.rotation.y += dt * 4;
      auraS.material.opacity = V.vuln > 0 ? 0.04 : k >= 0 ? 0.26 + Math.sin(t * 7) * 0.06 : 0.1;
      (ground.material as THREE.MeshBasicMaterial).opacity =
        k === 1 || k === 3 ? 0.4 + Math.sin(t * 9) * 0.1 : V.guard > 0 ? 0.3 : 0.06;
      ground.scale.setScalar(1 + (k === 1 ? Math.sin(ct * 4) * 0.2 + 0.6 : 0));
    },
  };
}