import type { ReactNode } from "react";
import { Sparkle } from "./Logo";

export function PageHead({ eyebrow, title, sub, right }: { eyebrow?: string; title: ReactNode; sub: string; right?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h1 className="text-[1.65rem] font-bold leading-tight md:text-[1.75rem]">{title}</h1>
        <p className="mt-2 text-[0.82rem] text-muted-foreground">{sub}</p>
      </div>
      {right}
    </div>
  );
}

export function XpBadge({ xp }: { xp: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-gold px-2 py-1 text-[0.65rem] font-bold text-gold-foreground">
      <Sparkle className="h-3 w-3" /> +{xp} XP
    </span>
  );
}

export function Bar({ value, max }: { value: number; max: number }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-primary-soft">
      <div className="h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
    </div>
  );
}

export const toneClass = {
  mint: "bg-mint text-mint-foreground",
  primary: "bg-primary-soft text-primary",
  peach: "bg-peach text-peach-foreground",
} as const;
