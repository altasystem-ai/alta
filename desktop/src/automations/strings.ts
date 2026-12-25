// The words of the pages of automations (AutomationsPage.tsx and its parts), in English and French with the same
// keys, nobody addressed (see ../spaces/words.ts), and how a time is said: when an automation runs, an instant in the
// machine's zone, how long a run took. desktop/tests/automations.test.ts checks them.
import { cronWordsOf, isWeekdays, dayIn, dayPlus, shapeOf, type CronShape, type When } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import { wordsOf } from "../spaces/words";

const EN = {
  "title": "Automations",
  "lead": "What the agents of the workspace do on their own, and when.",
  "reading": "Reading the automations…",
  "failed": "The automations could not be read. {error}",
  "none.support": "The agent program of this machine lists no automation.",
  "empty": "No automation yet. An automation gives an agent something to do at a set time: every morning, every Monday, once on a date.",
  "empty.project": "No automation in this project yet. An automation of a project works in its folder, with its context.",
  "new": "New automation",
  "view.label": "View",
  "view.list": "List",
  "view.week": "Week",
  "filter.agent": "Filter by agent",
  "filter.project": "Filter by project",
  "all": "All",
  "all.projects": "All projects",
  "no.project": "No project",
  "group.look": "To look at",
  "group.on": "On",
  "group.off": "Paused",
  "col.title": "Automation",
  "col.when": "When",
  "col.agent": "Agent",
  "col.project": "Project",
  "col.next": "Next time",
  "col.last": "Last time",
  "col.state": "On",
  "chart": "{chart}",
  "chart.note": "Made by the chart {chart}: it can be paused and run, and is changed in the chart.",
  "system": "System",
  "system.note": "Made by the system, not by hand: it can be paused and run, not changed here.",
  "state.on": "On",
  "state.off": "Paused",
  "paused.slow-ai.tag": "AI too slow",
  "paused.slow-ai.all": "The work the agents do on their own is paused: the AI of this machine is too slow to do it and to answer at the same time. It resumes once another AI is chosen, or one by one when turned on here.",
  "paused.slow-ai": "Paused by Alta: the AI of this machine is too slow to do this and to answer at the same time. It resumes once another AI is chosen, or when turned on here.",
  "state.unknown": "State not known",
  "turn.on": "Turn on {title}",
  "turn.off": "Pause {title}",
  "running": "Running now",
  "status.ok": "Done",
  "status.failed": "Failed",
  "status.skipped": "Skipped",
  "status.unknown": "Not known",
  "never": "Never run",
  "no.next": "None planned",
  "when.hourly": "Every hour at :{minute}",
  "when.hourlySpan": "Every hour from {from} to {to}",
  "when.daily": "Every day at {time}",
  "when.weekdays": "Weekdays at {time}",
  "when.days": "{days} at {time}",
  "when.monthly": "Day {day} of every month at {time}",
  "when.everyM": "Every {n} min",
  "when.everyH": "Every {n} h",
  "when.everyD": "Every {n} days",
  "when.once": "Once, {date}",
  "when.cron": "Schedule {cron}",
  "cron.all": "{days}, {times}",
  "cron.everyDay": "Every day",
  "cron.weekdays": "Weekdays",
  "cron.dates": "Day {days} of every month",
  "cron.either": "{dates} and {week}",
  "cron.months": "{days} ({months})",
  "cron.at": "at {times}",
  "cron.stepM": "every {n} min",
  "cron.stepM1": "every minute",
  "cron.stepH": "every {n} h",
  "cron.stepH1": "every hour",
  "cron.span": "{every} from {from} to {to}",
  "cron.everyMAt": "{every} in the hours of {hours}",
  "cron.minutes": "at minutes {minutes} of every hour",
  "cron.minutesAt": "at minutes {minutes} in the hours of {hours}",
  "when.unknown": "Time not known",
  "day.today": "Today",
  "day.tomorrow": "Tomorrow",
  "day.yesterday": "Yesterday",
  "moment": "{day}, {time}",
  "took.s": "{n} s",
  "took.m": "{n} min",
  "took.h": "{h} h {m} min",
  "week.title": "Week of {from} to {to}",
  "week.prev": "Week before",
  "week.next": "Week after",
  "week.this": "This week",
  "week.times": "{n} times, {from} to {to}",
  "week.none": "Nothing",
  "week.now": "Now, {time}",
  "week.zone": "Times of the machine: {zone}.",
  "week.failed": "Failed",
  "week.count": "{n} runs this week",
  "back": "Automations",
  "missing": "This automation is no longer there.",
  "one.change": "Change",
  "one.run": "Run now",
  "one.started": "Started. The run shows in the history when it ends.",
  "one.remove": "Remove",
  "one.removeSure": "Remove this automation? Its history goes with it.",
  "one.removeYes": "Remove the automation",
  "one.settings": "Settings",
  "one.when": "When",
  "one.agent": "Agent",
  "one.project": "Project",
  "one.result": "Result",
  "one.result.sent": "Sent to the channel of the agent",
  "one.result.kept": "Kept in the session of the run",
  "one.text": "Instruction",
  "one.text.none": "The agent program does not give the instruction of this automation.",
  "one.next": "Next times",
  "one.history": "History",
  "one.history.none": "No run yet.",
  "one.session": "Open the session of this run",
  "one.last": "Last time",
  "one.nextOne": "Next time",
  "refused": "Not done. {error}",
  "refused.off": "This server changes no automation: it shows an example, or it is started without the right to send words to an agent.",
  "form.new": "New automation",
  "form.change": "Change {title}",
  "form.text": "What to do",
  "form.text.hint": "The instruction the agent gets each time, in plain words.",
  "form.when": "When",
  "form.kind.hourly": "Every hour",
  "form.kind.daily": "Every day",
  "form.kind.weekdays": "Weekdays",
  "form.kind.weekly": "Some days",
  "form.kind.once": "Once",
  "form.kind.cron": "Other",
  "form.time": "Time",
  "form.minute": "Minute of the hour",
  "form.days": "Days",
  "form.date": "Date",
  "form.cron": "Schedule, five fields (minute, hour, day, month, day of the week)",
  "form.cron.bad": "Five fields of numbers, *, lists, ranges and steps: 0 8 * * 1-5.",
  "form.once.bad": "A date and a time to come.",
  "form.days.bad": "One day at least.",
  "form.says": "Runs: {when}.",
  "form.agent": "Agent",
  "form.project": "Project (optional)",
  "form.project.hint": "In a project, the agent works in its folder and gets its context.",
  "form.result": "Result",
  "form.deliver": "Send the result to the channel of the agent",
  "form.name": "Name",
  "form.name.hint": "Left empty: the first words of the instruction.",
  "form.create": "Create the automation",
  "form.createRun": "Create and run once",
  "form.save": "Save",
  "form.cancel": "Cancel",
  "form.sending": "Sending…",
  "form.noAgent": "This workspace has no agent yet: an automation needs one.",
  "form.zone": "Times of the machine: {zone}.",
  "project.week": "This week",
  "project.last": "Last runs",
  "project.all": "All the automations",
};

