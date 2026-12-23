import { readFileSync } from "node:fs";
import path from "node:path";
import { useState, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { aggregateFocus, type CustomJourney, type WeeklyPlan } from '@/lib/premium-policy';
import { CustomJourneys } from '@/components/volta/CustomJourneys';
import { WeeklyPlanning } from '@/components/volta/WeeklyPlanning';
import { AdvancedStatistics } from '@/components/volta/AdvancedStatistics';
import { Route as MascotRoute } from '@/routes/_volta.mascote';
const harness = vi.hoisted(() => ({ useStore: null as null | (() => unknown) }));
vi.mock('@/lib/volta-store', () => ({ useVolta: () => harness.useStore?.() }));
vi.mock('@tanstack/react-router', () => ({ createFileRoute: () => (options: unknown) => ({ options }), Link: ({ children, to, search: _search, ...rest }: { children: ReactNode; to: string; search?: unknown }) => <a href={to} {...rest}>{children}</a> }));
vi.mock('sonner', () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

// Test-runner-only server fixtures. These never enter the app, localStorage or hosted accounts.
let identity: 'A' | 'B' = 'B';
let records: { journeys: CustomJourney[]; plans: WeeklyPlan[]; color: 'lavanda' | 'menta' | 'dourado' | 'rosa' | 'oceano' };
let statRequests: number[];
function Harness({ children }: { children: ReactNode }) {
 const [, refresh] = useState(0);
 const notify = () => refresh(n => n + 1);
 harness.useStore = () => ({
  isPremium: identity === 'B', session: { user: { id: identity } }, xp: 0,
  state: { profile: { mascot_name: 'Volti', mascot_color: records.color } },
  customJourneys: identity === 'B' ? records.journeys : [], weeklyPlans: identity === 'B' ? records.plans : [], premiumError: null,
  refreshDocuments: async () => notify(),
  saveJourney: async (doc: CustomJourney, fresh: boolean) => { if (identity !== 'B') throw new Error('Denied'); const existing = records.journeys.find(j => j.id === doc.id); if (!fresh && existing?.revision !== doc.revision) throw new Error('Conflict'); const saved = { ...structuredClone(doc), revision: fresh ? 0 : doc.revision + 1 }; records.journeys = [...records.journeys.filter(j => j.id !== doc.id), saved]; notify(); },
  deleteJourney: async (doc: CustomJourney) => { if (identity !== 'B') throw new Error('Denied'); records.journeys = records.journeys.filter(j => j.id !== doc.id); notify(); },
  savePlan: async (doc: WeeklyPlan, fresh: boolean) => { if (identity !== 'B') throw new Error('Denied'); records.plans = [...records.plans.filter(p => p.id !== doc.id), { ...structuredClone(doc), revision: fresh ? 0 : doc.revision + 1 }]; notify(); },
  updateProfile: async (p: { mascot_color?: typeof records.color }) => { if (p.mascot_color) { if (identity !== 'B' && !['lavanda', 'menta'].includes(p.mascot_color)) throw new Error('Denied'); records.color = p.mascot_color; notify(); } },
  getStatistics: async (start: string, days: number, zone: string) => { if (identity !== 'B') throw new Error('Denied'); statRequests.push(days); return aggregateFocus([{ minutes: 25, created_at: new Date().toISOString() }, { minutes: 5, created_at: new Date().toISOString() }], [], records.plans.flatMap(p => p.tasks), start, days, zone); },
 });
 return <>{children}</>;
}
const mount = (child: ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Harness>{child}</Harness></QueryClientProvider>);
beforeEach(() => { identity = 'B'; records = { journeys: [], plans: [], color: 'lavanda' }; statRequests = []; });
afterEach(cleanup);

describe('authenticated component simulations (not hosted auth)', () => {
 it('B creates, edits, reorders, completes and deletes a journey after remount', async () => {
  mount(<CustomJourneys />);
  fireEvent.click(screen.getByRole('button', { name: /Nova jornada/ }));
  fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Estudar álgebra' } });
  for (const [index, title] of ['Ler', 'Praticar'].entries()) { fireEvent.click(screen.getByRole('button', { name: /Adicionar etapa/ })); fireEvent.change(screen.getByLabelText(`Etapa ${index + 1}`), { target: { value: title } }); }
  fireEvent.click(screen.getAllByRole('button', { name: 'Mover etapa para cima' })[1] as HTMLElement);
  fireEvent.click(screen.getByRole('button', { name: 'Salvar jornada' }));
  await waitFor(() => expect(records.journeys).toHaveLength(1));
  expect(records.journeys[0]?.steps.map(s => s.title)).toEqual(['Praticar', 'Ler']);
  cleanup(); mount(<CustomJourneys />);
  fireEvent.click(screen.getByRole('button', { name: 'Editar Estudar álgebra' }));
  fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Álgebra revisada' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar jornada' }));
  await waitFor(() => expect(records.journeys[0]?.title).toBe('Álgebra revisada'));
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
  await waitFor(() => expect(records.journeys[0]?.status).toBe('active'));
  fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
  await waitFor(() => expect(records.journeys[0]?.status).toBe('paused'));
  fireEvent.click(screen.getByRole('button', { name: 'Retomar' }));
  await waitFor(() => expect(records.journeys[0]?.status).toBe('active'));
  fireEvent.click(screen.getAllByRole('checkbox')[0] as HTMLElement);
  await waitFor(() => expect(records.journeys[0]?.steps[0]?.done).toBe(true));
  await waitFor(() => expect(screen.getAllByRole('checkbox')[1]).not.toBeDisabled());
  fireEvent.click(screen.getAllByRole('checkbox')[1] as HTMLElement);
  await waitFor(() => expect(records.journeys[0]?.status).toBe('completed'));
  cleanup(); mount(<CustomJourneys />);
  expect(screen.getAllByRole('checkbox').every(c => (c as HTMLInputElement).checked)).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: 'Excluir Álgebra revisada' }));
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: /^Excluir$/ }));
  await waitFor(() => expect(records.journeys).toHaveLength(0));
 });
 it('B saves and reloads weekly tasks, priorities, steps and completion', async () => {
  mount(<WeeklyPlanning />);
  await screen.findByRole('button', { name: /Adicionar prioridade/ });
  await waitFor(() => expect(screen.getByRole('button', { name: /Adicionar tarefa/ })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: /Adicionar prioridade/ }));
  fireEvent.change(screen.getByLabelText('Prioridade semanal'), { target: { value: 'Estudar' } });
  fireEvent.click(screen.getByRole('button', { name: /Adicionar tarefa/ }));
  fireEvent.change(screen.getByLabelText('Título da tarefa'), { target: { value: 'Revisar álgebra' } });
  fireEvent.change(screen.getByLabelText('Prioridade', { exact: true }), { target: { value: screen.getByRole('option', { name: 'Estudar' }).getAttribute('value') } });
  fireEvent.change(screen.getByLabelText(/Estimativa/), { target: { value: 25 } });
  fireEvent.click(screen.getByRole('button', { name: /Pequena etapa/ }));
  fireEvent.change(screen.getByLabelText('Pequena etapa da tarefa'), { target: { value: 'Exercício 1' } });
  fireEvent.click(screen.getByLabelText('Concluir pequena etapa'));
  fireEvent.click(screen.getByLabelText('Concluir tarefa'));
  fireEvent.click(screen.getByRole('button', { name: 'Salvar planejamento' }));
  await waitFor(() => expect(records.plans[0]?.tasks[0]).toMatchObject({ title: 'Revisar álgebra', minutes: 25, done: true, steps: [{ title: 'Exercício 1', done: true }] }));
  cleanup(); mount(<WeeklyPlanning />);
  expect(await screen.findByLabelText('Título da tarefa')).toHaveValue('Revisar álgebra');
  expect(screen.getByLabelText('Concluir tarefa')).toBeChecked();
  fireEvent.change(screen.getByLabelText('Título da tarefa'), { target: { value: 'Editar tarefa' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar planejamento' }));
  await waitFor(() => expect(records.plans[0]?.tasks[0]?.title).toBe('Editar tarefa'));
  fireEvent.click(screen.getByRole('button', { name: 'Remover tarefa' }));
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: /^Remover$/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Salvar planejamento' }));
  await waitFor(() => expect(records.plans[0]?.tasks).toHaveLength(0));
 });
 it('B statistics use recorded fixture sessions and refetch on period change', async () => {
  mount(<AdvancedStatistics />);
  await waitFor(() => expect(statRequests).toContain(7));
  await screen.findByRole('table');
  fireEvent.change(screen.getByLabelText('Período das estatísticas'), { target: { value: '30' } });
  await waitFor(() => expect(statRequests).toContain(30));
 });
 it('renders the single capybara mascot without color palette controls', async () => {
  const Page = MascotRoute.options.component;
  if (typeof Page !== 'function') throw new Error('Mascot page missing');
  mount(<Page />);
  expect(screen.getByRole('img', { name: 'Mascote capivara do Focli' })).toHaveAttribute('src', '/mascote-capivara.webp');
  expect(screen.queryByRole('button', { name: /Prévia / })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Aplicar paleta' })).not.toBeInTheDocument();
  expect(screen.queryByText('Uma cor para combinar com vocês')).not.toBeInTheDocument();
 });
  it("keeps the Plus page copy free of Premium and legacy palette claims", () => {
    const source = readFileSync(path.resolve("src/routes/_volta.premium.tsx"), "utf8");
    expect(source).toContain("Focli Plus para revisar seus erros no ENEM");
    expect(source).toContain("Comentários disponíveis nas questões");
    expect(source).toContain("Caderno de Erros exclusivo");
    expect(source).toContain("Progresso e histórico por área");
    expect(source).not.toContain("Mascote básico com duas cores");
    expect(source).not.toContain("Sem anúncios");
    expect(source).not.toContain("Comentários em todas as questões");
    expect(source).not.toMatch(/simulados/i);
    expect(source).not.toMatch(/>\s*Premium\s*</);
    expect(source).not.toMatch(/["']Premium["']/);
  });
 it('A cannot reach exclusive actions and never requests private statistics', async () => {
  identity = 'A'; mount(<><CustomJourneys /><WeeklyPlanning /><AdvancedStatistics /></>);
  expect(screen.queryByRole('button', { name: /Nova jornada/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Salvar planejamento' })).not.toBeInTheDocument();
  expect(statRequests).toEqual([]);
 });
});