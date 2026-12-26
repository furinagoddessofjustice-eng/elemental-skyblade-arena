// REVISI v60: GRAFIK ULTRA (PC) — pipeline pasca-proses untuk PC kuat, gaya anime tetap (bukan realistis).
//  • Bayangan dinamis lembut (shadow map 4096) mengikuti kamera — karakter, musuh & bangunan menjatuhkan bayangan.
//  • Ambient occlusion (GTAO) — bayangan halus di lipatan otot, sela armor, kaki bangunan.
//  • Bloom sinematik — aura, rantai emas, sihir & api benar-benar "bersinar".
//  • Color grading (kontras, saturasi, vignette) + penajaman ringan + MSAA 4× → gambar bersih & HD.
// Scene tetap digambar LANGSUNG ke kanvas persis seperti mode Tinggi (warna semua material & shader kustom identik,
// anti-aliasing kanvas tetap), lalu hasil layar disalin ke tekstur dan efek ditambahkan di atasnya.
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { TexturePass } from "three/examples/jsm/postprocessing/TexturePass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";

/** Parameter Ultra — satu tempat untuk menyetel tampilan. */
export const ULTRA = {
  shadowMap: 4096,
  /** setengah lebar kotak bayangan (m) di sekitar titik fokus kamera */
  shadowSpan: 42,
  shadowBias: -0.0004,
  shadowNormalBias: 0.035,
  aoRadius: 0.85,
  aoIntensity: 0.72,
  bloomStrength: 0.42,
  bloomRadius: 0.55,
  bloomThreshold: 0.86,
  contrast: 1.07,
  saturation: 1.12,
  vignette: 0.28,
  sharpen: 0.32,
  /** jeda (ms) antar-pemindaian objek baru untuk diberi bayangan */
  rescanMs: 750,
} as const;

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTexel: { value: new THREE.Vector2(1 / 1920, 1 / 1080) },
    uContrast: { value: ULTRA.contrast },
    uSat: { value: ULTRA.saturation },
    uVig: { value: ULTRA.vignette },
    uSharp: { value: ULTRA.sharpen },
  },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform vec2 uTexel; uniform float uContrast, uSat, uVig, uSharp;
    varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      // penajaman ringan (unsharp 4-tetangga) — tepi garis anime lebih tegas
      vec3 n = texture2D(tDiffuse, vUv + vec2(uTexel.x, 0.)).rgb + texture2D(tDiffuse, vUv - vec2(uTexel.x, 0.)).rgb
             + texture2D(tDiffuse, vUv + vec2(0., uTexel.y)).rgb + texture2D(tDiffuse, vUv - vec2(0., uTexel.y)).rgb;
      c = max(c + (c - n * 0.25) * uSharp, 0.);
      // kontras di sekitar abu-tengah, saturasi
      c = (c - 0.5) * uContrast + 0.5;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, uSat);
      // vignette lembut
      vec2 d = vUv - 0.5;
      c *= 1. - uVig * smoothstep(0.25, 0.85, dot(d, d) * 2.2);
      gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
    }`,
};

type Lit = THREE.Mesh & { material: THREE.Material | THREE.Material[] };
const LIT_TYPES = new Set([
  "MeshToonMaterial",
  "MeshStandardMaterial",
  "MeshPhysicalMaterial",
  "MeshLambertMaterial",
  "MeshPhongMaterial",
]);

function litMaterial(m: THREE.Material | THREE.Material[]): boolean {
  const one = Array.isArray(m) ? m[0] : m;
  return (
    !!one &&
    LIT_TYPES.has(one.type) &&
    !one.transparent &&
    one.side !== THREE.BackSide &&
    one.visible !== false
  );
}
/** Objek yang dikeluarkan dari ambient occlusion: sprite, efek transparan, glow/garis-luar basic, shader kustom. */
function noAo(o: THREE.Object3D): boolean {
  if ((o as THREE.Sprite).isSprite || (o as THREE.Points).isPoints || (o as THREE.Line).isLine)
    return true;
  const m = (o as Lit).material;
  if (!m) return false;
  const one = Array.isArray(m) ? m[0] : m;
  if (!one) return false;
  return (
    one.transparent ||
    one.type === "MeshBasicMaterial" ||
    one.type === "ShaderMaterial" ||
    one.type === "RawShaderMaterial" ||
    one.side === THREE.BackSide ||
    !one.depthWrite
  );
}

export function createUltra(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  const size = gl.getSize(new THREE.Vector2());
  const pr = gl.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(Math.max(1, size.x * pr), Math.max(1, size.y * pr), {
    type: THREE.HalfFloatType,
  });
  const composer = new EffectComposer(gl, rt);
  composer.setPixelRatio(pr);
  composer.setSize(size.x, size.y);
  // salinan gambar kanvas frame ini (nilai siap-layar, tanpa konversi warna)
  const buf = new THREE.Vector2();
  gl.getDrawingBufferSize(buf);
  let fbTex = new THREE.FramebufferTexture(Math.max(1, buf.x), Math.max(1, buf.y));
  const srcPass = new TexturePass(fbTex, 1);
  const gtao = new GTAOPass(scene, camera, size.x, size.y);
  gtao.blendIntensity = ULTRA.aoIntensity;
  gtao.updateGtaoMaterial({
    radius: ULTRA.aoRadius,
    distanceExponent: 1.4,
    thickness: 1.2,
    scale: 1,
    samples: 12,
  });
  gtao.updatePdMaterial({
    lumaPhi: 10,
    depthPhi: 2,
    normalPhi: 3,
    radius: 6,
    rings: 2,
    samples: 12,
  });
  // sembunyikan efek transparan/sprite/glow saat menggambar normal+depth AO (cegah kotak gelap di sekitar efek)
  const hidden: THREE.Object3D[] = [];
  const g2 = gtao as unknown as { _overrideVisibility: () => void; _restoreVisibility: () => void };
  g2._overrideVisibility = () => {
    scene.traverseVisible((o) => {
      if (o !== scene && noAo(o)) hidden.push(o);
    });
    for (const o of hidden) o.visible = false;
  };
  g2._restoreVisibility = () => {
    for (const o of hidden) o.visible = true;
    hidden.length = 0;
  };
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(size.x, size.y),
    ULTRA.bloomStrength,
    ULTRA.bloomRadius,
    ULTRA.bloomThreshold,
  );
  const grade = new ShaderPass(GradeShader);
  composer.addPass(srcPass);
  composer.addPass(gtao);
  composer.addPass(bloom);
  composer.addPass(grade);

  // ---- bayangan dinamis ----
  const prevShadow = { enabled: gl.shadowMap.enabled, type: gl.shadowMap.type };
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFShadowMap;
  // peta bayangan diperbarui SEKALI per frame (bukan lagi di pass normal AO)
  gl.shadowMap.autoUpdate = false;
  const flagged: THREE.Object3D[] = [];
  const flaggedSet = new WeakSet<THREE.Object3D>();
  let sun: THREE.DirectionalLight | null = null;
  let nextScan = 0;
  const dir = new THREE.Vector3(0.4, 1, 0.3).normalize(),
    focus = new THREE.Vector3(),
    fwd = new THREE.Vector3();
  const origTarget = new THREE.Vector3(),
    lastSet = new THREE.Vector3(NaN, NaN, NaN),
    cur = new THREE.Vector2();
  const lastSize = new THREE.Vector2(size.x, size.y),
    origin = new THREE.Vector2();
  let lastPr = pr;

  /** kembalikan lampu ke posisi/target aslinya */
  const release = () => {
    if (!sun) return;
    sun.castShadow = false;
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    if (sun.position.distanceToSquared(lastSet) < 1e-8) {
      sun.target.position.copy(origTarget);
      sun.position.copy(origTarget).addScaledVector(dir, 50);
    }
    sun.target.updateMatrixWorld();
  };
  const scan = () => {
    const pick: { l: THREE.DirectionalLight | null } = { l: null };
    scene.traverse((o) => {
      const l = o as THREE.DirectionalLight;
      if (l.isDirectionalLight && l.visible && (!pick.l || l.intensity > pick.l.intensity))
        pick.l = l;
      const m = o as Lit;
      if (
        (m.isMesh || (o as THREE.InstancedMesh).isInstancedMesh) &&
        !flaggedSet.has(o) &&
        m.material &&
        litMaterial(m.material)
      ) {
        if (o.userData["noShadow"]) return;
        flaggedSet.add(o);
        flagged.push(o);
        o.userData["ultraPrev"] = [o.castShadow, o.receiveShadow];
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    const best = pick.l;
    if (best !== sun) {
      release();
      sun = best;
      if (sun) {
        origTarget.copy(sun.target.position);
        lastSet.set(NaN, NaN, NaN);
        sun.castShadow = true;
        sun.shadow.mapSize.set(ULTRA.shadowMap, ULTRA.shadowMap);
        const c = sun.shadow.camera;
        c.left = c.bottom = -ULTRA.shadowSpan;
        c.right = c.top = ULTRA.shadowSpan;
        c.near = 1;
        c.far = 260;
        c.updateProjectionMatrix();
        sun.shadow.bias = ULTRA.shadowBias;
        sun.shadow.normalBias = ULTRA.shadowNormalBias;
        sun.shadow.radius = 3;
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
      }
    }
  };

  return {
    render(cam: THREE.Camera, dt: number) {
      const now = performance.now();
      if (now >= nextScan) {
        nextScan = now + ULTRA.rescanMs;
        scan();
      }
      gtao.camera = cam;
      // ukuran kanvas / rasio piksel berubah (resize, penyesuaian otomatis resolusi)
      gl.getSize(cur);
      const w = cur.x,
        h = cur.y,
        p = gl.getPixelRatio();
      if (w !== lastSize.x || h !== lastSize.y || p !== lastPr) {
        lastSize.set(w, h);
        lastPr = p;
        composer.setPixelRatio(p);
        composer.setSize(w, h);
        gl.getDrawingBufferSize(buf);
        fbTex.dispose();
        fbTex = new THREE.FramebufferTexture(Math.max(1, buf.x), Math.max(1, buf.y));
        srcPass.map = fbTex;
      }
      (grade.uniforms["uTexel"]!.value as THREE.Vector2).set(
        1 / Math.max(1, w * p),
        1 / Math.max(1, h * p),
      );
      // kotak bayangan mengikuti titik pandang kamera (dunia diatur ulang tiap frame oleh world.ts)
      if (sun) {
        cam.getWorldDirection(fwd);
        const t = fwd.y < -0.05 ? Math.min(30, -cam.position.y / fwd.y) : 18;
        focus.copy(cam.position).addScaledVector(fwd, t * 0.8);
        // arah cahaya asli: world.ts menyetel ulang posisi lampu tiap frame; bila tidak, pakai arah frame lalu
        if (sun.position.distanceToSquared(lastSet) > 1e-8) {
          fwd.copy(sun.position).sub(origTarget);
          if (fwd.lengthSq() > 1e-6) dir.copy(fwd).normalize();
        }
        // jepret ke grid texel agar tepi bayangan tidak berkedip saat kamera bergerak
        const step = (ULTRA.shadowSpan * 2) / ULTRA.shadowMap;
        focus.set(
          Math.round(focus.x / step) * step,
          Math.round(focus.y / step) * step,
          Math.round(focus.z / step) * step,
        );
        sun.target.position.copy(focus);
        sun.position.copy(focus).addScaledVector(dir, 120);
        lastSet.copy(sun.position);
        sun.target.updateMatrixWorld();
        sun.updateMatrixWorld();
      }
      // 1) gambar scene langsung ke kanvas (identik mode Tinggi) → 2) salin ke tekstur → 3) AO, bloom, grading → layar
      gl.setRenderTarget(null);
      gl.shadowMap.needsUpdate = true;
      gl.render(scene, cam);
      origin.set(0, 0);
      gl.copyFramebufferToTexture(fbTex, origin);
      composer.render(dt);
    },
    dispose() {
      for (const o of flagged) {
        const p = o.userData["ultraPrev"] as [boolean, boolean] | undefined;
        if (p) [o.castShadow, o.receiveShadow] = p;
        delete o.userData["ultraPrev"];
      }
      release();
      sun = null;
      gl.shadowMap.autoUpdate = true;
      gl.shadowMap.enabled = prevShadow.enabled;
      gl.shadowMap.type = prevShadow.type;
      composer.dispose();
      fbTex.dispose();
      gtao.dispose();
      bloom.dispose();
      rt.dispose();
    },
  };
}