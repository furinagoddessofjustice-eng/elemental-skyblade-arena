import { useEffect, useRef, useState, type ReactNode, type PointerEvent as RPE } from "react";
import {
  Heart,
  Mountain,
  Snowflake,
  Sparkles,
  Sun,
  Sword,
  Wind,
  Zap,
  Pause,
  Play,
  RotateCcw,
  Home,
  Trophy,
  Maximize,
  Crown,
  Link,
  type LucideIcon,
} from "lucide-react";
import { useHud } from "./store";
import { DASH, HEROES, SWITCH_CD, RIN_E, BOSS_BLESSING, KING, KING_HERO } from "./rules";
import { isKingUnlocked } from "./auth-save";
import { Lock } from "lucide-react";
import { held, input, joy } from "./input";
import { initAudio } from "./audio";
import { begin, game } from "./Game";
import { Button } from "@/components/ui/button";
import { BossTestMenu } from "./BossTestMenu";

const LOOK: { icon: LucideIcon; text: string; ring: string; bg: string; title: string }[] = [
  { icon: Snowflake, text: "text-cryo", ring: "border-cryo", bg: "bg-cryo", title: "Cryo Blade" },
  { icon: Sun, text: "text-holy", ring: "border-holy", bg: "bg-holy", title: "Holy Priestess" },
  { icon: Mountain, text: "text-obsidian", ring: "border-obsidian", bg: "bg-obsidian", title: "Obsidian Titan" },
  { icon: Zap, text: "text-electro", ring: "border-electro", bg: "bg-electro", title: "Electro Vanguard" },
  { icon: Crown, text: "text-amber-300", ring: "border-amber-400", bg: "bg-amber-400", title: "King of Heroes" },
  { icon: Wind, text: "text-emerald-400", ring: "border-emerald-400", bg: "bg-emerald-500", title: "King of Britania" },
];

const JOY_R = 46;
const RECORD_KEY = "skyfrost_offline_save_v1";

interface OfflineData {
  highestWave: number;
  lastWave: number;
}

function getOfflineData(): OfflineData {
  try {
    const raw = localStorage.getItem(RECORD_KEY);
    return raw ? JSON.parse(raw) : { highestWave: 1, lastWave: 1 };
  } catch {
    return { highestWave: 1, lastWave: 1 };
  }
}

function saveOfflineWave(wave: number) {
  try {
    const cur = getOfflineData();
    cur.lastWave = wave;
    if (wave > cur.highestWave) cur.highestWave = wave;
    localStorage.setItem(RECORD_KEY, JSON.stringify(cur));
  } catch {}
}

export function triggerLandscapeFullscreen() {
  const elem = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void>;
  };
  if (elem.requestFullscreen) {
    elem.requestFullscreen().catch(() => {});
  } else if (elem.webkitRequestFullscreen) {
    elem.webkitRequestFullscreen();
  }

  if (window.screen?.orientation && "lock" in window.screen.orientation) {
    (window.screen.orientation as any).lock("landscape").catch(() => {});
  }
}

