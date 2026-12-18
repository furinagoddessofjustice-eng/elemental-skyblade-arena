// REVISI PORTAL GATE OF BABYLON (gaya Fate/Zero) — SATU tampilan portal untuk SEMUA jurus Gilgamesh.
// Portal = riak cairan emas di udara: permukaan emas berkilau dengan riak konsentris bergelombang, bintik cahaya,
// bingkai tipis bercahaya & pendar lembut. Tidak ada jari-jari/cincin tebal tambahan.
//  · createGobPortalSet : versi InstancedMesh (ratusan portal, tetap 60 FPS) — dipakai Gate E, Tembok F, rantai, boss.
//  · createGobPortalMesh: satu portal (Group) dengan material sendiri — dipakai sinematik kunci Ea / Ea keluar dari portal.
import * as THREE from "three";

const TAU = Math.PI * 2;
let surfTex: THREE.CanvasTexture | null = null;
let rippleTex: THREE.CanvasTexture | null = null;
let bloomTex: THREE.CanvasTexture | null = null;

/** Mudah diulang (tanpa Math.random) agar tekstur sama di setiap muat. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function canvas(S: number) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  return cv;
}
function wavyRing(x: CanvasRenderingContext2D, c: number, r: number, amp: number, freq: number, ph: number) {
  x.beginPath();
  for (let i = 0; i <= 180; i++) {
    const a = (i / 180) * TAU, rr = r + Math.sin(a * freq + ph) * amp + Math.sin(a * (freq * 2 + 1) - ph) * amp * 0.35;
    const px = c + Math.cos(a) * rr, py = c + Math.sin(a) * rr;
    if (i) x.lineTo(px, py);
    else x.moveTo(px, py);
  }
  x.closePath();
}
/** Permukaan portal: cairan emas, terang di tengah, riak-riak konsentris bergelombang, bintik cahaya. */
export function gobSurfaceTexture() {
  if (surfTex) return surfTex;
  const S = 512, c = S / 2, cv = canvas(S), x = cv.getContext("2d")!;
  const r = rng(7);
  const bg = x.createRadialGradient(c, c, 0, c, c, c);
  bg.addColorStop(0, "rgba(255,252,232,1)");
  bg.addColorStop(0.16, "rgba(255,236,160,0.95)");
  bg.addColorStop(0.45, "rgba(255,196,70,0.62)");
  bg.addColorStop(0.78, "rgba(214,138,24,0.34)");
  bg.addColorStop(0.93, "rgba(255,206,90,0.5)");
  bg.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = bg;
  x.fillRect(0, 0, S, S);
  x.globalCompositeOperation = "lighter";
  // riak konsentris bergelombang (seperti permukaan air emas yang tersibak)
  for (let k = 0; k < 13; k++) {
    const rr = c * (0.1 + k * 0.066), a = 0.18 + (k % 3 === 0 ? 0.32 : 0.12);
    x.strokeStyle = `rgba(255,${238 - k * 4},${190 - k * 9},${a})`;
    x.lineWidth = k % 3 === 0 ? 4.2 : 1.8;
    x.shadowColor = "rgba(255,214,110,0.9)";
    x.shadowBlur = k % 3 === 0 ? 10 : 4;
    wavyRing(x, c, rr, 2.2 + k * 0.55, 5 + (k % 4), k * 1.7);
    x.stroke();
  }
  // goresan riak pendek (kilau cairan)
  x.shadowBlur = 6;
  for (let i = 0; i < 90; i++) {
    const rr = c * (0.15 + r() * 0.74), a0 = r() * TAU, len = 0.12 + r() * 0.35;
    x.strokeStyle = `rgba(255,246,206,${0.12 + r() * 0.28})`;
    x.lineWidth = 1 + r() * 1.6;
    x.beginPath();
    x.arc(c, c, rr, a0, a0 + len);
    x.stroke();
  }
  // bintik cahaya
  for (let i = 0; i < 240; i++) {
    const a = r() * TAU, rr = c * Math.sqrt(r()) * 0.92, s = 0.6 + r() * 2.2;
    x.fillStyle = `rgba(255,250,225,${0.35 + r() * 0.6})`;
    x.shadowBlur = 5;
    x.beginPath();
    x.arc(c + Math.cos(a) * rr, c + Math.sin(a) * rr, s, 0, TAU);
    x.fill();
  }
  // bingkai luar tipis bercahaya
  x.shadowBlur = 16;
  x.strokeStyle = "rgba(255,226,140,0.95)";
  x.lineWidth = 5;
  wavyRing(x, c, c * 0.93, 1.6, 9, 0.4);
  x.stroke();
  x.strokeStyle = "rgba(255,250,220,0.7)";
  x.lineWidth = 1.6;
  wavyRing(x, c, c * 0.875, 1.2, 7, 2.1);
  x.stroke();
  surfTex = new THREE.CanvasTexture(cv);
  surfTex.colorSpace = THREE.SRGBColorSpace;
  return surfTex;
}
/** Lapisan riak (berputar berlawanan) — tiga gelombang tipis yang membuat portal tampak beriak hidup. */
export function gobRippleTexture() {
  if (rippleTex) return rippleTex;
  const S = 512, c = S / 2, cv = canvas(S), x = cv.getContext("2d")!;
  x.globalCompositeOperation = "lighter";
  [0.42, 0.63, 0.86].forEach((f, k) => {
    x.strokeStyle = `rgba(255,236,170,${0.55 - k * 0.1})`;
    x.lineWidth = 3 - k * 0.5;
    x.shadowColor = "rgba(255,200,80,1)";
    x.shadowBlur = 12;
    wavyRing(x, c, c * f, 4 + k * 2, 6 + k * 2, k * 2.3);
    x.stroke();
  });
  rippleTex = new THREE.CanvasTexture(cv);
  rippleTex.colorSpace = THREE.SRGBColorSpace;
  return rippleTex;
}
function bloomTexture() {
  if (bloomTex) return bloomTex;
  const S = 128, c = S / 2, cv = canvas(S), x = cv.getContext("2d")!;
  const g = x.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, "rgba(255,230,150,0.9)");
  g.addColorStop(0.35, "rgba(255,190,70,0.35)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, S, S);
  bloomTex = new THREE.CanvasTexture(cv);
  bloomTex.colorSpace = THREE.SRGBColorSpace;
  return bloomTex;
}
const addMat = (map: THREE.Texture, color: number, opacity: number) =>
  new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
