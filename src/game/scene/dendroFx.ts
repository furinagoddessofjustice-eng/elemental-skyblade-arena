// HERO BARU — Rukkhadevata (Dendro): semua efek visual skill + Pohon Kristal Irminsul saat ulti.
// Efek dibuat BARU (tidak memakai FX hero lain): kelopak zamrud homing, sulur akar cahaya, gelombang Sanctuary,
// Segel Irminsul + rantai cahaya, ledakan Dendro Bloom (kelopak teratai cahaya), jarum embun dari kanopi,
// Pohon Irminsul raksasa dari jurang di luar tepi arena, aurora kosmik, rune zamrud di lantai, kunang-kunang & daun gugur.
// Semua pool instanced & dibatasi (AGENTS.md: VFX pooled/bounded), dibaca murni dari g.rukkha.
import * as THREE from "three";
import type { Game } from "../engine";
import { arenaEdgeR } from "../rules";
import { PB, cone, crystal, gem, mats, sph, type V3 } from "./builders";
import { taper } from "./heroKit";

const PI = Math.PI, TAU = PI * 2;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sstep = (a: number, b: number, v: number) => { const u = clamp01((v - a) / (b - a)); return u * u * (3 - 2 * u); };
const hash = (i: number) => { const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); };
const EMERALD = 0x52ff9a, LEAF = 0x8ee04a, MINT = 0xa8ffe0, GOLD = 0xffd860, CYAN = 0x7dfff0, WHITE = 0xf4fff8;

function additive(map: THREE.Texture | null = null, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color: 0xffffff, map, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
}
/** REVISI: uniform bersama untuk efek Irminsul MENGHILANG dari atas ke bawah (uCut = tinggi dunia; di atasnya dibuang). */
const DISSOLVE = { uCut: { value: 1e5 }, uBand: { value: 5 } };
/** Salin material lalu sisipkan pemotongan ketinggian dunia + tepi bercahaya zamrud (debu Dendro) di garis potong. */
function dissolveMat(src: THREE.Material) {
  const m = src.clone();
  m.onBeforeCompile = (sh) => {
    sh.uniforms["uCut"] = DISSOLVE.uCut; sh.uniforms["uBand"] = DISSOLVE.uBand;
    sh.vertexShader = "varying float vDisY;\n" + sh.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
      #ifdef USE_INSTANCING
        vDisY = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).y;
      #else
        vDisY = (modelMatrix * vec4(transformed, 1.0)).y;
      #endif`);
    sh.fragmentShader = "varying float vDisY;\nuniform float uCut;\nuniform float uBand;\n" + sh.fragmentShader
      .replace("void main() {", "void main() {\n  if (vDisY > uCut) discard;")
      .replace("#include <dithering_fragment>", `#include <dithering_fragment>
        float disB = 1.0 - smoothstep(0.0, uBand, uCut - vDisY);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.55, 1.0, 0.62), disB * 0.85) + vec3(0.25, 0.9, 0.45) * disB * disB;`);
  };
  m.customProgramCacheKey = () => "irminsul-dissolve";
  return m;
}
function canvas(S: number) {
  const c = document.createElement("canvas"); c.width = c.height = S;
  return { c, x: c.getContext("2d")! };
}
function glowTexture() {
  const { c, x } = canvas(64), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.22, "rgba(255,255,255,0.6)"); g.addColorStop(0.55, "rgba(255,255,255,0.14)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
/** Lingkar rune Irminsul: cincin ganda, 3 lingkar glyph, motif daun & cabang bercahaya (alpha putih untuk diwarnai). */
function runeTexture() {
  const S = 1024, { c, x } = canvas(S), C = S / 2;
  x.strokeStyle = "#fff"; x.fillStyle = "#fff";
  const ring = (r: number, w: number, a = 1) => { x.globalAlpha = a; x.lineWidth = w; x.beginPath(); x.arc(C, C, r, 0, TAU); x.stroke(); x.globalAlpha = 1; };
  ring(C - 10, 10); ring(C - 34, 4, 0.8); ring(C * 0.66, 6); ring(C * 0.6, 3, 0.7); ring(C * 0.3, 5);
  // REVISI (tanpa lambang/rune okultis): tunas daun Dendro kecil di antara cincin luar
  const sprout = (px: number, py: number, rot: number, sc: number) => {
    x.save(); x.translate(px, py); x.rotate(rot); x.scale(sc, sc); x.globalAlpha = 0.85;
    x.lineWidth = 3; x.lineCap = "round"; x.beginPath(); x.moveTo(0, 12); x.quadraticCurveTo(2, 0, 0, -10); x.stroke();
    for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(0, -2); x.bezierCurveTo(sd * 8, -10, sd * 16, -6, sd * 15, 2); x.bezierCurveTo(sd * 10, 4, sd * 4, 2, 0, -2); x.fill(); }
    x.restore();
  };
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU, r = C - 22 - 0;
    sprout(C + Math.cos(a) * (C - 56), C + Math.sin(a) * (C - 56), a + PI / 2, 1.1);
    if (i % 4 === 0) { x.globalAlpha = 1; x.beginPath(); x.arc(C + Math.cos(a) * r, C + Math.sin(a) * r, 6, 0, TAU); x.fill(); }
  }
  // daun-daun berpasangan mengelilingi lingkar tengah
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    x.save(); x.translate(C + Math.cos(a) * C * 0.48, C + Math.sin(a) * C * 0.48); x.rotate(a + PI / 2);
    x.globalAlpha = 0.8;
    x.beginPath(); x.moveTo(0, -46); x.bezierCurveTo(30, -22, 24, 20, 0, 40); x.bezierCurveTo(-24, 20, -30, -22, 0, -46); x.fill();
    x.globalCompositeOperation = "destination-out"; x.lineWidth = 4; x.beginPath(); x.moveTo(0, -40); x.lineTo(0, 34); x.stroke();
    x.globalCompositeOperation = "source-over"; x.restore();
  }
  // cabang Irminsul menjalar dari pusat (6 cabang bercabang dua)
  x.globalAlpha = 0.9; x.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + PI / 6;
    const px = C + Math.cos(a) * C * 0.3, py = C + Math.sin(a) * C * 0.3;
    x.lineWidth = 7; x.beginPath(); x.moveTo(C + Math.cos(a) * C * 0.1, C + Math.sin(a) * C * 0.1); x.lineTo(px, py); x.stroke();
    for (const s of [-1, 1]) { x.lineWidth = 4; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(C + Math.cos(a + s * 0.15) * C * 0.42, C + Math.sin(a + s * 0.15) * C * 0.42, C + Math.cos(a + s * 0.3) * C * 0.56, C + Math.sin(a + s * 0.3) * C * 0.56); x.stroke(); }
  }
  // REVISI: lambang Dendro di tengah — benih bulat dengan satu daun bertulang (bukan bintang)
  x.beginPath(); x.arc(C, C, C * 0.12, 0, TAU); x.fill();
  x.globalCompositeOperation = "destination-out";
  x.save(); x.translate(C, C); x.rotate(-0.6);
  x.beginPath(); x.moveTo(0, -C * 0.09); x.bezierCurveTo(C * 0.06, -C * 0.05, C * 0.06, C * 0.04, 0, C * 0.09); x.bezierCurveTo(-C * 0.06, C * 0.04, -C * 0.06, -C * 0.05, 0, -C * 0.09); x.fill();
  x.restore(); x.globalCompositeOperation = "source-over";
  x.save(); x.translate(C, C); x.rotate(-0.6); x.lineWidth = 3;
  x.beginPath(); x.moveTo(0, -C * 0.07); x.lineTo(0, C * 0.08); x.stroke(); x.restore();
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
/** Cincin tipis lembut (gelombang & telegraf jarum). */
function softRingTexture() {
  const S = 256, { c, x } = canvas(S), C = S / 2, g = x.createRadialGradient(C, C, C * 0.55, C, C, C);
  g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.72, "rgba(255,255,255,0.25)"); g.addColorStop(0.9, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  return new THREE.CanvasTexture(c);
}
/** Segel Irminsul (REVISI tanpa heksagram): mandala bunga 6 kelopak daun dalam lingkaran dengan benih bulat di tengah. */
function sealTexture() {
  const S = 256, { c, x } = canvas(S), C = S / 2;
  x.strokeStyle = "#fff"; x.fillStyle = "#fff"; x.lineWidth = 8;
  x.beginPath(); x.arc(C, C, C - 10, 0, TAU); x.stroke();
  x.lineWidth = 3; x.beginPath(); x.arc(C, C, C - 26, 0, TAU); x.stroke();
  // 6 kelopak daun besar membentuk bunga (lengkung lembut, tidak bersudut)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU - PI / 2;
    x.save(); x.translate(C, C); x.rotate(a + PI / 2); x.globalAlpha = 0.75;
    x.beginPath(); x.moveTo(0, -12); x.bezierCurveTo(30, -34, 26, -82, 0, -96); x.bezierCurveTo(-26, -82, -30, -34, 0, -12); x.fill();
    x.globalAlpha = 1; x.globalCompositeOperation = "destination-out"; x.lineWidth = 3;
    x.beginPath(); x.moveTo(0, -18); x.lineTo(0, -88); x.stroke();
    for (let k = 0; k < 3; k++) { const y = -34 - k * 16; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(0, y); x.lineTo(sd * 10, y - 10); x.stroke(); } }
    x.globalCompositeOperation = "source-over"; x.restore();
  }
  // tunas kecil di antara kelopak
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    x.save(); x.translate(C + Math.cos(a) * C * 0.62, C + Math.sin(a) * C * 0.62); x.rotate(a + PI / 2);
    x.beginPath(); x.moveTo(0, -14); x.bezierCurveTo(9, -6, 8, 6, 0, 12); x.bezierCurveTo(-8, 6, -9, -6, 0, -14); x.fill(); x.restore();
  }
  x.beginPath(); x.arc(C, C, 16, 0, TAU); x.fill();
  return new THREE.CanvasTexture(c);
}
/** Daun zamrud (+Z ke depan, rata di bidang XZ), tulang daun dibuat dengan lekukan tepi. */
function leafGeometry(len = 1, w = 0.42) {
  const s = new THREE.Shape();
  s.moveTo(0, -len * 0.5);
  s.bezierCurveTo(w, -len * 0.25, w * 0.9, len * 0.25, 0, len * 0.5);
  s.bezierCurveTo(-w * 0.9, len * 0.25, -w, -len * 0.25, 0, -len * 0.5);
  const g = new THREE.ShapeGeometry(s, 10);
  g.rotateX(-PI / 2);   // bidang XZ, ujung daun ke +Z... (y shape → -z), balik:
  g.rotateY(PI);
  return g;
}

