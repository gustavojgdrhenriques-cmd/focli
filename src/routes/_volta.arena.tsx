import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight, Award, CalendarDays, Check, ChevronRight, Clock3,
  Crown, Flame, Gift, Heart, Medal, ShieldCheck, Sparkles,
  Swords, Target, Trophy, UserPlus, Users,
} from "lucide-react";
import { useState } from "react";
import { Mascot } from "@/components/volta/Mascot";
import { useVolta } from "@/lib/volta-store";
import { pageSeo } from "@/lib/seo";

export const Route = createFileRoute("/_volta/arena")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Arena — Focli" },
      { name: "description", content: "Seu espaço de evolução: ligas, rankings, amigos e desafios de foco." },
      ...pageSeo("/arena").meta,
    ],
    links: pageSeo("/arena").links,
  }),
  component: Arena,
});

type Section = "inicio" | "ranking" | "ligas" | "amigos" | "duelos" | "recompensas";
const sections: { id: Section; label: string; icon: typeof Trophy }[] = [
  { id: "inicio", label: "Visão geral", icon: Sparkles },
  { id: "ranking", label: "Ranking", icon: Trophy },
  { id: "ligas", label: "Ligas e temporadas", icon: Crown },
  { id: "amigos", label: "Amigos", icon: Users },
  { id: "duelos", label: "Duelos", icon: Swords },
  { id: "recompensas", label: "Recompensas", icon: Gift },
];
const card = "rounded-[1.4rem] border border-border bg-card shadow-[0_14px_40px_-32px_rgba(85,64,139,.35)]";
const eyebrow = "text-[0.65rem] font-extrabold uppercase tracking-[0.17em] text-primary";
const heading = "font-display text-xl font-extrabold tracking-tight text-foreground";
const mellow = "text-sm leading-6 text-muted-foreground";

function EmptyState({ icon: Icon, title, description, action }: {
  icon: typeof Trophy; title: string; description: string; action?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-4 px-5 py-9 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-2xl bg-primary-soft text-primary">
        <Icon aria-hidden className="h-7 w-7" />
      </div>
      <div className="max-w-sm">
        <h3 className="font-display text-base font-bold">{title}</h3>
        <p className="mt-2 text-xs leading-6 text-muted-foreground">{description}</p>
      </div>
      {action && <Link to="/foco" className="btn-primary px-5 py-3 text-xs">Ir para o timer <ArrowRight className="h-4 w-4" /></Link>}
    </div>
  );
}

function InfoTile({ icon: Icon, label, value, tone = "primary" }: {
  icon: typeof Trophy; label: string; value: string; tone?: "primary" | "mint" | "gold";
}) {
  const colors = {
    primary: "bg-primary-soft text-primary",
    mint: "bg-mint text-mint-foreground",
    gold: "bg-gold text-gold-foreground",
  };
  return (
    <div className={card + " flex items-center gap-4 p-5"}>
      <div className={"grid h-12 w-12 shrink-0 place-items-center rounded-xl " + colors[tone]}><Icon className="h-5 w-5" aria-hidden /></div>
      <div><p className="text-[0.7rem] text-muted-foreground">{label}</p><p className="font-display text-lg font-extrabold">{value}</p></div>
    </div>
  );
}

