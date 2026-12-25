import { createFileRoute, Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { BookOpen, Home, ListChecks, MoreHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PracticeProvider } from "@/components/enem/PracticeContext";
import { AppSubNav } from "@/components/site/AppSubNav";
import { SiteHeader } from "@/components/site/SiteHeader";
import { useVolta } from "@/lib/volta-store";
import "@/components/enem/study.css";

export const Route = createFileRoute("/_volta")({
  staticData: { sitemap: false },
  component: AppShell,
});

const PRIMARY = [
  { to: "/hoje", label: "Hoje", short: "Hoje", icon: Home },
  { to: "/questoes", label: "Questões", short: "Questões", icon: ListChecks },
  { to: "/caderno-de-erros", label: "Caderno de Erros", short: "Erros", icon: BookOpen },
  { to: "/progresso-enem", label: "Progresso" },
] as const;

const SUPPORT = [
  { to: "/materiais", label: "Materiais" },
  { to: "/plano-de-estudos-enem", label: "Plano de estudos" },
  { to: "/premium", label: "Upgrade / Plus" },
] as const;

const MOBILE_PRIMARY = PRIMARY.filter((item) => item.to !== "/progresso-enem");
const MOBILE_MORE = [PRIMARY.find((item) => item.to === "/progresso-enem")!, ...SUPPORT];
const GATED_PATHS = new Set<string>([
  ...PRIMARY.map((item) => item.to),
  "/arena",
  "/rotina",
  "/progresso",
  "/jornadas",
  "/mascote",
]);
const ALLOWED_DIRECT_ORIGINS = ["ig_bio"] as const;
const ACTIVE_LINK = {
  className: "bg-(--enem-soft) font-bold !text-(--enem-ink)",
  "aria-current": "page" as const,
};

function AppShell() {
  const {
    mode,
    session,
    isPremium,
    premiumError,
    dataError,
    refreshData,
    enemPractice,
    startGuest,
  } = useVolta();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreButton = useRef<HTMLButtonElement>(null);
  const privatePage = GATED_PATHS.has(pathname);
  const directMission =
    pathname === "/questoes" &&
    typeof search === "object" &&
    search !== null &&
    "sessao" in search &&
    (search as { sessao?: unknown }).sessao === "missao";
  const rawOrigin =
    typeof search === "object" && search !== null && "origem" in search
      ? (search as { origem?: unknown }).origem
      : undefined;
  const directOrigin =
    typeof rawOrigin === "string" &&
    (ALLOWED_DIRECT_ORIGINS as readonly string[]).includes(rawOrigin)
      ? rawOrigin
      : "link_direto";
  const owner =
    mode === "user" && session
      ? "user:" + session.user.id
      : mode === "guest"
        ? "guest"
        : "unavailable";
  const hasPlus = mode === "user" && Boolean(session) && isPremium && !premiumError;
  const moreActive = MOBILE_MORE.some(({ to }) => to === pathname);

  useEffect(() => {
    if (mode !== "none" || !privatePage || dataError) return;
    if (directMission) {
      startGuest({ origin: directOrigin });
      return;
    }
    void navigate({ to: "/entrar" });
  }, [mode, privatePage, dataError, directMission, directOrigin, navigate, startGuest]);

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

  return (
    <div className="enem-shell min-h-dvh">
      <SiteHeader />
      <AppSubNav />
      <div className="min-w-0 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-0">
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
        <div className="grid grid-cols-4 gap-1 px-2 py-1.5">
          {MOBILE_PRIMARY.map(({ to, short, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setMoreOpen(false)}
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
            {MOBILE_MORE.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                onClick={(event) => {
                  setMoreOpen(false);
                  if (event.detail === 0) moreButton.current?.focus();
                }}
                className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold hover:bg-muted"
                activeProps={ACTIVE_LINK}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      </nav>
    </div>
  );
}
