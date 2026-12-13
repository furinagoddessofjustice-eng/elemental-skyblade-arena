import { useState } from "react";
import { ArrowRight, Copy, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ARENA_NAMES, WORLD_BOSS_STAGES, bossDef, bossTestBuffs, bossType, worldArena } from "./rules";
import { beginWorldBoss, performanceReport } from "./Game";
import { withLoading } from "./loading";

export function BossTestMenu({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild>
      <Button variant="ghost" aria-label="Tes World Boss" title="Tes World Boss" className={compact ? "pointer-events-auto combat-practice absolute left-3 size-9 border border-holy/50 bg-ink/80 text-holy" : "gap-2 border border-holy/60 bg-ink/80 text-holy"}>
        <Swords className="size-4" />{!compact && "TES WORLD BOSS"}
      </Button>
    </DialogTrigger>
    <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-lg border-holy/40 bg-ink text-primary-foreground">
      <DialogHeader><DialogTitle className="font-display text-holy">World Boss</DialogTitle><DialogDescription className="text-primary-foreground/70">Ascension sesuai stage · Berkat tempur · HP penuh</DialogDescription></DialogHeader>
      <div className="grid gap-2">
        {WORLD_BOSS_STAGES.map((stage, i) => {
          const boss = bossDef(bossType(stage)); const arena = ARENA_NAMES[worldArena(stage)] ?? `Stage ${stage}`; void i;
          const buffs = bossTestBuffs(stage);
          return <Button key={stage} variant="ghost" onClick={() => { setOpen(false); withLoading(boss.name, arena, () => beginWorldBoss(stage)); }} aria-label={`Tes Stage ${stage}`} className="h-auto min-h-24 justify-between gap-3 rounded-md border border-primary-foreground/20 bg-primary-foreground/5 px-3 py-3 text-left whitespace-normal hover:bg-primary-foreground/10">
            <span className="min-w-0"><span className="text-xs font-bold text-holy">STAGE {stage}</span><span className="block font-display text-sm">{boss.name}</span><span className="block text-[11px] text-primary-foreground/65">{arena}</span><span className="mt-1 block text-[10px] text-hp">HP ×{buffs.maxHpMul.toFixed(2)} · DMG ×{buffs.dmgMul.toFixed(1)} · Lifesteal {Math.round(buffs.lifeSteal * 100)}%</span></span>
            <ArrowRight className="size-4 shrink-0 text-holy" />
          </Button>;
        })}
      </div>
      {import.meta.env.DEV && <Button variant="ghost" className="gap-2 text-xs text-primary-foreground/70" onClick={async () => { try { await navigator.clipboard.writeText(performanceReport()); setCopied(true); } catch { setCopied(false); } }}><Copy className="size-3" />{copied ? "Laporan FPS disalin" : "Salin laporan FPS"}</Button>}
    </DialogContent>
  </Dialog>;
}