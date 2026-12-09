// Every field of every JSON Schema says what it is (an editor shows it on hover, the docs draw their field tables
// from it), and the table of descriptions has no entry for a field that no longer exists.
import { describe, expect, it } from "vitest";
import { SCHEMAS, schemaFields, validateSchema } from "../packages/sdk/src/schemas";
import { FIELD_DESCRIPTIONS, FIELD_DEFAULTS, FIELD_EXAMPLES } from "../packages/sdk/src/descriptions";
// World's entry adds its schemas and descriptions: the test reads both spaces.
import "../packages/sdk/src/world/index";

const fields = Object.values(SCHEMAS).flatMap(s => schemaFields(s));
const paths = new Set(fields.map(f => f.path));
const defs = new Set([...Object.values(SCHEMAS).flatMap(s => Object.keys(s.$defs as object)), ...Object.keys(SCHEMAS).map(n => n.replace(/^alta\./, ""))]);

describe("schema descriptions", () => {
  it("every field has a description", () => {
    const missing = [...new Set(fields.filter(f => !f.refines && typeof f.node.description !== "string").map(f => f.path))];
    expect(missing).toEqual([]);
  });

  it("every definition has a description", () => {
    for (const s of Object.values(SCHEMAS)) for (const [name, d] of Object.entries(s.$defs as Record<string, { description?: string }>))
      expect(typeof d.description, name).toBe("string");
  });

  it("descriptions are sentences, without internal names", () => {
    for (const f of fields) {
      const d = f.node.description as string | undefined;
      if (!d) continue;
      expect(d, f.path).toMatch(/^[`A-Z0-9"'{(].*[.)]$/s);
      expect(d, f.path).not.toMatch(/\blot [A-Z]\d|PLAN-V\d|GAPS|\bcore\/|\bserver\/|\btests\//);
    }
  });

  it("no description, default or example for a field that does not exist", () => {
    for (const k of Object.keys(FIELD_DESCRIPTIONS)) expect(paths.has(k) || defs.has(k), k).toBe(true);
    for (const k of [...Object.keys(FIELD_DEFAULTS), ...Object.keys(FIELD_EXAMPLES)]) expect(paths.has(k), k).toBe(true);
  });

  it("an example of a field passes its own schema", () => {
    for (const f of fields) for (const x of (f.node.examples as unknown[] | undefined) ?? []) {
      const errs = validateSchema({ ...f.node, $defs: {} }, x);
      expect(errs, `${f.path} = ${JSON.stringify(x)}`).toEqual([]);
    }
  });
});
