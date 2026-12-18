// REVISI GYM MODE — ADU KEKUATAN Gilgamesh vs Enkidu (ala Fate/strange Fake). Murni membaca g.practice.clash.
//  Fase Gate: ribuan portal Gate of Babylon di langit di BELAKANG Gilgamesh vs ratusan portal Age of Babylon di tanah sekitar
//  Enkidu. Senjata dari dua sisi melesat (milik Enkidu melesat KE ATAS dulu baru berbelok), BERTABRAKAN di udara, lalu jatuh
//  dan MENANCAP di tanah tanpa aura. Fase Enuma: Ea full power (pusaran merah-hitam-emas) dari langit vs Enuma Elish Enkidu
//  (pusaran emas-giok) dari tanah, beradu di titik tengah, lalu LEDAKAN dahsyat seluas arena.
import * as THREE from "three";
import type { Game } from "../engine";
import { clashHeight } from "../engine";
import { ENKIDU } from "../rules";
import { glowSprite, mats } from "./builders";
import { treasureGeometries } from "./treasury";
import { createGobPortalSet } from "./gobPortal";
import { gateTexture } from "./enkiduFx";
import { createLightningHD, funnelGeometry, vortexMaterial } from "./eaHD";

const TAU = Math.PI * 2;
const sm = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
const add = (c: number, o = 0) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });

