// REVISI v26 — KEHIDUPAN KOTA URUK (mode Jelajah): emas/shekel, status buronan, hukuman Penjaga → Enkidu → Gilgamesh,
//  quest kerja harian & rumah pribadi. SIMULASI MURNI (tanpa three.js) → bisa diuji; disimpan 100% offline (localStorage).
import {
  BLOCK,
  FIELD,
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
} from "./urukWorld";

const PI = Math.PI,
  TAU = PI * 2;

// ---------------------------------------------------------------- KONSTANTA
export const CIVIC = {
  /** REVISI v27: dana awal pemain baru 1000 shekel (cukup untuk langsung membeli rumah) */
  startGold: 1000,
  /** harga rumah pribadi */
  housePrice: 400,
  /** larangan masuk kota setelah dihukum Gilgamesh (ms) */
  banMs: 5 * 60 * 1000,
  /** panjang 1 hari game (detik bermain di Jelajah) */
  dayLen: 12 * 60,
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

export type QuestId = "vendor" | "farmer" | "fisher" | "siduri";
export type Wanted = 0 | 1 | 2 | 3;
/** pose kerja karakter saat menjalankan quest */
export type WorkKind = "drop" | "harvest" | "fish" | "serve";
/** barang yang dibawa karakter */
export type CarryKind = "crate" | "sheaf" | "rod" | "fish" | "tray" | "sickle";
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
  workT: number;
  reward: number;
  /** titik tugas berada di aula puncak istana */
  top?: boolean;
}
export interface CivicSave {
  gold: number;
  day: number;
  dayT: number;
  house: boolean;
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
  posts: [number, number][];
  gateIn: [number, number];
  gateOut: [number, number];
  foot: [number, number];
} | null = null;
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
    const r = ringR(a) - RIVER_HALF_W - 4.5;
    return settle(Math.cos(a) * r, Math.sin(a) * r);
  };
  const P = PALACE;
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
    },
    {
      id: "farmer",
      name: "Panen Gandum",
      giver: "Petani Enmerkar",
      at: band(0, 0.24, 0.5),
      steps: [band(0, 0.3, 0.3), band(0, 0.36, 0.7), band(0, 0.42, 0.4), band(0, 0.48, 0.6)],
      stepLabel: "Panen gandum di ladang",
      hint: "Pergi ke petak gandum bertanda pilar cahaya biru, lalu potong gandum dengan sabit",
      workLabel: "Memanen gandum…",
      work: "harvest",
      workT: 3.2,
      reward: 40,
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
    },
    {
      id: "siduri",
      name: "Urusan Istana Siduri",
      giver: "Siduri",
      // REVISI v27: quest Siduri diberikan di KAKI TANGGA AGUNG (Siduri turun menemui pemain yang dihadang penjaga)
      at: SIDURI_MEET,
      steps: [
        [P.guards[6]![0] + 1.8, P.guards[6]![1]],
        [P.guards[4]![0] + 1.8, P.guards[4]![1] + 1.5],
        [P.guards[5]![0] + 1.8, P.guards[5]![1] - 1.5],
      ],
      stepLabel: "Antar talam hidangan ke penjaga aula",
      hint: "Naik tangga agung (penjaga mengizinkan) & sajikan talam hidangan ke penjaga aula bertanda cahaya biru",
      workLabel: "Menyajikan hidangan…",
      work: "serve",
      workT: 1.6,
      reward: 70,
      top: true,
    },
  ];
  // rumah pribadi: rumah terdekat dari ujung pasar yang pintunya menghadap jalan
  let best = LY.houses[0]!,
    bd = Infinity;
  const want: [number, number] = [MARKET_AVE.f0 - 8, 30];
  for (const h of LY.houses) {
    const df = h.f + Math.cos(h.yaw) * (h.d / 2 + 1.6),
      ds = h.s + Math.sin(h.yaw) * (h.d / 2 + 1.6);
    const d = dist2(want, h.f, h.s);
    if (d < bd && walkable(df, ds)) {
      bd = d;
      best = h;
    }
  }
  const door: [number, number] = [
    best.f + Math.cos(best.yaw) * (best.d / 2 + 1.6),
    best.s + Math.sin(best.yaw) * (best.d / 2 + 1.6),
  ];
  const seller = settle(
    door[0] + Math.cos(best.yaw + PI / 2) * 3,
    door[1] + Math.sin(best.yaw + PI / 2) * 3,
  );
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
  _places = {
    quests,
    seller,
    door: settle(door[0], door[1]),
    posts,
    gateIn: settle(WALL_R - 16, 0),
    gateOut: settle(WALL_R + 34, 0),
    foot: settle(SIDURI_MEET[0], SIDURI_MEET[1]),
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
};

