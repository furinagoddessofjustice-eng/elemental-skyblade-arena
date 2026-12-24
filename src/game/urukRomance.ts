// REVISI v30 — SISTEM KEPERCAYAAN & PACARAN KOTA URUK (logika murni, 100% offline, autosave localStorage)
//  Asing → Kenal → Akrab → Dipercaya → Tertarik → Pacaran. Semua aktivitas kota dilakukan sebagai FIRMAN.
import { FIRMAN_HERO } from "./rules";

// ---------------------------------------------------------------- KUNCI MC FIRMAN
/** hero yang wajib aktif: selama Jelajah Uruk selalu Firman; di luar Jelajah (arena/stage) bebas */
export const urukHero = (active: number, exploring: boolean) => (exploring ? FIRMAN_HERO : active);
/** boleh ganti karakter? — tidak selama Jelajah & aktivitas kota Uruk */
export const canSwitchHero = (exploring: boolean) => !exploring;
export const FIRMAN_ONLY_TEXT = "Aktivitas kota Uruk hanya dilakukan sebagai Firman";

// ---------------------------------------------------------------- TARGET
export type RomKind = "hero" | "siduri" | "citizen";
export interface RomTarget {
  id: string;
  name: string;
  kind: RomKind;
  /** indeks hero playable (buildHeroView) bila kind = "hero" */
  hero?: number;
  /** sifat → warna dialog */
  temper: "cool" | "fiery" | "gentle" | "proper" | "warm";
  /** hadiah kesukaan (teks) */
  likes: string;
}
export const ROM_TARGETS: readonly RomTarget[] = [
  { id: "anastasya", name: "Anastasya", kind: "hero", hero: 0, temper: "cool", likes: "kristal biru lazuardi" },
  { id: "rinnedottir", name: "Rinnedottir", kind: "hero", hero: 1, temper: "fiery", likes: "anggur kurma manis" },
  { id: "rukkha", name: "Rukkhadevata", kind: "hero", hero: 8, temper: "gentle", likes: "bunga teratai kanal" },
  { id: "siduri", name: "Siduri", kind: "siduri", temper: "proper", likes: "rempah dapur istana" },
  { id: "ninsun", name: "Ninsun", kind: "citizen", temper: "warm", likes: "kain tenun halus" },
  { id: "ninlil", name: "Ninlil", kind: "citizen", temper: "gentle", likes: "kendi berukir" },
  { id: "amagestin", name: "Ama-gestin", kind: "citizen", temper: "warm", likes: "benang pewarna ungu" },
];
export const romTarget = (id: string) => ROM_TARGETS.find((t) => t.id === id) ?? null;

// ---------------------------------------------------------------- TINGKAT & ATURAN
export const STAGES = ["Asing", "Kenal", "Akrab", "Dipercaya", "Tertarik", "Pacaran"] as const;
export type Stage = 0 | 1 | 2 | 3 | 4 | 5;
export const ROM = {
  /** poin minimal tiap tingkat 0..4 (Pacaran lewat aksi "Nyatakan Perasaan") */
  at: [0, 10, 30, 60, 100] as const,
  /** poin minimal agar pernyataan cinta diterima */
  confessAt: 120,
  max: 200,
  /** jeda (detik nyata) per aksi — tidak bisa di-spam */
  cd: { talk: 5, flirt: 12, gift: 25, confess: 30, date: 40, greet: 8 } as const,
  giftCost: 25,
  dateCost: 15,
  /** penalti pelanggaran kota (merusuh/memukul/mencuri) */
  offense: 6,
  offenseNear: 14,
} as const;
export type RomAct = keyof typeof ROM.cd;
export type Mood = "refuse" | "polite" | "happy" | "shy" | "love";

