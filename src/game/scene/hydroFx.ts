// HERO BARU — Firman (Air/Hydro): semua efek visual skill dibuat BARU & khusus (tidak memakai FX hero lain).
//  · Peluru air bening berekor kabut, pilar air (hit ke-4), cipratan pedang hitam.
//  · E Rantai Abyss: 20 portal air beriak di udara → rantai HITAM melesat & menancap ke tanah/musuh; boss: rantai BERDURI.
//  · R Grimoire Bintang Biru: semburan bintang biru menyeramkan + sigil bintang di atas kepala musuh yang bingung,
//    retakan DEF biru di bawah World Boss.
//  · Q Tebasan Water Jet: laser air super tipis dari ujung jari (inti putih + selubung biru + kabut), tusukan lurus lalu tebasan.
// Semua pool instanced & dibatasi (AGENTS.md: VFX pooled/bounded), dibaca murni dari g.firman.
import * as THREE from "three";
import type { Game } from "../engine";
import { FIRMAN, FIRMAN_HERO } from "../rules";

const PI = Math.PI, TAU = PI * 2;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sstep = (a: number, b: number, v: number) => { const u = clamp01((v - a) / (b - a)); return u * u * (3 - 2 * u); };
const hash = (i: number) => { const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); };
const AQUA = 0x3aa8ff, DEEP = 0x1d5fa8, FOAM = 0xe8f6ff, ICEB = 0x9cd8ff, STAR = 0x5a8cff, BLACK = 0x0c0d12;

function additive(map: THREE.Texture | null = null, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color: 0xffffff, map, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
}
function canvas(S: number) { const c = document.createElement("canvas"); c.width = c.height = S; return { c, x: c.getContext("2d")! }; }
function glowTexture() {
  const { c, x } = canvas(64), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,0.55)"); g.addColorStop(0.6, "rgba(255,255,255,0.12)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
/** Portal air: cincin beriak berlapis dengan pusat gelap (alpha putih untuk diwarnai). */
function portalTexture() {
  const S = 256, { c, x } = canvas(S), C = S / 2;
  x.strokeStyle = "#fff";
  for (let i = 0; i < 5; i++) {
    x.globalAlpha = 1 - i * 0.17; x.lineWidth = 9 - i * 1.4; x.beginPath();
    for (let k = 0; k <= 96; k++) { const a = (k / 96) * TAU, r = C - 12 - i * 16 + Math.sin(a * (6 + i) + i) * 3; k ? x.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r) : x.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r); }
    x.stroke();
  }
  x.globalAlpha = 1; return new THREE.CanvasTexture(c);
}
/** Bintang 4 sudut tajam (Grimoire). */
function starTexture() {
  const S = 128, { c, x } = canvas(S), C = S / 2, g = x.createRadialGradient(C, C, 0, C, C, C);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.15, "rgba(255,255,255,0.8)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - PI / 2, r = i % 2 ? C * 0.12 : C * 0.98; i ? x.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r) : x.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r); }
  x.closePath(); x.fill(); return new THREE.CanvasTexture(c);
}
/** Sigil bintang grimoire (lingkar + bintang 8 + glyph). */
function sigilTexture() {
  const S = 256, { c, x } = canvas(S), C = S / 2;
  x.strokeStyle = "#fff"; x.lineWidth = 6; x.beginPath(); x.arc(C, C, C - 10, 0, TAU); x.stroke();
  x.lineWidth = 3; x.beginPath(); x.arc(C, C, C - 30, 0, TAU); x.stroke();
  x.lineWidth = 4; x.beginPath();
  for (let i = 0; i <= 8; i++) { const a = (i * 3 / 8) * TAU - PI / 2, r = C - 34; i ? x.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r) : x.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r); }
  x.stroke();
  x.fillStyle = "#fff"; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; x.beginPath(); x.arc(C + Math.cos(a) * (C - 20), C + Math.sin(a) * (C - 20), 4, 0, TAU); x.fill(); }
  return new THREE.CanvasTexture(c);
}

