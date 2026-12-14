// What the tab Knowledge and a document open share: a form's sending state with the server's refusal as written, a
// date, who wrote a document, its status, and a Markdown text rendered as text nodes only.
import { useState } from "react";
import type { DocumentRow, DocumentStatus } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import { refusalOf } from "./SpacesPage";
import { markdownBlocks, whoWrote } from "./knowledge-model";
import { t } from "./strings-knowledge";

/** A gesture's state while it sends: the server's refusal, as written, stays until the next try. */
export function useSend() {
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<unknown>();
  const send = async <T,>(f: () => Promise<T>): Promise<{ ok: true; value: T } | { ok: false; error: unknown }> => {
    setBusy(true); setRefused(undefined);
    try { return { ok: true, value: await f() }; } catch (e) { setRefused(e); return { ok: false, error: e }; } finally { setBusy(false); }
  };
  return { busy, refused, send, clear: () => setRefused(undefined) };
}

export function Refused({ lang, e }: { lang: Lang; e: unknown }) {
  return e === undefined ? null : <p className="spaces-refused" role="alert" data-part="refused">{refusalOf(e, lang)}</p>;
}

export const dayOf = (iso: string | undefined, lang: Lang) => {
  const d = iso ? new Date(iso) : undefined;
  return d && !isNaN(+d) ? d.toLocaleDateString(lang, { day: "numeric", month: "short", year: "numeric" }) : iso ?? "";
};

export function whoWords(r: Pick<DocumentRow, "kind" | "by" | "agent">, lang: Lang): string {
  const w = whoWrote(r);
  if (w.key === "who.agent") return w.agent ? t(lang, "who.agentAs", { by: w.by, agent: w.agent }) : t(lang, "who.agent", { by: w.by });
  return t(lang, w.key);
}

export function StatusMark({ lang, status, confirmed }: { lang: Lang; status: DocumentStatus; confirmed: boolean }) {
  return (
    <span className="kn-marks">
      {confirmed && <span className="kn-mark" data-mark="confirmed">{t(lang, "doc.confirmed")}</span>}
      {status !== "current" && <span className="kn-mark" data-mark={status}>{t(lang, `doc.status.${status}`)}</span>}
    </span>
  );
}

/** A Markdown text as headings, paragraphs, lists, quotes and code: every string a text node, nothing as markup. */
export function MarkdownText({ text }: { text: string }) {
  return (
    <div className="kn-md">
      {markdownBlocks(text).map((b, i) => {
        switch (b.kind) {
          case "heading": return b.level === 1 ? <h3 key={i}>{b.text}</h3> : b.level === 2 ? <h4 key={i}>{b.text}</h4> : <h5 key={i}>{b.text}</h5>;
          case "para": return <p key={i}>{b.text}</p>;
          case "quote": return <blockquote key={i}>{b.text}</blockquote>;
          case "code": return <pre key={i}><code>{b.text}</code></pre>;
          case "list": return b.ordered ? <ol key={i}>{b.items.map((x, j) => <li key={j}>{x}</li>)}</ol> : <ul key={i}>{b.items.map((x, j) => <li key={j}>{x}</li>)}</ul>;
        }
      })}
    </div>
  );
}
