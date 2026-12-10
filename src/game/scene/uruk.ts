// Lantai 101 — Throne of Babylon: arena marmer obsidian di puncak ziggurat, padang pasir dan kota Uruk malam hari.
import * as THREE from "three";
import { organicArenaRadius, SECRET_STAGE } from "../rules";
import { PB, box, cone, cyl, glowSprite, sph, tor } from "./builders";

const PI = Math.PI;
const TAU = PI * 2;
const R = organicArenaRadius(SECRET_STAGE, 0);
const GOLD = 0xe7b844, GOLD2 = 0xb98a2a, OBS = 0x0d0c12, STONE = 0x3b3344, SAND = 0x3a3038, MUD = 0x4a3c45, RED = 0x8f1219;
/** Pseudo-random stabil agar kota selalu sama. */
const rr = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Lantai obsidian mengilap + lingkaran sihir astronomi (map) dan garis emas bercahaya (emissive). */
function floorMaps() {
  const S = 1024, c = S / 2;
  const base = document.createElement("canvas"); base.width = base.height = S;
  const glow = document.createElement("canvas"); glow.width = glow.height = S;
  const b = base.getContext("2d")!, gl = glow.getContext("2d")!;
  const grd = b.createRadialGradient(c, c, 0, c, c, c);
  grd.addColorStop(0, "#15131c"); grd.addColorStop(1, "#060509");
  b.fillStyle = grd; b.fillRect(0, 0, S, S);
  // urat marmer tipis
  for (let i = 0; i < 70; i++) {
    b.strokeStyle = `rgba(${150 + rr(i) * 60},${140 + rr(i + 3) * 50},${170 + rr(i + 5) * 60},${0.04 + rr(i + 7) * 0.07})`;
    b.lineWidth = 0.6 + rr(i + 9) * 1.8;
    b.beginPath();
    let x = rr(i + 11) * S, y = rr(i + 13) * S;
    b.moveTo(x, y);
    for (let k = 0; k < 6; k++) { const nx = x + (rr(i * 7 + k) - 0.5) * 220, ny = y + (rr(i * 9 + k) - 0.5) * 220; b.quadraticCurveTo((x + nx) / 2 + 30, (y + ny) / 2 - 30, nx, ny); x = nx; y = ny; }
    b.stroke();
  }
  gl.fillStyle = "#000"; gl.fillRect(0, 0, S, S);
  const both = (fn: (x: CanvasRenderingContext2D) => void) => { fn(b); fn(gl); };
  const ring = (r: number, w: number) => both((x) => { x.lineWidth = w; x.beginPath(); x.arc(c, c, r, 0, TAU); x.stroke(); });
  both((x) => { x.strokeStyle = "#ffcf5a"; x.fillStyle = "#ffcf5a"; });
  // cincin konsentris
  for (const [r, w] of [[500, 6], [486, 2], [430, 3], [420, 1.5], [330, 3], [250, 2], [170, 3], [90, 2], [40, 3]] as const) ring(r, w);
  // 12 pembagian zodiak + tanda tick
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    both((x) => { x.lineWidth = 2.5; x.beginPath(); x.moveTo(c + Math.cos(a) * 330, c + Math.sin(a) * 330); x.lineTo(c + Math.cos(a) * 486, c + Math.sin(a) * 486); x.stroke(); });
    // simbol bintang/planet di tiap rumah
    const m = (i + 0.5) / 12 * TAU;
    both((x) => { x.beginPath(); x.arc(c + Math.cos(m) * 458, c + Math.sin(m) * 458, 9, 0, TAU); x.stroke(); x.beginPath(); x.arc(c + Math.cos(m) * 458, c + Math.sin(m) * 458, 3, 0, TAU); x.fill(); });
  }
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * TAU, l = i % 5 === 0 ? 22 : 10;
    both((x) => { x.lineWidth = 1.5; x.beginPath(); x.moveTo(c + Math.cos(a) * 420, c + Math.sin(a) * 420); x.lineTo(c + Math.cos(a) * (420 - l), c + Math.sin(a) * (420 - l)); x.stroke(); });
  }
  // aksara paku (cuneiform) di sabuk dalam
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * TAU;
    both((x) => { x.save(); x.translate(c + Math.cos(a) * 290, c + Math.sin(a) * 290); x.rotate(a + PI / 2); x.fillRect(-7, -2, 14, 4); if (i % 2) x.fillRect(-2, -9, 4, 9); else x.fillRect(4, -6, 3, 6); x.restore(); });
  }
  // bintang 12 sudut & heksagram di pusat
  const star = (n: number, r1: number, r2: number, rot: number, w: number) => both((x) => {
    x.lineWidth = w; x.beginPath();
    for (let i = 0; i <= n * 2; i++) { const a = rot + (i / (n * 2)) * TAU, r = i % 2 ? r2 : r1; const px = c + Math.cos(a) * r, py = c + Math.sin(a) * r; i ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.stroke();
  });
  star(12, 248, 175, 0, 2.5);
  star(6, 168, 92, PI / 6, 2);
  // orbit planet
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3, r = 100 + i * 21;
    both((x) => { x.beginPath(); x.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, 6 + (i % 3) * 2, 0, TAU); x.fill(); });
  }
  // 8 jalur garis emas dari pusat ke tepi
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + PI / 8;
    both((x) => { x.lineWidth = 4; x.beginPath(); x.moveTo(c + Math.cos(a) * 40, c + Math.sin(a) * 40); x.lineTo(c + Math.cos(a) * 500, c + Math.sin(a) * 500); x.stroke(); });
  }
  const map = new THREE.CanvasTexture(base); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const em = new THREE.CanvasTexture(glow); em.colorSpace = THREE.SRGBColorSpace; em.anisotropy = 4;
  return { map, em };
}

