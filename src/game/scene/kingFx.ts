// Efek Secret Final Boss Gilgamesh: portal GOB & senjata (InstancedMesh, tetap 60 FPS), jerat Enkidu, zona suci & Enuma Elish.
import * as THREE from "three";
import type { Game } from "../engine";
import { KING } from "../rules";
import { PB, box, cone, cyl, glowSprite, mats, sph, tor } from "./builders";

const PI = Math.PI;
const TAU = PI * 2;
const MAX_PORTALS = 40;
const MAX_BLADES = 320;
const Zf = new THREE.Vector3(0, 0, 1);

function add(color: number, opacity: number) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
}
/** Lingkaran sihir emas (tekstur) untuk portal dan peringatan Enkidu. */
function sigilTexture() {
  const S = 256, c = S / 2;
  const cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  x.strokeStyle = "#fff"; x.fillStyle = "#fff";
  const ring = (r: number, w: number) => { x.lineWidth = w; x.beginPath(); x.arc(c, c, r, 0, TAU); x.stroke(); };
  ring(122, 6); ring(108, 2); ring(70, 3); ring(30, 2);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; x.save(); x.translate(c + Math.cos(a) * 90, c + Math.sin(a) * 90); x.rotate(a); x.fillRect(-2, -8, 4, 16); x.restore(); }
  x.lineWidth = 2; x.beginPath();
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * TAU * 5, px = c + Math.cos(a) * 104, py = c + Math.sin(a) * 104; i ? x.lineTo(px, py) : x.moveTo(px, py); }
  x.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createKingFx() {
  const root = new THREE.Group();
  root.name = "king-fx";
  const o = new THREE.Object3D();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const col = new THREE.Color();
  const sigil = sigilTexture();

  // ---------- portal Gate of Babylon ----------
  const portalRing = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.07, 5, 28), add(0xffd25a, 0.95), MAX_PORTALS);
  const portalDisc = new THREE.InstancedMesh(new THREE.CircleGeometry(0.98, 28), new THREE.MeshBasicMaterial({ map: sigil, color: 0xffc23a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), MAX_PORTALS);
  const portalCore = new THREE.InstancedMesh(new THREE.CircleGeometry(0.62, 20), add(0xfff1b8, 0.55), MAX_PORTALS);
  for (const m of [portalRing, portalDisc, portalCore]) { m.frustumCulled = false; m.count = 0; root.add(m); }

  // ---------- senjata emas (pedang, tombak, kapak) ----------
  const sw = new PB()
    .add(box(0.16, 1.5, 0.05), 0xffffff, [0, 0.95, 0])
    .add(cone(0.11, 0.35, 4), 0xffffff, [0, 1.87, 0], [0, PI / 4, 0])
    .add(box(0.55, 0.09, 0.12), 0xffd25a, [0, 0.18, 0])
    .add(cyl(0.04, 0.04, 0.32, 6), 0x8a5a1a, [0, -0.02, 0])
    .add(sph(0.06, 6, 5), 0xffd25a, [0, -0.2, 0])
    .geometry("lit")!;
  sw.rotateX(PI / 2); // ujung menghadap +Z
  const blades = new THREE.InstancedMesh(sw, mats().lit, MAX_BLADES);
  blades.frustumCulled = false; blades.count = 0;
  const trail = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.09, 1, 5).rotateX(PI / 2), add(0xffd25a, 0.55), MAX_BLADES);
  trail.frustumCulled = false; trail.count = 0;
  // penanda jatuhnya senjata di lantai
  const mark = new THREE.InstancedMesh(new THREE.RingGeometry(0.75, 1, 20).rotateX(-PI / 2), add(0xffb43a, 0.7), MAX_BLADES);
  mark.frustumCulled = false; mark.count = 0;
  root.add(blades, trail, mark);

  // ---------- Jerat Enkidu ----------
  const enk = new THREE.Group(); root.add(enk);
  const enkCircle = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: sigil, color: 0xffcc44, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const enkFill = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), add(0xffb020, 0.25));
  const enkRing = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 64).rotateX(-PI / 2), add(0xfff0a0, 0.95));
  enkCircle.position.y = 0.06; enkFill.position.y = 0.07; enkRing.position.y = 0.08;
  enk.add(enkCircle, enkFill, enkRing);
  const LINKS = 16, CHAINS = 8;
  const links = new THREE.InstancedMesh(new THREE.TorusGeometry(0.14, 0.035, 5, 10), new THREE.MeshToonMaterial({ color: 0xe9c25a, emissive: 0x6b4a10, gradientMap: mats().grad }), LINKS * CHAINS);
  links.frustumCulled = false; links.count = 0;
  root.add(links);

  // ---------- Enuma Elish: zona suci & pusaran Ea ----------
  const safe = new THREE.Group(); root.add(safe);
  const safeDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: sigil, color: 0x6fd8ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const safeRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1, 64).rotateX(-PI / 2), add(0xffe08a, 1));
  const safeWall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 7, 48, 1, true), add(0x7fd4ff, 0.22));
  safeDisc.position.y = 0.09; safeRing.position.y = 0.1; safeWall.position.y = 3.5;
  const safeGlow = glowSprite(0xbfe9ff, 8, 0.45); safeGlow.position.y = 2;
  safe.add(safeDisc, safeRing, safeWall, safeGlow);
  const danger = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 128).rotateX(-PI / 2), add(0xff2a1a, 0.9));
  danger.position.y = 0.12; root.add(danger);
  const dangerFill = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-PI / 2), add(0xff1a0a, 0.12));
  dangerFill.position.y = 0.04; root.add(dangerFill);
  const vortex = new THREE.Group(); root.add(vortex);
  const vMats = [add(0xff2a14, 0.55), new THREE.MeshBasicMaterial({ color: 0x120204, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, fog: false }), add(0xff7a3a, 0.35)];
  const vParts = vMats.map((m, i) => { const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.4 + i * 0.5, 2.4 + i * 1.2, 26, 24, 6, true), m); mesh.position.y = 13; vortex.add(mesh); return mesh; });
  const vGlow = glowSprite(0xff2a14, 14, 0.6); vGlow.position.y = 6; vortex.add(vGlow);
  // aura emas raja
  const aura = glowSprite(0xffcc55, 7, 0.0); root.add(aura);

  function update(g: Game, t: number) {
    const k = g.king;
    root.visible = !!k;
    if (!k) return;
    const boss = g.enemies.find((e) => e.kind === 2 && e.boss === 7 && !e.dead);

    // portal
    let n = 0;
    for (const p of k.portals) {
      if (n >= MAX_PORTALS || p.open < 0.02) continue;
      v.set(p.ax, p.ay, p.az).normalize();
      q.setFromUnitVectors(Zf, v);
      o.position.set(p.x, p.y, p.z);
      o.quaternion.copy(q);
      o.scale.setScalar(1.25 * p.open);
      o.updateMatrix();
      portalRing.setMatrixAt(n, o.matrix);
      o.rotateZ(t * 2 + n);
      o.updateMatrix();
      portalDisc.setMatrixAt(n, o.matrix);
      o.scale.setScalar(1.25 * p.open * (0.85 + Math.sin(t * 9 + n) * 0.12));
      o.updateMatrix();
      portalCore.setMatrixAt(n, o.matrix);
      n++;
    }
    for (const m of [portalRing, portalDisc, portalCore]) { m.count = n; m.instanceMatrix.needsUpdate = true; }

    // senjata, jejak cahaya & penanda lantai
    let nb = 0, nm = 0;
    for (const b of k.blades) {
      if (nb >= MAX_BLADES) break;
      if (b.stuck > 0) {
        v.set(b.vx, b.vy, b.vz).normalize();
        o.position.set(b.x - v.x * 0.6, b.y + 0.9 * Math.min(1, -v.y), b.z - v.z * 0.6);
      } else {
        v.set(b.vx, b.vy, b.vz).normalize();
        o.position.set(b.x, b.y, b.z);
      }
      o.quaternion.setFromUnitVectors(Zf, v);
      o.scale.setScalar(b.stuck > 0 ? Math.min(1, b.stuck / 0.25) * 1.4 : 1.4);
      o.updateMatrix();
      blades.setMatrixAt(nb, o.matrix);
      blades.setColorAt(nb, col.set(b.v === 0 ? 0xffe08a : b.v === 1 ? 0xf2f2ff : 0xffb84a));
      if (b.stuck <= 0) {
        o.position.set(b.x - v.x * 1.4, b.y - v.y * 1.4, b.z - v.z * 1.4);
        o.scale.set(1, 1, 3);
        o.updateMatrix();
        trail.setMatrixAt(nb, o.matrix);
        if (nm < MAX_BLADES) {
          const k2 = Math.min(1, b.t / b.life);
          o.position.set(b.tx, 0.05, b.tz);
          o.quaternion.identity();
          o.scale.setScalar((b.focus ? 0.7 : KING.gate.hitR) * (0.4 + k2 * 0.6));
          o.updateMatrix();
          mark.setMatrixAt(nm++, o.matrix);
        }
      } else {
        o.scale.setScalar(0); o.updateMatrix(); trail.setMatrixAt(nb, o.matrix);
      }
      nb++;
    }
    blades.count = trail.count = nb; mark.count = nm;
    blades.instanceMatrix.needsUpdate = trail.instanceMatrix.needsUpdate = mark.instanceMatrix.needsUpdate = true;
    if (blades.instanceColor) blades.instanceColor.needsUpdate = true;

    // Enkidu
    const en = k.enkidu;
    enk.visible = !!en && (!en.resolved || en.bind > 0);
    let nl = 0;
    if (en) {
      const r = KING.enkidu.r;
      enk.position.set(en.x, 0, en.z);
      enk.scale.setScalar(r);
      const warnK = Math.min(1, en.t / KING.enkidu.warn);
      enkCircle.rotation.y = t * 1.5;
      enkFill.scale.setScalar(en.resolved ? 1 : warnK);
      (enkRing.material as THREE.MeshBasicMaterial).opacity = 0.6 + Math.sin(t * 18) * 0.35;
      if (en.bind > 0) {
        const px = g.p.x, py = g.p.y + 1, pz = g.p.z;
        const tight = Math.min(1, (KING.enkidu.bind - en.bind) / 0.25);
        for (let c = 0; c < CHAINS; c++) {
          const a = (c / CHAINS) * TAU + 0.3;
          const ax = px + Math.cos(a) * 4.2, ay = c % 2 ? 3.2 : 0.1, az = pz + Math.sin(a) * 4.2;
          for (let i = 0; i < LINKS; i++) {
            const s = (i / LINKS) * tight;
            o.position.set(ax + (px - ax) * s, ay + (py - ay) * s + Math.sin(s * PI) * 0.3, az + (pz - az) * s);
            v.set(px - ax, py - ay, pz - az).normalize();
            o.quaternion.setFromUnitVectors(Zf, v);
            o.rotateZ(i % 2 ? PI / 2 : 0);
            o.scale.setScalar(1);
            o.updateMatrix();
            links.setMatrixAt(nl++, o.matrix);
          }
        }
      }
    }
    links.count = nl; links.instanceMatrix.needsUpdate = true;

    // Enuma Elish
    const ea = k.enuma;
    safe.visible = !!ea;
    danger.visible = dangerFill.visible = !!ea && !ea.done;
    vortex.visible = !!ea || (k.phase2 && !!boss && k.exhaust <= 0);
    if (ea) {
      const sr = KING.enuma.safeR;
      safe.position.set(ea.sx, 0, ea.sz);
      safe.scale.set(sr, 1, sr);
      safeDisc.rotation.y = -t * 0.8;
      (safeWall.material as THREE.MeshBasicMaterial).opacity = 0.16 + Math.sin(t * 6) * 0.06;
      const ch = Math.min(1, ea.t / KING.enuma.charge);
      danger.scale.setScalar(27.5);
      dangerFill.scale.setScalar(27.5);
      (dangerFill.material as THREE.MeshBasicMaterial).opacity = 0.06 + ch * 0.16 + Math.sin(t * 10) * 0.03;
      vortex.position.set(ea.x, 0, ea.z);
      vortex.scale.set(0.4 + ch * 1.1, 0.5 + ch * 0.8, 0.4 + ch * 1.1);
    } else if (boss) {
      vortex.position.set(boss.x, 0, boss.z);
      vortex.scale.set(0.12, 0.12, 0.12);
    }
    vParts.forEach((m, i) => { m.rotation.y = t * (i % 2 ? -6 : 8); });

    if (boss) {
      aura.position.set(boss.x, boss.y + 2.6, boss.z);
      aura.material.opacity = k.exhaust > 0 ? 0.08 : 0.28 + Math.sin(t * 3) * 0.06;
      aura.material.color.setHex(k.phase2 ? 0xff5a3a : 0xffcc55);
    }
  }
  return { root, update };
}