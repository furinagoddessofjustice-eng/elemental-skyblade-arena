// REVISI v27 — POSE KEHIDUPAN KOTA untuk karakter pemain di Jelajah Uruk:
//  memikul peti dagangan di atas kepala, memanggul ikat gandum di bahu, membungkuk memotong gandum dengan sabit,
//  memancing dengan joran (tali + pelampung + ikan tertangkap), membawa TALAM BESAR berisi hidangan, menurunkan peti,
//  menyajikan hidangan, duduk santai di tikar, tidur telentang, berlutut ditahan & terikat rantai.
//  Pose DITUMPUK di atas animasi hero (setelah hero.update) dengan bobot halus → kaki tetap melangkah saat berjalan.
import * as THREE from "three";
import { cyl, sph } from "./builders";
import { merge, put } from "./oasisKit";
import { RIG_OF, type Rig } from "./heroes";
import { JOINTS_OF, type Joints } from "./heroKit";
import { civicView, type CarryKind } from "../urukCivic";

const PI = Math.PI;
const lit = () => new THREE.MeshLambertMaterial({ vertexColors: true });
const G = (fn: (L: THREE.BufferGeometry[]) => void) => {
  const L: THREE.BufferGeometry[] = [];
  fn(L);
  return merge(L);
};
let _props: ReturnType<typeof buildProps> | null = null;
function buildProps() {
  const m = lit();
  const mk = (geo: THREE.BufferGeometry) => {
    const o = new THREE.Mesh(geo, m);
    o.visible = false;
    o.castShadow = false;
    return o;
  };
  // peti kayu dagangan berisi kain & buah
  const crate = mk(
    G((L) => {
      put(L, new THREE.BoxGeometry(0.62, 0.36, 0.46), 0x8a5a30, [0, 0, 0]);
      for (const y of [-0.15, 0.15]) put(L, new THREE.BoxGeometry(0.64, 0.05, 0.48), 0x5a3818, [0, y, 0]);
      for (const x of [-0.29, 0.29]) put(L, new THREE.BoxGeometry(0.05, 0.38, 0.48), 0x5a3818, [x, 0, 0]);
      put(L, new THREE.BoxGeometry(0.5, 0.08, 0.36), 0x2a56a8, [0, 0.2, 0]);
      for (let k = 0; k < 5; k++) put(L, sph(0.06, 8, 6), k % 2 ? 0xd84a20 : 0xe8b020, [-0.2 + k * 0.1, 0.27, (k % 2) * 0.08 - 0.04]);
    }),
  );
  // ikat gandum keemasan (dipanggul di bahu)
  const sheaf = mk(
    G((L) => {
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * PI * 2,
          r = 0.05 + (k % 3) * 0.025;
        put(L, cyl(0.012, 0.012, 1.2, 4), 0xd8b050, [Math.cos(a) * r, Math.sin(a) * r, 0], [PI / 2, 0, 0]);
        put(L, cyl(0.03, 0.018, 0.2, 5), 0xe8c868, [Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.6, 0.66], [PI / 2 + Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15]);
      }
      put(L, new THREE.TorusGeometry(0.1, 0.025, 5, 12), 0x8a6a30, [0, 0, 0.05]);
    }),
  );
  // TALAM BESAR berisi hidangan: roti, mangkuk kurma, buah, kendi & piala
  const tray = mk(
    G((L) => {
      put(L, cyl(0.42, 0.38, 0.035, 32), 0xd8a840, [0, 0, 0]);
      put(L, new THREE.TorusGeometry(0.41, 0.02, 6, 32), 0xb07a20, [0, 0.02, 0], [PI / 2, 0, 0]);
      put(L, sph(0.11, 10, 6), 0xc8843a, [-0.16, 0.07, 0.1], [0, 0, 0], [1.3, 0.5, 1]);
      put(L, sph(0.1, 10, 6), 0xb8742a, [-0.12, 0.07, -0.14], [0, 0, 0], [1.3, 0.5, 1]);
      put(L, cyl(0.1, 0.07, 0.07, 14), 0x2a56a8, [0.15, 0.05, 0.12]);
      for (let k = 0; k < 5; k++) put(L, sph(0.026, 6, 4), 0x5a2a14, [0.12 + (k % 3) * 0.03, 0.1, 0.1 + (k >> 1) * 0.03], [0, 0, 0], [1, 1.4, 1]);
      for (let k = 0; k < 4; k++) put(L, sph(0.045, 8, 6), [0xd8402a, 0x8ac040, 0xe8b020, 0x9a2a6a][k]!, [0.02 + (k % 2) * 0.08, 0.06, -0.08 - (k >> 1) * 0.08]);
      put(L, sph(0.08, 10, 8), 0xc8922a, [0.2, 0.1, -0.12], [0, 0, 0], [1, 1.35, 1]);
      put(L, cyl(0.025, 0.035, 0.08, 8), 0xc8922a, [0.2, 0.22, -0.12]);
      put(L, cyl(0.04, 0.05, 0.012, 12), 0xe8bc58, [-0.02, 0.025, 0.25]);
      put(L, cyl(0.01, 0.01, 0.07, 6), 0xe8bc58, [-0.02, 0.06, 0.25]);
      put(L, cyl(0.05, 0.03, 0.06, 12), 0xe8bc58, [-0.02, 0.12, 0.25]);
    }),
  );
  // joran bambu (pangkal di 0, ujung ke +Y 2.6 m)
  const rod = mk(
    G((L) => {
      put(L, cyl(0.022, 0.012, 2.6, 6), 0xb08a50, [0, 1.3, 0]);
      for (let k = 0; k < 5; k++) put(L, cyl(0.026 - k * 0.002, 0.026 - k * 0.002, 0.03, 6), 0x6a4a20, [0, 0.3 + k * 0.5, 0]);
      put(L, cyl(0.035, 0.035, 0.1, 8), 0x5a3a18, [0.05, 0.35, 0], [0, 0, PI / 2]);
    }),
  );
  const lineGeo = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xf0f0e8, transparent: true, opacity: 0.85 }));
  line.frustumCulled = false;
  line.visible = false;
  const bob = mk(
    G((L) => {
      put(L, sph(0.06, 8, 6), 0xe83a20, [0, 0.03, 0]);
      put(L, sph(0.055, 8, 6), 0xf4f0e6, [0, -0.03, 0]);
    }),
  );
  const fish = mk(
    G((L) => {
      put(L, sph(0.09, 10, 8), 0x9ab0b8, [0, 0, 0], [0, 0, 0], [0.55, 0.8, 2.2]);
      put(L, new THREE.ConeGeometry(0.1, 0.16, 4), 0x7a909a, [0, 0, -0.26], [-PI / 2, 0, 0], [1, 1, 0.3]);
    }),
  );
  // keranjang ikan (dijinjing tangan kiri)
  const basket = mk(
    G((L) => {
      put(L, cyl(0.2, 0.15, 0.26, 14), 0xa8803a, [0, -0.13, 0]);
      put(L, new THREE.TorusGeometry(0.2, 0.02, 5, 16), 0x7a5a20, [0, 0, 0], [PI / 2, 0, 0]);
      put(L, new THREE.TorusGeometry(0.17, 0.012, 4, 16, PI), 0x7a5a20, [0, 0, 0]);
      for (let k = 0; k < 3; k++) put(L, sph(0.07, 8, 6), 0x9ab0b8, [-0.08 + k * 0.08, 0.02, 0], [0, 0, 0], [0.6, 0.6, 2]);
    }),
  );
  // sabit perunggu
  const sickle = mk(
    G((L) => {
      put(L, cyl(0.022, 0.02, 0.3, 6), 0x6a4020, [0, -0.15, 0]);
      for (let k = 0; k < 7; k++) {
        const a = (k / 6) * PI * 0.95;
        put(L, new THREE.BoxGeometry(0.06, 0.018, 0.012), 0xc89a50, [Math.cos(a) * 0.16 - 0.16 + 0.16, -0.3 - Math.sin(a) * 0.16, 0], [0, 0, -a]);
      }
    }),
  );
  // segenggam batang gandum di depan kaki (berkurang saat dipotong)
  const stalks = mk(
    G((L) => {
      for (let k = 0; k < 18; k++) {
        const x = ((k * 37) % 11) / 11 - 0.5,
          z = ((k * 53) % 7) / 7 - 0.5;
        put(L, cyl(0.01, 0.012, 1.05, 4), 0xd0a848, [x * 0.5, 0.52, z * 0.4], [x * 0.2, 0, z * 0.2]);
        put(L, cyl(0.028, 0.012, 0.17, 5), 0xe8c868, [x * 0.55, 1.1, z * 0.45], [x * 0.2, 0, z * 0.2]);
      }
    }),
  );
  const all = [crate, sheaf, tray, rod, line, bob, fish, basket, sickle, stalks];
  return { crate, sheaf, tray, rod, line, bob, fish, basket, sickle, stalks, all };
}

