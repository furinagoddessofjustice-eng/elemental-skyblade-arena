// FILE: src/game/urukCivic.ts  (salin SEMUA isi di bawah baris ini, Ctrl+A → Delete → tempel)
// REVISI v26 — KEHIDUPAN KOTA URUK (mode Jelajah): emas/shekel, status buronan, hukuman Penjaga → Enkidu → Gilgamesh,
//  quest kerja harian & rumah pribadi. SIMULASI MURNI (tanpa three.js) → bisa diuji; disimpan 100% offline (localStorage).
import { DAY_SEC, jobHoursLabel, jobOpen, QUEST_JOB, questOpen, urukWeather } from "./urukSchedule";
import { residentPose, blankPose, type ResidentPlan, type ResidentPose } from "./urukRoutes";
import {
  BLOCK,
  CANAL,
  CANAL_DOCKS,
  FIELD,
  HOMES,
  HOME_Y,
  homeAt,
  homeWorld,
  type HomeRoom,
  GATES,
  MARKET_AVE,
  MOAT,
  PALACE,
  RIVER_HALF_W,
  WALL_R,
  ZIG,
  CY,
  exploreFloor,
  ringR,
  toLocal,
  toWorld,
  urukLayout,
  harborFrame,
  setBoatRide,
  boatRide,
  boatDock,
  BOAT_DECK_Y,
} from "./urukWorld";
import {
  loadRomance,
  romanceAct,
  romanceOffense,
  romanceOptions,
  relationRows,
  romTarget,
  entryOf,
  stageOf,
  likesKnown,
  STAGES,
  ROM,
  type Mood,
  type RelRow,
  type RomAct,
  type RomanceState,
} from "./urukRomance";

const PI = Math.PI,
  TAU = PI * 2;

// ---------------------------------------------------------------- KONSTANTA
export const CIVIC = {
  /** REVISI v27: dana awal pemain baru 1000 shekel (cukup untuk langsung membeli rumah) */
  startGold: 1000,
  /** harga rumah pribadi */
  housePrice: 400,
  /** REVISI v28: RUMAH MEWAH (tier 2) — harga & syarat reputasi */
  luxPrice: 3000,
  luxRep: 15,
  /** REVISI v28: lama layar transisi masuk/keluar rumah (dtk) */
  fadeT: 0.8,
  /** REVISI v28: prestasi mulai indeks ini diberikan Raja di aula singgasana (sebelumnya cukup oleh Siduri di kaki tangga) */
  audienceFrom: 1,
  /** larangan masuk kota setelah dihukum Gilgamesh (ms) */
  banMs: 5 * 60 * 1000,
  /** panjang 1 hari game (detik bermain di Jelajah) */
  // REVISI v37: hari kota 48 menit nyata (dulu 12 menit) — lihat urukSchedule.DAY_SEC
  dayLen: DAY_SEC,
  /** HUKUMAN 1: 1 penjaga mengejar — LEBIH LAMBAT dari pemain (jalan 7.5 m/s) → bisa kabur / sembunyi */
  guardSpeed: 6.6,
  /** HUKUMAN 2: regu prajurit (pos & patroli) — sedikit lebih cepat dari pemain → harus sembunyi di balik bangunan */
  squadSpeed: 7.9,
  /** jumlah maksimum prajurit regu pengejar */
  squadN: 8,
  /** jarak di mana penjaga kehilangan pandangan (m) — level 1 / level 2 */
  loseDist: 24,
  squadLoseDist: 50,
  /** lama tak terlihat sebelum pengejar menyerah (dtk) — level 1 / level 2 */
  loseT: 3.2,
  squadLoseT: 5.5,
  /** pengejar menyerah setelah mengejar selama ini (dtk) */
  chaseMax: 60,
  /** jarak tangkap penjaga */
  catchR: 1.8,
  /** ditahan penjaga (dtk) */
  arrestT: 3,
  /** HUKUMAN 3: Enkidu — rantai surgawi dari segala arah, PASTI KENA (dtk) */
  enkiduT: 6.5,
  /** setelah dihukum Enkidu: masa percobaan (dtk) — melanggar lagi = Gilgamesh */
  probation: 150,
  /** HUKUMAN 4: Gilgamesh memaki → rantai Enkidu → Gate of Babylon (dtk) */
  gilT: 11,
  /** jarak interaksi */
  talkR: 3.6,
  /** jarak warga terkena pukulan (di depan pemain) */
  hitR: 3.2,
  /** jarak warga yang dianggap terancam skill sembarangan */
  skillR: 12,
  /** jeda antar pelanggaran yang dihitung (dtk) */
  offenseCd: 0.7,
  /** jeda mencuri lagi (dtk) */
  stealCd: 20,
  /** jumlah pelanggaran → Enkidu turun tangan */
  heatEnkidu: 3,
  /** tiap sekian detik tanpa pelanggaran, "catatan buruk" berkurang 1 */
  heatDecay: 120,
  /** lama tidur (dtk) */
  sleepT: 5.5,
  /** PRESTASI SIDURI: reputasi yang dibutuhkan tiap tingkat & hadiah Raja */
  honors: [
    { rep: 3, gold: 300, title: "Warga Teladan" },
    { rep: 8, gold: 600, title: "Sahabat Uruk" },
    { rep: 15, gold: 1200, title: "Kebanggaan Raja" },
    { rep: 25, gold: 2500, title: "Pahlawan Uruk" },
  ],
} as const;

export type QuestId =
  "vendor" | "farmer" | "fisher" | "siduri" | "bakery" | "letter" | "water" | "torch" | "weave" | "boat";
/** REVISI v28: semua quest harian (urutan = urutan simpan) */
export const QUEST_IDS: readonly QuestId[] = [
  "vendor",
  "farmer",
  "fisher",
  "siduri",
  "bakery",
  "letter",
  "water",
  "torch",
  "weave",
  "boat",
];
export type Wanted = 0 | 1 | 2 | 3;
/** pose kerja karakter saat menjalankan quest */
export type WorkKind = "drop" | "harvest" | "fish" | "serve" | "give" | "fill" | "light" | "gather";
/** barang yang dibawa karakter */
export type CarryKind =
  "crate" | "sheaf" | "rod" | "fish" | "tray" | "sickle" | "tablet" | "jar" | "torch" | "bundle";
export interface QuestDef {
  id: QuestId;
  name: string;
  giver: string;
  /** posisi pemberi quest (lokal f, s) */
  at: [number, number];
  /** titik tugas berurutan (lokal f, s); setelah semua → kembali ke pemberi */
  steps: [number, number][];
  stepLabel: string;
  /** petunjuk jelas untuk HUD (apa yang dilakukan & di mana) */
  hint: string;
  /** label progres saat bekerja di titik tugas */
  workLabel: string;
  work: WorkKind;
  /** REVISI v28: pose kerja per titik tugas (bila beda-beda), default = work */
  works?: WorkKind[];
  workT: number;
  reward: number;
  /** REVISI v28: tambahan reputasi saat selesai (default 1) */
  rep?: number;
  /** REVISI v28: barang bawaan per tahap (indeks = langkah ke-i; indeks terakhir = saat kembali ke pemberi) */
  carry: (CarryKind | null)[];
  /** titik tugas berada di aula puncak istana (REVISI v28: tak ada quest yang memakainya lagi) */
  top?: boolean;
}
export interface CivicSave {
  gold: number;
  day: number;
  dayT: number;
  house: boolean;
  /** REVISI v28: rumah mewah (tier 2) */
  lux: boolean;
  /** epoch ms akhir larangan masuk kota (0 = tidak dilarang) */
  banUntil: number;
  /** hari terakhir tiap quest diselesaikan */
  done: Partial<Record<QuestId, number>>;
  /** REVISI v27: reputasi (feedback baik warga) */
  rep: number;
  /** jumlah feedback baik sepanjang masa */
  fb: number;
  /** tingkat prestasi yang sudah dihadiahkan Raja */
  honors: number;
}
export type Punish = {
  by: "guard" | "squad" | "enkidu" | "gilgamesh";
  t: number;
  dur: number;
  x: number;
  z: number;
  /** titik muncul penghukum (Enkidu / Gilgamesh) */
  ax: number;
  az: number;
  /** tahap naskah (banner) yang sudah ditampilkan */
  stage: number;
};
export interface Chaser {
  x: number;
  z: number;
  yaw: number;
  t: number;
  /** lama pemain tak terlihat (dtk) */
  lost: number;
  /** posisi terakhir pemain terlihat */
  lx: number;
  lz: number;
  seen: boolean;
  /** jeda cek pandangan */
  los: number;
}
export interface CivicState extends CivicSave {
  wanted: Wanted;
  heat: number;
  heatT: number;
  /** detik sejak hukuman terakhir naik tingkat (pukulan beruntun tidak langsung melompat tingkat) */
  escT: number;
  probation: number;
  /** pengejar aktif (level 1 = 1 penjaga, level 2 = regu prajurit) */
  chasers: Chaser[];
  punish: Punish | null;
  quest: { id: QuestId; i: number } | null;
  /** sedang bekerja di titik tugas (pose kerja) */
  work: { kind: WorkKind; t: number; dur: number } | null;
  mode: "walk" | "sleep" | "sit";
  modeT: number;
  offCd: number;
  stealCd: number;
  atkHeld: number;
  atkPrev: boolean;
  saveT: number;
  dirty: boolean;
  /** Siduri turun menemui pemain di kaki tangga (dtk sejak dipanggil, -1 = tidak) */
  meet: number;
  /** panel reputasi tampil (dtk tersisa) */
  repT: number;
  /** dipanggil Raja (prestasi baru) — boleh naik ke istana */
  summon: boolean;
  /** sedang menuju aula untuk menghadap Raja */
  audience: boolean;
  /** izin turun setelah urusan istana selesai */
  exitPass: boolean;
  lastOk: [number, number] | null;
  blockCd: number;
  /** hadiah Raja (efek emas) dtk sejak diberikan, -1 = tidak */
  giftT: number;
  /** REVISI v28: sedang di dalam rumah (0 = di luar, 1 = rumah, 2 = rumah mewah) */
  home: 0 | 1 | 2;
  /** REVISI v28: transisi layar masuk/keluar rumah */
  trans: { t: number; home: 0 | 1 | 2; to: [number, number]; yaw: number; moved: boolean } | null;
  /** REVISI v28: pindah posisi tertunda (duduk di kursi / berbaring di kasur / berdiri lagi) */
  tp: { x: number; z: number; y: number | null; yaw: number } | null;
  /** REVISI v28: berbaring/duduk dari mana (titik berdiri saat bangun) */
  tpFrom: "sleep" | "sit" | null;
  /** REVISI v30: kepercayaan & pacaran (disimpan terpisah, offline) */
  rom: RomanceState;
  /** reaksi sosial terakhir (animasi sapaan penghuni): id target, suasana hati, detik berjalan */
  romFx: { id: string; mood: Mood; t: number } | null;
}
export interface CivicInput {
  x: number;
  z: number;
  yaw: number;
  /** tinggi lantai pemain */
  y: number;
  /** tombol serang sedang ditekan */
  attack: boolean;
  /** skill/ulti ditekan frame ini */
  skill: boolean;
  /** epoch ms */
  now: number;
}
export interface CivicOut {
  /** pindahkan pemain ke titik dunia ini */
  tele: [number, number] | null;
  /** pemain tidak bisa bergerak */
  lock: boolean;
  banner: string | null;
  /** tidur selesai → ganti siang/malam */
  slept: boolean;
  /** REVISI v28: arah hadap yang dituju (diputar halus oleh engine), mis. memancing → menghadap Sungai Eufrat */
  face: number | null;
  /** REVISI v28: tinggi pijakan tetap saat dipindah (duduk di kursi / berbaring di kasur), null = lantai */
  teleY: number | null;
  /** REVISI v28: arah hadap langsung setelah dipindah */
  teleYaw: number | null;
}
export interface CivicOption {
  id: string;
  label: string;
}

