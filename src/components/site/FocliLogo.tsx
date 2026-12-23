import { Link } from "@tanstack/react-router";
import focliMark from "@/assets/focli-mark.svg.asset.json";

export function FocliLogo() {
  return (
    <Link
      to="/"
      aria-label="Página inicial do Focli"
      className="inline-flex min-h-11 items-center gap-2 text-foreground"
    >
      <img src={focliMark.url} alt="" width={64} height={96} fetchPriority="high" className="h-8 w-auto shrink-0" />
      <span className="font-display text-[1.7rem] font-semibold leading-none tracking-tight">
        Focli
      </span>
    </Link>
  );
}
