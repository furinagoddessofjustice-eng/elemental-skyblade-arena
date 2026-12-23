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
  /** emas awal pemain baru */
  startGold: 30,
  /** harga rumah pribadi */
  housePrice: 400,
  /** larangan masuk kota setelah dihukum Gilgamesh (ms) */
  banMs: 5 * 60 * 1000,
  /** panjang 1 hari game (detik bermain di Jelajah) */
  dayLen: 12 * 60,
  /** kecepatan lari penjaga pengejar (pemain jalan 7.5 m/s) */
  guardSpeed: 9.2,
  /** penjaga menyerah setelah mengejar selama ini (dtk) */
  chaseMax: 45,
  /** jarak tangkap penjaga */
  catchR: 1.8,
  /** ditahan penjaga (dtk) */
  arrestT: 3,
  /** Enkidu menghukum: rantai mengikat (dtk) */
  enkiduT: 4.5,
  /** setelah dihukum Enkidu: masa percobaan (dtk) — melanggar lagi = Gilgamesh */
  probation: 150,
  /** Gilgamesh: rentetan Gate of Babylon (dtk) */
  gilT: 4.8,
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
} as const;

export type QuestId = "vendor" | "farmer" | "fisher" | "siduri";
export type Wanted = 0 | 1 | 2 | 3;
export interface QuestDef {
  id: QuestId;
  name: string;
  giver: string;
  /** posisi pemberi quest (lokal f, s) */
  at: [number, number];
  /** titik tugas berurutan (lokal f, s); setelah semua → kembali ke pemberi */
  steps: [number, number][];
  stepLabel: string;
  reward: number;
  /** harus berada di aula puncak istana */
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
}
export type Punish = {
  by: "guard" | "enkidu" | "gilgamesh";
  t: number;
  dur: number;
  x: number;
  z: number;
};
export interface CivicState extends CivicSave {
  wanted: Wanted;
  heat: number;
  probation: number;
  chase: { x: number; z: number; yaw: number; t: number } | null;
  punish: Punish | null;
  quest: { id: QuestId; i: number } | null;
  mode: "walk" | "sleep" | "sit";
  modeT: number;
  offCd: number;
  stealCd: number;
  atkHeld: number;
  atkPrev: boolean;
  saveT: number;
  dirty: boolean;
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
let _places: {
  quests: QuestDef[];
  seller: [number, number];
  door: [number, number];
  posts: [number, number][];
  gateIn: [number, number];
  gateOut: [number, number];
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
      stepLabel: "Antar barang ke kios",
      reward: 45,
    },
    {
      id: "farmer",
      name: "Panen Gandum",
      giver: "Petani Enmerkar",
      at: band(0, 0.24, 0.5),
      steps: [band(0, 0.3, 0.3), band(0, 0.36, 0.7), band(0, 0.42, 0.4), band(0, 0.48, 0.6)],
      stepLabel: "Panen & angkut gandum",
      reward: 40,
    },
    {
      id: "fisher",
      name: "Tangkap Ikan Eufrat",
      giver: "Nelayan Adapa",
      at: bank(-0.34),
      steps: [bank(-0.44), bank(-0.56), bank(-0.68)],
      stepLabel: "Kumpulkan ikan di tepi sungai",
      reward: 40,
    },
    {
      id: "siduri",
      name: "Urusan Istana Siduri",
      giver: "Siduri",
      at: [P.siduri.f + 2.2, P.siduri.s + 0.4],
      steps: [
        [P.guards[6]![0] + 1.8, P.guards[6]![1]],
        [P.guards[4]![0] + 1.8, P.guards[4]![1] + 1.5],
        [P.guards[5]![0] + 1.8, P.guards[5]![1] - 1.5],
      ],
      stepLabel: "Antar hidangan ke penjaga aula",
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

// ---------------------------------------------------------------- TAMPILAN untuk scene (dibaca urukLife)
export const civicView: {
  guard: { x: number; z: number; yaw: number; run: number } | null;
  enk: { x: number; z: number; yaw: number; t: number; px: number; pz: number } | null;
  gob: { x: number; z: number; t: number } | null;
  house: [number, number] | null;
  givers: { x: number; z: number; on: boolean }[];
  seller: [number, number] | null;
} = { guard: null, enk: null, gob: null, house: null, givers: [], seller: null };

// ---------------------------------------------------------------- SIMPAN / MUAT
export const CIVIC_KEY = "esa-uruk-civic-v1";
export function civicFresh(): CivicSave {
  return { gold: CIVIC.startGold, day: 1, dayT: 0, house: false, banUntil: 0, done: {} };
}
export function loadCivic(): CivicSave {
  try {
    if (typeof localStorage === "undefined") return civicFresh();
    const raw = JSON.parse(localStorage.getItem(CIVIC_KEY) ?? "null") as Partial<CivicSave> | null;
    if (!raw || typeof raw !== "object") return civicFresh();
    const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);
    const done: Partial<Record<QuestId, number>> = {};
    for (const k of ["vendor", "farmer", "fisher", "siduri"] as QuestId[]) {
      const v = (raw.done as Record<string, unknown> | undefined)?.[k];
      if (typeof v === "number") done[k] = v;
    }
    return {
      gold: Math.max(0, Math.floor(num(raw.gold, CIVIC.startGold))),
      day: Math.max(1, Math.floor(num(raw.day, 1))),
      dayT: Math.max(0, num(raw.dayT, 0)),
      house: raw.house === true,
      banUntil: Math.max(0, num(raw.banUntil, 0)),
      done,
    };
  } catch {
    return civicFresh();
  }
}
export function saveCivic(s: CivicSave) {
  try {
    if (typeof localStorage === "undefined") return;
    const { gold, day, dayT, house, banUntil, done } = s;
    localStorage.setItem(
      CIVIC_KEY,
      JSON.stringify({ gold, day, dayT: Math.round(dayT), house, banUntil, done }),
    );
  } catch {
    /* penyimpanan penuh / diblokir */
  }
}
export function newCivic(save: CivicSave = loadCivic()): CivicState {
  return {
    ...save,
    done: { ...save.done },
    wanted: 0,
    heat: 0,
    probation: 0,
    chase: null,
    punish: null,
    quest: null,
    mode: "walk",
    modeT: 0,
    offCd: 0,
    stealCd: 0,
    atkHeld: 0,
    atkPrev: false,
    saveT: 0,
    dirty: false,
  };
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
  // masih melawan saat dihukum Enkidu / dalam masa percobaan → Gilgamesh turun tangan
  if (c.punish?.by === "enkidu" || c.probation > 0) {
    c.wanted = 3;
    c.chase = null;
    c.punish = { by: "gilgamesh", t: 0, dur: CIVIC.gilT, x, z };
    say('GILGAMESH: "Kau berani menodai kotaku dua kali? Rasakan Gate of Babylon!"');
    return;
  }
  c.heat += 1;
  if (c.punish?.by === "guard" || c.heat >= CIVIC.heatEnkidu) {
    c.wanted = 2;
    c.chase = null;
    c.punish = { by: "enkidu", t: 0, dur: CIVIC.enkiduT, x, z };
    say('ENKIDU: "Hentikan! Rantai Surgawi akan menghentikan kekacauanmu."');
    return;
  }
  if (c.wanted < 1) c.wanted = 1;
  if (!c.chase) {
    // penjaga terdekat langsung mengejar
    const [f, s] = toLocal(x, z);
    let best = civicPlaces().posts[0]!,
      bd = Infinity;
    for (const p of civicPlaces().posts) {
      const d = dist2(p, f, s);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    // penjaga muncul dari pos terdekat (paling jauh 28 m dari pemain → pengejaran tetap terasa)
    const dd = Math.sqrt(bd);
    const k = dd > 28 ? 28 / dd : 1;
    const [gx, gz] = toWorld(f + (best[0] - f) * k, s + (best[1] - s) * k);
    c.chase = { x: gx, z: gz, yaw: Math.atan2(x - gx, z - gz), t: 0 };
  }
  say(
    kind === "theft"
      ? 'PENJAGA: "Pencuri! Berhenti di situ!"'
      : kind === "skill"
        ? 'PENJAGA: "Dilarang memakai jurus di tengah warga!"'
        : 'WARGA: "Tolong! Penjaga!" — PENJAGA MENGEJARMU',
  );
}

/** langkah penjaga: lurus ke pemain, menyusuri dinding bila terhalang */
function guardStep(ch: NonNullable<CivicState["chase"]>, tx: number, tz: number, dt: number) {
  const dx = tx - ch.x,
    dz = tz - ch.z,
    d = Math.hypot(dx, dz) || 1;
  const sp = CIVIC.guardSpeed * dt;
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
  // terkurung total: lompati rintangan (penjaga hafal gang kota)
  ch.x += (dx / d) * Math.min(sp, d);
  ch.z += (dz / d) * Math.min(sp, d);
  ch.yaw = base;
}

const W2 = (p: [number, number]) => toWorld(p[0], p[1]);

/** 1 langkah simulasi kota (dipanggil engine tiap frame selama Jelajah) */
export function civicStep(c: CivicState, inp: CivicInput, dt: number): CivicOut {
  const out: CivicOut = { tele: null, lock: false, banner: null, slept: false };
  const { x, z } = inp;
  c.offCd = Math.max(0, c.offCd - dt);
  c.stealCd = Math.max(0, c.stealCd - dt);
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
  // tidur / duduk
  if (c.mode === "sleep") {
    c.modeT += dt;
    out.lock = true;
    if (c.modeT >= 2.6) {
      c.mode = "walk";
      c.modeT = 0;
      c.day++;
      c.dayT = 0;
      c.wanted = 0;
      c.heat = 0;
      c.probation = 0;
      c.dirty = true;
      out.slept = true;
      out.banner = `TIDUR NYENYAK — HARI KE-${c.day}. TENAGA PULIH, QUEST KERJA BARU TERSEDIA`;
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
    // masih melawan saat ditahan penjaga / diikat Enkidu → hukuman naik satu tingkat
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
  // pengejaran penjaga
  if (c.chase && !c.punish) {
    const ch = c.chase;
    ch.t += dt;
    guardStep(ch, x, z, dt);
    if (Math.hypot(ch.x - x, ch.z - z) < CIVIC.catchR) {
      c.punish = { by: "guard", t: 0, dur: CIVIC.arrestT, x, z };
      out.banner = "PENJAGA MENANGKAPMU — DITAHAN SEBENTAR & DIDENDA";
    } else if (ch.t > CIVIC.chaseMax) {
      c.chase = null;
      c.wanted = 0;
      c.heat = 0;
      out.banner = "PENJAGA KEHILANGAN JEJAKMU";
    }
  }
  // hukuman
  const pn = c.punish;
  if (pn) {
    pn.t += dt;
    out.lock = true;
    if (pn.t >= pn.dur) {
      c.punish = null;
      if (pn.by === "guard") {
        const fine = Math.min(c.gold, 20 + c.heat * 10);
        c.gold -= fine;
        c.wanted = 0;
        c.heat = 0;
        c.chase = null;
        out.tele = W2(civicPlaces().gateIn);
        out.banner = `DENDA ${fine} SHEKEL — KAMU DILEPAS DI GERBANG ISHTAR. JANGAN ULANGI!`;
      } else if (pn.by === "enkidu") {
        const fine = Math.floor(c.gold / 2);
        c.gold -= fine;
        c.wanted = 0;
        c.heat = 0;
        c.chase = null;
        c.probation = CIVIC.probation;
        out.tele = W2(civicPlaces().gateIn);
        out.banner = `ENKIDU MENGHUKUMMU — DENDA ${fine} SHEKEL. SEKALI LAGI, GILGAMESH SENDIRI YANG TURUN!`;
      } else {
        c.wanted = 0;
        c.heat = 0;
        c.chase = null;
        c.probation = 0;
        c.quest = null;
        c.banUntil = inp.now + CIVIC.banMs;
        out.tele = W2(civicPlaces().gateOut);
        out.banner = "GILGAMESH MENGUSIRMU DARI URUK — DILARANG MASUK KOTA 5 MENIT";
      }
      c.dirty = true;
    }
  }
  // progres quest (otomatis saat tiba di titik tugas)
  if (c.quest && !c.punish) {
    const q = questDef(c.quest.id);
    const okTop = !q.top || onTop(x, z);
    if (c.quest.i < q.steps.length) {
      if (okTop && near(q.steps[c.quest.i]!, x, z, 3.2)) {
        c.quest.i++;
        out.banner =
          c.quest.i < q.steps.length
            ? `${q.stepLabel.toUpperCase()} ${c.quest.i}/${q.steps.length}`
            : `TUGAS SELESAI — KEMBALI KE ${q.giver.toUpperCase()}`;
      }
    } else if (okTop && near(q.at, x, z)) {
      c.gold += q.reward;
      c.done[q.id] = c.day;
      c.quest = null;
      c.dirty = true;
      out.banner = `${q.giver.toUpperCase()}: "TERIMA KASIH!" — +${q.reward} SHEKEL`;
    }
  }
  // simpan berkala
  c.saveT += dt;
  if (c.dirty || c.saveT > 10) {
    saveCivic(c);
    c.dirty = false;
    c.saveT = 0;
  }
  return out;
}

/** tombol aksi yang tersedia di dekat pemain */
export function civicOptions(c: CivicState, x: number, z: number): CivicOption[] {
  const o: CivicOption[] = [];
  if (c.punish) return o;
  if (c.mode === "sit") return [{ id: "stand", label: "BERDIRI" }];
  if (c.mode === "sleep") return o;
  const P = civicPlaces();
  for (const q of P.quests) {
    if (q.top && !onTop(x, z)) continue;
    if (!near(q.at, x, z)) continue;
    if (c.quest?.id === q.id) continue;
    if (questDoneToday(c, q.id)) o.push({ id: "none", label: `${q.giver}: SUDAH CUKUP HARI INI` });
    else if (!c.quest && c.wanted === 0)
      o.push({ id: `quest:${q.id}`, label: `KERJA: ${q.name.toUpperCase()} (+${q.reward})` });
  }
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
  if (c.stealCd <= 0 && c.wanted < 2 && inCity(x, z)) {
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
    return `${q.giver.toUpperCase()}: "${q.stepLabel}" — 0/${q.steps.length}`;
  }
  if (id === "buy") {
    if (c.gold < CIVIC.housePrice)
      return `EMAS KURANG — BUTUH ${CIVIC.housePrice} SHEKEL (KAMU PUNYA ${c.gold})`;
    c.gold -= CIVIC.housePrice;
    c.house = true;
    c.dirty = true;
    saveCivic(c);
    c.dirty = false;
    return "RUMAH PRIBADI DIBELI! KAMU KINI WARGA URUK — TIDUR & DUDUK SANTAI DI PINTU RUMAHMU";
  }
  if (id === "sleep") {
    c.mode = "sleep";
    c.modeT = 0;
    return "SELAMAT TIDUR…";
  }
  if (id === "sit") {
    c.mode = "sit";
    c.modeT = 0;
    return "DUDUK SANTAI — NIKMATI SUASANA URUK";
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
  quest: { name: string; label: string; i: number; n: number; back: boolean } | null;
  options: CivicOption[];
  /** penanda peta (dunia x,z): q = pemberi quest, h = penjual/rumah, t = target quest */
  marks: { x: number; z: number; k: "q" | "h" | "t" }[];
}
export function civicHud(c: CivicState, x: number, z: number, now: number): CivicHud {
  const P = civicPlaces();
  const marks: CivicHud["marks"] = [];
  for (const q of P.quests)
    if (!questDoneToday(c, q.id) && c.quest?.id !== q.id) {
      const [wx, wz] = W2(q.at);
      marks.push({ x: wx, z: wz, k: "q" });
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
      i: c.quest.i,
      n: q.steps.length,
      back,
    };
  }
  return {
    gold: c.gold,
    wanted: c.wanted,
    ban: Math.ceil(banLeft(c, now) / 1000),
    day: c.day,
    house: c.house,
    punish: c.punish?.by ?? null,
    mode: c.mode,
    quest,
    options: civicOptions(c, x, z),
    marks,
  };
}

/** perbarui data tampilan scene (penjaga pengejar, Enkidu, Gate of Babylon, rumah & ikon quest) */
export function civicSyncView(c: CivicState | null, x: number, z: number, yaw: number) {
  const V = civicView;
  if (!c) {
    V.guard = V.enk = V.gob = null;
    V.house = V.seller = null;
    V.givers = [];
    return;
  }
  const P = civicPlaces();
  const pn = c.punish;
  if (c.chase && !pn) V.guard = { x: c.chase.x, z: c.chase.z, yaw: c.chase.yaw, run: c.chase.t };
  else if (pn?.by === "guard")
    V.guard = { x: x - Math.sin(yaw) * 1.2, z: z - Math.cos(yaw) * 1.2, yaw, run: -1 };
  else V.guard = null;
  V.enk =
    pn?.by === "enkidu"
      ? {
          x: pn.x + 4.5,
          z: pn.z + 1.5,
          yaw: Math.atan2(pn.x - (pn.x + 4.5), pn.z - (pn.z + 1.5)),
          t: pn.t,
          px: x,
          pz: z,
        }
      : null;
  V.gob = pn?.by === "gilgamesh" ? { x, z, t: pn.t } : null;
  V.house = c.house ? W2(P.door) : null;
  V.seller = c.house ? null : W2(P.seller);
  V.givers = P.quests.map((q) => {
    const [wx, wz] = W2(q.at);
    return { x: wx, z: wz, on: !questDoneToday(c, q.id) && c.quest?.id !== q.id };
  });
}