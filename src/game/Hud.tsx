import { getActivePlayer, loginOrRegister, logoutPlayer, type PlayerAccount } from "./auth-save";
import { useEffect, useRef, useState, type ReactNode, type PointerEvent as RPE } from "react";
import { Heart, Mountain, Snowflake, Sparkles, Sun, Sword, Wind, Zap, type LucideIcon } from "lucide-react";
import { useHud } from "./store";
import { DASH, HEROES, SWITCH_CD, RIN_E, BOSS_BLESSING } from "./rules";
import { held, input, joy } from "./input";
import { initAudio } from "./audio";
import { begin } from "./Game";
import { Button } from "@/components/ui/button";
import { BossTestMenu } from "./BossTestMenu";

const LOOK: { icon: LucideIcon; text: string; ring: string; bg: string }[] = [
  { icon: Snowflake, text: "text-cryo", ring: "border-cryo", bg: "bg-cryo" },
  { icon: Sun, text: "text-holy", ring: "border-holy", bg: "bg-holy" },
  { icon: Mountain, text: "text-obsidian", ring: "border-obsidian", bg: "bg-obsidian" },
  { icon: Zap, text: "text-electro", ring: "border-electro", bg: "bg-electro" },
];
const JOY_R = 46;

function Btn({ onPress, onRelease, cd = 0, max = 1, lit = false, size, pos, ring, label, hint, children }: {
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
    <Button variant="ghost"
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
      className={`pointer-events-auto absolute ${pos} ${size} ${ring} flex touch-none items-center justify-center overflow-hidden rounded-full border-2 bg-ink/55 text-primary-foreground shadow-lg backdrop-blur-sm transition-transform active:scale-90 ${lit ? "ring-4 ring-primary-foreground/70" : ""}`}
    >
      {children}
      {cd > 0.05 && (
        <span className="absolute inset-0 flex items-center justify-center text-sm font-bold" style={{ background: `conic-gradient(transparent ${(1 - frac) * 360}deg, oklch(0.2 0.04 265 / 0.78) 0)` }}>
          {cd >= 1 ? Math.ceil(cd) : cd.toFixed(1)}
        </span>
      )}
      {hint && <span className="absolute bottom-0.5 hidden text-[9px] font-bold tracking-wider text-primary-foreground/80 pointer-fine:block">{hint}</span>}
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
      <div ref={knob} className="size-14 rounded-full border-2 border-primary-foreground/80 bg-primary-foreground/45 shadow-lg" />
    </div>
  );
}

function Overlay({ title, sub, cta, children }: { title: string; sub: string; cta: string; children?: ReactNode }) {
  return (
    <div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center gap-5 bg-linear-to-b from-ink/30 via-ink/55 to-ink/85 px-6 text-center text-primary-foreground">
      <p className="text-xs font-bold tracking-[0.35em] text-holy uppercase">{sub}</p>
      <h1 className="font-display text-4xl font-bold tracking-wide drop-shadow-lg sm:text-6xl">{title}</h1>
      {children}
      <Button variant="ghost"
        type="button"
        onClick={begin}
        className="mt-2 rounded-full border-2 border-holy bg-holy/90 px-10 py-3 font-display text-lg font-bold tracking-widest text-ink shadow-xl transition-transform hover:scale-105 active:scale-95"
      >
        {cta}
      </Button>
    </div>
  );
}

