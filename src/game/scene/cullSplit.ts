import * as THREE from "three";

/**
 * REVISI PERFORMA (audit WebGL Uruk): mesh gabungan raksasa seluas kota (ratusan ribu segitiga dalam SATU mesh) dan
 * InstancedMesh ribuan instans (tanaman sawah, palem, semak) selalu digambar penuh walau sebagian besar di luar layar,
 * karena bola batasnya menutupi seluruh kota. Fungsi ini memotongnya menjadi PETAK ruang (grid) sehingga frustum
 * culling Three.js membuang petak yang tidak terlihat. Tampilan 100% identik: data verteks, material, shader,
 * transformasi dan matriks instans tidak diubah — hanya dikelompokkan ulang.
 *  - mesh biasa: atribut verteks DIBAGI (tidak disalin), tiap petak hanya punya indeks segitiganya sendiri.
 *  - InstancedMesh statis: instans dibagi per petak (geometri & material dipakai bersama).
 * Objek asli tetap ada sebagai wadah (geometri kosong → otomatis ter-cull), jadi kode lain yang menyalakan /
 * mematikan .visible atau mengganti properti material tetap berlaku.
 */
const EMPTY = new THREE.BufferGeometry();
EMPTY.boundingSphere = new THREE.Sphere(new THREE.Vector3(), -1);
EMPTY.boundingBox = new THREE.Box3();

export type SplitOpts = { cell?: number; icell?: number; minTris?: number; minSpan?: number; minInst?: number };

/** petak instans kecil (sawah, semak, palem) + jarak pandang maksimumnya → disembunyikan bila kamera jauh (LOD) */
export type LodCells = { mesh: THREE.Object3D; x: number; z: number; r: number; far2: number }[];

function copyFlags(src: THREE.Mesh, dst: THREE.Mesh) {
  dst.castShadow = src.castShadow;
  dst.receiveShadow = src.receiveShadow;
  dst.renderOrder = src.renderOrder;
  dst.layers.mask = src.layers.mask;
  dst.onBeforeRender = src.onBeforeRender;
  dst.onAfterRender = src.onAfterRender;
  dst.name = src.name ? src.name + "#cell" : "cell";
  dst.userData["cullCell"] = true;
}

function splitMesh(m: THREE.Mesh, cell: number): boolean {
  const g = m.geometry;
  const pos = g.attributes["position"] as THREE.BufferAttribute | undefined;
  if (!pos || Object.keys(g.morphAttributes).length || g.groups.length > 1) return false;
  const idx = g.index;
  const triN = (idx ? idx.count : pos.count) / 3;
  const vi = (k: number) => (idx ? idx.getX(k) : k);
  const cells = new Map<string, number[]>();
  for (let t = 0; t < triN; t++) {
    const a = vi(t * 3),
      b = vi(t * 3 + 1),
      c = vi(t * 3 + 2);
    const cx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3,
      cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
    const key = Math.floor(cx / cell) + "," + Math.floor(cz / cell);
    let L = cells.get(key);
    if (!L) cells.set(key, (L = []));
    L.push(a, b, c);
  }
  if (cells.size < 2) return false;
  const _v = new THREE.Vector3();
  for (const L of cells.values()) {
    const cg = new THREE.BufferGeometry();
    for (const [name, attr] of Object.entries(g.attributes)) cg.setAttribute(name, attr);
    const big = pos.count > 65535;
    cg.setIndex(new THREE.BufferAttribute(big ? new Uint32Array(L) : new Uint16Array(L), 1));
    const box = new THREE.Box3();
    for (const k of L) box.expandByPoint(_v.fromBufferAttribute(pos, k));
    cg.boundingBox = box;
    const sph = new THREE.Sphere();
    box.getBoundingSphere(sph);
    cg.boundingSphere = sph;
    const cm = new THREE.Mesh(cg, m.material);
    copyFlags(m, cm);
    m.add(cm);
  }
  m.geometry = EMPTY;
  m.frustumCulled = true;
  return true;
}

