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
import { buildHomeInteriors } from "./urukHome";
import { buildCityWaterworks } from "./urukWater";
import { cone, cyl, glowSprite, sph, type V3 } from "./builders";
import { addFire, merge, palm, put, rng, triGeo } from "./oasisKit";
import * as W from "../urukWorld";
import { createUrukLife, type UrukLife } from "./urukLife";
import { buildCityDetail, houseDetail, stallDetail, SWAY, SwayPalms } from "./urukDetail";
import { buildPalaceComplex, buildThroneHallInterior, buildThroneHallShell } from "./urukPalace";
import { splitForCulling, updateLodCells, type LodCells } from "./cullSplit";
import {
  brickDetailTexture,
  cobbleTexture,
  sandNormal,
  sandTexture,
  slabTexture,
} from "./urukTextures";

/** REVISI v22: MATERIAL BANGUNAN KOTA HD — tembok, gerbang, menara, rumah & lapak dulu warna polos (Lambert tanpa
 *  tekstur). Kini warna tiap kotak dikalikan pola BATA LUMPUR triplanar (sumbu dunia, 2.4 m per ulangan) → bata, nat &
 *  retak terlihat dari dekat, memudar halus dari jauh (tanpa kedip moiré). Satu material, tanpa UV → tetap ringan. */