export interface RomEntry {
  p: number;
  dating: boolean;
  /** waktu (ms) terakhir per aksi */
  last: Partial<Record<RomAct, number>>;
  gifts: number;
  dates: number;
}
export interface RomanceState {
  e: Record<string, RomEntry>;
}
export const ROM_KEY = "esa-uruk-romance-v1";
const fresh = (): RomEntry => ({ p: 0, dating: false, last: {}, gifts: 0, dates: 0 });
export function romanceFresh(): RomanceState {
  const e: Record<string, RomEntry> = {};
  for (const t of ROM_TARGETS) e[t.id] = fresh();
  return { e };
}
export function entryOf(s: RomanceState, id: string): RomEntry {
  return (s.e[id] ??= fresh());
}
export function stageOf(e: RomEntry): Stage {
  if (e.dating) return 5;
  let k = 0;
  for (let i = 0; i < ROM.at.length; i++) if (e.p >= ROM.at[i]!) k = i;
  return k as Stage;
}
export const stageName = (e: RomEntry) => STAGES[stageOf(e)];
/** sisa jeda (detik) aksi */
export function cdLeft(e: RomEntry, act: RomAct, now: number) {
  const l = e.last[act];
  if (l === undefined) return 0;
  return Math.max(0, ROM.cd[act] - (now - l) / 1000);
}

// ---------------------------------------------------------------- SIMPAN / MUAT (offline)
type Store = Pick<Storage, "getItem" | "setItem">;
const store = (): Store | null => (typeof localStorage === "undefined" ? null : localStorage);
export function loadRomance(st: Store | null = store()): RomanceState {
  const s = romanceFresh();
  try {
    const raw = JSON.parse(st?.getItem(ROM_KEY) ?? "null") as { e?: Record<string, unknown> } | null;
    if (!raw || typeof raw !== "object" || !raw.e) return s;
    for (const t of ROM_TARGETS) {
      const r = raw.e[t.id] as Partial<RomEntry> | undefined;
      if (!r || typeof r !== "object") continue;
      const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
      s.e[t.id] = {
        p: Math.max(0, Math.min(ROM.max, Math.round(n(r.p)))),
        dating: r.dating === true,
        last: {},
        gifts: Math.max(0, Math.floor(n(r.gifts))),
        dates: Math.max(0, Math.floor(n(r.dates))),
      };
    }
  } catch {
    /* data rusak → mulai baru */
  }
  return s;
}
export function saveRomance(s: RomanceState, st: Store | null = store()) {
  try {
    const e: Record<string, Omit<RomEntry, "last">> = {};
    for (const [id, v] of Object.entries(s.e))
      e[id] = { p: v.p, dating: v.dating, gifts: v.gifts, dates: v.dates };
    st?.setItem(ROM_KEY, JSON.stringify({ v: 1, e }));
  } catch {
    /* penyimpanan penuh / diblokir */
  }
}

