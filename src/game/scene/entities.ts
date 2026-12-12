// FILE: src/game/scene/entities.ts  (salin SELURUH isi di bawah ini, ganti total isi file src/game/scene/entities.ts)
// Everything that moves: heroes, enemies, projectiles, pooled VFX and the single GPU particle cloud.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { FX, type Fx, type Game } from "../engine";
import { CAP_Q, PEGASUS, GIL_E, GIL_R, GIL_Q, enkiduSpearPose, shieldActive } from "../rules";
import { PALETTE, PB, box, cone, crystal, cyl, gem, glowSprite, oct, mats, outline, shard, sph, tor, sheet, type V3 } from "./builders";
import { addLance, buildHeroes, type Anim } from "./heroes";
import { ALI_HERO, KING, KING_BOSS } from "../rules";
import { buildBosses, type BossRig } from "./bosses";
import { flyerGeo, heavyGeo, casterGeo } from "./mobs";
import { buildFrostMobParts, poseFrostPart, FROST_PARENTS, FROST_SCALE } from "./frostMobs";
import { buildVolcanoMobParts, poseVolcanoPart, VOLCANO_PARENTS, VOLCANO_SCALE } from "./volcanoMobs";
import { buildChinaMobParts, poseChinaPart, CHINA_PARENTS, CHINA_SCALE } from "./chinaMobs";
import { createUltimates } from "./ultimates";
import { goldAuraMaterial, treasureGeometries } from "./treasury";

const PI = Math.PI;
/** Soft light blooms available per frame (one draw call each). */
const HALOS = 32;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const ease = (k: number) => 1 - (1 - k) * (1 - k);
const fxMat = (color: number, opacity = 1, add = false) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });

