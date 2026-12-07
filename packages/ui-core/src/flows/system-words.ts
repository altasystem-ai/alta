// The words of alta.system/1 (RFC 0004 §7): the standard's, never this library's own. A status of either axis and a
// reason the document adds (§2: ObjectMissing, ObjectModified, ObjectExtra, PartDrift, NotObserved) are said with the
// core's `statusWords` and `reasonWords` (core/system/titles.ts) over content/copy/<lang>/system.json, the same words
// the game, Company and the command line show, a condition reason of alta.chart §14 included (conditions.json, the same
// words every condition mark says). A reason the standard adds after this library (`Unreadable`) says the standard's
// words as soon as it has them, never a key.
import en from "../../../../content/copy/en/system.json";
import fr from "../../../../content/copy/fr/system.json";
import enConditions from "../../../../content/copy/en/conditions.json";
import frConditions from "../../../../content/copy/fr/conditions.json";
import { alertWords, reasonKey, reasonWords, statusWords, type Copy } from "../../../../core/system/titles";
import { type Alert, type HealthStatus, type Reason, type SyncStatus } from "../../../../core/system/document";

const COPY: Copy = { en: { ...en, ...enConditions }, fr: { ...fr, ...frConditions } };
const pick = (t: Partial<Record<string, string>> | null | undefined, lang: string) => (lang.toLowerCase().startsWith("fr") ? t?.fr ?? t?.en : t?.en) ?? "";

/** The words of a status of one axis ("In sync", "Works"…), in a language. */
export const statusWord = (axis: "sync" | "health", status: SyncStatus | HealthStatus, lang: string): string => pick(statusWords(axis, status, COPY), lang);
/** The words of any reason of the document, in a language: the standard's; "" when the standard has none yet (never the key). */
export const systemReasonWords = (reason: Reason, lang: string): string => {
  const said = pick(reasonWords(reason, COPY), lang);
  return said === reasonKey(reason) ? "" : said;
};
/** The words of the document's alert channel ("No alert channel: …"), in a language. */
export const alertText = (alert: Alert, lang: string): string => pick(alertWords(alert, COPY), lang);