const FR: Record<keyof typeof EN, string> = {
  "title": "Automatisations",
  "lead": "Ce que les agents de l'espace de travail font seuls, et quand.",
  "reading": "Lecture des automatisations…",
  "failed": "Les automatisations n'ont pas pu être lues. {error}",
  "none.support": "Le programme d'agents de cette machine ne liste aucune automatisation.",
  "empty": "Aucune automatisation pour l'instant. Une automatisation donne à un agent quelque chose à faire à heure fixe : chaque matin, chaque lundi, une fois à une date.",
  "empty.project": "Aucune automatisation dans ce projet pour l'instant. Une automatisation de projet travaille dans son dossier, avec son contexte.",
  "new": "Nouvelle automatisation",
  "view.label": "Vue",
  "view.list": "Liste",
  "view.week": "Semaine",
  "filter.agent": "Filtrer par agent",
  "filter.project": "Filtrer par projet",
  "all": "Toutes",
  "all.projects": "Tous les projets",
  "no.project": "Sans projet",
  "group.look": "À regarder",
  "group.on": "Actives",
  "group.off": "En pause",
  "col.title": "Automatisation",
  "col.when": "Quand",
  "col.agent": "Agent",
  "col.project": "Projet",
  "col.next": "Prochaine fois",
  "col.last": "Dernière fois",
  "col.state": "Active",
  "chart": "{chart}",
  "chart.note": "Faite par le chart {chart} : elle peut être mise en pause et lancée, et se modifie dans le chart.",
  "system": "Système",
  "system.note": "Faite par le système, pas à la main : elle peut être mise en pause et lancée, pas modifiée ici.",
  "state.on": "Active",
  "state.off": "En pause",
  "paused.slow-ai.tag": "IA trop lente",
  "paused.slow-ai.all": "Le travail que les agents font d'eux-mêmes est en pause : l'IA de cette machine est trop lente pour le faire et répondre en même temps. Reprise dès qu'une autre IA est choisie, ou une par une en les activant ici.",
  "paused.slow-ai": "En pause, par Alta : l'IA de cette machine est trop lente pour faire ce travail et répondre en même temps. Reprise dès qu'une autre IA est choisie, ou en l'activant ici.",
  "state.unknown": "État inconnu",
  "turn.on": "Activer {title}",
  "turn.off": "Mettre en pause {title}",
  "running": "En cours",
  "status.ok": "Terminé",
  "status.failed": "Échec",
  "status.skipped": "Sauté",
  "status.unknown": "Inconnu",
  "never": "Jamais lancée",
  "no.next": "Rien de prévu",
  "when.hourly": "Chaque heure à :{minute}",
  "when.hourlySpan": "Chaque heure de {from} à {to}",
  "when.daily": "Chaque jour à {time}",
  "when.weekdays": "En semaine à {time}",
  "when.days": "{days} à {time}",
  "when.monthly": "Le {day} de chaque mois à {time}",
  "when.everyM": "Toutes les {n} min",
  "when.everyH": "Toutes les {n} h",
  "when.everyD": "Tous les {n} jours",
  "when.once": "Une fois, {date}",
  "when.cron": "Horaire {cron}",
  "cron.all": "{days}, {times}",
  "cron.everyDay": "Chaque jour",
  "cron.weekdays": "En semaine",
  "cron.dates": "Le {days} de chaque mois",
  "cron.either": "{dates} et {week}",
  "cron.months": "{days} ({months})",
  "cron.at": "à {times}",
  "cron.stepM": "toutes les {n} min",
  "cron.stepM1": "chaque minute",
  "cron.stepH": "toutes les {n} h",
  "cron.stepH1": "chaque heure",
  "cron.span": "{every} de {from} à {to}",
  "cron.everyMAt": "{every} dans les heures de {hours}",
  "cron.minutes": "aux minutes {minutes} de chaque heure",
  "cron.minutesAt": "aux minutes {minutes} dans les heures de {hours}",
  "when.unknown": "Horaire inconnu",
  "day.today": "Aujourd'hui",
  "day.tomorrow": "Demain",
  "day.yesterday": "Hier",
  "moment": "{day}, {time}",
  "took.s": "{n} s",
  "took.m": "{n} min",
  "took.h": "{h} h {m} min",
  "week.title": "Semaine du {from} au {to}",
  "week.prev": "Semaine d'avant",
  "week.next": "Semaine d'après",
  "week.this": "Cette semaine",
  "week.times": "{n} fois, de {from} à {to}",
  "week.none": "Rien",
  "week.now": "Maintenant, {time}",
  "week.zone": "Heures de la machine : {zone}.",
  "week.failed": "Échec",
  "week.count": "{n} lancements cette semaine",
  "back": "Automatisations",
  "missing": "Cette automatisation n'est plus là.",
  "one.change": "Modifier",
  "one.run": "Lancer maintenant",
  "one.started": "Lancée. Le lancement apparaît dans l'historique à sa fin.",
  "one.remove": "Supprimer",
  "one.removeSure": "Supprimer cette automatisation ? Son historique part avec elle.",
  "one.removeYes": "Supprimer l'automatisation",
  "one.settings": "Réglages",
  "one.when": "Quand",
  "one.agent": "Agent",
  "one.project": "Projet",
  "one.result": "Résultat",
  "one.result.sent": "Envoyé sur le canal de l'agent",
  "one.result.kept": "Gardé dans la session du lancement",
  "one.text": "Consigne",
  "one.text.none": "Le programme d'agents ne donne pas la consigne de cette automatisation.",
  "one.next": "Prochaines fois",
  "one.history": "Historique",
  "one.history.none": "Aucun lancement pour l'instant.",
  "one.session": "Ouvrir la session de ce lancement",
  "one.last": "Dernière fois",
  "one.nextOne": "Prochaine fois",
  "refused": "Non fait. {error}",
  "refused.off": "Ce serveur ne change aucune automatisation : il montre un exemple, ou il est démarré sans le droit d'envoyer des mots à un agent.",
  "form.new": "Nouvelle automatisation",
  "form.change": "Modifier {title}",
  "form.text": "Quoi faire",
  "form.text.hint": "La consigne que l'agent reçoit à chaque fois, en mots simples.",
  "form.when": "Quand",
  "form.kind.hourly": "Chaque heure",
  "form.kind.daily": "Chaque jour",
  "form.kind.weekdays": "En semaine",
  "form.kind.weekly": "Certains jours",
  "form.kind.once": "Une fois",
  "form.kind.cron": "Autre",
  "form.time": "Heure",
  "form.minute": "Minute de l'heure",
  "form.days": "Jours",
  "form.date": "Date",
  "form.cron": "Horaire, cinq champs (minute, heure, jour, mois, jour de la semaine)",
  "form.cron.bad": "Cinq champs de nombres, *, listes, plages et pas : 0 8 * * 1-5.",
  "form.once.bad": "Une date et une heure à venir.",
  "form.days.bad": "Un jour au moins.",
  "form.says": "Tourne : {when}.",
  "form.agent": "Agent",
  "form.project": "Projet (facultatif)",
  "form.project.hint": "Dans un projet, l'agent travaille dans son dossier et reçoit son contexte.",
  "form.result": "Résultat",
  "form.deliver": "Envoyer le résultat sur le canal de l'agent",
  "form.name": "Nom",
  "form.name.hint": "Laissé vide : les premiers mots de la consigne.",
  "form.create": "Créer l'automatisation",
  "form.createRun": "Créer et lancer une fois",
  "form.save": "Enregistrer",
  "form.cancel": "Annuler",
  "form.sending": "Envoi…",
  "form.noAgent": "Cet espace de travail n'a pas encore d'agent : une automatisation en demande un.",
  "form.zone": "Heures de la machine : {zone}.",
  "project.week": "Cette semaine",
  "project.last": "Derniers lancements",
  "project.all": "Toutes les automatisations",
};

