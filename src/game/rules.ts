// FILE: src/game/rules.ts  (hapus SEMUA isi file lama, lalu tempel seluruh isi ini)
import { exploreActive, exploreClamp } from "./urukWorld";
// FILE: src/game/rules.ts  (salin SELURUH isi di bawah ini, ganti total isi file src/game/rules.ts)
// Pure game rules: no React, no three.js.
export const ARENA_R = 20;
/** Damage budgets preserve each hero's attack cadence and support identity. */
export const HERO_DAMAGE = [11, 8, 7, 16, 1, 1, 5, 6, 7, 7, 7, 11] as const;
export const COMBAT = {
  aura: 5,
  reactionCd: 1,
  shred: 0.4,
  shredDur: 8,
  shatter: 2.5,
  resonance: 1.2,
  extend: 2,
  staggerDur: 4.5,
  staggerRecovery: 6,
  hitstop: 0.04,
  worldHp: 3.5,
  bossHp: 1.8,
};
export function elementalReaction(aura: number, incoming: number) {
  if (aura < 0 || aura === incoming) return null;
  if (aura === 4 || incoming === 4) return "resonance" as const;
  // HERO BARU Xbalaque (Pyro, indeks 10): + Dendro = BURNING · + Air = VAPORIZE · + Cryo = MELT · + Electro = SUPERCONDUCT
  if (aura === PYRO_EL || incoming === PYRO_EL) {
    const other = aura === PYRO_EL ? incoming : aura;
    if (other === 8) return "burning" as const;
    if (other === 9) return "vaporize" as const;
    if (other === 0) return "melt" as const;
    if (other === 3) return "superconduct" as const;
    return null;
  }
  if ((aura === 0 && incoming === 3) || (aura === 3 && incoming === 0))
    return "superconduct" as const;
  if ((aura === 1 && incoming === 2) || (aura === 2 && incoming === 1)) return "shatter" as const;
  // Rukkhadevata (Dendro, indeks 8) — reaksi Dendro khusus per elemen pasangan:
  //   + Electro (Pierro, 3) = SPREAD · + Air (Firman, 9) = LUNAR BLOOM (auto kritikal) · + Api = BURGEON
  //   + Angin (Arthur, 5) = STELLAR SWIRL · + Tanah (Ali, 7) = LUNAR CRYSTALLIZE · + Cryo/Holy/Obsidian = DENDRO BLOOM
  if (aura === 8 || incoming === 8) {
    const other = aura === 8 ? incoming : aura;
    if (other === 3) return "spread" as const;
    if (other === HYDRO_EL) return "lunarBloom" as const;
    if ((FIRE_ELEMENTS as readonly number[]).includes(other)) return "burgeon" as const;
    if (other === 5) return "stellarSwirl" as const;
    if (other === 7) return "lunarCrystal" as const;
    if (other === 0 || other === 1 || other === 2) return "bloom" as const;
    return null;
  }
  // HERO BARU Firman (Air/Hydro, indeks 9): reaksi Air dengan elemen lain
  if (aura === HYDRO_EL || incoming === HYDRO_EL) {
    const other = aura === HYDRO_EL ? incoming : aura;
    if (other === 0) return "frozen" as const;
    if (other === 3) return "electroCharged" as const;
    if (other === 5) return "hydroSwirl" as const;
    if (other === 1 || other === 2) return "torrent" as const;
  }
  return null;
}
/** Elemen Air (Firman). Elemen = indeks hero yang memukul. */
export const HYDRO_EL = 9;
/** Elemen Api / Pyro (Xbalaque). */
export const PYRO_EL = 10;
/** Elemen Api — belum ada hero Api di roster; reaksi BURGEON otomatis aktif begitu hero Api ditambahkan ke daftar ini. */
export const FIRE_ELEMENTS: readonly number[] = [];
/** Nama & warna label tiap reaksi (c = indeks palet). */
export const REACTION_LABEL: Record<string, { text: string; c: number }> = {
  superconduct: { text: "SUPERCONDUCT", c: 3 },
  shatter: { text: "DIVINE SHATTER", c: 2 },
  resonance: { text: "SOVEREIGN RESONANCE", c: 1 },
  bloom: { text: "DENDRO BLOOM", c: 9 },
  spread: { text: "SPREAD", c: 9 },
  lunarBloom: { text: "LUNAR BLOOM", c: 10 },
  burgeon: { text: "BURGEON", c: 4 },
  stellarSwirl: { text: "STELLAR SWIRL", c: 5 },
  lunarCrystal: { text: "LUNAR CRYSTALLIZE", c: 7 },
  burning: { text: "BURNING", c: 11 },
  vaporize: { text: "VAPORIZE", c: 11 },
  melt: { text: "MELT", c: 11 },
  frozen: { text: "FROZEN", c: 0 },
  electroCharged: { text: "ELECTRO-CHARGED", c: 3 },
  hydroSwirl: { text: "HYDRO SWIRL", c: 10 },
  torrent: { text: "TORRENT", c: 10 },
};
/**
 * 10 lantai per region —
 * 1-10 Es, 11-20 Lava, 21-30 NUSANTARA, 31-40 JEPANG, 41-50 Tiongkok, 51-60 Persia, 61 Uruk (Gilgamesh).
 * Nilai zona (dipakai model mob, AI & audio) TETAP: 0 Es, 1 Lava, 2 Tiongkok, 3 Persia, 4 Uruk, 5 Nusantara, 6 Jepang.
 */
export function mobZone(stage: number) {
  if (stage <= 10) return 0;
  if (stage <= 20) return 1;
  if (stage <= 30) return 5;
  if (stage <= 40) return 6;
  if (stage <= 50) return 2;
  if (stage <= 60) return 3;
  return 4;
}
/** Urutan region (0..5) menurut lantai — dipakai untuk kurva kesulitan, bukan model. */
export function regionTier(stage: number) {
  return Math.max(0, Math.min(5, Math.floor((Math.max(1, stage) - 1) / 10)));
}
/** Posisi lantai di dalam region (1..10). */
export function regionPos(stage: number) {
  return ((Math.max(1, stage) - 1) % 10) + 1;
}
/** Jumlah lantai per zona setelah pemadatan. */
export const FLOORS_PER_ZONE = 10;
/**
 * Lantai padat (1-61) → lantai "setara" pada kurva lama (1-101). Dipakai HANYA untuk kurva kesulitan.
 * kurva kini disebar rata ke 60 lantai (Lantai 10≈16, 30≈50, 60=100, 61=101) supaya tidak melonjak.
 */
