// Source path: src/game/scene/urukPeople.ts

// REVISI URUK HD v3 — penghuni kota yang BERARTIKULASI (bukan patung kaku):
//  - SIDURI: jubah Mesopotamia elegan, kerudung gelap & mahkota tipis emas, kalung-anting emas, memegang NAMPAN EMAS
//    berisi piala anggur. Bernapas pelan, sesekali membungkuk hormat & mengulurkan tangan ke arah Raja.
//  - POS PENJAGA (instanced): kepala menoleh mengikuti pemain yang mendekat / memindai sekeliling, sesekali memberi
//    hormat dengan mengangkat tombak ke depan. Dipasang di Gerbang Ishtar, ujung 6 jembatan kanal, 3 jembatan parit
//    & kaki tangga agung.
//  - ENKIDU berlalu-lalang di kota: berjalan santai di jalan-jalan Uruk, berhenti melihat-lihat, lalu lenyap dalam
//    cahaya hijau & muncul lagi di tempat ACAK lain di dalam kota. Posisinya dilaporkan ke urukWorld (dialog HUD).
import * as THREE from "three";
import { cone, cyl, sph, type V3 } from "./builders";
import { merge, put, rng } from "./oasisKit";
import { enkiduHD } from "./enkiduModel";
import { enkiduView } from "./enkiduView";
import { glowSprite } from "./builders";
import type { Enemy } from "../engine";
import * as W from "../urukWorld";
import {
  addSmoothHead,
  addSpearArm,
  addWarriorBody,
  addWarriorHead,
  FACE_CELL,
  faceDecalGeometry,
  faceDecalMesh,
  faceMaterial,
  veilGeometry,
  warriorHeadShape,
  type HeadShape,
} from "./npcFace";
/** REVISI v30: kepala Siduri (lokal grup kepala) */
const SIDURI_HEAD: HeadShape = { cy: 0.1, cz: 0.008, rx: 0.1056, ry: 0.1272, rz: 0.114, slim: 1 };

const PI = Math.PI,
  TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const { CY } = W;
const lit = () => new THREE.MeshLambertMaterial({ vertexColors: true });
const yawOfLocal = (df: number, ds: number) =>
  Math.atan2(W.FX * df + W.SX * ds, W.FZ * df + W.SZ * ds);
const g = (fn: (L: THREE.BufferGeometry[]) => void) => {
  const L: THREE.BufferGeometry[] = [];
  fn(L);
  return merge(L);
};

