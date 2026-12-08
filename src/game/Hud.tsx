import { useEffect, useRef, useState, type ReactNode, type PointerEvent as RPE } from "react";
import {
  Crown,
  Heart,
  Link,
  Maximize,
  Mountain,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Smartphone,
  Snowflake,
  Sparkles,
  Sun,
  Sword,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from "lucide-react";
import { useGameStore } from "./store";
import { input } from "./input";
import { initAudio, isMuted, toggleMute } from "./audio";
import { begin } from "./Game";
import {
  ANA_LANCE_LIFESTEAL,
  ANA_Q,
  BOSS_BLESSING,
  CAP_Q,
  DASH,
  HEROES,
  RIN_E,
  SWITCH_CD,
} from "./rules";
import { Button } from "@/components/ui/button";
import { BossTestMenu } from "./BossTestMenu";

const LOOK = [
  {
    ring: "border-cryo",
    bg: "bg-cryo",
    text: "text-cryo",
    icon: Snowflake,
    title: "Cryo Sovereign",
  },
  {
    ring: "border-holy",
    bg: "bg-holy",
    text: "text-holy",
    icon: Sun,
    title: "Dawn Light",
  },
  {
    ring: "border-obsidian",
    bg: "bg-obsidian",
    text: "text-obsidian",
    icon: Mountain,
    title: "Obsidian Core",
  },
  {
    ring: "border-electro",
    bg: "bg-electro",
    text: "text-electro",
    icon: Zap,
    title: "Electro Jester",
  },
  {
    ring: "border-amber-400",
    bg: "bg-amber-400",
    text: "text-amber-300",
    icon: Crown,
    title: "King of Heroes",
  },
];

const JOY_R = 48;
const RECORD_KEY = "skyfrost_offline_save_v1";

interface OfflineData {
  highestWave: number;
  lastWave: number;
}

function getOfflineData(): OfflineData {
  try {
    const raw = localStorage.getItem(RECORD_KEY);
    if (!raw) return { highestWave: 1, lastWave: 1 };
    const parsed = JSON.parse(raw);
    return {
      highestWave: Number(parsed.highestWave) || 1,
      lastWave: Number(parsed.lastWave) || 1,
    };
  } catch {
    return { highestWave: 1, lastWave: 1 };
  }
}

function saveOfflineWave(wave: number) {
  try {
    const prev = getOfflineData();
    const updated: OfflineData = {
      highestWave: Math.max(prev.highestWave, wave),
      lastWave: wave,
    };
    localStorage.setItem(RECORD_KEY, JSON.stringify(updated));
  } catch {
    // Abaikan jika localStorage tidak aktif
  }
}

async function triggerLandscapeFullscreen() {
  try {
    const el = document.documentElement;
    if (el.requestFullscreen) {
      await el.requestFullscreen();
    } else if ((el as any).webkitRequestFullscreen) {
      await (el as any).webkitRequestFullscreen();
    }

    if (screen.orientation && (screen.orientation as any).lock) {
      await (screen.orientation as any).lock("landscape").catch(() => {});
    }
  } catch {
    // Mode layar penuh tidak diizinkan di browser tertentu
  }
}

function LandscapePrompt() {
  const [isPortrait, setIsPortrait] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    function checkOrientation() {
      const portrait = window.innerWidth <= 900 && window.innerHeight > window.innerWidth;
      setIsPortrait(portrait);
    }
    checkOrientation();
    window.addEventListener("resize", checkOrientation);
    window.addEventListener("orientationchange", checkOrientation);
    return () => {
      window.removeEventListener("resize", checkOrientation);
      window.removeEventListener("orientationchange", checkOrientation);
    };
  }, []);

  if (!isPortrait || dismissed) return null;

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 p-6 text-center text-primary-foreground backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative mb-4 flex size-20 items-center justify-center rounded-3xl border border-holy/40 bg-ink/80 shadow-2xl">
        <Smartphone className="size-10 animate-bounce text-holy" />
        <RotateCcw className="absolute size-14 animate-spin text-holy/30 [animation-duration:8s]" />
      </div>

      <h3 className="font-display text-xl font-black tracking-wide text-holy sm:text-2xl">
        Miringkan HP ke Landscape
      </h3>
      <p className="mt-2 max-w-xs text-xs text-muted-foreground sm:text-sm">
        Untuk pengalaman hack-and-slash terbaik dengan dua jempol, putar HP-mu ke posisi mendatar.
      </p>

      <div className="mt-6 flex flex-col gap-2.5 w-full max-w-xs">
        <Button
          type="button"
          onClick={() => {
            triggerLandscapeFullscreen();
            setDismissed(true);
          }}
          className="h-11 w-full rounded-xl bg-gradient-to-r from-amber-400 to-amber-600 font-display font-bold text-ink shadow-lg shadow-amber-500/25 active:scale-95"
        >
          <Maximize className="mr-2 size-4" /> AKTIFKAN LAYAR PENUH
        </Button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="text-xs text-muted-foreground/80 hover:text-primary-foreground underline py-1"
        >
          Tetap Main Mode Tegak
        </button>
      </div>
    </div>
  );
}

