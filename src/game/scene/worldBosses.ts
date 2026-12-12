// FILE: src/game/scene/worldBosses.ts  (salin SELURUH isi di bawah ini, ganti total isi file src/game/scene/worldBosses.ts)
// Four World Bosses: Procedural articulated models with unique identities.
import * as THREE from "three";
import { mats, outline } from "./builders";
import { goldAuraMaterial, treasureGeometries } from "./treasury";
import type { BossRig } from "./bosses";
import type { Game } from "../engine";
import { gilgamesh, type Anim } from "./heroes";
import { GIL_Q, KING } from "../rules";
import { buildWorldBossesHD } from "./worldBossesHD";

const PI = Math.PI;

/** Lantai 101: Gilgamesh sendiri, memakai model hero yang sudah ada (zirah emas, Ea, aura GOB). */
let kingGame: Game | null = null;
/** Layar memberi akses state game agar pose boss mengikuti GOB / Enkidu / Enuma Elish. */
export function setKingGame(g: Game) { kingGame = g; }
/** Posisi dunia bagian tubuh Gilgamesh (diisi tiap frame oleh rig) agar efek Enuma Elish & kamera tepat di model. */
export const kingAnchor = { ok: false, tip: new THREE.Vector3(), feet: new THREE.Vector3(), chest: new THREE.Vector3() };
function kingOfHeroes(): BossRig {
  const root = new THREE.Group();
  const view = gilgamesh();
  root.add(view.root);
  outline(view.root);
  const r = view.rig;
  const eaTip = view.root.getObjectByName("ea-charge-tip") ?? null;
  // Pijakan portal emas bawaan model hero (grup kedua di root, setelah body)
  const platform = view.root.children.find((c, i) => i > 0 && c !== r.body) ?? null;
  // Merodach di tangan kanan (skill Merodach): pedang dicabut dari portal di samping lalu dipakai menerjang
  const meroGrp = new THREE.Group(); meroGrp.position.set(0, -0.62, 0); r.armR.add(meroGrp);
  const meroGeo = treasureGeometries()[10]!;
  /** Ukuran Merodach di tangan (lebih ramping & proporsional, sebelumnya 0.62). */
  const MERO_S = 0.44;
  const meroMesh = new THREE.Mesh(meroGeo, mats().lit); meroMesh.rotation.x = PI / 2; meroMesh.scale.setScalar(MERO_S); meroMesh.position.y = -0.45 * MERO_S;
  const meroAuraMat = goldAuraMaterial(0.3);
  const meroAura = new THREE.Mesh(meroGeo, meroAuraMat); meroAura.rotation.x = PI / 2; meroAura.scale.set(MERO_S * 1.35, MERO_S * 1.35, MERO_S * 1.04); meroAura.position.y = -0.45 * MERO_S;
  meroGrp.add(meroMesh); outline(meroGrp); meroGrp.add(meroAura); meroGrp.visible = false;
  const anim: Anim = { walk: 0, mv: 0, k: -1, step: 0, t: 0, dt: 0, cast: 0 };
  const fake = { gate: null as object | null, ea: null as { t: number } | null, p: { x: 0, y: 0, z: 0 } };
  let lx = 0, lz = 0;
  const T2 = GIL_Q.rise + GIL_Q.spin;
  return {
    root,
    scale: KING.modelScale,
    update(e, t, dt) {
      const k = kingGame?.king ?? null;
      const moved = Math.hypot(e.x - lx, e.z - lz);
      lx = e.x; lz = e.z;
      const speed = dt > 0 ? moved / dt : 0;
      const intro = k?.intro ?? null;
      anim.mv += ((speed > 0.5 && (e.y < 1 || !!intro) ? 1 : 0) - anim.mv) * (1 - Math.exp(-8 * dt));
      // langkah angkuh saat pembukaan: lebih lambat & berwibawa
      anim.walk += dt * (intro ? 5.5 : 9) * anim.mv;
      anim.t = t; anim.dt = dt;
      fake.p.x = e.x; fake.p.z = e.z; fake.p.y = e.y;
      const cine = k?.cine ?? null;
      const CC = KING.eaCine, cKey = CC.portal + CC.key, cForm = cKey + CC.red + CC.form;
      const casting = !!k && !cine && (k.mode !== 0 || (!!k.enkidu && !k.enkidu.resolved));
      const seated = !!k && !!k.vimana && (k.riding || k.sk?.kind === 5) && k.vimana.on > 0.2;
      fake.gate = casting && !k?.enuma && !seated ? {} : null;
      if (cine) {
        // Sinematik: Ea belum ada saat kunci dikeluarkan; menyatu (berputar) selama merah-merah; utuh lalu diayunkan
        const ct = cine.t, red0 = cKey;
        fake.ea = ct < red0 ? null : ct < cForm ? { t: GIL_Q.rise + GIL_Q.spin * 0.5 } : { t: T2 + 0.05 };
      }
      else if (k?.enuma) {
        // Enuma Elish: Ea diangkat tinggi ke langit selama charge, lalu diayunkan saat dilepaskan
        const T1 = GIL_Q.rise, ch = Math.min(1, k.enuma.t / KING.enuma.charge);
        fake.ea = { t: k.enuma.t >= KING.enuma.charge ? T2 + 0.05 : ch < 0.12 ? (ch / 0.12) * T1 * 0.999 : T1 + (T2 - T1) * 0.98 * ((ch - 0.12) / 0.88) };
      }
      // Ea belum full power: Gelombang Aura & badai petir = Ea diangkat ke langit & berputar
      else if (k?.sk && k.sk.kind === 10) fake.ea = { t: GIL_Q.rise + GIL_Q.spin * 0.5 };
      else if (k?.sk && k.sk.kind === 11) fake.ea = { t: GIL_Q.rise + GIL_Q.spin * 0.5 };
      // Enuma Elish: Pemisah Langit & Bumi — Ea diangkat & berputar saat mengisi, lalu diarahkan menyapu arena
      else if (k?.sk && k.sk.kind === 13) fake.ea = { t: T2 + 0.3 };
      else if (k?.sk && k.sk.kind === 12) fake.ea = { t: k.sk.t < KING.sunder.charge ? GIL_Q.rise + GIL_Q.spin * 0.5 : GIL_Q.rise * 0.95 };
      else if (k?.phase3 && !(k.exhaust > 0)) fake.ea = { t: T2 + 0.3 };
      else fake.ea = null;
      view.root.position.y = e.y;
      view.update(fake as unknown as Game, anim, () => {});
      // Pijakan portal emas: tampil saat terbang biasa; disembunyikan saat duduk di Vimana & saat charge Enuma Elish (diganti pusaran galaksi)
      const meroSk = k?.sk?.kind === 4 ? k.sk : null;
      // Fase 3: pijakan emas disembunyikan saat skill Ea & sinematik (cukup aura merah, tanpa emas di bawah kaki)
      const eaFx = !!k && (!!cine || (!!k.sk && k.sk.kind >= 10));
      if (platform) platform.visible = !seated && !intro && !meroSk && !eaFx && !(k?.enuma && k.enuma.t < KING.enuma.charge + 0.9);
      const MC = KING.merodach, m1 = MC.descend, m2 = m1 + MC.draw, m3 = m2 + MC.aim, m4 = m3 + MC.dash;
      meroGrp.visible = !!meroSk && meroSk.t > m1 + MC.draw * 0.55;
      if (meroGrp.visible) meroAuraMat.opacity = 0.24 + Math.sin(t * 9) * 0.08;
      if (k && k.exhaust > 0) {
        // Exhausted: berdiri tegak dengan dua kaki menapak (kuda-kuda lebar), membungkuk terengah-engah,
        // tangan kanan bertumpu ke depan seolah menancapkan Ea, tangan kiri di pinggang. Tidak ada kaki yang terangkat.
        const breath = Math.sin(t * 5);
        r.body.position.y = -0.03 + breath * 0.012;
        r.body.rotation.set(0, 0, 0);
        r.legL.rotation.set(0.06, 0, 0.13); r.legR.rotation.set(-0.06, 0, -0.13);
        r.torso.rotation.set(0.32 + breath * 0.025, 0.12, 0);
        r.head.rotation.set(0.22 - breath * 0.04, -0.1, 0);
        r.armR.rotation.set(-0.7, 0, -0.12);
        r.armL.rotation.set(0.15, 0, 0.75);
      } else if (seated && k?.vimana) {
        // Duduk angkuh di singgasana Vimana: duduk tegak bersandar, satu tangan memerintah harta Babylon saat menyerang
        const s = root.scale.x || 1;
        view.root.position.y = (k.vimana.y + KING.vimana.seatY * KING.vimana.size) / s;
        r.body.position.y = -0.92 * 1.18 + 0.02;
        r.body.rotation.set(0, 0, 0);
        // Kedua kaki sejajar & sama tinggi (tidak ada satu kaki yang terangkat), sedikit terbuka
        r.legL.rotation.set(-1.36, 0, 0.09); r.legR.rotation.set(-1.36, 0, -0.09);
        r.torso.rotation.set(-0.14, 0, 0);
        r.head.rotation.set(-0.1, Math.sin(t * 0.7) * 0.06, 0);
        r.armL.rotation.set(-0.45, 0, 0.32);
        if (k.mode !== 0 || k.sk) r.armR.rotation.set(-PI * 0.72, 0, -0.42);
        else r.armR.rotation.set(-0.45, 0, -0.32);
      } else if (intro) {
        const c = KING.intro;
        if (intro.t < c.sit + c.stand * 0.45) {
          // Duduk angkuh di singgasana emas: bersandar, kaki sejajar, dagu terangkat memandang rendah penantang
          r.body.position.y = -0.92 * 1.18 + 0.02;
          r.body.rotation.set(0, 0, 0);
          r.legL.rotation.set(-1.36, 0, 0.09); r.legR.rotation.set(-1.36, 0, -0.09);
          r.torso.rotation.set(-0.16, 0, 0);
          r.head.rotation.set(-0.14, Math.sin(t * 0.6) * 0.08, 0);
          r.armL.rotation.set(-0.5, 0, 0.3); r.armR.rotation.set(-0.5, 0, -0.3);
        } else {
          // Berjalan angkuh: tangan kiri di pinggang, tangan kanan berayun santai, dada membusung, dagu terangkat
          const sw = Math.sin(anim.walk) * 0.18 * anim.mv;
          r.torso.rotation.set(-0.08, Math.sin(anim.walk) * 0.04, 0);
          r.head.rotation.set(-0.16, 0, 0);
          r.armL.rotation.set(0.25, 0, 0.85);
          r.armR.rotation.set(sw + 0.05, 0, -0.16);
        }
      } else if (meroSk) {
        // Merodach: raih ke portal di samping → kuda-kuda → terjang menusuk → tebasan lanjutan
        const mt = meroSk.t;
        r.body.rotation.set(0, 0, 0);
        if (mt < m1) { r.armR.rotation.set(0.1, 0, -0.35); r.armL.rotation.set(0.15, 0, 0.5); }
        else if (mt < m2) {
          const u = Math.min(1, (mt - m1) / (MC.draw * 0.6));
          r.armR.rotation.set(-0.25 - u * 0.2, 0, -0.5 - u * 0.95);
          r.armL.rotation.set(0.15, 0, 0.7); r.head.rotation.set(0, -0.35, 0);
        } else if (mt < m3) {
          r.legL.rotation.set(-0.45, 0, 0.1); r.legR.rotation.set(0.4, 0, -0.1);
          r.body.position.y = -0.06;
          r.torso.rotation.set(0.12, -0.45, 0);
          r.armR.rotation.set(-0.35, 0.3, -1.0); r.armL.rotation.set(-0.6, 0, 0.5);
          r.head.rotation.set(0.05, 0.4, 0);
        } else if (mt < m4 + 0.15) {
          r.legL.rotation.set(-0.75, 0, 0.08); r.legR.rotation.set(0.6, 0, -0.08);
          r.body.position.y = -0.1;
          r.torso.rotation.set(0.38, 0.15, 0);
          r.armR.rotation.set(-1.55, 0, -0.08); r.armL.rotation.set(0.5, 0, 0.6);
          r.head.rotation.set(-0.1, 0, 0);
        } else {
          r.legL.rotation.set(-0.3, 0, 0.1); r.legR.rotation.set(0.25, 0, -0.1);
          r.torso.rotation.set(0.15, 0.45, 0);
          r.armR.rotation.set(-1.0, 0, 0.55); r.armL.rotation.set(0.2, 0, 0.7);
          r.head.rotation.set(-0.05, -0.2, 0);
        }
      } else if (k && k.mode >= 3 && k.mode <= 7) {
        // Skill tambahan: satu tangan terangkat memerintah harta Babylon, tangan lain di pinggang
        r.legL.rotation.set(0, 0, 0.08); r.legR.rotation.set(0, 0, -0.08);
        r.armR.rotation.set(-PI * 0.78, 0, -0.35);
        r.armL.rotation.set(0.15, 0, 0.7);
        r.head.rotation.set(-0.18, 0, 0);
      }
      // Pemisah Langit & Bumi: lengan kanan + Ea diarahkan LURUS ke ujung bilah angin di lantai,
      // sehingga arah tangan, Ea dan laser selalu sejajar sepanjang sapuan (tubuh menghadap arah sapuan).
      const sunSk = k?.sk?.kind === 12 && !k.enuma ? k.sk : null;
      if (sunSk && sunSk.t >= KING.sunder.charge) {
        const shoulderY = e.y * KING.modelScale + 2.3;
        const pitch = Math.atan2(shoulderY, KING.sunder.len);
        r.body.rotation.set(0, 0, 0);
        r.torso.rotation.set(0.08, 0, 0);
        r.armR.rotation.set(-PI / 2 + pitch - 0.08, 0, 0);
        r.armL.rotation.set(0.25, 0, 0.6);
        r.head.rotation.set(0.12, 0, 0);
        r.legL.rotation.set(-0.25, 0, 0.08); r.legR.rotation.set(0.2, 0, -0.08);
      }
      // Sinematik Fase 3: tangan kiri menyentuh portal → kunci Ea diputar → Ea diangkat → diayunkan menghempaskan aura
      if (cine) {
        const ct = cine.t;
        r.body.rotation.set(0, 0, 0);
        r.legL.rotation.set(-0.15, 0, 0.1); r.legR.rotation.set(0.12, 0, -0.1);
        if (ct < cKey) {
          // tangan kanan terulur ke portal di depan, memutar kunci
          const turn = ct > CC.portal ? Math.min(1, (ct - CC.portal) / CC.key) : 0;
          r.armR.rotation.set(-1.45, 0, -0.1 + turn * 0.25); r.armL.rotation.set(0.25, 0, 0.75);
          r.torso.rotation.set(0.05, -0.1, 0); r.head.rotation.set(-0.05, 0, 0);
        } else if (ct < cForm) {
          r.torso.rotation.set(-0.12, 0, 0); r.head.rotation.set(-0.3, 0, 0);
          r.armL.rotation.set(0.2, 0, 0.5);
        } else {
          r.torso.rotation.set(0.25, 0, 0); r.head.rotation.set(0.15, 0, 0);
          r.armR.rotation.set(-0.35, 0, -0.15); r.armL.rotation.set(0.35, 0, 0.45);
          r.legL.rotation.set(-0.5, 0, 0.1); r.legR.rotation.set(0.4, 0, -0.1);
        }
      }
      // Ea: Terjangan Raja — kuda-kuda rendah, Ea ditodongkan ke depan saat menerjang
      const rushSk = k?.sk?.kind === 13 && !cine ? k.sk : null;
      if (rushSk) {
        const RC = KING.eaRush, cyc = RC.aim + RC.dash + RC.gap, u = rushSk.t % cyc;
        r.body.rotation.set(0, 0, 0);
        if (u < RC.aim) {
          r.legL.rotation.set(-0.5, 0, 0.12); r.legR.rotation.set(0.45, 0, -0.12); r.body.position.y = -0.08;
          r.torso.rotation.set(0.2, -0.4, 0); r.armR.rotation.set(-0.9, 0.2, -0.9); r.armL.rotation.set(-0.4, 0, 0.6); r.head.rotation.set(0.05, 0.35, 0);
        } else if (u < RC.aim + RC.dash) {
          r.legL.rotation.set(-0.85, 0, 0.08); r.legR.rotation.set(0.7, 0, -0.08); r.body.position.y = -0.12;
          r.torso.rotation.set(0.42, 0, 0); r.armR.rotation.set(-1.6, 0, -0.05); r.armL.rotation.set(0.5, 0, 0.6); r.head.rotation.set(-0.15, 0, 0);
        } else {
          r.torso.rotation.set(0.15, 0.4, 0); r.armR.rotation.set(-0.8, 0, 0.5); r.armL.rotation.set(0.2, 0, 0.7);
        }
      }
      if (e.spawnT > 0 && !seated && !intro && !cine) { r.armL.rotation.set(0.1, 0, 0.5); r.armR.rotation.set(0.1, 0, -0.5); r.head.rotation.x = -0.2; }
      // Simpan posisi dunia: ujung Ea, kaki & dada (efek & kamera membaca nilai ini)
      root.updateWorldMatrix(true, true);
      view.root.getWorldPosition(kingAnchor.feet);
      r.torso.getWorldPosition(kingAnchor.chest);
      if (eaTip) eaTip.getWorldPosition(kingAnchor.tip); else kingAnchor.tip.copy(kingAnchor.chest).setY(kingAnchor.chest.y + 2);
      kingAnchor.ok = true;
    },
  };
}

export function buildWorldBosses(): BossRig[] {
  // Model HD baru untuk 4 World Boss; model lama tetap disimpan di file ini sebagai cadangan.
  return [...buildWorldBossesHD(), kingOfHeroes()];
}