// ---------------------------------------------------------------- DIALOG
const LINES: Record<RomTarget["temper"], Record<Mood, string[]>> = {
  cool: {
    refuse: ["Kita bahkan belum saling kenal, Firman.", "Hmm. Simpan rayuanmu untuk orang lain."],
    polite: ["Uruk ramai sekali hari ini, ya.", "Udara gurun ini berbeda dengan salju di negeriku."],
    happy: ["Aku senang kau mampir.", "Kau selalu tahu cara mencairkan suasana."],
    shy: ["K-kau ini… jangan menatapku begitu.", "…Pipiku tidak merah. Itu karena matahari."],
    love: ["Kalau bersamamu, dinginnya hatiku hilang.", "Tetaplah di sisiku, Firman."],
  },
  fiery: {
    refuse: ["Hah? Coba lagi setelah kau bisa mengalahkanku!", "Rayuan murahan. Pergi sana!"],
    polite: ["Kau lumayan juga untuk orang kota.", "Mau adu tanding? Tidak? Payah."],
    happy: ["Hahaha! Kau ini menyenangkan!", "Aku mulai suka ngobrol denganmu."],
    shy: ["A-apa-apaan itu?! …Tapi aku tidak benci.", "Berhenti bikin jantungku berdebar, bodoh!"],
    love: ["Mulai sekarang kau milikku. Paham?", "Kalau ada yang menyakitimu, akan kubakar!"],
  },
  gentle: {
    refuse: ["Maaf… aku belum mengenalmu cukup dekat.", "Pelan-pelan saja, ya?"],
    polite: ["Bunga di tepi kanal sedang mekar.", "Semoga harimu tenang."],
    happy: ["Kehadiranmu membuat hari ini hangat.", "Terima kasih sudah menemaniku."],
    shy: ["Ah… kau membuatku malu.", "Jantungku berdetak seperti tunas baru…"],
    love: ["Hatiku tumbuh bersamamu, Firman.", "Aku ingin berjalan di taman ini bersamamu selamanya."],
  },
  proper: {
    refuse: ["Mohon jaga sopan santun di hadapan istana.", "Aku pelayan Raja. Jangan bercanda."],
    polite: ["Istana sedang sibuk menyiapkan jamuan.", "Raja memperhatikan setiap warga Uruk."],
    happy: ["Kau warga yang baik. Aku menghargainya.", "Senang berbincang denganmu."],
    shy: ["…Tolong jangan bilang pada Raja aku tersipu.", "Kau ini… pandai sekali bicara."],
    love: ["Setelah tugasku selesai, waktuku untukmu.", "Bahkan Raja pun tak akan memisahkan kita."],
  },
  warm: {
    refuse: ["Aduh, Tuan, aku sedang bekerja.", "Hihi, jangan begitu pada orang asing."],
    polite: ["Barang hari ini bagus-bagus, lho.", "Mampirlah lagi besok!"],
    happy: ["Kau datang lagi! Aku senang.", "Ceritakan harimu, aku mau dengar."],
    shy: ["Kau ini… aku jadi salah tingkah.", "Hush! Nanti tetangga dengar…"],
    love: ["Pulang kerja nanti, jalan-jalan berdua?", "Kaulah yang paling kutunggu tiap hari."],
  },
};
const pick = (arr: string[], seed: number) => arr[Math.abs(Math.floor(seed)) % arr.length]!;

