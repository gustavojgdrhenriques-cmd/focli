import { createFileRoute, Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  Bell,
  Cat,
  Clock,
  Compass,
  Home,
  LogOut,
  MoreHorizontal,
  Swords,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Logo, Sparkle } from "@/components/volta/Logo";
import { useVolta } from "@/lib/volta-store";

export const Route = createFileRoute("/_volta")({
  staticData: { sitemap: false },
  component: AppShell,
});

const NAV = [
  { to: "/hoje", label: "Hoje", short: "Hoje", icon: Home },
  { to: "/foco", label: "Hora do foco", short: "Foco", icon: Clock },
  { to: "/arena", label: "Arena", short: "Arena", icon: Swords },
  { to: "/progresso", label: "Meu progresso", short: "Progresso", icon: BarChart3 },
  { to: "/mascote", label: "Meu mascote", short: "Mascote", icon: Cat },
  { to: "/jornadas", label: "Jornadas", short: "Jornadas", icon: Compass },
] as const;

/** Em viewports estreitos (≈320px), 6 itens espremem o toque — “Mais” agrupa o restante. */
const MOBILE_PRIMARY_PATHS = new Set(["/hoje", "/foco", "/arena", "/progresso"]);
const MOBILE_MORE_PATHS = new Set(["/mascote", "/jornadas"]);
const MOBILE_PRIMARY = NAV.filter((item) => MOBILE_PRIMARY_PATHS.has(item.to));
const MOBILE_MORE = NAV.filter((item) => MOBILE_MORE_PATHS.has(item.to));

const TITLES: Record<string, string> = {
  "/hoje": "Hoje",
  "/foco": "Hora do foco",
  "/arena": "Arena",
  "/progresso": "Meu progresso",
  "/mascote": "Meu mascote",
  "/jornadas": "Jornadas",
  "/premium": "Premium",
};

