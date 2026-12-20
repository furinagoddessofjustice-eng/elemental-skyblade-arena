// Source path: src/game/scene/urukCity.ts

// REVISI JELAJAH URUK HD v2 (rombak total, mengikuti 2 gambar referensi):
//  - TEMBOK KOTA bundar diperbesar (r 230, tebal 8 m, tinggi 19 m) bergerigi & bertingkat, 52 menara persegi beratap
//    panggung + obor anglo, gerbang samping di barat-laut & timur-laut.
//  - GERBANG ISHTAR megah berglasir biru lazuardi dengan lengkung bertingkat, menara kembar, rosette emas-putih,
//    deretan relief banteng & naga mušḫuššu emas, plus ambang pintu emas.
//  - ISTANA-ZIGGURAT AGUNG 3 tingkat di tengah kota: warna bata lumpur hangat bertekstur, pilaster Sumeria di tiap sisi,
//    tangga agung lurus yang membentang dari pelataran langsung ke puncak, dua tangga samping menyilang di tingkat 1,
//    dua paviliun biru di teras bawah, dan mahkota kuil keemasan di puncaknya.
//  - AIR MENGELILINGI ISTANA: parit bujur sangkar dengan 3 jembatan berpagar lazuardi di kiri, kanan, belakang; di depan
//    dua kolam cermin panjang mengapit kaki tangga agung.
//  - DUA TAMAN GANTUNG bertingkat dengan semak rimbun & sulur menjuntai di kiri-kanan pelataran depan; KUIL PUTIH ANU
//    di pelataran belakang.
//  - JALAN PROSESI & PASAR: jalan batu lebar berbingkai batu kapur & pita lazuardi dari Gerbang Ishtar ke istana,
//    kios-kios pasar beratap kain bergaris, guci & keranjang gandum, deretan patung singa berglasir biru & panji emas.
//  - RATUSAN RUMAH BATA LUMPUR melengkung rapi mengikuti lingkar kota, dinding bertekstur bata, parapet bergerigi,
//    balok kayu cedar menonjol di bawah atap, tangga luar, tenda atap kain, guci tembikar, dan jendela tinggi menyala.
//  - SAWAH BERPETAK-PETAK di luar tembok: pematang melingkar & radial, petak gandum emas, jelai hijau, sayur,
//    dan petak sawah berair yang memantulkan langit seperti di foto.
// REVISI URUK HD v3 (foto Uruk malam + prompt "Upgrade and expand"): tanah bertekstur (batu bulat jalan, lempeng batu
//    kapur pelataran, pasir bergelombang ber-normal map), aula singgasana monumental berdepan terbuka, 9 jembatan
//    lengkung, kurma bergoyang, papirus/teratai/semak berbunga, buih tepi air, dermaga & perahu alang-alang, kolam suci
//    berpancuran singa emas, detail rumah (pintu cedar, kisi, lentera, guci, karpet, sulur), gandum bergoyang & talang air.
//    Detail baru ada di urukDetail.ts & urukTextures.ts.
import * as THREE from "three";
import { cone, cyl, glowSprite, sph, type V3 } from "./builders";
import { addFire, merge, palm, put, rng, triGeo } from "./oasisKit";
import * as W from "../urukWorld";
import { createUrukLife, type UrukLife } from "./urukLife";
import {
  buildBridges,
  buildCityDetail,
  buildThroneHall,
  houseDetail,
  stallDetail,
  SWAY,
  SwayPalms,
} from "./urukDetail";
import { cobbleTexture, sandNormal, sandTexture, slabTexture } from "./urukTextures";

const PI = Math.PI,
  TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const { CY, CITY_ROT, toWorld } = W;
/** posisi dunia dari koordinat lokal kota */
const P = (f: number, s: number, y: number): V3 => {
  const [x, z] = toWorld(f, s);
  return [x, y, z];
};
/** rotasi Y agar sumbu Z kotak mengarah ke sudut lokal θ (0 = depan kota) */
const yawL = (th: number) => CITY_ROT - th;
const ROT: V3 = [0, CITY_ROT, 0];

export interface UrukCity {
  update(t: number, dt: number, cam: THREE.Vector3 | null): void;
}

