import { useState } from "react";
import { Shield } from "lucide-react";
import { HANDLE_PATTERN } from "@/lib/arena/constants";
import { arenaService } from "@/lib/arena/service";
import type { ArenaEnrollmentInput, ArenaMemberProfile } from "@/lib/arena/types";
import { DisabledAction, StatusBadge, arenaCard } from "./primitives";

export function EnrollmentPanel({
  isAccount,
  member,
}: {
  isAccount: boolean;
  member: ArenaMemberProfile | null;
}) {
  const [handle, setHandle] = useState("");
  const [discoverable, setDiscoverable] = useState(false);
  const [rankedVisible, setRankedVisible] = useState(false);
  const [allowDuels, setAllowDuels] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (member) {
    return (
      <section className={`${arenaCard} p-5`} aria-label="Perfil na Arena">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[0.65rem] font-extrabold uppercase tracking-[0.17em] text-primary">
              Membro inscrito
            </p>
            <p className="mt-2 font-display text-lg font-extrabold">@{member.handle}</p>
            <p className="mt-1 text-xs text-muted-foreground">Liga {member.leagueId}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusBadge tone={member.rankedVisible ? "mint" : "muted"}>
              Ranking {member.rankedVisible ? "visível" : "privado"}
            </StatusBadge>
            <StatusBadge tone={member.discoverable ? "primary" : "muted"}>
              Descoberta {member.discoverable ? "ligada" : "desligada"}
            </StatusBadge>
            <StatusBadge tone={member.allowDuels ? "peach" : "muted"}>
              Duelos {member.allowDuels ? "permitidos" : "bloqueados"}
            </StatusBadge>
          </div>
        </div>
      </section>
    );
  }

  const valid = HANDLE_PATTERN.test(handle);
  const payload: ArenaEnrollmentInput = {
    handle,
    discoverable,
    rankedVisible,
    allowDuels,
  };

  return (
    <section className={`${arenaCard} p-6`} aria-labelledby="arena-enroll-title">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary-soft text-primary">
          <Shield className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h2 id="arena-enroll-title" className="font-display text-xl font-extrabold">
            Entrar na Arena
          </h2>
          <p className="mt-2 text-xs leading-6 text-muted-foreground">
            A adesão é opt-in. Privacidade começa desligada: você escolhe aparecer no ranking, ser
            descoberta na busca e aceitar duelos.
          </p>
        </div>
      </div>

      {!isAccount ? (
        <p className="mt-5 text-sm text-muted-foreground">
          Entre na sua conta para criar um handle e participar.
        </p>
      ) : (
        <form
          className="mt-5 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!valid) return;
            void arenaService.enroll(payload).then((result) => {
              setFeedback(
                result.status === "unavailable" || result.status === "error"
                  ? result.message
                  : "Inscrição registrada.",
              );
            });
          }}
        >
          <label className="block">
            <span className="text-xs font-semibold text-foreground">Handle público</span>
            <input
              value={handle}
              onChange={(e) => setHandle(e.target.value.toLowerCase())}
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
            hint="Você pode mudar depois; o padrão é não receber desafios."
          />

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {valid ? (
              <button type="submit" className="btn-primary min-h-11 px-5 text-xs">
                Salvar adesão
              </button>
            ) : (
              <DisabledAction
                label="Salvar adesão"
                reason="Informe um handle válido (3–20: a-z, 0-9, _)."
              />
            )}
            <p className="text-[0.7rem] text-subtle">
              O envio fica pendente até a integração com o backend Codex.
            </p>
          </div>
          {feedback && (
            <p role="status" className="text-xs text-muted-foreground">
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
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 rounded border-border text-primary focus-visible:ring-2 focus-visible:ring-ring"
      />
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="mt-1 block text-[0.7rem] leading-5 text-muted-foreground">{hint}</span>
      </span>
    </label>
  );
}
