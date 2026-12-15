// The pages of spaces: every file of words (the shell's and each part's) has the same keys in English and French and
// addresses nobody; the list is the document's spaces, each with its instances and the queue's count; an id is
// proposed from a title; the demo source answers the example space and refuses every change.
import { describe, expect, it } from "vitest";
import { addressWords } from "@alta/core/charts/chart";
import { spaceIdFrom, spacesView, waitingCount, isSpaceId, AltaError, projectIdFrom, projectInstanceId } from "@altasystem/ui-core";
import { DEMO_DECISIONS, DEMO_PROJECTS, DEMO_SPACE, DEMO_SYSTEM, spacesDemo } from "@altasystem/ui-core/testing";
import { t as shell } from "../src/spaces/strings";
import { t as knowledge } from "../src/spaces/strings-knowledge";
import { t as decisions } from "../src/spaces/strings-decisions";
import { t as threads } from "../src/spaces/strings-threads";
import { t as instance } from "../src/spaces/strings-instance";
import { t as add } from "../src/spaces/strings-add";
import { t as projects } from "../src/spaces/strings-projects";
import { t as activity } from "../src/spaces/strings-activity";
import { t as activityCap } from "../src/system/strings-activity-cap";

const FILES = { shell, knowledge, decisions, threads, instance, add, projects, activity, activityCap };
const W = (words: string) => `(?<![\\p{L}])(${words})(?![\\p{L}])`;
const FR_MORE = new RegExp(`-toi${W("")}|(?<![\\p{L}])[Jj]'(?=\\p{L})|${W("[Jj]e|Ajoute|Ajoutez|Choisis|Choisissez|Crée|Créez|Écris|Écrivez|Ouvre|Ouvrez|Retire|Retirez")}`, "u");

describe("the words of the pages of spaces", () => {
  for (const [name, w] of Object.entries(FILES)) {
    it(`${name}: the same keys in both languages, none empty, nobody addressed`, () => {
      const en = w.tables.en as Record<string, string>, fr = w.tables.fr as Record<string, string>;
      expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
      for (const k of Object.keys(en)) {
        expect(en[k].trim(), k).not.toBe("");
        expect(fr[k].trim(), k).not.toBe("");
        const a = addressWords({ en: en[k], fr: fr[k] });
        expect([...a.en, ...a.fr, ...(fr[k].match(FR_MORE) ?? [])], `${name} ${k}`).toEqual([]);
      }
    });
  }
  it("fill their {names}", () => {
    expect(shell("fr", "row.many", { n: 3 })).toBe("3 décisions");
    expect(shell("en", "remove.title", { title: "Corner Bakery" })).toBe("Remove Corner Bakery");
  });
  it("the tab Threads, empty, says how a thread starts: an agent opens it, never the page", () => {
    expect(threads("en", "empty")).toContain("A thread is opened by an agent");
    expect(threads("en", "empty")).toContain("not opened from this page");
    expect(threads("fr", "empty")).toContain("Un échange est ouvert par un agent");
    expect(threads("fr", "empty")).toContain("ne s'ouvre pas depuis cette page");
  });
});

describe("the list of spaces", () => {
  it("is the document's spaces, default first, each with its instances (the lead first) and the queue's count", () => {
    const v = spacesView(DEMO_SYSTEM, DEMO_DECISIONS);
    expect(v.waiting).toBe(DEMO_DECISIONS.waiting.total);
    expect(v.spaces.map(s => s.id)).toEqual(["default", DEMO_SPACE]);
    const bakery = v.spaces[1];
    expect(bakery).toMatchObject({ title: "Corner Bakery", waiting: 2, removable: true });
    expect(bakery.instances.map(i => [i.chart, i.lead, i.roles])).toEqual([["team-lead", true, ["lead"]], ["marketing-machine", false, []]]);
    expect(bakery.instances[0].agents).toEqual([{ id: "director", title: { en: "Ada", fr: "Ada" } }]);
    expect(v.spaces[0]).toMatchObject({ removable: false, waiting: 0 });
    expect(v.spaces[0].instances.map(i => i.chart)).toEqual(["core-agents"]);
  });
  it("without a queue, says nothing of what waits", () => {
    const v = spacesView(DEMO_SYSTEM, null);
    expect(v.waiting).toBeUndefined();
    expect(v.spaces[1].waiting).toBeUndefined();
    expect(waitingCount(null)).toBeUndefined();
    expect(waitingCount(DEMO_DECISIONS, "bakery")).toBe(2);
    expect(waitingCount(DEMO_DECISIONS, "nowhere")).toBe(0);
  });
});

