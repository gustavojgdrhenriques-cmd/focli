import { readFileSync, writeFileSync } from "node:fs";

const weightsPath = process.argv[2];
const cutoffPath = process.argv[3];
const outPath = process.argv[4];

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else quoted = false;
      } else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") cell += char;
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((item) => item.some((value) => value !== ""));
}

function records(path) {
  const rows = parseCsv(readFileSync(path, "utf8"));
  const header = rows[0];
  return rows
    .slice(1)
    .map((row) => Object.fromEntries(header.map((key, index) => [key, row[index] ?? ""])));
}

const SMALL = new Set(["de", "da", "do", "das", "dos", "e", "em"]);
function titleCase(value) {
  return value
    .toLocaleLowerCase("pt-BR")
    .split(/\s+/)
    .map((word, index) => {
      if (word === "-" || word === "–") return word;
      if (index > 0 && SMALL.has(word)) return word;
      return word ? word[0].toLocaleUpperCase("pt-BR") + word.slice(1) : word;
    })
    .join(" ");
}

function slug(value) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const cutoffs = new Map(
  records(cutoffPath).map((row) => [row.curso, Number(row.nota_corte_mediana)]),
);
const used = new Set();
const courses = records(weightsPath).map((row) => {
  const originals = row.nomes_originais_agrupados
    .split("|")
    .map((item) => item.trim())
    .filter(Boolean);
  const display = originals.find((item) => !item.startsWith("ABI")) ?? originals[0] ?? row.curso;
  let id = slug(row.curso);
  if (used.has(id)) id = `${id}-${row.rank_ofertas}`;
  used.add(id);
  const cutoff = cutoffs.get(row.curso);
  return {
    id,
    nome: titleCase(display),
    destaque: row.selecionado_destaque === "sim",
    rank: Number(row.rank_ofertas),
    pesos: {
      redacao: Number(row.peso_redacao_mediana),
      linguagens: Number(row.peso_linguagens_mediana),
      matematica: Number(row.peso_matematica_mediana),
      humanas: Number(row.peso_ciencias_humanas_mediana),
      natureza: Number(row.peso_ciencias_natureza_mediana),
    },
    notaCorte: Number.isFinite(cutoff) ? cutoff : null,
  };
});

courses.sort((a, b) => Number(b.destaque) - Number(a.destaque) || a.rank - b.rank);
const payload = {
  collectedAt: "2026-12-17",
  sisuEdition: 2026,
  weightsSourceUrl: "https://sisu.mec.gov.br/static/pdf/Portal_Sisu_2026_Vagas ofertadas.xlsx",
  weightsSourceModified: "2026-01-13",
  weightsSourceLabel:
    "Sisu 2026, Vagas ofertadas, portal SISU/MEC, arquivo modificado em 13/01/2026",
  cutoffSourceUrl:
    "https://sisu.mec.gov.br/static/pdf/Portal Sisu_ Sisu2026_inscrições e notas de corte.xlsx",
  cutoffLabel: "Sisu 2026, ampla concorrência, mediana",
  triYear: 2024,
  triSourceUrl: "https://download.inep.gov.br/enem/resultados/2024/apresentacao_resultados.pdf",
  triSourceLabel: "fonte: INEP, Enem 2024",
  courses: courses.map(({ rank: _rank, ...course }) => course),
};

if (payload.courses.filter((course) => course.destaque).length !== 41) {
  throw new Error(
    `Expected 41 highlighted courses, got ${payload.courses.filter((c) => c.destaque).length}`,
  );
}
writeFileSync(outPath, JSON.stringify(payload));
console.log(
  `courses ${payload.courses.length} destaque ${payload.courses.filter((c) => c.destaque).length}`,
);
