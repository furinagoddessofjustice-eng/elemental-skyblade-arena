// Efek jurus ENKIDU di Arena Latihan — membaca g.practice.vfx (diisi engine):
//  0 portal tanah  · 1 senjata menyembur dari portal tanah · 2 senjata melesat · 3 rantai lurus · 4 tebasan bilah tulang
//  5 portal udara (vertikal) · 6 rantai RAKSASA / tombak cahaya jatuh dari langit · 7 cincin hantaman · 8 tanaman tumbuh · 9 percik tangkisan
//  REVISI Gym Mode (12 skill): 11 perisai heksagon Aegis · 12 perisai bumi emas · 13 sangkar/kubah rantai · 14 pilar kristal tanah liat
//  15 celah bumi bercahaya · 16 rantai hidup bermata tombak (melengkung seperti ular) · 17 rantai jaring laser
//  + serigala roh tanah liat (enk.wolves) & rantai ular melata (enk.snakes)
// Senjata Enkidu sengaja BERBEDA dari harta emas Gilgamesh: batu-tanah liat hijau giok, tombak akar, bilah daun kristal,
// gada tulang berduri — semuanya berurat cahaya hijau.
import * as THREE from "three";
import type { Game } from "../engine";
import { PB, cone, cyl, sph, tor, box } from "./builders";
import { enkiduView } from "./enkiduView";

const PI = Math.PI, TAU = PI * 2;
const add = (color: number, opacity = 0) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
const lit = (color: number) => new THREE.MeshLambertMaterial({ color });
const sm2 = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };

function runeTexture() {
  const S = 256, c = S / 2, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  // REVISI: celah bumi retak bercahaya di sekeliling lingkaran sihir
  x.strokeStyle = "rgba(245,158,11,0.85)"; x.lineWidth = 3;
  for (let i = 0; i < 9; i++) { let a = (i / 9) * TAU + 0.2, r = c - 6; x.beginPath(); x.moveTo(c + Math.cos(a) * r, c + Math.sin(a) * r); for (let j = 0; j < 3; j++) { a += (j % 2 ? 0.12 : -0.1); r -= 14; x.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } x.stroke(); }
  x.strokeStyle = "rgba(16,185,129,1)"; x.lineWidth = 6; x.beginPath(); x.arc(c, c, c - 8, 0, TAU); x.stroke();
  x.lineWidth = 3; x.beginPath(); x.arc(c, c, c - 30, 0, TAU); x.stroke();
  x.strokeStyle = "rgba(245,158,11,1)"; x.lineWidth = 2.5;
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; x.beginPath(); x.moveTo(c + Math.cos(a) * (c - 30), c + Math.sin(a) * (c - 30)); x.lineTo(c + Math.cos(a + 0.1) * (c - 10), c + Math.sin(a + 0.1) * (c - 10)); x.stroke(); }
  // sulur daun di dalam lingkaran
  x.strokeStyle = "rgba(150,255,170,0.9)"; x.lineWidth = 4;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; x.beginPath(); x.moveTo(c, c); x.quadraticCurveTo(c + Math.cos(a + 0.6) * 60, c + Math.sin(a + 0.6) * 60, c + Math.cos(a) * (c - 34), c + Math.sin(a) * (c - 34)); x.stroke(); }
  const g = x.createRadialGradient(c, c, 0, c, c, c * 0.6); g.addColorStop(0, "rgba(255,236,170,0.95)"); g.addColorStop(0.5, "rgba(16,185,129,0.5)"); g.addColorStop(1, "rgba(16,185,129,0)");
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** 4 model senjata Enkidu, sepanjang +Z (ujung di +Z). */
function weaponGeos() {
  const JADE = 0x4f8a6a, JADE2 = 0x8fd6b0, CLAY = 0x9a7650, BONE = 0xd8c8a0, VEIN = 0xf59e0b;
  const w0 = new PB() // tombak akar: gagang akar berpilin + mata batu giok bergerigi
    .add(cyl(0.05, 0.035, 1.6, 7), CLAY, [0, 0, 0.0], [PI / 2, 0, 0])
    .add(cone(0.13, 0.55, 5), JADE, [0, 0, 1.05], [PI / 2, 0, 0]).add(cone(0.06, 0.3, 4), JADE2, [0.1, 0, 0.82], [PI / 2, 0, 0.6])
    .add(cone(0.06, 0.3, 4), JADE2, [-0.1, 0, 0.82], [PI / 2, 0, -0.6]).add(box(0.02, 0.02, 0.9), VEIN, [0, 0.0, 0.6], undefined, 1, "glow");
  const w1 = new PB() // bilah daun kristal: daun lebar tipis bertulang daun bercahaya
    .add(sph(0.3, 10, 8), JADE2, [0, 0, 0.6], undefined, [0.55, 0.06, 1.6]).add(box(0.025, 0.025, 1.0), VEIN, [0, 0.02, 0.6], undefined, 1, "glow")
    .add(cyl(0.04, 0.04, 0.4, 6), CLAY, [0, 0, -0.25], [PI / 2, 0, 0]);
  const w2 = new PB() // gada tulang berduri
    .add(cyl(0.045, 0.06, 1.1, 7), BONE, [0, 0, 0.1], [PI / 2, 0, 0]).add(sph(0.2, 10, 8), BONE, [0, 0, 0.75], undefined, [1, 1, 1.3]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; w2.add(cone(0.05, 0.22, 4), JADE, [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.75], [0, 0, 0], 1); }
  w2.add(sph(0.08, 8, 6), VEIN, [0, 0, 0.98], undefined, 1, "glow");
  const w3 = new PB() // sabit tanah liat bergelombang (khopesh purba)
    .add(cyl(0.04, 0.04, 0.6, 6), CLAY, [0, 0, -0.1], [PI / 2, 0, 0])
    .add(tor(0.38, 0.055, PI * 1.1, 16), JADE, [0, 0, 0.55], [0, PI / 2, 0], [1, 1, 0.5]).add(tor(0.38, 0.018, PI * 1.1, 16), VEIN, [0.0, 0, 0.55], [0, PI / 2, 0], 1, "glow");
  return [w0, w1, w2, w3];
}