/** Bingkai tipis bercahaya (satu torus ramping). */
const rimGeo = () => new THREE.TorusGeometry(0.96, 0.028, 6, 72);

/**
 * Kumpulan portal GOB ber-InstancedMesh. Pemakaian per frame:
 *   set.begin(); set.add(obj, s, t, i) ...; set.end();
 * `obj` = Object3D yang sudah diposisikan & diarahkan (menghadap +Z ke target), `s` = skala (0 = tertutup).
 */
export function createGobPortalSet(parent: THREE.Object3D, max: number) {
  const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, order: number) => {
    const m = new THREE.InstancedMesh(geo, mat, max);
    m.frustumCulled = false;
    m.count = 0;
    m.renderOrder = order;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    parent.add(m);
    return m;
  };
  const disc = new THREE.CircleGeometry(1, 40);
  const surface = mk(disc, addMat(gobSurfaceTexture(), 0xffffff, 0.95), 5);
  const rippleA = mk(disc, addMat(gobRippleTexture(), 0xffe6a0, 0.7), 6);
  const rippleB = mk(disc, addMat(gobRippleTexture(), 0xfff4d0, 0.45), 6);
  const rim = mk(rimGeo(), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 6);
  const bloom = mk(new THREE.PlaneGeometry(3.4, 3.4), addMat(bloomTexture(), 0xffd257, 0.42), 4);
  const layers = [surface, rippleA, rippleB, rim, bloom];
  const w = new THREE.Object3D();
  let n = 0;
  return {
    layers,
    get count() { return n; },
    begin() { n = 0; },
    add(o: THREE.Object3D, s: number, t: number, i: number) {
      if (n >= max || s <= 0.01) return;
      w.position.copy(o.position);
      w.quaternion.copy(o.quaternion);
      // permukaan berputar pelan, riak berdenyut & berputar berlawanan
      const breathe = 1 + Math.sin(t * 5 + i * 1.3) * 0.035;
      w.rotateZ(t * 0.6 + i * 0.7);
      w.scale.setScalar(s * breathe);
      w.updateMatrix();
      surface.setMatrixAt(n, w.matrix);
      w.quaternion.copy(o.quaternion);
      w.rotateZ(-t * 1.7 + i);
      w.position.copy(o.position);
      w.scale.setScalar(s * (1.02 + Math.sin(t * 3.2 + i) * 0.05));
      w.updateMatrix();
      rippleA.setMatrixAt(n, w.matrix);
      w.quaternion.copy(o.quaternion);
      w.rotateZ(t * 2.3 + i * 2.1);
      w.scale.setScalar(s * (0.74 + Math.sin(t * 4.1 + i * 0.6) * 0.06));
      w.updateMatrix();
      rippleB.setMatrixAt(n, w.matrix);
      w.quaternion.copy(o.quaternion);
      w.scale.setScalar(s);
      w.updateMatrix();
      rim.setMatrixAt(n, w.matrix);
      bloom.setMatrixAt(n, w.matrix);
      n++;
    },
    end() {
      for (const m of layers) {
        m.count = n;
        m.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

/** Satu portal GOB dengan material sendiri (bisa diatur opacity). Menghadap +Z lokal. */
export function createGobPortalMesh() {
  const group = new THREE.Group();
  const disc = new THREE.CircleGeometry(1, 48);
  const surfMat = addMat(gobSurfaceTexture(), 0xffffff, 0);
  const ripAMat = addMat(gobRippleTexture(), 0xffe6a0, 0);
  const ripBMat = addMat(gobRippleTexture(), 0xfff4d0, 0);
  const rimMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const bloomMat = addMat(bloomTexture(), 0xffd257, 0);
  const surf = new THREE.Mesh(disc, surfMat);
  const ripA = new THREE.Mesh(disc, ripAMat);
  const ripB = new THREE.Mesh(disc, ripBMat);
  const rim = new THREE.Mesh(rimGeo(), rimMat);
  const bloom = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), bloomMat);
  surf.renderOrder = 5; ripA.renderOrder = ripB.renderOrder = rim.renderOrder = 6; bloom.renderOrder = 4;
  for (const m of [surf, ripA, ripB, rim, bloom]) { m.frustumCulled = false; m.userData["noOutline"] = true; }
  group.add(bloom, surf, ripA, ripB, rim);
  return {
    group,
    /** k = 0..1 (terbuka), t = waktu */
    set(k: number, t: number) {
      group.visible = k > 0.01;
      if (!group.visible) return;
      surf.rotation.z = t * 0.6;
      surf.scale.setScalar(1 + Math.sin(t * 5) * 0.035);
      ripA.rotation.z = -t * 1.7;
      ripA.scale.setScalar(1.02 + Math.sin(t * 3.2) * 0.05);
      ripB.rotation.z = t * 2.3;
      ripB.scale.setScalar(0.74 + Math.sin(t * 4.1) * 0.06);
      surfMat.opacity = 0.95 * k;
      ripAMat.opacity = 0.7 * k;
      ripBMat.opacity = 0.45 * k;
      rimMat.opacity = 0.95 * k;
      bloomMat.opacity = 0.42 * k;
    },
  };
}

let shared: THREE.Material[] | null = null;
/** Portal GOB statis (material dipakai bersama) untuk pool efek kecil (portal serangan biasa / Merodach). Menghadap +Z. */
export function gobPortalStatic() {
  shared ??= [
    addMat(gobSurfaceTexture(), 0xffffff, 0.95),
    addMat(gobRippleTexture(), 0xffe6a0, 0.7),
    new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
    addMat(bloomTexture(), 0xffd257, 0.42),
  ];
  const [sm, rm, rimM, bm] = shared as [THREE.Material, THREE.Material, THREE.Material, THREE.Material];
  const g = new THREE.Group();
  const disc = new THREE.CircleGeometry(1, 40);
  const bloom = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), bm);
  const surf = new THREE.Mesh(disc, sm);
  const rip = new THREE.Mesh(disc, rm);
  rip.name = "ripple";
  const rim = new THREE.Mesh(rimGeo(), rimM);
  for (const m of [bloom, surf, rip, rim]) m.userData["noOutline"] = true;
  g.add(bloom, surf, rip, rim);
  return g;
}