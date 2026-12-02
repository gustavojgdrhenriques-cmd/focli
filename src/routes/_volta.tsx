import { createFileRoute, Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import {
  BarChart3,
  BookOpen,
  Cat,
  Clock,
  Compass,
  Home,
  LibraryBig,
  ListChecks,
  LogOut,
  MoreHorizontal,
  Swords,
  User,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PracticeProvider } from "@/components/enem/PracticeContext";
import { EnemBrand } from "@/components/enem/ui";
import { trackEvent } from "@/lib/analytics";
import { useVolta } from "@/lib/volta-store";
import "@/components/enem/study.css";

export const Route = createFileRoute("/_volta")({
  staticData: { sitemap: false },
  component: AppShell,
});

const STUDY = [
  { to: "/hoje", label: "Hoje", short: "Hoje", icon: Home },
  { to: "/questoes", label: "Questões", short: "Questões", icon: ListChecks },
  { to: "/materiais", label: "Materiais de estudo", short: "Materiais", icon: LibraryBig },
  { to: "/caderno-de-erros", label: "Caderno de Erros", short: "Erros", icon: BookOpen },
  { to: "/progresso-enem", label: "Progresso", icon: BarChart3 },
  { to: "/arena", label: "Arena", icon: Swords },
  { to: "/planos-enem", label: "Focli Plus", icon: BookOpen },
] as const;

const FOCUS = [
  { to: "/rotina", label: "Rotina de foco", icon: Clock },
  { to: "/foco", label: "Cronômetro", icon: Clock },
  { to: "/progresso", label: "Progresso de foco", icon: BarChart3 },
  { to: "/jornadas", label: "Jornadas", icon: Compass },
  { to: "/mascote", label: "Meu mascote", icon: Cat },
] as const;

const MOBILE_PRIMARY = STUDY.filter((item) => "short" in item);
const MOBILE_MORE = [
  ...STUDY.filter((item) => !("short" in item)),
  ...FOCUS,
  { to: "/premium", label: "Benefícios do foco", icon: BookOpen } as const,
];
const ACTIVE_LINK = {
  className: "bg-(--enem-soft) font-bold !text-(--enem-ink)",
  "aria-current": "page" as const,
};

function AppShell() {
  const {
    mode,
    session,
    state,
    signOut,
    isPremium,
    premiumError,
    dataError,
    refreshData,
    enemPractice,
  } = useVolta();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreButton = useRef<HTMLButtonElement>(null);
  const focusPage = FOCUS.some(({ to }) => to === pathname);
  const privatePage = focusPage || STUDY.some(({ to }) => to !== "/materiais" && to === pathname);
  const owner =
    mode === "user" && session
      ? "user:" + session.user.id
      : mode === "guest"
        ? "guest"
        : "unavailable";
  const hasPlus = mode === "user" && Boolean(session) && isPremium && !premiumError;
  const moreActive = MOBILE_MORE.some(({ to }) => to === pathname);
  function trackBlockedNotebook(to: string) {
    if (to !== "/caderno-de-erros" || hasPlus) return;
    trackEvent("free_limit_reached", {
      user_type: mode === "user" ? "authenticated" : "guest",
      trigger: "caderno_erros",
    });
  }

  useEffect(() => {
    if (mode === "none" && privatePage && !dataError) void navigate({ to: "/entrar" });
  }, [mode, privatePage, dataError, navigate]);

  function retryData() {
    void refreshData();
  }

  if (privatePage && (mode === "loading" || mode === "none")) {
    return (
      <main
        id="conteudo-principal"
        tabIndex={-1}
        className="enem-shell grid min-h-dvh place-items-center p-5"
      >
        {dataError ? (
          <div role="alert" className="enem-card max-w-md p-5 text-center">
            <p className="text-sm text-muted-foreground">{dataError}</p>
            <button
              type="button"
              className="enem-button enem-button-secondary mt-4"
              onClick={retryData}
            >
              Tentar novamente
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <span
              className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent motion-reduce:animate-none"
              aria-hidden
            />
            <p role="status" className="text-sm text-muted-foreground">
              Carregando...
            </p>
          </div>
        )}
      </main>
    );
  }

  const accountPending = mode === "none" || mode === "loading";
  const name = state.profile.display_name || "Você";
  const initial = name.charAt(0).toUpperCase();

  return (
    <div className="enem-shell min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col overflow-y-auto border-r border-border bg-card px-5 py-7 md:flex">
        <Link
          to="/"
          aria-label="Página inicial do Focli"
          className="inline-flex min-h-11 w-fit items-center"
        >
          <EnemBrand />
        </Link>
        <p className="enem-kicker mt-6">Seu espaço de estudo</p>
        <nav className="mt-2 space-y-1" aria-label="Navegação principal">
          {STUDY.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => trackBlockedNotebook(to)}
              className="flex min-h-11 items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-muted-foreground hover:bg-muted"
              activeProps={ACTIVE_LINK}
            >
              <Icon className="size-[18px] shrink-0" strokeWidth={1.6} aria-hidden /> {label}
            </Link>
          ))}
        </nav>

        <details
          open={focusPage || pathname === "/premium" || undefined}
          className="my-3 shrink-0 rounded-lg text-xs text-muted-foreground"
        >
          <summary className="min-h-11 cursor-pointer rounded-lg px-2 py-3 font-semibold">
            Ferramentas de foco
          </summary>
          <div className="grid gap-0.5">
            {FOCUS.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className="flex min-h-11 items-center rounded-lg px-2 hover:bg-muted"
                activeProps={ACTIVE_LINK}
              >
                {label}
              </Link>
            ))}
            <Link
              to="/premium"
              className="flex min-h-11 items-center rounded-lg px-2 hover:bg-muted"
              activeProps={ACTIVE_LINK}
            >
              Benefícios do foco
            </Link>
          </div>
        </details>

        <div className="mt-auto flex shrink-0 items-center gap-3 border-t border-border pt-4">
          <span
            className="grid size-9 shrink-0 place-items-center rounded-full bg-muted font-bold"
            aria-hidden
          >
            {accountPending ? <User size={16} /> : initial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold">{accountPending ? "Visitante" : name}</p>
            {!accountPending && (
              <p className="mt-0.5 text-[0.65rem] text-muted-foreground">
                {mode === "guest" ? "Modo visitante" : isPremium ? "Focli Plus" : "Plano gratuito"}
              </p>
            )}
          </div>
          {accountPending ? (
            <Link
              to="/entrar"
              className="flex min-h-11 items-center rounded-lg px-2 text-xs font-bold hover:bg-muted"
            >
              Entrar
            </Link>
          ) : (
            <button
              type="button"
              aria-label="Sair"
              title="Sair"
              className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-muted"
              onClick={async () => {
                await signOut();
                void navigate({ to: "/" });
              }}
            >
              <LogOut size={17} aria-hidden />
            </button>
          )}
        </div>
      </aside>

      <div className="min-w-0 flex-1 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-0">
        <header className="sticky top-0 z-10 flex min-h-14 items-center justify-between gap-2 border-b border-border bg-card px-4 sm:px-6 md:hidden">
          <Link
            to="/"
            aria-label="Página inicial do Focli"
            className="inline-flex min-h-11 shrink-0 items-center"
          >
            <EnemBrand />
          </Link>
          <div className="flex min-w-0 items-center gap-2">
            {mode === "guest" && (
              <Link
                to="/cadastro"
                className="enem-link inline-flex min-h-11 items-center px-2 text-xs font-semibold"
              >
                <span className="sm:hidden">Salvar progresso</span>
                <span className="hidden sm:inline">Modo visitante · salvar progresso</span>
              </Link>
            )}
            {accountPending ? (
              <Link
                to="/entrar"
                className="inline-flex min-h-11 items-center px-2 text-xs font-bold"
              >
                Entrar
              </Link>
            ) : (
              <Link
                to="/mascote"
                aria-label="Meu mascote"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-muted"
              >
                <Cat size={19} strokeWidth={1.6} aria-hidden />
              </Link>
            )}
          </div>
        </header>
        <main
          id="conteudo-principal"
          tabIndex={-1}
          className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 md:px-8 md:py-10 lg:px-12 xl:px-16"
        >
          {privatePage && dataError && (
            <div role="alert" className="enem-card mb-5 p-4 text-sm text-muted-foreground">
              {dataError}{" "}
              <button
                type="button"
                className="enem-link min-h-11 text-foreground"
                onClick={retryData}
              >
                Tentar novamente
              </button>
            </div>
          )}
          {/* Keep context while the departing Outlet outlives a location change. */}
          <PracticeProvider
            key={owner}
            owner={owner}
            hasPlus={hasPlus}
            remote={mode === "user" ? enemPractice : null}
          >
            <Outlet />
          </PracticeProvider>
        </main>
      </div>

      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
        onKeyDown={(event) => {
          if (event.key === "Escape" && moreOpen) {
            setMoreOpen(false);
            moreButton.current?.focus();
          }
        }}
      >
        <div className="grid grid-cols-5 gap-1 px-2 py-1.5">
          {MOBILE_PRIMARY.map(({ to, short, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => {
                setMoreOpen(false);
                trackBlockedNotebook(to);
              }}
              className="flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-0.5 text-[0.65rem] text-muted-foreground"
              activeProps={ACTIVE_LINK}
            >
              <Icon className="size-5 shrink-0" strokeWidth={1.6} aria-hidden /> {short}
            </Link>
          ))}
          <button
            ref={moreButton}
            type="button"
            aria-expanded={moreOpen}
            aria-controls="mobile-more-pages"
            onClick={() => setMoreOpen((open) => !open)}
            className={
              "flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg text-[0.65rem] aria-expanded:bg-muted " +
              (moreOpen || moreActive ? "font-bold text-foreground" : "text-muted-foreground")
            }
          >
            <MoreHorizontal className="size-5" strokeWidth={1.6} aria-hidden /> Mais
          </button>
        </div>
        <div
          id="mobile-more-pages"
          hidden={!moreOpen}
          className="absolute inset-x-0 bottom-full max-h-[55dvh] overflow-y-auto border-t border-border bg-card p-3"
        >
          <div className="grid grid-cols-2 gap-2">
            {MOBILE_MORE.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                onClick={(event) => {
                  setMoreOpen(false);
                  trackBlockedNotebook(to);
                  if (event.detail === 0) moreButton.current?.focus();
                }}
                className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold hover:bg-muted"
                activeProps={ACTIVE_LINK}
              >
                <Icon className="size-4 shrink-0" strokeWidth={1.6} aria-hidden /> {label}
              </Link>
            ))}
          </div>
        </div>
      </nav>
    </div>
  );
}