export type AutomationsKey = keyof typeof EN;
export const t = wordsOf<AutomationsKey>(EN, FR);

const safeZone = (zone: string | undefined): string | undefined => {
  if (!zone) return undefined;
  try { new Intl.DateTimeFormat("en", { timeZone: zone }); return zone; } catch { return undefined; }
};
/** A time of day in words: `8:00 AM`, `08:00`. */
export function clockOf(hour: number, minute: number, lang: Lang): string {
  return new Intl.DateTimeFormat(lang, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 0, 1, hour, minute)));
}
/** The time of day of an instant, in a zone. */
export function clockIn(at: string | number | Date, lang: Lang, zone?: string): string {
  return new Intl.DateTimeFormat(lang, { hour: "numeric", minute: "2-digit", timeZone: safeZone(zone) }).format(new Date(at));
}
/** The name of a day of the week (0 Sunday … 6 Saturday). */
export function dayName(day: number, lang: Lang, width: "short" | "long" = "long"): string {
  return new Intl.DateTimeFormat(lang, { weekday: width, timeZone: "UTC" }).format(new Date(Date.UTC(2026, 1, 1 + day)));
}
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * When an automation runs, in words: `Every day at 8:00 AM`, `Weekdays at 4:00 PM`, `Every 30 min`. `zone`: the
 * machine's; a schedule of another one names it (`Every day at 8:00 AM (Europe/Paris)`).
 */