describe("the projects of a space (RFC 0029)", () => {
  it("are the document's, each with its project instances, never a path; the space's own instances leave them out", () => {
    const bakery = spacesView(DEMO_SYSTEM, null).spaces[1];
    expect(bakery.projects.map(p => [p.id, p.title])).toEqual([["site", "Site"], ["app", "App"]]);
    for (const p of bakery.projects) expect(p).not.toHaveProperty("path");
    expect(bakery.instances.map(i => i.chart)).toEqual(["team-lead", "marketing-machine"]);
    expect(spacesView(DEMO_SYSTEM, null).spaces[0].projects).toEqual([]);
  });
  it("get an id with the grammar of a space id, unique in their space; an instance is <space>/<chart>@<project>", () => {
    expect(projectIdFrom("Site")).toBe("site");
    expect(projectIdFrom("Site", ["site"])).toBe("site-2");
    expect(projectIdFrom("Mon App mobile")).toBe("mon-app-mobile");
    expect(projectInstanceId("bakery", "alta-architecture", "site")).toBe("bakery/alta-architecture@site");
  });
  it("the demo's source gives their folder, and refuses every change", async () => {
    const s = spacesDemo();
    expect((await s.projects("bakery")).map(p => p.id)).toEqual(DEMO_PROJECTS.projects.map(p => p.id));
    expect(await s.projects("default")).toEqual([]);
    for (const f of [() => s.addProject("bakery", { id: "api", title: "API", path: "/Users/maya/code/api" }), () => s.renameProject("bakery", "site", "Web"), () => s.removeProjectPlan("bakery", "site"), () => s.removeProject("bakery", "site", "x")]) {
      await expect(f()).rejects.toMatchObject({ status: 403 });
    }
  });
});

describe("an id proposed from a title", () => {
  it("follows the grammar of a space id, and steps aside for a reserved or taken one", () => {
    const cases: [string, string][] = [
      ["Corner Bakery", "corner-bakery"], ["Atelier Nord", "atelier-nord"], ["Café  Crème!", "cafe-creme"], ["  --Été 2027--  ", "ete-2027"],
      ["42 rue du Port", "rue-du-port"], ["A", ""], ["!!!", ""], ["Machine", "machine-2"], ["x".repeat(40), "x".repeat(32)],
    ];
    for (const [title, id] of cases) {
      expect(spaceIdFrom(title), title).toBe(id);
      if (id) expect(isSpaceId(id), id).toBe(true);
    }
    expect(spaceIdFrom("Corner Bakery", ["corner-bakery"])).toBe("corner-bakery-2");
    expect(spaceIdFrom("Default", ["default"])).toBe("default-2");
  });
});

describe("the demo's source", () => {
  it("answers the example space and refuses every change as the demo server does", async () => {
    const s = spacesDemo();
    expect(s.mode()).toBe("demo");
    expect((await s.decisions("bakery"))?.waiting).toEqual({ total: 2, spaces: { bakery: 2 } });
    expect((await s.threads("bakery")).threads.map(x => x.state)).toEqual(["waiting", "closed"]);
    const closed = (await s.threads("bakery", { state: "closed" })).threads[0];
    expect((await s.thread(closed.id)).turns).toHaveLength(4);
    expect(Object.values((await s.profile("bakery")).blocks).map(b => b.state)).toEqual(expect.arrayContaining(["confirmed", "proposed", "empty"]));
    expect(await s.documents("bakery")).toHaveLength(8);
    expect((await s.documents("bakery", { thread: closed.id })).map(r => r.kind)).toEqual(["thread.result"]);
    expect((await s.documents("bakery", { by: "marketing-machine" })).map(r => r.id)).toEqual(["d-20261214-k3p9qa", "d-20261214-r2f6ad", "d-20261214-s6a2ud", "d-20261211-v4c7pa", "d-20261208-p5m1sv"]);
    expect((await s.documents("bakery", { by: "marketing-machine", kind: "marketing-machine.ad-draft" })).map(r => r.id)).toEqual(["d-20261214-r2f6ad"]);
    expect((await s.document("bakery", "d-20261214-k3p9qa")).header.kind).toBe("marketing-machine.article");
    for (const f of [() => s.add("atelier", "Atelier"), () => s.rename("bakery", "B"), () => s.removePlan("bakery"), () => s.remove("bakery", "x"), () => s.talk("bakery", { id: "main", title: "B", provider: "telegram", for: "all" })]) {
      await expect(f()).rejects.toBeInstanceOf(AltaError);
      await expect(f()).rejects.toMatchObject({ status: 403, code: "turned off" });
    }
  });
});
