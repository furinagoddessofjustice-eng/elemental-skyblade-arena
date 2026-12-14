// REVISI v6 — API REALISTIS (dipakai nuke Dekret Api Suci Cyrus & skill api Cyrus).
// Satu InstancedMesh = satu draw call. Tiap instance adalah bidang yang selalu menghadap kamera (billboard silindris,
// tetap tegak ke atas) dengan shader api prosedural: noise fbm bergerak naik, lidah api bergoyang, gradasi warna
// merah tua → jingga → kuning → inti putih. Warna instance (setColorAt) = kecerahan/fade per lidah api.
import * as THREE from "three";

const VERT = /* glsl */ `
attribute float aSeed;
varying vec2 vUv;
varying float vSeed;
varying vec3 vTint;
void main() {
  vUv = uv;
  vSeed = aSeed;
#ifdef USE_INSTANCING_COLOR
  vTint = instanceColor;
#else
  vTint = vec3(1.0);
#endif
  vec3 c = vec3(instanceMatrix[3]);
  float sx = length(vec3(instanceMatrix[0]));
  float sy = length(vec3(instanceMatrix[1]));
  vec4 mv = modelViewMatrix * vec4(c, 1.0);
  vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  vec3 rightV = cross(upV, vec3(0.0, 0.0, 1.0));
  rightV = length(rightV) < 0.05 ? vec3(1.0, 0.0, 0.0) : normalize(rightV);
  mv.xyz += rightV * position.x * sx + upV * position.y * sy;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
varying float vSeed;
varying vec3 vTint;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}
void main() {
  vec2 uv = vUv;
  float t = uTime + vSeed * 17.0;
  float n = fbm(vec2(uv.x * 2.6 + vSeed * 5.0, uv.y * 2.0 - t * 2.3));
  float n2 = fbm(vec2(uv.x * 5.5 - vSeed * 3.0, uv.y * 3.6 - t * 3.6));
  float x = (uv.x - 0.5) * 2.0;
  x += (n - 0.5) * 0.9 * uv.y + sin(t * 3.0 + uv.y * 4.0) * 0.06 * uv.y;
  float width = 0.95 * pow(max(0.0, 1.0 - uv.y), 0.55) * smoothstep(0.0, 0.18, uv.y + 0.08) + 0.03;
  float body = 1.0 - smoothstep(width * 0.45, width, abs(x));
  float h = uv.y + (n2 - 0.5) * 0.45;
  body *= 1.0 - smoothstep(0.45, 0.98, h);
  body *= smoothstep(0.0, 0.1, uv.y);
  float core = 1.0 - smoothstep(0.0, width * 0.55, abs(x));
  float heat = body * (1.05 - uv.y * 0.85) * (0.7 + n2 * 0.5) * (0.65 + 0.35 * core);
#ifdef HELL
  // API NERAKA (Oda Nobunaga): merah darah pekat → merah menyala → inti merah muda pucat, tepi ungu iblis.
  vec3 col = mix(vec3(0.16, 0.0, 0.1), vec3(0.82, 0.03, 0.08), smoothstep(0.03, 0.3, heat));
  col = mix(col, vec3(1.0, 0.2, 0.28), smoothstep(0.3, 0.62, heat));
  col = mix(col, vec3(1.0, 0.78, 0.86), smoothstep(0.72, 1.0, heat));
  col += vec3(0.42, 0.0, 0.75) * body * (1.0 - core) * (0.35 + 0.4 * n);
  vec3 tint = vec3(max(vTint.r, max(vTint.g, vTint.b)));
#else
  vec3 col = mix(vec3(0.35, 0.03, 0.0), vec3(0.95, 0.26, 0.02), smoothstep(0.03, 0.3, heat));
  col = mix(col, vec3(1.0, 0.58, 0.1), smoothstep(0.3, 0.62, heat));
  col = mix(col, vec3(1.0, 0.88, 0.55), smoothstep(0.7, 1.0, heat));
  vec3 tint = vTint;
#endif
  float a = smoothstep(0.02, 0.25, heat);
  gl_FragColor = vec4(col * tint * a * 0.7, 1.0);
}`;

/** Material api bersama — panggil `tickFlames(time)` sekali per frame. */
let _mat: THREE.ShaderMaterial | null = null;
export function flameMaterial() {
  if (!_mat) {
    _mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
    });
  }
  return _mat;
}
/** Varian API NERAKA untuk Oda — berbagi uniform waktu dengan api biasa (satu tickFlames untuk keduanya). */
let _hell: THREE.ShaderMaterial | null = null;
export function hellFlameMaterial() {
  if (!_hell) {
    const base = flameMaterial();
    _hell = new THREE.ShaderMaterial({
      uniforms: { uTime: base.uniforms["uTime"]! },
      vertexShader: VERT, fragmentShader: FRAG, defines: { HELL: 1 },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    });
  }
  return _hell;
}
export function tickFlames(time: number) { if (_mat) _mat.uniforms["uTime"]!.value = time; }

/** Pool lidah api: posisi = dasar api, w = lebar, h = tinggi, k = kecerahan (0..1+). */
export function createFlamePool(n: number) {
  const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const seeds = new Float32Array(n);
  for (let i = 0; i < n; i++) seeds[i] = (Math.sin(i * 91.7 + 3.1) * 43758.5453) % 1;
  geo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds.map((s) => Math.abs(s)), 1));
  const mesh = new THREE.InstancedMesh(geo, flameMaterial(), n);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const m = new THREE.Matrix4(), c = new THREE.Color(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  mesh.setColorAt(0, c.set(0xffffff));
  return {
    mesh,
    begin() { mesh.count = 0; },
    put(x: number, y: number, z: number, w: number, h: number, k: number, tint = 0xffffff) {
      if (mesh.count >= n || k <= 0.01 || h <= 0.01) return;
      const i = mesh.count++;
      m.compose(p.set(x, y, z), q, s.set(w, h, 1));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c.set(tint).multiplyScalar(k));
    },
    end() {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
}