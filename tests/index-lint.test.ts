// `alta lint` reads the index of a charts repository (alta.index/0.1) and a machine's repositories file
// (alta.repos/0.1): each problem of checkIndex / checkRepos gets a rule id of the SDK (with its fix and its anchor on
// the errors page) and the field it is about.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { validate, detect } from "../packages/sdk/src/kinds";
import { RULES, ruleInfo } from "../packages/sdk/src/rules";
import { SCHEMAS, validateSchema } from "../packages/sdk/src/schemas";

const fixture = () => JSON.parse(readFileSync(new URL("../examples/charts-repo/index.json", import.meta.url), "utf8"));

describe("index and repos files in alta lint", () => {
  it("the example index is detected and passes, and passes its JSON schema", () => {
    const ix = fixture();
    expect(detect(ix)).toBe("index");
    expect(validate(ix).problems).toEqual([]);
    expect(validateSchema(SCHEMAS["alta.index"], ix)).toEqual([]);
  });

  it("each broken field gets its index.* rule and its field", () => {
    const ix = fixture();
    const id = Object.keys(ix.charts)[0];
    const v = ix.charts[id].versions[0];
    ix.generatedAt = "yesterday";
    ix.repo.url = "http://charts.example.org/index.json";
    v.digest = "nope";
    v.localityCheck = "trusted";
    v.risk = "none";
    v.audit = { status: "fine" };
    v.price = "paid";
    v.source.commit = "abc";
    const rules = validate(ix).problems.map(p => `${p.rule} ${p.field}`);
    expect(rules).toEqual(expect.arrayContaining([
      "index.date generatedAt", "index.repo repo.url",
      `index.digest charts.${id}.versions[0].digest`, `index.locality charts.${id}.versions[0].localityCheck`,
      `index.risk charts.${id}.versions[0].risk`, `index.audit charts.${id}.versions[0].audit`,
      `index.price charts.${id}.versions[0].price`, `index.source charts.${id}.versions[0].source`,
    ]));
    for (const p of validate(ix).problems) expect(ruleInfo(p.rule), p.message).toBeTruthy();
  });

  it("a repositories file: rules repos.*", () => {
    const ok = { schema: "alta.repos/0.1", repos: [{ name: "community", url: "https://charts.example.org/index.json", added: "2026-12-05T00:00:00Z" }] };
    expect(detect(ok)).toBe("repos");
    expect(validate(ok).problems).toEqual([]);
    expect(validateSchema(SCHEMAS["alta.repos"], ok)).toEqual([]);
    const bad = { schema: "alta.repos/0.1", repos: [{ name: "x1", url: "http://a.example.org/i", added: "now", key: { alg: "rsa", public: "x" } }] };
    expect(validate(bad).problems.map(p => `${p.rule} ${p.field}`)).toEqual(expect.arrayContaining(["repos.url repos[0].url", "repos.entry repos[0].added", "repos.key repos[0].key"]));
  });

  it("every index.* and repos.* rule has a fix", () => {
    const ours = RULES.filter(r => /^(index|repos)\./.test(r.id));
    expect(ours.length).toBeGreaterThan(20);
    for (const r of ours) expect(r.fix, r.id).toMatch(/\.$/);
  });
});