// ---------------------------------------------------------------- TEMPAT (dihitung sekali dari tata kota)
const dist2 = (a: [number, number], f: number, s: number) => (a[0] - f) ** 2 + (a[1] - s) ** 2;
const walkable = (f: number, s: number) => {
  const [x, z] = toWorld(f, s);
  return exploreFloor(x, z) < BLOCK;
};
/** geser titik ke lantai terdekat yang bisa dipijak (spiral kecil) */
function settle(f: number, s: number): [number, number] {
  if (walkable(f, s)) return [f, s];
  for (let r = 1; r <= 9; r += 1)
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU,
        ff = f + Math.cos(a) * r,
        ss = s + Math.sin(a) * r;
      if (walkable(ff, ss)) return [ff, ss];
    }
  return [f, s];
}
/** REVISI v27: titik temu Siduri & pos penjaga di kaki tangga agung (lokal f, s) */
export const SIDURI_MEET: [number, number] = [ZIG.stair.f0 + 4.5, 0];
let _places: {
  quests: QuestDef[];
  seller: [number, number];
  door: [number, number];
  /** REVISI v28: pintu rumah mewah (tier 2) */
  doorLux: [number, number];
  posts: [number, number][];
  gateIn: [number, number];
  gateOut: [number, number];
  foot: [number, number];
  /** REVISI v28: anglo jalur tembok (quest Periksa Obor Malam) */
  torches: [number, number][];
  /** REVISI v30: penghuni Uruk bernama (karakter playable & wanita kota) — titik lokal, arah tatap, aktivitas */
  residents: Resident[];
} | null = null;
export interface Resident {
  id: string;
  name: string;
  /** indeks hero playable (buildHeroView) atau null = wanita kota (rig Siduri tanpa cadar) */
  hero: number | null;
  at: [number, number];
  face: [number, number];
  act: "idle" | "train" | "read" | "watch";
  /** bisa didekati untuk ngobrol / menggoda / pacaran */
  rom: boolean;
  /** REVISI v32: pekerjaan di kota (pejabat, komandan, pedagang pasar, …) */
  role?: string;
  /** REVISI v32: jadwal harian — rumah, tempat kerja (= at), tempat santai (bisa di luar tembok) */
  plan?: ResidentPlan;
}
/** REVISI v28: titik tepi sungai untuk memancing — 2.2 m dari bibir air (dulu 4.5 m → pelampung jatuh di tanah) */
export const FISH_BANK = RIVER_HALF_W + 2.2;
/** REVISI v35: titik ikan kerja perahu malam (sudut cincin Sungai Eufrat) — tersebar jauh di sepanjang sungai */
export const BOAT_SPOTS = [2.55, 1.75, 1.02] as const;
/** REVISI v35: jam buka kerja perahu malam — REVISI v36: ikut jadwal nelayan (19.00–07.00, urukSchedule.ts) */
export const boatOpen = (hour: number) => jobOpen("fish", hour);
const riverSpot = (a: number): [number, number] => {
  const r = ringR(a) - 3;
  return [Math.cos(a) * r, Math.sin(a) * r];
};
const harborLocal = (u: number, t: number): [number, number] => {
  const H = harborFrame();
  return [H.c * u - H.sn * t, H.sn * u + H.c * t];
};
export function civicPlaces() {
  if (_places) return _places;
  const LY = urukLayout();
  const st = LY.stalls;
  const front = (k: number): [number, number] => {
    const q = st[k % st.length]!;
    return settle(q.f + Math.cos(q.yaw) * 2.2, q.s + Math.sin(q.yaw) * 2.2);
  };
  // petani: petak ladang dalam di sisi kanan jalan prosesi
  const band = (b: number, a: number, v: number): [number, number] => {
    const rr = ringR(a);
    const r0 = b === 0 ? FIELD.r0 : rr + FIELD.bank,
      r1 = b === 0 ? rr - FIELD.bank : r0 + 30;
    const r = r0 + (r1 - r0) * v;
    return settle(Math.cos(a) * r, Math.sin(a) * r);
  };
  const bank = (a: number): [number, number] => {
    const r = ringR(a) - FISH_BANK;
    return settle(Math.cos(a) * r, Math.sin(a) * r);
  };
  const P = PALACE;
  // pintu rumah (titik di depan pintu yang bisa dipijak)
  const doorOf = (h: (typeof LY.houses)[number]): [number, number] => [
    h.f + Math.cos(h.yaw) * (h.d / 2 + 1.6),
    h.s + Math.sin(h.yaw) * (h.d / 2 + 1.6),
  ];
  const housesNear = (
    pt: [number, number],
    n: number,
    skip: number,
    minGap = 14,
  ): [number, number][] => {
    const list = LY.houses
      .map((h) => ({ h, d: dist2(pt, h.f, h.s), dr: doorOf(h) }))
      .filter((o) => walkable(o.dr[0], o.dr[1]) && Math.hypot(o.dr[0], o.dr[1]) < WALL_R - 8)
      .sort((x, y) => x.d - y.d);
    const out: [number, number][] = [];
    let k = 0;
    for (const o of list) {
      if (out.some((q) => dist2(q, o.dr[0], o.dr[1]) < minGap * minGap)) continue;
      if (k++ < skip) continue;
      out.push(settle(o.dr[0], o.dr[1]));
      if (out.length >= n) break;
    }
    return out;
  };
  // pos penjaga: gerbang, jembatan parit istana, pasar, jalan melingkar
  const posts: [number, number][] = [];
  for (const g of GATES)
    posts.push(settle(Math.cos(g.a) * (WALL_R - 10), Math.sin(g.a) * (WALL_R - 10)));
  for (const a of [0, PI / 2, -PI / 2, PI])
    posts.push(settle(Math.cos(a) * (MOAT.o + 5), Math.sin(a) * (MOAT.o + 5)));
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU + PI / 8;
    posts.push(settle(Math.cos(a) * 180, Math.sin(a) * 180));
  }
  posts.push(settle((MARKET_AVE.f0 + MARKET_AVE.f1) / 2, 0));
  // anglo di jalan dalam sepanjang tembok kota
  const torches: [number, number][] = [0.34, 0.95, -0.34, -0.95].map((a) =>
    settle(Math.cos(a) * (WALL_R - 13), Math.sin(a) * (WALL_R - 13)),
  );
  const dockA = CANAL_DOCKS[0]!,
    dockR = CANAL.r1 + 2.6;
  const dock = settle(Math.cos(dockA) * dockR, Math.sin(dockA) * dockR);
  const giverDock = settle(
    Math.cos(dockA + 0.05) * (dockR + 3),
    Math.sin(dockA + 0.05) * (dockR + 3),
  );
  const waterHomes = housesNear(dock, 2, 1, 18);
  const bakeAt = front(5);
  const bakeHomes = housesNear([MARKET_AVE.f0 - 10, -26], 3, 0, 16);
  const quests: QuestDef[] = [
    {
      id: "vendor",
      name: "Bantu Pedagang Pasar",
      giver: "Pedagang Ninsun",
      at: front(0),
      steps: [front(3), front(8), front(13)],
      stepLabel: "Antar peti dagangan ke kios",
      hint: "Pikul peti dagangan & antar ke kios pasar bertanda pilar cahaya biru",
      workLabel: "Menurunkan peti dagangan…",
      work: "drop",
      workT: 1.5,
      reward: 45,
      carry: ["crate", "crate", "crate", null],
    },
    {
      id: "farmer",
      name: "Panen Gandum",
      giver: "Petani Enmerkar",
      // REVISI v32: sektor depan tembok kini padang pasir → ladang garapan pindah ke sisi kanan kota
      at: band(0, 1.44, 0.5),
      steps: [band(0, 1.5, 0.3), band(0, 1.56, 0.7), band(0, 1.62, 0.4), band(0, 1.68, 0.6)],
      stepLabel: "Panen gandum di ladang",
      hint: "Pergi ke petak gandum bertanda pilar cahaya biru, lalu potong gandum dengan sabit",
      workLabel: "Memanen gandum…",
      work: "harvest",
      workT: 3.2,
      reward: 40,
      carry: ["sickle", "sheaf", "sheaf", "sheaf", "sheaf"],
    },
    {
      id: "fisher",
      name: "Tangkap Ikan Eufrat",
      giver: "Nelayan Adapa",
      at: bank(-0.34),
      steps: [bank(-0.44), bank(-0.56), bank(-0.68)],
      stepLabel: "Memancing di tepi Eufrat",
      hint: "Bawa joran ke tepi Sungai Eufrat bertanda pilar cahaya biru & pancing ikan",
      workLabel: "Memancing… tunggu umpan dimakan",
      work: "fish",
      workT: 4,
      reward: 40,
      carry: ["rod", "fish", "fish", "fish"],
    },
    // REVISI v35: KERJA MALAM NELAYAN PERAHU — naik perahu juragan di dermaga utama pelabuhan (dekat gerbang samping),
    //  berlayar ke 3 titik ikan di sepanjang Sungai Eufrat, tebar jala, lalu kembali bongkar ikan di dermaga.
    //  Hanya buka malam hari (REVISI v36: 19.00–07.00, ikut jadwal nelayan).
    {
      id: "boat",
      name: "Nelayan Perahu Malam",
      giver: "Juragan Perahu Lugal-banda",
      at: harborLocal(harborFrame().rb - 3.2, -1.6),
      steps: [
        harborLocal(harborFrame().piers[0]!.u1 - 1.4, (harborFrame().piers[0]!.t0 + harborFrame().piers[0]!.t1) / 2),
        riverSpot(BOAT_SPOTS[0]!),
        riverSpot(BOAT_SPOTS[1]!),
        riverSpot(BOAT_SPOTS[2]!),
        (() => {
          const [x, z] = boatDock();
          return toLocal(x, z);
        })(),
      ],
      stepLabel: "Berlayar & menebar jala",
      hint: "Naik perahu di ujung dermaga, dayung menyusuri Sungai Eufrat ke pilar cahaya & tebar jala, lalu bongkar ikan di dermaga",
      workLabel: "Menebar & menarik jala…",
      work: "fish",
      works: ["give", "fish", "fish", "fish", "drop"],
      workT: 4.5,
      reward: 90,
      rep: 2,
      carry: [null, "rod", "fish", "fish", "fish", "fish"],
    },
    {
      id: "siduri",
      name: "Urusan Istana Siduri",
      giver: "Siduri",
      // REVISI v27: quest Siduri diberikan di KAKI TANGGA AGUNG (Siduri turun menemui pemain yang dihadang penjaga)
      // REVISI v28: talam diantar ke PRAJURIT JAGA LUAR (kaki tangga agung & jembatan parit kiri-kanan) — rakyat biasa
      //  tidak lagi naik ke aula singgasana hanya karena membawa hidangan.
      at: SIDURI_MEET,
      steps: [
        settle(ZIG.stair.f0 + 4, ZIG.stair.w + 3.4),
        settle(-6.7, MOAT.o + 5.5),
        settle(6.7, -(MOAT.o + 5.5)),
      ],
      stepLabel: "Antar talam hidangan ke prajurit jaga luar",
      hint: "Sajikan talam hidangan ke prajurit jaga di kaki tangga agung & jembatan parit istana (pilar cahaya biru)",
      workLabel: "Menyajikan hidangan…",
      work: "serve",
      workT: 1.6,
      reward: 70,
      rep: 2,
      carry: ["tray", "tray", "tray", null],
    },
    {
      id: "bakery",
      name: "Antar Roti Kedai Siduri",
      giver: "Juru Masak Kedai Siduri",
      at: bakeAt,
      steps: bakeHomes,
      stepLabel: "Antar roti & hidangan kedai ke rumah warga",
      hint: "Bawa talam roti hangat dari kedai Siduri ke pintu rumah warga bertanda pilar cahaya biru",
      workLabel: "Menyerahkan roti hangat…",
      work: "serve",
      workT: 1.4,
      reward: 50,
      carry: [...bakeHomes.map(() => "tray" as const), null],
    },
    {
      id: "letter",
      name: "Kirim Lempeng Surat",
      giver: "Juru Tulis Nabu-ahhe",
      at: settle(WALL_R - 24, 9),
      steps: [posts[1]!, posts[2]!, posts[posts.length - 1]!],
      stepLabel: "Antar lempeng surat ke penjaga gerbang",
      hint: "Antar lempeng tanah liat bertulis paku ke penjaga gerbang kota bertanda pilar cahaya biru",
      workLabel: "Menyerahkan lempeng surat…",
      work: "give",
      workT: 1.3,
      reward: 65,
      carry: ["tablet", "tablet", "tablet", null],
    },
    {
      id: "water",
      name: "Pembawa Air Kanal",
      giver: "Pembawa Air Ninlil",
      at: giverDock,
      steps: [dock, ...waterHomes],
      works: ["fill", ...waterHomes.map(() => "drop" as const)],
      stepLabel: "Isi kendi di kanal & antar ke rumah warga",
      hint: "Isi kendi di dermaga kanal, lalu antar air ke rumah warga bertanda pilar cahaya biru",
      workLabel: "Mengisi / menuang air kendi…",
      work: "fill",
      workT: 1.8,
      reward: 45,
      carry: ["jar", "jar", "jar", null].slice(0, waterHomes.length + 2) as (CarryKind | null)[],
    },
    {
      id: "torch",
      name: "Periksa Obor Malam",
      giver: "Penjaga Obor Ur-Nanshe",
      at: settle(WALL_R - 20, -16),
      steps: torches,
      stepLabel: "Nyalakan anglo di jalur tembok",
      hint: "Bawa obor & nyalakan anglo di sepanjang jalan tembok kota bertanda pilar cahaya biru",
      workLabel: "Menyalakan anglo…",
      work: "light",
      workT: 1.5,
      reward: 50,
      carry: [...torches.map(() => "torch" as const), null],
    },
    {
      id: "weave",
      name: "Bantu Tenun & Rempah Pasar",
      giver: "Penenun Ama-gestin",
      at: front(1),
      steps: [front(6), front(10), front(15)],
      stepLabel: "Kumpulkan kain tenun & rempah di kios",
      hint: "Kumpulkan gulungan kain & kantong rempah di kios pasar bertanda pilar cahaya biru",
      workLabel: "Mengumpulkan barang…",
      work: "gather",
      workT: 1.4,
      reward: 45,
      carry: [null, "bundle", "bundle", "bundle"],
    },
  ];
  // rumah pribadi: rumah terdekat dari ujung pasar yang pintunya menghadap jalan
  let best = LY.houses[0]!,
    bd = Infinity;
  const want: [number, number] = [MARKET_AVE.f0 - 8, 30];
  for (const h of LY.houses) {
    const [df, ds] = doorOf(h);
    const d = dist2(want, h.f, h.s);
    if (d < bd && walkable(df, ds)) {
      bd = d;
      best = h;
    }
  }
  const door = doorOf(best);
  // REVISI v28: RUMAH MEWAH = rumah terluas di lingkar dalam (dekat alun-alun istana) yang pintunya bisa dipijak
  let lux = LY.houses[0]!,
    la = -1;
  for (const h of LY.houses) {
    if (h === best) continue;
    const r = Math.hypot(h.f, h.s);
    if (r < CANAL.r1 + 14 || r > 175) continue;
    const [df, ds] = doorOf(h);
    if (!walkable(df, ds)) continue;
    const area = h.w * h.d;
    if (area > la) {
      la = area;
      lux = h;
    }
  }
  const seller = settle(
    door[0] + Math.cos(best.yaw + PI / 2) * 3,
    door[1] + Math.sin(best.yaw + PI / 2) * 3,
  );
  // REVISI v30: PENGHUNI — lokasi santai yang cocok (pasar, taman kanal, halaman istana, area latihan, meja batu)
  const qAt = (id: QuestId) => quests.find((q) => q.id === id)!.at;
  const off = (p: [number, number], df: number, ds: number) => settle(p[0] + df, p[1] + ds);
  const ringPt = (a: number, r: number): [number, number] => settle(Math.cos(a) * r, Math.sin(a) * r);
  const train = ringPt(PI / 8 + 0.06, 168);
  const court: [number, number] = [MOAT.o + 7, 0];
  const residents: Resident[] = [
    { id: "anastasya", name: "Anastasya", hero: 0, at: off(front(10), 0, 1.8), face: front(10), act: "idle", rom: true },
    { id: "rinnedottir", name: "Rinnedottir", hero: 1, at: off(dock, 3.5, 2.5), face: dock, act: "watch", rom: true },
    { id: "rukkha", name: "Rukkhadevata", hero: 8, at: off(dock, -3.5, -3), face: dock, act: "idle", rom: true },
    { id: "arthur", name: "Arthur", hero: 5, at: off(train, 0, 2.2), face: off(train, 0, -2.2), act: "train", rom: false },
    { id: "heracles", name: "Heracles", hero: 11, at: off(train, 0, -2.2), face: off(train, 0, 2.2), act: "train", rom: false },
    { id: "ali", name: "Ali", hero: 7, at: off(front(18), 1.5, -1.5), face: front(18), act: "idle", rom: false },
    { id: "ghost", name: "Ghost", hero: 6, at: off(torches[1]!, -3, 0), face: torches[1]!, act: "watch", rom: false },
    { id: "capitano", name: "Il Capitano", hero: 2, at: settle(court[0], court[1] + 16), face: [0, 16], act: "watch", rom: false },
    { id: "pierro", name: "Pierro", hero: 3, at: settle(court[0], court[1] - 16), face: [court[0] + 6, -16], act: "read", rom: false },
    { id: "xbalaque", name: "Xbalaque", hero: 10, at: off(band(0, 1.4, 0.15), 0, 0), face: band(0, 1.46, 0.5), act: "watch", rom: false },
    { id: "ninsun", name: "Ninsun", hero: null, at: off(qAt("vendor"), 1.2, 1.6), face: qAt("vendor"), act: "idle", rom: true },
    { id: "ninlil", name: "Ninlil", hero: null, at: off(qAt("water"), -1.2, 1.6), face: qAt("water"), act: "idle", rom: true },
    { id: "amagestin", name: "Ama-gestin", hero: null, at: off(qAt("weave"), 1.4, -1.4), face: qAt("weave"), act: "idle", rom: true },
  ];
  // REVISI v32 (HERO PENGHUNI BEBAS BERJALAN): pekerjaan, rumah masing-masing (pintu rumah terdekat dari tempat kerja,
  //  tak ada dua penghuni serumah) & tempat santai siang — sebagian keluar gerbang ke padang pasir / tepi Efrat.
  const outFront = (df: number, ds: number) => settle(WALL_R + df, ds);
  const JOBS: Record<string, { role: string; out: [number, number] | null }> = {
    anastasya: { role: "Pedagang Permata di Pasar", out: off(dock, 2, -5) },
    rinnedottir: { role: "Syahbandar Dermaga Kanal", out: bank(0.42) },
    rukkha: { role: "Tabib & Perawat Taman Kota", out: bank(-0.62) },
    arthur: { role: "Komandan Prajurit Uruk", out: outFront(24, 9) },
    heracles: { role: "Pelatih Prajurit", out: front(14) },
    ali: { role: "Saudagar Kafilah Rempah", out: outFront(40, -12) },
    ghost: { role: "Penjaga Menara Tembok", out: null },
    capitano: { role: "Komandan Pengawal Istana", out: off(train, 4, 0) },
    pierro: { role: "Pejabat Juru Tulis Istana", out: front(4) },
    xbalaque: { role: "Petani Ladang Luar Tembok", out: bank(1.25) },
    ninsun: { role: "Penjual Buah di Pasar", out: null },
    ninlil: { role: "Pengangkut Air Kanal", out: null },
    amagestin: { role: "Penenun Kain", out: null },
  };
  const taken: [number, number][] = [];
  residents.forEach((r, i) => {
    const j = JOBS[r.id];
    if (!j) return;
    r.role = j.role;
    // REVISI v37: wanita kota (pemberi tugas) kini juga PULANG di luar jam kerja (06.00–18.30 di kiosnya; malam di rumah)
    if (r.hero === null) {
      r.plan = { id: r.id, home: null, work: r.at, out: null, shift: ((i * 0.37) % 1) * 1.2 };
      return;
    }
    const h = housesNear(r.at, 6, 0, 10).find((d) => !taken.some((q) => dist2(q, d[0], d[1]) < 36)) ?? null;
    if (h) taken.push(h);
    r.plan = { id: r.id, home: h, work: r.at, out: j.out, shift: ((i * 0.37) % 1) * 1.2 };
  });
  _places = {
    residents,
    quests,
    seller,
    door: settle(door[0], door[1]),
    doorLux: settle(...doorOf(lux)),
    posts,
    gateIn: settle(WALL_R - 16, 0),
    gateOut: settle(WALL_R + 34, 0),
    foot: settle(SIDURI_MEET[0], SIDURI_MEET[1]),
    torches,
  };
  return _places;
}