function AppShell() {
  const { mode, state, signOut, isPremium, dataError, refreshData } = useVolta();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const privatePage = NAV.some(({ to }) => to === pathname);
  const moreActive = MOBILE_MORE.some(({ to }) => to === pathname);

  useEffect(() => {
    if (mode === "none" && privatePage && !dataError) navigate({ to: "/entrar" });
  }, [mode, privatePage, dataError, navigate]);

  if (privatePage && (mode === "loading" || mode === "none")) {
    if (dataError)
      return (
        <main
          id="conteudo-principal"
          tabIndex={-1}
          className="grid min-h-screen place-items-center bg-background p-6"
        >
          <div role="alert" className="card-soft max-w-md p-6 text-center">
            <p className="text-sm text-muted-foreground">{dataError}</p>
            <button
              className="btn-outline mt-4 px-4 py-2 text-sm"
              onClick={() => {
                void refreshData();
              }}
            >
              Tentar novamente
            </button>
          </div>
        </main>
      );
    return (
      <main
        id="conteudo-principal"
        tabIndex={-1}
        className="grid min-h-screen place-items-center bg-background"
      >
        <div className="flex flex-col items-center gap-3">
          <span
            className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent motion-reduce:animate-none"
            aria-hidden
          />
          <p role="status" className="text-sm text-muted-foreground">
            Carregando...
          </p>
        </div>
      </main>
    );
  }

  const name = state.profile.display_name || "Você";
  const initial = name.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-background md:flex">
      <aside className="sticky top-0 hidden h-screen w-[222px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-5 py-9 md:flex">
        <div className="px-3">
          <Logo />
        </div>
        <p className="mt-12 px-3 text-[0.58rem] font-semibold uppercase tracking-[0.2em] text-subtle">
          Um passo de cada vez
        </p>
        <nav className="mt-4 space-y-2" aria-label="Navegação principal">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-[0.82rem] text-sidebar-foreground hover:bg-primary-softer"
              activeProps={{
                className: "bg-sidebar-accent font-semibold !text-sidebar-accent-foreground",
                "aria-current": "page",
              }}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} /> {label}
              {to === "/jornadas" && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-mint-foreground/50" />
              )}
            </Link>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl border border-border bg-primary-softer p-4">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary-soft text-primary">
            <Sparkle className="h-4 w-4" />
          </span>
          <p className="mt-4 text-[0.8rem] font-bold">Seu foco pode ir além</p>
          <p className="mt-2 text-[0.7rem] leading-5 text-muted-foreground">
            Mais possibilidades para a sua melhor versão.
          </p>
          <Link
            to="/premium"
            className="btn-outline mt-4 w-full justify-between px-3 py-2.5 text-[0.7rem] font-medium"
          >
            Conhecer o Premium <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-5 flex items-center gap-3 border-t border-border pt-5">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-primary-soft font-display font-bold text-primary">
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.78rem] font-semibold">
              {mode === "none" ? "Visitante" : name}
            </p>
            <p className="text-[0.65rem] text-subtle">
              {mode === "guest" ? "Modo visitante" : isPremium ? "Premium" : "Plano gratuito"}
            </p>
          </div>
          {mode === "none" ? (
            <Link
              to="/entrar"
              aria-label="Entrar"
              className="grid h-11 w-11 place-items-center rounded-lg hover:bg-primary-softer"
            >
              <User className="h-4 w-4 text-subtle" />
            </Link>
          ) : (
            <button
              type="button"
              aria-label="Sair"
              title="Sair"
              className="grid h-11 w-11 place-items-center rounded-lg hover:bg-primary-softer"
              onClick={async () => {
                await signOut();
                navigate({ to: "/" });
              }}
            >
              <LogOut className="h-4 w-4 text-subtle hover:text-primary" />
            </button>
          )}
        </div>
      </aside>

      <div className="min-w-0 flex-1 pb-24 md:pb-0">
        <header className="sticky top-0 z-10 flex h-[75px] items-center justify-between border-b border-border bg-card/90 px-5 backdrop-blur md:px-10">
          <div className="md:hidden">
            <Logo size="sm" />
          </div>
          <p className="hidden text-[0.7rem] text-subtle md:block">
            Seu cantinho de foco <span className="mx-3">/</span>{" "}
            <span className="text-foreground">{TITLES[pathname] ?? ""}</span>
          </p>
          <div className="flex items-center gap-4">
            {mode === "guest" && (
              <Link
                to="/cadastro"
                className="inline-flex max-w-[11.5rem] items-center gap-2 truncate rounded-lg border border-border bg-muted px-2.5 py-1.5 text-[0.65rem] text-muted-foreground hover:text-primary sm:max-w-none"
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary/50" />
                <span className="sm:hidden">Salvar progresso</span>
                <span className="hidden sm:inline">Modo visitante · salvar progresso</span>
              </Link>
            )}
            <span className="hidden h-9 w-px bg-border md:block" />
            <Bell
              className="hidden h-[18px] w-[18px] text-muted-foreground md:block"
              strokeWidth={1.6}
            />
            <Link
              to="/mascote"
              aria-label="Meu mascote"
              className="grid h-11 w-11 place-items-center rounded-full bg-primary-soft text-sm font-bold text-primary"
            >
              {initial}
            </Link>
          </div>
        </header>
        <main
          id="conteudo-principal"
          tabIndex={-1}
          className="mx-auto max-w-[1060px] px-5 py-8 md:px-10 md:py-10"
        >
          {privatePage && dataError && (
            <div role="alert" className="card-soft mb-5 p-4 text-sm text-muted-foreground">
              {dataError}{" "}
              <button
                className="ml-2 text-primary underline"
                onClick={() => {
                  void refreshData();
                }}
              >
                Tentar novamente
              </button>
            </div>
          )}
          <Outlet />
        </main>
      </div>

      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {moreOpen && (
          <div
            className="absolute inset-x-0 bottom-full border-t border-border bg-card p-3 shadow-[0_-12px_40px_-28px_rgba(85,64,139,.45)]"
            role="menu"
            aria-label="Mais páginas"
          >
            <div className="grid grid-cols-2 gap-2">
              {MOBILE_MORE.map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  role="menuitem"
                  onClick={() => setMoreOpen(false)}
                  className="flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-xs font-semibold text-foreground hover:bg-primary-softer"
                  activeProps={{ className: "border-primary/20 bg-primary-soft text-primary" }}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.6} /> {label}
                </Link>
              ))}
            </div>
          </div>
        )}
        <div className="grid grid-cols-5 px-0.5">
          {MOBILE_PRIMARY.map(({ to, short, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setMoreOpen(false)}
              className="flex min-h-12 flex-col items-center justify-center gap-1 py-2.5 text-[0.62rem] text-muted-foreground"
              activeProps={{ className: "!text-primary font-semibold", "aria-current": "page" }}
            >
              <Icon className="h-5 w-5" strokeWidth={1.6} /> {short}
            </Link>
          ))}
          <button
            type="button"
            aria-expanded={moreOpen}
            aria-controls={undefined}
            onClick={() => setMoreOpen((open) => !open)}
            className={`flex min-h-12 flex-col items-center justify-center gap-1 py-2.5 text-[0.62rem] ${
              moreOpen || moreActive ? "font-semibold text-primary" : "text-muted-foreground"
            }`}
          >
            <MoreHorizontal className="h-5 w-5" strokeWidth={1.6} aria-hidden />
            Mais
          </button>
        </div>
      </nav>
    </div>
  );
}