// ================================================================================================ SIDURI
export interface SiduriRig {
  root: THREE.Group;
  update(t: number, kingWorld: THREE.Vector3): void;
}
/** REVISI v30: opsi gaya → wanita kota bernama (Ninsun, Ninlil, Ama-gestin) memakai rig yang sama tanpa cadar */
export interface SiduriOpt {
  dress?: [number, number, number];
  hair?: number;
  veil?: boolean;
  tray?: boolean;
  face?: number;
}
export function siduriRig(opt: SiduriOpt = {}): SiduriRig {
  // REVISI v27 — SIDURI DIPERCANTIK sesuai referensi anime: kerudung krem panjang berlapis abu-biru menjuntai ke
  //  pinggang, ikat kepala merah bermotif emas, CADAR gelap tipis menutup wajah bawah, mata besar berkilau, gaun panjang
  //  hijau-sage berlipit, satu bahu terbuka, selempang diagonal coklat-emas, sabuk lebar bergaris emas dengan tali merah
  //  berumbai, lengan kiri berlengan panjang hijau & lengan kanan terbuka bergelang emas bertumpuk, sepatu datar coklat.
  const SK = 0xf0d0b4,
    SG = opt.dress?.[0] ?? 0x8fa882,
    SG2 = opt.dress?.[1] ?? 0x6f8a64,
    SG3 = opt.dress?.[2] ?? 0xa8bf9a,
    CR = 0xeee2c8,
    CR2 = 0xd8cab0,
    LN = 0x7d8ea6,
    GD = 0xe8bc58,
    GD2 = 0xc8922a,
    RD = 0xa82a2a,
    TN = 0xc8a070,
    HR = opt.hair ?? 0x3a2416,
    SH = 0x6a4428;
  const root = new THREE.Group();
  const mat = lit();
  const veilMat = new THREE.MeshLambertMaterial({
    color: 0x24242e,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  // --- gaun panjang hijau-sage (A-line berlipit) + kelim gelap + sepatu datar + gelang kaki
  root.add(
    new THREE.Mesh(
      g((L) => {
        const lg = new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.001, 0.04),
            new THREE.Vector2(0.36, 0.04),
            new THREE.Vector2(0.35, 0.1),
            new THREE.Vector2(0.3, 0.4),
            new THREE.Vector2(0.23, 0.75),
            new THREE.Vector2(0.17, 0.98),
            new THREE.Vector2(0.15, 1.04),
          ],
          40,
        );
        const p = lg.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i),
            z = p.getZ(i),
            y = p.getY(i),
            a = Math.atan2(z, x),
            k = 1 + 0.05 * Math.sin(a * 11 + y * 2) * (1.05 - y);
          p.setXYZ(i, x * k, y, z * k * 0.92);
        }
        lg.deleteAttribute("normal");
        put(L, lg, SG);
        put(
          L,
          new THREE.TorusGeometry(0.345, 0.022, 5, 40),
          SG2,
          [0, 0.07, 0],
          [PI / 2, 0, 0],
          [1, 0.92, 1],
        );
        // lipatan panjang lebih terang di depan
        for (let k = -2; k <= 2; k++)
          put(
            L,
            new THREE.BoxGeometry(0.025, 0.9, 0.02),
            SG3,
            [k * 0.07, 0.5, 0.27 - Math.abs(k) * 0.03],
            [-0.17, k * 0.15, 0],
          );
        for (const sd of [-1, 1]) {
          put(L, sph(0.065, 10, 6), SH, [sd * 0.09, 0.03, 0.17], Z, [0.9, 0.5, 1.6]);
          put(
            L,
            new THREE.TorusGeometry(0.05, 0.008, 4, 12),
            GD,
            [sd * 0.09, 0.07, 0.12],
            [PI / 2, 0, 0],
          );
        }
      }),
      mat,
    ),
  );
  // --- tubuh atas (pivot pinggang → membungkuk)
  const upper = new THREE.Group();
  upper.position.y = 1.0;
  root.add(upper);
  upper.add(
    new THREE.Mesh(
      g((L) => {
        // sabuk lebar hijau bergaris emas + tali merah berumbai
        put(L, cyl(0.165, 0.175, 0.13, 24), SG2, [0, 0.02, 0]);
        put(L, new THREE.TorusGeometry(0.168, 0.012, 4, 24), GD, [0, 0.07, 0], [PI / 2, 0, 0]);
        put(L, new THREE.TorusGeometry(0.175, 0.012, 4, 24), GD, [0, -0.03, 0], [PI / 2, 0, 0]);
        put(L, new THREE.TorusGeometry(0.172, 0.014, 5, 24), RD, [0, 0.02, 0], [PI / 2, 0, 0]);
        for (let k = 0; k < 3; k++) {
          put(
            L,
            cyl(0.009, 0.009, 0.34 - k * 0.06, 5),
            RD,
            [0.06 + k * 0.03, -0.15 + k * 0.03, 0.16],
            [0, 0, 0.05 * k],
          );
          put(L, cyl(0.02, 0.012, 0.06, 6), GD2, [0.06 + k * 0.03, -0.33 + k * 0.06, 0.16]);
        }
        put(L, sph(0.028, 8, 6), RD, [0.08, 0.02, 0.17]);
        // korset & dada gaun (ramping)
        put(L, cyl(0.14, 0.16, 0.26, 22), SG, [0, 0.21, 0], Z, [1, 1, 0.86]);
        put(L, sph(0.16, 18, 10), SG, [0, 0.36, 0.005], Z, [1.08, 0.62, 0.82]);
        // bahu kanan TERBUKA (kulit), bahu kiri tertutup gaun
        put(L, sph(0.075, 10, 8), SK, [-0.17, 0.42, 0], Z, [1, 0.8, 0.9]);
        put(L, sph(0.08, 10, 8), SG, [0.17, 0.42, 0], Z, [1, 0.85, 0.95]);
        put(L, sph(0.1, 12, 8), SK, [-0.05, 0.45, 0.03], Z, [1.1, 0.4, 0.7]);
        // selempang diagonal coklat-emas: bahu kiri → pinggang kanan
        for (let k = 0; k < 13; k++) {
          const u = k / 12;
          put(
            L,
            new THREE.BoxGeometry(0.07, 0.058, 0.018),
            TN,
            [0.15 - u * 0.3, 0.45 - u * 0.4, 0.13 + Math.sin(u * PI) * 0.025],
            [0.1, 0, 0.75],
          );
          put(
            L,
            new THREE.BoxGeometry(0.072, 0.008, 0.02),
            GD,
            [0.15 - u * 0.3 + 0.016, 0.45 - u * 0.4 + 0.027, 0.131 + Math.sin(u * PI) * 0.025],
            [0.1, 0, 0.75],
          );
        }
        // kalung choker gelap + kalung emas
        put(L, cyl(0.048, 0.05, 0.13, 10), SK, [0, 0.54, 0]);
        put(L, new THREE.TorusGeometry(0.05, 0.012, 5, 16), 0x2a2228, [0, 0.55, 0], [PI / 2, 0, 0]);
        put(
          L,
          new THREE.TorusGeometry(0.075, 0.01, 5, 18),
          GD,
          [0, 0.5, 0.02],
          [PI / 2 - 0.35, 0, 0],
        );
        put(L, sph(0.018, 8, 6), GD, [0, 0.46, 0.085]);
      }),
      mat,
    ),
  );
  const head = new THREE.Group();
  head.position.y = 0.56;
  upper.add(head);
  head.add(
    new THREE.Mesh(
      g((L) => {
        // REVISI v30: wajah oval lembut SATU permukaan halus (tanpa bola rahang yang menonjol)
        addSmoothHead(L, SIDURI_HEAD, SK, false);
        // rambut coklat tua di sisi wajah
        for (const sd of [-1, 1]) {
          put(L, cyl(0.022, 0.012, 0.24, 6), HR, [sd * 0.108, 0.03, 0.045], [0.08, 0, sd * 0.06]);
          put(
            L,
            sph(0.045, 8, 6),
            HR,
            [sd * 0.06, 0.148, 0.083],
            [0, 0, sd * 0.5],
            [1.3, 0.4, 0.6],
          );
        }
        // KERUDUNG krem berlapis abu-biru, menjuntai ke bahu & punggung
        put(
          L,
          new THREE.SphereGeometry(0.148, 20, 8, 0, TAU, 0, PI * 0.3),
          CR,
          [0, 0.12, -0.012],
          Z,
          [1, 1.08, 1.04],
        );
        put(
          L,
          new THREE.SphereGeometry(0.142, 20, 10, PI * 0.78, PI * 1.44, 0, PI * 0.95),
          CR,
          [0, 0.11, -0.02],
          Z,
          [1.06, 1.05, 1.06],
        );
        put(
          L,
          new THREE.SphereGeometry(0.136, 20, 10, PI * 0.8, PI * 1.4, 0, PI * 0.9),
          LN,
          [0, 0.11, -0.016],
          Z,
          [1.03, 1.03, 1.03],
        );
        // juntaian kerudung ke punggung & bahu
        put(L, new THREE.BoxGeometry(0.34, 0.62, 0.035), CR, [0, -0.28, -0.13], [0.16, 0, 0]);
        put(L, new THREE.BoxGeometry(0.3, 0.6, 0.03), LN, [0, -0.27, -0.11], [0.16, 0, 0]);
        for (const sd of [-1, 1]) {
          put(
            L,
            new THREE.BoxGeometry(0.1, 0.42, 0.06),
            CR,
            [sd * 0.16, -0.16, 0.0],
            [0.05, 0, sd * 0.2],
          );
          put(
            L,
            new THREE.BoxGeometry(0.08, 0.36, 0.04),
            CR2,
            [sd * 0.13, -0.15, 0.045],
            [0.12, 0, sd * 0.16],
          );
        }
        // ikat kepala merah bermotif emas di dahi
        put(
          L,
          new THREE.TorusGeometry(0.128, 0.016, 5, 28),
          RD,
          [0, 0.17, 0.005],
          [PI / 2 + 0.2, 0, 0],
        );
        for (let k = -3; k <= 3; k++)
          put(L, sph(0.009, 6, 4), GD, [
            Math.sin(k * 0.22) * 0.13,
            0.172,
            Math.cos(k * 0.22) * 0.118 + 0.012,
          ]);
        // helai rambut bergelombang menjuntai dari bawah kerudung di kedua sisi wajah
        for (const sd of [-1, 1])
          for (let k = 0; k < 4; k++)
            put(
              L,
              sph(0.028 - k * 0.002, 8, 6),
              HR,
              [sd * (0.1 + Math.sin(k * 1.9) * 0.006), 0.07 - k * 0.05, 0.035 - k * 0.012],
              Z,
              [0.8, 1.3, 0.9],
            );
        for (const sd of [-1, 1]) {
          // anting emas
          put(
            L,
            new THREE.TorusGeometry(0.02, 0.005, 4, 10),
            GD,
            [sd * 0.115, 0.04, 0.01],
            [0, PI / 2, 0],
          );
        }
      }),
      mat,
    ),
  );
  // REVISI v30: WAJAH Siduri = bidang tekstur anime (mata madu-emas berbinar, bulu mata lentik) — bebas z-fighting
  head.add(faceDecalMesh(SIDURI_HEAD, opt.face ?? FACE_CELL.siduri));
  // REVISI v30: CADAR kain lembut melengkung mengikuti wajah dari pangkal hidung, lalu menjuntai berlipit ke dada
  //  (dulu: bola terpotong + bidang datar kaku menempel di depan wajah)
  const veil = new THREE.Mesh(veilGeometry(SIDURI_HEAD), veilMat);
  veil.renderOrder = 3;
  if (opt.veil !== false) head.add(veil);
  const mkArm = (sd: number, tray: boolean) => {
    // sd = +1 → lengan KIRI Siduri (berlengan panjang hijau); sd = -1 → lengan KANAN terbuka bergelang emas
    const sleeve = sd > 0;
    const a = new THREE.Group();
    a.position.set(sd * 0.215, 0.42, 0.0);
    upper.add(a);
    const fore = new THREE.Group();
    fore.position.set(0, -0.3, 0);
    a.add(
      new THREE.Mesh(
        g((L) => {
          put(L, cyl(0.052, 0.045, 0.31, 12), sleeve ? SG : SK, [0, -0.15, 0]);
          if (!sleeve) {
            put(L, new THREE.TorusGeometry(0.05, 0.01, 4, 14), GD, [0, -0.08, 0], [PI / 2, 0, 0]);
            put(L, new THREE.TorusGeometry(0.048, 0.008, 4, 14), GD, [0, -0.11, 0], [PI / 2, 0, 0]);
          }
        }),
        mat,
      ),
    );
    a.add(fore);
    fore.add(
      new THREE.Mesh(
        g((L) => {
          if (sleeve) {
            put(L, cyl(0.046, 0.06, 0.26, 12), SG, [0, -0.12, 0]);
            put(L, cyl(0.062, 0.062, 0.02, 12), SG2, [0, -0.25, 0]);
          } else put(L, cyl(0.042, 0.034, 0.27, 12), SK, [0, -0.13, 0]);
          for (let k = 0; k < 4; k++)
            put(
              L,
              new THREE.TorusGeometry(0.04 - k * 0.002, 0.008, 4, 14),
              k % 2 ? GD2 : GD,
              [0, -0.2 - k * 0.018, 0],
              [PI / 2, 0, 0],
            );
          put(L, sph(0.04, 10, 8), SK, [0, -0.3, 0.005], Z, [0.8, 1.1, 0.6]);
          put(L, new THREE.BoxGeometry(0.05, 0.06, 0.02), SK, [0, -0.34, 0.01], [0.2, 0, 0]);
        }),
        mat,
      ),
    );
    if (tray) {
      const tr = new THREE.Group();
      tr.position.set(-sd * 0.05, -0.32, 0.03);
      fore.add(tr);
      tr.add(
        new THREE.Mesh(
          g((L) => {
            put(L, cyl(0.21, 0.19, 0.025, 28), GD, [0, 0, 0]);
            put(
              L,
              new THREE.TorusGeometry(0.205, 0.012, 5, 28),
              GD2,
              [0, 0.012, 0],
              [PI / 2, 0, 0],
            );
            put(L, cyl(0.045, 0.06, 0.012, 14), GD, [0.04, 0.02, 0]);
            put(L, cyl(0.012, 0.012, 0.09, 8), GD, [0.04, 0.07, 0]);
            put(
              L,
              new THREE.LatheGeometry(
                [
                  new THREE.Vector2(0.01, 0),
                  new THREE.Vector2(0.05, 0.03),
                  new THREE.Vector2(0.06, 0.09),
                  new THREE.Vector2(0.055, 0.09),
                ],
                14,
              ),
              GD,
              [0.04, 0.11, 0],
            );
            put(L, cyl(0.05, 0.05, 0.01, 14), 0x5a0a1a, [0.04, 0.19, 0]);
            put(L, sph(0.05, 10, 8), GD2, [-0.09, 0.06, 0.04], Z, [1, 1.3, 1]);
            for (let k = 0; k < 4; k++)
              put(L, sph(0.022, 6, 4), 0x5a2a14, [-0.05 + k * 0.03, 0.03, -0.1], Z, [1, 1.5, 1]);
          }),
          mat,
        ),
      );
      return { a, fore, tr };
    }
    return { a, fore, tr: null as THREE.Group | null };
  };
  const armT = mkArm(1, opt.tray !== false),
    armG = mkArm(-1, false);
  const _v = new THREE.Vector3();
  return {
    root,
    update(t, king) {
      // napas lembut
      const br = Math.sin(t * 1.5);
      upper.scale.set(1 + br * 0.006, 1 + br * 0.008, 1 + br * 0.01);
      // siklus 14 dtk: diam → membungkuk hormat → tangan mempersilakan ke arah Raja
      const c = t % 14;
      const bow = c > 3 && c < 6 ? Math.sin(((c - 3) / 3) * PI) : 0;
      const gest = c > 8 && c < 12.5 ? Math.sin(((c - 8) / 4.5) * PI) : 0;
      upper.rotation.x = 0.03 + bow * 0.42;
      head.rotation.x = bow * 0.28 + Math.sin(t * 0.7) * 0.02;
      // kepala sesekali melirik Raja
      root.updateMatrixWorld();
      _v.copy(king);
      root.worldToLocal(_v);
      const look = Math.atan2(_v.x, _v.z);
      head.rotation.y = Math.max(-0.9, Math.min(0.9, look)) * (0.35 + gest * 0.5);
      // lengan nampan: siku ditekuk 90°, nampan tetap datar
      armT.a.rotation.set(-0.35 - bow * 0.15, 0, 0.12);
      armT.fore.rotation.set(-1.25 + Math.sin(t * 1.5) * 0.02, 0, 0);
      if (armT.tr)
        armT.tr.rotation.x = -(armT.a.rotation.x + armT.fore.rotation.x + upper.rotation.x);
      // lengan isyarat: terulur anggun ke arah singgasana
      const side = Math.sign(look) || 1;
      armG.a.rotation.set(-0.1 - gest * 0.9, 0, -0.1 + side * gest * 0.7);
      armG.fore.rotation.set(-0.35 - gest * 0.2, 0, 0);
    },
  };
}

