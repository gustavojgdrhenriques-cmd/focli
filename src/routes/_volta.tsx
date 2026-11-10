import { createFileRoute, Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  ListChecks,
  Cat,
  Clock,
  Compass,
  Home,
  LogOut,
  MoreHorizontal,
  Swords,
  User,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Logo, Sparkle } from "@/components/volta/Logo";
import { useVolta } from "@/lib/volta-store";
import { PracticeProvider } from "@/components/enem/PracticeContext";
import { EnemBrand } from "@/components/enem/ui";
import "@/components/enem/study.css";

export const Route = createFileRoute("/_volta")({
  staticData: { sitemap: false },
  component: AppShell,
});

const NAV = [
  { to: "/hoje", label: "Hoje", short: "Hoje", icon: Home },
  { to: "/questoes", label: "Questões", short: "Questões", icon: ListChecks },
  { to: "/caderno-de-erros", label: "Caderno de Erros", short: "Erros", icon: BookOpen },
  { to: "/progresso-enem", label: "Progresso", short: "Progresso", icon: BarChart3 },
  { to: "/arena", label: "Arena", short: "Arena", icon: Swords },
  { to: "/planos-enem", label: "Plus", short: "Plus", icon: BookOpen },
  { to: "/rotina", label: "Rotina de foco", short: "Rotina", icon: Clock },
  { to: "/foco", label: "Hora do foco", short: "Foco", icon: Clock },
  { to: "/progresso", label: "Progresso de foco", short: "Progresso de foco", icon: BarChart3 },
  { to: "/mascote", label: "Meu mascote", short: "Mascote", icon: Cat },
  { to: "/jornadas", label: "Jornadas", short: "Jornadas", icon: Compass },
] as const;

const MOBILE_PRIMARY_PATHS = new Set(["/hoje", "/questoes", "/caderno-de-erros", "/planos-enem"]);
const DESKTOP_PATHS = new Set([
  "/hoje",
  "/questoes",
  "/caderno-de-erros",
  "/progresso-enem",
  "/arena",
]);
const ENEM_PATHS = new Set([
  "/hoje",
  "/questoes",
  "/caderno-de-erros",
  "/progresso-enem",
  "/planos-enem",
]);
const MOBILE_MORE_PATHS = new Set([
  "/arena",
  "/progresso-enem",
  "/rotina",
  "/foco",
  "/progresso",
  "/mascote",
  "/jornadas",
]);
const MOBILE_PRIMARY = NAV.filter((item) => MOBILE_PRIMARY_PATHS.has(item.to));
const MOBILE_MORE = NAV.filter((item) => MOBILE_MORE_PATHS.has(item.to));
const ENEM_DESKTOP = NAV.filter((item) => DESKTOP_PATHS.has(item.to));

