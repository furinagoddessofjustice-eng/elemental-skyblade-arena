// Ultimate (nuke) World Boss yang sinematik. Satu set efek per boss, di-pool, hanya aktif saat nuke berjalan.
//  25  Badai Salju Abadi     — badai salju se-arena, berlindung di kubah kristal es.
//  50  Meteor Lava Raksasa   — satu meteor raksasa jatuh dari langit ke kawah, lari keluar lingkaran.
//  75  Supernova Galaksi     — galaksi spiral memadat jadi bintang lalu meledak, lawan tarikan gravitasi.
//  100 Dekret Api Suci Atar   — Faravahar emas terbit, api suci menyapu arena, berlindung di altar api suci.
import * as THREE from "three";
import type { Game } from "../engine";
import { PB, crystal, glowSprite, mats } from "./builders";
import { plate, ring as hring, lathe } from "./heroKit";
import { createFlamePool, tickFlames } from "./fireFx";

const PI = Math.PI;
const TAU = PI * 2;
function material(color: number, opacity = 0.5, additive = true) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
}
function flat(geometry: THREE.BufferGeometry) { geometry.rotateX(-PI / 2); return geometry; }
const op = (m: THREE.Object3D | THREE.Material, v: number) => { ((m as THREE.Mesh).material as THREE.MeshBasicMaterial ?? m as THREE.MeshBasicMaterial).opacity = v; };
const sm = (a: number, b: number, k: number) => { const x = Math.min(1, Math.max(0, (k - a) / (b - a))); return x * x * (3 - 2 * x); };

function canvasTex(draw: (x: CanvasRenderingContext2D, s: number) => void, size = 256) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  draw(cv.getContext("2d")!, size);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** Garis-garis angin/salju diagonal (dipakai untuk dinding badai yang berputar). */
const streakTex = () => canvasTex((x, s) => {
  for (let i = 0; i < 90; i++) {
    const y = Math.random() * s, len = 20 + Math.random() * 70, a = 0.15 + Math.random() * 0.6;
    x.strokeStyle = `rgba(255,255,255,${a.toFixed(2)})`; x.lineWidth = 1 + Math.random() * 3;
    const x0 = Math.random() * s;
    x.beginPath(); x.moveTo(x0, y); x.lineTo(x0 + len, y - len * 0.35); x.stroke();
  }
});
/** Galaksi spiral: lengan bintang + inti terang. */
const galaxyTex = () => canvasTex((x, s) => {
  x.translate(s / 2, s / 2);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, s / 2);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.12, "rgba(255,220,255,0.9)"); g.addColorStop(0.4, "rgba(150,80,255,0.25)"); g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, s / 2, 0, TAU); x.fill();
  for (let arm = 0; arm < 4; arm++) for (let i = 0; i < 260; i++) {
    const k = i / 260, a = (arm * TAU) / 4 + k * 5.2 + (Math.random() - 0.5) * 0.35, r = 10 + k * (s / 2 - 14);
    x.fillStyle = `rgba(${200 + Math.random() * 55 | 0},${160 + Math.random() * 95 | 0},255,${((1 - k) * 0.85).toFixed(2)})`;
    x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, 0.6 + Math.random() * 2.2 * (1 - k * 0.5), 0, TAU); x.fill();
  }
}, 512);
/** Retakan lava menyala untuk permukaan meteor. */
const lavaTex = () => canvasTex((x, s) => {
  x.fillStyle = "#2a1410"; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 40; i++) {
    x.strokeStyle = i % 3 ? "#ff5a14" : "#ffc04a"; x.lineWidth = 1 + Math.random() * 3;
    let px = Math.random() * s, py = Math.random() * s;
    x.beginPath(); x.moveTo(px, py);
    for (let j = 0; j < 6; j++) { px += (Math.random() - 0.5) * 50; py += (Math.random() - 0.5) * 50; x.lineTo(px, py); }
    x.stroke();
  }
});

function warningBase(color: number) {
  const root = new THREE.Group();
  const disc = new THREE.Mesh(flat(new THREE.CircleGeometry(1, 72)), material(color, 0.1));
  disc.position.y = 0.035;
  const edge = new THREE.Mesh(flat(new THREE.RingGeometry(0.965, 1, 72)), material(color, 0.9));
  edge.position.y = 0.065;
  root.add(disc, edge);
  return { root, disc, edge };
}