interface St {
  rig: Rig;
  j: Joints | null;
  w: number;
  pose: string | null;
  holder: THREE.Group;
}
const _st = new WeakMap<THREE.Object3D, St | null>();
function stateOf(root: THREE.Object3D): St | null {
  if (_st.has(root)) return _st.get(root)!;
  let rig: Rig | undefined = RIG_OF.get(root);
  if (!rig) root.traverse((o) => (rig ??= RIG_OF.get(o)));
  const st = rig ? { rig, j: JOINTS_OF.get(rig.torso) ?? null, w: 0, pose: null, holder: new THREE.Group() } : null;
  if (st) {
    st.holder.name = "civic-props";
    root.add(st.holder);
  }
  _st.set(root, st);
  return st;
}
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
function rot(o: THREE.Object3D | undefined, x: number, y: number, z: number, w: number) {
  if (!o) return;
  o.rotation.set(lerp(o.rotation.x, x, w), lerp(o.rotation.y, y, w), lerp(o.rotation.z, z, w));
}
const _h = new THREE.Vector3(),
  _h2 = new THREE.Vector3();
/** posisi tangan (lokal root) */
function hand(st: St, root: THREE.Object3D, side: 0 | 1, out: THREE.Vector3) {
  const arm = side ? st.rig.armR : st.rig.armL;
  const fore = st.j?.fore[side];
  if (fore) fore.localToWorld(out.set(0, -0.3, 0.02));
  else arm.localToWorld(out.set(0, -0.6, 0.02));
  return root.worldToLocal(out);
}