export function buildUrukCity(
  group0: THREE.Group,
  anim: ((t: number) => void)[],
  detail: number,
  waterMat: (rad: number) => THREE.Material,
  /** REVISI URUK HD v5: material & warna pasir gurun arena → pasir di luar tembok SAMA PERSIS dengan gurun Arena Enkidu */
  desert?: {
    mat: THREE.Material;
    colors: (x: number, z: number, n: THREE.Vector3, outN: THREE.Color, outD: THREE.Color) => void;
  },
): UrukCity {
  const group = new THREE.Group();
  group.name = "uruk-city";
  group0.add(group);
  const L: THREE.BufferGeometry[] = [];
  const r = rng(40417);
  const LY = W.urukLayout();
  /** REVISI URUK HD v3: semua kurma kota dikumpulkan terpisah → pelepah bergoyang (shader angin) */
  const swayP = new SwayPalms();

  // ---- jendela & celah menyala (MeshBasic → diredupkan siang hari oleh oasisArena)
  const winP: number[] = [],
    winC: number[] = [];
  const WC = [new THREE.Color(0xffb35a), new THREE.Color(0xffd27a), new THREE.Color(0xff9a40)];
  const win = (
    f: number,
    s: number,
    y: number,
    w: number,
    h: number,
    nf: number,
    ns: number,
    c = WC[Math.floor(r() * 3)]!,
  ) => {
    const tf = -ns,
      ts = nf,
      of = f + nf * 0.06,
      os = s + ns * 0.06;
    const A = P(of - tf * w * 0.5, os - ts * w * 0.5, y),
      B = P(of + tf * w * 0.5, os + ts * w * 0.5, y),
      C = P(of + tf * w * 0.5, os + ts * w * 0.5, y + h),
      D = P(of - tf * w * 0.5, os - ts * w * 0.5, y + h);
    winP.push(...A, ...B, ...C, ...A, ...C, ...D);
    for (let k = 0; k < 6; k++) winC.push(c.r, c.g, c.b);
  };
  /** kotak sejajar sumbu kota: lebar ws (arah s), tinggi h, dalam df (arah f), alas di y0 */
  const box = (f: number, s: number, y0: number, ws: number, h: number, df: number, col: number) =>
    put(L, new THREE.BoxGeometry(ws, h, df), col, P(f, s, y0 + h / 2), ROT);
  /** kotak miring: diputar sebesar yaw di bidang lokal */
  const ybox = (
    f: number,
    s: number,
    y0: number,
    ws: number,
    h: number,
    df: number,
    yaw: number,
    col: number,
  ) => put(L, new THREE.BoxGeometry(ws, h, df), col, P(f, s, y0 + h / 2), [0, yawL(yaw), 0]);
  /** kotak radial: di sudut θ, jari-jari rr; tg = lebar tangensial, rd = tebal radial */
  const rbox = (
    th: number,
    rr: number,
    y0: number,
    tg: number,
    h: number,
    rd: number,
    col: number,
  ) =>
    put(
      L,
      new THREE.BoxGeometry(tg, h, rd),
      col,
      P(Math.cos(th) * rr, Math.sin(th) * rr, y0 + h / 2),
      [0, yawL(th), 0],
    );

  // ================================================================ TANAH KOTA & SAWAH (grid beresolusi adaptif)
  {
    // REVISI URUK HD v5: lempeng tanah kota hanya sampai tepi dataran (dulu r 445 menumpuk di atas bukit pasir → gerigi)
    const EXT = W.FLAT_R + 40,
      STEP = detail > 0.7 ? 2.8 : 3.8,
      N = Math.ceil((EXT * 2) / STEP);
    // REVISI URUK HD v3: 3 lapis bertekstur — 0 tanah/ladang (pasir bergelombang), 1 jalan (batu bulat), 2 pelataran (lempeng)
    let cat = 0,
      soilHit = false;
    const cEarth = new THREE.Color(0xb3824c),
      cStreet = new THREE.Color(0xcfa068),
      cPlaza = new THREE.Color(0xdda868),
      cTile = new THREE.Color(0x2856a8),
      cSoil = new THREE.Color(0x624c30),
      cDitch = new THREE.Color(0x2d4838),
      cGrass = new THREE.Color(0x526c32),
      cWheat = new THREE.Color(0xcda24c),
      cBarley = new THREE.Color(0x7c9444),
      cWater = new THREE.Color(0x284a56),
      cSand = new THREE.Color(0xc8985c),
      tmp = new THREE.Color();
    const kindCol = [cWheat, cBarley, cWater, cGrass, cSoil, cDitch, cSoil];
    const colorAt = (f: number, s: number) => {
      const rr = Math.hypot(f, s),
        th = Math.atan2(s, f);
      const n = Math.sin(f * 0.37 + s * 0.11) * 0.5 + Math.sin(s * 0.29 - f * 0.17) * 0.5;
      cat = 0;
      soilHit = false;
      if (rr < W.CANAL.r0) {
        cat = 2;
        if (Math.abs(rr - 76) < 0.9) return tmp.copy(cTile);
        if (Math.abs(f) < 50 && Math.abs(s) < 50)
          return tmp.copy(cPlaza).multiplyScalar(0.94 + n * 0.04);
        return tmp.copy(cPlaza).multiplyScalar(0.97 + n * 0.03);
      }
      if (rr < W.WALL_R + 3) {
        const st = W.inStreet(f, s, 0.4);
        cat = st ? 1 : 0;
        return tmp.copy(st ? cStreet : cEarth).multiplyScalar(0.93 + n * 0.06);
      }
      // di luar tembok: tanah pematang di bawah petak ladang/sawah (REVISI URUK HD v5: zona ladang mengikuti sungai)
      if (rr > W.FIELD.r0 - 3 && rr < W.FLAT_R - 6) {
        const fc = W.fieldCell(f, s);
        const kd = fc ? LY.kindMap[fc.b * 160 + fc.j] : undefined;
        if (kd !== undefined && kd < W.FIELD_KINDS) {
          soilHit = true;
          return tmp.copy(cSoil).multiplyScalar(1.05 + n * 0.04);
        }
        // parit keliling di kaki ladang & saluran radial → tanah lumpur (bukan pasir gurun)
        if (Math.abs(rr - (W.FIELD.r0 - 2.6)) < 2.2) {
          soilHit = true;
          return tmp.copy(cSoil).multiplyScalar(0.95);
        }
      }
      return tmp.copy(cEarth).lerp(cSand, Math.min(1, Math.max(0, (rr - W.FLAT_R + 40) / 70)));
    };
    // REVISI URUK HD v4 (AKAR MASALAH TANAH BERGERIGI & BERLUBANG): dulu tiap petak grid 2.8–3.8 m dipilih utuh ke SATU
    // lapis (pasir/jalan/pelataran) dan petak di atas air dibuang → tepi jalan, cincin ubin lazuardi & tepi kanal berbentuk
    // tangga zigzag, ada celah antara tanah & air. Kini SATU mesh kontinu ber-indeks: tiap titik membawa bobot campuran
    // 3 material (disampel 9 titik) yang dicampur halus per piksel di shader → transisi alami, tanpa lubang. Di bawah air
    // tanah hanya diturunkan (dasar kanal), jadi tepi air ditentukan bentuk mesh air yang presisi.
    const NV = N + 1,
      vPos = new Float32Array(NV * NV * 3),
      vCol = new Float32Array(NV * NV * 3),
      vW = new Float32Array(NV * NV * 3),
      vUv = new Float32Array(NV * NV * 2),
      keep = new Uint8Array(NV * NV),
      outer = new Uint8Array(NV * NV);
    const sub = [-0.33, 0, 0.33];
    for (let i = 0; i < NV; i++)
      for (let j = 0; j < NV; j++) {
        const f = -EXT + i * STEP,
          sv = -EXT + j * STEP,
          k = i * NV + j;
        if (Math.hypot(f, sv) > EXT + STEP * 1.5) continue;
        keep[k] = 1;
        let cr = 0,
          cg = 0,
          cb = 0;
        const w3 = [0, 0, 0];
        let soilN = 0;
        for (const a of sub)
          for (const bb of sub) {
            const c = colorAt(f + a * STEP, sv + bb * STEP);
            if (soilHit) soilN++;
            const k2 = cat === 0 ? 1.0 : 1.08;
            cr += c.r * k2;
            cg += c.g * k2;
            cb += c.b * k2;
            w3[cat]! += 1;
          }
        const wet = W.cityWater(f, sv);
        const [x, , z] = P(f, sv, 0);
        // REVISI URUK HD v4 (AKAR MASALAH SUNGAI TAK TERLIHAT & KARAKTER TENGGELAM): lempeng tanah kota (r 445) dulu rata
        // di CY → menutupi SUNGAI CINCIN (air y −0.55) dan tidak cocok dengan lantai jelajah. Kini tinggi tanah = fungsi
        // yang sama dengan tabrakan (W.urukSurfaceY): lembah tebing ke sungai, tepi lempeng melandai menyatu ke gurun.
        const y = wet ? CY - 0.9 : W.urukSurfaceY(x, z) + 0.05;
        const rd = W.riverDist(x, z);
        if (rd < W.RIVER_HALF_W + 8) {
          // tebing basah: tanah lembap → lumpur gelap ke arah air
          const bank = Math.min(1, Math.max(0, (CY + 0.05 - y) / 1.6));
          cr = cr * (1 - bank) + bank * 9 * 0.36;
          cg = cg * (1 - bank) + bank * 9 * 0.34;
          cb = cb * (1 - bank) + bank * 9 * 0.22;
        }
        vPos.set([x, y, z], k * 3);
        vCol.set([cr / 9, cg / 9, cb / 9], k * 3);
        vW.set([w3[0]! / 9, w3[1]! / 9, w3[2]! / 9], k * 3);
        vUv.set([x, z], k * 2);
        // pasir gurun terbuka di luar tembok (bukan ladang/parit/jalan/air kota) → digambar dengan material gurun arena
        if (Math.hypot(f, sv) > W.WALL_R + 9 && soilN === 0 && w3[1] === 0 && w3[2] === 0 && !wet) outer[k] = 1;
      }
    const idx: number[] = [],
      oIdx: number[] = [];
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const a = i * NV + j,
          b2 = a + NV;
        if (!keep[a] || !keep[a + 1] || !keep[b2] || !keep[b2 + 1]) continue;
        const o = desert && outer[a] && outer[a + 1] && outer[b2] && outer[b2 + 1];
        (o ? oIdx : idx).push(a, b2 + 1, b2, a, a + 1, b2 + 1);
      }
    // REVISI URUK HD v5 (PASIR BEDA DENGAN GURUN ARENA ENKIDU): pasir luar tembok kini memakai material & warna gurun
    // arena yang sama persis (warna siang/malam dipanggang, detail pasir & riak angin) → tidak ada lagi sambungan warna.
    if (desert && oIdx.length) {
      const dn = new Float32Array(NV * NV * 3),
        dd = new Float32Array(NV * NV * 3);
      const nv = new THREE.Vector3(),
        cN = new THREE.Color(),
        cD = new THREE.Color();
      for (let k = 0; k < NV * NV; k++) {
        if (!outer[k]) continue;
        const x = vPos[k * 3]!,
          z = vPos[k * 3 + 2]!,
          e = 0.8;
        nv.set(
          W.urukSurfaceY(x - e, z) - W.urukSurfaceY(x + e, z),
          2 * e,
          W.urukSurfaceY(x, z - e) - W.urukSurfaceY(x, z + e),
        ).normalize();
        desert.colors(x, z, nv, cN, cD);
        dn.set([cN.r, cN.g, cN.b], k * 3);
        dd.set([cD.r, cD.g, cD.b], k * 3);
      }
      const og = new THREE.BufferGeometry();
      og.setAttribute("position", new THREE.BufferAttribute(vPos, 3));
      og.setAttribute("color", new THREE.BufferAttribute(dn, 3));
      og.setAttribute("colorDay", new THREE.BufferAttribute(dd, 3));
      og.setIndex(oIdx);
      const om = new THREE.Mesh(og, desert.mat);
      om.name = "uruk-desert";
      group.add(om);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(vPos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(vCol, 3));
    g.setAttribute("aW", new THREE.BufferAttribute(vW, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(vUv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const nrm = sandNormal();
    const mat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      map: sandTexture() ?? null,
    });
    const tC = cobbleTexture(),
      tP = slabTexture();
    if (nrm) {
      mat.normalMap = nrm;
      mat.normalScale.set(0.5, 0.5);
    }
    mat.onBeforeCompile = (sh) => {
      sh.uniforms["tStreet"] = { value: tC };
      sh.uniforms["tPlaza"] = { value: tP };
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec3 aW; varying vec3 vGW; varying vec2 vGUv;")
        .replace("#include <uv_vertex>", "#include <uv_vertex>\nvGW = aW; vGUv = uv;");
      sh.fragmentShader = sh.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform sampler2D tStreet; uniform sampler2D tPlaza; varying vec3 vGW; varying vec2 vGUv;",
        )
        .replace(
          "#include <map_fragment>",
          `vec3 gw = vGW / max(1e-4, vGW.x + vGW.y + vGW.z);
          vec4 gS = ${mat.map ? "texture2D(map, vGUv / 9.0)" : "vec4(0.9)"};
          vec4 gC = ${tC ? "texture2D(tStreet, vGUv / 4.2)" : "vec4(0.9)"};
          vec4 gP = ${tP ? "texture2D(tPlaza, vGUv / 7.5)" : "vec4(0.9)"};
          diffuseColor *= gS * gw.x + gC * gw.y + gP * gw.z;`,
        );
    };
    if (nrm) {
      // UV dunia (1 unit = 1 m) → ulang peta normal tiap 9 m, sama dengan peta pasir
      nrm.repeat.set(1 / 9, 1 / 9);
    }
    const ground = new THREE.Mesh(g, mat);
    ground.name = "uruk-ground";
    group.add(ground);
    // cincin ubin lazuardi alun-alun: geometri cincin presisi (dulu ikut grid → zigzag biru)
    {
      const rg = new THREE.RingGeometry(75.1, 76.9, 256, 1);
      const rm = new THREE.Mesh(
        rg,
        new THREE.MeshLambertMaterial({
          color: 0x2856a8,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
      );
      rm.rotation.x = -PI / 2;
      rm.position.set(W.CX, CY + 0.07, W.CZ);
      group.add(rm);
      const rg2 = new THREE.RingGeometry(74.7, 75.1, 256, 1),
        rg3 = new THREE.RingGeometry(76.9, 77.3, 256, 1);
      for (const q of [rg2, rg3]) {
        const e = new THREE.Mesh(
          q,
          new THREE.MeshLambertMaterial({ color: 0xe0b048, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
        );
        e.rotation.x = -PI / 2;
        e.position.set(W.CX, CY + 0.07, W.CZ);
        group.add(e);
      }
    }
    // PETAK LADANG GEOMETRIS: tiap petak = lembar kutub presisi (pematang tanah 1.8 m di antaranya = tanah dasar)
    {
      const FP: number[] = [],
        FC: number[] = [];
      const fc = new THREE.Color();
      for (const p of LY.parcels) {
        // REVISI URUK HD v5: pematang tipis 0.9 m (dulu 1.8 m) & lebih lebar di garis saluran irigasi (tiap 6 petak)
        const rm = (p.r0 + p.r1) / 2,
          a0 = p.a0 + (p.j % 6 === 0 ? 1.7 : 0.45) / rm,
          a1 = p.a1 - ((p.j + 1) % 6 === 0 ? 0.45 : 0.45) / rm;
        const rAt = (aa: number, v: number) => {
          const [q0, q1] = W.fieldBand(p.b, aa);
          return q0 + 0.45 + (q1 - q0 - 0.9) * v;
        };
        const nA = Math.max(2, Math.ceil(((a1 - a0) * rm) / 3.5)),
          nR = 3;
        const base = kindCol[p.kind] ?? cSoil;
        const vary = 0.93 + ((p.b * 31 + p.j * 17) % 9) * 0.012;
        for (let u = 0; u < nA; u++)
          for (let v = 0; v < nR; v++) {
            const A0 = a0 + ((a1 - a0) * u) / nA,
              A1 = a0 + ((a1 - a0) * (u + 1)) / nA;
            const q = [
              [A0, v / nR],
              [A0, (v + 1) / nR],
              [A1, (v + 1) / nR],
              [A1, v / nR],
            ].map(([aa, vv]) => {
              const rr = rAt(aa!, vv!);
              return P(Math.cos(aa!) * rr, Math.sin(aa!) * rr, CY + 0.12);
            });
            FP.push(...q[0]!, ...q[2]!, ...q[1]!, ...q[0]!, ...q[3]!, ...q[2]!);
            // alur tanam: baris bergantian sedikit lebih gelap (pola teratur)
            const stripe = p.kind === 2 ? 1 : (u + v) % 2 ? 0.94 : 1.03;
            fc.copy(base).multiplyScalar(vary * stripe);
            for (let k = 0; k < 6; k++) FC.push(fc.r, fc.g, fc.b);
          }
      }
      if (FP.length) {
        const fg = triGeo(FP, FC);
        const uv = new Float32Array((FP.length / 3) * 2);
        for (let i = 0; i < FP.length / 3; i++) {
          uv[i * 2] = FP[i * 3]! / 6;
          uv[i * 2 + 1] = FP[i * 3 + 2]! / 6;
        }
        fg.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
        group.add(
          new THREE.Mesh(
            fg,
            new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: sandTexture() ?? null }),
          ),
        );
      }
    }
  }

  // ================================================================ TEMBOK KOTA bermenara & bergerigi (r 230)
  const inGate = (th: number, pad: number) =>
    W.GATES.some((g) => Math.abs(((th - g.a + PI * 3) % TAU) - PI) * W.WALL_R < g.w + pad);
  {
    const NS = 190,
      segL = (TAU * W.WALL_R) / NS;
    for (let i = 0; i < NS; i++) {
      const th = (i / NS) * TAU;
      if (inGate(th, segL * 0.55)) continue;
      rbox(
        th,
        W.WALL_R,
        CY - 0.5,
        segL + 0.25,
        W.WALL_H + 0.5,
        W.WALL_T,
        i % 2 ? 0xb68e60 : 0xaf885c,
      );
      rbox(th, W.WALL_R + W.WALL_T / 2 + 1.2, CY - 0.5, segL + 0.3, 2.4, 2.4, 0x8a6844); // alas miring di luar
      rbox(th, W.WALL_R + 0.4, CY + W.WALL_H - 3.4, segL + 0.3, 0.7, W.WALL_T + 0.4, 0x926e48); // pita bata gelap
      // gerigi bertingkat Babilonia di tepi luar
      for (let k = 0; k < 3; k++) {
        const a2 = th + ((k - 1) / 3) * (segL / W.WALL_R);
        rbox(a2, W.WALL_R + W.WALL_T / 2 - 0.5, CY + W.WALL_H, 1.35, 1.8, 1.0, 0xba9266);
      }
      // pagar pembatas rendah di tepi dalam (jalur patroli)
      rbox(th, W.WALL_R - W.WALL_T / 2 + 0.4, CY + W.WALL_H, segL, 0.9, 0.6, 0xa47e54);
    }
    // menara tembok: 52 menara persegi beratap panggung + obor anglo
    let torch = 0;
    for (const th of W.WALL_TOWERS) {
      const rr = W.WALL_R + 1.6,
        H = W.WALL_H + 6.5;
      rbox(th, rr, CY - 0.5, 9.4, H + 0.5, 11, 0xb08758);
      rbox(th, rr, CY + H - 2.4, 9.8, 0.8, 11.4, 0x2456b8); // pita lazuardi
      rbox(th, rr, CY + H - 1.4, 10.0, 0.3, 11.6, 0xe0b048); // lis emas
      // 4 gerigi sudut & 4 gerigi tengah
      for (const dt of [-1, 0, 1])
        for (const dr of [-1, 1]) {
          const a2 = th + (dt * 3.6) / rr;
          rbox(a2, rr + dr * 4.6, CY + H, 1.5, 2.0, 1.3, 0xb89064);
        }
      for (const dt of [-1, 1]) rbox(th + (dt * 4.6) / rr, rr, CY + H, 1.3, 2.0, 1.5, 0xb89064);
      // celah panah menyala
      const [ff, ss] = [Math.cos(th) * (rr + 5.55), Math.sin(th) * (rr + 5.55)];
      win(ff, ss, CY + H - 6.5, 0.55, 1.8, Math.cos(th), Math.sin(th), WC[0]);
      if (torch++ % 3 === 0) {
        const [x, y, z] = P(Math.cos(th) * (rr + 6.0), Math.sin(th) * (rr + 6.0), CY + H - 3.2);
        put(L, cyl(0.45, 0.22, 0.55, 8), 0xe0b048, [x, y, z]);
        addFire(group, anim, x, y + 0.3, z, 1.8, false);
      }
    }
  }

  // ================================================================ GERBANG ISHTAR (depan) & gerbang belakang
  {
    const G = W.GATES[0]!,
      F0 = W.WALL_R,
      LAP = 0x1d4aa8,
      LAP2 = 0x163a8a,
      GLD = 0xe8bc58,
      WHT = 0xf2e8d0;
    for (const sd of [-1, 1]) {
      const sc = sd * (G.w + 6);
      box(F0, sc, CY - 0.5, 13.5, 29, 14, LAP);
      box(F0, sc, CY - 0.5, 14.2, 1.8, 14.6, 0x8a6c48); // alas batu
      for (const hy of [5.6, 11.4, 17.2, 23]) box(F0, sc, CY + hy, 13.8, 0.5, 14.3, GLD);
      // relief banteng emas & naga mušḫuššu putih-emas
      for (const face of [1, -1])
        for (let row = 0; row < 3; row++)
          for (let k = 0; k < 3; k++) {
            const sOff = sc + (k - 1) * 3.8,
              y = CY + 7.5 + row * 5.8,
              f = F0 + face * 7.08;
            const c = row % 2 ? WHT : GLD;
            put(L, new THREE.BoxGeometry(2.5, 1.2, 0.18), c, P(f, sOff, y), ROT); // badan
            put(L, new THREE.BoxGeometry(0.55, 0.75, 0.18), c, P(f, sOff + 1.4, y + 0.6), ROT); // kepala
            for (const lg of [-0.85, 0.85])
              put(L, new THREE.BoxGeometry(0.24, 0.8, 0.18), c, P(f, sOff + lg, y - 0.9), ROT);
            if (row % 2 === 0)
              put(L, new THREE.BoxGeometry(0.16, 0.55, 0.18), c, P(f, sOff + 1.7, y + 1.15), [
                0,
                CITY_ROT,
                0.5,
              ]);
            else
              put(L, new THREE.BoxGeometry(1.0, 0.2, 0.18), c, P(f, sOff - 1.6, y + 0.4), [
                0,
                CITY_ROT,
                0.6,
              ]);
          }
      // gerigi bertingkat Babilonia
      for (let k = 0; k < 6; k++) {
        const s2 = sc + (k - 2.5) * 2.3;
        for (const ff of [F0 + 6.2, F0 - 6.2]) {
          box(ff, s2, CY + 28.5, 1.5, 1.3, 1.3, WHT);
          box(ff, s2, CY + 29.8, 0.85, 0.85, 0.85, WHT);
        }
      }
      // obor besar gerbang
      const [x, y, z] = P(F0 + 8.2, sd * (G.w + 1.4), CY + 7.2);
      put(L, new THREE.BoxGeometry(0.7, 0.7, 0.7), 0x5a4024, [x, y - 0.7, z], ROT);
      put(L, cyl(0.7, 0.35, 0.6, 10), GLD, [x, y, z]);
      addFire(group, anim, x, y + 0.35, z, 2.6);
    }
    // lengkung gerbang & ambang atas
    box(F0, 0, CY + 17, G.w * 2 + 0.2, 12, 13, LAP2);
    for (const hy of [17.2, 23]) box(F0, 0, CY + hy, G.w * 2 + 0.5, 0.5, 13.4, GLD);
    for (const ff of [F0 + 6.4, F0 - 6.4]) {
      put(L, new THREE.TorusGeometry(G.w, 0.65, 6, 28, PI), GLD, P(ff, 0, CY + 10.2), ROT);
      for (const sd of [-1, 1]) box(ff, sd * G.w, CY, 1.0, 10.2, 1.0, GLD);
      for (let k = -4; k <= 4; k++)
        put(
          L,
          new THREE.BoxGeometry(0.9, 0.9, 0.18),
          k % 2 ? WHT : GLD,
          P(ff + Math.sign(ff - F0) * 0.1, k * 1.7, CY + 20.2),
          [0, CITY_ROT, PI / 4],
        );
    }
    // gerbang belakang
    for (const g of W.GATES) {
      if (g.main) continue;
      const ca = Math.cos(g.a),
        sa = Math.sin(g.a);
      for (const sd of [-1, 1]) {
        const off = g.w + 4,
          fc = ca * W.WALL_R - sa * off * sd,
          sc = sa * W.WALL_R + ca * off * sd;
        put(L, new THREE.BoxGeometry(10, 24, 10), 0xb08758, P(fc, sc, CY + 11.5), [
          0,
          yawL(g.a),
          0,
        ]);
        put(L, new THREE.BoxGeometry(10.5, 0.9, 10.5), 0x2456b8, P(fc, sc, CY + 19.5), [
          0,
          yawL(g.a),
          0,
        ]);
      }
      rbox(g.a, W.WALL_R, CY + 13, g.w * 2 + 1, 7, 9, 0xa88058);
      rbox(g.a, W.WALL_R + 4.55, CY + 14.2, g.w * 2 - 1, 1.1, 0.2, 0x2456b8);
    }
  }

  // ================================================================ AIR KOTA: KANAL, PARIT ISTANA, KOLAM CERMIN
  {
    const pos: number[] = [];
    // kanal melingkar
    const ring = new THREE.RingGeometry(W.CANAL.r0, W.CANAL.r1, 192, 1);
    const rp = ring.getAttribute("position") as THREE.BufferAttribute;
    const idx = ring.getIndex()!;
    for (let i = 0; i < idx.count; i++) {
      const k = idx.getX(i);
      pos.push(rp.getX(k), rp.getY(k), 0);
    }
    ring.dispose();
    // kanal cabang
    for (const a of W.CANAL.spokes) {
      const c = Math.cos(a),
        sn = Math.sin(a),
        w = W.CANAL.spokeW;
      const q = (rr: number, lat: number): [number, number, number] => [
        c * rr - sn * lat,
        sn * rr + c * lat,
        0,
      ];
      const A = q(W.CANAL.r1 - 0.5, -w),
        B = q(W.CANAL.spokeTo, -w),
        C = q(W.CANAL.spokeTo, w),
        D = q(W.CANAL.r1 - 0.5, w);
      pos.push(...A, ...B, ...C, ...A, ...C, ...D);
    }
    // parit istana (4 sisi bujur sangkar, kecuali celah tangga depan)
    const M = W.MOAT;
    const qBox = (f0: number, f1: number, s0: number, s1: number) => {
      pos.push(f0, s0, 0, f1, s0, 0, f1, s1, 0, f0, s0, 0, f1, s1, 0, f0, s1, 0);
    };
    qBox(-M.o, -M.i, -M.o, M.o); // belakang
    qBox(-M.o, M.o, -M.o, -M.i); // kiri
    qBox(-M.o, M.o, M.i, M.o); // kanan
    qBox(M.i, M.o, -M.o, -W.ZIG.stair.w - 1.2); // depan kiri
    qBox(M.i, M.o, W.ZIG.stair.w + 1.2, M.o); // depan kanan
    // kolam cermin di kaki tangga agung
    for (const p of W.POOLS) qBox(p.f0, p.f1, p.s0, p.s1);

    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    // REVISI URUK HD v5 (KANAL, PARIT & KOLAM ISTANA TAK TERLIHAT): bidang air diputar rotation.x = +90° → sisi depan
    // segitiga menghadap ke BAWAH dan ter-cull dari kamera di atas. Material kini dua sisi → air kota benar-benar tampil.
    const wMat = waterMat(W.CANAL.r1 + 10);
    wMat.side = THREE.DoubleSide;
    const wm = new THREE.Mesh(g, wMat);
    const holder = new THREE.Group();
    holder.position.set(W.CX, CY + 0.18, W.CZ);
    holder.rotation.y = -Math.atan2(W.FZ, W.FX);
    wm.rotation.x = PI / 2;
    holder.add(wm);
    group.add(holder);
    // REVISI URUK HD v5: bingkai batu-lazuardi & PANCURAN emas di 4 kolam taman istana + kurma & semak di sekelilingnya
    for (const p of W.POOLS.slice(2)) {
      const cf = (p.f0 + p.f1) / 2,
        cs = (p.s0 + p.s1) / 2,
        wf = p.f1 - p.f0,
        ws = p.s1 - p.s0;
      for (const sd of [-1, 1]) {
        box(cf + sd * (wf / 2 + 0.5), cs, CY - 0.6, ws + 2, 0.85, 1.0, 0xd8c49c);
        box(cf, cs + sd * (ws / 2 + 0.5), CY - 0.6, 1.0, 0.85, wf, 0xd8c49c);
        box(cf + sd * (wf / 2 + 0.5), cs, CY + 0.25, ws + 2.1, 0.12, 1.1, 0x2456b8);
        box(cf, cs + sd * (ws / 2 + 0.5), CY + 0.25, 1.1, 0.12, wf + 0.1, 0x2456b8);
      }
      // pancuran: kolam bundar bertingkat + tiang emas + semburan air
      const [x, , z] = P(cf, cs, 0);
      put(L, cyl(3.2, 3.4, 0.9, 32), 0xd8c49c, [x, CY - 0.1, z]);
      put(L, cyl(2.8, 2.8, 0.1, 32), 0x3a7c8c, [x, CY + 0.36, z]);
      put(L, cyl(0.5, 0.7, 2.4, 16), 0xe0b048, [x, CY + 1.2, z]);
      put(L, cyl(1.5, 0.5, 0.4, 24), 0xe0b048, [x, CY + 2.5, z]);
      put(L, cyl(1.3, 1.3, 0.06, 24), 0x5aa8c0, [x, CY + 2.68, z]);
      put(L, cone(0.35, 1.6, 10), 0xbfe6f0, [x, CY + 3.5, z]);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * TAU + PI / 4,
          gx = x + Math.cos(a) * 1.25,
          gz = z + Math.sin(a) * 1.25;
        put(L, sph(0.28, 8, 6), 0xe8bc58, [gx, CY + 2.55, gz]);
        put(L, cone(0.12, 1.0, 6), 0xbfe6f0, [gx + Math.cos(a) * 0.5, CY + 2.2, gz + Math.sin(a) * 0.5], [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]);
      }
      // kurma di 4 sudut & semak berbunga di tepi
      for (const sf of [-1, 1])
        for (const ss of [-1, 1]) {
          const [px, , pz] = P(cf + sf * (wf / 2 + 2.6), cs + ss * (ws / 2 + 2.6), 0);
          swayP.add(px, CY - 0.2, pz, 7.5 + r() * 2, r, 0.85);
        }
      for (let k = 0; k < 10; k++) {
        const u = (k + 0.5) / 10 - 0.5;
        for (const sd of [-1, 1])
          put(L, sph(0.7, 7, 5), k % 3 ? 0x2f6a30 : 0x8a3a6a, P(cf + u * wf, cs + sd * (ws / 2 + 1.7), CY + 0.35), Z, [1.3, 0.7, 1.3]);
      }
    }

    // REVISI URUK HD v4: SALURAN IRIGASI berair (pengganti talang kayu): parit keliling di kaki ladang + 16 saluran
    // radial yang benar-benar tersambung ke sungai (berhenti tepat di tepi air), dilewati jalan → celah gorong batu
    {
      const DP: number[] = [];
      const ditchBlocked = (f: number, s2: number) => {
        const rr = Math.hypot(f, s2),
          th = Math.atan2(s2, f);
        if (f > 0 && Math.abs(s2) < 16) return true;
        for (const gt of W.GATES)
          if (!gt.main && Math.cos(th - gt.a) > 0 && Math.abs(rr * Math.sin(th - gt.a)) < gt.w + 5) return true;
        const [x, z] = toWorld(f, s2);
        return W.bridgeCorridor(x, z) > 0.05;
      };
      const quad = (pts: [number, number][]) => {
        const [A, B, C, D] = pts;
        DP.push(A![0], A![1], 0, B![0], B![1], 0, C![0], C![1], 0, A![0], A![1], 0, C![0], C![1], 0, D![0], D![1], 0);
      };
      const HW = 0.9,
        RD = W.FIELD.r0 - 2.6,
        RE = W.FLAT_R - 11;
      // parit keliling
      const NR = 360;
      for (let i = 0; i < NR; i++) {
        const a0 = (i / NR) * TAU,
          a1 = ((i + 1) / NR) * TAU,
          am = (a0 + a1) / 2;
        if (ditchBlocked(Math.cos(am) * RD, Math.sin(am) * RD)) continue;
        const c0 = Math.cos(a0),
          s0 = Math.sin(a0),
          c1 = Math.cos(a1),
          s1 = Math.sin(a1);
        quad([
          [c0 * (RD - HW), s0 * (RD - HW)],
          [c0 * (RD + HW), s0 * (RD + HW)],
          [c1 * (RD + HW), s1 * (RD + HW)],
          [c1 * (RD - HW), s1 * (RD - HW)],
        ]);
        // REVISI URUK HD v5: tanggul parit = tanah liat rendah (dulu balok coklat tinggi → tampak seperti rel kayu)
        if (i % 3 === 0) {
          rbox(am, RD - HW - 0.3, CY - 0.05, (TAU * RD) / NR * 3 + 0.05, 0.3, 0.6, 0x6e5434);
          rbox(am, RD + HW + 0.3, CY - 0.05, (TAU * RD) / NR * 3 + 0.05, 0.3, 0.6, 0x6e5434);
        }
      }
      // saluran radial ke sungai
      for (let k = 0; k < 16; k++) {
        // REVISI URUK HD v5: saluran tepat di garis pematang (tiap 6 petak) → tidak memotong petak
        const a = (k / 16) * TAU - PI + 0.6 / W.FIELD.r0,
          c = Math.cos(a),
          sn = Math.sin(a);
        let r0: number | null = null;
        const flush = (r1: number) => {
          if (r0 !== null && r1 - r0 > 1) {
            quad([
              [c * r0 + sn * HW, sn * r0 - c * HW],
              [c * r1 + sn * HW, sn * r1 - c * HW],
              [c * r1 - sn * HW, sn * r1 + c * HW],
              [c * r0 - sn * HW, sn * r0 + c * HW],
            ]);
            for (const sd of [-1, 1])
              for (let rq = r0 + 1.5; rq < r1 - 0.5; rq += 3)
                put(
                  L,
                  new THREE.BoxGeometry(0.55, 0.16, 3.0),
                  0x6e5434,
                  P(c * rq - sn * sd * (HW + 0.25), sn * rq + c * sd * (HW + 0.25), CY + 0.2),
                  [0, yawL(a), 0],
                );
          }
          r0 = null;
        };
        for (let rr = RD; rr < RE; rr += 1) {
          const f = c * rr,
            s2 = sn * rr;
          const [x, z] = toWorld(f, s2);
          const inRiver = W.riverDist(x, z) < W.RIVER_HALF_W + 7.5; // berhenti di bibir tebing → pintu air batu
          const ok = !inRiver && !ditchBlocked(f, s2);
          if (ok && r0 === null) r0 = rr;
          if (!ok) {
            // pintu air batu di bibir tebing sungai (ujung saluran tersambung ke sungai)
            if (inRiver && r0 !== null) {
              put(L, new THREE.BoxGeometry(HW * 2 + 1.6, 1.1, 1.2), 0x9c8058, P(c * rr, sn * rr, CY - 0.4), [0, yawL(a), 0]);
              put(L, new THREE.BoxGeometry(HW * 2 + 1.8, 0.25, 1.4), 0xc4a87e, P(c * rr, sn * rr, CY + 0.7), [0, yawL(a), 0]);
            }
            flush(rr);
          }
        }
        flush(RE);
      }
      if (DP.length) {
        const dg = new THREE.BufferGeometry();
        dg.setAttribute("position", new THREE.Float32BufferAttribute(DP, 3));
        const dMat = waterMat(W.FLAT_R + 40);
        dMat.side = THREE.DoubleSide;
        const dm = new THREE.Mesh(dg, dMat);
        const dh = new THREE.Group();
        dh.position.set(W.CX, CY + 0.17, W.CZ);
        dh.rotation.y = -Math.atan2(W.FZ, W.FX);
        dm.rotation.x = PI / 2;
        dh.add(dm);
        group.add(dh);
      }
    }

    // tebing kanal berpagar lazuardi
    for (const rr of [W.CANAL.r0, W.CANAL.r1]) {
      const NS = 140;
      for (let i = 0; i < NS; i++) {
        const th = (i / NS) * TAU;
        const bridge = W.RING_BRIDGES.some(
          (a) => Math.abs(((th - a + PI * 3) % TAU) - PI) * rr < W.CANAL.bridgeW + 0.5,
        );
        const spoke =
          rr === W.CANAL.r1 &&
          W.CANAL.spokes.some(
            (a) => Math.abs(((th - a + PI * 3) % TAU) - PI) * rr < W.CANAL.spokeW,
          );
        if (bridge || spoke) continue;
        rbox(
          th,
          rr + (rr === W.CANAL.r0 ? -0.35 : 0.35),
          CY - 0.4,
          (TAU * rr) / NS + 0.1,
          1.1,
          0.75,
          0xc4a87e,
        );
        if (i % 2 === 0)
          rbox(th, rr + (rr === W.CANAL.r0 ? -0.35 : 0.35), CY + 0.7, 0.55, 0.22, 0.85, 0x2456b8);
      }
    }
    // REVISI URUK HD v3: jembatan lengkung detail (6 jembatan kanal + 3 parit) → urukDetail.buildBridges
    buildBridges(group, anim);
  }

  // ================================================================ ISTANA-ZIGGURAT AGUNG
  {
    const Zg = W.ZIG,
      // REVISI URUK HD v4: satu warna bata untuk SEMUA tingkat (dulu tiap tingkat beda warna → puncak tampak lain)
      TC = [0xb08a5c, 0xb08a5c, 0xb08a5c];
    let prev = 0;
    Zg.tiers.forEach((t, i) => {
      const y0 = i ? CY + prev : CY - 0.5;
      box(0, 0, CY - 0.5, t.half * 2, t.top + 0.5, t.half * 2, TC[i]!);
      // pilaster bergerigi khas Sumeria di keempat sisi
      const n = Math.floor((t.half * 2) / 3.4);
      for (let k = 0; k <= n; k++) {
        const u = -t.half + (k * t.half * 2) / n;
        for (const sd of [-1, 1]) {
          if (!(sd > 0 && Math.abs(u) < Zg.stair.w + 1))
            box(sd * (t.half + 0.3), u, y0, 1.15, t.top - prev, 0.55, 0x936f48);
          box(u, sd * (t.half + 0.3), y0, 0.55, t.top - prev, 1.15, 0x936f48);
        }
      }
      box(
        0,
        0,
        CY + t.top - 1.8,
        t.half * 2 + 0.45,
        1.3,
        t.half * 2 + 0.45,
        0x2456b8, // pita lazuardi yang sama di semua tingkat
      );
      // REVISI URUK HD v4 (BUG LANTAI SINGGASANA): lis emas dulu berupa LEMPENG PENUH setebal 0.4 di atas tiap teras
      // → permukaannya 0.25 m di atas lantai tabrakan (CY + top) sehingga karakter tampak tenggelam & mozaik aula
      // tertutup emas polos. Kini lis hanya bingkai keliling di tepi teras; lantai berjalan tetap tepat di CY + top.
      {
        const H = t.half + 0.35,
          wB = 1.1,
          yL = CY + t.top - 0.15;
        box(H - wB / 2, 0, yL, H * 2, 0.4, wB, 0xe0b048);
        box(-H + wB / 2, 0, yL, H * 2, 0.4, wB, 0xe0b048);
        box(0, H - wB / 2, yL, wB, 0.4, H * 2 - wB * 2, 0xe0b048);
        box(0, -H + wB / 2, yL, wB, 0.4, H * 2 - wB * 2, 0xe0b048);
      }
      // tanaman & semak teras
      const nB = Math.round((12 + t.half) * Math.max(0.6, detail));
      for (let k = 0; k < nB; k++) {
        const side = k % 4,
          u = (r() - 0.5) * t.half * 1.8;
        const [f, s] =
          side === 0
            ? [t.half - 1.2, u]
            : side === 1
              ? [-t.half + 1.2, u]
              : side === 2
                ? [u, t.half - 1.2]
                : [u, -t.half + 1.2];
        if (side === 0 && Math.abs(u) < Zg.stair.w + 2) continue;
        if (i === 0 && side === 0 && Math.abs(u) > Zg.side.s1 - 2) continue;
        put(
          L,
          sph(1.1 + r() * 0.8, 7, 5),
          r() < 0.5 ? 0x2f6a30 : 0x447e36,
          P(f, s, CY + t.top + 0.7),
          Z,
          [1.4, 0.7, 1.4],
        );
        const [nf, ns] = side === 0 ? [1, 0] : side === 1 ? [-1, 0] : side === 2 ? [0, 1] : [0, -1];
        const vl = 2.5 + r() * 4;
        put(
          L,
          new THREE.BoxGeometry(0.5, vl, 0.5),
          0x2a5e2a,
          P(f + nf * 1.6, s + ns * 1.6, CY + t.top - vl / 2),
          ROT,
        );
      }
      prev = t.top;
    });

    // dua paviliun biru di sudut depan teras tingkat 1
    const T1 = Zg.tiers[0]!.top;
    for (const sd of [-1, 1]) {
      const pf = 37,
        ps = sd * 37;
      box(pf, ps, CY + T1, 10, 8, 10, 0x1d4aa8);
      box(pf, ps, CY + T1 + 8, 11, 0.7, 11, 0xe0b048);
      box(pf, ps, CY + T1 + 8.7, 8, 1.8, 8, 0x163a8a);
      // gerigi atas paviliun
      for (let k = -2; k <= 2; k++) {
        box(pf + k * 2.2, ps + 4.9, CY + T1 + 10.5, 1.2, 1.1, 0.6, 0xf2e8d0);
        box(pf + k * 2.2, ps - 4.9, CY + T1 + 10.5, 1.2, 1.1, 0.6, 0xf2e8d0);
      }
    }

    // REVISI URUK HD v5 (TANGGA TENGGELAM & KURANG HD): 140 anak tangga 0.3 m (dulu 52 × 0.8 m), tiap anak tangga =
    // pijakan batu kapur + bibir (nosing) terang + muka tegak lebih gelap; tinggi PUNCAK tiap anak tangga = lantai
    // tabrakan (cityFloor). Pagar samping kini dinding miring utuh berlapis lazuardi & tutup emas (dulu tiang gerigi).
    const slope = (
      fa: number,
      fb: number,
      sc: number,
      ya: number,
      yb: number,
      w: number,
      t: number,
      col: number,
    ) => {
      const len = Math.abs(fb - fa),
        g = new THREE.BoxGeometry(w, t, Math.hypot(len, yb - ya) + 0.02);
      g.rotateX(Math.atan2(yb - ya, fa - fb));
      put(L, g, col, P((fa + fb) / 2, sc, (ya + yb) / 2), ROT);
    };
    const S = Zg.stair,
      NST = S.n;
    for (let k = 0; k < NST; k++) {
      const f1 = S.f0 - (k * (S.f0 - S.f1)) / NST,
        f2 = S.f0 - ((k + 1) * (S.f0 - S.f1)) / NST,
        top = (S.top * (k + 1)) / NST,
        run = f1 - f2;
      const y0 = k < 4 ? CY - 0.4 : CY + (S.top * (k - 3)) / NST;
      box((f1 + f2) / 2, 0, y0, S.w * 2, CY + top - y0, run + 0.02, k % 2 ? 0xdcc8a2 : 0xd2bc94);
      box(f1 - 0.06, 0, CY + top - 0.07, S.w * 2 + 0.02, 0.08, 0.14, 0xeee2c4); // bibir anak tangga
      box(f1 - 0.02, 0, CY + top - S.top / NST, S.w * 2 + 0.01, S.top / NST - 0.08, 0.04, 0xae9670); // muka tegak
    }
    // badan tangga di bawah pijakan (masif sampai tanah)
    slope(S.f0, S.f1, 0, CY + 0.2 - 3, CY + S.top - 3, S.w * 2 - 0.2, 6, 0xb89c74);
    for (const sd of [-1, 1]) {
      const sc = sd * (S.w + 0.55);
      slope(S.f0 + 0.5, S.f1, sc, CY + 0.3 - 1.2, CY + S.top + 0.3 - 1.2, 1.1, 3.0, 0x9a7650); // dinding pagar bata
      slope(S.f0 + 0.5, S.f1, sc, CY + 0.95, CY + S.top + 0.95, 1.2, 0.5, 0x2456b8); // pita lazuardi
      slope(S.f0 + 0.5, S.f1, sc, CY + 1.3, CY + S.top + 1.3, 1.35, 0.2, 0xe0b048); // tutup emas
      // tiang pagar bermahkota emas tiap 1/6 tinggi + rosette
      for (let q = 0; q <= 6; q++) {
        const f = S.f0 + 0.5 - (q * (S.f0 + 0.5 - S.f1)) / 6,
          y = CY + (S.top * (S.f0 - f)) / (S.f0 - S.f1);
        box(f, sc, y - 0.6, 1.5, 2.6, 1.5, 0x2456b8);
        box(f, sc, y + 2.0, 1.7, 0.25, 1.7, 0xe0b048);
        put(L, sph(0.32, 10, 8), 0xe8bc58, P(f, sc, y + 2.5));
      }
    }
    // dua singa emas di kaki tangga agung
    for (const sd of [-1, 1]) {
      const f = S.f0 + 6,
        sc = sd * (S.w + 2.5);
      box(f, sc, CY, 2.2, 1.2, 4.2, 0x2456b8);
      box(f, sc, CY + 1.2, 2.4, 0.2, 4.4, 0xe0b048);
      put(L, new THREE.BoxGeometry(1.3, 1.3, 2.8), 0xdcb866, P(f, sc, CY + 2.05), ROT);
      put(L, sph(0.85, 10, 8), 0xc89a48, P(f + 1.4, sc, CY + 2.9));
      put(L, sph(0.55, 10, 8), 0xdcb866, P(f + 2.0, sc, CY + 2.8));
    }
    // tangga samping di muka tingkat 1
    const SS = Zg.side,
      NSS = SS.n;
    for (const sd of [-1, 1]) {
      for (let k = 0; k < NSS; k++) {
        const s1 = SS.s0 - (k * (SS.s0 - SS.s1)) / NSS,
          s2 = SS.s0 - ((k + 1) * (SS.s0 - SS.s1)) / NSS,
          top = (SS.top * (k + 1)) / NSS;
        box(
          (SS.f0 + SS.f1) / 2,
          (sd * (s1 + s2)) / 2,
          CY - 0.4,
          s1 - s2 + 0.02,
          top + 0.4,
          SS.f1 - SS.f0,
          k % 2 ? 0xdcc8a2 : 0xd2bc94,
        );
        box((SS.f0 + SS.f1) / 2, sd * (s1 - 0.05), CY + top - 0.07, 0.14, 0.08, SS.f1 - SS.f0 + 0.02, 0xeee2c4);
      }
      // pagar luar miring utuh (lazuardi + emas)
      const g = (ya: number, yb: number, w: number, t: number, col: number) => {
        const len = SS.s0 - SS.s1,
          gg = new THREE.BoxGeometry(Math.hypot(len, yb - ya) + 0.02, t, w);
        gg.rotateZ(sd * Math.atan2(yb - ya, len));
        put(L, gg, col, P(SS.f1 + 0.45, (sd * (SS.s0 + SS.s1)) / 2, (ya + yb) / 2), ROT);
      };
      g(CY + 0.3 - 1.0, CY + SS.top + 0.3 - 1.0, 0.9, 2.6, 0x9a7650);
      g(CY + 0.95, CY + SS.top + 0.95, 1.0, 0.45, 0x2456b8);
      g(CY + 1.25, CY + SS.top + 1.25, 1.15, 0.18, 0xe0b048);
    }
    // mahkota kuil emas & suar api di atas aula singgasana
    const T3 = Zg.tiers[2]!.top;
    for (const sf of [-1, 1])
      for (const ss of [-1, 1]) {
        const h2 = Zg.tiers[2]!.half - 1.5,
          [x, y, z] = P(sf * h2, ss * h2, CY + T3);
        put(L, cyl(0.28, 0.34, 2.0, 8), 0x6a5034, [x, y + 1.0, z]);
        put(L, cyl(0.85, 0.45, 0.65, 10), 0xe0b048, [x, y + 2.2, z]);
        addFire(group, anim, x, y + 2.5, z, 2.4);
      }
  }

  // ================================================================ DUA TAMAN GANTUNG & KUIL PUTIH ANU
  {
    for (const gd of W.GARDENS) {
      let prevT = 0;
      for (const t of gd.tiers) {
        box(gd.f, gd.s, CY + prevT, t.half * 2, t.top - prevT, t.half * 2, 0xb28b5e);
        box(gd.f, gd.s, CY + t.top - 0.4, t.half * 2 + 0.5, 0.4, t.half * 2 + 0.5, 0x2456b8);
        // semak rimbun & pohon kurma di teras taman
        for (let k = 0; k < 6; k++) {
          const u = (r() - 0.5) * t.half * 1.6,
            v = (r() - 0.5) * t.half * 1.6;
          put(
            L,
            sph(1.2 + r() * 0.7, 7, 5),
            r() < 0.5 ? 0x2a6a2c : 0x3e843c,
            P(gd.f + u, gd.s + v, CY + t.top + 0.8),
            Z,
            [1.3, 0.7, 1.3],
          );
        }
        prevT = t.top;
      }
      const topT = gd.tiers[gd.tiers.length - 1]!.top;
      const [px, , pz] = P(gd.f, gd.s, 0);
      swayP.add(px, CY + topT, pz, 8, r, 0.9);
    }
    // REVISI URUK HD v5: KUIL PUTIH ANU dirombak — lebih kecil & proporsional (dulu kotak putih polos 26 m): teras
    // berlereng 2 tingkat bertembok ceruk-penopang khas Uruk, kuil bercat kapur putih berpintu ceruk, pita lazuardi,
    // mahkota emas & tanduk suci, tangga depan berpagar. Ukuran = kotak tabrakan TEMPLE (urukWorld).
    const TP = W.TEMPLE,
      WH = 0xeae2cc,
      WH2 = 0xd8ceb4,
      WH3 = 0xc6bb9e;
    // teras: dua tingkat berlereng (tingkat bawah lebih lebar → kesan dinding miring)
    box(TP.f, TP.s, CY - 0.4, TP.half * 2, TP.top * 0.55 + 0.4, TP.half * 2, WH2);
    box(TP.f, TP.s, CY + TP.top * 0.55, TP.half * 2 - 1.2, TP.top * 0.45, TP.half * 2 - 1.2, WH2);
    box(TP.f, TP.s, CY + TP.top * 0.55 - 0.25, TP.half * 2 + 0.3, 0.35, TP.half * 2 + 0.3, WH3);
    box(TP.f, TP.s, CY + TP.top - 0.3, TP.half * 2 - 0.8, 0.35, TP.half * 2 - 0.8, 0x2456b8);
    // ceruk & penopang (niche-buttress) di keempat sisi teras
    {
      const n = 9;
      for (let k = 0; k <= n; k++) {
        const u = -TP.half + 0.8 + (k * (TP.half * 2 - 1.6)) / n;
        for (const sd of [-1, 1]) {
          if (!(sd > 0 && Math.abs(u) < 3.2)) box(TP.f + sd * (TP.half + 0.2), TP.s + u, CY - 0.4, 0.7, TP.top * 0.55 + 0.4, 0.4, WH);
          box(TP.f + u, TP.s + sd * (TP.half + 0.2), CY - 0.4, 0.4, TP.top * 0.55 + 0.4, 0.7, WH);
        }
      }
    }
    // kuil di puncak: bercat kapur putih, ceruk bertingkat, pintu depan berceruk menghadap istana (+f)
    const SH = TP.shrine,
      yT = CY + TP.top;
    box(TP.f, TP.s, yT, SH * 2, TP.shrineH, SH * 2, WH);
    for (let k = -3; k <= 3; k++)
      for (const sd of [-1, 1]) {
        box(TP.f + sd * (SH + 0.12), TP.s + k * 1.25, yT, 0.3, TP.shrineH - 0.3, 0.5, WH3);
        box(TP.f + k * 1.25, TP.s + sd * (SH + 0.12), yT, 0.5, TP.shrineH - 0.3, 0.3, WH3);
      }
    box(TP.f + SH + 0.2, TP.s, yT, 1.8, 2.8, 0.3, 0x5a3a22); // pintu cedar
    box(TP.f + SH + 0.3, TP.s, yT + 2.8, 2.6, 0.4, 0.3, 0xe0b048); // ambang emas
    box(TP.f, TP.s, yT + TP.shrineH - 0.9, SH * 2 + 0.5, 0.55, SH * 2 + 0.5, 0x2456b8);
    box(TP.f, TP.s, yT + TP.shrineH, SH * 2 + 0.7, 0.3, SH * 2 + 0.7, 0xe0b048);
    // gerigi atap & tanduk suci emas
    for (let k = -2; k <= 2; k++)
      for (const sd of [-1, 1]) {
        box(TP.f + sd * (SH + 0.1), TP.s + k * 1.8, yT + TP.shrineH + 0.3, 0.8, 0.7, 0.5, WH);
        box(TP.f + k * 1.8, TP.s + sd * (SH + 0.1), yT + TP.shrineH + 0.3, 0.5, 0.7, 0.8, WH);
      }
    for (const sd of [-1, 1]) put(L, cone(0.35, 2.2, 8), 0xe8bc58, P(TP.f, TP.s + sd * 1.1, yT + TP.shrineH + 1.4), [0, 0, sd * 0.35]);
    put(L, sph(0.6, 12, 10), 0xffd870, P(TP.f, TP.s, yT + TP.shrineH + 0.9));
    // tangga depan berpagar putih
    const NT = 20;
    for (let k = 0; k < NT; k++) {
      const f = TP.f + TP.half + 0.3 + (NT - 1 - k) * 0.42;
      box(f, TP.s, CY - 0.3, 5, (TP.top * (k + 1)) / NT + 0.3, 0.44, k % 2 ? WH2 : WH3);
    }
    for (const sd of [-1, 1]) {
      const len = NT * 0.42,
        gg = new THREE.BoxGeometry(0.6, 0.9, Math.hypot(len, TP.top) + 0.2);
      gg.rotateX(Math.atan2(TP.top, len));
      put(L, gg, WH, P(TP.f + TP.half + 0.3 + len / 2, TP.s + sd * 2.8, CY + TP.top / 2 + 0.6), ROT);
    }
    // obor di sudut teras
    for (const sf of [-1, 1])
      for (const ss of [-1, 1]) {
        const [x, y, z] = P(TP.f + sf * (TP.half - 1.2), TP.s + ss * (TP.half - 1.2), CY + TP.top);
        put(L, cyl(0.2, 0.26, 1.6, 8), 0x6a5034, [x, y + 0.8, z]);
        put(L, cyl(0.55, 0.3, 0.45, 10), 0xe0b048, [x, y + 1.75, z]);
        addFire(group, anim, x, y + 2.0, z, 1.6);
      }
  }

  // ================================================================ ALUN-ALUN & JALAN RAYA
  {
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU + 0.12;
      if (W.RING_BRIDGES.some((b) => Math.abs(((a - b + PI * 3) % TAU) - PI) < 0.15)) continue;
      const [x, , z] = P(Math.cos(a) * 78, Math.sin(a) * 78, 0);
      swayP.add(x, CY - 0.2, z, 7 + r() * 5, r, detail > 0.7 ? 0.85 : 0.65);
    }
    // kios pasar
    const CLOTH = [0x9a2a22, 0x2a4a8a, 0xd8b060, 0x3a6a3a];
    for (const st of LY.stalls) {
      stallDetail(st, L, r);
      const c = Math.cos(st.yaw),
        sn = Math.sin(st.yaw);
      const at = (u: number, v: number, y: number) =>
        P(st.f + c * u - sn * v, st.s + sn * u + c * v, y);
      for (const [u, v] of [
        [-1.4, -1.4],
        [-1.4, 1.4],
        [1.4, -1.4],
        [1.4, 1.4],
      ] as const)
        put(L, cyl(0.07, 0.08, 2.8, 5), 0x5a3e24, at(u, v, CY + 1.4));
      put(L, new THREE.BoxGeometry(3.2, 0.12, 3.3), CLOTH[st.c]!, at(0, 0, CY + 2.8), [
        0,
        yawL(st.yaw),
        0,
      ]);
      put(
        L,
        new THREE.BoxGeometry(3.25, 0.5, 0.06),
        CLOTH[(st.c + 2) % 4]!,
        at(1.68, 0, CY + 2.55),
        [0, yawL(st.yaw), 0],
      );
      put(L, new THREE.BoxGeometry(2.8, 0.9, 1.2), 0x7a5a38, at(0.9, 0, CY + 0.45), [
        0,
        yawL(st.yaw),
        0,
      ]);
      for (let k = 0; k < 8; k++) {
        const kind = (k + st.c) % 3;
        const pp = at(0.9 + (r() - 0.5) * 0.7, (k - 3.5) * 0.34, CY + 1.05);
        if (kind === 0) put(L, sph(0.18, 6, 5), r() < 0.5 ? 0xc0602a : 0x8a2a1a, pp);
        else if (kind === 1)
          put(L, cyl(0.15, 0.19, 0.42, 7), 0xb07040, [pp[0], pp[1] + 0.12, pp[2]]);
        else put(L, sph(0.22, 6, 5), 0xd8c070, pp, Z, [1, 0.6, 1]);
      }
    }
    // patung singa Babilonia & panji di jalan raya
    for (let f = 104; f < 180; f += 13)
      for (const sd of [-1, 1]) {
        const [x, y, z] = P(f, sd * 10.5, CY);
        if (Math.round((f - 104) / 13) % 2 === 0) {
          put(L, new THREE.BoxGeometry(1.8, 1.1, 3.8), 0x2456b8, [x, y + 0.55, z], ROT);
          put(L, new THREE.BoxGeometry(1.2, 1.2, 2.6), 0xdcb866, [x, y + 1.7, z], ROT);
          const [hx, , hz] = P(f + 1.6, sd * 10.5, 0);
          put(L, sph(0.8, 8, 6), 0xc89a48, [hx, y + 2.5, hz]);
          put(L, sph(0.5, 8, 6), 0xdcb866, [hx + W.FX * 0.7, y + 2.4, hz + W.FZ * 0.7]);
        } else {
          put(L, cyl(0.13, 0.15, 7.5, 6), 0x4a3422, [x, y + 3.75, z]);
          put(
            L,
            new THREE.BoxGeometry(0.08, 3.0, 1.6),
            sd > 0 ? 0x2456b8 : 0x9a1e1e,
            [x + W.FX * 0.85, y + 5.6, z + W.FZ * 0.85],
            [0, CITY_ROT + PI / 2, 0],
          );
          put(L, cyl(0.55, 0.28, 0.5, 8), 0xe0b048, [x, y + 7.7, z]);
          addFire(group, anim, x, y + 7.95, z, 1.8, false);
        }
      }
  }

  // ================================================================ RUMAH BATA LUMPUR
  {
    const HC = [0xb8956a, 0xa88458, 0xc4a37a, 0x9c7a52, 0xb08a60, 0xbba078];
    for (const h of LY.houses) {
      const c = HC[h.c]!,
        top = CY + h.h;
      ybox(h.f, h.s, CY - 0.3, h.w, h.h + 0.3, h.d, h.yaw, c);
      // tembok atap (parapet)
      const dk = new THREE.Color(c).multiplyScalar(0.82).getHex();
      const cf = Math.cos(h.yaw),
        sn = Math.sin(h.yaw);
      const ofF = (du: number, dv: number) =>
        [h.f + cf * du - sn * dv, h.s + sn * du + cf * dv] as const;
      const [fN, sN] = ofF(h.d / 2 - 0.15, 0);
      ybox(fN, sN, top, h.w, 0.55, 0.3, h.yaw, dk);
      const [fS, sS] = ofF(-h.d / 2 + 0.15, 0);
      ybox(fS, sS, top, h.w, 0.55, 0.3, h.yaw, dk);
      const [fE, sE] = ofF(0, h.w / 2 - 0.15);
      ybox(fE, sE, top, 0.3, 0.55, h.d, h.yaw, dk);
      const [fW, sW] = ofF(0, -h.w / 2 + 0.15);
      ybox(fW, sW, top, 0.3, 0.55, h.d, h.yaw, dk);

      // pintu & jendela di muka depan
      const [ff, ss] = ofF(h.d / 2, 0);
      // REVISI URUK HD v3: pintu cedar berbingkai / ambang menyala, kisi jendela, lentera, guci, tangga atap, karpet, sulur
      houseDetail(h, ybox, win, L, r);
      if (h.h > 5) win(ff, ss, CY + h.h - 2.2, 0.6, 0.9, cf, sn);
      // ujung balok kayu menonjol di bawah atap
      for (let k = -2; k <= 2; k++) {
        const [bf, bs] = ofF(h.d / 2 + 0.25, k * 1.1);
        ybox(bf, bs, top - 0.7, 0.2, 0.2, 0.5, h.yaw, 0x5a3e24);
      }
      // lantai atas / tenda kain
      if (h.up > 0) {
        const [uf, us] = ofF(-h.d * 0.2, 0);
        ybox(uf, us, top, h.w * 0.55, h.up, h.d * 0.55, h.yaw, c);
        const [uff, uss] = ofF(h.d * 0.08, 0);
        win(uff, uss, top + h.up * 0.35, 0.5, 0.7, cf, sn);
      } else if (h.v < 0.4) {
        // tenda atap
        const TC = [0x9a2a22, 0xd8c8a0, 0x2a4a8a];
        ybox(
          h.f,
          h.s,
          top + 1.9,
          h.w * 0.65,
          0.08,
          h.d * 0.65,
          h.yaw,
          TC[Math.floor(h.v * 7) % 3]!,
        );
      } else if (h.v < 0.65) {
        const [px, py, pz] = P(h.f, h.s, top);
        put(L, cyl(0.28, 0.35, 0.85, 7), 0xa0603a, [px, py + 0.45, pz]);
      }
    }
  }

  // ================================================================ AULA SINGGASANA (puncak istana)
  // REVISI URUK HD v3: aula monumental berdepan terbuka (tiang lazuardi bergalur, mozaik, relief, permadani, anglo dupa)
  const roof: THREE.Mesh | null = buildThroneHall(group, anim, detail);

  // ================================================================ LADANG & KEBUN KURMA DI LUAR TEMBOK
  {
    const palmCap = Math.round(140 * detail);
    let palms = 0;
    for (const p of LY.parcels) {
      if (p.kind === 5 && palms < palmCap) {
        const am = (p.a0 + p.a1) / 2,
          rm = (p.r0 + p.r1) / 2;
        const [x, , z] = P(Math.cos(am) * rm, Math.sin(am) * rm, 0);
        swayP.add(x, CY - 0.2, z, 7 + r() * 5, r, 0.75);
        palms++;
      }
    }
  }

  // ---- REVISI URUK HD v3: detail kota (buih, kolam suci, papirus, teratai, semak, kerb, dermaga, ladang)
  {
    const wmat = waterMat(10) as THREE.ShaderMaterial;
    const U = wmat.uniforms ?? {};
    const waterU = {
      uT: (U["uT"] as { value: number }) ?? { value: 0 },
      uNight: (U["uNight"] as { value: number }) ?? { value: 1 },
    };
    buildCityDetail(group, anim, detail, { L, palms: swayP, waterU });
    swayP.build(group);
    anim.push((t) => {
      SWAY.uT.value = t;
    });
  }
  // ---- gabung
  if (winP.length) {
    const wm = new THREE.Mesh(
      triGeo(winP, winC),
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
    );
    group.add(wm);
  }
  const dome = glowSprite(0xffa860, 1.2, 0.24);
  dome.position.set(W.CX, CY + 38, W.CZ);
  dome.scale.set(440, 150, 1);
  group.add(dome);
  anim.push((t) => {
    dome.material.opacity = 0.2 + Math.sin(t * 0.4) * 0.04;
  });
  group.add(
    new THREE.Mesh(
      merge(L),
      new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
    ),
  );

  // ---- warga & penghuni istana: dibuat saat kamera mendekat
  let life: UrukLife | null = null;
  return {
    update(t, dt, cam) {
      if (!cam) return;
      const [f, s] = W.toLocal(cam.x, cam.z);
      const dCity = Math.hypot(f, s);
      const near = dCity < 380 || W.exploreActive();
      if (near && !life) {
        life = createUrukLife(detail);
        group.add(life.group);
      }
      if (life) {
        life.group.visible = near;
        if (near) life.update(t, dt, cam, f, s);
      }
      const PL = W.PALACE;
      if (roof)
        roof.visible = !(
          f > PL.f0 - 1 &&
          f < PL.f1 + 1 &&
          s > PL.s0 - 1 &&
          s < PL.s1 + 1 &&
          cam.y < PL.floorY + PL.h + 3
        );
    },
  };
}