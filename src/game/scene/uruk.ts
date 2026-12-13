// Lantai 101 — Alun-alun Uruk: arena bata batu kapur di puncak ziggurat, Gerbang Ishtar lapis lazuli, kota Uruk saat senja.
import * as THREE from "three";
import { organicArenaRadius, SECRET_STAGE } from "../rules";
import { PB, box, cone, cyl, glowSprite, sph, tor } from "./builders";

const PI = Math.PI;
const TAU = PI * 2;
const R = organicArenaRadius(SECRET_STAGE, 0);
const GOLD = 0xe7b844, GOLD2 = 0xb98a2a, OBS = 0x24428f, STONE = 0x9c7a55, SAND = 0xc9a774, MUD = 0xa47a50, RED = 0x8f1219, LAPIS = 0x23479a, PALM = 0x3f7a3a, TRUNK = 0x6b4a2e;
/** Pseudo-random stabil agar kota selalu sama. */
const Z0: [number, number, number] = [0, 0, 0];
const TILE = 0x1d3f8f, TILE2 = 0x2c5cc0, CREAM = 0xe8d2a2, CEDAR = 0x5a3a22;
const rr = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Lantai bata batu kapur hangat ala Uruk: alur bata melingkar, sabuk lapis lazuli dengan roset emas (gaya Gerbang Ishtar),
 *  cakram matahari Shamash di pusat. Garis emas hanya berpendar tipis agar tidak menyilaukan. */
