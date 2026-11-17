import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Info } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AuthLayout, Divider, SocialButtons } from "@/components/volta/AuthLayout";
import { useVolta } from "@/lib/volta-store";
import { pageSeo } from "@/lib/seo";

export const Route = createFileRoute("/cadastro")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Criar conta — Focli" },
      { name: "description", content: "Crie uma conta Focli para praticar para o ENEM e acompanhar seu progresso." },
      { property: "og:title", content: "Criar conta — Focli" },
      { property: "og:description", content: "Comece sua jornada com o Volti." },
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
      options: { data: { display_name: name.trim() }, emailRedirectTo: window.location.origin + "/hoje" },
    });
    setBusy(false);
    if (error) { toast.error(error.message.includes("registered") ? "Esse e-mail já tem conta. Que tal entrar?" : "Não deu certo. Confira os dados e tente de novo."); return; }
    if (data.session) navigate({ to: "/hoje" });
    else { toast.success("Conta criada! Agora é só entrar."); navigate({ to: "/entrar" }); }
  };

  return (
    <AuthLayout>
      {sent ? (
        <div className="text-center">
          <h1 className="text-3xl font-bold">Quase lá!</h1>
          <p className="mt-3 text-sm text-muted-foreground">Enviamos um link para <b className="break-all">{email}</b>. Abra seu e-mail para confirmar e começar.</p>
          <Link to="/entrar" className="btn-outline mt-8 w-full py-3 text-sm">Já confirmei, quero entrar</Link>
        </div>
      ) : (
        <>
          <h1 className="text-[2rem] font-bold leading-tight">Crie sua conta</h1>
          <p className="mt-3 text-sm text-muted-foreground">Pratique com questões oficiais e acompanhe seu progresso no ENEM.</p>
          <form onSubmit={submit} className="mt-8 space-y-5">
            <label htmlFor="signup-name" className="block text-xs font-medium text-muted-foreground">Como podemos chamar você?
              <input id="signup-name" required value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Seu primeiro nome" className="field mt-2" />
            </label>
            <label htmlFor="signup-email" className="block text-xs font-medium text-muted-foreground">E-mail
              <input id="signup-email" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" className="field mt-2" />
            </label>
            <label htmlFor="signup-password" className="block text-xs font-medium text-muted-foreground">Senha
              <input id="signup-password" required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Pelo menos 6 caracteres" className="field mt-2" />
            </label>
            <button disabled={busy} className="btn-primary w-full py-3.5 text-[0.95rem]">{busy ? "Criando..." : "Criar minha conta"} <ArrowRight className="h-4 w-4" /></button>
          </form>
          <Divider label="ou continue com" />
          <SocialButtons />
          <Divider label="ou, sem preencher nada" />
          <button onClick={() => { startGuest(); navigate({ to: "/hoje" }); }} className="btn-outline w-full py-3.5 text-[0.95rem]">Explorar como visitante <ArrowRight className="h-4 w-4" /></button>
          <p className="mt-6 text-center text-xs text-muted-foreground">Já tem conta? <Link to="/entrar" className="font-semibold text-primary">Entrar</Link></p>
          <div className="mt-8 flex gap-3 rounded-2xl border border-border bg-muted p-4 text-[0.7rem] leading-5 text-muted-foreground">
            <Info className="h-4 w-4 shrink-0 text-subtle" />
            No modo visitante, seu progresso fica apenas neste navegador e não é transferido automaticamente para uma conta. Com uma conta, os novos avanços ficam salvos para acessar em outros aparelhos.
          </div>
        </>
      )}
    </AuthLayout>
  );
}