// ---------------------------------------------------------------- KERUMUNAN (dilaporkan scene tiap frame)
/** posisi dunia warga yang sedang terlihat (x0,z0,x1,z1,…) — ditulis urukLife, dibaca simulasi */
export const civicCrowd = { n: 0, xz: new Float32Array(512) };
export function setCivicCrowd(xz: ArrayLike<number>, n: number) {
  const m = Math.min(n, civicCrowd.xz.length >> 1);
  for (let i = 0; i < m * 2; i++) civicCrowd.xz[i] = xz[i]!;
  civicCrowd.n = m;
}
/** jumlah warga dalam radius r (opsional hanya di depan arah yaw) */
export function crowdNear(x: number, z: number, r: number, yaw?: number): number {
  let c = 0;
  const fx = yaw === undefined ? 0 : Math.sin(yaw),
    fz = yaw === undefined ? 0 : Math.cos(yaw);
  for (let i = 0; i < civicCrowd.n; i++) {
    const dx = civicCrowd.xz[i * 2]! - x,
      dz = civicCrowd.xz[i * 2 + 1]! - z,
      d2 = dx * dx + dz * dz;
    if (d2 > r * r) continue;
    if (yaw !== undefined && d2 > 0.6 && dx * fx + dz * fz < 0) continue;
    c++;
  }
  return c;
}

/** posisi dunia prajurit patroli yang sedang berjalan (ditulis urukLife) — ikut mengejar pada hukuman level 2 */
export const civicSoldiers = { n: 0, xz: new Float32Array(160) };
export function setCivicSoldiers(xz: ArrayLike<number>, n: number) {
  const m = Math.min(n, civicSoldiers.xz.length >> 1);
  for (let i = 0; i < m * 2; i++) civicSoldiers.xz[i] = xz[i]!;
  civicSoldiers.n = m;
}

// ---------------------------------------------------------------- TAMPILAN untuk scene (dibaca urukLife / entities)
export type HeroPose =
  | "carry"
  | "tray"
  | "harvest"
  | "fish"
  | "drop"
  | "serve"
  | "sit"
  | "sleep"
  | "bound"
  | "kneel"
  | "give"
  | "fill"
  | "light"
  | "gather"
  /** REVISI v36: duduk mendayung di perahu kerja malam & duduk menebar jala (bukan berjalan / memancing) */
  | "row"
  | "net"
  | null;
