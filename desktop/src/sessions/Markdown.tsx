// The words of an agent drawn from their tree (markdownParse.ts): elements made one by one, never a string of markup.
import { Fragment, memo, type ReactNode } from "react";
import { inline, markdown, type Block, type Inline } from "./markdownParse";

const words = (c: readonly Inline[]): ReactNode => c.map((x, i) => {
  if (typeof x === "string") return <Fragment key={i}>{x}</Fragment>;
  if (x.t === "code") return <code key={i}>{x.text}</code>;
  if (x.t === "b") return <strong key={i}>{words(x.c)}</strong>;
  if (x.t === "i") return <em key={i}>{words(x.c)}</em>;
  if (x.t !== "a") return null;
  return <a key={i} className="link" href={x.href} target="_blank" rel="noopener noreferrer">{words(x.c)}</a>;
});

const blocks = (bs: readonly Block[]): ReactNode => bs.map((b, i) => {
  switch (b.t) {
    case "p": return <p key={i}>{words(b.c)}</p>;
    case "h": { const H = `h${Math.min(6, b.level + 2)}` as "h3"; return <H key={i} data-level={b.level}>{words(b.c)}</H>; }
    case "code": return <pre key={i} data-lang={b.lang}><code>{b.text}</code></pre>;
    case "ul": return <ul key={i}>{b.items.map((it, j) => <li key={j}>{words(it)}</li>)}</ul>;
    case "ol": return <ol key={i} start={b.start}>{b.items.map((it, j) => <li key={j}>{words(it)}</li>)}</ol>;
    case "quote": return <blockquote key={i}>{blocks(b.c)}</blockquote>;
    default: return <hr key={i} />;
  }
});

/** An agent's words. */
export const Markdown = memo(function Markdown({ text }: { text: string }) {
  return <div className="session-md">{blocks(markdown(text))}</div>;
});

/** One line of an agent's or a runtime's words (the title of what it asks): code, bold, italic; no block. */
export function MarkdownLine({ text }: { text: string }) {
  return <>{words(inline(text))}</>;
}
