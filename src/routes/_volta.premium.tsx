import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Faq, PricingCards } from "@/components/volta/Pricing";

export const Route = createFileRoute("/_volta/premium")({
  head: () => ({
    meta: [
      { title: "VOLTA Premium — Mais possibilidades, o mesmo ritmo" },
      { name: "description", content: "Jornadas completas, mais cores para o Volti e estatísticas avançadas. R$ 19,90/mês ou R$ 149,90/ano." },
      { property: "og:title", content: "VOLTA Premium" },
      { property: "og:description", content: "Um espaço extra para o seu foco florescer." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Premium,
});

function Premium() {
  const [annual, setAnnual] = useState(true);
  return (
    <div className="text-center">
      <p className="eyebrow">VOLTA Premium</p>
      <h1 className="mt-4 text-3xl font-bold leading-tight md:text-[2.3rem]">Mais possibilidades.<br />O mesmo ritmo: o seu.</h1>
      <p className="mt-4 text-sm text-muted-foreground">Um espaço extra para o seu foco florescer. Sem cobrança para ser perfeito.</p>
      <div className="mb-12 mt-8 inline-flex rounded-xl border border-border bg-muted p-1">
        <button onClick={() => setAnnual(false)} className={`rounded-lg px-5 py-2 text-[0.75rem] ${!annual ? "bg-card font-semibold text-primary shadow-sm" : "text-muted-foreground"}`}>Mensal</button>
        <button onClick={() => setAnnual(true)} className={`rounded-lg px-5 py-2 text-[0.75rem] ${annual ? "bg-card font-semibold text-primary shadow-sm" : "text-muted-foreground"}`}>Anual <span className="ml-1 rounded bg-mint px-1.5 py-0.5 text-[0.6rem] text-mint-foreground">Economize 37%</span></button>
      </div>
      <div className="text-left"><PricingCards annual={annual} inApp /></div>
      <p className="mt-6 text-[0.7rem] text-subtle">Os pagamentos ainda não estão ativos. Nenhuma cobrança é feita.</p>
      <h2 className="mb-8 mt-16 text-2xl font-bold">Um pouco mais de clareza</h2>
      <div className="text-left">
        <Faq items={[
          ["Isso é uma assinatura real?", "Ainda não. Os planos estão em preparação e nenhum pagamento é feito por enquanto."],
          ["O que muda ao experimentar o Premium?", "Você terá acesso à biblioteca completa de jornadas, mais cores para o seu companheiro e estatísticas avançadas."],
          ["Posso continuar gratuitamente?", "Sempre. Missões, timer de foco, XP e seu companheiro continuam gratuitos."],
        ]} />
      </div>
    </div>
  );
}
