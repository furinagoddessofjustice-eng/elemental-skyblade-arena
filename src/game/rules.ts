// Game constants and pure rules (no three.js / React dependencies).

export const BASE_HP = 1000;
export const ARENA_R = 18;
export const SPAWN_R = 17;
export const SWITCH_CD = 1;
export const MOVE_SPEED = 7.5;
export const DASH = { speed: 27, dur: 0.22, cd: 0.9, iframe: 0.38 };
export const ANA_LANCE_LIFESTEAL = 0.08;
export const BOSS_EVERY = 5;
export const WORLD_BOSS_EVERY = 25;
export const FINAL_STAGE = 100;
export const SECRET_STAGE = 101;
/** Battle-only blessings supplement earned ascension; campaign stats stay unchanged outside boss fights. */
export const BOSS_BLESSING = { damage: 1.35, reduction: 0.25, regen: 0.012, cooldown: 1.3, move: 1.12, dash: 0.75 };
export const WORLD_ATTACKS = [
  ["Napas Tri-Glasial", "Hujan Icicle", "Letusan Glasial", "Terjangan Gorgon", "Dinding Es Berantai", "Cermin Kristal", "Cincin Nol Mutlak", "NUKE: Badai Nol Absolut"],
  ["Hujan Meteor Kawah", "Semburan Magma", "Palu Basalt Gempa", "Lidah Api Lahar", "Kawah Meletus", "Badai Abu Vulkanik", "Cincin Magma Neraka", "NUKE: Letusan Kaldera Murni"],
  ["Blink Cakar Void", "Garis Bintang Mati", "Pusaran Gravitasi", "Rift Dimensi Ungu", "Supernova Runtuh", "Rantai Singularitas", "Hujan Asteroid Hampa", "NUKE: Kolaps Lubang Hitam"],
  ["Pedang Penghakiman Emas", "Rantai Takhta Suci", "Roda Eksekusi", "Hujan Tombak Ilahi", "Langkah Dewa Gempa", "Gerhana Mahkota Hitam", "Badai Bulu Seraph", "NUKE: Heavenly Ragnarok"],
  ["Gate of Babylon: Volley", "Gate of Babylon: Barrage", "Jerat Rantai Enkidu", "Golden Astra Spear", "Babylonian Vault", "Hujan Pedang Raja", "Guncangan Sovereign", "NUKE: Enuma Elish"],
] as const;
export const WORLD_NUKES = [
  { dur: 4.5, radius: 28, safeR: 4.5, damage: 2, hint: "Lari ke zona aman di tengah lingkaran!" },
  { dur: 4.2, radius: 29, safeR: 4.0, damage: 3, hint: "Berlindung ke batu obsidian aman!" },
  { dur: 4.8, radius: 31, safeR: 4.4, damage: 3.5, hint: "Masuki mata badai singularitas!" },
  { dur: 4.6, radius: 30, safeR: 4.2, damage: 4, hint: "Masuk ke sanctuary cahaya!" },
  { dur: 4.5, radius: 32, safeR: 4.6, damage: 5.5, hint: "ENUMA ELISH: BERLINDUNG KE ZONA SUCI!" },
] as const;
/** World Boss floors are this much wider than the regular arena; floor and collision share it. */
export const WORLD_ARENA_SCALE = 1.35;
export function organicArenaRadius(stage: number, angle: number) {
  const k = WORLD_ARENA_SCALE;
  if (stage === 25) return k * (18.8 + Math.sin(angle * 3 + 0.4) * 1.5 + Math.cos(angle * 5) * 1.1);
  if (stage === 50) return k * (20 + Math.sin(angle * 5 + 0.3) * 1.3 + Math.cos(angle * 3) * 0.8);
  if (stage === 75) return k * (17.8 + Math.sin(angle * 4 - 0.7) * 1.8 + Math.cos(angle * 7) * 0.9);
  if (stage === 100) {
    const rBase = 20;
    const ellipse = Math.sqrt(Math.cos(angle) ** 2 + (Math.sin(angle) / 1.1) ** 2);
    return k * (rBase / ellipse);
  }
  if (stage === 101) return k * (21.5 + Math.sin(angle * 8) * 0.4); // Arena luas megah melingkar Uruk
  return ARENA_R;
}
export function constrainTerrain(stage: number, x: number, z: number) {
  if (stage === 25 || stage === 50 || stage === 75 || stage === 100 || stage === 101) {
    const length = Math.hypot(x, z);
    const limit = organicArenaRadius(stage, Math.atan2(z, x));
    const scale = length > limit ? limit / length : 1;
    return { x: x * scale, z: z * scale };
  }
  if (!isWorldBossWave(stage)) {
    const length = Math.hypot(x, z);
    const limit = ARENA_R;
    const scale = length > limit ? limit / length : 1;
    return { x: x * scale, z: z * scale };
  }
  return { x, z };
}