export function createClashFx() {
  const root = new THREE.Group();
  root.name = "clash-fx";
  root.visible = false;
  const C = ENKIDU.clash;
  const NG = C.portalsGil, NE = C.portalsEnk, NW = Math.ceil(C.rate * C.gate);
  const gob = createGobPortalSet(root, NG);
  // portal Enkidu: sigil giok-emas datar di tanah
  const eMat = new THREE.MeshBasicMaterial({ map: gateTexture(), transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
  const ePortals = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), eMat, NE);
  ePortals.frustumCulled = false; ePortals.count = 0; ePortals.renderOrder = 3; root.add(ePortals);
  // senjata harta: 4 bentuk, badan + halo (aura) emas (Gilgamesh) / giok (Enkidu)
  const TG = treasureGeometries(), WI = [0, 1, 2, 3].map((i) => i % TG.length);
  const CAP = 900;
  const wBody = WI.map((i) => { const m = new THREE.InstancedMesh(TG[i]!, mats().lit, CAP); m.frustumCulled = false; m.count = 0; root.add(m); return m; });
  const wN = WI.map(() => 0);
  const glowMap = (() => { const s = glowSprite(0xffffff, 1); const m = s.material.map; s.material.dispose(); return m; })();
  const haloMat = (c: number, o: number) => new THREE.MeshBasicMaterial({ map: glowMap, color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
  const quad = new THREE.PlaneGeometry(1, 1);
  const mkH = (c: number, o: number, n: number) => { const m = new THREE.InstancedMesh(quad, haloMat(c, o), n); m.frustumCulled = false; m.count = 0; m.renderOrder = 7; root.add(m); return m; };
  const haloG = mkH(0xffd257, 0.65, 500), haloE = mkH(0x6dffb0, 0.6, 500), spark = mkH(0xfff6d8, 0.95, 260);
  let nG = 0, nE = 0, nS = 0;
  // beam Enuma Elish
  const fGeo = funnelGeometry(0.45, 0.6, 64, 40);
  const eaMat = vortexMaterial({ color: 0xff2a14, color2: 0xffd257, bands: 5, twist: 6, speed: 2.6, flow: 3, rim: 0.4, hard: 0.6, gain: 1.4 });
  const eaDark = vortexMaterial({ color: 0x20000a, color2: 0x5a0010, bands: 3, twist: -4, speed: 1.8, flow: 2, rim: 0.3, dark: true });
  const enMat = vortexMaterial({ color: 0xffe08a, color2: 0x46f08e, bands: 6, twist: -7, speed: 2.8, flow: 3, rim: 0.4, hard: 0.6, gain: 1.4 });
  const eaBeam = new THREE.Mesh(fGeo, eaMat), eaBeam2 = new THREE.Mesh(fGeo, eaDark), enBeam = new THREE.Mesh(fGeo, enMat);
  const coreGeo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  const eaCore = new THREE.Mesh(coreGeo, add(0xfff0d0)), enCore = new THREE.Mesh(coreGeo, add(0xfff8c8));
  for (const m of [eaBeam, eaBeam2, enBeam, eaCore, enCore]) { m.frustumCulled = false; m.renderOrder = 8; root.add(m); }
  const eaOrb = glowSprite(0xff3a20, 1, 0), enOrb = glowSprite(0x8dffc0, 1, 0), hitGlow = glowSprite(0xfff4d0, 1, 0), hitGlow2 = glowSprite(0xffb040, 1, 0);
  root.add(eaOrb, enOrb, hitGlow, hitGlow2);
  const enRing = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: eMat.map, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }));
  root.add(enRing);
  // ledakan dahsyat
  const boomA = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), add(0xfff2c0)), boomB = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), add(0xff3010));
  const boomRing = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 96).rotateX(-Math.PI / 2), add(0xffe08a)), boomRing2 = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 96).rotateX(-Math.PI / 2), add(0x6dffb0));
  for (const m of [boomA, boomB, boomRing, boomRing2]) { m.frustumCulled = false; m.renderOrder = 9; root.add(m); }
  const bolts = createLightningHD(48, 0xff2010, 0xfff0e8), boltsG = createLightningHD(32, 0x40ff90, 0xfffbe0);
  root.add(bolts.mesh, boltsG.mesh);
  const o = new THREE.Object3D(), camQ = new THREE.Quaternion(), dir = new THREE.Vector3(), fwd = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion();
  const G = new THREE.Vector3(), E = new THREE.Vector3(), X = new THREE.Vector3(), tip = new THREE.Vector3();
  let seed = 0;
  const h = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233 + seed * 0.001) * 43758.5453; return v - Math.floor(v); };
  const halo = (m: THREE.InstancedMesh, n: number, x: number, y: number, z: number, s: number) => {
    if (n >= m.instanceMatrix.count) return n;
    o.position.set(x, y, z); o.quaternion.copy(camQ); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(n, o.matrix); return n + 1;
  };
  const weapon = (v: number, x: number, y: number, z: number, dx: number, dy: number, dz: number, sc: number) => {
    const k = v % WI.length, n = wN[k]!;
    if (n >= CAP) return;
    dir.set(dx, dy, dz); if (dir.lengthSq() < 1e-6) dir.set(0, -1, 0); dir.normalize();
    q.setFromUnitVectors(fwd, dir);
    o.position.set(x, y, z); o.quaternion.copy(q); o.scale.setScalar(sc); o.updateMatrix();
    wBody[k]!.setMatrixAt(n, o.matrix); wN[k] = n + 1;
  };
  let boltT = 0;
  return {
    root,
    update(g: Game, t: number, dt: number, cam: THREE.Camera) {
      const c = g.practice?.clash;
      if (!c || c.ph === 0) { if (root.visible) { bolts.clear(); boltsG.clear(); } root.visible = false; return; }
      root.visible = true;
      cam.getWorldQuaternion(camQ);
      seed = c.seed;
      const gy = clashHeight(c);
      G.set(c.gx, gy + 1.5, c.gz); E.set(c.ex, 0, c.ez);
      const lx = E.x - G.x, lz = E.z - G.z, ll = Math.hypot(lx, lz) || 1, ux = lx / ll, uz = lz / ll, sx = -uz, sz = ux;
      for (let i = 0; i < wN.length; i++) wN[i] = 0;
      nG = nE = nS = 0;
      // ---------------- FASE GATE vs AGE ----------------
      const gT = c.ph === 1 ? c.t - C.rise * 0.5 : c.ph >= 2 ? 99 : -1;
      const gateOpen = c.ph === 1 ? sm((c.t - C.rise * 0.3) / 1) : c.ph === 2 ? 1 - sm(c.t / 0.8) : 0;
      gob.begin();
      if (gateOpen > 0.01) {
        for (let i = 0; i < NG; i++) {
          const a = h(i, 1), b = h(i, 2), stg = sm((gateOpen * 1.6 - h(i, 3) * 0.6));
          if (stg <= 0.01) continue;
          const side = (a - 0.5) * 64, up = 6 + b * 44, back = 5 + h(i, 4) * 16 + Math.abs(side) * 0.12;
          o.position.set(G.x - ux * back + sx * side, up, G.z - uz * back + sz * side);
          o.lookAt(E.x + sx * side * 0.3, 8, E.z + sz * side * 0.3);
          gob.add(o, (0.9 + h(i, 5) * 0.7) * stg, t, i);
        }
      }
      gob.end();
      // portal Enkidu di tanah
      let ne = 0;
      const eOpen = gateOpen;
      if (eOpen > 0.01) {
        for (let i = 0; i < NE; i++) {
          const a = h(i, 7) * TAU, r = 3 + Math.sqrt(h(i, 8)) * 34, stg = sm(eOpen * 1.6 - h(i, 9) * 0.6);
          if (stg <= 0.01) continue;
          const cx = E.x - ux * 6, cz = E.z - uz * 6;
          o.position.set(cx + Math.cos(a) * r, 0.06 + (i % 5) * 0.002, cz + Math.sin(a) * r * 0.8);
          o.quaternion.identity(); o.rotateY(t * (i % 2 ? 1.2 : -1.2) + i);
          o.scale.setScalar((0.9 + h(i, 10) * 0.6) * stg); o.updateMatrix();
          ePortals.setMatrixAt(ne++, o.matrix);
        }
      }
      ePortals.count = ne; ePortals.instanceMatrix.needsUpdate = true; eMat.opacity = 0.9;
      // senjata beradu
      if (gT > -0.5) {
        const fly = C.fly, fall = 0.45, linger = c.ph === 1 ? 99 : Math.max(0, 3 - (c.ph === 2 ? c.t : 3));
        const mx = G.x + (E.x - G.x) * (0.5 + c.power * 0.15), mz = G.z + (E.z - G.z) * (0.5 + c.power * 0.15);
        for (let i = 0; i < NW; i++) {
          const ts = i / C.rate, lt = gT - ts;
          if (lt < 0) break;
          const tEnd = fly + fall;
          if (lt > tEnd + linger) continue;
          // titik tabrakan
          const cxp = mx + sx * (h(i, 11) - 0.5) * 60 + ux * (h(i, 12) - 0.5) * 10, cyp = 5 + h(i, 13) * 20, czp = mz + sz * (h(i, 11) - 0.5) * 60 + uz * (h(i, 12) - 0.5) * 10;
          const gi = Math.floor(h(i, 14) * NG), ei = Math.floor(h(i, 15) * NE);
          // asal Gilgamesh (portal langit)
          const ga = h(gi, 1), gb = h(gi, 2), gside = (ga - 0.5) * 64, gback = 5 + h(gi, 4) * 16 + Math.abs(gside) * 0.12;
          const g0x = G.x - ux * gback + sx * gside, g0y = 6 + gb * 44, g0z = G.z - uz * gback + sz * gside;
          // asal Enkidu (portal tanah) → melesat ke atas dulu
          const ea2 = h(ei, 7) * TAU, er = 3 + Math.sqrt(h(ei, 8)) * 34, ecx = E.x - ux * 6, ecz = E.z - uz * 6;
          const e0x = ecx + Math.cos(ea2) * er, e0z = ecz + Math.sin(ea2) * er * 0.8, rh = 5 + h(i, 16) * 7;
          const v = i % WI.length;
          if (lt < fly) {
            const u = lt / fly, ue = u * u * (3 - 2 * u) * 0.3 + u * 0.7;
            // Gilgamesh: lurus dari portal
            const x1 = g0x + (cxp - g0x) * ue, y1 = g0y + (cyp - g0y) * ue, z1 = g0z + (czp - g0z) * ue;
            weapon(v, x1, y1, z1, cxp - g0x, cyp - g0y, czp - g0z, 1.25);
            nG = halo(haloG, nG, x1, y1, z1, 2.2);
            // Enkidu: bezier — naik dulu, baru berbelok ke titik tabrakan
            const a = (1 - u) * (1 - u), m = 2 * (1 - u) * u, b2 = u * u;
            const ay = Math.max(rh, cyp * 0.4) + rh;
            const x2 = a * e0x + m * e0x + b2 * cxp, y2 = a * 0 + m * ay + b2 * cyp, z2 = a * e0z + m * e0z + b2 * czp;
            const dx2 = 2 * (1 - u) * (0) + 2 * u * (cxp - e0x), dy2 = 2 * (1 - u) * ay + 2 * u * (cyp - ay), dz2 = 2 * u * (czp - e0z);
            weapon(v + 1, x2, y2, z2, dx2, dy2, dz2, 1.15);
            nE = halo(haloE, nE, x2, y2, z2, 2);
          } else {
            const lf = lt - fly;
            if (lf < 0.22) nS = halo(spark, nS, cxp, cyp, czp, (1 - lf / 0.22) * 5.5 + 1);
            // jatuh & menancap — aura hilang
            for (let s = 0; s < 2; s++) {
              const ox = (h(i, 17 + s) - 0.5) * 4, oz = (h(i, 19 + s) - 0.5) * 4;
              const tx = cxp + ox, tz = czp + oz, uu = Math.min(1, lf / fall);
              const tilt = 0.25 + h(i, 21 + s) * 0.3, ta = h(i, 23 + s) * TAU;
              const dx = Math.cos(ta) * tilt, dz = Math.sin(ta) * tilt;
              if (uu < 1) weapon(v + s, cxp + (tx - cxp) * uu, cyp * (1 - uu * uu) + 0.3, czp + (tz - czp) * uu, dx * uu, -1, dz * uu, 1.2);
              else weapon(v + s, tx + dx * 0.6, 0.55, tz + dz * 0.6, dx, -1, dz, 1.2);
            }
          }
        }
        boltT -= dt;
        if (c.ph === 1 && c.t > C.rise && boltT <= 0) {
          boltT = 0.07;
          const a = Math.random();
          const x0 = mx + sx * (a - 0.5) * 60, z0 = mz + sz * (a - 0.5) * 60, y0 = 8 + Math.random() * 16;
          (Math.random() < 0.5 ? bolts : boltsG).strike(x0, y0, z0, x0 + (Math.random() - 0.5) * 8, y0 + (Math.random() - 0.5) * 8, z0 + (Math.random() - 0.5) * 8, 0.35, 0.12, 2, 0.2);
        }
      }
      for (let i = 0; i < wN.length; i++) { wBody[i]!.count = wN[i]!; wBody[i]!.instanceMatrix.needsUpdate = true; }
      for (const [m, n] of [[haloG, nG], [haloE, nE], [spark, nS]] as const) { m.count = n; m.instanceMatrix.needsUpdate = true; }
      // ---------------- FASE ENUMA ELISH vs ENUMA ELISH ----------------
      const charge = c.ph === 3 ? sm(c.t / C.charge) : c.ph === 4 ? 1 : c.ph === 5 ? 1 - sm(c.t / 0.5) : 0;
      const push = c.ph === 4 ? sm(c.t / 0.5) : c.ph === 5 ? 1 - sm(c.t / 0.4) : 0;
      tip.set(G.x + ux * 2.5, G.y + 1, G.z + uz * 2.5);
      eaOrb.position.copy(tip); eaOrb.scale.setScalar(4 + charge * 14 + Math.sin(t * 30) * 0.6); eaOrb.material.opacity = charge * 0.85;
      enOrb.position.set(E.x, 1.5, E.z); enOrb.scale.setScalar(5 + charge * 16); enOrb.material.opacity = charge * 0.8;
      enRing.position.set(E.x, 0.08, E.z); enRing.rotation.y = t * 1.5; enRing.scale.setScalar(4 + charge * 14); (enRing.material as THREE.MeshBasicMaterial).opacity = charge * 0.9;
      const share = 0.5 + c.power * 0.2 - (c.ph === 4 ? Math.sin(t * 7) * 0.03 : 0);
      X.set(tip.x + (E.x - tip.x) * share, tip.y + (1.5 - tip.y) * share, tip.z + (E.z - tip.z) * share);
      const showBeam = push > 0.01;
      for (const m of [eaBeam, eaBeam2, enBeam, eaCore, enCore]) m.visible = showBeam;
      if (showBeam) {
        const Lg = tip.distanceTo(X), Le = Math.hypot(X.x - E.x, X.y - 1.5, X.z - E.z), Rg = 5.5 * push, Re = 5 * push;
        eaBeam.position.copy(tip); eaBeam.lookAt(X); eaBeam.scale.set(Rg, Rg, Lg);
        eaBeam2.position.copy(tip); eaBeam2.quaternion.copy(eaBeam.quaternion); eaBeam2.scale.set(Rg * 1.25, Rg * 1.25, Lg);
        eaCore.position.copy(tip); eaCore.quaternion.copy(eaBeam.quaternion); eaCore.scale.set(Rg * 0.28, Rg * 0.28, Lg);
        enBeam.position.set(E.x, 1.5, E.z); enBeam.lookAt(X); enBeam.scale.set(Re, Re, Le);
        enCore.position.copy(enBeam.position); enCore.quaternion.copy(enBeam.quaternion); enCore.scale.set(Re * 0.3, Re * 0.3, Le);
        for (const m of [eaMat, eaDark, enMat]) { m.uniforms.uTime.value = t; m.uniforms.uOp.value = push * (m === eaDark ? 0.55 : 0.95); }
        (eaCore.material as THREE.MeshBasicMaterial).opacity = (enCore.material as THREE.MeshBasicMaterial).opacity = 0.75 * push;
        boltT -= dt;
        if (boltT <= 0) {
          boltT = 0.04;
          const a = Math.random() * TAU, r = 6 + Math.random() * 10;
          bolts.strike(X.x, X.y, X.z, X.x + Math.cos(a) * r, X.y + (Math.random() - 0.3) * r, X.z + Math.sin(a) * r, 0.5, 0.1, 3, 0.2);
          boltsG.strike(X.x, X.y, X.z, X.x - Math.cos(a) * r, X.y + (Math.random() - 0.5) * r, X.z - Math.sin(a) * r, 0.45, 0.1, 2, 0.2);
        }
      } else if (c.ph === 3 && Math.random() < dt * 25) {
        bolts.strike(tip.x, tip.y, tip.z, tip.x + (Math.random() - 0.5) * 14, tip.y + Math.random() * 10, tip.z + (Math.random() - 0.5) * 14, 0.35, 0.12, 2, 0.2);
        boltsG.strike(E.x + (Math.random() - 0.5) * 10, 0.2, E.z + (Math.random() - 0.5) * 10, E.x, 3 + Math.random() * 4, E.z, 0.35, 0.12, 2, 0.2);
      }
      hitGlow.position.copy(X); hitGlow2.position.copy(X);
      hitGlow.scale.setScalar(push * (16 + Math.sin(t * 40) * 3)); hitGlow.material.opacity = push * 0.95;
      hitGlow2.scale.setScalar(push * 30); hitGlow2.material.opacity = push * 0.5;
      // ---------------- LEDAKAN ----------------
      const bt = c.ph === 5 ? c.t : -1;
      const bk = bt < 0 ? 0 : sm(bt / 0.9);
      const bf = bt < 0 ? 0 : 1 - sm((bt - 0.5) / (C.boom - 0.5));
      for (const m of [boomA, boomB, boomRing, boomRing2]) m.visible = bt >= 0 && bf > 0.01;
      if (bt >= 0) {
        const cx = (G.x + E.x) / 2, cz = (G.z + E.z) / 2;
        boomA.position.set(cx, 4, cz); boomA.scale.setScalar(4 + bk * C.boomR * 0.45);
        boomB.position.set(cx, 4, cz); boomB.scale.setScalar(6 + bk * C.boomR * 0.6);
        (boomA.material as THREE.MeshBasicMaterial).opacity = 0.55 * bf * (1 - bk * 0.45); (boomB.material as THREE.MeshBasicMaterial).opacity = 0.3 * bf;
        boomRing.position.set(cx, 0.2, cz); boomRing.scale.setScalar(5 + sm(bt / 1.4) * C.boomR); (boomRing.material as THREE.MeshBasicMaterial).opacity = 0.9 * bf;
        boomRing2.position.set(cx, 0.15, cz); boomRing2.scale.setScalar(3 + sm(bt / 1.9) * C.boomR * 0.8); (boomRing2.material as THREE.MeshBasicMaterial).opacity = 0.7 * bf;
      }
      bolts.update(dt, cam, 1); boltsG.update(dt, cam, 1);
    },
  };
}