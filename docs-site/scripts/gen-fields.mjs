#!/usr/bin/env node
// The field tables of the standard pages (DOCS-V2 §6.1): for each JSON Schema of the SDK, every object (a definition,
// or the document itself) with its fields, their type, whether they are required, their description, default and
// values; written to docs-site/.generated/fields/<schema>.json and drawn by <FieldTable schema object />.
// Anchors are `<object>-<field>` (dots and ids as dashes) and never change: links to a field point there.
import { fileURLToPath } from "node:url";
import { writeOrCheck } from "./lib.mjs";
import { loadSdk } from "./load.mjs";

const TEXT_DEFS = new Set(["text", "textRequired"]);
export const fieldAnchor = (object, name) => `${object}-${name}`.replace(/\.\*\./g, ".").replace(/[^a-zA-Z0-9]+/g, "-").replace(/-+$/, "").toLowerCase();
const shown = name => name.replace(/\*/g, "<id>");
const refName = n => String(n.$ref).replace("#/$defs/", "");

/** A short type, as an author reads it: string, number, text, step[], one of…, or a definition's name (linked). */
function typeOf(n, defs) {
  if (!n || typeof n !== "object") return { type: "any" };
  if (n.$ref) {
    const name = refName(n);
    if (TEXT_DEFS.has(name)) return { type: "text" };
    const d = defs[name];
    // A definition with fields is linked; a small one (os, dur, fill) is shown as what it is.
    if (d && !hasFields(d)) return { ...typeOf(d, defs), ...(d.enum ? { values: d.enum } : {}) };
    return { type: name, ref: name };
  }
  if (n.allOf && n.allOf.length === 1 && !n.type && !n.properties) return typeOf(n.allOf[0], defs);
  if (Array.isArray(n.anyOf)) {
    const parts = n.anyOf.filter(x => x.type !== "null");
    const nullable = parts.length < n.anyOf.length;
    const perOs = parts.length === 2 && parts[1].type === "object" && parts[1].properties && Object.keys(parts[1].properties).every(k => ["macos", "linux", "windows"].includes(k));
    if (perOs) { const t = typeOf(parts[0], defs); return { ...t, perOs: true, nullable }; }
    if (parts.length === 1) return { ...typeOf(parts[0], defs), nullable };
    const ts = parts.map(p => typeOf(p, defs));
    return { type: [...new Set(ts.map(t => t.type))].join(" | "), nullable, ...(ts.some(t => t.ref) ? { ref: ts.find(t => t.ref).ref } : {}) };
  }
  if (n.const !== undefined) return { type: JSON.stringify(n.const) };
  if (Array.isArray(n.enum)) return { type: "enum", values: n.enum };
  const t = Array.isArray(n.type) ? n.type.filter(x => x !== "null") : [n.type];
  if (t[0] === "array") { const i = typeOf(n.items, defs); return { type: `${i.type}[]`, ...(i.ref ? { ref: i.ref } : {}), ...(i.values ? { values: i.values } : {}) }; }
  if (t[0] === "object" && n.additionalProperties && typeof n.additionalProperties === "object") {
    const v = typeOf(n.additionalProperties, defs);
    return { type: `map of ${v.type}`, ...(v.ref ? { ref: v.ref } : {}) };
  }
  return { type: t.filter(Boolean).join(" | ") || "object", nullable: Array.isArray(n.type) && n.type.includes("null") };
}
const hasFields = d => !!(d.properties || d.anyOf?.some(x => x.properties) || d.allOf?.some(x => x.properties));

/** Bounds of a value, in words: "1 to 30", "at most 200 characters", "matches ^…$". */
function bounds(n) {
  const b = [];
  const lo = n.minimum ?? n.exclusiveMinimum, hi = n.maximum;
  if (lo !== undefined && hi !== undefined) b.push(`${n.exclusiveMinimum !== undefined ? "more than " : ""}${lo} to ${hi}`);
  else if (lo !== undefined) b.push(`${n.exclusiveMinimum !== undefined ? "more than" : "at least"} ${lo}`);
  else if (hi !== undefined) b.push(`at most ${hi}`);
  if (n.minItems !== undefined && n.maxItems !== undefined) b.push(`${n.minItems} to ${n.maxItems} items`);
  else if (n.minItems) b.push(`at least ${n.minItems} items`);
  else if (n.maxItems) b.push(`at most ${n.maxItems} items`);
  if (n.maxLength !== undefined) b.push(`at most ${n.maxLength} characters`);
  if (n.pattern) b.push(`matches \`${n.pattern}\``);
  return b.join(", ");
}

