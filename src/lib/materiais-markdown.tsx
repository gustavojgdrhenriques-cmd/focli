import { Link } from "@tanstack/react-router";
import { Fragment, type ReactNode } from "react";
import { Mascot } from "@/components/volta/Mascot";
import { materiaisArticleByline } from "@/lib/materiais-articles";
import { SITE_ORIGIN } from "@/lib/seo";

type Inline =
  | { type: "text"; text: string }
  | { type: "bold"; children: Inline[] }
  | { type: "link"; href: string; children: Inline[] };

type Block =
  | { type: "h1"; text: string }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "p"; inlines: Inline[] }
  | { type: "quote"; inlines: Inline[] }
  | { type: "ul"; items: Inline[][] }
  | { type: "ol"; items: Inline[][] };

type InternalLink =
  | { kind: "home" }
  | { kind: "materiais" }
  | { kind: "premium" }
  | { kind: "timer" }
  | { kind: "questoes"; sessao?: "missao" | "revisao" }
  | { kind: "article"; slug: string };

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

function internalLink(url: URL): InternalLink | null {
  if (url.origin !== SITE_ORIGIN) return null;
  const path = url.pathname.replace(/\/$/, "") || "/";
  if (path === "/") return { kind: "home" };
  if (path === "/materiais") return { kind: "materiais" };
  if (path === "/premium") return { kind: "premium" };
  if (path === "/guia-timer-de-estudo") return { kind: "timer" };
  if (path === "/questoes") {
    const sessao = url.searchParams.get("sessao");
    return {
      kind: "questoes",
      ...(sessao === "missao" || sessao === "revisao" ? { sessao } : {}),
    };
  }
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
    if (text[index] === "[") {
      const labelEnd = text.indexOf("]", index + 1);
      if (labelEnd !== -1 && text[labelEnd + 1] === "(") {
        const hrefEnd = text.indexOf(")", labelEnd + 2);
        const href = hrefEnd === -1 ? "" : text.slice(labelEnd + 2, hrefEnd);
        if (hrefEnd !== -1 && safeHttpUrl(href)) {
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

function isBlockStart(line: string): boolean {
  return /^(#{1,3} |> |- |\d+\. )/.test(line);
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
    const heading = /^(#{1,3}) (.+)$/.exec(line);
    if (heading?.[1] && heading[2]) {
      const text = heading[2];
      if (heading[1].length === 1) blocks.push({ type: "h1", text });
      else if (heading[1].length === 2) blocks.push({ type: "h2", text });
      else blocks.push({ type: "h3", text });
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

const LINK_CLASS = "enem-link font-semibold";

function InlineLink({ href, children }: { href: string; children: ReactNode }) {
  const url = safeHttpUrl(href);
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
  if (target.kind === "questoes") {
    return target.sessao ? (
      <Link to="/questoes" search={{ sessao: target.sessao }} className={LINK_CLASS}>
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
} as const;

function renderBlocks(blocks: Block[], used: Map<string, number>): ReactNode[] {
  return blocks.map((block, index) => {
    if (block.type === "h1" || block.type === "h2" || block.type === "h3") {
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
    return (
      <p key={index}>
        <InlineNodes nodes={block.inlines} />
      </p>
    );
  });
}

export function MateriaisMarkdown({ source }: { source: string }) {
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
          <p className="enem-kicker">Guia de estudo · Focli</p>
          <Mascot float={false} className="hidden w-20 shrink-0 sm:block" />
        </div>
        <div className="mt-4 space-y-4">
          {title ? renderBlocks([title], used) : null}
          <p>{materiaisArticleByline()}</p>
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
