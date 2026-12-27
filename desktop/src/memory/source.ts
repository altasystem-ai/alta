// Where the page Memory reads from: the owner's server (GET /api/memory…, with the token this tab keeps), or, without
// a server (the page opened alone), the UI library's demo: the example space's invented memory.
import { memorySource, type MemorySource } from "@altasystem/ui-core";
import { memoryDemo } from "@altasystem/ui-core/testing";
import type { Lang } from "../i18n/strings";
import { takeToken, type Session } from "../journey/session";

const sources = new WeakMap<Session, Partial<Record<Lang, MemorySource>>>();

export function memorySourceOf(session: Session, lang: Lang): MemorySource {
  const kept = sources.get(session) ?? {};
  sources.set(session, kept);
  // The server's memory has the language of its owner; the demo has one in each.
  return (kept[session.demo ? lang : "en"] ??= session.demo ? memoryDemo(lang) : memorySource({ token: () => takeToken() }));
}

/** How often the page reads the memory again. */
export const MEMORY_POLL_MS = 30_000;