function floorMaps() {
  // HD: kanvas 2048 px (koordinat gambar tetap 1024 lalu di-skala 2x) agar bata & ornamen tajam dari dekat
  const S = 1024, c = S / 2, HD = 2;
  const base = document.createElement("canvas"); base.width = base.height = S * HD;
  const glow = document.createElement("canvas"); glow.width = glow.height = S * HD;
  const b = base.getContext("2d")!, gl = glow.getContext("2d")!;
  b.scale(HD, HD); gl.scale(HD, HD);
  const grd = b.createRadialGradient(c, c, 0, c, c, c);
  grd.addColorStop(0, "#d9c29a"); grd.addColorStop(0.7, "#c8ab7e"); grd.addColorStop(1, "#a9895e");
  b.fillStyle = grd; b.fillRect(0, 0, S, S);
  gl.fillStyle = "#000"; gl.fillRect(0, 0, S, S);
  // alur bata melingkar (mortar tipis) dengan variasi warna tiap bata
  for (let ring = 0; ring < 22; ring++) {
    const r0 = 60 + ring * 20, r1 = r0 + 20;
    if (r0 > 470 && r0 < 432 + 60) continue;
    const n = Math.max(8, Math.round((TAU * r0) / 46));
    for (let i = 0; i < n; i++) {
      const a0 = ((i + (ring % 2) * 0.5) / n) * TAU, a1 = a0 + TAU / n;
      const shade = 0.9 + rr(ring * 131 + i) * 0.16;
      b.fillStyle = `rgba(${Math.round(205 * shade)},${Math.round(176 * shade)},${Math.round(128 * shade)},0.55)`;
      b.beginPath(); b.arc(c, c, r1 - 1.5, a0 + 0.004, a1 - 0.004); b.arc(c, c, r0 + 1.5, a1 - 0.004, a0 + 0.004, true); b.closePath(); b.fill();
    }
    b.strokeStyle = "rgba(90,66,40,0.35)"; b.lineWidth = 2; b.beginPath(); b.arc(c, c, r0, 0, TAU); b.stroke();
    // nat radial tipis antar-bata + sorot tepi atas bata (kesan timbul)
    b.strokeStyle = "rgba(80,58,34,0.28)"; b.lineWidth = 0.9;
    for (let i = 0; i < n; i++) {
      const a = ((i + (ring % 2) * 0.5) / n) * TAU;
      b.beginPath(); b.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); b.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); b.stroke();
    }
    b.strokeStyle = "rgba(255,240,205,0.18)"; b.lineWidth = 0.8; b.beginPath(); b.arc(c, c, r1 - 2.2, 0, TAU); b.stroke();
  }
  // butiran batu kapur halus (noise) agar permukaan tidak datar/buram
  for (let i = 0; i < 14000; i++) {
    const x = rr(i * 7.3) * S, y = rr(i * 3.1 + 9) * S, d = rr(i * 1.7 + 4);
    b.fillStyle = d > 0.5 ? `rgba(255,244,215,${0.05 + d * 0.06})` : `rgba(70,48,26,${0.05 + d * 0.08})`;
    b.fillRect(x, y, 0.8 + d * 1.2, 0.8 + d * 1.2);
  }
  // retak & noda usia yang samar
  b.strokeStyle = "rgba(85,60,36,0.22)"; b.lineWidth = 0.7;
  for (let i = 0; i < 70; i++) {
    let x = rr(i * 13.7) * S, y = rr(i * 5.9 + 2) * S;
    b.beginPath(); b.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += (rr(i * 31 + k) - 0.5) * 26; y += (rr(i * 17 + k * 3) - 0.5) * 26; b.lineTo(x, y); }
    b.stroke();
  }
  // sabuk lapis lazuli biru dengan roset emas (Gerbang Ishtar)
  b.strokeStyle = "#23479a"; b.lineWidth = 46; b.beginPath(); b.arc(c, c, 455, 0, TAU); b.stroke();
  b.strokeStyle = "#e3b54a"; b.lineWidth = 4; for (const r of [431, 479]) { b.beginPath(); b.arc(c, c, r, 0, TAU); b.stroke(); }
  gl.strokeStyle = "#7a5a1a"; gl.lineWidth = 3; for (const r of [431, 479]) { gl.beginPath(); gl.arc(c, c, r, 0, TAU); gl.stroke(); }
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU, x = c + Math.cos(a) * 455, y = c + Math.sin(a) * 455;
    b.fillStyle = "#f0c860";
    for (let k = 0; k < 8; k++) { const ka = (k / 8) * TAU; b.beginPath(); b.ellipse(x + Math.cos(ka) * 7, y + Math.sin(ka) * 7, 6, 3, ka, 0, TAU); b.fill(); }
    b.fillStyle = "#fff2c0"; b.beginPath(); b.arc(x, y, 4, 0, TAU); b.fill();
  }
  // jalur bata gelap menuju 4 arah mata angin
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    b.save(); b.translate(c, c); b.rotate(a);
    b.fillStyle = "rgba(150,112,70,0.45)"; b.fillRect(130, -26, 300, 52);
    b.strokeStyle = "#d9a84a"; b.lineWidth = 3; b.strokeRect(130, -26, 300, 52);
    b.restore();
  }
  // cakram matahari Shamash di pusat: bintang 8 sudut emas bergelombang
  const star = (x: CanvasRenderingContext2D, rays: number, r1: number, r2: number, fill: string) => {
    x.fillStyle = fill; x.beginPath();
    for (let i = 0; i <= rays * 2; i++) { const a = (i / (rays * 2)) * TAU, r = i % 2 ? r2 : r1; const px = c + Math.cos(a) * r, py = c + Math.sin(a) * r; if (i) x.lineTo(px, py); else x.moveTo(px, py); }
    x.closePath(); x.fill();
  };
  b.fillStyle = "#23479a"; b.beginPath(); b.arc(c, c, 120, 0, TAU); b.fill();
  star(b, 8, 112, 58, "#e8bb50");
  star(b, 8, 70, 34, "#fbe3a0");
  b.fillStyle = "#e8bb50"; b.beginPath(); b.arc(c, c, 26, 0, TAU); b.fill();
  star(gl, 8, 112, 58, "#5a4210"); gl.fillStyle = "#6a5014"; gl.beginPath(); gl.arc(c, c, 26, 0, TAU); gl.fill();
  // aksara paku kecil di sekeliling cakram
  b.fillStyle = "rgba(80,56,30,0.6)";
  for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; b.save(); b.translate(c + Math.cos(a) * 150, c + Math.sin(a) * 150); b.rotate(a + PI / 2); b.fillRect(-6, -2, 12, 4); if (i % 2) b.fillRect(-2, -8, 4, 8); else b.fillRect(3, -5, 3, 5); b.restore(); }
  const map = new THREE.CanvasTexture(base); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16;
  const em = new THREE.CanvasTexture(glow); em.colorSpace = THREE.SRGBColorSpace; em.anisotropy = 16;
  // peta relief (bump) dari kecerahan lantai: nat & retak tampak masuk, bata timbul
  const bump = new THREE.CanvasTexture(base); bump.anisotropy = 16;
  return { map, em, bump };
}