function LandscapePrompt() {
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const checkOrientation = () => {
      const isMobile = window.innerWidth <= 900;
      const isPortrait = window.innerHeight > window.innerWidth;
      setIsPortraitMobile(isMobile && isPortrait);
    };

    checkOrientation();
    window.addEventListener("resize", checkOrientation);
    window.addEventListener("orientationchange", checkOrientation);
    return () => {
      window.removeEventListener("resize", checkOrientation);
      window.removeEventListener("orientationchange", checkOrientation);
    };
  }, []);

  if (!isPortraitMobile || dismissed) return null;

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink/90 px-6 text-center text-primary-foreground backdrop-blur-md animate-in fade-in duration-200 select-none">
      <div className="flex size-20 items-center justify-center rounded-2xl border-2 border-holy/60 bg-holy/10 shadow-[0_0_25px_rgba(255,215,0,0.25)]">
        <RotateCcw className="size-10 text-holy animate-pulse" />
      </div>
      <h2 className="mt-5 font-display text-2xl font-bold tracking-wide text-holy">
        Miringkan HP ke Landscape
      </h2>
      <p className="mt-2 max-w-xs text-xs text-primary-foreground/80 leading-relaxed">
        Gunakan kedua jempol untuk mengontrol joystick dan kombo skill dengan sudut pandang arena 3D yang lebih luas.
      </p>

      <div className="mt-6 flex w-full max-w-xs flex-col gap-3">
        <Button
          type="button"
          onClick={() => {
            triggerLandscapeFullscreen();
            setDismissed(true);
          }}
          className="rounded-xl border border-holy bg-holy/90 py-3 font-display text-sm font-bold tracking-wider text-ink shadow-lg active:scale-95"
        >
          ⚡ AKTIFKAN LAYAR PENUH
        </Button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="text-xs text-primary-foreground/60 underline hover:text-primary-foreground"
        >
          Tetap Main Mode Tegak
        </button>
      </div>
    </div>
  );
}

