import { Link } from "@tanstack/react-router";
import { Fragment, type ReactNode } from "react";
import { Mascot } from "@/components/volta/Mascot";
import { AREAS, type Area } from "@/lib/enem/catalog";
import { materiaisArticleByline, type MateriaisArticle } from "@/lib/materiais-articles";
import { SITE_ORIGIN } from "@/lib/seo";

type Inline =
  | { type: "text"; text: string }
  | { type: "bold"; children: Inline[] }
  | { type: "italic"; children: Inline[] }
  | { type: "link"; href: string; children: Inline[] };

type Block =
  | { type: "h1"; text: string }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "h4"; text: string }
  | { type: "p"; inlines: Inline[] }
  | { type: "quote"; inlines: Inline[] }
  | { type: "ul"; items: Inline[][] }
  | { type: "ol"; items: Inline[][] }
  | { type: "table"; headers: Inline[][]; rows: Inline[][][] }
  | { type: "img"; alt: string; src: string };

type InternalLink =
  | { kind: "home" }
  | { kind: "materiais" }
  | { kind: "assuntos" }
  | { kind: "assuntoSubject"; materia: string }
  | { kind: "assunto"; slug: string }
  | { kind: "premium" }
  | { kind: "timer" }
  | { kind: "plano" }
  | { kind: "questoes"; area?: Area; sessao?: "missao" | "revisao"; origem?: string }
  | { kind: "article"; slug: string };

const ARTICLE_IMAGE_SIZES: Record<string, { width: number; height: number }> = {
  "/materiais/melhor-site-questoes-enem/print-1.webp": { width: 585, height: 1266 },
  "/materiais/melhor-site-questoes-enem/print-2.webp": { width: 585, height: 1266 },
  "/materiais/melhor-site-questoes-enem/print-3.webp": { width: 585, height: 1266 },
  "/materiais/melhor-site-questoes-enem/print-4.webp": { width: 585, height: 1266 },
};