export function legacyWave(stage: number) {
  if (stage >= 61) return 101;
  const s = Math.max(1, stage);
  return Math.round(1 + ((s - 1) * 99) / 59);
}
export const ZONE_COLORS = [0, 4, 3, 1, 1, 1, 4] as const;
export const BASE_HP = 1200;
export const SWITCH_CD = 1;
export const MOVE_SPEED = 7.5;
export const DASH = { speed: 27, dur: 0.22, cd: 0.9, iframe: 0.38 };
export const ANA_LANCE_LIFESTEAL = 0.08;
export const BOSS_EVERY = 5;
export const WORLD_BOSS_EVERY = 10;
export const FINAL_STAGE = 60;
/** Lantai final setelah Stage 60: Trial of Humanity melawan Gilgamesh (Arena Uruk Malam). */
export const SECRET_STAGE = 61;
/** Indeks boss Gilgamesh (Secret Final Boss) di array rig/boss. */
export const KING_BOSS = 7;
/** Indeks hero Gilgamesh di HEROES; terkunci sampai Trial of Humanity dimenangkan. */
export const KING_HERO = 4;
/** Battle-only blessings supplement earned ascension; campaign stats stay unchanged outside boss fights. */
export const BOSS_BLESSING = {
  damage: 1.35,
  reduction: 0.25,
  regen: 0.012,
  cooldown: 1.3,
  move: 1.12,
  dash: 0.75,
};
export const WORLD_ATTACKS = [
  // World Boss 25/50/75/100: indeks 0-1 = skill Fase 1, indeks 2-4 = skill Fase 2, indeks 7 = ultimate (Fase 2).
  [
    "Napas Tri-Glasial",
    "Hujan Icicle",
    "Terjangan Gorgon",
    "Hutan Kristal",
    "Cincin Nol Mutlak",
    "",
    "",
    "NUKE: Badai Salju Abadi",
  ],
  [
    "Tebasan Pedang Magma",
    "Palu Meteor",
    "Sungai Lava",
    "Lompatan Kaldera",
    "Rantai Geiser Magma",
    "",
    "",
    "NUKE: Meteor Lava Raksasa",
  ],
  // Qin Shi Huang — indeks dipakai langsung oleh qinAI (engine.ts), 3 skill per fase.
  [
    "Heavenly Hand of Defense",
    "Tortoise Ripple",
    "Mount Tai Dragon Claw",
    "White Tiger Crescent Moon",
    "Crossbow Form",
    "Chi You: Halberd Form",
    "Shi Huang Yan-Cut",
    "Goujian's Parry & Riposte",
    "Sovereign's Judgment",
  ],
  // Cyrus the Great — indeks dipakai langsung oleh cyrusAI (engine.ts), 3 skill per fase.
  [
    "Solar Akinakes Combo",
    "Immortal Phalanx",
    "Sandstorm Blink",
    "Eye of Persepolis",
    "Scythed Chariot Blitz",
    "Royal Arrow Barrage",
    "Sacred Fire Decree",
    "Shahanshah: Wrath of the Sun",
  ],
  [
    "Gate of Babylon: Hujan Harta",
    "Jerat Enkidu → Eksekusi GOB",
    "Rantai Enkidu: Perburuan → Tembok Harta",
    "Merodach: Terjangan Raja",
    "Vimana: Serbuan Langit",
    "Penjara Babylon",
    "Ig-Alima: Gunung Pedang",
    "NUKE: Enuma Elish",
    "Vimana: Gate of Babylon Raksasa",
    "Vimana: Salvo Sayap Harta",
    "Ea: Gelombang Aura",
    "Ea: Badai Petir Purba",
    "Enuma Elish: Pemisah Langit & Bumi",
    "Ea: Terjangan Raja Penakluk",
  ],
  // REGION BARU Lantai 30: Mahapatih Gajah Mada — indeks dipakai langsung oleh gajahAI (engine.ts), 3 skill per bar nyawa.
  [
    "Sapuan Gada Surya",
    "Terjangan Perisai Bhayangkara",
    "Panggilan Bhayangkara Elit",
    "Lompatan Gempa Nusantara",
    "Taring Bumi Majapahit",
    "Akar Batu Penjerat",
    "Amukan Gada Empat Penjuru",
    "Tikaman Keris Pusaka",
    "ULTIMATE: Amukti Palapa — Bumi Pertiwi Murka",
    "Pukulan Gada Bumi",
    "Benteng Bumi Majapahit",
    "Retakan Bumi Bercabang",
    "Lompatan Gada Penakluk",
    "Tarian Keris Bumi",
    "Pusaran Taring Bumi",
    "Hentakan Gajah Bumi",
    "Gelombang Tanah Wilwatikta",
    "Tinju Bumi Palapa",
    "Taring Bumi Pengejar",
    "Balasan Bhayangkara",
  ],
  // REGION BARU Lantai 40: Oda Nobunaga — indeks dipakai langsung oleh odaAI (engine.ts), 3 skill per bar nyawa.
  [
    "Heshikiri Sanren → Shisouka",
    "Tangkisan Raja Iblis",
    "Hiki-uchi: Mundur & Battou",
    "San-dan Uchi: Tiga Ribu Senapan Iblis",
    "Tebas & Shisouka: Eksekusi Mesiu",
    "Langit Neraka: Hujan Peluru Iblis",
    "Odachi: Pembelah Langit",
    "Kurogane Battou: Iai Pembelah Dimensi",
    "ULTIMATE: Dairokuten Maou — Domain Honno-ji",
    "Tsuki Kuro: Sabit Hitam Neraka",
    "Shukuchi: Langkah Iblis",
    "Badai Tanegashima Hantu",
    "Bom Horoku",
    "Bayangan Raja Iblis",
    "Neraka Honno-ji",
    "Tebasan Salib Raja Iblis",
    "Pilar Api Enma",
    "Tenka Fubu: Hujan Senapan Neraka",
    "Tanegashima Pengejar",
    "Kaeshi-giri: Balasan Raja Iblis",
  ],
] as const;
/** Secret Final Boss Gilgamesh (Lantai 101). Semua damage berbasis % Max HP pemain agar adil di ascension berapa pun. */
export const KING = {
  title: "GILGAMESH – KING OF HEROES",
  lives: 3,
  hover: 4.6,
  /** Ketinggian melayang saat tidak sedang menyerang (sebelumnya 0.5). */
  idleHover: 3.4,
  gate: { portals: 64, dur: 4.6, rate: 0.022, speed: 72, hitR: 1.5, dmg: 0.06, nearPlayer: 0.6 },
  enkidu: { warn: 1.2, r: 2.6, bind: 2.2, portals: 56, volley: 110, total: 0.6 },
  /** Skala model boss di scene (rig root). Dipakai juga untuk menghitung posisi dunia (petir, kamera, kursi Vimana). */
  modelScale: 1.45,
  enuma: {
    charge: 5.2,
    safeR: 4.4,
    dmg: 0.92,
    exhaust: 5.5,
    defDown: 0.5,
    rise: 15,
    flatDmg: 9999,
    hold: 0.7,
    descend: 0.6,
  },
  /** Tembok Harta: dinding portal di belakang Gilgamesh, menyapu jalur lurus ke arah pemain (Fate/Zero vs Berserker). */
  wall: {
    cols: 12,
    rows: 4,
    dur: 3.4,
    rate: 0.02,
    speed: 80,
    spread: 32,
    rowGap: 1.6,
    rowH: 3.2,
    aimed: 0.55,
    dmg: 0.08,
  },
  /** Rantai Enkidu: Perburuan — rantai melesat dari banyak portal di segala sisi dan MENGEJAR pemain ±3 detik.
   *  Bila tertangkap: dijerat brutal lalu Tembok Harta (Gate of Babylon) mengepung & menembak SERENTAK. */
  hunt: {
    warn: 0.7,
    chase: 3.2,
    chains: 9,
    spawnR: 15,
    speed: 11.5,
    accel: 1.6,
    turn: 2.4,
    catchR: 1.1,
    bind: 2.8,
    wallDelay: 0.6,
    wallSpeed: 70,
    volleyGap: 0.4,
    stream: 0.03,
    dmg: 0.42,
  },
  /** Pembukaan Lantai 101: Gilgamesh duduk di singgasana, berdiri, lalu berjalan angkuh menuruni tangga ke arena. */
  intro: { sit: 2.8, stand: 0.8, walk: 5.2, rise: 0.8, endZ: -23 },
  /** Enuma Elish: Pemisah Langit & Bumi (Fate/Zero vs Iskandar) — Ea mengisi kekuatan lalu tebasan merah raksasa
   *  menyapu arena ±270°, membelah tanah. Dash menembus sapuan (iframe) atau berlindung di bawah kaki Gilgamesh. */
  sunder: {
    hover: 8,
    charge: 1.7,
    sweep: 2.8,
    arc: 4.7,
    w: 1.6,
    inner: 3.2,
    len: 44,
    dmg: 0.32,
    trail: 0.05,
  },
  /** Merodach: Gilgamesh turun ke tanah, satu portal terbuka di sampingnya, ia mencabut Merodach lalu menerjang
   *  lurus ke depan (damage kritikal). descend/draw/aim/dash/recover = durasi tiap tahap (detik). */
  merodach: {
    descend: 0.7,
    draw: 1.0,
    aim: 0.75,
    lock: 0.25,
    dash: 0.34,
    recover: 1.0,
    len: 24,
    w: 1.9,
    dmg: 0.34,
    crit: 1.6,
  },
  /** Vimana (Fase 2): Gilgamesh duduk di singgasana kapal emas raksasa, terbang mengelilingi arena sepanjang Fase 2.
   *  Serbuan Langit = kapal melintas lurus di atas pemain sambil membom karpet senjata. */
  vimana: {
    warn: 1.0,
    fly: 2.6,
    height: 17,
    raidH: 12,
    len: 52,
    strip: 4.5,
    rate: 0.02,
    speed: 70,
    dmg: 0.08,
    /** Ukuran kapal (1 = panjang ±24 unit, bentang sayap ±32 unit). */
    size: 0.85,
    /** Posisi dudukan singgasana di koordinat lokal kapal (sebelum dikali size). */
    seatY: 2.25,
    seatZ: -5.2,
    /** Jelajah megah: kapal melayang tinggi di tepi arena menghadap pemain, bergeser pelan ke kiri-kanan
     *  (cruiseR = jarak dari pusat, sway = lebar ayunan dalam radian, swaySpeed = kecepatan ayunan). */
    cruiseR: 23,
    sway: 0.75,
    swaySpeed: 0.16,
  },
  /** Vimana: Gate of Babylon Raksasa (Fate/Zero) — portal raksasa di sekitar kapal menembakkan senjata proyektil raksasa. */
  ship: {
    warn: 1.1,
    dur: 3.8,
    portals: 8,
    every: 0.22,
    speed: 62,
    dmg: 0.11,
    r: 2.3,
    big: 2.4,
    size: 1.9,
    small: 0.08,
    smallDmg: 0.06,
    smallSpeed: 74,
  },
  /** Vimana: Salvo Sayap Harta — portal berjajar di kedua sisi kapal, menyapu arena kiri→kanan. */
  broadside: {
    warn: 0.9,
    dur: 3.0,
    portals: 6,
    rate: 0.045,
    speed: 72,
    dmg: 0.07,
    spread: 15,
    size: 1.25,
  },
  /** Ea (Fase 3, belum full power): Gelombang Aura — Ea diangkat & berputar, aura angin merah membesar lalu
   *  dilepas sebagai beberapa gelombang cincin angin yang menyebar dari Gilgamesh. Dash menembus gelombang (iframe). */
  eaAura: { hover: 6.2, charge: 1.3, waves: 4, gap: 0.75, speed: 13.5, w: 1.4, maxR: 32, dmg: 0.1 },
  /** Ea (Fase 3, belum full power): badai petir purba — aura listrik merah + sambaran petir bergelombang. */
  eaStorm: {
    hover: 6.2,
    waves: 3,
    per: 6,
    first: 0.9,
    gap: 1.05,
    warn: 0.85,
    r: 2.6,
    dmg: 0.1,
    spread: 22,
    auraR: 5.2,
    auraDmg: 0.04,
    auraTick: 0.5,
  },
  /** Ea (Fase 3): Terjangan Raja Penakluk — Gilgamesh turun, Ea berputar lalu MENERJANG 3x ke arah pemain
   *  meninggalkan jejak aura merah. aim = bidik (garis peringatan), dash = durasi terjangan, gap = jeda antar terjangan. */
  eaRush: {
    dashes: 3,
    aim: 0.75,
    dash: 0.32,
    gap: 0.45,
    len: 26,
    w: 2.6,
    dmg: 0.24,
    trail: 1.6,
    trailDmg: 0.05,
  },
  /** Sinematik Fase 3 (Fate/Zero, Gilgamesh vs Iskandar): portal di depan → kunci Ea keluar & diputar → garis-garis
   *  merah (sirkuit cahaya) mengalir dari langit → Ea utuh → aura menyeramkan (topan merah-hitam berlistrik + angin
   *  kencang) dihempaskan & menelan pemain → knockback JAUH ke tepi arena. Gilgamesh kebal selama sinematik.
   *  hitAt = jeda dari Ea utuh sampai aura mengenai, push = jarak lempar (dibatasi tepi arena), kbTime = lama terlempar,
   *  blastLen/blastW = panjang & lebar hempasan (lebih luas dari arena). */
  eaCine: {
    portal: 1.0,
    key: 1.4,
    red: 2.4,
    form: 1.2,
    blast: 2.0,
    dmg: 0.15,
    push: 46,
    kbTime: 0.9,
    hitAt: 0.4,
    blastLen: 80,
    blastW: 34,
    /** Hempasan murka setelah Break (fase 3): dmg = dmg × (rageBase + rageStep × (break ke-n − 1)), maks rageMax. */
    rageBase: 1.45,
    rageStep: 0.3,
    rageMax: 0.42,
  },
  /** Penjara Babylon: cincin portal mengurung pemain dengan satu celah keluar. */
  prison: {
    portals: 30,
    r: 11.5,
    gap: 3,
    warn: 1.3,
    dur: 2.8,
    rate: 0.006,
    speed: 64,
    dmg: 0.08,
    rings: 7,
    aimed: 0.5,
  },
  /** Ig-Alima: barisan portal Gate of Babylon BIASA berjajar dari Gilgamesh ke pemain, tiap titik dihujam
   *  pedang & tombak ukuran normal (per = jumlah senjata per titik). */
  igalima: { count: 9, step: 3.2, delay: 0.14, warn: 0.9, r: 2.1, dmg: 0.15, speed: 64, per: 3 },
  /** Fase 2: portal pengintai di langit yang sesekali menembak pemain (King of Heroes serius). */
  sniper: { portals: 8, every: 1.9, dmg: 0.05, speed: 76 },
  /** Akurasi: bidikan memprediksi gerak pemain & senjata yang melintas dekat pemain ikut mengenai. */
  aim: { lead: 0.85, bodyR: 0.95, bodyH: 2.4 },
  text: {
    enuma: "ENUMA ELISH: LARI KE ZONA SUCI — DI LUAR ZONA = MATI!",
    enkidu: "JERAT ENKIDU — DASH KELUAR DARI LINGKARAN!",
    bound: "TERJERAT! QUICK-SWAP KE HEALER / ALI (SHIELDER)!",
    exhaust: "GILGAMESH KELELAHAN — DEF −50%! SERANG DENGAN BURST!",
    phase2: "GILGAMESH MENAIKI VIMANA — TENGAH MALAM URUK!",
    phase3: "GILGAMESH TURUN DARI VIMANA — LANGIT MEMERAH, EA DIHUNUS!",
    ship: "GATE OF BABYLON RAKSASA — SENJATA RAKSASA DARI VIMANA, TERUS BERGERAK!",
    wall: "TEMBOK HARTA — BERGERAK KE SAMPING, HINDARI JALUR!",
    hunt: "RANTAI ENKIDU MENGEJAR — TERUS BERLARI & DASH MENGHINDAR!",
    huntBound: "TERJERAT ENKIDU — TEMBOK BABYLON DIBUKA!",
    huntDodge: "RANTAI ENKIDU DIHINDARI!",
    sunder: "ENUMA ELISH: PEMISAH LANGIT & BUMI — DASH MENEMBUS SAPUAN!",
    merodach: "MERODACH — GILGAMESH AKAN MENERJANG! DASH KE SAMPING!",
    merodachHit: "MERODACH — SERANGAN KRITIKAL!",
    intro1: "Zasshu... beraninya kau menginjakkan kaki di Uruk.",
    intro2: "Berlututlah di hadapan Raja. Akan kutunjukkan harta Babylon!",
    vimana: "VIMANA — MENJAUH DARI JALUR TERBANG!",
    prison: "PENJARA BABYLON — KUBAH HARTA! KELUAR LEWAT CELAH CAHAYA!",
    igalima: "IG-ALIMA — MENGHINDAR DARI GARIS PEDANG!",
    sniper: "GATE OF BABYLON TERBUKA PENUH — JANGAN BERHENTI BERGERAK!",
    broadside: "SALVO SAYAP HARTA — SAPUAN DARI SISI VIMANA, LARI KE ARAH BERLAWANAN!",
    eaAura: "EA: GELOMBANG AURA — DASH MENEMBUS CINCIN ANGIN MERAH!",
    eaStorm: "EA: BADAI PETIR PURBA — MENJAUH DARI GILGAMESH & LINGKARAN PETIR!",
    eaRush: "EA: TERJANGAN RAJA — DASH KE SAMPING DARI GARIS MERAH!",
    eaCine: "GILGAMESH MEMBUKA GERBANG — KUNCI EA DILEPASKAN!",
    cineLine: "Bangunlah, Ea. Panggung ini pantas untukmu!",
    cineBlast: "Rasakan angin yang membelah langit dan bumi... ENUMA ELISH!",
    rage: "GILGAMESH MURKA — EA DIANGKAT, AURA DIHEMPASKAN LAGI!",
    rageLines: [
      "Berani-beraninya kau membuatku berlutut... Terimalah murka Ea!",
      "Lagi?! Rasa sakitku akan kubalas berlipat ganda!",
      "Cukup, bedebah! Lenyaplah ditelan badai Ea!",
      "AKU RAJA SEGALA PAHLAWAN! MUSNAHLAH!",
    ],
    win: "Manusia yang layak... Kekuatanku kini menjadi milikmu!",
    /** Dialog saat bar nyawa pecah (break fase). */
    zasshu: "ZASSHU!!!",
    break2: "Beraninya kau melukai Raja... Rasakan langit Babylon dari atas Vimana!",
    break3: "Cukup sudah! Kuizinkan kau melihat pedang yang membelah langit dan bumi... Ea!",
  },
} as const;
/** Solid weapon/vestment impact families, distinct from the legacy light pillar. */
export const CELESTIAL_IMPACT = {
  sword: 7,
  wheel: 8,
  chain: 9,
  eclipse: 10,
  feathers: 11,
  spear: 12,
} as const;
/** Ultimate charge time and counterplay labels shown in the HUD. */
export const WORLD_NUKES = [
  {
    dur: 4.2,
    radius: 30,
    safeR: 3.8,
    damage: 3.2,
    hint: "BADAI SALJU ABADI — berlindung di kubah kristal es!",
  },
  {
    dur: 4.4,
    radius: 14,
    safeR: 0,
    damage: 3.5,
    hint: "METEOR LAVA RAKSASA — lari keluar dari kawah!",
  },
  {
    dur: 5,
    radius: 14,
    safeR: 0,
    damage: 3.8,
    hint: "PENGHAKIMAN KAISAR — HUJAN PEDANG GOUJIAN! LAWAN TARIKAN & LARI KELUAR LINGKARAN EMAS!",
  },
  {
    dur: 5.2,
    radius: 34,
    safeR: 4.2,
    damage: 4,
    hint: "⚠ DEKRET API SUCI: BERLINDUNG DI ALTAR API!",
  },
  // indeks 4 = Gilgamesh (punya ultimate sendiri, tidak memakai sistem ini)
  { dur: 5, radius: 30, safeR: 0, damage: 4, hint: "ENUMA ELISH" },
  // REGION BARU: ultimate Gajah Mada & Oda (dijalankan oleh AI khusus masing-masing, data ini hanya untuk HUD)
  {
    dur: 7,
    radius: 34,
    safeR: 0,
    damage: 3.4,
    hint: "⚠ AMUKTI PALAPA — BERDIRI DI JURING BERMOTIF SURYA EMAS!",
  },
  {
    dur: 11.2,
    radius: 34,
    safeR: 0,
    damage: 3.2,
    hint: "DAIROKUTEN MAOU — DOMAIN HONNO-JI! BACA GARIS SALVO & DASH MENEMBUS!",
  },
] as const;
/** Organic World Boss outlines are shared verbatim by the visible floor and collision. */
/** World Boss floors are this much wider than the regular arena; floor and collision share it. */
/** nuke World Boss 25/50 memotong 70% Max HP (true damage); nuke 75/100 = MATI bila kena. */
export const NUKE_HIT = { light: 0.7, lethal: 99 };
export const WORLD_ARENA_SCALE = 1.35;
export function organicArenaRadius(stage: number, angle: number) {
  const k = WORLD_ARENA_SCALE;
  // World Boss 25 diperluas (18.8 → 26) — padang salju terbuka tanpa pembatas
  if (stage === 10) return k * (26 + Math.sin(angle * 3 + 0.4) * 1.5 + Math.cos(angle * 5) * 1.1);
  // kawah World Boss 50 diperluas lagi (24 → 29) — kawah terbuka tanpa pembatas
  if (stage === 20) return k * (29 + Math.sin(angle * 5 + 0.3) * 1.3 + Math.cos(angle * 3) * 0.8);
  // REGION BARU Lantai 30: Pendopo Agung Majapahit — pelataran bata merah bundar
  if (stage === 30) return k * GAJAH_ARENA_R;
  // REGION BARU Lantai 40: Kastil Azuchi di bawah bulan darah — halaman batu bundar
  if (stage === 40) return k * ODA_ARENA_R;
  // Lantai 50: Colosseum Kekaisaran Qin — lantai batu bundar sempurna yang luas
  if (stage === 50) return k * QIN_ARENA_R;
  // Lantai 60: Istana Persepolis — lantai marmer bundar sempurna
  if (stage === 60) return k * CYRUS_ARENA_R;
  // Lantai 101: Alun-alun Uruk, lingkaran bata batu kapur bulat sempurna (lebih luas)
  if (stage === SECRET_STAGE) return k * 25;
  return ARENA_R;
}
/** The basalt caldera keeps its hexagonal banks; the other World Boss floors are organic. */
export function terrainHalfWidth(stage: number, z: number) {
  if (stage === 20) return 22 - Math.abs(z) * 0.2;
  return ARENA_R;
}
/** Lantai 1-24 memakai arena hutan salju yang lebih luas; lantai lain tetap ARENA_R. */
export const FROST_ARENA_R = 27;
export function isFrostStage(stage: number) {
  return stage >= 1 && stage <= 10;
}
/** arena kawah gunung berapi aktif, lebih luas lagi. */
export const VOLCANO_ARENA_R = 30;
export function isVolcanoStage(stage: number) {
  return stage > 10 && stage <= 20;
}
/** Plaza istana di pegunungan Tiongkok (Lantai 41-49), seluas arena kawah. */
export const CHINA_ARENA_R = 30;
export function isChinaStage(stage: number) {
  return stage > 40 && stage <= 50;
}
/** Jari-jari lantai Colosseum Qin (sebelum dikali WORLD_ARENA_SCALE). */
export const QIN_ARENA_R = 24;
/** Reruntuhan gurun Persepolis (Lantai 51-59), seluas plaza Tiongkok. */
export const PERSIA_ARENA_R = 30;
export function isPersiaStage(stage: number) {
  return stage > 50 && stage <= 60;
}
/** REGION BARU Lantai 21-29: pelataran candi di tengah hutan tropis Nusantara. */
export const NUSA_ARENA_R = 30;
export function isNusantaraStage(stage: number) {
  return stage > 20 && stage <= 30;
}
/** REGION BARU Lantai 31-39: hutan sakura di pesisir pantai dengan pemandangan Gunung Fuji. */
export const JAPAN_ARENA_R = 30;
export function isJapanStage(stage: number) {
  return stage > 30 && stage <= 40;
}
/** Jari-jari arena World Boss Gajah Mada (Pendopo Majapahit) & Oda Nobunaga (Kastil Bulan Darah). */
export const GAJAH_ARENA_R = 24;
export const ODA_ARENA_R = 24;
/** Lantai 61: Arena Uruk Malam — Gilgamesh King of Heroes. */
export function isUrukStage(stage: number) {
  return stage >= 61;
}
/** Jari-jari lantai Istana Persepolis (Lantai 60, sebelum dikali WORLD_ARENA_SCALE). */
export const CYRUS_ARENA_R = 24;
/** Mob biasa memakai arena lebar di semua region (bukan arena World Boss). */
export function isWideRegionStage(stage: number) {
  return stage >= 1 && stage <= FINAL_STAGE && !isWorldBossWave(stage);
}
export function regularArenaR(stage: number) {
  return isFrostStage(stage)
    ? FROST_ARENA_R
    : isVolcanoStage(stage)
      ? VOLCANO_ARENA_R
      : isChinaStage(stage)
        ? CHINA_ARENA_R
        : isPersiaStage(stage)
          ? PERSIA_ARENA_R
          : isNusantaraStage(stage)
            ? NUSA_ARENA_R
            : isJapanStage(stage)
              ? JAPAN_ARENA_R
              : ARENA_R;
}
export function constrainTerrain(stage: number, x: number, z: number) {
  if (stage === PRACTICE_STAGE) {
    // batas dunia = padang pasir luas (tembok & sungai ditangani exploreStep di engine)
    if (exploreActive()) return exploreClamp(x, z);
    // ARENA LATIHAN Oasis: lingkaran super luas (5× arena biasa)
    const length = Math.hypot(x, z),
      scale = length > PRACTICE_R ? PRACTICE_R / length : 1;
    return { x: x * scale, z: z * scale };
  }
  if (isWorldBossWave(stage)) {
    // Semua arena World Boss (10/20/30/40/50/60 & 61) berbentuk lingkaran organik
    const length = Math.hypot(x, z);
    const limit = organicArenaRadius(stage, Math.atan2(z, x));
    const scale = length > limit ? limit / length : 1;
    return { x: x * scale, z: z * scale };
  }
  if (!isWorldBossWave(stage)) {
    const length = Math.hypot(x, z);
    const R = regularArenaR(stage);
    const scale = length > R ? R / length : 1;
    return { x: x * scale, z: z * scale };
  }
  const zz = Math.max(-21, Math.min(21, z));
  const width = terrainHalfWidth(stage, zz);
  return { x: Math.max(-width, Math.min(width, x)), z: zz };
}
/** Anastasya's E: lance flight. Freezes the whole arena on cast, then anything that comes within `auraR`. */
export const ANA_E = {
  dur: 15,
  freezeAll: 3.5,
  auraR: 6,
  auraFreeze: 0.6,
  lance: [145, 160, 180, 325],
};
/** Combo tombak Anastasya (mode E) — 6 gerakan: tusuk, sapuan, putaran, tebasan naik, hujaman, lalu penutup
 *  BUSUR ES RAKSASA: tombaknya sendiri jadi anak panah, melesat menembus barisan dan meledak jadi badai es. */
export const ANA_COMBO = {
  steps: 6,
  dmg: [150, 165, 180, 200, 260] as const,
  dur: [0.36, 0.4, 0.46, 0.42, 0.6, 1.45] as const,
  /** langkah maju tiap gerakan (biar combo terasa mengalir, tidak diam di tempat) */
  lunge: [2.2, 1.6, 0, 2.4, 3.2] as const,
  /** PECAH KRISTAL: musuh yang sedang membeku dan terkena tombak pecah → damage bonus besar + pecahan es */
  shatter: 240,
  /** penutup: Anastasya TERBANG, busur es ramping (seukuran tombaknya) muncul di depannya, tombak jadi anak panah
   *  menghujam KE BAWAH lalu LEDAKAN ES. rise = waktu naik, draw = tarik busur, fall = lama panah jatuh,
   *  sky = ketinggian terbang. Damage disesuaikan: hujaman tombak lebih terpusat (arrow/arrowR), ledakan sedikit
   *  lebih kecil mengikuti ukuran panah yang kini normal. */
  bow: {
    rise: 0.36,
    draw: 0.5,
    fall: 0.24,
    sky: 12,
    len: 22,
    w: 1.6,
    arrow: 560,
    arrowR: 2.4,
    boom: 720,
    boomR: 5.8,
    freeze: 2.2,
    crack: 140,
    cracks: 6,
    crackLen: 8,
  },
};
/** Il Capitano: aerial combo damage while flying and the aimed recast plunge. */
export const CAP_E = {
  dur: 10,
  air: [215, 190, 240, 380],
  plunge: 780,
  plungeR: 8,
  plungeTime: 0.6,
};
/** Three monoliths: 180 landing damage each, then the existing 1120 shatter after three seconds. */
export const CAP_Q = {
  count: 3,
  fall: 0.7,
  stand: 3,
  scale: 2,
  fallDmg: 180,
  dmg: 1120,
  impactR: 7.5,
  quake: 420,
  spikeDur: 5,
  spikeTick: 0.5,
  spikeDmg: 140,
  spikeR: 9.5,
  spikeScale: 1.9,
};
/** Pierro's E: the visible singularity, pull radius and damaging centre all use this expanded reach. */
export const VOID_E = { dur: 6, r: 9.5, damageR: 8.5, pull: 9, tick: 0.5, dmg: 24 };
/** Pierro's Ulti: 5 Pilar Mata Fatui dijatuhkan dari portal sihir di langit. 4 pilar besar, lalu pilar ke-5
 *  SUPER RAKSASA dari portal yang lebih besar. Sebelum jatuh ada laser tipis ungu ke bawah (penanda arah jatuh),
 *  bekasnya retakan listrik ungu di tanah. warn = lama laser penanda, fall = lama jatuh, scale = skala pilar. */
export const PIERRO_Q = {
  count: 5,
  gap: 1.15,
  warn: 1.0,
  warnLast: 1.7,
  fall: 0.22,
  crack: 2.4,
  scale: 1,
  scaleLast: 2.6,
  dmg: 380,
  r: 5.5,
  dmgLast: 1300,
  rLast: 12,
};
/** Holy covenant survives hero switching; all heroes share its healing and critical bonuses. */
export const RIN_E = {
  dur: 14,
  healPerSecond: 0.03,
  critRate: 0.3,
  critDamage: 0.6,
  laser: 140,
  laserFinish: 210,
  range: 26,
  width: 1.1,
};
export const ANA_Q = { nuke: 1450, radius: 11 };

