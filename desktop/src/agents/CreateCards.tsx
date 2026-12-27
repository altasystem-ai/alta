// In the tab Team of a space: the card that starts an agent by talking, and one card for each agent still in preparation.
import { useEffect, useState } from "react";
import type { AgentDraftWaiting } from "@altasystem/ui-core";
import { spacesHash } from "../chrome/pages";
import type { Lang } from "../i18n/strings";
import { drafts } from "./source";
import { t } from "./strings";
import "./agents.css";

export function CreateCards({ lang, space }: { lang: Lang; space: string }) {
  const [rows, setRows] = useState<AgentDraftWaiting[]>([]);
  useEffect(() => {
    let gone = false;
    drafts.waiting(space).then(r => { if (!gone) setRows(r); }, () => { /* not read: the card that starts one is still there */ });
    return () => { gone = true; };
  }, [space]);
  return (
    <>
      <li>
        <a className="space-member-card agent-create" href={spacesHash({ view: "create", space })} data-part="create">
          <span className="space-member-name">+ {t(lang, "card")}</span>
          <span className="space-member-chart">{t(lang, "card.note")}</span>
        </a>
      </li>
      {rows.map(d => (
        <li key={d.id} data-draft={d.id}>
          <a className="space-member-card" href={spacesHash({ view: "create", space, draft: d.id })}>
            <span className="space-member-role">{t(lang, "resume")}</span>
            <span className="space-member-name">{d.emoji ? `${d.emoji} ` : ""}{d.name}</span>
            <span className="space-member-chart">{d.role}</span>
            <span className="space-member-open">{t(lang, "resume.open")} →</span>
          </a>
        </li>
      ))}
    </>
  );
}
