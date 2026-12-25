// The MCP core of Alta OS, shared by both profiles (PLAN-V4 §5.3): the author profile (lot K2, tools/mcp/author/)
// and the world profile (lots K3 to K5, tools/mcp/world/). Plain JavaScript, no dependency, no network: a JSON-RPC 2.0
// server over stdio (one message per line), "dual-era" in the words of the specification:
//
//   - modern clients (protocol 2026-07-28): stateless, every request carries `_meta` with its protocol version and
//     client capabilities; `server/discover` answers the versions, capabilities and identity;
//   - legacy clients (2025-11-25 and earlier): the `initialize` handshake, then the same methods.
//
// What a profile gives: a name, a version, instructions, tools (name, description, inputSchema, handler) and,
// optionally, resources (uri, name, mimeType, read). The world profile's views (MCP Apps, `ui://alta/<view>`,
// `text/html;profile=mcp-app`) are resources with a `_meta.ui` on the tool that returns them: the core already lists and
// reads resources and passes `_meta` through, so K3 plugs in without changing it.
//
// Guarantees of the core, whatever the profile: every argument is checked against the tool's inputSchema (unknown
// arguments refused, so no tool can be handed a command it does not declare); tool calls run one at a time; every
// string that leaves the process is cleaned of secrets (`redactor`); nothing but MCP messages is written to stdout.

export const MODERN_VERSIONS = ["2026-07-28"];
export const LEGACY_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
export const SUPPORTED_VERSIONS = [...MODERN_VERSIONS, ...LEGACY_VERSIONS];

const META_VERSION = "io.modelcontextprotocol/protocolVersion";
const META_CAPS = "io.modelcontextprotocol/clientCapabilities";
const META_SERVER = "io.modelcontextprotocol/serverInfo";
/**
 * The results a modern client may keep (CacheableResult, required since 2026-07-28): each carries `ttlMs` and
 * `cacheScope`. A list here is the owner's own (it sits behind a token and names what one machine holds), so no
 * shared intermediary may keep it, and it is never held as fresh: a client asks again.
 */
const CACHEABLE = new Set(["server/discover", "tools/list", "prompts/list", "resources/list", "resources/read", "resources/templates/list"]);
const CACHE = { ttlMs: 0, cacheScope: "private" };

export const ERR = {
  parse: -32700, invalidRequest: -32600, methodNotFound: -32601, invalidParams: -32602, internal: -32603,
  unsupportedVersion: -32022,
};
/** Largest message read from stdin (a bigger line is refused, not buffered forever). */
export const MAX_LINE = 4 * 1024 * 1024;

// ---------------------------------------------------------------- secrets

/** Names of environment variables whose value is a secret. */
export const SECRET_NAME = /(KEY|TOKEN|SECRET|PASS(WORD|WD)?|CREDENTIAL|AUTH|COOKIE|SESSION|PRIVATE|SIGNATURE)/i;
/** Shapes of well-known secrets, wherever they appear (a file's text, a message). */
export const SECRET_SHAPES = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(-----END [A-Z ]*PRIVATE KEY-----|$)/g,
  /\bsk-[A-Za-z0-9_-]{16,}/g,           // Anthropic, OpenAI
  /\bgh[pousr]_[A-Za-z0-9]{20,}/g,       // GitHub
  /\bgithub_pat_[A-Za-z0-9_]{20,}/g,
  /\bAKIA[0-9A-Z]{16}\b/g,               // AWS
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/g,     // Slack
  /\bAIza[0-9A-Za-z_-]{30,}/g,           // Google
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, // JWT
];
export const REDACTED = "[redacted]";

/**
 * A function that replaces secrets in a string: the values of the secret-named variables of `env` (8 characters or
 * more), and the well-known secret shapes.
 */
