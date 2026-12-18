// FILE BARU: src/game/scene/eaHD.ts
// REVISI v17 — Efek HD Ea (Gilgamesh playable):
//  · vortexMaterial(): shader pusaran angin-ruang merah-hitam (pita spiral + noise mengalir + tepi bercahaya) ala
//    Enuma Elish vs Iskandar (Fate/Zero) — tajam di HP karena dihitung per piksel, bukan tekstur canvas buram.
//  · funnelGeometry(): corong dari titik ujung Ea (z=0) melebar ke ujung (z=1) — dipakai untuk pusaran T & berkas Q.
//  · createLightningHD(): petir ALAMI — cabang fraktal (midpoint displacement), pita menghadap kamera dengan inti putih
//    + pendar merah halus, kilat menyambar lalu berkedip & memudar (bukan kotak-kotak bergetar tiap frame).
import * as THREE from "three";

const TAU = Math.PI * 2;

/** Corong terbuka sepanjang +Z (0..1): jari-jari r0 di ujung Ea → 1 di ujung pusaran. uv.x = sudut, uv.y = panjang. */
export function funnelGeometry(r0: number, pow = 0.75, segA = 64, segL = 48) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= segL; j++) {
    const z = j / segL, r = r0 + (1 - r0) * Math.pow(z, pow);
    for (let i = 0; i <= segA; i++) { const a = (i / segA) * TAU; pos.push(Math.cos(a) * r, Math.sin(a) * r, z); uv.push(i / segA, z); }
  }
  for (let j = 0; j < segL; j++) for (let i = 0; i < segA; i++) { const a = j * (segA + 1) + i, b = a + segA + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

const NOISE = /* glsl */ `
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// value noise yang BERULANG pada sumbu x (periode P) → tidak ada sambungan di keliling corong
float pnoise(vec2 p, float P){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float x0 = mod(i.x, P), x1 = mod(i.x + 1.0, P);
  float a = h21(vec2(x0, i.y)), b = h21(vec2(x1, i.y)), c = h21(vec2(x0, i.y + 1.0)), d = h21(vec2(x1, i.y + 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}`;

export interface VortexOpts { color: number; color2?: number; bands: number; twist: number; speed: number; flow?: number; rim?: number; dark?: boolean; hard?: number; opacity?: number; gain?: number }
export type VortexMat = THREE.ShaderMaterial & { uniforms: { uTime: { value: number }; uOp: { value: number }; uEnd: { value: number }; uStart: { value: number } } };
/** Shader pusaran: pita spiral (bands × twist) yang berputar (speed) + noise mengalir (flow), tepi silinder bercahaya (rim). */
export function vortexMaterial(o: VortexOpts): VortexMat {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uOp: { value: o.opacity ?? 0 }, uEnd: { value: 1 }, uStart: { value: 0 },
      uBands: { value: o.bands }, uTwist: { value: o.twist }, uSpeed: { value: o.speed }, uFlow: { value: o.flow ?? 2 },
      uRim: { value: o.rim ?? 0.6 }, uHard: { value: o.hard ?? 0.5 }, uGain: { value: o.gain ?? 1 },
      uCol: { value: new THREE.Color(o.color) }, uCol2: { value: new THREE.Color(o.color2 ?? o.color) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying float vF;
      void main(){
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * normal);
        vF = abs(dot(n, normalize(-mv.xyz)));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uOp, uEnd, uStart, uBands, uTwist, uSpeed, uFlow, uRim, uHard, uGain;
      uniform vec3 uCol, uCol2;
      varying vec2 vUv; varying float vF;
      ${NOISE}
      void main(){
        float L = vUv.y;
        if (L > uEnd || L < uStart) discard;
        float P = max(1.0, uBands) * 3.0;
        float n1 = pnoise(vec2(vUv.x * P, L * 7.0 - uTime * uFlow), P);
        float n2 = pnoise(vec2(vUv.x * P * 3.0, L * 19.0 - uTime * uFlow * 1.7), P * 3.0);
        float s = vUv.x * uBands + L * uTwist - uTime * uSpeed + n1 * 0.45;
        float stripe = sin(6.28318 * s) * 0.5 + 0.5;
        float band = smoothstep(0.5 - uHard * 0.45, 0.95, stripe * 0.72 + n2 * 0.48);
        float ends = smoothstep(uStart, uStart + 0.05, L) * (1.0 - smoothstep(uEnd - 0.12, uEnd, L));
        float rim = mix(1.0, pow(1.0 - vF, 1.3) * 1.5 + 0.12, uRim);
        float a = clamp(band * ends * rim * uOp, 0.0, 1.0);
        // garis tipis tajam di tepi pita (detail HD) + gain warna
        float edge = smoothstep(0.08, 0.0, abs(stripe - 0.62)) * 0.6;
        vec3 col = (mix(uCol2, uCol, band) * (1.0 + n2 * 0.35) + uCol * edge) * uGain;
        a = clamp(a + edge * ends * uOp * 0.5, 0.0, 1.0);
        gl_FragColor = vec4(col, a);
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    blending: o.dark ? THREE.NormalBlending : THREE.AdditiveBlending,
  });
  return m as VortexMat;
}

// ===================================================================== PETIR HD
interface Bolt { n: number; pts: Float32Array; w: number; age: number; life: number; seed: number; on: boolean; main: number }
export interface LightningHD {
  mesh: THREE.Mesh;
  /** Sambaran dari A ke B (cabang fraktal otomatis). w = lebar pita (termasuk pendar), life = lama terlihat (dtk). */
  strike(ax: number, ay: number, az: number, bx: number, by: number, bz: number, w: number, life: number, branches?: number, jag?: number): void;
  update(dt: number, cam: THREE.Camera, fade?: number): void;
  clear(): void;
}
export function createLightningHD(maxBolts = 64, glow = 0xff2412, core = 0xfff2ee): LightningHD {
  const PTS = 33, V = maxBolts * PTS * 2;
  const pos = new Float32Array(V * 3), side = new Float32Array(V * 2), alpha = new Float32Array(V);
  const idx: number[] = [];
  for (let b = 0; b < maxBolts; b++) for (let i = 0; i < PTS - 1; i++) { const a = (b * PTS + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.BufferGeometry();
  const pA = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), sA = new THREE.BufferAttribute(side, 2), aA = new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("position", pA); geo.setAttribute("aSide", sA); geo.setAttribute("aA", aA); geo.setIndex(idx);
  for (let b = 0; b < maxBolts; b++) for (let i = 0; i < PTS; i++) { const v = (b * PTS + i) * 2; side[v * 2] = side[v * 2 + 2] = i / (PTS - 1); side[v * 2 + 1] = -1; side[v * 2 + 3] = 1; }
  const mat = new THREE.ShaderMaterial({
    uniforms: { uGlow: { value: new THREE.Color(glow) }, uCore: { value: new THREE.Color(core) } },
    vertexShader: /* glsl */ `attribute vec2 aSide; attribute float aA; varying vec2 vS; varying float vA;
      void main(){ vS = aSide; vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform vec3 uGlow, uCore; varying vec2 vS; varying float vA;
      void main(){
        float d = abs(vS.y);
        float core = smoothstep(0.26, 0.04, d);
        float glow = exp(-d * d * 5.5) * 0.75;
        vec3 col = mix(uGlow * 1.25, uCore, core);
        float a = (core + glow * (1.0 - core)) * vA;
        if (a < 0.003) discard;
        gl_FragColor = vec4(col, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 12; mesh.userData["noOutline"] = true;
  const bolts: Bolt[] = Array.from({ length: maxBolts }, () => ({ n: 0, pts: new Float32Array(PTS * 3), w: 0, age: 0, life: 0, seed: 0, on: false, main: 1 }));
  let cursor = 0;
  const tmp = new Float32Array(PTS * 3);
  const take = () => { for (let k = 0; k < maxBolts; k++) { const b = bolts[(cursor + k) % maxBolts]!; if (!b.on) { cursor = (cursor + k + 1) % maxBolts; return b; } } const b = bolts[cursor]!; cursor = (cursor + 1) % maxBolts; return b; };
  /** midpoint displacement 5 tingkat → 33 titik, simpangan tegak lurus arah sambaran. */
  function build(b: Bolt, ax: number, ay: number, az: number, bx: number, by: number, bz: number, jag: number) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz) || 1;
    // dua sumbu tegak lurus
    let ux = -dz, uy = 0, uz = dx; if (Math.hypot(ux, uz) < 1e-4) { ux = 1; uz = 0; }
    const ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul;
    const vx = (dy * uz - dz * uy) / len, vy = (dz * ux - dx * uz) / len, vz = (dx * uy - dy * ux) / len;
    const P = b.pts; P[0] = ax; P[1] = ay; P[2] = az; P[(PTS - 1) * 3] = bx; P[(PTS - 1) * 3 + 1] = by; P[(PTS - 1) * 3 + 2] = bz;
    let step = PTS - 1, amp = len * jag;
    while (step > 1) {
      const h = step >> 1;
      for (let i = 0; i + step < PTS; i += step) {
        const m = i + h, r1 = (Math.random() - 0.5) * 2 * amp, r2 = (Math.random() - 0.5) * 2 * amp;
        for (let c = 0; c < 3; c++) P[m * 3 + c] = (P[i * 3 + c]! + P[(i + step) * 3 + c]!) / 2 + (c === 0 ? ux * r1 + vx * r2 : c === 1 ? uy * r1 + vy * r2 : uz * r1 + vz * r2);
      }
      step = h; amp *= 0.52;
    }
    b.n = PTS;
  }
  return {
    mesh,
    strike(ax, ay, az, bx, by, bz, w, life, branches = 2, jag = 0.16) {
      const b = take(); build(b, ax, ay, az, bx, by, bz, jag);
      b.w = w; b.age = 0; b.life = life; b.seed = Math.random() * 10; b.on = true; b.main = 1;
      tmp.set(b.pts);
      const len = Math.hypot(bx - ax, by - ay, bz - az);
      for (let k = 0; k < branches; k++) {
        const i = 6 + Math.floor(Math.random() * 16), sx = tmp[i * 3]!, sy = tmp[i * 3 + 1]!, sz = tmp[i * 3 + 2]!;
        const ex0 = tmp[(i + 4) * 3]! - sx, ey0 = tmp[(i + 4) * 3 + 1]! - sy, ez0 = tmp[(i + 4) * 3 + 2]! - sz, el = Math.hypot(ex0, ey0, ez0) || 1;
        const bl = len * (0.18 + Math.random() * 0.22);
        const ox = (Math.random() - 0.5) * 1.4, oy = (Math.random() - 0.5) * 1.4, oz = (Math.random() - 0.5) * 1.4;
        const c = take(); build(c, sx, sy, sz, sx + (ex0 / el + ox) * bl, sy + (ey0 / el + oy) * bl, sz + (ez0 / el + oz) * bl, jag * 1.2);
        c.w = w * 0.5; c.age = 0; c.life = life * 0.8; c.seed = b.seed + k; c.on = true; c.main = 0;
      }
    },
    update(dt, cam, fade = 1) {
      const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
      for (let bi = 0; bi < maxBolts; bi++) {
        const b = bolts[bi]!, base = bi * PTS * 2;
        if (b.on) { b.age += dt; if (b.age >= b.life) b.on = false; }
        if (!b.on) { for (let i = 0; i < PTS * 2; i++) alpha[base + i] = 0; continue; }
        const k = b.age / b.life;
        // kilat: menyala penuh → berkedip 1-2 kali (re-strike) → padam
        const strobe = k < 0.18 ? 1 : 0.35 + 0.65 * Math.max(0, Math.sin(b.seed * 7 + k * 26)) ** 2;
        const A = Math.max(0, (1 - k * k)) * strobe * fade;
        const P = b.pts;
        for (let i = 0; i < PTS; i++) {
          const i0 = Math.max(0, i - 1), i1 = Math.min(PTS - 1, i + 1);
          const tx = P[i1 * 3]! - P[i0 * 3]!, ty = P[i1 * 3 + 1]! - P[i0 * 3 + 1]!, tz = P[i1 * 3 + 2]! - P[i0 * 3 + 2]!;
          const px = P[i * 3]!, py = P[i * 3 + 1]!, pz = P[i * 3 + 2]!;
          const wx = cx - px, wy = cy - py, wz = cz - pz;
          let sx = ty * wz - tz * wy, sy = tz * wx - tx * wz, sz = tx * wy - ty * wx; const sl = Math.hypot(sx, sy, sz) || 1;
          const u = i / (PTS - 1), taper = b.main ? 1 - u * 0.55 : 1 - u * 0.8, hw = b.w * 0.5 * taper;
          sx = (sx / sl) * hw; sy = (sy / sl) * hw; sz = (sz / sl) * hw;
          const v = base + i * 2;
          pos[v * 3] = px - sx; pos[v * 3 + 1] = py - sy; pos[v * 3 + 2] = pz - sz;
          pos[v * 3 + 3] = px + sx; pos[v * 3 + 4] = py + sy; pos[v * 3 + 5] = pz + sz;
          alpha[v] = alpha[v + 1] = A * (b.main ? 1 : 0.8);
        }
      }
      pA.needsUpdate = true; aA.needsUpdate = true;
    },
    clear() { bolts.forEach((b) => (b.on = false)); alpha.fill(0); aA.needsUpdate = true; },
  };
}
// ===================================================================== KOLOM SIRKUIT EA (sebelum Raungan Ea)
// REVISI v18: ala Fate/Zero — saat Ea diangkat, ratusan garis sirkuit merah-pink-magenta bersudut siku
// mengalir NAIK dari ujung Ea ke langit, melebar ke atas seperti air terjun terbalik, dengan percikan cahaya.
export interface CircuitColumn { root: THREE.Group; set(x: number, y: number, z: number, reveal: number, op: number, t: number, collapse?: number): void; hide(): void }
export function createCircuitColumn(traces = 130, height = 22): CircuitColumn {
  const root = new THREE.Group(); root.visible = false;
  type Seg = { s: number; m: THREE.Matrix4; mg: THREE.Matrix4; c: THREE.Color };
  const segs: Seg[] = [];
  const PAL = [0xff1e2e, 0xff2a5a, 0xff3f9a, 0xd24cff, 0xff6a2a, 0xffc0dc, 0xff1450];
  const o = new THREE.Object3D(), A = new THREE.Vector3(), B = new THREE.Vector3();
  const push = (a: THREE.Vector3, b: THREE.Vector3, s: number, w: number, c: THREE.Color) => {
    const len = a.distanceTo(b); if (len < 1e-3) return;
    o.position.copy(a).add(b).multiplyScalar(0.5); o.lookAt(b); o.scale.set(w, w, len); o.updateMatrix();
    const m = o.matrix.clone(); o.scale.set(w * 5, w * 5, len); o.updateMatrix();
    segs.push({ s, m, mg: o.matrix.clone(), c });
  };
  // REVISI v10: kerucut terbalik — semua garis berawal dari SATU titik di kunci/ujung Ea (r≈0),
  // lalu melebar lebar ke atas (radius puncak ±RTOP). Tidak ada "batang" lurus panjang di bawah.
  const RTOP = height * 0.48;
  for (let k = 0; k < traces; k++) {
    const th = Math.random() * Math.PI * 2, rx = Math.cos(th), rz = Math.sin(th), tx = -rz, tz = rx;
    const spread = 0.35 + Math.random() * 0.65, H = height * (0.5 + Math.random() * 0.5);
    const c = new THREE.Color(PAL[k % PAL.length]!).multiplyScalar(0.45 + Math.random() * 0.4);
    const w = 0.028 + Math.random() * 0.034;
    let r = 0.02, y = 0, s = Math.random() * 0.05;
    A.set(rx * r, 0, rz * r);
    let first = true;
    while (y < H) {
      // segmen vertikal: pendek di dekat Ea agar langsung mekar, makin panjang di atas
      const f = y / height;
      const dy = (first ? 0.12 : 0.25 + Math.random() * 1.1) * (0.6 + f * 1.2); first = false; y += dy;
      B.set(A.x, y, A.z); push(A, B, s, w * (0.7 + f * 0.6), c); s += dy / height; A.copy(B);
      // belokan siku menuju radius kerucut target di ketinggian ini
      const target = RTOP * spread * Math.pow(Math.min(1, y / height), 0.75);
      const need = target - r;
      if (need > 0.05 && Math.random() < 0.8) {
        const jog = Math.min(need, need * (0.6 + Math.random() * 0.6) + 0.05);
        r += jog; B.set(A.x + rx * jog, y, A.z + rz * jog);
      } else {
        const sg = Math.random() < 0.5 ? -1 : 1, jog = (0.15 + Math.random() * 0.6) * (0.3 + f * 1.5);
        B.set(A.x + tx * jog * sg, y, A.z + tz * jog * sg);
      }
      push(A, B, s, w * (0.7 + f * 0.6), c); s += A.distanceTo(B) / height; A.copy(B);
    }
  }
  segs.sort((a, b) => a.s - b.s);
  const N = segs.length, box = new THREE.BoxGeometry(1, 1, 1);
  const mk = (op: number) => {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const im = new THREE.InstancedMesh(box, mat, N); im.frustumCulled = false; im.userData["noOutline"] = true; im.renderOrder = 9; root.add(im); return im;
  };
  const core = mk(1), glow = mk(0.18);
  segs.forEach((sg, i) => { core.setMatrixAt(i, sg.m); glow.setMatrixAt(i, sg.mg); core.setColorAt(i, sg.c); glow.setColorAt(i, sg.c); });
  core.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true;
  // percikan cahaya di dalam kolom
  const SP = 260, spPos = new Float32Array(SP * 3), spSeed = Array.from({ length: SP }, () => [Math.random(), Math.random(), Math.random()] as const);
  const spGeo = new THREE.BufferGeometry(); spGeo.setAttribute("position", new THREE.BufferAttribute(spPos, 3).setUsage(THREE.DynamicDrawUsage));
  const cv = document.createElement("canvas"); cv.width = cv.height = 32; const cx = cv.getContext("2d")!;
  const gr = cx.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,170,210,0.8)"); gr.addColorStop(1, "rgba(255,40,120,0)"); cx.fillStyle = gr; cx.fillRect(0, 0, 32, 32);
  const spMat = new THREE.PointsMaterial({ size: 0.32, map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
  const sparks = new THREE.Points(spGeo, spMat); sparks.frustumCulled = false; root.add(sparks);
  // REVISI v10: satu garis cahaya tunggal — muncul saat kolom runtuh & turun masuk ke kunci Ea
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, 0.5, 0);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffd0e6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const beamGlowMat = new THREE.MeshBasicMaterial({ color: 0xff2a5a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(beamGeo, beamMat), beamGlow = new THREE.Mesh(beamGeo, beamGlowMat);
  beam.renderOrder = beamGlow.renderOrder = 10; beam.frustumCulled = beamGlow.frustumCulled = false;
  const beamRoot = new THREE.Group(); beamRoot.add(beam, beamGlow); root.add(beamRoot);
  return {
    root,
    set(x, y, z, reveal, op, t, collapse = 0) {
      root.visible = op > 0.003; root.position.set(x, y, z); root.rotation.y = t * 0.15;
      // runtuh: garis hilang dari ATAS (urutan s), kolom menyempit ke sumbu & memendek turun ke kunci
      const cs = collapse * collapse * (3 - 2 * collapse);
      const wide = 1 - Math.min(1, cs * 1.25) * 0.97, tall = 1 - cs;
      root.scale.set(wide, 1, wide);
      const n = Math.max(0, Math.min(N, Math.floor(N * reveal * (1 - Math.min(1, cs * 1.15)))));
      const bOn = collapse > 0 ? Math.min(1, collapse / 0.2) : 0, bLen = Math.max(0.01, height * 0.9 * tall);
      beamRoot.visible = bOn > 0.01; beamRoot.scale.set(1 / Math.max(0.03, wide), 1, 1 / Math.max(0.03, wide));
      beam.scale.set(0.07, bLen, 0.07); beamGlow.scale.set(0.3, bLen, 0.3);
      beamMat.opacity = op * bOn * (0.85 + Math.sin(t * 41) * 0.15); beamGlowMat.opacity = op * bOn * 0.35;
      core.count = glow.count = n;
      const fl = 0.85 + Math.sin(t * 37) * 0.1 + Math.sin(t * 13.7) * 0.05;
      (core.material as THREE.MeshBasicMaterial).opacity = op * 0.6 * fl; (glow.material as THREE.MeshBasicMaterial).opacity = op * 0.1 * fl;
      const top = height * Math.min(1, reveal * 1.05) * tall;
      for (let i = 0; i < SP; i++) {
        const [a, b, c] = spSeed[i]!, h = ((b + t * (0.15 + c * 0.25)) % 1) * top, ang = a * Math.PI * 2 + t * 0.4, rr = (0.15 + c * 0.85) * RTOP * Math.pow(h / height, 0.75);
        spPos[i * 3] = Math.cos(ang) * rr; spPos[i * 3 + 1] = h; spPos[i * 3 + 2] = Math.sin(ang) * rr;
      }
      spGeo.attributes["position"]!.needsUpdate = true; spMat.opacity = op * 0.9;
    },
    hide() { root.visible = false; },
  };
}