function Arena() {
  const [section, setSection] = useState<Section>("inicio");
  const { mode, state } = useVolta();
  const name = state.profile.display_name || "Você";
  const isAccount = mode === "user";

  return (
    <div className="space-y-7 pb-7">
      <div>
        <p className={eyebrow}>Espaço competitivo</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight md:text-4xl">A Arena é sua!</h1>
        <p className="mt-3 text-sm text-muted-foreground">Um lugar para evoluir no seu ritmo e celebrar cada conquista.</p>
      </div>

      <nav aria-label="Seções da Arena" className="flex gap-2 overflow-x-auto pb-2">
        {sections.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" onClick={() => setSection(id)} aria-current={section === id ? "page" : undefined}
            className={"inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring " +
              (section === id ? "border-primary/20 bg-primary-soft text-primary" : "border-border bg-card text-muted-foreground hover:bg-primary-softer")}>
            <Icon className="h-4 w-4" aria-hidden />{label}
          </button>
        ))}
      </nav>

      {!isAccount && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/15 bg-primary-softer p-4">
          <p className="text-xs leading-5 text-muted-foreground">Entre na sua conta para participar da Arena. O modo visitante não participa de rankings ou desafios.</p>
          <Link to="/entrar" className="btn-primary px-4 py-2.5 text-xs">Entrar <ArrowRight className="h-4 w-4" /></Link>
        </div>
      )}

      {section === "inicio" && (
        <>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
            <section className="relative min-h-[260px] overflow-hidden rounded-[1.75rem] border border-primary/10 bg-primary-soft p-7 sm:p-9">
              <span className="inline-flex rounded-full bg-card px-3 py-1.5 text-[0.65rem] font-bold uppercase tracking-wider text-primary">✦ Arena Focli</span>
              <h2 className="relative z-[1] mt-6 max-w-[440px] font-display text-2xl font-extrabold leading-tight tracking-tight md:text-3xl">
                O foco fica melhor<br/><span className="text-primary">quando evoluímos juntos.</span>
              </h2>
              <p className="relative z-[1] mt-3 max-w-[330px] text-xs leading-5 text-muted-foreground">Pequenos passos, grandes vitórias. Comece sua próxima sessão com o Volti.</p>
              <Link to="/foco" className="btn-primary relative z-[1] mt-5 px-5 py-3 text-xs">Continuar meu foco <ArrowRight className="h-4 w-4" /></Link>
              <Mascot stage={2} float={false} className="pointer-events-none absolute -bottom-10 -right-12 w-[200px] opacity-70 sm:right-1 sm:w-[230px]" />
            </section>
            <section className={card + " flex flex-col justify-between p-6"}>
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-gold px-3 py-1.5 text-[0.65rem] font-bold text-gold-foreground"><Medal className="h-3.5 w-3.5" /> Sua próxima liga</span>
                <h2 className="mt-5 font-display text-2xl font-extrabold">Uma conquista por vez</h2>
                <p className="mt-3 text-xs leading-6 text-muted-foreground">Sua liga e sua pontuação serão exibidas aqui quando o ranking competitivo estiver conectado aos registros validados.</p>
              </div>
              <button type="button" onClick={() => setSection("ligas")} className="mt-6 flex items-center justify-between text-left text-xs font-bold text-primary">Conhecer as ligas <ChevronRight className="h-4 w-4" /></button>
            </section>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <InfoTile icon={Target} label="Pontuação da Arena" value="Aguardando integração" />
            <InfoTile icon={Flame} label="Constância competitiva" value="Em preparação" tone="mint" />
            <InfoTile icon={Trophy} label="Posição semanal" value="A definir" tone="gold" />
          </div>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
            <section className={card}>
              <div className="flex flex-wrap items-start justify-between gap-3 p-6 pb-0">
                <div><h2 className={heading}>Ranking da semana</h2><p className="mt-2 text-xs text-muted-foreground">Uma competição baseada em foco validado.</p></div>
                <button onClick={() => setSection("ranking")} className="text-xs font-bold text-primary">Ver ranking <ArrowRight className="ml-1 inline h-3.5 w-3.5" /></button>
              </div>
              <EmptyState icon={Trophy} title="Seu pódio está sendo preparado" description="As colocações só aparecerão quando houver pontuação competitiva verificada. Não exibimos participantes fictícios." action />
            </section>
            <div className="space-y-5">
              <section className={card + " p-6"}><span className="grid h-11 w-11 place-items-center rounded-xl bg-peach text-peach-foreground"><Swords className="h-5 w-5" /></span><h2 className="mt-4 font-display text-lg font-extrabold">Duelo de foco</h2><p className="mt-2 text-xs leading-6 text-muted-foreground">Desafie amigos para uma meta de foco — sem apostas, só evolução.</p><button onClick={() => setSection("duelos")} className="mt-5 text-xs font-bold text-primary">Conhecer duelos <ArrowRight className="ml-1 inline h-3.5 w-3.5" /></button></section>
              <section className={card + " p-6"}><span className="grid h-11 w-11 place-items-center rounded-xl bg-mint text-mint-foreground"><Heart className="h-5 w-5" /></span><h2 className="mt-4 font-display text-lg font-extrabold">Crescer em companhia</h2><p className="mt-2 text-xs leading-6 text-muted-foreground">Em breve, convites e amizades tornarão sua jornada ainda mais especial.</p><button onClick={() => setSection("amigos")} className="mt-5 text-xs font-bold text-primary">Ver amigos <ArrowRight className="ml-1 inline h-3.5 w-3.5" /></button></section>
            </div>
          </div>
        </>
      )}

      {section === "ranking" && (
        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <section className={card + " p-6"}><p className={eyebrow}>Ranking semanal</p><h2 className={heading + " mt-2"}>Cada passo conta ✦</h2><p className={mellow + " mt-2"}>Uma classificação justa depende de minutos validados pelo servidor, não apenas do contador local.</p><EmptyState icon={Trophy} title="Ainda não há classificação disponível" description="O ranking será conectado à pontuação validada antes de permitir disputas entre usuários." action /></section>
          <section className={card + " p-6"}><p className={eyebrow}>Seu desempenho</p><h2 className={heading + " mt-2"}>{name}</h2><p className={mellow + " mt-3"}>Sua posição, os minutos elegíveis e a evolução semanal aparecerão aqui após a ativação do ranking.</p><div className="mt-8 rounded-xl bg-mint p-4 text-xs leading-6 text-mint-foreground"><ShieldCheck className="mb-2 h-5 w-5" />Pontuação competitiva somente com foco validado. Sem XP duplicado.</div></section>
        </div>
      )}

      {section === "ligas" && (
        <div className="space-y-5">
          <section className="relative overflow-hidden rounded-[1.7rem] border border-primary/10 bg-primary-soft p-7"><span className={eyebrow}>Temporadas</span><h2 className="mt-3 font-display text-2xl font-extrabold">Sua evolução tem capítulos.</h2><p className={mellow + " mt-3 max-w-lg"}>Cada temporada terá metas, promoção e reconhecimento. As datas e as regras serão divulgadas antes da estreia.</p><CalendarDays className="absolute right-7 top-7 h-16 w-16 text-primary/15" aria-hidden /></section>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: "Bronze", tone: "bg-peach text-peach-foreground" },
              { label: "Prata", tone: "bg-muted text-muted-foreground" },
              { label: "Ouro", tone: "bg-gold text-gold-foreground" },
              { label: "Diamante", tone: "bg-primary-soft text-primary" },
              { label: "Mestre", tone: "bg-[#fce9f4] text-[#a85a89]" },
            ].map((league) => <div key={league.label} className={card + " flex flex-col items-center p-6 text-center"}><span className={"grid h-16 w-16 place-items-center rounded-full " + league.tone}><Medal className="h-8 w-8" /></span><h3 className="mt-4 font-display text-base font-bold">{league.label}</h3><p className="mt-2 text-[0.65rem] text-muted-foreground">Liga planejada</p></div>)}
          </div>
          <section className={card + " p-6"}><h2 className={heading}>Temporada inaugural</h2><p className={mellow + " mt-2"}>As classificações, critérios de promoção, duração e recompensas ainda precisam ser implementados e publicados de forma transparente.</p></section>
        </div>
      )}

      {section === "amigos" && (
        <section className={card + " p-6"}><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-mint text-mint-foreground"><Users className="h-5 w-5" /></span><div><h2 className={heading}>Foco em companhia</h2><p className="text-xs text-muted-foreground">Conexões e rivalidades saudáveis.</p></div></div><EmptyState icon={UserPlus} title="Seus amigos terão um espaço aqui" description="Convites, solicitações e comparações exigem uma camada social com permissões e privacidade. Essa integração ainda não está ativa." /></section>
      )}

      {section === "duelos" && (
        <section className={card + " p-6"}><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-peach text-peach-foreground"><Swords className="h-5 w-5" /></span><div><h2 className={heading}>Duelo de foco</h2><p className="text-xs text-muted-foreground">Estude junto, avance no seu ritmo.</p></div></div><EmptyState icon={Swords} title="Desafios 1 × 1 estão chegando" description="Os duelos terão metas, prazos, aceite de convite e apuração por tempo de foco validado. Ainda não é possível criar partidas reais." action /></section>
      )}

      {section === "recompensas" && (
        <div className="space-y-5"><section className="rounded-[1.7rem] bg-mint p-7"><p className="text-[0.65rem] font-bold uppercase tracking-widest text-mint-foreground">Recompensas da Arena</p><h2 className="mt-3 font-display text-2xl font-extrabold">Pequenas vitórias merecem brilho. ✦</h2><p className={mellow + " mt-3"}>Medalhas, títulos e itens cosméticos. Sem necessidade de gastar dinheiro.</p></section>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Flame, title: "Constância", desc: "Complete sete dias de foco elegível", tone: "bg-mint text-mint-foreground" },
              { icon: Swords, title: "Duelista", desc: "Conquiste cinco duelos", tone: "bg-primary-soft text-primary" },
              { icon: Medal, title: "Rumo ao Ouro", desc: "Alcance a liga Ouro", tone: "bg-gold text-gold-foreground" },
              { icon: Users, title: "Sempre por perto", desc: "Crie três amizades na Arena", tone: "bg-[#fce9f4] text-[#a85a89]" },
              { icon: Award, title: "Ametista", desc: "Alcance a liga Diamante", tone: "bg-primary-soft text-primary" },
              { icon: Clock3, title: "Mestre do Foco", desc: "Registre 30 horas elegíveis na temporada", tone: "bg-peach text-peach-foreground" },
            ].map(({ icon: Icon, title, desc, tone }) => <article key={title} className={card + " p-6"}><span className={"grid h-14 w-14 place-items-center rounded-2xl " + tone}><Icon className="h-7 w-7" /></span><h3 className="mt-5 font-display text-lg font-extrabold">{title}</h3><p className="mt-2 text-xs leading-6 text-muted-foreground">{desc}</p><span className="mt-4 inline-flex rounded-full bg-muted px-3 py-1.5 text-[0.65rem] font-bold text-muted-foreground">Em preparação</span></article>)}
          </div>
        </div>
      )}
      <p className="flex items-center gap-2 border-t border-border pt-5 text-[0.7rem] text-subtle"><Check className="h-3.5 w-3.5" aria-hidden /> Prévia de interface. Recursos sociais e competitivos serão habilitados após a integração segura.</p>
    </div>
  );
}
