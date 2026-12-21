// The words of the page of dashboards (DashboardsPage.tsx), in English and French with the same keys, nobody
// addressed (see ../spaces/words.ts). desktop/tests/dashboards.test.ts checks them.
import type { Lang } from "../i18n/strings";
import { wordsOf } from "../spaces/words";

const EN = {
  "title": "Dashboards",
  "lead": "Made by the agents of the workspace. Each one is a page its agent writes and keeps up to date.",
  "reading": "Reading the dashboards…",
  "failed": "The dashboards could not be read. {error}",
  "empty": "No dashboard yet. An agent makes one by writing two files in the folder dashboards of its working folder, or of a project: a page and its title.",
  "filter": "Filter by place",
  "all": "All",
  "space": "Workspace",
  "open": "Open {title}",
  "frame": "Dashboard: {title}",
  "back": "Dashboards",
  "missing": "This dashboard is no longer there.",
  "updated.now": "updated just now",
  "updated.minutes": "updated {n} min ago",
  "updated.hours": "updated {n} h ago",
  "updated.date": "updated on {date}",
  "by": "{agent} · {when}",
};

const FR: Record<keyof typeof EN, string> = {
  "title": "Tableaux de bord",
  "lead": "Faits par les agents de l'espace de travail. Chacun est une page que son agent écrit et tient à jour.",
  "reading": "Lecture des tableaux de bord…",
  "failed": "Les tableaux de bord n'ont pas pu être lus. {error}",
  "empty": "Aucun tableau de bord pour l'instant. Un agent en fait un en écrivant deux fichiers dans le dossier dashboards de son dossier de travail, ou d'un projet : une page et son titre.",
  "filter": "Filtrer par emplacement",
  "all": "Tous",
  "space": "Espace de travail",
  "open": "Ouvrir {title}",
  "frame": "Tableau de bord : {title}",
  "back": "Tableaux de bord",
  "missing": "Ce tableau de bord n'est plus là.",
  "updated.now": "mis à jour à l'instant",
  "updated.minutes": "mis à jour il y a {n} min",
  "updated.hours": "mis à jour il y a {n} h",
  "updated.date": "mis à jour le {date}",
  "by": "{agent} · {when}",
};

export type DashboardsKey = keyof typeof EN;
export const t = wordsOf<DashboardsKey>(EN, FR);

/** When a dashboard was last written, in words: `updated 8 min ago`, `updated 3 h ago`, `updated on Dec 12`. */
export function updatedWords(at: string, now: number, lang: Lang): string {
  const d = new Date(at);
  if (isNaN(+d)) return at;
  const min = Math.floor((now - +d) / 60_000);
  if (min < 1) return t(lang, "updated.now");
  if (min < 60) return t(lang, "updated.minutes", { n: min });
  if (min < 24 * 60) return t(lang, "updated.hours", { n: Math.floor(min / 60) });
  return t(lang, "updated.date", { date: d.toLocaleDateString(lang, { day: "numeric", month: "short", ...(d.getFullYear() !== new Date(now).getFullYear() ? { year: "numeric" } : {}) }) });
}
