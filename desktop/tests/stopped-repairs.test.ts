// A repair the guard stopped, on the pages of System (src/system/StoppedRepairs.tsx): which proofs it shows, and what
// its button asks of the server.
import { describe, expect, it } from "vitest";
import { askAgain, stoppedRepairs } from "../src/system/StoppedRepairs";
import { stoppedWords } from "../src/system/strings-stopped-repairs";

const proof = (id: string, over: object) => ({ kind: "proof", id, title: { en: id, fr: id }, sync: "synced", health: "degraded", repairs: ["link-runtime"], ...over });
const doc = (objects: object[], over: object = {}) => ({ releases: [{ chart: "alta-os", space: "machine", objects, ...over }] }) as never;

describe("the repairs that stopped", () => {
  it("shows the proofs given up or flapping that name a repair, and nothing else", () => {
    const rows = stoppedRepairs(doc([proof("a", { reason: "RepairFlapping" }), proof("b", { reason: "RepairGaveUp" }), proof("c", { reason: "ProofFails" }), proof("d", { reason: "RepairGaveUp", repairs: undefined }), proof("e", { health: "healthy" })]));
    expect(rows.map(r => r.object.id)).toEqual(["a", "b"]);
    expect(stoppedRepairs(doc([proof("a", { reason: "RepairFlapping" })], { project: "site" }))).toEqual([]);
  });
  it("asks for each repair of the proof again, with the page's token; a refusal is said", async () => {
    const sent: any[] = [];
    const f = (ok: boolean) => (async (url: string, o: any) => { sent.push([url, o.headers["X-Alta-Token"], JSON.parse(o.body)]); return { ok }; }) as never;
    expect(await askAgain("t", { chart: "alta-os", space: "machine", repairs: ["link-runtime"] }, f(true))).toBe(true);
    expect(sent).toEqual([["/api/repairs/again", "t", { chart: "alta-os", repair: "link-runtime", space: "machine" }]]);
    expect(await askAgain("t", { chart: "alta-os", space: "machine", repairs: ["link-runtime"] }, f(false))).toBe(false);
  });
  it("its words are in both languages and address nobody", () => {
    expect(Object.keys(stoppedWords.tables.en)).toEqual(Object.keys(stoppedWords.tables.fr));
    for (const lang of ["en", "fr"] as const) for (const x of Object.values(stoppedWords.tables[lang])) expect(x).not.toMatch(/\b(you|your|tu|ton|ta|tes|vous|votre|vos)\b/i);
  });
});
