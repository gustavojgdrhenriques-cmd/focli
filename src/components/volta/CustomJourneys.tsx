import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useVolta } from '@/lib/volta-store';
import { journeyProgress, type CustomJourney } from '@/lib/premium-policy';

export function CustomJourneys() {
  const { isPremium, customJourneys, saveJourney, deleteJourney, premiumError, refreshDocuments } = useVolta();
  const [draft, setDraft] = useState<CustomJourney | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [remove, setRemove] = useState<CustomJourney | null>(null);
  const save = async (doc: CustomJourney, fresh = false) => {
    setBusy(true);
    try { await saveJourney(doc, fresh); setDraft(null); toast.success('Jornada salva.'); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Não foi possível salvar.'); }
    finally { setBusy(false); }
  };
  const toggle = (doc: CustomJourney, index: number) => {
    const steps = doc.steps.map((step, i) => i === index ? { ...step, done: !step.done } : step);
    void save({ ...doc, steps, status: steps.length && steps.every(s => s.done) ? 'completed' : 'active' });
  };
  return <section className="mt-10 border-t border-border pt-8">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Minhas jornadas personalizadas</h2>
      {isPremium && <Button onClick={() => { setIsNew(true); setDraft({ id: crypto.randomUUID(), title: '', description: '', status: 'draft', steps: [], revision: 0 }); }} disabled={busy}><Plus /> Nova jornada</Button>}
    </div>
    {!isPremium ? <div className="mt-4"><p className="text-sm text-muted-foreground">Crie seus próprios caminhos com etapas, pausas e progresso salvo na sua conta.</p><Button asChild variant="outline" className="mt-4"><Link to="/premium">Conhecer o Premium</Link></Button></div> : <>
      {premiumError && <div role="alert" className="my-4 text-sm text-destructive">{premiumError} <Button variant="outline" onClick={() => { void refreshDocuments().catch(() => toast.error('Tente novamente.')); }}>Tentar novamente</Button></div>}
      {draft && <form className="mt-5 space-y-4 border-y border-border py-5" onSubmit={e => { e.preventDefault(); void save(draft, isNew); }}>
        <label className="block text-sm">Título<input className="field mt-2" required maxLength={120} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} /></label>
        <label className="block text-sm">Descrição<textarea className="field mt-2" maxLength={2000} value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} /></label>
        <ol className="space-y-2">{draft.steps.map((step, index) => <li key={step.id} className="flex items-center gap-1">
          <input aria-label={`Etapa ${index + 1}`} className="field min-w-0 flex-1" required maxLength={200} value={step.title} onChange={e => setDraft({ ...draft, steps: draft.steps.map(s => s.id === step.id ? { ...s, title: e.target.value } : s) })} />
          <Button type="button" variant="ghost" size="icon" aria-label="Mover etapa para cima" title="Mover para cima" disabled={index === 0} onClick={() => { const steps = [...draft.steps]; const prior = steps[index - 1]; if (!prior) return; steps[index - 1] = step; steps[index] = prior; setDraft({ ...draft, steps }); }}><ArrowUp /></Button>
          <Button type="button" variant="ghost" size="icon" aria-label="Mover etapa para baixo" title="Mover para baixo" disabled={index === draft.steps.length - 1} onClick={() => { const steps = [...draft.steps]; const next = steps[index + 1]; if (!next) return; steps[index + 1] = step; steps[index] = next; setDraft({ ...draft, steps }); }}><ArrowDown /></Button>
          <Button type="button" variant="ghost" size="icon" aria-label="Excluir etapa" title="Excluir etapa" onClick={() => setDraft({ ...draft, status: draft.status === 'completed' ? 'draft' : draft.status, steps: draft.steps.filter(s => s.id !== step.id) })}><Trash2 /></Button>
        </li>)}</ol>
        <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={draft.steps.length >= 200} onClick={() => setDraft({ ...draft, status: draft.status === 'completed' ? 'draft' : draft.status, steps: [...draft.steps, { id: crypto.randomUUID(), title: '', done: false }] })}><Plus /> Adicionar etapa</Button><Button disabled={busy} type="submit">Salvar jornada</Button><Button type="button" variant="ghost" onClick={() => setDraft(null)} disabled={busy}>Cancelar</Button></div>
      </form>}
      {!draft && !customJourneys.length && !premiumError && <p className="mt-5 text-sm text-muted-foreground">Você ainda não criou uma jornada.</p>}
      <div className="mt-5 grid gap-5 md:grid-cols-2">{customJourneys.map(doc => { const progress = journeyProgress(doc.steps); return <article className="card-soft min-w-0 p-5" key={doc.id}>
        <div className="flex items-start justify-between gap-2"><h3 className="break-words text-lg font-bold">{doc.title}</h3><div className="flex shrink-0"><Button variant="ghost" size="icon" aria-label={`Editar ${doc.title}`} title="Editar jornada" onClick={() => { setIsNew(false); setDraft(structuredClone(doc)); }} disabled={busy}><Pencil /></Button><Button variant="ghost" size="icon" aria-label={`Excluir ${doc.title}`} title="Excluir jornada" onClick={() => setRemove(doc)} disabled={busy}><Trash2 /></Button></div></div>
        <p className="mt-2 break-words text-sm text-muted-foreground">{doc.description}</p><p className="mt-3 text-xs text-primary">{({ draft: 'Não iniciada', active: 'Em andamento', paused: 'Pausada', completed: 'Concluída' })[doc.status]} · {progress.done}/{progress.total} etapas · {progress.percent}%</p>
        <progress className="mt-2 h-2 w-full accent-primary" max={100} value={progress.percent} aria-label={`Progresso de ${doc.title}`} />
        <ol className="mt-4 space-y-2">{doc.steps.map((step, index) => <li key={step.id}><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={step.done} disabled={busy || doc.status === 'paused' || doc.status === 'draft'} onChange={() => toggle(doc, index)} className="accent-primary" /><span className={step.done ? 'line-through text-muted-foreground' : 'break-words'}>{step.title}</span></label></li>)}</ol>
        {doc.status !== 'completed' && <Button className="mt-4" variant="outline" disabled={busy || !doc.steps.length} onClick={() => { void save({ ...doc, status: doc.status === 'active' ? 'paused' : 'active' }); }}>{doc.status === 'active' ? 'Pausar' : doc.status === 'paused' ? 'Retomar' : 'Iniciar'}</Button>}
        {doc.status === 'completed' && <p className="mt-4 flex items-center gap-2 text-sm text-mint-foreground"><Check /> Todos os passos concluídos</p>}
      </article>; })}</div>
      {remove && <div role="alertdialog" aria-label="Confirmar exclusão" className="fixed inset-0 z-50 grid place-items-center bg-background/90 p-5"><div className="card-soft w-full max-w-md p-6"><h3 className="font-bold">Excluir esta jornada?</h3><p className="my-4 text-sm text-muted-foreground">As etapas e o progresso desta jornada serão removidos.</p><div className="flex gap-2"><Button variant="destructive" disabled={busy} onClick={async () => { setBusy(true); try { await deleteJourney(remove); setRemove(null); toast.success('Jornada excluída.'); } catch { toast.error('Não foi possível excluir.'); } finally { setBusy(false); } }}>Excluir</Button><Button variant="outline" onClick={() => setRemove(null)} disabled={busy}>Cancelar</Button></div></div></div>}
    </>}
  </section>;
}