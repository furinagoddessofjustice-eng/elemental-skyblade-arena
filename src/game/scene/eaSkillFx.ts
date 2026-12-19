// FILE BARU: src/game/scene/eaSkillFx.ts
// REVISI — Efek HD JURUS EA Gilgamesh (setelah Raungan Ea), satu gaya dengan grafik Raungan Ea:
//  · E "Ea: Sumbu Badai Dunia": berkas BOR badai spiral merah-hitam lurus dari ujung Ea (pusaran shader berlapis),
//    cincin tekanan bergulung, petir merah & hitam merayap di permukaan berkas, parit cahaya di tanah, kilatan di ujung Ea.
//  · F "Ea: Pilar Pemisah Langit": langit di atas terbelah (awan hitam berputar + celah merah), lingkar peringatan di tanah,
//    pilar topan merah-hitam menghujam dari langit tiap titik, ditutup satu pilar RAKSASA.
// Murni membaca g.gilEaSk (engine) — pool tetap, tidak ada alokasi per frame.
import * as THREE from "three";
import type { Game } from "../engine";
import { GIL_EA_SK } from "../rules";
import { glowSprite } from "./builders";
import { createLightningHD, funnelGeometry, vortexMaterial, type VortexMat } from "./eaHD";
import { eaBasicTip } from "./eaStrikeFx";

const PI = Math.PI, TAU = PI * 2;
const add = (color: number, opacity = 0) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
const sm = (v: number) => { const u = Math.max(0, Math.min(1, v)); return u * u * (3 - 2 * u); };

