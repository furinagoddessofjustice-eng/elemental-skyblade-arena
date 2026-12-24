// REVISI v40 — EFEK WUJUD BAYANGAN FIRMAN "SHADOW OF VANITAS" — ROMBAK: HITAM & BIRU SAJA (tanpa emas/merah)
//  Semua efek dibaca murni dari g.firman.shadow; pool instanced & dibatasi (AGENTS.md: VFX pooled/bounded).
//  · Aura: kabut hitam pekat + lidah API BIRU di ujung jubah, sigil biru di kaki.
//  · Serang biasa: sabit hitam bertepi biru di DEPAN tubuh; ke-4 gelombang Kitab Vanitas.
//  · E Blink Backstab: tubuh lenyap jadi kabut → muncul di belakang → sabit silang hitam-biru + DARAH.
//  · Q Hundred Azure Threads: RATUSAN benang slime biru tipis menusuk & mengikat musuh + DARAH.
//  · R Shadow Blink Thrust: siluet bayangan tertinggal tiap kedipan, tusukan garis tajam + DARAH.
//  · T Sovereign of the Obsidian Night: aura bayangan pekat, 8 jurus sabit hitam pekat + aura biru, DARAH.
//  · F I Am... Obsidian Blue Atomic: gerhana bulan biru, barier biru-hitam melebihi Uruk, ledakan nuklir biru.
import * as THREE from "three";
import type { Game } from "../engine";
import { FIRMAN_HERO, FIRMAN_SHADOW } from "../rules";

const PI = Math.PI,
  TAU = PI * 2;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sstep = (a: number, b: number, v: number) => {
  const u = clamp01((v - a) / (b - a));
  return u * u * (3 - 2 * u);
};
const hash = (i: number) => {
  const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
  return s - Math.floor(s);
};
const AZ = 0x3f8cff,
  AZL = 0x9fd0ff,
  AZD = 0x1638a8,
  VOID = 0x0a0c1c,
  WHITE = 0xeaf4ff,
  BLOOD = 0x9a0a12,
  BLOODD = 0x5a0309;

