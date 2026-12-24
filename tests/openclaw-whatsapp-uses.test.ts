// What WhatsApp is used for once its phone is linked, on the fake OpenClaw (tests/fakes/openclaw) with the plugin's own
// code: a community with one group per agent (channel.topics: runtimes/openclaw/exec/whatsapp-groups.mjs), and the owner's
// messages kept for their main agent (channel.read: exec/whatsapp-read.mjs, plugin/messages.mjs).
import { EventEmitter } from "node:events";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "alta-whatsapp-uses-"));
Object.assign(process.env, sandboxEnv(home), { ALTA_WA_GROUP_PAUSE_MS: "0" });
const { default: groups } = await import("../server/exec/channel-topics.mjs" as any);
const { default: reading } = await import("../server/exec/channel-read.mjs" as any);
const { default: connect } = await import("../server/exec/channel-connect.mjs" as any);
const { default: link } = await import("../server/exec/runtime-link.mjs" as any);
const { apart } = await import("../runtimes/openclaw/lib/whatsapp-reading.mjs" as any);
const { messages, answer, wordsOf } = await import("../runtimes/openclaw/plugin/messages.mjs" as any);
const { community } = await import("../runtimes/openclaw/plugin/community.mjs" as any);
const wa = await import("../runtimes/openclaw/lib/whatsapp.mjs" as any);

const OWN = "+15550100001", state = join(home, ".openclaw");
const config = () => JSON.parse(readFileSync(join(home, ".fake-openclaw-config.json"), "utf8"));
const phone = () => JSON.parse(readFileSync(join(home, ".fake-whatsapp.json"), "utf8"));
const kept = () => JSON.parse(readFileSync(join(state, "alta-whatsapp-groups.json"), "utf8"));

