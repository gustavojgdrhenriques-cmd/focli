"""Build the Focli ENEM index from paired, locally downloaded Inep PDFs.

Usage: python scripts/import-enem-cadernos.py path/to/pdfs
Requires pypdf. The output stores question coordinates and answer letters.
"""

import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re

from pypdf import PdfReader

BASE = "https://download.inep.gov.br/enem/provas_e_gabaritos/"
BOOKS = [
    ("2024-regular-d2-cd7", "2024", "impresso_D2_CD7", 2, "Caderno 7 azul", ["Regular"]),
    ("2022-digital-d2-cd5", "2022", "digital_D2_CD5", 2, "Caderno 5 amarelo", ["Digital"]),
    ("2024-ppl-d1-cd2", "2024", "reaplicacao_PPL_D1_CD2", 1, "Caderno 2 amarelo", ["PPL", "2ª aplicação"]),
    ("2020-reaplicacao-d2-cd7", "2020", "reaplicacao_PPL_D2_CD7", 2, "Caderno 7 azul", ["2ª aplicação", "PPL"]),
    ("2024-regular-d1-cd4", "2024", "impresso_D1_CD4", 1, "Caderno 4 verde", ["Regular"]),
    ("2024-ppl-d2-cd7", "2024", "reaplicacao_PPL_D2_CD7", 2, "Caderno 7 azul", ["PPL", "2ª aplicação"]),
    ("2022-digital-d1-cd1-en", "2022", "digital_D1_CD1_ingles", 1, "Caderno 1 azul", ["Digital"], "Inglês"),
    ("2022-digital-d1-cd1-es", "2022", "digital_D1_CD1_espanhol", 1, "Caderno 1 azul", ["Digital"], "Espanhol"),
]
QUESTION = re.compile(r"^[ \t]*QUEST[ÃA]O[ \t]+0*(\d{1,3})\b", re.IGNORECASE | re.MULTILINE)
CELL = re.compile(r"(?<!\d)(\d{1,3})[ \t]+([A-E]|ANULAD[AO])(?=\s|$)", re.IGNORECASE)
LANG_ROW = re.compile(r"^([1-5])\s+([A-E])\s+([A-E])(?:\s|$)")


def extract(directory, book):
    book_id, year, suffix, day, label, applications, *variants = book
    variant = variants[0] if variants else None
    combined_languages = day == 1 and variant is None
    exam_name, key_name = (f"{year}_{kind}_{suffix}.pdf" for kind in ("PV", "GB"))
    exam_path, key_path = directory / exam_name, directory / key_name
    pages = defaultdict(list)
    for page, document_page in enumerate(PdfReader(exam_path).pages, 1):
        for number in QUESTION.findall(document_page.extract_text()):
            pages[int(number)].append(page)

    expected = set(range(1, 91) if day == 1 else range(91, 181))
    occurrences = Counter({n: 2 if combined_languages and n <= 5 else 1 for n in expected})
    if Counter({n: len(p) for n, p in pages.items()}) != occurrences:
        raise ValueError(f"{book_id}: unexpected question headings in exam PDF")

    key_text = "\n".join(
        p.extract_text(extraction_mode="layout") for p in PdfReader(key_path).pages
    )
    # Some Inep keys separate the final digit of 110–119 into its own glyph.
    key_text = re.sub(r"(?m)^([ \t]*11)[ \t]+([0-9])(?=[ \t]+[A-E]\b)", r"\1\2", key_text)
    cells = [(int(n), a.upper()) for n, a in CELL.findall(key_text)]
    if Counter(n for n, _ in cells) != Counter(expected):
        raise ValueError(f"{book_id}: answer key does not contain each number exactly once")
    answers = dict(cells)
    language_answers = {}
    if combined_languages:
        if not re.search(r"INGLÊS\s+ESPANHOL", key_text, re.IGNORECASE):
            raise ValueError(f"{book_id}: unsupported foreign-language answer key")
        for line in key_text.splitlines():
            match = LANG_ROW.match(" ".join(line.split()))
            if match:
                n, english, spanish = match.groups()
                if int(n) in language_answers or answers[int(n)] != english:
                    raise ValueError(f"{book_id}: ambiguous language answer for {n}")
                language_answers[int(n)] = (english, spanish)
        if set(language_answers) != set(range(1, 6)):
            raise ValueError(f"{book_id}: incomplete language rows")
        if max(pages[n][0] for n in language_answers) > min(pages[n][1] for n in language_answers):
            raise ValueError(f"{book_id}: interleaved foreign-language sections")

    items = []
    annulled = []
    for n in sorted(expected):
        if n in language_answers:
            for language, answer, page in zip(
                ("Inglês", "Espanhol"), language_answers[n], pages[n], strict=True
            ):
                items.append([n, page, "ABCDE".index(answer), language])
        elif answers[n].startswith("ANULAD"):
            annulled.append(n)
        else:
            row = [n, pages[n][0], "ABCDE".index(answers[n])]
            if variant is not None and n <= 5:
                row.append(variant)
            items.append(row)
    print(f"{book_id}: {len(items)} itens; anuladas: {annulled or 'nenhuma'}", flush=True)
    return {
        "id": book_id,
        "year": int(year),
        "day": day,
        "booklet": label,
        "applications": applications,
        "exam": BASE + exam_name,
        "key": BASE + key_name,
        "examSha256": sha256(exam_path.read_bytes()).hexdigest(),
        "keySha256": sha256(key_path.read_bytes()).hexdigest(),
        "annulled": annulled,
        "items": items,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf_directory", type=Path)
    parser.add_argument("--output", type=Path, default=Path("src/lib/enem/official-booklets.json"))
    args = parser.parse_args()
    books = [extract(args.pdf_directory, book) for book in BOOKS]
    # The Digital D1 variants share the common block. Preserve the Spanish
    # source for Q1–5 and verify all common key entries agree before merging.
    english, spanish = books[-2:]
    common = lambda book: {n: a for n, _, a, *_ in book["items"] if n > 5}
    if common(english) != common(spanish):
        raise ValueError("2022 Digital D1: different keys for common items")
    spanish["items"] = [row for row in spanish["items"] if row[0] <= 5]
    spanish["sharedCommonItemsWith"] = english["id"]
    # Keep each tuple on one line so a reviewer can inspect a single item in the diff.
    rendered = []
    for book in books:
        items = book.pop("items")
        metadata = json.dumps(book, ensure_ascii=False, indent=2).splitlines()
        metadata[-2] += ','
        metadata[-1:] = ['  "items": ['] + [
            "    " + json.dumps(item, ensure_ascii=False) + ("," if index < len(items) - 1 else "")
            for index, item in enumerate(items)
        ] + ["  ]", "}"]
        rendered.append("\n".join("  " + line for line in metadata))
    args.output.write_text("[\n" + ",\n".join(rendered) + "\n]\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
