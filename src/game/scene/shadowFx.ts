// REVISI v38 — EFEK WUJUD BAYANGAN FIRMAN "SHADOW OF VANITAS" (Cid Kagenou × Vanitas)
//  Semua efek dibaca murni dari g.firman.shadow; pool instanced & dibatasi (AGENTS.md: VFX pooled/bounded).
//  · Aura biru-hitam pekat di sekitar tubuh & lingkar sigil grimoire di belakang punggung.
//  · Shadow-Curse Blade: sabit bayangan hitam bertepi biru; tusukan ke-4 = gelombang sihir biru + tanda Azure Malnomen.
//  · E Malnomen Slash: sayatan lurus + jejak rantai biru yang berdenyut lalu meledak.
//  · R Chains of the Blue Moon: puluhan rantai spektral dari lingkaran sihir ke tiap musuh.
//  · T Phantom Slime Mirage: kabut biru gelap → muncul di belakang target, tebasan silang.
//  · F Azure Mist: kabut biru melingkar + hujan jarum sihir dari langit.
//  · Q I Am... Azure Atomic: lingkaran mantra & KUBAH RUNIK SELUAS KOTA URUK (5 dtk), kurungan menyusut,
//    lalu LEDAKAN ATOM BIRU (3 dtk): kilat putih-biru, bola api biru, jamur, gelombang kejut sejauh cakrawala.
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
  WHITE = 0xeaf4ff;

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
        float a = fr * 0.85 + rune * 0.55 + band * 0.45 + hex * 0.22 * pulse;
        vec3 col = mix(uCol, vec3(0.85, 0.94, 1.0), clamp(rune * 0.6 + fr * 0.3 + uHot, 0.0, 1.0));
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
    q = new THREE.Quaternion();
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
    runeTex = runeTexture(1024),
    runeSm = runeTexture(256);
  runeTex.wrapS = runeTex.wrapT = THREE.RepeatWrapping;
  const glow = inst(new THREE.PlaneGeometry(1, 1), additive(glowTex), 900, 7);
  const smoke = inst(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, map: smokeTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    220,
    6,
  );
  const cresc = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), additive(crescTex), 40, 7);
  // badan sabit HITAM (blending normal) di bawah tepi biru → "aura biru-hitam pekat"
  const crescDark = inst(
    new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffffff, map: crescTex, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    40,
    6,
  );
  const sigil = inst(new THREE.PlaneGeometry(1, 1), additive(runeSm), 80, 6);
  const floorSigil = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), additive(runeSm), 30, 5);
  const beam = inst(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, 0.5, 0), additive(glowTex, 0.9), 160, 6);
  const link = inst(
    new THREE.TorusGeometry(0.16, 0.045, 6, 12).scale(1.5, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }),
    1400,
    5,
  );
  const shard = inst(new THREE.OctahedronGeometry(0.5, 0).scale(0.25, 1.6, 0.25), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 140, 6);

  // ---------------- kubah Azure Atomic (mesh tunggal, raksasa)
  const R = FIRMAN_SHADOW.q.r;
  const domeMat = domeMaterial(runeTex);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32, 0, TAU, 0, PI / 2), domeMat);
  dome.frustumCulled = false;
  dome.renderOrder = 4;
  root.add(dome);
  const floorMat = additive(runeTex, 1);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-PI / 2), floorMat);
  floor.frustumCulled = false;
  floor.renderOrder = 4;
  root.add(floor);
  const floor2 = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-PI / 2), additive(runeTex, 1));
  floor2.frustumCulled = false;
  floor2.renderOrder = 4;
  root.add(floor2);
  // cincin mantra vertikal yang mengorbit kubah
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 128), additive(runeTex, 1));
  halo.frustumCulled = false;
  root.add(halo);
  const fireMat = fireMaterial();
  const fire = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 5), fireMat);
  fire.frustumCulled = false;
  fire.renderOrder = 8;
  root.add(fire);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1, 1, 40, 8, true).translate(0, 0.5, 0), fireMaterial());
  stem.frustumCulled = false;
  root.add(stem);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24).scale(1.6, 0.75, 1.6), fireMaterial());
  cap.frustumCulled = false;
  root.add(cap);
  const shock = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 128).rotateX(-PI / 2), additive(glowTex, 1));
  shock.frustumCulled = false;
  root.add(shock);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.MeshBasicMaterial({ color: WHITE, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, fog: false }));
  flash.frustumCulled = false;
  root.add(flash);
  const big = [dome, floor, floor2, halo, fire, stem, cap, shock, flash];
  const hideBig = () => big.forEach((m) => (m.visible = false));
  hideBig();

  const cam = new THREE.Vector3(),
    camQ = new THREE.Quaternion();
  /** billboard menghadap kamera */
  const bb = (x: number, y: number, z: number, s: number, sy = s) => {
    o.position.set(x, y, z);
    o.quaternion.copy(camQ);
    o.scale.set(s, sy, 1);
  };
  /** rantai lurus dari a ke b */
  const chain = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, c: number, k: number, wob = 0, t = 0) => {
    const dx = bx - ax,
      dy = by - ay,
      dz = bz - az,
      L = Math.hypot(dx, dy, dz) || 1;
    const n = Math.min(60, Math.ceil(L / 0.36));
    v.set(dx / L, dy / L, dz / L);
    q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), v);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        sw = Math.sin(u * PI) * wob * Math.sin(t * 7 + i * 0.5);
      o.position.set(ax + dx * u, ay + dy * u + sw, az + dz * u);
      o.quaternion.copy(q);
      if (i & 1) o.rotateX(PI / 2);
      o.scale.setScalar(1);
      put(link, i % 5 === 0 ? AZL : c, k);
    }
  };

  function update(g: Game, t: number, camera: THREE.Camera) {
    for (const m of pools) m.count = 0;
    const S = g.firman?.shadow;
    if (!S || (!S.on && !S.atomic && !S.trails.length && !S.slashes.length && !S.needles.length)) {
      hideBig();
      for (const m of pools) m.instanceMatrix.needsUpdate = true;
      return;
    }
    camera.getWorldPosition(cam);
    camera.getWorldQuaternion(camQ);
    const p = g.p,
      me = g.active === FIRMAN_HERO,
      py = p.y;
    // ---------------- aura tubuh: kabut biru-hitam pekat + percikan biru naik
    if (S.on && me) {
      const mk = sstep(0, FIRMAN_SHADOW.morph, S.morph);
      const mist = S.mistT > 0 ? 1.6 : 1;
      for (let i = 0; i < 10; i++) {
        const a = t * 0.7 + i * 0.63,
          r = 0.55 + 0.25 * Math.sin(t * 1.3 + i);
        const u = (t * 0.6 + i * 0.17) % 1;
        bb(p.x + Math.cos(a) * (r + 0.25), py + 0.1 + u * 1.2, p.z + Math.sin(a) * (r + 0.25), 0.8 * mist);
        put(smoke, VOID, 0.32 * mk * Math.sin(u * PI));
      }
      for (let i = 0; i < 16; i++) {
        const ph = (t * 0.9 + hash(i) * 7) % 1,
          a = hash(i + 3) * TAU + t * 0.4;
        bb(p.x + Math.cos(a) * (0.4 + hash(i + 9) * 0.5), py + 0.1 + ph * 2.6, p.z + Math.sin(a) * (0.4 + hash(i + 9) * 0.5), 0.16 * (1 - ph));
        put(glow, i % 3 ? AZ : AZL, mk);
      }
      // sigil grimoire di belakang punggung (berputar pelan) + lingkaran di kaki
      o.position.set(p.x, py + 0.04, p.z);
      o.rotation.set(0, t * 0.5, 0);
      o.scale.setScalar(2.6 * mk * mist);
      put(floorSigil, AZ, 0.55);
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
      // Azure Mist: kabut biru melingkar luas
      if (S.mistT > 0) {
        const k = Math.min(1, S.mistT);
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * TAU + t * 0.9,
            r = 2.4 + Math.sin(t * 2 + i) * 0.4;
          bb(p.x + Math.cos(a) * r, py + 0.5 + Math.sin(t + i) * 0.3, p.z + Math.sin(a) * r, 1.6);
          put(glow, AZD, 0.35 * k);
        }
      }
    }
    // ---------------- tebasan bayangan
    for (const s of S.slashes) {
      const life = s.k === 3 ? 0.4 : 0.32,
        u = clamp01(s.t / life);
      if (u >= 1) continue;
      const k = (1 - u) * (1 - u),
        big = s.k === 5 ? 1 : 0;
      const r = s.k === 5 ? Math.max(3, s.r * 0.55) : s.k === 3 ? s.r * 0.35 : s.k === 4 ? s.r : s.r * 0.95;
      const tilts = [0.35, -0.4, 0.15, 0, 0.9, 0];
      const sw = s.k === 1 ? -1 : 1;
      for (let layer = 0; layer < (s.k === 4 ? 2 : 1); layer++) {
        o.position.set(s.x + Math.sin(s.yaw) * (big ? 0 : 0.6), s.y - 0.1 + layer * 0.15, s.z + Math.cos(s.yaw) * (big ? 0 : 0.6));
        o.rotation.set(0, s.yaw + PI / 2 + (layer ? PI / 2 : 0) + u * 0.6 * sw, 0);
        o.rotateZ((tilts[s.k] ?? 0) * sw + (layer ? -0.8 : 0));
        o.scale.set(r * 2 * sw, 1, big ? 2.6 : r * 2);
        put(crescDark, VOID, k);
        o.scale.multiplyScalar(1.04);
        put(cresc, s.k >= 3 ? AZL : AZ, k * 1.25);
      }
    }
    // gelombang sihir tusukan ke-4
    for (const w of S.waves) {
      const u = clamp01(w.t / 0.5),
        k = 1 - u;
      const fx = Math.sin(w.yaw),
        fz = Math.cos(w.yaw);
      const n = 10;
      for (let i = 0; i < n; i++) {
        const d = (i / n) * w.len * Math.min(1, u * 2.4);
        bb(p.x * 0 + w.x + fx * d, py + 1.05, w.z + fz * d, 1.6 - i * 0.08);
        put(glow, i % 2 ? AZ : AZL, k);
      }
      o.position.set(w.x + fx * w.len * Math.min(1, u * 2.4), py + 1.05, w.z + fz * w.len * Math.min(1, u * 2.4));
      o.rotation.set(0, w.yaw, 0);
      o.scale.set(2.2, 2.2, 1);
      put(sigil, AZL, k);
    }
    // ---------------- tanda Azure Malnomen di atas kepala musuh
    for (const m of S.marks) {
      const e = g.enemies.find((q2) => q2.id === m.id && !q2.dead);
      if (!e) continue;
      const k = clamp01(m.t);
      o.position.set(e.x, 0.05, e.z);
      o.rotation.set(0, t * 1.4, 0);
      o.scale.setScalar(e.r * 2.6 + 1);
      put(floorSigil, AZ, 0.8 * k);
      bb(e.x, (e.kind === 2 ? 5.5 : 2.6) + Math.sin(t * 3) * 0.1, e.z, 0.9);
      put(sigil, AZL, k);
    }
    // ---------------- E: jejak rantai yang meledak
    const E = FIRMAN_SHADOW.e;
    for (const tr of S.trails) {
      const pre = tr.t < E.delay;
      const k = pre ? 0.6 + 0.4 * Math.sin(tr.t * 18) : 1 - clamp01((tr.t - E.delay) / 0.7);
      chain(tr.x1, py + 0.25, tr.z1, tr.x2, py + 0.25, tr.z2, AZD, k, 0.08, t);
      if (!pre) {
        const u = clamp01((tr.t - E.delay) / 0.7);
        for (let i = 0; i <= 8; i++) {
          const x = tr.x1 + ((tr.x2 - tr.x1) * i) / 8,
            z = tr.z1 + ((tr.z2 - tr.z1) * i) / 8;
          bb(x, py + 0.6 + u * 2, z, 2.4 + u * 3);
          put(glow, i % 2 ? AZ : WHITE, (1 - u) * 1.2);
          o.position.set(x, py, z);
          o.rotation.set(0, 0, 0);
          o.scale.set(0.5 * (1 - u), 6 * u + 1, 0.5 * (1 - u));
          put(beam, AZL, 1 - u);
        }
      }
    }
    // ---------------- R: Chains of the Blue Moon
    if (S.binds) {
      const b = S.binds,
        k = Math.min(1, b.t * 4) * (1 - sstep(b.dur - 0.4, b.dur, b.t));
      o.position.set(b.x, 0.06, b.z);
      o.rotation.set(0, -t * 0.6, 0);
      o.scale.setScalar(FIRMAN_SHADOW.r.range * 2 * Math.min(1, b.t * 3));
      put(floorSigil, AZ, 0.65 * k);
      let n = 0;
      for (const e of g.enemies) {
        if (e.dead || !b.ids.includes(e.id) || n > 40) continue;
        n++;
        const per = e.kind === 2 ? 4 : 1;
        for (let j = 0; j < per; j++) {
          const a = hash(e.id * 7 + j) * TAU,
            rr = 3 + hash(e.id + j) * 4;
          const sx = e.x + Math.cos(a) * rr,
            sz = e.z + Math.sin(a) * rr;
          const grow = Math.min(1, b.t * 3.5);
          const ey = (e.kind === 2 ? 2.2 : 1) + hash(j) * 0.6;
          chain(sx, 0.1, sz, sx + (e.x - sx) * grow, 0.1 + ey * grow, sz + (e.z - sz) * grow, AZD, k, 0.05, t);
          o.position.set(sx, 0.08, sz);
          o.rotation.set(0, t, 0);
          o.scale.setScalar(1.6);
          put(floorSigil, AZ, k * 0.8);
        }
        bb(e.x, 1.2, e.z, e.r * 2.2 + 1.4);
        put(glow, AZ, 0.45 * k);
      }
    }
    // ---------------- T: Phantom Slime Mirage
    if (S.mirage) {
      const m = S.mirage,
        T = FIRMAN_SHADOW.t;
      const k = m.t < T.mist ? 1 : 1 - clamp01((m.t - T.mist) / 0.35);
      for (let i = 0; i < 16; i++) {
        const a = hash(i) * TAU,
          r = 0.3 + hash(i + 1) * 1.2 + m.t * 2;
        const cx = m.t < T.mist ? m.ox : p.x,
          cz = m.t < T.mist ? m.oz : p.z;
        bb(cx + Math.cos(a) * r, py + 0.3 + hash(i + 2) * 1.8, cz + Math.sin(a) * r, 1.5);
        put(smoke, VOID, 0.8 * k);
        bb(cx + Math.cos(a) * r * 0.8, py + 0.5 + hash(i + 5) * 1.5, cz + Math.sin(a) * r * 0.8, 0.45);
        put(glow, AZ, 0.6 * k);
      }
    }
    // ---------------- F: jarum sihir dari langit
    for (const nd of S.needles) {
      if (nd.t < 0) continue;
      const u = clamp01(nd.t / 0.35);
      if (!nd.hit || nd.t < 0.5) {
        o.position.set(nd.x, 14 * (1 - u) + 0.6, nd.z);
        o.rotation.set(0, nd.x, 0);
        o.scale.set(1, 1.4, 1);
        put(shard, AZL, 1);
        bb(nd.x, 14 * (1 - u) + 1.2, nd.z, 0.5, 2.6);
        put(glow, AZ, 0.8);
      }
      if (nd.hit) {
        const w = clamp01((nd.t - 0.35) / 0.55);
        o.position.set(nd.x, 0.06, nd.z);
        o.rotation.set(0, 0, 0);
        o.scale.setScalar(FIRMAN_SHADOW.f.needleR * 2 * (0.5 + w));
        put(floorSigil, AZL, 1 - w);
      }
    }
    // ---------------- Q: I Am... Azure Atomic
    const A = S.atomic;
    if (!A) hideBig();
    else {
      const Q = FIRMAN_SHADOW.q,
        at = A.t,
        gy = 0.15;
      const cx = A.x,
        cz = A.z;
      // 0–5 dtk: lingkaran mantra menyebar dari kaki, kubah naik menutup kota, kurungan berdenyut makin cepat
      const open = sstep(0, 1.2, at),
        rise = sstep(0.6, 2.4, at);
      const pre = at < Q.dome;
      const fadeOut = pre ? 1 : 1 - sstep(Q.dome + 0.1, Q.dome + 0.8, at);
      floor.visible = floor2.visible = dome.visible = fadeOut > 0.01;
      halo.visible = false;
      floor.position.set(cx, gy, cz);
      floor.scale.setScalar(R * open);
      floor.rotation.y = at * 0.12;
      (floor.material as THREE.MeshBasicMaterial).color.set(AZ).multiplyScalar(0.9 * fadeOut);
      floor2.position.set(cx, gy + 0.05, cz);
      floor2.scale.setScalar(R * 0.55 * open);
      floor2.rotation.y = -at * 0.25;
      (floor2.material as THREE.MeshBasicMaterial).color.set(AZL).multiplyScalar(0.7 * fadeOut);
      const squeeze = pre ? 1 - 0.06 * sstep(3.6, Q.dome, at) : 1 - 0.1 * sstep(Q.dome, Q.dome + 0.3, at);
      dome.position.set(cx, gy, cz);
      dome.scale.set(R * squeeze, R * 0.82 * rise * squeeze, R * squeeze);
      domeMat.uniforms["uT"]!.value = t;
      const throb = pre ? 0.75 + 0.25 * Math.sin(at * (6 + at * 5)) : 1;
      domeMat.uniforms["uK"]!.value = rise * throb * fadeOut;
      domeMat.uniforms["uHot"]!.value = pre ? sstep(3.5, Q.dome, at) * 0.6 : 1;
      halo.position.set(cx, gy + R * 0.42 * rise, cz);
      halo.rotation.set(PI / 2 + Math.sin(at * 0.7) * 0.25, at * 0.5, 0);
      halo.scale.setScalar(R * 0.92 * rise);
      (halo.material as THREE.MeshBasicMaterial).color.set(AZL).multiplyScalar(0.8 * fadeOut);
      if (pre) {
        // pilar cahaya runik di tepi kubah + inti energi terkumpul di atas Firman
        const nP = 24;
        for (let i = 0; i < nP; i++) {
          const a = (i / nP) * TAU + at * 0.2;
          o.position.set(cx + Math.cos(a) * R * 0.98, gy, cz + Math.sin(a) * R * 0.98);
          o.rotation.set(0, 0, 0);
          o.scale.set(2.5, 120 * rise, 2.5);
          put(beam, AZ, 0.7 * rise);
        }
        const core = sstep(1, Q.dome, at);
        bb(cx, A.y + 6 + core * 30, cz, 4 + core * 26);
        put(glow, WHITE, 0.6 + core);
        bb(cx, A.y + 6 + core * 30, cz, 10 + core * 60);
        put(glow, AZ, 0.5 + core * 0.5);
        // partikel tersedot ke inti dari seluruh kota
        for (let i = 0; i < 90; i++) {
          const a = hash(i) * TAU,
            ph = (at * 0.5 + hash(i + 4)) % 1,
            r = R * (1 - ph) * hash(i + 8);
          bb(cx + Math.cos(a) * r, A.y + 6 + core * 30 + (1 - ph) * hash(i + 2) * 60, cz + Math.sin(a) * r, 2.2);
          put(glow, i % 3 ? AZ : AZL, ph * rise);
        }
        fire.visible = stem.visible = cap.visible = shock.visible = flash.visible = false;
      } else {
        // 5–8 dtk: ledakan atom biru — kilat, bola api, jamur, gelombang kejut
        const bt = at - Q.dome,
          bk = 1 - sstep(Q.blast - 0.6, Q.blast + Q.tail, bt);
        fire.visible = stem.visible = cap.visible = shock.visible = flash.visible = true;
        const fr = R * (0.15 + 0.85 * sstep(0, 0.9, bt));
        fire.position.set(cx, gy + fr * 0.25 + bt * 18, cz);
        fire.scale.set(fr, fr * 0.8, fr);
        fireMat.uniforms["uT"]!.value = t;
        fireMat.uniforms["uK"]!.value = bk;
        const sh = Math.max(0, sstep(0.6, 2.4, bt));
        stem.position.set(cx, gy, cz);
        stem.scale.set(R * 0.18, (60 + 200 * sh) * Math.max(0.01, sh), R * 0.18);
        ((stem.material as THREE.ShaderMaterial).uniforms["uT"]!).value = t;
        ((stem.material as THREE.ShaderMaterial).uniforms["uK"]!).value = sh * bk;
        stem.visible = sh > 0.01;
        cap.position.set(cx, gy + 60 + 200 * sh, cz);
        cap.scale.setScalar(R * 0.55 * Math.max(0.01, sh));
        ((cap.material as THREE.ShaderMaterial).uniforms["uT"]!).value = t;
        ((cap.material as THREE.ShaderMaterial).uniforms["uK"]!).value = sh * bk;
        cap.visible = sh > 0.01;
        const sr = R * (0.3 + 2.4 * sstep(0, 2.2, bt));
        shock.position.set(cx, gy + 0.3, cz);
        shock.scale.setScalar(sr);
        (shock.material as THREE.MeshBasicMaterial).color.set(AZL).multiplyScalar(1.4 * (1 - sstep(0.6, 2.6, bt)));
        // kilat putih menyelimuti kamera sesaat
        flash.position.copy(cam);
        flash.scale.setScalar(20);
        (flash.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - sstep(0, 0.45, bt));
        // puing cahaya & sambaran ke atas
        for (let i = 0; i < 70; i++) {
          const a = hash(i) * TAU,
            sp = 0.4 + hash(i + 3) * 0.6,
            d = fr * (0.6 + sp * 1.2 * sstep(0, 1.5, bt));
          bb(cx + Math.cos(a) * d, gy + hash(i + 6) * fr * 1.2 + bt * 10, cz + Math.sin(a) * d, 6 + hash(i + 1) * 10);
          put(glow, i % 4 ? AZ : WHITE, bk * 0.9);
        }
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * TAU;
          o.position.set(cx + Math.cos(a) * fr * 0.5, gy, cz + Math.sin(a) * fr * 0.5);
          o.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
          o.scale.set(3, 260 * sstep(0, 0.6, bt), 3);
          put(beam, AZL, bk * (1 - sstep(0.4, 1.6, bt)));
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