export function whenWords(when: When | undefined, lang: Lang, zone?: string): string {
  if (!when) return t(lang, "when.unknown");
  const words = shapeWords(when, lang, zone);
  return zone && "tz" in when && when.tz && when.tz !== zone ? `${words} (${when.tz})` : words;
}
function shapeWords(when: When, lang: Lang, zone?: string): string {
  const s = shapeOf(when);
  if (s.kind === "hourly") {
    return s.from !== undefined && s.to !== undefined
      ? t(lang, "when.hourlySpan", { from: clockOf(s.from, s.minute, lang), to: clockOf(s.to, s.minute, lang) })
      : t(lang, "when.hourly", { minute: String(s.minute).padStart(2, "0") });
  }
  if (s.kind === "daily") {
    const time = clockOf(s.hour, s.minute, lang);
    if (!s.days) return t(lang, "when.daily", { time });
    if (isWeekdays(s.days)) return t(lang, "when.weekdays", { time });
    // Monday first.
    const days = [...s.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => dayName(d, lang, s.days!.length > 2 ? "short" : "long"));
    return t(lang, "when.days", { days: capital(new Intl.ListFormat(lang, { type: "conjunction", style: s.days.length > 2 ? "narrow" : "long" }).format(days)), time });
  }
  if (s.kind === "monthly") return t(lang, "when.monthly", { day: s.day, time: clockOf(s.hour, s.minute, lang) });
  if (s.kind === "every") return t(lang, s.unit === "m" ? "when.everyM" : s.unit === "h" ? "when.everyH" : "when.everyD", { n: s.n });
  if (s.kind === "once") return t(lang, "when.once", { date: momentWords(s.at, Date.now(), lang, zone) });
  const c = cronWordsOf(s.cron);
  return c ? cronWords(c, lang) : t(lang, "when.cron", { cron: s.cron });
}

