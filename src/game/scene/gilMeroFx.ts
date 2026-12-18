// REVISI v15: EFEK MERODACH BARU (Gilgamesh playable, skill R).
// Cabut: lingkaran segel emas berputar di lantai + cahaya berkumpul ke pedang.
// Terjang: berkas tusukan emas-putih memanjang dari titik awal, cincin angin spiral di sepanjang jalur,
// bayangan pedang (afterimage) memudar, garis sayatan bercahaya di lantai.
// Akhir: kilatan tebasan silang (X) + gelombang cincin, jejak memudar pelan (tidak lagi hilang seketika).
import * as THREE from "three";
import type { Game } from "../engine";
import { GIL_M } from "../rules";
import { glowSprite } from "./builders";
import { goldAuraMaterial, merodachHD } from "./treasury";

const PI = Math.PI, TAU = PI * 2;
const add = (color: number, opacity = 0) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });

function beamTex() {
  const W = 64, H = 256, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d")!;
  const gx = x.createLinearGradient(0, 0, W, 0);
  gx.addColorStop(0, "rgba(255,255,255,0)"); gx.addColorStop(0.35, "rgba(255,220,140,0.55)"); gx.addColorStop(0.5, "rgba(255,255,255,1)"); gx.addColorStop(0.65, "rgba(255,220,140,0.55)"); gx.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = gx; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = "destination-in";
  const gy = x.createLinearGradient(0, 0, 0, H); gy.addColorStop(0, "rgba(0,0,0,0)"); gy.addColorStop(0.25, "rgba(0,0,0,0.7)"); gy.addColorStop(1, "rgba(0,0,0,1)");
  x.fillStyle = gy; x.fillRect(0, 0, W, H);
  return new THREE.CanvasTexture(cv);
}
function sigilTex() {
  const S = 256, cv = document.createElement("canvas"); cv.width = cv.height = S; const x = cv.getContext("2d")!, c = S / 2;
  x.strokeStyle = "rgba(255,215,110,1)"; x.lineWidth = 4; x.beginPath(); x.arc(c, c, c - 6, 0, TAU); x.stroke();
  x.lineWidth = 2; x.beginPath(); x.arc(c, c, c - 22, 0, TAU); x.stroke(); x.beginPath(); x.arc(c, c, c * 0.42, 0, TAU); x.stroke();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; x.beginPath(); x.moveTo(c + Math.cos(a) * c * 0.42, c + Math.sin(a) * c * 0.42); x.lineTo(c + Math.cos(a + 0.39) * (c - 22), c + Math.sin(a + 0.39) * (c - 22)); x.stroke(); }
  x.fillStyle = "rgba(255,230,150,1)";
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, r = c - 14; x.save(); x.translate(c + Math.cos(a) * r, c + Math.sin(a) * r); x.rotate(a); x.fillRect(-4, -1.5, i % 3 ? 5 : 9, 3); x.fillRect(-1, -4, 2, 8); x.restore(); }
  return new THREE.CanvasTexture(cv);
}

