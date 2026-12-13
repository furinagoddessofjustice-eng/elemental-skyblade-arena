// Registry rig mini-boss (urutan = indeks MINI_BOSSES di rules.ts).
// Model lama (Yeti/Hantu Salju/Iblis/Banteng/Malaikat Maut/Wendigo/Kesatria Surgawi/Kesatria Berkuda) sudah dihapus:
// semua lantai kini memakai model HD per zona.
import type { BossRig } from "./bosses";
import { mingHD, sunTzuHD, guanYuHD, luBuHD } from "./chinaBosses";
import { qalupalikHD, wendigoFrostHD, yetiHD, yukiOnnaHD } from "./frostBosses";
import { banaspatiHD, hellBullHD, hellDemonHD, kuyangHD } from "./volcanoBosses";
import { artemisiaHD, mardoniusHD, hydarnesHD, datisHD } from "./persiaBosses";

/** REVISI PERFORMA: pembuat model per mini boss — model hanya dibangun saat boss itu muncul. */
export const MINI_FACTORIES: (() => BossRig)[] = [
  // 0-3: Lantai 5 Yeti · 10 Yuki-Onna · 30 Iblis Neraka · 35 Banteng Neraka
  yetiHD, yukiOnnaHD, hellDemonHD, hellBullHD,
  // 4-7: Lantai 80 Artemisia I · 85 Mardonius · 90 Hydarnes · 95 Datis (zona Persia)
  artemisiaHD, mardoniusHD, hydarnesHD, datisHD,
  // 8-11: Lantai 15 Qalupalik · 20 Wendigo · 40 Banaspati · 45 Kuyang
  qalupalikHD, wendigoFrostHD, banaspatiHD, kuyangHD,
  // 12-15: Lantai 55 Ming · 60 Sun Tzu · 70 Guan Yu · 65 Lu Bu
  mingHD, sunTzuHD, guanYuHD, luBuHD,
];