/** Gilgamesh basic attack: three golden swords every 0.4 seconds. */
/** serangan biasa = 7 senjata BERBEDA beruntun dari SATU portal (pedang, tombak, flamberge, kapak, pedang
 *  raksasa, tombak sabit, tombak api) — `gap` jeda antar senjata, `interval` jeda antar rentetan. */
export const GIL_ATK = {
  swords: 7,
  dmg: 95,
  interval: 0.78,
  speed: 38,
  gap: 0.075,
  /** combo 5 gerakan — tiap gerakan SATU portal terbuka (posisi berbeda), Gilgamesh sendiri
   *  mencabut & memegang senjatanya: 1 pedang tebas, 2 tombak tusuk, 3 kapak lompat hujam, 4 keris tebas naik,
   *  5 busur emas → laser emas tipis + knockback. `dur` = lama tiap gerakan, `hit` = fraksi saat damage, `dmg` per gerakan. */
  steps: 5,
  dur: [0.5, 0.55, 0.72, 0.5, 0.78] as readonly number[],
  hit: [0.42, 0.5, 0.62, 0.45, 0.55] as readonly number[],
  combo: [520, 560, 820, 600, 900] as readonly number[],
  reach: [5.2, 7.5, 4.6, 4.8, 30] as readonly number[],
  push: 4.5,
};
/** Gilgamesh terbang LEBIH TINGGI saat Gate of Babylon (hover 9 → 14) & damage per senjata di-nerf (250 → 165). */
export const GIL_E = {
  portals: 150,
  weapons: 250,
  dur: 6,
  cd: 1.5,
  dmg: 110,
  hitR: 1.7,
  rMin: 18,
  rMax: 25,
  yMin: 7,
  yMax: 20,
  spacing: 3.5,
  speed: 48,
  hover: 14,
  stuck: 0.6,
};
export const GIL_E_CD = GIL_E.dur + GIL_E.cd;
/** SKILL BARU Gilgamesh playable (T) "Hempasan Aura Ea" — seperti Break Fase 3 World Boss (Fate/Zero, Gilgamesh vs Iskandar):
 *  Gilgamesh melayang, mengangkat Ea yang berputar (garis merah mengalir ke Ea), lalu MENGHEMPASKAN topan aura merah-hitam
 *  berlistrik ke depan. Kerucut sepanjang `len` (sudut ±`half` rad): hantaman inti `dmg` + gelombang topan `tickDmg` tiap `tick` dtk
 *  selama `storm` dtk, mob terdorong jauh `push`. Kebal selama skill. */
/** T kini memakai sinematik Break Fase 3 boss sebelum hempasan — portal emas terbuka → KUNCI Ea (belum jadi) keluar & diputar
 *  → langit memerah, tirai/garis merah turun dari langit menyatu ke kunci → Ea terbentuk → hempasan. `raise` = total sinematik.
 *  CD 16 → 10 dtk, damage dinaikkan (45.000 → 90.000, tick 2.500 → 5.000). */
/** sinematik kunci/tirai merah DIHAPUS — Ea langsung diangkat & berputar (`raise` 1,1 dtk) lalu MERAUNG:
 *  gelombang suara-angin merah-hitam ke depan dengan petir TIPIS di area raungan (petir besar menyebar dihapus). Semua musuh di
 *  area — TERMASUK World Boss — terhempas sampai ujung arena. CD 10 dtk, damage di-nerf (130.000 → 65.000, tick 7.000 → 2.800). */
/** Raungan Ea kini topan berputar dari ujung Ea (seperti Break Fase 3 boss); damage di-nerf lagi
 *  (65.000 → 42.000, tick 2.800 → 1.800). Gate of Babylon 165 → 110 per senjata, Enkidu: Tembok Babylon 330 → 220,
 *  Enuma Elish 100.000 → 80.000. */
// kolom sirkuit naik (col) → runtuh dari atas jadi 1 garis ke kunci (fall) → portal emas, Ea jadi keluar (gate) → raungan
/** portal di SAMPING (portal) → kunci Ea keluar (key) → digenggam & DIANGKAT (lift) → baru garis merah keluar (col)
 *  → semua menyusut jadi BOLA EMAS terang (fall) → bola berubah jadi PORTAL (form) → Ea keluar dari portal emas (gate) → raungan. */
export const GIL_T = {
  cd: 10,
  portal: 0.45,
  key: 0.6,
  lift: 0.6,
  red: 0,
  form: 0.45,
  col: 1.4,
  fall: 0.7,
  gate: 0.7,
  raise: 4.9,
  storm: 1.8,
  len: 36,
  half: 0.85,
  dmg: 42000,
  tick: 0.25,
  tickDmg: 1800,
  push: 70,
  height: 6,
};
/** jangkauan kini sampai UJUNG arena (min `len`, atau diameter arena), kerucut lebih lebar (±0.85 rad),
 *  topan lebih lama (2.8 dtk), damage 90.000→130.000 & tick 5.000→7.000, mob terpental sampai tepi arena (`push` 60 m/dtk). */
/** Tembok Babylon" — SAMA seperti skill boss Gilgamesh (Rantai Enkidu: Perburuan → Tembok Babylon):
 *  Gilgamesh TERBANG (`hover`), rantai Enkidu (jumlah = GIL_R.chains) melesat dari portal di sekeliling musuh & MENGEJAR
 *  lebih agresif (`chase`/`accel`), menjerat, lalu TEMBOK BABYLON raksasa (grid `cols`×`rows`, lebar `spread`, berlapis ke
 *  belakang `rowGap` & ke atas `rowH`) terbuka di belakang Gilgamesh dan menembak SERENTAK 2 salvo + rentetan.
 *  `wait` = batas tunggu rantai sebelum tembok tetap dibuka. */
/** F terbang lebih tinggi (hover 6 → 12) & damage di-nerf (520 → 330). */
/** semua portal jangkar SEJAJAR (satu lingkar, radius & jeda sama), rantai lebih PANJANG (`chainMax`) dengan
 *  jarak mata rantai tetap (`linkGap`, tidak melar). Lewat `chainMax` tanpa kena = MELESET (tidak ada jerat otomatis). */
export const GIL_F = {
  cd: 7,
  dur: 3.2,
  open: 0.45,
  hover: 12,
  wait: 1.6,
  chase: 32,
  accel: 26,
  spawnR: 13,
  chainMax: 34,
  linkGap: 0.3,
  links: 116,
  cols: 12,
  rows: 4,
  spread: 30,
  back: 3,
  rowGap: 1.6,
  rowH: 3.0,
  baseY: 0.6,
  delay: 0.55,
  volleyGap: 0.4,
  stream: 0.03,
  weapons: 200,
  dmg: 220,
  hitR: 1.7,
  speed: 70,
  range: 42,
  variants: 10,
};
/** portal di samping → cabut Merodach → TERJANG menusuk (kritikal).
 *  Bisa di-SPAM 3x (`charges`, jeda `gap`), lalu cooldown `cd`. Tiap terjangan yang kena menambah 1 stack
 *  "Restu Merodach": damage Ea (Enuma Elish & Hempasan Aura Ea) +`eaBuff` per stack (maks `charges`), bertahan `buffDur` dtk,
 *  habis dipakai saat Ea dilepaskan. `window` = batas waktu menghabiskan 3 charge sebelum cooldown berjalan. */
/** animasi Merodach diperlambat (cabut 0,16 → 0,34 dtk, terjang 0,22 → 0,4 dtk) agar terlihat jelas & berwibawa. */
export const GIL_M = {
  charges: 3,
  cd: 7,
  gap: 0.8,
  window: 6,
  draw: 0.34,
  dash: 0.4,
  len: 11,
  w: 2.6,
  dmg: 2400,
  eaBuff: 0.25,
  buffDur: 15,
};
export const GIL_R = { chains: 10, bind: 5, fade: 8, r: 7, vuln: 0.25, dmgMin: 300, dmgMax: 500 };
export const GIL_Q = {
  cost: 100,
  cd: 26,
  rise: 1.2,
  /** Gilgamesh lebih LAMA di atas (1,4 → 3,2 dtk): Ea diangkat, 2 petir menyambar & menyatu di ujung Ea jadi cahaya emas. */
  /** urutan baru di udara (total `spin`): portal emas terbuka DI ANTARA KAKI → Ea naik keluar dari portal (portal)
   *  → digenggam & diangkat (grab) → petir & badai dari langit perlahan MASUK & menyatu ke pucuk Ea jadi kekuatan emas (gather)
   *  → diam sebentar (still) → petir emas tipis menjalar di pucuk saat Ea mulai berputar makin cepat (spinUp) → dihempaskan. */
  portal: 0.9,
  grab: 0.8,
  gather: 2.8,
  still: 0.8,
  spinUp: 1.3,
  spin: 6.6,
  /** (lama, tidak dipakai lagi) */
  bolt1: 0.18,
  bolt2: 0.4,
  merge: 0.62,
  /** Jarak titik hantaman di depan Gilgamesh (lurus searah bidikan Ea). */
  reach: 20,
  reachMin: 8,
  strike: 0.45,
  /** setelah hempasan Gilgamesh TETAP melayang sampai semua efek Ea habis (`hold`), baru turun pelan & angkuh. */
  hold: 2.6,
  /** turun pelan & megah setelah hempasan (sebelumnya 1 dtk jatuh cepat). */
  descend: 2.4,
  /** Enuma Elish playable dibuff jadi ±100.000 damage. */
  /** damage ulti DISETARAKAN dengan ulti Xbalaque di inti meteor: 9.500 × pengali hero Xbalaque 7 × inti 1,5 = 99.750,
   *  lalu sama-sama AUTO KRITIKAL (pengali hero Gilgamesh = 1, jadi angka dasarnya langsung 99.750). */
  nuke: 99750,
  slow: 0.5,
  slowScale: 0.3,
  /** Gilgamesh terbang JAUH lebih tinggi saat Enuma Elish (14 → 30). */
  height: 30,
  text: "ENUMA ELISH",
};

export function divinePunishment(base: number, marked: boolean) {
  return marked ? base * (1 + GIL_R.vuln) : base;
}
export function shieldActive(shield: number, bound: boolean) {
  return shield > 0 && !bound;
}
export function enkiduSpearPose(a: { x: number; y: number; z: number; ex: number; ez: number }) {
  const dx = a.ex - a.x,
    dy = -0.14 - a.y,
    dz = a.ez - a.z;
  const length = Math.hypot(dx, dy, dz) || 1;
  const direction = { x: dx / length, y: dy / length, z: dz / length };
  return {
    x: a.ex - direction.x * 0.96,
    y: -0.14 - direction.y * 0.96,
    z: a.ez - direction.z * 0.96,
    direction,
  };
}
/** Spaced dome portals; deterministic fallback also supports seeded/repeating RNGs. */
export function babylonPortals(rng: () => number = Math.random) {
  const out: { x: number; y: number; z: number }[] = [];
  const insert = (x: number, y: number, z: number) => {
    if (
      out.length < GIL_E.portals &&
      out.every(
        (q) => (q.x - x) ** 2 + (q.y - y) ** 2 + (q.z - z) ** 2 >= GIL_E.spacing ** 2 - 1e-8,
      )
    )
      out.push({ x, y, z });
  };
  for (let tries = 0; out.length < GIL_E.portals && tries < 20000; tries++) {
    const a = rng() * Math.PI * 2,
      r = GIL_E.rMin + rng() * (GIL_E.rMax - GIL_E.rMin),
      y = GIL_E.yMin + rng() * (GIL_E.yMax - GIL_E.yMin);
    insert(Math.cos(a) * r, y, Math.sin(a) * r);
  }
  for (let y = GIL_E.yMin; y <= GIL_E.yMax; y += GIL_E.spacing)
    for (let r = GIL_E.rMin; r <= GIL_E.rMax; r += GIL_E.spacing) {
      const n = Math.floor((Math.PI * 2) / (2 * Math.asin(GIL_E.spacing / (2 * r))));
      for (let i = 0; i < n; i++)
        insert(Math.cos((i * Math.PI * 2) / n) * r, y, Math.sin((i * Math.PI * 2) / n) * r);
    }
  return out;
}
/** Arthur Pendragon (Prototype) - Wind */
export const ARTHUR_ATK = { dmg1: 140, dmg2: 160, dmg3: 190, dmg4: 280, interval: 0.32, speed: 42 };
export const ARTHUR_E = {
  cd: 5,
  dur: 1.35,
  windup: 0.2,
  dash: 0.7,
  len: 28,
  w: 3.6,
  r: 6.5,
  dmg: 820,
  speedBuff: 0.4,
  buffDur: 6,
  /** bor angin yang SAMA terus memanjang dari ujung terjangan (jarak, lebar, damage, lama melesat) — tidak ditumpuk */
  waveLen: 18,
  waveW: 3,
  waveDmg: 560,
  waveTime: 0.4,
  /** cooldown E selama Excalibur aktif (segel terbuka) → bisa di-spam */
  spamCd: 0.9,
};
/** CD segel 3 dtk; tebasan dash ke-3 dinerf (x1.6 → x1.1). */
export const ARTHUR_R = { cd: 3, dashLen: 14, dmg: 480, shred: 0.25, shredDur: 5, lastMul: 1.1 };
/** Seal Thirteen (lore Proto Arthur): Excalibur terkunci sampai 13 segel disetujui para ksatria Meja Bundar.
 *  Tiap dash Seal Thirteen (R) = 1 segel. Segel habis dipakai saat Excalibur dilepaskan. */
/** skill E juga memberi 2 segel. */
export const ARTHUR_SEAL = {
  need: 13,
  fromE: 2,
  knights: [
    "Bedivere",
    "Gareth",
    "Lamorak",
    "Gawain",
    "Kay",
    "Palamedes",
    "Agravain",
    "Tristan",
    "Mordred",
    "Lancelot",
    "Galahad",
    "Percival",
    "Arthur",
  ] as const,
};
/** Excalibur memakai pengali damage Arthur sendiri (x5, bug pengali x8 Rinnedottir dihapus).
 *  Ledakan inti 12.500 x5 x1,45 (buff segel terbuka) = ±90.000 — sedikit di bawah Enuma Elish (100.000). */
export const ARTHUR_Q = {
  cd: 12,
  nuke: 12500,
  buffDur: 10,
  dmgBuff: 0.45,
  range: 38,
  width: 8,
  blast: 15,
};

export const CRIT = { rate: 0.05, damage: 0.5 };
export function criticalStats(buffed: boolean) {
  return {
    rate: CRIT.rate + (buffed ? RIN_E.critRate : 0),
    damage: CRIT.damage + (buffed ? RIN_E.critDamage : 0),
  };
}
export function criticalHit(base: number, buffed: boolean, roll: number) {
  const stats = criticalStats(buffed);
  const crit = roll < stats.rate;
  return { damage: base * (crit ? 1 + stats.damage : 1), crit };
}
/** Pegasus cycles between diving, a feather tempest and sun beams; expiry always triggers a nova. */
export const PEGASUS = {
  dur: 14,
  rise: 0.8,
  dive: 0.75,
  high: 7.5,
  back: 5,
  dmg: 540,
  r: 5,
  entry: 320,
  entryR: 8,
  radiance: 1.1,
  beams: 6,
  beamDmg: 440,
  beamR: 2.6,
  tempest: 380,
  tempestR: 8,
  nova: 900,
  novaR: 12,
};
/**
 * SKILL BARU (tombol R) untuk 4 hero utama agar bisa bersaing dengan hero baru.
 *  - Anastasya "Mahkota Bintang Beku": halo kristal raksasa turun, 3 gelombang kristal es meledak berlapis (makin luas),
 *    mob membeku, boss slow, semua musuh terkena Cryo-shred (RES turun) & tim mendapat lifesteal tombak.
 *  - Rinnedottir "Tombak Penghakiman Suci": tombak cahaya jatuh ke ≤8 musuh + ledakan suci, heal tim, buff kritikal.
 *  - Il Capitano "Tebasan Gletser Hitam": menerjang lurus (kebal), tebasan sabit obsidian lalu duri es meletus di sepanjang jalur.
 *  - Pierro "Penjara Petir Fatui": petir berantai melompat ke ≤10 musuh (stun mob), lalu sambaran petir susulan di tiap target.
 */
export const ANA_R = {
  warn: 0.45,
  waves: [
    { r: 4.5, dmg: 260 },
    { r: 7.5, dmg: 300 },
    { r: 11, dmg: 520 },
  ] as const,
  gap: 0.32,
  freeze: 2.2,
  slow: 4,
  shredDur: 6,
  /** setelah mahkota meledak, SELURUH ARENA membeku 10 dtk secara OFF-FIELD (tetap jalan walau ganti hero):
   *  lantai jadi es, semua mob & elite membeku di tempat, boss diperlambat berat, damage Cryo berkala tiap detik. */
  frost: { dur: 10, tick: 1, dmg: 70, bossSlow: 0.6 },
};
export const RIN_R = {
  targets: 8,
  range: 24,
  delay: 0.55,
  gap: 0.08,
  dmg: 520,
  r: 3.2,
  heal: 0.12,
  critDur: 5,
  nova: 380,
  novaR: 7,
};
export const CAP_R = {
  len: 11,
  w: 3.2,
  dash: 0.24,
  dmg: 640,
  spikeDelay: 0.35,
  spikes: 6,
  spikeDmg: 320,
  spikeR: 2.8,
  slow: 3,
};
export const PIERRO_R = {
  range: 22,
  jumps: 10,
  hop: 9,
  dmg: 120,
  stun: 1.4,
  strikeDelay: 0.55,
  strike: 160,
  strikeR: 3,
};
/** Seconds a floating damage number stays on screen. */
export const DMG_NUM_LIFE = 0.9;

