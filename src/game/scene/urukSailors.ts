// =====================================================================================================================
//  REVISI v50 — AWAK PERAHU LAYAR BERBENTUK ORANG (sama seperti warga Uruk lainnya)
//  Dulu awak perahu layar dibuat dari silinder & bola polos (crewInto) → tampak seperti "tiang", belum jadi orang.
//  Kini awak memakai GEOMETRI WARGA ASLI (partGeos: badan berprofil + baju pekerja, kepala halus, rambut, ikat kepala,
//  paha-betis-lengan bersendi dengan jari) + DECAL WAJAH ANIME dari atlas yang sama. Semua bagian tubuh 1 awak
//  diwarnai (kain/kulit/rambut) lalu digabung → 1 mesh tubuh + 1 mesh wajah per perahu (ringan, 2 draw call).
//  Pose: 0 juru mudi (berdiri, tangan kanan ke kemudi), 1 penarik tali layar (kedua lengan terangkat), 2 duduk bersila.
// =====================================================================================================================
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { merge } from "./oasisKit";
import { partGeos } from "./urukLife";
import { FACE_CELL, faceDecalGeometry, faceMaterial, type HeadShape } from "./npcFace";

/** kepala warga pria (sama dengan HEAD_M di urukLife) */
const HEAD_M: HeadShape = { cy: 1.62, cz: 0.005, rx: 0.1196, ry: 0.1365, rz: 0.13 };
type G = ReturnType<typeof partGeos>;
let _g: G | null = null;
const parts = () => (_g ??= partGeos());

/** salin geometri & warnai titik abu-abu/putih dengan `tint` (aksen berwarna tetap) — sama seperti crowdMaterial */
function tinted(src: THREE.BufferGeometry, tint: number, m: THREE.Matrix4) {
  const g = src.clone();
  g.applyMatrix4(m);
  const c = g.getAttribute("color") as THREE.BufferAttribute,
    T = new THREE.Color(tint);
  for (let i = 0; i < c.count; i++) {
    const r = c.getX(i), gg = c.getY(i), b = c.getZ(i);
    if (Math.abs(r - gg) + Math.abs(gg - b) <= 0.002) c.setXYZ(i, r * T.r, gg * T.g, b * T.b);
  }
  return g;
}

export interface SailorSpec {
  p: [number, number, number];
  yaw: number;
  pose: 0 | 1 | 2;
  skin: number;
  cloth: number;
  hair: number;
  band?: number;
  outfit?: number;
  hairV?: number;
  face?: number;
}

const _m = new THREE.Matrix4(), _a = new THREE.Matrix4();
const rx = (a: number) => new THREE.Matrix4().makeRotationX(a),
  ry = (a: number) => new THREE.Matrix4().makeRotationY(a),
  rz = (a: number) => new THREE.Matrix4().makeRotationZ(a),
  tr = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);