export function redactor(env = process.env) {
  const values = Object.entries(env)
    .filter(([k, v]) => SECRET_NAME.test(k) && typeof v === "string" && v.length >= 8)
    .map(([, v]) => v)
    .sort((a, b) => b.length - a.length);
  return (s) => {
    if (typeof s !== "string" || !s) return s;
    let out = s;
    for (const v of values) if (out.includes(v)) out = out.split(v).join(REDACTED);
    for (const re of SECRET_SHAPES) out = out.replace(re, REDACTED);
    return out;
  };
}

/** Applies `clean` to every string (and key) of a JSON value. */
export function deepClean(value, clean) {
  if (typeof value === "string") return clean(value);
  if (Array.isArray(value)) return value.map(v => deepClean(v, clean));
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[clean(k)] = deepClean(v, clean);
    return out;
  }
  return value;
}

// ---------------------------------------------------------------- arguments

/**
 * Checks a value against the subset of JSON Schema the tools use: type (object, string, boolean, integer, number,
 * array), properties, required, additionalProperties (false), enum, pattern, minLength, maxLength, minimum, maximum,
 * items. Returns readable problems ("" for none).
 */
export function checkArgs(schema, value, at = "arguments") {
  const p = [];
  const type = schema?.type;
  const is = {
    object: v => v !== null && typeof v === "object" && !Array.isArray(v),
    array: Array.isArray, string: v => typeof v === "string", boolean: v => typeof v === "boolean",
    integer: Number.isInteger, number: v => typeof v === "number" && Number.isFinite(v),
  };
  if (type && is[type] && !is[type](value)) return [`${at} must be ${type === "object" ? "an object" : `a ${type}`}`];
  if (schema?.enum && !schema.enum.includes(value)) p.push(`${at} must be one of ${schema.enum.join(", ")}`);
  if (typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) p.push(`${at} is too short (at least ${schema.minLength})`);
    if (schema.maxLength !== undefined && value.length > schema.maxLength) p.push(`${at} is too long (at most ${schema.maxLength})`);
    if (schema.pattern && !new RegExp(schema.pattern, "u").test(value)) p.push(`${at} must match ${schema.pattern}`);
  }
  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) p.push(`${at} must be at least ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) p.push(`${at} must be at most ${schema.maximum}`);
  }
  if (Array.isArray(value) && schema.items) value.forEach((v, i) => p.push(...checkArgs(schema.items, v, `${at}[${i}]`)));
  if (is.object(value)) {
    const props = schema.properties ?? {};
    for (const k of schema.required ?? []) if (!(k in value)) p.push(`${at}.${k} is required`);
    for (const [k, v] of Object.entries(value)) {
      if (props[k]) p.push(...checkArgs(props[k], v, `${at}.${k}`));
      else if (schema.additionalProperties === false) p.push(`${at}.${k} is not an argument of this tool (known: ${Object.keys(props).join(", ") || "none"})`);
    }
  }
  return p;
}

// ---------------------------------------------------------------- the server

/** A tool's error the model can act on (returned as a result with isError, not as a protocol error). Any error with
 * `toolError: true` counts too (profiles written in TypeScript need not import this file). */
export class ToolError extends Error {
  constructor(message, data) { super(message); this.data = data; this.toolError = true; }
}

class RpcError extends Error {
  constructor(code, message, data) { super(message); this.code = code; this.data = data; }
}

/**
 * Creates a server for one profile.
 * @param {{ name: string, version: string, title?: string, instructions?: string,
 *   tools: { name: string, title?: string, description: string, inputSchema: object, outputSchema?: object,
 *            annotations?: object, _meta?: object, handler: (args: any) => any }[],
 *   resources?: { uri: string, name: string, title?: string, description?: string, mimeType: string,
 *                 _meta?: object, read: () => string | Promise<string> }[],
 *   env?: Record<string, string | undefined>, log?: (line: string) => void, stateless?: boolean }} profile
 *   `stateless`: a legacy request is answered without an `initialize` before it. For HTTP without a session: the process
 *   behind the address changes under a client that is connected, and nothing would tell it to shake hands again.
 */
export function createServer(profile) {
  const info = { name: profile.name, version: profile.version, ...(profile.title ? { title: profile.title } : {}) };
  const tools = new Map();
  for (const t of profile.tools) {
    if (!/^[A-Za-z0-9_.-]{1,64}$/.test(t.name)) throw new Error(`bad tool name ${t.name}`);
    if (tools.has(t.name)) throw new Error(`duplicate tool ${t.name}`);
    tools.set(t.name, t);
  }
  const resources = new Map((profile.resources ?? []).map(r => [r.uri, r]));
  const clean = redactor(profile.env ?? process.env);
  const log = profile.log ?? (() => {});
  const capabilities = { tools: { listChanged: false }, ...(resources.size ? { resources: { listChanged: false } } : {}) };
  /** Legacy (initialize) state, scoped to this process: whether a client may send its requests. */
  let legacy = profile.stateless === true;
  /** Tool calls run one after the other. */
  /** @type {Promise<unknown>} */
  let queue = Promise.resolve();

  const toolList = () => [...tools.values()].map(({ handler, ...t }) => t);
  const resourceList = () => [...resources.values()].map(({ read, ...r }) => r);

  async function callTool(params) {
    const t = tools.get(params?.name);
    if (!t) throw new RpcError(ERR.invalidParams, `Unknown tool: ${params?.name}`);
    const args = params.arguments ?? {};
    const problems = checkArgs(t.inputSchema, args);
    if (problems.length) return toolResult({ error: "bad arguments", problems }, `bad arguments: ${problems.join("; ")}`, true);
    const run = async () => {
      try {
        const r = await t.handler(args);
        log(`${t.name} ok`);
        return toolResult(r.structured, r.text, !!r.isError);
      } catch (e) {
        log(`${t.name} refused`);
        if (e instanceof ToolError || e?.toolError === true) return toolResult({ error: e.message, ...(e.data ? { details: e.data } : {}) }, e.message, true);
        return toolResult({ error: "internal error" }, `internal error: ${e?.message ?? e}`, true);
      }
    };
    const p = queue.then(run, run);
    queue = p.catch(() => {});
    return p;
  }

  function toolResult(structured, text, isError) {
    return {
      content: [{ type: "text", text: text ?? JSON.stringify(structured, null, 2) }],
      ...(structured !== undefined ? { structuredContent: structured } : {}),
      isError: !!isError,
    };
  }

  async function dispatch(method, params) {
    switch (method) {
      case "ping": return {};
      case "server/discover": return { supportedVersions: SUPPORTED_VERSIONS, capabilities, instructions: profile.instructions };
      case "tools/list": return { tools: toolList() };
      case "tools/call": return callTool(params);
      case "resources/list": if (resources.size) return { resources: resourceList() }; break;
      case "resources/templates/list": if (resources.size) return { resourceTemplates: [] }; break;
      case "resources/read": {
        if (!resources.size) break;
        const r = resources.get(params?.uri);
        if (!r) throw new RpcError(ERR.invalidParams, `Resource not found: ${params?.uri}`, { uri: params?.uri });
        return { contents: [{ uri: r.uri, mimeType: r.mimeType, text: await r.read(), ...(r._meta ? { _meta: r._meta } : {}) }] };
      }
    }
    throw new RpcError(ERR.methodNotFound, `Method not found: ${method}`);
  }

  /** Handles one parsed message; returns the response to send, or undefined for a notification. */
  async function handle(msg) {
    if (Array.isArray(msg)) return { jsonrpc: "2.0", id: null, error: { code: ERR.invalidRequest, message: "Batches are not supported" } };
    if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
      if (msg && typeof msg === "object" && ("result" in msg || "error" in msg)) return undefined; // a response: this server sends no request
      return { jsonrpc: "2.0", id: msg?.id ?? null, error: { code: ERR.invalidRequest, message: "Invalid request" } };
    }
    const isNotification = !("id" in msg);
    if (isNotification) return undefined; // initialized, cancelled, …: nothing to answer
    const id = msg.id;
    if (id === null || (typeof id !== "string" && typeof id !== "number")) return { jsonrpc: "2.0", id: null, error: { code: ERR.invalidRequest, message: "The id must be a string or a number" } };
    const params = msg.params ?? {};
    const meta = params && typeof params === "object" ? params._meta : undefined;
    const modernVersion = meta && typeof meta === "object" ? meta[META_VERSION] : undefined;
    try {
      /** @type {Record<string, any>} */
      let result;
      if (msg.method === "initialize") {
        const asked = params?.protocolVersion;
        const version = LEGACY_VERSIONS.includes(asked) ? asked : LEGACY_VERSIONS[0];
        legacy = true;
        result = { protocolVersion: version, capabilities, serverInfo: info, ...(profile.instructions ? { instructions: profile.instructions } : {}) };
      } else if (modernVersion !== undefined) {
        if (!MODERN_VERSIONS.includes(modernVersion)) {
          throw new RpcError(ERR.unsupportedVersion, "Unsupported protocol version", { supported: SUPPORTED_VERSIONS, requested: modernVersion });
        }
        if (!meta[META_CAPS] || typeof meta[META_CAPS] !== "object") throw new RpcError(ERR.invalidParams, `_meta.${META_CAPS} is required`);
        result = { resultType: "complete", ...(CACHEABLE.has(msg.method) ? CACHE : {}), ...(await dispatch(msg.method, params)) };
        result._meta = { ...(result._meta ?? {}), [META_SERVER]: info };
      } else if (legacy || msg.method === "ping") {
        result = await dispatch(msg.method, params);
      } else {
        throw new RpcError(ERR.invalidParams, `Missing _meta.${META_VERSION}: send server/discover (protocol ${MODERN_VERSIONS.join(", ")}) or initialize (${LEGACY_VERSIONS.join(", ")}) first`, { supported: SUPPORTED_VERSIONS });
      }
      return deepClean({ jsonrpc: "2.0", id, result }, clean);
    } catch (e) {
      const err = e instanceof RpcError ? e : new RpcError(ERR.internal, `Internal error: ${e?.message ?? e}`);
      return deepClean({ jsonrpc: "2.0", id, error: { code: err.code, message: err.message, ...(err.data !== undefined ? { data: err.data } : {}) } }, clean);
    }
  }

  /** Handles one line of the stdio transport; returns the line to write, or undefined. */
  async function handleLine(line) {
    if (!line.trim()) return undefined;
    let msg;
    try { msg = JSON.parse(line); }
    catch { return JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: ERR.parse, message: "Parse error" } }); }
    const r = await handle(msg);
    return r === undefined ? undefined : JSON.stringify(r);
  }

  return { info, capabilities, tools: toolList, resources: resourceList, handle, handleLine };
}

/**
 * Serves a server over stdio: reads newline-delimited JSON-RPC from `input`, writes responses (one per line, no
 * embedded newline: JSON.stringify escapes them) to `output`. Ends when `input` ends.
 */
export function serveStdio(server, { input = process.stdin, output = process.stdout } = {}) {
  return new Promise(resolve => {
    let buf = "";
    let tooLong = false;
    const pending = new Set();
    const write = line => { if (line !== undefined) output.write(line + "\n"); };
    const take = line => {
      const p = server.handleLine(line).then(write, () => {});
      pending.add(p);
      p.finally(() => pending.delete(p));
    };
    input.setEncoding?.("utf8");
    input.on("data", chunk => {
      buf += chunk;
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i);
        buf = buf.slice(i + 1);
        if (tooLong) { tooLong = false; continue; }
        take(line.replace(/\r$/, ""));
      }
      if (buf.length > MAX_LINE) {
        buf = "";
        tooLong = true;
        write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: ERR.invalidRequest, message: `Message longer than ${MAX_LINE} bytes` } }));
      }
    });
    input.on("end", async () => {
      if (buf.trim() && !tooLong) take(buf);
      await Promise.all([...pending]);
      resolve();
    });
  });
}