export const civicView: {
  /** semua penjaga/prajurit pengejar & penahan (run < 0 = berdiri menahan) */
  guards: { x: number; z: number; yaw: number; run: number }[];
  enk: { x: number; z: number; yaw: number; t: number; px: number; pz: number } | null;
  /** Gilgamesh menghukum: posisi raja (melayang), waktu hukuman, posisi pemain */
  gil: { x: number; z: number; yaw: number; t: number; px: number; pz: number } | null;
  house: [number, number] | null;
  givers: { x: number; z: number; on: boolean }[];
  seller: [number, number] | null;
  /** pose & barang bawaan karakter pemain */
  hero: { pose: HeroPose; carry: CarryKind | null; k: number; t: number };
  /** penanda tujuan quest (pilar cahaya) & posisi pemain (panah penunjuk di tanah) */
  target: [number, number] | null;
  me: [number, number];
  /** Siduri turun menemui pemain di kaki tangga */
  siduri: { x: number; z: number; yaw: number; t: number } | null;
  /** hadiah Raja (hujan emas kecil) */
  gift: { x: number; z: number; t: number } | null;
  /** posisi tempat duduk / tidur di depan rumah */
  rest: { x: number; z: number; yaw: number; sleep: boolean } | null;
  /** REVISI v28: pintu rumah mewah (bila dimiliki) */
  houseLux: [number, number] | null;
  /** REVISI v28: anglo jalur tembok (menyala = sudah diperiksa hari ini) */
  torches: { x: number; z: number; on: boolean }[];
  /** REVISI v28: titik lempar pancing (dunia x, y, z) — pelampung selalu jatuh di air Sungai Eufrat */
  cast: [number, number, number] | null;
  /** REVISI v28: sedang di dalam rumah (tier) */
  home: 0 | 1 | 2;
  /** REVISI v30: reaksi sosial penghuni (menoleh, melambai, tersipu) + hati bila pacaran */
  rom: { id: string; mood: Mood; t: number; dating: boolean } | null;
  /** REVISI v30: penghuni dengan status pacaran (hati kecil di atas kepala) */
  dating: string[];
  /** REVISI v31: jam kota (0..24) selama Jelajah — −1 = tidak menjelajah (langit ikut pengaturan cuaca) */
  hour: number;
  /** REVISI v35: pemain sedang naik perahu kerja malam (posisi & arah perahu) */
  boat: { x: number; z: number; yaw: number } | null;
  /** REVISI v37: cuaca acak harian kota (0..1) — hujan penuh sehari / kabut pagi / kabut malam */
  rain: number;
  fog: number;
  /** REVISI v37: hari kota ke- (untuk cuaca) */
  day: number;
} = {
  guards: [],
  enk: null,
  gil: null,
  house: null,
  givers: [],
  seller: null,
  hero: { pose: null, carry: null, k: 0, t: 0 },
  target: null,
  me: [0, 0],
  siduri: null,
  gift: null,
  rest: null,
  houseLux: null,
  torches: [],
  cast: null,
  home: 0,
  rom: null,
  dating: [],
  hour: -1,
  boat: null,
  rain: 0,
  fog: 0,
  day: 0,
};
const _wx = { rain: 0, fog: 0 };

const _rp = blankPose();
/** REVISI v32: posisi penghuni (lokal kota) pada jam kota — sama untuk logika & tampilan */
export function residentAt(r: Resident, hour: number, o: ResidentPose = _rp): ResidentPose {
  if (r.plan) return residentPose(r.plan, hour, o);
  o.f = r.at[0];
  o.s = r.at[1];
  o.dirF = o.dirS = 0;
  o.moving = o.inside = false;
  o.phase = 2;
  return o;
}
/** REVISI v31: jam kota dari penghitung hari — hari dimulai pukul 06.00, satu hari kota = CIVIC.dayLen detik */
export function civicHour(c: { dayT: number }) {
  return (((6 + (c.dayT / CIVIC.dayLen) * 24) % 24) + 24) % 24;
}

/**
 * REVISI v39: LOMPAT WAKTU (Jelajah Uruk) — pemain memilih jam tujuan sendiri.
 *  Waktu selalu MAJU: jam yang sudah lewat hari ini = jam itu besok (hari +1, quest baru tersedia).
 *  Tidak bisa saat tidur / duduk / pindah ruangan / sedang dihukum. Mengembalikan teks banner (null = ditolak).
 */
export function civicSkipTo(c: CivicState, hour: number): string | null {
  if (!Number.isFinite(hour)) return null;
  if (c.mode === "sleep" || c.mode === "sit" || c.trans || c.punish) return null;
  const h = (((Math.round(hour * 2) / 2) % 24) + 24) % 24;
  const target = (((h - 6) / 24 + 1) % 1) * CIVIC.dayLen;
  let nextDay = false;
  if (target <= c.dayT + 1e-6) nextDay = true;
  c.dayT = target;
  if (nextDay) c.day++;
  c.dirty = true;
  const hh = `${String(Math.floor(h)).padStart(2, "0")}:${h % 1 ? "30" : "00"}`;
  return nextDay ? `WAKTU BERLALU — HARI KE-${c.day}, PUKUL ${hh}` : `WAKTU BERLALU — PUKUL ${hh}`;
}

// ---------------------------------------------------------------- SIMPAN / MUAT
export const CIVIC_KEY = "esa-uruk-civic-v1";
export function civicFresh(): CivicSave {
  return {
    gold: CIVIC.startGold,
    day: 1,
    dayT: 0,
    house: false,
    lux: false,
    banUntil: 0,
    done: {},
    rep: 0,
    fb: 0,
    honors: 0,
  };
}
export function loadCivic(): CivicSave {
  try {
    if (typeof localStorage === "undefined") return civicFresh();
    const raw = JSON.parse(localStorage.getItem(CIVIC_KEY) ?? "null") as
      (Partial<CivicSave> & { v?: number }) | null;
    if (!raw || typeof raw !== "object") return civicFresh();
    const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);
    const done: Partial<Record<QuestId, number>> = {};
    for (const k of QUEST_IDS) {
      const v = (raw.done as Record<string, unknown> | undefined)?.[k];
      if (typeof v === "number") done[k] = v;
    }
    // simpanan lama (sebelum v27, dana awal 30): naikkan sekali ke dana awal baru 1000 shekel
    const g0 = Math.max(0, Math.floor(num(raw.gold, CIVIC.startGold)));
    return {
      gold: raw.v === 27 ? g0 : Math.max(g0, CIVIC.startGold),
      day: Math.max(1, Math.floor(num(raw.day, 1))),
      dayT: Math.max(0, num(raw.dayT, 0)),
      house: raw.house === true,
      lux: raw.lux === true,
      banUntil: Math.max(0, num(raw.banUntil, 0)),
      done,
      rep: Math.max(0, Math.floor(num(raw.rep, 0))),
      fb: Math.max(0, Math.floor(num(raw.fb, 0))),
      honors: Math.max(0, Math.min(CIVIC.honors.length, Math.floor(num(raw.honors, 0)))),
    };
  } catch {
    return civicFresh();
  }
}
export function saveCivic(s: CivicSave) {
  try {
    if (typeof localStorage === "undefined") return;
    const { gold, day, dayT, house, lux, banUntil, done, rep, fb, honors } = s;
    localStorage.setItem(
      CIVIC_KEY,
      JSON.stringify({
        v: 27,
        gold,
        day,
        dayT: Math.round(dayT),
        house,
        lux,
        banUntil,
        done,
        rep,
        fb,
        honors,
      }),
    );
  } catch {
    /* penyimpanan penuh / diblokir */
  }
}
export function newCivic(save: CivicSave = loadCivic()): CivicState {
  const c: CivicState = {
    ...save,
    done: { ...save.done },
    wanted: 0,
    heat: 0,
    heatT: 0,
    escT: 99,
    probation: 0,
    chasers: [],
    punish: null,
    quest: null,
    work: null,
    mode: "walk",
    modeT: 0,
    offCd: 0,
    stealCd: 0,
    atkHeld: 0,
    atkPrev: false,
    saveT: 0,
    dirty: false,
    meet: -1,
    repT: 0,
    summon: false,
    audience: false,
    exitPass: false,
    lastOk: null,
    blockCd: 0,
    giftT: -1,
    home: 0,
    trans: null,
    tp: null,
    tpFrom: null,
    rom: loadRomance(),
    romFx: null,
  };
  c.summon = kingSummons(c);
  return c;
}

// ---------------------------------------------------------------- ATURAN
export const inCity = (x: number, z: number, pad = 0) => {
  const [f, s] = toLocal(x, z);
  return Math.hypot(f, s) < WALL_R + pad;
};
export const banLeft = (c: CivicSave, now: number) => Math.max(0, c.banUntil - now);
const onTop = (x: number, z: number) => exploreFloor(x, z) > PALACE.floorY - 3;
const near = (pt: [number, number], x: number, z: number, r: number = CIVIC.talkR) => {
  const [f, s] = toLocal(x, z);
  return dist2(pt, f, s) < r * r;
};
const questDef = (id: QuestId) => civicPlaces().quests.find((q) => q.id === id)!;
/** REVISI v30: target sosial terdekat (penghuni bisa didekati / Siduri saat menemui pemain) */
export function romNearId(c: CivicState, x: number, z: number): string | null {
  if (c.home) return null;
  const P = civicPlaces();
  let best: string | null = null,
    bd = 3.2 * 3.2;
  const [f, s] = toLocal(x, z);
  const hr = civicHour(c);
  for (const r of P.residents) {
    if (!r.rom) continue;
    const ps = residentAt(r, hr);
    if (ps.inside) continue;
    const d = dist2([ps.f, ps.s], f, s);
    if (d < bd) {
      bd = d;
      best = r.id;
    }
  }
  if (!best && c.meet >= 0 && near(P.foot, x, z, 7)) best = "siduri";
  return best;
}
export const questDoneToday = (c: CivicState, id: QuestId) => c.done[id] === c.day;
/** prestasi berikut yang siap dihadiahkan Raja (null = belum cukup reputasi) */
export function nextHonor(c: CivicSave) {
  const h = CIVIC.honors[c.honors];
  return h && c.rep >= h.rep ? h : null;
}
/** REVISI v28: prestasi tinggi (mulai "Sahabat Uruk") → panggilan resmi Raja ke aula singgasana */
export const kingSummons = (c: CivicSave) =>
  nextHonor(c) !== null && c.honors >= CIVIC.audienceFrom;
/** REVISI v28: prestasi awal ("Warga Teladan") cukup diberikan Siduri di kaki tangga — tanpa naik ke istana */
export const siduriHonor = (c: CivicSave) => nextHonor(c) !== null && c.honors < CIVIC.audienceFrom;
export const honorTitle = (c: CivicSave) =>
  c.honors > 0 ? CIVIC.honors[c.honors - 1]!.title : "Warga Biasa";

/** REVISI v27: area istana yang dijaga ketat (ziggurat & tangga agung di atas beberapa anak tangga pertama) */
export function palaceRestricted(x: number, z: number) {
  const [f, s] = toLocal(x, z);
  const T = ZIG.tiers[0]!.half;
  const zone =
    (f > -T - 2 && f < 58 && Math.abs(s) < T + 2) ||
    (Math.abs(s) < ZIG.stair.w + 1.5 && f > 0 && f < ZIG.stair.f0 + 1);
  if (!zone) return false;
  const y = exploreFloor(x, z);
  return y < BLOCK && y > CY + 3;
}
/** boleh naik ke istana?
 *  REVISI v28: HANYA warga berreputasi tinggi yang dipanggil resmi oleh Raja (lewat Siduri), atau sedang turun setelah
 *  menghadap. Mengambil quest Siduri TIDAK lagi membuka tangga agung — rakyat biasa dilarang ke ruang singgasana. */
export const palaceAllowed = (c: CivicState) =>
  c.wanted === 0 &&
  !c.punish &&
  (c.exitPass || (c.rep >= CIVIC.honors[CIVIC.audienceFrom]!.rep && (c.audience || c.summon)));

/** PENJAGA ISTANA: dorong kembali pemain yang naik tanpa izin (dipanggil engine setelah langkah) */
export function civicPalacePush(c: CivicState | null | undefined, x: number, z: number) {
  if (!c) return null;
  const r = palaceRestricted(x, z);
  if (!r) {
    c.exitPass = false;
    c.lastOk = [x, z];
    return null;
  }
  if (palaceAllowed(c)) {
    c.lastOk = [x, z];
    return null;
  }
  const back = c.lastOk ?? W2(civicPlaces().foot);
  return { to: back, say: c.blockCd <= 0 ? ((c.blockCd = 4), true) : false };
}
export const PALACE_BLOCK_TEXT =
  'PENJAGA ISTANA: "Berhenti! Rakyat biasa dilarang naik ke singgasana. Temui Siduri di kaki tangga."';

