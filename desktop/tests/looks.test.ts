// What the look of the page must keep: a list whose lines are set back is a list with its numbers or its points (the UI
// library takes them off every list of the page, packages/ui/styles/base.css), and the workspaces are titled in the
// page's language.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { titledSpaces } from "@altasystem/ui-core";
import { inSentence } from "../src/system/accounts-words";

const SRC = join(__dirname, "../src");
const files = (readdirSync(SRC, { recursive: true }) as string[]).map(f => join(SRC, f));
// The page of what the agents know is redone on its own: its lists are not read here yet.
const read = (ext: string) => files.filter(f => f.endsWith(ext) && !f.endsWith("knowledge.css")).map(f => readFileSync(f, "utf8")).join("\n");

describe("the lists", () => {
  it("one that keeps the room of its numbers or points shows them", () => {
    const tsx = read(".tsx"), css = read(".css").replace(/\/\*[\s\S]*?\*\//g, "");
    const lists = new Set([...tsx.matchAll(/<(?:ul|ol) className="([^"]+)"/g)].flatMap(m => m[1]!.split(" ")));
    const isList = (sel: string) => /(^|[\s>])(ul|ol)$/.test(sel) || lists.has(/\.([\w-]+)$/.exec(sel)?.[1] ?? "");
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1]!.trim().split(/\s*,\s*/), body: m[2]! }));
    const back = rules.filter(r => /padding-left:\s*(1[6-9]|2\d)px/.test(r.body) && r.sel.some(isList));
    expect(back.length).toBeGreaterThan(5);
    expect(back.filter(r => !/list-style:\s*(disc|decimal)/.test(r.body)).map(r => r.sel.join(", "))).toEqual([]);
  });
});

describe("the names", () => {
  it("the workspace of the machine is named in the page's language, one the owner named as written", () => {
    const at = (title: string, id = "default") => titledSpaces([{ id, title }], "fr")[0]!.title;
    expect(at("This machine")).toBe("Cette machine");
    expect(titledSpaces([{ id: "default", title: "Cette machine" }], "en")[0]!.title).toBe("This machine");
    expect(at("Home")).toBe("Home");
    expect(at("This machine", "shop")).toBe("This machine");
  });
  it("words that name a provider lose their capital inside a sentence, a name keeps it", () => {
    expect(["Un modèle sur cette machine", "A model on this machine", "Claude", "API OpenAI"].map(inSentence)).toEqual(["un modèle sur cette machine", "a model on this machine", "Claude", "API OpenAI"]);
  });
});
