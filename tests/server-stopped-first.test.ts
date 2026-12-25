// A test removes the home of its server once the server is gone: a server that is stopping still writes, and the removal
// then fails now and then (ENOTEMPTY), which reads as a red test. `stop()` resolves at the server's end: await it.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

/** The lines that stop a server without waiting, then remove a folder before the end of the same block. */
export function removedTooSoon(text: string): number[] {
  const lines = text.split("\n"), found: number[] = [];
  lines.forEach((line, i) => {
    const m = /(?<!await )(?<![\w.?])\w+\??\.stop\(\);/.exec(line);
    if (!m) return;
    const indent = /^\s*/.exec(line)![0].length;
    let rest = line.slice(m.index + m[0].length);
    if (!rest.includes("}")) for (let j = i + 1; j < lines.length && (!lines[j].trim() || /^\s*/.exec(lines[j])![0].length >= indent); j++) rest += "\n" + lines[j];
    if (rest.includes("rmSync(")) found.push(i + 1);
  });
  return found;
}

it("no test removes a folder while its server may still write there", () => {
  const bad = readdirSync(__dirname).filter(f => f.endsWith(".test.ts")).flatMap(f => {
    const text = readFileSync(join(__dirname, f), "utf8");
    return /helpers\/server"/.test(text) ? removedTooSoon(text).map(n => `${f}:${n}`) : [];
  });
  expect(bad, "await stop() before rmSync").toEqual([]);
});

it("sees it on one line and on several, and lets an awaited stop pass", () => {
  expect(removedTooSoon("afterAll(() => { srv?.stop(); rmSync(home); });")).toEqual([1]);
  expect(removedTooSoon("afterAll(() => {\n  srv?.stop();\n  put();\n  rmSync(home);\n});")).toEqual([2]);
  expect(removedTooSoon("afterAll(async () => { await srv?.stop(); rmSync(home); });\nafterAll(() => srv?.stop());")).toEqual([]);
});