export interface HeroDef {
  name: string;
  element: string;
  eName: string;
  qName: string;
  eCd: number;
  qCd: number;
  rName?: string;
  rCd?: number;
  /** Skill ke-3 (tombol T / F). */
  tName?: string;
  tCd?: number;
  /** Skill ke-4 (tombol F) — khusus Gilgamesh. */
  fName?: string;
  fCd?: number;
}
export const HEROES: readonly HeroDef[] = [
  {
    name: "Anastasya",
    element: "Cryo",
    eName: "Tombak Es",
    qName: "Cryo Burst",
    eCd: 8,
    qCd: 17,
    rName: "Mahkota Bintang Beku",
    rCd: 9,
  },
  {
    name: "Rinnedottir",
    element: "Holy",
    eName: "Covenant Suci",
    qName: "Pegasus",
    eCd: 12,
    qCd: 18,
    rName: "Tombak Penghakiman Suci",
    rCd: 10,
  },
  {
    name: "Il Capitano",
    element: "Obsidian",
    eName: "Obsidian Flight",
    qName: "Gunung Es",
    eCd: 9,
    qCd: 12,
    rName: "Tebasan Gletser Hitam",
    rCd: 8,
  },
  {
    name: "Pierro",
    element: "Electro",
    eName: "Pusaran Void",
    qName: "Pilar Mata Fatui",
    eCd: 7,
    qCd: 16,
    rName: "Penjara Petir Fatui",
    rCd: 9,
  },
  {
    name: "Gilgamesh",
    element: "Sovereign",
    eName: "Gate of Babylon",
    qName: "Enuma Elish",
    eCd: GIL_E_CD,
    qCd: 15,
    rName: "Merodach",
    rCd: 7,
    tName: "Raungan Ea",
    tCd: 10,
    fName: "Enkidu: Tembok Babylon",
    fCd: 7,
  },
  {
    name: "Arthur",
    element: "Wind",
    eName: "Invisible Air",
    qName: "Excalibur Proto",
    eCd: 5,
    qCd: 12,
    rName: "Seal Thirteen",
    rCd: 3,
  },
  {
    name: "Ghost",
    element: "Arwah",
    eName: "Teknik Senjata Arwah",
    qName: "Kutukan Darah",
    eCd: 7,
    qCd: 10,
    rName: "Ganti Senjata",
    rCd: 0.5,
  },
  {
    name: "Ali",
    element: "Tanah",
    eName: "Perisai Pasir",
    qName: "Tantangan Zulfikar",
    eCd: 11,
    qCd: 14,
  },
  {
    name: "Rukkhadevata",
    element: "Dendro",
    eName: "Sanctuary of Skandha",
    qName: "Heart of Irminsul",
    eCd: 5,
    qCd: 25,
    rName: "Taman Sumeru",
    rCd: 14,
    tName: "Jerat Akar Kusuma",
    tCd: 16,
  },
  {
    name: "Firman",
    element: "Air",
    eName: "Rantai Abyss",
    qName: "Tebasan Water Jet",
    eCd: 4,
    qCd: 12,
    rName: "Grimoire Bintang Biru",
    rCd: 6,
    tName: "Pedang Hitam Grimoire",
    tCd: 12,
  },
  {
    name: "Xbalaque",
    element: "Pyro",
    eName: "Aura Api Purba",
    qName: "Meteor Matahari Purba",
    eCd: 14,
    qCd: 15,
    rName: "Sinar Api Natlan",
    rCd: 9,
    tName: "Tendangan Elang Api",
    tCd: 8,
  },
  {
    name: "Heracles",
    element: "Physical",
    eName: "Mad Titan Charge",
    qName: "Nine Lives",
    eCd: 9,
    qCd: 18,
    rName: "Eye of the Mind",
    // cooldown counter dipangkas drastis (8 → 3 dtk)
    rCd: 3,
    tName: "Frenzied Rampage",
    tCd: 15,
  },
];
/** Indeks hero baru di HEROES. */
export const GHOST_HERO = 6;
export const ALI_HERO = 7;
/** HERO BARU: Rukkhadevata — Dewi Kebijaksanaan Irminsul (Dendro, Off-Field Sub-DPS & Elemental Enabler). */
export const RUKKHA_HERO = 8;
/**
 * Rukkhadevata (Dendro). Damage dikali HERO_DAMAGE[8].
 *  - Serang biasa "Emerald Leaf Volley": 3 kelopak zamrud homing + hit ke-4 sulur akar cahaya (AoE + Root mob 1.5 dtk).
 *  - E "Sanctuary of Skandha" (CD 5 dtk): gelombang zamrud menandai ≤6 musuh dengan Segel Irminsul & menghubungkan
 *    mereka dengan rantai cahaya 12 dtk (tetap aktif walau ganti hero). Hero lain memukul musuh bertanda →
 *    seluruh musuh terhubung kena Chain Reaction Dendro. Selama rantai aktif damage yang diterima tim −20%.
 *  - Q "Heart of Irminsul" (CD 20 dtk, durasi 15 dtk): Pohon Kristal Irminsul raksasa tumbuh di luar tepi arena,
 *    langit berubah malam kosmik. Akasha Blessing untuk hero aktif (+25% kecepatan serang, +20% damage,
 *    CD E −2 dtk), jarum embun zamrud jatuh tiap 1.5 dtk, dan rantai E beresonansi emas-zamrud (+30% reaksi).
 */
export const RUKKHA = {
  atk: {
    dmg: [62, 66, 72] as const,
    speed: 17,
    range: 19,
    life: 1.5,
    r: 0.55,
    dur: [0.34, 0.34, 0.38, 0.66] as const,
  },
  root: { dmg: 155, r: 3.4, delay: 0.3, hold: 1.5 },
  e: {
    dur: 12,
    max: 6,
    range: 24,
    waveDmg: 90,
    waveR: 16,
    chain: 125,
    chainCd: 0.4,
    reduction: 0.2,
  },
  q: {
    dur: 30,
    atkSpeed: 0.25,
    dmgBuff: 0.2,
    eCdCut: 2,
    needleEvery: 1.5,
    needles: 5,
    needleDmg: 135,
    needleR: 2.4,
    needleFall: 0.55,
    resonance: 0.3,
    bloomDmg: 260,
    bloomR: 7,
  },
  /** Reaksi DENDRO BLOOM: benih cahaya mekar & meledak di sekitar musuh. */
  bloom: { r: 4, mul: 0.6 },
  /** SKILL BARU R "Taman Sumeru": seluruh lantai arena jadi padang rumput hijau berbunga 10 dtk —
   *  heal tim tiap detik & musuh di atas rumput tertempel aura Dendro (siap direaksikan). */
  r: { dur: 10, heal: 0.025, tick: 1, auraEvery: 2, dmg: 45 },
  /** SKILL BARU T "Jerat Akar Kusuma": sulur berbunga mengikat SEMUA musuh di arena — mob terjerat 3 dtk,
   *  semua musuh (termasuk boss) slow 6 dtk, dan Penetrasi Reaksi tim +20% selama 8 dtk. */
  t: { bind: 3, slow: 6, buff: 0.2, buffDur: 8, dmg: 120 },
  /** Reaksi Dendro baru. */
  react: {
    spread: 1.6,
    lunarBloom: 2.0,
    lunarBloomR: 5,
    lunarBloomAoe: 0.7,
    burgeon: 1.5,
    burgeonR: 6,
    stellarR: 7,
    stellarAoe: 0.55,
    stellarPull: 2.5,
    crystal: 1.3,
    crystalShield: 0.08,
    crystalDur: 6,
  },
};
/** HERO BARU: Firman — suami Rukkhadevata, penyihir Air dengan Grimoire mekanik berhalaman hitam. */
export const FIRMAN_HERO = 9;
/**
 * Firman (Air). Damage dikali HERO_DAMAGE[9].
 *  - Serang biasa: peluru air dari Grimoire (3 tembakan + tembakan ke-4 pilar air). Mode Pedang Hitam: tebasan + cipratan air, auto kritikal.
 *  - E "Rantai Abyss" (CD 5): 20 rantai hitam keluar dari portal air, menancap acak ke tanah & mengenai musuh.
 *    Mob terjerat; BOSS dijerat rantai BERDURI (damage berkala) + slow 7 dtk.
 *  - R "Grimoire Bintang Biru": Grimoire terbuka, percikan bintang biru — kroco & boss elit/mini saling menyerang;
 *    World Boss terkena DEF −40% selama 5 dtk.
 *  - T "Pedang Hitam Grimoire": 10 dtk serangan biasa pakai pedang hitam, auto kritikal & cipratan air. Skill lain terkunci.
 *  - Q "Tebasan Water Jet": laser air dari jari sejauh ujung arena — tusukan lurus lalu tebasan putar 360° ke semua musuh.
 *  - CD: E 4 dtk, R 10 dtk, T 12 dtk, Q 12 dtk.
 */
export const FIRMAN = {
  atk: {
    dmg: [60, 64, 70, 140] as const,
    speed: 30,
    life: 1.1,
    r: 0.6,
    dur: [0.3, 0.3, 0.34, 0.6] as const,
    spoutR: 3.2,
  },
  /** tebasan pedang hitam DIPERBESAR (jangkauan & damage) + aura air biru; hit ke-4 tebasan putar 360°. */
  /** 6 jurus (diagonal, sapuan balik, tusukan menerjang, tebasan naik, putaran ganda, hujaman) & jauh lebih sakit. */
  sword: {
    dur: 10,
    steps: 6,
    dmg: [185, 195, 240, 225, 150, 520] as const,
    range: 6.8,
    half: 1.6,
    splashR: 4.4,
    splash: 0.6,
    atkDur: [0.3, 0.3, 0.36, 0.36, 0.5, 0.62] as const,
    thrustLen: 9,
    slamR: 6.5,
  },
  e: {
    chains: 20,
    range: 22,
    delay: 0.35,
    dmg: 85,
    r: 1.6,
    bind: 2.2,
    slow: 7,
    thornDps: 60,
    thornTick: 0.5,
  },
  /** CD 6 dtk; SEMUA musuh yang terkena (bukan hanya World Boss) DEF −40% selama efek. */
  r: { range: 28, charm: 6, wbDef: 0.4, wbDur: 6, foeDmg: 70, foeCd: 0.9 },
  /** pengisian sigil air → tusukan water jet tebal → tebasan PUTAR PENUH 360° menebas SEMUA musuh. */
  q: {
    aim: 0.6,
    thrust: 0.4,
    sweep: 1.35,
    arc: Math.PI * 2,
    w: 1.2,
    thrustDmg: 950,
    sweepDmg: 1250,
    len: 70,
  },
  /** Lunar Bloom pasangan suami-istri (Firman + Rukkhadevata dalam satu party): semua reaksi Bloom auto kritikal & lebih kuat. */
  couple: { bloomMul: 1.25 },
  /** berpelukan lalu 3 serangan bersama. */
  lovers: { cd: 25, hug: 1.5, gap: 0.62, hits: [900, 1100, 1800] as const, r: [8, 9, 12] as const },
};
/**
 * REVISI v40 — WUJUD BAYANGAN FIRMAN "SHADOW OF VANITAS" — ROMBAK SKILL (dominan HITAM & BIRU, tanpa emas).
 *  Hanya bisa dibuka 17.00–05.00 (jam game); fajar tiba → wujud kembali sendiri. Tombol khusus V.
 *  - Pasif terbang: di Uruk bisa TERBANG tinggi & berdiri di tempat tinggi mana pun.
 *  - Serang biasa "Obsidian Shadow Arts": 3 tebasan pedang hitam + gelombang Kitab Vanitas (hit ke-4, Dual Gaze).
 *  - E (Skill 1) "Blink: Backstab": teleport secepat kedipan mata ke BELAKANG musuh → tebas punggung, darah memercik,
 *    musuh terpental jauh & STUN 1 detik.
 *  - Q (Skill 2) "Hundred Azure Threads": ratusan BENANG SLIME BIRU tipis menusuk & mengikat musuh, DEF −70%, darah.
 *  - R (Skill 3) "Shadow Blink Thrust": tusukan bayangan — tiap TEKAN = 1 teleport + tusukan (MANUAL, maks 10×).
 *  - T (Skill 4) "Sovereign of the Obsidian Night": 15 dtk — dash jadi TELEPORT, aura bayangan, tebasan menguat &
 *    PASTI KRITIKAL, 8 jurus tebasan baru (hitam pekat + aura biru), darah.
 *  - C (Skill 5) "Abyssal Bloodthorn": duri slime hitam menusuk tinggi dari tanah (AoE), aura biru, darah, stun.
 *  - F ULTIMATE "I Am... Obsidian Blue Atomic": barier biru-hitam MELEBIHI LUAS Uruk (3 dtk, dengung barier raksasa)
 *    → ledakan nuklir biru (BOOM), 100.000.000 TRUE DAMAGE.
 */
export const FIRMAN_SHADOW = {
  /** jam buka (≥ from ATAU < to) */
  hours: { from: 17, to: 5 },
  /** durasi animasi berubah wujud (grimoire terbuka) */
  morph: 1.2,
  toggleCd: 3,
  /** serang biasa: 8 jurus PEDANG (REVISI v48: tanpa ganti senjata) — gelombang Kitab Vanitas + Dual Gaze di jurus 4 & 8 */
  atk: { dmg: [210, 220, 240, 420, 300, 260, 250, 520] as const, dur: [0.27, 0.26, 0.3, 0.36, 0.34, 0.3, 0.3, 0.48] as const, range: 6.4, half: 1.25, waveLen: 16, waveW: 1.8 },
  /** pasif Dual Gaze (tiap serangan ke-4): api biru dingin (slow). REVISI v48: damage berkala (angka kuning emas beruntun) DIHAPUS */
  gaze: { slow: 3, burnDur: 4, burnDps: 0, tick: 0.5 },
  /** E Blink: Backstab — `delay` = lama kedipan (menghilang) sebelum muncul di belakang */
  blink: { range: 22, delay: 0.1, back: 1.7, dmg: 1600, knock: 9, knockBoss: 2.5, stun: 1, iframe: 0.6, cleave: 3.2, rec: 0.42 },
  /** Q Hundred Azure Threads — `n` benang digambar; DEF −70% selama `defDur` */
  //  REVISI v41: benang kini LASER biru tipis & PANJANG yang memancar ke SEGALA ARAH dari Firman (AoE 360°), jumlah
  //  dikurangi (`n` benang, panjang `len`); musuh yang tersentuh benang mana pun (lebar `w`) TERJERAT. `r` = jangkauan hit.
  /** REVISI v42: benang turun dari portal di LANGIT & naik dari sigil di TANAH (seperti rantai Firman) tersebar di area
   *  radius r → AoE ke SEGALA SISI. len = tinggi portal langit. n = jumlah benang (dikurangi, lebih panjang & tipis). */
  thread: { aim: 14, r: 30, n: 22, len: 16, w: 0.5, rise: 0.6, bind: 3, dmg: 520, dps: 160, tick: 0.5, defDown: 0.7, defDur: 8 },
  /** R Shadow Blink Thrust — tekan manual hingga `max`× dalam jendela `window` dtk sejak tusukan terakhir */
  stab: { max: 10, window: 2.4, range: 22, dmg: 420, last: 1500, gap: 0.12, iframe: 0.25 },
  /** T Sovereign of the Obsidian Night — `blink` = jarak dash-teleport.
   *  REVISI v48: pedang berubah (slime) jadi SABIT BESAR HITAM → 10 jurus tebasan sabit (auto kritikal). */
  od: {
    dur: 15, move: 1.3, blink: 10, atkMul: 1.6,
    /** detik transisi slime pedang ⇄ sabit */
    morph: 0.55,
    dmg: [260, 260, 300, 290, 320, 300, 340, 330, 360, 680] as const,
    dur10: [0.3, 0.28, 0.32, 0.3, 0.34, 0.3, 0.32, 0.34, 0.36, 0.52] as const,
    // REVISI v49: jangkauan sabit diperluas mengikuti efek tebasan yang lebih lebar (7,6 → 8,6 m, sudut 1,5 → 1,65)
    range: 8.6, half: 1.65, waveLen: 14, waveW: 1.6, waveMul: 0.7,
  },
  /** ULTIMATE I Am... Obsidian Blue Atomic — barier `dome` dtk lalu ledakan; r > tembok Uruk (230) */
  //  REVISI v45: ledakan lebih SINGKAT & padat (blast 4,6 → 2,8; ekor 1,2 → 0,6) — total pasca-DUAR 5,8 → 3,4 dtk
  //  REVISI v46: ledakan dikurangi 1 dtk lagi (blast 2,8 → 1,8) — total pasca-DUAR 3,4 → 2,4 dtk; FX tetap utuh & mulus
  //  REVISI v48: LEDAKAN NUKLIR dirombak (jamur biru seluas barier) → kubah 3,4 dtk (cahaya merambat dari Firman memenuhi
  //  barier di akhir), ledakan 2,8 dtk + ekor 0,6 dtk (awan jamur perlu waktu naik; masih lebih singkat dari v44)
  //  REVISI v58: ledakan kolom biru diperpanjang (blast 1,8 → 3,0, ekor 0,6 → 1,0) → total pasca-DUAR 2,4 → 4,0 dtk
  //  REVISI v63: ledakan DIPERLAMA sedikit (blast 3,0 → 3,8, ekor 1,0 → 1,4) → total pasca-DUAR 4,0 → 5,2 dtk:
  //  kolom menyala penuh ±2,8 dtk lalu MENGECIL mulus jadi berkas cahaya tipis sebelum kembali ke Shadow
  ult: { dome: 3.4, blast: 3.8, tail: 1.4, dmg: 100_000_000, r: 360 },
  /** REVISI v41 — C (Skill 5) "Abyssal Bloodthorn": genangan slime HITAM + sigil biru di tanah → DURI-DURI slime hitam
   *  menusuk TINGGI dari tanah (gelombang 1 di dalam `r`, gelombang 2 cincin luar sampai `r2`), darah menyembur, STUN. */
  /** REVISI v42: area LEBIH LUAS (11 → 19) + duri raksasa di tengah & 6 duri besar bermahkota */
  spike: { aim: 18, r: 11, r2: 19, rise: 0.5, rise2: 0.85, life: 2.8, dmg: 1800, dmg2: 900, stun: 1.4, n: 60, n2: 70, h: 9 },
  cd: { e: 6, q: 14, r: 12, t: 22, f: 30, c: 10 },
  fly: { climb: 14, max: 140, roofPad: 0.05 },
};
/** nama skill per TOMBOL (E · Q · R · T · C · F) */
export const FIRMAN_SHADOW_NAMES = {
  atk: "Obsidian Shadow Arts",
  passive: "Dual Gaze",
  e: "Blink: Backstab",
  q: "Hundred Azure Threads",
  r: "Shadow Blink Thrust",
  t: "Sovereign of the Obsidian Night",
  c: "Abyssal Bloodthorn",
  f: "I Am... Obsidian Blue Atomic",
};
/** REVISI v41: sudut benang Q ke-i (bidang XZ) — dipakai engine (hit) & shadowFx (gambar) supaya selalu sama */
export function shadowThreadAngle(a0: number, i: number) {
  const n = FIRMAN_SHADOW.thread.n,
    j = Math.sin(i * 91.7 + 7.3) * 43758.5453;
  return a0 + (i / n) * Math.PI * 2 + (j - Math.floor(j) - 0.5) * ((Math.PI * 2) / n) * 0.7;
}
/** jam game boleh berubah wujud? (17.00–05.00) */
export function shadowHourOk(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  return h >= FIRMAN_SHADOW.hours.from || h < FIRMAN_SHADOW.hours.to;
}
/** HERO BARU: Xbalaque — Penguasa Api Purba (Pyro), petarung tangan kosong suku Natlan. */
export const XBAL_HERO = 10;
/**
 * Xbalaque (Pyro). Damage dikali HERO_DAMAGE[10].
 *  - Serang biasa: kuda-kuda tinju — jab, straight, hook, uppercut api (4 pukulan, pukulan ke-4 ledakan api kecil).
 *  - E "Aura Api Purba" (12 dtk): tato & rambut menyala, aura api menyelimuti tubuh, serang biasa jadi 7 jurus
 *    tinju & bela diri berapi. Selama aura aktif reaksi Pyro TERBUKA: + Dendro BURNING, + Air VAPORIZE,
 *    + Cryo MELT, + Electro SUPERCONDUCT. (Di luar aura pukulannya tidak menempelkan/memicu reaksi.)
 *  - R "Sinar Api Natlan": laser api raksasa lurus ke depan, membakar (Burning) semua yang dilewati.
 *  - T "Tendangan Elang Api": lompat tinggi lalu tendangan terbang menukik → ledakan api + tanah terbakar.
 *  - Q "Meteor Matahari Purba": tanah retak saat ia melompat, terbang menembus langit sampai luar angkasa,
 *    diselimuti aura api raksasa lalu menukik sebagai METEOR → nuke area super sakit. Mengorbankan 70% HP saat ini
 *    (tidak bisa membunuh Xbalaque sendiri).
 */
