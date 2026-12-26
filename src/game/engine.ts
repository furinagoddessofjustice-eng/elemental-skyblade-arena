// FILE: src/game/engine.ts  (hapus SEMUA isi file lama, lalu tempel seluruh isi ini)
// FILE: src/game/engine.ts  (salin SELURUH isi di bawah ini, ganti total isi file src/game/engine.ts)
// Simulation: plain TypeScript, no React, no three.js. The scene only reads this state.
import {
  exploreFloor,
  exploreRideY,
  exploreStep,
  perchY,
  exploreTalk,
  exploreZone,
  homeAt,
  homeWorld,
  HOMES,
  setExploreActive,
  urukLayout,
} from "./urukWorld";
import {
  civicAct,
  civicSkipTo,
  civicBanPush,
  civicHud,
  civicPalacePush,
  civicStep,
  civicSyncView,
  newCivic,
  saveCivic,
  PALACE_BLOCK_TEXT,
  type CivicState,
} from "./urukCivic";
import {
  COMBAT,
  HERO_DAMAGE,
  elementalReaction,
  mobZone,
  ZONE_COLORS,
  GIL_ATK,
  GIL_E,
  GIL_F,
  GIL_R,
  GIL_M,
  GIL_Q,
  GIL_T,
  babylonPortals,
  divinePunishment,
  shieldActive,
  ARTHUR_ATK,
  ARTHUR_E,
  ARTHUR_R,
  ARTHUR_Q,
  ARTHUR_SEAL,
  ANA_E,
  ANA_COMBO,
  ANA_Q,
  RIN_E,
  criticalHit,
  ANA_LANCE_LIFESTEAL,
  ARENA_R,
  CAP_E,
  CAP_Q,
  DMG_NUM_LIFE,
  PEGASUS,
  BASE_HP,
  DASH,
  ENEMY_STATS,
  FINAL_STAGE,
  SECRET_STAGE,
  KING,
  KING_BOSS,
  KING_HERO,
  GHOST,
  ALI,
  GHOST_HERO,
  ALI_HERO,
  HOSTILE_ATK,
  CRIT,
  RUKKHA,
  RUKKHA_HERO,
  arenaEdgeR,
  FIRMAN,
  FIRMAN_HERO,
  FIRMAN_SHADOW,
  shadowHourOk,
  REACTION_LABEL,
  XBAL,
  XBAL_HERO,
  HERC,
  HERC_HERO,
  HEROES,
  MOVE_SPEED,
  SWITCH_CD,
  VOID_E,
  PIERRO_Q,
  WORLD_NUKES,
  NUKE_HIT,
  WORLD_PHASE_SKILLS,
  MINI_BOSSES,
  miniBossIndex,
  CELESTIAL_IMPACT,
  ascension,
  bossDef,
  bossType,
  bossTestBuffs,
  BOSS_BLESSING,
  QIN,
  TWIN_MINI,
  SUN_TZU_MINI,
  CHINA_MOB_ATK,
  constrainTerrain,
  PERSIA_MOB_ATK,
  CYRUS,
  capitanoLifeSteal,
  isWorldBossWave,
  shieldDamage,
  shieldElement,
  waveSpec,
  organicArenaRadius,
  eliteMiniIndex,
  eliteMiniScale,
  REINFORCE,
  legacyWave,
  bossStackGain,
  WORLD_BOSS_EVERY,
  GAJAH_BOSS,
  ODA_BOSS,
  GAJAH,
  ODA,
  NUSA_MOB_ATK,
  JAPAN_MOB_ATK,
  isWideRegionStage,
  ANA_R,
  RIN_R,
  CAP_R,
  PIERRO_R,
  gilQPhase,
  gilTPhase,
  GIL_EA,
  GIL_EA_SK,
  PRACTICE,
  PRACTICE_STAGE,
  ENKIDU,
  ENKIDU_BOSS,
  bossesBefore,
} from "./rules";
import { FIRMAN_ONLY_TEXT, urukHero } from "./urukRomance";
import {
  enkEscImpact,
  enkEscOff,
  enkUltAt,
  enkUltCurve,
  enkUltLen,
  enkUltLut,
} from "./enkiduUltPath";
const _escP = [0, 0, 0],
  _escD = [0, 0, 0],
  _escO = [0, 0];

export const FX = {
  SLASH: 0,
  RING: 1,
  LANCE: 2,
  GLANCE: 3,
  SKYHALO: 4,
  HAIL: 5,
  MOUNTAIN: 6,
  BOLT: 7,
  STRIKE: 8,
  PILLAR: 9,
  VORTEX: 10,
  DOMAIN: 11,
  THRUST: 12,
  SIGIL: 13,
  BEAM: 14,
  SPIKES: 15,
  BLOOM: 16,
  DOME: 17,
  OBSPIKES: 18,
  LASER: 19,
  FEATHERS: 20,
  ERUPTION: 21,
  JUDGMENT_SWORD: 22,
  EXECUTION_WHEEL: 23,
  JUDGMENT_CHAIN: 24,
  ECLIPSE: 25,
  JUDGMENT_SPEAR: 26,
  GATE: 27,
  RUPTURE: 28,
  CRACKS: 29,
  /** Gempa batu & debu (pendaratan boss) — bukan retakan merah Enuma Elish. */
  QUAKE: 30,
  /** Pusaran pasir Ali (ulti). */
  SANDSTORM: 31,
  /** Lempeng batu perisai Ali (E). */
  EARTHWALL: 32,
  /** Tornado angin Arthur (E) — pusaran hijau/emas, BUKAN void ungu. */
  CYCLONE: 33,
  /** Gelombang sabit pasir Ali / bilah energi umum (berwarna sesuai c). */
  CRESCENT: 34,
  /** Busur es raksasa Anastasya: tombak jadi anak panah, melesat lalu meledak (penutup combo ke-6). */
  ICEBOW: 35,
  /** Pusaran angin Arthur (E) yang MENGIKUTI ARAH TUSUKAN — satu bor angin besar mendatar, bukan tornado ke atas. */
  WINDDRILL: 36,
  /** Gelombang/dinding pasir gurun (Ali). */
  SANDWAVE: 37,
  /** Ledakan GLETSER Anastasya: kristal es bergerigi menyembur dari tanah lalu pecah berhamburan (bukan bunga). */
  ICESHATTER: 38,
  /** Pierro E: singularitas void — lubang hitam berpiringan akresi ungu, lingkaran rune & listrik. */
  VOIDSING: 39,
  /** Pierro Ulti: Pilar Mata Fatui — portal rune di langit, laser penanda ungu, pilar kristal jatuh, retakan listrik. */
  FATUI: 40,
  /** pancaran cahaya emas LURUS dari pedang ke target (gelombang cahaya memanjang). */
  EXCALIBEAM: 41,
  /** ledakan cahaya megah — bola cahaya, pilar langit, gelombang kejut berlapis, sinar bintang. */
  EXBLAST: 42,
  /** genangan/cipratan darah di tanah (ulti Kutukan Darah & tiap serangan selama ulti). */
  BLOOD: 43,
} as const;
/** palette index: 0 ice, 1 gold, 2 obsidian, 3 violet, 4 red, 5 green, 6 white */
export interface Fx {
  kind: number;
  x: number;
  y: number;
  z: number;
  x2: number;
  y2: number;
  z2: number;
  t: number;
  dur: number;
  r: number;
  yaw: number;
  c: number;
  v: number;
}
export interface Enemy {
  /** HERO BARU Rukkhadevata: Root sulur akar (mob berhenti bergerak), posisi jangkar root. */
  rootT?: number;
  rootX?: number;
  rootZ?: number;
  /** HERO BARU Firman: bingung (Grimoire Bintang Biru) — menyerang sesama musuh; jeda serangannya. */
  charmT?: number;
  charmCd?: number;
  /** Firman: DEF World Boss turun 40% (Grimoire). */
  defDownT?: number;
  /** REVISI v40 Firman Shadow: DEF −70% (Hundred Azure Threads) selama > 0 */
  shDefT?: number;
  /** Firman: rantai berduri pada boss — damage berkala + slow. */
  thornT?: number;
  thornTick?: number;
  /** HERO BARU Xbalaque: status BURNING (api menempel, damage berkala). */
  burnT?: number;
  burnTick?: number;
  id: number;
  kind: 0 | 1 | 2 | 3 | 4 | 5; // slime, goblin, boss, bat, brute, shaman
  /** 0..2 mini-bosses, 3..6 World Bosses; 0 for normal enemies */
  boss: number;
  /** mini-boss yang turun tier jadi musuh elit pendamping (tanpa Ascension & berkah boss). */
  eliteMini?: boolean;
  shield: number;
  maxShield: number;
  /** 0 Cryo, 1 Holy, 2 Electro; -1 means no barrier */
  shieldEl: number;
  /** 0 normal, 1 vampiric, 2 swift, 3 thorns */
  elite: number;
  lives: number;
  maxLives: number;
  stagger: number;
  maxStagger: number;
  staggerT: number;
  staggerRecovery: number;
  aura: number;
  auraT: number;
  reactionCd: number;
  shredT: number;
  /** DEF turun (Terjangan Naga Ghost): damage yang diterima naik selama > 0. */
  armorT?: number;
  zone: number;
  tacticT: number;
  /** World Bosses enter their second life after resurrection. */
  phase: number;
  attack: number;
  x: number;
  z: number;
  y: number;
  yaw: number;
  hp: number;
  maxHp: number;
  atk: number;
  r: number;
  speed: number;
  bindT: number;
  vulnT: number;
  slowT: number;
  /** slow BERAT (laser Ea Gilgamesh) — gerak musuh dikali GIL_EA_SK.e.slowMul selama > 0 */
  heavyT?: number;
  freezeT: number;
  hitT: number;
  wind: number;
  atkCd: number;
  anim: number;
  spawnT: number;
  dead: boolean;
  /** Indeks MINI_BOSSES untuk boss biasa (0..7). */
  mini?: number | undefined;
  /** Gerakan skill boss berwaktu: lompatan (h > 0) atau serudukan (h = 0). */
  mv?: BossMove | null;
}
/** Gerakan boss yang dikendalikan simulasi; scene hanya membaca e.x / e.y / e.z. */
export interface BossMove {
  t: number;
  dur: number;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  h: number;
  dust: number;
}
/** Jenis visual skill boss (dibaca scene/bossFx.ts). */
export const BFX = {
  BOULDER: 0,
  METEOR: 1,
  FLAME: 2,
  HAND: 3,
  WISP: 4,
  SCYTHE: 5,
  BLIZZARD: 6,
  SPIKE: 7,
  RAY: 8,
  SWORD: 9,
  SPEAR: 10,
  WHEEL: 11,
  FEATHER: 12,
  GEYSER: 13,
  JIAN: 14,
  FLYSWORD: 15,
  ARROW: 16,
  WAVE: 17,
  QINWAVE: 18,
  AKINAKES: 19,
  SAGARIS: 20,
  SUNSPEAR: 21,
  SUNDISC: 22,
  GOUJIAN: 23,
  CHARIOT: 24,
  LAMASSU: 25,
  CYLINDER: 26,
  COLUMN: 27,
  FIREFIELD: 28,
  SUNRAY: 29,
  // REGION BARU Nusantara & Jepang — efek baru (tidak meniru World Boss lain), digambar oleh scene/regionFx.ts
  RKERIS: 30,
  RSTONE: 31,
  RROOT: 32,
  RSTORM: 33,
  RSLASH: 34,
  RTROOP: 35,
  RBULLET: 36,
  RGUNNER: 37,
  RFLARE: 38,
  RFIRE: 39,
  RRING: 40,
  RSUN: 41,
  RWAVE: 42,
  RFOX: 43,
  RBOLT: 44,
  RHEAD: 45,
  RPETAL: 46,
  RCLUB: 47,
  RSMOKE: 48,
  // gelombang api ber-celah (ultimate Oda) — x2 = sudut celah, z2 = setengah lebar celah (radian)
  RGAPRING: 49,
  // retakan dimensi hitam (Kurogane Battou) & ledakan mesiu kerucut jarak dekat (Shisouka)
  RRIFT: 50,
  RBLAST: 51,
} as const;
/** Visual skill boss murni data: muncul setelah `d` detik dan selesai di `dur`. */
export interface BFx {
  k: number;
  x: number;
  y: number;
  z: number;
  x2: number;
  y2: number;
  z2: number;
  t: number;
  d: number;
  dur: number;
  r: number;
  yaw: number;
  c: number;
}
export interface Proj {
  source?: number;
  kind: 0 | 1 | 2 | 3; // golden sword, arrow, giant arrow, holy orb
  /** jenis senjata harta Gilgamesh (0-6) untuk serangan biasa beruntun. */
  v?: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
  dmg: number;
  pierce: boolean;
  r: number;
  hit: number[];
  home: Enemy | null;
}
export interface Tele {
  shape: 0 | 1 | 2; // circle, cone, ring (ang is the safe inner-radius ratio)
  x: number;
  z: number;
  yaw: number;
  r: number;
  ang: number;
  t: number;
  dur: number;
  dmg: number;
  c?: number;
  /** Optional impact family used by World Boss attacks. */
  v?: number;
  /** Elite modifier of the attacker, for vampiric telegraphed hits. */
  elite?: number;
  owner?: number;
}
export interface Player {
  x: number;
  z: number;
  y: number;
  yaw: number;
  moving: boolean;
  dashT: number;
  dashCd: number;
  dx: number;
  dz: number;
  iframe: number;
  atkT: number;
  atkDur: number;
  atkStep: number;
  comboT: number;
  hurtT: number;
  castT: number;
  /** Gerakan combo tombak Anastasya yang sedang dimainkan (0..5) untuk animasi. */
  anaStep?: number;
}
export interface HeroState {
  rCd: number;
  /** Cooldown skill ke-3 (tombol T / F). */
  tCd: number;
  /** Cooldown skill ke-4 (tombol F, khusus Gilgamesh). */
  fCd?: number;
  eCd: number;
  qCd: number;
  eT: number;
  qT: number;
}
export interface Input {
  mx: number;
  my: number;
  camYaw: number;
  attack: boolean;
  skill: boolean;
  skill2?: boolean;
  /** Skill ke-3 (tombol T / F). */
  skill3?: boolean;
  /** Skill ke-4 (tombol F) — Gilgamesh: Tembok Raja. */
  skill4?: boolean;
  /** REVISI v41: Skill ke-5 (tombol C) — Firman wujud bayangan: Abyssal Bloodthorn. */
  skill5?: boolean;
  /** tombol khusus Firman × Rukkhadevata (tombol G). */
  lovers?: boolean;
  /** REVISI v38: tombol khusus wujud bayangan Firman (tombol V). */
  shadow?: boolean;
  /** REVISI v38: terbang naik / turun (ditahan) — pasif wujud bayangan di Uruk. */
  flyUp?: boolean;
  flyDown?: boolean;
  burst: boolean;
  dash: boolean;
  switchTo: number;
}
export interface Puff {
  c: number;
  x: number;
  y: number;
  z: number;
  n: number;
  sp: number;
}
/** Floating damage number; `c` is the element palette index of the hit. */
export interface DmgNum {
  id: number;
  x: number;
  y: number;
  z: number;
  v: number;
  c: number;
  t: number;
  big: boolean;
  crit: boolean;
}
export interface Peg {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  t: number;
  /** 0 climbing, 1 diving, 2 rearing while the sun orb rains light */
  ph: 0 | 1 | 2 | 3;
  /** strikes done so far */
  n: number;
  pt: number;
  sx: number;
  sy: number;
  sz: number;
  tx: number;
  tz: number;
}
export interface Blade {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t: number;
  v: number;
  /** Damage & radius khusus (Tembok Raja F); default GIL_E. */
  d?: number;
  hr?: number;
}
/** SKILL BARU Gilgamesh F: dinding portal sejajar di belakang Gilgamesh. `pts` = posisi dunia portal (diperbarui tiap frame). */
export interface GobWall {
  t: number;
  fired: number;
  fx: number;
  fy: number;
  fz: number;
  pts: { x: number; y: number; z: number }[];
  /** tembok baru terbuka setelah rantai Enkidu menjerat (on) — `w` = lama menunggu rantai, `salvo` = salvo serentak terpakai. */
  on?: boolean;
  w?: number;
  salvo?: number;
  acc?: number;
}
/** charge spam 3x, terjangan aktif, stack buff damage Ea. */
export interface GilMero {
  charges: number;
  win: number;
  locked: boolean;
  stacks: number;
  stackT: number;
  dash: {
    t: number;
    sx: number;
    sz: number;
    dx: number;
    dz: number;
    hit: number[];
    landed: boolean;
    n: number;
    ea?: boolean;
    dr?: number;
    du?: number;
    len?: number;
  } | null;
  /** terjangan Ea manual — jumlah tekan terpakai & sisa jendela tekan */
  eaN?: number;
  eaWin?: number;
}
/** jurus Ea (setelah Raungan Ea) — k 0 = E "Sumbu Badai Dunia" (berkas bor spiral), 1 = F "Pilar Pemisah Langit".
 *  pts = titik hantaman pilar (at = waktu jatuh, big = pilar raksasa penutup). */
export interface GilEaSk {
  k: number;
  t: number;
  dx: number;
  dz: number;
  tick: number;
  hits: number;
  len: number;
  /** `eid` musuh yang dikejar tiap pilar (+ offset ox/oz) — pilar mengikuti target sejauh apapun sampai jatuh */
  pts: {
    x: number;
    z: number;
    at: number;
    big: boolean;
    done: boolean;
    eid?: number;
    ox?: number;
    oz?: number;
  }[];
}
export interface Gate {
  t: number;
  fired: number;
  acc: number;
  portals: { x: number; y: number; z: number }[];
  fx: number;
  fz: number;
  /** Gate of Babylon DIAM di belakang Gilgamesh — cx/cz = titik pasang, ux/uz = arah depan (dikunci saat dipasang). */
  cx?: number;
  cz?: number;
  ux?: number;
  uz?: number;
  /** Ketinggian titik bidik (musuh terbang tinggi → GOB ikut membidik ke atas). */
  fy?: number;
}
/** Rantai Enkidu (Gilgamesh playable): rantai melesat dari portal, MENGEJAR target, lalu menjerat.
 *  hx/hy/hz = posisi ujung tombak rantai (dikejar tiap frame), d = jeda lepas tiap rantai, a = sudut jerat. */
export interface Chains {
  x: number;
  z: number;
  t: number;
  tid: number;
  caught: boolean;
  chase: number;
  anchors: {
    x: number;
    y: number;
    z: number;
    ex: number;
    ez: number;
    hx: number;
    hy: number;
    hz: number;
    d: number;
    a: number;
    hit: boolean;
    miss?: boolean;
  }[];
}
/** gx/gz = titik hantaman di tanah, LURUS searah bidikan Ea (dikunci saat Ea mulai diarahkan). */
export interface Ea {
  t: number;
  x: number;
  z: number;
  boom: boolean;
  rup?: Fx | null;
  gx?: number;
  gz?: number;
  aimed?: boolean;
}
/** Secret Final Boss Gilgamesh: portal GOB, senjata yang ditembakkan, jerat Enkidu dan Enuma Elish. */
export interface KingPortal {
  x: number;
  y: number;
  z: number;
  ax: number;
  ay: number;
  az: number;
  open: number;
  /** Opsional: pengali ukuran portal (portal raksasa GOB dari Vimana). */
  s?: number | undefined;
}
export interface KingBlade {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  tx: number;
  tz: number;
  t: number;
  life: number;
  stuck: number;
  focus: boolean;
  v: number;
  /** Sudah mengenai pemain saat melintas (supaya tidak kena dua kali). */
  hit?: boolean;
  /** Opsional (skill tambahan): damage % Max HP, radius ledakan, dan skala visual senjata. */
  dmg?: number | undefined;
  r?: number | undefined;
  big?: number | undefined;
}
/** State skill tambahan Gilgamesh (Tembok Harta, Merodach, Vimana, Penjara Babylon, Ig-Alima). */
/** Fase 3 — Ea: tebasan tekanan angin (laser). `t` dihitung sejak garis peringatan muncul. */
export interface KingBeam {
  x0: number;
  z0: number;
  tx: number;
  tz: number;
  t: number;
  fired: boolean;
}
/** Fase 3 — Ea: sambaran petir purba (lingkaran peringatan lalu petir). */
export interface KingStrike {
  x: number;
  z: number;
  t: number;
  done: boolean;
}
/** Rantai Enkidu: Perburuan — satu rantai pengejar (jangkar portal → kepala tombak). */
export interface KingHuntChain {
  ax: number;
  ay: number;
  az: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t0: number;
  on: boolean;
}
export interface KingHunt {
  chains: KingHuntChain[];
  caught: boolean;
  bind: number;
  x: number;
  z: number;
  ct: number;
  fired: number;
}
export interface KingSkill {
  kind: number;
  t: number;
  x: number;
  z: number;
  dx: number;
  dz: number;
  gap: number;
  i: number;
  done: boolean;
  sx: number;
  sz: number;
}
export interface King {
  portals: KingPortal[];
  /** 1 = portal terbuka, 0 = menutup */
  open: number;
  /** 0 diam, 1 hujan Gate of Babylon, 2 rentetan terpusat (setelah Enkidu), 3+ skill tambahan (lihat KingSkill.kind) */
  mode: number;
  t: number;
  dur: number;
  acc: number;
  fired: number;
  fx: number;
  fz: number;
  focusShare: number;
  blades: KingBlade[];
  enkidu: {
    x: number;
    z: number;
    t: number;
    caught: boolean;
    resolved: boolean;
    bind: number;
  } | null;
  enuma: { t: number; x: number; z: number; sx: number; sz: number; done: boolean } | null;
  rift: number;
  exhaust: number;
  phase2: boolean;
  warn: string;
  warnT: number;
  cycle: number;
  /** Skill tambahan yang sedang berjalan. */
  sk?: KingSkill | null;
  /** Portal pengintai fase 2 (tidak ikut ditutup saat pola berganti). */
  sky?: KingPortal[];
  sniperT?: number;
  /** Kecepatan pemain (dihaluskan) untuk bidikan prediktif. */
  pv?: { x: number; z: number; vx: number; vz: number };
  /** Kapal Vimana (untuk render). */
  vimana?: { x: number; y: number; z: number; yaw: number; on: number } | null;
  /** Fase 3 (bar nyawa terakhir): Gilgamesh turun dari Vimana, memegang Ea dan sering melancarkan Enuma Elish. */
  phase3?: boolean;
  /** Fase 2: Gilgamesh duduk di singgasana Vimana sepanjang fase. */
  riding?: boolean;
  /** Sudut orbit jelajah Vimana. */
  rideA?: number | undefined;
  /** Dialog Gilgamesh di layar (break fase). */
  line?: { text: string; sub: string; t: number } | null;
  /** Fase 3: laser Ea yang sedang aktif (untuk render & hit). */
  beams?: KingBeam[];
  /** Fase 3: sambaran petir Ea yang sedang aktif. */
  strikes?: KingStrike[];
  /** Fase 3: jeda tick damage aura listrik Ea. */
  auraT?: number;
  /** Ea: Gelombang Aura — cincin angin yang sedang menyebar. */
  waves?: { r: number; hit: boolean }[];
  /** Rantai Enkidu: Perburuan (pola 2) yang sedang berjalan. */
  hunt?: KingHunt | null;
  /** Pembukaan Lantai 101: Gilgamesh duduk di singgasana lalu berjalan angkuh ke arena (detik berjalan). */
  intro?: { t: number; line: number } | null;
  /** Ea: Terjangan Raja Penakluk — jejak aura merah di lantai (x,z, umur). */
  trail?: { x: number; z: number; t: number }[];
  /** Sinematik Fase 3 (Fate/Zero): portal → kunci Ea → merah-merah → Ea utuh → aura dihempaskan ke pemain.
   *  dx/dz = arah hempasan (dikunci saat Ea utuh), kb = sisa waktu pemain terlempar (knockback jauh), hit = sudah kena. */
  cine?: {
    t: number;
    blast: boolean;
    dx: number;
    dz: number;
    kb?: number;
    hit?: boolean;
    rage?: number;
  } | null;
  /** Fase 3: berapa kali Gilgamesh sudah kena Break — makin sering, makin marah (hempasan Ea makin sakit). */
  rage?: number;
}
/** HERO BARU Rukkhadevata (Dendro) — semua state off-field-nya. Murni data (dirender oleh scene/dendroFx.ts). */
export interface RukkhaState {
  leaves: {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    tid: number;
    life: number;
    dmg: number;
    spin: number;
    age: number;
  }[];
  roots: { x: number; z: number; t: number; r: number }[];
  link: { t: number; ids: number[]; cd: number; pulse: number; age: number } | null;
  waves: { x: number; z: number; t: number; r: number }[];
  /** k: 0 chain burst, 1 akar/bloom besar, 2 jarum embun, 3 segel tertanam, 4 kelopak kena, 5 reaksi Dendro Bloom */
  bursts: { x: number; z: number; t: number; k: number; r: number }[];
  akasha: { t: number; dur: number; tx: number; tz: number; needleT: number; n: number } | null;
  needles: { x: number; z: number; t: number; fall: number; hit: boolean }[];
  /** SKILL BARU R "Taman Sumeru": padang rumput hijau menyelimuti arena (heal + aura Dendro). */
  grass: { t: number; dur: number; tick: number; auraT: number } | null;
  /** SKILL BARU T "Jerat Akar Kusuma": sulur berbunga mengikat semua musuh. */
  vines: { t: number; dur: number; ids: number[] } | null;
  /** Sisa detik buff Penetrasi Reaksi +20% (dari Jerat Akar Kusuma). */
  bindBuff: number;
}
/** HERO BARU Firman (Air) — state skill. Murni data (dirender oleh scene/hydroFx.ts). */
/** HERO BARU Xbalaque (Pyro) — state skill & efek (dibaca xbalFx). */
export interface XbalState {
  /** sisa detik Aura Api Purba (E): tato & rambut menyala, 7 jurus, reaksi Pyro terbuka */
  auraT: number;
  /** sisa detik AUTO KRITIKAL setelah Meteor (Q) mendarat */
  critT?: number;
  /** kejaran kilat api saat serangan biasa (dash ke musuh) */
  chase?: { t: number; dur: number; sx: number; sz: number; tx: number; tz: number } | null;
  /** semburan api tiap pukulan/tendangan (k: 0 tinju, 1 tinju besar, 2 tendangan sapu, 3 hujan tinju, 4 hantaman tanah) */
  hits: { x: number; y: number; z: number; yaw: number; t: number; k: number; r: number }[];
  /** R: laser api raksasa */
  beam: { t: number; yaw: number; tick: number } | null;
  /** T: tendangan elang api (lompat → menukik) */
  kick: { t: number; sx: number; sz: number; tx: number; tz: number; done: boolean } | null;
  /** Q: meteor matahari purba */
  meteor: { t: number; sx: number; sz: number; tx: number; tz: number; done: boolean } | null;
  /** ledakan api (k: 0 kecil, 1 tendangan, 2 METEOR) */
  booms: { x: number; z: number; t: number; r: number; k: number }[];
  /** retakan tanah bercahaya lava */
  cracks: { x: number; z: number; t: number; r: number; yaw: number }[];
}
/** HERO BARU Berserker Heracles — semua state dibaca model & heracleFx (pool efek dibatasi). */
export interface HercState {
  /** sisa nyawa God Hand (12 → 1). Nyawa > 1 = masih bisa bangkit */
  lives: number;
  /** jenis serangan (indeks zona) terakhir yang mengenai tim; -1 = belum ada */
  lastZ: number;
  /** resistansi per zona elemen (indeks mobZone), menumpuk +15% tiap kebangkitan */
  res: number[];
  /** animasi bangkit (detik tersisa) & jumlah kebangkitan (kunci efek) */
  reviveT: number;
  reviveN: number;
  /** E Titan Ram: raungan → MELUNCUR jauh dengan bahu di depan (mendobrak) → benturan. `imp` = waktu benturan (-1 belum) */
  charge: {
    t: number;
    sx: number;
    sz: number;
    tx: number;
    tz: number;
    hit: number[];
    imp: number;
    ix: number;
    iz: number;
  } | null;
  /** R: kuda-kuda tangkisan; ct ≥ 0 = sedang melakukan counter */
  guard: { t: number; ct: number; struck: boolean } | null;
  /** T: sisa detik Frenzied Rampage */
  rageT: number;
  /** Q: Nine Lives */
  nine: { t: number; n: number; fin: boolean; tx: number; tz: number } | null;
  /** detik tersisa raungan (kepala mendongak, gelombang suara) */
  roarT: number;
  /** jejak tebasan merah (k: 0 ringan, 1 berat, 2 vertikal, 3 Nine Lives) */
  slashes: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    t: number;
    k: number;
    r: number;
    tilt: number;
  }[];
  /** semburan darah stylized di titik kena */
  blood: { x: number; y: number; z: number; t: number; n: number; yaw: number; seed: number }[];
  /** noda darah di tanah */
  splats: { x: number; z: number; t: number; r: number; rot: number; seed: number }[];
  /** retakan tanah */
  cracks: { x: number; z: number; t: number; r: number; yaw: number }[];
  /** gelombang debu & pecahan batu (k: 0 kecil, 1 hantaman, 2 pamungkas Nine Lives, 3 kebangkitan) */
  waves: { x: number; z: number; t: number; r: number; k: number }[];
  /** garis kilat merah antar posisi Nine Lives (gerak dewa yang terlalu cepat untuk dilihat) */
  streaks: { x1: number; z1: number; x2: number; z2: number; y: number; t: number }[];
  /** BEKAS TEBASAN memanjang di tanah (gores dalam bercahaya merah) — Nine Lives, counter & alur Titan Ram */
  scars: { x: number; z: number; yaw: number; len: number; w: number; t: number }[];
  /** dorongan mundur halus (termasuk world boss) — kecepatan meluruh selama `t` detik */
  knocks: { id: number; vx: number; vz: number; t: number }[];
}
export interface FirmanState {
  bullets: {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    tid: number;
    life: number;
    dmg: number;
    age: number;
  }[];
  /** k: 0 pilar air (hit ke-4), 1 cipratan pedang, 2 kena peluru, 3 tusukan rantai */
  splashes: { x: number; z: number; t: number; r: number; k: number }[];
  /** 20 rantai hitam dari portal air: (px,py,pz) portal di udara → (ex,ez) titik tancap. tid = target musuh (−1 = tanah). */
  chains: {
    px: number;
    py: number;
    pz: number;
    ex: number;
    ez: number;
    d: number;
    t: number;
    dur: number;
    tid: number;
    thorn: boolean;
    hit: boolean;
  }[];
  grim: { t: number; dur: number } | null;
  swordT: number;
  /** Ulti water jet: t waktu berjalan, yaw0 arah tusukan, yaw arah saat ini, dir arah tebasan (±1). */
  jet: {
    t: number;
    yaw0: number;
    yaw: number;
    dir: number;
    len: number;
    thrustDone: boolean;
    hit: number[];
  } | null;
  /** tebasan air HD pedang hitam (dibaca hydroFx). full = tebasan putar 360° (hit ke-4). */
  slashes?: { x: number; z: number; yaw: number; t: number; r: number; s: number; full: boolean }[];
  /** REVISI v38: wujud bayangan (Shadow of Vanitas). */
  shadow?: ShadowState | null;
}
/** REVISI v40 — WUJUD BAYANGAN FIRMAN (rombak skill hitam-biru). Murni data; dirender oleh heroes.ts (kostum) & scene/shadowFx.ts (efek). */
export interface ShadowState {
  on: boolean;
  /** detik sejak berubah wujud (animasi grimoire terbuka) */
  morph: number;
  /** jeda tombol berubah wujud */
  cd: number;
  /** pasif terbang di Uruk: sedang di udara / berdiri di tempat tinggi; alt = tinggi kaki */
  air: boolean;
  alt: number;
  /** pijakan darat aman terakhir (dipakai bila wujud berakhir saat di atas atap/air) */
  sx: number;
  sz: number;
  sy: number;
  /** sisa detik "Sovereign of the Obsidian Night" (T) */
  odT: number;
  /** E Blink: Backstab — menghilang di (ox,oz) → muncul di belakang target (bx,bz) → tebas punggung */
  blink: { t: number; tid: number; ox: number; oz: number; bx: number; bz: number; yaw: number; done: boolean } | null;
  /** Q Hundred Azure Threads: ratusan benang biru dari titik (x,z) */
  threads: { t: number; x: number; z: number; ids: number[]; tick: number; hit: boolean; a0?: number; pts?: { x: number; z: number; up: boolean; d: number }[] } | null;
  /** REVISI v41 — C Abyssal Bloodthorn: duri slime hitam dari tanah di (x,z); w1/w2 = gelombang sudah mengenai */
  spikes?: { t: number; x: number; z: number; ids: number[]; w1: boolean; w2: boolean; seed: number } | null;
  /** jeda skill C */
  cCd?: number;
  /** R Shadow Blink Thrust: n = tusukan yang sudah keluar, win = sisa jendela tekan; t = detik sejak tusukan terakhir */
  stab: { n: number; win: number; t: number; x: number; z: number; ox: number; oz: number; yaw: number; tid: number; q?: boolean } | null;
  /** jejak kedipan teleport (afterimage bayangan) dari (ox,oz) ke (x,z) */
  tele: { ox: number; oz: number; x: number; z: number; y: number; t: number }[];
  /** ULTIMATE: I Am... Obsidian Blue Atomic — barier (0..dome) → ledakan (dome..dome+blast) */
  atomic: { t: number; x: number; z: number; y: number; hit: boolean; n: number } | null;
  /** tebasan (k: 0..2 biasa, 3 gelombang Kitab, 4 tebas punggung E, 5 tusukan R, 10..17 jurus T) */
  slashes: { x: number; y: number; z: number; yaw: number; t: number; k: number; r: number }[];
  /** gelombang energi Kitab Vanitas (serangan ke-4 / gelombang jurus T) */
  waves: { x: number; z: number; yaw: number; t: number; len: number; od: boolean }[];
  /** cipratan darah (n = banyak tetes, big = semburan besar) */
  blood: { x: number; y: number; z: number; yaw: number; t: number; n: number; big: boolean }[];
  /** Dual Gaze: musuh terkena api biru (id → sisa detik) */
  gaze: { id: number; t: number; tick: number }[];
  /** kilat mata saat serangan ke-4 (detik sejak terpicu; -1 = tidak ada) */
  gazeT: number;
}
export interface Game {
  /** mode jalan-jalan bebas di Arena Enkidu → Kerajaan Uruk (tanpa pertarungan). */
  explore?: boolean;
  /** tinggi lantai di bawah pemain saat jelajah (tangga ziggurat, jembatan, aula istana) */
  exploreY?: number;
  /** REVISI v26: kehidupan kota Uruk (emas, buronan, quest, rumah) — hanya selama Jelajah */
  civic?: CivicState | null;
  /** REVISI v26: skill/ulti ditekan frame ini (dibaca simulasi kota) */
  exSkill?: boolean;
  /** REVISI v26: tahan gerak oleh hukuman / tidur / duduk */
  civicLock?: boolean;
  /** REVISI v26: tombol serang ditahan (untuk simulasi kota) */
  civicAtk?: boolean;
  /** REVISI v26: hitungan tidur selesai (Game.tsx mengganti siang/malam) */
  civicSlept?: number;
  /** REVISI v29: waktu hukuman Enkidu/Gilgamesh frame lalu (pemicu efek suara bertahap) */
  civPunT?: number;
  /** status pertarungan Qin Shi Huang (parry, debuff pemain, peluru angin). */
  qin?: QinState | null;
  hitstop: number;
  impactCd: number;
  reactions: { text: string; c: number; t: number }[];
  gate: Gate | null;
  blades: Blade[];
  chains: Chains | null;
  ea: Ea | null;
  /** SKILL BARU Gilgamesh (T) "Hempasan Aura Ea": t = waktu berjalan, dx/dz = arah hempasan (dikunci saat dilepas), boom = hantaman inti sudah, tick = jeda gelombang topan. */
  gilBreak?: {
    t: number;
    dx: number;
    dz: number;
    boom: boolean;
    tick: number;
    mul?: number;
    len?: number;
    hitIds?: number[];
  } | null;
  /** SKILL BARU Gilgamesh F (Tembok Raja). */
  gobWall?: GobWall | null;
  /** Enuma Elish (Q) terkunci sampai Raungan Ea (T) dilepaskan; true = kunci Ea sudah terbuka. */
  gilEaKey?: boolean;
  /** PASIF Ea Terbangun: energi Ea 0..GIL_EA.max, diisi serangan dasar Ea. Enuma Elish butuh energi PENUH. */
  gilEaEnergy?: number;
  /** Jejak serangan dasar Ea (untuk efek bor angin / tebasan merah di scene). at = g.time saat kena. */
  gilEaHits?: {
    at: number;
    x: number;
    y: number;
    z: number;
    yaw: number;
    k: number;
    len: number;
  }[];
  /** ARENA LATIHAN (bukan story): samsak / duel Enkidu + papan damage. */
  practice?: Practice | null;
  gilMero?: GilMero | null;
  /** jurus Ea aktif (E/F versi Ea). */
  gilEaSk?: GilEaSk | null;
  /** Bekas parit topan Hempasan Aura Ea (T) di tanah — efek visual sendiri, memudar. */
  gilScar?: { x: number; z: number; dx: number; dz: number; t: number; len?: number } | null;
  king: King | null;
  /** Hero yang belum terbuka (Gilgamesh terkunci sampai Lantai 101 dimenangkan). */
  heroLocked: boolean[];
  /** Diisi indeks hero saat terbuka di run ini; layar menyimpannya permanen. */
  unlockHero: number;
  /** Party aktif (maks 3 indeks HEROES). Hanya hero di party yang bisa dipakai; kosong = tanpa batasan (tes). */
  party: number[];
  slowmo: number;
  phase: "menu" | "playing" | "dead" | "victory" | "chapter";
  bossTest: boolean;
  /** lantai terakhir chapter yang sedang dimainkan (0 = tanpa batas). Setelah lantai ini bersih → "chapter" (TAMAT). */
  chapterEnd: number;
  time: number;
  p: Player;
  hp: number;
  maxHp: number;
  bossKills: number;
  worldKills: number;
  kills: number;
  active: number;
  switchCd: number;
  heroes: HeroState[];
  enemies: Enemy[];
  proj: Proj[];
  fx: Fx[];
  /** Visual skill boss biasa & World Boss. */
  bfx: BFx[];
  tele: Tele[];
  pickups: { x: number; z: number; t: number }[];
  arthurBuffT?: number;
  arthurSpeedT?: number;
  arthurSealN?: number;
  /** Seal Thirteen: jumlah segel Excalibur yang sudah disetujui (0-13). Ultimate Arthur terkunci sampai 13. */
  arthurSeals?: number;
  /** Ghost: senjata aktif (0 pedang, 1 panah, 2 tombak, 3 kapak). */
  ghostW: number;
  rukkha: RukkhaState;
  firman: FirmanState;
  xbal: XbalState;
  herc: HercState;
  /** pelukan + 3 serangan bersama Firman × Rukkhadevata (khusus bila keduanya satu tim). */
  lovers: { t: number; x: number; z: number; yaw: number; hits: number } | null;
  loversCd: number;
  /** REVISI v38: jam game saat ini (0..24) diisi Game.tsx dari jam langit arena/kota; < 0 = pakai jam perangkat. */
  hour?: number;
  /** Arah kamera terakhir (dipakai ulti Rukkhadevata untuk menaruh Irminsul di depan pandangan). */
  camYaw?: number;
  /** Sisa detik buff Amukan Raksasa (E Kapak Ghost). */
  ghostRage: number;
  /** sisa detik Kutukan Darah (ulti) — mata merah, semua serangan berdarah & auto kritikal. */
  ghostCurse?: number;
  /** Sisa detik buff Hujan Panah (E Panah Ghost): panah laser jauh lebih sakit & selalu kritikal. */
  ghostBowT?: number;
  /** Shield tim dari Ali (menyerap damage sebelum HP). */
  shield: number;
  shieldMax: number;
  shieldT: number;
  /** Taunt Ali: posisi Ali yang menarik semua serangan musuh selama durasi. */
  taunt: {
    x: number;
    z: number;
    t: number;
    iframe: number;
    cd: number;
    yaw: number;
    age?: number;
    swapped?: boolean;
    tick?: number;
  } | null;
  /** Permintaan ganti hero yang ditahan sebentar (saat cooldown / animasi terkunci) agar tidak hilang. */
  switchQ?: { i: number; t: number } | null;
  /** true selama serangan musuh sedang diarahkan ke Ali (taunt). */
  tauntOn: boolean;
  arthurSealT?: number;
  arthurLock?: number;
  /** `foe` = dijadwalkan oleh musuh/boss saat taunt Ali aktif → dijalankan dengan Ali sebagai sasaran. */
  timed: { t: number; fn: () => void; foe?: boolean }[];
  sfx: string[];
  puffs: Puff[];
  wave: number;
  waveT: number;
  banner: { text: string; t: number };
  shake: number;
  plunge: { t: number; x: number; z: number; height: number } | null;
  /** Anastasya: sisa waktu melayang tinggi saat penutup busur es */
  anaSky?: number;
  /** Anastasya: langkah maju halus saat combo tombak */
  anaLunge?: { vx: number; vz: number; t: number } | null;
  orbsT: number;
  /** buff kritikal tim tanpa memanggil orb. */
  rinCritT?: number;
  /** sisa waktu halo mahkota (visual). */
  anaCrownT?: number;
  /** sisa detik ARENA BEKU (off-field, 10 dtk) + timer tick damage */
  anaFrostT?: number;
  anaFrostTick?: number;
  orbTick: number;
  vortex: { x: number; z: number; t: number; tick: number } | null;
  domain: { t: number; n: number; next: number } | null;
  /** One cinematic World Boss ultimate; safe circles or an outer escape zone provide counterplay. */
  bossNuke: {
    boss: number;
    x: number;
    z: number;
    t: number;
    dur: number;
    radius: number;
    safe: { x: number; z: number; r: number }[];
    tick: number;
    done: boolean;
  } | null;
  hailT: number;
  /** seconds of 'frozen night' left: purely visual, set by Anastasya's ultimate */
  dark: number;
  peg: Peg | null;
  /** ground hazards that keep damaging enemies inside them (Capitano's obsidian spikes) */
  zones: {
    x: number;
    z: number;
    r: number;
    t: number;
    tick: number;
    interval?: number;
    dmg?: number;
    c?: number;
    source?: number;
  }[];
  nums: DmgNum[];
  nextId: number;
}

export function createGame(): Game {
  return {
    hitstop: 0,
    impactCd: 0,
    reactions: [],
    gate: null,
    blades: [],
    chains: null,
    ea: null,
    gilBreak: null,
    gobWall: null,
    king: null,
    heroLocked: HEROES.map(() => false),
    unlockHero: -1,
    party: [],
    slowmo: 0,
    phase: "menu",
    bossTest: false,
    chapterEnd: 0,
    time: 0,
    p: {
      x: 0,
      z: 0,
      y: 0,
      yaw: 0,
      moving: false,
      dashT: 0,
      dashCd: 0,
      dx: 0,
      dz: 1,
      iframe: 0,
      atkT: 0,
      atkDur: 0.4,
      atkStep: 0,
      comboT: 0,
      hurtT: 0,
      castT: 0,
    },
    hp: BASE_HP,
    maxHp: BASE_HP,
    arthurBuffT: 0,
    arthurSpeedT: 0,
    arthurSeals: 0,
    rukkha: {
      leaves: [],
      roots: [],
      link: null,
      waves: [],
      bursts: [],
      akasha: null,
      needles: [],
      grass: null,
      vines: null,
      bindBuff: 0,
    },
    firman: {
      shadow: null,
      bullets: [],
      splashes: [],
      chains: [],
      grim: null,
      swordT: 0,
      jet: null,
      slashes: [],
    },
    xbal: { auraT: 0, hits: [], beam: null, kick: null, meteor: null, booms: [], cracks: [] },
    herc: {
      lives: HERC.god.lives,
      lastZ: -1,
      res: [0, 0, 0, 0, 0, 0, 0],
      reviveT: 0,
      reviveN: 0,
      charge: null,
      guard: null,
      rageT: 0,
      nine: null,
      roarT: 0,
      slashes: [],
      blood: [],
      splats: [],
      cracks: [],
      waves: [],
      streaks: [],
      scars: [],
      knocks: [],
    },
    lovers: null,
    loversCd: 0,
    ghostW: 0,
    ghostRage: 0,
    ghostCurse: 0,
    shield: 0,
    shieldMax: 0,
    shieldT: 0,
    taunt: null,
    tauntOn: false,
    bossKills: 0,
    worldKills: 0,
    kills: 0,
    active: 0,
    switchCd: 0,
    heroes: HEROES.map(() => ({ eCd: 0, qCd: 0, rCd: 0, tCd: 0, fCd: 0, eT: 0, qT: 0 })),
    enemies: [],
    proj: [],
    fx: [],
    bfx: [],
    tele: [],
    pickups: [],
    timed: [],
    sfx: [],
    puffs: [],
    wave: 1,
    waveT: 1.5,
    banner: { text: "Wave 1", t: 2 },
    shake: 0,
    plunge: null,
    orbsT: 0,
    orbTick: 0,
    vortex: null,
    domain: null,
    bossNuke: null,
    hailT: 0,
    dark: 0,
    peg: null,
    zones: [],
    nums: [],
    nextId: 1,
  };
}

export function startGame(g: Game) {
  Object.assign(g, createGame());
  g.explore = false;
  g.exploreY = 0;
  setExploreActive(false);
  reinf.delete(g);
  g.phase = "playing";
}

/** Separate practice run: invalid stages never reset the current run. */
export function startWorldBossTest(g: Game, stage: number) {
  if (!isWorldBossWave(stage)) return false;
  startGame(g);
  const buffs = bossTestBuffs(stage);
  g.bossTest = true;
  g.wave = stage;
  g.waveT = 0;
  g.bossKills = buffs.stacks;
  g.worldKills = Math.floor(Math.min(stage, FINAL_STAGE) / WORLD_BOSS_EVERY) - 1;
  g.maxHp = g.hp = BASE_HP * buffs.maxHpMul;
  g.p.z = 9;
  g.p.yaw = Math.PI;

  // 1. Spawn World Boss tunggal di depan
  spawnEnemy(g, 2, waveSpec(stage).bossHpMul, waveSpec(stage).atkMul, { x: 0, z: -6 });
  if (stage === SECRET_STAGE) {
    g.banner = { text: `LANTAI ${SECRET_STAGE} — TRIAL OF HUMANITY`, t: 3 };
    return true;
  }

  g.banner = { text: `Stage ${stage} — TES WORLD BOSS`, t: 2.5 };
  return true;
}

// Resolve Math.random at call time so deterministic rule tests can mock it.
const rnd = () => Math.random();
const TAU = Math.PI * 2;
const max0 = (v: number) => (v > 0 ? v : 0);
const d2 = (ax: number, az: number, bx: number, bz: number) =>
  (ax - bx) * (ax - bx) + (az - bz) * (az - bz);
function angDiff(a: number, b: number) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

/** World Boss KEBAL selama transisi bar HP (semua World Boss + Gilgamesh) — damage tidak "tembus" ke bar berikutnya. */
const bossLocks = new WeakMap<Enemy, number>();
function lockBoss(g: Game, e: Enemy, dur: number) {
  bossLocks.set(e, g.time + dur);
}
function bossLocked(g: Game, e: Enemy) {
  return (bossLocks.get(e) ?? -1) > g.time;
}
function sched(g: Game, t: number, fn: () => void) {
  // Serangan susulan yang dijadwalkan musuh/boss selama taunt Ali tetap mengincar Ali, bukan hero yang sedang dimainkan.
  g.timed.push(g.tauntOn ? { t: g.time + t, fn, foe: true } : { t: g.time + t, fn });
}
/** Jalankan `fn` dengan posisi "pemain" dipindah ke Ali yang sedang taunt (dipakai untuk serangan musuh). */
function asDecoy(g: Game, fn: () => void) {
  const tz = g.taunt;
  if (!tz || tz.t <= 0 || g.tauntOn) {
    fn();
    return;
  }
  const p = g.p;
  const real = { x: p.x, y: p.y, z: p.z, iframe: p.iframe, hurtT: p.hurtT };
  p.x = tz.x;
  p.z = tz.z;
  p.y = 0;
  p.iframe = tz.iframe;
  g.tauntOn = true;
  try {
    fn();
  } finally {
    tz.iframe = p.iframe;
    p.x = real.x;
    p.y = real.y;
    p.z = real.z;
    p.iframe = real.iframe;
    p.hurtT = real.hurtT;
    g.tauntOn = false;
  }
}
function addFx(
  g: Game,
  kind: number,
  x: number,
  y: number,
  z: number,
  dur: number,
  r = 1,
  yaw = 0,
  c = 0,
  v = 0,
): Fx {
  const f: Fx = { kind, x, y, z, x2: 0, y2: 0, z2: 0, t: 0, dur, r, yaw, c, v };
  g.fx.push(f);
  return f;
}
function bolt(
  g: Game,
  x: number,
  y: number,
  z: number,
  x2: number,
  y2: number,
  z2: number,
  c: number,
  r = 1,
) {
  const f = addFx(g, FX.BOLT, x, y, z, 0.22, r, 0, c);
  f.x2 = x2;
  f.y2 = y2;
  f.z2 = z2;
}
const sfx = (g: Game, s: string) => g.sfx.push(s);
/** suara khas skill (E) & ultimate (Q) tiap hero — dilapis di atas suara efek yang sudah ada.
 *  0 Anastasya (es kristal), 1 Rinnedottir (cahaya), 2 Il Capitano (es ber-bass berat), 3 Pierro (dentuman petir),
 *  4 Gilgamesh (percikan senjata Gate of Babylon), 6 Ghost (jeritan hantu). */
const HERO_VOICE: Record<number, [string, string]> = {
  0: ["ana_e", "ana_q"],
  1: ["rinne_e", "rinne_q"],
  2: ["cap_e", "cap_q"],
  3: ["pierro_e", "pierro_q"],
  4: ["gil_e", "gil_q"],
  6: ["ghost_haunt", "ghost_haunt"],
  8: ["rukkha_chime", "rukkha_grove"],
  9: ["firman_page", "firman_jet"],
  10: ["xbal_aura", "xbal_meteor"],
  11: ["herc_mad", "herc_bellow"],
};
function heroVoice(g: Game, k: "e" | "q") {
  const v = HERO_VOICE[g.active];
  if (v) sfx(g, k === "e" ? v[0] : v[1]);
}
const puff = (g: Game, c: number, x: number, y: number, z: number, n: number, sp: number) =>
  g.puffs.push({ c, x, y, z, n, sp });
function heal(g: Game, amt: number) {
  g.hp = Math.min(g.maxHp, g.hp + amt);
}

interface HitOpt {
  source?: number;
  reaction?: boolean;
  slow?: number;
  freeze?: number;
  ls?: number;
  cap?: boolean;
  c?: number;
  /** Selalu kritikal (panah laser Ghost saat buff Hujan Panah). */
  crit?: boolean;
  /** REVISI v38: TRUE DAMAGE murni (Azure Atomic) — menembus DEF, perisai, kuda-kuda tangkis & semua pengali. */
  pure?: boolean;
}
export function damage(g: Game, e: Enemy, base: number, o: HitOpt = {}) {
  if (e.dead || e.spawnT > 0) return;
  if (e.kind === 2 && bossLocked(g, e)) {
    if (g.impactCd <= 0) {
      g.impactCd = 0.35;
      g.nums.push({
        id: g.nextId++,
        x: e.x,
        y: e.y + e.r * 2 + 0.5,
        z: e.z,
        v: 0,
        c: 1,
        t: 0,
        big: false,
        crit: false,
      });
      if (g.nums.length > 40) g.nums.shift();
    }
    return;
  }
  // kuda-kuda Heavenly Hand / Goujian's Parry — kebal & langsung membalas.
  if (!o.pure && e.boss === 5 && e.kind === 2 && qinInvuln(g)) return;
  // kuda-kuda tangkis Gajah Mada / Oda / Cyrus — serangan diserap lalu dibalas (seperti Qin).
  if (
    !o.pure &&
    e.kind === 2 &&
    (e.boss === ODA_BOSS || e.boss === GAJAH_BOSS || e.boss === 6) &&
    guardAbsorb(g, e)
  )
    return;
  const asc = ascension(g.bossKills);
  const battleMul = g.enemies.some((enemy) => enemy.kind === 2 && !enemy.dead && !enemy.eliteMini)
    ? BOSS_BLESSING.damage
    : 1;
  const source = o.source ?? (o.c !== undefined && o.c < 5 ? o.c : g.active);
  const element = source;
  // Ghost (tanpa elemen) tidak memicu/menempelkan reaksi. Ali (Tanah) HANYA bereaksi dengan aura Dendro → LUNAR CRYSTALLIZE.
  const aliDendro = source === ALI_HERO && e.aura === RUKKHA_HERO && e.auraT > 0;
  // Xbalaque: pukulan apinya baru menempel/memicu reaksi Pyro saat Aura Api Purba (E) aktif
  const neutral =
    source === GHOST_HERO ||
    (source === ALI_HERO && !aliDendro) ||
    (source === XBAL_HERO && g.xbal.auraT <= 0) ||
    // Heracles (Physical): tidak menempelkan aura & tidak memicu reaksi apa pun
    source === HERC_HERO;
  const reaction =
    !o.pure && !neutral && o.reaction !== false && e.reactionCd <= 0 && e.auraT > 0
      ? elementalReaction(e.aura, element)
      : null;
  // reaksi apa pun yang melibatkan Firman (Air) dengan Dendro = LUNAR BLOOM, selalu kritikal
  if (reaction === "lunarBloom") o = { ...o, crit: true };
  // Firman + Rukkhadevata satu party → SEMUA reaksi Bloom auto kritikal
  const couple = g.party.includes(FIRMAN_HERO) && g.party.includes(RUKKHA_HERO);
  if (couple && reaction === "bloom") o = { ...o, crit: true };
  const arthurMul = (g.arthurBuffT ?? 0) > 0 ? 1 + ARTHUR_Q.dmgBuff : 1;
  // Akasha Blessing (ulti Rukkhadevata): +20% damage elemental/skill untuk tim
  const akashaMul = g.rukkha.akasha ? 1 + RUKKHA.q.dmgBuff : 1;
  // selama Kutukan Darah semua serangan Ghost otomatis kritikal & memercikkan darah
  const cursed = source === GHOST_HERO && (g.ghostCurse ?? 0) > 0;
  if (cursed) {
    o = { ...o, crit: true };
    if (rnd() < 0.45 && g.fx.length < 400)
      addFx(
        g,
        FX.BLOOD,
        e.x + (rnd() - 0.5) * e.r,
        0,
        e.z + (rnd() - 0.5) * e.r,
        3.2,
        1.4 + e.r * 0.8 + rnd(),
        rnd() * TAU,
        4,
        g.nextId % 7,
      );
    puff(g, 4, e.x, e.y + e.r, e.z, 6, 5);
  }
  // setelah Meteor mendarat semua serangannya auto kritikal selama XBAL.q.critDur dtk
  if (source === XBAL_HERO && (g.xbal.critT ?? 0) > 0) o = { ...o, crit: true };
  const fullPower = g.practice && source === 4 ? PRACTICE.gilDmg : 1; // ARENA LATIHAN: Gilgamesh FULL POWER
  const hit = criticalHit(
    base *
      (HERO_DAMAGE[source] ?? 1) *
      asc.dmgMul *
      battleMul *
      arthurMul *
      akashaMul *
      fullPower *
      (source === HERC_HERO && g.herc.rageT > 0 ? 1 + HERC.t.atk : 1) * // buff ATK raungan Frenzied Rampage
      (source === HERC_HERO ? hercPow(g) : 1) * // kekuatan Heracles naik BERTAHAP per nyawa hilang
      (0.9 + rnd() * 0.2),
    g.orbsT > 0 || (g.rinCritT ?? 0) > 0,
    o.crit ? 0 : rnd(),
  );
  if (o.crit && !hit.crit) {
    hit.damage *= 1 + CRIT.damage;
    hit.crit = true;
  }
  // REVISI v38: TRUE DAMAGE — angka murni tanpa pengali apa pun
  if (o.pure) {
    hit.damage = base;
    hit.crit = true;
  }
  // tiap nyawa Heracles yang hilang → Crit Rate +10% & Crit DMG +20%
  if (source === HERC_HERO) {
    const lost = hercLost(g),
      // REVISI v66: nyawa tinggal 1 (mode mengamuk) → bonus kritikal ekstra
      last = g.herc.lives <= 1;
    if (lost > 0) {
      if (!hit.crit && rnd() < lost * HERC.god.crPer + (last ? HERC.god.lastCr : 0)) {
        hit.damage *= 1 + CRIT.damage;
        hit.crit = true;
      }
      if (hit.crit)
        hit.damage *=
          (1 + CRIT.damage + lost * HERC.god.cdPer + (last ? HERC.god.lastCd : 0)) / (1 + CRIT.damage);
    }
  }
  // kuda-kuda counter menyerap SEMUA serangan hero (termasuk ultimate) → damage 0, lalu dibalikkan 2x.
  if (!o.pure && e.boss === 5 && e.kind === 2 && qinAbsorb(g, e, hit.damage)) return;
  if (reaction) {
    e.reactionCd = COMBAT.reactionCd;
    e.aura = -1;
    e.auraT = 0;
    const lab = REACTION_LABEL[reaction] ?? { text: "REAKSI", c: element };
    g.reactions.push({ text: lab.text, c: lab.c, t: 1.5 });
    const RX = RUKKHA.react;
    if (g.reactions.length > 3) g.reactions.shift();
    if (reaction === "superconduct") {
      for (const other of g.enemies)
        if (!other.dead && d2(e.x, e.z, other.x, other.z) <= 36) {
          other.shredT = COMBAT.shredDur;
          if (other !== e) damage(g, other, base * 0.35, { c: 3, source, reaction: false });
        }
      addFx(g, FX.RING, e.x, 0.1, e.z, 0.6, 6, 0, 0);
      bolt(g, e.x, 0.4, e.z, e.x + 3, 0.4, e.z + 3, 3);
    } else if (reaction === "shatter") {
      hit.damage *= COMBAT.shatter;
      hit.crit = true;
      e.shield = 0;
      if (e.kind !== 2) {
        const dx = e.x - g.p.x,
          dz = e.z - g.p.z,
          len = Math.hypot(dx, dz) || 1;
        const pos = constrainTerrain(g.wave, e.x + (dx / len) * 3, e.z + (dz / len) * 3);
        e.x = pos.x;
        e.z = pos.z;
      }
      addFx(g, FX.ERUPTION, e.x, 0, e.z, 0.6, 4, 0, 2);
      puff(g, 1, e.x, 1, e.z, 18, 6);
    } else if (reaction === "bloom") {
      // DENDRO BLOOM: benih cahaya mekar di tubuh musuh lalu meledak — damage area ke musuh di sekitarnya
      hit.damage *= 1.25 * (couple ? FIRMAN.couple.bloomMul : 1);
      if (couple) hit.crit = true;
      const B = RUKKHA.bloom,
        mul = g.rukkha.akasha ? 1 + RUKKHA.q.resonance : 1;
      for (const other of g.enemies)
        if (
          other !== e &&
          !other.dead &&
          d2(e.x, e.z, other.x, other.z) <= (B.r + other.r) * (B.r + other.r)
        )
          damage(g, other, base * B.mul * mul, {
            c: 9,
            source: RUKKHA_HERO,
            reaction: false,
            crit: couple,
          });
      g.rukkha.bursts.push({ x: e.x, z: e.z, t: 0, k: 5, r: B.r });
      puff(g, 9, e.x, e.r + 0.5, e.z, 22, 7);
    } else if (reaction === "spread") {
      // SPREAD: percikan zamrud-listrik menyebar di tubuh musuh — damage hit ini melonjak
      hit.damage *= RX.spread;
      g.rukkha.bursts.push({ x: e.x, z: e.z, t: 0, k: 6, r: 2.4 + e.r });
      bolt(g, e.x - 1.2, e.r + 0.6, e.z, e.x + 1.2, e.r + 0.2, e.z + 0.6, 3);
      puff(g, 9, e.x, e.r + 0.4, e.z, 16, 6);
      puff(g, 3, e.x, e.r + 0.4, e.z, 10, 6);
    } else if (reaction === "melt" || reaction === "vaporize" || reaction === "burning") {
      // REAKSI PYRO (Xbalaque): MELT es mencair, VAPORIZE uap mendidih, BURNING api menjalar
      const XR = XBAL.react;
      if (reaction === "melt") {
        hit.damage *= XR.melt;
        puff(g, 0, e.x, e.r + 0.4, e.z, 18, 7);
      } else if (reaction === "vaporize") {
        hit.damage *= XR.vaporize;
        puff(g, 6, e.x, e.r + 0.6, e.z, 26, 6);
        g.firman.splashes.push({ x: e.x, z: e.z, t: 0, r: 2.8, k: 2 });
      } else {
        hit.damage *= XR.burning;
        for (const other of g.enemies)
          if (!other.dead && d2(e.x, e.z, other.x, other.z) <= 25) {
            other.burnT = Math.max(other.burnT ?? 0, XR.burnDur);
            other.burnTick ??= 0;
          }
      }
      g.xbal.booms.push({ x: e.x, z: e.z, t: 0, r: 2.2 + e.r, k: 0 });
      puff(g, 11, e.x, e.r + 0.4, e.z, 20, 8);
    } else if (reaction === "lunarBloom") {
      // LUNAR BLOOM (Firman × Rukkhadevata): teratai bulan dari air & cahaya daun mekar, semua ledakannya kritikal
      hit.damage *= RX.lunarBloom * (couple ? FIRMAN.couple.bloomMul : 1);
      hit.crit = true;
      for (const other of g.enemies)
        if (
          other !== e &&
          !other.dead &&
          d2(e.x, e.z, other.x, other.z) <= (RX.lunarBloomR + other.r) ** 2
        )
          damage(g, other, base * RX.lunarBloomAoe, {
            c: 10,
            source: RUKKHA_HERO,
            reaction: false,
            crit: true,
          });
      g.rukkha.bursts.push({ x: e.x, z: e.z, t: 0, k: 7, r: RX.lunarBloomR });
      puff(g, 10, e.x, e.r + 0.5, e.z, 22, 8);
      puff(g, 9, e.x, e.r + 0.5, e.z, 16, 6);
    } else if (reaction === "burgeon") {
      hit.damage *= RX.burgeon;
      for (const other of g.enemies)
        if (
          other !== e &&
          !other.dead &&
          d2(e.x, e.z, other.x, other.z) <= (RX.burgeonR + other.r) ** 2
        )
          damage(g, other, base * 0.6, { c: 4, source: RUKKHA_HERO, reaction: false });
      g.rukkha.bursts.push({ x: e.x, z: e.z, t: 0, k: 8, r: RX.burgeonR });
      puff(g, 4, e.x, e.r, e.z, 24, 9);
    } else if (reaction === "stellarSwirl") {
      // STELLAR SWIRL: pusaran bintang menyedot musuh di sekitar & menyebarkan aura Dendro ke mereka
      hit.damage *= 1.2;
      for (const other of g.enemies) {
        if (
          other === e ||
          other.dead ||
          d2(e.x, e.z, other.x, other.z) > (RX.stellarR + other.r) ** 2
        )
          continue;
        if (other.kind !== 2) {
          const dx = e.x - other.x,
            dz = e.z - other.z,
            l = Math.hypot(dx, dz) || 1,
            k = Math.min(RX.stellarPull, l * 0.6);
          const q = constrainTerrain(g.wave, other.x + (dx / l) * k, other.z + (dz / l) * k);
          other.x = q.x;
          other.z = q.z;
        }
        damage(g, other, base * RX.stellarAoe, { c: 5, source: RUKKHA_HERO, reaction: false });
        if (!other.dead && other.reactionCd <= 0) {
          other.aura = RUKKHA_HERO;
          other.auraT = COMBAT.aura;
        }
      }
      g.rukkha.bursts.push({ x: e.x, z: e.z, t: 0, k: 9, r: RX.stellarR });
      puff(g, 5, e.x, e.r, e.z, 20, 8);
      puff(g, 9, e.x, e.r, e.z, 14, 6);
    } else if (reaction === "lunarCrystal") {
      // LUNAR CRYSTALLIZE: kristal bulan-zamrud memadat jadi shield untuk seluruh tim
      hit.damage *= RX.crystal;
      aliShield(g, RX.crystalShield, RX.crystalDur);
      g.rukkha.bursts.push({ x: e.x, z: e.z, t: 0, k: 10, r: 2.6 + e.r });
      puff(g, 7, e.x, e.r, e.z, 18, 6);
      puff(g, 9, g.p.x, 1, g.p.z, 12, 4);
    } else if (reaction === "frozen") {
      hit.damage *= 1.3;
      if (e.kind === 2) e.slowT = Math.max(e.slowT, 3);
      else e.freezeT = Math.max(e.freezeT, 2.5);
      addFx(g, FX.ICESHATTER, e.x, 0, e.z, 0.7, 1.4 + e.r * 0.5, rnd() * TAU, 0);
      puff(g, 0, e.x, e.r, e.z, 16, 6);
    } else if (reaction === "electroCharged") {
      hit.damage *= 1.2;
      const near = g.enemies
        .filter((o2) => o2 !== e && !o2.dead && d2(e.x, e.z, o2.x, o2.z) <= 49)
        .sort((a, b) => d2(e.x, e.z, a.x, a.z) - d2(e.x, e.z, b.x, b.z))
        .slice(0, 3);
      for (const o2 of near) {
        bolt(g, e.x, e.r, e.z, o2.x, o2.r, o2.z, 3);
        damage(g, o2, base * 0.45, { c: 3, source: 3, reaction: false });
      }
      puff(g, 10, e.x, e.r, e.z, 12, 6);
    } else if (reaction === "hydroSwirl" || reaction === "torrent") {
      // HYDRO SWIRL (Air × Angin) menyebar aura Air · TORRENT (Air × Holy/Obsidian) arus deras menghantam
      hit.damage *= reaction === "torrent" ? 1.4 : 1.15;
      for (const o2 of g.enemies) {
        if (o2 === e || o2.dead || d2(e.x, e.z, o2.x, o2.z) > 36) continue;
        damage(g, o2, base * 0.4, { c: 10, source: FIRMAN_HERO, reaction: false });
        if (reaction === "hydroSwirl" && !o2.dead && o2.reactionCd <= 0) {
          o2.aura = FIRMAN_HERO;
          o2.auraT = COMBAT.aura;
        }
      }
      g.firman.splashes.push({ x: e.x, z: e.z, t: 0, r: 4.5, k: 1 });
      puff(g, 10, e.x, e.r, e.z, 22, 8);
    } else {
      hit.damage *= COMBAT.resonance;
      if (e.shredT > 0)
        e.shredT = Math.min(COMBAT.shredDur + COMBAT.extend, e.shredT + COMBAT.extend);
      if (e.vulnT > 0) e.vulnT = Math.min(GIL_R.bind + COMBAT.extend, e.vulnT + COMBAT.extend);
      if (e.slowT > 0) e.slowT = Math.min(10, e.slowT + COMBAT.extend);
      addFx(g, FX.GATE, e.x, e.r + 1, e.z, 0.6, 1, 0, 1);
    }
    // Jerat Akar Kusuma (Rukkhadevata T): Penetrasi Reaksi tim +20%
    if (g.rukkha.bindBuff > 0) hit.damage *= 1 + RUKKHA.t.buff;
    sfx(g, reaction === "lunarBloom" ? "lunar_bloom" : "reaction");
  } else if (!neutral && source !== ALI_HERO && o.reaction !== false && e.reactionCd <= 0) {
    e.aura = element;
    e.auraT = COMBAT.aura;
  }
  const kingDefDown =
    e.boss === KING_BOSS && (g.king?.exhaust ?? 0) > 0 ? 1 / (1 - KING.enuma.defDown) : 1;
  const armorDown =
    ((e.armorT ?? 0) > 0 ? 1 + GHOST.skills[2].defDown : 1) *
    ((e.defDownT ?? 0) > 0 ? 1 / (1 - FIRMAN.r.wbDef) : 1) *
    ((e.shDefT ?? 0) > 0 ? 1 / (1 - SH.thread.defDown) : 1);
  // Tortoise Ripple melemahkan serangan pemain (−30%); Weakness Window memberi bonus damage.
  const qinWeak = (g.qin?.weakT ?? 0) > 0 ? QIN.ripple.weakMul : 1;
  const qinRecoil = qinDamageMul(g, e); // Weakness Window (+25% saat Qin kelelahan)
  let d = o.pure
    ? hit.damage
    : divinePunishment(hit.damage, e.vulnT > 0) *
    (e.shredT > 0 ? 1 / (1 - COMBAT.shred) : 1) *
    (e.staggerT > 0 ? 1.25 : 1) *
    kingDefDown *
    armorDown *
    qinWeak *
    qinRecoil *
    (e.boss === 6 && e.kind === 2 && e.phase === 3 && e.vulnT > 0
      ? 1 / (1 - CYRUS.tired.defDown)
      : 1);
  if (g.practice && e.boss === ENKIDU_BOSS && !o.pure) d = enkiduDefend(g, e, d, source, o.c);
  let shown = d;
  if (!o.pure && shieldActive(e.shield, e.bindT > 0)) {
    const before = e.shield;
    const absorbed = shieldDamage(d, o.c ?? 6, e.shieldEl);
    e.shield = Math.max(0, before - absorbed);
    d = Math.max(0, absorbed - before);
    shown = Math.min(before, absorbed);
    if (before > 0 && e.shield === 0) {
      // perisai Qin tetap elemen Electro (mekanik sama), tapi tampil EMAS — tidak ada ungu di Qin
      const shCol = e.kind === 2 && e.boss === 5 ? 1 : e.shieldEl;
      addFx(g, FX.RING, e.x, 0.1, e.z, 0.6, e.r * 2.4, 0, shCol);
      addFx(g, FX.DOME, e.x, 0, e.z, 0.45, e.r * 1.8, 0, shCol);
      puff(g, shCol, e.x, e.r, e.z, 22, 8);
      sfx(g, "ice_hit");
    }
  }
  // ARENA LATIHAN: semua damage ke Enkidu dicatat; mode SAMSAK → HP Enkidu tidak berkurang
  if (g.practice && e.boss === ENKIDU_BOSS) {
    practiceLog(g, shown, hit.crit, source);
    if (g.practice.mode === "dummy") d = 0;
  }
  let ls = asc.lifeSteal + (o.ls ?? 0);
  if (o.cap) ls += capitanoLifeSteal(e.slowT > 0 || e.freezeT > 0);
  e.hp -= d;
  if (
    d > 0 &&
    e.kind === 2 &&
    e.staggerT <= 0 &&
    e.staggerRecovery <= 0 &&
    !(e.boss === KING_BOSS && (g.king?.enuma || (g.king?.exhaust ?? 0) > 0)) &&
    !(e.boss === ENKIDU_BOSS && (g.practice?.enk.sk?.k === 12 || g.practice?.enk.sk?.k === 6))
  ) {
    e.stagger = Math.max(0, e.stagger - d * (base >= 400 ? 1.5 : 0.65));
    if (e.stagger <= 0 && e.hp > 0) {
      e.staggerT = COMBAT.staggerDur;
      e.wind = 0;
      g.tele = g.tele.filter((t) => t.owner !== e.id);
      if (g.bossNuke?.boss === e.boss) g.bossNuke = null;
      if (e.boss === ENKIDU_BOSS && g.practice) {
        g.practice.enk.sk = null;
        g.practice.enk.form = 0;
        e.y = 0;
        e.shield = e.maxShield = 0;
      }
      g.banner = { text: "STAGGER BREAK", t: 1.2 };
      sfx(g, "break");
    }
  }
  if (d > 0 && base >= 400 && hit.crit && g.impactCd <= 0) {
    g.hitstop = COMBAT.hitstop;
    g.impactCd = 0.4;
    sfx(g, "impact");
  }
  e.hitT = 0.15;
  if (o.slow) e.slowT = Math.max(e.slowT, o.slow);
  if (o.freeze) {
    if (e.kind === 2) e.slowT = Math.max(e.slowT, o.freeze);
    else e.freezeT = Math.max(e.freezeT, o.freeze);
  }
  heal(g, d * ls);
  // Segel Irminsul: hero lain memukul musuh bertanda → Chain Reaction ke semua musuh yang terhubung rantai
  if (
    source !== RUKKHA_HERO &&
    g.rukkha.link &&
    g.rukkha.link.cd <= 0 &&
    g.rukkha.link.ids.includes(e.id)
  )
    rukkhaChain(g, e);
  g.nums.push({
    id: g.nextId++,
    x: e.x + (rnd() - 0.5) * 0.9,
    y: e.y + e.r * 2 + 0.3 + rnd() * 0.4,
    z: e.z + (rnd() - 0.5) * 0.9,
    v: Math.round(shown),
    c:
      o.source === GHOST_HERO
        ? 8
        : o.source === ALI_HERO
          ? 7
          : o.source === RUKKHA_HERO
            ? 9
            : o.source === HERC_HERO
              ? 12
              : (o.c ?? 6),
    t: 0,
    big: shown >= 250 || hit.crit,
    crit: hit.crit,
  });
  if (g.nums.length > 40) g.nums.shift();
  puff(g, o.c ?? 0, e.x, e.y + e.r, e.z, 5, 5);
  if (e.elite === 3 && d > 0) hurt(g, Math.min(g.maxHp * 0.02, d * 0.04), false);
  if (e.kind === 2 && e.boss === KING_BOSS && e.hp <= 0 && e.lives > 1) {
    // Gilgamesh punya 3 bar nyawa: tiap bar habis, bar berikutnya terisi penuh
    e.lives--;
    e.hp = e.maxHp;
    lockBoss(g, e, 2.2);
    e.spawnT = 1;
    e.stagger = e.maxStagger;
    e.staggerT = 0;
    e.staggerRecovery = 2;
    e.atkCd = 1.6;
    e.wind = 0;
    kingCancel(g);
    kingLine(g, e.lives);
    g.banner = { text: `GILGAMESH — BAR NYAWA ${KING.lives - e.lives + 1}/${KING.lives}`, t: 2.4 };
    addFx(g, FX.DOME, e.x, 0, e.z, 1, 6, 0, 1);
    addFx(g, FX.RING, e.x, 0.1, e.z, 1, 9, 0, 1);
    puff(g, 1, e.x, 2, e.z, 70, 12);
    g.shake = 1;
    sfx(g, "boss");
  }
  if (e.kind === 2 && e.boss === 5 && e.hp <= 0 && e.lives > 1) {
    // 3 BAR HP — tiap bar habis = fase berikutnya (bar terisi penuh lagi). Transisi di tempat.
    e.lives--;
    e.hp = e.maxHp;
    e.phase = Math.min(3, e.phase + 1);
    e.stagger = e.maxStagger;
    e.staggerT = 0;
    e.staggerRecovery = 2;
    lockBoss(g, e, QIN.trans.dur + 0.3);
    qinPhaseShift(g, e);
  }
  if (e.kind === 2 && e.boss === 6 && e.hp <= 0 && e.lives > 1) {
    // 3 BAR HP — tiap bar habis = fase berikutnya.
    e.lives--;
    e.hp = e.maxHp;
    if (g.bossNuke?.boss === e.boss) g.bossNuke = null;
    e.phase = Math.min(3, e.phase + 1);
    e.stagger = e.maxStagger;
    e.staggerT = 0;
    e.staggerRecovery = 2;
    cyrusPhaseShift(g, e);
  }
  if (e.kind === 2 && (e.boss === GAJAH_BOSS || e.boss === ODA_BOSS) && e.hp <= 0 && e.lives > 1) {
    // REGION BARU: Gajah Mada & Oda — 3 BAR NYAWA TERPISAH, tiap bar pecah = transisi fase.
    e.lives--;
    e.hp = e.maxHp;
    e.phase = Math.min(3, e.phase + 1);
    e.stagger = e.maxStagger;
    e.staggerT = 0;
    e.staggerRecovery = 2;
    regionPhaseShift(g, e);
  }
  if (e.kind === 2 && e.boss === ENKIDU_BOSS && e.hp <= 0 && e.lives > 1) {
    // ARENA LATIHAN: Enkidu punya beberapa bar nyawa — tiap bar pecah, ia makin agresif
    e.lives--;
    e.hp = e.maxHp;
    e.phase = Math.min(3, e.phase + 1);
    lockBoss(g, e, 1.6);
    e.stagger = e.maxStagger;
    e.staggerT = 0;
    e.staggerRecovery = 2;
    g.tele = g.tele.filter((t) => t.owner !== e.id);
    if (g.practice) {
      g.practice.enk.sk = null;
      g.practice.enk.form = 0;
      g.practice.enk.cd = 1.2;
      e.y = 0;
    }
    g.banner = {
      text: `ENKIDU — BAR NYAWA ${e.maxLives - e.lives + 1}/${e.maxLives} · AMARAH TANAH LIAT`,
      t: 2.4,
    };
    addFx(g, FX.DOME, e.x, 0, e.z, 1, 6, 0, 9);
    addFx(g, FX.RING, e.x, 0.1, e.z, 1, 10, 0, 9);
    puff(g, 9, e.x, 2, e.z, 60, 12);
    g.shake = 1;
    sfx(g, "boss");
  }
  if (
    e.kind === 2 &&
    e.boss >= 3 &&
    e.boss !== KING_BOSS &&
    e.boss !== ENKIDU_BOSS &&
    e.boss !== 5 &&
    e.boss !== 6 &&
    e.boss !== GAJAH_BOSS &&
    e.boss !== ODA_BOSS &&
    e.phase === 1 &&
    e.hp <= 0 &&
    e.lives === 2
  ) {
    e.lives = 1;
    e.hp = e.maxHp;
    lockBoss(g, e, 2.0);
    e.phase = 2;
    e.spawnT = 1.2;
    e.stagger = e.maxStagger;
    e.staggerT = 0;
    e.staggerRecovery = 2;
    g.tele = g.tele.filter((t) => t.owner !== e.id);
    if (g.bossNuke?.boss === e.boss) g.bossNuke = null;
    e.atkCd = 1.5;
    e.wind = 0;
    e.speed *= 1.15;
    const def = bossDef(e.boss);
    g.banner = { text: `${def.name} — FASE II`, t: 3 };
    addFx(
      g,
      FX.DOME,
      e.x,
      0,
      e.z,
      1,
      e.r * 3,
      0,
      e.boss === 4 ? 4 : e.boss === 5 ? 1 : e.boss === 6 ? 1 : 0,
    );
    addFx(
      g,
      FX.RING,
      e.x,
      0.1,
      e.z,
      1,
      e.r * 4,
      0,
      e.boss === 5 ? 1 : e.boss === 4 ? 4 : e.boss === 6 ? 1 : 0,
    );
    puff(g, e.boss === 5 ? 1 : e.boss === 4 ? 4 : e.boss === 6 ? 1 : 0, e.x, e.r, e.z, 70, 12);
    g.shake = 1;
    sfx(g, "boss");
  }
  if (e.hp <= 0) kill(g, e);
}
function areaDamage(g: Game, x: number, z: number, r: number, base: number, o: HitOpt = {}) {
  for (const e of g.enemies) {
    if (!e.dead && d2(x, z, e.x, e.z) <= (r + e.r) * (r + e.r)) damage(g, e, base, o);
  }
}
function kill(g: Game, e: Enemy) {
  if (g.practice && e.boss === ENKIDU_BOSS) {
    practiceWin(g, e);
    return;
  }
  e.dead = true;
  if (g.bossNuke?.boss === e.boss) g.bossNuke = null;
  g.kills++;
  sfx(g, "kill");
  puff(
    g,
    e.kind !== 2 ? (ZONE_COLORS[e.zone] ?? 0) : e.boss >= 3 ? wbColour(e.boss) : 4,
    e.x,
    e.r,
    e.z,
    e.kind === 2 ? 80 : 14,
    e.kind === 2 ? 12 : 6,
  );
  if (e.kind !== 2 && e.zone === 1) {
    g.tele.push({
      shape: 0,
      x: e.x,
      z: e.z,
      yaw: 0,
      r: 3.5,
      ang: 0,
      t: 0,
      dur: 1,
      dmg: e.atk * 0.8,
      c: 4,
      v: 2,
    });
  }
  const drops = e.kind === 2 ? (e.boss >= 3 ? 10 : 6) : rnd() < 0.4 ? 1 : 0;
  for (let i = 0; i < drops; i++)
    g.pickups.push({ x: e.x + (rnd() - 0.5) * e.r * 2, z: e.z + (rnd() - 0.5) * e.r * 2, t: 0 });
  if (e.kind === 2 && e.eliteMini) {
    // Musuh elit (mini-boss turun tier): hadiah koin saja, tanpa Ascension
    g.banner = { text: `ELIT ${MINI_BOSSES[e.mini ?? 0]?.name ?? ""} Dikalahkan`, t: 2.2 };
    addFx(g, FX.RING, e.x, 0.1, e.z, 0.8, 6, 0, 4);
  } else if (e.kind === 2) {
    // mini-boss resmi +4 stack, World Boss +1 stack (total per zona tetap 5 seperti dulu)
    g.bossKills += bossStackGain(e.boss >= 3);
    if (e.boss >= 3) g.worldKills++;
    g.maxHp = BASE_HP * ascension(g.bossKills).maxHpMul;
    g.hp = g.maxHp;
    g.banner = {
      text:
        e.boss >= 3
          ? `${bossDef(e.boss).name} Dikalahkan`
          : `Boss Slayer Ascension ×${g.bossKills}`,
      t: 3.5,
    };
    g.shake = 1;
    sfx(g, "ascend");
    addFx(g, FX.RING, g.p.x, 0.1, g.p.z, 1, 8, 0, 1);
    if (e.boss >= 3) addFx(g, FX.DOME, e.x, 0, e.z, 1.2, 14, 0, wbColour(e.boss));
    if (g.wave === FINAL_STAGE && e.boss === 6 && !g.bossTest) {
      // Bukan akhir: gerbang emas menuju Lantai 101 terbuka
      g.banner = { text: `GERBANG EMAS TERBUKA… LANTAI ${SECRET_STAGE}`, t: 4 };
      g.tele = [];
      sfx(g, "gil_gate");
    }
    if (e.boss === KING_BOSS) {
      g.phase = "victory";
      g.banner = { text: KING.text.win, t: 99 };
      g.tele = [];
      g.timed = [];
      g.king = null;
      g.heroLocked[KING_HERO] = false;
      g.unlockHero = KING_HERO;
      sfx(g, "holy_boom");
    }
  }
}
function hurt(g: Game, amt: number, ground: boolean) {
  const p = g.p;
  if (p.iframe > 0 || g.phase !== "playing") return;
  if (g.practice?.clash && g.practice.clash.ph > 0) return; // adu kekuatan: tidak ada damage luar
  if (ground && p.y > 0.8) return;
  const guard = g.enemies.some((enemy) => enemy.kind === 2 && !enemy.dead && !enemy.eliteMini)
    ? 1 - BOSS_BLESSING.reduction
    : 1;
  let dmg = amt * guard;
  // Taunt Ali: Ali KEBAL selama taunt — serangan musuh hanya memicu counter attack pasir, HP tim tidak berkurang
  if (g.tauntOn && g.taunt) {
    aliCounter(g);
    puff(g, 7, p.x, 1, p.z, 6, 4);
    p.iframe = 0.12;
    return;
  }
  // Heracles R: kuda-kuda Eye of the Mind menangkis serangan → counter
  if (hercCatch(g)) return;
  // Heracles: Super Armor Frenzied Rampage & resistansi God Hand terhadap elemen yang pernah membunuhnya
  g.herc.lastZ = hercZone(g);
  if (g.active === HERC_HERO) dmg *= hercTakenMul(g);
  // Kulit batu Ali: selama shield aktif, damage yang masuk dikurangi
  if (g.shield > 0) dmg *= 1 - ALI.e.reduction;
  // Sanctuary of Skandha (Rukkhadevata): selama rantai Segel Irminsul aktif, damage tim −20%
  if (g.rukkha.link) dmg *= 1 - RUKKHA.e.reduction;
  // Shield pasir Ali menyerap damage dulu
  if (g.shield > 0 && dmg > 0) {
    const take = Math.min(g.shield, dmg);
    g.shield -= take;
    dmg -= take;
    puff(g, 7, p.x, p.y + 1, p.z, 6, 4);
    if (g.shield <= 0) {
      g.shield = 0;
      addFx(g, FX.RING, p.x, 0.1, p.z, 0.4, 2.6, 0, 7);
    }
  }
  // HP Gilgamesh setebal Enkidu → damage diskalakan sebanding agar duel seimbang
  const prA = g.practice;
  if (prA?.auto && prA.hp0 > 0) dmg *= (g.maxHp / prA.hp0) * ENKIDU.auto.bal;
  g.hp -= dmg;
  // Super Armor (Frenzied Rampage): tidak tersentak & tidak kehilangan ritme serangan
  const armored = g.active === HERC_HERO && g.herc.rageT > 0;
  p.hurtT = armored ? 0 : 0.3;
  p.iframe = 0.3;
  g.shake = Math.max(g.shake, 0.4);
  sfx(g, "hurt");
  puff(g, 4, p.x, p.y + 1, p.z, 8, 5);
  if (g.hp <= 0) {
    g.hp = 0;
    g.phase = "dead";
    sfx(g, "over");
  }
}
function nearest(g: Game, x: number, z: number, maxR: number): Enemy | null {
  let best: Enemy | null = null;
  let bd = maxR * maxR;
  for (const e of g.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    const d = d2(x, z, e.x, e.z);
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  return best;
}
function aimPoint(g: Game, ahead: number) {
  const p = g.p;
  const t = nearest(g, p.x, p.z, 16);
  if (t) return { x: t.x, z: t.z };
  return { x: p.x + Math.sin(p.yaw) * ahead, z: p.z + Math.cos(p.yaw) * ahead };
}
function faceTarget(g: Game, range: number) {
  const p = g.p;
  const t = nearest(g, p.x, p.z, range);
  if (t) p.yaw = Math.atan2(t.x - p.x, t.z - p.z);
  return t;
}
/** Kunci musuh: BOSS diprioritaskan (jangkauan lebih jauh), kalau tidak ada pilih musuh terdekat. */
function lockTarget(g: Game, range: number): Enemy | null {
  const p = g.p;
  let boss: Enemy | null = null;
  let bd = (range * 1.6) ** 2;
  for (const e of g.enemies) {
    if (e.dead || e.spawnT > 0 || e.kind !== 2) continue;
    const d = d2(p.x, p.z, e.x, e.z);
    if (d < bd) {
      bd = d;
      boss = e;
    }
  }
  const t = boss ?? nearest(g, p.x, p.z, range);
  if (t) p.yaw = Math.atan2(t.x - p.x, t.z - p.z);
  return t;
}
/** Hit every enemy in a cone in front of the player. Returns hit count. */
function meleeArc(g: Game, range: number, half: number, base: number, o: HitOpt) {
  const p = g.p;
  let n = 0;
  for (const e of g.enemies) {
    if (e.dead) continue;
    const d = Math.sqrt(d2(p.x, p.z, e.x, e.z));
    if (d > range + e.r) continue;
    if (d > 1.2 && Math.abs(angDiff(Math.atan2(e.x - p.x, e.z - p.z), p.yaw)) > half) continue;
    damage(g, e, base, o);
    n++;
  }
  return n;
}

/** Anastasya: musuh yang sedang membeku di dalam jangkauan (half=0 → lingkaran penuh). */
function anaFrozen(g: Game, x: number, z: number, r: number, half: number, boss = false) {
  const out: Enemy[] = [];
  for (const e of g.enemies) {
    // boss tidak bisa dibekukan: penutup busur es tetap memecahkan lapisan es pada boss yang sedang diperlambat
    if (e.dead || !(e.freezeT > 0 || (boss && e.kind === 2 && e.slowT > 0))) continue;
    const d = Math.sqrt(d2(x, z, e.x, e.z));
    if (d > r + e.r) continue;
    if (half > 0 && d > 1.2 && Math.abs(angDiff(Math.atan2(e.x - x, e.z - z), g.p.yaw)) > half)
      continue;
    out.push(e);
  }
  return out;
}
/** PECAH KRISTAL: es yang membungkus musuh pecah berhamburan → damage bonus, lalu tetap diperlambat. */
function anaShatter(g: Game, list: Enemy[], base: number, o: HitOpt) {
  let n = 0;
  for (const e of list) {
    if (e.dead) continue;
    e.freezeT = 0;
    e.slowT = Math.max(e.slowT, 2.5);
    damage(g, e, base, { ...o, freeze: 0 });
    addFx(g, FX.ICESHATTER, e.x, 0, e.z, 0.8, 1.6 + e.r * 0.6, rnd() * TAU, 0);
    puff(g, 6, e.x, 1.2, e.z, 16, 9);
    n++;
  }
  if (n) {
    g.hitstop = Math.max(g.hitstop, 0.04);
    g.shake = Math.max(g.shake, 0.3);
    sfx(g, "ice_boom");
  }
}

// attacks
function doAttack(g: Game) {
  const p = g.p;
  const h = g.heroes[g.active];
  if (!h) return;
  if (p.comboT <= 0) p.atkStep = 0;
  const s = p.atkStep;
  const sin = () => Math.sin(p.yaw);
  const cos = () => Math.cos(p.yaw);
  let dur = 0.4;
  if (g.active === 0) {
    if (h.eT > 0) {
      // TOMBAK ES — 6 gerakan indah: tusuk, sapuan, putaran, tebasan naik, hujaman, lalu TERBANG + BUSUR ES RAKSASA ke bawah
      const ls = { slow: 3, ls: ANA_LANCE_LIFESTEAL, c: 0 };
      const st = s % ANA_COMBO.steps;
      p.anaStep = st;
      const tgt = faceTarget(g, st === 5 ? ANA_COMBO.bow.len : 9);
      const dmg = ANA_COMBO.dmg[st as 0 | 1 | 2 | 3 | 4] ?? 150;
      // langkah maju halus ke arah musuh (berhenti di depan musuh)
      const lg = ANA_COMBO.lunge[st as 0 | 1 | 2 | 3 | 4] ?? 0;
      if (lg > 0) {
        const room = tgt
          ? Math.max(0, Math.hypot(tgt.x - p.x, tgt.z - p.z) - tgt.r - 1.8)
          : lg * 0.6;
        const d = Math.min(lg, room),
          T = 0.14;
        if (d > 0.05) g.anaLunge = { vx: (sin() * d) / T, vz: (cos() * d) / T, t: T };
      }
      // musuh yang SUDAH membeku sebelum serangan ini → dipecahkan (Pecah Kristal)
      const frozen = st < 5 ? anaFrozen(g, p.x, p.z, st === 2 ? 5.2 : 7, st === 2 ? 0 : 1.4) : [];
      let n = 0;
      if (st === 0) {
        // 1. tusukan lurus anggun
        n = meleeArc(g, 6.5, 0.5, dmg, ls);
        addFx(g, FX.THRUST, p.x, p.y + 1.2, p.z, 0.26, 6.8, p.yaw, 0, 0);
        puff(g, 0, p.x + sin() * 4, p.y + 1.2, p.z + cos() * 4, 10, 7);
      } else if (st === 1) {
        // 2. sapuan lebar setengah lingkaran
        n = meleeArc(g, 6.6, 1.6, dmg, ls);
        addFx(g, FX.SLASH, p.x, p.y + 1.15, p.z, 0.34, 6.8, p.yaw, 0, 0);
        addFx(g, FX.SLASH, p.x, p.y + 1.0, p.z, 0.3, 5.6, p.yaw + 0.3, 6, 1);
      } else if (st === 2) {
        // 3. putaran tombak di sekeliling tubuh (pusaran kristal)
        n = 0;
        for (const e of g.enemies)
          if (!e.dead && d2(p.x, p.z, e.x, e.z) <= (5.2 + e.r) ** 2) {
            damage(g, e, dmg, ls);
            n++;
          }
        addFx(g, FX.SLASH, p.x, p.y + 1.15, p.z, 0.4, 5.4, p.yaw, 0, 3);
        addFx(g, FX.SLASH, p.x, p.y + 0.9, p.z, 0.4, 5.0, p.yaw + Math.PI, 6, 3);
        addFx(g, FX.RING, p.x, 0.1, p.z, 0.4, 5.2, 0, 0);
        puff(g, 0, p.x, p.y + 1, p.z, 18, 6);
      } else if (st === 3) {
        // 4. tebasan naik — musuh terlempar ke udara oleh duri es
        n = meleeArc(g, 6.4, 1.0, dmg, ls);
        addFx(g, FX.SLASH, p.x, p.y + 1.3, p.z, 0.34, 6.4, p.yaw, 6, 1);
        const fx = p.x + sin() * 3,
          fz = p.z + cos() * 3;
        addFx(g, FX.SPIKES, fx, 0, fz, 0.9, 1.0, rnd() * TAU, 0);
        puff(g, 6, fx, 0.6, fz, 16, 7);
      } else if (st === 4) {
        // 5. melompat & menghujam ke tanah — membekukan musuh (siap dipecahkan oleh penutup)
        n = meleeArc(g, 7, 1.3, dmg, { ...ls, freeze: 1.2 });
        addFx(g, FX.THRUST, p.x, p.y + 1.2, p.z, 0.4, 7.5, p.yaw, 0, 3);
        const fx = p.x + sin() * 3.6,
          fz = p.z + cos() * 3.6;
        sched(g, 0.24, () => {
          addFx(g, FX.RING, fx, 0.1, fz, 0.5, 5.5, 0, 0);
          addFx(g, FX.ICESHATTER, fx, 0, fz, 0.9, 2.4, rnd() * TAU, 0);
          puff(g, 6, fx, 0.4, fz, 26, 8);
          g.shake = Math.max(g.shake, 0.45);
        });
      } else {
        // 6. PENUTUP — Anastasya TERBANG tinggi, BUSUR ES ramping (seukuran tombaknya) muncul di depannya,
        //    tombaknya dipasang jadi anak panah MENGARAH KE BAWAH, dilepas → menghujam → LEDAKAN ES
        const c = ANA_COMBO.bow;
        const t = lockTarget(g, c.len);
        const yaw = p.yaw;
        const dist = t ? Math.min(c.len, Math.hypot(t.x - p.x, t.z - p.z)) : 7;
        const end = t
          ? constrainTerrain(g.wave, t.x, t.z)
          : constrainTerrain(g.wave, p.x + sin() * dist, p.z + cos() * dist);
        const x0 = p.x,
          z0 = p.z,
          by = c.sky + 1.7;
        g.anaSky = c.rise + c.draw + c.fall + 0.45;
        p.iframe = Math.max(p.iframe, g.anaSky);
        // lompatan ke langit: cincin es di pijakan + penanda target di tanah
        addFx(g, FX.RING, x0, 0.1, z0, 0.5, 4.2, 0, 0);
        puff(g, 0, x0, 0.6, z0, 24, 9);
        addFx(g, FX.SIGIL, end.x, 0, end.z, c.rise + c.draw + c.fall + 0.2, c.boomR, 0, 0, 1);
        addFx(g, FX.RING, end.x, 0.1, end.z, c.rise + c.draw + c.fall, c.boomR, 0, 6);
        sfx(g, "ice_e");
        sched(g, c.rise, () => {
          const hd = Math.hypot(end.x - x0, end.z - z0),
            d3 = Math.hypot(hd, by);
          const bow = addFx(
            g,
            FX.ICEBOW,
            x0,
            by,
            z0,
            c.draw + c.fall + 0.45,
            d3,
            Math.atan2(end.x - x0, end.z - z0) || yaw,
            9,
            c.draw,
          );
          bow.x2 = end.x;
          bow.y2 = 0;
          bow.z2 = end.z;
          puff(g, 6, x0, by, z0, 26, 4);
          sfx(g, "ice_big");
        });
        sched(g, c.rise + c.draw, () => {
          // panah-tombak dilepas: jalur cahaya dingin jatuh dari langit
          addFx(g, FX.BEAM, end.x, 0, end.z, 0.35, 1.6, 0, 0);
          g.shake = Math.max(g.shake, 0.3);
          sfx(g, "ice_shot");
        });
        sched(g, c.rise + c.draw + c.fall, () => {
          // LEDAKAN GLETSER: pecahkan yang beku dulu, lalu ledakan & bekukan ulang
          anaShatter(g, anaFrozen(g, end.x, end.z, c.boomR, 0, true), ANA_COMBO.shatter * 1.5, ls);
          areaDamage(g, end.x, end.z, c.arrowR, c.arrow, ls); // hujaman langsung anak panah-tombak
          areaDamage(g, end.x, end.z, c.boomR, c.boom, { ...ls, freeze: c.freeze });
          addFx(g, FX.ICESHATTER, end.x, 0, end.z, 1.5, c.boomR, rnd() * TAU, 0);
          addFx(g, FX.DOME, end.x, 0, end.z, 0.6, c.boomR, 0, 0);
          addFx(g, FX.RING, end.x, 0.1, end.z, 0.7, c.boomR + 2.5, 0, 0);
          addFx(g, FX.RING, end.x, 0.1, end.z, 0.5, c.boomR * 0.6, 0, 6);
          addFx(g, FX.ERUPTION, end.x, 0, end.z, 0.8, c.boomR * 0.8, 0, 0);
          puff(g, 0, end.x, 1, end.z, 60, 14);
          puff(g, 6, end.x, 1.5, end.z, 36, 10);
          g.shake = Math.max(g.shake, 0.85);
          g.hitstop = Math.max(g.hitstop, 0.06);
          sfx(g, "ice_boom");
          // retakan es menjalar ke 6 arah, duri es meletus berurutan
          const a0 = rnd() * TAU;
          for (let k = 0; k < c.cracks; k++) {
            const a = a0 + (k / c.cracks) * TAU;
            for (let s2 = 1; s2 <= 3; s2++) {
              sched(g, 0.08 * s2, () => {
                const r = c.boomR * 0.55 + (c.crackLen / 3) * s2;
                const q = constrainTerrain(
                  g.wave,
                  end.x + Math.sin(a) * r,
                  end.z + Math.cos(a) * r,
                );
                areaDamage(g, q.x, q.z, 2.2, c.crack, { ...ls, slow: 3 });
                addFx(g, FX.SPIKES, q.x, 0, q.z, 0.8, 0.9 + s2 * 0.15, a, 0);
                if (s2 === 3) puff(g, 6, q.x, 0.5, q.z, 8, 6);
              });
            }
          }
        });
      }
      if (st < 5) {
        if (frozen.length) sched(g, 0.06, () => anaShatter(g, frozen, ANA_COMBO.shatter, ls));
        puff(g, 0, p.x + sin() * 4, p.y + 1.2, p.z + cos() * 4, st === 4 ? 24 : 10, 7);
        sfx(g, n > 0 ? "ice_hit" : "ice_shot");
      }
      dur = ANA_COMBO.dur[st as 0 | 1 | 2 | 3 | 4 | 5] ?? 0.4;
      p.atkT = p.atkDur = dur;
      p.comboT = dur + 0.8;
      p.atkStep = (st + 1) % ANA_COMBO.steps;
      return;
    } else {
      faceTarget(g, 24);
      const buff = h.qT > 0;
      const shoot = (a: number) =>
        g.proj.push({
          kind: buff ? 1 : 0,
          x: p.x + Math.sin(a) * 0.9,
          y: p.y + 1.25,
          z: p.z + Math.cos(a) * 0.9,
          vx: Math.sin(a) * (buff ? 42 : 34),
          vz: Math.cos(a) * (buff ? 42 : 34),
          life: 1.1,
          dmg: buff ? 78 : 24,
          pierce: buff,
          r: buff ? 1.4 : 0.5,
          hit: [],
          home: null,
        });
      if (s % 4 === 3 && !buff) {
        shoot(p.yaw - 0.2);
        shoot(p.yaw);
        shoot(p.yaw + 0.2);
      } else shoot(p.yaw);
      sfx(g, buff ? "ice_big" : "ice_shot");
      dur = buff ? 0.26 : s % 4 === 3 ? 0.5 : 0.34;
    }
  } else if (g.active === 1) {
    const t = faceTarget(g, RIN_E.range);
    if (g.orbsT > 0) {
      const length = RIN_E.range;
      const x = p.x + sin() * length,
        z = p.z + cos() * length;
      const f = addFx(
        g,
        FX.LASER,
        p.x + sin() * 0.7,
        p.y + 1.4,
        p.z + cos() * 0.7,
        0.3,
        s === 3 ? 0.4 : 0.26,
        p.yaw,
        1,
      );
      f.x2 = x;
      f.y2 = p.y + 1.4;
      f.z2 = z;
      for (const e of g.enemies) {
        const dx = e.x - p.x,
          dz = e.z - p.z;
        const along = dx * sin() + dz * cos();
        const across = Math.abs(dx * cos() - dz * sin());
        if (along >= 0 && along <= length && across <= RIN_E.width + e.r)
          damage(g, e, s === 3 ? RIN_E.laserFinish : RIN_E.laser, { c: 1 });
      }
      puff(g, 1, p.x + sin(), p.y + 1.4, p.z + cos(), 8, 3);
      sfx(g, "holy_shot");
      dur = s === 3 ? 0.42 : 0.3;
    } else {
      g.proj.push({
        kind: 2,
        x: p.x + sin() * 0.8,
        y: p.y + 1.4,
        z: p.z + cos() * 0.8,
        vx: sin() * 20,
        vz: cos() * 20,
        life: 2,
        dmg: s === 3 ? 40 : 24,
        pierce: false,
        r: 0.6,
        hit: [],
        home: t,
      });
      sfx(g, "holy_shot");
      dur = 0.4;
    }
  } else if (g.active === 2) {
    faceTarget(g, 8);
    const fly = h.eT > 0;
    if (fly) {
      // aerial combo: downward slash, reverse cut, cross cut, spinning plunge
      const dmg = CAP_E.air[s] ?? 215;
      if (s === 3) {
        areaDamage(g, p.x, p.z, 7.5, dmg, { slow: 3, cap: true, c: 2 });
        addFx(g, FX.RING, p.x, 0.1, p.z, 0.5, 8.5, 0, 2);
        addFx(g, FX.DOME, p.x, 0, p.z, 0.45, 7.5, 0, 2);
        addFx(g, FX.SLASH, p.x, 0.6, p.z, 0.4, 7.5, p.yaw, 2, 3);
        puff(g, 2, p.x, 0.4, p.z, 36, 10);
        g.shake = Math.max(g.shake, 0.7);
        sfx(g, "obs_boom");
        dur = 0.7;
      } else {
        meleeArc(g, s === 2 ? 7.5 : 6.5, s === 0 ? 1.0 : 1.5, dmg, { slow: 3, cap: true, c: 2 });
        addFx(g, FX.SLASH, p.x, 0.9, p.z, 0.3, s === 2 ? 7.5 : 6.5, p.yaw, 2, s === 1 ? 1 : 0);
        if (s === 2) addFx(g, FX.SLASH, p.x, 1.3, p.z, 0.34, 7.5, p.yaw, 6, 1);
        puff(g, 2, p.x + sin() * 3.5, 0.9, p.z + cos() * 3.5, 12, 7);
        g.shake = Math.max(g.shake, 0.25);
        sfx(g, "obs_slash");
        dur = 0.44;
      }
    } else {
      const fin = s === 3;
      meleeArc(g, fin ? 5 : 4.4, 1.3, [44, 48, 56, 96][s] ?? 44, { slow: 2.5, cap: true, c: 2 });
      addFx(g, FX.SLASH, p.x, 1, p.z, 0.3, fin ? 5 : 4.4, p.yaw, 2, s % 2);
      if (fin) g.shake = Math.max(g.shake, 0.3);
      sfx(g, "obs_slash");
      dur = fin ? 0.62 : 0.46;
    }
    p.x += sin() * 0.5;
    p.z += cos() * 0.5;
  } else if (g.active === 4) {
    dur = g.gilEaKey ? gilEaAttack(g, s % GIL_EA.steps) : gilAttack(g, s % GIL_ATK.steps);
  } else if (g.active === 5) {
    arthurAttack(g);
    dur = s === 3 ? 0.42 : 0.28;
  } else if (g.active === GHOST_HERO) {
    dur = ghostAttack(g, s);
  } else if (g.active === ALI_HERO) {
    dur = aliAttack(g, s);
  } else if (g.active === RUKKHA_HERO) {
    dur = rukkhaAttack(g, s);
  } else if (g.active === FIRMAN_HERO) {
    dur = g.firman.shadow?.on ? shadowAttack(g, s) : firmanAttack(g, s);
  } else if (g.active === XBAL_HERO) {
    dur = xbalAttack(g, s);
  } else if (g.active === HERC_HERO) {
    dur = hercAttack(g, s);
  } else {
    // chain lightning
    let from = { x: p.x + sin() * 0.6, y: p.y + 1.4, z: p.z + cos() * 0.6 };
    let t = faceTarget(g, 17);
    if (!t) bolt(g, from.x, from.y, from.z, p.x + sin() * 9, 1, p.z + cos() * 9, 3);
    const seen: Enemy[] = [];
    let dmg = s === 3 ? 46 : 32;
    while (t && seen.length < 4) {
      bolt(g, from.x, from.y, from.z, t.x, t.r, t.z, 3);
      damage(g, t, dmg, { c: 3 });
      seen.push(t);
      from = { x: t.x, y: t.r, z: t.z };
      dmg *= 0.8;
      let next: Enemy | null = null;
      let bd = 49;
      for (const e of g.enemies) {
        if (e.dead || e.spawnT > 0 || seen.includes(e)) continue;
        const d = d2(from.x, from.z, e.x, e.z);
        if (d < bd) {
          bd = d;
          next = e;
        }
      }
      t = next;
    }
    sfx(g, "elec_shot");
    dur = 0.46;
  }
  // Akasha Blessing: +25% kecepatan serang untuk hero aktif
  dur /= akashaSpeed(g);
  p.atkT = p.atkDur = dur;
  p.comboT = dur + 0.8;
  p.atkStep =
    (s + 1) %
    (g.active === 4
      ? g.gilEaKey
        ? GIL_EA.steps
        : GIL_ATK.steps
      : g.active === FIRMAN_HERO && !!g.firman.shadow?.on
        ? g.firman.shadow.odT > 0
          ? 10
          : 8
        : g.active === FIRMAN_HERO && g.firman.swordT > 0
        ? FIRMAN.sword.steps
        : g.active === XBAL_HERO && g.xbal.auraT > 0
          ? 7
          : g.active === HERC_HERO
            ? g.herc.rageT > 0
              ? 6
              : HERC.atk.dmg.length
            : 4);
}

function doSkill(g: Game) {
  const p = g.p;
  const h = g.heroes[g.active];
  if (!h) return;
  const def = HEROES[g.active];
  if (!def) return;
  h.eCd = def.eCd;
  p.castT = 0.4;
  p.atkStep = 0;
  if (g.active === 0) {
    h.eT = ANA_E.dur;
    // blizzard: every enemy in the arena freezes at once (a boss is only slowed)
    for (const e of g.enemies) {
      if (e.dead) continue;
      if (e.kind === 2) e.slowT = Math.max(e.slowT, ANA_E.freezeAll);
      else e.freezeT = Math.max(e.freezeT, ANA_E.freezeAll);
      puff(g, 0, e.x, e.r, e.z, 8, 4);
    }
    addFx(g, FX.RING, p.x, 0.1, p.z, 0.6, 5, 0, 0);
    addFx(g, FX.RING, p.x, 0.1, p.z, 1, ARENA_R, 0, 6);
    addFx(g, FX.DOME, p.x, 0, p.z, 0.8, 16, 0, 0);
    addFx(g, FX.SIGIL, p.x, 0, p.z, ANA_E.dur, ANA_E.auraR, 0, 0, 1);
    puff(g, 0, p.x, 1, p.z, 60, 10);
    g.shake = Math.max(g.shake, 0.4);
    sfx(g, "ice_e");
    sfx(g, "ice_boom");
  } else if (g.active === 1) {
    g.orbsT = RIN_E.dur;
    h.eT = RIN_E.dur;
    g.orbTick = 0;
    addFx(g, FX.RING, p.x, 0.1, p.z, 0.6, 4, 0, 1);
    addFx(g, FX.DOME, p.x, 0, p.z, 0.6, 5, 0, 1);
    addFx(g, FX.BEAM, p.x, 0, p.z, 0.6, 1.2, 0, 1);
    addFx(g, FX.SIGIL, p.x, 0, p.z, RIN_E.dur, 3.2, 0, 1, 3);
    puff(g, 1, p.x, 1.2, p.z, 40, 7);
    sfx(g, "holy_e");
    sfx(g, "wind_slash");
  } else if (g.active === 2) {
    h.eT = CAP_E.dur;
    addFx(g, FX.RING, p.x, 0.1, p.z, 0.6, 6, 0, 2);
    addFx(g, FX.DOME, p.x, 0, p.z, 0.5, 6, 0, 2);
    addFx(g, FX.SIGIL, p.x, 0, p.z, CAP_E.dur, 3.6, 0, 2, 2);
    puff(g, 2, p.x, 1, p.z, 50, 9);
    g.shake = Math.max(g.shake, 0.4);
    sfx(g, "obs_boom");
  } else if (g.active === 4 && g.gilEaKey) {
    // setelah Raungan Ea, E menjadi "Ea: Sumbu Badai Dunia"
    gilEaSkE(g, h);
  } else if (g.active === 4) {
    h.eT = GIL_E.dur;
    const f = gilFocus(g);
    // portal Gate of Babylon MENGELILINGI musuh yang dibidik (lingkar radius 18–25,
    // tinggi 7–20), semuanya menghadap ke musuh & terus mengikuti bidikan.
    const cx = f.e ? f.x : p.x,
      cz = f.e ? f.z : p.z;
    const ring = babylonPortals(rnd).map((q) => ({ x: q.x + cx, y: q.y, z: q.z + cz }));
    g.gate = { t: GIL_E.dur, fired: 0, acc: 0, portals: ring, fx: f.x, fz: f.z, fy: f.y };
    sfx(g, "gil_gate");
    sfx(g, "king_portal");
  } else if (g.active === 5) {
    arthurSkill(g);
  } else if (g.active === GHOST_HERO) {
    ghostSkill(g, h);
  } else if (g.active === ALI_HERO) {
    aliSkill(g, h);
  } else if (g.active === RUKKHA_HERO) {
    rukkhaSkill(g, h);
  } else if (g.active === FIRMAN_HERO) {
    firmanChains(g, h);
  } else if (g.active === XBAL_HERO) {
    xbalAura(g, h);
  } else if (g.active === HERC_HERO) {
    hercCharge(g);
  } else {
    const c = aimPoint(g, 7);
    g.vortex = { x: c.x, z: c.z, t: VOID_E.dur, tick: 0 };
    addFx(g, FX.VOIDSING, c.x, 1.8, c.z, VOID_E.dur, VOID_E.r, 0, 3);
    addFx(g, FX.RING, c.x, 0.1, c.z, 0.6, VOID_E.r, 0, 3);
    puff(g, 3, c.x, 1.8, c.z, 30, 8);
    sfx(g, "thunder");
  }
}
function doBurst(g: Game) {
  const p = g.p;
  const h = g.heroes[g.active];
  if (!h) return;
  const def = HEROES[g.active];
  if (!def) return;
  h.qCd = def.qCd;
  p.castT = 0.6;
  // Hero lama (Anastasya, Rinnedottir, Capitano, Pierro): ledakan pembuka elemen saat burst — lebih bertenaga
  if (g.active <= 3) {
    const el = g.active;
    areaDamage(g, p.x, p.z, 6, 160, { c: el, source: el });
    addFx(g, FX.RING, p.x, 0.1, p.z, 0.6, 7, 0, el);
    addFx(g, FX.RING, p.x, 0.1, p.z, 0.45, 4, 0, 6);
    addFx(g, FX.DOME, p.x, 0, p.z, 0.45, 3.4, 0, el);
    puff(g, el, p.x, 1, p.z, 40, 9);
    g.shake = Math.max(g.shake, 0.45);
  }
  if (g.active === 0) {
    if (h.eT > 0) {
      const c = aimPoint(g, 8);
      g.dark = 6.2;
      p.castT = 0.9;
      addFx(g, FX.SIGIL, c.x, 0, c.z, 5.6, 10.5, 0, 0);
      addFx(g, FX.SKYHALO, c.x, 17, c.z, 4, 9, 0, 0);
      addFx(g, FX.BEAM, c.x, 0, c.z, 1.1, 1.4, 0, 0);
      addFx(g, FX.RING, p.x, 0.1, p.z, 0.7, 7, 0, 6);
      puff(g, 0, p.x, p.y + 1.4, p.z, 70, 11);
      puff(g, 6, p.x, p.y + 2.2, p.z, 30, 6);
      g.shake = Math.max(g.shake, 0.35);
      sfx(g, "ice_e");
      // 16 lances rain down in a closing spiral
      for (let i = 0; i < 16; i++) {
        sched(g, 0.6 + i * 0.11, () => {
          const a = i * 2.4 + rnd() * 0.5;
          const r = 7.5 - i * 0.36 + rnd() * 0.8;
          const lx = c.x + Math.cos(a) * r;
          const lz = c.z + Math.sin(a) * r;
          addFx(g, FX.LANCE, lx, 0, lz, 1.2, 1, rnd() * TAU, 0);
          sched(g, 0.4, () => {
            areaDamage(g, lx, lz, 2.5, 68, { slow: 3, ls: ANA_LANCE_LIFESTEAL, c: 0 });
            addFx(g, FX.SPIKES, lx, 0, lz, 1.5, 1, rnd() * TAU, 0);
            addFx(g, FX.RING, lx, 0.1, lz, 0.35, 3, 0, 0);
            puff(g, 0, lx, 0.3, lz, 14, 7);
            g.shake = Math.max(g.shake, 0.2);
            sfx(g, "ice_hit");
          });
        });
      }
      // the giant lance: beam, impact dome and a blooming ice lotus
      sched(g, 2.5, () => addFx(g, FX.BEAM, c.x, 0, c.z, 1.5, 4.5, 0, 0));
      sched(g, 2.7, () => {
        addFx(g, FX.GLANCE, c.x, 0, c.z, 2.6, 1, 0, 0);
        sched(g, 0.55, () => {
          areaDamage(g, c.x, c.z, ANA_Q.radius, ANA_Q.nuke, {
            freeze: 3,
            ls: ANA_LANCE_LIFESTEAL,
            c: 0,
          });
          addFx(g, FX.DOME, c.x, 0, c.z, 0.8, 15, 0, 0);
          addFx(g, FX.ICESHATTER, c.x, 0, c.z, 2.2, ANA_Q.radius * 0.75, rnd() * TAU, 0);
          addFx(g, FX.RING, c.x, 0.1, c.z, 0.9, 12, 0, 0);
          addFx(g, FX.RING, c.x, 0.1, c.z, 0.6, 8, 0, 6);
          sched(g, 0.18, () => addFx(g, FX.RING, c.x, 0.1, c.z, 1, 16, 0, 6));
          sched(g, 0.36, () => addFx(g, FX.RING, c.x, 0.1, c.z, 1.1, 19, 0, 0));
          puff(g, 0, c.x, 0.5, c.z, 120, 16);
          puff(g, 6, c.x, 2.5, c.z, 70, 11);
          g.shake = 1.2;
          sfx(g, "ice_boom");
          g.hailT = 6;
          addFx(g, FX.HAIL, c.x, 0, c.z, 6, 9, 0, 5);
        });
      });
    } else {
      h.qT = 10;
      addFx(g, FX.RING, p.x, 0.1, p.z, 0.6, 5, 0, 0);
      puff(g, 0, p.x, 1.2, p.z, 40, 8);
      sfx(g, "ice_e");
    }
  } else if (g.active === 1) {
    g.peg = {
      x: p.x - Math.sin(p.yaw) * 2,
      y: 5,
      z: p.z - Math.cos(p.yaw) * 2,
      yaw: p.yaw,
      pitch: 0,
      t: PEGASUS.dur,
      ph: 0,
      n: 0,
      pt: 0.5,
      sx: 0,
      sy: 0,
      sz: 0,
      tx: 0,
      tz: 0,
    };
    h.qT = PEGASUS.dur;
    // it arrives in a burst of light
    areaDamage(g, p.x, p.z, PEGASUS.entryR, PEGASUS.entry, { c: 1 });
    addFx(g, FX.RING, p.x, 0.1, p.z, 0.8, PEGASUS.entryR, 0, 1);
    addFx(g, FX.DOME, p.x, 0, p.z, 0.6, PEGASUS.entryR, 0, 1);
    addFx(g, FX.BEAM, p.x, 0, p.z, 0.7, 2, 0, 1);
    puff(g, 1, p.x, 3, p.z, 60, 9);
    g.shake = Math.max(g.shake, 0.5);
    sfx(g, "holy_q");
  } else if (g.active === 2) {
    const centre = aimPoint(g, 9);
    const targets = g.enemies
      .filter((e) => !e.dead && e.spawnT <= 0)
      .sort((a, b) => d2(a.x, a.z, centre.x, centre.z) - d2(b.x, b.z, centre.x, centre.z));
    for (let i = 0; i < CAP_Q.count; i++) {
      const target = targets[i % Math.max(1, targets.length)];
      const spread = (i - (CAP_Q.count - 1) / 2) * 4;
      const x = target?.x ?? centre.x + Math.sin(p.yaw + Math.PI / 2) * spread;
      const z = target?.z ?? centre.z + Math.cos(p.yaw + Math.PI / 2) * spread;
      sched(g, 0.1 + i * 0.24, () => {
        addFx(g, FX.RING, x, 0.1, z, CAP_Q.fall, CAP_Q.impactR, 0, 2);
        addFx(g, FX.MOUNTAIN, x, 0, z, CAP_Q.fall + CAP_Q.stand, CAP_Q.scale, i * 1.7, 2);
        sched(g, CAP_Q.fall, () => {
          areaDamage(g, x, z, CAP_Q.impactR, CAP_Q.fallDmg, { slow: 1.2, cap: true, c: 2 });
          // The monolith remains intact and pulses with cold for three full seconds.
          addFx(g, FX.RING, x, 0.1, z, 0.7, CAP_Q.impactR, 0, 0);
          addFx(g, FX.DOME, x, 0, z, 0.5, CAP_Q.impactR * 0.7, 0, 2);
          puff(g, 0, x, 0.4, z, 40, 10);
          g.shake = Math.max(g.shake, 0.75);
          sfx(g, "obs_boom");
          for (let pulse = 1; pulse < CAP_Q.stand; pulse++)
            sched(g, pulse, () => {
              for (const e of g.enemies)
                if (!e.dead && d2(x, z, e.x, e.z) <= CAP_Q.impactR ** 2)
                  e.slowT = Math.max(e.slowT, 1.2);
              addFx(g, FX.RING, x, 0.1, z, 0.55, CAP_Q.impactR, 0, 0);
            });
        });
        sched(g, CAP_Q.fall + CAP_Q.stand, () => {
          areaDamage(g, x, z, CAP_Q.impactR, CAP_Q.dmg, { freeze: 2.5, cap: true, c: 2 });
          addFx(g, FX.ERUPTION, x, 0, z, 0.8, CAP_Q.impactR, i * 1.7, 2);
          addFx(g, FX.OBSPIKES, x, 0, z, CAP_Q.spikeDur + 0.4, CAP_Q.spikeScale, i * 1.7, 2);
          g.zones.push({ x, z, r: CAP_Q.spikeR, t: CAP_Q.spikeDur, tick: CAP_Q.spikeTick });
          addFx(g, FX.RING, x, 0.1, z, 0.8, CAP_Q.spikeR, 0, 0);
          addFx(g, FX.DOME, x, 0, z, 0.65, CAP_Q.impactR, 0, 2);
          puff(g, 2, x, 2.5, z, 70, 16);
          puff(g, 0, x, 0.5, z, 60, 12);
          g.shake = 1.1;
          sfx(g, "obs_boom");
        });
      });
    }
    sched(g, 0.1 + (CAP_Q.count - 1) * 0.24 + CAP_Q.fall + CAP_Q.stand + 0.2, () => {
      areaDamage(g, centre.x, centre.z, 15, CAP_Q.quake, { slow: 4, cap: true, c: 2 });
      addFx(g, FX.RING, centre.x, 0.1, centre.z, 0.8, 15, 0, 2);
      g.shake = 0.9;
      sfx(g, "ice_boom");
    });
  } else if (g.active === 4) {
    g.gilEaKey = false; // kunci Ea (dari Raungan Ea) terpakai oleh Enuma Elish
    g.gilEaEnergy = 0; // energi Ea terkuras habis — harus Raungan & mengisi lagi
    h.qT = GIL_Q.rise + GIL_Q.spin + GIL_Q.strike + GIL_Q.hold + GIL_Q.descend;
    p.castT = h.qT;
    g.ea = { t: 0, x: p.x, z: p.z, boom: false };
    g.gilEaSk = null;
    g.slowmo = GIL_Q.slow;
    sfx(g, "gil_gate");
  } else if (g.active === 5) {
    arthurBurst(g);
  } else if (g.active === GHOST_HERO) {
    ghostBurst(g, h);
  } else if (g.active === ALI_HERO) {
    aliBurst(g, h);
  } else if (g.active === RUKKHA_HERO) {
    rukkhaBurst(g, h);
  } else if (g.active === FIRMAN_HERO) {
    firmanJet(g, h);
  } else if (g.active === XBAL_HERO) {
    xbalMeteor(g, h);
  } else if (g.active === HERC_HERO) {
    hercNine(g);
  } else {
    // Pilar Mata Fatui: 5 pilar beruntun (4 besar + 1 super raksasa)
    const Q = PIERRO_Q,
      total = (Q.count - 1) * Q.gap + Q.warnLast + Q.fall + 0.6;
    g.domain = { t: total, n: 0, next: 0.15 };
    addFx(g, FX.DOMAIN, 0, 0, 0, total + 0.4, ARENA_R, 0, 3);
    g.banner = { text: "Pilar Mata Fatui", t: 1.2 };
    sfx(g, "elec_shot");
  }
}

// Gilgamesh
/** serangan biasa 5 gerakan. Tiap gerakan SATU portal emas terbuka di posisi berbeda
 *  (belakang bahu, samping, atas kepala, bawah depan, samping kiri), Gilgamesh sendiri MENCABUT & MEMEGANG senjatanya:
 *  0 pedang — tebasan mendatar lebar, 1 tombak — tusukan jauh menembus, 2 kapak — melompat lalu menghujam dari atas,
 *  3 keris — tebasan naik dari bawah ke atas (mengangkat musuh sebentar), 4 busur emas — laser emas tipis + knockback. */
function gilAttack(g: Game, s: number): number {
  const p = g.p,
    A = GIL_ATK;
  const dur = A.dur[s] ?? 0.5,
    at = dur * (A.hit[s] ?? 0.5),
    base = A.combo[s] ?? 500,
    reach = A.reach[s] ?? 5;
  const tgt = faceTarget(g, s === 4 ? reach : reach + 4);
  const yaw = p.yaw,
    fx = Math.sin(yaw),
    fz = Math.cos(yaw),
    rx = -Math.cos(yaw),
    rz = Math.sin(yaw);
  const hit: HitOpt = { c: 1, source: 4 };
  // portal tempat senjata dicabut — posisinya beda tiap gerakan
  const gate: [number, number, number, number][] = [
    [-fx * 0.6 + rx * 0.9, 2.6, -fz * 0.6 + rz * 0.9, yaw], // pedang: dari belakang bahu kanan
    [rx * 1.35, 1.6, rz * 1.35, yaw + PI / 2], // tombak: dari samping kanan
    [fx * 0.2, 4.3, fz * 0.2, yaw], // kapak: dari atas kepala
    [fx * 0.8 + rx * 0.75, 0.55, fz * 0.8 + rz * 0.75, yaw], // keris: dari bawah depan
    [-rx * 1.35, 1.7, -rz * 1.35, yaw - PI / 2], // busur: dari samping kiri
  ];
  const q = gate[s]!;
  addFx(g, FX.GATE, p.x + q[0], p.y + q[1], p.z + q[2], Math.min(0.42, dur * 0.7), 0.85, q[3], 1);
  puff(g, 1, p.x + q[0], p.y + q[1], p.z + q[2], 10, 3);
  sfx(g, "gil_gate");
  sched(g, at, () => {
    if (g.active !== 4 || g.ea) return;
    const x = p.x,
      z = p.z,
      sn = Math.sin(p.yaw),
      cs = Math.cos(p.yaw);
    if (s === 0) {
      meleeArc(g, reach, 1.35, base, hit);
      lineDamage(g, x, z, x + sn * 8, z + cs * 8, 1.1, base * 0.3, hit);
      addFx(g, FX.SLASH, x, p.y + 1.15, z, 0.3, reach + 0.6, p.yaw, 1, 0);
      addFx(g, FX.CRESCENT, x + sn * 0.8, p.y + 1.1, z + cs * 0.8, 0.34, 1.8, p.yaw, 1, 8);
      puff(g, 1, x + sn * 2.4, p.y + 1, z + cs * 2.4, 12, 6);
      g.shake = Math.max(g.shake, 0.18);
      sfx(g, "gil_sword");
    } else if (s === 1) {
      lineDamage(g, x, z, x + sn * reach, z + cs * reach, 1.2, base, hit);
      const f = addFx(g, FX.LASER, x + sn * 0.6, p.y + 1.25, z + cs * 0.6, 0.22, 0.14, p.yaw, 1);
      f.x2 = x + sn * reach;
      f.y2 = p.y + 1.2;
      f.z2 = z + cs * reach;
      addFx(g, FX.RING, x + sn * reach, p.y + 1.2, z + cs * reach, 0.3, 1.4, 0, 1);
      puff(g, 1, x + sn * reach, p.y + 1.2, z + cs * reach, 14, 6);
      p.x += sn * 0.9;
      p.z += cs * 0.9;
      g.shake = Math.max(g.shake, 0.2);
      sfx(g, "gil_spear");
    } else if (s === 2) {
      const cx = x + sn * 2.6,
        cz = z + cs * 2.6;
      areaDamage(g, cx, cz, reach, base, hit);
      addFx(g, FX.SLASH, x, p.y + 1.6, z, 0.3, 4.6, p.yaw, 1, 1);
      addFx(g, FX.RING, cx, 0.1, cz, 0.55, reach + 1, 0, 1);
      addFx(g, FX.QUAKE, cx, 0, cz, 0.7, 2.4, 0, 1);
      puff(g, 1, cx, 0.4, cz, 30, 9);
      puff(g, 2, cx, 0.3, cz, 18, 6);
      g.shake = Math.max(g.shake, 0.55);
      g.hitstop = Math.max(g.hitstop, 0.05);
      sfx(g, "gil_axe");
    } else if (s === 3) {
      meleeArc(g, reach, 1.0, base, hit);
      for (const e of g.enemies)
        if (!e.dead && e.kind !== 2 && d2(x, z, e.x, e.z) < (reach + e.r) ** 2)
          e.slowT = Math.max(e.slowT, 0.6);
      addFx(g, FX.SLASH, x, p.y + 0.9, z, 0.3, reach + 0.4, p.yaw, 1, 1);
      addFx(g, FX.CRESCENT, x + sn, p.y + 1.4, z + cs, 0.32, 1.6, p.yaw, 1, 11);
      puff(g, 1, x + sn * 2, p.y + 1.5, z + cs * 2, 12, 6);
      g.shake = Math.max(g.shake, 0.18);
      sfx(g, "gil_keris");
    } else {
      const len = tgt ? Math.min(reach, Math.hypot(tgt.x - x, tgt.z - z) + 6) : reach;
      const ex = x + sn * len,
        ez = z + cs * len;
      lineDamage(g, x, z, ex, ez, 0.9, base, hit);
      // knockback: semua yang dilewati laser terdorong searah tembakan
      for (const e of g.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        if (segDist(e.x, e.z, x, z, ex, ez) > 0.9 + e.r) continue;
        const k = e.kind === 2 ? 0.25 : 1,
          qq = constrainTerrain(g.wave, e.x + sn * A.push * k, e.z + cs * A.push * k);
        e.x = qq.x;
        e.z = qq.z;
      }
      const f = addFx(g, FX.LASER, x + sn * 0.7, p.y + 1.45, z + cs * 0.7, 0.32, 0.09, p.yaw, 1);
      f.x2 = ex;
      f.y2 = p.y + 1.3;
      f.z2 = ez;
      addFx(g, FX.RING, x + sn * 0.9, p.y + 1.45, z + cs * 0.9, 0.3, 1.2, 0, 1);
      addFx(g, FX.RING, ex, 0.2, ez, 0.4, 2.2, 0, 1);
      puff(g, 1, ex, 1, ez, 16, 7);
      g.shake = Math.max(g.shake, 0.3);
      sfx(g, "gil_bow");
    }
  });
  return dur;
}
function gilFocus(g: Game) {
  const e =
    g.enemies.find((e) => e.kind === 2 && !e.dead && e.spawnT <= 0) ?? nearest(g, g.p.x, g.p.z, 40);
  return e ? { x: e.x, z: e.z, y: enemyAimY(e), e } : { ...aimPoint(g, 8), y: 0.6, e: null };
}
/** Ketinggian badan musuh di dunia (untuk bidikan GOB & rantai Enkidu). Musuh/boss yang terbang tinggi —
 *  termasuk World Boss dan Gilgamesh (Last Boss) — dibidik di udara, bukan di tanah. */
function enemyAimY(e: Enemy) {
  if (e.boss === KING_BOSS) return Math.max(0, e.y) * KING.modelScale + 2.2;
  return Math.max(0, e.y) + Math.min(2.4, 0.4 + e.r * 0.6);
}
/** Rantai Enkidu kini bagian dari skill F (seperti boss): portal jangkar terbuka MENGELILINGI musuh pada jarak
 *  `spawnR` & di sekitar Gilgamesh yang melayang, rantai bertombak melesat lalu MENGEJAR target lebih agresif. */
function gilChains(g: Game) {
  // SEMUA portal jangkar SEJAJAR — satu lingkar rapi di sekeliling target (radius sama, dua tingkat tinggi
  // bergantian, jeda lepas sama). Tidak ada lagi rantai dari dekat Gilgamesh yang jadi paling panjang sebelah.
  const f = gilFocus(g),
    anchors: Chains["anchors"] = [],
    F = GIL_F,
    n = GIL_R.chains,
    p = g.p;
  const base = Math.atan2(p.z - f.z, p.x - f.x);
  const baseY = Math.max(3.2, f.y + 2.2);
  for (let i = 0; i < n; i++) {
    const a = base + (i * TAU) / n;
    const x = f.x + Math.cos(a) * F.spawnR,
      y = baseY + (i % 2) * 1.6,
      z = f.z + Math.sin(a) * F.spawnR;
    anchors.push({
      x,
      y,
      z,
      ex: f.x,
      ez: f.z,
      hx: x,
      hy: y,
      hz: z,
      d: i * 0.035,
      a: a + Math.PI,
      hit: false,
    });
  }
  g.chains = {
    x: f.x,
    z: f.z,
    t: GIL_R.fade,
    tid: f.e ? f.e.id : -1,
    caught: false,
    chase: 0,
    anchors,
  };
  addFx(g, FX.SIGIL, f.x, 0, f.z, 1.2, GIL_R.r * 0.6, 0, 1);
  sfx(g, "king_chain");
}
/** Rantai Enkidu menangkap target: jerat & damage di sekitar target (dipanggil sekali saat rantai pertama mengenai). */
function gilChainsBind(g: Game, c: Chains, x: number, z: number, main: Enemy | null) {
  c.caught = true;
  c.x = x;
  c.z = z;
  const bound = new Set<number>();
  for (const e of g.enemies) {
    if (e.dead || e.spawnT > 0 || (e !== main && d2(x, z, e.x, e.z) > (GIL_R.r + e.r) ** 2))
      continue;
    e.bindT = e.vulnT = GIL_R.bind;
    e.wind = 0;
    bound.add(e.id);
    damage(g, e, GIL_R.dmgMin + rnd() * (GIL_R.dmgMax - GIL_R.dmgMin), { c: 1, source: 4 });
  }
  // Interrupt pending attacks, not just the boss's walking animation.
  g.tele = g.tele.filter((t) => t.owner === undefined || !bound.has(t.owner));
  if (g.bossNuke && bound.size && main?.kind === 2) g.bossNuke = null;
  const hy = main ? enemyAimY(main) : 1;
  addFx(g, FX.RING, x, 0.1, z, 0.8, GIL_R.r, 0, 1);
  addFx(g, FX.RING, x, hy, z, 0.6, (main?.r ?? 1.5) * 1.8, 0, 1);
  addFx(g, FX.SIGIL, x, 0, z, GIL_R.bind, GIL_R.r * 0.8, 0, 1);
  puff(g, 1, x, hy, z, 50, 9);
  g.shake = Math.max(g.shake, 0.5);
  g.banner = { text: "TERJERAT ENKIDU — TEMBOK BABYLON DIBUKA!", t: 1.6 };
  sfx(g, "chain");
  if (g.gobWall && !g.gobWall.on) gilWallOpen(g, g.gobWall);
}
/** Gerak rantai Enkidu: mengejar target (meliuk seperti ular, ikut naik bila target terbang), lalu melilit & menjerat. */
function gilChainsUpdate(g: Game, dt: number) {
  const c = g.chains;
  if (!c) return;
  c.t -= dt;
  c.chase += dt;
  if (c.t <= 0) {
    g.chains = null;
    return;
  }
  let tgt = c.tid >= 0 ? (g.enemies.find((e) => e.id === c.tid && !e.dead) ?? null) : null;
  if (!tgt && !c.caught) {
    tgt = nearest(g, c.x, c.z, 24);
    if (tgt) c.tid = tgt.id;
  }
  const tx = tgt ? tgt.x : c.x,
    tz = tgt ? tgt.z : c.z,
    ty = tgt ? enemyAimY(tgt) : 0.6,
    reach = tgt ? tgt.r * 0.85 : 0.8;
  const bodyH = tgt ? (tgt.boss === KING_BOSS ? 2.6 : Math.min(2.2, 0.6 + tgt.r * 0.5)) : 1;
  if (tgt) {
    c.x = tx;
    c.z = tz;
  }
  // rantai mengejar lebih agresif (lebih cepat & makin cepat seiring waktu)
  const SPEED = GIL_F.chase;
  for (const [i, an] of c.anchors.entries()) {
    if (c.chase < an.d) continue;
    if (c.caught) {
      // melilit tubuh target: tiap rantai membentuk lilitan spiral di ketinggian berbeda, makin lama makin kencang
      const tight = Math.min(1, (c.chase - an.d) * 2);
      const a =
        an.a + g.time * (i % 2 ? 1.6 : -1.6) * (1 - tight * 0.7) + Math.sin(g.time * 2 + i) * 0.12;
      // ketinggian lilitan sama dengan pita spiral yang digambar di tubuh target (kaki → kepala)
      const king = tgt?.boss === KING_BOSS,
        big = tgt?.kind === 2;
      const feet = tgt ? (king ? Math.max(0, tgt.y) * KING.modelScale : Math.max(0, tgt.y)) : 0;
      const H = tgt
        ? king
          ? 3.6
          : big
            ? Math.max(1.6, tgt.r * 1.6)
            : Math.max(0.8, tgt.r * 1.3)
        : bodyH;
      const R0 = tgt ? (king ? 0.95 : Math.max(0.45, tgt.r * (big ? 0.62 : 0.75))) : reach;
      const n = c.anchors.length,
        gy = tgt ? feet + H * (0.12 + 0.83 * (i / (n - 1 || 1))) : ty + ((i % 5) / 4 - 0.5) * bodyH;
      const gx = tx + Math.cos(a) * R0 * (1.25 - tight * 0.25),
        gz = tz + Math.sin(a) * R0 * (1.25 - tight * 0.25);
      const k = 1 - Math.exp(-14 * dt);
      an.hx += (gx - an.hx) * k;
      an.hy += (gy - an.hy) * k;
      an.hz += (gz - an.hz) * k;
    } else {
      // mengejar: melesat ke target (termasuk ke atas bila target terbang) dengan liukan seperti ular
      // rantai punya PANJANG MAKSIMAL (chainMax). Target kabur di luar jangkauan → rantai berhenti & MELESET,
      // tidak ditarik melar dan tidak menjerat otomatis.
      if (an.miss || an.hit) continue;
      const dx = tx - an.hx,
        dy = ty - an.hy,
        dz = tz - an.hz,
        l = Math.hypot(dx, dy, dz) || 1;
      const wig = Math.sin(c.chase * 12 + i * 1.7) * 0.55 * Math.min(1, l / 6),
        sx = -dz / l,
        sz = dx / l,
        step = Math.min(l, (SPEED + GIL_F.accel * c.chase) * dt);
      an.hx += (dx / l) * step + sx * wig * step * 0.4;
      an.hy += (dy / l) * step + Math.cos(c.chase * 10 + i) * wig * step * 0.2;
      an.hz += (dz / l) * step + sz * wig * step * 0.4;
      const ax = an.hx - an.x,
        ay = an.hy - an.y,
        az = an.hz - an.z,
        al = Math.hypot(ax, ay, az);
      if (al > GIL_F.chainMax) {
        const k = GIL_F.chainMax / al;
        an.hx = an.x + ax * k;
        an.hy = an.y + ay * k;
        an.hz = an.z + az * k;
        an.miss = true;
      }
      if (Math.hypot(tx - an.hx, ty - an.hy, tz - an.hz) < reach + 0.8) an.hit = true;
    }
    an.ex = an.hx;
    an.ez = an.hz;
  }
  if (!c.caught && c.anchors.some((a) => a.hit)) gilChainsBind(g, c, tx, tz, tgt);
  // semua rantai meleset / waktu habis → rantai ditarik pudar (tanpa jerat)
  else if (!c.caught && c.t > 1.7 && (c.anchors.every((a) => a.miss) || c.chase > GIL_F.wait + 0.6))
    c.t = 1.7;
}
/** T "Hempasan Aura Ea": Gilgamesh melayang & mengangkat Ea, lalu menghempaskan topan aura merah-hitam ke depan (Break Fase 3 boss). */
/** panjang hempasan T = sampai ujung arena dari posisi mana pun (diameter arena), minimal GIL_T.len. */
export function gilBreakLen(g: Game) {
  return Math.max(GIL_T.len, arenaEdgeR(g.wave) * 2 + 4);
}
function gilBreakCast(g: Game, h: Game["heroes"][number]) {
  // kunci Enuma Elish baru TERLEPAS saat raungan benar-benar dilepaskan (lihat gilBreakUpdate)
  const p = g.p,
    T = GIL_T;
  h.tCd = HEROES[4]?.tCd ?? T.cd;
  const t = lockTarget(g, T.len);
  const dx = t ? t.x - p.x : Math.sin(p.yaw),
    dz = t ? t.z - p.z : Math.cos(p.yaw),
    l = Math.hypot(dx, dz) || 1;
  g.gilBreak = { t: 0, dx: dx / l, dz: dz / l, boom: false, tick: 0, len: gilBreakLen(g) };
  p.yaw = Math.atan2(dx, dz);
  p.castT = T.raise + T.storm + 0.3;
  p.atkT = 0;
  p.iframe = Math.max(p.iframe, p.castT + 0.2);
  g.banner = { text: "RAUNGAN EA", t: 1.4 };
  g.shake = Math.max(g.shake, 0.4);
  addFx(g, FX.RING, p.x, 0.1, p.z, 0.7, 7, 0, 4);
  sfx(g, "gil_gate");
}
function gilBreakUpdate(g: Game, dt: number) {
  const b = g.gilBreak;
  if (!b) return;
  const T = GIL_T,
    p = g.p,
    prev = b.t;
  b.t += dt;
  if (g.active !== 4) {
    g.gilBreak = null;
    return;
  }
  if (b.t < T.raise) {
    // portal samping → kunci Ea dicabut → diangkat → garis merah → bola emas → portal → Ea keluar
    const TP = gilTPhase(),
      cr = (x: number) => b.t >= x && prev < x;
    if (cr(TP.P1 * 0.6)) sfx(g, "king_portal");
    if (cr(TP.P2)) {
      sfx(g, "gil_grab");
      g.shake = Math.max(g.shake, 0.25);
    }
    // SATU bunyi pengangkatan panjang yang mengalir (ea_charge_t) — tidak lagi petir/putaran pendek diulang-ulang
    if (cr(TP.P3)) {
      sfx(g, "king_chain");
      sfx(g, "ea_charge_t");
      g.shake = Math.max(g.shake, 0.45);
    }
    if (cr(TP.P5)) {
      sfx(g, "gil_unlock");
      g.shake = Math.max(g.shake, 0.5);
    }
    if (cr(TP.P6)) {
      sfx(g, "gil_gate");
      sfx(g, "ea_spinup");
    }
    if (b.t > TP.P6) g.shake = Math.max(g.shake, 0.4 + Math.min(0.9, (b.t - TP.P6) * 0.8));
    const t = lockTarget(g, T.len);
    if (t) {
      const dx = t.x - p.x,
        dz = t.z - p.z,
        l = Math.hypot(dx, dz) || 1;
      b.dx = dx / l;
      b.dz = dz / l;
    }
    p.yaw = Math.atan2(b.dx, b.dz);
    return;
  }
  const LEN = b.len ?? GIL_T.len;
  const inCone = (e: Enemy, len: number) => {
    const ex = e.x - p.x,
      ez = e.z - p.z,
      d = Math.hypot(ex, ez);
    if (d > len + e.r) return false;
    if (d < 2.5) return true;
    return Math.acos(Math.max(-1, Math.min(1, (ex * b.dx + ez * b.dz) / d))) <= T.half;
  };
  if (!b.boom) {
    b.boom = true;
    if (!g.gilEaKey) g.gilEaEnergy = 0;
    g.gilEaKey = true; // raungan dilepaskan → kunci Enuma Elish terlepas; serangan dasar kini memakai Ea
    b.mul = gilEaMul(g);
    gilEaConsume(g);
    for (const e of g.enemies)
      if (!e.dead && inCone(e, LEN)) damage(g, e, T.dmg * b.mul, { c: 4, source: 4 });
    b.hitIds = g.enemies.filter((e) => !e.dead && inCone(e, LEN)).map((e) => e.id);
    if (b.hitIds.length) gilEaGain(g, GIL_EA.roarGain);
    addFx(g, FX.RING, p.x, 0.1, p.z, 1, 12, 0, 4);
    // T memakai efek tanah SENDIRI (parit topan di gilEaFx) — tidak lagi memakai retakan Enuma Elish
    g.gilScar = { x: p.x, z: p.z, dx: b.dx, dz: b.dz, t: 0, len: LEN };
    puff(g, 4, p.x + b.dx * 8, 1.5, p.z + b.dz * 8, 90, 16);
    g.shake = Math.max(g.shake, 1.4);
    g.hitstop = Math.max(g.hitstop, 0.07);
    sfx(g, "ea_roar");
    sfx(g, "ea_crack");
  }
  // gelombang topan merah-hitam menjalar ke depan: damage berkala + mendorong mob menjauh
  const u = Math.min(1, (b.t - T.raise) / T.storm),
    reach = 6 + Math.min(1, u * 2.2) * LEN;
  b.tick -= dt;
  if (b.tick <= 0) {
    b.tick = T.tick;
    for (const e of g.enemies)
      if (!e.dead && inCone(e, reach)) damage(g, e, T.tickDmg * (b.mul ?? 1), { c: 4, source: 4 });
    if (rnd() < 0.3) sfx(g, "ea_crack");
  }
  // bumi bergetar sepanjang raungan Ea
  g.shake = Math.max(g.shake, 0.55 * (1 - u));
  for (const e of g.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    // SEMUA musuh di area raungan — termasuk World Boss & boss — terhempas searah raungan sampai TEPI arena
    // (yang sudah kena tetap terdorong walau sudah keluar kerucut, sampai mentok di tepi)
    if (!inCone(e, reach) && !(b.hitIds ?? []).includes(e.id)) continue;
    const ex = e.x - p.x,
      ez = e.z - p.z,
      d = Math.hypot(ex, ez) || 1;
    const ux = b.dx * 0.75 + (ex / d) * 0.25,
      uz = b.dz * 0.75 + (ez / d) * 0.25,
      ul = Math.hypot(ux, uz) || 1;
    const sp = T.push * (1 - Math.min(0.6, u * 0.6));
    const q = constrainTerrain(g.wave, e.x + (ux / ul) * sp * dt, e.z + (uz / ul) * sp * dt);
    e.x = q.x;
    e.z = q.z;
  }
  if (b.t >= T.raise + T.storm) g.gilBreak = null;
}
/** grid lebar berlapis di BELAKANG Gilgamesh (menghadap target),
 *  tiap baris makin jauh ke belakang (`rowGap`) & makin tinggi (`rowH`), baris ganjil digeser setengah kolom. */
export function gobWallPoints(px: number, py: number, pz: number, fx: number, fz: number) {
  const F = GIL_F,
    dx = fx - px,
    dz = fz - pz,
    l = Math.hypot(dx, dz) || 1,
    ux = dx / l,
    uz = dz / l;
  const out: { x: number; y: number; z: number }[] = [];
  const step = F.spread / (F.cols - 1);
  for (let r = 0; r < F.rows; r++)
    for (let c = 0; c < F.cols; c++) {
      const side = (c / (F.cols - 1) - 0.5) * F.spread + (r % 2 ? step / 2 : 0),
        back = F.back + r * F.rowGap;
      out.push({
        x: px - ux * back + uz * side,
        y: Math.max(0.8, py + F.baseY + r * F.rowH + Math.abs(side) * 0.1),
        z: pz - uz * back - ux * side,
      });
    }
  return out;
}
/** Tembok Babylon": terbang → rantai Enkidu mengejar & menjerat → Tembok Babylon dibuka & menembak serentak. */
function gilWallCast(g: Game, h: Game["heroes"][number]) {
  const p = g.p,
    F = GIL_F;
  h.fCd = HEROES[4]?.fCd ?? F.cd;
  const t = lockTarget(g, F.range);
  const fx = t ? t.x : p.x + Math.sin(p.yaw) * 20,
    fz = t ? t.z : p.z + Math.cos(p.yaw) * 20;
  g.gobWall = {
    t: 0,
    fired: 0,
    fx,
    fy: t ? enemyAimY(t) : 0,
    fz,
    pts: [],
    on: false,
    w: 0,
    salvo: 0,
    acc: 0,
  };
  gilChains(g);
  p.castT = Math.max(p.castT, 0.5);
  g.banner = { text: "RANTAI ENKIDU — PERBURUAN", t: 1.3 };
  g.shake = Math.max(g.shake, 0.3);
  sfx(g, "gil_gate");
}
function gilWallOpen(g: Game, w: GobWall) {
  const p = g.p;
  w.on = true;
  w.t = 0;
  w.pts = gobWallPoints(p.x, GIL_F.hover, p.z, w.fx, w.fz);
  g.shake = Math.max(g.shake, 0.8);
  sfx(g, "king_portal");
  sfx(g, "gil_gate");
}
function gilWallUpdate(g: Game, dt: number) {
  const w = g.gobWall;
  if (!w) return;
  if (g.active !== 4) {
    g.gobWall = null;
    if (g.chains) g.chains.t = Math.min(g.chains.t, 1.7);
    return;
  }
  const F = GIL_F,
    p = g.p;
  const alive = g.enemies.filter(
    (e) => !e.dead && e.spawnT <= 0 && d2(p.x, p.z, e.x, e.z) < F.range * F.range,
  );
  const c = g.chains,
    bound =
      c && c.caught && c.tid >= 0 ? g.enemies.find((e) => e.id === c.tid && !e.dead) : undefined;
  const boss = bound ?? alive.find((e) => e.kind === 2);
  const focus = boss ?? nearest(g, p.x, p.z, F.range);
  if (focus && !w.on) {
    const k = 1 - Math.exp(-5 * dt);
    w.fx += (focus.x - w.fx) * k;
    w.fz += (focus.z - w.fz) * k;
    w.fy += (enemyAimY(focus) - w.fy) * k;
  }
  if (!w.on) {
    w.w = (w.w ?? 0) + dt;
    // rantai tidak ada / gagal → tembok tetap dibuka setelah batas tunggu
    if (!c || w.w > F.wait + 0.3) gilWallOpen(g, w);
    return;
  }
  w.t += dt;
  // tembok TETAP di posisi saat dibuka (tidak ikut bergeser)
  const n = w.pts.length;
  const fire = (pt: { x: number; y: number; z: number }) => {
    if (w.fired >= F.weapons) return;
    w.fired++;
    // tembok DIAM di belakang Gilgamesh & hanya menembak ke DEPAN (musuh di belakang tembok diabaikan)
    const wx = w.fx - p.x,
      wz = w.fz - p.z,
      wl = Math.hypot(wx, wz) || 1;
    const front = alive.filter((e) => ((e.x - p.x) * wx) / wl + ((e.z - p.z) * wz) / wl > 0);
    const tgt = boss && front.includes(boss) ? boss : front[Math.floor(rnd() * front.length)];
    const a = rnd() * TAU,
      r = Math.sqrt(rnd()) * (tgt ? tgt.r * 0.7 : 5);
    const tx = (tgt?.x ?? w.fx) + Math.cos(a) * r,
      tz = (tgt?.z ?? w.fz) + Math.sin(a) * r,
      ty = tgt ? enemyAimY(tgt) + (rnd() - 0.5) * 0.6 : 0;
    const dx = tx - pt.x,
      dy = ty - pt.y,
      dz = tz - pt.z,
      l = Math.hypot(dx, dy, dz) || 1;
    g.blades.push({
      x: pt.x,
      y: pt.y,
      z: pt.z,
      vx: (dx / l) * F.speed,
      vy: (dy / l) * F.speed,
      vz: (dz / l) * F.speed,
      t: l / F.speed,
      v: Math.floor(rnd() * F.variants),
      d: F.dmg,
      hr: F.hitR,
    });
  };
  // dua salvo SERENTAK dari semua portal (seperti boss), lalu rentetan tanpa henti sampai tembok menutup
  const sv = w.salvo ?? 0;
  if ((sv === 0 && w.t >= F.delay) || (sv === 1 && w.t >= F.delay + F.volleyGap)) {
    w.salvo = sv + 1;
    for (const pt of w.pts) fire(pt);
    sfx(g, "gil_shot");
    sfx(g, "gil_gate");
    g.shake = Math.max(g.shake, 0.9);
  } else if (sv >= 2 && n && w.t < F.dur - 0.35) {
    w.acc = (w.acc ?? 0) + dt;
    while (w.acc >= F.stream) {
      w.acc -= F.stream;
      fire(w.pts[Math.floor(rnd() * n)]!);
    }
    if (rnd() < dt * 8) sfx(g, "gil_shot");
  }
  if (w.t >= F.dur) {
    g.gobWall = null;
    if (g.chains) g.chains.t = Math.min(g.chains.t, 1.7);
  }
}
/** Pengali damage Ea dari stack "Restu Merodach". */
export function gilEaMul(g: Game) {
  const m = g.gilMero;
  return m && m.stackT > 0 ? 1 + m.stacks * GIL_M.eaBuff : 1;
}
function gilEaConsume(g: Game) {
  if (g.gilMero) {
    g.gilMero.stacks = 0;
    g.gilMero.stackT = 0;
  }
}
// JURUS EA (setelah Raungan Ea) — E "Sumbu Badai Dunia", F "Pilar Pemisah Langit" (R = Bor Dimensi di gilMerodach).
function gilEaSkE(g: Game, h: Game["heroes"][number]) {
  const p = g.p,
    K = GIL_EA_SK.e;
  if (g.gilEaSk || g.gilBreak) return;
  h.eCd = K.cd;
  h.eT = K.charge + K.dur;
  const t = lockTarget(g, K.len);
  const dx = t ? t.x - p.x : Math.sin(p.yaw),
    dz = t ? t.z - p.z : Math.cos(p.yaw),
    l = Math.hypot(dx, dz) || 1;
  g.gilEaSk = { k: 0, t: 0, dx: dx / l, dz: dz / l, tick: 0, hits: 0, len: K.len, pts: [] };
  p.yaw = Math.atan2(dx / l, dz / l);
  p.castT = K.charge + K.dur;
  p.atkT = 0;
  p.iframe = Math.max(p.iframe, 0.5);
  g.banner = { text: K.name.toUpperCase(), t: 1.4 };
  addFx(g, FX.RING, p.x, 0.1, p.z, 0.6, 5, 0, 4);
  sfx(g, "gil_unlock");
}
function gilEaSkF(g: Game, h: Game["heroes"][number]) {
  const p = g.p,
    K = GIL_EA_SK.f;
  h.fCd = K.cd;
  const live = g.enemies
    .filter((e) => !e.dead && e.spawnT <= 0 && d2(p.x, p.z, e.x, e.z) < K.range * K.range)
    .sort(
      (a, b) =>
        (b.kind === 2 ? 1 : 0) - (a.kind === 2 ? 1 : 0) ||
        d2(p.x, p.z, a.x, a.z) - d2(p.x, p.z, b.x, b.z),
    );
  const main = live[0];
  const dx0 = main ? main.x - p.x : Math.sin(p.yaw),
    dz0 = main ? main.z - p.z : Math.cos(p.yaw),
    l0 = Math.hypot(dx0, dz0) || 1;
  const dx = dx0 / l0,
    dz = dz0 / l0;
  const pts: GilEaSk["pts"] = [];
  for (let i = 0; i < K.n; i++) {
    const e = live.length ? live[i % live.length]! : null,
      a = rnd() * TAU,
      r = e ? Math.sqrt(rnd()) * Math.min(2.2, e.r) : 0;
    const bx = e ? e.x : p.x + dx * (8 + i * 2.6) + (rnd() - 0.5) * 6,
      bz = e ? e.z : p.z + dz * (8 + i * 2.6) + (rnd() - 0.5) * 6;
    pts.push({
      x: bx + Math.cos(a) * r,
      z: bz + Math.sin(a) * r,
      at: K.open + i * K.gap,
      big: false,
      done: false,
      ...(e ? { eid: e.id } : {}),
      ox: Math.cos(a) * r,
      oz: Math.sin(a) * r,
    });
  }
  const last = K.open + K.n * K.gap + 0.4;
  pts.push({
    x: main ? main.x : p.x + dx * 16,
    z: main ? main.z : p.z + dz * 16,
    at: last,
    big: true,
    done: false,
    ...(main ? { eid: main.id } : {}),
    ox: 0,
    oz: 0,
  });
  g.gilEaSk = { k: 1, t: 0, dx, dz, tick: 0, hits: main ? main.id : -1, len: 0, pts };
  p.yaw = Math.atan2(dx, dz);
  p.castT = Math.max(p.castT, K.open + 0.3);
  p.atkT = 0;
  g.banner = { text: K.name.toUpperCase(), t: 1.5 };
  g.shake = Math.max(g.shake, 0.5);
  sfx(g, "ea_sky");
}
function gilEaSkUpdate(g: Game, dt: number) {
  const s = g.gilEaSk;
  if (!s) return;
  if (g.active !== 4 || g.ea || !g.gilEaKey) {
    g.gilEaSk = null;
    return;
  }
  const p = g.p,
    prev = s.t;
  s.t += dt;
  if (s.k === 0) {
    const K = GIL_EA_SK.e,
      end = K.charge + K.dur;
    const f = gilFocus(g),
      fe = f.e;
    if (fe) {
      // berkas berbelok PERLAHAN mengikuti target (bukan langsung menempel)
      const want = Math.atan2(fe.x - p.x, fe.z - p.z),
        cur = Math.atan2(s.dx, s.dz);
      const diff = angDiff(want, cur),
        lim = (s.t < K.charge ? 6 : K.turn) * dt;
      const a = cur + Math.max(-lim, Math.min(lim, diff));
      s.dx = Math.sin(a);
      s.dz = Math.cos(a);
    }
    p.yaw = Math.atan2(s.dx, s.dz);
    if (s.t < K.charge) return;
    if (prev < K.charge) {
      sfx(g, "ea_beam");
      g.shake = Math.max(g.shake, 0.9);
      addFx(g, FX.RING, p.x, 0.1, p.z, 0.7, 9, 0, 4);
      puff(g, 4, p.x + s.dx * 3, p.y + 1.2, p.z + s.dz * 3, 40, 12);
    }
    g.shake = Math.max(g.shake, 0.32);
    s.tick -= dt;
    if (s.tick <= 0) {
      s.tick = K.tick;
      const x1 = p.x + s.dx * K.len,
        z1 = p.z + s.dz * K.len;
      let n = 0;
      for (const e of g.enemies) {
        if (e.dead || e.spawnT > 0 || segDist(e.x, e.z, p.x, p.z, x1, z1) > K.w + e.r) continue;
        damage(g, e, K.dmg * gilEaMul(g), { c: 4, source: 4, reaction: false });
        // laser Ea memberi SLOW BERAT (gerak musuh −75%, termasuk world boss) selama `slowDur` dtk
        e.heavyT = Math.max(e.heavyT ?? 0, K.slowDur);
        e.slowT = Math.max(e.slowT, K.slowDur);
        if (e.kind !== 2) {
          const q = constrainTerrain(
            g.wave,
            e.x + s.dx * K.push * K.tick,
            e.z + s.dz * K.push * K.tick,
          );
          e.x = q.x;
          e.z = q.z;
        }
        n++;
      }
      if (n) {
        gilEaGain(g, K.gain);
        s.hits += n;
        if (rnd() < 0.35) sfx(g, "gil_hit");
      }
    }
    if (s.t >= end) {
      g.gilEaSk = null;
      gilEaConsume(g);
    }
    return;
  }
  // F: pilar badai Ea dari langit yang terbelah
  const K = GIL_EA_SK.f;
  const main = s.hits >= 0 ? g.enemies.find((e) => e.id === s.hits && !e.dead) : undefined;
  let lastAt = 0;
  for (const pt of s.pts) {
    lastAt = Math.max(lastAt, pt.at);
    if (pt.done) continue;
    // SETIAP pilar (bukan hanya pilar raksasa) terus mengejar targetnya sejauh apapun sampai mulai jatuh,
    // lalu tetap menempel ketat selama jatuh (pilar tidak lagi jatuh di tempat kosong)
    {
      const te =
        pt.eid !== undefined
          ? g.enemies.find((e) => e.id === pt.eid && !e.dead)
          : pt.big
            ? main
            : undefined;
      if (te) {
        const fall = s.t >= pt.at - K.fall,
          kk = Math.min(1, dt * (fall ? 10 : 6));
        pt.x += (te.x + (pt.ox ?? 0) * (fall ? 0.5 : 1) - pt.x) * kk;
        pt.z += (te.z + (pt.oz ?? 0) * (fall ? 0.5 : 1) - pt.z) * kk;
      }
    }
    if (s.t < pt.at) continue;
    pt.done = true;
    const r = pt.big ? K.bigR : K.r,
      dmg = (pt.big ? K.bigDmg : K.dmg) * gilEaMul(g);
    const hit = g.enemies.filter(
      (e) => !e.dead && e.spawnT <= 0 && d2(pt.x, pt.z, e.x, e.z) <= (r + e.r) ** 2,
    );
    for (const e of hit) damage(g, e, dmg, { c: 4, source: 4 });
    if (hit.length) gilEaGain(g, pt.big ? K.bigGain : K.gain);
    addFx(g, FX.RING, pt.x, 0.1, pt.z, 0.6, r * 1.3, 0, 4);
    puff(g, 4, pt.x, 1, pt.z, pt.big ? 90 : 26, pt.big ? 16 : 9);
    if (pt.big) {
      addFx(g, FX.ERUPTION, pt.x, 0, pt.z, 1, r * 1.2, 0, 4);
      addFx(g, FX.RING, pt.x, 0.1, pt.z, 1, r * 2.2, 0, 6);
      g.shake = Math.max(g.shake, 1.3);
      g.hitstop = Math.max(g.hitstop, 0.06);
      sfx(g, "ea_boom");
      gilEaConsume(g);
    } else {
      g.shake = Math.max(g.shake, 0.45);
      sfx(g, "ea_pillar");
    }
  }
  if (s.t > lastAt + 1.3) g.gilEaSk = null;
}
/** portal di samping → cabut Merodach → terjang menusuk lurus (kritikal). Spam 3x. */
function gilMerodach(g: Game, h: Game["heroes"][number]) {
  const p = g.p,
    M = GIL_M;
  const m =
    g.gilMero ??
    (g.gilMero = { charges: M.charges, win: 0, locked: false, stacks: 0, stackT: 0, dash: null });
  if (m.dash) return;
  if (g.gilEaKey) {
    // setelah Raungan Ea, R = "Ea: Terjangan Pusaran Badai" — SATU tekan = beberapa terjangan beruntun
    // dibungkus topan merah-hitam berpetir (gaya pusaran Arthur, lebih megah). Bukan lagi Merodach.
    // kini ditekan MANUAL hingga 5× (tiap tekan = satu terjangan), bukan otomatis beruntun.
    const K = GIL_EA_SK.r,
      n = m.eaN ?? 0;
    gilEaDash(g, n, n === 0 ? K.draw : K.gap);
    m.eaN = n + 1;
    m.eaWin = K.window;
    if (m.eaN >= K.dashes) {
      h.rCd = K.cd;
      m.eaN = 0;
      m.eaWin = 0;
    } else h.rCd = K.next;
    g.banner = { text: `${K.name.toUpperCase()} ${n + 1}/${K.dashes}`, t: 1 };
    addFx(g, FX.RING, p.x, 0.1, p.z, 0.5, 4.5, 0, 4);
    puff(g, 4, p.x, 1.2, p.z, 30, 9);
    g.shake = Math.max(g.shake, 0.5);
    sfx(g, "ea_crack");
    return;
  }
  if (m.locked || m.charges <= 0) return;
  const n = M.charges - m.charges;
  m.charges--;
  if (n === 0) m.win = M.window;
  const t = lockTarget(g, M.len + 8);
  const dx = t ? t.x - p.x : Math.sin(p.yaw),
    dz = t ? t.z - p.z : Math.cos(p.yaw),
    l = Math.hypot(dx, dz) || 1;
  m.dash = { t: 0, sx: p.x, sz: p.z, dx: dx / l, dz: dz / l, hit: [], landed: false, n, ea: false };
  p.yaw = Math.atan2(dx / l, dz / l);
  p.castT = M.draw + M.dash + 0.12;
  p.atkT = 0;
  p.iframe = Math.max(p.iframe, M.draw + M.dash + 0.15);
  if (m.charges <= 0) {
    m.locked = true;
    h.rCd = M.cd;
  } else h.rCd = M.gap;
  // portal emas terbuka di samping kanan, gagang Merodach dicabut
  const rx = Math.cos(p.yaw),
    rz = -Math.sin(p.yaw);
  addFx(g, FX.GATE, p.x + rx * 1.4, 1.6, p.z + rz * 1.4, 0.45, 1.1, p.yaw + PI / 2, 1);
  addFx(g, FX.RING, p.x, 0.1, p.z, 0.4, 2.6, 0, 1);
  g.banner = { text: `MERODACH ${n + 1}/${M.charges}`, t: 0.9 };
  sfx(g, "gil_gate");
  sfx(g, "gil_shot");
}
/** Satu terjangan pusaran Ea ke-n: bidik musuh (berganti sisi zig-zag agar terlihat memantul seperti pusaran Arthur). */
function gilEaDash(g: Game, n: number, draw: number) {
  const p = g.p,
    K = GIL_EA_SK.r,
    m = g.gilMero!;
  const t = lockTarget(g, K.len + 10);
  let dx = t ? t.x - p.x : Math.sin(p.yaw),
    dz = t ? t.z - p.z : Math.cos(p.yaw);
  const l0 = Math.hypot(dx, dz) || 1;
  dx /= l0;
  dz /= l0;
  // terjangan Ea LURUS (tanpa zig-zag/belok) — hanya Merodach lama yang memakai sudut zig (K.zig = 0)
  if (n > 0 && K.zig > 0) {
    const a = Math.atan2(dx, dz) + (n % 2 ? K.zig : -K.zig);
    dx = Math.sin(a);
    dz = Math.cos(a);
  }
  const len = t ? Math.min(K.len + 4, Math.max(K.len * 0.7, l0 + 4)) : K.len;
  m.dash = {
    t: 0,
    sx: p.x,
    sz: p.z,
    dx,
    dz,
    hit: [],
    landed: false,
    n,
    ea: true,
    dr: draw,
    du: K.dash,
    len,
  };
  p.yaw = Math.atan2(dx, dz);
  const left = draw + K.dash + 0.15;
  p.castT = Math.max(p.castT, left);
  p.atkT = 0;
  p.iframe = Math.max(p.iframe, left);
}
function gilMeroUpdate(g: Game, dt: number) {
  const m = g.gilMero;
  if (!m) return;
  const M = GIL_M,
    p = g.p,
    h = g.heroes[4];
  if (m.stackT > 0) {
    m.stackT = max0(m.stackT - dt);
    if (m.stackT <= 0) m.stacks = 0;
  }
  if (!m.locked && m.charges < M.charges) {
    m.win = max0(m.win - dt);
    if (m.win <= 0 && !m.dash) {
      m.locked = true;
      if (h) h.rCd = Math.max(h.rCd, M.cd);
    }
  }
  if (m.locked && h && h.rCd <= 0) {
    m.locked = false;
    m.charges = M.charges;
  }
  // jendela tekan terjangan Ea habis → sisa terjangan hangus, cooldown penuh berjalan
  if ((m.eaN ?? 0) > 0 && !m.dash) {
    m.eaWin = max0((m.eaWin ?? 0) - dt);
    if (m.eaWin <= 0 || !g.gilEaKey) {
      m.eaN = 0;
      if (h) h.rCd = Math.max(h.rCd, GIL_EA_SK.r.cd);
      gilEaConsume(g);
    }
  }
  const d = m.dash;
  if (!d) return;
  if (g.active !== 4) {
    m.dash = null;
    return;
  }
  const DR = d.dr ?? M.draw,
    DU = d.du ?? M.dash,
    LEN = d.len ?? M.len;
  const prev = d.t;
  d.t += dt;
  if (d.t < DR) return;
  const u0 = Math.max(0, Math.min(1, (prev - DR) / DU)),
    u1 = Math.min(1, (d.t - DR) / DU);
  // terjangan Ea meluncur LEMBUT (ease in-out halus), Merodach lama tetap ease-out
  const ez = (u: number) => (d.ea ? u * u * (3 - 2 * u) : 1 - (1 - u) * (1 - u));
  const e0 = ez(u0),
    e1 = ez(u1);
  const ox = d.sx + d.dx * LEN * e0,
    oz = d.sz + d.dz * LEN * e0;
  const q = constrainTerrain(g.wave, d.sx + d.dx * LEN * e1, d.sz + d.dz * LEN * e1);
  p.x = q.x;
  p.z = q.z;
  if (prev < DR) {
    if (d.ea) {
      // terjangan pusaran Ea: bor angin merah-hitam (eaStrikeFx k=1) di sepanjang jalur + topan di tubuh (eaVortexFx)
      sfx(g, "ea_drill");
      g.shake = Math.max(g.shake, 0.55);
      // bor statis di titik awal dihapus — bor kini menempel di UJUNG Ea sepanjang terjangan (eaVortexFx)
    } else {
      sfx(g, "gil_mero");
      g.shake = Math.max(g.shake, 0.35);
      addFx(g, FX.SLASH, p.x, 1.2, p.z, 0.3, 3, p.yaw, 1, d.n % 2);
    }
  }
  const W = d.ea ? GIL_EA_SK.r.w : M.w;
  for (const e of g.enemies) {
    if (e.dead || e.spawnT > 0 || d.hit.includes(e.id)) continue;
    if (kingSegDist2(e.x, e.z, ox, oz, p.x, p.z) > (W + e.r) ** 2) continue;
    d.hit.push(e.id);
    if (d.ea) {
      damage(g, e, GIL_EA_SK.r.dmg * (1 + d.n * 0.12) * gilEaMul(g), {
        c: 4,
        source: 4,
        crit: true,
      });
      bolt(g, p.x, p.y + 1.3, p.z, e.x, enemyAimY(e), e.z, 4, 0.5);
      puff(g, 4, e.x, enemyAimY(e), e.z, 26, 10);
      if (d.hit.length === 1) gilEaGain(g, GIL_EA_SK.r.gain);
    } else {
      damage(g, e, M.dmg * (1 + d.n * 0.15), { c: 1, source: 4, crit: true });
      addFx(g, FX.SLASH, e.x, enemyAimY(e), e.z, 0.35, 4 + e.r, p.yaw + 0.4, 1, d.n % 2);
    }
    puff(g, d.ea ? 4 : 1, e.x, enemyAimY(e), e.z, 24, 9);
    g.hitstop = Math.max(g.hitstop, 0.05);
    sfx(g, "gil_hit");
    if (!d.landed && !d.ea) {
      d.landed = true;
      m.stacks = Math.min(M.charges, m.stacks + 1);
      m.stackT = M.buffDur;
      g.banner = {
        text: `RESTU MERODACH — DAMAGE EA +${Math.round(m.stacks * M.eaBuff * 100)}%`,
        t: 1.3,
      };
    }
  }
  if (rnd() < dt * 40) puff(g, d.ea ? 4 : 1, p.x, 0.8, p.z, 4, 5);
  if (u1 >= 1) {
    g.shake = Math.max(g.shake, 0.5);
    if (d.ea) {
      addFx(g, FX.RING, p.x, 0.1, p.z, 0.45, 5, 0, 4);
      puff(g, 4, p.x, 1.2, p.z, 22, 9);
      const K = GIL_EA_SK.r;
      m.dash = null;
      if (d.n + 1 < K.dashes && g.gilEaKey) {
        // menunggu tekan R berikutnya (manual)
      } else {
        gilEaConsume(g);
        addFx(g, FX.RING, p.x, 0.1, p.z, 0.7, 8, 0, 4);
        g.shake = Math.max(g.shake, 0.9);
        sfx(g, "ea_boom");
      }
      return;
    }
    addFx(g, FX.SLASH, p.x, 1.4, p.z, 0.45, 6, p.yaw, 1, 1);
    addFx(g, FX.RING, p.x, 0.1, p.z, 0.5, 4, 0, 1);
    puff(g, 1, p.x, 1.2, p.z, 26, 8);
    m.dash = null;
  }
}
function gilUpdate(g: Game, dt: number, real: number) {
  const gate = g.gate;
  if (gate) {
    const elapsed = Math.min(dt, Math.max(0, gate.t));
    gate.t -= dt;
    const f = gilFocus(g),
      follow = f.e?.kind === 2 ? 1 : 1 - Math.exp(-4 * dt);
    gate.fx += (f.x - gate.fx) * follow;
    gate.fz += (f.z - gate.fz) * follow;
    gate.fy = (gate.fy ?? f.y) + (f.y - (gate.fy ?? f.y)) * follow;
    gate.acc += elapsed * (GIL_E.weapons / GIL_E.dur);
    const required =
      gate.t <= 1e-8
        ? GIL_E.weapons
        : Math.floor(((GIL_E.dur - gate.t) * GIL_E.weapons) / GIL_E.dur + 1e-8);
    const alive = g.enemies.filter((e) => !e.dead && e.spawnT <= 0),
      boss = alive.find((e) => e.kind === 2);
    while (gate.fired < required) {
      const pt = gate.portals[Math.floor(rnd() * gate.portals.length)];
      if (!pt) break;
      gate.fired++;
      gate.acc = Math.max(0, gate.acc - 1);
      const tgt = boss ?? alive[Math.floor(rnd() * alive.length)],
        a = rnd() * TAU,
        r = Math.sqrt(rnd()) * (tgt ? tgt.r * 0.8 : 9);
      const tx = (tgt?.x ?? gate.fx) + Math.cos(a) * r,
        tz = (tgt?.z ?? gate.fz) + Math.sin(a) * r;
      // bidik ke BADAN musuh: bila musuh terbang tinggi, senjata melesat ke atas mengikuti ketinggiannya
      const ty = tgt ? enemyAimY(tgt) + (rnd() - 0.5) * 0.8 : 0;
      const dx = tx - pt.x,
        dy = ty - pt.y,
        dz = tz - pt.z,
        l = Math.hypot(dx, dy, dz) || 1;
      g.blades.push({
        x: pt.x,
        y: pt.y,
        z: pt.z,
        vx: (dx / l) * GIL_E.speed,
        vy: (dy / l) * GIL_E.speed,
        vz: (dz / l) * GIL_E.speed,
        t: l / GIL_E.speed,
        v: Math.floor(rnd() * 4),
      });
      if (gate.fired % 3 === 0) sfx(g, "gil_shot");
    }
    if (gate.t <= 1e-8) g.gate = null;
  }
  for (const b of g.blades) {
    if (b.t > 0) {
      const travel = Math.min(dt, b.t);
      b.x += b.vx * travel;
      b.y += b.vy * travel;
      b.z += b.vz * travel;
      b.t -= dt;
      if (b.t <= 0) {
        if (b.y < 0.8) b.y = 0;
        areaDamage(g, b.x, b.z, b.hr ?? GIL_E.hitR, b.d ?? GIL_E.dmg, { c: 1, source: 4 });
        puff(g, 1, b.x, Math.max(0.3, b.y), b.z, 7, 6);
        g.shake = Math.max(g.shake, 0.12);
        sfx(g, "gil_hit");
      }
    } else b.t -= dt;
  }
  g.blades = g.blades.filter((b) => b.t >= -GIL_E.stuck);
  gilChainsUpdate(g, dt);
  gilBreakUpdate(g, dt);
  gilWallUpdate(g, dt);
  gilMeroUpdate(g, dt);
  gilEaSkUpdate(g, dt);
  if (g.gilScar) {
    g.gilScar.t += dt;
    if (g.gilScar.t > GIL_T.storm + 1.6) g.gilScar = null;
  }
  const ea = g.ea;
  if (ea) {
    const p = g.p;
    ea.t += real;
    p.iframe = Math.max(p.iframe, 0.2);
    const T1 = GIL_Q.rise,
      T2 = T1 + GIL_Q.spin,
      T3 = T2 + GIL_Q.strike;

    // Karakter melayang ke udara
    const rise = Math.min(1, ea.t / T1);
    p.y = GIL_Q.height * (rise * rise * (3 - 2 * rise));
    // turun pelan & berwibawa (ease-in-out selama `descend` dtk), bukan jatuh cepat
    // tetap melayang angkuh sampai SEMUA efek Ea habis (`hold`), baru turun pelan
    const TD = T3 + GIL_Q.hold;
    if (ea.t > TD) {
      const u = Math.min(1, (ea.t - TD) / GIL_Q.descend);
      p.y = GIL_Q.height * (1 - u * u * (3 - 2 * u));
    }

    // urutan baru — portal emas di antara kaki → Ea naik keluar → digenggam & diangkat → petir & badai dari
    // langit perlahan masuk ke pucuk Ea (kekuatan emas) → diam sebentar → petir emas tipis saat Ea mulai berputar → hempaskan
    const QP = gilQPhase();
    const cross = (tt: number) => ea.t >= tt && ea.t - real < tt;
    if (cross(QP.A)) {
      sfx(g, "gil_gate");
      g.shake = Math.max(g.shake, 0.3);
    }
    if (cross(QP.A + GIL_Q.portal * 0.55)) sfx(g, "king_portal");
    if (cross(QP.B)) {
      sfx(g, "gil_grab");
      g.shake = Math.max(g.shake, 0.35);
    }
    // badai mengalir (ea_gather) → pusaran emas diam = PETIR MENGGELEGAR & langit mendung (ea_thunder_big)
    // → Ea berputar makin cepat (ea_spinup) → TEMBAKAN (ea_fire). Tanpa bunyi pendek yang diulang-ulang (kesan ngelag).
    if (cross(QP.C)) {
      sfx(g, "ea_gather");
      g.shake = Math.max(g.shake, 0.6);
    }
    if (ea.t > QP.C && ea.t < QP.D)
      g.shake = Math.max(g.shake, 0.25 + (0.35 * (ea.t - QP.C)) / GIL_Q.gather);
    if (cross(QP.D)) {
      sfx(g, "gil_unlock");
      sfx(g, "ea_thunder_big");
      g.shake = Math.max(g.shake, 0.9);
    }
    if (cross(QP.E)) sfx(g, "ea_spinup");
    if (ea.t > QP.E && ea.t < QP.F)
      g.shake = Math.max(g.shake, 0.2 + (0.5 * (ea.t - QP.E)) / GIL_Q.spinUp);
    // Ea diarahkan → titik hantaman LURUS searah bidikan Ea (target terkunci di depan, jarak dibatasi)
    if (ea.t >= T2 - 0.5 && !ea.aimed) {
      ea.aimed = true;
      const tg = lockTarget(g, 40);
      let dx = tg ? tg.x - p.x : Math.sin(p.yaw),
        dz = tg ? tg.z - p.z : Math.cos(p.yaw);
      const l = Math.hypot(dx, dz) || 1;
      dx /= l;
      dz /= l;
      const D = tg ? Math.max(GIL_Q.reachMin, Math.min(GIL_Q.reach, l)) : GIL_Q.reach;
      p.yaw = Math.atan2(dx, dz);
      const q = constrainTerrain(g.wave, p.x + dx * D, p.z + dz * D);
      ea.gx = q.x;
      ea.gz = q.z;
    }
    const gx = ea.gx ?? ea.x,
      gz = ea.gz ?? ea.z;
    if (ea.t >= T2 && ea.t - real < T2) {
      const rupture = addFx(g, FX.RUPTURE, gx, 0, gz, GIL_Q.strike + 2, 1, 0, 4);
      rupture.x2 = p.x;
      rupture.y2 = p.y + 3.8;
      rupture.z2 = p.z;
      ea.rup = rupture;
      g.shake = Math.max(g.shake, 0.6);
      sfx(g, "ea_fire");
    }
    // sambaran pelepasan selalu menempel ke Ea (tidak tertinggal di udara saat Gilgamesh turun)
    if (ea.rup) {
      ea.rup.x2 = p.x;
      ea.rup.y2 = p.y + 3.8;
      ea.rup.z2 = p.z;
    }

    if (ea.t >= T3 && !ea.boom) {
      ea.boom = true;
      areaDamage(g, gx, gz, ARENA_R * 2.2, GIL_Q.nuke * gilEaMul(g), {
        c: 4,
        source: 4,
        crit: true,
      });
      gilEaConsume(g);
      addFx(g, FX.CRACKS, gx, 0, gz, GIL_Q.hold, 1, rnd() * 6, 4);
      // DoT listrik merah — kini habis BERSAMAAN dengan efek lain (sebelum Gilgamesh turun); damage/tik dinaikkan agar total sama
      g.zones.push({
        x: gx,
        z: gz,
        r: 15,
        t: GIL_Q.hold,
        tick: (0.4 * GIL_Q.hold) / 4.5,
        interval: (0.4 * GIL_Q.hold) / 4.5,
        dmg: 75,
        c: 4,
        source: 4,
      });

      addFx(g, FX.DOME, gx, 0, gz, 1.2, 22, 0, 4);
      addFx(g, FX.RING, gx, 0.1, gz, 1, ARENA_R + 4, 0, 4);
      sched(g, 0.2, () => addFx(g, FX.RING, gx, 0.1, gz, 1.1, ARENA_R + 8, 0, 6));
      addFx(g, FX.ERUPTION, gx, 0, gz, 1, 14, 0, 4);
      puff(g, 4, gx, 1, gz, 160, 22);
      puff(g, 2, gx, 3, gz, 90, 14);
      g.shake = 1.6;
      g.banner = { text: "ENUMA ELISH", t: 2 };
      sfx(g, "ea_boom");
    }

    if (ea.t >= T3 + GIL_Q.hold + GIL_Q.descend + 0.15) {
      g.ea = null;
      p.y = 0;
      p.castT = 0;
      const h = g.heroes[4];
      if (h) h.qT = 0;
    }
  }
}

// waves
// Arthur Pendragon
function arthurAttack(g: Game) {
  const p = g.p;
  const s = p.atkStep;
  lockTarget(g, 10);
  const sin = Math.sin(p.yaw);
  const cos = Math.cos(p.yaw);
  const dmgs = [ARTHUR_ATK.dmg1, ARTHUR_ATK.dmg2, ARTHUR_ATK.dmg3, ARTHUR_ATK.dmg4];
  const dmg = dmgs[s] ?? 140;
  const fin = s === 3;
  const unsealed = (g.arthurBuffT ?? 0) > 0;
  const elem = unsealed ? 1 : 5; // 1 = Holy Gold saat segel dibuka, 5 = Emerald Wind saat tersegel

  if (!fin) {
    meleeArc(g, 6.2, 0.9, dmg * (unsealed ? 1.45 : 1), { c: elem, source: 5 });
    addFx(g, FX.SLASH, p.x, p.y + 1.1, p.z, 0.28, 5.8, p.yaw + (s === 1 ? -0.3 : 0.3), elem, s % 2);
    puff(g, elem, p.x + sin * 2.5, p.y + 1.1, p.z + cos * 2.5, 12, 6);
    sfx(g, unsealed ? "arthur_holy_slash" : "arthur_slash");
  } else {
    // Strike Air Finisher
    const blastX = p.x + sin * 6,
      blastZ = p.z + cos * 6;
    areaDamage(g, blastX, blastZ, 4.8, dmg * (unsealed ? 1.45 : 1), { c: elem, source: 5 });
    addFx(g, FX.THRUST, p.x, p.y + 1.2, p.z, 0.4, 11, p.yaw, elem, 2);
    addFx(g, FX.RING, blastX, 0.1, blastZ, 0.5, 5.0, 0, elem);
    puff(g, elem, blastX, 1.2, blastZ, 30, 9);
    g.shake = Math.max(g.shake, 0.4);
    sfx(g, unsealed ? "arthur_holy_boom" : "arthur_finisher");
  }
  p.x += sin * 0.4;
  p.z += cos * 0.4;
}

function arthurSkill(g: Game) {
  // INVISIBLE AIR — STRIKE AIR CHARGE: Arthur menerjang lurus menusuk JAUH ke depan.
  // Satu pusaran angin PANJANG yang terus memanjang searah tusukan (tidak lagi ditumpuk di satu titik):
  // terjangan menembus target, lalu bor angin yang sama melesat lebih jauh lagi dari ujung terjangan.
  const p = g.p;
  const h = g.heroes[5];
  if (!h) return;
  const c = ARTHUR_E;
  const unsealed = (g.arthurBuffT ?? 0) > 0;
  // segel juga terkumpul dari skill E (biar Excalibur lebih cepat terbuka)
  if (!unsealed) arthurAddSeals(g, ARTHUR_SEAL.fromE);
  h.eT = c.dur;
  g.arthurSpeedT = c.buffDur;
  p.castT = c.windup + c.dash;
  p.atkT = 0;
  p.iframe = Math.max(p.iframe, c.windup + c.dash + 0.15);
  const elem = unsealed ? 1 : 5;
  // bidik ke target terdekat di depan, tapi jarak terjangan SELALU penuh (menembus, tidak berhenti di target)
  const t = lockTarget(g, c.len + c.waveLen);
  if (t) p.yaw = Math.atan2(t.x - p.x, t.z - p.z);
  const sin = Math.sin(p.yaw),
    cos = Math.cos(p.yaw);
  const x0 = p.x,
    z0 = p.z;
  const end = constrainTerrain(g.wave, x0 + sin * c.len, z0 + cos * c.len);
  const far = constrainTerrain(g.wave, end.x + sin * c.waveLen, end.z + cos * c.waveLen);
  const real = Math.hypot(end.x - x0, end.z - z0),
    total = Math.hypot(far.x - x0, far.z - z0);
  sfx(g, "arthur_air");
  // 1) ancang-ancang: angin terhisap ke bilah
  addFx(g, FX.RING, x0, 0.1, z0, 0.3, 2.4, 0, elem);
  puff(g, elem, x0, 1, z0, 14, 4);
  // 2) terjangan: maju bertahap, musuh di jalur tersedot ke poros pusaran
  const T0 = c.windup,
    STEPS = 14,
    hit = new Set<number>();
  for (let i = 1; i <= STEPS; i++)
    sched(g, T0 + (i / STEPS) * c.dash, () => {
      if (g.active !== 5) return;
      const k = i / STEPS;
      const pos = constrainTerrain(g.wave, x0 + (end.x - x0) * k, z0 + (end.z - z0) * k);
      p.x = pos.x;
      p.z = pos.z;
      for (const e of g.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        if (d2(e.x, e.z, p.x, p.z) > (c.w + e.r) ** 2) continue;
        if (e.kind !== 2) {
          const pp = constrainTerrain(g.wave, e.x + (p.x - e.x) * 0.35, e.z + (p.z - e.z) * 0.35);
          e.x = pp.x;
          e.z = pp.z;
        }
        if (hit.has(e.id)) continue;
        hit.add(e.id);
        damage(g, e, c.dmg * 0.55, { c: elem, source: 5, slow: 1.5 });
      }
      if (i % 2 === 0) addFx(g, FX.RING, p.x, 0.1, p.z, 0.35, c.w * 0.9, 0, elem);
      puff(g, elem, p.x + sin * 1.6, 1.0, p.z + cos * 1.6, 6, 5);
    });
  addFx(g, FX.THRUST, x0, 1.1, z0, T0 + c.dash + 0.2, real, p.yaw, elem, 2);
  // SATU bor angin panjang: memanjang dari titik awal sampai ujung terjauh (terjangan + gelombang lanjutan)
  const reachT = T0 + c.dash + c.waveTime;
  const drill = addFx(g, FX.WINDDRILL, x0, 1.1, z0, reachT + 0.55, c.w * 1.2, p.yaw, elem, reachT);
  drill.x2 = far.x;
  drill.z2 = far.z;
  // 3) akhir terjangan: AoE sepanjang jalur terjangan
  sched(g, T0 + c.dash + 0.05, () => {
    if (g.active !== 5) return;
    lineDamage(g, x0, z0, end.x, end.z, c.w, c.dmg * 0.45, { c: elem, source: 5, slow: 2 });
    addFx(g, FX.SLASH, end.x, 1.3, end.z, 0.35, 6, p.yaw, elem, 0);
    puff(g, elem, end.x, 1.2, end.z, 20, 8);
    g.shake = Math.max(g.shake, 0.4);
    sfx(g, "arthur_dash_slash");
  });
  // 4) bor angin terus melesat lebih jauh: damage mengikuti ujung bor (berurutan, bukan menumpuk)
  const WS = 6;
  for (let i = 1; i <= WS; i++)
    sched(g, T0 + c.dash + (i / WS) * c.waveTime, () => {
      const k0 = (i - 1) / WS,
        k1 = i / WS;
      const ax = end.x + (far.x - end.x) * k0,
        az = end.z + (far.z - end.z) * k0;
      const bx = end.x + (far.x - end.x) * k1,
        bz = end.z + (far.z - end.z) * k1;
      lineDamage(g, ax, az, bx, bz, c.waveW, (c.waveDmg / WS) * 1.6, {
        c: elem,
        source: 5,
        slow: 2,
      });
      addFx(g, FX.RING, bx, 0.1, bz, 0.4, c.waveW * (0.9 + k1 * 0.4), 0, elem);
      puff(g, elem, bx, 1.1, bz, 8, 6);
    });
  // 5) ujung terjauh: ledakan pusaran angin
  sched(g, reachT + 0.05, () => {
    areaDamage(g, far.x, far.z, c.r, c.dmg * 0.6, { c: elem, source: 5 });
    addFx(g, FX.RING, far.x, 0.1, far.z, 0.5, c.r, 0, elem);
    addFx(g, FX.RING, far.x, 0.1, far.z, 0.35, c.r * 0.6, 0, 6);
    puff(g, elem, far.x, 1.2, far.z, 30, 9);
    g.shake = Math.max(g.shake, 0.45);
    sfx(g, "arthur_air_burst");
  });
  void total;
  // Saat Excalibur aktif (segel terbuka): E bisa di-spam selama durasi pedang Excalibur belum habis
  if (unsealed) h.eCd = c.spamCd;
}

function arthurSeal(g: Game) {
  const p = g.p;
  const h = g.heroes[5];
  if (!h) return;
  // 3x dash beruntun ("sing sing sing"), cooldown penuh baru jalan setelah dash ke-3
  const n = (g.arthurSealN ?? 0) + 1;
  const last = n >= 3;
  const gold = last || (g.arthurBuffT ?? 0) > 0; // emas di dash ke-3 atau setelah Excalibur
  g.arthurSealN = last ? 0 : n;
  g.arthurSealT = last ? 0 : 3;
  h.rCd = last ? (HEROES[5]?.rCd ?? 8) : 0.3;
  p.castT = 0.25;
  p.atkT = 0;
  p.iframe = Math.max(p.iframe, 0.4);

  const t = lockTarget(g, 18);
  const sin = Math.sin(p.yaw);
  const cos = Math.cos(p.yaw);
  // tembus 2.5 m melewati target, jadi dash berikutnya balik menebas lagi
  const len = t ? Math.min(Math.hypot(t.x - p.x, t.z - p.z) + 2.5, 12) : 8;
  const startX = p.x,
    startZ = p.z;
  const dest = constrainTerrain(g.wave, startX + sin * len, startZ + cos * len);

  addFx(g, FX.THRUST, startX, 1.1, startZ, 0.3, len, p.yaw, gold ? 1 : 5);
  sfx(g, "arthur_seal");

  const hit = new Set<number>();
  const STEPS = 6;
  for (let i = 1; i <= STEPS; i++) {
    sched(g, i * 0.03, () => {
      const k = i / STEPS;
      const pos = constrainTerrain(
        g.wave,
        startX + (dest.x - startX) * k,
        startZ + (dest.z - startZ) * k,
      );
      p.x = pos.x;
      p.z = pos.z;
      puff(g, gold ? 1 : 5, p.x, 1.0, p.z, 4, 3);
      // tebas semua musuh yang dilewati jalur dash
      for (const e of g.enemies) {
        if (e.dead || e.spawnT > 0 || hit.has(e.id)) continue;
        if (d2(e.x, e.z, p.x, p.z) > (2.2 + e.r) ** 2) continue;
        hit.add(e.id);
        e.shredT = Math.max(e.shredT, ARTHUR_R.shredDur);
        if (e.shield > 0) e.shield = Math.max(0, e.shield * 0.5);
        damage(g, e, ARTHUR_R.dmg * (last ? ARTHUR_R.lastMul : 1), { c: gold ? 1 : 5, source: 5 });
        addFx(g, FX.SLASH, e.x, e.r + 0.6, e.z, 0.25, 3.5, p.yaw + Math.PI * 0.5, gold ? 1 : 5);
        puff(g, gold ? 1 : 5, e.x, e.r, e.z, 12, 6);
      }
    });
  }

  sched(g, STEPS * 0.03, () => {
    addFx(g, FX.RING, p.x, 0.1, p.z, 0.45, last ? 6 : 3.5, 0, gold ? 1 : 5);
    if (last) {
      addFx(g, FX.SIGIL, p.x, 0, p.z, 1.0, 4.5, 0, 1);
      puff(g, 1, p.x, 1.2, p.z, 35, 8);
      g.shake = Math.max(g.shake, 0.5);
      sfx(g, "arthur_seal_break");
    } else {
      g.shake = Math.max(g.shake, 0.2);
    }
  });
  // Segel Excalibur: tiap dash = 1 ksatria Meja Bundar menyetujui pelepasan segel
  arthurAddSeals(g, 1);
}

/** tambah segel Excalibur (dari Seal Thirteen atau skill E). */
function arthurAddSeals(g: Game, n: number) {
  const p = g.p;
  const before = g.arthurSeals ?? 0;
  if (before >= ARTHUR_SEAL.need || n <= 0) return;
  const now = Math.min(ARTHUR_SEAL.need, before + n);
  g.arthurSeals = now;
  const knight = ARTHUR_SEAL.knights[now - 1] ?? "Ksatria";
  if (now >= ARTHUR_SEAL.need) {
    g.banner = { text: "SEAL THIRTEEN — DECISION START! EXCALIBUR SIAP DILEPASKAN", t: 2 };
    sched(g, 0.18, () => {
      addFx(g, FX.SIGIL, p.x, 0.05, p.z, 1.6, 6, 0, 1, 1);
      addFx(g, FX.RING, p.x, 0.1, p.z, 0.8, 9, 0, 1);
      puff(g, 1, p.x, 1.6, p.z, 60, 10);
      sfx(g, "excal_unseal");
    });
  } else g.banner = { text: `SEGEL ${now}/${ARTHUR_SEAL.need} — ${knight} menyetujui`, t: 1.1 };
}

function arthurBurst(g: Game) {
  const p = g.p;
  const h = g.heroes[5];
  if (!h) return;
  if ((g.arthurSeals ?? 0) < ARTHUR_SEAL.need) return;
  g.arthurSeals = 0; // segel dipakai habis untuk melepaskan Excalibur
  h.qCd = HEROES[5]?.qCd ?? 12;
  h.qT = 2.4; // selama qT > 0 Arthur DIAM di tempat (lihat arthurLocked)
  p.castT = 2.4;
  p.atkT = 0;
  p.iframe = Math.max(p.iframe, 2.4);

  // Kunci target, prioritas BOSS
  const t0 = lockTarget(g, ARTHUR_Q.range);
  g.arthurLock = t0 ? t0.id : -1;

  // TAHAP 1: Rapal mantera — lingkaran segel emas + pilar cahaya pelancaran di tubuh Arthur (belum ada ledakan)
  g.banner = { text: "Thirteen fangs unsealed... Release: EXCALIBUR!", t: 2.2 };
  addFx(g, FX.SIGIL, p.x, 0.05, p.z, 1.3, 5.0, 0, 1, 1);
  addFx(g, FX.BEAM, p.x, 0, p.z, 1.15, 2.6, 0, 1);
  addFx(g, FX.RING, p.x, 0.1, p.z, 1.1, 6, 0, 1);
  sched(g, 0.45, () => addFx(g, FX.RING, p.x, 0.12, p.z, 0.9, 4.5, 0, 6));
  puff(g, 1, p.x, 1.4, p.z, 26, 2.4);
  sfx(g, "excal_charge");
  // selama merapal, aura Excalibur MELEMPAR musuh yang mendekat (Arthur tidak bisa dikeroyok saat diam).
  for (let i = 0; i < 4; i++) sched(g, i * 0.3, () => exRepel(g, EX_REPEL_R, 6, 0.04, i === 0));

  // TAHAP 2: Tebasan — pancaran cahaya lurus yang MENYERET semua musuh (kecuali World Boss) sampai ke ujungnya,
  // lalu SATU ledakan megah di ujung pancaran. Ledakan selalu terjadi jauh di depan supaya tidak menutupi pandangan.
  sched(g, 1.1, () => {
    const locked = g.enemies.find((e) => e.id === g.arthurLock && !e.dead);
    const tgt = locked ?? lockTarget(g, ARTHUR_Q.range);
    // bidik ulang saat dilepas — World Boss yang dikunci tetap prioritas, selain itu pilih arah
    // yang MENGENAI MUSUH PALING BANYAK (boss bernilai lebih), bukan sekadar musuh yang dikunci 1 detik lalu.
    const best = tgt && tgt.kind === 2 && tgt.boss >= 3 ? null : exBestYaw(g);
    if (best !== null) p.yaw = best;
    else if (tgt) p.yaw = Math.atan2(tgt.x - p.x, tgt.z - p.z);
    // musuh yang menempel di sekitar Arthur terlempar oleh hempasan Excalibur (sekaligus kena damage)
    exRepel(g, EX_REPEL_R + 2, 9, 0.35, true);
    const sin = Math.sin(p.yaw);
    const cos = Math.cos(p.yaw);
    const worldTgt = tgt && tgt.kind === 2 && tgt.boss >= 3 ? tgt : null;
    const tgtDist = tgt ? Math.hypot(tgt.x - p.x, tgt.z - p.z) : 0;
    // ujung pancaran: minimal EX_MIN_REACH di depan Arthur (dibatasi tepi arena)
    const want = Math.min(ARTHUR_Q.range, Math.max(EX_MIN_REACH, worldTgt ? tgtDist : tgtDist + 6));
    const end = constrainTerrain(g.wave, p.x + sin * want, p.z + cos * want);
    const reach = Math.max(4, Math.hypot(end.x - p.x, end.z - p.z));

    p.atkStep = 3;
    g.arthurBuffT = ARTHUR_Q.buffDur;

    addFx(g, FX.SLASH, p.x, p.y + 1.3, p.z, 0.5, 10.0, p.yaw, 1);
    const fx = addFx(
      g,
      FX.EXCALIBEAM,
      p.x,
      1.3,
      p.z,
      1.1,
      ARTHUR_Q.width * 0.5,
      p.yaw,
      1,
      EX_DRAG_T,
    );
    sfx(g, "excal_beam");
    fx.x2 = p.x + sin * (reach + 2);
    fx.z2 = p.z + cos * (reach + 2);
    addFx(g, FX.RING, p.x, 1.3, p.z, 0.6, 5, 0, 6);
    g.shake = Math.max(g.shake, 0.7);
    sfx(g, "excal_shine");

    // musuh di jalur cahaya kena damage, lalu musuh biasa & mini boss ikut terseret sampai ujung pancaran
    const dragged: { e: Enemy; x0: number; z0: number; ox: number; oz: number }[] = [];
    for (const e of g.enemies) {
      if (e.dead) continue;
      const dx = e.x - p.x,
        dz = e.z - p.z;
      const along = dx * sin + dz * cos;
      // musuh yang baru muncul (masih animasi spawn) tetap kena — sebelumnya mereka lolos.
      if (
        e.spawnT > 0 &&
        along >= -1 &&
        along <= reach + 3 &&
        Math.abs(dx * cos - dz * sin) <= ARTHUR_Q.width * 0.5 + e.r
      )
        e.spawnT = 0;
      if (e.spawnT > 0) continue;
      const side = Math.abs(dx * cos - dz * sin);
      if (along < -1 || along > reach + 3 || side > ARTHUR_Q.width * 0.5 + e.r) continue;
      damage(g, e, ARTHUR_Q.nuke * 0.2, { c: 1, source: 5 });
      if (e.dead || (e.kind === 2 && e.boss >= 3)) continue;
      const a = Math.random() * Math.PI * 2,
        rr = Math.random() * 2.2;
      dragged.push({ e, x0: e.x, z0: e.z, ox: Math.cos(a) * rr, oz: Math.sin(a) * rr });
    }
    const STEPS = 10;
    for (let i = 1; i <= STEPS; i++) {
      sched(g, (EX_DRAG_T * i) / STEPS, () => {
        const u = i / STEPS,
          ee = 1 - (1 - u) * (1 - u);
        for (const d of dragged) {
          if (d.e.dead) continue;
          const pos = constrainTerrain(
            g.wave,
            d.x0 + (end.x + d.ox - d.x0) * ee,
            d.z0 + (end.z + d.oz - d.z0) * ee,
          );
          d.e.x = pos.x;
          d.e.z = pos.z;
          d.e.hitT = Math.max(d.e.hitT, 0.2);
          if (i % 3 === 0) puff(g, 1, d.e.x, 1, d.e.z, 2, 0.6);
        }
      });
    }

    // TAHAP 3: SATU ledakan cahaya emas di ujung pancaran (atau tepat di World Boss yang dikunci)
    sched(g, EX_DRAG_T + 0.04, () => {
      const still = worldTgt && !worldTgt.dead ? worldTgt : null;
      const hitX = still ? still.x : end.x;
      const hitZ = still ? still.z : end.z;
      const B = ARTHUR_Q.blast;

      addFx(g, FX.EXBLAST, hitX, 0, hitZ, 2.6, B, 0, 1);
      addFx(g, FX.BEAM, hitX, 0, hitZ, 1.8, 7.0, 0, 1);
      addFx(g, FX.SIGIL, hitX, 0.06, hitZ, 2.4, B * 0.8, 0, 1, 1);
      addFx(g, FX.RING, hitX, 0.1, hitZ, 1.1, B * 1.3, 0, 1);
      sched(g, 0.18, () => addFx(g, FX.RING, hitX, 0.15, hitZ, 1.0, B * 1.7, 0, 6));
      sched(g, 0.36, () => addFx(g, FX.RING, hitX, 0.2, hitZ, 1.2, B * 2.1, 0, 1));
      addFx(g, FX.DOME, hitX, 0, hitZ, 1.3, B, 0, 1);
      puff(g, 1, hitX, 2.2, hitZ, 160, B * 1.4);
      g.shake = Math.max(g.shake, 2.2);
      sfx(g, "excal_boom");

      // ledakan mengenai SEMUA musuh di radius ledakan DAN di sepanjang jalur pancaran — termasuk musuh yang
      // terlambat terseret, masih spawn, atau baru masuk jalur, jadi tidak ada lagi yang lolos karena "meledak duluan".
      const hitIds = new Set<number>();
      for (const e of g.enemies) {
        if (e.dead) continue;
        const inBlast = d2(hitX, hitZ, e.x, e.z) <= (B + e.r) * (B + e.r);
        const inLane =
          kingSegDist2(e.x, e.z, p.x, p.z, hitX, hitZ) <= (ARTHUR_Q.width * 0.5 + e.r) ** 2;
        if (!inBlast && !inLane) continue;
        if (e.spawnT > 0) e.spawnT = 0;
        hitIds.add(e.id);
        damage(g, e, inBlast ? ARTHUR_Q.nuke : ARTHUR_Q.nuke * 0.6, { c: 1, source: 5 });
        // yang selamat terpental keluar dari pusat ledakan
        if (!e.dead && !(e.kind === 2 && e.boss >= 3)) {
          const dx = e.x - hitX,
            dz = e.z - hitZ,
            l = Math.hypot(dx, dz) || 1;
          const pos = constrainTerrain(g.wave, e.x + (dx / l) * 4, e.z + (dz / l) * 4);
          e.x = pos.x;
          e.z = pos.z;
          e.hitT = Math.max(e.hitT, 0.3);
        }
      }
    });
  });
}

/** Excalibur: jarak minimum ujung pancaran & lama musuh terseret sebelum meledak. */
const EX_MIN_REACH = 20;
const EX_DRAG_T = 0.42;
/** radius aura Excalibur yang melempar musuh mendekat saat Arthur merapal. */
const EX_REPEL_R = 6.5;
/** Lempar musuh di sekitar Arthur keluar (World Boss tidak ikut terlempar, hanya kena damage). */
function exRepel(g: Game, r: number, push: number, dmgFrac: number, fx: boolean) {
  const p = g.p;
  let any = false;
  for (const e of g.enemies) {
    if (e.dead) continue;
    const dx = e.x - p.x,
      dz = e.z - p.z,
      l = Math.hypot(dx, dz);
    if (l > r + e.r) continue;
    any = true;
    if (e.spawnT > 0) e.spawnT = 0;
    if (dmgFrac > 0) damage(g, e, ARTHUR_Q.nuke * dmgFrac, { c: 1, source: 5 });
    if (e.dead || (e.kind === 2 && e.boss >= 3)) continue;
    const ux = l > 0.01 ? dx / l : Math.sin(p.yaw),
      uz = l > 0.01 ? dz / l : Math.cos(p.yaw);
    const dist = Math.max(push, r + 1.5 - l);
    const pos = constrainTerrain(g.wave, e.x + ux * dist, e.z + uz * dist);
    e.x = pos.x;
    e.z = pos.z;
    e.wind = 0;
    e.hitT = Math.max(e.hitT, 0.3);
    puff(g, 1, e.x, 1, e.z, 6, 3);
  }
  if (fx || any) {
    addFx(g, FX.RING, p.x, 0.12, p.z, 0.45, r, 0, 1);
    addFx(g, FX.DOME, p.x, 0, p.z, 0.35, r * 0.7, 0, 1);
  }
}
/** Arah tebasan terbaik: scan 36 arah, skor = jumlah musuh di dalam jalur pancaran (boss ×4). null bila tidak ada. */
function exBestYaw(g: Game): number | null {
  const p = g.p,
    half = ARTHUR_Q.width * 0.5,
    R = ARTHUR_Q.range + 3;
  let best = 0,
    yaw: number | null = null;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU,
      s = Math.sin(a),
      c = Math.cos(a);
    let score = 0;
    for (const e of g.enemies) {
      if (e.dead) continue;
      const dx = e.x - p.x,
        dz = e.z - p.z,
        along = dx * s + dz * c;
      if (along < 0 || along > R || Math.abs(dx * c - dz * s) > half + e.r) continue;
      score += (e.kind === 2 ? 4 : 1) * (1 - along / (R * 3));
    }
    if (score > best) {
      best = score;
      yaw = a;
    }
  }
  return yaw;
}

// waves
// Ghost (common) & Ali (shielder)
/** Musuh yang berada di dalam garis (lebar w) dari a ke b. */
function lineDamage(
  g: Game,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  w: number,
  base: number,
  o: HitOpt,
) {
  let n = 0;
  for (const e of g.enemies) {
    if (e.dead) continue;
    if (kingSegDist2(e.x, e.z, ax, az, bx, bz) <= (w + e.r) * (w + e.r)) {
      damage(g, e, base, o);
      n++;
    }
  }
  return n;
}
const GHOST_HIT: HitOpt = { c: 6, source: GHOST_HERO };
/** Pengali damage Ghost: buff Kapak (+40% SEMUA senjata). */
const ghostMul = (g: Game) => (g.ghostRage > 0 ? 1 + GHOST.rage.dmg : 1);
function ghostAttack(g: Game, s: number) {
  const p = g.p,
    w = g.ghostW;
  const rage = g.ghostRage > 0;
  const base = (GHOST.atk[w]?.[s] ?? 34) * ghostMul(g);
  const fin = s === 3;
  const col = GHOST.color[w] ?? 6;
  const sin = Math.sin(p.yaw),
    cos = Math.cos(p.yaw);
  if (w === 0) {
    // PEDANG: tebasan cepat kanan → kiri → naik, tiap tebasan melepas bilah sabit kecil; combo 4 = lompatan tebasan silang
    faceTarget(g, 7);
    meleeArc(g, GHOST.range[0], fin ? 1.5 : 1.15, base, GHOST_HIT);
    if (!fin) {
      const tilt = s === 0 ? 0.3 : s === 1 ? -0.3 : 0;
      addFx(g, FX.SLASH, p.x, p.y + 1, p.z, 0.26, 4.6, p.yaw + tilt, col, s % 2);
      addFx(g, FX.SLASH, p.x, p.y + 1.1, p.z, 0.22, 3.8, p.yaw + tilt, 6, 1 - (s % 2));
      lineDamage(g, p.x, p.z, p.x + sin * 7, p.z + cos * 7, 1.0, base * 0.35, GHOST_HIT);
      addFx(
        g,
        FX.CRESCENT,
        p.x + sin * 0.6,
        p.y + (s === 2 ? 1.4 : 1),
        p.z + cos * 0.6,
        0.32,
        1.6,
        p.yaw,
        col,
        7,
      );
    } else {
      addFx(g, FX.SLASH, p.x, p.y + 1.1, p.z, 0.32, 5.4, p.yaw + 0.6, col, 0);
      addFx(g, FX.SLASH, p.x, p.y + 1.0, p.z, 0.32, 5.4, p.yaw - 0.6, 6, 1);
      lineDamage(g, p.x, p.z, p.x + sin * 12, p.z + cos * 12, 1.6, base * 0.8, GHOST_HIT);
      addFx(g, FX.CRESCENT, p.x + sin, p.y + 1.1, p.z + cos, 0.5, 2.8, p.yaw, col, 12);
      sched(g, 0.06, () =>
        addFx(g, FX.CRESCENT, p.x + sin, p.y + 0.8, p.z + cos, 0.5, 2.4, p.yaw, 6, 11),
      );
      g.shake = Math.max(g.shake, 0.3);
    }
    puff(g, col, p.x + sin * 2, p.y + 1, p.z + cos * 2, fin ? 16 : 8, 5);
    sfx(g, fin ? "ghost_heavy" : "ghost_slash");
    p.x += sin * 0.45;
    p.z += cos * 0.45;
  } else if (w === 1) {
    // PANAH LASER: tembakan cahaya menembus; combo 4 = 3 panah menyebar.
    // Saat buff Hujan Panah aktif: damage naik drastis, SELALU KRITIKAL & menembus semua musuh di garis.
    const t = lockTarget(g, GHOST.range[1]);
    const buff = (g.ghostBowT ?? 0) > 0;
    const dmg = base * (buff ? 1 + GHOST.skills[1].buffDmg : 1);
    const hit: HitOpt = buff ? { ...GHOST_HIT, crit: true } : GHOST_HIT;
    const shots = fin ? [-0.16, 0, 0.16] : buff ? [-0.05, 0.05] : [0];
    for (const off of shots) {
      const a = p.yaw + off;
      const len =
        t && Math.abs(off) < 0.1 && !buff ? Math.hypot(t.x - p.x, t.z - p.z) : GHOST.range[1];
      const ex = p.x + Math.sin(a) * len,
        ez = p.z + Math.cos(a) * len;
      const f = addFx(
        g,
        FX.LASER,
        p.x + Math.sin(a) * 0.6,
        p.y + 1.3,
        p.z + Math.cos(a) * 0.6,
        buff ? 0.2 : 0.14,
        buff ? 0.16 : fin ? 0.1 : 0.07,
        a,
        col,
      );
      f.x2 = ex;
      f.y2 = p.y + 1.1;
      f.z2 = ez;
      if (buff || fin) {
        lineDamage(
          g,
          p.x,
          p.z,
          ex,
          ez,
          buff ? 1.0 : 0.7,
          buff ? (dmg / shots.length) * 1.4 : dmg,
          hit,
        );
      } else {
        let best: Enemy | null = null,
          bd = Infinity;
        for (const e of g.enemies) {
          if (e.dead || e.spawnT > 0) continue;
          if (kingSegDist2(e.x, e.z, p.x, p.z, ex, ez) > (0.6 + e.r) ** 2) continue;
          const d = d2(p.x, p.z, e.x, e.z);
          if (d < bd) {
            bd = d;
            best = e;
          }
        }
        if (best) {
          damage(g, best, dmg, hit);
          puff(g, col, best.x, best.r, best.z, 6, 3);
        }
      }
    }
    if (buff) puff(g, 1, p.x + sin, p.y + 1.3, p.z + cos, 6, 3);
    sfx(g, buff ? "ghost_arrow_cursed" : "ghost_arrow");
  } else if (w === 2) {
    // TOMBAK: tusuk, tusuk ganda, sapuan memutar, lalu tusukan naga beruntun yang maju
    faceTarget(g, 9);
    const len = GHOST.range[2] + (fin ? 2 : 0);
    if (s === 2) {
      meleeArc(g, 5, Math.PI, base, GHOST_HIT);
      addFx(g, FX.SLASH, p.x, p.y + 1, p.z, 0.34, 5, p.yaw, col, 3);
      addFx(g, FX.RING, p.x, 0.1, p.z, 0.3, 5, 0, col);
    } else {
      lineDamage(g, p.x, p.z, p.x + sin * len, p.z + cos * len, fin ? 1.3 : 0.9, base, GHOST_HIT);
      addFx(g, FX.THRUST, p.x, p.y + 1.1, p.z, fin ? 0.36 : 0.24, len, p.yaw, col, fin ? 3 : s);
      if (s === 1)
        sched(g, 0.1, () => {
          lineDamage(g, p.x, p.z, p.x + sin * len, p.z + cos * len, 0.9, base * 0.5, GHOST_HIT);
          addFx(g, FX.THRUST, p.x, p.y + 1.25, p.z, 0.2, len, p.yaw + 0.05, 6, 0);
        });
      if (fin)
        for (let i = 1; i <= 3; i++)
          sched(g, i * 0.07, () => {
            lineDamage(g, p.x, p.z, p.x + sin * len, p.z + cos * len, 1.1, base * 0.3, GHOST_HIT);
            addFx(
              g,
              FX.THRUST,
              p.x,
              p.y + 0.9 + i * 0.12,
              p.z,
              0.2,
              len,
              p.yaw + (i % 2 ? 0.07 : -0.07),
              i % 2 ? 6 : col,
              0,
            );
          });
      puff(g, col, p.x + sin * len, 1.1, p.z + cos * len, fin ? 16 : 8, 4);
    }
    sfx(g, "ghost_slash");
    const step = fin ? 1.4 : 0.55;
    const pos = constrainTerrain(g.wave, p.x + sin * step, p.z + cos * step);
    p.x = pos.x;
    p.z = pos.z;
  } else {
    // KAPAK (paling sakit): ayunan berat yang mengguncang tanah; combo 4 = lompatan hantaman raksasa
    faceTarget(g, 6);
    const n = meleeArc(
      g,
      GHOST.range[3] + (fin ? 1 : 0),
      fin ? 1.8 : 1.4,
      base,
      fin ? { ...GHOST_HIT, slow: 1.5 } : GHOST_HIT,
    );
    addFx(g, FX.SLASH, p.x, p.y + (fin ? 0.6 : 1), p.z, 0.34, fin ? 5.8 : 5, p.yaw, col, s % 2);
    addFx(
      g,
      FX.SLASH,
      p.x,
      p.y + (fin ? 0.5 : 0.9),
      p.z,
      0.3,
      fin ? 5 : 4.2,
      p.yaw,
      1,
      1 - (s % 2),
    );
    if (rage && n) heal(g, g.maxHp * GHOST.rage.heal * Math.min(3, n));
    const bx = p.x + sin * 2.2,
      bz = p.z + cos * 2.2;
    if (fin) {
      areaDamage(g, bx, bz, 4.2, base * 0.6, { ...GHOST_HIT, slow: 1.5 });
      addFx(g, FX.QUAKE, bx, 0.05, bz, 0.9, 5, p.yaw, col);
      addFx(g, FX.RING, bx, 0.1, bz, 0.5, 5, 0, col);
      addFx(g, FX.ERUPTION, bx, 0, bz, 0.6, 3.2, 0, 4);
      g.shake = Math.max(g.shake, 0.6);
      g.hitstop = Math.max(g.hitstop, 0.04);
      puff(g, 7, bx, 0.3, bz, 28, 8);
    } else {
      addFx(g, FX.QUAKE, bx, 0.05, bz, 0.5, 2.6, p.yaw, col);
      g.shake = Math.max(g.shake, 0.25);
      puff(g, 7, bx, 0.3, bz, 10, 5);
    }
    sfx(g, fin ? "ghost_heavy" : "ghost_thrust");
  }
  const dur = GHOST.atkDur[w]?.[s] ?? 0.4;
  return w === 3 && rage ? dur * GHOST.rage.speed : dur;
}
/** Ganti senjata Ghost: Pedang → Panah → Tombak → Kapak → Pedang (bisa kapan saja). */
function ghostSwap(g: Game, h: Game["heroes"][number]) {
  const p = g.p;
  g.ghostW = (g.ghostW + 1) % 4;
  h.rCd = HEROES[GHOST_HERO]?.rCd ?? 0.5;
  // Ganti senjata = cooldown Skill E langsung reset (bisa langsung pakai teknik senjata baru)
  h.eCd = 0;
  p.atkStep = 0;
  p.comboT = 0;
  addFx(g, FX.RING, p.x, 0.1, p.z, 0.35, 1.8, 0, 6);
  puff(g, 6, p.x, p.y + 1.1, p.z, 12, 3);
  g.banner = { text: `GHOST — ${GHOST.weapons[g.ghostW]}`, t: 0.9 };
  sfx(g, "ghost_swap");
}
function ghostSkill(g: Game, h: Game["heroes"][number]) {
  const p = g.p,
    w = g.ghostW,
    col = GHOST.color[w] ?? 6;
  const mul = ghostMul(g);
  h.eT = 0.6;
  if (w === 0) {
    // TEBASAN MELAYANG BINTANG: putaran tebasan, lalu 3 tebasan melayang raksasa beruntun dan tebasan silang penutup
    const c = GHOST.skills[0];
    faceTarget(g, c.waveLen);
    p.iframe = Math.max(p.iframe, 0.5);
    areaDamage(g, p.x, p.z, c.r, c.dmg * mul, GHOST_HIT);
    addFx(g, FX.SLASH, p.x, p.y + 1, p.z, 0.32, c.r, p.yaw, col, 0);
    addFx(g, FX.SLASH, p.x, p.y + 0.8, p.z, 0.32, c.r, p.yaw + Math.PI, 6, 1);
    addFx(g, FX.RING, p.x, 0.1, p.z, 0.35, c.r, 0, col);
    puff(g, col, p.x, 1, p.z, 18, 7);
    for (let i = 0; i < c.waves; i++)
      sched(g, 0.14 + i * c.gap, () => {
        const a = p.yaw,
          sy = Math.sin(a),
          cy = Math.cos(a);
        lineDamage(
          g,
          p.x,
          p.z,
          p.x + sy * c.waveLen,
          p.z + cy * c.waveLen,
          1.6 + i * 0.3,
          c.wave * mul,
          GHOST_HIT,
        );
        addFx(
          g,
          FX.CRESCENT,
          p.x + sy * 0.8,
          p.y + 0.9 + i * 0.25,
          p.z + cy * 0.8,
          0.55,
          2.4 + i * 0.6,
          a,
          i % 2 ? 6 : col,
          c.waveLen,
        );
        addFx(g, FX.SLASH, p.x, p.y + 1.1, p.z, 0.22, 4, a + (i % 2 ? -0.5 : 0.5), col, i % 2);
        puff(g, col, p.x + sy * 2, 1.1, p.z + cy * 2, 10, 6);
        g.shake = Math.max(g.shake, 0.25);
        sfx(g, "ghost_slash");
      });
    sched(g, 0.14 + c.waves * c.gap + 0.06, () => {
      const a = p.yaw,
        sy = Math.sin(a),
        cy = Math.cos(a);
      lineDamage(
        g,
        p.x,
        p.z,
        p.x + sy * (c.waveLen + 3),
        p.z + cy * (c.waveLen + 3),
        2.6,
        c.cross * mul,
        GHOST_HIT,
      );
      addFx(g, FX.CRESCENT, p.x + sy, p.y + 1.2, p.z + cy, 0.65, 3.8, a, col, c.waveLen + 3);
      addFx(g, FX.CRESCENT, p.x + sy, p.y + 0.7, p.z + cy, 0.65, 3.4, a, 1, c.waveLen + 3);
      addFx(g, FX.THRUST, p.x, p.y + 1.1, p.z, 0.4, c.waveLen + 3, a, col, 3);
      g.shake = Math.max(g.shake, 0.5);
      g.hitstop = Math.max(g.hitstop, 0.04);
      sfx(g, "ghost_heavy");
    });
    g.banner = { text: "TEBASAN MELAYANG BINTANG", t: 1.1 };
    sfx(g, "ghost_wail");
  } else if (w === 1) {
    // HUJAN PANAH BINTANG: panah raksasa menembus barisan + hujan panah, lalu panah laser jadi super kuat & auto kritikal
    const c = GHOST.skills[1];
    const t = lockTarget(g, c.len);
    const a = p.yaw,
      ex = p.x + Math.sin(a) * c.len,
      ez = p.z + Math.cos(a) * c.len;
    lineDamage(g, p.x, p.z, ex, ez, 1.5, c.pierce * mul, { ...GHOST_HIT, crit: true });
    const f = addFx(
      g,
      FX.LASER,
      p.x + Math.sin(a) * 0.6,
      p.y + 1.3,
      p.z + Math.cos(a) * 0.6,
      0.35,
      0.28,
      a,
      col,
    );
    f.x2 = ex;
    f.y2 = p.y + 1.2;
    f.z2 = ez;
    const at = t ? { x: t.x, z: t.z } : aimPoint(g, 8);
    addFx(g, FX.SIGIL, at.x, 0, at.z, c.waves * c.gap + 0.5, c.r, 0, col);
    for (let i = 0; i < c.waves; i++) {
      sched(g, 0.25 + i * c.gap, () => {
        areaDamage(g, at.x, at.z, c.r, c.dmg * mul, GHOST_HIT);
        for (let j = 0; j < 9; j++) {
          const aa = rnd() * TAU,
            r = Math.sqrt(rnd()) * c.r,
            x = at.x + Math.cos(aa) * r,
            z = at.z + Math.sin(aa) * r;
          bolt(g, x + 0.6, 9, z - 0.4, x, 0.1, z, j % 3 ? col : 6, 0.5);
        }
        addFx(g, FX.RING, at.x, 0.1, at.z, 0.3, c.r * 0.8, 0, col);
        puff(g, 1, at.x, 0.4, at.z, 10, 5);
        sfx(g, "ghost_arrow");
      });
    }
    g.ghostBowT = c.buffDur;
    addFx(g, FX.RING, p.x, 0.1, p.z, 0.5, 2.6, 0, 1);
    puff(g, 1, p.x, 1.2, p.z, 20, 5);
    g.banner = { text: "HUJAN PANAH — PANAH LASER +160% & SELALU KRITIKAL", t: 1.6 };
    sfx(g, "ghost_arrow_cursed");
  } else if (w === 2) {
    // TERJANGAN NAGA: menerjang lurus menembus musuh, DEF musuh yang terkena turun 30%, lalu memutar tombak
    const c = GHOST.skills[2];
    faceTarget(g, c.len + 2);
    const sin = Math.sin(p.yaw),
      cos = Math.cos(p.yaw);
    const x0 = p.x,
      z0 = p.z;
    const end = constrainTerrain(g.wave, p.x + sin * c.len, p.z + cos * c.len);
    for (const e of g.enemies) {
      if (e.dead || e.spawnT > 0) continue;
      if (kingSegDist2(e.x, e.z, x0, z0, end.x, end.z) > (c.w + e.r) ** 2) continue;
      e.armorT = c.defDur;
      addFx(g, FX.RING, e.x, 0.1, e.z, 0.4, e.r * 2 + 1, 0, 4);
    }
    lineDamage(g, x0, z0, end.x, end.z, c.w, c.dmg * mul, GHOST_HIT);
    p.x = end.x;
    p.z = end.z;
    p.iframe = Math.max(p.iframe, 0.5);
    addFx(g, FX.THRUST, x0, p.y + 1.1, z0, 0.42, c.len, p.yaw, col, 3);
    addFx(g, FX.THRUST, x0, p.y + 1.3, z0, 0.38, c.len, p.yaw, 6, 2);
    addFx(g, FX.CRESCENT, x0, 1.1, z0, 0.4, 2.2, p.yaw, col, c.len);
    puff(g, col, x0, 1, z0, 20, 6);
    for (let i = 1; i <= 4; i++)
      puff(g, col, x0 + (sin * c.len * i) / 4, 1, z0 + (cos * c.len * i) / 4, 8, 5);
    sched(g, 0.12, () => {
      areaDamage(g, p.x, p.z, c.spinR, c.spin * mul, GHOST_HIT);
      addFx(g, FX.SLASH, p.x, p.y + 1, p.z, 0.3, c.spinR, p.yaw, col, 0);
      addFx(g, FX.SLASH, p.x, p.y + 1, p.z, 0.3, c.spinR, p.yaw + Math.PI, 6, 1);
      addFx(g, FX.RING, p.x, 0.1, p.z, 0.4, c.spinR, 0, col);
      g.shake = Math.max(g.shake, 0.35);
    });
    g.banner = { text: "TERJANGAN NAGA — DEF MUSUH -30%", t: 1.3 };
    sfx(g, "ghost_dash");
  } else {
    // AMUKAN RAKSASA: melompat & menghantam tanah, lalu buff damage SEMUA senjata Ghost +40%
    const c = GHOST.skills[3];
    p.castT = 0.5;
    sched(g, 0.28, () => {
      areaDamage(g, p.x, p.z, c.r, c.dmg * mul, { ...GHOST_HIT, slow: c.slow });
      addFx(g, FX.QUAKE, p.x, 0.05, p.z, 1.0, c.r + 1, p.yaw, col);
      addFx(g, FX.RING, p.x, 0.1, p.z, 0.5, c.r, 0, col);
      addFx(g, FX.ERUPTION, p.x, 0, p.z, 0.7, c.r * 0.7, 0, 4);
      addFx(g, FX.DOME, p.x, 0, p.z, 0.5, c.r * 0.6, 0, 4);
      puff(g, 7, p.x, 0.4, p.z, 36, 9);
      puff(g, 4, p.x, 1, p.z, 24, 6);
      g.ghostRage = GHOST.rage.dur;
      g.banner = { text: "AMUKAN RAKSASA — SEMUA SENJATA GHOST +40% DAMAGE", t: 1.6 };
      g.shake = Math.max(g.shake, 0.7);
      sfx(g, "ghost_heavy");
    });
  }
}
function ghostBurst(g: Game, h: Game["heroes"][number]) {
  // KUTUKAN DARAH. Hantu menjerit melayang tinggi, darah memercik di tanah bawah semua musuh,
  // mata Ghost berubah merah; selama 7 dtk semua serangan berdarah & otomatis kritikal. CD 10 dtk.
  const p = g.p,
    c = GHOST.q;
  h.qT = c.dur;
  p.castT = c.dur;
  p.atkT = 0;
  p.iframe = Math.max(p.iframe, c.dur + 0.3);
  addFx(g, FX.SIGIL, p.x, 0, p.z, c.dur + 0.3, 5, 0, 4);
  addFx(g, FX.BLOOD, p.x, 0, p.z, c.curse, 6, rnd() * TAU, 4, 1);
  puff(g, 3, p.x, 1, p.z, 30, 7);
  sfx(g, "ghost_curse");
  g.banner = { text: "KUTUKAN DARAH", t: 1.4 };
  sched(g, c.scream, () => {
    if (g.phase !== "playing") return;
    g.ghostCurse = c.curse;
    // jeritan arwah: gelombang kejut merah-hitam
    areaDamage(g, p.x, p.z, c.r, c.dmg, { ...GHOST_HIT, slow: 2 });
    addFx(g, FX.DOME, p.x, 0, p.z, 0.55, c.r * 0.7, 0, 4);
    addFx(g, FX.RING, p.x, 0.1, p.z, 0.7, c.r * 1.2, 0, 4);
    addFx(g, FX.RING, p.x, 1.4, p.z, 0.5, c.r * 0.8, 0, 3);
    puff(g, 4, p.x, 1.2, p.z, 50, 12);
    puff(g, 3, p.x, 1.6, p.z, 30, 9);
    // darah memercik di tanah bawah SEMUA musuh di sekitar
    for (const e of g.enemies) {
      if (e.dead || e.spawnT > 0 || d2(e.x, e.z, p.x, p.z) > c.bloodR * c.bloodR) continue;
      addFx(g, FX.BLOOD, e.x, 0, e.z, c.curse, 2.4 + e.r * 1.4, rnd() * TAU, 4, e.id % 7);
      puff(g, 4, e.x, e.y + e.r, e.z, 14, 6);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + rnd() * 0.5,
        r = 3 + rnd() * 4;
      addFx(
        g,
        FX.BLOOD,
        p.x + Math.cos(a) * r,
        0,
        p.z + Math.sin(a) * r,
        c.curse,
        2 + rnd() * 2,
        rnd() * TAU,
        4,
        i,
      );
    }
    g.shake = Math.max(g.shake, 0.8);
    g.hitstop = Math.max(g.hitstop, 0.05);
    sfx(g, "ghost_blood_burst");
    sfx(g, "boom");
    g.banner = { text: `KUTUKAN DARAH — MATA MERAH · AUTO KRITIKAL ${c.curse} DTK`, t: 1.8 };
  });
}
const ALI_HIT: HitOpt = { c: 7, source: ALI_HERO };
function aliAttack(g: Game, s: number) {
  const p = g.p,
    fin = s === 3;
  faceTarget(g, 6);
  meleeArc(
    g,
    fin ? 5.2 : 4.5,
    fin ? 1.6 : 1.25,
    ALI.atk[s] ?? 50,
    fin ? { ...ALI_HIT, slow: 1.5 } : ALI_HIT,
  );
  addFx(g, FX.SLASH, p.x, p.y + 1, p.z, 0.26, fin ? 5.2 : 4.5, p.yaw, 7, s % 2);
  puff(g, 7, p.x + Math.sin(p.yaw) * 2.2, 0.6, p.z + Math.cos(p.yaw) * 2.2, fin ? 22 : 9, 5);
  if (fin) {
    addFx(
      g,
      FX.QUAKE,
      p.x + Math.sin(p.yaw) * 2.2,
      0.05,
      p.z + Math.cos(p.yaw) * 2.2,
      0.7,
      3.6,
      p.yaw,
      7,
    );
    g.shake = Math.max(g.shake, 0.3);
    // gelombang sabit pasir melesat lurus dari tebasan terakhir
    lineDamage(
      g,
      p.x,
      p.z,
      p.x + Math.sin(p.yaw) * 10,
      p.z + Math.cos(p.yaw) * 10,
      1.6,
      (ALI.atk[3] ?? 120) * 0.7,
      { ...ALI_HIT, slow: 1.2 },
    );
    addFx(g, FX.CRESCENT, p.x, 0.9, p.z, 0.55, 2.8, p.yaw, 7, 10);
    // dinding pasir gurun menyapu ke depan
    addFx(g, FX.SANDWAVE, p.x, 0, p.z, 0.75, 2.6, p.yaw, 7, 10);
  } else addFx(g, FX.CRESCENT, p.x, 1.0, p.z, 0.22, 1.6, p.yaw + (s % 2 ? 0.2 : -0.2), 7, 2.4);
  sfx(g, fin ? "ali_heavy" : "ali_slash");
  p.x += Math.sin(p.yaw) * 0.35;
  p.z += Math.cos(p.yaw) * 0.35;
  return fin ? 0.5 : 0.34;
}
function aliShield(g: Game, frac: number, dur: number) {
  const amount = g.maxHp * frac;
  g.shield = Math.max(g.shield, amount);
  g.shieldMax = Math.max(g.shield, amount);
  g.shieldT = Math.max(g.shieldT, dur);
}
function aliSkill(g: Game, h: Game["heroes"][number]) {
  // PERISAI PASIR: lempeng batu tebal mengelilingi tim (shield besar + kulit badak, damage masuk dikurangi)
  const p = g.p,
    c = ALI.e;
  h.eT = 0.6;
  p.castT = 0.35;
  aliShield(g, c.shield, c.dur);
  areaDamage(g, p.x, p.z, c.r, c.dmg, { ...ALI_HIT, slow: c.slow });
  // tanpa lempeng batu & tornado — 4 perisai Arab emas muncul mengorbit tim (lihat entities.ts)
  // badai pasir melingkar: 4 gelombang pasir menyebar ke segala arah
  for (let i = 0; i < 4; i++)
    addFx(g, FX.SANDWAVE, p.x, 0, p.z, 0.7, 2.2, p.yaw + (i * TAU) / 4, 7, c.r);
  addFx(g, FX.QUAKE, p.x, 0.05, p.z, 0.8, c.r, p.yaw, 7);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    addFx(
      g,
      FX.ERUPTION,
      p.x + Math.sin(a) * c.r * 0.75,
      0,
      p.z + Math.cos(a) * c.r * 0.75,
      0.7,
      1.1,
      0,
      7,
    );
  }
  addFx(g, FX.RING, p.x, 0.1, p.z, 0.5, c.r, 0, 7);
  puff(g, 7, p.x, 0.6, p.z, 36, 7);
  g.shake = Math.max(g.shake, 0.35);
  g.banner = { text: "PERISAI PASIR — SHIELD TEBAL TIM", t: 1.2 };
  sfx(g, "ali_shield");
}
function aliBurst(g: Game, h: Game["heroes"][number]) {
  // TANTANGAN ZULFIKAR: Ali berlutut menancapkan Zulfikar ke tanah, pusaran pasir keluar dari pedang,
  // menyedot & memaksa semua musuh menyerang Ali. Ali tetap diam di tempat — kamu bebas memainkan hero lain.
  const p = g.p,
    c = ALI.q;
  h.qT = c.dur;
  p.castT = c.plant;
  p.atkT = 0;
  aliShield(g, c.shield, c.shieldDur);
  g.taunt = { x: p.x, z: p.z, t: c.dur, iframe: 0, cd: 0, yaw: p.yaw, age: 0, swapped: false };
  const sx = p.x + Math.sin(p.yaw) * 0.9,
    sz = p.z + Math.cos(p.yaw) * 0.9;
  sched(g, c.plant * 0.6, () => {
    // pusaran pasir cukup dari bawah (tanpa corong angin tinggi) dan jauh lebih luas
    addFx(g, FX.SANDSTORM, sx, 0, sz, c.dur - c.plant * 0.6, c.pullR * 0.85, 0, 7);
    addFx(g, FX.QUAKE, sx, 0.05, sz, 1.0, 5, p.yaw, 7);
    addFx(g, FX.RING, sx, 0.1, sz, 0.8, 6, 0, 7);
    // gurun bangkit: 6 gelombang pasir menyebar dari Zulfikar
    for (let i = 0; i < 6; i++)
      addFx(g, FX.SANDWAVE, sx, 0, sz, 0.9, 2.4, p.yaw + (i * TAU) / 6, 7, c.pullR * 0.6);
    puff(g, 7, sx, 0.6, sz, 30, 8);
    g.shake = Math.max(g.shake, 0.6);
    sfx(g, "ali_roar");
  });
  g.banner = { text: "TANTANGAN ZULFIKAR — SEMUA MUSUH MENYERANG ALI!", t: 1.8 };
}
/** Counter attack Ali setiap kali diserang selama taunt. */
function aliCounter(g: Game) {
  const t = g.taunt;
  if (!t || t.cd > 0) return;
  t.cd = ALI.q.counterCd;
  const c = ALI.q;
  areaDamage(g, t.x, t.z, c.counterR, c.counter, ALI_HIT);
  addFx(g, FX.SLASH, t.x, 1, t.z, 0.25, c.counterR, rnd() * TAU, 7, 0);
  addFx(g, FX.RING, t.x, 0.1, t.z, 0.3, c.counterR, 0, 7);
  puff(g, 7, t.x, 0.8, t.z, 12, 6);
}
/** Taunt, shield & heal Ali (jalan terus walau hero lain sedang aktif). */
function aliUpdate(g: Game, dt: number) {
  if (g.shieldT > 0) {
    g.shieldT = max0(g.shieldT - dt);
    if (g.shieldT <= 0) {
      g.shield = 0;
      g.shieldMax = 0;
    }
  }
  const t = g.taunt;
  if (!t) return;
  const c = ALI.q;
  t.t -= dt;
  t.cd = max0(t.cd - dt);
  t.iframe = max0(t.iframe - dt);
  t.age = (t.age ?? 0) + dt;
  // Ali tertanam di tempat: kalau Ali sedang dimainkan, ia tetap di titik pedangnya
  if (g.active === ALI_HERO) {
    g.p.x = t.x;
    g.p.z = t.z;
    g.p.yaw = t.yaw;
  }
  // Setelah pedang tertancap, otomatis ganti ke hero party berikutnya (Ali tetap menahan musuh)
  if (!t.swapped && t.age >= c.plant + 0.15) {
    t.swapped = true;
    if (g.active === ALI_HERO && g.phase === "playing") {
      const next = g.party.find((i) => i !== ALI_HERO && !g.heroLocked[i]);
      if (next !== undefined) {
        g.switchQ = { i: next, t: 1.4 };
        g.switchCd = 0;
      }
    }
  }
  // Pusaran pasir: sedot musuh ke arah Ali & damage pasir berkala
  if (t.age >= c.plant * 0.6) {
    for (const e of g.enemies) {
      if (e.dead || e.spawnT > 0) continue;
      const dx = t.x - e.x,
        dz = t.z - e.z,
        d = Math.hypot(dx, dz);
      if (d > c.pullR || d < e.r + 1.6) continue;
      const k = ((e.kind === 2 ? c.pull * 0.18 : c.pull) * dt) / d;
      const pos = constrainTerrain(g.wave, e.x + dx * k, e.z + dz * k);
      e.x = pos.x;
      e.z = pos.z;
    }
    t.tick = (t.tick ?? 0) - dt;
    if (t.tick <= 0) {
      t.tick = 0.5;
      areaDamage(g, t.x, t.z, c.sandR, c.sandDmg, ALI_HIT);
    }
  }
  heal(g, g.maxHp * c.heal * dt);
  if (rnd() < dt * 14) puff(g, 7, t.x + (rnd() - 0.5) * 2, 0.3, t.z + (rnd() - 0.5) * 2, 2, 2);
  if (t.t <= 0) {
    addFx(g, FX.RING, t.x, 0.1, t.z, 0.5, 3, 0, 7);
    puff(g, 7, t.x, 1, t.z, 30, 5);
    g.taunt = null;
  }
}

// Rukkhadevata (Dendro) — HERO BARU
const RUKKHA_HIT: HitOpt = { c: 9, source: RUKKHA_HERO };
/** Pengali kecepatan serang dari Akasha Blessing (ulti Rukkhadevata) — berlaku untuk hero mana pun yang aktif. */
function akashaSpeed(g: Game) {
  return g.rukkha.akasha ? 1 + RUKKHA.q.atkSpeed : 1;
}
function rukkhaBurstFx(g: Game, x: number, z: number, k: number, r = 1) {
  const s = g.rukkha;
  s.bursts.push({ x, z, t: 0, k, r });
  if (s.bursts.length > 48) s.bursts.shift();
}
/** Serang biasa "Emerald Leaf Volley": hit 1–3 kelopak zamrud homing dari bola benih, hit 4 sulur akar cahaya (AoE + Root). */
function rukkhaAttack(g: Game, s: number) {
  const p = g.p,
    A = RUKKHA.atk,
    st = g.rukkha;
  const tgt = faceTarget(g, A.range);
  const fx = Math.sin(p.yaw),
    fz = Math.cos(p.yaw),
    rx = Math.cos(p.yaw),
    rz = -Math.sin(p.yaw);
  if (s < 3) {
    // kelopak dilepas dari bola benih Irminsul (melayang di samping kanan) — melengkung indah lalu mengejar target
    const n = s === 2 ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const side = n === 1 ? (s === 0 ? 1 : -1) : i - 1;
      const ox = p.x - rx * 0.55 + fx * 0.4,
        oz = p.z - rz * 0.55 + fz * 0.4;
      const sp = A.speed;
      st.leaves.push({
        x: ox,
        y: p.y + 1.45,
        z: oz,
        vx: fx * sp * 0.55 + rx * side * sp * 0.42,
        vy: 2.6 + Math.abs(side) * 0.8,
        vz: fz * sp * 0.55 + rz * side * sp * 0.42,
        tid: tgt ? tgt.id : -1,
        life: A.life,
        dmg: (A.dmg[s as 0 | 1 | 2] ?? 62) * (n > 1 ? 0.55 : 1),
        spin: rnd() * TAU,
        age: 0,
      });
    }
    if (st.leaves.length > 40) st.leaves.splice(0, st.leaves.length - 40);
    puff(g, 9, p.x - rx * 0.55 + fx * 0.4, p.y + 1.45, p.z - rz * 0.55 + fz * 0.4, 6, 2.5);
    sfx(g, "rukkha_atk");
    return A.dur[s as 0 | 1 | 2] ?? 0.34;
  }
  // hit ke-4: sulur akar cahaya zamrud meletus dari bawah kaki target
  const at = tgt ? { x: tgt.x, z: tgt.z } : aimPoint(g, 7);
  const R0 = RUKKHA.root;
  st.roots.push({ x: at.x, z: at.z, t: 0, r: R0.r });
  if (st.roots.length > 8) st.roots.shift();
  sfx(g, "rukkha_creak");
  sched(g, R0.delay, () => {
    for (const e of g.enemies) {
      if (e.dead || d2(at.x, at.z, e.x, e.z) > (R0.r + e.r) * (R0.r + e.r)) continue;
      damage(g, e, R0.dmg, RUKKHA_HIT);
      // Root: mob biasa berhenti bergerak 1.5 dtk (boss tidak terkena root, hanya damage)
      if (e.kind !== 2 && !e.dead) {
        e.rootT = R0.hold;
        e.rootX = e.x;
        e.rootZ = e.z;
      }
    }
    rukkhaBurstFx(g, at.x, at.z, 1, R0.r);
    puff(g, 9, at.x, 0.4, at.z, 26, 6);
    g.shake = Math.max(g.shake, 0.28);
    sfx(g, "rukkha_root");
  });
  return A.dur[3];
}
/** E "Sanctuary of Skandha": gelombang zamrud menandai ≤6 musuh dengan Segel Irminsul + rantai cahaya 12 dtk. */
function rukkhaSkill(g: Game, h: Game["heroes"][number]) {
  const p = g.p,
    c = RUKKHA.e,
    st = g.rukkha;
  h.eT = c.dur;
  p.castT = 0.5;
  const list = g.enemies
    .filter((e) => !e.dead && e.spawnT <= 0 && d2(p.x, p.z, e.x, e.z) <= c.range * c.range)
    .sort(
      (a, b) =>
        (a.kind === 2 ? -1 : 0) - (b.kind === 2 ? -1 : 0) ||
        d2(p.x, p.z, a.x, a.z) - d2(p.x, p.z, b.x, b.z),
    )
    .slice(0, c.max);
  st.link = { t: c.dur, ids: list.map((e) => e.id), cd: 0, pulse: 1, age: 0 };
  st.waves.push({ x: p.x, z: p.z, t: 0, r: c.waveR });
  if (st.waves.length > 6) st.waves.shift();
  list.forEach((e, i) => {
    const d = Math.sqrt(d2(p.x, p.z, e.x, e.z));
    // segel tertanam saat gelombang menyentuh musuh
    sched(g, Math.min(0.75, d / 22) + i * 0.03, () => {
      if (e.dead) return;
      damage(g, e, c.waveDmg, RUKKHA_HIT);
      rukkhaBurstFx(g, e.x, e.z, 3, e.r);
      puff(g, 9, e.x, e.r + 0.6, e.z, 10, 3);
    });
  });
  puff(g, 9, p.x, 1, p.z, 36, 7);
  g.shake = Math.max(g.shake, 0.25);
  g.banner = {
    text: list.length
      ? `SANCTUARY OF SKANDHA — ${list.length} MUSUH TERSEGEL · DAMAGE TIM −20%`
      : "SANCTUARY OF SKANDHA — PERLINDUNGAN TIM −20% DAMAGE",
    t: 1.6,
  };
  sfx(g, "rukkha_e");
}
/** Q "Heart of Irminsul": Pohon Kristal Irminsul di luar tepi arena + Akasha Blessing 15 dtk. */
function rukkhaBurst(g: Game, h: Game["heroes"][number]) {
  const p = g.p,
    c = RUKKHA.q,
    st = g.rukkha;
  h.qT = c.dur;
  p.castT = 1.0;
  p.atkT = 0;
  // pohon tumbuh dari jurang TEPAT di luar tepi arena, di arah pandangan kamera (selalu terlihat, tak menghalangi jalan)
  const yaw = g.camYaw ?? 0,
    D = arenaEdgeR(g.wave) + 17;
  const fx = -Math.sin(yaw),
    fz = -Math.cos(yaw);
  st.akasha = { t: 0, dur: c.dur, tx: fx * D, tz: fz * D, needleT: 1.6, n: 0 };
  // dahan kristal pertama merekah: ledakan benih cahaya di sekitar Rukkhadevata
  sched(g, 0.7, () => {
    areaDamage(g, p.x, p.z, c.bloomR, c.bloomDmg, RUKKHA_HIT);
    st.waves.push({ x: p.x, z: p.z, t: 0, r: c.bloomR + 3 });
    rukkhaBurstFx(g, p.x, p.z, 1, c.bloomR * 0.6);
    puff(g, 9, p.x, 1.2, p.z, 60, 9);
    g.shake = Math.max(g.shake, 0.55);
    sfx(g, "rukkha_root");
  });
  g.banner = {
    text: "HEART OF IRMINSUL — AKASHA BLESSING: +25% KEC. SERANG · +20% DAMAGE · CD E −2 DTK",
    t: 2.4,
  };
  sfx(g, "rukkha_q");
}
/** Chain Reaction: hero lain memukul musuh bertanda Segel Irminsul → semua musuh terhubung kena ledakan Dendro. */
function rukkhaChain(g: Game, from: Enemy) {
  const L = g.rukkha.link;
  if (!L || L.cd > 0) return;
  L.cd = RUKKHA.e.chainCd;
  L.pulse = 1;
  const mul = g.rukkha.akasha ? 1 + RUKKHA.q.resonance : 1;
  rukkhaBurstFx(g, from.x, from.z, 0, from.r);
  for (const id of L.ids) {
    if (id === from.id) continue;
    const e = g.enemies.find((x) => x.id === id);
    if (!e || e.dead) continue;
    damage(g, e, RUKKHA.e.chain * mul, RUKKHA_HIT);
    rukkhaBurstFx(g, e.x, e.z, 0, e.r);
  }
  sfx(g, "rukkha_chain");
}
/** Semua sistem Rukkhadevata berjalan di latar (off-field): kelopak, akar, rantai E, ulti & jarum embun. */
function rukkhaUpdate(g: Game, dt: number) {
  const st = g.rukkha;
  // kelopak zamrud homing
  for (const l of st.leaves) {
    l.life -= dt;
    l.age += dt;
    l.spin += dt * 9;
    const t = l.tid >= 0 ? g.enemies.find((e) => e.id === l.tid && !e.dead) : undefined;
    const sp = RUKKHA.atk.speed;
    if (t && l.age > 0.08) {
      const dx = t.x - l.x,
        dy = t.r + 0.5 - l.y,
        dz = t.z - l.z,
        d = Math.hypot(dx, dy, dz) || 1;
      const k = 1 - Math.exp(-(5 + l.age * 14) * dt);
      l.vx += ((dx / d) * sp - l.vx) * k;
      l.vy += ((dy / d) * sp - l.vy) * k;
      l.vz += ((dz / d) * sp - l.vz) * k;
    } else {
      l.vy += (-0.4 - l.vy) * (1 - Math.exp(-3 * dt));
    }
    l.x += l.vx * dt;
    l.y += l.vy * dt;
    l.z += l.vz * dt;
    if (l.y < 0.3) {
      l.y = 0.3;
      l.vy = Math.abs(l.vy) * 0.3;
    }
    for (const e of g.enemies) {
      if (e.dead || e.spawnT > 0) continue;
      if (d2(l.x, l.z, e.x, e.z) > (RUKKHA.atk.r + e.r) * (RUKKHA.atk.r + e.r)) continue;
      damage(g, e, l.dmg, RUKKHA_HIT);
      rukkhaBurstFx(g, l.x, l.z, 4, 0.6);
      sfx(g, "rukkha_hit");
      l.life = 0;
      break;
    }
  }
  if (st.leaves.some((l) => l.life <= 0)) st.leaves = st.leaves.filter((l) => l.life > 0);
  for (const r of st.roots) r.t += dt;
  if (st.roots.some((r) => r.t > 2.1)) st.roots = st.roots.filter((r) => r.t <= 2.1);
  for (const w of st.waves) w.t += dt;
  if (st.waves.some((w) => w.t > 1.1)) st.waves = st.waves.filter((w) => w.t <= 1.1);
  for (const b of st.bursts) b.t += dt;
  if (st.bursts.some((b) => b.t > 0.9)) st.bursts = st.bursts.filter((b) => b.t <= 0.9);
  // rantai Segel Irminsul (tetap aktif walau ganti hero)
  const L = st.link;
  if (L) {
    L.t -= dt;
    L.cd = max0(L.cd - dt);
    L.pulse = max0(L.pulse - dt * 2.2);
    L.age += dt;
    if (L.ids.length) L.ids = L.ids.filter((id) => g.enemies.some((e) => e.id === id && !e.dead));
    if (L.t <= 0) st.link = null;
  }
  // Heart of Irminsul: Akasha Blessing + jarum embun dari kanopi
  const A = st.akasha;
  if (A) {
    A.t += dt;
    A.needleT -= dt;
    const Q = RUKKHA.q;
    if (A.needleT <= 0 && A.t < A.dur - 0.4) {
      A.needleT += Q.needleEvery;
      A.n++;
      const alive = g.enemies.filter((e) => !e.dead && e.spawnT <= 0);
      const boss = alive.find((e) => e.kind === 2);
      const p = g.p;
      const spots: { x: number; z: number }[] = [];
      if (boss) {
        spots.push({ x: boss.x, z: boss.z });
        for (let i = 0; i < Q.needles - 1; i++) {
          const a = (i / (Q.needles - 1)) * TAU + A.n * 0.7,
            rr = boss.r + 1.6;
          spots.push({ x: boss.x + Math.sin(a) * rr, z: boss.z + Math.cos(a) * rr });
        }
      } else if (alive.length) {
        const near = alive
          .sort((a, b) => d2(a.x, a.z, p.x, p.z) - d2(b.x, b.z, p.x, p.z))
          .slice(0, Q.needles);
        for (let i = 0; i < Q.needles; i++) {
          const e = near[i % near.length]!,
            j = i >= near.length ? 1.6 : 0;
          spots.push({ x: e.x + (rnd() - 0.5) * j, z: e.z + (rnd() - 0.5) * j });
        }
      }
      spots.forEach((s, i) =>
        st.needles.push({ x: s.x, z: s.z, t: -i * 0.09, fall: Q.needleFall, hit: false }),
      );
      if (spots.length) sfx(g, "rukkha_needle");
    }
    for (const n of st.needles) {
      n.t += dt;
      if (!n.hit && n.t >= n.fall) {
        n.hit = true;
        areaDamage(g, n.x, n.z, Q.needleR, Q.needleDmg, RUKKHA_HIT);
        rukkhaBurstFx(g, n.x, n.z, 2, Q.needleR);
        puff(g, 9, n.x, 0.5, n.z, 12, 5);
      }
    }
    if (A.t >= A.dur) st.akasha = null;
  }
  if (st.needles.length && st.needles.some((n) => n.t > n.fall + 0.7))
    st.needles = st.needles.filter((n) => n.t <= n.fall + 0.7);
}

// Rukkhadevata — SKILL EKSKLUSIF BARU (R & T)
/** R "Taman Sumeru": seluruh lantai arena berubah jadi padang rumput hijau berbunga — heal tim & aura Dendro ke musuh. */
function rukkhaGrass(g: Game, h: Game["heroes"][number]) {
  const c = RUKKHA.r,
    st = g.rukkha;
  h.rCd = HEROES[RUKKHA_HERO]?.rCd ?? 14;
  g.p.castT = 0.55;
  st.grass = { t: 0, dur: c.dur, tick: 0.2, auraT: 0.4 };
  st.waves.push({ x: g.p.x, z: g.p.z, t: 0, r: arenaEdgeR(g.wave) + 2 });
  puff(g, 9, g.p.x, 0.6, g.p.z, 40, 9);
  g.banner = {
    text: `TAMAN SUMERU — ARENA JADI PADANG RUMPUT · HEAL TIM ${Math.round(c.heal * 100)}%/DTK`,
    t: 1.8,
  };
  sfx(g, "rukkha_grass");
}
/** T "Jerat Akar Kusuma": sulur berbunga mengikat SEMUA musuh, slow & Penetrasi Reaksi tim +20%. */
function rukkhaVines(g: Game, h: Game["heroes"][number]) {
  const c = RUKKHA.t,
    st = g.rukkha;
  h.tCd = HEROES[RUKKHA_HERO]?.tCd ?? 16;
  g.p.castT = 0.6;
  const ids: number[] = [];
  for (const e of g.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    ids.push(e.id);
    e.slowT = Math.max(e.slowT, c.slow);
    if (e.kind !== 2) {
      e.rootT = Math.max(e.rootT ?? 0, c.bind);
      e.rootX = e.x;
      e.rootZ = e.z;
      e.wind = 0;
    }
    damage(g, e, c.dmg, RUKKHA_HIT);
    rukkhaBurstFx(g, e.x, e.z, 1, Math.max(1.2, e.r * 1.4));
  }
  st.vines = { t: 0, dur: c.slow, ids };
  st.bindBuff = c.buffDur;
  g.shake = Math.max(g.shake, 0.35);
  g.banner = {
    text: `JERAT AKAR KUSUMA — ${ids.length} MUSUH TERIKAT · SLOW · PENETRASI REAKSI +${Math.round(c.buff * 100)}%`,
    t: 1.8,
  };
  sfx(g, "rukkha_root");
}
function rukkhaExtraUpdate(g: Game, dt: number) {
  const st = g.rukkha,
    c = RUKKHA.r;
  st.bindBuff = max0(st.bindBuff - dt);
  const G = st.grass;
  if (G) {
    G.t += dt;
    G.tick -= dt;
    G.auraT -= dt;
    if (G.tick <= 0) {
      G.tick += c.tick;
      heal(g, g.maxHp * c.heal);
      puff(g, 9, g.p.x, 0.3, g.p.z, 5, 2);
    }
    if (G.auraT <= 0) {
      G.auraT += c.auraEvery;
      for (const e of g.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        damage(g, e, c.dmg, { ...RUKKHA_HIT, reaction: false });
        if (!e.dead && e.reactionCd <= 0) {
          e.aura = RUKKHA_HERO;
          e.auraT = COMBAT.aura;
        }
      }
    }
    if (G.t >= G.dur) st.grass = null;
  }
  const V = st.vines;
  if (V) {
    V.t += dt;
    if (V.ids.length) V.ids = V.ids.filter((id) => g.enemies.some((e) => e.id === id && !e.dead));
    if (V.t >= V.dur) st.vines = null;
  }
}

// Firman (Air) — HERO BARU
const FIRMAN_HIT: HitOpt = { c: 10, source: FIRMAN_HERO };
const isWorldBoss = (e: Enemy) => e.kind === 2 && e.boss >= 3 && !e.eliteMini;
function firmanSplash(g: Game, x: number, z: number, r: number, k: number) {
  const s = g.firman;
  s.splashes.push({ x, z, t: 0, r, k });
  if (s.splashes.length > 40) s.splashes.shift();
}
/** Serang biasa: peluru air dari Grimoire / mode Pedang Hitam (auto kritikal + cipratan air). */
function firmanAttack(g: Game, s: number) {
  const p = g.p,
    st = g.firman;
  if (st.swordT > 0) {
    // 6 jurus pedang hitam yang berbeda, auto kritikal + cipratan air
    const S = FIRMAN.sword,
      k = s % S.steps;
    faceTarget(g, k === 2 ? S.thrustLen + 2 : S.range + 2);
    const dmg = S.dmg[k as 0 | 1 | 2 | 3 | 4 | 5] ?? 150;
    const hit = { ...FIRMAN_HIT, crit: true };
    const sl = (st.slashes ??= []);
    const fwd = (d: number) => ({ x: p.x + Math.sin(p.yaw) * d, z: p.z + Math.cos(p.yaw) * d });
    if (k === 2) {
      // tusukan menerjang: maju jauh, menembus garis lurus
      const len = S.thrustLen;
      meleeArc(g, len, 0.32, dmg, hit);
      const f = fwd(len * 0.55);
      areaDamage(g, f.x, f.z, S.splashR * 0.8, dmg * S.splash, { ...hit, reaction: false });
      firmanSplash(g, f.x, f.z, S.splashR * 0.8, 1);
      addFx(g, FX.THRUST, p.x, p.y + 1.2, p.z, 0.26, len, p.yaw, 0, 0);
      p.x += Math.sin(p.yaw) * 1.6;
      p.z += Math.cos(p.yaw) * 1.6;
    } else if (k === 4) {
      // putaran ganda: dua kali tebasan 360°
      for (const dl of [0, 0.22])
        sched(g, dl, () => {
          meleeArc(g, S.range * 1.05, Math.PI, dmg, hit);
          firmanSplash(g, p.x, p.z, S.splashR * 1.2, 1);
          sl.push({
            x: p.x,
            z: p.z,
            yaw: p.yaw + dl * 10,
            t: 0,
            r: S.range * 1.05,
            s: 3,
            full: true,
          });
        });
      g.shake = Math.max(g.shake, 0.18);
    } else if (k === 5) {
      // hujaman melompat: gelombang air menghantam tanah
      sched(g, 0.26, () => {
        const f = fwd(1.8);
        meleeArc(g, S.range * 1.15, 1.2, dmg * 0.6, hit);
        areaDamage(g, f.x, f.z, S.slamR, dmg, { ...hit });
        firmanSplash(g, f.x, f.z, S.slamR, 0);
        addFx(g, FX.RING, f.x, 0.1, f.z, 0.6, S.slamR * 2, 0, 10);
        puff(g, 10, f.x, 0.6, f.z, 34, 10);
        g.shake = Math.max(g.shake, 0.45);
        sl.push({ x: p.x, z: p.z, yaw: p.yaw, t: 0, r: S.range * 1.15, s: 2, full: false });
      });
    } else {
      meleeArc(g, S.range, S.half, dmg, hit);
      const f = fwd(2.6);
      areaDamage(g, f.x, f.z, S.splashR, dmg * S.splash, { ...hit, reaction: false });
      firmanSplash(g, f.x, f.z, S.splashR, 1);
      if (k === 3) {
        meleeArc(g, S.range * 0.7, 0.9, dmg * 0.35, hit);
        g.shake = Math.max(g.shake, 0.15);
      }
    }
    // cipratan DARAH tiap tebasan pedang hitam mengenai musuh
    if (k === 4)
      for (const dl of [0.02, 0.24]) sched(g, dl, () => swordBlood(g, S.range * 1.05, Math.PI));
    else if (k === 5) sched(g, 0.28, () => swordBlood(g, S.range * 1.15, 1.2));
    else swordBlood(g, k === 2 ? S.thrustLen : S.range, k === 2 ? 0.32 : S.half);
    if (k !== 4 && k !== 5)
      sl.push({
        x: p.x,
        z: p.z,
        yaw: p.yaw,
        t: 0,
        r: k === 2 ? S.thrustLen : S.range,
        s: Math.min(3, k),
        full: false,
      });
    if (sl.length > 10) sl.splice(0, sl.length - 10);
    addFx(g, FX.SLASH, p.x, 1.1, p.z, 0.22, S.range, p.yaw + (k % 2 ? 0.3 : -0.3), 10, k % 2);
    const f = fwd(2.2);
    puff(g, 10, f.x, 1, f.z, k >= 4 ? 26 : 14, k >= 4 ? 9 : 6);
    if (k !== 2) {
      p.x += Math.sin(p.yaw) * 0.55;
      p.z += Math.cos(p.yaw) * 0.55;
    }
    sfx(g, k >= 4 ? "firman_sword_heavy" : "firman_sword");
    return S.atkDur[k as 0 | 1 | 2 | 3 | 4 | 5] ?? 0.3;
  }
  const A = FIRMAN.atk;
  const tgt = faceTarget(g, 20);
  const fx = Math.sin(p.yaw),
    fz = Math.cos(p.yaw),
    rx = Math.cos(p.yaw),
    rz = -Math.sin(p.yaw);
  if (s < 3) {
    const n = s === 2 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const side = n === 1 ? 0 : i ? 1 : -1;
      const ox = p.x + rx * 0.5 + fx * 0.5,
        oz = p.z + rz * 0.5 + fz * 0.5;
      st.bullets.push({
        x: ox,
        y: p.y + 1.35,
        z: oz,
        vx: fx * A.speed + rx * side * 6,
        vy: 0.6,
        vz: fz * A.speed + rz * side * 6,
        tid: tgt ? tgt.id : -1,
        life: A.life,
        dmg: (A.dmg[s as 0 | 1 | 2] ?? 60) * (n > 1 ? 0.6 : 1),
        age: 0,
      });
    }
    if (st.bullets.length > 30) st.bullets.splice(0, st.bullets.length - 30);
    sfx(g, "firman_shot");
    return A.dur[s as 0 | 1 | 2] ?? 0.3;
  }
  // hit ke-4: pilar air meletus dari bawah target
  const at = tgt ? { x: tgt.x, z: tgt.z } : aimPoint(g, 7);
  firmanSplash(g, at.x, at.z, A.spoutR, 0);
  sched(g, 0.18, () => {
    areaDamage(g, at.x, at.z, A.spoutR, A.dmg[3], FIRMAN_HIT);
    puff(g, 10, at.x, 0.6, at.z, 20, 7);
  });
  sfx(g, "firman_spout");
  return A.dur[3];
}

// SKILL BARU (R) 4 HERO UTAMA
/** Anastasya R "Mahkota Bintang Beku": halo kristal raksasa turun lalu 3 gelombang kristal es meledak berlapis. */
function anaCrown(g: Game, h: Game["heroes"][number]) {
  const p = g.p,
    R = ANA_R,
    cx = p.x,
    cz = p.z;
  h.rCd = HEROES[0]?.rCd ?? 9;
  p.castT = 0.7;
  p.atkT = 0;
  p.iframe = Math.max(p.iframe, 0.5);
  g.anaCrownT = R.warn + R.gap * 3 + 0.6;
  addFx(g, FX.SKYHALO, cx, 9, cz, R.warn + R.gap * 3 + 0.4, 6, 0, 0);
  addFx(g, FX.SIGIL, cx, 0, cz, R.warn + R.gap * 3 + 0.5, R.waves[2].r, 0, 0, 1);
  addFx(g, FX.RING, cx, 0.1, cz, R.warn, R.waves[2].r * 2, 0, 6);
  puff(g, 0, cx, 2.4, cz, 40, 6);
  g.banner = { text: "MAHKOTA BINTANG BEKU", t: 1.4 };
  sfx(g, "ana_e");
  sfx(g, "ice_e");
  R.waves.forEach((w, i) =>
    sched(g, R.warn + i * R.gap, () => {
      for (const e of g.enemies) {
        if (e.dead || d2(cx, cz, e.x, e.z) > (w.r + e.r) ** 2) continue;
        damage(g, e, w.dmg, { c: 0, source: 0, freeze: e.kind === 2 ? 0 : R.freeze });
        if (e.kind === 2) e.slowT = Math.max(e.slowT, R.slow);
        e.shredT = Math.max(e.shredT, R.shredDur);
      }
      const n = 8 + i * 5;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU + i * 0.4,
          rr = w.r * (0.55 + rnd() * 0.4);
        addFx(
          g,
          FX.ICESHATTER,
          cx + Math.sin(a) * rr,
          0,
          cz + Math.cos(a) * rr,
          0.9,
          1.2 + i * 0.5 + rnd() * 0.6,
          rnd() * TAU,
          0,
        );
      }
      addFx(g, FX.ICESHATTER, cx, 0, cz, 1.0, 2.2 + i, rnd() * TAU, 0);
      addFx(g, FX.RING, cx, 0.1, cz, 0.6, w.r * 2, 0, i === 2 ? 6 : 0);
      if (i === 2) {
        addFx(g, FX.DOME, cx, 0, cz, 0.8, w.r, 0, 0);
        heal(g, g.maxHp * 0.06);
        // ARENA BEKU — seluruh arena & musuh membeku 10 dtk, tetap berjalan walau Anastasya off-field
        g.anaFrostT = R.frost.dur;
        g.anaFrostTick = 0;
        addFx(g, FX.RING, cx, 0.1, cz, 1.2, ARENA_R * 2, 0, 0);
        g.banner = {
          text: `ARENA BEKU — SEMUA MUSUH MEMBEKU ${R.frost.dur} DTK (OFF-FIELD)`,
          t: 1.8,
        };
      }
      puff(g, 0, cx, 1, cz, 30 + i * 20, 8 + i * 3);
      g.shake = Math.max(g.shake, 0.3 + i * 0.2);
      sfx(g, i === 2 ? "ice_boom" : "ice_big");
    }),
  );
}
/** Rinnedottir R "Tombak Penghakiman Suci": tombak cahaya jatuh ke ≤8 musuh, nova suci, heal tim & buff kritikal. */
function rinJudgment(g: Game, h: Game["heroes"][number]) {
  const p = g.p,
    R = RIN_R;
  h.rCd = HEROES[1]?.rCd ?? 10;
  p.castT = 0.6;
  p.atkT = 0;
  const foes = g.enemies
    .filter((e) => !e.dead && e.spawnT <= 0 && d2(p.x, p.z, e.x, e.z) <= R.range * R.range)
    .sort(
      (a, b) =>
        (b.kind === 2 ? 1 : 0) - (a.kind === 2 ? 1 : 0) ||
        d2(p.x, p.z, a.x, a.z) - d2(p.x, p.z, b.x, b.z),
    )
    .slice(0, R.targets);
  const spots = foes.map((e) => ({ x: e.x, z: e.z, id: e.id }));
  while (spots.length < 4) {
    const a = rnd() * TAU,
      d = 4 + rnd() * 6;
    spots.push({ x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d, id: -1 });
  }
  heal(g, g.maxHp * R.heal);
  g.rinCritT = Math.max(g.rinCritT ?? 0, R.critDur);
  addFx(g, FX.SIGIL, p.x, 0, p.z, 1.2, 4, 0, 1, 3);
  addFx(g, FX.BEAM, p.x, 0, p.z, 0.8, 1.4, 0, 1);
  puff(g, 1, p.x, 1.6, p.z, 30, 6);
  g.banner = { text: `TOMBAK PENGHAKIMAN SUCI — HEAL TIM · KRITIKAL ${R.critDur} DTK`, t: 1.6 };
  sfx(g, "rinne_e");
  sfx(g, "holy_e");
  spots.forEach((s, i) => {
    const yaw = rnd() * TAU;
    addFx(
      g,
      FX.JUDGMENT_SPEAR,
      s.x,
      0,
      s.z,
      R.delay + i * R.gap + 0.6,
      R.r * 0.4,
      yaw,
      1,
      R.delay + i * R.gap,
    );
    sched(g, R.delay + i * R.gap, () => {
      const t = s.id >= 0 ? g.enemies.find((e) => e.id === s.id && !e.dead) : undefined;
      const x = t ? t.x : s.x,
        z = t ? t.z : s.z;
      areaDamage(g, x, z, R.r, R.dmg, { c: 1, source: 1 });
      addFx(g, FX.RING, x, 0.1, z, 0.5, R.r * 2, 0, 1);
      addFx(g, FX.BEAM, x, 0, z, 0.5, 0.9, 0, 1);
      puff(g, 1, x, 1, z, 18, 7);
      puff(g, 6, x, 1.5, z, 8, 4);
      g.shake = Math.max(g.shake, 0.2);
      sfx(g, "holy_boom");
    });
  });
  sched(g, R.delay + spots.length * R.gap + 0.15, () => {
    areaDamage(g, p.x, p.z, R.novaR, R.nova, { c: 1, source: 1 });
    addFx(g, FX.DOME, p.x, 0, p.z, 0.7, R.novaR, 0, 1);
    addFx(g, FX.RING, p.x, 0.1, p.z, 0.7, R.novaR * 2, 0, 6);
    puff(g, 1, p.x, 1, p.z, 40, 10);
  });
}
/** Il Capitano R "Tebasan Gletser Hitam": terjangan lurus kebal + tebasan sabit obsidian, duri es meletus di jalur. */
function capGlacier(g: Game, h: Game["heroes"][number]) {
  const p = g.p,
    R = CAP_R;
  h.rCd = HEROES[2]?.rCd ?? 8;
  lockTarget(g, R.len + 4);
  const yaw = p.yaw,
    fx = Math.sin(yaw),
    fz = Math.cos(yaw),
    x0 = p.x,
    z0 = p.z;
  const end = constrainTerrain(g.wave, x0 + fx * R.len, z0 + fz * R.len);
  p.castT = R.dash + 0.25;
  p.atkT = 0;
  p.iframe = Math.max(p.iframe, R.dash + 0.4);
  addFx(g, FX.CRESCENT, x0 + fx, 1.1, z0 + fz, 0.5, 3.2, yaw, 2, R.len + 2);
  sched(g, 0.05, () => addFx(g, FX.CRESCENT, x0 + fx, 0.8, z0 + fz, 0.5, 2.8, yaw, 0, R.len + 2));
  const dx = end.x - x0,
    dz = end.z - z0,
    L = Math.hypot(dx, dz) || 1;
  for (const e of g.enemies) {
    if (e.dead) continue;
    const ex = e.x - x0,
      ez = e.z - z0,
      along = (ex * dx + ez * dz) / L,
      across = Math.abs(ex * dz - ez * dx) / L;
    if (along >= -1 && along <= L + 1 && across <= R.w * 0.5 + e.r) {
      damage(g, e, R.dmg, { c: 2, source: 2, cap: true, slow: R.slow });
      puff(g, 2, e.x, e.r, e.z, 10, 5);
    }
  }
  p.x = end.x;
  p.z = end.z;
  puff(g, 2, x0, 1, z0, 20, 6);
  puff(g, 0, end.x, 1, end.z, 24, 8);
  g.shake = Math.max(g.shake, 0.35);
  g.banner = { text: "TEBASAN GLETSER HITAM", t: 1.2 };
  sfx(g, "obs_slash");
  sfx(g, "cap_e");
  for (let i = 0; i < R.spikes; i++)
    sched(g, R.spikeDelay + i * 0.06, () => {
      const u = (i + 0.5) / R.spikes,
        x = x0 + dx * u,
        z = z0 + dz * u;
      areaDamage(g, x, z, R.spikeR, R.spikeDmg, { c: 2, source: 2, cap: true, slow: R.slow });
      addFx(g, FX.OBSPIKES, x, 0, z, 1.3, 0.9, yaw + i, 2);
      addFx(g, FX.ICESHATTER, x, 0, z, 0.8, 1.6, rnd() * TAU, 0);
      puff(g, 0, x, 0.6, z, 12, 6);
      if (i === R.spikes - 1) {
        g.shake = Math.max(g.shake, 0.45);
        sfx(g, "obs_boom");
      }
    });
}
/** Pierro R "Penjara Petir Fatui": petir berantai ke ≤10 musuh (stun mob) lalu sambaran petir susulan dari langit. */
function pierroPrison(g: Game, h: Game["heroes"][number]) {
  const p = g.p,
    R = PIERRO_R;
  h.rCd = HEROES[3]?.rCd ?? 9;
  p.castT = 0.55;
  p.atkT = 0;
  const hit: Enemy[] = [];
  let cx = p.x,
    cz = p.z,
    cy = p.y + 1.6,
    range = R.range;
  for (let j = 0; j < R.jumps; j++) {
    let best: Enemy | null = null,
      bd = range * range;
    for (const e of g.enemies) {
      if (e.dead || e.spawnT > 0 || hit.includes(e)) continue;
      const d = d2(cx, cz, e.x, e.z);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    if (!best) break;
    const e = best,
      ty = enemyAimY(e);
    bolt(g, cx, cy, cz, e.x, ty, e.z, 3, 1.6);
    bolt(g, cx, cy + 0.3, cz, e.x, ty + 0.2, e.z, 6, 0.8);
    damage(g, e, R.dmg, { c: 3, source: 3, freeze: e.kind === 2 ? 0 : R.stun });
    if (e.kind === 2) e.slowT = Math.max(e.slowT, R.stun * 2);
    puff(g, 3, e.x, ty, e.z, 12, 6);
    hit.push(e);
    cx = e.x;
    cz = e.z;
    cy = ty;
    range = R.hop;
  }
  addFx(g, FX.RING, p.x, 0.1, p.z, 0.5, 6, 0, 3);
  addFx(g, FX.SIGIL, p.x, 0, p.z, 1.0, 3, 0, 3, 3);
  puff(g, 3, p.x, 1.5, p.z, 26, 6);
  g.shake = Math.max(g.shake, 0.25);
  g.banner = {
    text: hit.length
      ? `PENJARA PETIR FATUI — ${hit.length} MUSUH TERSAMBAR`
      : "PENJARA PETIR FATUI",
    t: 1.3,
  };
  sfx(g, "pierro_e");
  sfx(g, "thunder");
  hit.forEach((e, i) =>
    sched(g, R.strikeDelay + i * 0.07, () => {
      const x = e.dead ? e.x : e.x,
        z = e.z;
      bolt(g, x + 0.4, 16, z, x, 0.2, z, 3, 2.4);
      bolt(g, x - 0.5, 15, z + 0.3, x, 0.2, z, 6, 1.2);
      areaDamage(g, x, z, R.strikeR, R.strike, { c: 3, source: 3 });
      addFx(g, FX.RING, x, 0.1, z, 0.5, R.strikeR * 2, 0, 3);
      addFx(g, FX.CRACKS, x, 0.05, z, 0.9, 1.1, rnd() * TAU, 3);
      puff(g, 3, x, 0.8, z, 16, 8);
      if (i % 3 === 0) sfx(g, "thunder");
    }),
  );
}
/** Kekasih hanya tersedia bila suami-istri Firman & Rukkhadevata sama-sama ada di party. */
export function loversReady(g: Game) {
  return (
    g.party.includes(FIRMAN_HERO) &&
    g.party.includes(RUKKHA_HERO) &&
    !g.heroLocked[FIRMAN_HERO] &&
    !g.heroLocked[RUKKHA_HERO]
  );
}
/** Posisi kedua kekasih selama efek: berhadapan & berpelukan → berdiri berdampingan menyerang bersama. */
export function loversPose(g: Game) {
  const L = g.lovers;
  if (!L) return null;
  const C = FIRMAN.lovers,
    rx = Math.cos(L.yaw),
    rz = -Math.sin(L.yaw);
  const inHug = L.t < C.hug,
    near = Math.min(1, L.t / 0.45);
  const hugK = inHug ? Math.min(1, L.t / 0.4) * Math.min(1, (C.hug - L.t) / 0.3) : 0;
  const sep = inHug ? 0.85 - 0.6 * near : Math.min(0.95, 0.25 + (L.t - C.hug) * 3);
  const st = L.t - C.hug,
    i = Math.floor(st / C.gap),
    k = inHug || i > 2 ? -1 : (st - i * C.gap) / C.gap;
  return {
    hug: hugK,
    k,
    step: Math.max(0, Math.min(2, i)),
    firman: { x: L.x - rx * sep, z: L.z - rz * sep, yaw: inHug ? L.yaw + Math.PI / 2 : L.yaw },
    rukkha: { x: L.x + rx * sep, z: L.z + rz * sep, yaw: inHug ? L.yaw - Math.PI / 2 : L.yaw },
  };
}
function startLovers(g: Game) {
  if (g.lovers) return;
  if (g.active === FIRMAN_HERO && g.firman.swordT > 0) {
    g.banner = { text: "SKILL TERKUNCI — MODE PEDANG HITAM", t: 0.9 };
    return;
  }
  if (!loversReady(g)) {
    g.banner = { text: "KEKASIH — HANYA SAAT FIRMAN & RUKKHADEVATA SATU TIM", t: 1.4 };
    return;
  }
  if (g.loversCd > 0) {
    g.banner = { text: `KEKASIH — TUNGGU ${Math.ceil(g.loversCd)} DTK`, t: 0.9 };
    return;
  }
  const p = g.p,
    t = lockTarget(g, 30);
  const yaw = t ? Math.atan2(t.x - p.x, t.z - p.z) : p.yaw;
  p.yaw = yaw;
  p.atkT = 0;
  p.comboT = 0;
  g.lovers = { t: 0, x: p.x, z: p.z, yaw, hits: 0 };
  g.loversCd = FIRMAN.lovers.cd;
  g.banner = { text: "💞 KEKASIH — FIRMAN × RUKKHADEVATA", t: 1.6 };
  puff(g, 9, p.x, 1.4, p.z, 30, 4);
  puff(g, 10, p.x, 1.4, p.z, 30, 4);
  sfx(g, "switch");
}
function loversUpdate(g: Game, dt: number) {
  const L = g.lovers;
  if (!L) return;
  const C = FIRMAN.lovers,
    p = g.p;
  L.t += dt;
  p.x = L.x;
  p.z = L.z;
  p.yaw = L.yaw;
  p.iframe = Math.max(p.iframe, 0.25);
  p.castT = Math.max(p.castT, 0.1);
  // hati-hati kecil mengambang selama berpelukan
  if (L.t < C.hug && Math.floor((L.t - dt) * 8) !== Math.floor(L.t * 8))
    puff(g, 9, L.x, 2.0, L.z, 4, 1.5);
  while (L.hits < 3 && L.t >= C.hug + L.hits * C.gap + C.gap * 0.42) {
    const i = L.hits++ as 0 | 1 | 2;
    const d = i === 2 ? 2 : 3.2,
      fx = L.x + Math.sin(L.yaw) * d,
      fz = L.z + Math.cos(L.yaw) * d,
      R = C.r[i],
      dmg = C.hits[i];
    // setengah tebasan pedang air Firman (auto kritikal) + setengah ledakan Dendro Rukkhadevata → Lunar Bloom pasangan
    areaDamage(g, fx, fz, R, dmg * 0.5, { ...FIRMAN_HIT, crit: true });
    areaDamage(g, fx, fz, R, dmg * 0.5, { c: 9, source: RUKKHA_HERO });
    firmanSplash(g, fx, fz, R * 0.8, i === 2 ? 0 : 1);
    addFx(g, FX.RING, fx, 0.1, fz, 0.7, R * 2, 0, i === 1 ? 9 : 10);
    if (i === 2) addFx(g, FX.RING, fx, 0.12, fz, 0.9, R * 2.6, 0, 9);
    puff(g, 9, fx, 1, fz, 22 + i * 10, 7 + i * 2);
    puff(g, 10, fx, 1, fz, 22 + i * 10, 7 + i * 2);
    g.shake = Math.max(g.shake, 0.25 + i * 0.25);
    g.banner = {
      text: i === 2 ? "💞 SERANGAN KEKASIH — PUNCAK CINTA!" : `💞 SERANGAN BERSAMA ${i + 1}/3`,
      t: 1.0,
    };
    sfx(g, i === 2 ? "firman_sword_heavy" : "firman_sword");
  }
  if (L.t >= C.hug + 3 * C.gap + 0.35) {
    g.lovers = null;
    p.castT = 0;
  }
}
/** E "Rantai Abyss": 20 rantai hitam dari portal air menancap acak ke tanah & musuh. Boss: rantai berduri (DoT + slow 7 dtk). */
function firmanChains(g: Game, h: Game["heroes"][number]) {
  const E = FIRMAN.e,
    p = g.p,
    st = g.firman;
  h.eCd = HEROES[FIRMAN_HERO]?.eCd ?? 5;
  p.castT = 0.45;
  const foes = g.enemies
    .filter((e) => !e.dead && e.spawnT <= 0 && d2(p.x, p.z, e.x, e.z) <= E.range * E.range)
    .sort(
      (a, b) =>
        (b.kind === 2 ? 1 : 0) - (a.kind === 2 ? 1 : 0) ||
        d2(p.x, p.z, a.x, a.z) - d2(p.x, p.z, b.x, b.z),
    );
  const targets: (Enemy | null)[] = [];
  // tiap musuh minimal 1 rantai; boss dapat ±5 rantai berduri; sisanya menancap acak di tanah
  for (const e of foes) {
    targets.push(e);
    if (e.kind === 2) for (let k = 0; k < 4; k++) targets.push(e);
    if (targets.length >= E.chains) break;
  }
  while (targets.length < E.chains) targets.push(null);
  targets.length = E.chains;
  const edge = arenaEdgeR(g.wave) - 1.5;
  st.chains = [];
  targets.forEach((e, i) => {
    const a = rnd() * TAU,
      rr = 2 + rnd() * 5;
    const cx = e ? e.x : p.x,
      cz = e ? e.z : p.z;
    let ex = cx,
      ez = cz;
    if (!e) {
      const ga = rnd() * TAU,
        gr = 3 + rnd() * 12;
      ex = p.x + Math.sin(ga) * gr;
      ez = p.z + Math.cos(ga) * gr;
      // REVISI v32: di Jelajah Uruk tidak ada tepi arena (pemain jauh dari titik 0) → rantai tak lagi terlempar ratusan meter
      const l = Math.hypot(ex, ez);
      if (!g.explore && l > edge) {
        ex *= edge / l;
        ez *= edge / l;
      }
    }
    const px = (e ? cx : (p.x + ex) / 2) + Math.sin(a) * rr,
      pz = (e ? cz : (p.z + ez) / 2) + Math.cos(a) * rr;
    st.chains.push({
      px,
      py: (g.explore ? (g.exploreY ?? 0) : 0) + 3.2 + rnd() * 3.2,
      pz,
      ex: e ? e.x + (rnd() - 0.5) * e.r : ex,
      ez: e ? e.z + (rnd() - 0.5) * e.r : ez,
      d: i * 0.025,
      t: 0,
      dur: e && e.kind === 2 ? E.slow : E.bind + 0.6,
      tid: e ? e.id : -1,
      thorn: !!e && e.kind === 2,
      hit: false,
    });
  });
  puff(g, 10, p.x, 1.4, p.z, 20, 6);
  g.banner = {
    text: foes.some((e) => e.kind === 2)
      ? "RANTAI ABYSS — BOSS TERJERAT RANTAI BERDURI"
      : "RANTAI ABYSS",
    t: 1.2,
  };
  sfx(g, "firman_chain");
}
/** R "Grimoire Bintang Biru": musuh (termasuk elit & mini boss) saling menyerang; World Boss DEF −40% 5 dtk. */
function firmanGrimoire(g: Game, h: Game["heroes"][number]) {
  const R = FIRMAN.r,
    p = g.p,
    st = g.firman;
  h.rCd = HEROES[FIRMAN_HERO]?.rCd ?? 15;
  p.castT = 0.8;
  st.grim = { t: 0, dur: 2.4 };
  let charmed = 0,
    wb = false;
  const ids = new Set<number>();
  for (const e of g.enemies) {
    if (e.dead || d2(p.x, p.z, e.x, e.z) > R.range * R.range) continue;
    e.defDownT = R.wbDur;
    if (isWorldBoss(e)) {
      wb = true;
      addFx(g, FX.RING, e.x, 0.1, e.z, 0.8, e.r * 2.4, 0, 10);
      continue;
    }
    e.charmT = R.charm;
    e.charmCd = 0.35;
    e.wind = 0;
    ids.add(e.id);
    charmed++;
    puff(g, 10, e.x, e.r * 2 + 0.6, e.z, 8, 3);
  }
  g.tele = g.tele.filter((t) => t.owner === undefined || !ids.has(t.owner));
  g.banner = {
    text: wb
      ? "GRIMOIRE BINTANG BIRU — DEF WORLD BOSS −40%"
      : `GRIMOIRE BINTANG BIRU — ${charmed} MUSUH SALING MENYERANG · DEF −40%`,
    t: 1.8,
  };
  sfx(g, "firman_page");
}
/** T "Pedang Hitam Grimoire": 10 dtk serangan biasa jadi pedang hitam (auto kritikal + cipratan air). E/R terkunci. */
function firmanSword(g: Game, h: Game["heroes"][number]) {
  const st = g.firman;
  h.tCd = HEROES[FIRMAN_HERO]?.tCd ?? 18;
  st.swordT = FIRMAN.sword.dur;
  // pencabutan pedang MEGAH — pose mengangkat pedang ke langit, pilar air + gelombang kejut + rantai pecah
  g.p.castT = 0.85;
  g.p.atkStep = 0;
  firmanSplash(g, g.p.x, g.p.z, 2.4, 1);
  sched(g, 0.35, () => {
    firmanSplash(g, g.p.x, g.p.z, 3.2, 0);
    firmanSplash(g, g.p.x, g.p.z, 6.5, 1);
    g.shake = Math.max(g.shake, 0.55);
    addFx(g, FX.RING, g.p.x, 0.1, g.p.z, 0.6, 7, 0, 10);
    puff(g, 10, g.p.x, 1.5, g.p.z, 40, 9);
  });
  g.banner = {
    text: "PEDANG HITAM GRIMOIRE — SERANGAN AUTO KRITIKAL · SKILL TERKUNCI 10 DTK",
    t: 1.8,
  };
  sfx(g, "firman_draw");
}
/** Q "Tebasan Water Jet": laser air super tipis dari ujung jari — tusukan lurus lalu tebasan ke samping. */
function firmanJet(g: Game, h: Game["heroes"][number]) {
  const Q = FIRMAN.q,
    p = g.p;
  const t = lockTarget(g, 60);
  const yaw0 = t ? Math.atan2(t.x - p.x, t.z - p.z) : p.yaw;
  p.yaw = yaw0;
  // tebas ke sisi yang lebih banyak musuhnya
  let l = 0,
    r = 0;
  for (const e of g.enemies) {
    if (e.dead) continue;
    const da = angDiff(Math.atan2(e.x - p.x, e.z - p.z), yaw0);
    if (da > 0.05) l++;
    else if (da < -0.05) r++;
  }
  const len = Math.min(Q.len, arenaEdgeR(g.wave) * 2 + 6);
  g.firman.jet = { t: 0, yaw0, yaw: yaw0, dir: l >= r ? 1 : -1, len, thrustDone: false, hit: [] };
  const total = Q.aim + Q.thrust + Q.sweep + 0.35;
  h.qT = total;
  p.castT = total;
  p.atkT = 0;
  g.banner = { text: "TEBASAN WATER JET", t: 1.4 };
  sfx(g, "firman_jet");
}
/** darah memercik dari musuh yang terkena tebasan pedang hitam (dibatasi supaya ringan). */
function swordBlood(g: Game, range: number, half: number) {
  const p = g.p;
  let n = 0;
  for (const e of g.enemies) {
    if (e.dead || n >= 5) continue;
    const d = Math.sqrt(d2(p.x, p.z, e.x, e.z));
    if (
      d > range + e.r ||
      (d > 1.2 && Math.abs(angDiff(Math.atan2(e.x - p.x, e.z - p.z), p.yaw)) > half)
    )
      continue;
    n++;
    const a = Math.atan2(e.x - p.x, e.z - p.z);
    if (g.fx.length < 380)
      for (let i = 0; i < 3; i++) {
        const dd = 0.4 + rnd() * (0.8 + e.r),
          aa = a + (rnd() - 0.5) * 1.2;
        addFx(
          g,
          FX.BLOOD,
          e.x + Math.sin(aa) * dd,
          0.03,
          e.z + Math.cos(aa) * dd,
          3,
          0.6 + rnd() * 0.9 + e.r * 0.3,
          aa,
          4,
          (e.id + i) % 7,
        );
      }
    puff(g, 4, e.x, enemyAimY(e), e.z, 16, 7);
    if (n <= 2) firmanSplash(g, e.x, e.z, 0.9 + e.r * 0.4, 4);
  }
}
/** cipratan darah BANYAK saat ditusuk/ditebas water jet (genangan + semburan). */
function firmanBlood(g: Game, e: Enemy, yaw: number) {
  const n = g.fx.length < 380 ? 7 : 3;
  for (let i = 0; i < n; i++) {
    const d = rnd() * (1.2 + e.r),
      a = yaw + (rnd() - 0.5) * 1.4;
    addFx(
      g,
      FX.BLOOD,
      e.x + Math.sin(a) * d,
      0.03,
      e.z + Math.cos(a) * d,
      4,
      0.8 + rnd() * 1.2 + e.r * 0.35,
      a,
      4,
      (e.id + i) % 7,
    );
  }
  puff(g, 4, e.x, enemyAimY(e), e.z, 24, 9);
  puff(g, 4, e.x, enemyAimY(e) + 0.4, e.z, 12, 5);
  firmanSplash(g, e.x, e.z, 1.2 + e.r * 0.5, 4);
}
// ================================================================ REVISI v38 — WUJUD BAYANGAN FIRMAN (Shadow of Vanitas)
// Tombol V: grimoire terbuka, jubah bertudung biru-hitam, bulan purnama biru. Hanya 17.00–05.00 (jam game).
// Semua skill berganti (lihat FIRMAN_SHADOW di rules.ts). Pasif: terbang & berdiri di tempat tinggi mana pun di Uruk.
const SH = FIRMAN_SHADOW;
const SHADOW_HIT: HitOpt = { c: 10, source: FIRMAN_HERO };
/** jam game (0..24): dari langit arena/kota (Game.tsx), atau jam perangkat bila belum diisi. */
export function gameHour(g: Game) {
  const h = g.hour ?? -1;
  if (h >= 0) return h % 24;
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
}
const hhmm = (h: number) => {
  const m = Math.floor((((h % 24) + 24) % 24) * 60);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}.${String(m % 60).padStart(2, "0")}`;
};
function newShadow(g: Game): ShadowState {
  return {
    on: false,
    morph: 0,
    cd: 0,
    air: false,
    alt: 0,
    sx: g.p.x,
    sz: g.p.z,
    sy: g.exploreY ?? 0,
    odT: 0,
    blink: null,
    threads: null,
    spikes: null,
    cCd: 0,
    stab: null,
    tele: [],
    atomic: null,
    slashes: [],
    waves: [],
    blood: [],
    gaze: [],
    gazeT: -1,
  };
}
/** wujud bayangan sedang aktif pada hero yang dimainkan? */
export function shadowActive(g: Game) {
  return g.active === FIRMAN_HERO && !!g.firman.shadow?.on;
}
/** boleh menekan tombol berubah wujud sekarang? (jam malam) */
export function shadowReady(g: Game) {
  return shadowHourOk(gameHour(g));
}
export function shadowToggle(g: Game) {
  const st = g.firman,
    p = g.p;
  if (g.active !== FIRMAN_HERO) {
    g.banner = { text: "WUJUD BAYANGAN HANYA UNTUK FIRMAN", t: 1.4 };
    return;
  }
  const S = (st.shadow ??= newShadow(g));
  if (S.cd > 0 || S.atomic || S.blink || st.jet || g.lovers) return;
  if (S.on) {
    shadowEnd(g, "WUJUD BAYANGAN DILEPAS");
    return;
  }
  const hr = gameHour(g);
  if (!shadowHourOk(hr)) {
    g.banner = {
      text: `WUJUD BAYANGAN HANYA BISA DIBUKA 17.00–05.00 · SEKARANG ${hhmm(hr)} — TUNGGU MALAM`,
      t: 2.2,
    };
    return;
  }
  st.swordT = 0;
  st.grim = null;
  S.on = true;
  S.morph = 0;
  S.cd = SH.toggleCd;
  S.odT = 0;
  S.sx = p.x;
  S.sz = p.z;
  S.sy = g.exploreY ?? 0;
  p.castT = Math.max(p.castT, SH.morph);
  p.iframe = Math.max(p.iframe, SH.morph);
  p.atkStep = 0;
  p.atkT = 0;
  g.banner = { text: "SHADOW OF VANITAS — KITAB VANITAS TERBUKA, BULAN BIRU TERBIT", t: 2.4 };
  sfx(g, "firman_page");
  sfx(g, "shadow_sovereign");
  puff(g, 10, p.x, p.y + 1, p.z, 40, 8);
  addFx(g, FX.RING, p.x, p.y + 0.1, p.z, 0.8, 6, 0, 10);
}
function shadowEnd(g: Game, text: string) {
  const S = g.firman.shadow,
    p = g.p;
  if (!S) return;
  S.on = false;
  S.odT = 0;
  S.blink = null;
  if (S.stab) shadowThrustEnd(g);
  S.cd = Math.max(S.cd, SH.toggleCd);
  if (S.air) {
    S.air = false;
    // di atas atap / air / tembok → kembali ke pijakan darat aman terakhir (tidak terjebak di dalam bangunan)
    if (g.explore && exploreFloor(p.x, p.z) >= 1e3) {
      p.x = S.sx;
      p.z = S.sz;
      g.exploreY = S.sy;
      p.y = S.sy;
    }
  }
  if (text) g.banner = { text, t: 2 };
  puff(g, 10, p.x, p.y + 1, p.z, 24, 6);
}
/** PASIF: terbang di Uruk. true = sedang di udara / berdiri di atas tempat tinggi (tabrakan jalan dilewati). */
function shadowFly(g: Game, inp: Input, dt: number) {
  const S = g.firman.shadow,
    p = g.p;
  if (!S) return false;
  if (!S.on || g.active !== FIRMAN_HERO || !g.explore || (g.civic?.home ?? 0) > 0) {
    if (S.air && !S.on) shadowEnd(g, "");
    S.air = false;
    return false;
  }
  const F = SH.fly,
    v = (inp.flyUp ? 1 : 0) - (inp.flyDown ? 1 : 0);
  if (!S.air) {
    if (v <= 0 || S.atomic) return false;
    S.air = true;
    S.alt = g.exploreY ?? 0;
  }
  S.alt = Math.min(F.max, S.alt + v * F.climb * dt);
  // atap rumah, puncak tembok, teras ziggurat, jembatan: bisa dipijak dari udara
  const floor = perchY(p.x, p.z);
  if (S.alt <= floor + F.roofPad) {
    S.alt = floor;
    // menyentuh tanah yang bisa dijalani → kembali berjalan biasa (di atas atap/air tetap "berdiri" di udara)
    if (v <= 0 && exploreFloor(p.x, p.z) < 1e3 && Math.abs(exploreRideY(p.x, p.z) - floor) < 0.3)
      S.air = false;
  }
  return S.air;
}
/** Tombol wujud bayangan: E Blink Backstab · Q Azure Threads · R Blink Thrust (manual 10×) · T Sovereign · F ULTIMATE. */
function shadowDispatch(
  g: Game,
  h: Game["heroes"][number],
  inp: Input,
  skill: boolean,
  skill2: boolean | undefined,
  skill3: boolean,
  skill4: boolean,
  burst: boolean,
  skill5 = false,
) {
  const S = g.firman.shadow!,
    p = g.p;
  if (S.morph < SH.morph || S.atomic || (S.blink && !S.blink.done)) return;
  // R: rantai tusukan manual — tiap tekan R selama jendela masih terbuka = 1 tusukan lagi (maks 10)
  if (S.stab && (skill2 || S.stab.q) && S.stab.n < SH.stab.max) {
    // tekan terlalu cepat (< gap) → disimpan, keluar begitu jeda terpenuhi (tidak ada tekan yang hilang)
    if (S.stab.t >= SH.stab.gap) {
      S.stab.q = false;
      shadowThrust(g);
    } else S.stab.q = true;
    return;
  }
  if (skill4 && (h.fCd ?? 0) <= 0) shadowAtomic(g, h);
  else if (skill && h.eCd <= 0) shadowBlink(g, h);
  else if (burst && h.qCd <= 0) shadowThreads(g, h);
  else if (skill2 && h.rCd <= 0 && !S.stab) {
    S.stab = { n: 0, win: SH.stab.window, t: 9, x: p.x, z: p.z, ox: p.x, oz: p.z, yaw: p.yaw, tid: -1 };
    shadowThrust(g);
  } else if (skill3 && (h.tCd ?? 0) <= 0) shadowSovereign(g, h);
  else if (skill5 && (S.cCd ?? 0) <= 0 && !S.spikes) shadowSpikes(g);
  else if (inp.attack && p.atkT <= 0 && p.castT <= 0) doAttack(g);
}
/** titik di jalur lurus yang masih bisa dipijak (Uruk: berhenti sebelum tembok/rumah kecuali sedang terbang) */
function shadowReach(g: Game, sx: number, sz: number, yaw: number, len: number) {
  const fx = Math.sin(yaw),
    fz = Math.cos(yaw);
  if (!g.explore) {
    const q = constrainTerrain(g.wave, sx + fx * len, sz + fz * len);
    return { x: q.x, z: q.z };
  }
  if (g.firman.shadow?.air) return { x: sx + fx * len, z: sz + fz * len };
  let x = sx,
    z = sz;
  const n = Math.ceil(len / 0.5);
  for (let i = 1; i <= n; i++) {
    const nx = sx + (fx * len * i) / n,
      nz = sz + (fz * len * i) / n;
    const fl = exploreFloor(nx, nz);
    if (fl >= 1e3 || fl - (g.exploreY ?? 0) > 0.9) break;
    x = nx;
    z = nz;
  }
  return { x, z };
}
/** titik aman untuk muncul (arena: dalam batas medan · Uruk: bukan di dalam bangunan, kecuali terbang) */
function shadowSpot(g: Game, x: number, z: number, fx: number, fz: number) {
  if (!g.explore) {
    const q = constrainTerrain(g.wave, x, z);
    return { x: q.x, z: q.z };
  }
  if (g.firman.shadow?.air || exploreFloor(x, z) < 1e3) return { x, z };
  return { x: fx, z: fz };
}
/** cipratan darah di posisi musuh (dibatasi; dirender shadowFx) */
function shadowBleed(g: Game, e: Enemy, yaw: number, n: number, big = false) {
  const S = g.firman.shadow!;
  S.blood.push({ x: e.x, y: e.kind === 2 ? 2.2 : 1.1, z: e.z, yaw, t: 0, n, big });
  if (S.blood.length > 36) S.blood.splice(0, S.blood.length - 36);
}
function shadowTele(g: Game, ox: number, oz: number, x: number, z: number) {
  const S = g.firman.shadow!;
  S.tele.push({ ox, oz, x, z, y: g.p.y, t: 0 });
  if (S.tele.length > 14) S.tele.shift();
}
/** Pasif DUAL GAZE: api biru dingin (slow) + api biru pekat (damage berkala). */
function shadowGaze(g: Game, e: Enemy) {
  const S = g.firman.shadow!,
    G = SH.gaze;
  e.slowT = Math.max(e.slowT, G.slow);
  const m = S.gaze.find((q) => q.id === e.id);
  if (m) m.t = G.burnDur;
  else S.gaze.push({ id: e.id, t: G.burnDur, tick: G.tick });
  if (S.gaze.length > 40) S.gaze.splice(0, S.gaze.length - 40);
}
/** Basic Attack "Obsidian Shadow Arts": 3 tebasan + gelombang Kitab Vanitas (hit ke-4 = Dual Gaze).
 *  Selama T (Sovereign): 8 JURUS tebasan hitam pekat ber-aura biru, lebih kuat & PASTI KRITIKAL, darah memercik. */
function shadowAttack(g: Game, s: number) {
  const S = g.firman.shadow!,
    p = g.p,
    A = SH.atk,
    O = SH.od;
  if (S.odT > 0) {
    // REVISI v48 — SABIT BESAR HITAM: 10 jurus (0 tebas diagonal turun · 1 sapuan balik · 2 sabetan rendah memutar ·
    //  3 tebas naik · 4 putaran 360° · 5 tarikan kait (sabit menarik musuh) · 6 sapuan lebar ganda · 7 tebas melompat
    //  · 8 putaran ganda · 9 hujaman menuai raksasa + gelombang). Jangkauan lebih panjang dari pedang.
    const k = s % 10;
    const dmg = (O.dmg[k as 0] ?? O.dmg[0]) * O.atkMul;
    faceTarget(g, O.range + 3);
    const fx = Math.sin(p.yaw),
      fz = Math.cos(p.yaw);
    const hit = { ...SHADOW_HIT, crit: true };
    const before = g.enemies.map((e) => e.hitT);
    const spin = k === 4 || k === 8;
    if (spin) areaDamage(g, p.x, p.z, O.range * 0.9, dmg, hit);
    else meleeArc(g, O.range, k === 2 || k === 6 ? O.half * 1.25 : O.half, dmg, hit);
    if (k === 5) {
      // tarikan kait: musuh di depan ditarik mendekat ke ujung sabit
      for (const e of g.enemies) {
        if (e.dead || e.kind === 2 || e.spawnT > 0) continue;
        const dx = e.x - p.x,
          dz = e.z - p.z,
          d = Math.hypot(dx, dz);
        if (d < 2.2 || d > O.range + e.r || (dx * fx + dz * fz) / (d || 1) < 0.3) continue;
        const pull = Math.min(2.2, d - 2);
        e.x -= (dx / d) * pull;
        e.z -= (dz / d) * pull;
      }
    }
    if (k === 9) {
      const len = O.waveLen * 1.4;
      lineDamage(g, p.x + fx * O.range * 0.6, p.z + fz * O.range * 0.6, p.x + fx * len, p.z + fz * len, O.waveW, dmg * O.waveMul, {
        ...hit,
        reaction: false,
      });
      S.waves.push({ x: p.x, z: p.z, yaw: p.yaw, t: 0, len, od: true });
    }
    g.enemies.forEach((e, i) => {
      if (!e.dead && e.hitT > (before[i] ?? 0) + 1e-6) shadowBleed(g, e, p.yaw, k === 9 ? 18 : 10, k === 9);
    });
    S.slashes.push({ x: p.x, y: p.y + 1.1, z: p.z, yaw: p.yaw, t: 0, k: 20 + k, r: O.range });
    if (!g.explore && !spin) {
      const st = k === 7 || k === 9 ? 1.2 : k === 2 || k === 6 ? 0.8 : 0.45;
      p.x += fx * st;
      p.z += fz * st;
    }
    if (k === 9) g.shake = Math.max(g.shake, 0.4);
    else if (spin) g.shake = Math.max(g.shake, 0.18);
    sfx(g, k === 9 ? "shadow_heavy" : "shadow_slash");
    if (S.waves.length > 10) S.waves.shift();
    if (S.slashes.length > 24) S.slashes.shift();
    return O.dur10[k as 0] ?? 0.3;
  }
  // REVISI v47 — serangan dasar wujud bayangan DIROMBAK seperti jurus Sovereign (mode aura): 8 jurus dengan senjata
  //  slime yang berganti — pedang (1–2), tombak menusuk (3), SABIT menuai + gelombang Kitab Vanitas & Dual Gaze (4),
  //  putaran TOYA (5), sabit naik (6), tusukan tombak (7), hujaman pedang + gelombang + Dual Gaze (8).
  //  Lebih lemah dari mode Sovereign (tanpa kritikal pasti & pengali), darah memercik di tiap kena.
  const k = s % 8;
  const dmg = A.dmg[k as 0] ?? A.dmg[0];
  const wave = k === 3 || k === 7;
  faceTarget(g, (wave ? A.waveLen : A.range) + 2);
  const fx = Math.sin(p.yaw),
    fz = Math.cos(p.yaw);
  const before = g.enemies.map((e) => e.hitT);
  // REVISI v48: SEMUA jurus memakai PEDANG — 2 & 6 tusukan menerjang (jangkauan sedikit lebih jauh), 4 tebasan putar
  if (k === 4) areaDamage(g, p.x, p.z, A.range * 0.85, dmg, SHADOW_HIT);
  else meleeArc(g, k === 2 || k === 6 ? A.range * 1.12 : A.range, k === 2 || k === 6 ? 0.55 : k === 3 ? A.half * 1.25 : A.half, dmg, SHADOW_HIT);
  if (wave) {
    const len = A.waveLen * (k === 7 ? 1.25 : 1);
    const ex = p.x + fx * len,
      ez = p.z + fz * len;
    lineDamage(g, p.x, p.z, ex, ez, A.waveW, dmg * 0.85, { ...SHADOW_HIT, reaction: false });
    for (const e of g.enemies) {
      if (e.dead || e.hitT < 0.1499) continue;
      if (kingSegDist2(e.x, e.z, p.x, p.z, ex, ez) > (A.waveW + e.r + A.range) ** 2) continue;
      shadowGaze(g, e);
    }
    S.gazeT = 0;
    S.waves.push({ x: p.x, z: p.z, yaw: p.yaw, t: 0, len, od: false });
    sfx(g, "firman_page");
    g.shake = Math.max(g.shake, k === 7 ? 0.3 : 0.2);
  }
  g.enemies.forEach((e, i) => {
    if (!e.dead && e.hitT > (before[i] ?? 0) + 1e-6) shadowBleed(g, e, p.yaw, k === 7 ? 12 : 7, k === 7);
  });
  S.slashes.push({ x: p.x, y: p.y + 1.1, z: p.z, yaw: p.yaw, t: 0, k: 10 + k, r: wave ? A.range * 1.05 : A.range });
  if (!g.explore && k !== 4) {
    p.x += fx * (k === 2 || k === 6 ? 0.9 : 0.4);
    p.z += fz * (k === 2 || k === 6 ? 0.9 : 0.4);
  }
  sfx(g, k === 7 ? "shadow_heavy" : "shadow_slash");
  if (S.waves.length > 10) S.waves.shift();
  if (S.slashes.length > 24) S.slashes.shift();
  return A.dur[k as 0] ?? 0.3;
}
/** E "Blink: Backstab": menghilang secepat kedipan mata → muncul di BELAKANG musuh → tebas punggung (darah),
 *  musuh terpental jauh & STUN 1 detik. */
function shadowBlink(g: Game, h: Game["heroes"][number]) {
  const S = g.firman.shadow!,
    p = g.p,
    B = SH.blink;
  h.eCd = SH.cd.e;
  const tgt = lockTarget(g, B.range);
  let bx: number, bz: number, yaw: number;
  if (tgt) {
    // "belakang" = sisi musuh yang membelakangi Firman (di seberang garis Firman → musuh)
    let ux = tgt.x - p.x,
      uz = tgt.z - p.z;
    const ul = Math.hypot(ux, uz) || 1;
    ux /= ul;
    uz /= ul;
    const q = shadowSpot(g, tgt.x + ux * (tgt.r + B.back), tgt.z + uz * (tgt.r + B.back), tgt.x - ux * (tgt.r + B.back), tgt.z - uz * (tgt.r + B.back));
    bx = q.x;
    bz = q.z;
    yaw = Math.atan2(tgt.x - bx, tgt.z - bz);
  } else {
    const to = shadowReach(g, p.x, p.z, p.yaw, 9);
    bx = to.x;
    bz = to.z;
    yaw = p.yaw;
  }
  S.blink = { t: 0, tid: tgt?.id ?? -1, ox: p.x, oz: p.z, bx, bz, yaw, done: false };
  p.iframe = Math.max(p.iframe, B.iframe);
  p.castT = Math.max(p.castT, B.delay + B.rec);
  p.atkStep = 0;
  sfx(g, "shadow_blink");
}
/** Q "Hundred Azure Threads" (REVISI v41): benang LASER biru tipis & panjang memancar ke SEGALA ARAH dari Firman —
 *  musuh yang tersentuh benang mana pun terjerat (root/bind), DEF −70%, darah. */
function shadowThreads(g: Game, h: Game["heroes"][number]) {
  const S = g.firman.shadow!,
    p = g.p,
    Q = SH.thread;
  h.qCd = SH.cd.q;
  // REVISI v42: titik benang — diutamakan TEPAT di musuh (dekat dulu), sisanya menyebar merata (spiral emas) di area
  const a0 = Math.random() * Math.PI * 2;
  const foes = g.enemies
    .filter((e) => !e.dead && e.spawnT <= 0 && d2(p.x, p.z, e.x, e.z) <= (Q.r + e.r) ** 2)
    .sort((a, b) => d2(p.x, p.z, a.x, a.z) - d2(p.x, p.z, b.x, b.z))
    .slice(0, Math.floor(Q.n * 0.6));
  const pts: { x: number; z: number; up: boolean; d: number }[] = foes.map((e, i) => ({
    x: e.x + (Math.random() - 0.5) * e.r * 0.5,
    z: e.z + (Math.random() - 0.5) * e.r * 0.5,
    up: i % 2 === 1,
    d: 0.04 + i * 0.018,
  }));
  for (let i = pts.length; i < Q.n; i++) {
    const a = a0 + i * 2.39996,
      rr = Q.r * (0.12 + 0.85 * Math.sqrt((i + 0.5) / Q.n));
    pts.push({ x: p.x + Math.sin(a) * rr, z: p.z + Math.cos(a) * rr, up: i % 2 === 1, d: 0.05 + Math.random() * 0.3 });
  }
  S.threads = { t: 0, x: p.x, z: p.z, ids: [], tick: 0, hit: false, a0, pts };
  p.castT = Math.max(p.castT, 0.55);
  sfx(g, "firman_page");
  sfx(g, "shadow_thread");
}
/** C "Abyssal Bloodthorn" (REVISI v41): duri-duri slime hitam menusuk tinggi dari tanah di titik target. */
function shadowSpikes(g: Game) {
  const S = g.firman.shadow!,
    p = g.p,
    K = SH.spike;
  S.cCd = SH.cd.c;
  const tgt = lockTarget(g, K.aim + K.r);
  let x = tgt ? tgt.x : p.x + Math.sin(p.yaw) * K.aim * 0.5,
    z = tgt ? tgt.z : p.z + Math.cos(p.yaw) * K.aim * 0.5;
  if (!tgt && !g.explore) {
    const c = constrainTerrain(g.wave, x, z);
    x = c.x;
    z = c.z;
  }
  if (tgt) p.yaw = Math.atan2(tgt.x - p.x, tgt.z - p.z);
  S.spikes = { t: 0, x, z, ids: [], w1: false, w2: false, seed: Math.random() * 100 };
  p.castT = Math.max(p.castT, 0.5);
  p.atkStep = 0;
  sfx(g, "shadow_spike_pool");
}
/** R "Shadow Blink Thrust": SATU tekan = SATU teleport + tusukan bayangan. Tusukan ke-10 paling kuat. */
function shadowThrust(g: Game) {
  const S = g.firman.shadow!,
    p = g.p,
    T = SH.stab,
    st = S.stab!;
  st.n++;
  st.t = 0;
  st.win = T.window;
  const tgt = lockTarget(g, T.range);
  st.ox = p.x;
  st.oz = p.z;
  if (tgt) {
    // muncul di sisi berbeda tiap tusukan (mengitari musuh seperti kedipan)
    const a = st.n * 2.39996 + Math.atan2(p.x - tgt.x, p.z - tgt.z) * 0.15,
      d = tgt.r + 1.3;
    const q = shadowSpot(g, tgt.x + Math.sin(a) * d, tgt.z + Math.cos(a) * d, p.x, p.z);
    p.x = q.x;
    p.z = q.z;
    p.yaw = Math.atan2(tgt.x - p.x, tgt.z - p.z);
    st.tid = tgt.id;
  } else {
    const to = shadowReach(g, p.x, p.z, p.yaw, 4);
    p.x = to.x;
    p.z = to.z;
  }
  st.x = p.x;
  st.z = p.z;
  st.yaw = p.yaw;
  shadowTele(g, st.ox, st.oz, p.x, p.z);
  const last = st.n >= T.max;
  const fx = Math.sin(p.yaw),
    fz = Math.cos(p.yaw);
  const dmg = last ? T.last : T.dmg;
  const before = g.enemies.map((e) => e.hitT);
  lineDamage(g, p.x, p.z, p.x + fx * 4.2, p.z + fz * 4.2, last ? 1.6 : 1.0, dmg, last ? { ...SHADOW_HIT, crit: true } : SHADOW_HIT);
  g.enemies.forEach((e, i) => {
    if (!e.dead && e.hitT > (before[i] ?? 0) + 1e-6) shadowBleed(g, e, p.yaw, last ? 18 : 7, last);
  });
  S.slashes.push({ x: p.x, y: p.y + 1.15, z: p.z, yaw: p.yaw, t: 0, k: 5, r: last ? 5.5 : 4.2 });
  if (S.slashes.length > 24) S.slashes.shift();
  p.iframe = Math.max(p.iframe, T.iframe);
  p.castT = Math.max(p.castT, 0.16);
  p.atkT = 0;
  g.shake = Math.max(g.shake, last ? 0.4 : 0.12);
  g.banner = { text: `SHADOW BLINK THRUST ${st.n}/${T.max}`, t: 0.8 };
  sfx(g, "shadow_blink");
  sfx(g, last ? "shadow_heavy" : "shadow_stab");
}
/** R selesai (10 tusukan / jendela habis) → baru mulai cooldown. */
function shadowThrustEnd(g: Game) {
  const S = g.firman.shadow!;
  S.stab = null;
  const h = g.heroes[FIRMAN_HERO];
  if (h) h.rCd = SH.cd.r;
}
/** T "Sovereign of the Obsidian Night": 15 dtk — dash jadi teleport, 8 jurus tebasan auto-crit. */
function shadowSovereign(g: Game, h: Game["heroes"][number]) {
  const S = g.firman.shadow!,
    p = g.p;
  h.tCd = SH.cd.t;
  S.odT = SH.od.dur;
  p.castT = Math.max(p.castT, 0.4);
  p.atkStep = 0;
  g.banner = { text: "SOVEREIGN OF THE OBSIDIAN NIGHT — DASH TELEPORT · AUTO CRIT", t: 2 };
  sfx(g, "shadow_sovereign");
  puff(g, 10, p.x, p.y + 1.2, p.z, 40, 7);
}
/** T aktif: dash = teleport instan sejauh `od.blink` (dipanggil dari blok dash). true = dash diganti teleport. */
export function shadowDashBlink(g: Game) {
  const S = g.firman.shadow,
    p = g.p;
  if (g.active !== FIRMAN_HERO || !S?.on || S.odT <= 0) return false;
  const ox = p.x,
    oz = p.z;
  const to = shadowReach(g, p.x, p.z, Math.atan2(p.dx, p.dz), SH.od.blink);
  p.x = to.x;
  p.z = to.z;
  p.dashT = 0;
  shadowTele(g, ox, oz, p.x, p.z);
  sfx(g, "shadow_blink");
  return true;
}
/** ULTIMATE "I Am... Obsidian Blue Atomic": barier biru-hitam melebihi Uruk (3 dtk) → ledakan nuklir biru. */
function shadowAtomic(g: Game, h: Game["heroes"][number]) {
  const S = g.firman.shadow!,
    p = g.p,
    Q = SH.ult;
  h.fCd = SH.cd.f;
  if (S.stab) shadowThrustEnd(g);
  S.atomic = { t: 0, x: p.x, z: p.z, y: p.y, hit: false, n: 0 };
  p.castT = Q.dome + Q.blast + Q.tail;
  p.iframe = Math.max(p.iframe, p.castT + 0.3);
  p.atkStep = 0;
  p.atkT = 0;
  // REVISI v64: kalimat ulti HANYA tampil sesaat di awal melancarkan (tidak lagi sampai ledakan selesai)
  g.banner = { text: "I AM... OBSIDIAN BLUE ATOMIC", t: 2.2 };
  sfx(g, "shadow_barrier");
  sfx(g, "firman_page");
}
function shadowUpdate(g: Game, dt: number) {
  const S = g.firman.shadow;
  if (!S) return;
  const p = g.p;
  S.cd = max0(S.cd - dt);
  if (S.gazeT >= 0) S.gazeT = S.gazeT > 0.8 ? -1 : S.gazeT + dt;
  // efek yang sedang berjalan tetap selesai walau wujud dilepas
  for (const q of S.slashes) q.t += dt;
  if (S.slashes.some((q) => q.t > 0.55)) S.slashes = S.slashes.filter((q) => q.t <= 0.55);
  for (const q of S.waves) q.t += dt;
  if (S.waves.some((q) => q.t > 0.7)) S.waves = S.waves.filter((q) => q.t <= 0.7);
  for (const q of S.blood) q.t += dt;
  // REVISI v47: noda darah di lantai bertahan ±6 dtk (dulu 1,1 dtk)
  if (S.blood.some((q) => q.t > 6)) S.blood = S.blood.filter((q) => q.t <= 6);
  for (const q of S.tele) q.t += dt;
  if (S.tele.some((q) => q.t > 0.5)) S.tele = S.tele.filter((q) => q.t <= 0.5);
  for (const e of g.enemies) if (e.shDefT) e.shDefT = max0(e.shDefT - dt);
  // Dual Gaze: api biru berkala
  const G = SH.gaze;
  for (const m of S.gaze) {
    m.t -= dt;
    m.tick -= dt;
    if (m.tick <= 0 && m.t > 0) {
      m.tick += G.tick;
      const e = g.enemies.find((q) => q.id === m.id && !q.dead);
      // REVISI v48: tanpa damage berkala (dulu angka kuning emas beruntun seperti tembakan) — hanya slow + api biru
      if (!e) m.t = 0;
      else if (G.burnDps > 0) damage(g, e, G.burnDps * G.tick, { ...SHADOW_HIT, reaction: false });
    }
  }
  if (S.gaze.some((m) => m.t <= 0)) S.gaze = S.gaze.filter((m) => m.t > 0);
  // Q: benang biru tetap berjalan sampai habis walau wujud dilepas
  if (S.threads) {
    const b = S.threads,
      Q = SH.thread;
    b.t += dt;
    if (!b.hit && b.t >= Q.rise) {
      b.hit = true;
      for (const e of g.enemies) {
        if (e.dead || e.spawnT > 0 || d2(b.x, b.z, e.x, e.z) > (Q.r + e.r) ** 2) continue; // v42: AoE seluruh area
        b.ids.push(e.id);
        e.bindT = Math.max(e.bindT, Q.bind);
        e.wind = 0;
        e.shDefT = Math.max(e.shDefT ?? 0, Q.defDur);
        if (e.kind !== 2) {
          e.rootT = Math.max(e.rootT ?? 0, Q.bind);
          e.rootX = e.x;
          e.rootZ = e.z;
        }
        damage(g, e, Q.dmg, SHADOW_HIT);
        shadowBleed(g, e, Math.atan2(e.x - b.x, e.z - b.z), 12, e.kind === 2);
      }
      g.shake = Math.max(g.shake, 0.3);
      g.banner = { text: `HUNDRED AZURE THREADS — ${b.ids.length} MUSUH TERIKAT · DEF −${Math.round(Q.defDown * 100)}%`, t: 1.6 };
      sfx(g, "shadow_pierce");
    }
    if (b.hit) {
      b.tick += dt;
      while (b.tick >= Q.tick) {
        b.tick -= Q.tick;
        for (const e of g.enemies) {
          if (e.dead || !b.ids.includes(e.id)) continue;
          damage(g, e, Q.dps * Q.tick, { ...SHADOW_HIT, reaction: false });
        }
      }
    }
    if (b.t >= Q.rise + Q.bind) S.threads = null;
  }
  // C: duri slime hitam — 2 gelombang (dalam lalu cincin luar), tetap selesai walau wujud dilepas
  S.cCd = max0((S.cCd ?? 0) - dt);
  if (S.spikes) {
    const k = S.spikes,
      K = SH.spike;
    k.t += dt;
    const wave = (r0: number, r1: number, dmg: number, big: boolean) => {
      let n = 0;
      for (const e of g.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        const d = Math.hypot(e.x - k.x, e.z - k.z);
        if (d < r0 - e.r || d > r1 + e.r) continue;
        n++;
        if (!k.ids.includes(e.id)) k.ids.push(e.id);
        damage(g, e, dmg, SHADOW_HIT);
        e.bindT = Math.max(e.bindT, K.stun);
        e.wind = 0;
        if (e.kind !== 2) {
          e.rootT = Math.max(e.rootT ?? 0, K.stun);
          e.rootX = e.x;
          e.rootZ = e.z;
        }
        shadowBleed(g, e, Math.atan2(e.x - k.x, e.z - k.z) + Math.PI, big ? 20 : 12, big || e.kind === 2);
      }
      return n;
    };
    if (!k.w1 && k.t >= K.rise) {
      k.w1 = true;
      const n = wave(0, K.r, K.dmg, true);
      g.shake = Math.max(g.shake, 0.55);
      g.hitstop = Math.max(g.hitstop, n ? 0.06 : 0);
      g.banner = { text: `ABYSSAL BLOODTHORN — ${n} MUSUH TERTUSUK`, t: 1.4 };
      sfx(g, "shadow_spike");
    }
    if (!k.w2 && k.t >= K.rise2) {
      k.w2 = true;
      wave(K.r, K.r2, K.dmg2, false);
      g.shake = Math.max(g.shake, 0.35);
      sfx(g, "shadow_spike2");
    }
    if (k.t >= K.life) S.spikes = null;
  }
  if (!S.on) {
    S.stab = null;
    return;
  }
  if (g.active !== FIRMAN_HERO) {
    shadowEnd(g, "");
    return;
  }
  S.morph += dt;
  S.odT = max0(S.odT - dt);
  // fajar (05.00) → wujud bayangan berakhir sendiri (kecuali sedang melepaskan ultimate)
  if (!S.atomic && !shadowHourOk(gameHour(g))) {
    shadowEnd(g, "FAJAR TIBA — WUJUD BAYANGAN BERAKHIR");
    return;
  }
  // R: jendela tekan manual
  if (S.stab) {
    S.stab.t += dt;
    S.stab.win -= dt;
    if (S.stab.n >= SH.stab.max ? S.stab.t > 0.3 : S.stab.win <= 0) shadowThrustEnd(g);
  }
  // E: kedipan → muncul di belakang → tebas punggung + terpental + stun
  if (S.blink) {
    const m = S.blink,
      B = SH.blink;
    m.t += dt;
    if (!m.done && m.t >= B.delay) {
      m.done = true;
      const tgt = g.enemies.find((e) => e.id === m.tid && !e.dead);
      shadowTele(g, m.ox, m.oz, m.bx, m.bz);
      p.x = m.bx;
      p.z = m.bz;
      if (tgt) m.yaw = Math.atan2(tgt.x - p.x, tgt.z - p.z);
      p.yaw = m.yaw;
      const fx = Math.sin(m.yaw),
        fz = Math.cos(m.yaw);
      const hitN: Enemy[] = [];
      for (const e of g.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        const isT = e === tgt;
        const dx = e.x - p.x,
          dz = e.z - p.z,
          fw = dx * fx + dz * fz;
        if (!isT && (fw < -0.5 || d2(p.x, p.z, e.x, e.z) > (B.cleave + e.r) ** 2)) continue;
        damage(g, e, isT ? B.dmg : B.dmg * 0.4, { ...SHADOW_HIT, crit: true });
        hitN.push(e);
      }
      for (const e of hitN) {
        // terpental menjauh dari Firman (searah tebasan) + stun
        const kb = e.kind === 2 ? B.knockBoss : B.knock;
        let nx = e.x + fx * kb,
          nz = e.z + fz * kb;
        if (!g.explore) {
          const q = constrainTerrain(g.wave, nx, nz);
          nx = q.x;
          nz = q.z;
        } else if (exploreFloor(nx, nz) >= 1e3) {
          nx = e.x;
          nz = e.z;
        }
        e.x = nx;
        e.z = nz;
        if (e.rootT && e.rootT > 0) {
          e.rootX = nx;
          e.rootZ = nz;
        }
        e.bindT = Math.max(e.bindT, B.stun);
        e.wind = 0;
        shadowBleed(g, e, m.yaw, e === tgt ? 18 : 8, e === tgt);
      }
      S.slashes.push({ x: p.x, y: p.y + 1.1, z: p.z, yaw: m.yaw, t: 0, k: 4, r: 4 });
      g.shake = Math.max(g.shake, 0.32);
      g.hitstop = Math.max(g.hitstop, 0.05);
      sfx(g, "shadow_heavy");
    }
    if (m.t >= B.delay + B.rec) S.blink = null;
  }
  // ULTIMATE: I Am... Obsidian Blue Atomic
  if (S.atomic) {
    const a = S.atomic,
      Q = SH.ult;
    a.t += dt;
    if (a.t < Q.dome) {
      // barier: semua musuh tertahan
      for (const e of g.enemies) {
        if (e.dead) continue;
        if (e.kind === 2) e.slowT = Math.max(e.slowT, 0.4);
        else {
          e.rootT = Math.max(e.rootT ?? 0, 0.4);
          e.rootX ??= e.x;
          e.rootZ ??= e.z;
        }
      }
      g.shake = Math.max(g.shake, 0.08 + 0.16 * (a.t / Q.dome));
    } else if (!a.hit) {
      a.hit = true;
      for (const e of g.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        damage(g, e, Q.dmg, { ...SHADOW_HIT, pure: true, reaction: false });
        a.n++;
      }
      g.shake = Math.max(g.shake, 1.6);
      sfx(g, "shadow_nuke");
    } else if (a.t < Q.dome + Q.blast) g.shake = Math.max(g.shake, 0.6);
    if (a.t >= Q.dome + Q.blast + Q.tail) S.atomic = null;
  }
}

function firmanUpdate(g: Game, dt: number) {
  const st = g.firman,
    p = g.p;
  st.swordT = max0(st.swordT - dt);
  if (st.slashes) {
    for (const s of st.slashes) s.t += dt;
    if (st.slashes.some((s) => s.t > 0.5)) st.slashes = st.slashes.filter((s) => s.t <= 0.5);
  }
  // peluru air homing
  for (const b of st.bullets) {
    b.life -= dt;
    b.age += dt;
    const t = b.tid >= 0 ? g.enemies.find((e) => e.id === b.tid && !e.dead) : undefined;
    const sp = FIRMAN.atk.speed;
    if (t) {
      const dx = t.x - b.x,
        dy = enemyAimY(t) - b.y,
        dz = t.z - b.z,
        d = Math.hypot(dx, dy, dz) || 1,
        k = 1 - Math.exp(-12 * dt);
      b.vx += ((dx / d) * sp - b.vx) * k;
      b.vy += ((dy / d) * sp - b.vy) * k;
      b.vz += ((dz / d) * sp - b.vz) * k;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    for (const e of g.enemies) {
      if (e.dead || e.spawnT > 0 || d2(b.x, b.z, e.x, e.z) > (FIRMAN.atk.r + e.r) ** 2) continue;
      damage(g, e, b.dmg, FIRMAN_HIT);
      firmanSplash(g, b.x, b.z, 0.9, 2);
      sfx(g, "firman_hit");
      b.life = 0;
      break;
    }
  }
  if (st.bullets.some((b) => b.life <= 0)) st.bullets = st.bullets.filter((b) => b.life > 0);
  for (const s of st.splashes) s.t += dt;
  if (st.splashes.some((s) => s.t > 1)) st.splashes = st.splashes.filter((s) => s.t <= 1);
  // rantai Abyss
  const E = FIRMAN.e;
  for (const c of st.chains) {
    c.t += dt;
    const tgt = c.tid >= 0 ? g.enemies.find((e) => e.id === c.tid && !e.dead) : undefined;
    if (tgt && c.hit) {
      c.ex = tgt.x;
      c.ez = tgt.z;
    }
    if (!c.hit && c.t >= c.d + E.delay) {
      c.hit = true;
      if (tgt) {
        c.ex = tgt.x;
        c.ez = tgt.z;
      }
      firmanSplash(g, c.ex, c.ez, 0.9, 3);
      for (const e of g.enemies) {
        if (e.dead || e.spawnT > 0 || (e !== tgt && d2(c.ex, c.ez, e.x, e.z) > (E.r + e.r) ** 2))
          continue;
        damage(g, e, E.dmg, FIRMAN_HIT);
        e.slowT = Math.max(e.slowT, E.slow);
        if (e.kind === 2) {
          // seperti Enkidu: boss dijerat sebentar, lalu duri rantai terus mengoyak selama 7 dtk
          if ((e.thornT ?? 0) <= 0) {
            e.bindT = Math.max(e.bindT, 1.2);
            e.wind = 0;
            g.tele = g.tele.filter((t) => t.owner !== e.id);
          }
          e.thornT = E.slow;
          e.thornTick = e.thornTick ?? E.thornTick;
        } else {
          e.bindT = Math.max(e.bindT, E.bind);
          e.wind = 0;
        }
      }
    }
  }
  if (st.chains.some((c) => c.t > c.d + E.delay + c.dur))
    st.chains = st.chains.filter((c) => c.t <= c.d + E.delay + c.dur);
  // duri rantai pada boss
  for (const e of g.enemies) {
    if (!e.thornT || e.dead) continue;
    e.thornT = max0(e.thornT - dt);
    e.thornTick = (e.thornTick ?? E.thornTick) - dt;
    if (e.thornTick <= 0) {
      e.thornTick += E.thornTick;
      damage(g, e, E.thornDps * E.thornTick, { ...FIRMAN_HIT, reaction: false });
    }
    e.slowT = Math.max(e.slowT, 0.2);
  }
  if (st.grim) {
    st.grim.t += dt;
    if (st.grim.t >= st.grim.dur) st.grim = null;
  }
  for (const e of g.enemies) if (e.defDownT) e.defDownT = max0(e.defDownT - dt);
  // water jet
  const J = st.jet,
    Q = FIRMAN.q;
  if (J) {
    J.t += dt;
    const ux = Math.sin(J.yaw0),
      uz = Math.cos(J.yaw0);
    p.yaw = J.yaw;
    if (!J.thrustDone && J.t >= Q.aim + Q.thrust * 0.6) {
      J.thrustDone = true;
      for (const e of g.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        const dx = e.x - p.x,
          dz = e.z - p.z,
          along = dx * ux + dz * uz,
          perp = Math.abs(dx * uz - dz * ux);
        if (along < 0 || along > J.len + e.r || perp > Q.w + e.r) continue;
        damage(g, e, Q.thrustDmg, { ...FIRMAN_HIT, crit: true });
        firmanBlood(g, e, J.yaw0);
      }
      g.shake = Math.max(g.shake, 0.7);
      g.hitstop = Math.max(g.hitstop, 0.06);
      sfx(g, "firman_pierce");
    }
    const s0 = Q.aim + Q.thrust;
    if (J.t > s0 && J.t <= s0 + Q.sweep) {
      const k = (J.t - s0) / Q.sweep,
        ease = k * k * (3 - 2 * k);
      const prevSw =
        Q.arc *
        ((Math.max(0, J.t - dt - s0) / Q.sweep) ** 2 *
          (3 - (2 * Math.max(0, J.t - dt - s0)) / Q.sweep));
      const nowSw = Q.arc * ease;
      J.yaw = J.yaw0 + J.dir * nowSw;
      for (const e of g.enemies) {
        if (e.dead || e.spawnT > 0 || J.hit.includes(e.id)) continue;
        const d = Math.sqrt(d2(p.x, p.z, e.x, e.z));
        if (d > J.len + e.r) continue;
        // sudut relatif searah tebasan (0..2π) — mendukung tebasan putar penuh 360°
        let rel = (Math.atan2(e.x - p.x, e.z - p.z) - J.yaw0) * J.dir;
        rel = ((rel % TAU) + TAU) % TAU;
        const pad = Math.atan2(e.r, Math.max(d, 0.5)) + 0.03;
        if (rel - pad > nowSw || rel + pad < prevSw) continue;
        J.hit.push(e.id);
        damage(g, e, Q.sweepDmg, { ...FIRMAN_HIT, crit: true });
        firmanBlood(g, e, J.yaw + (J.dir * Math.PI) / 2);
        g.hitstop = Math.max(g.hitstop, 0.03);
      }
    }
    if (J.t >= s0 + Q.sweep + 0.35) st.jet = null;
  }
}
/** AI musuh yang terkena Grimoire: menyerang musuh lain terdekat. */
function charmedAI(g: Game, e: Enemy, dt: number, sm: number) {
  e.charmT = max0((e.charmT ?? 0) - dt);
  e.charmCd = max0((e.charmCd ?? 0) - dt);
  let best: Enemy | null = null,
    bd = 1e9;
  for (const o of g.enemies) {
    if (o === e || o.dead || o.spawnT > 0) continue;
    const d = d2(e.x, e.z, o.x, o.z);
    if (d < bd) {
      bd = d;
      best = o;
    }
  }
  if (!best) {
    e.anim += dt * 0.3;
    return;
  }
  const dx = best.x - e.x,
    dz = best.z - e.z,
    d = Math.sqrt(bd) || 1,
    reach = e.r + best.r + 0.9;
  e.yaw = Math.atan2(dx, dz);
  if (d > reach) {
    const q = constrainTerrain(
      g.wave,
      e.x + (dx / d) * e.speed * 1.2 * sm * dt,
      e.z + (dz / d) * e.speed * 1.2 * sm * dt,
    );
    e.x = q.x;
    e.z = q.z;
    e.anim += dt * sm;
  } else if ((e.charmCd ?? 0) <= 0) {
    e.charmCd = FIRMAN.r.foeCd;
    damage(g, best, FIRMAN.r.foeDmg * (e.kind === 2 ? 2.5 : 1), {
      c: 10,
      source: FIRMAN_HERO,
      reaction: false,
    });
    addFx(
      g,
      FX.SLASH,
      e.x + Math.sin(e.yaw) * 0.8,
      1,
      e.z + Math.cos(e.yaw) * 0.8,
      0.25,
      1.6,
      e.yaw,
      10,
      e.id % 2,
    );
  }
}

function spawnEnemy(
  g: Game,
  kind: Enemy["kind"],
  hpMul: number,
  atkMul: number,
  at?: { x: number; z: number },
) {
  const a = rnd() * TAU;
  const r = kind === 2 ? 12 : 12 + rnd() * (isWideRegionStage(g.wave) ? 13 : 7);
  const boss = kind === 2 ? bossType(g.wave) : 0;
  const mini = kind === 2 && boss < 3 ? miniBossIndex(g.wave) : -1;
  const base = mini >= 0 ? MINI_BOSSES[mini] : kind === 2 ? bossDef(boss) : ENEMY_STATS[kind];
  if (!base) return;
  // Qin kini 1 bar HP (3 fase per persentase) — total HP tetap setara 2.4 bar lama
  const hp = base.hp * (kind === 2 ? waveSpec(g.wave).bossHpMul : hpMul);
  const king = kind === 2 && boss === KING_BOSS;
  const x = king ? 0 : at ? at.x : Math.cos(a) * r;
  const z = king ? -22 : at ? at.z : Math.sin(a) * r;
  const barrier = shieldElement(g.wave, kind, rnd());
  const elite =
    kind !== 2 &&
    legacyWave(g.wave) >= 30 &&
    rnd() < Math.min(0.1 + (legacyWave(g.wave) - 30) * 0.004, HOSTILE_ATK.eliteCap)
      ? 1 + Math.floor(rnd() * 3)
      : 0;
  const atkScale = kind !== 2 || king ? 1 : boss >= 3 ? HOSTILE_ATK.world : HOSTILE_ATK.boss;
  const shield =
    kind === 2
      ? boss >= 4 && !king
        ? hp * 0.12
        : 0
      : barrier >= 0
        ? hp * (kind === 4 ? 0.55 : 0.35)
        : 0;
  const shieldEl =
    kind === 2 && shield > 0
      ? boss === 3
        ? 0
        : boss === 4 || boss === ODA_BOSS
          ? 4
          : boss === 5
            ? 2
            : 1
      : barrier;
  const lives3 =
    boss === 5
      ? QIN.lives
      : boss === 6
        ? CYRUS.lives
        : boss === GAJAH_BOSS
          ? GAJAH.lives
          : boss === ODA_BOSS
            ? ODA.lives
            : 2;
  g.enemies.push({
    id: g.nextId++,
    kind,
    boss,
    shield,
    maxShield: shield,
    shieldEl,
    elite,
    lives: king ? KING.lives : kind === 2 && boss >= 3 ? lives3 : 1,
    maxLives: king ? KING.lives : kind === 2 && boss >= 3 ? lives3 : 1,
    stagger: hp * 0.12,
    maxStagger: hp * 0.12,
    staggerT: 0,
    staggerRecovery: 0,
    aura: -1,
    auraT: 0,
    reactionCd: 0,
    shredT: 0,
    zone: mobZone(g.wave),
    tacticT: 3 + rnd() * 3,
    phase: 1,
    attack: -1,
    x,
    z,
    y: 0,
    yaw: 0,
    hp,
    maxHp: hp,
    atk:
      base.atk *
      atkMul *
      atkScale *
      (kind !== 2
        ? ([1, 1, CHINA_MOB_ATK, PERSIA_MOB_ATK, 1, NUSA_MOB_ATK, JAPAN_MOB_ATK][mobZone(g.wave)] ??
          1)
        : 1),
    r: base.r,
    speed: base.speed * (0.9 + rnd() * 0.2) * (elite === 2 ? 1.35 : 1),
    bindT: 0,
    vulnT: 0,
    slowT: 0,
    freezeT: 0,
    hitT: 0,
    wind: 0,
    atkCd: (1 + rnd()) * (elite === 2 ? 0.72 : 1),
    anim: rnd() * 6,
    spawnT: 0.7,
    dead: false,
    mini: mini >= 0 ? mini : undefined,
    mv: null,
  });
  addFx(g, FX.RING, x, 0.1, z, 0.7, base.r * 2.5, 0, kind === 2 && boss >= 3 ? wbColour(boss) : 4);
  if (kind === 2 && boss >= 3) {
    addFx(g, FX.DOME, x, 0, z, 1.2, base.r * 3, 0, wbColour(boss));
    g.shake = 0.7;
  }
  if (king) {
    const e = g.enemies[g.enemies.length - 1]!;
    e.yaw = 0;
    g.king = {
      portals: [],
      open: 0,
      mode: 0,
      t: 0,
      dur: 0,
      acc: 0,
      fired: 0,
      fx: 0,
      fz: 0,
      focusShare: 0,
      blades: [],
      enkidu: null,
      enuma: null,
      rift: 0,
      exhaust: 0,
      phase2: false,
      warn: "",
      warnT: 0,
      cycle: 0,
      sk: null,
      sky: [],
      sniperT: 0,
      vimana: null,
      intro: { t: 0, line: 0 },
    };
    // Pembukaan: duduk di singgasana dulu (tidak bisa diserang), lalu turun ke arena dengan langkah angkuh
    const [sx, sy, sz] = kingThronePath(0);
    e.x = sx;
    e.y = sy;
    e.z = sz;
    e.spawnT = 99;
  }
}
/**
 * musuh tidak muncul sekaligus. Ronde dibuka 4 musuh melee;
 * saat sisa musuh ≤ 2, bala bantuan datang (gelombang pertama: 4 musuh + 1 musuh elit), berulang sampai
 * seluruh pasukan lantai ini keluar.
 */
interface Reinforce {
  queue: Enemy["kind"][];
  elite: number;
  eliteDone: boolean;
  hpMul: number;
  atkMul: number;
  wave: number;
}
const reinf = new WeakMap<Game, Reinforce>();
/** Munculkan musuh elit: mini-boss turun tier (rig & skill lama), atau mob biasa bermodifier elit. */
function spawnEliteFoe(g: Game, r: Reinforce) {
  const mini = r.elite;
  if (mini >= 0 && MINI_BOSSES[mini]) {
    const def = MINI_BOSSES[mini]!,
      sc = eliteMiniScale(mini);
    spawnEnemy(g, 2, waveSpec(g.wave).bossHpMul, r.atkMul);
    const e = g.enemies[g.enemies.length - 1];
    if (!e || e.kind !== 2) return;
    const hp = def.hp * waveSpec(g.wave).bossHpMul * sc.hp;
    e.boss = 0;
    e.mini = mini;
    e.eliteMini = true;
    e.hp = e.maxHp = hp;
    e.stagger = e.maxStagger = hp * 0.12;
    e.shield = e.maxShield = 0;
    e.lives = e.maxLives = 1;
    e.atk = def.atk * r.atkMul * HOSTILE_ATK.boss * sc.atk;
    e.r = def.r;
    e.speed = def.speed;
    e.atkCd = 2.4;
    g.banner = { text: `MUSUH ELIT — ${def.name}`, t: 2.6 };
    // Sun Tzu elit tetap memimpin prajurit Tiongkok yang ada di arena (tanpa pasukan tambahan)
    if (mini === SUN_TZU_MINI)
      drills.set(g, { cmdId: e.id, order: 0, ids: [], frame: -1, cx: 0, cz: 0 });
    return;
  }
  const kinds = [1, 4, 5, 3] as const;
  spawnEnemy(g, kinds[Math.floor(rnd() * kinds.length)]!, r.hpMul, r.atkMul);
  const e = g.enemies[g.enemies.length - 1];
  if (e && e.kind !== 2 && e.elite === 0) {
    e.elite = 1 + Math.floor(rnd() * 3);
    if (e.elite === 2) {
      e.speed *= 1.35;
      e.atkCd *= 0.72;
    }
  }
}
/** Dipanggil tiap frame selama ronde berjalan: kirim bala bantuan saat sisa musuh ≤ 2. */
function updateReinforcements(g: Game) {
  const r = reinf.get(g);
  if (!r) return;
  if (r.wave !== g.wave || g.bossTest) {
    reinf.delete(g);
    return;
  }
  let alive = 0;
  for (const e of g.enemies) if (!e.dead) alive++;
  if (alive > REINFORCE.trigger) return;
  const n = Math.min(REINFORCE.batch, r.queue.length);
  for (let i = 0; i < n; i++) spawnEnemy(g, r.queue.shift()!, r.hpMul, r.atkMul);
  if (!r.eliteDone) {
    r.eliteDone = true;
    spawnEliteFoe(g, r);
  } else if (n > 0 && g.banner.t <= 0.5) g.banner = { text: "BALA BANTUAN MUSUH DATANG!", t: 1.8 };
  if (r.eliteDone && r.queue.length === 0) reinf.delete(g);
}
/** Untuk uji/debug: jumlah musuh bala bantuan yang masih menunggu (0 = tidak ada). */
export function pendingReinforcements(g: Game) {
  const r = reinf.get(g);
  return r ? r.queue.length + (r.eliteDone ? 0 : 1) : 0;
}
/** Untuk uji/debug: batalkan bala bantuan lantai ini. */
export function clearReinforcements(g: Game) {
  reinf.delete(g);
}
function spawnWave(g: Game) {
  const w = waveSpec(g.wave);
  reinf.delete(g);
  // World Boss (10/20/30/40/41) tampil SENDIRIAN — tanpa kroco, biar pertarungan lebih ringan & fokus.
  if (!w.world) {
    // Pasukan lengkap lantai ini (komposisi lama tetap), lalu dibuka 4 musuh melee dulu.
    const melee: Enemy["kind"][] = [];
    for (let i = 0; i < w.slimes; i++) melee.push(0);
    for (let i = 0; i < w.goblins; i++) melee.push(1);
    const rest: Enemy["kind"][] = [];
    for (let i = 0; i < w.bats; i++) rest.push(3);
    for (let i = 0; i < w.brutes; i++) rest.push(4);
    for (let i = 0; i < w.shamans; i++) rest.push(5);
    // selang-seling melee & lainnya pada antrean, jadi tiap gelombang bala bantuan bervariasi
    const first = melee.splice(0, REINFORCE.initial);
    while (first.length < REINFORCE.initial) first.push(first.length % 2 ? 1 : 0);
    const queue: Enemy["kind"][] = [];
    while (melee.length || rest.length) {
      if (melee.length) queue.push(melee.shift()!);
      if (rest.length) queue.push(rest.shift()!);
    }
    while (queue.length < REINFORCE.batch) queue.push(queue.length % 2 ? 0 : 1);
    for (const k of first) spawnEnemy(g, k, w.hpMul, w.atkMul);
    reinf.set(g, {
      queue,
      elite: eliteMiniIndex(g.wave),
      eliteDone: false,
      hpMul: w.hpMul,
      atkMul: w.atkMul,
      wave: g.wave,
    });
  }
  if (w.boss) {
    spawnEnemy(g, 2, w.bossHpMul, w.atkMul);
    // Xiao datang bersama saudari kembarnya, Ming.
    if (miniBossIndex(g.wave) === TWIN_MINI.lead) {
      const lead = g.enemies[g.enemies.length - 1];
      if (lead) {
        lead.x = -5;
        lead.z = -10;
      }
      spawnEnemy(g, 2, w.bossHpMul, w.atkMul, { x: 5, z: -10 });
      const tw = g.enemies[g.enemies.length - 1],
        def = MINI_BOSSES[TWIN_MINI.twin];
      if (tw && def && tw !== lead) {
        const hp = def.hp * w.bossHpMul;
        tw.mini = TWIN_MINI.twin;
        tw.hp = tw.maxHp = hp;
        tw.stagger = tw.maxStagger = hp * 0.12;
        tw.atk = def.atk * w.atkMul * HOSTILE_ATK.boss;
        tw.r = def.r;
        tw.speed = def.speed;
        tw.atkCd = 2.2;
      }
    }
  }
  if (w.boss && !w.world) {
    const mb = MINI_BOSSES[miniBossIndex(g.wave)];
    if (mb) g.banner = { text: `BOSS — ${mb.name}`, t: 3 };
    // Sun Tzu datang dengan pasukannya dan langsung mengambil alih komando semua prajurit.
    if (miniBossIndex(g.wave) === SUN_TZU_MINI) {
      const cmd = g.enemies.find((o) => o.kind === 2 && o.mini === SUN_TZU_MINI && !o.dead);
      if (cmd) {
        cmd.x = 0;
        cmd.z = -22;
        // pasukan lebih besar (12 prajurit) — kekuatan Sun Tzu ada pada formasinya, bukan serangannya sendiri
        for (let i = 0; i < 12; i++)
          spawnEnemy(
            g,
            ([0, 1, 1, 5, 0, 1, 5, 4, 0, 1, 5, 4] as const)[i]!,
            w.hpMul * 0.8,
            w.atkMul,
            { x: -9 + (i % 4) * 6, z: -14 - Math.floor(i / 4) * 2.5 },
          );
        drills.set(g, { cmdId: cmd.id, order: 0, ids: [], frame: -1, cx: 0, cz: 0 });
        g.banner = { text: 'BOSS — Sun Tzu · "Pasukan, bentuk formasi!"', t: 3.5 };
      }
    }
  }
  if (w.world) {
    const def = bossDef(bossType(g.wave));
    g.banner = {
      text: g.wave === SECRET_STAGE ? "LANTAI 101 — TRIAL OF HUMANITY" : `WORLD BOSS — ${def.name}`,
      t: 4,
    };
  }
  sfx(g, w.boss ? "boss" : "wave");
}

/** Every World Boss has seven normal patterns plus one charged ultimate with explicit counterplay. */
function beginWorldNuke(g: Game, e: Enemy) {
  const index = e.boss - 3;
  const cfg = WORLD_NUKES[index] ?? WORLD_NUKES[0];
  const rot = rnd() * TAU;
  const safe =
    index === 0
      ? [
          { x: -7, z: 5, r: cfg.safeR },
          { x: 7, z: 5, r: cfg.safeR },
          { x: 0, z: -8, r: cfg.safeR },
        ]
      : index === 3
        ? // Dekret Api Suci: 3 altar api suci di posisi acak (berjarak sama) — lari ke salah satunya!
          [0, 1, 2].map((i) => {
            const a = rot + (i * TAU) / 3,
              r = 10 + rnd() * 6;
            return { x: Math.cos(a) * r, z: Math.sin(a) * r, r: cfg.safeR };
          })
        : [];
  g.bossNuke = {
    boss: e.boss,
    x: 0,
    z: 0,
    t: 0,
    dur: cfg.dur,
    radius: cfg.radius,
    safe,
    tick: 0.15,
    done: false,
  };
  g.banner = { text: `ULTIMATE — ${cfg.hint}`, t: cfg.dur };
  e.atkCd = cfg.dur + 1.5;
  sfx(g, index === 0 ? "ice_e" : index === 1 ? "obs_boom" : index === 2 ? "pillar" : "holy_q");
}

/** amarah World Boss 75/100 (bertambah tiap selesai nuke). */
const nukeRage = new WeakMap<Enemy, number>();
/** Damage nuke: frac × Max HP, menembus shield, taunt & berkah boss. */
function nukeHit(g: Game, frac: number) {
  const sh = g.shield,
    ta = g.tauntOn;
  g.shield = 0;
  g.tauntOn = false;
  g.p.iframe = 0;
  hurt(g, (g.maxHp * frac) / (1 - BOSS_BLESSING.reduction), false);
  if (g.phase === "playing") {
    g.shield = sh;
    g.tauntOn = ta;
  }
}
function updateWorldNuke(g: Game, dt: number) {
  const n = g.bossNuke;
  if (!n) return;
  const e = g.enemies.find(
    (enemy) => enemy.id !== 0 && enemy.boss === n.boss && enemy.kind === 2 && !enemy.dead,
  );
  if (!e) {
    g.bossNuke = null;
    return;
  }
  n.t += dt;
  n.tick -= dt;
  const p = g.p;
  if (!n.done) {
    if (n.boss === 5) {
      const dx = n.x - p.x,
        dz = n.z - p.z,
        length = Math.hypot(dx, dz);
      if (length > 1 && length < 20 && n.t < n.dur - 0.45) {
        const pull = 3.4 * (1 - length / 24);
        p.x += (dx / length) * pull * dt;
        p.z += (dz / length) * pull * dt;
      }
    }
    if (n.tick <= 0 && n.t < n.dur - 0.7) {
      n.tick = n.boss === 4 ? 0.48 : 0.78;
      if (n.boss === 4) {
        // Lava meteors mark snapshots, leaving time to dash away before each impact.
        for (let i = 0; i < 2; i++) {
          const a = rnd() * TAU,
            r = i * (2 + rnd() * 3);
          const mx = p.x + Math.cos(a) * r,
            mz = p.z + Math.sin(a) * r;
          g.tele.push({
            shape: 0,
            x: mx,
            z: mz,
            yaw: 0,
            r: 3.2,
            ang: 0,
            t: 0,
            dur: 0.85,
            dmg: e.atk * 0.9,
            c: 4,
            v: 2,
            owner: e.id,
          });
          // meteor lava benar-benar terlihat jatuh + semburan api saat menghantam
          bfx(g, BFX.METEOR, mx - 7, 24, mz - 4, 0.85, { x2: mx, z2: mz, d: 0.25, r: 1.3, c: 4 });
          bfx(g, BFX.GEYSER, mx, 0, mz, 1.6, { d: 0.85, r: 2.6, c: 4 });
        }
      } else if (n.boss === 5) {
        // Penghakiman Kaisar: pedang Goujian emas menghujam di dekat pemain selama charge
        for (let i = 0; i < 2; i++) {
          const a = rnd() * TAU,
            r = i * (2 + rnd() * 3),
            x = p.x + Math.cos(a) * r,
            z = p.z + Math.sin(a) * r;
          g.tele.push({
            shape: 0,
            x,
            z,
            yaw: 0,
            r: 2.6,
            ang: 0,
            t: 0,
            dur: 0.95,
            dmg: e.atk * 0.7,
            c: 1,
            v: TELE_SILENT,
            owner: e.id,
          });
          bfx(g, BFX.GOUJIAN, x, 0, z, 1.9, { d: 0.95, r: 1.4, yaw: rnd() * TAU, c: 1 });
        }
      } else if (n.boss === 6) {
        // Sanctuaries stay safe during the charge, not merely on the final frame.
        if (!n.safe.some((zone) => Math.hypot(p.x - zone.x, p.z - zone.z) < zone.r + 3)) {
          // tombak api suci menghujam pemain yang belum berlindung di altar
          g.tele.push({
            shape: 0,
            x: p.x,
            z: p.z,
            yaw: 0,
            r: 2.6,
            ang: 0,
            t: 0,
            dur: 0.9,
            dmg: e.atk * 0.6,
            c: 1,
            v: 0,
            owner: e.id,
          });
          bfx(g, BFX.SUNSPEAR, p.x + 3, 18, p.z + 3, 1.6, {
            x2: p.x,
            z2: p.z,
            d: 0.9,
            r: 1.6,
            c: 4,
          });
        }
      }
    }
    if (n.t >= n.dur) {
      n.done = true;
      const distance = Math.hypot(p.x - n.x, p.z - n.z);
      const sheltered = n.safe.some((zone) => Math.hypot(p.x - zone.x, p.z - zone.z) <= zone.r);
      const escaped = n.safe.length === 0 && distance > n.radius;
      // Koresh: Dekret Api Suci MEMATIKAN (9999) di luar altar api suci.
      // 25/50 = potong 70% Max HP; 75/100 = MATI. Setelah nuke, Qin & Cyrus makin MARAH.
      if (!sheltered && !escaped) nukeHit(g, n.boss >= 5 ? NUKE_HIT.lethal : NUKE_HIT.light);
      if (n.boss === 5 || n.boss === 6) {
        const R = n.boss === 5 ? QIN.rage : CYRUS.rage,
          lv = Math.min(R.max, (nukeRage.get(e) ?? 0) + 1);
        nukeRage.set(e, lv);
        sched(g, 1.4, () => {
          if (!e.dead && g.phase === "playing") {
            g.banner = {
              text: `${n.boss === 5 ? "QIN SHI HUANG" : "CYRUS THE GREAT"} MENGAMUK! (AMARAH ${lv}/${R.max})`,
              t: 2.4,
            };
            addFx(g, FX.DOME, e.x, 0, e.z, 0.8, 4, 0, 4);
            puff(g, 4, e.x, 2, e.z, 40, 10);
            sfx(g, "boss");
            if (n.boss === 6) sfx(g, "persia_horn");
          }
        });
      }
      if (n.boss === 6) {
        // setelah gerhana Cyrus KELELAHAN 4 dtk: berlutut, DEF -50% — celah burst
        e.vulnT = CYRUS.tired.dur;
        e.wind = CYRUS.tired.dur;
        e.atkCd = CYRUS.tired.dur + 0.8;
        g.tele = g.tele.filter((t) => t.owner !== e.id);
        sched(g, 1.3, () => {
          if (!e.dead && g.phase === "playing") g.banner = { text: CYRUS.text.tired, t: 2.6 };
        });
      }
      const colour = wbColour(e.boss);
      // sisa efek boss lama (gerhana hitam + pedang penghakiman) dihapus — cukup ledakan api suci emas
      addFx(g, FX.DOME, n.x, 0, n.z, 1.1, Math.min(n.radius, 20), 0, colour);
      if (n.boss === 6) addFx(g, FX.BEAM, n.x, 0, n.z, 1.0, 3.2, 0, 1);
      addFx(g, FX.RING, n.x, 0.1, n.z, 1.2, Math.min(n.radius, 22), 0, colour);
      puff(g, colour, n.x, 1, n.z, 90, 16);
      g.shake = 1;
      g.banner = {
        text: sheltered || escaped ? "NUKE BERHASIL DIHINDARI" : "NUKE MENGHANTAM",
        t: 1.5,
      };
      sfx(g, n.boss === 3 ? "ice_boom" : n.boss === 6 ? "holy_boom" : "boom");
    }
  }
  if (n.t > n.dur + 1.25) g.bossNuke = null;
}

// Boss skill helpers (boss biasa & World Boss)
/** Warna tema World Boss (palette): Cerberus es, Agni merah, Qin/Cyrus/Gilgamesh/Gajah Mada emas, Oda merah. */
function wbColour(boss: number) {
  return boss === 3 ? 0 : boss === 4 || boss === ODA_BOSS ? 4 : 1;
}
function bfx(
  g: Game,
  k: number,
  x: number,
  y: number,
  z: number,
  dur: number,
  o: Partial<Pick<BFx, "x2" | "y2" | "z2" | "d" | "r" | "yaw" | "c">> = {},
) {
  const b: BFx = {
    k,
    x,
    y,
    z,
    x2: o.x2 ?? x,
    y2: o.y2 ?? 0,
    z2: o.z2 ?? z,
    t: 0,
    d: o.d ?? 0,
    dur,
    r: o.r ?? 1,
    yaw: o.yaw ?? 0,
    c: o.c ?? 0,
  };
  if (g.bfx.length < 260) g.bfx.push(b);
  return b;
}
/** Mulai lompatan / serudukan; posisi akhir dibatasi bentuk arena. */
/** Warna efek pendaratan sesuai tema boss (mini boss / World Boss). */
function bossTint(e: Enemy) {
  if (e.mini !== undefined) return MINI_BOSSES[e.mini]?.c ?? 2;
  return wbColour(e.boss);
}
function bossMove(g: Game, e: Enemy, dur: number, x1: number, z1: number, h: number, dust = 0) {
  const end = constrainTerrain(g.wave, x1, z1);
  e.mv = { t: 0, dur, x0: e.x, z0: e.z, x1: end.x, z1: end.z, h, dust };
  e.yaw = Math.atan2(end.x - e.x, end.z - e.z);
}
/** Menjalankan gerakan skill; true selama boss masih di udara / sedang menyeruduk. */
/** Naga Lantai 75 terbang penuh di Fase 2: ketinggian dasar saat melayang. */
const DRAGON_FLY_H = 6.5;
// slot boss 5 kini Qin Shi Huang (tidak terbang). Konstanta naga dibiarkan agar kode lama tetap terkompilasi.
function flyBase(_e: Enemy) {
  return 0 * DRAGON_FLY_H;
}
function updateBossMove(g: Game, e: Enemy, dt: number) {
  const m = e.mv;
  if (!m) return false;
  m.t += dt;
  const u = Math.min(1, m.t / m.dur);
  // lompatan: horizontal melambat di akhir (berat), tinggi melengkung halus
  const s =
    m.h !== 0 ? 1 - (1 - u) * (1 - u) * (1 - 0.35 * u) : u * u * (3 - 2 * u) * 0.35 + u * 0.65;
  e.x = m.x0 + (m.x1 - m.x0) * s;
  e.z = m.z0 + (m.z1 - m.z0) * s;
  // h < 0 = tukikan dari udara: turun makin cepat dan menghantam tanah tepat di akhir gerakan.
  e.y =
    m.h < 0 ? flyBase(e) * (1 - u * u) : flyBase(e) + (m.h > 0 ? Math.sin(u * Math.PI) * m.h : 0);
  e.anim += dt * (m.h !== 0 ? 0.5 : 3.2);
  if (m.dust >= 0 && m.h === 0) {
    m.dust -= dt;
    if (m.dust <= 0) {
      m.dust = 0.06;
      puff(g, 2, e.x, 0.4, e.z, 6, 4);
    }
  }
  if (u >= 1) {
    e.mv = null;
    e.y = m.h < 0 ? 0 : flyBase(e);
    if (m.h !== 0 && e.y < 0.5) {
      g.shake = Math.max(g.shake, 0.9);
      addFx(g, FX.QUAKE, e.x, 0.05, e.z, 1.1, e.r * 2.4, e.yaw, bossTint(e));
      puff(g, 7, e.x, 0.4, e.z, 18, 7);
    }
  }
  e.wind = Math.max(e.wind, 0.15);
  return true;
}
/** Peringatan lantai untuk skill boss. */
function warnAt(
  g: Game,
  e: Enemy,
  shape: 0 | 1 | 2,
  x: number,
  z: number,
  r: number,
  dur: number,
  mul: number,
  c: number,
  ang = 0,
  v = 0,
  yaw = e.yaw,
) {
  g.tele.push({
    shape,
    x,
    z,
    yaw,
    r,
    ang,
    t: 0,
    dur,
    dmg: e.atk * mul,
    c,
    v,
    elite: e.elite,
    owner: e.id,
  });
  if (v === CELESTIAL_IMPACT.sword || v === CELESTIAL_IMPACT.spear)
    addFx(
      g,
      v === CELESTIAL_IMPACT.sword ? FX.JUDGMENT_SWORD : FX.JUDGMENT_SPEAR,
      x,
      0,
      z,
      dur + 0.6,
      r * 0.4,
      yaw,
      1,
      dur,
    );
}
/** Jalur serudukan: barisan lingkaran yang kena tepat saat boss melintas. */
function chargeLane(
  g: Game,
  e: Enemy,
  tx: number,
  tz: number,
  len: number,
  start: number,
  run: number,
  c: number,
  mul: number,
  v = 0,
) {
  const dx = tx - e.x,
    dz = tz - e.z,
    l = Math.hypot(dx, dz) || 1;
  const ux = dx / l,
    uz = dz / l;
  const end = constrainTerrain(g.wave, e.x + ux * len, e.z + uz * len);
  const real = Math.hypot(end.x - e.x, end.z - e.z);
  const n = Math.max(3, Math.round(real / 2.6));
  for (let i = 1; i <= n; i++) {
    const f = i / n;
    warnAt(
      g,
      e,
      0,
      e.x + (end.x - e.x) * f,
      e.z + (end.z - e.z) * f,
      2.3,
      start + run * f,
      mul,
      c,
      0,
      v,
      Math.atan2(ux, uz),
    );
  }
  return end;
}

const skillBags = new WeakMap<Enemy, number[]>();
/** Boss biasa: dua skill khas per boss, selalu ditandai di lantai dan punya visual sendiri. */
function miniBossAI(g: Game, e: Enemy, d: number, dt: number, sm: number) {
  const p = g.p;
  if (updateBossMove(g, e, dt)) return;
  if (e.wind > 0) {
    e.wind -= dt;
    return;
  }
  const id = e.mini ?? 0;
  const def = MINI_BOSSES[id] ?? MINI_BOSSES[0];
  e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
  if (id === 12 && mingEvade(g, e, d, dt)) return;
  if (id === SUN_TZU_MINI && sunTzuRetreat(g, e, d, dt)) return;
  const keep =
    id === 12
      ? 4.2
      : id === 13
        ? 10
        : id === 14
          ? 6
          : id === 15
            ? 4
            : id === 4
              ? 6
              : id === 5
                ? 3.4
                : id === 6
                  ? 7
                  : id === 7
                    ? 3.6
                    : id === 1
                      ? 7
                      : id === 8
                        ? 6
                        : id === 9
                          ? 2.6
                          : id === 0
                            ? 3.4
                            : id === 11
                              ? 6
                              : id === 10
                                ? 3.2
                                : 4.5;
  if (d > keep) {
    // Wendigo berlari SANGAT cepat saat mengejar dari jauh; Yeti menerjang lebih cepat saat mengamuk.
    const sprint = id === 9 ? (d > 6 ? 1.65 : 1.15) : id === 0 && e.hp < e.maxHp * 0.5 ? 1.2 : 1;
    e.x += Math.sin(e.yaw) * e.speed * sprint * sm * dt;
    e.z += Math.cos(e.yaw) * e.speed * sprint * sm * dt;
    e.anim += dt * sm * sprint;
  }
  e.atkCd -= dt * sm;
  if (e.atkCd > 0) return;
  // Bergantian, sesekali mengulang agar tidak mudah ditebak (mendukung 2 atau 3 skill).
  const nSk = def.skills.length;
  // "kantong skill" — tiap putaran semua skill keluar sekali dengan urutan acak (tetap tak terduga, tapi
  // boss dengan 3-4 skill tidak lagi terjebak mengulang 1-2 jurus saja).
  let bag = skillBags.get(e);
  if (!bag || bag.length === 0) {
    bag = Array.from({ length: nSk }, (_, i) => i);
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [bag[i], bag[j]] = [bag[j]!, bag[i]!];
    }
    if (bag.length > 1 && bag[bag.length - 1] === e.attack)
      [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1]!, bag[0]!];
    skillBags.set(e, bag);
  }
  const skill = bag.pop()!;
  e.attack = skill;
  const c = def.c;
  const W = (
    shape: 0 | 1 | 2,
    x: number,
    z: number,
    r: number,
    dur: number,
    mul: number,
    ang = 0,
    v = 0,
    yaw = e.yaw,
  ) => warnAt(g, e, shape, x, z, r, dur, mul, c, ang, v, yaw);
  const sy = Math.sin(e.yaw),
    cy = Math.cos(e.yaw);
  const alive = () => !e.dead && g.phase === "playing";
  let wind = 1.8;
  if (id >= 12 && id <= 15) {
    chinaMiniSkill(g, e, id, skill, W, alive);
    return;
  }
  if (id >= 4 && id <= 7) {
    persiaMiniSkill(g, e, id, skill, W, alive);
    return;
  }
  if (id >= 16 && id <= 23) {
    regionMiniSkill(g, e, id, skill, W, alive);
    return;
  }

  if (id === 0) {
    if (skill === 0) {
      // Bongkah Es Raksasa — empat bongkah dilempar beruntun lebih cepat, bongkah terakhir raksasa.
      for (let i = 0; i < 4; i++)
        sched(g, i * 0.34, () => {
          if (!alive()) return;
          const big = i === 3;
          const tx = p.x + (i === 0 || big ? 0 : (rnd() - 0.5) * 3.4),
            tz = p.z + (i === 0 || big ? 0 : (rnd() - 0.5) * 3.4);
          W(0, tx, tz, big ? 4.6 : 3.2, 1.0, big ? 1.35 : 1.0, 0, 1);
          bfx(g, BFX.BOULDER, e.x + sy * 1.2, 4.4, e.z + cy * 1.2, 1.0, {
            x2: tx,
            z2: tz,
            y2: 7,
            r: big ? 2.0 : 1.3,
            c: 0,
          });
          sfx(g, "obs_slash");
        });
      wind = 2.1;
    } else if (skill === 1) {
      // Hentakan Longsor: DUA lompatan beruntun mengejar pemain, tiap pendaratan memicu gelombang longsor.
      const slam = (delay: number, big: boolean) =>
        sched(g, delay, () => {
          if (!alive()) return;
          const tx = p.x,
            tz = p.z;
          W(0, tx, tz, big ? 6 : 4.6, 0.85, big ? 1.45 : 1.15, 0, 1);
          if (big) W(2, tx, tz, 12, 1.5, 1.0, 0.5, 1);
          bossMove(g, e, 0.85, tx, tz, big ? 7 : 4.5);
          sched(g, 0.85, () => {
            if (alive()) {
              addFx(g, FX.SPIKES, tx, 0, tz, 1.4, big ? 3.4 : 2.4, 0, 0);
              addFx(g, FX.QUAKE, tx, 0.05, tz, 1.0, big ? 9 : 6, e.yaw, 0);
              puff(g, 0, tx, 0.5, tz, 60, 12);
              g.shake = Math.max(g.shake, big ? 0.8 : 0.5);
            }
          });
        });
      slam(0, false);
      slam(1.15, true);
      e.wind = 2.9;
      e.atkCd = 1.0 + rnd() * 0.8;
      sfx(g, "tele");
      return;
    } else {
      // Amukan Cakar Buas: Yeti menerjang dengan tiga cakaran brutal kiri-kanan-kiri, ditutup raungan memukul dada.
      for (let i = 0; i < 3; i++)
        sched(g, i * 0.5, () => {
          if (!alive()) return;
          e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
          const ux = Math.sin(e.yaw),
            uz = Math.cos(e.yaw);
          bossMove(g, e, 0.32, e.x + ux * 3.2, e.z + uz * 3.2, 0.6);
          sched(g, 0.3, () => {
            if (!alive()) return;
            W(1, e.x, e.z, 6.5, 0.32, 1.1, 0.75, 0, e.yaw);
            addFx(
              g,
              FX.SLASH,
              e.x + ux * 1.5,
              1.6,
              e.z + uz * 1.5,
              0.4,
              5,
              e.yaw + (i % 2 ? -0.5 : 0.5),
              0,
              i % 2,
            );
          });
        });
      sched(g, 1.75, () => {
        if (!alive()) return;
        W(0, e.x, e.z, 7.5, 0.8, 1.2, 0, 1);
        addFx(g, FX.RING, e.x, 0.1, e.z, 0.9, 9, 0, 0);
        sfx(g, "obs_boom");
      });
      e.wind = 2.9;
      e.atkCd = 1.0 + rnd() * 0.8;
      sfx(g, "wing");
      return;
    }
  } else if (id === 1) {
    if (skill === 0) {
      // Napas Maut Beku: Yuki-Onna menghembuskan napas beku berbentuk kipas — tengah, lalu menyapu kiri dan kanan.
      [0, -0.55, 0.55].forEach((o, i) => {
        const dur = 0.95 + i * 0.5;
        W(1, e.x, e.z, 14, dur, 1.1, 0.34, 1, e.yaw + o);
        bfx(g, BFX.FLAME, e.x + sy * 0.8, 2.0, e.z + cy * 0.8, dur + 0.5, {
          d: dur - 0.3,
          r: 14,
          yaw: e.yaw + o,
          c: 0,
        });
      });
      sfx(g, "ice_e");
      wind = 2.4;
    } else if (skill === 1) {
      // Tarian Badai Salju: berputar anggun, enam pusaran salju mengejar pemain lalu badai melingkar di sekelilingnya.
      for (let i = 0; i < 6; i++)
        sched(g, i * 0.38, () => {
          if (!alive()) return;
          W(0, p.x, p.z, 3.4, 1.0, 0.85, 0, 1);
          bfx(g, BFX.BLIZZARD, p.x, 0, p.z, 1.6, { r: 3.4, c: 0 });
        });
      sched(g, 2.4, () => {
        if (!alive()) return;
        W(2, e.x, e.z, 11, 1.0, 1.1, 0.4, 1);
        for (let k = 0; k < 8; k++) {
          const a = (k * TAU) / 8;
          bfx(g, BFX.WISP, e.x, 1.4, e.z, 1.6, {
            x2: e.x + Math.sin(a) * 11,
            z2: e.z + Math.cos(a) * 11,
            d: 0.9,
            c: 0,
          });
        }
      });
      wind = 3.4;
    } else {
      // Pelukan Kekasih Salju: lenyap menjadi salju, muncul di belakang pemain, memeluk dengan es lalu duri es mekar melingkar.
      puff(g, 0, e.x, 1.6, e.z, 40, 8);
      const spot = constrainTerrain(g.wave, p.x - Math.sin(p.yaw) * 4, p.z - Math.cos(p.yaw) * 4);
      e.x = spot.x;
      e.z = spot.z;
      e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
      puff(g, 0, e.x, 1.6, e.z, 40, 8);
      const cx = p.x,
        cz = p.z;
      W(0, cx, cz, 4.2, 1.0, 1.35, 0, 1);
      for (let k = 0; k < 10; k++) {
        const a = (k * TAU) / 10;
        bfx(g, BFX.SPIKE, cx + Math.cos(a) * 3.2, 0, cz + Math.sin(a) * 3.2, 1.9, {
          d: 1.0,
          r: 1.4,
          yaw: a,
          c: 0,
        });
      }
      W(2, cx, cz, 9, 1.6, 0.9, 0.45, 1);
      sfx(g, "ice_e");
      wind = 2.3;
    }
  } else if (id === 2) {
    if (skill === 0) {
      // Hujan Meteor Neraka: bola api jatuh miring dari langit ke sekitar pemain.
      for (let i = 0; i < 8; i++) {
        const a = rnd() * TAU,
          r = i === 0 ? 0 : 2.5 + rnd() * 6.5,
          x = p.x + Math.cos(a) * r,
          z = p.z + Math.sin(a) * r,
          dur = 1.0 + i * 0.2;
        W(0, x, z, 3.2, dur, 1.0, 0, 2);
        bfx(g, BFX.METEOR, x - 7, 24, z - 4, dur, { x2: x, z2: z, d: dur - 0.6, r: 1.1, c: 4 });
      }
      wind = 2.4;
    } else if (skill === 1) {
      // Napas Api Jurang: semburan api lurus, lalu menyapu ke kiri dan ke kanan.
      const ys = [0, -0.65, 0.65];
      ys.forEach((o, i) => {
        const dur = 1.0 + i * 0.55;
        W(1, e.x, e.z, 13, dur, 1.15, 0.36, 0, e.yaw + o);
        bfx(g, BFX.FLAME, e.x + sy * 1.6, 2.6, e.z + cy * 1.6, dur + 0.45, {
          d: dur - 0.35,
          r: 13,
          yaw: e.yaw + o,
          c: 4,
        });
      });
      sfx(g, "obs_boom");
      wind = 2.4;
    } else {
      // iblis menghilang jadi asap hitam, muncul di samping pemain dan mencakar
      // tiga kali silang (kiri-kanan-atas), ditutup ledakan api neraka di bawah kaki pemain.
      for (let i = 0; i < 3; i++)
        sched(g, i * 0.62, () => {
          if (!alive()) return;
          puff(g, 7, e.x, 1.6, e.z, 26, 6);
          const a = rnd() * TAU,
            spot = constrainTerrain(g.wave, p.x + Math.cos(a) * 3.2, p.z + Math.sin(a) * 3.2);
          e.x = spot.x;
          e.z = spot.z;
          e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
          puff(g, 7, e.x, 1.6, e.z, 26, 6);
          const ux = Math.sin(e.yaw),
            uz = Math.cos(e.yaw);
          W(1, e.x, e.z, 6.8, 0.42, 1.05, 0.8, 2, e.yaw);
          sched(g, 0.4, () => {
            if (alive())
              addFx(
                g,
                FX.SLASH,
                e.x + ux * 1.6,
                1.7,
                e.z + uz * 1.6,
                0.4,
                5.5,
                e.yaw + (i === 1 ? -0.6 : 0.6),
                4,
                i % 2,
              );
          });
          sfx(g, "wing");
        });
      sched(g, 2.0, () => {
        if (!alive()) return;
        W(0, p.x, p.z, 4.6, 0.9, 1.3, 0, 2);
        bfx(g, BFX.GEYSER, p.x, 0, p.z, 2.0, { d: 0.9, r: 4.6, c: 4 });
      });
      e.wind = 3.2;
      e.atkCd = 1.2 + rnd() * 0.8;
      return;
    }
  } else if (id === 3) {
    if (skill === 0) {
      // Serudukan Banteng: dua serudukan lurus menembus arena.
      const charge = (delay: number) =>
        sched(g, delay, () => {
          if (!alive()) return;
          e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
          const end = chargeLane(g, e, p.x, p.z, 24, 0.95, 0.5, c, 1.3, 2);
          sched(g, 0.95, () => {
            if (alive()) bossMove(g, e, 0.5, end.x, end.z, 0, 0);
          });
          sfx(g, "tele");
        });
      charge(0);
      charge(1.75);
      e.wind = 3.4;
      e.atkCd = 1.6 + rnd();
      sfx(g, "tele");
      return;
    } else if (skill === 1) {
      // Hentak Gempa Magma: berdiri dengan kaki belakang lalu menghentak; retakan lava menjalar ke enam arah.
      W(0, e.x, e.z, 5, 1.1, 1.35, 0, 2);
      for (let k = 0; k < 6; k++) {
        const a = e.yaw + (k * TAU) / 6;
        for (let i = 1; i <= 5; i++)
          W(
            0,
            e.x + Math.sin(a) * (3 + i * 2.6),
            e.z + Math.cos(a) * (3 + i * 2.6),
            1.9,
            1.15 + i * 0.12,
            0.9,
            0,
            2,
          );
      }
      sched(g, 1.1, () => {
        if (alive()) {
          addFx(g, FX.QUAKE, e.x, 0.05, e.z, 1.4, 16, e.yaw, 4);
          addFx(g, FX.RING, e.x, 0.1, e.z, 0.7, 16, 0, 4);
        }
      });
      wind = 2.5;
    } else {
      // banteng mengais tanah, tanduknya menyala, lalu tiga serudukan zig-zag pendek
      // mengejar pemain; tiap serudukan meninggalkan jejak semburan api dari tanah. Ditutup lontaran tanduk ke atas.
      for (let i = 0; i < 3; i++)
        sched(g, 0.6 + i * 0.85, () => {
          if (!alive()) return;
          e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
          const end = chargeLane(g, e, p.x, p.z, 11, 0.55, 0.3, c, 1.15, 2);
          const sx = e.x,
            sz = e.z;
          sched(g, 0.55, () => {
            if (!alive()) return;
            bossMove(g, e, 0.3, end.x, end.z, 0, 0);
            for (let k = 1; k <= 3; k++) {
              const u = k / 4;
              W(0, sx + (end.x - sx) * u, sz + (end.z - sz) * u, 1.8, 0.8, 0.7, 0, 2);
            }
          });
          sfx(g, "tele");
        });
      sched(g, 3.3, () => {
        if (!alive()) return;
        W(0, e.x + Math.sin(e.yaw) * 2, e.z + Math.cos(e.yaw) * 2, 5, 0.6, 1.35, 0, 2);
        sched(g, 0.6, () => {
          if (alive()) {
            addFx(g, FX.RING, e.x, 0.1, e.z, 0.7, 8, 0, 4);
            g.shake = Math.max(g.shake, 0.5);
          }
        });
      });
      e.wind = 4.2;
      e.atkCd = 1.4 + rnd();
      sfx(g, "obs_boom");
      return;
    }
  } else if (id === 10) {
    // ── BANASPATI (Lantai 40): hantu api yang berjalan dengan tangan, kepala terbalik di antara kaki.
    if (skill === 0) {
      // Bola Api Gentayangan: tubuhnya memecah jadi enam bola api yang melayang mengejar pemain satu per satu.
      for (let i = 0; i < 6; i++)
        sched(g, i * 0.32, () => {
          if (!alive()) return;
          const a = rnd() * TAU,
            r = i === 0 ? 0 : 1.5 + rnd() * 3,
            tx = p.x + Math.cos(a) * r,
            tz = p.z + Math.sin(a) * r;
          W(0, tx, tz, 2.8, 1.0, 0.95, 0, 2);
          bfx(g, BFX.WISP, e.x, 2.2, e.z, 1.3, { x2: tx, z2: tz, d: 1.0, c: 4 });
        });
      sfx(g, "obs_boom");
      wind = 2.6;
    } else if (skill === 1) {
      // Jalan Tangan Neraka: berlari cepat dengan kedua tangan, menerjang tiga kali, jejak api menyala di belakangnya.
      for (let i = 0; i < 3; i++)
        sched(g, i * 0.9, () => {
          if (!alive()) return;
          e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
          const sx = e.x,
            sz = e.z;
          const end = chargeLane(g, e, p.x, p.z, 15, 0.6, 0.32, c, 1.1, 2);
          sched(g, 0.6, () => {
            if (!alive()) return;
            bossMove(g, e, 0.32, end.x, end.z, 0, 0);
            for (let k = 1; k <= 4; k++) {
              const u = k / 5,
                x = sx + (end.x - sx) * u,
                z = sz + (end.z - sz) * u;
              W(0, x, z, 1.7, 0.9, 0.6, 0, 2);
              bfx(g, BFX.GEYSER, x, 0, z, 1.5, { d: 0.9, r: 1.7, c: 4 });
            }
          });
          sfx(g, "wing");
        });
      e.wind = 3.4;
      e.atkCd = 1.2 + rnd();
      return;
    } else if (skill === 2) {
      // Hisapan Darah: melompat menerkam pemain dan menghisap darahnya — memulihkan HP bila terkena.
      const tx = p.x,
        tz = p.z;
      W(0, tx, tz, 3.8, 1.0, 1.45, 0, 2);
      bossMove(g, e, 1.0, tx, tz, 5);
      sched(g, 1.0, () => {
        if (!alive()) return;
        if (Math.hypot(p.x - tx, p.z - tz) < 3.8) {
          e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.06);
          addFx(g, FX.RING, e.x, 0.1, e.z, 0.6, 4, 0, 4);
        }
        puff(g, 7, e.x, 1, e.z, 30, 6);
      });
      sfx(g, "tele");
      wind = 2.2;
    } else {
      // Kobaran Banaspati: seluruh tubuh meledak jadi kobaran api raksasa — lingkar api lalu tiang api ke delapan arah.
      W(0, e.x, e.z, 7.5, 1.3, 1.5, 0, 2);
      W(2, e.x, e.z, 15, 2.0, 1.1, 0.5, 2);
      for (let k = 0; k < 8; k++) {
        const a = (k * TAU) / 8 + e.yaw;
        for (let i = 1; i <= 3; i++) {
          const x = e.x + Math.sin(a) * (4 + i * 3.2),
            z = e.z + Math.cos(a) * (4 + i * 3.2);
          bfx(g, BFX.GEYSER, x, 0, z, 2.4 + i * 0.2, { d: 1.6 + i * 0.2, r: 2, c: 4 });
        }
      }
      sched(g, 1.3, () => {
        if (alive()) {
          addFx(g, FX.RING, e.x, 0.1, e.z, 0.8, 9, 0, 4);
          g.shake = Math.max(g.shake, 0.7);
        }
      });
      sfx(g, "obs_boom");
      wind = 3.0;
    }
  } else if (id === 11) {
    // ── KUYANG (Lantai 45): kepala wanita melayang dengan organ dalam terjuntai, mata merah, tawa melengking.
    if (skill === 0) {
      // Tawa Melengking: tiga gelombang suara memancar melingkar dari kepalanya.
      for (let i = 0; i < 3; i++)
        sched(g, i * 0.55, () => {
          if (!alive()) return;
          W(2, e.x, e.z, 7 + i * 4, 0.7, 0.85, 0.55, 2);
          sched(g, 0.7, () => {
            if (alive()) addFx(g, FX.RING, e.x, 1.2, e.z, 0.6, 7 + i * 4, 0, 3);
          });
        });
      sfx(g, "wing");
      wind = 2.4;
    } else if (skill === 1) {
      // Usus Penjerat: ususnya terjulur lurus mencambuk; bila kena, korban DITARIK ke dekatnya lalu digigit.
      const yaw = e.yaw;
      W(1, e.x, e.z, 15, 0.9, 1.0, 0.14, 2, yaw);
      bfx(g, BFX.RAY, e.x, 0, e.z, 1.4, { d: 0.9, r: 15, yaw, c: 3 });
      sched(g, 0.9, () => {
        if (!alive()) return;
        const dx = p.x - e.x,
          dz = p.z - e.z,
          along = dx * Math.sin(yaw) + dz * Math.cos(yaw),
          side = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw));
        if (along > 0 && along < 15 && side < 2.2 && p.y < 1.5) {
          const q = constrainTerrain(g.wave, e.x + Math.sin(yaw) * 2.2, e.z + Math.cos(yaw) * 2.2);
          p.x = q.x;
          p.z = q.z;
          W(0, p.x, p.z, 2.8, 0.45, 1.25, 0, 2);
          sfx(g, "obs_slash");
        }
      });
      wind = 2.3;
    } else if (skill === 2) {
      // Hisapan Darah Kuyang: menukik tiga kali ke leher pemain; tiap gigitan memulihkan sedikit HP.
      for (let i = 0; i < 3; i++)
        sched(g, i * 0.8, () => {
          if (!alive()) return;
          const tx = p.x,
            tz = p.z;
          W(0, tx, tz, 2.8, 0.65, 0.95, 0, 2);
          bossMove(g, e, 0.65, tx, tz, 2.5);
          sched(g, 0.65, () => {
            if (alive() && Math.hypot(p.x - tx, p.z - tz) < 2.8)
              e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.025);
          });
        });
      e.wind = 2.8;
      e.atkCd = 1.2 + rnd();
      sfx(g, "tele");
      return;
    } else {
      // Hujan Darah: terbang tinggi, darah menetes deras dari organ-organnya ke seluruh area sekitar pemain.
      for (let i = 0; i < 12; i++) {
        const a = rnd() * TAU,
          r = i === 0 ? 0 : 2 + rnd() * 8,
          x = p.x + Math.cos(a) * r,
          z = p.z + Math.sin(a) * r,
          dur = 0.9 + i * 0.14;
        W(0, x, z, 2.6, dur, 0.85, 0, 2);
        bfx(g, BFX.METEOR, x, 16, z, dur, { x2: x, z2: z, d: dur - 0.45, r: 0.7, c: 3 });
      }
      wind = 2.8;
    }
  } else if (id === 8) {
    if (skill === 0) {
      // Senandung Dasar Laut: dengungan seram Qalupalik — tiga gelombang cincin air beku memancar dari tubuhnya.
      const cx = e.x,
        cz = e.z;
      W(0, cx, cz, 4.5, 0.9, 1.1, 0, 1);
      W(2, cx, cz, 9, 1.4, 1.0, 0.5, 1);
      W(2, cx, cz, 14, 1.9, 0.95, 0.64, 1);
      W(2, cx, cz, 19, 2.4, 0.9, 0.74, 1);
      for (let k = 0; k < 4; k++)
        sched(g, 0.9 + k * 0.5, () => {
          if (alive()) addFx(g, FX.RING, cx, 0.1, cz, 0.7, 4.5 + k * 5, 0, 0);
        });
      sfx(g, "wing");
      wind = 3.0;
    } else if (skill === 1) {
      // Cengkeraman Amautik: menyelam ke bawah es, tangan berkuku panjang menyambar dari bawah es mengejar korban,
      // lalu muncul tepat di bawah pemain dan menyeret ke dasar.
      puff(g, 0, e.x, 0.6, e.z, 50, 8);
      for (let i = 0; i < 4; i++)
        sched(g, i * 0.4, () => {
          if (!alive()) return;
          W(0, p.x, p.z, 2.9, 0.95, 0.95, 0, 1);
          bfx(g, BFX.HAND, p.x, 0, p.z, 1.7, { r: 1.5, yaw: rnd() * TAU, c: 0 });
        });
      sched(g, 1.8, () => {
        if (!alive()) return;
        const tx = p.x,
          tz = p.z;
        W(0, tx, tz, 4.6, 1.0, 1.45, 0, 1);
        bossMove(g, e, 1.0, tx, tz, 0, 1);
        for (let i = 0; i < 5; i++)
          bfx(
            g,
            BFX.HAND,
            tx + Math.cos((i * TAU) / 5) * 2.8,
            0,
            tz + Math.sin((i * TAU) / 5) * 2.8,
            1.8,
            { r: 2.0, yaw: (-i * TAU) / 5 - Math.PI / 2, c: 0 },
          );
      });
      wind = 3.4;
    } else {
      // Retakan Es Laut: es pecah menjalar ke lima arah menuju pemain, air laut membeku menyembur jadi duri.
      const base = Math.atan2(p.x - e.x, p.z - e.z);
      for (let k = -2; k <= 2; k++) {
        const a = base + k * 0.42;
        for (let i = 1; i <= 6; i++) {
          const x = e.x + Math.sin(a) * i * 2.6,
            z = e.z + Math.cos(a) * i * 2.6,
            at = 0.8 + i * 0.12;
          W(0, x, z, 1.7, at, 0.9, 0, 1);
        }
      }
      addFx(g, FX.QUAKE, e.x, 0.05, e.z, 1.4, 12, base, 0);
      sfx(g, "obs_boom");
      wind = 2.4;
    }
  } else if (id === 9) {
    if (skill === 0) {
      // Kejaran Kelaparan: empat terkaman SANGAT cepat beruntun, tiap pendaratan mencabik — sakit dan sulit dihindari.
      for (let i = 0; i < 4; i++)
        sched(g, i * 0.62, () => {
          if (!alive()) return;
          const tx = p.x,
            tz = p.z;
          W(0, tx, tz, 3.3, 0.55, 1.15, 0, 6);
          sched(g, 0.12, () => {
            if (alive()) bossMove(g, e, 0.4, tx, tz, 2.6);
          });
          sched(g, 0.55, () => {
            if (alive()) {
              addFx(g, FX.SLASH, tx, 1.3, tz, 0.4, 4, e.yaw, 3, 0);
              addFx(g, FX.SLASH, tx, 1.0, tz, 0.4, 4, e.yaw + 0.7, 4, 1);
            }
          });
        });
      e.wind = 2.7;
      e.atkCd = 0.9 + rnd() * 0.7;
      sfx(g, "tele");
      return;
    } else if (skill === 1) {
      // Cakar Rakus: dua sabetan cakar panjang menyilang di depan — damage besar dari jarak dekat.
      W(1, e.x, e.z, 7.5, 0.6, 1.5, 0.85, 6, e.yaw);
      sched(g, 0.6, () => {
        if (alive())
          addFx(g, FX.SLASH, e.x + sy * 2, 1.8, e.z + cy * 2, 0.45, 6.5, e.yaw + 0.5, 3, 0);
      });
      sched(g, 0.75, () => {
        if (!alive()) return;
        e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
        W(1, e.x, e.z, 8.5, 0.55, 1.6, 0.7, 6, e.yaw);
        sched(g, 0.55, () => {
          if (alive())
            addFx(
              g,
              FX.SLASH,
              e.x + Math.sin(e.yaw) * 2,
              1.4,
              e.z + Math.cos(e.yaw) * 2,
              0.45,
              7.5,
              e.yaw - 0.5,
              3,
              1,
            );
        });
      });
      wind = 1.8;
    } else {
      // Jeritan Hutan Mati: menjerit memanggil roh kelaparan — duri tanduk tulang menyembur melingkar,
      // lalu menghilang ke kabut dan menerkam dari sisi pemain.
      const cx = e.x,
        cz = e.z;
      W(0, cx, cz, 5, 0.9, 1.15, 0, 6);
      W(2, cx, cz, 11, 1.4, 1.0, 0.45, 6);
      [
        [3, 8, 0.9],
        [8, 14, 1.4],
      ].forEach(([rad, n, at]) => {
        for (let i = 0; i < n!; i++) {
          const a = (i * TAU) / n! + rad!;
          bfx(g, BFX.SPIKE, cx + Math.cos(a) * rad!, 0, cz + Math.sin(a) * rad!, at! + 0.9, {
            d: at! - 0.05,
            r: 1.5,
            yaw: a,
            c: 3,
          });
        }
      });
      sched(g, 1.6, () => {
        if (!alive()) return;
        puff(g, 3, e.x, 1.6, e.z, 40, 8);
        const side = rnd() < 0.5 ? 1 : -1;
        const spot = constrainTerrain(
          g.wave,
          p.x + Math.cos(p.yaw) * 6 * side,
          p.z - Math.sin(p.yaw) * 6 * side,
        );
        e.x = spot.x;
        e.z = spot.z;
        e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
        puff(g, 3, e.x, 1.6, e.z, 40, 8);
        const tx = p.x,
          tz = p.z;
        W(0, tx, tz, 4, 0.6, 1.6, 0, 6);
        sched(g, 0.15, () => {
          if (alive()) bossMove(g, e, 0.45, tx, tz, 3);
        });
      });
      sfx(g, "wing");
      wind = 2.8;
    }
  }
  e.wind = wind;
  e.atkCd = 1.5 + rnd() * 1.3;
  sfx(g, "tele");
}

/** World Boss: Fase 1 = 2 skill, Fase 2 = 3 skill lain + ultimate. Tiap skill punya visual & gerak tubuh sendiri. */
function worldBossAI(g: Game, e: Enemy, d: number, dt: number, sm: number) {
  if (e.boss === 5) {
    qinAI(g, e, d, dt, sm);
    return;
  }
  if (e.boss === 6) {
    cyrusAI(g, e, d, dt, sm);
    return;
  }
  if (e.boss === GAJAH_BOSS) {
    gajahAI(g, e, d, dt, sm);
    return;
  }
  if (e.boss === ODA_BOSS) {
    odaAI(g, e, d, dt, sm);
    return;
  }
  const p = g.p;
  if (g.bossNuke?.boss === e.boss) {
    e.wind = Math.max(e.wind, 0.2);
    return;
  }
  if (updateBossMove(g, e, dt)) return;
  if (e.wind > 0) {
    e.wind -= dt * sm;
    return;
  }
  e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
  const reach = [5.5, 7, 9, 6][e.boss - 3] ?? 6;
  if (d > reach) {
    e.x += Math.sin(e.yaw) * e.speed * sm * dt;
    e.z += Math.cos(e.yaw) * e.speed * sm * dt;
    e.anim += dt * sm;
  }
  e.atkCd -= dt * sm * (e.phase === 2 ? 1.3 : 1);
  if (e.atkCd > 0) return;
  // Fase 1 bergantian 2 skill; Fase 2 memutar 3 skill lalu ultimate.
  const list = WORLD_PHASE_SKILLS[e.phase === 2 ? 1 : 0];
  let pat: number;
  if (e.phase === 2) {
    const prev = e.attack;
    if (prev === 7) pat = list[0]!;
    else if (prev === 4) pat = 7;
    else if (prev >= 2) pat = prev + 1;
    else pat = list[Math.floor(rnd() * list.length)]!;
  } else pat = e.attack === 0 ? 1 : e.attack === 1 ? 0 : Math.floor(rnd() * 2);
  e.attack = pat;
  const colour = wbColour(e.boss);
  if (pat === 7) {
    beginWorldNuke(g, e);
    return;
  }
  const T = (
    shape: 0 | 1 | 2,
    x: number,
    z: number,
    r: number,
    dur: number,
    mul: number,
    ang = 0,
    v = 0,
    yaw = e.yaw,
  ) => warnAt(g, e, shape, x, z, r, dur, mul, colour, ang, v, yaw);
  const sy = Math.sin(e.yaw),
    cy = Math.cos(e.yaw);
  const alive = () => !e.dead && g.phase === "playing";
  const k2 = e.phase === 2 ? 1 : 0;
  let wind = 2;

  if (e.boss === 3) {
    // Cerberus Glasial (es)
    if (pat === 0) {
      // Napas Tri-Glasial: tiga kepala menyembur kerucut es bergantian.
      [-0.55, 0, 0.55].forEach((o, i) => {
        const dur = 1.15 + i * 0.3;
        T(1, e.x, e.z, 15, dur, 1.1, 0.3, 1, e.yaw + o);
        bfx(
          g,
          BFX.FLAME,
          e.x + sy * 2.6 + cy * o * 2.5,
          5.2,
          e.z + cy * 2.6 - sy * o * 2.5,
          dur + 0.5,
          { d: dur - 0.4, r: 15, yaw: e.yaw + o, c: 0 },
        );
      });
      sfx(g, "ice_e");
      wind = 2.4;
    } else if (pat === 1) {
      // Hujan Icicle: tombak es jatuh berpola spiral di sekitar pemain.
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4,
          r = i === 0 ? 0 : 2.4 + (i % 4) * 2.1,
          x = p.x + Math.cos(a) * r,
          z = p.z + Math.sin(a) * r,
          dur = 0.95 + i * 0.12;
        T(0, x, z, 3, dur, 0.85, 0, 1);
        bfx(g, BFX.METEOR, x + 2, 22, z + 1, dur, { x2: x, z2: z, d: dur - 0.45, r: 0.9, c: 0 });
      }
      wind = 2.6;
    } else if (pat === 2) {
      // Terjangan Gorgon: melompat menerkam, lalu duri es menyembur melingkar.
      const tx = p.x,
        tz = p.z;
      T(0, tx, tz, 6, 1.1, 1.45, 0, 1);
      for (let i = 0; i < 10; i++)
        T(
          0,
          tx + Math.cos((i * TAU) / 10) * 10,
          tz + Math.sin((i * TAU) / 10) * 10,
          2.8,
          1.75,
          1,
          0,
          1,
        );
      bossMove(g, e, 1.1, tx, tz, 9);
      wind = 1.4;
    } else if (pat === 3) {
      // Hutan Kristal: pilar kristal menjalar keluar dari tubuh dalam dua gelombang berselang.
      for (let w = 0; w < 2; w++)
        for (let k = 0; k < 7; k++) {
          const a = e.yaw + (k * TAU) / 7 + (w * TAU) / 14;
          for (let i = 1; i <= 6; i++) {
            const x = e.x + Math.sin(a) * (2.5 + i * 2.6),
              z = e.z + Math.cos(a) * (2.5 + i * 2.6),
              at = 1.0 + w * 0.95 + i * 0.1;
            T(0, x, z, 1.7, at, 0.9, 0, 0);
            bfx(g, BFX.SPIKE, x, 0, z, at + 1.0, { d: at - 0.05, r: 1.8, yaw: a, c: 0 });
          }
        }
      sfx(g, "ice_boom");
      wind = 3.0;
    } else {
      // Cincin Nol Mutlak: tiga gelombang cincin es + pusaran salju di sekeliling.
      T(0, e.x, e.z, 6, 1.1, 1.2, 0, 1);
      T(2, e.x, e.z, 11, 1.65, 1.1, 0.55, 1);
      T(2, e.x, e.z, 17, 2.2, 1.1, 0.65, 1);
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4 + 0.4;
        sched(g, 0.5 + i * 0.35, () => {
          if (!alive()) return;
          const x = p.x + Math.cos(a) * 2,
            z = p.z + Math.sin(a) * 2;
          T(0, x, z, 3.4, 1.0, 0.9, 0, 1);
          bfx(g, BFX.BLIZZARD, x, 0, z, 1.7, { r: 3.4, c: 0 });
        });
      }
      wind = 3.0;
    }
  } else if (e.boss === 4) {
    // Titan Obsidian (magma)
    if (pat === 0) {
      // Tebasan Pedang Magma: pedang besar menghantam ke depan, retakan lava menjalar lurus.
      T(1, e.x, e.z, 10, 1.25, 1.5, 0.55, 2);
      for (let i = 1; i <= 7; i++) {
        T(0, e.x + sy * (8 + i * 2.4), e.z + cy * (8 + i * 2.4), 2.4, 1.35 + i * 0.1, 1.0, 0, 2);
        // retakan magma memuntahkan pilar api asli di tiap titik
        bfx(
          g,
          BFX.GEYSER,
          e.x + sy * (8 + i * 2.4),
          0,
          e.z + cy * (8 + i * 2.4),
          1.35 + i * 0.1 + 0.9,
          { d: 1.35 + i * 0.1, r: 2.2, c: 4 },
        );
      }
      sched(g, 1.25, () => {
        if (alive()) addFx(g, FX.QUAKE, e.x + sy * 6, 0.05, e.z + cy * 6, 1.4, 10, e.yaw, 4);
      });
      wind = 2.3;
    } else if (pat === 1) {
      // Palu Meteor: batu meteor membara jatuh dari langit.
      for (let i = 0; i < 10; i++) {
        const a = rnd() * TAU,
          r = i === 0 ? 0 : 2.5 + rnd() * 8,
          x = p.x + Math.cos(a) * r,
          z = p.z + Math.sin(a) * r,
          dur = 1.0 + i * 0.17;
        T(0, x, z, 3.4, dur, 1.05, 0, 2);
        bfx(g, BFX.METEOR, x - 8, 26, z - 5, dur, { x2: x, z2: z, d: dur - 0.65, r: 1.4, c: 4 });
        bfx(g, BFX.GEYSER, x, 0, z, dur + 0.8, { d: dur, r: 2.6, c: 4 }); // ledakan api saat meteor jatuh
      }
      wind = 2.6;
    } else if (pat === 2) {
      // Sungai Lava: tiga jalur lava menyapu melintang arena bergantian.
      for (let lane = 0; lane < 3; lane++) {
        const off = (lane - 1) * 7,
          at = 1.3 + lane * 0.6;
        const cxl = p.x + sy * off,
          czl = p.z + cy * off;
        for (let i = -5; i <= 5; i++)
          T(0, cxl + cy * i * 3.2, czl - sy * i * 3.2, 2.3, at, 1.0, 0, 2);
        bfx(g, BFX.RAY, cxl - cy * 17, 0, czl + sy * 17, at + 0.7, {
          d: at - 0.1,
          r: 34,
          yaw: e.yaw + Math.PI / 2,
          c: 4,
        });
      }
      wind = 3.0;
    } else if (pat === 3) {
      // Lompatan Kaldera: raksasa melompat dan menimpa pemain; gelombang kejut cincin.
      const tx = p.x,
        tz = p.z;
      T(0, tx, tz, 7, 1.25, 1.6, 0, 2);
      T(2, tx, tz, 16, 1.95, 1.15, 0.6, 2);
      bossMove(g, e, 1.25, tx, tz, 10);
      sched(g, 1.25, () => {
        if (alive()) {
          addFx(g, FX.ERUPTION, tx, 0, tz, 1.1, 7, 0, 4);
          puff(g, 4, tx, 0.5, tz, 80, 14);
        }
      });
      // cincin pilar api asli menyembur saat raksasa mendarat
      bfx(g, BFX.GEYSER, tx, 0, tz, 2.2, { d: 1.25, r: 3.6, c: 4 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        bfx(g, BFX.GEYSER, tx + Math.cos(a) * 8, 0, tz + Math.sin(a) * 8, 2.5, {
          d: 1.55,
          r: 2,
          c: 4,
        });
      }
      wind = 1.5;
    } else {
      // Rantai Geiser Magma: geiser lava menyembur mengikuti jejak pemain.
      for (let i = 0; i < 9; i++)
        sched(g, i * 0.3, () => {
          if (!alive()) return;
          const gx = p.x,
            gz = p.z;
          T(0, gx, gz, 3.4, 0.85, 0.95, 0, 2);
          bfx(g, BFX.GEYSER, gx, 0, gz, 1.7, { d: 0.85, r: 3.4, c: 4 });
        });
      wind = 3.0;
    }
  } else {
    // Naga Bintang Mati
    if (pat === 0) {
      // Napas Api Bintang: semburan cyan-putih menyapu dari kiri ke kanan (dari udara saat Fase 2).
      for (let i = 0; i < 5; i++) {
        const o = -0.9 + i * 0.45,
          dur = 1.0 + i * 0.22;
        T(1, e.x, e.z, 19, dur, 1.05, 0.21, 6, e.yaw + o);
        bfx(g, BFX.FLAME, e.x + sy * 3.5, 4.4 + e.y, e.z + cy * 3.5, dur + 0.4, {
          d: dur - 0.32,
          r: 19,
          yaw: e.yaw + o,
          c: 0,
        });
      }
      sfx(g, "pillar");
      wind = 2.5;
    } else if (pat === 1) {
      // Hujan Komet Gelap.
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4,
          r = Math.sqrt(i / 12) * 10,
          x = p.x + Math.cos(a) * r,
          z = p.z + Math.sin(a) * r,
          dur = 0.85 + i * 0.13;
        T(0, x, z, 3.4, dur, 0.9, 0, 6);
        bfx(g, BFX.METEOR, x + 6, 26, z - 6, dur, { x2: x, z2: z, d: dur - 0.55, r: 1.2, c: 3 });
      }
      wind = 2.6;
    } else if (pat === 2) {
      // Pusaran Singularitas: lubang hitam menyedot pemain ke pusatnya.
      const x = p.x,
        z = p.z;
      T(0, x, z, 6.8, 1.9, 1.45, 0, 3);
      bfx(g, BFX.BLIZZARD, x, 0, z, 2.3, { r: 6.8, c: 3 });
      for (let i = 1; i <= 6; i++)
        sched(g, i * 0.24, () => {
          if (!alive()) return;
          const dx = x - p.x,
            dz = z - p.z,
            l = Math.hypot(dx, dz) || 1;
          p.x += (dx / l) * 0.55;
          p.z += (dz / l) * 0.55;
        });
      wind = 2.5;
    } else if (pat === 3) {
      // Tukikan Bintang Mati: naga terbang tinggi lalu menukik menimpa pemain.
      const tx = p.x,
        tz = p.z;
      T(0, tx, tz, 6.5, 1.5, 1.6, 0, 3);
      T(2, tx, tz, 14, 2.1, 1.1, 0.55, 6);
      bossMove(g, e, 1.5, tx, tz, e.phase === 2 ? -1 : 13);
      wind = 1.4;
    } else {
      // Sabit Bintang Mati: empat sabit sinar berputar dalam tiga gelombang.
      for (let w = 0; w < 3; w++)
        for (let k = 0; k < 4; k++) {
          const a = e.yaw + (k * Math.PI) / 2 + w * 0.4,
            at = 1.1 + w * 0.5;
          T(1, e.x, e.z, 24, at, 0.95, 0.12, 5, a);
          bfx(g, BFX.RAY, e.x, 0, e.z, at + 0.55, { d: at - 0.1, r: 24, yaw: a, c: 3 });
        }
      wind = 3.0;
    }
  }
  if (k2 && pat >= 2) wind *= 0.9;
  e.wind = wind;
  e.atkCd = (e.phase === 2 ? 0.85 : 1.35) + rnd() * 1.1;
  sfx(g, "tele");
}

// Secret Final Boss: Gilgamesh (Lantai 101)
/** Singgasana emas di sisi utara arena Uruk (harus sama dengan scene/uruk.ts). */
const KING_THRONE_Z = -(organicArenaRadius(SECRET_STAGE, 0) + 4.5);
/** Titik jalur pembukaan dalam koordinat dunia: [x, tinggi kaki (unit model), z]. u = 0 duduk … 1 tiba di arena. */
function kingThronePath(u: number): [number, number, number] {
  const S = KING.modelScale,
    tz = KING_THRONE_Z;
  // duduk di bantal singgasana → berdiri di panggung → menuruni tangga → berjalan ke arena
  const pts: [number, number, number][] = [
    [0, 2.8, tz - 0.3],
    [0, 1.95, tz + 1.1],
    [0, 1.95, tz + 2.2],
    [0, 0, tz + 4.6],
    [0, 0, KING.intro.endZ],
  ];
  const segs = pts.length - 1,
    f = Math.max(0, Math.min(1, u)) * segs,
    i = Math.min(segs - 1, Math.floor(f)),
    w = f - i;
  const a = pts[i]!,
    b = pts[i + 1]!;
  return [a[0] + (b[0] - a[0]) * w, (a[1] + (b[1] - a[1]) * w) / S, a[2] + (b[2] - a[2]) * w];
}
/** Pembukaan Lantai 101. Mengembalikan true selama pembukaan masih berjalan (AI & skill ditahan). */
function kingIntro(g: Game, e: Enemy, k: King, dt: number) {
  const it = k.intro;
  if (!it) return false;
  const c = KING.intro;
  it.t += dt;
  e.spawnT = 99;
  e.wind = 0;
  e.atkCd = 1.6;
  const t1 = c.sit,
    t2 = t1 + c.stand,
    t3 = t2 + c.walk,
    t4 = t3 + c.rise;
  if (it.line === 0 && it.t > 0.4) {
    it.line = 1;
    k.line = { text: "Gilgamesh", sub: KING.text.intro1, t: 2.6 };
  }
  if (it.line === 1 && it.t > t2 + 0.6) {
    it.line = 2;
    k.line = { text: "Gilgamesh", sub: KING.text.intro2, t: 3.2 };
  }
  e.yaw = 0;
  if (it.t < t1) {
    const [x, y, z] = kingThronePath(0);
    e.x = x;
    e.y = y;
    e.z = z;
  } else if (it.t < t2) {
    // bangkit dari singgasana
    const u = (it.t - t1) / c.stand,
      s3 = u * u * (3 - 2 * u),
      [x, y, z] = kingThronePath(0.25 * s3);
    e.x = x;
    e.y = y;
    e.z = z;
  } else if (it.t < t3) {
    // langkah angkuh: pelan & teratur menuruni tangga lalu ke arena
    const u = 0.25 + 0.75 * ((it.t - t2) / c.walk),
      [x, y, z] = kingThronePath(u);
    e.x = x;
    e.y = y;
    e.z = z;
    e.anim += dt;
  } else if (it.t < t4) {
    const [x, , z] = kingThronePath(1);
    e.x = x;
    e.z = z;
    e.y += (KING.idleHover - e.y) * (1 - Math.exp(-3 * dt));
  } else {
    k.intro = null;
    e.spawnT = 0;
    e.atkCd = 1.2;
    addFx(g, FX.RING, e.x, 0.1, e.z, 0.9, 9, 0, 1);
    puff(g, 1, e.x, 1.5, e.z, 40, 9);
    g.shake = Math.max(g.shake, 0.5);
    sfx(g, "gil_gate");
    return false;
  }
  return true;
}
function kingWarn(k: King, text: string, t: number) {
  k.warn = text;
  k.warnT = t;
}
/** Damage berbasis % Max HP yang tidak bisa dihindari iframe (jerat Enkidu & Enuma Elish). */
function kingHurt(g: Game, frac: number) {
  if (g.phase !== "playing" || frac <= 0) return;
  if (hercCatch(g)) return;
  g.herc.lastZ = 4; // serangan Gilgamesh / Enkidu = emas Uruk
  g.hp -= g.maxHp * frac * (g.active === HERC_HERO ? hercTakenMul(g) : 1);
  g.p.hurtT = 0.25;
  g.shake = Math.max(g.shake, 0.5);
  if (g.hp <= 0) {
    g.hp = 0;
    g.phase = "dead";
    sfx(g, "over");
  }
}
function kingCancel(g: Game) {
  const k = g.king;
  if (!k) return;
  k.mode = 0;
  k.open = 0;
  k.enkidu = null;
  k.enuma = null;
  k.focusShare = 0;
  k.sk = null;
  k.beams = [];
  k.strikes = [];
  k.hunt = null;
  // Saat Fase 2 (menunggangi Vimana) kapal tetap ada; di luar itu kapal langsung hilang
  if (k.vimana && !k.riding) k.vimana.on = 0;
}
/** Fase 3: setiap Break selesai, Gilgamesh MURKA — mengangkat Ea dan menghempaskan aura Ea lagi (seperti Fate/Zero),
 *  tanpa portal/kunci, damage lebih sakit dari hempasan pembuka dan bertambah tiap kali kena Break. */
function kingRageBlast(g: Game, e: Enemy, k: King) {
  k.rage = (k.rage ?? 0) + 1;
  kingCancel(g);
  k.trail = [];
  k.waves = [];
  const c = KING.eaCine;
  k.cine = {
    t: c.portal + c.key + c.red * 0.55,
    blast: false,
    dx: 0,
    dz: 1,
    kb: 0,
    hit: false,
    rage: k.rage,
  };
  e.wind = 0;
  e.atkCd = 1.4;
  const lines = KING.text.rageLines;
  k.line = {
    text: KING.text.zasshu,
    sub: lines[Math.min(lines.length - 1, k.rage - 1)] ?? "",
    t: 2.8,
  };
  kingWarn(k, KING.text.rage, 2.4);
  addFx(g, FX.RING, e.x, 0.1, e.z, 0.8, 10, 0, 4);
  puff(g, 4, e.x, 2, e.z, 50, 10);
  g.shake = Math.max(g.shake, 0.8);
  sfx(g, "ea_spin");
}
/** Dialog break fase: Gilgamesh berteriak "ZASSHU!!!" setiap bar nyawanya pecah. */
function kingLine(g: Game, livesLeft: number) {
  const k = g.king;
  if (!k) return;
  k.line = {
    text: KING.text.zasshu,
    sub: livesLeft <= 1 ? KING.text.break3 : KING.text.break2,
    t: 3.4,
  };
}
/** Gilgamesh sedang duduk di singgasana Vimana (Fase 2 atau serbuan Vimana). */
function kingSeated(k: King | null | undefined) {
  return !!k && !!k.vimana && k.vimana.on > 0 && (!!k.riding || k.sk?.kind === 5) && !k.phase3;
}
/** Dudukkan Gilgamesh di singgasana Vimana (posisi dunia kursi mengikuti kapal). */
function kingSeat(e: Enemy, v: { x: number; y: number; z: number; yaw: number }) {
  const c = KING.vimana;
  e.x = v.x + Math.sin(v.yaw) * c.seatZ * c.size;
  e.z = v.z + Math.cos(v.yaw) * c.seatZ * c.size;
  e.y = v.y + c.seatY * c.size;
  e.yaw = v.yaw;
}
/** Putar sudut `a` menuju `b` lewat jalur terpendek. */
function kingTurn(a: number, b: number, f: number) {
  const d = ((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  return a + d * f;
}
/** Fase 2: Vimana melayang TINGGI di tepi arena dengan anggun — menghadap pemain (Raja memandang rendah),
 *  bergeser pelan ke kiri-kanan, tidak lagi terbang ke sana kemari. */
function kingCruise(g: Game, e: Enemy, k: King, dt: number) {
  const c = KING.vimana,
    p = g.p;
  const v =
    k.vimana ??
    (k.vimana = { x: e.x, y: Math.max(2, e.y - c.seatY * c.size), z: e.z, yaw: e.yaw, on: 0 });
  v.on = Math.min(1, v.on + dt * 0.8);
  if (k.rideA === undefined) k.rideA = Math.atan2(v.z, v.x);
  // titik jangkar berayun pelan di busur tepi arena
  const a = k.rideA + Math.sin(g.time * c.swaySpeed) * c.sway;
  const tx = Math.cos(a) * c.cruiseR,
    tz = Math.sin(a) * c.cruiseR;
  const f = 1 - Math.exp(-0.7 * dt);
  v.x += (tx - v.x) * f;
  v.z += (tz - v.z) * f;
  v.y += (c.height + Math.sin(g.time * 0.7) * 0.6 - v.y) * (1 - Math.exp(-1.0 * dt));
  // haluan selalu menghadap pemain (singgasana di buritan, Gilgamesh menatap ke depan)
  v.yaw = kingTurn(v.yaw, Math.atan2(p.x - v.x, p.z - v.z), 1 - Math.exp(-1.6 * dt));
  kingSeat(e, v);
}
/** Senjata harta Vimana: 4 = pedang panjang, 5-9 = lima macam tombak (tanpa kapak). */
function kingGobV() {
  return 4 + Math.floor(rnd() * 6);
}
/** Posisi portal raksasa ke-i di sekitar Vimana (ikut bergerak bersama kapal). */
function kingShipPortal(
  v: { x: number; y: number; z: number; yaw: number },
  i: number,
  n: number,
  pt: KingPortal,
) {
  // Portal muncul di BELAKANG & SAMPING kapal (tidak menutupi Gilgamesh dari sudut pandang pemain)
  const u = n > 1 ? i / (n - 1) - 0.5 : 0;
  const a = v.yaw + Math.PI + u * 4.2;
  const r = 11 + (i % 2) * 3;
  pt.x = v.x + Math.sin(a) * r;
  pt.z = v.z + Math.cos(a) * r;
  pt.y = v.y + 2.5 + (i % 3) * 1.8 + (0.5 - Math.abs(u)) * 3;
}
/** Vimana: Gate of Babylon Raksasa — portal raksasa membuka di sekeliling kapal lalu menembakkan senjata raksasa. */
function kingShipGob(g: Game, e: Enemy, k: King) {
  const c = KING.ship,
    v = k.vimana;
  if (!v) {
    kingGate(g, e, k);
    return;
  }
  kingSkill(k, 8, v.x, v.z);
  k.portals = [];
  for (let i = 0; i < c.portals; i++) {
    const pt: KingPortal = { x: 0, y: 0, z: 0, ax: 0, ay: -1, az: 0, open: 0, s: c.size };
    kingShipPortal(v, i, c.portals, pt);
    kingAim(pt, g.p.x, 0, g.p.z);
    k.portals.push(pt);
  }
  k.open = 1;
  kingWarn(k, KING.text.ship, c.warn + 0.8);
  e.wind = c.warn + c.dur + 0.8;
  sfx(g, "king_portal");
  sfx(g, "gil_gate");
}
/** Portal Salvo Sayap: berjajar di kiri & kanan lambung kapal. */
function kingFlankPortal(
  v: { x: number; y: number; z: number; yaw: number },
  i: number,
  n: number,
  pt: KingPortal,
) {
  const half = Math.max(1, n / 2),
    side = i < half ? 1 : -1,
    j = i % half;
  const fx = Math.sin(v.yaw),
    fz = Math.cos(v.yaw),
    rx = fz,
    rz = -fx; // kanan kapal
  const along = -6 + (j / Math.max(1, half - 1)) * 9,
    out = 9 + (j % 2) * 2.2;
  pt.x = v.x + fx * along + rx * out * side;
  pt.z = v.z + fz * along + rz * out * side;
  pt.y = v.y + 0.5 + (j % 3) * 1.5;
}
function kingBroadside(g: Game, e: Enemy, k: King) {
  const c = KING.broadside,
    v = k.vimana,
    p = g.p;
  if (!v) {
    kingGate(g, e, k);
    return;
  }
  const dx = p.x - v.x,
    dz = p.z - v.z,
    l = Math.hypot(dx, dz) || 1;
  const sk = kingSkill(k, 9, p.x, p.z);
  sk.dx = dx / l;
  sk.dz = dz / l;
  k.portals = [];
  for (let i = 0; i < c.portals * 2; i++) {
    const pt: KingPortal = { x: 0, y: 0, z: 0, ax: 0, ay: -1, az: 0, open: 0, s: c.size };
    kingFlankPortal(v, i, c.portals * 2, pt);
    kingAim(pt, p.x, 0, p.z);
    k.portals.push(pt);
  }
  k.open = 1;
  kingWarn(k, KING.text.broadside, c.warn + 0.8);
  e.wind = c.warn + c.dur + 0.8;
  sfx(g, "king_portal");
}
/** Ea (belum full power): Gelombang Aura — aura angin merah di sekitar Ea lalu cincin angin menyebar. */
function kingEaAura(g: Game, e: Enemy, k: King) {
  const c = KING.eaAura;
  kingSkill(k, 10, e.x, e.z);
  k.waves = [];
  const total = c.charge + (c.waves - 1) * c.gap + c.maxR / c.speed;
  kingWarn(k, KING.text.eaAura, c.charge + c.waves * c.gap);
  e.wind = total + 0.4;
  sfx(g, "ea_spin");
}
/** Ea (belum full power): badai petir purba. */
function kingEaStorm(g: Game, e: Enemy, k: King) {
  const c = KING.eaStorm;
  kingSkill(k, 11, e.x, e.z);
  k.strikes = [];
  k.auraT = 0.6;
  kingWarn(k, KING.text.eaStorm, c.first + c.waves * c.gap * 0.6);
  e.wind = c.first + c.waves * c.gap + 0.6;
  sfx(g, "ea_spin");
  sfx(g, "king_laser");
}
/** Enuma Elish: Pemisah Langit & Bumi — Ea mengisi kekuatan lalu tebasan merah raksasa menyapu arena. */
function kingSunder(g: Game, e: Enemy, k: King) {
  const c = KING.sunder,
    p = g.p;
  const sk = kingSkill(k, 12, e.x, e.z);
  const toP = Math.atan2(p.z - e.z, p.x - e.x),
    dir = rnd() < 0.5 ? 1 : -1;
  // sapuan dimulai di samping pemain lalu melintasi arah pemain di pertengahan (ada waktu untuk dash)
  sk.sx = toP - dir * c.arc * 0.5;
  sk.dx = dir;
  k.beams = [];
  kingWarn(k, KING.text.sunder, c.charge + c.sweep);
  e.wind = c.charge + c.sweep + 0.8;
  sfx(g, "ea_spin");
  sfx(g, "king_laser");
}
/** Ea: Terjangan Raja Penakluk — turun rendah, Ea berputar, lalu menerjang 3x dengan jejak aura merah. */
function kingEaRush(g: Game, e: Enemy, k: King) {
  const c = KING.eaRush;
  const sk = kingSkill(k, 13, e.x, e.z);
  sk.i = -1;
  k.trail = [];
  const cyc = c.aim + c.dash + c.gap;
  kingWarn(k, KING.text.eaRush, c.aim + 0.4);
  e.wind = cyc * c.dashes + 0.5;
  sfx(g, "ea_spin");
}
/** Sinematik Fase 3 (Fate/Zero Gilgamesh vs Iskandar): portal di depan → kunci Ea dikeluarkan & diputar →
 *  garis-garis merah (sirkuit cahaya) mengalir dari langit ke kunci → Ea utuh → aura Ea yang menyeramkan dihempaskan:
 *  topan merah-hitam berlistrik + angin sangat kencang menelan pemain dan melemparnya JAUH sampai tepi arena.
 *  Kembalikan true selama sinematik berjalan (boss kebal & tidak menyerang). */
function kingCineUpdate(g: Game, e: Enemy, k: King, dt: number) {
  const cn = k.cine;
  if (!cn) return false;
  const c = KING.eaCine,
    p = g.p;
  const t1 = c.portal,
    t2 = t1 + c.key,
    t3 = t2 + c.red,
    t4 = t3 + c.form,
    t5 = t4 + c.blast;
  const prev = cn.t;
  cn.t += dt;
  e.spawnT = 99;
  e.wind = 0;
  e.atkCd = 1.4;
  e.y += (2.2 - e.y) * (1 - Math.exp(-3 * dt));
  if (!cn.blast) e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
  const cross = (x: number) => prev < x && cn.t >= x;
  if (cross(0.05)) {
    sfx(g, "king_portal");
    g.shake = Math.max(g.shake, 0.3);
  }
  if (cross(t1)) {
    sfx(g, "gil_gate");
    puff(g, 1, e.x + Math.sin(e.yaw) * 2, 3, e.z + Math.cos(e.yaw) * 2, 30, 5);
  }
  if (cross(t2)) {
    sfx(g, "ea_spin");
    g.shake = Math.max(g.shake, 0.5);
    k.line = { text: "Gilgamesh", sub: KING.text.cineLine, t: 3.2 };
  }
  if (cn.t > t2 && cn.t < t4 && Math.floor(cn.t / 0.2) !== Math.floor(prev / 0.2)) {
    sfx(g, "thunder");
    g.shake = Math.max(g.shake, 0.3 + ((cn.t - t2) / (t4 - t2)) * 0.4);
  }
  if (cross(t3)) {
    sfx(g, "ea_spin");
    sfx(g, "king_laser");
    puff(g, 4, e.x, 3, e.z, 60, 10);
  }
  const rage = cn.rage ?? 0;
  if (cross(t4)) {
    // Ea utuh: arah hempasan dikunci ke pemain
    const dx = p.x - e.x,
      dz = p.z - e.z,
      l = Math.hypot(dx, dz) || 1;
    cn.dx = dx / l;
    cn.dz = dz / l;
    cn.blast = true;
    sfx(g, "ea_boom");
    g.shake = Math.max(g.shake, 1.3 + rage * 0.15);
    if (!rage) k.line = { text: "Gilgamesh", sub: KING.text.cineBlast, t: 2.2 };
  }
  if (cross(t4 + c.hitAt)) {
    // aura Ea menelan pemain (tak bisa dihindari) → terlempar jauh terbawa topan & angin kencang
    cn.hit = true;
    // murka: tiap Break menambah sakit (lebih sakit dari hempasan pembuka), dibatasi agar tetap bisa dilawan
    kingHurt(g, rage ? Math.min(c.rageMax, c.dmg * (c.rageBase + c.rageStep * (rage - 1))) : c.dmg);
    cn.kb = c.kbTime;
    p.hurtT = c.kbTime;
    addFx(g, FX.RING, p.x, 0.1, p.z, 0.8, 8, 0, 4);
    puff(g, 4, p.x, 1.2, p.z, 60, 12);
    g.shake = Math.max(g.shake, 1.8);
    g.hitstop = Math.max(g.hitstop, 0.08);
    sfx(g, "ea_boom");
  }
  if ((cn.kb ?? 0) > 0) {
    // knockback: kecepatan tinggi di awal lalu melambat, didorong sampai tepi arena
    const k0 = cn.kb ?? 0,
      u = 1 - k0 / c.kbTime;
    const sp = ((c.push * 2.2) / c.kbTime) * (1 - u);
    const pos = constrainTerrain(g.wave, p.x + cn.dx * sp * dt, p.z + cn.dz * sp * dt);
    p.x = pos.x;
    p.z = pos.z;
    p.y = Math.sin(Math.min(1, u * 1.4) * Math.PI) * 2.2;
    p.yaw = Math.atan2(-cn.dx, -cn.dz);
    if (rnd() < dt * 18) puff(g, 4, p.x, 0.6, p.z, 6, 7);
    cn.kb = max0(k0 - dt);
    if (cn.kb <= 0) {
      p.y = 0;
      addFx(g, FX.RING, p.x, 0.1, p.z, 0.5, 4, 0, 4);
      puff(g, 7, p.x, 0.4, p.z, 24, 6);
      g.shake = Math.max(g.shake, 0.6);
    }
  }
  if (cn.t >= t5 && (cn.kb ?? 0) <= 0) {
    k.cine = null;
    e.spawnT = 0;
    e.atkCd = 1.2;
    p.y = 0;
    if (!rage) kingWarn(k, KING.text.phase3, 2.6);
    return false;
  }
  return true;
}
/** Jarak kuadrat titik (px,pz) ke ruas garis (ax,az)-(bx,bz) pada bidang horizontal. */
function kingSegDist2(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const vx = bx - ax,
    vz = bz - az,
    l2 = vx * vx + vz * vz || 1;
  const u = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l2));
  const qx = ax + vx * u - px,
    qz = az + vz * u - pz;
  return qx * qx + qz * qz;
}
function kingFire(
  k: King,
  pt: { x: number; y: number; z: number },
  tx: number,
  tz: number,
  focus: boolean,
  o: { speed?: number; dmg?: number; r?: number; big?: number; v?: number } = {},
) {
  const dx = tx - pt.x,
    dy = -pt.y,
    dz = tz - pt.z,
    l = Math.hypot(dx, dy, dz) || 1;
  const sp = o.speed ?? KING.gate.speed;
  k.blades.push({
    x: pt.x,
    y: pt.y,
    z: pt.z,
    vx: (dx / l) * sp,
    vy: (dy / l) * sp,
    vz: (dz / l) * sp,
    tx,
    tz,
    t: 0,
    life: l / sp,
    stuck: 0,
    focus,
    v: o.v ?? Math.floor(rnd() * 4),
    dmg: o.dmg,
    r: o.r,
    big: o.big,
  });
  if (k.blades.length > KING_MAX_BLADES) k.blades.shift();
}
const KING_MAX_BLADES = 600;
/** Arahkan portal ke titik target. */
function kingAim(pt: KingPortal, tx: number, ty: number, tz: number) {
  const dx = tx - pt.x,
    dy = ty - pt.y,
    dz = tz - pt.z,
    l = Math.hypot(dx, dy, dz) || 1;
  pt.ax = dx / l;
  pt.ay = dy / l;
  pt.az = dz / l;
}
/** Titik bidik prediktif: posisi pemain saat senjata dari `pt` diperkirakan tiba. */
function kingLead(
  g: Game,
  k: King,
  pt: { x: number; y: number; z: number },
  speed: number,
  jitter = 0,
): [number, number] {
  const p = g.p,
    v = k.pv,
    L = KING.aim.lead;
  let tx = p.x,
    tz = p.z;
  if (v)
    for (let i = 0; i < 2; i++) {
      const tt = Math.hypot(tx - pt.x, pt.y, tz - pt.z) / speed;
      let ox = v.vx * tt * L,
        oz = v.vz * tt * L;
      const ol = Math.hypot(ox, oz);
      if (ol > 7) {
        ox *= 7 / ol;
        oz *= 7 / ol;
      }
      tx = p.x + ox;
      tz = p.z + oz;
    }
  if (jitter > 0) {
    const a = rnd() * TAU,
      r = Math.sqrt(rnd()) * jitter;
    tx += Math.cos(a) * r;
    tz += Math.sin(a) * r;
  }
  return [tx, tz];
}
function kingSkill(k: King, kind: number, x: number, z: number): KingSkill {
  k.sk = { kind, t: 0, x, z, dx: 0, dz: 0, gap: 0, i: 0, done: false, sx: 0, sz: 0 };
  k.mode = kind;
  k.t = 0;
  k.acc = 0;
  k.fired = 0;
  k.hunt = null;
  return k.sk;
}
/** Rantai Enkidu: Perburuan — portal jangkar membuka di SEGALA sisi pemain, rantai bertombak melesat dan mengejar.
 *  (Menggantikan Tembok Harta lama yang menumpuk di belakang Gilgamesh.) */
function kingHunt(g: Game, e: Enemy, k: King) {
  const c = KING.hunt,
    p = g.p;
  kingSkill(k, 3, p.x, p.z);
  k.portals = [];
  const chains: KingHuntChain[] = [];
  const base = rnd() * TAU;
  for (let i = 0; i < c.chains; i++) {
    const a = base + (i / c.chains) * TAU + (rnd() - 0.5) * 0.35;
    const r = c.spawnR + (i % 3) * 1.6;
    const ax = p.x + Math.cos(a) * r,
      az = p.z + Math.sin(a) * r,
      ay = 2.6 + (i % 4) * 1.3;
    // rantai diluncurkan bergelombang agar datang dari berbagai sisi secara bergantian
    chains.push({
      ax,
      ay,
      az,
      x: ax,
      y: ay,
      z: az,
      vx: 0,
      vy: 0,
      vz: 0,
      t0: c.warn + (i % 3) * 0.32 + Math.floor(i / 3) * 0.12,
      on: false,
    });
  }
  k.hunt = { chains, caught: false, bind: 0, x: p.x, z: p.z, ct: 0, fired: 0 };
  kingWarn(k, KING.text.hunt, c.warn + 1.4);
  e.wind = c.warn + c.chase + c.bind + 0.6;
  sfx(g, "chain");
  sfx(g, "king_portal");
}
/** Saat tertangkap: Tembok Babylon versi lama (Fate/Zero vs Berserker) — dinding portal berlapis terbuka
 *  di BELAKANG Gilgamesh menghadap pemain yang terjerat, lalu semuanya menembak. */
function kingHuntWall(g: Game, e: Enemy, k: King, x: number, z: number) {
  const c = KING.wall;
  const dx = x - e.x,
    dz = z - e.z,
    l = Math.hypot(dx, dz) || 1,
    fx = dx / l,
    fz = dz / l;
  const baseY = Math.max(0.6, e.y * KING.modelScale - 0.8);
  k.portals = [];
  for (let r = 0; r < c.rows; r++)
    for (let i = 0; i < c.cols; i++) {
      const u = (i / (c.cols - 1) - 0.5) * c.spread + (r % 2 ? c.spread / (c.cols - 1) / 2 : 0);
      const px = e.x - fx * (3 + r * c.rowGap) - fz * u,
        pz = e.z - fz * (3 + r * c.rowGap) + fx * u;
      const pt: KingPortal = {
        x: px,
        y: baseY + 0.6 + r * c.rowH + Math.abs(u) * 0.1,
        z: pz,
        ax: fx,
        ay: 0,
        az: fz,
        open: 0,
      };
      kingAim(pt, x, 0.8, z);
      k.portals.push(pt);
    }
  k.open = 1;
}
/** Merodach: Gilgamesh turun ke tanah, membuka SATU portal di sampingnya, mencabut Merodach, lalu menerjang. */
function kingMerodach(g: Game, e: Enemy, k: King) {
  const c = KING.merodach,
    p = g.p;
  const sk = kingSkill(k, 4, e.x, e.z);
  const dx = p.x - e.x,
    dz = p.z - e.z,
    l = Math.hypot(dx, dz) || 1;
  sk.dx = dx / l;
  sk.dz = dz / l;
  k.portals = [];
  kingWarn(k, KING.text.merodach, c.descend + c.draw + c.aim);
  e.wind = c.descend + c.draw + c.aim + c.dash + c.recover + 0.3;
  sfx(g, "king_portal");
}
/** Vimana: terbang lurus melintasi posisi pemain sambil membom karpet senjata. */
function kingVimana(g: Game, e: Enemy, k: King) {
  const c = KING.vimana,
    p = g.p;
  const a = Math.atan2(p.z - e.z, p.x - e.x) + (rnd() - 0.5) * 0.6;
  const fx = Math.cos(a),
    fz = Math.sin(a);
  const sk = kingSkill(k, 5, p.x - (fx * c.len) / 2, p.z - (fz * c.len) / 2);
  sk.dx = fx;
  sk.dz = fz;
  // Fase 2: kapal sudah ada (Gilgamesh duduk di singgasana), serbuan dimulai dari posisi kapal sekarang
  const v = k.vimana ?? (k.vimana = { x: e.x, y: e.y, z: e.z, yaw: Math.atan2(fx, fz), on: 0 });
  sk.sx = v.x;
  sk.sz = v.z;
  k.portals = [];
  kingWarn(k, KING.text.vimana, c.warn + 0.6);
  e.wind = c.warn + c.fly + 1;
  sfx(g, "king_portal");
  sfx(g, "ea_spin");
}
/** Penjara Babylon: cincin portal rendah mengelilingi pemain, celah keluar ditandai. */
function kingPrison(g: Game, e: Enemy, k: King) {
  const c = KING.prison,
    p = g.p;
  const sk = kingSkill(k, 6, p.x, p.z);
  sk.gap = rnd() * TAU;
  k.portals = [];
  // Kubah portal: cincin-cincin bertingkat dari tanah sampai puncak menutupi pemain (celah keluar hanya di cincin terbawah)
  const gapW = (c.gap / (c.portals + c.gap)) * TAU;
  for (let ring = 0; ring < c.rings; ring++) {
    const el = (ring / c.rings) * (Math.PI / 2) * 0.96 + 0.08;
    const rr = Math.cos(el) * c.r,
      y = 1.2 + Math.sin(el) * c.r * 0.95;
    const cnt = Math.max(6, Math.round(c.portals * 1.15 * Math.cos(el)));
    for (let i = 0; i < cnt; i++) {
      const a = sk.gap + ((i + (ring % 2) * 0.5) / cnt) * TAU;
      const da = Math.abs(((((a - sk.gap + Math.PI) % TAU) + TAU) % TAU) - Math.PI);
      if (ring < 2 && da < gapW / 2 + (ring ? 0.1 : 0)) continue;
      const pt: KingPortal = {
        x: p.x + Math.cos(a) * rr,
        y,
        z: p.z + Math.sin(a) * rr,
        ax: 0,
        ay: 0,
        az: 0,
        open: 0,
      };
      kingAim(pt, p.x, 0.6, p.z);
      k.portals.push(pt);
    }
  }
  k.portals.push({ x: p.x, y: 1.2 + c.r * 0.97, z: p.z, ax: 0, ay: -1, az: 0, open: 0 });
  k.open = 1;
  kingWarn(k, KING.text.prison, c.warn + 0.6);
  e.wind = c.warn + c.dur + 0.8;
  sfx(g, "king_portal");
  sfx(g, "chain");
}
/** Ig-Alima: barisan portal Gate of Babylon biasa dari Gilgamesh menembus posisi pemain (pedang & tombak normal). */
function kingIgAlima(g: Game, e: Enemy, k: King) {
  const c = KING.igalima,
    p = g.p;
  const dx = p.x - e.x,
    dz = p.z - e.z,
    l = Math.hypot(dx, dz) || 1;
  const sk = kingSkill(k, 7, e.x, e.z);
  sk.dx = dx / l;
  sk.dz = dz / l;
  k.portals = [];
  for (let i = 0; i < c.count; i++) {
    const x = e.x + sk.dx * (2.5 + i * c.step),
      z = e.z + sk.dz * (2.5 + i * c.step);
    for (let j = 0; j < c.per; j++) {
      const a = (j / c.per) * TAU + i,
        off = j === 0 ? 0 : 1.3;
      const pt: KingPortal = {
        x: x + Math.cos(a) * off,
        y: 8.5 + (j % 2) * 1.6 + (i % 2) * 0.6,
        z: z + Math.sin(a) * off,
        ax: 0,
        ay: -1,
        az: 0,
        open: 0,
      };
      kingAim(pt, x, 0, z);
      k.portals.push(pt);
    }
  }
  k.open = 1;
  kingWarn(k, KING.text.igalima, c.warn + 0.6);
  e.wind = c.warn + c.count * c.delay + 1.2;
  sfx(g, "king_portal");
}
/** Satu ledakan senjata besar: damage area pemain + efek. */
function kingBigImpact(g: Game, x: number, z: number, r: number, frac: number, ring: number) {
  const p = g.p;
  if (d2(p.x, p.z, x, z) <= r * r) hurt(g, g.maxHp * frac, false);
  addFx(g, FX.RING, x, 0.1, z, 0.7, r * ring, 0, 1);
  puff(g, 1, x, 0.5, z, 26, 10);
  g.shake = Math.max(g.shake, 0.75);
  sfx(g, "gil_hit");
}
/** Jalankan skill tambahan per frame. */
function updateKingSkill(g: Game, e: Enemy, k: King, dt: number) {
  const sk = k.sk;
  if (!sk) {
    k.hunt = null;
    return;
  }
  const p = g.p;
  sk.t += dt;
  if (sk.kind === 3) {
    // Rantai Enkidu: Perburuan — rantai mengejar ±3 detik; tertangkap = jerat brutal + Tembok Harta serentak
    const c = KING.hunt,
      h = k.hunt;
    if (!h) {
      k.mode = 0;
      k.sk = null;
      k.open = 0;
      return;
    }
    const chase = c.warn + c.chase;
    if (!h.caught) {
      for (const ch of h.chains) {
        if (sk.t < ch.t0) continue;
        if (!ch.on) {
          ch.on = true;
          const dx = p.x - ch.x,
            dy = 1 - ch.y,
            dz = p.z - ch.z,
            l = Math.hypot(dx, dy, dz) || 1;
          ch.vx = dx / l;
          ch.vy = dy / l;
          ch.vz = dz / l;
          if (rnd() < 0.5) sfx(g, "chain");
        }
        if (sk.t < chase) {
          // kepala tombak berbelok (terbatas) mengejar posisi pemain yang diprediksi
          const sp = c.speed + c.accel * (sk.t - ch.t0);
          const [tx, tz] = kingLead(g, k, ch, sp, 0);
          let dx = tx - ch.x,
            dy = p.y + 1 - ch.y,
            dz = tz - ch.z;
          const l = Math.hypot(dx, dy, dz) || 1;
          dx /= l;
          dy /= l;
          dz /= l;
          const f = Math.min(1, c.turn * dt);
          ch.vx += (dx - ch.vx) * f;
          ch.vy += (dy - ch.vy) * f;
          ch.vz += (dz - ch.vz) * f;
          const vl = Math.hypot(ch.vx, ch.vy, ch.vz) || 1;
          ch.vx /= vl;
          ch.vy /= vl;
          ch.vz /= vl;
          ch.x += ch.vx * sp * dt;
          ch.y = Math.max(0.4, ch.y + ch.vy * sp * dt);
          ch.z += ch.vz * sp * dt;
          if (
            p.iframe <= 0 &&
            d2(p.x, p.z, ch.x, ch.z) <= c.catchR * c.catchR &&
            Math.abs(ch.y - (p.y + 1)) < 1.8
          )
            h.caught = true;
        } else {
          // waktu habis: rantai ditarik kembali ke portal
          const dx = ch.ax - ch.x,
            dy = ch.ay - ch.y,
            dz = ch.az - ch.z,
            l = Math.hypot(dx, dy, dz);
          const st = Math.min(l, 34 * dt);
          if (l > 0.01) {
            ch.x += (dx / l) * st;
            ch.y += (dy / l) * st;
            ch.z += (dz / l) * st;
          }
        }
      }
      if (h.caught) {
        k.acc = 0;
        h.bind = c.bind;
        h.x = p.x;
        h.z = p.z;
        h.ct = sk.t;
        for (const ch of h.chains) ch.on = true;
        kingHuntWall(g, e, k, p.x, p.z);
        kingWarn(k, KING.text.huntBound, c.bind);
        sfx(g, "king_chain");
        sfx(g, "king_portal");
        sfx(g, "gil_gate");
        g.shake = Math.max(g.shake, 0.8);
        addFx(g, FX.RING, p.x, 0.1, p.z, 0.6, 3, 0, 1);
      } else if (sk.t >= chase + 0.7) {
        g.banner = { text: KING.text.huntDodge, t: 1.2 };
        k.warnT = 0;
        k.hunt = null;
        k.mode = 0;
        k.sk = null;
        k.open = 0;
        sfx(g, "chain");
      }
    } else {
      // jerat brutal: pemain dikunci, semua kepala tombak menancap & melilit
      if (h.bind > 0) {
        h.bind = max0(h.bind - dt);
        p.x = h.x;
        p.z = h.z;
        p.dashT = 0;
      }
      const f = 1 - Math.exp(-14 * dt);
      h.chains.forEach((ch, i) => {
        const a = (i / h.chains.length) * TAU + g.time * 2;
        const tx = h.x + Math.cos(a) * 0.45,
          ty = 0.6 + (i % 3) * 0.5,
          tz = h.z + Math.sin(a) * 0.45;
        ch.x += (tx - ch.x) * f;
        ch.y += (ty - ch.y) * f;
        ch.z += (tz - ch.z) * f;
      });
      const el = sk.t - h.ct;
      const n = k.portals.length;
      // total senjata = 2 salvo serentak + rentetan beruntun (Fate/Zero) → damage total tetap c.dmg
      const streamN = Math.max(0, Math.floor((c.bind - c.wallDelay - c.volleyGap) / c.stream));
      if (n) k.focusShare = c.dmg / (n * 2 + streamN);
      // SEMUA portal Tembok Babylon menembak bersamaan (dua salvo), di sela-selanya rentetan tanpa henti
      if (
        (h.fired === 0 && el >= c.wallDelay) ||
        (h.fired === 1 && el >= c.wallDelay + c.volleyGap)
      ) {
        h.fired++;
        for (const pt of k.portals)
          kingFire(k, pt, h.x + (rnd() - 0.5) * 0.8, h.z + (rnd() - 0.5) * 0.8, true, {
            speed: c.wallSpeed,
            v: Math.floor(rnd() * 4),
          });
        sfx(g, "gil_shot");
        sfx(g, "gil_gate");
        g.shake = Math.max(g.shake, 0.9);
      } else if (h.fired >= 2 && n && el < c.bind) {
        k.acc += dt;
        while (k.acc >= c.stream) {
          k.acc -= c.stream;
          const pt = k.portals[Math.floor(rnd() * n)]!;
          kingFire(k, pt, h.x + (rnd() - 0.5) * 0.7, h.z + (rnd() - 0.5) * 0.7, true, {
            speed: c.wallSpeed,
            v: Math.floor(rnd() * 4),
          });
        }
        if (rnd() < dt * 6) sfx(g, "gil_shot");
      }
      if (el >= c.bind + 0.35) {
        k.hunt = null;
        k.mode = 0;
        k.sk = null;
        k.open = 0;
        k.focusShare = 0;
      }
    }
  } else if (sk.kind === 4) {
    // Merodach: turun → portal di samping → cabut pedang → bidik → terjang lurus (kritikal) → pulih
    const c = KING.merodach;
    const t1 = c.descend,
      t2 = t1 + c.draw,
      t3 = t2 + c.aim,
      t4 = t3 + c.dash,
      t5 = t4 + c.recover;
    const rx = Math.cos(e.yaw),
      rz = -Math.sin(e.yaw); // sisi kanan Gilgamesh
    if (sk.t < t3 - c.lock) {
      // terus menghadap pemain sampai sesaat sebelum menerjang
      const dx = p.x - e.x,
        dz = p.z - e.z,
        l = Math.hypot(dx, dz) || 1;
      sk.dx = dx / l;
      sk.dz = dz / l;
      e.yaw = Math.atan2(sk.dx, sk.dz);
    }
    if (sk.t >= t1 && sk.t < t2 + 0.3) {
      // satu portal emas terbuka di samping kanan, gagang Merodach muncul dari dalamnya
      const pt =
        k.portals[0] ??
        (k.portals[0] = { x: 0, y: 0, z: 0, ax: 0, ay: 0, az: 0, open: 0, s: 1.15 });
      pt.x = e.x + rx * 1.7;
      pt.z = e.z + rz * 1.7;
      pt.y = 1.9;
      pt.ax = -rx;
      pt.ay = 0;
      pt.az = -rz;
      k.open = 1;
      if (sk.i === 0) {
        sk.i = 1;
        sfx(g, "gil_gate");
      }
    } else if (sk.t >= t2 + 0.3) k.open = 0;
    if (sk.t >= t2 && !sk.done && sk.i === 1) {
      sk.i = 2;
      sfx(g, "gil_shot");
      addFx(g, FX.RING, e.x + rx * 1.7, 0.1, e.z + rz * 1.7, 0.5, 2.4, 0, 1);
    }
    if (sk.t >= t3 && sk.t < t4) {
      // terjangan: maju lurus sepanjang jalur, damage kritikal sekali bila tersambar
      if (sk.gap === 0) {
        sk.gap = 1;
        sk.sx = e.x;
        sk.sz = e.z;
        sfx(g, "king_laser");
        g.shake = Math.max(g.shake, 0.5);
      }
      const u = (sk.t - t3) / c.dash,
        e2 = 1 - (1 - u) * (1 - u);
      const ox = e.x,
        oz = e.z;
      e.x = sk.sx + sk.dx * c.len * e2;
      e.z = sk.sz + sk.dz * c.len * e2;
      const b = constrainTerrain(g.wave, e.x, e.z);
      e.x = b.x;
      e.z = b.z;
      if (!sk.done && p.iframe <= 0 && kingSegDist2(p.x, p.z, ox, oz, e.x, e.z) <= c.w * c.w) {
        sk.done = true;
        hurt(g, g.maxHp * c.dmg, false);
        g.banner = { text: KING.text.merodachHit, t: 1.3 };
        g.hitstop = Math.max(g.hitstop, 0.08);
        g.shake = Math.max(g.shake, 1.1);
        addFx(g, FX.SLASH, p.x, 1.2, p.z, 0.4, 5, e.yaw + 0.4, 1, 0);
        addFx(g, FX.RING, p.x, 0.1, p.z, 0.6, 4, 0, 1);
        puff(g, 1, p.x, 1.2, p.z, 40, 10);
        sfx(g, "gil_hit");
      }
      if (rnd() < dt * 30) puff(g, 1, e.x, 0.6, e.z, 4, 5);
    }
    if (sk.t >= t4 && sk.gap === 1) {
      sk.gap = 2;
      addFx(g, FX.SLASH, e.x, 1.4, e.z, 0.45, 7, e.yaw, 1, 1);
      addFx(g, FX.RING, e.x, 0.1, e.z, 0.5, 4.5, 0, 1);
      puff(g, 1, e.x, 1.2, e.z, 30, 8);
      g.shake = Math.max(g.shake, 0.6);
      sfx(g, "gil_hit");
    }
    if (sk.t >= t5) {
      k.open = 0;
      k.mode = 0;
      k.sk = null;
    }
  } else if (sk.kind === 5) {
    // Vimana
    const c = KING.vimana,
      v = k.vimana;
    if (v) {
      if (sk.t < c.warn) {
        // kapal berbelok & bergerak ke titik awal jalur serbuan
        const u = sk.t / c.warn,
          s3 = u * u * (3 - 2 * u);
        v.on = Math.max(v.on, Math.min(1, u * 2));
        v.x = sk.sx + (sk.x - sk.sx) * s3;
        v.z = sk.sz + (sk.z - sk.sz) * s3;
        v.y += (c.raidH - v.y) * (1 - Math.exp(-4 * dt));
        v.yaw = kingTurn(v.yaw, Math.atan2(sk.dx, sk.dz), 1 - Math.exp(-7 * dt));
      } else if (sk.t < c.warn + c.fly) {
        const u = (sk.t - c.warn) / c.fly;
        v.x = sk.x + sk.dx * c.len * u;
        v.z = sk.z + sk.dz * c.len * u;
        v.y = c.raidH + Math.sin(u * Math.PI) * 1.2;
        v.yaw = Math.atan2(sk.dx, sk.dz);
        k.acc += dt;
        while (k.acc >= c.rate) {
          k.acc -= c.rate;
          const side = (rnd() - 0.5) * 2 * c.strip,
            ahead = 2 + rnd() * 6;
          const from = { x: v.x - sk.dz * side * 0.4, y: v.y - 0.6, z: v.z + sk.dx * side * 0.4 };
          let tx = v.x + sk.dx * ahead - sk.dz * side,
            tz = v.z + sk.dz * ahead + sk.dx * side;
          if (rnd() < 0.3 && d2(p.x, p.z, v.x, v.z) < 18 * 18)
            [tx, tz] = kingLead(g, k, from, c.speed, 1);
          kingFire(k, from, tx, tz, false, { speed: c.speed, dmg: c.dmg, v: kingGobV() });
        }
        if (rnd() < dt * 5) sfx(g, "gil_shot");
      } else if (k.riding) {
        // tetap di atas kapal, kembali ke ketinggian jelajah
        v.y += (c.height - v.y) * (1 - Math.exp(-3 * dt));
      } else {
        v.on = Math.max(0, v.on - dt * 2);
        v.y += (KING.hover - v.y) * (1 - Math.exp(-3 * dt));
      }
      kingSeat(e, v);
      if (sk.t >= c.warn + c.fly + 0.8) {
        k.mode = 0;
        k.sk = null;
        if (k.riding) k.rideA = Math.atan2(v.z, v.x);
        else v.on = 0;
      }
    }
  } else if (sk.kind === 8) {
    // Gate of Babylon Raksasa dari Vimana: portal ikut kapal, senjata raksasa bergantian + hujan senjata biasa
    const c = KING.ship,
      v = k.vimana;
    if (v)
      k.portals.forEach((pt, i) => {
        kingShipPortal(v, i, k.portals.length, pt);
        kingAim(pt, p.x, 0, p.z);
      });
    if (sk.t > c.warn && sk.t < c.warn + c.dur && k.portals.length) {
      k.acc += dt;
      while (k.acc >= c.every) {
        k.acc -= c.every;
        const pt = k.portals[sk.i % k.portals.length]!;
        sk.i++;
        const [tx, tz] = kingLead(g, k, pt, c.speed, 1.6);
        kingFire(k, pt, tx, tz, false, {
          speed: c.speed,
          dmg: c.dmg,
          r: c.r,
          big: c.big,
          v: kingGobV(),
        });
        sfx(g, "gil_shot");
      }
      // hujan senjata kecil dari portal raksasa
      sk.gap += dt;
      while (sk.gap >= c.small) {
        sk.gap -= c.small;
        const pt = k.portals[Math.floor(rnd() * k.portals.length)]!;
        let tx: number, tz: number;
        if (rnd() < 0.5) [tx, tz] = kingLead(g, k, pt, c.smallSpeed, 2.2);
        else {
          const a = rnd() * TAU,
            r = Math.sqrt(rnd()) * 24;
          tx = Math.cos(a) * r;
          tz = Math.sin(a) * r;
        }
        kingFire(k, pt, tx, tz, false, { speed: c.smallSpeed, dmg: c.smallDmg, v: kingGobV() });
      }
    }
    if (sk.t >= c.warn + c.dur + 0.5) {
      k.open = 0;
      k.mode = 0;
      k.sk = null;
    }
  } else if (sk.kind === 9) {
    // Salvo Sayap Harta: portal di kedua sisi kapal menyapu arena (kiri→kanan→kiri) melintasi pemain
    const c = KING.broadside,
      v = k.vimana;
    if (v) k.portals.forEach((pt, i) => kingFlankPortal(v, i, k.portals.length, pt));
    if (sk.t > c.warn && sk.t < c.warn + c.dur && k.portals.length) {
      k.acc += dt;
      const ph = ((sk.t - c.warn) / c.dur) * 2,
        sweep = Math.abs((((ph % 2) + 2) % 2) - 1) * 2 - 1; // -1..1..-1
      while (k.acc >= c.rate) {
        k.acc -= c.rate;
        const pt = k.portals[Math.floor(rnd() * k.portals.length)]!;
        const off = sweep * c.spread + (rnd() - 0.5) * 3.5,
          ahead = (rnd() - 0.5) * 6;
        const tx = sk.x + sk.dx * ahead - sk.dz * off,
          tz = sk.z + sk.dz * ahead + sk.dx * off;
        kingFire(k, pt, tx, tz, false, { speed: c.speed, dmg: c.dmg, v: kingGobV(), big: 1.15 });
        kingAim(pt, tx, 0, tz);
      }
      if (rnd() < dt * 5) sfx(g, "gil_shot");
    }
    if (sk.t >= c.warn + c.dur + 0.5) {
      k.open = 0;
      k.mode = 0;
      k.sk = null;
    }
  } else if (sk.kind === 10) {
    // Ea — Gelombang Aura: aura angin merah berputar mengisi, lalu cincin angin menyebar dari Gilgamesh
    const c = KING.eaAura,
      waves = k.waves ?? (k.waves = []);
    sk.x = e.x;
    sk.z = e.z;
    const due = Math.min(c.waves, Math.floor((sk.t - c.charge) / c.gap) + 1);
    while (sk.i < due && sk.t >= c.charge) {
      sk.i++;
      waves.push({ r: 1.5, hit: false });
      g.shake = Math.max(g.shake, 0.45);
      sfx(g, "ea_boom");
    }
    if (sk.t < c.charge && rnd() < dt * 6) puff(g, 4, e.x, e.y * KING.modelScale * 0.5, e.z, 5, 5);
    const pd = Math.sqrt(d2(p.x, p.z, sk.x, sk.z));
    for (const wv of waves) {
      wv.r += c.speed * dt;
      if (!wv.hit && Math.abs(pd - wv.r) <= c.w && p.iframe <= 0) {
        wv.hit = true;
        hurt(g, g.maxHp * c.dmg, false);
      }
    }
    k.waves = waves.filter((wv) => wv.r < c.maxR);
    if (sk.i >= c.waves && k.waves.length === 0) {
      k.mode = 0;
      k.sk = null;
    }
  } else if (sk.kind === 11) {
    // Ea — Badai Petir Purba: aura listrik merah di sekitar Gilgamesh + sambaran petir bergelombang
    const c = KING.eaStorm,
      strikes = k.strikes ?? (k.strikes = []);
    const wave = Math.min(c.waves, Math.floor((sk.t - c.first) / c.gap) + 1);
    while (sk.i < wave && sk.t >= c.first) {
      sk.i++;
      for (let j = 0; j < c.per; j++) {
        let x: number, z: number;
        if (j < 2) {
          [x, z] = kingLead(g, k, { x: e.x, y: 10, z: e.z }, 40, j ? 2.5 : 0.4);
        } else {
          const a = rnd() * TAU,
            r = 4 + Math.sqrt(rnd()) * c.spread;
          x = Math.cos(a) * r;
          z = Math.sin(a) * r;
        }
        strikes.push({ x, z, t: 0, done: false });
      }
      sfx(g, "ea_spin");
    }
    for (const st of strikes) {
      st.t += dt;
      if (!st.done && st.t >= c.warn) {
        st.done = true;
        if (d2(p.x, p.z, st.x, st.z) <= c.r * c.r) hurt(g, g.maxHp * c.dmg, false);
        addFx(g, FX.RING, st.x, 0.1, st.z, 0.5, c.r * 1.3, 0, 4);
        g.shake = Math.max(g.shake, 0.45);
        if (rnd() < 0.5) sfx(g, "ea_boom");
      }
    }
    // aura listrik: berdiri di bawah Gilgamesh = tersetrum
    k.auraT = (k.auraT ?? 0) - dt;
    if (k.auraT <= 0 && d2(p.x, p.z, e.x, e.z) <= c.auraR * c.auraR) {
      k.auraT = c.auraTick;
      hurt(g, g.maxHp * c.auraDmg, false);
    }
    k.strikes = strikes.filter((st) => st.t < c.warn + 0.45);
    if (sk.i >= c.waves && k.strikes.length === 0) {
      k.mode = 0;
      k.sk = null;
    }
  } else if (sk.kind === 12) {
    // Enuma Elish: Pemisah Langit & Bumi — sapuan tebasan merah raksasa (Fate/Zero vs Iskandar)
    const c = KING.sunder;
    sk.x = e.x;
    sk.z = e.z;
    if (sk.t < c.charge) {
      if (rnd() < dt * 4) puff(g, 4, e.x, e.y * KING.modelScale, e.z, 6, 6);
      // menghadap titik awal sapuan sejak mengisi kekuatan agar arah tangan & Ea sudah sejajar saat bilah dilepas
      e.yaw = kingTurn(e.yaw, Math.atan2(Math.cos(sk.sx), Math.sin(sk.sx)), 1 - Math.exp(-8 * dt));
    } else if (sk.t < c.charge + c.sweep) {
      if (!sk.done) {
        sk.done = true;
        sfx(g, "ea_boom");
        g.shake = Math.max(g.shake, 0.8);
      }
      const u = (sk.t - c.charge) / c.sweep,
        a = sk.sx + sk.dx * c.arc * u;
      e.yaw = Math.atan2(Math.cos(a), Math.sin(a));
      const bx0 = e.x + Math.cos(a) * c.inner,
        bz0 = e.z + Math.sin(a) * c.inner,
        bx1 = e.x + Math.cos(a) * c.len,
        bz1 = e.z + Math.sin(a) * c.len;
      // jejak sapuan (beam sudah "fired") agar terlihat sebagai tebasan menyambung
      if (
        sk.i === 0 &&
        d2(p.x, p.z, e.x, e.z) > c.inner * c.inner &&
        kingSegDist2(p.x, p.z, bx0, bz0, bx1, bz1) <= c.w * c.w &&
        p.iframe <= 0
      ) {
        sk.i = 1;
        hurt(g, g.maxHp * c.dmg, false);
        g.shake = Math.max(g.shake, 1);
      }
      if (rnd() < dt * 8) sfx(g, "king_laser");
    } else if (sk.i < 2) {
      sk.i = 2;
      addFx(g, FX.DOME, e.x, 0, e.z, 1.1, 14, 0, 4);
      addFx(g, FX.RING, e.x, 0.1, e.z, 1.2, 26, 0, 4);
      puff(g, 4, e.x, 2, e.z, 60, 14);
      g.shake = Math.max(g.shake, 1.1);
      sfx(g, "ea_boom");
    }
    if (sk.t >= c.charge + c.sweep + 0.6) {
      k.mode = 0;
      k.sk = null;
    }
  } else if (sk.kind === 13) {
    // Ea — Terjangan Raja Penakluk: bidik (garis merah) → menerjang lurus → jeda, diulang 3x
    const c = KING.eaRush,
      cyc = c.aim + c.dash + c.gap,
      trail = k.trail ?? (k.trail = []);
    const j = Math.floor(sk.t / cyc),
      u = sk.t - j * cyc;
    if (j < c.dashes) {
      if (sk.i !== j) {
        sk.i = j;
        sk.done = false;
        if (j > 0) kingWarn(k, KING.text.eaRush, c.aim);
        sfx(g, "ea_spin");
      }
      if (u < c.aim) {
        // bidik: kunci arah ke posisi pemain (prediksi ringan) sampai 80% waktu bidik
        if (u < c.aim * 0.8) {
          const [lx, lz] = kingLead(g, k, { x: e.x, y: 1, z: e.z }, c.len / c.dash, 0.5);
          const dx = lx - e.x,
            dz = lz - e.z,
            l = Math.hypot(dx, dz) || 1;
          sk.dx = dx / l;
          sk.dz = dz / l;
          sk.sx = e.x;
          sk.sz = e.z;
        }
        e.yaw = Math.atan2(sk.dx, sk.dz);
        if (rnd() < dt * 10) puff(g, 4, e.x, 1.5, e.z, 4, 4);
      } else if (u < c.aim + c.dash) {
        const f = (u - c.aim) / c.dash,
          ox = e.x,
          oz = e.z;
        const pos = constrainTerrain(g.wave, sk.sx + sk.dx * c.len * f, sk.sz + sk.dz * c.len * f);
        e.x = pos.x;
        e.z = pos.z;
        e.yaw = Math.atan2(sk.dx, sk.dz);
        if (!sk.done) {
          sk.done = true;
          sfx(g, "ea_boom");
          g.shake = Math.max(g.shake, 0.7);
        }
        if (
          trail.length === 0 ||
          d2(trail[trail.length - 1]!.x, trail[trail.length - 1]!.z, e.x, e.z) > 1.2
        )
          trail.push({ x: e.x, z: e.z, t: 0 });
        if (
          sk.gap !== j + 1 &&
          p.iframe <= 0 &&
          kingSegDist2(p.x, p.z, ox, oz, e.x, e.z) <= c.w * c.w
        ) {
          sk.gap = j + 1;
          hurt(g, g.maxHp * c.dmg, false);
          g.shake = Math.max(g.shake, 1);
          addFx(g, FX.RING, p.x, 0.1, p.z, 0.4, 3, 0, 4);
        }
      } else if (sk.gap !== -(j + 1)) {
        sk.gap = -(j + 1);
        addFx(g, FX.RING, e.x, 0.1, e.z, 0.6, 7, 0, 4);
        puff(g, 4, e.x, 1.2, e.z, 30, 8);
      }
    }
    // jejak aura merah membakar
    for (const tr of trail) tr.t += dt;
    k.trail = trail.filter((tr) => tr.t < c.trail);
    k.auraT = (k.auraT ?? 0) - dt;
    if (
      k.auraT <= 0 &&
      p.iframe <= 0 &&
      k.trail.some((tr) => d2(p.x, p.z, tr.x, tr.z) < 1.4 * 1.4)
    ) {
      k.auraT = 0.5;
      hurt(g, g.maxHp * c.trailDmg, false);
    }
    if (sk.t >= cyc * c.dashes + 0.3) {
      k.mode = 0;
      k.sk = null;
    }
  } else if (sk.kind === 6) {
    // Penjara Babylon: tiap portal menembak di sepanjang garis ke pusat
    const c = KING.prison;
    if (sk.t > c.warn && sk.t < c.warn + c.dur) {
      k.acc += dt;
      while (k.acc >= c.rate) {
        k.acc -= c.rate;
        const pt = k.portals[Math.floor(rnd() * k.portals.length)];
        if (!pt) break;
        let tx: number, tz: number;
        if (rnd() < c.aimed) [tx, tz] = kingLead(g, k, pt, c.speed, 1);
        else {
          const a = rnd() * TAU,
            r = Math.sqrt(rnd()) * c.r * 0.92;
          tx = sk.x + Math.cos(a) * r;
          tz = sk.z + Math.sin(a) * r;
        }
        kingFire(k, pt, tx, tz, false, { speed: c.speed, dmg: c.dmg });
        kingAim(pt, tx, 0, tz);
      }
      if (rnd() < dt * 4) sfx(g, "gil_shot");
    }
    if (sk.t >= c.warn + c.dur + 0.3) {
      k.open = 0;
      k.mode = 0;
      k.sk = null;
    }
  } else if (sk.kind === 7) {
    // Ig-Alima: pedang raksasa jatuh berurutan
    const c = KING.igalima;
    const want = sk.t < c.warn ? 0 : Math.min(c.count, Math.floor((sk.t - c.warn) / c.delay) + 1);
    while (sk.i < want) {
      // satu titik jalur = c.per senjata normal (pedang / tombak) dari portal biasa
      const x = sk.x + sk.dx * (2.5 + sk.i * c.step),
        z = sk.z + sk.dz * (2.5 + sk.i * c.step);
      for (let j = 0; j < c.per; j++) {
        const pt = k.portals[sk.i * c.per + j];
        if (!pt) continue;
        const a = rnd() * TAU,
          r = rnd() * c.r * 0.5;
        kingFire(k, pt, x + Math.cos(a) * r, z + Math.sin(a) * r, false, {
          speed: c.speed,
          dmg: (c.dmg / c.per) * 1.5,
          r: c.r,
          v: rnd() < 0.55 ? 0 : 1,
        });
      }
      sk.i++;
      sfx(g, "gil_shot");
    }
    if (sk.t >= c.warn + c.count * c.delay + 0.8) {
      k.open = 0;
      k.mode = 0;
      k.sk = null;
    }
  }
}
/** Fase 2: portal pengintai di langit, menembak pemain secara berkala. */
function updateKingSniper(g: Game, e: Enemy, k: King, dt: number) {
  const sky = k.sky ?? (k.sky = []);
  const c = KING.sniper,
    p = g.p;
  // Fase 2 (Vimana) tanpa portal pengintai agar langit tidak penuh GOB; Fase 3 hanya di sela skill biasa
  const active = !!k.phase3 && k.exhaust <= 0 && !k.enuma && !(k.sk && k.sk.kind >= 10);
  if (active && sky.length === 0) {
    for (let i = 0; i < c.portals; i++) {
      const a = (i / c.portals) * TAU,
        r = 25 + rnd() * 6;
      sky.push({
        x: Math.cos(a) * r,
        y: 10 + rnd() * 6,
        z: Math.sin(a) * r,
        ax: 0,
        ay: -1,
        az: 0,
        open: 0,
      });
    }
  }
  for (const pt of sky) {
    pt.open += ((active ? 0.8 : 0) - pt.open) * (1 - Math.exp(-3 * dt));
    kingAim(pt, p.x, 0, p.z);
  }
  if (!active) {
    if (sky.length && sky.every((pt) => pt.open < 0.02)) k.sky = [];
    return;
  }
  k.sniperT = (k.sniperT ?? 0) - dt;
  if (k.sniperT <= 0 && sky.length) {
    k.sniperT = c.every * (0.7 + rnd() * 0.6);
    const pt = sky[Math.floor(rnd() * sky.length)]!;
    // Bidik sedikit di depan arah gerak pemain
    const [tx, tz] = kingLead(g, k, pt, c.speed, 0.5);
    kingFire(k, pt, tx, tz, false, { speed: c.speed, dmg: c.dmg });
    sfx(g, "gil_shot");
  }
}
/** Tata letak portal Gate of Babylon sama seperti skill Gilgamesh yang bisa dimainkan: cincin portal rapi
 *  (jarak antar-portal tetap, tidak bertumpuk) mengelilingi pusat arena di ketinggian bertingkat. */
function kingBabylon(k: King, n: number, tx: number, tz: number) {
  const all = babylonPortals(rnd);
  // ambil acak tapi merata agar tidak ada sisi yang kosong
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [all[i], all[j]] = [all[j]!, all[i]!];
  }
  k.portals = all.slice(0, Math.min(n, all.length)).map((q) => {
    const pt: KingPortal = { x: q.x, y: q.y, z: q.z, ax: 0, ay: -1, az: 0, open: 0 };
    kingAim(pt, tx, 0, tz);
    return pt;
  });
  k.open = 1;
}
function kingGate(g: Game, e: Enemy, k: King) {
  const c = KING.gate;
  kingBabylon(k, c.portals + Math.floor(rnd() * 8), g.p.x, g.p.z);
  k.mode = 1;
  k.t = 0;
  k.dur = c.dur;
  k.acc = 0;
  e.wind = c.dur + 0.6;
  sfx(g, "king_portal");
}
function kingEnkidu(g: Game, e: Enemy, k: King) {
  const p = g.p,
    c = KING.enkidu;
  k.enkidu = { x: p.x, z: p.z, t: 0, caught: false, resolved: false, bind: 0 };
  const vm = k.riding ? k.vimana : null;
  // Saat menunggangi Vimana: portal jangkar muncul di belakang & samping kapal (bukan memenuhi seluruh langit arena)
  if (vm) {
    k.portals = [];
    for (let i = 0; i < 22; i++) {
      const pt: KingPortal = { x: 0, y: 0, z: 0, ax: 0, ay: -1, az: 0, open: 0, s: 1.15 };
      kingShipPortal(vm, i, 22, pt);
      pt.y += (i % 4) * 1.2;
      kingAim(pt, p.x, 0, p.z);
      k.portals.push(pt);
    }
    k.open = 1;
  } else kingBabylon(k, c.portals, p.x, p.z);
  k.mode = 0;
  kingWarn(k, KING.text.enkidu, c.warn);
  e.wind = c.warn + c.bind + 0.6;
  sfx(g, "chain");
}
function kingEnuma(g: Game, e: Enemy, k: King) {
  const a = rnd() * TAU,
    r = 8 + rnd() * 7;
  k.enuma = { t: 0, x: e.x, z: e.z, sx: Math.cos(a) * r, sz: Math.sin(a) * r, done: false };
  k.mode = 0;
  k.open = 0;
  kingWarn(k, KING.text.enuma, KING.enuma.charge);
  e.wind = KING.enuma.charge + 0.6;
  sfx(g, "ea_spin");
  sfx(g, "king_laser");
}
/** AI Gilgamesh: melayang angkuh, menjaga jarak dan bergantian GOB → Enkidu (→ Enuma Elish di fase 2). */
function kingAI(g: Game, e: Enemy, d: number, dt: number, sm: number) {
  const k = g.king;
  if (!k) return;
  const p = g.p;
  if (k.exhaust > 0) {
    // Setelah Enuma Elish: diam sejenak di langit lalu turun perlahan-lahan (tidak langsung jatuh)
    const held = k.enuma && k.enuma.t < KING.enuma.charge + KING.enuma.hold;
    if (!held) e.y = Math.max(0, e.y - dt * Math.max(0.9, e.y * KING.enuma.descend));
    e.wind = 0;
    return;
  }
  const busy = k.mode !== 0 || !!k.enkidu || !!k.enuma || !!k.sk;
  if (k.sk?.kind === 5) {
    if (e.wind > 0) e.wind = max0(e.wind - dt * sm);
    return;
  } // Vimana mengendalikan posisi
  if (k.riding) {
    // Fase 2: duduk di singgasana Vimana, kapal menjelajah dan semua skill dilancarkan dari langit (tanpa Ea)
    kingCruise(g, e, k, dt);
    if (e.wind > 0) e.wind = max0(e.wind - dt * sm);
    e.atkCd -= dt * sm * 1.25;
    if (e.atkCd > 0 || busy) return;
    // Fase 2: semua serangan berasal dari Vimana (GOB raksasa di belakang/samping kapal) — efisien tapi megah
    // Rantai Enkidu (1 & 2) lebih sering; GOB raksasa tetap dari Vimana
    const rideSeq = [8, 2, 9, 1, 6, 8, 2, 4, 9, 6];
    const rp = rideSeq[k.cycle % rideSeq.length] ?? 0;
    k.cycle++;
    kingCast(g, e, k, rp);
    e.atkCd = 1.5 + rnd() * 0.7;
    return;
  }
  const eaSk = k.sk && k.sk.kind >= 10;
  const mero = k.sk?.kind === 4;
  // Merodach & Terjangan Raja benar-benar menapak tanah (dulu melayang 0.3 tanpa pijakan → terlihat ngebug terbang)
  const hover = k.enuma
    ? KING.enuma.rise
    : mero || k.sk?.kind === 13
      ? 0
      : k.sk?.kind === 12
        ? KING.sunder.hover
        : eaSk
          ? KING.eaAura.hover
          : busy
            ? KING.hover
            : KING.idleHover;
  e.y += (hover - e.y) * (1 - Math.exp(-(k.enuma ? 1.1 : mero || k.sk?.kind === 13 ? 7 : 3) * dt));
  if (k.enuma) return;
  if (k.sk?.kind !== 12 && k.sk?.kind !== 13 && !mero) e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
  if (!busy) {
    const dir = d > 13 ? 1 : d < 7.5 ? -0.6 : 0;
    if (dir !== 0) {
      e.x += Math.sin(e.yaw) * e.speed * sm * dt * dir;
      e.z += Math.cos(e.yaw) * e.speed * sm * dt * dir;
      e.anim += dt * sm;
    }
  }
  if (e.wind > 0) e.wind = max0(e.wind - dt * sm);
  e.atkCd -= dt * sm * (k.phase2 ? 1.25 : 1);
  if (e.atkCd > 0 || busy) return;
  // Indeks pola = indeks nama di WORLD_ATTACKS[4]
  // Fase 3: Ea dihunus, Enuma Elish (7) dilancarkan setiap dua skill
  // Fase 3: dua serangan Ea belum full power (10 laser, 11 badai petir) + Enuma Elish full power (7)
  // Fase 3 fokus Ea & Enuma Elish (7 nuke + 12 Pemisah Langit & Bumi); GOB (0) hanya sesekali.
  // Fase 1: Rantai Enkidu (1 jerat, 2 perburuan) lebih sering.
  // Fase 3: Badai Retakan Dimensi (topan merah) DIHAPUS. Gelombang Aura Ea (10, AoE) LEBIH SERING,
  // Terjangan Raja (13) dengan topan merah-hitam berlistrik sesekali, Pemisah Langit & Bumi (12), badai petir (11),
  // Enuma Elish (7) dan Perburuan Enkidu (2) sesekali.
  const seq = k.phase3
    ? [10, 12, 10, 13, 11, 10, 7, 10, 12, 13, 10, 2, 11, 10, 7]
    : [2, 0, 1, 3, 2, 6, 1, 5];
  const pat = seq[k.cycle % seq.length] ?? 0;
  k.cycle++;
  kingCast(g, e, k, pat);
  e.atkCd = (k.phase3 ? 1.0 : k.phase2 ? 1.2 : 1.8) + rnd() * 0.8;
}
function kingCast(g: Game, e: Enemy, k: King, pat: number) {
  e.attack = pat;
  if (pat === 0) kingGate(g, e, k);
  else if (pat === 1) kingEnkidu(g, e, k);
  else if (pat === 2) kingHunt(g, e, k);
  else if (pat === 3) kingMerodach(g, e, k);
  else if (pat === 4) kingVimana(g, e, k);
  else if (pat === 5) kingPrison(g, e, k);
  else if (pat === 6) kingIgAlima(g, e, k);
  else if (pat === 8) kingShipGob(g, e, k);
  else if (pat === 9) kingBroadside(g, e, k);
  else if (pat === 10) kingEaAura(g, e, k);
  else if (pat === 11) kingEaStorm(g, e, k);
  else if (pat === 12) kingSunder(g, e, k);
  else if (pat === 13) kingEaRush(g, e, k);
  else kingEnuma(g, e, k);
}
function updateKing(g: Game, dt: number) {
  const k = g.king;
  if (!k) return;
  const e = g.enemies.find((en) => en.kind === 2 && en.boss === KING_BOSS && !en.dead);
  if (!e) return;
  const p = g.p;
  if (!k.pv) k.pv = { x: p.x, z: p.z, vx: 0, vz: 0 };
  else if (dt > 0) {
    const sm = 1 - Math.exp(-10 * dt);
    k.pv.vx += ((p.x - k.pv.x) / dt - k.pv.vx) * sm;
    k.pv.vz += ((p.z - k.pv.z) / dt - k.pv.vz) * sm;
    if (Math.hypot(p.x - k.pv.x, p.z - k.pv.z) > 6) {
      k.pv.vx = 0;
      k.pv.vz = 0;
    }
    k.pv.x = p.x;
    k.pv.z = p.z;
  }
  k.warnT = max0(k.warnT - dt);
  if (k.line) {
    k.line.t -= dt;
    if (k.line.t <= 0) k.line = null;
  }
  if (kingIntro(g, e, k, dt)) return;
  // Fase mengikuti bar nyawa: bar 1 = Fase 1, bar 2 = Fase 2 (Vimana), bar 3 = Fase 3 (Ea & Enuma Elish)
  const stage = KING.lives - e.lives + 1;
  if (!k.phase2 && stage >= 2) {
    k.phase2 = true;
    e.phase = 2;
    e.speed *= 1.12;
    k.riding = true;
    k.rideA = undefined;
    k.cycle = 0;
    // skill darat yang sedang berjalan (mis. terjangan Merodach) dibatalkan saat naik Vimana —
    // sebelumnya Merodach tetap menggerakkan Gilgamesh sambil kapal terbang sehingga posisinya patah-patah/ngebug.
    if (k.sk) {
      k.sk = null;
      k.mode = 0;
      k.open = 0;
    }
    k.portals = [];
    k.enkidu = null;
    k.hunt = null;
    g.tele = g.tele.filter((t) => t.owner !== e.id);
    e.wind = 0;
    kingWarn(k, KING.text.phase2, 3);
    sched(g, 3.2, () => {
      if (g.king === k && k.warnT <= 0) kingWarn(k, KING.text.sniper, 2.4);
    });
    addFx(g, FX.DOME, e.x, 0, e.z, 1.2, 7, 0, 4);
    addFx(g, FX.RING, e.x, 0.1, e.z, 1.2, 12, 0, 4);
    puff(g, 4, e.x, 2, e.z, 60, 12);
    g.shake = 0.9;
    sfx(g, "ea_spin");
  }
  if (!k.phase3 && stage >= 3) {
    // Fase 3: turun dari Vimana (kapal terbang pergi), Ea dihunus
    k.phase3 = true;
    k.riding = false;
    k.cycle = 0;
    if (k.sk) {
      k.sk = null;
      k.mode = 0;
      k.open = 0;
    }
    k.enkidu = null;
    k.enuma = null;
    k.hunt = null;
    k.beams = [];
    k.strikes = [];
    k.focusShare = 0;
    k.trail = [];
    k.blades = [];
    k.portals = [];
    k.sky = [];
    k.open = 0;
    // Sinematik Fate/Zero: portal di depan → kunci Ea → merah-merah → Ea utuh → aura dihempaskan
    k.cine = { t: 0, blast: false, dx: 0, dz: 1, kb: 0, hit: false };
    kingWarn(k, KING.text.eaCine, 3);
    addFx(g, FX.RING, e.x, 0.1, e.z, 1.2, 12, 0, 4);
    puff(g, 4, e.x, 2, e.z, 60, 12);
    g.shake = 0.9;
    sfx(g, "ea_spin");
  }
  // Duduk di Vimana: posisi Gilgamesh SELALU dikunci ke kursi kapal (juga saat stagger/jerat, dan di luar batas arena)
  if (kingSeated(k) && k.vimana) kingSeat(e, k.vimana);
  // Kapal Vimana pergi setelah Gilgamesh turun
  const vm = k.vimana;
  if (vm && !k.riding && k.sk?.kind !== 5 && vm.on > 0) {
    vm.on = max0(vm.on - dt * 0.55);
    vm.y += dt * 3;
    vm.x += Math.sin(vm.yaw) * dt * 14;
    vm.z += Math.cos(vm.yaw) * dt * 14;
    if (vm.on <= 0) k.vimana = null;
  }
  // Langit merah (rift) hanya di Fase 3; Fase 1 malam bulan purnama, Fase 2 tengah malam (lihat world.ts)
  k.rift += ((k.phase3 ? 1 : 0) - k.rift) * (1 - Math.exp(-1.1 * dt));
  if (k.exhaust > 0) k.exhaust = max0(k.exhaust - dt);
  // Sinematik Fase 3 berjalan: Gilgamesh kebal & tidak menyerang
  if (kingCineUpdate(g, e, k, dt)) return;

  // Portal membuka/menutup; saat rentetan terpusat semuanya memutar mengunci target
  const aimK = 1 - Math.exp(-8 * dt);
  for (const pt of k.portals) {
    pt.open += (k.open - pt.open) * (1 - Math.exp(-6 * dt));
    if (k.mode === 2) {
      const dx = k.fx - pt.x,
        dy = -pt.y,
        dz = k.fz - pt.z,
        l = Math.hypot(dx, dy, dz) || 1;
      pt.ax += (dx / l - pt.ax) * aimK;
      pt.ay += (dy / l - pt.ay) * aimK;
      pt.az += (dz / l - pt.az) * aimK;
    }
  }
  if (k.open === 0 && k.portals.length && k.portals.every((pt) => pt.open < 0.02)) k.portals = [];
  updateKingSkill(g, e, k, dt);
  updateKingSniper(g, e, k, dt);

  // Pola 1: hujan Gate of Babylon acak ke seluruh arena
  if (k.mode === 1) {
    k.t += dt;
    if (k.t > 0.6 && k.t < k.dur && k.portals.length) {
      k.acc += dt;
      const c = KING.gate;
      while (k.acc >= c.rate) {
        k.acc -= c.rate;
        const pt = k.portals[Math.floor(rnd() * k.portals.length)]!;
        let tx: number, tz: number;
        if (rnd() < c.nearPlayer) [tx, tz] = kingLead(g, k, pt, c.speed, 1.4);
        else {
          const a = rnd() * TAU,
            r = Math.sqrt(rnd()) * 30;
          tx = Math.cos(a) * r;
          tz = Math.sin(a) * r;
        }
        kingFire(k, pt, tx, tz, false);
        pt.ax = tx - pt.x;
        pt.ay = -pt.y;
        pt.az = tz - pt.z;
        const l = Math.hypot(pt.ax, pt.ay, pt.az) || 1;
        pt.ax /= l;
        pt.ay /= l;
        pt.az /= l;
      }
      if (rnd() < dt * 3) sfx(g, "gil_shot");
    }
    if (k.t >= k.dur + 0.4) {
      k.mode = 0;
      k.open = 0;
    }
  }

  // Pola 2: lingkaran peringatan → rantai Enkidu → semua portal mengunci & menembak terpusat
  const en = k.enkidu;
  if (en) {
    en.t += dt;
    const c = KING.enkidu;
    if (!en.resolved && en.t >= c.warn) {
      en.resolved = true;
      const inside = Math.hypot(p.x - en.x, p.z - en.z) <= c.r && p.dashT <= 0;
      en.caught = inside;
      if (inside) {
        en.bind = c.bind;
        en.x = p.x;
        en.z = p.z;
        kingWarn(k, KING.text.bound, c.bind);
        sfx(g, "king_chain");
        g.shake = Math.max(g.shake, 0.6);
      } else {
        g.banner = { text: "JERAT ENKIDU DIHINDARI!", t: 1.2 };
        k.warnT = 0;
        sfx(g, "chain");
      }
      k.mode = 2;
      k.t = 0;
      k.fired = 0;
      k.fx = en.x;
      k.fz = en.z;
      k.focusShare = inside ? c.total / c.volley : 0;
      sfx(g, "king_portal");
    }
    if (en.bind > 0) {
      en.bind = max0(en.bind - dt);
      p.x = en.x;
      p.z = en.z;
      p.dashT = 0;
    }
    if (en.resolved && en.bind <= 0 && en.t > c.warn + 0.4 && k.mode !== 2) k.enkidu = null;
  }
  if (k.mode === 2) {
    k.t += dt;
    const c = KING.enkidu,
      win = 1.6;
    const want = Math.min(c.volley, Math.floor(c.volley * Math.max(0, (k.t - 0.25) / win)));
    while (k.fired < want && k.portals.length) {
      const pt = k.portals[k.fired % k.portals.length]!;
      kingFire(k, pt, k.fx + (rnd() - 0.5) * 0.6, k.fz + (rnd() - 0.5) * 0.6, true);
      k.fired++;
    }
    if (k.t > win + 1.1) {
      k.mode = 0;
      k.open = 0;
      k.focusShare = 0;
      if (k.enkidu && k.enkidu.bind <= 0) k.enkidu = null;
    }
  }

  // Senjata terbang → menancap
  const hitR2 = KING.gate.hitR * KING.gate.hitR;
  let landed = 0;
  for (const b of k.blades) {
    if (b.stuck > 0) {
      b.stuck -= dt;
      continue;
    }
    b.t += dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    // Senjata yang melintas menembus tubuh pemain langsung mengenai (lebih akurat, tidak hanya di titik jatuh)
    if (
      !b.hit &&
      !b.focus &&
      (b.big ?? 1) <= 2 &&
      b.y < p.y + KING.aim.bodyH &&
      b.y > p.y - 0.3 &&
      p.iframe <= 0 &&
      d2(p.x, p.z, b.x, b.z) <= KING.aim.bodyR * KING.aim.bodyR
    ) {
      b.hit = true;
      hurt(g, g.maxHp * (b.dmg ?? KING.gate.dmg), false);
    }
    if (b.t < b.life) continue;
    b.x = b.tx;
    b.z = b.tz;
    b.y = 0.15;
    b.stuck = 0.7;
    landed++;
    if (b.focus) {
      if (k.focusShare > 0) kingHurt(g, k.focusShare);
    } else if ((b.big ?? 1) > 2) {
      b.stuck = 1.4;
      kingBigImpact(
        g,
        b.tx,
        b.tz,
        b.r ?? KING.gate.hitR,
        b.dmg ?? KING.gate.dmg,
        b.big! > 4 ? 2.4 : 1.6,
      );
    } else if (!b.hit && d2(p.x, p.z, b.tx, b.tz) <= (b.r ? b.r * b.r : hitR2)) {
      hurt(g, g.maxHp * (b.dmg ?? KING.gate.dmg), false);
    }
  }
  if (landed > 0) {
    if (rnd() < 0.35) sfx(g, "gil_hit");
    if (rnd() < 0.25) {
      const b = k.blades[k.blades.length - 1];
      if (b) puff(g, 1, b.tx, 0.3, b.tz, 4, 4);
    }
  }
  if (k.blades.some((b) => b.stuck < 0)) k.blades = k.blades.filter((b) => b.stuck >= 0);

  // Pola 3 (fase 2): Enuma Elish — hanya zona suci yang aman (cek X,Z saja, juga saat terbang)
  const n = k.enuma;
  if (n) {
    n.t += dt;
    e.x = n.x;
    e.z = n.z;
    if (!n.done && n.t >= KING.enuma.charge) {
      n.done = true;
      const safe = Math.hypot(p.x - n.sx, p.z - n.sz) <= KING.enuma.safeR;
      if (!safe && g.phase === "playing") {
        // Nuke: 9999 damage langsung ke pemain di luar zona suci (praktis mati seketika, tembus iframe/dash)
        g.hp = Math.max(0, g.hp - KING.enuma.flatDmg);
        p.hurtT = 0.4;
        if (g.hp <= 0) {
          g.hp = 0;
          g.phase = "dead";
          sfx(g, "over");
        }
      }
      addFx(g, FX.DOME, 0, 0, 0, 1.3, 30, 0, 4);
      addFx(g, FX.RING, 0, 0.1, 0, 1.4, 30, 0, 4);
      addFx(g, FX.RUPTURE, n.x, 0, n.z, 1.2, 10, e.yaw, 4);
      addFx(g, FX.DOME, n.sx, 0, n.sz, 1.2, KING.enuma.safeR, 0, 1);
      puff(g, 4, n.x, 2, n.z, 120, 18);
      g.shake = 1.3;
      g.banner = {
        text: safe ? "ZONA SUCI MELINDUNGIMU!" : `ENUMA ELISH — ${KING.enuma.flatDmg} DMG!`,
        t: 1.6,
      };
      sfx(g, "ea_boom");
      sfx(g, "king_laser");
      k.exhaust = KING.enuma.exhaust;
      kingWarn(k, KING.text.exhaust, KING.enuma.exhaust);
      e.wind = 0;
      e.atkCd = KING.enuma.exhaust + 0.8;
    }
    if (n.t >= KING.enuma.charge + 0.9) k.enuma = null;
  }
}

/** Each boss picks one of its own three attacks; every attack is telegraphed on the floor first. */
// MINI BOSS TIONGKOK (Ming 55, Sun Tzu 60, Lu Bu 65, Guan Yu 70) & WORLD BOSS QIN SHI HUANG (75)
type WarnFn = (
  shape: 0 | 1 | 2,
  x: number,
  z: number,
  r: number,
  dur: number,
  mul: number,
  ang?: number,
  v?: number,
  yaw?: number,
) => void;
/** Skill mini boss Tiongkok. Dipanggil dari miniBossAI setelah skill dipilih dari "kantong skill". */
// CYRUS THE GREAT (Lantai 100)
const cyrusBags = new WeakMap<Enemy, { bag: number[]; n: number }>();
/** Sinar Mata Persepolis yang sedang berputar: yaw dihitung per frame, hitbox = posisi visual yang sama persis. */
const cyrusEyes = new WeakMap<
  Enemy,
  { a0: number; dir: number; t: number; warn: number; dur: number; rays: BFx[]; hitCd: number }
>();
function updateCyrusEye(g: Game, e: Enemy, dt: number) {
  const s = cyrusEyes.get(e);
  if (!s) return;
  const k = CYRUS.eye,
    p = g.p;
  s.t += dt;
  s.hitCd = max0(s.hitCd - dt);
  if (s.t >= s.warn + s.dur || e.dead || bossLocked(g, e)) {
    cyrusEyes.delete(e);
    for (const r of s.rays) r.dur = Math.min(r.dur, r.t + 0.2);
    return;
  }
  const spin = s.t > s.warn ? (s.t - s.warn) * k.spin * s.dir : 0;
  s.rays.forEach((r, i) => {
    r.x = e.x;
    r.z = e.z;
    r.yaw = s.a0 + (i / k.beams) * TAU + spin;
  });
  if (s.t <= s.warn || s.hitCd > 0) return;
  const dx = p.x - e.x,
    dz = p.z - e.z,
    dd = Math.hypot(dx, dz);
  if (dd > k.len || dd < 0.6) return;
  for (const r of s.rays) {
    const ux = Math.sin(r.yaw),
      uz = Math.cos(r.yaw),
      along = dx * ux + dz * uz,
      side = Math.abs(dx * uz - dz * ux);
    if (along > 0 && side <= k.w * 0.5 + 0.35) {
      hurt(g, e.atk * k.dmg, false);
      s.hitCd = 0.5;
      puff(g, 1, p.x, 1, p.z, 10, 4);
      break;
    }
  }
}
/** Transisi fase Cyrus: kebal + serangan lama dibatalkan, ledakan matahari di tempat (dorong pemain) + banner fase. */
function cyrusPhaseShift(g: Game, e: Enemy) {
  const T = CYRUS.trans,
    st = cyrusBags.get(e) ?? { bag: [], n: 0 };
  st.bag = [];
  st.n = 0;
  cyrusBags.set(e, st);
  g.tele = g.tele.filter((t) => t.owner !== e.id);
  cyrusEyes.delete(e);
  lockBoss(g, e, T.dur + 0.4);
  e.mv = null;
  e.y = 0;
  e.vulnT = 0;
  e.wind = T.dur;
  e.atkCd = e.phase === 3 ? 0.2 : 0.8;
  e.attack = e.phase === 3 ? 5 : 2;
  g.banner = { text: e.phase === 3 ? CYRUS.text.phase3 : CYRUS.text.phase2, t: 3.2 };
  addFx(g, FX.SIGIL, e.x, 0.1, e.z, 1.2, 5, 0, 1);
  addFx(g, FX.DOME, e.x, 0, e.z, T.dur, 2.6, 0, 1);
  sfx(g, "tele");
  sfx(g, "persia_horn");
  sched(g, 1.2, () => {
    if (e.dead || g.phase !== "playing") return;
    addFx(g, FX.DOME, e.x, 0, e.z, 0.9, T.r, 0, 1);
    addFx(g, FX.RING, e.x, 0.1, e.z, 0.9, T.r * 1.6, 0, 1);
    addFx(g, FX.BEAM, e.x, 0, e.z, 0.9, 1.8, 0, 1);
    puff(g, 1, e.x, 2, e.z, 70, 13);
    puff(g, 7, e.x, 1, e.z, 50, 12);
    g.shake = 1.1;
    sfx(g, "boss");
    sfx(g, "holy_boom");
    const dx = g.p.x - e.x,
      dz = g.p.z - e.z,
      dd = Math.hypot(dx, dz);
    if (dd <= T.r && dd > 0.01) {
      const c = constrainTerrain(
        g.wave,
        g.p.x + (dx / dd) * T.push * 0.4,
        g.p.z + (dz / dd) * T.push * 0.4,
      );
      g.p.x = c.x;
      g.p.z = c.z;
    }
  });
}
function cyrusAI(g: Game, e: Enemy, d: number, dt: number, sm: number) {
  const p = g.p,
    C = CYRUS;
  updateCyrusEye(g, e, dt);
  if (g.bossNuke?.boss === e.boss) {
    e.wind = Math.max(e.wind, 0.2);
    return;
  }
  if (updateBossMove(g, e, dt)) return;
  if (guardTick(g, e, dt)) return;
  const rage = nukeRage.get(e) ?? 0;
  const ph = Math.max(1, Math.min(3, e.phase)),
    pace = C.pace[ph - 1]! * (1 + rage * C.rage.pace);
  if (e.wind > 0) {
    e.wind -= dt * sm * (e.vulnT > 0 ? 1 : pace);
    return;
  }
  if (e.vulnT <= 0 && guardPressure(g, e, d, dt)) return;
  e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
  if (d > 5) {
    e.x += Math.sin(e.yaw) * e.speed * pace * sm * dt;
    e.z += Math.cos(e.yaw) * e.speed * pace * sm * dt;
    e.anim += dt * sm * pace;
  }
  e.atkCd -= dt * sm * pace;
  if (e.atkCd > 0) return;
  if (e.vulnT <= 0 && guardTryStance(g, e, d)) {
    e.atkCd = 0.5;
    return;
  }
  const st = cyrusBags.get(e) ?? { bag: [], n: 0 };
  cyrusBags.set(e, st);
  // 12 jurus + nuke (Qin 9 + nuke). Fase 1: 0,1,2,8,9 · Fase 2: 3,4,5,10,11,8 · Fase 3: Dekret (6) tiap 4 jurus + 7,12,4,10,11,3
  let pat: number;
  if (ph === 3 && st.n % 4 === 0) pat = 6;
  else {
    if (!st.bag.length) {
      st.bag = ph === 1 ? [0, 1, 2, 8, 9] : ph === 2 ? [3, 4, 5, 10, 11, 8] : [7, 12, 4, 10, 11, 3];
      for (let i = st.bag.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [st.bag[i], st.bag[j]] = [st.bag[j]!, st.bag[i]!];
      }
      if (st.bag[st.bag.length - 1] === e.attack) st.bag.reverse();
    }
    pat = st.bag.pop()!;
  }
  st.n++;
  e.attack = pat;
  if (pat === 6) {
    beginWorldNuke(g, e);
    g.banner = { text: C.text.eclipse, t: WORLD_NUKES[3]!.dur };
    return;
  }
  const W = (
    shape: 0 | 1 | 2,
    x: number,
    z: number,
    r: number,
    dur: number,
    mul: number,
    ang = 0,
    v = 0,
    yaw = e.yaw,
  ) => warnAt(g, e, shape, x, z, r, dur, mul, 1, ang, v, yaw);
  // alive(): serangan susulan batal bila Cyrus mati / sedang transisi fase (tidak ada damage "nyasar" saat ganti bar HP)
  const alive = () => !e.dead && g.phase === "playing" && !bossLocked(g, e);
  const face = () => {
    e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
    return { ux: Math.sin(e.yaw), uz: Math.cos(e.yaw) };
  };
  /** Jalur kena TEPAT saat objek melintas: lingkaran merah berurutan dari (x0,z0) ke (x1,z1). */
  const lane = (
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    w: number,
    t0: number,
    run: number,
    mul: number,
    hidden = false,
  ) => {
    const L = Math.hypot(x1 - x0, z1 - z0),
      n = Math.max(2, Math.round(L / (w * 1.3)));
    for (let j = 0; j <= n; j++) {
      const f = j / n;
      W(
        0,
        x0 + (x1 - x0) * f,
        z0 + (z1 - z0) * f,
        w,
        t0 + run * f,
        mul,
        0,
        hidden ? TELE_HIDDEN : TELE_SILENT,
      );
    }
  };
  const AR = 30;
  let wind = 2;
  if (pat === 0) {
    // SOLAR AKINAKES COMBO: 3 tebasan, tiap tebasan melepas cakram matahari bergulir — damage mengikuti posisi cakram.
    const k = C.combo;
    for (let i = 0; i < k.slashes; i++)
      sched(g, i * k.gap, () => {
        if (!alive()) return;
        const { ux, uz } = face();
        const sx = e.x + ux,
          sz = e.z + uz,
          ex = e.x + ux * k.len,
          ez = e.z + uz * k.len;
        lane(sx, sz, ex, ez, k.w * 0.8, 0.45, 0.8, k.dmg);
        bfx(g, BFX.AKINAKES, e.x, 0, e.z, 1.0, {
          d: 0.42,
          r: 3.2,
          yaw: e.yaw + (i % 2 ? -1.1 : 1.1),
          y2: i % 2 ? -1 : 1,
          c: 7,
        });
        bfx(g, BFX.SUNDISC, sx, 0, sz, 1.25, { x2: ex, z2: ez, d: 0.45, r: k.w * 0.75, c: 7 });
        sched(g, 0.45, () => {
          if (alive()) sfx(g, "obs_slash");
        });
      });
    wind = 0.6 + k.slashes * k.gap;
  } else if (pat === 1) {
    // IMMORTAL PHALANX: 4 tombak Pasukan Abadi dilempar lurus — damage mengikuti tombak, lalu hujan panah.
    const k = C.phalanx;
    g.banner = { text: C.text.phalanx, t: 1.8 };
    const base = Math.atan2(p.x - e.x, p.z - e.z),
      sx = -Math.cos(base),
      sz = Math.sin(base);
    for (let i = 0; i < k.soldiers; i++) {
      const off = (i - (k.soldiers - 1) / 2) * 3.4,
        ox = e.x + sx * off,
        oz = e.z + sz * off;
      const tx = ox + Math.sin(base) * k.len,
        tz = oz + Math.cos(base) * k.len;
      puff(g, 7, ox, 1, oz, 12, 5);
      lane(ox, oz, tx, tz, 1.6, k.march - 0.4, 0.4, k.dmg);
      bfx(g, BFX.SUNSPEAR, ox, 1.4, oz, k.march + 0.4, {
        x2: tx,
        z2: tz,
        d: k.march,
        r: 1.3,
        c: 7,
      });
    }
    for (let i = 0; i < k.arrows; i++)
      sched(g, k.march * 0.5 + i * 0.1, () => {
        if (!alive()) return;
        const a = rnd() * TAU,
          r = i === 0 ? 0 : 2 + rnd() * 5,
          x = p.x + Math.cos(a) * r,
          z = p.z + Math.sin(a) * r;
        W(0, x, z, 2.2, 0.85, k.arrowDmg, 0, 0);
        bfx(g, BFX.ARROW, x + 2, 14, z - 2, 1.3, { x2: x, z2: z, d: 0.85, r: 1.2, c: 1 });
      });
    wind = k.march + 0.9;
  } else if (pat === 2) {
    // SANDSTORM BLINK + SAGARIS CLEAVE: lenyap dalam pasir, muncul di samping pemain, kapak spektral DIAYUN dari atas kepala.
    const k = C.blink,
      reach = 3.2;
    puff(g, 7, e.x, 1.2, e.z, 40, 10);
    const a = rnd() * TAU,
      end = constrainTerrain(g.wave, p.x + Math.cos(a) * reach, p.z + Math.sin(a) * reach);
    const yaw = Math.atan2(p.x - end.x, p.z - end.z),
      hit = constrainTerrain(g.wave, end.x + Math.sin(yaw) * reach, end.z + Math.cos(yaw) * reach);
    W(0, hit.x, hit.z, k.r, k.warn + 0.35, k.dmg, 0, TELE_SILENT);
    sched(g, 0.35, () => {
      if (!alive()) return;
      e.x = end.x;
      e.z = end.z;
      e.yaw = yaw;
      puff(g, 7, e.x, 1.2, e.z, 40, 10);
      sfx(g, "dash");
    });
    bfx(g, BFX.SAGARIS, hit.x, 0, hit.z, k.warn + 1.4, {
      d: k.warn + 0.35,
      r: k.r * 0.75,
      yaw,
      y2: reach,
      c: 7,
    });
    sched(g, k.warn + 0.35, () => {
      if (alive()) {
        addFx(g, FX.QUAKE, hit.x, 0.05, hit.z, 1, k.r * 1.6, 0, 7);
        addFx(g, FX.RING, hit.x, 0.1, hit.z, 0.6, k.r * 1.3, 0, 7);
        puff(g, 7, hit.x, 0.6, hit.z, 30, 9);
        g.shake = Math.max(g.shake, 0.9);
        sfx(g, "boom");
      }
    });
    wind = 1.6;
  } else if (pat === 3) {
    // EYE OF PERSEPOLIS: 6 sinar matahari dari tubuh Cyrus berputar MULUS — hitbox = sinar yang terlihat (dicek tiap frame).
    const k = C.eye,
      warn = 0.9;
    g.banner = { text: C.text.eye, t: 2 };
    addFx(g, FX.SIGIL, e.x, 0.1, e.z, k.dur + warn, 4, 0, 1);
    const a0 = rnd() * TAU,
      rays: BFx[] = [];
    for (let i = 0; i < k.beams; i++)
      rays.push(
        bfx(g, BFX.SUNRAY, e.x, 0, e.z, warn + k.dur + 0.3, {
          d: warn,
          r: k.len,
          yaw: a0 + (i / k.beams) * TAU,
          y2: k.w,
          c: 7,
        }),
      );
    cyrusEyes.set(e, { a0, dir: rnd() < 0.5 ? 1 : -1, t: 0, warn, dur: k.dur, rays, hitCd: 0 });
    wind = warn + k.dur + 0.3;
  } else if (pat === 4) {
    // SCYTHED CHARIOT BLITZ: 3 kereta perang bersabit (2 kuda) melintasi arena — jalur kena tepat saat kereta lewat.
    const k = C.chariot;
    g.banner = { text: C.text.chariot, t: 1.8 };
    for (let i = 0; i < 3; i++)
      sched(g, i * 0.55, () => {
        if (!alive()) return;
        const a = rnd() * TAU,
          off = (rnd() - 0.5) * 4;
        const ux = Math.cos(a),
          uz = Math.sin(a),
          nx = -uz,
          nz = ux;
        const sx0 = p.x - ux * k.len * 0.5 + nx * off,
          sz0 = p.z - uz * k.len * 0.5 + nz * off;
        lane(sx0, sz0, sx0 + ux * k.len, sz0 + uz * k.len, k.w * 0.8, k.warn, k.run, k.dmg);
        bfx(g, BFX.CHARIOT, sx0, 0, sz0, k.warn + k.run, {
          x2: sx0 + ux * k.len,
          z2: sz0 + uz * k.len,
          d: k.warn,
          r: 1.35,
          c: 7,
        });
        sched(g, k.warn, () => {
          if (alive()) {
            sfx(g, "dash");
            sfx(g, "chariot_roll");
          }
        });
      });
    wind = 1.1 + k.warn + k.run;
  } else if (pat === 5) {
    // ROYAL ARROW BARRAGE: lingkaran merah dari pasukan pemanah kerajaan, 2 gelombang.
    const k = C.barrage;
    g.banner = { text: C.text.barrage, t: 1.8 };
    for (let w = 0; w < 2; w++)
      sched(g, w * 0.7, () => {
        if (!alive()) return;
        for (let i = 0; i < k.circles / 2; i++) {
          const a = rnd() * TAU,
            r = i === 0 ? 0 : 2 + rnd() * 9,
            x = p.x + Math.cos(a) * r,
            z = p.z + Math.sin(a) * r;
          W(0, x, z, k.r, 1.0, k.dmg, 0, 0);
          for (let j = 0; j < 2; j++)
            bfx(g, BFX.ARROW, x - 4 + rnd() * 2, 16, z - 4 + rnd() * 2, 1.4, {
              x2: x + (rnd() - 0.5) * 1.5,
              z2: z + (rnd() - 0.5) * 1.5,
              d: 1.0,
              r: 1.2,
              c: 1,
            });
        }
      });
    wind = 2.2;
  } else if (pat === 7) {
    // SHAHANSHAH — WRATH OF THE SUN (Fase 3): 10 tombak matahari menghujam + ledakan di tubuh Cyrus.
    for (let i = 0; i < 10; i++)
      sched(g, 0.3 + i * 0.12, () => {
        if (!alive()) return;
        const a = rnd() * TAU,
          r = i < 2 ? 0 : 2 + rnd() * 6,
          x = p.x + Math.cos(a) * r,
          z = p.z + Math.sin(a) * r;
        W(0, x, z, 2.6, 0.9, 0.9, 0, 4);
        bfx(g, BFX.SUNSPEAR, x + 3, 18, z + 3, 1.6, { x2: x, z2: z, d: 0.9, r: 1.5, c: 7 });
      });
    W(0, e.x, e.z, 7, 1.6, 1.1, 0, 0);
    sched(g, 1.6, () => {
      if (alive()) {
        addFx(g, FX.DOME, e.x, 0, e.z, 0.8, 7, 0, 1);
        addFx(g, FX.RING, e.x, 0.1, e.z, 0.9, 12, 0, 1);
        g.shake = 1;
      }
    });
    wind = 2.6;
  } else if (pat === 8) {
    // NAFAS API SUCI (ganti Lamassu Stampede). Cyrus mengangkat pedang, Api Suci Zoroaster menyembur
    // dari Altar ke 4 penjuru (2 gelombang berputar 45°), lalu 4 geyser api mengejar pemain satu per satu.
    const k = C.atar;
    g.banner = { text: C.text.atar, t: 2 };
    addFx(g, FX.SIGIL, e.x, 0.1, e.z, k.warn * 2 + k.gap + 0.6, 5, 0, 4);
    puff(g, 4, e.x, 2.2, e.z, 30, 8);
    sfx(g, "tele");
    const base = Math.atan2(p.x - e.x, p.z - e.z);
    for (let w = 0; w < k.waves; w++) {
      const t0 = w * k.gap;
      sched(g, t0, () => {
        if (!alive()) return;
        for (let i = 0; i < k.cones; i++) {
          const yaw = base + (i / k.cones) * TAU + w * (Math.PI / k.cones);
          warnAt(g, e, 1, e.x, e.z, k.len, k.warn, k.dmg, 4, k.ang, TELE_SILENT, yaw);
          bfx(
            g,
            BFX.FLAME,
            e.x + Math.sin(yaw) * 1.2,
            1.8,
            e.z + Math.cos(yaw) * 1.2,
            k.warn + 0.9,
            { d: k.warn, r: k.len, yaw, c: 4 },
          );
        }
        sched(g, k.warn, () => {
          if (alive()) {
            g.shake = Math.max(g.shake, 0.6);
            sfx(g, "obs_boom");
            puff(g, 4, e.x, 1.5, e.z, 40, 12);
          }
        });
      });
    }
    const tg = (k.waves - 1) * k.gap + k.warn + 0.3;
    for (let i = 0; i < k.geysers; i++)
      sched(g, tg + i * k.geyserGap, () => {
        if (!alive()) return;
        const x = g.p.x,
          z = g.p.z;
        warnAt(g, e, 0, x, z, k.geyserR, k.geyserWarn, k.geyserDmg, 4, 0, TELE_SILENT);
        bfx(g, BFX.GEYSER, x, 0, z, k.geyserWarn + 1.1, { d: k.geyserWarn, r: k.geyserR, c: 4 });
        sched(g, k.geyserWarn, () => {
          if (alive()) {
            addFx(g, FX.RING, x, 0.1, z, 0.5, k.geyserR * 1.3, 0, 4);
            puff(g, 4, x, 1, z, 24, 10);
            sfx(g, "boom");
          }
        });
      });
    wind = tg + k.geysers * k.geyserGap + 0.4;
  } else if (pat === 9) {
    // CYRUS CYLINDER DECREE: 3 Silinder Koresh raksasa menggelinding berjajar — cari CELAH di antara jalurnya.
    const k = C.cylinder;
    g.banner = { text: C.text.cylinder, t: 1.8 };
    const a = Math.atan2(p.x - e.x, p.z - e.z),
      ux = Math.sin(a),
      uz = Math.cos(a),
      nx = uz,
      nz = -ux;
    const gap = Math.floor(rnd() * 4);
    for (let i = 0, lanes = 0; i < 4; i++) {
      if (i === gap) continue;
      const off = (i - 1.5) * k.spacing,
        cx = e.x + nx * off - ux * 4,
        cz = e.z + nz * off - uz * 4;
      const ex = cx + ux * k.len,
        ez = cz + uz * k.len,
        t0 = k.warn + lanes++ * 0.15;
      lane(cx, cz, ex, ez, k.L * 0.5, t0, k.run, k.dmg);
      bfx(g, BFX.CYLINDER, cx, 0, cz, t0 + k.run, { x2: ex, z2: ez, d: t0, r: k.r, y2: k.L, c: 7 });
    }
    sched(g, k.warn, () => {
      if (alive()) {
        sfx(g, "obs_boom");
        g.shake = Math.max(g.shake, 0.6);
      }
    });
    wind = k.warn + 1.2;
  } else if (pat === 10) {
    // PERSEPOLIS COLLAPSE: 5 pilar Apadana muncul mengepung lalu ROBOH ke arah pemain — garis jatuh ditandai.
    const k = C.column;
    g.banner = { text: C.text.column, t: 1.8 };
    for (let i = 0; i < k.n; i++) {
      const a = (i / k.n) * TAU + rnd() * 0.5,
        bx0 = p.x + Math.cos(a) * k.h * 0.75,
        bz0 = p.z + Math.sin(a) * k.h * 0.75;
      const b0 = constrainTerrain(g.wave, bx0, bz0),
        yaw = Math.atan2(p.x - b0.x, p.z - b0.z),
        t0 = k.warn + i * 0.12;
      const ex = b0.x + Math.sin(yaw) * k.h,
        ez = b0.z + Math.cos(yaw) * k.h;
      lane(b0.x + Math.sin(yaw) * 1.5, b0.z + Math.cos(yaw) * 1.5, ex, ez, k.w, t0, 0.05, k.dmg);
      bfx(g, BFX.COLUMN, b0.x, 0, b0.z, t0 + 1.6, { d: t0, r: k.h, yaw, c: 7 });
      sched(g, t0, () => {
        if (alive()) {
          addFx(g, FX.QUAKE, (b0.x + ex) / 2, 0.05, (b0.z + ez) / 2, 0.8, 4, yaw, 7);
          g.shake = Math.max(g.shake, 0.7);
          sfx(g, "boom");
        }
      });
    }
    wind = k.warn + k.n * 0.12 + 0.8;
  } else if (pat === 11) {
    // DECREE OF THE FOUR CORNERS ("Raja Empat Penjuru Dunia"): 3 dari 4 juring arena terbakar API SUCI, 2 putaran —
    // juring aman pindah. Lari ke juring tanpa api!
    const k = C.corners;
    g.banner = { text: C.text.corners, t: 2.2 };
    const rot = rnd() * TAU;
    let safe = Math.floor(rnd() * 4);
    for (let w = 0; w < k.rounds; w++) {
      const t0 = w * k.gap,
        sf = safe;
      sched(g, t0, () => {
        if (!alive()) return;
        for (let q = 0; q < 4; q++) {
          if (q === sf) continue;
          const yaw = rot + q * (Math.PI / 2);
          W(1, 0, 0, AR, k.warn, k.dmg, Math.PI / 4, TELE_SILENT, yaw);
          bfx(g, BFX.FIREFIELD, 0, 0, 0, k.warn + k.burn, {
            d: k.warn,
            r: AR * 0.85,
            yaw,
            y2: Math.PI / 4,
            c: 4,
          });
        }
        sched(g, k.warn, () => {
          if (alive()) {
            g.shake = Math.max(g.shake, 0.7);
            sfx(g, "obs_boom");
          }
        });
      });
      safe = (safe + 1 + Math.floor(rnd() * 3)) % 4;
    }
    wind = (k.rounds - 1) * k.gap + k.warn + 0.6;
  } else {
    // SOLAR CHAKRAM STORM (Fase 3): 8 cakram matahari dilempar memancar lalu KEMBALI ke Cyrus (bumerang).
    const k = C.chakram;
    g.banner = { text: C.text.chakram, t: 1.8 };
    const a0 = Math.atan2(p.x - e.x, p.z - e.z) + Math.PI / k.n,
      cx = e.x,
      cz = e.z;
    for (let i = 0; i < k.n; i++) {
      const a = a0 + (i / k.n) * TAU,
        ex = cx + Math.sin(a) * k.len,
        ez = cz + Math.cos(a) * k.len,
        end = constrainTerrain(g.wave, ex, ez);
      W(1, cx, cz, Math.hypot(end.x - cx, end.z - cz), k.warn, 0, 0.05, TELE_SILENT, a);
      lane(cx, cz, end.x, end.z, 1.7, k.warn, k.run, k.dmg, true);
      lane(end.x, end.z, cx, cz, 1.7, k.warn + k.run + 0.25, k.run, k.dmg, true);
      bfx(g, BFX.SUNDISC, cx, 0, cz, k.warn + k.run + 0.1, {
        x2: end.x,
        z2: end.z,
        d: k.warn,
        r: 1.3,
        c: 7,
      });
      bfx(g, BFX.SUNDISC, end.x, 0, end.z, k.warn + k.run * 2 + 0.35, {
        x2: cx,
        z2: cz,
        d: k.warn + k.run + 0.25,
        r: 1.3,
        c: 7,
      });
    }
    sched(g, k.warn, () => {
      if (alive()) sfx(g, "obs_slash");
    });
    wind = k.warn + k.run * 2 + 0.5;
  }
  e.wind = wind;
  e.atkCd = ((ph === 1 ? 0.95 : ph === 2 ? 0.75 : 0.6) + rnd() * 0.45) * (1 - rage * C.rage.cd); // setara Qin
  sfx(g, "tele");
}

/** mini-boss Persia, masing-masing 3 skill dengan telegraph lantai yang jelas. */
function persiaMiniSkill(
  g: Game,
  e: Enemy,
  id: number,
  skill: number,
  W: WarnFn,
  alive: () => boolean,
) {
  const p = g.p,
    c = MINI_BOSSES[id]?.c ?? 7;
  const face = () => {
    e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
    return { ux: Math.sin(e.yaw), uz: Math.cos(e.yaw) };
  };
  const rage = e.hp < e.maxHp * 0.5 ? 1 : 0;
  let wind = 2;
  if (id === 4) {
    // ARTEMISIA I: laksamana armada — pedang kopis air & astrolabe bintang
    if (skill === 0) {
      // Tidal Wave Slash: 2 (3) tebasan kopis memunculkan gelombang air lurus yang melaju jauh.
      for (let i = 0; i < 2 + rage; i++)
        sched(g, i * 0.6, () => {
          if (!alive()) return;
          const { ux, uz } = face();
          W(1, e.x, e.z, 20, 0.55, 0.85, 0.14);
          bfx(g, BFX.WAVE, e.x + ux, 0, e.z + uz, 1.25, {
            x2: e.x + ux * 20,
            z2: e.z + uz * 20,
            d: 0.55,
            r: 3.2,
            y2: 3.4,
            c: 0,
          });
          sched(g, 0.55, () => {
            if (alive()) {
              addFx(g, FX.SLASH, e.x, 1.3, e.z, 0.4, 5, e.yaw, 0, i % 2);
              sfx(g, "obs_slash");
            }
          });
        });
      wind = 1.0 + (2 + rage) * 0.6;
    } else if (skill === 1) {
      // Astrolabe Starfall: astrolabe diangkat, 7 (9) bintang biru jatuh di posisi pemain & sekelilingnya.
      const n = 7 + rage * 2;
      for (let i = 0; i < n; i++)
        sched(g, 0.3 + i * 0.16, () => {
          if (!alive()) return;
          const r = i === 0 ? 0 : 2.5 + rnd() * 4,
            a = rnd() * TAU,
            x = p.x + Math.cos(a) * r,
            z = p.z + Math.sin(a) * r;
          W(0, x, z, 2.4, 0.9, 0.8, 0, 0);
          bfx(g, BFX.METEOR, x, 0, z, 1.3, { d: 0.9, r: 1.1, c: 8 });
        });
      wind = 0.5 + n * 0.16 + 0.6;
    } else {
      // Corsair Counter-Dash: menghilang dalam semburan air lalu melesat 2x menembus pemain dari sisi berlawanan.
      for (let i = 0; i < 2; i++)
        sched(g, i * 0.75, () => {
          if (!alive()) return;
          const { ux, uz } = face(),
            side = i ? -1 : 1;
          const sx = p.x - ux * 7 + uz * side * 4,
            sz = p.z - uz * 7 - ux * side * 4;
          puff(g, 0, e.x, 1, e.z, 18, 7);
          e.x = constrainTerrain(g.wave, sx, sz).x;
          e.z = constrainTerrain(g.wave, sx, sz).z;
          const tx = p.x + (p.x - e.x) * 0.6,
            tz = p.z + (p.z - e.z) * 0.6;
          const end = chargeLane(g, e, tx, tz, Math.hypot(tx - e.x, tz - e.z), 0.5, 0.25, c, 0.95);
          sched(g, 0.5, () => {
            if (alive()) {
              bossMove(g, e, 0.25, end.x, end.z, 0, 0.02);
              addFx(g, FX.THRUST, e.x, 1.3, e.z, 0.35, 10, e.yaw, 0, 3);
              sfx(g, "dash");
            }
          });
        });
      e.wind = 2.1;
      e.atkCd = 1.0 + rnd() * 0.6;
      return;
    }
  } else if (id === 5) {
    // MARDONIUS: jenderal tertinggi — perisai matahari & kapak Sagaris
    if (skill === 0) {
      // Sunburst Shield Bash: dorongan perisai kerucut lebar + kilatan matahari di depan.
      const { ux, uz } = face();
      W(1, e.x, e.z, 8.5, 0.8, 1.1, 0.6);
      bfx(g, BFX.RAY, e.x, 0, e.z, 1.4, { d: 0.8, r: 8.5, yaw: e.yaw, c: 1 });
      sched(g, 0.8, () => {
        if (alive()) {
          bossMove(g, e, 0.22, e.x + ux * 3, e.z + uz * 3, 0, 0.02);
          addFx(g, FX.QUAKE, e.x + ux * 3, 0.2, e.z + uz * 3, 0.5, 6, 0, 1);
          g.shake = Math.max(g.shake, 0.6);
        }
      });
      wind = 1.8;
    } else if (skill === 1) {
      // Sagaris Earth-Splitter: lompat lalu hantam kapak — retakan lava lurus 3 jalur ke depan.
      const { ux, uz } = face();
      const lx = p.x - ux * 2.2,
        lz = p.z - uz * 2.2;
      bossMove(g, e, 0.7, lx, lz, 4.5);
      W(0, lx + ux * 2.2, lz + uz * 2.2, 4, 0.75, 1.3, 0, 6);
      for (const sp of [-0.35, 0, 0.35])
        for (let k = 1; k <= 5; k++) {
          const a = e.yaw + sp,
            x = lx + Math.sin(a) * (2.2 + k * 2.6),
            z = lz + Math.cos(a) * (2.2 + k * 2.6);
          W(0, x, z, 1.8, 0.85 + k * 0.08, 0.9, 0, 6);
          bfx(g, BFX.GEYSER, x, 0, z, 1.6 + k * 0.08, { d: 0.85 + k * 0.08, r: 1.6, c: 4 });
        }
      wind = 2.4;
    } else {
      // Phalanx Bastion: menancapkan perisai — kubah perisai emas + 8 tombak dari prajurit bayangan menghujam berputar.
      W(0, e.x, e.z, 5.5, 1.3, 1.0, 0, 0);
      addFx(g, FX.SIGIL, e.x, 0.1, e.z, 1.3, 5.5, 0, 1);
      for (let i = 0; i < 8; i++)
        sched(g, 0.4 + i * 0.12, () => {
          if (!alive()) return;
          const a = (i / 8) * TAU + rnd() * 0.3,
            r = 5 + rnd() * 4,
            x = p.x + Math.cos(a) * (i % 2 ? 0 : 3),
            z = p.z + Math.sin(a) * (i % 2 ? 0 : 3);
          W(0, x, z, 2.2, 0.8, 0.85, 0, 0);
          bfx(g, BFX.SPEAR, e.x + Math.cos(a) * r, 9, e.z + Math.sin(a) * r, 1.4, {
            x2: x,
            z2: z,
            d: 0.8,
            r: 1,
            c: 1,
          });
        });
      wind = 2.6;
    }
  } else if (id === 6) {
    // HYDARNES: komandan Pasukan Abadi — tombak emas, klon abadi & busur
    if (skill === 0) {
      // Thousand Spear Thrust: 5 (6) tusukan cepat beruntun, tiap tusukan membidik ulang.
      for (let i = 0; i < 5 + rage; i++)
        sched(g, i * 0.34, () => {
          if (!alive()) return;
          face();
          W(1, e.x, e.z, 13, 0.36, 0.6, 0.09);
          sched(g, 0.36, () => {
            if (alive()) {
              addFx(g, FX.THRUST, e.x, 1.4, e.z, 0.3, 13, e.yaw, 1, 3);
              sfx(g, "dash");
            }
          });
        });
      wind = 0.6 + (5 + rage) * 0.34;
    } else if (skill === 1) {
      // Phantom Immortal Clones: 4 klon Pasukan Abadi muncul mengepung lalu menusuk serentak ke tengah.
      const x = p.x,
        z = p.z,
        n = 4 + rage;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + rnd() * 0.4,
          sx = x + Math.cos(a) * 9,
          sz = z + Math.sin(a) * 9,
          yaw = Math.atan2(x - sx, z - sz);
        puff(g, 7, sx, 1, sz, 14, 5);
        W(1, sx, sz, 14, 1.2, 0.85, 0.1, 0, yaw);
        bfx(g, BFX.SPEAR, sx, 1.4, sz, 1.6, {
          x2: sx + Math.sin(yaw) * 14,
          z2: sz + Math.cos(yaw) * 14,
          d: 1.2,
          r: 1.1,
          c: 7,
        });
      }
      wind = 2.3;
    } else {
      // Sky-Piercing Volley: panah ditembakkan ke langit lalu menghujam dalam 3 gelombang lingkaran.
      for (let w = 0; w < 3; w++)
        sched(g, w * 0.55, () => {
          if (!alive()) return;
          for (let i = 0; i < 5; i++) {
            const a = rnd() * TAU,
              r = i === 0 ? 0 : 2 + rnd() * 5,
              x = p.x + Math.cos(a) * r,
              z = p.z + Math.sin(a) * r;
            W(0, x, z, 2.2, 0.85, 0.75, 0, 0);
            for (let k = 0; k < 3; k++)
              bfx(g, BFX.ARROW, x + (rnd() - 0.5) * 3, 14, z + (rnd() - 0.5) * 3, 1.3, {
                x2: x + (rnd() - 0.5) * 1.2,
                z2: z + (rnd() - 0.5) * 1.2,
                d: 0.85,
                r: 1,
                c: 7,
              });
          }
        });
      wind = 2.4;
    }
  } else {
    // DATIS: penakluk Aegea — pedang ganda akinakes, bayangan fatamorgana
    if (skill === 0) {
      // Twin Akinakes Cross-Slash: dua tebasan silang berbentuk X di depan, lalu ledakan di titik silang.
      const { ux, uz } = face();
      for (const s of [-1, 1]) W(1, e.x, e.z, 10, 0.6, 0.9, 0.12, 0, e.yaw + s * 0.32);
      W(0, e.x + ux * 5, e.z + uz * 5, 3.2, 0.9, 1.1, 0, 0);
      sched(g, 0.6, () => {
        if (alive()) {
          addFx(g, FX.SLASH, e.x, 1.3, e.z, 0.4, 6, e.yaw + 0.32, 4, 0);
          addFx(g, FX.SLASH, e.x, 1.3, e.z, 0.4, 6, e.yaw - 0.32, 4, 1);
          sfx(g, "obs_slash");
        }
      });
      wind = 1.6;
    } else if (skill === 1) {
      // Mirage Blade Dance: 4 (5) roda pedang berputar mengejar pemain di posisi berbeda.
      const n = 4 + rage;
      for (let i = 0; i < n; i++)
        sched(g, i * 0.35, () => {
          if (!alive()) return;
          const x = p.x + (rnd() - 0.5) * 2,
            z = p.z + (rnd() - 0.5) * 2;
          W(0, x, z, 3, 0.75, 0.8, 0, 0);
          bfx(g, BFX.WHEEL, x, 0, z, 1.3, { d: 0.75, r: 3, c: 7 });
        });
      wind = 0.6 + n * 0.35;
    } else {
      // Aegean Ambush: menghilang ke pasir lalu muncul di BELAKANG pemain dengan tebasan melingkar.
      puff(g, 7, e.x, 1, e.z, 22, 8);
      const { ux, uz } = face();
      const bx = p.x + ux * 2.4,
        bz = p.z + uz * 2.4,
        end = constrainTerrain(g.wave, bx, bz);
      sched(g, 0.45, () => {
        if (alive()) {
          e.x = end.x;
          e.z = end.z;
          face();
          puff(g, 7, e.x, 1, e.z, 22, 8);
        }
      });
      W(0, end.x, end.z, 4.6, 1.05, 1.2, 0, 0);
      sched(g, 1.05, () => {
        if (alive()) {
          addFx(g, FX.SLASH, e.x, 1.2, e.z, 0.45, 4.6, e.yaw, 4, 0);
          addFx(g, FX.SLASH, e.x, 1.2, e.z, 0.45, 4.6, e.yaw + Math.PI, 4, 1);
          sfx(g, "obs_slash");
        }
      });
      wind = 1.9;
    }
  }
  e.wind = wind;
  e.atkCd = (id === 5 ? 1.5 : 1.2) + rnd() * 0.9;
  sfx(g, "tele");
}

function chinaMiniSkill(
  g: Game,
  e: Enemy,
  id: number,
  skill: number,
  W: WarnFn,
  alive: () => boolean,
) {
  const p = g.p,
    c = MINI_BOSSES[id]?.c ?? 4;
  const face = () => {
    e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
    return { ux: Math.sin(e.yaw), uz: Math.cos(e.yaw) };
  };
  let wind = 2;
  if (id === 12) {
    // MING: 7 pedang terbang (dirender oleh rig) menjadi senjata utamanya
    if (skill === 0) {
      // Tujuh Pedang Bintang Biduk: 7 pedang ditembakkan beruntun, tiap pedang membidik posisi TERBARU pemain.
      for (let i = 0; i < 7; i++)
        sched(g, 0.25 + i * 0.17, () => {
          if (!alive()) return;
          const a = Math.atan2(p.x - e.x, p.z - e.z) + (i - 3) * 0.035;
          W(1, e.x, e.z, 17, 0.42, 0.55, 0.065, 0, a);
          bfx(g, BFX.FLYSWORD, e.x + Math.sin(a) * 0.8, 1.9, e.z + Math.cos(a) * 0.8, 0.9, {
            x2: e.x + Math.sin(a) * 17,
            z2: e.z + Math.cos(a) * 17,
            d: 0.42,
            r: 1,
            c: 0,
          });
          sfx(g, "obs_slash");
        });
      wind = 1.9;
    } else if (skill === 1) {
      // Tarian Bayangan Walet: 3 kali melesat menembus pemain (kiri-kanan-tengah), tiap tiba menebas kipas.
      for (let i = 0; i < 3; i++)
        sched(g, i * 0.55, () => {
          if (!alive()) return;
          const { ux, uz } = face(),
            side = (i === 1 ? -1 : 1) * (i === 2 ? 0 : 1.6);
          const tx = p.x + ux * 3.5 + uz * side,
            tz = p.z + uz * 3.5 - ux * side;
          puff(g, 0, e.x, 1, e.z, 14, 6);
          bossMove(g, e, 0.24, tx, tz, 0.3, 0.02);
          W(1, tx, tz, 5.2, 0.28, 0.75, 1.0, 0, Math.atan2(p.x - tx, p.z - tz));
          sched(g, 0.24, () => {
            if (alive()) addFx(g, FX.SLASH, e.x, 1.3, e.z, 0.4, 4.2, e.yaw, 0, i % 2);
          });
          sfx(g, "dash");
        });
      e.wind = 2.1;
      e.atkCd = 0.8 + rnd() * 0.6;
      return;
    } else if (skill === 2) {
      // Hujan Pedang Langit: pedang raksasa menghujam di pemain + 6 di sekelilingnya (pola bunga), lalu tengah lagi.
      const x = p.x,
        z = p.z;
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * TAU,
          r = i === 6 ? 0 : 4.2,
          sx = x + Math.cos(a) * r,
          sz = z + Math.sin(a) * r,
          dur = 1.0 + (i === 6 ? 0.7 : i * 0.08);
        W(0, sx, sz, 2.5, dur, 0.85, 0, 0);
        bfx(g, BFX.JIAN, sx, 0, sz, dur + 0.8, { d: dur, r: 2.5, yaw: a, c: 0 });
      }
      wind = 2.4;
    } else {
      // Penjara Tujuh Pedang: 7 pedang menancap melingkari pemain lalu meledak bersama — keluar dari lingkaran!
      const x = p.x,
        z = p.z;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        bfx(g, BFX.JIAN, x + Math.cos(a) * 6, 0, z + Math.sin(a) * 6, 2.6, {
          d: 0.6,
          r: 1.6,
          yaw: a,
          c: 0,
        });
      }
      W(0, x, z, 6, 1.8, 1.25, 0, 0);
      addFx(g, FX.SIGIL, x, 0.1, z, 1.8, 6, 0, 0);
      wind = 2.3;
    }
  } else if (id === 13) {
    // SUN TZU: TIDAK PERNAH menyerang sendiri — hanya memberi perintah, pasukan menyerang SERENTAK
    const dr = drills.get(g);
    const troops = () => g.enemies.filter((o) => !o.dead && o.kind !== 2 && o.zone === 2);
    if (skill === 0) {
      // Formasi Hujan Panah: pasukan berhenti, membidik serempak, DUA salvo panah (salvo ke-2 membidik posisi terbaru).
      if (dr) {
        dr.order = 1;
        sched(g, 2.6, () => {
          if (drills.get(g) === dr) dr.order = 0;
        });
      }
      g.banner = { text: 'Sun Tzu: "Pemanah — bidik... LEPAS!"', t: 1.6 };
      for (let v = 0; v < 2; v++)
        sched(g, v * 1.1, () => {
          if (!alive()) return;
          for (const o of troops()) {
            o.wind = 0.9;
            const self = o;
            sched(g, 0.25, () => {
              if (!self.dead) chinaArrow(g, self, o.kind === 5 ? 0.5 : 0.38, 0.8);
            });
          }
          sfx(g, "tele");
        });
      wind = 2.6;
    } else if (skill === 1) {
      // Serbuan Serentak: SELURUH pasukan menyerbu pemain bersamaan dari formasinya, lalu kembali berbaris.
      if (dr) {
        dr.order = 2;
        sched(g, 3.2, () => {
          if (drills.get(g) === dr) dr.order = 0;
        });
      }
      g.banner = { text: 'Sun Tzu: "Seluruh pasukan — SERBU BERSAMA!"', t: 1.6 };
      addFx(g, FX.RING, e.x, 0.1, e.z, 0.8, 6, 0, 1);
      wind = 3.0;
    } else if (skill === 2) {
      // Pengepungan Delapan Gerbang: pasukan mengepung pemain dalam lingkaran, lalu menebas SERENTAK dari segala arah.
      if (dr) {
        dr.order = 3;
        dr.cx = p.x;
        dr.cz = p.z;
        sched(g, 1.9, () => {
          if (drills.get(g) !== dr) return;
          W(2, dr.cx, dr.cz, 5.2, 0.7, 0, 0.35, 0);
          for (const o of troops()) {
            o.wind = 0.7;
            o.attack = 7;
          }
          g.banner = { text: 'Sun Tzu: "Tutup gerbang — TEBAS!"', t: 1.2 };
        });
        sched(g, 2.9, () => {
          if (drills.get(g) === dr) dr.order = 0;
        });
      }
      g.banner = { text: 'Sun Tzu: "Formasi Delapan Gerbang — KEPUNG!"', t: 1.6 };
      wind = 3.1;
    } else {
      // Genderang Perang: bala bantuan bila pasukan menipis + semangat pasukan (gerak & serangan lebih cepat).
      const n = troops().length;
      if (n < 10) {
        const w = waveSpec(g.wave);
        for (let i = 0; i < 5; i++)
          spawnEnemy(g, ([1, 0, 5, 1, 4] as const)[i]!, w.hpMul * 0.7, w.atkMul, {
            x: e.x + (i - 2) * 3,
            z: e.z - 3,
          });
        g.banner = { text: 'Sun Tzu: "Bala bantuan, MAJU!"', t: 1.5 };
      } else g.banner = { text: 'Sun Tzu: "Tabuh genderang — semangat pasukan!"', t: 1.5 };
      for (const o of troops()) {
        o.atkCd = Math.min(o.atkCd, 0.3);
        o.slowT = 0;
        o.speed = Math.min(o.speed * 1.08, 7);
      }
      addFx(g, FX.RING, e.x, 0.1, e.z, 1, 9, 0, 1);
      g.shake = Math.max(g.shake, 0.25);
      wind = 2.2;
    }
  } else if (id === 14) {
    // GUAN YU: berkuda Kelinci Merah, golok Naga Hijau Bulan Sabit
    if (skill === 0) {
      // Serbuan Kelinci Merah: dua serbuan berkuda menembus posisi pemain.
      for (let i = 0; i < 2; i++)
        sched(g, i * 1.3, () => {
          if (!alive()) return;
          face();
          const end = chargeLane(g, e, p.x, p.z, 22, 0.75, 0.45, 4, 1.1, 2);
          sched(g, 0.75, () => {
            if (alive()) {
              bossMove(g, e, 0.45, end.x, end.z, 0, 0.03);
              addFx(g, FX.SLASH, e.x, 1.6, e.z, 0.4, 5, e.yaw, 4, i % 2);
            }
          });
          sfx(g, "wing");
        });
      e.wind = 2.8;
      e.atkCd = 1.0 + rnd() * 0.6;
      return;
    } else if (skill === 1) {
      // Lompatan Naga Hijau ke Langit: kuda melompat tinggi ke langit lalu menerjang turun ke pemain + gelombang kejut.
      const tx = p.x,
        tz = p.z;
      W(0, tx, tz, 5.2, 1.5, 1.35, 0, 0);
      W(2, tx, tz, 12, 2.1, 0.8, 0.45, 0);
      bossMove(g, e, 1.5, tx, tz, 14);
      sfx(g, "wing");
      sched(g, 1.5, () => {
        if (!alive()) return;
        addFx(g, FX.QUAKE, tx, 0.05, tz, 1.2, 9, e.yaw, 5);
        addFx(g, FX.RING, tx, 0.1, tz, 0.8, 12, 0, 5);
        addFx(g, FX.SLASH, tx, 1.6, tz, 0.45, 6, e.yaw, 5, 0);
        g.shake = Math.max(g.shake, 1);
      });
      e.wind = 2.6;
      e.atkCd = 1.0 + rnd() * 0.6;
      return;
    } else if (skill === 2) {
      // Sapuan Bulan Sabit Naga Hijau: sapuan golok setengah lingkaran yang sangat lebar, dua kali.
      W(1, e.x, e.z, 8.5, 0.8, 1.1, 1.5);
      sched(g, 0.8, () => {
        if (alive()) {
          addFx(g, FX.SLASH, e.x, 1.8, e.z, 0.45, 8.5, e.yaw, 4, 0);
          g.shake = Math.max(g.shake, 0.4);
        }
      });
      sched(g, 1.0, () => {
        if (!alive()) return;
        face();
        W(1, e.x, e.z, 8.5, 0.6, 1.1, 1.5);
      });
      sched(g, 1.6, () => {
        if (alive()) addFx(g, FX.SLASH, e.x, 1.8, e.z, 0.45, 8.5, e.yaw, 4, 1);
      });
      wind = 2.3;
    } else {
      // Tebasan Lima Gerbang: menunggang mengitari pemain, menebas dari lima arah berturut-turut.
      for (let i = 0; i < 5; i++)
        sched(g, i * 0.62, () => {
          if (!alive()) return;
          const a = Math.atan2(e.x - p.x, e.z - p.z) + 1.25,
            tx = p.x + Math.sin(a) * 4.5,
            tz = p.z + Math.cos(a) * 4.5;
          bossMove(g, e, 0.3, tx, tz, 0, 0.03);
          W(1, tx, tz, 5.5, 0.4, 0.42, 0.9, 0, Math.atan2(p.x - tx, p.z - tz));
          sched(g, 0.4, () => {
            if (alive()) addFx(g, FX.SLASH, e.x, 1.6, e.z, 0.35, 4.5, e.yaw, 4, i % 2);
          });
          sfx(g, "dash");
        });
      e.wind = 3.3;
      e.atkCd = 1.2 + rnd() * 0.6;
      return;
    }
  } else {
    // LU BU: dewa perang ala Record of Ragnarok — halberd Sky Eater, jurus jelas tanpa lompatan
    const rage = e.hp < e.maxHp * 0.5 ? 1 : 0;
    if (rage && !luBuRoar.has(e)) {
      // Sekali saat HP < 50%: RAUNGAN DEWA PERANG — gelombang kejut + mengamuk (jurus lebih cepat & beruntun)
      luBuRoar.add(e);
      W(0, e.x, e.z, 7, 0.8, 0.9, 0, 2);
      addFx(g, FX.DOME, e.x, 0, e.z, 1.2, 4, 0, 4);
      g.banner = { text: 'LU BU: "AKU TAK PERNAH KALAH!" — MENGAMUK', t: 2 };
      e.attack = 9;
      e.wind = 1.4;
      e.atkCd = 0.6;
      sfx(g, "boss");
      return;
    }
    if (skill === 0) {
      // TENKU — PEMAKAN LANGIT: ancang-ancang memutar, sapuan halberd raksasa + gelombang sabit merah menjalar jauh.
      const swings = 1 + rage;
      for (let i = 0; i < swings; i++)
        sched(g, i * 1.2, () => {
          if (!alive()) return;
          face();
          W(1, e.x, e.z, 11, 1.0, 1.35, 1.45);
          sched(g, 1.0, () => {
            if (!alive()) return;
            addFx(g, FX.SLASH, e.x, 1.6, e.z, 0.45, 11, e.yaw, 4, i % 2);
            for (const k of [-0.7, 0, 0.7])
              addFx(g, FX.CRESCENT, e.x, 1.4, e.z, 0.7, 3.2, e.yaw + k, 4, 18);
            g.shake = Math.max(g.shake, 0.6);
            sfx(g, "obs_slash");
          });
        });
      wind = 1.4 + rage * 1.2;
    } else if (skill === 1) {
      // Serbuan Kuda Merah: 2 (3 saat mengamuk) serbuan lurus berlajur jelas, halberd di depan.
      for (let i = 0; i < 2 + rage; i++)
        sched(g, i * 1.25, () => {
          if (!alive()) return;
          face();
          const end = chargeLane(g, e, p.x, p.z, 24, 0.8, 0.45, 4, 1.25, 2);
          sched(g, 0.8, () => {
            if (alive()) {
              bossMove(g, e, 0.45, end.x, end.z, 0, 0.03);
              addFx(g, FX.THRUST, e.x, 1.4, e.z, 0.45, 8, e.yaw, 4, 3);
            }
          });
          sfx(g, "wing");
        });
      e.wind = 2.7 + rage * 1.25;
      e.atkCd = 1.0 + rnd() * 0.8;
      return;
    } else if (skill === 2) {
      // Tusukan Penembus Langit: 3 (4) tusukan lurus beruntun, tiap tusukan membidik ulang posisi pemain.
      for (let i = 0; i < 3 + rage; i++)
        sched(g, i * 0.55, () => {
          if (!alive()) return;
          face();
          W(1, e.x, e.z, 16, 0.5, 0.9, 0.11);
          sched(g, 0.5, () => {
            if (alive()) {
              addFx(g, FX.THRUST, e.x, 1.5, e.z, 0.4, 16, e.yaw, 4, 3);
              sfx(g, "dash");
            }
          });
        });
      wind = 0.6 + (3 + rage) * 0.55;
    } else {
      // Hantaman Dewa Perang: halberd diangkat lalu dihantamkan DI TEMPAT — gelombang gempa merambat lurus ke depan.
      const { ux, uz } = face();
      W(0, e.x + ux * 2.6, e.z + uz * 2.6, 4.2, 0.9, 1.35, 0, 2);
      for (let i = 1; i <= 7; i++)
        W(
          0,
          e.x + ux * (2.6 + i * 2.5),
          e.z + uz * (2.6 + i * 2.5),
          2.5,
          0.95 + i * 0.08,
          1.0,
          0,
          2,
        );
      sched(g, 0.9, () => {
        if (alive()) {
          addFx(g, FX.QUAKE, e.x + ux * 2.6, 0.05, e.z + uz * 2.6, 1.2, 9, e.yaw, 4);
          g.shake = Math.max(g.shake, 0.9);
        }
      });
      wind = 2.0;
    }
  }
  e.wind = wind;
  e.atkCd = (id === 12 ? 1.1 : id === 13 ? 2.2 : 1.4) + rnd() * 1.0;
  sfx(g, "tele");
}
// komando Sun Tzu — prajurit berbaris rapi dalam formasi dan bergerak serempak
interface Drill {
  cmdId: number;
  order: 0 | 1 | 2 | 3;
  ids: number[];
  frame: number;
  cx: number;
  cz: number;
}
const luBuRoar = new WeakSet<Enemy>();
const drills = new WeakMap<Game, Drill>();
/** Satu anak panah biasa (garis sempit bertelegraf) dari prajurit ke arah pemain. */
function chinaArrow(g: Game, e: Enemy, mul: number, dur = 0.65) {
  if (g.tele.length >= 22) return;
  const a = Math.atan2(g.p.x - e.x, g.p.z - e.z);
  e.yaw = a;
  g.tele.push({
    shape: 1,
    x: e.x,
    z: e.z,
    yaw: a,
    r: 16,
    ang: 0.04,
    t: 0,
    dur,
    dmg: e.atk * mul,
    c: 1,
    owner: e.id,
  });
  bfx(g, BFX.ARROW, e.x + Math.sin(a) * 0.6, 1.3, e.z + Math.cos(a) * 0.6, dur + 0.6, {
    x2: e.x + Math.sin(a) * 16,
    z2: e.z + Math.cos(a) * 16,
    d: dur,
    r: 1,
    c: 1,
  });
}
/** Prajurit yang dikomandoi Sun Tzu: true = AI formasi yang menangani gerakannya frame ini. */
function drill(g: Game, e: Enemy, d: number, dt: number, sm: number): boolean {
  const s = drills.get(g);
  if (!s) return false;
  const cmd = g.enemies.find((o) => o.id === s.cmdId);
  if (!cmd || cmd.dead) {
    drills.delete(g);
    return false;
  }
  if (s.frame !== g.time) {
    s.frame = g.time;
    s.ids = g.enemies.filter((o) => !o.dead && o.kind !== 2 && o.zone === 2).map((o) => o.id);
  }
  const idx = s.ids.indexOf(e.id);
  if (idx < 0) return false;
  const p = g.p,
    fx = p.x - cmd.x,
    fz = p.z - cmd.z,
    fd = Math.hypot(fx, fz) || 1,
    ux = fx / fd,
    uz = fz / fd;
  const cols = 5,
    row = Math.floor(idx / cols),
    col = (idx % cols) - (cols - 1) / 2;
  e.atkCd -= dt;
  // Saat memukul / membidik: tetap di tempat dan tuntaskan serangan.
  if (e.wind > 0) {
    e.wind -= dt * sm;
    e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
    if (e.wind <= 0 && e.attack === 7) {
      // tebasan serentak atas perintah Sun Tzu (serbuan / pengepungan)
      e.attack = -1;
      addFx(
        g,
        FX.SLASH,
        e.x + Math.sin(e.yaw) * 0.9,
        1.1,
        e.z + Math.cos(e.yaw) * 0.9,
        0.3,
        2.2,
        e.yaw,
        1,
        e.id % 2,
      );
      if (d < e.r + 2.6) hurt(g, e.atk * 0.85, true);
      e.atkCd = 1.2;
    }
    e.y = 0;
    return true;
  }
  const charge = s.order === 2;
  const ring = s.order === 3;
  let tx: number, tz: number;
  if (charge) {
    tx = p.x;
    tz = p.z;
  } else if (ring) {
    // Pengepungan Delapan Gerbang: tiap prajurit mengambil satu "gerbang" di lingkaran sekeliling pemain
    const a = (idx / Math.max(1, s.ids.length)) * TAU;
    tx = p.x + Math.cos(a) * 3.6;
    tz = p.z + Math.sin(a) * 3.6;
  } else {
    // barisan berlapis menghadap pemain, berjarak 2.4 m; baris depan berdiri 7 m dari pemain
    const back = 7 + row * 2.4;
    tx = p.x - ux * back - uz * col * 2.4;
    tz = p.z - uz * back + ux * col * 2.4;
  }
  const b = constrainTerrain(g.wave, tx, tz),
    mx = b.x - e.x,
    mz = b.z - e.z,
    md = Math.hypot(mx, mz);
  const stop = charge ? e.r + 1.1 : ring ? 0.25 : 0.35;
  if (md > stop && s.order !== 1) {
    const sp = e.speed * sm * (charge || ring ? 1.7 : md > 4 ? 1.25 : 0.9);
    e.x += (mx / md) * Math.min(md, sp * dt);
    e.z += (mz / md) * Math.min(md, sp * dt);
    e.yaw = md > 2.5 && !charge && !ring ? Math.atan2(mx, mz) : Math.atan2(p.x - e.x, p.z - e.z);
    e.anim = g.time * (charge || ring ? 1.25 : 0.95); // langkah SERAGAM — seluruh pasukan berbaris dengan irama sama
  } else e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
  if (charge && d < e.r + 1.3 && e.atkCd <= 0) {
    e.wind = 0.45;
    e.attack = 7;
  }
  e.y = 0;
  return true;
}
/** Sun Tzu menjaga jarak di belakang pasukannya; kalau didekati, ia mundur ke balik barisan. */
function sunTzuRetreat(g: Game, e: Enemy, d: number, dt: number) {
  e.tacticT -= dt;
  if (e.tacticT > 0 || d > 5 || e.mv) return false;
  e.tacticT = 2.6 + rnd() * 1.2;
  const p = g.p,
    a = Math.atan2(e.x - p.x, e.z - p.z) + (rnd() - 0.5) * 0.8;
  puff(g, 4, e.x, 0.6, e.z, 10, 4);
  bossMove(g, e, 0.5, e.x + Math.sin(a) * 7, e.z + Math.cos(a) * 7, 0, 0.05); // mundur ke balik barisan (tanpa melompat)
  return true;
}
/** Ming sangat lincah: kalau pemain terlalu dekat, dia salto menghindar ke samping (menyebalkan, sesuai permintaan). */
function mingEvade(g: Game, e: Enemy, d: number, dt: number) {
  e.tacticT -= dt;
  if (e.tacticT > 0 || d > 6 || e.mv) return false;
  e.tacticT = 1.8 + rnd() * 1.4;
  const p = g.p,
    a = Math.atan2(e.x - p.x, e.z - p.z) + (rnd() < 0.5 ? 1 : -1) * (0.9 + rnd() * 0.5);
  puff(g, 0, e.x, 1, e.z, 12, 5);
  bossMove(g, e, 0.32, e.x + Math.sin(a) * 5, e.z + Math.cos(a) * 5, 1.4);
  sfx(g, "dash");
  return true;
}

// QIN SHI HUANG
// Desain mengikuti Record of Ragnarok (vs Hades): Fase 1 Chi You bertahan & membalas (mata tertutup),
// Fase 2 penutup mata dilepas — Star Eyes agresif, Fase 3 pelindung jari menyatu jadi PEDANG GOUJIAN.
// Tanpa lompatan acak: hanya 2 lompatan bertelegraf jelas (Halberd Form & Sky-Rend). Semua jurus anti-udara
// kecuali gelombang cincin tanah. Efek visual khusus Qin ada di bossFx.ts (pedang jian emas, gelembung angin,
// gelombang vertikal) — TIDAK lagi memakai retakan Enuma Elish / suara gerbang milik Gilgamesh.
/** Penanda telegraf yang hanya visual: tidak memicu efek ledakan generik saat selesai (biar tidak menumpuk). */
export const TELE_SILENT = 99;
/** hitbox tanpa gambar lantai (jalur bumerang Cyrus — garis tipisnya sudah digambar terpisah). */
export const TELE_HIDDEN = 98;
export interface QinBullet {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
  r: number;
  kind: 0 | 1;
  hit: boolean;
}
export interface QinState {
  /** Sisa durasi kuda-kuda (Heavenly Hand / Goujian Riposte). */
  parryT: number;
  /** 1 = Heavenly Hand (gelombang kejut + stun), 3 = Goujian Riposte (5 tebasan + bleed). */
  parryKind: 1 | 3;
  /** Jeda sebelum kuda-kuda boleh dipakai lagi. */
  parryCd: number;
  weakT: number;
  slowT: number;
  breakT: number;
  bleedT: number;
  /** Pemain dipaksa turun ke tanah (Tortoise Ripple) — hero terbang tidak bisa melayang. */
  groundT: number;
  /** Pemain terkena stun (balasan Heavenly Hand). */
  stunT: number;
  /** Weakness Window: boss kelelahan, damage pemain +25%. */
  tiredT: number;
  /** Weakness Window menunggu jurus besar selesai. */
  tiredNext: boolean;
  /** Transisi fase (kebal). */
  transT: number;
  kb: { vx: number; vz: number; t: number } | null;
  bullets: QinBullet[];
  bag: number[];
  bleedTick: number;
  /** jeda diam sebelum kuda-kuda aktif (pemain sempat berpikir). */
  prepT: number;
  /** jendela serap setelah kuda-kuda tersentuh (semua hit = 0) sampai balasan selesai. */
  absorbT: number;
  /** Total damage hero yang diserap (dibalikkan 2x saat counter). */
  absorbed: number;
}
const qinState = (g: Game): QinState =>
  (g.qin ??= {
    prepT: 0,
    absorbT: 0,
    absorbed: 0,
    parryT: 0,
    parryKind: 1,
    parryCd: 6,
    weakT: 0,
    slowT: 0,
    breakT: 0,
    bleedT: 0,
    groundT: 0,
    stunT: 0,
    tiredT: 0,
    tiredNext: false,
    transT: 0,
    kb: null,
    bullets: [],
    bag: [],
    bleedTick: 0,
  });
const qinReact = (g: Game, text: string, c: number, t = 1.6) => {
  g.reactions.push({ text, c, t });
  if (g.reactions.length > 3) g.reactions.shift();
};
/** Qin kebal selama transisi fase. */
function qinInvuln(g: Game) {
  return (g.qin?.transT ?? 0) > 0;
}
/** Pengali damage pemain ke Qin (Weakness Window). */
function qinDamageMul(g: Game, e: Enemy) {
  return e.boss === 5 && e.kind === 2 && (g.qin?.tiredT ?? 0) > 0 ? 1 + QIN.tired.bonus : 1;
}
/** Damage Qin ke pemain dalam % Max HP. ground = hanya kena di tanah; pierce = abaikan defense. Default: kena juga di udara. */
function qinHurt(g: Game, frac: number, o: { ground?: boolean; pierce?: boolean } = {}) {
  const p = g.p;
  if (p.iframe > 0 || g.phase !== "playing") return false;
  if (o.ground && p.y > 0.8) return false;
  const q = qinState(g);
  const amt = g.maxHp * frac * (q.breakT > 0 ? 1.3 : 1);
  const y = p.y;
  p.y = 0; // anti-udara: hurt() tidak lagi melewatkan hero yang melayang
  if (o.pierce) {
    const sh = g.shield;
    g.shield = 0;
    hurt(g, amt / (1 - BOSS_BLESSING.reduction), false);
    g.shield = sh;
  } else hurt(g, amt, false);
  p.y = y;
  return true;
}
function qinKnock(g: Game, x: number, z: number, power: number) {
  const p = g.p,
    dx = p.x - x,
    dz = p.z - z,
    l = Math.hypot(dx, dz) || 1;
  qinState(g).kb = { vx: (dx / l) * power, vz: (dz / l) * power, t: 0.35 };
}
/** lempar pemain menjauh dari (x,z) sampai menabrak tepi arena (dalam 0.35 dtk). */
/** hempasan counter → pemain terpental sampai ujung arena, ledakan "senyuman BOOM", stun 2 dtk. */
function qinCounterBlast(g: Game, e: Enemy) {
  if (g.phase !== "playing") return;
  const p = g.p;
  if (Math.hypot(p.x - e.x, p.z - e.z) < 0.3) {
    p.x += Math.sin(e.yaw) * 0.5;
    p.z += Math.cos(e.yaw) * 0.5;
  }
  qinFling(g, e.x, e.z);
  qinState(g).stunT = QIN.parry.stun;
  p.atkT = 0;
  p.dashT = 0;
  qinReact(g, "😏 HEH… BOOM! — TERPENTAL & STUN 2 DTK", 1, 2);
  addFx(g, FX.DOME, p.x, 0, p.z, 0.45, 4.5, 0, 1);
  sched(g, 0.35, () => {
    if (g.phase !== "playing") return;
    const q = g.p;
    addFx(g, FX.DOME, q.x, 0, q.z, 0.7, 7, 0, 1);
    addFx(g, FX.RING, q.x, 0.1, q.z, 0.7, 11, 0, 1);
    addFx(g, FX.RING, q.x, 1.5, q.z, 0.55, 6, 0, 1);
    addFx(g, FX.BEAM, q.x, 0, q.z, 0.6, 1.3, 0, 1);
    puff(g, 1, q.x, 1.2, q.z, 50, 12);
    puff(g, 6, q.x, 0.6, q.z, 30, 9);
    g.shake = Math.max(g.shake, 1.1);
    sfx(g, "boom");
    sfx(g, "holy_boom");
  });
}
function qinFling(g: Game, x: number, z: number) {
  const p = g.p,
    dx = p.x - x,
    dz = p.z - z,
    l = Math.hypot(dx, dz) || 1;
  const end = constrainTerrain(g.wave, x + (dx / l) * 90, z + (dz / l) * 90);
  const D = Math.hypot(end.x - p.x, end.z - p.z);
  qinState(g).kb = { vx: (dx / l) * (D / 0.175), vz: (dz / l) * (D / 0.175), t: 0.35 };
  addFx(g, FX.THRUST, p.x, 1.2, p.z, 0.4, Math.min(30, D), Math.atan2(dx, dz), 1, 3);
  sched(g, 0.35, () => {
    addFx(g, FX.RING, g.p.x, 0.5, g.p.z, 0.4, 3, 0, 1);
    puff(g, 1, g.p.x, 1, g.p.z, 20, 8);
    g.shake = Math.max(g.shake, 0.7);
    sfx(g, "impact");
  });
}
/** true = serangan diserap kuda-kuda Qin (damage 0).
 *  Hit pertama memicu jendela serap: semua hit berikutnya (combo, skill, ultimate) ikut diserap,
 *  lalu Qin membalas dan memantulkan 2x total damage yang diserap ke hero aktif. */
function qinAbsorb(g: Game, e: Enemy, dmg: number) {
  const q = g.qin;
  if (!q || (q.parryT <= 0 && q.absorbT <= 0)) return false;
  q.absorbed += Math.max(0, dmg);
  if (g.impactCd <= 0) {
    g.impactCd = 0.2;
    g.nums.push({
      id: g.nextId++,
      x: e.x,
      y: e.y + 3.2,
      z: e.z,
      v: 0,
      c: 1,
      t: 0,
      big: false,
      crit: false,
    });
    if (g.nums.length > 40) g.nums.shift();
    addFx(g, FX.RING, e.x, 1.3, e.z, 0.25, 2.4, 0, 1);
    sfx(g, "ice_hit");
  }
  if (q.parryT > 0) {
    q.parryT = 0;
    q.absorbT =
      QIN.parry.absorb +
      (q.parryKind === 3
        ? QIN.riposte.slashes * QIN.riposte.gap + QIN.riposte.finalWarn + 0.9
        : 1.1);
    e.yaw = Math.atan2(g.p.x - e.x, g.p.z - e.z);
    e.attack = q.parryKind === 3 ? 7 : 0;
    e.wind = q.absorbT + 0.2;
    qinReact(
      g,
      q.parryKind === 3
        ? "SERANGAN DISERAP — GOUJIAN MEMBALAS!"
        : "SERANGAN DISERAP — HEAVENLY HAND!",
      q.parryKind === 3 ? 4 : 1,
      1.4,
    );
    addFx(g, FX.DOME, e.x, 0, e.z, QIN.parry.absorb, 2.9, 0, 1);
    puff(g, 1, e.x, 1.4, e.z, 26, 9);
    sfx(g, "break");
    g.shake = Math.max(g.shake, 0.4);
    sched(g, QIN.parry.absorb, () => qinCounter(g, e));
  }
  return true;
}
/** Pantulan: 2x damage yang diserap (maks 75% Max HP agar masih bisa selamat dengan Shielder/Healer). */
function qinReflect(g: Game, e: Enemy) {
  const q = qinState(g);
  const amt = Math.min(q.absorbed * QIN.parry.reflectMul, g.maxHp * QIN.parry.reflectCap);
  q.absorbed = 0;
  if (amt <= 0 || g.phase !== "playing") return;
  const iframe = g.p.iframe;
  g.p.iframe = 0;
  const y = g.p.y;
  g.p.y = 0;
  hurt(g, amt / (1 - BOSS_BLESSING.reduction), false); // 2x penuh (berkat tempur tidak mengurangi pantulan; perisai tetap menahan)
  g.p.y = y;
  g.p.iframe = Math.max(g.p.iframe, iframe);
  bolt(g, e.x, 1.6, e.z, g.p.x, 1.2, g.p.z, 1);
  addFx(g, FX.RING, g.p.x, 1, g.p.z, 0.4, 2.6, 0, 1);
  qinReact(g, `DAMAGE DIBALIKKAN x${QIN.parry.reflectMul}: ${Math.round(amt)}`, 4, 1.8);
  sfx(g, "impact");
}
function qinCounter(g: Game, e: Enemy) {
  const q = qinState(g);
  const p = g.p;
  if (e.dead || g.phase !== "playing") {
    q.absorbT = 0;
    q.absorbed = 0;
    return;
  }
  e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
  qinReflect(g, e);
  g.shake = Math.max(g.shake, 0.5);
  const alive = () => !e.dead && g.phase === "playing";
  if (q.parryKind === 1) {
    // Balasan Heavenly Hand: telapak terbuka → gelombang kejut emas (knockback + stun)
    e.attack = 11;
    e.wind = 0.9;
    sched(g, 0.15, () => {
      if (!alive()) return;
      addFx(g, FX.DOME, e.x, 0, e.z, 0.5, QIN.parry.slamR, 0, 1);
      addFx(g, FX.RING, e.x, 0.1, e.z, 0.55, QIN.parry.slamR * 1.4, 0, 1);
      addFx(g, FX.RING, e.x, 1.4, e.z, 0.45, QIN.parry.slamR, 0, 1);
      puff(g, 1, e.x, 1, e.z, 40, 12);
      g.shake = Math.max(g.shake, 0.8);
      sfx(g, "boom");
      if (Math.hypot(g.p.x - e.x, g.p.z - e.z) <= QIN.parry.slamR) qinHurt(g, QIN.parry.slamDmg);
      // counter SELALU mementalkan hero sampai ujung arena + stun 2 dtk
      qinCounterBlast(g, e);
    });
  } else {
    // SERIBU BAYANGAN GOUJIAN: muncul di belakang pemain → 6 tebasan bayangan mengelilingi → tebasan silang X raksasa
    const R = QIN.riposte;
    const behind = Math.atan2(p.x - e.x, p.z - e.z);
    const b0 = constrainTerrain(g.wave, p.x + Math.sin(behind) * 2.2, p.z + Math.cos(behind) * 2.2);
    puff(g, 4, e.x, 1.3, e.z, 24, 8);
    e.x = b0.x;
    e.z = b0.z;
    puff(g, 4, e.x, 1.3, e.z, 24, 8);
    sfx(g, "wing");
    e.attack = 7;
    e.wind = R.slashes * R.gap + R.finalWarn + 0.6;
    for (let i = 0; i < R.slashes; i++)
      sched(g, 0.1 + i * R.gap, () => {
        if (!alive()) return;
        const a = (i / R.slashes) * TAU + behind;
        const o = constrainTerrain(g.wave, g.p.x + Math.sin(a) * 2.4, g.p.z + Math.cos(a) * 2.4);
        e.x = o.x;
        e.z = o.z;
        e.yaw = Math.atan2(g.p.x - e.x, g.p.z - e.z);
        addFx(
          g,
          FX.SLASH,
          g.p.x,
          1.2 + (i % 2) * 0.5,
          g.p.z,
          0.22,
          3.4,
          e.yaw + (i % 2 ? -0.8 : 0.8),
          4,
          i % 2,
        );
        puff(g, 4, e.x, 1.2, e.z, 8, 5);
        sfx(g, "obs_slash");
        if (Math.hypot(g.p.x - e.x, g.p.z - e.z) <= 4.2) {
          if (g.p.dashT <= 0) g.p.iframe = 0;
          if (qinHurt(g, R.dmg, { pierce: true })) qinState(g).bleedT = R.bleed;
        }
      });
    const tF = 0.1 + R.slashes * R.gap;
    sched(g, tF, () => {
      if (!alive()) return;
      // telegraf tebasan silang: 2 garis merah menyilang di posisi pemain — DASH untuk lolos
      const cx = g.p.x,
        cz = g.p.z;
      g.tele.push({
        shape: 0,
        x: cx,
        z: cz,
        yaw: 0,
        r: R.finalR * 0.7,
        ang: 0,
        t: 0,
        dur: R.finalWarn,
        dmg: 0,
        c: 4,
        v: TELE_SILENT,
        owner: e.id,
      });
      for (let k = 0; k < 4; k++)
        g.tele.push({
          shape: 1,
          x: cx,
          z: cz,
          yaw: Math.PI / 4 + (k * Math.PI) / 2,
          r: R.finalR,
          ang: 0.12,
          t: 0,
          dur: R.finalWarn,
          dmg: 0,
          c: 4,
          v: TELE_SILENT,
          owner: e.id,
        });
      const back = constrainTerrain(g.wave, cx - Math.sin(e.yaw) * 4, cz - Math.cos(e.yaw) * 4);
      e.x = back.x;
      e.z = back.z;
      qinReact(g, "TEBASAN SILANG GOUJIAN — DASH!", 4, 1.2);
      sfx(g, "tele");
      sched(g, R.finalWarn, () => {
        if (!alive()) return;
        addFx(g, FX.SLASH, cx, 1.3, cz, 0.45, R.finalR * 1.4, Math.PI / 4, 4, 0);
        addFx(g, FX.SLASH, cx, 1.3, cz, 0.45, R.finalR * 1.4, -Math.PI / 4, 4, 1);
        addFx(g, FX.RING, cx, 0.1, cz, 0.6, R.finalR * 1.3, 0, 4);
        addFx(g, FX.BEAM, cx, 0, cz, 0.5, 1.4, 0, 4);
        puff(g, 4, cx, 1.2, cz, 50, 12);
        g.shake = Math.max(g.shake, 1);
        sfx(g, "boom");
        sfx(g, "obs_slash");
        if (
          Math.hypot(g.p.x - cx, g.p.z - cz) <= R.finalR * 0.7 &&
          qinHurt(g, R.finalDmg, { pierce: true })
        )
          qinState(g).bleedT = R.bleed;
        // akhir counter Goujian juga mementalkan hero ke ujung arena + stun 2 dtk
        if (alive()) qinCounterBlast(g, e);
      });
    });
  }
  e.atkCd = Math.max(e.atkCd, 0.8);
}
/** Transisi fase: animasi melepas penutup mata (Fase 2) / cakar menyatu jadi Pedang Goujian (Fase 3). */
function qinPhaseShift(g: Game, e: Enemy) {
  const q = qinState(g),
    T = QIN.trans;
  q.parryT = 0;
  q.prepT = 0;
  q.absorbT = 0;
  q.absorbed = 0;
  q.bag = [];
  q.bullets = [];
  q.tiredT = 0;
  q.tiredNext = false;
  q.transT = T.dur;
  g.tele = g.tele.filter((t) => t.owner !== e.id);
  e.mv = null;
  e.y = 0;
  e.spawnT = 0;
  e.attack = 9;
  e.wind = T.dur;
  e.atkCd = 0.6;
  const p3 = e.phase === 3;
  g.banner = {
    text: p3
      ? "QIN SHI HUANG — FASE III · PEDANG GOUJIAN: EMPEROR'S WRATH"
      : "QIN SHI HUANG — FASE II · BLINDFOLD OFF: STAR EYES",
    t: 3.2,
  };
  addFx(g, FX.SIGIL, e.x, 0.1, e.z, T.blast, 4.5, 0, 1);
  sfx(g, "tele");
  sched(g, T.blast, () => {
    if (e.dead || g.phase !== "playing") return;
    addFx(g, FX.DOME, e.x, 0, e.z, 0.9, T.r, 0, 1);
    addFx(g, FX.RING, e.x, 0.1, e.z, 0.9, T.r * 1.5, 0, 1);
    addFx(g, FX.RING, e.x, 1.6, e.z, 0.7, T.r, 0, 1);
    addFx(g, FX.BEAM, e.x, 0, e.z, 0.9, 1.6, 0, 1);
    puff(g, 1, e.x, 2, e.z, 70, 13);
    puff(g, 4, e.x, 1.5, e.z, 40, 10);
    g.shake = 1.1;
    sfx(g, "boss");
    sfx(g, "holy_boom");
    if (Math.hypot(g.p.x - e.x, g.p.z - e.z) <= T.r) {
      qinHurt(g, T.dmg);
      qinKnock(g, e.x, e.z, T.push * 2);
    }
  });
}
/** Status Qin per frame: knockback, debuff pemain, peluru angin & gelombang vertikal. Dipanggil sekali per step. */
function updateQin(g: Game, dt: number) {
  const q = g.qin;
  if (!q) return;
  const boss = g.enemies.find((e) => e.boss === 5 && !e.dead);
  if (!boss) {
    g.qin = null;
    return;
  }
  const p = g.p;
  q.weakT = max0(q.weakT - dt);
  q.slowT = max0(q.slowT - dt);
  q.breakT = max0(q.breakT - dt);
  q.groundT = max0(q.groundT - dt);
  q.stunT = max0(q.stunT - dt);
  q.parryCd = max0(q.parryCd - dt);
  // bintang pusing berputar di atas kepala hero selama stun counter
  if (q.stunT > 0 && rnd() < dt * 10) {
    const a2 = q.stunT * 9;
    puff(g, 1, g.p.x + Math.cos(a2) * 0.6, g.p.y + 2.5, g.p.z + Math.sin(a2) * 0.6, 2, 0.6);
  }
  q.transT = max0(q.transT - dt);
  q.prepT = max0(q.prepT - dt);
  q.absorbT = max0(q.absorbT - dt);
  if (q.tiredT > 0) {
    q.tiredT = max0(q.tiredT - dt);
    if (rnd() < dt * 10) puff(g, 4, boss.x, (2.3 * QIN.modelScale) / 1.38 + 0.2, boss.z, 2, 1.5); // partikel merah dari mata (recoil Star Eyes)
  }
  if (q.parryT > 0) {
    q.parryT = max0(q.parryT - dt);
    if (q.parryT <= 0) {
      boss.wind = Math.min(boss.wind, 0.35);
    }
    if (rnd() < dt * 18)
      puff(g, 1, boss.x + (rnd() - 0.5) * 2, 0.4 + rnd() * 2.4, boss.z + (rnd() - 0.5) * 2, 2, 2);
  }
  if (q.bleedT > 0) {
    q.bleedT = max0(q.bleedT - dt);
    q.bleedTick -= dt;
    if (q.bleedTick <= 0) {
      q.bleedTick = 0.5;
      if (g.phase === "playing") {
        g.hp = Math.max(1, g.hp - g.maxHp * QIN.riposte.bleedDps * 0.5);
        puff(g, 1, p.x, 1, p.z, 6, 3);
      }
    }
  }
  if (q.kb) {
    q.kb.t -= dt;
    const k = Math.max(0, q.kb.t / 0.35);
    p.x += q.kb.vx * dt * k;
    p.z += q.kb.vz * dt * k;
    const b = constrainTerrain(g.wave, p.x, p.z);
    p.x = b.x;
    p.z = b.z;
    if (q.kb.t <= 0) q.kb = null;
  }
  for (const b of q.bullets) {
    if (b.kind === 0 && !b.hit) {
      // gelembung angin mengejar pemain — termasuk ketinggian hero yang terbang
      const want = Math.atan2(p.x - b.x, p.z - b.z),
        cur = Math.atan2(b.vx, b.vz),
        sp = Math.hypot(b.vx, b.vz);
      const turn = Math.max(
        -QIN.ripple.turn * dt,
        Math.min(QIN.ripple.turn * dt, angDiff(want, cur)),
      );
      b.vx = Math.sin(cur + turn) * sp;
      b.vz = Math.cos(cur + turn) * sp;
      b.y += (p.y + 1.1 - b.y) * (1 - Math.exp(-4 * dt));
    }
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    b.life -= dt;
    if (b.hit) continue;
    const hd = Math.hypot(p.x - b.x, p.z - b.z);
    if (b.kind === 0) {
      if (hd <= b.r + 0.5 && Math.abs(p.y + 1 - b.y) < 1.8 && qinHurt(g, QIN.ripple.dmg)) {
        b.hit = true;
        b.life = Math.min(b.life, 0.12);
        q.weakT = QIN.ripple.weak;
        q.slowT = QIN.ripple.weak;
        q.groundT = QIN.ripple.ground;
        addFx(g, FX.RING, b.x, Math.max(0.3, b.y), b.z, 0.35, 2.2, 0, 1);
        puff(g, 1, p.x, p.y + 1, p.z, 18, 6);
        qinReact(
          g,
          p.y > 0.8 ? "TORTOISE RIPPLE — JATUH! ATK −30%" : "TORTOISE RIPPLE — ATK −30%",
          6,
          1.6,
        );
      }
    } else {
      // gelombang angin vertikal White Tiger: tinggi 9 m, menebas hero yang melayang
      const along =
        Math.abs((p.x - b.x) * b.vz - (p.z - b.z) * b.vx) / (Math.hypot(b.vx, b.vz) || 1);
      if (hd <= b.r + 0.9 && along <= b.r && p.y < QIN.tiger.h && qinHurt(g, QIN.tiger.dmg))
        b.hit = true;
    }
  }
  if (q.bullets.some((b) => b.life <= 0)) q.bullets = q.bullets.filter((b) => b.life > 0);
}
function qinFire(g: Game, e: Enemy, yaw: number, kind: 0 | 1) {
  const q = qinState(g);
  const sp = kind === 0 ? QIN.ripple.speed : QIN.tiger.speed;
  const sx = e.x + Math.sin(yaw) * 1.2,
    sz = e.z + Math.cos(yaw) * 1.2;
  const life = kind === 0 ? QIN.ripple.life : QIN.tiger.len / sp;
  q.bullets.push({
    x: sx,
    y: 1.4,
    z: sz,
    vx: Math.sin(yaw) * sp,
    vz: Math.cos(yaw) * sp,
    life,
    r: kind === 0 ? QIN.ripple.r : QIN.tiger.w / 2,
    kind,
    hit: false,
  });
}
/** Kecerdasan Qin Shi Huang: Fase 1 Chi You (bertahan & membalas), Fase 2 Star Eyes, Fase 3 Goujian Sword. */
const qinNukeN = new WeakMap<Enemy, number>();
function qinAI(g: Game, e: Enemy, d: number, dt: number, sm: number) {
  const p = g.p,
    q = qinState(g);
  if (g.bossNuke?.boss === e.boss) {
    e.wind = Math.max(e.wind, 0.2);
    e.attack = 6;
    return;
  }
  if (updateBossMove(g, e, dt)) return;
  if (q.absorbT > 0) return; // sedang membalas counter
  if (q.parryT > 0 || q.prepT > 0) {
    e.wind = Math.max(e.wind, 0.1);
    e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
    return;
  } // kuda-kuda: diam, membaca gerakan
  const ph = Math.max(1, Math.min(3, e.phase));
  const rage = nukeRage.get(e) ?? 0;
  const pace = QIN.pace[ph - 1]! * (1 + rage * QIN.rage.pace);
  if (e.wind > 0) {
    e.wind -= dt * sm * (e.attack === 9 || e.attack === 10 ? 1 : pace);
    if (e.wind <= 0 && q.tiredNext) {
      // WEAKNESS WINDOW — kelelahan 2 dtk, mata Star Eyes recoil (partikel merah)
      q.tiredNext = false;
      q.tiredT = QIN.tired.dur;
      e.attack = 10;
      e.wind = QIN.tired.dur;
      e.atkCd = 0.5;
      qinReact(g, "CELAH! QIN KELELAHAN — DAMAGE +25%", 5, 1.8);
    }
    return;
  }
  e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
  if (d > 3.4) {
    e.x += Math.sin(e.yaw) * e.speed * pace * sm * dt;
    e.z += Math.cos(e.yaw) * e.speed * pace * sm * dt;
    e.anim += dt * sm * pace;
  }
  e.atkCd -= dt * sm * pace;
  if (e.atkCd > 0) return;
  const alive = () => !e.dead && g.phase === "playing";
  const V = (
    shape: 0 | 1 | 2,
    x: number,
    z: number,
    r: number,
    dur: number,
    c: number,
    ang = 0,
    yaw = e.yaw,
  ) => g.tele.push({ shape, x, z, yaw, r, ang, t: 0, dur, dmg: 0, c, v: TELE_SILENT, owner: e.id });
  const inCone = (ox: number, oz: number, yaw: number, r: number, ang: number) => {
    const dd = Math.hypot(p.x - ox, p.z - oz);
    return dd <= r && (dd < 1.2 || Math.abs(angDiff(Math.atan2(p.x - ox, p.z - oz), yaw)) <= ang);
  };
  // NUKE "Penghakiman Kaisar" tiap N jurus di Fase 2/3 (mematikan) — setelahnya Qin makin marah
  const nn = (qinNukeN.get(e) ?? 0) + 1;
  qinNukeN.set(e, nn);
  if (ph === 3 && nn % QIN.nukeEvery[2]! === 0 && !g.bossNuke) {
    q.parryT = 0;
    q.prepT = 0;
    q.tiredNext = false;
    beginWorldNuke(g, e);
    e.attack = 6;
    addFx(g, FX.SIGIL, 0, 0.1, 0, WORLD_NUKES[2]!.dur, 6, 0, 1);
    return;
  }
  // Pilih jurus: kuda-kuda (counter) lebih sering (jeda 5 dtk, peluang 70%)
  // counter muncul di SEMUA fase (Fase 1–2 Heavenly Hand, Fase 3 Seribu Bayangan Goujian)
  const parryPat = ph === 3 ? 7 : 0;
  let pat: number;
  if (parryPat >= 0 && q.parryCd <= 0 && rnd() < QIN.parry.chance && e.attack !== parryPat)
    pat = parryPat;
  else {
    // Shi Huang Yan-Cut (tebasan setengah arena) mulai Fase 2 & lebih sering; nuke hanya Fase 3
    const set = ph === 1 ? [1, 2, 1, 2] : ph === 2 ? [3, 6, 4, 5, 6, 3] : [6, 8, 6, 4, 8, 6];
    if (!q.bag.length || !set.includes(q.bag[q.bag.length - 1]!)) {
      q.bag = [...set];
      for (let i = q.bag.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [q.bag[i], q.bag[j]] = [q.bag[j]!, q.bag[i]!];
      }
      if (q.bag[q.bag.length - 1] === e.attack) q.bag.reverse();
    }
    pat = q.bag.pop()!;
    if (ph >= 2 && rnd() < 0.15) pat = 1; // sesekali Tortoise Ripple (anti-udara)
  }
  e.attack = pat;
  let wind = 1.4;
  e.atkCd = ((ph === 1 ? 0.95 : ph === 2 ? 0.7 : 0.6) + rnd() * 0.45) * (1 - rage * QIN.rage.cd);

  if (pat === 0 || pat === 7) {
    // HEAVENLY HAND OF DEFENSE (Fase 1) / GOUJIAN RIPOSTE (Fase 3): kubah aura — JANGAN dipukul!
    // diam lebih lama dulu (prep) dengan peringatan jelas, baru kuda-kuda aktif.
    const dur = pat === 7 ? QIN.riposte.dur : QIN.parry.dur,
      prep = QIN.parry.prep;
    const kind: 1 | 3 = pat === 7 ? 3 : 1,
      col = pat === 7 ? 4 : 1;
    q.prepT = prep;
    q.parryKind = kind;
    q.parryCd = QIN.parry.cd + dur + prep;
    q.absorbed = 0;
    V(0, e.x, e.z, 2.8, prep, col);
    qinReact(
      g,
      pat === 7
        ? "QIN BERSIAP: GOUJIAN — TAHAN SERANGAN!"
        : "QIN BERSIAP: HEAVENLY HAND — TAHAN SERANGAN!",
      col,
      prep + 0.4,
    );
    sched(g, prep, () => {
      if (e.dead || g.phase !== "playing" || q.transT > 0 || g.bossNuke) return;
      q.parryT = dur;
      addFx(g, FX.DOME, e.x, 0, e.z, dur, 2.6, 0, 1);
      V(0, e.x, e.z, 2.8, dur, col);
      qinReact(
        g,
        pat === 7 ? "COUNTER AKTIF — JANGAN MENYERANG!" : "COUNTER AKTIF — JANGAN MENYERANG!",
        col,
        1.8,
      );
      sfx(g, "qin_gong");
    });
    wind = prep + dur + 0.3;
    e.atkCd = 0.5;
  } else if (pat === 1) {
    // TORTOISE RIPPLE: 3 gelembung angin cepat pengejar — juga menjatuhkan hero yang terbang
    const n = QIN.ripple.n;
    for (let i = 0; i < n; i++) {
      const a = e.yaw + (i - (n - 1) / 2) * 0.38;
      V(1, e.x, e.z, 12, 0.6 + i * 0.18, 6, 0.05, a);
      sched(g, 0.6 + i * 0.18, () => {
        if (alive()) {
          qinFire(g, e, a, 0);
          addFx(g, FX.RING, e.x + Math.sin(a) * 1.2, 1.4, e.z + Math.cos(a) * 1.2, 0.3, 1.4, 0, 1);
          sfx(g, "wing");
        }
      });
    }
    wind = 1.3;
  } else if (pat === 2) {
    // MOUNT TAI DRAGON CLAW: 3 dash cakaran pendek beruntun, cakaran ke-3 = ARMOR BREAK
    for (let i = 0; i < QIN.claw.hits; i++)
      sched(g, 0.25 + i * QIN.claw.gap, () => {
        if (!alive()) return;
        e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
        const ux = Math.sin(e.yaw),
          uz = Math.cos(e.yaw),
          last = i === QIN.claw.hits - 1;
        const dist = Math.min(QIN.claw.dash, Math.max(0, Math.hypot(p.x - e.x, p.z - e.z) - 1.6));
        V(1, e.x, e.z, dist + QIN.claw.reach, 0.22, last ? 4 : 1, QIN.claw.ang * 0.7);
        sched(g, 0.12, () => {
          if (alive()) bossMove(g, e, 0.14, e.x + ux * dist, e.z + uz * dist, 0, 0.03);
        });
        sched(g, 0.26, () => {
          if (!alive()) return;
          for (let k = -1; k <= 1; k++)
            addFx(
              g,
              FX.SLASH,
              e.x + Math.cos(e.yaw) * k * 0.25,
              1.1 + k * 0.18,
              e.z - Math.sin(e.yaw) * k * 0.25,
              0.3,
              QIN.claw.reach,
              e.yaw + (i % 2 ? -0.5 : 0.5),
              1,
              i % 2,
            );
          sfx(g, "obs_slash");
          if (
            inCone(e.x, e.z, e.yaw, QIN.claw.reach, QIN.claw.ang) &&
            qinHurt(g, last ? QIN.claw.breakDmg : QIN.claw.dmg) &&
            last
          ) {
            qinState(g).breakT = QIN.claw.breakT;
            g.shield = 0;
            qinReact(g, "ARMOR BREAK", 4, 1.5);
          }
        });
      });
    wind = 0.25 + QIN.claw.hits * QIN.claw.gap + 0.4;
  } else if (pat === 3) {
    // WHITE TIGER CRESCENT MOON: tendangan sabit berputar → gelombang angin vertikal setinggi 9 m (dash ke samping!)
    const fan = ph === 2 ? [0, -0.45, 0.45] : [0];
    fan.forEach((o, i) => {
      const a = e.yaw + o,
        t0 = 0.7 + i * 0.22;
      V(1, e.x, e.z, QIN.tiger.len, t0, 1, Math.atan2(QIN.tiger.w * 0.5, QIN.tiger.len), a);
      sched(g, t0, () => {
        if (alive()) {
          qinFire(g, e, a, 1);
          addFx(g, FX.SLASH, e.x, 1.8, e.z, 0.3, 3.4, a, 1, 3);
          sfx(g, "obs_slash");
          sfx(g, "qin_sword");
        }
      });
    });
    wind = 1.2 + fan.length * 0.22;
  } else if (pat === 4) {
    // CROSSBOW FORM: garis merah tipis 1 dtk → tusukan cakar emas menembus arena (abaikan defense)
    const ux = Math.sin(e.yaw),
      uz = Math.cos(e.yaw);
    const end = constrainTerrain(g.wave, e.x + ux * QIN.crossbow.len, e.z + uz * QIN.crossbow.len);
    const len = Math.hypot(end.x - e.x, end.z - e.z),
      sx = e.x,
      sz = e.z,
      yaw = e.yaw;
    V(1, sx, sz, len, QIN.crossbow.tele, 4, Math.atan2(QIN.crossbow.w * 0.5, len), yaw);
    sched(g, QIN.crossbow.tele, () => {
      if (!alive()) return;
      bossMove(g, e, 0.2, end.x, end.z, 0, 0.02);
      addFx(g, FX.THRUST, sx, 1.4, sz, 0.45, len, yaw, 1, 3);
      bfx(g, BFX.QINWAVE, sx, 0, sz, 0.35, { x2: end.x, z2: end.z, d: 0, r: 1.6, y2: 2.2, c: 1 });
      sfx(g, "dash");
      sfx(g, "obs_slash");
      sfx(g, "qin_sword");
      const t = Math.max(0, Math.min(len, (p.x - sx) * ux + (p.z - sz) * uz));
      if (Math.hypot(p.x - (sx + ux * t), p.z - (sz + uz * t)) <= QIN.crossbow.w)
        sched(g, 0.2 * (t / (len || 1)), () => {
          if (alive()) qinHurt(g, QIN.crossbow.dmg, { pierce: true });
        });
    });
    wind = QIN.crossbow.tele + 0.6;
  } else if (pat === 5) {
    // CHI YOU: HALBERD FORM — SATU lompatan jelas ke tengah arena, hantam → 2 gelombang cincin melebar ke seluruh arena
    const H = QIN.halberd;
    V(0, 0, 0, 3.5, H.rise, 4);
    bossMove(g, e, H.rise, 0, 0, 6);
    qinReact(g, "HALBERD FORM — DASH MENEMBUS GELOMBANG!", 4, 1.6);
    const bands = [
      [1.5, 7],
      [7, 13],
      [13, 19],
      [19, 27],
    ] as const;
    for (let w = 0; w < H.waves; w++) {
      const t0 = H.rise + w * H.gap;
      bands.forEach(([inner, outer], k) => {
        const tk = t0 + 0.25 + k * H.step;
        V(2, 0, 0, outer, tk, 4, inner / outer);
        sched(g, tk, () => {
          if (!alive()) return;
          addFx(g, FX.RING, 0, 0.1, 0, 0.35, outer, 0, 1);
          if (k === 0) {
            addFx(g, FX.QUAKE, 0, 0.05, 0, 0.8, 8, 0, 1);
            addFx(g, FX.DOME, 0, 0, 0, 0.5, 6, 0, 1);
            g.shake = Math.max(g.shake, 0.9);
            sfx(g, "boom");
          }
          const dd = Math.hypot(p.x, p.z);
          if (dd >= inner && dd <= outer) qinHurt(g, H.dmg, { ground: true });
        });
      });
    }
    wind = H.rise + H.waves * H.gap + 0.5;
    q.tiredNext = true;
  } else if (pat === 6) {
    // SHI HUANG YAN-CUT — tebasan Kaisar Pertama: isi energi 3 dtk (kipas EMAS raksasa), tebas seluruh area depan
    const Y = QIN.yan,
      yaw = e.yaw,
      sx = e.x,
      sz = e.z;
    V(1, sx, sz, Y.r, Y.charge, 1, Y.ang, yaw);
    addFx(g, FX.SIGIL, sx, 0.1, sz, Y.charge, 4.5, 0, 1);
    addFx(g, FX.DOME, sx, 0, sz, Y.charge, 2.2, 0, 1);
    qinReact(g, "SHI HUANG YAN-CUT — LARI KE PUNGGUNG QIN!", 1, 2.4);
    sfx(g, "tele");
    sfx(g, "qin_gong");
    sched(g, Y.charge, () => {
      if (!alive()) return;
      addFx(g, FX.SLASH, sx, 1.4, sz, 0.55, 14, yaw, 1, 0);
      for (let k = -2; k <= 2; k++) {
        const a = yaw + k * (Y.ang / 2.5);
        addFx(g, FX.CRESCENT, sx, 1.2, sz, 0.7, 4.5, a, 1, Y.r * 0.9);
        bfx(g, BFX.QINWAVE, sx, 0, sz, 0.75, {
          x2: sx + Math.sin(a) * Y.r,
          z2: sz + Math.cos(a) * Y.r,
          d: 0,
          r: 5,
          y2: 6,
          c: 1,
        });
      }
      addFx(g, FX.BEAM, sx, 0, sz, 0.6, 1.4, 0, 1);
      puff(g, 1, sx, 1.5, sz, 60, 14);
      g.shake = 1.3;
      sfx(g, "holy_boom");
      sfx(g, "obs_slash");
      sfx(g, "qin_sword");
      if (inCone(sx, sz, yaw, Y.r, Y.ang)) qinHurt(g, Y.dmg, { pierce: true });
    });
    wind = Y.charge + 0.7;
    e.atkCd = 1.0;
    q.tiredNext = true;
  } else {
    // SOVEREIGN'S SKY-REND: SATU lompatan mengejar pemain (juga yang terbang), 3 tebasan di udara, hujam + pilar energi
    const S = QIN.skyrend,
      tx = p.x,
      tz = p.z;
    V(0, tx, tz, S.plungeR, S.air, 4);
    bossMove(g, e, S.air, tx, tz, 5.5);
    sfx(g, "wing");
    for (let i = 0; i < S.slashes; i++)
      sched(g, 0.4 + i * 0.27, () => {
        if (!alive()) return;
        const a = Math.atan2(p.x - e.x, p.z - e.z);
        addFx(
          g,
          FX.SLASH,
          e.x,
          Math.max(1.2, e.y + 1.2),
          e.z,
          0.28,
          S.slashR,
          a + (i % 2 ? -0.6 : 0.6),
          1,
          i % 2,
        );
        sfx(g, "obs_slash");
        if (Math.hypot(p.x - e.x, p.z - e.z) <= S.slashR) qinHurt(g, S.dmg); // anti-udara: tidak ada cek ketinggian
      });
    for (let k = 0; k < S.pillars; k++) {
      const a = (k / S.pillars) * TAU,
        px = tx + Math.cos(a) * S.pillarDist * 0.6,
        pz = tz + Math.sin(a) * S.pillarDist * 0.6;
      V(0, px, pz, S.pillarR, S.air + 0.35, 4);
      sched(g, S.air + 0.35, () => {
        if (!alive()) return;
        addFx(g, FX.BEAM, px, 0, pz, 0.6, 1.1, 0, 1);
        addFx(g, FX.DOME, px, 0, pz, 0.45, S.pillarR, 0, 1);
        if (Math.hypot(p.x - px, p.z - pz) <= S.pillarR) qinHurt(g, S.dmg);
      });
    }
    sched(g, S.air, () => {
      if (!alive()) return;
      // Pedang Goujian raksasa menancap + glyph emas + pilar cahaya + gelombang kejut
      bfx(g, BFX.GOUJIAN, e.x + Math.sin(e.yaw) * 1.2, 0, e.z + Math.cos(e.yaw) * 1.2, 2.2, {
        d: 0.02,
        r: 4.2,
        yaw: e.yaw,
        c: 1,
      });
      addFx(g, FX.SIGIL, e.x, 0.1, e.z, 1.4, S.plungeR, 0, 1);
      addFx(g, FX.DOME, e.x, 0, e.z, 0.6, S.plungeR, 0, 1);
      addFx(g, FX.RING, e.x, 0.1, e.z, 0.6, S.plungeR * 1.4, 0, 1);
      g.shake = 1.1;
      sfx(g, "holy_boom");
      sfx(g, "qin_sword");
      if (Math.hypot(p.x - e.x, p.z - e.z) <= S.plungeR) qinHurt(g, S.plungeDmg);
    });
    wind = S.air + 0.9;
  }
  e.wind = wind;
  sfx(g, "tele");
}

/** AI mob Persia baru (bukan lagi lompatan slime / lingkaran sihir lama) — tiap jenis punya
 *  jurus sendiri dengan telegraf jelas + efek skill HD seperti prajurit Tiongkok. true = mob ditangani di sini. */
function persiaMob(g: Game, e: Enemy, d: number, dt: number, sm: number): boolean {
  const p = g.p,
    alive = () => !e.dead && g.phase === "playing";
  const face = () => {
    e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
    return { ux: Math.sin(e.yaw), uz: Math.cos(e.yaw) };
  };
  const T = (
    shape: 0 | 1 | 2,
    x: number,
    z: number,
    r: number,
    dur: number,
    mul: number,
    ang = 0,
    yaw = e.yaw,
  ) => {
    if (g.tele.length < 22)
      g.tele.push({
        shape,
        x,
        z,
        yaw,
        r,
        ang,
        t: 0,
        dur,
        dmg: e.atk * mul,
        c: 7,
        elite: e.elite,
        owner: e.id,
      });
  };
  const lunge = (dist: number) => {
    const { ux, uz } = face();
    const b = constrainTerrain(g.wave, e.x + ux * dist, e.z + uz * dist);
    e.x = b.x;
    e.z = b.z;
  };
  e.atkCd -= dt * sm;
  e.y = e.kind === 3 ? 1.5 + Math.sin(g.time * 3 + e.id) * 0.35 : 0;
  if (e.wind > 0) {
    e.wind -= dt * sm;
    if (e.wind <= 0 && e.attack === 1) {
      // tebasan/tusukan jarak dekat selesai ancang-ancang
      e.attack = -1;
      const { ux, uz } = face();
      if (e.kind === 0) addFx(g, FX.THRUST, e.x, 1.2, e.z, 0.3, 3.2, e.yaw, 7, 3);
      else if (e.kind === 4) {
        addFx(g, FX.QUAKE, e.x + ux * 1.6, 0.05, e.z + uz * 1.6, 0.6, 3.4, 0, 7);
        addFx(g, FX.RING, e.x + ux * 1.6, 0.1, e.z + uz * 1.6, 0.4, 3.6, 0, 7);
        g.shake = Math.max(g.shake, 0.35);
      } else addFx(g, FX.SLASH, e.x + ux * 0.9, 1.1, e.z + uz * 0.9, 0.3, 2.2, e.yaw, 7, e.id % 2);
      sfx(g, e.kind === 4 ? "boom" : "obs_slash");
      const reach = e.r + (e.kind === 0 ? 2.4 : 1.6);
      if (d < reach && Math.abs(angDiff(Math.atan2(p.x - e.x, p.z - e.z), e.yaw)) < 1.1)
        hurt(g, e.atk * (e.kind === 4 ? 1.2 : 0.9), e.kind !== 3);
      e.atkCd = 1.1 + rnd() * 0.8;
    }
    return true;
  }
  face();
  const keep = e.kind === 5 ? [7, 11] : e.kind === 3 ? [5, 10] : null;
  if (keep) {
    if (d > keep[1]! || d < keep[0]!) {
      const dir = d > keep[1]! ? 1 : -0.7;
      e.x += Math.sin(e.yaw) * e.speed * sm * dt * dir;
      e.z += Math.cos(e.yaw) * e.speed * sm * dt * dir;
      e.anim += dt * sm;
    } else {
      e.x += Math.cos(e.yaw) * e.speed * 0.35 * sm * dt * (e.id % 2 ? 1 : -1);
      e.z -= Math.sin(e.yaw) * e.speed * 0.35 * sm * dt * (e.id % 2 ? 1 : -1);
      e.anim += dt * sm * 0.5;
    }
  } else {
    const reach = e.r + (e.kind === 0 ? 1.8 : 1.0);
    if (d > reach) {
      e.x += Math.sin(e.yaw) * e.speed * sm * dt;
      e.z += Math.cos(e.yaw) * e.speed * sm * dt;
      e.anim += dt * sm;
    }
  }
  if (e.atkCd > 0) return true;
  const busy = g.tele.length >= 18;
  if (e.kind === 0) {
    // IMMORTAL TOMBAK: tusukan menerjang lurus 7 m (garis emas) / tusukan dekat
    if (d > 3.2 && d < 9 && !busy && rnd() < 0.55) {
      T(1, e.x, e.z, 7.5, 0.75, 0.9, 0.13);
      const self = e;
      sched(g, 0.72, () => {
        if (!alive()) return;
        lunge(4.8);
        addFx(g, FX.THRUST, self.x, 1.2, self.z, 0.35, 5, self.yaw, 7, 3);
        puff(g, 7, self.x, 0.4, self.z, 12, 6);
        sfx(g, "dash");
      });
      e.wind = 1.0;
      e.atkCd = 3.2 + rnd();
      e.attack = 2;
    } else if (d <= e.r + 2.6) {
      e.attack = 1;
      e.wind = 0.5;
    }
  } else if (e.kind === 1) {
    // IMMORTAL AKINAKES: serbuan perisai (bash + dorong) lalu tebasan silang
    if (d > 3.5 && d < 9 && !busy && rnd() < 0.4) {
      T(1, e.x, e.z, 6.5, 0.6, 0.85, 0.22);
      const self = e;
      sched(g, 0.58, () => {
        if (!alive()) return;
        lunge(Math.min(5, Math.max(0, Math.hypot(p.x - self.x, p.z - self.z) - 1.2)));
        addFx(g, FX.RING, self.x, 1.0, self.z, 0.3, 2.2, 0, 7);
        addFx(g, FX.SLASH, self.x, 1.2, self.z, 0.3, 2.6, self.yaw + 0.6, 7, 0);
        sched(g, 0.18, () => {
          if (alive()) addFx(g, FX.SLASH, self.x, 1.2, self.z, 0.3, 2.6, self.yaw - 0.6, 7, 1);
        });
        puff(g, 7, self.x, 0.6, self.z, 14, 6);
        sfx(g, "obs_slash");
      });
      e.wind = 1.0;
      e.atkCd = 3 + rnd();
      e.attack = 2;
    } else if (d <= e.r + 1.6) {
      e.attack = 1;
      e.wind = 0.38;
    }
  } else if (e.kind === 3) {
    // SIMURGH: kipasan 5 bulu api (kerucut) / menukik api lurus
    if (busy) return true;
    if (rnd() < 0.55) {
      T(1, e.x, e.z, 10, 0.8, 0.8, 0.32);
      bfx(g, BFX.FEATHER, e.x, 1.4, e.z, 1.6, { d: 0.8, r: 10, yaw: e.yaw, c: 4 });
      e.wind = 1.0;
    } else {
      const { ux, uz } = face(),
        len = Math.min(12, d + 4);
      T(1, e.x, e.z, len, 0.85, 1.0, 0.12);
      const self = e;
      sched(g, 0.85, () => {
        if (!alive()) return;
        addFx(g, FX.THRUST, self.x, 1.2, self.z, 0.45, len, self.yaw, 4, 3);
        for (let k = 1; k <= 4; k++)
          puff(g, 4, self.x + (ux * len * k) / 4, 0.8, self.z + (uz * len * k) / 4, 8, 5);
        const b = constrainTerrain(g.wave, self.x + ux * len, self.z + uz * len);
        self.x = b.x;
        self.z = b.z;
        sfx(g, "wing");
      });
      e.wind = 1.2;
    }
    e.atkCd = 3 + rnd() * 1.2;
    e.attack = 2;
    sfx(g, "tele");
  } else if (e.kind === 4) {
    // HOMA SENTINEL: hentakan gempa kipas emas di depan / tinju dekat
    if (d < 7 && !busy && rnd() < 0.6) {
      T(1, e.x, e.z, 6, 0.95, 1.3, 0.7);
      const self = e;
      sched(g, 0.95, () => {
        if (!alive()) return;
        const ux = Math.sin(self.yaw),
          uz = Math.cos(self.yaw);
        addFx(g, FX.QUAKE, self.x + ux * 3, 0.05, self.z + uz * 3, 0.9, 5, 0, 7);
        addFx(g, FX.RING, self.x + ux * 2, 0.1, self.z + uz * 2, 0.5, 5, 0, 7);
        puff(g, 7, self.x + ux * 3, 0.5, self.z + uz * 3, 24, 8);
        g.shake = Math.max(g.shake, 0.5);
        sfx(g, "boom");
      });
      e.wind = 1.25;
      e.atkCd = 3.4 + rnd();
      e.attack = 2;
      sfx(g, "tele");
    } else if (d <= e.r + 1.4) {
      e.attack = 1;
      e.wind = 0.8;
    }
  } else {
    // SAND WRAITH: pusaran pasir di bawah pemain / 3 bola pasir beruntun
    if (busy || d > 16) return true;
    if (rnd() < 0.5) {
      T(0, p.x, p.z, 2.8, 1.0, 1.0);
      bfx(g, BFX.GEYSER, p.x, 0, p.z, 1.9, { d: 1.0, r: 2.4, c: 7 });
    } else {
      for (let i = 0; i < 3; i++) {
        const a = rnd() * TAU,
          r = i ? 2 + rnd() * 2.5 : 0,
          x = p.x + Math.cos(a) * r,
          z = p.z + Math.sin(a) * r;
        T(0, x, z, 2.0, 0.8 + i * 0.25, 0.7);
        bfx(g, BFX.METEOR, x, 0, z, 1.3 + i * 0.25, { d: 0.8 + i * 0.25, r: 0.8, c: 7 });
      }
    }
    e.wind = 0.8;
    e.atkCd = 3 + rnd() * 1.4;
    e.attack = 2;
    sfx(g, "tele");
  }
  return true;
}

function bossAI(g: Game, e: Enemy, d: number, dt: number, sm: number) {
  if (e.boss === ENKIDU_BOSS) {
    enkiduAI(g, e, d, dt, sm);
    return;
  }
  if (e.boss === KING_BOSS) {
    kingAI(g, e, d, dt, sm);
    return;
  }
  if (e.boss >= 3) {
    worldBossAI(g, e, d, dt, sm);
    return;
  }
  miniBossAI(g, e, d, dt, sm);
}

// step
export function step(g: Game, inp: Input, dtRaw: number) {
  const was = g.phase;
  stepInner(g, inp, dtRaw);
  // PASIF Heracles "God Hand": damage fatal apa pun (serangan, skill boss, nuke) → bangkit kembali bila nyawa masih ada
  if (was === "playing" && g.phase === "dead") hercGodHand(g);
}
function stepInner(g: Game, inp: Input, dtRaw: number) {
  const real = Math.min(dtRaw, 0.05);
  if (g.practice?.auto && g.phase === "playing") gilAutopilot(g, inp, real);
  g.impactCd = max0(g.impactCd - real);
  if (g.phase === "playing" && g.hitstop > 0) {
    g.hitstop = max0(g.hitstop - real);
    // REVISI v40: tekan R (Shadow Blink Thrust) saat hit-stop tidak hilang — disimpan & dikeluarkan sesudahnya
    if (inp.skill2 && g.firman.shadow?.stab) g.firman.shadow.stab.q = true;
    return;
  }
  const dt = real * (g.phase === "playing" && g.slowmo > 0 ? GIL_Q.slowScale : 1);
  // stun counter Qin (2 dtk) — hero tak bisa menyerang/skill/ulti/dash selama terpental & pusing
  // REVISI v29: di DALAM RUMAH pribadi semua serangan/skill/ulti/dash dimatikan (dulu skill berpindah/terjang melempar
  //  pemain menembus dinding kantong rumah → terlempar jauh ke padang pasir)
  const inHome = !!g.explore && (g.civic?.home ?? 0) > 0;
  const stunnedByQin =
    inHome || (g.phase === "playing" && ((g.qin?.stunT ?? 0) > 0 || regionStunned(g)));
  const skill = inp.skill && !stunnedByQin;
  const burst = inp.burst && !stunnedByQin;
  const skill2 = inp.skill2 && !stunnedByQin;
  const skill3 = !!inp.skill3 && !stunnedByQin;
  const skill4 = !!inp.skill4 && !stunnedByQin;
  const skill5 = !!inp.skill5 && !stunnedByQin;
  const loversIn = !!inp.lovers && !stunnedByQin;
  const shadowIn = !!inp.shadow && !stunnedByQin;
  const dash = inp.dash && !stunnedByQin;
  if (stunnedByQin) inp.attack = false;
  g.exSkill = !!g.explore && (skill || burst || skill2 || skill3 || skill4 || skill5);
  g.civicAtk = !!g.explore && inp.attack;
  let sw = inp.switchTo;
  inp.skill = inp.burst = inp.dash = false;
  inp.skill2 = false;
  inp.skill3 = false;
  inp.skill4 = false;
  inp.skill5 = false;
  inp.lovers = false;
  inp.shadow = false;
  inp.switchTo = -1;
  for (const f of g.fx) f.t += dt;
  for (const b of g.bfx) b.t += dt;
  if (g.bfx.some((b) => b.t >= b.dur)) g.bfx = g.bfx.filter((b) => b.t < b.dur);
  for (const n of g.nums) n.t += dt;
  if (g.nums.some((n) => n.t >= DMG_NUM_LIFE)) g.nums = g.nums.filter((n) => n.t < DMG_NUM_LIFE);
  if (g.fx.some((f) => f.t >= f.dur)) g.fx = g.fx.filter((f) => f.t < f.dur);
  g.shake *= Math.exp(-5 * dt);
  if (g.practice && g.phase === "dead") practiceDefeat(g);
  if (g.phase !== "playing") return;
  g.slowmo = max0(g.slowmo - real);
  g.time += dt;
  for (const reaction of g.reactions) reaction.t -= dt;
  g.reactions = g.reactions.filter((r) => r.t > 0);
  const p = g.p;

  const blessing = g.enemies.some((enemy) => enemy.kind === 2 && !enemy.dead && !enemy.eliteMini);
  const recharge = blessing ? BOSS_BLESSING.cooldown : 1;
  if (blessing) heal(g, g.maxHp * BOSS_BLESSING.regen * dt);
  g.switchCd = max0(g.switchCd - dt);
  for (const [i, h] of g.heroes.entries()) {
    const cdDt = i === 4 ? dt * (g.practice ? PRACTICE.gilCd : 1) : dt * recharge;
    h.eCd = max0(h.eCd - cdDt);
    h.qCd = max0(h.qCd - cdDt);
    h.rCd = max0(h.rCd - cdDt);
    h.tCd = max0((h.tCd ?? 0) - cdDt);
    h.fCd = max0((h.fCd ?? 0) - cdDt);
    h.eT = max0(h.eT - dt);
    h.qT = max0(h.qT - dt);
  }
  p.dashCd = max0(p.dashCd - dt);
  p.iframe = max0(p.iframe - dt);
  p.hurtT = max0(p.hurtT - dt);
  p.atkT = max0(p.atkT - dt);
  p.comboT = max0(p.comboT - dt);
  p.castT = max0(p.castT - dt);
  g.banner.t = max0(g.banner.t - dt);
  if (g.arthurBuffT) g.arthurBuffT = max0(g.arthurBuffT - dt);
  if (g.arthurSpeedT) g.arthurSpeedT = max0(g.arthurSpeedT - dt);
  if (g.ghostRage) g.ghostRage = max0(g.ghostRage - dt);
  if (g.ghostCurse) {
    // rintihan hantu terus terdengar sepanjang ulti Ghost (Kutukan Darah), tiap ±1.3 dtk
    const before = g.ghostCurse;
    g.ghostCurse = max0(g.ghostCurse - dt);
    if (g.ghostCurse > 0.4 && Math.floor(before / 1.3) !== Math.floor(g.ghostCurse / 1.3))
      sfx(g, "ghost_haunt");
  }
  if (g.ghostBowT) g.ghostBowT = max0(g.ghostBowT - dt);
  // Seal Thirteen: jendela 3 detik untuk dash ke-2 & ke-3, lewat itu cooldown jalan
  if (g.arthurSealT) {
    g.arthurSealT = max0(g.arthurSealT - dt);
    if (g.arthurSealT <= 0 && g.arthurSealN) {
      g.arthurSealN = 0;
      const ah = g.heroes[5];
      if (ah) ah.rCd = Math.max(ah.rCd, (HEROES[5]?.rCd ?? 8) - 3);
    }
  }
  // Excalibur: selama ulti Arthur terkunci di tempat (tidak bisa jalan/geser/ganti hero)
  g.loversCd = max0(g.loversCd - dt);
  if (loversIn && !g.explore) startLovers(g);
  // REVISI v38: tombol wujud bayangan Firman (V)
  if (shadowIn) shadowToggle(g);
  const arthurLocked =
    (g.active === 5 && (g.heroes[5]?.qT ?? 0) > 0) ||
    (g.active === FIRMAN_HERO && !!g.firman.jet) ||
    (g.active === FIRMAN_HERO && (!!g.firman.shadow?.atomic || (!!g.firman.shadow?.blink && !g.firman.shadow.blink.done))) ||
    !!g.lovers ||
    xbalBusy(g) ||
    hercBusy(g);
  // Ali berlutut menancapkan Zulfikar selama taunt: diam di tempat (tetap bisa ganti hero)
  const aliPlanted = g.active === ALI_HERO && !!g.taunt;

  // Ganti hero: permintaan yang datang saat cooldown / animasi terkunci DISIMPAN sebentar (bukan dibuang),
  // jadi tombol hero tidak terasa "macet" — hero langsung berganti begitu boleh.
  // REVISI v30: KUNCI MC — selama Jelajah & aktivitas kota Uruk karakter aktif selalu FIRMAN (ganti hero ditolak)
  if (g.explore) {
    if (sw >= 0 && sw !== FIRMAN_HERO) g.banner = { text: FIRMAN_ONLY_TEXT.toUpperCase(), t: 1.6 };
    sw = -1;
    g.switchQ = null;
    g.active = urukHero(g.active, true);
  }
  if (sw >= 0) {
    if (g.heroLocked[sw])
      g.banner = { text: `GILGAMESH TERKUNCI — TAKLUKKAN LANTAI ${SECRET_STAGE}`, t: 1.6 };
    else if (sw < HEROES.length && (g.party.length === 0 || g.party.includes(sw)))
      g.switchQ = sw === g.active ? null : { i: sw, t: 1.4 };
  }
  if (g.switchQ) {
    g.switchQ.t -= dt;
    const want = g.switchQ.i;
    if (g.switchQ.t <= 0 || want === g.active || g.heroLocked[want]) g.switchQ = null;
    else if (g.switchCd <= 0 && !g.ea && !arthurLocked) {
      g.switchQ = null;
      const cur = g.heroes[g.active];
      if (cur && (g.active === 0 || g.active === 2)) cur.eT = 0;
      g.active = want;
      g.switchCd = SWITCH_CD;
      p.atkStep = 0;
      p.atkT = 0;
      p.castT = 0;
      p.comboT = 0;
      sfx(g, "switch");
      puff(g, [0, 1, 2, 3, 1, 5, 6, 7, 9, 10, 11, 12][want] ?? 0, p.x, p.y + 1, p.z, 30, 7);
    }
  }
  const h = g.heroes[g.active];
  if (!h) return;
  const qinGround = (g.qin?.groundT ?? 0) > 0; // Tortoise Ripple menjatuhkan hero yang terbang
  const flying = (g.active === 0 || g.active === 2) && h.eT > 0 && !qinGround;
  if (g.anaSky && g.anaSky > 0) g.anaSky = Math.max(0, g.anaSky - dt);
  if (g.anaLunge && g.anaLunge.t > 0) {
    const ld = Math.min(dt, g.anaLunge.t);
    const q = constrainTerrain(g.wave, p.x + g.anaLunge.vx * ld, p.z + g.anaLunge.vz * ld);
    p.x = q.x;
    p.z = q.z;
    g.anaLunge.t -= ld;
    if (g.anaLunge.t <= 0) g.anaLunge = null;
  }
  const anaUp = g.active === 0 && (g.anaSky ?? 0) > 0;
  const flyY = qinGround
    ? 0
    : anaUp
      ? ANA_COMBO.bow.sky
      : g.active === 4 && g.gilBreak
        ? GIL_T.height
        : g.active === 4 && g.gilEaSk
          ? GIL_EA_SK.e.hover * (g.gilEaSk.k === 0 ? 1 : 1.5)
          : g.active === 4 && g.gate
            ? GIL_E.hover
            : g.active === 4 && g.gobWall
              ? GIL_F.hover
              : flying
                ? g.active === 0
                  ? 1.3
                  : 2.4
                : 0;
  // penutup busur Anastasya melesat lebih tinggi & cepat ke langit
  // lantai bisa lebih tinggi dari 0 (tangga ziggurat, jembatan, aula istana)
  const gY = g.explore ? (g.exploreY ?? 0) : 0;
  if (!g.plunge && !g.ea && !xbalBusy(g) && !(g.active === HERC_HERO && g.herc.nine))
    // saat menjelajah, kaki mengejar lantai/tangga jauh lebih cepat → karakter tidak tampak tenggelam saat menaiki tangga istana
    p.y +=
      (flyY + gY - p.y) *
      (1 - Math.exp(-(anaUp ? 10 : g.explore && flyY === 0 ? 16 : gY < p.y - 0.5 ? 9 : 6) * dt));
  if (!flying && !g.ea && p.y < gY + 0.02) p.y = gY;
  // Anastasya's permafrost aura: anything that comes close freezes (a boss is slowed)
  const frost = g.active === 0 && h.eT > 0;
  if (frost) {
    for (const e of g.enemies) {
      if (
        e.dead ||
        e.spawnT > 0 ||
        d2(p.x, p.z, e.x, e.z) > (ANA_E.auraR + e.r) * (ANA_E.auraR + e.r)
      )
        continue;
      if (e.kind === 2) e.slowT = Math.max(e.slowT, 1);
      else e.freezeT = Math.max(e.freezeT, ANA_E.auraFreeze);
    }
  }
  for (const f of g.fx) {
    if (f.kind !== FX.SIGIL || !f.v) continue;
    f.x = p.x;
    f.z = p.z;
    // v 1: Anastasya's permafrost aura; v 2: a hero's own skill circle (c is the hero), gone when they swap out
    if (f.v === 1 ? !frost : f.v === 3 ? g.orbsT <= 0 : g.active !== f.c || h.eT <= 0) f.t = f.dur;
  }

  // movement, relative to the camera
  const exOx = p.x,
    exOz = p.z;
  let mx = inp.mx;
  let my = inp.my;
  const ml = Math.hypot(mx, my);
  if (ml > 1) {
    mx /= ml;
    my /= ml;
  }
  g.camYaw = inp.camYaw;
  const fX = -Math.sin(inp.camYaw);
  const fZ = -Math.cos(inp.camYaw);
  const wx = fX * my - fZ * mx;
  const wz = fZ * my + fX * mx;
  const qinStun = (g.qin?.stunT ?? 0) > 0 || regionStunned(g) || regionRooted(g);
  const clashLock = (g.practice?.clash?.ph ?? 0) > 0;
  const bound =
    (g.king?.enkidu?.bind ?? 0) > 0 ||
    (g.king?.hunt?.bind ?? 0) > 0 ||
    qinStun ||
    (g.practice?.bindT ?? 0) > 0 ||
    (!!g.explore && !!g.civicLock) ||
    clashLock;
  // selama Enkidu → Tembok Babylon (F) Gilgamesh DIAM di tempat (tidak bisa jalan/dash)
  const gilPlanted = g.active === 4 && (!!g.gobWall || g.gilEaSk?.k === 0);
  p.moving = ml > 0.1 && !arthurLocked && !bound && !aliPlanted && !gilPlanted;
  const arthurE = g.active === 5 && h.eT > 0;
  if (dash && p.dashCd <= 0 && !g.ea && !arthurLocked && !bound && !aliPlanted && !gilPlanted) {
    const l = Math.hypot(wx, wz);
    p.dx = p.moving ? wx / l : Math.sin(p.yaw);
    p.dz = p.moving ? wz / l : Math.cos(p.yaw);
    p.yaw = Math.atan2(p.dx, p.dz);
    p.dashT = DASH.dur;
    p.dashCd = DASH.cd * (blessing ? BOSS_BLESSING.dash : 1);
    p.iframe = Math.max(p.iframe, DASH.iframe);
    p.atkT = 0;
    // REVISI v40: Sovereign of the Obsidian Night (T) aktif → dash jadi TELEPORT bayangan
    // REVISI v66: Heracles nyawa tinggal 1 (mode mengamuk) → dash jadi TELEPORT
    if (!shadowDashBlink(g) && !hercDashBlink(g)) {
      puff(g, 6, p.x, p.y + 1, p.z, 14, 3);
      sfx(g, "dash");
    }
  }
  // REVISI v28: Jelajah — sedang kerja / mancing / duduk / tidur / ditahan penjaga → dash yang berjalan langsung berhenti
  if (g.explore && g.civicLock && p.dashT > 0) p.dashT = 0;
  if (p.dashT > 0) {
    p.dashT -= dt;
    p.x += p.dx * DASH.speed * dt;
    p.z += p.dz * DASH.speed * dt;
  } else if (p.moving && !g.ea) {
    const sp =
      MOVE_SPEED *
      (blessing ? BOSS_BLESSING.move : 1) *
      (p.atkT > 0 ? 0.45 : 1) *
      (arthurE ? 0.3 : 1) *
      (flying ? 1.15 : 1) *
      (g.active === FIRMAN_HERO && (g.firman.shadow?.odT ?? 0) > 0 ? SH.od.move : 1) *
      ((g.arthurSpeedT ?? 0) > 0 ? 1 + ARTHUR_E.speedBuff : 1) *
      ((g.qin?.slowT ?? 0) > 0 ? QIN.ripple.slow : 1);
    p.x += wx * sp * dt;
    p.z += wz * sp * dt;
    if (p.atkT <= 0 && !arthurE)
      p.yaw += angDiff(Math.atan2(wx, wz), p.yaw) * (1 - Math.exp(-14 * dt));
  }
  const boundedPlayer = constrainTerrain(g.wave, p.x, p.z);
  p.x = boundedPlayer.x;
  p.z = boundedPlayer.z;
  // REVISI v28: duduk di kursi / berbaring di kasur dalam rumah → posisi & tinggi dikunci (tidak dihitung ulang dari lantai)
  const civRest = !!g.explore && !!g.civic && g.civic.mode !== "walk" && g.civic.home > 0;
  if (civRest) {
    p.x = exOx;
    p.z = exOz;
  } else if (g.explore) {
    // tembok, rumah, kanal & sungai menahan langkah; tangga bisa dinaiki
    // REVISI v28: langkah dipecah per ≤0.45 m (dash 27 m/dtk tidak lagi menembus pagar/tembok tipis saat FPS turun);
    //  dash yang menabrak tembok/bangunan berhenti rapi di titik tabrakan
    const tx = p.x,
      tz = p.z,
      len = Math.hypot(tx - exOx, tz - exOz),
      n = Math.min(8, Math.max(1, Math.ceil(len / 0.45)));
    let cx = exOx,
      cz = exOz,
      hit = false;
    // REVISI v38 PASIF WUJUD BAYANGAN: di udara / di atas atap → tembok & rumah tidak menahan (terbang melewatinya)
    const airborne = shadowFly(g, inp, dt);
    if (airborne) {
      cx = tx;
      cz = tz;
    } else for (let i = 1; i <= n; i++) {
      const wx2 = exOx + ((tx - exOx) * i) / n,
        wz2 = exOz + ((tz - exOz) * i) / n;
      const [ex, ez] = exploreStep(cx, cz, wx2, wz2, g.exploreY ?? 0);
      if (Math.abs(ex - wx2) + Math.abs(ez - wz2) > 0.02) hit = true;
      cx = ex;
      cz = ez;
      if (hit && p.dashT > 0) break;
    }
    p.x = cx;
    p.z = cz;
    if (hit && p.dashT > 0) p.dashT = 0;
    // pijakan mengikuti lereng tangga secara menerus (bordes/teras = bidang datar terkunci)
    // REVISI v26: diusir Gilgamesh → kota tertutup 5 menit (didorong ke luar tembok)
    const bp = g.civic ? civicBanPush(g.civic, p.x, p.z, Date.now()) : null;
    if (bp) {
      p.x = bp[0];
      p.z = bp[1];
      if ((g.banner?.t ?? 0) <= 0.2)
        g.banner = { text: "GERBANG URUK TERTUTUP UNTUKMU — TUNGGU HITUNG MUNDUR", t: 1.6 };
    }
    // REVISI v27: istana dijaga ketat — tanpa izin (urusan Siduri / dipanggil Raja) penjaga menahan langkah naik
    const pp = airborne ? null : civicPalacePush(g.civic, p.x, p.z);
    if (pp) {
      p.x = pp.to[0];
      p.z = pp.to[1];
      if (pp.say) g.banner = { text: PALACE_BLOCK_TEXT, t: 2 };
    }
    // REVISI v29: pengaman rumah — bila status di dalam rumah tetapi posisi keluar dari kantong ruangnya (didorong
    //  efek/skill), kembalikan ke titik muncul di dalam pintu, bukan ke padang pasir
    if (inHome) {
      const H = HOMES[(g.civic!.home | 0) - 1];
      if (H && homeAt(p.x, p.z) !== H) {
        const [hx, hz] = homeWorld(H, H.spawn.u, H.spawn.v);
        p.x = hx;
        p.z = hz;
        p.dashT = 0;
      }
    }
    const ry = exploreRideY(p.x, p.z);
    if (airborne && g.firman.shadow) g.exploreY = g.firman.shadow.alt;
    else if (ry < 1e3) g.exploreY = Math.max(0, Math.min(60, ry));
    if (!airborne && g.firman.shadow && ry < 1e3) {
      g.firman.shadow.sx = p.x;
      g.firman.shadow.sz = p.z;
      g.firman.shadow.sy = g.exploreY ?? 0;
    }
  } else if (g.firman.shadow) g.firman.shadow.air = false;

  // Ghost: ganti senjata kapan saja (termasuk saat dash / menyerang)
  if (g.active === GHOST_HERO && skill2 && h.rCd <= 0) ghostSwap(g, h);
  if (p.dashT <= 0 && !g.ea && !arthurLocked && !qinStun && !clashLock) {
    // Firman mode Pedang Hitam: E & R terkunci
    const firmanLock = g.active === FIRMAN_HERO && g.firman.swordT > 0;
    // saat Pedang Hitam dihunus SEMUA skill lain terkunci (E, R, T, termasuk ultimate Q)
    if (firmanLock && (skill || skill2 || skill3 || skill4 || burst))
      g.banner = {
        text: `SKILL TERKUNCI — MODE PEDANG HITAM ${Math.ceil(g.firman.swordT)} DTK`,
        t: 0.9,
      };
    if (g.active === FIRMAN_HERO && g.firman.shadow?.on)
      shadowDispatch(g, h, inp, skill, skill2, skill3, skill4, burst, skill5);
    else if (firmanLock) {
      if (inp.attack && p.atkT <= 0 && p.castT <= 0) doAttack(g);
    } else if (g.active === RUKKHA_HERO && skill2 && h.rCd <= 0) {
      rukkhaGrass(g, h);
      heroVoice(g, "e");
    } else if (g.active === RUKKHA_HERO && skill3 && h.tCd <= 0) {
      rukkhaVines(g, h);
      heroVoice(g, "e");
    } else if (g.active === FIRMAN_HERO && skill2 && h.rCd <= 0) firmanGrimoire(g, h);
    else if (g.active === FIRMAN_HERO && skill3 && h.tCd <= 0) firmanSword(g, h);
    else if (g.active === XBAL_HERO && skill2 && h.rCd <= 0) xbalBeam(g, h);
    else if (g.active === XBAL_HERO && skill3 && h.tCd <= 0) xbalKick(g, h);
    else if (g.active === HERC_HERO && skill2 && h.rCd <= 0 && !hercBusy(g)) hercGuard(g, h);
    else if (g.active === HERC_HERO && skill3 && h.tCd <= 0) hercRage(g, h);
    else if (g.active === HERC_HERO && hercBusy(g)) {
      /* Heracles sedang menerjang / Nine Lives / bangkit: input lain ditahan */
    } else if (g.active === 0 && skill2 && h.rCd <= 0) anaCrown(g, h);
    else if (g.active === 1 && skill2 && h.rCd <= 0) rinJudgment(g, h);
    else if (g.active === 2 && skill2 && h.rCd <= 0) capGlacier(g, h);
    else if (g.active === 3 && skill2 && h.rCd <= 0) pierroPrison(g, h);
    else if (g.active === 4 && skill2 && h.rCd <= 0) gilMerodach(g, h);
    else if (g.active === 4 && skill3 && h.tCd <= 0 && !g.gilBreak && !g.gilEaSk)
      gilBreakCast(g, h);
    else if (
      g.active === 4 &&
      skill4 &&
      (h.fCd ?? 0) <= 0 &&
      g.gilEaKey &&
      !g.gilEaSk &&
      !g.gilBreak
    )
      gilEaSkF(g, h);
    else if (g.active === 4 && skill4 && (h.fCd ?? 0) <= 0 && !g.gilEaKey && !g.gobWall)
      gilWallCast(g, h);
    else if (g.active === 5 && skill2 && h.rCd <= 0) arthurSeal(g);
    else if (burst && g.active === 5 && h.qCd <= 0 && (g.arthurSeals ?? 0) < ARTHUR_SEAL.need) {
      // Excalibur masih tersegel: kumpulkan 13 segel dengan Seal Thirteen (R)
      g.banner = {
        text: `EXCALIBUR TERSEGEL — ${g.arthurSeals ?? 0}/${ARTHUR_SEAL.need} SEGEL (PAKAI SEAL THIRTEEN)`,
        t: 1.3,
      };
    } else if (burst && g.active === 4 && h.qCd <= 0 && !g.gilEaKey) {
      g.banner = { text: "ENUMA ELISH TERKUNCI — LEPASKAN RAUNGAN EA (T) DULU", t: 1.3 };
    } else if (burst && g.active === 4 && h.qCd <= 0 && !gilEaReady(g)) {
      g.banner = {
        text: `ENERGI EA ${Math.floor(((g.gilEaEnergy ?? 0) / GIL_EA.max) * 100)}% — SERANG DENGAN EA SAMPAI PENUH`,
        t: 1.3,
      };
    } else if (burst && h.qCd <= 0) {
      doBurst(g);
      heroVoice(g, "q");
    } else if (skill && g.active === 2 && h.eT > 0 && !g.plunge) {
      const target = aimPoint(g, 5);
      g.plunge = { t: CAP_E.plungeTime, x: target.x, z: target.z, height: Math.max(p.y, 2.4) };
      h.eT = 0;
      p.castT = CAP_E.plungeTime;
      p.iframe = CAP_E.plungeTime + 0.3;
      p.atkT = 0;
      addFx(g, FX.SIGIL, target.x, 0, target.z, CAP_E.plungeTime, CAP_E.plungeR, 0, 2);
      sfx(g, "obs_slash");
    } else if (skill && h.eCd <= 0) {
      doSkill(g);
      heroVoice(g, "e");
      // Akasha Blessing (ulti Rukkhadevata): cooldown E hero aktif −2 dtk
      if (g.rukkha.akasha) h.eCd = Math.max(0.6, h.eCd - RUKKHA.q.eCdCut);
    } else if (inp.attack && p.atkT <= 0 && p.castT <= 0 && !aliPlanted) doAttack(g);
  }

  gilUpdate(g, dt, real);
  aliUpdate(g, dt);
  rukkhaUpdate(g, dt);
  rukkhaExtraUpdate(g, dt);
  firmanUpdate(g, dt);
  shadowUpdate(g, dt);
  xbalUpdate(g, dt);
  hercUpdate(g, dt);
  loversUpdate(g, dt);

  // Capitano E2: an aimed, invulnerable plunge, followed by one real ground impact.
  const plunge = g.plunge;
  if (plunge) {
    plunge.t -= dt;
    const progress = 1 - Math.max(0, plunge.t) / CAP_E.plungeTime;
    p.x += (plunge.x - p.x) * (1 - Math.exp(-10 * dt));
    p.z += (plunge.z - p.z) * (1 - Math.exp(-10 * dt));
    p.y = plunge.height * (1 - progress * progress);
    if (plunge.t <= 0) {
      p.x = plunge.x;
      p.z = plunge.z;
      p.y = 0;
      areaDamage(g, p.x, p.z, CAP_E.plungeR, CAP_E.plunge, { freeze: 2, cap: true, c: 2 });
      for (const e of g.enemies)
        if (d2(p.x, p.z, e.x, e.z) < CAP_E.plungeR ** 2) e.wind = Math.max(e.wind, 1);
      addFx(g, FX.ERUPTION, p.x, 0, p.z, 0.7, 5, p.yaw, 2);
      addFx(g, FX.RING, p.x, 0.1, p.z, 0.7, CAP_E.plungeR, 0, 0);
      addFx(g, FX.OBSPIKES, p.x, 0, p.z, 1.4, 0.75, p.yaw, 2);
      puff(g, 0, p.x, 0.4, p.z, 50, 11);
      g.shake = 0.9;
      sfx(g, "obs_boom");
      g.plunge = null;
    }
  }
  g.rinCritT = max0((g.rinCritT ?? 0) - dt);
  g.anaCrownT = max0((g.anaCrownT ?? 0) - dt);
  // ARENA BEKU off-field — mob/elite terkunci es, boss diperlambat berat, tick Cryo tiap detik
  if ((g.anaFrostT ?? 0) > 0) {
    const F = ANA_R.frost;
    g.anaFrostT = max0((g.anaFrostT ?? 0) - dt);
    g.anaFrostTick = (g.anaFrostTick ?? 0) - dt;
    const tick = g.anaFrostTick <= 0;
    if (tick) g.anaFrostTick += F.tick;
    for (const e of g.enemies) {
      if (e.dead || e.spawnT > 0) continue;
      if (e.kind === 2) e.slowT = Math.max(e.slowT, 0.3);
      else e.freezeT = Math.max(e.freezeT, 0.3);
      if (tick) {
        damage(g, e, F.dmg, { c: 0, source: 0, reaction: false });
        if (rnd() < 0.5) addFx(g, FX.ICESHATTER, e.x, 0, e.z, 0.7, 0.8 + e.r * 0.6, rnd() * TAU, 0);
      }
    }
  }
  // Rinnedottir: healing is continuous, independent of enemies and the active hero.
  if (g.orbsT > 0) {
    const healDt = Math.min(dt, g.orbsT);
    heal(g, g.maxHp * RIN_E.healPerSecond * healDt);
    g.orbsT = max0(g.orbsT - dt);
    g.orbTick -= dt;
    if (g.orbTick <= 0) {
      g.orbTick = 1;
      addFx(g, FX.RING, p.x, 0.1, p.z, 0.5, 3, 0, 5);
      puff(g, 1, p.x, p.y + 1, p.z, 8, 2);
    }
  }
  // Pegasus: smooth recovery -> dive / wing tempest / sun halo beams, then final nova.
  const peg = g.peg;
  if (peg) {
    peg.t -= dt;
    peg.pt -= dt;
    if (peg.t <= 0) {
      const centre = nearest(g, peg.x, peg.z, 60) ?? p;
      areaDamage(g, centre.x, centre.z, PEGASUS.novaR, PEGASUS.nova, { c: 1 });
      addFx(g, FX.BEAM, centre.x, 0, centre.z, 0.7, 3, 0, 1);
      addFx(g, FX.DOME, centre.x, 0, centre.z, 0.7, PEGASUS.novaR, 0, 1);
      addFx(g, FX.FEATHERS, centre.x, 2, centre.z, 0.8, 12, 0, 1);
      addFx(g, FX.RING, centre.x, 0.1, centre.z, 0.8, PEGASUS.novaR, 0, 1);
      puff(g, 1, centre.x, 1, centre.z, 70, 12);
      g.shake = 0.9;
      sfx(g, "holy_boom");
      g.peg = null;
    } else if (peg.ph === 0) {
      const target = nearest(g, p.x, p.z, 60);
      const tx = target?.x ?? p.x,
        tz = target?.z ?? p.z;
      const yaw = Math.atan2(tx - peg.x, tz - peg.z);
      const k = 1 - Math.exp(-5 * dt);
      peg.x += (tx - Math.sin(yaw) * PEGASUS.back - peg.x) * k;
      peg.z += (tz - Math.cos(yaw) * PEGASUS.back - peg.z) * k;
      peg.y += (PEGASUS.high - peg.y) * k;
      peg.yaw += angDiff(yaw, peg.yaw) * k;
      peg.pitch += (-0.2 - peg.pitch) * k;
      if (peg.pt <= 0) {
        const move = peg.n++ % 3;
        peg.tx = tx;
        peg.tz = tz;
        peg.sx = peg.x;
        peg.sy = peg.y;
        peg.sz = peg.z;
        if (move === 0) {
          peg.ph = 1;
          peg.pt = PEGASUS.dive;
          addFx(g, FX.SIGIL, tx, 0, tz, PEGASUS.dive, PEGASUS.r, 0, 1);
          sfx(g, "wing");
        } else if (move === 1) {
          peg.ph = 3;
          peg.pt = PEGASUS.radiance;
          sched(g, 0.35, () => {
            areaDamage(g, tx, tz, PEGASUS.tempestR, PEGASUS.tempest, { c: 1 });
            addFx(g, FX.FEATHERS, tx, 1, tz, 0.8, PEGASUS.tempestR, peg.yaw, 1);
            addFx(g, FX.RING, tx, 0.1, tz, 0.6, PEGASUS.tempestR, 0, 1);
            sfx(g, "wing");
          });
        } else {
          peg.ph = 2;
          peg.pt = PEGASUS.radiance;
          const list = g.enemies
            .filter((e) => !e.dead && e.spawnT <= 0)
            .sort((a, b) => d2(a.x, a.z, tx, tz) - d2(b.x, b.z, tx, tz))
            .slice(0, PEGASUS.beams);
          list.forEach((e, i) => {
            const x = e.x,
              z = e.z;
            sched(g, 0.25 + i * 0.09, () => {
              addFx(g, FX.BEAM, x, 0, z, 0.45, 1.2, 0, 1);
              areaDamage(g, x, z, PEGASUS.beamR, PEGASUS.beamDmg, { c: 1 });
              puff(g, 1, x, 0.5, z, 18, 7);
              sfx(g, "holy_shot");
            });
          });
        }
      }
    } else if (peg.ph === 1) {
      const u = Math.min(1, 1 - Math.max(0, peg.pt) / PEGASUS.dive);
      const travel = u * u * (3 - 2 * u);
      peg.x = peg.sx + (peg.tx - peg.sx) * travel;
      peg.z = peg.sz + (peg.tz - peg.sz) * travel;
      peg.y = peg.sy + (2.2 - peg.sy) * travel + Math.sin(u * Math.PI) * 0.5;
      peg.yaw = Math.atan2(peg.tx - peg.sx, peg.tz - peg.sz);
      // pitch eases back to a level landing instead of nose-diving into the floor.
      peg.pitch = Math.sin(u * Math.PI) * 0.8;
      if (peg.pt <= 0) {
        areaDamage(g, peg.tx, peg.tz, PEGASUS.r, PEGASUS.dmg, { c: 1 });
        addFx(g, FX.DOME, peg.tx, 0, peg.tz, 0.45, PEGASUS.r, 0, 1);
        addFx(g, FX.RING, peg.tx, 0.1, peg.tz, 0.6, PEGASUS.r + 1, 0, 1);
        addFx(g, FX.FEATHERS, peg.tx, 1, peg.tz, 0.6, 6, peg.yaw, 1);
        puff(g, 1, peg.tx, 0.5, peg.tz, 40, 9);
        g.shake = 0.55;
        sfx(g, "holy_boom");
        peg.ph = 0;
        peg.pt = PEGASUS.rise;
      }
    } else {
      const k = 1 - Math.exp(-7 * dt);
      peg.x += (peg.tx - peg.x) * k;
      peg.z += (peg.tz - peg.z) * k;
      peg.y += (4 - peg.y) * k;
      peg.pitch += ((peg.ph === 2 ? -0.5 : -0.12) - peg.pitch) * k;
      if (peg.pt <= 0) {
        peg.ph = 0;
        peg.pt = PEGASUS.rise;
      }
    }
  }
  // Pierro vortex: pulls enemies in and siphons life for the team
  const vx = g.vortex;
  if (vx) {
    vx.t -= dt;
    vx.tick -= dt;
    const tick = vx.tick <= 0;
    if (tick) vx.tick = 0.5;
    let n = 0;
    for (const e of g.enemies) {
      if (e.dead || e.spawnT > 0) continue;
      const d = Math.sqrt(d2(vx.x, vx.z, e.x, e.z));
      if (d > VOID_E.r) continue;
      if (e.kind !== 2 && d > 0.6) {
        e.x += ((vx.x - e.x) / d) * VOID_E.pull * dt;
        e.z += ((vx.z - e.z) / d) * VOID_E.pull * dt;
      }
      if (tick && d < VOID_E.damageR) {
        damage(g, e, VOID_E.dmg, { c: 3 });
        n++;
      }
    }
    if (tick && n) {
      heal(g, g.maxHp * Math.min(0.006 * n, 0.03));
      sfx(g, "elec_shot");
    }
    if (vx.t <= 0) g.vortex = null;
  }
  // Pierro Ulti: 5 Pilar Mata Fatui dari portal di langit — laser tipis ungu menandai arah jatuh,
  // pilar menghujam → AoE, retakan listrik di tanah. Pilar ke-5 super raksasa dari portal yang lebih besar.
  const dom = g.domain;
  if (dom) {
    dom.t -= dt;
    dom.next -= dt;
    const Q = PIERRO_Q;
    if (dom.next <= 0 && dom.n < Q.count) {
      dom.n++;
      const last = dom.n === Q.count;
      dom.next = Q.gap;
      const alive = g.enemies.filter((e) => !e.dead && e.spawnT <= 0);
      // pilar terakhir mengincar boss/musuh terbesar; pilar lain mengincar musuh acak (atau titik bidik)
      const t = last
        ? (alive.find((e) => e.kind === 2) ?? alive[0])
        : alive[Math.floor(rnd() * alive.length)];
      const aim = aimPoint(g, 7);
      const x = t ? t.x : aim.x,
        z = t ? t.z : aim.z;
      const warn = last ? Q.warnLast : Q.warn;
      addFx(
        g,
        FX.FATUI,
        x,
        0,
        z,
        warn + Q.fall + Q.crack,
        last ? Q.scaleLast : Q.scale,
        rnd() * TAU,
        3,
        warn,
      );
      sfx(g, "elec_shot");
      sched(g, warn + Q.fall, () => {
        const r = last ? Q.rLast : Q.r;
        areaDamage(g, x, z, r, last ? Q.dmgLast : Q.dmg, { c: 3 });
        addFx(g, FX.RING, x, 0.1, z, last ? 1 : 0.6, r * 1.15, 0, 3);
        addFx(g, FX.RING, x, 0.1, z, 0.5, r * 0.6, 0, 6);
        puff(g, 3, x, 1, z, last ? 110 : 45, last ? 16 : 10);
        g.shake = Math.max(g.shake, last ? 1.1 : 0.55);
        g.hitstop = Math.max(g.hitstop, last ? 0.09 : 0.03);
        sfx(g, "pillar");
        if (last) sfx(g, "thunder");
      });
    }
    if (dom.t <= 0) g.domain = null;
  }
  // Capitano's obsidian spikes: damage over time for whatever stands in them
  for (const zn of g.zones) {
    zn.t -= dt;
    zn.tick -= dt;
    if (zn.tick <= 0 && zn.t > 0) {
      zn.tick += zn.interval ?? CAP_Q.spikeTick;
      const sovereign = zn.source === 4;
      areaDamage(g, zn.x, zn.z, zn.r, zn.dmg ?? CAP_Q.spikeDmg, {
        c: zn.c ?? 2,
        source: zn.source ?? 2,
        ...(sovereign ? {} : { slow: 1.5, cap: true }),
      });
    }
  }
  if (g.zones.some((zn) => zn.t <= 0)) g.zones = g.zones.filter((zn) => zn.t > 0);
  g.dark = max0(g.dark - dt);
  if (g.hailT > 0) {
    g.hailT -= dt;
    heal(g, g.maxHp * 0.03 * dt);
  }

  // projectiles
  for (const pr of g.proj) {
    pr.life -= dt;
    if (pr.home && !pr.home.dead) {
      const sp = Math.hypot(pr.vx, pr.vz);
      const want = Math.atan2(pr.home.x - pr.x, pr.home.z - pr.z);
      const a = Math.atan2(pr.vx, pr.vz);
      const na = a + angDiff(want, a) * (1 - Math.exp(-10 * dt));
      pr.vx = Math.sin(na) * sp;
      pr.vz = Math.cos(na) * sp;
    }
    pr.x += pr.vx * dt;
    pr.z += pr.vz * dt;
    pr.y += (1.1 - pr.y) * (1 - Math.exp(-3 * dt));
    for (const e of g.enemies) {
      if (e.dead || e.spawnT > 0 || pr.hit.includes(e.id)) continue;
      if (d2(pr.x, pr.z, e.x, e.z) > (pr.r + e.r) * (pr.r + e.r)) continue;
      damage(
        g,
        e,
        pr.dmg,
        pr.kind === 3 || pr.kind === 2 ? { c: 1, source: pr.source ?? 1 } : { slow: 3, c: 0 },
      );
      if (pr.kind === 3) sfx(g, "gil_hit");
      else if (pr.kind !== 2) sfx(g, "ice_hit");
      if (pr.pierce) pr.hit.push(e.id);
      else {
        pr.life = 0;
        break;
      }
    }
    {
      const lim = Math.max(ARENA_R, arenaEdgeR(g.wave)) + 16;
      if (pr.x * pr.x + pr.z * pr.z > lim * lim) pr.life = 0;
    }
  }
  g.proj = g.proj.filter((pr) => pr.life > 0);

  // Taunt Ali: selama fase musuh, "posisi pemain" yang dibidik musuh = posisi Ali.
  // Posisi, iframe & efek terluka pemain asli dikembalikan setelah semua serangan musuh selesai diproses.
  // (aliUpdate sudah dipanggil sekali di atas — dulu dipanggil dua kali sehingga durasi shield/taunt habis 2x lebih cepat)
  const decoy = g.taunt && g.taunt.t > 0 ? g.taunt : null;
  const real0 = decoy ? { x: p.x, y: p.y, z: p.z, iframe: p.iframe, hurtT: p.hurtT } : null;
  if (decoy) {
    p.x = decoy.x;
    p.z = decoy.z;
    p.y = 0;
    p.iframe = decoy.iframe;
    g.tauntOn = true;
  }

  // enemies
  const es = g.enemies;
  for (const e of es) {
    if (e.dead) continue;
    e.auraT = max0(e.auraT - dt);
    e.reactionCd = max0(e.reactionCd - dt);
    e.shredT = max0(e.shredT - dt);
    if (e.armorT) e.armorT = max0(e.armorT - dt);
    e.staggerRecovery = max0(e.staggerRecovery - dt);
    // Lompatan/serudukan yang terputus (stagger, jerat, beku) langsung mendarat agar boss tidak melayang.
    if (e.mv && (e.staggerT > 0 || e.bindT > 0 || e.freezeT > 0)) {
      e.x = e.mv.x1;
      e.z = e.mv.z1;
      e.y = 0;
      e.mv = null;
    }
    if (e.staggerT > 0) {
      if (e.boss === 5 && e.y > 0) e.y = Math.max(0, e.y - dt * 9);
      e.staggerT = max0(e.staggerT - dt);
      if (e.staggerT === 0) {
        e.stagger = e.maxStagger;
        e.staggerRecovery = COMBAT.staggerRecovery;
        if (e.boss === KING_BOSS && g.king?.phase3 && !g.king.cine) kingRageBlast(g, e, g.king);
      }
      continue;
    }
    e.vulnT = max0(e.vulnT - dt);
    e.hitT = max0(e.hitT - dt);
    if (e.bindT > 0) {
      e.bindT = max0(e.bindT - dt);
      continue;
    }
    e.slowT = max0(e.slowT - dt);
    if (e.heavyT) e.heavyT = max0(e.heavyT - dt);
    if (e.spawnT > 0) {
      e.spawnT -= dt;
      continue;
    }
    if (e.freezeT > 0) {
      e.freezeT -= dt;
      continue;
    }
    const sm =
      ((e.heavyT ?? 0) > 0 ? GIL_EA_SK.e.slowMul : e.slowT > 0 ? 0.5 : 1) *
      (e.kind !== 2 && e.zone === 0 ? 0.8 : e.kind !== 2 && e.zone === 1 ? 1.25 : 1);
    // HERO BARU Firman: musuh yang terkena Grimoire Bintang Biru menyerang sesamanya (World Boss kebal)
    if ((e.charmT ?? 0) > 0 && !isWorldBoss(e)) {
      charmedAI(g, e, dt, sm);
      continue;
    }
    // prajurit kerajaan tidak lagi berteleportasi; taktik formasi ada di blok AI di bawah.
    const dx = p.x - e.x;
    const dz = p.z - e.z;
    const d = Math.hypot(dx, dz);
    if (e.kind === 2) bossAI(g, e, d, dt, sm);
    else if (e.zone === 2 && drill(g, e, d, dt, sm)) {
      /* dikomandoi Sun Tzu */
    } else if (e.zone === 3 && persiaMob(g, e, d, dt, sm)) {
      /* AI mob Persia baru */
    } else if (
      e.kind === 5 ||
      (e.zone === 3 && e.kind !== 0 && e.kind !== 4) ||
      (e.zone >= 5 && e.kind === 3)
    ) {
      // Shaman / Acolyte: Menjaga jarak dan memanggil sihir bioma di posisi pemain
      e.yaw = Math.atan2(dx, dz);
      e.atkCd -= dt * sm;
      if (e.wind > 0) e.wind -= dt;
      else if (d > 11 || d < 7) {
        const dir = d > 11 ? 1 : -0.7;
        e.x += (dx / (d || 1)) * e.speed * sm * dt * dir;
        e.z += (dz / (d || 1)) * e.speed * sm * dt * dir;
        e.anim += dt * sm;
      }
      if (e.atkCd <= 0 && d < 16 && g.tele.length < 12) {
        const v = 0;
        const rad = e.zone === 1 ? 3.4 : e.zone === 2 ? 3.0 : 2.6;
        if (e.zone === 2 || (e.zone >= 5 && e.kind === 3)) {
          // Pemanah — satu anak panah biasa per tembakan (garis sempit, mudah dihindari ke samping).
          chinaArrow(g, e, 0.5);
        } else if (e.zone >= 5) {
          // REGION BARU: Dukun Teluh (asap teluh hijau) / Onna-Onmyoji (3 jimat ofuda ungu kecil)
          regionCaster(g, e);
        } else
          g.tele.push({
            shape: 0,
            x: p.x,
            z: p.z,
            yaw: 0,
            r: rad,
            ang: 0,
            t: 0,
            dur: 1.05,
            dmg: e.atk * 1.1,
            c: e.zone === 3 ? 7 : (ZONE_COLORS[e.zone] ?? 4),
            v,
            owner: e.id,
          });
        e.atkCd = e.zone === 2 || e.zone >= 5 ? 3.2 + rnd() * 1.4 : 2.8 + rnd() * 1.2;
        e.wind = 0.6;
        sfx(g, "tele");
      }
    } else {
      const reach = e.r + 1;
      e.atkCd -= dt;
      e.yaw = Math.atan2(dx, dz);

      // Skill Khusus per Jenis Mob & Zona saat cooldown selesai:
      // Kind 1: Goblin / Stalker Phase-Dash di Zona Void (Teleportasi ke belakangmu)
      // Prajurit Tombak (zona 2) — tusukan menerjang lurus bertelegraf, bukan teleport.
      if (
        e.kind === 1 &&
        (e.zone === 2 || e.zone >= 5) &&
        e.atkCd <= 0 &&
        d > 3 &&
        d < 8 &&
        rnd() < 0.3 &&
        g.tele.length < 12
      ) {
        g.tele.push({
          shape: 1,
          x: e.x,
          z: e.z,
          yaw: e.yaw,
          r: 6.5,
          ang: 0.14,
          t: 0,
          dur: 0.8,
          dmg: e.atk * 0.8,
          c: 4,
          elite: e.elite,
          owner: e.id,
        });
        const ux = Math.sin(e.yaw),
          uz = Math.cos(e.yaw),
          self = e;
        sched(g, 0.75, () => {
          if (self.dead) return;
          const b = constrainTerrain(g.wave, self.x + ux * 4.5, self.z + uz * 4.5);
          self.x = b.x;
          self.z = b.z;
          puff(g, 4, self.x, 0.4, self.z, 10, 5);
        });
        e.wind = 0.9;
        e.atkCd = 3.5;
        sfx(g, "tele");
      }
      // Pendekar Pedang Ganda (zona 2) — salto menyerbu ke samping pemain.
      if (e.kind === 3 && e.zone === 2 && e.atkCd <= 0 && d > 3.5 && d < 10 && rnd() < 0.35) {
        const a = Math.atan2(e.x - p.x, e.z - p.z) + (rnd() < 0.5 ? 1.2 : -1.2);
        const b = constrainTerrain(g.wave, p.x + Math.sin(a) * 1.8, p.z + Math.cos(a) * 1.8);
        puff(g, 6, e.x, 1, e.z, 10, 5);
        e.x = b.x;
        e.z = b.z;
        e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
        e.wind = 0.45;
        e.atkCd = 3;
      }

      // Kind 4: Brute / Yeti / Golem Ground Slam Telegraf (Gempa Hantaman)
      if (e.kind === 4 && e.atkCd <= 0 && d < 6.5 && g.tele.length < 12) {
        g.tele.push({
          shape: e.zone === 2 ? 1 : 0,
          x: e.zone === 2 ? e.x : e.x + Math.sin(e.yaw) * 1.8,
          z: e.zone === 2 ? e.z : e.z + Math.cos(e.yaw) * 1.8,
          yaw: e.yaw,
          r: e.zone === 2 ? 4.4 : 4.2,
          ang: e.zone === 2 ? 0.7 : 0,
          t: 0,
          dur: 0.9,
          dmg: e.atk * (e.zone === 2 ? 0.95 : 1.4),
          c: ZONE_COLORS[e.zone] ?? 4,
          elite: e.elite,
          owner: e.id,
        });
        e.wind = 0.85;
        e.atkCd = 3.2 + rnd();
        sfx(g, "tele");
      }

      // Kind 0: Slime Leap Telegraf (Lompatan Menimpa)
      if (
        e.kind === 0 &&
        e.zone !== 2 &&
        e.zone < 5 &&
        e.atkCd <= 0 &&
        d < 5.5 &&
        rnd() < 0.35 &&
        g.tele.length < 12
      ) {
        g.tele.push({
          shape: 0,
          x: p.x,
          z: p.z,
          yaw: 0,
          r: 2.8,
          ang: 0,
          t: 0,
          dur: 0.85,
          dmg: e.atk * 0.9,
          c: ZONE_COLORS[e.zone] ?? 0,
          owner: e.id,
        });
        e.wind = 0.5;
        e.atkCd = 3.0 + rnd();
      }

      if (e.wind > 0) {
        e.wind -= dt * sm;
        if (e.wind <= 0) {
          if (e.zone === 2 || e.zone >= 5)
            addFx(
              g,
              FX.SLASH,
              e.x + Math.sin(e.yaw) * 0.9,
              1.1,
              e.z + Math.cos(e.yaw) * 0.9,
              0.3,
              1.8,
              e.yaw,
              4,
              e.id % 2,
            );
          if (d < reach + 0.8) {
            const before = g.hp;
            hurt(
              g,
              (e.zone === 2 || e.zone >= 5) && e.kind !== 4 ? e.atk * 0.85 : e.atk,
              e.kind !== 3,
            );
            if (e.elite === 1 && g.hp < before) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.05);
          }
          if (e.kind === 4) {
            addFx(
              g,
              FX.RING,
              e.x + Math.sin(e.yaw) * 1.5,
              0.1,
              e.z + Math.cos(e.yaw) * 1.5,
              0.4,
              3.5,
              0,
              ZONE_COLORS[e.zone] ?? 4,
            );
            g.shake = Math.max(g.shake, 0.35);
          }
          e.atkCd = 1.2 + rnd();
        }
      } else {
        if (d > reach) {
          e.x += (dx / d) * e.speed * sm * dt;
          e.z += (dz / d) * e.speed * sm * dt;
          e.anim += dt * sm;
        } else if (e.atkCd <= 0) {
          e.wind = e.kind === 0 ? 0.4 : e.kind === 3 ? 0.3 : e.kind === 4 ? 0.85 : 0.5;
        }
      }
      e.y =
        e.zone === 2 || e.zone >= 5
          ? 0
          : e.kind === 0
            ? Math.abs(Math.sin(e.anim * 5)) * 0.45
            : e.kind === 3
              ? 1.2 + Math.sin(g.time * 3 + e.id) * 0.3
              : 0;
    }
    for (const o of es) {
      if (o === e || o.dead) continue;
      const sx = e.x - o.x;
      const sz = e.z - o.z;
      const sd = Math.hypot(sx, sz);
      const min = e.r + o.r;
      if (sd < min && sd > 0.001 && e.kind !== 2) {
        e.x += (sx / sd) * (min - sd) * 0.5;
        e.z += (sz / sd) * (min - sd) * 0.5;
      }
    }
    if (!(e.kind === 2 && e.boss === KING_BOSS && (kingSeated(g.king) || !!g.king?.intro))) {
      const boundedEnemy = constrainTerrain(g.wave, e.x, e.z);
      e.x = boundedEnemy.x;
      e.z = boundedEnemy.z;
    }
  }
  if (es.some((e) => e.dead)) g.enemies = es.filter((e) => !e.dead);

  updateWorldNuke(g, dt);
  updateKing(g, dt);
  updateQin(g, dt);
  updateRegion(g, dt);

  // boss telegraphs
  for (const t of g.tele) {
    t.t += dt;
    if (t.t < t.dur) continue;
    const d = Math.sqrt(d2(t.x, t.z, p.x, p.z));
    const inside =
      d <= t.r &&
      (t.shape !== 2 || d >= t.r * t.ang) &&
      (t.shape !== 1 ||
        d < 1 ||
        Math.abs(angDiff(Math.atan2(p.x - t.x, p.z - t.z), t.yaw)) <= t.ang);
    if (inside && t.dmg > 0) {
      const before = g.hp;
      hurt(g, t.dmg, false);
      if (t.elite === 1 && g.hp < before) {
        const owner = g.enemies.find((e) => e.id === t.owner);
        if (owner) owner.hp = Math.min(owner.maxHp, owner.hp + owner.maxHp * 0.05);
      }
    }
    if (t.v === TELE_SILENT || t.v === TELE_HIDDEN) continue; // telegraf visual saja (Qin): efeknya digambar sendiri oleh skill
    const colour = t.c ?? 4;
    addFx(g, FX.RING, t.x, 0.1, t.z, 0.5, t.r, 0, colour);
    if (t.v === CELESTIAL_IMPACT.sword || t.v === CELESTIAL_IMPACT.spear) {
      // The physical blade was already spawned with the warning and lands now.
      addFx(g, FX.ERUPTION, t.x, 0, t.z, 0.45, t.r, t.yaw, 2);
    } else if (t.v === CELESTIAL_IMPACT.wheel) {
      addFx(g, FX.EXECUTION_WHEEL, t.x, 1.3, t.z, 0.85, t.r, t.yaw, 1, t.shape);
    } else if (t.v === CELESTIAL_IMPACT.chain) {
      addFx(g, FX.JUDGMENT_CHAIN, t.x, 0, t.z, 1.1, t.r, t.yaw, 1);
    } else if (t.v === CELESTIAL_IMPACT.eclipse) {
      addFx(g, FX.ERUPTION, t.x, 0, t.z, 0.6, t.r, t.yaw, 2);
    } else if (t.v === CELESTIAL_IMPACT.feathers) {
      addFx(g, FX.FEATHERS, t.x, 1.2, t.z, 0.85, t.r, t.yaw, 1, 1);
    } else if (t.v === 1) {
      addFx(g, FX.SPIKES, t.x, 0, t.z, 1.2, Math.max(0.8, t.r * 0.45), t.yaw, 0);
      addFx(g, FX.DOME, t.x, 0, t.z, 0.55, t.r, 0, 0);
    } else if (t.v === 2) {
      // Pure magma: a molten eruption and basalt fragments, never a lightning strike.
      addFx(g, FX.ERUPTION, t.x, 0, t.z, 0.8, t.r, 0, 4);
      addFx(g, FX.DOME, t.x, 0, t.z, 0.65, t.r, 0, 4);
    } else if (t.v === 3) {
      addFx(g, FX.VORTEX, t.x, 1.4, t.z, 1.4, t.r / 5.6, 0, 3);
      addFx(g, FX.DOME, t.x, 0, t.z, 0.8, t.r, 0, 3);
    } else if (t.v === 4) {
      // Holy impacts are columns of dawn and feathered light, not blood lightning.
      addFx(g, FX.BEAM, t.x, 0, t.z, 0.65, Math.max(0.8, t.r * 0.22), t.yaw, 1);
      addFx(g, FX.FEATHERS, t.x, 0.8, t.z, 0.6, Math.min(t.r, 7), t.yaw, 1);
    } else if (t.v === 6) {
      addFx(g, FX.DOME, t.x, 0, t.z, 0.75, t.r, 0, 3);
      addFx(g, FX.ERUPTION, t.x, 0, t.z, 0.75, t.r, 0, 3);
    } else if (t.v === 5) {
      addFx(g, FX.BEAM, t.x, 0, t.z, 0.65, Math.max(0.7, t.r * 0.25), t.yaw, 3);
      addFx(g, FX.SLASH, t.x, 0.8, t.z, 0.5, t.r, t.yaw, 3, 0);
    } else if (t.shape === 1) {
      addFx(g, FX.SLASH, t.x, 1.2, t.z, 0.5, t.r, t.yaw, colour, 0);
      addFx(
        g,
        FX.FEATHERS,
        t.x + Math.sin(t.yaw) * t.r * 0.5,
        0.7,
        t.z + Math.cos(t.yaw) * t.r * 0.5,
        0.5,
        t.r * 0.5,
        t.yaw,
        colour,
      );
    } else {
      addFx(g, FX.ERUPTION, t.x, 0, t.z, 0.6, t.r, 0, colour);
      addFx(
        g,
        colour === 5 ? FX.BEAM : FX.DOME,
        t.x,
        0,
        t.z,
        0.55,
        colour === 5 ? 0.8 : t.r,
        0,
        colour,
      );
    }
    puff(
      g,
      colour,
      t.shape === 0 ? t.x : t.x + Math.sin(t.yaw) * t.r * 0.5,
      0.4,
      t.shape === 0 ? t.z : t.z + Math.cos(t.yaw) * t.r * 0.5,
      24,
      9,
    );
    g.shake = Math.max(g.shake, 0.6);
    sfx(g, "boom");
  }
  g.tele = g.tele.filter((t) => t.t < t.dur);
  // Root sulur akar Rukkhadevata: mob tertahan di tempat (masih bisa menyerang)
  for (const e of es) {
    if (!e.rootT || e.dead) continue;
    e.rootT = max0(e.rootT - dt);
    if (e.rootX !== undefined && e.rootZ !== undefined && e.kind !== 2) {
      e.x = e.rootX;
      e.z = e.rootZ;
    }
  }
  if (decoy && real0) {
    decoy.iframe = p.iframe;
    p.x = real0.x;
    p.y = real0.y;
    p.z = real0.z;
    p.iframe = real0.iframe;
    p.hurtT = real0.hurtT;
    g.tauntOn = false;
  }

  // HP crystals: pulled in when close
  for (const c of g.pickups) {
    c.t += dt;
    const d = Math.sqrt(d2(c.x, c.z, p.x, p.z));
    if (d < 4.5 && d > 0.01) {
      c.x += ((p.x - c.x) / d) * 14 * dt;
      c.z += ((p.z - c.z) / d) * 14 * dt;
    }
    if (d < 0.9) {
      c.t = 99;
      heal(g, g.maxHp * 0.05);
      sfx(g, "pickup");
      puff(g, 5, p.x, p.y + 1, p.z, 8, 4);
    }
  }
  g.pickups = g.pickups.filter((c) => c.t < 30);

  // scheduled actions
  if (g.timed.length) {
    const due = g.timed.filter((t) => t.t <= g.time);
    if (due.length) {
      g.timed = g.timed.filter((t) => t.t > g.time);
      for (const t of due) {
        if (t.foe) asDecoy(g, t.fn);
        else t.fn();
      }
    }
  }

  // waves
  if (g.practice) {
    updatePractice(g, dt);
    return;
  }
  if (g.bossTest && g.enemies.length === 0) {
    g.phase = "victory";
    return;
  }
  if (g.waveT <= 0) updateReinforcements(g);
  if (g.waveT > 0) {
    g.waveT -= dt;
    if (g.waveT <= 0) spawnWave(g);
  } else if (reinf.has(g)) {
    // masih ada bala bantuan yang menunggu — lantai belum selesai
  } else if (g.enemies.length === 0 && g.chapterEnd > 0 && g.wave >= g.chapterEnd) {
    // World Boss chapter tumbang → CHAPTER TAMAT (lobby pilih chapter berikutnya, arena lama dilepas dari memori)
    g.tele = [];
    g.bfx = [];
    g.bossNuke = null;
    g.timed = [];
    g.phase = "chapter";
    sfx(g, "ascend");
  } else if (g.enemies.length === 0 && g.wave < SECRET_STAGE) {
    // Bersihkan sisa skill musuh/boss dari lantai sebelumnya (tidak ada efek nyasar di lantai baru)
    g.tele = [];
    g.bfx = [];
    g.bossNuke = null;
    g.wave++;
    g.waveT = g.wave === SECRET_STAGE ? 4 : 2.5;
    if (g.wave === SECRET_STAGE)
      g.banner = { text: `LANTAI ${SECRET_STAGE} — TRIAL OF HUMANITY`, t: 3.5 };
    else if (g.banner.t <= 0.5)
      g.banner = {
        text: isWorldBossWave(g.wave)
          ? `Stage ${g.wave} — WORLD BOSS`
          : waveSpec(g.wave).boss
            ? `Stage ${g.wave} — BOSS`
            : `Stage ${g.wave}`,
        t: 2.2,
      };
  }
}
// REGION BARU — NUSANTARA (Lantai 21-30) & JEPANG (Lantai 31-40)
//  · World Boss Mahapatih Gajah Mada (Lantai 30) & Oda Nobunaga (Lantai 40): 3 bar nyawa terpisah.
//  · 8 mini-boss/elit baru (MINI_BOSSES 16-23) dan mob region (Dukun Teluh, Onna-Onmyoji, pemanah, tombak).
//  · Status pemain khusus region: stun, jerat (root), terbakar, terpental, gelombang kejut & jalur peluru.
interface RegionFire {
  x: number;
  z: number;
  x2: number;
  z2: number;
  w: number;
  t: number;
  tick: number;
  dmg: number;
}
interface RegionRing {
  x: number;
  z: number;
  r: number;
  speed: number;
  max: number;
  d: number;
  dmg: number;
  frac: number;
  band: number;
  hit: boolean;
  gap?: number | undefined;
  gapW?: number | undefined;
}
interface RegionLane {
  x: number;
  z: number;
  x2: number;
  z2: number;
  t: number;
  dmg: number;
  w: number;
  pierce?: boolean;
}
/** Senapan Melayang (Phantom Tanegashima). mode 0 = ikut bahu Oda, 1 = cincin berputar, 2 = diam. */
export interface OdaGun {
  mode: 0 | 1 | 2;
  boss: number;
  ox: number;
  oy: number;
  oz: number;
  cx: number;
  cz: number;
  rad: number;
  ang: number;
  spin: number;
  out: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  born: number;
  die: number;
  shot: number;
}
interface RegionPillar {
  a: number;
  r: number;
  alive: boolean;
  crumbleT: number;
}
interface RegionState {
  wave: number;
  lastT: number;
  stunT: number;
  rootT: number;
  burnT: number;
  burnTick: number;
  kb: { vx: number; vz: number; t: number } | null;
  fires: RegionFire[];
  rings: RegionRing[];
  lanes: RegionLane[];
  pillars: RegionPillar[];
  gunners: { x: number; z: number; yaw: number }[];
  honnoji: number;
  parryT: number;
  parryBoss: number;
  ult: { t: number; dur: number; boss: number; kind: 0 | 1 | 2 } | null;
  casts: number;
  guns: OdaGun[];
  gunRR: number;
}
const regionStates = new WeakMap<Game, RegionState>();
const PI = Math.PI;
function rstate(g: Game): RegionState {
  let s = regionStates.get(g);
  if (!s || s.wave !== g.wave || g.time < s.lastT - 0.5) {
    s = {
      wave: g.wave,
      lastT: g.time,
      stunT: 0,
      rootT: 0,
      burnT: 0,
      burnTick: 0,
      kb: null,
      fires: [],
      rings: [],
      lanes: [],
      pillars: [],
      gunners: [],
      honnoji: 0,
      parryT: 0,
      parryBoss: -1,
      ult: null,
      casts: 0,
      guns: [],
      gunRR: 0,
    };
    if (g.wave === 30) {
      // Pilar batu candi di pinggir Pendopo Majapahit — tempat berlindung dari Murka Palapa.
      for (let i = 0; i < GAJAH.pillars; i++)
        s.pillars.push({
          a: (i / GAJAH.pillars) * TAU + 0.3,
          r: GAJAH.pillarR,
          alive: true,
          crumbleT: 0,
        });
    }
    regionStates.set(g, s);
  }
  return s;
}
/** Untuk renderer efek (regionFx.ts): pilar, penembak teppo, api Honno-ji & progres ultimate. */
export function regionView(g: Game) {
  const s = regionStates.get(g);
  if (!s || s.wave !== g.wave) return null;
  return {
    pillars: s.pillars,
    gunners: s.gunners,
    guns: s.guns,
    honnoji: s.honnoji,
    ult: s.ult,
    parry: s.parryT > 0 ? (g.enemies.find((e) => e.id === s.parryBoss && !e.dead) ?? null) : null,
    burn: s.burnT,
    stun: s.stunT,
    root: s.rootT,
  };
}
function regionStunned(g: Game) {
  const s = regionStates.get(g);
  return !!s && s.wave === g.wave && s.stunT > 0;
}
function regionRooted(g: Game) {
  const s = regionStates.get(g);
  return !!s && s.wave === g.wave && s.rootT > 0;
}
function rStun(g: Game, t: number) {
  if (g.p.iframe > 0 || g.phase !== "playing") return;
  const s = rstate(g);
  s.stunT = Math.max(s.stunT, t);
  g.p.atkT = 0;
  g.p.dashT = 0;
}
function rRoot(g: Game, t: number) {
  if (g.p.iframe > 0 || g.phase !== "playing") return;
  const s = rstate(g);
  s.rootT = Math.max(s.rootT, t);
}
function rKnock(g: Game, x: number, z: number, power: number) {
  if (g.p.iframe > 0) return;
  const p = g.p,
    dx = p.x - x,
    dz = p.z - z,
    l = Math.hypot(dx, dz) || 1;
  rstate(g).kb = { vx: (dx / l) * power, vz: (dz / l) * power, t: 0.35 };
}
/** Jarak titik ke ruas garis. */
function segDist(px: number, pz: number, x1: number, z1: number, x2: number, z2: number) {
  const vx = x2 - x1,
    vz = z2 - z1,
    l2 = vx * vx + vz * vz || 1;
  const u = Math.max(0, Math.min(1, ((px - x1) * vx + (pz - z1) * vz) / l2));
  return Math.hypot(px - (x1 + vx * u), pz - (z1 + vz * u));
}
/** Gelombang kejut melingkar yang menjalar — hindari dengan DASH (i-frame) tepat saat gelombang lewat. */
function rRing(
  g: Game,
  x: number,
  z: number,
  max: number,
  speed: number,
  delay: number,
  o: {
    dmg?: number;
    frac?: number;
    band?: number;
    c?: number;
    fire?: boolean;
    gap?: number;
    gapW?: number;
  },
) {
  const s = rstate(g);
  s.rings.push({
    x,
    z,
    r: 0,
    speed,
    max,
    d: delay,
    dmg: o.dmg ?? 0,
    frac: o.frac ?? 0,
    band: o.band ?? 1.1,
    hit: false,
    gap: o.gap,
    gapW: o.gapW,
  });
  if (o.gap !== undefined)
    bfx(g, BFX.RGAPRING, x, 0, z, delay + max / speed, {
      d: delay,
      r: max,
      y2: speed,
      c: o.c ?? 4,
      yaw: o.fire ? 1 : 0,
      x2: o.gap,
      z2: o.gapW ?? 0.4,
    });
  else
    bfx(g, BFX.RRING, x, 0, z, delay + max / speed, {
      d: delay,
      r: max,
      y2: speed,
      c: o.c ?? 1,
      yaw: o.fire ? 1 : 0,
    });
}
/** Jalur tembakan lurus (peluru teppo): garis peringatan, lalu kena siapa pun di jalurnya. */
function rLane(
  g: Game,
  x: number,
  z: number,
  x2: number,
  z2: number,
  warn: number,
  dmg: number,
  w = 0.75,
  c = 4,
) {
  const s = rstate(g);
  s.lanes.push({ x, z, x2, z2, t: warn, dmg, w });
  bfx(g, BFX.RBULLET, x, 1.2, z, warn + 0.3, { x2, z2, d: warn, r: w, c });
}
/** Jejak / genangan api yang membakar (x==x2 → lingkaran berjari-jari w). */
function rFire(
  g: Game,
  x: number,
  z: number,
  x2: number,
  z2: number,
  w: number,
  dur: number,
  dmg: number,
) {
  const s = rstate(g);
  if (s.fires.length > 24) s.fires.shift();
  s.fires.push({ x, z, x2, z2, w, t: dur, tick: 0, dmg });
  bfx(g, BFX.RFIRE, x, 0, z, dur, { x2, z2, r: w, c: 4 });
}
function updateRegion(g: Game, dt: number) {
  const s = regionStates.get(g);
  if (!s) return;
  if (s.wave !== g.wave) {
    regionStates.delete(g);
    return;
  }
  s.lastT = g.time;
  const p = g.p,
    playing = g.phase === "playing";
  s.stunT = max0(s.stunT - dt);
  s.rootT = max0(s.rootT - dt);
  s.parryT = max0(s.parryT - dt);
  if (s.honnoji > 0) s.honnoji = Math.min(1, s.honnoji + dt * 0.5);
  if (s.stunT > 0 && rnd() < dt * 10) {
    const a2 = s.stunT * 9;
    puff(g, 1, p.x + Math.cos(a2) * 0.6, p.y + 2.5, p.z + Math.sin(a2) * 0.6, 2, 0.6);
  }
  if (s.rootT > 0 && rnd() < dt * 8)
    puff(g, 7, p.x + (rnd() - 0.5), 0.3, p.z + (rnd() - 0.5), 2, 1);
  if (s.kb) {
    s.kb.t -= dt;
    const k = Math.max(0, s.kb.t / 0.35);
    const b = constrainTerrain(g.wave, p.x + s.kb.vx * dt * k, p.z + s.kb.vz * dt * k);
    p.x = b.x;
    p.z = b.z;
    if (s.kb.t <= 0) s.kb = null;
  }
  if (s.burnT > 0) {
    s.burnT = max0(s.burnT - dt);
    s.burnTick -= dt;
    if (rnd() < dt * 12)
      puff(g, 4, p.x + (rnd() - 0.5) * 0.8, 0.6 + rnd(), p.z + (rnd() - 0.5) * 0.8, 1, 2);
    if (s.burnTick <= 0 && playing) {
      s.burnTick = 0.5;
      g.hp = Math.max(1, g.hp - g.maxHp * 0.01);
    }
  }
  for (let i = s.fires.length - 1; i >= 0; i--) {
    const f = s.fires[i]!;
    f.t -= dt;
    f.tick -= dt;
    if (f.t <= 0) {
      s.fires.splice(i, 1);
      continue;
    }
    if (playing && f.tick <= 0 && segDist(p.x, p.z, f.x, f.z, f.x2, f.z2) < f.w && p.y < 0.8) {
      f.tick = 0.6;
      hurt(g, f.dmg, true);
      s.burnT = Math.max(s.burnT, 2);
      s.burnTick = Math.min(s.burnTick, 0.5);
    }
  }
  for (let i = s.lanes.length - 1; i >= 0; i--) {
    const l = s.lanes[i]!;
    l.t -= dt;
    if (l.t > 0) continue;
    s.lanes.splice(i, 1);
    if (playing && p.dashT <= 0 && segDist(p.x, p.z, l.x, l.z, l.x2, l.z2) < l.w + 0.35) {
      if (l.pierce) {
        const sh = g.shield;
        g.shield = 0;
        hurt(g, l.dmg, false);
        g.shield = sh;
      } else hurt(g, l.dmg, false);
    }
  }
  // posisi Senapan Melayang dihitung di simulasi (renderer hanya membaca x/y/z/yaw)
  for (let i = s.guns.length - 1; i >= 0; i--) {
    const gn = s.guns[i]!;
    const boss = g.enemies.find((e) => e.id === gn.boss && !e.dead);
    if (g.time > gn.die || (!boss && gn.mode !== 2)) {
      s.guns.splice(i, 1);
      continue;
    }
    if (gn.mode === 0 && boss) {
      const c = Math.cos(boss.yaw),
        sn = Math.sin(boss.yaw),
        bob = Math.sin(g.time * 2.2 + i) * 0.12;
      gn.x = boss.x + gn.ox * c + gn.oz * sn;
      gn.z = boss.z - gn.ox * sn + gn.oz * c;
      gn.y = boss.y + gn.oy + bob;
      const want = Math.atan2(p.x - gn.x, p.z - gn.z);
      gn.yaw += angDiff(want, gn.yaw) * Math.min(1, dt * 8);
    } else if (gn.mode === 1) {
      gn.ang -= gn.spin * dt; // searah jarum jam (dilihat dari atas)
      const cx = gn.boss >= 0 && boss && gn.cx === 1e9 ? boss.x : gn.cx,
        cz = gn.boss >= 0 && boss && gn.cx === 1e9 ? boss.z : gn.cz;
      gn.x = cx + Math.sin(gn.ang) * gn.rad;
      gn.z = cz + Math.cos(gn.ang) * gn.rad;
      gn.y = (boss && gn.cx === 1e9 ? boss.y : 0) + gn.oy + Math.sin(g.time * 3 + i) * 0.08;
      gn.yaw = gn.out ? gn.ang : Math.atan2(p.x - gn.x, p.z - gn.z);
    }
  }
  for (let i = s.rings.length - 1; i >= 0; i--) {
    const r = s.rings[i]!;
    if (r.d > 0) {
      r.d -= dt;
      continue;
    }
    r.r += r.speed * dt;
    if (r.r > r.max) {
      s.rings.splice(i, 1);
      continue;
    }
    const dd = Math.hypot(p.x - r.x, p.z - r.z);
    const inGap =
      r.gap !== undefined &&
      Math.abs(angDiff(Math.atan2(p.z - r.z, p.x - r.x), r.gap)) < (r.gapW ?? 0);
    if (
      !r.hit &&
      playing &&
      !inGap &&
      Math.abs(dd - r.r) < r.band &&
      p.dashT <= 0 &&
      p.iframe <= 0
    ) {
      r.hit = true;
      if (r.frac > 0) nukeHit(g, r.frac);
      else hurt(g, r.dmg, false);
      rKnock(g, r.x, r.z, 14);
    }
  }
  if (s.ult) {
    s.ult.t += dt;
    if (s.ult.t >= s.ult.dur) s.ult = null;
  }
  for (const pl of s.pillars)
    if (!pl.alive && pl.crumbleT < 1) pl.crumbleT = Math.min(1, pl.crumbleT + dt * 1.2);
}

const regionBags = new WeakMap<Enemy, { phase: number; bag: number[] }>();
function regionPick(e: Enemy, pool: readonly number[]) {
  let b = regionBags.get(e);
  if (!b || b.phase !== e.phase || b.bag.length === 0) {
    const bag = [...pool];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [bag[i], bag[j]] = [bag[j]!, bag[i]!];
    }
    if (bag.length > 1 && bag[bag.length - 1] === e.attack)
      [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1]!, bag[0]!];
    b = { phase: e.phase, bag };
    regionBags.set(e, b);
  }
  return b.bag.pop()!;
}
/** Jalur serbu dari titik bebas (pasukan Yari/Bhayangkara), bukan dari boss. */
function rRunLane(
  g: Game,
  e: Enemy,
  x: number,
  z: number,
  x2: number,
  z2: number,
  start: number,
  run: number,
  mul: number,
  c: number,
) {
  const len = Math.hypot(x2 - x, z2 - z),
    n = Math.max(3, Math.round(len / 2.6));
  for (let i = 1; i <= n; i++) {
    const f = i / n;
    g.tele.push({
      shape: 0,
      x: x + (x2 - x) * f,
      z: z + (z2 - z) * f,
      yaw: 0,
      r: 1.7,
      ang: 0,
      t: 0,
      dur: start + run * f,
      dmg: e.atk * mul,
      c,
      v: 0,
      elite: e.elite,
      owner: e.id,
    });
  }
}
/** Jalan mendekat ke pemain (dipakai World Boss region baru). */
function rApproach(g: Game, e: Enemy, d: number, dt: number, sm: number, keep: number) {
  const p = g.p;
  e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
  if (d > keep) {
    e.x += Math.sin(e.yaw) * e.speed * sm * dt;
    e.z += Math.cos(e.yaw) * e.speed * sm * dt;
    e.anim += dt * sm;
  }
}

/** Transisi antar bar nyawa Gajah Mada / Oda Nobunaga. */
function regionPhaseShift(g: Game, e: Enemy) {
  const s = rstate(g);
  lockBoss(g, e, 2.2);
  e.spawnT = 0;
  e.wind = 0;
  e.mv = null;
  e.atkCd = 2.4;
  e.attack = -1;
  g.tele = g.tele.filter((t) => t.owner !== e.id);
  s.lanes.length = 0;
  s.parryT = 0;
  s.ult = null;
  g.shake = 1.1;
  if (e.boss === GAJAH_BOSS) {
    if (e.phase === 2) {
      // Hantaman tanah: retakan + aura tanah — Sang Penakluk Nusantara
      g.banner = { text: "GAJAH MADA — SANG PENAKLUK NUSANTARA", t: 3.2 };
      addFx(g, FX.QUAKE, e.x, 0.05, e.z, 1.4, 14, 0, 7);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        bfx(g, BFX.RSTONE, e.x + Math.cos(a) * 6, 0, e.z + Math.sin(a) * 6, 2.0, {
          d: 0.3,
          r: 1.6,
          c: 7,
          yaw: a,
        });
      }
      bfx(g, BFX.RSUN, e.x, 0.06, e.z, 2.4, { r: 9, c: 7 });
      puff(g, 7, e.x, 0.6, e.z, 70, 12);
      sfx(g, "obs_boom");
      sfx(g, "gamelan_gong");
    } else {
      // Menghunus keris pusaka — SUMPAH PALAPA (aura emas-merah)
      g.banner = { text: "\u201CSUMPAH PALAPA!\u201D — Gajah Mada menghunus keris pusaka", t: 3.4 };
      bfx(g, BFX.RSUN, e.x, 0.06, e.z, 2.6, { r: 12, c: 1 });
      bfx(g, BFX.RSTORM, e.x, 0, e.z, 2.4, { r: 5, c: 7 }); // badai debu tanah (bukan pusaran emas)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        earthFang(g, e.x + Math.cos(a) * 4.5, e.z + Math.sin(a) * 4.5, 1.3, 0.25, 1.4);
      }
      puff(g, 7, e.x, 1.4, e.z, 50, 10);
      puff(g, 4, e.x, 1, e.z, 24, 8);
      sfx(g, "gamelan_gong");
      sfx(g, "keris_slash");
    }
  } else {
    if (e.phase === 2) {
      // tanpa barisan penembak — Oda mundur ke tengah, menembakkan pistol ke langit sebagai tanda perang
      g.banner = { text: "ODA NOBUNAGA — \u201CTanegashima & katana — majulah!\u201D", t: 3.2 };
      bossMove(g, e, 0.8, 0, 0, 3.2);
      s.gunners = [];
      bfx(g, BFX.RFLARE, 0, 2, 0, 1.2, { x2: 0, z2: 0, r: 0, c: 4 });
      rRing(g, 0, 0, 14, 12, 0.9, { c: 4, fire: true });
      sfx(g, "taiko");
      sfx(g, "teppo");
    } else {
      // Zirah retak berasap, arena terbakar seperti insiden Honno-ji
      g.banner = { text: "HONN\u014C-JI TERBAKAR — Sang Penakluk Sengoku mengamuk!", t: 3.4 };
      s.gunners = [];
      s.honnoji = 0.01;
      bfx(g, BFX.RRING, e.x, 0, e.z, 1.6, { r: 30, y2: 22, c: 4, yaw: 1 });
      puff(g, 2, e.x, 1.6, e.z, 60, 6);
      puff(g, 4, e.x, 1, e.z, 50, 10);
      sfx(g, "taiko");
      sfx(g, "boom");
    }
  }
}

// GAJAH MADA · ODA NOBUNAGA · CYRUS
// Dulu ketiganya pasif: jalan pelan, jeda jurus panjang, dan pemain bisa kabur/menembak dari jauh tanpa risiko.
// Sekarang memakai pola yang membuat Qin menakutkan:
//  · KUDA-KUDA TANGKIS: aba-aba 0.7 dtk → tangkis 2.2 dtk. Memukul saat itu = diserap & dibalas (damage % Max HP + stun).
//  · HUKUMAN KABUR: pemain menjauh > 9 m → Oda menembak pistol, Gajah melempar taring bumi, Cyrus menghujani panah;
//    terlalu jauh (> 16 m) → menerjang/menutup jarak.
//  · Kejar lebih cepat & jeda jurus lebih pendek tiap fase.
interface Guard {
  far: number;
  pcd: number;
  prepT: number;
  parryT: number;
  parryCd: number;
  absorbT: number;
}
const guards = new WeakMap<Enemy, Guard>();
function guard(e: Enemy): Guard {
  let s = guards.get(e);
  if (!s) {
    s = { far: 0, pcd: 2.5, prepT: 0, parryT: 0, parryCd: 6, absorbT: 0 };
    guards.set(e, s);
  }
  return s;
}
/** Konfigurasi agresi per boss. */
function gcfg(e: Enemy) {
  if (e.boss === ODA_BOSS)
    return {
      name: "ODA",
      col: 4,
      stance: 1,
      pace: [1.35, 1.55, 1.8],
      chance: 0.45,
      dur: 2.2,
      cd: [8, 6.5, 5],
      pcd: [2.4, 1.9, 1.4],
    };
  if (e.boss === GAJAH_BOSS)
    return {
      name: "GAJAH MADA",
      col: 7,
      stance: 1,
      pace: [1.3, 1.45, 1.65],
      chance: 0.4,
      dur: 2.2,
      cd: [9, 7, 5.5],
      pcd: [2.7, 2.2, 1.7],
    };
  return {
    name: "CYRUS",
    col: 1,
    stance: 13,
    pace: [1, 1, 1],
    chance: 0.38,
    dur: 2.0,
    cd: [9, 7.5, 6],
    pcd: [2.8, 2.2, 1.7],
  };
}
const gReact = (g: Game, text: string, c: number, t = 1.6) => {
  g.reactions.push({ text, c, t });
  if (g.reactions.length > 3) g.reactions.shift();
};
/** Damage dalam % Max HP pemain (seperti Qin). pierce = abaikan perisai & berkat pertahanan. */
function fracHurt(g: Game, frac: number, pierce = false) {
  const p = g.p;
  if (p.iframe > 0 || g.phase !== "playing") return false;
  const amt = g.maxHp * frac,
    y = p.y;
  p.y = 0;
  if (pierce) {
    const sh = g.shield;
    g.shield = 0;
    hurt(g, amt / (1 - BOSS_BLESSING.reduction), false);
    g.shield = sh;
  } else hurt(g, amt, false);
  p.y = y;
  return true;
}
/** Per frame dari AI boss. true = boss sedang kuda-kuda/membalas (AI berhenti di sini). */
function guardTick(g: Game, e: Enemy, dt: number) {
  const s = guard(e),
    c = gcfg(e),
    p = g.p;
  s.pcd = max0(s.pcd - dt);
  s.parryCd = max0(s.parryCd - dt);
  s.absorbT = max0(s.absorbT - dt);
  if (s.prepT > 0) {
    s.prepT -= dt;
    if (s.prepT <= 0) {
      s.parryT = c.dur;
      addFx(g, FX.DOME, e.x, 0, e.z, c.dur, 2.6, 0, c.col);
      gReact(g, `${c.name} MENANGKIS — JANGAN MENYERANG!`, c.col, 1.6);
      sfx(
        g,
        e.boss === ODA_BOSS ? "katana" : e.boss === GAJAH_BOSS ? "gamelan_gong" : "persia_horn",
      );
    }
  } else if (s.parryT > 0) {
    s.parryT -= dt;
    if (rnd() < dt * 14)
      puff(
        g,
        c.col === 7 ? 7 : c.col,
        e.x + (rnd() - 0.5) * 2,
        0.4 + rnd() * 2.2,
        e.z + (rnd() - 0.5) * 2,
        2,
        2,
      );
    if (s.parryT <= 0) e.wind = Math.min(e.wind, 0.3);
  }
  if (s.prepT > 0 || s.parryT > 0) {
    e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
    e.attack = c.stance;
    e.wind = Math.max(e.wind, 0.1);
    return true;
  }
  return s.absorbT > 0;
}
/** Peluang masuk kuda-kuda saat memilih jurus (pemain dekat). true = kuda-kuda dimulai. */
function guardTryStance(g: Game, e: Enemy, d: number) {
  const s = guard(e),
    c = gcfg(e),
    ph = Math.max(1, Math.min(3, e.phase));
  if (s.parryCd > 0 || d > 8 || rnd() > c.chance) return false;
  s.prepT = 0.7;
  s.parryCd = c.cd[ph - 1]!;
  e.attack = c.stance;
  e.wind = 0.7 + c.dur + 0.2;
  g.tele.push({
    shape: 0,
    x: e.x,
    z: e.z,
    yaw: 0,
    r: 2.8,
    ang: 0,
    t: 0,
    dur: 0.7,
    dmg: 0,
    c: c.col,
    v: TELE_SILENT,
    owner: e.id,
  });
  gReact(g, `\u26A0 ${c.name} BERSIAP MENANGKIS — TAHAN SERANGAN!`, c.col, 1.2);
  return true;
}
/** Dipanggil dari damage(): true = serangan diserap (damage 0). */
function guardAbsorb(g: Game, e: Enemy) {
  const s = guards.get(e);
  if (!s) return false;
  if (s.absorbT > 0) {
    if (g.impactCd <= 0) {
      g.impactCd = 0.2;
      addFx(g, FX.RING, e.x, 1.3, e.z, 0.25, 2.4, 0, gcfg(e).col);
      sfx(g, "ice_hit");
    }
    return true;
  }
  if (s.parryT <= 0) return false;
  const c = gcfg(e);
  s.parryT = 0;
  s.absorbT = 1.5;
  e.yaw = Math.atan2(g.p.x - e.x, g.p.z - e.z);
  e.wind = 1.6;
  gReact(g, `DITANGKIS — ${c.name} MEMBALAS!`, c.col, 1.4);
  addFx(g, FX.RING, e.x, 1.3, e.z, 0.35, 3.2, 0, c.col);
  sfx(g, "break");
  g.shake = Math.max(g.shake, 0.45);
  sched(g, 0.3, () => guardRiposte(g, e));
  return true;
}
function guardRiposte(g: Game, e: Enemy) {
  if (e.dead || g.phase !== "playing") return;
  const p = g.p,
    alive = () => !e.dead && g.phase === "playing";
  if (e.boss === ODA_BOSS) {
    // KAESHI-GIRI RAJA IBLIS: muncul di belakang pemain, 3 tebasan kilat, lalu tembakan pistol jarak dekat (terpental + stun)
    e.attack = 19;
    const a = Math.atan2(p.x - e.x, p.z - e.z),
      q = constrainTerrain(g.wave, p.x + Math.sin(a) * 2, p.z + Math.cos(a) * 2);
    bfx(g, BFX.RSMOKE, e.x, 0, e.z, 0.7, { r: 1.6, c: 3 });
    e.x = q.x;
    e.z = q.z;
    e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
    bfx(g, BFX.RSMOKE, e.x, 0, e.z, 0.7, { r: 1.6, c: 3 });
    for (let i = 0; i < 3; i++)
      sched(g, 0.08 + i * 0.16, () => {
        if (!alive()) return;
        e.yaw = Math.atan2(g.p.x - e.x, g.p.z - e.z);
        bfx(g, BFX.RSLASH, e.x, 1.2, e.z, 0.32, {
          r: 4.5,
          y2: 1.8,
          yaw: e.yaw + (i % 2 ? 0.4 : -0.4),
          c: 4,
        });
        sfx(g, "katana");
        if (Math.hypot(g.p.x - e.x, g.p.z - e.z) < 4.6) fracHurt(g, 0.055, true);
      });
    sched(g, 0.62, () => {
      if (!alive()) return;
      e.yaw = Math.atan2(g.p.x - e.x, g.p.z - e.z);
      const ux = Math.sin(e.yaw),
        uz = Math.cos(e.yaw);
      bfx(g, BFX.RBULLET, e.x + ux * 0.9, 1.45, e.z + uz * 0.9, 0.6, {
        x2: e.x + ux * 14,
        z2: e.z + uz * 14,
        d: 0.04,
        r: 0.5,
        c: 4,
      });
      sfx(g, "teppo");
      g.shake = Math.max(g.shake, 0.6);
      if (Math.hypot(g.p.x - e.x, g.p.z - e.z) < 6 && fracHurt(g, 0.1)) {
        rKnock(g, e.x, e.z, 30);
        rStun(g, 1.2);
        gReact(g, "KAESHI-GIRI — TERPENTAL & STUN!", 4, 1.6);
      }
    });
  } else if (e.boss === GAJAH_BOSS) {
    // BALASAN BHAYANGKARA: melompat ke pemain, gada menghantam — taring bumi melingkar + stun
    e.attack = 19;
    const tx = p.x,
      tz = p.z;
    bossMove(g, e, 0.45, tx, tz, 4.5);
    sched(g, 0.45, () => {
      if (!alive()) return;
      gadaSlam(g, e.x, e.z, 5.5, true);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        earthFang(g, e.x + Math.cos(a) * 3.6, e.z + Math.sin(a) * 3.6, 1.2, 0, 1.2);
      }
      if (Math.hypot(g.p.x - e.x, g.p.z - e.z) < 5.6 && fracHurt(g, 0.17)) {
        rStun(g, 1.4);
        rKnock(g, e.x, e.z, 22);
        gReact(g, "BALASAN BHAYANGKARA — STUN!", 7, 1.6);
      }
    });
  } else {
    // ledakan instan tanpa aba-aba + pose jurus 0 yang mengamuk).
    //  Perisai surya ditepis → Cyrus melangkah ke pemain, 3 tebasan pedang api surya (aba-aba kerucut pendek, bisa di-dash),
    //  lalu cincin peringatan 0.55 dtk → LEDAKAN SURYA: terpental + terbakar. Cepat & menghukum, tapi selalu terbaca.
    e.attack = 14;
    const a = Math.atan2(p.x - e.x, p.z - e.z),
      dd = Math.hypot(p.x - e.x, p.z - e.z);
    if (dd > 2.4) {
      const q = constrainTerrain(g.wave, p.x - Math.sin(a) * 2.2, p.z - Math.cos(a) * 2.2);
      bossMove(g, e, 0.18, q.x, q.z, 0, -1);
    }
    sfx(g, "persia_horn");
    for (let i = 0; i < 3; i++) {
      const t0 = 0.22 + i * 0.28;
      sched(g, t0 - 0.2, () => {
        if (!alive()) return;
        e.yaw = Math.atan2(g.p.x - e.x, g.p.z - e.z);
        warnAt(g, e, 1, e.x, e.z, 5.2, 0.2, 0, 1, 0.75, TELE_SILENT, e.yaw);
      });
      sched(g, t0, () => {
        if (!alive()) return;
        addFx(g, FX.SLASH, e.x, 1.2, e.z, 0.32, 5.2, e.yaw + (i % 2 ? 0.45 : -0.45), 1);
        puff(g, 1, e.x + Math.sin(e.yaw) * 2.5, 1.2, e.z + Math.cos(e.yaw) * 2.5, 10, 2.5);
        sfx(g, "obs_slash");
        const dx = g.p.x - e.x,
          dz = g.p.z - e.z;
        if (
          g.p.dashT <= 0 &&
          Math.hypot(dx, dz) < 5.4 &&
          Math.abs(angDiff(Math.atan2(dx, dz), e.yaw)) < 0.85
        )
          fracHurt(g, 0.05);
      });
    }
    const tb = 1.0;
    sched(g, tb, () => {
      if (!alive()) return;
      g.tele.push({
        shape: 0,
        x: e.x,
        z: e.z,
        yaw: 0,
        r: 7.5,
        ang: 0,
        t: 0,
        dur: 0.55,
        dmg: 0,
        c: 1,
        v: TELE_SILENT,
        owner: e.id,
      });
      addFx(g, FX.DOME, e.x, 0, e.z, 0.55, 2.4, 0, 1);
      gReact(g, "\u26A0 LEDAKAN SURYA — KELUAR DARI LINGKARAN!", 1, 0.9);
    });
    sched(g, tb + 0.55, () => {
      if (!alive()) return;
      addFx(g, FX.DOME, e.x, 0, e.z, 0.6, 7.5, 0, 1);
      addFx(g, FX.RING, e.x, 0.1, e.z, 0.7, 11, 0, 1);
      addFx(g, FX.BEAM, e.x, 0, e.z, 0.7, 1.8, 0, 1);
      puff(g, 1, e.x, 1.6, e.z, 40, 8);
      g.shake = Math.max(g.shake, 0.9);
      sfx(g, "holy_boom");
      sfx(g, "boom");
      if (g.p.dashT <= 0 && Math.hypot(g.p.x - e.x, g.p.z - e.z) < 7.6 && fracHurt(g, 0.13)) {
        rKnock(g, e.x, e.z, 28);
        const rs = rstate(g);
        rs.burnT = Math.max(rs.burnT, 3);
        rs.burnTick = 0.5;
        gReact(g, "PEDANG MATAHARI — TERBAKAR!", 1, 1.6);
      }
    });
    e.wind = Math.max(e.wind, tb + 0.9);
  }
}
/** Hukuman kabur — dipanggil saat boss sedang berjalan/menunggu jeda. true = aksi dimulai. */
function guardPressure(g: Game, e: Enemy, d: number, dt: number) {
  const s = guard(e),
    c = gcfg(e),
    p = g.p,
    ph = Math.max(1, Math.min(3, e.phase));
  s.far = d > 9 ? s.far + dt : Math.max(0, s.far - dt * 2);
  if (s.far < 0.6 || s.pcd > 0) return false;
  s.far = 0;
  s.pcd = c.pcd[ph - 1]!;
  const alive = () => !e.dead && g.phase === "playing";
  e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
  // bidik ke arah gerak pemain (sedikit di depan) agar lari lurus tidak aman
  const lead = Math.min(3, d * 0.15),
    ld = Math.atan2(
      p.x + Math.sin(p.yaw ?? 0) * lead - e.x,
      p.z + Math.cos(p.yaw ?? 0) * lead - e.z,
    );
  if (e.boss === ODA_BOSS) {
    if (d > 16 && ph >= 2) {
      // SHUKUCHI: menerjang dalam api lalu menebas
      e.attack = 10;
      const ux = Math.sin(e.yaw),
        uz = Math.cos(e.yaw),
        q = constrainTerrain(g.wave, p.x - ux * 2.2, p.z - uz * 2.2),
        sx = e.x,
        sz = e.z;
      bossMove(g, e, 0.24, q.x, q.z, 0, -1);
      bfx(g, BFX.RFIRE, sx, 0, sz, 1.4, { x2: q.x, z2: q.z, r: 0.5, c: 4 });
      sfx(g, "dash");
      sched(g, 0.26, () => {
        if (!alive()) return;
        e.yaw = Math.atan2(g.p.x - e.x, g.p.z - e.z);
        warnAt(g, e, 1, e.x, e.z, 6, 0.3, 1.0 * ODA_K, 4, 1.0, TELE_SILENT);
        sched(g, 0.3, () => {
          if (alive()) {
            bfx(g, BFX.RSLASH, e.x, 1.2, e.z, 0.4, { r: 6, y2: 2.0, yaw: e.yaw, c: 4 });
            sfx(g, "katana");
          }
        });
      });
      e.wind = 0.9;
    } else {
      // TANEGASHIMA PENGEJAR: 1/2/3 tembakan kipas ke arah lari pemain
      e.attack = 18;
      const n = ph,
        warn = [0.42, 0.38, 0.34][ph - 1]!;
      for (let k = 0; k < n; k++) odaShot(g, e, ld + (k - (n - 1) / 2) * 0.13, warn, 0.85, 26);
      gReact(g, "\u26A0 TANEGASHIMA — JANGAN LARI LURUS!", 4, 1);
      e.wind = warn + 0.4;
    }
    return true;
  }
  if (e.boss === GAJAH_BOSS) {
    if (d > 16 && ph >= 2) {
      // LOMPATAN PENGEJAR: melompat ke pemain, hantaman + gelombang tanah
      e.attack = 3;
      const at = constrainTerrain(g.wave, p.x, p.z);
      warnAt(g, e, 0, at.x, at.z, 4.5, 0.85, 1.1 * GAJAH_K, 7, 0, TELE_SILENT);
      bossMove(g, e, 0.85, at.x, at.z, 6);
      sched(g, 0.85, () => {
        if (alive()) {
          gadaSlam(g, at.x, at.z, 4.5, true);
          rRing(g, at.x, at.z, 14, 11, 0.1, { dmg: e.atk * 0.7 * GAJAH_K, c: 7 });
        }
      });
      e.wind = 1.3;
    } else {
      // TARING PENGEJAR: barisan taring bumi menjalar cepat ke arah lari pemain
      e.attack = 18;
      const end = constrainTerrain(
          g.wave,
          e.x + Math.sin(ld) * (d + 4),
          e.z + Math.cos(ld) * (d + 4),
        ),
        sx = e.x,
        sz = e.z;
      rRunLane(g, e, sx, sz, end.x, end.z, 0.45, 0.4, 0.9 * GAJAH_K, 7);
      const L = Math.hypot(end.x - sx, end.z - sz),
        n = Math.max(3, Math.round(L / 2.4));
      for (let i = 1; i <= n; i++) {
        const f = i / n;
        earthFang(g, sx + (end.x - sx) * f, sz + (end.z - sz) * f, 1.1, 0.45 + 0.4 * f, 1.0);
      }
      sfx(g, "stone_fall");
      e.wind = 0.9;
    }
    return true;
  }
  // CYRUS
  if (d > 16 && ph >= 2) {
    // TERJANGAN SURYA: melesat menutup jarak + tebasan akinakes
    e.attack = 2;
    const ux = Math.sin(e.yaw),
      uz = Math.cos(e.yaw),
      q = constrainTerrain(g.wave, p.x - ux * 2.4, p.z - uz * 2.4);
    puff(g, 7, e.x, 1, e.z, 20, 5);
    bossMove(g, e, 0.25, q.x, q.z, 0, 0.03);
    sched(g, 0.27, () => {
      if (!alive()) return;
      e.yaw = Math.atan2(g.p.x - e.x, g.p.z - e.z);
      warnAt(g, e, 1, e.x, e.z, 6.5, 0.32, 1.0, 1, 1.0, TELE_SILENT);
      sched(g, 0.32, () => {
        if (alive()) {
          addFx(g, FX.SLASH, e.x, 1.3, e.z, 0.35, 6.5, e.yaw, 1, 0);
          sfx(g, "obs_slash");
        }
      });
    });
    e.wind = 0.9;
  } else {
    // HUJAN PANAH KERAJAAN: 5 lingkaran panah di sekitar tujuan lari pemain
    e.attack = 5;
    const cx = p.x + Math.sin(p.yaw ?? 0) * lead,
      cz = p.z + Math.cos(p.yaw ?? 0) * lead;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + rnd(),
        r = i === 0 ? 0 : 2.6,
        q = constrainTerrain(g.wave, cx + Math.cos(a) * r, cz + Math.sin(a) * r);
      warnAt(g, e, 0, q.x, q.z, 2.4, 0.75 + i * 0.06, 0.8, 1);
    }
    gReact(g, "\u26A0 PANAH KERAJAAN — TERUS BERGERAK!", 1, 1);
    sfx(g, "wing");
    e.wind = 0.8;
  }
  return true;
}
/** Pengali damage jurus (Oda dulu paling lemah — sekarang sedikit di atas Gajah Mada). */
const ODA_K = 1.35,
  GAJAH_K = 1.15;

// WORLD BOSS LANTAI 30: MAHAPATIH GAJAH MADA
// semua sisa efek milik Gilgamesh (retakan merah berpetir, suara Ea, kubah emas generik) DIHAPUS.
//  Elemen TANAH murni: taring/pilar batu yang MELETUS DARI TANAH (bukan batu bata dilempar), debu & gelombang gempa,
//  motif Surya Majapahit. Telegraf memakai TELE_SILENT sehingga dampaknya digambar oleh efek tanah sendiri.
/** Letusan taring bumi (visual) + debu + gempa kecil. */
function earthFang(g: Game, x: number, z: number, r: number, delay: number, life = 1.4, c = 7) {
  bfx(g, BFX.RSTONE, x, 0, z, delay + life, { d: delay, r, c, yaw: rnd() * TAU });
}
function gadaSlam(g: Game, x: number, z: number, r: number, big = false) {
  addFx(g, FX.QUAKE, x, 0.05, z, big ? 1.3 : 1, r, 0, 7);
  bfx(g, BFX.RSUN, x, 0.06, z, big ? 1.4 : 1, { r: r * 0.9, c: 7 });
  puff(g, 7, x, 0.6, z, big ? 46 : 22, r * 0.9);
  g.shake = Math.max(g.shake, big ? 1.1 : 0.7);
  sfx(g, "obs_boom");
  if (big) sfx(g, "stone_fall");
}
function gajahAI(g: Game, e: Enemy, d: number, dt: number, sm: number) {
  const p = g.p,
    s = rstate(g);
  if (s.ult && s.ult.boss === e.id) {
    e.wind = Math.max(e.wind, 0.2);
    updateBossMove(g, e, dt);
    return;
  }
  if (updateBossMove(g, e, dt)) return;
  if (guardTick(g, e, dt)) return;
  if (e.wind > 0) {
    e.wind -= dt * sm;
    return;
  }
  const gph = Math.max(1, Math.min(3, e.phase)),
    gpace = gcfg(e).pace[gph - 1]!;
  if (guardPressure(g, e, d, dt)) return;
  rApproach(g, e, d, dt, sm * gpace, e.phase === 2 ? 5 : 3.2);
  e.atkCd -= dt * sm * gpace;
  if (e.atkCd > 0) return;
  if (guardTryStance(g, e, d)) {
    e.atkCd = 0.5;
    return;
  }
  const alive = () => !e.dead && g.phase === "playing";
  const face = () => {
    e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
    return { ux: Math.sin(e.yaw), uz: Math.cos(e.yaw) };
  };
  s.casts++;
  const skill =
    e.phase === 3 && s.casts % 5 === 0
      ? 8
      : regionPick(
          e,
          e.phase === 1
            ? [0, 1, 2, 9, 10, 15]
            : e.phase === 2
              ? [3, 4, 5, 11, 12, 16]
              : [6, 7, 13, 14, 17],
        );
  e.attack = skill;
  let wind = 2;
  const W = (
    shape: 0 | 1 | 2,
    x: number,
    z: number,
    r: number,
    dur: number,
    mul: number,
    ang = 0,
    yaw = e.yaw,
  ) => warnAt(g, e, shape, x, z, r, dur, mul * GAJAH_K, 7, ang, TELE_SILENT, yaw);
  if (skill === 0) {
    // Sapuan Gada Surya: gada diayun berputar penuh — gelombang debu & motif Surya, pemain terpental.
    W(0, e.x, e.z, 7, 0.85, 1.1);
    bfx(g, BFX.RSUN, e.x, 0.05, e.z, 1.4, { r: 7, c: 7 });
    sched(g, 0.85, () => {
      if (!alive()) return;
      bfx(g, BFX.RSLASH, e.x, 1.2, e.z, 0.5, { r: 7, y2: TAU, yaw: e.yaw, c: 7 });
      gadaSlam(g, e.x, e.z, 7);
      if (Math.hypot(p.x - e.x, p.z - e.z) < 7.6) rKnock(g, e.x, e.z, 26);
      sfx(g, "obs_slash");
    });
    wind = 1.6;
  } else if (skill === 1) {
    // Terjangan Perisai Bhayangkara: menyeruduk, jejak tanah terbelah, stun bila kena.
    const { ux, uz } = face(),
      sx = e.x,
      sz = e.z;
    const end = chargeLane(g, e, e.x + ux * 14, e.z + uz * 14, 14, 0.7, 0.35, 7, 1.0);
    sched(g, 0.7, () => {
      if (alive()) {
        bossMove(g, e, 0.35, end.x, end.z, 0, 0);
        sfx(g, "dash");
      }
    });
    for (let k = 1; k <= 4; k++) {
      const f = k / 4;
      earthFang(g, sx + (end.x - sx) * f, sz + (end.z - sz) * f, 0.9, 0.7 + 0.35 * f, 0.9);
    }
    sched(g, 1.06, () => {
      if (!alive()) return;
      addFx(g, FX.QUAKE, e.x, 0.05, e.z, 0.8, 4, 0, 7);
      if (Math.hypot(p.x - e.x, p.z - e.z) < 3) {
        rStun(g, 1.0);
        g.banner = { text: "TERHANTAM PERISAI — STUN!", t: 1.2 };
      }
    });
    wind = 1.9;
  } else if (skill === 2) {
    // Panggilan Bhayangkara Elit: 3 prajurit elit bangkit dari motif Surya.
    const foes = g.enemies.filter((o) => !o.dead && o.kind !== 2).length;
    const w = waveSpec(g.wave);
    g.banner = { text: "\u201CBHAYANGKARA, MAJU!\u201D", t: 2 };
    for (let i = 0; i < Math.max(0, Math.min(3, 6 - foes)); i++) {
      const a = e.yaw + PI + (i - 1) * 0.9,
        x = e.x + Math.sin(a) * 4,
        z = e.z + Math.cos(a) * 4;
      bfx(g, BFX.RSUN, x, 0.05, z, 1.2, { r: 1.8, c: 1 });
      sched(g, 0.6, () => {
        if (!alive()) return;
        const at = constrainTerrain(g.wave, x, z);
        spawnEnemy(g, 1, w.hpMul * 0.55, w.atkMul * 0.85, at);
        const m = g.enemies[g.enemies.length - 1];
        if (m && m.kind === 1) {
          m.elite = 1;
          m.shield = m.maxShield = 0;
        }
        puff(g, 7, at.x, 0.5, at.z, 12, 3);
      });
    }
    sfx(g, "gamelan_gong");
    wind = 1.5;
  } else if (skill === 3) {
    // Lompatan Gempa Nusantara: melompat ke pemain, gada dihantam — 3 gelombang gempa (DASH tepat waktu).
    const at = constrainTerrain(g.wave, p.x, p.z);
    W(0, at.x, at.z, 4, 0.95, 1.2);
    bossMove(g, e, 0.95, at.x, at.z, 6.5);
    for (let i = 0; i < 3; i++)
      rRing(g, at.x, at.z, 22, 11, 0.95 + i * 0.6, { dmg: e.atk * 0.8, c: 7 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      earthFang(g, at.x + Math.cos(a) * 3, at.z + Math.sin(a) * 3, 1.1, 0.95, 1.2);
    }
    sched(g, 0.95, () => {
      if (alive()) gadaSlam(g, e.x, e.z, 6, true);
    });
    wind = 2.8;
  } else if (skill === 4) {
    // Taring Bumi Majapahit: gada dihantam ke tanah — 5 taring batu raksasa MELETUS dari tanah di titik bertanda.
    const pts = [{ x: p.x, z: p.z }];
    for (let i = 0; i < 4; i++) {
      const a = rnd() * TAU,
        r = 4 + rnd() * 4;
      pts.push(constrainTerrain(g.wave, p.x + Math.cos(a) * r, p.z + Math.sin(a) * r));
    }
    sched(g, 0.4, () => {
      if (alive()) gadaSlam(g, e.x, e.z, 4);
    });
    pts.forEach((q, i) =>
      sched(g, i * 0.16, () => {
        if (!alive()) return;
        W(0, q.x, q.z, 2.8, 1.1, 1.1);
        earthFang(g, q.x, q.z, 1.5, 1.1, 1.5);
        sched(g, 1.1, () => {
          if (alive()) {
            puff(g, 7, q.x, 0.5, q.z, 14, 4);
            g.shake = Math.max(g.shake, 0.45);
            sfx(g, "stone_fall");
          }
        });
      }),
    );
    wind = 2.2;
  } else if (skill === 5) {
    // Akar Batu Penjerat: duri batu merambat lurus — kena = terjerat 1.6 dtk.
    const { ux, uz } = face();
    const end = constrainTerrain(g.wave, e.x + ux * 20, e.z + uz * 20),
      sx = e.x,
      sz = e.z;
    rRunLane(g, e, sx, sz, end.x, end.z, 0.7, 0.55, 0.85, 7);
    bfx(g, BFX.RROOT, sx, 0, sz, 2.6, { x2: end.x, z2: end.z, d: 0.7, r: 1.6, c: 7 });
    for (let k = 1; k <= 3; k++)
      sched(g, 0.7 + 0.55 * (k / 3), () => {
        if (!alive()) return;
        const f = k / 3;
        if (segDist(p.x, p.z, sx, sz, sx + (end.x - sx) * f, sz + (end.z - sz) * f) < 1.7) {
          rRoot(g, 1.6);
          g.banner = { text: "TERJERAT AKAR BATU!", t: 1.2 };
        }
      });
    sched(g, 0.5, () => {
      if (alive()) gadaSlam(g, e.x, e.z, 3);
    });
    wind = 1.8;
  } else if (skill === 6) {
    // Amukan Gada Empat Penjuru: 4 ayunan gada sambil maju, ditutup hantaman dua tangan yang memecah tanah.
    for (let i = 0; i < 4; i++)
      sched(g, i * 0.45, () => {
        if (!alive()) return;
        const { ux, uz } = face();
        bossMove(g, e, 0.22, e.x + ux * 2.4, e.z + uz * 2.4, 0, -1);
        sched(g, 0.22, () => {
          if (!alive()) return;
          W(1, e.x, e.z, 6, 0.3, 0.95, 0.8);
          bfx(g, BFX.RSLASH, e.x, 1.2, e.z, 0.42, {
            r: 5.5,
            y2: 1.8,
            yaw: e.yaw + (i % 2 ? 0.3 : -0.3),
            c: 7,
            d: 0.28,
          });
          sched(g, 0.3, () => {
            if (alive()) {
              puff(g, 7, e.x + Math.sin(e.yaw) * 3, 0.5, e.z + Math.cos(e.yaw) * 3, 10, 3);
              sfx(g, "obs_slash");
            }
          });
        });
      });
    sched(g, 1.95, () => {
      if (!alive()) return;
      W(0, e.x, e.z, 6.5, 0.55, 1.4);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        earthFang(g, e.x + Math.cos(a) * 4.2, e.z + Math.sin(a) * 4.2, 1.2, 0.55, 1.1);
      }
      sched(g, 0.55, () => {
        if (alive()) gadaSlam(g, e.x, e.z, 6.5, true);
      });
    });
    wind = 3.0;
  } else if (skill === 7) {
    // Tikaman Keris Pusaka: mengisi tenaga 1.5 dtk lalu menikam lurus menembus — damage kritikal.
    const { ux, uz } = face();
    g.banner = { text: "\u26A0 TIKAMAN KERIS PUSAKA — MENGHINDAR KE SAMPING!", t: 1.6 };
    const end = chargeLane(g, e, e.x + ux * 18, e.z + uz * 18, 18, 1.5, 0.25, 1, 2.1);
    bfx(g, BFX.RKERIS, e.x, 1.3, e.z, 1.75, { x2: end.x, z2: end.z, d: 1.5, r: 1.4, c: 1 });
    bfx(g, BFX.RSUN, e.x, 0.06, e.z, 1.6, { r: 3, c: 1 });
    sched(g, 1.5, () => {
      if (alive()) {
        bossMove(g, e, 0.25, end.x, end.z, 0, -1);
        sfx(g, "keris_slash");
        sfx(g, "dash");
      }
    });
    wind = 2.3;
  } else if (skill === 9) {
    // Pukulan Gada Bumi: gada dihantam — 6 taring batu meletus berurutan lurus ke depan.
    const { ux, uz } = face();
    for (let i = 0; i < 6; i++) {
      const q = constrainTerrain(g.wave, e.x + ux * (2.6 + i * 2.4), e.z + uz * (2.6 + i * 2.4)),
        t0 = 0.7 + i * 0.12;
      W(0, q.x, q.z, 2.1, t0, 0.9);
      earthFang(g, q.x, q.z, 1.1 + i * 0.08, t0, 1.1);
    }
    sched(g, 0.7, () => {
      if (alive()) gadaSlam(g, e.x + ux * 1.6, e.z + uz * 1.6, 3.5);
    });
    wind = 1.7;
  } else if (skill === 10) {
    // Benteng Bumi Majapahit: cincin pilar batu meletus di sekitarnya, lalu gelombang tanah menyebar.
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU,
        q = constrainTerrain(g.wave, e.x + Math.cos(a) * 4.5, e.z + Math.sin(a) * 4.5);
      W(0, q.x, q.z, 1.8, 0.8, 1.0);
      earthFang(g, q.x, q.z, 1.3, 0.8, 1.6);
    }
    bfx(g, BFX.RSUN, e.x, 0.05, e.z, 1.6, { r: 5, c: 7 });
    rRing(g, e.x, e.z, 16, 10, 0.9, { dmg: e.atk * 0.7, c: 7 });
    sched(g, 0.8, () => {
      if (alive()) gadaSlam(g, e.x, e.z, 5);
    });
    wind = 2.0;
  } else if (skill === 11) {
    // Retakan Bumi Bercabang: tiga barisan duri tanah menjalar dalam kipas; terjerat bila terkena.
    const sx = e.x,
      sz = e.z;
    face();
    for (const o of [-0.55, 0, 0.55]) {
      const yaw = e.yaw + o,
        end = constrainTerrain(g.wave, sx + Math.sin(yaw) * 18, sz + Math.cos(yaw) * 18);
      rRunLane(g, e, sx, sz, end.x, end.z, 0.75, 0.6, 0.8, 7);
      bfx(g, BFX.RROOT, sx, 0, sz, 2.4, { x2: end.x, z2: end.z, d: 0.75, r: 1.4, c: 7 });
      sched(g, 1.35, () => {
        if (alive() && segDist(p.x, p.z, sx, sz, end.x, end.z) < 1.5) {
          rRoot(g, 1.2);
          g.banner = { text: "TERJEBAK RETAKAN BUMI!", t: 1.1 };
        }
      });
    }
    sched(g, 0.6, () => {
      if (alive()) gadaSlam(g, sx, sz, 3.5);
    });
    wind = 2.0;
  } else if (skill === 12) {
    // Lompatan Gada Penakluk: melompat tinggi, menghantam — cincin taring bumi meletus di sekeliling + 2 gelombang gempa.
    const at = constrainTerrain(g.wave, p.x, p.z);
    W(0, at.x, at.z, 5.5, 1.3, 1.4);
    bossMove(g, e, 1.3, at.x, at.z, 10);
    for (let i = 0; i < 2; i++)
      rRing(g, at.x, at.z, 18, 12, 1.3 + i * 0.55, { dmg: e.atk * 0.75, c: 7 });
    sched(g, 1.3, () => {
      if (!alive()) return;
      gadaSlam(g, at.x, at.z, 8, true);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU + rnd() * 0.3,
          q = constrainTerrain(g.wave, at.x + Math.cos(a) * 7, at.z + Math.sin(a) * 7);
        W(0, q.x, q.z, 2.4, 0.7, 0.9);
        earthFang(g, q.x, q.z, 1.4, 0.7, 1.4);
      }
    });
    wind = 3.0;
  } else if (skill === 13) {
    // Tarian Keris Bumi: 5 terjangan keris zig-zag, tiap ujung terjangan memunculkan taring tanah.
    for (let i = 0; i < 5; i++)
      sched(g, i * 0.55, () => {
        if (!alive()) return;
        const a = Math.atan2(p.x - e.x, p.z - e.z),
          off = (i % 2 ? 1 : -1) * 2.5;
        const tx = p.x + Math.cos(a) * off,
          tz = p.z - Math.sin(a) * off,
          dx = tx - e.x,
          dz = tz - e.z,
          l = Math.hypot(dx, dz) || 1;
        const end = chargeLane(g, e, e.x + (dx / l) * 8, e.z + (dz / l) * 8, 8, 0.3, 0.18, 1, 0.85);
        sched(g, 0.3, () => {
          if (!alive()) return;
          bossMove(g, e, 0.18, end.x, end.z, 0, -1);
          sfx(g, "keris_slash");
        });
        earthFang(g, end.x, end.z, 1.0, 0.5, 1.0);
        sched(g, 0.5, () => {
          if (alive()) {
            addFx(g, FX.QUAKE, end.x, 0.05, end.z, 0.8, 2.6, 0, 7);
            puff(g, 7, end.x, 0.5, end.z, 8, 3);
          }
        });
      });
    wind = 3.2;
  } else if (skill === 14) {
    // Pusaran Taring Bumi: 10 taring batu meletus berpilin menyempit ke pemain, ditutup pilar raksasa di pusat.
    const cx = p.x,
      cz = p.z,
      base = rnd() * TAU;
    for (let i = 0; i < 10; i++)
      sched(g, i * 0.16, () => {
        if (!alive()) return;
        const a = base + i * 0.75,
          r = 10 - i * 0.9,
          q = constrainTerrain(g.wave, cx + Math.cos(a) * r, cz + Math.sin(a) * r);
        W(0, q.x, q.z, 2.4, 0.9, 0.95);
        earthFang(g, q.x, q.z, 1.3, 0.9, 1.3);
        sched(g, 0.9, () => {
          if (alive()) {
            puff(g, 7, q.x, 0.5, q.z, 10, 4);
            g.shake = Math.max(g.shake, 0.35);
            sfx(g, "stone_fall");
          }
        });
      });
    sched(g, 2.4, () => {
      if (!alive()) return;
      const q = constrainTerrain(g.wave, cx, cz);
      W(0, q.x, q.z, 4, 0.8, 1.3);
      earthFang(g, q.x, q.z, 3, 0.8, 1.8);
      rRing(g, q.x, q.z, 14, 11, 0.8, { dmg: e.atk * 0.7, c: 7 });
      sched(g, 0.8, () => {
        if (alive()) gadaSlam(g, q.x, q.z, 5, true);
      });
    });
    wind = 3.2;
  } else if (skill === 15) {
    // Hentakan Gajah Bumi: gada dihantam 3x — tiap hentakan memecah 6 retakan tanah memancar & gelombang kejut.
    for (let k = 0; k < 3; k++)
      sched(g, k * 0.75, () => {
        if (!alive()) return;
        const sx = e.x,
          sz = e.z,
          off = k * (PI / 6);
        W(0, sx, sz, 3.4, 0.55, 1.0);
        for (let i = 0; i < 6; i++) {
          const a = off + (i / 6) * TAU,
            end = constrainTerrain(g.wave, sx + Math.sin(a) * 11, sz + Math.cos(a) * 11);
          rRunLane(g, e, sx, sz, end.x, end.z, 0.55, 0.4, 0.75, 7);
          bfx(g, BFX.RROOT, sx, 0, sz, 1.6, { x2: end.x, z2: end.z, d: 0.55, r: 1.1, c: 7 });
        }
        rRing(g, sx, sz, 12, 12, 0.55, { dmg: e.atk * 0.6, c: 7 });
        sched(g, 0.55, () => {
          if (alive()) gadaSlam(g, sx, sz, 4, k === 2);
        });
      });
    wind = 2.6;
  } else if (skill === 16) {
    // Gelombang Tanah Wilwatikta: barisan taring bumi bergulung ke depan selebar 5 jalur, sisakan celah acak.
    const { ux, uz } = face(),
      nx = -uz,
      nz = ux,
      gap = Math.floor(rnd() * 5);
    g.banner = { text: "\u201CTANAH MAJAPAHIT, BANGKITLAH!\u201D", t: 1.6 };
    for (let i = 0; i < 5; i++) {
      if (i === gap) continue;
      const o = (i - 2) * 2.6,
        sx = e.x + nx * o + ux * 1.5,
        sz = e.z + nz * o + uz * 1.5,
        end = constrainTerrain(g.wave, sx + ux * 22, sz + uz * 22);
      rRunLane(g, e, sx, sz, end.x, end.z, 0.9, 1.3, 1.0, 7);
      for (let k = 0; k < 4; k++) {
        const f = (k + 1) / 4;
        earthFang(g, sx + (end.x - sx) * f, sz + (end.z - sz) * f, 1.2, 0.9 + f * 1.3, 1.0);
      }
    }
    sched(g, 0.9, () => {
      if (alive()) gadaSlam(g, e.x, e.z, 4);
    });
    wind = 2.5;
  } else if (skill === 17) {
    // Tinju Bumi Palapa: 5 taring batu MENGEJAR posisi pemain, ditutup lingkar pilar batu yang menutup ke dalam.
    g.banner = { text: "\u201CAMUKTI PALAPA!\u201D", t: 1.8 };
    for (let i = 0; i < 5; i++)
      sched(g, i * 0.42, () => {
        if (!alive()) return;
        const q = constrainTerrain(g.wave, p.x, p.z);
        W(0, q.x, q.z, 2.6, 0.6, 1.05);
        earthFang(g, q.x, q.z, 1.4, 0.6, 1.1);
        sched(g, 0.6, () => {
          if (alive()) {
            addFx(g, FX.QUAKE, q.x, 0.05, q.z, 0.8, 2.8, 0, 7);
            g.shake = Math.max(g.shake, 0.4);
            sfx(g, "stone_fall");
          }
        });
      });
    sched(g, 2.3, () => {
      if (!alive()) return;
      const cx = p.x,
        cz = p.z;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU,
          q = constrainTerrain(g.wave, cx + Math.cos(a) * 6, cz + Math.sin(a) * 6);
        W(0, q.x, q.z, 1.8, 0.7, 0.9);
        earthFang(g, q.x, q.z, 1.1, 0.7, 1.6);
      }
      W(0, cx, cz, 3.2, 1.2, 1.4);
      rRing(g, cx, cz, 9, 9, 1.2, { dmg: e.atk * 0.8, c: 7 });
      sched(g, 1.2, () => {
        if (alive()) {
          gadaSlam(g, cx, cz, 6, true);
          sfx(g, "gamelan_gong");
        }
      });
    });
    wind = 3.8;
  } else {
    gajahUlt(g, e);
    return;
  }
  e.wind = wind;
  e.atkCd = 0.6 + rnd() * 0.5 - (e.phase - 1) * 0.12;
}
/** ULTIMATE BARU — AMUKTI PALAPA: BUMI PERTIWI MURKA.
 *  Gajah Mada melompat ke tengah & menancapkan gada. Arena terbelah 6 juring: 3 gelombang, tiap gelombang 5 juring
 *  meletuskan hutan taring batu raksasa — hanya 1 juring yang AMAN (ditandai motif Surya emas). Juring aman berpindah
 *  tiap gelombang. Penutup: pilar batu raksasa di pusat + gelombang gempa (DASH untuk menembus). */
function gajahUlt(g: Game, e: Enemy) {
  const s = rstate(g),
    R = organicArenaRadius(g.wave, 0) + 1;
  const waves = [
    { at: 1.0, warn: 1.7 },
    { at: 3.2, warn: 1.35 },
    { at: 5.1, warn: 1.1 },
  ];
  const dur = 7.0;
  s.ult = { t: 0, dur, boss: e.id, kind: 0 };
  bossMove(g, e, 0.8, 0, 0, 6);
  g.banner = { text: `ULTIMATE — ${WORLD_NUKES[5]?.hint ?? "AMUKTI PALAPA"}`, t: 3 };
  sfx(g, "gamelan_gong");
  sched(g, 0.8, () => {
    if (!e.dead) {
      gadaSlam(g, 0, 0, 7, true);
      bfx(g, BFX.RSUN, 0, 0.06, 0, dur - 0.6, { r: 6, c: 7 });
      bfx(g, BFX.RSTORM, 0, 0, 0, dur - 0.8, { r: 9, c: 7 });
    }
  });
  let safe = Math.floor(rnd() * 6);
  const half = PI / 6;
  for (const wv of waves) {
    safe = (safe + 2 + Math.floor(rnd() * 3)) % 6;
    const sIdx = safe;
    sched(g, wv.at, () => {
      if (e.dead || g.phase !== "playing") return;
      for (let k = 0; k < 6; k++) {
        const yaw = (k / 6) * TAU;
        if (k === sIdx) {
          bfx(
            g,
            BFX.RSUN,
            Math.sin(yaw) * R * 0.55,
            0.07,
            Math.cos(yaw) * R * 0.55,
            wv.warn + 0.4,
            { r: 4.2, c: 1 },
          );
          continue;
        }
        g.tele.push({
          shape: 1,
          x: 0,
          z: 0,
          yaw,
          r: R,
          ang: half,
          t: 0,
          dur: wv.warn,
          dmg: 0,
          c: 7,
          v: TELE_SILENT,
          owner: e.id,
        });
        for (let j = 0; j < 5; j++) {
          const rr = 5 + (j * (R - 6)) / 4,
            a2 = yaw + (j % 2 ? 0.22 : -0.22);
          earthFang(g, Math.sin(a2) * rr, Math.cos(a2) * rr, 1.6 + j * 0.25, wv.warn, 1.3);
        }
      }
      g.banner = {
        text: "\u26A0 BUMI PERTIWI MURKA — BERDIRI DI JURING BERMOTIF SURYA!",
        t: wv.warn,
      };
      sched(g, wv.warn, () => {
        if (e.dead || g.phase !== "playing") return;
        const p = g.p,
          pd = Math.hypot(p.x, p.z),
          pa = Math.atan2(p.x, p.z);
        const inSafe = Math.abs(angDiff(pa, (sIdx / 6) * TAU)) <= half;
        g.shake = 1.2;
        sfx(g, "obs_boom");
        sfx(g, "stone_fall");
        addFx(g, FX.QUAKE, 0, 0.05, 0, 1.2, R * 0.6, 0, 7);
        if (pd > 2 && !inSafe) nukeHit(g, 0.3);
      });
    });
  }
  sched(g, 6.3, () => {
    if (e.dead || g.phase !== "playing") return;
    earthFang(g, 0, 0, 4.5, 0, 1.6);
    rRing(g, 0, 0, R + 2, 12, 0.05, { frac: 0.18, band: 1.1, c: 7 });
    gadaSlam(g, 0, 0, 9, true);
    sfx(g, "gamelan_gong");
  });
  e.wind = dur + 0.4;
  e.atkCd = 1.6;
  e.attack = 8;
}

// WORLD BOSS LANTAI 40: ODA NOBUNAGA (RAJA IBLIS KEENAM)
// Palet: api neraka merah darah (0x9a0e14), ungu iblis (0x6a1090), asap mesiu hitam (0x18141a) — tanpa kilau emas.
// Barisan SENAPAN MELAYANG (Phantom Tanegashima) di belakang bahu Oda menembakkan semua peluru; tebasan = SABIT HITAM
// bertepi ungu. Kit: San-dan Uchi, Kurogane Battou, Shisouka, Tenka Fubu (Odachi) & ULTIMATE Dairokuten Maou.
const ODA_HELL = 3; // warna efek ungu neraka (COL[3]) — regionFx menggambar ulang semua efek lantai 40 dengan palet neraka
function odaGunNew(g: Game, e: Enemy, o: Partial<OdaGun>): OdaGun {
  const gn: OdaGun = {
    mode: 0,
    boss: e.id,
    ox: 0,
    oy: 2.4,
    oz: -0.6,
    cx: 0,
    cz: 0,
    rad: 0,
    ang: 0,
    spin: 0,
    out: false,
    x: e.x,
    y: e.y + 2.4,
    z: e.z,
    yaw: e.yaw,
    born: g.time,
    die: Infinity,
    shot: -9,
    ...o,
  };
  const s = rstate(g);
  if (s.guns.length < 64) s.guns.push(gn);
  return gn;
}
/** Barisan senapan permanen di belakang bahu (6 → 12 di bar nyawa terakhir), berbentuk kipas dua saf. */
function odaGunsEnsure(g: Game, e: Enemy) {
  const s = rstate(g),
    want = e.phase >= 3 ? 12 : 6;
  const perm = s.guns.filter((gn) => gn.mode === 0 && gn.die === Infinity && gn.boss === e.id);
  if (perm.length === want) return perm;
  s.guns = s.guns.filter((gn) => !(gn.mode === 0 && gn.die === Infinity && gn.boss === e.id));
  const out: OdaGun[] = [];
  for (let i = 0; i < want; i++) {
    const side = i % 2 ? 1 : -1,
      k = Math.floor(i / 2),
      row = k % 2;
    out.push(
      odaGunNew(g, e, {
        ox: side * (0.95 + k * 0.42),
        oy: 2.1 + row * 0.75 + k * 0.08,
        oz: -0.55 - k * 0.18,
      }),
    );
  }
  return out;
}
/** Satu tembakan dari senapan melayang: garis bidik → kilat moncong merah darah + asap mesiu hitam. */
function odaGunFire(
  g: Game,
  e: Enemy,
  gn: OdaGun,
  yaw: number,
  warn: number,
  mul: number,
  len = 24,
  w = 0.55,
  pierce = false,
) {
  const sx = gn.x + Math.sin(yaw) * 0.8,
    sz = gn.z + Math.cos(yaw) * 0.8;
  const end = { x: sx + Math.sin(yaw) * len, z: sz + Math.cos(yaw) * len };
  const s = rstate(g);
  s.lanes.push({
    x: sx,
    z: sz,
    x2: end.x,
    z2: end.z,
    t: warn,
    dmg: e.atk * mul * ODA_K,
    w,
    pierce,
  });
  bfx(g, BFX.RBULLET, sx, Math.max(1.0, gn.y), sz, warn + 0.55, {
    x2: end.x,
    z2: end.z,
    d: warn,
    r: w,
    c: pierce ? 3 : 4,
  });
  sched(g, warn, () => {
    if (e.dead) return;
    gn.shot = g.time;
    g.shake = Math.max(g.shake, pierce ? 0.45 : 0.22);
    // anti-kresek: tembakan beruntun (Tenka Fubu/salvo) cukup satu suara tiap 0.11 dtk — tidak menumpuk puluhan voice sekaligus
    if (pierce || g.time - odaSfxT > 0.11) {
      odaSfxT = g.time;
      sfx(g, pierce ? "oda_blast" : "teppo");
    }
  });
}
let odaSfxT = -9;
/** Tembakan "pistol" Oda kini keluar dari senapan melayang berikutnya (bergiliran). */
function odaShot(g: Game, e: Enemy, yaw: number, warn: number, mul: number, len = 24) {
  const guns = odaGunsEnsure(g, e),
    s = rstate(g);
  const gn = guns[s.gunRR++ % guns.length]!;
  const aim = Math.atan2(Math.sin(yaw) * 30 + e.x - gn.x, Math.cos(yaw) * 30 + e.z - gn.z);
  odaGunFire(g, e, gn, aim, warn, mul, len);
}
/** Tebasan Pedang Iblis — sabit hitam bertepi ungu neraka yang melaju membelah udara. */
function odaCrescent(
  g: Game,
  e: Enemy,
  yaw: number,
  delay: number,
  len: number,
  r: number,
  mul: number,
) {
  const x2 = e.x + Math.sin(yaw) * len,
    z2 = e.z + Math.cos(yaw) * len;
  rLane(g, e.x, e.z, x2, z2, delay + 0.25, e.atk * mul * ODA_K, r * 0.45, ODA_HELL);
  bfx(g, BFX.RSLASH, e.x, 1.1, e.z, delay + 0.7, { x2, z2, r, y2: 1.7, yaw, c: 4, d: delay });
}
function odaFireBurst(g: Game, x: number, z: number, r: number) {
  bfx(g, BFX.RFLARE, x, 0, z, 0.9, { x2: x, z2: z, d: 0, r, c: 4, yaw: 1 });
  puff(g, 4, x, 0.8, z, 12, r);
}
/** SHISOUKA — pistol ditarik tepat di depan wajah: ledakan mesiu kerucut + hentakan yang MEMENTALKAN pemain. */
function odaShisouka(g: Game, e: Enemy, t0: number, mul = 1.3) {
  const p = g.p,
    alive = () => !e.dead && g.phase === "playing";
  e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
  warnAt(g, e, 1, e.x, e.z, 6.2, t0, mul * ODA_K, 4, 0.55, TELE_SILENT, e.yaw);
  bfx(g, BFX.RBLAST, e.x, 1.4, e.z, t0 + 0.9, { d: t0, r: 6.2, yaw: e.yaw, c: 3 });
  sched(g, t0, () => {
    if (!alive()) return;
    sfx(g, "oda_blast");
    g.shake = Math.max(g.shake, 0.7);
    const dx = p.x - e.x,
      dz = p.z - e.z,
      dd = Math.hypot(dx, dz);
    if (dd < 6.6 && Math.abs(angDiff(Math.atan2(dx, dz), e.yaw)) < 0.65) rKnock(g, e.x, e.z, 26);
  });
}
/** KUROGANE BATTOU — kuda-kuda menyarungkan (aura ungu di kaki), melesat 0.15 dtk menembus pemain; jalur pedang
 *  meninggalkan retakan hitam di udara yang lalu meledak beruntun dengan api neraka ungu. */
function odaBattou(g: Game, e: Enemy, stance: number, len: number, mul: number) {
  const p = g.p,
    alive = () => !e.dead && g.phase === "playing";
  e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
  const ux = Math.sin(e.yaw),
    uz = Math.cos(e.yaw),
    sx = e.x,
    sz = e.z;
  const end = constrainTerrain(g.wave, e.x + ux * len, e.z + uz * len);
  const s = rstate(g);
  s.lanes.push({
    x: sx,
    z: sz,
    x2: end.x,
    z2: end.z,
    t: stance + 0.08,
    dmg: e.atk * mul * ODA_K,
    w: 1.1,
  });
  bfx(g, BFX.RBULLET, sx, 0.2, sz, stance + 0.1, {
    x2: end.x,
    z2: end.z,
    d: stance,
    r: 1.1,
    c: ODA_HELL,
  });
  bfx(g, BFX.RRING, e.x, 0, e.z, stance, { d: stance, r: 2.2, y2: 1, c: ODA_HELL });
  bfx(g, BFX.RSMOKE, e.x, 0, e.z, stance, { r: 1.6, c: ODA_HELL });
  sfx(g, "oda_iai");
  sched(g, stance, () => {
    if (!alive()) return;
    bossMove(g, e, 0.15, end.x, end.z, 0, -1);
    bfx(g, BFX.RRIFT, sx, 1.3, sz, 1.6, { x2: end.x, z2: end.z, d: 0.15, r: 1, c: ODA_HELL });
    g.shake = Math.max(g.shake, 0.5);
  });
  const n = Math.max(4, Math.round(len / 2.6));
  for (let k = 1; k <= n; k++) {
    const f = k / n,
      qx = sx + (end.x - sx) * f,
      qz = sz + (end.z - sz) * f,
      t1 = stance + 0.45 + k * 0.08;
    warnAt(g, e, 0, qx, qz, 2.3, t1, 0.75 * ODA_K, 4, 0, TELE_SILENT);
    sched(g, t1, () => {
      if (alive()) {
        odaFireBurst(g, qx, qz, 2.3);
        if (k % 2) sfx(g, "oda_rift");
      }
    });
  }
  return end;
}
function odaAI(g: Game, e: Enemy, d: number, dt: number, sm: number) {
  const p = g.p,
    s = rstate(g);
  odaGunsEnsure(g, e);
  if (s.ult && s.ult.boss === e.id) {
    // Domain Honno-ji: Oda melayang di atas lambang Mon Oda selama ultimate
    const u = s.ult.t / s.ult.dur;
    if (!e.mv)
      e.y = 3.2 * Math.min(1, s.ult.t / 0.9) * (u < 0.86 ? 1 : Math.max(0, 1 - (u - 0.86) / 0.06));
    e.wind = Math.max(e.wind, 0.2);
    updateBossMove(g, e, dt);
    return;
  }
  if (updateBossMove(g, e, dt)) return;
  if (guardTick(g, e, dt)) return;
  if (e.wind > 0) {
    e.wind -= dt * sm;
    return;
  }
  const ph = Math.max(1, Math.min(3, e.phase)),
    pace = gcfg(e).pace[ph - 1]!;
  if (guardPressure(g, e, d, dt)) return;
  rApproach(g, e, d, dt, sm * pace, ph === 2 ? 5 : 2.8);
  e.atkCd -= dt * sm * pace;
  if (e.atkCd > 0) return;
  if (guardTryStance(g, e, d)) {
    e.atkCd = 0.4;
    return;
  }
  const alive = () => !e.dead && g.phase === "playing";
  const face = () => {
    e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
    return { ux: Math.sin(e.yaw), uz: Math.cos(e.yaw) };
  };
  s.casts++;
  const skill =
    ph === 3 && s.casts % 6 === 0
      ? 8
      : regionPick(
          e,
          ph === 1
            ? [0, 3, 7, 2, 15, 10]
            : ph === 2
              ? [3, 7, 0, 4, 11, 5, 9]
              : [17, 7, 6, 3, 13, 0, 14],
        );
  e.attack = skill;
  let wind = 2;
  const W = (
    shape: 0 | 1 | 2,
    x: number,
    z: number,
    r: number,
    dur: number,
    mul: number,
    ang = 0,
    yaw = e.yaw,
  ) => warnAt(g, e, shape, x, z, r, dur, mul * ODA_K, 4, ang, TELE_SILENT, yaw);
  const R = organicArenaRadius(g.wave, 0) - 1.5;
  const odachi = ph === 3,
    reach = odachi ? 1.55 : 1; // Fase 3: odachi — jangkauan tebasan +55%
  const slashAt = (t0: number, r: number, span: number, yawOff = 0, mul = 1) => {
    W(1, e.x, e.z, r * reach, t0, mul, Math.min(PI * 0.95, span / 2));
    sched(g, t0, () => {
      if (alive()) {
        bfx(g, BFX.RSLASH, e.x, 1.2, e.z, 0.42, {
          r: r * reach,
          y2: span,
          yaw: e.yaw + yawOff,
          c: 4,
        });
        sfx(g, "katana");
        if (odachi) g.shake = Math.max(g.shake, 0.35);
      }
    });
  };
  if (skill === 0) {
    // HESHIKIRI SANREN → SHISOUKA: 3 tebasan menerjang, lalu pistol ditembakkan tepat di depan wajah pemain
    const gaps = [0, 0.4, 0.75];
    gaps.forEach((t0, i) =>
      sched(g, t0, () => {
        if (!alive()) return;
        const { ux, uz } = face();
        const step = Math.min(2.2, Math.max(0, Math.hypot(p.x - e.x, p.z - e.z) - 1.6));
        bossMove(g, e, 0.14, e.x + ux * step, e.z + uz * step, 0, -1);
        sched(g, 0.06, () => {
          if (alive()) slashAt(0.28, 6, 1.9, i === 0 ? -0.35 : i === 1 ? 0.35 : 0, 0.95);
        });
      }),
    );
    sched(g, 1.15, () => {
      if (!alive()) return;
      const { ux, uz } = face(),
        dd = Math.hypot(p.x - e.x, p.z - e.z);
      if (dd > 2.2) bossMove(g, e, 0.12, e.x + ux * (dd - 1.6), e.z + uz * (dd - 1.6), 0, -1);
      sched(g, 0.13, () => {
        if (alive()) odaShisouka(g, e, 0.32, 1.35);
      });
    });
    wind = 1.9;
  } else if (skill === 2) {
    // HIKI-UCHI: lompat mundur sambil 2 senapan melayang menembak, lalu menerjang balik menembus
    const { ux, uz } = face();
    bossMove(g, e, 0.22, e.x - ux * 3.5, e.z - uz * 3.5, 1.2, -1);
    sched(g, 0.3, () => {
      if (alive()) {
        face();
        odaShot(g, e, e.yaw - 0.08, 0.32, 0.8);
      }
    });
    sched(g, 0.6, () => {
      if (alive()) {
        face();
        odaShot(g, e, e.yaw + 0.08, 0.32, 0.8);
      }
    });
    sched(g, 1.05, () => {
      if (alive()) odaBattou(g, e, 0.35, 13, 1.0);
    });
    wind = 2.0;
  } else if (skill === 3) {
    // SAN-DAN UCHI: TIGA RIBU SENAPAN IBLIS — Oda menyilangkan tangan, 8 senapan hantu muncul dua saf.
    //  Saf 1: salvo horizontal cepat → tirai asap hitam. Saf 2: mengunci arah lari → tembakan tembus (armor-piercing).
    const { ux, uz } = face(),
      nx = uz,
      nz = -ux,
      n = ph === 3 ? 6 : 4;
    g.banner = { text: "\u201CSAN-DAN UCHI — TIGA RIBU SENAPAN!\u201D", t: 1.3 };
    const row1: OdaGun[] = [],
      row2: OdaGun[] = [];
    for (let i = 0; i < n; i++) {
      const side = (i - (n - 1) / 2) * 1.05;
      row1.push(
        odaGunNew(g, e, {
          mode: 2,
          x: e.x + nx * side - ux * 0.6,
          z: e.z + nz * side - uz * 0.6,
          y: 1.5,
          yaw: e.yaw,
          die: g.time + 3.2,
        }),
      );
      row2.push(
        odaGunNew(g, e, {
          mode: 2,
          x: e.x + nx * side * 0.9 - ux * 1.2,
          z: e.z + nz * side * 0.9 - uz * 1.2,
          y: 2.6,
          yaw: e.yaw,
          die: g.time + 3.2,
        }),
      );
    }
    bfx(g, BFX.RSMOKE, e.x, 0, e.z, 0.8, { r: 2.4, c: ODA_HELL });
    row1.forEach((gn, i) => {
      for (let v = 0; v < 2; v++)
        sched(g, 0.55 + i * 0.07 + v * 0.36, () => {
          if (!alive()) return;
          const yaw = Math.atan2(p.x - gn.x, p.z - gn.z) + (v ? 0.22 : -0.22) * (i % 2 ? 1 : -1);
          gn.yaw = yaw;
          odaGunFire(g, e, gn, yaw, 0.4, 0.6, 24, 0.5);
          const mx = gn.x + Math.sin(yaw) * 6,
            mz = gn.z + Math.cos(yaw) * 6;
          bfx(g, BFX.RSMOKE, mx, 0, mz, 2.6, { d: 0.4, r: 2.6, c: 6 });
        });
    });
    sched(g, 1.6, () => {
      if (!alive()) return;
      // kunci posisi lari pemain (prediksi arah gerak)
      const lead = 2.4,
        tx = p.x + Math.sin(p.yaw ?? 0) * lead,
        tz = p.z + Math.cos(p.yaw ?? 0) * lead;
      row2.forEach((gn, i) =>
        sched(g, i * 0.12, () => {
          if (!alive()) return;
          const yaw = Math.atan2(tx - gn.x, tz - gn.z);
          gn.yaw = yaw;
          odaGunFire(
            g,
            e,
            gn,
            yaw,
            0.7,
            i === Math.floor(n / 2) ? 1.6 : 0.9,
            28,
            i === Math.floor(n / 2) ? 1.0 : 0.6,
            true,
          );
        }),
      );
    });
    wind = 2.6;
  } else if (skill === 4) {
    // TEBAS & SHISOUKA: tebasan silang lalu ledakan mesiu jarak dekat + 2 senapan bahu menembak
    face();
    slashAt(0.4, 6.5, 1.9, -0.3, 1.0);
    sched(g, 0.62, () => {
      if (alive()) odaShisouka(g, e, 0.3, 1.2);
    });
    sched(g, 1.05, () => {
      if (!alive()) return;
      face();
      odaShot(g, e, e.yaw + 0.18, 0.4, 0.7, 22);
      odaShot(g, e, e.yaw - 0.18, 0.4, 0.7, 22);
    });
    wind = 1.7;
  } else if (skill === 5) {
    // LANGIT NERAKA: senapan melayang membidik ke langit — titik-titik (termasuk tujuan lari) dihujani peluru api neraka
    const lx = p.x + Math.sin(p.yaw ?? 0) * 3,
      lz = p.z + Math.cos(p.yaw ?? 0) * 3;
    const pts = [{ x: p.x, z: p.z }, constrainTerrain(g.wave, lx, lz)];
    for (let i = 0; i < 4; i++) {
      const a = rnd() * TAU,
        r = 3 + rnd() * 5;
      pts.push(constrainTerrain(g.wave, p.x + Math.cos(a) * r, p.z + Math.sin(a) * r));
    }
    const guns = odaGunsEnsure(g, e);
    guns.forEach((gn, i) =>
      sched(g, 0.15 + i * 0.06, () => {
        if (alive()) {
          gn.shot = g.time;
        }
      }),
    );
    sfx(g, "oda_volley");
    pts.forEach((q, i) => {
      const t0 = 1.0 + i * 0.08;
      W(0, q.x, q.z, 3.0, t0, 0.9);
      bfx(g, BFX.RFLARE, q.x, 0, q.z, t0 + 0.5, {
        x2: q.x,
        z2: q.z,
        d: t0 - 0.4,
        r: 3.0,
        c: 4,
        yaw: 1,
      });
      sched(g, t0, () => {
        if (alive()) rFire(g, q.x, q.z, q.x, q.z, 2.6, 2.8, e.atk * 0.18 * ODA_K);
      });
    });
    wind = 1.7;
  } else if (skill === 6) {
    // ODACHI: PEMBELAH LANGIT — sapuan 220° raksasa, lalu 3 sabit hitam neraka melesat dalam kipas
    face();
    g.banner = { text: "\u26A0 ODACHI — PEMBELAH LANGIT!", t: 1.2 };
    slashAt(0.7, 7.5, 3.8, 0, 1.25);
    sched(g, 0.7, () => {
      if (alive()) {
        odaFireBurst(g, e.x, e.z, 4);
        g.shake = Math.max(g.shake, 0.8);
        sfx(g, "oda_rift");
      }
    });
    for (const o of [-0.5, 0, 0.5]) odaCrescent(g, e, e.yaw + o, 0.95, 22, 5, 0.9);
    wind = 1.9;
  } else if (skill === 7) {
    // KUROGANE BATTOU: IAI PEMBELAH DIMENSI (2x di bar nyawa terakhir)
    g.banner = { text: "\u26A0 KUROGANE BATTOU — IAI PEMBELAH DIMENSI!", t: 1.1 };
    odaBattou(g, e, ph === 3 ? 0.8 : 0.95, ph === 3 ? 20 : 16, 1.4);
    if (ph >= 2)
      sched(g, ph === 3 ? 1.75 : 2.0, () => {
        if (alive()) odaBattou(g, e, 0.6, 16, 1.2);
      });
    wind = ph >= 2 ? 3.0 : 2.0;
  } else if (skill === 9) {
    // TSUKI KURO: 3 sabit hitam bergelombang kiri-tengah-kanan
    for (let i = 0; i < 3; i++)
      sched(g, i * 0.38, () => {
        if (!alive()) return;
        face();
        const o = i === 0 ? -0.35 : i === 1 ? 0.35 : 0;
        slashAt(0.32, 5.5, 2.2, o, 0.9);
        odaCrescent(g, e, e.yaw + o, 0.32, 22, 5, 0.9);
      });
    wind = 1.7;
  } else if (skill === 10) {
    // SHUKUCHI: 2x lenyap dalam asap mesiu hitam & muncul di samping pemain, langsung menebas
    for (let i = 0; i < 2; i++)
      sched(g, i * 0.75, () => {
        if (!alive()) return;
        const a = Math.atan2(p.x - e.x, p.z - e.z) + (i ? 1.2 : -1.2),
          q = constrainTerrain(g.wave, p.x + Math.sin(a) * 2.6, p.z + Math.cos(a) * 2.6);
        bfx(g, BFX.RSMOKE, e.x, 0, e.z, 0.7, { r: 1.5, c: ODA_HELL });
        bossMove(g, e, 0.16, q.x, q.z, 0, -1);
        sched(g, 0.18, () => {
          if (!alive()) return;
          face();
          bfx(g, BFX.RSMOKE, e.x, 0, e.z, 0.6, { r: 1.3, c: ODA_HELL });
          slashAt(0.34, 5.5, 2.0, 0, 1.0);
        });
      });
    wind = 1.75;
  } else if (skill === 11) {
    // BADAI TANEGASHIMA HANTU: 8 senapan berputar mengelilingi Oda, menembak keluar bergantian (2–3 putaran)
    const rounds = ph === 3 ? 3 : 2,
      guns: OdaGun[] = [];
    for (let k = 0; k < 8; k++)
      guns.push(
        odaGunNew(g, e, {
          mode: 1,
          cx: 1e9,
          rad: 2.0,
          ang: (k / 8) * TAU,
          spin: 1.1,
          oy: 1.8,
          out: true,
          die: g.time + rounds * 0.9 + 1.4,
        }),
      );
    for (let w = 0; w < rounds; w++)
      sched(g, 0.5 + w * 0.9, () => {
        if (alive()) {
          guns.forEach((gn) => odaGunFire(g, e, gn, gn.ang, 0.6, 0.6, 22));
          sfx(g, "oda_volley");
        }
      });
    wind = 0.9 * rounds + 0.9;
  } else if (skill === 12) {
    // BOM HOROKU (cadangan)
    const pts = [{ x: p.x, z: p.z }];
    for (let i = 0; i < 4; i++) {
      const a = rnd() * TAU,
        r = 3 + rnd() * 5;
      pts.push(constrainTerrain(g.wave, p.x + Math.cos(a) * r, p.z + Math.sin(a) * r));
    }
    for (const q of pts) {
      W(0, q.x, q.z, 2.8, 1.05, 1.0);
      bfx(g, BFX.RFLARE, q.x, 0, q.z, 1.5, { x2: q.x, z2: q.z, d: 0.65, r: 2.8, c: 4, yaw: 1 });
      sched(g, 1.05, () => {
        if (alive()) {
          rFire(g, q.x, q.z, q.x, q.z, 2.3, 2.6, e.atk * 0.18 * ODA_K);
          odaFireBurst(g, q.x, q.z, 2.8);
        }
      });
    }
    sched(g, 1.05, () => {
      if (alive()) sfx(g, "boom");
    });
    wind = 1.7;
  } else if (skill === 13) {
    // BAYANGAN RAJA IBLIS (Odachi): 3 kali muncul mengelilingi pemain & menebas lebar
    for (let i = 0; i < 3; i++)
      sched(g, i * 0.7, () => {
        if (!alive()) return;
        const a = rnd() * TAU,
          q = constrainTerrain(g.wave, p.x + Math.cos(a) * 4.2, p.z + Math.sin(a) * 4.2);
        bfx(g, BFX.RSMOKE, e.x, 0, e.z, 0.8, { r: 1.6, c: ODA_HELL });
        bossMove(g, e, 0.18, q.x, q.z, 0, -1);
        sched(g, 0.2, () => {
          if (!alive()) return;
          face();
          bfx(g, BFX.RSMOKE, e.x, 0, e.z, 0.7, { r: 1.4, c: ODA_HELL });
          slashAt(0.34, 5.5, 2.2, 0, 1.1);
        });
      });
    sched(g, 2.2, () => {
      if (alive()) odaShisouka(g, e, 0.3, 1.2);
    });
    wind = 2.8;
  } else if (skill === 14) {
    // NERAKA HONNO-JI: dinding api membelah arena (cari celahnya), lalu silang kedua
    const a0 = rnd() * TAU;
    const wall = (a: number, offs: number[], t0: number) =>
      sched(g, t0, () => {
        if (!alive()) return;
        const dx = Math.cos(a),
          dz = Math.sin(a),
          nx = -dz,
          nz = dx;
        for (const o of offs) {
          const x1 = nx * o - dx * R,
            z1 = nz * o - dz * R,
            x2 = nx * o + dx * R,
            z2 = nz * o + dz * R;
          s.lanes.push({ x: x1, z: z1, x2, z2, t: 1.0, dmg: e.atk * 0.9 * ODA_K, w: 1.3 });
          bfx(g, BFX.RFIRE, x1, 0, z1, 1.0, { x2, z2, r: 0.35, c: 4 });
          sched(g, 1.0, () => {
            if (alive()) rFire(g, x1, z1, x2, z2, 1.0, 2.4, e.atk * 0.18 * ODA_K);
          });
        }
        sched(g, 1.0, () => {
          if (alive()) {
            sfx(g, "boom");
            g.shake = Math.max(g.shake, 0.5);
          }
        });
      });
    const sh = (rnd() - 0.5) * 3;
    wall(a0, [-12 + sh, -6 + sh, sh, 6 + sh, 12 + sh], 0);
    wall(
      a0 + PI / 2,
      [-9, -3, 3, 9].map((o) => o + sh),
      1.8,
    );
    sched(g, 1.2, () => {
      if (alive()) {
        face();
        odaShot(g, e, e.yaw, 0.35, 0.8);
      }
    });
    wind = 3.0;
  } else if (skill === 15) {
    // TEBASAN SALIB: dua tebasan X lalu 3 sabit hitam neraka melesat
    face();
    slashAt(0.45, 7, 1.6, 0.5, 1.0);
    sched(g, 0.25, () => {
      if (alive()) slashAt(0.45, 7, 1.6, -0.5, 1.0);
    });
    for (const o of [-0.45, 0, 0.45]) odaCrescent(g, e, e.yaw + o, 0.85, 20, 3.5, 0.85);
    wind = 1.6;
  } else if (skill === 17) {
    // TENKA FUBU: HUJAN SENAPAN NERAKA — odachi dihunjam ke tengah lantai, puluhan laras membentuk kubah membidik keluar,
    //  lalu menembak BERPUTAR searah jarum jam seperti badai mesiu. Celah di antara laras + dash = selamat.
    g.banner = { text: "\u201CTENKA FUBU — SELURUH NEGERI DI BAWAH SENAPANKU!\u201D", t: 2 };
    bossMove(g, e, 0.9, 0, 0, 6);
    W(0, 0, 0, 4.2, 0.9, 1.3);
    sched(g, 0.9, () => {
      if (!alive()) return;
      odaFireBurst(g, 0, 0, 4.2);
      addFx(g, FX.QUAKE, 0, 0.05, 0, 1, 6, 0, 4);
      g.shake = 1;
      sfx(g, "taiko");
      sfx(g, "oda_rift");
    });
    const N = 24,
      guns: OdaGun[] = [];
    for (let k = 0; k < N; k++) {
      const tier = k % 3;
      guns.push(
        odaGunNew(g, e, {
          mode: 1,
          cx: 0,
          cz: 0,
          rad: 2.2 + tier * 0.55,
          ang: (k / N) * TAU,
          spin: 0.35,
          oy: 1.0 + tier * 1.0,
          out: true,
          born: g.time + 0.9,
          die: g.time + 6.2,
        }),
      );
    }
    for (let rev = 0; rev < 2; rev++)
      for (let k = 0; k < N; k++) {
        const gn = guns[k]!,
          t0 = 1.5 + rev * (N * 0.085 + 0.3) + k * 0.085;
        sched(g, t0, () => {
          if (alive()) odaGunFire(g, e, gn, gn.ang, 0.42, 0.75, 30, 0.55);
        });
      }
    sched(g, 1.5, () => {
      if (alive()) sfx(g, "oda_volley");
    });
    sched(g, 3.0, () => {
      if (alive()) sfx(g, "oda_volley");
    });
    wind = 5.6;
  } else {
    odaUlt(g, e);
    return;
  }
  e.wind = wind;
  e.atkCd = 0.5 + rnd() * 0.45 - (ph - 1) * 0.1;
}
/** ULTIMATE — DAIROKUTEN MAOU: DOMAIN HONNO-JI & EKSEKUSI SALVO.
 *  Oda melayang di atas lambang Mon Oda raksasa merah darah; lingkaran senapan iblis berputar di punggungnya.
 *  Tiga barisan salvo raksasa menyapu arena bergiliran (baca garis tembak, berdiri di celah atau DASH menembus),
 *  ditutup tebasan Odachi raksasa dari langit yang membelah tanah. */
function odaUlt(g: Game, e: Enemy) {
  const s = rstate(g),
    R = organicArenaRadius(g.wave, 0) - 0.5,
    p = g.p;
  const alive = () => !e.dead && g.phase === "playing";
  const dur = 11.2;
  s.ult = { t: 0, dur, boss: e.id, kind: 2 };
  g.banner = { text: `ULTIMATE — ${WORLD_NUKES[6]?.hint ?? "DAIROKUTEN MAOU"}`, t: 3 };
  bossMove(g, e, 0.8, 0, 0, 3);
  sfx(g, "honnoji");
  sfx(g, "taiko");
  for (let k = 0; k < 16; k++)
    odaGunNew(g, e, {
      mode: 1,
      cx: 1e9,
      rad: 2.6,
      ang: (k / 16) * TAU,
      spin: 1.2,
      oy: 1.6 + (k % 2) * 0.5,
      out: true,
      die: g.time + dur - 1.6,
    });
  const salvo = (t0: number, a: number, step: number, shift: number) => {
    sched(g, t0 - 1.1, () => {
      if (alive())
        g.banner = {
          text: "\u26A0 SALVO RAJA IBLIS — BACA GARIS TEMBAK, BERDIRI DI CELAH ATAU DASH MENEMBUS!",
          t: 1.2,
        };
    });
    sched(g, t0 - 1.3, () => {
      if (!alive()) return;
      const dx = Math.cos(a),
        dz = Math.sin(a),
        nx = -dz,
        nz = dx;
      for (let o = -R + shift; o <= R; o += step) {
        const x1 = nx * o - dx * (R + 3),
          z1 = nz * o - dz * (R + 3),
          x2 = nx * o + dx * (R + 3),
          z2 = nz * o + dz * (R + 3);
        s.lanes.push({ x: x1, z: z1, x2, z2, t: 1.3, dmg: e.atk * 1.5 * ODA_K, w: 0.7 });
        bfx(g, BFX.RBULLET, x1, 1.6, z1, 1.85, { x2, z2, d: 1.3, r: 0.7, c: 4 });
      }
    });
    sched(g, t0, () => {
      if (alive()) {
        sfx(g, "oda_volley");
        sfx(g, "teppo");
        g.shake = Math.max(g.shake, 0.8);
        for (const gn of s.guns) if (gn.boss === e.id && gn.mode === 1) gn.shot = g.time;
      }
    });
  };
  const a0 = Math.atan2(p.z, p.x) + PI / 2;
  salvo(2.4, a0, 3.3, 0);
  salvo(4.6, a0 + PI / 2, 3.3, 1.2);
  salvo(6.8, a0 + PI / 4, 2.9, 0.6);
  // penutup: tebasan Odachi raksasa dari langit membelah tanah melewati posisi pemain
  sched(g, 7.9, () => {
    if (!alive()) return;
    const yaw = Math.atan2(p.x - e.x, p.z - e.z),
      ux = Math.sin(yaw),
      uz = Math.cos(yaw);
    const x1 = e.x - ux * R,
      z1 = e.z - uz * R,
      x2 = e.x + ux * R * 1.6,
      z2 = e.z + uz * R * 1.6;
    g.banner = { text: "\u26A0 TEBASAN ODACHI DARI LANGIT — KELUAR DARI GARIS MERAH!", t: 1.6 };
    bfx(g, BFX.RBULLET, x1, 0.2, z1, 1.7, { x2, z2, d: 1.6, r: 3.0, c: 4 });
    sched(g, 1.6, () => {
      if (!alive()) return;
      bfx(g, BFX.RRIFT, x1, 1.0, z1, 2.4, { x2, z2, d: 0, r: 3, c: ODA_HELL });
      bfx(g, BFX.RSLASH, e.x, 1.5, e.z, 0.7, { r: 9, y2: 1.2, yaw, c: 4 });
      addFx(g, FX.QUAKE, e.x, 0.05, e.z, 1.4, 8, 0, 4);
      g.shake = 1.4;
      sfx(g, "excal_boom");
      sfx(g, "oda_rift");
      if (segDist(p.x, p.z, x1, z1, x2, z2) < 3.35 && p.iframe <= 0) nukeHit(g, 0.55);
      for (let k = 1; k <= 8; k++) {
        const f = k / 8,
          qx = x1 + (x2 - x1) * f,
          qz = z1 + (z2 - z1) * f;
        sched(g, k * 0.07, () => {
          if (alive()) {
            const q = constrainTerrain(g.wave, qx, qz);
            odaFireBurst(g, q.x, q.z, 2.6);
          }
        });
      }
    });
  });
  e.wind = dur;
  e.atkCd = 1.4;
  e.attack = 8;
}

// MOB REGION: DUKUN TELUH / ONNA-ONMYOJI
function regionCaster(g: Game, e: Enemy) {
  const p = g.p;
  if (e.zone === 5) {
    // Dukun Teluh: asap teluh hijau di posisi pemain
    g.tele.push({
      shape: 0,
      x: p.x,
      z: p.z,
      yaw: 0,
      r: 2.8,
      ang: 0,
      t: 0,
      dur: 1.1,
      dmg: e.atk * 1.0,
      c: 5,
      v: 0,
      owner: e.id,
    });
    bfx(g, BFX.RSMOKE, p.x, 0, p.z, 2.2, { d: 0.9, r: 2.8, c: 5 });
  } else {
    // Onna-Onmyoji: 3 jimat ofuda melayang lalu meledak kecil
    for (let i = 0; i < 3; i++) {
      const a = rnd() * TAU,
        r = i === 0 ? 0 : 1.6 + rnd() * 1.8,
        x = p.x + Math.cos(a) * r,
        z = p.z + Math.sin(a) * r;
      g.tele.push({
        shape: 0,
        x,
        z,
        yaw: 0,
        r: 1.7,
        ang: 0,
        t: 0,
        dur: 1.0 + i * 0.15,
        dmg: e.atk * 0.55,
        c: 3,
        v: 0,
        owner: e.id,
      });
      bfx(g, BFX.RFOX, e.x, 1.4, e.z, 1.0 + i * 0.15, { x2: x, z2: z, r: 0.5, c: 3, yaw: 1 });
    }
  }
}

// MINI-BOSS REGION (MINI_BOSSES 16-23)
/** skill ke-4 mini/elite boss region Nusantara (16-19) & Jepang (20-23). Mengembalikan lama wind-up. */
function regionMiniFourth(
  g: Game,
  e: Enemy,
  id: number,
  W: WarnFn,
  alive: () => boolean,
  face: () => { ux: number; uz: number },
  around: (r0: number, r1: number) => { x: number; z: number },
  rage: number,
) {
  const p = g.p;
  if (id === 16) {
    // Trisula Mutiara Samudra: 3 semburan air mengejar pemain, lalu 10 mutiara laut memancar dari sang Ratu.
    for (let i = 0; i < 3; i++)
      sched(g, i * 0.45, () => {
        if (!alive()) return;
        const q = constrainTerrain(g.wave, p.x, p.z);
        W(0, q.x, q.z, 2.6, 0.7, 0.95);
        bfx(g, BFX.RSTORM, q.x, 0, q.z, 1.0, { r: 2.6, c: 0 });
        sched(g, 0.7, () => {
          if (alive()) {
            puff(g, 0, q.x, 1, q.z, 14, 6);
            sfx(g, "boom");
          }
        });
      });
    sched(g, 1.5, () => {
      if (!alive()) return;
      for (let k = 0; k < 10 + rage * 2; k++) {
        const a = (k / (10 + rage * 2)) * TAU,
          vx = Math.sin(a),
          vz = Math.cos(a);
        rLane(g, e.x + vx, e.z + vz, e.x + vx * 15, e.z + vz * 15, 0.8, e.atk * 0.7, 0.6, 5);
      }
    });
    return 2.6;
  }
  if (id === 17) {
    // Ajian Brajamusti Guntur: 3 tukikan dari langit beruntun ke posisi pemain, tiap hentakan memanggil petir & gelombang.
    for (let i = 0; i < 3; i++)
      sched(g, i * 0.95, () => {
        if (!alive()) return;
        const q = constrainTerrain(g.wave, p.x, p.z);
        W(0, q.x, q.z, 3.6, 0.75, 1.15);
        bossMove(g, e, 0.75, q.x, q.z, 6);
        sched(g, 0.75, () => {
          if (!alive()) return;
          bfx(g, BFX.RBOLT, q.x, 0, q.z, 0.6, { r: 2.4, c: 1 });
          addFx(g, FX.QUAKE, q.x, 0.05, q.z, 1, 3.6, 0, 1);
          g.shake = Math.max(g.shake, 0.6);
          sfx(g, "thunder");
        });
      });
    return 3.2;
  }
  if (id === 18) {
    // Kutukan Rangda — Leak Terbang: kepala-kepala leak berapi meluncur dari sekeliling menuju pemain, asap teluh di pusat.
    const cx = p.x,
      cz = p.z,
      n = 6 + rage * 2;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        sx = cx + Math.cos(a) * 9,
        sz = cz + Math.sin(a) * 9;
      rLane(g, sx, sz, cx, cz, 1.1, e.atk * 0.65, 0.7, 3);
      bfx(g, BFX.RFOX, sx, 1.6, sz, 1.1, { x2: cx, z2: cz, r: 0.7, c: 3 });
    }
    W(0, cx, cz, 3.2, 1.4, 1.0);
    sched(g, 1.4, () => {
      if (alive()) {
        bfx(g, BFX.RSMOKE, cx, 0, cz, 2.6, { d: 0, r: 3.2, c: 5 });
        sfx(g, "holy_boom");
      }
    });
    return 2.2;
  }
  if (id === 19) {
    // Amukan Kerbau Kelud: 3 serudukan zig-zag beruntun, tiap ujung meledakkan magma Kelud.
    for (let i = 0; i < 3; i++)
      sched(g, i * 0.85, () => {
        if (!alive()) return;
        const { ux, uz } = face();
        const end = chargeLane(g, e, e.x + ux * 11, e.z + uz * 11, 11, 0.45, 0.32, 4, 1.05);
        sched(g, 0.45, () => {
          if (alive()) {
            bossMove(g, e, 0.32, end.x, end.z, 0, 0);
            sfx(g, "chariot_roll");
          }
        });
        sched(g, 0.8, () => {
          if (!alive()) return;
          rFire(g, end.x, end.z, end.x, end.z, 2.2, 2.0, e.atk * 0.18);
          addFx(g, FX.QUAKE, end.x, 0.05, end.z, 1, 3, 0, 4);
          g.shake = Math.max(g.shake, 0.5);
          sfx(g, "obs_boom");
        });
      });
    return 2.9;
  }
  if (id === 20) {
    // Lima Ekor Bulan Purnama: 5 sapuan ekor berputar mengelilingi Tamamo, lalu lingkaran kitsunebi meledak.
    face();
    for (let i = 0; i < 5; i++)
      sched(g, i * 0.28, () => {
        if (!alive()) return;
        const yaw = e.yaw + (i * TAU) / 5;
        W(1, e.x, e.z, 8, 0.5, 0.95, 0.5, 0, yaw);
        sched(g, 0.5, () => {
          if (alive()) {
            bfx(g, BFX.RSLASH, e.x, 0.9, e.z, 0.4, { r: 8, y2: 1.0, yaw, c: 3 });
            sfx(g, "wind_slash");
          }
        });
      });
    sched(g, 1.6, () => {
      if (!alive()) return;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU,
          q = constrainTerrain(g.wave, p.x + Math.cos(a) * 3.5, p.z + Math.sin(a) * 3.5);
        W(0, q.x, q.z, 1.8, 0.8, 0.8);
        bfx(g, BFX.RFOX, e.x, 1.6, e.z, 0.8, { x2: q.x, z2: q.z, r: 0.6, c: 3 });
      }
      bfx(g, BFX.RPETAL, p.x, 1, p.z, 1.4, { r: 4, c: 3 });
    });
    return 2.8;
  }
  if (id === 21) {
    // Yamata-giri — Tebasan Pembelah Badai: 4 terjangan kilat menembus pemain, tiap ujung memanggil petir.
    for (let i = 0; i < 4; i++)
      sched(g, i * 0.6, () => {
        if (!alive()) return;
        const a = Math.atan2(p.x - e.x, p.z - e.z),
          tx = p.x + Math.sin(a) * 4,
          tz = p.z + Math.cos(a) * 4,
          l = Math.hypot(tx - e.x, tz - e.z);
        const end = chargeLane(g, e, tx, tz, Math.min(16, l), 0.35, 0.2, 0, 0.95);
        sched(g, 0.35, () => {
          if (alive()) {
            bossMove(g, e, 0.2, end.x, end.z, 0, -1);
            sfx(g, "wind_slash");
          }
        });
        sched(g, 0.55, () => {
          if (alive()) {
            W(0, end.x, end.z, 2.4, 0.35, 0.8);
            bfx(g, BFX.RBOLT, end.x, 0, end.z, 0.7, { d: 0.35, r: 2.4, c: 0 });
            sched(g, 0.35, () => {
              if (alive()) sfx(g, "thunder");
            });
          }
        });
      });
    return 2.9;
  }
  if (id === 22) {
    // Raungan Oni Rashomon: raungan mendorong pemain, lalu 6 bongkah batu gerbang Rashomon dilempar di sekitar pemain.
    W(0, e.x, e.z, 5.5, 0.6, 0.8);
    sched(g, 0.6, () => {
      if (!alive()) return;
      addFx(g, FX.RING, e.x, 1.2, e.z, 0.5, 6, 0, 4);
      if (Math.hypot(p.x - e.x, p.z - e.z) < 8) {
        rKnock(g, e.x, e.z, 22);
        rStun(g, 0.5);
      }
      g.shake = 0.6;
      sfx(g, "obs_boom");
    });
    for (let i = 0; i < 6 + rage; i++)
      sched(g, 0.8 + i * 0.2, () => {
        if (!alive()) return;
        const q = i === 0 ? constrainTerrain(g.wave, p.x, p.z) : around(1.5, 6);
        W(0, q.x, q.z, 2.6, 1.0, 1.0);
        bfx(g, BFX.RSTONE, q.x, 0, q.z, 1.8, { d: 1.0, r: 1.3, c: 4, yaw: rnd() * TAU });
        sched(g, 1.0, () => {
          if (alive()) {
            puff(g, 7, q.x, 0.5, q.z, 10, 5);
            sfx(g, "stone_fall");
          }
        });
      });
    return 2.9;
  }
  // Orochi — Hujan Racun Delapan Kepala: 8 kepala menyembur bola racun berurutan, genangan racun di sekitar pemain.
  for (let i = 0; i < 8; i++)
    sched(g, i * 0.2, () => {
      if (!alive()) return;
      const q = i % 3 === 0 ? constrainTerrain(g.wave, p.x, p.z) : around(2, 7);
      W(0, q.x, q.z, 2.8, 1.0, 0.9);
      bfx(g, BFX.RHEAD, e.x, 2.4, e.z, 1.0, { x2: q.x, z2: q.z, d: 0.8, r: 1, c: 5 });
      sched(g, 1.0, () => {
        if (alive()) bfx(g, BFX.RSMOKE, q.x, 0, q.z, 2.4, { d: 0, r: 2.8, c: 5 });
      });
    });
  return 2.8;
}
function regionMiniSkill(
  g: Game,
  e: Enemy,
  id: number,
  skill: number,
  W: WarnFn,
  alive: () => boolean,
) {
  const p = g.p,
    c = MINI_BOSSES[id]?.c ?? 1;
  const face = () => {
    e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
    return { ux: Math.sin(e.yaw), uz: Math.cos(e.yaw) };
  };
  const rage = e.hp < e.maxHp * 0.5 ? 1 : 0;
  const around = (r0: number, r1: number) => {
    const a = rnd() * TAU,
      r = r0 + rnd() * (r1 - r0);
    return constrainTerrain(g.wave, p.x + Math.cos(a) * r, p.z + Math.sin(a) * r);
  };
  let wind = 2;
  if (skill === 3) {
    // skill ke-4 tiap mini/elite boss Nusantara & Jepang (biar tidak monoton & lebih ala boss).
    e.wind = regionMiniFourth(g, e, id, W, alive, face, around, rage);
    e.atkCd = 1.0 + rnd() * 0.8;
    return;
  }
  if (id === 16) {
    // NYI RORO KIDUL: Ratu Laut Selatan
    if (skill === 0) {
      // Ombak Laut Selatan: 3 ombak hijau-biru menyapu dalam kipas.
      const { ux, uz } = face();
      [-0.5, 0, 0.5].forEach((o, i) =>
        sched(g, i * 0.3, () => {
          if (!alive()) return;
          const yaw = e.yaw + o,
            vx = Math.sin(yaw),
            vz = Math.cos(yaw);
          W(1, e.x, e.z, 16, 0.8, 0.9, 0.17, 0, yaw);
          bfx(g, BFX.RWAVE, e.x + vx, 0, e.z + vz, 1.8, {
            x2: e.x + vx * 16,
            z2: e.z + vz * 16,
            d: 0.8,
            r: 2.6,
            c: 5,
          });
        }),
      );
      void ux;
      void uz;
      wind = 1.9;
    } else if (skill === 1) {
      // Selendang Hijau Penjerat: selendang melesat lurus — terjerat bila kena.
      const { ux, uz } = face();
      const end = constrainTerrain(g.wave, e.x + ux * 14, e.z + uz * 14),
        sx = e.x,
        sz = e.z;
      W(1, e.x, e.z, 14, 0.7, 0.8, 0.1);
      bfx(g, BFX.RROOT, sx, 1.2, sz, 1.8, { x2: end.x, z2: end.z, d: 0.7, r: 0.8, c: 5 });
      sched(g, 0.75, () => {
        if (alive() && segDist(p.x, p.z, sx, sz, end.x, end.z) < 1.3) {
          rRoot(g, 1.4);
          g.banner = { text: "TERJERAT SELENDANG NYI RORO KIDUL!", t: 1.2 };
        }
      });
      wind = 1.5;
    } else {
      // Pusaran Samudra Kidul: pusaran air di bawah pemain menyedot lalu meledak.
      const x = p.x,
        z = p.z;
      W(0, x, z, 4.6, 1.4, 1.25);
      bfx(g, BFX.RSTORM, x, 0, z, 1.8, { r: 4.6, c: 0 });
      for (let i = 0; i < 5; i++)
        sched(g, i * 0.22, () => {
          if (alive() && Math.hypot(p.x - x, p.z - z) < 7) rKnock(g, 2 * p.x - x, 2 * p.z - z, 6);
        });
      wind = 1.9;
    }
  } else if (id === 17) {
    // GATOTKACA: otot kawat tulang besi
    if (skill === 0) {
      for (let i = 0; i < 3 + rage; i++)
        sched(g, i * 0.42, () => {
          if (!alive()) return;
          const { ux, uz } = face();
          bossMove(g, e, 0.2, e.x + ux * 2.2, e.z + uz * 2.2, 0.4, -1);
          sched(g, 0.2, () => {
            if (alive()) {
              W(1, e.x, e.z, 5, 0.25, 0.9, 0.6);
              addFx(g, FX.RING, e.x + ux * 1.6, 1.2, e.z + uz * 1.6, 0.3, 2, 0, 1);
              sfx(g, "impact");
            }
          });
        });
      wind = 1.4 + (3 + rage) * 0.42;
    } else if (skill === 1) {
      const tx = p.x,
        tz = p.z;
      W(0, tx, tz, 5, 1.25, 1.3);
      bossMove(g, e, 1.25, tx, tz, 9);
      sched(g, 1.25, () => {
        if (alive()) {
          addFx(g, FX.QUAKE, e.x, 0.05, e.z, 1.4, 5, 0, 1);
          bfx(g, BFX.RBOLT, e.x, 0, e.z, 0.5, { r: 2, c: 1 });
          sfx(g, "thunder");
        }
      });
      wind = 2.2;
    } else {
      const n = 6 + rage * 2;
      for (let i = 0; i < n; i++)
        sched(g, i * 0.2, () => {
          if (!alive()) return;
          const q = i === 0 ? { x: p.x, z: p.z } : around(1.5, 7);
          W(0, q.x, q.z, 2.6, 1.0, 0.9);
          bfx(g, BFX.RBOLT, q.x, 0, q.z, 1.4, { d: 1.0, r: 2.6, c: 1 });
          sched(g, 1.0, () => {
            if (alive()) sfx(g, "thunder");
          });
        });
      wind = 1.6 + n * 0.2;
    }
  } else if (id === 18) {
    // CALON ARANG: penyihir janda dari Girah
    if (skill === 0) {
      for (let i = 0; i < 5; i++) {
        const q = i === 0 ? { x: p.x, z: p.z } : around(2, 7);
        W(0, q.x, q.z, 3, 1.15, 0.85);
        bfx(g, BFX.RSMOKE, q.x, 0, q.z, 3, { d: 0.9, r: 3, c: 5 });
      }
      wind = 1.8;
    } else if (skill === 1) {
      for (let i = 0; i < 3; i++)
        sched(g, i * 0.65, () => {
          if (!alive()) return;
          puff(g, 3, e.x, 1.2, e.z, 20, 5);
          const a = rnd() * TAU,
            b = constrainTerrain(g.wave, p.x + Math.cos(a) * 2.6, p.z + Math.sin(a) * 2.6);
          e.x = b.x;
          e.z = b.z;
          face();
          puff(g, 3, e.x, 1.2, e.z, 20, 5);
          W(0, e.x, e.z, 3.3, 0.4, 0.9);
          sched(g, 0.4, () => {
            if (alive())
              bfx(g, BFX.RSLASH, e.x, 1, e.z, 0.4, { r: 3.3, y2: TAU, yaw: e.yaw, c: 3 });
          });
        });
      wind = 2.3;
    } else {
      W(2, e.x, e.z, 9.5, 1.2, 1.1, 0.35);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        bfx(g, BFX.RFOX, e.x, 1.4, e.z, 1.2, {
          x2: e.x + Math.cos(a) * 7.5,
          z2: e.z + Math.sin(a) * 7.5,
          r: 0.6,
          c: 3,
        });
      }
      sched(g, 1.2, () => {
        if (alive()) sfx(g, "holy_boom");
      });
      wind = 1.8;
    }
  } else if (id === 19) {
    // LEMBU SURA: raksasa berkepala kerbau dari Gunung Kelud
    if (skill === 0) {
      const { ux, uz } = face();
      const end = chargeLane(g, e, e.x + ux * 16, e.z + uz * 16, 16, 0.8, 0.5, c, 1.2);
      sched(g, 0.8, () => {
        if (alive()) {
          bossMove(g, e, 0.5, end.x, end.z, 0, 0);
          sfx(g, "chariot_roll");
        }
      });
      sched(g, 1.32, () => {
        if (alive() && Math.hypot(p.x - e.x, p.z - e.z) < 3.4) rStun(g, 0.9);
      });
      wind = 2.1;
    } else if (skill === 1) {
      W(0, e.x, e.z, 6, 0.9, 1.25);
      rRing(g, e.x, e.z, 15, 10, 0.9, { dmg: e.atk * 0.7, c: 4 });
      sched(g, 0.9, () => {
        if (alive()) {
          addFx(g, FX.QUAKE, e.x, 0.05, e.z, 1.1, 8, 0, 4);
          g.shake = 0.8;
          sfx(g, "obs_boom");
        }
      });
      wind = 2.0;
    } else {
      for (let i = 0; i < 4 + rage; i++)
        sched(g, i * 0.25, () => {
          if (!alive()) return;
          const q = i === 0 ? { x: p.x, z: p.z } : around(2, 6.5);
          W(0, q.x, q.z, 3, 1.1, 1.0);
          sched(g, 1.1, () => {
            if (alive()) {
              rFire(g, q.x, q.z, q.x, q.z, 2.4, 2.4, e.atk * 0.2);
              bfx(g, BFX.RSTONE, q.x, 0, q.z, 1.2, { d: 0, r: 0.8, c: 4, yaw: 2 });
            }
          });
        });
      wind = 2.3;
    }
  } else if (id === 20) {
    // TAMAMO-NO-MAE: rubah ekor sembilan
    if (skill === 0) {
      const n = 7 + rage * 2;
      for (let i = 0; i < n; i++)
        sched(g, i * 0.22, () => {
          if (!alive()) return;
          const x = p.x + (rnd() - 0.5) * 1.5,
            z = p.z + (rnd() - 0.5) * 1.5;
          W(0, x, z, 2.2, 0.8, 0.75);
          bfx(g, BFX.RFOX, e.x, 1.6, e.z, 0.8, { x2: x, z2: z, r: 0.7, c: 3 });
        });
      wind = 1.4 + n * 0.22;
    } else if (skill === 1) {
      W(0, e.x, e.z, 7.2, 0.9, 1.2);
      sched(g, 0.9, () => {
        if (alive()) {
          bfx(g, BFX.RSLASH, e.x, 0.9, e.z, 0.6, { r: 7.2, y2: TAU, yaw: e.yaw, c: 3 });
          bfx(g, BFX.RPETAL, e.x, 1, e.z, 1.2, { r: 7, c: 3 });
          sfx(g, "wind_slash");
        }
      });
      wind = 1.7;
    } else {
      puff(g, 1, e.x, 1, e.z, 30, 6);
      const a = Math.atan2(e.x - p.x, e.z - p.z) + PI,
        b = constrainTerrain(g.wave, p.x + Math.sin(a) * 2.5, p.z + Math.cos(a) * 2.5);
      e.x = b.x;
      e.z = b.z;
      face();
      bfx(g, BFX.RPETAL, e.x, 1, e.z, 1.2, { r: 3, c: 1 });
      W(1, e.x, e.z, 7, 0.55, 1.2, 0.7);
      sched(g, 0.55, () => {
        if (alive()) {
          bfx(g, BFX.RSLASH, e.x, 1.1, e.z, 0.4, { r: 7, y2: 1.6, yaw: e.yaw, c: 1 });
          sfx(g, "katana");
        }
      });
      wind = 1.6;
    }
  } else if (id === 21) {
    // SUSANOO: dewa badai
    if (skill === 0) {
      for (let i = 0; i < 3; i++)
        sched(g, i * 0.5, () => {
          if (!alive()) return;
          const { ux, uz } = face();
          W(1, e.x, e.z, 18, 0.55, 0.9, 0.11);
          bfx(g, BFX.RSLASH, e.x + ux, 1.2, e.z + uz, 1.1, {
            x2: e.x + ux * 18,
            z2: e.z + uz * 18,
            r: 2.6,
            y2: 1.5,
            yaw: e.yaw,
            d: 0.55,
            c: 0,
          });
          sched(g, 0.55, () => {
            if (alive()) sfx(g, "wind_slash");
          });
        });
      wind = 2.1;
    } else if (skill === 1) {
      W(0, e.x, e.z, 7, 1.3, 1.25);
      bfx(g, BFX.RSTORM, e.x, 0, e.z, 1.7, { r: 7, c: 0 });
      for (let i = 0; i < 5; i++)
        sched(g, i * 0.22, () => {
          if (alive() && Math.hypot(p.x - e.x, p.z - e.z) < 10)
            rKnock(g, 2 * p.x - e.x, 2 * p.z - e.z, 5);
        });
      wind = 1.9;
    } else {
      const n = 7 + rage * 2;
      for (let i = 0; i < n; i++)
        sched(g, i * 0.18, () => {
          if (!alive()) return;
          const q = i % 3 === 0 ? { x: p.x, z: p.z } : around(2, 8);
          W(0, q.x, q.z, 2.5, 0.95, 0.85);
          bfx(g, BFX.RBOLT, q.x, 0, q.z, 1.3, { d: 0.95, r: 2.5, c: 0 });
          sched(g, 0.95, () => {
            if (alive()) sfx(g, "thunder");
          });
        });
      wind = 1.5 + n * 0.18;
    }
  } else if (id === 22) {
    // IBARAKI-DOJI: oni merah dengan kanabo
    if (skill === 0) {
      face();
      W(1, e.x, e.z, 6.5, 0.85, 1.35, 0.55);
      sched(g, 0.85, () => {
        if (alive()) {
          addFx(
            g,
            FX.QUAKE,
            e.x + Math.sin(e.yaw) * 3,
            0.05,
            e.z + Math.cos(e.yaw) * 3,
            1,
            5,
            e.yaw,
            4,
          );
          g.shake = 0.8;
          sfx(g, "obs_boom");
        }
      });
      wind = 1.7;
    } else if (skill === 1) {
      const tx = p.x,
        tz = p.z;
      W(0, tx, tz, 3.6, 1.0, 1.0);
      bfx(g, BFX.RCLUB, e.x, 1.8, e.z, 2.0, { x2: tx, z2: tz, r: 1, c: 4 });
      sched(g, 1.0, () => {
        if (alive()) {
          addFx(g, FX.RING, tx, 0.1, tz, 0.4, 3.6, 0, 4);
          sfx(g, "impact");
          W(
            1,
            tx,
            tz,
            Math.hypot(e.x - tx, e.z - tz),
            0.5,
            0.7,
            0.12,
            0,
            Math.atan2(e.x - tx, e.z - tz),
          );
        }
      });
      wind = 2.2;
    } else {
      for (let i = 0; i < 3; i++)
        sched(g, i * 0.9, () => {
          if (!alive()) return;
          const tx = p.x,
            tz = p.z;
          W(0, tx, tz, 4.5, 0.75, 1.1);
          bossMove(g, e, 0.75, tx, tz, 5);
        });
      wind = 3.0;
    }
  } else {
    // YAMATA-NO-OROCHI: ular naga berkepala delapan
    if (skill === 0) {
      for (let i = 0; i < 8; i++)
        sched(g, i * 0.17, () => {
          if (!alive()) return;
          const yaw = Math.atan2(p.x - e.x, p.z - e.z) + (rnd() - 0.5) * 0.9,
            ux = Math.sin(yaw),
            uz = Math.cos(yaw);
          W(1, e.x, e.z, 11, 0.65, 0.7, 0.12, 0, yaw);
          bfx(g, BFX.RHEAD, e.x, 2.4, e.z, 1.1, {
            x2: e.x + ux * 11,
            z2: e.z + uz * 11,
            d: 0.65,
            r: 1,
            c: i % 2 ? 5 : 4,
          });
        });
      wind = 2.6;
    } else if (skill === 1) {
      [-0.6, 0, 0.6].forEach((o, i) =>
        sched(g, i * 0.35, () => {
          if (!alive()) return;
          const yaw = Math.atan2(p.x - e.x, p.z - e.z) + o;
          W(1, e.x, e.z, 12, 0.9, 0.85, 0.34, 0, yaw);
          bfx(g, BFX.RSMOKE, e.x + Math.sin(yaw) * 7, 0, e.z + Math.cos(yaw) * 7, 2.6, {
            d: 0.9,
            r: 4,
            c: 5,
          });
        }),
      );
      wind = 2.2;
    } else {
      W(2, e.x, e.z, 9, 1.1, 1.15, 0.35);
      rRing(g, e.x, e.z, 18, 9, 1.4, { dmg: e.atk * 0.7, c: 5 });
      sched(g, 1.1, () => {
        if (alive()) {
          addFx(g, FX.QUAKE, e.x, 0.05, e.z, 1.1, 9, 0, 5);
          g.shake = 0.7;
          sfx(g, "obs_boom");
        }
      });
      wind = 2.4;
    }
  }
  e.wind = wind;
  e.atkCd = 1.0 + rnd() * 0.8;
}

// HERO BARU: Xbalaque — Penguasa Api Purba (Pyro)
const XBAL_HIT: HitOpt = { c: 11, source: XBAL_HERO };
/** true selama Xbalaque melompat / menembak laser / meteor (tidak bisa jalan, dash, atau ganti hero). */
export function xbalBusy(g: Game) {
  const x = g.xbal;
  return g.active === XBAL_HERO && (!!x.kick || !!x.meteor || !!x.beam);
}
function xbalHit(g: Game, k: number, d: number, r: number, y = 1.25) {
  const p = g.p,
    h = {
      x: p.x + Math.sin(p.yaw) * d,
      y: p.y + y,
      z: p.z + Math.cos(p.yaw) * d,
      yaw: p.yaw,
      t: 0,
      k,
      r,
    };
  g.xbal.hits.push(h);
  if (g.xbal.hits.length > 24) g.xbal.hits.shift();
  return h;
}
function xbalBurn(e: Enemy, t: number) {
  e.burnT = Math.max(e.burnT ?? 0, t);
  e.burnTick ??= 0;
}
/** Serang biasa: kuda-kuda boxing. Tanpa aura: jab–straight–hook–uppercut. Dengan Aura Api: 7 jurus tinju & bela diri. */
/** serangan biasa Xbalaque (tangan kosong) otomatis MENGEJAR musuh terdekat: melesat berjejak api lalu memukul. */
function xbalAttack(g: Game, s: number) {
  const p = g.p,
    A = XBAL.atk,
    X = g.xbal;
  let best: Enemy | null = null,
    bd = A.chase * A.chase;
  for (const e of g.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    const d = d2(p.x, p.z, e.x, e.z);
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  const reach = 2.2;
  if (best && Math.sqrt(bd) > reach + best.r) {
    const d = Math.sqrt(bd),
      stop = reach + best.r * 0.8,
      ux = (best.x - p.x) / d,
      uz = (best.z - p.z) / d;
    const q = constrainTerrain(g.wave, p.x + ux * (d - stop), p.z + uz * (d - stop));
    p.yaw = Math.atan2(ux, uz);
    const dur = Math.min(0.22, A.chaseT + d * 0.008);
    X.chase = { t: 0, dur, sx: p.x, sz: p.z, tx: q.x, tz: q.z };
    p.iframe = Math.max(p.iframe, dur);
    sfx(g, "xbal_dash");
    sched(g, dur, () => {
      X.chase = null;
      if (g.active === XBAL_HERO) xbalAttackBody(g, s);
    });
    return dur + xbalAttackDur(g, s);
  }
  return xbalAttackBody(g, s);
}
function xbalAttackDur(g: Game, s: number) {
  return g.xbal.auraT > 0
    ? (XBAL.aura.dur7[(s % 7) as 0 | 1 | 2 | 3 | 4 | 5 | 6] ?? 0.35)
    : (XBAL.atk.dur[(s % 4) as 0 | 1 | 2 | 3] ?? 0.26);
}
function xbalAttackBody(g: Game, s: number) {
  const p = g.p,
    X = g.xbal,
    fwd = (d: number) => ({ x: p.x + Math.sin(p.yaw) * d, z: p.z + Math.cos(p.yaw) * d });
  const step = (d: number) => {
    const q = constrainTerrain(g.wave, p.x + Math.sin(p.yaw) * d, p.z + Math.cos(p.yaw) * d);
    p.x = q.x;
    p.z = q.z;
  };
  if (X.auraT > 0) {
    const A = XBAL.aura,
      k = s % 7,
      dmg = A.dmg[k as 0 | 1 | 2 | 3 | 4 | 5 | 6] ?? 120,
      rg = A.range[k as 0 | 1 | 2 | 3 | 4 | 5 | 6] ?? 4;
    faceTarget(g, rg + 4);
    if (k === 0) {
      // jab ganda kiri-kanan
      for (const dl of [0, 0.12])
        sched(g, dl, () => {
          meleeArc(g, rg, 0.8, dmg, XBAL_HIT);
          xbalHit(g, 0, 1.4, 1.4);
          sfx(g, "xbal_punch");
        });
      step(0.5);
    } else if (k === 1) {
      // straight api: gelombang kejut api lurus ke depan
      meleeArc(g, rg, 0.42, dmg, XBAL_HIT);
      xbalHit(g, 1, 2.6, 2.6);
      step(0.8);
      g.shake = Math.max(g.shake, 0.22);
      sfx(g, "xbal_heavy");
    } else if (k === 2) {
      // backfist berputar 360°
      sched(g, 0.12, () => {
        meleeArc(g, rg, Math.PI, dmg, XBAL_HIT);
        xbalHit(g, 2, 0, rg, 1.2);
        sfx(g, "xbal_heavy");
      });
    } else if (k === 3) {
      // tendangan memutar (roundhouse)
      sched(g, 0.14, () => {
        meleeArc(g, rg, 1.5, dmg, XBAL_HIT);
        xbalHit(g, 2, 0.4, rg, 1.0);
        sfx(g, "xbal_heavy");
      });
      step(0.4);
    } else if (k === 4) {
      // lutut + uppercut api (musuh kecil terlempar ke atas)
      meleeArc(g, rg * 0.7, 0.9, dmg * 0.45, XBAL_HIT);
      xbalHit(g, 0, 1, 1.4, 0.9);
      sched(g, 0.2, () => {
        meleeArc(g, rg, 0.9, dmg, XBAL_HIT);
        xbalHit(g, 1, 1.6, 2.2, 1.9);
        g.shake = Math.max(g.shake, 0.3);
        sfx(g, "xbal_heavy");
      });
      step(0.6);
    } else if (k === 5) {
      // hujan tinju api (7 pukulan super cepat)
      for (let i = 0; i < A.flurry; i++)
        sched(g, i * 0.075, () => {
          meleeArc(g, rg, 0.7, dmg, XBAL_HIT);
          const h = xbalHit(g, 3, 1.4 + Math.random() * 1.4, 1.1);
          h.y += (Math.random() - 0.5) * 0.6;
          if (i % 2 === 0) sfx(g, "xbal_punch");
        });
    } else {
      // penutup: tendangan kapak naga api — lompat lalu menghantam tanah
      sched(g, 0.34, () => {
        const f = fwd(2.2);
        areaDamage(g, f.x, f.z, A.finR, dmg, XBAL_HIT);
        for (const e of g.enemies)
          if (!e.dead && d2(f.x, f.z, e.x, e.z) <= A.finR ** 2) xbalBurn(e, 3);
        xbalHit(g, 4, 2.2, A.finR, 0.2);
        X.booms.push({ x: f.x, z: f.z, t: 0, r: A.finR, k: 0 });
        X.cracks.push({ x: f.x, z: f.z, t: 0, r: 3.5, yaw: p.yaw });
        g.shake = Math.max(g.shake, 0.6);
        sfx(g, "xbal_boom");
      });
      step(1.2);
    }
    puff(g, 11, p.x + Math.sin(p.yaw) * 1.5, p.y + 1.2, p.z + Math.cos(p.yaw) * 1.5, 10, 6);
    return A.dur7[k as 0 | 1 | 2 | 3 | 4 | 5 | 6] ?? 0.35;
  }
  const A = XBAL.atk,
    k = s % 4,
    dmg = A.dmg[k as 0 | 1 | 2 | 3] ?? 64;
  faceTarget(g, A.range + 4);
  if (k < 3) {
    meleeArc(g, A.range, A.half, dmg, XBAL_HIT);
    xbalHit(g, 0, 1.3, 1.1);
    step(0.35);
    sfx(g, "xbal_punch");
  } else {
    // uppercut api + ledakan kecil di depan
    meleeArc(g, A.range, A.half, dmg, XBAL_HIT);
    const f = fwd(2);
    areaDamage(g, f.x, f.z, A.blastR, dmg * 0.4, { ...XBAL_HIT, reaction: false });
    xbalHit(g, 1, 1.6, 2, 1.8);
    X.booms.push({ x: f.x, z: f.z, t: 0, r: A.blastR, k: 0 });
    g.shake = Math.max(g.shake, 0.2);
    sfx(g, "xbal_heavy");
  }
  puff(g, 11, p.x + Math.sin(p.yaw) * 1.2, p.y + 1.2, p.z + Math.cos(p.yaw) * 1.2, 6, 4);
  return A.dur[k as 0 | 1 | 2 | 3] ?? 0.26;
}
/** E "Aura Api Purba": tato & rambut menyala, aura api di seluruh tubuh, 7 jurus & reaksi Pyro terbuka. */
function xbalAura(g: Game, h: Game["heroes"][number]) {
  const p = g.p,
    A = XBAL.aura,
    X = g.xbal;
  X.auraT = A.dur;
  h.eT = A.dur;
  p.atkStep = 0;
  h.qCd = max0(h.qCd - XBAL.q.cdCut);
  areaDamage(g, p.x, p.z, A.openR, A.openDmg, XBAL_HIT);
  X.booms.push({ x: p.x, z: p.z, t: 0, r: A.openR, k: 0 });
  addFx(g, FX.RING, p.x, 0.1, p.z, 0.6, A.openR, 0, 11);
  puff(g, 11, p.x, 1.2, p.z, 50, 9);
  g.shake = Math.max(g.shake, 0.45);
  g.banner = { text: "AURA API PURBA — 7 JURUS · REAKSI PYRO TERBUKA", t: 1.8 };
  sfx(g, "xbal_aura");
}
/** R "Sinar Api Natlan": laser api raksasa lurus ke depan + Burning. */
function xbalBeam(g: Game, h: Game["heroes"][number]) {
  const R = XBAL.r,
    p = g.p;
  h.rCd = HEROES[XBAL_HERO]?.rCd ?? 9;
  h.qCd = max0(h.qCd - XBAL.q.cdCut);
  lockTarget(g, R.len);
  g.xbal.beam = { t: 0, yaw: p.yaw, tick: 0 };
  p.castT = R.charge + R.dur;
  p.atkT = 0;
  p.iframe = Math.max(p.iframe, 0.4);
  sfx(g, "xbal_beam");
}
/** T "Tendangan Elang Api": lompat tinggi lalu tendangan terbang menukik → ledakan api. */
function xbalKick(g: Game, h: Game["heroes"][number]) {
  const T = XBAL.t,
    p = g.p;
  h.tCd = HEROES[XBAL_HERO]?.tCd ?? 8;
  h.qCd = max0(h.qCd - XBAL.q.cdCut);
  const t = lockTarget(g, T.range);
  const tx = t ? t.x : p.x + Math.sin(p.yaw) * 7,
    tz = t ? t.z : p.z + Math.cos(p.yaw) * 7;
  const q = constrainTerrain(g.wave, tx, tz);
  g.xbal.kick = { t: 0, sx: p.x, sz: p.z, tx: q.x, tz: q.z, done: false };
  p.castT = T.rise + T.hang + T.dive + 0.25;
  p.atkT = 0;
  p.iframe = Math.max(p.iframe, p.castT + 0.2);
  g.xbal.cracks.push({ x: p.x, z: p.z, t: 0, r: 1.6, yaw: p.yaw });
  puff(g, 11, p.x, 0.3, p.z, 20, 6);
  sfx(g, "xbal_crack");
}
/** Q "Meteor Matahari Purba": tanah retak → terbang ke luar angkasa → menukik sebagai meteor raksasa. Biaya 70% HP. */
function xbalMeteor(g: Game, h: Game["heroes"][number]) {
  const Q = XBAL.q,
    p = g.p;
  const t = lockTarget(g, 40);
  const tx = t ? t.x : p.x + Math.sin(p.yaw) * 9,
    tz = t ? t.z : p.z + Math.cos(p.yaw) * 9;
  const q = constrainTerrain(g.wave, tx, tz);
  g.xbal.meteor = { t: 0, sx: p.x, sz: p.z, tx: q.x, tz: q.z, done: false };
  g.hp = Math.max(1, g.hp * (1 - Q.hpCost));
  const total = Q.crouch + Q.rise + Q.apex + Q.dive + Q.after;
  p.castT = total;
  p.atkT = 0;
  p.iframe = Math.max(p.iframe, total + 0.3);
  g.banner = { text: "METEOR MATAHARI PURBA — MENGORBANKAN 70% HP", t: 2.2 };
  g.shake = Math.max(g.shake, 0.5);
  sfx(g, "xbal_crack");
}
function xbalUpdate(g: Game, dt: number) {
  const X = g.xbal,
    p = g.p;
  if (X.auraT > 0) {
    X.auraT = max0(X.auraT - dt);
    const h = g.heroes[XBAL_HERO];
    if (h) h.eT = X.auraT;
  }
  if ((X.critT ?? 0) > 0) X.critT = max0((X.critT ?? 0) - dt);
  // kejaran kilat: melesat ke musuh dengan jejak api
  const C = X.chase;
  if (C && g.active === XBAL_HERO) {
    C.t += dt;
    const u = Math.min(1, C.t / C.dur),
      e2 = 1 - (1 - u) * (1 - u);
    p.x = C.sx + (C.tx - C.sx) * e2;
    p.z = C.sz + (C.tz - C.sz) * e2;
    if (rnd() < 0.7) puff(g, 11, p.x, 0.6 + rnd(), p.z, 3, 3);
  } else if (C) X.chase = null;
  for (const f of X.hits) f.t += dt;
  if (X.hits.length && X.hits[0]!.t > 0.6) X.hits = X.hits.filter((f) => f.t <= 0.6);
  for (const b of X.booms) b.t += dt;
  if (X.booms.length && X.booms.some((b) => b.t > (b.k === 2 ? 3.2 : 1.4)))
    X.booms = X.booms.filter((b) => b.t <= (b.k === 2 ? 3.2 : 1.4));
  for (const c of X.cracks) c.t += dt;
  if (X.cracks.some((c) => c.t > 5)) X.cracks = X.cracks.filter((c) => c.t <= 5);
  if (X.cracks.length > 10) X.cracks.splice(0, X.cracks.length - 10);
  // BURNING: api menempel di musuh, damage berkala
  const XR = XBAL.react;
  for (const e of g.enemies) {
    if (e.dead || !(e.burnT && e.burnT > 0)) continue;
    e.burnT = max0(e.burnT - dt);
    e.burnTick = (e.burnTick ?? 0) - dt;
    if (e.burnTick <= 0) {
      e.burnTick += XR.burnTick;
      damage(g, e, XR.burnDmg, { ...XBAL_HIT, reaction: false });
    }
  }
  // R: laser api
  const B = X.beam;
  if (B) {
    const R = XBAL.r;
    B.t += dt;
    if (g.active === XBAL_HERO) p.yaw = B.yaw;
    if (B.t >= R.charge) {
      B.tick -= dt;
      if (B.tick <= 0) {
        B.tick += R.tick;
        const fx = Math.sin(B.yaw),
          fz = Math.cos(B.yaw);
        for (const e of g.enemies) {
          if (e.dead || e.spawnT > 0) continue;
          const dx = e.x - p.x,
            dz = e.z - p.z,
            along = dx * fx + dz * fz,
            side = Math.abs(dx * fz - dz * fx);
          if (along < -0.5 || along > R.len + e.r || side > R.w + e.r) continue;
          damage(g, e, R.dmg, XBAL_HIT);
          xbalBurn(e, R.burn);
        }
        g.shake = Math.max(g.shake, 0.18);
      }
    }
    if (B.t >= R.charge + R.dur) X.beam = null;
  }
  // T: tendangan elang api
  const K = X.kick;
  if (K) {
    const T = XBAL.t;
    K.t += dt;
    const t1 = T.rise,
      t2 = t1 + T.hang,
      t3 = t2 + T.dive;
    if (K.t < t1) {
      const u = K.t / t1;
      p.y = T.height * (1 - (1 - u) * (1 - u));
      const q = constrainTerrain(
        g.wave,
        K.sx + (K.tx - K.sx) * 0.2 * u,
        K.sz + (K.tz - K.sz) * 0.2 * u,
      );
      p.x = q.x;
      p.z = q.z;
    } else if (K.t < t2) p.y = T.height;
    else if (K.t < t3) {
      const u = (K.t - t2) / T.dive;
      p.y = T.height * (1 - u * u);
      const q = constrainTerrain(
        g.wave,
        K.sx + (K.tx - K.sx) * (0.2 + 0.8 * u),
        K.sz + (K.tz - K.sz) * (0.2 + 0.8 * u),
      );
      p.x = q.x;
      p.z = q.z;
    } else if (!K.done) {
      K.done = true;
      p.y = 0;
      p.x = K.tx;
      p.z = K.tz;
      areaDamage(g, p.x, p.z, T.r, T.dmg, XBAL_HIT);
      for (const e of g.enemies)
        if (!e.dead && d2(p.x, p.z, e.x, e.z) <= (T.r + e.r) ** 2) xbalBurn(e, 4);
      g.zones.push({
        x: p.x,
        z: p.z,
        r: T.r * 0.65,
        t: T.zoneT,
        tick: 0.5,
        interval: 0.5,
        dmg: T.zoneDmg,
        c: 11,
        source: XBAL_HERO,
      });
      X.booms.push({ x: p.x, z: p.z, t: 0, r: T.r, k: 1 });
      X.cracks.push({ x: p.x, z: p.z, t: 0, r: 4.5, yaw: p.yaw });
      addFx(g, FX.RING, p.x, 0.1, p.z, 0.6, T.r * 1.3, 0, 11);
      puff(g, 11, p.x, 0.5, p.z, 60, 12);
      g.shake = Math.max(g.shake, 0.9);
      sfx(g, "xbal_boom");
    }
    if (K.t >= t3 + 0.25) X.kick = null;
  }
  // Q: meteor
  const M = X.meteor;
  if (M) {
    const Q = XBAL.q;
    M.t += dt;
    const t1 = Q.crouch,
      t2 = t1 + Q.rise,
      t3 = t2 + Q.apex,
      t4 = t3 + Q.dive;
    const prev = M.t - dt;
    if (M.t < t1) {
      p.y = 0;
      if (prev <= 0.02) {
        X.cracks.push({ x: p.x, z: p.z, t: 0, r: 5.5, yaw: p.yaw });
        g.shake = Math.max(g.shake, 0.7);
      }
    } else if (M.t < t2) {
      if (prev < t1) {
        X.booms.push({ x: p.x, z: p.z, t: 0, r: 4, k: 0 });
        puff(g, 11, p.x, 0.3, p.z, 40, 10);
        g.shake = 1;
        sfx(g, "xbal_launch");
        sfx(g, "xbal_flame");
      }
      const u = (M.t - t1) / Q.rise;
      p.y = Q.height * u * u * (3 - 2 * u);
    } else if (M.t < t3) {
      p.y = Q.height;
      if (prev < t2) {
        sfx(g, "xbal_meteor");
        sfx(g, "xbal_flame");
      }
      g.dark = Math.max(g.dark, 0.25);
    } else if (M.t < t4) {
      const u = (M.t - t3) / Q.dive;
      p.y = Q.height * (1 - u * u);
      const q = constrainTerrain(g.wave, M.sx + (M.tx - M.sx) * u, M.sz + (M.tz - M.sz) * u);
      p.x = q.x;
      p.z = q.z;
      g.dark = Math.max(g.dark, 0.25 * (1 - u));
      g.shake = Math.max(g.shake, 0.3 * u);
      if (prev < t3) sfx(g, "xbal_dive");
    } else if (!M.done) {
      M.done = true;
      p.y = 0;
      p.x = M.tx;
      p.z = M.tz;
      // nuke ±150.000 auto kritikal, lalu buff auto kritikal 8 dtk
      areaDamage(g, p.x, p.z, Q.r, Q.dmg, { ...XBAL_HIT, crit: true });
      areaDamage(g, p.x, p.z, Q.coreR, Q.dmg * (Q.coreMul - 1), {
        ...XBAL_HIT,
        reaction: false,
        crit: true,
      });
      X.critT = Q.critDur;
      g.banner = { text: `AUTO KRITIKAL ${Q.critDur} DTK — TANAH MEMBARA ${Q.zoneT} DTK`, t: 1.8 };
      for (const e of g.enemies)
        if (!e.dead && d2(p.x, p.z, e.x, e.z) <= (Q.r + e.r) ** 2) xbalBurn(e, Q.burn);
      g.zones.push({
        x: p.x,
        z: p.z,
        r: Q.r * 0.7,
        t: Q.zoneT,
        tick: 0.5,
        interval: 0.5,
        dmg: Q.zoneDmg,
        c: 11,
        source: XBAL_HERO,
      });
      X.booms.push({ x: p.x, z: p.z, t: 0, r: Q.r, k: 2 });
      for (let i = 0; i < 3; i++)
        X.cracks.push({ x: p.x, z: p.z, t: 0, r: 9 + i * 3.5, yaw: i * 2.1 });
      addFx(g, FX.RING, p.x, 0.1, p.z, 1.0, Q.r * 1.4, 0, 11);
      addFx(g, FX.DOME, p.x, 0, p.z, 0.9, Q.r * 0.9, 0, 4);
      puff(g, 11, p.x, 1, p.z, 140, 18);
      puff(g, 4, p.x, 3, p.z, 70, 14);
      g.shake = 1.6;
      g.hitstop = 0.08;
      sfx(g, "xbal_nuke");
      sfx(g, "xbal_inferno");
    }
    if (M.t >= t4 + Q.after) X.meteor = null;
  }
  // ganti hero / mati: hentikan skill udara
  if (g.active !== XBAL_HERO && (X.kick || X.meteor || X.beam)) {
    X.kick = null;
    X.meteor = null;
    X.beam = null;
    p.y = 0;
  }
}
// PASIF "EA TERBANGUN" — setelah Raungan Ea (T), serangan dasar Gilgamesh memakai Ea:
//  0 tebasan diagonal + bilah angin merah · 1 tusukan BOR angin menembus jauh · 2 tebasan balik mendatar ·
//  3 penutup: Ea diputar lalu dihujamkan ke tanah (gelombang angin melingkar).
// Tiap serangan yang kena menyalakan petir merah TIPIS yang menjalar ke musuh lain & mengisi ENERGI EA.
// Enuma Elish baru bisa diluncurkan saat energi Ea PENUH.
export function gilEaReady(g: Game) {
  return !!g.gilEaKey && (g.gilEaEnergy ?? 0) >= GIL_EA.max;
}
function gilEaGain(g: Game, amt: number) {
  const before = g.gilEaEnergy ?? 0;
  const v = Math.min(GIL_EA.max, before + amt * (g.practice ? PRACTICE.gilEnergy : 1));
  g.gilEaEnergy = v;
  if (before < GIL_EA.max && v >= GIL_EA.max) {
    g.banner = { text: "ENERGI EA PENUH — LUNCURKAN ENUMA ELISH (Q)", t: 2.2 };
    sfx(g, "gil_q");
    addFx(g, FX.RING, g.p.x, 0.1, g.p.z, 0.8, 6, 0, 4);
    addFx(g, FX.RING, g.p.x, 0.1, g.p.z, 1.1, 9, 0, 1);
    puff(g, 4, g.p.x, g.p.y + 1.5, g.p.z, 34, 8);
    puff(g, 1, g.p.x, g.p.y + 1.5, g.p.z, 20, 6);
  }
}
function gilEaBolts(g: Game, hits: Enemy[], base: number, sn: number, cs: number) {
  const A = GIL_EA,
    p = g.p,
    tx = p.x + sn * 1.6,
    tz = p.z + cs * 1.6,
    ty = p.y + 1.35;
  for (const src of hits.slice(0, 3)) {
    const sy = enemyAimY(src);
    bolt(g, tx, ty, tz, src.x, sy, src.z, 4, 0.55);
    const near = g.enemies
      .filter(
        (o) =>
          o !== src && !o.dead && o.spawnT <= 0 && d2(src.x, src.z, o.x, o.z) <= A.boltR * A.boltR,
      )
      .sort((a, b) => d2(src.x, src.z, a.x, a.z) - d2(src.x, src.z, b.x, b.z))
      .slice(0, A.boltN);
    for (const o of near) {
      bolt(g, src.x, sy, src.z, o.x, enemyAimY(o), o.z, 4, 0.45);
      damage(g, o, base * A.bolt, { c: 4, source: 4, reaction: false });
    }
  }
}
function gilEaAttack(g: Game, s: number): number {
  const p = g.p,
    A = GIL_EA;
  const dur = A.dur[s] ?? 0.45,
    at = dur * (A.hit[s] ?? 0.45),
    base = A.dmg[s] ?? 1000,
    reach = A.reach[s] ?? 5.5;
  faceTarget(g, reach + 4);
  const hit: HitOpt = { c: 4, source: 4 };
  sfx(g, s === 1 ? "ea_spin" : "gil_sword");
  sched(g, at, () => {
    if (g.active !== 4 || g.ea || !g.gilEaKey) return;
    const x = p.x,
      z = p.z,
      sn = Math.sin(p.yaw),
      cs = Math.cos(p.yaw);
    const hits: Enemy[] = [];
    const take = (e: Enemy, mul = 1) => {
      if (hits.includes(e)) return;
      damage(g, e, base * mul, hit);
      hits.push(e);
    };
    const live = g.enemies.filter((e) => !e.dead && e.spawnT <= 0);
    if (s === 0 || s === 2) {
      const half = A.half[s] ?? 1.2;
      for (const e of live) {
        const dd = Math.sqrt(d2(x, z, e.x, e.z));
        if (dd > reach + e.r) continue;
        if (dd > 1.2 && Math.abs(angDiff(Math.atan2(e.x - x, e.z - z), p.yaw)) > half) continue;
        take(e);
      }
      // bilah angin merah Ea terlontar lurus ke depan
      for (const e of live)
        if (segDist(e.x, e.z, x, z, x + sn * (reach + 4), z + cs * (reach + 4)) <= 1 + e.r)
          take(e, 0.35);
      addFx(
        g,
        FX.SLASH,
        x,
        p.y + (s === 0 ? 1.3 : 1.0),
        z,
        0.3,
        reach + 0.8,
        p.yaw,
        4,
        s === 0 ? 0 : 1,
      );
      addFx(g, FX.CRESCENT, x + sn, p.y + 1.1, z + cs, 0.34, 2, p.yaw, 4, s === 0 ? 8 : 11);
      g.shake = Math.max(g.shake, 0.22);
    } else if (s === 1) {
      for (const e of live)
        if (segDist(e.x, e.z, x, z, x + sn * reach, z + cs * reach) <= 1.05 + e.r) take(e);
      const f = addFx(g, FX.LASER, x + sn * 0.8, p.y + 1.25, z + cs * 0.8, 0.26, 0.1, p.yaw, 4);
      f.x2 = x + sn * reach;
      f.y2 = p.y + 1.2;
      f.z2 = z + cs * reach;
      addFx(g, FX.RING, x + sn * reach, p.y + 1.2, z + cs * reach, 0.3, 1.6, 0, 4);
      const q = constrainTerrain(g.wave, p.x + sn * 1.1, p.z + cs * 1.1);
      p.x = q.x;
      p.z = q.z;
      g.shake = Math.max(g.shake, 0.25);
    } else {
      const cx = x + sn * 2.2,
        cz = z + cs * 2.2;
      for (const e of live) if (d2(cx, cz, e.x, e.z) <= (reach + e.r) ** 2) take(e);
      for (const e of live) if (d2(x, z, e.x, e.z) <= (reach + 4 + e.r) ** 2) take(e, 0.3);
      addFx(g, FX.RING, cx, 0.1, cz, 0.6, reach + 1.5, 0, 4);
      addFx(g, FX.RING, x, 0.1, z, 0.8, reach + 4, 0, 4);
      addFx(g, FX.QUAKE, cx, 0, cz, 0.7, 2.6, 0, 4);
      puff(g, 4, cx, 0.5, cz, 34, 10);
      g.shake = Math.max(g.shake, 0.6);
      g.hitstop = Math.max(g.hitstop, 0.05);
      sfx(g, "gil_axe");
    }
    (g.gilEaHits ??= []).push({ at: g.time, x, y: p.y, z, yaw: p.yaw, k: s, len: reach });
    if (g.gilEaHits.length > 10) g.gilEaHits.shift();
    if (hits.length) {
      gilEaBolts(g, hits, base, sn, cs);
      gilEaGain(g, A.gain[s] ?? 6);
      sfx(g, "gil_hit");
    }
  });
  return dur;
}

// ARENA LATIHAN — padang pasir oasis malam (5× arena biasa). Bukan story: tidak menyimpan progres.
//  · SAMSAK: Enkidu diam, HP tidak berkurang, semua damage dicatat (total, DPS, DPS 5 dtk, hit terbesar, kritikal).
//  · DUEL : Enkidu bertarung penuh — Age of Babylon, Rantai Surgawi, Bilah Tulang (menangkis GOB), Enuma Elish.
//  · Gilgamesh di arena ini FULL POWER; Enkidu jauh lebih tebal & agresif bila bertemu Gilgamesh.
export interface PracticeVfx {
  k: number;
  x: number;
  y: number;
  z: number;
  x2: number;
  y2: number;
  z2: number;
  t: number;
  dur: number;
  r: number;
  yaw: number;
  s: number;
}
export interface EnkiduSkill {
  k: number;
  t: number;
  n: number;
  tx: number;
  tz: number;
  yaw: number;
  dur: number;
  hit?: boolean;
  /** portal tanah (ny = 1) & portal udara di belakang Enkidu (normal menghadap pemain) */
  pts?: { x: number; y: number; z: number; nx: number; ny: number; nz: number }[];
  /** SATU rantai raksasa menyambung dari portal asal (ox,oz) — jalur kepala `tr`,
   *  arah kepala (dx,dy,dz), lama jatuh `fl`, target di udara `air`, waktu hantaman `hitT`, titik kendali kurva `c0`. */
  ox?: number;
  oz?: number;
  tr?: number[];
  dx?: number;
  dy?: number;
  dz?: number;
  fl?: number;
  air?: boolean;
  hitT?: number;
  c0?: number[];
  /** arah busur puncak (dikunci) & tinggi sasaran tukikan */
  ax?: number;
  az?: number;
  ty?: number;
  /** sudut busur kait (rad) yang dikunci sesuai jarak pemain */
  aA?: number;
  /** akhir fase puncak (detik) — dibaca enkiduFx untuk urutan rantai kecil → badan → ujung. */
  ce?: number;
  /** ROMBAK Enuma Elish: panjang busur kepala di sepanjang jalur (kolom + kurva) & tabel panjang busur kurva tukikan */
  hs?: number;
  lut?: number[];
  /** waktu mulai tukikan Enuma Elish & data serangan rantai pengiring (per rantai: siklus, portal x/z, sasaran x/z, mulai) */
  dv?: number;
  esc?: number[];
}
/** proyektil hidup Enkidu — rantai bermata tombak (kind 0) / senjata harta (kind 1) yang keluar dari portal
 *  (tanah / udara di belakang Enkidu), MELESAT KELUAR dulu (`rise` dtk sejauh `rh` searah normal portal) baru mengejar pemain
 *  dalam 3D (kena juga saat pemain terbang). Rantai bisa menusuk berulang (`stabs`). Saat selesai (`end` ≥ 0): rantai memudar
 *  DULU, baru portalnya menutup. Senjata yang meleset MENANCAP di tanah. */
export interface EnkBolt {
  kind: 0 | 1;
  v: number;
  ox: number;
  oy: number;
  oz: number;
  nx: number;
  ny: number;
  nz: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t: number;
  rise: number;
  rh: number;
  sp: number;
  turn: number;
  life: number;
  dmg: number;
  r: number;
  stabs: number;
  pull: number;
  bind: boolean;
  end: number;
  own: boolean;
  pr: number;
  stuck: boolean;
  /** jejak kepala rantai (x,y,z berurutan) — badan rantai mengikuti jalur ini dengan mulus seperti ular */
  tr: number[];
  trT: number;
}
/** ADU KEKUATAN Gilgamesh vs Enkidu (lihat ENKIDU.clash). ph 0 = tantangan Gate (tunggu tombol), 1 = Gate vs Age,
 *  2 = tantangan Enuma Elish (tunggu tombol), 3 = mengisi Enuma Elish, 4 = beradu, 5 = ledakan dahsyat. */
export interface PracticeClash {
  /** 6 = hasil adu Gate vs Age (yang kalah terpental & −50% HP; seimbang → lanjut ke Enuma Elish) */
  ph: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  t: number;
  power: number;
  gx: number;
  gz: number;
  ex: number;
  ez: number;
  seed: number;
  /** keseimbangan tarik-ulur −1 (Enkidu unggul) … +1 (Gilgamesh unggul) */
  bal: number;
  /** akumulasi keunggulan selama adu (∫bal dt) → penentu pemenang */
  score: number;
  /** pemenang adu — 1 Gilgamesh, −1 Enkidu, 0 belum ditentukan */
  win: number;
}
/** serigala tanah liat (Skill 4) & rantai ular (Skill 8) — entitas hidup yang mengejar pemain. */
export interface EnkWolf {
  x: number;
  z: number;
  yaw: number;
  t: number;
  cd: number;
  jump: number;
  jx: number;
  jz: number;
  sx: number;
  sz: number;
  tr?: number[];
  trT?: number;
}
export interface EnkSnake {
  ox: number;
  oz: number;
  x: number;
  z: number;
  yaw: number;
  t: number;
  trail: number[];
  lunge: number;
}
export interface EnkiduState {
  sk: EnkiduSkill | null;
  cd: number;
  ult: number;
  guardT: number;
  guardCd: number;
  bladeT: number;
  /** 0..1: Enkidu berubah wujud jadi rantai/tombak cahaya (Enuma Elish) */
  form: number;
  warn: string;
  warnT: number;
  vulnT: number;
  last: number;
  /** jurus sebelum `last` (variasi pola) */
  last2?: number;
  parryMsg: number;
  strafe: number;
  /** Skill 6 sudah dipakai → Overdrive Fase 2 (portal/rantai ×2) */
  od: boolean;
  odUsed: boolean;
  wolves: EnkWolf[];
  snakes: EnkSnake[];
  bolts: EnkBolt[];
}
export type PracticeAI = "passive" | "spar" | "rival";
export interface Practice {
  mode: "dummy" | "duel";
  total: number;
  hits: number;
  crits: number;
  maxHit: number;
  first: number;
  last: number;
  win: { t: number; d: number }[];
  bySrc: Record<number, number>;
  wins: number;
  losses: number;
  respawn: number;
  bindT: number;
  /** true bila Gilgamesh ada di party (Enkidu lebih tebal & agresif) */
  gil: boolean;
  scaled: boolean;
  enk: EnkiduState;
  vfx: PracticeVfx[];
  fightT: number;
  /** status AI, garis telegraph merah ON/OFF */
  ai: PracticeAI;
  tele: boolean;
  /** adu kekuatan khusus Gilgamesh vs Enkidu */
  clash: PracticeClash | null;
  clashCd: number;
  /** jeda antar-hit Enkidu ke Gilgamesh yang sedang melancarkan jurus Ea (cast tidak lagi kebal) */
  hitCd: number;
  /** BREAK Gilgamesh (adil dgn Enkidu): bar stagger & sisa waktu break */
  gStag: number;
  gStagT: number;
  /** Gilgamesh dikendalikan AI melawan Enkidu (penonton) */
  auto: boolean;
  /** HP maks Gilgamesh normal (dipulihkan saat mode AI dimatikan) */
  hp0: number;
  autoS: {
    strafe: number;
    flip: number;
    king: number;
    dodge: number;
    kingN: number;
    /** rotasi jurus terstruktur */
    gap?: number;
    step?: number;
    key?: boolean;
    rLeft?: number;
    /** jurus terakhir, jarak yang dijaga, lama tanpa kunci Ea */
    last?: string;
    keep?: number;
    noT?: number;
  };
}
const PR_DUEL_TIME = 0;
function newEnkiduState(): EnkiduState {
  return {
    sk: null,
    cd: 2.2,
    ult: ENKIDU.s12.first,
    guardT: 0,
    guardCd: 0,
    bladeT: 0,
    form: 0,
    warn: "",
    warnT: 0,
    vulnT: 0,
    last: -1,
    parryMsg: 0,
    strafe: 1,
    od: false,
    odUsed: false,
    wolves: [],
    snakes: [],
    bolts: [],
  };
}
function newPractice(mode: "dummy" | "duel", prev?: Practice | null): Practice {
  return {
    mode,
    total: 0,
    hits: 0,
    crits: 0,
    maxHit: 0,
    first: -1,
    last: -1,
    win: [],
    bySrc: {},
    wins: prev?.wins ?? 0,
    losses: prev?.losses ?? 0,
    respawn: 0,
    bindT: 0,
    gil: false,
    scaled: false,
    enk: newEnkiduState(),
    vfx: [],
    fightT: PR_DUEL_TIME,
    ai: prev?.ai ?? "rival",
    tele: prev?.tele ?? false,
    clash: null,
    clashCd: 20,
    hitCd: 0,
    gStag: 0,
    gStagT: 0,
    auto: prev?.auto ?? false,
    hp0: prev?.hp0 ?? 0,
    autoS: {
      strafe: 1,
      flip: 3,
      king: ENKIDU.auto.king[0],
      dodge: 0,
      kingN: 0,
      gap: 1.5,
      step: 0,
      key: false,
      rLeft: 0,
    },
  };
}
export function startPractice(g: Game, mode: "dummy" | "duel") {
  const prev = g.practice;
  startGame(g);
  g.wave = PRACTICE_STAGE;
  g.waveT = 0;
  g.chapterEnd = 0;
  // Ascension penuh (seolah semua boss sudah dikalahkan) agar potensi damage hero terlihat maksimal
  g.bossKills = bossesBefore(SECRET_STAGE);
  g.worldKills = 6;
  g.maxHp = g.hp = BASE_HP * ascension(g.bossKills).maxHpMul;
  g.practice = newPractice(mode, prev);
  g.practice.hp0 = g.maxHp;
  g.p.x = 0;
  g.p.z = 12;
  g.p.yaw = Math.PI;
  spawnEnkidu(g);
  g.banner = {
    text:
      mode === "dummy"
        ? "ARENA LATIHAN — ENKIDU MENJADI SAMSAK"
        : "GYM MODE — ENKIDU, SENJATA PARA DEWA",
    t: 2.6,
  };
}
/** Ganti mode SAMSAK ⇄ DUEL tanpa keluar arena: papan damage di-reset, Enkidu dibangkitkan ulang. */
export function setPracticeMode(g: Game, mode: "dummy" | "duel") {
  const pr = g.practice;
  if (!pr) return;
  g.practice = newPractice(mode, pr);
  g.enemies = [];
  g.tele = [];
  g.bfx = [];
  g.timed = [];
  g.hp = g.maxHp;
  spawnEnkidu(g);
  g.banner = {
    text:
      mode === "dummy"
        ? "MODE SAMSAK — HP ENKIDU TIDAK BERKURANG"
        : "DUEL DIMULAI — ENKIDU MELAWAN!",
    t: 2.2,
  };
  sfx(g, mode === "duel" ? "boss" : "switch");
}
/** Passive Dummy / Telegraphed Sparring / Rival Overdrive. Otomatis masuk duel. */
export function setPracticeAI(g: Game, ai: PracticeAI) {
  const pr = g.practice;
  if (!pr) return;
  if (pr.mode !== "duel") setPracticeMode(g, "duel");
  const p2 = g.practice!;
  p2.ai = ai;
  p2.enk.cd = ai === "passive" ? 99 : 1.5;
  g.banner = {
    text:
      ai === "passive"
        ? "AI: PASSIVE DUMMY — ENKIDU HANYA MENERIMA PUKULAN"
        : ai === "spar"
          ? "AI: TELEGRAPHED SPARRING — TELEGRAPH LEBIH PANJANG"
          : "AI: RIVAL OVERDRIVE — AGRESI PENUH!",
    t: 1.8,
  };
}
/** Garis telegraph serangan merah ON/OFF (hitbox tetap aktif saat OFF). */
export function setPracticeTele(g: Game, on: boolean) {
  const pr = g.practice;
  if (!pr) return;
  pr.tele = on;
  for (const t of g.tele) {
    const o = g.enemies.find((x) => x.id === t.owner);
    if (o?.boss === ENKIDU_BOSS) t.v = on ? TELE_SILENT : TELE_HIDDEN;
  }
}
/** Reset instan HP, perisai & fase Enkidu (papan damage tetap). */
export function practiceResetBoss(g: Game) {
  const pr = g.practice;
  if (!pr) return;
  g.enemies = g.enemies.filter((x) => x.boss !== ENKIDU_BOSS);
  g.tele = [];
  g.timed = [];
  pr.vfx = [];
  pr.bindT = 0;
  pr.enk = newEnkiduState();
  if (pr.ai === "passive") pr.enk.cd = 99;
  g.hp = g.maxHp;
  spawnEnkidu(g);
  g.banner = { text: "RESET — HP, PERISAI & FASE ENKIDU DIPULIHKAN", t: 1.6 };
}
/** Uji cepat: paksa Enkidu memakai skill 1–12. */
export function practiceCast(g: Game, n: number) {
  if (!g.practice) return;
  if (g.practice.mode !== "duel") setPracticeMode(g, "duel");
  const pr = g.practice!;
  const e = g.enemies.find((x) => x.boss === ENKIDU_BOSS && !x.dead);
  if (!e || n < 1 || n > 12) return;
  e.spawnT = 0;
  e.staggerT = 0;
  e.y = 0;
  if (pr.enk.sk?.k === 6) {
    e.shield = e.maxShield = 0;
  }
  pr.enk.sk = null;
  pr.enk.form = 0;
  g.tele = g.tele.filter((t) => t.owner !== e.id);
  enkStart(g, e, pr.enk, n, g.active === 4);
  if (pr.ai !== "passive") pr.enk.cd = Math.max(pr.enk.cd, 1);
}
/** Kosongkan papan damage (total, DPS, hit terbesar). */
export function resetPracticeMeter(g: Game) {
  const pr = g.practice;
  if (!pr) return;
  pr.total = pr.hits = pr.crits = pr.maxHit = 0;
  pr.first = pr.last = -1;
  pr.win = [];
  pr.bySrc = {};
}
/** Ringkasan papan damage untuk HUD. */
export function practiceStats(g: Game) {
  const pr = g.practice;
  if (!pr) return null;
  const dur = pr.first < 0 ? 0 : Math.max(1, pr.last - pr.first + 0.4);
  const W = PRACTICE.window;
  let w = 0;
  for (const h of pr.win) if (g.time - h.t <= W) w += h.d;
  const live = pr.last >= 0 && g.time - pr.last < 3;
  const span = pr.first < 0 ? 1 : Math.max(1, Math.min(W, g.time - pr.first));
  const top = Object.entries(pr.bySrc)
    .map(([k, v]) => ({ hero: Number(k), dmg: v }))
    .sort((a, b) => b.dmg - a.dmg)
    .slice(0, 4);
  const e = g.enemies.find((x) => x.boss === ENKIDU_BOSS && !x.dead);
  return {
    mode: pr.mode,
    total: pr.total,
    hits: pr.hits,
    crits: pr.crits,
    maxHit: pr.maxHit,
    time: dur,
    dps: dur > 0 ? pr.total / dur : 0,
    dps5: live ? w / span : 0,
    top,
    wins: pr.wins,
    losses: pr.losses,
    gil: pr.gil,
    respawn: pr.respawn,
    ai: pr.ai,
    tele: pr.tele,
    phase: e?.phase ?? 1,
    od: pr.enk.od,
    skill: pr.enk.sk ? pr.enk.sk.k : 0,
    shield: e && e.maxShield > 0 ? e.shield / e.maxShield : 0,
    clash: pr.clash
      ? {
          ph: pr.clash.ph,
          t: pr.clash.t,
          power: pr.clash.power,
          bal: pr.clash.bal,
          win: pr.clash.win,
        }
      : null,
    gStag: pr.gStagT > 0 ? 1 : pr.gStag,
    canClash: g.active === 4 && !!e && !pr.clash && !g.explore,
    auto: pr.auto,
    explore: g.explore
      ? {
          zone: exploreZone(g.p.x, g.p.z),
          talk: exploreTalk(g.p.x, g.p.z, g.time),
          x: g.p.x,
          z: g.p.z,
          yaw: g.p.yaw,
          civic: g.civic ? civicHud(g.civic, g.p.x, g.p.z, Date.now()) : null,
        }
      : null,
  };
}
function practiceLog(g: Game, d: number, crit: boolean, source: number) {
  const pr = g.practice;
  if (!pr || d <= 0) return;
  if (pr.first < 0) pr.first = g.time;
  pr.last = g.time;
  pr.total += d;
  pr.hits++;
  if (crit) pr.crits++;
  if (d > pr.maxHit) pr.maxHit = d;
  const src = source >= 0 && source < HEROES.length ? source : g.active;
  pr.bySrc[src] = (pr.bySrc[src] ?? 0) + d;
  pr.win.push({ t: g.time, d });
  if (pr.win.length > 600 || (pr.win[0] && g.time - pr.win[0].t > PRACTICE.window))
    pr.win = pr.win.filter((h) => g.time - h.t <= PRACTICE.window);
}
function spawnEnkidu(g: Game) {
  const pr = g.practice!;
  spawnEnemy(g, 2, 1, 1, { x: 0, z: -6 });
  const e = g.enemies[g.enemies.length - 1]!;
  const def = bossDef(ENKIDU_BOSS);
  e.boss = ENKIDU_BOSS;
  delete e.mini;
  delete e.eliteMini;
  e.elite = 0;
  const hp = ENKIDU.hp;
  e.hp = e.maxHp = hp;
  e.lives = e.maxLives = pr.mode === "duel" ? ENKIDU.lives : 1;
  e.stagger = e.maxStagger = hp * 0.1;
  e.shield = e.maxShield = 0;
  e.atk = ENKIDU.atk * waveSpec(SECRET_STAGE).atkMul * HOSTILE_ATK.world;
  e.r = def.r;
  e.speed = def.speed;
  e.yaw = 0;
  e.phase = 1;
  e.attack = -1;
  e.spawnT = 1;
  pr.scaled = false;
  addFx(g, FX.RING, e.x, 0.1, e.z, 1, 7, 0, 9);
  puff(g, 9, e.x, 1.2, e.z, 40, 8);
  practiceVfx(g, 0, e.x, 0, e.z, { dur: 2.2, r: 3 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    practiceVfx(g, 8, e.x + Math.cos(a) * 2.4, 0, e.z + Math.sin(a) * 2.4, {
      dur: 5,
      r: 0.8 + rnd() * 0.5,
      s: i,
    });
  }
}
function practiceVfx(
  g: Game,
  k: number,
  x: number,
  y: number,
  z: number,
  o: Partial<Omit<PracticeVfx, "k" | "x" | "y" | "z" | "t">> = {},
) {
  const pr = g.practice;
  if (!pr || pr.vfx.length > 320) return null;
  const v: PracticeVfx = {
    k,
    x,
    y,
    z,
    x2: o.x2 ?? x,
    y2: o.y2 ?? y,
    z2: o.z2 ?? z,
    t: 0,
    dur: o.dur ?? 1,
    r: o.r ?? 1,
    yaw: o.yaw ?? 0,
    s: o.s ?? 0,
  };
  pr.vfx.push(v);
  return v;
}
function practiceWin(g: Game, e: Enemy) {
  const pr = g.practice!;
  e.dead = true;
  pr.wins++;
  pr.respawn = 5;
  pr.enk.sk = null;
  pr.enk.form = 0;
  pr.enk.wolves = [];
  pr.enk.snakes = [];
  g.tele = g.tele.filter((t) => t.owner !== e.id);
  g.banner = {
    text: pr.auto
      ? "AI DUEL: GILGAMESH MENANG — ENKIDU TUMBANG!"
      : "ENKIDU TUMBANG — DUEL DIMENANGKAN!",
    t: 3.5,
  };
  g.shake = 1;
  addFx(g, FX.DOME, e.x, 0, e.z, 1.2, 10, 0, 9);
  puff(g, 9, e.x, 1.5, e.z, 80, 12);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    practiceVfx(g, 8, e.x + Math.cos(a) * (2 + rnd() * 3), 0, e.z + Math.sin(a) * (2 + rnd() * 3), {
      dur: 6,
      r: 1 + rnd() * 0.6,
      s: i,
    });
  }
  sfx(g, "ascend");
}
function practiceDefeat(g: Game) {
  const pr = g.practice!;
  pr.losses++;
  g.phase = "playing";
  g.hp = g.maxHp;
  g.p.iframe = 2.5;
  pr.bindT = 0;
  g.tele = [];
  pr.enk.sk = null;
  pr.enk.form = 0;
  pr.enk.cd = 3;
  pr.enk.wolves = [];
  pr.enk.snakes = [];
  pr.enk.od = pr.enk.odUsed = false;
  const e = g.enemies.find((x) => x.boss === ENKIDU_BOSS && !x.dead);
  if (e) {
    e.y = 0;
    e.hp = e.maxHp;
    e.lives = e.maxLives;
    e.phase = 1;
    e.shield = e.maxShield = 0;
  }
  g.banner = {
    text: pr.auto
      ? "AI DUEL: ENKIDU MENANG — GILGAMESH TUMBANG. DUEL DIULANG"
      : "KAMU TUMBANG — ENKIDU MENANG. DUEL DIULANG",
    t: 3,
  };
  addFx(g, FX.RING, g.p.x, 0.1, g.p.z, 1, 6, 0, 1);
}
function updatePractice(g: Game, dt: number) {
  const pr = g.practice!;
  if (g.explore) {
    // JELAJAH URUK: tanpa musuh, tanpa damage — HP selalu penuh
    g.hp = g.maxHp;
    // REVISI v26: kehidupan kota (pelanggaran, hukuman, quest, hari game)
    const c = g.civic;
    if (c) {
      const o = civicStep(
        c,
        {
          x: g.p.x,
          z: g.p.z,
          yaw: g.p.yaw,
          y: g.exploreY ?? 0,
          attack: !!g.civicAtk,
          skill: !!g.exSkill,
          now: Date.now(),
        },
        dt,
      );
      g.civicLock = o.lock;
      if (o.tele) {
        g.p.x = o.tele[0];
        g.p.z = o.tele[1];
        g.p.dashT = 0;
        // REVISI v28: tinggi tetap (kursi / kasur) atau lantai tujuan; arah hadap langsung (pintu, kasur, kursi)
        const ry = exploreRideY(g.p.x, g.p.z);
        g.exploreY = o.teleY ?? (ry < 1e3 ? Math.max(0, Math.min(60, ry)) : (g.exploreY ?? 0));
        g.p.y = g.exploreY;
        if (o.teleYaw !== null) g.p.yaw = o.teleYaw;
        else addFx(g, FX.RING, g.p.x, 0.1, g.p.z, 1, 5, 0, 1);
      }
      // REVISI v28: memancing → putar badan halus menghadap tengah Sungai Eufrat
      if (o.face !== null) g.p.yaw += angDiff(o.face, g.p.yaw) * (1 - Math.exp(-7 * dt));
      // REVISI v27: teks hanya tampil sekilas (±2 dtk) lalu hilang
      if (o.banner) g.banner = { text: o.banner, t: 2.2 };
      if (o.slept) g.civicSlept = (g.civicSlept ?? 0) + 1;
      // REVISI v29: AUDIO HUKUMAN — Enkidu (portal emas-giok dari tanah, rantai meliuk mengejar, lilitan) &
      //  Gilgamesh (muncul, portal GOB, rantai surgawi, Gate of Babylon, hujan senjata + benturan)
      const pn = c.punish;
      if (pn && (pn.by === "enkidu" || pn.by === "gilgamesh")) {
        const t0 = g.civPunT ?? -1,
          t1 = pn.t;
        const at = (x: number) => t0 < x && t1 >= x;
        if (pn.by === "enkidu") {
          if (at(0)) sfx(g, "enk_weave");
          if (at(0.35)) sfx(g, "king_portal");
          if (at(0.55)) sfx(g, "king_chain");
          if (at(0.9)) sfx(g, "enk_tip");
          if (at(1.15)) sfx(g, "chain");
          if (at(1.25)) sfx(g, "enk_forge");
          if (at(1.6)) sfx(g, "rukkha_chain");
          // gemerincing rantai yang mengencang tiap ±0.9 dtk selama terikat
          for (let k = 2.4; k < pn.dur - 0.5; k += 0.9) if (at(k)) sfx(g, "rukkha_chain");
        } else {
          if (at(0)) sfx(g, "gil_unlock");
          if (at(2.4)) sfx(g, "king_portal");
          if (at(2.6)) sfx(g, "king_chain");
          if (at(3.0)) sfx(g, "gil_grab");
          if (at(3.1)) sfx(g, "chain");
          if (at(4.2)) sfx(g, "gil_gate");
          if (at(4.6)) sfx(g, "gil_q");
          // hujan senjata Gate of Babylon: desing tembakan & benturan bergantian
          if (t1 >= 4.8 && t1 < pn.dur - 0.8) {
            const s0 = Math.floor((t0 - 4.8) / 0.2),
              s1 = Math.floor((t1 - 4.8) / 0.2);
            if (s1 > s0) sfx(g, s1 % 2 ? "gil_hit" : "gil_shot");
          }
        }
        g.civPunT = t1;
      } else g.civPunT = -1;
      civicSyncView(c, g.p.x, g.p.z, g.p.yaw);
    }
    return;
  }
  if (g.phase === "dead") practiceDefeat(g);
  pr.bindT = max0(pr.bindT - dt);
  pr.hitCd = max0(pr.hitCd - dt);
  pr.gStagT = max0(pr.gStagT - dt);
  if (pr.gStagT <= 0) pr.gStag = max0(pr.gStag - dt * ENKIDU.auto.gStagDecay);
  pr.fightT += dt;
  for (const v of pr.vfx) v.t += dt;
  if (pr.vfx.some((v) => v.t >= v.dur)) pr.vfx = pr.vfx.filter((v) => v.t < v.dur);
  const gil = g.party.includes(4) || g.active === 4;
  const e = g.enemies.find((x) => x.boss === ENKIDU_BOSS && !x.dead);
  if (e && !pr.scaled && pr.mode === "duel") {
    pr.scaled = true;
    if (gil) {
      e.maxHp *= ENKIDU.hpGil;
      e.hp = e.maxHp;
      e.stagger = e.maxStagger = e.maxHp * 0.08;
    }
    // mode AI — HP dipangkas parah agar duel bisa ditonton sampai selesai (HP Gilgamesh ikut = HP penuh Enkidu)
    if (pr.auto) {
      e.maxHp *= ENKIDU.auto.hpMul;
      e.hp = e.maxHp;
      // bar stagger Enkidu lebih tebal di mode AI (tidak Enkidu terus yang kena BREAK)
      e.stagger = e.maxStagger = e.maxHp * ENKIDU.auto.enkStag;
    }
  }
  pr.gil = gil;
  // HP Gilgamesh = HP penuh Enkidu (semua bar); kembali normal saat mode AI dimatikan
  if (pr.hp0 > 0) {
    if (pr.auto && e && pr.scaled) {
      const want = e.maxHp * e.maxLives;
      if (Math.abs(g.maxHp - want) > 1) {
        g.maxHp = want;
        g.hp = want;
      }
    } else if (!pr.auto && g.maxHp !== pr.hp0) {
      g.maxHp = pr.hp0;
      g.hp = Math.min(g.hp, g.maxHp);
    }
  }
  if (!e) {
    pr.respawn = max0(pr.respawn - dt);
    if (pr.respawn <= 0) {
      g.enemies = g.enemies.filter((x) => !x.dead);
      spawnEnkidu(g);
      if (pr.auto) g.hp = g.maxHp;
      g.banner = {
        text: pr.mode === "duel" ? "ENKIDU BANGKIT LAGI — DUEL BERIKUTNYA" : "ENKIDU KEMBALI",
        t: 2,
      };
    }
  }
  pr.clashCd = max0(pr.clashCd - dt);
  if (pr.clash) updateClash(g, dt);
  else if (
    e &&
    pr.mode === "duel" &&
    g.active === 4 &&
    pr.ai !== "passive" &&
    pr.clashCd <= 0 &&
    !pr.enk.sk &&
    e.spawnT <= 0 &&
    e.staggerT <= 0 &&
    !g.ea &&
    (e.lives < e.maxLives || e.hp <= e.maxHp * ENKIDU.clash.hp)
  )
    clashStart(g, e);
  if (e && pr.mode === "duel") enkMinions(g, e, pr.enk, dt);
  else {
    pr.enk.wolves = [];
    pr.enk.snakes = [];
    pr.enk.bolts = [];
  }
  // Samsak: tak pernah ada serangan; HP pemain selalu pulih
  if (pr.mode === "dummy") {
    g.hp = g.maxHp;
    g.tele = g.tele.filter((t) => {
      const o = g.enemies.find((x) => x.id === t.owner);
      return !o || o.boss !== ENKIDU_BOSS;
    });
  }
}
// Gilgamesh (AI) vs Enkidu (AI). Pemain hanya menonton; HP keduanya sama tebal, pemenang tak menentu.
/** keluar dari arena & jalan-jalan bebas sampai batas padang pasir dan Sungai Eufrat. */
let preExploreHero = -1;
export function setPracticeExplore(g: Game, on: boolean) {
  const pr = g.practice;
  if (!pr || !!g.explore === on) return;
  g.explore = on;
  setExploreActive(on);
  pr.auto = false;
  pr.clash = null;
  pr.vfx = [];
  pr.bindT = 0;
  g.enemies = [];
  g.tele = [];
  g.bfx = [];
  g.timed = [];
  g.hp = g.maxHp;
  g.exploreY = 0;
  if (on) {
    urukLayout();
    g.civic = newCivic();
    g.civicLock = false;
    // REVISI v30: masuk Uruk → Firman jadi MC (hero sebelumnya dikembalikan saat keluar Jelajah)
    preExploreHero = g.active;
    g.switchQ = null;
    g.active = FIRMAN_HERO;
    g.banner = { text: "JELAJAH URUK — IKUTI JALAN PROSESI KE GERBANG ISHTAR", t: 3.2 };
    sfx(g, "switch");
  } else {
    if (g.civic) saveCivic(g.civic);
    if (preExploreHero >= 0 && g.heroes[preExploreHero] && !g.heroLocked[preExploreHero]) g.active = preExploreHero;
    preExploreHero = -1;
    g.civic = null;
    g.civicLock = false;
    civicSyncView(null, 0, 0, 0);
    g.p.x = 0;
    g.p.z = 12;
    g.p.y = 0;
    g.p.yaw = Math.PI;
    setPracticeMode(g, pr.mode);
  }
}
/** REVISI v26: tombol aksi kota Uruk (quest, beli rumah, tidur, duduk, curi) */
export function practiceCivicAct(g: Game, id: string) {
  const c = g.civic;
  if (!g.explore || !c) return;
  const msg = civicAct(c, id, g.p.x, g.p.z);
  if (msg) g.banner = { text: msg, t: 2.2 };
  civicSyncView(c, g.p.x, g.p.z, g.p.yaw);
}
/** REVISI v39: Jelajah Uruk — lompat ke jam pilihan pemain (selalu maju; jam yang sudah lewat = besok). */
export function practiceTimeSkip(g: Game, hour: number) {
  const c = g.civic;
  if (!g.explore || !c) return false;
  const msg = civicSkipTo(c, hour);
  if (!msg) {
    g.banner = { text: "TIDAK BISA MELOMPATI WAKTU SEKARANG", t: 1.6 };
    return false;
  }
  g.banner = { text: msg, t: 2.2 };
  civicSyncView(c, g.p.x, g.p.z, g.p.yaw);
  return true;
}
/** Nyalakan/matikan mode AI Gilgamesh vs Enkidu (Gilgamesh harus ada di party). */
export function setPracticeAuto(g: Game, on: boolean) {
  const pr = g.practice;
  if (!pr) return false;
  if (on && g.active !== 4) {
    if (!g.party.includes(4) && g.party.length) return false;
    g.active = 4;
  }
  pr.auto = on;
  if (on) {
    setPracticeMode(g, "duel");
    const p2 = g.practice!;
    p2.ai = "rival";
    p2.enk.cd = 2;
    g.banner = { text: "MODE AI — GILGAMESH vs ENKIDU! SIAPA YANG MENANG?", t: 2.6 };
  } else {
    // HP Enkidu kembali normal (duel diulang dengan HP penuh)
    setPracticeMode(g, "duel");
    g.banner = { text: "MODE AI DIMATIKAN — KENDALI KEMBALI KE PEMAIN", t: 1.8 };
  }
  return true;
}
/** Gilgamesh AI: menjaga jarak & berputar, dash menghindari telegraph/rantai, memakai semua jurus saat siap + keistimewaan raja. */
function gilAutopilot(g: Game, inp: Input, dt: number) {
  const pr = g.practice!,
    A = pr.autoS,
    p = g.p,
    h = g.heroes[4];
  inp.attack = false;
  inp.mx = inp.my = 0;
  if (g.active !== 4 || !h) return;
  const e = g.enemies.find((x) => x.boss === ENKIDU_BOSS && !x.dead);
  if (!e || e.spawnT > 0) return;
  const c = pr.clash;
  if (c) {
    if ((c.ph === 0 || c.ph === 2) && c.t > 0.7 + rnd() * 0.6) practiceClashPress(g);
    return;
  }
  // Gilgamesh sedang BREAK → tidak bisa bertindak
  if (pr.gStagT > 0) return;
  const dx = e.x - p.x,
    dz = e.z - p.z,
    d = Math.hypot(dx, dz) || 1,
    ux = dx / d,
    uz = dz / d;
  A.flip -= dt;
  if (A.flip <= 0) {
    A.flip = 2.5 + rnd() * 3.5;
    if (rnd() < 0.6) A.strafe = -A.strafe;
    // gaya bertarung bervariasi — kadang merangsek dekat, kadang menjaga jarak jauh
    const r0 = rnd();
    A.keep =
      r0 < 0.25 ? 8 + rnd() * 4 : r0 < 0.7 ? ENKIDU.auto.keep + (rnd() - 0.5) * 6 : 24 + rnd() * 6;
  }
  const K = A.keep ?? ENKIDU.auto.keep,
    radial = d > K + 4 ? 1 : d < K - 4 ? -1 : 0;
  let wx = ux * radial - uz * A.strafe * 0.85,
    wz = uz * radial + ux * A.strafe * 0.85;
  // bahaya: telegraph Enkidu di bawah kaki / rantai mendekat → lari menjauh & dash
  let danger = false;
  for (const t of g.tele) {
    if (t.owner !== e.id || t.t > t.dur) continue;
    const td = Math.hypot(p.x - t.x, p.z - t.z);
    if (
      t.shape === 0
        ? td < t.r + 1
        : t.shape === 2
          ? td < t.r + 1 && td > t.r * t.ang - 1
          : td < t.r + 1
    ) {
      danger = true;
      const l = td || 1;
      wx = (p.x - t.x) / l;
      wz = (p.z - t.z) / l;
      break;
    }
  }
  if (!danger)
    for (const b of pr.enk.bolts)
      if (b.t >= 0 && b.end < 0 && Math.hypot(b.x - p.x, b.z - p.z) < 4) {
        danger = true;
        break;
      }
  // rantai raksasa Enuma Elish Enkidu menukik → dash di detik terakhir
  {
    const s12 = pr.enk.sk;
    if (!danger && s12 && s12.k === 12 && s12.c0 && (s12.hitT ?? -1) < 0) {
      const u = (s12.t - (ENKIDU.s12.leap + ENKIDU.s12.charge)) / (s12.fl ?? ENKIDU.s12.fall);
      if (u > 0.55 && Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z) < 14) danger = true;
    }
  }
  A.dodge = max0(A.dodge - dt);
  if (danger && A.dodge <= 0 && p.dashCd <= 0 && rnd() < 0.7) {
    inp.dash = true;
    A.dodge = 0.6 + rnd() * 0.6;
  }
  // arah dunia → stik relatif kamera
  const fX = -Math.sin(inp.camYaw),
    fZ = -Math.cos(inp.camYaw),
    wl = Math.hypot(wx, wz) || 1;
  wx /= wl;
  wz /= wl;
  inp.my = fX * wx + fZ * wz;
  inp.mx = -fZ * wx + fX * wz;
  inp.attack = d < 42;
  // PEMILIHAN JURUS BERVARIASI (berbobot & membaca situasi, bukan rotasi tetap):
  //  · Enkidu BREAK / rentan → jurus besar (Enuma Elish Q, Pilar F, Gate) diutamakan untuk menghukum
  //  · jarak dekat → Merodach / Terjangan (R) & serangan dasar; jarak jauh → Gate (E) / Pilar (F) / laser
  //  · Raungan Ea (T) dipakai saat kunci Ea belum aktif, makin lama makin mungkin; jurus yang sama tidak diulang beruntun.
  inp.attack = d < 42;
  A.gap = max0((A.gap ?? 0) - dt);
  const busy =
    p.castT > 0 || !!g.gilBreak || !!g.gilEaSk || !!g.ea || !!g.gate || !!g.gilMero?.dash;
  // terjangan R manual: tekan lagi tiap terjangan selesai (jumlahnya bervariasi 3–5×)
  if ((A.rLeft ?? 0) > 0) {
    if (!g.gilEaKey) A.rLeft = 0;
    else if (!g.gilMero?.dash && h.rCd <= 0) {
      inp.skill2 = true;
      A.rLeft!--;
      if (A.rLeft! <= 0)
        A.gap = ENKIDU.auto.gap[0] + rnd() * (ENKIDU.auto.gap[1] - ENKIDU.auto.gap[0]);
    }
    return autoKing(g, e, h, A, dt);
  }
  if (!g.gilEaKey) A.noT = (A.noT ?? 0) + dt;
  else A.noT = 0;
  if (!busy && A.gap <= 0) {
    const k = pr.enk,
      punish = e.staggerT > 0 || k.vulnT > 0,
      enkBusy = !!k.sk,
      near = d < 12,
      far = d > 26;
    const opts: [string, number][] = [];
    const push = (st: string, w: number, ready: boolean) => {
      if (ready && w > 0) opts.push([st, st === A.last ? w * 0.25 : w]);
    };
    if (!g.gilEaKey) {
      push("e", 1 + (far ? 0.6 : 0) + (punish ? 0.6 : 0), h.eCd <= 0);
      push("r", near ? 1.5 : d < 30 ? 0.9 : 0.2, h.rCd <= 0);
      push("f", 0.8 + (enkBusy ? 0.7 : 0) + (punish ? 0.5 : 0), (h.fCd ?? 0) <= 0);
      push("t", 0.25 + Math.min(2.2, (A.noT ?? 0) * 0.12) + (punish ? 0.8 : 0), h.tCd <= 0);
      push("atk", near ? 1.1 : 0.4, true);
    } else {
      push("e", 0.9 + (far ? 0.5 : 0), h.eCd <= 0);
      push("r", near ? 1.4 : d < 30 ? 0.9 : 0.3, h.rCd <= 0);
      push("f", 1 + (punish ? 0.8 : 0) + (far ? 0.4 : 0), (h.fCd ?? 0) <= 0);
      push("q", 0.9 + (punish ? 2.4 : 0) + (enkBusy ? 0.4 : 0), h.qCd <= 0);
      push("atk", near ? 0.9 : 0.35, true);
    }
    let tot = 0;
    for (const o of opts) tot += o[1];
    let r = rnd() * tot,
      st = "atk";
    for (const o of opts) {
      r -= o[1];
      if (r <= 0) {
        st = o[0];
        break;
      }
    }
    if (st === "e") inp.skill = true;
    else if (st === "r") {
      inp.skill2 = true;
      if (g.gilEaKey) A.rLeft = Math.min(GIL_EA_SK.r.dashes, 3 + Math.floor(rnd() * 3)) - 1;
    } else if (st === "f") inp.skill4 = true;
    else if (st === "t") inp.skill3 = true;
    else if (st === "q") inp.burst = true;
    A.last = st;
    const [g0, g1] = ENKIDU.auto.gap;
    A.gap = (st === "atk" ? 1 + rnd() * 1.4 : 0) + g0 + rnd() * (g1 - g0);
    // sesekali dash menyamping untuk reposisi setelah jurus
    if (st !== "atk" && p.dashCd <= 0 && rnd() < 0.15) inp.dash = true;
  }
  autoKing(g, e, h, A, dt);
}
/** KEISTIMEWAAN RAJA AI: jurus Gilgamesh mode boss, berselang (tidak menumpuk dengan jurus lain). */
function autoKing(g: Game, e: Enemy, h: Game["heroes"][number], A: Practice["autoS"], dt: number) {
  // KEISTIMEWAAN RAJA (jurus Gilgamesh mode boss)
  A.king -= dt;
  if (
    A.king <= 0 &&
    !g.ea &&
    !g.gate &&
    !g.gilEaSk &&
    !g.gilBreak &&
    !g.gobWall &&
    !g.gilMero?.dash
  ) {
    const [k0, k1] = ENKIDU.auto.king;
    A.king = k0 + rnd() * (k1 - k0);
    A.kingN++;
    if (g.gilEaKey && A.kingN % 2 === 0) {
      const f0 = h.fCd ?? 0;
      gilEaSkF(g, h);
      h.fCd = f0;
      g.banner = { text: "KEISTIMEWAAN RAJA — HUJAN PILAR EA!", t: 1.6 };
    } else {
      const ring = babylonPortals(rnd).map((q) => ({ x: q.x + e.x, y: q.y, z: q.z + e.z }));
      g.gate = {
        t: GIL_E.dur,
        fired: 0,
        acc: 0,
        portals: ring,
        fx: e.x,
        fz: e.z,
        fy: enemyAimY(e),
      };
      g.banner = { text: "KEISTIMEWAAN RAJA — ARMADA GATE OF BABYLON!", t: 1.6 };
      sfx(g, "gil_gate");
      sfx(g, "king_portal");
    }
  }
}
// ADU KEKUATAN Gilgamesh vs Enkidu (ala Fate/strange Fake). Hanya saat Gilgamesh dimainkan di Duel.
//  0 Enkidu menantang → tombol ADU GATE · 1 Gate of Babylon (ribuan portal, Gilgamesh terbang) vs Age of Babylon (dari tanah)
//  2 Enkidu menantang Enuma Elish → tombol ENUMA ELISH · 3 mengisi · 4 beradu · 5 ledakan dahsyat seluas arena.
const clashEnk = (g: Game) => g.enemies.find((x) => x.boss === ENKIDU_BOSS && !x.dead);
const smooth = (x: number) => {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
};
function clashStart(g: Game, e: Enemy) {
  const pr = g.practice!,
    p = g.p;
  let dx = e.x - p.x,
    dz = e.z - p.z;
  if (Math.hypot(dx, dz) < 2) {
    dx = Math.sin(p.yaw) || 0.001;
    dz = Math.cos(p.yaw);
  }
  const l = Math.hypot(dx, dz) || 1,
    D = ENKIDU.clash.dist; // jarak aduan lebih jauh (26 → 46)
  let q = constrainTerrain(g.wave, p.x + (dx / l) * D, p.z + (dz / l) * D);
  // dekat tepi arena: Enkidu pindah ke sisi berlawanan agar tetap berjarak
  if (Math.hypot(q.x - p.x, q.z - p.z) < D * 0.6)
    q = constrainTerrain(g.wave, p.x - (dx / l) * D, p.z - (dz / l) * D);
  pr.clash = {
    ph: 0,
    t: 0,
    power: 0,
    gx: p.x,
    gz: p.z,
    ex: q.x,
    ez: q.z,
    seed: Math.floor(rnd() * 1e6),
    bal: 0,
    score: 0,
    win: 0,
  };
  const k = pr.enk;
  k.sk = null;
  k.form = 0;
  k.bolts = [];
  k.snakes = [];
  k.wolves = [];
  e.y = 0;
  e.wind = 0;
  e.shield = e.maxShield = 0;
  g.tele = g.tele.filter((t) => t.owner !== e.id);
  g.banner = { text: 'ENKIDU MENANTANG ADU KEKUATAN — TEKAN "ADU GATE OF BABYLON"!', t: 2.6 };
  sfx(g, "king_chain");
  sfx(g, "boss");
}
/** Panel latihan: panggil tantangan adu kekuatan sekarang (khusus Gilgamesh). */
export function practiceClash(g: Game) {
  if (!g.practice || g.active !== 4) return false;
  if (g.practice.mode !== "duel") setPracticeMode(g, "duel");
  const pr = g.practice!,
    e = clashEnk(g);
  if (!e || pr.clash) return false;
  e.spawnT = 0;
  e.staggerT = 0;
  clashStart(g, e);
  return true;
}
/** Tombol khusus adu kekuatan: terima tantangan / tekan berulang untuk mendorong. */
export function practiceClashPress(g: Game) {
  const c = g.practice?.clash,
    C = ENKIDU.clash;
  if (!c) return;
  if (c.ph === 0) {
    c.ph = 1;
    c.t = 0;
    g.gate = null;
    g.gobWall = null;
    g.banner = { text: "GATE OF BABYLON vs AGE OF BABYLON!", t: 2.2 };
    sfx(g, "gil_gate");
    sfx(g, "king_portal");
  } else if (c.ph === 2) {
    c.ph = 3;
    c.t = 0;
    g.banner = { text: "ENUMA ELISH vs ENUMA ELISH!", t: 2.2 };
    sfx(g, "ea_sky");
    sfx(g, "king_chain");
  } else if (c.ph === 1 || c.ph === 3 || c.ph === 4) {
    c.power = Math.min(C.maxPower, c.power + C.mash);
    c.bal = Math.min(1, c.bal + C.push1);
  }
}
/** tinggi Gilgamesh selama adu kekuatan (dipakai engine & kamera) */
export function clashHeight(c: PracticeClash) {
  const C = ENKIDU.clash;
  if (c.ph === 0) return 0;
  if (c.ph === 1) return C.height * smooth(c.t / C.rise);
  if (c.ph === 6) {
    // kalah adu Gate → Gilgamesh terhantam, terpental naik sedikit lalu JATUH ke tanah; menang → turun perlahan
    if ((c.win ?? 0) < 0) {
      const k = Math.min(1, Math.max(0, (c.t - C.gobHit) / C.gobFall));
      return Math.max(0, C.height * (1 - k * k) + 5 * Math.sin(k * Math.PI) * (1 - k));
    }
    return C.height * (1 - smooth((c.t - C.gobRes * 0.35) / (C.gobRes * 0.6)));
  }
  if (c.ph === 5) {
    // kalah → tertusuk di langit, terpental naik sedikit lalu jatuh; menang → turun perlahan
    if ((c.win ?? 0) < 0) {
      const k = smooth((c.t - C.pierce) / 0.9);
      return Math.max(
        0,
        C.height +
          7 * Math.sin(Math.min(1, k) * Math.PI * 0.5) * (1 - smooth((c.t - 1.3) / 1.2)) -
          C.height * smooth((c.t - 1.2) / (C.boom - 1.4)),
      );
    }
    return C.height * (1 - smooth((c.t - C.boom * 0.45) / (C.boom * 0.55)));
  }
  return C.height;
}
/** jarak terpental pihak yang KALAH adu (gb = Gilgamesh mundur, ge = Enkidu mundur, ey = Enkidu terangkat). */
export function clashKnock(c: PracticeClash) {
  const C = ENKIDU.clash;
  if (c.ph === 6 && c.win) {
    const k6 = smooth((c.t - C.gobHit) / 1.1);
    if (c.win < 0) return { gb: C.knock * 0.7 * k6, ge: 0, ey: 0 };
    return {
      gb: 0,
      ge: C.knock * 0.6 * k6,
      ey: Math.max(0, Math.sin(Math.min(1, k6 * 1.2) * Math.PI) * 5),
    };
  }
  if (c.ph !== 5 || !c.win) return { gb: 0, ge: 0, ey: 0 };
  const k = smooth((c.t - C.pierce) / 1.1);
  if (c.win < 0) return { gb: C.knock * k, ge: 0, ey: 0 };
  return {
    gb: 0,
    ge: C.knock * 0.8 * k,
    ey: Math.max(0, Math.sin(Math.min(1, k * 1.2) * Math.PI) * 6),
  };
}
function updateClash(g: Game, dt: number) {
  const pr = g.practice!,
    c = pr.clash!,
    C = ENKIDU.clash,
    p = g.p,
    e = clashEnk(g);
  if (!e || g.active !== 4 || pr.mode !== "duel" || g.phase === "dead") {
    pr.clash = null;
    pr.clashCd = C.cd * 0.5;
    return;
  }
  const before = c.t;
  c.t += dt;
  const at = (tt: number) => before < tt && c.t >= tt;
  {
    // pihak yang kalah terpental menjauh di sepanjang garis aduan
    const kn = clashKnock(c),
      lx = c.ex - c.gx,
      lz = c.ez - c.gz,
      ll = Math.hypot(lx, lz) || 1;
    const q = constrainTerrain(g.wave, c.ex + (lx / ll) * kn.ge, c.ez + (lz / ll) * kn.ge);
    e.x = q.x;
    e.z = q.z;
    e.y = kn.ey;
  }
  e.wind = 0;
  e.yaw = Math.atan2(c.gx - c.ex, c.gz - c.ez);
  if (c.ph === 0) {
    if (c.t > C.wait) {
      pr.clash = null;
      pr.clashCd = C.cd * 0.5;
      g.banner = { text: "TANTANGAN ENKIDU BERLALU", t: 1.2 };
    }
    return;
  }
  {
    const kn = clashKnock(c),
      lx = c.ex - c.gx,
      lz = c.ez - c.gz,
      ll = Math.hypot(lx, lz) || 1;
    const q = constrainTerrain(g.wave, c.gx - (lx / ll) * kn.gb, c.gz - (lz / ll) * kn.gb);
    p.x = q.x;
    p.z = q.z;
  }
  p.yaw = Math.atan2(c.ex - c.gx, c.ez - c.gz);
  p.y = clashHeight(c);
  p.iframe = Math.max(p.iframe, 0.3);
  p.moving = false;
  // Enkidu mendorong balik bergelombang, keseimbangan kembali ke tengah perlahan
  if (c.ph === 1 || c.ph === 3 || c.ph === 4) {
    const surge = 0.55 + 0.45 * Math.sin(c.t * 2.3 + c.seed) * Math.sin(c.t * 0.9 + c.seed * 0.5);
    c.bal -= dt * C.enkPush * surge * (pr.ai === "rival" ? 1.15 : 0.85);
    c.bal -= c.bal * Math.min(1, dt * C.center);
    c.bal = Math.max(-1, Math.min(1, c.bal));
    c.score = (c.score ?? 0) + c.bal * dt;
  }
  if (
    pr.auto &&
    (c.ph === 1 || c.ph === 3 || c.ph === 4) &&
    rnd() < dt * (C.autoRate + 3.5 * Math.sin(c.t * 1.7 + c.seed))
  )
    practiceClashPress(g);
  if (c.ph === 1) {
    if (Math.floor(c.t / 0.11) !== Math.floor(before / 0.11) && c.t > C.rise) {
      sfx(g, Math.floor(c.t / 0.11) % 2 ? "gil_shot" : "king_chain");
      g.shake = Math.max(g.shake, 0.25);
    }
    if (at(C.rise)) {
      g.banner = { text: "RIBUAN PORTAL BERADU — TEKAN BERULANG UNTUK MENDORONG!", t: 2 };
      sfx(g, "king_portal");
      c.score = 0; // hanya adu Gate vs Age yang dihitung
    }
    if (c.t >= C.rise + C.gate + 0.6) {
      // hasil adu Gate vs Age — SEIMBANG → lanjut Enuma Elish; ada yang DOMINAN → yang kalah terpental & −50% HP
      const avg = (c.score ?? 0) / (C.gate + 0.6) + c.bal * 0.25;
      if (avg > C.gobWin || avg < -C.gobLose) {
        c.ph = 6;
        c.t = 0;
        c.win = avg > 0 ? 1 : -1;
        sfx(g, c.win > 0 ? "gil_gate" : "king_chain");
      } else {
        c.ph = 2;
        c.t = 0;
        c.score = 0;
        c.bal = 0;
        g.banner = {
          text: 'ADU SEIMBANG! ENKIDU MEMANGGIL ENUMA ELISH — TEKAN "ENUMA ELISH"!',
          t: 2.6,
        };
        sfx(g, "boss");
      }
    }
  } else if (c.ph === 6) {
    if (Math.floor(c.t / 0.09) !== Math.floor(before / 0.09) && c.t < C.gobHit + 0.5) {
      sfx(g, Math.floor(c.t / 0.09) % 2 ? "gil_shot" : "king_chain");
      g.shake = Math.max(g.shake, 0.35);
    }
    if (at(C.gobHit)) {
      if (c.win > 0) {
        const hit = Math.min(e.maxHp * C.gobDmg, Math.max(0, e.hp - e.maxHp * 0.01));
        e.hp -= hit;
        practiceLog(g, hit, true, 4);
        addFx(g, FX.RING, e.x, 0.1, e.z, 1.4, 24, 0, 9);
      } else {
        g.hp = Math.max(1, g.hp - g.maxHp * C.gobDmg);
        p.hurtT = 0.6;
        addFx(g, FX.RING, p.x, 0.1, p.z, 1.4, 24, 0, 9);
      }
      g.shake = 1.4;
      g.hitstop = Math.max(g.hitstop, 0.1);
      sfx(g, "boom");
      sfx(g, "break");
    }
    if (c.win < 0 && at(C.gobHit + C.gobFall)) {
      addFx(g, FX.QUAKE, p.x, 0, p.z, 1.2, 8, 0, 9);
      puff(g, 7, p.x, 0.5, p.z, 30, 10);
      g.shake = 1.2;
      sfx(g, "holy_boom");
    }
    if (c.t >= C.gobRes) {
      pr.clash = null;
      pr.clashCd = C.cd;
      p.y = 0;
      pr.enk.cd = 2.5;
      e.y = 0;
      if (c.win > 0) e.staggerT = 2;
      else {
        p.hurtT = 0.5;
        pr.gStagT = Math.max(pr.gStagT, 1.2);
      }
      g.banner = {
        text:
          c.win > 0
            ? "GATE OF BABYLON MENDOMINASI — ENKIDU KEHILANGAN 50% HP!"
            : "AGE OF BABYLON MENANG — GILGAMESH JATUH & KEHILANGAN 50% HP!",
        t: 2.2,
      };
    }
  } else if (c.ph === 2) {
    if (c.t > C.wait) practiceClashPress(g);
  } else if (c.ph === 3) {
    if (at(0.01)) c.score = 0;
    if (rnd() < dt * 12) g.shake = Math.max(g.shake, 0.3 + (c.t / C.charge) * 0.4);
    if (c.t >= C.charge) {
      c.ph = 4;
      c.t = 0;
      sfx(g, "holy_boom");
      sfx(g, "ea_thunder_big");
    }
  } else if (c.ph === 4) {
    g.shake = Math.max(g.shake, 0.6);
    if (c.t >= C.push) {
      c.ph = 5;
      c.t = 0;
      // pemenang = yang lebih lama unggul tarik-ulur. Yang KALAH kehilangan 60% HP, pemenang tidak.
      c.win = (c.score ?? 0) + c.bal * 0.5 >= 0 ? 1 : -1;
      g.shake = 1.2;
      sfx(g, "holy_boom");
      sfx(g, c.win > 0 ? "ea_thunder_big" : "king_chain");
    }
  } else if (c.ph === 5) {
    if (at(C.pierce)) {
      const mx = (p.x + e.x) / 2,
        mz = (p.z + e.z) / 2;
      if (c.win > 0) {
        // Ea menembus Age of Babylon → Enkidu terpental, HP bar berjalan −60%
        const hit = Math.min(e.maxHp * C.lose, Math.max(0, e.hp - e.maxHp * 0.01));
        e.hp -= hit;
        practiceLog(g, hit, true, 4);
        addFx(g, FX.RING, e.x, 0.1, e.z, 1.6, C.boomR * 0.6, 0, 9);
        addFx(g, FX.QUAKE, e.x, 0, e.z, 1.6, 10, 0, 9);
      } else {
        // ujung rantai raksasa Enkidu MENUSUK Gilgamesh di langit → terpental, HP −60%
        g.hp = Math.max(1, g.hp - g.maxHp * C.lose);
        p.hurtT = 0.6;
        addFx(g, FX.RING, p.x, 0.1, p.z, 1.6, C.boomR * 0.6, 0, 9);
        addFx(g, FX.QUAKE, mx, 0, mz, 1.6, 10, 0, 9);
      }
      g.shake = 1.8;
      g.hitstop = Math.max(g.hitstop, 0.12);
      sfx(g, "holy_boom");
      sfx(g, "boom");
      sfx(g, "break");
    }
    if (c.t >= C.boom) {
      pr.clash = null;
      pr.clashCd = C.cd;
      p.y = 0;
      pr.enk.cd = 2.5;
      e.y = 0;
      e.staggerT = c.win > 0 ? 2.5 : 0.5;
      if (c.win < 0) p.hurtT = 0.4;
      g.banner = {
        text:
          c.win > 0
            ? "EA MENANG ADU — ENKIDU KEHILANGAN 60% HP!"
            : "ENUMA ELISH ENKIDU MENANG — GILGAMESH KEHILANGAN 60% HP!",
        t: 2,
      };
    }
  }
  // tulisan banner TIDAK menutupi duel — selama adu berlangsung banner disembunyikan (petunjuk ada di tombol kecil)
  if (pr.clash && pr.clash.ph >= 1) g.banner.t = 0;
}
/** Enkidu: Kuda-kuda Aegis (Skill 5) memantulkan SEMUA pukulan → ledakan balik; Consummated Shape (6) dilindungi perisai bumi. */
function enkiduDefend(g: Game, e: Enemy, d: number, source: number, c?: number) {
  const pr = g.practice!,
    k = pr.enk;
  if (pr.mode !== "duel") return d;
  if (k.sk?.k === 5) {
    d = 0;
    if (!k.sk.hit) {
      k.sk.hit = true;
      const S = ENKIDU.s5,
        x = e.x,
        z = e.z;
      enkTele(g, e, 0, x, z, 0, S.r, 0, 0.22, e.atk * S.dmg);
      practiceVfx(g, 7, x, 0, z, { dur: 0.9, r: S.r * 1.3, s: 1 });
      practiceVfx(g, 9, x, 1.4, z, { dur: 0.4, r: 1.6 });
      g.banner = { text: "AEGIS MEMANTUL — LEDAKAN BALIK!", t: 1 };
      g.shake = Math.max(g.shake, 0.6);
      sfx(g, "holy_boom");
      k.sk.t = Math.max(k.sk.t, k.sk.dur - 0.35);
    }
    if (rnd() < 0.5)
      practiceVfx(g, 9, e.x + (rnd() - 0.5) * 1.6, 1.2 + rnd(), e.z + (rnd() - 0.5) * 1.6, {
        dur: 0.3,
        r: 0.8,
      });
    return 0;
  }
  if (source === 4 && (c ?? 1) === 1 && k.guardT > 0) {
    d *= 0.15;
    if (g.time - k.parryMsg > 2.5) {
      k.parryMsg = g.time;
      g.banner = { text: "ENKIDU MENANGKIS GATE OF BABYLON!", t: 1.2 };
    }
  }
  if (k.vulnT > 0) d *= ENKIDU.s12.vuln;
  return d;
}
function enkWarn(k: EnkiduState, text: string) {
  k.warn = text;
  k.warnT = 1.8;
}
/** pengali waktu telegraph: Sparring lebih panjang, Overdrive lebih cepat */
function enkW(g: Game) {
  const pr = g.practice;
  return (pr?.ai === "spar" ? ENKIDU.sparWarn : 1) / (pr?.enk.od ? 1.35 : 1);
}
function enkStart(g: Game, e: Enemy, k: EnkiduState, kind: number, gil: boolean) {
  const p = g.p,
    A = ENKIDU,
    od = k.od ? A.od : 1,
    W = enkW(g);
  const sk: EnkiduSkill = {
    k: kind,
    t: 0,
    n: 0,
    tx: p.x,
    tz: p.z,
    yaw: Math.atan2(p.x - e.x, p.z - e.z),
    dur: 1,
  };
  const name = A.names[kind] ?? "";
  switch (kind) {
    case 1:
      sk.dur = (A.s1.waves * A.s1.gap) / od + A.s1.warn * W + 0.8;
      sfx(g, "gil_gate");
      break;
    case 2:
      sk.dur = (A.s2.dashes * A.s2.gap) / Math.sqrt(od) + 0.8;
      sfx(g, "gil_sword");
      break;
    case 3:
      sk.dur = (A.s3.n * A.s3.gap) / od + A.s3.warn * W + 0.6;
      sfx(g, "boom");
      break;
    case 4:
      sk.dur = 1.0;
      sfx(g, "king_chain");
      break;
    case 5:
      sk.dur = A.s5.dur;
      k.guardT = A.s5.dur;
      k.guardCd = 6;
      sfx(g, "ice_hit");
      break;
    case 6:
      sk.dur = A.s6.dur;
      e.shield = e.maxShield = e.maxHp * A.s6.shield;
      e.shieldEl = 6;
      sfx(g, "boss");
      g.shake = Math.max(g.shake, 0.6);
      break;
    case 7:
      sk.dur = (A.s7.n * (gil ? 1.4 : 1) * A.s7.gap) / od + A.s7.warn * W + 0.6;
      sfx(g, "king_chain");
      break;
    case 8:
      sk.dur = 0.9;
      sfx(g, "king_chain");
      break;
    case 9:
      sk.dur = A.s9.warn * W + 1.6;
      sfx(g, "king_chain");
      break;
    case 10:
      sk.dur = A.s10.delay * W + 1.2;
      sfx(g, "king_chain");
      break;
    case 11:
      sk.dur = 0.6 + (A.s11.n * (gil ? 1.4 : 1) * A.s11.gap) / od + A.s11.warn * W + 0.6;
      sfx(g, "gil_spear");
      break;
    case 12: {
      const U = A.s12;
      sk.dur = U.leap + U.charge * Math.min(1.25, W) + U.fall + U.recover;
      sfx(g, "boss");
      g.shake = Math.max(g.shake, 0.6);
      break;
    }
  }
  enkWarn(k, `${kind}. ${name.toUpperCase()}`);
  k.sk = sk;
  e.wind = Math.min(sk.dur, 1.2);
}
function enkTele(
  g: Game,
  e: Enemy,
  shape: 0 | 1 | 2,
  x: number,
  z: number,
  yaw: number,
  r: number,
  ang: number,
  dur: number,
  dmg: number,
  c = 4,
) {
  if (g.tele.length > 70) return;
  const on = g.practice?.tele ?? false; // default TANPA tanda merah (portal tanah sendiri jadi peringatan)
  g.tele.push({
    shape,
    x,
    z,
    yaw,
    r,
    ang,
    t: 0,
    dur,
    dmg,
    c,
    v: on ? TELE_SILENT : TELE_HIDDEN,
    owner: e.id,
  });
}
/** status jurus Gilgamesh terhadap serangan Enkidu — 0 normal, 1 jurus Ea (E/R/F setelah Raungan: kena penuh),
 *  2 Raungan Ea (T) / Ultimate Ea (Q): tetap kena tetapi damage −50% (Enuma Elish Enkidu mengabaikan pengurangan ini). */
function enkCast(g: Game) {
  if (g.active !== 4 || !g.practice || g.practice.mode !== "duel") return 0;
  if (g.ea || g.gilBreak) return 2;
  if (g.gilEaSk) return 1;
  return 0;
}
/** iframe efektif untuk serangan Enkidu: kebal karena CAST diabaikan (dash/dodge asli tetap menghindar) */
export function enkIfr(g: Game) {
  const p = g.p;
  if (enkCast(g) && p.dashT <= 0) return g.practice?.hitCd ?? 0;
  return p.iframe;
}
function enkHurt(g: Game, amt: number, ult = false) {
  const p = g.p,
    c = enkCast(g),
    pr = g.practice,
    hp0 = g.hp;
  if (pr && pr.gStagT > 0) amt *= ENKIDU.auto.gBreakMul;
  if (!c || p.dashT > 0 || !pr) hurt(g, amt, false);
  else {
    if (pr.hitCd > 0) return;
    const keep = p.iframe;
    p.iframe = 0;
    hurt(g, c === 2 && !ult ? amt * ENKIDU.castMul : amt, false);
    p.iframe = Math.max(keep, p.iframe);
    pr.hitCd = 0.3;
  }
  if (pr) gilStagger(g, hp0 - g.hp, c === 2 && !ult);
}
/** BREAK Gilgamesh — damage dari Enkidu mengisi bar stagger Gilgamesh (adil dengan Enkidu). Penuh →
 *  Gilgamesh BREAK: jurus yang berjalan dibatalkan, jatuh ke tanah, tidak bisa bertindak sejenak & menerima damage lebih. */
function gilStagger(g: Game, dealt: number, armor: boolean) {
  const pr = g.practice,
    A = ENKIDU.auto,
    p = g.p;
  if (!pr || !pr.auto || g.active !== 4 || dealt <= 0 || pr.gStagT > 0 || g.hp <= 0) return;
  pr.gStag += (dealt / Math.max(1, g.maxHp * A.gStag)) * (armor ? 0.4 : 1);
  if (pr.gStag < 1 || armor) return;
  pr.gStag = 0;
  pr.gStagT = A.gBreakT;
  g.gate = null;
  g.gobWall = null;
  g.gilEaSk = null;
  if (g.gilMero) g.gilMero.dash = null;
  p.castT = 0;
  p.y = 0;
  pr.autoS.rLeft = 0;
  pr.enk.cd = Math.min(pr.enk.cd, 0.5);
  g.banner = { text: "GILGAMESH STAGGER BREAK!", t: 1.4 };
  addFx(g, FX.RING, p.x, 0.1, p.z, 0.6, 5, 0, 9);
  puff(g, 7, p.x, 1, p.z, 18, 7);
  sfx(g, "break");
}
/** hitbox garis (rantai/celah tanah): kena bila dekat segmen */
function enkLine(
  g: Game,
  e: Enemy,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  w: number,
  dmg: number,
) {
  const p = g.p;
  if (enkIfr(g) > 0 || p.y > 2.5) return false;
  if (segDist(p.x, p.z, x1, z1, x2, z2) > w) return false;
  enkHurt(g, dmg, false);
  return true;
}
/** garis telegraph tipis dari a ke b (sektor sempit) */
function enkTeleLine(
  g: Game,
  e: Enemy,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  w: number,
  dur: number,
) {
  const L = Math.hypot(x2 - x1, z2 - z1) || 1;
  enkTele(g, e, 1, x1, z1, Math.atan2(x2 - x1, z2 - z1), L, Math.atan(w / L), dur, 0);
}
/** lepaskan satu proyektil hidup Enkidu dari portal (o = posisi portal, n = arah keluar). */
function enkBolt(
  k: EnkiduState,
  kind: 0 | 1,
  o: { x: number; y: number; z: number; nx: number; ny: number; nz: number },
  opt: {
    delay?: number;
    rise: number;
    rh: number;
    sp: number;
    turn: number;
    life: number;
    dmg: number;
    r: number;
    stabs?: number;
    bind?: boolean;
    own?: boolean;
    pr?: number;
    v?: number;
  },
) {
  if (k.bolts.length >= ENKIDU.boltFade.max) return null;
  const b: EnkBolt = {
    kind,
    v: opt.v ?? 0,
    ox: o.x,
    oy: o.y,
    oz: o.z,
    nx: o.nx,
    ny: o.ny,
    nz: o.nz,
    x: o.x,
    y: o.y,
    z: o.z,
    vx: o.nx * opt.sp,
    vy: o.ny * opt.sp,
    vz: o.nz * opt.sp,
    t: -(opt.delay ?? 0),
    rise: opt.rise,
    rh: opt.rh,
    sp: opt.sp,
    turn: opt.turn,
    life: opt.life,
    dmg: opt.dmg,
    r: opt.r,
    stabs: opt.stabs ?? 1,
    pull: 0,
    bind: !!opt.bind,
    end: -1,
    own: opt.own ?? true,
    pr: opt.pr ?? 1.2,
    stuck: false,
    tr: [],
    trT: 0,
  };
  // portal sendiri TERBUKA dulu (`open` dtk), baru senjata/rantai keluar
  if (b.own) b.t -= ENKIDU.boltFade.open;
  k.bolts.push(b);
  return b;
}
/** portal udara di BELAKANG Enkidu (busur), menghadap ke pemain */
function enkBackPortal(g: Game, e: Enemy, i: number, n: number, spread = 7, h0 = 2.4, h1 = 7) {
  const p = g.p,
    fx = Math.sin(e.yaw),
    fz = Math.cos(e.yaw),
    sx = fz,
    sz = -fx;
  const u = n > 1 ? i / (n - 1) - 0.5 : 0,
    row = i % 3;
  const x = e.x - fx * (2.2 + Math.abs(u) * 1.5) + sx * u * spread * 2,
    z = e.z - fz * (2.2 + Math.abs(u) * 1.5) + sz * u * spread * 2;
  const y = h0 + (h1 - h0) * (row / 2) + Math.sin(i * 1.7) * 0.5;
  const dx = p.x - x,
    dy = p.y + 1 - y,
    dz = p.z - z,
    l = Math.hypot(dx, dy, dz) || 1;
  return { x, y, z, nx: dx / l, ny: dy / l, nz: dz / l };
}
const enkGround = (x: number, z: number) => ({ x, y: 0.05, z, nx: 0, ny: 1, nz: 0 });
/** catat titik jejak kepala rantai; bila terlalu rapat/panjang, resolusinya dikurangi (pangkal tetap menempel di portal) */
function enkTrail(b: EnkBolt, dt: number) {
  b.trT += dt;
  if (b.trT < 0.03) return;
  b.trT = 0;
  const tr = b.tr,
    n = tr.length;
  if (n >= 3 && Math.hypot(tr[n - 3]! - b.x, tr[n - 2]! - b.y, tr[n - 1]! - b.z) < 0.35) return;
  tr.push(b.x, b.y, b.z);
  if (tr.length > 66 * 3) {
    const nt: number[] = [];
    for (let i = 0; i < tr.length; i += 6) nt.push(tr[i]!, tr[i + 1]!, tr[i + 2]!);
    b.tr = nt;
  }
}
/** gerak & hitbox semua proyektil hidup Enkidu */
function enkBolts(g: Game, e: Enemy, k: EnkiduState, dt: number) {
  if (!k.bolts.length) return;
  const p = g.p,
    pr = g.practice!,
    F = ENKIDU.boltFade,
    od = k.od ? 1.25 : 1;
  for (const b of k.bolts) {
    b.t += dt;
    if (b.end >= 0) {
      b.end += dt;
      continue;
    }
    if (b.t < 0) continue;
    if (b.t < b.rise) {
      // MELESAT KELUAR portal dulu (ke atas untuk portal tanah) — belum mengejar
      const u = b.t / b.rise,
        ez = 1 - (1 - u) * (1 - u);
      b.x = b.ox + b.nx * b.rh * ez;
      b.y = b.oy + b.ny * b.rh * ez;
      b.z = b.oz + b.nz * b.rh * ez;
      b.vx = b.nx * b.sp;
      b.vy = b.ny * b.sp;
      b.vz = b.nz * b.sp;
      enkTrail(b, dt);
      continue;
    }
    if (b.pull > 0) {
      // rantai DITARIK MUNDUR menyusuri jalurnya sendiri (seperti ular menarik kepala) lalu menusuk lagi
      b.pull -= dt;
      b.trT += dt;
      if (b.trT >= 0.045 && b.tr.length >= 9) {
        b.trT = 0;
        b.z = b.tr.pop()!;
        b.y = b.tr.pop()!;
        b.x = b.tr.pop()!;
      }
      if (b.y < 0.3) b.y = 0.3;
      continue;
    }
    const tx = p.x,
      ty = p.y + 1,
      tz = p.z;
    let dx = tx - b.x,
      dy = ty - b.y,
      dz = tz - b.z;
    const dl = Math.hypot(dx, dy, dz) || 1;
    dx /= dl;
    dy /= dl;
    dz /= dl;
    const vl = Math.hypot(b.vx, b.vy, b.vz) || 1;
    let ux = b.vx / vl,
      uy = b.vy / vl,
      uz = b.vz / vl;
    const kk = Math.min(1, b.turn * dt * (b.t < b.rise + 0.15 ? 2.2 : 1));
    ux += (dx - ux) * kk;
    uy += (dy - uy) * kk;
    uz += (dz - uz) * kk;
    const ul = Math.hypot(ux, uy, uz) || 1,
      sp = b.sp * od;
    b.vx = (ux / ul) * sp;
    b.vy = (uy / ul) * sp;
    b.vz = (uz / ul) * sp;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    if (b.kind === 0 && b.y < 0.35) {
      b.y = 0.35;
      if (b.vy < 0) b.vy = 0;
    }
    enkTrail(b, dt);
    const hitP = enkIfr(g) <= 0 && Math.hypot(p.x - b.x, p.y + 1 - b.y, p.z - b.z) < b.r;
    if (hitP) {
      enkHurt(g, e.atk * b.dmg, false);
      if (b.bind && pr.bindT <= 0) {
        pr.bindT = ENKIDU.s4.bind;
        b.bind = false;
        g.banner = { text: "TERJERAT RANTAI SURGAWI!", t: 1 };
        sfx(g, "king_chain");
      }
      puff(g, 7, b.x, b.y, b.z, 6, 5);
      b.stabs--;
      if (b.kind === 0 && b.stabs > 0) {
        b.pull = 0.3;
        continue;
      }
      b.end = 0;
      continue;
    }
    if (b.kind === 1 && b.y <= 0.05 && b.t > b.rise + 0.05) {
      // menghujam tanah: senjata MENANCAP, rantai berhenti
      b.y = 0.05;
      b.stuck = b.kind === 1;
      b.end = 0;
      puff(g, 9, b.x, 0.3, b.z, 5, 4);
      continue;
    }
    if (b.t > b.life) b.end = 0;
  }
  const done = F.chainFade + F.portalFade + 0.05;
  if (k.bolts.some((b) => b.end > done)) k.bolts = k.bolts.filter((b) => b.end <= done);
}
function enkMinions(g: Game, e: Enemy, k: EnkiduState, dt: number) {
  const p = g.p,
    S4 = ENKIDU.s4,
    S8 = ENKIDU.s8,
    od = k.od ? 1.5 : 1,
    pr = g.practice!;
  // Perburuan" (pengganti serigala): rantai hidup keluar dari portal tanah lalu MENGEJAR pemain.
  // EnkWolf dipakai ulang: (sx,sz) = portal asal, (x,z) = kepala rantai, jump > 0 = sudah menjerat.
  for (const w of k.wolves) {
    w.t += dt;
    if (w.jump > 0 || w.t < 0) continue;
    const dx = p.x - w.x,
      dz = p.z - w.z,
      d = Math.hypot(dx, dz) || 1;
    const lim = S4.turn * dt * (w.t < 0.4 ? 3 : 1);
    w.yaw += Math.max(-lim, Math.min(lim, angDiff(Math.atan2(dx, dz), w.yaw)));
    const sp = S4.speed * od * (w.t < 0.35 ? 0.4 : 1);
    const q = constrainTerrain(
      g.wave,
      w.x + Math.sin(w.yaw) * sp * dt,
      w.z + Math.cos(w.yaw) * sp * dt,
    );
    w.x = q.x;
    w.z = q.z;
    // jejak kepala → badan rantai mengikuti jalur yang dilalui (meliuk halus, bukan garis kaku)
    w.tr ??= [w.sx, w.sz];
    w.trT = (w.trT ?? 0) + dt;
    if (w.trT >= 0.04) {
      w.trT = 0;
      w.tr.push(w.x, w.z);
      if (w.tr.length > 80) {
        const nt: number[] = [w.tr[0]!, w.tr[1]!];
        for (let i = 2; i < w.tr.length; i += 4) nt.push(w.tr[i]!, w.tr[i + 1]!);
        w.tr = nt;
      }
    }
    // rantai terlalu panjang → portal baru terbuka di bawah kepala (terus mengejar sejauh apapun)
    if (Math.hypot(w.x - w.sx, w.z - w.sz) > S4.range) {
      practiceVfx(g, 0, w.sx, 0, w.sz, { dur: 0.7, r: 1.3, s: 1 });
      w.sx = w.x - Math.sin(w.yaw) * 2;
      w.sz = w.z - Math.cos(w.yaw) * 2;
      w.tr = [w.sx, w.sz];
      practiceVfx(g, 0, w.sx, 0, w.sz, { dur: 1.4, r: 1.3, s: 1 });
    }
    if (d < S4.r && enkIfr(g) <= 0 && p.y < 2.5 && pr.bindT <= 0) {
      w.jump = 0.001;
      pr.bindT = S4.bind;
      enkHurt(g, e.atk * S4.dmg, false);
      const x = p.x,
        z = p.z;
      practiceVfx(g, 0, x, 0, z, { dur: S4.burstWarn + 0.9, r: S4.burstR, s: 1 });
      enkTele(g, e, 0, x, z, 0, S4.burstR, 0, S4.burstWarn, e.atk * S4.burstDmg);
      sched(g, S4.burstWarn, () => {
        practiceVfx(g, 1, x, 0, z, { dur: 0.9, r: S4.burstR, s: 0, yaw: rnd() * TAU });
        puff(g, 7, x, 0.4, z, 12, 6);
        sfx(g, "gil_spear");
      });
      g.banner = { text: "TERJERAT RANTAI SURGAWI!", t: 1 };
      sfx(g, "king_chain");
    }
  }
  if (k.wolves.length)
    k.wolves = k.wolves.filter((w) => {
      if (w.jump > 0 ? (w.jump += dt) < S4.bind : w.t < S4.life) return true;
      practiceVfx(g, 0, w.sx, 0, w.sz, { dur: 0.6, r: 1.1, s: 1 });
      return false;
    });
  for (const s of k.snakes) {
    s.t += dt;
    if (s.lunge > 0) {
      s.lunge += dt;
      continue;
    }
    const dx = p.x - s.x,
      dz = p.z - s.z;
    s.yaw += Math.max(-S8.turn * dt, Math.min(S8.turn * dt, angDiff(Math.atan2(dx, dz), s.yaw)));
    const sp = S8.speed * od;
    const q = constrainTerrain(
      g.wave,
      s.x + Math.sin(s.yaw) * sp * dt,
      s.z + Math.cos(s.yaw) * sp * dt,
    );
    s.x = q.x;
    s.z = q.z;
    if (Math.floor(s.t / 0.07) !== Math.floor((s.t - dt) / 0.07)) {
      s.trail.push(s.x, s.z);
      if (s.trail.length > 48) s.trail.splice(0, 2);
    }
    if (s.t >= S8.life) {
      // sulur berhenti merayap → AKAR BERDURI meletus dari tanah & menjerat pemain
      s.lunge = 0.001;
      const x = s.x,
        z = s.z;
      practiceVfx(g, 22, x, 0, z, { dur: 1.5, r: S8.r, s: Math.floor(rnd() * 99) });
      sched(g, S8.warn * 0.55, () => {
        const pp = g.p;
        if (enkIfr(g) <= 0 && pp.y < 2.5 && Math.hypot(pp.x - x, pp.z - z) < S8.r) {
          enkHurt(g, e.atk * S8.dmg, false);
          if (pr.bindT <= 0) {
            pr.bindT = ENKIDU.s4.bind * 0.8;
            g.banner = { text: "TERJERAT AKAR BUMI!", t: 1 };
          }
        }
        puff(g, 9, x, 0.4, z, 10, 5);
      });
    }
  }
  if (k.snakes.length) k.snakes = k.snakes.filter((s) => s.lunge < 0.6);
  enkBolts(g, e, k, dt);
}
function enkiduAI(g: Game, e: Enemy, d: number, dt: number, sm: number) {
  const pr = g.practice;
  if (!pr) return;
  const k = pr.enk,
    p = g.p,
    A = ENKIDU;
  const face = (rate: number) => {
    e.yaw += angDiff(Math.atan2(p.x - e.x, p.z - e.z), e.yaw) * (1 - Math.exp(-rate * dt));
  };
  if (pr.mode === "dummy") {
    face(3);
    e.y = 0;
    k.sk = null;
    k.form = 0;
    return;
  }
  if (pr.clash) return; // adu kekuatan: posisi & arah diatur updateClash
  const gil = g.active === 4;
  const rage = 1 + (e.phase - 1) * 0.15;
  const cdMul = ((gil ? A.cdGil : 1) / rage / (k.od ? 1.5 : 1)) * (A.aiCd[pr.ai] ?? 1);
  k.warnT = max0(k.warnT - dt);
  k.guardT = max0(k.guardT - dt);
  k.guardCd = max0(k.guardCd - dt);
  k.vulnT = max0(k.vulnT - dt);
  k.bladeT = max0(k.bladeT - dt);
  if (e.phase >= 3) k.ult -= dt * (gil ? A.s12.cd / A.s12.cdGil : 1);
  if (k.sk) {
    enkRun(g, e, k, k.sk, dt, gil);
    return;
  }
  if (e.y > 0) e.y = Math.max(0, e.y - dt * 12);
  k.form = Math.max(0, k.form - dt * 2);
  if (pr.ai === "passive") {
    face(3);
    return;
  }
  // Skill 6 — Consummated Shape: tepat di 50% total HP (tengah bar ke-2)
  if (!k.odUsed && e.maxLives >= 2 && e.lives === e.maxLives - 1 && e.hp <= e.maxHp * 0.5) {
    k.odUsed = true;
    enkStart(g, e, k, 6, gil);
    return;
  }
  // Lawan Gilgamesh: begitu Gate of Babylon terbuka, Enkidu sering memasang Aegis
  if (gil && g.gate && k.guardCd <= 0 && rnd() < dt * 1.6) {
    enkStart(g, e, k, 5, gil);
    return;
  }
  face(8);
  const spd = e.speed * sm * (gil ? A.speedGil : 1) * rage * (k.od ? 1.25 : 1);
  const dx = p.x - e.x,
    dz = p.z - e.z,
    l = d || 1;
  let mx = 0,
    mz = 0;
  if (d > 9) {
    mx = dx / l;
    mz = dz / l;
  } else if (d < 3.2) {
    mx = (-dx / l) * 0.6;
    mz = (-dz / l) * 0.6;
  } else {
    if (rnd() < dt * 0.4) k.strafe = -k.strafe;
    mx = (dz / l) * k.strafe * 0.7 + (dx / l) * 0.15;
    mz = (-dx / l) * k.strafe * 0.7 + (dz / l) * 0.15;
  }
  if (mx || mz) {
    const q = constrainTerrain(g.wave, e.x + mx * spd * dt, e.z + mz * spd * dt);
    e.x = q.x;
    e.z = q.z;
    e.anim += dt * sm;
  }
  k.cd -= dt;
  if (k.cd > 0 || e.spawnT > 0) return;
  let pick: number;
  const gBreak = (pr.gStagT ?? 0) > 0;
  if (e.phase >= 3 && k.ult <= 0) {
    pick = 12;
    k.ult = A.s12.cd;
  } else if (
    // Gilgamesh di udara (Gate/Enuma Elish) atau sedang BREAK → Enkidu boleh melepas Enuma Elish lebih awal
    // (kebetulan bersamaan dengan ulti Gilgamesh — bukan fase aduan): rantai raksasa menusuk KE ATAS
    e.phase >= 3 &&
    k.ult < A.s12.cd * 0.55 &&
    ((gil && p.y > 3 && rnd() < 0.45) || (gBreak && rnd() < 0.6))
  ) {
    pick = 12;
    k.ult = A.s12.cd;
  } else {
    const pool = (A.pools[Math.min(2, e.phase - 1)] ?? A.pools[0]!).filter(
      (x) =>
        x !== k.last &&
        !(x === 4 && k.bolts.some((b) => b.bind && b.end < 0)) &&
        !(x === 5 && (k.guardCd > 0 || d > 9)),
    );
    if (d < 5 && rnd() < 0.35 && k.last !== 2) pick = 2;
    // Gilgamesh terbang (GOB/Tembok Babylon/Enuma Elish) = saat yang tepat untuk Age of Babylon dari bawah
    else if (gil && p.y > 3 && k.last !== 1 && rnd() < 0.55) pick = 1;
    else {
      // hindari mengulang 2 jurus terakhir agar pola Enkidu lebih bervariasi
      const pool2 = pool.filter((x) => x !== k.last2);
      const P = pool2.length ? pool2 : pool;
      pick = P[Math.floor(rnd() * P.length)] ?? 1;
    }
  }
  k.last2 = k.last;
  k.last = pick;
  enkStart(g, e, k, pick, gil);
  // Overdrive: jurus disambung mulus (jeda sangat pendek)
  k.cd = (pick === 12 ? 2.4 : 1.3 + rnd() * 1.8) * cdMul * (k.od ? 0.55 : 1) * (gBreak ? 0.5 : 1);
}
function enkRun(g: Game, e: Enemy, k: EnkiduState, sk: EnkiduSkill, dt: number, gil: boolean) {
  const p = g.p,
    A = ENKIDU,
    t0 = sk.t,
    od = k.od ? A.od : 1,
    W = enkW(g);
  sk.t += dt;
  const at = (tt: number) => t0 < tt && sk.t >= tt;
  const yawTo = (x: number, z: number) => Math.atan2(p.x - x, p.z - z);
  const alive = () => g.practice?.enk.sk === sk;
  if (sk.k !== 12 && sk.k !== 6 && sk.k !== 2)
    e.yaw += angDiff(yawTo(e.x, e.z), e.yaw) * (1 - Math.exp(-6 * dt));
  if (sk.k === 1) {
    // portal emas-giok terbuka DI TANAH mengelilingi pemain + portal udara berjajar di BELAKANG Enkidu.
    // Tiap gelombang, SETIAP portal melepas SATU senjata / rantai (bergiliran, tidak bertumpuk) yang melesat KE ATAS / keluar
    // portal dulu, baru berbelok mengejar pemain — tetap mengenai pemain yang terbang (Gilgamesh di udara).
    const S = A.s1,
      N = gil ? S.portalsGil : S.portals,
      NB = gil ? S.backGil : S.back,
      wt = S.warn * W;
    if (at(0.01)) {
      const pts: NonNullable<EnkiduSkill["pts"]> = [];
      for (let i = 0; i < N; i++) {
        const a = (i / N) * TAU + rnd() * 0.12,
          rr = S.ring * (0.75 + (i % 3) * 0.17);
        const q = constrainTerrain(g.wave, p.x + Math.cos(a) * rr, p.z + Math.sin(a) * rr);
        pts.push(enkGround(q.x, q.z));
      }
      for (let i = 0; i < NB; i++) pts.push(enkBackPortal(g, e, i, NB, 6.5, 2.6, 7.5));
      sk.pts = pts;
      const life = wt + (S.waves * S.gap) / od + S.life + ENKIDU.boltFade.chainFade + 0.3;
      pts.forEach((q, i) => {
        if (q.ny > 0.9) practiceVfx(g, 0, q.x, 0, q.z, { dur: life, r: 1.45, s: i % 2 });
        else
          practiceVfx(g, 20, q.x, q.y, q.z, {
            x2: q.nx,
            y2: q.ny,
            z2: q.nz,
            dur: life,
            r: 1.35,
            s: i,
          });
      });
    }
    for (let wv = 0; wv < S.waves; wv++)
      if (at(wt + (wv * S.gap) / od) && sk.pts) {
        sk.pts.forEach((q, i) => {
          const chain = (i + wv) % 3 === 0,
            air = q.ny < 0.9;
          enkBolt(k, chain ? 0 : 1, q, {
            delay: (i % 10) * 0.035,
            rise: air ? 0.18 : S.rise,
            rh: air ? 1.4 : S.rh * (0.8 + (i % 4) * 0.12),
            sp: S.speed * (chain ? 0.85 : 1),
            turn: chain ? S.turn * 1.3 : S.turn,
            life: S.life,
            dmg: S.dmg,
            r: S.r,
            own: false,
            v: i + wv * 3,
          });
        });
        sfx(g, wv % 2 ? "gil_spear" : "king_chain");
        sfx(g, "gil_shot");
      }
  } else if (sk.k === 2) {
    // PEDANG KEMBAR TANAH LIAT: 3 dash kilat menyilang arena, meninggalkan celah bumi yang meletus
    const S = A.s2,
      gap = S.gap / Math.sqrt(od);
    for (let i = 0; i < S.dashes; i++) {
      const ts = 0.05 + i * gap;
      if (at(ts)) {
        const ang = Math.atan2(p.x - e.x, p.z - e.z) + (i === 1 ? 0.25 : i === 2 ? -0.25 : 0);
        const x1 = e.x,
          z1 = e.z,
          q = constrainTerrain(g.wave, e.x + Math.sin(ang) * S.len, e.z + Math.cos(ang) * S.len);
        sk.tx = q.x;
        sk.tz = q.z;
        sk.yaw = ang;
        sk.n = i;
        enkTeleLine(g, e, x1, z1, q.x, q.z, S.w, gap * 0.55);
        sched(g, gap * 0.55, () => {
          if (!alive()) return;
          e.x = q.x;
          e.z = q.z;
          e.yaw = ang;
          practiceVfx(g, 4, (x1 + q.x) / 2, 1.2, (z1 + q.z) / 2, {
            dur: 0.35,
            r: S.len * 0.55,
            yaw: ang,
            s: i % 2,
          });
          practiceVfx(g, 15, x1, 0, z1, { x2: q.x, z2: q.z, dur: 1.3, r: S.fissW, s: i });
          enkLine(g, e, x1, z1, q.x, q.z, S.w, e.atk * S.dmg);
          puff(g, 9, q.x, 0.5, q.z, 16, 7);
          sfx(g, "gil_sword");
          const fw = S.fissWarn * W;
          enkTeleLine(g, e, x1, z1, q.x, q.z, S.fissW, fw);
          sched(g, fw, () => {
            enkLine(g, e, x1, z1, q.x, q.z, S.fissW, e.atk * S.fissDmg);
            for (let j = 0; j < 4; j++) {
              const f = (j + 0.5) / 4;
              practiceVfx(g, 7, x1 + (q.x - x1) * f, 0, z1 + (q.z - z1) * f, {
                dur: 0.7,
                r: 2.4,
                s: 1,
              });
              practiceVfx(g, 9, x1 + (q.x - x1) * f, 0.8, z1 + (q.z - z1) * f, { dur: 0.4, r: 1 });
            }
            sfx(g, "boom");
          });
        });
      }
    }
  } else if (sk.k === 3) {
    // portal tanah mengikuti jalur pemain; tiap portal melepas SATU senjata harta yang
    // melesat ke atas lalu menghujam ke pemain (seperti Gate of Babylon, satu per satu — tidak bertumpuk).
    const S = A.s3,
      gap = S.gap / od;
    for (let i = 0; i < S.n; i++)
      if (at(0.05 + i * gap)) {
        const lead = 1.2 + (i % 3) * 0.6,
          side = (i % 2 ? 1 : -1) * (2 + (i % 4));
        const q = constrainTerrain(
          g.wave,
          p.x + Math.sin(p.yaw) * lead * 2 + Math.cos(p.yaw) * side,
          p.z + Math.cos(p.yaw) * lead * 2 - Math.sin(p.yaw) * side,
        );
        enkBolt(k, 1, enkGround(q.x, q.z), {
          delay: S.warn * W * 0.5,
          rise: S.rise,
          rh: S.rh,
          sp: S.speed,
          turn: S.turn,
          life: S.life,
          dmg: S.dmg,
          r: S.hitR,
          pr: 1.15,
          v: i,
        });
        if (i % 3 === 0) sfx(g, "gil_spear");
      }
  } else if (sk.k === 4) {
    // PERBURUAN": portal tanah & portal udara di belakang Enkidu; rantai bermata tombak melesat keluar,
    // lalu MENGEJAR & MENUSUK pemain berulang kali. Tusukan pertama menjerat. Dash untuk lolos.
    if (at(0.3)) {
      const S = A.s4,
        n = gil ? S.nGil : S.n;
      for (let i = 0; i < n; i++) {
        const air = i % 2 === 1;
        const o = air
          ? enkBackPortal(g, e, i, n, 5, 3, 7)
          : (() => {
              const a = (i / n) * TAU + rnd() * 0.4,
                rr = 3 + rnd() * 3,
                q = constrainTerrain(g.wave, e.x + Math.cos(a) * rr, e.z + Math.sin(a) * rr);
              return enkGround(q.x, q.z);
            })();
        enkBolt(k, 0, o, {
          delay: i * 0.12,
          rise: S.rise,
          rh: air ? S.rhAir : S.rh,
          sp: S.speed,
          turn: S.turn,
          life: S.life,
          dmg: S.dmg,
          r: S.r + 0.3,
          stabs: S.stabs,
          bind: true,
          pr: 1.3,
        });
      }
      sfx(g, "king_chain");
    }
  } else if (sk.k === 5) {
    // KUDA-KUDA AEGIS: perisai heksagon berputar; pukulan → ledakan balik (enkiduDefend)
    if (at(0.01)) practiceVfx(g, 11, e.x, 0, e.z, { dur: sk.dur, r: 2.6 });
  } else if (sk.k === 6) {
    // CONSUMMATED SHAPE: berlutut menyentuh bumi, regenerasi di balik perisai emas. Perisai pecah → stun 4 dtk.
    const S = A.s6;
    if (at(0.01)) {
      practiceVfx(g, 12, e.x, 0, e.z, { dur: sk.dur, r: 3.2 });
      g.banner = { text: "CONSUMMATED SHAPE — PECAHKAN PERISAI BUMI!", t: 2 };
    }
    e.hp = Math.min(e.maxHp, e.hp + e.maxHp * S.regen * dt);
    if (e.shield <= 0 && sk.t > 0.2) {
      k.sk = null;
      e.wind = 0;
      e.shield = e.maxShield = 0;
      e.staggerT = S.stun;
      k.od = true;
      g.tele = g.tele.filter((t) => t.owner !== e.id);
      g.banner = {
        text: "PERISAI PECAH — ENKIDU TERSUNGKUR 4 DETIK! (OVERDRIVE AKTIF SETELAHNYA)",
        t: 2.4,
      };
      practiceVfx(g, 7, e.x, 0, e.z, { dur: 1.2, r: 10, s: 0 });
      sfx(g, "break");
      return;
    }
    if (sk.t >= sk.dur) {
      e.shield = e.maxShield = 0;
      k.od = true;
      g.banner = { text: "FASE 2 OVERDRIVE — PORTAL & RANTAI ×2!", t: 2 };
      practiceVfx(g, 7, e.x, 0, e.z, { dur: 1.4, r: 16, s: 0 });
      sfx(g, "boss");
    }
  } else if (sk.k === 7) {
    // busur portal udara di BELAKANG Enkidu; rantai bermata tombak menerjang keluar satu per satu,
    // MENGEJAR & menusuk ke pemain bertubi-tubi (tanpa garis serangan).
    const S = A.s7,
      N = Math.round(S.n * (gil ? 1.4 : 1)),
      gap = S.gap / od;
    for (let i = 0; i < N; i++)
      if (at(0.1 + i * gap)) {
        const o =
          i % 4 === 3
            ? (() => {
                const off = (((i * 7) % 9) - 4) * 0.9,
                  q = constrainTerrain(
                    g.wave,
                    e.x + Math.sin(e.yaw) * 2 + Math.cos(e.yaw) * off,
                    e.z + Math.cos(e.yaw) * 2 - Math.sin(e.yaw) * off,
                  );
                return enkGround(q.x, q.z);
              })()
            : enkBackPortal(g, e, (i * 5) % 11, 11, 7, 2.2, 7.5);
        enkBolt(k, 0, o, {
          rise: S.rise,
          rh: o.ny > 0.9 ? 4 : S.rh,
          sp: S.speed,
          turn: S.turn,
          life: S.life,
          dmg: S.dmg,
          r: S.r,
          pr: 1.05,
        });
        if (i % 3 === 0) sfx(g, "king_chain");
      }
  } else if (sk.k === 8) {
    // sulur akar merayap di tanah mengikuti pemain, lalu meletus jadi akar berduri
    if (at(0.3)) {
      const n = A.s8.n + (gil ? 4 : 0);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          x = e.x + Math.cos(a) * 3,
          z = e.z + Math.sin(a) * 3;
        practiceVfx(g, 22, x, 0, z, { dur: 0.9, r: 1.1, s: i });
        k.snakes.push({
          ox: x,
          oz: z,
          x,
          z,
          yaw: Math.atan2(Math.cos(a), Math.sin(a)) * 0 + Math.atan2(x - e.x, z - e.z),
          t: -i * 0.02,
          trail: [x, z],
          lunge: 0,
        });
      }
    }
  } else if (sk.k === 9) {
    // tunas kecil tumbuh menandai jalur, lalu dinding AKAR BERDURI meletus melintang arena (celah aman bertanda bunga)
    const S = A.s9,
      wt = S.warn * W;
    if (at(0.05)) {
      const cx = p.x,
        cz = p.z,
        base = rnd() * PI,
        n = S.lines + (gil ? 4 : 0);
      const safeA = rnd() * TAU,
        sx = cx + Math.cos(safeA) * 3,
        sz = cz + Math.sin(safeA) * 3;
      for (let i = 0; i < n; i++) {
        const fam = i % 2,
          ang = base + fam * (PI / 2) + (fam ? 0.18 : -0.18),
          idx = Math.floor(i / 2) - Math.floor(n / 4);
        const nx = Math.cos(ang),
          nz = -Math.sin(ang),
          dx = Math.sin(ang),
          dz = Math.cos(ang);
        const ox = cx + nx * idx * S.gapW,
          oz = cz + nz * idx * S.gapW;
        // celah aman: garis yang lewat titik aman digeser
        const dSafe = Math.abs((sx - ox) * nx + (sz - oz) * nz);
        const shift = dSafe < S.w * 1.6 ? S.gapW * 0.5 : 0;
        const x1 = ox + nx * shift - (dx * S.span) / 2,
          z1 = oz + nz * shift - (dz * S.span) / 2,
          x2 = x1 + dx * S.span,
          z2 = z1 + dz * S.span;
        practiceVfx(g, 17, x1, 0, z1, { x2, y2: 0, z2, dur: wt + 1.4, r: wt, s: i });
        enkTeleLine(g, e, x1, z1, x2, z2, S.w, wt);
        sched(g, wt, () => {
          enkLine(g, e, x1, z1, x2, z2, S.w, e.atk * S.dmg);
        });
      }
      practiceVfx(g, 8, sx, 0, sz, { dur: wt + 0.6, r: 0.9, s: 3 });
    }
    if (at(0.05 + wt)) {
      sfx(g, "holy_boom");
      g.shake = Math.max(g.shake, 0.5);
    }
  } else if (sk.k === 10) {
    // sulur tanaman tumbuh melingkari pemain membentuk kubah → akar berduri menghujam ke tengah
    const S = A.s10,
      dl = S.delay * W;
    if (at(0.05)) {
      sk.tx = p.x;
      sk.tz = p.z;
      practiceVfx(g, 13, sk.tx, 0, sk.tz, { dur: dl + 0.8, r: S.r, s: 1 });
      enkTele(g, e, 0, sk.tx, sk.tz, 0, S.r * 0.92, 0, dl, e.atk * S.dmg);
      g.banner = { text: "SANGKAR SULUR — DASH KELUAR!", t: 1.1 };
    }
    if (at(0.05 + dl)) {
      for (let i = 0; i < S.spokes; i++) {
        const a = (i / S.spokes) * TAU,
          y = 0.1;
        practiceVfx(g, 16, sk.tx + Math.cos(a) * S.r, y, sk.tz + Math.sin(a) * S.r, {
          x2: sk.tx,
          y2: 1 + (i % 4) * 0.5,
          z2: sk.tz,
          dur: 0.5,
          r: 1,
          s: i,
        });
      }
      practiceVfx(g, 7, sk.tx, 0, sk.tz, { dur: 0.8, r: S.r, s: 1 });
      puff(g, 9, sk.tx, 1, sk.tz, 30, 8);
      g.shake = Math.max(g.shake, 0.7);
      sfx(g, "holy_boom");
    }
  } else if (sk.k === 11) {
    // portal tanah terbuka di sekitar pemain; rantai MELESAT KE ATAS dulu, baru menukik mengejar pemain
    const S = A.s11,
      N = Math.round(S.n * (gil ? 1.4 : 1)),
      gap = S.gap / od;
    if (at(0.05)) {
      practiceVfx(g, 0, e.x, 0, e.z, { dur: sk.dur, r: 2.6, s: 1 });
      sfx(g, "king_chain");
    }
    for (let i = 0; i < N; i++)
      if (at(0.4 + i * gap)) {
        const r = 3 + rnd() * S.spread,
          a = rnd() * TAU;
        const q = constrainTerrain(g.wave, p.x + Math.cos(a) * r, p.z + Math.sin(a) * r);
        enkBolt(k, 0, enkGround(q.x, q.z), {
          rise: S.rise,
          rh: S.rh + rnd() * 2,
          sp: S.speed,
          turn: S.turn,
          life: S.life,
          dmg: S.dmg,
          r: S.hitR,
          pr: S.r * 0.6,
        });
        if (i % 3 === 0) sfx(g, "gil_spear");
      }
  } else if (sk.k === 12) {
    // Enkidu larut menjadi SATU RANTAI EMAS RAKSASA yang MENYAMBUNG dari portal asal —
    // kepala naik melengkung (tinggi dinerf agar lengkungnya terlihat dari jauh), lalu menukik MULUS (kurva Bezier yang
    // tangennya kontinu) mengejar pemain sejauh apapun. Bila pemain TERBANG (Gilgamesh di udara), rantai MENUSUK KE ATAS.
    // Ukuran rantai sama dari pangkal sampai ujung. Setelah menghantam, rantai memudar dari UJUNG ke pangkal, lalu portal menutup.
    const U = A.s12,
      L1 = U.leap,
      C = L1 + U.charge * Math.min(1.25, W);
    sk.ce = C;
    // isyarat suara & getaran tiap tahap transformasi rantai
    const PH = U.ph,
      tAt = (f: number) => L1 + (C - L1) * f;
    if (at(tAt(PH.conv * 0.2))) sfx(g, "enk_weave");
    // ROMBAK: rantai kecil bertemu di titik menyatu → bunyi rajut & getar kecil, lalu JEDA sebelum badan raksasa tumbuh
    if (at(tAt(PH.conv))) {
      sfx(g, "enk_weave");
      g.shake = Math.max(g.shake, 0.3);
    }
    if (at(tAt(PH.body))) {
      sfx(g, "enk_forge");
      g.shake = Math.max(g.shake, 0.55);
    }
    if (at(tAt(PH.energy))) sfx(g, "enk_tip");
    if (at(0.01)) {
      sk.ox = e.x;
      sk.oz = e.z;
      sk.tr = [e.x, 0, e.z];
      sk.dx = 0;
      sk.dy = 1;
      sk.dz = 0;
      sk.hitT = -1;
      const tot = sk.dur + U.fallMax - U.fall + U.hold + U.fade + U.portalFade;
      for (let i = 0; i < U.portals; i++) {
        const a = (i / U.portals) * TAU * 2,
          r = 4 + (i % 6) * 3;
        // portal kecil TETAP terbuka sampai rantai raksasa habis memudar (rantai kecil terus mengalir)
        practiceVfx(g, 18, e.x + Math.cos(a) * r, 0, e.z + Math.sin(a) * r, {
          dur: tot - 0.15,
          r: 1.6 + (i % 3) * 0.4,
          s: i,
        });
      }
      // portal RAKSASA asal rantai — tetap terbuka sampai rantai habis memudar
      practiceVfx(g, 0, e.x, 0, e.z, { dur: tot, r: 8, s: 1 });
      g.banner = { text: "ENUMA ELISH — ENKIDU MENJADI RANTAI SURGAWI!", t: 2.2 };
    }
    const ox = sk.ox ?? e.x,
      oz = sk.oz ?? e.z,
      tr = sk.tr ?? (sk.tr = [ox, 0, oz]);
    const air = p.y > 3,
      tyP = air ? p.y + 1 : 0;
    const fl = sk.fl ?? U.fall,
      T2 = C + fl,
      H = U.height;
    // ROMBAK TOTAL ENUMA ELISH (Enkidu) — jalur analitik baru (lihat enkiduUltPath.ts):
    //  kolom lurus vertikal dari portal → diam di puncak (rantai kecil menyatu di bawah, badan raksasa terbentuk, ujung tombak
    //  terbentuk) → kurva Bezier yang tangennya masih KE ATAS di puncak, melengkung halus ke bawah lalu menghantam pemain.
    //  Seluruh jalur berada di SATU bidang vertikal (portal → pemain) dan kepala selalu tepat di ujung jalur, jadi
    //  tidak ada lagi belok kanan-kiri, patahan kait, atau ujung bengkok. Kamera tidak lagi diguncang acak selama tukikan.
    if ((sk.hitT ?? -1) < 0) {
      if (!sk.c0) {
        // arah bidang serangan mengikuti pemain dengan HALUS selama naik & mengisi, lalu DIKUNCI saat tukikan dimulai
        const ddx = p.x - ox,
          ddz = p.z - oz,
          want = Math.hypot(ddx, ddz) > 0.5 ? Math.atan2(ddx, ddz) : e.yaw;
        sk.aA = sk.aA === undefined ? want : sk.aA + angDiff(want, sk.aA) * (1 - Math.exp(-6 * dt));
        sk.ax = Math.sin(sk.aA);
        sk.az = Math.cos(sk.aA);
      }
      let hs = H;
      if (sk.t < L1) {
        // naik LURUS VERTIKAL dari portal — pelan → cepat → melambat (tanpa sentakan)
        const u = sk.t / L1;
        hs = H * u * u * (3 - 2 * u);
        k.form = Math.min(0.3, u * 0.3);
      } else if (sk.t < C) {
        // puncak: kepala DIAM tegak ke atas selama rantai kecil menyatu, badan raksasa & ujung tombak terbentuk
        hs = H;
        const qf = Math.min(1, Math.max(0, (sk.t - L1) / ((C - L1) * PH.body)));
        k.form = 0.3 + 0.7 * qf * qf * (3 - 2 * qf);
      } else {
        if (!sk.c0 || sk.c0.length < 12 || !sk.lut) {
          const Tx = p.x,
            Ty = air ? tyP : 0,
            Tz = p.z;
          const cv = enkUltCurve(ox, oz, H, Tx, Ty, Tz, air, Math.sin(e.yaw), Math.cos(e.yaw));
          sk.c0 = cv.c;
          sk.lut = enkUltLut(cv.c);
          sk.ax = cv.ax;
          sk.az = cv.az;
          sk.aA = Math.atan2(cv.ax, cv.az);
          const bl = enkUltLen(0, sk.lut);
          const f2 = Math.max(U.fall, Math.min(U.fallMax, bl / 34));
          sk.fl = f2;
          sk.dur += f2 - U.fall + U.hold + U.fade;
          sk.air = air;
          sk.tx = Tx;
          sk.tz = Tz;
          sk.ty = Ty;
          g.banner = {
            text: air
              ? "RANTAI SURGAWI MENUSUK KE LANGIT!"
              : "METEOR RANTAI MENGEJAR — DASH DI DETIK TERAKHIR!",
            t: 1.4,
          };
          sfx(g, "king_chain");
          sk.dv = sk.t;
        }
        const u0 = Math.min(1, Math.max(0, (sk.t - C) / (sk.fl ?? U.fall)));
        // ujung jalur (P2 & P3 digeser bersama → bentuk lengkung tetap) terus mengejar posisi pemain
        // selama tukikan sampai fraksi `lockAt`; setelah itu dikunci (pemain masih bisa dash di detik terakhir).
        if (sk.c0 && sk.c0.length >= 12 && u0 < U.lockAt && !sk.air) {
          const c = sk.c0,
            ddx = p.x - c[9]!,
            ddz = p.z - c[11]!,
            dl = Math.hypot(ddx, ddz),
            mv = Math.min(dl, U.track * dt);
          if (dl > 0.02) {
            const kx = (ddx / dl) * mv,
              kz = (ddz / dl) * mv;
            c[6] = c[6]! + kx;
            c[8] = c[8]! + kz;
            c[9] = c[9]! + kx;
            c[11] = c[11]! + kz;
            sk.lut = enkUltLut(c);
            sk.tx = c[9]!;
            sk.tz = c[11]!;
            const hx = c[9]! - ox,
              hz = c[11]! - oz,
              hl = Math.hypot(hx, hz);
            if (hl > 0.5) {
              sk.ax = hx / hl;
              sk.az = hz / hl;
              sk.aA = Math.atan2(sk.ax, sk.az);
            }
          }
        }
        // mulai dari diam di puncak lalu makin cepat menghantam (kecepatan kontinu, tanpa sentakan)
        const ease = u0 * u0 * (0.45 + 0.55 * u0);
        hs = H + enkUltLen(0, sk.lut) * ease;
        k.form = 1;
      }
      sk.hs = hs;
      const P = [0, 0, 0],
        D = [0, 1, 0];
      enkUltAt(ox, oz, H, sk.c0, sk.lut, hs, P, D);
      sk.dx = D[0]!;
      sk.dy = D[1]!;
      sk.dz = D[2]!;
      e.x = P[0]!;
      e.y = Math.max(0, P[1]!);
      e.z = P[2]!;
      // jejak ringkas (pangkal → kepala) — badan rantai digambar enkiduFx langsung dari jalur analitik
      tr.length = 0;
      tr.push(ox, 0, oz, e.x, e.y, e.z);
    }
    if (sk.c0 && (sk.hitT ?? -1) < 0 && sk.t >= T2) {
      sk.hitT = sk.t;
      const x = e.x,
        z = e.z;
      if (sk.air) {
        // tusukan ke udara: kena bila kepala rantai menembus tubuh pemain (abaikan reduksi −50% jurus Ea)
        const dd = Math.hypot(p.x - e.x, p.y + 1 - e.y, p.z - e.z);
        if (enkIfr(g) <= 0 && dd < U.airR) enkHurt(g, e.atk * U.dmg, true);
        practiceVfx(g, 25, e.x, Math.max(0, e.y - 1), e.z, { dur: 1.2, r: U.r * 0.8, s: 0 });
        addFx(g, FX.RING, e.x, e.y, e.z, 0.8, U.r * 1.6, 0, 9);
        puff(g, 9, e.x, e.y, e.z, 40, 12);
        g.shake = 1.1;
        sfx(g, "holy_boom");
      } else {
        e.y = 0;
        const dd = Math.hypot(p.x - x, p.z - z);
        if (enkIfr(g) <= 0 && p.y < 3) {
          if (dd < U.r) enkHurt(g, e.atk * U.dmg, true);
          else if (dd < U.ring) enkHurt(g, e.atk * U.ringDmg, true);
        }
        practiceVfx(g, 7, x, 0, z, { dur: 1.6, r: U.ring, s: 0 });
        practiceVfx(g, 0, x, 0, z, { dur: U.recover + 0.8, r: U.r, s: 1 });
        for (let i = 0; i < 4; i++)
          practiceVfx(g, 21, x, 0, z, { dur: 1.1 + i * 0.35, r: U.ring * (1 + i * 0.5), s: i });
        practiceVfx(g, 25, x, 0, z, { dur: 1.8, r: U.r * 1.1, s: 0 });
        const CR = U.r * 0.85;
        practiceVfx(g, 26, x, 0, z, { dur: U.recover + 3, r: CR, s: rnd() * TAU });
        const NC = 11;
        for (let i = 0; i < NC; i++) {
          const a = (i / NC) * TAU + (rnd() - 0.5) * 0.4,
            r0 = CR * 0.7,
            L = U.ring * (0.25 + rnd() * 0.3);
          practiceVfx(g, 24, x + Math.cos(a) * r0, 0, z + Math.sin(a) * r0, {
            x2: x + Math.cos(a) * (r0 + L),
            z2: z + Math.sin(a) * (r0 + L),
            dur: U.recover + 2.5,
            r: 0.6 + rnd() * 0.5,
            s: i,
          });
        }
        addFx(g, FX.RING, x, 0.1, z, 1, U.ring, 0, 9);
        addFx(g, FX.QUAKE, x, 0, z, 1, 6, 0, 9);
        puff(g, 7, x, 0.5, z, 60, 14);
        puff(g, 9, x, 0.8, z, 40, 12);
        g.shake = 1.4;
        sfx(g, "holy_boom");
      }
    }
    // rantai pengiring menempel di jalur rantai raksasa sejak awal (visual di enkiduFx).
    // Setelah rantai raksasa menghantam, ujung tiap rantai berulang kali menghujam titik acak di sekitar titik hantam
    // (rumus sama persis dengan visual: enkEscImpact / enkEscOff) sampai rantai raksasa mulai memudar.
    if ((sk.hitT ?? -1) >= 0 && !sk.air && sk.c0 && sk.lut) {
      const ES = U.esc,
        NE = U.escorts,
        af1 = sk.t - sk.hitT!,
        af0 = af1 - dt,
        win = U.hold + U.fade * 0.55;
      enkUltAt(
        sk.ox ?? e.x,
        sk.oz ?? e.z,
        U.height,
        sk.c0,
        sk.lut,
        enkUltLen(U.height, sk.lut),
        _escP,
        _escD,
      );
      for (let i = 0; i < NE; i++) {
        const n = enkEscImpact(i, NE, af0, af1, ES, win);
        if (n < 0) continue;
        enkEscOff(i, n, ES.spread, _escO);
        const x = _escP[0]! + _escO[0]!,
          z = _escP[2]! + _escO[1]!;
        if (enkIfr(g) <= 0 && p.y < 3 && Math.hypot(p.x - x, p.z - z) < ES.r)
          enkHurt(g, e.atk * ES.dmg, false);
        addFx(g, FX.RING, x, 0.1, z, 0.45, ES.r * 1.6, 0, 9);
        puff(g, 9, x, 0.4, z, 10, 6);
        g.shake = Math.max(g.shake, 0.25);
      }
    }
    const hitT = sk.hitT ?? -1;
    if (hitT >= 0) {
      const af = sk.t - hitT;
      if (sk.air) {
        // rantai tetap di udara (ujung di atas) sambil memudar dari ujung → Enkidu muncul kembali di portal asal
        if (af >= U.hold + U.fade) {
          e.x = ox;
          e.z = oz;
          e.y = 0;
          k.form = Math.max(0, 1 - (af - U.hold - U.fade) / 0.4);
        } else k.form = 1;
      } else {
        e.y = 0;
        // rantai MENANCAP dulu (hold), lalu Enkidu terbentuk kembali sambil rantai memudar dari ujung
        k.form = Math.max(0, 1 - Math.max(0, af - U.hold) / 0.6);
        const ti = Math.floor(af / U.plantTick),
          tp = Math.floor((af - dt) / U.plantTick);
        if (af > dt && ti !== tp && Math.hypot(p.x - e.x, p.z - e.z) < U.plantR && enkIfr(g) <= 0)
          enkHurt(g, e.atk * U.plantDmg, false);
      }
      if (af - dt < 0.3 && af >= 0.3) k.vulnT = U.recover;
    }
  }
  if (k.sk === sk && sk.t >= sk.dur) {
    k.sk = null;
    e.wind = 0;
    if (sk.k === 12) {
      k.form = 0;
      e.y = 0;
      if (sk.air && sk.ox !== undefined) {
        e.x = sk.ox;
        e.z = sk.oz ?? e.z;
      }
    }
  }
}
// HERO BARU: BERSERKER HERACLES (Physical) — Mad Enhancement, God Hand, Nameless Axe-Sword.
// Damage Physical (angka HITAM, warna 12): tanpa aura & tanpa reaksi elemen. Semua efek visual dibaca heracleFx.
const HERC_HIT: HitOpt = { c: 12, source: HERC_HERO, reaction: false };
const HERC_CAP = {
  slashes: 28,
  blood: 36,
  splats: 46,
  cracks: 14,
  waves: 16,
  scars: 40,
  knocks: 24,
};
/** true selama Heracles menerjang / counter / Nine Lives / bangkit (tidak bisa jalan, dash, ganti hero). */
export function hercBusy(g: Game) {
  const X = g.herc;
  return (
    g.active === HERC_HERO &&
    (!!X.charge || !!X.nine || X.reviveT > 0 || (!!X.guard && X.guard.ct >= 0))
  );
}
/** zona elemen serangan saat ini (resistansi God Hand) */
/** jumlah nyawa God Hand yang sudah hilang (0 … 11) */
export function hercLost(g: Game) {
  return Math.max(0, HERC.god.lives - g.herc.lives);
}
function hercZone(g: Game) {
  return g.practice || g.king ? 4 : mobZone(g.wave);
}
function hercTakenMul(g: Game) {
  const X = g.herc;
  // REVISI v66: Heracles lebih rapuh dari hero biasa (×HERC.god.taken)
  return HERC.god.taken * (1 - (X.res[hercZone(g)] ?? 0)) * (X.rageT > 0 ? 1 - HERC.t.armor : 1);
}
function hercPush<T>(arr: T[], v: T, cap: number) {
  arr.push(v);
  if (arr.length > cap) arr.shift();
}
function hercSlash(g: Game, d: number, y: number, k: number, r: number, tilt: number) {
  const p = g.p;
  hercPush(
    g.herc.slashes,
    {
      x: p.x + Math.sin(p.yaw) * d,
      y: p.y + y,
      z: p.z + Math.cos(p.yaw) * d,
      yaw: p.yaw,
      t: 0,
      k,
      r,
      tilt,
    },
    HERC_CAP.slashes,
  );
}
function hercBlood(g: Game, x: number, y: number, z: number, yaw: number, n: number) {
  const X = g.herc;
  hercPush(X.blood, { x, y, z, t: 0, n, yaw, seed: g.nextId++ }, HERC_CAP.blood);
  if (rnd() < 0.75)
    hercPush(
      X.splats,
      {
        x: x + Math.sin(yaw) * (0.6 + rnd()),
        z: z + Math.cos(yaw) * (0.6 + rnd()),
        t: 0,
        r: 0.9 + n * 0.35 + rnd() * 0.6,
        rot: rnd() * TAU,
        seed: g.nextId++,
      },
      HERC_CAP.splats,
    );
}
function hercCrack(g: Game, x: number, z: number, r: number, k: number) {
  const X = g.herc;
  hercPush(X.cracks, { x, z, t: 0, r, yaw: rnd() * TAU }, HERC_CAP.cracks);
  hercPush(X.waves, { x, z, t: 0, r, k }, HERC_CAP.waves);
}
/** bekas tebasan memanjang di tanah mulai (x,z) ke arah yaw */
function hercScar(g: Game, x: number, z: number, yaw: number, len: number, w = 0.55) {
  hercPush(g.herc.scars, { x, z, yaw, len, w, t: 0 }, HERC_CAP.scars);
}
/** dorong mundur musuh (boss juga) sejauh `dist` meter selama ±0,32 dtk — gerak halus, bukan teleport */
function hercKnock(g: Game, e: Enemy, a: number, dist: number) {
  const X = g.herc,
    T = 0.32,
    v = (dist * 2) / T; // kecepatan awal → meluruh linier ke 0 (jarak total = v·T/2)
  const old = X.knocks.find((k) => k.id === e.id);
  if (old) {
    old.vx = Math.sin(a) * v;
    old.vz = Math.cos(a) * v;
    old.t = T;
  } else
    hercPush(
      X.knocks,
      { id: e.id, vx: Math.sin(a) * v, vz: Math.cos(a) * v, t: T },
      HERC_CAP.knocks,
    );
}
/** Tebasan Heracles: kerucut/lingkaran dari (ox,oz). Mob terpental & tersentak, semua yang kena berdarah. */
function hercStrike(
  g: Game,
  ox: number,
  oz: number,
  yaw: number,
  range: number,
  half: number,
  base: number,
  o: { knock?: number; stun?: number; big?: number; crit?: boolean } = {},
) {
  let n = 0;
  for (const e of g.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    const d = Math.sqrt(d2(ox, oz, e.x, e.z));
    if (d > range + e.r) continue;
    if (half < Math.PI && d > 1.2 && Math.abs(angDiff(Math.atan2(e.x - ox, e.z - oz), yaw)) > half)
      continue;
    damage(g, e, base, o.crit ? { ...HERC_HIT, crit: true } : HERC_HIT);
    n++;
    const a = d > 0.05 ? Math.atan2(e.x - ox, e.z - oz) : yaw;
    if (n <= 6) hercBlood(g, e.x, e.y + e.r * 1.1, e.z, a, o.big ?? 1);
    e.hitT = Math.max(e.hitT, 0.2);
    if (e.kind !== 2 && !e.dead) {
      const kb = o.knock ?? 0;
      if (kb > 0) {
        const q = constrainTerrain(g.wave, e.x + Math.sin(a) * kb, e.z + Math.cos(a) * kb);
        e.x = q.x;
        e.z = q.z;
      }
      if (o.stun) {
        // dihantam ke tanah: tertahan di tempat & melambat
        e.rootT = Math.max(e.rootT ?? 0, o.stun);
        e.rootX = e.x;
        e.rootZ = e.z;
        e.slowT = Math.max(e.slowT, o.stun + 1);
      }
    }
  }
  // LIFE STEAL — makin banyak nyawa hilang makin deras (nyawa tinggal 1 = paling deras)
  if (n > 0 && g.active === HERC_HERO && g.phase === "playing" && g.hp > 0) {
    const G = HERC.god,
      lost = hercLost(g),
      ls = G.lsBase + lost * G.lsPer + (g.herc.lives <= 1 ? G.lastLs : 0);
    g.hp = Math.min(g.maxHp, g.hp + g.maxHp * ls * Math.min(3, 1 + (n - 1) * 0.25));
  }
  return n;
}
/** Serang biasa: 4 tebasan berat (Rampage: 6 tebasan liar cepat). Damage jatuh saat bilah benar-benar mengayun. */
/** pengali kekuatan Heracles — lemah di awal, menguat BERTAHAP tiap nyawa God Hand yang hilang */
function hercPow(g: Game) {
  return HERC.god.base + hercLost(g) * HERC.god.atkPer;
}
function hercAttack(g: Game, s: number) {
  const p = g.p,
    X = g.herc,
    rage = X.rageT > 0;
  lockTarget(g, 9);
  if (rage) {
    const R = HERC.rage,
      i = s % 6,
      fin = i === 5,
      // buff kecepatan serang Rampage — durasi & saat kena dipercepat bersama (animasi tetap sinkron)
      spd = 1 + HERC.t.spd;
    const dur = (R.dur[i as 0] ?? 0.28) / spd;
    sched(g, (R.hitAt[i as 0] ?? 0.08) / spd, () => {
      if (g.active !== HERC_HERO) return;
      const tilt = [0.7, -0.7, 0.15, -0.15, 1.2, 1.57][i] ?? 0;
      hercSlash(g, 1.8, 1.5, fin ? 2 : 1, R.range, tilt);
      const n = hercStrike(
        g,
        p.x,
        p.z,
        p.yaw,
        R.range,
        fin ? Math.PI : R.half,
        R.dmg[i as 0] ?? 110,
        { knock: fin ? 2.2 : 0.7, big: fin ? 3 : 1 },
      );
      if (fin) {
        const fx = p.x + Math.sin(p.yaw) * 2.6,
          fz = p.z + Math.cos(p.yaw) * 2.6;
        hercCrack(g, fx, fz, 4.5, 1);
        g.shake = Math.max(g.shake, 0.7);
        sfx(g, "herc_slam");
      } else g.shake = Math.max(g.shake, 0.3);
      if (n > 0) {
        g.hitstop = Math.max(g.hitstop, fin ? 0.06 : 0.025);
        sfx(g, "herc_flesh");
      }
      sfx(g, "herc_swing");
    });
    p.x += Math.sin(p.yaw) * 0.45;
    p.z += Math.cos(p.yaw) * 0.45;
    return dur;
  }
  const A = HERC.atk,
    NA = A.dmg.length,
    i = (s % NA) as 0 | 1 | 2 | 3 | 4,
    fin = i === NA - 1;
  // Heracles MELOMPAT maju selama melayang (gerak bertahap, bukan teleport) lalu mendarat menebas
  if (fin) {
    const N = 10;
    for (let j = 1; j <= N; j++)
      sched(g, (A.hitAt[i] * 0.95 * j) / N, () => {
        if (g.active !== HERC_HERO) return;
        const q = constrainTerrain(
          g.wave,
          p.x + Math.sin(p.yaw) * (A.jumpFwd / N),
          p.z + Math.cos(p.yaw) * (A.jumpFwd / N),
        );
        p.x = q.x;
        p.z = q.z;
      });
    sfx(g, "herc_war");
  }
  sched(g, A.hitAt[i], () => {
    if (g.active !== HERC_HERO) return;
    // 0 diagonal turun · 1 balik naik · 2 sapuan kanan · 3 sapuan balik kiri · 4 LOMPAT + tebasan dua tangan dari atas
    hercSlash(
      g,
      1.8,
      fin ? 1.9 : 1.5,
      fin ? 2 : 1,
      A.range[i],
      [0.75, -0.6, 0.08, -0.08, 1.57][i] ?? 0,
    );
    const n = hercStrike(g, p.x, p.z, p.yaw, A.range[i], A.half[i], A.dmg[i], {
      knock: A.knock[i],
      big: fin ? 3 : 1.5,
    });
    if (fin) {
      const fx = p.x + Math.sin(p.yaw) * 3,
        fz = p.z + Math.cos(p.yaw) * 3;
      hercStrike(g, fx, fz, p.yaw, A.slamR, Math.PI, A.dmg[i] * 0.5, { knock: 1.5, big: 2 });
      hercCrack(g, fx, fz, A.slamR, 1);
      g.shake = Math.max(g.shake, 0.85);
      g.hitstop = Math.max(g.hitstop, 0.07);
      sfx(g, "herc_slam");
    } else g.shake = Math.max(g.shake, 0.38);
    if (n > 0) {
      g.hitstop = Math.max(g.hitstop, 0.04);
      sfx(g, "herc_flesh");
    }
    sfx(g, "herc_swing");
  });
  if (!fin) {
    p.x += Math.sin(p.yaw) * 0.6;
    p.z += Math.cos(p.yaw) * 0.6;
  }
  return A.dur[i];
}
/** E Titan Ram: raungan singkat → MELUNCUR JAUH dengan bahu kiri di depan (mendobrak) → benturan dahsyat.
 *  Musuh kecil di jalur terpental ke samping; menabrak musuh besar/boss = berhenti & langsung benturan di sana. */
function hercCharge(g: Game) {
  const p = g.p,
    X = g.herc,
    E = HERC.e;
  const t = lockTarget(g, E.dist + 4);
  if (t) p.yaw = Math.atan2(t.x - p.x, t.z - p.z);
  const q = constrainTerrain(
    g.wave,
    p.x + Math.sin(p.yaw) * E.dist,
    p.z + Math.cos(p.yaw) * E.dist,
  );
  X.charge = { t: 0, sx: p.x, sz: p.z, tx: q.x, tz: q.z, hit: [], imp: -1, ix: q.x, iz: q.z };
  X.roarT = E.roar;
  p.atkT = 0;
  p.castT = 0;
  g.shake = Math.max(g.shake, 0.45);
  sfx(g, "herc_war");
}
/** R Eye of the Mind: kuda-kuda 1,5 dtk. */
function hercGuard(g: Game, h: Game["heroes"][number]) {
  h.rCd = HEROES[HERC_HERO]?.rCd ?? 8;
  g.herc.guard = { t: 0, ct: -1, struck: false };
  g.p.atkT = 0;
  sfx(g, "herc_guard");
}
/** Tangkisan R (dipanggil dari hurt/kingHurt). true = damage dibatalkan. */
function hercCatch(g: Game) {
  const G = g.herc.guard;
  if (g.active !== HERC_HERO || !G) return false;
  if (G.ct >= 0) return true; // sedang counter: tetap kebal
  if (G.t > HERC.r.dur) return false;
  G.ct = 0;
  g.herc.roarT = 0.35;
  const p = g.p;
  p.iframe = Math.max(p.iframe, HERC.r.iframe + HERC.r.swing);
  lockTarget(g, HERC.r.range + 6);
  g.shake = Math.max(g.shake, 0.5);
  g.hitstop = Math.max(g.hitstop, 0.06);
  sfx(g, "herc_counter");
  sfx(g, "herc_roar");
  return true;
}
/** T Frenzied Rampage. */
function hercRage(g: Game, h: Game["heroes"][number]) {
  h.tCd = HEROES[HERC_HERO]?.tCd ?? 15;
  const X = g.herc;
  X.rageT = HERC.t.dur;
  X.roarT = 0.5;
  g.p.atkStep = 0;
  g.shake = Math.max(g.shake, 0.6);
  hercPush(X.waves, { x: g.p.x, z: g.p.z, t: 0, r: 6, k: 0 }, HERC_CAP.waves);
  hercPush(X.waves, { x: g.p.x, z: g.p.z, t: 0, r: 9, k: 6 }, HERC_CAP.waves);
  sfx(g, "herc_rage");
  heroVoice(g, "e");
}
/** Q Nine Lives. */
function hercNine(g: Game) {
  const p = g.p,
    X = g.herc;
  const t = lockTarget(g, 16);
  const tx = t ? t.x : p.x + Math.sin(p.yaw) * 4,
    tz = t ? t.z : p.z + Math.cos(p.yaw) * 4;
  X.nine = { t: 0, n: 0, fin: false, tx, tz };
  X.roarT = HERC.q.stance;
  p.atkT = 0;
  p.iframe = Math.max(p.iframe, 0.6);
  g.banner = { text: "NINE LIVES — SHOOTING THE HUNDRED HEADS", t: 1.6 };
  sfx(g, "herc_nine");
  heroVoice(g, "q");
}
function hercUpdate(g: Game, dt: number) {
  const X = g.herc,
    p = g.p,
    on = g.active === HERC_HERO;
  for (const a of X.slashes) a.t += dt;
  for (const a of X.blood) a.t += dt;
  for (const a of X.splats) a.t += dt;
  for (const a of X.cracks) a.t += dt;
  for (const a of X.waves) a.t += dt;
  for (const a of X.streaks) a.t += dt;
  for (const a of X.scars) a.t += dt;
  if (X.scars.length && X.scars[0]!.t > 6) X.scars = X.scars.filter((a) => a.t < 6);
  // dorongan mundur halus (Titan Ram dsb.) — berlaku juga untuk world boss
  if (X.knocks.length) {
    for (const k of X.knocks) {
      if (k.t <= 0) continue;
      const en = g.enemies.find((e) => e.id === k.id);
      const T = 0.32,
        f = Math.max(0, k.t / T);
      k.t -= dt;
      if (!en || en.dead) continue;
      const q = constrainTerrain(g.wave, en.x + k.vx * f * dt, en.z + k.vz * f * dt);
      en.x = q.x;
      en.z = q.z;
    }
    X.knocks = X.knocks.filter((k) => k.t > 0);
  }
  if (X.streaks.length && X.streaks[0]!.t > 0.5) X.streaks = X.streaks.filter((a) => a.t < 0.5);
  if (X.slashes.length && X.slashes[0]!.t > 0.6) X.slashes = X.slashes.filter((a) => a.t < 0.6);
  if (X.blood.length && X.blood[0]!.t > 1.4) X.blood = X.blood.filter((a) => a.t < 1.4);
  if (X.splats.length && X.splats[0]!.t > 7) X.splats = X.splats.filter((a) => a.t < 7);
  if (X.cracks.length && X.cracks[0]!.t > 5) X.cracks = X.cracks.filter((a) => a.t < 5);
  if (X.waves.length && X.waves[0]!.t > 1.6) X.waves = X.waves.filter((a) => a.t < 1.6);
  X.rageT = max0(X.rageT - dt);
  X.roarT = max0(X.roarT - dt);
  X.reviveT = max0(X.reviveT - dt);
  if (!on) {
    X.charge = null;
    X.nine = null;
    X.guard = null;
    X.rageT = 0;
    return;
  }
  // E: Titan Ram
  const C = X.charge;
  if (C) {
    const E = HERC.e;
    C.t += dt;
    const t1 = E.roar,
      t2 = t1 + E.dash;
    const impact = (x: number, z: number) => {
      C.imp = C.t;
      C.ix = x;
      C.iz = z;
      const fx = x + Math.sin(p.yaw) * 1.8,
        fz = z + Math.cos(p.yaw) * 1.8;
      hercStrike(g, fx, fz, p.yaw, E.ramR, Math.PI, E.ramDmg, { knock: 0, stun: 0.8, big: 3 });
      // benturan MEMUKUL MUNDUR semua musuh di area — termasuk WORLD BOSS (lebih pendek, tetap terdorong)
      for (const en of g.enemies) {
        if (en.dead || en.spawnT > 0) continue;
        const dd = Math.sqrt(d2(fx, fz, en.x, en.z));
        if (dd > E.ramR + en.r + 1) continue;
        const big = en.kind === 2 || en.r > 1.6;
        // arah: campuran arah terjang & arah menjauh dari titik benturan (dirata-rata lewat vektor)
        const ax =
            Math.sin(p.yaw) +
            (dd > 0.3 ? (en.x - x) / Math.max(0.3, Math.hypot(en.x - x, en.z - z)) : 0),
          az =
            Math.cos(p.yaw) +
            (dd > 0.3 ? (en.z - z) / Math.max(0.3, Math.hypot(en.x - x, en.z - z)) : 0);
        hercKnock(
          g,
          en,
          Math.atan2(ax, az),
          (big ? E.bossKb : E.ramKb) * (1 - 0.35 * Math.min(1, dd / (E.ramR + en.r + 1))),
        );
        en.hitT = Math.max(en.hitT, 0.35);
      }
      hercCrack(g, fx, fz, E.ramR, 1);
      // alur bekas terjangan: dua parit panjang di tanah dari titik awal sampai benturan
      {
        const L = Math.hypot(x - C.sx, z - C.sz),
          cx = Math.cos(p.yaw),
          sx = -Math.sin(p.yaw);
        if (L > 2)
          for (const sd of [-0.7, 0.7]) hercScar(g, C.sx + cx * sd, C.sz + sx * sd, p.yaw, L, 0.45);
        for (let k = 0; k < 5; k++)
          hercScar(g, fx, fz, p.yaw + (k - 2) * 0.42, E.ramR * (0.7 + rnd() * 0.5), 0.5);
      }
      hercPush(X.waves, { x: fx, z: fz, t: 0, r: E.ramR + 2, k: 4 }, HERC_CAP.waves);
      g.shake = Math.max(g.shake, 1.05);
      g.hitstop = Math.max(g.hitstop, 0.1);
      sfx(g, "herc_ram");
    };
    if (C.t < t1) {
      if (rnd() < dt * 20) puff(g, 12, p.x, 0.3, p.z, 2, 3);
    } else if (C.imp < 0) {
      // meluncur: cepat di awal lalu sedikit melambat (berat tubuh), lurus ke depan
      const u = Math.min(1, (C.t - t1) / E.dash),
        e = 1 - (1 - u) * (1 - u) * (1 - u) * 0.85 - 0.15 * (1 - u) * (1 - u);
      const nx = C.sx + (C.tx - C.sx) * Math.min(1, Math.max(0, e)),
        nz = C.sz + (C.tz - C.sz) * Math.min(1, Math.max(0, e));
      p.x = nx;
      p.z = nz;
      p.iframe = Math.max(p.iframe, 0.12);
      if (rnd() < dt * 50)
        puff(g, 12, p.x - Math.sin(p.yaw) * 1.2, 0.3, p.z - Math.cos(p.yaw) * 1.2, 3, 4);
      if (rnd() < dt * 30)
        hercPush(X.waves, { x: p.x, z: p.z, t: 0, r: 1.4, k: 5 }, HERC_CAP.waves);
      let wall: { x: number; z: number } | null = null;
      for (const en of g.enemies) {
        if (en.dead || en.spawnT > 0 || C.hit.includes(en.id)) continue;
        if (d2(p.x, p.z, en.x, en.z) > (E.w + en.r) ** 2) continue;
        C.hit.push(en.id);
        damage(g, en, E.dashDmg, HERC_HIT);
        hercBlood(g, en.x, en.y + en.r, en.z, p.yaw, 2);
        if (en.kind === 2 || en.r > 1.6) {
          wall = { x: p.x, z: p.z };
          hercKnock(g, en, p.yaw, 1.5);
          continue;
        }
        const side = angDiff(Math.atan2(en.x - p.x, en.z - p.z), p.yaw) > 0 ? 1 : -1,
          a = p.yaw + side * 0.75;
        const q = constrainTerrain(
          g.wave,
          en.x + Math.sin(a) * E.knock,
          en.z + Math.cos(a) * E.knock,
        );
        en.x = q.x;
        en.z = q.z;
        en.hitT = Math.max(en.hitT, 0.3);
        g.shake = Math.max(g.shake, 0.4);
        sfx(g, "herc_flesh");
      }
      if (wall) impact(wall.x, wall.z);
      else if (u >= 1) impact(p.x, p.z);
    }
    if (C.imp >= 0 && C.t >= C.imp + E.rec) X.charge = null;
  }
  // R: kuda-kuda & COUNTER BERSERKER: tangkis → tebasan naik merobek → putaran 360° → lompat hantam tanah
  const G = X.guard;
  if (G) {
    const R = HERC.r;
    G.t += dt;
    if (G.ct >= 0) {
      const c0 = G.ct;
      G.ct += dt;
      const c1 = G.ct;
      const tgt = lockTarget(g, R.range + 6);
      if (tgt && c1 < R.hits[2]) p.yaw = Math.atan2(tgt.x - p.x, tgt.z - p.z);
      // menerjang maju mendekati sasaran selama rangkaian (tidak menembus musuh)
      if (c1 > R.hits[0] - 0.06 && c1 < R.hits[2]) {
        const want = tgt ? Math.max(0, Math.sqrt(d2(p.x, p.z, tgt.x, tgt.z)) - tgt.r - 1.6) : 0;
        const step = Math.min(want, (R.lunge / (R.hits[2] - R.hits[0])) * dt);
        if (step > 0) {
          const q = constrainTerrain(
            g.wave,
            p.x + Math.sin(p.yaw) * step,
            p.z + Math.cos(p.yaw) * step,
          );
          p.x = q.x;
          p.z = q.z;
        }
      }
      // lompatan sebelum hantaman terakhir
      const L0 = R.hits[1] + 0.06,
        L1 = R.hits[2];
      p.y = c1 > L0 && c1 < L1 ? Math.sin(((c1 - L0) / (L1 - L0)) * Math.PI * 0.85) * R.leap : 0;
      p.iframe = Math.max(p.iframe, 0.15);
      const fx = p.x + Math.sin(p.yaw) * 2.6,
        fz = p.z + Math.cos(p.yaw) * 2.6;
      for (let i = 0; i < 3; i++) {
        const at = R.hits[i]!;
        if (c0 >= at || c1 < at) continue;
        if (i === 0) {
          // 1 · tebasan NAIK merobek dari bawah (darah menyembur ke atas)
          hercSlash(g, 1.9, 1.8, 2, R.range, -1.2);
          hercStrike(g, p.x, p.z, p.yaw, R.range, 1.0, R.dmgs[0], { knock: 0.8, big: 3 });
          hercScar(
            g,
            p.x + Math.sin(p.yaw) * 1.2,
            p.z + Math.cos(p.yaw) * 1.2,
            p.yaw,
            R.range,
            0.4,
          );
          g.shake = Math.max(g.shake, 0.6);
          g.hitstop = Math.max(g.hitstop, 0.05);
          sfx(g, "herc_swing");
          sfx(g, "herc_flesh");
        } else if (i === 1) {
          // 2 · PUTARAN 360° mendatar — menyapu semua di sekeliling
          hercSlash(g, 0.4, 1.4, 1, R.range, 0.05);
          hercSlash(g, 0.4, 1.5, 1, R.range * 0.9, Math.PI - 0.05);
          hercStrike(g, p.x, p.z, p.yaw, R.range, Math.PI, R.dmgs[1], { knock: 1.4, big: 2 });
          hercPush(X.waves, { x: p.x, z: p.z, t: 0, r: R.range * 0.8, k: 0 }, HERC_CAP.waves);
          g.shake = Math.max(g.shake, 0.55);
          g.hitstop = Math.max(g.hitstop, 0.04);
          sfx(g, "herc_swing");
        } else {
          // 3 · LOMPAT & HANTAM TANAH vertikal dua tangan — kritikal, menghentak, tanah terbelah
          G.struck = true;
          p.y = 0;
          hercSlash(g, 2, 2.6, 2, R.range, 1.57);
          hercStrike(g, p.x, p.z, p.yaw, R.range, R.half, R.dmgs[2], {
            knock: 0.4,
            stun: R.stun,
            big: 5,
            crit: true,
          });
          hercStrike(g, fx, fz, p.yaw, 5, Math.PI, R.dmgs[2] * 0.35, { knock: 2, big: 2 });
          hercCrack(g, fx, fz, 5.5, 1);
          hercPush(X.waves, { x: fx, z: fz, t: 0, r: 7, k: 4 }, HERC_CAP.waves);
          for (let k = 0; k < 4; k++)
            hercScar(g, fx, fz, p.yaw + (k - 1.5) * 0.35, 6 + rnd() * 3, 0.55);
          g.shake = Math.max(g.shake, 1.25);
          g.hitstop = Math.max(g.hitstop, 0.1);
          sfx(g, "herc_slam");
          sfx(g, "herc_roar");
        }
      }
      if (G.ct >= R.swing) {
        X.guard = null;
        p.y = 0;
      }
    } else if (G.t > R.dur) {
      X.guard = null;
    }
  }
  // Q: Nine Lives
  const N = X.nine;
  if (N) {
    const Q = HERC.q;
    N.t += dt;
    p.iframe = Math.max(p.iframe, 0.15);
    const dx = N.tx - p.x,
      dz = N.tz - p.z,
      dl = Math.hypot(dx, dz);
    if (dl > 0.1) p.yaw = Math.atan2(dx, dz);
    // mendekat ke target selama kuda-kuda
    if (N.t < Q.stance && dl > 3) {
      const k = 1 - Math.exp(-9 * dt);
      const q = constrainTerrain(g.wave, p.x + dx * k * (1 - 3 / dl), p.z + dz * k * (1 - 3 / dl));
      p.x = q.x;
      p.z = q.z;
    }
    const T2 = Q.stance + Q.n * Q.gap,
      T3 = T2 + Q.raise;
    while (N.n < Q.n && N.t >= Q.stance + N.n * Q.gap) {
      const i = N.n++;
      // sembilan serangan dewa yang nyaris BERSAMAAN — Heracles melesat ke sisi berbeda
      // mengelilingi sasaran (pola bintang) dan menebas dari arah itu; jejaknya tertinggal sebagai kilat merah.
      const a0 = Math.atan2(p.x - N.tx, p.z - N.tz),
        a = a0 + PI + (i % 2 ? 1 : -1) * (0.55 + (i % 4) * 0.32) + i * 0.4,
        q = constrainTerrain(g.wave, N.tx + Math.sin(a) * Q.ring, N.tz + Math.cos(a) * Q.ring);
      hercPush(X.streaks, { x1: p.x, z1: p.z, x2: q.x, z2: q.z, y: 1.5, t: 0 }, 12);
      p.x = q.x;
      p.z = q.z;
      p.yaw = Math.atan2(N.tx - p.x, N.tz - p.z);
      const tilt = [0.8, -0.8, 0.05, 1.25, -1.25, 0.45, -0.45, 1.0, -0.15][i] ?? 0;
      hercSlash(g, 1.9, 1.6 + (i % 3) * 0.25, 3, Q.range, tilt);
      hercStrike(g, N.tx, N.tz, p.yaw, Q.range * 0.55 + 1.5, Math.PI, Q.dmg, { big: 2 });
      // tiap tebasan meninggalkan BEKAS GORES panjang di tanah, tembus ke BELAKANG musuh (arah tebasan)
      {
        const jit = (rnd() - 0.5) * 0.5,
          sy = p.yaw + jit,
          off = (rnd() - 0.5) * 1.6;
        hercScar(
          g,
          N.tx - Math.sin(sy) * 0.8 + Math.cos(sy) * off,
          N.tz - Math.cos(sy) * 0.8 - Math.sin(sy) * off,
          sy,
          6 + rnd() * 4,
          0.5 + rnd() * 0.2,
        );
      }
      g.shake = Math.max(g.shake, 0.45);
      g.hitstop = Math.max(g.hitstop, 0.02);
      sfx(g, "herc_swing");
      if (i % 2 === 0) sfx(g, "herc_flesh");
      if (i % 3 === 0) sfx(g, "herc_blink");
    }
    // pamungkas: melompat sedikit, senjata diangkat tinggi lalu dihujamkan vertikal
    const up =
      N.t > T2 && N.t < T3 + Q.slam
        ? Math.sin(Math.min(1, (N.t - T2) / (Q.raise + Q.slam)) * Math.PI * 0.92) * Q.leap
        : 0;
    p.y = up;
    if (!N.fin && N.t >= T3 + Q.slam) {
      N.fin = true;
      p.y = 0;
      hercSlash(g, 2.2, 2.8, 2, Q.finR, 1.57);
      hercStrike(g, N.tx, N.tz, p.yaw, Q.finR, Math.PI, Q.finDmg, {
        knock: 3,
        stun: 1.5,
        big: 5,
        crit: true,
      });
      hercStrike(g, N.tx, N.tz, p.yaw, Q.waveR, Math.PI, Q.waveDmg, { knock: 2 });
      hercPush(
        X.cracks,
        { x: N.tx, z: N.tz, t: 0, r: Q.finR + 2, yaw: rnd() * TAU },
        HERC_CAP.cracks,
      );
      // pamungkas: kipas bekas tebasan raksasa membelah tanah di belakang musuh
      for (let k = 0; k < 5; k++)
        hercScar(g, N.tx, N.tz, p.yaw + (k - 2) * 0.3, Q.finR + 3 + rnd() * 3, 0.8);
      hercPush(X.waves, { x: N.tx, z: N.tz, t: 0, r: Q.waveR, k: 2 }, HERC_CAP.waves);
      g.shake = Math.max(g.shake, 1.4);
      g.hitstop = Math.max(g.hitstop, 0.12);
      sfx(g, "herc_slam");
      sfx(g, "herc_nine_fin");
    }
    if (N.t >= T3 + Q.slam + Q.after) {
      X.nine = null;
      p.y = 0;
    }
  }
  if (X.rageT > 0 && rnd() < dt * 6) puff(g, 12, p.x, p.y + 1.6, p.z, 1, 2);
}
/** REVISI v66 — MODE MENGAMUK (nyawa God Hand tinggal 1): dash diganti TELEPORT. Heracles lenyap dalam ledakan asap
 *  hitam-merah dan muncul `HERC.god.blink` m di depan (arena: dibatasi tepi medan · Uruk: berhenti sebelum tembok/bangunan). */
function hercDashBlink(g: Game) {
  const X = g.herc,
    p = g.p;
  if (g.active !== HERC_HERO || X.lives > 1 || X.reviveT > 0 || g.practice?.auto) return false;
  const ox = p.x,
    oz = p.z,
    yaw = Math.atan2(p.dx, p.dz),
    fx = Math.sin(yaw),
    fz = Math.cos(yaw),
    L = HERC.god.blink;
  let x = ox,
    z = oz;
  if (!g.explore) {
    const q = constrainTerrain(g.wave, ox + fx * L, oz + fz * L);
    x = q.x;
    z = q.z;
  } else {
    const n = Math.ceil(L / 0.5);
    for (let i = 1; i <= n; i++) {
      const nx = ox + (fx * L * i) / n,
        nz = oz + (fz * L * i) / n,
        fl = exploreFloor(nx, nz);
      if (fl >= 1e3 || fl - (g.exploreY ?? 0) > 0.9) break;
      x = nx;
      z = nz;
    }
  }
  p.x = x;
  p.z = z;
  p.dashT = 0;
  hercPush(X.streaks, { x1: ox, z1: oz, x2: x, z2: z, y: 1.6, t: 0 }, 12);
  puff(g, 12, ox, p.y + 1.4, oz, 1, 4);
  puff(g, 12, x, p.y + 1.4, z, 1, 4);
  hercCrack(g, x, z, 2.2, 0.6);
  g.shake = Math.max(g.shake, 0.25);
  sfx(g, "herc_blink");
  return true;
}
/** PASIF God Hand: dipanggil saat tim baru saja kalah. Heracles aktif & nyawa masih ada → bangkit. */
function hercGodHand(g: Game) {
  const X = g.herc,
    G = HERC.god;
  // God Hand HANYA milik Heracles — aktif hanya bila Heracles sendiri yang sedang maju saat damage fatal masuk.
  // Hero lain yang tumbang TIDAK ikut dibangkitkan.
  if (
    g.hp > 0 ||
    g.active !== HERC_HERO ||
    g.heroLocked[HERC_HERO] ||
    X.lives <= 1 ||
    g.practice?.auto
  )
    return;
  X.lives--;
  // resistansi untuk jenis serangan yang BARU SAJA membunuh (dicatat di hurt/kingHurt)
  const z = X.lastZ >= 0 ? X.lastZ : hercZone(g);
  X.res[z] = Math.min(G.resMax, (X.res[z] ?? 0) + G.res);
  g.phase = "playing";
  g.hp = g.maxHp * G.hp;
  const i = g.sfx.lastIndexOf("over");
  if (i >= 0) g.sfx.splice(i, 1);
  const p = g.p;
  p.y = 0;
  p.iframe = Math.max(p.iframe, G.iframe);
  p.hurtT = 0;
  p.atkT = 0;
  X.charge = null;
  X.nine = null;
  X.guard = null;
  X.reviveT = G.revive;
  X.reviveN++;
  X.roarT = 0.9;
  hercPush(X.waves, { x: p.x, z: p.z, t: 0, r: 9, k: 3 }, HERC_CAP.waves);
  hercPush(X.cracks, { x: p.x, z: p.z, t: 0, r: 6, yaw: rnd() * TAU }, HERC_CAP.cracks);
  g.shake = Math.max(g.shake, 1.2);
  g.banner = {
    // REVISI v66: nyawa terakhir → umumkan MODE MENGAMUK (dash = teleport)
    text:
      X.lives <= 1
        ? "MAD ENHANCEMENT — MENGAMUK! · DASH → TELEPORT"
        : `GOD HAND — BANGKIT (sisa ${X.lives - 1}/${G.lives - 1}) · RESIST ${ZONE_NAME_SHORT[z] ?? ""} +${Math.round((X.res[z] ?? 0) * 100)}%`,
    t: 2.4,
  };
  sfx(g, "herc_revive");
  sfx(g, "herc_roar");
}
/** Jenis serangan musuh per region (musuh tidak punya elemen serangan sendiri → elemen = region/boss penyerang). */
export const ZONE_NAME_SHORT = [
  "ES",
  "API LAVA",
  "TIONGKOK",
  "PERSIA",
  "EMAS URUK",
  "NUSANTARA",
  "JEPANG",
];