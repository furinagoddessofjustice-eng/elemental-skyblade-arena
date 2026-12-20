import { useState } from "react";
import { L } from "./i18nGame";
import { useSettings } from "./settings";
import { ArrowRight, ChevronRight, Copy, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ARENA_NAMES, WORLD_BOSS_STAGES, bossDef, bossTestBuffs, bossType, worldArena } from "./rules";
import { beginWorldBoss, performanceReport } from "./Game";
import { withLoading } from "./loading";

/** label = teks tombol (diterjemahkan pemanggil); tile = gaya ubin menu lobby. */
export function BossTestMenu({ compact = false, label = "TES WORLD BOSS", tile = false }: { compact?: boolean; label?: string; tile?: boolean }) {
  useSettings((st) => st.lang); // REVISI v5: render ulang saat bahasa diganti
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild>
      {tile
        ? <button type="button" aria-label={label} className="tob-tile lobby-tile group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-start active:scale-[0.98]">
            <span className="tob-icon lobby-tile-icon flex size-9 shrink-0 items-center justify-center rounded-lg text-holy"><Swords className="size-4" /></span>
            <span className="min-w-0 flex-1 font-display text-[13px] font-black tracking-[0.16em] text-primary-foreground">{label}</span>
            <ChevronRight className="size-4 shrink-0 text-holy/60 rtl:rotate-180" />
          </button>
        : <Button variant="ghost" aria-label={label} title={label} className={compact ? "pointer-events-auto combat-practice absolute left-3 size-9 border border-holy/50 bg-ink/80 text-holy" : "gap-2 border border-holy/60 bg-ink/80 text-holy"}>
            <Swords className="size-4" />{!compact && label}
          </Button>}
    </DialogTrigger>
    <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-lg border-holy/40 bg-ink text-primary-foreground">
      <DialogHeader><DialogTitle className="font-display text-holy">World Boss</DialogTitle><DialogDescription className="text-primary-foreground/70">{L("Ascension sesuai stage · Berkat tempur · HP penuh")}</DialogDescription></DialogHeader>
      <div className="grid gap-2">
        {WORLD_BOSS_STAGES.map((stage, i) => {
          const boss = bossDef(bossType(stage)); const arena = L(ARENA_NAMES[worldArena(stage)] ?? `Stage ${stage}`); void i;
          const buffs = bossTestBuffs(stage);
          return <Button key={stage} variant="ghost" onClick={() => { setOpen(false); withLoading(boss.name, arena, () => beginWorldBoss(stage)); }} aria-label={`Tes Stage ${stage}`} className="h-auto min-h-24 justify-between gap-3 rounded-md border border-primary-foreground/20 bg-primary-foreground/5 px-3 py-3 text-left whitespace-normal hover:bg-primary-foreground/10">
            <span className="min-w-0"><span className="text-xs font-bold text-holy">STAGE {stage}</span><span className="block font-display text-sm">{boss.name}</span><span className="block text-[11px] text-primary-foreground/65">{arena}</span><span className="mt-1 block text-[10px] text-hp">HP ×{buffs.maxHpMul.toFixed(2)} · DMG ×{buffs.dmgMul.toFixed(1)} · Lifesteal {Math.round(buffs.lifeSteal * 100)}%</span></span>
            <ArrowRight className="size-4 shrink-0 text-holy" />
          </Button>;
        })}
      </div>
      {import.meta.env.DEV && <Button variant="ghost" className="gap-2 text-xs text-primary-foreground/70" onClick={async () => { try { await navigator.clipboard.writeText(performanceReport()); setCopied(true); } catch { setCopied(false); } }}><Copy className="size-3" />{L(copied ? "Laporan FPS disalin" : "Salin laporan FPS")}</Button>}
    </DialogContent>
  </Dialog>;
}