export function createEnkiduFx() {
  const root = new THREE.Group(); root.name = "enkidu-fx";
  const runeMap = runeTexture();
  // ---- portal tanah (0)
  const portalGeo = new THREE.PlaneGeometry(2, 2); portalGeo.rotateX(-PI / 2);
  const portals = Array.from({ length: 48 }, () => { const m = new THREE.Mesh(portalGeo, new THREE.MeshBasicMaterial({ map: runeMap, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: 0xffffff })); m.visible = false; m.renderOrder = 2; root.add(m); return m; });
  // ---- portal udara (5): cincin vertikal hijau-emas
  const airPortals = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: runeMap, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: 0xffffff, side: THREE.DoubleSide })); m.visible = false; root.add(m); return m; });
  // ---- senjata (1 & 2)
  const geos = weaponGeos();
  const weaponTpl = geos.map((pb) => { const g = new THREE.Group(); pb.build(g); return g; });
  const weapons = Array.from({ length: 60 }, (_, i) => { const g = weaponTpl[i % 4]!.clone(); g.visible = false; root.add(g); return { g, v: i % 4 }; });
  const pickW = (used: Set<number>, v: number) => { for (let i = 0; i < weapons.length; i++) { const w = weapons[i]!; if (!used.has(i) && w.v === v % 4) { used.add(i); return w.g; } } return null; };
  // ---- rantai: instanced link
  const LINKS = 5200;
  const link = new THREE.InstancedMesh(new THREE.TorusGeometry(0.16, 0.045, 6, 12), new THREE.MeshLambertMaterial({ color: 0xf5c04a, emissive: 0x6a4200 }), LINKS);
  link.frustumCulled = false; link.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(link);
  const linkGlow = new THREE.InstancedMesh(new THREE.TorusGeometry(0.16, 0.08, 4, 10), add(0x10b981, 0.32), LINKS);
  linkGlow.frustumCulled = false; linkGlow.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(linkGlow);
  const o = new THREE.Object3D(), q = new THREE.Quaternion(), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  let nl = 0;
  const chainLine = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, sc: number, glow: boolean) => {
    dir.set(x2 - x1, y2 - y1, z2 - z1); const L = dir.length(); if (L < 0.01) return; dir.divideScalar(L);
    q.setFromUnitVectors(up, dir);
    const step = 0.3 * sc, n = Math.min(320, Math.floor(L / step));
    for (let i = 0; i < n && nl < LINKS; i++) {
      const u = (i + 0.5) / n; o.position.set(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, z1 + (z2 - z1) * u);
      o.quaternion.copy(q); o.rotateY(i % 2 ? PI / 2 : 0); o.scale.set(sc * 0.7, sc * 1.2, sc); o.updateMatrix();
      link.setMatrixAt(nl, o.matrix); if (glow) { o.scale.set(sc * 0.8, sc * 1.3, sc * 1.1); o.updateMatrix(); linkGlow.setMatrixAt(nl, o.matrix); } else { o.scale.setScalar(0); o.updateMatrix(); linkGlow.setMatrixAt(nl, o.matrix); }
      nl++;
    }
  };
  // ---- tebasan bilah tulang (4)
  const slashGeo = (() => { const N = 24, pos: number[] = [], idx: number[] = []; for (let i = 0; i <= N; i++) { const u = i / N, a = -PI * 0.45 + u * PI * 0.9, w = Math.sin(u * PI) * 0.25; pos.push(Math.sin(a) * (1 - w), 0, Math.cos(a) * (1 - w), Math.sin(a), 0, Math.cos(a)); if (i < N) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g; })();
  const slashes = Array.from({ length: 6 }, () => { const g = new THREE.Group(); const a = new THREE.Mesh(slashGeo, add(0xf4f0e2)), b = new THREE.Mesh(slashGeo, add(0x7dffa0)); b.scale.setScalar(0.92); g.add(a, b); g.visible = false; root.add(g); return { g, a, b }; });
  // ---- cincin hantaman (7) & kilatan
  const ringGeo = new THREE.RingGeometry(0.8, 1, 48); ringGeo.rotateX(-PI / 2);
  const rings = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(ringGeo, add(0xb8ffc4)); m.visible = false; root.add(m); return m; });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true), add(0x9dffb0)); pillar.visible = false; root.add(pillar);
  // ---- tanaman (8): rumput tinggi, daun lebar & bunga putih-kuning
  const plantTpl = (() => {
    const pb = new PB();
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; pb.add(cone(0.05, 0.7 + (i % 3) * 0.25, 4), i % 2 ? 0x5fae3e : 0x3e8a2e, [Math.cos(a) * 0.12, 0.35, Math.sin(a) * 0.12], [Math.sin(a) * 0.3, 0, Math.cos(a) * -0.3]); }
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; pb.add(sph(0.18, 8, 6), 0x6fc24a, [Math.cos(a) * 0.22, 0.12, Math.sin(a) * 0.22], undefined, [1, 0.12, 0.5]); }
    pb.add(cyl(0.012, 0.012, 0.6, 4), 0x4e9a2e, [0.05, 0.3, 0], undefined);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; pb.add(sph(0.05, 6, 4), 0xfaf6ea, [0.05 + Math.cos(a) * 0.05, 0.62, Math.sin(a) * 0.05], undefined, [1, 0.4, 1]); }
    pb.add(sph(0.03, 6, 4), 0xffd450, [0.05, 0.63, 0]);
    const g = new THREE.Group(); pb.build(g); return g;
  })();
  const plants = Array.from({ length: 70 }, () => { const g = plantTpl.clone(); g.visible = false; root.add(g); return g; });
  // ---- percik tangkisan (9)
  const sparkGeo = new THREE.OctahedronGeometry(0.2, 0);
  const sparks = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(sparkGeo, add(0xffe9a0)); m.visible = false; root.add(m); return m; });
  // ================= REVISI Gym Mode: aset 12 skill =================
  // ujung tombak bermata dua di kepala setiap rantai hidup
  const tipGeo = new PB().add(cone(0.16, 0.7, 4), 0xffd66a, [0, 0.35, 0]).add(cone(0.07, 0.3, 4), 0xf59e0b, [0.13, 0.05, 0], [0, 0, -1.9]).add(cone(0.07, 0.3, 4), 0xf59e0b, [-0.13, 0.05, 0], [0, 0, 1.9]);
  const tipTpl = (() => { const g = new THREE.Group(); tipGeo.build(g); const gl = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1, 4), add(0x10b981, 0.5)); gl.position.y = 0.35; g.add(gl); return g; })();
  const tips = Array.from({ length: 90 }, () => { const g = tipTpl.clone(); g.visible = false; root.add(g); return g; });
  let ti = 0;
  const tipAt = (x: number, y: number, z: number, dx: number, dy: number, dz: number, sc: number) => {
    const T = tips[ti++]; if (!T) return; T.visible = true; T.position.set(x, y, z);
    dir.set(dx, dy, dz); if (dir.lengthSq() < 1e-6) dir.set(0, 1, 0); dir.normalize(); T.quaternion.setFromUnitVectors(up, dir); T.scale.setScalar(sc);
  };
  // rantai hidup melengkung (bezier + liukan ular)
  const P0 = new THREE.Vector3(), P1 = new THREE.Vector3();
  const curveChain = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, ext: number, wob: number, ph: number, sc: number) => {
    const N = 14, sx = -(z2 - z1), sz = x2 - x1, sl = Math.hypot(sx, sz) || 1;
    let px = x1, py = y1, pz = z1;
    for (let i = 1; i <= N; i++) {
      const u = (i / N) * ext, w = Math.sin(u * PI * 2.2 + ph) * wob * Math.sin(u * PI);
      const x = x1 + (x2 - x1) * u + (sx / sl) * w, y = y1 + (y2 - y1) * u + Math.sin(u * PI) * wob * 0.6, z = z1 + (z2 - z1) * u + (sz / sl) * w;
      chainLine(px, py, pz, x, y, z, sc, true); P0.set(px, py, pz); P1.set(x, y, z); px = x; py = y; pz = z;
    }
    tipAt(px, py, pz, P1.x - P0.x, P1.y - P0.y, P1.z - P0.z, sc * 1.3);
  };
  const hexMat = add(0x10b981), hex = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), hexMat); hex.visible = false; root.add(hex);
  const hexEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(1, 1, 1, 6, 1, false)), new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); hexEdge.visible = false; root.add(hexEdge);
  const domeMat = add(0xf59e0b), dome = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), domeMat); dome.visible = false; root.add(dome);
  const domeWire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.02, 1)), new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); dome.add(domeWire);
  const crystalTpl = (() => { const pb = new PB().add(cyl(0.22, 0.42, 1.6, 6), 0x6a8f6a, [0, 0.8, 0]).add(cone(0.22, 0.7, 6), 0x9fd8b0, [0, 1.95, 0]).add(cyl(0.05, 0.05, 1.9, 4), 0xf59e0b, [0.2, 1, 0.12], undefined, 1, "glow").add(cyl(0.05, 0.05, 1.5, 4), 0x10b981, [-0.18, 0.8, -0.1], undefined, 1, "glow"); const g = new THREE.Group(); pb.build(g); return g; })();
  const crystals = Array.from({ length: 40 }, () => { const g = crystalTpl.clone(); g.visible = false; root.add(g); return g; });
  const fissMat = Array.from({ length: 30 }, () => add(0xf59e0b));
  const fissGeo = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5);
  const fiss = fissMat.map((m) => { const me = new THREE.Mesh(fissGeo, m); me.visible = false; me.renderOrder = 2; root.add(me); const core = new THREE.Mesh(fissGeo, add(0x10b981)); core.scale.set(0.4, 1, 1); core.position.y = 0.01; me.add(core); return me; });
  const lance = new THREE.Group(); lance.visible = false; root.add(lance);
  { const pb = new PB().add(cyl(0.5, 0.5, 18, 8), 0xffe7a0, [0, 0, 0], undefined, 1, "glow").add(cone(1.6, 7, 8), 0xffffff, [0, -12.5, 0], [PI, 0, 0], 1, "glow"); pb.build(lance);
    const halo = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 0.4, 24, 16, 1, true), add(0x10b981, 0.45)); halo.position.y = -2; lance.add(halo); }
  const wolfTpl = (() => {
    const pb = new PB(), CL = 0xc9a35a, CL2 = 0x8a6a3a;
    pb.add(sph(0.4, 10, 8), CL, [0, 0.62, 0], undefined, [0.75, 0.7, 1.5]).add(sph(0.28, 8, 6), CL, [0, 0.82, 0.62], undefined, [0.9, 0.85, 1.1])
      .add(cone(0.16, 0.42, 5), CL2, [0, 0.76, 0.95], [PI / 2, 0, 0]).add(cone(0.07, 0.22, 4), CL, [0.13, 1.08, 0.58]).add(cone(0.07, 0.22, 4), CL, [-0.13, 1.08, 0.58])
      .add(cone(0.1, 0.6, 5), CL2, [0, 0.72, -0.78], [-PI / 2 - 0.5, 0, 0]);
    for (const [x, z] of [[0.18, 0.35], [-0.18, 0.35], [0.18, -0.38], [-0.18, -0.38]] as const) pb.add(cyl(0.06, 0.05, 0.5, 5), CL2, [x, 0.25, z]);
    pb.add(sph(0.05, 6, 4), 0x10b981, [0.11, 0.9, 0.86], undefined, 1, "glow").add(sph(0.05, 6, 4), 0x10b981, [-0.11, 0.9, 0.86], undefined, 1, "glow")
      .add(box(0.03, 0.03, 1.1), 0xf59e0b, [0, 0.92, 0], undefined, 1, "glow");
    const g = new THREE.Group(); pb.build(g); const au = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), add(0x10b981, 0.18)); au.scale.set(0.8, 0.8, 1.4); au.position.y = 0.65; g.add(au); return g;
  })();
  const wolves = Array.from({ length: 8 }, () => { const g = wolfTpl.clone(); g.visible = false; g.scale.setScalar(1.5); root.add(g); return g; });
  // ---- debu mana hijau-emas yang naik di kaki Enkidu (aura idle)
  const DUST = 60, dustGeo = new THREE.BufferGeometry(), dustPos = new Float32Array(DUST * 3);
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0x7dffc0, size: 0.14, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); dust.frustumCulled = false; root.add(dust);
  const dust2 = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xf59e0b, size: 0.09, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); dust2.frustumCulled = false; dust2.rotation.y = 1.3; root.add(dust2);
  return {
    root,
    update(g: Game, t: number, _dt: number) {
      const pr = g.practice;
      const V = enkiduView;
      const enk = g.enemies.find((e) => e.kind === 2 && !e.dead);
      V.on = !!pr && !!enk; V.dummy = pr?.mode !== "duel"; V.k = pr?.enk.sk?.k ?? -1; V.form = pr?.enk.form ?? 0; V.guard = pr?.enk.guardT ?? 0; V.vuln = pr?.enk.vulnT ?? 0;
      for (const m of portals) m.visible = false; for (const m of airPortals) m.visible = false;
      for (const w of weapons) w.g.visible = false; for (const s of slashes) s.g.visible = false;
      for (const m of rings) m.visible = false; for (const p of plants) p.visible = false; for (const s of sparks) s.visible = false;
      pillar.visible = false; nl = 0; ti = 0;
      for (const T of tips) T.visible = false; for (const c of crystals) c.visible = false; for (const f of fiss) f.visible = false; for (const w of wolves) w.visible = false;
      hex.visible = hexEdge.visible = dome.visible = lance.visible = false;
      dust.visible = dust2.visible = !!enk;
      if (enk) { for (let i = 0; i < DUST; i++) { const ph = (t * 0.35 + i * 0.137) % 1, a = i * 2.39 + t * 0.4; dustPos[i * 3] = enk.x + Math.cos(a) * (0.5 + (i % 5) * 0.25); dustPos[i * 3 + 1] = enk.y + ph * 2.6; dustPos[i * 3 + 2] = enk.z + Math.sin(a) * (0.5 + (i % 5) * 0.25); } dustGeo.getAttribute("position").needsUpdate = true; }
      if (!pr) { link.count = linkGlow.count = 0; return; }
      let pi = 0, ai = 0, si = 0, ri = 0, li = 0, ki = 0, ci = 0, fi = 0;
      const used = new Set<number>();
      for (const v of pr.vfx) {
        const u = Math.min(1, v.t / Math.max(0.01, v.dur)), fade = u < 0.12 ? u / 0.12 : u > 0.75 ? (1 - u) / 0.25 : 1;
        switch (v.k) {
          case 0: { const m = portals[pi++]; if (!m) break; m.visible = true; m.position.set(v.x, 0.06 + pi * 0.001, v.z); m.rotation.y = t * (v.s ? -1.5 : 1); m.scale.setScalar(v.r * (0.4 + 0.6 * Math.min(1, v.t * 4))); (m.material as THREE.MeshBasicMaterial).opacity = 0.85 * fade; break; }
          case 1: {
            // tiga senjata menyembur ke atas dari portal tanah, condong keluar
            const rise = Math.min(1, v.t / 0.18), sink = v.t > v.dur * 0.7 ? (v.t - v.dur * 0.7) / (v.dur * 0.3) : 0;
            for (let j = 0; j < 3; j++) {
              const w = pickW(used, v.s + j); if (!w) break;
              const a = v.yaw + j * (TAU / 3), tilt = 0.35;
              w.visible = true; w.position.set(v.x + Math.cos(a) * 0.4 * v.r * 0.5, -1.2 + rise * 1.3 - sink * 1.6, v.z + Math.sin(a) * 0.4 * v.r * 0.5);
              w.rotation.set(-PI / 2 + Math.sin(a) * tilt, 0, Math.cos(a) * tilt); w.scale.setScalar(1.6);
            }
            break;
          }
          case 2: {
            const w = pickW(used, v.s); if (!w) break; const f = Math.min(1, v.t / (v.dur * 0.8));
            w.visible = true; w.position.set(v.x + (v.x2 - v.x) * f, v.y + (v.y2 - v.y) * f, v.z + (v.z2 - v.z) * f);
            w.lookAt(v.x2, v.y2, v.z2); w.scale.setScalar(1.4); break;
          }
          case 3: {
            // rantai melesat dari asal ke tujuan, lalu tertarik kembali
            const ext = v.t < v.dur * 0.35 ? v.t / (v.dur * 0.35) : v.t > v.dur * 0.7 ? 1 - (v.t - v.dur * 0.7) / (v.dur * 0.3) : 1;
            chainLine(v.x, v.y, v.z, v.x + (v.x2 - v.x) * ext, v.y + (v.y2 - v.y) * ext, v.z + (v.z2 - v.z) * ext, 1, true); break;
          }
          case 4: { const S = slashes[si++]; if (!S) break; S.g.visible = true; S.g.position.set(v.x, v.y, v.z); S.g.rotation.set(0, v.yaw + (v.s ? 0.3 : -0.3) - (v.s ? 1 : -1) * (u - 0.5) * 0.8, v.s ? 0.4 : -0.4); S.g.scale.setScalar(v.r); (S.a.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - u); (S.b.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - u); break; }
          case 5: {
            const m = airPortals[ai++]; if (!m) break; m.visible = true; m.position.set(v.x, v.y, v.z); m.rotation.set(0, v.yaw, 0); m.rotateZ(t * 1.2); m.scale.setScalar(v.r * Math.min(1, v.t * 5)); (m.material as THREE.MeshBasicMaterial).opacity = 0.9 * fade;
            // ribuan rantai dari portal udara saat Enuma Elish (s=0) — rantai menjulur ke Enkidu
            if (v.s === 0 && enk && nl < LINKS - 200) { const ext = Math.min(1, v.t / 0.9); chainLine(v.x, v.y, v.z, v.x + (enk.x - v.x) * ext, v.y + (enk.y + 1.2 - v.y) * ext, v.z + (enk.z - v.z) * ext, 0.9, true); }
            break;
          }
          case 6: if (v.s === 1) {
            // REVISI Enuma Elish: tombak cahaya hijau-emas raksasa menghujam dari langit
            const f = Math.min(1, v.t / Math.max(0.01, v.dur - 0.3)), y = 8 + (v.y - 8) * (1 - f * f) + 9;
            lance.visible = true; lance.position.set(v.x, Math.max(9, y), v.z); lance.scale.setScalar(v.r * 0.32); lance.rotation.y = t * 3;
            for (let s = 0; s < 4; s++) { const a = s * (TAU / 4) + t * 4; curveChain(v.x + Math.cos(a) * v.r * 0.9, 0.5, v.z + Math.sin(a) * v.r * 0.9, v.x, Math.max(2, y - 8), v.z, 1, 1.5, t * 6 + s, 1.4); }
            const P = portals[pi++]; if (P) { P.visible = true; P.position.set(v.x, 0.07, v.z); P.rotation.y = t * 2; P.scale.setScalar(v.r); (P.material as THREE.MeshBasicMaterial).opacity = 0.6 + Math.sin(t * 14) * 0.25; }
            break;
          } else {
            // rantai raksasa: kolom rantai spiral menghujam dari langit ke titik target
            const f = Math.min(1, v.t / Math.max(0.01, v.dur - 0.25)), y0 = v.y, yb = y0 - (y0 - 0) * f;
            for (let s = 0; s < 3; s++) { const a = s * (TAU / 3) + t * 3; chainLine(v.x + Math.cos(a) * v.r * 0.25, y0 + 8, v.z + Math.sin(a) * v.r * 0.25, v.x + Math.cos(a + 1) * v.r * 0.15, yb, v.z + Math.sin(a + 1) * v.r * 0.15, 3.2, true); }
            pillar.visible = true; pillar.position.set(v.x, (yb + y0 + 8) / 2, v.z); pillar.scale.set(v.r * 0.35, Math.max(0.1, y0 + 8 - yb), v.r * 0.35); (pillar.material as THREE.MeshBasicMaterial).opacity = 0.25 + f * 0.25;
            const P = portals[pi++]; if (P) { P.visible = true; P.position.set(v.x, 0.07, v.z); P.rotation.y = t * 2; P.scale.setScalar(v.r); (P.material as THREE.MeshBasicMaterial).opacity = 0.6 + Math.sin(t * 14) * 0.25; }
            break;
          }
          case 7: { const m = rings[ri++]; if (!m) break; m.visible = true; m.position.set(v.x, 0.1, v.z); m.scale.setScalar(v.r * (0.2 + u * 0.9)); (m.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - u); break; }
          case 8: { const p = plants[li++]; if (!p) break; const grow = Math.min(1, v.t / 0.6), wither = v.t > v.dur - 0.8 ? (v.dur - v.t) / 0.8 : 1; p.visible = true; p.position.set(v.x, 0, v.z); p.rotation.y = v.s * 1.7; p.scale.setScalar(v.r * Math.max(0.01, grow * (2 - grow)) * Math.max(0.01, wither) * 1.6); p.rotation.z = Math.sin(t * 1.5 + v.s) * 0.05; break; }
          case 11: {
            // perisai heksagon Aegis berputar mengelilingi Enkidu
            if (!enk) break; const S = v.r * (1 + Math.sin(t * 18) * 0.02);
            hex.visible = hexEdge.visible = true; hex.position.set(enk.x, 1.3, enk.z); hex.scale.set(S, 2.8, S); hex.rotation.y = t * 2.5;
            hexEdge.position.copy(hex.position); hexEdge.scale.copy(hex.scale); hexEdge.rotation.y = -t * 1.6;
            hexMat.opacity = 0.32 * fade; (hexEdge.material as THREE.LineBasicMaterial).opacity = 0.95 * fade; break;
          }
          case 12: {
            // perisai bumi emas saat berlutut (meredup seiring perisai berkurang)
            if (!enk) break; const sh = enk.maxShield > 0 ? enk.shield / enk.maxShield : 0; if (sh <= 0) break;
            dome.visible = true; dome.position.set(enk.x, 0.6, enk.z); dome.scale.setScalar(v.r * (1 + Math.sin(t * 6) * 0.02)); dome.rotation.y = t * 0.6;
            domeMat.opacity = (0.12 + 0.22 * sh) * fade; (domeWire.material as THREE.LineBasicMaterial).opacity = (0.3 + 0.6 * sh) * fade;
            if (nl < LINKS - 200) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + t * 0.5; chainLine(enk.x + Math.cos(a) * v.r, 0.1, enk.z + Math.sin(a) * v.r, enk.x, v.r * 0.95, enk.z, 0.9, true); }
            break;
          }
          case 13: {
            // sangkar rantai emas (Skill 10) / pusaran rantai penempa tombak (Skill 12)
            const N = v.s === 2 ? 10 : 16, H = v.s === 2 ? 30 : 6;
            for (let i = 0; i < N && nl < LINKS - 120; i++) {
              const a = (i / N) * TAU + (v.s === 2 ? t * 1.4 : 0), x = v.x + Math.cos(a) * v.r, z = v.z + Math.sin(a) * v.r, rise = Math.min(1, v.t / 0.35);
              if (v.s === 2) curveChain(x, 0, z, v.x + Math.cos(a + 1.2) * 1.2, H * rise, v.z + Math.sin(a + 1.2) * 1.2, 1, 2.5, t * 3 + i, 1.2);
              else { chainLine(x, 0, z, x, H * rise, z, 1, true); tipAt(x, H * rise, z, 0, 1, 0, 1.2); }
            }
            if (v.s !== 2) { const P = portals[pi++]; if (P) { P.visible = true; P.position.set(v.x, 0.06, v.z); P.rotation.y = t; P.scale.setScalar(v.r); (P.material as THREE.MeshBasicMaterial).opacity = 0.45 * fade; } }
            break;
          }
          case 14: {
            const c = crystals[ci++]; if (!c) break;
            const rise = Math.min(1, v.t / 0.14), sink = u > 0.72 ? (u - 0.72) / 0.28 : 0;
            c.visible = true; c.position.set(v.x, -2.6 + rise * 2.6 - sink * 2.8, v.z); c.rotation.set(Math.sin(v.s * 1.7) * 0.22, v.s * 1.3, Math.cos(v.s * 2.1) * 0.22); c.scale.setScalar(v.r * 1.3); break;
          }
          case 15: {
            const m = fiss[fi++]; if (!m) break; const L = Math.hypot(v.x2 - v.x, v.z2 - v.z);
            m.visible = true; m.position.set(v.x, 0.08 + fi * 0.002, v.z); m.rotation.y = Math.atan2(v.x2 - v.x, v.z2 - v.z); m.scale.set(v.r * (1 + Math.sin(t * 13 + v.s) * 0.1), 1, L * Math.min(1, v.t / 0.12));
            fissMat[fi - 1]!.opacity = 0.75 * fade; break;
          }
          case 16: {
            // rantai hidup bermata tombak: melesat & meliuk lalu menghujam
            const ext = v.t < v.dur * 0.45 ? sm2(v.t / (v.dur * 0.45)) : v.t > v.dur * 0.75 ? 1 - (v.t - v.dur * 0.75) / (v.dur * 0.25) : 1;
            if (nl < LINKS - 100) curveChain(v.x, v.y, v.z, v.x2, v.y2, v.z2, Math.max(0.02, ext), 0.9 * (1 - ext * 0.6), t * 9 + v.s, v.r);
            break;
          }
          case 17: {
            // jaring rantai: redup (peringatan) → terang menyala saat aktif
            const on = v.t >= v.r; if (nl >= LINKS - 160) break;
            const ext = Math.min(1, v.t / 0.25);
            chainLine(v.x, v.y, v.z, v.x + (v.x2 - v.x) * ext, v.y2, v.z + (v.z2 - v.z) * ext, on ? 1.15 : 0.6, on);
            if (on && v.t - v.r < 0.15) { const S = sparks[ki++]; if (S) { S.visible = true; S.position.set((v.x + v.x2) / 2, 0.8, (v.z + v.z2) / 2); S.scale.setScalar(2.2); (S.material as THREE.MeshBasicMaterial).opacity = 0.8; } }
            break;
          }
          case 9: { const s = sparks[ki++]; if (!s) break; s.visible = true; s.position.set(v.x, v.y + u * 0.6, v.z); s.rotation.set(t * 9, t * 7, 0); s.scale.setScalar(v.r * (1 + u * 2)); (s.material as THREE.MeshBasicMaterial).opacity = 1 - u; break; }
        }
      }
      // serigala roh tanah liat
      pr.enk.wolves.forEach((w, i) => { const W = wolves[i]; if (!W) return; W.visible = true; const j = w.jump > 0 ? Math.sin(Math.min(1, w.jump) * PI) * 1.8 : Math.abs(Math.sin(t * 14 + i)) * 0.08; W.position.set(w.x, j, w.z); W.rotation.set(w.jump > 0 ? -0.3 : 0, w.yaw, 0); });
      // rantai ular melata: rantai mengikuti jejak, kepala tombak terangkat saat menerjang
      for (const s of pr.enk.snakes) {
        const tr = s.trail; if (nl > LINKS - 120) break;
        for (let i = 2; i < tr.length; i += 2) chainLine(tr[i - 2]!, 0.25 + Math.sin(i + t * 9) * 0.1, tr[i - 1]!, tr[i]!, 0.25 + Math.sin(i + 2 + t * 9) * 0.1, tr[i + 1]!, 0.85, true);
        const lx = tr[tr.length - 2] ?? s.x, lz = tr[tr.length - 1] ?? s.z, up2 = s.lunge > 0 ? Math.sin(Math.min(1, s.lunge / 0.5) * PI) * 3.5 : 0.3;
        chainLine(lx, 0.25, lz, s.x, up2, s.z, 0.85, true);
        tipAt(s.x, up2, s.z, Math.sin(s.yaw), s.lunge > 0 ? 2 : 0.1, Math.cos(s.yaw), 1.1);
      }
      // rantai pengikat saat pemain terikat
      if (pr.bindT > 0 && enk) chainLine(enk.x, 1.3, enk.z, g.p.x, g.p.y + 1, g.p.z, 0.9, true);
      link.count = linkGlow.count = nl; link.instanceMatrix.needsUpdate = linkGlow.instanceMatrix.needsUpdate = true;
    },
  };
}