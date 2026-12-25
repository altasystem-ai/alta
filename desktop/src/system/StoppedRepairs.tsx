// What the guard stopped repairing by itself, on every page of System: a part of the machine that still fails after its
// repairs (`RepairGaveUp`), or that failed again and again in a day (`RepairFlapping`), as the document says it
// (alta.system/1: a `proof` object, its reason, its `repairs`), with one button that asks for the repair again
// (`POST /api/repairs/again`, alta-chart §13). Without it, a channel can look wrong for a day with nothing that says why.
import { useState } from "react";
import { systemReasonWords, type SystemDocument } from "@altasystem/ui-core";
import { textIn, type Lang } from "../i18n/strings";
import { stoppedWords } from "./strings-stopped-repairs";

type Release = SystemDocument["releases"][number];
export interface StoppedRepair { key: string; chart: string; space: string; repairs: readonly string[]; object: Release["objects"][number] }

/** The proofs whose repair stopped, in the document's order. A project's instance has no way to ask again: left out. */
export function stoppedRepairs(doc: SystemDocument): StoppedRepair[] {
  return doc.releases.filter(r => !r.project).flatMap(r => r.objects
    .filter(o => o.kind === "proof" && (o.reason === "RepairGaveUp" || o.reason === "RepairFlapping") && !!o.repairs?.length)
    .map(o => ({ key: `${o.id} ${o.reason} ${o.since ?? ""}`, chart: r.chart, space: r.space, repairs: o.repairs!, object: o })));
}

export async function askAgain(token: string, s: Pick<StoppedRepair, "chart" | "space" | "repairs">, f: typeof fetch = fetch): Promise<boolean> {
  try {
    for (const repair of s.repairs) {
      const r = await f("/api/repairs/again", { method: "POST", headers: { "X-Alta-Token": token, "Content-Type": "application/json" }, body: JSON.stringify({ chart: s.chart, repair, space: s.space }) });
      if (!r.ok) return false;
    }
    return true;
  } catch { return false; }
}

export function StoppedRepairs({ doc, lang, token }: { doc: SystemDocument; lang: Lang; token?: string }) {
  const [said, setSaid] = useState<Readonly<Record<string, "asked" | "refused">>>({});
  const rows = stoppedRepairs(doc);
  if (!rows.length) return null;
  const w = (k: Parameters<typeof stoppedWords>[1], v?: Record<string, string>) => stoppedWords(lang, k, v);
  return (
    <section className="system-section system-stopped" aria-label={w("title")}>
      <h2 className="system-sec">{w("title")}</h2>
      <ul className="system-todo" data-part="stopped-repairs">
        {rows.map(s => {
          const title = textIn(s.object.title, lang), now = said[s.key];
          return (
            <li key={s.key} className="system-todo-row" data-chart={s.chart}>
              <div className="system-todo-words">
                <b>{title}</b>
                <small role="status">{now ? w(now) : systemReasonWords(s.object.reason!, lang)}</small>
              </div>
              {token && now !== "asked" && (
                <button type="button" className="system-button" aria-label={w("againLabel", { title })}
                  onClick={() => { void askAgain(token, s).then(ok => setSaid(x => ({ ...x, [s.key]: ok ? "asked" : "refused" }))); }}>{w("again")}</button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
