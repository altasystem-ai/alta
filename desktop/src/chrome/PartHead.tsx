// The head of a page of the menu that holds several (parts.ts): the part's name and its pages, as tabs. An app open: its
// name, the way back to the apps, and its own entries. Memory draws its own over its graph; its documents, a page of
// the workspace, take the same tabs (memory/tabs.tsx).
import type { ReactNode } from "react";
import { tr, textIn, type Lang } from "../i18n/strings";
import type { App } from "../apps/apps";
import { appHash } from "./pages";
import { partOf, tabsOf, type Place } from "./parts";

function Head({ name, label, children }: { name: ReactNode; label: string; children: ReactNode }) {
  return <header className="part-head"><p className="part-name">{name}</p><nav className="part-tabs" aria-label={label}>{children}</nav></header>;
}

export function PartHead({ lang, place, space, todo, app, nav, memory }: {
  lang: Lang; place: Place; space: string;
  /** What is left to do (the document's `todo`). */ todo: number;
  /** The app open, and its entry shown. */ app?: App; nav?: string;
  /** The tabs of Memory, for its documents. */ memory: ReactNode;
}) {
  if (place.page === "app") {
    return app ? (
      <Head name={textIn(app.name, lang)} label={textIn(app.name, lang)}>
        <a href="#apps"><span aria-hidden="true">←</span> {tr(lang, "nav.apps")}</a>
        {app.nav.length > 1 && app.nav.map(e => <a key={e.id} href={appHash({ app: app.id, nav: e.id })} aria-current={nav === e.id ? "page" : undefined}>{textIn(e.label, lang)}</a>)}
      </Head>
    ) : null;
  }
  const part = partOf(place);
  if (part === "memory" && place.page === "spaces") return <Head name={tr(lang, "nav.memory")} label={tr(lang, "nav.memory")}>{memory}</Head>;
  const tabs = tabsOf(place, space);
  if (!tabs.length || !part) return null;
  const words = todo === 1 ? tr(lang, "nav.todoOne") : tr(lang, "nav.todo", { n: todo });
  return (
    <Head name={tr(lang, `nav.${part}`)} label={tr(lang, `nav.${part}`)}>
      {tabs.map(x => <a key={x.id} href={x.href} aria-current={x.on}>{tr(lang, x.key)}{x.id === "overview" && todo > 0 && <b title={words}>{todo}</b>}</a>)}
    </Head>
  );
}