function safeHttpUrl(href: string): URL | null {
  try {
    const url = new URL(href);
    if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

function hrefUrl(href: string): URL | null {
  if (
    href.startsWith("/") &&
    !href.startsWith("//") &&
    !href.includes("\\") &&
    !href.includes(" ")
  ) {
    try {
      return new URL(href, SITE_ORIGIN);
    } catch {
      return null;
    }
  }
  return safeHttpUrl(href);
}

function isSafeHref(href: string): boolean {
  return hrefUrl(href) !== null;
}

function internalLink(url: URL): InternalLink | null {
  if (url.origin !== SITE_ORIGIN) return null;
  const path = url.pathname.replace(/\/$/, "") || "/";
  if (path === "/") return { kind: "home" };
  if (path === "/materiais") return { kind: "materiais" };
  if (path === "/assuntos") return { kind: "assuntos" };
  if (path === "/premium") return { kind: "premium" };
  if (path === "/guia-timer-de-estudo") return { kind: "timer" };
  if (path === "/plano-de-estudos-enem") return { kind: "plano" };
  if (path === "/questoes") {
    const areaParam = url.searchParams.get("area");
    const area = AREAS.find((value) => value === areaParam);
    const sessao = url.searchParams.get("sessao");
    const origem = url.searchParams.get("origem");
    return {
      kind: "questoes",
      ...(area ? { area } : {}),
      ...(sessao === "missao" || sessao === "revisao" ? { sessao } : {}),
      ...(origem ? { origem } : {}),
    };
  }
  const assuntoSubject = /^\/assuntos\/materia\/([^/]+)$/.exec(path);
  if (assuntoSubject?.[1]) return { kind: "assuntoSubject", materia: assuntoSubject[1] };
  const assunto = /^\/assuntos\/([^/]+)$/.exec(path);
  if (assunto?.[1] && assunto[1] !== "materia") return { kind: "assunto", slug: assunto[1] };
  const article = /^\/materiais\/([^/]+)$/.exec(path);
  if (!article?.[1]) return null;
  return { kind: "article", slug: article[1] };
}

function parseInline(text: string): Inline[] {
  const nodes: Inline[] = [];
  let buffer = "";
  const flush = () => {
    if (!buffer) return;
    nodes.push({ type: "text", text: buffer });
    buffer = "";
  };
  for (let index = 0; index < text.length;) {
    if (text.startsWith("**", index)) {
      const end = text.indexOf("**", index + 2);
      if (end !== -1) {
        flush();
        nodes.push({ type: "bold", children: parseInline(text.slice(index + 2, end)) });
        index = end + 2;
        continue;
      }
    }
    if (text[index] === "*" && text[index + 1] !== "*") {
      const end = text.indexOf("*", index + 1);
      if (end !== -1 && text[end + 1] !== "*" && text[index + 1] !== " " && text[end - 1] !== " ") {
        flush();
        nodes.push({ type: "italic", children: parseInline(text.slice(index + 1, end)) });
        index = end + 1;
        continue;
      }
    }
    if (text[index] === "[") {
      const labelEnd = text.indexOf("]", index + 1);
      if (labelEnd !== -1 && text[labelEnd + 1] === "(") {
        const hrefEnd = text.indexOf(")", labelEnd + 2);
        const href = hrefEnd === -1 ? "" : text.slice(labelEnd + 2, hrefEnd);
        if (hrefEnd !== -1 && isSafeHref(href)) {
          flush();
          nodes.push({
            type: "link",
            href,
            children: parseInline(text.slice(index + 1, labelEnd)),
          });
          index = hrefEnd + 1;
          continue;
        }
      }
    }
    buffer += text[index];
    index += 1;
  }
  flush();
  return nodes;
}

function isTableRow(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith("|") && trimmed.endsWith("|") && trimmed.length > 2;
}

function isTableSeparator(line: string): boolean {
  return /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(line.trim());
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isImageLine(line: string): boolean {
  return /^!\[[^\]]*\]\([^)]+\)$/.test(line.trim());
}

function isBlockStart(line: string): boolean {
  return /^(#{1,4} |> |- |\d+\. )/.test(line) || isTableRow(line) || isImageLine(line);
}

function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index] ?? "";
    if (line.trim() === "") {
      index += 1;
      continue;
    }
    const heading = /^(#{1,4}) (.+)$/.exec(line);
    if (heading?.[1] && heading[2]) {
      const text = heading[2];
      if (heading[1].length === 1) blocks.push({ type: "h1", text });
      else if (heading[1].length === 2) blocks.push({ type: "h2", text });
      else if (heading[1].length === 3) blocks.push({ type: "h3", text });
      else blocks.push({ type: "h4", text });
      index += 1;
      continue;
    }
    if (line.startsWith("> ")) {
      const quote: string[] = [];
      while ((lines[index] ?? "").startsWith("> ")) {
        quote.push((lines[index] ?? "").slice(2));
        index += 1;
      }
      blocks.push({ type: "quote", inlines: parseInline(quote.join(" ")) });
      continue;
    }
    if (line.startsWith("- ")) {
      const items: Inline[][] = [];
      while ((lines[index] ?? "").startsWith("- ")) {
        items.push(parseInline((lines[index] ?? "").slice(2)));
        index += 1;
      }
      blocks.push({ type: "ul", items });
      continue;
    }
    if (/^\d+\. /.test(line)) {
      const items: Inline[][] = [];
      while (/^\d+\. /.test(lines[index] ?? "")) {
        items.push(parseInline((lines[index] ?? "").replace(/^\d+\. /, "")));
        index += 1;
      }
      blocks.push({ type: "ol", items });
      continue;
    }
    if (isTableRow(line) && isTableSeparator(lines[index + 1] ?? "")) {
      const headers = splitTableRow(line).map((cell) => parseInline(cell));
      index += 2;
      const rows: Inline[][][] = [];
      while (isTableRow(lines[index] ?? "") && !isTableSeparator(lines[index] ?? "")) {
        rows.push(splitTableRow(lines[index] ?? "").map((cell) => parseInline(cell)));
        index += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }
    const image = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(line.trim());
    if (image) {
      blocks.push({ type: "img", alt: image[1] ?? "", src: image[2] ?? "" });
      index += 1;
      continue;
    }
    const paragraph: string[] = [];
    while (
      index < lines.length &&
      (lines[index] ?? "").trim() !== "" &&
      !isBlockStart(lines[index] ?? "")
    ) {
      paragraph.push(lines[index] ?? "");
      index += 1;
    }
    blocks.push({ type: "p", inlines: parseInline(paragraph.join(" ")) });
  }
  return blocks;
}

function headingId(text: string, used: Map<string, number>): string {
  const base =
    text
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "secao";
  const count = used.get(base) ?? 0;
  used.set(base, count + 1);
  return count === 0 ? base : `${base}-${count + 1}`;
}

function inlineText(nodes: Inline[]): string {
  return nodes
    .map((node) => {
      if (node.type === "text") return node.text;
      return inlineText(node.children);
    })
    .join("");
}

const LINK_CLASS = "enem-link font-semibold";

function InlineLink({ href, children }: { href: string; children: ReactNode }) {
  const url = hrefUrl(href);
  const target = url ? internalLink(url) : null;
  if (!target) {
    const fallback = url?.origin === SITE_ORIGIN ? `${url.pathname}${url.search}` : href;
    return (
      <a href={fallback} className={LINK_CLASS}>
        {children}
      </a>
    );
  }
  if (target.kind === "home") {
    return (
      <Link to="/" className={LINK_CLASS}>
        {children}
      </Link>
    );
  }
  if (target.kind === "materiais") {
    return (
      <Link to="/materiais" className={LINK_CLASS}>
        {children}
      </Link>
    );
  }
  if (target.kind === "assuntos") {
    return (
      <Link to="/assuntos" className={LINK_CLASS}>
        {children}
      </Link>
    );
  }
  if (target.kind === "assuntoSubject") {
    return (
      <Link
        to="/assuntos/materia/$materia"
        params={{ materia: target.materia }}
        className={LINK_CLASS}
      >
        {children}
      </Link>
    );
  }
  if (target.kind === "assunto") {
    return (
      <Link to="/assuntos/$slug" params={{ slug: target.slug }} className={LINK_CLASS}>
        {children}
      </Link>
    );
  }
  if (target.kind === "premium") {
    return (
      <Link to="/premium" className={LINK_CLASS}>
        {children}
      </Link>
    );
  }
  if (target.kind === "timer") {
    return (
      <Link to="/guia-timer-de-estudo" className={LINK_CLASS}>
        {children}
      </Link>
    );
  }
  if (target.kind === "plano") {
    return (
      <Link to="/plano-de-estudos-enem" className={LINK_CLASS}>
        {children}
      </Link>
    );
  }
  if (target.kind === "questoes") {
    const search: { area?: Area; sessao?: "missao" | "revisao"; origem?: string } = {
      ...(target.area ? { area: target.area } : {}),
      ...(target.sessao ? { sessao: target.sessao } : {}),
      ...(target.origem ? { origem: target.origem } : {}),
    };
    return Object.keys(search).length > 0 ? (
      <Link to="/questoes" search={search} className={LINK_CLASS}>
        {children}
      </Link>
    ) : (
      <Link to="/questoes" className={LINK_CLASS}>
        {children}
      </Link>
    );
  }
  return (
    <Link to="/materiais/$slug" params={{ slug: target.slug }} className={LINK_CLASS}>
      {children}
    </Link>
  );
}

function InlineNodes({ nodes }: { nodes: Inline[] }) {
  return nodes.map((node, index) => {
    if (node.type === "text") return <Fragment key={index}>{node.text}</Fragment>;
    if (node.type === "bold") {
      return (
        <strong key={index} className="text-foreground">
          <InlineNodes nodes={node.children} />
        </strong>
      );
    }
    if (node.type === "italic") {
      return (
        <em key={index}>
          <InlineNodes nodes={node.children} />
        </em>
      );
    }
    return (
      <InlineLink key={index} href={node.href}>
        <InlineNodes nodes={node.children} />
      </InlineLink>
    );
  });
}

const HEADING_CLASS = {
  h1: "font-display text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl",
  h2: "text-2xl font-bold tracking-normal text-foreground",
  h3: "text-xl font-bold tracking-normal text-foreground",
  h4: "text-lg font-bold tracking-normal text-foreground",
} as const;

function renderBlocks(blocks: Block[], used: Map<string, number>): ReactNode[] {
  return blocks.map((block, index) => {
    if (block.type === "h1" || block.type === "h2" || block.type === "h3" || block.type === "h4") {
      const id = headingId(block.text, used);
      const Heading = block.type;
      return (
        <Heading key={index} id={id} className={HEADING_CLASS[block.type]}>
          {block.text}
        </Heading>
      );
    }
    if (block.type === "quote") {
      return (
        <blockquote key={index} className="border-l-2 border-primary pl-4">
          <InlineNodes nodes={block.inlines} />
        </blockquote>
      );
    }
    if (block.type === "ul" || block.type === "ol") {
      const List = block.type;
      return (
        <List
          key={index}
          className={
            block.type === "ul" ? "list-disc space-y-3 pl-6" : "list-decimal space-y-3 pl-6"
          }
        >
          {block.items.map((item, itemIndex) => (
            <li key={itemIndex}>
              <InlineNodes nodes={item} />
            </li>
          ))}
        </List>
      );
    }
    if (block.type === "table") {
      const label = block.headers.map((header) => inlineText(header)).join(", ");
      return (
        <div
          key={index}
          className="overflow-x-auto"
          role="region"
          aria-label={label || "Tabela"}
          tabIndex={0}
        >
          <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
            <thead>
              <tr>
                {block.headers.map((header, headerIndex) => (
                  <th
                    key={headerIndex}
                    scope="col"
                    className="border-b border-border px-3 py-2 font-semibold text-foreground"
                  >
                    <InlineNodes nodes={header} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className="border-b border-border px-3 py-2 align-top">
                      <InlineNodes nodes={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    if (block.type === "img") {
      const size = ARTICLE_IMAGE_SIZES[block.src];
      const safeSrc =
        block.src.startsWith("/") && !block.src.startsWith("//") ? block.src : undefined;
      if (!safeSrc || !block.alt) return null;
      return (
        <figure key={index} className="mx-auto w-full max-w-[585px]">
          <img
            src={safeSrc}
            alt={block.alt}
            width={size?.width}
            height={size?.height}
            loading="lazy"
            className="h-auto w-full rounded-xl border border-border"
          />
        </figure>
      );
    }
    return (
      <p key={index}>
        <InlineNodes nodes={block.inlines} />
      </p>
    );
  });
}

export function MateriaisMarkdown({
  source,
  article,
  kicker,
}: {
  source: string;
  article?: MateriaisArticle;
  kicker?: string;
}) {
  const blocks = parseBlocks(source);
  const lead: Block[] = [];
  const sections: Block[][] = [];
  for (const block of blocks) {
    if (block.type === "h2") sections.push([block]);
    else if (sections.length === 0) lead.push(block);
    else {
      const current = sections[sections.length - 1];
      if (current) current.push(block);
    }
  }
  const title = lead[0]?.type === "h1" ? lead[0] : undefined;
  const used = new Map<string, number>();
  return (
    <>
      <header className="border-b border-border pb-8 pt-4">
        <div className="flex items-center justify-between gap-4">
          <p className="enem-kicker">{kicker ?? "Guia de estudo · Focli"}</p>
          <Mascot float={false} alt="" className="hidden w-20 shrink-0 sm:block" />
        </div>
        <div className="mt-4 space-y-4">
          {title ? renderBlocks([title], used) : null}
          <p>{materiaisArticleByline(article)}</p>
          {renderBlocks(title ? lead.slice(1) : lead, used)}
        </div>
      </header>
      {sections.map((section, index) => {
        const heading = section[0];
        const id = heading?.type === "h2" ? headingId(heading.text, used) : `secao-${index + 1}`;
        return (
          <section key={id} aria-labelledby={id} className="space-y-4">
            {section.map((block, blockIndex) => {
              if (block.type === "h2") {
                return (
                  <h2 key={blockIndex} id={id} className={HEADING_CLASS.h2}>
                    {block.text}
                  </h2>
                );
              }
              return <Fragment key={blockIndex}>{renderBlocks([block], used)}</Fragment>;
            })}
          </section>
        );
      })}
    </>
  );
}
