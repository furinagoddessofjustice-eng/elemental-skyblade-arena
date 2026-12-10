// Efek Secret Final Boss Gilgamesh: portal GOB & senjata (InstancedMesh, tetap 60 FPS), jerat Enkidu, zona suci & Enuma Elish.
import * as THREE from "three";
import type { Game } from "../engine";
import { KING } from "../rules";
import { PB, box, cone, crystal, cyl, glowSprite, mats, oct, shard, tor } from "./builders";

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

  // ---------- Gate of Babylon: geometri sama persis dengan skill Gilgamesh yang bisa dimainkan ----------
  const GOLD = 0xffd257, PALE = 0xfff4c8, DEEP = 0xd99a2a;
  const Z0: [number, number, number] = [0, 0, 0];
  const geoOf = (b: PB, kind: "lit" | "glow" = "lit") => { const geo = b.geometry(kind); if (!geo) throw new Error("Missing Gilgamesh geometry"); return geo; };
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; root.add(m); return m; };
  const portalGeo = geoOf(new PB().add(tor(1, 0.11, TAU, 28), GOLD, Z0, Z0, 1, "glow").add(tor(0.72, 0.04, TAU, 24), PALE, Z0, Z0, 1, "glow").add(tor(0.45, 0.03, TAU, 20), GOLD, Z0, Z0, 1, "glow"), "glow");
  const portalRing = inst(portalGeo, mats().glow, MAX_PORTALS);
  const portalDisc = inst(new THREE.CircleGeometry(0.95, 24), add(0xffc94a, 0.6), MAX_PORTALS);
  const bloomSrc = glowSprite(GOLD, 1);
  const portalCore = inst(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: bloomSrc.material.map, color: GOLD, transparent: true, opacity: 0.48, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), MAX_PORTALS);
  bloomSrc.material.dispose();

  // ---------- harta senjata GOB: pedang, tombak, pedang bergelombang, kapak (sama dengan in-game) ----------
  const weaponGeos = [
    new PB().add(box(0.2, 0.04, 1.5), PALE, [0, 0, 0.55]).aim(shard(0.2, 0.35, 0.3), PALE, [0, 0, 1.3], [0, 0, 1]).add(box(0.06, 0.06, 1.4), GOLD, [0, 0, 0.55]).add(box(0.55, 0.08, 0.08), GOLD, [0, 0, -0.22]).add(cyl(0.035, 0.035, 0.4, 5), DEEP, [0, 0, -0.45], [PI / 2, 0, 0]).add(oct(0.07), 0xff4a3a, [0, 0, -0.68]),
    new PB().add(cyl(0.035, 0.035, 2.2, 5), GOLD, Z0, [PI / 2, 0, 0]).aim(crystal(0.12, 0.7, 4, 0.2), PALE, [0, 0, 1.05], [0, 0, 1]).add(tor(0.12, 0.02, TAU, 10), DEEP, [0, 0, 1]).aim(shard(0.12, 0.3), GOLD, [0, 0, 1.05], [0.7, 0, -1]).aim(shard(0.12, 0.3), GOLD, [0, 0, 1.05], [-0.7, 0, -1]),
    (() => { const b = new PB().add(cyl(0.035, 0.035, 0.4, 5), DEEP, [0, 0, -0.55], [PI / 2, 0, 0]).add(box(0.4, 0.07, 0.07), GOLD, [0, 0, -0.33]); for (let i = 0; i < 6; i++) b.add(box(0.2 - i * 0.015, 0.035, 0.3), i % 2 ? PALE : 0xffe6a0, [i * i * 0.012, 0, -0.15 + i * 0.27], [0, i * 0.09, 0]); return b; })(),
    new PB().add(cyl(0.04, 0.04, 1.8, 5), DEEP, Z0, [PI / 2, 0, 0]).add(cyl(0.38, 0.38, 0.05, 12), PALE, [0.25, 0, 0.75], Z0, [1, 1, 0.75]).add(cyl(0.38, 0.38, 0.05, 12), PALE, [-0.25, 0, 0.75], Z0, [1, 1, 0.75]).add(oct(0.1), GOLD, [0, 0, 0.75]).aim(cone(0.06, 0.3, 4), GOLD, [0, 0, 1], [0, 0, 1]),
  ].map((b) => geoOf(b));
  const blades = weaponGeos.map((geo) => inst(geo, mats().lit, MAX_BLADES));
  // jejak cahaya tipis & penanda lantai
  const trail = inst(new THREE.CylinderGeometry(0.02, 0.07, 1, 5).rotateX(PI / 2), add(0xffd25a, 0.45), MAX_BLADES);
  const mark = inst(new THREE.RingGeometry(0.75, 1, 20).rotateX(-PI / 2), add(0xffb43a, 0.6), MAX_BLADES);

  // ---------- Jerat Enkidu ----------
  const enk = new THREE.Group(); root.add(enk);
  const enkCircle = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: sigil, color: 0xffcc44, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const enkFill = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), add(0xffb020, 0.25));
  const enkRing = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 64).rotateX(-PI / 2), add(0xfff0a0, 0.95));
  enkCircle.position.y = 0.06; enkFill.position.y = 0.07; enkRing.position.y = 0.08;
  enk.add(enkCircle, enkFill, enkRing);
  // Rantai Enkidu: mata rantai, kepala tombak & portal jangkar sama dengan Ultimate Gilgamesh in-game
  const LINKS = 48, CHAINS = 6;
  const linkMat = new THREE.MeshToonMaterial({ color: 0xe8dcb0, gradientMap: mats().grad, transparent: true, opacity: 1 });
  const links = inst(new THREE.TorusGeometry(0.16, 0.045, 5, 10), linkMat, LINKS * CHAINS);
  const spearMat = add(GOLD, 1); spearMat.blending = THREE.NormalBlending;
  const spears = inst(geoOf(new PB().aim(crystal(0.16, 0.8, 4, 0.2), 0xffffff, Z0, [0, 0, 1], 1, "glow").aim(shard(0.12, 0.3), 0xffffff, [0, 0, 0.1], [0.8, 0, -1], 1, "glow").aim(shard(0.12, 0.3), 0xffffff, [0, 0, 0.1], [-0.8, 0, -1], 1, "glow"), "glow"), spearMat, CHAINS);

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

    // portal (gaya in-game: tiga cincin emas + inti + pendar)
    let n = 0;
    const portal = (x: number, y: number, z: number, ax: number, ay: number, az: number, sc: number) => {
      if (n >= MAX_PORTALS || sc <= 0.01) return;
      o.position.set(x, y, z);
      v.set(x + ax, y + ay, z + az);
      o.lookAt(v);
      o.rotateZ(t * 1.5 + n);
      o.scale.setScalar(sc);
      o.updateMatrix();
      portalRing.setMatrixAt(n, o.matrix); portalDisc.setMatrixAt(n, o.matrix); portalCore.setMatrixAt(n, o.matrix);
      n++;
    };
    k.portals.forEach((p, i) => portal(p.x, p.y, p.z, p.ax, p.ay, p.az, 1.2 * p.open * (1 + Math.sin(t * 6 + i) * 0.05)));

    // senjata
    const nbl = [0, 0, 0, 0];
    let nt = 0, nm = 0;
    for (const b of k.blades) {
      const im = blades[b.v % 4]!, c = nbl[b.v % 4]!;
      if (c >= MAX_BLADES) continue;
      const stuck = b.stuck > 0;
      o.position.set(b.x, b.y + (stuck ? 0.6 : 0), b.z);
      v.set(o.position.x + b.vx, o.position.y + b.vy, o.position.z + b.vz);
      o.lookAt(v);
      o.scale.setScalar(stuck ? Math.max(0.01, Math.min(1, b.stuck / 0.25)) * 1.25 : 1.25);
      o.updateMatrix();
      im.setMatrixAt(c, o.matrix);
      nbl[b.v % 4] = c + 1;
      if (!stuck) {
        o.translateZ(-1.6); o.scale.set(1, 1, 3); o.updateMatrix(); trail.setMatrixAt(nt++, o.matrix);
        const k2 = Math.min(1, b.t / b.life);
        o.position.set(b.tx, 0.05, b.tz); o.rotation.set(0, 0, 0);
        o.scale.setScalar((b.focus ? 0.7 : KING.gate.hitR) * (0.4 + k2 * 0.6));
        o.updateMatrix(); mark.setMatrixAt(nm++, o.matrix);
      }
    }
    blades.forEach((im, i) => { im.count = nbl[i]!; im.instanceMatrix.needsUpdate = true; });
    trail.count = nt; mark.count = nm;
    trail.instanceMatrix.needsUpdate = mark.instanceMatrix.needsUpdate = true;

    // Enkidu
    const en = k.enkidu;
    enk.visible = !!en && !en.resolved;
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
        // portal jangkar muncul di udara, rantai melesat dengan kepala tombak lalu mengikat
        const el = KING.enkidu.bind - en.bind;
        const shoot = Math.min(1, el / 0.35);
        const vis = Math.min(1, en.bind / 0.3);
        linkMat.opacity = spearMat.opacity = vis;
        const ex = g.p.x, ey = g.p.y + 1, ez = g.p.z;
        for (let c = 0; c < CHAINS; c++) {
          const a = (c / CHAINS) * TAU + 0.4;
          const ax = ex + Math.cos(a) * 5, ay = 2.4 + (c % 3) * 0.9, az = ez + Math.sin(a) * 5;
          portal(ax, ay, az, ex - ax, 0, ez - az, 0.75 * Math.min(1, el / 0.25) * vis);
          const dx = ex - ax, dy = ey - ay, dz = ez - az, len = Math.hypot(dx, dy, dz) || 1;
          const spacing = Math.max(0.27, len / 47), N = Math.min(LINKS, Math.floor((len * shoot) / spacing) + 1);
          for (let i = 0; i < N && nl < LINKS * CHAINS; i++) {
            const u = Math.min(shoot, (i * spacing) / len), sag = Math.sin(u * PI) * 0.3 * (1 - shoot * 0.7);
            o.position.set(ax + dx * u, ay + dy * u - sag, az + dz * u);
            v.set(ex, ey, ez); o.lookAt(v); o.rotateY(PI / 2); o.rotateX(i % 2 ? PI / 2 : 0);
            o.scale.setScalar(1); o.updateMatrix();
            links.setMatrixAt(nl++, o.matrix);
          }
          o.position.set(ax + dx * shoot, ay + dy * shoot, az + dz * shoot);
          v.set(o.position.x + dx, o.position.y + dy, o.position.z + dz); o.lookAt(v);
          o.scale.setScalar(1.2); o.updateMatrix();
          spears.setMatrixAt(c, o.matrix);
        }
      }
    }
    spears.count = en && en.bind > 0 ? CHAINS : 0; spears.instanceMatrix.needsUpdate = true;
    for (const m of [portalRing, portalDisc, portalCore]) { m.count = n; m.instanceMatrix.needsUpdate = true; }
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