export function createUruk() {
  // ================================================================ arena (terrain)
  const terrain = new THREE.Group();
  terrain.name = "boss-terrain-uruk";
  terrain.visible = false;
  const { map, em } = floorMaps();
  const topMat = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffc54a, emissiveIntensity: 1.25, roughness: 0.18, metalness: 0.35 });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x14121a, roughness: 0.4, metalness: 0.3 });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(R + 1, R + 0.6, 2.2, 96), [sideMat, topMat, sideMat]);
  floor.position.y = -1.1;
  terrain.add(floor);
  // garis emas bercahaya di tepi lantai
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R + 0.95, 0.09, 6, 120), new THREE.MeshBasicMaterial({ color: 0xffcf5a, fog: false }));
  rim.rotation.x = PI / 2; rim.position.y = 0.02;
  terrain.add(rim);

  const ap = new PB();
  // pagar obsidian-emas mengelilingi arena
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * TAU;
    if (Math.abs(Math.sin(a) + 1) < 0.04) continue; // celah di depan singgasana (utara, -Z)
    const x = Math.cos(a) * (R + 1.4), z = Math.sin(a) * (R + 1.4);
    ap.add(box(0.35, 1.1, 0.35), OBS, [x, 0.55, z], [0, -a, 0]);
    ap.add(box(0.45, 0.12, 0.45), GOLD, [x, 1.16, z], [0, -a, 0]);
  }
  // 8 pilar obsidian berlentera api emas di tepi arena
  const flames: THREE.Sprite[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + PI / 8;
    const x = Math.cos(a) * (R + 2.6), z = Math.sin(a) * (R + 2.6);
    ap.add(box(1.6, 0.6, 1.6), GOLD2, [x, 0.3, z]);
    ap.add(cyl(0.55, 0.65, 7, 8), OBS, [x, 3.9, z]);
    ap.add(tor(0.62, 0.06, TAU, 12), GOLD, [x, 2.2, z], [PI / 2, 0, 0]);
    ap.add(tor(0.62, 0.06, TAU, 12), GOLD, [x, 5.8, z], [PI / 2, 0, 0]);
    ap.add(cyl(0.95, 0.5, 0.6, 8), GOLD, [x, 7.7, z]);
    ap.aim(cone(0.45, 1.3, 6), 0xffb43a, [x, 8.1, z], [0, 1, 0], 1, "glow");
    const f = glowSprite(0xffa630, 4.2, 0.75); f.position.set(x, 8.6, z); terrain.add(f); flames.push(f);
  }
  // ---------- singgasana emas di sisi utara (-Z) ----------
  const tz = -(R + 4.5);
  for (let s = 0; s < 4; s++) ap.add(box(12 - s * 1.8, 0.55, 7 - s * 1.2), s % 2 ? GOLD2 : OBS, [0, 0.27 - 0.55 + s * 0.55 + 0.28, tz - s * 0.2]);
  for (let s = 0; s < 4; s++) ap.add(box(5, 0.28, 0.9), GOLD, [0, 0.14 + s * 0.28, tz + 3.6 - s * 0.5]);
  const ty = 2.2;
  ap.add(box(2.6, 0.5, 2.2), GOLD, [0, ty + 0.25, tz - 0.6])           // dudukan
    .add(box(2.3, 0.18, 1.9), RED, [0, ty + 0.58, tz - 0.55])           // bantal merah
    .add(box(2.8, 5.2, 0.45), GOLD, [0, ty + 2.6, tz - 1.7])            // sandaran tinggi
    .add(box(2.2, 4.4, 0.1), 0x1a1f3d, [0, ty + 2.6, tz - 1.45])        // panel navy
    .add(tor(0.75, 0.1, TAU, 24), GOLD, [0, ty + 4.0, tz - 1.4])         // cakram matahari
    .add(cone(0.35, 1.2, 4), GOLD, [0, ty + 5.8, tz - 1.7])
    .add(sph(0.25, 8, 6), 0xff3b2a, [0, ty + 4.0, tz - 1.35], [0, 0, 0], 1, "glow");
  for (const s of [-1, 1]) {
    ap.add(box(0.45, 1.1, 2.2), GOLD2, [s * 1.45, ty + 0.75, tz - 0.6])   // lengan kursi
      .add(sph(0.3, 8, 6), GOLD, [s * 1.45, ty + 1.4, tz + 0.4])
      .aim(cone(0.25, 1.6, 4), GOLD, [s * 1.2, ty + 5.4, tz - 1.7], [s * 0.4, 1, 0])
      .add(box(1.1, 3.4, 0.06), RED, [s * 3.4, ty + 3.2, tz - 1.9])       // panji merah
      .add(box(1.2, 0.15, 0.15), GOLD, [s * 3.4, ty + 4.95, tz - 1.9]);
    // obor emas besar di kiri-kanan singgasana
    for (const dz of [1.5, -1.2]) {
      const x = s * 5.2, z = tz + dz;
      ap.add(cyl(0.12, 0.2, 3.6, 6), GOLD2, [x, ty - 0.4 + 1.8, z]).add(cyl(0.5, 0.18, 0.55, 8), GOLD, [x, ty + 1.7, z])
        .aim(cone(0.35, 1, 6), 0xffb43a, [x, ty + 2.0, z], [0, 1, 0], 1, "glow");
      const f = glowSprite(0xffa630, 3.2, 0.8); f.position.set(x, ty + 2.5, z); terrain.add(f); flames.push(f);
    }
  }
  ap.build(terrain);
  // basis ziggurat bertingkat di bawah arena, turun ke padang pasir
  const bp = new PB();
  for (let i = 0; i < 3; i++) bp.add(cyl(R + 3 + i * 6, R + 6 + i * 6, 3, 48), i % 2 ? STONE : 0x2d2735, [0, -3.6 - i * 3, 0]);
  for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; bp.add(box(1.2, 0.25, 0.4), GOLD2, [Math.cos(a) * (R + 4.3), -2.25, Math.sin(a) * (R + 4.3)], [0, -a, 0], 1, "glow"); }
  bp.build(terrain);

  // ================================================================ pemandangan luar (kota Uruk & gurun)
  const city = new THREE.Group();
  city.name = "uruk-city";
  city.visible = false;
  // padang pasir bergelombang
  const dune = new THREE.PlaneGeometry(900, 900, 90, 90);
  dune.rotateX(-PI / 2);
  const pos = dune.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), d = Math.hypot(x, z);
    const h = Math.sin(x * 0.03 + Math.cos(z * 0.02) * 2) * 2.2 + Math.sin(z * 0.045 + x * 0.01) * 1.4 + Math.sin((x + z) * 0.11) * 0.3;
    pos.setY(i, -12 + h * Math.min(1, Math.max(0, (d - 45) / 40)));
  }
  dune.computeVertexNormals();
  city.add(new THREE.Mesh(dune, new THREE.MeshStandardMaterial({ color: 0x5a4a52, roughness: 1, metalness: 0 })));

  const cp = new PB();
  const lamps: THREE.Sprite[] = [];
  const lamp = (x: number, y: number, z: number, s = 5) => { const f = glowSprite(0xffaa38, s, 0.85); f.position.set(x, y, z); city.add(f); lamps.push(f); };
  /** Ziggurat bertingkat dengan tangga tengah dan kuil emas di puncak. */
  const ziggurat = (x: number, z: number, w: number, tiers: number, rot: number, scale = 1) => {
    let y = -12, ww = w;
    for (let i = 0; i < tiers; i++) {
      const h = 7 * scale;
      cp.add(box(ww, h, ww * 0.85), i % 2 ? MUD : STONE, [x, y + h / 2, z], [0, rot, 0]);
      cp.add(box(ww + 0.6, 0.6, ww * 0.85 + 0.6), GOLD2, [x, y + h, z], [0, rot, 0]);
      y += h; ww *= 0.72;
    }
    const fx = Math.sin(rot), fz = Math.cos(rot);
    cp.add(box(w * 0.14, (y + 12) * 0.98, w * 0.55), SAND, [x + fx * w * 0.45, (y - 12) / 2, z + fz * w * 0.45], [-0.75, rot, 0]); // tangga
    cp.add(box(ww * 1.1, 5 * scale, ww), GOLD, [x, y + 2.5 * scale, z], [0, rot, 0]);
    cp.aim(cone(ww * 0.5, 4 * scale, 4), GOLD, [x, y + 5 * scale, z], [0, 1, 0]);
    lamp(x, y + 7 * scale, z, 14 * scale);
    lamp(x + fx * ww, y + 2 * scale, z + fz * ww, 6 * scale);
  };
  ziggurat(0, -150, 70, 5, 0, 1.6);    // E-anna agung tepat di belakang singgasana
  ziggurat(-120, -90, 42, 4, 0.9, 1.1);
  ziggurat(125, -80, 46, 4, -0.8, 1.15);
  ziggurat(-95, 120, 36, 3, 2.4, 1);
  // menara kuil Mesopotamia
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.2, r = 95 + rr(i) * 40;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, h = 22 + rr(i + 4) * 26;
    cp.add(box(7, h, 7), i % 2 ? STONE : MUD, [x, -12 + h / 2, z], [0, a, 0]);
    for (let c = 0; c < 4; c++) { const ca = a + c * PI / 2; cp.add(box(1.6, 2, 1.6), STONE, [x + Math.cos(ca) * 3, -12 + h + 1, z + Math.sin(ca) * 3]); }
    cp.add(box(7.4, 0.6, 7.4), GOLD2, [x, -12 + h * 0.7, z], [0, a, 0]);
    lamp(x, -12 + h + 3, z, 7);
  }
  // rumah-rumah beratap datar dengan jendela menyala
  for (let i = 0; i < 220; i++) {
    const a = rr(i * 3) * TAU, r = 60 + rr(i * 5) * 85;
    if (Math.abs(Math.atan2(Math.sin(a + PI / 2), Math.cos(a + PI / 2))) < 0.25 && r < 120) continue; // jalan raya menuju E-anna
    const x = Math.cos(a) * r, z = Math.sin(a) * r, w = 4 + rr(i) * 5, h = 3 + rr(i + 1) * 6;
    cp.add(box(w, h, w * (0.7 + rr(i + 2) * 0.5)), i % 3 ? MUD : SAND, [x, -12 + h / 2, z], [0, a, 0]);
    if (i % 2 === 0) cp.add(box(0.6, 0.8, 0.1), 0xffb94d, [x + Math.cos(a) * -w * 0.52, -12 + h * 0.55, z + Math.sin(a) * -w * 0.52], [0, a + PI / 2, 0], 1, "glow");
  }
  // tembok kota melingkar dengan menara jaga
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * TAU, r = 165;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    cp.add(box(17, 12, 4), STONE, [x, -6, z], [0, -a + PI / 2, 0]);
    if (i % 4 === 0) { cp.add(box(7, 18, 7), MUD, [x, -3, z], [0, -a, 0]); lamp(x, 7.5, z, 6); }
  }
  // pilar batu raksasa dengan lentera api emas
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + 0.11, r = 52 + (i % 2) * 6;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, h = 26 + (i % 3) * 5;
    cp.add(cyl(1.8, 2.4, h, 8), STONE, [x, -12 + h / 2, z])
      .add(box(5, 1.4, 5), GOLD2, [x, -12 + h + 0.7, z])
      .add(cyl(2, 1.1, 1.4, 8), GOLD, [x, -12 + h + 2.1, z])
      .aim(cone(1.1, 2.6, 6), 0xffb43a, [x, -12 + h + 2.8, z], [0, 1, 0], 1, "glow");
    lamp(x, -12 + h + 4, z, 9);
  }
  // pohon kurma
  for (let i = 0; i < 26; i++) {
    const a = rr(i * 11) * TAU, r = 48 + rr(i * 13) * 30;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, h = 7 + rr(i) * 4;
    cp.aim(cyl(0.25, 0.4, h, 5), 0x2a2026, [x, -12 + h / 2, z], [rr(i + 1) * 0.3 - 0.15, 1, 0]);
    for (let l = 0; l < 6; l++) { const la = (l / 6) * TAU; cp.aim(cone(0.5, 3.5, 3), 0x1f2b26, [x + Math.cos(la) * 1.4, -12 + h, z + Math.sin(la) * 1.4], [Math.cos(la), -0.35, Math.sin(la)]); }
  }
  cp.build(city);
  // jembatan cahaya astral membentang di kejauhan
  const bridgeMat = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const bridge = new THREE.Group();
  const seg = 60;
  for (let i = 0; i < seg; i++) {
    const k0 = i / seg, k1 = (i + 1) / seg;
    const p = (k: number) => new THREE.Vector3(-230 + k * 460, 35 + Math.sin(k * PI) * 75, -210 + Math.sin(k * PI) * 30);
    const a = p(k0), b = p(k1), mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.BoxGeometry(6, 0.5, len), bridgeMat);
    m.position.copy(mid); m.lookAt(b);
    bridge.add(m);
    if (i % 6 === 0) { const s = glowSprite(0xffe7a8, 10, 0.5); s.position.copy(mid); bridge.add(s); }
  }
  city.add(bridge);

  return {
    terrain,
    city,
    update(t: number, rift: number) {
      flames.forEach((f, i) => { f.material.opacity = 0.65 + Math.sin(t * 11 + i * 1.7) * 0.12 + Math.sin(t * 23 + i) * 0.06; f.scale.setScalar(f.userData["s"] ??= f.scale.x); f.scale.multiplyScalar(1 + Math.sin(t * 9 + i) * 0.06); });
      lamps.forEach((f, i) => { f.material.opacity = 0.75 + Math.sin(t * 7 + i * 2.3) * 0.12; });
      bridgeMat.opacity = 0.45 + Math.sin(t * 1.3) * 0.1;
      bridgeMat.color.setRGB(0.62 + rift * 0.38, 0.85 - rift * 0.55, 1 - rift * 0.75);
      topMat.emissiveIntensity = 1.15 + Math.sin(t * 1.6) * 0.15;
      topMat.emissive.setRGB(1, 0.77 - rift * 0.5, 0.29 - rift * 0.2);
    },
  };
}