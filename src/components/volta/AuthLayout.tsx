import { useNavigate } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/site/SiteHeader";
import { Mascot } from "@/components/volta/Mascot";
import { lovable } from "@/integrations/lovable/index";
import { oauthReturnPath } from "@/lib/oauth-return-path";
import { useVolta } from "@/lib/volta-store";
import "@/components/enem/study.css";

export function AuthLayout({
  children,
  stay = false,
  next = "/",
}: {
  children: ReactNode;
  stay?: boolean;
  next?: string;
}) {
  const { mode } = useVolta();
  const navigate = useNavigate();
  useEffect(() => {
    if (mode !== "user" || stay) return;
    let stored = "";
    try {
      stored = sessionStorage.getItem("focli-auth-next") ?? "";
      if (stored) sessionStorage.removeItem("focli-auth-next");
    } catch {
      stored = "";
    }
    const target = oauthReturnPath(next !== "/" ? next : stored);
    if (target !== "/") {
      window.location.replace(target);
      return;
    }
    navigate({ to: "/hoje" });
  }, [mode, navigate, stay, next]);

  return (
    <div className="enem-shell min-h-screen">
      <SiteHeader />
      <div className="mx-auto flex min-h-screen max-w-[1280px] flex-col px-5 sm:px-8 lg:px-14">
        <div className="grid flex-1 gap-6 py-7 md:grid-cols-[0.9fr_1.1fr] lg:gap-10 lg:py-10">
          <aside className="hidden min-w-0 flex-col justify-center gap-8 py-4 md:flex lg:gap-10">
            <div className="flex items-center gap-3">
              <Mascot alt="" size={72} className="shrink-0" />
              <p className="enem-kicker">Estude para o ENEM</p>
            </div>
            <div className="max-w-md">
              <p className="font-display text-[clamp(2rem,4vw,3.15rem)] leading-[1.08] font-semibold tracking-[-0.04em]">
                Um pouco de prática <em className="font-normal not-italic">todo dia.</em>
              </p>
              <p className="mt-4 max-w-sm leading-relaxed text-[var(--enem-muted)]">
                Responda questões oficiais e acompanhe seu progresso a cada tentativa.
              </p>
            </div>
            <p className="text-xs text-[var(--enem-muted)]">Questões das provas do Inep</p>
          </aside>

          <main
            id="conteudo-principal"
            tabIndex={-1}
            className="enem-card flex min-w-0 items-center px-5 py-9 sm:px-10 sm:py-12 [--color-input:var(--enem-control)] [--color-subtle:var(--enem-muted)] [--foreground:var(--enem-ink)] [--muted:var(--enem-soft)] [--muted-foreground:var(--enem-muted)] [--subtle:var(--enem-muted)] [&_.btn-outline]:min-h-11 [&_.btn-primary]:min-h-11 [&_.btn-primary:hover]:transform-none [&_.field]:min-h-11 [&_.field]:text-base"
          >
            <div className="mx-auto w-full max-w-[390px]">
              <div className="mb-6 flex items-center gap-3 md:hidden">
                <Mascot alt="" size={48} className="shrink-0" />
                <p className="enem-kicker">Estude para o ENEM</p>
              </div>
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export function SocialButtons({ next = "/" }: { next?: string }) {
  const go = async (provider: "google") => {
    const target = oauthReturnPath(next);
    try {
      if (target !== "/") sessionStorage.setItem("focli-auth-next", target);
    } catch {
      /* the return query still travels with the redirect when storage is blocked */
    }
    const r = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri:
        window.location.origin +
        "/entrar" +
        (target !== "/" ? `?next=${encodeURIComponent(target)}` : ""),
    });
    if (r.error) toast.error("Não deu para entrar agora. Tente de novo.");
  };
  return (
    <div className="grid gap-3">
      <button
        type="button"
        onClick={() => go("google")}
        className="btn-outline py-3 text-sm text-foreground"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
          <path
            fill="#4285F4"
            d="M22.5 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8Z"
          />
          <path
            fill="#34A853"
            d="M12 23c3 0 5.4-1 7.2-2.7l-3.5-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.4-1.9-6.2-4.5H2.2v2.8A11 11 0 0 0 12 23Z"
          />
          <path
            fill="#FBBC05"
            d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.2a11 11 0 0 0 0 9.9l3.6-2.8Z"
          />
          <path
            fill="#EA4335"
            d="M12 5.4c1.6 0 3 .6 4.2 1.7l3.1-3.1C17.4 2.2 15 1 12 1 7.7 1 4 3.5 2.2 7.1l3.6 2.8c.9-2.6 3.3-4.5 6.2-4.5Z"
          />
        </svg>
        Google
      </button>
    </div>
  );
}

export function Divider({ label }: { label: string }) {
  return (
    <div className="my-6 flex items-center gap-3 text-xs text-subtle">
      <span className="h-px flex-1 bg-[var(--enem-line)]" />
      {label}
      <span className="h-px flex-1 bg-[var(--enem-line)]" />
    </div>
  );
}