/** Grup awak (tubuh + wajah) dalam koordinat lokal perahu. */
export function sailorGroup(list: SailorSpec[]) {
  const G = parts();
  const body: THREE.BufferGeometry[] = [],
    faces: THREE.BufferGeometry[] = [];
  for (const s of list) {
    const sit = s.pose === 2;
    // badan: duduk bersila → pinggul (y 0.55) turun ke geladak
    _m.makeTranslation(s.p[0], s.p[1] - (sit ? 0.5 : 0), s.p[2]).multiply(ry(s.yaw));
    body.push(tinted(G.outfitM[s.outfit ?? 0]!, s.cloth, _m));
    body.push(tinted(G.headM, s.skin, _m));
    body.push(tinted(G.hairM[s.hairV ?? 0]!, s.hair, _m));
    body.push(tinted(G.beard, s.hair, _a.copy(_m).multiply(tr(0, 1.555, 0.1)).multiply(new THREE.Matrix4().makeScale(1, 0.6, 0.6)).multiply(tr(0, -1.555, -0.1))));
    if (s.band !== undefined) body.push(tinted(G.band, s.band, _m));
    const f = faceDecalGeometry(HEAD_M, s.face ?? FACE_CELL.male);
    f.applyMatrix4(_m);
    faces.push(f);
    for (let k = 0; k < 2; k++) {
      const sd = k ? -1 : 1;
      // kaki
      if (sit) {
        _a.copy(_m).multiply(tr(sd * 0.1, 0.55, 0)).multiply(ry(sd * 0.78)).multiply(rx(-1.5 + (k ? 0.06 : 0)));
        body.push(tinted(G.thigh, s.skin, _a));
        _a.multiply(tr(0, -0.29, 0)).multiply(rz(-sd * (k ? 2.12 : 2.3))).multiply(rx(k ? 0.08 : -0.04));
        body.push(tinted(G.shin, s.skin, _a));
      } else {
        const legA = s.pose === 1 ? sd * 0.18 : sd * 0.06;
        _a.copy(_m).multiply(tr(sd * 0.1, 0.55, 0)).multiply(rx(legA));
        body.push(tinted(G.thigh, s.skin, _a));
        _a.multiply(tr(0, -0.29, 0)).multiply(rx(0.06 + Math.max(0, legA) * 0.6));
        body.push(tinted(G.shin, s.skin, _a));
      }
      // lengan
      let armSw: number, elbow: number;
      if (s.pose === 0) [armSw, elbow] = k === 0 ? [0.45, 0.35] : [-0.35, 0.55]; // kanan ke kemudi di belakang
      else if (s.pose === 1) [armSw, elbow] = k === 0 ? [-2.35, 0.35] : [-1.85, 0.5]; // menarik tali layar
      else [armSw, elbow] = [-0.55, 1.05]; // duduk, tangan di lutut
      _a.copy(_m).multiply(tr(sd * 0.25, 1.38, 0)).multiply(rx(armSw)).multiply(rz(sd * 0.08));
      body.push(tinted(G.upArm, s.skin, _a));
      _a.multiply(tr(0, -0.29, 0)).multiply(rx(-elbow));
      body.push(tinted(G.foreArm, s.skin, _a));
    }
  }
  const grp = new THREE.Group();
  grp.name = "sail-crew";
  const bm = new THREE.Mesh(merge(body), new THREE.MeshLambertMaterial({ vertexColors: true }));
  bm.name = "sail-crew-body";
  grp.add(bm);
  const fg = mergeGeometries(faces, false);
  faces.forEach((g) => g.dispose());
  if (fg) {
    const fm = new THREE.Mesh(fg, faceMaterial());
    fm.name = "npc-face";
    fm.renderOrder = 2;
    grp.add(fm);
  }
  return grp;
}

/** 3 awak standar perahu layar (posisi sama seperti awak lama): juru mudi, penarik tali, penumpang duduk */
export const SAIL_CREW: SailorSpec[] = [
  { p: [0, 0.45, -3.1], yaw: 0, pose: 0, skin: 0x8a5a38, cloth: 0xe8dcc0, hair: 0x1a120c, band: 0xa83a2a, outfit: 0, hairV: 0, face: FACE_CELL.male },
  { p: [0.45, 0.45, 1.4], yaw: -0.5, pose: 1, skin: 0x9a6a44, cloth: 0xd8c8a0, hair: 0x2a1a10, band: 0x2a5aa0, outfit: 0, hairV: 1, face: FACE_CELL.male + 1 },
  { p: [-0.45, 0.45, -0.8], yaw: Math.PI / 2, pose: 2, skin: 0xa87850, cloth: 0x2a3e7a, hair: 0x140e0a, outfit: 0, hairV: 2, face: FACE_CELL.male + 2 },
];
let _crewProto: THREE.Group | null = null;
/** salinan grup awak standar (geometri & material dibagi antar perahu) */
export function sailCrew() {
  return (_crewProto ??= sailorGroup(SAIL_CREW)).clone();
}