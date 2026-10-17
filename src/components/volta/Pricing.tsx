import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Plus } from "lucide-react";
import { type ReactNode } from "react";
import { Sparkle } from "./Logo";

const free = ["Missões diárias", "Timer de foco", "XP e níveis", "Mascote básico com duas cores", "Histórico básico", "Jornadas iniciais"];
const premium = ["Tudo do plano gratuito", "Biblioteca completa de jornadas", "Mais opções de personalização", "Estatísticas avançadas", "Jornadas personalizadas", "Mais ferramentas para planejar o foco"];

function Plan({ tag, title, sub, price, per, items, cta, highlight }: { tag: string; title: string; sub: string; price: string; per?: string; items: string[]; cta: ReactNode; highlight?: boolean }) {
  return (
    <div className={`relative flex flex-col rounded-3xl border p-8 ${highlight ? "border-primary/60 bg-primary-softer shadow-[var(--shadow-card)]" : "border-border bg-card"}`}>
      {highlight && (
        <span className="absolute -top-3 right-1/2 translate-x-1/2 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-primary/70 px-3 py-1 text-[0.62rem] font-semibold uppercase tracking-wider text-primary-foreground md:right-[25%] md:translate-x-0">
          <Sparkle className="h-3 w-3" /> Mais espaço para florescer
        </span>
      )}
      <p className="eyebrow">{tag}</p>
      <h3 className="mt-4 text-2xl font-bold">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{sub}</p>
      <p className="mt-8 flex items-end gap-2">
        <span className="font-display text-4xl font-bold tracking-tight">{price}</span>
        {per && <span className="pb-1 text-sm text-muted-foreground">{per}</span>}
      </p>
      <hr className="my-7" />
      <ul className="space-y-3 text-sm text-muted-foreground">
        {items.map((i) => (
          <li key={i} className="flex items-center gap-3"><Check className="h-4 w-4 text-subtle" />{i}</li>
        ))}
      </ul>
      <div className="mt-8">{cta}</div>
    </div>
  );
}

export function PricingCards({ annual = false, inApp = false, onSubscribe, isPremium = false }: { annual?: boolean; inApp?: boolean; onSubscribe?: () => void; isPremium?: boolean }) {
  return (
    <div className="mx-auto grid max-w-[800px] gap-6 md:grid-cols-2">
      <Plan
        tag="Gratuito" title="Seu primeiro passo" sub={inApp ? "O essencial para começar. E continuar." : "O essencial para uma rotina mais leve."} price="Grátis" items={free}
        cta={<Link to={inApp ? "/hoje" : "/cadastro"} className="btn-outline w-full py-3 text-sm">{inApp ? "Continuar no gratuito" : "Começar gratuitamente"} <ArrowRight className="h-4 w-4" /></Link>}
      />
      <Plan
        highlight tag="Premium" title="Seu próximo capítulo" sub={inApp ? "Mais caminhos para crescer no seu ritmo." : "Mais possibilidades para o seu foco."}
        price={annual ? "R$ 149,90" : "R$ 19,90"} per={annual ? "/ ano" : "/ mês"} items={premium}
        cta={inApp ? (
          <button onClick={onSubscribe} disabled={isPremium} className="btn-primary w-full py-3 text-sm disabled:opacity-60">{isPremium ? "Você já é Premium" : "Assinar o Premium"} <ArrowRight className="h-4 w-4" /></button>
        ) : (
          <Link to="/premium" className="btn-primary w-full py-3 text-sm">Conhecer o Premium <ArrowRight className="h-4 w-4" /></Link>
        )}
      />
    </div>
  );
}

export function Faq({ items }: { items: [string, string][] }) {
  return (
    <div className="mx-auto max-w-[720px] space-y-3">
      {items.map(([q, a]) => (
        <details key={q} className="card-soft group">
          <summary className="flex w-full cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 text-left font-display font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            {q}
            <Plus aria-hidden="true" className="h-4 w-4 shrink-0 text-primary transition-transform group-open:rotate-45" />
          </summary>
          <p className="px-6 pb-5 text-sm leading-relaxed text-muted-foreground">{a}</p>
        </details>
      ))}
    </div>
  );
}