/** The condition of a field declared under `if`: "when type is signin". */
function condition(c) {
  const p = c?.properties ?? {};
  const [k, v] = Object.entries(p)[0] ?? [];
  if (!k) return undefined;
  if (v.const !== undefined) return `when \`${k}\` is \`${v.const}\``;
  if (v.enum) return `when \`${k}\` is ${v.enum.map(x => `\`${x}\``).join(" or ")}`;
  return undefined;
}

export function objectsOf(sdk, doc) {
  const defs = doc.$defs ?? {};
  const fields = sdk.schemaFields(doc).filter(f => !f.refines);
  const rootName = String(doc.$id).replace(/\.schema\.json$/, "").replace(/^alta\./, "");
  const out = [];
  const objects = [...Object.keys(defs).filter(n => hasFields(defs[n])), ...(doc.properties ? [rootName] : [])];
  for (const object of objects) {
    const node = object === rootName && doc.properties ? doc : defs[object];
    const rows = [];
    for (const f of fields.filter(x => x.path.startsWith(`${object}.`))) {
      const name = f.path.slice(object.length + 1);
      const t = typeOf(f.node, defs);
      // In a choice between shapes, the shape is named by a constant (`kind: "pan"`): its other fields exist only there.
      const shape = Object.entries(f.parent.properties ?? {}).find(([k, v]) => v.const !== undefined && k !== f.name && f.parent.properties !== node.properties);
      const when = condition(f.conditional) ?? (shape ? `when \`${shape[0]}\` is \`${shape[1].const}\`` : undefined);
      const target = f.node.$ref ? defs[refName(f.node)] ?? {} : f.node.allOf?.length === 1 ? f.node.allOf[0] : f.node;
      const b = bounds(target.anyOf ? target.anyOf.find(x => x.type !== "null") ?? target : target) || bounds(f.node);
      rows.push({
        name: shown(name), anchor: fieldAnchor(object, name), depth: name.split(".").length - 1 - (name.match(/\.\*/g) ?? []).length,
        type: t.type, ...(t.ref ? { ref: t.ref } : {}), ...(t.nullable ? { nullable: true } : {}), ...(t.perOs ? { perOs: true } : {}),
        required: Array.isArray(f.parent.required) && f.parent.required.includes(f.name),
        description: f.node.description ?? "",
        ...(t.values ? { values: t.values } : {}), ...(b ? { bounds: b } : {}),
        ...(f.node.default !== undefined ? { default: f.node.default } : {}),
        ...(when ? { when } : {}),
      });
    }
    // A field declared under several conditions (check.mind for signin and model) or in several shapes (a shot, a
    // package) is one row; the per-system variants of a field (run.macos…) are said by its type, not listed.
    const merged = [];
    for (const r of rows) {
      const parent = r.name.includes(".") ? merged.find(m => m.name === r.name.slice(0, r.name.lastIndexOf("."))) : undefined;
      if (parent?.perOs && /\.(macos|linux|windows)$/.test(r.name)) continue;
      const m = merged.find(x => x.name === r.name);
      if (!m) { merged.push(r); continue; }
      if (r.when && m.when && !m.when.includes(r.when.replace(/^when `[^`]+` is /, ""))) m.when = `${m.when} or ${r.when.replace(/^when `[^`]+` is /, "")}`;
      if (!r.when) delete m.when;
      if (r.type !== m.type && !m.type.split(" | ").includes(r.type)) m.type = `${m.type} | ${r.type}`;
      if (r.values) m.values = [...new Set([...(m.values ?? []), ...r.values])];
      if (r.bounds && r.bounds !== m.bounds) m.bounds = m.bounds ? `${m.bounds}; ${r.bounds}` : r.bounds;
      m.required = m.required && r.required;
    }
    // A field present in every shape is not conditional; a field that names the shape lists its values.
    for (const m of merged) {
      if (/^"[^"]*"( \| "[^"]*")+$/.test(m.type) && !m.values) Object.assign(m, { type: "enum", values: m.type.split(" | ").map(s => JSON.parse(s)) });
    }
    for (const m of merged) {
      const d = /^when `([^`]+)` is /.exec(m.when ?? "");
      const prefix = m.name.includes(".") ? m.name.slice(0, m.name.lastIndexOf(".") + 1) : "";
      const disc = d && merged.find(x => x.name === prefix + d[1]);
      if (disc?.values && m.when.split(" or ").length === disc.values.length) delete m.when;
    }
    out.push({ object, anchor: fieldAnchor(object, ""), description: node.description ?? "", fields: merged });
  }
  return out;
}

export async function generate() {
  const sdk = await loadSdk();
  return {
    ...Object.fromEntries(Object.entries(sdk.SCHEMAS).map(([name, doc]) => [
      `.generated/fields/${name}.json`,
      JSON.stringify({ schema: name, title: doc.title, description: doc.description ?? "", objects: objectsOf(sdk, doc) }, null, 1) + "\n",
    ])),
    // The rules of each standard, for the "Rules and errors" section of its page (<StandardRules standard />).
    ".generated/fields/_rules.json": JSON.stringify(sdk.RULES.map(r => ({ id: r.id, standard: r.standard, space: r.space, summary: r.summary, anchor: sdk.ruleAnchor(r.id) })), null, 1) + "\n",
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(await generate(), process.argv.includes("--check"), "fields");