// ---------------------------------------------------------------- SIMPAN / MUAT
export const CIVIC_KEY = "esa-uruk-civic-v1";
export function civicFresh(): CivicSave {
  return {
    gold: CIVIC.startGold,
    day: 1,
    dayT: 0,
    house: false,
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
      | (Partial<CivicSave> & { v?: number })
      | null;
    if (!raw || typeof raw !== "object") return civicFresh();
    const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);
    const done: Partial<Record<QuestId, number>> = {};
    for (const k of ["vendor", "farmer", "fisher", "siduri"] as QuestId[]) {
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
    const { gold, day, dayT, house, banUntil, done, rep, fb, honors } = s;
    localStorage.setItem(
      CIVIC_KEY,
      JSON.stringify({ v: 27, gold, day, dayT: Math.round(dayT), house, banUntil, done, rep, fb, honors }),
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
  };
  c.summon = nextHonor(c) !== null;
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
export const questDoneToday = (c: CivicState, id: QuestId) => c.done[id] === c.day;
/** prestasi berikut yang siap dihadiahkan Raja (null = belum cukup reputasi) */
export function nextHonor(c: CivicSave) {
  const h = CIVIC.honors[c.honors];
  return h && c.rep >= h.rep ? h : null;
}
export const honorTitle = (c: CivicSave) => (c.honors > 0 ? CIVIC.honors[c.honors - 1]!.title : "Warga Biasa");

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
/** boleh naik ke istana? (urusan Siduri, dipanggil Raja, atau sedang turun setelah urusan selesai) */
export const palaceAllowed = (c: CivicState) =>
  c.wanted === 0 && !c.punish && (c.quest?.id === "siduri" || c.audience || c.summon || c.exitPass);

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
  return { x, z, yaw: Math.atan2(px - x, pz - z), t: 0, lost: 0, lx: px, lz: pz, seen: true, los: 0 };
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
  const out: CivicOut = { tele: null, lock: false, banner: null, slept: false };
  const { x, z } = inp;
  c.offCd = Math.max(0, c.offCd - dt);
  c.stealCd = Math.max(0, c.stealCd - dt);
  c.blockCd = Math.max(0, c.blockCd - dt);
  c.repT = Math.max(0, c.repT - dt);
  if (c.giftT >= 0) c.giftT = c.giftT > 4 ? -1 : c.giftT + dt;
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
      c.punish = { by: squad ? "squad" : "guard", t: 0, dur: CIVIC.arrestT + (squad ? 1 : 0), x, z, ax: x, az: z, stage: 0 };
      out.banner = squad ? "PRAJURIT MENGEPUNGMU — DITAHAN & DIDENDA" : "PENJAGA MENANGKAPMU — DITAHAN SEBENTAR & DIDENDA";
    } else if (allLost || longest > CIVIC.chaseMax) {
      c.chasers = [];
      c.wanted = 0;
      out.banner = squad ? "KAMU LOLOS — PARA PRAJURIT KEHILANGAN JEJAKMU" : "KAMU BERHASIL KABUR — PENJAGA KEHILANGAN JEJAK";
    }
  }
  // hukuman
  const pn = c.punish;
  if (pn) {
    pn.t += dt;
    out.lock = true;
    const lines = pn.by === "gilgamesh" ? GIL_LINES : pn.by === "enkidu" ? ENK_LINES : [];
    while (pn.stage < lines.length && pn.t >= lines[pn.stage]!.t) out.banner = lines[pn.stage++]!.text;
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
    if (c.work.t >= c.work.dur && c.quest) {
      c.work = null;
      const q = questDef(c.quest.id);
      c.quest.i++;
      out.banner =
        c.quest.i < q.steps.length
          ? `${q.stepLabel.toUpperCase()} ${c.quest.i}/${q.steps.length} — LANJUT KE PILAR CAHAYA BERIKUTNYA`
          : `TUGAS SELESAI — KEMBALI KE ${q.giver.toUpperCase()}`;
    } else if (!c.quest) c.work = null;
  } else if (c.quest && !c.punish) {
    // progres quest: tiba di titik tugas → mulai bekerja
    const q = questDef(c.quest.id);
    const okTop = !q.top || onTop(x, z);
    if (c.quest.i < q.steps.length) {
      if (okTop && near(q.steps[c.quest.i]!, x, z, 3.2)) c.work = { kind: q.work, t: 0, dur: q.workT };
    } else if (near(q.at, x, z)) {
      c.gold += q.reward;
      c.done[q.id] = c.day;
      const fb = q.id === "siduri" ? 2 : 1;
      c.rep += fb;
      c.fb += fb;
      c.quest = null;
      c.dirty = true;
      const h = nextHonor(c);
      if (h && !c.summon) {
        c.summon = true;
        out.banner = `SIDURI: "Warga memujimu! Raja Gilgamesh memanggilmu ke istana." — TEMUI SIDURI DI KAKI TANGGA`;
      } else out.banner = `${q.giver.toUpperCase()}: "TERIMA KASIH!" +${q.reward} SHEKEL · ★ +${fb} REPUTASI`;
    }
  }
  // Siduri turun & pergi bila pemain menjauh
  if (c.meet >= 0) {
    c.meet += dt;
    if (!near(civicPlaces().foot, x, z, 12) && !(c.quest?.id === "siduri")) c.meet = -1;
  }
  // kembali ke Siduri setelah tugas istana: Siduri otomatis turun lagi
  if (c.quest?.id === "siduri" && c.quest.i >= questDef("siduri").steps.length && near(civicPlaces().foot, x, z, 14) && c.meet < 0)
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
  if (c.punish || c.work) return o;
  if (c.mode === "sit") return [{ id: "stand", label: "BERDIRI" }];
  if (c.mode === "sleep") return o;
  const P = civicPlaces();
  for (const q of P.quests) {
    if (q.id === "siduri") continue; // hanya lewat menu Siduri
    if (!near(q.at, x, z)) continue;
    if (c.quest?.id === q.id) continue;
    if (questDoneToday(c, q.id)) o.push({ id: "none", label: `${q.giver}: SUDAH CUKUP HARI INI` });
    else if (!c.quest && c.wanted === 0)
      o.push({ id: `quest:${q.id}`, label: `KERJA: ${q.name.toUpperCase()} (+${q.reward})` });
  }
  // KAKI TANGGA AGUNG: dihadang penjaga → temui Siduri → quest / reputasi / menghadap Raja
  if (near(P.foot, x, z, 7)) {
    if (c.wanted > 0) o.push({ id: "none", label: "PENJAGA: PERGI, BURONAN!" });
    else if (c.meet < 0) o.push({ id: "siduri:call", label: "TEMUI SIDURI" });
    else {
      if (c.summon) o.push({ id: "siduri:audience", label: "MENGHADAP RAJA (DIPANGGIL)" });
      if (!c.quest && !questDoneToday(c, "siduri"))
        o.push({ id: "quest:siduri", label: `QUEST SIDURI: URUSAN ISTANA (+${questDef("siduri").reward})` });
      else if (questDoneToday(c, "siduri") && c.quest?.id !== "siduri")
        o.push({ id: "none", label: "SIDURI: URUSAN ISTANA SUDAH SELESAI HARI INI" });
      o.push({ id: "siduri:rep", label: "LIHAT REPUTASI" });
      o.push({ id: "siduri:bye", label: "PAMIT" });
    }
  }
  if ((c.audience || c.summon) && nearThrone(x, z) && nextHonor(c))
    o.push({ id: "king:reward", label: "BERLUTUT & TERIMA HADIAH RAJA" });
  if (!c.house && near(P.seller, x, z))
    o.push({
      id: "buy",
      label:
        c.gold >= CIVIC.housePrice
          ? `BELI RUMAH (${CIVIC.housePrice} SHEKEL)`
          : `RUMAH ${CIVIC.housePrice} SHEKEL — EMAS KURANG`,
    });
  if (c.house && near(P.door, x, z, 4)) {
    o.push({ id: "sleep", label: "TIDUR" });
    o.push({ id: "sit", label: "DUDUK SANTAI" });
  }
  if (c.stealCd <= 0 && c.wanted < 2 && inCity(x, z) && !onTop(x, z)) {
    const [f, s] = toLocal(x, z);
    if (urukLayout().stalls.some((st) => dist2([st.f, st.s], f, s) < 3.8 * 3.8))
      o.push({ id: "steal", label: "CURI DAGANGAN" });
  }
  return o;
}