export const XBAL = {
  /** serangan biasa dibuff & SEMUA pukulan otomatis mengejar musuh (tangan kosong) sejauh `chase`. */
  atk: {
    dmg: [110, 118, 132, 250] as const,
    range: 3.6,
    half: 0.95,
    dur: [0.24, 0.24, 0.32, 0.5] as const,
    waveLen: 5.5,
    blastR: 3,
    chase: 12,
    chaseT: 0.12,
  },
  /** 7 jurus selama Aura Api: jab ganda, straight api, backfist putar, tendangan memutar, lutut + uppercut, 100 tinju, tendangan kapak naga api. */
  aura: {
    dur: 12,
    openDmg: 140,
    openR: 6,
    dmg: [135, 210, 230, 265, 320, 85, 720] as const,
    dur7: [0.28, 0.34, 0.38, 0.42, 0.46, 0.75, 0.66] as const,
    range: [3.8, 6.5, 4.6, 5.2, 4.4, 4.2, 6.5] as const,
    flurry: 7,
    finR: 6.5,
  },
  /** Reaksi Pyro. */
  react: { melt: 2.0, vaporize: 1.8, burning: 1.2, burnDur: 6, burnTick: 0.5, burnDmg: 38 },
  r: { charge: 0.4, dur: 1.3, len: 30, w: 1.7, tick: 0.12, dmg: 72, burn: 5 },
  t: {
    rise: 0.45,
    hang: 0.12,
    dive: 0.22,
    height: 7,
    range: 14,
    dmg: 560,
    r: 6.5,
    zoneT: 4,
    zoneDmg: 40,
  },
  q: {
    crouch: 0.5,
    rise: 1.0,
    apex: 1.0,
    dive: 0.85,
    after: 0.9,
    height: 80,
    /** nuke ±150.000 (auto kritikal), tanah bekas meteor terbakar 5 dtk, setelah mendarat semua serangan
     *  auto kritikal 8 dtk. CD 15 dtk & tiap skill khusus (E/R/T) memotong CD meteor `cdCut` dtk. */
    hpCost: 0.7,
    dmg: 9500,
    r: 19,
    coreR: 8,
    coreMul: 1.5,
    zoneT: 5,
    zoneDmg: 90,
    burn: 5,
    critDur: 8,
    cdCut: 1.5,
  },
};
/** HERO BARU: Berserker Heracles — demigod Mad Enhancement (Physical, angka damage HITAM). */
export const HERC_HERO = 11;
/** Elemen Physical: tidak menempelkan aura & tidak memicu reaksi elemen apa pun. */
export const PHYSICAL_EL = 11;
/**
 * Berserker Heracles (Physical). Damage dikali HERO_DAMAGE[11]. Tubuh 1,45× tinggi & ±2× lebar hero manusia.
 *  - Serang biasa: 4 tebasan Nameless Axe-Sword yang berat (diagonal, balik, sapuan, hantaman tanah).
 *  - PASIF "God Hand: Twelve Labors" (HANYA Heracles): 12 nyawa. Damage fatal saat Heracles sendiri aktif → bangkit 50% HP,
 *    +15% resistansi terhadap elemen serangan (elemen region/boss) yang membunuhnya (menumpuk, maks `resMax`).
 *  - E "Titan Ram": raungan → MELUNCUR jauh dengan bahu di depan (mendobrak); musuh kecil terpental, musuh besar = benturan.
 *  - R "Eye of the Mind": kuda-kuda 1,5 dtk; serangan yang masuk DITANGKIS → raungan + tebasan vertikal balasan.
 *  - T "Frenzied Rampage": 6 dtk Super Armor (tidak tersentak, damage masuk dikurangi) + serangan jadi 6 tebasan liar cepat.
 *  - Q "Nine Lives: Shooting the Hundred Heads": 9 tebasan super cepat bersudut beda → tebasan vertikal pamungkas → shockwave.
 */
export const HERC = {
  /** tinggi model: demigod raksasa ±2,5 m (jauh di atas hero manusia) */
  scale: 1.9,
  atk: {
    /** SEMUA serangan Heracles di-buff (HERO_DAMAGE 8 → 11 dan angka dasar ±+30%) */
    /** 4 tebasan beruntun (diagonal turun · balik naik · sapuan kanan · sapuan balik kiri) lalu
     *  PAMUNGKAS: LOMPAT tinggi, pedang digenggam DUA TANGAN di atas kepala, menebas lurus dari atas & menghantam tanah. */
    dmg: [160, 170, 180, 190, 460] as const,
    dur: [0.56, 0.56, 0.6, 0.6, 1.1] as const,
    /** jeda ayunan → saat bilah mengenai (sinkron dengan animasi) */
    hitAt: [0.2, 0.2, 0.23, 0.23, 0.66] as const,
    range: [5, 5, 5.4, 5.4, 6.2] as const,
    half: [1.1, 1.1, 1.6, 1.6, 0.95] as const,
    slamR: 5.5,
    knock: [0.8, 0.8, 1.2, 1.2, 2.4] as const,
    /** pamungkas: tinggi lompatan (fraksi tinggi tubuh, visual) & jarak maju selama melayang (m) */
    jumpH: 1.25,
    jumpFwd: 2.6,
  },
  /** serangan liar selama Frenzied Rampage (6 tebasan, jauh lebih cepat) */
  rage: {
    dmg: [145, 145, 158, 158, 170, 340] as const,
    dur: [0.27, 0.27, 0.29, 0.29, 0.32, 0.46] as const,
    hitAt: [0.08, 0.08, 0.09, 0.09, 0.1, 0.2] as const,
    range: 5.4,
    half: 1.4,
  },
  /** meluncur JAUH dengan bahu (mendobrak) — 24 m dalam 0,62 dtk, benturan di ujung/di musuh besar */
  /** benturan memukul MUNDUR semua musuh — `ramKb` musuh biasa, `bossKb` world boss/musuh raksasa (meter) */
  e: { roar: 0.3, dash: 0.62, dist: 24, w: 2.6, dashDmg: 420, knock: 5, ramDmg: 1080, ramR: 6.5, rec: 0.45, ramKb: 7, bossKb: 4.5 },
  /** tangkis → hantam balik 3 kali beruntun dalam 0,9 dtk:
   *  `hits` = waktu tiap pukulan sejak tangkisan [tebasan naik merobek · putaran 360° · lompatan hantam tanah],
   *  `dmgs` damage tiap pukulan (pukulan terakhir selalu kritikal), `swing` = durasi seluruh counter. */
  r: { dur: 1.5, swing: 0.9, rise: 0.16, hits: [0.16, 0.36, 0.64] as const, dmgs: [520, 430, 1400] as const, dmg: 1400, range: 7, half: 0.7, stun: 1.4, iframe: 0.5, whiff: 0.25, leap: 1.8, lunge: 2.4 },
  /** + buff ATK `atk` (+45%) selama aktif & aura jauh lebih tebal */
  /** + buff KECEPATAN SERANG `spd` (+40%) selama Frenzied Rampage */
  /** buff ATK 45% → 30%, kecepatan serang 40% → 15% (terlalu cepat & animasi jadi aneh) */
  t: { dur: 6, armor: 0.3, atk: 0.3, spd: 0.15 },
  q: { stance: 0.55, gap: 0.13, n: 9, raise: 0.5, slam: 0.2, after: 0.75, range: 7.5, ring: 3.2, leap: 4.2, dmg: 800, finDmg: 5500, finR: 9, waveR: 15, waveDmg: 1600 },
  /** tiap nyawa yang HILANG → Crit Rate +`crPer` (10%) & Crit DMG +`cdPer` (20%), dan life steal makin
   *  deras: tiap tebasan yang kena memulihkan (`lsBase` + nyawa hilang × `lsPer`) Max HP tim. Nyawa tinggal 1 → aura menyeramkan
   *  + life steal ekstra `lastLs`. */
  /** kekuatan awal (12 nyawa penuh) hanya `base` (70%) dari damage dasar, naik +`atkPer` (6%) per
   *  nyawa hilang → 11 nyawa hilang = 136%. Bonus kritikal per nyawa juga dikecilkan (10% → 5% rate, 20% → 10% DMG). */
  /** REVISI v66 — NERF KETAHANAN BESAR-BESARAN (terlalu keras): bangkit hanya 25% HP (dulu 50%), resistansi per kematian
   *  4% maks 16% (dulu 15% maks 75%), life steal dipangkas ±60%, dan Heracles kini LEBIH RAPUH dari hero biasa:
   *  damage yang ia terima ×`taken` (+35%). KOMPENSASI — buff hanya tumbuh tiap nyawa HABIS: Crit Rate +8% (dulu 5%) &
   *  Crit DMG +25% (dulu 10%) per nyawa hilang. NYAWA TINGGAL 1 = MODE MENGAMUK: aura jauh lebih mencekam, Crit Rate
   *  +`lastCr` & Crit DMG +`lastCd` ekstra, dan DASH berubah jadi TELEPORT sejauh `blink` m. */
  god: { lives: 12, hp: 0.25, res: 0.04, resMax: 0.16, revive: 1.6, iframe: 2.2, base: 0.7, atkPer: 0.06, crPer: 0.08, cdPer: 0.25, lsBase: 0.0015, lsPer: 0.0012, lastLs: 0.006, taken: 1.35, lastCr: 0.15, lastCd: 0.5, blink: 10 },
};
/** Jari-jari tepi arena lantai ini (dipakai untuk menaruh Pohon Irminsul tepat di luar tepi arena). */
export function arenaEdgeR(stage: number) {
  if (stage === PRACTICE_STAGE) return PRACTICE_R;
  return isWorldBossWave(stage) ? organicArenaRadius(stage, 0) : regularArenaR(stage);
}
/** Ghost (dulu Ghost) — hero common untuk pemula (tanpa elemen). Senjata bisa diganti kapan saja: Pedang → Panah → Tombak → Kapak.
 *  Tiap senjata punya serangan biasa sendiri + satu skill E. Angka damage dikali HERO_DAMAGE[6]. */
export const GHOST = {
  weapons: ["Pedang", "Panah", "Tombak", "Kapak"] as const,
  /** Damage per combo (diperkuat). Tiap senjata beda: Panah ringan tapi jauh, Pedang cepat, Tombak tembus, KAPAK PALING SAKIT. */
  atk: [
    [70, 76, 84, 150],
    [44, 44, 48, 92],
    [80, 84, 94, 170],
    [135, 145, 158, 290],
  ] as const,
  atkDur: [
    [0.32, 0.32, 0.36, 0.55],
    [0.28, 0.28, 0.28, 0.42],
    [0.38, 0.38, 0.42, 0.6],
    [0.56, 0.56, 0.6, 0.86],
  ] as const,
  range: [4.6, 22, 7, 5] as const,
  /** Warna efek tiap senjata: Pedang biru, Panah emas, Tombak cyan, Kapak merah. */
  color: [2, 1, 0, 4] as const,
  skills: [
    /** Pedang: 3 tebasan melayang raksasa beruntun + tebasan silang penutup */
    {
      name: "Tebasan Melayang Bintang",
      r: 4.8,
      dmg: 210,
      wave: 300,
      waveLen: 15,
      waves: 3,
      gap: 0.16,
      cross: 420,
    },
    /** Panah: hujan panah + buff panah laser (damage naik drastis & selalu kritikal) */
    {
      name: "Hujan Panah Bintang",
      r: 5,
      dmg: 95,
      waves: 6,
      gap: 0.2,
      pierce: 320,
      len: 24,
      buffDur: 8,
      buffDmg: 1.6,
    },
    /** Tombak: menerjang lurus, musuh yang dilewati DEF turun 30% */
    {
      name: "Terjangan Naga",
      len: 12,
      w: 2,
      dmg: 380,
      spinR: 4,
      spin: 220,
      defDown: 0.3,
      defDur: 8,
    },
    /** Kapak: hantaman tanah + buff damage SEMUA senjata Ghost +40% */
    { name: "Amukan Raksasa", r: 6.5, dmg: 420, slow: 2.5 },
  ] as const,
  /** Buff khusus Kapak (E): +40% damage untuk SEMUA senjata, kapak lebih cepat, tiap hit kapak memulihkan HP. */
  rage: { dur: 10, dmg: 0.4, speed: 0.8, heal: 0.012 },
  /** Ulti "Bintang Petualang": 4 senjata roh bergantian lalu tukikan bintang. */
  /** jeritan arwah (AoE) lalu 7 dtk mata merah, serangan berdarah & auto kritikal. CD 10 dtk. */
  q: { dur: 1.1, scream: 0.45, r: 9, dmg: 420, curse: 7, bloodR: 18 },
};
/** Ali — shielder elemen Tanah dengan Zulfikar. Shield melindungi seluruh tim (HP tim dipakai bersama).
 *  Ultimate: taunt 9 detik (semua musuh/boss/world boss menyerang Ali, termasuk setelah kamu ganti hero),
 *  shield diperbarui lebih tebal, heal tipis, dan counter attack setiap kali Ali diserang. */
export const ALI = {
  atk: [55, 60, 68, 120] as const,
  /** E: shield tebal 10 detik + kulit badak (damage masuk -25% selama shield ada). Cooldown 11 detik. */
  e: { shield: 0.5, dur: 10, r: 5.5, dmg: 160, slow: 2.5, reduction: 0.25 },
  /** Q (cooldown 14 detik): berlutut menancapkan Zulfikar 9 detik, pusaran pasir menyedot & taunt semua musuh. */
  q: {
    dur: 9,
    plant: 0.7,
    shield: 0.7,
    shieldDur: 12,
    heal: 0.02,
    reduction: 0.5,
    counter: 220,
    counterR: 5,
    counterCd: 0.16,
    pullR: 16,
    pull: 5.5,
    sandR: 6,
    sandDmg: 70,
  },
};

/** Party: hanya 3 hero dibawa ke dalam satu permainan agar ringan & mudah dikendalikan. */
export const PARTY_SIZE = 3;
/** Rapikan daftar party: indeks valid, tanpa duplikat, tanpa hero terkunci, maks 3, minimal 1 (isi otomatis). */
export function normalizeParty(list: readonly number[], locked: readonly boolean[] = []) {
  const out: number[] = [];
  for (const i of list)
    if (
      Number.isInteger(i) &&
      i >= 0 &&
      i < HEROES.length &&
      !locked[i] &&
      !out.includes(i) &&
      out.length < PARTY_SIZE
    )
      out.push(i);
  for (let i = 0; out.length === 0 && i < HEROES.length; i++) if (!locked[i]) out.push(i);
  return out;
}
/** Permanent team buffs after killing `k` bosses. */
export function ascension(k: number) {
  return { maxHpMul: 1 + 0.25 * k, dmgMul: 1 + 0.2 * k, lifeSteal: 0.03 * k };
}

export const WORLD_BOSS_STAGES = [10, 20, 30, 40, 50, 60, 61] as const;
/**
 * permainan dibagi per CHAPTER biar ringan — tiap chapter memuat arenanya sendiri, berakhir di World Boss
 * (tulisan "TAMAT"), lalu pemain memilih lanjut ke chapter berikutnya dari layar loading.
 */
export const CHAPTERS = [
  { id: 1, name: "Hutan Salju Abadi", from: 1, to: 10, boss: "Cerberus Glasial" },
  { id: 2, name: "Kaldera Gunung Api", from: 11, to: 20, boss: "Agni Penjaga Kaldera" },
  { id: 3, name: "Nusantara · Majapahit", from: 21, to: 30, boss: "Mahapatih Gajah Mada" },
  { id: 4, name: "Jepang · Era Sengoku", from: 31, to: 40, boss: "Oda Nobunaga" },
  { id: 5, name: "Kekaisaran Qin", from: 41, to: 50, boss: "Kaisar Qin Shi Huang" },
  { id: 6, name: "Kekaisaran Persia", from: 51, to: 60, boss: "Cyrus the Great" },
  { id: 7, name: "Trial of Humanity", from: SECRET_STAGE, to: SECRET_STAGE, boss: "Gilgamesh" },
] as const;
export type Chapter = (typeof CHAPTERS)[number];
/** Chapter tempat sebuah lantai berada. */
export function chapterOf(wave: number): Chapter {
  return CHAPTERS.find((c) => wave >= c.from && wave <= c.to) ?? CHAPTERS[0];
}
/** Jumlah boss (mini + World) sebelum lantai ini — dipakai agar Ascension sama seperti main dari awal. */
/**
 * tiap zona kini hanya punya 1 mini-boss resmi + 1 World Boss (dulu 4 mini + 1 World).
 * Supaya Ascension tetap PERSIS seperti dulu (4 stack sebelum World Boss pertama, 20 stack sebelum Gilgamesh),
 * mini-boss resmi memberi 4 stack (pengganti 4 mini-boss lama) dan World Boss 1 stack. Musuh elit tidak memberi stack.
 */
