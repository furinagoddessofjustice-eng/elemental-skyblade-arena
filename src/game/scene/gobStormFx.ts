// REVISI F "Enkidu → Tembok Babylon" (Gilgamesh playable): langit tidak lagi polos. Sebelum tembok Gate of Babylon terbuka,
// AWAN PETIR MERAH-HITAM bergulung di belakang & atas Gilgamesh, membentuk PUSARAN aura; portal-portal Babylon lalu
// keluar dari dalam pusaran awan itu, petir merah & hitam menyambar di sela awan. Murni membaca g.gobWall.
import * as THREE from "three";
import type { Game } from "../engine";
import { GIL_F } from "../rules";
import { createLightningHD } from "./eaHD";

const TAU = Math.PI * 2;
function cloudTexture() {
  const S = 256, c = S / 2, cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  let s = 11;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) {
    const a = r() * TAU, d = r() * c * 0.45, R = c * (0.22 + r() * 0.3);
    const px = c + Math.cos(a) * d, py = c + Math.sin(a) * d * 0.7;
    const gr = x.createRadialGradient(px, py, 0, px, py, R);
    gr.addColorStop(0, "rgba(255,255,255,0.38)");
    gr.addColorStop(0.6, "rgba(255,255,255,0.14)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, S, S);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function vortexTexture() {
  const S = 512, c = S / 2, cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  x.globalCompositeOperation = "lighter";
  for (let arm = 0; arm < 5; arm++) {
    for (let i = 0; i < 140; i++) {
      const u = i / 140, a = arm * (TAU / 5) + u * 5.2, rr = c * (0.05 + u * 0.9);
      x.fillStyle = `rgba(255,${40 + u * 50},${20 + u * 20},${0.16 * (1 - u * 0.7)})`;
      x.beginPath();
      x.arc(c + Math.cos(a) * rr, c + Math.sin(a) * rr, 6 + u * 26, 0, TAU);
      x.fill();
    }
  }
  const g = x.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, "rgba(255,120,80,0.6)");
  g.addColorStop(0.25, "rgba(160,0,10,0.25)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createGobStormFx() {
  const root = new THREE.Group();
  root.name = "gob-storm-fx";
  root.visible = false;
  const cTex = cloudTexture();
  const darkMat = new THREE.MeshBasicMaterial({ map: cTex, color: 0x12030a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const redMat = new THREE.MeshBasicMaterial({ map: cTex, color: 0xff2010, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  const N = 34;
  const quad = new THREE.PlaneGeometry(1, 1);
  const dark = new THREE.InstancedMesh(quad, darkMat, N), glow = new THREE.InstancedMesh(quad, redMat, N);
  for (const m of [dark, glow]) { m.frustumCulled = false; m.renderOrder = 2; root.add(m); }
  const seeds = Array.from({ length: N }, (_, i) => ({ a: (i / N) * TAU * 2.6, r: 0.2 + ((i * 37) % 100) / 100 * 0.85, s: 0.7 + ((i * 53) % 100) / 100 * 0.9, sp: 0.15 + (i % 5) * 0.05 }));
  const vMat = new THREE.MeshBasicMaterial({ map: vortexTexture(), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  const vortex = new THREE.Mesh(new THREE.CircleGeometry(1, 48), vMat);
  const vortex2 = new THREE.Mesh(new THREE.CircleGeometry(1, 48), vMat);
  vortex.renderOrder = vortex2.renderOrder = 3;
  root.add(vortex, vortex2);
  const red = createLightningHD(36, 0xff1608, 0xffd6c8);
  const black = createLightningHD(28, 0x52000a, 0x040001);
  (black.mesh.material as THREE.ShaderMaterial).blending = THREE.NormalBlending;
  root.add(red.mesh, black.mesh);
  const o = new THREE.Object3D(), C = new THREE.Vector3(), Nn = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(0, 1, 0);
  let k = 0, boltT = 0;
  return {
    root,
    update(g: Game, t: number, dt: number, cam: THREE.Camera) {
      const w = g.active === 4 ? g.gobWall : null, p = g.p;
      k = Math.max(0, Math.min(1, k + (w ? dt * 1.6 : -dt * 1.2)));
      if (k <= 0.01) { if (root.visible) { red.clear(); black.clear(); } root.visible = false; return; }
      root.visible = true;
      // pusat badai: tengah tembok (bila sudah terbuka) atau di atas-belakang Gilgamesh selama rantai berburu
      if (w && w.on && w.pts.length) {
        C.set(0, 0, 0);
        for (const q of w.pts) C.add(o.position.set(q.x, q.y, q.z));
        C.divideScalar(w.pts.length);
        Nn.set(w.fx - C.x, 0, w.fz - C.z);
      } else if (w) {
        Nn.set(w.fx - p.x, 0, w.fz - p.z);
        const l = Math.hypot(Nn.x, Nn.z) || 1;
        C.set(p.x - (Nn.x / l) * GIL_F.back * 1.6, p.y + GIL_F.hover * 0.35 + 4, p.z - (Nn.z / l) * GIL_F.back * 1.6);
      }
      if (Nn.lengthSq() < 1e-6) Nn.set(0, 0, 1);
      Nn.normalize();
      S.crossVectors(U, Nn).normalize();
      const open = w && w.on ? Math.min(1, w.t / 0.4) : 0.55;
      const R = GIL_F.spread * (0.55 + 0.25 * open);
      const back = 3.5;
      for (let i = 0; i < N; i++) {
        const sd = seeds[i]!, a = sd.a + t * sd.sp, rr = sd.r * R;
        o.position.set(C.x - Nn.x * back + S.x * Math.cos(a) * rr, C.y + Math.sin(a) * rr * 0.45 + 2, C.z - Nn.z * back + S.z * Math.cos(a) * rr);
        o.lookAt(o.position.x + Nn.x, o.position.y, o.position.z + Nn.z);
        o.rotateZ(a * 0.5);
        o.scale.setScalar((9 + sd.s * 9) * (0.6 + 0.4 * k));
        o.updateMatrix();
        dark.setMatrixAt(i, o.matrix);
        o.scale.multiplyScalar(0.7);
        o.updateMatrix();
        glow.setMatrixAt(i, o.matrix);
      }
      dark.count = glow.count = N;
      dark.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true;
      darkMat.opacity = 0.85 * k;
      redMat.opacity = 0.22 * k * (0.75 + Math.sin(t * 7) * 0.25);
      // pusaran aura tempat portal keluar
      for (const [m, sp, sc] of [[vortex, 1.3, 1], [vortex2, -2.1, 0.6]] as const) {
        m.position.set(C.x - Nn.x * (back - 0.5), C.y + 1, C.z - Nn.z * (back - 0.5));
        m.lookAt(m.position.x + Nn.x, m.position.y, m.position.z + Nn.z);
        m.rotateZ(t * sp);
        m.scale.setScalar(R * 0.62 * sc * (0.5 + 0.5 * k));
      }
      vMat.opacity = 0.75 * k;
      // petir merah & hitam di sela awan
      boltT -= dt;
      while (boltT <= 0 && k > 0.3) {
        boltT += 0.05 + Math.random() * 0.08;
        const a0 = Math.random() * TAU, r0 = R * (0.2 + Math.random() * 0.8), a1 = a0 + (Math.random() - 0.5) * 1.6, r1 = R * (0.2 + Math.random() * 0.8);
        const x0 = C.x - Nn.x * back + S.x * Math.cos(a0) * r0, y0 = C.y + 2 + Math.sin(a0) * r0 * 0.45, z0 = C.z - Nn.z * back + S.z * Math.cos(a0) * r0;
        const x1 = C.x - Nn.x * back + S.x * Math.cos(a1) * r1, y1 = C.y + 2 + Math.sin(a1) * r1 * 0.45, z1 = C.z - Nn.z * back + S.z * Math.cos(a1) * r1;
        const dk = Math.random() < 0.4;
        (dk ? black : red).strike(x0, y0, z0, x1, y1, z1, dk ? 0.4 : 0.3, 0.16, 2, 0.16);
      }
      red.update(dt, cam, k);
      black.update(dt, cam, k);
    },
  };
}