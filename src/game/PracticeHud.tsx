// ARENA LATIHAN (bukan story) — panel lobby, papan damage di layar, dan cincin Energi Ea Gilgamesh.
import { useEffect, useRef, useState } from "react";
import { L } from "./i18nGame";
import { useSettings } from "./settings";
import {
  Activity,
  Ban,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Dumbbell,
  Eye,
  EyeOff,
  Home,
  LogOut,
  Map as MapIcon,
  Moon,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Shield,
  Siren,
  Swords,
  Target,
  Zap,
} from "lucide-react";
import {
  CX,
  CZ,
  PALACE,
  riverPath,
  toWorld,
  WALL_R,
  EXPLORE_R,
  OASIS_R,
  CDX,
  CDZ,
  GATE_D,
} from "./urukWorld";
import {
  ARENA_NAMES,
  ENKIDU,
  GYM_BOSS_STAGES,
  HEROES,
  bossDef,
  bossType,
  worldArena,
} from "./rules";
import { useHud, type PracticeHud } from "./store";
import {
  beginPractice,
  beginWorldBoss,
  leavePractice,
  practiceAI,
  practiceAuto,
  practiceBossReset,
  practiceCivic,
  practiceClashButton,
  practiceClashStart,
  practiceMode,
  practiceReset,
  practiceSkill,
  practiceTele,
  practiceTime,
} from "./Game";
import { withLoading } from "./loading";

const fmt = (n: number) =>
  n >= 1e6
    ? `${(n / 1e6).toFixed(2)}M`
    : n >= 1e4
      ? `${(n / 1e3).toFixed(1)}K`
      : Math.round(n).toLocaleString("id-ID");

