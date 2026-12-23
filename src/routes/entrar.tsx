import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AuthLayout, Divider, SocialButtons } from "@/components/volta/AuthLayout";
import { useVolta } from "@/lib/volta-store";
import { pageSeo } from "@/lib/seo";
import { oauthReturnPath } from "@/lib/oauth-return-path";

export const Route = createFileRoute("/entrar")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { next?: string } =>
    search["next"] === undefined ? {} : { next: oauthReturnPath(search["next"]) },
  head: () => ({
    meta: [
      { title: "Entrar — Focli" },
      {
        name: "description",
        content: "Entre no Focli para continuar sua preparação para o ENEM.",
      },
      { property: "og:title", content: "Entrar — Focli" },
      { property: "og:description", content: "Continue de onde parou com o mascote do Focli." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ...pageSeo("/entrar").meta,
    ],
    links: pageSeo("/entrar").links,
  }),
  component: Entrar,
});

function Entrar() {
  const { startGuest } = useVolta();
  const navigate = useNavigate();
  const next = oauthReturnPath(Route.useSearch().next);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      toast.error(
        error.message.includes("confirmed")
          ? "Confirme seu e-mail antes de entrar."
          : "E-mail ou senha não conferem.",
      );
      return;
    }
    if (next === "/") navigate({ to: "/hoje" });
    else window.location.replace(next);
  };

  const forgot = async () => {
    if (!email) {
      toast("Digite seu e-mail acima primeiro.");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + "/redefinir-senha",
    });
    if (error) {
      toast.error("Não deu para enviar agora.");
      return;
    }
    toast.success("Enviamos um link para criar uma nova senha.");
  };

  return (
    <AuthLayout next={next}>
      <h1 className="font-display text-[clamp(1.85rem,4vw,2.35rem)] leading-[1.12] font-semibold tracking-[-0.04em]">
        Entre no Focli
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[var(--enem-muted)]">
        Continue de onde parou e acompanhe seu progresso no ENEM.
      </p>
      <form onSubmit={submit} className="mt-8 space-y-5">
        <label htmlFor="login-email" className="block text-xs font-medium text-[var(--enem-muted)]">
          E-mail
          <input
            id="login-email"
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@exemplo.com"
            className="field mt-2"
          />
        </label>
        <label
          htmlFor="login-password"
          className="block text-xs font-medium text-[var(--enem-muted)]"
        >
          Senha
          <input
            id="login-password"
            required
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Sua senha"
            className="field mt-2"
          />
        </label>
        <button
          type="button"
          onClick={forgot}
          className="inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-4"
        >
          Esqueci minha senha
        </button>
        <button disabled={busy} className="btn-primary w-full py-3.5 text-[0.95rem]">
          {busy ? "Entrando..." : "Entrar"} <ArrowRight className="h-4 w-4" />
        </button>
      </form>
      <Divider label="ou continue com" />
      <SocialButtons next={next} />
      <Divider label="ou, sem preencher nada" />
      <button
        type="button"
        onClick={() => {
          startGuest({ origin: "/entrar" });
          navigate({ to: "/hoje" });
        }}
        className="btn-outline w-full py-3.5 text-[0.95rem]"
      >
        Explorar como visitante <ArrowRight className="h-4 w-4" />
      </button>
      <p className="mt-8 text-center text-xs text-[var(--enem-muted)]">
        Primeira vez por aqui?{" "}
        <Link
          to="/cadastro"
          search={next !== "/" ? { next } : {}}
          className="font-semibold text-primary"
        >
          Criar conta
        </Link>
      </p>
    </AuthLayout>
  );
}