/** Any other cron expression, in words: the days, then the times (`Every day, every 5 min from 9:30 PM to 9:55 PM`). */
function cronWords(c: CronShape, lang: Lang): string {
  const list = (xs: string[]) => new Intl.ListFormat(lang, { type: "conjunction", style: "long" }).format(xs);
  const clocks = (xs: [number, number][]) => list(xs.map(([h, m]) => clockOf(h, m, lang)));
  const week = c.week && (isWeekdays(c.week) ? t(lang, "cron.weekdays") : capital(list([...c.week].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => dayName(d, lang)))));
  const dates = c.dates && t(lang, "cron.dates", { days: list(c.dates.map(String)) });
  let days = dates && week ? t(lang, "cron.either", { dates, week: lang === "fr" ? week.charAt(0).toLowerCase() + week.slice(1) : week }) : dates || week || t(lang, "cron.everyDay");
  if (c.months) days = t(lang, "cron.months", { days, months: list(c.months.map(m => new Intl.DateTimeFormat(lang, { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, m - 1, 1))))) });
  const x = c.times, hours = "hours" in x && x.hours ? clocks(x.hours.map(h => [h, 0])) : "";
  const every = "n" in x ? t(lang, x.kind === "everyH" ? (x.n === 1 ? "cron.stepH1" : "cron.stepH") : x.n === 1 ? "cron.stepM1" : "cron.stepM", { n: x.n }) : "";
  const times = x.kind === "at" ? t(lang, "cron.at", { times: clocks(x.at) })
    : x.kind !== "minutes" ? (x.from && x.to ? t(lang, "cron.span", { every, from: clockOf(...x.from, lang), to: clockOf(...x.to, lang) }) : hours ? t(lang, "cron.everyMAt", { every, hours }) : every)
    : t(lang, hours ? "cron.minutesAt" : "cron.minutes", { minutes: list(x.minutes.map(String)), hours });
  return t(lang, "cron.all", { days, times });
}

/** A day (`YYYY-MM-DD`) in words: `Mon, Dec 21`. */
export function dayWords(day: string, lang: Lang, o: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }): string {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return new Intl.DateTimeFormat(lang, { ...o, timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}
/** An instant in words, in the machine's zone: `Today, 2:00 PM`, `Tomorrow, 8:00 AM`, `Mon, Dec 28, 6:00 AM`. */
export function momentWords(at: string, now: number, lang: Lang, zone?: string): string {
  const d = new Date(at);
  if (isNaN(+d)) return at;
  const z = safeZone(zone) ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const day = dayIn(d, z), today = dayIn(now, z);
  const word = day === today ? t(lang, "day.today") : day === dayPlus(today, 1) ? t(lang, "day.tomorrow") : day === dayPlus(today, -1) ? t(lang, "day.yesterday")
    : dayWords(day, lang, { weekday: "short", day: "numeric", month: "short", ...(day.slice(0, 4) !== today.slice(0, 4) ? { year: "numeric" } : {}) });
  return t(lang, "moment", { day: word, time: clockIn(d, lang, z) });
}
/** How long a run took: `41 s`, `4 min`, `1 h 05 min`. */
export function tookWords(ms: number | undefined, lang: Lang): string {
  if (ms === undefined) return "";
  const s = Math.round(ms / 1000);
  if (s < 60) return t(lang, "took.s", { n: Math.max(1, s) });
  const m = Math.round(s / 60);
  if (m < 60) return t(lang, "took.m", { n: m });
  return t(lang, "took.h", { h: Math.floor(m / 60), m: String(m % 60).padStart(2, "0") });
}