export function createUltimates() {
  const root = new THREE.Group();
  const bases = [0x9fe6ff, 0xff5b1f, 0xffc23a, 0xffdf78].map(warningBase);
  bases.forEach((b) => { b.root.visible = false; root.add(b.root); });
  const o = new THREE.Object3D();

  // ------------------------------------------------------------ 25: BADAI SALJU ABADI
  const ice = new THREE.Group();
  bases[0]!.root.add(ice);
  const sTex = streakTex();
  const storm = [0, 1, 2].map((i) => {
    const m = material(i === 1 ? 0xffffff : 0xbfeeff, 0.4);
    const tex = sTex.clone(); tex.needsUpdate = true; tex.repeat.set(4 + i * 2, 2 + i);
    m.map = tex;
    const me = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64, 1, true), m);
    me.userData['r'] = [0.55, 0.8, 1.02][i]; me.userData['h'] = [16, 22, 28][i];
    ice.add(me);
    return me;
  });
  const snowFog = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 16, 0, TAU, 0, PI / 2), material(0xe6f8ff, 0.2, false));
  ice.add(snowFog);
  const FLAKES = 520;
  const flakes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.09, 0), material(0xffffff, 0.95), FLAKES);
  flakes.frustumCulled = false;
  ice.add(flakes);
  const flakeSeed = Array.from({ length: FLAKES }, (_, i) => ({ a: Math.random() * TAU, r: Math.sqrt(Math.random()), h: Math.random(), s: 0.6 + Math.random() * 1.6, k: i }));
  // kubah perlindungan kristal es di zona aman
  const shelters = [0, 1, 2].map(() => {
    const gp = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 14, 0, TAU, 0, PI / 2), new THREE.MeshBasicMaterial({ color: 0xbff2ff, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    const rim = new THREE.Mesh(flat(new THREE.RingGeometry(0.92, 1, 48)), material(0xffffff, 0.95));
    rim.position.y = 0.09;
    const pb = new PB();
    for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10; pb.aim(crystal(0.09, 0.9 + (i % 3) * 0.35, 6, 0.2), i % 2 ? 0xdffaff : 0x7fdcff, [Math.cos(a) * 0.98, 0, Math.sin(a) * 0.98], [Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3], 1, "glow"); }
    const spikes = pb.build(gp);
    gp.add(dome, rim);
    ice.add(gp);
    return { gp, dome, spikes };
  });
  // ledakan beku akhir: hutan duri es di seluruh arena
  const frostPb = new PB();
  for (let i = 0; i < 70; i++) { const a = i * 2.39996, r = 2.5 + Math.sqrt(i / 70) * 26; frostPb.aim(crystal(0.35 + (i % 4) * 0.12, 2.6 + (i % 5) * 0.9, 6, 0.22), i % 3 ? 0x9fe6ff : 0xe9fbff, [Math.cos(a) * r, -0.2, Math.sin(a) * r], [Math.cos(a) * 0.25, 1, Math.sin(a) * 0.25], 1, i % 2 ? "glow" : "ice"); }
  const frost = frostPb.build(ice);
  const iceFlash = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), material(0xffffff, 0));
  ice.add(iceFlash);

  // ------------------------------------------------------------ 50: METEOR LAVA RAKSASA
  const lava = new THREE.Group();
  bases[1]!.root.add(lava);
  const lTex = lavaTex();
  const meteor = new THREE.Group();
  const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), new THREE.MeshBasicMaterial({ map: lTex, fog: false }));
  // bentuk batu tidak bulat sempurna
  { const p = rock.geometry.getAttribute("position"); for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); const k = 1 + Math.sin(v.x * 5.1) * 0.08 + Math.cos(v.y * 4.3 + v.z * 3.7) * 0.09; p.setXYZ(i, v.x * k, v.y * k, v.z * k); } rock.geometry.computeVertexNormals(); }
  const heat = new THREE.Mesh(new THREE.SphereGeometry(1.18, 32, 20), material(0xff6a1a, 0.45));
  const trail = new THREE.Mesh(new THREE.ConeGeometry(1.15, 5, 32, 1, true), material(0xff5a1a, 0.45));
  trail.position.y = 2.6;
  const trail2 = new THREE.Mesh(new THREE.ConeGeometry(0.8, 6, 24, 1, true), material(0xff8a2a, 0.3));
  trail2.position.y = 3.4;
  const mGlow = glowSprite(0xff7a2a, 7, 0.8);
  meteor.add(rock, heat, trail, trail2, mGlow);
  lava.add(meteor);
  const crater = new THREE.Mesh(flat(new THREE.CircleGeometry(1, 64)), material(0xff3b0a, 0.25));
  crater.position.y = 0.08;
  lava.add(crater);
  const lavaRings = [0, 1, 2].map((i) => { const r = new THREE.Mesh(flat(new THREE.RingGeometry(0.85, 1, 64)), material(i === 1 ? 0xffc04a : 0xff4b12, 0.8)); r.position.y = 0.12 + i * 0.02; lava.add(r); return r; });
  const SMALL = 22;
  const smalls = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.7, 1), new THREE.MeshBasicMaterial({ map: lTex, fog: false }), SMALL);
  smalls.frustumCulled = false;
  lava.add(smalls);
  const boom = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, TAU, 0, PI / 2), material(0xff7a1a, 0));
  const boomCore = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, TAU, 0, PI / 2), material(0xfff0a0, 0));
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.6, 30, 32, 1, true), material(0xff8a2a, 0));
  pillar.position.y = 15;
  lava.add(boom, boomCore, pillar);

  // ------------------------------------------------------------ 75: SUPERNOVA GALAKSI
  const cosmic = new THREE.Group();
  bases[2]!.root.add(cosmic);
  const gTex = galaxyTex();
  const galaxy = new THREE.Mesh(flat(new THREE.CircleGeometry(1, 64)), new THREE.MeshBasicMaterial({ map: gTex, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  galaxy.position.y = 5;
  const galaxy2 = galaxy.clone(); galaxy2.material = (galaxy.material as THREE.MeshBasicMaterial).clone(); galaxy2.rotation.z = 0.6;
  // REVISI v5: nuke Qin "Penghakiman Kaisar" — pusaran galaksi diwarnai EMAS kekaisaran (bukan ungu)
  (galaxy.material as THREE.MeshBasicMaterial).color.set(0xffc860); (galaxy2.material as THREE.MeshBasicMaterial).color.set(0xffa830);
  cosmic.add(galaxy, galaxy2);
  const star = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
  star.position.y = 5;
  const corona = glowSprite(0xffd070, 10, 0.9); corona.position.y = 5;
  const corona2 = glowSprite(0xffffff, 5, 0.9); corona2.position.y = 5;
  cosmic.add(star, corona, corona2);
  const STARS = 160;
  const motes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.12, 0), material(0xfff0b0, 0.95), STARS);
  motes.frustumCulled = false;
  cosmic.add(motes);
  const nova = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), material(0xfff0c0, 0));
  const novaShell = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), material(0xff9a20, 0));
  const novaRing = new THREE.Mesh(hring(1, 0.06, TAU, 96), material(0xffffff, 0));
  novaRing.rotation.x = PI / 2; novaRing.position.y = 5;
  nova.position.y = novaShell.position.y = 5;
  cosmic.add(nova, novaShell, novaRing);

  // ------------------------------------------------------------ 100: DEKRET API SUCI ATAR (Koresh Agung / Cyrus the Great)
  // REVISI TOTAL (efek gerhana/pedang/salib bekas boss lama DIHAPUS). Lore Koresh: raja Persia, pelindung api suci
  // Zoroaster (Atar) & lambang Faravahar. Satu keluarga warna: EMAS · PUTIH · API JINGGA-EMAS — tanpa biru/ungu.
  //  1) Faravahar emas raksasa (cakram bersayap) terbit di langit di atas arena, sayapnya membentang seiring charge.
  //  2) Segel silinder Koresh (cincin aksara paku) berputar di lantai, lidah api suci merayap dari tepi ke tengah.
  //  3) 3 ALTAR API SUCI (Atashgah) = zona aman: tiang batu pasir + api putih-emas.
  //  4) Ledakan: Faravahar menyala, pilar api emas menghantam, lalu dinding api melingkar menyapu seluruh arena.
  const holy = new THREE.Group();
  bases[3]!.root.add(holy);
  const GOLD = 0xffc23a, PALE = 0xffe7a0, WHITE = 0xfff8e6, EMBER = 0xff9a2a, STONE = 0xd9b88a;
  // Faravahar
  const farG = new THREE.Group(); farG.position.set(0, 20, 0); holy.add(farG);
  const farDisc = new THREE.Mesh(hring(1.6, 0.32, TAU, 64), material(GOLD, 0.95)); farG.add(farDisc);
  const farCore = new THREE.Mesh(new THREE.CircleGeometry(1.25, 48), material(WHITE, 0.6)); farG.add(farCore);
  const farHalo = glowSprite(GOLD, 22, 0.8); farG.add(farHalo);
  const farHalo2 = glowSprite(WHITE, 9, 0.9); farG.add(farHalo2);
  const wingGeo = (len: number, h: number) => new THREE.ShapeGeometry(new THREE.Shape([
    new THREE.Vector2(0, h * 0.5), new THREE.Vector2(len, h * 0.42), new THREE.Vector2(len * 1.04, -h * 0.1), new THREE.Vector2(0, -h * 0.5),
  ]));
  const wings: THREE.Mesh[] = [];
  for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
    const w = new THREE.Mesh(wingGeo(6.5 - k * 1.4, 0.75), material(k === 1 ? PALE : GOLD, 0.9));
    w.position.set(side * 1.6, 0.9 - k * 0.8, 0.01 * k); w.scale.x = side;
    farG.add(w); wings.push(w);
  }
  const tail: THREE.Mesh[] = [];
  for (let k = 0; k < 3; k++) {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(2.6 - k * 0.6, 0.55), material(k === 1 ? PALE : GOLD, 0.9));
    t.position.set(0, -2.2 - k * 0.65, 0); farG.add(t); tail.push(t);
  }
  // kubah hangat (bukan gelap ungu) — langit memerah-emas saat dekret dibacakan
  const dark = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 16, 0, TAU, 0, PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a1404, transparent: true, opacity: 0, depthWrite: false, side: THREE.BackSide, fog: false }));
  holy.add(dark);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 30, 40, 1, true), material(PALE, 0));
  beam.position.y = 15; holy.add(beam);
  const beamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 30, 24, 1, true), material(WHITE, 0));
  beamCore.position.y = 15; holy.add(beamCore);
  // altar api suci (zona aman)
  const flameGeo = new THREE.ConeGeometry(0.28, 1.8, 7, 1, true);
  const altarStone = new PB()
    .add(new THREE.CylinderGeometry(0.62, 0.72, 0.35, 12), STONE, [0, 0.18, 0])
    .add(new THREE.CylinderGeometry(0.36, 0.48, 1.1, 12), STONE, [0, 0.9, 0])
    .add(new THREE.CylinderGeometry(0.6, 0.42, 0.3, 12), STONE, [0, 1.6, 0])
    .add(new THREE.TorusGeometry(0.6, 0.05, 6, 24), GOLD, [0, 1.76, 0], [PI / 2, 0, 0]).geometry("lit");
  const sanct = [0, 1, 2].map(() => {
    const gp = new THREE.Group();
    const stone = altarStone ? new THREE.Mesh(altarStone, mats().lit) : new THREE.Group();
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1, 9, 32, 1, true), material(GOLD, 0.22));
    col.position.y = 4.5;
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 9, 16, 1, true), material(WHITE, 0.45));
    core.position.y = 4.5;
    const rim = new THREE.Mesh(flat(new THREE.RingGeometry(0.93, 1, 64)), material(WHITE, 0.95));
    rim.position.y = 0.1;
    const rune = new THREE.Mesh(hring(0.78, 0.03, TAU, 48), material(GOLD, 0.9));
    rune.rotation.x = PI / 2; rune.position.y = 0.15;
    const flames = new THREE.Group(); flames.position.y = 1.75;
    for (let k = 0; k < 9; k++) {
      const f = new THREE.Mesh(flameGeo, material(k % 3 === 0 ? WHITE : k % 3 === 1 ? PALE : EMBER, 0.85));
      const a = (k / 9) * TAU, rr = k === 0 ? 0 : 0.28;
      f.position.set(Math.cos(a) * rr, 0.8, Math.sin(a) * rr); if (k === 0) f.scale.set(1.4, 1.5, 1.4);
      flames.add(f);
    }
    const glow = glowSprite(GOLD, 5, 0.75); glow.position.y = 2.6;
    gp.add(stone, col, core, rim, rune, flames, glow);
    holy.add(gp);
    return { gp, col, core, rune, flames };
  });
  // lidah api suci merayap dari tepi arena (instanced)
  const TONGUES = 64;
  const tongues = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 2.6, 6, 1, true).translate(0, 1.3, 0), material(EMBER, 0.75), TONGUES);
  tongues.frustumCulled = false; holy.add(tongues);
  const tongueHot = new THREE.InstancedMesh(new THREE.ConeGeometry(0.25, 1.8, 6, 1, true).translate(0, 0.9, 0), material(PALE, 0.9), TONGUES);
  tongueHot.frustumCulled = false; holy.add(tongueHot);
  // REVISI v6: lidah api kerucut kaku diganti API REALISTIS (billboard shader noise) — kerucut lama disembunyikan.
  tongues.visible = false; tongueHot.visible = false;
  const fire = createFlamePool(420); holy.add(fire.mesh);
  // dinding api melingkar yang menyapu arena saat ledakan
  const fireWall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64, 1, true).translate(0, 0.5, 0), material(EMBER, 0));
  const fireWall2 = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64, 1, true).translate(0, 0.5, 0), material(PALE, 0));
  holy.add(fireWall, fireWall2);
  const holyFlash = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, TAU, 0, PI / 2), material(PALE, 0));
  holy.add(holyFlash);
  // bara api beterbangan
  const EMBERS = 90;
  const embers = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.1, 0), material(PALE, 0.95), EMBERS);
  embers.frustumCulled = false; holy.add(embers);
  // segel silinder Koresh di lantai: 3 cincin + 24 "aksara paku" berputar
  const seal = new THREE.Group(); seal.position.y = 0.12; holy.add(seal);
  const sealRings = [0.98, 0.8, 0.5].map((r, i) => { const m = new THREE.Mesh(flat(new THREE.RingGeometry(r - 0.014, r, 96)), material(i === 1 ? WHITE : GOLD, 0.9)); seal.add(m); return m; });
  const spokes = new THREE.Group(); seal.add(spokes);
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24, m = new THREE.Mesh(flat(new THREE.PlaneGeometry(i % 2 ? 0.05 : 0.025, i % 2 ? 0.035 : 0.09)), material(GOLD, 0.85));
    m.position.set(Math.cos(a) * 0.89, 0, Math.sin(a) * 0.89); m.rotation.y = -a; spokes.add(m);
  }

  // ===== REVISI MEWAH 100: "MATAHARI AHURA" — matahari emas raksasa turun di atas Faravahar,
  // 12 menara api suci menyala bergiliran di tepi arena, pusaran api berputar naik, lalu saat dekret jatuh:
  // hujan tombak api emas + gelombang kejut cincin emas. Satu palet: putih · emas · jingga api (tanpa ungu/biru).
  const sun = new THREE.Group(); holy.add(sun);
  const sunCore = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), material(WHITE, 0)); sun.add(sunCore);
  const sunShell = new THREE.Mesh(new THREE.SphereGeometry(1.25, 32, 20), material(GOLD, 0)); sun.add(sunShell);
  const sunCorona = glowSprite(EMBER, 30, 0); sun.add(sunCorona);
  const sunCorona2 = glowSprite(PALE, 14, 0); sun.add(sunCorona2);
  const rays = new THREE.Group(); sun.add(rays);
  for (let i = 0; i < 16; i++) {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 1).translate(0, 0.5, 0), material(i % 2 ? GOLD : PALE, 0));
    ray.rotation.z = (i / 16) * TAU; rays.add(ray);
  }
  const towers = Array.from({ length: 12 }, (_, i) => {
    const gp = new THREE.Group(); holy.add(gp);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 1, 16, 1, true).translate(0, 0.5, 0), material(EMBER, 0)); gp.add(col);
    const hot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 1, 12, 1, true).translate(0, 0.5, 0), material(PALE, 0)); gp.add(hot);
    const gl = glowSprite(GOLD, 6, 0); gl.position.y = 1; gp.add(gl);
    return { gp, col, hot, gl, a: (i / 12) * TAU };
  });
  const vtex = streakTex(); vtex.repeat.set(3, 1);
  const vortex = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.55, 1, 48, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: EMBER, map: vtex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  holy.add(vortex);
  const SPEARS = 70;
  const spears = new THREE.InstancedMesh(new THREE.ConeGeometry(0.16, 3.2, 5).translate(0, 1.6, 0).rotateX(PI), material(GOLD, 0.95), SPEARS);
  spears.frustumCulled = false; holy.add(spears);
  const spearSeed = Array.from({ length: SPEARS }, (_, i) => ({ a: i * 2.39996, r: Math.sqrt(((i * 0.618) % 1)), d: (i % 10) * 0.06 }));
  const shock = new THREE.Mesh(flat(new THREE.RingGeometry(0.9, 1, 96)), material(PALE, 0)); shock.position.y = 0.2; holy.add(shock);
  const shock2 = new THREE.Mesh(flat(new THREE.RingGeometry(0.8, 1, 96)), material(EMBER, 0)); shock2.position.y = 0.18; holy.add(shock2);

  function update(g: Game, time: number) {
    const n = g.bossNuke;
    bases.forEach((b) => { b.root.visible = false; });
    tickFlames(time);
    fire.begin();
    if (!n || n.boss !== 6) fire.end();
    if (!n) return;
    const index = n.boss - 3;
    const base = bases[index];
    if (!base) return;
    base.root.visible = true;
    base.root.position.set(n.x, 0, n.z);
    const charge = Math.min(1, n.t / n.dur);
    const after = n.done ? Math.min(1, (n.t - n.dur) / 1.25) : 0;
    const fade = n.done ? 1 - after : 1;
    base.disc.scale.setScalar(n.radius);
    base.edge.scale.setScalar(n.radius);
    op(base.disc, (0.07 + charge * 0.16) * fade);
    op(base.edge, (0.55 + Math.sin(time * 8) * 0.25) * fade);

    if (index === 0) {
      const R = n.radius;
      storm.forEach((me, i) => {
        const r = me.userData['r'] * R, h = me.userData['h'];
        me.scale.set(r * (1.15 - charge * 0.15), h, r * (1.15 - charge * 0.15)); me.position.y = h / 2;
        me.rotation.y = time * (0.6 + i * 0.35) * (i % 2 ? -1 : 1);
        const m = me.material as THREE.MeshBasicMaterial;
        m.opacity = (0.12 + charge * 0.4) * fade;
        if (m.map) m.map.offset.y = -time * (0.5 + i * 0.3);
      });
      snowFog.scale.set(R, 10, R);
      op(snowFog, (0.04 + charge * 0.22) * fade);
      for (let i = 0; i < FLAKES; i++) {
        const f = flakeSeed[i]!;
        const a = f.a + time * (0.9 + f.r) * 0.8, rr = f.r * R, y = ((f.h - time * 0.35 * f.s) % 1 + 1) % 1 * 14;
        o.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
        o.rotation.set(time * f.s, time * 2, 0);
        o.scale.set(f.s, f.s * 3.5, f.s);
        o.updateMatrix(); flakes.setMatrixAt(i, o.matrix);
      }
      flakes.count = Math.floor(FLAKES * Math.min(1, 0.25 + charge));
      flakes.instanceMatrix.needsUpdate = true;
      shelters.forEach((s, i) => {
        const z = n.safe[i];
        s.gp.visible = !!z;
        if (!z) return;
        s.gp.position.set(z.x - n.x, 0, z.z - n.z);
        s.gp.scale.setScalar(z.r * (1 + Math.sin(time * 4 + i) * 0.02));
        (s.dome.material as THREE.MeshBasicMaterial).opacity = (0.18 + Math.sin(time * 3 + i) * 0.05) * fade;
      });
      const pop = n.done ? sm(0, 0.18, after) : 0;
      frost.visible = n.done;
      frost.scale.set(1, Math.max(0.01, pop) * fade, 1);
      iceFlash.scale.setScalar(R * (0.4 + after));
      op(iceFlash, n.done ? (1 - after) * 0.6 : 0);
    } else if (index === 1) {
      const R = n.radius;
      // meteor raksasa turun miring dari langit, membesar & membara, menghantam tepat saat charge penuh
      const fall = sm(0, 1, charge);
      const y = 42 * (1 - fall) + 2.5;
      meteor.visible = !n.done;
      meteor.position.set(-14 * (1 - fall), y, -10 * (1 - fall));
      meteor.lookAt(base.root.position.x - 100, -100, base.root.position.z - 70);
      meteor.rotateX(-PI / 2);
      meteor.scale.setScalar(3.2 + charge * 2.8);
      rock.rotation.set(time * 0.7, time * 0.5, 0);
      op(heat, 0.35 + Math.sin(time * 12) * 0.12);
      op(trail, 0.25 + charge * 0.25); op(trail2, 0.2 + charge * 0.15);
      crater.scale.setScalar(R * 0.5 * (0.4 + charge * 0.6));
      op(crater, (0.15 + charge * 0.4 + Math.sin(time * 10) * 0.05) * fade);
      lavaRings.forEach((r, i) => { const p = (charge * 2.2 + i / 3) % 1; r.scale.setScalar(2 + p * R); op(r, (1 - p) * 0.75 * fade); });
      for (let i = 0; i < SMALL; i++) {
        const a = i * 2.39996, rr = 4 + (i % 7) * 1.9, ff = (n.t * 0.7 + i * 0.137) % 1;
        o.position.set(Math.cos(a) * rr - 6 * (1 - ff), 30 * (1 - ff), Math.sin(a) * rr - 4 * (1 - ff));
        o.rotation.set(time * 2 + i, a, time + i);
        o.scale.setScalar((0.6 + (i % 3) * 0.3) * (n.done ? 0 : 1));
        o.updateMatrix(); smalls.setMatrixAt(i, o.matrix);
      }
      smalls.instanceMatrix.needsUpdate = true;
      const b = n.done ? sm(0, 0.35, after) : 0;
      boom.scale.set(R * (0.3 + b * 0.9), R * (0.3 + b * 0.75), R * (0.3 + b * 0.9));
      boomCore.scale.set(R * 0.6 * b, R * 0.9 * b, R * 0.6 * b);
      op(boom, n.done ? (1 - after) * 0.75 : 0); op(boomCore, n.done ? (1 - after) * 0.9 : 0);
      pillar.scale.set(3 + b * 4, 1, 3 + b * 4); op(pillar, n.done ? (1 - after) * 0.6 : 0);
    } else if (index === 2) {
      const R = n.radius;
      // galaksi berputar makin cepat & memadat ke tengah, bintang makin terang, lalu SUPERNOVA
      const k = 1 - charge * 0.55;
      galaxy.scale.setScalar(R * 1.6 * k); galaxy2.scale.setScalar(R * 1.2 * k);
      galaxy.rotation.y = time * (0.6 + charge * 2.5); galaxy2.rotation.y = -time * (0.9 + charge * 3);
      galaxy.position.y = galaxy2.position.y = 6;
      galaxy.rotation.x = 0.35; galaxy2.rotation.x = -0.3;
      op(galaxy, (0.7 + charge * 0.3) * (n.done ? 1 - sm(0, 0.15, after) : 1)); op(galaxy2, 0.6 * (n.done ? 1 - sm(0, 0.15, after) : 1));
      const pulse = 1 + Math.sin(time * (6 + charge * 20)) * 0.08 * charge;
      star.scale.setScalar((0.6 + charge * 2.2) * pulse * (n.done ? 1 - after : 1));
      (star.material as THREE.MeshBasicMaterial).color.setHSL(0.12, 0.85, 0.6 + charge * 0.35);
      corona.scale.setScalar((8 + charge * 14) * pulse); corona2.scale.setScalar((4 + charge * 7) * pulse);
      (corona.material as THREE.SpriteMaterial).opacity = 0.7 * fade; (corona2.material as THREE.SpriteMaterial).opacity = 0.9 * fade;
      for (let i = 0; i < STARS; i++) {
        const a = i * 2.39996 + time * (0.5 + charge * 2), rr = ((1 - ((n.t * 0.3 + i * 0.0137) % 1)) * R * 1.4);
        o.position.set(Math.cos(a) * rr, 5 + Math.sin(i * 1.7) * 0.6 * (rr / R), Math.sin(a) * rr);
        o.rotation.set(time, i, 0); o.scale.setScalar(n.done ? 0 : 1 + (i % 3) * 0.5);
        o.updateMatrix(); motes.setMatrixAt(i, o.matrix);
      }
      motes.instanceMatrix.needsUpdate = true;
      const b = n.done ? sm(0, 0.45, after) : 0;
      nova.scale.setScalar(R * 1.25 * b + 0.01); op(nova, n.done ? (1 - after) * 0.55 : 0);
      novaShell.scale.setScalar(R * 1.5 * b + 0.01); op(novaShell, n.done ? (1 - after) * 0.6 : 0);
      novaRing.scale.setScalar(R * 2.4 * b + 0.01); op(novaRing, n.done ? (1 - after) : 0);
    } else {
      const R = n.radius;
      // REVISI Koresh: Dekret Api Suci Atar
      const rise = sm(0, 0.85, charge), b = n.done ? sm(0, 0.3, after) : 0;
      farG.lookAt(0, 20, 60);
      farG.position.y = 14 + rise * 8;
      farG.scale.setScalar((0.6 + rise * 0.7) * (1 + b * 0.5) * (n.done && after > 0.8 ? 1 - (after - 0.8) * 5 : 1));
      wings.forEach((w, i) => { w.rotation.z = (i < 3 ? 1 : -1) * (0.35 - rise * 0.35 + Math.sin(time * 3 + i) * 0.03); op(w, 0.9 * fade); });
      tail.forEach((t) => op(t, 0.9 * fade));
      farDisc.rotation.z = time * 0.8; op(farDisc, 0.95 * fade); op(farCore, (0.4 + rise * 0.5) * fade);
      farHalo.scale.setScalar(14 + rise * 14 + b * 30); (farHalo.material as THREE.SpriteMaterial).opacity = (0.45 + rise * 0.45) * fade;
      farHalo2.scale.setScalar(6 + rise * 6); (farHalo2.material as THREE.SpriteMaterial).opacity = (0.5 + rise * 0.5) * fade;
      dark.scale.set(R * 1.6, 30, R * 1.6); (dark.material as THREE.MeshBasicMaterial).opacity = Math.min(0.42, rise * 0.45) * fade;
      const bw = R * 0.35 * b + 0.01;
      beam.scale.set(bw, 1, bw); op(beam, n.done ? (1 - after) * 0.22 : 0);
      beamCore.scale.set(bw * 0.6, 1, bw * 0.6); op(beamCore, n.done ? (1 - after) * 0.35 : 0);
      sanct.forEach((s, i) => {
        const z = n.safe[i];
        s.gp.visible = !!z;
        if (!z) return;
        s.gp.position.set(z.x - n.x, 0, z.z - n.z);
        s.gp.scale.set(z.r, 1, z.r);
        // REVISI v6: tiang cahaya putih raksasa diredam (dulu menutupi layar) — zona aman ditandai cincin + api altar asli
        op(s.col, (0.05 + rise * 0.05) * fade); op(s.core, (0.06 + Math.sin(time * 9 + i) * 0.03) * fade);
        s.rune.rotation.z = time * 1.5;
        s.flames.visible = false;
        const ax = z.x - n.x, az = z.z - n.z, sc = z.r / 4.2;
        fire.put(ax, 1.7 * sc, az, 1.5 * sc, (2.6 + Math.sin(time * 7 + i) * 0.3) * sc, 1.1 * fade);
        for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + time * 0.8; fire.put(ax + Math.cos(a) * 0.3 * sc, 1.65 * sc, az + Math.sin(a) * 0.3 * sc, 0.9 * sc, (1.6 + Math.sin(time * 9 + k) * 0.3) * sc, 0.8 * fade); }
      });
      // lidah api merayap ke dalam (tidak masuk ke altar) — makin rapat & tinggi seiring charge
      for (let i = 0; i < TONGUES; i++) {
        const a = (i / TONGUES) * TAU + Math.sin(i * 3.1) * 0.05, rr = R * (1 - rise * 0.45 - (i % 3) * 0.04);
        const hgt = (0.5 + rise * 1.4) * (0.7 + Math.abs(Math.sin(time * 6 + i * 1.7)) * 0.6) * (n.done ? 1 - after : 1);
        o.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); o.rotation.set(0, a, 0); o.scale.set(1, Math.max(0.01, hgt), 1);
        o.updateMatrix(); tongues.setMatrixAt(i, o.matrix); tongueHot.setMatrixAt(i, o.matrix);
      }
      // REVISI v6: cincin API ASLI merayap dari tepi ke tengah (2 lapis, berselang-seling, tinggi berdenyut)
      for (let i = 0; i < 96; i++) {
        const lay = i % 3, a = (i / 96) * TAU + lay * 0.07 + Math.sin(i * 3.7) * 0.03;
        const rr = R * (1 - rise * 0.45) - lay * 1.4 + Math.sin(time * 1.3 + i) * 0.3;
        const hgt = (1.4 + rise * 3.6) * (0.75 + Math.abs(Math.sin(time * 2.1 + i * 1.7)) * 0.45) * (lay === 2 ? 0.65 : 1) * (n.done ? 1 - after : 1);
        fire.put(Math.cos(a) * rr, -0.1, Math.sin(a) * rr, hgt * 0.8, hgt, (0.32 + rise * 0.3) * fade);
      }
      tongues.instanceMatrix.needsUpdate = true; tongueHot.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < EMBERS; i++) {
        const a = i * 2.39996 + time * 0.4, ff = (time * 0.35 + i * 0.0731) % 1, rr = R * (0.15 + ((i * 0.618) % 1) * 0.85);
        o.position.set(Math.cos(a) * rr, ff * (8 + b * 10), Math.sin(a) * rr); o.rotation.set(time * 3 + i, time * 2, 0);
        o.scale.setScalar((1 - ff) * (0.6 + rise) * fade);
        o.updateMatrix(); embers.setMatrixAt(i, o.matrix);
      }
      embers.instanceMatrix.needsUpdate = true;
      seal.scale.setScalar(R * (0.55 + charge * 0.45));
      spokes.rotation.y = time * 0.5; sealRings.forEach((r, i) => { r.rotation.z = time * (i % 2 ? -0.5 : 0.4); op(r, (0.4 + charge * 0.5) * fade); });
      spokes.children.forEach((c) => op(c as THREE.Mesh, (0.35 + charge * 0.5) * fade));
      // ledakan: dinding api melingkar menyapu dari tengah ke tepi
      const sweep = n.done ? sm(0, 0.55, after) : 0;
      fireWall.scale.set(R * sweep + 0.01, 5 * (1 - after * 0.6), R * sweep + 0.01); op(fireWall, n.done ? (1 - after) * 0.07 : 0);
      fireWall2.scale.set(R * sweep * 0.96 + 0.01, 3 * (1 - after * 0.6), R * sweep * 0.96 + 0.01); op(fireWall2, n.done ? (1 - after) * 0.06 : 0);
      if (n.done) {
        // REVISI v6: gelombang API ASLI menyapu dari tengah ke tepi + lautan api tersisa di belakangnya
        const wr = R * sweep, fk = 1 - after;
        for (let i = 0; i < 80; i++) {
          const a = (i / 80) * TAU + Math.sin(i * 2.3) * 0.02, hh = (5.5 + Math.abs(Math.sin(time * 3 + i)) * 2.5) * (1 - after * 0.5);
          fire.put(Math.cos(a) * wr, -0.1, Math.sin(a) * wr, hh * 0.75, hh, 0.6 * fk);
        }
        for (let i = 0; i < 90; i++) {
          const a = i * 2.39996, rr = Math.sqrt(((i * 0.618) % 1)) * wr * 0.95, hh = (1.6 + ((i * 0.37) % 1) * 2.2) * fk;
          if (n.safe.some((zz) => Math.hypot(Math.cos(a) * rr - (zz.x - n.x), Math.sin(a) * rr - (zz.z - n.z)) < zz.r)) continue;
          fire.put(Math.cos(a) * rr, -0.1, Math.sin(a) * rr, hh * 0.8, hh, 0.45 * fk);
        }
      }
      fire.end();
      holyFlash.scale.set(R * b + 0.01, R * 0.6 * b + 0.01, R * b + 0.01); op(holyFlash, n.done ? (1 - after) * 0.14 : 0);
      // --- Matahari Ahura: turun & membesar di atas Faravahar, sinar berputar
      sun.position.set(0, 34 - rise * 6, -2);
      sun.scale.setScalar((1.2 + rise * 3.2) * (1 + b * 0.6) * (n.done ? 1 - sm(0.5, 1, after) : 1) + 0.001);
      rays.lookAt(0, 0, 60); rays.rotation.z = time * 0.35;
      rays.children.forEach((c, i) => { (c as THREE.Mesh).scale.set(1, 2.4 + rise * 3 + Math.sin(time * 4 + i) * 0.5, 1); op(c as THREE.Mesh, (0.15 + rise * 0.45) * fade); });
      op(sunCore, (0.3 + rise * 0.7) * fade); op(sunShell, (0.2 + rise * 0.35 + Math.sin(time * 6) * 0.05) * fade);
      (sunCorona.material as THREE.SpriteMaterial).opacity = (0.3 + rise * 0.5) * fade; (sunCorona2.material as THREE.SpriteMaterial).opacity = (0.4 + rise * 0.5) * fade;
      // --- 12 menara api menyala bergiliran (berputar searah jarum jam) sepanjang charge
      towers.forEach((tw, i) => {
        const on = sm(i / 12 * 0.8, i / 12 * 0.8 + 0.15, charge) * fade, h = (6 + rise * 10 + b * 8) * (0.85 + Math.abs(Math.sin(time * 7 + i)) * 0.3);
        tw.gp.position.set(Math.cos(tw.a) * R * 0.97, 0, Math.sin(tw.a) * R * 0.97);
        tw.col.visible = false; tw.hot.visible = false;
        const fx = Math.cos(tw.a) * R * 0.97, fz = Math.sin(tw.a) * R * 0.97;
        fire.put(fx, 0, fz, h * on * 0.45, h * on, 1.0 * on);
        fire.put(fx + Math.cos(tw.a + 1.6) * 0.8, 0, fz + Math.sin(tw.a + 1.6) * 0.8, h * on * 0.3, h * on * 0.7, 0.8 * on);
        fire.put(fx - Math.cos(tw.a + 1.6) * 0.8, 0, fz - Math.sin(tw.a + 1.6) * 0.8, h * on * 0.3, h * on * 0.65, 0.8 * on);
        tw.gl.position.y = h * on; tw.gl.scale.setScalar(4 + on * 6); (tw.gl.material as THREE.SpriteMaterial).opacity = 0.7 * on;
      });
      // --- pusaran api berputar naik dari tepi arena
      vortex.scale.set(R * (1.02 - rise * 0.08), 12 + rise * 14, R * (1.02 - rise * 0.08));
      vortex.rotation.y = -time * (0.6 + rise * 1.6); vtex.offset.y = -time * 0.8;
      (vortex.material as THREE.MeshBasicMaterial).opacity = (0.08 + rise * 0.32) * fade;
      // --- dekret jatuh: hujan tombak api emas menghujam seluruh arena (kecuali altar) + gelombang kejut
      for (let i = 0; i < SPEARS; i++) {
        const sd = spearSeed[i]!, k = n.done ? Math.min(1, Math.max(0, (after - sd.d) / 0.25)) : 0;
        o.position.set(Math.cos(sd.a) * sd.r * R * 0.95, 26 * (1 - k), Math.sin(sd.a) * sd.r * R * 0.95);
        o.rotation.set(0, sd.a, 0); o.scale.setScalar(n.done && after < 0.85 ? 1.2 : 0);
        o.updateMatrix(); spears.setMatrixAt(i, o.matrix);
      }
      spears.instanceMatrix.needsUpdate = true;
      const sw2 = n.done ? sm(0, 0.6, after) : 0;
      shock.scale.setScalar(R * 1.15 * sw2 + 0.01); op(shock, n.done ? (1 - after) : 0);
      shock2.scale.setScalar(R * 0.9 * sw2 + 0.01); op(shock2, n.done ? (1 - after) * 0.8 : 0);
    }
  }
  return { root, update };
}
void lathe;