function MenuScreen() {
  const [account, setAccount] = useState<PlayerAccount | null>(() => getActivePlayer());
  const [email, setEmail] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    const acc = loginOrRegister(email);
    setAccount(acc);
  };

  const handleGuest = () => {
    const acc = loginOrRegister("tamu@skyfrost.game");
    setAccount(acc);
  };

  return (
    <div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center gap-4 bg-linear-to-b from-ink/30 via-ink/60 to-ink/90 px-4 text-center text-primary-foreground">
      <p className="text-xs font-bold tracking-[0.35em] text-holy uppercase">Skyfrost Arena</p>
      <h1 className="font-display text-4xl font-bold tracking-wide drop-shadow-lg sm:text-5xl">Pilih Petualangan</h1>

      {!account ? (
        <div className="w-full max-w-sm rounded-2xl border border-holy/40 bg-ink/80 p-5 shadow-2xl backdrop-blur-md">
          <p className="mb-3 text-sm font-medium text-primary-foreground/90">Masuk untuk Menyimpan Progres</p>
          <form onSubmit={handleLogin} className="flex flex-col gap-3">
            <input
              type="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-primary-foreground/20 bg-ink/60 px-4 py-2.5 text-sm text-primary-foreground placeholder:text-primary-foreground/40 focus:border-holy focus:outline-none"
              required
            />
            <Button type="submit" className="w-full rounded-xl bg-holy font-bold text-ink hover:bg-holy/90">
              Masuk / Daftar Akun
            </Button>
          </form>
          <div className="mt-3 border-t border-primary-foreground/10 pt-3">
            <button
              type="button"
              onClick={handleGuest}
              className="text-xs text-primary-foreground/60 underline hover:text-primary-foreground"
            >
              Main Cepat sebagai Tamu (Guest)
            </button>
          </div>
        </div>
      ) : (
        <div className="flex w-full max-w-sm flex-col gap-3">
          <div className="flex items-center justify-between rounded-xl border border-holy/30 bg-ink/70 px-4 py-2 text-xs">
            <span className="truncate font-semibold text-holy">Akun: {account.email}</span>
            <button
              type="button"
              onClick={() => { logoutPlayer(); setAccount(null); }}
              className="ml-2 text-red-400 underline hover:text-red-300"
            >
              Keluar
            </button>
          </div>

          {account.highestWave > 1 && (
            <Button
              variant="ghost"
              type="button"
              onClick={() => begin(account.currentWave)}
              className="w-full rounded-2xl border-2 border-holy bg-holy/95 py-6 font-display text-lg font-bold tracking-wider text-ink shadow-lg hover:scale-102 active:scale-98"
            >
              LANJUTKAN (STAGE {account.currentWave})
            </Button>
          )}

          <Button
            variant="ghost"
            type="button"
            onClick={() => begin(1)}
            className="w-full rounded-2xl border border-primary-foreground/30 bg-ink/70 py-5 font-display text-sm font-bold tracking-wider text-primary-foreground hover:bg-ink/90 hover:scale-102 active:scale-98"
          >
            GAME BARU (STAGE 1)
          </Button>
        </div>
      )}

      <BossTestMenu />
    </div>
  );
}