function Btn({
  label,
  hint,
  size,
  pos,
  ring,
  cd = 0,
  max = 1,
  lit = false,
  children,
  onPress,
  onRelease,
}: {
  label: string;
  hint?: string;
  size: string;
  pos: string;
  ring: string;
  cd?: number;
  max?: number;
  lit?: boolean;
  children: ReactNode;
  onPress?: () => void;
  onRelease?: () => void;
}) {
  const f = max > 0 ? Math.max(0, Math.min(1, cd / max)) : 0;
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        initAudio();
        onPress?.();
      }}
      onPointerUp={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onRelease?.();
      }}
      onPointerCancel={onRelease}
      className={`pointer-events-auto absolute ${pos} ${size} touch-none select-none rounded-full border-2 ${ring} ${lit ? "bg-holy/30 shadow-[0_0_24px_rgba(251,191,36,0.65)]" : "bg-ink/75"} flex items-center justify-center overflow-hidden text-primary-foreground shadow-2xl backdrop-blur-md transition-transform active:scale-90`}
    >
      {children}
      {f > 0.001 && (
        <span
          className="pointer-events-none absolute inset-0 bg-ink/70"
          style={{ height: `${f * 100}%` }}
        />
      )}
      {hint && (
        <span className="absolute bottom-0.5 hidden text-[9px] font-bold tracking-wider text-primary-foreground/80 pointer-fine:block">
          {hint}
        </span>
      )}
    </button>
  );
}

function Joystick() {
  const ref = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const touchId = useRef<number | null>(null);

  const start = (e: RPE) => {
    if (touchId.current !== null) return;
    touchId.current = e.pointerId;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    move(e);
  };

  const move = (e: RPE) => {
    if (touchId.current !== e.pointerId || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > JOY_R) {
      dx = (dx / len) * JOY_R;
      dy = (dy / len) * JOY_R;
    }
    setKnob({ x: dx, y: dy });
    input.joyX = dx / JOY_R;
    input.joyY = dy / JOY_R;
  };

  const end = (e: RPE) => {
    if (touchId.current !== e.pointerId) return;
    touchId.current = null;
    setKnob({ x: 0, y: 0 });
    input.joyX = 0;
    input.joyY = 0;
  };

  return (
    <div
      ref={ref}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      className="pointer-events-auto absolute bottom-6 left-4 flex size-36 touch-none items-center justify-center rounded-full border-2 border-primary-foreground/40 bg-ink/30 backdrop-blur-sm pointer-fine:hidden"
    >
      <div
        className="size-16 rounded-full border border-primary-foreground/60 bg-ink/75 shadow-lg transition-transform"
        style={{ transform: `translate3d(${knob.x}px, ${knob.y}px, 0)` }}
      />
    </div>
  );
}

function Overlay({ title, sub, act, on }: { title: string; sub?: string; act: string; on: () => void }) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex flex-col items-center justify-center bg-black/85 p-4 text-center backdrop-blur-md animate-in fade-in duration-300">
      <h2 className="font-display text-4xl font-extrabold tracking-wider text-primary-foreground drop-shadow sm:text-6xl">
        {title}
      </h2>
      {sub && <p className="mt-3 max-w-md text-sm text-muted-foreground sm:text-base">{sub}</p>}
      <Button
        variant="ghost"
        type="button"
        onClick={() => {
          initAudio();
          on();
        }}
        className="mt-8 rounded-full border-2 border-holy bg-holy/20 px-10 py-6 font-display text-lg font-bold tracking-widest text-primary-foreground shadow-2xl transition-transform hover:scale-105 hover:bg-holy hover:text-ink active:scale-95"
      >
        {act}
      </Button>
    </div>
  );
}