// ================================================================================================ POS PENJAGA
function guardParts(tunic: number) {
  // REVISI v28: penjaga pos istana & gerbang lebih GAGAH (bahu ber-pauldron, zirah sisik, jubah, helm berjambul) dan
  //  berwajah jelas — janggut ikal di bawah mulut (dulu kotak hitam menutup wajah seperti visor)
  const SK = 0xb07a50,
    BR = 0xc0903a,
    GL = 0xe0b048,
    RD = 0xa01818;
  const body = g((L) => {
    for (const lg of [-1, 1]) {
      put(L, cyl(0.078, 0.062, 0.55, 8), SK, [lg * 0.1, 0.3, 0]);
      put(L, new THREE.BoxGeometry(0.12, 0.08, 0.24), 0x5a3a20, [lg * 0.1, 0.04, 0.04]);
      put(L, cyl(0.088, 0.078, 0.24, 8), BR, [lg * 0.1, 0.2, 0.01]);
    }
    addWarriorBody(L, {
      tunic,
      cape: tunic === 0x8a1c1c ? 0x2a3e8a : 0x8a1c1c,
      skin: SK,
      bronze: BR,
      gold: GL,
    });
  });
  const head = g((L) =>
    addWarriorHead(L, { cy: 1.66, skin: SK, bronze: BR, gold: GL, crest: RD, beard: 0x1e140c }),
  );
  // lengan tombak (kanan): pivot di bahu (-0.26, 1.4, 0)
  const arm = g((L) => addSpearArm(L, { skin: SK, gold: GL, crest: RD }));
  return { body, head, arm };
}
const GUARD_FACE = faceDecalGeometry(warriorHeadShape(1.66), FACE_CELL.warrior);
/** Radius NPC aktif (m): di luar ini animasi warga/prajurit tidak dihitung. */
/** REVISI v23: radius aktif NPC/penjaga 48 → 32 m (lebih ringan; di luar itu ditutup kabut & bangunan) */
export const NPC_ACTIVE_R = 32;
/** Tinggi Enkidu di kota (m). */
/** tinggi tubuh terlihat Enkidu di kota = tinggi tubuh Gilgamesh (diukur ±2.16 m) */
const CITY_ENKIDU_H = 2.18;
export interface GuardPosts {
  group: THREE.Group;
  update(t: number, cam: THREE.Vector3): void;
}
/** pos penjaga (f, s, lantai, arah hadap lokal) — dirakit instanced: badan, kepala menoleh, lengan tombak memberi hormat */
export function guardPosts(posts: [number, number, number, number, number][]): GuardPosts {
  const group = new THREE.Group();
  const PB = guardParts(0x2456b8),
    PR = guardParts(0x8a1c1c);
  const mats = lit();
  const split = [posts.filter((_, i) => i % 2 === 0), posts.filter((_, i) => i % 2 === 1)];
  const sets = [PB, PR].map((parts, k) => {
    const list = split[k]!;
    const mk = (geo: THREE.BufferGeometry) => {
      const m = new THREE.InstancedMesh(geo, mats, Math.max(1, list.length));
      m.count = list.length;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      group.add(m);
      return m;
    };
    // REVISI v30: wajah tekstur ikut matriks kepala (menoleh bersama kepala)
    const face = mk(GUARD_FACE);
    face.material = faceMaterial();
    return { list, body: mk(parts.body), head: mk(parts.head), arm: mk(parts.arm), face };
  });
  const _m = new THREE.Matrix4(),
    _a = new THREE.Matrix4(),
    _t = new THREE.Matrix4(),
    _r = new THREE.Matrix4(),
    _q = new THREE.Quaternion(),
    _p = new THREE.Vector3(),
    _s = new THREE.Vector3(1.1, 1.1, 1.1),
    up = new THREE.Vector3(0, 1, 0);
  const headYaw = posts.map(() => 0);
  // REVISI v25 (ZERO-ALLOCATION): posisi dunia & arah tiap penjaga dihitung SEKALI (dulu toWorld + closure per frame)
  const pre = sets.map((S) =>
    S.list.map(([f, s, y, df, ds]) => {
      const [x, z] = W.toWorld(f, s);
      return { x, z, y, yaw: yawOfLocal(df, ds) };
    }),
  );
  let ready = false;
  return {
    group,
    update(t, cam) {
      let gi = 0;
      for (let si = 0; si < sets.length; si++) {
        const S = sets[si]!,
          PS = pre[si]!;
        for (let i = 0; i < PS.length; i++) {
          const id = gi + i;
          const { x, z, y, yaw } = PS[i]!;
          const dx = cam.x - x,
            dz = cam.z - z,
            dist = Math.hypot(dx, dz);
          // Distance culling: penjaga > 32 m membeku di pose terakhir (tanpa hitung matriks tiap frame).
          if (ready && dist > NPC_ACTIVE_R) continue;
          // hormat: tiap ±11 dtk mengangkat tombak ke depan & menunduk sedikit
          const c = (t + id * 2.7) % 11;
          const sal = c < 1.6 ? Math.sin((c / 1.6) * PI) : 0;
          const bow = sal * 0.08;
          _q.setFromAxisAngle(up, yaw);
          _m.compose(_p.set(x, y, z), _q, _s);
          _m.multiply(_t.makeTranslation(0, 0.95, 0))
            .multiply(_r.makeRotationX(bow))
            .multiply(_t.makeTranslation(0, -0.95, 0));
          S.body.setMatrixAt(i, _m);
          // kepala: menoleh ke pemain bila dekat (< 14 m), selain itu memindai pelan
          let want = Math.sin(t * 0.35 + id) * 0.45;
          if (dist < 14) {
            const rel = ((Math.atan2(dx, dz) - yaw + PI * 3) % TAU) - PI;
            want = Math.max(-1.1, Math.min(1.1, rel));
          }
          headYaw[id] = headYaw[id]! + (want - headYaw[id]!) * 0.08;
          _a.copy(_m)
            .multiply(_t.makeTranslation(0, 1.5, 0))
            .multiply(_r.makeRotationY(headYaw[id]!))
            .multiply(_t.makeTranslation(0, -1.5, 0));
          S.head.setMatrixAt(i, _a);
          S.face.setMatrixAt(i, _a);
          _a.copy(_m)
            .multiply(_t.makeTranslation(-0.26, 1.4, 0))
            .multiply(_r.makeRotationX(-sal * 0.55))
            .multiply(_t.makeTranslation(0.26, -1.4, 0));
          S.arm.setMatrixAt(i, _a);
        }
        gi += S.list.length;
        S.body.instanceMatrix.needsUpdate =
          S.head.instanceMatrix.needsUpdate =
          S.face.instanceMatrix.needsUpdate =
          S.arm.instanceMatrix.needsUpdate =
            true;
      }
      ready = true;
    },
  };
}