/** terapkan pose kota pada hero aktif (panggil SETELAH hero.update). */
export function applyCivicPose(root: THREE.Object3D, t: number, dt: number, moving: boolean) {
  const st = stateOf(root);
  if (!st) return;
  const V = civicView.hero;
  const P = (_props ??= buildProps());
  const pose = V.pose;
  const carry: CarryKind | null = V.carry;
  const active = !!pose || !!carry;
  st.w += ((active ? 1 : 0) - st.w) * (1 - Math.exp(-9 * dt));
  if (pose) st.pose = pose;
  for (const o of P.all) if (o.parent !== st.holder) st.holder.add(o);
  for (const o of P.all) o.visible = false;
  root.rotation.order = "XYZ";
  if (st.w < 0.01 && !active) return;
  const w = st.w,
    p = st.pose ?? "",
    r = st.rig,
    j = st.j,
    sc = r.body.scale.y,
    k = V.k;
  const shin = (i: number, x: number) => rot(j?.shin[i], x, 0, 0, w);
  const fore = (i: number, x: number) => rot(j?.fore[i], x, 0, 0, w);
  const lower = (m: number) => (r.body.position.y = lerp(r.body.position.y, -m * sc, w));
  const cur = pose ?? (carry ? "walkcarry" : p);
  switch (cur) {
    case "carry": {
      if (carry === "sheaf") {
        // memanggul ikat gandum di bahu kanan, tangan kanan menahan
        rot(r.armR, -2.55, 0, -0.35, w);
        fore(1, -1.2);
        if (!moving) rot(r.armL, 0.05, 0, 0.12, w);
      } else {
        // memikul peti di atas kepala dengan dua tangan
        rot(r.armL, -2.85, 0, 0.32, w);
        rot(r.armR, -2.85, 0, -0.32, w);
        fore(0, -0.55);
        fore(1, -0.55);
        rot(r.head, 0.08, 0, 0, w);
      }
      break;
    }
    case "tray":
    case "serve": {
      const ext = cur === "serve" ? Math.sin(Math.min(1, k) * PI) : 0;
      rot(r.armL, j ? -0.55 - ext * 0.7 : -1.25 - ext * 0.15, 0, 0.18, w);
      rot(r.armR, j ? -0.55 - ext * 0.7 : -1.25 - ext * 0.15, 0, -0.18, w);
      fore(0, -0.95 + ext * 0.6);
      fore(1, -0.95 + ext * 0.6);
      if (cur === "serve") rot(r.torso, 0.3 * ext, 0, 0, w);
      break;
    }
    case "harvest": {
      // menunduk: lutut ditekuk, badan condong, tangan kiri menggenggam batang, tangan kanan mengayun sabit
      lower(j ? 0.3 : 0.12);
      rot(r.torso, 0.78, 0, 0, w);
      rot(r.head, -0.3, 0, 0, w);
      rot(r.legL, j ? -1.05 : -0.55, 0, 0.12, w);
      rot(r.legR, j ? -0.35 : 0.3, 0, -0.08, w);
      shin(0, 1.3);
      shin(1, 0.9);
      const sw = Math.sin(t * 7.5);
      rot(r.armL, -1.05, 0, 0.25, w);
      fore(0, -0.4);
      rot(r.armR, -0.75 + sw * 0.55, 0, -0.35 + sw * 0.15, w);
      fore(1, -0.5 - Math.max(0, sw) * 0.4);
      break;
    }
    case "fish": {
      // berdiri tenang memegang joran dengan dua tangan; menyentak saat ikan menggigit
      const tug = k > 0.72 ? Math.sin(Math.min(1, (k - 0.72) / 0.28) * PI * 0.5) : 0;
      rot(r.torso, -0.06 - tug * 0.12, 0, 0, w);
      rot(r.armR, -0.95 - tug * 0.6, 0, -0.12, w);
      rot(r.armL, -0.85 - tug * 0.6, 0.2, 0.35, w);
      fore(0, -0.7);
      fore(1, -0.55);
      break;
    }
    case "drop": {
      // membungkuk menurunkan peti ke tanah
      const d = Math.sin(Math.min(1, k) * PI);
      lower((j ? 0.22 : 0.08) * d);
      rot(r.torso, 0.7 * d, 0, 0, w);
      rot(r.armL, lerp(-2.85, -1.45, Math.min(1, k * 2)), 0, 0.3, w);
      rot(r.armR, lerp(-2.85, -1.45, Math.min(1, k * 2)), 0, -0.3, w);
      rot(r.legL, -0.6 * d, 0, 0, w);
      rot(r.legR, -0.6 * d, 0, 0, w);
      shin(0, 1.0 * d);
      shin(1, 1.0 * d);
      break;
    }
    case "sit": {
      // duduk santai di tikar: kaki selonjor ke depan, tangan menopang ke belakang, kepala menoleh pelan
      lower(0.74);
      rot(r.legL, -1.45, 0, 0.1, w);
      rot(r.legR, -1.38, 0, -0.1, w);
      shin(0, 0.35);
      shin(1, 0.15);
      rot(r.torso, -0.14 + Math.sin(t * 1.3) * 0.015, 0, 0, w);
      rot(r.armL, 0.55, 0, 0.32, w);
      rot(r.armR, 0.55, 0, -0.32, w);
      fore(0, 0);
      fore(1, 0);
      rot(r.head, 0.05, Math.sin(t * 0.35) * 0.5, 0, w);
      break;
    }
    case "sleep": {
      // tidur telentang di alas tidur
      root.rotation.order = "YXZ";
      root.rotation.x = lerp(root.rotation.x, -PI / 2, w);
      root.position.y += 0.16 * w;
      root.position.y += 0.0;
      rot(r.legL, 0, 0, 0.06, w);
      rot(r.legR, 0, 0, -0.06, w);
      shin(0, 0.1);
      shin(1, 0);
      rot(r.armL, -0.15, 0, 0.18, w);
      rot(r.armR, -0.4, 0, -0.5, w);
      fore(0, -0.3);
      fore(1, -1.6);
      rot(r.head, -0.15, 0.35, 0, w);
      rot(r.torso, Math.sin(t * 1.4) * 0.01, 0, 0, w);
      break;
    }
    case "kneel": {
      // ditahan penjaga: berlutut, tangan di belakang
      lower(j ? 0.42 : 0.2);
      rot(r.legL, j ? -0.2 : 0.2, 0, 0.1, w);
      rot(r.legR, j ? -1.4 : -0.9, 0, -0.1, w);
      shin(0, 1.6);
      shin(1, 1.45);
      rot(r.armL, 0.5, 0, -0.2, w);
      rot(r.armR, 0.5, 0, 0.2, w);
      rot(r.torso, 0.25, 0, 0, w);
      rot(r.head, 0.35, 0, 0, w);
      break;
    }
    case "bound": {
      // terikat rantai: lengan terkunci rapat ke badan, meronta pelan, sedikit terangkat
      root.position.y += 0.18 * w;
      const s = Math.sin(t * 9) * 0.05;
      rot(r.armL, 0.02, 0, 0.04 + s, w);
      rot(r.armR, 0.02, 0, -0.04 - s, w);
      fore(0, -0.15);
      fore(1, -0.15);
      rot(r.legL, 0, 0, 0.02, w);
      rot(r.legR, 0, 0, -0.02, w);
      rot(r.torso, Math.sin(t * 7) * 0.05, Math.sin(t * 5) * 0.06, 0, w);
      rot(r.head, -0.25 + s, 0, 0, w);
      break;
    }
    case "walkcarry":
    default: {
      if (carry === "rod") {
        rot(r.armR, -0.35, 0, -0.1, w);
        fore(1, -1.1);
      } else if (carry === "fish") {
        rot(r.armL, -0.05, 0, 0.18, w);
        fore(0, 0);
      }
    }
  }
  if (w < 0.05) return;
  root.updateMatrixWorld(true);
  const hR = hand(st, root, 1, _h),
    hL = hand(st, root, 0, _h2);
  const show = (o: THREE.Object3D, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    o.visible = true;
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
  };
  if ((cur === "carry" && carry !== "sheaf") || (cur === "drop" && k < 0.75))
    show(P.crate, (hR.x + hL.x) / 2, Math.max(hR.y, hL.y) + 0.14, (hR.z + hL.z) / 2);
  if (cur === "drop" && k >= 0.75) show(P.crate, 0, 0.18, 0.7);
  if (carry === "sheaf" && cur !== "harvest") show(P.sheaf, hR.x - 0.02, hR.y + 0.02, hR.z - 0.1, 0.25, 0.2, 0);
  if (cur === "tray" || cur === "serve") show(P.tray, (hR.x + hL.x) / 2, Math.max(hR.y, hL.y) + 0.05, (hR.z + hL.z) / 2 + 0.06);
  if (cur === "harvest") {
    show(P.sickle, hR.x, hR.y, hR.z, -0.8 + Math.sin(t * 7.5) * 0.5, 0, PI / 2);
    P.stalks.visible = true;
    P.stalks.position.set(0.05, 0, 0.75);
    P.stalks.scale.set(1, Math.max(0.15, 1 - k * 0.85), 1);
  } else if (carry === "sickle") show(P.sickle, hR.x, hR.y, hR.z, -0.2, 0, PI / 2);
  if (cur === "fish") {
    const tug = k > 0.72 ? Math.min(1, (k - 0.72) / 0.28) : 0;
    const pitch = 0.95 - tug * 0.4; // sudut dari vertikal ke depan
    show(P.rod, hR.x, hR.y, hR.z, pitch, 0, 0);
    const L = 2.6;
    const tx = hR.x,
      ty = hR.y + Math.cos(pitch) * L,
      tz = hR.z + Math.sin(pitch) * L;
    const bobY = -0.35 + Math.sin(t * 2.4) * 0.03 - (k > 0.6 && k < 0.72 ? Math.abs(Math.sin(t * 18)) * 0.06 : 0);
    const bx = tx,
      bz = tz + 1.1,
      by = tug > 0.5 ? ty - 0.6 : bobY;
    const pa = P.line.geometry.getAttribute("position") as THREE.BufferAttribute;
    pa.setXYZ(0, tx, ty, tz);
    pa.setXYZ(1, bx, by, bz);
    pa.needsUpdate = true;
    P.line.visible = true;
    if (tug > 0.5) show(P.fish, bx, by - 0.15, bz, PI / 2 - 0.3, 0, Math.sin(t * 20) * 0.4);
    else show(P.bob, bx, by, bz);
  } else if (carry === "rod") {
    show(P.rod, hR.x, hR.y, hR.z, -0.55, 0, 0.2);
  }
  if (carry === "fish" && cur !== "fish") show(P.basket, hL.x, hL.y, hL.z);
}