const TITLES: Record<string, string> = {
  "/hoje": "Hoje",
  "/questoes": "Questões do ENEM",
  "/caderno-de-erros": "Caderno de Erros",
  "/progresso-enem": "Progresso no ENEM",
  "/planos-enem": "Focli Plus",
  "/rotina": "Rotina de foco",
  "/foco": "Hora do foco",
  "/arena": "Arena",
  "/progresso": "Meu progresso",
  "/mascote": "Meu mascote",
  "/jornadas": "Jornadas",
  "/premium": "Premium",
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
  const privatePage = NAV.some(({ to }) => to === pathname);
  const enem = ENEM_PATHS.has(pathname);
  const owner =
    mode === "user" && session
      ? `user:${session.user.id}`
      : mode === "guest"
        ? "guest"
        : "unavailable";
  const hasPlus = mode === "user" && Boolean(session) && isPremium && !premiumError;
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
          className={`grid min-h-screen place-items-center bg-background p-6 ${enem ? "enem-shell" : ""}`}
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
        className={`grid min-h-screen place-items-center bg-background ${enem ? "enem-shell" : ""}`}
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
    <div
      className={enem ? "enem-shell min-h-screen md:flex" : "min-h-screen bg-background md:flex"}
    >
      <aside
        className={
          enem
            ? "sticky top-0 hidden h-dvh w-[232px] shrink-0 flex-col overflow-y-auto border-r border-(--enem-line) bg-(--enem-surface) px-6 py-9 md:flex"
            : "sticky top-0 hidden h-screen w-[222px] shrink-0 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar px-5 py-9 md:flex"
        }
      >
        {enem ? (
          <Link
            to="/"
            aria-label="Página inicial do Focli"
            className="inline-flex min-h-11 w-fit items-center"
          >
            <EnemBrand />
          </Link>
        ) : (
          <div className="px-3">
            <Logo />
          </div>
        )}
        <p
          className={
            enem
              ? "enem-kicker mt-10 text-(--enem-muted)"
              : "mt-12 px-3 text-[0.58rem] font-semibold uppercase tracking-[0.2em] text-subtle"
          }
        >
          {enem ? "Seu espaço de estudo" : "Um passo de cada vez"}
        </p>
        <nav
          className={enem ? "mt-3 space-y-1" : "mt-4 space-y-2"}
          aria-label="Navegação principal"
        >
          {(enem ? ENEM_DESKTOP : NAV).map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={
                enem
                  ? "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm text-(--enem-muted) hover:bg-(--enem-soft)"
                  : "flex items-center gap-3 rounded-xl px-3.5 py-3 text-[0.82rem] text-sidebar-foreground hover:bg-primary-softer"
              }
              activeProps={{
                className: enem
                  ? "bg-(--enem-soft) font-semibold !text-(--enem-ink)"
                  : "bg-sidebar-accent font-semibold !text-sidebar-accent-foreground",
                "aria-current": "page",
              }}
            >
              <Icon className="size-[18px] shrink-0" strokeWidth={1.6} aria-hidden /> {label}
              {to === "/jornadas" && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-mint-foreground/50" />
              )}
            </Link>
          ))}
        </nav>
        {!enem && (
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
        )}
        {enem && (
          <details className="my-4 shrink-0 rounded-lg text-xs text-(--enem-muted)">
            <summary className="cursor-pointer rounded-lg px-2 py-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
              Ferramentas de foco
            </summary>
            <div className="grid gap-1">
              <Link
                to="/rotina"
                className="flex min-h-11 items-center rounded-md px-2 hover:bg-(--enem-soft)"
              >
                Rotina de foco
              </Link>
              <Link
                to="/foco"
                className="flex min-h-11 items-center rounded-md px-2 hover:bg-(--enem-soft)"
              >
                Cronômetro
              </Link>
              <Link
                to="/progresso"
                className="flex min-h-11 items-center rounded-md px-2 hover:bg-(--enem-soft)"
              >
                Progresso de foco
              </Link>
              <Link
                to="/jornadas"
                className="flex min-h-11 items-center rounded-md px-2 hover:bg-(--enem-soft)"
              >
                Jornadas
              </Link>
              <Link
                to="/mascote"
                className="flex min-h-11 items-center rounded-md px-2 hover:bg-(--enem-soft)"
              >
                Volti
              </Link>
            </div>
          </details>
        )}
        {enem && (
          <div className="mt-auto shrink-0 border-t border-(--enem-line) pt-5">
            <p className="text-sm font-bold">Aprenda com cada erro.</p>
            <p className="mt-1 text-xs leading-relaxed text-(--enem-muted)">
              Caderno de Erros, comentários e novas tentativas no Focli Plus.
            </p>
            <Link
              to={hasPlus ? "/caderno-de-erros" : "/planos-enem"}
              className="inline-flex min-h-11 items-center text-xs font-semibold underline underline-offset-4"
              activeProps={{ "aria-current": "page" }}
            >
              {hasPlus ? "Abrir caderno →" : "Conhecer o Plus →"}
            </Link>
          </div>
        )}
        <div className="mt-5 flex shrink-0 items-center gap-3 border-t border-border pt-5">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-primary-soft font-display font-bold text-primary">
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.78rem] font-semibold">
              {mode === "none" ? "Visitante" : name}
            </p>
            <p className="text-[0.65rem] text-subtle">
              {mode === "guest"
                ? "Modo visitante"
                : isPremium
                  ? enem
                    ? "Focli Plus"
                    : "Premium"
                  : "Plano gratuito"}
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

      <div className="min-w-0 flex-1 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-0">
        <header
          className={
            enem
              ? "sticky top-0 z-10 flex min-h-[68px] items-center justify-between gap-2 border-b border-(--enem-line) bg-(--enem-surface) px-5 md:hidden"
              : "sticky top-0 z-10 flex h-[75px] items-center justify-between border-b border-border bg-card/90 px-5 backdrop-blur md:px-10"
          }
        >
          {enem ? (
            <Link
              to="/"
              aria-label="Página inicial do Focli"
              className="inline-flex min-h-11 shrink-0 items-center"
            >
              <EnemBrand />
            </Link>
          ) : (
            <div className="md:hidden">
              <Logo size="sm" />
            </div>
          )}
          <p className="hidden text-[0.7rem] text-subtle md:block">
            Seu cantinho de foco <span className="mx-3">/</span>{" "}
            <span className="text-foreground">{TITLES[pathname] ?? ""}</span>
          </p>
          <div className={enem ? "flex min-w-0 items-center gap-2" : "flex items-center gap-4"}>
            {mode === "guest" && (
              <Link
                to="/cadastro"
                className={
                  enem
                    ? "inline-flex min-h-11 items-center rounded-md px-2 text-xs font-semibold text-(--enem-ink) underline underline-offset-4"
                    : "inline-flex max-w-[11.5rem] items-center gap-2 truncate rounded-lg border border-border bg-muted px-2.5 py-1.5 text-[0.65rem] text-muted-foreground hover:text-primary sm:max-w-none"
                }
              >
                {!enem && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary/50" />}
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
              className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-bold text-primary"
            >
              {enem ? <Cat size={19} strokeWidth={1.6} aria-hidden /> : initial}
            </Link>
          </div>
        </header>
        <main
          id="conteudo-principal"
          tabIndex={-1}
          className={
            enem
              ? "mx-auto max-w-[1320px] px-5 py-7 md:px-8 md:py-10 lg:px-12 xl:px-16"
              : "mx-auto max-w-[1060px] px-5 py-8 md:px-10 md:py-10"
          }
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
        className={
          enem
            ? "fixed inset-x-0 bottom-0 z-20 border-t border-(--enem-line) bg-(--enem-surface) pb-[env(safe-area-inset-bottom)] md:hidden"
            : "fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        }
        onKeyDown={(event) => {
          if (event.key === "Escape" && moreOpen) {
            setMoreOpen(false);
            moreButton.current?.focus();
          }
        }}
      >
        <div className={enem ? "grid grid-cols-5 gap-1 px-2 py-1.5" : "grid grid-cols-5 px-0.5"}>
          {MOBILE_PRIMARY.map(({ to, short, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setMoreOpen(false)}
              className={`flex min-h-12 flex-col items-center justify-center gap-1 py-2.5 text-[0.62rem] text-muted-foreground ${enem ? "rounded-lg" : ""}`}
              activeProps={{
                className: enem
                  ? "bg-(--enem-soft) font-bold !text-(--enem-ink)"
                  : "!text-primary font-semibold",
                "aria-current": "page",
              }}
            >
              <Icon className="size-5" strokeWidth={1.6} aria-hidden /> {short}
            </Link>
          ))}
          <button
            ref={moreButton}
            type="button"
            aria-expanded={moreOpen}
            aria-controls="mobile-more-pages"
            onClick={() => setMoreOpen((open) => !open)}
            className={`flex min-h-12 flex-col items-center justify-center gap-1 py-2.5 text-[0.62rem] ${
              moreOpen || moreActive ? "font-semibold text-primary" : "text-muted-foreground"
            } ${enem ? "rounded-lg aria-expanded:bg-(--enem-soft)" : ""}`}
          >
            <MoreHorizontal className="h-5 w-5" strokeWidth={1.6} aria-hidden />
            Mais
          </button>
        </div>
        <div
          id="mobile-more-pages"
          hidden={!moreOpen}
          className={`absolute inset-x-0 bottom-full max-h-[60dvh] overflow-y-auto border-t border-border bg-card p-3 ${
            enem ? "" : "shadow-[0_-12px_40px_-28px_rgba(85,64,139,.45)]"
          }`}
        >
          <div className="grid grid-cols-2 gap-2">
            {MOBILE_MORE.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                onClick={() => setMoreOpen(false)}
                className={`flex min-h-11 items-center gap-2 border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-primary-softer ${enem ? "rounded-lg" : "rounded-xl"}`}
                activeProps={{
                  className: "border-primary/20 bg-primary-soft text-primary",
                  "aria-current": "page",
                }}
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