type Inst = THREE.InstancedMesh;
export function createHydroFx() {
  const root = new THREE.Group(); root.name = "hydro-fx";
  const o = new THREE.Object3D(), col = new THREE.Color(), v = new THREE.Vector3(), q = new THREE.Quaternion();
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Zv = new THREE.Vector3(0, 0, 1);
  const pools: Inst[] = [];
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, order = 4) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false; m.count = 0; m.renderOrder = order;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, col.set(0xffffff));
    root.add(m); pools.push(m); return m;
  };
  const put = (m: Inst, c: number, k = 1) => {
    if (m.count >= m.instanceMatrix.count || k <= 0.002) return;
    o.updateMatrix(); const i = m.count++; m.setMatrixAt(i, o.matrix); col.set(c); if (k !== 1) col.multiplyScalar(k); m.setColorAt(i, col);
  };
  const glowTex = glowTexture(), portalTex = portalTexture(), starTex = starTexture(), sigilTex = sigilTexture();
  const glow = inst(new THREE.PlaneGeometry(1, 1), additive(glowTex), 700, 6);
  const portal = inst(new THREE.PlaneGeometry(1, 1), additive(portalTex), 60, 5);
  const star = inst(new THREE.PlaneGeometry(1, 1), additive(starTex), 260, 6);
  const sigil = inst(new THREE.PlaneGeometry(1, 1), additive(sigilTex), 60, 6);
  const floorSigil = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), additive(sigilTex), 20, 5);
  const ripple = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), additive(portalTex), 60, 5);
  // rantai HITAM pekat (solid) + kilau biru tipis
  const link = inst(new THREE.TorusGeometry(0.13, 0.035, 6, 12).scale(1.5, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.85, roughness: 0.35 }), 1100, 5);
  const thorn = inst(new THREE.ConeGeometry(0.05, 0.24, 5).translate(0, 0.12, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.8, roughness: 0.4 }), 500, 5);
  const drop = inst(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false }), 500, 5);
  const column = inst(new THREE.CylinderGeometry(1, 1, 1, 18, 1, true).translate(0, 0.5, 0), additive(null, 0.6), 40, 5);
  // laser water jet: inti tipis + selubung, sepanjang +Z
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true).rotateX(PI / 2).translate(0, 0, 0.5);
  const jetCore = new THREE.Mesh(beamGeo, additive(null, 1)); jetCore.renderOrder = 7; jetCore.frustumCulled = false; jetCore.visible = false;
  const jetShell = new THREE.Mesh(beamGeo, additive(null, 0.55)); jetShell.renderOrder = 6; jetShell.frustumCulled = false; jetShell.visible = false;
  (jetCore.material as THREE.MeshBasicMaterial).color.set(FOAM); (jetShell.material as THREE.MeshBasicMaterial).color.set(AQUA);
  root.add(jetCore, jetShell);
  const billboard = (cam: THREE.Camera, roll = 0) => { o.quaternion.copy(cam.quaternion); if (roll) o.quaternion.multiply(q.setFromAxisAngle(Zv, roll)); };
  const chainLine = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, k: number, thorny: boolean, seed: number, t: number) => {
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz) || 0.01, n = Math.min(44, Math.max(3, Math.round(d / 0.3)));
    v.set(dx, dy, dz).normalize();
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, wob = Math.sin(u * 9 + t * 6 + seed) * 0.06 * (1 - u);
      o.position.set(ax + dx * u + wob, ay + dy * u, az + dz * u - wob);
      o.quaternion.setFromUnitVectors(X, v);
      if (i % 2) o.quaternion.premultiply(q.setFromAxisAngle(v, PI / 2));
      o.scale.setScalar(1);
      put(link, BLACK, k);
      if (thorny && i % 2 === 0) {
        for (const sd of [-1, 1]) {
          o.quaternion.setFromUnitVectors(Y, v); o.quaternion.multiply(q.setFromAxisAngle(Zv, sd * 1.2 + i));
          o.scale.setScalar(1); put(thorn, 0x1a1c24, k);
        }
      }
    }
  };
  let lastT = 0;
  return {
    root,
    update(g: Game, t: number, cam: THREE.Camera) {
      const dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t; void dt;
      for (const m of pools) m.count = 0;
      const st = g.firman, p = g.p;
      o.rotation.set(0, 0, 0); o.scale.setScalar(1);
      // ===== peluru air: bola bening + ekor kabut
      for (const b of st.bullets) {
        o.quaternion.identity(); o.position.set(b.x, b.y, b.z); o.scale.setScalar(1.6); put(drop, FOAM, 1);
        billboard(cam); o.scale.setScalar(1.3); put(glow, AQUA, 1);
        const sp = Math.hypot(b.vx, b.vy, b.vz) || 1;
        for (let k = 1; k <= 6; k++) {
          o.position.set(b.x - b.vx / sp * k * 0.3, b.y - b.vy / sp * k * 0.3 + Math.sin(t * 20 + k) * 0.03, b.z - b.vz / sp * k * 0.3);
          o.scale.setScalar(1 - k * 0.12); put(glow, k % 2 ? ICEB : AQUA, 0.7 - k * 0.1);
        }
      }
      // ===== cipratan & pilar air
      for (const s of st.splashes) {
        const u = clamp01(s.t / (s.k === 0 ? 0.9 : 0.6)), f = 1 - u;
        o.quaternion.identity();
        o.position.set(s.x, 0.06, s.z); o.rotation.set(0, t * 2, 0); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(s.r * 2 * (0.3 + u)); put(ripple, AQUA, 1.2 * f);
        if (s.k === 0) {
          const h = 5.5 * sstep(0, 0.25, u) * (1 - sstep(0.6, 1, u));
          o.quaternion.identity(); o.position.set(s.x, 0, s.z); o.scale.set(s.r * 0.45, h + 0.01, s.r * 0.45); put(column, AQUA, 0.9);
          o.scale.set(s.r * 0.25, h * 1.1 + 0.01, s.r * 0.25); put(column, FOAM, 0.9);
        }
        const n = s.k === 2 ? 5 : 12;
        for (let k = 0; k < n; k++) {
          const a = (k / n) * TAU + s.x, rr = u * s.r * (0.6 + hash(k + s.z) * 0.5), y = (s.k === 0 ? 4 : 1.6) * Math.sin(u * PI) * (0.5 + hash(k) * 0.5);
          o.quaternion.identity(); o.position.set(s.x + Math.sin(a) * rr, 0.2 + y, s.z + Math.cos(a) * rr); o.scale.setScalar(0.9 * f + 0.2); put(drop, k % 3 ? ICEB : FOAM, f);
        }
        billboard(cam); o.position.set(s.x, 0.8, s.z); o.scale.setScalar(s.r * 1.2 * f); put(glow, AQUA, 0.8 * f);
      }
      // ===== Rantai Abyss
      const E = FIRMAN.e;
      st.chains.forEach((c, i) => {
        const lt = c.t - c.d; if (lt < 0) return;
        const open = sstep(0, 0.2, lt), close = 1 - sstep(E.delay + c.dur - 0.4, E.delay + c.dur, lt), k = open * close;
        const tgt = c.tid >= 0 ? g.enemies.find((e) => e.id === c.tid && !e.dead) : undefined;
        const ex = tgt ? tgt.x : c.ex, ez = tgt ? tgt.z : c.ez, ey = tgt ? Math.max(0.4, tgt.y + tgt.r * 0.9) : 0;
        // portal air menghadap arah rantai
        v.set(ex - c.px, ey - c.py, ez - c.pz).normalize();
        o.position.set(c.px, c.py, c.pz); o.quaternion.setFromUnitVectors(Zv, v); o.quaternion.multiply(q.setFromAxisAngle(Zv, t * 2 + i));
        o.scale.setScalar(1.5 * k); put(portal, AQUA, 1.3 * k);
        o.scale.setScalar(1.0 * k); put(portal, FOAM, 0.6 * k);
        billboard(cam); o.position.set(c.px, c.py, c.pz); o.scale.setScalar(1.8 * k); put(glow, DEEP, 0.7 * k);
        const fly = sstep(0, E.delay, lt);
        chainLine(c.px, c.py, c.pz, c.px + (ex - c.px) * fly, c.py + (ey - c.py) * fly, c.pz + (ez - c.pz) * fly, close, c.thorn, i, t);
        if (c.hit && !tgt) { o.quaternion.identity(); o.position.set(ex, 0.07, ez); o.rotation.set(0, i, 0); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(1.4); put(ripple, DEEP, 0.9 * close); }
      });
      // lilitan duri pada boss
      for (const e of g.enemies) {
        if (e.dead) continue;
        if ((e.thornT ?? 0) > 0) {
          const k = clamp01((e.thornT ?? 0) / 0.5), H = Math.max(1.4, e.r * 1.8), rad = e.r * 0.8 + 0.2;
          for (let s2 = 0; s2 < 2; s2++) {
            let px = 0, py = 0, pz = 0;
            for (let j = 0; j <= 16; j++) {
              const u = j / 16, a = u * TAU * 2 + s2 * PI + t * 0.8, x = e.x + Math.sin(a) * rad, y = e.y + 0.3 + u * H, z = e.z + Math.cos(a) * rad;
              if (j) chainLine(px, py, pz, x, y, z, k, true, j + s2 * 20, t);
              px = x; py = y; pz = z;
            }
          }
        }
        // musuh bingung: sigil bintang biru berputar di atas kepala
        if ((e.charmT ?? 0) > 0) {
          const k = clamp01((e.charmT ?? 0) / 0.5), hy = e.y + e.r * 2 + 0.9;
          billboard(cam, t * 2 + e.id); o.position.set(e.x, hy, e.z); o.scale.setScalar(1.1 + e.r * 0.3); put(sigil, STAR, 1.2 * k);
          for (let s2 = 0; s2 < 3; s2++) { const a = t * 3 + (s2 / 3) * TAU; billboard(cam, t * 4); o.position.set(e.x + Math.sin(a) * 0.6, hy + 0.1, e.z + Math.cos(a) * 0.6); o.scale.setScalar(0.5); put(star, ICEB, k); }
        }
        if ((e.defDownT ?? 0) > 0) {
          const k = clamp01((e.defDownT ?? 0) / 0.5);
          o.position.set(e.x, 0.08, e.z); o.rotation.set(0, -t * 0.7, 0); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar((e.r + 1.4) * 2.2); put(floorSigil, STAR, 1.1 * k);
        }
      }
      // ===== Grimoire Bintang Biru: semburan bintang menyeramkan dari buku
      if (st.grim) {
        const u = clamp01(st.grim.t / st.grim.dur), f = 1 - sstep(0.7, 1, u), bx = p.x + Math.sin(p.yaw) * 0.3, bz = p.z + Math.cos(p.yaw) * 0.3, by = p.y + 2.2;
        o.position.set(p.x, 0.08, p.z); o.rotation.set(0, t, 0); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(6 + u * 10); put(floorSigil, STAR, 1.2 * f);
        for (let i = 0; i < 150; i++) {
          const s0 = hash(i * 1.7), a = hash(i * 2.3) * TAU, el = (hash(i * 3.1) - 0.3) * 1.4, r = (u * 1.4 + s0 * 0.25) % 1 * (6 + s0 * 14);
          billboard(cam, t * (1 + s0) + i); o.position.set(bx + Math.cos(el) * Math.sin(a) * r, by + Math.sin(el) * r * 0.6, bz + Math.cos(el) * Math.cos(a) * r);
          o.scale.setScalar(0.25 + s0 * 0.6); put(star, i % 4 ? STAR : FOAM, f * (0.6 + 0.6 * Math.sin(t * 9 + i)));
        }
        billboard(cam); o.position.set(bx, by, bz); o.scale.setScalar(3 * f); put(glow, STAR, 1.2 * f);
      }
      // ===== mode Pedang Hitam: aura air berputar di kaki & tetesan
      if (st.swordT > 0 && g.active === FIRMAN_HERO) {
        const k = clamp01(st.swordT / 0.5);
        o.position.set(p.x, 0.07, p.z); o.rotation.set(0, t * 1.5, 0); o.quaternion.setFromEuler(o.rotation); o.scale.setScalar(2.6); put(ripple, AQUA, 0.6 * k);
        for (let i = 0; i < 8; i++) { const a = t * 2.5 + (i / 8) * TAU; o.quaternion.identity(); o.position.set(p.x + Math.sin(a) * 0.8, 0.3 + ((t + i * 0.3) % 1) * 1.4, p.z + Math.cos(a) * 0.8); o.scale.setScalar(0.5); put(drop, ICEB, k); }
      }
      // ===== Tebasan Water Jet
      const J = st.jet, Q = FIRMAN.q;
      if (J) {
        const fx = Math.sin(J.yaw), fz = Math.cos(J.yaw), rx = Math.cos(J.yaw), rz = -Math.sin(J.yaw);
        const ox = p.x + fx * 0.78 - rx * 0.22, oz = p.z + fz * 0.78 - rz * 0.22, oy = p.y + 1.5;
        const aimK = sstep(0, Q.aim, J.t), shoot = J.t >= Q.aim, ext = sstep(Q.aim, Q.aim + Q.thrust * 0.6, J.t), end = 1 - sstep(Q.aim + Q.thrust + Q.sweep, Q.aim + Q.thrust + Q.sweep + 0.35, J.t);
        // pengisian di ujung jari
        billboard(cam); o.position.set(ox, oy, oz); o.scale.setScalar(0.5 + aimK * 0.9 + (shoot ? Math.sin(t * 40) * 0.15 : 0)); put(glow, FOAM, 1.4 * end);
        o.scale.setScalar(1.4 + aimK); put(glow, AQUA, 0.9 * end);
        if (!shoot) for (let i = 0; i < 10; i++) { const a = t * 6 + (i / 10) * TAU, rr = 1.2 * (1 - aimK); billboard(cam); o.position.set(ox + Math.sin(a) * rr, oy + Math.cos(a) * rr * 0.6, oz + Math.cos(a) * rr * 0.3); o.scale.setScalar(0.25); put(drop, ICEB, 1); }
        jetCore.visible = jetShell.visible = shoot && end > 0.01;
        if (shoot) {
          const L = J.len * ext;
          jetCore.position.set(ox, oy, oz); jetCore.rotation.set(0, J.yaw, 0);
          jetCore.scale.set(0.045, 0.045, L);
          jetShell.position.copy(jetCore.position); jetShell.rotation.copy(jetCore.rotation);
          jetShell.scale.set(0.16 + Math.sin(t * 50) * 0.02, 0.16, L);
          (jetCore.material as THREE.MeshBasicMaterial).opacity = end; (jetShell.material as THREE.MeshBasicMaterial).opacity = 0.55 * end;
          // kabut & kilau sepanjang laser + percikan di ujung
          for (let i = 0; i < 40; i++) {
            const u = hash(i * 1.9 + Math.floor(t * 30)), d = u * L;
            billboard(cam); o.position.set(ox + fx * d, oy + (hash(i * 3.3) - 0.5) * 0.12, oz + fz * d); o.scale.setScalar(0.3 + hash(i) * 0.4); put(glow, i % 3 ? AQUA : FOAM, 0.6 * end);
          }
          const tx = ox + fx * L, tz = oz + fz * L;
          for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 9; o.quaternion.identity(); o.position.set(tx + Math.sin(a) * 0.6, 0.3 + Math.abs(Math.cos(a * 2 + t * 10)) * 1.2, tz + Math.cos(a) * 0.6); o.scale.setScalar(0.6); put(drop, FOAM, end); }
          billboard(cam); o.position.set(tx, 0.6, tz); o.scale.setScalar(2.4); put(glow, AQUA, end);
          // garis sayatan air di lantai sepanjang tebasan
          o.position.set(ox, 0.05, oz); o.rotation.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(2.2); put(ripple, AQUA, 0.8 * end);
        }
      } else jetCore.visible = jetShell.visible = false;
      for (const m of pools) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    },
  };
}