/** cek pandangan: tembok/bangunan di antara dua titik memutus pandangan (pemain bisa SEMBUNYI) */
function sight(ax: number, az: number, bx: number, bz: number) {
  const d = Math.hypot(bx - ax, bz - az),
    n = Math.min(40, Math.ceil(d / 1.6));
  for (let i = 1; i < n; i++) {
    const u = i / n;
    if (exploreFloor(ax + (bx - ax) * u, az + (bz - az) * u) >= BLOCK) return false;
  }
  return true;
}
function mkChaser(x: number, z: number, px: number, pz: number): Chaser {
  return {
    x,
    z,
    yaw: Math.atan2(px - x, pz - z),
    t: 0,
    lost: 0,
    lx: px,
    lz: pz,
    seen: true,
    los: 0,
  };
}
/** titik muncul pengejar: sumber (pos/prajurit) ditarik paling jauh `max` m dari pemain */
function spawnFrom(src: [number, number], f: number, s: number, max: number) {
  const dd = Math.hypot(src[0] - f, src[1] - s) || 1;
  const k = dd > max ? max / dd : 1;
  return toWorld(f + (src[0] - f) * k, s + (src[1] - s) * k);
}

/** catat pelanggaran — naikkan status buronan & mulai hukuman yang sesuai */
export function civicOffense(
  c: CivicState,
  kind: "assault" | "theft" | "skill",
  x: number,
  z: number,
  out?: CivicOut,
) {
  if (c.punish?.by === "gilgamesh") return;
  const say = (t: string) => out && (out.banner = t);
  c.work = null;
  c.meet = -1;
  c.audience = false;
  if (c.quest?.id === "siduri") c.quest = null;
  c.rep = Math.max(0, c.rep - 1);
  // REVISI v30: merusuh menurunkan kepercayaan semua kenalan (saksi terdekat paling kecewa) — tidak pernah menaikkan
  romanceOffense(c.rom, romNearId(c, x, z));
  c.romFx = null;
  c.heatT = 0;
  c.dirty = true;
  // HUKUMAN 4 — masih melawan saat diikat Enkidu / dalam masa percobaan → GILGAMESH sendiri turun
  if (c.punish?.by === "enkidu" || c.probation > 0) {
    c.wanted = 3;
    c.chasers = [];
    const [f, s] = toLocal(x, z);
    const a = Math.atan2(-s, -f); // raja muncul dari arah istana
    const [ax, az] = toWorld(f + Math.cos(a) * 13, s + Math.sin(a) * 13);
    c.punish = { by: "gilgamesh", t: 0, dur: CIVIC.gilT, x, z, ax, az, stage: 0 };
    return;
  }
  // pukulan beruntun dalam 4 dtk setelah tingkat naik dihitung satu pelanggaran (memberi kesempatan kabur)
  if (c.escT < 4 && c.wanted > 0) return;
  c.escT = 0;
  c.heat += 1;
  // HUKUMAN 3 — ENKIDU: rantai surgawi dari segala arah (pasti kena) — pelanggaran ke-3, atau melawan saat ditahan
  if (c.punish || c.heat >= CIVIC.heatEnkidu) {
    c.wanted = 2;
    c.chasers = [];
    const [f, s] = toLocal(x, z);
    const [ax, az] = toWorld(f + 6, s + 2);
    c.punish = { by: "enkidu", t: 0, dur: CIVIC.enkiduT, x, z, ax, az, stage: 0 };
    return;
  }
  const [f, s] = toLocal(x, z);
  // HUKUMAN 2 — sudah dikejar / catatan buruk 2: SEMUA prajurit pos & patroli sekitar ikut mengejar
  if (c.wanted >= 1 || c.heat >= 2) {
    c.wanted = 2;
    const src: [number, number, number][] = [];
    for (const p of civicPlaces().posts) src.push([p[0], p[1], dist2(p, f, s)]);
    for (let i = 0; i < civicSoldiers.n; i++) {
      const lp = toLocal(civicSoldiers.xz[i * 2]!, civicSoldiers.xz[i * 2 + 1]!);
      src.push([lp[0], lp[1], dist2(lp, f, s)]);
    }
    src.sort((a, b) => a[2] - b[2]);
    const keep = c.chasers.slice(0, 2);
    c.chasers = keep;
    for (const p of src) {
      if (c.chasers.length >= CIVIC.squadN) break;
      if (p[2] < 12 * 12) continue;
      const [gx, gz] = spawnFrom([p[0], p[1]], f, s, 22 + c.chasers.length * 3);
      if (exploreFloor(gx, gz) >= BLOCK) continue;
      if (c.chasers.some((q) => (q.x - gx) ** 2 + (q.z - gz) ** 2 < 4)) continue;
      c.chasers.push(mkChaser(gx, gz, x, z));
    }
    say('KOMANDAN: "Semua prajurit — kepung dia!" — SEMBUNYI DI BALIK BANGUNAN UNTUK LOLOS');
    return;
  }
  // HUKUMAN 1 — 1 penjaga dari pos terdekat mengejar (lebih lambat → bisa kabur atau sembunyi)
  c.wanted = 1;
  let best = civicPlaces().posts[0]!,
    bd = Infinity;
  for (const p of civicPlaces().posts) {
    const d = dist2(p, f, s);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  const [gx, gz] = spawnFrom(best, f, s, 20);
  c.chasers = [mkChaser(gx, gz, x, z)];
  say(
    kind === "theft"
      ? 'PENJAGA: "Pencuri! Berhenti di situ!" — LARI / SEMBUNYI'
      : kind === "skill"
        ? 'PENJAGA: "Dilarang memakai jurus di tengah warga!" — LARI / SEMBUNYI'
        : 'WARGA: "Tolong! Penjaga!" — LARI ATAU SEMBUNYI DARI PENJAGA',
  );
}

/** langkah pengejar: lurus ke target, menyusuri dinding bila terhalang */
function guardStep(ch: Chaser, tx: number, tz: number, sp0: number, dt: number) {
  const dx = tx - ch.x,
    dz = tz - ch.z,
    d = Math.hypot(dx, dz) || 1;
  const sp = sp0 * dt;
  const base = Math.atan2(dx, dz);
  for (const off of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {
    const a = base + off,
      nx = ch.x + Math.sin(a) * Math.min(sp, d),
      nz = ch.z + Math.cos(a) * Math.min(sp, d);
    if (exploreFloor(nx, nz) < BLOCK || exploreFloor(ch.x, ch.z) >= BLOCK) {
      ch.x = nx;
      ch.z = nz;
      ch.yaw = a;
      return;
    }
  }
  ch.yaw = base; // terhalang: diam menunggu (tidak menembus tembok)
}

const W2 = (p: [number, number]) => toWorld(p[0], p[1]);
/** REVISI v28: arah dunia (yaw) dari titik (x, z) menuju garis tengah Sungai Eufrat terdekat */
export function riverYaw(x: number, z: number) {
  const [f, s] = toLocal(x, z);
  const a = Math.atan2(s, f),
    r = ringR(a);
  const [tx, tz] = toWorld(Math.cos(a) * r, Math.sin(a) * r);
  return Math.atan2(tx - x, tz - z);
}
/** REVISI v28: titik jatuh pelampung — di permukaan air sungai, di depan pemain ke arah tengah sungai */
export function fishCast(x: number, z: number): [number, number, number] {
  const [f, s] = toLocal(x, z);
  const a = Math.atan2(s, f),
    r = ringR(a);
  const [tx, tz] = toWorld(Math.cos(a) * r, Math.sin(a) * r);
  const d = Math.hypot(tx - x, tz - z) || 1,
    k = Math.min(d - 3, 7.5) / d;
  return [x + (tx - x) * k, -0.5, z + (tz - z) * k];
}
/** REVISI v28: ruang rumah yang sedang ditempati */
export const homeRoomOf = (c: CivicState): HomeRoom | null => (c.home ? HOMES[c.home - 1]! : null);
/** berdiri dari kasur / kursi → pindah ke titik berdiri di sampingnya */
function standUp(c: CivicState) {
  const H = homeRoomOf(c);
  if (!H) return;
  const at = c.tpFrom === "sleep" ? H.bedAt : H.seatAt;
  const [x, z] = homeWorld(H, at[0], at[1]);
  const sp = c.tpFrom === "sleep" ? H.bed : H.seat;
  const [sx, sz] = homeWorld(H, sp.u, sp.v);
  c.tp = { x, z, y: null, yaw: Math.atan2(x - sx, z - sz) };
  c.tpFrom = null;
}
const GIL_LINES = [
  { t: 0, text: 'GILGAMESH: "Zasshu! Serangga rendahan berani mengotori kota milik-Ku?"' },
  { t: 2.4, text: 'GILGAMESH: "Kau bahkan tak layak menatap-Ku. Berlututlah — Enkidu!"' },
  { t: 4.6, text: 'GILGAMESH: "Tenggelamlah dalam harta-Ku — GATE OF BABYLON!"' },
];
const ENK_LINES = [
  { t: 0, text: 'ENKIDU: "Cukup. Kekacauanmu berakhir di sini."' },
  { t: 1.3, text: "ENKIDU — RANTAI SURGAWI MENGIKATMU DARI SEGALA ARAH!" },
];

/** 1 langkah simulasi kota (dipanggil engine tiap frame selama Jelajah) */
export function civicStep(c: CivicState, inp: CivicInput, dt: number): CivicOut {
  const out: CivicOut = {
    tele: null,
    lock: false,
    banner: null,
    slept: false,
    face: null,
    teleY: null,
    teleYaw: null,
  };
  const { x, z } = inp;
  // REVISI v35: pengaman perahu — quest perahu batal/dihukum → turun ke dermaga; quest perahu tanpa perahu → ulang naik
  if (boatRide() && !(c.quest?.id === "boat" && c.quest.i >= 1 && c.quest.i < questDef("boat").steps.length)) {
    setBoatRide(false);
    out.tele = W2(questDef("boat").steps[0]!);
  } else if (!boatRide() && c.quest?.id === "boat" && c.quest.i >= 1 && c.quest.i < questDef("boat").steps.length)
    c.quest.i = 0;
  // REVISI v28: layar transisi MASUK / KELUAR RUMAH (gelap ±0.4 dtk → pindah → terang ±0.4 dtk)
  if (c.trans) {
    const tr = c.trans;
    tr.t += dt;
    out.lock = true;
    if (!tr.moved && tr.t >= CIVIC.fadeT / 2) {
      tr.moved = true;
      c.home = tr.home;
      out.tele = tr.to;
      out.teleYaw = tr.yaw;
      out.banner = tr.home
        ? `${HOMES[tr.home - 1]!.name.toUpperCase()} — KASUR: TIDUR · KURSI: DUDUK SANTAI`
        : null;
    }
    if (tr.t >= CIVIC.fadeT) c.trans = null;
  }
  // pindah posisi tertunda (duduk di kursi / berbaring di kasur / berdiri lagi)
  if (c.tp) {
    out.tele = [c.tp.x, c.tp.z];
    out.teleY = c.tp.y;
    out.teleYaw = c.tp.yaw;
    c.tp = null;
  }
  c.offCd = Math.max(0, c.offCd - dt);
  c.stealCd = Math.max(0, c.stealCd - dt);
  c.blockCd = Math.max(0, c.blockCd - dt);
  c.repT = Math.max(0, c.repT - dt);
  if (c.giftT >= 0) c.giftT = c.giftT > 4 ? -1 : c.giftT + dt;
  if (c.romFx) c.romFx = c.romFx.t > 6 ? null : { ...c.romFx, t: c.romFx.t + dt };
  // hari game
  c.dayT += dt;
  if (c.dayT >= CIVIC.dayLen) {
    c.dayT -= CIVIC.dayLen;
    c.day++;
    c.dirty = true;
    out.banner = `HARI KE-${c.day} DI URUK — QUEST KERJA BARU TERSEDIA`;
  }
  // larangan masuk kota sudah lewat
  if (c.banUntil && inp.now >= c.banUntil) {
    c.banUntil = 0;
    c.dirty = true;
    out.banner = "GERBANG URUK KEMBALI TERBUKA UNTUKMU";
  }
  // catatan buruk memudar bila berkelakuan baik
  c.escT += dt;
  if (!c.wanted && !c.punish && c.heat > 0) {
    c.heatT += dt;
    if (c.heatT >= CIVIC.heatDecay) {
      c.heatT = 0;
      c.heat--;
    }
  }
  // tidur / duduk
  if (c.mode === "sleep") {
    c.modeT += dt;
    out.lock = true;
    if (c.modeT >= CIVIC.sleepT) {
      c.mode = "walk";
      c.modeT = 0;
      standUp(c);
      c.day++;
      c.dayT = 0;
      c.wanted = 0;
      c.heat = 0;
      c.probation = 0;
      c.dirty = true;
      out.slept = true;
      out.banner = `HARI KE-${c.day} — TENAGA PULIH, QUEST BARU TERSEDIA`;
    }
  } else if (c.mode === "sit") {
    c.modeT += dt;
    out.lock = true;
  }
  // pelanggaran dari input (hanya di dalam tembok kota)
  const rising = inp.attack && !c.atkPrev;
  c.atkPrev = inp.attack;
  const pn0 = c.punish;
  if (pn0 && pn0.by !== "gilgamesh" && pn0.t > 0.4 && (rising || inp.skill)) {
    // masih melawan saat ditahan / diikat → hukuman naik satu tingkat
    civicOffense(c, "assault", x, z, out);
  } else if (inCity(x, z) && c.mode === "walk" && !pn0 && c.offCd <= 0) {
    c.atkHeld = inp.attack ? c.atkHeld + dt : 0;
    let swing = rising;
    if (inp.attack && c.atkHeld > 0.55) {
      swing = true;
      c.atkHeld = 0;
    }
    if (swing && crowdNear(x, z, CIVIC.hitR, inp.yaw) > 0) {
      civicOffense(c, "assault", x, z, out);
      c.offCd = CIVIC.offenseCd;
    } else if (inp.skill && crowdNear(x, z, CIVIC.skillR) > 0) {
      civicOffense(c, "skill", x, z, out);
      c.offCd = CIVIC.offenseCd;
    }
  } else c.atkHeld = 0;
  // masa percobaan
  if (c.probation > 0 && !c.punish) c.probation = Math.max(0, c.probation - dt);
  // PENGEJARAN: pengejar melihat pemain → lari ke pemain; kehilangan pandangan → ke posisi terakhir lalu menyerah
  if (c.chasers.length && !c.punish) {
    const squad = c.wanted >= 2;
    const sp = squad ? CIVIC.squadSpeed : CIVIC.guardSpeed,
      loseD = squad ? CIVIC.squadLoseDist : CIVIC.loseDist,
      loseT = squad ? CIVIC.squadLoseT : CIVIC.loseT;
    const hidden = crowdNear(x, z, 2.6) >= 3; // menyelinap di tengah kerumunan
    let caught = false,
      allLost = true,
      longest = 0;
    for (const ch of c.chasers) {
      ch.t += dt;
      longest = Math.max(longest, ch.t);
      const d = Math.hypot(ch.x - x, ch.z - z);
      ch.los -= dt;
      if (ch.los <= 0) {
        ch.los = 0.25;
        ch.seen = d < loseD && (!hidden || d < 7) && sight(ch.x, ch.z + 0, x, z);
      }
      if (ch.seen) {
        ch.lost = 0;
        ch.lx = x;
        ch.lz = z;
      } else ch.lost += dt;
      if (ch.lost < loseT) allLost = false;
      guardStep(ch, ch.seen ? x : ch.lx, ch.seen ? z : ch.lz, ch.lost > 0 ? sp * 0.7 : sp, dt);
      if (d < CIVIC.catchR) caught = true;
    }
    if (caught) {
      c.punish = {
        by: squad ? "squad" : "guard",
        t: 0,
        dur: CIVIC.arrestT + (squad ? 1 : 0),
        x,
        z,
        ax: x,
        az: z,
        stage: 0,
      };
      out.banner = squad
        ? "PRAJURIT MENGEPUNGMU — DITAHAN & DIDENDA"
        : "PENJAGA MENANGKAPMU — DITAHAN SEBENTAR & DIDENDA";
    } else if (allLost || longest > CIVIC.chaseMax) {
      c.chasers = [];
      c.wanted = 0;
      out.banner = squad
        ? "KAMU LOLOS — PARA PRAJURIT KEHILANGAN JEJAKMU"
        : "KAMU BERHASIL KABUR — PENJAGA KEHILANGAN JEJAK";
    }
  }
  // hukuman
  const pn = c.punish;
  if (pn) {
    pn.t += dt;
    out.lock = true;
    const lines = pn.by === "gilgamesh" ? GIL_LINES : pn.by === "enkidu" ? ENK_LINES : [];
    while (pn.stage < lines.length && pn.t >= lines[pn.stage]!.t)
      out.banner = lines[pn.stage++]!.text;
    if (pn.t >= pn.dur) {
      c.punish = null;
      c.chasers = [];
      c.quest = null;
      if (pn.by === "guard" || pn.by === "squad") {
        const fine = Math.min(c.gold, (pn.by === "squad" ? 60 : 20) + c.heat * 10);
        c.gold -= fine;
        c.wanted = 0;
        out.tele = W2(civicPlaces().gateIn);
        out.banner = `DENDA ${fine} SHEKEL — DILEPAS DI GERBANG ISHTAR`;
      } else if (pn.by === "enkidu") {
        const fine = Math.floor(c.gold / 2);
        c.gold -= fine;
        c.wanted = 0;
        c.heat = 0;
        c.probation = CIVIC.probation;
        out.tele = W2(civicPlaces().gateIn);
        out.banner = `DENDA ${fine} SHEKEL — SEKALI LAGI, GILGAMESH YANG TURUN!`;
      } else {
        c.wanted = 0;
        c.heat = 0;
        c.probation = 0;
        c.rep = Math.max(0, c.rep - 3);
        c.banUntil = inp.now + CIVIC.banMs;
        out.tele = W2(civicPlaces().gateOut);
        out.banner = "GILGAMESH MENGUSIRMU — DILARANG MASUK URUK 5 MENIT";
      }
      c.dirty = true;
    }
  }
  // KERJA di titik tugas (pose kerja: memanen, memancing, menurunkan peti, menyajikan hidangan)
  if (c.work && !c.punish) {
    c.work.t += dt;
    out.lock = true;
    // REVISI v28: memancing → badan diputar halus menghadap tengah Sungai Eufrat (joran, tali & pelampung masuk ke air)
    if (c.work.kind === "fish") out.face = riverYaw(x, z);
    if (c.work.t >= c.work.dur && c.quest) {
      c.work = null;
      const q = questDef(c.quest.id);
      c.quest.i++;
      out.banner =
        c.quest.i < q.steps.length
          ? `${q.stepLabel.toUpperCase()} ${c.quest.i}/${q.steps.length} — LANJUT KE PILAR CAHAYA BERIKUTNYA`
          : `TUGAS SELESAI — KEMBALI KE ${q.giver.toUpperCase()}`;
      // REVISI v35: kerja perahu malam — naik perahu (langkah 1) & turun di dermaga (langkah terakhir)
      if (q.id === "boat" && c.quest.i === 1) {
        setBoatRide(true);
        const [bx, bz] = boatDock();
        out.tele = [bx, bz];
        out.teleY = BOAT_DECK_Y;
        out.teleYaw = riverYaw(bx, bz) + Math.PI / 2;
        out.banner = "NAIK PERAHU — DAYUNG KE PILAR CAHAYA DI SUNGAI EUFRAT & TEBAR JALA (1/3)";
      } else if (q.id === "boat" && c.quest.i === q.steps.length) {
        setBoatRide(false);
        out.tele = W2(q.steps[0]!);
        out.teleY = null;
        out.banner = `IKAN DIBONGKAR DI DERMAGA — KEMBALI KE ${q.giver.toUpperCase()}`;
      }
    } else if (!c.quest) c.work = null;
  } else if (c.quest && !c.punish) {
    // progres quest: tiba di titik tugas → mulai bekerja
    const q = questDef(c.quest.id);
    const okTop = !q.top || onTop(x, z);
    if (c.quest.i < q.steps.length) {
      if (okTop && near(q.steps[c.quest.i]!, x, z, 3.2)) {
        const kind = q.works?.[c.quest.i] ?? q.work;
        c.work = { kind, t: 0, dur: q.workT };
        if (kind === "fish") out.face = riverYaw(x, z);
      }
    } else if (near(q.at, x, z)) {
      c.gold += q.reward;
      c.done[q.id] = c.day;
      const fb = q.rep ?? 1;
      c.rep += fb;
      c.fb += fb;
      c.quest = null;
      c.dirty = true;
      const h = nextHonor(c);
      if (h && kingSummons(c) && !c.summon) {
        c.summon = true;
        out.banner = `SIDURI: "Reputasimu harum! Raja Gilgamesh memanggilmu secara resmi ke aula singgasana." — TEMUI SIDURI DI KAKI TANGGA`;
      } else if (h && siduriHonor(c) && q.id !== "siduri")
        out.banner = `SIDURI: "Warga memujimu! Temui aku di kaki tangga istana untuk penghargaan." +${q.reward} SHEKEL`;
      else
        out.banner = `${q.giver.toUpperCase()}: "TERIMA KASIH!" +${q.reward} SHEKEL · ★ +${fb} REPUTASI`;
    }
  }
  // Siduri turun & pergi bila pemain menjauh
  if (c.meet >= 0) {
    c.meet += dt;
    if (!near(civicPlaces().foot, x, z, 12) && !(c.quest?.id === "siduri")) c.meet = -1;
  }
  // kembali ke Siduri setelah tugas istana: Siduri otomatis turun lagi
  if (
    c.quest?.id === "siduri" &&
    c.quest.i >= questDef("siduri").steps.length &&
    near(civicPlaces().foot, x, z, 14) &&
    c.meet < 0
  )
    c.meet = 0;
  // simpan berkala
  c.saveT += dt;
  if (c.dirty || c.saveT > 10) {
    saveCivic(c);
    c.dirty = false;
    c.saveT = 0;
  }
  return out;
}

const nearThrone = (x: number, z: number) =>
  onTop(x, z) && near([PALACE.throne.f + 5, PALACE.throne.s], x, z, 9);

/** tombol aksi yang tersedia di dekat pemain */
export function civicOptions(c: CivicState, x: number, z: number): CivicOption[] {
  const o: CivicOption[] = [];
  if (c.punish || c.work || c.trans) return o;
  if (c.mode === "sit") return [{ id: "stand", label: "BERDIRI" }];
  if (c.mode === "sleep") return o;
  // REVISI v28: DI DALAM RUMAH — kasur (tidur), kursi (duduk santai), pintu (keluar)
  const H = homeRoomOf(c);
  if (H) {
    const at = (p: [number, number], r: number) => {
      const [wx, wz] = homeWorld(H, p[0], p[1]);
      return (wx - x) ** 2 + (wz - z) ** 2 < r * r;
    };
    if (at(H.bedAt, 2.6)) o.push({ id: "sleep", label: "TIDUR" });
    if (at(H.seatAt, 2.4)) o.push({ id: "sit", label: "DUDUK SANTAI" });
    if (at(H.exitAt, 2.6)) o.push({ id: "home:exit", label: "KELUAR RUMAH" });
    return o;
  }
  const P = civicPlaces();
  for (const q of P.quests) {
    if (q.id === "siduri") continue; // hanya lewat menu Siduri
    if (!near(q.at, x, z)) continue;
    if (c.quest?.id === q.id) continue;
    if (questDoneToday(c, q.id)) o.push({ id: "none", label: `${q.giver}: SUDAH CUKUP HARI INI` });
    else if (q.id === "boat" && !boatOpen(civicHour(c)))
      o.push({ id: "none", label: `${q.giver.toUpperCase()}: PERAHU BERANGKAT MALAM (${jobHoursLabel("fish")})` });
    // REVISI v37: pemberi quest PULANG di luar jam kerjanya → quest tidak tersedia
    else if (!questOpen(q.id, civicHour(c)))
      o.push({ id: "none", label: `${q.giver.toUpperCase()} SUDAH PULANG — BUKA ${jobHoursLabel(QUEST_JOB[q.id]!)}` });
    else if (!c.quest && c.wanted === 0)
      o.push({ id: `quest:${q.id}`, label: `KERJA: ${q.name.toUpperCase()} (+${q.reward})` });
  }
  // KAKI TANGGA AGUNG: dihadang penjaga → temui Siduri → quest / reputasi / menghadap Raja
  if (near(P.foot, x, z, 7)) {
    if (c.wanted > 0) o.push({ id: "none", label: "PENJAGA: PERGI, BURONAN!" });
    // REVISI v37: Siduri hanya melayani di jam kerja istana (kecuali ada panggilan resmi Raja)
    else if (c.meet < 0 && !c.summon && !questOpen("siduri", civicHour(c)))
      o.push({ id: "none", label: `PENJAGA: SIDURI SUDAH BERISTIRAHAT — KEMBALI ${jobHoursLabel("palace")}` });
    else if (c.meet < 0) o.push({ id: "siduri:call", label: "TEMUI SIDURI" });
    else {
      if (c.summon) o.push({ id: "siduri:audience", label: "MENGHADAP RAJA (PANGGILAN RESMI)" });
      if (siduriHonor(c)) o.push({ id: "siduri:honor", label: "TERIMA PENGHARGAAN SIDURI" });
      if (!c.quest && !questDoneToday(c, "siduri") && questOpen("siduri", civicHour(c)))
        o.push({
          id: "quest:siduri",
          label: `QUEST SIDURI: URUSAN ISTANA (+${questDef("siduri").reward})`,
        });
      else if (questDoneToday(c, "siduri") && c.quest?.id !== "siduri")
        o.push({ id: "none", label: "SIDURI: URUSAN ISTANA SUDAH SELESAI HARI INI" });
      o.push({ id: "siduri:rep", label: "LIHAT REPUTASI" });
      o.push({ id: "siduri:bye", label: "PAMIT" });
    }
  }
  // REVISI v30: INTERAKSI SOSIAL — ngobrol, puji/goda, hadiah, nyatakan perasaan, kencan (jeda ringan anti-spam)
  const rid = romNearId(c, x, z);
  if (rid) {
    if (c.wanted > 0) o.push({ id: "none", label: `${romTarget(rid)!.name.toUpperCase()} MENJAUHI BURONAN` });
    else o.push(...romanceOptions(c.rom, rid, Date.now(), c.gold));
  }
  if ((c.audience || c.summon) && nearThrone(x, z) && nextHonor(c))
    o.push({ id: "king:reward", label: "BERLUTUT & TERIMA HADIAH RAJA" });
  if (near(P.seller, x, z)) {
    if (!c.house)
      o.push({
        id: "buy",
        label:
          c.gold >= CIVIC.housePrice
            ? `BELI RUMAH (${CIVIC.housePrice} SHEKEL)`
            : `RUMAH ${CIVIC.housePrice} SHEKEL — EMAS KURANG`,
      });
    // REVISI v28: RUMAH MEWAH (tier 2) — mahal & butuh reputasi tinggi; terkunci bila reputasi belum cukup
    if (!c.lux)
      o.push(
        c.rep < CIVIC.luxRep
          ? {
              id: "none",
              label: `🔒 RUMAH MEWAH ${CIVIC.luxPrice} — BUTUH REPUTASI ★${CIVIC.luxRep} (★${c.rep})`,
            }
          : c.gold < CIVIC.luxPrice
            ? {
                id: "none",
                label: `RUMAH MEWAH ${CIVIC.luxPrice} SHEKEL — EMAS KURANG (${c.gold})`,
              }
            : { id: "buy:lux", label: `BELI RUMAH MEWAH (${CIVIC.luxPrice} SHEKEL)` },
      );
  }
  // REVISI v28: pintu rumah → MASUK RUMAH (tidur & duduk santai kini di dalam ruangan)
  const busy = c.wanted > 0 || c.chasers.length > 0;
  if (c.house && near(P.door, x, z, 4))
    o.push(
      busy
        ? { id: "none", label: "PENJAGA MENGAWASIMU — TAK BISA MASUK" }
        : { id: "home:enter", label: "MASUK RUMAH" },
    );
  if (c.lux && near(P.doorLux, x, z, 4))
    o.push(
      busy
        ? { id: "none", label: "PENJAGA MENGAWASIMU — TAK BISA MASUK" }
        : { id: "home:lux", label: "MASUK RUMAH MEWAH" },
    );
  // REVISI v37: pasar tutup (tak ada pedagang) → tidak ada yang bisa dicuri
  if (c.stealCd <= 0 && c.wanted < 2 && jobOpen("market", civicHour(c)) && inCity(x, z) && !onTop(x, z)) {
    const [f, s] = toLocal(x, z);
    if (urukLayout().stalls.some((st) => dist2([st.f, st.s], f, s) < 3.8 * 3.8))
      o.push({ id: "steal", label: "CURI DAGANGAN" });
  }
  return o;
}

/** arah dunia keluar dari pintu (menjauhi rumah) */
function doorYaw(door: [number, number]) {
  const [x, z] = W2(door);
  const [f, s] = door;
  const LY = urukLayout();
  let best = LY.houses[0]!,
    bd = Infinity;
  for (const h of LY.houses) {
    const d = (h.f - f) ** 2 + (h.s - s) ** 2;
    if (d < bd) {
      bd = d;
      best = h;
    }
  }
  const [hx, hz] = toWorld(best.f, best.s);
  return Math.atan2(x - hx, z - hz);
}

/** jalankan aksi tombol; kembalikan teks banner */
export function civicAct(c: CivicState, id: string, x: number, z: number): string | null {
  const ok = civicOptions(c, x, z).some((o) => o.id === id);
  if (!ok || id === "none") return null;
  if (id.startsWith("rom:")) {
    const [, tid, act] = id.split(":") as [string, string, RomAct];
    const r = romanceAct(c.rom, tid, act, Date.now(), c.gold);
    if (r.cost) {
      c.gold -= r.cost;
      c.dirty = true;
    }
    if (r.ok) c.romFx = { id: tid, mood: r.mood, t: 0 };
    return r.text || null;
  }
  if (id.startsWith("quest:")) {
    const q = questDef(id.slice(6) as QuestId);
    c.quest = { id: q.id, i: 0 };
    return `${q.giver.toUpperCase()}: "${q.hint}"`;
  }
  if (id === "home:enter" || id === "home:lux") {
    const tier = id === "home:lux" ? 2 : 1;
    const H = HOMES[tier - 1]!;
    c.trans = {
      t: 0,
      home: tier,
      to: homeWorld(H, H.spawn.u, H.spawn.v),
      yaw: H.spawn.yaw,
      moved: false,
    };
    return null;
  }
  if (id === "home:exit") {
    const door = c.home === 2 ? civicPlaces().doorLux : civicPlaces().door;
    c.trans = { t: 0, home: 0, to: W2(door), yaw: doorYaw(door), moved: false };
    return null;
  }
  if (id === "siduri:call") {
    c.meet = 0;
    return 'SIDURI: "Ada keperluan apa dengan istana? Katakan padaku."';
  }
  if (id === "siduri:rep") {
    c.repT = 7;
    return null;
  }
  if (id === "siduri:bye") {
    c.meet = -1;
    return 'SIDURI: "Semoga Uruk memberkatimu."';
  }
  if (id === "siduri:audience") {
    c.audience = true;
    return 'SIDURI: "Penjaga, beri jalan! Naiklah ke aula singgasana — Raja menunggumu."';
  }
  if (id === "siduri:honor") {
    const h = nextHonor(c);
    if (!h) return null;
    c.gold += h.gold;
    c.honors++;
    c.summon = kingSummons(c);
    c.giftT = 0;
    c.dirty = true;
    saveCivic(c);
    c.dirty = false;
    return `SIDURI: "Atas nama Raja, terimalah penghargaan ini." — GELAR "${h.title.toUpperCase()}" +${h.gold} SHEKEL`;
  }
  if (id === "king:reward") {
    const h = nextHonor(c);
    if (!h) return null;
    c.gold += h.gold;
    c.honors++;
    c.summon = kingSummons(c);
    c.audience = false;
    c.exitPass = true;
    c.giftT = 0;
    c.dirty = true;
    saveCivic(c);
    c.dirty = false;
    return `GILGAMESH: "Hmph, rakyat-Ku memujimu. Terimalah ini!" — GELAR "${h.title.toUpperCase()}" +${h.gold} SHEKEL`;
  }
  if (id === "buy") {
    if (c.gold < CIVIC.housePrice)
      return `EMAS KURANG — BUTUH ${CIVIC.housePrice} SHEKEL (KAMU PUNYA ${c.gold})`;
    c.gold -= CIVIC.housePrice;
    c.house = true;
    c.dirty = true;
    saveCivic(c);
    c.dirty = false;
    return "RUMAH DIBELI! PERGI KE PINTU RUMAHMU (TANDA RUMAH HIJAU) & TEKAN MASUK RUMAH";
  }
  if (id === "buy:lux") {
    if (c.rep < CIVIC.luxRep || c.gold < CIVIC.luxPrice) return null;
    c.gold -= CIVIC.luxPrice;
    c.lux = true;
    c.dirty = true;
    saveCivic(c);
    c.dirty = false;
    return "RUMAH MEWAH DIBELI! PINTUNYA DI LINGKAR DALAM DEKAT ALUN-ALUN ISTANA (TANDA RUMAH HIJAU)";
  }
  if (id === "sleep" || id === "sit") {
    const H = homeRoomOf(c);
    if (!H) return null;
    const sp = id === "sleep" ? H.bed : H.seat;
    const [sx, sz] = homeWorld(H, sp.u, sp.v);
    c.mode = id;
    c.modeT = 0;
    c.tpFrom = id;
    c.tp = { x: sx, z: sz, y: HOME_Y + sp.y, yaw: sp.yaw };
    return null;
  }
  if (id === "stand") {
    c.mode = "walk";
    c.modeT = 0;
    standUp(c);
    return null;
  }
  if (id === "steal") {
    const got = 8 + ((c.day * 7 + Math.floor(c.dayT)) % 8);
    c.gold += got;
    c.stealCd = CIVIC.stealCd;
    c.dirty = true;
    const out: CivicOut = {
      tele: null,
      lock: false,
      banner: null,
      slept: false,
      face: null,
      teleY: null,
      teleYaw: null,
    };
    civicOffense(c, "theft", x, z, out);
    return `+${got} SHEKEL CURIAN — ${out.banner ?? ""}`;
  }
  return null;
}

/** blokir masuk kota selama dilarang: dorong keluar ke luar tembok */
export function civicBanPush(
  c: CivicSave,
  x: number,
  z: number,
  now: number,
): [number, number] | null {
  if (banLeft(c, now) <= 0) return null;
  const [f, s] = toLocal(x, z);
  const r = Math.hypot(f, s),
    lim = WALL_R + 7;
  if (r >= lim) return null;
  const k = lim / Math.max(1e-3, r);
  return toWorld(f * k, s * k);
}

/** data ringkas untuk HUD Jelajah */
export interface CivicHud {
  gold: number;
  wanted: Wanted;
  ban: number;
  day: number;
  /** REVISI v31: jam kota 0..24 */
  hour: number;
  house: boolean;
  punish: Punish["by"] | null;
  mode: CivicState["mode"];
  quest: {
    name: string;
    label: string;
    hint: string;
    i: number;
    n: number;
    back: boolean;
    /** jarak ke tujuan (m) & arah dunia (rad, atan2(dx, dz)) */
    dist: number;
    dir: number;
  } | null;
  /** progres kerja di titik tugas */
  work: { label: string; k: number } | null;
  /** petunjuk saat belum ada quest: pemberi kerja terdekat */
  guide: { name: string; dist: number; dir: number } | null;
  options: CivicOption[];
  /** penanda peta (dunia x,z): q = pemberi quest, h = penjual/rumah, t = target quest, s = Siduri */
  marks: { x: number; z: number; k: "q" | "h" | "t" | "s" }[];
  /** panel reputasi & prestasi Siduri */
  rep: {
    rep: number;
    fb: number;
    title: string;
    next: { rep: number; title: string; gold: number } | null;
    summon: boolean;
  } | null;
  summon: boolean;
  /** pengejar: jumlah & apakah ada yang masih melihat pemain */
  chase: { n: number; seen: boolean } | null;
  /** REVISI v28: di dalam rumah (0 = di luar) · rumah mewah dimiliki */
  home: 0 | 1 | 2;
  lux: boolean;
  /** REVISI v28: layar transisi masuk/keluar rumah — kegelapan 0..1 & teks */
  fade: { k: number; text: string } | null;
  /** REVISI v30: status hubungan target sosial terdekat */
  rel: { name: string; stage: string; p: number; next: number | null; dating: boolean; mood: Mood | null; likes: string | null } | null;
  /** REVISI v30: daftar hubungan ringkas (hanya yang sudah dikenal) */
  rels: RelRow[];
  /** REVISI v32: penghuni terdekat — nama, pekerjaan & kegiatan sekarang */
  near: { name: string; role: string; doing: string } | null;
}
const DOING = ["Di rumah", "Berangkat kerja", "Sedang bekerja", "Jalan-jalan", "Bersantai", "Pulang ke rumah"];
function nearOf(c: CivicState, x: number, z: number): CivicHud["near"] {
  if (c.home) return null;
  const [f, s] = toLocal(x, z),
    hr = civicHour(c);
  let best: CivicHud["near"] = null,
    bd = 4.5 * 4.5;
  for (const r of civicPlaces().residents) {
    if (!r.role) continue;
    const ps = residentAt(r, hr);
    if (ps.inside) continue;
    const d = dist2([ps.f, ps.s], f, s);
    if (d < bd) {
      bd = d;
      const out = Math.hypot(ps.f, ps.s) > WALL_R + 4;
      best = { name: r.name, role: r.role, doing: out && ps.phase === 4 ? "Bersantai di luar Uruk" : DOING[ps.phase]! };
    }
  }
  return best;
}
function relOf(c: CivicState, x: number, z: number): CivicHud["rel"] {
  const id = romNearId(c, x, z);
  if (!id) return null;
  const e = entryOf(c.rom, id),
    st = stageOf(e);
  return {
    name: romTarget(id)!.name,
    stage: STAGES[st]!,
    p: e.p,
    next: st >= 5 ? null : st === 4 ? ROM.confessAt : ROM.at[st + 1]!,
    dating: e.dating,
    mood: c.romFx && c.romFx.id === id && c.romFx.t < 4 ? c.romFx.mood : null,
    likes: likesKnown(e) ? romTarget(id)!.likes : null,
  };
}
export function civicHud(c: CivicState, x: number, z: number, now: number): CivicHud {
  const P = civicPlaces();
  const marks: CivicHud["marks"] = [];
  let guide: CivicHud["guide"] = null;
  for (const q of P.quests)
    if (!questDoneToday(c, q.id) && c.quest?.id !== q.id) {
      const [wx, wz] = W2(q.at);
      marks.push({ x: wx, z: wz, k: q.id === "siduri" ? "s" : "q" });
      const d = Math.hypot(wx - x, wz - z);
      if (!c.quest && q.id !== "siduri" && (!guide || d < guide.dist))
        guide = { name: q.giver, dist: d, dir: Math.atan2(wx - x, wz - z) };
    }
  if (c.summon && !c.quest) {
    const [wx, wz] = c.audience ? W2([PALACE.throne.f + 5, PALACE.throne.s]) : W2(P.foot);
    guide = {
      name: c.audience ? "Raja Gilgamesh (aula singgasana)" : "Siduri (kaki tangga istana)",
      dist: Math.hypot(wx - x, wz - z),
      dir: Math.atan2(wx - x, wz - z),
    };
  }
  for (const pt of [
    c.house ? P.door : null,
    c.lux ? P.doorLux : null,
    !c.house || !c.lux ? P.seller : null,
  ]) {
    if (!pt) continue;
    const [wx, wz] = W2(pt);
    marks.push({ x: wx, z: wz, k: "h" });
  }
  let quest: CivicHud["quest"] = null;
  if (c.quest) {
    const q = questDef(c.quest.id);
    const back = c.quest.i >= q.steps.length;
    const [wx, wz] = W2(back ? q.at : q.steps[c.quest.i]!);
    marks.push({ x: wx, z: wz, k: "t" });
    quest = {
      name: q.name,
      label: back ? `Kembali ke ${q.giver}` : q.stepLabel,
      hint: back
        ? q.id === "siduri"
          ? "Turuni tangga agung & laporkan ke Siduri di kaki tangga"
          : `Kembali ke ${q.giver} (tanda ! emas) untuk menerima upah`
        : q.hint,
      i: c.quest.i,
      n: q.steps.length,
      back,
      dist: Math.hypot(wx - x, wz - z),
      dir: Math.atan2(wx - x, wz - z),
    };
  }
  const wq = c.work && c.quest ? questDef(c.quest.id) : null;
  const nh = CIVIC.honors[c.honors];
  return {
    gold: c.gold,
    wanted: c.wanted,
    ban: Math.ceil(banLeft(c, now) / 1000),
    day: c.day,
    hour: civicHour(c),
    house: c.house,
    punish: c.punish?.by ?? null,
    mode: c.mode,
    quest,
    work: wq && c.work ? { label: wq.workLabel, k: Math.min(1, c.work.t / c.work.dur) } : null,
    guide,
    options: civicOptions(c, x, z),
    marks,
    rep:
      c.repT > 0
        ? {
            rep: c.rep,
            fb: c.fb,
            title: honorTitle(c),
            next: nh ? { rep: nh.rep, title: nh.title, gold: nh.gold } : null,
            summon: c.summon,
          }
        : null,
    summon: c.summon,
    chase:
      c.chasers.length && !c.punish
        ? { n: c.chasers.length, seen: c.chasers.some((h) => h.seen) }
        : null,
    rel: relOf(c, x, z),
    near: nearOf(c, x, z),
    rels: relationRows(c.rom).filter((r) => r.p > 0 || r.dating),
    home: c.home,
    lux: c.lux,
    fade: c.trans
      ? {
          k: Math.max(
            0,
            Math.min(1, 1 - Math.abs(c.trans.t - CIVIC.fadeT / 2) / (CIVIC.fadeT / 2)),
          ),
          text: c.trans.home
            ? c.trans.home === 2
              ? "Memasuki rumah mewah…"
              : "Memasuki rumah…"
            : "Keluar rumah…",
        }
      : null,
  };
}

/** barang yang dibawa karakter sesuai quest aktif (REVISI v28: rencana barang per tahap di QuestDef.carry) */
export function carryOf(c: CivicState): CarryKind | null {
  const q = c.quest;
  if (!q || c.home) return null;
  const d = questDef(q.id);
  return d.carry[Math.min(q.i, d.carry.length - 1)] ?? null;
}

/** perbarui data tampilan scene (pengejar, Enkidu, Gilgamesh, pose karakter, penanda quest) */
export function civicSyncView(c: CivicState | null, x: number, z: number, yaw: number) {
  const V = civicView;
  V.me = [x, z];
  V.hour = c ? civicHour(c) : -1;
  // REVISI v37: cuaca tidak menentu per hari (hujan sehari penuh / kabut pagi / kabut malam)
  if (c) {
    urukWeather(c.day, V.hour, _wx);
    V.rain = _wx.rain;
    V.fog = _wx.fog;
    V.day = c.day;
  } else V.rain = V.fog = V.day = 0;
  V.boat = c && boatRide() ? { x, z, yaw } : null;
  if (!c) {
    setBoatRide(false);
    V.guards = [];
    V.enk = V.gil = null;
    V.house = V.seller = null;
    V.givers = [];
    V.hero = { pose: null, carry: null, k: 0, t: 0 };
    V.target = null;
    V.siduri = V.gift = V.rest = null;
    V.houseLux = V.cast = null;
    V.torches = [];
    V.home = 0;
    V.rom = null;
    V.dating = [];
    return;
  }
  const P = civicPlaces();
  const pn = c.punish;
  V.guards = [];
  if (pn?.by === "guard" || pn?.by === "squad") {
    // penahan berdiri mengapit pemain
    const n = pn.by === "squad" ? 4 : 1;
    for (let k = 0; k < n; k++) {
      const a = yaw + PI + (k - (n - 1) / 2) * 1.2;
      const gx = x + Math.sin(a) * 1.3,
        gz = z + Math.cos(a) * 1.3;
      V.guards.push({ x: gx, z: gz, yaw: Math.atan2(x - gx, z - gz), run: -1 });
    }
  } else if (!pn)
    for (const ch of c.chasers) V.guards.push({ x: ch.x, z: ch.z, yaw: ch.yaw, run: ch.t });
  V.enk =
    pn?.by === "enkidu"
      ? { x: pn.ax, z: pn.az, yaw: Math.atan2(x - pn.ax, z - pn.az), t: pn.t, px: x, pz: z }
      : null;
  V.gil =
    pn?.by === "gilgamesh"
      ? { x: pn.ax, z: pn.az, yaw: Math.atan2(x - pn.ax, z - pn.az), t: pn.t, px: x, pz: z }
      : null;
  V.house = c.house ? W2(P.door) : null;
  V.houseLux = c.lux ? W2(P.doorLux) : null;
  V.seller = c.house && c.lux ? null : W2(P.seller);
  V.home = c.home;
  {
    const tq = c.quest?.id === "torch" ? c.quest.i : -1,
      all = questDoneToday(c, "torch");
    if (V.torches.length !== P.torches.length)
      V.torches = P.torches.map((p) => {
        const [wx, wz] = W2(p);
        return { x: wx, z: wz, on: false };
      });
    for (let k = 0; k < V.torches.length; k++) V.torches[k]!.on = all || tq > k;
  }
  V.givers = P.quests.map((q) => {
    const [wx, wz] = W2(q.at);
    return {
      x: wx,
      z: wz,
      // REVISI v37: ikon quest hanya tampil saat pemberi quest sedang bekerja
      on: q.id !== "siduri" && !questDoneToday(c, q.id) && c.quest?.id !== q.id && questOpen(q.id, V.hour),
    };
  });
  // pose karakter
  const t = 0;
  let pose: HeroPose = null,
    k = 0;
  if (pn?.by === "enkidu") pose = pn.t > 1.2 ? "bound" : null;
  else if (pn?.by === "gilgamesh") pose = pn.t > 2.6 ? "bound" : null;
  else if (pn) pose = "kneel";
  else if (c.mode === "sit") pose = "sit";
  else if (c.mode === "sleep") pose = "sleep";
  else if (c.work) {
    pose = c.work.kind;
    k = c.work.t / c.work.dur;
    // REVISI v36: di atas perahu kerja malam → menebar jala sambil duduk (bukan joran)
    if (pose === "fish" && boatRide()) pose = "net";
  } else if (boatRide()) pose = "row"; // REVISI v36: duduk mendayung, tidak lagi berjalan kaki di atas perahu
  const carry = pn ? null : carryOf(c);
  if (!pose && carry === "crate") pose = "carry";
  if (!pose && carry === "tray") pose = "tray";
  if (!pose && carry === "sheaf") pose = "carry";
  V.hero = { pose, carry, k, t };
  // penanda tujuan quest
  if (c.quest && !c.work) {
    const q = questDef(c.quest.id);
    V.target = W2(c.quest.i >= q.steps.length ? q.at : q.steps[c.quest.i]!);
  } else if (!c.quest && c.summon)
    V.target = c.audience ? W2([PALACE.throne.f + 5, PALACE.throne.s]) : W2(P.foot);
  else V.target = null;
  // Siduri menemui pemain di kaki tangga
  if (c.meet >= 0) {
    const [sx, sz] = W2([SIDURI_MEET[0] - 2.2, 1.6]);
    V.siduri = { x: sx, z: sz, yaw: Math.atan2(x - sx, z - sz), t: c.meet };
  } else V.siduri = null;
  V.gift = c.giftT >= 0 ? { x, z, t: c.giftT } : null;
  V.rom = c.romFx ? { ...c.romFx, dating: entryOf(c.rom, c.romFx.id).dating } : null;
  if (V.dating.length) V.dating.length = 0;
  for (const id in c.rom.e) if (c.rom.e[id]!.dating) V.dating.push(id);
  // REVISI v28: tidur & duduk kini di kasur / kursi dalam rumah → tikar luar tidak dipakai lagi
  V.rest = c.mode !== "walk" && !c.home ? { x, z, yaw, sleep: c.mode === "sleep" } : null;
  V.cast = c.work?.kind === "fish" ? fishCast(x, z) : null;
}