// ---------------------------------------------------------------- particles (1 draw call)
function createParticles(N: number) {
  let colorDirty = false;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
  const vel = new Float32Array(N * 3), life = new Float32Array(N), max = new Float32Array(N), grav = new Float32Array(N), base = new Float32Array(N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uScale: { value: 600 } },
    vertexShader: `attribute vec3 aColor; attribute float aSize; uniform float uScale; varying vec3 vC;
    void main(){ vC = aColor; vec4 mv = modelViewMatrix * vec4(position,1.); gl_PointSize = aSize * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; void main(){ vec2 c = abs(gl_PointCoord - .5); float d = length(c);
    float core = smoothstep(.2, .02, d); float halo = smoothstep(.5, .1, d) * .35;
    float star = max(0., 1. - c.x * c.y * 160.) * smoothstep(.5, .08, max(c.x, c.y));
    float a = max(core, max(star * .9, halo)); if (a < .03) discard;
    gl_FragColor = vec4(mix(vC, vec3(1.), core * .85), a); }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;
  const c = new THREE.Color();
  let cur = 0;
  return {
    points,
    mat,
    emit(ci: number, x: number, y: number, z: number, n: number, sp: number, g = -9, lf = 0.6, sz = 0.3) {
      colorDirty = true;
      c.set(PALETTE[ci] ?? 0xffffff);
      for (let i = 0; i < n; i++) {
        const k = cur;
        cur = (cur + 1) % N;
        const a = Math.random() * TAU, u = Math.random() * 2 - 1, s = Math.sqrt(1 - u * u), v = sp * (0.3 + Math.random() * 0.7);
        pos[k * 3] = x;
        pos[k * 3 + 1] = y;
        pos[k * 3 + 2] = z;
        vel[k * 3] = Math.cos(a) * s * v;
        vel[k * 3 + 1] = u * v + (g < 0 ? sp * 0.35 : 0);
        vel[k * 3 + 2] = Math.sin(a) * s * v;
        const f = 0.75 + Math.random() * 0.5;
        col[k * 3] = Math.min(c.r * f, 1);
        col[k * 3 + 1] = Math.min(c.g * f, 1);
        col[k * 3 + 2] = Math.min(c.b * f, 1);
        life[k] = max[k] = lf * (0.6 + Math.random() * 0.8);
        grav[k] = g;
        base[k] = sz * (0.6 + Math.random() * 0.8);
      }
    },
    update(dt: number) {
      for (let k = 0; k < N; k++) {
        const l = life[k]!;
        if (l <= 0) continue;
        const nl = l - dt;
        life[k] = nl;
        if (nl <= 0) {
          size[k] = 0;
          continue;
        }
        vel[k * 3 + 1] = vel[k * 3 + 1]! + grav[k]! * dt;
        const dr = Math.exp(-2.5 * dt);
        vel[k * 3] = vel[k * 3]! * dr;
        vel[k * 3 + 2] = vel[k * 3 + 2]! * dr;
        pos[k * 3] = pos[k * 3]! + vel[k * 3]! * dt;
        pos[k * 3 + 1] = Math.max(pos[k * 3 + 1]! + vel[k * 3 + 1]! * dt, 0.03);
        pos[k * 3 + 2] = pos[k * 3 + 2]! + vel[k * 3 + 2]! * dt;
        size[k] = base[k]! * Math.min(1, (nl / max[k]!) * 2);
      }
      geo.attributes["position"]!.needsUpdate = true;
      const colors = geo.getAttribute("aColor");
      if (colorDirty) { colors.needsUpdate = true; colorDirty = false; }
      geo.attributes["aSize"]!.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------- lightning ribbon
function createBolt(color: number, width: number, add = false) {
  const SEG = 9;
  const pos = new Float32Array((SEG + 1) * 4 * 3);
  const idx: number[] = [];
  for (let i = 0; i < SEG; i++) {
    const a = i * 4, b = a + 4;
    idx.push(a, a + 1, b, a + 1, b + 1, b, a + 2, a + 3, b + 2, a + 3, b + 3, b + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, fxMat(color, 1, add));
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return {
    mesh,
    set(x: number, y: number, z: number, x2: number, y2: number, z2: number, jit: number, w = width) {
      const len = Math.hypot(x2 - x, y2 - y, z2 - z) || 1;
      // side vector perpendicular to the bolt
      let sx = -(z2 - z) / len, sz = (x2 - x) / len;
      if (Math.abs(sx) + Math.abs(sz) < 0.01) {
        sx = 1;
        sz = 0;
      }
      for (let i = 0; i <= SEG; i++) {
        const k = i / SEG;
        const j = i === 0 || i === SEG ? 0 : jit;
        const px = x + (x2 - x) * k + (Math.random() - 0.5) * j;
        const py = y + (y2 - y) * k + (Math.random() - 0.5) * j;
        const pz = z + (z2 - z) * k + (Math.random() - 0.5) * j;
        const o = i * 12;
        pos[o] = px - sx * w;
        pos[o + 1] = py;
        pos[o + 2] = pz - sz * w;
        pos[o + 3] = px + sx * w;
        pos[o + 4] = py;
        pos[o + 5] = pz + sz * w;
        pos[o + 6] = px;
        pos[o + 7] = py - w;
        pos[o + 8] = pz;
        pos[o + 9] = px;
        pos[o + 10] = py + w;
        pos[o + 11] = pz;
      }
      geo.attributes["position"]!.needsUpdate = true;
    },
  };
}

 // ---------------------------------------------------------------- static models
// ---- MODEL SLIME PER ZONA (Es, Magma, Void, Surgawi)
function slimeGeo(zone: number) {
  const pb = new PB();
  if (zone === 1) {
    // Zona 2 (Magma): Slime Lava dengan inti api membara & kerak basalt hitam
    const LAVA = 0xff4b14, CRUST = 0x221312, HOT = 0xffc444;
    pb.add(sph(0.72, 12, 9), LAVA, [0, 0.52, 0], Z, [1, 0.78, 1])
      .add(tor(0.68, 0.12, TAU, 12), CRUST, [0, 0.42, 0], [PI / 2, 0, 0])
      .add(gem(0.24, 0.55, 0.5), HOT, [0, 0.56, 0.1], [0.3, 0, 0], 1, "glow")
      .add(sph(0.09, 6, 5), HOT, [0.24, 0.62, 0.6])
      .add(sph(0.09, 6, 5), HOT, [-0.24, 0.62, 0.6]);
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5;
      pb.aim(crystal(0.09, 0.45, 4, 0.2), i % 2 ? HOT : LAVA, [Math.cos(a) * 0.48, 0.5, Math.sin(a) * 0.48], [Math.cos(a), 0.7, Math.sin(a)]);
    }
  } else if (zone === 2) {
    // Zona 3 (Void): Slime Nebula Electro ungu gelap dengan kristal petir violet menyala
    const VOID = 0x241432, ELEC = 0xb46cff, NEON = 0xe4b8ff;
    pb.add(sph(0.72, 12, 9), VOID, [0, 0.52, 0], Z, [1, 0.78, 1])
      .add(gem(0.25, 0.6, 0.5), ELEC, [0, 0.55, 0], Z, 1, "glow")
      .add(sph(0.08, 6, 5), NEON, [0.24, 0.62, 0.6])
      .add(sph(0.08, 6, 5), NEON, [-0.24, 0.62, 0.6]);
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + 0.3;
      pb.aim(crystal(0.08, 0.5, 4, 0.2), NEON, [Math.cos(a) * 0.45, 0.6, Math.sin(a) * 0.45], [Math.cos(a), 0.8, Math.sin(a)], 1, "glow");
    }
  } else if (zone === 3) {
    // Zona 4 (Surgawi): Slime Cahaya Emas Suci dengan cincin Halo Malaikat melayang
    const GOLD = 0xffdf66, WHITE = 0xffffff, HALO = 0xfff0a8;
    pb.add(sph(0.7, 12, 9), GOLD, [0, 0.52, 0], Z, [1, 0.82, 1])
      .add(sph(0.26, 8, 6), WHITE, [0, 0.56, 0.12], Z, 1, "glow")
      .add(tor(0.44, 0.04, TAU, 16), HALO, [0, 1.35, 0], [PI / 2, 0, 0], 1, "glow")
      .add(sph(0.08, 6, 5), WHITE, [0.22, 0.62, 0.6])
      .add(sph(0.08, 6, 5), WHITE, [-0.22, 0.62, 0.6]);
    for (let i = 0; i < 3; i++) {
      pb.aim(shard(0.08, 0.4), GOLD, [(i - 1) * 0.28, 0.95, -0.2], [0, 0.8, -0.4]);
    }
  } else {
    // Zona 1 (Es): Slime Kristal Es Glasial
    pb.add(sph(0.72, 12, 9), 0xcfeeff, [0, 0.52, 0], Z, [1, 0.78, 1])
      .add(crystal(0.24, 0.85, 6, 0.3, 0.1), 0xffffff, [0, 0.52, 0], Z, 1, "glow")
      .add(gem(0.18, 0.45, 0.5), 0x7fd4ff, [0, 0.56, 0.08], [0.3, 0, 0], 1, "glow")
      .add(sph(0.09, 6, 5), 0x111622, [0.24, 0.62, 0.6])
      .add(sph(0.09, 6, 5), 0x111622, [-0.24, 0.62, 0.6])
      .add(sph(0.04, 4, 3), 0xffffff, [0.26, 0.65, 0.66])
      .add(sph(0.04, 4, 3), 0xffffff, [-0.22, 0.65, 0.66]);
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5;
      pb.aim(crystal(0.08, 0.38, 4, 0.2), 0x9fd4ff, [Math.cos(a) * 0.48, 0.5, Math.sin(a) * 0.48], [Math.cos(a), 0.6, Math.sin(a)]);
    }
  }
  return pb.geometry("lit")!;
}

// ---- MODEL KROCO / MINION PER ZONA (Es, Magma, Void, Paladin Surgawi)
function goblinGeo(zone: number) {
  const pb = new PB();
  if (zone === 1) {
    // Zona 2 (Magma): Monster Lava bertanduk bara & kapak cakar api
    const SK = 0x3d1612, AR = 0x1a0f0d, LAVA = 0xff5414, HOT = 0xffc444, BN = 0x5a1812;
    pb.add(box(0.54, 0.58, 0.38), AR, [0, 0.72, 0])
      .add(sph(0.32, 8, 7), SK, [0, 1.22, 0.03])
      .add(gem(0.18, 0.4, 0.5), HOT, [0, 0.76, 0.22], Z, 1, "glow")
      .aim(cone(0.09, 0.42, 4), LAVA, [0.22, 1.38, 0], [0.8, 0.6, -0.2])
      .aim(cone(0.09, 0.42, 4), LAVA, [-0.22, 1.38, 0], [-0.8, 0.6, -0.2])
      .add(box(0.09, 0.04, 0.03), HOT, [0.11, 1.24, 0.3])
      .add(box(0.09, 0.04, 0.03), HOT, [-0.11, 1.24, 0.3])
      .add(cyl(0.1, 0.08, 0.48, 5), AR, [0.15, 0.24, 0])
      .add(cyl(0.1, 0.08, 0.48, 5), AR, [-0.15, 0.24, 0])
      .add(cyl(0.08, 0.07, 0.5, 5), SK, [0.32, 0.74, 0.08], [-0.4, 0, 0.2])
      .add(cyl(0.08, 0.07, 0.5, 5), SK, [-0.32, 0.86, 0.2], [-1.2, 0, -0.2])
      .add(cyl(0.04, 0.04, 1.5, 5), 0x221312, [-0.36, 1.15, 0.35], [0.4, 0, 0])
      .aim(crystal(0.14, 0.55, 4, 0.25), LAVA, [-0.36, 1.75, 0.6], [0, 0.4, 1], 1, "glow");
  } else if (zone === 2) {
    // Zona 3 (Void): Stalker Bayangan Kosmik berjubah ungu gelap & belati energi
    const CL = 0x1e122b, VOID = 0x421c60, ELEC = 0xb46cff, NEON = 0xe4b8ff;
    pb.add(cyl(0.24, 0.48, 0.9, 7), CL, [0, 0.5, 0])
      .add(sph(0.28, 8, 7), 0x0f0817, [0, 1.2, 0.02])
      .add(box(0.32, 0.18, 0.3), VOID, [0, 1.32, 0])
      .add(sph(0.06, 5, 4), NEON, [0.1, 1.22, 0.26], Z, 1, "glow")
      .add(sph(0.06, 5, 4), NEON, [-0.1, 1.22, 0.26], Z, 1, "glow")
      .aim(crystal(0.08, 0.4, 4, 0.2), ELEC, [0.22, 1.4, 0], [0.7, 0.6, -0.3], 1, "glow")
      .aim(crystal(0.08, 0.4, 4, 0.2), ELEC, [-0.22, 1.4, 0], [-0.7, 0.6, -0.3], 1, "glow")
      .add(cyl(0.07, 0.06, 0.5, 5), CL, [0.3, 0.8, 0.1], [-0.4, 0, 0.3])
      .add(cyl(0.07, 0.06, 0.5, 5), CL, [-0.3, 0.8, 0.1], [-0.4, 0, 0.3])
      .aim(shard(0.08, 0.7), ELEC, [0.35, 0.9, 0.4], [0, 0.3, 1], 1, "glow")
      .aim(shard(0.08, 0.7), ELEC, [-0.35, 0.9, 0.4], [0, 0.3, 1], 1, "glow");
  } else if (zone === 3) {
    // Zona 4 (Surgawi): Ksatria Paladin Minion berzirah pelat emas & perak, helm bersayap, tombak cahaya
    const GOLD = 0xffdf66, SILVER = 0xe8eef5, WHITE = 0xffffff, CL = 0x3d4b68;
    pb.add(box(0.56, 0.6, 0.38), SILVER, [0, 0.74, 0]) // Zirah dada perak
      .add(box(0.58, 0.2, 0.4), GOLD, [0, 0.84, 0])     // Sabuk pelat emas
      .add(sph(0.3, 8, 7), SILVER, [0, 1.24, 0.02])     // Helm ksatria
      .add(box(0.32, 0.08, 0.28), GOLD, [0, 1.24, 0.12]) // Visor celah emas
      // Sayap Malaikat di sisi helm kiri & kanan
      .aim(cone(0.07, 0.42, 4), GOLD, [0.26, 1.36, -0.05], [0.8, 0.7, -0.2])
      .aim(cone(0.07, 0.42, 4), GOLD, [-0.26, 1.36, -0.05], [-0.8, 0.7, -0.2])
      .aim(shard(0.06, 0.28), WHITE, [0.3, 1.45, -0.05], [0.8, 0.7, -0.2])
      .aim(shard(0.06, 0.28), WHITE, [-0.3, 1.45, -0.05], [-0.8, 0.7, -0.2])
      // Kaki pelat baja
      .add(cyl(0.09, 0.08, 0.5, 5), SILVER, [0.16, 0.24, 0])
      .add(cyl(0.09, 0.08, 0.5, 5), SILVER, [-0.16, 0.24, 0])
      // Perisai suci di tangan kanan
      .add(box(0.1, 0.6, 0.36), GOLD, [0.38, 0.75, 0.1], [0, 0.2, 0])
      .add(gem(0.12, 0.35, 0.5), WHITE, [0.42, 0.75, 0.1], [0, 0.2, 0], 1, "glow")
      // Tombak Cahaya Emas di tangan kiri
      .add(cyl(0.035, 0.035, 1.8, 5), GOLD, [-0.36, 1.15, 0.35], [0.4, 0, 0])
      .aim(crystal(0.11, 0.65, 4, 0.2), WHITE, [-0.36, 1.88, 0.65], [0, 0.4, 1], 1, "glow");
  } else {
    // Zona 1 (Es): Goblin Salju / Frost Imp bertombak kristal es
    const SK = 0x7fa8b8, TU = 0x3d3540, AR = 0x223042, BN = 0xd5e6f2, WD = 0x384250;
    pb.add(box(0.52, 0.56, 0.36), TU, [0, 0.72, 0])
      .add(box(0.56, 0.22, 0.4), AR, [0, 0.82, 0])
      .add(sph(0.3, 8, 7), SK, [0, 1.22, 0.03])
      .add(box(0.36, 0.16, 0.32), AR, [0, 1.35, 0.02])
      .aim(cone(0.07, 0.36, 4), BN, [0.22, 1.38, 0], [0.8, 0.6, -0.2])
      .aim(cone(0.07, 0.36, 4), BN, [-0.22, 1.38, 0], [-0.8, 0.6, -0.2])
      .add(box(0.08, 0.04, 0.03), 0x62d9ff, [0.11, 1.24, 0.3])
      .add(box(0.08, 0.04, 0.03), 0x62d9ff, [-0.11, 1.24, 0.3])
      .add(cyl(0.09, 0.07, 0.48, 5), AR, [0.15, 0.24, 0])
      .add(cyl(0.09, 0.07, 0.48, 5), AR, [-0.15, 0.24, 0])
      .add(cyl(0.07, 0.06, 0.5, 5), SK, [0.32, 0.74, 0.08], [-0.4, 0, 0.2])
      .add(cyl(0.07, 0.06, 0.5, 5), SK, [-0.32, 0.86, 0.2], [-1.2, 0, -0.2])
      .add(cyl(0.035, 0.035, 1.6, 5), WD, [-0.36, 1.15, 0.35], [0.4, 0, 0])
      .aim(crystal(0.09, 0.45, 4, 0.25, 0.08), 0xa8e0ff, [-0.36, 1.75, 0.6], [0, 0.4, 1]);
  }
  return pb.geometry("lit")!;
}

function buildPegasus() {
  const root = new THREE.Group();
  const G = 0xf2c248, G2 = 0xc8922e, W = 0xf6f1e6, W2 = 0xd9d6e6, GL = 0xffe98a, VI = 0x5a62d8;
  const g = new THREE.Group();
  g.scale.setScalar(2.1);
  root.add(g);
  // white body under layered gold barding
  const b = new PB()
    .add(sph(0.5, 12, 9), W, Z, Z, [0.66, 0.74, 1.45])
    .add(sph(0.36, 10, 8), W, [0, 0.08, 0.5], Z, [0.9, 1.05, 0.9])
    .add(sph(0.36, 10, 8), W2, [0, 0.04, -0.52], Z, [0.92, 1, 0.95])
    // chest plate, saddle plate, croup plate
    .add(gem(0.3, 0.62, 0.5), G, [0, 0.0, 0.8], [0.25, 0, 0])
    .add(gem(0.1, 0.26, 0.5), 0xffffff, [0, 0.02, 0.9], [0.25, 0, 0], 1, "glow")
    .add(box(0.5, 0.1, 0.62), G, [0, 0.36, -0.02])
    .add(box(0.3, 0.06, 0.5), VI, [0, 0.42, -0.02])
    .add(gem(0.3, 0.7, 0.3), G2, [0, 0.3, -0.62], [1.2, 0, 0])
    ;
  const neck = new THREE.Group();
  neck.position.set(0, 0.3, 0.66);
  g.add(neck);
  const headPB = new PB()
    // articulated neck, skull and horn
    .aim(cyl(0.15, 0.25, 0.9, 8), W, [0, 0.55, 0.8], [0, 1, 0.5])
    .aim(cyl(0.16, 0.22, 0.34, 8), G, [0, 0.3, 0.66], [0, 1, 0.5])
    // skull, muzzle and the gold chanfron
    .add(sph(0.19, 9, 7), W, [0, 1.02, 1.08], [0.55, 0, 0], [0.8, 0.9, 1.25])
    .aim(cyl(0.075, 0.125, 0.36, 7), W, [0, 0.9, 1.32], [0, -0.5, 1])
    .add(gem(0.12, 0.52, 0.3), G, [0, 1.04, 1.24], [1.05, 0, 0])
    .add(gem(0.035, 0.18, 0.5), 0x8fb4ff, [0, 1.1, 1.22], [1.05, 0, 0], 1, "glow")
    .aim(crystal(0.045, 0.75, 5, 0.15), GL, [0, 1.14, 1.18], [0, 1, 0.7], 1, "glow")
    .aim(crystal(0.07, 0.5, 5, 0.2), G, [0, 1.12, 1.16], [0, 1, 0.7])
    .add(sph(0.032, 5, 4), 0x6f9cff, [0.125, 1.02, 1.17], Z, 1, "glow")
    .add(sph(0.032, 5, 4), 0x6f9cff, [-0.125, 1.02, 1.17], Z, 1, "glow");
  for (const s of [1, -1]) {
    // crescent horns sweeping forward, ear blades, cheek guards, flank blades
    headPB.add(tor(0.26, 0.035, 2.3, 12), G, [s * 0.17, 1.22, 0.92], [0.3, s * 1.25, 0.5])
      .aim(crystal(0.04, 0.34, 4, 0.2), G, [s * 0.12, 1.14, 0.98], [s * 0.5, 1, -0.5])
      .aim(crystal(0.05, 0.3, 4, 0.3, 0.4), G2, [s * 0.15, 0.95, 1.12], [s * 0.4, -0.6, -1])
      ;
    b.aim(crystal(0.1, 0.6, 4, 0.3, 0.3), G, [s * 0.3, 0.2, 0.25], [s * 0.5, -0.5, -1])
      .aim(crystal(0.1, 0.7, 4, 0.3, 0.3), G, [s * 0.3, 0.15, -0.45], [s * 0.6, -0.3, -1])
      .aim(crystal(0.05, 0.5, 4, 0.3, 0.3), VI, [s * 0.32, 0.12, -0.1], [s * 0.3, -0.2, -1]);
  }
  for (let i = 0; i < 7; i++) headPB.aim(crystal(0.07, 0.4 + (i % 2) * 0.12, 4, 0.25, 0.35), i % 2 ? GL : G, [0, 1.0 - i * 0.11, 0.96 - i * 0.085], [0, 0.7, -1], 1, i % 2 ? "glow" : "lit");
  const neckMesh = headPB.build(neck);
  neckMesh.position.set(0, -0.3, -0.66);
  // tail: a fan of long gold blades
  for (let i = 0; i < 7; i++) {
    const k = i - 3;
    b.aim(crystal(0.09, 1.5 - Math.abs(k) * 0.22, 4, 0.2, 0.3), i % 2 ? G : GL, [k * 0.03, 0.12, -0.72], [k * 0.16, -0.45 + Math.abs(k) * 0.12, -1], 1, i % 2 ? "lit" : "glow");
  }
  b.build(g);
  const legs = [[0.2, 0.5], [-0.2, 0.5], [0.2, -0.5], [-0.2, -0.5]].map(([x, z]) => {
    const l = new THREE.Group();
    l.position.set(x ?? 0, -0.25, z ?? 0);
    new PB().add(cyl(0.1, 0.065, 0.42, 6), W, [0, -0.2, 0])
      .add(gem(0.09, 0.2, 0.6), G, [0, -0.18, 0.06]).build(l);
    const knee = new THREE.Group();
    knee.position.y = -0.42;
    l.add(knee);
    new PB().add(cyl(0.07, 0.06, 0.36, 6), G, [0, -0.14, 0])
      .add(gem(0.07, 0.22, 0.6), G, [0, 0.04, 0.03])
      .add(cyl(0.065, 0.095, 0.12, 6), G2, [0, -0.36, 0])
      .add(cyl(0.1, 0.1, 0.02, 6), GL, [0, -0.43, 0], Z, 1, "glow").build(knee);
    g.add(l);
    return { upper: l, knee };
  });
  // giant wings of sword-like light feathers, three layers that flap in sequence
  const wings = [1, -1].map((s) => {
    const w = new THREE.Group();
    w.position.set(s * 0.26, 0.36, 0.2);
    g.add(w);
    new PB()
      .add(tor(0.26, 0.04, TAU, 16), G, [s * 0.3, 0.04, -0.05], [PI / 2, 0, 0])
      .add(tor(0.15, 0.03, 4.2, 12), GL, [s * 0.3, 0.05, -0.05], [PI / 2, 0, s], 1, "glow")
      .add(sph(0.07, 6, 5), 0xffffff, [s * 0.3, 0.05, -0.05], Z, 1, "glow")
      .aim(cyl(0.06, 0.025, 1.9, 5), G2, [s * 1.0, 0.05, 0.12], [s, 0, 0.1])
      .build(w);
    const layers = [0, 1, 2].map((j) => {
      const L = new THREE.Group();
      const pb = new PB();
      const n = 8 - j;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        const th = 0.05 + u * 1.45;
        const len = [3.3, 1.9, 1.0][j]! * (0.5 + Math.sin(Math.min(u * 1.25 + 0.25, 1) * PI) * 0.55);
        const p: V3 = [s * (1.75 - u * 1.5), 0.05 * j, 0.14 - u * 0.2 - j * 0.02];
        const d: V3 = [s * Math.cos(th), 0, -Math.sin(th)];
        pb.aim(crystal(0.13 - j * 0.02, len, 4, 0.22, 0.14), [GL, G, W][j] ?? W, p, d, 1, j === 0 ? "glow" : "lit");
        if (j === 0) pb.aim(crystal(0.045, len * 0.8, 4, 0.2, 0.3), 0xffffff, [p[0], 0.03, p[2]], d, 1, "glow");
      }
      pb.build(L);
      w.add(L);
      return L;
    });
    return { w, layers, s };
  });
  // radiant sun orb floating above the head, ringed by crescents
  const sun = new THREE.Group();
  sun.position.set(0, 2.0, 1.15);
  g.add(sun);
  new PB().add(sph(0.2, 12, 9), 0xfff6c8, Z, Z, 1, "glow").build(sun);
  sun.add(glowSprite(0xffd76a, 1.6, 0.8));
  const rings = [0, 1].map((i) => {
    const rg = new THREE.Group();
    new PB().add(tor(0.36 + i * 0.12, 0.03, 1.9, 12), G, Z, Z, 1, "glow").add(tor(0.36 + i * 0.12, 0.03, 1.9, 12), GL, Z, [0, 0, PI], 1, "glow").build(rg);
    sun.add(rg);
    return rg;
  });
  outline(g);
  return { root, g, neck, legs, wings, sun, rings };
}
/** Falling ice lance: the hero's volumetric lance, tip down, its point just under the ground. */
function lanceModel(big: boolean) {
  const g = new THREE.Group();
  const pb = addLance(new PB());
  if (big) {
    pb.add(tor(0.9, 0.03, TAU, 32), 0xffffff, [0, -0.6, 0], [PI / 2, 0, 0], 1, "glow").add(tor(0.6, 0.02, TAU, 28), 0xcfeeff, [0, 0.3, 0], [PI / 2, 0, 0], 1, "glow");
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      pb.aim(crystal(0.07, 0.6, 5, 0.25), 0xf2faff, [Math.cos(a) * 0.9, -0.6, Math.sin(a) * 0.9], [Math.cos(a), -0.5, Math.sin(a)], 1, "glow");
      pb.aim(crystal(0.12, 1.3, 5, 0.2), 0xd4f1ff, [0, 1.2, 0], [Math.cos(a), -0.45, Math.sin(a)], 1, "ice");
    }
  }
  const inner = pb.build(g);
  inner.rotation.x = PI;
  inner.position.y = 3.0;
  const glow = glowSprite(0xbfe6ff, big ? 3.2 : 2.2, 0.55);
  glow.position.y = 1.4;
  g.add(glow);
  return g;
}
/** Compact columnar basalt: cyan ice base, charcoal upper faces, broken hexagonal crowns. */
// Faceted obsidian spire with a crisp 5:2 colour split (bottom 2/7 icy cyan, upper 5/7 deep obsidian black).
function obsidianSpire(w: number, len: number, seg = 6, thick = 0.85) {
  const l = new THREE.LatheGeometry([
    new THREE.Vector2(w * 0.72, 0),
    new THREE.Vector2(w, len * 0.15),
    new THREE.Vector2(w * 0.89, len * 0.28),
    new THREE.Vector2(w * 0.85, len * 0.305),
    new THREE.Vector2(w * 0.52, len * 0.66),
    new THREE.Vector2(0.0001, len),
  ], seg);
  const geo = l.toNonIndexed();
  l.dispose();
  if (thick !== 1) geo.scale(1, 1, thick);
  geo.computeVertexNormals();
  const ps = geo.getAttribute("position");
  // Shared-position deformation keeps adjacent faces joined, but breaks regular needle symmetry.
  for (let j = 0; j < ps.count; j++) {
    const y = ps.getY(j), k = y / len;
    const a = Math.atan2(ps.getZ(j), ps.getX(j));
    const rough = 1 + Math.sin(a * 3.1 + k * 13) * 0.16 + Math.cos(a * 5.3 - k * 9) * 0.1;
    ps.setXYZ(j, ps.getX(j) * rough + Math.sin(k * 5) * w * 0.22, y, ps.getZ(j) * rough + Math.sin(k * 8) * w * 0.12);
  }
  geo.computeVertexNormals();
  const colours = new Float32Array(ps.count * 3);
  const ice = new THREE.Color(0x66dcff), obsidian = new THREE.Color(0x0b0e15), colour = new THREE.Color();
  for (let j = 0; j < ps.count; j++) {
    const k = Math.max(0, Math.min(1, ps.getY(j) / len));
    // Sharp 2/7 (~0.286) ice base -> 5/7 (~0.714) pitch-black obsidian body & tip
    const t = Math.min(1, Math.max(0, (k - 0.275) / 0.035));
    colour.copy(ice).lerp(obsidian, t);
    colours[j * 3] = colour.r; colours[j * 3 + 1] = colour.g; colours[j * 3 + 2] = colour.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  return geo;
}

function boulderModel(seed: number) {
  // Jagged obsidian mountain monolith: 5:2 colour ratio (5 parts deep obsidian black, 2 parts icy cyan).
  const m = mats();
  const geos: THREE.BufferGeometry[] = [];
  const glowPb = new PB();
  const up = new THREE.Vector3(0, 1, 0);
  const addSpire = (rad: number, h: number, pos: THREE.Vector3, dir: THREE.Vector3, sides = 6) => {
    const geo = obsidianSpire(rad, h, sides, 0.86);
    geo.applyMatrix4(new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize()), new THREE.Vector3(1, 1, 1)));
    geos.push(geo);
  };
  // Towering jagged main peak + twin flanking obsidian ridges
  addSpire(0.88, 4.1 + Math.sin(seed * 1.9) * 0.3, new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.sin(seed) * 0.08, 1, Math.cos(seed) * 0.08), 6);
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6 + seed * 0.45;
    const dist = 0.48 + (i % 2) * 0.26;
    const h = (i % 2 === 0 ? 2.9 : 2.0) + Math.sin(seed + i * 2.1) * 0.22;
    const lean = i % 2 === 0 ? 0.2 : 0.38;
    addSpire(i % 2 === 0 ? 0.5 : 0.38, h, new THREE.Vector3(Math.cos(a) * dist, 0, Math.sin(a) * dist), new THREE.Vector3(Math.cos(a) * lean, 1, Math.sin(a) * lean), 5);
  }
  // Sharp glacial ice shards erupting only along the lower 2/7 base to keep the 5:2 black-to-ice balance
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5 + seed * 0.9 + 0.3;
    const r = 0.82 + (i % 2) * 0.2;
    glowPb.aim(crystal(0.14, 0.95 + (i % 2) * 0.2, 4, 0.15), i % 2 ? 0x9beeff : 0x5cd6ff, [Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * 0.65, 1, Math.sin(a) * 0.65], 1, "glow");
  }
  const g = new THREE.Group();
  const merged = mergeGeometries(geos);
  if (merged) g.add(new THREE.Mesh(merged, m.lit));
  glowPb.build(g);
  return g;
}

// ---------------------------------------------------------------- scene objects
interface Pool {
  items: THREE.Object3D[];
  used: number;
  upd: (o: THREE.Object3D, f: Fx, k: number, t: number) => void;
}

export function createEntities() {
  const root = new THREE.Group();
  const m = mats();
  const parts = createParticles(1600);
  root.add(parts.points);
  const ultimates = createUltimates();
  root.add(ultimates.root);
  const emit = parts.emit;
  const o = new THREE.Object3D();
  o.rotation.order = "YXZ";
  const col = new THREE.Color();
  const tint = new THREE.Color();
  const upVector = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();

  const heroes = buildHeroes();
  for (const h of heroes) {
    h.root.rotation.order = "YXZ";
    root.add(h.root);
  }
  const anim: Anim = { walk: 0, mv: 0, k: -1, step: 0, t: 0, dt: 0, cast: 0 };
  /** Pose Ali yang tetap berdiri menahan musuh (taunt) saat pemain sudah ganti ke hero lain. */
  const decoyAnim: Anim = { walk: 0, mv: 0, k: -1, step: 0, t: 0, dt: 0, cast: 0.5 };
  // Shield pasir tim (Ali) + lingkar taunt di bawah Ali
  const sandMat = (o2: number) => new THREE.MeshBasicMaterial({ color: 0xf0c070, transparent: true, opacity: o2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  /** REVISI 3: pola geometri Arab (kisi bintang 8 sudut / Rub el Hizb) untuk kubah perisai & segel di tanah. */
  const arabTex = (() => {
    const S = 256, cv = document.createElement("canvas"); cv.width = cv.height = S;
    const x = cv.getContext("2d")!;
    x.strokeStyle = "#fff"; x.lineWidth = 3;
    const star = (cx: number, cy: number, rr: number) => {
      for (const off of [0, PI / 4]) { x.beginPath(); for (let i = 0; i <= 4; i++) { const a = off + (i / 4) * TAU; const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
      x.beginPath(); x.arc(cx, cy, rr * 0.38, 0, TAU); x.stroke();
    };
    for (const [cx, cy] of [[0, 0], [S, 0], [0, S], [S, S], [S / 2, S / 2]] as const) star(cx, cy, S * 0.3);
    x.lineWidth = 2;
    for (const [cx, cy] of [[S / 2, 0], [0, S / 2], [S, S / 2], [S / 2, S]] as const) { x.beginPath(); x.moveTo(cx - 22, cy); x.lineTo(cx, cy - 22); x.lineTo(cx + 22, cy); x.lineTo(cx, cy + 22); x.closePath(); x.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 4); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  /** Medali segel Arab di tanah: cincin ganda, bintang 8 sudut berlapis, lengkung kubah & kaligrafi titik. */
  const arabSealTex = (() => {
    const S = 512, c = S / 2, cv = document.createElement("canvas"); cv.width = cv.height = S;
    const x = cv.getContext("2d")!;
    x.strokeStyle = "#fff"; x.fillStyle = "#fff";
    const circ = (r: number, w: number) => { x.lineWidth = w; x.beginPath(); x.arc(c, c, r, 0, TAU); x.stroke(); };
    circ(c * 0.97, 6); circ(c * 0.9, 2); circ(c * 0.62, 4); circ(c * 0.2, 3);
    for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; x.beginPath(); x.arc(c + Math.cos(a) * c * 0.935, c + Math.sin(a) * c * 0.935, 4, 0, TAU); x.fill(); }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; x.lineWidth = 3; x.beginPath(); x.arc(c + Math.cos(a) * c * 0.76, c + Math.sin(a) * c * 0.76, c * 0.13, a + PI * 0.5, a + PI * 1.5); x.stroke(); }
    for (const [rr, off] of [[0.6, 0], [0.6, PI / 4], [0.42, PI / 8], [0.42, PI / 8 + PI / 4]] as const) {
      x.lineWidth = 4; x.beginPath();
      for (let i = 0; i <= 4; i++) { const a = off + (i / 4) * TAU; const px = c + Math.cos(a) * c * rr, py = c + Math.sin(a) * c * rr; i ? x.lineTo(px, py) : x.moveTo(px, py); }
      x.stroke();
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const shieldBubble = new THREE.Mesh(new THREE.SphereGeometry(1.15, 32, 20), new THREE.MeshBasicMaterial({ map: arabTex, color: 0xffd27a, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.03, 6, 48).rotateX(Math.PI / 2), sandMat(0.5));
  const shieldSeal = new THREE.Mesh(new THREE.CircleGeometry(1.7, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: arabSealTex, color: 0xffcf6a, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const tauntRing = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.9, 48).rotateX(-Math.PI / 2), sandMat(0.6));
  const tauntRing2 = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.75, 6).rotateX(-Math.PI / 2), sandMat(0.45));
  root.add(shieldBubble, shieldRim, shieldSeal, tauntRing, tauntRing2);
  // REVISI 3: 4 perisai bundar Arab HD (kubah perunggu, tepi emas berpaku, bintang 8 sudut toska, permata zamrud)
  // mengorbit hero yang diberi shield — menggantikan lempeng batu.
  let shPrev = 0, shPop = 1;
  const shieldPlates = new THREE.Group();
  {
    const BRZ = 0xb9853a, GLD = 0xf0c75a, GLD2 = 0xa9782a, TEAL = 0x18a89a, TEAL2 = 0x0f6f6a;
    const one = () => {
      const sg = new THREE.Group();
      const dome = new THREE.LatheGeometry([[0.0001, 0.1], [0.18, 0.088], [0.34, 0.05], [0.47, 0.0], [0.48, -0.02]].map(([a2, b2]) => new THREE.Vector2(a2, b2)), 40);
      dome.computeVertexNormals();
      const pb = new PB()
        .add(dome, BRZ, Z, [PI / 2, 0, 0])
        .add(tor(0.48, 0.04, TAU, 48), GLD)
        .add(tor(0.34, 0.016, TAU, 40), GLD2, [0, 0, 0.055])
        .add(box(0.4, 0.4, 0.03), GLD, [0, 0, 0.075]).add(box(0.4, 0.4, 0.03), GLD, [0, 0, 0.075], [0, 0, PI / 4])
        .add(box(0.34, 0.34, 0.035), TEAL, [0, 0, 0.08]).add(box(0.34, 0.34, 0.035), TEAL, [0, 0, 0.08], [0, 0, PI / 4])
        .add(tor(0.12, 0.014, TAU, 24), GLD, [0, 0, 0.1])
        .add(sph(0.075, 14, 10), GLD, [0, 0, 0.1], Z, [1, 1, 0.7])
        .add(oct(0.045), 0x3dffb0, [0, 0, 0.15], Z, 1, "glow");
      for (let i = 0; i < 16; i++) { const a2 = (i / 16) * TAU; pb.add(sph(0.022, 8, 6), GLD, [Math.cos(a2) * 0.42, Math.sin(a2) * 0.42, 0.03]); }
      for (let i = 0; i < 8; i++) { const a2 = (i / 8) * TAU + PI / 8; pb.add(oct(0.02), TEAL2, [Math.cos(a2) * 0.27, Math.sin(a2) * 0.27, 0.07]); }
      pb.add(tor(0.06, 0.012, PI * 1.2, 16), GLD, [0, 0.4, 0.06], [0, 0, -PI * 0.1]);
      pb.build(sg);
      outline(sg);
      return sg;
    };
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU, sg = one();
      sg.position.set(Math.sin(a) * 1.3, 0, Math.cos(a) * 1.3); sg.rotation.y = a; sg.scale.setScalar(0.85);
      shieldPlates.add(sg);
    }
  }
  root.add(shieldPlates);

  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
    const im = new THREE.InstancedMesh(geo, mat, n);
    im.frustumCulled = false;
    im.count = 0;
    root.add(im);
    return im;
  };
    // Inisialisasi InstancedMesh terpisah untuk 4 zona (0=Es, 1=Magma, 2=Void, 3=Surgawi)
  const slimes = [inst(slimeGeo(0), m.lit, 40), inst(slimeGeo(1), m.lit, 40), inst(slimeGeo(2), m.lit, 40), inst(slimeGeo(3), m.lit, 40)];
  const goblins = [inst(goblinGeo(0), m.lit, 40), inst(goblinGeo(1), m.lit, 40), inst(goblinGeo(2), m.lit, 40), inst(goblinGeo(3), m.lit, 40)];
    const bats = [inst(flyerGeo(0), m.lit, 24), inst(flyerGeo(1), m.lit, 24), inst(flyerGeo(2), m.lit, 24), inst(flyerGeo(3), m.lit, 24)];
  const brutes = [inst(heavyGeo(0), m.lit, 16), inst(heavyGeo(1), m.lit, 16), inst(heavyGeo(2), m.lit, 16), inst(heavyGeo(3), m.lit, 16)];
  const shamans = [inst(casterGeo(0), m.lit, 16), inst(casterGeo(1), m.lit, 16), inst(casterGeo(2), m.lit, 16), inst(casterGeo(3), m.lit, 16)];
  // REVISI Lantai 1-25: mob kroco zona Es memakai model HD bersendi (frostMobs.ts) — tiap bagian satu InstancedMesh.
  const FROST_CAP: Record<number, number> = { 0: 40, 1: 40, 3: 24, 4: 16, 5: 16 };
  const frostKinds = buildFrostMobParts();
  const frostIM: Record<number, { lit: THREE.InstancedMesh | null; glow: THREE.InstancedMesh | null; pivot: readonly [number, number, number]; parent: number }[]> = {};
  for (const k of [0, 1, 3, 4, 5] as const) {
    frostIM[k] = frostKinds[k].map((pt, i) => ({
      lit: pt.lit ? inst(pt.lit, m.lit, FROST_CAP[k]!) : null,
      glow: pt.glow ? inst(pt.glow, m.glow, FROST_CAP[k]!) : null,
      pivot: pt.pivot,
      parent: FROST_PARENTS[k][i] ?? -1,
    }));
  }
  const frostN: Record<number, number> = { 0: 0, 1: 0, 3: 0, 4: 0, 5: 0 };
  // REVISI Lantai 26-50: mob kroco zona Kawah Gunung Berapi juga HD bersendi (volcanoMobs.ts).
  const volKinds = buildVolcanoMobParts();
  const volIM: typeof frostIM = {};
  for (const k of [0, 1, 3, 4, 5] as const) {
    volIM[k] = volKinds[k].map((pt, i) => ({
      lit: pt.lit ? inst(pt.lit, m.lit, FROST_CAP[k]!) : null,
      glow: pt.glow ? inst(pt.glow, m.glow, FROST_CAP[k]!) : null,
      pivot: pt.pivot,
      parent: VOLCANO_PARENTS[k][i] ?? -1,
    }));
  }
  const volN: Record<number, number> = { 0: 0, 1: 0, 3: 0, 4: 0, 5: 0 };
  // REVISI Lantai 51-75: mob kroco prajurit kerajaan Tiongkok HD bersendi (chinaMobs.ts).
  const chinaKinds = buildChinaMobParts();
  const chinaIM: typeof frostIM = {};
  for (const k of [0, 1, 3, 4, 5] as const) {
    chinaIM[k] = chinaKinds[k].map((pt, i) => ({
      lit: pt.lit ? inst(pt.lit, m.lit, FROST_CAP[k]!) : null,
      glow: pt.glow ? inst(pt.glow, m.glow, FROST_CAP[k]!) : null,
      pivot: pt.pivot,
      parent: CHINA_PARENTS[k][i] ?? -1,
    }));
  }
  const chinaN: Record<number, number> = { 0: 0, 1: 0, 3: 0, 4: 0, 5: 0 };
  const HD_ZONES = [
    { im: frostIM, n: frostN, pose: poseFrostPart, scale: FROST_SCALE },
    { im: volIM, n: volN, pose: poseVolcanoPart, scale: VOLCANO_SCALE },
    { im: chinaIM, n: chinaN, pose: poseChinaPart, scale: CHINA_SCALE },
  ];
    const fBase = new THREE.Matrix4(), fLocal = new THREE.Matrix4(), fEuler = new THREE.Euler(), fCol = new THREE.Color(), fPartM = Array.from({ length: 16 }, () => new THREE.Matrix4());
  const fQ = new THREE.Quaternion(), fV = new THREE.Vector3(), fS = new THREE.Vector3(1, 1, 1);
  const arrows = inst(new PB().aim(cyl(0.02, 0.02, 1.1, 4), 0xe8f6ff, [0, 0, -0.3], [0, 0, 1], 1, "glow").aim(shard(0.09, 0.5, 0.5), 0xffffff, [0, 0, 0.2], [0, 0, 1], 1, "glow").aim(shard(0.07, 0.3), 0x9fd4ff, [0, 0, -0.75], [0, 0.6, -1], 1, "glow").aim(shard(0.07, 0.3), 0x9fd4ff, [0, 0, -0.75], [0, -0.6, -1], 1, "glow").aim(shard(0.07, 0.3), 0x9fd4ff, [0, 0, -0.75], [0.6, 0, -1], 1, "glow").aim(shard(0.07, 0.3), 0x9fd4ff, [0, 0, -0.75], [-0.6, 0, -1], 1, "glow").geometry("glow")!, m.glow, 48);
  const bigGeo = new PB().aim(cone(0.42, 2.6, 6), 0xf2faff, [0, 0, 0.6], [0, 0, 1], 1, "glow").aim(cyl(0.05, 0.05, 2, 5), 0xcfeeff, [0, 0, -1.4], [0, 0, 1], 1, "glow").add(tor(0.75, 0.04, TAU, 20), 0xbfe6ff, [0, 0, -0.6], Z, 1, "glow").add(tor(0.5, 0.03, TAU, 16), 0xffffff, [0, 0, -1.3], Z, 1, "glow");
  for (let i = 0; i < 4; i++) bigGeo.aim(shard(0.12, 0.8), 0x9fd4ff, [0, 0, -2.2], [Math.cos(i * PI / 2) * 0.7, Math.sin(i * PI / 2) * 0.7, -1], 1, "glow");
  const bigArrows = inst(bigGeo.geometry("glow")!, m.glow, 24);
  const orbs = inst(new PB().add(sph(0.32, 8, 6), 0xffe28a, Z, Z, 1, "glow").add(sph(0.18, 6, 5), 0xffffff, Z, Z, 1, "glow").add(tor(0.45, 0.02, TAU, 14), 0xffd24a, Z, Z, 1, "glow").geometry("glow")!, m.glow, 32);
  const crystals = inst(new PB().add(gem(0.22, 0.6), 0x4dff8a, Z, Z, 1, "glow").add(gem(0.1, 0.3), 0xdcffe8, Z, Z, 1, "glow").geometry("glow")!, m.glow, 48);
  // ice block that encases a frozen enemy
  const iceBlocks = inst(new PB().aim(crystal(0.95, 2.3, 6, 0.3), 0xcfeeff, Z, [0, 1, 0], 1, "ice").aim(crystal(0.5, 1.5, 5, 0.3), 0xe6f6ff, [0.45, 0, 0.2], [0.5, 1, 0.2], 1, "ice").aim(crystal(0.45, 1.3, 5, 0.3), 0xe6f6ff, [-0.4, 0, -0.3], [-0.5, 1, -0.3], 1, "ice").aim(crystal(0.4, 1.1, 5, 0.3), 0xbfe6ff, [-0.1, 0, 0.5], [-0.1, 1, 0.6], 1, "ice").geometry("ice")!, m.ice, 48);
  iceBlocks.renderOrder = 2;
  const shadowGeo = new THREE.CircleGeometry(1, 16);
  shadowGeo.rotateX(-PI / 2);
  const shadows = inst(shadowGeo, new THREE.MeshBasicMaterial({ color: 0x1a2040, transparent: true, opacity: 0.3, depthWrite: false }), 64);
  const shieldBubbles = inst(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), 64);
  shieldBubbles.renderOrder = 2;
  const eliteGeo = new THREE.RingGeometry(0.78, 1, 24);
  eliteGeo.rotateX(-PI / 2);
  const eliteRings = inst(eliteGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), 64);
  const shieldCol = new THREE.Color();

  const bosses = buildBosses();
  for (const b of new Set(bosses)) {
    b.root.visible = false;
    root.add(b.root);
  }
  const peg = buildPegasus();
  peg.root.visible = false;
  peg.root.rotation.order = "YXZ";
  root.add(peg.root);

  // ---- pooled VFX
  const pools = new Map<number, Pool>();
  const pool = (kind: number, n: number, make: (i: number) => THREE.Object3D, upd: Pool["upd"]) => {
    const items: THREE.Object3D[] = [];
    for (let i = 0; i < n; i++) {
      const it = make(i);
      it.visible = false;
      root.add(it);
      items.push(it);
    }
    pools.set(kind, { items, used: 0, upd });
  };
  const matOf = (obj: THREE.Object3D) => (obj as THREE.Mesh).material as THREE.MeshBasicMaterial;
  /** Additive material whose vertex colours act as brightness, for gradient glows. */
  const addV = (color = 0xffffff) => new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending });
  /** Brighter per-element tints for glows (the obsidian palette colour is too dark to glow). */
  const TINT = [0x9fd8ff, 0xffd866, 0x6f8cff, 0xb46cff, 0xff5a4a, 0x7dffa0, 0xffffff, 0xf0c070];
  // soft light blooms, re-assigned every frame to projectiles and impacts
  // Billboard halos share one draw call rather than one transparent sprite per glow.
  const haloOpacity = new THREE.InstancedBufferAttribute(new Float32Array(HALOS), 1);
  const haloGeo = new THREE.PlaneGeometry(1, 1);
  haloGeo.setAttribute("aOpacity", haloOpacity);
  const halos = inst(haloGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aOpacity; varying vec2 vUv; varying vec3 vC; varying float vO;
      void main(){ vUv=uv; vC=instanceColor; vO=aOpacity; vec4 mv=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
      mv.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz)); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vC; varying float vO; void main(){ float d=length(vUv-.5)*2.; if(d>1.)discard;
      float a=pow(max(0.,1.-d),3.); gl_FragColor=vec4(vC,a*vO); }`,
  }), HALOS);
  for (let i = 0; i < HALOS; i++) halos.setColorAt(i, col.setRGB(1, 1, 1));
  halos.renderOrder = 3;
  let hi = 0;
  const halo = (x: number, y: number, z: number, size: number, c: number, op = 0.7) => {
    if (hi >= HALOS || size <= 0.01) return;
    o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.setScalar(size); o.updateMatrix();
    halos.setMatrixAt(hi, o.matrix); halos.setColorAt(hi, tint.set(TINT[c] ?? 0xffffff));
    haloOpacity.setX(hi++, op);
  };
  // spiral arms, for vortexes and storm domains
  const swirlTex = (() => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    const x = cv.getContext("2d")!;
    x.translate(128, 128);
    for (let arm = 0; arm < 5; arm++) {
      for (let i = 0; i < 70; i++) {
        const k = i / 70, a = (arm * TAU) / 5 + k * 4.4, r = 8 + k * 114;
        x.fillStyle = `rgba(255,255,255,${((1 - k) * 0.45).toFixed(3)})`;
        x.beginPath();
        x.arc(Math.cos(a) * r, Math.sin(a) * r, 2 + (1 - k) * 8, 0, TAU);
        x.fill();
      }
    }
    return new THREE.CanvasTexture(cv);
  })();
  const swirl = (color: number, r: number) => {
    const me = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ map: swirlTex, color, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending }));
    me.rotation.x = -PI / 2;
    return me;
  };
  // Gilgamesh's treasure and dome share bounded GPU instance pools.
  const GOLD=0xffd257,PALE=0xfff4c8,DEEP=0xd99a2a;
  const geoOf=(b:PB,kind:"lit"|"glow"="lit")=>{const geo=b.geometry(kind);if(!geo)throw new Error("Missing Gilgamesh geometry");return geo;};
  // Harta GOB yang sama dengan boss Gilgamesh (pedang, tombak, flamberge, kapak ganda) — lihat treasury.ts
  const weaponGeos=treasureGeometries().slice(0,4);
  // Worst-case RNG may select the same weapon for all 250 shots.
  const blades=weaponGeos.map(geo=>inst(geo,m.lit,GIL_E.weapons));
  // Aura emas membungkus setiap senjata harta (seperti Gate of Babylon raksasa)
  const gobAuraMat=goldAuraMaterial(0.4);
  const bladeAura=weaponGeos.map(geo=>inst(geo,gobAuraMat,GIL_E.weapons));
  const swordGeo=weaponGeos[0];if(!swordGeo)throw new Error("Missing golden sword");
  const goldSwords=inst(swordGeo,m.lit,24);
  const goldSwordAura=inst(swordGeo,gobAuraMat,24);
  const portalGeo=geoOf(new PB().add(tor(1,0.11,TAU,28),GOLD,Z,Z,1,"glow").add(tor(0.72,0.04,TAU,24),PALE,Z,Z,1,"glow").add(tor(0.45,0.03,TAU,20),GOLD,Z,Z,1,"glow"),"glow");
  const portalDisc=new THREE.CircleGeometry(0.95,24);
  const portals=inst(portalGeo,m.glow,256);
  const portalCores=inst(portalDisc,fxMat(0xffc94a,0.6,true),256);
  const bloomSource=glowSprite(GOLD,1);
  const portalBlooms=inst(new THREE.PlaneGeometry(5,5),new THREE.MeshBasicMaterial({map:bloomSource.material.map,color:GOLD,transparent:true,opacity:0.48,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false}),256);bloomSource.material.dispose();
  const linkMat=new THREE.MeshToonMaterial({color:0xe8dcb0,gradientMap:m.grad,transparent:true,opacity:1});
  const linkGeo=new THREE.TorusGeometry(0.16,0.045,5,10);
  const links=inst(linkGeo,linkMat,GIL_R.chains*48);
  const linkAura=inst(linkGeo,goldAuraMaterial(0.35),GIL_R.chains*48);
  // Lilitan Enkidu (REVISI): rantai melilit spiral di tubuh target + segel cahaya emas di tiap lilitan
  const COIL_MAX=900;
  const coilLinks=inst(linkGeo,linkMat,COIL_MAX);
  const coilAura=inst(linkGeo,goldAuraMaterial(0.45),COIL_MAX);
  const coilSealMat=fxMat(GOLD,0.8,true);
  const coilSeals=inst(new THREE.TorusGeometry(1,0.035,5,40),coilSealMat,16);
  const spearMat=fxMat(GOLD,1);
  const spears=inst(geoOf(new PB().aim(crystal(0.16,0.8,4,0.2),0xffffff,Z,[0,0,1],1,"glow").aim(shard(0.12,0.3),0xffffff,[0,0,0.1],[0.8,0,-1],1,"glow").aim(shard(0.12,0.3),0xffffff,[0,0,0.1],[-0.8,0,-1],1,"glow"),"glow"),spearMat,GIL_R.chains);
  const eaCharge=new THREE.Group();root.add(eaCharge);
  const eaTip=heroes[4]?.root.getObjectByName("ea-charge-tip");const eaPoint=new THREE.Vector3();
    // Petir dibuat lebih tipis (core: 0.018, glow: 0.075) agar tampak seperti sambaran filamen listrik tajam
    // 18 Busur petir tebal dan gahar mengitari Ea saat diangkat
  const eaArcs = Array.from({ length: 18 }, () => {
    const core = createBolt(0xfffaea, 0.052);       // Inti petir tebal putih-emas menyala
    const glow = createBolt(0xff1808, 0.24, true);  // Selubung aura merah crimson tebal membara
    glow.mesh.material.depthTest = false;
    core.mesh.material.depthTest = false;
    glow.mesh.renderOrder = 8;
    core.mesh.renderOrder = 9;
    eaCharge.add(glow.mesh, core.mesh);
    return { core, glow };
  });


  pool(FX.GATE,12,()=>{const g=new THREE.Group();g.add(new THREE.Mesh(portalGeo,m.glow),new THREE.Mesh(portalDisc,fxMat(0xffc94a,0.5,true)));return g;},(ob,f,k,t)=>{
    ob.position.set(f.x,f.y,f.z);ob.rotation.set(0,f.yaw,t*3);ob.scale.setScalar(f.r*Math.sin(Math.min(1,k*1.2)*PI)+0.01);halo(f.x,f.y,f.z,2.2*(1-k),1,0.6);
  });
    // --- Retakan tanah & badai petir pasca dentuman Ea ---
  const crackGeo = (() => {
    const cb = new PB();
    for (let i = 0; i < 18; i++) {
      let a = (i * TAU) / 18 + Math.sin(i * 7.1) * 0.2, rr = 0.6;
      while (rr < 24) {
        const len = 1.3 + ((Math.sin(i * 31 + rr) + 1) * 0.95);
        const w = 0.26 * (1 - rr / 28);
        cb.add(new THREE.PlaneGeometry(w, len), 0xffffff, [Math.cos(a) * (rr + len / 2), 0, Math.sin(a) * (rr + len / 2)], [-PI / 2, 0, -a + PI / 2], 1, "glow");
        rr += len * 0.95;
        a += Math.sin(i * 3.3 + rr) * 0.18;
      }
    }
    return cb.geometry("glow")!;
  })();

      // FX.CRACKS: Retakan pola merah + lingkaran pusat kecil + petir tipis merambat dari tengah
  pool(FX.CRACKS, 1, () => {
    const g = new THREE.Group();
    // 1. Pola retakan tanah merah membara
    const baseMesh = new THREE.Mesh(crackGeo, addV(0xff140c));
    const coreMesh = new THREE.Mesh(crackGeo, addV(0xff8822));
    coreMesh.scale.set(0.92, 1, 0.92);
    coreMesh.position.y = 0.02;
    g.add(baseMesh, coreMesh);

    // 2. Lingkaran cincin kecil tipis di pusat retakan
    const ringGeo = new THREE.RingGeometry(0.7, 0.86, 32);
    const centerRing = new THREE.Mesh(ringGeo, addV(0xff2515));
    centerRing.rotation.x = -PI / 2;
    centerRing.position.y = 0.03;
    g.add(centerRing);

    // 3. 16 Busur petir tipis halus merambat dari pusat ke arah luar
    const groundArcs = Array.from({ length: 16 }, () => {
      const glow = createBolt(0xff160b, 0.045, true);
      const core = createBolt(0xfff2e0, 0.014, true);
      // (depthTest tetap aktif: retakan tidak lagi tembus terlihat di atas karakter / dinding)
      glow.mesh.renderOrder = 8;
      core.mesh.renderOrder = 9;
      g.add(glow.mesh, core.mesh);
      return { glow, core };
    });

    g.userData["cracksFx"] = { baseMesh, coreMesh, centerRing, groundArcs };
    return g;
  }, (ob, f, k, t) => {
    ob.position.set(f.x, 0.08, f.z);
    ob.rotation.y = f.yaw;
    const grow = Math.min(1, f.t / 0.25);
    ob.scale.set(grow, 1, grow);

    const fade = Math.max(0, 1 - Math.pow(k, 2.5));
    const fx = ob.userData["cracksFx"] as {
      baseMesh: THREE.Mesh;
      coreMesh: THREE.Mesh;
      centerRing: THREE.Mesh;
      groundArcs: { glow: ReturnType<typeof createBolt>; core: ReturnType<typeof createBolt> }[];
    };

    const pulse = 0.75 + Math.sin(t * 16) * 0.25;
    matOf(fx.baseMesh).opacity = fade * 0.95;
    matOf(fx.coreMesh).opacity = fade * pulse;
    matOf(fx.centerRing).opacity = fade * (0.8 + Math.sin(t * 22) * 0.2);

    // Petir tipis merambat dari lingkaran tengah keluar menyusuri pola retakan merah
    fx.groundArcs.forEach(({ glow, core }, i) => {
      const progress = ((t * 2.2 + i * 0.0625) % 1);
      const startR = 0.8 + progress * 13 * grow;
      const segLen = (1.4 + Math.sin(t * 16 + i) * 0.6) * grow;
      const endR = startR + segLen;
      const angle = (i * TAU) / 16 + Math.sin(i * 3.7 + Math.floor(t * 12)) * 0.14;

      const x1 = Math.cos(angle) * startR;
      const z1 = Math.sin(angle) * startR;
      const x2 = Math.cos(angle) * endR;
      const z2 = Math.sin(angle) * endR;

      // Petir tipis super halus (core: 0.014, glow: 0.045)
      glow.set(x1, 0.06, z1, x2, 0.06, z2, 0.9 * fade, 0.045);
      core.set(x1, 0.06, z1, x2, 0.06, z2, 1.0 * fade, 0.014);

      const spark = Math.sin(t * 36 + i * 7) > -0.1 ? 1 : 0.2;
      matOf(glow.mesh).opacity = fade * spark * 0.8;
      matOf(core.mesh).opacity = fade * spark;
    });

    halo(f.x, 0.15, f.z, 16 * fade, 1.4, 0.45);
    if (Math.random() < 0.65) {
      const ra = Math.random() * TAU, dist = Math.random() * 14 * grow;
      emit(4, f.x + Math.cos(ra) * dist, 0.08 + Math.random() * 0.6, f.z + Math.sin(ra) * dist, 1.8, 2.0, 0, 0.3, 0.18);
    }
  });

  // FX.RUPTURE: Pusaran atmosfer sebelum ledakan + sambaran dari langit ke Ea
  pool(FX.RUPTURE, 1, () => {
    const g = new THREE.Group();
    const layers: [number, number, number, boolean][] = [[19, 4, 0x150307, false], [15, 3, 0xff2a14, true], [10, 1.6, 0xff8a5a, true]];
    for (const [top, bot, c, add] of layers) {
      const geo = new THREE.CylinderGeometry(top, bot, 34, 28, 6, true);
      geo.translate(0, 17, 0);
      const me = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: swirlTex, color: c, transparent: true, opacity: add ? 0.75 : 0.55, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
      g.add(me);
    }
    g.add(swirl(0xff2a14, 18));
    const beam = createBolt(0xffe3bd, 0.36), beamGlow = createBolt(0xff2518, 1.15, true);
    g.add(beamGlow.mesh, beam.mesh);
    const forks = Array.from({ length: 8 }, () => {
      const arc = createBolt(0xff5235, 0.12, true);
      g.add(arc.mesh);
      return arc;
    });
    g.userData["release"] = { beam, beamGlow, forks };
    return g;
  }, (ob, f, k, t) => {
    ob.position.set(f.x, 0, f.z);
    const grow = Math.min(1, f.t / 0.28);
    ob.scale.set(0.3 + grow * 0.7, grow, 0.3 + grow * 0.7);
    ob.children.forEach((c, i) => {
      if (i > 3) return;
      c.rotation.y = t * (i % 2 ? -5 : 7) * (i + 1) * 0.4;
      matOf(c).opacity = (i === 3 ? 0.9 : i === 0 ? 0.55 : 0.75) * Math.min(1, (1 - k) * 3);
    });
    const disc = ob.children[3];
    if (disc) disc.position.y = 0.12;

    const release = ob.userData["release"] as { beam: ReturnType<typeof createBolt>; beamGlow: ReturnType<typeof createBolt>; forks: ReturnType<typeof createBolt>[] };
    const width = ob.scale.x, height = Math.max(0.01, ob.scale.y);
    const x = (f.x2 - f.x) / width, y = f.y2 / height, z = (f.z2 - f.z) / width;
    const flash = Math.max(0, 1 - f.t / 0.85);

    release.beam.set(x, y, z, 0, 0.4, 0, 1.8, 0.38);
    release.beamGlow.set(x, y, z, 0, 0.4, 0, 2.2, 1.3);
    matOf(release.beam.mesh).opacity = flash;
    matOf(release.beamGlow.mesh).opacity = flash * 0.7;

    release.forks.forEach((arc, i) => {
      // 8 cabang petir tersebar rata (simetris) dari langit ke tepi pusaran
      const a = (i * TAU) / 8 + t * 0.4;
      arc.set(Math.cos(a) * 7, 21, Math.sin(a) * 7, Math.cos(a + 0.5) * 13, 0.2, Math.sin(a + 0.5) * 13, 1.6);
      matOf(arc.mesh).opacity = Math.min(1, (1 - k) * 3) * (0.55 + Math.sin(t * 25 + i) * 0.2);
    });

    halo(f.x, 6, f.z, 26 * (1 - k), 4, 0.6);
    if (Math.random() < 0.8) {
      const a = Math.random() * TAU, rr = Math.random() * 10;
      emit(4, f.x + Math.cos(a) * rr, Math.random() * 14, f.z + Math.sin(a) * rr, 2, 6, 0, 0.5, 0.35);
    }
  });

  // tapered crescent, bright on its outer edge and fading inward
  const crescentGeo = (() => {
    const N = 32, pos: number[] = [], cl: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const k = i / N, a = -PI / 2 - 1.45 + k * 2.9, tp = Math.sin(k * PI) ** 0.7, ri = 1 - 0.7 * tp;
      pos.push(Math.cos(a) * 1.04, 0, -Math.sin(a) * 1.04, Math.cos(a) * ri, 0, -Math.sin(a) * ri);
      cl.push(tp, tp, tp, 0, 0, 0);
      if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(cl, 3));
    geo.setIndex(idx);
    return geo;
  })();
  // shockwave band: bright rim, fading towards the centre
  const waveGeo = new THREE.RingGeometry(0.3, 1, 48, 3);
  {
    const ps = waveGeo.getAttribute("position"), cl = new Float32Array(ps.count * 3);
    for (let i = 0; i < ps.count; i++) {
      const v = ((Math.hypot(ps.getX(i), ps.getY(i)) - 0.3) / 0.7) ** 2.2;
      cl[i * 3] = cl[i * 3 + 1] = cl[i * 3 + 2] = v;
    }
    waveGeo.setAttribute("color", new THREE.BufferAttribute(cl, 3));
    waveGeo.rotateX(-PI / 2);
  }

  const slashGeo = new THREE.RingGeometry(0.88, 1, 28, 1, -PI / 2 - 1.3, 2.6);
  slashGeo.rotateX(-PI / 2);
  pool(FX.SLASH, 6, () => {
    const g = new THREE.Group();
    const tilt = new THREE.Group();
    tilt.add(new THREE.Mesh(slashGeo, fxMat(0xffffff)), new THREE.Mesh(crescentGeo, addV()));
    g.add(tilt);
    return g;
  }, (ob, f, k) => {
    const me = ob.children[0]!;
    const mt = matOf(me.children[0]!);
    const gl = matOf(me.children[1]!);
    gl.color.set(TINT[f.c] ?? 0xffffff);
    gl.opacity = (1 - k) ** 0.6;
    ob.position.set(f.x, f.y, f.z);
    const dir = f.v === 1 ? -1 : 1;
    ob.rotation.y = f.yaw + (f.v === 3 ? k * TAU * 2 : (1 - 2 * ease(k)) * dir);
    me.rotation.z = f.v === 0 ? 0.6 : f.v === 1 ? -0.6 : 0;
    ob.scale.setScalar(f.r);
    mt.color.set(f.c === 2 ? 0xc4d6ff : 0xffffff);
    mt.opacity = 0.9 * (1 - k);
  });

  const ringGeo = new THREE.RingGeometry(0.8, 1, 48);
  ringGeo.rotateX(-PI / 2);
  pool(FX.RING, 16, () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(ringGeo, fxMat(0xffffff)), new THREE.Mesh(waveGeo, addV()));
    return g;
  }, (ob, f, k) => {
    ob.position.set(f.x, 0.06, f.z);
    ob.scale.setScalar(f.r * (0.15 + 0.85 * ease(k)));
    const mt = matOf(ob.children[0]!);
    mt.color.set(PALETTE[f.c] ?? 0xffffff);
    mt.opacity = 0.9 * (1 - k);
    const wv = matOf(ob.children[1]!);
    wv.color.set(TINT[f.c] ?? 0xffffff);
    wv.opacity = 0.8 * (1 - k);
  });

  // FX.QUAKE: hentakan gempa — gelombang debu, cincin kejut & bongkahan batu terlempar (pengganti retakan merah di boss)
  const rockGeo = new THREE.DodecahedronGeometry(0.16, 0);
  const dustGeo = new THREE.RingGeometry(0.25, 1, 40); dustGeo.rotateX(-PI / 2);
  pool(FX.QUAKE, 8, () => {
    const g = new THREE.Group();
    const dust = new THREE.Mesh(dustGeo, fxMat(0xcdb48a, 0.6));
    const wave = new THREE.Mesh(ringGeo, fxMat(0xffffff, 1, true));
    const rockMat = new THREE.MeshToonMaterial({ color: 0x9a7f5e, gradientMap: m.grad, transparent: true });
    const rocks = new THREE.Group();
    for (let i = 0; i < 12; i++) rocks.add(new THREE.Mesh(rockGeo, rockMat));
    g.add(dust, wave, rocks);
    return g;
  }, (ob, f, k) => {
    ob.position.set(f.x, 0.05, f.z);
    const [dust, wave, rocks] = ob.children as [THREE.Mesh, THREE.Mesh, THREE.Group];
    dust.scale.setScalar(f.r * (0.35 + 0.85 * ease(k)));
    const dm = matOf(dust); dm.color.set(0xcdb48a).lerp(tint.set(PALETTE[f.c] ?? 0xffffff), 0.3); dm.opacity = 0.55 * (1 - k);
    wave.scale.setScalar(f.r * (0.2 + 1.05 * ease(Math.min(1, k * 1.7))));
    const wm = matOf(wave); wm.color.set(TINT[f.c] ?? 0xffffff); wm.opacity = 0.6 * Math.max(0, 1 - k * 1.6);
    const rm = (rocks.children[0] as THREE.Mesh).material as THREE.MeshToonMaterial;
    rm.color.set(0x9a7f5e).lerp(tint.set(PALETTE[f.c] ?? 0xffffff), 0.25); rm.opacity = Math.min(1, (1 - k) * 3);
    rocks.children.forEach((rk, i) => {
      const a = f.yaw + (i / 12) * TAU + Math.sin(i * 12.9) * 0.3, sp = 0.55 + ((i * 37) % 10) / 22;
      const d = f.r * (0.2 + 0.75 * sp * ease(k)), up = Math.min(1, k * 1.25);
      rk.position.set(Math.cos(a) * d, Math.max(0, Math.sin(up * PI) * (1.2 + f.r * 0.18) * sp), Math.sin(a) * d);
      rk.rotation.set(k * 9 + i, k * 7 + i * 2, 0);
      rk.scale.setScalar((0.6 + sp * 0.7) * Math.min(1.2, f.r / 8 + 0.4));
    });
    halo(f.x, 0.6, f.z, f.r * 0.9 * (1 - k), f.c, 0.25);
  });
  // FX.SANDSTORM (REVISI 3): pusaran pasir LEBAR yang menempel di tanah (tanpa corong tinggi) — piringan pasir
  // berpilin, dinding-dinding pasir rendah berbentuk spiral, butiran pasir jelas tersedot ke pusat, kepulan debu di tepi.
  const sandRibbonGeo = (() => {
    const N = 48, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, th = u * 3.4, rr = 0.06 + 0.94 * u, h = 0.04 + 0.26 * u;
      const x = Math.cos(th) * rr, z = Math.sin(th) * rr;
      pos.push(x, 0, z, x, h, z); uv.push(u, 0, u, 1);
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  })();
  const sandWallTex = (() => {
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 64;
    const x = cv.getContext("2d")!;
    for (let i = 0; i < 1400; i++) {
      const u = Math.random(), v = Math.random() ** 1.6, edge = Math.min(1, u * 6, (1 - u) * 3);
      x.fillStyle = `rgba(255,${200 + Math.random() * 55 | 0},${140 + Math.random() * 80 | 0},${((1 - v) * edge * 0.55).toFixed(3)})`;
      x.fillRect(u * 256, (1 - v) * 64, 2 + Math.random() * 5, 1 + Math.random() * 2);
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const dustTex = (() => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 128;
    const x = cv.getContext("2d")!;
    for (let i = 0; i < 26; i++) {
      const px = 64 + (Math.random() - 0.5) * 60, py = 64 + (Math.random() - 0.5) * 50, rr = 14 + Math.random() * 26;
      const gr = x.createRadialGradient(px, py, 0, px, py, rr);
      gr.addColorStop(0, "rgba(255,240,215,0.22)"); gr.addColorStop(1, "rgba(255,240,215,0)");
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const GRAINS = 320, PUFFS = 16, ARMS = 7;
  const R_ = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  pool(FX.SANDSTORM, 2, () => {
    const g = new THREE.Group();
    const floor = swirl(0x4a2f12, 1); floor.position.y = 0.05; (floor.material as THREE.MeshBasicMaterial).blending = THREE.NormalBlending;
    const mid = swirl(0xffb24a, 1); mid.position.y = 0.07;
    const core = swirl(0xfff0c8, 1); core.position.y = 0.09;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 72).rotateX(-PI / 2), fxMat(0xf3cf8a, 0.5, true)); ring.position.y = 0.08;
    const wallMat = new THREE.MeshBasicMaterial({ map: sandWallTex, color: 0xe9b874, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const arms = Array.from({ length: ARMS }, (_, i) => { const m = new THREE.Mesh(sandRibbonGeo, wallMat); m.rotation.y = (i / ARMS) * TAU; return m; });
    const armG = new THREE.Group(); armG.add(...arms);
    const grains = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.11), new THREE.MeshBasicMaterial({ color: 0xf6d59a, transparent: true, fog: false }), GRAINS);
    grains.frustumCulled = false;
    const puffMat = new THREE.SpriteMaterial({ map: dustTex, color: 0xd9b07a, transparent: true, opacity: 0.5, depthWrite: false, fog: false });
    const puffs = Array.from({ length: PUFFS }, () => new THREE.Sprite(puffMat));
    g.add(floor, mid, core, ring, armG, grains, ...puffs);
    g.userData["v"] = { floor, mid, core, ring, armG, wallMat, grains, puffs, puffMat };
    return g;
  }, (ob, f, k, t) => {
    const u = ob.userData["v"] as { floor: THREE.Mesh; mid: THREE.Mesh; core: THREE.Mesh; ring: THREE.Mesh; armG: THREE.Group; wallMat: THREE.MeshBasicMaterial; grains: THREE.InstancedMesh; puffs: THREE.Sprite[]; puffMat: THREE.SpriteMaterial };
    ob.position.set(f.x, 0, f.z);
    const fade = Math.min(1, f.t / 0.45) * Math.min(1, (f.dur - f.t) / 0.6), R = f.r * (0.35 + 0.65 * ease(Math.min(1, f.t / 0.6)));
    u.floor.scale.setScalar(R * 1.08); u.floor.rotation.z = -t * 0.9; matOf(u.floor).opacity = 0.8 * fade;
    u.mid.scale.setScalar(R); u.mid.rotation.z = -t * 1.8; matOf(u.mid).opacity = 1.0 * fade;
    u.core.scale.setScalar(R * 0.42); u.core.rotation.z = -t * 3.6; matOf(u.core).opacity = 0.8 * fade;
    u.ring.scale.setScalar(R); matOf(u.ring).opacity = (0.35 + Math.sin(t * 5) * 0.1) * fade;
    u.armG.scale.set(R, 2.6 + Math.sin(t * 3) * 0.25, R); u.armG.rotation.y = t * 1.5; u.wallMat.opacity = 0.95 * fade;
    // butiran pasir: berputar & tersedot ke pusat, rendah dekat tanah, naik sedikit di tengah
    for (let i = 0; i < GRAINS; i++) {
      const s1 = R_(i), s2 = R_(i + 101), s3 = R_(i + 211);
      const p = (s2 + t * (0.28 + s3 * 0.2)) % 1, rr = R * (1 - p) * (0.15 + 0.85 * s1 ** 0.3) + 0.4;
      const a = s1 * TAU + p * 5.5 + t * 0.6;
      o.position.set(Math.cos(a) * rr, 0.1 + s3 * 0.5 * (1 - p) + p * p * 1.4 * s3, Math.sin(a) * rr);
      o.rotation.set(t * 4 + i, t * 3 + s1 * 6, 0);
      o.scale.setScalar((0.6 + s3 * 1.1) * fade);
      o.updateMatrix(); u.grains.setMatrixAt(i, o.matrix);
    }
    u.grains.instanceMatrix.needsUpdate = true; matOf(u.grains).opacity = fade;
    // kepulan debu bergulung di tepi pusaran
    u.puffs.forEach((sp, i) => {
      const a = (i / PUFFS) * TAU + t * 0.7, rr = R * (0.85 + Math.sin(t * 1.3 + i) * 0.08);
      sp.position.set(Math.cos(a) * rr, 0.6 + Math.sin(t * 2 + i) * 0.2, Math.sin(a) * rr);
      sp.scale.setScalar((3.2 + Math.sin(t * 1.7 + i * 2) * 0.6) * (0.5 + 0.5 * fade));
    });
    u.puffMat.opacity = 0.55 * fade;
    if (Math.random() < 0.9) {
      const a = Math.random() * TAU, rr = R * (0.4 + Math.random() * 0.6);
      emit(7, f.x + Math.cos(a) * rr, 0.15 + Math.random() * 0.6, f.z + Math.sin(a) * rr, 2, 1.2, -0.1, 0.7, 0.18);
    }
    halo(f.x, 0.5, f.z, R * 1.6 * fade, 7, 0.3);
  });
  // FX.EARTHWALL: lempeng batu muncul dari tanah mengelilingi Ali saat E
  const slabGeo = new THREE.BoxGeometry(0.75, 1.5, 0.22); slabGeo.translate(0, 0.75, 0);
  pool(FX.EARTHWALL, 2, () => {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0xb08850, gradientMap: m.grad, transparent: true });
    for (let i = 0; i < 8; i++) g.add(new THREE.Mesh(slabGeo, mat));
    return g;
  }, (ob, f, k) => {
    ob.position.set(f.x, 0, f.z);
    const rise = ease(Math.min(1, k * 3)), sink = k > 0.7 ? (k - 0.7) / 0.3 : 0;
    ob.children.forEach((sl, i) => {
      const a = f.yaw + (i / 8) * TAU;
      sl.position.set(Math.sin(a) * f.r, -1.6 + 1.6 * rise - 1.6 * sink, Math.cos(a) * f.r);
      sl.rotation.set(-0.18, a, 0);
    });
    ((ob.children[0] as THREE.Mesh).material as THREE.MeshToonMaterial).opacity = 1 - sink;
  });

  pool(FX.LANCE, 18, () => lanceModel(false), (ob, f, k) => {
    const fall = Math.min(f.t / 0.4, 1);
    ob.position.set(f.x, (1 - fall * fall) * 24 - 0.4, f.z);
    ob.rotation.set(0.15 * Math.sin(f.yaw * 3), f.yaw, 0.15 * Math.cos(f.yaw * 5));
    ob.scale.setScalar(k > 0.8 ? (1 - k) * 5 : 1);
    if (fall >= 1 && f.t < 0.75) halo(f.x, 0.5, f.z, 6 * (1 - (f.t - 0.4) / 0.35), 0, 0.8);
  });
  pool(FX.GLANCE, 1, () => lanceModel(true), (ob, f, k, t) => {
    const fall = Math.min(f.t / 0.55, 1);
    ob.position.set(f.x, (1 - fall * fall) * 45 - 1.5, f.z);
    ob.rotation.y = t * 2;
    ob.scale.setScalar(4.2 * (k > 0.85 ? (1 - k) / 0.15 : 1));
    halo(f.x, ob.position.y + 3, f.z, fall < 1 ? 14 : 26 * Math.max(0, 1 - (f.t - 0.55) / 0.6), 0, 0.85);
  });
  pool(FX.SKYHALO, 1, () => {
    const pb = new PB().add(tor(1, 0.03, TAU, 40), 0xffffff, Z, [PI / 2, 0, 0], 1, "glow").add(tor(0.72, 0.02, TAU, 32), 0xcfeeff, Z, [PI / 2, 0, 0], 1, "glow").add(tor(1.15, 0.012, TAU, 40), 0x9fd4ff, Z, [PI / 2, 0, 0], 1, "glow");
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12;
      pb.aim(shard(0.07, i % 3 === 0 ? 0.6 : 0.3), 0xf2faff, [Math.cos(a), 0, Math.sin(a)], [Math.cos(a), 0, Math.sin(a)], 1, "glow");
      pb.aim(shard(0.05, 0.28), 0xcfeeff, [Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72], [-Math.cos(a), 0, -Math.sin(a)], 1, "glow");
      if (i % 3 === 0) pb.aim(shard(0.09, 0.7), 0xf2faff, [Math.cos(a), 0, Math.sin(a)], [Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3], 1, "glow");
    }
    pb.add(new THREE.CircleGeometry(1, 40), 0xbfe6ff, Z, [PI / 2, 0, 0], 1, "ice");
    return pb.build();
  }, (ob, f, k, t) => {
    ob.position.set(f.x, f.y, f.z);
    ob.rotation.y = t * 0.8;
    ob.scale.setScalar(f.r * ease(Math.min(f.t / 0.5, 1)) * (k > 0.9 ? (1 - k) * 10 : 1));
  });
  const hailGeo = new THREE.CylinderGeometry(1, 1, 7, 32, 1, true);
  hailGeo.translate(0, 3.5, 0);
  pool(FX.HAIL, 1, () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(hailGeo, fxMat(0xa8ffd8, 0.12)));
    const ring = new THREE.Mesh(ringGeo, fxMat(0x7dffb0, 0.8));
    ring.position.y = 0.05;
    g.add(ring);
    return g;
  }, (ob, f, k) => {
    ob.position.set(f.x, 0, f.z);
    ob.scale.set(f.r, 1, f.r);
    matOf(ob.children[0]!).opacity = 0.14 * Math.min(1, (1 - k) * 6);
    for (let i = 0; i < 2; i++) {
      const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * f.r;
      emit(Math.random() < 0.5 ? 5 : 0, f.x + Math.cos(a) * r, 6 + Math.random() * 2, f.z + Math.sin(a) * r, 1, 0.2, -14, 0.9, 0.26);
    }
  });
  pool(FX.MOUNTAIN, CAP_Q.count, (i) => boulderModel(i + 1), (ob, f, k, t) => {
    const fall = Math.min(f.t / CAP_Q.fall, 1);
    const standing = f.t >= CAP_Q.fall;
    const y = (1 - fall * fall) * 32;
    ob.position.set(f.x, y, f.z);
    ob.rotation.set((1 - fall) * 0.15, f.yaw, (1 - fall) * 0.12);
    const pulse = standing ? 1 + Math.sin(t * 5 + f.yaw) * 0.008 : 1;
    ob.scale.setScalar(f.r * pulse);
    halo(f.x, standing ? 1.8 : y + 1, f.z, standing ? 10 + Math.sin(t * 4) * 1.5 : 5, 0, standing ? 0.5 : 0.4);
    emit(0, f.x + (Math.random() - 0.5) * f.r, standing ? Math.random() * 3.5 : y + 0.5, f.z + (Math.random() - 0.5) * f.r, standing ? 3 : 2, 1.5, standing ? 1.4 : 0, 0.5, 0.24);
    if (standing && k < 0.98 && Math.random() < 0.35) emit(6, f.x, 0.3, f.z, 2, 4, 0, 0.6, 0.3);
  });
  // Shorter overlapping fractured ridges, with the same 5:2 obsidian/ice colour balance.
  pool(FX.OBSPIKES, 6, (i) => {
    const Q = (j: number) => {
      const v = Math.sin((j + i * 19) * 53.17) * 43758.5453;
      return v - Math.floor(v);
    };
    const geos: THREE.BufferGeometry[] = [];
    const glowPb = new PB();
    const up = new THREE.Vector3(0, 1, 0);
    for (let j = 0; j < 30; j++) {
      const a = j * 2.39996 + Q(j) * 0.5;
      const r = Math.sqrt(j / 30) * 4.5;
      const len = (1.8 + Q(j + 7) * 2.6) * (1.2 - r / 14);
      const lean = 0.14 + Q(j + 9) * 0.46;
      const p = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
      const d = new THREE.Vector3(Math.cos(a) * lean, 1, Math.sin(a) * lean).normalize();
      const geo = obsidianSpire(0.4 + Q(j + 3) * 0.38, len, 5, 0.72 + Q(j + 5) * 0.35);
      geo.applyMatrix4(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(up, d), new THREE.Vector3(1, 1, 1)));
      geos.push(geo);
      if (j % 2 === 0) glowPb.aim(crystal(0.085, len * 0.24, 4, 0.16), 0x8ceaff, [p.x, 0, p.z], [d.x, d.y, d.z], 1, "glow");
    }
    const g = new THREE.Group();
    const merged = mergeGeometries(geos);
    if (merged) g.add(new THREE.Mesh(merged, m.lit));
    glowPb.build(g);
    return g;
  }, (ob, f, k) => {
    const grow = ease(Math.min(f.t / 0.28, 1));
    const gone = k > 0.85 ? 1 - (k - 0.85) / 0.15 : 1;
    ob.position.set(f.x, 0, f.z);
    ob.rotation.y = f.yaw;
    ob.scale.set(f.r, f.r * grow * gone, f.r);
    halo(f.x, 0.8, f.z, 18 * gone, 0, 0.4 + 0.1 * Math.sin(f.t * 9));
    if (Math.random() < 0.7) {
      const a = Math.random() * TAU, r = 2 + Math.random() * CAP_Q.spikeR;
      emit(Math.random() < 0.65 ? 0 : 2, f.x + Math.cos(a) * r, 0.2, f.z + Math.sin(a) * r, 1, 1.8, 3, 0.8, 0.3);
    }
  });
  // ground sigil: Anastasya's ultimate, and her permafrost aura (v = 1) that follows her
  const sg = new PB();
  for (const [r0, r1, n] of [[0.965, 1, 72], [0.87, 0.885, 72], [0.5, 0.525, 48], [0.2, 0.215, 32]] as const) sg.add(new THREE.RingGeometry(r0, r1, n), 0xffffff, Z, [-PI / 2, 0, 0], 1, "glow");
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    const dx = -Math.sin(a), dz = -Math.cos(a);
    sg.add(new THREE.PlaneGeometry(0.016, 0.66), 0xcfeeff, [dx * 0.55, 0, dz * 0.55], [-PI / 2, 0, a], 1, "glow");
    sg.add(new THREE.RingGeometry(0.04, 0.055, 6), 0xffffff, [dx * 0.945, 0, dz * 0.945], [-PI / 2, 0, a], 1, "glow");
    for (const sgn of [-1, 1]) {
      for (const rad of [0.42, 0.68]) {
        const b = a + sgn * 0.9, len = rad * 0.26;
        sg.add(new THREE.PlaneGeometry(0.012, len), 0xcfeeff, [dx * rad - Math.sin(b) * len * 0.5, 0, dz * rad - Math.cos(b) * len * 0.5], [-PI / 2, 0, b], 1, "glow");
      }
    }
  }
  const sigilGeo = sg.geometry("glow")!;
  pool(FX.SIGIL, 5, () => new THREE.Mesh(sigilGeo, addV()), (ob, f, k, t) => {
    ob.position.set(f.x, 0.08, f.z);
    ob.rotation.y = t * (f.v ? 0.6 : 0.35) * (f.c === 2 ? -1 : 1);
    matOf(ob).color.set(f.c === 0 ? 0xffffff : TINT[f.c] ?? 0xffffff);
    ob.scale.setScalar(f.r * ease(Math.min(f.t / 0.5, 1)));
    matOf(ob).opacity = (f.v ? 0.6 + Math.sin(t * 3) * 0.12 : 0.95) * Math.min(1, (1 - k) * 10);
    if (f.v && Math.random() < 0.5) {
      const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * f.r;
      emit(Math.random() < 0.5 ? 6 : f.c, f.x + Math.cos(a) * r, 0.1, f.z + Math.sin(a) * r, 1, 0.6, 2.5, 0.8, 0.16);
    }
  });
  const beamGeo = new THREE.CylinderGeometry(1, 1, 60, 20, 1, true);
  beamGeo.translate(0, 30, 0);
  pool(FX.BEAM, 10, () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(beamGeo, fxMat(0xffffff, 0.4, true)), new THREE.Mesh(beamGeo, fxMat(0xffffff, 0.9, true)));
    g.children[1]!.scale.set(0.4, 1, 0.4);
    return g;
  }, (ob, f, k) => {
    ob.position.set(f.x, 0, f.z);
    const s = f.r * (0.35 + 0.65 * Math.sin(Math.min(k * 1.1, 1) * PI));
    ob.scale.set(s, 1, s);
    const fade = Math.sin(k * PI) ** 0.6;
    const outer = matOf(ob.children[0]!);
    outer.color.set(PALETTE[f.c] ?? 0xffffff);
    outer.opacity = 0.45 * fade;
    matOf(ob.children[1]!).opacity = 0.9 * fade;
    halo(f.x, 0.6, f.z, (4 + f.r * 4) * fade, f.c, 0.8);
  });
  // crystal spikes bursting out of the ground
  pool(FX.SPIKES, 20, (i) => {
    const pb = new PB();
    const Q = (j: number) => {
      const v = Math.sin((j + i * 13) * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    pb.aim(crystal(0.34, 2.6, 6, 0.22), 0xd8f1ff, Z, [0.1, 1, 0]);
    for (let j = 0; j < 6; j++) {
      const a = (j * TAU) / 6 + Q(j) * 0.6;
      const len = 1.1 + Q(j + 7) * 1.1;
      pb.aim(crystal(0.2 + Q(j + 3) * 0.1, len, 5, 0.25), j % 2 ? 0xa9dcff : 0xeaf7ff, [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3], [Math.cos(a) * 0.75, 1, Math.sin(a) * 0.75]);
    }
    return new THREE.Mesh(pb.geometry("lit")!, m.lit);
  }, (ob, f, k) => {
    const grow = ease(Math.min(f.t / 0.14, 1));
    const gone = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
    ob.position.set(f.x, 0, f.z);
    ob.rotation.y = f.yaw;
    ob.scale.set(f.r * (0.6 + 0.4 * grow), f.r * grow * gone, f.r * (0.6 + 0.4 * grow));
  });
  // ice lotus that blooms where the giant lance lands
  pool(FX.BLOOM, 1, () => {
    const g = new THREE.Group();
    const pb = new PB();
    pb.aim(crystal(0.9, 7.5, 6, 0.2), 0xf4fbff, Z, [0, 1, 0], 1, "glow").aim(crystal(1.5, 8.5, 6, 0.2), 0xcfeeff, Z, [0, 1, 0], 1, "ice");
    for (let ring = 0; ring < 3; ring++) {
      const n = [8, 10, 12][ring] ?? 8;
      const out = [0.45, 0.95, 1.7][ring] ?? 1;
      const len = [5.2, 5.6, 4.6][ring] ?? 5;
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n + ring * 0.3;
        const d: V3 = [Math.cos(a) * out, 1, Math.sin(a) * out];
        const p: V3 = [Math.cos(a) * (0.6 + ring * 0.9), 0, Math.sin(a) * (0.6 + ring * 0.9)];
        pb.aim(crystal(0.55, len, 5, 0.3, 0.5), ring === 1 ? 0xbfe6ff : 0xdff3ff, p, d, 1, "lit");
        pb.aim(crystal(0.8, len * 1.08, 5, 0.3, 0.5), 0xcfeeff, p, d, 1, "ice");
        if (i % 2 === 0) pb.aim(crystal(0.14, len * 1.15, 4, 0.3), 0xffffff, p, d, 1, "glow");
      }
    }
    pb.build(g);
    const glow = glowSprite(0xbfe6ff, 14, 0.6);
    glow.position.y = 3;
    g.add(glow);
    return g;
  }, (ob, f, k, t) => {
    const open = ease(Math.min(f.t / 0.4, 1));
    const gone = k > 0.82 ? 1 - (k - 0.82) / 0.18 : 1;
    ob.position.set(f.x, 0, f.z);
    ob.rotation.y = f.yaw + t * 0.25;
    ob.scale.set(0.3 + 0.7 * open, open * gone, 0.3 + 0.7 * open);
    if (Math.random() < 0.6) {
      const a = Math.random() * TAU, r = Math.random() * 6;
      emit(6, f.x + Math.cos(a) * r, 0.5 + Math.random() * 4, f.z + Math.sin(a) * r, 1, 1, 2, 0.8, 0.22);
    }
  });
  const domeGeo = new THREE.SphereGeometry(1, 28, 12, 0, TAU, 0, PI / 2);
  // shockwave shell: glows on its rim like an energy bubble
  const domeMat = () => new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uC: { value: new THREE.Color() }, uO: { value: 1 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uC; uniform float uO; varying vec3 vN; varying vec3 vV; void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uC, (.1 + pow(f, 2.2)) * uO); }`,
  });
  pool(FX.DOME, 5, () => new THREE.Mesh(domeGeo, domeMat()), (ob, f, k) => {
    ob.position.set(f.x, 0, f.z);
    ob.scale.setScalar(f.r * (0.1 + 0.9 * ease(k)));
    const u = ((ob as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;
    (u["uC"]!.value as THREE.Color).set(TINT[f.c] ?? 0xffffff);
    u["uO"]!.value = 1.1 * (1 - k) ** 1.5;
  });
  pool(FX.BOLT, 12, () => {
    const g = new THREE.Group();
    const a = createBolt(0xffffff, 0.05), b = createBolt(0xffffff, 0.2, true);
    g.add(b.mesh, a.mesh);
    g.userData["b"] = [a, b];
    return g;
  }, (ob, f, k) => {
    const [a, b] = ob.userData["b"] as ReturnType<typeof createBolt>[];
    if (!a || !b) return;
    a.set(f.x, f.y, f.z, f.x2, f.y2, f.z2, 0.9 * f.r, 0.06 * f.r);
    b.set(f.x, f.y, f.z, f.x2, f.y2, f.z2, 0.6 * f.r, 0.22 * f.r);
    matOf(a.mesh).color.set(f.c === 3 ? 0xf3e6ff : 0xffffff);
    matOf(a.mesh).opacity = 1 - k * k;
    matOf(b.mesh).color.set(TINT[f.c] ?? 0xffffff);
    matOf(b.mesh).opacity = 0.7 * (1 - k);
    halo(f.x2, f.y2, f.z2, 3.2 * f.r * (1 - k), f.c, 0.8);
  });
  const strikes: ReturnType<typeof createBolt>[] = [];
  pool(FX.STRIKE, 8, () => {
    const g = new THREE.Group();
    const a = createBolt(0xe9d4ff, 0.22), b = createBolt(0x8a3dff, 0.5, true);
    strikes.push(a, b);
    g.add(b.mesh, a.mesh);
    g.userData["b"] = [a, b];
    return g;
  }, (ob, f, k) => {
    const [a, b] = ob.userData["b"] as ReturnType<typeof createBolt>[];
    a?.set(f.x, 30, f.z, f.x, 0, f.z, 2.2);
    b?.set(f.x, 30, f.z, f.x, 0, f.z, 2.6);
    if (a) {
      matOf(a.mesh).opacity = 1 - k;
      matOf(a.mesh).color.set(f.c === 4 ? 0xffd0c8 : 0xe9d4ff);
    }
    if (b) {
      matOf(b.mesh).opacity = 0.6 * (1 - k);
      matOf(b.mesh).color.set(TINT[f.c] ?? 0x8a3dff);
    }
    halo(f.x, 0.8, f.z, 11 * (1 - k), f.c, 0.9);
    halo(f.x, 16, f.z, 7 * (1 - k), f.c, 0.5);
  });
  const pillarGeo = new THREE.CylinderGeometry(1, 1, 50, 20, 1, true);
  pillarGeo.translate(0, 25, 0);
  pool(FX.PILLAR, 1, () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(pillarGeo, fxMat(0x7a2cff, 0.6, true)), new THREE.Mesh(pillarGeo, fxMat(0xf0e0ff, 0.9)));
    g.children[1]!.scale.set(0.5, 1, 0.5);
    return g;
  }, (ob, f, k, t) => {
    ob.position.set(f.x, 0, f.z);
    const s = f.r * Math.sin(Math.min(k * 1.15, 1) * PI) ** 0.5 * (1 + Math.sin(t * 40) * 0.08);
    ob.scale.set(s, 1, s);
    halo(f.x, 1.5, f.z, s * 7, 3, 0.9);
    halo(f.x, 14, f.z, s * 5, 6, 0.5);
    for (let i = 0; i < 4; i++) emit(3, f.x + (Math.random() - 0.5) * s * 2, Math.random() * 12, f.z + (Math.random() - 0.5) * s * 2, 1, 6, 2, 0.5, 0.4);
  });
  pool(FX.VORTEX, 3, () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10), new THREE.MeshBasicMaterial({ color: 0x12062a, fog: false })));
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(1.3 + i * 0.5, 0.05, 5, 32), fxMat(i === 1 ? 0xe2c4ff : 0x9a4dff, 0.9));
      r.rotation.set(PI / 2 + (i - 1) * 0.5, 0, i);
      g.add(r);
    }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(5, 32), fxMat(0x3a1470, 0.35));
    disc.rotation.x = -PI / 2;
    disc.position.y = -1.34;
    g.add(disc);
    const sw = swirl(0xc79bff, 5.6);
    sw.position.y = -1.3;
    const sw2 = swirl(0x8a3dff, 3);
    g.add(sw, sw2);
    return g;
  }, (ob, f, k, t) => {
    ob.position.set(f.x, f.y, f.z);
    const s = Math.min(1, f.t * 3) * Math.min(1, (1 - k) * 8);
    ob.scale.setScalar(s);
    for (let i = 1; i <= 3; i++) ob.children[i]!.rotation.z = t * (2 + i) * (i % 2 ? 1 : -1);
    ob.children[5]!.rotation.z = t * 2.6;
    ob.children[6]!.rotation.z = t * 5;
    halo(f.x, f.y, f.z, 8 * s * (1 + Math.sin(t * 9) * 0.08), 3, 0.75);
    const a = Math.random() * TAU, reach = 5.6 * f.r;
    emit(3, f.x + Math.cos(a) * reach, 0.3 + Math.random() * 2, f.z + Math.sin(a) * reach, 2, 1.5, 0, 0.6, 0.36);
  });
  // ================= Pierro (REVISI) =================
  /** Lingkaran sihir rune Fatui (referensi): cincin berlapis, pita glyph, bintang-silang & simpul belah ketupat. */
  const runeCircleTex = (() => {
    const S = 512, c = S / 2;
    const cv = document.createElement("canvas"); cv.width = cv.height = S;
    const x = cv.getContext("2d")!;
    x.strokeStyle = "rgba(255,255,255,0.95)"; x.fillStyle = "rgba(255,255,255,0.95)"; x.lineCap = "round";
    x.shadowColor = "rgba(200,150,255,1)"; x.shadowBlur = 8;
    const ring = (r: number, w: number) => { x.lineWidth = w; x.beginPath(); x.arc(c, c, r, 0, TAU); x.stroke(); };
    ring(250, 6); ring(236, 2); ring(178, 3); ring(166, 1.5); ring(108, 4); ring(60, 2);
    // pita glyph antara cincin 178..236
    let sd = 11; const rr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU, gx = c + Math.cos(a) * 206, gy = c + Math.sin(a) * 206;
      x.save(); x.translate(gx, gy); x.rotate(a + PI / 2); x.lineWidth = 2.4;
      x.beginPath();
      for (let k = 0; k < 3; k++) {
        const t = rr();
        if (t < 0.33) { x.moveTo(-8 + rr() * 6, -12); x.lineTo(-8 + rr() * 16, 12); }
        else if (t < 0.66) { x.moveTo(-9, -6 + rr() * 12); x.lineTo(9, -6 + rr() * 12); }
        else { x.moveTo(6, -10); x.arc(0, -2 + rr() * 6, 7, 0, PI * (1 + rr())); }
      }
      x.stroke(); x.restore();
    }
    // simpul belah ketupat di cincin luar & dalam
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + PI / 8;
      for (const R of [236, 166]) {
        const px = c + Math.cos(a) * R, py = c + Math.sin(a) * R;
        x.save(); x.translate(px, py); x.rotate(a); x.beginPath(); x.moveTo(-10, 0); x.lineTo(0, -6); x.lineTo(10, 0); x.lineTo(0, 6); x.closePath(); x.fill(); x.restore();
      }
    }
    // bintang-silang (X) & segi delapan di tengah — motif mata Fatui
    x.lineWidth = 4;
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + PI / 4; x.beginPath(); x.moveTo(c + Math.cos(a) * 30, c + Math.sin(a) * 30); x.lineTo(c + Math.cos(a) * 166, c + Math.sin(a) * 166); x.stroke(); }
    x.lineWidth = 2;
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; x.beginPath(); x.moveTo(c + Math.cos(a) * 60, c + Math.sin(a) * 60); x.lineTo(c + Math.cos(a) * 108, c + Math.sin(a) * 108); x.stroke(); }
    x.beginPath(); for (let i = 0; i <= 8; i++) { const a = (i / 8) * TAU + PI / 8; const px = c + Math.cos(a) * 130, py = c + Math.sin(a) * 130; if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke();
    const gr = x.createRadialGradient(c, c, 0, c, c, 70); gr.addColorStop(0, "rgba(255,255,255,0.8)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    x.shadowBlur = 0; x.fillStyle = gr; x.beginPath(); x.arc(c, c, 70, 0, TAU); x.fill();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  /** Retakan listrik ungu di tanah (bekas pilar). */
  const elecCrackTex = (() => {
    const S = 512, c = S / 2;
    const cv = document.createElement("canvas"); cv.width = cv.height = S;
    const x = cv.getContext("2d")!;
    const gr = x.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, "rgba(120,40,200,0.55)"); gr.addColorStop(0.4, "rgba(60,10,120,0.25)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = gr; x.fillRect(0, 0, S, S);
    x.lineCap = "round"; x.lineJoin = "round"; x.shadowColor = "rgba(190,120,255,1)"; x.shadowBlur = 10;
    let sd = 5; const rr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const branch = (px: number, py: number, a: number, len: number, w: number, depth: number) => {
      x.strokeStyle = `rgba(${230 + rr() * 25 | 0},${200 + rr() * 40 | 0},255,0.95)`; x.lineWidth = w;
      x.beginPath(); x.moveTo(px, py);
      let L = 0;
      while (L < len) {
        a += (rr() - 0.5) * 0.9; const st = 8 + rr() * 14; px += Math.cos(a) * st; py += Math.sin(a) * st; L += st; x.lineTo(px, py);
        if (depth < 2 && rr() < 0.18) { x.stroke(); branch(px, py, a + (rr() - 0.5) * 1.8, len * 0.45, w * 0.6, depth + 1); x.beginPath(); x.moveTo(px, py); x.lineWidth = w; }
      }
      x.stroke();
    };
    for (let i = 0; i < 12; i++) branch(c, c, (i / 12) * TAU + rr() * 0.4, 150 + rr() * 90, 4, 0);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  /** Piringan akresi void: pita spiral ungu-putih. */
  const accretionTex = (() => {
    const S = 512, c = S / 2;
    const cv = document.createElement("canvas"); cv.width = cv.height = S;
    const x = cv.getContext("2d")!;
    for (let i = 0; i < 900; i++) {
      const u = Math.random(), r = 90 + u * 160, a = Math.random() * TAU, len = 0.2 + Math.random() * 0.6;
      const b = 1 - u;
      x.strokeStyle = `rgba(${170 + b * 85 | 0},${90 + b * 150 | 0},255,${0.15 + b * 0.6})`; x.lineWidth = 1 + Math.random() * 3 * b;
      x.beginPath(); x.arc(c, c, r, a, a + len); x.stroke();
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const texMat = (map: THREE.Texture, color: number, op: number) => new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending });

  // ---- FX.VOIDSING: Pierro E — singularitas void (lubang hitam) melayang di atas lingkaran rune
  pool(FX.VOIDSING, 3, () => {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.25, 24, 16), new THREE.MeshBasicMaterial({ color: 0x050008, fog: false }));
    const rim = new THREE.Mesh(new THREE.SphereGeometry(1.55, 24, 16), new THREE.MeshBasicMaterial({ color: 0xb46cff, transparent: true, opacity: 0.85, side: THREE.BackSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    const disk = new THREE.Mesh(new THREE.RingGeometry(1.6, 4.6, 64, 1), texMat(accretionTex, 0xd6b0ff, 0.95));
    const disk2 = new THREE.Mesh(new THREE.RingGeometry(1.5, 3.4, 64, 1), texMat(accretionTex, 0x8a3dff, 0.8));
    const lens = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.05, 6, 48), fxMat(0xf2e6ff, 0.95, true));
    const rune = new THREE.Mesh(new THREE.CircleGeometry(1, 64), texMat(runeCircleTex, 0xb46cff, 0.85));
    rune.rotation.x = -PI / 2;
    const rune2 = new THREE.Mesh(new THREE.CircleGeometry(1, 64), texMat(runeCircleTex, 0xe2c4ff, 0.5));
    rune2.rotation.x = -PI / 2;
    const INF = 48;
    const inflow = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.07, 1, 4).rotateX(PI / 2), fxMat(0xd9b8ff, 0.8, true), INF);
    inflow.frustumCulled = false;
    const bolts = [createBolt(0xf2e6ff, 0.05, true), createBolt(0xa060ff, 0.16, true), createBolt(0xf2e6ff, 0.05, true), createBolt(0xa060ff, 0.16, true)];
    g.add(rune, rune2, core, rim, disk, disk2, lens, inflow, ...bolts.map((b) => b.mesh));
    g.userData["v"] = { core, rim, disk, disk2, lens, rune, rune2, inflow, bolts, next: 0 };
    return g;
  }, (ob, f, k, t) => {
    const u = ob.userData["v"] as { core: THREE.Mesh; rim: THREE.Mesh; disk: THREE.Mesh; disk2: THREE.Mesh; lens: THREE.Mesh; rune: THREE.Mesh; rune2: THREE.Mesh; inflow: THREE.InstancedMesh; bolts: ReturnType<typeof createBolt>[]; next: number };
    ob.position.set(0, 0, 0);
    const s = ease(Math.min(1, f.t * 2.5)) * Math.min(1, (1 - k) * 8);
    const cy = f.y + Math.sin(t * 2) * 0.12, R = f.r;
    for (const m of [u.core, u.rim, u.disk, u.disk2, u.lens]) { m.position.set(f.x, cy, f.z); m.scale.setScalar(Math.max(0.01, s * (1 + Math.sin(t * 7) * 0.03))); }
    u.disk.rotation.set(-PI / 2 + 0.35, 0, t * 2.2); u.disk2.rotation.set(-PI / 2 - 0.25, 0.3, -t * 3.1);
    u.lens.rotation.set(0, t * 0.5, 0); u.lens.lookAt(f.x + 100, cy, f.z); u.lens.rotation.z += t;
    u.rune.position.set(f.x, 0.06, f.z); u.rune.scale.setScalar(R * s); u.rune.rotation.z = t * 0.4;
    u.rune2.position.set(f.x, 0.07, f.z); u.rune2.scale.setScalar(R * 0.62 * s); u.rune2.rotation.z = -t * 0.9;
    matOf(u.rune).opacity = 0.85 * s; matOf(u.rune2).opacity = 0.5 * s; matOf(u.rim).opacity = (0.7 + Math.sin(t * 11) * 0.15) * s;
    // partikel-garis tersedot berpilin dari tepi lingkaran ke singularitas
    for (let i = 0; i < 48; i++) {
      const p = ((i / 48) + t * 0.8) % 1, a = (i * 2.4) + p * 4 + t, r = R * (1 - p) + 1.4 * p;
      const y = 0.3 + (cy - 0.3) * p * p;
      o.position.set(f.x + Math.cos(a) * r, y, f.z + Math.sin(a) * r);
      direction.set(f.x + Math.cos(a + 0.3) * r * 0.9, y + 0.1, f.z + Math.sin(a + 0.3) * r * 0.9); o.lookAt(direction);
      o.scale.set(1, 1, (0.6 + p * 1.2) * s); o.updateMatrix(); u.inflow.setMatrixAt(i, o.matrix);
    }
    u.inflow.instanceMatrix.needsUpdate = true; matOf(u.inflow).opacity = 0.8 * s;
    // listrik ungu dari singularitas menyambar ke lingkaran rune
    if (t > u.next) {
      u.next = t + 0.09;
      for (let i = 0; i < u.bolts.length; i += 2) {
        const a = Math.random() * TAU, r = R * (0.4 + Math.random() * 0.55);
        const x2 = f.x + Math.cos(a) * r, z2 = f.z + Math.sin(a) * r;
        u.bolts[i]!.set(f.x, cy, f.z, x2, 0.1, z2, 1.1); u.bolts[i + 1]!.set(f.x, cy, f.z, x2, 0.1, z2, 1.1);
      }
    }
    for (const b of u.bolts) matOf(b.mesh).opacity = s * (0.6 + Math.random() * 0.4);
    halo(f.x, cy, f.z, 10 * s * (1 + Math.sin(t * 9) * 0.08), 3, 0.8);
    halo(f.x, 0.3, f.z, R * 1.4 * s, 3, 0.35);
    if (Math.random() < 0.6) { const a = Math.random() * TAU; emit(3, f.x + Math.cos(a) * R, 0.3 + Math.random() * 1.5, f.z + Math.sin(a) * R, 2, 1.5, 0, 0.6, 0.36); }
  });

  // ---- FX.FATUI: Pierro Ulti — Pilar Mata Fatui (REVISI 3). f.r = skala, f.v = lama portal+penanda, f.yaw = putaran pilar.
  // Urutan: portal rune RAKSASA merah-hitam terbuka dulu di langit (kamera ikut mendongak) → pilar kristal ungu-putih
  // berpenggal-penggal dengan cincin-cincin cahaya keluar perlahan dari pusat portal → laser tipis ungu → pilar menghujam.
  /** Piringan portal gelap (normal blending): inti hitam-merah tua, tepi merah menyala. */
  const fatuiDarkTex = (() => {
    const S = 1024, c = S / 2;
    const cv = document.createElement("canvas"); cv.width = cv.height = S;
    const x = cv.getContext("2d")!;
    const gr = x.createRadialGradient(c, c, 0, c, c, c);
    gr.addColorStop(0, "rgba(8,0,6,0.97)"); gr.addColorStop(0.55, "rgba(26,2,10,0.95)"); gr.addColorStop(0.86, "rgba(70,4,18,0.92)");
    gr.addColorStop(0.95, "rgba(150,10,30,0.85)"); gr.addColorStop(1, "rgba(120,0,20,0)");
    x.fillStyle = gr; x.beginPath(); x.arc(c, c, c, 0, TAU); x.fill();
    // awan gelap berpusar di dalam portal
    for (let i = 0; i < 260; i++) {
      const a = Math.random() * TAU, r = Math.random() * c * 0.85, s = 20 + Math.random() * 70;
      x.fillStyle = `rgba(${90 + Math.random() * 90 | 0},0,${20 + Math.random() * 40 | 0},${(0.03 + Math.random() * 0.06).toFixed(3)})`;
      x.beginPath(); x.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, s, 0, TAU); x.fill();
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  /** Garis rune portal (additive, putih → diwarnai): cincin ganda berhuruf rune, 6 lingkaran satelit bersigil,
   *  bintang 8 sudut & "mata" Fatui di pusat — seperti portal di gambar referensi. */
  const fatuiRuneTex = (() => {
    const S = 1024, c = S / 2;
    const cv = document.createElement("canvas"); cv.width = cv.height = S;
    const x = cv.getContext("2d")!;
    x.strokeStyle = "#fff"; x.fillStyle = "#fff"; x.lineCap = "round";
    const circ = (r: number, w: number, cx = c, cy = c) => { x.lineWidth = w; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); };
    circ(c * 0.985, 7); circ(c * 0.94, 3); circ(c * 0.8, 3); circ(c * 0.76, 6); circ(c * 0.5, 4); circ(c * 0.46, 2); circ(c * 0.2, 5);
    // pita huruf rune di antara cincin luar
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU;
      x.save(); x.translate(c + Math.cos(a) * c * 0.87, c + Math.sin(a) * c * 0.87); x.rotate(a + PI / 2);
      x.lineWidth = 4;
      x.beginPath();
      const v = i % 5;
      if (v === 0) { x.moveTo(-10, -18); x.lineTo(0, 18); x.lineTo(10, -18); }
      else if (v === 1) { x.moveTo(-10, -18); x.lineTo(-10, 18); x.moveTo(-10, 0); x.lineTo(10, -12); x.moveTo(-10, 0); x.lineTo(10, 12); }
      else if (v === 2) { x.moveTo(0, -18); x.lineTo(0, 18); x.moveTo(-10, -8); x.lineTo(10, 8); }
      else if (v === 3) { x.moveTo(-10, 18); x.lineTo(-10, -18); x.lineTo(10, -6); x.lineTo(-10, 4); }
      else { x.rect(-8, -14, 16, 28); x.moveTo(-8, 0); x.lineTo(8, 0); }
      x.stroke(); x.restore();
    }
    // jari-jari & segitiga suci
    x.lineWidth = 3;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; x.beginPath(); x.moveTo(c + Math.cos(a) * c * 0.5, c + Math.sin(a) * c * 0.5); x.lineTo(c + Math.cos(a) * c * 0.76, c + Math.sin(a) * c * 0.76); x.stroke(); }
    for (const off of [0, PI]) { x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 3; i++) { const a = off + (i / 3) * TAU - PI / 2; const px = c + Math.cos(a) * c * 0.76, py = c + Math.sin(a) * c * 0.76; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
    // 6 lingkaran satelit bersigil silang
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + PI / 6, sx = c + Math.cos(a) * c * 0.63, sy = c + Math.sin(a) * c * 0.63, rr = c * 0.105;
      circ(rr, 4, sx, sy); circ(rr * 0.72, 2, sx, sy);
      x.lineWidth = 4; x.beginPath(); x.moveTo(sx - rr * 0.5, sy - rr * 0.5); x.lineTo(sx + rr * 0.5, sy + rr * 0.5); x.moveTo(sx + rr * 0.5, sy - rr * 0.5); x.lineTo(sx - rr * 0.5, sy + rr * 0.5); x.stroke();
    }
    // bintang 8 sudut + mata Fatui di pusat
    x.lineWidth = 5; x.beginPath();
    for (let i = 0; i <= 16; i++) { const a = (i / 16) * TAU, r = i % 2 ? c * 0.24 : c * 0.44; const px = c + Math.cos(a) * r, py = c + Math.sin(a) * r; i ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.stroke();
    x.lineWidth = 6; x.beginPath(); x.moveTo(c - c * 0.16, c); x.quadraticCurveTo(c, c - c * 0.13, c + c * 0.16, c); x.quadraticCurveTo(c, c + c * 0.13, c - c * 0.16, c); x.stroke();
    x.beginPath(); x.arc(c, c, c * 0.045, 0, TAU); x.fill();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  /** Kabut merah menyala di sekeliling portal (langit merah-hitam di referensi). */
  const redNebulaTex = (() => {
    const S = 512, c = S / 2;
    const cv = document.createElement("canvas"); cv.width = cv.height = S;
    const x = cv.getContext("2d")!;
    for (let i = 0; i < 380; i++) {
      const a = Math.random() * TAU, r = c * (0.35 + Math.random() * 0.6), s = 10 + Math.random() * 46;
      const gr = x.createRadialGradient(c + Math.cos(a) * r, c + Math.sin(a) * r, 0, c + Math.cos(a) * r, c + Math.sin(a) * r, s);
      gr.addColorStop(0, `rgba(255,${40 + Math.random() * 60 | 0},${40 + Math.random() * 40 | 0},${(0.05 + Math.random() * 0.12).toFixed(3)})`); gr.addColorStop(1, "rgba(255,0,0,0)");
      x.fillStyle = gr; x.fillRect(0, 0, S, S);
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const pillarFatui = (() => {
    const pb = new PB();
    const W = 0xf4ecff, L = 0xc7aaff, V = 0x8f4dff, P = 0xe3d2ff;
    // mata tombak kristal (titik 0 = ujung bawah), batang prisma persegi berlapis
    pb.add(cone(0.62, 2.6, 4), W, [0, 1.3, 0], [PI, PI / 4, 0], 1, "glow")
      .add(cone(0.34, 2.9, 4), 0xffffff, [0, 1.45, 0], [PI, 0, 0], 1, "glow")
      .add(cyl(0.44, 0.44, 7.2, 4), L, [0, 6.2, 0], [0, PI / 4, 0], 1, "glow")
      .add(cyl(0.22, 0.22, 7.4, 4), W, [0, 6.2, 0], [0, PI / 4, 0], 1, "glow")
      .add(box(1.1, 0.5, 1.1), P, [0, 2.6, 0], [0, PI / 4, 0], 1, "glow");
    // sirip chevron bertingkat di sepanjang batang (seperti pilar kristal di referensi)
    for (let j = 0; j < 4; j++) {
      const y = 3.4 + j * 1.35, s = 1 - j * 0.12;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU, cx = Math.cos(a), cz = Math.sin(a);
        pb.aim(box(0.14, 1.1 * s, 0.55 * s), j % 2 ? P : L, [cx * 0.62, y, cz * 0.62], [cx * 0.9, 1, cz * 0.9], 1, "glow");
      }
    }
    // pelindung silang & inti mata Fatui
    pb.add(box(3.6, 0.32, 0.46), L, [0, 8.6, 0], Z, 1, "glow").add(box(0.46, 0.32, 3.6), L, [0, 8.6, 0], Z, 1, "glow")
      .add(box(0.85, 0.85, 0.85), V, [0, 8.6, 0], [PI / 4, 0, PI / 4], 1, "glow").add(oct(0.42), 0xffffff, [0, 8.6, 0], Z, 1, "glow");
    // kepala: mahkota bilah ganda membentuk "X" + baris chevron kedua
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + PI / 4, cx = Math.cos(a), cz = Math.sin(a);
      pb.aim(box(0.36, 3.1, 0.36), L, [cx * 0.9, 10.6, cz * 0.9], [cx * 0.75, 1, cz * 0.75], 1, "glow")
        .aim(box(0.22, 2.6, 0.22), W, [cx * 0.55, 10.3, cz * 0.55], [cx * 0.45, 1, cz * 0.45], 1, "glow")
        .add(box(1.4, 0.32, 0.32), W, [cx * 2.05, 11.9, cz * 2.05], [0, -a, 0], 1, "glow")
        .aim(shard(0.5, 1.9, 0.3), P, [cx * 1.25, 9.4, cz * 1.25], [cx, 0.35, cz], 1, "glow");
      const b = a + PI / 4, bx = Math.cos(b), bz = Math.sin(b);
      pb.aim(shard(0.42, 2.2, 0.3), L, [bx * 0.5, 11.2, bz * 0.5], [bx * 0.4, 1, bz * 0.4], 1, "glow");
    }
    pb.add(oct(0.8), V, [0, 10.4, 0], Z, 1, "glow").add(oct(0.45), 0xffffff, [0, 10.4, 0], Z, 1, "glow");
    return pb;
  })();
  pool(FX.FATUI, 6, () => {
    const g = new THREE.Group();
    const pillar = new THREE.Group();
    pillarFatui.build(pillar);
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.2, 12, 4, 1, true).translate(0, 6, 0), fxMat(0x9a4dff, 0.35, true));
    shell.rotation.y = PI / 4; pillar.add(shell);
    // cincin-cincin cahaya yang mengorbit pilar (seperti giroskop di referensi)
    const rings = [[2.0, 2.6], [1.5, 4.6], [2.5, 6.8], [1.8, 9.2]].map(([rr, y], i) => {
      const r = new THREE.Mesh(new THREE.TorusGeometry(rr!, 0.045, 5, 64), fxMat(i % 2 ? 0xffffff : 0xe2c4ff, 0.9, true));
      r.position.y = y!; pillar.add(r); return r;
    });
    const nebula = new THREE.Mesh(new THREE.CircleGeometry(1, 48), texMat(redNebulaTex, 0xff2a3a, 0));
    nebula.rotation.x = PI / 2;
    const dark = new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.MeshBasicMaterial({ map: fatuiDarkTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    dark.rotation.x = PI / 2;
    const portal = new THREE.Mesh(new THREE.CircleGeometry(1, 72), texMat(fatuiRuneTex, 0xff3a5a, 0));
    portal.rotation.x = PI / 2;
    const portal2 = new THREE.Mesh(new THREE.CircleGeometry(1, 72), texMat(fatuiRuneTex, 0xc890ff, 0));
    portal2.rotation.x = PI / 2;
    const portal3 = new THREE.Mesh(new THREE.CircleGeometry(1, 64), texMat(runeCircleTex, 0xff6a7a, 0));
    portal3.rotation.x = PI / 2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 96), fxMat(0xff4a5a, 0, true));
    rim.rotation.x = PI / 2;
    const sats = [0, 1, 2, 3, 4, 5].map(() => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), texMat(runeCircleTex, 0xff7a8a, 0)); m.rotation.x = PI / 2; return m; });
    const laser = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, 0.5, 0), fxMat(0xb46cff, 0, true));
    const laserCore = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0), fxMat(0xffffff, 0, true));
    const crack = new THREE.Mesh(new THREE.CircleGeometry(1, 48), texMat(elecCrackTex, 0xd8b8ff, 0));
    crack.rotation.x = -PI / 2;
    const bolts = [createBolt(0xf2e6ff, 0.06, true), createBolt(0xa060ff, 0.2, true), createBolt(0xff8090, 0.08, true), createBolt(0xff2a4a, 0.26, true)];
    g.add(nebula, dark, portal, portal2, portal3, rim, ...sats, pillar, laser, laserCore, crack, ...bolts.map((b) => b.mesh));
    g.userData["v"] = { pillar, rings, nebula, dark, portal, portal2, portal3, rim, sats, laser, laserCore, crack, bolts, next: 0, nextP: 0 };
    return g;
  }, (ob, f, k, t) => {
    const u = ob.userData["v"] as { pillar: THREE.Group; rings: THREE.Mesh[]; nebula: THREE.Mesh; dark: THREE.Mesh; portal: THREE.Mesh; portal2: THREE.Mesh; portal3: THREE.Mesh; rim: THREE.Mesh; sats: THREE.Mesh[]; laser: THREE.Mesh; laserCore: THREE.Mesh; crack: THREE.Mesh; bolts: ReturnType<typeof createBolt>[]; next: number; nextP: number };
    ob.position.set(0, 0, 0);
    const S = f.r, warn = f.v || 1, fall = 0.22, tt = f.t, big = S > 1.5;
    // portal JAUH lebih besar dari pilar (pilar hanya keluar dari pusatnya)
    const H = 20 + (S - 1) * 12, PR = 7.5 * S, PL = 12 * S;
    const impact = warn + fall, OPEN = Math.min(0.45, warn * 0.45);
    // 1) portal terbuka dulu: berputar mekar dari titik cahaya, rune menyala bertahap
    const pOpen = ease(Math.min(1, tt / OPEN)) * (tt > impact ? Math.max(0, 1 - (tt - impact) / 0.8) : 1);
    const flash = tt < OPEN ? 1 + (1 - tt / OPEN) * 0.6 : 1;
    const ps = Math.max(0.01, PR * pOpen);
    u.nebula.position.set(f.x, H + 0.3, f.z); u.nebula.scale.setScalar(ps * 1.9); u.nebula.rotation.z = t * 0.15;
    u.dark.position.set(f.x, H + 0.15, f.z); u.dark.scale.setScalar(ps * 1.02); u.dark.rotation.z = -t * 0.3;
    u.portal.position.set(f.x, H, f.z); u.portal.scale.setScalar(ps); u.portal.rotation.z = t * 0.35 + (1 - pOpen) * 3;
    u.portal2.position.set(f.x, H - 0.08, f.z); u.portal2.scale.setScalar(ps * 0.58); u.portal2.rotation.z = -t * 0.9;
    u.portal3.position.set(f.x, H - 0.16, f.z); u.portal3.scale.setScalar(ps * 0.3); u.portal3.rotation.z = t * 1.8;
    u.rim.position.set(f.x, H - 0.02, f.z); u.rim.scale.setScalar(ps * 1.0);
    matOf(u.nebula).opacity = 0.9 * pOpen; matOf(u.dark).opacity = 0.95 * pOpen;
    matOf(u.portal).opacity = Math.min(1, 0.95 * pOpen * flash); matOf(u.portal2).opacity = 0.8 * pOpen; matOf(u.portal3).opacity = 0.75 * pOpen;
    matOf(u.rim).opacity = (0.8 + Math.sin(t * 9) * 0.15) * pOpen;
    u.sats.forEach((m, i) => {
      const a = (i / 6) * TAU + t * 0.25;
      m.position.set(f.x + Math.cos(a) * PR * 1.18 * pOpen, H + 0.2, f.z + Math.sin(a) * PR * 1.18 * pOpen); m.scale.setScalar(Math.max(0.01, PR * 0.16 * pOpen)); m.rotation.z = t * 2 * (i % 2 ? -1 : 1);
      matOf(m).opacity = 0.85 * pOpen;
    });
    halo(f.x, H - 0.5, f.z, PR * 2.2 * pOpen, 4, 0.55);
    halo(f.x, H - 0.8, f.z, PR * 1.1 * pOpen, 3, 0.6);
    // petir merah merambat di permukaan portal
    if (pOpen > 0.2 && t > u.nextP) {
      u.nextP = t + 0.08;
      const a = Math.random() * TAU, a2 = a + 0.6 + Math.random();
      u.bolts[2]!.set(f.x + Math.cos(a) * PR * 0.3, H - 0.2, f.z + Math.sin(a) * PR * 0.3, f.x + Math.cos(a2) * PR * 0.95, H - 0.2, f.z + Math.sin(a2) * PR * 0.95, 1.2 * S);
      u.bolts[3]!.set(f.x + Math.cos(a) * PR * 0.3, H - 0.2, f.z + Math.sin(a) * PR * 0.3, f.x + Math.cos(a2) * PR * 0.95, H - 0.2, f.z + Math.sin(a2) * PR * 0.95, 1.2 * S);
    }
    for (const b of [u.bolts[2]!, u.bolts[3]!]) { b.mesh.visible = pOpen > 0.2; matOf(b.mesh).opacity = pOpen * (0.4 + Math.random() * 0.6); }
    if (pOpen > 0.3 && Math.random() < 0.7) { const a = Math.random() * TAU, rr = PR * (0.6 + Math.random() * 0.5); emit(4, f.x + Math.cos(a) * rr, H - 0.3, f.z + Math.sin(a) * rr, 1, 2, -2, 0.8, 0.4); }
    // 2) laser tipis ungu ke bawah (penanda arah jatuh) setelah portal terbuka
    const lOn = tt > OPEN * 0.8 && tt < impact + 0.05 ? Math.min(1, (tt - OPEN * 0.8) / 0.15) : 0;
    const lw = 0.05 * S * (1 + Math.sin(t * 60) * 0.25);
    u.laser.position.set(f.x, 0, f.z); u.laser.scale.set(lw * 3, H, lw * 3); matOf(u.laser).opacity = 0.55 * lOn;
    u.laserCore.position.set(f.x, 0, f.z); u.laserCore.scale.set(lw, H, lw); matOf(u.laserCore).opacity = 0.95 * lOn;
    if (lOn > 0) halo(f.x, 0.2, f.z, 2.2 * S * lOn, 3, 0.8);
    // 3) pilar keluar perlahan dari pusat portal (baru SETELAH portal terbuka), lalu menghujam ke tanah
    let py: number, emerge = 0;
    if (tt < OPEN) py = H + 0.5;
    else if (tt < warn) { emerge = ease((tt - OPEN) / Math.max(0.05, warn - OPEN)); py = H + 0.5 - PL * 0.42 * emerge; }
    else if (tt < impact) { const q = (tt - warn) / fall; emerge = 1; py = (H + 0.5 - PL * 0.42) * (1 - q * q) - 0.6 * S * q * q; }
    else { emerge = 1; py = -0.6 * S - Math.min(1, (tt - impact) / 1.2) * 0.4 * S; }
    const after = tt > impact ? tt - impact : 0, stand = big ? 1.3 : 0.9;
    const pf = after > stand ? Math.max(0, 1 - (after - stand) / 0.35) : 1;
    u.pillar.visible = tt >= OPEN && pf > 0.01;
    u.pillar.position.set(f.x, py, f.z); u.pillar.rotation.y = f.yaw + (tt < impact ? t * 0.8 : 0);
    u.pillar.scale.set(S * (1 + (1 - pf) * 0.3), S * pf + 0.001, S * (1 + (1 - pf) * 0.3));
    u.rings.forEach((r, i) => {
      r.rotation.set(PI / 2 + Math.sin(t * 2 + i) * 0.35, Math.cos(t * 1.6 + i) * 0.3, t * (i % 2 ? -3 : 2.4));
      r.scale.setScalar(0.4 + 0.6 * emerge + Math.sin(t * 5 + i) * 0.04); matOf(r).opacity = 0.9 * emerge;
    });
    if (u.pillar.visible) { halo(f.x, py + 10 * S, f.z, 4.5 * S * pf, 3, 0.75); halo(f.x, py + 4 * S, f.z, 3 * S * pf, 6, 0.4); }
    if (tt > OPEN && tt < impact) for (let i = 0; i < 3; i++) emit(3, f.x + (Math.random() - 0.5) * S, py + Math.random() * PL, f.z + (Math.random() - 0.5) * S, 1, 2, 4, 0.6, 0.3);
    // 4) retakan listrik ungu di tanah sebagai bekas
    const cOn = tt > impact ? Math.min(1, (tt - impact) / 0.08) * Math.min(1, (1 - k) * 4) : 0;
    u.crack.position.set(f.x, 0.07, f.z); u.crack.scale.setScalar(Math.max(0.01, 3.6 * S * (0.7 + 0.3 * Math.min(1, after * 5))));
    matOf(u.crack).opacity = cOn * (0.75 + Math.random() * 0.25);
    if (cOn > 0 && t > u.next) {
      u.next = t + 0.07;
      const a = Math.random() * TAU, r = 3.6 * S * (0.5 + Math.random() * 0.5);
      u.bolts[0]!.set(f.x, 0.15, f.z, f.x + Math.cos(a) * r, 0.1, f.z + Math.sin(a) * r, 0.6 * S);
      u.bolts[1]!.set(f.x, 0.15, f.z, f.x + Math.cos(a) * r, 0.1, f.z + Math.sin(a) * r, 0.6 * S);
    }
    for (const b of [u.bolts[0]!, u.bolts[1]!]) { b.mesh.visible = cOn > 0; matOf(b.mesh).opacity = cOn * (0.5 + Math.random() * 0.5); }
    if (cOn > 0) { halo(f.x, 0.3, f.z, 3.6 * S * 1.6 * cOn, 3, 0.4); if (Math.random() < 0.5) { const a = Math.random() * TAU, r = Math.random() * 3.6 * S; emit(3, f.x + Math.cos(a) * r, 0.2, f.z + Math.sin(a) * r, 1, 1.5, 2, 0.5, 0.25); } }
  });
  // ---- Tornado angin (Arthur E): pita-pita angin berputar berbentuk corong, hijau (tersegel) / emas (Excalibur)
  const windTex = (() => {
    const cv = document.createElement("canvas");
    cv.width = 128; cv.height = 256;
    const x = cv.getContext("2d")!;
    for (let i = 0; i < 22; i++) {
      const y0 = Math.random() * 256, w = 3 + Math.random() * 7, a = 0.25 + Math.random() * 0.55;
      const grd = x.createLinearGradient(0, 0, 128, 0);
      grd.addColorStop(0, "rgba(255,255,255,0)"); grd.addColorStop(0.5, `rgba(255,255,255,${a.toFixed(2)})`); grd.addColorStop(1, "rgba(255,255,255,0)");
      x.strokeStyle = grd; x.lineWidth = w;
      x.beginPath(); x.moveTo(0, y0); x.bezierCurveTo(40, y0 - 30, 90, y0 - 50, 128, y0 - 70); x.stroke();
    }
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  })();
  pool(FX.CYCLONE, 10, () => {
    const g = new THREE.Group();
    const layers: [number, number, number, number][] = [[1.9, 0.35, 4.6, 0.85], [1.35, 0.25, 4.0, 0.95], [2.4, 0.6, 3.2, 0.5]];
    layers.forEach(([top, bot, h, op], i) => {
      const geo = new THREE.CylinderGeometry(top, bot, h, 24, 4, true);
      geo.translate(0, h / 2, 0);
      const tex = windTex.clone(); tex.needsUpdate = true; tex.repeat.set(2 + i, 1);
      const me = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending }));
      g.add(me);
    });
    const base = swirl(0xffffff, 2.2); base.position.y = 0.06; g.add(base);
    return g;
  }, (ob, f, k, t) => {
    ob.position.set(f.x, 0, f.z);
    const grow = Math.min(1, f.t / 0.18), fade = Math.min(1, (1 - k) * 3);
    ob.scale.set(f.r * grow, f.r * (0.6 + 0.4 * grow), f.r * grow);
    const col = TINT[f.c] ?? 0x7dffa0;
    ob.children.forEach((c, i) => {
      const m = matOf(c);
      m.color.setHex(i === 1 ? 0xffffff : col);
      m.opacity = (i === 3 ? 0.55 : i === 1 ? 0.7 : 0.85) * fade;
      c.rotation.y = t * (9 + i * 3) * (i % 2 ? -1 : 1);
      if (m.map && i < 3) m.map.offset.y = -t * (1.6 + i * 0.5);
    });
    halo(f.x, 1.6 * f.r, f.z, 4 * f.r * fade, f.c, 0.45);
    if (Math.random() < 0.7) { const a = Math.random() * TAU, rr = (0.6 + Math.random()) * f.r; emit(f.c, f.x + Math.cos(a) * rr, Math.random() * 4 * f.r, f.z + Math.sin(a) * rr, 1, 3, -0.6, 0.45, 0.16); }
  });
  // ---- Bilah sabit energi yang melesat lurus (Ali, Firman, Celestial Sovereign)
  // REVISI: lengkungan menghadap KE DEPAN (bentuk "n" dilihat dari belakang hero), bukan "U" terbalik.
  const bladeArcGeo = (() => { const g = new THREE.RingGeometry(0.72, 1, 40, 1, -PI * 0.42, PI * 0.84); g.rotateX(-PI / 2); g.rotateY(-PI / 2); return g; })();
  pool(FX.CRESCENT, 24, () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(bladeArcGeo, fxMat(0xffffff, 0.9, true)));
    const core = new THREE.Mesh(bladeArcGeo, fxMat(0xffffff, 1, true)); core.scale.set(0.96, 1, 0.96); core.position.y = 0.01; g.add(core);
    return g;
  }, (ob, f, k) => {
    const d = f.v * ease(k);
    ob.position.set(f.x + Math.sin(f.yaw) * d, f.y, f.z + Math.cos(f.yaw) * d);
    ob.rotation.set(0, f.yaw, 0);
    ob.scale.setScalar(f.r * (0.7 + 0.3 * k));
    const col = TINT[f.c] ?? 0xffffff, fade = Math.min(1, (1 - k) * 2.5);
    matOf(ob.children[0]!).color.setHex(col); matOf(ob.children[0]!).opacity = 0.85 * fade;
    matOf(ob.children[1]!).opacity = 0.75 * fade;
    halo(ob.position.x, f.y, ob.position.z, f.r * 1.6 * fade, f.c, 0.5);
  });
  // ---- FX.ICEBOW: busur es Anastasya (REVISI 2) — busur kristal RAKSASA berornamen mengikuti model referensi:
  //      lengan ganda bersegmen, ukiran gulungan (scroll) es, medali bundar berduri dengan bintang salju 8 sudut
  //      di pegangan, duri tombak ke depan, ujung busur runcing seperti bilah. Tombak Anastasya = anak panah.
  //      c === 9: penutup combo tombak (busur di langit, anak panah-tombak MENGARAH KE BAWAH).
  const BOW_H = 1.55, BOW_G = 0.62, BOW_D = 0.78, BOW_C = 0.36, NOCK_REST = -0.12, NOCK_FULL = -0.78;
  /** skala dunia busur (raksasa) & skala tombak-anak panah (relatif terhadap busur) */
  const BOW_S = 3.4, ARROW_S = 0.62, ARROW_BUTT = 2.19 * ARROW_S, ARROW_TIP = 3.53 * ARROW_S;
  /** titik lengkung busur recurve: s 0..1 dari pegangan ke ujung, sd = sisi (−1 bawah, +1 atas) */
  const bowPt = (s: number, sd: number): [number, number] => {
    const curl = s > 0.78 ? ((s - 0.78) / 0.22) ** 2 * BOW_C : 0;
    return [sd * BOW_H * s, BOW_G - BOW_D * s * s + curl];
  };
  pool(FX.ICEBOW, 3, () => {
    const g = new THREE.Group();
    const bow = new THREE.Group();
    const bp = new PB();
    const SEG = 18;
    const ICE = 0xbfe0ff, DEEP = 0x7fa8ff, GLOW = 0xf4fbff, PINK = 0xf0d8ff;
    for (const sd of [-1, 1]) {
      for (let i = 0; i < SEG; i++) {
        const s0 = i / SEG, s1 = (i + 1) / SEG;
        const [y0, z0] = bowPt(s0, sd), [y1, z1] = bowPt(s1, sd);
        const dy = y1 - y0, dz = z1 - z0, len = Math.hypot(dy, dz) * 1.04;
        const w0 = 0.1 - s0 * 0.065, w1 = 0.1 - s1 * 0.065;
        const mid: V3 = [0, (y0 + y1) / 2, (z0 + z1) / 2];
        // lengan utama: inti bercahaya + lapisan es; dibuat bersegmen (celah kecil tiap ruas seperti model)
        bp.aim(cyl(w1 * 0.45, w0 * 0.45, len, 6), GLOW, mid, [0, dy, dz], 1, "glow");
        bp.aim(cyl(w1, w0, len * (i % 2 ? 0.92 : 1), 6), i % 4 === 1 ? DEEP : ICE, mid, [0, dy, dz], 1, "ice");
        // rangka ganda: bilah tipis kedua di sisi dalam lengan (s 0.08..0.72), seperti busur referensi
        if (s0 > 0.08 && s1 < 0.74) {
          const nY = -dz, nZ = dy, nl = Math.hypot(nY, nZ) || 1, off = -0.16 * Math.sin(((s0 - 0.08) / 0.66) * PI);
          bp.aim(cyl(w1 * 0.4, w0 * 0.4, len, 5), DEEP, [0, mid[1] + (nY / nl) * off * sd, mid[2] + (nZ / nl) * off * sd], [0, dy, dz], 1, "ice");
        }
        // permata belah ketupat kecil di sepanjang lengan
        if (i === 4 || i === 9 || i === 14) bp.add(gem(0.06, 0.18), GLOW, [0, mid[1], mid[2] + 0.02], [PI / 2, 0, 0], 1, "glow");
      }
      // ukiran gulungan (scroll) es di dua titik tiap lengan — busur torus di bidang busur
      for (const [sv, rr, ph] of [[0.33, 0.17, 0.4], [0.6, 0.13, 2.2]] as const) {
        const [yy, zz] = bowPt(sv, sd);
        bp.add(tor(rr, 0.028, PI * 1.5, 18), DEEP, [0, yy - sd * 0.02, zz + 0.2], [0, PI / 2, sd > 0 ? ph : -ph], 1, "ice");
        bp.add(tor(rr * 0.55, 0.018, PI * 1.4, 14), GLOW, [0, yy - sd * 0.02, zz + 0.2], [0, PI / 2, sd > 0 ? ph + 0.6 : -ph - 0.6], 1, "glow");
        bp.aim(crystal(0.05, 0.3, 4, 0.25), ICE, [0, yy, zz + 0.05], [0, sd * 0.5, 1], 1, "ice");
      }
      // ujung busur: bilah kristal runcing melengkung ke depan (seperti ujung pedang tipis)
      const [ty, tz] = bowPt(1, sd), [py, pz] = bowPt(0.93, sd);
      bp.aim(crystal(0.06, 0.62, 5, 0.25), GLOW, [0, ty, tz], [0, ty - py, tz - pz + 0.15], 1, "glow")
        .aim(crystal(0.1, 0.7, 5, 0.25), ICE, [0, ty, tz], [0, ty - py, tz - pz + 0.15], 1, "ice")
        .aim(crystal(0.03, 0.3, 4, 0.25), 0xffffff, [0, ty * 0.97, tz - 0.05], [0, sd * 0.3, -1], 1, "glow")
        .add(gem(0.05, 0.16), 0x8fc2ff, [0, ty * 0.9, tz - 0.06], Z, 1, "glow");
      // sirip bilah tajam dekat pegangan (seperti sayap kecil pada model)
      bp.aim(crystal(0.07, 0.5, 4, 0.25), ICE, [0, sd * 0.3, BOW_G - 0.02], [0, sd * 0.7, 0.75], 1, "ice")
        .aim(crystal(0.03, 0.32, 4, 0.25), GLOW, [0, sd * 0.42, BOW_G - 0.08], [0, sd * 0.45, -0.7], 1, "glow");
    }
    // medali bundar di pegangan: cincin ganda, mahkota duri es, bintang salju 8 sudut berkilau di tengah
    const MZ = BOW_G + 0.12;
    bp.add(tor(0.44, 0.035, TAU, 36), ICE, [0, 0, MZ], [0, PI / 2, 0], 1, "ice")
      .add(tor(0.44, 0.014, TAU, 36), GLOW, [0, 0, MZ], [0, PI / 2, 0], 1, "glow")
      .add(tor(0.3, 0.022, TAU, 30), DEEP, [0, 0, MZ], [0, PI / 2, 0], 1, "ice")
      .add(cyl(0.08, 0.08, 0.42, 8), 0x9fd4ff, [0, 0, BOW_G - 0.04], Z, 1, "ice");
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      bp.aim(crystal(0.03, 0.16 + (i % 2) * 0.08, 4, 0.3), i % 2 ? GLOW : ICE, [0, Math.cos(a) * 0.46, MZ + Math.sin(a) * 0.46], [0, Math.cos(a), Math.sin(a)], 1, i % 2 ? "glow" : "ice");
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + PI / 8, L = i % 2 ? 0.2 : 0.38;
      bp.aim(crystal(i % 2 ? 0.035 : 0.05, L, 4, 0.2), i % 2 ? PINK : GLOW, [0, 0, MZ], [0, Math.cos(a), Math.sin(a)], 1, "glow");
    }
    bp.add(gem(0.1, 0.22), PINK, [0, 0, MZ], [PI / 2, 0, 0], 1, "glow");
    // duri tombak di depan medali (menunjuk ke depan seperti model)
    bp.aim(crystal(0.07, 0.9, 5, 0.2), ICE, [0, 0, MZ + 0.42], [0, 0, 1], 1, "ice")
      .aim(crystal(0.03, 0.8, 4, 0.2), GLOW, [0, 0, MZ + 0.44], [0, 0, 1], 1, "glow");
    bp.build(bow);
    const bowGlow = glowSprite(0xbfe6ff, 2.6, 0.45);
    bowGlow.position.set(0, 0, BOW_G * 0.6);
    const starGlow = glowSprite(0xf0d8ff, 1.2, 0.8);
    starGlow.position.set(0, 0, MZ);
    bow.add(bowGlow, starGlow);
    // tali busur: dua ruas yang digerakkan tiap frame (ujung atas/bawah → titik tarik)
    const strMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const strGeo = new THREE.CylinderGeometry(0.012, 0.012, 1, 4);
    const strA = new THREE.Mesh(strGeo, strMat), strB = new THREE.Mesh(strGeo, strMat);
    bow.add(strA, strB);
    const arrow = new THREE.Group();
    const lance = addLance(new PB()).build(arrow);
    lance.rotation.x = PI / 2;
    const arrowGlow = glowSprite(0xdff3ff, 1.8, 0.7);
    arrowGlow.position.set(0, 0, 3.2);
    arrow.add(arrowGlow);
    arrow.scale.setScalar(ARROW_S);
    g.add(bow, arrow);
    g.userData["str"] = [strA, strB];
    g.userData["star"] = starGlow;
    return g;
  }, (ob, f) => {
    const [bow, arrow] = ob.children as [THREE.Group, THREE.Group];
    const [strA, strB] = ob.userData["str"] as [THREE.Mesh, THREE.Mesh];
    const star = ob.userData["star"] as THREE.Sprite;
    const draw = f.v || 0.48, t = f.t;
    const down = f.c === 9;
    const pitch = down ? Math.atan2(f.y - f.y2, Math.max(0.01, Math.hypot(f.x2 - f.x, f.z2 - f.z))) : 0;
    const cp = Math.cos(pitch), dX = Math.sin(f.yaw) * cp, dY = -Math.sin(pitch), dZ = Math.cos(f.yaw) * cp;
    // busur RAKSASA sedikit di depan Anastasya
    const fwd = down ? 1.4 : 0.9;
    ob.position.set(f.x + dX * fwd, f.y + dY * fwd, f.z + dZ * fwd);
    ob.rotation.order = "YXZ";
    ob.rotation.set(pitch, f.yaw, 0);
    ob.scale.setScalar(BOW_S);
    const appear = ease(Math.min(1, t / 0.2));
    const fade = t < draw ? 1 : Math.max(0, 1 - (t - draw) / Math.max(0.05, f.dur - draw));
    bow.scale.setScalar(Math.max(0.01, appear * (1 + (t > draw ? (t - draw) * 0.2 : 0))));
    bow.visible = fade > 0.02;
    bow.rotation.z = t < draw ? Math.sin(t * 18) * 0.01 : 0;
    star.material.opacity = (0.6 + Math.sin(t * 14) * 0.3) * fade;
    const pull = Math.min(1, t / draw);
    // titik tarik tali: ditarik saat membidik, tersentak kembali lalu bergetar setelah dilepas
    const nock = t < draw ? NOCK_REST + (NOCK_FULL - NOCK_REST) * ease(pull) : NOCK_REST + Math.sin((t - draw) * 60) * 0.06 * Math.max(0, 1 - (t - draw) * 4);
    const [tyU, tzU] = bowPt(1, 1);
    for (const [m, sd] of [[strA, 1], [strB, -1]] as const) {
      const ay = sd * tyU, az2 = tzU, dy = -ay, dz = nock - az2, len = Math.hypot(dy, dz) || 0.01;
      m.position.set(0, ay + dy / 2, az2 + dz / 2);
      m.scale.set(1, len, 1);
      m.rotation.set(Math.atan2(dz, dy), 0, 0);
    }
    let az: number;
    if (t >= draw) {
      // dilepas: tombak melesat lurus sampai ujungnya menyentuh titik target (jarak dunia dibagi skala busur)
      const u = Math.min(1, (t - draw) / Math.max(0.12, down ? 0.2 : 0.22));
      const startZ = NOCK_FULL + ARROW_BUTT, endZ = Math.max(startZ, (f.r - fwd) / BOW_S - ARROW_TIP);
      az = startZ + (endZ - startZ) * u * u;
      arrow.visible = u < 1;
      if (u < 1) {
        const w = (az + ARROW_TIP) * BOW_S;
        const ax = ob.position.x + dX * w, ay = ob.position.y + dY * w, azw = ob.position.z + dZ * w;
        halo(ax, ay, azw, down ? 3.6 : 2.8, 0, 0.85);
        for (let i = 0; i < (down ? 2 : 1); i++) emit(Math.random() < 0.5 ? 6 : 0, ax - dX * i * 1.2, ay - dY * i * 1.2, azw - dZ * i * 1.2, 2, 1.0, -0.4, 0.4, 0.18);
      }
    } else {
      arrow.visible = true;
      az = nock + ARROW_BUTT;
    }
    arrow.position.set(0, 0, az);
    halo(ob.position.x + dX * 1.2, ob.position.y + dY * 1.2, ob.position.z + dZ * 1.2, 5 * appear * fade, 0, 0.5);
    if (t < draw) for (let i = 0; i < 2; i++) emit(6, ob.position.x + (Math.random() - 0.5) * 2, ob.position.y + (Math.random() - 0.5) * 6, ob.position.z + (Math.random() - 0.5) * 2, 1, 0.5, 0.3, 0.45, 0.16);
  });

  // ---- FX.ICESHATTER: LEDAKAN GLETSER Anastasya — bukan bunga: kristal es bergerigi tak beraturan menyembur dari
  //      tanah, retakan es menjalar, lalu gletser PECAH dan pecahan es terlempar berputar lalu jatuh karena gravitasi.
  const crackTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const x = c.getContext("2d");
    if (x) {
      const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0, "rgba(220,245,255,0.9)"); gr.addColorStop(0.35, "rgba(140,205,255,0.35)"); gr.addColorStop(1, "rgba(120,190,255,0)");
      x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
      x.strokeStyle = "rgba(255,255,255,0.95)"; x.lineCap = "round";
      let sd = 7;
      const rr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 11; i++) {
        let a = (i / 11) * Math.PI * 2 + rr() * 0.4, px = 128, py = 128;
        x.lineWidth = 3.2;
        x.beginPath(); x.moveTo(px, py);
        for (let s2 = 0; s2 < 7; s2++) {
          a += (rr() - 0.5) * 0.7; const L = 10 + rr() * 9;
          px += Math.cos(a) * L; py += Math.sin(a) * L; x.lineTo(px, py);
          if (rr() < 0.35) { const b = a + (rr() - 0.5) * 1.6; x.moveTo(px, py); x.lineTo(px + Math.cos(b) * 14, py + Math.sin(b) * 14); x.moveTo(px, py); }
          x.lineWidth = Math.max(0.8, x.lineWidth - 0.35);
        }
        x.stroke();
      }
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const SHARDS = 22;
  const shardGeo = shard(0.28, 1.1, 0.35);
  pool(FX.ICESHATTER, 6, () => {
    const g = new THREE.Group();
    // gletser: gugusan kristal bergerigi dengan sudut acak (deterministik), tinggi tidak seragam
    const glacier = new THREE.Group();
    const pb = new PB();
    let sd = 11;
    const rr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    pb.aim(crystal(0.7, 4.2, 5, 0.25), 0xf4fbff, Z, [0.15, 1, -0.1], 1, "glow").aim(crystal(1.05, 4.6, 5, 0.25), 0xcfeeff, Z, [0.15, 1, -0.1], 1, "ice");
    for (let i = 0; i < 13; i++) {
      const a = rr() * TAU, out = 0.25 + rr() * 0.95, len = 1.4 + rr() * 2.8, w = 0.28 + rr() * 0.4;
      const p: V3 = [Math.cos(a) * out, 0, Math.sin(a) * out], d: V3 = [Math.cos(a) * (0.4 + rr() * 1.2), 1, Math.sin(a) * (0.4 + rr() * 1.2)];
      pb.aim(crystal(w, len, 4 + (i % 3), 0.2 + rr() * 0.2, 0.7), i % 3 ? 0xdff3ff : 0xbfe6ff, p, d, 1, "lit");
      pb.aim(crystal(w * 1.35, len * 1.06, 4 + (i % 3), 0.2, 0.7), 0xcfeeff, p, d, 1, "ice");
      if (i % 3 === 0) pb.aim(crystal(w * 0.3, len * 1.1, 4, 0.2), 0xffffff, p, d, 1, "glow");
    }
    pb.build(glacier);
    g.add(glacier);
    // retakan es di tanah
    const crack = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    crack.position.y = 0.06; g.add(crack);
    // gelombang dingin
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 56).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xdff3ff, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    wave.position.y = 0.09; g.add(wave);
    // pecahan es yang terlempar
    const shards = new THREE.Group();
    const sMat = new THREE.MeshBasicMaterial({ color: 0xcfeeff, transparent: true, opacity: 0.9, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const sMat2 = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, fog: false });
    for (let i = 0; i < SHARDS; i++) shards.add(new THREE.Mesh(shardGeo, i % 4 === 0 ? sMat2 : sMat));
    g.add(shards);
    const glow = glowSprite(0xbfe6ff, 10, 0.6); glow.position.y = 1.6; g.add(glow);
    g.userData["seed"] = Array.from({ length: SHARDS }, () => [rr() * TAU, 0.5 + rr(), 0.6 + rr() * 0.9, rr() * 10, 0.6 + rr() * 0.9]);
    return g;
  }, (ob, f, k, t) => {
    const [glacier, crack, wave, shards, glow] = ob.children as [THREE.Group, THREE.Mesh, THREE.Mesh, THREE.Group, THREE.Sprite];
    const R = f.r, life = f.dur, tt = f.t;
    const BREAK = Math.min(0.55, life * 0.42); // gletser pecah pada detik ini
    ob.position.set(f.x, 0, f.z);
    ob.rotation.y = f.yaw;
    // 1) gletser menyembur cepat dari tanah lalu retak & menyusut saat pecah
    const rise = ease(Math.min(1, tt / 0.14));
    const brk = tt > BREAK ? Math.min(1, (tt - BREAK) / 0.22) : 0;
    glacier.visible = brk < 1;
    const gs = R * 0.36;
    glacier.scale.set(gs * (1 + brk * 0.25), gs * rise * (1 - brk), gs * (1 + brk * 0.25));
    glacier.position.y = -brk * 0.6;
    if (tt < BREAK) glacier.rotation.z = Math.sin(t * 70) * 0.015 * (tt / BREAK);
    // 2) retakan menjalar
    const cr = ease(Math.min(1, tt / 0.3));
    crack.scale.setScalar(R * 1.15 * cr + 0.01);
    matOf(crack).opacity = Math.min(1, (1 - k) * 1.8);
    // 3) gelombang dingin saat pecah
    const wu = tt > BREAK ? Math.min(1, (tt - BREAK) / 0.4) : 0;
    wave.visible = tt > BREAK && wu < 1;
    wave.scale.setScalar(R * (0.4 + wu * 1.2));
    matOf(wave).opacity = 0.85 * (1 - wu);
    // 4) pecahan es: terlempar keluar, berputar, jatuh karena gravitasi
    const seeds = ob.userData["seed"] as number[][];
    shards.visible = tt > BREAK;
    if (tt > BREAK) {
      const st = tt - BREAK, fadeS = Math.max(0, 1 - st / Math.max(0.2, life - BREAK));
      shards.children.forEach((m, i) => {
        const [a, sp, up, rot, sz] = seeds[i] as [number, number, number, number, number];
        const v = R * 1.6 * sp, vy = R * 1.1 * up;
        const yy = 0.6 + vy * st - 9.8 * st * st;
        m.visible = yy > -0.2;
        m.position.set(Math.cos(a) * v * st, Math.max(0.05, yy), Math.sin(a) * v * st);
        m.rotation.set(rot + st * 9 * sp, rot * 0.5 + st * 7, st * 5);
        m.scale.setScalar(Math.max(0.3, R * 0.16) * sz * (0.4 + 0.6 * fadeS));
      });
      ((shards.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.9 * fadeS;
      ((shards.children[1] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.9 * fadeS;
    }
    glow.material.opacity = 0.7 * (tt < BREAK ? rise : Math.max(0, 1 - (tt - BREAK) / 0.4));
    glow.scale.setScalar(R * (1.4 + wu));
    if (tt > BREAK && tt < BREAK + 0.1) halo(f.x, 1.2, f.z, R * 2.2, 0, 0.9);
    if (Math.random() < 0.5) { const a = Math.random() * TAU, r = Math.random() * R; emit(6, f.x + Math.cos(a) * r, 0.3 + Math.random() * 2, f.z + Math.sin(a) * r, 1, 1.2, 1.5, 0.7, 0.2); }
  });

  // ---- FX.WINDDRILL: satu pusaran angin besar MENDATAR searah tusukan Arthur (ujung runcing di depan pedang)
  pool(FX.WINDDRILL, 6, () => {
    const g = new THREE.Group();
    g.rotation.order = "YXZ";
    const layers: [number, number, number][] = [[0.1, 1, 0.85], [0.06, 0.72, 0.95], [0.16, 1.25, 0.45]];
    layers.forEach(([top, bot, op], i) => {
      const geo = new THREE.CylinderGeometry(top, bot, 1, 28, 6, true);
      geo.translate(0, 0.5, 0);
      geo.rotateX(PI / 2);
      const tex = windTex.clone(); tex.needsUpdate = true; tex.repeat.set(3 + i, 2);
      g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending })));
    });
    return g;
  }, (ob, f, k, t) => {
    const dashEnd = Math.max(0.1, f.v);
    const u = ease(Math.min(1, f.t / dashEnd));
    const tx = f.x + (f.x2 - f.x) * u, tz = f.z + (f.z2 - f.z) * u;
    const len = Math.max(2.5, Math.hypot(tx - f.x, tz - f.z) + 2.2);
    const after = f.t > dashEnd ? (f.t - dashEnd) / Math.max(0.05, f.dur - dashEnd) : 0;
    const fade = Math.min(1, f.t / 0.12) * (1 - after);
    ob.position.set(f.x, f.y, f.z);
    // sedikit menukik ke bawah mengikuti arah tusukan
    ob.rotation.set(0.08, f.yaw, 0);
    const rad = f.r * (0.55 + 0.45 * Math.min(1, f.t / 0.25)) * (1 + after * 0.35);
    ob.scale.set(rad, rad, len);
    const col = TINT[f.c] ?? 0x7dffa0;
    ob.children.forEach((c, i) => {
      const m = matOf(c);
      m.color.setHex(i === 1 ? 0xffffff : col);
      m.opacity = (i === 2 ? 0.45 : i === 1 ? 0.7 : 0.85) * fade;
      c.rotation.z = t * (14 + i * 4) * (i % 2 ? -1 : 1);
      if (m.map) m.map.offset.y = -t * (2.4 + i * 0.6);
    });
    const fx = f.x + Math.sin(f.yaw) * len, fz = f.z + Math.cos(f.yaw) * len;
    halo(fx, f.y - 0.1, fz, 3 * fade, f.c, 0.8);
    halo((f.x + fx) / 2, f.y, (f.z + fz) / 2, rad * 2.2 * fade, f.c, 0.3);
    if (Math.random() < 0.9 * fade) {
      const a = Math.random() * TAU, along = Math.random() * len, rr = rad * (1 - along / len) * (0.6 + Math.random() * 0.5);
      emit(f.c, f.x + Math.sin(f.yaw) * along + Math.cos(f.yaw) * Math.cos(a) * rr, Math.max(0.1, f.y + Math.sin(a) * rr), f.z + Math.cos(f.yaw) * along - Math.sin(f.yaw) * Math.cos(a) * rr, 1, 2.4, 0, 0.35, 0.16);
    }
  });

  // ---- REVISI FX.EXCALIBEAM: pancaran cahaya emas LURUS dari pedang Arthur ke target.
  //      Inti putih menyilaukan + selubung emas + dua sayap cahaya, ujungnya melaju cepat ke depan lalu memudar.
  pool(FX.EXCALIBEAM, 3, () => {
    const g = new THREE.Group();
    g.rotation.order = "YXZ";
    const mk = (c: number, o: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending });
    const cyl1 = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); cyl1.translate(0, 0.5, 0); cyl1.rotateX(PI / 2);
    const tip = new THREE.SphereGeometry(1, 20, 14);
    const wing = new THREE.PlaneGeometry(1, 1); wing.translate(0, 0, 0.5); wing.rotateX(-PI / 2);
    g.add(new THREE.Mesh(cyl1, mk(0xffd866, 0.55)));      // selubung emas
    g.add(new THREE.Mesh(cyl1, mk(0xffffff, 0.95)));      // inti putih
    g.add(new THREE.Mesh(wing, mk(0xffe9a0, 0.5)));        // bilah cahaya mendatar
    g.add(new THREE.Mesh(tip, mk(0xffffff, 0.9)));         // kepala cahaya
    // REVISI: selubung cahaya lembar luar, dua pita spiral emas yang memilin sepanjang pancaran, cincin cahaya melaju
    g.add(new THREE.Mesh(cyl1, mk(0xffb830, 0.22)));
    const helix = (ph: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 120; i++) { const u = i / 120, a = u * 26 + ph; pts.push(new THREE.Vector3(Math.cos(a), Math.sin(a), u)); }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.07, 5, false);
    };
    g.add(new THREE.Mesh(helix(0), mk(0xfff0b0, 0.8)), new THREE.Mesh(helix(PI), mk(0xffd050, 0.8)));
    const ringG2 = new THREE.TorusGeometry(1, 0.06, 6, 40);
    for (let i = 0; i < 5; i++) g.add(new THREE.Mesh(ringG2, mk(i % 2 ? 0xffffff : 0xffe08a, 0.8)));
    return g;
  }, (ob, f, k, t) => {
    const len = Math.max(1, Math.hypot(f.x2 - f.x, f.z2 - f.z));
    const travel = Math.min(1, f.t / Math.max(0.05, f.v || 0.3));
    const ee = 1 - (1 - travel) * (1 - travel);
    const out = f.t > (f.v || 0.3) ? (f.t - (f.v || 0.3)) / Math.max(0.05, f.dur - (f.v || 0.3)) : 0;
    const fade = Math.max(0, 1 - out);
    const L = len * ee;
    ob.position.set(f.x, f.y, f.z);
    ob.rotation.set(0, f.yaw, 0);
    const [shell, core, wingM, tipM, bloom, hx1, hx2, ...rgs] = ob.children as THREE.Mesh[];
    const R = f.r * (0.7 + 0.5 * Math.sin(Math.min(1, f.t / 0.35) * PI * 0.5)) * (1 + out * 0.4);
    shell!.scale.set(R, R, L); core!.scale.set(R * 0.35 * (1 - out * 0.6), R * 0.35 * (1 - out * 0.6), L);
    wingM!.scale.set(R * 3.2, 1, L);
    tipM!.position.set(0, 0, L); tipM!.scale.setScalar(R * (1.2 + Math.sin(t * 40) * 0.08) * fade);
    matOf(shell!).opacity = 0.55 * fade; matOf(core!).opacity = 0.95 * fade; matOf(wingM!).opacity = 0.45 * fade; matOf(tipM!).opacity = 0.9 * fade;
    bloom!.scale.set(R * 2.1, R * 2.1, L); matOf(bloom!).opacity = 0.22 * fade;
    for (const [i, hx] of [hx1!, hx2!].entries()) { hx.scale.set(R * 0.85, R * 0.85, L); hx.rotation.z = t * (i ? -9 : 9); matOf(hx).opacity = 0.85 * fade; }
    rgs.forEach((rg, i) => {
      const u = ((t * 1.6 + i / rgs.length) % 1) * ee;
      rg.position.set(0, 0, L * u);
      rg.scale.setScalar(R * (1.1 + Math.sin(u * PI) * 0.9));
      matOf(rg).opacity = 0.8 * fade * Math.sin(u * PI);
    });
    const hx = f.x + Math.sin(f.yaw) * L, hz = f.z + Math.cos(f.yaw) * L;
    halo(hx, f.y, hz, R * 5 * fade, 1, 0.95);
    halo(f.x + Math.sin(f.yaw) * L * 0.5, f.y, f.z + Math.cos(f.yaw) * L * 0.5, R * 4 * fade, 1, 0.4);
    halo(f.x, f.y, f.z, R * 3.5 * fade, 6, 0.8);
    for (let i = 0; i < 3; i++) if (Math.random() < fade) {
      const along = Math.random() * L, a = Math.random() * TAU, rr = R * (0.4 + Math.random() * 0.9);
      emit(1, f.x + Math.sin(f.yaw) * along + Math.cos(f.yaw) * Math.cos(a) * rr, Math.max(0.1, f.y + Math.sin(a) * rr), f.z + Math.cos(f.yaw) * along - Math.sin(f.yaw) * Math.cos(a) * rr, 1, 3.2, 1.5, 0.5, 0.22);
    }
  });
  // ---- REVISI FX.EXBLAST: ledakan cahaya Excalibur yang megah.
  //      Bola cahaya putih→emas mengembang, pilar cahaya menembus langit, tiga gelombang kejut, 12 sinar bintang memancar,
  //      kilau salib (lens flare) dan hujan percikan emas.
  pool(FX.EXBLAST, 3, () => {
    const g = new THREE.Group();
    const mk = (c: number, o: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mk(0xfff4c8, 0.9));
    const ball2 = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mk(0xffc040, 0.5));
    const pg = new THREE.CylinderGeometry(1, 1.4, 1, 28, 1, true); pg.translate(0, 0.5, 0);
    const pillar = new THREE.Mesh(pg, mk(0xffffff, 0.85));
    const pillar2 = new THREE.Mesh(pg, mk(0xffd866, 0.5));
    const ringG = new THREE.RingGeometry(0.86, 1, 64); ringG.rotateX(-PI / 2);
    const rings = [0, 1, 2].map((i) => new THREE.Mesh(ringG, mk(i === 1 ? 0xffffff : 0xffd866, 0.8)));
    const rayG = new THREE.ConeGeometry(0.12, 1, 6, 1, true); rayG.translate(0, 0.5, 0);
    const rays = new THREE.Group();
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(rayG, mk(i % 2 ? 0xffffff : 0xffe08a, 0.8)); m.rotation.set(0, (i / 12) * TAU, PI / 2 - 0.35 - (i % 3) * 0.22); rays.add(m); }
    const flare = new THREE.Group();
    for (let i = 0; i < 2; i++) { const sp = glowSprite(0xffffff, 1, 0.9); (sp.material as THREE.SpriteMaterial).rotation = i * PI / 2; (sp.material as THREE.SpriteMaterial).fog = false; flare.add(sp); }
    // REVISI: mahkota 10 tombak cahaya yang menjulang di sekeliling ledakan, piringan cahaya emas di tanah,
    //         kilau bintang 4 sudut kedua, dan kelopak cahaya yang melayang naik perlahan
    const spearG = new THREE.ConeGeometry(0.5, 1, 6, 1, true); spearG.translate(0, 0.5, 0);
    const spears = new THREE.Group();
    for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(spearG, mk(i % 2 ? 0xffffff : 0xffd866, 0.8)); spears.add(m); }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48), mk(0xffc850, 0.55)); disc.rotation.x = -PI / 2;
    const flare2 = new THREE.Group();
    for (let i = 0; i < 2; i++) { const sp = glowSprite(0xfff2c0, 1, 0.8); (sp.material as THREE.SpriteMaterial).rotation = PI / 4 + i * PI / 2; (sp.material as THREE.SpriteMaterial).fog = false; flare2.add(sp); }
    const petalG = new THREE.PlaneGeometry(0.5, 1.2);
    const petals = new THREE.Group();
    for (let i = 0; i < 24; i++) petals.add(new THREE.Mesh(petalG, mk(i % 3 ? 0xffe08a : 0xffffff, 0.8)));
    g.add(ball, ball2, pillar, pillar2, ...rings, rays, flare, spears, disc, flare2, petals);
    return g;
  }, (ob, f, k, t) => {
    ob.position.set(f.x, 0, f.z);
    const R = f.r;
    const [ball, ball2, pillar, pillar2, r1, r2, r3, rays, flare, spears, disc, flare2, petals] = ob.children as THREE.Mesh[];
    const boom = Math.min(1, k / 0.22), e1 = 1 - (1 - boom) ** 3;
    const fade = k < 0.5 ? 1 : Math.max(0, 1 - (k - 0.5) / 0.5);
    ball!.position.y = ball2!.position.y = R * 0.15;
    ball!.scale.setScalar(R * (0.25 + 0.55 * e1) * (1 - Math.max(0, k - 0.4) * 0.8));
    ball2!.scale.setScalar(R * (0.35 + 0.75 * e1));
    matOf(ball!).opacity = 0.95 * fade; matOf(ball2!).opacity = 0.5 * fade;
    const ph = Math.min(1, k / 0.12);
    pillar!.scale.set(R * 0.22 * (1 - k * 0.6), 60 * ph, R * 0.22 * (1 - k * 0.6));
    pillar2!.scale.set(R * 0.42 * (1 + k * 0.3), 60 * ph, R * 0.42 * (1 + k * 0.3));
    matOf(pillar!).opacity = 0.9 * fade; matOf(pillar2!).opacity = 0.45 * fade;
    [r1, r2, r3].forEach((r, i) => {
      const kk = Math.max(0, Math.min(1, (k - i * 0.1) / 0.6));
      r!.position.y = 0.15 + i * 0.05;
      r!.scale.setScalar(R * (0.2 + 1.35 * (1 - (1 - kk) ** 2)) * (1 + i * 0.12));
      matOf(r!).opacity = 0.85 * (1 - kk) * (kk > 0 ? 1 : 0);
    });
    rays!.position.y = R * 0.15;
    rays!.rotation.y = t * 0.6;
    rays!.scale.setScalar(R * 1.4 * e1 * fade);
    rays!.children.forEach((c) => { matOf(c).opacity = 0.75 * fade; });
    flare!.position.set(0, R * 0.25, 0);
    const fl = R * 4.5 * e1 * (1 - k) * (1 + Math.sin(t * 30) * 0.05);
    flare!.children.forEach((c) => { c.scale.set(Math.max(0.01, fl), Math.max(0.01, fl * 0.07), 1); ((c as THREE.Sprite).material as THREE.SpriteMaterial).opacity = 0.9 * (1 - k); });
    spears!.children.forEach((sp, i) => {
      const a = (i / 10) * TAU + 0.3, kk = clamp01((k - 0.05 - (i % 5) * 0.03) / 0.25);
      const h = R * (1.6 + (i % 3) * 0.5) * (1 - (1 - kk) ** 3);
      sp.position.set(Math.cos(a) * R * 0.62, 0, Math.sin(a) * R * 0.62);
      sp.scale.set(R * 0.07, Math.max(0.01, h), R * 0.07);
      matOf(sp).opacity = 0.85 * fade * (kk > 0 ? 1 : 0);
    });
    disc!.position.y = 0.12;
    disc!.scale.setScalar(R * (0.4 + 0.8 * e1));
    matOf(disc!).opacity = 0.5 * fade;
    flare2!.position.set(0, R * 0.25, 0);
    const fl2 = R * 2.6 * e1 * (1 - k) * (1 + Math.sin(t * 24) * 0.06);
    flare2!.children.forEach((c) => { c.scale.set(Math.max(0.01, fl2), Math.max(0.01, fl2 * 0.06), 1); ((c as THREE.Sprite).material as THREE.SpriteMaterial).opacity = 0.75 * (1 - k); });
    petals!.children.forEach((pt, i) => {
      const a = (i / 24) * TAU + i * 0.37, rr = R * (0.25 + (i % 5) * 0.15) * (0.4 + e1);
      pt.position.set(Math.cos(a + k * 1.5) * rr, R * 0.1 + k * R * (0.6 + (i % 4) * 0.25), Math.sin(a + k * 1.5) * rr);
      pt.rotation.set(t * 2 + i, a + t, i);
      pt.scale.setScalar(0.6 + (i % 3) * 0.3);
      matOf(pt).opacity = 0.85 * fade * Math.min(1, k * 6);
    });
    halo(f.x, R * 0.2, f.z, R * 3.2 * fade, 1, 0.9);
    halo(f.x, R * 0.2, f.z, R * 1.6 * fade, 6, 1);
    const n = Math.round(6 * fade);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, r = Math.random() * R * 1.1;
      emit(1, f.x + Math.cos(a) * r, 0.3 + Math.random() * R * 0.6, f.z + Math.sin(a) * r, 1, 4, 3, 1.0, 0.3);
    }
  });

  // ---- FX.SANDWAVE: dinding pasir gurun melengkung yang menyapu ke depan (Ali)
  const duneGeo = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 28, 3, true, -0.55, 1.1); g.translate(0, 0.5, 0); return g; })();
  pool(FX.SANDWAVE, 12, () => {
    const g = new THREE.Group();
    const mk = (c: number, o2: number, add: boolean) => new THREE.MeshBasicMaterial({ map: swirlTex, color: c, transparent: true, opacity: o2, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
    const outer = new THREE.Mesh(duneGeo, mk(0x9a6c38, 0.7, false));
    const inner = new THREE.Mesh(duneGeo, mk(0xffd590, 0.6, true)); inner.scale.set(0.96, 0.8, 0.96);
    g.add(outer, inner);
    return g;
  }, (ob, f, k, t) => {
    ob.position.set(f.x, 0, f.z);
    ob.rotation.set(0, f.yaw, 0);
    const d = 0.8 + (f.v || 6) * ease(k);
    const h = f.r * Math.sin(Math.min(1, k * 1.4) * PI * 0.5 + 0.2) * (1 - k * 0.6);
    ob.scale.set(d, Math.max(0.05, h), d);
    const fade = Math.min(1, (1 - k) * 2.2);
    const [outer, inner] = ob.children as THREE.Mesh[];
    matOf(outer!).opacity = 0.65 * fade; matOf(inner!).opacity = 0.55 * fade;
    if (matOf(outer!).map) matOf(outer!).map!.offset.x = t * 0.6;
    if (Math.random() < 0.8 * fade) {
      const a = f.yaw + (Math.random() - 0.5) * 1.1;
      emit(7, f.x + Math.sin(a) * d, h * (0.5 + Math.random() * 0.6), f.z + Math.cos(a) * d, 1, 1.8, -1.2, 0.6, 0.2);
    }
    halo(f.x + Math.sin(f.yaw) * d, h * 0.5, f.z + Math.cos(f.yaw) * d, h * 2 * fade, 7, 0.35);
  });
  pool(FX.DOMAIN, 1, () => {
    const g = new THREE.Group();
    const d = new THREE.Mesh(new THREE.CircleGeometry(1, 48), fxMat(0x1a0838, 0.45));
    d.rotation.x = -PI / 2;
    const r = new THREE.Mesh(ringGeo, fxMat(0xb46cff, 0.9));
    const r2 = new THREE.Mesh(ringGeo, fxMat(0xe2c4ff, 0.8));
    r2.scale.setScalar(0.5);
    const sig = new THREE.Mesh(sigilGeo, addV(0xc79bff));
    sig.scale.setScalar(0.8);
    sig.position.y = 0.02;
    const sw = swirl(0x7a3dff, 1);
    sw.position.y = 0.01;
    g.add(d, r, r2, sig, sw);
    return g;
  }, (ob, f, k, t) => {
    ob.position.set(0, 0.05, 0);
    ob.scale.set(f.r, 1, f.r);
    matOf(ob.children[0]!).opacity = 0.45 * Math.min(1, f.t * 2) * Math.min(1, (1 - k) * 6);
    ob.children[2]!.rotation.y = t;
    const fade = Math.min(1, f.t * 2) * Math.min(1, (1 - k) * 6);
    ob.children[3]!.rotation.y = -t * 0.25;
    matOf(ob.children[3]!).opacity = 0.9 * fade;
    ob.children[4]!.rotation.z = t * 0.5;
    matOf(ob.children[4]!).opacity = 0.3 * fade;
  });
  pool(FX.LASER, 5, () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(cyl(0.25, 0.25, 1, 10), fxMat(0xffe99a, 0.3, true)),
      new THREE.Mesh(cyl(0.1, 0.1, 1, 8), fxMat(0xfff9de, 0.95, true)));
    return g;
  }, (ob, f, k) => {
    const dx = f.x2 - f.x, dy = f.y2 - f.y, dz = f.z2 - f.z;
    const length = Math.hypot(dx, dy, dz);
    ob.position.set((f.x + f.x2) / 2, (f.y + f.y2) / 2, (f.z + f.z2) / 2);
    ob.quaternion.setFromUnitVectors(upVector, direction.set(dx, dy, dz).normalize());
    ob.scale.set(f.r * 4 * (1 - k * 0.6), length, f.r * 4 * (1 - k * 0.6));
    for (const child of ob.children) matOf(child).opacity = (child === ob.children[0] ? 0.28 : 0.95) * (1 - k);
    halo(f.x, f.y, f.z, 2.5 * (1 - k), 1, 0.8);
  });
  const featherGeo = sheet([[-.09,0,0],[-.12,.35,0],[0,1.1,.03],[.12,.35,0],[.09,0,0]]);
  featherGeo.rotateX(PI / 2);
  pool(FX.FEATHERS, 8, () => {
    const mesh = new THREE.InstancedMesh(featherGeo, fxMat(0xfff5cf, 1, true), 16);
    mesh.frustumCulled = false; return mesh;
  }, (ob, f, k) => {
    ob.position.set(f.x, f.y + Math.sin(k * PI) * 0.7, f.z);
    ob.rotation.y = f.yaw;
    const mesh = ob as THREE.InstancedMesh;
    for (let i = 0; i < 16; i++) {
      const a = f.v===1 ? -.14+i/15*.28 : i * TAU / 16, r = f.r * ease(k);
      o.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); o.rotation.set(0, a, 0); o.scale.setScalar((1 - k) * 1.8); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true; matOf(mesh).color.set(f.v===1?0xb68c36:TINT[f.c] ?? 0xffffff); matOf(mesh).opacity = 1 - k;
  });
  const fragmentGeo = new THREE.OctahedronGeometry(0.3);
  pool(FX.ERUPTION, 12, () => {
    const mesh = new THREE.InstancedMesh(fragmentGeo, fxMat(0xffffff), 10); mesh.frustumCulled = false; return mesh;
  }, (ob, f, k) => {
    ob.position.set(f.x, f.y, f.z);
    const mesh = ob as THREE.InstancedMesh;
    for (let i = 0; i < 10; i++) {
      const a = i * TAU / 10 + f.yaw, r = f.r * k;
      o.position.set(Math.cos(a) * r, Math.sin(k * PI) * (2 + i % 3), Math.sin(a) * r); o.rotation.set(k * 5, a + k * 3, k * 2); o.scale.set((1 - k) * (0.9 + i % 3 * 0.35), (1 - k) * (1.3 + i % 2), (1 - k) * .7); o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, tint.set(i % 2 ? TINT[f.c] ?? 0xffffff : f.c === 2 ? 0x151a24 : TINT[f.c] ?? 0xffffff));
    }
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; matOf(mesh).opacity = 1 - k;
    halo(f.x, 0.5, f.z, f.r * 2 * (1 - k), f.c, 0.5);
  });
  const thrustGeo = shard(0.22, 1, 0.35);
  thrustGeo.rotateX(PI / 2);
  pool(FX.THRUST, 4, () => new THREE.Mesh(thrustGeo, fxMat(0xdff3ff)), (ob, f, k) => {
    ob.position.set(f.x, f.y, f.z);
    ob.rotation.y = f.yaw;
    ob.scale.set(1 + (f.v === 3 ? 1.5 : 0), 1, f.r * (0.4 + 0.6 * ease(k)));
    matOf(ob).opacity = 0.75 * (1 - k);
    const reach = f.r * (0.4 + 0.6 * ease(k));
    halo(f.x + Math.sin(f.yaw) * reach, f.y, f.z + Math.cos(f.yaw) * reach, (f.v === 3 ? 5 : 3) * (1 - k), 0, 0.8);
  });

  // Physical black-and-gold judgment weapons. Bounded pools; no light-column fallback.
  const judgmentWeapon = (spear: boolean) => {
    const pb=new PB();
    pb.aim(crystal(spear?.17:.35,spear?2.4:3.1,6,.32,.24),0xc49a3c,[0,0,0],[0,-1,0]);
    pb.aim(crystal(spear?.09:.23,spear?2.1:2.8,6,.32,.18),0x191820,[0,-.12,.035],[0,-1,0]);
    pb.add(cyl(.055,.065,spear?2.8:.85,10),0xc49a3c,[0,spear?1.4:.5,0]);
    pb.add(box(spear?.55:1.1,.1,.18),0xf0cc70,[0,.1,0]);
    pb.add(gem(.11,.25,.6),0xc49a3c,[0,spear?2.9:1.05,0]);
    const g=pb.build();g.traverse(child=>{if(child instanceof THREE.Mesh){child.material=m.lit;}});return g;
  };
  for(const [kind,spear] of [[FX.JUDGMENT_SWORD,false],[FX.JUDGMENT_SPEAR,true]] as const) {
    pool(kind,spear?8:18,()=>judgmentWeapon(spear),(ob,f,k)=>{
      const landing=f.v>0?f.v:.4;
      const drop=Math.min(1,Math.max(0,(f.t-(landing-.55))/.55));
      const linger=Math.max(0,(f.t-landing)/.6);
      ob.position.set(f.x,3+(1-drop*drop)*22,f.z);
      ob.rotation.set(0,f.yaw,0);ob.scale.setScalar(f.r*Math.max(0,1-linger));
    });
  }
  pool(FX.EXECUTION_WHEEL,12,()=>{
    const pb=new PB().add(tor(1,.045,TAU,40),0xc49a3c).add(tor(.78,.02,TAU,32),0xf0cc70);
    for(let i=0;i<12;i++){const a=i*TAU/12;pb.aim(crystal(.055,.4,5,.22),0xc49a3c,[Math.sin(a),Math.cos(a),0],[Math.sin(a),Math.cos(a),0]);pb.add(gem(.07,.22,.3),0x141218,[Math.sin(a)*.88,Math.cos(a)*.88,.02],[0,0,-a]);}
    return pb.build();
  },(ob,f,k)=>{
    ob.position.set(f.x,f.v===2?.5:1.8,f.z);
    ob.rotation.set(f.v===2?PI/2:0,f.v===2?0:f.yaw,k*TAU*2);
    ob.scale.setScalar((f.v===2?f.r:Math.min(2.5,f.r))*(1-k*.5));
  });
  pool(FX.JUDGMENT_CHAIN,16,()=>{
    const pb=new PB();
    for(const side of [-1,1])for(let i=0;i<14;i++){
      const y=i*.3;pb.add(tor(.11,.027,TAU,10),i%3===0?0x49424a:0xc49a3c,[side*(.55+Math.sin(i*.4)*.15),y,0],[i%2?PI/2:0,0,side*.2]);
    }
    return pb.build();
  },(ob,f,k)=>{
    const grow=Math.min(1,f.t*6),fade=Math.max(0,(1-k)/.25);
    ob.position.set(f.x,0,f.z);ob.rotation.set(0,f.yaw,0);ob.scale.set(f.r*.7,grow*Math.min(1,fade),f.r*.7);
  });
  pool(FX.ECLIPSE,6,()=>{
    const group=new THREE.Group();
    const dark=new THREE.Mesh(new THREE.RingGeometry(0,1,64),fxMat(0x131019,.85));dark.rotation.x=-PI/2;group.add(dark);
    const edge=new THREE.Mesh(new THREE.RingGeometry(.95,1,64),fxMat(0xc49a3c,.9));edge.rotation.x=-PI/2;group.add(edge);
    return group;
  },(ob,f,k)=>{
    ob.position.set(f.x,.1,f.z);ob.scale.set(f.r,1,f.r);
    const dark=ob.children[0];if(dark instanceof THREE.Mesh){
      // Shader disc keeps the exact hollow centre of the marked ring.
      dark.visible=f.v===0;matOf(dark).opacity=.8*Math.min(1,(1-k)*4);
    }
    const edge=ob.children[1];if(edge)matOf(edge).opacity=Math.min(1,(1-k)*4);
  });

  // ---- boss telegraphs
  // All danger zones share one draw, with the exact simulation cone angle.
  const WARNING_SLOTS = 96;
  const warningAngle = new THREE.InstancedBufferAttribute(new Float32Array(WARNING_SLOTS), 1);
  const warningProgress = new THREE.InstancedBufferAttribute(new Float32Array(WARNING_SLOTS), 1);
  const warningInner = new THREE.InstancedBufferAttribute(new Float32Array(WARNING_SLOTS), 1);
  const warningGeo = new THREE.CircleGeometry(1, 48);
  warningGeo.rotateX(-PI / 2);
  warningGeo.setAttribute("aAngle", warningAngle);
  warningGeo.setAttribute("aProgress", warningProgress);
  warningGeo.setAttribute("aInner", warningInner);
  const warnings = inst(warningGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute float aAngle; attribute float aProgress; attribute float aInner;
      varying vec2 vP; varying vec3 vC; varying float vA; varying float vT; varying float vI;
      void main(){vP=position.xz;vC=instanceColor;vA=aAngle;vT=aProgress;vI=aInner;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vP;varying vec3 vC;varying float vA;varying float vT;varying float vI;
      void main(){float r=length(vP);float a=abs(atan(vP.x,vP.y));
        if(a>vA || r<vI)discard;
        float edge=smoothstep(.94,.975,r);
        float sides=vA<3.14 ? 1.-smoothstep(.0,.025,vA-a) : 0.;
        float fill=1.-smoothstep(vT-.02,vT+.02,r);
        float stripes=.5+.5*sin((vP.x+vP.y)*45.);
        gl_FragColor=vec4(vC,.13+fill*.18+max(edge,sides)*.55+stripes*.035);}`,
  }), WARNING_SLOTS);
  // Allocate instanceColor before the first shader compile, including the empty menu.
  warnings.setColorAt(0, new THREE.Color(0xffffff));
  warnings.renderOrder = 1;

  let lastActive = -1;
  let pop = 0;

  function update(g: Game, dt: number, t: number, pxScale: number) {
    parts.mat.uniforms["uScale"]!.value = pxScale;
    hi = 0;
    for (const q of g.puffs) emit(q.c, q.x, q.y, q.z, Math.min(q.n, 18), q.sp);
    g.puffs.length = 0;

    // ---- hero
    const p = g.p;
    if (lastActive !== g.active) {
      lastActive = g.active;
      pop = 0.25;
    }
    pop = Math.max(0, pop - dt);
    anim.t = t;
    anim.dt = dt;
    anim.mv += ((p.moving ? 1 : 0) - anim.mv) * (1 - Math.exp(-12 * dt));
    anim.walk += dt * 11 * anim.mv;
    anim.k = p.atkT > 0 ? 1 - p.atkT / p.atkDur : -1;
    // Anastasya mode tombak memakai combo 6 gerakan; hero lain tetap combo 4
    anim.step = g.active === 0 && (g.heroes[0]?.eT ?? 0) > 0 ? (p.anaStep ?? 0) : (p.atkStep + 3) % 4;
    anim.cast = p.castT;
    let si = 0;
    const shadow = (x: number, z: number, r: number) => {
      if (si >= 64) return;
      o.position.set(x, 0.035, z);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(r);
      o.updateMatrix();
      shadows.setMatrixAt(si++, o.matrix);
    };
    const tz = g.taunt;
    heroes.forEach((h, i) => {
      const on = i === g.active && g.phase !== "menu";
      // Ali tetap terlihat di posisinya selama taunt walau pemain sudah ganti hero
      if (!on && i === ALI_HERO && tz && g.phase !== "menu") {
        h.root.visible = true;
        h.root.position.set(tz.x, 0, tz.z);
        h.root.rotation.set(0, tz.yaw, 0);
        h.root.scale.set(1, 1, 1);
        decoyAnim.t = t; decoyAnim.dt = dt;
        decoyAnim.k = -1; decoyAnim.step = 3; decoyAnim.mv = 0;
        h.update(g, decoyAnim, emit);
        shadow(tz.x, tz.z, 0.55);
        return;
      }
      h.root.visible = on && !(p.hurtT > 0 && Math.floor(t * 30) % 2 === 0);
      if (!on) return;
      h.root.position.set(p.x, p.y, p.z);
      h.root.rotation.set(p.dashT > 0 ? 0.55 : 0, p.yaw, 0);
      const s = 1 - pop * 1.5;
      h.root.scale.set(s, 1 + pop, s);
      h.update(g, anim, emit);
    });
    if (g.phase !== "menu") shadow(p.x, p.z, 0.55 * Math.max(0.4, 1 - p.y * 0.2));
    const shOn = g.shield > 0 && g.phase !== "menu";
    // REVISI 3: perisai Arab "muncul" (mengembang dari tubuh sambil berputar cepat) setiap shield diberikan/diperbarui
    if (g.shield > shPrev + 1) shPop = 0;
    shPrev = g.shield; shPop = Math.min(1, shPop + dt * 2.2);
    shieldBubble.visible = shieldRim.visible = shieldPlates.visible = shieldSeal.visible = shOn;
    if (shOn) {
      const fr = g.shieldMax > 0 ? g.shield / g.shieldMax : 0;
      shieldBubble.position.set(p.x, p.y + 1, p.z); shieldBubble.scale.set(1, 1.15, 1);
      (shieldBubble.material as THREE.MeshBasicMaterial).opacity = 0.16 + fr * 0.2 + Math.sin(t * 5) * 0.04;
      shieldBubble.rotation.y = t * 0.3;
      shieldSeal.position.set(p.x, 0.06, p.z); shieldSeal.rotation.y = -t * 0.6;
      (shieldSeal.material as THREE.MeshBasicMaterial).opacity = 0.45 + fr * 0.35;
      shieldPlates.children.forEach((sg, i) => { sg.position.y = Math.sin(t * 2.4 + i * 1.6) * 0.1; });
      shieldPlates.position.set(p.x, p.y + 0.95 + Math.sin(t * 2) * 0.08, p.z);
      const pop = 1 + 2.7 * (shPop - 1) ** 3 + 1.7 * (shPop - 1) ** 2; // ease-out-back
      shieldPlates.rotation.y = t * 1.6 + (1 - shPop) * (1 - shPop) * 9;
      shieldPlates.scale.setScalar((0.8 + 0.2 * fr) * Math.max(0.05, pop));
      shieldSeal.scale.setScalar(1 + (1 - shPop) * 1.6);
      if (shPop < 0.6 && Math.random() < 0.8) { const a = Math.random() * TAU; emit(7, p.x + Math.cos(a) * 1.4, p.y + 0.4 + Math.random(), p.z + Math.sin(a) * 1.4, 2, 2, 0.5, 0.6, 0.22); }
      shieldRim.position.set(p.x, p.y + 0.15 + ((t * 0.8) % 1) * 1.8, p.z);
      (shieldRim.material as THREE.MeshBasicMaterial).opacity = 0.25 + fr * 0.3;
      if (Math.random() < dt * 10) emit(7, p.x + (Math.random() - 0.5) * 1.6, p.y + 0.3, p.z + (Math.random() - 0.5) * 1.6, 1, 1.2, -0.5, 0.6, 0.18);
    }
    tauntRing.visible = tauntRing2.visible = !!tz && g.phase !== "menu";
    if (tz) {
      tauntRing.position.set(tz.x, 0.07, tz.z); tauntRing.rotation.y = t * 1.5; tauntRing.scale.setScalar(1 + Math.sin(t * 8) * 0.06);
      tauntRing2.position.set(tz.x, 0.075, tz.z); tauntRing2.rotation.y = -t * 0.8;
      if (Math.random() < dt * 18) emit(7, tz.x + (Math.random() - 0.5) * 3, 0.2, tz.z + (Math.random() - 0.5) * 3, 1, 2, -0.3, 0.8, 0.22);
    }
    if (p.dashT > 0) emit([0, 1, 2, 3, 1, 5, 6, 7][g.active] ?? 0, p.x, p.y + 0.9, p.z, 3, 2, 0, 0.35, 0.3);

        // Petir aktif selama Gilgamesh melayang melancarkan Enuma Elish
    eaCharge.visible = !!g.ea && g.active === 4;
    if (eaCharge.visible && eaTip && g.ea) {
      eaTip.updateWorldMatrix(true, false);
      eaTip.getWorldPosition(eaPoint);
      const e = g.ea;
      const T1 = GIL_Q.rise, T2 = T1 + GIL_Q.spin;

      if (e.t < T2) {
        // FASE 1: Ea diangkat & berputar kencang — Petir gahar, tebal, dan sangat banyak
        const spinPower = Math.min(1, e.t / T1);

        eaArcs.forEach(({ core, glow }, i) => {
          if (i < 8) {
            // Lapis A: 8 Petir spiral rapat membungkus putaran 3 silinder Ea secara ganas
            const a = (i * TAU) / 8 + t * (i % 2 ? -5.5 : 5.5);
            const r = 0.26 + Math.sin(t * 30 + i * 3) * 0.12;
            const hOffset = ((i / 7) * 1.8 - 0.9) * spinPower;
            const x = eaPoint.x + Math.cos(a) * r;
            const z = eaPoint.z + Math.sin(a) * r;
            const y = eaPoint.y + hOffset;

            // Tebal & menyengat di sekitar bilah Ea
            core.set(eaPoint.x, eaPoint.y + hOffset * 0.4, eaPoint.z, x, y, z, 1.2 * spinPower, 0.048);
            glow.set(eaPoint.x, eaPoint.y + hOffset * 0.4, eaPoint.z, x, y, z, 1.4 * spinPower, 0.22);
            matOf(core.mesh).opacity = spinPower * (0.85 + Math.sin(t * 40 + i) * 0.15);
            matOf(glow.mesh).opacity = spinPower * 0.75;
          } else {
            // Lapis B: 10 Petir raksasa meloncat liar ke udara dan langit di sekeliling Gilgamesh
            const a = ((i - 8) * TAU) / 10 + Math.sin(t * 18 + i) * 0.4;
            const jumpR = (1.8 + ((i % 3) * 1.2) + Math.sin(t * 22 + i) * 0.6) * spinPower;
            const jumpY = (1.2 + ((i % 4) * 0.9) + Math.sin(t * 28 + i * 2) * 0.5) * spinPower;
            const x = eaPoint.x + Math.cos(a) * jumpR;
            const z = eaPoint.z + Math.sin(a) * jumpR;
            const y = eaPoint.y + jumpY;

            core.set(eaPoint.x, eaPoint.y, eaPoint.z, x, y, z, 1.6 * spinPower, 0.055);
            glow.set(eaPoint.x, eaPoint.y, eaPoint.z, x, y, z, 1.8 * spinPower, 0.26);
            matOf(core.mesh).opacity = spinPower * (0.9 + Math.sin(t * 35 + i * 4) * 0.1);
            matOf(glow.mesh).opacity = spinPower * 0.85;
          }
        });

        // Dentum halo cahaya merah tebal di sekitar Ea saat berputar
        halo(eaPoint.x, eaPoint.y, eaPoint.z, 7 * spinPower, 4, 0.75);
      } else {
        // FASE 2: Gilgamesh mengarahkan Ea menunjuk ke bawah — petir tersusun SIMETRIS:
        // 12 petir membentuk kerucut rapi (sudut sama rata, jari-jari sama) + 6 petir inti lurus ke pusat target
        const strikeProg = Math.min(1, (e.t - T2) / GIL_Q.strike);
        const curY = eaPoint.y + (0 - eaPoint.y) * strikeProg;
        eaArcs.forEach(({ core, glow }, i) => {
          if (i < 12) {
            const spreadA = (i * TAU) / 12 + t * 1.2;
            const ring = 3.2 * (1 - strikeProg * 0.55);
            const targetX = e.x + Math.cos(spreadA) * ring;
            const targetZ = e.z + Math.sin(spreadA) * ring;
            core.set(eaPoint.x, eaPoint.y, eaPoint.z, targetX, curY, targetZ, 0.9, 0.05);
            glow.set(eaPoint.x, eaPoint.y, eaPoint.z, targetX, curY, targetZ, 1.1, 0.22);
          } else {
            const a = ((i - 12) * TAU) / 6 + t * -2;
            const tx = e.x + Math.cos(a) * 0.45, tz = e.z + Math.sin(a) * 0.45;
            core.set(eaPoint.x, eaPoint.y, eaPoint.z, tx, curY, tz, 0.5, 0.07);
            glow.set(eaPoint.x, eaPoint.y, eaPoint.z, tx, curY, tz, 0.7, 0.3);
          }
          matOf(core.mesh).opacity = 0.95;
          matOf(glow.mesh).opacity = 0.8;
        });

              halo(eaPoint.x, eaPoint.y, eaPoint.z, 9, 4, 0.85);
      }
    }
    let np=0;

    const portal=(x:number,y:number,z:number,tx:number,ty:number,tz:number,s:number)=>{
      if(np>=256||s<=0.01)return;o.position.set(x,y,z);direction.set(tx,ty,tz);o.lookAt(direction);o.rotateZ(t*1.5+np);o.scale.setScalar(s);o.updateMatrix();
      portals.setMatrixAt(np,o.matrix);portalBlooms.setMatrixAt(np,o.matrix);portalCores.setMatrixAt(np++,o.matrix);
    };
    const gate=g.gate;
    if(gate){const el=GIL_E.dur-gate.t;gate.portals.forEach((q,i)=>{const open=Math.min(1,Math.max(0,(el-(i%20)*0.02)/0.4))*Math.min(1,gate.t/0.5);portal(q.x,q.y,q.z,gate.fx,gate.fy??0,gate.fz,1.2*open*(1+Math.sin(t*6+i)*0.05));});}
    const nbl=[0,0,0,0];
    for(const b of g.blades){const im=blades[b.v],n=nbl[b.v]??0;if(!im||n>=GIL_E.weapons)continue;
      o.position.set(b.x,b.y+(b.t<=0?0.6:0),b.z);direction.set(o.position.x+b.vx,o.position.y+b.vy,o.position.z+b.vz);o.lookAt(direction);o.scale.setScalar(b.t<=0?Math.max(0.01,1+b.t/GIL_E.stuck):1);o.updateMatrix();im.setMatrixAt(n,o.matrix);nbl[b.v]=n+1;
      o.scale.set(o.scale.x*1.35,o.scale.y*1.35,o.scale.z*1.08);o.updateMatrix();bladeAura[b.v]?.setMatrixAt(n,o.matrix);
    }
    blades.forEach((im,i)=>{im.count=nbl[i]??0;im.instanceMatrix.needsUpdate=true;});
    bladeAura.forEach((im,i)=>{im.count=nbl[i]??0;im.instanceMatrix.needsUpdate=true;});
    gobAuraMat.opacity=0.32+Math.sin(t*9)*0.1;
    let nl=0,nsp=0;const chn=g.chains;
    if(chn){
      // Urutan memudar: rantai memudar dulu (t 1.7→0.7), BARU portal menutup (t 0.7→0)
      const el=GIL_R.fade-chn.t,chainVis=Math.min(1,Math.max(0,(chn.t-0.7)/1.0)),portalVis=Math.min(1,Math.max(0,chn.t/0.7));
      linkMat.opacity=spearMat.opacity=chainVis;
      for(const an of chn.anchors){portal(an.x,an.y,an.z,an.hx,an.hy,an.hz,0.75*Math.min(1,el/0.25)*portalVis);
        if(chainVis<=0.01||el<an.d)continue;
        const dx=an.hx-an.x,dy=an.hy-an.y,dz=an.hz-an.z,len=Math.hypot(dx,dy,dz)||1;
        const spacing=Math.max(0.27,len/47),N=Math.min(48,Math.floor(len/spacing)+1),slack=chn.caught?0.06:0.3;
        for(let i=0;i<N&&nl<GIL_R.chains*48;i++){const u=Math.min(1,i*spacing/len),sag=Math.sin(u*PI)*slack;
          o.position.set(an.x+dx*u,an.y+dy*u-sag,an.z+dz*u);direction.set(an.hx,an.hy,an.hz);o.lookAt(direction);o.rotateY(PI/2);o.rotateX(i%2?PI/2:0);o.scale.setScalar(1);o.updateMatrix();links.setMatrixAt(nl,o.matrix);o.scale.setScalar(1.45);o.updateMatrix();linkAura.setMatrixAt(nl++,o.matrix);
        }
        if(nsp<GIL_R.chains){o.position.set(an.hx,an.hy,an.hz);direction.set(an.hx+dx/len,an.hy+dy/len,an.hz+dz/len);o.lookAt(direction);o.scale.setScalar(1.2);o.updateMatrix();spears.setMatrixAt(nsp++,o.matrix);}
      }
    }
    // Lilitan: saat rantai menjerat, tiap rantai membentuk spiral rapat MELILIT tubuh target (boss / world boss / Gilgamesh),
    // makin lama makin kencang, ditutup cincin segel emas berdenyut di beberapa ketinggian.
    let ncl=0,nse=0;
    if(chn&&chn.caught){
      const tg=chn.tid>=0?g.enemies.find(e=>e.id===chn.tid&&!e.dead):undefined;
      const chainVis=Math.min(1,Math.max(0,(chn.t-0.7)/1.0));
      if(tg&&chainVis>0.01){
        const king=tg.boss===KING_BOSS, big=tg.kind===2;
        const feet=king?Math.max(0,tg.y)*KING.modelScale:Math.max(0,tg.y);
        const H=king?3.6:big?Math.max(1.6,tg.r*1.6):Math.max(0.8,tg.r*1.3);
        const R0=king?0.95:Math.max(0.45,tg.r*(big?0.62:0.75));
        const age=GIL_R.fade-chn.t, wrap=Math.min(1,Math.max(0,(age-0.15)/0.7));
        const bands=chn.anchors.length, y0=feet+H*0.12, y1=feet+H*0.95;
        for(let b=0;b<bands;b++){
          const an=chn.anchors[b]!;
          const yb=y0+(y1-y0)*(b/(bands-1||1));
          const a0=Math.atan2(an.hz-tg.z,an.hx-tg.x), turns=1.35*wrap, dir=b%2?1:-1;
          const R=R0*(1.25-0.25*wrap)*(1+Math.sin(t*20+b)*0.015);
          const steps=Math.max(2,Math.floor(TAU*R*turns/0.26));
          for(let i=0;i<steps&&ncl<COIL_MAX;i++){
            const u=i/steps,a=a0+dir*u*TAU*turns,yy=yb+(u-0.5)*(H/bands)*0.9;
            const a2=a+dir*0.1;
            o.position.set(tg.x+Math.cos(a)*R,yy,tg.z+Math.sin(a)*R);
            direction.set(tg.x+Math.cos(a2)*R,yy+(H/bands)*0.9*0.1/(TAU*turns||1),tg.z+Math.sin(a2)*R);
            o.lookAt(direction);o.rotateY(PI/2);o.rotateX(i%2?PI/2:0);o.scale.setScalar(king||big?1.15:0.9);o.updateMatrix();
            coilLinks.setMatrixAt(ncl,o.matrix);o.scale.multiplyScalar(1.45);o.updateMatrix();coilAura.setMatrixAt(ncl++,o.matrix);
          }
          if(b%3===1&&nse<16&&wrap>0.6){
            o.position.set(tg.x,yb,tg.z);o.rotation.set(PI/2,0,t*2*dir);const rs=R*(1.12+Math.sin(t*8+b)*0.04);o.scale.set(rs,rs,rs);o.updateMatrix();coilSeals.setMatrixAt(nse++,o.matrix);
          }
          if(Math.random()<0.25)emit(1,tg.x+(Math.random()-0.5)*R*2,yb,tg.z+(Math.random()-0.5)*R*2,1,1.2,0.4,0.4,0.18);
        }
        halo(tg.x,(y0+y1)/2,tg.z,(R0*4+2)*wrap*chainVis,1,0.45);
        coilSealMat.opacity=(0.55+Math.sin(t*10)*0.25)*chainVis;
      }
    }
    coilLinks.count=coilAura.count=ncl;coilLinks.instanceMatrix.needsUpdate=coilAura.instanceMatrix.needsUpdate=true;
    coilSeals.count=nse;coilSeals.instanceMatrix.needsUpdate=true;
    links.count=linkAura.count=nl;links.instanceMatrix.needsUpdate=linkAura.instanceMatrix.needsUpdate=true;spears.count=nsp;spears.instanceMatrix.needsUpdate=true;
    for(const im of [portals,portalCores,portalBlooms]){im.count=np;im.instanceMatrix.needsUpdate=true;}

        // ---- enemies
    const ns = [0, 0, 0, 0];
    const ng = [0, 0, 0, 0];
const nbat = [0, 0, 0, 0], nbr = [0, 0, 0, 0], nsh = [0, 0, 0, 0];
let ni = 0, nshield = 0, nelite = 0;
    let bossSeen: BossRig | null = null;
    for (const e of g.enemies) {
      // spawnT ≥ 50 = pembukaan Gilgamesh di singgasana (model tampil penuh, hanya belum bisa diserang)
      const sc = e.spawnT > 0 && e.spawnT < 50 ? Math.max(.1, 1 - e.spawnT / (e.phase === 2 ? 1.2 : .7)) : 1;
      const hit = e.hitT > 0;
      if (e.freezeT > 0) col.setRGB(0.65, 0.95, 1.5);
      else if (hit) col.setRGB(2, 2, 2);
      else if (e.slowT > 0) col.setRGB(0.75, 0.9, 1.25);
      else col.setRGB(1, 1, 1);
      if (e.kind !== 2 && !hit && e.freezeT <= 0) col.multiply(tint.set([0xb8e7ff,0xff8248,0xa895dd,0xf1d586][e.zone] ?? 0xffffff));
      if(e.auraT>0 && e.kind!==2)halo(e.x,e.y+e.r*2,e.z,1.1,[0,1,2,3,1][e.aura]??0,.35);
      shadow(e.x, e.z, e.r * sc);
      if (shieldActive(e.shield, e.bindT > 0) && e.kind !== 2 && nshield < 64) {
        o.position.set(e.x, e.y + e.r * 0.8, e.z);
        o.rotation.set(0, t * 0.35, 0);
        const sr = e.r * 1.75 * (1 + Math.sin(t * 5 + e.id) * 0.035);
        o.scale.setScalar(sr);
        o.updateMatrix();
        shieldBubbles.setMatrixAt(nshield, o.matrix);
        shieldBubbles.setColorAt(nshield++, shieldCol.set(PALETTE[e.shieldEl === 2 ? 3 : e.shieldEl] ?? 0xffffff));
      }
      if ((e.elite > 0 || (e.kind === 2 && shieldActive(e.shield, e.bindT > 0))) && nelite < 64) {
        o.position.set(e.x, 0.09, e.z);
        o.rotation.set(0, t * (e.elite === 2 ? 2.5 : -1.2), 0);
        o.scale.setScalar(e.r * (1.65 + Math.sin(t * 6 + e.id) * 0.15));
        o.updateMatrix();
        eliteRings.setMatrixAt(nelite, o.matrix);
        eliteRings.setColorAt(nelite++, shieldCol.set(e.kind === 2 ? PALETTE[e.shieldEl === 2 ? 3 : e.shieldEl] ?? 0xffffff : [0xffffff, 0xff5a4a, 0xffd866, 0xb46cff][e.elite] ?? 0xffffff));
      }
      if (e.kind === 2) {
        const rig = (e.boss < 3 && e.mini !== undefined ? bosses[8 + e.mini] : bosses[e.boss]) ?? bosses[0]!;
        bossSeen = rig;
        rig.root.visible = true;
        rig.root.position.x = e.x;
        rig.root.position.z = e.z;
        rig.root.rotation.y = e.yaw;
        rig.root.scale.setScalar(rig.scale * sc * (hit ? 1.04 : 1));
        rig.update(e, t, dt);
        continue;
      }
      if (e.freezeT > 0 && ni < 48) {
        o.position.set(e.x, e.kind === 3 ? e.y - 1 : 0, e.z);
        o.rotation.set(0, e.id * 1.7, 0);
        o.scale.setScalar((e.kind === 4 ? 1.5 : e.kind === 0 ? 1 : 0.95) * Math.min(1, e.freezeT * 5));
        o.updateMatrix();
        iceBlocks.setMatrixAt(ni++, o.matrix);
      }
      o.position.set(e.x, e.y, e.z);
      const z = Math.max(0, Math.min(3, e.zone));
      // ---- REVISI: mob HD bersendi untuk zona Es (lantai 1-25)
      const hz = z <= 2 ? HD_ZONES[z]! : undefined;
      const fset = hz ? hz.im[e.kind] : undefined;
      if (hz && fset && (hz.n[e.kind] ?? 0) < (FROST_CAP[e.kind] ?? 0)) {
        const k = e.kind, idx = hz.n[k]!++;
        const moving = e.freezeT > 0 ? 0 : 1;
        let bob = 0;
        if (z === 2) bob = Math.abs(Math.sin(e.anim * (k === 3 ? 11 : k === 4 ? 6 : 8.5) + e.id * 1.37)) * (k === 4 ? 0.09 : 0.07) * moving - (e.wind > 0 ? 0.06 : 0); // REVISI v3: langkah prajurit naik-turun + kuda-kuda merendah saat menyerang
        else if (k === 1) bob = Math.abs(Math.sin(e.anim * 9 + e.id * 1.37)) * 0.06 * moving;
        else if (k === 4) bob = Math.abs(Math.sin(e.anim * 5.5 + e.id)) * 0.08 * moving;
        else if (k === 5 && z !== 2) bob = 0.18 + Math.sin(t * 2 + e.id) * 0.1 * moving; // prajurit pemanah (zona 2) berpijak di tanah
        o.position.set(e.x, e.y + bob, e.z);
        o.rotation.set(0, e.yaw, k === 3 && z !== 2 ? Math.sin(t * 3 + e.id) * 0.15 * moving : z === 2 ? Math.sin(e.anim * (k === 4 ? 6 : 8.5) + e.id * 1.37) * 0.035 * moving : 0);
        if (k === 0 && z !== 2) {
          const sq = 1 + Math.sin(e.anim * 10) * 0.12 * moving + (e.wind > 0 ? 0.25 : 0);
          o.scale.set(sc * (2 - sq) * (hit ? 1.12 : 1), sc * sq, sc * (2 - sq) * (hit ? 1.12 : 1));
        } else o.scale.setScalar(sc * (hz.scale[k] ?? 1) * (hit ? 1.1 : 1));
        o.updateMatrix();
        fBase.copy(o.matrix);
        if (e.freezeT > 0) fCol.setRGB(0.65, 0.95, 1.5);
        else if (hit) fCol.setRGB(2, 2, 2);
        else if (e.slowT > 0) fCol.setRGB(0.75, 0.9, 1.25);
        else fCol.setRGB(1, 1, 1);
        for (let pi = 0; pi < fset.length; pi++) {
          const pt = fset[pi]!;
          hz.pose(k, pi, e, t, fEuler);
          const pp = pt.parent >= 0 ? fset[pt.parent]!.pivot : null;
          fV.set(pt.pivot[0] - (pp ? pp[0] : 0), pt.pivot[1] - (pp ? pp[1] : 0), pt.pivot[2] - (pp ? pp[2] : 0));
          fLocal.compose(fV, fQ.setFromEuler(fEuler), fS);
          fPartM[pi]!.multiplyMatrices(pt.parent >= 0 ? fPartM[pt.parent]! : fBase, fLocal);
          if (pt.lit) { pt.lit.setMatrixAt(idx, fPartM[pi]!); pt.lit.setColorAt(idx, fCol); }
          if (pt.glow) { pt.glow.setMatrixAt(idx, fPartM[pi]!); pt.glow.setColorAt(idx, fCol); }
        }
        continue;
      }
      if (e.kind === 0) {
        if ((ns[z] ?? 0) >= 40) continue;
        const sq = 1 + Math.sin(e.anim * 10) * 0.12 + (e.wind > 0 ? 0.3 : 0);
        o.rotation.set(0, e.yaw, 0);
        o.scale.set(sc * (2 - sq) * (hit ? 1.15 : 1), sc * sq, sc * (2 - sq));
        o.updateMatrix();
        slimes[z]!.setMatrixAt(ns[z]!, o.matrix);
        if (!hit && e.freezeT <= 0) col.multiply(tint.set(e.slowT > 0 ? 0x8fd0ff : 0xffffff));
        slimes[z]!.setColorAt(ns[z]!++, col);
            } else if (e.kind === 3) {
        if ((nbat[z] ?? 0) >= 24) continue;
        const flap = e.freezeT > 0 ? 0 : Math.sin(t * 20 + e.id);
        o.rotation.set(0.2, e.yaw, flap * 0.3);
        o.scale.set(sc * (0.85 + 0.2 * Math.abs(flap)) * (hit ? 1.15 : 1), sc, sc);
        o.updateMatrix();
        bats[z]!.setMatrixAt(nbat[z]!, o.matrix);
        bats[z]!.setColorAt(nbat[z]!++, col);
      } else if (e.kind === 4) {
        if ((nbr[z] ?? 0) >= 16) continue;
        o.rotation.set(e.wind > 0 ? -0.35 : Math.sin(e.anim * 6) * 0.06, e.yaw, Math.sin(e.anim * 6) * 0.08);
        o.scale.setScalar(sc * (hit ? 1.06 : 1));
        o.updateMatrix();
        brutes[z]!.setMatrixAt(nbr[z]!, o.matrix);
        brutes[z]!.setColorAt(nbr[z]!++, col);
      } else if (e.kind === 5) {
        if ((nsh[z] ?? 0) >= 16) continue;
        o.rotation.set(e.wind > 0 ? -0.3 : 0, e.yaw, Math.sin(e.anim * 8) * 0.06);
        o.scale.setScalar(sc * (hit ? 1.12 : 1));
        o.updateMatrix();
        shamans[z]!.setMatrixAt(nsh[z]!, o.matrix);
        shamans[z]!.setColorAt(nsh[z]!++, col);
      } else {
        if ((ng[z] ?? 0) >= 40) continue;
        o.rotation.set(e.wind > 0 ? 0.5 : Math.sin(e.anim * 9) * 0.08, e.yaw, Math.sin(e.anim * 9) * 0.1);
        o.scale.setScalar(sc * (hit ? 1.12 : 1));
        o.updateMatrix();
        goblins[z]!.setMatrixAt(ng[z]!, o.matrix);
        goblins[z]!.setColorAt(ng[z]!++, col);
      }
    }
    for (const b of bosses) if (b !== bossSeen) b.root.visible = false;
    shieldBubbles.count = nshield;
    eliteRings.count = nelite;
    shieldBubbles.instanceMatrix.needsUpdate = eliteRings.instanceMatrix.needsUpdate = true;
    if (shieldBubbles.instanceColor) shieldBubbles.instanceColor.needsUpdate = true;
    if (eliteRings.instanceColor) eliteRings.instanceColor.needsUpdate = true;
    for (const hz of HD_ZONES) for (const k of [0, 1, 3, 4, 5]) {
      for (const pt of hz.im[k]!) for (const im of [pt.lit, pt.glow]) {
        if (!im) continue;
        im.count = hz.n[k] ?? 0;
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
      }
      hz.n[k] = 0;
    }
    for (let i = 0; i < 4; i++) {
      bats[i]!.count = nbat[i] ?? 0;
      brutes[i]!.count = nbr[i] ?? 0;
      shamans[i]!.count = nsh[i] ?? 0;
      slimes[i]!.count = ns[i] ?? 0;
      goblins[i]!.count = ng[i] ?? 0;
      bats[i]!.instanceMatrix.needsUpdate = brutes[i]!.instanceMatrix.needsUpdate = shamans[i]!.instanceMatrix.needsUpdate = true;
      slimes[i]!.instanceMatrix.needsUpdate = goblins[i]!.instanceMatrix.needsUpdate = true;
      { const ic = bats[i]!.instanceColor; if (ic) ic.needsUpdate = true; }
      { const ic = brutes[i]!.instanceColor; if (ic) ic.needsUpdate = true; }
      { const ic = shamans[i]!.instanceColor; if (ic) ic.needsUpdate = true; }
      { const ic = slimes[i]!.instanceColor; if (ic) ic.needsUpdate = true; }
      { const ic = goblins[i]!.instanceColor; if (ic) ic.needsUpdate = true; }
    }

    iceBlocks.count = ni;
    iceBlocks.instanceMatrix.needsUpdate = true;

    // ---- projectiles
    let na = 0, nb = 0, no = 0, ngold = 0;
    for (const pr of g.proj) {
      o.position.set(pr.x, pr.y, pr.z);
      o.rotation.set(0, Math.atan2(pr.vx, pr.vz), pr.kind === 1 ? t * 10 : 0);
      o.scale.setScalar(1);
      if (pr.kind === 2) o.rotation.set(t * 4, t * 6, 0);
      o.updateMatrix();
      if (pr.kind === 3 && ngold < 24) {
        goldSwords.setMatrixAt(ngold, o.matrix);
        o.scale.set(1.35, 1.35, 1.08); o.updateMatrix(); goldSwordAura.setMatrixAt(ngold++, o.matrix);
        if (ngold <= 8) halo(pr.x, pr.y, pr.z, 1.5, 1, 0.45);
      } else if (pr.kind === 0 && na < 48) {
        arrows.setMatrixAt(na++, o.matrix);
        if (na <= 8) halo(pr.x, pr.y, pr.z, 1.3, 0, 0.55);
        if (Math.random() < 0.5) emit(0, pr.x, pr.y, pr.z, 1, 0.5, 0, 0.3, 0.18);
      } else if (pr.kind === 1 && nb < 24) {
        bigArrows.setMatrixAt(nb++, o.matrix);
        if (nb <= 6) halo(pr.x, pr.y, pr.z, 3.4, 0, 0.7);
        emit(0, pr.x, pr.y, pr.z, 2, 1.5, 0, 0.4, 0.3);
      } else if (pr.kind === 2 && no < 32) {
        orbs.setMatrixAt(no++, o.matrix);
        if (no <= 8) halo(pr.x, pr.y, pr.z, 2, 1, 0.6);
        emit(1, pr.x, pr.y, pr.z, 1, 0.6, 0, 0.35, 0.2);
      }
    }
    if (g.orbsT > 0) {
      for (let i = 0; i < 3 && no < 32; i++) {
        const a = t * 3.2 + (i * TAU) / 3;
        o.position.set(p.x + Math.cos(a) * 1.5, p.y + 1.2 + Math.sin(t * 2 + i) * 0.25, p.z + Math.sin(a) * 1.5);
        o.rotation.set(t * 3, t * 5, 0);
        o.scale.setScalar(1.15);
        o.updateMatrix();
        orbs.setMatrixAt(no++, o.matrix);
        halo(o.position.x, o.position.y, o.position.z, 2.6, 1, 0.65);
        emit(1, o.position.x, o.position.y, o.position.z, 1, 0.2, 0, 0.45, 0.22);
        if (Math.random() < 0.4) emit(1, o.position.x, o.position.y, o.position.z, 1, 0.4, 0, 0.4, 0.2);
      }
    }
    goldSwords.count=goldSwordAura.count=ngold;goldSwords.instanceMatrix.needsUpdate=goldSwordAura.instanceMatrix.needsUpdate=true;
    arrows.count = na;
    bigArrows.count = nb;
    orbs.count = no;
    arrows.instanceMatrix.needsUpdate = bigArrows.instanceMatrix.needsUpdate = orbs.instanceMatrix.needsUpdate = true;

    let nc = 0;
    for (const c of g.pickups) {
      if (nc >= 48) break;
      o.position.set(c.x, 0.6 + Math.sin(t * 3 + c.x) * 0.15, c.z);
      o.rotation.set(0, t * 2 + c.z, 0);
      o.scale.setScalar(Math.min(1, c.t * 4));
      o.updateMatrix();
      crystals.setMatrixAt(nc++, o.matrix);
    }
    crystals.count = nc;
    crystals.instanceMatrix.needsUpdate = true;

    // ---- pegasus
    const pg = g.peg;
    peg.root.visible = !!pg;
    if (pg) {
      const gal = t * 10;
      const dive = pg.ph === 1, rad = pg.ph === 2, tempest = pg.ph === 3;
      const u = dive ? Math.min(1, 1 - Math.max(0, pg.pt) / PEGASUS.dive) : 0;
      const fold = dive ? Math.sin(u * PI) : 0;
      const landing = dive ? Math.max(0, (u - 0.65) / 0.35) : 0;
      peg.root.position.set(pg.x, pg.y + (dive ? 0 : Math.sin(t * 4) * 0.1), pg.z);
      peg.root.rotation.set(pg.pitch, pg.yaw, tempest ? Math.sin(t * 5) * 0.12 : 0);
      peg.sun.scale.setScalar((rad ? 1.8 : 1) * (1 + Math.sin(t * 5) * 0.05));
      peg.rings.forEach((rg, i) => rg.rotation.set(t * (1.3 + i), t * (i ? -2.1 : 1.7), 0));
      peg.root.scale.setScalar(Math.max(0.01, Math.min(1, (PEGASUS.dur - pg.t) * 3, pg.t * 3)));
      peg.g.rotation.x = dive ? 0 : Math.sin(gal) * 0.025;
      peg.neck.rotation.x = dive ? -fold * 0.22 + landing * 0.18 : rad ? -0.2 : Math.sin(t * 2.5) * 0.05;
      peg.legs.forEach((leg, i) => {
        const front = i < 2;
        leg.upper.rotation.x = dive ? (front ? -fold * 0.8 + landing * 0.2 : fold * 0.55) : rad ? (front ? -0.8 : 0.2) : Math.sin(gal + (front ? 0 : PI) + i % 2 * 0.5) * 0.45;
        leg.knee.rotation.x = dive ? (front ? fold * 1.4 : -fold * 0.8) : Math.max(0, Math.sin(gal + i * 0.6)) * (front ? 0.65 : -0.65);
      });
      for (const w of peg.wings) {
        const flap = Math.sin(t * (tempest ? 15 : 7));
        w.w.rotation.z = w.s * (dive ? fold * 0.9 - landing * 0.45 : rad ? 0.3 + flap * 0.1 : flap * (tempest ? 0.8 : 0.35) + 0.15);
        w.w.rotation.y = w.s * fold * 0.85;
        w.layers.forEach((L, j) => { L.rotation.z = w.s * Math.sin(t * 7 - j * 0.5) * (dive ? 0.05 : 0.15); L.rotation.y = w.s * fold * (0.15 + j * 0.13); });
      }
      shadow(pg.x, pg.z, 1.6);
      emit(1, pg.x + (Math.random() - 0.5) * 5, pg.y + 0.5 + Math.random() * 2, pg.z + (Math.random() - 0.5) * 5, 2, 1, -2, 0.7, 0.24);
      if (dive) emit(Math.random() < 0.4 ? 6 : 1, pg.x + (Math.random() - 0.5) * 2, pg.y + 1 + Math.random() * 2, pg.z + (Math.random() - 0.5) * 2, 6, 2, 0, 0.6, 0.4);
    }
    shadows.count = si;
    shadows.instanceMatrix.needsUpdate = true;

    // ---- VFX pools
    for (const pl of pools.values()) pl.used = 0;
    for (const f of g.fx) {
      const pl = pools.get(f.kind);
      if (!pl) continue;
      const it = pl.items[pl.used];
      if (!it) continue;
      pl.used++;
      it.visible = true;
      pl.upd(it, f, Math.min(f.t / f.dur, 1), t);
    }
    for (const pl of pools.values()) for (let i = pl.used; i < pl.items.length; i++) pl.items[i]!.visible = false;
    halos.count = hi; halos.instanceMatrix.needsUpdate = true; haloOpacity.needsUpdate = true;
    if (halos.instanceColor) halos.instanceColor.needsUpdate = true;

    let warningCount = 0;
    for (const tl of g.tele) {
      if (warningCount >= WARNING_SLOTS) break;
      o.position.set(tl.x, 0.07, tl.z);
      o.rotation.set(0, tl.yaw, 0);
      o.scale.setScalar(tl.r);
      o.updateMatrix();
      warnings.setMatrixAt(warningCount, o.matrix);
      warnings.setColorAt(warningCount, tint.set(TINT[tl.c ?? 4] ?? 0xffffff));
      warningAngle.setX(warningCount, tl.shape === 1 ? tl.ang : PI);
      warningInner.setX(warningCount, tl.shape === 2 ? tl.ang : 0);
      warningProgress.setX(warningCount, Math.min(tl.t / tl.dur, 1));
      warningCount++;
    }
    warnings.count = warningCount;
    warnings.instanceMatrix.needsUpdate = warningAngle.needsUpdate = warningProgress.needsUpdate = warningInner.needsUpdate = true;
    if (warnings.instanceColor) warnings.instanceColor.needsUpdate = true;

    ultimates.update(g, t);
    parts.update(dt);
  }
  return { root, update };
}