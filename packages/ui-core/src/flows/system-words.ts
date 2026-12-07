// The words of alta.system/1 (RFC 0004 §7): the standard's, never this library's own. A status of either axis and a
// reason the document adds (§2: ObjectMissing, ObjectModified, ObjectExtra, PartDrift, NotObserved) are said with the
// core's `statusWords` and `reasonWords` (core/system/titles.ts) over content/copy/<lang>/system.json, the same words
// the game, Company and the command line show. A condition reason of alta.chart §14 keeps the library's `reason.*`
// strings, the ones every condition mark says (with the formal register's variants). Any other reason (one the
// standard adds after this library, like `Unreadable`) is said with the standard's words too, never left blank.
import en from "../../../../content/copy/en/system.json";
import fr from "../../../../content/copy/fr/system.json";
import { alertWords, reasonKey, reasonWords, statusWords, type Copy } from "../../../../core/system/titles";
import { CONDITION_REASONS } from "../../../../core/charts/conditions";
import { type Alert, type HealthStatus, type Reason, type SyncStatus } from "../../../../core/system/document";

const COPY: Copy = { en, fr };
const pick = (t: Partial<Record<string, string>> | null | undefined, lang: string) => (lang.toLowerCase().startsWith("fr") ? t?.fr ?? t?.en : t?.en) ?? "";

/** The words of a status of one axis ("In sync", "Works"…), in a language. */
export const statusWord = (axis: "sync" | "health", status: SyncStatus | HealthStatus, lang: string): string => pick(statusWords(axis, status, COPY), lang);
const CONDITION = new Set<string>(CONDITION_REASONS);
/**
 * The words of a reason that is not a condition reason (the document's own, §2, and any the standard adds later), in a
 * language: the standard's words; "" when the standard has none yet (never the key). Undefined for a condition reason
 * (the library's own words).
 */
export const systemReasonWords = (reason: Reason, lang: string): string | undefined => {
  if (CONDITION.has(reason)) return undefined;
  const said = pick(reasonWords(reason, COPY), lang);
  return said === reasonKey(reason) ? "" : said;
};
/** The words of the document's alert channel ("No alert channel: …"), in a language. */
export const alertText = (alert: Alert, lang: string): string => pick(alertWords(alert, COPY), lang);
