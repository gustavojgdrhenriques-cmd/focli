import { Link } from "@tanstack/react-router";
import { ArrowRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export const arenaCard = "enem-card";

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
      <div className="grid h-16 w-16 place-items-center rounded-xl border border-[var(--enem-line)] bg-[var(--enem-soft)] text-[var(--enem-ink)]">
        <Icon aria-hidden className="h-7 w-7" />
      </div>
      <div className="max-w-sm">
        <h3 className="font-display text-base font-semibold">{title}</h3>
        <p className="mt-2 text-sm leading-6 text-[var(--enem-muted)]">{description}</p>
      </div>
      {actionToFocus && (
        <Link to="/questoes" className="enem-button">
          Praticar questões <ArrowRight className="h-4 w-4" />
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
    <div className={`${arenaCard} flex min-w-0 items-center gap-4 p-5`}>
      <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${colors[tone]}`}>
        <Icon className="h-5 w-5" aria-hidden />
      </div>
      <div className="min-w-0 break-words">
        <p className="text-xs text-[var(--enem-muted)]">{label}</p>
        <p className="font-display text-lg font-semibold">{value}</p>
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
    <div role="alert" className={`${arenaCard} p-5 text-sm text-[var(--enem-muted)]`}>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="enem-button enem-button-secondary mt-3" onClick={onRetry}>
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
      className={`enem-button ${className}`}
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
    rose: "border border-dashed border-input bg-muted text-foreground",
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
          className={`aspect-square rounded-md ${day.active ? "bg-[var(--enem-progress)]" : "bg-muted"}`}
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