/** jalankan aksi tombol; kembalikan teks banner */
export function civicAct(c: CivicState, id: string, x: number, z: number): string | null {
  const ok = civicOptions(c, x, z).some((o) => o.id === id);
  if (!ok || id === "none") return null;
  if (id.startsWith("quest:")) {
    const q = questDef(id.slice(6) as QuestId);
    c.quest = { id: q.id, i: 0 };
    return `${q.giver.toUpperCase()}: "${q.hint}"`;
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
  if (id === "king:reward") {
    const h = nextHonor(c);
    if (!h) return null;
    c.gold += h.gold;
    c.honors++;
    c.summon = nextHonor(c) !== null;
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
    return "RUMAH DIBELI! KAMU BISA DUDUK & TIDUR DI DEPAN RUMAHMU";
  }
  if (id === "sleep") {
    c.mode = "sleep";
    c.modeT = 0;
    return null;
  }
  if (id === "sit") {
    c.mode = "sit";
    c.modeT = 0;
    return null;
  }
  if (id === "stand") {
    c.mode = "walk";
    c.modeT = 0;
    return null;
  }
  if (id === "steal") {
    const got = 8 + ((c.day * 7 + Math.floor(c.dayT)) % 8);
    c.gold += got;
    c.stealCd = CIVIC.stealCd;
    c.dirty = true;
    const out: CivicOut = { tele: null, lock: false, banner: null, slept: false };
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
  rep: { rep: number; fb: number; title: string; next: { rep: number; title: string; gold: number } | null; summon: boolean } | null;
  summon: boolean;
  /** pengejar: jumlah & apakah ada yang masih melihat pemain */
  chase: { n: number; seen: boolean } | null;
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
    guide = { name: c.audience ? "Raja Gilgamesh (aula singgasana)" : "Siduri (kaki tangga istana)", dist: Math.hypot(wx - x, wz - z), dir: Math.atan2(wx - x, wz - z) };
  }
  {
    const [wx, wz] = W2(c.house ? P.door : P.seller);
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
        ? { rep: c.rep, fb: c.fb, title: honorTitle(c), next: nh ? { rep: nh.rep, title: nh.title, gold: nh.gold } : null, summon: c.summon }
        : null,
    summon: c.summon,
    chase: c.chasers.length && !c.punish ? { n: c.chasers.length, seen: c.chasers.some((h) => h.seen) } : null,
  };
}

/** barang yang dibawa karakter sesuai quest aktif */
function carryOf(c: CivicState): CarryKind | null {
  const q = c.quest;
  if (!q) return null;
  const n = questDef(q.id).steps.length;
  if (q.id === "vendor") return q.i < n ? "crate" : null;
  if (q.id === "farmer") return q.i > 0 ? "sheaf" : "sickle";
  if (q.id === "fisher") return q.i > 0 ? "fish" : "rod";
  return q.i < n ? "tray" : null;
}

/** perbarui data tampilan scene (pengejar, Enkidu, Gilgamesh, pose karakter, penanda quest) */
export function civicSyncView(c: CivicState | null, x: number, z: number, yaw: number) {
  const V = civicView;
  V.me = [x, z];
  if (!c) {
    V.guards = [];
    V.enk = V.gil = null;
    V.house = V.seller = null;
    V.givers = [];
    V.hero = { pose: null, carry: null, k: 0, t: 0 };
    V.target = null;
    V.siduri = V.gift = V.rest = null;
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
  } else if (!pn) for (const ch of c.chasers) V.guards.push({ x: ch.x, z: ch.z, yaw: ch.yaw, run: ch.t });
  V.enk =
    pn?.by === "enkidu"
      ? { x: pn.ax, z: pn.az, yaw: Math.atan2(x - pn.ax, z - pn.az), t: pn.t, px: x, pz: z }
      : null;
  V.gil =
    pn?.by === "gilgamesh"
      ? { x: pn.ax, z: pn.az, yaw: Math.atan2(x - pn.ax, z - pn.az), t: pn.t, px: x, pz: z }
      : null;
  V.house = c.house ? W2(P.door) : null;
  V.seller = c.house ? null : W2(P.seller);
  V.givers = P.quests.map((q) => {
    const [wx, wz] = W2(q.at);
    return { x: wx, z: wz, on: q.id !== "siduri" && !questDoneToday(c, q.id) && c.quest?.id !== q.id };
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
  }
  const carry = pn ? null : carryOf(c);
  if (!pose && carry === "crate") pose = "carry";
  if (!pose && carry === "tray") pose = "tray";
  if (!pose && carry === "sheaf") pose = "carry";
  V.hero = { pose, carry, k, t };
  // penanda tujuan quest
  if (c.quest && !c.work) {
    const q = questDef(c.quest.id);
    V.target = W2(c.quest.i >= q.steps.length ? q.at : q.steps[c.quest.i]!);
  } else if (!c.quest && c.summon) V.target = c.audience ? W2([PALACE.throne.f + 5, PALACE.throne.s]) : W2(P.foot);
  else V.target = null;
  // Siduri menemui pemain di kaki tangga
  if (c.meet >= 0) {
    const [sx, sz] = W2([SIDURI_MEET[0] - 2.2, 1.6]);
    V.siduri = { x: sx, z: sz, yaw: Math.atan2(x - sx, z - sz), t: c.meet };
  } else V.siduri = null;
  V.gift = c.giftT >= 0 ? { x, z, t: c.giftT } : null;
  V.rest = c.mode !== "walk" ? { x, z, yaw, sleep: c.mode === "sleep" } : null;
}