// What the steps of the modules say to people is in English and in French (alta-flow-0.1 §5.3): the notes and the
// failures of their scripts, and the last line their briefs ask of an agent.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "..");
const listed = (...globs: string[]) => execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "--", ...globs], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);

/** The functions of the scripts that say something to people and end the step. */
const SAYS = new Set(["done", "fail", "finish", "stop"]);

/** The calls of a script that give words in one language only: "line: call". */
function oneLanguage(file: string, code: string): string[] {
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS), found: string[] = [];
  const visit = (n: ts.Node): void => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && SAYS.has(n.expression.text)) {
      const [first, second] = n.arguments;
      const words = first && (ts.isStringLiteralLike(first) || ts.isTemplateExpression(first) || ts.isConditionalExpression(first) || ts.isBinaryExpression(first));
      if (words && !second) found.push(`${source.getLineAndCharacterOfPosition(n.getStart()).line + 1}: ${n.getText().slice(0, 80)}`);
    }
    ts.forEachChild(n, visit);
  };
  visit(source);
  return found;
}

describe("what the steps of the modules say", () => {
  it("a script gives its words in both languages", () => {
    const files = listed("modules/*/flows/*/scripts/*.mjs");
    expect(files.length).toBeGreaterThan(50);
    expect(files.flatMap(f => oneLanguage(f, readFileSync(join(ROOT, f), "utf8")).map(x => `${f}:${x}`))).toEqual([]);
  });
  it("words in one language are seen, a value already in both is not", () => {
    expect(oneLanguage("x.mjs", 'done(`${n} posts read`);\nfail("ad.json is missing.");\nfail(r.said);\ndone("a", "b");')).toEqual(["1: done(`${n} posts read`)", '2: fail("ad.json is missing.")']);
  });
  it("a brief asks for both languages, unless what is said is a name, an id, or the same words in both", () => {
    const same = /^<n> (sources|questions|documents)$/;
    const wrong = listed("modules/*/flows/*/briefs/*.md", "modules/*/plugins/*/skills/*/SKILL.md").flatMap(f =>
      [...readFileSync(join(ROOT, f), "utf8").matchAll(/\{"(?:note|refused)":"([^"]*)"\}/g)].map(m => m[1].replace(/\s+/g, " "))
        .filter(said => !same.test(said) && said.replace(/<[^>]*>/g, "").trim()).map(said => `${f}: ${said}`));
    expect(wrong).toEqual([]);
  });
});