function MainMenu() {
  const [offline, setOffline] = useState<OfflineData>({ highestWave: 1, lastWave: 1 });

  useEffect(() => {
    setOffline(getOfflineData());
  }, []);

  const handleStart = (wave: number) => {
    initAudio();
    triggerLandscapeFullscreen();
    begin(wave);
  };

  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex flex-col items-center justify-between overflow-y-auto bg-gradient-to-b from-ink/95 via-ink/80 to-ink/95 p-6 backdrop-blur-md">
      <LandscapePrompt />

      <div className="w-full max-w-xl text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-holy/40 bg-holy/10 px-4 py-1 text-xs font-bold tracking-widest text-holy shadow-inner">
          <Sparkles className="size-3.5" /> ARENA PETUALANGAN OFFLINE
        </div>

        <h1 className="mt-4 font-display text-4xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 via-amber-200 to-amber-400 drop-shadow-[0_2px_12px_rgba(251,191,36,0.3)] sm:text-6xl">
          SKYFROST ARENA
        </h1>
        <p className="mt-2 text-xs text-muted-foreground sm:text-sm">
          Bertarung dengan 5 Pahlawan termasuk Sang Raja Gilgamesh. Progres otomatis tersimpan di perangkatmu.
        </p>
      </div>

      <div className="my-6 w-full max-w-sm rounded-3xl border border-primary-foreground/20 bg-ink/80 p-6 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-primary-foreground/10 pb-4">
          <div>
            <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Rekor Tertinggi</p>
            <p className="font-display text-2xl font-black text-holy">Wave {offline.highestWave}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Progres Terakhir</p>
            <p className="font-display text-base font-bold text-primary-foreground">Wave {offline.lastWave}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          {offline.lastWave > 1 && (
            <Button
              type="button"
              onClick={() => handleStart(offline.lastWave)}
              className="h-14 w-full rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 font-display text-base font-bold text-ink shadow-lg shadow-amber-500/30 transition-transform active:scale-95 hover:brightness-110"
            >
              <Play className="mr-2 size-5 fill-current" /> LANJUTKAN (WAVE {offline.lastWave})
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => handleStart(1)}
            className="h-12 w-full rounded-2xl border-primary-foreground/30 bg-ink/50 font-display text-sm font-bold text-primary-foreground transition-transform active:scale-95 hover:bg-ink/80"
          >
            PETUALANGAN BARU (WAVE 1)
          </Button>
        </div>

        <div className="mt-5 pt-3 border-t border-primary-foreground/10 flex justify-center">
          <BossTestMenu />
        </div>
      </div>

      <div className="w-full max-w-2xl text-center">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {HEROES.map((h, i) => {
            const H = LOOK[i] ?? LOOK[0]!;
            return (
              <div
                key={h.name}
                className="flex items-center gap-2 rounded-xl border border-primary-foreground/15 bg-ink/60 p-2 text-left"
              >
                <div className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${H.bg} text-ink font-bold`}>
                  <H.icon className="size-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-primary-foreground">{h.name}</p>
                  <p className={`text-[10px] ${H.text}`}>{h.element}</p>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-4 text-[11px] text-muted-foreground/75">
          Gunakan tombol joystick di kiri untuk bergerak · Tombol kanan untuk jurus · Tombol 1–5 untuk bertukar hero.
        </p>
      </div>
    </div>
  );
}

export function Hud() {
  const s = useGameStore();
  const held = input;
  const [muted, setMuted] = useState(isMuted());
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (s.phase === "playing" && s.wave > 1) {
      saveOfflineWave(s.wave);
    }
  }, [s.wave, s.phase]);

  const toggleSound = () => {
    setMuted(toggleMute());
  };

  const handlePause = () => {
    initAudio();
    setIsPaused(true);
    input.joyX = 0;
    input.joyY = 0;
  };

  const handleResume = () => {
    initAudio();
    setIsPaused(false);
  };

  const handleRestart = () => {
    setIsPaused(false);
    begin(1);
  };

  const handleQuitToMenu = () => {
    setIsPaused(false);
    useGameStore.setState({ phase: "menu" });
  };

  if (s.phase === "menu") return <MainMenu />;
  if (s.phase === "dead") {
    return (
      <Overlay
        title="GUGUR"
        sub={`Kamu bertahan hingga Wave ${s.wave} dengan ${s.kills} monster dikalahkan.`}
        act="COBA LAGI"
        on={() => begin(s.wave)}
      />
    );
  }
  if (s.phase === "victory") {
    return (
      <Overlay
        title="KEMENANGAN MUTLAK"
        sub="Seluruh 100 Wave dan Penguasa Dunia telah kamu taklukkan!"
        act="MAIN LAGI"
        on={() => begin(1)}
      />
    );
  }

  const hero = HEROES[s.active] ?? HEROES[0]!;
  const L = LOOK[s.active] ?? LOOK[0]!;
  const st = s.party[s.active] ?? { hp: 1, maxHp: 1, eCd: 0, qCd: 0, rCd: 0, eT: 0, qT: 0 };

  return (
    <div className="pointer-events-none fixed inset-0 select-none overflow-hidden font-body">
      <LandscapePrompt />

      {/* MODAL PAUSE */}
      {isPaused && (
        <div className="pointer-events-auto absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/85 p-4 text-center backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-xs rounded-3xl border border-primary-foreground/20 bg-ink/90 p-6 shadow-2xl">
            <h3 className="font-display text-2xl font-black tracking-wider text-holy">PERMAINAN JEDA</h3>
            <p className="mt-1 text-xs text-muted-foreground">Wave {s.wave} · {s.kills} Musuh Tumbang</p>

            <div className="mt-6 flex flex-col gap-2.5">
              <Button
                type="button"
                onClick={handleResume}
                className="h-11 rounded-xl bg-holy font-display font-bold text-ink shadow-lg shadow-holy/20 active:scale-95"
              >
                <Play className="mr-2 size-4 fill-current" /> LANJUTKAN
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={triggerLandscapeFullscreen}
                className="h-10 rounded-xl border-primary-foreground/30 bg-ink/50 text-xs font-bold text-primary-foreground active:scale-95"
              >
                <Maximize className="mr-2 size-3.5" /> Layar Penuh (Landscape)
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleRestart}
                className="h-10 rounded-xl border-primary-foreground/30 bg-ink/50 text-xs font-bold text-primary-foreground active:scale-95"
              >
                <RotateCcw className="mr-2 size-3.5" /> Ulangi Stage Ini
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleQuitToMenu}
                className="h-10 rounded-xl font-display text-xs font-bold active:scale-95"
              >
                Kembali ke Menu Utama
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Kartu HP & Wave Pemain (Buff Disatukan di Dalam Kartu, Tidak Menumpuk) */}
      <div className="pointer-events-none absolute top-2 left-2 z-10 flex w-60 flex-col rounded-2xl border border-primary-foreground/30 bg-ink/80 p-3 shadow-xl backdrop-blur-md sm:w-72">
        <div className="flex items-baseline justify-between">
          <p className="font-display text-lg font-black tracking-wider text-primary-foreground drop-shadow">
            WAVE {s.wave}
          </p>
          <span className="text-[10px] text-muted-foreground">{s.alive} musuh · {s.kills} kill</span>
        </div>
        <p className="text-[10px] text-muted-foreground/90">{s.weather}</p>
        <div className="mt-1 h-2.5 overflow-hidden rounded-full border border-primary-foreground/40 bg-ink/80">
          <div className="h-full bg-hp transition-[width] duration-150" style={{ width: `${(s.hp / s.maxHp) * 100}%` }} />
        </div>
        <div className="mt-1 flex items-center justify-between text-[11px] font-bold text-primary-foreground">
          <span className="flex items-center gap-1">
            <L.icon className="size-3" /> {hero.name} <span className={L.text}>{hero.element}</span>
          </span>
          <span className="text-[10px] text-muted-foreground">{Math.ceil(s.hp)} / {s.maxHp}</span>
        </div>

        {/* BUFF AKTIF (Rinnedottir Covenant / Pegasus) - RAPI DI BAWAH KARTU */}
        {(s.covenant > 0 || s.pegasus > 0) && (
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-primary-foreground/20 pt-1.5 text-[10px] font-bold">
            {s.covenant > 0 && (
              <span className="flex items-center gap-1 text-holy drop-shadow">
                <Sparkles className="size-3 text-amber-300" /> CR +{RIN_E.critRate * 100}% · CDM +{RIN_E.critDamage * 100}% · {Math.ceil(s.covenant)}s <Heart className="size-3 text-hp" />
              </span>
            )}
            {s.pegasus > 0 && (
              <span className="flex items-center gap-1 text-holy drop-shadow">
                <Sun className="size-3 text-amber-300" /> Pegasus · {Math.ceil(s.pegasus)}s
              </span>
            )}
          </div>
        )}
      </div>

      {/* Bilah Boss Bar */}
      {s.boss && (
        <div className="absolute top-2 right-24 left-64 sm:top-4 sm:right-auto sm:left-1/2 sm:w-[420px] sm:-translate-x-1/2">
          <p className="text-center font-display text-sm font-bold text-primary-foreground drop-shadow">{s.boss.name.toUpperCase()}</p>
          <div className="h-3 overflow-hidden rounded-full border border-primary-foreground/50 bg-ink/60">
            <div className="h-full bg-boss transition-[width] duration-150" style={{ width: `${Math.max(0, (s.boss.hp / s.boss.max) * 100)}%` }} />
          </div>
          {s.bossAttack && <p className="mt-1 text-center text-[10px] font-bold text-primary-foreground">{s.bossAttack}</p>}
        </div>
      )}

      {s.banner && (
        <div key={s.banner} className="absolute inset-x-0 top-[26%] animate-in text-center duration-300 fade-in zoom-in-75">
          <span className="font-display text-3xl font-bold tracking-widest text-holy drop-shadow-[0_2px_6px_rgba(0,0,0,0.7)] sm:text-5xl">{s.banner}</span>
        </div>
      )}

      {/* BILAH KANAN ATAS: 5 Hero Switcher Berjajar Rapi + Tombol Pause */}
      <div className="pointer-events-auto absolute top-2 right-2 z-20 flex items-center gap-1.5">
        <div className="flex flex-row gap-1 sm:gap-1.5">
          {HEROES.map((h, i) => {
            const H = LOOK[i] ?? LOOK[0]!;
            const on = i === s.active;
            return (
              <Button
                variant="ghost"
                key={h.name}
                type="button"
                aria-label={`Ganti ke ${h.name}`}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  initAudio();
                  input.switchTo = i;
                }}
                className={`pointer-events-auto relative flex size-9 touch-none items-center justify-center overflow-hidden rounded-xl border-2 ${H.ring} ${on ? `${H.bg} text-ink scale-105` : "bg-ink/70 text-primary-foreground"} shadow-lg backdrop-blur-sm transition-transform active:scale-95 sm:size-10`}
              >
                <H.icon className="size-4 sm:size-5" />
                <span className="absolute top-0 left-0.5 text-[8px] font-bold">{i + 1}</span>
                {!on && s.switchCd > 0.05 && (
                  <span className="absolute inset-0 bg-ink/60" style={{ height: `${(s.switchCd / SWITCH_CD) * 100}%` }} />
                )}
              </Button>
            );
          })}
        </div>

        <Button
          variant="ghost"
          type="button"
          aria-label="Jeda Permainan"
          onClick={handlePause}
          className="flex size-9 items-center justify-center rounded-xl border border-primary-foreground/40 bg-ink/70 p-0 text-primary-foreground backdrop-blur-sm transition-transform active:scale-90 hover:bg-ink/90 hover:border-holy sm:size-10"
        >
          <Pause className="size-4" />
        </Button>
      </div>

      {/* Kontrol Joystick */}
      <Joystick />

      {/* TOMBOL AKSI & SKILL (Layout Busur Ergonomis, Bersih dari Benturan) */}
      <Btn
        label="Serang"
        hint="KLIK"
        size="size-20"
        pos="right-4 bottom-5"
        ring="border-primary-foreground/80"
        onPress={() => (held.touch = true)}
        onRelease={() => (held.touch = false)}
      >
        <Sword className="size-9" />
      </Btn>

      <Btn
        label={s.active === 2 && st.eT > 0 ? "Skill: Obsidian Plunge" : `Skill: ${hero.eName}`}
        hint="E"
        size="size-13"
        pos="right-[6.25rem] bottom-4"
        ring={L.ring}
        cd={s.active === 2 && st.eT > 0 ? 0 : st.eCd}
        max={hero.eCd}
        lit={st.eT > 0}
        onPress={() => (input.skill = true)}
      >
        {s.active === 2 && st.eT > 0 ? (
          <Sword className={`size-5 rotate-180 ${L.text}`} />
        ) : (
          <span className={`font-display text-lg font-bold ${L.text}`}>E</span>
        )}
      </Btn>

      <Btn
        label={`Burst: ${hero.qName}`}
        hint="Q"
        size="size-15"
        pos="right-[5.75rem] bottom-[5.25rem]"
        ring={L.ring}
        cd={st.qCd}
        max={hero.qCd}
        lit={st.qT > 0}
        onPress={() => (input.burst = true)}
      >
        <L.icon className={`size-7 ${L.text}`} />
      </Btn>

      {hero.rName && (
        <Btn
          label={`Skill: ${hero.rName}`}
          hint="R"
          size="size-13"
          pos="right-[10rem] bottom-4"
          ring={L.ring}
          cd={st.rCd}
          max={hero.rCd ?? 7}
          onPress={() => (input.skill2 = true)}
        >
          <Link className={`size-5 ${L.text}`} />
        </Btn>
      )}

      <Btn
        label="Dash"
        hint="SPASI"
        size="size-13"
        pos="right-4 bottom-[6.5rem]"
        ring="border-primary-foreground/60"
        cd={s.dashCd}
        max={DASH.cd}
        onPress={() => (input.dash = true)}
      >
        <Wind className="size-5" />
      </Btn>
    </div>
  );
}
