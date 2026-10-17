import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { useVolta } from '@/lib/volta-store';
import { dayOffset, localDay } from '@/lib/premium-policy';

export function AdvancedStatistics() {
  const { isPremium, session, getStatistics } = useVolta();
  const [period, setPeriod] = useState(7);
  const [zone, setZone] = useState<string | null>(null);
  const [end, setEnd] = useState('');
  useEffect(() => { const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone; setZone(timezone); setEnd(localDay(new Date().toISOString(), timezone)); }, []);
  const start = end ? dayOffset(end, 1 - period) : '';
  const query = useQuery({ queryKey: ['advanced-statistics', session?.user.id, start, period, zone], queryFn: () => getStatistics(start, period, zone ?? 'America/Fortaleza'), enabled: isPremium && !!zone && !!start });
  const data = query.data;
  return <section className="mt-10 border-t border-border pt-8"><div className="flex flex-wrap justify-between gap-3"><h2 className="text-xl font-bold">Estatísticas avançadas</h2>{isPremium && <select className="field w-auto" aria-label="Período das estatísticas" value={period} onChange={e => setPeriod(Number(e.target.value))}><option value={1}>Hoje</option><option value={7}>Últimos 7 dias</option><option value={30}>Últimos 30 dias</option><option value={90}>Últimos 90 dias</option></select>}</div>
    {!isPremium ? <><p className="mt-3 text-sm text-muted-foreground">Compare períodos, veja seu histórico diário e acompanhe a distribuição do foco na semana.</p><Button asChild variant="outline" className="mt-4"><Link to="/premium">Conhecer o Premium</Link></Button></> : <>
      <p className="mt-3 text-xs text-muted-foreground">{start} a {end} · Fuso: {zone}</p>
      {query.isPending && <p role="status" className="mt-4 text-sm">Calculando seu histórico…</p>}
      {query.isError && <div role="alert" className="mt-4 text-sm text-destructive">Não foi possível recuperar as estatísticas. <Button variant="outline" onClick={() => { void query.refetch(); }}>Tentar novamente</Button></div>}
      {data && <>
        <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">{[[data.minutes, 'Minutos de foco'], [data.sessions, 'Sessões concluídas'], [data.missions, 'Missões concluídas'], [data.tasks, 'Tarefas planejadas concluídas']].map(([value, label]) => <div className="card-soft p-4" key={label}><p className="text-2xl font-bold">{value}</p><p className="mt-1 text-xs text-muted-foreground">{label}</p></div>)}</div>
        <p className="mt-4 text-sm text-muted-foreground">Período anterior de {period} {period === 1 ? 'dia' : 'dias'}: {data.previousMinutes} minutos. Diferença: {data.minutes - data.previousMinutes} minutos.</p>
        <p className="mt-2 text-sm text-muted-foreground">{data.activeDays} dias com foco no período · sequência atual de {data.streak} dias com sessões concluídas.</p>
        {!data.sessions && <p className="my-5 text-sm text-muted-foreground">Nenhuma sessão concluída neste período. Conclua uma sessão para começar seu histórico de foco.</p>}
        <h3 className="mt-6 font-semibold">Foco por dia</h3><div className="mt-3 max-h-80 overflow-auto"><table className="w-full text-left text-sm"><caption className="sr-only">Histórico de minutos e sessões concluídas por dia</caption><thead><tr className="border-b border-border"><th className="py-2">Dia</th><th>Minutos</th><th>Sessões</th><th className="hidden sm:table-cell">Foco</th></tr></thead><tbody>{data.daily.map(item => <tr className="border-b border-border" key={item.day}><td className="py-2">{item.day}</td><td>{item.minutes}</td><td>{item.sessions}</td><td className="hidden w-1/3 sm:table-cell"><progress className="h-2 w-full accent-primary" value={item.minutes} max={Math.max(1, ...data.daily.map(d => d.minutes))} aria-label={`${item.day}: ${item.minutes} minutos`} /></td></tr>)}</tbody></table></div>
        <h3 className="mt-6 font-semibold">Distribuição semanal · minutos</h3><div className="mt-3 grid grid-cols-7 gap-1">{data.weekdays.map((minutes, i) => <div className="text-center" key={i}><p className="text-xs">{minutes}</p><progress className="my-2 h-3 w-full accent-primary" value={minutes} max={Math.max(1, ...data.weekdays)} aria-label={`${['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'][i]}: ${minutes} minutos`} /><p className="text-xs text-muted-foreground">{['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'][i]}</p></div>)}</div>
      </>}
    </>}
  </section>;
}