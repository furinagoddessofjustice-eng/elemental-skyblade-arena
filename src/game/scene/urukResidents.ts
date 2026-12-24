// REVISI v30 — PENGHUNI KOTA URUK: karakter playable (model buildHeroView yang sama) & wanita kota bernama tinggal dan
//  bersantai di titik-titik Uruk. Model dibangun MALAS (hanya saat pemain mendekat, 1 per frame), disembunyikan di luar
//  jarak/di belakang kamera, dan animasi dibekukan bila jauh → FPS HP tetap stabil. Tanpa alokasi per frame.
import * as THREE from "three";
import { buildHeroView, RIG_OF, type Anim, type HeroView, type Rig } from "./heroes";
import { siduriRig, type SiduriRig } from "./urukPeople";
import { FACE_CELL } from "./npcFace";
import * as W from "../urukWorld";
import { civicPlaces, civicView, residentAt, type Resident } from "../urukCivic";
import { blankPose } from "../urukRoutes";
import { createGame, type Game } from "../engine";

const PI = Math.PI;
/** jarak (m) bangun model · tampil · animasi penuh */
export const RES_BUILD_R = 70,
  RES_SHOW_R = 60,
  RES_ANIM_R = 34;
const CITIZEN_STYLE: Record<string, { dress: [number, number, number]; hair: number; face: number }> = {
  ninsun: { dress: [0xb0583a, 0x8a3e28, 0xc87a5a], hair: 0x2a1a10, face: FACE_CELL.female + 2 },
  ninlil: { dress: [0x4a6a9a, 0x34507a, 0x6a8ab8], hair: 0x1a120c, face: FACE_CELL.female + 1 },
  amagestin: { dress: [0x7a4a8a, 0x5a3468, 0x9a6aa8], hair: 0x3a2214, face: FACE_CELL.female + 3 },
};
interface Slot {
  r: Resident;
  x: number;
  z: number;
  y: number;
  yaw0: number;
  /** REVISI v32: arah hadap di tempat kerja */
  yawWork: number;
  holder: THREE.Group;
  view: HeroView | null;
  cit: SiduriRig | null;
  rig: Rig | null;
  anim: Anim;
  yaw: number;
  heart: THREE.Sprite;
  ph: number;
  /** REVISI v31: state game sendiri per penghuni (bukan satu stub bersama untuk 10 hero) */
  game: Game | null;
  /** REVISI v32: pose jadwal (jalan kaki rumah ⇄ kerja ⇄ santai) */
  pose: ReturnType<typeof blankPose>;
  /** REVISI v31: pose istirahat tulang utama — dipulihkan SEBELUM animasi tiap frame → tak ada sisa pose aneh */
  rest: { o: THREE.Object3D; p: THREE.Vector3; q: THREE.Quaternion }[];
}
export interface UrukResidents {
  group: THREE.Group;
  update(t: number, dt: number, cam: THREE.Vector3): void;
  /** jumlah model yang sedang tampil (uji/diagnostik) */
  shown(): number;
}
const noEmit = () => {};
// REVISI v31: IKON HATI tegas (kanvas, dibuat sekali & dipakai bersama) — dulu bulatan cahaya pink yang kabur
let heartTex: THREE.Texture | null = null;
function heartTexture() {
  if (heartTex) return heartTex;
  const S = 128;
  const cv = typeof document !== "undefined" ? document.createElement("canvas") : null;
  if (!cv || !cv.getContext) return (heartTex = new THREE.Texture());
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  if (!g) return (heartTex = new THREE.Texture());
  const path = (s: number) => {
    g.beginPath();
    const cx = S / 2,
      top = S * 0.34;
    g.moveTo(cx, S * 0.86 * s + S * 0.5 * (1 - s));
    g.bezierCurveTo(cx - S * 0.46 * s, S * (0.5 + 0.08 * s), cx - S * 0.42 * s, top - S * 0.22 * s, cx, top);
    g.bezierCurveTo(cx + S * 0.42 * s, top - S * 0.22 * s, cx + S * 0.46 * s, S * (0.5 + 0.08 * s), cx, S * 0.86 * s + S * 0.5 * (1 - s));
    g.closePath();
  };
  // pendar lembut di belakang
  g.shadowColor = "rgba(255,110,160,0.9)";
  g.shadowBlur = 14;
  path(1);
  g.fillStyle = "#ff3d7f";
  g.fill();
  g.shadowBlur = 0;
  g.lineWidth = 5;
  g.strokeStyle = "#ffe3ee";
  g.stroke();
  // kilau
  g.beginPath();
  g.ellipse(S * 0.38, S * 0.36, S * 0.07, S * 0.045, -0.6, 0, Math.PI * 2);
  g.fillStyle = "rgba(255,255,255,0.75)";
  g.fill();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return (heartTex = t);
}
function heartSprite() {
  const m = new THREE.SpriteMaterial({ map: heartTexture(), transparent: true, opacity: 0, depthWrite: false });
  const sp = new THREE.Sprite(m);
  sp.scale.setScalar(0.3);
  sp.renderOrder = 5;
  return sp;
}
const _look = new THREE.Vector3();

