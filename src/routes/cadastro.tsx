import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Info } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AuthLayout, Divider, SocialButtons } from "@/components/volta/AuthLayout";
import { useVolta } from "@/lib/volta-store";
import { oauthReturnPath } from "@/lib/oauth-return-path";
import { pageSeo } from "@/lib/seo";

export const Route = createFileRoute("/cadastro")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { next?: string } =>
    search["next"] === undefined ? {} : { next: oauthReturnPath(search["next"]) },
  head: () => ({
    meta: [
      { title: "Criar conta — Focli" },
      { name: "description", content: "Crie uma conta Focli para praticar para o ENEM e acompanhar seu progresso." },
      { property: "og:title", content: "Criar conta — Focli" },
      { property: "og:description", content: "Comece sua jornada com o mascote do Focli." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ...pageSeo("/cadastro").meta,
    ],
    links: pageSeo("/cadastro").links,
  }),
  component: Cadastro,
});

function Cadastro() {
  const { startGuest } = useVolta();
  const navigate = useNavigate();
  const next = oauthReturnPath(Route.useSearch().next);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: name.trim() } },
    });
    setBusy(false);
    if (error) { toast.error(error.message.includes("registered") ? "Esse e-mail já tem conta. Que tal entrar?" : "Não deu certo. Confira os dados e tente de novo."); return; }
    if (data.session) {
      if (next !== "/") window.location.replace(next);
      else navigate({ to: "/hoje" });
    } else {
      toast.success("Conta criada! Agora é só entrar.");
      void navigate({ to: "/entrar", search: next !== "/" ? { next } : {} });
    }
  };

  return (
    <AuthLayout>
      <>
          <h1 className="font-display text-[clamp(1.85rem,4vw,2.35rem)] leading-[1.12] font-semibold tracking-[-0.04em]">Crie sua conta</h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--enem-muted)]">Pratique com questões oficiais e acompanhe seu progresso no ENEM.</p>
          <form onSubmit={submit} className="mt-8 space-y-5">
            <label htmlFor="signup-name" className="block text-xs font-medium text-[var(--enem-muted)]">Como podemos chamar você?
              <input id="signup-name" required value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Seu primeiro nome" className="field mt-2" />
            </label>
            <label htmlFor="signup-email" className="block text-xs font-medium text-[var(--enem-muted)]">E-mail
              <input id="signup-email" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" className="field mt-2" />
            </label>
            <label htmlFor="signup-password" className="block text-xs font-medium text-[var(--enem-muted)]">Senha
              <input id="signup-password" required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Pelo menos 6 caracteres" className="field mt-2" />
            </label>
            <button disabled={busy} className="btn-primary w-full py-3.5 text-[0.95rem]">{busy ? "Criando..." : "Criar minha conta"} <ArrowRight className="h-4 w-4" /></button>
          </form>
          <Divider label="ou continue com" />
          <SocialButtons next={next} />
          <Divider label="ou, sem preencher nada" />
          <button onClick={() => { startGuest({ origin: "/cadastro" }); navigate({ to: "/hoje" }); }} className="btn-outline w-full py-3.5 text-[0.95rem]">Explorar como visitante <ArrowRight className="h-4 w-4" /></button>
          <p className="mt-6 text-center text-xs text-[var(--enem-muted)]">Já tem conta? <Link to="/entrar" search={next !== "/" ? { next } : {}} className="font-semibold text-primary">Entrar</Link></p>
          <div className="mt-8 flex gap-3 rounded-2xl border border-border bg-muted p-4 text-[0.7rem] leading-5 text-[var(--enem-muted)]">
            <Info className="h-4 w-4 shrink-0 text-subtle" />
            No modo visitante, seu progresso fica apenas neste navegador e não é transferido automaticamente para uma conta. Com uma conta, os novos avanços ficam salvos para acessar em outros aparelhos.
          </div>
        </>
    </AuthLayout>
  );
}