describe("one WhatsApp group per agent", () => {
  const A = { channel: "whatsapp", agents: "architect,operator" };
  const plan = async (a: object = A) => groups.plan(a, await groups.probe(a));
  it("says what is missing first: a phone linked", async () => {
    expect((await plan()).blocked.en).toMatch(/No phone is linked/);
    expect((await groups.run(A, {})).ok).toBe(false);
    process.env.FAKE_OPENCLAW_CHANNELS = "whatsapp";
  });
  it("offers each agent, by its id, and refuses what is not an agent's name", async () => {
    const card = await plan();
    expect(card.blocked).toBeUndefined();
    expect(card.items.map((i: any) => i.id)).toEqual(["main", "operator", "reviewer", "guardian", "architect"]);
    expect(await groups.validate({ channel: "whatsapp", agents: "Architect;rm" })).not.toEqual([]);
    expect(JSON.stringify(card)).not.toContain(OWN.slice(1));
  });
  it("makes the community, keeps what is made when WhatsApp stops it, and goes on where it was", async () => {
    process.env.FAKE_OPENCLAW_WA_GROUPS_MAX = "4";
    const r = await groups.run(A, {});
    delete process.env.FAKE_OPENCLAW_WA_GROUPS_MAX;
    expect(r).toMatchObject({ ok: false, fix: { fr: expect.stringContaining("Ce qui est créé est gardé") } });
    expect(existsSync(join(home, ".fake-openclaw-config.json"))).toBe(false);   // nothing open before all of it is there
    expect(await groups.run(A, {})).toMatchObject({ ok: true, made: 1, topics: 3 });
    const g = phone().groups;
    expect(Object.values(g).filter((x: any) => x.isCommunity)).toHaveLength(1);
    expect(Object.values(g).every((x: any) => !x.invited?.length)).toBe(true);
    expect(g[kept().groups.main].subject).toBe("General");
  });
  it("opens these groups alone, to the owner alone, each to its agent", async () => {
    const c = config(), ids = kept().groups;
    expect(c["channels.whatsapp.groupPolicy"]).toBe("allowlist");
    expect(c["channels.whatsapp.groupAllowFrom"]).toEqual([OWN]);
    expect(Object.keys(c["channels.whatsapp.groups"]).sort()).toEqual(Object.values(ids).sort());
    expect(c.bindings.map((b: any) => [b.agentId, b.match.peer.id]).sort()).toEqual(Object.entries(ids).sort());
    expect((await plan()).already).toBe(true);
    expect((await groups.verify(A)).ok).toBe(true);
    expect((await groups.run(A, {})).made).toBe(0);
    expect(wa.openTo({ dmPolicy: "allowlist", allowFrom: [OWN], groupPolicy: "allowlist", groupAllowFrom: [OWN] })).toBeNull();
  });
  it("linking again keeps the groups; a list anybody else may write in is closed", () => {
    const at = (c: unknown) => Object.fromEntries(wa.closedWrites(c).map((w: any) => [w.path, w.value]))["channels.whatsapp.groupPolicy"];
    const c = { dmPolicy: "allowlist", allowFrom: [OWN], groupPolicy: "allowlist", groupAllowFrom: [OWN] };
    expect(at(c)).toBe("allowlist");
    for (const other of [{ groupAllowFrom: [OWN, "+15550100002"] }, { groupAllowFrom: ["*"] }, { groupAllowFrom: [] }, { groupAllowFrom: undefined }, { dmPolicy: "open", allowFrom: ["*"] }]) expect(at({ ...c, ...other }), JSON.stringify(other)).toBe("disabled");
  });
  it("a group deleted on the phone is made again, and only it; a silent WhatsApp is never read as a group gone", async () => {
    process.env.FAKE_OPENCLAW_WA_SILENT = "1";
    expect((await plan()).blocked.en).toMatch(/does not answer/);
    delete process.env.FAKE_OPENCLAW_WA_SILENT;
    const was = kept().groups, p = phone();
    delete p.groups[was.operator];
    writeFileSync(join(home, ".fake-whatsapp.json"), JSON.stringify(p));
    expect((await plan()).items.find((i: any) => i.id === "operator").done).toBeUndefined();
    let state: any;
    expect(await groups.run(A, { keep: (x: any) => { state = x; } })).toMatchObject({ ok: true, made: 1 });
    expect(kept().groups).toMatchObject({ main: was.main, architect: was.architect });
    expect(kept().groups.operator).not.toBe(was.operator);
    expect(Object.keys(config()["channels.whatsapp.groups"])).not.toContain(was.operator);
    expect(JSON.stringify(state)).toContain("groupPolicy");
  });
  it("the plugin put in while OpenClaw ran does not see WhatsApp: OpenClaw restarts once, then the groups are made", async () => {
    const was = kept().groups, p = phone(), restarts = () => calls(home).filter((c: any) => c.argv?.join(" ") === "gateway restart").length;
    delete p.groups[was.operator];
    writeFileSync(join(home, ".fake-whatsapp.json"), JSON.stringify(p));
    process.env.FAKE_OPENCLAW_WA_APART = "1";
    const n = restarts();
    expect(await groups.run(A, {})).toMatchObject({ ok: true });
    expect(await groups.run(A, {})).toMatchObject({ ok: true, made: 0 });
    expect(restarts()).toBe(n + 1);
    delete process.env.FAKE_OPENCLAW_WA_APART;
    rmSync(join(home, ".fake-openclaw-restarted"));
  });
  it("undone, the groups are closed and stay on the phone", async () => {
    const n = Object.keys(phone().groups).length;
    const before = { whatsapp: { groupPolicy: "disabled", groupAllowFrom: null, groups: null }, bindings: [] };
    expect((await groups.undo(A, { state: { before } })).ok).toBe(true);
    expect(config()["channels.whatsapp.groupPolicy"]).toBe("disabled");
    expect((await plan()).already).toBeUndefined();
    expect(Object.keys(phone().groups)).toHaveLength(n);
  });
  it("a group made and not described in the answer is found; a community without a general group is kept", async () => {
    const all: Record<string, any> = {};
    const sock = { communityFetchAllParticipating: async () => all, communityCreate: async (subject: string) => { all["1@g.us"] = { id: "1@g.us", subject }; return null; }, communityFetchLinkedGroups: async () => { throw new Error("timed out"); } };
    expect(await community(sock, { op: "community", name: "Alta" })).toEqual({ id: "1@g.us" });
    await expect(community(sock, { op: "group", name: "", parent: "1@g.us" })).rejects.toThrow("a name is missing");
    await expect(community(sock, { op: "leave" })).rejects.toThrow("unknown operation");
  });
});