function splitInstanced(m: THREE.InstancedMesh, cell: number, lod: LodCells): boolean {
  const n = m.count;
  const cells = new Map<string, number[]>();
  const _m = new THREE.Matrix4(),
    _p = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    m.getMatrixAt(i, _m);
    _p.setFromMatrixPosition(_m);
    const key = Math.floor(_p.x / cell) + "," + Math.floor(_p.z / cell);
    let L = cells.get(key);
    if (!L) cells.set(key, (L = []));
    L.push(i);
  }
  if (cells.size < 2) return false;
  const col = new THREE.Color();
  for (const L of cells.values()) {
    const cm = new THREE.InstancedMesh(m.geometry, m.material, L.length);
    L.forEach((src, j) => {
      m.getMatrixAt(src, _m);
      cm.setMatrixAt(j, _m);
      if (m.instanceColor) {
        m.getColorAt(src, col);
        cm.setColorAt(j, col);
      }
    });
    cm.instanceMatrix.needsUpdate = true;
    if (cm.instanceColor) cm.instanceColor.needsUpdate = true;
    cm.computeBoundingSphere();
    cm.computeBoundingBox();
    cm.frustumCulled = true;
    copyFlags(m, cm);
    m.add(cm);
    const bs = cm.boundingSphere!;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const gb = m.geometry.boundingBox!;
    const size = Math.max(gb.max.x - gb.min.x, gb.max.y - gb.min.y, gb.max.z - gb.min.z);
    // objek ±1 m lenyap setelah ±210 m (sudah < 2 piksel di layar HP), objek 3 m setelah ±330 m
    const far = 150 + 60 * size + bs.radius;
    lod.push({ mesh: cm, x: bs.center.x, z: bs.center.z, r: bs.radius, far2: far * far });
  }
  m.geometry = EMPTY;
  m.count = 0;
  m.frustumCulled = true;
  return true;
}

/** potong mesh statis besar di bawah `root` (dalam ruang lokal masing-masing mesh). Return jumlah mesh yang dipotong. */
export function splitForCulling(root: THREE.Object3D, o: SplitOpts = {}, lod: LodCells = []): number {
  const cell = o.cell ?? 240,
    icell = o.icell ?? 110,
    minTris = o.minTris ?? 20000,
    minSpan = o.minSpan ?? 220,
    minInst = o.minInst ?? 120;
  const todo: THREE.Mesh[] = [];
  root.traverse((ob) => {
    const m = ob as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh || m.geometry === EMPTY) return;
    if (Array.isArray(m.material) || m.userData["cullCell"]) return;
    todo.push(m);
  });
  let k = 0;
  for (const m of todo) {
    const im = m as THREE.InstancedMesh;
    if (im.isInstancedMesh) {
      // hanya instans STATIS (DynamicDrawUsage = diperbarui per frame → dilewati)
      if (im.count < minInst || im.instanceMatrix.usage === THREE.DynamicDrawUsage) continue;
      const tris = ((m.geometry.index ? m.geometry.index.count : m.geometry.attributes["position"]!.count) / 3) * im.count;
      if (tris < minTris) continue;
      if (splitInstanced(im, icell, lod)) k++;
      continue;
    }
    const g = m.geometry;
    const pos = g.attributes["position"];
    if (!pos) continue;
    const tris = (g.index ? g.index.count : pos.count) / 3;
    if (tris < minTris) continue;
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox!;
    if (Math.max(b.max.x - b.min.x, b.max.z - b.min.z) < minSpan) continue;
    if (splitMesh(m, cell)) k++;
  }
  return k;
}

/** LOD jarak untuk petak instans (koordinat dunia; mesh kota tidak bertransformasi). Panggil tiap frame dengan posisi kamera. */
export function updateLodCells(lod: LodCells, cx: number, cz: number) {
  for (const c of lod) {
    const dx = c.x - cx,
      dz = c.z - cz;
    c.mesh.visible = dx * dx + dz * dz < c.far2;
  }
}