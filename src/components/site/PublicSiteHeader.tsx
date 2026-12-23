import { Link } from "@tanstack/react-router";
import { FocliLogo } from "@/components/site/FocliLogo";

const NAV_ITEMS = [
  { to: "/hoje", label: "Hoje" },
  { to: "/questoes", label: "Questões" },
  { to: "/materiais", label: "Materiais" },
  { to: "/premium", label: "Focli Plus" },
] as const;

export function PublicSiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-[#F6F1EB]/95">
      <div className="mx-auto flex min-h-16 max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-10">
        <FocliLogo />
        <nav aria-label="Navegação do site" className="flex flex-wrap items-center gap-4 md:gap-6">
          {NAV_ITEMS.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className="inline-flex min-h-11 items-center px-1 text-sm text-muted-foreground hover:text-foreground"
            >
              {label}
            </Link>
          ))}
          <Link
            to="/entrar"
            className="inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-4 text-sm font-semibold"
          >
            Entrar
          </Link>
        </nav>
      </div>
    </header>
  );
}