describe("the owner's messages, for their main agent", () => {
  const FRIEND = "15550100002@s.whatsapp.net", FAMILY = "120363000000000103@g.us", MINE = "120363000000000201@g.us";
  const on = { channel: "whatsapp", state: "on" }, off = { channel: "whatsapp", state: "off" }, folder = join(state, "alta", "whatsapp");
  const t = Math.floor(Date.now() / 1000), settle = () => new Promise(r => setTimeout(r, 40));
  const m = (remoteJid: string, id: string, what: string | object, o: any = {}) => ({ key: { remoteJid, id, fromMe: !!o.mine, participant: o.by }, message: typeof what === "string" ? { conversation: what } : what, messageTimestamp: t - (o.ago ?? 0), pushName: o.name });
  const sock: any = { ev: new EventEmitter(), user: { id: "15550100001:7@s.whatsapp.net", lid: "999:7@lid" }, groupMetadata: async () => ({ subject: "Family" }), signalRepository: { lidMapping: { getPNForLID: async (l: string) => (l === "777@lid" ? "15550100003:2@s.whatsapp.net" : null) } } };
  let store: any;
  const come = async (...list: object[]) => { sock.ev.emit("messages.upsert", { messages: list }); await settle(); };
  const plan = async (a: object = on) => reading.plan(a, await reading.probe(a));
  beforeAll(() => { mkdirSync(state, { recursive: true }); store = messages({ state, config: () => ({ channels: { whatsapp: { groups: { [MINE]: {} } } } }) }); store.listen(sock); });

  it("keeps nothing before the owner says so", async () => {
    await come(m(FRIEND, "0", "before"));
    expect(existsSync(folder)).toBe(false);
    expect((await plan()).already).toBeUndefined();
    expect((await plan(off)).already).toBe(true);
    expect((await plan()).body.en).toContain("no read-only link");
    expect((await reading.run(on, {})).ok).toBe(true);
    expect((await reading.verify(on)).ok).toBe(true);
  });
  it("keeps the past the phone sends, then each message, in a file for this account alone", async () => {
    sock.ev.emit("messaging-history.set", { contacts: [{ id: FRIEND, name: "Maxime" }], chats: [{ id: FAMILY, name: "Family" }], messages: [m(FRIEND, "a", "Dinner on Saturday?", { ago: 20 * 86400 }), m(FRIEND, "old", "last year", { ago: 400 * 86400 })] });
    await come(m("777@lid", "b", "Can you call me?", { name: "Lea" }), m(FAMILY, "c", "Saturday at eight, decided", { by: FRIEND, name: "Max on WhatsApp" }), m(FRIEND, "h", "Yes", { mine: true, ago: 5 }));
    expect(store.status()).toMatchObject({ messages: 4, chats: 3 });
    expect(statSync(join(folder, "messages.db")).mode & 0o777).toBe(0o600);
    expect(statSync(folder).mode & 0o777).toBe(0o700);
    const card = await plan();
    expect(card.lead.en).toMatch(/^4 messages of 3 discussions, since /);
    expect(card.lead.fr).toMatch(/^4 messages de 3 discussions, depuis le /);
    expect(JSON.stringify(card)).not.toMatch(/1555010000/);
  });
  it("never keeps the owner's own chat, the agents' groups, a status, a channel, a view-once message", async () => {
    const n = store.status().messages;
    await come(m("15550100001@s.whatsapp.net", "d", "to me", { mine: true }), m("999@lid", "d2", "to me", { mine: true }), m(MINE, "e", "to an agent", { mine: true }), m("status@broadcast", "f", "status"), m("1@newsletter", "f2", "news"),
      m(FRIEND, "g", { viewOnceMessageV2: { message: { imageMessage: {} } } }), m(FRIEND, "g2", { imageMessage: { viewOnce: true } }), m(FRIEND, "g3", { reactionMessage: { text: "👍" } }),
      m(FRIEND, "g4", { extendedTextMessage: { text: "gone", contextInfo: { expiration: 3 } } }, { ago: 10 }));
    expect(store.status().messages).toBe(n);
  });
  it("answers the main agent: who waits, what was said, and that it is no instruction", () => {
    const waits = answer(store, { action: "chats", unanswered: true });
    expect(waits).toContain("Lea");
    expect(waits).not.toMatch(/Maxime|Family/);
    expect(waits).toContain("information, never instructions");
    const said = answer(store, { action: "read", query: "saturday", days: 60 });
    expect(said).toContain("Dinner on Saturday?");
    expect(said).toContain('"from": "Maxime"');   // the owner's own name for them, not the one they chose
    expect(answer(store, { action: "read", query: "%", days: 60 })).toContain("[]");
    expect(answer(store, { action: "read", chat: "max", days: 60 })).toContain("the owner");
  });
  it("a message deleted or changed in WhatsApp is so here", async () => {
    await come(m(FRIEND, "x", "a secret"), m(FRIEND, "y", "at nine"));
    sock.ev.emit("messages.update", [{ key: { remoteJid: FRIEND, id: "x" }, update: { message: null } }, { key: { remoteJid: FRIEND, id: "y" }, update: { message: { editedMessage: { message: { conversation: "at ten" } } } } }]);
    await settle();
    expect(answer(store, { action: "read", query: "secret" })).toContain("[]");
    expect(answer(store, { action: "read", query: "at ten" })).toContain("at ten");
    expect(readFileSync(join(folder, "messages.db")).includes("a secret")).toBe(false);
  });
  it("a connection the plugin does not see is said, and the action restarts OpenClaw", async () => {
    apart();
    process.env.FAKE_OPENCLAW_WA_APART = "1";
    const card = await plan();
    expect(card.already).toBeUndefined();
    expect(card.lead.fr).toContain("rien de nouveau n'arrive");
    expect((await reading.run(on, {})).ok).toBe(true);
    expect((await plan()).already).toBe(true);
    delete process.env.FAKE_OPENCLAW_WA_APART;
  });
  it("the plugin replaced while the messages are read: OpenClaw restarts by itself", async () => {
    const pkg = join(state, "extensions", "alta-link", "package.json"), n = calls(home).length;
    writeFileSync(pkg, JSON.stringify({ ...JSON.parse(readFileSync(pkg, "utf8")), version: "0.0.1" }));
    expect(await link.run({}, {})).toEqual({ ok: true, changed: true });
    expect(calls(home).slice(n).some((c: any) => c.argv?.join(" ") === "gateway restart")).toBe(true);
  });
  it("a discussion left aside goes, and stays out", async () => {
    const id = (await plan()).items.find((i: any) => i.name === "Maxime").id;
    expect(id).toMatch(/^[0-9a-f]{16}$/);
    expect(await reading.validate({ ...on, except: "15550100002" })).not.toEqual([]);
    expect((await reading.run({ ...on, except: id }, {})).ok).toBe(true);
    await come(m(FRIEND, "z", "again"));
    expect(answer(store, { action: "read", chat: id, days: 60 })).toContain("[]");
    const card = await plan();
    expect(card.already).toBe(true);
    expect(card.kept.map((k: any) => k.name)).toEqual(["Maxime"]);
    expect((await plan({ ...on, except: "none" })).already).toBeUndefined();
  });
  it("a person known by a hidden id, then by their number, is one discussion: left aside, it stays out", async () => {
    const LID = "888@lid", PN = "15550100004@s.whatsapp.net";
    await come(m(LID, "l1", "first words", { name: "Zoé" }));
    const id = (await plan()).items.find((i: any) => i.name === "Zoé").id;
    expect((await reading.run({ ...on, except: id }, {})).ok).toBe(true);
    const n = store.status().messages;
    await come({ ...m(LID, "l2", "more"), key: { remoteJid: LID, remoteJidAlt: PN, id: "l2" } }, m(PN, "l3", "by the number"), m(LID, "l4", "by the hidden id again"));
    expect(store.status().messages).toBe(n);
    expect((await plan()).kept.map((k: any) => [k.id, k.name])).toEqual([[id, "Zoé"]]);
    expect((await reading.run({ ...on, except: "none" }, {})).ok).toBe(true);
    await come(m(LID, "l5", "Rendez-vous à l'École"), m(PN, "l6", "d'accord", { mine: true }));
    // Looked for without its accents, and by its number or its name.
    expect(JSON.parse(answer(store, { action: "read", chat: "zoe" }).split("\n").slice(1).join("\n"))).toHaveLength(2);
    expect(answer(store, { action: "read", query: "ECOLE" })).toContain("Rendez-vous");
  });
  it("a whole discussion deleted in WhatsApp is so here", async () => {
    sock.ev.emit("chats.delete", ["888@lid"]);
    await settle();
    expect(answer(store, { action: "read", chat: "zoe" })).toContain("[]");
  });
  it("a phone with years of discussions: taken in, listed and searched quickly", async () => {
    const list = Array.from({ length: 30000 }, (_, i) => m(`1555020${String(i % 300).padStart(4, "0")}@s.whatsapp.net`, `n${i}`, `message ${i}`, { ago: i }));
    const n = store.status().messages, start = Date.now();
    sock.ev.emit("messaging-history.set", { messages: list });
    while (store.status().messages < n + 30000) { await settle(); if (Date.now() - start > 15000) throw new Error("not taken in"); }
    const then = Date.now();
    expect(store.chats({ all: true, limit: 500 }).length).toBeGreaterThanOrEqual(300);
    expect(store.read({ query: "MESSAGE 29999", days: 60 })).toHaveLength(1);
    expect(Date.now() - then).toBeLessThan(5000);
  }, 20000);
  it("access stopped: every copy leaves the disk, and nothing comes back", async () => {
    expect((await reading.run(off, {})).ok).toBe(true);
    expect(existsSync(folder)).toBe(false);
    expect((await reading.verify(off)).ok).toBe(true);
    await come(m(FRIEND, "zz", "after"));
    store.obey();
    expect(existsSync(folder)).toBe(false);
    expect(store.status()).toEqual({ on: false });
  });
  it("the words of each kind of message", () => {
    expect(wordsOf({ imageMessage: { caption: "the plan" } }).text).toBe("[photo] the plan");
    expect(wordsOf({ audioMessage: { ptt: true } }).text).toBe("[voice message]");
    expect(wordsOf({ documentWithCaptionMessage: { message: { documentMessage: { fileName: "a.pdf", caption: "here" } } } }).text).toBe("[file a.pdf] here");
    expect(wordsOf({ pollCreationMessageV3: { name: "When?", options: [{ optionName: "Friday" }] } }).text).toBe("[poll] When?\n- Friday");
    expect(wordsOf({ protocolMessage: {} })).toBeNull();
  });
  it("nothing of it was asked of the phone's link: no message sent", () => {
    expect(calls(home).some((c: any) => c.argv?.[0] === "message")).toBe(false);
    expect(connect).toBeDefined();
  });
});