// 6 region → mini 3 + World 1 per region (24 stack sebelum Gilgamesh, mendekati 20 lama).
export const ASCENSION_GAIN = { mini: 3, world: 1 } as const;
export function bossStackGain(world: boolean) {
  return world ? ASCENSION_GAIN.world : ASCENSION_GAIN.mini;
}
/** Stack Ascension yang sudah didapat sebelum lantai ini — dipakai agar main dari chapter mana pun setara main dari awal. */
export function bossesBefore(wave: number) {
  let n = 0;
  for (let w = 1; w < Math.min(wave, SECRET_STAGE); w++) {
    if (isWorldBossWave(w)) n += ASCENSION_GAIN.world;
    else if (isBossWave(w)) n += ASCENSION_GAIN.mini;
  }
  return n;
}
/** Testing starts with the same ascension as reaching this stage normally. */
export function bossTestBuffs(stage: number) {
  const stacks = bossesBefore(stage);
  return { stacks, ...ascension(stacks) };
}

export function isWorldBossWave(wave: number) {
  return (
    (wave > 0 && wave <= FINAL_STAGE && wave % WORLD_BOSS_EVERY === 0) || wave === SECRET_STAGE
  );
}
/** Mini-boss resmi hanya di lantai berakhiran 5 (5, 15, 25, 35); World Boss juga dihitung boss wave. */
export function isBossWave(wave: number) {
  return (wave > 0 && wave <= FINAL_STAGE && wave % 10 === 5) || isWorldBossWave(wave);
}
/** 0..2 are the rotating mini-bosses; 3..6 are the Stage 25/50/75/100 World Bosses. */
/** REGION BARU: World Boss per lantai. Indeks lama dipertahankan (3 Cerberus, 4 Agni, 5 Qin, 6 Cyrus, 7 Gilgamesh);
 *  Gajah Mada = 8, Oda Nobunaga = 9 ditambahkan di belakang supaya AI & rig lama tidak bergeser. */
export const GAJAH_BOSS = 8;
export const ODA_BOSS = 9;
export const WORLD_BOSS_BY_STAGE: Record<number, number> = {
  10: 3,
  20: 4,
  30: GAJAH_BOSS,
  40: ODA_BOSS,
  50: 5,
  60: 6,
};
/** world boss yang bisa dilawan dari GYM bersama Enkidu — Gajah Mada, Oda Nobunaga, Qin Shi Huang,
 *  Cyrus the Great (masing-masing di arenanya sendiri) + Ujian Kemanusiaan (Raja Gilgamesh) agar unlock tetap bisa diraih. */
export const GYM_BOSS_STAGES = [30, 40, 50, 60, SECRET_STAGE] as const;
export function bossType(wave: number) {
  if (wave === SECRET_STAGE) return KING_BOSS;
  if (isWorldBossWave(wave)) return WORLD_BOSS_BY_STAGE[wave] ?? 3;
  return (Math.max(1, Math.floor(wave / BOSS_EVERY)) - 1) % BOSSES.length;
}

/** Enemy kinds: 0 slime, 1 goblin, 2 boss, 3 bat, 4 brute, 5 shaman. Rebalanced for solid hack-and-slash combat. */
/** Pengali damage musuh tambahan (penyesuaian kesulitan): boss biasa & world boss dinerf agar skill
 *  beruntun tidak menumpuk jadi one-shot; elite tidak terlalu sering muncul. */
export const HOSTILE_ATK = { boss: 0.65, world: 0.5, eliteCap: 0.3 };
export const ENEMY_STATS = [
  { hp: 220, atk: 45, r: 0.7, speed: 3.2 },
  { hp: 340, atk: 62, r: 0.6, speed: 4.4 },
  { hp: 4800, atk: 180, r: 2.4, speed: 3 },
  { hp: 160, atk: 38, r: 0.5, speed: 6.2 },
  { hp: 1150, atk: 120, r: 1.2, speed: 2.3 },
  { hp: 280, atk: 55, r: 0.6, speed: 3 },
] as const;
export const BOSSES = [
  { name: "Iblis Bara", hp: 4800, atk: 180, r: 2.4, speed: 3 },
  { name: "Malaikat Maut", hp: 4200, atk: 210, r: 2, speed: 3.8 },
  { name: "Naga Jurang", hp: 5600, atk: 195, r: 2.6, speed: 3.2 },
] as const;
export const WORLD_BOSSES = [
  {
    name: "Cerberus Glasial",
    title: "Anjing Penjaga Neraka Beku",
    hp: 18000,
    atk: 230,
    r: 3.4,
    speed: 3.1,
  },
  {
    name: "Agni Penjaga Kaldera",
    title: "Raksasa Gunung Berapi",
    hp: 30000,
    atk: 285,
    r: 3.8,
    speed: 2.25,
  },
  // Qin Shi Huang — 3 bar nyawa (3 fase). HP per bar sedikit lebih kecil karena ada 3 bar.
  {
    name: "Qin Shi Huang",
    title: "Kaisar Pertama Tiongkok",
    hp: 34000,
    atk: 330,
    r: 1.5,
    speed: 4.2,
  },
  // Cyrus the Great — 1 bar HP, 3 fase (66% / 30%).
  { name: "Cyrus the Great", title: "Shahanshah Persia", hp: 42000, atk: 360, r: 1.5, speed: 4.4 },
  { name: "Gilgamesh", title: "King of Heroes", hp: 60000, atk: 420, r: 1.6, speed: 3.4 },
  // REGION BARU Lantai 30: Mahapatih Gajah Mada — 3 bar nyawa terpisah.
  {
    name: "Mahapatih Gajah Mada",
    title: "Pemersatu Nusantara",
    hp: 22000,
    atk: 250,
    r: 1.5,
    speed: 4.0,
  },
  // REGION BARU Lantai 40: Oda Nobunaga — 3 bar nyawa terpisah.
  { name: "Oda Nobunaga", title: "Raja Iblis Keenam", hp: 26000, atk: 270, r: 1.4, speed: 4.6 },
  // ARENA LATIHAN: Enkidu — sahabat Gilgamesh (boss index 10, bukan bagian story)
  {
    name: "Enkidu",
    title: "Rantai Surgawi · Sahabat Sang Raja",
    hp: 90000,
    atk: 430,
    r: 1.3,
    speed: 5.2,
  },
] as const;
/** REGION BARU: Gajah Mada & Oda — 3 bar nyawa, transisi tiap bar. */
export const GAJAH = { lives: 3, modelScale: 1.55, pillars: 6, pillarR: 27, pillarHalf: 1.6 };
export const ODA = { lives: 3, modelScale: 1.5, parry: 2, waveSpeed: 13, waveWidth: 1.8 };
/** Pengali ATK mob biasa per region baru (penyesuaian kesulitan seperti Tiongkok/Persia). */
export const NUSA_MOB_ATK = 0.78;
export const JAPAN_MOB_ATK = 0.74;
export function bossDef(boss: number) {
  return (boss >= 3 ? WORLD_BOSSES[boss - 3] : BOSSES[boss]) ?? BOSSES[0];
}

export function waveSpec(wave: number) {
  const boss = isBossWave(wave);
  const world = isWorldBossWave(wave);
  // kurva kesulitan memakai lantai setara lama (Lantai 10 ≈ 25, 40 ≈ 100) agar balance tetap sama.
  const L = legacyWave(wave);
  // bonus region memakai urutan region (0..5), bukan nomor zona model.
  const zone = regionTier(wave);
  const total = world ? 8 : boss ? 6 : Math.min(6 + Math.floor(L * 0.6), 16);
  const zoneBonus = 1 + 0.15 * zone;

  // Each regular wave rotates a squad pattern so consecutive waves never feel identical.
  const pattern = boss ? 0 : wave % 4;
  const W = [
    { s: 0.35, g: 0.35, b: 1, br: 1, sh: 1 }, // mixed host
    { s: 0.7, g: 0.2, b: 1.5, br: 0.5, sh: 0.5 }, // swarm: slimes and flyers
    { s: 0.2, g: 0.6, b: 0.5, br: 1.5, sh: 0.5 }, // warband: melee and heavies
    { s: 0.25, g: 0.3, b: 1, br: 0.5, sh: 2 }, // ambush: ranged casters
  ][pattern]!;
  const brutes =
    L < 4 || (isPersiaStage(wave) && regionPos(wave) < 5)
      ? 0
      : Math.round(Math.min(1 + Math.floor(L / 8), 3) * W.br);
  const shamans = L < 3 ? 0 : Math.round(Math.min(1 + Math.floor(L / 10), 2) * W.sh);
  // Simurgh Hatchling baru muncul Lantai 81+, Homa Stone Sentinel Lantai 86+.
  const persia = isPersiaStage(wave);
  const bats =
    L < 2 || (persia && regionPos(wave) < 3)
      ? 0
      : Math.round(Math.min(1 + Math.floor(L / 6), 4) * W.b);
  const remaining = Math.max(4, total - brutes - shamans - bats);
  const slimes = Math.max(2, Math.round((remaining * W.s) / (W.s + W.g)));
  const goblins = Math.max(2, remaining - slimes);

  return {
    boss,
    world,
    slimes,
    goblins,
    bats,
    brutes,
    shamans,
    // Kurva baru yang lebih landai: damage musuh naik pelan (±6% HP tim per pukulan di semua lantai),
    // HP musuh tetap naik tapi tidak "gila" di lantai atas.
    hpMul: (1 + 0.16 * (L - 1)) * zoneBonus,
    atkMul: (1 + 0.045 * (L - 1)) * (1 + 0.06 * zone),
    bossHpMul: (1 + 0.07 * (L - 1)) * (world ? COMBAT.worldHp : COMBAT.bossHp),
  };
}

/** Stage 15+ enemies can carry Cryo/Holy/Electro barriers. Matching attacks break them fastest. */
export function shieldElement(wave: number, kind: number, roll: number) {
  const L = legacyWave(wave);
  if (kind === 2 || L < 15) return -1;
  const guaranteed = kind === 4 || kind === 5;
  const chance = Math.min(0.2 + (L - 15) * 0.008, 0.72);
  return guaranteed || roll < chance ? Math.floor(roll * 3) % 3 : -1;
}
export function shieldDamage(base: number, attackElement: number, barrierElement: number) {
  return base * (attackElement === barrierElement ? 1.75 : 0.45);
}

/** Il Capitano passive: 6% life steal, 12% against frozen or slowed enemies. */
export function capitanoLifeSteal(chilled: boolean) {
  return chilled ? 0.12 : 0.06;
}

/** Regular mini-boss look and name evolve per zone; two guardians alternate inside each zone. */
export const ZONE_BOSS_NAMES = [
  ["Yeti Raksasa", "Yuki-Onna"],
  ["Iblis Neraka", "Banteng Neraka"],
  ["Malaikat Maut", "Wendigo"],
  ["Artemisia I", "Mardonius"],
] as const;
export function miniBossVariant(wave: number) {
  return Math.floor(((Math.max(1, wave) - 1) % FLOORS_PER_ZONE) / BOSS_EVERY) % 2;
}
/** Boss biasa tiap 5 stage: dua boss per zona (Stage 1-25, 26-50, 51-75, 76-100), masing-masing dua skill yang jelas terlihat. */
export const MINI_BOSSES = [
  // Yeti lebih buas (3 skill, lebih cepat & agresif)
  {
    name: "Yeti Raksasa",
    hp: 4800,
    atk: 185,
    r: 2.3,
    speed: 4.0,
    c: 0,
    skills: ["Bongkah Es Raksasa", "Hentakan Longsor", "Amukan Cakar Buas"],
  },
  // Lantai 10: Yuki-Onna — wanita salju berkimono putih, cantik namun mematikan
  {
    name: "Yuki-Onna",
    hp: 4300,
    atk: 190,
    r: 1.6,
    speed: 4.0,
    c: 0,
    skills: ["Napas Maut Beku", "Tarian Badai Salju", "Pelukan Kekasih Salju"],
  },
  // Iblis Neraka — kerangka iblis berdaging lava, rambut bayangan liar, cakar panjang, mata merah.
  {
    name: "Iblis Neraka",
    hp: 5600,
    atk: 200,
    r: 2.4,
    speed: 3.6,
    c: 4,
    skills: ["Hujan Meteor Neraka", "Napas Api Jurang", "Cakar Bayangan Neraka"],
  },
  // Banteng Neraka — banteng raksasa berzirah obsidian, urat magma, tanduk berapi, rantai neraka.
  {
    name: "Banteng Neraka",
    hp: 6200,
    atk: 210,
    r: 2.6,
    speed: 3.6,
    c: 4,
    skills: ["Serudukan Banteng", "Hentak Gempa Magma", "Amukan Tanduk Api"],
  },
  // 4 Panglima Sejarah Persia, masing-masing 3 skill unik.
  // Lantai 80: Artemisia I — laksamana armada, pedang kopis & astrolabe cahaya.
  {
    name: "Artemisia I",
    hp: 7600,
    atk: 235,
    r: 1.2,
    speed: 5.4,
    c: 0,
    skills: ["Tidal Wave Slash", "Astrolabe Starfall", "Corsair Counter-Dash"],
  },
  // Lantai 85: Mardonius — jenderal tertinggi, perisai matahari & kapak Sagaris.
  {
    name: "Mardonius",
    hp: 9800,
    atk: 255,
    r: 1.5,
    speed: 4.2,
    c: 1,
    skills: ["Sunburst Shield Bash", "Sagaris Earth-Splitter", "Phalanx Bastion"],
  },
  // Lantai 90: Hydarnes — komandan Pasukan Abadi, tombak emas & busur.
  {
    name: "Hydarnes",
    hp: 9400,
    atk: 250,
    r: 1.3,
    speed: 4.8,
    c: 7,
    skills: ["Thousand Spear Thrust", "Phantom Immortal Clones", "Sky-Piercing Volley"],
  },
  // Lantai 95: Datis — penakluk Laut Aegea, pedang ganda Akinakes.
  {
    name: "Datis",
    hp: 9600,
    atk: 260,
    r: 1.3,
    speed: 5.8,
    c: 4,
    skills: ["Twin Akinakes Cross-Slash", "Mirage Blade Dance", "Aegean Ambush"],
  },
  // Lantai 15: Qalupalik — makhluk laut mitos Inuit, kulit hijau pucat, rambut panjang basah, kuku panjang,
  // memakai amautik (jaket bertudung) untuk menculik korban di tepi es; selalu bersenandung sebelum menyerang.
  {
    name: "Qalupalik",
    hp: 5000,
    atk: 200,
    r: 1.9,
    speed: 3.6,
    c: 0,
    skills: ["Senandung Dasar Laut", "Cengkeraman Amautik", "Retakan Es Laut"],
  },
  // Lantai 20: Wendigo — roh kelaparan bertengkorak rusa, tinggi kurus, mata merah; mengejar SANGAT cepat.
  {
    name: "Wendigo",
    hp: 5200,
    atk: 230,
    r: 2.0,
    speed: 6.4,
    c: 0,
    skills: ["Kejaran Kelaparan", "Cakar Rakus", "Jeritan Hutan Mati"],
  },
  // Lantai 40: Banaspati — hantu api Jawa yang berjalan dengan TANGAN, kepala terbalik di antara kaki, tubuh berkobar;
  // bisa berubah jadi bola api terbang dan menghisap darah korbannya.
  {
    name: "Banaspati",
    hp: 6400,
    atk: 225,
    r: 2.0,
    speed: 4.6,
    c: 4,
    skills: ["Bola Api Gentayangan", "Jalan Tangan Neraka", "Hisapan Darah", "Kobaran Banaspati"],
  },
  // Lantai 45: Kuyang — kepala wanita bermata merah yang terbang bersama organ dalamnya (jantung, paru, usus) dari Kalimantan;
  // tertawa melengking, menghisap darah, usus terjulur menjerat korban.
  {
    name: "Kuyang",
    hp: 6600,
    atk: 235,
    r: 1.8,
    speed: 5.0,
    c: 4,
    skills: ["Tawa Melengking", "Usus Penjerat", "Hisapan Darah Kuyang", "Hujan Darah"],
  },
  // Ming — kesatria wanita tingkat tinggi, sangat lincah, 7 pedang terbang mengikutinya.
  {
    name: "Ming",
    hp: 6800,
    atk: 230,
    r: 1.2,
    speed: 6.2,
    c: 0,
    skills: [
      "Tujuh Pedang Bintang Biduk",
      "Tarian Bayangan Walet",
      "Hujan Pedang Langit",
      "Penjara Tujuh Pedang",
    ],
  },
  // Sun Tzu — ahli strategi; TIDAK menyerang sendiri, hanya memerintah pasukan menyerang serentak.
  {
    name: "Sun Tzu",
    hp: 7200,
    atk: 215,
    r: 1.2,
    speed: 4.2,
    c: 1,
    skills: [
      "Formasi Hujan Panah",
      "Serbuan Serentak",
      "Pengepungan Delapan Gerbang",
      "Genderang Perang",
    ],
  },
  // Guan Yu — Dewa Perang berkuda Kelinci Merah, golok Naga Hijau Bulan Sabit.
  {
    name: "Guan Yu",
    hp: 9800,
    atk: 225,
    r: 1.9,
    speed: 5.6,
    c: 4,
    skills: [
      "Serbuan Kelinci Merah",
      "Lompatan Naga Hijau ke Langit",
      "Sapuan Bulan Sabit Naga Hijau",
      "Tebasan Lima Gerbang",
    ],
  },
  // Lu Bu — dewa perang (gaya Record of Ragnarok), halberd Sky Eater.
  {
    name: "Lu Bu",
    hp: 9400,
    atk: 260,
    r: 1.7,
    speed: 4.8,
    c: 4,
    skills: [
      "Tenku: Pemakan Langit",
      "Serbuan Kuda Merah",
      "Tusukan Penembus Langit",
      "Hantaman Dewa Perang",
    ],
  },
  // REGION BARU NUSANTARA (Lantai 21-30)
  // 16 Nyi Roro Kidul — Ratu Laut Selatan, kebaya hijau, trisula & selendang hijau.
  {
    name: "Nyi Roro Kidul",
    hp: 6800,
    atk: 205,
    r: 1.3,
    speed: 4.6,
    c: 0,
    skills: [
      "Ombak Laut Selatan",
      "Selendang Hijau Penjerat",
      "Pusaran Samudra Kidul",
      "Trisula Mutiara Samudra",
    ],
  },
  // 17 Gatotkaca — otot kawat tulang besi, terbang dengan Kotang Antakusuma.
  {
    name: "Gatotkaca",
    hp: 7000,
    atk: 215,
    r: 1.4,
    speed: 5.4,
    c: 1,
    skills: [
      "Tinju Brajamusti",
      "Tukikan Antakusuma",
      "Petir Brajadenta",
      "Ajian Brajamusti Guntur",
    ],
  },
  // 18 Calon Arang — penyihir janda dari Girah, teluh & leak.
  {
    name: "Calon Arang",
    hp: 6600,
    atk: 210,
    r: 1.3,
    speed: 4.2,
    c: 3,
    skills: ["Teluh Pagebluk", "Tarian Leak", "Api Santet Rangda", "Kutukan Rangda: Leak Terbang"],
  },
  // 19 Lembu Sura — raksasa berkepala kerbau dari Gunung Kelud (MINI-BOSS RESMI Lantai 25).
  {
    name: "Lembu Sura",
    hp: 7600,
    atk: 220,
    r: 2.4,
    speed: 3.8,
    c: 4,
    skills: [
      "Serudukan Tanduk Kerbau",
      "Hentakan Kawah Kelud",
      "Kutukan Sumur Kelud",
      "Amukan Kerbau Kelud",
    ],
  },
  // REGION BARU JEPANG (Lantai 31-40)
  // 20 Tamamo-no-Mae — gadis rubah berekor lima berkimono, kitsunebi biru.
  {
    name: "Tamamo-no-Mae",
    hp: 7400,
    atk: 215,
    r: 1.3,
    speed: 5.0,
    c: 3,
    skills: [
      "Kitsunebi: Api Rubah",
      "Sapuan Ekor Rubah",
      "Ilusi Rubah Emas",
      "Lima Ekor Bulan Purnama",
    ],
  },
  // 21 Susanoo — dewa badai berzirah biru, pedang Ame-no-Murakumo.
  {
    name: "Susanoo",
    hp: 7800,
    atk: 225,
    r: 1.5,
    speed: 5.0,
    c: 0,
    skills: [
      "Tebasan Badai Murakumo",
      "Pusaran Badai Izumo",
      "Petir Takamagahara",
      "Yamata-giri: Tebasan Pembelah Badai",
    ],
  },
  // 22 Ibaraki-Doji — oni merah bertanduk dengan kanabo.
  {
    name: "Ibaraki-Doji",
    hp: 8000,
    atk: 225,
    r: 1.9,
    speed: 4.4,
    c: 4,
    skills: ["Hantaman Kanabo", "Lengan Oni Terbang", "Amukan Rashomon", "Raungan Oni Rashomon"],
  },
  // 23 Yamata-no-Orochi — ular naga berkepala delapan (MINI-BOSS RESMI Lantai 35).
  {
    name: "Yamata-no-Orochi",
    hp: 8800,
    atk: 230,
    r: 3.0,
    speed: 3.2,
    c: 5,
    skills: [
      "Delapan Kepala Menyambar",
      "Napas Racun Sake",
      "Badai Ekor Delapan",
      "Hujan Racun Delapan Kepala",
    ],
  },
] as const;
/** 1 MINI-BOSS RESMI per zona (lantai berakhiran 5). */
export function miniBossIndex(wave: number): number {
  const z = mobZone(wave);
  if (z === 0) return 0; // Lantai 5  — Yeti Raksasa
  if (z === 1) return 3; // Lantai 15 — Banteng Neraka
  if (z === 5) return 19; // Lantai 25 — Lembu Sura
  if (z === 6) return 23; // Lantai 35 — Yamata-no-Orochi
  if (z === 2) return 15; // Lantai 45 — Lu Bu
  return 6; // Lantai 55 — Hydarnes
}
/**
 * mini-boss lain turun tier jadi MUSUH ELIT pendamping (rig & skill lama tetap dipakai,
 * HP/ATK dikurangi, tidak memberi Ascension). Muncul bersama bala bantuan pertama di lantai berikut.
 */
