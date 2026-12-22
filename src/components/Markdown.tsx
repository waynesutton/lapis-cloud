import type { ReactNode } from "react";

/** Bold and inline code. Everything else stays plain text, so nothing here can inject HTML. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) return <code key={i}>{part.slice(1, -1)}</code>;
    return part;
  });
}

/**
 * Headings, bullets, numbered lists, code blocks and paragraphs: the Markdown a Lapis
 * answer uses. Small on purpose, so the app needs no Markdown package.
 */
export function Markdown({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let para: string[] = [];
  let code: string[] | null = null;
  const flush = () => {
    if (para.length) blocks.push(<p key={blocks.length}>{inline(para.join(" "))}</p>);
    para = [];
    if (list) {
      const items = list.items.map((it, i) => <li key={i}>{inline(it)}</li>);
      blocks.push(list.ordered ? <ol key={blocks.length}>{items}</ol> : <ul key={blocks.length}>{items}</ul>);
    }
    list = null;
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (line.startsWith("```")) {
      flush();
      if (code) blocks.push(<pre key={blocks.length}>{code.join("\n")}</pre>);
      code = code ? null : [];
      continue;
    }
    if (code) {
      code.push(raw);
      continue;
    }
    const heading = /^(#{1,4})\s+(.*)$/.exec(line);
    const bullet = /^[-*•]\s+(.*)$/.exec(line);
    const numbered = /^\d+[.)]\s+(.*)$/.exec(line);
    if (!line) {
      flush();
    } else if (heading) {
      flush();
      blocks.push(<h3 key={blocks.length}>{inline(heading[2])}</h3>);
    } else if (bullet || numbered) {
      const ordered = !bullet;
      if (para.length || (list && list.ordered !== ordered)) flush();
      list ??= { ordered, items: [] };
      list.items.push((bullet ?? numbered)![1]);
    } else if (list) {
      // A wrapped line belongs to the bullet above it.
      list.items[list.items.length - 1] += " " + line;
    } else {
      para.push(line);
    }
  }
  flush();
  // A block nobody closed still shows.
  if (code?.length) blocks.push(<pre key={blocks.length}>{code.join("\n")}</pre>);
  return <div className="md">{blocks}</div>;
}
