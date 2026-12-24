// The todos of the machine's document (docs/standards/alta-system-1.md §6) as rows: what to do, why (with what the program said when its
// run failed), and Resume, which
// opens that step. System's overview lists them all, with the chart's name; a chart's page lists its own.
import { systemReasonWords, type SystemDocument } from "@altasystem/ui-core";
import { textIn, tr, type Lang } from "../i18n/strings";
import { resumeHash } from "./resume";

export function TodoRows({ todo, connections, lang, title }: { todo: SystemDocument["todo"]; connections: SystemDocument["connections"]; lang: Lang; title?: (chart: string) => string }) {
  return (
    <ul className="system-todo">
      {todo.map(t => {
        const why = systemReasonWords(t.why, lang);
        const words = textIn(t.title, lang);
        return (
          <li key={`${t.space}/${t.chart}/${t.step}`} className="system-todo-row" data-chart={t.chart} data-step={t.step}>
            <div className="system-todo-words">
              <b>{words}</b>
              <small>{[title?.(t.chart), why].filter(Boolean).join(" · ")}</small>
              {t.message && <small data-part="message">{t.message}</small>}
            </div>
            <a className="system-button" href={resumeHash(t, connections)} aria-label={tr(lang, "system.todo.resumeLabel", { title: words })}>{tr(lang, "system.todo.resume")}</a>
          </li>
        );
      })}
    </ul>
  );
}