// ================================================================================================ ENKIDU KOTA
export interface CityPath {
  x: Float32Array;
  z: Float32Array;
  y: Float32Array;
  c: Float32Array;
  len: number;
  loop: boolean;
}
export interface CityEnkidu {
  root: THREE.Group;
  /** REVISI v26: ov = Enkidu dipanggil menghukum pemain (posisi dunia & arah tetap) */
  update(
    t: number,
    dt: number,
    cam: THREE.Vector3,
    ov?: { x: number; z: number; yaw: number; t: number } | null,
  ): void;
}
const ovY = (x: number, z: number) => {
  const y = W.exploreFloor(x, z);
  return y >= W.BLOCK ? W.CY : Math.max(0, y);
};
export function cityEnkidu(
  paths: CityPath[],
  at: (p: CityPath, u: number, dir: number) => { x: number; y: number; z: number; yaw: number },
): CityEnkidu {
  const enkPos: [number, number, number] = [0, 0, 0];
  const holder = new THREE.Group();
  holder.name = "uruk-enkidu";
  const rig = enkiduHD();
  holder.add(rig.root);
  // Setinggi hero yang dimainkan (≈ 2.4 m), bukan ukuran bos. Skala bawaan rig (1.25) ikut dihitung —
  // dulu skala itu tertimpa sehingga Enkidu hanya ±1.5 m dan tampak sangat kecil saat jalan-jalan.
  rig.root.updateMatrixWorld(true);
  // REVISI v23 (ENKIDU KECIL): dulu tinggi diukur dari Box3 SELURUH rig — termasuk rantai/portal/efek yang disembunyikan
  //  (−0.5…2.9 m) → skala dikira sudah besar, padahal tubuh yang terlihat hanya ±1.8 m. Kini hanya mesh TERLIHAT yang
  //  diukur, lalu tubuh disetarakan dengan Gilgamesh (±2.16 m) dan telapak kaki diletakkan tepat di tanah.
  const vb = new THREE.Box3(),
    tb = new THREE.Box3();
  rig.root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    for (let q: THREE.Object3D | null = o; q; q = q.parent) if (!q.visible) return;
    o.geometry.computeBoundingBox();
    tb.copy(o.geometry.boundingBox!).applyMatrix4(o.matrixWorld);
    vb.union(tb);
  });
  if (vb.isEmpty()) vb.setFromObject(rig.root);
  const h0 = Math.max(0.5, vb.max.y - vb.min.y);
  const kS = CITY_ENKIDU_H / h0;
  const SC = rig.root.scale.y * kS;
  const FOOT_Y = -(vb.min.y - rig.root.position.y) * kS;
  rig.root.scale.setScalar(SC);
  rig.root.position.y = FOOT_Y;
  // cahaya hijau berpindah tempat: tiang cahaya + cincin di tanah + kilau
  const glow = glowSprite(0x7dffa0, 1, 0);
  glow.userData["fire"] = true;
  glow.scale.set(3, 5, 1);
  holder.add(glow);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.6, 1.0, 40),
    new THREE.MeshBasicMaterial({
      color: 0x8affb0,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  ring.rotation.x = -PI / 2;
  holder.add(ring);
  const sparks: THREE.Sprite[] = [];
  for (let k = 0; k < 10; k++) {
    const sp = glowSprite(k % 2 ? 0xe8ffb0 : 0x7dffa0, 0.25, 0);
    sp.userData["fire"] = true;
    holder.add(sp);
    sparks.push(sp);
  }
  const r = rng(Math.floor(Math.random() * 1e9));
  const fake = { x: 0, y: 0, z: 0 } as unknown as Enemy;
  let p = 0,
    u = 0,
    dir = 1,
    mode: "walk" | "look" | "out" | "in" = "in",
    timer = 0,
    walkLeft = 0,
    yaw = 0,
    lookYaw = 0,
    vis = 0;
  const pickSpot = () => {
    p = Math.floor(r() * paths.length);
    const P = paths[p]!;
    u = r() * P.len;
    dir = r() < 0.5 ? 1 : -1;
    walkLeft = 18 + r() * 30;
    const q = at(P, u, dir);
    yaw = q.yaw;
  };
  pickSpot();
  const V = enkiduView;
  const saved = { ...V };
  return {
    root: holder,
    update(t, dt, cam, ov) {
      const P = paths[p]!;
      timer += dt;
      let moving = false;
      if (ov) {
        // dipanggil menghukum: muncul dari cahaya hijau di samping pemain, lalu kembali berpatroli setelahnya
        mode = "in";
        timer = Math.min(1.3, ov.t * 1.6);
      } else if (mode === "walk") {
        u += 1.25 * dt * dir;
        if (P.loop) u = ((u % P.len) + P.len) % P.len;
        else if (u > P.len - 0.5 || u < 0.5) {
          dir = -dir;
          u = Math.min(P.len - 0.5, Math.max(0.5, u));
        }
        walkLeft -= dt;
        moving = true;
        if (walkLeft <= 0) {
          mode = r() < 0.5 ? "look" : "out";
          timer = 0;
          lookYaw = yaw + (r() - 0.5) * 2.2;
        }
      } else if (mode === "look" && timer > 3.5 + r() * 0.05) {
        mode = r() < 0.4 ? "out" : "walk";
        walkLeft = 12 + r() * 20;
        timer = 0;
      } else if (mode === "out" && timer > 1.3) {
        pickSpot();
        mode = "in";
        timer = 0;
      } else if (mode === "in" && timer > 1.3) {
        mode = "walk";
        timer = 0;
      }
      const q = ov ? { x: ov.x, y: ovY(ov.x, ov.z), z: ov.z, yaw: ov.yaw } : at(P, u, dir);
      if (ov) yaw = ov.yaw;
      else if (moving) yaw = yaw + (((q.yaw - yaw + PI * 3) % TAU) - PI) * Math.min(1, dt * 5);
      else if (mode === "look")
        yaw = yaw + (((lookYaw - yaw + PI * 3) % TAU) - PI) * Math.min(1, dt * 2);
      // muncul / lenyap (tenggelam ke cahaya hijau)
      const tgt = mode === "out" ? 0 : mode === "in" ? Math.min(1, timer / 1.1) : 1;
      vis = mode === "out" ? Math.max(0, 1 - timer / 1.1) : tgt;
      const fx = mode === "out" || mode === "in" ? Math.sin(Math.min(1, timer / 1.3) * PI) : 0;
      holder.position.set(q.x, q.y, q.z);
      rig.root.visible = vis > 0.02;
      rig.root.scale.set(
        SC * (1 - (1 - vis) * 0.4),
        SC * Math.max(0.02, vis),
        SC * (1 - (1 - vis) * 0.4),
      );
      rig.root.rotation.y = yaw;
      // jalankan animasi rig (jalan/diam) dengan status jurus NETRAL, lalu kembalikan status latihan
      Object.assign(saved, V);
      V.on = false;
      V.dummy = false;
      V.k = -1;
      V.form = 0;
      V.guard = 0;
      V.vuln = 0;
      V.clash = 0;
      fake.x = q.x;
      fake.z = q.z;
      fake.y = 0;
      if (!moving) {
        fake.x = q.x;
        fake.z = q.z;
      }
      rig.update(fake, t, dt);
      Object.assign(V, saved);
      rig.root.position.set(0, FOOT_Y, 0);
      glow.position.set(0, 1.2, 0);
      glow.material.opacity = fx * 0.9 + 0.06 * vis;
      glow.scale.set(2.2 + fx * 2, 3.2 + fx * 4, 1);
      const rm = ring.material as THREE.MeshBasicMaterial;
      rm.opacity = fx * 0.85;
      ring.scale.setScalar(1 + (mode === "out" ? timer : 1.3 - timer) * 1.6);
      ring.position.y = 0.06;
      for (let k = 0; k < sparks.length; k++) {
        const sp = sparks[k]!,
          a = k * 0.63 + t * 1.4,
          hgt = ((t * 0.9 + k * 0.17) % 1) * 2.6;
        sp.position.set(Math.cos(a) * 0.7, hgt, Math.sin(a) * 0.7);
        sp.material.opacity = fx * 0.8;
      }
      // REVISI v25: tuple posisi dipakai ulang (tanpa array baru per frame)
      if (vis > 0.5) {
        const ddx = q.x - W.CX,
          ddz = q.z - W.CZ;
        enkPos[0] = ddx * W.FX + ddz * W.FZ;
        enkPos[1] = ddx * W.SX + ddz * W.SZ;
        enkPos[2] = q.y;
        W.setUrukEnkidu(enkPos);
      } else W.setUrukEnkidu(null);
      void cam;
    },
  };
}