export function createEaSkillFx() {
  const root = new THREE.Group(); root.name = "ea-skill-fx"; root.visible = false;
  const o = new THREE.Object3D();
  type Layer = { me: THREE.Mesh; m: VortexMat; w: number; op: number };
  const mk = (defs: { m: VortexMat; w: number; op: number; r0: number; pw: number }[], order: number, parent: THREE.Object3D = root) => defs.map((d, i) => {
    const me = new THREE.Mesh(funnelGeometry(d.r0, d.pw), d.m); me.renderOrder = order + i; me.frustumCulled = false; me.visible = false; me.userData["noOutline"] = true; parent.add(me);
    return { me, m: d.m, w: d.w, op: d.op } as Layer;
  });
  const show = (l: Layer, t: number, op: number, end = 1, start = 0) => { l.me.visible = op > 0.004; l.m.uniforms.uTime.value = t; l.m.uniforms.uOp.value = op; l.m.uniforms.uEnd.value = end; l.m.uniforms.uStart.value = start; };
  const hide = (ls: Layer[]) => ls.forEach((l) => { l.me.visible = false; });

  // ===== E: berkas bor badai
  const beam = mk([
    { m: vortexMaterial({ color: 0x0c0004, color2: 0x000000, bands: 3, twist: 7, speed: -2, flow: 2.5, rim: 0.25, dark: true, hard: 0.85 }), w: 1.25, op: 0.8, r0: 0.08, pw: 0.55 },
    { m: vortexMaterial({ color: 0xff1408, color2: 0x7a0006, bands: 4, twist: 8, speed: 3.4, flow: 3, rim: 0.55, hard: 0.9, gain: 1.5 }), w: 1, op: 1, r0: 0.08, pw: 0.55 },
    { m: vortexMaterial({ color: 0x1a0008, color2: 0x000000, bands: 6, twist: 11, speed: 4, flow: 3.5, rim: 0.3, dark: true, hard: 0.9 }), w: 0.85, op: 0.5, r0: 0.08, pw: 0.55 },
    { m: vortexMaterial({ color: 0xff7a3a, color2: 0xff1a08, bands: 8, twist: 14, speed: 6, flow: 5, rim: 0.5, gain: 1.3 }), w: 0.55, op: 0.85, r0: 0.1, pw: 0.6 },
    { m: vortexMaterial({ color: 0xfff2e0, color2: 0xff6a40, bands: 2, twist: 3, speed: 8, flow: 7, rim: 0.12, hard: 0.12, gain: 1.2 }), w: 0.2, op: 0.95, r0: 0.3, pw: 0.8 },
  ], 7);
  // REVISI v14 MEWAH: selubung aura EMAS berpilin di luar bor + cincin emas berputar berlawanan + mahkota aura di Gilgamesh
  const sheath = mk([
    // REVISI v20: selubung luar kini MERAH (emas hanya kilau tipis) — tidak lagi dominan emas
    { m: vortexMaterial({ color: 0xff3a1c, color2: 0x8a0006, bands: 5, twist: 12, speed: -5, flow: 4, rim: 0.8, gain: 1.4 }), w: 1.7, op: 0.3, r0: 0.1, pw: 0.5 },
    { m: vortexMaterial({ color: 0xffb070, color2: 0xff2a10, bands: 9, twist: 18, speed: 7, flow: 6, rim: 0.9, gain: 1.1 }), w: 1.45, op: 0.1, r0: 0.1, pw: 0.5 },
  ], 12);
  const GR = 8;
  const goldRings = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.055, 4, 48), add(0xffd060), GR); goldRings.frustumCulled = false; goldRings.count = 0; root.add(goldRings);
  const crownRings = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 6, 64), add(i === 1 ? 0xff3a20 : 0xffd060)); m.visible = false; root.add(m); return m; });
  const goldHalo = glowSprite(0xff2a12, 7, 0); root.add(goldHalo);
  const RINGS = 12;
  const rings = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.03, 4, 48), add(0xff3a24), RINGS); rings.frustumCulled = false; rings.count = 0; root.add(rings);
  const scarMat = add(0xff2410), scar = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5), scarMat); scar.renderOrder = 2; root.add(scar);
  const muzzle = glowSprite(0xff3018, 6, 0), muzzleCore = glowSprite(0xfff0e0, 2.4, 0), endGlow = glowSprite(0xff2a10, 8, 0);
  root.add(muzzle, muzzleCore, endGlow);
  const shockMat = add(0xffb08a), shock = new THREE.Mesh(new THREE.TorusGeometry(1, 0.04, 6, 96), shockMat); root.add(shock);
  // ===== F: langit terbelah + pilar
  const glowSrc = glowSprite(0xffffff, 1), glowMap = glowSrc.material.map; glowSrc.material.dispose();
  const cloudMat = new THREE.SpriteMaterial({ map: glowMap, color: 0x10020a, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const cloudRed = new THREE.SpriteMaterial({ map: glowMap, color: 0xff1a10, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const CL = 22, clouds = Array.from({ length: CL }, (_, i) => { const sp = new THREE.Sprite(i % 4 === 0 ? cloudRed : cloudMat); sp.visible = false; root.add(sp); return { sp, a: (i / CL) * TAU * 2.3, r: 6 + ((i * 37) % 26), h: (i * 7) % 6, z: 14 + ((i * 13) % 12) }; });
  const rift = glowSprite(0xff2412, 30, 0), riftCore = glowSprite(0xffd0b0, 10, 0); root.add(rift, riftCore);
  const PIL = 10;
  const warnMat = Array.from({ length: PIL }, () => add(0xff2a14)), warns = warnMat.map((m) => { const me = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 64).rotateX(-PI / 2), m); me.visible = false; me.renderOrder = 3; root.add(me); return me; });
  const pillars = Array.from({ length: PIL }, () => {
    const g = new THREE.Group(); g.visible = false; root.add(g);
    const ls = mk([
      { m: vortexMaterial({ color: 0x0a0004, color2: 0x000000, bands: 3, twist: 6, speed: -2.4, flow: 3, rim: 0.3, dark: true, hard: 0.85 }), w: 1.2, op: 0.75, r0: 0.35, pw: 0.6 },
      { m: vortexMaterial({ color: 0xff1a0a, color2: 0x6a0006, bands: 4, twist: 7, speed: 3.6, flow: 4, rim: 0.6, hard: 0.85, gain: 1.5 }), w: 1, op: 1, r0: 0.35, pw: 0.6 },
      { m: vortexMaterial({ color: 0xfff0e0, color2: 0xff5030, bands: 2, twist: 3, speed: 7, flow: 7, rim: 0.12, hard: 0.15, gain: 1.2 }), w: 0.3, op: 0.9, r0: 0.5, pw: 0.8 },
    ], 6, g);
    const flash = glowSprite(0xff5a3a, 10, 0); root.add(flash);
    const ringM = add(0xffb08a), ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 96).rotateX(-PI / 2), ringM); ring.visible = false; root.add(ring);
    // REVISI v14: AWAN PETIR di puncak tiap pilar — pilar lahir dari awan (punya ujung atas), tidak tiba-tiba jatuh dari kosong
    const capD = new THREE.SpriteMaterial({ map: glowMap, color: 0x12020a, transparent: true, opacity: 0, depthWrite: false, fog: false });
    const capR = new THREE.SpriteMaterial({ map: glowMap, color: 0xff2010, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const cap = Array.from({ length: 7 }, (_, j) => { const sp = new THREE.Sprite(j === 0 || j === 4 ? capR : capD); sp.visible = false; sp.renderOrder = 9; root.add(sp); return sp; });
    return { g, ls, flash, ring, ringM, cap, capD, capR, capBolt: 0 };
  });
  const red = createLightningHD(64, 0xff1608, 0xffd6c8); root.add(red.mesh);
  const black = createLightningHD(48, 0x52000a, 0x040001); root.add(black.mesh);
  (black.mesh.material as THREE.ShaderMaterial).blending = THREE.NormalBlending; black.mesh.renderOrder = 11;
  // REVISI E "Laser Pemutus Dunia": petir PUTIH (berpasangan dengan petir hitam) + aura hitam-putih menyelimuti Gilgamesh
  const white = createLightningHD(64, 0xc8d6ff, 0xffffff); root.add(white.mesh);
  const auraW = glowSprite(0xff3a20, 5, 0), auraW2 = glowSprite(0xff1406, 9, 0); root.add(auraW, auraW2);
  const auraD = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0x050507, transparent: true, opacity: 0, depthWrite: false, fog: false })); auraD.userData["noOutline"] = true; root.add(auraD);
  const auraRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 6, 64), add(0xffffff)); root.add(auraRing);
  let boltT = 0,
    groundT = 0;

  const hideAll = () => {
    hide(beam); rings.count = 0; scarMat.opacity = 0; muzzle.material.opacity = muzzleCore.material.opacity = endGlow.material.opacity = 0; shock.visible = false;
    clouds.forEach((c) => { c.sp.visible = false; }); rift.material.opacity = riftCore.material.opacity = 0;
    warns.forEach((w) => { w.visible = false; }); pillars.forEach((p) => { p.g.visible = false; hide(p.ls); p.flash.material.opacity = 0; p.ring.visible = false; p.cap.forEach((c) => { c.visible = false; }); });
    hide(sheath); goldRings.count = 0; crownRings.forEach((m) => { m.visible = false; }); goldHalo.material.opacity = 0;
    auraW.material.opacity = auraW2.material.opacity = 0; (auraD.material as THREE.MeshBasicMaterial).opacity = 0; auraRing.visible = false;
  };
  return {
    root,
    update(g: Game, t: number, dt: number, cam: THREE.Camera) {
      const s = g.gilEaSk;
      if (!s || g.active !== 4) {
        if (root.visible) { hideAll(); red.clear(); black.clear(); white.clear(); }
        root.visible = false; return;
      }
      root.visible = true;
      const p = g.p;
      hideAll();
      boltT -= dt;
      if (s.k === 0) {
        const K = GIL_EA_SK.e, end = K.charge + K.dur;
        const tip = eaBasicTip.ok ? eaBasicTip : { x: p.x + s.dx * 1.6, y: p.y + 1.4, z: p.z + s.dz * 1.6 };
        const ox = tip.x + s.dx * 0.3, oy = tip.y, oz = tip.z + s.dz * 0.3;
        const ch = sm(s.t / K.charge), on = s.t >= K.charge, k0 = s.t - K.charge;
        const grow = on ? 1 - Math.pow(1 - Math.min(1, k0 / 0.3), 3) : 0, fade = s.t > end - 0.35 ? Math.max(0, (end - s.t) / 0.35) : 1;
        // aura hitam-putih membungkus Gilgamesh selama laser
        const ak = ch * fade, cy = p.y + 1.2;
        auraW.position.set(p.x, cy, p.z); auraW.material.opacity = 0.35 * ak * (0.85 + Math.sin(t * 17) * 0.15); auraW.scale.setScalar(4.5 + Math.sin(t * 9) * 0.4);
        auraW2.position.set(p.x, cy, p.z); auraW2.material.opacity = 0.12 * ak; auraW2.scale.setScalar(9);
        auraD.position.set(p.x, cy, p.z); auraD.scale.set(1.25, 1.9, 1.25); (auraD.material as THREE.MeshBasicMaterial).opacity = 0.16 * ak;
        goldHalo.position.set(p.x, cy + 0.4, p.z); goldHalo.material.opacity = 0.14 * ak * (0.8 + Math.sin(t * 13) * 0.2); goldHalo.scale.setScalar(6 + ch * 3 + Math.sin(t * 7) * 0.5);
        // REVISI v20: cincin mahkota & cincin kaki DIHAPUS — diganti aura merah yang berdenyut di sekitar Gilgamesh
        auraW.material.opacity = 0.5 * ak * (0.85 + Math.sin(t * 17) * 0.15); auraW2.material.opacity = 0.22 * ak * (0.9 + Math.sin(t * 6) * 0.1);
        auraRing.visible = false;
        if (boltT <= 0 && ak > 0.2 && Math.random() < 0.5) { const a = Math.random() * TAU, h0 = Math.random() * 2.2; (Math.random() < 0.5 ? white : black).strike(p.x + Math.cos(a) * 0.7, p.y + h0, p.z + Math.sin(a) * 0.7, p.x + Math.cos(a + 0.9) * 1.8, p.y + h0 + (Math.random() - 0.5) * 1.6, p.z + Math.sin(a + 0.9) * 1.8, 0.22, 0.1, 1, 0.14); }
        muzzle.position.set(ox, oy, oz); muzzle.material.opacity = (0.35 + ch * 0.5) * fade; muzzle.scale.setScalar(3 + ch * 4 + Math.sin(t * 30) * 0.6);
        muzzleCore.position.set(ox, oy, oz); muzzleCore.material.opacity = ch * 0.9 * fade; muzzleCore.scale.setScalar(1.4 + ch * 1.8);
        if (!on) {
          // pengisian: listrik merah-hitam berkeretak menyedot ke ujung Ea
          if (boltT <= 0) { boltT = 0.03; const a = Math.random() * TAU, r = 2 + Math.random() * 3; (Math.random() < 0.5 ? white : black).strike(ox + Math.cos(a) * r, oy + (Math.random() - 0.3) * 3, oz + Math.sin(a) * r, ox, oy, oz, 0.3, 0.12, 1, 0.2); }
        } else {
          const LEN = K.len, ex = ox + s.dx * LEN, ey = 1.2, ez = oz + s.dz * LEN;
          const L3 = Math.hypot(ex - ox, ey - oy, ez - oz), ax = (ex - ox) / L3, ay = (ey - oy) / L3, az = (ez - oz) / L3;
          const W = K.w * 1.9 * (0.75 + 0.25 * grow) * (1 + Math.sin(t * 24) * 0.03);
          beam.forEach((l, i) => { l.me.position.set(ox, oy, oz); l.me.lookAt(ex, ey, ez); const w = W * l.w; l.me.scale.set(w, w, L3); show(l, t, l.op * fade * (i === 1 ? 0.88 + Math.sin(t * 30) * 0.12 : 1), Math.max(0.02, grow)); });
          sheath.forEach((l) => { l.me.position.set(ox, oy, oz); l.me.lookAt(ex, ey, ez); const w = W * l.w * (1 + Math.sin(t * 9) * 0.05); l.me.scale.set(w, w, L3); show(l, t, l.op * fade, Math.max(0.02, grow)); });
          {
            let gn = 0;
            for (let r = 0; r < 0; r++) { // REVISI v20: cincin emas di sepanjang laser DIHAPUS
              const f = (1 - ((t * 1.1 + r / GR) % 1)) * grow;
              o.position.set(ox + ax * L3 * f, oy + ay * L3 * f, oz + az * L3 * f); o.lookAt(o.position.x + ax, o.position.y + ay, o.position.z + az); o.rotateZ(-t * 6 - r);
              const rr = W * (0.15 + 0.85 * Math.pow(f, 0.55)) * 1.35; o.scale.set(rr, rr, rr); o.updateMatrix(); goldRings.setMatrixAt(gn++, o.matrix);
            }
            goldRings.count = gn; goldRings.instanceMatrix.needsUpdate = true; (goldRings.material as THREE.MeshBasicMaterial).opacity = 0.5 * fade * (0.8 + Math.sin(t * 15) * 0.2);
          }
          let n = 0;
          for (let r = 0; r < 4; r++) { // REVISI v20: cincin merah dikurangi (12 → 4) & dibuat samar
            const f = ((t * 1.8 + r / 4) % 1) * grow;
            o.position.set(ox + ax * L3 * f, oy + ay * L3 * f, oz + az * L3 * f); o.lookAt(o.position.x + ax, o.position.y + ay, o.position.z + az); o.rotateZ(t * 9 + r);
            const rr = W * (0.12 + 0.88 * Math.pow(f, 0.55)) * 0.95; o.scale.set(rr, rr, rr); o.updateMatrix(); rings.setMatrixAt(n++, o.matrix);
          }
          rings.count = n; rings.instanceMatrix.needsUpdate = true; (rings.material as THREE.MeshBasicMaterial).opacity = 0.16 * fade;
          // REVISI v21: parit merah KOTAK di lantai DIHAPUS — diganti bekas sambaran petir di tanah yang muncul sekilas
          scarMat.opacity = 0;
          groundT -= dt;
          while (groundT <= 0 && fade > 0.15) {
            groundT += 0.035 + Math.random() * 0.04;
            const f = Math.random() * grow, side = (Math.random() - 0.5) * W * 1.6, gl = 1.5 + Math.random() * 3.5, ga = Math.atan2(s.dx, s.dz) + (Math.random() - 0.5) * 2.2;
            const gx0 = p.x + s.dx * LEN * f + -s.dz * side, gz0 = p.z + s.dz * LEN * f + s.dx * side;
            (Math.random() < 0.55 ? red : black).strike(gx0, 0.12, gz0, gx0 + Math.sin(ga) * gl, 0.12, gz0 + Math.cos(ga) * gl, 0.28, 0.16, 2, 0.35);
          }
          endGlow.position.set(ex, ey, ez); endGlow.material.opacity = 0.6 * fade * grow; endGlow.scale.setScalar(W * 3);
          const sk = Math.min(1, k0 / 0.45); shock.visible = sk < 1; shock.position.set(ox, oy, oz); shock.lookAt(ox + ax, oy + ay, oz + az); shock.scale.setScalar(0.5 + sk * 12); shockMat.opacity = (1 - sk) * (1 - sk) * 0.85;
          // petir merah & hitam merayap di permukaan berkas
          const sx = -az, sz = ax;
          const P = (f: number, a: number) => { const rr = W * (0.12 + 0.88 * Math.pow(f, 0.55)) * 0.7; return [ox + ax * L3 * f + sx * Math.cos(a) * rr, Math.max(0.3, oy + ay * L3 * f + Math.sin(a) * rr), oz + az * L3 * f + sz * Math.cos(a) * rr] as const; };
          while (boltT <= 0 && fade > 0.1) {
            boltT += 0.02 + Math.random() * 0.02;
            const f0 = Math.random() * grow * 0.9, f1 = Math.min(grow, f0 + 0.1 + Math.random() * 0.2), a0 = Math.random() * TAU;
            const A = P(f0, a0), B = P(f1, a0 + (Math.random() - 0.5) * 2.4), dark = Math.random() < 0.45;
            (dark ? black : white).strike(A[0], A[1], A[2], B[0], B[1], B[2], dark ? 0.5 : 0.38, 0.14, 1, 0.16);
          }
        }
      } else {
        const K = GIL_EA_SK.f;
        const last = s.pts[s.pts.length - 1], endT = (last?.at ?? 0) + 1.3;
        const skyK = Math.min(1, s.t / 0.5) * Math.max(0, Math.min(1, (endT - s.t) / 0.8));
        // langit terbelah di atas Gilgamesh
        const sx = p.x + s.dx * 10, sz = p.z + s.dz * 10, sy = 30;
        cloudMat.opacity = 0.9 * skyK; cloudRed.opacity = 0.32 * skyK * (0.8 + Math.sin(t * 6) * 0.2);
        clouds.forEach((c, i) => { c.sp.visible = skyK > 0.01; const a = c.a + t * (0.4 + (i % 3) * 0.1); c.sp.position.set(sx + Math.cos(a) * c.r, sy + c.h + c.r * 0.2, sz + Math.sin(a) * c.r); c.sp.scale.setScalar(c.z * 1.3); });
        rift.position.set(sx, sy - 2, sz); rift.material.opacity = 0.5 * skyK * (0.8 + Math.sin(t * 9) * 0.2); rift.scale.setScalar(26 + Math.sin(t * 3) * 2);
        riftCore.position.set(sx, sy - 2, sz); riftCore.material.opacity = 0.5 * skyK; riftCore.scale.setScalar(9);
        s.pts.forEach((pt, i) => {
          const P = pillars[i]; if (!P) return;
          const R = pt.big ? K.bigR : K.r, t0 = pt.at - K.fall, w = warns[i]!;
          // lingkar peringatan merah sebelum pilar jatuh
          const wk = s.t < pt.at ? sm((s.t - (pt.at - K.fall - 0.45)) / 0.45) : 0;
          if (wk > 0) { w.visible = true; w.position.set(pt.x, 0.1, pt.z); w.scale.setScalar(R * (0.4 + wk * 0.6)); warnMat[i]!.opacity = 0.75 * wk * (0.75 + Math.sin(t * 20) * 0.25); }
          // awan petir puncak: menggumpal SEBELUM pilar jatuh, mengikuti target, memudar perlahan setelah pilar selesai
          const top = pt.big ? 42 : 36, age0 = s.t - pt.at, life0 = pt.big ? 1.2 : 0.7;
          const capK = sm((s.t - (t0 - 0.7)) / 0.55) * (age0 > 0 ? Math.max(0, 1 - age0 / (life0 + 0.6)) : 1);
          if (capK > 0.01) {
            const CR = R * (pt.big ? 2.2 : 1.7) + 3;
            P.capD.opacity = 0.92 * capK; P.capR.opacity = 0.45 * capK * (0.7 + Math.sin(t * 11 + i) * 0.3);
            P.cap.forEach((c, j) => { c.visible = true; const a = (j / 7) * TAU + t * (0.6 + (j % 2) * 0.3); const rr = j === 0 ? 0 : CR * (0.45 + (j % 3) * 0.2); c.position.set(pt.x + Math.cos(a) * rr, top + 1.5 + (j % 3) * 0.9, pt.z + Math.sin(a) * rr); c.scale.setScalar(CR * (j === 0 ? 1.6 : 1.1) * (0.8 + 0.2 * capK)); });
            P.capBolt -= dt;
            if (P.capBolt <= 0) { P.capBolt = 0.08 + Math.random() * 0.12; const a = Math.random() * TAU, r1 = CR * (0.3 + Math.random() * 0.6); (Math.random() < 0.55 ? red : black).strike(pt.x + Math.cos(a) * r1, top + 1 + Math.random() * 2, pt.z + Math.sin(a) * r1, pt.x + Math.cos(a + 1.4) * r1 * 0.7, top - 1 - Math.random() * 3, pt.z + Math.sin(a + 1.4) * r1 * 0.7, 0.4, 0.16, 2, 0.15); }
          }
          if (s.t < t0) return;
          const fall = Math.min(1, (s.t - t0) / K.fall), age = s.t - pt.at, life = pt.big ? 1.2 : 0.7;
          const k = age < 0 ? 1 : Math.max(0, 1 - age / life);
          if (k <= 0) return;
          const bot = 0, L = top - bot, W = R * (pt.big ? 1.15 : 0.95) * (age > 0 ? 1 + Math.min(0.3, age * 0.8) : 0.6 + fall * 0.4);
          P.g.visible = true; P.g.position.set(pt.x, top, pt.z); P.g.lookAt(pt.x, bot, pt.z);
          P.ls.forEach((l, j) => { l.me.scale.set(W * l.w, W * l.w, L); show(l, t, l.op * k * (j === 1 ? 0.85 + Math.sin(t * 28) * 0.15 : 1), Math.max(0.02, fall)); });
          if (age >= 0) {
            P.flash.position.set(pt.x, 2, pt.z); P.flash.material.opacity = Math.max(0, 1 - age * 2.5) * (pt.big ? 1 : 0.7); P.flash.scale.setScalar(R * (pt.big ? 5 : 3.5));
            const rk = Math.min(1, age / (pt.big ? 0.7 : 0.45)); P.ring.visible = rk < 1; P.ring.position.set(pt.x, 0.14, pt.z); P.ring.scale.setScalar(R * (0.6 + rk * (pt.big ? 3 : 2))); P.ringM.opacity = (1 - rk) * 0.8;
            if (age < 0.05 + dt) {
              for (let b = 0; b < (pt.big ? 8 : 3); b++) { const a = Math.random() * TAU, r1 = R * (1.2 + Math.random() * 1.6); (b % 2 ? black : red).strike(pt.x, 0.4, pt.z, pt.x + Math.cos(a) * r1, 0.15, pt.z + Math.sin(a) * r1, pt.big ? 0.8 : 0.45, 0.3, 2, 0.14); }
              red.strike(pt.x + (Math.random() - 0.5) * 3, top, pt.z + (Math.random() - 0.5) * 3, pt.x, 0, pt.z, pt.big ? 1.4 : 0.8, 0.3, 3, 0.12);
            }
          }
        });
        if (boltT <= 0 && skyK > 0.3) { boltT = 0.06 + Math.random() * 0.06; const a = Math.random() * TAU, r = 4 + Math.random() * 20; (Math.random() < 0.5 ? red : black).strike(sx + Math.cos(a) * r, sy, sz + Math.sin(a) * r, sx + Math.cos(a + 0.8) * (r * 0.6), sy + (Math.random() - 0.5) * 4, sz + Math.sin(a + 0.8) * (r * 0.6), 0.5, 0.2, 2, 0.2); }
      }
      red.update(dt, cam, 1); black.update(dt, cam, 1); white.update(dt, cam, 1);
    },
  };
}