/** REVISI v23: diekspor → jembatan Eufrat juga bertekstur bata HD */
export function cityBrickMat() {
  const tex = brickDetailTexture();
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  if (!tex) return m;
  m.onBeforeCompile = (sh) => {
    sh.uniforms["uBrick"] = { value: tex };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vBkP;\nvarying vec3 vBkN;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvBkP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvBkN = normalize(mat3(modelMatrix) * objectNormal);",
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform sampler2D uBrick;\nvarying vec3 vBkP;\nvarying vec3 vBkN;",
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        {
          vec3 an = abs(normalize(vBkN));
          float top = step(max(an.x, an.z), an.y);
          vec2 uvB = top > 0.5 ? vBkP.xz * 0.3 : (an.x > an.z ? vBkP.zy : vBkP.xy) * 0.4167;
          float bk = texture2D(uBrick, uvB).r * 1.22;
          float fade = clamp(1.0 - distance(vBkP, cameraPosition) / 260.0, 0.0, 1.0);
          diffuseColor.rgb *= mix(1.0, bk, fade * mix(0.9, 0.35, top));
        }`,
      );
  };
  m.customProgramCacheKey = () => "uruk-city-brick-v22";
  return m;
}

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
      cWheat = new THREE.Color(0xd6b06a),
      cBarley = new THREE.Color(0xdcbc7c),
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
        // REVISI v23: dulu cincin ubin BUNDAR r 76 memotong sudut parit persegi → kini bingkai persegi di urukWater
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
        // REVISI v24: pematang & tepi parit = PASIR GURUN (dulu tanah cokelat-hitam → segitiga gelap bersambung di
        //  antara petak). Tanpa soilHit → seluruh dataran ladang memakai material gurun yang sama dengan arena.
        if (kd !== undefined && kd < W.FIELD_KINDS)
          return tmp.copy(cSand).multiplyScalar(1.0 + n * 0.03);
        if (Math.abs(rr - (W.FIELD.r0 - 2.6)) < 2.2 && !W.inFrontSand(f, s)) return tmp.copy(cSand).multiplyScalar(0.97);
      }
      // REVISI v32: di luar tembok tanah = PASIR GURUN (dulu cincin tanah cokelat gelap mengelilingi kaki tembok)
      return tmp.copy(cSand).multiplyScalar(0.99 + n * 0.03);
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
      cutV = new Uint8Array(NV * NV),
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
        // REVISI v23: di saluran (kanal/parit) tanah DIPOTONG — dinding, dasar & dermaga digambar presisi di urukWater
        const chan = W.cityChannel(f, sv);
        if (chan) cutV[k] = 1;
        const [x, , z] = P(f, sv, 0);
        // REVISI URUK HD v4 (AKAR MASALAH SUNGAI TAK TERLIHAT & KARAKTER TENGGELAM): lempeng tanah kota (r 445) dulu rata
        // di CY → menutupi SUNGAI CINCIN (air y −0.55) dan tidak cocok dengan lantai jelajah. Kini tinggi tanah = fungsi
        // yang sama dengan tabrakan (W.urukSurfaceY): lembah tebing ke sungai, tepi lempeng melandai menyatu ke gurun.
        const y = wet ? CY - 0.9 : W.urukSurfaceY(x, z) + 0.05;
        const rd = W.riverDist(x, z);
        if (rd < W.RIVER_HALF_W + 8) {
          // tebing basah: tanah lembap → lumpur gelap ke arah air
          const bank = Math.min(1, Math.max(0, (CY + 0.05 - y) / 1.6));
          // REVISI v24: pasir basah hangat (dulu lumpur cokelat-hitam)
          cr = cr * (1 - bank * 0.7) + bank * 0.7 * 9 * 0.62;
          cg = cg * (1 - bank * 0.7) + bank * 0.7 * 9 * 0.5;
          cb = cb * (1 - bank * 0.7) + bank * 0.7 * 9 * 0.34;
        }
        vPos.set([x, y, z], k * 3);
        vCol.set([cr / 9, cg / 9, cb / 9], k * 3);
        vW.set([w3[0]! / 9, w3[1]! / 9, w3[2]! / 9], k * 3);
        // REVISI v23 (PAVING SIMETRIS): UV tekstur pelataran dulu pakai koordinat DUNIA (x, z) — kota diputar CITY_ROT
        //  sehingga pola ubin di sekitar istana miring & tidak simetris. Kini UV = koordinat lokal kota (f, s) berpusat
        //  di istana → garis ubin sejajar tembok istana & parit, simetris kiri-kanan, sama rapi dengan paving luar parit.
        vUv.set([f, sv], k * 2);
        // pasir gurun terbuka di luar tembok (bukan ladang/parit/jalan/air kota) → digambar dengan material gurun arena
        if (Math.hypot(f, sv) > W.WALL_R + 5 && soilN === 0 && w3[1] === 0 && w3[2] === 0 && !wet)
          outer[k] = 1;
      }
    const idx: number[] = [],
      oIdx: number[] = [];
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const a = i * NV + j,
          b2 = a + NV;
        if (!keep[a] || !keep[a + 1] || !keep[b2] || !keep[b2 + 1]) continue;
        if (cutV[a] || cutV[a + 1] || cutV[b2] || cutV[b2 + 1]) continue;
        // REVISI v26 (TEPI LADANG ↔ GURUN): dulu satu petak masuk gurun hanya bila KEEMPAT sudutnya gurun, dengan diagonal
        //  tetap → batas berupa tangga bergerigi & segitiga tajam. Kini tiap SEGITIGA diklasifikasi sendiri dan diagonal
        //  dipilih agar sudut non-gurun terisolasi → batas mengikuti garis diagonal halus.
        const alt = !!desert && !outer[a] !== !outer[b2 + 1] && !!outer[a + 1] && !!outer[b2];
        const tris: [number, number, number][] = alt
          ? [
              [a, a + 1, b2],
              [a + 1, b2 + 1, b2],
            ]
          : [
              [a, b2 + 1, b2],
              [a, a + 1, b2 + 1],
            ];
        for (const [p0, p1, p2] of tris) {
          const o = !!desert && !!outer[p0] && !!outer[p1] && !!outer[p2];
          (o ? oIdx : idx).push(p0, p1, p2);
        }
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
        .replace(
          "#include <common>",
          "#include <common>\nattribute vec3 aW; varying vec3 vGW; varying vec2 vGUv;",
        )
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
        )
        // REVISI v22: jalan berbatu & pelataran kota DATAR — peta normal "riak pasir" hanya dipakai di tanah
        // terbuka (bobot gw.x). Dulu riak pasir ikut tercetak di semua paving → tanah kota tampak bergelombang.
        .replace(
          "#include <normal_fragment_maps>",
          THREE.ShaderChunk.normal_fragment_maps.replace(
            "mapN.xy *= normalScale;",
            "mapN.xy *= normalScale * (0.06 + 0.94 * gw.x * gw.x);",
          ),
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
    // REVISI v23: cincin BUNDAR r 75–77 dulu melintang DI ATAS air parit persegi (sudut parit di r ≈ 85–99) →
    //  dimatikan; diganti bingkai lazuardi PERSEGI di luar dermaga parit (urukWater)
    if (false as boolean) {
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
          new THREE.MeshLambertMaterial({
            color: 0xe0b048,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
          }),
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
            new THREE.MeshLambertMaterial({
              vertexColors: true,
              side: THREE.DoubleSide,
              map: sandTexture() ?? null,
            }),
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
      // REVISI v24: kobalt & emas sedikit lebih cerah/kontras → kilau Gerbang Ishtar tidak tenggelam oleh kabut malam
      LAP = 0x2257c4,
      LAP2 = 0x1a45a2,
      GLD = 0xf4c862,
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
    // REVISI v23: kanal, kanal cabang & parit istana → urukWater.buildCityWaterworks (dalam, berdinding, tanpa tumpang-tindih)
    const qBox = (f0: number, f1: number, s0: number, s1: number) => {
      pos.push(f0, s0, 0, f1, s0, 0, f1, s1, 0, f0, s0, 0, f1, s1, 0, f0, s1, 0);
    };
    // kolam cermin di kaki tangga agung
    for (const p of W.POOLS) qBox(p.f0, p.f1, p.s0, p.s1);

    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    // REVISI URUK HD v5 (KANAL, PARIT & KOLAM ISTANA TAK TERLIHAT): bidang air diputar rotation.x = +90° → sisi depan
    // segitiga menghadap ke BAWAH dan ter-cull dari kamera di atas. Material kini dua sisi → air kota benar-benar tampil.
    const wMat = waterMat(-1);
    wMat.side = THREE.DoubleSide;
    const wm = new THREE.Mesh(g, wMat);
    const holder = new THREE.Group();
    holder.position.set(W.CX, W.POOL_WATER_Y, W.CZ);
    holder.rotation.y = -Math.atan2(W.FZ, W.FX);
    wm.rotation.x = PI / 2;
    holder.add(wm);
    group.add(holder);
    // REVISI v24 (KOLAM ISTANA HD + AIR MANCUR): 6 kolam kini kolam berbingkai lengkap — dinding & bibir batu kapur
    //  setinggi 0.75 m, pita lazuardi bermotif rosette emas, ubin dasar biru-toska, air setinggi POOL_WATER_Y, plus
    //  AIR MANCUR BERTINGKAT yang airnya benar-benar JATUH DARI ATAS (tirai air mengalir dari mangkuk atas → tengah →
    //  kolam, semburan puncak, cipratan & riak beranimasi). Kolam cermin kembar di kaki tangga agung (dulu selembar air
    //  "belum jadi" di atas tanah) kini simetris kiri-kanan: 2 air mancur + 6 pancuran singa emas melengkung per kolam.
    {
      const wu = (waterMat(-1) as THREE.ShaderMaterial).uniforms ?? {};
      const fallU = {
        uT: (wu["uT"] as { value: number }) ?? { value: 0 },
        uNight: (wu["uNight"] as { value: number }) ?? { value: 0 },
      };
      const fallMat = new THREE.ShaderMaterial({
        uniforms: fallU,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: `attribute float aFlow; attribute float aSeed; attribute float aU; varying float vF; varying float vS; varying float vU;
          void main(){ vF = aFlow; vS = aSeed; vU = aU; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform float uT; uniform float uNight; varying float vF; varying float vS; varying float vU;
          float h(float x){ return fract(sin(x * 91.7) * 43758.55); }
          void main(){
            float col = floor(vU * 46.0);
            float sp = 2.6 + h(col + vS) * 1.6;
            float st = fract(vF * 5.0 - uT * sp + h(col * 1.7 + vS) * 7.0);
            float streak = smoothstep(0.0, 0.25, st) * (1.0 - smoothstep(0.55, 1.0, st));
            float thin = 0.55 + 0.45 * sin(vU * 289.0 + vS * 13.0);
            float a = (0.34 + 0.5 * streak * thin) * smoothstep(0.0, 0.06, vF) * (1.0 - smoothstep(0.93, 1.0, vF));
            vec3 c = mix(vec3(0.78, 0.94, 1.0), vec3(1.0), streak * 0.7);
            c *= mix(1.0, 0.32, uNight);
            gl_FragColor = vec4(c, a * 0.9);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      const FP: number[] = [],
        FF: number[] = [],
        FS: number[] = [],
        FU: number[] = [];
      /** tirai air jatuh: tabung terbuka dari (r0, y0) ke (r1, y1) melengkung keluar */
      const curtain = (
        x: number,
        z: number,
        r0: number,
        y0: number,
        r1: number,
        y1: number,
        seed: number,
      ) => {
        const NA = 28,
          NY = 6;
        for (let i = 0; i < NA; i++)
          for (let j = 0; j < NY; j++) {
            const q = (a: number, b: number) => {
              const ang = (a / NA) * TAU,
                k = b / NY,
                rr = r0 + (r1 - r0) * Math.sqrt(k),
                yy = y0 + (y1 - y0) * k * k;
              FP.push(x + Math.cos(ang) * rr, yy, z + Math.sin(ang) * rr);
              FF.push(k);
              FS.push(seed);
              FU.push(a / NA);
            };
            q(i, j);
            q(i + 1, j);
            q(i + 1, j + 1);
            q(i, j);
            q(i + 1, j + 1);
            q(i, j + 1);
          }
      };
      /** semburan melengkung (pita silang) dari titik A ke B dengan puncak setinggi h */
      const arc = (
        ax: number,
        ay: number,
        az: number,
        bx: number,
        by: number,
        bz: number,
        h: number,
        w: number,
        seed: number,
      ) => {
        const N = 10;
        const pt = (k: number): [number, number, number] => [
          ax + (bx - ax) * k,
          ay + (by - ay) * k + h * 4 * k * (1 - k),
          az + (bz - az) * k,
        ];
        const dx = bx - ax,
          dz = bz - az,
          dl = Math.hypot(dx, dz) || 1;
        const sides: [number, number, number][] = [
          [(-dz / dl) * w, 0, (dx / dl) * w],
          [0, w, 0],
        ];
        for (const [ox, oy, oz] of sides)
          for (let i = 0; i < N; i++) {
            const k0 = i / N,
              k1 = (i + 1) / N,
              p0 = pt(k0),
              p1 = pt(k1);
            const v = (p: [number, number, number], sg: number, k: number) => {
              FP.push(p[0] + ox * sg, p[1] + oy * sg, p[2] + oz * sg);
              FF.push(k);
              FS.push(seed);
              FU.push(sg > 0 ? 0.6 : 0.4);
            };
            v(p0, -1, k0);
            v(p1, -1, k1);
            v(p1, 1, k1);
            v(p0, -1, k0);
            v(p1, 1, k1);
            v(p0, 1, k0);
          }
      };
      const ripples: { m: THREE.Mesh; ph: number }[] = [];
      const ripMat = new THREE.MeshBasicMaterial({
        color: 0xe8f8ff,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      });
      const ripple = (x: number, y: number, z: number, r0: number) => {
        for (let k = 0; k < 2; k++) {
          const m = new THREE.Mesh(new THREE.RingGeometry(r0, r0 + 0.12, 40), ripMat.clone());
          m.rotation.x = -PI / 2;
          m.position.set(x, y + 0.03, z);
          group.add(m);
          ripples.push({ m, ph: k * 0.5 + r() });
        }
      };
      const WY = W.POOL_WATER_Y,
        RIM = W.POOL_RIM,
        RT = W.POOL_RIM_TOP;
      /** air mancur bertingkat di (f, s) dengan skala k */
      const fountain = (f: number, s: number, k: number, seed: number) => {
        const [x, , z] = P(f, s, 0);
        const yB = RT + 0.15; // bibir mangkuk dasar
        const ring = (rad: number, tube: number, y: number, col: number) =>
          put(L, new THREE.TorusGeometry(rad, tube, 6, 40), col, [x, y, z], [PI / 2, 0, 0]); // REVISI v24: 8×48 → 6×40
        put(L, cyl(3.3 * k, 3.5 * k, yB - (WY - 0.6), 36), 0xe8dcc4, [x, (yB + WY - 0.6) / 2, z]);
        put(L, cyl(3.05 * k, 3.05 * k, 0.04, 36), 0x2f8aa0, [x, yB + 0.03, z]);
        ring(3.32 * k, 0.11, yB + 0.04, 0xe0b048);
        // tiang berukir: lazuardi + cincin emas
        put(L, cyl(0.55 * k, 0.8 * k, 2.2 * k, 18), 0x2456b8, [x, yB + 1.1 * k, z]);
        for (const hy of [0.25, 1.1, 2.0]) ring(0.66 * k, 0.07, yB + hy * k, 0xe0b048);
        // mangkuk tengah (atas mangkuk = y2t)
        const y2 = yB + 2.4 * k,
          y2t = y2 + 0.275 * k;
        put(L, cyl(1.9 * k, 0.55 * k, 0.55 * k, 28), 0xe8dcc4, [x, y2, z]);
        put(L, cyl(1.78 * k, 1.78 * k, 0.04, 28), 0x58b4cc, [x, y2t + 0.03, z]);
        ring(1.9 * k, 0.08, y2t + 0.02, 0xe0b048);
        put(L, cyl(0.35 * k, 0.5 * k, 1.6 * k, 14), 0xe0b048, [x, y2t + 0.8 * k, z]);
        // mangkuk atas + kuncup emas
        const y3 = y2 + 1.9 * k,
          y3t = y3 + 0.2 * k;
        put(L, cyl(1.0 * k, 0.32 * k, 0.4 * k, 24), 0xe0b048, [x, y3, z]);
        put(L, cyl(0.9 * k, 0.9 * k, 0.04, 24), 0x6ac4dc, [x, y3t + 0.03, z]);
        put(L, sph(0.3 * k, 12, 10), 0xffd870, [x, y3t + 0.3 * k, z]);
        // air: semburan puncak → mangkuk atas → tirai ke mangkuk tengah → tirai ke kolam dasar
        curtain(x, z, 0.06 * k, y3t + 1.7 * k, 0.8 * k, y3t + 0.05, seed);
        curtain(x, z, 0.06 * k, y3t + 0.3 * k, 0.06 * k, y3t + 1.7 * k, seed + 0.3);
        curtain(x, z, 1.02 * k, y3t + 0.02, 1.75 * k, y2t + 0.06, seed + 0.5);
        curtain(x, z, 1.96 * k, y2t + 0.04, 2.95 * k, yB + 0.06, seed + 0.9);
        ripple(x, yB + 0.04, z, 2.4 * k);
        ripple(x, y2t + 0.05, z, 1.2 * k);
        // semburan lengkung dari 4 kepala singa di tepi mangkuk tengah
        for (let q = 0; q < 4; q++) {
          const a = (q / 4) * TAU + PI / 4,
            ca = Math.cos(a),
            sa = Math.sin(a);
          put(L, sph(0.26 * k, 10, 8), 0xe8bc58, [
            x + ca * 1.95 * k,
            y2t + 0.12,
            z + sa * 1.95 * k,
          ]);
          arc(
            x + ca * 2.05 * k,
            y2t + 0.12,
            z + sa * 2.05 * k,
            x + ca * 3.0 * k,
            yB + 0.06,
            z + sa * 3.0 * k,
            0.5 * k,
            0.07 * k,
            seed + q,
          );
        }
      };
      W.POOLS.forEach((p, pi) => {
        const cf = (p.f0 + p.f1) / 2,
          cs = (p.s0 + p.s1) / 2,
          wf = p.f1 - p.f0,
          ws = p.s1 - p.s0;
        const yb = WY - 1.0;
        // dasar kolam ubin biru-toska + dinding dalam
        box(cf, cs, CY + 0.02, ws, 0.05, wf, 0x2a7a90); // REVISI v25: +0.02 m di atas lantai dasar (anti z-fighting)
        for (const sd of [-1, 1]) {
          // dinding & bibir batu kapur (atas = POOL_RIM_TOP), menjorok sedikit ke dalam air
          box(
            cf + sd * (wf / 2 + RIM / 2 - 0.05),
            cs,
            yb,
            ws + RIM * 2,
            RT - yb,
            RIM + 0.1,
            0xe6dac2,
          );
          box(cf, cs + sd * (ws / 2 + RIM / 2 - 0.05), yb, RIM + 0.1, RT - yb, wf + 0.02, 0xe6dac2);
          // tutup bibir emas tipis
          box(
            cf + sd * (wf / 2 + RIM / 2 - 0.05),
            cs,
            RT,
            ws + RIM * 2 + 0.06,
            0.05,
            RIM + 0.16,
            0xd8a83a,
          );
          box(cf, cs + sd * (ws / 2 + RIM / 2 - 0.05), RT, RIM + 0.16, 0.05, wf + 0.1, 0xd8a83a);
          // pita lazuardi di muka luar dinding
          box(
            cf + sd * (wf / 2 + RIM + 0.03),
            cs,
            CY + 0.18,
            ws + RIM * 2 + 0.06,
            0.32,
            0.06,
            0x2456b8,
          );
          box(
            cf,
            cs + sd * (ws / 2 + RIM + 0.03),
            CY + 0.18,
            0.06,
            0.32,
            wf + RIM * 2 + 0.06,
            0x2456b8,
          );
        }
        // rosette emas di pita lazuardi (simetris tiap 3 m)
        for (let u = -wf / 2 + 1.5; u <= wf / 2 - 1.4; u += 3)
          for (const sd of [-1, 1])
            put(
              L,
              cyl(0.13, 0.13, 0.05, 12),
              0xf2d27a,
              P(cf + u, cs + sd * (ws / 2 + RIM + 0.07), CY + 0.34),
              [PI / 2, CITY_ROT, 0],
            );
        // tiang sudut berkuncup emas
        for (const sf of [-1, 1])
          for (const ss of [-1, 1]) {
            const ff = cf + sf * (wf / 2 + RIM / 2),
              sc2 = cs + ss * (ws / 2 + RIM / 2);
            box(ff, sc2, RT, 1.2, 0.9, 1.2, 0x2456b8);
            box(ff, sc2, RT + 0.9, 1.35, 0.12, 1.35, 0xe0b048);
            const [x, , z] = P(ff, sc2, 0);
            put(L, sph(0.32, 12, 10), 0xffd870, [x, RT + 1.35, z]);
          }
        if (pi < 2) {
          // KOLAM CERMIN: 2 air mancur di sumbu panjang + 3 pancuran singa melengkung di tiap sisi panjang
          for (const u of [-0.25, 0.25]) fountain(cf + u * wf, cs, 0.8, pi * 3 + u);
          for (const sd of [-1, 1])
            for (let q = 0; q < 3; q++) {
              const ff = cf + (q - 1) * (wf / 3.2),
                [sx, , sz] = P(ff, cs + sd * (ws / 2 + 0.2), 0),
                [ex, , ez] = P(ff, cs + sd * (ws / 2 - 3.4), 0);
              box(ff, cs + sd * (ws / 2 + RIM / 2), RT, 0.7, 0.55, 0.9, 0xe0b048);
              put(L, sph(0.22, 10, 8), 0xe8bc58, [sx, RT + 0.42, sz]);
              arc(sx, RT + 0.42, sz, ex, WY, ez, 0.9, 0.06, q + sd + pi);
              ripple(ex, WY, ez, 0.35);
            }
        } else fountain(cf, cs, 1, pi);
        // kurma di 4 sudut & semak berbunga di tepi (taman)
        for (const sf of [-1, 1])
          for (const ss of [-1, 1]) {
            const [px, , pz] = P(cf + sf * (wf / 2 + 2.8), cs + ss * (ws / 2 + 2.8), 0);
            swayP.add(px, CY - 0.2, pz, 7.5 + r() * 2, r, 0.85);
          }
        for (let k = 0; k < 10; k++) {
          const u = (k + 0.5) / 10 - 0.5;
          for (const sd of [-1, 1])
            put(
              L,
              sph(0.7, 7, 5),
              k % 3 ? 0x2f6a30 : 0x8a3a6a,
              P(cf + u * wf, cs + sd * (ws / 2 + RIM + 0.9), CY + 0.35),
              Z,
              [1.3, 0.7, 1.3],
            );
        }
      });
      if (FP.length) {
        const fg = new THREE.BufferGeometry();
        fg.setAttribute("position", new THREE.Float32BufferAttribute(FP, 3));
        fg.setAttribute("aFlow", new THREE.Float32BufferAttribute(FF, 1));
        fg.setAttribute("aSeed", new THREE.Float32BufferAttribute(FS, 1));
        fg.setAttribute("aU", new THREE.Float32BufferAttribute(FU, 1));
        fg.computeBoundingSphere();
        const fm = new THREE.Mesh(fg, fallMat);
        fm.renderOrder = 3;
        group.add(fm);
      }
      anim.push((t) => {
        for (const rp of ripples) {
          const u = (t * 0.6 + rp.ph) % 1;
          rp.m.scale.setScalar(1 + u * 0.9);
          (rp.m.material as THREE.MeshBasicMaterial).opacity = 0.45 * (1 - u);
        }
      });
    }

    // REVISI URUK HD v4: SALURAN IRIGASI berair (pengganti talang kayu): parit keliling di kaki ladang + 16 saluran
    // radial yang benar-benar tersambung ke sungai (berhenti tepat di tepi air), dilewati jalan → celah gorong batu
    {
      const DP: number[] = [];
      const ditchBlocked = (f: number, s2: number) => {
        const rr = Math.hypot(f, s2),
          th = Math.atan2(s2, f);
        if (Math.abs(th) < W.FRONT_SAND + 0.04) return true; // REVISI v32: sektor depan = pasir gurun saja
        if (f > 0 && Math.abs(s2) < 16) return true;
        for (const gt of W.GATES)
          if (!gt.main && Math.cos(th - gt.a) > 0 && Math.abs(rr * Math.sin(th - gt.a)) < gt.w + 5)
            return true;
        if (W.harborAt(f, s2, 3)) return true; // REVISI v34: parit tidak memotong pelabuhan ikan
        const [x, z] = toWorld(f, s2);
        return W.bridgeCorridor(x, z) > 0.05;
      };
      const quad = (pts: [number, number][]) => {
        const [A, B, C, D] = pts;
        DP.push(
          A![0],
          A![1],
          0,
          B![0],
          B![1],
          0,
          C![0],
          C![1],
          0,
          A![0],
          A![1],
          0,
          C![0],
          C![1],
          0,
          D![0],
          D![1],
          0,
        );
      };
      // REVISI v35: digambar dari W.irrigationPlan() — setiap ruas parit & saluran DIBUKTIKAN tersambung ke Sungai Eufrat
      //  (lihat urukWorld.ts); saluran yang dilintasi jalan disambung GORONG-GORONG batu (air tetap mengalir di bawah jalan)
      void ditchBlocked;
      const IP = W.irrigationPlan();
      const HW = W.IRR.HW,
        RD = W.IRR.RD;
      const NR = W.IRR.NR;
      // parit keliling (hanya ruas yang tersambung)
      for (const [ra0, ra1] of IP.ring) {
        const n = Math.max(1, Math.round(((ra1 - ra0) / TAU) * NR));
        for (let i = 0; i < n; i++) {
          const a0 = ra0 + ((ra1 - ra0) * i) / n,
            a1 = ra0 + ((ra1 - ra0) * (i + 1)) / n,
            am = (a0 + a1) / 2;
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
          // tanggul parit = tanah liat rendah
          if (i % 3 === 0) {
            rbox(am, RD - HW - 0.3, CY - 0.05, ((TAU * RD) / NR) * 3 + 0.05, 0.3, 0.6, 0x6e5434);
            rbox(am, RD + HW + 0.3, CY - 0.05, ((TAU * RD) / NR) * 3 + 0.05, 0.3, 0.6, 0x6e5434);
          }
        }
        // ujung buntu parit = sekat papan kayu (air tidak "terpotong" tiba-tiba)
        for (const ae of [ra0, ra1]) rbox(ae, RD, CY + 0.05, 0.25, 0.5, HW * 2 + 0.4, 0x6a4a28);
      }
      // saluran radial ke sungai
      for (const rd of IP.radials) {
        const a = rd.a,
          c = Math.cos(a),
          sn = Math.sin(a);
        for (const pc of rd.pieces) {
          const r0 = pc.r0,
            r1 = pc.r1;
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
          // pertemuan dengan parit keliling: kolam bagi air kecil berbingkai batu
          if (r0 === RD)
            put(L, new THREE.BoxGeometry(HW * 2 + 1.2, 0.3, HW * 2 + 1.2), 0x9c8058, P(c * RD, sn * RD, CY - 0.02), [0, yawL(a), 0]);
        }
        // pintu air batu di bibir tebing (ujung saluran masuk ke sungai) + talang batu miring turun ke air
        for (const rr of rd.sluices) {
          put(L, new THREE.BoxGeometry(HW * 2 + 1.6, 1.1, 1.2), 0x9c8058, P(c * rr, sn * rr, CY - 0.4), [0, yawL(a), 0]);
          put(L, new THREE.BoxGeometry(HW * 2 + 1.8, 0.25, 1.4), 0xc4a87e, P(c * rr, sn * rr, CY + 0.7), [0, yawL(a), 0]);
          // talang (spillway) menurun dari pintu air ke permukaan sungai: air terlihat mengalir masuk Eufrat
          for (let k = 0; k < 7; k++) {
            const rq = rr + 0.8 + k * 0.9;
            const [wx, wz] = toWorld(c * rq, sn * rq);
            const gy = Math.max(-0.5, W.urukSurfaceY(wx, wz));
            if (gy <= -0.45 && k > 1) break;
            put(L, new THREE.BoxGeometry(HW * 2 + 0.5, 0.18, 1.0), 0x8a7050, P(c * rq, sn * rq, gy + 0.02), [0, yawL(a), 0]);
            put(L, new THREE.BoxGeometry(HW * 2 - 0.2, 0.04, 1.0), 0x4a7aa0, P(c * rq, sn * rq, gy + 0.13), [0, yawL(a), 0]);
          }
        }
        // gorong-gorong batu di bawah jalan / koridor jembatan (air tetap mengalir)
        for (const [g0, g1] of rd.culverts) {
          const len = g1 - g0,
            rm = (g0 + g1) / 2;
          put(L, new THREE.BoxGeometry(HW * 2 + 0.2, 0.12, len), 0x3a5a78, P(c * rm, sn * rm, CY - 0.05), [0, yawL(a), 0]);
          for (const ge of [g0, g1]) {
            put(L, new THREE.BoxGeometry(HW * 2 + 1.4, 0.9, 0.6), 0x9c8058, P(c * ge, sn * ge, CY - 0.1), [0, yawL(a), 0]);
            put(L, new THREE.BoxGeometry(HW * 2 - 0.3, 0.5, 0.62), 0x1e160e, P(c * ge, sn * ge, CY - 0.05), [0, yawL(a), 0]);
          }
        }
      }
      if (DP.length) {
        const dg = new THREE.BufferGeometry();
        dg.setAttribute("position", new THREE.Float32BufferAttribute(DP, 3));
        const dMat = waterMat(-1);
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

    // REVISI v23: dinding penahan, lis, pagar, dermaga, gorong-gorong & jembatan lengkung PBR berlubang
    buildCityWaterworks(group, anim, detail, waterMat);
  }

  // ================================================================ ISTANA-ZIGGURAT AGUNG, TAMAN GANTUNG & KUIL AGUNG ANU
  // REVISI URUK HD v6: rekonstruksi total (lebih tinggi & luas, material PBR HD bata–sandstone–lazuardi–emas) → urukPalace.ts
  buildPalaceComplex(group, anim, detail, win, swayP);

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
  const BACK_F = -40;
  let backFrom = -1,
    backWin = -1;
  {
    const HC = [0xb8956a, 0xa88458, 0xc4a37a, 0x9c7a52, 0xb08a60, 0xbba078];
    // REVISI URUK HD v6: rumah di belakang istana (tak terlihat dari Arena Enkidu) masuk lapisan khusus JELAJAH
    const houses = [
      ...LY.houses.filter((h) => h.f >= BACK_F),
      ...LY.houses.filter((h) => h.f < BACK_F),
    ];
    for (const h of houses) {
      if (h.f < BACK_F && backFrom < 0) {
        backFrom = L.length;
        backWin = winP.length;
      }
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
        // tenda atap — REVISI v23 (ATAP MELAYANG): kain dulu mengambang 1.9 m di atas atap TANPA penyangga.
        //  Kini berdiri di atas 4 tiang kayu cedar + palang, dan kain sedikit diturunkan (2.1 m dari atap).
        const TC = [0x9a2a22, 0xd8c8a0, 0x2a4a8a];
        const aw = h.w * 0.65,
          ad = h.d * 0.65;
        for (const eu of [-1, 1])
          for (const ev of [-1, 1]) {
            const [pf, ps] = ofF(eu * (ad / 2 - 0.12), ev * (aw / 2 - 0.12));
            ybox(pf, ps, top, 0.14, 1.95, 0.14, h.yaw, 0x5a3e24);
          }
        for (const eu of [-1, 1]) {
          const [bf, bs] = ofF(eu * (ad / 2 - 0.12), 0);
          ybox(bf, bs, top + 1.8, aw - 0.1, 0.12, 0.12, h.yaw, 0x4a3220);
        }
        ybox(
          h.f,
          h.s,
          top + 1.92,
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
  // REVISI URUK HD v6: cangkang luar + atap/mahkota selalu (terlihat dari arena); INTERIOR hanya saat Jelajah Uruk
  const backL = backFrom >= 0 ? L.splice(backFrom) : [];
  const backWinP = backWin >= 0 ? winP.splice(backWin) : [],
    backWinC = backWin >= 0 ? winC.splice(backWin) : [];
  const roof: THREE.Object3D | null = buildThroneHallShell(group, anim, detail, win);

  // ================================================================ LADANG & KEBUN KURMA DI LUAR TEMBOK
  {
    const palmCap = Math.round(140 * detail);
    let palms = 0;
    for (const p of LY.parcels) {
      if (p.kind === 5 && palms < palmCap) {
        const am = (p.a0 + p.a1) / 2,
          rm = (p.r0 + p.r1) / 2;
        const [x, , z] = P(Math.cos(am) * rm, Math.sin(am) * rm, 0);
        swayP.add(x, CY - 0.2, z, 7 + r() * 5, r, 0.75, true); // REVISI v24: kebun di luar tembok = kurma jauh (ringan)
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
  // satu material jendela bersama → lapisan Jelajah ikut diredupkan siang hari oleh oasisArena
  const winMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  if (winP.length) {
    const wm = new THREE.Mesh(triGeo(winP, winC), winMat);
    group.add(wm);
  }
  const dome = glowSprite(0xffa860, 1.2, 0.24);
  dome.position.set(W.CX, CY + 38, W.CZ);
  dome.scale.set(440, 150, 1);
  group.add(dome);
  anim.push((t) => {
    dome.material.opacity = 0.2 + Math.sin(t * 0.4) * 0.04;
  });
  group.add(new THREE.Mesh(merge(L), cityBrickMat()));

  // ---- REVISI URUK HD v6: MODE TERPISAH — lapisan JELAJAH (interior aula, rumah belakang, warga & penghuni istana)
  //      baru dibangun saat Jelajah Uruk dimulai; di Arena Enkidu hanya Uruk bagian depan tanpa tanda kehidupan kota.
  let life: UrukLife | null = null;
  let explore: THREE.Group | null = null;
  // REVISI PERFORMA: mesh gabungan seluas kota & instans sawah/palem dipotong per petak 120 m → hanya petak di layar digambar
  const lodCells: LodCells = [];
  // REVISI v24: petak lebih kecil (160 m mesh / 90 m instans, ambang 12 rb segitiga) → bangunan, kebun & sawah di
  //  luar pandangan kamera terbuang lebih cepat (geometri & tampilan identik)
  splitForCulling(group, { cell: 200, icell: 110, minTris: 20000 }, lodCells);
  return {
    update(t, dt, cam) {
      if (!cam) return;
      // REVISI v25 (ZERO-ALLOCATION): koordinat lokal kamera dihitung langsung (tanpa tuple baru per frame)
      const ddx = cam.x - W.CX,
        ddz = cam.z - W.CZ,
        f = ddx * W.FX + ddz * W.FZ,
        s = ddx * W.SX + ddz * W.SZ;
      updateLodCells(lodCells, cam.x, cam.z);
      const near = W.exploreActive();
      if (near && !explore) {
        explore = new THREE.Group();
        explore.name = "uruk-explore";
        if (backWinP.length) explore.add(new THREE.Mesh(triGeo(backWinP, backWinC), winMat));
        if (backL.length) explore.add(new THREE.Mesh(merge(backL), cityBrickMat()));
        buildThroneHallInterior(explore, anim, detail);
        splitForCulling(explore, { cell: 200, icell: 110, minTris: 20000 }, lodCells);
        // REVISI v28: interior rumah pribadi (2 tier) di kantong terpisah — tidak ikut dipotong petak LOD kota
        explore.add(buildHomeInteriors(anim));
        group.add(explore);
      }
      if (explore) explore.visible = near;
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