import { ExternalLink } from "lucide-react";
import { useState } from "react";
import exams from "@/lib/enem/exam-library.json";
import { Chip } from "./ui";

const years = [...new Set(exams.map((exam) => exam.year))].sort((a, b) => b - a);

export function ExamLibrary() {
  const [year, setYear] = useState(years[0]);
  const booklets = exams.filter((exam) => exam.year === year);
  return (
    <section
      id="provas-e-gabaritos"
      aria-labelledby="exam-library-title"
      className="scroll-mt-24 space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-xl space-y-1">
          <h2 id="exam-library-title" className="font-display text-2xl font-extrabold">
            Provas e gabaritos
          </h2>
          <p className="text-sm text-muted-foreground">
            Abra o caderno oficial do Inep e confira as respostas no gabarito da mesma aplicação.
          </p>
        </div>
        <label className="enem-filter">
          Ano da prova
          <select value={year} onChange={(event) => setYear(Number(event.target.value))}>
            {years.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {booklets.map((exam) => {
          const title = `${exam.year} · ${exam.application} · ${exam.day}º dia · ${exam.booklet}`;
          return (
            <li key={exam.id} className="enem-card min-w-0 space-y-3 p-4 sm:p-5">
              <div className="space-y-1">
                <Chip>{exam.day}º dia</Chip>
                <h3 className="font-display text-lg font-extrabold">{exam.booklet}</h3>
                <p className="text-sm font-semibold text-muted-foreground">{exam.application}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={exam.exam}
                  target="_blank"
                  rel="noreferrer"
                  className="enem-button enem-button-secondary"
                  aria-label={`Abrir prova · ${title} (nova aba)`}
                >
                  Abrir prova <ExternalLink size={15} aria-hidden />
                </a>
                <a
                  href={exam.key}
                  target="_blank"
                  rel="noreferrer"
                  className="enem-button enem-button-secondary"
                  aria-label={`Abrir gabarito · ${title} (nova aba)`}
                >
                  Gabarito <ExternalLink size={15} aria-hidden />
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