function Btn({
  onPress,
  onRelease,
  cd = 0,
  max = 1,
  lit = false,
  size,
  pos,
  ring,
  label,
  hint,
  children,
}: {
  onPress: () => void;
  onRelease?: () => void;
  cd?: number;
  max?: number;
  lit?: boolean;
  size: string;
  pos: string;
  ring: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  const frac = Math.min(cd / max, 1);
  const stop = (e: RPE) => {
    e.stopPropagation();
    e.preventDefault();
  };
  return (
    <Button
      variant="ghost"
      type="button"
      aria-label={label}
      onPointerDown={(e) => {
        stop(e);
        initAudio();
        onPress();
      }}
      onPointerUp={(e) => {
        stop(e);
        onRelease?.();
      }}
      onPointerLeave={() => onRelease?.()}
      onPointerCancel={() => onRelease?.()}
      onContextMenu={(e) => e.preventDefault()}
      className={`pointer-events-auto absolute ${pos} ${size} ${ring} flex touch-none items-center justify-center overflow-hidden rounded-full border-2 bg-ink/55 text-primary-foreground shadow-lg backdrop-blur-sm transition-transform active:scale-90 ${
        lit ? "ring-4 ring-primary-foreground/70" : ""
      }`}
    >
      {children}
      {cd > 0.05 && (
        <span
          className="absolute inset-0 flex items-center justify-center text-sm font-bold"
          style={{
            background: `conic-gradient(transparent ${(1 - frac) * 360}deg, oklch(0.2 0.04 265 / 0.78) 0)`,
          }}
        >
          {cd >= 1 ? Math.ceil(cd) : cd.toFixed(1)}
        </span>
      )}
      {hint && (
        <span className="absolute bottom-0.5 hidden text-[9px] font-bold tracking-wider text-primary-foreground/80 pointer-fine:block">
          {hint}
        </span>
      )}
    </Button>
  );
}

function Joystick() {
  const knob = useRef<HTMLDivElement>(null);
  const id = useRef(-1);
  const set = (e: RPE<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const l = Math.hypot(dx, dy);
    if (l > JOY_R) {
      dx *= JOY_R / l;
      dy *= JOY_R / l;
    }
    joy.x = dx / JOY_R;
    joy.y = -dy / JOY_R;
    if (knob.current) knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  const end = (e: RPE<HTMLDivElement>) => {
    if (e.pointerId !== id.current) return;
    id.current = -1;
    joy.x = joy.y = 0;
    if (knob.current) knob.current.style.transform = "";
  };
  return (
    <div
      aria-label="Joystick gerak"
      className="pointer-events-auto absolute bottom-6 left-4 flex size-36 touch-none items-center justify-center rounded-full border-2 border-primary-foreground/40 bg-ink/30 backdrop-blur-sm pointer-fine:hidden"
      onPointerDown={(e) => {
        e.stopPropagation();
        initAudio();
        id.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        set(e);
      }}
      onPointerMove={(e) => {
        if (e.pointerId === id.current) set(e);
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div
        ref={knob}
        className="size-14 rounded-full border-2 border-primary-foreground/80 bg-primary-foreground/45 shadow-lg"
      />
    </div>
  );
}

function Overlay({
  title,
  sub,
  cta,
  children,
}: {
  title: string;
  sub: string;
  cta: string;
  children?: ReactNode;
}) {
  return (
    <div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center gap-5 bg-linear-to-b from-ink/30 via-ink/55 to-ink/85 px-6 text-center text-primary-foreground">
      <p className="text-xs font-bold tracking-[0.35em] text-holy uppercase">{sub}</p>
      <h1 className="font-display text-4xl font-bold tracking-wide drop-shadow-lg sm:text-6xl">{title}</h1>
      {children}
      <Button
        variant="ghost"
        type="button"
        onClick={() => begin()}
        className="mt-2 rounded-full border-2 border-holy bg-holy/90 px-10 py-3 font-display text-lg font-bold tracking-widest text-ink shadow-xl transition-transform hover:scale-105 active:scale-95"
      >
        {cta}
      </Button>
    </div>
  );
}

function MainMenu() {
  const [data] = useState<OfflineData>(() => getOfflineData());

  const handleStart = (wave: number) => {
    initAudio();
    saveOfflineWave(wave);
    begin(wave);
  };

  return (
    <div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-between overflow-y-auto bg-linear-to-b from-ink/40 via-ink/75 to-ink/95 px-4 py-8 text-center text-primary-foreground sm:justify-center sm:gap-6">
      <div className="flex flex-col items-center gap-2 pt-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-holy/40 bg-holy/10 px-4 py-1 text-[11px] font-bold tracking-[0.3em] text-holy uppercase shadow-lg backdrop-blur-md">
          <Sparkles className="size-3.5 text-holy" />
          <span>Game Offline · Petualangan Langit</span>
          <Sparkles className="size-3.5 text-holy" />
        </div>

        <h1 className="font-display text-4xl font-black tracking-wider text-transparent drop-shadow-2xl bg-clip-text bg-gradient-to-b from-primary-foreground via-holy to-amber-300 sm:text-6xl">
          SKYFROST ARENA
        </h1>
        <p className="max-w-md text-xs font-medium tracking-wide text-primary-foreground/80 sm:text-sm">
          Taklukkan World Boss dengan kekuatan lima pahlawan abadi termasuk Sang Raja Pahlawan, Gilgamesh.
        </p>

        {data.highestWave > 1 && (
          <div className="mt-1 inline-flex items-center gap-1.5 rounded-xl border border-primary-foreground/20 bg-ink/60 px-3 py-1 text-xs text-holy/90">
            <Trophy className="size-3.5 text-holy" />
            <span>
              Rekor Tertinggi: <strong>Stage {data.highestWave}</strong>
            </span>
          </div>
        )}
      </div>

      <div className="my-auto flex w-full max-w-sm flex-col gap-3">
        {data.highestWave > 1 && (
          <Button
            variant="ghost"
            type="button"
            onClick={() => handleStart(data.lastWave || data.highestWave)}
            className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-holy bg-gradient-to-r from-amber-400 via-holy to-amber-500 py-6 font-display text-lg font-black tracking-widest text-ink shadow-[0_0_25px_rgba(251,191,36,0.4)] transition-all hover:scale-103 active:scale-97"
          >
            <Play className="size-5 fill-ink text-ink transition-transform group-hover:scale-110" />
            <span>LANJUTKAN (STAGE {data.lastWave || data.highestWave})</span>
          </Button>
        )}

        <Button
          variant="ghost"
          type="button"
          onClick={() => handleStart(1)}
          className={`flex w-full items-center justify-center gap-2 rounded-2xl border py-5 font-display text-sm font-bold tracking-widest transition-all ${
            data.highestWave > 1
              ? "border-primary-foreground/30 bg-ink/70 text-primary-foreground hover:bg-ink/90 hover:border-primary-foreground/60"
              : "border-2 border-holy bg-gradient-to-r from-amber-400 via-holy to-amber-500 py-6 text-lg font-black text-ink shadow-[0_0_25px_rgba(251,191,36,0.4)] hover:scale-103 active:scale-97"
          }`}
        >
          <Sparkles className="size-4" />
          <span>{data.highestWave > 1 ? "PETUALANGAN BARU (STAGE 1)" : "MULAI PERMAINAN"}</span>
        </Button>

        <BossTestMenu />
      </div>

      <div className="flex flex-col items-center gap-3 pb-2">
        <div className="grid w-full max-w-xl grid-cols-2 gap-2 text-left sm:grid-cols-5">
          {HEROES.map((h, i) => {
            const L = LOOK[i]!;
            const lockedHero = i === KING_HERO && !isKingUnlocked();
            return (
              <div
                key={h.name}
                className={`flex flex-col rounded-xl border ${L.ring} bg-ink/75 p-2 backdrop-blur-sm ${lockedHero ? "opacity-60" : ""}`}
              >
                <div className="flex items-center gap-1">
                  {lockedHero ? <Lock className="size-3.5 shrink-0 text-holy" /> : <L.icon className={`size-3.5 shrink-0 ${L.text}`} />}
                  <span className="truncate text-xs font-bold">{lockedHero ? "???" : h.name}</span>
                </div>
                <span className={`text-[9px] font-semibold ${L.text}`}>{lockedHero ? "Taklukkan Lantai 101" : L.title}</span>
              </div>
            );
          })}
        </div>

        <p className="hidden text-[11px] text-primary-foreground/75 pointer-fine:block">
          WASD gerak · Klik serang · E skill · Q burst · Spasi dash · 1–5 ganti hero · Mouse putar kamera
        </p>
        <p className="text-[11px] text-primary-foreground/75 pointer-fine:hidden">
          Joystick kiri gerak · Tombol kanan serang · Sentuh layar geser kamera
        </p>
      </div>
    </div>
  );
}

export function Hud() {
  const s = useHud();
  const [flash, setFlash] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const lastHp = useRef(s.hp);

  useEffect(() => {
    if (s.hp < lastHp.current - 1) setFlash(true);
    lastHp.current = s.hp;
  }, [s.hp]);

  useEffect(() => {
    if (!flash) return undefined;
    const t = setTimeout(() => setFlash(false), 160);
    return () => clearTimeout(t);
  }, [flash]);

  useEffect(() => {
    if (s.phase !== "playing" && !isPaused) {
      held.touch = held.mouse = false;
      document.exitPointerLock?.();
    }
  }, [s.phase, isPaused]);

  useEffect(() => {
    if (s.phase === "playing" && s.wave > 1) {
      saveOfflineWave(s.wave);
    }
  }, [s.phase, s.wave]);

  const handlePause = () => {
    initAudio();
    held.touch = held.mouse = false;
    document.exitPointerLock?.();
    game.phase = "menu";
    setIsPaused(true);
  };

  const handleResume = () => {
    initAudio();
    game.phase = "playing";
    useHud.setState({ phase: "playing" });
    setIsPaused(false);
  };

  const handleRestartWave = () => {
    initAudio();
    setIsPaused(false);
    begin(game.wave);
  };

  const handleExitToMenu = () => {
    initAudio();
    setIsPaused(false);
    game.phase = "menu";
    useHud.setState({ phase: "menu" });
  };

  if (s.phase === "menu" && !isPaused) {
    return (
      <div className="absolute inset-0">
        <LandscapePrompt />
        <MainMenu />
      </div>
    );
  }

  if (isPaused) {
    return (
      <div className="pointer-events-auto absolute inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-ink/85 px-4 text-center text-primary-foreground backdrop-blur-md">
        <div className="inline-flex items-center gap-2 rounded-full border border-holy/40 bg-holy/10 px-4 py-1 text-xs font-bold tracking-widest text-holy uppercase">
          <Pause className="size-3.5 fill-holy" />
          <span>Permainan Dijeda</span>
        </div>

        <h2 className="font-display text-4xl font-black tracking-wider text-primary-foreground sm:text-5xl">
          PAUSE
        </h2>

        <div className="rounded-2xl border border-primary-foreground/20 bg-ink/60 px-6 py-2.5 text-xs text-primary-foreground/80">
          <p>
            Pertarungan: <strong className="text-holy">Wave {s.wave}</strong> · Sisa Musuh: <strong>{s.left}</strong>
          </p>
          <p className="mt-1">
            Pahlawan: <strong>{HEROES[s.active]?.name}</strong> ({HEROES[s.active]?.element})
          </p>
        </div>

        <div className="flex w-full max-w-xs flex-col gap-2.5">
          <Button
            type="button"
            onClick={handleResume}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-holy bg-holy py-5 font-display text-base font-bold text-ink shadow-lg hover:bg-holy/90 active:scale-95"
          >
            <Play className="size-4 fill-ink" />
            <span>LANJUTKAN BERMAIN</span>
          </Button>

          <Button
            variant="outline"
            type="button"
            onClick={triggerLandscapeFullscreen}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-holy/40 bg-holy/10 py-4 font-display text-xs font-bold tracking-wider text-holy hover:bg-holy/20 active:scale-95"
          >
            <Maximize className="size-4" />
            <span>LAYAR PENUH (LANDSCAPE)</span>
          </Button>

          <Button
            variant="outline"
            type="button"
            onClick={handleRestartWave}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-primary-foreground/30 bg-ink/60 py-4 font-display text-xs font-semibold text-primary-foreground hover:bg-ink active:scale-95"
          >
            <RotateCcw className="size-4" />
            <span>ULANGI STAGE {s.wave}</span>
          </Button>

          <Button
            variant="destructive"
            type="button"
            onClick={handleExitToMenu}
            className="flex w-full items-center justify-center gap-2 rounded-xl py-4 font-display text-xs font-semibold active:scale-95"
          >
            <Home className="size-4" />
            <span>KEMBALI KE MENU UTAMA</span>
          </Button>
        </div>
      </div>
    );
  }

  if (s.phase === "dead")
    return (
      <Overlay title="Kamu Gugur" sub={`Wave ${s.wave} · ${s.kills} musuh dikalahkan`} cta="MAIN LAGI">
        {s.stacks > 0 && <p className="text-sm text-holy">Boss Slayer Ascension ×{s.stacks}</p>}
      </Overlay>
    );

  if (s.phase === "victory")
    return (
      <Overlay
        title={s.kingWin ? "Trial of Humanity Dimenangkan" : s.bossTest ? "World Boss Ditaklukkan" : "Dunia Skyfrost Selamat"}
        sub={`Stage ${s.wave} Selesai · ${s.kills} musuh dikalahkan`}
        cta="MAIN LAGI"
      >
        <BossTestMenu />
        <p className="max-w-sm text-sm text-primary-foreground/90">
          {s.kingWin
            ? <><span className="block font-display text-base italic text-holy">“{KING.text.win}”</span><span className="mt-2 block">Gilgamesh (Sovereign) kini terbuka permanen di tim-mu.</span></>
            : s.bossTest
            ? "Latihan selesai"
            : "Keempat World Boss telah ditaklukkan dan cahaya fajar kembali menyinari arena langit."}
        </p>
        {s.stacks > 0 && <p className="text-sm font-bold text-holy">Boss Slayer Ascension ×{s.stacks}</p>}
      </Overlay>
    );

  const hero = HEROES[s.active] ?? HEROES[0];
  const st = s.heroes[s.active] ?? s.heroes[0];
  const L = LOOK[s.active] ?? LOOK[0];
  if (!hero || !st || !L) return null;
  const hpFrac = Math.max(0, Math.min(1, s.hp / s.maxHp));

  return (
    <div className="pointer-events-none absolute inset-0 text-primary-foreground select-none">
      <LandscapePrompt />

      <div
        className={`absolute inset-0 bg-boss/30 transition-opacity duration-150 ${
          flash ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Kartu Status Pemain & Buff Rapi (Kiri Atas) */}
      <div className="absolute top-2 left-2 combat-status rounded-2xl border border-primary-foreground/20 bg-ink/65 p-2.5 backdrop-blur-md shadow-lg">
        <div className="flex items-baseline justify-between">
          <span className="font-display text-lg font-black tracking-wider drop-shadow">
            Wave {s.wave}
          </span>
          <span className="text-[10px] text-primary-foreground/80">
            {s.left} musuh · {s.kills} kill
          </span>
        </div>
        {s.envLabel && (
          <p className="truncate text-[10px] font-medium text-primary-foreground/70">{s.envLabel}</p>
        )}
        <div className="mt-1 flex items-center gap-2">
          <Heart className="size-3.5 shrink-0 fill-hp text-hp" />
          <div className="relative h-3 min-w-0 flex-1 overflow-hidden rounded-full border border-primary-foreground/40 bg-ink/80">
            <div
              className="h-full rounded-full bg-hp transition-[width] duration-150"
              style={{ width: `${hpFrac * 100}%` }}
            />
            <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-primary-foreground drop-shadow">
              {Math.ceil(s.hp)} / {Math.round(s.maxHp)}
            </span>
          </div>
        </div>
        <div className="mt-1 flex items-center justify-between text-xs font-bold drop-shadow">
          <span className="flex items-center gap-1.5">
            <L.icon className={`size-3.5 ${L.text}`} />
            <span>{hero.name}</span>
            <span className={L.text}>({hero.element})</span>
          </span>
          {s.stacks > 0 && (
            <span className="flex items-center gap-0.5 rounded-full bg-holy px-1.5 text-[9px] text-ink font-bold">
              <Sparkles className="size-2.5" />×{s.stacks}
            </span>
          )}
        </div>

        {/* Buff Terpadu (Covenant / Pegasus) - Rapi di Bawah Bar HP */}
        {(s.covenant > 0 || s.pegasus > 0) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-primary-foreground/15 pt-1 text-[9px] font-bold">
            {s.covenant > 0 && (
              <span className="flex items-center gap-1 text-holy drop-shadow">
                <Sparkles className="size-2.5 text-amber-300" /> CR +{RIN_E.critRate * 100}% · CDM +{RIN_E.critDamage * 100}% · {Math.ceil(s.covenant)}s
              </span>
            )}
            {s.pegasus > 0 && (
              <span className="flex items-center gap-1 text-holy drop-shadow">
                <Sun className="size-2.5 text-amber-300" /> Pegasus · {Math.ceil(s.pegasus)}s
              </span>
            )}
          </div>
        )}
      </div>

      {/* Tombol Pause (Kanan Atas Pojok) */}
      <div className="pointer-events-auto absolute top-2 right-2 z-20 flex items-center">
        <Button
          variant="ghost"
          type="button"
          aria-label="Jeda Permainan"
          onClick={handlePause}
          className="flex size-9 items-center justify-center rounded-xl border border-primary-foreground/40 bg-ink/65 p-0 text-primary-foreground backdrop-blur-sm transition-transform active:scale-90 hover:bg-ink hover:border-holy shadow-md"
        >
          <Pause className="size-4" />
        </Button>
      </div>

      {/* Party Switcher 5 Hero (Berjejer Horizontal di Kanan Atas Samping Pause, TIDAK TABRAKAN DENGAN SKILL) */}
      <div className="pointer-events-auto combat-party absolute right-13 z-10 flex flex-row items-center gap-1.5">
        {HEROES.map((h, i) => {
          const H = LOOK[i] ?? LOOK[0];
          if (!H) return null;
          const on = i === s.active;
          const lockedHero = !!s.locked[i];
          return (
            <Button
              variant="ghost"
              key={h.name}
              disabled={lockedHero}
              title={lockedHero ? "Terkunci — taklukkan Lantai 101" : h.name}
              type="button"
              aria-label={`Ganti ke ${h.name}`}
              onPointerDown={(e) => {
                e.stopPropagation();
                initAudio();
                input.switchTo = i;
              }}
              className={`relative flex size-9.5 touch-none items-center justify-center overflow-hidden rounded-xl border-2 ${
                H.ring
              } ${
                on
                  ? `${H.bg} text-ink scale-105 shadow-[0_0_12px_rgba(255,255,255,0.4)]`
                  : "bg-ink/65 text-primary-foreground"
              } shadow-md backdrop-blur-sm transition-transform active:scale-90`}
            >
              {lockedHero ? <Lock className="size-4 opacity-70" /> : <H.icon className="size-4" />}
              <span className="absolute top-0.5 left-1 text-[7px] font-black">{i + 1}</span>
              {!on && s.switchCd > 0.05 && (
                <span
                  className="absolute inset-0 bg-ink/70"
                  style={{ height: `${(s.switchCd / SWITCH_CD) * 100}%` }}
                />
              )}
            </Button>
          );
        })}
      </div>

      {s.reactions.length > 0 && <div className="absolute inset-x-0 top-[42%] flex flex-col items-center gap-1">
        {s.reactions.map((r,i)=><span key={`${r.text}-${i}`} className="text-xs font-bold text-holy drop-shadow">{r.text}</span>)}
      </div>}

      <BossTestMenu compact />

      {/* Boss Health Bar */}
      {s.boss && (
        <div className="combat-boss absolute left-1/2 -translate-x-1/2">
          <p className="text-center font-display text-xs font-bold tracking-wider text-primary-foreground drop-shadow">
            {s.boss.name.toUpperCase()} · {s.boss.lives}/{s.boss.maxLives} NYAWA
          </p>
          {s.boss.maxLives > 2 && (
            <div className="mt-1 flex justify-center gap-1" aria-label={`Bar nyawa ${s.boss.lives} dari ${s.boss.maxLives}`}>
              {Array.from({ length: s.boss.maxLives }, (_, i) => (
                <span key={i} className={`h-1.5 w-8 rounded-full border border-holy/70 ${i < (s.boss?.lives ?? 0) ? "bg-holy" : "bg-ink/70"}`} />
              ))}
            </div>
          )}
          <div className="mt-1 h-2.5 overflow-hidden rounded-full border border-primary-foreground/50 bg-ink/70">
            <div
              className="h-full bg-boss transition-[width] duration-150"
              style={{ width: `${Math.max(0, (s.boss.hp / s.boss.max) * 100)}%` }}
            />
          </div>
          <div role="progressbar" aria-label="Ketahanan boss" aria-valuenow={Math.round(s.boss.stagger/s.boss.maxStagger*100)} aria-valuemin={0} aria-valuemax={100} className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/80">
            <div className={`h-full ${s.boss.staggerT>0 ? "bg-holy" : "bg-primary-foreground"}`} style={{width:`${s.boss.staggerT>0 ? s.boss.staggerT/4.5*100 : s.boss.stagger/s.boss.maxStagger*100}%`}} />
          </div>
          {s.boss.staggerT>0 && <p className="text-center text-[10px] font-bold text-holy">BREAK · {s.boss.staggerT.toFixed(1)}s</p>}
          {s.bossWarn ? (
            <p key={s.bossWarn} className="mt-1 rounded-md border border-holy/60 bg-ink/80 px-2 py-1 text-center text-[11px] font-black tracking-wide text-holy drop-shadow animate-pulse">
              {s.bossWarn}
            </p>
          ) : s.bossAttack ? (
            <p className="mt-0.5 text-center text-[10px] font-bold text-amber-300 drop-shadow">
              {s.bossAttack}
            </p>
          ) : null}
        </div>
      )}

      {/* Dialog Gilgamesh saat break fase */}
      {s.bossLine && (
        <div
          key={s.bossLine.sub}
          className="pointer-events-none absolute inset-x-0 bottom-[24%] flex justify-center px-4 animate-in duration-300 fade-in slide-in-from-bottom-4"
        >
          <div className="relative w-full max-w-lg rounded-xl border-2 border-holy/80 bg-ink/85 px-4 pt-5 pb-3 shadow-[0_0_30px_rgba(255,60,40,0.45)] backdrop-blur-sm">
            <span className="absolute -top-3 left-4 rounded-md border border-holy bg-gradient-to-r from-amber-400 via-holy to-amber-500 px-3 py-0.5 font-display text-[11px] font-black tracking-[0.3em] text-ink">
              GILGAMESH
            </span>
            <p className="text-center font-display text-3xl font-black tracking-widest text-red-500 drop-shadow-[0_2px_10px_rgba(255,0,0,0.7)] sm:text-5xl">
              {s.bossLine.text}
            </p>
            <p className="mt-1 text-center text-xs font-bold italic text-holy sm:text-sm">“{s.bossLine.sub}”</p>
          </div>
        </div>
      )}

      {/* Banner Pengumuman */}
      {s.banner && (
        <div
          key={s.banner}
          className="absolute inset-x-0 top-[28%] animate-in text-center duration-300 fade-in zoom-in-75"
        >
          <span className="font-display text-3xl font-black tracking-widest text-holy drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] sm:text-5xl">
            {s.banner}
          </span>
        </div>
      )}

      {/* Kontrol Sentuh */}
      <Joystick />

      {/* Tombol Serang Utama */}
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

      {/* Tombol Skill E */}
      <Btn
        label={s.active === 2 && st.eT > 0 ? "Skill: Obsidian Plunge" : `Skill: ${hero.eName}`}
        hint="E"
        size="size-13"
        pos="right-[6.5rem] bottom-4"
        ring={L.ring}
        cd={s.active === 2 && st.eT > 0 ? 0 : st.eCd}
        max={hero.eCd}
        lit={st.eT > 0}
        onPress={() => (input.skill = true)}
      >
        {s.active === 2 && st.eT > 0 ? (
          <Sword className={`size-5 rotate-180 ${L.text}`} />
        ) : (
          <span className={`font-display text-lg font-black ${L.text}`}>E</span>
        )}
      </Btn>

      {/* Tombol Burst Q */}
      <Btn
        label={`Burst: ${hero.qName}`}
        hint="Q"
        size="size-15"
        pos="right-[5.5rem] bottom-[5.25rem]"
        ring={L.ring}
        cd={st.qCd}
        max={hero.qCd}
        lit={st.qT > 0}
        onPress={() => (input.burst = true)}
      >
        <L.icon className={`size-7 ${L.text}`} />
      </Btn>

      {/* Tombol Skill R (Gilgamesh Chains of Enkidu) */}
      {hero.rName && (
        <Btn
          label={`Skill: ${hero.rName}`}
          hint="R"
          size="size-13"
          pos="right-[10rem] bottom-[3.5rem]"
          ring={L.ring}
          cd={st.rCd}
          max={hero.rCd ?? 7}
          onPress={() => (input.skill2 = true)}
        >
          <Link className={`size-5 ${L.text}`} />
        </Btn>
      )}

      {/* Tombol Dash */}
      <Btn
        label="Dash"
        hint="SPASI"
        size="size-13"
        pos="right-3 bottom-[7rem]"
        ring="border-primary-foreground/60"
        cd={s.dashCd}
        max={DASH.cd}
        onPress={() => (input.dash = true)}
      >
        <Wind className="size-5" />
      </Btn>

      <p className="absolute right-[10.5rem] bottom-1.5 hidden text-[10px] text-primary-foreground/75 drop-shadow sm:block">
        {hero.eName} · {hero.qName}
      </p>
    </div>
  );
}