export function Hud() {
  const s = useHud();
  const [flash, setFlash] = useState(false);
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
    if (s.phase !== "playing") {
      held.touch = held.mouse = false;
      document.exitPointerLock?.();
    }
  }, [s.phase]);

      if (s.phase === "menu") return <MenuScreen />;
    const [account, setAccount] = useState<PlayerAccount | null>(() => getActivePlayer());
    const [email, setEmail] = useState("");

    const handleLogin = (e: React.FormEvent) => {
      e.preventDefault();
      if (!email.trim()) return;
      const acc = loginOrRegister(email);
      setAccount(acc);
    };

    const handleGuest = () => {
      const acc = loginOrRegister("tamu@skyfrost.game");
      setAccount(acc);
    };

    return (
      <div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center gap-4 bg-linear-to-b from-ink/30 via-ink/60 to-ink/90 px-4 text-center text-primary-foreground">
        <p className="text-xs font-bold tracking-[0.35em] text-holy uppercase">Skyfrost Arena</p>
        <h1 className="font-display text-4xl font-bold tracking-wide drop-shadow-lg sm:text-5xl">Pilih Petualangan</h1>

        {!account ? (
          /* KARTU LOGIN EMAIL */
          <div className="w-full max-w-sm rounded-2xl border border-holy/40 bg-ink/80 p-5 shadow-2xl backdrop-blur-md">
            <p className="mb-3 text-sm font-medium text-primary-foreground/90">Masuk untuk Menyimpan Progres</p>
            <form onSubmit={handleLogin} className="flex flex-col gap-3">
              <input
                type="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-primary-foreground/20 bg-ink/60 px-4 py-2.5 text-sm text-primary-foreground placeholder:text-primary-foreground/40 focus:border-holy focus:outline-none"
                required
              />
              <Button type="submit" className="w-full rounded-xl bg-holy font-bold text-ink hover:bg-holy/90">
                Masuk / Daftar Akun
              </Button>
            </form>
            <div className="mt-3 border-t border-primary-foreground/10 pt-3">
              <button
                type="button"
                onClick={handleGuest}
                className="text-xs text-primary-foreground/60 underline hover:text-primary-foreground"
              >
                Main Cepat sebagai Tamu (Guest)
              </button>
            </div>
          </div>
        ) : (
          /* MENU PILIHAN SETELAH LOGIN */
          <div className="flex w-full max-w-sm flex-col gap-3">
            <div className="flex items-center justify-between rounded-xl border border-holy/30 bg-ink/70 px-4 py-2 text-xs">
              <span className="truncate font-semibold text-holy">Akun: {account.email}</span>
              <button
                type="button"
                onClick={() => { logoutPlayer(); setAccount(null); }}
                className="ml-2 text-red-400 underline hover:text-red-300"
              >
                Keluar
              </button>
            </div>

            {account.highestWave > 1 && (
              <Button
                variant="ghost"
                type="button"
                onClick={() => begin(account.currentWave)}
                className="w-full rounded-2xl border-2 border-holy bg-holy/95 py-6 font-display text-lg font-bold tracking-wider text-ink shadow-lg hover:scale-102 active:scale-98"
              >
                LANJUTKAN (STAGE {account.currentWave})
              </Button>
            )}

            <Button
              variant="ghost"
              type="button"
              onClick={() => begin(1)}
              className="w-full rounded-2xl border border-primary-foreground/30 bg-ink/70 py-5 font-display text-sm font-bold tracking-wider text-primary-foreground hover:bg-ink/90 hover:scale-102 active:scale-98"
            >
              GAME BARU (STAGE 1)
            </Button>
          </div>
        )}

        <BossTestMenu />
      </div>
    );
  }
      <Overlay title="Skyfrost Arena" sub="Empat pahlawan · satu arena langit" cta="MULAI">
        <BossTestMenu />
        <div className="grid max-w-md grid-cols-2 gap-2 text-left text-sm">
          {HEROES.map((h, i) => {
            const L = LOOK[i]!;
            return (
              <div key={h.name} className={`flex items-center gap-2 rounded-xl border ${L.ring} bg-ink/60 px-3 py-2`}>
                <L.icon className={`size-5 shrink-0 ${L.text}`} />
                <div className="min-w-0">
                  <p className="truncate font-bold">{h.name}</p>
                  <p className={`text-xs ${L.text}`}>{h.element}</p>
                </div>
              </div>
            );
          })}
        </div>
        <p className="hidden max-w-md text-xs leading-relaxed text-primary-foreground/80 pointer-fine:block">
          WASD gerak · Klik / J serang · E skill · Q burst · Spasi dash · 1–4 ganti hero · Mouse putar kamera
        </p>
        <p className="max-w-xs text-xs leading-relaxed text-primary-foreground/80 pointer-fine:hidden">
          Joystick kiri untuk gerak, geser layar untuk memutar kamera, tombol kanan untuk menyerang.
        </p>
      </Overlay>
    );
  if (s.phase === "dead")
    return (
      <Overlay title="Kamu Gugur" sub={`Wave ${s.wave} · ${s.kills} musuh dikalahkan`} cta="MAIN LAGI">
        {s.stacks > 0 && <p className="text-sm text-holy">Boss Slayer Ascension ×{s.stacks}</p>}
      </Overlay>
    );
  if (s.phase === "victory")
    return (
      <Overlay title={s.bossTest ? "World Boss Ditaklukkan" : "Dunia Skyfrost Selamat"} sub={`Stage ${s.wave} Selesai · ${s.kills} musuh dikalahkan`} cta="MAIN LAGI">
        <BossTestMenu />
        <p className="max-w-sm text-sm text-primary-foreground/90">
          {s.bossTest ? "Latihan selesai" : "Keempat World Boss telah ditaklukkan dan cahaya fajar kembali menyinari arena langit."}
        </p>
        {s.stacks > 0 && <p className="text-sm font-bold text-holy">Boss Slayer Ascension ×{s.stacks}</p>}
      </Overlay>
    );

  const hero = HEROES[s.active]!;
  const st = s.heroes[s.active]!;
  const L = LOOK[s.active]!;
  const hpFrac = Math.max(0, Math.min(1, s.hp / s.maxHp));

  return (
    <div className="pointer-events-none absolute inset-0 text-primary-foreground">
      <div className={`absolute inset-0 bg-boss/30 transition-opacity duration-150 ${flash ? "opacity-100" : "opacity-0"}`} />

      {/* status */}
      <div className="absolute top-2 left-2 w-[min(64vw,340px)] rounded-xl bg-ink/45 px-2.5 py-1.5 backdrop-blur-sm">
        <div className="flex items-baseline gap-2 drop-shadow">
          <span className="font-display text-xl font-bold">Wave {s.wave}</span>
          <span className="text-xs text-primary-foreground/85">{s.left} musuh · {s.kills} kill</span>
        </div>
        {s.envLabel && <p className="truncate text-[10px] font-medium tracking-wide text-primary-foreground/75">{s.envLabel}</p>}
        <div className="mt-1 flex items-center gap-2">
          <Heart className="size-4 shrink-0 fill-hp text-hp" />
          <div className="relative h-4 min-w-0 flex-1 overflow-hidden rounded-full border border-primary-foreground/50 bg-ink/60">
            <div className="h-full rounded-full bg-hp transition-[width] duration-150" style={{ width: `${hpFrac * 100}%` }} />
            <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-primary-foreground drop-shadow">
              {Math.ceil(s.hp)} / {Math.round(s.maxHp)}
            </span>
          </div>
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-xs font-bold drop-shadow">
          <L.icon className={`size-3.5 ${L.text}`} />
          <span>{hero.name}</span>
          <span className={L.text}>{hero.element}</span>
          {s.stacks > 0 && (
            <span className="ml-1 flex items-center gap-0.5 rounded-full bg-holy px-1.5 text-[10px] text-ink">
              <Sparkles className="size-3" />×{s.stacks}
            </span>
          )}
        </p>
      </div>

      {(s.covenant > 0 || s.pegasus > 0) && (
        <div className="absolute top-[5.3rem] left-3 flex flex-col gap-1 text-[10px] font-bold sm:top-[5.6rem]">
          {s.covenant > 0 && <span className="flex items-center gap-1 text-holy drop-shadow"><Sparkles className="size-3" /> CR +{RIN_E.critRate * 100}% · CDM +{RIN_E.critDamage * 100}% · {Math.ceil(s.covenant)}s <Heart className="size-3 text-hp" /></span>}
          {s.pegasus > 0 && <span className="flex items-center gap-1 text-holy drop-shadow"><Sun className="size-3" /> Pegasus · {Math.ceil(s.pegasus)}s</span>}
        </div>
      )}

      {/* boss */}
      {s.blessing && <div className="absolute top-[12.2rem] left-3 right-20 flex flex-wrap gap-x-2 gap-y-0.5 text-[9px] font-bold text-holy sm:top-[5.3rem] sm:left-1/2 sm:right-auto sm:w-[420px] sm:-translate-x-1/2 sm:justify-center">
        <span>✦ DMG +{Math.round((BOSS_BLESSING.damage - 1) * 100)}%</span>
        <span>DEF +{BOSS_BLESSING.reduction * 100}%</span>
        <span>HP +{(BOSS_BLESSING.regen * 100).toFixed(1)}%/s</span>
        <span>CD +{Math.round((BOSS_BLESSING.cooldown - 1) * 100)}%</span>
      </div>}
      <BossTestMenu compact />
      {s.boss && (
        <div className="absolute top-[8.5rem] right-20 left-3 sm:top-4 sm:right-auto sm:left-1/2 sm:w-[420px] sm:-translate-x-1/2">
          <p className="text-center font-display text-sm font-bold text-primary-foreground drop-shadow">{s.boss.name.toUpperCase()}</p>
          <div className="h-3 overflow-hidden rounded-full border border-primary-foreground/50 bg-ink/60">
            <div className="h-full bg-boss transition-[width] duration-150" style={{ width: `${Math.max(0, (s.boss.hp / s.boss.max) * 100)}%` }} />
          </div>
          {s.bossAttack && <p className="mt-1 text-center text-[10px] font-bold text-primary-foreground">{s.bossAttack}</p>}
        </div>
      )}

      {/* banner */}
      {s.banner && (
        <div key={s.banner} className="absolute inset-x-0 top-[28%] animate-in text-center duration-300 fade-in zoom-in-75">
          <span className="font-display text-3xl font-bold tracking-widest text-holy drop-shadow-[0_2px_6px_rgba(0,0,0,0.7)] sm:text-5xl">{s.banner}</span>
        </div>
      )}

      {/* party */}
      <div className="absolute top-3 right-3 flex flex-col gap-2">
        {HEROES.map((h, i) => {
          const H = LOOK[i]!;
          const on = i === s.active;
          return (
            <Button variant="ghost"
              key={h.name}
              type="button"
              aria-label={`Ganti ke ${h.name}`}
              onPointerDown={(e) => {
                e.stopPropagation();
                initAudio();
                input.switchTo = i;
              }}
              className={`pointer-events-auto relative flex size-12 touch-none items-center justify-center overflow-hidden rounded-xl border-2 ${H.ring} ${on ? `${H.bg} text-ink scale-110` : "bg-ink/55 text-primary-foreground"} shadow-lg backdrop-blur-sm transition-transform`}
            >
              <H.icon className="size-6" />
              <span className="absolute top-0 left-1 text-[9px] font-bold">{i + 1}</span>
              {!on && s.switchCd > 0.05 && <span className="absolute inset-0 bg-ink/60" style={{ height: `${(s.switchCd / SWITCH_CD) * 100}%` }} />}
            </Button>
          );
        })}
      </div>

      {/* controls */}
      <Joystick />
      <Btn label="Serang" hint="KLIK" size="size-20" pos="right-4 bottom-6" ring="border-primary-foreground/80" onPress={() => (held.touch = true)} onRelease={() => (held.touch = false)}>
        <Sword className="size-9" />
      </Btn>
      <Btn label={s.active === 2 && st.eT > 0 ? "Skill: Obsidian Plunge" : `Skill: ${hero.eName}`} hint="E" size="size-14" pos="right-[6.5rem] bottom-5" ring={L.ring} cd={s.active === 2 && st.eT > 0 ? 0 : st.eCd} max={hero.eCd} lit={st.eT > 0} onPress={() => (input.skill = true)}>
        {s.active === 2 && st.eT > 0 ? <Sword className={`size-6 rotate-180 ${L.text}`} /> : <span className={`font-display text-xl font-bold ${L.text}`}>E</span>}
      </Btn>
      <Btn label={`Burst: ${hero.qName}`} hint="Q" size="size-16" pos="right-[5.5rem] bottom-[5.5rem]" ring={L.ring} cd={st.qCd} max={hero.qCd} lit={st.qT > 0} onPress={() => (input.burst = true)}>
        <L.icon className={`size-8 ${L.text}`} />
      </Btn>
      <Btn label="Dash" hint="SPASI" size="size-14" pos="right-3 bottom-[7.25rem]" ring="border-primary-foreground/60" cd={s.dashCd} max={DASH.cd} onPress={() => (input.dash = true)}>
        <Wind className="size-6" />
      </Btn>
      <p className="absolute right-[10.5rem] bottom-2 hidden text-[10px] text-primary-foreground/75 drop-shadow sm:block">
        {hero.eName} · {hero.qName}
      </p>
    </div>
  );
}
