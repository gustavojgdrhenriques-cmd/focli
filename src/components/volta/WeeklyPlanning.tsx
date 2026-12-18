import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Clock, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useVolta } from "@/lib/volta-store";
import { dayOffset, mondayOf, type WeeklyPlan } from "@/lib/premium-policy";
import { todayKey } from "@/lib/volta-data";

export function WeeklyPlanning() {
  const { isPremium, weeklyPlans, savePlan, premiumError } = useVolta();
  const [week, setWeek] = useState("");
  const [draft, setDraft] = useState<WeeklyPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirmTask, setConfirmTask] = useState<string | null>(null);
  useEffect(() => setWeek(mondayOf(todayKey())), []);
  const saved = weeklyPlans.find((p) => p.week_start === week);
  useEffect(() => {
    if (!week || dirty) return;
    setDraft(
      saved
        ? structuredClone(saved)
        : { id: crypto.randomUUID(), week_start: week, priorities: [], tasks: [], revision: 0 },
    );
  }, [week, saved, dirty]);
  const edit = (value: WeeklyPlan) => {
    setDraft(value);
    setDirty(true);
  };
  const submit = async () => {
    if (!draft) return;
    setBusy(true);
    try {
      await savePlan(draft, !saved);
      setDirty(false);
      toast.success("Planejamento salvo.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="mt-10 border-t border-border pt-8">
      <h2 className="text-xl font-bold">Planejamento semanal</h2>
      {!isPremium ? (
        <div className="mt-3">
          <p className="text-sm text-muted-foreground">
            Organize prioridades, tarefas e pequenas etapas por dia no Plus.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link to="/premium">Conhecer o Plus</Link>
          </Button>
        </div>
      ) : (
        <>
          {premiumError && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {premiumError}
            </p>
          )}
          <div className="my-5 flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              title="Semana anterior"
              aria-label="Semana anterior"
              disabled={dirty || busy}
              onClick={() => setWeek(dayOffset(week, -7))}
            >
              <ArrowLeft />
            </Button>
            <span className="text-sm">
              {week} a {week ? dayOffset(week, 6) : ""}
            </span>
            <Button
              variant="outline"
              size="icon"
              title="Próxima semana"
              aria-label="Próxima semana"
              disabled={dirty || busy}
              onClick={() => setWeek(dayOffset(week, 7))}
            >
              <ArrowRight />
            </Button>
            <Button
              className="ml-auto"
              disabled={!dirty || busy}
              onClick={() => {
                void submit();
              }}
            >
              Salvar planejamento
            </Button>
            {dirty && (
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  setDraft(saved ? structuredClone(saved) : null);
                  setDirty(false);
                }}
              >
                Descartar alterações
              </Button>
            )}
          </div>
          {draft && (
            <fieldset disabled={busy} className="min-w-0 space-y-5">
              <legend className="font-semibold">Prioridades da semana</legend>
              {draft.priorities.map((p) => (
                <div className="flex gap-2" key={p.id}>
                  <input
                    aria-label="Prioridade semanal"
                    className="field min-w-0"
                    required
                    maxLength={120}
                    value={p.title}
                    onChange={(e) =>
                      edit({
                        ...draft,
                        priorities: draft.priorities.map((item) =>
                          item.id === p.id ? { ...item, title: e.target.value } : item,
                        ),
                      })
                    }
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Remover prioridade"
                    title="Remover prioridade"
                    onClick={() =>
                      edit({
                        ...draft,
                        priorities: draft.priorities.filter((item) => item.id !== p.id),
                        tasks: draft.tasks.map((t) =>
                          t.priority_id === p.id ? { ...t, priority_id: null } : t,
                        ),
                      })
                    }
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
              <Button
                variant="outline"
                disabled={draft.priorities.length >= 50}
                onClick={() =>
                  edit({
                    ...draft,
                    priorities: [...draft.priorities, { id: crypto.randomUUID(), title: "" }],
                  })
                }
              >
                <Plus /> Adicionar prioridade
              </Button>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-semibold">
                  Tarefas · {draft.tasks.filter((t) => t.done).length}/{draft.tasks.length}{" "}
                  concluídas
                </h3>
                <Button
                  variant="outline"
                  disabled={draft.tasks.length >= 500}
                  onClick={() =>
                    edit({
                      ...draft,
                      tasks: [
                        ...draft.tasks,
                        {
                          id: crypto.randomUUID(),
                          title: "",
                          priority_id: null,
                          day: week,
                          minutes: null,
                          done: false,
                          steps: [],
                        },
                      ],
                    })
                  }
                >
                  <Plus /> Adicionar tarefa
                </Button>
              </div>
              {!draft.tasks.length && (
                <p className="text-sm text-muted-foreground">Nenhuma tarefa nesta semana.</p>
              )}
              <div className="grid gap-4 lg:grid-cols-2">
                {draft.tasks.map((task) => (
                  <article className="card-soft min-w-0 p-4" key={task.id}>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        aria-label="Concluir tarefa"
                        checked={task.done}
                        onChange={(e) =>
                          edit({
                            ...draft,
                            tasks: draft.tasks.map((t) =>
                              t.id === task.id ? { ...t, done: e.target.checked } : t,
                            ),
                          })
                        }
                        className="accent-primary"
                      />
                      <input
                        aria-label="Título da tarefa"
                        className="field min-w-0"
                        maxLength={200}
                        value={task.title}
                        onChange={(e) =>
                          edit({
                            ...draft,
                            tasks: draft.tasks.map((t) =>
                              t.id === task.id ? { ...t, title: e.target.value } : t,
                            ),
                          })
                        }
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Remover tarefa"
                        title="Remover tarefa"
                        onClick={() => setConfirmTask(task.id)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <label className="text-xs">
                        Dia
                        <select
                          className="field mt-1"
                          value={task.day}
                          onChange={(e) =>
                            edit({
                              ...draft,
                              tasks: draft.tasks.map((t) =>
                                t.id === task.id ? { ...t, day: e.target.value } : t,
                              ),
                            })
                          }
                        >
                          {Array.from({ length: 7 }, (_, i) => (
                            <option key={i} value={dayOffset(week, i)}>
                              {
                                [
                                  "Segunda",
                                  "Terça",
                                  "Quarta",
                                  "Quinta",
                                  "Sexta",
                                  "Sábado",
                                  "Domingo",
                                ][i]
                              }
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs">
                        Prioridade
                        <select
                          className="field mt-1"
                          value={task.priority_id ?? ""}
                          onChange={(e) =>
                            edit({
                              ...draft,
                              tasks: draft.tasks.map((t) =>
                                t.id === task.id
                                  ? { ...t, priority_id: e.target.value || null }
                                  : t,
                              ),
                            })
                          }
                        >
                          <option value="">Sem prioridade</option>
                          {draft.priorities.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.title || "Nova prioridade"}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <label className="mt-3 block text-xs">
                      Estimativa de foco (minutos, opcional)
                      <input
                        type="number"
                        min={1}
                        max={600}
                        className="field mt-1"
                        value={task.minutes ?? ""}
                        onChange={(e) =>
                          edit({
                            ...draft,
                            tasks: draft.tasks.map((t) =>
                              t.id === task.id
                                ? { ...t, minutes: e.target.value ? Number(e.target.value) : null }
                                : t,
                            ),
                          })
                        }
                      />
                    </label>
                    <ol className="mt-3 space-y-2">
                      {task.steps.map((step) => (
                        <li className="flex items-center gap-1" key={step.id}>
                          <input
                            type="checkbox"
                            checked={step.done}
                            aria-label="Concluir pequena etapa"
                            onChange={(e) =>
                              edit({
                                ...draft,
                                tasks: draft.tasks.map((t) =>
                                  t.id === task.id
                                    ? {
                                        ...t,
                                        steps: t.steps.map((s) =>
                                          s.id === step.id ? { ...s, done: e.target.checked } : s,
                                        ),
                                      }
                                    : t,
                                ),
                              })
                            }
                            className="accent-primary"
                          />
                          <input
                            aria-label="Pequena etapa da tarefa"
                            className="field min-w-0"
                            value={step.title}
                            maxLength={200}
                            onChange={(e) =>
                              edit({
                                ...draft,
                                tasks: draft.tasks.map((t) =>
                                  t.id === task.id
                                    ? {
                                        ...t,
                                        steps: t.steps.map((s) =>
                                          s.id === step.id ? { ...s, title: e.target.value } : s,
                                        ),
                                      }
                                    : t,
                                ),
                              })
                            }
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Remover pequena etapa"
                            title="Remover etapa"
                            onClick={() =>
                              edit({
                                ...draft,
                                tasks: draft.tasks.map((t) =>
                                  t.id === task.id
                                    ? { ...t, steps: t.steps.filter((s) => s.id !== step.id) }
                                    : t,
                                ),
                              })
                            }
                          >
                            <Trash2 />
                          </Button>
                        </li>
                      ))}
                    </ol>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={task.steps.length >= 100}
                        onClick={() =>
                          edit({
                            ...draft,
                            tasks: draft.tasks.map((t) =>
                              t.id === task.id
                                ? {
                                    ...t,
                                    steps: [
                                      ...t.steps,
                                      { id: crypto.randomUUID(), title: "", done: false },
                                    ],
                                  }
                                : t,
                            ),
                          })
                        }
                      >
                        <Plus /> Pequena etapa
                      </Button>
                      <Button asChild variant="outline" size="sm" disabled={dirty || task.done}>
                        <Link to="/plano-de-estudos-enem">
                          <Clock /> Abrir o plano
                        </Link>
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
              {dirty && (
                <p role="status" className="text-sm text-primary">
                  Alterações ainda não salvas.
                </p>
              )}
            </fieldset>
          )}
          {confirmTask && draft && (
            <div
              role="alertdialog"
              aria-label="Confirmar remoção da tarefa"
              className="fixed inset-0 z-50 grid place-items-center bg-background/90 p-5"
            >
              <div className="card-soft max-w-md p-6">
                <h3 className="font-bold">Remover esta tarefa e suas etapas?</h3>
                <div className="mt-4 flex gap-2">
                  <Button
                    variant="destructive"
                    onClick={() => {
                      edit({ ...draft, tasks: draft.tasks.filter((t) => t.id !== confirmTask) });
                      setConfirmTask(null);
                    }}
                  >
                    Remover
                  </Button>
                  <Button variant="outline" onClick={() => setConfirmTask(null)}>
                    Cancelar
                  </Button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