// ---------------------------------------------------------------- AKSI
export interface RomOption {
  id: string;
  label: string;
}
/** tombol sosial saat mendekati target */
export function romanceOptions(s: RomanceState, id: string, now: number, gold: number): RomOption[] {
  const t = romTarget(id);
  if (!t) return [];
  const e = entryOf(s, id),
    st = stageOf(e);
  const lab = (act: RomAct, text: string) => {
    const c = cdLeft(e, act, now);
    return { id: `rom:${id}:${act}`, label: c > 0 ? `${text} (${Math.ceil(c)}s)` : text };
  };
  const o: RomOption[] = [lab("talk", `NGOBROL DGN ${t.name.toUpperCase()}`)];
  o.push(lab("flirt", st >= 2 ? "GODA MANIS" : "PUJI"));
  o.push(lab("gift", gold >= ROM.giftCost ? `BERI HADIAH (${ROM.giftCost})` : `HADIAH (BUTUH ${ROM.giftCost})`));
  if (st === 4) o.push(lab("confess", "NYATAKAN PERASAAN ♥"));
  if (st === 5) {
    o.push(lab("greet", "SAPAAN SAYANG ♥"));
    o.push(lab("date", `AJAK KENCAN (${ROM.dateCost})`));
  }
  return o;
}
export interface RomResult {
  ok: boolean;
  text: string;
  cost: number;
  gain: number;
  mood: Mood;
}
/** jalankan aksi sosial — kembalikan dialog, biaya shekel & perubahan poin */
export function romanceAct(s: RomanceState, id: string, act: RomAct, now: number, gold: number): RomResult {
  const t = romTarget(id);
  if (!t) return { ok: false, text: "", cost: 0, gain: 0, mood: "polite" };
  const e = entryOf(s, id),
    st = stageOf(e),
    say = (mood: Mood, seed = e.p + now / 997) => `${t.name.toUpperCase()}: "${pick(LINES[t.temper][mood], seed)}"`;
  const wait = cdLeft(e, act, now);
  if (wait > 0)
    return { ok: false, text: `${t.name} butuh waktu sebentar… (${Math.ceil(wait)} dtk)`, cost: 0, gain: 0, mood: "polite" };
  let gain = 0,
    cost = 0,
    mood: Mood = "polite",
    text = "";
  if (act === "talk") {
    gain = st >= 3 ? 2 : 3;
    mood = st >= 5 ? "love" : st >= 2 ? "happy" : "polite";
  } else if (act === "flirt") {
    if (st === 0) {
      gain = -2;
      mood = "refuse";
    } else if (st === 1) {
      gain = 2;
      mood = "polite";
    } else {
      gain = 5;
      mood = st >= 5 ? "love" : "shy";
    }
  } else if (act === "gift") {
    if (gold < ROM.giftCost)
      return { ok: false, text: `Shekel kurang — hadiah butuh ${ROM.giftCost} shekel`, cost: 0, gain: 0, mood: "polite" };
    cost = ROM.giftCost;
    gain = st >= 2 ? 8 : 6;
    e.gifts++;
    mood = st >= 4 ? "shy" : "happy";
    text = ` — kau memberi ${t.likes}`;
  } else if (act === "confess") {
    if (st !== 4) return { ok: false, text: "", cost: 0, gain: 0, mood: "polite" };
    if (e.p >= ROM.confessAt) {
      e.dating = true;
      mood = "love";
      e.last[act] = now;
      saveRomance(s);
      return { ok: true, text: `${t.name.toUpperCase()}: "…Iya. Aku juga menyukaimu." ♥ KALIAN RESMI PACARAN!`, cost: 0, gain: 0, mood };
    }
    gain = -3;
    mood = "shy";
    text = ` — (${t.name} belum siap. Butuh ★${ROM.confessAt} kepercayaan)`;
  } else if (act === "greet") {
    if (st !== 5) return { ok: false, text: "", cost: 0, gain: 0, mood: "polite" };
    gain = 1;
    mood = "love";
  } else if (act === "date") {
    if (st !== 5) return { ok: false, text: "", cost: 0, gain: 0, mood: "polite" };
    if (gold < ROM.dateCost)
      return { ok: false, text: `Shekel kurang — kencan butuh ${ROM.dateCost} shekel`, cost: 0, gain: 0, mood: "polite" };
    cost = ROM.dateCost;
    gain = 6;
    e.dates++;
    mood = "love";
    text = " — kalian menikmati kurma & senja di tepi kanal ♥";
  }
  e.p = Math.max(0, Math.min(ROM.max, e.p + gain));
  e.last[act] = now;
  const up = stageOf(e) > st;
  saveRomance(s);
  return {
    ok: true,
    text: say(mood) + text + (up ? ` — HUBUNGAN NAIK: ${STAGES[stageOf(e)]!.toUpperCase()}` : ""),
    cost,
    gain,
    mood,
  };
}
/** pelanggaran kota (memukul warga / mencuri / jurus di keramaian) → kepercayaan semua turun, saksi dekat lebih banyak */
export function romanceOffense(s: RomanceState, nearId: string | null = null) {
  for (const [id, e] of Object.entries(s.e)) {
    const loss = id === nearId ? ROM.offenseNear : ROM.offense;
    e.p = Math.max(0, e.p - loss);
    if (e.dating && e.p < ROM.at[3]) e.dating = false; // kepercayaan runtuh → putus
  }
  saveRomance(s);
}
export interface RelRow {
  id: string;
  name: string;
  stage: string;
  p: number;
  next: number | null;
  dating: boolean;
  /** REVISI v31: hadiah kesukaan — terungkap setelah tingkat "Kenal" (null = belum tahu) */
  likes: string | null;
}
/** REVISI v31: kesukaan baru diketahui setelah cukup kenal (tingkat ≥ 1) */
export const likesKnown = (e: RomEntry) => stageOf(e) >= 1;
export function relationRows(s: RomanceState): RelRow[] {
  return ROM_TARGETS.map((t) => {
    const e = entryOf(s, t.id),
      st = stageOf(e);
    return {
      id: t.id,
      name: t.name,
      stage: STAGES[st]!,
      p: e.p,
      next: st >= 5 ? null : st === 4 ? ROM.confessAt : ROM.at[st + 1]!,
      dating: e.dating,
      likes: likesKnown(e) ? t.likes : null,
    };
  });
}