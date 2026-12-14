// `alta lint` reads the state of a machine (alta.system/1): the example document passes checkSystem and its JSON
// Schema; each problem of systemProblems gets its rule id of the SDK (with its fix and its anchor on the errors page)
// and the field it is about; the schema refuses what the core refuses for its shape.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { validate, detect } from "../packages/sdk/src/kinds";
import { RULES, ruleInfo } from "../packages/sdk/src/rules";
import { SCHEMAS, schemaFor, validateSchema } from "../packages/sdk/src/schemas";
import { SYSTEM_RULES, systemProblems } from "../core/system/document";

const example = () => JSON.parse(readFileSync(new URL("../examples/system/system.json", import.meta.url), "utf8"));
const edit = (f: (d: any) => void) => { const d = example(); f(d); return d; };
const lint = (d: unknown) => validate(d).problems.map(p => `${p.rule} ${p.field}`);
const schema = SCHEMAS["alta.system"];

describe("the state document in alta lint", () => {
  it("is detected by its format, and the example passes the core, the SDK and its schema", () => {
    const d = example();
    expect(detect(d)).toBe("system");
    expect(detect({ schema: "alta.system/1" })).toBeUndefined();
    expect(detect({ format: "alta.system/2" })).toBeUndefined();
    expect(systemProblems(d)).toEqual([]);
    expect(validate(d).problems).toEqual([]);
    expect(schemaFor(d.format)).toBe(schema);
    expect(validateSchema(schema, d)).toEqual([]);
  });

  it("each broken field gets its system.* rule and its field", () => {
    expect(lint(edit(d => { d.extra = 1; }))).toEqual(["system.key extra"]);
    expect(lint(edit(d => { d.at = "today"; }))).toEqual(["system.format at"]);
    expect(lint(edit(d => { d.repair = "never"; }))).toEqual(["system.status repair"]);
    expect(lint(edit(d => { d.releases[0].sync = "synced"; }))).toEqual(["system.status releases[0].sync"]);
    expect(lint(edit(d => { d.releases[0].objects[0].id = "mac-mini/default/other/agent/brief"; }))).toEqual(["system.id releases[0].objects[0].id"]);
    expect(lint(edit(d => { d.releases[0].objects[4].sync = "synced"; }))).toEqual(["system.status releases[0].objects[4].sync"]);
    expect(lint(edit(d => { d.releases[0].objects[1].sync = "synced"; d.releases[0].objects[8].sync = "synced"; d.releases[0].sync = "synced"; })))
      .toEqual(["system.diff releases[0].objects[1].seen"]);
    expect(lint(edit(d => { d.todo[1].step = "fix-it"; }))).toEqual(["system.todo-step todo[1].step"]);
    expect(lint(edit(d => { d.todo.push({ ...d.todo[0] }); }))).toEqual(["system.todo-step todo[2].step"]);
    expect(lint("nope")).toEqual(["file.schema schema"]);
    expect(validate("nope", {}, "system").problems.map(p => `${p.rule} ${p.field}`)).toEqual(["system.format "]);
  });

  it("the whole document's problem is on the whole file", () => {
    const p = validate({ format: "alta.system/1" }).problems;
    expect(p.length).toBeGreaterThan(0);
    for (const x of p) expect(ruleInfo(x.rule), x.message).toBeTruthy();
  });

  it("every rule of checkSystem has its fix and its standard", () => {
    for (const id of SYSTEM_RULES) {
      const r = ruleInfo(id);
      expect(r?.standard, id).toBe("system");
      expect(r?.fix, id).toMatch(/\.$/);
    }
    expect(RULES.filter(r => r.standard === "system").map(r => r.id).sort()).toEqual([...SYSTEM_RULES].sort());
  });

  it("the schema refuses what the core refuses for its shape", () => {
    const shapes: ((d: any) => void)[] = [
      d => { d.format = "alta.system/2"; },
      d => { d.target = "Mac Mini"; },
      d => { d.releases[0].revision = 0; },
      d => { d.releases[0].objects[0].kind = "service"; },
      d => { d.releases[0].objects[0].id = "mac-mini/default/morning-brief/proof/ready/x"; },
      d => { d.releases[0].objects[0].title = { en: "Brief" }; },
      d => { delete d.releases[0].objects[0].sync; },
      d => { d.releases[0].objects[4].sync = "synced"; },
      d => { d.releases[0].objects[1].message = "two\nlines"; },
      d => { d.releases[0].objects[1].wanted = "a value with spaces"; },
      d => { d.releases[0].objects[1].lastRun.ok = "maybe"; },
      d => { d.releases[0].objects[6].lastRepair = { at: "2026-12-07T13:00:00Z", repair: "rerun", kind: "shell.run", result: "ran" }; },
      d => { d.outside[0].kind = "service"; },
      d => { d.todo[0].needs = "time"; },
      d => { d.todo[0].step = "fix-it"; },
      d => { d.todo[0].why = "Because"; },
      d => { d.unknown = true; },
    ];
    for (const f of shapes) {
      const d = edit(f);
      expect(systemProblems(d).length, f.toString()).toBeGreaterThan(0);
      expect(validateSchema(schema, d).length, f.toString()).toBeGreaterThan(0);
    }
  });
});
