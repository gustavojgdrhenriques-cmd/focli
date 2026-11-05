import { useEffect, useState } from "react";
import { Shield } from "lucide-react";
import { HANDLE_PATTERN } from "@/lib/arena/constants";
import { arenaService } from "@/lib/arena/service";
import type { ArenaEnrollmentInput, ArenaMemberProfile } from "@/lib/arena/types";
import { useArenaRefresh } from "@/lib/arena/use-arena-data";
import { DisabledAction, StatusBadge, arenaCard } from "./primitives";

export function EnrollmentPanel({
  isAccount,
  member,
}: {
  isAccount: boolean;
  member: ArenaMemberProfile | null;
}) {
  const { refresh } = useArenaRefresh();
  const [handle, setHandle] = useState(member?.handle ?? "");
  const [discoverable, setDiscoverable] = useState(member?.discoverable ?? false);
  const [rankedVisible, setRankedVisible] = useState(member?.rankedVisible ?? false);
  const [allowDuels, setAllowDuels] = useState(member?.allowDuels ?? false);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackTone, setFeedbackTone] = useState<"ok" | "error">("ok");

  useEffect(() => {
    if (!member) return;
    setHandle(member.handle);
    setDiscoverable(member.discoverable);
    setRankedVisible(member.rankedVisible);
    setAllowDuels(member.allowDuels);
  }, [member]);

  const valid = HANDLE_PATTERN.test(handle);
  const payload: ArenaEnrollmentInput = {
    handle,
    discoverable,
    rankedVisible,
    allowDuels,
  };

  const submit = () => {
    if (!valid || pending) return;
    setPending(true);
    setFeedback(null);
    void arenaService.enroll(payload).then((result) => {
      setPending(false);
      if (result.status === "ready") {
        setFeedbackTone("ok");
        setFeedback(result.message ?? "Adesão salva.");
        refresh();
        return;
      }
      setFeedbackTone("error");
      setFeedback(result.message);
    });
  };

  return (
    <section className={`${arenaCard} p-6`} aria-labelledby="arena-enroll-title">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary-soft text-primary">
          <Shield className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h2 id="arena-enroll-title" className="font-display text-xl font-extrabold">
            {member ? "Privacidade na Arena" : "Entrar na Arena"}
          </h2>
          <p className="mt-2 text-xs leading-6 text-muted-foreground">
            A adesão é voluntária. Privacidade começa desligada: você escolhe aparecer no ranking,
            ser encontrado na busca e aceitar duelos.
          </p>
        </div>
      </div>

      {member && (
        <div className="mt-4 flex flex-wrap gap-2">
          <StatusBadge tone="primary">@{member.handle}</StatusBadge>
          <StatusBadge>Liga {member.leagueId}</StatusBadge>
        </div>
      )}

      {!isAccount ? (
        <p className="mt-5 text-sm text-muted-foreground">
          Entre na sua conta para criar um handle e participar.
        </p>
      ) : (
        <form
          className="mt-5 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <label className="block">
            <span className="text-xs font-semibold text-foreground">Handle público</span>
            <input
              value={handle}
              onChange={(event) => setHandle(event.target.value.toLowerCase())}
              placeholder="ex.: focli_ana"
              autoComplete="off"
              spellCheck={false}
              className="mt-2 min-h-11 w-full rounded-xl border border-border bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-describedby="arena-handle-hint"
            />
            <span id="arena-handle-hint" className="mt-1 block text-[0.7rem] text-subtle">
              3–20 caracteres: a-z, 0-9 e _
            </span>
          </label>

          <PrivacyToggle
            checked={rankedVisible}
            onChange={setRankedVisible}
            label="Aparecer no ranking semanal"
            hint="Só membros com ranking visível entram nas listas públicas."
          />
          <PrivacyToggle
            checked={discoverable}
            onChange={setDiscoverable}
            label="Permitir descoberta na busca"
            hint="Outros só encontram seu handle se esta opção estiver ligada."
          />
          <PrivacyToggle
            checked={allowDuels}
            onChange={setAllowDuels}
            label="Permitir convites de duelo"
            hint="Desligar esta opção cancela duelos abertos dos quais você participa."
          />

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {valid ? (
              <button
                type="submit"
                className="btn-primary min-h-11 px-5 text-xs"
                disabled={pending}
              >
                {pending ? "Salvando..." : member ? "Salvar privacidade" : "Salvar adesão"}
              </button>
            ) : (
              <DisabledAction
                label={member ? "Salvar privacidade" : "Salvar adesão"}
                reason="Informe um handle válido (3–20: a-z, 0-9, _)."
              />
            )}
          </div>
          {feedback && (
            <p
              role={feedbackTone === "error" ? "alert" : "status"}
              className={`text-xs ${feedbackTone === "error" ? "text-[oklch(0.48_0.12_25)]" : "text-muted-foreground"}`}
            >
              {feedback}
            </p>
          )}
        </form>
      )}
    </section>
  );
}

function PrivacyToggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  hint: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 h-4 w-4 rounded border-border text-primary focus-visible:ring-2 focus-visible:ring-ring"
      />
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="mt-1 block text-[0.7rem] leading-5 text-muted-foreground">{hint}</span>
      </span>
    </label>
  );
}
