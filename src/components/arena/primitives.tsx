import { Link } from "@tanstack/react-router";
import { ArrowRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export const arenaCard =
  "rounded-[1.4rem] border border-border bg-card shadow-[0_14px_40px_-32px_rgba(85,64,139,.35)]";

export function ArenaEmptyState({
  icon: Icon,
  title,
  description,
  actionToFocus = false,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionToFocus?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-4 px-5 py-9 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-2xl bg-primary-soft text-primary">
        <Icon aria-hidden className="h-7 w-7" />
      </div>
      <div className="max-w-sm">
        <h3 className="font-display text-base font-bold">{title}</h3>
        <p className="mt-2 text-xs leading-6 text-muted-foreground">{description}</p>
      </div>
      {actionToFocus && (
        <Link to="/foco" className="btn-primary min-h-11 px-5 py-3 text-xs">
          Ir para o timer <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

export function ArenaInfoTile({
  icon: Icon,
  label,
  value,
  tone = "primary",
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  tone?: "primary" | "mint" | "gold";
}) {
  const colors = {
    primary: "bg-primary-soft text-primary",
    mint: "bg-mint text-mint-foreground",
    gold: "bg-gold text-gold-foreground",
  };
  return (
    <div className={`${arenaCard} flex items-center gap-4 p-5`}>
      <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${colors[tone]}`}>
        <Icon className="h-5 w-5" aria-hidden />
      </div>
      <div>
        <p className="text-[0.7rem] text-muted-foreground">{label}</p>
        <p className="font-display text-lg font-extrabold">{value}</p>
      </div>
    </div>
  );
}

export function ArenaSkeleton({ rows = 3, className = "" }: { rows?: number; className?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Carregando Arena"
      className={`space-y-3 p-6 ${className}`}
    >
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="h-12 animate-pulse rounded-xl bg-muted motion-reduce:animate-none"
        />
      ))}
      <span className="sr-only">Carregando...</span>
    </div>
  );
}

export function ArenaErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className={`${arenaCard} p-5 text-sm text-muted-foreground`}>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn-outline mt-3 min-h-11 px-4 text-xs" onClick={onRetry}>
          Tentar novamente
        </button>
      )}
    </div>
  );
}

export function DisabledAction({
  label,
  reason,
  className = "",
}: {
  label: string;
  reason: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      disabled
      aria-disabled="true"
      title={reason}
      className={`inline-flex min-h-11 cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-border bg-muted px-4 text-xs font-semibold text-muted-foreground opacity-70 ${className}`}
    >
      {label}
    </button>
  );
}

export function StatusBadge({
  children,
  tone = "muted",
}: {
  children: ReactNode;
  tone?: "muted" | "primary" | "mint" | "gold" | "peach" | "rose";
}) {
  const map = {
    muted: "bg-muted text-muted-foreground",
    primary: "bg-primary-soft text-primary",
    mint: "bg-mint text-mint-foreground",
    gold: "bg-gold text-gold-foreground",
    peach: "bg-peach text-peach-foreground",
    rose: "bg-[color-mix(in_oklch,var(--primary-soft)_70%,oklch(0.94_0.04_350))] text-[oklch(0.48_0.12_350)]",
  };
  return (
    <span className={`inline-flex rounded-full px-3 py-1.5 text-[0.65rem] font-bold ${map[tone]}`}>
      {children}
    </span>
  );
}

export function ConsistencyGrid({ days }: { days: { date: string; active: boolean }[] }) {
  if (days.length === 0) {
    return (
      <div
        className="grid grid-cols-7 gap-1.5"
        aria-label="Constância ainda sem dados competitivos"
      >
        {Array.from({ length: 14 }, (_, i) => (
          <span
            key={i}
            className="aspect-square rounded-md bg-muted"
            title="Sem registro competitivo"
          />
        ))}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-7 gap-1.5" aria-label="Constância competitiva">
      {days.map((day) => (
        <span
          key={day.date}
          className={`aspect-square rounded-md ${day.active ? "bg-mint-foreground/55" : "bg-muted"}`}
          title={day.date}
        />
      ))}
    </div>
  );
}

export function RankingRowSkeleton() {
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      <span className="h-8 w-8 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
      <span className="h-4 flex-1 animate-pulse rounded bg-muted motion-reduce:animate-none" />
    </li>
  );
}
