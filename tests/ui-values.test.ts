// The values flow of the UI library (packages/ui-core/src/flows/values.ts): each kind, each rule of the core said as a
// string key with its numbers (never the value), a credential refused in a plain field and never emitted, `from`
// prefilled, `when` hiding a field, the form's state words.
import { describe, expect, it } from "vitest";
import { fieldProblem, fieldState, fieldsOf, formState, planValues, shownField, startValues, type FieldSpec } from "../packages/ui-core/src/index";

const F = (f: Partial<FieldSpec> & { id: string; kind: FieldSpec["kind"] }): FieldSpec => ({ label: f.id, ...f }) as FieldSpec;

describe("values: one problem per field, as a key", () => {
  const cases: [FieldSpec, unknown, string | null, Record<string, unknown>?][] = [
    [F({ id: "name", kind: "text" }), "", "values.problem.required"],
    [F({ id: "name", kind: "text", required: false }), "", null],
    [F({ id: "name", kind: "text", max: 5 }), "abcdefg", "values.problem.tooLong", { max: 5 }],
    [F({ id: "name", kind: "text", min: 3 }), "ab", "values.problem.tooShort", { min: 3 }],
    [F({ id: "name", kind: "text", pattern: "^[a-z]+$" }), "Ab1", "values.problem.pattern"],
    [F({ id: "mail", kind: "email" }), "not-mail", "values.problem.email"],
    [F({ id: "mail", kind: "email" }), "ada@example.org", null],
    [F({ id: "port", kind: "number" }), Number.NaN, "values.problem.number"],
    [F({ id: "port", kind: "number", min: 1024 }), 80, "values.problem.min", { min: 1024 }],
    [F({ id: "port", kind: "number", max: 65535 }), 99999, "values.problem.max", { max: 65535 }],
    [F({ id: "dir", kind: "path" }), "Documents/x", "values.problem.path"],
    [F({ id: "dir", kind: "path" }), "~/a/../b", "values.problem.pathUp"],
    [F({ id: "dir", kind: "path" }), "~/Daemon", null],
    [F({ id: "on", kind: "boolean" }), undefined, null],
    [F({ id: "mind", kind: "choice", choices: [{ id: "a", label: "A" }] } as never), "b", "values.problem.choice"],
    [F({ id: "name", kind: "text" }), "sk-abcdef0123456789", "values.problem.secretLike"],
  ];
  for (const [f, v, key, vars] of cases) {
    it(`${f.kind} ${JSON.stringify(v)} → ${key}`, () => {
      const p = fieldProblem(f, v as never);
      expect(p?.key ?? null).toBe(key);
      if (vars) expect(p?.vars).toEqual(vars);
      // The problem never repeats the value.
      if (p && typeof v === "string" && v.length > 3) expect(JSON.stringify(p)).not.toContain(v);
    });
  }
  it("a name kept for something else: the step's own sentence (`not.why`)", () => {
    const why = { en: "This name is kept for Alta itself.", fr: "Ce nom est réservé à Alta." };
    const p = fieldProblem(F({ id: "slug", kind: "text", not: { values: ["alta"], why } } as never), "alta");
    expect(p).toEqual({ key: "values.problem.other", text: why });
  });
});

describe("values: the form", () => {
  const fields = fieldsOf({
    name: { kind: "text", label: "Name", from: "answers.daemon.name" },
    mode: { kind: "choice", label: "Mode", choices: [{ id: "a", label: "A" }, { id: "b", label: "B" }], default: "a" },
    extra: { kind: "text", label: "Extra", when: { value: "mode", is: ["b"] } },
  } as never);
  it("from prefills, and says so", () => {
    const s = startValues(fields, { "daemon.name": "Ada" });
    expect(s.values).toEqual({ name: "Ada", mode: "a" });
    expect([...s.prefilled]).toEqual(["name"]);
    expect(fieldState(fields[0], "Ada", { shownError: false, prefilled: true })).toBe("prefilled");
  });
  it("when hides a field, and a hidden field is not planned", () => {
    expect(shownField(fields[2], { mode: "a" })).toBe(false);
    expect(shownField(fields[2], { mode: "b" })).toBe(true);
    expect(planValues(fields, { name: "Ada", mode: "a", extra: "x" })).toEqual({ name: "Ada", mode: "a" });
  });
  it("a credential typed in a plain field never leaves it", () => {
    expect(planValues(fields, { name: "password=hunter2", mode: "a" })).toEqual({ mode: "a" });
  });
  it("a secret input is not a value of the form", () => {
    const f = [F({ id: "token", kind: "secret" }), F({ id: "name", kind: "text", default: "x" } as never)];
    expect(startValues(f).values).toEqual({ name: "x" });
    expect(planValues(f, { token: "s", name: "x" } as never)).toEqual({ name: "x" });
  });
  it("state words: pristine, editing, invalid, valid", () => {
    const f = [F({ id: "name", kind: "text" })];
    expect(formState(f, {}, { touched: false, tried: false })).toBe("pristine");
    expect(formState(f, {}, { touched: true, tried: false })).toBe("editing");
    expect(formState(f, {}, { touched: true, tried: true })).toBe("invalid");
    expect(formState(f, { name: "Ada" }, { touched: true, tried: false })).toBe("valid");
    expect(formState(f, { name: "Ada" }, { touched: true, tried: true, submitted: true })).toBe("submitted");
  });
});
