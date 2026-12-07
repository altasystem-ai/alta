// The words of alta.system/1 (RFC 0004 §7): the standard's, never this library's own. A status of either axis and a
// reason the document adds (§2: ObjectMissing, ObjectModified, ObjectExtra, PartDrift, NotObserved) are said with the
// core's `statusWords` and `reasonWords` (core/system/titles.ts) over content/copy/<lang>/system.json, the same words
// the game, Company and the command line show. A condition reason of alta.chart §14 keeps the library's `reason.*`
// strings, the ones every condition mark says (with the formal register's variants).
import en from "../../../../content/copy/en/system.json";
import fr from "../../../../content/copy/fr/system.json";
import { reasonWords, statusWords, type Copy } from "../../../../core/system/titles";
import { SYNC_REASONS, type HealthStatus, type Reason, type SyncStatus } from "../../../../core/system/document";

const COPY: Copy = { en, fr };
const pick = (t: Partial<Record<string, string>> | null | undefined, lang: string) => (lang.toLowerCase().startsWith("fr") ? t?.fr ?? t?.en : t?.en) ?? "";

/** The words of a status of one axis ("In sync", "Works"…), in a language. */
export const statusWord = (axis: "sync" | "health", status: SyncStatus | HealthStatus, lang: string): string => pick(statusWords(axis, status, COPY), lang);
const SYNC = new Set<string>(SYNC_REASONS);
/** The words of a reason the document adds (§2), in a language; undefined for a condition reason (the library's). */
export const syncReasonWords = (reason: Reason, lang: string): string | undefined => (SYNC.has(reason) ? pick(reasonWords(reason, COPY), lang) : undefined);