export function createGilMeroFx() {
  const root = new THREE.Group(); root.visible = false;
  const o = new THREE.Object3D();
  // segel lantai
  const sigil = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: sigilTex(), color: 0xffd36a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  root.add(sigil);
  const gather = glowSprite(0xffe2a0, 3, 0); root.add(gather);
  const MOTES = 24;
  const motes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.07, 0), add(0xfff0c0, 0), MOTES); motes.frustumCulled = false; root.add(motes);
  // berkas tusukan (2 bidang bersilang)
  const bTex = beamTex();
  const beamMat = new THREE.MeshBasicMaterial({ map: bTex, color: 0xffe6a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beamGeo = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5);
  const beam = new THREE.Group(); root.add(beam);
  const bA = new THREE.Mesh(beamGeo, beamMat), bB = new THREE.Mesh(beamGeo, beamMat); bB.rotation.z = PI / 2; beam.add(bA, bB);
  const coreMat = add(0xffffff); const core = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8, 1, true).rotateX(PI / 2).translate(0, 0, 0.5), coreMat); beam.add(core);
  // garis sayatan lantai
  const scarMat = new THREE.MeshBasicMaterial({ map: bTex, color: 0xffb640, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const scar = new THREE.Mesh(beamGeo, scarMat); root.add(scar);
  // cincin angin spiral sepanjang jalur
  const RINGS = 6;
  const rings = Array.from({ length: RINGS }, (_, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 6, 40), add(i % 2 ? 0xfff2c8 : 0xffc24a)); root.add(m); return m; });
  // bayangan pedang
  const GH = 4, gGeo = merodachHD().geometry("lit")!;
  const ghostMats = Array.from({ length: GH }, () => goldAuraMaterial(0));
  const ghosts = ghostMats.map((m) => { const me = new THREE.Mesh(gGeo, m); me.scale.setScalar(0.62); root.add(me); return me; });
  // tebasan silang di akhir
  const crossMat = new THREE.MeshBasicMaterial({ map: bTex, color: 0xfff0c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const crossGeo = new THREE.PlaneGeometry(1, 1);
  const cross = new THREE.Group(); root.add(cross);
  const cx1 = new THREE.Mesh(crossGeo, crossMat), cx2 = new THREE.Mesh(crossGeo, crossMat); cx1.rotation.z = PI / 4; cx2.rotation.z = -PI / 4; cross.add(cx1, cx2);
  const endRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 64).rotateX(-PI / 2), add(0xffd060)); root.add(endRing);
  const endFlash = glowSprite(0xfff0d0, 6, 0); root.add(endFlash);

  // jejak terakhir (bertahan sesudah terjangan selesai)
  const last = { on: false, age: 9, sx: 0, sz: 0, ex: 0, ez: 0, dx: 0, dz: 1, n: 0, key: "" };
  let lastT = 0;
  return {
    root,
    update(g: Game, t: number) {
      const dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t;
      const d0 = g.active === 4 ? g.gilMero?.dash ?? null : null, d = d0 && !d0.ea ? d0 : null, p = g.p, M = GIL_M; // REVISI: terjangan pusaran Ea tak memakai efek Merodach
      if (d) {
        const k = `${d.n}:${d.sx.toFixed(2)}:${d.sz.toFixed(2)}`;
        if (last.key !== k) { last.key = k; last.age = 0; }
        last.on = true; last.sx = d.sx; last.sz = d.sz; last.dx = d.dx; last.dz = d.dz; last.n = d.n;
        last.ex = p.x; last.ez = p.z;
      } else if (last.on) last.age += dt;
      if (!last.on || last.age > 1.3) { root.visible = false; last.on = false; return; }
      root.visible = true;
      const yaw = Math.atan2(last.dx, last.dz);
      const drawing = !!d && d.t < M.draw, du = d ? Math.min(1, d.t / M.draw) : 1;
      const dashU = d ? Math.max(0, Math.min(1, (d.t - M.draw) / M.dash)) : 1;
      const fade = d ? 1 : Math.max(0, 1 - last.age / 1.3), fadeFast = d ? 1 : Math.max(0, 1 - last.age / 0.45);
      // --- segel & cahaya berkumpul saat mencabut
      sigil.position.set(last.sx, 0.09, last.sz); sigil.rotation.y = t * 2.2;
      sigil.scale.setScalar(1.4 + du * 1.8); (sigil.material as THREE.MeshBasicMaterial).opacity = (drawing ? 0.9 * du : 0.7 * (1 - dashU)) * fadeFast;
      const hx = p.x + Math.cos(p.yaw) * 0.55, hz = p.z - Math.sin(p.yaw) * 0.55, hy = p.y + 1.25;
      gather.position.set(hx, hy, hz); gather.material.opacity = drawing ? 0.8 * du : 0; gather.scale.setScalar(1 + du * 2.5);
      for (let i = 0; i < MOTES; i++) {
        const a = (i / MOTES) * TAU + t * 3, r = 2.6 * (1 - ((du + i / MOTES) % 1));
        o.position.set(hx + Math.cos(a) * r, hy + Math.sin(a * 1.7) * r * 0.5, hz + Math.sin(a) * r); o.rotation.set(t * 4, t * 3, 0); o.scale.setScalar(drawing ? 1 : 0.0001); o.updateMatrix(); motes.setMatrixAt(i, o.matrix);
      }
      motes.count = MOTES; motes.instanceMatrix.needsUpdate = true; (motes.material as THREE.MeshBasicMaterial).opacity = drawing ? 0.9 : 0;
      // --- berkas tusukan & sayatan
      const L = Math.hypot(last.ex - last.sx, last.ez - last.sz);
      const showBeam = !drawing && L > 0.2;
      beam.visible = scar.visible = showBeam;
      if (showBeam) {
        beam.position.set(last.sx, 1.2, last.sz); beam.rotation.set(0, yaw, 0);
        const w = 1.1 + (d ? 0.6 * Math.sin(dashU * PI) : 0);
        bA.scale.set(w, 1, L + 1.2); bB.scale.set(w * 0.8, 1, L + 1.2); core.scale.set(1, 1, L + 0.8);
        beamMat.opacity = 0.85 * fadeFast; coreMat.opacity = 0.9 * fadeFast;
        scar.position.set(last.sx, 0.1, last.sz); scar.rotation.set(0, yaw, 0); scar.scale.set(0.9, 1, L + 0.6); scarMat.opacity = 0.8 * fade;
      }
      // --- cincin angin spiral
      rings.forEach((m, i) => {
        const f = (i + 1) / (RINGS + 1), born = f <= Math.max(dashU, d ? 0 : 1);
        m.visible = showBeam && born;
        if (!m.visible) return;
        const age = d ? (dashU - f) * M.dash : (1 - f) * M.dash + last.age;
        m.position.set(last.sx + last.dx * L * f, 1.2, last.sz + last.dz * L * f);
        m.rotation.set(0, yaw, 0); m.rotateX(0); m.lookAt(m.position.x + last.dx, 1.2, m.position.z + last.dz); m.rotateZ(t * 6 + i);
        m.scale.setScalar(0.5 + age * 4.5);
        (m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 - age * 1.6);
      });
      // --- bayangan pedang
      ghosts.forEach((m, i) => {
        const f = 0.2 + i * 0.22, on = showBeam && (d ? dashU > f : true);
        m.visible = on; if (!on) return;
        m.position.set(last.sx + last.dx * L * f, 1.2, last.sz + last.dz * L * f); m.rotation.set(0, yaw, 0);
        ghostMats[i]!.opacity = (0.3 + i * 0.07) * fadeFast;
      });
      // --- akhir: tebasan silang + cincin
      const endAge = d ? -1 : last.age;
      cross.visible = endRing.visible = endAge >= 0;
      if (endAge >= 0) {
        const eu = Math.min(1, endAge / 0.5);
        cross.position.set(last.ex + last.dx * 1.2, 1.3, last.ez + last.dz * 1.2); cross.rotation.set(0, yaw, 0);
        cross.scale.set(0.6 + eu * 0.4, 1, 1); cx1.scale.set(0.7, 5 + eu * 2, 1); cx2.scale.set(0.7, 5 + eu * 2, 1);
        crossMat.opacity = Math.max(0, 1 - eu) * 0.95;
        endRing.position.set(last.ex, 0.1, last.ez); endRing.scale.setScalar(1 + eu * 6); (endRing.material as THREE.MeshBasicMaterial).opacity = (1 - eu) * 0.8;
        endFlash.position.set(last.ex, 1.4, last.ez); endFlash.material.opacity = Math.max(0, 1 - endAge / 0.25) * 0.8;
      } else endFlash.material.opacity = 0;
    },
  };
}