export const DMG_NUM_LIFE = 0.85;

export const GIL_ATK = { volleyCd: 1.1, spread: 0.16, speed: 28, count: 3 };
export const GIL_E_CD = 8;
export const GIL_E = {
  portals: 150,
  weapons: 250,
  dur: 6,
  rate: 0.04,
  dmg: 180,
  speed: 32,
};
export const GIL_R = {
  chains: 10,
  speed: 26,
  bind: 5,
  dmg: 650,
  vuln: 0.25,
};
export const GIL_Q = {
  cost: 100,
  cd: 26,
  rise: 0.9,
  spin: 1.1,
  strike: 0.45,
  nuke: 25000,
  radius: 12,
  height: 14,
  slow: 0.5,
  slowScale: 0.3,
  text: "ENUMA ELISH",
};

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
} as const;

export function mobZone(wave: number): number {
  if (wave <= 25) return 0;
  if (wave <= 50) return 1;
  if (wave <= 75) return 2;
  return 3;
}
export const ZONE_COLORS = [0, 4, 3, 1] as const;

export type ReactionKind = "superconduct" | "shatter" | "resonance" | "melt" | "vulnerable";
export function elementalReaction(aura: number, trigger: number): ReactionKind | null {
  if (aura < 0 || trigger < 0 || aura === trigger) return null;
  if ((aura === 0 && trigger === 3) || (aura === 3 && trigger === 0)) return "superconduct";
  if ((aura === 0 && trigger === 2) || (aura === 2 && trigger === 0)) return "shatter";
  if (trigger === 4) return "resonance";
  return null;
}

export const HERO_DAMAGE: readonly number[] = [8, 6, 5, 12, 1, 9];

export interface HeroDef {
  name: string;
  element: "Cryo" | "Holy" | "Obsidian" | "Electro" | "Sovereign" | "Wind";
  eName: string;
  qName: string;
  eCd: number;
  qCd: number;
  rName?: string;
  rCd?: number;
}

export const HEROES: readonly HeroDef[] = [
  { name: "Anastasya", element: "Cryo", eName: "Tombak Es", qName: "Cryo Burst", eCd: 16, qCd: 20 },
  { name: "Rinnedottir", element: "Holy", eName: "Covenant Suci", qName: "Pegasus", eCd: 14, qCd: 22 },
  { name: "Il Capitano", element: "Obsidian", eName: "Obsidian Flight", qName: "Gunung Es", eCd: 10, qCd: 14 },
  { name: "Pierro", element: "Electro", eName: "Pusaran", qName: "Domain Badai", eCd: 14, qCd: 22 },
  { name: "Gilgamesh", element: "Sovereign", eName: "Gate of Babylon", qName: "Enuma Elish", eCd: GIL_E_CD, qCd: 15, rName: "Chains of Enkidu", rCd: 7 },
  { name: "Arthur", element: "Wind", eName: "Invisible Air", qName: "Excalibur Proto", eCd: 5, qCd: 12, rName: "Seal Thirteen", rCd: 8 },
];

export function ascension(k: number) {
  return { maxHpMul: 1 + 0.25 * k, dmgMul: 1 + 0.2 * k, lifeSteal: 0.03 * k };
}

export const WORLD_BOSS_STAGES = [25, 50, 75, 100, 101] as const;
export function bossTestBuffs(stage: number) {
  const stacks = Math.max(0, Math.floor((stage - 1) / BOSS_EVERY));
  return { stacks, ...ascension(stacks) };
}

export function isWorldBossWave(wave: number) {
  return (wave > 0 && wave <= FINAL_STAGE && wave % WORLD_BOSS_EVERY === 0) || wave === SECRET_STAGE;
}
export function isBossWave(wave: number) {
  return (wave > 0 && wave <= FINAL_STAGE && wave % BOSS_EVERY === 0) || wave === SECRET_STAGE;
}
export function bossType(wave: number) {
  if (wave === SECRET_STAGE) return 7; // Gilgamesh Secret Boss
  if (isWorldBossWave(wave)) return 3 + Math.floor(wave / WORLD_BOSS_EVERY) - 1;
  return (Math.max(1, Math.floor(wave / BOSS_EVERY)) - 1) % BOSSES.length;
}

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
  { name: "Gorgon Kristal Purba", title: "Crystalline Chimera", hp: 12000, atk: 230, r: 3.4, speed: 3.1 },
  { name: "Colossus Obsidian", title: "Titan of the Dark Frost", hp: 21000, atk: 285, r: 3.8, speed: 2.25 },
  { name: "Naga Void Bintang Mati", title: "Abyssal Void Dragon", hp: 30000, atk: 330, r: 3.7, speed: 3.4 },
  { name: "Celestial Sovereign", title: "Penjaga Tahta Fajar", hp: 46000, atk: 390, r: 3.5, speed: 3.2 },
  { name: "Gilgamesh", title: "King of Heroes", hp: 65000, atk: 450, r: 3.2, speed: 3.5 },
] as const;
export function bossDef(boss: number) {
  return (boss >= 3 ? WORLD_BOSSES[boss - 3] : BOSSES[boss]) ?? BOSSES[0];
}