type Inst = THREE.InstancedMesh;
export function createDendroFx() {
  const root = new THREE.Group(); root.name = "dendro-fx";
  const o = new THREE.Object3D(), col = new THREE.Color(), v = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Zv = new THREE.Vector3(0, 0, 1);
  const pools: Inst[] = [];
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, order = 4) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false; m.count = 0; m.renderOrder = order;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, col.set(0xffffff));
    root.add(m); pools.push(m); return m;
  };
  const put = (m: Inst, c: number, k = 1) => {
    if (m.count >= m.instanceMatrix.count || k <= 0.002) return;
    o.updateMatrix(); const i = m.count++; m.setMatrixAt(i, o.matrix); col.set(c); if (k !== 1) col.multiplyScalar(k); m.setColorAt(i, col);
  };
  const glowTex = glowTexture(), runeTex = runeTexture(), ringTex = softRingTexture(), sealTex = sealTexture();
  const flat = () => new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2);
  const glow = inst(new THREE.PlaneGeometry(1, 1), additive(glowTex), 520, 6);
  const rune = inst(flat(), additive(runeTex), 40, 5);
  const wave = inst(flat(), additive(ringTex), 40, 5);
  const seal = inst(new THREE.PlaneGeometry(1, 1), additive(sealTex), 16, 6);
  const leaf = inst(leafGeometry(), additive(null), 220, 6);
  const leafSolid = inst(leafGeometry(0.9, 0.36), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false }), 420, 5);
  const link = inst(new THREE.TorusGeometry(0.15, 0.038, 6, 14).scale(1.55, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 260, 5);
  const needle = inst(crystal(0.28, 3.2, 6, 0.2).rotateX(PI), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 40, 5);
  const edgeCry = inst(crystal(0.55, 1, 6, 0.22), new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: mats().grad, emissive: 0x1a6a50 }), 110, 1);
  // ---- SKILL BARU: Taman Sumeru (padang rumput) & Jerat Akar Kusuma (sulur berbunga)
  const grassBlade = inst(new THREE.ConeGeometry(0.06, 1, 4, 1).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), 2600, 2);
  const flower = inst(new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 460, 3);
  const grassFloor = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x4fae3a, transparent: true, opacity: 0, depthWrite: false }));
  grassFloor.renderOrder = 2; grassFloor.visible = false; root.add(grassFloor);
  const billboard = (cam: THREE.Camera, roll = 0) => { o.quaternion.copy(cam.quaternion); if (roll) o.quaternion.multiply(q2.setFromAxisAngle(Zv, roll)); };
  const aimTo = (dir: THREE.Vector3, from = Zv) => { o.quaternion.setFromUnitVectors(from, v.copy(dir).normalize()); };

  // ---- sulur akar cahaya (hit ke-4): 8 kluster pra-bangun, dianimasikan tumbuh → menjerat → tenggelam
  const vineGeo = (() => {
    const pb = new PB();
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU + hash(i) * 0.4, r0 = 2.4 + hash(i + 3) * 0.9, h = 1.6 + hash(i + 7) * 1.4, s = hash(i + 9) > 0.5 ? 1 : -1;
      const P = (rr: number, y: number, da: number): V3 => [Math.sin(a + da) * rr, y, Math.cos(a + da) * rr];
      const pts: V3[] = [P(r0, -0.4, 0), P(r0 * 0.95, h * 0.45, s * 0.15), P(r0 * 0.6, h, s * 0.35), P(r0 * 0.28, h * 0.92, s * 0.6), P(r0 * 0.22, h * 0.7, s * 0.9)];
      pb.add(taper(pts, 0.16, 0.025, 16, 7), 0xe9f7e8);
      pb.add(taper(pts.map(([x, y, z]) => [x * 1.02, y + 0.03, z * 1.02] as V3), 0.06, 0.012, 16, 5), 0x46ffa0, [0, 0, 0], [0, 0, 0], 1, "glow");
      for (let k = 1; k < 4; k++) { const p = pts[k]!; pb.aim(cone(0.05, 0.22, 5), 0xffd860, p, [p[0], 0.6, p[2]], 1, "glow"); }
      const tip = pts[4]!; pb.add(sph(0.1, 8, 6), 0xd8ffb0, tip, [0, 0, 0], 1, "glow");
    }
    return pb;
  })();
  const vines: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) { const gr = vineGeo.build(); gr.visible = false; root.add(gr); vines.push(gr); }

  // ---- lantai rune zamrud saat ulti + lingkar dalam berputar berlawanan
  const floorRune = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-PI / 2), additive(runeTex, 0));
  const floorRune2 = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-PI / 2), additive(runeTex, 0));
  floorRune.renderOrder = floorRune2.renderOrder = 3; floorRune.visible = floorRune2.visible = false;
  root.add(floorRune, floorRune2);

  // ---- aurora kosmik hijau-ungu di belakang pohon (shader tirai bergelombang)
  const auroraMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uT: { value: 0 }, uA: { value: 0 } },
    vertexShader: `varying vec2 vUv; uniform float uT; void main(){ vUv=uv; vec3 p=position; p.z+=sin(p.x*0.018+uT*0.35)*28.0+sin(p.x*0.041-uT*0.22)*12.0; p.y+=sin(p.x*0.03+uT*0.5)*6.0*uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }`,
    fragmentShader: `varying vec2 vUv; uniform float uT; uniform float uA;
      void main(){ float f=smoothstep(0.0,0.25,vUv.y)*(1.0-smoothstep(0.45,1.0,vUv.y));
        float band=0.55+0.45*sin(vUv.x*60.0+uT*1.2+sin(vUv.x*13.0)*2.0);
        float edge=smoothstep(0.0,0.08,vUv.x)*(1.0-smoothstep(0.92,1.0,vUv.x));
        vec3 c=mix(vec3(0.25,1.0,0.62),vec3(0.62,0.38,1.0),smoothstep(0.25,0.95,vUv.y));
        gl_FragColor=vec4(c*f*band*edge*uA*0.75,1.0); }`,
  });
  const aurora = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(520, 120, 80, 1), auroraMat);
    m.position.set((i - 1) * 90, 70 + i * 22, -i * 40); m.rotation.y = (i - 1) * 0.25; m.renderOrder = -5;
    aurora.add(m);
  }
  aurora.visible = false; root.add(aurora);

  // ---- daun gugur & kunang-kunang (Points)
  const NP = 420;
  const pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pSeed = new Float32Array(NP);
  const PCOL = [LEAF, EMERALD, GOLD, CYAN, 0xd8ffb0];
  for (let i = 0; i < NP; i++) {
    pSeed[i] = hash(i * 3.1);
    pPos[i * 3] = (hash(i) - 0.5) * 90; pPos[i * 3 + 1] = hash(i + 0.5) * 30; pPos[i * 3 + 2] = (hash(i + 0.7) - 0.5) * 90;
    col.set(PCOL[i % PCOL.length]!); pCol[i * 3] = col.r; pCol[i * 3 + 1] = col.g; pCol[i * 3 + 2] = col.b;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  const pMat = new THREE.PointsMaterial({ size: 0.55, map: glowTex, vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, sizeAttenuation: true });
  const motes = new THREE.Points(pGeo, pMat); motes.frustumCulled = false; motes.visible = false; root.add(motes);

  // ---- POHON KRISTAL IRMINSUL (dibangun sekali saat ulti pertama)
  let tree: { group: THREE.Group; canopy: THREE.InstancedMesh; heart: THREE.Mesh; veinMat: THREE.Material | null } | null = null;
  const buildTree = () => {
    const group = new THREE.Group(); group.name = "irminsul";
    const BARK = 0xf1f7f3, BARK2 = 0xd6e9e2, VEIN = 0x46ffa8, VEIN2 = 0x9dffd8;
    const pb = new PB();
    // batang utama dari jurang (y −55) sampai puncak; melengkung sedikit ke arah arena (+Z)
    const trunk: V3[] = [[0, -55, -2], [0, -25, 0], [0.8, 0, -1], [-0.6, 14, 0.5], [0.4, 26, 2.5], [0, 34, 5]];
    pb.add(taper(trunk, 8.2, 3.2, 28, 18), BARK);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      const rib = trunk.map(([x, y, z], k) => { const rr = 7.6 - k * 0.9; return [x + Math.sin(a + k * 0.25) * rr, y, z + Math.cos(a + k * 0.25) * rr] as V3; });
      pb.add(taper(rib, 1.5, 0.6, 24, 8), i % 2 ? BARK2 : BARK);
    }
    // urat zamrud spiral bercahaya di permukaan batang
    const veins = new PB();
    for (let i = 0; i < 9; i++) {
      const a0 = (i / 9) * TAU, pts: V3[] = [];
      for (let k = 0; k <= 10; k++) {
        const u = k / 10, y = -30 + u * 62, rr = 8.0 - u * 4.6, a = a0 + u * 2.4 + Math.sin(u * 7 + i) * 0.25;
        pts.push([Math.sin(a) * rr, y, Math.cos(a) * rr + u * 3]);
      }
      veins.add(taper(pts, 0.32, 0.12, 40, 6), i % 3 ? VEIN : VEIN2, [0, 0, 0], [0, 0, 0], 1, "glow");
    }
    // akar penopang mencengkeram tebing jurang
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2, L = 14 + hash(i) * 8;
      const pts: V3[] = [[Math.sin(a) * 4, -2, Math.cos(a) * 4], [Math.sin(a) * 9, -6, Math.cos(a) * 9], [Math.sin(a) * L, -16, Math.cos(a) * L], [Math.sin(a) * (L + 4), -30, Math.cos(a) * (L + 4)]];
      pb.add(taper(pts, 3.4, 0.7, 18, 10), BARK);
      veins.add(taper(pts.map(([x, y, z]) => [x * 1.04, y + 0.6, z * 1.04] as V3), 0.25, 0.08, 18, 5), VEIN, [0, 0, 0], [0, 0, 0], 1, "glow");
    }
    // dahan raksasa: kipas ke arah arena (+Z) & sisi; ujung-ujungnya menjadi pusat kluster daun kristal
    const clusters: [number, number, number, number][] = [];
    const BR = 11;
    for (let i = 0; i < BR; i++) {
      const fan = (i / (BR - 1) - 0.5) * 2;           // −1..1
      const a = fan * 1.9 + (i % 2 ? 0.12 : -0.12);   // sudut kompas (0 = ke arena)
      const L = 30 + (1 - Math.abs(fan)) * 32 + hash(i) * 8;
      const y0 = 22 + hash(i + 2) * 10, y1 = 40 + hash(i + 4) * 9;
      const P = (u: number, y: number): V3 => [Math.sin(a) * L * u, y, 4 + Math.cos(a) * L * u];
      // REVISI: dahan naik lalu MERUNDUK berat ke bawah (seperti pohon dedalu raksasa di referensi)
      const pts: V3[] = [P(0, y0), P(0.25, y0 + 9), P(0.52, y1 + 3), P(0.8, y1 - 5), P(1, y1 - 15)];
      pb.add(taper(pts, 2.6 - Math.abs(fan) * 0.4, 0.35, 22, 10), BARK);
      veins.add(taper(pts.map(([x, y, z]) => [x, y + 0.9, z] as V3), 0.22, 0.06, 22, 5), VEIN, [0, 0, 0], [0, 0, 0], 1, "glow");
      for (const u of [0.4, 0.55, 0.7, 0.85, 1]) { const p = P(u, u === 1 ? y1 - 15 : u > 0.75 ? y1 - 4 : y1 + 2); clusters.push([p[0], p[1], p[2], u === 1 ? 11 : 9]); }
      // ranting cabang dua di sepertiga akhir
      for (const s of [-1, 1]) {
        const b = pts[3]!, tip: V3 = [b[0] + Math.sin(a + s * 0.7) * 10, b[1] - 8, b[2] + Math.cos(a + s * 0.7) * 10];
        pb.add(taper([b, [(b[0] + tip[0]) / 2, b[1] + 1, (b[2] + tip[2]) / 2], tip], 0.9, 0.15, 10, 7), BARK2);
        clusters.push([tip[0], tip[1], tip[2], 7]);
      }
      // REVISI: ranting halus lebih indah — tiap dahan bertunas ranting kecil melengkung-ikal dengan kuncup cahaya
      for (let k = 0; k < 4; k++) {
        const u = 0.3 + k * 0.17, b = P(u, y0 + (y1 - y0) * Math.min(1, u * 1.3) + 4), s2 = k % 2 ? 1 : -1, aa = a + s2 * (0.9 + hash(i * 5 + k) * 0.5), L2 = 5 + hash(i + k * 3) * 4;
        const m1: V3 = [b[0] + Math.sin(aa) * L2 * 0.5, b[1] + 2.5, b[2] + Math.cos(aa) * L2 * 0.5];
        const m2: V3 = [b[0] + Math.sin(aa) * L2, b[1] + 2.2, b[2] + Math.cos(aa) * L2];
        const curl: V3 = [m2[0] + Math.sin(aa + s2 * 1.6) * 1.2, m2[1] - 0.6, m2[2] + Math.cos(aa + s2 * 1.6) * 1.2];
        pb.add(taper([b, m1, m2, curl], 0.55, 0.08, 14, 6), k % 2 ? BARK : BARK2);
        veins.add(taper([m1, m2, curl], 0.09, 0.03, 10, 4), VEIN2, [0, 0, 0], [0, 0, 0], 1, "glow");
        veins.add(sph(0.45, 8, 6), k % 2 ? 0xffe68a : 0xc8fff0, curl, [0, 0, 0], 1, "glow");
        clusters.push([m2[0], m2[1], m2[2], 5]);
      }
    }
    // kluster mahkota di puncak
    clusters.push([0, 46, 6, 15], [6, 50, -6, 12], [-7, 49, -4, 12], [0, 42, -8, 13], [10, 44, 4, 12], [-10, 44, 4, 12]);
    // TIRAI DAUN MENJUNTAI: untaian ranting tipis menggantung dari kanopi sampai jauh ke bawah (canopy merunduk & lebat)
    const strands: [number, number, number, number][] = [];
    for (let i = 0; i < 140; i++) {
      const cl = clusters[i % clusters.length]!, ox = (hash(i + 40) - 0.5) * cl[3] * 1.6, oz = (hash(i + 41) - 0.5) * cl[3] * 1.6;
      const top: V3 = [cl[0] + ox, cl[1] - cl[3] * 0.25, cl[2] + oz], len = 10 + hash(i + 42) * 18;
      pb.add(taper([top, [top[0] + (hash(i + 43) - 0.5) * 2, top[1] - len * 0.5, top[2] + 0.6], [top[0] + (hash(i + 44) - 0.5) * 2.5, top[1] - len, top[2] + 1.2]], 0.22, 0.05, 10, 5), BARK2);
      strands.push([top[0], top[1], top[2], len]);
    }
    // kristal zamrud raksasa tumbuh di pangkal batang
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU, rr = 9 + hash(i + 11) * 5;
      pb.aim(crystal(1.4 + hash(i) * 1.2, 7 + hash(i + 1) * 7, 6, 0.22), i % 2 ? 0xbffff0 : 0x8affd0, [Math.sin(a) * rr, -4 - hash(i + 5) * 6, Math.cos(a) * rr], [Math.sin(a) * 0.5, 1, Math.cos(a) * 0.5], 1, "glow");
    }
    // sulur bercahaya menjuntai dari kanopi
    for (let i = 0; i < 90; i++) {
      const cl = clusters[i % clusters.length]!, ox = (hash(i + 20) - 0.5) * cl[3] * 1.2, oz = (hash(i + 21) - 0.5) * cl[3] * 1.2;
      const top: V3 = [cl[0] + ox, cl[1] - 2, cl[2] + oz], len = 6 + hash(i + 22) * 12;
      veins.add(taper([top, [top[0] + 0.6, top[1] - len * 0.5, top[2]], [top[0], top[1] - len, top[2] + 0.5]], 0.09, 0.04, 8, 4), 0x7dffb0, [0, 0, 0], [0, 0, 0], 1, "glow");
      veins.add(sph(0.35, 8, 6), hash(i) > 0.5 ? 0xffe68a : 0xc8fff0, [top[0], top[1] - len, top[2] + 0.5], [0, 0, 0], 1, "glow");
    }
    const bark = pb.build(group); bark.children.forEach((m) => { m.frustumCulled = false; });
    const vg = veins.build(group); vg.children.forEach((m) => { m.frustumCulled = false; });
    const veinMat = (vg.children[0] as THREE.Mesh | undefined)?.material as THREE.Material | undefined;
    // daun kristal kanopi (instanced, additif) — zamrud, toska, emas pucat & putih-cyan
    // REVISI: kanopi JAUH lebih lebat (3600 daun) — kubah lebar merunduk + tirai daun di sepanjang untaian menggantung
    const N = 3600, NDOME = 2200;
    const canopy = new THREE.InstancedMesh(gem(0.55, 1.6, 0.28), additive(null, 0.9), N);
    canopy.frustumCulled = false; canopy.renderOrder = 4;
    const LC = [0x3dff8a, 0x5affd8, 0xd8ff6a, 0xc8fff0, 0x2fd67a, 0x9bff6a];
    for (let i = 0; i < N; i++) {
      if (i < NDOME) {
        const cl = clusters[i % clusters.length]!, R = cl[3];
        const u = hash(i * 1.7), w = hash(i * 2.3) * TAU, rr = Math.cbrt(hash(i * 3.9)) * R;
        const sy = Math.cos(u * PI), sr = Math.sin(u * PI);
        // kubah pipih yang tepi luarnya melorot ke bawah
        o.position.set(cl[0] + Math.cos(w) * sr * rr * 1.25, cl[1] + sy * rr * 0.4 - sr * sr * rr * 0.35, cl[2] + Math.sin(w) * sr * rr * 1.25);
      } else {
        const sd = strands[i % strands.length]!, u = hash(i * 1.3);
        o.position.set(sd[0] + (hash(i * 2.1) - 0.5) * 2.2, sd[1] - u * sd[3], sd[2] + (hash(i * 2.9) - 0.5) * 2.2 + u * 1.2);
      }
      o.rotation.set(hash(i * 5.1) * TAU, hash(i * 6.1) * TAU, hash(i * 7.1) * TAU);
      o.scale.setScalar(0.7 + hash(i * 8.3) * 0.9);
      o.updateMatrix(); canopy.setMatrixAt(i, o.matrix);
      col.set(LC[i % LC.length]!).multiplyScalar(0.55 + hash(i * 9.7) * 0.45); canopy.setColorAt(i, col);
    }
    group.add(canopy);
    const heart = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), additive(glowTex, 0.9));
    heart.renderOrder = 6; heart.scale.setScalar(34); heart.position.set(0, 40, 6); group.add(heart);
    group.visible = false;
    root.add(group);
    // REVISI: semua material pohon bisa "larut" dari atas ke bawah saat Irminsul berakhir
    const cache = new Map<THREE.Material, THREE.Material>();
    group.traverse((ob) => {
      const me = ob as THREE.Mesh;
      if (!me.isMesh || me === heart) return;
      const src = me.material as THREE.Material;
      let d = cache.get(src); if (!d) { d = dissolveMat(src); cache.set(src, d); }
      me.material = d;
    });
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1);
    return { group, canopy, heart, veinMat: veinMat ?? null };
  };

  let lastT = 0;
  const DIS_DUR = 3.6;
  let dis: { t: number; tx: number; tz: number } | null = null, lastA: { tx: number; tz: number } | null = null;
  return {
    root,
    update(g: Game, t: number, cam: THREE.Camera) {
      const dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t;
      for (const m of pools) m.count = 0;
      const st = g.rukkha;
      o.scale.setScalar(1); o.rotation.set(0, 0, 0);
      const A = st.akasha;
      const res = !!A;   // resonansi emas-zamrud saat Irminsul berdiri

      // ===== kelopak zamrud homing (inti daun + halo + jejak cahaya)
      for (const l of st.leaves) {
        v.set(l.vx, l.vy, l.vz); if (v.lengthSq() < 1e-4) v.set(0, 0, 1);
        o.position.set(l.x, l.y, l.z); aimTo(v); o.quaternion.multiply(q.setFromAxisAngle(Zv, l.spin));
        o.scale.setScalar(0.85); put(leafSolid, LEAF);
        o.scale.setScalar(1.35); put(leaf, EMERALD, 0.8);
        billboard(cam); o.scale.setScalar(1.6); put(glow, EMERALD, 0.7);
        const sp = Math.hypot(l.vx, l.vy, l.vz) || 1;
        for (let k = 1; k <= 4; k++) {
          o.position.set(l.x - l.vx / sp * k * 0.42, l.y - l.vy / sp * k * 0.42, l.z - l.vz / sp * k * 0.42);
          o.scale.setScalar(1.1 - k * 0.2); put(glow, k % 2 ? GOLD : LEAF, 0.55 - k * 0.1);
        }
      }

      // ===== sulur akar cahaya
      vines.forEach((m, i) => {
        const r = st.roots[i];
        if (!r) { m.visible = false; return; }
        const grow = sstep(0, 0.32, r.t), sink = sstep(1.5, 2.1, r.t), s = r.r / 3.4;
        m.visible = grow > 0.01 && sink < 0.99;
        m.position.set(r.x, -sink * 1.6, r.z);
        m.scale.set(s * (0.4 + 0.6 * grow), s * grow * (1 - sink * 0.6) + 0.001, s * (0.4 + 0.6 * grow));
        m.rotation.y = r.t * 0.6 + i;
        o.rotation.set(0, r.t * 0.8, 0); o.quaternion.setFromEuler(o.rotation);
        o.position.set(r.x, 0.09, r.z); o.scale.setScalar(r.r * 2.4 * (0.6 + 0.4 * grow)); put(rune, EMERALD, 0.85 * (1 - sink));
        billboard(cam); o.position.set(r.x, 1, r.z); o.scale.setScalar(r.r * 1.8 * (1 - grow * 0.5)); put(glow, LEAF, 0.7 * (1 - sstep(0.2, 0.9, r.t)));
      });

      // ===== gelombang Sanctuary of Skandha (cincin lembut + lingkar rune mengembang)
      for (const w of st.waves) {
        const u = clamp01(w.t / 0.9), e = 1 - (1 - u) * (1 - u);
        o.rotation.set(0, w.t * 1.2, 0); o.quaternion.setFromEuler(o.rotation);
        o.position.set(w.x, 0.12, w.z); o.scale.setScalar(w.r * 2 * e); put(wave, EMERALD, 1.2 * (1 - u));
        o.scale.setScalar(w.r * 1.5 * e); put(wave, GOLD, 0.6 * (1 - u));
        o.position.y = 0.1; o.scale.setScalar(Math.min(w.r, 6) * 2 * (0.6 + 0.4 * e)); put(rune, MINT, 0.9 * (1 - u));
        // daun-daun terlempar di tepi gelombang
        for (let k = 0; k < 18; k++) {
          const a = (k / 18) * TAU + w.t, rr = w.r * e;
          o.position.set(w.x + Math.sin(a) * rr, 0.4 + Math.sin(u * PI) * 1.2, w.z + Math.cos(a) * rr);
          o.rotation.set(u * 6 + k, a, k); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(0.7);
          put(leafSolid, k % 3 ? LEAF : GOLD, 1 - u);
        }
      }

      // ===== Segel Irminsul + rantai cahaya antar musuh bertanda
      const L = st.link;
      if (L) {
        const life = clamp01(L.t / 0.6) * sstep(0, 0.4, L.age), bright = 1 + L.pulse * 1.6;
        const list = L.ids.map((id) => g.enemies.find((e) => e.id === id)).filter((e): e is NonNullable<typeof e> => !!e && !e.dead);
        list.forEach((e, i) => {
          const hy = e.y + e.r * 2 + 1.1;
          billboard(cam, t * 1.4 + i); o.position.set(e.x, hy, e.z); o.scale.setScalar((1.5 + e.r * 0.35) * (1 + L.pulse * 0.3));
          put(seal, res && i % 2 ? GOLD : EMERALD, life * bright);
          billboard(cam); o.scale.setScalar(2.2 + e.r * 0.5); put(glow, EMERALD, 0.45 * life * bright);
          o.rotation.set(0, -t * 0.9, 0); o.quaternion.setFromEuler(o.rotation);
          o.position.set(e.x, 0.1, e.z); o.scale.setScalar((e.r + 1) * 2.2); put(rune, res ? GOLD : EMERALD, 0.55 * life);
        });
        const seg = (a: (typeof list)[number], b: (typeof list)[number], si: number) => {
          const ay = a.y + a.r + 0.7, by = b.y + b.r + 0.7, dx = b.x - a.x, dy = by - ay, dz = b.z - a.z;
          const d = Math.hypot(dx, dz) || 0.01, n = Math.max(6, Math.min(34, Math.round(d / 0.36)));
          const sag = Math.min(1.4, d * 0.07);
          for (let k = 0; k < n; k++) {
            const u = (k + 0.5) / n, u2 = (k + 1) / n;
            const y1 = ay + dy * u - Math.sin(PI * u) * sag + Math.sin(t * 4 + u * 9 + si) * 0.07;
            const y2 = ay + dy * u2 - Math.sin(PI * u2) * sag + Math.sin(t * 4 + u2 * 9 + si) * 0.07;
            o.position.set(a.x + dx * u, y1, a.z + dz * u);
            v.set(dx / n, y2 - y1, dz / n);
            o.quaternion.setFromUnitVectors(X, v.normalize());
            if (k % 2) o.quaternion.premultiply(q.setFromAxisAngle(v, PI / 2));
            o.scale.setScalar(1);
            const travel = (u * 3 - t * 1.6 - si) % 1, hot = Math.max(0, 1 - Math.abs(travel < 0 ? travel + 1 : travel) * 6);
            put(link, res && k % 3 === 0 ? GOLD : EMERALD, life * (0.75 + hot * 0.9) * bright);
            if (k % 3 === 0) { billboard(cam); o.scale.setScalar(0.7 + hot * 0.8); put(glow, res ? GOLD : EMERALD, life * (0.25 + hot * 0.7) * bright); }
          }
        };
        for (let i = 0; i + 1 < list.length; i++) seg(list[i]!, list[i + 1]!, i);
        if (list.length >= 3) seg(list[list.length - 1]!, list[0]!, list.length);
      }

      // ===== TAMAN SUMERU: lantai arena berubah jadi padang rumput hijau berbunga
      const G = st.grass;
      if (G) {
        const grow = sstep(0, 1.1, G.t), fade = 1 - sstep(G.dur - 1, G.dur, G.t), k2 = grow * fade, E = arenaEdgeR(g.wave) - 0.5;
        grassFloor.visible = true; grassFloor.position.set(0, 0.04, 0); grassFloor.scale.setScalar(E * Math.min(1, 0.2 + grow));
        (grassFloor.material as THREE.MeshBasicMaterial).opacity = 0.55 * k2;
        for (let i = 0; i < 2600; i++) {
          const rr = Math.sqrt(hash(i * 1.37)) * E, a = hash(i * 2.71) * TAU;
          if (rr > E * (0.15 + grow)) continue;
          const sw = Math.sin(t * 2.2 + rr * 0.6 + a * 3) * 0.18;
          o.position.set(Math.sin(a) * rr, 0, Math.cos(a) * rr);
          o.rotation.set(sw + (hash(i * 4.1) - 0.5) * 0.4, a, (hash(i * 5.3) - 0.5) * 0.4); o.quaternion.setFromEuler(o.rotation);
          o.scale.set(1, (0.35 + hash(i * 6.7) * 0.55) * k2 + 0.001, 1);
          put(grassBlade, i % 5 ? (i % 3 ? 0x4fbf3a : 0x6fd84a) : 0x9be85a);
        }
        for (let i = 0; i < 300; i++) {
          const rr = Math.sqrt(hash(i * 7.13)) * E, a = hash(i * 3.31) * TAU;
          if (rr > E * (0.15 + grow)) continue;
          o.rotation.set(0, 0, 0); o.quaternion.identity();
          o.position.set(Math.sin(a) * rr, 0.35 * k2 + Math.sin(t * 2 + i) * 0.03, Math.cos(a) * rr); o.scale.setScalar(k2);
          put(flower, [0xfff4f8, 0xffb8e0, 0xfff08a, 0xc8f0ff][i % 4]!);
        }
        // butir cahaya heal naik dari rumput di sekitar hero
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4 + t * 0.5, rr = 0.6 + (i % 5) * 0.5, y = ((t * 0.8 + i * 0.37) % 1) * 2.4;
          billboard(cam); o.position.set(g.p.x + Math.sin(a) * rr, y, g.p.z + Math.cos(a) * rr); o.scale.setScalar(0.35); put(glow, i % 3 ? LEAF : GOLD, k2 * (1 - y / 2.4));
        }
      } else grassFloor.visible = false;

      // ===== JERAT AKAR KUSUMA: sulur berbunga melilit tiap musuh
      const VN = st.vines;
      if (VN) {
        const life = sstep(0, 0.35, VN.t) * (1 - sstep(VN.dur - 0.6, VN.dur, VN.t));
        for (const id of VN.ids) {
          const e = g.enemies.find((x) => x.id === id); if (!e || e.dead) continue;
          const H = Math.max(0.9, e.r * 1.8), rad = e.r * 0.75 + 0.25;
          for (let k = 0; k < 14; k++) {
            const u = k / 13, a = u * TAU * 2.2 + t * 0.6 + id;
            o.position.set(e.x + Math.sin(a) * rad, e.y + u * H * sstep(0, 0.5, VN.t), e.z + Math.cos(a) * rad);
            o.rotation.set(0.6, a + PI / 2, 0.3); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(0.55);
            put(leafSolid, k % 2 ? LEAF : EMERALD, life);
            if (k % 3 === 0) { o.rotation.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(0.9); put(flower, k % 2 ? 0xffb8e0 : 0xfff4f8, life); }
          }
          o.rotation.set(0, -t, 0); o.quaternion.setFromEuler(o.rotation);
          o.position.set(e.x, 0.1, e.z); o.scale.setScalar((e.r + 1) * 2); put(rune, EMERALD, 0.6 * life);
        }
      }

      // ===== ledakan & reaksi
      for (const b of st.bursts) {
        const u = clamp01(b.t / 0.85), f = 1 - u;
        o.rotation.set(0, b.t * 2, 0); o.quaternion.setFromEuler(o.rotation);
        if (b.k === 6) {            // SPREAD: percikan zamrud + bintik ungu-listrik menyebar
          billboard(cam); o.position.set(b.x, 1.2, b.z); o.scale.setScalar(b.r * 1.4 * (0.6 + u)); put(glow, LEAF, 1.1 * f);
          for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU + b.x, rr = u * b.r; o.position.set(b.x + Math.sin(a) * rr, 1 + Math.sin(k + u * 6) * 0.6, b.z + Math.cos(a) * rr); o.scale.setScalar(0.6 * f); put(glow, k % 2 ? 0xc08aff : EMERALD, f * 1.2); }
          continue;
        } else if (b.k === 7) {     // LUNAR BLOOM: teratai bulan putih-biru mekar + halo bulan purnama
          const open = sstep(0, 0.3, u);
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * TAU;
            o.position.set(b.x + Math.sin(a) * open * 1.6, 0.6 + open * 0.6, b.z + Math.cos(a) * open * 1.6);
            o.rotation.set(-(0.25 + open), a, 0, "YXZ"); o.quaternion.setFromEuler(o.rotation); o.rotation.order = "XYZ";
            o.scale.setScalar(2 + open * 2); put(leaf, k % 2 ? 0xbfe4ff : 0xf4fbff, 1.3 * f);
          }
          o.rotation.set(0, b.t, 0); o.quaternion.setFromEuler(o.rotation);
          o.position.set(b.x, 0.12, b.z); o.scale.setScalar(b.r * 2.2 * (0.4 + u)); put(wave, 0x7cc8ff, 1.5 * f);
          o.scale.setScalar(b.r * 1.6); put(rune, 0xe8f6ff, 1.0 * f);
          billboard(cam); o.position.set(b.x, 3.2, b.z); o.scale.setScalar(6 * (1 - u * 0.4)); put(glow, 0xe8f6ff, 1.3 * f);
          o.position.set(b.x, 1.2, b.z); o.scale.setScalar(4 * f); put(glow, LEAF, 0.9 * f);
          continue;
        } else if (b.k === 8) {     // BURGEON: semburan benih berapi
          billboard(cam); o.position.set(b.x, 2, b.z); o.scale.set(b.r * 0.8, 6 * f, 1); put(glow, 0xff8a3a, 1.2 * f);
          o.position.set(b.x, 0.12, b.z); o.rotation.set(0, b.t, 0); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(b.r * 2 * (0.4 + u)); put(wave, 0xffa64a, 1.3 * f);
          continue;
        } else if (b.k === 9) {     // STELLAR SWIRL: bintang-bintang hijau-mint berputar masuk
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * TAU + u * 7, rr = b.r * (1 - u) * (0.4 + (k % 4) * 0.2);
            billboard(cam); o.position.set(b.x + Math.sin(a) * rr, 0.6 + (k % 3) * 0.5 + u, b.z + Math.cos(a) * rr); o.scale.setScalar(0.7); put(glow, k % 2 ? 0x9dffd8 : GOLD, 1.2 * f);
          }
          o.position.set(b.x, 0.12, b.z); o.rotation.set(0, -b.t * 4, 0); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(b.r * 2 * (1 - u * 0.5)); put(rune, MINT, f);
          continue;
        } else if (b.k === 10) {    // LUNAR CRYSTALLIZE: kristal bulan-zamrud menyembul + kilau emas
          for (let k = 0; k < 7; k++) {
            const a = (k / 7) * TAU + b.x, rr = b.r * 0.55, h = 1.4 * sstep(0, 0.25, u) * f + 0.01;
            o.position.set(b.x + Math.sin(a) * rr, -0.2, b.z + Math.cos(a) * rr);
            o.rotation.set(Math.sin(a) * 0.35, a, Math.cos(a) * 0.35); o.quaternion.setFromEuler(o.rotation); o.scale.set(0.5, h, 0.5); put(edgeCry, k % 2 ? 0xe2f8d0 : 0xfff0c0);
          }
          billboard(cam); o.position.set(b.x, 1.2, b.z); o.scale.setScalar(3.6 * f); put(glow, 0xffe2a0, 1.1 * f);
          continue;
        }
        if (b.k === 0) {            // chain reaction: kilat zamrud + lingkar rune kecil
          o.position.set(b.x, 0.11, b.z); o.scale.setScalar((b.r + 1.2) * (1.4 + u * 1.6)); put(rune, res ? GOLD : EMERALD, 1.1 * f);
          billboard(cam); o.position.set(b.x, 1.3, b.z); o.scale.setScalar(3.4 * (1 - u * 0.6)); put(glow, LEAF, 1.2 * f);
          o.scale.set(1.2, 6 * (1 - u * 0.4), 1); put(glow, EMERALD, 0.8 * f);
        } else if (b.k === 1) {     // akar / mekar besar: pilar cahaya + lingkar rune emas-zamrud
          o.position.set(b.x, 0.12, b.z); o.scale.setScalar(b.r * 2.6 * (0.7 + 0.5 * u)); put(rune, GOLD, 1.1 * f);
          o.scale.setScalar(b.r * 3.2 * (0.4 + 0.8 * u)); put(wave, EMERALD, 1.3 * f);
          billboard(cam); o.position.set(b.x, 3, b.z); o.scale.set(b.r * 0.9, 9 * (1 - u * 0.5), 1); put(glow, LEAF, 0.9 * f);
        } else if (b.k === 2) {     // jarum embun menghujam
          o.position.set(b.x, 0.12, b.z); o.scale.setScalar(b.r * 2.4 * (0.5 + 0.7 * u)); put(wave, CYAN, 1.3 * f);
          o.scale.setScalar(b.r * 1.8); put(rune, MINT, 0.8 * f);
          billboard(cam); o.position.set(b.x, 0.8, b.z); o.scale.setScalar(4 * f); put(glow, MINT, 1.1 * f);
          for (let k = 0; k < 6; k++) {   // percikan embun
            const a = (k / 6) * TAU + b.x, rr = u * b.r * 0.9;
            o.position.set(b.x + Math.sin(a) * rr, 0.3 + Math.sin(u * PI) * 1.4, b.z + Math.cos(a) * rr); o.scale.setScalar(0.5 * f); put(glow, CYAN, f);
          }
        } else if (b.k === 3) {     // segel tertanam (stempel emas)
          o.position.set(b.x, 0.13, b.z); o.scale.setScalar((b.r + 1.2) * 2.4 * (1.5 - 0.5 * sstep(0, 0.3, u))); put(rune, GOLD, 1.2 * f);
          billboard(cam); o.position.set(b.x, b.r + 1.6, b.z); o.scale.setScalar(2.6 * f); put(seal, GOLD, f * 1.2);
        } else if (b.k === 4) {     // kelopak kena: serpih daun kecil
          billboard(cam); o.position.set(b.x, 1.1, b.z); o.scale.setScalar(1.8 * f); put(glow, LEAF, f);
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * TAU + b.z;
            o.position.set(b.x + Math.sin(a) * u * 1.4, 1.1 + u * 0.6 - u * u * 1.2, b.z + Math.cos(a) * u * 1.4);
            o.rotation.set(u * 9, a, k); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(0.45 * f + 0.1); put(leafSolid, k % 2 ? LEAF : GOLD, f);
          }
        } else {                    // DENDRO BLOOM: teratai cahaya 10 kelopak mekar lalu pecah
          const open = sstep(0, 0.35, u);
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * TAU;
            o.position.set(b.x + Math.sin(a) * open * 1.2, 0.5 + open * 0.4, b.z + Math.cos(a) * open * 1.2);
            o.rotation.set(-(0.3 + open * 0.9), a, 0, "YXZ"); o.quaternion.setFromEuler(o.rotation); o.rotation.order = "XYZ";
            o.scale.setScalar(1.6 + open * 1.6); put(leaf, k % 2 ? 0xffb8e0 : LEAF, 1.2 * f);
          }
          o.rotation.set(0, b.t, 0); o.quaternion.setFromEuler(o.rotation);
          o.position.set(b.x, 0.12, b.z); o.scale.setScalar(b.r * 2.4 * (0.4 + u)); put(wave, LEAF, 1.4 * f);
          billboard(cam); o.position.set(b.x, 1.2, b.z); o.scale.setScalar(5 * (1 - u * 0.5)); put(glow, 0xd8ff8a, 1.3 * f);
        }
      }

      // ===== jarum embun dari kanopi
      for (const n of st.needles) {
        if (n.t < 0) continue;
        const u = clamp01(n.t / n.fall);
        o.rotation.set(0, t * 2, 0); o.quaternion.setFromEuler(o.rotation);
        if (u < 1) {
          o.position.set(n.x, 0.1, n.z); o.scale.setScalar(4.8 * (0.35 + 0.65 * u)); put(wave, CYAN, 0.9);
          const y = 3.2 + 34 * (1 - u * u);   // pangkal jarum (ujung runcing di bawah, menyentuh tanah saat u = 1)
          o.rotation.set(0, 0, 0); o.quaternion.identity(); o.position.set(n.x, y, n.z); o.scale.setScalar(1); put(needle, 0xe8fff6);
          billboard(cam); o.position.set(n.x, y + 3.4, n.z); o.scale.set(0.9, 7, 1); put(glow, MINT, 0.9);
          o.position.set(n.x, y - 3.0, n.z); o.scale.setScalar(1.8); put(glow, CYAN, 1);
        } else {
          const k = clamp01((n.t - n.fall) / 0.7);
          o.quaternion.identity(); o.position.set(n.x, 2.4 - k * 2.4, n.z); o.scale.set(1 - k * 0.5, 1 - k, 1 - k * 0.5); put(needle, 0xbfffe8, 1 - k);
        }
      }

      // ===== HEART OF IRMINSUL
      const edge = arenaEdgeR(g.wave);
      let k = 0;
      // REVISI: saat durasi habis Irminsul TIDAK tenggelam — ia larut perlahan dari PUNCAK ke AKAR disertai debu Dendro
      if (A) { dis = null; lastA = { tx: A.tx, tz: A.tz }; DISSOLVE.uCut.value = 1e5; }
      else if (lastA && tree && tree.group.visible && !dis) dis = { t: 0, tx: lastA.tx, tz: lastA.tz };
      if (!A && dis && tree) {
        dis.t += dt;
        const u = clamp01(dis.t / DIS_DUR), tr = tree, sc = tr.group.scale.x;
        const top = 62 * sc, bottom = -14, cut = top - (top - bottom) * (u * u * (3 - 2 * u) * 0.85 + u * 0.15);
        DISSOLVE.uCut.value = cut; DISSOLVE.uBand.value = 5 * sc;
        tr.group.visible = true;
        (tr.canopy.material as THREE.MeshBasicMaterial).opacity = 0.9;
        (tr.heart.material as THREE.MeshBasicMaterial).opacity = 0.6 * clamp01(1 - u * 2.5); tr.heart.quaternion.copy(cam.quaternion);
        // debu Dendro: butir cahaya zamrud-emas terlepas di garis larut lalu melayang naik & tersebar angin
        const ry = tr.group.rotation.y, cs = Math.cos(ry), sn = Math.sin(ry), gx = tr.group.position.x, gz = tr.group.position.z;
        for (let i = 0; i < 260; i++) {
          const life = 1.6 + hash(i) * 1.4, ph = ((dis.t + hash(i + 7) * life) % life) / life;
          const yRel = cut + ph * (5 + hash(i + 3) * 7) * sc;
          // jari-jari pohon kira-kira: batang ~8 di bawah 22, kanopi lebar 40-60 di atas
          const hy = cut / Math.max(0.01, sc), R = (hy > 22 ? 18 + Math.min(1, (hy - 22) / 14) * 34 : 6 + Math.max(0, hy) * 0.08) * sc;
          const a = hash(i + 11) * TAU + ph * 1.5, rr = Math.sqrt(hash(i + 13)) * R + ph * 4 * sc;
          const lx = Math.sin(a) * rr + Math.sin(t * 0.7 + i) * ph * 2, lz = 4 * sc + Math.cos(a) * rr;
          billboard(cam);
          o.position.set(gx + lx * cs + lz * sn, yRel, gz - lx * sn + lz * cs);
          o.scale.setScalar((0.6 + hash(i + 17) * 1.4) * (1 - ph * 0.6) * Math.max(0.6, sc));
          put(glow, i % 5 === 0 ? GOLD : i % 3 === 0 ? MINT : EMERALD, (1 - ph) * (u < 0.92 ? 1 : (1 - u) / 0.08));
        }
        for (let i = 0; i < 70; i++) {
          const ph = ((dis.t * 0.6 + hash(i + 31)) % 1), a = hash(i + 33) * TAU, rr = (6 + hash(i + 35) * 40) * sc;
          o.position.set(gx + Math.sin(a) * rr, cut - 4 + ph * 14 * sc, gz + Math.cos(a) * rr);
          o.rotation.set(t * (1 + hash(i)) + i, a + ph * 3, 0.6); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(0.9 * sc + 0.3);
          put(leafSolid, i % 2 ? LEAF : GOLD, (1 - ph) * (1 - u));
        }
        // aurora & rune lantai ikut memudar
        const k2 = 1 - u;
        aurora.visible = floorRune.visible = floorRune2.visible = k2 > 0.01;
        auroraMat.uniforms["uT"]!.value = t; auroraMat.uniforms["uA"]!.value = k2 * 0.8;
        (floorRune.material as THREE.MeshBasicMaterial).opacity = 0.42 * k2 * k2; (floorRune2.material as THREE.MeshBasicMaterial).opacity = 0.5 * k2 * k2;
        motes.visible = false;
        if (u >= 1) { dis = null; lastA = null; tr.group.visible = false; DISSOLVE.uCut.value = 1e5; aurora.visible = floorRune.visible = floorRune2.visible = false; }
      } else if (A) {
        const grow = sstep(0, 2.0, A.t), fade = 1;
        k = grow * (1 - sstep(A.dur - 1.0, A.dur, A.t) * 0.3);
        if (!tree) tree = buildTree();
        const tr = tree;
        tr.group.visible = true;
        tr.group.position.set(A.tx, -(1 - grow) * 38 - (1 - fade) * 30, A.tz);
        tr.group.rotation.y = Math.atan2(-A.tx, -A.tz);
        const sc = 0.35 + 0.65 * (1 - Math.pow(1 - grow, 3));
        tr.group.scale.setScalar(sc);
        (tr.canopy.material as THREE.MeshBasicMaterial).opacity = 0.9 * sstep(0.8, 2.2, A.t) * fade;
        (tr.heart.material as THREE.MeshBasicMaterial).opacity = (0.55 + Math.sin(t * 2) * 0.15) * k;
        tr.heart.quaternion.copy(cam.quaternion);
        tr.canopy.rotation.y = Math.sin(t * 0.3) * 0.01;
        // aurora menghadap arena dari balik pohon
        aurora.visible = true;
        aurora.position.set(A.tx * 5.2, 0, A.tz * 5.2); aurora.rotation.y = Math.atan2(-A.tx, -A.tz);
        auroraMat.uniforms["uT"]!.value = t; auroraMat.uniforms["uA"]!.value = k;
        // rune zamrud-cyan menyelimuti lantai arena
        floorRune.visible = floorRune2.visible = true;
        floorRune.position.set(0, 0.07, 0); floorRune.scale.setScalar(edge * 0.95); floorRune.rotation.y = t * 0.05;
        floorRune2.position.set(0, 0.075, 0); floorRune2.scale.setScalar(edge * 0.45); floorRune2.rotation.y = -t * 0.12;
        (floorRune.material as THREE.MeshBasicMaterial).opacity = 0.42 * k;
        (floorRune.material as THREE.MeshBasicMaterial).color.set(EMERALD);
        (floorRune2.material as THREE.MeshBasicMaterial).opacity = 0.5 * k;
        (floorRune2.material as THREE.MeshBasicMaterial).color.set(CYAN);
        // kristal zamrud tumbuh melingkari tepi arena
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * TAU + 0.07, rr = edge + 1.2 + hash(i) * 2.5, h = (1.6 + hash(i + 4) * 3.4) * sstep(0.3 + hash(i + 8) * 1.2, 1.6 + hash(i + 8) * 1.2, A.t) * fade;
          if (h < 0.05) continue;
          o.position.set(Math.sin(a) * rr, -0.3, Math.cos(a) * rr);
          o.rotation.set((hash(i + 2) - 0.5) * 0.5, a, (hash(i + 3) - 0.5) * 0.5); o.quaternion.setFromEuler(o.rotation);
          o.scale.set(0.8 + hash(i + 6) * 0.6, h, 0.8 + hash(i + 6) * 0.6); put(edgeCry, i % 3 ? 0xa8ffe0 : 0xd8fff4);
          billboard(cam); o.position.set(Math.sin(a) * rr, h * 0.85, Math.cos(a) * rr); o.scale.setScalar(1.6 + h * 0.5); put(glow, i % 4 ? EMERALD : GOLD, 0.55 * k * (0.7 + 0.3 * Math.sin(t * 2.4 + i)));
        }
        // daun-daun cahaya & kunang-kunang berjatuhan
        motes.visible = true; pMat.opacity = k;
        const span = edge + 14;
        for (let i = 0; i < NP; i++) {
          const s = pSeed[i]!, ix = i * 3;
          pPos[ix + 1]! -= dt * (0.6 + s * 1.4);
          pPos[ix]! += Math.sin(t * (0.6 + s) + i) * dt * 0.8;
          pPos[ix + 2]! += Math.cos(t * (0.5 + s) + i * 1.3) * dt * 0.8;
          if (pPos[ix + 1]! < 0) { pPos[ix + 1] = 22 + s * 10; pPos[ix] = (hash(i + t) - 0.5) * span * 2; pPos[ix + 2] = (hash(i * 1.3 + t) - 0.5) * span * 2; }
        }
        (pGeo.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
        // Akasha Blessing: daun zamrud mengorbit hero aktif
        const p = g.p;
        for (let i = 0; i < 6; i++) {
          const a = t * 1.8 + (i / 6) * TAU, rr = 1.05;
          o.position.set(p.x + Math.sin(a) * rr, p.y + 0.9 + Math.sin(t * 3 + i) * 0.3, p.z + Math.cos(a) * rr);
          o.rotation.set(0.4, a + PI / 2, 0.3); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(0.55); put(leafSolid, i % 2 ? GOLD : LEAF, k);
          billboard(cam); o.scale.setScalar(0.7); put(glow, EMERALD, 0.5 * k);
        }
      } else {
        if (tree) tree.group.visible = false;
        aurora.visible = floorRune.visible = floorRune2.visible = motes.visible = false;
        lastA = null;
      }
      for (const m of pools) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
      void k;
    },
  };
}