export function createUruk() {
  // ================================================================ arena (terrain)
  const terrain = new THREE.Group();
  terrain.name = "boss-terrain-uruk";
  terrain.visible = false;
  const { map, em, bump } = floorMaps();
  const topMat = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffc54a, emissiveIntensity: 0.35, roughness: 0.78, metalness: 0.06, bumpMap: bump, bumpScale: 1.4 });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0xa8865c, roughness: 0.9, metalness: 0 });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(R + 1, R + 0.6, 2.2, 160), [sideMat, topMat, sideMat]);
  floor.position.y = -1.1;
  terrain.add(floor);
  // garis emas bercahaya di tepi lantai
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R + 0.95, 0.12, 6, 160), new THREE.MeshStandardMaterial({ color: 0xe7b844, roughness: 0.35, metalness: 0.6 }));
  rim.rotation.x = PI / 2; rim.position.y = 0.02;
  terrain.add(rim);

  const ap = new PB();
  // pagar obsidian-emas mengelilingi arena
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * TAU;
    if (Math.abs(Math.sin(a) + 1) < 0.04) continue; // celah di depan singgasana (utara, -Z)
    const x = Math.cos(a) * (R + 1.4), z = Math.sin(a) * (R + 1.4);
    ap.add(box(0.35, 1.1, 0.35), OBS, [x, 0.55, z], [0, -a, 0]);
    ap.add(box(0.45, 0.12, 0.45), GOLD, [x, 1.16, z], [0, -a, 0]);
  }
  // 8 pilar obsidian berlentera api emas di tepi arena
  const flames: THREE.Sprite[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + PI / 10;
    if (Math.abs(Math.sin(a)) > 0.92) continue; // jangan menutupi Gerbang Ishtar (selatan, +Z) maupun singgasana (utara, -Z)
    const x = Math.cos(a) * (R + 2.6), z = Math.sin(a) * (R + 2.6);
    ap.add(box(1.6, 0.6, 1.6), GOLD2, [x, 0.3, z]);
    ap.add(cyl(0.55, 0.65, 7, 8), LAPIS, [x, 3.9, z]);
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
  // ---------- Gerbang Ishtar lapis lazuli di sisi selatan (+Z), relief singa & naga emas ----------
  const gz = R + 5;
  for (const s of [-1, 1]) {
    const x = s * 5.2;
    ap.add(box(4, 13, 4), LAPIS, [x, 6.5 - 0.5, gz]);
    for (let k = 0; k < 6; k++) ap.add(box(1.1, 1.3, 0.12), 0xe7c45a, [x, 1.6 + k * 1.9, gz - 2.05]);
    for (let k = 0; k < 5; k++) ap.add(box(0.9, 0.9, 0.9), LAPIS, [x - 1.5 + k * 0.75, 13.4, gz]);
    ap.add(box(4.3, 0.3, 4.3), GOLD, [x, 12.8, gz]);
  }
  ap.add(box(6.4, 3, 4), LAPIS, [0, 10.5, gz]).add(box(6.6, 0.3, 4.2), GOLD, [0, 9, gz]);
  for (let k = 0; k < 9; k++) { const a = PI * (k / 8); ap.add(box(0.5, 0.5, 4.1), GOLD, [Math.cos(a) * 3.1, 9 - Math.sin(a) * -0.01 - 0.3, gz]); }
  for (let k = 0; k < 7; k++) ap.add(box(0.7, 0.7, 0.12), 0xf0c860, [-2.4 + k * 0.8, 10.5, gz - 2.05]);
  ap.build(terrain);
  // basis ziggurat bertingkat di bawah arena, turun ke padang pasir
  const bp = new PB();
  for (let i = 0; i < 3; i++) bp.add(cyl(R + 3 + i * 6, R + 6 + i * 6, 3, 48), i % 2 ? STONE : 0xb8946a, [0, -3.6 - i * 3, 0]);
  for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; bp.add(box(1.2, 0.25, 0.4), GOLD2, [Math.cos(a) * (R + 4.3), -2.25, Math.sin(a) * (R + 4.3)], [0, -a, 0], 1, "glow"); }
  bp.build(terrain);

  // ================================================================ pemandangan luar (kota Uruk & gurun)
  const city = new THREE.Group();
  city.name = "uruk-city";
  // PERBAIKAN: kota dulu dibuat visible=false dan tidak pernah diaktifkan → pemandangan Uruk "hilang".
  city.visible = true;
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
  city.add(new THREE.Mesh(dune, new THREE.MeshStandardMaterial({ color: 0xb8936a, roughness: 1, metalness: 0 })));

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
      cp.add(box(ww + 1.4, 1.1, ww * 0.85 + 1.4), PALM, [x, y + h - 0.9, z], [0, rot, 0]); // taman gantung
      y += h; ww *= 0.72;
    }
    const fx = Math.sin(rot), fz = Math.cos(rot);
    // REVISI v5: tangga BERUNDAK sungguhan (dulu satu balok miring yang terlihat "nyasar" menimpa rumah).
    // Tiap anak tangga = balok dari tanah, hanya diputar di sumbu Y → selalu menempel rapi ke muka ziggurat.
    {
      const H = y + 12, zTop = (ww / 0.72) * 0.85 * 0.5, zBase = w * 0.85 * 0.5 + H * 0.5, N = 28, run = (zBase - zTop) / N, sw = w * 0.13;
      for (let k = 0; k < N; k++) {
        const hk = (H * (k + 1)) / N, lz = zBase - (k + 0.5) * run;
        cp.add(box(sw, hk, run * 1.02), k % 2 ? SAND : CREAM, [x + fx * lz, -12 + hk / 2, z + fz * lz], [0, rot, 0]);
        for (const s2 of [-1, 1]) cp.add(box(0.5, 0.9, run * 1.02), GOLD2, [x + fx * lz + fz * s2 * (sw / 2 + 0.25), -12 + hk + 0.45, z + fz * lz - fx * s2 * (sw / 2 + 0.25)], [0, rot, 0]);
        if (k % 7 === 6) for (const s2 of [-1, 1]) lamp(x + fx * lz + fz * s2 * (sw / 2 + 0.6), -12 + hk + 2, z + fz * lz - fx * s2 * (sw / 2 + 0.6), 3.5 * scale);
      }
    }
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
  // REVISI v5: perumahan HD — rumah bata lumpur menghadap pusat kota, bertingkat, parapet atap, pintu kayu,
  // jendela menyala, tenda kain di atap, pot & tanaman; disusun per cincin agar tidak saling tumpang tindih.
  const AWN = [0xb8332a, 0x2f5fa8, 0xd9a43a, 0xe8dcc0];
  const placed: [number, number, number][] = [];
  for (let i = 0; i < 420 && placed.length < 260; i++) {
    const a = rr(i * 3) * TAU, r = 60 + rr(i * 5) * 92;
    if (Math.abs(Math.atan2(Math.sin(a + PI / 2), Math.cos(a + PI / 2))) < 0.25 && r < 125) continue; // jalan raya menuju E-anna
    const x = Math.cos(a) * r, z = Math.sin(a) * r, w = 4 + rr(i) * 4.5, dpt = w * (0.75 + rr(i + 2) * 0.4), h = 3.2 + rr(i + 1) * 4.5;
    if (Math.hypot(x, z + 150) < 62 || Math.hypot(x + 120, z + 90) < 40 || Math.hypot(x - 125, z + 80) < 42 || Math.hypot(x + 95, z - 120) < 34) continue; // jangan tabrak ziggurat & tangganya
    if (Math.abs(x) < 14 && z > Math.max(58, R + 16) && z < Math.max(64, R + 22) + 66) continue;              // jalan pasar selatan
    if (placed.some(([px, pz, pr]) => Math.hypot(px - x, pz - z) < (pr + w) * 0.62)) continue;
    placed.push([x, z, w]);
    const th = Math.atan2(-x, -z), fx = Math.sin(th), fz = Math.cos(th), lx = Math.cos(th), lz = -Math.sin(th);
    const wall = i % 3 ? MUD : i % 2 ? SAND : CREAM;
    cp.add(box(w, h, dpt), wall, [x, -12 + h / 2, z], [0, th, 0]);
    cp.add(box(w + 0.3, 0.5, dpt + 0.3), STONE, [x, -12 + h + 0.25, z], [0, th, 0]);                  // parapet atap
    let top = h;
    if (i % 3 === 0) { const h2 = 2.6 + rr(i + 7) * 2; cp.add(box(w * 0.55, h2, dpt * 0.55), wall, [x - lx * w * 0.18, -12 + h + h2 / 2, z - lz * w * 0.18], [0, th, 0]); cp.add(box(w * 0.58, 0.4, dpt * 0.58), STONE, [x - lx * w * 0.18, -12 + h + h2 + 0.2, z - lz * w * 0.18], [0, th, 0]); top = h + h2; }
    cp.add(box(1.2, 2.1, 0.2), 0x4a2c16, [x + fx * (dpt / 2 + 0.05), -12 + 1.05, z + fz * (dpt / 2 + 0.05)], [0, th, 0]);       // pintu kayu
    cp.add(box(1.6, 0.25, 0.3), GOLD2, [x + fx * (dpt / 2 + 0.1), -12 + 2.25, z + fz * (dpt / 2 + 0.1)], [0, th, 0]);
    for (const s2 of [-1, 1]) if (rr(i + s2 * 9) > 0.35) cp.add(box(0.7, 0.8, 0.12), 0xffb94d, [x + fx * (dpt / 2 + 0.06) + lx * s2 * w * 0.3, -12 + Math.min(h - 1, 2.6), z + fz * (dpt / 2 + 0.06) + lz * s2 * w * 0.3], [0, th, 0], 1, "glow");
    if (i % 4 === 1) {                                                                                  // tenda kain di atap
      cp.add(box(w * 0.5, 0.12, dpt * 0.45), AWN[i % 4]!, [x + fx * dpt * 0.2, -12 + h + 2.1, z + fz * dpt * 0.2], [0.12, th, 0]);
      for (const s2 of [-1, 1]) cp.add(cyl(0.07, 0.07, 2, 5), TRUNK, [x + fx * dpt * 0.38 + lx * s2 * w * 0.24, -12 + h + 1, z + fz * dpt * 0.38 + lz * s2 * w * 0.24]);
    }
    if (i % 5 === 2) cp.add(cyl(0.35, 0.25, 0.6, 7), 0xa0522d, [x + lx * w * 0.3, -12 + top + 0.8, z + lz * w * 0.3]).add(sph(0.6, 7, 5), PALM, [x + lx * w * 0.3, -12 + top + 1.4, z + lz * w * 0.3]);
  }
  // pasar beratap kain warna-warni di sepanjang jalan raya selatan
  for (let k = 0; k < 14; k++) for (const sx of [-1, 1]) {
    const zz = Math.max(64, R + 22) + k * 4.4, xx = sx * 9;
    cp.add(box(3.4, 0.15, 3.2), AWN[(k + (sx > 0 ? 1 : 0)) % 4]!, [xx, -12 + 3.1, zz], [0, 0, sx * 0.18]);
    for (const c of [-1, 1]) cp.add(cyl(0.08, 0.08, 3, 5), TRUNK, [xx + c * 1.5, -12 + 1.5, zz + 1.4]);
    cp.add(box(2.8, 0.9, 1.4), TRUNK, [xx, -12 + 0.45, zz]).add(sph(0.4, 6, 4), k % 2 ? 0xd8a040 : 0x9a3a28, [xx - 0.6, -12 + 1.1, zz]).add(sph(0.4, 6, 4), 0x6a9a3a, [xx + 0.6, -12 + 1.1, zz]);
    if (k % 3 === 0) lamp(xx, -12 + 3.8, zz, 3.5);
  }
  // tembok kota melingkar dengan menara jaga
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * TAU, r = 165;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    cp.add(box(17, 12, 4), STONE, [x, -6, z], [0, -a + PI / 2, 0]);
    // REVISI v5: pita bata lapis berglasir + relief hewan emas + gerigi tembok
    cp.add(box(17.1, 2.2, 4.1), LAPIS, [x, -4, z], [0, -a + PI / 2, 0]);
    cp.add(box(1.6, 1.2, 0.2), GOLD, [x - Math.cos(a) * 2.1, -4, z - Math.sin(a) * 2.1], [0, -a + PI / 2, 0], 1, "glow");
    for (let c = -2; c <= 2; c++) cp.add(box(1.6, 1.6, 4.2), STONE, [x - Math.sin(a) * c * 3.4, 0.8, z + Math.cos(a) * c * 3.4], [0, -a + PI / 2, 0]);
    if (i % 4 === 0) { cp.add(box(7, 18, 7), MUD, [x, -3, z], [0, -a, 0]); cp.add(box(7.4, 2.4, 7.4), LAPIS, [x, 1, z], [0, -a, 0]); for (let c = 0; c < 4; c++) { const ca = -a + c * PI / 2 + PI / 4; cp.add(box(1.8, 2, 1.8), MUD, [x + Math.cos(ca) * 3, 7, z + Math.sin(ca) * 3]); } lamp(x, 7.5, z, 6); }
  }
  // pilar batu raksasa dengan lentera api emas
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + 0.11, r = 52 + (i % 2) * 6;
    if (Math.sin(a) < -0.85) continue; // biarkan pandangan ke singgasana (utara) bersih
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
    cp.aim(cyl(0.25, 0.4, h, 5), TRUNK, [x, -12 + h / 2, z], [rr(i + 1) * 0.3 - 0.15, 1, 0]);
    for (let l = 0; l < 6; l++) { const la = (l / 6) * TAU; cp.aim(cone(0.5, 3.5, 3), PALM, [x + Math.cos(la) * 1.4, -12 + h, z + Math.sin(la) * 1.4], [Math.cos(la), -0.35, Math.sin(la)]); }
  }
  // ================================================================ REVISI HD: Istana Kerajaan Uruk di belakang singgasana
  // Teras istana bertingkat + gerbang lapis (gaya Ishtar) + kolonade emas + taman gantung + lamassu penjaga.
  {
    const PZ = -(R + 34);                         // tepi depan teras istana (tepat di balik singgasana)
    // tiga teras raksasa naik ke belakang
    for (let i = 0; i < 3; i++) {
      const w = 120 - i * 26, d = 34 - i * 4, y0 = -12 + i * 9, z = PZ - 14 - i * 18;
      cp.add(box(w, 9, d), i % 2 ? SAND : CREAM, [0, y0 + 4.5, z]);
      cp.add(box(w + 1.2, 0.8, d + 1.2), GOLD2, [0, y0 + 9.2, z]);
      cp.add(box(w + 0.4, 1.4, 0.5), TILE, [0, y0 + 6.6, z + d / 2 + 0.05]);                     // pita ubin lapis
      for (let k = 0; k < Math.floor(w / 6); k++) cp.add(box(1.6, 0.9, 0.2), GOLD, [-w / 2 + 3 + k * 6, y0 + 6.6, z + d / 2 + 0.3], Z0, 1, "glow");   // relief singa/banteng emas
      // tanaman taman gantung menjuntai di tepi teras
      for (let k = 0; k < Math.floor(w / 4); k++) cp.add(box(2.6 + rr(i * 50 + k) * 1.4, 1.2 + rr(k + i) * 2.4, 1.2), PALM, [-w / 2 + 2 + k * 4, y0 + 8.6 - rr(k * 3 + i) * 1.4, z + d / 2 + 0.5]);
    }
    // tangga agung di tengah menuju gerbang
    // REVISI v6: tiap anak tangga kini PEJAL sampai tanah (dulu lempengan 1.2 m melayang → celah hitam di bawahnya)
    for (let k = 0; k < 18; k++) { const hgt = k * 1.5 + 1.2; cp.add(box(22 - k * 0.3, hgt, 2.25), k % 2 ? CREAM : SAND, [0, -12 + hgt / 2, PZ + 6 - k * 1.9]); }
    // Gerbang lapis agung (dua menara bergerigi + lengkung)
    // REVISI v6: gerbang dinaikkan agar ambang pintunya tepat di puncak tangga (dulu tangga menembus pintu → glitch hitam)
    const gz = PZ - 30, gy = 14.8;
    for (const sx of [-1, 1]) {
      cp.add(box(10, 34, 10), TILE, [sx * 11, gy + 17 - 9, gz]);
      cp.add(box(10.6, 1.2, 10.6), GOLD2, [sx * 11, gy + 25, gz]);
      for (let c = 0; c < 4; c++) cp.add(box(2, 2.4, 2), TILE2, [sx * 11 - 3.6 + c * 2.4, gy + 26.8, gz + 4.6]);   // gerigi
      for (let r2 = 0; r2 < 4; r2++) for (let c = 0; c < 2; c++) cp.add(box(2.2, 1.6, 0.3), r2 % 2 ? GOLD : CREAM, [sx * 11 - 2 + c * 4, gy + 2 + r2 * 5, gz + 5.1], Z0, 1, r2 % 2 ? "glow" : undefined);   // relief hewan suci
      lamp(sx * 11, gy + 30, gz + 5, 9);
    }
    cp.add(box(12, 20, 9), TILE2, [0, gy + 1, gz]);
    cp.add(tor(6, 1.1, PI, 20), GOLD, [0, gy + 11, gz + 4.7]);                                       // lengkung emas
    cp.add(box(7.4, 11, 0.4), 0xc8782a, [0, gy + 5.4, gz + 4.62], Z0, 1, "glow");                   // lorong gerbang diterangi obor (bukan hitam)
    cp.add(box(5.6, 9.4, 0.2), 0xffc86a, [0, gy + 4.8, gz + 4.84], Z0, 1, "glow");
    cp.add(box(9, 0.4, 0.4), GOLD, [0, gy + 18, gz + 4.8], Z0, 1, "glow");
    // lamassu (banteng bersayap) penjaga gerbang
    for (const sx of [-1, 1]) {
      // REVISI v6: lamassu dipindah ke teras di sisi tangga (dulu terkubur di anak tangga → hanya janggut hitam yang menyembul)
      const lx = sx * 11.5, lz = gz + 9, gy = 8.2;
      cp.add(box(2.4, 3.4, 6), CREAM, [lx, gy + 1.7, lz]);
      for (const fz of [-2.2, 2.2]) for (const fx of [-0.8, 0.8]) cp.add(cyl(0.45, 0.5, 2.4, 6), CREAM, [lx + fx, gy - 0.4, lz + fz]);
      cp.add(box(1.8, 2.2, 1.8), CREAM, [lx, gy + 4.2, lz + 3]);
      cp.add(cyl(1, 0.8, 1.6, 8), GOLD2, [lx, gy + 5.9, lz + 3]);                                    // mahkota bertanduk
      cp.add(box(1.4, 1.6, 1), 0x4a3c6a, [lx, gy + 3.2, lz + 3.8]);                                  // janggut lapis
      cp.add(box(0.4, 4.2, 6.2), GOLD2, [lx + sx * 1.3, gy + 3.6, lz - 0.4], [0.35, 0, 0]);          // sayap
    }
    // Aula istana bertiang di teras teratas + atap kayu aras berlapis emas
    const hz = PZ - 62, hy = 15;
    cp.add(box(70, 1.4, 30), CREAM, [0, hy + 0.7, hz]);
    for (let k = 0; k < 13; k++) for (const rz of [-11, 11]) {
      const x = -30 + k * 5;
      cp.add(cyl(0.9, 1.05, 14, 10), CREAM, [x, hy + 8.4, hz + rz]);
      cp.add(box(2.6, 1, 2.6), GOLD2, [x, hy + 15.9, hz + rz]);
      cp.add(box(2.4, 0.8, 2.4), GOLD2, [x, hy + 1.8, hz + rz]);
    }
    cp.add(box(66, 4, 26), TILE, [0, hy + 2.4 + 14, hz - 1]);
    cp.add(box(72, 1.2, 32), GOLD, [0, hy + 19, hz]);
    cp.add(box(70, 1.2, 0.6), GOLD, [0, hy + 17.4, hz + 13.2], Z0, 1, "glow");
    cp.add(box(30, 6, 18), CEDAR, [0, hy + 22.6, hz]);
    cp.add(box(31, 0.8, 19), GOLD2, [0, hy + 25.9, hz]);
    for (let k = 0; k < 9; k++) lamp(-28 + k * 7, hy + 9, hz + 13, 6);
    // taman gantung bertingkat di kiri-kanan istana (pohon kurma + air terjun kecil berkilau)
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const w = 26 - i * 5, x = sx * (56 + i * 2), z = PZ - 30 - i * 3, y = -12 + i * 8;
        cp.add(box(w, 8, w * 0.9), i % 2 ? CREAM : SAND, [x, y + 4, z]);
        cp.add(box(w + 1.6, 1.4, w * 0.9 + 1.6), PALM, [x, y + 8.4, z]);
        for (let k = 0; k < 4; k++) { const px = x - w / 2 + 3 + k * (w - 6) / 3, pz = z + w * 0.4, h = 5 + rr(k + i * 9) * 3; cp.add(cyl(0.2, 0.32, h, 5), TRUNK, [px, y + 8.6 + h / 2, pz]); for (let l = 0; l < 5; l++) { const la = (l / 5) * TAU; cp.aim(cone(0.45, 3, 3), PALM, [px + Math.cos(la) * 1.2, y + 8.6 + h, pz + Math.sin(la) * 1.2], [Math.cos(la), -0.35, Math.sin(la)]); } }
      }
      cp.add(box(2.4, 30, 0.4), 0x9fd8ff, [sx * 50, 3, PZ - 18], Z0, 1, "glow");                     // air terjun taman
    }
  }
  // Sungai Efrat melintasi kota (timur) dengan perahu layar
  {
    const water = new THREE.Mesh(new THREE.PlaneGeometry(26, 520, 1, 1), new THREE.MeshStandardMaterial({ color: 0x2f6f9a, roughness: 0.25, metalness: 0.3, emissive: 0x0a2236, emissiveIntensity: 0.6 }));
    water.rotation.x = -PI / 2; water.rotation.z = 0.35; water.position.set(150, -11.6, 0);
    city.add(water);
    for (let i = 0; i < 9; i++) {
      const k = (i / 8 - 0.5) * 420, x = 150 + Math.sin(0.35) * k + (i % 2 ? 4 : -4), z = Math.cos(0.35) * k;
      cp.add(box(2.2, 0.8, 7), CEDAR, [x, -11.2, z], [0, 0.35, 0]);
      cp.add(cyl(0.1, 0.1, 6, 4), CEDAR, [x, -8.2, z]);
      cp.add(box(0.12, 4, 3.6), CREAM, [x + 0.2, -7.8, z], [0, 0.35 + PI / 2, 0]);
    }
  }
  cp.build(city);
  // jembatan cahaya astral membentang di kejauhan
  const bridgeMat = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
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
      bridgeMat.opacity = 0.26 + Math.sin(t * 1.3) * 0.05;
      bridgeMat.color.setRGB(0.62 + rift * 0.38, 0.85 - rift * 0.55, 1 - rift * 0.75);
      // pendar lantai tetap & lembut (tanpa denyut) agar nyaman di mata
      topMat.emissiveIntensity = 0.35 + rift * 0.15;
      topMat.emissive.setRGB(1, 0.77 - rift * 0.4, 0.29 - rift * 0.15);
    },
  };
}