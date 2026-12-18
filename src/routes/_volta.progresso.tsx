import { createFileRoute, Link } from "@tanstack/react-router";
import { Award, Heart, Leaf, Lock, Sparkles, Target } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHead } from "@/components/volta/ui";
import { levelInfo, todayKey } from "@/lib/volta-data";
import { useVolta } from "@/lib/volta-store";
import { pageSeo } from "@/lib/seo";
import { AdvancedStatistics } from '@/components/volta/AdvancedStatistics';

export const Route = createFileRoute("/_volta/progresso")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Meu progresso — Focli" },
      { name: "description", content: "Olha o quanto você já caminhou: minutos de foco, missões e conquistas." },
      { property: "og:title", content: "Meu progresso — Focli" },
      { property: "og:description", content: "Não é sobre fazer mais. É sobre reconhecer cada avanço." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ...pageSeo("/progresso").meta,
    ],
    links: pageSeo("/progresso").links,
  }),
  component: Progresso,
});

const DAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

function Progresso() {
  const { state, xp, questionXp } = useVolta();
  const [period, setPeriod] = useState<"semana" | "tudo">("semana");

  const data = useMemo(() => {
    const now = new Date();
    const monday = new Date(now);
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    const weekKeys = Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return todayKey(d); });
    const inWeek = (k: string) => period === "tudo" || weekKeys.includes(k);
    const sessions = state.sessions.filter((s) => inWeek(todayKey(new Date(s.created_at))));
    const missions = state.missions.filter((m) => inWeek(m.day));
    const perDay = weekKeys.map((k) => state.sessions.filter((s) => todayKey(new Date(s.created_at)) === k).reduce((a, s) => a + s.minutes, 0));
    const activeDays = new Set(state.sessions.map((s) => todayKey(new Date(s.created_at))));
    const byDay: Record<string, number> = {};
    state.missions.forEach((m) => (byDay[m.day] = (byDay[m.day] ?? 0) + 1));
    return {
      minutes: sessions.reduce((a, s) => a + s.minutes, 0),
      missions: missions.length,
      sessions: sessions.length,
      xp: sessions.reduce((a, s) => a + s.xp, 0) + missions.reduce((a, m) => a + m.xp, 0),
      perDay, activeDays,
      allThree: Object.values(byDay).some((n) => n >= 3),
    };
  }, [state, period]);

  const max = Math.max(30, ...data.perDay);
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  const monthLabel = now.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  const achievements = [
    { t: "O primeiro passo", d: "Conclua sua primeira missão", ok: state.missions.length > 0, i: Leaf },
    { t: "Presença de verdade", d: "Responda uma questão ou conclua uma sessão", ok: state.sessions.length > 0 || questionXp > 0, i: Target },
    { t: "Um dia de vitórias", d: "Conclua as 3 missões", ok: data.allThree, i: Sparkles },
    { t: "Crescendo juntos", d: "Alcance o nível 2", ok: levelInfo(xp).level >= 2, i: Heart },
  ];

  return (
    <>
      <PageHead
        title="Olha o quanto você já caminhou."
        sub="Não é sobre fazer mais. É sobre reconhecer cada avanço."
        right={
          <div className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-border bg-muted p-1">
            {(["semana", "tudo"] as const).map((p) => (
              <button key={p} onClick={() => setPeriod(p)} className={`min-h-11 rounded-lg px-3 py-2 text-sm ${period === p ? "bg-card font-semibold text-primary shadow-sm" : "text-muted-foreground"}`}>{p === "semana" ? "Esta semana" : "Todo o período"}</button>
            ))}
          </div>
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[[data.minutes, "minutos de foco"], [data.missions, "missões concluídas"], [data.sessions, "sessões de foco"], [data.xp, "XP conquistados"]].map(([v, l]) => (
          <div key={l as string} className="card-soft min-w-0 p-3 sm:p-5"><p className="break-words font-display text-2xl font-bold sm:text-3xl">{v}</p><p className="mt-1 text-[0.7rem] text-subtle">{l}</p></div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="card-soft min-w-0 p-4 sm:p-6">
          <h2 className="font-bold">Seu ritmo de foco</h2>
          <p className="text-[0.7rem] text-subtle">Minutos de foco nesta semana</p>
          <div className="mt-6 grid h-44 grid-cols-7 items-end gap-1 sm:gap-3">
            {data.perDay.map((m, i) => (
              <div key={i} className="flex min-w-0 flex-col items-center gap-2">
                <span className="text-[0.6rem] text-subtle">{m || ""}</span>
                <div className="w-full max-w-9 rounded-t-lg bg-primary/80" style={{ height: `${(m / max) * 130 + 4}px`, opacity: m ? 1 : 0.15 }} />
                <span className="text-[0.62rem] text-subtle">{DAYS[i]}</span>
              </div>
            ))}
          </div>
          {data.perDay.every((m) => !m) && <p className="mt-4 text-center text-[0.7rem] text-subtle">Sua próxima sessão vai dar vida a este gráfico.</p>}
        </section>
        <section className="card-soft min-w-0 p-4 sm:p-6">
          <h2 className="font-bold">Cada dia conta</h2>
          <p className="text-[0.7rem] capitalize text-subtle">{monthLabel}</p>
          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[0.62rem]">
            {["S", "T", "Q", "Q", "S", "S", "D"].map((d, i) => <span key={i} className="py-1 text-subtle">{d}</span>)}
            {Array.from({ length: offset }).map((_, i) => <span key={`o${i}`} />)}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const k = todayKey(new Date(now.getFullYear(), now.getMonth(), i + 1));
              const on = data.activeDays.has(k);
              const isToday = i + 1 === now.getDate();
              return <span key={k} className={`grid aspect-square place-items-center rounded-lg ${on ? "bg-primary text-primary-foreground" : isToday ? "border border-primary text-primary" : "bg-muted text-muted-foreground"}`}>{i + 1}</span>;
            })}
          </div>
          <p className="mt-4 flex items-center gap-2 text-[0.62rem] text-subtle"><span className="h-2.5 w-2.5 rounded bg-primary" /> Dias com uma sessão de foco</p>
        </section>
      </div>

      <h2 className="mt-10 text-lg font-bold">Pequenas conquistas, grandes motivos</h2>
      <p className="mt-1 text-[0.7rem] text-muted-foreground">Cada conquista é uma lembrança do que você é capaz.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {achievements.map(({ t, d, ok, i: Icon }) => (
          <div key={t} className={`card-soft p-5 ${ok ? "border-primary/30 bg-primary-softer" : ""}`}>
            <span className={`grid h-11 w-11 place-items-center rounded-xl ${ok ? "bg-primary text-primary-foreground" : "bg-muted text-subtle"}`}>{ok ? <Icon className="h-5 w-5" /> : <Lock className="h-4 w-4" />}</span>
            <p className="mt-4 text-sm font-bold">{t}</p>
            <p className="text-[0.7rem] text-muted-foreground">{d}</p>
            <p className={`mt-3 text-[0.62rem] ${ok ? "font-semibold text-primary" : "text-subtle"}`}>{ok ? "Conquistada!" : "Ainda há um caminho bonito"}</p>
          </div>
        ))}
      </div>

      <section className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-primary-soft/70 p-6">
        <div className="flex items-center gap-4">
          <Award className="h-8 w-8 text-primary" strokeWidth={1.5} />
          <div>
            <p className="font-bold">Seu resumo: {xp} XP de pequenas vitórias.</p>
            <p className="text-[0.72rem] text-muted-foreground">{xp ? "Cada passo conta. Que tal mais cinco minutinhos?" : "Sua história está começando. Que tal reservar cinco minutos para você?"}</p>
          </div>
        </div>
        <Link to="/questoes" className="btn-primary px-5 py-3 text-sm">Praticar questões</Link>
      </section>
      <AdvancedStatistics />
    </>
  );
}