export function waveSpec(wave: number) {
  const boss = isBossWave(wave);
  const world = isWorldBossWave(wave);
  const zoneBonus = 1 + 0.35 * mobZone(wave);

  // Jika wave adalah Boss atau World Boss, hanya Boss yang bertarung tanpa kerumunan mob biasa
  if (boss || world) {
    return {
      boss,
      world,
      slimes: 0,
      goblins: 0,
      bats: 0,
      brutes: 0,
      shamans: 0,
      hpMul: (1 + 0.22 * (wave - 1)) * zoneBonus,
      atkMul: (1 + 0.11 * (wave - 1)) * (1 + 0.2 * mobZone(wave)),
      bossHpMul: (1 + 0.07 * (wave - 1)) * (world ? COMBAT.worldHp : COMBAT.bossHp),
    };
  }

  const total = Math.min(6 + Math.floor(wave * 1.2), 22);
  const pattern = wave % 4;
  const W = [
    { s: 0.35, g: 0.35, b: 1, br: 1, sh: 1 },
    { s: 0.7, g: 0.2, b: 1.5, br: 0.5, sh: 0.5 },
    { s: 0.2, g: 0.6, b: 0.5, br: 1.5, sh: 0.5 },
    { s: 0.25, g: 0.3, b: 1, br: 0.5, sh: 2 },
  ][pattern]!;
  const brutes = wave < 4 ? 0 : Math.round(Math.min(1 + Math.floor(wave / 8), 3) * W.br);
  const shamans = wave < 3 ? 0 : Math.round(Math.min(1 + Math.floor(wave / 10), 2) * W.sh);
  const bats = wave < 2 ? 0 : Math.round(Math.min(1 + Math.floor(wave / 6), 4) * W.b);
  const remaining = Math.max(4, total - brutes - shamans - bats);
  const slimes = Math.max(2, Math.round(remaining * W.s / (W.s + W.g)));
  const goblins = Math.max(2, remaining - slimes);

  return {
    boss,
    world,
    slimes,
    goblins,
    bats,
    brutes,
    shamans,
    hpMul: (1 + 0.22 * (wave - 1)) * zoneBonus,
    atkMul: (1 + 0.11 * (wave - 1)) * (1 + 0.2 * mobZone(wave)),
    bossHpMul: (1 + 0.07 * (wave - 1)) * COMBAT.bossHp,
  };
}

export function shieldElement(wave: number, kind: number, roll: number) {
  if (kind === 2 || wave < 15) return -1;
  const guaranteed = kind === 4 || kind === 5;
  const chance = Math.min(0.2 + (wave - 15) * 0.008, 0.72);
  return guaranteed || roll < chance ? Math.floor(roll * 3) % 3 : -1;
}
export function shieldDamage(base: number, attackElement: number, barrierElement: number) {
  return base * (attackElement === barrierElement ? 1.75 : 0.45);
}

export function capitanoLifeSteal(chilled: boolean) {
  return chilled ? 0.12 : 0.06;
}

export const ZONE_BOSS_NAMES = [
  ["Frost Drake Guardian", "Yeti Berserker"],
  ["Magma Wyrm", "Obsidian Juggernaut"],
  ["Void Infiltrator", "Abyssal Herald"],
  ["Divine Paladin", "Solar Cherub"],
] as const;
export function miniBossVariant(wave: number) { return (Math.max(1, Math.floor(wave / BOSS_EVERY)) - 1) % 2; }
export function bossName(wave: number, boss: number) {
  if (boss >= 3) return bossDef(boss).name;
  return ZONE_BOSS_NAMES[mobZone(wave)]![miniBossVariant(wave)]!;
}

export const ARENA_NAMES = [
  "Pegunungan Glasial",
  "Kawah Gunung Berapi",
  "Rift Galaksi Bintang Mati",
  "Tahta Surgawi di Atas Awan",
  "Gerbang Takhta Kuno Uruk",
] as const;
export const WEATHER_NAMES = [
  "Siang Salju Cerah",
  "Senja Keemasan",
  "Malam Aurora",
  "Badai Kelam",
  "Fajar Ilahi",
  "Malam Bintang Uruk",
] as const;

export function worldArena(wave: number) {
  if (wave === SECRET_STAGE) return 4;
  return isWorldBossWave(wave) ? Math.floor(wave / WORLD_BOSS_EVERY) - 1 : -1;
}
export function weatherIndex(worldKills: number) {
  return Math.max(0, Math.min(WEATHER_NAMES.length - 1, worldKills));
}
