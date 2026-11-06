import { createFileRoute, Link } from "@tanstack/react-router";
import { Chip, EnemHeading } from "@/components/enem/ui";
import { usePractice } from "@/components/enem/PracticeContext";

export const Route = createFileRoute("/_volta/planos-enem")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ title: "Planos para o ENEM — Focli" }, { name: "robots", content: "noindex" }],
  }),
  component: Plans,
});

function Plans() {
  const { hasPlus } = usePractice();
  return (
    <div className="space-y-5">
      <EnemHeading
        label="Escolha seu plano"
        title="Pratique hoje. Revise melhor."
        description="Comece de graça. O Plus libera a prática ilimitada e reúne o que você errou."
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="enem-card flex flex-col gap-4 p-6">
          <Chip>PARA COMEÇAR</Chip>
          <h2 className="font-display text-3xl font-extrabold">Gratuito</h2>
          <p className="text-[#625b72]">Crie uma rotina de prática para o ENEM.</p>
          <ul className="flex-1 list-disc space-y-2 pl-5 text-sm">
            <li>Missão diária com questões oficiais</li>
            <li>Banco de questões com filtros por matéria e aplicação</li>
            <li>Gabarito oficial e resolução nas questões comentadas</li>
            <li>Progresso por área</li>
          </ul>
          <Link to="/hoje" className="enem-button enem-button-secondary">
            Praticar grátis
          </Link>
        </section>
        <section className="enem-hero flex flex-col gap-4 rounded-[18px] p-6">
          <Chip tone="lime">PARA PRATICAR E REVISAR MAIS</Chip>
          <h2 className="font-display text-3xl font-extrabold">Focli Plus</h2>
          <p className="text-[#e2d3f5]">Um lugar para tudo o que você errou.</p>
          <ul className="flex-1 list-disc space-y-2 pl-5 text-sm">
            <li>Tudo do Gratuito</li>
            <li>Prática ilimitada com as questões do banco</li>
            <li>Caderno com o histórico das questões erradas</li>
            <li>Gabarito, comentários disponíveis e nova tentativa quando quiser</li>
          </ul>
          <p className="text-sm text-[#e2d3f5]">
            {hasPlus
              ? "Seu acesso ao Caderno de Erros está ativo."
              : "Nesta versão, o acesso Plus usa sua assinatura ativa do Focli."}
          </p>
          {hasPlus && (
            <Link to="/caderno-de-erros" className="enem-button enem-button-lime">
              Abrir caderno →
            </Link>
          )}
        </section>
      </div>
    </div>
  );
}
