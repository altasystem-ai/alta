// Where adding a chart was asked from, so that its end goes back there: the Memory page that offers its chart, System's
// sources, a space's tab. The catalog is no such page: a chart added from it goes where every add ends.

/** An address that adds a chart: `#charts/<chart>/add`, `#spaces/<space>[/projects/<project>]/add[/<chart>]`. */
const ADDS = /^#(?:charts\/[^/?]+\/add|spaces\/[^/?]+(?:\/projects\/[^/?]+)?\/add(?:\/[^/?]+)?)\/?(?:\?|$)/;
/** Pages an add never goes back to: no page, the setup, the catalog, a session. */
const NOT_BACK = /^(?:#?$|#setup|#charts\/?(?:\?|$)|#sessions)/;

let from: string | undefined;
const hashOf = (url: string) => { const i = url.indexOf("#"); return i < 0 ? "" : url.slice(i); };

/** The page of the very chart being added: opened before it is there, it only leads to its add. */
const own = (page: string, add: string) => page.startsWith("#charts/") && add.startsWith(`${page.replace(/\/?(\?.*)?$/, "")}/add`);

/** The address changed: entering an add, what was shown is kept until another page is open. */
export function noteAddress(was: string, now: string): void {
  const a = hashOf(was), b = hashOf(now);
  if (!ADDS.test(b)) from = undefined;
  else if (!ADDS.test(a)) from = NOT_BACK.test(a) || own(a, b) ? undefined : a;
}
/** The page the add now open was asked from, or undefined. */
export const addedFrom = (): string | undefined => from;