/** Isi panel "ARENA LATIHAN" di lobby. */
export function PracticePanel() {
  useSettings((st) => st.lang); // REVISI v5: render ulang saat bahasa diganti
  const party = useHud((s) => s.party);
  const gil = party.includes(4);
  const go = (mode: "dummy" | "duel") =>
    withLoading(
      L("Arena Latihan · Oasis Malam"),
      L(mode === "dummy" ? "Enkidu · Samsak" : "Enkidu · Duel"),
      () => beginPractice(mode),
    );
  return (
    <div className="flex flex-col gap-3 text-primary-foreground">
      <div className="rounded-2xl border border-emerald-300/30 bg-linear-to-br from-emerald-900/50 via-ink/70 to-indigo-950/70 p-3">
        <p className="flex items-center gap-1.5 text-[9px] font-bold tracking-[0.28em] text-emerald-200 uppercase">
          <Moon className="size-3.5" /> {L("Padang Pasir · Oasis Malam")}
        </p>
        <p className="mt-1 font-display text-base font-black leading-tight">
          {L("Enkidu — Rantai Surgawi")}
        </p>
        <p className="mt-1 text-[11px] leading-snug text-primary-foreground/75">
          {L(
            "Arena kosong 5× lebih luas dari arena biasa. Bukan bagian story — progres chapter tidak berubah. Semua hero bisa menguji damage maksimalnya di sini.",
          )}
        </p>
        {gil && (
          <p className="mt-2 rounded-lg border border-[#ffd257]/50 bg-[#ffd257]/10 px-2 py-1.5 text-[10px] font-bold text-[#ffe08a]">
            {L(
              "Gilgamesh di party: FULL POWER (damage ×1.5, cooldown & Energi Ea lebih cepat). Enkidu jauh lebih tebal dan agresif saat duel.",
            )}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => go("dummy")}
        className="flex items-center gap-3 rounded-xl border border-holy/60 bg-holy/15 px-3 py-3 text-left active:scale-[0.98]"
      >
        <Target className="size-6 shrink-0 text-holy" />
        <span className="min-w-0">
          <span className="block font-display text-sm font-black tracking-wider">
            {L("SAMSAK ENKIDU")}
          </span>
          <span className="block text-[10px] text-primary-foreground/70">
            {L("Enkidu diam. Damage dihitung, HP-nya tidak berkurang.")}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={() => go("duel")}
        className="flex items-center gap-3 rounded-xl border border-red-400/60 bg-red-500/15 px-3 py-3 text-left active:scale-[0.98]"
      >
        <Swords className="size-6 shrink-0 text-red-300" />
        <span className="min-w-0">
          <span className="block font-display text-sm font-black tracking-wider">
            {L("AJAK DUEL ENKIDU")}
          </span>
          <span className="block text-[10px] text-primary-foreground/70">
            {L(
              "Gym Mode: 12 skill dalam 3 fase · Babylon Rain · Rantai Hidup · Enuma Elish: Pilar Penciptaan. HP 8× World Boss.",
            )}
          </span>
        </span>
      </button>
      {/* REVISI v25: aset WORLD BOSS dimigrasikan ke GYM — pilih lawan, tidak harus Enkidu saja */}
      <p className="mt-1 flex items-center gap-1.5 text-[9px] font-bold tracking-[0.28em] text-holy uppercase">
        <Shield className="size-3.5" /> {L("Lawan World Boss")}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {GYM_BOSS_STAGES.map((stage) => {
          const boss = bossDef(bossType(stage));
          const arena = L(ARENA_NAMES[worldArena(stage)] ?? "");
          return (
            <button
              key={stage}
              type="button"
              onClick={() => withLoading(boss.name, arena, () => beginWorldBoss(stage))}
              className="flex items-center gap-3 rounded-xl border border-primary-foreground/25 bg-primary-foreground/5 px-3 py-2.5 text-left active:scale-[0.98]"
            >
              <Swords className="size-5 shrink-0 text-holy" />
              <span className="min-w-0">
                <span className="block font-display text-[13px] font-black tracking-wider">
                  {boss.name}
                </span>
                <span className="block truncate text-[10px] text-primary-foreground/65">
                  {arena}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Papan damage di layar selama arena latihan. */
export function PracticeMeter({ p }: { p: PracticeHud }) {
  useSettings((st) => st.lang); // REVISI v5: render ulang saat bahasa diganti
  const critRate = p.hits ? Math.round((p.crits / p.hits) * 100) : 0;
  const row = (label: string, value: string, strong = false) => (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-[9px] tracking-wider text-primary-foreground/60 uppercase">
        {label}
      </span>
      <span
        className={`font-display tabular-nums ${strong ? "text-sm font-black text-holy" : "text-[11px] font-bold"}`}
      >
        {value}
      </span>
    </div>
  );
  return (
    <div className="practice-meter pointer-events-auto absolute left-2 top-24 z-20 w-44 rounded-xl border border-holy/30 bg-ink/75 p-2 text-primary-foreground shadow-xl backdrop-blur-sm">
      <p className="mb-1 flex items-center gap-1 font-display text-[10px] font-black tracking-[0.2em] text-holy">
        <Activity className="size-3.5" /> PAPAN DAMAGE
      </p>
      {row("Total", fmt(p.total), true)}
      {row("DPS", fmt(p.dps))}
      {row(L("DPS 5 dtk"), fmt(p.dps5))}
      {row(L("Hit terbesar"), fmt(p.maxHit))}
      {row(L("Jumlah hit"), `${p.hits}`)}
      {row(L("Kritikal"), `${p.crits} · ${critRate}%`)}
      {row(L("Waktu"), `${p.time.toFixed(1)} ${L("dtk")}`)}
      {p.top.length > 1 && (
        <div className="mt-1 border-t border-primary-foreground/10 pt-1">
          {p.top.map((t) => (
            <div key={t.hero} className="flex justify-between text-[9px]">
              <span className="truncate text-primary-foreground/75">
                {HEROES[t.hero]?.name ?? "?"}
              </span>
              <span className="tabular-nums">
                {p.total ? Math.round((t.dmg / p.total) * 100) : 0}%
              </span>
            </div>
          ))}
        </div>
      )}
      {p.mode === "duel" && (
        <p className="mt-1 text-center text-[9px] text-primary-foreground/70">
          {L("Menang")} {p.wins} · {L("Kalah")} {p.losses}
        </p>
      )}
      <div className="mt-1.5 grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={practiceReset}
          className="flex items-center justify-center gap-1 rounded-md border border-primary-foreground/25 bg-ink/60 py-1 text-[9px] font-bold active:scale-95"
        >
          <RotateCcw className="size-3" /> RESET
        </button>
        <button
          type="button"
          onClick={() => practiceMode(p.mode === "dummy" ? "duel" : "dummy")}
          className={`flex items-center justify-center gap-1 rounded-md border py-1 text-[9px] font-bold active:scale-95 ${p.mode === "dummy" ? "border-red-400/60 bg-red-500/20 text-red-200" : "border-holy/60 bg-holy/15 text-holy"}`}
        >
          {p.mode === "dummy" ? (
            <>
              <Swords className="size-3" /> DUEL
            </>
          ) : (
            <>
              <Dumbbell className="size-3" /> {L("SAMSAK")}
            </>
          )}
        </button>
        <button
          type="button"
          onClick={leavePractice}
          className="col-span-2 flex items-center justify-center gap-1 rounded-md border border-primary-foreground/20 py-1 text-[9px] font-bold text-primary-foreground/80 active:scale-95"
        >
          <LogOut className="size-3" /> {L("KELUAR ARENA")}
        </button>
      </div>
      {p.gil && (
        <p className="mt-1 flex items-center justify-center gap-1 text-[9px] font-bold text-[#ffd257]">
          <Zap className="size-3" /> GILGAMESH FULL POWER
        </p>
      )}
    </div>
  );
}

/** REVISI Gym Mode: "Boss Training Panel" yang bisa dilipat di pojok kanan atas. */
export function BossTrainingPanel({ p }: { p: PracticeHud }) {
  useSettings((st) => st.lang); // REVISI v5: render ulang saat bahasa diganti
  const [open, setOpen] = useState(true);
  const AIS: { id: PracticeHud["ai"]; label: string }[] = [
    { id: "passive", label: "Passive Dummy" },
    { id: "spar", label: "Telegraphed Sparring" },
    { id: "rival", label: "Rival Overdrive" },
  ];
  const duel = p.mode === "duel";
  return (
    <div className="pointer-events-auto absolute right-2 top-24 z-20 w-56 rounded-xl border border-emerald-400/40 bg-ink/80 text-primary-foreground shadow-xl backdrop-blur-sm">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-2 py-1.5 font-display text-[10px] font-black tracking-[0.18em] text-emerald-200"
      >
        <span className="flex items-center gap-1">
          <Dumbbell className="size-3.5" /> BOSS TRAINING PANEL
        </span>
        {open ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
      </button>
      {open && (
        <div className="flex flex-col gap-2 border-t border-emerald-400/20 p-2">
          <div className="flex items-center justify-between text-[9px] font-bold">
            <span className="text-primary-foreground/70">
              {L("FASE")} {duel ? p.phase : "-"}/3{p.od ? " · OVERDRIVE" : ""}
            </span>
            {p.skill > 0 && (
              <span className="truncate pl-2 text-[#F59E0B]">
                {p.skill}. {ENKIDU.names[p.skill]}
              </span>
            )}
          </div>
          {p.shield > 0 && (
            <div>
              <p className="flex items-center gap-1 text-[9px] font-bold text-[#F59E0B]">
                <Shield className="size-3" /> {L("PERISAI BUMI")}
              </p>
              <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-primary-foreground/15">
                <div
                  className="h-full bg-linear-to-r from-[#10B981] to-[#F59E0B]"
                  style={{ width: `${Math.round(p.shield * 100)}%` }}
                />
              </div>
            </div>
          )}
          <div>
            <p className="mb-1 text-[9px] tracking-wider text-primary-foreground/60 uppercase">
              {L("Status AI Boss")}
            </p>
            <div className="flex flex-col gap-1">
              {AIS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => practiceAI(a.id)}
                  className={`rounded-md border px-2 py-1 text-left text-[10px] font-bold active:scale-95 ${duel && p.ai === a.id ? "border-emerald-300 bg-emerald-500/25 text-emerald-100" : "border-primary-foreground/20 bg-ink/50 text-primary-foreground/80"}`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1 text-[9px] tracking-wider text-primary-foreground/60 uppercase">
              {L("Uji Skill")}
            </p>
            <div className="grid grid-cols-6 gap-1">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  title={ENKIDU.names[n]}
                  onClick={() => practiceSkill(n)}
                  className={`rounded-md border py-1 text-[10px] font-black tabular-nums active:scale-90 ${n === 12 ? "border-[#F59E0B]/70 bg-[#F59E0B]/20 text-[#ffd98a]" : "border-emerald-400/40 bg-emerald-500/10 text-emerald-100"} ${p.skill === n ? "ring-1 ring-white" : ""}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          {p.gil && (
            <button
              type="button"
              onClick={() => practiceAuto(!p.auto)}
              className={`rounded-md border py-1.5 font-display text-[10px] font-black tracking-wider active:scale-95 ${p.auto ? "border-red-300/80 bg-linear-to-r from-red-600/40 to-[#ffd257]/30 text-white" : "border-[#ffd257]/60 bg-linear-to-r from-[#ffd257]/15 to-emerald-500/15 text-[#ffe9a8]"}`}
            >
              {L(p.auto ? "■ HENTIKAN AI GILGAMESH vs ENKIDU" : "▶ AI GILGAMESH vs ENKIDU")}
            </button>
          )}
          {p.gil && p.canClash && !p.auto && (
            <button
              type="button"
              onClick={practiceClashStart}
              className="rounded-md border border-[#ffd257]/70 bg-linear-to-r from-[#ffd257]/25 to-emerald-500/25 py-1.5 font-display text-[10px] font-black tracking-wider text-[#ffe9a8] active:scale-95"
            >
              {L("⚔ ADU KEKUATAN vs ENKIDU")}
            </button>
          )}
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => practiceTele(!p.tele)}
              className={`flex items-center justify-center gap-1 rounded-md border py-1 text-[9px] font-bold active:scale-95 ${p.tele ? "border-red-400/60 bg-red-500/20 text-red-200" : "border-primary-foreground/20 text-primary-foreground/70"}`}
            >
              {p.tele ? <Eye className="size-3" /> : <EyeOff className="size-3" />} TELEGRAPH{" "}
              {p.tele ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              onClick={practiceBossReset}
              className="flex items-center justify-center gap-1 rounded-md border border-primary-foreground/25 bg-ink/60 py-1 text-[9px] font-bold active:scale-95"
            >
              <RefreshCw className="size-3" /> {L("RESET BOSS")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const CLASH_CSS = `
@keyframes clashPulse{0%,100%{transform:scale(1);box-shadow:0 0 18px 6px rgba(255,210,80,.7),0 0 40px 14px rgba(16,185,129,.45)}50%{transform:scale(1.07);box-shadow:0 0 30px 12px rgba(255,230,140,.95),0 0 60px 22px rgba(220,30,30,.55)}}`;
/** REVISI GYM: peringatan & tombol khusus ADU KEKUATAN (Gate of Babylon vs Age of Babylon → Enuma Elish vs Enuma Elish). */
export function ClashPrompt({ p }: { p: PracticeHud }) {
  useSettings((st) => st.lang); // REVISI v5: render ulang saat bahasa diganti
  const c = p.clash;
  if (!c) return null;
  const C = ENKIDU.clash;
  const ask = c.ph === 0 || c.ph === 2;
  const mash = c.ph === 1 || c.ph === 3 || c.ph === 4;
  if (c.ph === 6) {
    const w = (c.win ?? 0) > 0;
    return (
      <div className="pointer-events-none absolute bottom-44 right-3 z-30">
        <p
          className={`rounded-md border px-2 py-1 text-right font-display text-[10px] font-black tracking-wider shadow ${w ? "border-[#ffd257]/70 bg-[#5a4008]/80 text-[#fff1c0]" : "border-emerald-300/70 bg-emerald-950/80 text-emerald-100"}`}
        >
          {L(
            w
              ? "GATE OF BABYLON MENDOMINASI! ENKIDU −50% HP"
              : "AGE OF BABYLON MENANG! GILGAMESH JATUH −50% HP",
          )}
        </p>
      </div>
    );
  }
  if (!ask && !mash) return null;
  const left = Math.max(0, Math.ceil(C.wait - c.t));
  const enuma = c.ph >= 2;
  if (p.auto) {
    // mode AI: tanpa tombol — hanya meter tarik-ulur kecil di pojok
    return mash ? (
      <div className="pointer-events-none absolute bottom-44 right-3 z-30">
        <ClashMeter bal={c.bal ?? 0} />
      </div>
    ) : null;
  }
  return (
    <div className="pointer-events-none absolute bottom-44 right-3 z-30 flex flex-col items-end gap-1.5">
      <style>{CLASH_CSS}</style>
      {ask && (
        <p className="rounded-md border border-red-400/60 bg-red-950/70 px-2 py-0.5 text-right font-display text-[9px] font-black tracking-wider text-red-100 shadow">
          {L(
            c.ph === 0
              ? "⚠ ENKIDU MENGAJAK ADU KEKUATAN!"
              : "⚠ ENKIDU MENARIK ENUMA ELISH DARI BUMI!",
          )}{" "}
          · {left} {L("DTK")}
        </p>
      )}
      <button
        type="button"
        onPointerDown={(ev) => {
          ev.preventDefault();
          practiceClashButton();
        }}
        style={{ animation: "clashPulse 0.9s ease-in-out infinite" }}
        className={`pointer-events-auto rounded-full border-2 px-4 py-2 font-display text-[11px] font-black tracking-[0.12em] active:scale-90 ${enuma ? "border-red-300 bg-linear-to-r from-[#7a0a10] via-[#d9a520] to-[#7a0a10] text-white" : "border-[#ffd257] bg-linear-to-r from-[#8a6a10] via-[#ffd257] to-[#0f6a4a] text-ink"}`}
      >
        {L(c.ph === 0 ? "ADU GATE OF BABYLON" : c.ph === 2 ? "ENUMA ELISH" : "TEKAN BERULANG!")}
      </button>
      {mash && <ClashMeter bal={c.bal ?? 0} />}
    </div>
  );
}
/** Meter tarik-ulur: emas (Gilgamesh) dari kiri, hijau (Enkidu) dari kanan, penanda di titik keseimbangan. */
function ClashMeter({ bal }: { bal: number }) {
  const pos = 50 + Math.max(-1, Math.min(1, bal)) * 45;
  return (
    <div className="relative h-2 w-40 rounded-full border border-[#ffd257]/50 bg-linear-to-r from-[#ffd257]/70 via-ink/70 to-[#10B981]/70">
      <span
        className="absolute top-1/2 h-3.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded bg-white shadow-[0_0_8px_rgba(255,230,140,.9)] transition-[left] duration-150"
        style={{ left: `${pos}%` }}
      />
    </div>
  );
}

const EA_RING_CSS = `
@keyframes eaAura{0%,100%{box-shadow:0 0 14px 4px rgba(255,200,70,.85),0 0 26px 10px rgba(220,20,30,.55),inset 0 0 12px rgba(255,210,90,.6)}50%{box-shadow:0 0 22px 8px rgba(255,225,120,1),0 0 38px 16px rgba(255,30,40,.75),inset 0 0 16px rgba(255,80,60,.7)}}
@keyframes eaSpin{to{transform:rotate(360deg)}}
@keyframes eaBolt{0%,100%{opacity:0}8%,22%{opacity:1}30%{opacity:.2}38%{opacity:.95}50%{opacity:0}}`;
/** Cincin Energi Ea di sekeliling tombol Q Gilgamesh. Mengisi merah-emas; penuh = aura emas & merah + petir hitam. */
export function EaEnergyRing({
  energy,
  unlocked,
  pos,
}: {
  energy: number;
  unlocked: boolean;
  pos: string;
}) {
  useSettings((st) => st.lang); // REVISI v5: render ulang saat bahasa diganti
  const f = Math.max(0, Math.min(1, energy / 100));
  const full = unlocked && f >= 1;
  const R = 36,
    C = 2 * Math.PI * R;
  return (
    <span
      className={`pointer-events-none absolute ${pos} size-16`}
      aria-label={unlocked ? `Energi Ea ${Math.floor(f * 100)}%` : "Energi Ea terkunci"}
    >
      <style>{EA_RING_CSS}</style>
      {full && (
        <span
          className="absolute inset-0 rounded-full ring-2 ring-[#ffd257]"
          style={{ animation: "eaAura 1.1s ease-in-out infinite" }}
        />
      )}
      <svg viewBox="0 0 80 80" className="absolute -inset-2 size-20 -rotate-90 overflow-visible">
        <circle cx="40" cy="40" r={R} fill="none" stroke="rgba(0,0,0,.55)" strokeWidth="5" />
        {unlocked && (
          <circle
            cx="40"
            cy="40"
            r={R}
            fill="none"
            stroke="url(#eaGrad)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={`${C * f} ${C}`}
            style={{ filter: "drop-shadow(0 0 3px rgba(255,40,40,.9))" }}
          />
        )}
        <defs>
          <linearGradient id="eaGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff2a2a" />
            <stop offset="60%" stopColor="#ff7a2a" />
            <stop offset="100%" stopColor="#ffd257" />
          </linearGradient>
        </defs>
      </svg>
      {full && (
        <svg
          viewBox="0 0 80 80"
          className="absolute -inset-3 size-22 overflow-visible"
          style={{ animation: "eaSpin 6s linear infinite" }}
        >
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g
              key={i}
              transform={`rotate(${i * 60} 40 40)`}
              style={{
                animation: `eaBolt ${0.9 + (i % 3) * 0.25}s ${i * 0.17}s steps(1) infinite`,
              }}
            >
              <polyline
                points="40,-2 36,6 43,10 37,17 42,21"
                fill="none"
                stroke="#050005"
                strokeWidth="2.6"
                strokeLinejoin="bevel"
              />
              <polyline
                points="40,-2 36,6 43,10 37,17 42,21"
                fill="none"
                stroke="#ff2a35"
                strokeWidth="0.8"
                strokeLinejoin="bevel"
              />
            </g>
          ))}
        </svg>
      )}
      {unlocked && !full && (
        <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-ink/80 px-1.5 text-[9px] font-black tabular-nums text-red-300">
          EA {Math.floor(f * 100)}%
        </span>
      )}
      {full && (
        <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-ink/85 px-1.5 text-[9px] font-black text-[#ffd257]">
          {L("EA PENUH")}
        </span>
      )}
    </span>
  );
}
// ---------------------------------------------------------------- REVISI JELAJAH URUK: nama lokasi, percakapan & peta mini
let _mapRiver = "";
function mapRiver(sc: (x: number, z: number) => [number, number]) {
  if (_mapRiver) return _mapRiver;
  const pts = riverPath();
  _mapRiver = pts
    .filter((_, i) => i % 6 === 0)
    .map(([x, z], i) => {
      const [a, b] = sc(x, z);
      return `${i ? "L" : "M"}${a.toFixed(1)},${b.toFixed(1)}`;
    })
    .join(" ");
  return _mapRiver;
}
/** REVISI v27: dialog NPC & judul zona hanya tampil SEKILAS (±1.6 dtk lalu memudar & hilang). Kalimat dari NPC yang
 *  sama (nama sebelum ":") tidak muncul lagi sebelum 30 dtk — dulu kalimat berganti tiap 6 dtk sehingga teks terus
 *  muncul ulang selama pemain berdiri di dekat NPC. */
/** REVISI v46 — BUG DIALOG NYANGKUT: dulu timer "sembunyikan" dibatalkan oleh cleanup efek setiap kali teks BERGANTI
 *  (kalimat NPC berganti tiap 6 dtk) atau KOSONG (pemain menjauh). Kalimat baru dari pembicara yang sama lalu ditolak
 *  oleh jeda ulang 30 dtk → dialog lama tidak pernah disembunyikan dan terus menempel di layar walau NPC ditinggal pergi.
 *  Kini timer disimpan di ref (tidak ikut dibatalkan saat teks berganti), dialog LANGSUNG memudar saat pemain keluar
 *  jangkauan bicara / teks berganti ke kalimat yang sedang jeda, dan tetap selalu hilang sendiri setelah `hold`. */
export function useBriefTalk(text: string | null | undefined, hold = 1600, again = 30000) {
  const [shown, setShown] = useState<{ text: string; on: boolean } | null>(null);
  const last = useRef<Map<string, number>>(new Map());
  const timers = useRef<number[]>([]);
  const clear = () => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  };
  /** pudarkan dialog yang sedang tampil lalu lepas dari DOM */
  const fadeOut = () => {
    clear();
    setShown((v) => (v ? { text: v.text, on: false } : v));
    timers.current.push(window.setTimeout(() => setShown(null), 500));
  };
  useEffect(() => () => clear(), []);
  useEffect(() => {
    if (!text) {
      // pemain menjauh / pembicara hilang → dialog ikut hilang
      fadeOut();
      return;
    }
    const key = text.split(":")[0]!.slice(0, 40);
    const now = performance.now();
    const prev = last.current.get(key);
    if (prev !== undefined && now - prev < again) {
      // kalimat ini sedang jeda: jangan tampilkan ulang, dan jangan biarkan kalimat lama menempel
      setShown((v) => {
        if (v && v.text !== text && v.on) {
          clear();
          timers.current.push(window.setTimeout(() => setShown(null), 500));
          return { text: v.text, on: false };
        }
        return v;
      });
      return;
    }
    last.current.set(key, now);
    clear();
    setShown({ text, on: true });
    timers.current.push(
      window.setTimeout(() => setShown((v) => (v && v.text === text ? { text, on: false } : v)), hold),
      window.setTimeout(() => setShown((v) => (v && v.text === text ? null : v)), hold + 500),
    );
    // sengaja TANPA cleanup di sini: timer sembunyi harus tetap berjalan walau teks berganti
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, hold, again]);
  return shown;
}
/** REVISI v34: kartu info (penghuni terdekat / status hubungan) hanya tampil SEKILAS saat targetnya BERGANTI
 *  (dulu terus menyala selama pemain berdiri dekat NPC → layar "terus-terusan disorot"). */
function useBriefKey(key: string | null | undefined, hold = 3200) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!key) {
      setOn(false);
      return;
    }
    setOn(true);
    const a = window.setTimeout(() => setOn(false), hold);
    return () => window.clearTimeout(a);
  }, [key, hold]);
  return on;
}
/** arah tujuan (rad dunia) → panah relatif terhadap arah hadap karakter (derajat, 0 = lurus ke depan) */
const relDeg = (dir: number, yaw: number) => ((((dir - yaw) * 180) / Math.PI + 540) % 360) - 180;
function GuideArrow({ deg }: { deg: number }) {
  return (
    <svg width={18} height={18} viewBox="-9 -9 18 18" className="shrink-0">
      <g transform={`rotate(${-deg})`}>
        <path d="M0,-7 L5.5,4 L0,1.5 L-5.5,4 Z" fill="#7fe8ff" stroke="#00222c" strokeWidth={1} />
      </g>
    </svg>
  );
}
/** REVISI v39: panel kecil LOMPAT WAKTU — 24 jam + pintasan pagi/siang/senja/malam. Waktu selalu maju. */
const TIME_PRESETS: { h: number; label: string; icon: string }[] = [
  { h: 6, label: "Pagi", icon: "🌅" },
  { h: 12, label: "Siang", icon: "☀" },
  { h: 17, label: "Senja", icon: "🌇" },
  { h: 20, label: "Malam", icon: "☾" },
  { h: 0, label: "Tengah malam", icon: "✦" },
];
function TimeSkipPanel({ hour, onPick, onClose }: { hour: number; onPick: (h: number) => void; onClose: () => void }) {
  const [sel, setSel] = useState(() => (Math.floor(hour) + 1) % 24);
  const now = Math.floor(hour);
  const fmt = (h: number) => `${String(h).padStart(2, "0")}:00`;
  const tomorrow = sel <= hour;
  return (
    <div className="explore-time pointer-events-auto absolute z-30 w-[13.5rem] rounded-xl border border-sky-300/40 bg-ink/90 p-2 text-primary-foreground shadow-2xl backdrop-blur-sm">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="flex items-center gap-1 font-display text-[10px] font-black tracking-[0.14em] text-sky-200 uppercase">
          <Clock className="size-3" /> {L("Lompat waktu")}
        </span>
        <button type="button" onClick={onClose} className="rounded px-1 text-[11px] text-primary-foreground/60 hover:text-primary-foreground" aria-label={L("Tutup")}>
          ✕
        </button>
      </div>
      <div className="mb-1.5 flex flex-wrap gap-1">
        {TIME_PRESETS.map((p) => (
          <button
            key={p.h}
            type="button"
            onClick={() => setSel(p.h)}
            className={`rounded-md border px-1.5 py-0.5 text-[9px] font-bold ${sel === p.h ? "border-sky-300 bg-sky-800/80 text-sky-50" : "border-primary-foreground/20 bg-primary-foreground/5 text-primary-foreground/80"}`}
          >
            {p.icon} {L(p.label)}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-6 gap-0.5">
        {Array.from({ length: 24 }, (_, h) => (
          <button
            key={h}
            type="button"
            onClick={() => setSel(h)}
            className={`rounded py-0.5 text-[9px] font-bold tabular-nums ${sel === h ? "bg-sky-400 text-ink" : h === now ? "bg-[#ffd257]/25 text-[#ffe08a]" : h >= 17 || h < 5 ? "bg-indigo-950/70 text-indigo-100/85" : "bg-amber-900/30 text-amber-50/85"}`}
          >
            {String(h).padStart(2, "0")}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onPick(sel)}
        className="mt-1.5 w-full rounded-lg border border-sky-300/70 bg-sky-700/80 py-1 text-[10px] font-black tracking-wide text-sky-50 hover:bg-sky-600/90"
      >
        {L("Lompat ke")} {fmt(sel)}
        {tomorrow ? ` · ${L("besok")}` : ""}
      </button>
    </div>
  );
}
export function ExploreHud({ e }: { e: NonNullable<PracticeHud["explore"]> }) {
  useSettings((st) => st.lang);
  // REVISI v26: peta mini di KIRI ATAS (dulu kanan → menabrak tombol skill di HP landscape). 3 mode: dunia → dekat → sembunyi
  const [map, setMap] = useState<0 | 1 | 2>(1);
  const talk = useBriefTalk(e.talk);
  const zone = useBriefTalk(e.zone, 1800, 0);
  const cv = e.civic ?? null;
  const [relOpen, setRelOpen] = useState(false);
  // REVISI v31: lipatan tombol sosial (kembali tertutup bila tidak ada target sosial di dekat pemain)
  const [socialOpen, setSocialOpen] = useState(false);
  // REVISI v39: tombol kecil LOMPAT WAKTU — pemain memilih sendiri jam tujuan
  const [timeOpen, setTimeOpen] = useState(false);
  const guideOn = useBriefKey(cv?.guide ? `${cv.guide.name}|${cv.summon ? 1 : 0}` : null, 5000);
  const nearOn = useBriefKey(cv?.near ? cv.near.name : null, 3000);
  const relOn = useBriefKey(cv?.rel ? `${cv.rel.name}|${cv.rel.stage}|${cv.rel.p}|${cv.rel.mood ?? ""}` : null, 3800);
  const hasRom = !!cv?.options.some((o) => o.id.startsWith("rom:"));
  useEffect(() => {
    if (!hasRom) setSocialOpen(false);
  }, [hasRom]);
  const S = 100;
  const near = map === 1;
  const span = near ? 170 : EXPLORE_R + 10;
  const k = S / (span * 2);
  const ox0 = near ? e.x : 0,
    oz0 = near ? e.z : 0;
  const sc = (x: number, z: number): [number, number] => [
    S / 2 + (x - ox0) * k,
    S / 2 + (z - oz0) * k,
  ];
  const [cx, cz] = sc(CX, CZ),
    [px, pz] = sc(e.x, e.z),
    [ox, oz] = sc(0, 0);
  const [gx, gz] = sc(CDX * GATE_D, CDZ * GATE_D);
  const [kx, kz] = (() => {
    const [x, z] = toWorld(PALACE.throne.f, PALACE.throne.s);
    return sc(x, z);
  })();
  const mm = (v: number) => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-16 z-20 flex flex-col items-center gap-1 px-4">
        {zone && (
          <span
            className={`rounded-full border border-[#ffd257]/40 bg-ink/65 px-2.5 py-0.5 font-display text-[9px] font-black tracking-[0.18em] text-[#ffe08a] uppercase shadow transition-opacity duration-500 ${zone.on ? "opacity-100" : "opacity-0"}`}
          >
            {L(zone.text)}
          </span>
        )}
        {talk && (
          <span
            className={`max-w-[15rem] rounded-lg border border-primary-foreground/20 bg-ink/65 px-2 py-0.5 text-center text-[9px] leading-snug text-primary-foreground shadow-lg transition-opacity duration-500 ${talk.on ? "opacity-100" : "opacity-0"}`}
          >
            {L(talk.text)}
          </span>
        )}
      </div>
      {/* status ringkas kota: emas · hari · buronan · larangan masuk (baris atas, di kanan tombol buff) */}
      {cv && (
        <div className="explore-status pointer-events-none absolute z-20 flex flex-wrap items-center gap-1">
          <span className="flex items-center gap-1 rounded-lg border border-[#ffd257]/40 bg-ink/70 px-1.5 py-0.5 text-[10px] font-black tabular-nums text-[#ffe08a]">
            <Coins className="size-3" /> {cv.gold}
          </span>
          <span className="rounded-lg border border-primary-foreground/20 bg-ink/65 px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground/80">
            {L("HARI")} {cv.day} · {cv.hour >= 5 && cv.hour < 18.5 ? "☀" : "☾"}{" "}
            {String(Math.floor(cv.hour)).padStart(2, "0")}:{String(Math.floor((cv.hour % 1) * 6) * 10).padStart(2, "0")}
          </span>
          <button
            type="button"
            aria-label={L("Lompat waktu")}
            title={L("Lompat waktu")}
            onClick={() => setTimeOpen((v) => !v)}
            className={`pointer-events-auto flex items-center rounded-lg border px-1 py-0.5 transition-colors ${timeOpen ? "border-sky-300 bg-sky-900/80 text-sky-100" : "border-primary-foreground/25 bg-ink/65 text-primary-foreground/85 hover:border-sky-300/70"}`}
          >
            <Clock className="size-3" />
          </button>
          {cv.house && (
            <span className="flex items-center rounded-lg border border-emerald-300/40 bg-ink/65 px-1 py-0.5 text-emerald-200">
              <Home className="size-3" />
            </span>
          )}
          {cv.lux && (
            <span className="flex items-center gap-0.5 rounded-lg border border-[#ffd257]/50 bg-[#1a2a5a]/75 px-1 py-0.5 text-[9px] font-black text-[#ffe08a]">
              <Home className="size-3" /> {L("MEWAH")}
            </span>
          )}
          {cv.wanted > 0 && (
            <span
              className={`flex items-center gap-0.5 rounded-lg border px-1.5 py-0.5 text-[9px] font-black ${cv.wanted >= 3 ? "border-[#ffd257] bg-[#7a5a0a]/80 text-[#ffe08a]" : cv.wanted === 2 ? "border-emerald-300 bg-emerald-900/80 text-emerald-100" : "border-red-300 bg-red-900/80 text-red-100"}`}
            >
              <Siren className="size-3" /> {"★".repeat(cv.wanted)}{" "}
              {L(cv.wanted >= 3 ? "GILGAMESH" : cv.wanted === 2 ? "ENKIDU" : "BURONAN")}
            </span>
          )}
          {cv.ban > 0 && (
            <span className="flex items-center gap-0.5 rounded-lg border border-red-300/60 bg-red-950/80 px-1.5 py-0.5 text-[9px] font-black tabular-nums text-red-100">
              <Ban className="size-3" /> {L("KOTA")} {mm(cv.ban)}
            </span>
          )}
        </div>
      )}
      {cv && timeOpen && (
        <TimeSkipPanel
          hour={cv.hour}
          onPick={(h) => {
            practiceTime(h);
            setTimeOpen(false);
          }}
          onClose={() => setTimeOpen(false)}
        />
      )}
      <div className="explore-map pointer-events-auto absolute z-20 flex items-start gap-1.5">
        {/* REVISI v28: di dalam rumah peta mini disembunyikan (ruangan berada di luar peta kota) */}
        {map < 2 && !cv?.home && (
          <svg
            width={S}
            height={S}
            className="shrink-0 rounded-xl border border-[#ffd257]/30 bg-[#2a2216]/85 shadow-xl"
          >
            <defs>
              <clipPath id="exMapClip">
                <rect width={S} height={S} rx={10} />
              </clipPath>
            </defs>
            <g clipPath="url(#exMapClip)">
              {!near && (
                <circle cx={S / 2} cy={S / 2} r={EXPLORE_R * k} fill="#5a4a32" opacity={0.55} />
              )}
              <path
                d={near ? mapRiverAt(sc) : mapRiver(sc)}
                stroke="#4aa0c8"
                strokeWidth={Math.max(2, 32 * k)}
                fill="none"
                strokeLinecap="round"
                opacity={0.9}
              />
              <line x1={ox} y1={oz} x2={gx} y2={gz} stroke="#d8c49c" strokeWidth={2} />
              <circle
                cx={ox}
                cy={oz}
                r={OASIS_R * k}
                fill="#c8a870"
                stroke="#ffd257"
                strokeWidth={1}
              />
              <circle cx={cx} cy={cz} r={(WALL_R + 55) * k} fill="#5c7a38" opacity={0.6} />
              <circle
                cx={cx}
                cy={cz}
                r={WALL_R * k}
                fill="#a88a60"
                stroke={cv && cv.ban > 0 ? "#ff5050" : "#e8d4a8"}
                strokeWidth={1.5}
              />
              <circle cx={cx} cy={cz} r={78 * k} fill="none" stroke="#3a8ab0" strokeWidth={1.5} />
              <rect x={cx - 3} y={cz - 3} width={6} height={6} fill="#e8bc58" />
              <circle cx={kx} cy={kz} r={2.5} fill="#ff6060" />
              {cv?.marks.map((m, i) => {
                const [mx, mz] = sc(m.x, m.z);
                return m.k === "t" ? (
                  <circle
                    key={i}
                    cx={mx}
                    cy={mz}
                    r={3.4}
                    fill="none"
                    stroke="#7fe8ff"
                    strokeWidth={1.6}
                  >
                    <animate
                      attributeName="r"
                      values="2.5;4.5;2.5"
                      dur="1.2s"
                      repeatCount="indefinite"
                    />
                  </circle>
                ) : m.k === "h" ? (
                  <rect
                    key={i}
                    x={mx - 2.5}
                    y={mz - 2.5}
                    width={5}
                    height={5}
                    rx={1}
                    fill={cv.house ? "#6ee7a0" : "#f0f0f0"}
                    stroke="#000"
                    strokeWidth={0.5}
                  />
                ) : (
                  <text
                    key={i}
                    x={mx}
                    y={mz + 3}
                    textAnchor="middle"
                    fontSize={9}
                    fontWeight={900}
                    fill="#ffd257"
                    stroke="#000"
                    strokeWidth={0.6}
                  >
                    !
                  </text>
                );
              })}
              <g transform={`translate(${px} ${pz}) rotate(${(-e.yaw * 180) / Math.PI + 180})`}>
                <path
                  d="M0,-5 L3.5,4 L0,2 L-3.5,4 Z"
                  fill="#ffffff"
                  stroke="#000"
                  strokeWidth={0.6}
                />
              </g>
            </g>
          </svg>
        )}
        <div className="flex max-w-[11rem] flex-col items-start gap-1">
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setMap((v) => ((v + 1) % 3) as 0 | 1 | 2)}
              className="flex items-center gap-1 rounded-md border border-sky-300/40 bg-ink/75 px-1.5 py-1 text-[9px] font-bold text-sky-100 active:scale-95"
            >
              <MapIcon className="size-3" />{" "}
              {L(map === 0 ? "DEKAT" : map === 1 ? "SEMBUNYI" : "PETA")}
            </button>
            <button
              type="button"
              onClick={leavePractice}
              className="flex items-center gap-1 rounded-md border border-primary-foreground/20 bg-ink/70 px-1.5 py-1 text-[9px] font-bold text-primary-foreground/80 active:scale-95"
            >
              <LogOut className="size-3" /> {L("KELUAR")}
            </button>
          </div>
          {cv?.quest && (
            <div className="pointer-events-none rounded-lg border border-[#7fe8ff]/35 bg-ink/80 px-2 py-1 text-[9px] leading-tight text-primary-foreground shadow">
              <p className="flex items-center gap-1 font-black text-[#7fe8ff]">
                <ScrollText className="size-3" /> {L(cv.quest.name)}{" "}
                {cv.quest.back ? "" : `${cv.quest.i}/${cv.quest.n}`}
              </p>
              <p className="mt-0.5 font-bold text-primary-foreground">{L(cv.quest.label)}</p>
              <p className="text-primary-foreground/75">{L(cv.quest.hint)}</p>
              {!cv.work && (
                <p className="mt-0.5 flex items-center gap-1 font-black tabular-nums text-[#7fe8ff]">
                  <GuideArrow deg={relDeg(cv.quest.dir, e.yaw)} /> {Math.round(cv.quest.dist)} m
                </p>
              )}
            </div>
          )}
          {!cv?.quest && cv?.guide && cv.wanted === 0 && (
            <div className="pointer-events-none flex items-center gap-1 rounded-lg border border-[#ffd257]/35 bg-ink/75 px-2 py-1 text-[9px] font-bold leading-tight text-[#ffe08a] shadow">
              <GuideArrow deg={relDeg(cv.guide.dir, e.yaw)} />
              {/* REVISI v34: teks penunjuk tempat tampil sekilas saat tujuan berganti, lalu tinggal panah + jarak */}
              <span>
                {(guideOn || cv.summon) && (
                  <>
                    {L(cv.summon ? "Dipanggil Raja — temui" : "Cari kerja (tanda ! emas):")}{" "}
                    {L(cv.guide.name)} ·{" "}
                  </>
                )}
                <span className="tabular-nums">{Math.round(cv.guide.dist)} m</span>
              </span>
            </div>
          )}
          {cv?.chase && (
            <div
              className={`pointer-events-none rounded-lg border px-2 py-1 text-[9px] font-black leading-tight shadow ${cv.chase.seen ? "border-red-300/70 bg-red-950/85 text-red-100" : "border-emerald-300/60 bg-emerald-950/80 text-emerald-100"}`}
            >
              {cv.chase.n > 1 ? `${cv.chase.n} ${L("PRAJURIT MENGEJAR")}` : L("PENJAGA MENGEJAR")} ·{" "}
              {L(cv.chase.seen ? "TERLIHAT! LARI / SEMBUNYI" : "TERSEMBUNYI — TETAP DIAM")}
            </div>
          )}
        </div>
      </div>
      {cv?.work && (
        <div className="pointer-events-none absolute inset-x-0 top-[34%] z-30 mx-auto flex w-56 flex-col items-center gap-1">
          <span className="rounded-md bg-ink/70 px-2 py-0.5 font-display text-[11px] font-black tracking-wider text-[#dff8ff]">
            {L(cv.work.label)}
          </span>
          <div className="h-2 w-full overflow-hidden rounded-full border border-[#7fe8ff]/50 bg-ink/70">
            <div
              className="h-full bg-gradient-to-r from-[#3ac8e8] to-[#bff4ff]"
              style={{ width: `${Math.round(cv.work.k * 100)}%` }}
            />
          </div>
        </div>
      )}
      {cv?.rep && (
        <div className="pointer-events-none absolute inset-x-0 top-[22%] z-30 mx-auto w-64 rounded-xl border border-[#ffd257]/50 bg-[#1e1808]/90 p-2.5 text-[10px] text-primary-foreground shadow-2xl">
          <p className="font-display text-[11px] font-black tracking-widest text-[#ffe08a]">
            {L("REPUTASI DI URUK")}
          </p>
          <p className="mt-1">
            {L("Gelar")}: <b className="text-[#ffe08a]">{L(cv.rep.title)}</b>
          </p>
          <p>
            {L("Reputasi")}: <b>★ {cv.rep.rep}</b> · {L("Feedback baik warga")}: <b>{cv.rep.fb}</b>
          </p>
          {cv.rep.next ? (
            <>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/70">
                <div
                  className="h-full bg-[#ffd257]"
                  style={{ width: `${Math.min(100, (cv.rep.rep / cv.rep.next.rep) * 100)}%` }}
                />
              </div>
              <p className="mt-0.5 text-primary-foreground/80">
                {cv.rep.summon
                  ? L("Raja Gilgamesh memanggilmu! Pilih MENGHADAP RAJA.")
                  : `${L("Prestasi berikut")}: ${L(cv.rep.next.title)} (★ ${cv.rep.next.rep}) — ${L("hadiah Raja")} ${cv.rep.next.gold} shekel`}
              </p>
            </>
          ) : (
            <p className="mt-0.5 text-[#ffe08a]">{L("Semua prestasi sudah diraih!")}</p>
          )}
        </div>
      )}
      {/* REVISI v32: penghuni terdekat — pekerjaan & kegiatannya (jadwal harian) */}
      {/* REVISI v34: dulu -translate-y-full di atas kartu yang sudah di tepi atas → kartu terdorong KELUAR layar
          ("terlalu ke atas"); kini kecil, di bawah baris dialog, tampil sekilas saat penghuni terdekat berganti */}
      {cv?.near && !cv.rel && (
        <div className={`explore-near pointer-events-none absolute inset-x-0 z-30 mx-auto w-max max-w-[13rem] rounded-md border border-[#ffd27a]/35 bg-[#1f160b]/70 px-2 py-0.5 text-center text-[9px] leading-tight text-primary-foreground shadow transition-opacity duration-500 ${nearOn ? "opacity-100" : "opacity-0"}`}>
          <p className="font-display font-black tracking-wider text-[#ffe08a]">{cv.near.name}</p>
          <p className="text-primary-foreground/80">
            {L(cv.near.role)} · {L(cv.near.doing)}
          </p>
        </div>
      )}
      {/* REVISI v30: status hubungan target terdekat — kartu kecil di atas tombol aksi (landscape HP) */}
      {cv?.rel && (relOn || socialOpen) && (
        <div className="explore-rel pointer-events-none absolute inset-x-0 z-30 mx-auto w-48 rounded-lg border border-[#ff9ac0]/45 bg-[#2a0f1c]/80 px-2 py-1 text-[9px] leading-tight text-primary-foreground shadow-lg backdrop-blur-sm">
          <p className="flex items-center justify-between font-display font-black tracking-wider">
            <span className="text-[#ffd0e0]">{cv.rel.name}</span>
            <span className={cv.rel.dating ? "text-[#ff7aa8]" : "text-primary-foreground/80"}>
              {cv.rel.dating ? "♥ " : ""}
              {L(cv.rel.stage)}
            </span>
          </p>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/70">
            <div
              className="h-full bg-gradient-to-r from-[#ff7aa8] to-[#ffd0e0]"
              style={{ width: `${cv.rel.next ? Math.min(100, (cv.rel.p / cv.rel.next) * 100) : 100}%` }}
            />
          </div>
          <p className="mt-0.5 text-[9px] text-primary-foreground/70">
            {L("Kepercayaan")} {cv.rel.p}
            {cv.rel.next ? ` / ${cv.rel.next}` : ""}
            {cv.rel.mood === "shy" ? " · (tersipu)" : cv.rel.mood === "refuse" ? " · (menolak sopan)" : cv.rel.mood === "love" ? " · ♥" : ""}
          </p>
          <p className="text-[9px] text-[#ffd0e0]/80">
            🎁 {cv.rel.likes ? `${L("Suka")}: ${L(cv.rel.likes)}` : L("Ngobrol dulu untuk tahu kesukaannya")}
          </p>
        </div>
      )}
      {/* REVISI v30: daftar hubungan ringkas (tombol ♥ kecil) */}
      {cv && cv.rels.length > 0 && !cv.home && (
        <button
          type="button"
          aria-label={L("Daftar hubungan")}
          onPointerDown={(ev) => {
            ev.preventDefault();
            setRelOpen((v) => !v);
          }}
          className="explore-relbtn pointer-events-auto absolute z-30 rounded-full border border-[#ff9ac0]/60 bg-[#2a0f1c]/80 px-2 py-1 font-display text-[10px] font-black text-[#ffd0e0] shadow-md active:scale-95"
        >
          ♥ {cv.rels.filter((r) => r.dating).length}/{cv.rels.length}
        </button>
      )}
      {relOpen && cv && cv.rels.length > 0 && (
        <div
          className="pointer-events-auto absolute inset-x-0 top-[16%] z-40 mx-auto max-h-[60vh] w-64 overflow-y-auto rounded-xl border border-[#ff9ac0]/50 bg-[#1c0a14]/92 p-2.5 text-[10px] text-primary-foreground shadow-2xl"
          onPointerDown={() => setRelOpen(false)}
        >
          <p className="font-display text-[11px] font-black tracking-widest text-[#ffd0e0]">{L("HUBUNGAN DI URUK")}</p>
          {cv.rels.map((r) => (
            <div key={r.id} className="mt-1.5">
              <p className="flex justify-between">
                <b>{r.name}</b>
                <span className={r.dating ? "text-[#ff7aa8]" : "text-primary-foreground/75"}>
                  {r.dating ? "♥ " : ""}
                  {L(r.stage)} · {r.p}
                </span>
              </p>
              <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-ink/70">
                <div className="h-full bg-[#ff7aa8]" style={{ width: `${r.next ? Math.min(100, (r.p / r.next) * 100) : 100}%` }} />
              </div>
              <p className="mt-0.5 text-[9px] text-[#ffd0e0]/75">
                🎁 {r.likes ? `${L("Suka")}: ${L(r.likes)}` : L("Kesukaan belum diketahui")}
              </p>
            </div>
          ))}
          <p className="mt-2 text-[9px] text-primary-foreground/55">{L("Ketuk untuk menutup · tersimpan otomatis di perangkat")}</p>
        </div>
      )}
      {/* tombol aksi kontekstual: di tengah bawah, di atas bar HP — tidak menutupi joystick (kiri) & tombol skill (kanan) */}
      {/* REVISI v31 (HP LANDSCAPE): tombol sosial dilipat ke satu chip "♥ SOSIAL" bila bersamaan dengan tombol
          kota/quest/istana → area tombol tidak penuh; maksimal ±2 baris dan bisa digulir */}
      {cv && cv.options.length > 0 && (
        <div className="explore-acts pointer-events-auto absolute inset-x-0 z-30 mx-auto flex max-h-[22vh] max-w-[46vw] flex-wrap justify-center gap-1.5 overflow-y-auto">
          {(() => {
            const rom = cv.options.filter((o) => o.id.startsWith("rom:")),
              other = cv.options.filter((o) => !o.id.startsWith("rom:"));
            if (!rom.length || !other.length) return null;
            return (
              <button
                key="__social"
                type="button"
                onPointerDown={(ev) => {
                  ev.preventDefault();
                  setSocialOpen((v) => !v);
                }}
                className="rounded-full border border-[#ff9ac0]/70 bg-[#4a1430]/85 px-3 py-1.5 font-display text-[10px] font-black tracking-wider text-[#ffe0ec] shadow-lg active:scale-95"
              >
                {socialOpen ? `← ${L("KEMBALI")}` : `♥ ${L("SOSIAL")} (${rom.length})`}
              </button>
            );
          })()}
          {cv.options
            .filter((o) => {
              const mixed = cv.options.some((x) => x.id.startsWith("rom:")) && cv.options.some((x) => !x.id.startsWith("rom:"));
              if (!mixed) return true;
              return socialOpen ? o.id.startsWith("rom:") : !o.id.startsWith("rom:");
            })
            .map((o) => (
            <button
              key={o.id + o.label}
              type="button"
              disabled={o.id === "none"}
              onPointerDown={(ev) => {
                ev.preventDefault();
                practiceCivic(o.id);
              }}
              className={`rounded-full border px-3 py-1.5 font-display text-[10px] font-black tracking-wider shadow-lg active:scale-95 disabled:opacity-60 ${o.id === "steal" ? "border-red-300/70 bg-red-900/80 text-red-50" : o.id.startsWith("quest") ? "border-[#7fe8ff]/70 bg-[#0a3a4a]/85 text-[#dff8ff]" : o.id.startsWith("rom:") ? "border-[#ff9ac0]/70 bg-[#4a1430]/85 text-[#ffe0ec]" : "border-[#ffd257]/70 bg-[#4a360a]/85 text-[#ffe08a]"}`}
            >
              {L(o.label)}
            </button>
          ))}
        </div>
      )}
      {/* tidur: layar meredup; hukuman: rona warna penghukum */}
      {cv?.mode === "sleep" && (
        <div
          className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-black/85 font-display text-2xl font-black tracking-[0.4em] text-primary-foreground/70"
          style={{ animation: "exSleep 5.5s ease-in-out" }}
        >
          Z z z
        </div>
      )}
      {/* REVISI v28: layar transisi singkat (±0,8 dtk) saat masuk / keluar rumah */}
      {cv?.fade && (
        <div
          className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-black font-display text-sm font-black tracking-[0.35em] text-[#ffe08a]/80 uppercase"
          style={{ opacity: cv.fade.k }}
        >
          {L(cv.fade.text)}
        </div>
      )}
      {cv?.punish && cv.punish !== "guard" && (
        <div
          className={`pointer-events-none absolute inset-0 z-10 ${cv.punish === "enkidu" ? "bg-emerald-400/10" : "bg-[#ffd257]/12"}`}
        />
      )}
      <style>{"@keyframes exSleep{0%,30%{opacity:0}45%,75%{opacity:1}100%{opacity:0}}"}</style>
    </>
  );
}
let _mapRiverAt: [string, number, number, number] = ["", NaN, NaN, NaN];
/** sungai pada peta dekat (berpusat di pemain) — dihitung ulang hanya bila pemain bergeser > 6 m */
function mapRiverAt(sc: (x: number, z: number) => [number, number]) {
  const [a0, b0] = sc(0, 0);
  if (Math.abs(a0 - _mapRiverAt[1]) < 0.6 && Math.abs(b0 - _mapRiverAt[2]) < 0.6)
    return _mapRiverAt[0];
  const pts = riverPath();
  const d = pts
    .filter((_, i) => i % 2 === 0)
    .map(([x, z], i) => {
      const [a, b] = sc(x, z);
      return `${i ? "L" : "M"}${a.toFixed(1)},${b.toFixed(1)}`;
    })
    .join(" ");
  _mapRiverAt = [d, a0, b0, 0];
  return d;
}