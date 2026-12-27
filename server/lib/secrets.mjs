// Secrets typed in the game page (AGENTS.md §2; docs/standards/runs-routes-checks.md, "Secrets"): the agreement's
// `secrets` field of POST /api/runs/run, checked and turned into one-time Buffers for the run.
//
//   - Only for an executor whose `secret.via` has "page", and only for its arguments of kind `secret`. A plan made from
//     a quest step names them by the step's input id (resolveArgs' `secretParams`); a plan made from an executor and
//     its arguments names them by the argument. Anything else is refused (400 `bad secrets`), before the plan is spent.
//   - At most 8 values, each a non-empty text of at most 4096 bytes.
//   - A refusal names the field, never its value. The text of a value is dropped from the request body as soon as its
//     Buffer exists.
//   - The run reads each one once (`ctx.secret(name)`: a copy, which the executor zeroes after use). Every line of the
//     run's log, its result and its error pass through `scrub` (the value, and the value without surrounding spaces,
//     become •••), without ever making a text of the value. `zero()` fills every Buffer with zeros when the run ends.
//
// Not an executor: the engine only loads the files its table names.

export const MAX_SECRETS = 8;
export const MAX_SECRET_BYTES = 4096;
const MASK = Buffer.from("•••", "utf8");
const NAME = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,63}$/;

const fail = (problems, error = "bad secrets") => Object.assign(new Error(error), { status: 400, body: { error, problems } });
const plain = v => v !== null && typeof v === "object" && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;
/** A field's name as it may appear in a refusal (a name sent by the page is echoed only when it is a plain id). */
const shownName = k => (NAME.test(k) ? k : "a field");
const isSpace = b => b === 0x20 || b === 0x09 || b === 0x0a || b === 0x0d;

/** The arguments of an executor that take a secret typed in the page ([] when it offers no page way). */
export function pageSecretArgs(info) {
  if (!info?.secret?.via?.includes("page")) return [];
  return Object.entries(info.args ?? {}).filter(([, s]) => s && typeof s === "object" && !Array.isArray(s) && s.kind === "secret").map(([k]) => k);
}

/** The value without spaces around it, as a view of the same Buffer. */
export function trimmed(buf) {
  let s = 0, e = buf.length;
  while (s < e && isSpace(buf[s])) s++;
  while (e > s && isSpace(buf[e - 1])) e--;
  return buf.subarray(s, e);
}

/** A text with every occurrence of the given Buffers replaced by •••, built from bytes (the value never becomes text). */
function redact(text, needles) {
  let b = null;
  for (const n of needles) {
    if (n.length < 4) continue;
    b ??= Buffer.from(String(text), "utf8");
    // Goes on after the mask just written: a value made of bullets is found again in its own mask, without end.
    for (let i = 0; (i = b.indexOf(n, i)) !== -1; i += MASK.length) b = Buffer.concat([b.subarray(0, i), MASK, b.subarray(i + n.length)]);
  }
  if (!b) return text;
  const out = b.toString("utf8");
  return out === text ? text : out;
}

/**
 * The run's secrets, held in memory: `get(name)` once per argument, `scrub(value)` for anything about to be kept or
 * shown, `zero()` at the end. An empty holder when the agreement carried none.
 */
export class SecretHolder {
  #bufs = new Map();
  #taken = new Set();
  #copies = [];
  constructor(entries = []) { for (const [k, b] of entries) this.#bufs.set(k, b); }
  get size() { return this.#bufs.size; }
  /**
   * A secret typed while the run goes (a sign-in code, engine `input`): held with the others, so the run's log,
   * result and live view are scrubbed of it, and zeroed with them. A second one of the same name is kept too (a
   * code typed again after a refusal): every value stays scrubbed.
   */
  add(name, buf) {
    let k = String(name), i = 1;
    while (this.#bufs.has(k)) k = `${name}#${++i}`;
    this.#bufs.set(k, buf);
  }
  names() { return [...this.#bufs.keys()]; }
  /** The secret of the argument `name`, once: a Buffer the caller zeroes after use; null otherwise. */
  get(name) {
    const b = this.#bufs.get(String(name));
    if (!b || this.#taken.has(String(name))) return null;
    this.#taken.add(String(name));
    const c = Buffer.from(b);
    this.#copies.push(c);
    return c;
  }
  #needles() { return [...this.#bufs.values()].flatMap(b => { const t = trimmed(b); return t.length === b.length ? [b] : [b, t]; }); }
  /** A text, an array or an object with every occurrence of a secret replaced by •••. */
  scrub(v) {
    if (!this.#bufs.size) return v;
    const n = this.#needles();
    const deep = x => typeof x === "string" ? redact(x, n)
      : Array.isArray(x) ? x.map(deep)
      : plain(x) ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, deep(y)]))
      : x;
    return deep(v);
  }
  /** Fills every Buffer with zeros, the ones handed to the run included, and forgets them. */
  zero() {
    for (const b of this.#bufs.values()) b.fill(0);
    for (const c of this.#copies) c.fill(0);
    this.#bufs.clear(); this.#copies = []; this.#taken.clear();
  }
}

/**
 * Checks the agreement's `secrets` for the executor `info` and turns them into a holder. `inputs`: for a plan made
 * from a quest step, the argument each secret input feeds (argument → input id); null for a plan made from arguments.
 * Throws 400 `bad secrets` (in words, naming fields only). The texts are dropped from `raw` once read.
 */
export function takeSecrets(info, raw, inputs = null) {
  if (raw === undefined || raw === null) return new SecretHolder();
  if (!plain(raw)) throw fail(["secrets must be an object of texts"]);
  const keys = Object.keys(raw);
  const drop = () => { for (const k of keys) raw[k] = null; };
  if (!keys.length) return new SecretHolder();
  const args = pageSecretArgs(info);
  if (!args.length) { drop(); throw fail(["this action takes no secret typed in the page"]); }
  if (keys.length > MAX_SECRETS) { drop(); throw fail([`at most ${MAX_SECRETS} secrets`]); }
  // Which argument each name of the agreement feeds.
  const byName = inputs ? Object.fromEntries(Object.entries(inputs).filter(([a]) => args.includes(a)).map(([a, id]) => [id, a])) : Object.fromEntries(args.map(a => [a, a]));
  const problems = [], to = new Map();
  for (const k of keys) {
    const v = raw[k], a = Object.hasOwn(byName, k) ? byName[k] : null;
    if (!a) { problems.push(`${shownName(k)}: this action takes no such secret`); continue; }
    if (typeof v !== "string") { problems.push(`${shownName(k)}: a secret is a text`); continue; }
    const n = Buffer.byteLength(v, "utf8");
    if (!n) { problems.push(`${shownName(k)}: empty`); continue; }
    if (n > MAX_SECRET_BYTES) { problems.push(`${shownName(k)}: longer than ${MAX_SECRET_BYTES} bytes`); continue; }
    if (to.has(a)) { problems.push(`${shownName(k)}: given twice`); continue; }
    to.set(a, k);
  }
  if (problems.length) { drop(); throw fail(problems); }
  const entries = [...to].map(([a, k]) => [a, Buffer.from(raw[k], "utf8")]);
  drop();
  return new SecretHolder(entries);
}