function canvas(S: number) {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  return { c, x: c.getContext("2d")! };
}
function glowTexture() {
  const { c, x } = canvas(64),
    g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.3, "rgba(255,255,255,0.5)");
  g.addColorStop(0.65, "rgba(255,255,255,0.1)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
/** asap gelap (blending normal → benar-benar menghitamkan) */
function smokeTexture() {
  const S = 64,
    { c, x } = canvas(S);
  for (let i = 0; i < 14; i++) {
    const px = 32 + (hash(i) - 0.5) * 26,
      py = 32 + (hash(i + 7) - 0.5) * 26,
      r = 10 + hash(i + 3) * 14;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, "rgba(255,255,255,0.32)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, S, S);
  }
  return new THREE.CanvasTexture(c);
}
/** sabit tebasan: inti putih-biru, badan hitam (dikalikan warna), ekor memudar */
function crescentTexture() {
  const S = 256,
    { c, x } = canvas(S);
  x.translate(S / 2, S / 2);
  for (let i = 0; i < 40; i++) {
    const k = i / 39,
      a0 = -PI * 0.5,
      a1 = -PI * 0.5 + PI * (0.25 + 0.75 * k);
    x.strokeStyle = `rgba(255,255,255,${0.04 + 0.5 * k * k})`;
    x.lineWidth = 2 + 16 * (1 - Math.abs(k - 0.85) * 1.6);
    x.beginPath();
    x.arc(0, 0, S * 0.42 - (1 - k) * 18, a0, a1);
    x.stroke();
  }
  x.strokeStyle = "rgba(255,255,255,1)";
  x.lineWidth = 3;
  x.beginPath();
  x.arc(0, 0, S * 0.43, -PI * 0.5, PI * 0.5);
  x.stroke();
  return new THREE.CanvasTexture(c);
}
/** korona gerhana: cincin terang + sinar memancar (tengah transparan) */
function coronaTexture() {
  const S = 512,
    { c, x } = canvas(S),
    C = S / 2;
  const g = x.createRadialGradient(C, C, C * 0.36, C, C, C);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.08, "rgba(255,255,255,1)");
  g.addColorStop(0.2, "rgba(255,255,255,0.55)");
  g.addColorStop(0.5, "rgba(255,255,255,0.16)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, S, S);
  x.translate(C, C);
  for (let i = 0; i < 90; i++) {
    const a = hash(i) * TAU,
      l = C * (0.5 + hash(i + 5) * 0.45);
    x.strokeStyle = `rgba(255,255,255,${0.05 + hash(i + 9) * 0.18})`;
    x.lineWidth = 1 + hash(i + 2) * 3;
    x.beginPath();
    x.moveTo(Math.cos(a) * C * 0.4, Math.sin(a) * C * 0.4);
    x.lineTo(Math.cos(a) * l, Math.sin(a) * l);
    x.stroke();
  }
  return new THREE.CanvasTexture(c);
}
/** lidah api (tegak, ujung runcing) */
function flameTexture() {
  const W = 64,
    H = 128,
    c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d")!;
  for (let i = 0; i < 3; i++) {
    const w = W * (0.45 - i * 0.12);
    const g = x.createRadialGradient(W / 2, H * 0.72, 0, W / 2, H * 0.72, w);
    g.addColorStop(0, `rgba(255,255,255,${0.55 + i * 0.2})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(W / 2, H * (0.04 + i * 0.12));
    x.quadraticCurveTo(W / 2 + w, H * 0.6, W / 2, H * 0.98);
    x.quadraticCurveTo(W / 2 - w, H * 0.6, W / 2, H * (0.04 + i * 0.12));
    x.fill();
  }
  return new THREE.CanvasTexture(c);
}
/** lingkaran mantra runik (lantai kubah, sigil grimoire, tanda Malnomen) */
function runeTexture(S = 1024) {
  const { c, x } = canvas(S);
  const C = S / 2;
  x.translate(C, C);
  x.strokeStyle = "rgba(255,255,255,1)";
  x.fillStyle = "rgba(255,255,255,1)";
  const ring = (r: number, w: number) => {
    x.lineWidth = w;
    x.beginPath();
    x.arc(0, 0, r, 0, TAU);
    x.stroke();
  };
  ring(C * 0.97, S / 170);
  ring(C * 0.92, S / 380);
  ring(C * 0.78, S / 230);
  ring(C * 0.5, S / 260);
  ring(C * 0.22, S / 200);
  // aksara runik di dua pita melingkar
  const glyph = (seed: number, s: number) => {
    x.beginPath();
    const n = 2 + Math.floor(hash(seed) * 3);
    for (let i = 0; i < n; i++) {
      const ax = (hash(seed + i * 3.1) - 0.5) * s,
        ay = (hash(seed + i * 5.7) - 0.5) * s * 1.4;
      const bx = (hash(seed + i * 7.3) - 0.5) * s,
        by = (hash(seed + i * 9.9) - 0.5) * s * 1.4;
      x.moveTo(ax, ay);
      x.lineTo(bx, by);
    }
    x.stroke();
    if (hash(seed + 99) > 0.6) {
      x.beginPath();
      x.arc(0, 0, s * 0.18, 0, TAU);
      x.stroke();
    }
  };
  for (const [r, n, s] of [
    [C * 0.85, 64, C * 0.09],
    [C * 0.64, 40, C * 0.1],
  ] as const) {
    for (let i = 0; i < n; i++) {
      x.save();
      x.rotate((i / n) * TAU);
      x.translate(0, -r);
      x.lineWidth = S / 420;
      glyph(i * 13.7 + r, s);
      x.restore();
    }
  }
  // heksagram + segitiga bertumpuk
  x.lineWidth = S / 300;
  for (let k = 0; k < 2; k++) {
    x.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (i / 3) * TAU + k * PI / 3 - PI / 2;
      const px = Math.cos(a) * C * 0.78,
        py = Math.sin(a) * C * 0.78;
      if (i) x.lineTo(px, py);
      else x.moveTo(px, py);
    }
    x.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    x.beginPath();
    x.moveTo(Math.cos(a) * C * 0.22, Math.sin(a) * C * 0.22);
    x.lineTo(Math.cos(a) * C * 0.5, Math.sin(a) * C * 0.5);
    x.stroke();
  }
  // mata bulan sabit di pusat
  x.beginPath();
  x.arc(0, 0, C * 0.12, 0, TAU);
  x.fill();
  x.globalCompositeOperation = "destination-out";
  x.beginPath();
  x.arc(C * 0.05, -C * 0.02, C * 0.11, 0, TAU);
  x.fill();
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}
function additive(map: THREE.Texture | null, opacity = 1) {
  return new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
}
/** kubah runik: fresnel tepi + pita aksara bergulir + kisi heksagonal berdenyut */
function domeMaterial(runeTex: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uK: { value: 0 }, uRune: { value: runeTex }, uCol: { value: new THREE.Color(AZ) }, uHot: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying float vY;
      void main(){
        vUv = uv; vY = position.y;
        vec4 wp = modelMatrix * vec4(position,1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uT; uniform float uK; uniform float uHot; uniform sampler2D uRune; uniform vec3 uCol;
      varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying float vY;
      float hexGrid(vec2 p){
        p *= vec2(1.0, 1.1547);
        vec2 q = vec2(p.x + p.y*0.5, p.y);
        vec2 f = fract(q) - 0.5;
        return smoothstep(0.42, 0.5, max(abs(f.x), abs(f.y)));
      }
      void main(){
        float fr = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
        vec2 ru = vec2(vUv.x * 10.0 - uT * 0.05, vUv.y * 4.0 + uT * 0.12);
        float rune = texture2D(uRune, fract(ru)).r;
        float band = smoothstep(0.0, 0.03, abs(fract(vUv.y * 6.0 - uT * 0.35) - 0.5) - 0.44);
        float hex = hexGrid(vUv * vec2(90.0, 30.0));
        float pulse = 0.55 + 0.45 * sin(uT * 6.0 - vUv.y * 30.0);
        // kisi BIRU: garis bujur & lintang tipis + simpul bercahaya
        float mer = smoothstep(0.035, 0.0, abs(fract(vUv.x * 24.0) - 0.5) - 0.465);
        float lat = smoothstep(0.03, 0.0, abs(fract(vUv.y * 7.0 + 0.5) - 0.5) - 0.47);
        float gold = max(mer, lat) * (0.55 + 0.45 * sin(uT * 2.0 + vUv.y * 12.0));
        float a = fr * 0.8 + rune * 0.5 + band * 0.35 + hex * 0.2 * pulse + gold * 0.75;
        vec3 col = mix(uCol, vec3(0.85, 0.94, 1.0), clamp(rune * 0.6 + fr * 0.3 + uHot, 0.0, 1.0));
        col = mix(col, vec3(0.3, 0.55, 1.0), gold * (1.0 - uHot * 0.5));
        gl_FragColor = vec4(col * (1.0 + uHot * 2.0), clamp(a, 0.0, 1.0) * uK);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
}
/** bola api atom biru: inti putih panas, turbulensi, tepi biru */
function fireMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uK: { value: 0 } },
    vertexShader: /* glsl */ `
      uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      float n3(vec3 p){ return sin(p.x*1.7+uT*2.3)*sin(p.y*2.1-uT*1.9)*sin(p.z*1.9+uT*1.7); }
      void main(){
        vP = position;
        vec3 pos = position * (1.0 + 0.09 * n3(position * 3.0));
        vec4 wp = modelMatrix * vec4(pos,1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uT; uniform float uK; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        float f = abs(dot(normalize(vN), normalize(vV)));
        float tur = 0.5 + 0.5 * sin(vP.x*9.0 + uT*4.0) * sin(vP.y*11.0 - uT*5.0) * sin(vP.z*8.0 + uT*3.0);
        vec3 hot = vec3(0.93, 0.97, 1.0), mid = vec3(0.35, 0.62, 1.0), rim = vec3(0.08, 0.2, 0.75);
        vec3 col = mix(rim, mix(mid, hot, smoothstep(0.55, 0.95, f)), smoothstep(0.1, 0.6, f + tur * 0.25));
        float ring = smoothstep(0.25, 0.0, abs(f - 0.55 - 0.1 * sin(uT * 2.0)));
        col = mix(col, vec3(0.05, 0.12, 0.55), (1.0 - tur) * 0.45 * (1.0 - f));
        gl_FragColor = vec4(col * (0.55 + tur * 0.85 + ring * 0.3), uK * (0.2 + 0.5 * f + 0.15 * tur));
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
}

type Inst = THREE.InstancedMesh;
export function createShadowFx() {
  const root = new THREE.Group();
  root.name = "shadow-fx";
  const o = new THREE.Object3D(),
    col = new THREE.Color(),
    v = new THREE.Vector3(),
    q = new THREE.Quaternion(),
    X1 = new THREE.Vector3(1, 0, 0),
    Y1 = new THREE.Vector3(0, 1, 0);
  const pools: Inst[] = [];
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, order = 5) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false;
    m.count = 0;
    m.renderOrder = order;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.setColorAt(0, col.set(0xffffff));
    root.add(m);
    pools.push(m);
    return m;
  };
  const put = (m: Inst, c: number, k = 1) => {
    if (m.count >= m.instanceMatrix.count || k <= 0.002) return;
    o.updateMatrix();
    const i = m.count++;
    m.setMatrixAt(i, o.matrix);
    col.set(c);
    if (k !== 1) col.multiplyScalar(k);
    m.setColorAt(i, col);
  };
  const glowTex = glowTexture(),
    smokeTex = smokeTexture(),
    crescTex = crescentTexture(),
    flameTex = flameTexture(),
    coronaTex = coronaTexture(),
    runeTex = runeTexture(1024),
    runeSm = runeTexture(256);
  runeTex.wrapS = runeTex.wrapT = THREE.RepeatWrapping;
  const glow = inst(new THREE.PlaneGeometry(1, 1), additive(glowTex), 1000, 7);
  const flame = inst(new THREE.PlaneGeometry(1, 1).translate(0, 0.42, 0), additive(flameTex), 420, 7);
  const smoke = inst(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, map: smokeTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    420,
    6,
  );
  const cresc = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), additive(crescTex), 96, 7);
  // badan sabit HITAM (blending normal) di bawah tepi emas/biru → bayangan pekat
  const crescDark = inst(
    new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffffff, map: crescTex, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    96,
    6,
  );
  const sigil = inst(new THREE.PlaneGeometry(1, 1), additive(runeSm), 80, 6);
  const floorSigil = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), additive(runeSm), 40, 5);
  const beam = inst(new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, 0.5, 0), additive(glowTex, 0.9), 220, 6);
  // REVISI v40: benang slime biru tipis (Q) — silinder 4 sisi, aditif terang
  const thread = inst(new THREE.CylinderGeometry(1, 1, 1, 4, 1, true).translate(0, 0.5, 0), additive(null, 0.95), FIRMAN_SHADOW.thread.n + 20, 6);
  // darah: tetes (bola kecil, blending normal) + genangan di tanah
  const drop = inst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, fog: false }), 520, 6);
  const splat = inst(new THREE.CircleGeometry(1, 12).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, map: smokeTex, transparent: true, depthWrite: false, fog: false }), 260, 5);
  // cincin simpul ikatan benang di tubuh musuh
  const ring = inst(new THREE.TorusGeometry(1, 0.03, 4, 32), additive(null, 1), 90, 6);
  const link = inst(
    new THREE.TorusGeometry(0.16, 0.045, 6, 12).scale(1.5, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }),
    1600,
    5,
  );

  // ---------------- ULTIMATE (mesh tunggal, raksasa)
  const R = FIRMAN_SHADOW.ult.r;
  const domeMat = domeMaterial(runeTex);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 36, 0, TAU, 0, PI / 2), domeMat);
  dome.frustumCulled = false;
  dome.renderOrder = 4;
  root.add(dome);
  const domeMat2 = domeMaterial(runeTex);
  domeMat2.uniforms["uCol"]!.value.set(AZD);
  const dome2 = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, TAU, 0, PI / 2), domeMat2);
  dome2.frustumCulled = false;
  dome2.renderOrder = 4;
  root.add(dome2);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-PI / 2), additive(runeTex, 1));
  floor.frustumCulled = false;
  floor.renderOrder = 4;
  root.add(floor);
  const floor2 = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-PI / 2), additive(runeTex, 1));
  floor2.frustumCulled = false;
  floor2.renderOrder = 4;
  root.add(floor2);
  // dua cincin mantra biru yang mengorbit kubah (seperti bingkai jam astronomi)
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1, 0.006, 6, 160), additive(null, 1));
  halo.frustumCulled = false;
  root.add(halo);
  const halo2 = new THREE.Mesh(new THREE.TorusGeometry(1, 0.005, 6, 160), additive(null, 1));
  halo2.frustumCulled = false;
  root.add(halo2);
  // GERHANA BULAN BIRU: cakram hitam + korona biru + bingkai biru berlapis
  const eclipse = new THREE.Group();
  eclipse.frustumCulled = false;
  root.add(eclipse);
  const corona = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), additive(coronaTex, 1));
  corona.renderOrder = 3;
  corona.scale.setScalar(3.2);
  eclipse.add(corona);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.5, 64), new THREE.MeshBasicMaterial({ color: 0x02030a, transparent: true, opacity: 1, depthWrite: false, fog: false }));
  disc.renderOrder = 4;
  eclipse.add(disc);
  const rimGold = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.53, 96), additive(null, 1));
  rimGold.renderOrder = 5;
  eclipse.add(rimGold);
  const rimGold2 = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.628, 96), additive(null, 1));
  rimGold2.renderOrder = 5;
  eclipse.add(rimGold2);
  const rimRune = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.82, 96), additive(runeTex, 1));
  rimRune.renderOrder = 5;
  eclipse.add(rimRune);
  for (const m of eclipse.children) m.frustumCulled = false;
  const fireMat = fireMaterial();
  const fire = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 5), fireMat);
  fire.frustumCulled = false;
  fire.renderOrder = 8;
  root.add(fire);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), new THREE.MeshBasicMaterial({ color: WHITE, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  core.frustumCulled = false;
  core.renderOrder = 9;
  root.add(core);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1, 1, 40, 8, true).translate(0, 0.5, 0), fireMaterial());
  stem.frustumCulled = false;
  root.add(stem);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24).scale(1.6, 0.75, 1.6), fireMaterial());
  cap.frustumCulled = false;
  root.add(cap);
  const capRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 10, 96).rotateX(PI / 2), fireMaterial());
  capRing.frustumCulled = false;
  root.add(capRing);
  const shock = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 128).rotateX(-PI / 2), additive(glowTex, 1));
  shock.frustumCulled = false;
  root.add(shock);
  const shock2 = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 128).rotateX(-PI / 2), additive(null, 1));
  shock2.frustumCulled = false;
  root.add(shock2);
  const scorch = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-PI / 2), additive(runeTex, 1));
  scorch.frustumCulled = false;
  root.add(scorch);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.MeshBasicMaterial({ color: WHITE, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, fog: false }));
  flash.frustumCulled = false;
  root.add(flash);
  const big: THREE.Object3D[] = [dome, dome2, floor, floor2, halo, halo2, eclipse, fire, core, stem, cap, capRing, shock, shock2, scorch, flash];
  const hideBig = () => big.forEach((m) => (m.visible = false));
  hideBig();
  const tint = (m: THREE.Mesh, c: number, k: number) => (m.material as THREE.MeshBasicMaterial).color.set(c).multiplyScalar(Math.max(0, k));
  const fireK = (m: THREE.Mesh, t: number, k: number) => {
    const u = (m.material as THREE.ShaderMaterial).uniforms;
    u["uT"]!.value = t;
    u["uK"]!.value = k;
  };

  const cam = new THREE.Vector3(),
    camQ = new THREE.Quaternion();
  /** billboard menghadap kamera */
  const bb = (x: number, y: number, z: number, s: number, sy = s) => {
    o.position.set(x, y, z);
    o.quaternion.copy(camQ);
    o.scale.set(s, sy, 1);
  };
  /** lidah api tegak menghadap kamera (hanya berputar di sumbu Y) */
  const fl = (x: number, y: number, z: number, w: number, h: number) => {
    o.position.set(x, y, z);
    o.rotation.set(0, Math.atan2(cam.x - x, cam.z - z), 0);
    o.scale.set(w, h, 1);
  };
  /** rantai lurus dari a ke b (mata rantai berselang emas/biru bila c2 diisi) */
  const chain = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, c: number, k: number, wob = 0, t = 0, c2 = -1) => {
    const dx = bx - ax,
      dy = by - ay,
      dz = bz - az,
      L = Math.hypot(dx, dy, dz) || 1;
    const n = Math.min(60, Math.ceil(L / 0.36));
    v.set(dx / L, dy / L, dz / L);
    q.setFromUnitVectors(X1, v);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        sw = Math.sin(u * PI) * wob * Math.sin(t * 7 + i * 0.5);
      o.position.set(ax + dx * u, ay + dy * u + sw, az + dz * u);
      o.quaternion.copy(q);
      if (i & 1) o.rotateX(PI / 2);
      o.scale.setScalar(1);
      put(link, c2 >= 0 && i % 2 ? c2 : i % 5 === 0 ? AZL : c, k);
    }
  };
  /** sabit tebasan DI DEPAN arah hadap (yaw). sw = arah sapuan (±1), tilt = kemiringan diagonal. */
  const crescent = (x: number, y: number, z: number, yaw: number, r: number, tilt: number, sw: number, cEdge: number, k: number, dark = 1) => {
    o.position.set(x, y, z);
    // FIX v39: bidang sabit menonjol ke +X lokal → rotasi (yaw − 90°) membuat lengkungnya tepat di DEPAN tubuh
    o.rotation.set(0, yaw - PI / 2, 0);
    o.rotateX(tilt);
    o.scale.set(r * 2, 1, r * 2 * sw);
    if (dark > 0) put(crescDark, VOID, k * dark);
    o.scale.multiplyScalar(1.05);
    put(cresc, cEdge, k * 1.25);
  };

  function update(g: Game, t: number, camera: THREE.Camera) {
    for (const m of pools) m.count = 0;
    const S = g.firman?.shadow;
    if (!S || (!S.on && !S.atomic && !S.threads && !S.tele.length && !S.slashes.length && !S.blood.length && !S.gaze.length)) {
      hideBig();
      for (const m of pools) m.instanceMatrix.needsUpdate = true;
      return;
    }
    camera.getWorldPosition(cam);
    camera.getWorldQuaternion(camQ);
    const p = g.p,
      me = g.active === FIRMAN_HERO,
      py = p.y,
      od = S.on && S.odT > 0 ? 1 : 0;
    // ---------------- aura tubuh: kabut HITAM pekat + API BIRU di ujung jubah + sigil biru di kaki
    if (S.on && me) {
      const mk = sstep(0, FIRMAN_SHADOW.morph, S.morph);
      const nS = 10 + od * 14;
      for (let i = 0; i < nS; i++) {
        const a = t * 0.7 + i * 0.63,
          r = 0.55 + 0.25 * Math.sin(t * 1.3 + i) + od * 0.25;
        const u = (t * (0.6 + od * 0.3) + i * 0.17) % 1;
        bb(p.x + Math.cos(a) * (r + 0.25), py + 0.1 + u * (1.2 + od * 1.1), p.z + Math.sin(a) * (r + 0.25), 0.8 * (1 + od * 0.6));
        put(smoke, VOID, (0.3 + od * 0.35) * mk * Math.sin(u * PI));
      }
      // lidah api biru menjilat dari ujung jubah — makin besar & pekat saat Sovereign (T)
      const nF = 12 + od * 10;
      for (let i = 0; i < nF; i++) {
        const ph = (t * 1.6 + hash(i) * 5) % 1,
          a = (i / nF) * TAU + Math.sin(t * 0.7 + i) * 0.3;
        const rr = 0.42 + hash(i + 4) * 0.2;
        fl(p.x + Math.cos(a) * rr, py + 0.02 + ph * 0.25, p.z + Math.sin(a) * rr, (0.2 + hash(i + 2) * 0.12) * (1 - ph * 0.5) * (1 + od * 0.5), (0.45 + hash(i + 7) * 0.3) * (1 - ph * 0.4) * (1 + od * 0.9));
        put(flame, i % 4 ? AZ : AZL, mk * 0.85 * Math.sin((1 - ph) * PI * 0.9 + 0.1));
      }
      for (let i = 0; i < 14; i++) {
        const ph = (t * 0.9 + hash(i) * 7) % 1,
          a = hash(i + 3) * TAU + t * 0.4;
        bb(p.x + Math.cos(a) * (0.4 + hash(i + 9) * 0.5), py + 0.1 + ph * 2.6, p.z + Math.sin(a) * (0.4 + hash(i + 9) * 0.5), 0.14 * (1 - ph));
        put(glow, i % 3 ? AZ : AZL, mk);
      }
      o.position.set(p.x, py + 0.04, p.z);
      o.rotation.set(0, t * 0.5, 0);
      o.scale.setScalar(2.6 * mk * (1 + od * 0.5));
      put(floorSigil, AZ, 0.55);
      if (od) {
        // Sovereign: pusaran bayangan berlapis + nyala biru dingin di sekeliling tubuh
        o.position.set(p.x, py + 0.05, p.z);
        o.rotation.set(0, -t * 0.8, 0);
        o.scale.setScalar(5.2);
        put(floorSigil, AZD, 0.5);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU + t * 1.6,
            r = 1.0 + Math.sin(t * 3 + i) * 0.15;
          bb(p.x + Math.cos(a) * r, py + 0.4 + ((t * 0.8 + i / 12) % 1) * 2.2, p.z + Math.sin(a) * r, 0.55);
          put(smoke, VOID, 0.75);
          bb(p.x + Math.cos(a + 0.3) * r * 0.9, py + 0.6 + Math.sin(t * 2 + i) * 0.5, p.z + Math.sin(a + 0.3) * r * 0.9, 0.22);
          put(glow, AZL, 0.7);
        }
        bb(p.x, py + 1.1, p.z, 3.4);
        put(glow, AZD, 0.4);
      }
      // berubah wujud: pilar bayangan naik dari kaki
      if (S.morph < FIRMAN_SHADOW.morph + 0.4) {
        const k = 1 - sstep(FIRMAN_SHADOW.morph * 0.6, FIRMAN_SHADOW.morph + 0.4, S.morph);
        o.position.set(p.x, py, p.z);
        o.rotation.set(0, 0, 0);
        o.scale.set(1.3, 9 * sstep(0, 0.5, S.morph), 1.3);
        put(beam, AZ, k);
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * TAU + S.morph * 4;
          bb(p.x + Math.cos(a) * 1.4 * (1 - k * 0.5), py + 0.3 + S.morph * 2.5 + hash(i) * 0.8, p.z + Math.sin(a) * 1.4 * (1 - k * 0.5), 0.9);
          put(smoke, VOID, k * 0.9);
        }
      }
      // terbang: jejak kabut di bawah kaki
      if (S.air) {
        for (let i = 0; i < 5; i++) {
          bb(p.x + (hash(i + t) - 0.5) * 0.4, py - 0.3 - i * 0.35, p.z + (hash(i * 3 + t) - 0.5) * 0.4, 0.9 - i * 0.12);
          put(smoke, VOID, 0.55 - i * 0.09);
          bb(p.x, py - 0.2 - i * 0.35, p.z, 0.35);
          put(glow, AZ, 0.4 - i * 0.07);
        }
      }
      // Dual Gaze: kilat kedua mata BIRU saat serangan ke-4
      if (S.gazeT >= 0) {
        const k = 1 - clamp01(S.gazeT / 0.8),
          rx = Math.cos(p.yaw),
          rz = -Math.sin(p.yaw),
          hy = py + 1.62;
        const fx = Math.sin(p.yaw) * 0.18,
          fz = Math.cos(p.yaw) * 0.18;
        for (const sd of [-1, 1]) {
          bb(p.x + fx + sd * rx * 0.06, hy, p.z + fz + sd * rz * 0.06, 0.8 * k + 0.18);
          put(glow, AZL, k * 1.3);
        }
      }
    }
    // ---------------- tebasan: sabit HITAM PEKAT bertepi biru DI DEPAN tubuh
    for (const s of S.slashes) {
      const life = s.k === 3 ? 0.4 : s.k === 4 ? 0.5 : s.k === 5 ? 0.28 : s.k >= 10 ? 0.38 : 0.32,
        u = clamp01(s.t / life);
      if (u >= 1) continue;
      const k = (1 - u) * (1 - u);
      const fx = Math.sin(s.yaw),
        fz = Math.cos(s.yaw);
      if (s.k === 5) {
        // R: tusukan bayangan — garis tajam lurus ke depan (inti putih-biru, selubung hitam) + kilat di ujung
        const L = s.r * (0.5 + 0.5 * sstep(0, 0.25, u));
        v.set(fx, 0, fz);
        q.setFromUnitVectors(Y1, v);
        o.position.set(s.x + fx * 0.4, s.y, s.z + fz * 0.4);
        o.quaternion.copy(q);
        o.scale.set(0.05, L, 0.05);
        put(beam, WHITE, k * 1.4);
        o.scale.set(0.16, L * 0.95, 0.16);
        put(beam, AZ, k);
        for (let i = 0; i < 6; i++) {
          bb(s.x + fx * (0.6 + (i / 6) * L), s.y, s.z + fz * (0.6 + (i / 6) * L), 0.5, 0.35);
          put(smoke, VOID, k * 0.6);
        }
        bb(s.x + fx * (L + 0.4), s.y, s.z + fz * (L + 0.4), 1.4 * k + 0.3);
        put(glow, AZL, k * 1.2);
        continue;
      }
      if (s.k === 4) {
        // E: tebas punggung — dua sabit diagonal besar hitam berpinggir biru menyilang
        crescent(s.x + fx * 0.4, s.y, s.z + fz * 0.4, s.yaw, 2.8, 0.95, 1, AZL, k, 1.1);
        crescent(s.x + fx * 0.4, s.y + 0.05, s.z + fz * 0.4, s.yaw, 2.5, -0.7, -1, AZ, k * 0.85, 1);
        continue;
      }
      if (s.k >= 10) {
        // T: 8 jurus — sabit lebih besar, HITAM PEKAT (lapisan gelap ganda) + aura biru
        const m = s.k - 10;
        const tilts = [0.5, -0.55, 0.05, 0.9, 0, -0.9, 0.1, 1.3];
        const sw = m % 2 ? -1 : 1,
          rr = s.r * (m === 7 ? 1.05 : 0.85);
        const ax = me && u < 0.6 ? p.x : s.x,
          az = me && u < 0.6 ? p.z : s.z,
          ay = me && u < 0.6 ? py + 1.1 : s.y;
        const sweep = (u - 0.3) * 0.6 * sw;
        if (m === 4) {
          // putaran: cincin sabit penuh mengelilingi tubuh
          for (let j = 0; j < 4; j++) crescent(ax, ay - 0.2, az, s.yaw + (j * PI) / 2 + u * 3, rr * 0.75, 0.05, 1, j % 2 ? AZ : AZL, k, 1.2);
          continue;
        }
        crescent(ax + fx * 0.35, ay - 0.08, az + fz * 0.35, s.yaw - sweep - 0.2 * sw, rr * 1.1, (tilts[m] ?? 0) * sw, sw, AZD, k * 0.8, 1.3);
        crescent(ax + fx * 0.5, ay, az + fz * 0.5, s.yaw - sweep, rr, (tilts[m] ?? 0) * sw, sw, AZL, k * 1.1, 1.2);
        continue;
      }
      const tilts = [0.45, -0.5, 0.12, 0];
      const sw = s.k === 1 ? -1 : 1,
        rr = s.k === 3 ? 2.4 : s.r * 0.8;
      const ax = me && u < 0.6 ? p.x : s.x,
        az = me && u < 0.6 ? p.z : s.z,
        ay = me && u < 0.6 ? py + 1.1 : s.y;
      const sweep = (u - 0.3) * 0.5 * sw;
      crescent(ax + fx * 0.35, ay - 0.08, az + fz * 0.35, s.yaw - sweep - 0.18 * sw, rr * 1.06, (tilts[s.k] ?? 0) * sw, sw, AZD, k * 0.75, 0.9);
      crescent(ax + fx * 0.5, ay, az + fz * 0.5, s.yaw - sweep, rr, (tilts[s.k] ?? 0) * sw, sw, AZ, k, 0.8);
    }
    // ---------------- gelombang energi Kitab Vanitas (ke-4) & gelombang hitam jurus T
    for (const w of S.waves) {
      const u = clamp01(w.t / 0.5),
        k = 1 - u,
        fx = Math.sin(w.yaw),
        fz = Math.cos(w.yaw),
        d = w.len * Math.min(1, u * 2.2);
      if (w.od) {
        crescent(w.x + fx * d, py + 1.0, w.z + fz * d, w.yaw, 2.4, 0, 1, AZL, k, 1.3);
        crescent(w.x + fx * (d - 0.6), py + 1.0, w.z + fz * (d - 0.6), w.yaw, 2.6, 0, 1, AZD, k * 0.8, 1);
        continue;
      }
      for (let i = 0; i < 10; i++) {
        const dd = (i / 10) * d;
        bb(w.x + fx * dd, py + 1.05, w.z + fz * dd, 1.5 - i * 0.07);
        put(glow, i % 2 ? AZ : AZL, k * 0.9);
      }
      o.position.set(w.x + fx * d, py + 1.05, w.z + fz * d);
      o.rotation.set(0, w.yaw, t * 4);
      o.scale.set(2.6, 2.6, 1);
      put(sigil, AZL, k);
      o.rotation.set(0, w.yaw, -t * 3);
      o.scale.set(1.8, 1.8, 1);
      put(sigil, AZD, k);
    }
    // ---------------- Dual Gaze pada musuh: api biru dingin & biru pekat
    for (const m of S.gaze) {
      const e = g.enemies.find((q2) => q2.id === m.id && !q2.dead);
      if (!e) continue;
      const k = clamp01(m.t),
        h = e.kind === 2 ? 3.2 : 1.4,
        rr = e.r * 0.8 + 0.3;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + t * 0.8,
          ph = (t * 1.8 + hash(i + m.id)) % 1;
        fl(e.x + Math.cos(a) * rr, 0.05 + ph * h * 0.5, e.z + Math.sin(a) * rr, 0.35 + e.r * 0.15, (0.7 + e.r * 0.3) * (1 - ph * 0.5));
        put(flame, i % 2 ? AZD : AZ, k * 0.8 * (1 - ph));
      }
    }
    // ---------------- kedipan teleport: siluet bayangan tertinggal, garis biru tipis, letupan di titik muncul
    for (const tp of S.tele) {
      const u = clamp01(tp.t / 0.45),
        k = 1 - u;
      const dx = tp.x - tp.ox,
        dz = tp.z - tp.oz;
      // siluet asap tubuh di titik asal (memudar & menyebar)
      bb(tp.ox, tp.y + 1.0, tp.oz, 0.9 + u * 0.6, 2.1 + u * 0.4);
      put(smoke, VOID, 0.9 * k);
      for (let i = 0; i < 6; i++) {
        const a = hash(i + tp.ox) * TAU;
        bb(tp.ox + Math.cos(a) * u * 1.2, tp.y + 0.4 + hash(i + 3) * 1.6, tp.oz + Math.sin(a) * u * 1.2, 0.5);
        put(smoke, VOID, 0.6 * k);
      }
      // garis kilat biru tipis asal → tujuan (secepat kedipan)
      if (u < 0.4) {
        const L = Math.hypot(dx, dz);
        if (L > 0.3) {
          v.set(dx / L, 0, dz / L);
          q.setFromUnitVectors(Y1, v);
          o.position.set(tp.ox, tp.y + 1.0, tp.oz);
          o.quaternion.copy(q);
          o.scale.set(0.035, L, 0.035);
          put(beam, AZL, (1 - u / 0.4) * 1.2);
        }
      }
      // letupan bayangan di titik muncul
      bb(tp.x, tp.y + 1.0, tp.z, 1.6 + u * 1.4);
      put(glow, AZ, k * 0.8);
      o.position.set(tp.x, tp.y + 0.05, tp.z);
      o.rotation.set(0, t, 0);
      o.scale.setScalar(1.4 + u * 2.4);
      put(floorSigil, AZ, k * 0.7);
    }
    // ---------------- E: kedipan — tubuh lenyap jadi kabut sebelum muncul di belakang
    if (S.blink && !S.blink.done) {
      const m = S.blink;
      for (let i = 0; i < 10; i++) {
        const a = hash(i) * TAU,
          r = 0.2 + hash(i + 1) * 0.6 + m.t * 6;
        bb(m.ox + Math.cos(a) * r, py + 0.3 + hash(i + 2) * 1.6, m.oz + Math.sin(a) * r, 1.0);
        put(smoke, VOID, 0.85);
      }
    }
    // ---------------- Q: RATUSAN BENANG SLIME BIRU — melesat dari tanah & udara, menusuk & mengikat musuh
    if (S.threads) {
      const b = S.threads,
        Q = FIRMAN_SHADOW.thread,
        end = 1 - sstep(Q.rise + Q.bind - 0.5, Q.rise + Q.bind, b.t);
      const tg = b.hit ? g.enemies.filter((e) => !e.dead && b.ids.includes(e.id)).slice(0, 24) : [];
      o.position.set(b.x, 0.06, b.z);
      o.rotation.set(0, -t * 0.6, 0);
      o.scale.setScalar(Q.r * 2 * (0.4 + 0.6 * sstep(0, Q.rise, b.t)));
      put(floorSigil, AZ, 0.7 * end);
      const N = Q.n;
      for (let i = 0; i < N; i++) {
        // pangkal: lingkaran di tanah, sebagian dari udara di atas (menghujam miring)
        const a = hash(i * 1.7) * TAU,
          rr = Q.r * (0.7 + hash(i + 11) * 0.5),
          air = i % 4 === 0;
        const sx = b.x + Math.cos(a) * rr,
          sz = b.z + Math.sin(a) * rr,
          sy = air ? 6 + hash(i + 5) * 6 : 0.05;
        // ujung: tubuh musuh (tertusuk) atau titik acak dalam lingkaran (bila tak ada musuh)
        const e = tg.length ? tg[i % tg.length] : null;
        const ex = e ? e.x + (hash(i + 3) - 0.5) * e.r * 1.2 : b.x + Math.cos(a + 2.4) * Q.r * hash(i + 21) * 0.8,
          ez = e ? e.z + (hash(i + 4) - 0.5) * e.r * 1.2 : b.z + Math.sin(a + 2.4) * Q.r * hash(i + 21) * 0.8,
          ey = e ? (e.kind === 2 ? 1.2 : 0.4) + hash(i + 6) * (e.kind === 2 ? 3 : 1.2) : 0.2 + hash(i + 6) * 1.2;
        // melesat bertahap (stagger) — tiap benang memanjang dari pangkal ke ujung
        const st = hash(i + 9) * 0.25,
          grow = sstep(st, st + Q.rise * 0.7, b.t);
        if (grow <= 0.01) continue;
        const dx = ex - sx,
          dy = ey - sy,
          dz = ez - sz,
          L = Math.hypot(dx, dy, dz) || 1;
        v.set(dx / L, dy / L, dz / L);
        q.setFromUnitVectors(Y1, v);
        // getar halus benang yang tegang
        const wob = b.hit ? Math.sin(t * 30 + i) * 0.01 : 0;
        o.position.set(sx, sy + wob, sz);
        o.quaternion.copy(q);
        o.scale.set(0.012 + hash(i + 2) * 0.01, L * grow, 0.012 + hash(i + 2) * 0.01);
        put(thread, i % 7 === 0 ? AZL : AZ, end * (0.75 + 0.25 * Math.sin(t * 9 + i)));
        // titik tusuk berkilau
        if (grow >= 0.99 && i % 3 === 0) {
          bb(ex, ey, ez, 0.22);
          put(glow, AZL, end);
        }
      }
      // simpul ikatan bercahaya pada tiap musuh
      for (const e of tg) {
        for (let j = 0; j < 3; j++) {
          o.position.set(e.x, (e.kind === 2 ? 1.2 : 0.4) + j * (e.kind === 2 ? 1.1 : 0.45), e.z);
          o.rotation.set(PI / 2 + Math.sin(t * 2 + j) * 0.2, 0, t * (j % 2 ? 1 : -1));
          o.scale.setScalar(e.r * 1.1 + 0.3);
          put(ring, AZ, end * 0.9);
        }
      }
    }
    // ---------------- cipratan DARAH (tetes balistik + genangan di tanah)
    for (const bl of S.blood) {
      const tt = bl.t;
      const n = Math.min(24, bl.n);
      for (let i = 0; i < n; i++) {
        const a = bl.yaw + (hash(i + bl.x) - 0.5) * 2.2,
          sp = (bl.big ? 5 : 3.2) * (0.4 + hash(i + 2) * 0.8),
          vy = 1.5 + hash(i + 7) * (bl.big ? 4.5 : 3);
        const y = bl.y + vy * tt - 4.9 * tt * tt;
        const k = 1 - clamp01(tt / 1.0);
        if (y > 0.03) {
          o.position.set(bl.x + Math.sin(a) * sp * tt, y, bl.z + Math.cos(a) * sp * tt);
          o.rotation.set(0, 0, 0);
          o.scale.setScalar((bl.big ? 0.09 : 0.065) * (0.6 + hash(i + 5) * 0.8));
          put(drop, i % 3 ? BLOOD : BLOODD, k);
        } else if (i % 2 === 0) {
          // genangan kecil di tanah
          const land = (vy + Math.sqrt(vy * vy + 2 * 4.9 * 2 * bl.y)) / 9.8;
          o.position.set(bl.x + Math.sin(a) * sp * land, 0.04, bl.z + Math.cos(a) * sp * land);
          o.rotation.set(0, hash(i) * TAU, 0);
          o.scale.setScalar((bl.big ? 0.4 : 0.26) * (0.6 + hash(i + 8) * 0.8));
          put(splat, BLOODD, k);
        }
      }
      // semburan awal (kabut darah pekat)
      if (tt < 0.18) {
        bb(bl.x + Math.sin(bl.yaw) * 0.3, bl.y, bl.z + Math.cos(bl.yaw) * 0.3, bl.big ? 1.4 : 0.8);
        put(smoke, BLOODD, 0.8 * (1 - tt / 0.18));
      }
    }
    // ---------------- F: I Am... Obsidian Blue Atomic
    const A = S.atomic;
    if (!A) hideBig();
    else {
      const Q = FIRMAN_SHADOW.ult,
        at = A.t,
        gy = 0.15;
      const cx = A.x,
        cz = A.z;
      const open = sstep(0, 1.2, at),
        rise = sstep(0.6, 2.4, at);
      const pre = at < Q.dome;
      const fadeOut = pre ? 1 : 1 - sstep(Q.dome + 0.1, Q.dome + 0.8, at);
      // --- gerhana bulan biru: muncul di langit di balik kota (searah pandangan kamera)
      const ek = sstep(0.2, 1.6, at) * (1 - sstep(Q.dome + Q.blast * 0.6, Q.dome + Q.blast + Q.tail, at));
      eclipse.visible = ek > 0.01;
      if (eclipse.visible) {
        let dx = cx - cam.x,
          dz = cz - cam.z;
        const dl = Math.hypot(dx, dz) || 1;
        dx /= dl;
        dz /= dl;
        const ES = 150 + 40 * sstep(0, Q.dome, at);
        eclipse.position.set(cx + dx * R * 0.9, 210 + 25 * sstep(0, Q.dome, at), cz + dz * R * 0.9);
        eclipse.lookAt(cam);
        eclipse.scale.setScalar(ES);
        const burst = pre ? 0 : 1 - sstep(0, 1.2, at - Q.dome);
        tint(corona, AZ, ek * (0.9 + 0.3 * Math.sin(t * 2) + burst * 1.5));
        corona.rotation.z = t * 0.05;
        (disc.material as THREE.MeshBasicMaterial).opacity = ek;
        tint(rimGold, AZL, ek * 1.3);
        tint(rimGold2, AZ, ek * 0.9);
        tint(rimRune, AZL, ek * 0.7);
        rimRune.rotation.z = -t * 0.12;
      }
      floor.visible = floor2.visible = dome.visible = dome2.visible = halo.visible = halo2.visible = fadeOut > 0.01;
      floor.position.set(cx, gy, cz);
      floor.scale.setScalar(R * open);
      floor.rotation.y = at * 0.12;
      tint(floor, AZ, 0.9 * fadeOut);
      floor2.position.set(cx, gy + 0.05, cz);
      floor2.scale.setScalar(R * 0.55 * open);
      floor2.rotation.y = -at * 0.25;
      tint(floor2, AZD, 0.9 * fadeOut);
      const squeeze = pre ? 1 - 0.06 * sstep(Q.dome * 0.72, Q.dome, at) : 1 - 0.1 * sstep(Q.dome, Q.dome + 0.3, at);
      dome.position.set(cx, gy, cz);
      dome.scale.set(R * squeeze, R * 0.82 * rise * squeeze, R * squeeze);
      domeMat.uniforms["uT"]!.value = t;
      const throb = pre ? 0.75 + 0.25 * Math.sin(at * (6 + at * 5)) : 1;
      domeMat.uniforms["uK"]!.value = rise * throb * fadeOut;
      domeMat.uniforms["uHot"]!.value = pre ? sstep(Q.dome * 0.7, Q.dome, at) * 0.6 : 1;
      // kubah dalam biru tua (lebih kecil, berputar balik) → kedalaman berlapis
      dome2.position.set(cx, gy, cz);
      dome2.scale.set(R * 0.62 * squeeze, R * 0.55 * rise * squeeze, R * 0.62 * squeeze);
      dome2.rotation.y = -at * 0.2;
      domeMat2.uniforms["uT"]!.value = t * 1.3;
      domeMat2.uniforms["uK"]!.value = rise * 0.8 * fadeOut;
      domeMat2.uniforms["uHot"]!.value = pre ? sstep(Q.dome * 0.76, Q.dome, at) * 0.5 : 1;
      halo.position.set(cx, gy + R * 0.35 * rise, cz);
      halo.rotation.set(PI / 2 + Math.sin(at * 0.7) * 0.3, at * 0.5, 0);
      halo.scale.setScalar(R * 0.95 * rise);
      tint(halo, AZL, 1.2 * fadeOut);
      halo2.position.set(cx, gy + R * 0.45 * rise, cz);
      halo2.rotation.set(0.4, -at * 0.4, Math.cos(at * 0.6) * 0.4 + PI / 2);
      halo2.scale.setScalar(R * 0.78 * rise);
      tint(halo2, AZL, 1.0 * fadeOut);
      if (pre) {
        // pilar cahaya biru di tepi barier + AURA HITAM pekat bergulung + inti energi di atas Firman
        const nP = 28;
        for (let i = 0; i < nP; i++) {
          const a = (i / nP) * TAU + at * 0.2;
          o.position.set(cx + Math.cos(a) * R * 0.98, gy, cz + Math.sin(a) * R * 0.98);
          o.rotation.set(0, 0, 0);
          o.scale.set(2.5, 120 * rise, 2.5);
          put(beam, i % 2 ? AZ : AZD, 0.8 * rise);
        }
        const cK = sstep(1, Q.dome, at);
        bb(cx, A.y + 6 + cK * 30, cz, 4 + cK * 26);
        put(glow, WHITE, 0.6 + cK);
        bb(cx, A.y + 6 + cK * 30, cz, 10 + cK * 60);
        put(glow, AZ, 0.5 + cK * 0.5);
        bb(cx, A.y + 6 + cK * 30, cz, 6 + cK * 40);
        put(glow, AZD, 0.35 + cK * 0.4);
        // berkas cahaya dari gerhana turun ke inti
        if (eclipse.visible) chain(eclipse.position.x, eclipse.position.y - 40, eclipse.position.z, cx, A.y + 8 + cK * 30, cz, AZL, ek * 0.5 * cK, 0, t, AZD);
        // aura HITAM menyeramkan: gumpalan asap gelap raksasa bergulung di sepanjang dinding barier & di sekitar Firman
        for (let i = 0; i < 90; i++) {
          const a = hash(i + 50) * TAU + at * 0.15 * (i % 2 ? 1 : -1),
            ph = (at * 0.35 + hash(i + 51)) % 1,
            rr = R * (0.55 + hash(i + 52) * 0.45);
          bb(cx + Math.cos(a) * rr, gy + ph * R * 0.5 * rise, cz + Math.sin(a) * rr, 30 + hash(i + 53) * 40);
          put(smoke, VOID, 0.55 * rise * Math.sin(ph * PI));
        }
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * TAU + at * 1.2,
            rr = 2 + Math.sin(at * 3 + i) * 0.6;
          bb(cx + Math.cos(a) * rr, A.y + 0.5 + ((at * 0.9 + i / 18) % 1) * 4, cz + Math.sin(a) * rr, 1.6);
          put(smoke, VOID, 0.85 * rise);
        }
        // partikel tersedot ke inti dari seluruh kota
        for (let i = 0; i < 100; i++) {
          const a = hash(i) * TAU,
            ph = (at * 0.5 + hash(i + 4)) % 1,
            r = R * (1 - ph) * hash(i + 8);
          bb(cx + Math.cos(a) * r, A.y + 6 + cK * 30 + (1 - ph) * hash(i + 2) * 60, cz + Math.sin(a) * r, 2.2);
          put(glow, i % 3 ? AZ : AZL, ph * rise);
        }
        fire.visible = core.visible = stem.visible = cap.visible = capRing.visible = shock.visible = shock2.visible = scorch.visible = flash.visible = false;
      } else {
        // setelah barier: ledakan NUKLIR biru berlapis
        const bt = at - Q.dome,
          bk = 1 - sstep(Q.blast - 0.6, Q.blast + Q.tail, bt);
        fire.visible = core.visible = shock.visible = shock2.visible = scorch.visible = flash.visible = true;
        const fr = R * (0.15 + 0.85 * sstep(0, 0.9, bt));
        fire.position.set(cx, gy + fr * 0.25 + bt * 18, cz);
        fire.scale.set(fr, fr * 0.8, fr);
        fireMat.uniforms["uT"]!.value = t;
        fireMat.uniforms["uK"]!.value = bk;
        // inti putih panas berdenyut
        core.position.copy(fire.position);
        core.scale.setScalar(fr * (0.38 + 0.05 * Math.sin(t * 20)));
        (core.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - sstep(0.4, 2.2, bt));
        const sh = Math.max(0, sstep(0.6, 2.4, bt));
        stem.position.set(cx, gy, cz);
        stem.scale.set(R * 0.18, (60 + 200 * sh) * Math.max(0.01, sh), R * 0.18);
        fireK(stem, t, sh * bk);
        stem.visible = sh > 0.01;
        cap.position.set(cx, gy + 60 + 200 * sh, cz);
        cap.scale.setScalar(R * 0.55 * Math.max(0.01, sh));
        fireK(cap, t, sh * bk);
        cap.visible = sh > 0.01;
        capRing.position.set(cx, gy + 40 + 150 * sh, cz);
        capRing.scale.setScalar(R * (0.3 + 0.5 * sh));
        fireK(capRing, t, sh * bk * 0.8);
        capRing.visible = sh > 0.01;
        const sr = R * (0.3 + 2.4 * sstep(0, 2.2, bt));
        shock.position.set(cx, gy + 0.3, cz);
        shock.scale.setScalar(sr);
        tint(shock, AZL, 1.4 * (1 - sstep(0.6, 2.6, bt)));
        // cincin kejut biru tua kedua, sedikit tertinggal
        const sr2 = R * (0.2 + 1.8 * sstep(0.15, 2.4, bt));
        shock2.position.set(cx, gy + 0.5, cz);
        shock2.scale.setScalar(sr2);
        tint(shock2, AZ, 1.2 * (1 - sstep(0.8, 2.8, bt)));
        // bekas mantra terbakar di tanah
        scorch.position.set(cx, gy + 0.02, cz);
        scorch.rotation.y = at * 0.1;
        scorch.scale.setScalar(R * 0.7);
        tint(scorch, AZ, 0.6 * bk);
        // kilat putih menyelimuti kamera sesaat
        flash.position.copy(cam);
        flash.scale.setScalar(20);
        (flash.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - sstep(0, 0.45, bt));
        // puing cahaya, percikan biru & sambaran ke atas
        for (let i = 0; i < 80; i++) {
          const a = hash(i) * TAU,
            sp = 0.4 + hash(i + 3) * 0.6,
            d = fr * (0.6 + sp * 1.2 * sstep(0, 1.5, bt));
          bb(cx + Math.cos(a) * d, gy + hash(i + 6) * fr * 1.2 + bt * 10, cz + Math.sin(a) * d, 6 + hash(i + 1) * 10);
          put(glow, i % 4 ? AZ : WHITE, bk * 0.9);
        }
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * TAU;
          o.position.set(cx + Math.cos(a) * fr * 0.5, gy, cz + Math.sin(a) * fr * 0.5);
          o.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
          o.scale.set(3, 260 * sstep(0, 0.6, bt), 3);
          put(beam, i % 3 ? AZL : AZ, bk * (1 - sstep(0.4, 1.6, bt)));
        }
      }
    }
    for (const m of pools) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  return { root, update };
}