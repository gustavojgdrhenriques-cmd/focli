import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AuthLayout } from "@/components/volta/AuthLayout";
import { pageSeo } from "@/lib/seo";

export const Route = createFileRoute("/redefinir-senha")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Nova senha — Focli" },
      { name: "description", content: "Crie uma nova senha para sua conta Focli." },
      { property: "og:title", content: "Nova senha — Focli" },
      { property: "og:description", content: "Crie uma nova senha para sua conta Focli." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ...pageSeo("/redefinir-senha").meta,
    ],
    links: pageSeo("/redefinir-senha").links,
  }),
  component: Reset,
});

function Reset() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) { toast.error("O link expirou. Peça um novo na tela de entrar."); return; }
    toast.success("Senha atualizada!");
    navigate({ to: "/hoje" });
  };
  return (
    <AuthLayout stay>
      <h1 className="text-[2rem] font-bold">Uma nova senha.</h1>
      <form onSubmit={submit} className="mt-8 space-y-5">
        <input aria-label="Nova senha" required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Nova senha" className="field" />
        <button className="btn-primary w-full py-3.5">Salvar senha</button>
      </form>
    </AuthLayout>
  );
}
