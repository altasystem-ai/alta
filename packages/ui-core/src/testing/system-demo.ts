// The System view's demo source: the standard's example document (examples/system/system.json, alta.system/1: a
// morning brief whose chat channel lost its sign-in, and an agent made by hand outside any chart) and a catalog with
// two charts only available. It answers exactly as GET /api/system and GET /api/charts would. Nothing talks to a
// server.
//
// By default it answers as a server does until the runtimes observe their objects (RFC 0004 lot 4): the agents,
// skills and automations are `sync: "unknown"` and `health: "unknown"` (NotObserved), as nothing has read them yet; `{ observed: true }`
// answers the example as it is. `{ fail: true }` answers an error, `{ empty: true }` a bare machine.
import example from "../../../../examples/system/system.json";
import { withAxes, type SystemDocument, type SystemObject } from "../../../../core/system/document";
import type { CatalogChart, SystemSource } from "../flows/system";

const L = (en: string, fr: string) => ({ en, fr });

export const DEMO_CATALOG: CatalogChart[] = [
  { id: "morning-brief", version: "0.4.0", kind: "module", origin: "alta", installed: "0.4.0", title: L("Morning brief", "Point du matin"),
    summary: L("A brief every morning on the chat channel.", "Un point chaque matin sur le canal de discussion."),
    agents: [{ id: "brief", name: "Brief", summary: L("Writes the morning brief and sends it on the channel", "Écrit le point du matin et l'envoie sur le canal") }] },
  { id: "google", version: "0.1.0", kind: "module", origin: "alta", title: L("Google mail and calendar", "Mail et agenda Google"),
    summary: L("Mail and calendar, read by the agents. Needs a Google account.", "Les mails et l'agenda, lus par les agents. Demande un compte Google."),
    agents: [{ id: "mail-reader", name: L("Mail reader", "Lecteur de mails"), summary: L("Sorts the mail and says what needs an answer", "Trie les mails et dit ce qui attend une réponse") }] },
  { id: "local-voice", version: "0.1.0", kind: "module", origin: "alta", title: L("Local voice", "Voix locale"),
    summary: L("The assistant answers out loud, on this Mac only.", "L'assistant répond à voix haute, sur ce Mac seulement.") },
];

/** The standard's example, as it is: what a server answers once the runtimes observe their objects. */
export const DEMO_SYSTEM_OBSERVED = example as SystemDocument;

const UNOBSERVED = new Set(["agent", "skill", "automation"]);

/**
 * A document as a server answers it before the runtimes observe: nothing has read the agents, skills and automations,
 * so their sync and health are `unknown` (NotObserved). The parts and proofs the guard reads stay as they are.
 */
export function beforeObserve(doc: SystemDocument): SystemDocument {
  const object = (o: SystemObject): SystemObject => {
    if (!UNOBSERVED.has(o.kind)) return o;
    const { wanted, seen, reason, message, ...rest } = o;
    // Nothing read it: health is not known either, unless a proof of the guard said it does not work.
    const read = o.health !== "healthy";
    return {
      ...rest, sync: "unknown", health: read ? o.health : "unknown",
      // An automation's wanted "on" | "off" is the chart's: it stays; what is seen is not known.
      ...(o.kind === "automation" && wanted !== undefined ? { wanted } : {}),
      ...(read ? { ...(reason ? { reason } : {}), ...(message ? { message } : {}) } : { reason: "NotObserved" as const }),
    };
  };
  return { ...doc, releases: doc.releases.map(r => withAxes({ ...r, objects: r.objects.map(object) })) };
}

/** The demo's document: before the runtimes observe (today's servers). */
export const DEMO_SYSTEM: SystemDocument = beforeObserve(DEMO_SYSTEM_OBSERVED);

/** The demo's source. `delay` (ms) makes the loading state visible. */
export function systemDemo(o: { fail?: boolean; empty?: boolean; observed?: boolean; delay?: number } = {}): SystemSource {
  const wait = <T>(x: () => T) => new Promise<T>((ok, ko) => setTimeout(() => { try { ok(x()); } catch (e) { ko(e); } }, o.delay ?? 0));
  const boom = () => { throw Object.assign(new Error("network"), { code: "network", status: 0 }); };
  const doc = o.observed ? DEMO_SYSTEM_OBSERVED : DEMO_SYSTEM;
  return {
    system: () => wait(() => (o.fail ? boom() : o.empty ? { ...doc, releases: [], todo: [], outside: [] } : structuredClone(doc))),
    charts: () => wait(() => (o.fail ? boom() : structuredClone(o.empty ? DEMO_CATALOG.filter(c => !c.installed) : DEMO_CATALOG))),
  };
}