export const ELITE_MINIS: Record<number, number> = {
  4: 9, // Wendigo
  8: 1, // Yuki-Onna (sub-boss cadangan)
  9: 8, // Qalupalik
  14: 11, // Kuyang
  16: 2, // Iblis Neraka (tank)
  19: 10, // Banaspati
  23: 16, // Nyi Roro Kidul (Nusantara)
  27: 18, // Calon Arang
  29: 17, // Gatotkaca
  33: 20, // Tamamo-no-Mae (Jepang)
  37: 22, // Ibaraki-Doji
  39: 21, // Susanoo
  44: 12, // Ming (7 Pedang Terbang)
  47: 14, // Guan Yu (Kuda Kelinci Merah)
  49: 13, // Sun Tzu (pemanggil hujan panah)
  54: 4, // Artemisia I (Kopis)
  57: 5, // Mardonius (Kapak Sagaris)
  59: 7, // Datis (Akinakes)
};
/** Indeks MINI_BOSSES musuh elit di lantai ini, atau -1. */
export function eliteMiniIndex(wave: number) {
  return ELITE_MINIS[wave] ?? -1;
}
/** Pengali HP/ATK musuh elit terhadap versi boss-nya (Yuki-Onna sebagai sub-boss sedikit lebih tebal). */
export function eliteMiniScale(mini: number) {
  return mini === 1 ? { hp: 0.6, atk: 0.85 } : { hp: 0.45, atk: 0.8 };
}
/** Sistem anti-cepat-selesai: jumlah musuh awal, ukuran bala bantuan, dan pemicunya. */
export const REINFORCE = { initial: 4, batch: 4, trigger: 2 } as const;
/** duo Xiao & Ming di Lantai 60 diganti Sun Tzu — tidak ada lagi boss kembar (-1 = nonaktif). */
export const TWIN_MINI: { lead: number; twin: number } = { lead: -1, twin: -1 };
/** Indeks MINI_BOSSES Sun Tzu (Lantai 60) — mengomandoi prajurit dalam formasi. */
export const SUN_TZU_MINI = 13;
/** Pengali serangan prajurit kroco Lantai 51-74(tidak terlalu sakit). */
export const CHINA_MOB_ATK = 0.68;
/** Qin Shi Huang (Lantai 75): angka mekanik 3 fase. dmg = % Max HP pemain (adil di ascension berapa pun). */
export const QIN = {
  /** 3 BAR HP (seperti Gilgamesh) — tiap bar = 1 fase (bar 1 Chi You, bar 2 Star Eyes, bar 3 Goujian). */
  lives: 3,
  phaseAt: [0.7, 0.35] as const,
  /** ukuran humanoid seperti hero playable (hero pria 1.13–1.22), sedikit lebih tinggi & agresif. */
  modelScale: 1.38,
  /** Tempo gerak & serangan per fase (Fase 2 = +25% sesuai desain). */
  pace: [1.15, 1.4, 1.5] as const,
  /** tiap selesai NUKE Qin makin MARAH: tempo +20% & jeda jurus -22% (bertumpuk, maks 3x). */
  rage: { pace: 0.2, cd: 0.22, max: 3 },
  /** Nuke "Penghakiman Kaisar" dipakai tiap N jurus di Fase 2 / Fase 3. */
  /** nuke Qin HANYA di Fase 3 (tiap 5 jurus). */
  nukeEvery: [0, 0, 5] as const,
  /** Fase 1 Heavenly Hand of Defense — kubah emas 2.5 dtk; dipukul = kebal + dentingan logam + gelombang kejut (knockback + stun 1 dtk).
   *  cd = jeda minimal antar kuda-kuda. */
  parry: {
    dur: 3.4,
    prep: 1.1,
    cd: 4.5,
    chance: 0.8,
    slamR: 9,
    slamDmg: 0.16,
    push: 11,
    stun: 2,
    absorb: 0.9,
    reflectMul: 2,
    reflectCap: 0.75,
  },
  /** Tortoise Ripple — 3 peluru gelembung angin pengejar (anti-udara). Kena: jatuh ke tanah 4 dtk & Attack −30% 4 dtk. */
  ripple: {
    n: 3,
    speed: 15,
    turn: 2.4,
    r: 1.25,
    life: 2.8,
    weak: 4,
    weakMul: 0.7,
    slow: 0.8,
    ground: 4,
    dmg: 0.06,
  },
  /** Mount Tai Dragon Claw — 3 dash cakaran beruntun, cakaran ke-3 = armor break. */
  claw: {
    hits: 3,
    gap: 0.42,
    dash: 5.5,
    reach: 5.6,
    ang: 0.8,
    dmg: 0.08,
    breakDmg: 0.13,
    breakT: 5,
  },
  /** Fase 2 White Tiger Crescent Moon — gelombang angin VERTIKAL setinggi 9 m (menebas hero terbang). Hindari ke samping. */
  tiger: { len: 34, w: 3.0, h: 9, speed: 24, dmg: 0.16 },
  /** Crossbow Form — garis merah tipis 1 dtk lalu tusukan cakar menembus arena, mengabaikan defense. */
  crossbow: { tele: 1.0, len: 26, w: 1.8, dmg: 0.2 },
  /** Chi You: Halberd Form — 1 lompatan JELAS ke tengah arena, lalu 2 gelombang cincin melebar ke seluruh arena. */
  halberd: { rise: 0.85, waves: 2, gap: 0.75, step: 0.12, band: 6.5, dmg: 0.15 },
  /** Fase 3 Shi Huang Yan-Cut — isi energi 3 dtk, kipas emas raksasa di depan. Lari ke PUNGGUNG boss. */
  yan: { charge: 3, r: 40, ang: 1.25, dmg: 0.85 },
  /** Sovereign's Sky-Rend — 1 lompatan mengejar pemain (juga yang terbang), 3 tebasan di udara, hujaman + pilar. */
  skyrend: {
    air: 1.4,
    slashes: 3,
    slashR: 5,
    dmg: 0.09,
    plungeR: 6.5,
    plungeDmg: 0.28,
    pillars: 6,
    pillarR: 2.6,
    pillarDist: 9,
  },
  /** Goujian Riposte — kuda-kuda 1.5 dtk; dipukul = 5 tebasan kilat true damage + bleed. */
  /** Qin berpindah ke belakang pemain, 6 tebasan bayangan mengelilingi pemain,
   *  lalu tebasan silang X raksasa (bisa dihindari dengan Dash tepat waktu). */
  riposte: {
    dur: 3.0,
    slashes: 6,
    gap: 0.16,
    dmg: 0.045,
    finalWarn: 0.55,
    finalR: 7,
    finalDmg: 0.2,
    bleed: 5,
    bleedDps: 0.012,
  },
  /** Weakness Window — setelah Halberd Form / Yan-Cut boss kelelahan 2 dtk: damage pemain +25%. */
  tired: { dur: 2, bonus: 0.25 },
  /** Transisi fase (lepas penutup mata / pedang Goujian): kebal, ledakan aura + knockback. */
  trans: { dur: 1.8, blast: 0.9, r: 9, push: 13, dmg: 0.05 },
} as const;
/** Pengali serangan mob Persia Lantai 76-99 (prajurit elit, sedikit lebih sakit dari prajurit Qin). */
export const PERSIA_MOB_ATK = 0.75;
/** Cyrus the Great (Lantai 100): 1 bar HP, 3 fase per persentase HP. dmg = pengali atk boss. */
export const CYRUS = {
  phaseAt: [0.66, 0.3] as const,
  /** 3 BAR HP — tiap bar = 1 fase. */
  lives: 3,
  /** Tiap selesai NUKE Cyrus makin MARAH (bertumpuk, maks 3x). */
  rage: { pace: 0.18, cd: 0.2, max: 3 },
  /** tinggi Koresh setara hero playable (sama seperti Qin), bukan raksasa. */
  modelScale: 1.38,
  pace: [1.15, 1.38, 1.52] as const, // kejar & serang secepat Qin
  /** Fase 1 */
  combo: { slashes: 3, gap: 0.42, len: 18, w: 2.4, dmg: 0.75 },
  phalanx: { soldiers: 4, march: 2.2, len: 26, w: 3.2, dmg: 0.7, arrows: 9, arrowDmg: 0.8 },
  blink: { warn: 0.55, r: 5.5, dmg: 1.0 },
  /** Fase 2 */
  eye: { beams: 6, dur: 4.2, steps: 14, len: 30, spin: 0.9, w: 2.2, dmg: 0.55 },
  chariot: { warn: 1.3, run: 0.9, len: 70, w: 3.6, dmg: 1.15 },
  barrage: { circles: 16, r: 2.8, dmg: 0.8 },
  /** — jurus baru */
  /** Atar — Nafas Api Suci (mengganti Lamassu Stampede / serbuan hewan). */
  atar: {
    waves: 2,
    gap: 1.1,
    cones: 4,
    warn: 1.1,
    len: 18,
    ang: 0.32,
    dmg: 1.0,
    geysers: 4,
    geyserGap: 0.55,
    geyserWarn: 0.9,
    geyserR: 2.6,
    geyserDmg: 0.9,
  },
  cylinder: { warn: 1.2, run: 1.6, len: 40, spacing: 7, L: 6, r: 1.7, dmg: 1.0 },
  column: { n: 5, warn: 1.3, h: 11, w: 1.7, dmg: 1.2 },
  corners: { rounds: 2, warn: 1.5, burn: 1.1, gap: 2.0, dmg: 1.3 },
  chakram: { n: 8, warn: 0.9, run: 0.7, len: 18, dmg: 0.8 },
  /** Fase 3 */
  eclipse: { safeR: 4.2, ring: 0.78 },
  tired: { dur: 4, defDown: 0.5 },
  trans: { dur: 2, r: 9, push: 12 },
  text: {
    phase2: "CYRUS THE GREAT — FASE II · KING OF THE FOUR CORNERS",
    phase3: "CYRUS THE GREAT — FASE III · SHAHANSHAH: WRATH OF THE SUN",
    eclipse: "⚠ DEKRET API SUCI: BERLINDUNG DI ALTAR API!",
    tired: "⚠ CYRUS KELELAHAN — DEF -50%! SERANG DENGAN BURST!",
    eye: "EYE OF PERSEPOLIS — LARI MENGIKUTI PUTARAN SINAR!",
    chariot: "SCYTHED CHARIOT BLITZ — MENJAUH DARI JALUR MERAH!",
    barrage: "ROYAL ARROW BARRAGE — HINDARI LINGKARAN MERAH!",
    phalanx: "IMMORTAL PHALANX — PASUKAN ABADI MAJU!",
    atar: "ATAR — NAFAS API SUCI! HINDARI SEMBURAN & GEYSER API!",
    cylinder: "CYRUS CYLINDER DECREE — CARI CELAH DI ANTARA SILINDER!",
    column: "PERSEPOLIS COLLAPSE — PILAR APADANA ROBOH!",
    corners: "DEKRET EMPAT PENJURU — LARI KE JURING TANPA API!",
    chakram: "SOLAR CHAKRAM STORM — CAKRAM KEMBALI KE CYRUS!",
  },
} as const;
/** World Boss: Fase 1 memakai 2 skill, Fase 2 memakai 3 skill lain + ultimate. */
export const WORLD_PHASE_SKILLS = [
  [0, 1],
  [2, 3, 4],
] as const;
export function bossName(wave: number, boss: number) {
  if (boss >= 3) return bossDef(boss).name;
  return (
    MINI_BOSSES[miniBossIndex(wave)]?.name ??
    (ZONE_BOSS_NAMES[Math.min(ZONE_BOSS_NAMES.length - 1, mobZone(wave))] ?? ZONE_BOSS_NAMES[0])![
      miniBossVariant(wave)
    ]!
  );
}
export const ARENA_NAMES = [
  "Pegunungan Glasial",
  "Kawah Gunung Berapi",
  "Colosseum Kekaisaran Qin",
  "Istana Megah Persepolis",
  "Uruk · Malam Babylonia",
  "Pendopo Agung Majapahit",
  "Kastil Azuchi · Bulan Darah",
  "Arena Latihan · Oasis Malam",
] as const;
export const WEATHER_NAMES = [
  "Hutan Salju Mencekam",
  "Senja Keemasan",
  "Malam Aurora",
  "Badai Kelam",
  "Fajar Ilahi",
] as const;
/** World Boss arena index (0..3) on stages 25/50/75/100, or -1 on regular stages. */
export function worldArena(wave: number) {
  if (wave === SECRET_STAGE) return 4;
  if (wave === PRACTICE_STAGE) return PRACTICE_ARENA;
  // REGION BARU: 10 Es, 20 Kaldera, 30 Majapahit (5), 40 Kastil Jepang (6), 50 Qin (2), 60 Persepolis (3)
  return ({ 10: 0, 20: 1, 30: 5, 40: 6, 50: 2, 60: 3 } as Record<number, number>)[wave] ?? -1;
}
/** Regular-stage weather index (0..4) advances after each World Boss defeat. */
export function weatherIndex(worldKills: number) {
  return Math.max(0, Math.min(WEATHER_NAMES.length - 1, worldKills));
}
/** titik waktu kumulatif sinematik Raungan Ea (T). */
export function gilTPhase() {
  const T = GIL_T,
    P1 = T.portal,
    P2 = P1 + T.key,
    P3 = P2 + T.lift,
    P4 = P3 + T.col,
    P5 = P4 + T.fall,
    P6 = P5 + T.form,
    P7 = P6 + T.gate;
  return { P1, P2, P3, P4, P5, P6, P7 };
}
/** titik waktu kumulatif Enuma Elish (Q) — relatif terhadap awal (termasuk `rise`). */
export function gilQPhase() {
  const Q = GIL_Q,
    A = Q.rise,
    B = A + Q.portal,
    C = B + Q.grab,
    D = C + Q.gather,
    E = D + Q.still,
    F = E + Q.spinUp;
  return { A, B, C, D, E, F };
}
// PASIF "EA TERBANGUN" (Gilgamesh): setelah Raungan Ea (T) dilepas, serangan dasar Gilgamesh memakai Ea —
// tebasan & tusukan bor angin merah berselimut petir merah tipis. Tiap serangan Ea yang mengenai musuh mengisi
// ENERGI EA; Enuma Elish (Q) baru bisa diluncurkan setelah energi PENUH (kunci dari Raungan saja tidak cukup).
export const GIL_EA = {
  max: 100,
  steps: 4,
  /** 0 tebasan diagonal, 1 tusukan bor, 2 tebasan balik mendatar, 3 penutup: pusaran Ea menghujam tanah */
  dur: [0.42, 0.46, 0.42, 0.72] as readonly number[],
  hit: [0.42, 0.48, 0.42, 0.6] as readonly number[],
  dmg: [980, 1150, 1060, 2300] as readonly number[],
  reach: [5.6, 9.5, 5.8, 5] as readonly number[],
  half: [1.25, 0, 1.45, 0] as readonly number[],
  /** energi per serangan yang mengenai — DIPERCEPAT ×2 (≈3 rangkaian combo Ea sampai penuh) */
  gain: [6, 8, 6, 12] as readonly number[],
  /** energi Ea dari SKILL (setelah Raungan Ea) — Raungan T yang mengenai, E/R/F versi Ea */
  roarGain: 25,
  /** petir merah tipis menjalar ke musuh terdekat lain */
  bolt: 0.22,
  boltN: 2,
  boltR: 7,
};

