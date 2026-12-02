import { Bookmark } from "lucide-react";
import { useState } from "react";
import type { PublicQuestion } from "@/lib/enem/catalog";
import { toggleSavedQuestion } from "@/lib/enem/saved-questions";

export function SaveQuestionButton({
  owner,
  question,
  saved,
  onRemove,
}: {
  owner: string;
  question: PublicQuestion;
  saved: boolean;
  onRemove?: () => void;
}) {
  const [failed, setFailed] = useState(false);
  if (owner === "unavailable") return null;
  return (
    <div className="min-w-0 space-y-1">
      <button
        type="button"
        className="enem-button enem-button-secondary"
        aria-label={`Salvar questão: ${question.title}`}
        aria-pressed={saved}
        onClick={() => {
          const next = toggleSavedQuestion(owner, question.id);
          setFailed(next === null);
          if (next === false) onRemove?.();
        }}
      >
        <Bookmark size={16} fill={saved ? "currentColor" : "none"} aria-hidden />
        {saved ? "Salva" : "Salvar"}
      </button>
      {failed && (
        <p role="alert" className="text-sm text-muted-foreground">
          Não foi possível atualizar as questões salvas neste navegador.
        </p>
      )}
    </div>
  );
}