export function createUrukResidents(): UrukResidents {
  const group = new THREE.Group();
  group.name = "uruk-residents";
  const slots: Slot[] = civicPlaces().residents.map((r, i) => {
    const [x, z] = W.toWorld(r.at[0], r.at[1]),
      [fx, fz] = W.toWorld(r.face[0], r.face[1]);
    const y = W.cityFloor(r.at[0], r.at[1]);
    const holder = new THREE.Group();
    holder.position.set(x, Number.isFinite(y) && y < W.BLOCK ? y : W.CY, z);
    const yaw0 = Math.atan2(fx - x, fz - z);
    holder.rotation.y = yaw0;
    holder.visible = false;
    const heart = heartSprite();
    heart.position.y = 2.25;
    holder.add(heart);
    group.add(holder);
    return {
      r,
      x,
      z,
      y: holder.position.y,
      yaw0,
      yawWork: yaw0,
      holder,
      view: null,
      cit: null,
      rig: null,
      anim: { walk: 0, mv: 0, k: -1, step: 0, t: 0, dt: 1 / 60, cast: 0 },
      yaw: yaw0,
      heart,
      ph: i * 1.7,
      game: null,
      pose: blankPose(),
      rest: [],
    };
  });
  // REVISI v32: rute jadwal dihitung SEKALI saat memuat kota (bukan di tengah permainan)
  for (const s of slots) if (s.r.plan) residentAt(s.r, 23.99, s.pose);
  const build = (s: Slot) => {
    if (s.r.hero === null) {
      const st = CITIZEN_STYLE[s.r.id];
      s.cit = siduriRig({ veil: false, tray: false, ...(st ?? {}) });
      s.holder.add(s.cit.root);
      return;
    }
    s.view = buildHeroView(s.r.hero);
    let rig: Rig | undefined = RIG_OF.get(s.view.root);
    if (!rig) s.view.root.traverse((o) => (rig ??= RIG_OF.get(o)));
    s.rig = rig ?? null;
    s.holder.add(s.view.root);
    s.game = createGame();
    if (s.rig) {
      const R = s.rig;
      for (const o of [R.body, R.hips, R.torso, R.head, R.armL, R.armR, R.legL, R.legR])
        s.rest.push({ o, p: o.position.clone(), q: o.quaternion.clone() });
    }
  };
  let shown = 0;
  return {
    group,
    shown: () => shown,
    update(t, dt, cam) {
      shown = 0;
      let budget = 1;
      const fx = civicView.rom,
        me = civicView.me,
        exploring = civicView.givers.length > 0 && civicView.home === 0;
      group.visible = exploring;
      if (!exploring) return;
      const hour = civicView.hour;
      for (let i = 0; i < slots.length; i++) {
        const s = slots[i]!;
        // REVISI v32 (BEBAS BERJALAN): posisi mengikuti jadwal harian — malam masuk rumah (tak tampil)
        let walking = false;
        if (s.r.plan) {
          const ps = residentAt(s.r, hour, s.pose);
          if (ps.inside) {
            s.holder.visible = false;
            continue;
          }
          const [nx, nz] = W.toWorld(ps.f, ps.s);
          walking = ps.moving;
          if (walking) {
            const [ax, az] = W.toWorld(ps.f + ps.dirF, ps.s + ps.dirS);
            s.yaw0 = Math.atan2(ax - nx, az - nz);
          } else if (nx !== s.x || nz !== s.z) s.yaw0 = ps.phase === 2 ? s.yawWork : s.yaw; // tiba: hadap meja kerja / arah datang
          if (nx !== s.x || nz !== s.z) {
            s.x = nx;
            s.z = nz;
            const fy = W.exploreFloor(nx, nz);
            if (fy < W.BLOCK && fy > -50) s.y = fy;
            s.holder.position.set(nx, s.y, nz);
          }
        }
        const dx = s.x - cam.x,
          dz = s.z - cam.z,
          d2 = dx * dx + dz * dz;
        if (!s.view && !s.cit && d2 < RES_BUILD_R * RES_BUILD_R && budget > 0) {
          budget--;
          build(s);
        }
        let vis = d2 < RES_SHOW_R * RES_SHOW_R && (!!s.view || !!s.cit);
        if (vis && W.urukView.set && d2 > 16) vis = dx * W.urukView.dx + dz * W.urukView.dz > -0.3 * Math.sqrt(d2);
        s.holder.visible = vis;
        if (!vis) continue;
        shown++;
        if (d2 > RES_ANIM_R * RES_ANIM_R) continue; // jauh: pose dibekukan
        // reaksi sosial: menoleh ke Firman
        const react = fx && fx.id === s.r.id && fx.t < 4 ? fx : null;
        let want = s.yaw0;
        const pdx = me[0] - s.x,
          pdz = me[1] - s.z,
          pd2 = pdx * pdx + pdz * pdz;
        if (react || (s.r.rom && pd2 < 3.5 * 3.5 && !walking)) want = Math.atan2(pdx, pdz);
        if (react?.mood === "refuse") want += 0.9; // menolak sopan: sedikit memalingkan badan
        let dy = want - s.yaw;
        dy = ((dy + PI * 3) % (PI * 2)) - PI;
        s.yaw += dy * Math.min(1, dt * 4);
        s.holder.rotation.y = s.yaw;
        const tt = t + s.ph;
        if (s.cit) {
          _look.set(me[0], s.y + 1.5, me[1]);
          s.cit.update(tt, pd2 < 64 ? _look : s.holder.position);
        } else if (s.view) {
          const a = s.anim;
          a.t = tt;
          a.dt = dt;
          a.mv += ((walking ? 0.6 : 0) - a.mv) * Math.min(1, dt * 8);
          a.walk += dt * 7.5 * a.mv;
          a.k = -1;
          if (s.r.act === "train" && !react && !walking && s.pose.phase === 2) {
            const cyc = tt % 3.4;
            if (cyc < 1.3) {
              a.step = Math.floor(tt / 3.4) % 3;
              a.k = cyc / 1.3;
            }
          }
          for (let b = 0; b < s.rest.length; b++) {
            const rb = s.rest[b]!;
            rb.o.position.copy(rb.p);
            rb.o.quaternion.copy(rb.q);
          }
          try {
            s.view.update(s.game!, a, noEmit);
          } catch {
            /* animasi gagal → tetap di pose istirahat yang sudah dipulihkan di atas */
            for (let b = 0; b < s.rest.length; b++) {
              const rb = s.rest[b]!;
              rb.o.position.copy(rb.p);
              rb.o.quaternion.copy(rb.q);
            }
          }
          const R = s.rig;
          if (R) {
            if (walking) {
              /* kepala lurus ke depan saat berjalan */
            } else if (s.r.act === "read") R.head.rotation.x = 0.32 + Math.sin(tt * 0.5) * 0.04;
            else if (s.r.act === "watch") R.head.rotation.y = Math.sin(tt * 0.35) * 0.45;
            if (react) {
              const k = Math.sin(Math.min(1, react.t / 0.4) * PI * 0.5);
              if (react.mood === "shy") {
                R.head.rotation.x = 0.3 * k;
                R.head.rotation.z = 0.16 * k;
                R.torso.rotation.y = -0.25 * k;
              } else if (react.mood === "happy" || react.mood === "love") {
                R.body.position.y = Math.abs(Math.sin(react.t * 7)) * 0.04 * (1 - react.t / 4);
                R.head.rotation.z = 0.12 * k;
                R.armR.rotation.z = -(1.9 + Math.sin(react.t * 9) * 0.3) * k;
              } else if (react.mood === "refuse") R.head.rotation.y = 0.5 * k;
            }
          }
        }
        // tanda hati halus: berpacaran (dekat) / reaksi cinta
        const dating = civicView.dating.includes(s.r.id);
        const hk = react?.mood === "love" ? 0.9 : dating && pd2 < 12 * 12 ? 0.55 : 0;
        const m = s.heart.material as THREE.SpriteMaterial;
        m.opacity += (hk - m.opacity) * Math.min(1, dt * 5);
        if (m.opacity > 0.01) {
          s.heart.position.y = 2.2 + Math.sin(tt * 2.2) * 0.06;
          // denyut jantung ganda (lub-dub) — terbaca jelas sebagai ikon hati
          const beat = Math.max(0, Math.sin(tt * 6.2)) ** 6 + Math.max(0, Math.sin(tt * 6.2 - 0.9)) ** 8 * 0.6;
          s.heart.scale.setScalar(0.3 + beat * 0.05);
        }
      }
    },
  };
}