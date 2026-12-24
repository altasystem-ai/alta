// What the setup still installs in the background once the app is open, and its words: the menu, System's overview and
// the page that opens the app say the same.
import { tr, type Lang } from "../i18n/strings";

/** What is left to install in the background once the app opens (the element's `rest`). */
export type Rest = { now?: string; doing?: string; percent?: number; minutes?: number; waits: boolean; stopped?: string };
/** How far it is, in words: what is downloaded, its percentage, the minutes left; or why it stopped. */
export function restWords(lang: Lang, r: Rest): string {
  if (r.stopped || r.waits) return [r.now, r.stopped ? tr(lang, "ready.restStopped", { why: r.stopped }) : tr(lang, "ready.restWaits")].filter(Boolean).join(" · ");
  return [r.doing ?? r.now, r.percent ? tr(lang, "ready.restPercent", { n: String(r.percent) }) : "", r.minutes ? tr(lang, r.minutes > 1 ? "ready.restLeft" : "ready.restLeftOne", { n: String(r.minutes) }) : ""].filter(Boolean).join(" · ");
}