// SKILL EA (setelah Raungan Ea dilepas) — E / R / F Gilgamesh berganti menjadi jurus Ea (T tetap Raungan Ea).
//  E "Ea: Sumbu Badai Dunia"   — Gilgamesh melayang, Ea diarahkan ke depan: berkas bor badai spiral merah-hitam menembus
//                                lurus & perlahan mengikuti target (damage beruntun + dorongan).
//  R "Ea: Bor Dimensi"         — 3 terjangan (seperti Merodach): Ea berputar di depan, menembus barisan musuh dalam garis.
//  F "Ea: Pilar Pemisah Langit"— langit di atas terbelah: pilar badai Ea menghujam bergiliran ke musuh, ditutup satu pilar raksasa.
// Semua jurus Ea mengisi Energi Ea (lebih cepat dari serangan dasar).
export const GIL_EA_SK = {
  /** E = LASER Ea lurus sangat panjang (tidak berbelok setelah ditembakkan), petir hitam-putih & aura hitam-putih. */
  e: {
    name: "Ea: Laser Pemutus Dunia",
    cd: 6,
    charge: 0.5,
    dur: 2.6,
    len: 64,
    w: 2.2,
    tick: 0.12,
    dmg: 5200,
    turn: 0,
    hover: 2.6,
    push: 7,
    gain: 1.6,
    /** slow BERAT pada musuh yang terkena laser (gerak ×0,25) selama 2,5 dtk setelah tick terakhir */
    slowMul: 0.25,
    slowDur: 2.5,
  },
  /** R = terjangan PUSARAN Ea beruntun (gaya pusaran Arthur, lebih megah: topan merah-hitam + petir). Satu tekan = `dashes` terjangan. */
  /** R ditekan MANUAL sampai 5× — tiap tekan = satu terjangan. Luncuran lebih pelan (`dash` dtk) tapi jauh lebih
   *  panjang (`len`); jeda antartekan `next` dtk, jendela `window` dtk sebelum sisa terjangan hangus & cooldown berjalan. */
  r: {
    name: "Ea: Terjangan Pusaran Badai",
    cd: 7,
    dashes: 5,
    draw: 0.24,
    gap: 0.1,
    next: 0.15,
    window: 3,
    dash: 0.55,
    len: 24,
    dmg: 6400,
    w: 3.6,
    gain: 5,
    /** 0 = terjangan lurus tanpa belok */
    zig: 0,
  },
  f: {
    name: "Ea: Pilar Pemisah Langit",
    cd: 8,
    open: 0.75,
    n: 8,
    gap: 0.2,
    fall: 0.35,
    r: 4.4,
    dmg: 7600,
    bigR: 9,
    bigDmg: 24000,
    /** tanpa batas jarak — pilar mengejar target sejauh apapun */
    range: 9999,
    gain: 4,
    bigGain: 12,
  },
};
// ARENA LATIHAN (bukan story): padang pasir oasis malam berbintang, 5× luas arena biasa.
// Enkidu bisa jadi SAMSAK (HP tidak berkurang, damage dihitung) atau diajak DUEL.
export const PRACTICE_STAGE = 90;
export const PRACTICE_R = ARENA_R * 5;
export const PRACTICE_ARENA = 7;
export const ENKIDU_BOSS = 10;
export const PRACTICE = {
  /** Gilgamesh FULL POWER di arena latihan: damage, laju cooldown & energi Ea */
  gilDmg: 1.5,
  gilCd: 1.6,
  gilEnergy: 1.5,
  /** jendela DPS bergulir (detik) */
  window: 5,
};
export const ENKIDU = {
  /** damage Enkidu ke Gilgamesh saat Raungan Ea (T) / Ultimate Ea (Q) −50% (Enuma Elish Enkidu mengabaikannya) */
  castMul: 0.5,
  modelScale: 1.25,
  /** HP per bar = 8× bar World Boss terkuat (1,68 jt) → 13,44 jt × 3 bar. Lawan Gilgamesh: ×hpGil */
  hp: 13440000,
  lives: 3,
  hpGil: 1.5,
  atk: 430,
  /** Gilgamesh (AI) vs Enkidu (AI). HP Gilgamesh = HP penuh Enkidu (sama tebal); damage Enkidu ke Gilgamesh
   *  diskalakan sebanding (×`bal` penyeimbang) agar hasilnya tidak menentu. Gilgamesh AI juga memakai KEISTIMEWAAN RAJA
   *  (jurus mode boss) tiap `king` dtk: Armada Gate of Babylon & Hujan Pilar Ea. */
  /** `hpMul` = HP Enkidu & Gilgamesh di mode AI dipangkas parah (14%, duel ±1,5–2 menit) agar duel selesai & bisa ditonton sampai akhir;
   *  `gap` = jeda antarjurus rotasi AI (dtk). */
  auto: {
    bal: 1.0,
    keep: 17,
    king: [20, 30] as [number, number],
    hpMul: 0.14,
    gap: [0.9, 1.6] as [number, number],
    /** bar stagger Enkidu (× maxHp bar), bar stagger Gilgamesh (× maxHp), peluruhan bar Gilgamesh/dtk,
     *  lama BREAK Gilgamesh & pengali damage selama BREAK */
    enkStag: 0.16,
    gStag: 0.09,
    gStagDecay: 0.04,
    gBreakT: 3,
    gBreakMul: 1.25,
  },
  /** Lawan Gilgamesh: JAUH lebih agresif — cooldown ×cdGil, gerak ×speedGil, jumlah portal/rantai lebih banyak */
  cdGil: 0.5,
  speedGil: 1.4,
  /** Fase = bar nyawa. Fase 2 memicu Skill 6 di 50% total HP; Fase 3 membuka seluruh jurus + Enuma Elish */
  pools: [
    [1, 2, 3, 4, 5],
    [1, 2, 3, 4, 5, 7, 8, 9],
    [1, 2, 3, 4, 5, 7, 8, 9, 10, 11],
  ] as number[][],
  /** status AI papan latihan: cooldown × */
  aiCd: { passive: 99, spar: 1.7, rival: 0.65 } as Record<string, number>,
  sparWarn: 1.4,
  /** Overdrive (setelah Skill 6): kecepatan portal/rantai ×2 */
  od: 2,
  /** portal di TANAH sekeliling pemain + portal udara di BELAKANG Enkidu. Tiap portal melepas SATU
   *  senjata/rantai per gelombang (bukan bertumpuk) yang MELESAT KE ATAS/keluar portal dulu (`rise` dtk sejauh `rh`) baru
   *  berbelok mengejar pemain — juga saat pemain terbang (Gilgamesh di udara = saat Enkidu paling suka memakainya). */
  s1: {
    portals: 24,
    portalsGil: 40,
    back: 8,
    backGil: 14,
    waves: 3,
    gap: 0.6,
    ring: 13,
    warn: 0.6,
    dmg: 0.55,
    rise: 0.45,
    rh: 5.5,
    speed: 30,
    turn: 2.6,
    r: 1.25,
    life: 3.2,
  },
  s2: { dashes: 3, gap: 0.8, len: 15, w: 2.4, dmg: 1.15, fissW: 1.3, fissWarn: 0.4, fissDmg: 0.6 },
  /** tiap portal tanah melepas SATU senjata yang melesat ke atas lalu menghujam ke pemain. */
  s3: {
    n: 15,
    gap: 0.09,
    r: 1.9,
    warn: 0.55,
    dmg: 0.85,
    step: 1.6,
    rise: 0.35,
    rh: 3.6,
    speed: 30,
    turn: 1.4,
    hitR: 1.2,
    life: 2.4,
  },
  /** Skill 4 = rantai pemburu dari portal tanah & portal udara di belakang Enkidu: melesat keluar dulu, lalu MENGEJAR
   *  & MENUSUK berulang (`stabs`), tusukan pertama menjerat `bind` dtk. */
  s4: {
    n: 6,
    nGil: 9,
    life: 6,
    speed: 17,
    turn: 3.2,
    range: 24,
    r: 1.1,
    bind: 1.1,
    dmg: 0.5,
    stabs: 3,
    rise: 0.5,
    rh: 5,
    rhAir: 2,
    burstR: 2.2,
    burstWarn: 0.5,
    burstDmg: 0.9,
  },
  s5: { dur: 2, r: 7.5, dmg: 1.4 },
  s6: { dur: 7, regen: 0.035, shield: 0.12, stun: 4 },
  /** rantai keluar bertubi-tubi dari busur portal udara di BELAKANG Enkidu, menerjang & menusuk ke pemain. */
  s7: {
    n: 22,
    gap: 0.07,
    len: 24,
    w: 1.1,
    warn: 0.45,
    dmg: 0.45,
    rise: 0.25,
    rh: 1.6,
    speed: 34,
    turn: 4,
    r: 1.1,
    life: 1.7,
  },
  s8: {
    n: 12,
    life: 2.4,
    speed: 11,
    turn: 2.4,
    r: 2.3,
    warn: 0.6,
    dmg: 0.8,
    rh: 4,
    rise: 0.35,
    hitR: 1.2,
    strike: 26,
  },
  s9: { lines: 14, warn: 1.0, w: 0.8, dmg: 1.0, span: 44, gapW: 3.2 },
  s10: { r: 7, delay: 1.2, spokes: 28, dmg: 1.6 },
  /** rantai keluar dari portal tanah, MELESAT KE ATAS (`rh`) dulu baru menukik mengejar pemain. */
  s11: {
    n: 26,
    gap: 0.08,
    r: 2.3,
    warn: 0.6,
    dmg: 0.9,
    spread: 15,
    rise: 0.5,
    rh: 8,
    speed: 30,
    turn: 3,
    hitR: 1.2,
    life: 2.6,
  },
  /** lompat tinggi → jadi ujung rantai emas raksasa → meteor mengejar pemain → AoE tanaman. */
  s12: {
    portals: 36,
    leap: 1.3,
    charge: 2.8,
    fall: 0.9,
    /** tinggi dinerf (34 → 20) agar lengkung rantai raksasa terlihat utuh dari jauh */
    /** lebih tinggi lagi (20 → 30) agar sinematik; kamera otomatis mundur & menengadah selama jurus ini */
    /** titik penyatuan rantai kecil DITURUNKAN sedikit (30 → 23) agar proporsional */
    /** Enkidu melesat JAUH lebih tinggi (23 → 34 m) sebelum mengincar pemain */
    height: 34,
    /** ROMBAK Enuma Elish: titik rantai kecil MENYATU diturunkan lagi (9 → 5 m) — dekat tanah, jauh di bawah Enkidu,
     *  sehingga ada JEDA terlihat sebelum rantai raksasa tumbuh naik menyambung ke ujung tombak Enkidu. */
    /** 5 m terlalu pendek dilihat → dinaikkan ke 8 m (masih di bawah 9 m lama, jeda menyatu tetap terlihat) */
    /** titik menyatu rantai kecil → raksasa dinaikkan ke LEBIH DARI SEPARUH perjalanan ke atas (8 → 19 m dari 34 m) */
    mergeH: 19,
    /** kepala rantai TERUS mengejar posisi pemain selama tukikan (laju kejar maks `track` m/dtk) dan
     *  baru dikunci pada fraksi tukikan `lockAt` → hanya DASH di detik terakhir yang bisa lolos. */
    track: 70,
    lockAt: 0.86,
    /** rantai pengiring yang ikut melesat naik & menyusuri jalur rantai raksasa lalu ikut menghantam */
    escorts: 7,
    /** tiap rantai keluar dari portal tanahnya sendiri lalu berpilin MENGIKUTI jalur rantai
     *  raksasa dari awal sampai akhir (`lag0` + i·`lagStep` m di belakang kepala, jari-jari pilin `rad`). Setelah menghantam,
     *  ujungnya berulang kali ditarik naik `pull` m lalu menghujam titik acak dalam radius `spread` dari titik hantam,
     *  tiap `period` dtk, sampai rantai raksasa memudar. Damage kecil (`dmg` × atk, radius `r`). */
    esc: { period: 0.72, up: 0.5, dn: 0.18, pull: 7, spread: 3.6, lag0: 1.4, lagStep: 1.1, rad: 3.2, r: 2.2, dmg: 0.32 },
    /** Urutan sinematik di puncak (fraksi waktu `charge`): rantai kecil menyatu (conv) → JEDA berdenyut (gap) →
     *  badan rantai raksasa tumbuh dari titik menyatu ke atas sampai Enkidu (body) → energi emas di ujung (energy) →
     *  ujung tombak terbentuk. Ujung TIDAK muncul sebelum badan selesai. */
    ph: { conv: 0.26, gap: 0.42, body: 0.7, energy: 0.84 },
    homing: 7.5,
    /** condong awal, laju melengkung di puncak, gelombang puncak, lama tukik maks (target jauh),
     *  jarak titik jejak, radius tusukan ke udara, lama rantai memudar (ujung → pangkal) & portal menutup */
    /** naik lurus lalu busur kait (jari-jari `arcR`, sudut `arcA` rad ≈ 130°) → tukik lurus;
     *  rantai MENANCAP `hold` dtk lalu memudar dari ujung ke portal selama `fade`, baru portal menutup */
    arcR: 6,
    arcA: 2.3,
    hold: 0.6,
    fallMax: 1.8,
    trStep: 0.6,
    airR: 4.5,
    fade: 1.9,
    portalFade: 0.6,
    r: 6.5,
    ring: 15,
    /** damage dinaikkan (3.4 → 4.4, cincin 1.1 → 1.45) agar sebanding dengan sinematiknya */
    dmg: 4.4,
    ringDmg: 1.45,
    weapons: 14,
    plants: 60,
    trees: 12,
    plantR: 8,
    plantTick: 0.5,
    plantDmg: 0.16,
    first: 22,
    cd: 32,
    cdGil: 20,
    recover: 2.4,
    vuln: 1.3,
  },
  names: [
    "",
    "Age of Babylon",
    "Transfigurasi: Bilah Tulang",
    "Erupsi Senjata Bawah Tanah",
    "Rantai Surgawi: Perburuan",
    "Kuda-kuda Aegis",
    "Consummated Shape — Overdrive",
    "Cambuk Rantai Bumi",
    "Akar Merambat Bumi",
    "Hutan Duri Bumi",
    "Sangkar Sulur Penjerat",
    "Hujan Rantai Bumi",
    "Enuma Elish: Meteor Rantai Surgawi",
  ],
  /** Proyektil hidup Enkidu: rantai memudar `chainFade` dtk DULU, baru portalnya menutup `portalFade` dtk. */
  boltFade: { open: 0.32, chainFade: 0.85, portalFade: 0.5, max: 260 },
  /** ADU KEKUATAN ala Fate/strange Fake.
   *  1) Enkidu menantang (tombol ADU GATE muncul, `wait` dtk) → Gilgamesh terbang setinggi `height`, ribuan portal Gate of Babylon
   *     di belakangnya beradu dengan Age of Babylon Enkidu dari tanah selama `gate` dtk; senjata saling bertabrakan lalu MENANCAP
   *     di tanah (aura hilang). Tekan tombol berulang = dorongan (`mash`).
   *  2) Enkidu menantang Enuma Elish (tombol ENUMA ELISH) → Ea full power dari langit vs Enuma Elish Enkidu dari tanah:
   *     `charge` dtk mengisi, `push` dtk beradu, lalu LEDAKAN dahsyat seluas arena (`boom` dtk, radius `boomR`). */
  clash: {
    hp: 0.6,
    cd: 75,
    wait: 8,
    /** Gilgamesh terbang LEBIH TINGGI (24 → 36), Gate of Babylon setara ulti (portal 240, tembakan lebih rapat) */
    rise: 1.8,
    height: 36,
    gate: 7,
    portalsGil: 240,
    portalsEnk: 120,
    rate: 46,
    fly: 0.8,
    dist: 46,
    gilUp: 8,
    gilSpan: 36,
    /** 2,6 → 5,2 dtk — fase mengisi kini memutar urutan Enuma Elish PLAYABLE (portal kaki → Ea → badai → putar) */
    charge: 5.2,
    push: 2.8,
    /** ledakan lebih lama — rantai Enkidu yang menang tetap di langit lalu memudar dari ujung ke portal */
    boom: 4.4,
    /** pemenang adu ditentukan tarik-ulur; yang KALAH kehilangan `lose` (60%) HP saat tertusuk (`pierce` dtk
     *  setelah ledakan dimulai) dan terpental sejauh `knock`. */
    lose: 0.6,
    pierce: 0.45,
    knock: 30,
    boomR: 80,
    dmg: 0.22,
    mash: 0.04,
    maxPower: 1,
    /** tiap tekan mendorong keseimbangan `bal` (+), Enkidu terus mendorong balik (`enkPush`/dtk,
     *  bergelombang), keseimbangan perlahan kembali ke tengah (`center`). Titik tabrakan tetap di TENGAH (bergeser maks `shift`). */
    /** tarik-ulur lebih adil — tiap tekan lebih kecil, dorongan Enkidu lebih kuat (menekan pelan = kalah,
     *  menekan cepat & konsisten = unggul), titik tabrakan terlihat bergeser mengikuti keseimbangan */
    push1: 0.12,
    enkPush: 0.95,
    center: 0.6,
    shift: 0.28,
    autoRate: 6.2,
    /** rata-rata keunggulan > gobWin → Gilgamesh menang; < −gobLose → Gilgamesh kalah;
     *  di antaranya SEIMBANG → lanjut Enuma Elish. Yang kalah −50% HP (gobDmg) saat dihantam (gobHit), Gilgamesh jatuh (gobFall). */
    gobWin: 0.42,
    gobLose: 0.3,
    gobDmg: 0.5,
    gobHit: 0.55,
    gobFall: 1.2,
    gobRes: 2.8,
  },
};