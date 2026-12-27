// The private hand-over of a secret (docs/ui/DESIGN.md §7, AGENTS.md §2). A secret field registers a reader for its
// own handle (the element); only the client takes it, once, at the moment it builds the body of the one request that
// carries it (a check asked first leaves it in the field). `takeSecret` and `copySecret` are not exported by the package's index: a page, a component or a script cannot read a
// field through this module. The reader clears the field as it hands the value over.

/** Gives the value; the field is cleared as it does, unless `keep` (a check before the agreement, below). */
type Reader = (keep?: boolean) => string;
const readers = new WeakMap<object, Reader>();

/** Called by <alta-secret-field> with itself as the handle. Registering only lets a field give, never read. */
export function bindSecret(handle: object, read: Reader) { readers.set(handle, read); }
/** Called by <alta-secret-field> when it is removed. */
export function unbindSecret(handle: object) { readers.delete(handle); }

/** Whether a handle is a field that can give a secret (it says nothing of the value, not even its length). */
export const isSecretHandle = (h: unknown): h is object => !!h && typeof h === "object" && readers.has(h);

/** Takes the value out of the field and clears it, in the same tick. Internal to @altasystem/ui-core. */
export function takeSecret(handle: object): string | undefined {
  const read = readers.get(handle);
  if (!read) return undefined;
  const v = read();
  return v ? v : undefined;
}

/**
 * The value for a check before the agreement (`checkSecrets`): the field keeps it, since the agreement takes it next.
 * Internal to @altasystem/ui-core, as takeSecret.
 */
export function copySecret(handle: object): string | undefined {
  return readers.get(handle)?.(true) || undefined;
}

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

/**
 * Whether a secret may be sent from `page` to `target`: the same origin, and HTTPS or a loopback address. Anything
 * else (another host, plain HTTP on a network, no page known) is refused before a byte leaves.
 */
export function safeSecretTarget(target: string, page: string | undefined): boolean {
  if (!page) return false;
  let p: URL, t: URL;
  try { p = new URL(page); t = new URL(target, page); } catch { return false; }
  if (t.origin !== p.origin) return false;
  return p.protocol === "https:" || (p.protocol === "http:" && LOOPBACK.has(p.hostname));
}
