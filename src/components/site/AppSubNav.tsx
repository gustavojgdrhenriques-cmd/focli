import { Link, useLocation } from "@tanstack/react-router";

const APP_ITEMS = [
  { to: "/hoje", label: "Hoje" },
  { to: "/questoes", label: "Questões" },
  { to: "/caderno-de-erros", label: "Caderno de Erros" },
  { to: "/progresso-enem", label: "Progresso" },
  { to: "/arena", label: "Arena" },
  { to: "/plano-de-estudos-enem", label: "Plano de Estudos" },
  { to: "/jornadas", label: "Jornadas" },
  { to: "/mascote", label: "Mascote" },
] as const;

function isActivePath(pathname: string, to: (typeof APP_ITEMS)[number]["to"]) {
  if (to === "/progresso-enem") return pathname === "/progresso-enem" || pathname === "/progresso";
  return pathname === to;
}

export function AppSubNav() {
  const { pathname } = useLocation();

  return (
    <nav aria-label="Áreas do app" className="border-b border-border bg-[#F6F1EB]/95">
      <div className="mx-auto flex max-w-[1280px] gap-1 overflow-x-auto px-4 py-1 sm:px-6 lg:px-10">
        {APP_ITEMS.map(({ to, label }) => {
          const active = isActivePath(pathname, to);
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? "page" : undefined}
              className={
                "inline-flex min-h-11 shrink-0 items-center px-3 text-sm " +
                (active
                  ? "font-semibold text-foreground underline decoration-[#1F4ED8] decoration-2 underline-offset-8"
                  : "text-muted-foreground hover:text-foreground")
              }
            >
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
